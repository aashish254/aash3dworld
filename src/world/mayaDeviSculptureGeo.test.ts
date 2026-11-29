import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  createAnatomicalHeadGeometry,
  createCarvedLotusPetalGeometry,
  createMarigoldFloretGeometry,
  createSculptedDhotiGeometry,
  createSculptedMarkerStoneGeometry,
  createSculptedTorsoGeometry,
  createTaperedLimbGeometry,
} from './mayaDeviSculptureGeo';

function assertFiniteGeometry(geo: THREE.BufferGeometry, name: string, minVerts = 11) {
  const pos = geo.getAttribute('position');
  const norm = geo.getAttribute('normal');
  const uv = geo.getAttribute('uv');
  assert.ok(pos && pos.count >= minVerts, `${name} should have >=${minVerts} vertices (got ${pos?.count ?? 0})`);
  assert.ok(norm && norm.count === pos.count, `${name} should have matching normals`);
  assert.ok(uv && uv.count === pos.count, `${name} should have matching uvs`);
  for (let i = 0; i < pos.count; i++) {
    assert.ok(Number.isFinite(pos.getX(i)), `${name} pos.x finite`);
    assert.ok(Number.isFinite(pos.getY(i)), `${name} pos.y finite`);
    assert.ok(Number.isFinite(pos.getZ(i)), `${name} pos.z finite`);
    assert.ok(Number.isFinite(norm.getX(i)), `${name} norm.x finite`);
    assert.ok(Number.isFinite(norm.getY(i)), `${name} norm.y finite`);
    assert.ok(Number.isFinite(norm.getZ(i)), `${name} norm.z finite`);
  }
}

test('createSculptedMarkerStoneGeometry produces organic grounded stone slab', () => {
  const geo = createSculptedMarkerStoneGeometry(1.12, 0.21, 0.74);
  assertFiniteGeometry(geo, 'MarkerStone');
  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  assert.ok(bb.min.y >= -0.001 && bb.min.y <= 0.001, 'MarkerStone sits flush at y=0');
  assert.ok(bb.max.y > 0.16 && bb.max.y < 0.28, 'MarkerStone height within expected bounds');
  assert.ok(bb.max.x - bb.min.x > 0.95, 'MarkerStone spans expected width');
  assert.ok(bb.max.z - bb.min.z > 0.62, 'MarkerStone spans expected depth');
});

test('createAnatomicalHeadGeometry builds smooth adult and child heads', () => {
  const adult = createAnatomicalHeadGeometry(false);
  const child = createAnatomicalHeadGeometry(true);
  assertFiniteGeometry(adult, 'AdultHead');
  assertFiniteGeometry(child, 'ChildHead');
  adult.computeBoundingBox();
  assert.ok(adult.boundingBox!.max.z > 0.11, 'Nose/facial relief extends forward along +Z');
});

test('createSculptedTorsoGeometry & createSculptedDhotiGeometry preserve anatomical proportions', () => {
  const torso = createSculptedTorsoGeometry({
    height: 0.62,
    waistRadius: 0.095,
    hipRadius: 0.125,
    chestRadius: 0.135,
    shoulderRadius: 0.155,
    neckRadius: 0.044,
    bustProjection: 0.032,
    tribhangaSway: -0.018,
  });
  const dhoti = createSculptedDhotiGeometry({
    height: 0.74,
    ankleRadius: 0.132,
    hipRadius: 0.175,
    waistRadius: 0.118,
    hipShiftX: 0.025,
  });
  assertFiniteGeometry(torso, 'Torso');
  assertFiniteGeometry(dhoti, 'Dhoti');
});

test('createTaperedLimbGeometry, lotus petals, and marigold florets build valid meshes', () => {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.1, 0.2, 0.05),
    new THREE.Vector3(0.2, 0.4, 0),
  ]);
  const limb = createTaperedLimbGeometry(curve, (t) => 0.035 * (1 - 0.4 * t));
  const petal = createCarvedLotusPetalGeometry(0.08, 0.09, 0.025);
  const marigold = createMarigoldFloretGeometry(0.044);
  assertFiniteGeometry(limb, 'Limb');
  assertFiniteGeometry(petal, 'LotusPetal');
  assertFiniteGeometry(marigold, 'Marigold');

  // Verify limb side-wall normals point outward radially from the curve axis
  const pos = limb.getAttribute('position');
  const norm = limb.getAttribute('normal');
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  let outwardChecks = 0;
  for (let i = 0; i < pos.count - 2; i++) {
    v.set(pos.getX(i), pos.getY(i), pos.getZ(i));
    n.set(norm.getX(i), norm.getY(i), norm.getZ(i));
    const t = THREE.MathUtils.clamp(v.y / 0.4, 0, 1);
    const center = curve.getPointAt(t);
    const radial = v.clone().sub(center);
    if (radial.lengthSq() > 1e-6) {
      assert.ok(
        radial.dot(n) > 0,
        `Expected outward limb normal at vertex ${i}, dot=${radial.dot(n).toFixed(4)}`,
      );
      outwardChecks++;
    }
  }
  assert.ok(outwardChecks > 100);
});

import { createLumbiniTextures } from './lumbiniTextures';
import {
  applySanctumWeatheringShader,
  buildDetailedSanctuaryWallLantern,
  createSanctumAtmosphereParticles,
} from './mayaDeviAtmosphere';

test('createLumbiniTextures builds 1024px Mauryan brick PBR suite with displacement map', () => {
  const tex = createLumbiniTextures(8);
  assert.equal((tex.mauryaBrickMap.image as { width: number }).width, 1024);
  assert.equal((tex.mauryaBrickNormal.image as { width: number }).width, 1024);
  assert.equal((tex.mauryaBrickRough.image as { width: number }).width, 1024);
  assert.equal((tex.mauryaBrickAo.image as { width: number }).width, 1024);
  assert.equal((tex.mauryaBrickDisp.image as { width: number }).width, 1024);
  assert.equal(tex.mauryaBrickMap.colorSpace, THREE.SRGBColorSpace);
  assert.equal(tex.mauryaBrickDisp.colorSpace, THREE.NoColorSpace);
  tex.dispose();
});

test('applySanctumWeatheringShader injects unique program cache key and weathering uniforms', () => {
  const mat = new THREE.MeshStandardMaterial({ color: 0xc29e74 });
  const binding = applySanctumWeatheringShader(mat, {
    cacheKey: 'test-weather-key',
    minRelY: 0,
    maxRelY: 0.4,
    mossStrength: 0.35,
    dampDarken: 0.72,
    initialAnchorY: 1.0,
  });
  assert.equal(mat.customProgramCacheKey(), 'test-weather-key');
  assert.equal(binding.uniforms.uWeatherAnchorY.value, 1.0);
  assert.equal(binding.uniforms.uWeatherMossStrength.value, 0.35);

  const mockShader = {
    uniforms: {} as Record<string, THREE.IUniform>,
    vertexShader: 'void main() {\n#include <project_vertex>\n}',
    fragmentShader: 'void main() {\n#include <color_fragment>\n#include <roughnessmap_fragment>\n}',
  };
  mat.onBeforeCompile(mockShader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
  assert.ok(mockShader.vertexShader.includes('vWeatherWorldPos'));
  assert.ok(mockShader.fragmentShader.includes('sanctumMossAmount'));
  assert.ok(mockShader.fragmentShader.includes('sanctumValueNoise3'));
  assert.equal(mockShader.uniforms.uWeatherAnchorY, binding.uniforms.uWeatherAnchorY);
});

test('buildDetailedSanctuaryWallLantern produces composite multi-part lantern group and flame', () => {
  const dummyMat = new THREE.MeshStandardMaterial({ color: 0xd4a342 });
  const result = buildDetailedSanctuaryWallLantern({
    giltGoldMat: dummyMat,
    warmBronzeMat: dummyMat,
    darkMetalMat: dummyMat,
    flameGlowMat: dummyMat,
  });
  let meshCount = 0;
  result.group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) meshCount++;
  });
  assert.ok(meshCount >= 20, `Expected intricate multi-part wall lantern (>=20 meshes), got ${meshCount}`);
  assert.ok(result.flameGroup.children.length >= 2, 'Expected animated flame core and outer cone');
});

