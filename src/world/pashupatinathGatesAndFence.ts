import * as THREE from 'three';
import { mergeStaticMeshesByMaterial } from './meshOptimization';
import { PASHUPATI_COMPLEX } from './pashupatinathData';
import { buildDetailedStoneDeepstambha } from './pashupatinathDeepstambha';
import { buildCarvedTundalStrut } from './pashupatinathTempleCraft';
import {
  buildDetailedPerimeterFence,
  buildEastBankPerimeterFence,
} from './pashupatinathFenceCraft';
import {
  buildDetailedJuttaGharRoof,
  buildDetailedNorthSouthGate,
} from './pashupatinathNsGateCraft';
import { buildDetailedHangingTempleLantern } from './pashupatinathTempleDetails';
import { PashupatinathPbrMaterials } from './pashupatinathTextures';
import { buildPashupatinathWestGate } from './pashupatinathWestGate';

export interface PashupatinathGatesBuild {
  group: THREE.Group;
  beaconLights: THREE.PointLight[];
  templeBells: THREE.Group[];
}

/**
 * Builds the 108m x 124m Perimeter Fencing (matching Lumbini & Janaki),
 * Monumental Western Entrance Gatehouse (Paschim Dwar) with Guardian Lions, Torana, Jutta Ghar & UNESCO Signboard,
 * and North / South Arched Dachi Appa Portals.
 */
