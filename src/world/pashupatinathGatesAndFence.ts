import * as THREE from 'three';
import { mergeStaticMeshesByMaterial } from './meshOptimization';
import { PASHUPATI_COMPLEX } from './pashupatinathData';
import { buildDetailedStoneDeepstambha } from './pashupatinathDeepstambha';
import { buildCarvedTundalStrut } from './pashupatinathTempleCraft';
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
  // 1. INSTANCED PERIMETER FENCE (West, North, South; East open along Bagmati ghats)
  // =========================================================================
  const pillarPositions: Array<{ x: number; z: number }> = [];
  const wallSegments: Array<{ x: number; z: number; len: number; rotY: number }> = [];
  const picketPositions: Array<{ x: number; z: number; rotY: number }> = [];
  const medallionPositions: Array<{ x: number; z: number; rotY: number }> = [];

  const addFenceRun = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    gapMin: number,
    gapMax: number,
    isHorizontalZ: boolean,
  ) => {
    const totalLen = Math.hypot(x2 - x1, z2 - z1);
    const dirX = (x2 - x1) / totalLen;
    const dirZ = (z2 - z1) / totalLen;
    const rotY = isHorizontalZ ? 0 : Math.PI * 0.5;

    const spanParts: Array<[number, number]> = [
      [0, gapMin],
      [gapMax, totalLen],
    ];
    for (const [s0, s1] of spanParts) {
      const span = s1 - s0;
      if (span < 1.2) continue;
      const mid = (s0 + s1) * 0.5;
      wallSegments.push({
        x: x1 + dirX * mid,
        z: z1 + dirZ * mid,
        len: span,
        rotY,
      });

      const bayCount = Math.max(1, Math.round(span / 4.5));
      for (let b = 0; b <= bayCount; b++) {
        const d = s0 + (b / bayCount) * span;
        pillarPositions.push({ x: x1 + dirX * d, z: z1 + dirZ * d });
        if (b < bayCount) {
          const b0 = d;
          const b1 = s0 + ((b + 1) / bayCount) * span;
          const bMid = (b0 + b1) * 0.5;
          medallionPositions.push({
            x: x1 + dirX * bMid,
            z: z1 + dirZ * bMid,
            rotY,
          });
          const picketCount = 12;
          for (let p = 1; p < picketCount; p++) {
            const pd = b0 + (p / picketCount) * (b1 - b0);
            picketPositions.push({
              x: x1 + dirX * pd,
              z: z1 + dirZ * pd,
              rotY,
            });
          }
        }
      }
    }
  };

  // West boundary (x = -54, z: -62..+62, gatehouse gap in [-5.8..+5.8] -> 56.2..67.8 along 124m)
  addFenceRun(-halfX, -halfZ, -halfX, halfZ, 56.2, 67.8, false);
  // North boundary (z = -62, x: -54..+54, gate gap in [-3.4..+3.4] -> 50.6..57.4 along 108m)
  addFenceRun(-halfX, -halfZ, halfX, -halfZ, 50.6, 57.4, true);
  // South boundary (z = +62, x: -54..+54, gate gap in [-3.4..+3.4] -> 50.6..57.4 along 108m)
  addFenceRun(-halfX, halfZ, halfX, halfZ, 50.6, 57.4, true);

  // Build dwarf red-brick wall + sandstone coping
  for (const seg of wallSegments) {
    const brickWall = new THREE.Mesh(
      new THREE.BoxGeometry(seg.len, 0.65, 0.45),
      mats.dachiAppaBrickMat,
    );
    brickWall.position.set(seg.x, c.courtyardY + 0.325, seg.z);
    brickWall.rotation.y = seg.rotY;
    brickWall.castShadow = true;
    brickWall.receiveShadow = true;

    const coping = new THREE.Mesh(
      new THREE.BoxGeometry(seg.len + 0.08, 0.12, 0.54),
      mats.sandstoneCopingMat,
    );
    coping.position.set(seg.x, c.courtyardY + 0.71, seg.z);
    coping.rotation.y = seg.rotY;
    group.add(brickWall, coping);

    // Top & bottom iron rails spanning the wall
    for (const ry of [c.courtyardY + 0.96, c.courtyardY + 2.15]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(seg.len, 0.06, 0.06), mats.wroughtIronMat);
      rail.position.set(seg.x, ry, seg.z);
      rail.rotation.y = seg.rotY;
      group.add(rail);
    }
  }

  // Instanced White-Plastered Pillars (2.6m tall) + Tiered Terracotta & Gold Pagoda Finials
  const dummy = new THREE.Object3D();
  const pillarGeo = new THREE.BoxGeometry(0.48, 2.6, 0.48);
  const pillarInst = new THREE.InstancedMesh(pillarGeo, mats.whitePlasterMat, pillarPositions.length);
  pillarInst.castShadow = true;
  const capRoofGeo = new THREE.ConeGeometry(0.42, 0.36, 4);
  const capRoofInst = new THREE.InstancedMesh(capRoofGeo, mats.jhingatiTileMat, pillarPositions.length);
  const capGoldGeo = new THREE.ConeGeometry(0.11, 0.34, 8);
  const capGoldInst = new THREE.InstancedMesh(capGoldGeo, mats.gildedTrimMat, pillarPositions.length);

  for (let i = 0; i < pillarPositions.length; i++) {
    const p = pillarPositions[i];
    dummy.position.set(p.x, c.courtyardY + 1.3, p.z);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    pillarInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.x, c.courtyardY + 2.78, p.z);
    dummy.rotation.set(0, Math.PI * 0.25, 0);
    dummy.updateMatrix();
    capRoofInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.x, c.courtyardY + 3.08, p.z);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    capGoldInst.setMatrixAt(i, dummy.matrix);
  }
  pillarInst.instanceMatrix.needsUpdate = true;
  capRoofInst.instanceMatrix.needsUpdate = true;
  capGoldInst.instanceMatrix.needsUpdate = true;
  group.add(pillarInst, capRoofInst, capGoldInst);

  // Instanced Black Wrought-Iron Vertical Pickets
  const picketGeo = new THREE.CylinderGeometry(0.025, 0.025, 1.48, 6);
  const picketInst = new THREE.InstancedMesh(picketGeo, mats.wroughtIronMat, picketPositions.length);
  for (let i = 0; i < picketPositions.length; i++) {
    const pk = picketPositions[i];
    dummy.position.set(pk.x, c.courtyardY + 1.56, pk.z);
    dummy.rotation.set(0, pk.rotY, 0);
    dummy.updateMatrix();
    picketInst.setMatrixAt(i, dummy.matrix);
  }
  picketInst.instanceMatrix.needsUpdate = true;
  group.add(picketInst);

  // Instanced Gilded Circular Trishul & Damaru Medallions centered in each bay
  const medRingGeo = new THREE.TorusGeometry(0.28, 0.04, 6, 16);
  const medRingInst = new THREE.InstancedMesh(medRingGeo, mats.gildedTrimMat, medallionPositions.length);
  const medTrishulGeo = new THREE.BoxGeometry(0.05, 0.42, 0.05);
  const medTrishulInst = new THREE.InstancedMesh(medTrishulGeo, mats.gildedTrimMat, medallionPositions.length);
  for (let i = 0; i < medallionPositions.length; i++) {
    const m = medallionPositions[i];
    dummy.position.set(m.x, c.courtyardY + 1.56, m.z);
    dummy.rotation.set(0, m.rotY, 0);
    dummy.updateMatrix();
    medRingInst.setMatrixAt(i, dummy.matrix);
    medTrishulInst.setMatrixAt(i, dummy.matrix);
  }
  medRingInst.instanceMatrix.needsUpdate = true;
  medTrishulInst.instanceMatrix.needsUpdate = true;
  group.add(medRingInst, medTrishulInst);

  // Corner fence junctions cleanly terminate with their white-plastered pagoda pillars (no overhanging corner pavilions)

  // Bagmati Overlook Red-and-White Crenellated Parapet is built cleanly in pashupatinathBagmati.ts
  // with aligned openings at Aryaghat/Surya Ghat stairs and the Aarati/Bridge terrace.

  // =========================================================================
  // 2. MONUMENTAL WESTERN ENTRANCE GATE (PASCHIM DWAR — ULTRA-DETAILED)
  // =========================================================================
  const westGateBuilt = buildPashupatinathWestGate(mats);
  const westGate = westGateBuilt.group;
  westGate.position.set(-halfX, c.courtyardY, 0);
  mergeStaticMeshesByMaterial(westGate, { preserveCustomShaderMaterials: true });
  westGate.userData.noMerge = true;
  group.add(westGate);
  beaconLights.push(...westGateBuilt.beaconLights);

  // Flanking Stone Deepstambha Oil-Lamp Pillars framing the outer Western Plaza flanks (clear of gate facade!)
  for (const sz of [-1, 1]) {
    const stambhaBuilt = buildDetailedStoneDeepstambha(mats, 4.35);
    stambhaBuilt.group.position.set(-4.5, 0, sz * 7.0);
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
  const jRoofUpperCollar = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.72, 1.8), mats.carvedSalWoodMat);
  jRoofUpperCollar.position.y = 3.45;
  const jSoffitBase = new THREE.Mesh(new THREE.BoxGeometry(6.90, 0.08, 5.10), mats.carvedSalWoodMat);
  jSoffitBase.position.y = 2.86;
  for (const jx of [-1.65, 0, 1.65]) {
    for (const sz of [-1, 1]) {
      const strut = buildCarvedTundalStrut(1.05, false, mats);
      strut.scale.setScalar(0.58);
      strut.position.set(jx, 2.66, sz * 1.98);
      strut.rotation.order = 'YXZ';
      strut.rotation.y = sz < 0 ? Math.PI : 0;
      strut.rotation.x = 0.85;
      jutta.add(strut);
    }
  }
  const jRack = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.35, 0.55), mats.salLatticeMat);
  jRack.position.set(0, 1.1, 0);
  const jRoof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 1.45, 4), mats.jhingatiTileMat);
  jRoof.scale.set(1.15, 1.0, 0.85);
  jRoof.rotation.y = Math.PI * 0.25;
  jRoof.position.y = 3.55;
  jRoof.castShadow = true;
  jutta.add(jRack, jCeilingPlate, jRoofUpperCollar, jSoffitBase, jRoof);
  westGate.add(jutta);

  // =========================================================================
  // 3. NORTH & SOUTH SECONDARY ARCHED DACHI APPA GATES
  // =========================================================================
  for (const [gz, dirSign] of [
    [-halfZ, -1],
    [halfZ, 1],
  ] as Array<[number, number]>) {
    const nsGate = new THREE.Group();
    nsGate.position.set(0, c.courtyardY, gz);
    for (const sx of [-1, 1]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(2.1, 4.4, 1.85), mats.dachiAppaBrickMat);
      pier.position.set(sx * 3.35, 2.2, 0);
      pier.castShadow = true;
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.35, 1.98), mats.salLatticeMat);
      win.position.set(sx * 3.35, 2.45, 0);
      const guardian = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 1.35, 8), mats.granitePlinthMat);
      guardian.position.set(sx * 2.95, 0.68, dirSign * 1.35);
      nsGate.add(pier, win, guardian);
    }
    const header = new THREE.Mesh(new THREE.BoxGeometry(8.8, 1.45, 1.9), mats.dachiAppaBrickMat);
    header.position.y = 4.65;
    header.castShadow = true;

    // Carved timber cornice frieze, sealed eave soffit, Dhalin rafters & Tundal struts carrying the overhanging roof
    const nsCornice = new THREE.Mesh(new THREE.BoxGeometry(9.06, 0.22, 2.12), mats.carvedSalWoodMat);
    nsCornice.position.y = 5.26;
    const nsRoofCollar = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.96, 2.1), mats.dachiAppaBrickMat);
    nsRoofCollar.position.y = 5.78;
    const nsSoffitPlate = new THREE.Mesh(new THREE.BoxGeometry(9.72, 0.12, 4.86), mats.carvedSalWoodMat);
    nsSoffitPlate.position.y = 5.22;
    for (let i = -3; i <= 3; i++) {
      for (const sz of [-1, 1]) {
        const strut = buildCarvedTundalStrut(1.38, false, mats);
        strut.scale.setScalar(0.62);
        strut.position.set(i * 1.25, 4.78, sz * 1.62);
        strut.rotation.order = 'YXZ';
        strut.rotation.y = sz < 0 ? Math.PI : 0;
        strut.rotation.x = 0.92;
        nsGate.add(strut);
      }
    }
    for (let r = -5; r <= 5; r++) {
      const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 4.72), mats.carvedSalWoodMat);
      rafter.position.set(r * 0.85, 5.15, 0);
      nsGate.add(rafter);
    }

    const nsRoof = new THREE.Mesh(new THREE.ConeGeometry(5.4, 1.65, 4), mats.jhingatiTileMat);
    nsRoof.scale.set(1.3, 1.0, 0.65);
    nsRoof.rotation.y = Math.PI * 0.25;
    nsRoof.position.y = 6.05;
    nsRoof.castShadow = true;
    const nsGajur = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.95, 10), mats.gildedTrimMat);
    nsGajur.position.y = 7.2;
    nsGate.add(header, nsCornice, nsRoofCollar, nsSoffitPlate, nsRoof, nsGajur);
    group.add(nsGate);
  }

  mergeStaticMeshesByMaterial(group, { preserveCustomShaderMaterials: true });

  return { group, beaconLights, templeBells };
}