test('createSanctumAtmosphereParticles spawns finite shaft dust and statue/stone aura particles', () => {
  const atm = createSanctumAtmosphereParticles([
    { pos: [-7.2, 3.45, 7.2], rot: [0.54, 0, -0.14] },
    { pos: [7.2, 3.45, 7.2], rot: [0.54, 0, 0.14] },
  ]);
  const pointSets: THREE.Points[] = [];
  atm.group.traverse((obj) => {
    if ((obj as THREE.Points).isPoints) pointSets.push(obj as THREE.Points);
  });
  assert.equal(pointSets.length, 2, 'Expected both shaft dust and statue/stone aura particle sets');
  for (const pts of pointSets) {
    const pos = pts.geometry.getAttribute('position');
    assert.ok(pos.count >= 200, `Expected dense particles, got ${pos.count}`);
    for (let i = 0; i < pos.count; i++) {
      assert.ok(Number.isFinite(pos.getX(i)) && Number.isFinite(pos.getY(i)) && Number.isFinite(pos.getZ(i)));
    }
  }
});

import { buildExcavatedBrickRuin, buildPeaceLantern } from './lumbiniShrines';
import { buildDetailedLumbiniBench } from './lumbiniGardenCraft';
import { REFLECTIVE_WATER_ENV_UNIFORMS } from './waterShader';

test('buildPeaceLantern constructs ornate multi-material pagoda lantern without extra lights', () => {
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xcab08f });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xba8438 });
  const glowMat = new THREE.MeshStandardMaterial({ color: 0xfff5cb });
  const lantern = buildPeaceLantern(stoneMat, bronzeMat, glowMat);

  let meshCount = 0;
  let totalVerts = 0;
  let lightCount = 0;
  lantern.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      meshCount++;
      const pos = (obj as THREE.Mesh).geometry.getAttribute('position');
      if (pos) totalVerts += pos.count;
    }
    if ((obj as THREE.Light).isLight) lightCount++;
  });

  assert.ok(meshCount >= 8, `Expected multi-material Chaitya pagoda lantern (>=8 meshes), got ${meshCount}`);
  assert.ok(totalVerts > 4000, `Expected high-detail Chaitya-Dipa lantern geometry (>4000 vertices), got ${totalVerts}`);
  assert.equal(lightCount, 0, 'Peace lantern should not spawn extra unpooled PointLights');
});

test('buildDetailedLumbiniBench builds sculpted granite legs, oiled teak slats, and bronze hardware', () => {
  const bench = buildDetailedLumbiniBench();
  let meshCount = 0;
  let totalVerts = 0;
  bench.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      meshCount++;
      const pos = (obj as THREE.Mesh).geometry.getAttribute('position');
      if (pos) totalVerts += pos.count;
    }
  });
  const bb = new THREE.Box3().setFromObject(bench);
  assert.ok(meshCount >= 5, `Expected multi-material bench (>=5 meshes), got ${meshCount}`);
  assert.ok(totalVerts > 2500, `Expected complex carved bench geometry (>2500 vertices), got ${totalVerts}`);
  assert.ok(bb.min.y >= -0.01 && bb.min.y <= 0.02, `Bench should sit grounded at y=0, got ${bb.min.y}`);
  assert.ok(bb.max.y >= 0.85, `Bench backrest should reach >=0.85m, got ${bb.max.y}`);
});

test('buildExcavatedBrickRuin constructs Triratha votive stupa ruin with world-scaled UVs and shrine niches', () => {
  const mat = new THREE.MeshStandardMaterial({ color: 0xf4e4d8 });
  const ruin = buildExcavatedBrickRuin(mat, 3.6, 1.05, 3.0, { variantIndex: 2 });
  let meshCount = 0;
  let totalVerts = 0;
  ruin.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      meshCount++;
      const pos = (obj as THREE.Mesh).geometry.getAttribute('position');
      if (pos) totalVerts += pos.count;
    }
  });
  const bb = new THREE.Box3().setFromObject(ruin);
  assert.ok(meshCount >= 6, `Expected multi-material votive stupa ruin (>=6 meshes), got ${meshCount}`);
  assert.ok(totalVerts > 3500, `Expected detailed archaeological stupa geometry (>3500 vertices), got ${totalVerts}`);
  assert.ok(bb.min.y >= -0.01 && bb.min.y <= 0.02, `Ruin sits grounded at y=0, got ${bb.min.y}`);
  assert.ok(bb.max.y > 1.6, `Votive stupa drum & Chaitya crown should rise >1.6m, got ${bb.max.y}`);
});

test('REFLECTIVE_WATER_ENV_UNIFORMS exposes player proximity & speed wave uniforms', () => {
  assert.ok(REFLECTIVE_WATER_ENV_UNIFORMS.uPlayerWaterPos.value instanceof THREE.Vector3);
  assert.equal(typeof REFLECTIVE_WATER_ENV_UNIFORMS.uPlayerWaterSpeed.value, 'number');
  assert.equal(typeof REFLECTIVE_WATER_ENV_UNIFORMS.uPlayerPondProximity.value, 'number');
});

import { createDetailedBrassSukundaDiyo } from './janakiMandirCraft';
import { buildDetailedNativitySteleEnsemble } from './mayaDeviSanctuaryCraft';

test('createDetailedBrassSukundaDiyo exposes flameGroup child so brass lamp never scales with flame', () => {
  const mat = new THREE.MeshStandardMaterial({ color: 0xd4a342 });
  const lamp = createDetailedBrassSukundaDiyo(mat, mat, mat, 0.68, true);
  assert.equal(lamp.scale.y, 0.68);
  const flame = lamp.userData.flameGroup as THREE.Object3D | undefined;
  assert.ok(flame && flame !== lamp, 'Expected distinct flameGroup inside Sukunda Diyo');
  assert.ok(lamp.children.includes(flame), 'flameGroup should be a child of the brass Sukunda Diyo');
});

test('buildDetailedNativitySteleEnsemble constructs high-detail 3-statue ensemble', () => {
  const tex = createLumbiniTextures(8);
  const mat = new THREE.MeshStandardMaterial({ color: 0xc29e74 });
  const stele = buildDetailedNativitySteleEnsemble(tex, {
    chunarStoneMat: mat,
    giltGoldMat: mat,
    warmBronzeMat: mat,
    darkMetalMat: mat,
    timberMat: mat,
    brickMat: mat,
    flameGlowMat: mat,
  });
  let meshCount = 0;
  let totalVerts = 0;
  stele.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      meshCount++;
      const pos = (obj as THREE.Mesh).geometry.getAttribute('position');
      if (pos) totalVerts += pos.count;
    }
  });
  assert.ok(meshCount >= 110, `Expected high-detail 3-statue ensemble (>=110 meshes), got ${meshCount}`);
  assert.ok(totalVerts >= 35000, `Expected high-resolution statue geometry (>=35000 vertices), got ${totalVerts}`);
  tex.dispose();
});

import { createMonumentalBabyBuddhaMonument } from './lumbiniBuddhaSculpt';
import {
  buildDetailedLumbiniBollards,
  buildDetailedOverlookBalustrade,
  buildRealisticLumbiniHedges,
} from './lumbiniGardenCraft';