export function buildPashupatinathGatesAndFence(
  mats: PashupatinathPbrMaterials,
): PashupatinathGatesBuild {
  const c = PASHUPATI_COMPLEX;
  const group = new THREE.Group();
  group.name = 'PashupatinathGatesAndFence';

  const beaconLights: THREE.PointLight[] = [];
  const templeBells: THREE.Group[] = [];

  // Precinct local half extents: X in [-54..+54], Z in [-62..+62]
  const halfX = 54.0;
  const halfZ = 62.0;

  // =========================================================================
  // 1. ULTRA-DETAILED NEPALI HERITAGE PERIMETER FENCE (West, North, South & East Bank)
  // =========================================================================
  group.add(
    buildDetailedPerimeterFence(halfX, halfZ, c.courtyardY, mats),
    buildEastBankPerimeterFence(mats),
  );

  // Bagmati Overlook Red-and-White Crenellated Parapet is built cleanly in pashupatinathBagmati.ts
  // with aligned openings at Aryaghat/Surya Ghat stairs and the Aarati/Bridge terrace.

  // =========================================================================
  // 2. MONUMENTAL WESTERN ENTRANCE GATE (PASCHIM DWAR — ULTRA-DETAILED)
  // =========================================================================
  const westGateBuilt = buildPashupatinathWestGate(mats);
  const westGate = westGateBuilt.group;
  westGate.position.set(-halfX, c.courtyardY, 0);

  // Museum-grade hanging brass chandelier anchored at Paschim Dwar's unobstructed ceiling mandala
  const paschimLantern = buildDetailedHangingTempleLantern(0.24, mats, { scale: 1.04 });
  paschimLantern.position.set(0, 3.26, 0);
  westGate.add(paschimLantern);

  const paschimLight = new THREE.PointLight(0xffb454, 1.35, 11, 1.55);
  paschimLight.position.set(-halfX, c.courtyardY + 2.66, 0);
  beaconLights.push(paschimLight);

  mergeStaticMeshesByMaterial(westGate, { preserveCustomShaderMaterials: true });
  westGate.userData.noMerge = true;
  group.add(westGate);
  beaconLights.push(...westGateBuilt.beaconLights);

  // Flanking Stone Deepstambha Oil-Lamp Pillars framing the outer Western Plaza flanks (clear of gate facade!)
  for (const sz of [-1, 1]) {
    const stambhaBuilt = buildDetailedStoneDeepstambha(mats, 4.35);
    stambhaBuilt.group.position.set(-4.5, 0, sz * 7.0);
    mergeStaticMeshesByMaterial(stambhaBuilt.group, { preserveCustomShaderMaterials: true });
    westGate.add(stambhaBuilt.group);
    beaconLights.push(...stambhaBuilt.beaconLights);
  }

  // Ornate Dark-and-Gold UNESCO Heritage Signboard in open North-West Plaza space (clear of Deepstambha)
  const signGroup = new THREE.Group();
  signGroup.name = 'PashupatinathUnescoSignboard';
  signGroup.position.set(-6.8, 0, -13.2);
  signGroup.rotation.y = -Math.PI * 0.32;
  const signBase = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.35, 0.72), mats.granitePlinthMat);
  signBase.position.y = 0.175;
  for (const sx of [-1.55, 1.55]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.65, 0.18), mats.gildedTrimMat);
    post.position.set(sx, 1.48, 0);
    signGroup.add(post);
  }
  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(3.25, 1.68, 0.14), mats.gildedTrimMat);
  boardFrame.position.y = 2.05;
  const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(3.05, 1.48), mats.signboardMat);
  boardFace.position.set(0, 2.05, 0.08);
  const boardBack = new THREE.Mesh(new THREE.PlaneGeometry(3.05, 1.48), mats.signboardMat);
  boardBack.rotation.y = Math.PI;
  boardBack.position.set(0, 2.05, -0.08);
  signGroup.add(signBase, boardFrame, boardFace, boardBack);
  mergeStaticMeshesByMaterial(signGroup, { preserveCustomShaderMaterials: true });
  westGate.add(signGroup);

  // Traditional Timber-and-Brick Shoe-Keeping Pavilion (Jutta Ghar) just outside Western Gate
  const jutta = new THREE.Group();
  jutta.position.set(-8.5, 0, 10.5);
  const jPlinth = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.42, 4.0), mats.dachiAppaBrickMat);
  jPlinth.position.y = 0.21;
  jPlinth.receiveShadow = true;
  jutta.add(jPlinth);
  for (const jx of [-2.4, 0, 2.4]) {
    for (const jz of [-1.55, 1.55]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.55, 0.2), mats.carvedSalWoodMat);
      post.position.set(jx, 1.68, jz);
      post.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.36), mats.carvedSalWoodMat);
      cap.position.set(jx, 2.92, jz);
      jutta.add(post, cap);
    }
  }
  // Architrave tie-beams + carved wooden ceiling soffit + eave struts supporting Jutta Ghar roof
  for (const sz of [-1.55, 1.55]) {
    const bX = new THREE.Mesh(new THREE.BoxGeometry(5.06, 0.20, 0.24), mats.carvedSalWoodMat);
    bX.position.set(0, 3.00, sz);
    jutta.add(bX);
  }
  for (const sx of [-2.4, 0, 2.4]) {
    const bZ = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.20, 3.30), mats.carvedSalWoodMat);
    bZ.position.set(sx, 3.00, 0);
    jutta.add(bZ);
  }
  const jCeilingPlate = new THREE.Mesh(new THREE.BoxGeometry(5.16, 0.10, 3.38), mats.carvedSalWoodMat);
  jCeilingPlate.position.y = 3.06;
  const jRoofUpperCollar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.56, 1.25), mats.carvedSalWoodMat);
  jRoofUpperCollar.position.y = 3.36;
  for (const jx of [-1.65, 0, 1.65]) {
    for (const sz of [-1, 1]) {
      const strut = buildCarvedTundalStrut(1.05, false, mats);
      strut.scale.setScalar(0.58);
      strut.position.set(jx, 2.74, sz * 1.92);
      strut.rotation.order = 'YXZ';
      strut.rotation.y = sz < 0 ? Math.PI : 0;
      strut.rotation.x = 0.85;
      jutta.add(strut);
    }
  }
  const jRack = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.35, 0.55), mats.salLatticeMat);
  jRack.position.set(0, 1.1, 0);
  const jRoof = buildDetailedJuttaGharRoof(mats);
  jutta.add(jRack, jCeilingPlate, jRoofUpperCollar, jRoof);
  mergeStaticMeshesByMaterial(jutta, { preserveCustomShaderMaterials: true });
  westGate.add(jutta);

  // =========================================================================
  // 3. NORTH & SOUTH MONUMENTAL TWO-TIER NEWARI GATES (UTTAR & DAKSHIN DWAR)
  // =========================================================================
  for (const [gz, dirSign] of [
    [-halfZ, -1],
    [halfZ, 1],
  ] as Array<[number, -1 | 1]>) {
    group.add(buildDetailedNorthSouthGate(gz, dirSign, c.courtyardY, mats, beaconLights));
  }

  mergeStaticMeshesByMaterial(group, { preserveCustomShaderMaterials: true });

  return { group, beaconLights, templeBells };
}
