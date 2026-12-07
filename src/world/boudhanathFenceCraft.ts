import * as THREE from 'three';
import {
  createCornerKinkiniBellGeo,
  createPicketBronzeCollarGeo,
  createPillarKalashGajurGeo,
  createSpearheadFinialGeo,
  createSquareConcavePagodaCapGeo,
  createUvScaledBox,
} from './pashupatinathFenceCraft';
import { StupaPbrMaterials } from './stupaTextures';

interface FenceBaySpec {
  cx: number;
  cz: number;
  len: number;
  rotY: number;
}

interface FencePillarSpec {
  x: number;
  z: number;
  rotY: number;
  isCorner: boolean;
  isTerminal: boolean;
}

/**
 * Builds an ultra-detailed Tibetan-Newari heritage perimeter fence surrounding the
 * 116m x 116m Boudhanath Kora Plaza:
 * - Stepped carved stone curb, Dachi-Appa brick dwarf wall with recessed dark-brick dado panels,
 *   bronze lotus studs, central sandstone pilasters, and 2-tier stepped sandstone/granite coping.
 * - Wrought-iron sill bar & 4 horizontal grille rails framing upper and lower scrollwork friezes
 *   with cast-bronze rosette bosses.
 * - Forged vertical pickets with turned bronze waist collars & alternating tall/short leaf-shaped
 *   halberd spearhead finials rising above the top rail.
 * - Central multi-ring gilded 8-spoked Dharmachakra & turquoise cabochon medallion in every bay,
 *   crowned by a gilt Vajra spearhead.
 * - Instanced corner-quoined white stucco pillars with turquoise Mani plaques, vermilion timber
 *   necking, 12 dentil brackets, concave flared Jhingati pagoda caps, 4 hanging bronze Kinkini
 *   bells, and Lathe-turned golden Kalash Gajurs.
 * - Terminal pillars leave a clean reveal clear of South/North/East gatehouse piers & bands,
 *   and corner pillars are deduplicated cleanly.
 */