test('createMonumentalBabyBuddhaMonument builds realistic Golden Baby Buddha, basalt lotus basin, marigold garlands & shrub ring', () => {
  const mat = new THREE.MeshStandardMaterial({ color: 0xd4a342 });
  const mats = {
    skinMat: mat,
    robeMat: mat,
    hairMat: mat,
    goldMat: mat,
    bronzeMat: mat,
    stonePlinthMat: mat,
    crimsonLacquerMat: mat,
    flameMat: mat,
  };
  const riverNormal = new THREE.Texture();
  riverNormal.repeat.set(3, 24);
  const monument = createMonumentalBabyBuddhaMonument(mats, mat, { waterNormal: riverNormal });
  const basinWater = monument.getObjectByName('BabyBuddhaBasinWater') as THREE.Mesh | undefined;
  assert.ok(basinWater && basinWater.isMesh, 'Expected named BabyBuddhaBasinWater mesh');
  const basinMat = basinWater.material as THREE.MeshStandardMaterial;
  assert.equal(basinMat.normalMap, null, 'Circular Baby Buddha basin must not use anisotropic river waterNormal');
  assert.equal(basinMat.depthWrite, false, 'Translucent basin water should disable depthWrite for clear Fresnel optics');
  let meshCount = 0;
  let instCount = 0;
  let totalVerts = 0;
  monument.traverse((obj) => {
    if ((obj as THREE.InstancedMesh).isInstancedMesh) {
      const im = obj as THREE.InstancedMesh;
      instCount += im.count;
      const pos = im.geometry.getAttribute('position');
      if (pos) totalVerts += pos.count;
      assertFiniteGeometry(im.geometry, im.name || 'BabyBuddhaInstanced');
    } else if ((obj as THREE.Mesh).isMesh) {
      meshCount++;
      const mesh = obj as THREE.Mesh;
      const pos = mesh.geometry.getAttribute('position');
      if (pos) totalVerts += pos.count;
      assertFiniteGeometry(mesh.geometry, mesh.name || 'BabyBuddhaMesh');
    }
  });
  const bb = new THREE.Box3().setFromObject(monument);
  assert.ok(meshCount >= 35, `Expected high-detail multi-part Baby Buddha & lotus pool (>=35 meshes), got ${meshCount}`);
  assert.ok(instCount >= 650, `Expected >=650 instanced spiral curls/marigolds/shrub sprigs/petals, got ${instCount}`);
  assert.ok(totalVerts >= 20000, `Expected rich curved sculpture geometry (>=20000 unique verts), got ${totalVerts}`);
  assert.ok(bb.min.y >= -0.02 && bb.min.y <= 0.05, `Monument should sit grounded near y=0, got ${bb.min.y}`);
  assert.ok(bb.max.y >= 4.2, `Baby Buddha monument should rise >4.2m, got ${bb.max.y}`);

  const fig = monument.getObjectByName('BabyBuddhaFigure');
  const head = monument.getObjectByName('BabyBuddhaHead');
  const rightHand = monument.getObjectByName('RightHandSkyward');
  const leftHand = monument.getObjectByName('LeftHandEarthward');
  assert.ok(fig && head && rightHand && leftHand, 'Expected named figure, head, and left/right hand groups');

  monument.updateMatrixWorld(true);
  const figBox = new THREE.Box3().setFromObject(fig);
  const headBox = new THREE.Box3().setFromObject(head);
  const ratio = (figBox.max.y - figBox.min.y) / (headBox.max.y - headBox.min.y);
  assert.ok(ratio >= 3.7, `Expected realistic statue-to-head ratio (>=3.7), got ${ratio.toFixed(2)}`);

  const rHandBox = new THREE.Box3().setFromObject(rightHand);
  const lHandBox = new THREE.Box3().setFromObject(leftHand);
  assert.ok(rHandBox.max.x < 0, `Right arm/hand should be on -X side for +Z facing statue, got max.x=${rHandBox.max.x}`);
  assert.ok(lHandBox.min.x > 0, `Left arm/hand should be on +X side for +Z facing statue, got min.x=${lHandBox.min.x}`);
  assert.ok(
    rHandBox.max.y - lHandBox.max.y > 0.65,
    `Right hand must point skyward clearly above lowered left hand (diff=${(rHandBox.max.y - lHandBox.max.y).toFixed(2)})`,
  );

  const lamps = monument.userData.butterLamps as
    | Array<{ lampIndex: number; flameGroup: THREE.Group; haloMesh: THREE.Mesh }>
    | undefined;
  assert.ok(Array.isArray(lamps) && lamps.length === 8, 'Expected 8 interactive butter lamps around lotus basin');
  for (const lamp of lamps!) {
    assert.equal(lamp.flameGroup.visible, true, 'Butter lamp flame should be burning and visible');
    assert.ok(lamp.flameGroup.scale.y >= 0.8, 'Butter lamp flame starts at full burning scale');
    const haloMat = lamp.haloMesh.material as THREE.MeshBasicMaterial;
    assert.ok(haloMat.opacity > 0.2, 'Butter lamp halo emits warm additive glow');
  }
  const ritualLight = monument.userData.ritualLampLight as THREE.PointLight | undefined;
  assert.ok(ritualLight instanceof THREE.PointLight && ritualLight.intensity > 0, 'Ritual lamp PointLight starts illuminated');
  for (let b = 0; b < 4; b++) {
    assert.ok(monument.getObjectByName(`DhupaIncenseBrazier_${b}`), `Expected bronze incense brazier #${b}`);
  }
});

test('buildDetailedLumbiniBollards and buildDetailedOverlookBalustrade construct intricate carved granite & bronze details', () => {
  const bollards = buildDetailedLumbiniBollards(
    [
      [-6.4, 48.5],
      [-6.4, 45.5],
    ],
    { chainLinks: [[0, 1]] },
  );
  let bInst = 0;
  let bMesh = 0;
  bollards.traverse((obj) => {
    if ((obj as THREE.InstancedMesh).isInstancedMesh) {
      bInst++;
      assert.equal(obj.userData.nonCollidable, true);
    } else if ((obj as THREE.Mesh).isMesh) {
      bMesh++;
      assert.equal(obj.userData.nonCollidable, true);
    }
  });
  assert.equal(bInst, 4, 'Expected 4 instanced layers (basalt plinth, granite shaft, bronze collar, brass Kalash)');
  assert.equal(bMesh, 1, 'Expected draped catenary chain swag mesh');

  const rail = buildDetailedOverlookBalustrade(-3.15, 7.8, 25.2, 8);
  let rMeshes = 0;
  let rVerts = 0;
  rail.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      rMeshes++;
      rVerts += (obj as THREE.Mesh).geometry.getAttribute('position').count;
    }
  });
  const rbb = new THREE.Box3().setFromObject(rail);
  assert.equal(rMeshes, 4, 'Expected 4 material meshes (basalt curb, granite piers/balusters, bronze, gilt)');
  assert.ok(rVerts > 15000, `Expected high-detail carved balustrade (>15000 verts), got ${rVerts}`);
  assert.ok(rbb.min.y <= 0.03, `Overlook curb must rest flush on terrace pavers (min.y=${rbb.min.y})`);
});

test('buildRealisticLumbiniHedges builds planter curbs, compact BVH core, and instanced 3D leaf sprigs', () => {
  const brickMat = new THREE.MeshStandardMaterial({ color: 0xba6a49 });
  const hedges = buildRealisticLumbiniHedges(
    [
      [-8.9, 35.1, 0.68, 7.6],
      [-16.4, 31.2, 13.8, 0.68],
    ],
    brickMat,
  );
  let collidableCoreCount = 0;
  let sprigCount = 0;
  hedges.traverse((obj) => {
    if ((obj as THREE.InstancedMesh).isInstancedMesh) {
      const im = obj as THREE.InstancedMesh;
      if (im.userData.nonCollidable) {
        sprigCount += im.count;
      } else {
        collidableCoreCount += im.count;
      }
    }
  });
  assert.equal(collidableCoreCount, 2, 'Expected exact collidable core count matching hedge entries');
  assert.ok(sprigCount >= 90, `Expected dense 3D botanical sprig instances (>=90), got ${sprigCount}`);
});

import {
  buildAuthenticAshokaPillar,
  buildSacredBodhiChautara,
  buildThaiMarbleSanctuary,
  buildToranaGate,
} from './lumbiniShrines';
import { buildMyanmarGoldenPagoda } from './lumbiniMyanmarPagoda';

test('buildAuthenticAshokaPillar constructs stepped enclosure, crown, and cameraOccluders', () => {
  const tex = createLumbiniTextures(4);
  const mat = new THREE.MeshStandardMaterial({ color: 0xd6c3a4 });
  const pillar = buildAuthenticAshokaPillar(
    mat,
    mat,
    mat,
    mat,
    tex.brahmiEdictMap,
    tex.brahmiEdictNormal,
  );
  let meshCount = 0;
  pillar.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      meshCount++;
      assertFiniteGeometry((obj as THREE.Mesh).geometry, obj.name || 'AshokaMesh', 3);
    }
  });
  const occluders = pillar.userData.cameraOccluderMeshes as THREE.Object3D[] | undefined;
  assert.ok(meshCount >= 20, `Expected >=20 meshes in Ashoka Pillar, got ${meshCount}`);
  assert.ok(Array.isArray(occluders) && occluders.length >= 3, 'Expected >=3 cameraOccluderMeshes on Ashoka Pillar');

  const offeringFlames = pillar.userData.offeringFlames as THREE.Group[] | undefined;
  const flameAnimNode = pillar.userData.flameAnimNode as THREE.Object3D | undefined;
  assert.ok(Array.isArray(offeringFlames) && offeringFlames.length === 4, 'Expected 4 realistic offering flame rigs on Ashoka Pillar');
  assert.ok(flameAnimNode && typeof flameAnimNode.userData.onFlickerUpdate === 'function', 'Expected animated flame controller on Ashoka Pillar');
  for (const rig of offeringFlames!) {
    let shaderCount = 0;
    let additiveGlowCount = 0;
    let coneCount = 0;
    rig.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        if (m.geometry instanceof THREE.ConeGeometry) coneCount++;
        const mat = m.material as THREE.Material;
        if ((mat as THREE.ShaderMaterial).isShaderMaterial) shaderCount++;
        if (mat.transparent && mat.blending === THREE.AdditiveBlending) additiveGlowCount++;
      }
    });
    assert.equal(coneCount, 0, 'Ashoka bowl fire must not use rigid plastic ConeGeometry');
    assert.ok(shaderCount >= 3, `Expected >=3 volumetric flame shader layers per bowl, got ${shaderCount}`);
    assert.ok(additiveGlowCount >= 3, `Expected additive flame core/wisp/corona glow layers, got ${additiveGlowCount}`);
  }
  tex.dispose();
});

test('buildSacredBodhiChautara anchors dense heart-leaf canopy around solid trunk core without sky floaters', () => {
  const mat = new THREE.MeshStandardMaterial({ color: 0xc29e74 });
  const bodhi = buildSacredBodhiChautara(mat, mat, mat, mat, mat, mat);
  const occluders = bodhi.userData.cameraOccluderMeshes as THREE.Object3D[] | undefined;
  assert.ok(Array.isArray(occluders) && occluders.length >= 5, 'Expected >=5 cameraOccluderMeshes including trunkCore');

  const leafMeshes: THREE.InstancedMesh[] = [];
  bodhi.traverse((obj) => {
    if ((obj as THREE.InstancedMesh).isInstancedMesh) {
      const im = obj as THREE.InstancedMesh;
      if (im.count >= 1000) leafMeshes.push(im);
    } else if ((obj as THREE.Mesh).isMesh) {
      assertFiniteGeometry((obj as THREE.Mesh).geometry, obj.name || 'BodhiMesh', 3);
    }
  });
  assert.ok(leafMeshes.length >= 1, 'Expected dense InstancedMesh Pipal canopy leaves (>=1000)');
  const leafMesh = leafMeshes[0];

  const dummy = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  let minY = Infinity;
  let maxR = 0;
  for (let i = 0; i < leafMesh.count; i++) {
    leafMesh.getMatrixAt(i, dummy);
    pos.setFromMatrixPosition(dummy);
    minY = Math.min(minY, pos.y);
    maxR = Math.max(maxR, Math.hypot(pos.x, pos.z));
  }
  assert.ok(minY >= 4.0, `Expected lowest Bodhi canopy sprig >=4.0m, got ${minY.toFixed(2)}`);
  assert.ok(maxR <= 4.8, `Expected all Bodhi leaves tightly anchored within 4.8m of trunk, got ${maxR.toFixed(2)}`);
});

test('buildToranaGate and buildThaiMarbleSanctuary construct high-detail non-clipping architecture', () => {
  const mat = new THREE.MeshStandardMaterial({ color: 0xd9cdb8 });
  const heroMats = {
    skinMat: mat,
    robeMat: mat,
    hairMat: mat,
    goldMat: mat,
    bronzeMat: mat,
    stonePlinthMat: mat,
    crimsonLacquerMat: mat,
    flameMat: mat,
  };
  const torana = buildToranaGate(mat, mat, mat, mat);
  let tMeshes = 0;
  let tVerts = 0;
  torana.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      tMeshes++;
      tVerts += (obj as THREE.Mesh).geometry.getAttribute('position').count;
      assertFiniteGeometry((obj as THREE.Mesh).geometry, obj.name || 'ToranaMesh', 3);
    }
  });
  assert.ok(tMeshes >= 25, `Expected >=25 Torana meshes, got ${tMeshes}`);
  assert.ok(tVerts > 5000, `Expected >5000 Torana vertices, got ${tVerts}`);
  const toranaBox = new THREE.Box3().setFromObject(torana);
  assert.ok(toranaBox.max.y > 7.2, `Expected ornate 3-tier Torana Dharmachakra >7.2m, got ${toranaBox.max.y.toFixed(2)}`);

  const thai = buildThaiMarbleSanctuary(mat, mat, mat, heroMats);
  const thaiBox = new THREE.Box3().setFromObject(thai.group);
  const thaiOccluders = thai.group.userData.cameraOccluderMeshes as THREE.Object3D[] | undefined;
  assert.ok(thaiBox.max.y > 9.5, `Expected Thai Sanctuary roof spire >9.5m, got ${thaiBox.max.y}`);
  assert.ok(thai.light.position.y > 5.4, `Expected Thai Sanctuary light >5.4m, got ${thai.light.position.y}`);
  assert.ok(Array.isArray(thaiOccluders) && thaiOccluders.length >= 3, 'Expected >=3 Thai Sanctuary cameraOccluders');
});