export function buildDetailedBoudhanathFence(
  halfSize: number,
  plazaY: number,
  mats: StupaPbrMaterials,
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'BoudhanathDetailedPerimeterFence';

  const darkDadoBrickMat = mats.dachiBrickMat.clone();
  darkDadoBrickMat.color = new THREE.Color(0x521d15);
  darkDadoBrickMat.roughness = 0.86;

  const turquoiseInlayMat = new THREE.MeshStandardMaterial({
    color: 0x0f766e,
    roughness: 0.34,
    metalness: 0.18,
  });

  const bays: FenceBaySpec[] = [];
  const pillarMap = new Map<string, FencePillarSpec>();

  const registerPillar = (
    x: number,
    z: number,
    rotY: number,
    isCorner: boolean,
    isTerminal: boolean,
  ) => {
    const key = `${Math.round(x * 10)},${Math.round(z * 10)}`;
    const existing = pillarMap.get(key);
    if (existing) {
      existing.isCorner = existing.isCorner || isCorner;
      existing.isTerminal = existing.isTerminal || isTerminal;
      return;
    }
    pillarMap.set(key, { x, z, rotY, isCorner, isTerminal });
  };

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
    const rotY = isHorizontalZ ? 0 : -Math.PI * 0.5;

    const spanParts: Array<[number, number]> =
      gapMax > gapMin
        ? [
            [0, gapMin],
            [gapMax, totalLen],
          ]
        : [[0, totalLen]];

    for (const [s0, s1] of spanParts) {
      const span = s1 - s0;
      if (span < 1.2) continue;

      const bayCount = Math.max(1, Math.round(span / 4.25));
      for (let b = 0; b <= bayCount; b++) {
        const d = s0 + (b / bayCount) * span;
        const px = x1 + dirX * d;
        const pz = z1 + dirZ * d;
        const atOuterEnd =
          (b === 0 && Math.abs(d) < 0.01) ||
          (b === bayCount && Math.abs(d - totalLen) < 0.01);
        const atGateEnd =
          gapMax > gapMin &&
          (Math.abs(d - gapMin) < 0.01 || Math.abs(d - gapMax) < 0.01);
        registerPillar(px, pz, rotY, atOuterEnd, atGateEnd);

        if (b < bayCount) {
          const b0 = d;
          const b1 = s0 + ((b + 1) / bayCount) * span;
          const bMid = (b0 + b1) * 0.5;
          bays.push({
            cx: x1 + dirX * bMid,
            cz: z1 + dirZ * bMid,
            len: b1 - b0,
            rotY,
          });
        }
      }
    }
  };

  // South gatehouse piers+bands span ±5.26m -> terminal fence pillar at ±5.66m (inner face 5.33m > 5.26m)
  // North/East gatehouse piers+bands span ±4.76m -> terminal fence pillar at ±5.16m (inner face 4.83m > 4.76m)
  const hs = halfSize;
  addFenceRun(-hs, hs, hs, hs, hs - 5.66, hs + 5.66, true); // South gate
  addFenceRun(-hs, -hs, hs, -hs, hs - 5.16, hs + 5.16, true); // North gate
  addFenceRun(hs, -hs, hs, hs, hs - 5.16, hs + 5.16, false); // East gate
  addFenceRun(-hs, -hs, -hs, hs, -1, -1, false); // Solid West perimeter

  const pillars = Array.from(pillarMap.values());

  // =========================================================================
  // 1. MULTI-TIER MASONRY DWARF WALL BAYS (trimmed cleanly to pillar faces)
  // =========================================================================
  const bayGeoCache = new Map<
    string,
    {
      curbGeo: THREE.BoxGeometry;
      brickWallGeo: THREE.BoxGeometry;
      dadoPanelGeo: THREE.BoxGeometry;
      copingLowerGeo: THREE.BoxGeometry;
      copingUpperGeo: THREE.BoxGeometry;
      sillIronGeo: THREE.BoxGeometry;
      railLowerGeo: THREE.BoxGeometry;
      railMidGeo: THREE.BoxGeometry;
      railUpperGeo: THREE.BoxGeometry;
      railTopGeo: THREE.BoxGeometry;
    }
  >();

  const midPilasterGeo = createUvScaledBox(0.24, 0.482, 0.46, 0.7, 0.7);
  const midPilasterBaseGeo = new THREE.BoxGeometry(0.30, 0.142, 0.59);
  const midPilasterCapGeo = new THREE.BoxGeometry(0.30, 0.052, 0.50);
  const dadoStudGeo = new THREE.SphereGeometry(0.030, 8, 6);
  dadoStudGeo.scale(1, 1, 0.45);

  const getBayGeos = (bayLen: number) => {
    const key = bayLen.toFixed(3);
    const hit = bayGeoCache.get(key);
    if (hit) return hit;

    const curbLen = Math.max(0.8, bayLen - 0.62);
    const wallLen = Math.max(0.8, bayLen - 0.50);
    const panelLen = Math.max(0.3, (wallLen - 0.24) * 0.5 - 0.16);
    const ironLen = Math.max(0.8, bayLen - 0.43);

    const entry = {
      curbGeo: createUvScaledBox(curbLen, 0.13, 0.56, 1.0, 0.6),
      brickWallGeo: createUvScaledBox(wallLen, 0.48, 0.42, 0.9, 0.6),
      dadoPanelGeo: createUvScaledBox(panelLen, 0.30, 0.028, 0.8, 0.6),
      copingLowerGeo: createUvScaledBox(wallLen, 0.085, 0.52, 1.0, 0.5),
      copingUpperGeo: createUvScaledBox(wallLen, 0.055, 0.46, 1.0, 0.5),
      sillIronGeo: new THREE.BoxGeometry(wallLen, 0.042, 0.10),
      railLowerGeo: new THREE.BoxGeometry(ironLen, 0.044, 0.058),
      railMidGeo: new THREE.BoxGeometry(ironLen, 0.038, 0.052),
      railUpperGeo: new THREE.BoxGeometry(ironLen, 0.038, 0.052),
      railTopGeo: new THREE.BoxGeometry(ironLen, 0.048, 0.064),
    };
    bayGeoCache.set(key, entry);
    return entry;
  };

  for (const bay of bays) {
    const g = getBayGeos(bay.len);
    const bayGroup = new THREE.Group();
    bayGroup.position.set(bay.cx, plazaY, bay.cz);
    bayGroup.rotation.y = bay.rotY;

    const curb = new THREE.Mesh(g.curbGeo, mats.mossyCarvedStoneMat);
    curb.position.y = 0.065;
    curb.receiveShadow = true;

    const wall = new THREE.Mesh(g.brickWallGeo, mats.dachiBrickMat);
    wall.position.y = 0.37;
    wall.castShadow = true;
    wall.receiveShadow = true;

    const midPil = new THREE.Mesh(midPilasterGeo, mats.sandstoneCopingMat);
    midPil.position.y = 0.376;

    const midPilBase = new THREE.Mesh(midPilasterBaseGeo, mats.mossyCarvedStoneMat);
    midPilBase.position.y = 0.071;

    const midPilCap = new THREE.Mesh(midPilasterCapGeo, mats.graniteFlagstoneMat);
    midPilCap.position.y = 0.642;

    const coping1 = new THREE.Mesh(g.copingLowerGeo, mats.sandstoneCopingMat);
    coping1.position.y = 0.6525;
    coping1.receiveShadow = true;

    const coping2 = new THREE.Mesh(g.copingUpperGeo, mats.graniteFlagstoneMat);
    coping2.position.y = 0.7225;
    coping2.receiveShadow = true;

    const sillBar = new THREE.Mesh(g.sillIronGeo, mats.wroughtIronMat);
    sillBar.position.y = 0.771;

    // 4 double-sided recessed dark-brick dado panels + central bronze lotus studs
    const wallSpan = bay.len - 0.50;
    const panelOffsetX = (wallSpan * 0.5 + 0.12) * 0.5;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const panel = new THREE.Mesh(g.dadoPanelGeo, darkDadoBrickMat);
        panel.position.set(sx * panelOffsetX, 0.37, sz * 0.214);
        const stud = new THREE.Mesh(dadoStudGeo, mats.prayerWheelBrassMat);
        stud.position.set(sx * panelOffsetX, 0.37, sz * 0.232);
        bayGroup.add(panel, stud);
      }
    }

    // 4 Horizontal Wrought-Iron Grille Rails framing top & bottom filigree friezes
    const railLow = new THREE.Mesh(g.railLowerGeo, mats.wroughtIronMat);
    railLow.position.y = 0.88;
    const railFriezeLow = new THREE.Mesh(g.railMidGeo, mats.wroughtIronMat);
    railFriezeLow.position.y = 1.09;
    const railFriezeHigh = new THREE.Mesh(g.railUpperGeo, mats.wroughtIronMat);
    railFriezeHigh.position.y = 2.13;
    const railTop = new THREE.Mesh(g.railTopGeo, mats.wroughtIronMat);
    railTop.position.y = 2.34;

    bayGroup.add(
      curb,
      wall,
      midPil,
      midPilBase,
      midPilCap,
      coping1,
      coping2,
      sillBar,
      railLow,
      railFriezeLow,
      railFriezeHigh,
      railTop,
    );
    group.add(bayGroup);
  }

  const linkPickets: Array<{ x: number; z: number; rotY: number; tall: boolean }> = [];
  const linkFriezeRings: Array<{ x: number; z: number; y: number; rotY: number }> = [];
  const addGateLinkConnector = (
    cx: number,
    cz: number,
    len: number,
    rotY: number,
    picketX: number,
    picketZ: number,
  ) => {
    const link = new THREE.Group();
    link.position.set(cx, plazaY, cz);
    link.rotation.y = rotY;

    const curb = new THREE.Mesh(
      createUvScaledBox(len, 0.13, 0.56, 1.0, 0.6),
      mats.mossyCarvedStoneMat,
    );
    curb.position.y = 0.065;
    curb.receiveShadow = true;

    const wall = new THREE.Mesh(
      createUvScaledBox(len, 0.48, 0.42, 0.9, 0.6),
      mats.dachiBrickMat,
    );
    wall.position.y = 0.37;
    wall.castShadow = true;
    wall.receiveShadow = true;

    const coping1 = new THREE.Mesh(
      createUvScaledBox(len, 0.085, 0.52, 1.0, 0.5),
      mats.sandstoneCopingMat,
    );
    coping1.position.y = 0.6525;
    const coping2 = new THREE.Mesh(
      createUvScaledBox(len, 0.055, 0.46, 1.0, 0.5),
      mats.graniteFlagstoneMat,
    );
    coping2.position.y = 0.7225;

    const sillBar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.042, 0.10), mats.wroughtIronMat);
    sillBar.position.y = 0.771;

    const railLow = new THREE.Mesh(new THREE.BoxGeometry(len, 0.044, 0.058), mats.wroughtIronMat);
    railLow.position.y = 0.88;
    const railFriezeLow = new THREE.Mesh(new THREE.BoxGeometry(len, 0.038, 0.052), mats.wroughtIronMat);
    railFriezeLow.position.y = 1.09;
    const railFriezeHigh = new THREE.Mesh(new THREE.BoxGeometry(len, 0.038, 0.052), mats.wroughtIronMat);
    railFriezeHigh.position.y = 2.13;
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(len, 0.048, 0.064), mats.wroughtIronMat);
    railTop.position.y = 2.34;

    link.add(
      curb,
      wall,
      coping1,
      coping2,
      sillBar,
      railLow,
      railFriezeLow,
      railFriezeHigh,
      railTop,
    );
    group.add(link);

    linkPickets.push({ x: picketX, z: picketZ, rotY, tall: true });
    linkFriezeRings.push({ x: picketX, z: picketZ, y: plazaY + 0.985, rotY });
    linkFriezeRings.push({ x: picketX, z: picketZ, y: plazaY + 2.235, rotY });
  };

  for (const s of [-1, 1]) {
    addGateLinkConnector(s * 5.45, hs, 0.44, 0, s * 5.34, hs); // South gate
    addGateLinkConnector(s * 4.95, -hs, 0.44, 0, s * 4.84, -hs); // North gate
    addGateLinkConnector(hs, s * 4.95, 0.44, -Math.PI * 0.5, hs, s * 4.84); // East gate
  }

  // =========================================================================
  // 2. INSTANCED ULTRA-DETAILED TIBETAN-NEWARI HERITAGE PAGODA PILLARS
  // =========================================================================
  const pCount = pillars.length;
  const dummy = new THREE.Object3D();

  const pilBasaltInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.62, 0.15, 0.62),
    mats.mossyCarvedStoneMat,
    pCount,
  );
  pilBasaltInst.receiveShadow = true;

  const pilCollarBaseInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.56, 0.09, 0.56),
    mats.graniteFlagstoneMat,
    pCount,
  );

  const pilBrickDadoInst = new THREE.InstancedMesh(
    createUvScaledBox(0.50, 0.50, 0.50, 0.85, 0.85),
    mats.dachiBrickMat,
    pCount,
  );
  pilBrickDadoInst.castShadow = true;
  pilBrickDadoInst.receiveShadow = true;

  const pilCopingCollarInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.56, 0.07, 0.56),
    mats.sandstoneCopingMat,
    pCount,
  );

  const pilShaftInst = new THREE.InstancedMesh(
    createUvScaledBox(0.44, 1.68, 0.44, 1.1, 1.1),
    mats.whiteStuccoMat,
    pCount,
  );
  pilShaftInst.castShadow = true;
  pilShaftInst.receiveShadow = true;

  const pilNeckStoneInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.52, 0.07, 0.52),
    mats.graniteFlagstoneMat,
    pCount,
  );

  const pilWoodPlateInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.56, 0.09, 0.56),
    mats.tibetanVermilionWoodMat,
    pCount,
  );

  const pilSoffitInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.66, 0.04, 0.66),
    mats.deepTeakWoodMat,
    pCount,
  );

  const pilPagodaRoofInst = new THREE.InstancedMesh(
    createSquareConcavePagodaCapGeo(0.43, 0.088, 0.34, 0.060, 6),
    mats.jhingatiRoofMat,
    pCount,
  );
  pilPagodaRoofInst.castShadow = true;

  const pilGajurInst = new THREE.InstancedMesh(
    createPillarKalashGajurGeo(),
    mats.gildedCopperMat,
    pCount,
  );
  pilGajurInst.castShadow = true;

  const quoinInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.056, 1.66, 0.056),
    mats.sandstoneCopingMat,
    pCount * 4,
  );
  const kinkiniInst = new THREE.InstancedMesh(
    createCornerKinkiniBellGeo(),
    mats.hammeredBronzeBowlMat,
    pCount * 4,
  );
  const dentilInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.046, 0.072, 0.064),
    mats.tibetanVermilionWoodMat,
    pCount * 12,
  );
  const plaqueFrameInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.118, 0.118, 0.022, 8),
    mats.gildedCopperMat,
    pCount * 2,
  );
  const plaqueInlayGeo = new THREE.CylinderGeometry(0.086, 0.086, 0.026, 8);
  const plaqueInlayInst = new THREE.InstancedMesh(
    plaqueInlayGeo,
    turquoiseInlayMat,
    pCount * 2,
  );
  const plaqueBossGeo = new THREE.SphereGeometry(0.046, 10, 8);
  plaqueBossGeo.scale(1, 0.6, 1);
  const plaqueBossInst = new THREE.InstancedMesh(
    plaqueBossGeo,
    mats.gildedCopperMat,
    pCount * 2,
  );

  let qIdx = 0;
  let kIdx = 0;
  let dIdx = 0;
  let plIdx = 0;
  const qRotY = new THREE.Quaternion();
  const qTiltX = new THREE.Quaternion();
  const upAxis = new THREE.Vector3(0, 1, 0);
  const xAxis = new THREE.Vector3(1, 0, 0);
  const zAxis = new THREE.Vector3(0, 0, 1);

  for (let i = 0; i < pCount; i++) {
    const p = pillars[i];
    const scaleXZ = p.isCorner ? 1.12 : p.isTerminal ? 1.06 : 1.0;

    dummy.scale.set(scaleXZ, 1, scaleXZ);
    dummy.rotation.set(0, p.rotY, 0);

    dummy.position.set(p.x, plazaY + 0.075, p.z);
    dummy.updateMatrix();
    pilBasaltInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.x, plazaY + 0.195, p.z);
    dummy.updateMatrix();
    pilCollarBaseInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.x, plazaY + 0.49, p.z);
    dummy.updateMatrix();
    pilBrickDadoInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.x, plazaY + 0.775, p.z);
    dummy.updateMatrix();
    pilCopingCollarInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.x, plazaY + 1.65, p.z);
    dummy.updateMatrix();
    pilShaftInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.x, plazaY + 2.525, p.z);
    dummy.updateMatrix();
    pilNeckStoneInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.x, plazaY + 2.605, p.z);
    dummy.updateMatrix();
    pilWoodPlateInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.x, plazaY + 2.65, p.z);
    dummy.updateMatrix();
    pilSoffitInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.x, plazaY + 2.66, p.z);
    dummy.updateMatrix();
    pilPagodaRoofInst.setMatrixAt(i, dummy.matrix);

    dummy.scale.setScalar(p.isCorner ? 1.12 : 1.0);
    dummy.position.set(p.x, plazaY + 2.995, p.z);
    dummy.updateMatrix();
    pilGajurInst.setMatrixAt(i, dummy.matrix);

    // 4 Corner Sandstone Quoin Strips & 4 Corner Hanging Bronze Kinkini Bells
    const qOff = 0.205 * scaleXZ;
    const bellOff = 0.378 * scaleXZ;
    const cosP = Math.cos(p.rotY);
    const sinP = Math.sin(p.rotY);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        dummy.scale.set(1, 1, 1);
        dummy.rotation.set(0, p.rotY, 0);
        const rx = sx * qOff * cosP + sz * qOff * sinP;
        const rz = -sx * qOff * sinP + sz * qOff * cosP;
        dummy.position.set(p.x + rx, plazaY + 1.65, p.z + rz);
        dummy.updateMatrix();
        quoinInst.setMatrixAt(qIdx++, dummy.matrix);

        const bx = sx * bellOff * cosP + sz * bellOff * sinP;
        const bz = -sx * bellOff * sinP + sz * bellOff * cosP;
        dummy.rotation.set(0, 0, 0);
        dummy.position.set(p.x + bx, plazaY + 2.577, p.z + bz);
        dummy.updateMatrix();
        kinkiniInst.setMatrixAt(kIdx++, dummy.matrix);
      }
    }

    // 12 Carved Tibetan Vermilion Wood Dentil Brackets under pillar architrave
    const dentilPush = 0.256 * scaleXZ;
    for (let side = 0; side < 4; side++) {
      const sideRot = p.rotY + side * (Math.PI * 0.5);
      const cosS = Math.cos(sideRot);
      const sinS = Math.sin(sideRot);
      for (const tOff of [-0.14, 0, 0.14]) {
        const lx = tOff * scaleXZ;
        const lz = dentilPush;
        const wx = lx * cosS + lz * sinS;
        const wz = -lx * sinS + lz * cosS;
        dummy.scale.set(1, 1, 1);
        dummy.rotation.set(0, sideRot, 0);
        dummy.position.set(p.x + wx, plazaY + 2.55, p.z + wz);
        dummy.updateMatrix();
        dentilInst.setMatrixAt(dIdx++, dummy.matrix);
      }
    }

    // 2 Front & Back Turquoise + Gilded Copper Mani Medallion Plaques
    for (const sz of [-1, 1]) {
      const nOff = sz * 0.228 * scaleXZ;
      const fx = nOff * sinP;
      const fz = nOff * cosP;
      dummy.scale.set(1, 1, 1);
      qRotY.setFromAxisAngle(upAxis, p.rotY);
      qTiltX.setFromAxisAngle(xAxis, sz > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
      dummy.quaternion.copy(qRotY).multiply(qTiltX);
      dummy.position.set(p.x + fx, plazaY + 1.66, p.z + fz);
      dummy.updateMatrix();
      plaqueFrameInst.setMatrixAt(plIdx, dummy.matrix);

      const iOff = sz * 0.233 * scaleXZ;
      dummy.position.set(p.x + iOff * sinP, plazaY + 1.66, p.z + iOff * cosP);
      dummy.updateMatrix();
      plaqueInlayInst.setMatrixAt(plIdx, dummy.matrix);

      const bOff = sz * 0.244 * scaleXZ;
      dummy.position.set(p.x + bOff * sinP, plazaY + 1.66, p.z + bOff * cosP);
      dummy.updateMatrix();
      plaqueBossInst.setMatrixAt(plIdx, dummy.matrix);
      plIdx++;
    }
  }

  for (const inst of [
    pilBasaltInst,
    pilCollarBaseInst,
    pilBrickDadoInst,
    pilCopingCollarInst,
    pilShaftInst,
    pilNeckStoneInst,
    pilWoodPlateInst,
    pilSoffitInst,
    pilPagodaRoofInst,
    pilGajurInst,
    quoinInst,
    kinkiniInst,
    dentilInst,
    plaqueFrameInst,
    plaqueInlayInst,
    plaqueBossInst,
  ]) {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  }

  // =========================================================================
  // 3. ORNATE WROUGHT-IRON PICKETS, SCROLLWORK FRIEZES & DHARMACHAKRA MEDALLIONS
  // =========================================================================
  const bayCount = bays.length;
  const picketsPerBaySide = 4;
  const picketTallPositions: Array<{ x: number; z: number; rotY: number; tall: boolean }> = [
    ...linkPickets,
  ];
  const friezeRingPositions: Array<{ x: number; z: number; y: number; rotY: number }> = [
    ...linkFriezeRings,
  ];

  for (const bay of bays) {
    const halfClear = (bay.len - 0.54) * 0.5;
    const cosR = Math.cos(bay.rotY);
    const sinR = Math.sin(bay.rotY);

    for (let k = 1; k <= picketsPerBaySide; k++) {
      const frac = 0.25 + (k - 1) * 0.19;
      const dist = Math.min(halfClear - 0.14, halfClear * frac + 0.14);
      const isTall = k % 2 === 1;
      for (const sx of [-1, 1]) {
        const px = sx * dist;
        picketTallPositions.push({
          x: bay.cx + px * cosR,
          z: bay.cz - px * sinR,
          rotY: bay.rotY,
          tall: isTall,
        });
      }
    }

    const ringCount = 10;
    const usableSpan = bay.len - 0.72;
    for (let r = 0; r < ringCount; r++) {
      const rx = -usableSpan * 0.5 + ((r + 0.5) / ringCount) * usableSpan;
      const wx = bay.cx + rx * cosR;
      const wz = bay.cz - rx * sinR;
      friezeRingPositions.push({ x: wx, z: wz, y: plazaY + 0.985, rotY: bay.rotY });
      friezeRingPositions.push({ x: wx, z: wz, y: plazaY + 2.235, rotY: bay.rotY });
    }
  }

  const mainPicketInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.018, 0.022, 1.56, 8),
    mats.wroughtIronMat,
    picketTallPositions.length,
  );
  const tallPicketCount = picketTallPositions.filter((p) => p.tall).length;
  const shortPicketCount = picketTallPositions.length - tallPicketCount;

  const tallSpearInst = new THREE.InstancedMesh(
    createSpearheadFinialGeo(true),
    mats.wroughtIronMat,
    tallPicketCount,
  );
  const shortSpearInst = new THREE.InstancedMesh(
    createSpearheadFinialGeo(false),
    mats.prayerWheelBrassMat,
    shortPicketCount,
  );
  const picketCollarInst = new THREE.InstancedMesh(
    createPicketBronzeCollarGeo(),
    mats.prayerWheelBrassMat,
    picketTallPositions.length,
  );

  let tsIdx = 0;
  let ssIdx = 0;
  for (let i = 0; i < picketTallPositions.length; i++) {
    const pk = picketTallPositions[i];
    dummy.scale.set(1, pk.tall ? 1.04 : 0.96, 1);
    dummy.rotation.set(0, pk.rotY, 0);
    dummy.position.set(pk.x, plazaY + (pk.tall ? 1.69 : 1.63), pk.z);
    dummy.updateMatrix();
    mainPicketInst.setMatrixAt(i, dummy.matrix);

    dummy.scale.set(1, 1, 1);
    dummy.position.set(pk.x, plazaY + 1.61, pk.z);
    dummy.updateMatrix();
    picketCollarInst.setMatrixAt(i, dummy.matrix);

    if (pk.tall) {
      dummy.position.set(pk.x, plazaY + 2.49, pk.z);
      dummy.updateMatrix();
      tallSpearInst.setMatrixAt(tsIdx++, dummy.matrix);
    } else {
      dummy.position.set(pk.x, plazaY + 2.38, pk.z);
      dummy.updateMatrix();
      shortSpearInst.setMatrixAt(ssIdx++, dummy.matrix);
    }
  }

  // Center Stanchions + Crown Vajra Spearhead
  const lowStanchionInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.022, 0.024, 0.38, 8),
    mats.wroughtIronMat,
    bayCount,
  );
  const highStanchionInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.022, 0.024, 0.42, 8),
    mats.wroughtIronMat,
    bayCount,
  );
  const crownSpearInst = new THREE.InstancedMesh(
    createSpearheadFinialGeo(true),
    mats.gildedCopperMat,
    bayCount,
  );

  // Scrollwork Frieze Rings + Vertical Iron Spindles + Brass Bosses
  const friezeRingInst = new THREE.InstancedMesh(
    new THREE.TorusGeometry(0.084, 0.014, 6, 16),
    mats.wroughtIronMat,
    friezeRingPositions.length,
  );
  const friezePinInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.008, 0.008, 0.21, 6),
    mats.wroughtIronMat,
    friezeRingPositions.length,
  );
  const friezeBossInst = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.032, 0),
    mats.prayerWheelBrassMat,
    friezeRingPositions.length,
  );
  for (let i = 0; i < friezeRingPositions.length; i++) {
    const fr = friezeRingPositions[i];
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, fr.rotY, 0);
    dummy.position.set(fr.x, fr.y, fr.z);
    dummy.updateMatrix();
    friezeRingInst.setMatrixAt(i, dummy.matrix);
    friezePinInst.setMatrixAt(i, dummy.matrix);
    friezeBossInst.setMatrixAt(i, dummy.matrix);
  }

  // Grand Central 8-Spoked Gilded Dharmachakra & Endless-Knot Hub Medallion
  const medOuterIronInst = new THREE.InstancedMesh(
    new THREE.TorusGeometry(0.35, 0.026, 8, 24),
    mats.wroughtIronMat,
    bayCount,
  );
  const medGoldRingInst = new THREE.InstancedMesh(
    new THREE.TorusGeometry(0.285, 0.020, 8, 24),
    mats.gildedCopperMat,
    bayCount,
  );
  const medInnerBrassInst = new THREE.InstancedMesh(
    new THREE.TorusGeometry(0.145, 0.016, 6, 18),
    mats.prayerWheelBrassMat,
    bayCount,
  );
  const medHubDiamondInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.135, 0.135, 0.044),
    mats.gildedCopperMat,
    bayCount,
  );
  const medTurquoiseJewelInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.042, 10, 8),
    turquoiseInlayMat,
    bayCount,
  );
  const diagStrutInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.022, 0.42, 0.022),
    mats.wroughtIronMat,
    bayCount * 4,
  );
  const spokeInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.011, 0.014, 0.35, 6),
    mats.gildedCopperMat,
    bayCount * 8,
  );
  const petalGeo = new THREE.ConeGeometry(0.032, 0.095, 5);
  const medPetalInst = new THREE.InstancedMesh(
    petalGeo,
    mats.prayerWheelBrassMat,
    bayCount * 8,
  );

  let dsIdx = 0;
  let spIdx = 0;
  let mpIdx = 0;

  for (let i = 0; i < bayCount; i++) {
    const b = bays[i];
    const medY = plazaY + 1.61;
    const cosR = Math.cos(b.rotY);
    const sinR = Math.sin(b.rotY);

    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, b.rotY, 0);

    dummy.position.set(b.cx, plazaY + 1.07, b.cz);
    dummy.updateMatrix();
    lowStanchionInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(b.cx, plazaY + 2.15, b.cz);
    dummy.updateMatrix();
    highStanchionInst.setMatrixAt(i, dummy.matrix);

    dummy.scale.set(1.15, 1.15, 1.15);
    dummy.position.set(b.cx, plazaY + 2.40, b.cz);
    dummy.updateMatrix();
    crownSpearInst.setMatrixAt(i, dummy.matrix);

    dummy.scale.set(1, 1, 1);
    dummy.position.set(b.cx, medY, b.cz);
    dummy.updateMatrix();
    medOuterIronInst.setMatrixAt(i, dummy.matrix);
    medGoldRingInst.setMatrixAt(i, dummy.matrix);
    medInnerBrassInst.setMatrixAt(i, dummy.matrix);
    medTurquoiseJewelInst.setMatrixAt(i, dummy.matrix);

    dummy.rotation.set(0, b.rotY, Math.PI * 0.25);
    dummy.updateMatrix();
    medHubDiamondInst.setMatrixAt(i, dummy.matrix);

    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        const localX = sx * 0.38;
        const localY = medY + sy * 0.38;
        dummy.scale.set(1, 1, 1);
        qRotY.setFromAxisAngle(upAxis, b.rotY);
        qTiltX.setFromAxisAngle(zAxis, -sx * sy * Math.PI * 0.25);
        dummy.quaternion.copy(qRotY).multiply(qTiltX);
        dummy.position.set(b.cx + localX * cosR, localY, b.cz - localX * sinR);
        dummy.updateMatrix();
        diagStrutInst.setMatrixAt(dsIdx++, dummy.matrix);
      }
    }

    // 8 Dharmachakra spokes extending cleanly into outer ring + 8 lotus petals
    for (let k = 0; k < 8; k++) {
      const ang = (k / 8) * Math.PI * 2;
      const spokeR = 0.185;
      const lx = Math.cos(ang) * spokeR;
      const ly = medY + Math.sin(ang) * spokeR;
      dummy.scale.set(1, 1, 1);
      qRotY.setFromAxisAngle(upAxis, b.rotY);
      qTiltX.setFromAxisAngle(zAxis, ang - Math.PI * 0.5);
      dummy.quaternion.copy(qRotY).multiply(qTiltX);
      dummy.position.set(b.cx + lx * cosR, ly, b.cz - lx * sinR);
      dummy.updateMatrix();
      spokeInst.setMatrixAt(spIdx++, dummy.matrix);

      const petAng = ang + Math.PI / 8;
      const petR = 0.232;
      const px = Math.cos(petAng) * petR;
      const py = medY + Math.sin(petAng) * petR;
      dummy.scale.set(1, 1, 0.55);
      qTiltX.setFromAxisAngle(zAxis, petAng - Math.PI * 0.5);
      dummy.quaternion.copy(qRotY).multiply(qTiltX);
      dummy.position.set(b.cx + px * cosR, py, b.cz - px * sinR);
      dummy.updateMatrix();
      medPetalInst.setMatrixAt(mpIdx++, dummy.matrix);
    }
  }

  for (const inst of [
    mainPicketInst,
    tallSpearInst,
    shortSpearInst,
    picketCollarInst,
    lowStanchionInst,
    highStanchionInst,
    crownSpearInst,
    friezeRingInst,
    friezePinInst,
    friezeBossInst,
    medOuterIronInst,
    medGoldRingInst,
    medInnerBrassInst,
    medHubDiamondInst,
    medTurquoiseJewelInst,
    diagStrutInst,
    spokeInst,
    medPetalInst,
  ]) {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  }

  return group;
}