test('buildMuseumCausewayBridge builds vaulted arch, radial voussoirs, and turned balustrades cleanly', async () => {
  const { buildMuseumCausewayBridge } = await import('./lumbiniBridgeAndToranaCraft');
  const mat = new THREE.MeshStandardMaterial({ color: 0xd9cdb8 });
  const bridge = buildMuseumCausewayBridge('z', 0, 56.3, 8.6, 6.8, {
    terracottaMat: mat,
    brickMat: mat,
    chunarMat: mat,
    bronzeMat: mat,
  });
  let meshCount = 0;
  let vertCount = 0;
  bridge.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      meshCount++;
      vertCount += (obj as THREE.Mesh).geometry.getAttribute('position').count;
      assertFiniteGeometry((obj as THREE.Mesh).geometry, obj.name || 'BridgeMesh', 3);
    }
  });
  const bb = new THREE.Box3().setFromObject(bridge);
  assert.ok(meshCount >= 90, `Expected >=90 detailed bridge parts, got ${meshCount}`);
  assert.ok(vertCount > 12000, `Expected >12000 bridge vertices, got ${vertCount}`);
  assert.ok(bb.min.y < -0.7 && bb.max.y > 1.4, `Expected submerged cutwaters & elevated stone balusters, got [${bb.min.y.toFixed(2)}, ${bb.max.y.toFixed(2)}]`);

  // Cutwater masonry piers must seat cleanly below overhanging Chunar caps (zero Z-fighting) and never collide with spandrel medallions
  bridge.updateMatrixWorld(true);
  const cutPiers: THREE.Box3[] = [];
  const cutCaps: THREE.Box3[] = [];
  const medFrames: THREE.Box3[] = [];
  bridge.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const box = new THREE.Box3().setFromObject(obj);
    if (obj.name === 'BridgeCutwaterPier') cutPiers.push(box);
    else if (obj.name === 'BridgeCutwaterCap') cutCaps.push(box);
    else if (obj.name === 'BridgeSpandrelMedallionFrame') medFrames.push(box);
  });
  assert.equal(cutPiers.length, 2);
  assert.equal(cutCaps.length, 2);
  assert.equal(medFrames.length, 4);
  for (let i = 0; i < 2; i++) {
    assert.ok(
      cutPiers[i].max.y <= cutCaps[i].max.y - 0.04,
      `Cutwater brick pier top (${cutPiers[i].max.y.toFixed(3)}) must stay cleanly inside stone cap top (${cutCaps[i].max.y.toFixed(3)})`,
    );
    assert.ok(
      cutPiers[i].min.x >= cutCaps[i].min.x - 0.01 && cutPiers[i].max.x <= cutCaps[i].max.x + 0.01,
      'Pointed cutwater pier noses must be fully covered by overhanging cap slab',
    );
  }
  for (const frameBox of medFrames) {
    for (const capBox of cutCaps) {
      assert.equal(
        frameBox.intersectsBox(capBox),
        false,
        'Spandrel medallion frame must never collide with cutwater stone cap',
      );
    }
  }
});

test('buildMyanmarGoldenPagoda builds ornate floodlight masts, blue pedestals, medallions, and pagoda spires', () => {
  const mat = new THREE.MeshStandardMaterial({ color: 0xded6c8 });
  const heroMats = {
    skinMat: mat,
    robeMat: mat,
    hairMat: mat,
    goldMat: mat,
    bronzeMat: mat,
    stonePlinthMat: mat,
    crimsonLacquerMat: mat,
    flameMat: mat,
  };
  const pagoda = buildMyanmarGoldenPagoda(mat, mat, mat, mat, mat, mat, mat, heroMats);
  let meshCount = 0;
  pagoda.traverse((obj) => {
    if ((obj as THREE.InstancedMesh).isInstancedMesh) {
      assertFiniteGeometry((obj as THREE.InstancedMesh).geometry, obj.name || 'MyanmarInst', 3);
    } else if ((obj as THREE.Mesh).isMesh) {
      meshCount++;
      assertFiniteGeometry((obj as THREE.Mesh).geometry, obj.name || 'MyanmarMesh', 3);
    }
  });
  const bb = new THREE.Box3().setFromObject(pagoda);
  assert.ok(meshCount >= 40, `Expected >=40 Myanmar Pagoda meshes, got ${meshCount}`);
  assert.ok(Number.isFinite(bb.min.y) && Number.isFinite(bb.max.y) && bb.max.y > 12, 'Expected full gilded Shwedagon-inspired spire');
  assert.ok(bb.max.z >= 8.3 && bb.min.z <= -8.3, 'Expected full 16.8m forecourt depth');

  // Verify ZERO golden Sein-Taung crests obstruct any cardinal portal opening (|x| < 1.56 or |z| < 1.56 on z/x = ±6.14)
  const instPos = new THREE.Vector3();
  const instMat = new THREE.Matrix4();
  pagoda.traverse((obj) => {
    if (
      (obj as THREE.InstancedMesh).isInstancedMesh &&
      (obj.name === 'seinTaungCrests' || obj.name === 'seinTaungCrestRibs' || obj.name === 'seinTaungCrestSill')
    ) {
      const im = obj as THREE.InstancedMesh;
      for (let i = 0; i < im.count; i++) {
        im.getMatrixAt(i, instMat);
        instPos.setFromMatrixPosition(instMat);
        if (Math.abs(Math.abs(instPos.z) - 6.14) < 0.15) {
          assert.ok(
            Math.abs(instPos.x) >= 1.56,
            `Portal N/S edge must not have obstructing crest (${obj.name}) at x=${instPos.x.toFixed(2)}, z=${instPos.z.toFixed(2)}`,
          );
        }
        if (Math.abs(Math.abs(instPos.x) - 6.14) < 0.15) {
          assert.ok(
            Math.abs(instPos.z) >= 1.56,
            `Portal E/W edge must not have obstructing crest (${obj.name}) at x=${instPos.x.toFixed(2)}, z=${instPos.z.toFixed(2)}`,
          );
        }
      }
    }
  });

  // Verify detailed ceramic offering pot exists with saucer + vessel + water + floating lotus parts
  const potObj = pagoda.getObjectByName('detailedCeramicOfferingPot');
  assert.ok(potObj, 'Expected detailedCeramicOfferingPot in Myanmar Pagoda');
  let potSubMeshes = 0;
  potObj.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) potSubMeshes++;
  });
  assert.ok(potSubMeshes >= 10, `Expected detailed multi-part offering pot (>=10 sub-meshes), got ${potSubMeshes}`);
});

test('createMonumentalSeatedBuddha builds complete draped Sanghati robe and multi-segment sculpted hands', async () => {
  const { createMonumentalSeatedBuddha } = await import('./lumbiniBuddhaSculpt');
  const mat = new THREE.MeshStandardMaterial({ color: 0xd9a83c });
  const mats = {
    skinMat: mat,
    robeMat: mat,
    hairMat: mat,
    goldMat: mat,
    bronzeMat: mat,
    stonePlinthMat: mat,
    crimsonLacquerMat: mat,
    flameMat: mat,
  };
  const dhyanaBuddha = createMonumentalSeatedBuddha(mats, { pose: 'dhyana', withAlmsBowl: true });
  let meshCount = 0;
  let totalVerts = 0;
  dhyanaBuddha.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      meshCount++;
      totalVerts += (o as THREE.Mesh).geometry.getAttribute('position').count;
      assertFiniteGeometry((o as THREE.Mesh).geometry, o.name || 'BuddhaMesh', 3);
    }
  });
  assert.ok(meshCount >= 95, `Expected detailed Buddha with articulated phalanges & full robe (>=95 meshes), got ${meshCount}`);
  assert.ok(totalVerts >= 14000, `Expected high-resolution Buddha sculpt (>=14000 verts), got ${totalVerts}`);
});

test('createLumbiniTextures builds 1024px compacted red-soil PBR suite and Maya Devi interior pit uses matte red soil instead of bricks', async () => {
  const { buildMayaDeviTemple } = await import('./lumbiniMayaDevi');
  const tex = createLumbiniTextures(8);
  assert.equal((tex.redSoilMap.image as { width: number }).width, 1024);
  assert.equal((tex.redSoilNormal.image as { width: number }).width, 1024);
  assert.equal((tex.redSoilRough.image as { width: number }).width, 1024);
  assert.equal((tex.redSoilAo.image as { width: number }).width, 1024);
  assert.equal((tex.redSoilDisp.image as { width: number }).width, 1024);
  assert.equal(tex.redSoilMap.colorSpace, THREE.SRGBColorSpace);
  assert.equal(tex.redSoilDisp.colorSpace, THREE.NoColorSpace);

  const stdMat = new THREE.MeshStandardMaterial({ color: 0xc29e74 });
  const temple = buildMayaDeviTemple(tex, {
    whiteBrickMat: stdMat,
    stuccoWhiteMat: stdMat,
    brickMat: stdMat,
    terracottaCapMat: stdMat,
    chunarStoneMat: stdMat,
    giltGoldMat: stdMat,
    warmBronzeMat: stdMat,
    darkMetalMat: stdMat,
    timberMat: stdMat,
    glassTintMat: stdMat,
    flameGlowMat: stdMat,
    heroMats: {
      skinMat: stdMat,
      robeMat: stdMat,
      hairMat: stdMat,
      goldMat: stdMat,
      bronzeMat: stdMat,
      stonePlinthMat: stdMat,
      crimsonLacquerMat: stdMat,
      flameMat: stdMat,
    },
  });

  let deepSoilMat: THREE.MeshStandardMaterial | null = null;
  let upperSoilMat: THREE.MeshStandardMaterial | null = null;
  temple.group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = (obj as THREE.Mesh).material as THREE.MeshStandardMaterial;
      if (m?.name === 'MayaDeviRedSoilDeep') deepSoilMat = m;
      if (m?.name === 'MayaDeviRedSoilUpper') upperSoilMat = m;
    }
  });
  assert.ok(deepSoilMat, 'Expected MayaDeviRedSoilDeep material in excavated sanctum pit');
  assert.ok(upperSoilMat, 'Expected MayaDeviRedSoilUpper material in excavated sanctum pit');
  assert.ok((deepSoilMat as THREE.MeshStandardMaterial).roughness >= 0.94);
  assert.equal((deepSoilMat as THREE.MeshStandardMaterial).metalness, 0);
  assert.equal((deepSoilMat as THREE.MeshStandardMaterial).map, tex.redSoilMap);
  assert.equal((upperSoilMat as THREE.MeshStandardMaterial).map, tex.redSoilMap);
  tex.dispose();
});

test('buildThaiMarbleSanctuary separates gold lotus capitals from white marble cornice beams and uses white marble top deck', () => {
  const marbleMat = new THREE.MeshStandardMaterial({ name: 'WhiteThaiMarble', color: 0xf9f7f2 });
  const goldMat = new THREE.MeshStandardMaterial({ name: 'GoldThai', color: 0xf4c85b });
  const crimsonMat = new THREE.MeshStandardMaterial({ name: 'CrimsonThai', color: 0x8f221d });
  const heroMats = {
    skinMat: goldMat,
    robeMat: goldMat,
    hairMat: goldMat,
    goldMat,
    bronzeMat: goldMat,
    stonePlinthMat: marbleMat,
    crimsonLacquerMat: crimsonMat,
    flameMat: goldMat,
  };
  const thai = buildThaiMarbleSanctuary(marbleMat, goldMat, crimsonMat, heroMats);
  thai.group.updateMatrixWorld(true);

  let terraceMarbleDeckCount = 0;
  let goldCapitalMaxY = -Infinity;
  let beamMinY = Infinity;
  let latheCount = 0;
  thai.group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      const bb = new THREE.Box3().setFromObject(mesh);
      if (mesh.material === goldMat) {
        // Ensure zero full-7.7m gold slab on the terrace deck or oversized 4.4m solid ceiling sheet
        const sx = bb.max.x - bb.min.x;
        const sz = bb.max.z - bb.min.z;
        if (bb.min.y < 0.85 && bb.max.y > 0.72) {
          assert.ok(sx < 1.0 || sz < 1.0, `Expected narrow gold edge strip on deck, got ${sx.toFixed(2)}x${sz.toFixed(2)}`);
        }
        // Column capitals sit strictly below y = 6.12 (cleanly separated from y = 6.27 beam by abacus)
        if (bb.min.y >= 5.8 && bb.max.y <= 6.2) {
          goldCapitalMaxY = Math.max(goldCapitalMaxY, bb.max.y);
        }
      }
      if (mesh.material === marbleMat) {
        const sx = bb.max.x - bb.min.x;
        const sz = bb.max.z - bb.min.z;
        if (sx >= 7.5 && sz >= 7.5 && bb.min.y >= 0.65 && bb.max.y <= 0.82) {
          terraceMarbleDeckCount++;
        }
        if (bb.min.y >= 6.24 && bb.max.y <= 6.58 && (sx > 5.0 || sz > 5.0)) {
          beamMinY = Math.min(beamMinY, bb.min.y);
        }
      }
      if (mesh.geometry.type === 'LatheGeometry') {
        latheCount++;
      }
    }
  });
  assert.ok(terraceMarbleDeckCount >= 1, 'Expected crisp white marble sanctuary top terrace deck');
  assert.ok(goldCapitalMaxY > 5.9 && goldCapitalMaxY <= 6.12, `Expected gold capital top <= 6.12m, got ${goldCapitalMaxY.toFixed(3)}`);
  assert.ok(beamMinY >= 6.26, `Expected marble beam bottom >= 6.26m above capital/abacus, got ${beamMinY.toFixed(3)}`);
  assert.ok(latheCount >= 12, `Expected sculpted LatheGeometry balusters, finials & lotus capitals (>=12), got ${latheCount}`);
});

import {
  computeGeometrySignedVolume,
  createChowkMonumentalDeepastambha,
  createDetailedChowkLanternPost,
  createDetailedDeepastambha,
  createDetailedGuardianLion,
  createDetailedSanctumAltarpiece,
  createHangingBrassAkashdeep,
} from './janakiMandirCraft';
import { createJanakiMandir } from './janakiMandir';

test('createDetailedGuardianLion builds outward-wound lofted feline spine, closed limbs, curved mane, and sinuous tail', () => {
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe6b446 });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1c1410 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xf4eee6 });
  const tealMat = new THREE.MeshStandardMaterial({ color: 0x1e6068 });

  const lion = createDetailedGuardianLion(goldMat, bronzeMat, darkMat, stoneMat, tealMat);
  let meshCount = 0;
  let totalVerts = 0;
  let cylinderCount = 0;
  let tubeCount = 0;
  let latheCount = 0;
  let loftedCount = 0;
  lion.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      meshCount++;
      totalVerts += m.geometry.getAttribute('position').count;
      assertFiniteGeometry(m.geometry, m.name || 'GuardianLionMesh', 3);
      if (m.geometry.type === 'CylinderGeometry') cylinderCount++;
      if (m.geometry.type === 'TubeGeometry') tubeCount++;
      if (m.geometry.type === 'LatheGeometry') latheCount++;
      if (m.geometry.type === 'BufferGeometry') {
        loftedCount++;
        const vol = computeGeometrySignedVolume(m.geometry);
        assert.ok(vol > 0, `Custom lofted lion mesh must have positive outward signed volume, got ${vol}`);
      }
    }
  });
  const bb = new THREE.Box3().setFromObject(lion);
  assert.ok(meshCount >= 60, `Expected high-detail lion anatomy (>=60 meshes), got ${meshCount}`);
  assert.ok(totalVerts >= 6000, `Expected richly lofted lion geometry (>=6000 verts), got ${totalVerts}`);
  assert.equal(cylinderCount, 0, 'Lion torso must use continuous lofted feline spine rather than inverted jar CylinderGeometry');
  assert.equal(tubeCount, 0, 'Lion limbs and tail must use closed-cap lofts rather than open-ended TubeGeometry');
  assert.equal(latheCount, 0, 'Lion collar bell LatheGeometry must be removed');
  assert.ok(loftedCount >= 40, `Expected closed organic lofts for torso, limbs, tail & curved mane locks (>=40), got ${loftedCount}`);
  assert.ok(bb.min.y >= -0.01 && bb.max.y >= 1.95, `Lion sits grounded on pedestal up to ~2.0m, got [${bb.min.y.toFixed(2)}, ${bb.max.y.toFixed(2)}]`);
});

test('createChowkMonumentalDeepastambha aligns YXZ lotus petals cleanly outside brass base and keeps octagonal seat inside square inlay', () => {
  const mat = new THREE.MeshStandardMaterial({ color: 0xd4a342 });
  const deepa = createDetailedDeepastambha(mat, mat, mat, 1.0);
  let extrudePetals = 0;
  deepa.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      if (m.geometry.type === 'ExtrudeGeometry' && Math.abs(m.rotation.x) > 0.01) {
        extrudePetals++;
        assert.equal(m.rotation.order, 'YXZ', 'Radial lotus petals must use YXZ Euler order to tilt radially without burying');
      }
    }
  });
  assert.ok(extrudePetals >= 40, `Expected sculpted radial lotus petals (>=40), got ${extrudePetals}`);

  const tower = createChowkMonumentalDeepastambha(mat, mat, mat, mat, mat, mat);
  const found: { tealInlayBox?: THREE.Box3; seatMesh?: THREE.Mesh } = {};
  tower.updateMatrixWorld(true);
  tower.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh && obj.parent === tower) {
      const m = obj as THREE.Mesh;
      if (m.geometry.type === 'BoxGeometry') {
        const b = new THREE.Box3().setFromObject(m);
        if (b.min.y > 0.89 && b.max.y < 0.96) found.tealInlayBox = b;
      }
      if (m.geometry.type === 'CylinderGeometry') {
        const b = new THREE.Box3().setFromObject(m);
        if (b.min.y >= 0.94 && b.max.y <= 1.03) found.seatMesh = m;
      }
    }
  });
  assert.ok(found.tealInlayBox && found.seatMesh, 'Expected kapotaInlay and octagonal seatCap on pedestal crown');
  const seatPos = found.seatMesh.geometry.getAttribute('position');
  const v = new THREE.Vector3();
  let seatMinY = Infinity;
  let seatMaxAbsX = 0;
  let seatMaxAbsZ = 0;
  for (let i = 0; i < seatPos.count; i++) {
    v.fromBufferAttribute(seatPos, i).applyMatrix4(found.seatMesh.matrixWorld);
    seatMinY = Math.min(seatMinY, v.y);
    seatMaxAbsX = Math.max(seatMaxAbsX, Math.abs(v.x));
    seatMaxAbsZ = Math.max(seatMaxAbsZ, Math.abs(v.z));
  }
  assert.ok(
    seatMinY >= found.tealInlayBox.max.y - 0.002,
    `Octagonal seatCap must sit cleanly on top of teal inlay without Y overlap (${seatMinY} vs ${found.tealInlayBox.max.y})`,
  );
  assert.ok(
    seatMaxAbsX < found.tealInlayBox.max.x && seatMaxAbsZ < found.tealInlayBox.max.z,
    `Octagonal seatCap vertices must stay strictly inside square kapotaInlay bounds (${seatMaxAbsX.toFixed(3)}, ${seatMaxAbsZ.toFixed(3)} < ${found.tealInlayBox.max.x.toFixed(3)})`,
  );
});

test('createDetailedSanctumAltarpiece builds carved Ram-Janaki bronze murtis & Prabhavali arch without flat orange halo disc', () => {
  const mat = new THREE.MeshStandardMaterial({ color: 0xd4a342 });
  const altar = createDetailedSanctumAltarpiece({
    goldMat: mat,
    bronzeMat: mat,
    marbleMat: mat,
    whiteTrimMat: mat,
    crimsonClothMat: mat,
    marigoldMat: mat,
    flameMat: mat,
  });

  let meshCount = 0;
  let totalVerts = 0;
  let planeCount = 0;
  let latheCount = 0;
  let lotusPetalMeshes = 0;
  altar.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      meshCount++;
      totalVerts += m.geometry.getAttribute('position').count;
      assertFiniteGeometry(m.geometry, m.name || 'SanctumAltarMesh', 3);
      if (m.geometry.type === 'PlaneGeometry') planeCount++;
      if (m.geometry.type === 'LatheGeometry') latheCount++;
      if (m.geometry.type === 'ExtrudeGeometry') lotusPetalMeshes++;
    }
  });
  assert.equal(planeCount, 0, 'Sanctum altarpiece must NOT render a flat circular orange PlaneGeometry haloDisc');
  assert.ok(meshCount >= 140, `Expected intricate Ram-Janaki murtis, Prabhavali, Chhatra & Sukundas (>=140 meshes), got ${meshCount}`);
  assert.ok(totalVerts >= 18000, `Expected detailed carved bronze geometry (>=18000 verts), got ${totalVerts}`);
  assert.ok(latheCount >= 14, `Expected fluted dhoti/saree/crown/kalash/chhatra LatheGeometry parts (>=14), got ${latheCount}`);
  assert.ok(lotusPetalMeshes >= 48, `Expected sculpted ExtrudeGeometry double-tier lotus Padmapitha & Siraschakra petals (>=48), got ${lotusPetalMeshes}`);
});

test('createHangingBrassAkashdeep and createDetailedChowkLanternPost join canopies solidly with amber glass & volumetric flame', () => {
  const mat = new THREE.MeshStandardMaterial({ color: 0xd4a342 });

  const akash = createHangingBrassAkashdeep(mat, mat, mat, 0.94);
  let akashTubeStruts = 0;
  let akashGlass = 0;
  let akashShaderFlames = 0;
  akash.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      if (m.geometry.type === 'TubeGeometry') akashTubeStruts++;
      if ((m.material as THREE.Material).transparent && m.geometry.type === 'CylinderGeometry') akashGlass++;
      if ((m.material as THREE.ShaderMaterial).isShaderMaterial) akashShaderFlames++;
    }
  });
  assert.equal(akashTubeStruts, 4, 'Hanging Akashdeep must have 4 solid curved brass struts connecting canopy to lower guard ring');
  assert.equal(akashGlass, 1, 'Hanging Akashdeep should enclose burner in translucent amber mica glass');
  assert.ok(akashShaderFlames >= 3, 'Hanging Akashdeep burner should use multi-layer volumetric flame shaders');

  const post = createDetailedChowkLanternPost(mat, mat, mat, mat, mat);
  let postGlass = 0;
  let postShaderFlames = 0;
  post.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      if ((m.material as THREE.Material).transparent && m.geometry.type === 'CylinderGeometry') postGlass++;
      if ((m.material as THREE.ShaderMaterial).isShaderMaterial) postShaderFlames++;
    }
  });
  assert.equal(postGlass, 1, 'Chowk lantern post cage should enclose diyo cup in translucent amber mica glass');
  assert.ok(postShaderFlames >= 3, 'Chowk lantern burner should use multi-layer volumetric flame shaders');
});

test('createJanakiMandir builds non-clipping Torana lintels, hollow Charbagh soil parterres, and grounded Sanctum without orange bead garland', () => {
  const tex = new THREE.Texture();
  const mockTextures = new Proxy(
    {
      meadowMap: tex,
      meadowNormal: tex,
      meadowRough: tex,
      woodMap: tex,
      woodNormal: tex,
      createSignTexture: () => tex,
      janaki: new Proxy({}, { get: () => tex }),
    },
    { get: (target, prop) => (prop in target ? (target as Record<string | symbol, unknown>)[prop] : tex) },
  ) as unknown as import('./proceduralTextures').ProceduralTextureSet;

  const built = createJanakiMandir(mockTextures);
  built.group.updateMatrixWorld(true);

  const bb = new THREE.Box3().setFromObject(built.group);
  assert.ok(bb.max.y >= 16, `Expected Janaki Mandir main Shikhara spire >=16m, got ${bb.max.y.toFixed(2)}`);

  // Ensure no PlaneGeometry orange halo disc exists inside the Garbhagriha sanctum
  let sanctumFlatHaloCount = 0;
  built.group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      if (m.geometry.type === 'PlaneGeometry') {
        const wpos = new THREE.Vector3();
        m.getWorldPosition(wpos);
        if (Math.abs(wpos.x) < 2.2 && Math.abs(wpos.z + 15.0) < 4.0 && wpos.y > 1.5 && wpos.y < 3.8) {
          sanctumFlatHaloCount++;
        }
      }
    }
  });
  assert.equal(sanctumFlatHaloCount, 0, 'Garbhagriha sanctum must contain zero flat circular orange PlaneGeometry halo');

  // Ensure mainPlinth perimeter teal border beams never share coplanar top (-0.02) or X/Z overlap with mainPlinth
  const plinthTealBoxes: THREE.Box3[] = [];
  const curbBoxes: THREE.Box3[] = [];
  built.group.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    if (obj.name === 'JanakiPlinthTealBeam') {
      plinthTealBoxes.push(new THREE.Box3().setFromObject(obj));
    } else if (obj.name === 'JanakiCourtyardTealCurb') {
      curbBoxes.push(new THREE.Box3().setFromObject(obj));
    }
  });
  assert.equal(plinthTealBoxes.length, 5, 'Expected 5 discrete non-coplanar mainPlinth perimeter teal beams');
  for (let i = 0; i < plinthTealBoxes.length; i++) {
    assert.ok(plinthTealBoxes[i].max.y < -0.025, 'Teal perimeter cornice top must stay below mainPlinth top (-0.02)');
    for (let j = i + 1; j < plinthTealBoxes.length; j++) {
      const ix = Math.min(plinthTealBoxes[i].max.x, plinthTealBoxes[j].max.x) - Math.max(plinthTealBoxes[i].min.x, plinthTealBoxes[j].min.x);
      const iz = Math.min(plinthTealBoxes[i].max.z, plinthTealBoxes[j].max.z) - Math.max(plinthTealBoxes[i].min.z, plinthTealBoxes[j].min.z);
      assert.ok(ix <= 0.002 || iz <= 0.002, `Expected zero corner overlap between mainPlinth teal beams ${i} & ${j}`);
    }
  }
  assert.equal(curbBoxes.length, 3, 'Expected 2 sideCurbs + 1 northCurb in courtyard');
  for (let i = 0; i < curbBoxes.length; i++) {
    for (let j = i + 1; j < curbBoxes.length; j++) {
      const ix = Math.min(curbBoxes[i].max.x, curbBoxes[j].max.x) - Math.max(curbBoxes[i].min.x, curbBoxes[j].min.x);
      const iz = Math.min(curbBoxes[i].max.z, curbBoxes[j].max.z) - Math.max(curbBoxes[i].min.z, curbBoxes[j].min.z);
      assert.ok(ix <= 0.002 || iz <= 0.002, `Expected zero corner overlap between courtyard curbs ${i} & ${j}`);
    }
  }

  // Verify Pakhala animated tap water shader streams & splash ripples
  let pakhalaStreamShaders = 0;
  let pakhalaRipples = 0;
  built.group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      if (m.name === 'PakhalaWaterStream' && (m.material as THREE.ShaderMaterial).isShaderMaterial) {
        assert.equal(m.userData.noMerge, true, 'Animated Pakhala water stream must opt out of static mesh merging');
        pakhalaStreamShaders++;
      }
      if (m.name === 'PakhalaSplashRipple') {
        assert.equal(m.userData.noMerge, true, 'Animated Pakhala splash ripple must opt out of static mesh merging');
        pakhalaRipples++;
      }
    }
  });
  assert.equal(pakhalaStreamShaders, 3, 'Expected 3 animated GLSL water streams on Pakhala 3-tap Hiti wall');
  assert.equal(pakhalaRipples, 9, 'Expected 9 staggered concentric splash ripples across 3 Pakhala taps');

  // Verify Corner Ashta-Mangala Prayer-Wheel Shrines have clean arch opening clearance around drum & finial
  let cornerShrineCount = 0;
  built.group.traverse((obj) => {
    if (obj.name === 'JanakiCornerPrayerShrine') {
      cornerShrineCount++;
      const shrineOrigin = new THREE.Vector3();
      obj.getWorldPosition(shrineOrigin);
      let wheelMaxR = 0;
      let wheelMinY = Infinity;
      let wheelTopY = -Infinity;
      obj.traverse((child) => {
        if (child.userData.noMerge && child.type === 'Group') {
          const wb = new THREE.Box3().setFromObject(child);
          wheelMaxR = Math.max(
            wb.max.x - shrineOrigin.x,
            shrineOrigin.x - wb.min.x,
            wb.max.z - shrineOrigin.z,
            shrineOrigin.z - wb.min.z,
          );
          wheelMinY = wb.min.y;
          wheelTopY = wb.max.y;
        }
      });
      assert.ok(wheelMaxR > 0.20 && wheelMaxR <= 0.28, `Corner prayer drum radius must leave >=20cm side clearance in 0.96m arch, got ${wheelMaxR.toFixed(3)}`);
      assert.ok(wheelMinY >= 0.70, `Corner prayer drum base (${wheelMinY.toFixed(2)}m) must clear octagonal plinth top (0.53m)`);
      assert.ok(wheelTopY > 1.65 && wheelTopY <= 1.85, `Corner prayer finial (${wheelTopY.toFixed(2)}m) must clear 2.18m arch soffit cleanly`);
    }
  });
  assert.equal(cornerShrineCount, 4, 'Expected 4 Corner Ashta-Mangala Prayer-Wheel Shrines');

  // Verify Pati Hanging Akashdeep lantern glass & canopy have zero beam/tundal intersection
  const patiAkash = built.group.getObjectByName('JanakiPatiAkashdeep');
  assert.ok(patiAkash, 'Expected JanakiPatiAkashdeep hanging lantern in Pati');
  const akashGlass = patiAkash!.children.find((c) => {
    const m = c as THREE.Mesh;
    return m.isMesh && m.geometry.type === 'CylinderGeometry' && (m.material as THREE.Material).transparent;
  }) as THREE.Mesh | undefined;
  assert.ok(akashGlass, 'Expected transparent amber glass cylinder on JanakiPatiAkashdeep');
  const glassBox = new THREE.Box3().setFromObject(akashGlass!).expandByScalar(-0.005);
  const patiGroup = patiAkash!.parent!;
  let intersectingStrutCount = 0;
  patiGroup.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (!m.isMesh || !m.geometry || m.userData.isMergedBatch) return;
    let cur: THREE.Object3D | null = m;
    while (cur) {
      if (cur === patiAkash) return;
      cur = cur.parent;
    }
    const mb = new THREE.Box3().setFromObject(m);
    if (mb.intersectsBox(glassBox)) intersectingStrutCount++;
  });
  assert.equal(intersectingStrutCount, 0, 'JanakiPatiAkashdeep glass must never be pierced by Pati Tundal struts or rafters');
});



