import * as THREE from 'three';
import {
  createCurvedBracketGeometry,
  createCuspedArchSpandrelGeo,
  weldLatheSeamNormals,
} from './janakiMandirCraft';
import { createUvScaledBox } from './pashupatinathFenceCraft';
import { PUMDIKOT_COMPLEX, getPumdikot108LingamPlacements } from './pumdikotData';
import { PumdikotPbrMaterials } from './pumdikotTextures';

function createStraightSegmentMesh(
  a: THREE.Vector3,
  b: THREE.Vector3,
  radius: number,
  mat: THREE.Material,
  radialSegs = 8,
): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(radius, radius, len, radialSegs);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.addVectors(a, b).multiplyScalar(0.5);
  if (len > 1e-5) {
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  }
  mesh.userData.nonCollidable = true;
  return mesh;
}

function addMultiRailPolyline(
  parent: THREE.Group,
  pts: THREE.Vector3[],
  mat: THREE.Material,
  heights: number[] = [0.98, 0.64, 0.32],
  addPosts = true,
  postSpacing = 1.15,
  accentMat?: THREE.Material,
): void {
  if (pts.length < 2) return;
  const jointGeo = new THREE.SphereGeometry(0.048, 8, 6);
  const flangeGeo = new THREE.CylinderGeometry(0.068, 0.075, 0.04, 10);
  const capGeo = new THREE.SphereGeometry(0.048, 8, 6);
  const collarGeo = new THREE.TorusGeometry(0.042, 0.012, 6, 12);
  collarGeo.rotateX(Math.PI * 0.5);

  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (addPosts) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, heights[0], 8), mat);
      post.position.set(p.x, p.y + heights[0] * 0.5, p.z);
      post.userData.nonCollidable = true;
      const flange = new THREE.Mesh(flangeGeo, accentMat ?? mat);
      flange.position.set(p.x, p.y + 0.02, p.z);
      flange.userData.nonCollidable = true;
      const cap = new THREE.Mesh(capGeo, accentMat ?? mat);
      cap.position.set(p.x, p.y + heights[0] + 0.015, p.z);
      cap.userData.nonCollidable = true;
      parent.add(post, flange, cap);
      if (accentMat) {
        const collar = new THREE.Mesh(collarGeo, accentMat);
        collar.position.set(p.x, p.y + heights[0] * 0.52, p.z);
        collar.userData.nonCollidable = true;
        parent.add(collar);
      }
    }

    if (i < pts.length - 1) {
      const q = pts[i + 1];
      const segLen = p.distanceTo(q);
      if (addPosts && segLen > postSpacing * 1.25) {
        const subCount = Math.floor(segLen / postSpacing);
        for (let s = 1; s < subCount; s++) {
          const t = s / subCount;
          const mPos = new THREE.Vector3().lerpVectors(p, q, t);
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, heights[0], 8), mat);
          post.position.set(mPos.x, mPos.y + heights[0] * 0.5, mPos.z);
          post.userData.nonCollidable = true;
          const flange = new THREE.Mesh(flangeGeo, accentMat ?? mat);
          flange.position.set(mPos.x, mPos.y + 0.02, mPos.z);
          flange.userData.nonCollidable = true;
          parent.add(post, flange);
          if (accentMat) {
            const collar = new THREE.Mesh(collarGeo, accentMat);
            collar.position.set(mPos.x, mPos.y + heights[0] * 0.52, mPos.z);
            collar.userData.nonCollidable = true;
            parent.add(collar);
          }
        }
      }
      for (let hIdx = 0; hIdx < heights.length; hIdx++) {
        const h = heights[hIdx];
        const r = hIdx === 0 ? 0.042 : 0.024;
        const bar = createStraightSegmentMesh(
          new THREE.Vector3(p.x, p.y + h, p.z),
          new THREE.Vector3(q.x, q.y + h, q.z),
          r,
          mat,
          8,
        );
        parent.add(bar);
      }
      if (i > 0) {
        const elbow = new THREE.Mesh(jointGeo, mat);
        elbow.position.set(p.x, p.y + heights[0], p.z);
        elbow.userData.nonCollidable = true;
        parent.add(elbow);
      }
    }
  }
}

function createTurnedKalashUrn(mat: THREE.Material, scale = 1.0): THREE.Mesh {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.18, 0.1),
    new THREE.Vector2(0.32, 0.34),
    new THREE.Vector2(0.26, 0.54),
    new THREE.Vector2(0.12, 0.66),
    new THREE.Vector2(0.2, 0.74),
    new THREE.Vector2(0.08, 0.84),
    new THREE.Vector2(0.0, 0.98),
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  weldLatheSeamNormals(geo, 18);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.setScalar(scale);
  mesh.castShadow = true;
  return mesh;
}

function createHelicalSerpentCoil(
  radius: number,
  yBottom: number,
  yTop: number,
  turns: number,
  tubeRadius: number,
  mat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const pts: THREE.Vector3[] = [];
  const steps = 42;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = t * Math.PI * 2 * turns;
    const y = THREE.MathUtils.lerp(yBottom, yTop, t);
    pts.push(new THREE.Vector3(Math.sin(a) * radius, y, Math.cos(a) * radius));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const body = new THREE.Mesh(new THREE.TubeGeometry(curve, 44, tubeRadius, 8, false), mat);
  body.castShadow = true;
  const topPt = pts[pts.length - 1];
  const hood = new THREE.Mesh(new THREE.SphereGeometry(tubeRadius * 2.2, 10, 8), mat);
  hood.scale.set(1.2, 1.45, 0.4);
  hood.position.set(topPt.x, topPt.y + tubeRadius * 1.6, topPt.z + 0.04);
  g.add(body, hood);
  return g;
}

export function buildPumdikotRotundaAndPortico(
  c: typeof PUMDIKOT_COMPLEX,
  mats: PumdikotPbrMaterials,
  heritageMats: PumdikotPbrMaterials,
  templeBells: THREE.Group[],
  beaconLights: THREE.PointLight[],
  cameraOccluders: THREE.Object3D[],
  createHangingBronzeBellFn: (m: PumdikotPbrMaterials, scale?: number) => THREE.Group,
): { rotundaGroup: THREE.Group; porticoHitTarget: THREE.Mesh; startA: number; endA: number } {
  const rotundaGroup = new THREE.Group();
  rotundaGroup.position.set(0, 0, c.rotundaCenterLocalZ);

  // -------------------------------------------------------------------------
  // 1. INLAID MARBLE SANCTUM FLOOR & LOTUS MANDALA RING
  // -------------------------------------------------------------------------
  const sanctumFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(14.0, 14.25, 0.24, 48),
    mats.garbhagrihaFloorMat,
  );
  sanctumFloor.position.y = c.garbhagrihaY - 0.12;
  sanctumFloor.receiveShadow = true;
  sanctumFloor.userData.nonCollidable = true;
  rotundaGroup.add(sanctumFloor);

  for (const [rIn, rOut, ringMat] of [
    [3.8, 4.12, mats.polishedBrassMat],
    [7.4, 7.68, mats.blushRotundaMat],
    [10.8, 11.15, mats.dressedGraniteMat],
  ] as Array<[number, number, THREE.Material]>) {
    const inlay = new THREE.Mesh(new THREE.RingGeometry(rIn, rOut, 48), ringMat);
    inlay.rotation.x = -Math.PI * 0.5;
    inlay.position.y = c.garbhagrihaY + 0.008;
    inlay.userData.nonCollidable = true;
    rotundaGroup.add(inlay);
  }

  // -------------------------------------------------------------------------
  // 2. CURVED BLUSH-PINK ROTUNDA SHELL WITH PILASTERS, ARCHED JALI WINDOWS & CORNICE
  // -------------------------------------------------------------------------
  const wallH = c.upperTerraceY - c.garbhagrihaY;
  const wallCenterY = c.garbhagrihaY + wallH * 0.5;
  const doorHalfAngle = Math.asin(c.rotundaDoorHalfX / c.rotundaOuterR);
  const wallSegs = 28;
  const startA = doorHalfAngle + 0.02;
  const endA = Math.PI * 2 - doorHalfAngle - 0.02;
  const arcStep = (endA - startA) / wallSegs;
  const wallMidR = (c.rotundaInnerR + c.rotundaOuterR) * 0.5;
  const wallThick = c.rotundaOuterR - c.rotundaInnerR;

  const rotundaWallGroup = new THREE.Group();
  const cuspedWindowArchGeo = createCuspedArchSpandrelGeo(1.78, 1.05, 1.38, 0.85, 0.28);
  const windowCorbelGeo = createCurvedBracketGeometry(0.14, 0.34, 0.28);
  const pilasterCorbelGeo = createCurvedBracketGeometry(0.22, 0.52, 0.42);

  for (let i = 0; i < wallSegs; i++) {
    const a = startA + (i + 0.5) * arcStep;
    const absA = Math.min(a, Math.PI * 2 - a);
    const hiddenByStair = absA >= 0.34 && absA <= 0.86;
    const behindPorticoOrStair = absA < 0.98;
    const segMidR = hiddenByStair ? c.rotundaInnerR + 0.36 : wallMidR;
    const segThick = hiddenByStair ? 0.72 : wallThick;
    const segH = hiddenByStair && absA < 0.62 ? 5.36 - c.garbhagrihaY : wallH;
    const segLen = 2 * segMidR * Math.sin(arcStep * 0.5) + 0.24;
    const odd = i % 2 === 1;
    const seg = new THREE.Mesh(
      createUvScaledBox(segLen, segH - (odd ? 0.004 : 0), segThick - (odd ? 0.006 : 0), 0.35),
      mats.blushRotundaMat,
    );
    seg.position.set(Math.sin(a) * segMidR, c.garbhagrihaY + segH * 0.5, Math.cos(a) * segMidR);
    seg.rotation.y = a;
    seg.castShadow = true;
    seg.receiveShadow = true;
    seg.userData.nonCollidable = true;
    rotundaWallGroup.add(seg);

    // Molded Stepped Adhishthana Plinth Base & Upper Entablature Cornice (skip inside stair masonry so zero poke-through)
    const outerSegLen = 2 * (c.rotundaOuterR + 0.06) * Math.sin(arcStep * 0.5) + 0.22;
    if (!hiddenByStair) {
      const basePlinth = new THREE.Mesh(
        new THREE.BoxGeometry(outerSegLen + 0.12, 0.62, 0.46),
        mats.dressedGraniteMat,
      );
      basePlinth.position.set(
        Math.sin(a) * (c.rotundaOuterR + 0.02),
        c.garbhagrihaY + 0.31,
        Math.cos(a) * (c.rotundaOuterR + 0.02),
      );
      basePlinth.rotation.y = a;
      basePlinth.receiveShadow = true;
      basePlinth.userData.nonCollidable = true;

      const dadoMolding = new THREE.Mesh(
        new THREE.BoxGeometry(outerSegLen + 0.08, 0.14, 0.22),
        mats.whitePlasterMat,
      );
      dadoMolding.position.set(
        Math.sin(a) * (c.rotundaOuterR + 0.04),
        c.garbhagrihaY + 1.48,
        Math.cos(a) * (c.rotundaOuterR + 0.04),
      );
      dadoMolding.rotation.y = a;
      dadoMolding.userData.nonCollidable = true;
      rotundaWallGroup.add(basePlinth, dadoMolding);
    }

    if (!behindPorticoOrStair) {
      const friezeBand = new THREE.Mesh(
        new THREE.BoxGeometry(outerSegLen + 0.1, 0.38, 0.24),
        mats.whitePlasterMat,
      );
      friezeBand.position.set(
        Math.sin(a) * (c.rotundaOuterR + 0.05),
        c.upperTerraceY - 0.58,
        Math.cos(a) * (c.rotundaOuterR + 0.05),
      );
      friezeBand.rotation.y = a;
      friezeBand.userData.nonCollidable = true;

      const crownCornice = new THREE.Mesh(
        new THREE.BoxGeometry(outerSegLen + 0.2, 0.28, 0.48),
        mats.whitePlasterMat,
      );
      crownCornice.position.set(
        Math.sin(a) * (c.rotundaOuterR + 0.18),
        c.upperTerraceY - 0.26,
        Math.cos(a) * (c.rotundaOuterR + 0.18),
      );
      crownCornice.rotation.y = a;
      crownCornice.userData.nonCollidable = true;
      rotundaWallGroup.add(friezeBand, crownCornice);
    }

    if (hiddenByStair) continue;

    // Alternating Sculpted Pilasters vs Ornate Recessed Arched Jali Window Bays
    if (i % 2 === 0) {
      const pilGroup = new THREE.Group();
      pilGroup.position.set(
        Math.sin(a) * (c.rotundaOuterR + 0.08),
        c.garbhagrihaY,
        Math.cos(a) * (c.rotundaOuterR + 0.08),
      );
      pilGroup.rotation.y = a;

      const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.78, 0.46), mats.whitePlasterMat);
      pBase.position.y = 0.39;
      const pShaft = new THREE.Mesh(new THREE.BoxGeometry(0.56, wallH - 1.2, 0.32), mats.whitePlasterMat);
      pShaft.position.y = wallH * 0.5;
      pShaft.castShadow = true;
      const pFlute = new THREE.Mesh(new THREE.BoxGeometry(0.32, wallH - 1.55, 0.36), mats.blushRotundaMat);
      pFlute.position.y = wallH * 0.5;
      const pNeck = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.14, 0.38), mats.warmSandstoneTrimMat);
      pNeck.position.y = wallH - 0.72;
      const pCap = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.24, 0.48), mats.whitePlasterMat);
      pCap.position.y = wallH - 0.52;
      const pBracket = new THREE.Mesh(pilasterCorbelGeo, mats.whitePlasterMat);
      pBracket.rotation.y = Math.PI * 0.5;
      pBracket.position.set(0, wallH - 0.32, 0.26);

      pilGroup.add(pBase, pShaft, pFlute, pNeck, pCap, pBracket);
      rotundaWallGroup.add(pilGroup);
    } else {
      const winBay = new THREE.Group();
      winBay.position.set(
        Math.sin(a) * (c.rotundaOuterR + 0.02),
        c.garbhagrihaY + 1.58,
        Math.cos(a) * (c.rotundaOuterR + 0.02),
      );
      winBay.rotation.y = a;

      // Projecting Sill + Twin Corbels
      const sill = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.18, 0.42), mats.whitePlasterMat);
      sill.position.set(0, 0.04, 0.12);
      for (const cx of [-0.66, 0.66]) {
        const corbel = new THREE.Mesh(windowCorbelGeo, mats.whitePlasterMat);
        corbel.rotation.y = Math.PI * 0.5;
        corbel.position.set(cx, -0.18, 0.16);
        winBay.add(corbel);
      }

      // Recessed Glowing Stained-Glass Window Pane + Dark Timber Surround
      const backRecess = new THREE.Mesh(new THREE.BoxGeometry(1.56, 2.55, 0.16), mats.nicheBackstoneMat);
      backRecess.position.set(0, 1.38, -0.04);
      const glassPane = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 2.34), mats.stainedWindowMat);
      glassPane.position.set(0, 1.38, 0.05);

      // 3D Carved Timber Jali Latticework Mullions
      for (const mx of [-0.34, 0, 0.34]) {
        const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 2.34, 0.07), mats.carvedTimberMat);
        vBar.position.set(mx, 1.38, 0.09);
        winBay.add(vBar);
      }
      for (const my of [0.68, 1.24, 1.8]) {
        const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.055, 0.07), mats.carvedTimberMat);
        hBar.position.set(0, my, 0.09);
        winBay.add(hBar);
      }

      // Flanking Colonnettes & Cusped Arch Spandrel
      for (const sx of [-0.82, 0.82]) {
        const jamb = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.48, 10), mats.whitePlasterMat);
        jamb.position.set(sx, 1.34, 0.14);
        winBay.add(jamb);
      }
      const archSpandrel = new THREE.Mesh(cuspedWindowArchGeo, mats.whitePlasterMat);
      archSpandrel.position.set(0, 1.66, 0.12);
      const archHood = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.16, 0.36), mats.whitePlasterMat);
      archHood.position.set(0, 2.74, 0.14);

      // Projecting Keystone & Window Sill Brass Ghee Diya
      const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.28), mats.warmSandstoneTrimMat);
      keystone.position.set(0, 2.54, 0.18);
      const sillDiya = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.05, 0.06, 8), mats.polishedBrassMat);
      sillDiya.position.set(0, 0.16, 0.24);
      const sillFlame = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), mats.warmLampMat);
      sillFlame.position.set(0, 0.21, 0.24);

      // Golden Lotus Rosette Medallion above each window
      const rosette = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 12), mats.goldMat);
      rosette.rotation.x = Math.PI * 0.5;
      rosette.position.set(0, 3.18, 0.12);

      winBay.add(sill, backRecess, glassPane, archSpandrel, archHood, keystone, sillDiya, sillFlame, rosette);
      rotundaWallGroup.add(winBay);
    }
  }

  // Grand South Sanctum Portal: Carved Teak Double Doors + Gilded Nepali Torana
  const portalGroup = new THREE.Group();
  portalGroup.position.set(0, c.garbhagrihaY, c.rotundaOuterR - wallThick * 0.45);
  const doorLintel = new THREE.Mesh(
    new THREE.BoxGeometry(5.4, 1.45, wallThick + 0.24),
    mats.blushRotundaMat,
  );
  doorLintel.position.set(0, wallH - 0.72, 0);
  doorLintel.userData.nonCollidable = true;

  // Carved Stone Jambs & Stepped Brass Threshold
  const threshold = new THREE.Mesh(new THREE.BoxGeometry(4.65, 0.08, 1.15), mats.polishedBrassMat);
  threshold.position.set(0, 0.04, 0.65);
  for (const sx of [-2.26, 2.26]) {
    const jambPillar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 4.35, 0.65), mats.carvedTimberMat);
    jambPillar.position.set(sx, 2.18, 0.65);
    const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.1, 1.55), mats.carvedTimberMat);
    doorLeaf.position.set(sx * 0.88, 2.08, -0.2);
    for (const by of [0.85, 1.95, 3.05]) {
      const boss = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), mats.goldMat);
      boss.position.set(sx * 0.82, by, -0.35);
      portalGroup.add(boss);
    }
    portalGroup.add(jambPillar, doorLeaf);
  }

  // Ornate Gilded Torana Tympanum above South Portal
  const toranaLintel = new THREE.Mesh(new THREE.BoxGeometry(5.15, 0.34, 0.56), mats.carvedTimberMat);
  toranaLintel.position.set(0, 4.38, 0.72);
  const toranaGeo = createCuspedArchSpandrelGeo(4.85, 1.25, 4.05, 0.92, 0.22);
  const toranaArch = new THREE.Mesh(toranaGeo, mats.goldMat);
  toranaArch.position.set(0, 3.65, 0.84);
  const toranaCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 1), mats.crimsonGateMat);
  toranaCrest.position.set(0, 4.78, 0.96);
  portalGroup.add(doorLintel, threshold, toranaLintel, toranaArch, toranaCrest);
  rotundaWallGroup.add(portalGroup);

  rotundaWallGroup.traverse((o) => {
    o.userData.nonCollidable = true;
  });
  rotundaGroup.add(rotundaWallGroup);
  cameraOccluders.push(rotundaWallGroup);

  // -------------------------------------------------------------------------
  // 3. EMERALD-GREEN SLOPED-ROOF MANDAPA PORTICO
  // -------------------------------------------------------------------------
  const porticoGroup = new THREE.Group();
  porticoGroup.position.set(0, 0, c.rotundaOuterR + 1.9);

  const porticoFloor = new THREE.Mesh(
    new THREE.BoxGeometry(c.porticoHalfX * 2, 0.24, 4.75),
    mats.garbhagrihaFloorMat,
  );
  porticoFloor.position.set(0, c.garbhagrihaY - 0.123, 0);
  porticoFloor.receiveShadow = true;
  porticoFloor.userData.nonCollidable = true;
  porticoGroup.add(porticoFloor);

  // Stepped Approach Stairs & Scrolled Cheek-Walls with Brass Kalash Urns
  for (let s = 0; s < 2; s++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(c.porticoHalfX * 1.92, 0.11, 0.55),
      mats.dressedGraniteMat,
    );
    step.position.set(0, c.plazaY + 0.055 + s * 0.095, 2.55 - s * 0.45);
    step.receiveShadow = true;
    step.userData.nonCollidable = true;
    porticoGroup.add(step);
  }
  for (const sx of [-4.55, 4.55]) {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.72, 0.95), mats.whitePlasterMat);
    cheek.position.set(sx, c.plazaY + 0.36, 2.38);
    const urn = createTurnedKalashUrn(mats.copperMat, 0.62);
    urn.position.set(sx, c.plazaY + 0.72, 2.42);
    porticoGroup.add(cheek, urn);
  }

  // 4 Sculpted Heritage Columns (exact positions [-4.35, -2.55, 2.55, 4.35] at z = 1.75)
  // Top reaches y = 0.92 + 4.54 = 5.46m -> seats cleanly inside porticoSoffit (y = 5.45m)
  const colPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.34, 0.45),
    new THREE.Vector2(0.31, 2.15),
    new THREE.Vector2(0.35, 2.25),
    new THREE.Vector2(0.28, 4.02),
    new THREE.Vector2(0.38, 4.24),
    new THREE.Vector2(0.48, 4.44),
    new THREE.Vector2(0.48, 4.54),
    new THREE.Vector2(0.0, 4.54),
  ];
  const colShaftGeo = new THREE.LatheGeometry(colPts, 24);
  weldLatheSeamNormals(colShaftGeo, 24);
  const tudalGeo = createCurvedBracketGeometry(0.18, 0.72, 0.65);

  for (const px of [-4.35, -2.55, 2.55, 4.35]) {
    const colBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.44, 0.52, 0.44, 8),
      mats.dachiAppaBrickMat,
    );
    colBase.position.set(px, c.garbhagrihaY + 0.22, 1.75);
    const colShaft = new THREE.Mesh(colShaftGeo, mats.whitePlasterMat);
    colShaft.position.set(px, c.garbhagrihaY + 0.44, 1.75);
    colShaft.castShadow = true;

    const abacusCap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.92), mats.warmSandstoneTrimMat);
    abacusCap.position.set(px, c.upperTerraceY - 0.87, 1.75);

    // Clean Helical Coiled Golden Vasuki Serpent (no messy TorusKnot clipping!)
    const snakeCoil = createHelicalSerpentCoil(0.365, c.garbhagrihaY + 0.85, c.garbhagrihaY + 4.12, 2.4, 0.048, mats.goldMat);
    snakeCoil.position.set(px, 0, 1.75);

    const garlandRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.09, 10, 18),
      mats.marigoldMat,
    );
    garlandRing.rotation.x = Math.PI * 0.5;
    garlandRing.position.set(px, c.garbhagrihaY + 4.62, 1.75);

    // 4-Way Carved Dark-Teak Tudal Strut Brackets bracing soffit beams
    for (const [bx, bz, ry] of [
      [0, 0.5, Math.PI * 0.5],
      [0, -0.5, -Math.PI * 0.5],
      [0.5, 0, 0],
      [-0.5, 0, Math.PI],
    ] as Array<[number, number, number]>) {
      const brk = new THREE.Mesh(tudalGeo, mats.carvedTimberMat);
      brk.position.set(px + bx, c.upperTerraceY - 1.15, 1.75 + bz);
      brk.rotation.y = ry;
      brk.userData.nonCollidable = true;
      porticoGroup.add(brk);
    }

    porticoGroup.add(colBase, colShaft, abacusCap, snakeCoil, garlandRing);
  }

  // Pitched Emerald-Green Tiled Portico Roof, Golden Ridge & 3 Gajur Finials
  const eaveBand = new THREE.Mesh(
    new THREE.BoxGeometry(10.3, 0.36, 4.9),
    mats.emeraldRoofMat,
  );
  eaveBand.position.set(0, c.upperTerraceY - 0.56, 0.25);
  eaveBand.userData.nonCollidable = true;
  const eaveGoldTrim = new THREE.Mesh(
    new THREE.BoxGeometry(10.46, 0.14, 5.04),
    mats.goldMat,
  );
  eaveGoldTrim.position.set(0, c.upperTerraceY - 0.74, 0.25);
  eaveGoldTrim.userData.nonCollidable = true;

  // Sloped Left & Right Tiled Roof Planes
  const halfSpan = 5.15;
  const roofRise = 2.15;
  const slopeLen = Math.hypot(halfSpan, roofRise);
  const slopeAng = Math.atan2(roofRise, halfSpan);
  for (const sx of [-1, 1]) {
    const slope = new THREE.Mesh(
      createUvScaledBox(slopeLen, 0.18, 5.0, 0.3),
      mats.emeraldRoofMat,
    );
    slope.position.set(sx * (halfSpan * 0.5), c.upperTerraceY - 0.4 + roofRise * 0.5, 0.25);
    slope.rotation.z = -sx * slopeAng;
    slope.castShadow = true;
    slope.userData.nonCollidable = true;
    porticoGroup.add(slope);

    // Golden Gable Bargeboard & Hanging Kinkini Corner Bells
    const barge = new THREE.Mesh(
      new THREE.BoxGeometry(slopeLen + 0.18, 0.14, 0.24),
      mats.goldMat,
    );
    barge.position.set(sx * (halfSpan * 0.5), c.upperTerraceY - 0.38 + roofRise * 0.5, 2.72);
    barge.rotation.z = -sx * slopeAng;
    barge.userData.nonCollidable = true;
    porticoGroup.add(barge);

    for (const bz of [-2.05, 2.55]) {
      const miniBell = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.16, 10), mats.polishedBrassMat);
      miniBell.position.set(sx * 5.05, c.upperTerraceY - 0.86, bz);
      miniBell.userData.nonCollidable = true;
      porticoGroup.add(miniBell);
    }
  }

  // Golden Ridge Crest & 3 Gajur Spire Finials
  const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 5.18), mats.goldMat);
  ridgeBeam.position.set(0, c.upperTerraceY + 1.82, 0.25);
  ridgeBeam.userData.nonCollidable = true;
  porticoGroup.add(ridgeBeam);
  for (const gz of [-1.6, 0.25, 2.1]) {
    const gajur = createTurnedKalashUrn(mats.burnishedGoldMat, 0.65);
    gajur.position.set(0, c.upperTerraceY + 1.94, gz);
    gajur.userData.nonCollidable = true;
    porticoGroup.add(gajur);
  }

  // Carved Timber Coffered Portico Ceiling + Hanging Sanctuary Bell & Twin Brass Lanterns
  const porticoSoffit = new THREE.Mesh(
    new THREE.BoxGeometry(9.9, 0.06, 4.65),
    mats.carvedTimberMat,
  );
  porticoSoffit.position.set(0, c.upperTerraceY - 0.8, 0.25);
  porticoSoffit.userData.nonCollidable = true;
  for (const rx of [-3.4, -1.7, 0, 1.7, 3.4]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 4.6), mats.carvedTimberMat);
    beam.position.set(rx, c.upperTerraceY - 0.88, 0.25);
    beam.userData.nonCollidable = true;
    porticoGroup.add(beam);
  }

  const porticoBell = createHangingBronzeBellFn(mats, 0.92);
  porticoBell.position.set(0, c.upperTerraceY - 0.88, 0.45);
  templeBells.push(porticoBell);
  porticoGroup.add(porticoBell);

  for (const lx of [-2.85, 2.85]) {
    const lChain = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.48, 6), mats.polishedBrassMat);
    lChain.position.set(lx, c.upperTerraceY - 1.08, 0.65);
    const lBody = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.34, 8), mats.polishedBrassMat);
    lBody.position.set(lx, c.upperTerraceY - 1.44, 0.65);
    const lGlow = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), mats.warmLampMat);
    lGlow.position.set(lx, c.upperTerraceY - 1.44, 0.65);
    porticoGroup.add(lChain, lBody, lGlow);
  }

  // Pediment Gable Tympanum + Framed Radiant Om Plaque (sized strictly inside gable slopes!)
  const pedimentShape = new THREE.Shape();
  pedimentShape.moveTo(-4.85, 0);
  pedimentShape.lineTo(4.85, 0);
  pedimentShape.lineTo(0, 2.08);
  pedimentShape.closePath();
  const pedimentGeo = new THREE.ExtrudeGeometry(pedimentShape, { depth: 0.42, bevelEnabled: false });
  const pedimentMesh = new THREE.Mesh(pedimentGeo, mats.emeraldRoofMat);
  pedimentMesh.position.set(0, c.upperTerraceY - 0.34, 2.34);
  pedimentMesh.userData.nonCollidable = true;

  const gableCornice = new THREE.Mesh(new THREE.BoxGeometry(9.86, 0.14, 0.22), mats.goldMat);
  gableCornice.position.set(0, c.upperTerraceY - 0.36, 2.74);
  gableCornice.userData.nonCollidable = true;

  const omFrame = new THREE.Mesh(new THREE.BoxGeometry(2.58, 1.18, 0.12), mats.goldMat);
  omFrame.position.set(0, c.upperTerraceY + 0.38, 2.74);
  omFrame.userData.nonCollidable = true;
  const omPanel = new THREE.Mesh(new THREE.PlaneGeometry(2.38, 0.98), mats.omPedimentMat);
  omPanel.position.set(0, c.upperTerraceY + 0.38, 2.82);
  omPanel.userData.nonCollidable = true;

  const gablePeakCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 1), mats.burnishedGoldMat);
  gablePeakCrest.scale.set(1.2, 1.2, 0.45);
  gablePeakCrest.position.set(0, c.upperTerraceY + 1.38, 2.78);
  gablePeakCrest.userData.nonCollidable = true;

  porticoGroup.add(
    eaveBand,
    eaveGoldTrim,
    porticoSoffit,
    pedimentMesh,
    gableCornice,
    omFrame,
    omPanel,
    gablePeakCrest,
  );
  porticoGroup.traverse((o) => {
    o.userData.nonCollidable = true;
  });
  rotundaGroup.add(porticoGroup);

  const porticoHitTarget = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 4.8, 4.6),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  porticoHitTarget.position.set(0, c.garbhagrihaY + 2.4, c.rotundaOuterR + 1.5);
  porticoHitTarget.layers.set(2);
  porticoHitTarget.userData.noMerge = true;
  porticoHitTarget.userData.nonCollidable = true;
  rotundaGroup.add(porticoHitTarget);

  // Subtle warm portico welcome PointLight
  const porticoLight = new THREE.PointLight(0xffcb78, 1.8, 14, 1.4);
  porticoLight.position.set(0, c.upperTerraceY - 1.5, c.rotundaOuterR + 2.4);
  porticoLight.userData.intensityScale = 1.25;
  rotundaGroup.add(porticoLight);
  beaconLights.push(porticoLight);

  return { rotundaGroup, porticoHitTarget, startA, endA };
}

export function buildPumdikotInnerSanctum(
  c: typeof PUMDIKOT_COMPLEX,
  mats: PumdikotPbrMaterials,
  startA: number,
  endA: number,
  templeBells: THREE.Group[],
  beaconLights: THREE.PointLight[],
  animatedNodes: THREE.Object3D[],
  createHangingBronzeBellFn: (m: PumdikotPbrMaterials, scale?: number) => THREE.Group,
): { sanctumGroup: THREE.Group; innerLingamHitTarget: THREE.Mesh; triggerInnerOffering: () => void } {
  const sanctumGroup = new THREE.Group();

  // Carved Dark-Timber Radial Ceiling Rafters & 16-Petal Golden Ceiling Padma Rosette
  for (let r = 0; r < 16; r++) {
    const a = (r / 16) * Math.PI * 2;
    const rafter = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.34, c.rotundaInnerR - 0.5),
      mats.carvedTimberMat,
    );
    rafter.position.set(
      Math.sin(a) * (c.rotundaInnerR * 0.5),
      c.upperTerraceY - 0.42,
      Math.cos(a) * (c.rotundaInnerR * 0.5),
    );
    rafter.rotation.y = a;
    rafter.userData.nonCollidable = true;
    sanctumGroup.add(rafter);
  }
  const ceilingRing = new THREE.Mesh(
    new THREE.TorusGeometry(c.rotundaInnerR * 0.62, 0.18, 10, 36),
    mats.carvedTimberMat,
  );
  ceilingRing.rotation.x = Math.PI * 0.5;
  ceilingRing.position.y = c.upperTerraceY - 0.46;
  ceilingRing.userData.nonCollidable = true;
  const ceilingLotus = new THREE.Mesh(
    new THREE.CylinderGeometry(2.25, 1.55, 0.28, 24),
    mats.goldMat,
  );
  ceilingLotus.position.y = c.upperTerraceY - 0.35;
  ceilingLotus.userData.nonCollidable = true;
  sanctumGroup.add(ceilingRing, ceilingLotus);

  // 8 Framed Kailash / Shiva-Parvati Bas-Relief Murals with Gilded Alcoves & Flickering Sconces
  const sconceFlames: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const a = startA + 0.42 + (i / 7) * (endA - startA - 0.84);
    const rx = Math.sin(a) * (c.rotundaInnerR - 0.14);
    const rz = Math.cos(a) * (c.rotundaInnerR - 0.14);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.86, 2.2, 0.14), mats.carvedTimberMat);
    frame.position.set(rx, c.garbhagrihaY + 2.65, rz);
    frame.rotation.y = a + Math.PI;
    frame.userData.nonCollidable = true;

    const mural = new THREE.Mesh(new THREE.PlaneGeometry(2.58, 1.92), mats.kailashMuralMat);
    mural.position.set(
      Math.sin(a) * (c.rotundaInnerR - 0.22),
      c.garbhagrihaY + 2.65,
      Math.cos(a) * (c.rotundaInnerR - 0.22),
    );
    mural.rotation.y = a + Math.PI;
    mural.userData.nonCollidable = true;

    const sconceArm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.42), mats.polishedBrassMat);
    sconceArm.position.set(
      Math.sin(a) * (c.rotundaInnerR - 0.32),
      c.garbhagrihaY + 1.24,
      Math.cos(a) * (c.rotundaInnerR - 0.32),
    );
    sconceArm.rotation.y = a;

    const sconceBowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.11, 0.18, 12),
      mats.polishedBrassMat,
    );
    sconceBowl.position.set(
      Math.sin(a) * (c.rotundaInnerR - 0.5),
      c.garbhagrihaY + 1.35,
      Math.cos(a) * (c.rotundaInnerR - 0.5),
    );
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), mats.warmLampMat);
    flame.scale.set(0.8, 1.65, 0.8);
    flame.position.set(sconceBowl.position.x, sconceBowl.position.y + 0.16, sconceBowl.position.z);
    flame.userData.noMerge = true;
    flame.userData.noSpin = true;
    flame.userData.nonCollidable = true;
    sconceFlames.push(flame);
    sanctumGroup.add(frame, mural, sconceArm, sconceBowl, flame);
  }

  // Central Illuminated Sphatik Shiva Lingam on Spouted Jalahari, Sheshnag Canopy & Octagonal Rail
  const altarPlinth = new THREE.Mesh(
    new THREE.CylinderGeometry(1.48, 1.72, 0.48, 8),
    mats.garbhagrihaFloorMat,
  );
  altarPlinth.position.y = c.garbhagrihaY + 0.24;

  const yoniPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.1, 0.0),
    new THREE.Vector2(0.96, 0.16),
    new THREE.Vector2(0.82, 0.26),
    new THREE.Vector2(0.94, 0.4),
    new THREE.Vector2(0.0, 0.4),
  ];
  const yoniGeo = new THREE.LatheGeometry(yoniPts, 28);
  weldLatheSeamNormals(yoniGeo, 28);
  const brassYoni = new THREE.Mesh(yoniGeo, mats.polishedBrassMat);
  brassYoni.position.y = c.garbhagrihaY + 0.48;

  // Spouted Northward Soma-sutra Jalahari projection
  const jalahariSpout = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.85), mats.polishedBrassMat);
  jalahariSpout.position.set(0, c.garbhagrihaY + 0.72, -1.12);

  const innerBlackBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.54, 0.26, 24),
    mats.blackBasaltMat,
  );
  innerBlackBase.position.y = c.garbhagrihaY + 0.96;

  const lingamPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.37, 0.72),
    new THREE.Vector2(0.32, 0.96),
    new THREE.Vector2(0.2, 1.12),
    new THREE.Vector2(0.0, 1.18),
  ];
  const lingamGeo = new THREE.LatheGeometry(lingamPts, 28);
  weldLatheSeamNormals(lingamGeo, 28);
  const sphatikLingam = new THREE.Mesh(lingamGeo, mats.sphatikCrystalMat);
  sphatikLingam.position.y = c.garbhagrihaY + 1.06;
  sphatikLingam.userData.noMerge = true;

  // Golden Protective Sheshnag Canopy arching over Sphatik Lingam
  const sheshCoil = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.065, 8, 22), mats.goldMat);
  sheshCoil.rotation.x = Math.PI * 0.5;
  sheshCoil.position.y = c.garbhagrihaY + 1.14;
  const sheshCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, c.garbhagrihaY + 1.14, -0.46),
    new THREE.Vector3(0, c.garbhagrihaY + 2.05, -0.58),
    new THREE.Vector3(0, c.garbhagrihaY + 2.52, -0.18),
  ]);
  const sheshStem = new THREE.Mesh(new THREE.TubeGeometry(sheshCurve, 14, 0.055, 8, false), mats.goldMat);
  const sheshHood = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), mats.burnishedGoldMat);
  sheshHood.scale.set(1.25, 0.95, 0.35);
  sheshHood.position.set(0, c.garbhagrihaY + 2.56, -0.14);
  sheshHood.rotation.x = 0.52;

  const altarGarland = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.11, 10, 24), mats.marigoldMat);
  altarGarland.rotation.x = Math.PI * 0.5;
  altarGarland.position.y = c.garbhagrihaY + 0.9;

  // Sculpted Bel-Patra Trefoil Leaves atop Sphatik Lingam
  for (let b = 0; b < 3; b++) {
    const ba = (b / 3) * Math.PI * 2;
    const belLeaf = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), mats.belLeafMat);
    belLeaf.scale.set(1.1, 0.25, 1.5);
    belLeaf.position.set(Math.sin(ba) * 0.14, c.garbhagrihaY + 2.24, Math.cos(ba) * 0.14);
    belLeaf.rotation.y = ba;
    sanctumGroup.add(belLeaf);
  }

  // Ornate Octagonal Brass Rail with Turned Ball Finials + 4 Mini Sanctuary Bells
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const nextA = ((i + 1) / 8) * Math.PI * 2;
    const px = Math.sin(a) * 2.15;
    const pz = Math.cos(a) * 2.15;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 0.76, 10), mats.polishedBrassMat);
    post.position.set(px, c.garbhagrihaY + 0.38, pz);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 6), mats.goldMat);
    finial.position.set(px, c.garbhagrihaY + 0.8, pz);
    const p1 = new THREE.Vector3(px, c.garbhagrihaY, pz);
    const p2 = new THREE.Vector3(Math.sin(nextA) * 2.15, c.garbhagrihaY, Math.cos(nextA) * 2.15);
    const topBar = createStraightSegmentMesh(
      new THREE.Vector3(p1.x, p1.y + 0.7, p1.z),
      new THREE.Vector3(p2.x, p2.y + 0.7, p2.z),
      0.032,
      mats.polishedBrassMat,
    );
    const midBar = createStraightSegmentMesh(
      new THREE.Vector3(p1.x, p1.y + 0.38, p1.z),
      new THREE.Vector3(p2.x, p2.y + 0.38, p2.z),
      0.02,
      mats.polishedBrassMat,
    );
    sanctumGroup.add(post, finial, topBar, midBar);

    if (i % 2 === 0) {
      const mBell = createHangingBronzeBellFn(mats, 0.55);
      mBell.position.set(Math.sin(a) * 3.85, c.upperTerraceY - 0.5, Math.cos(a) * 3.85);
      templeBells.push(mBell);
      sanctumGroup.add(mBell);
    }
  }

  // Ornate Hanging Silver Abhisheka Kalash with 3 Suspension Chains & Droplet
  const kalashY = c.upperTerraceY - 1.45;
  const silverKalash = createTurnedKalashUrn(mats.silverMoonMat, 0.68);
  silverKalash.position.y = kalashY - 0.32;
  silverKalash.userData.nonCollidable = true;
  for (let ch = 0; ch < 3; ch++) {
    const ca = (ch / 3) * Math.PI * 2;
    const chMesh = createStraightSegmentMesh(
      new THREE.Vector3(Math.sin(ca) * 0.22, kalashY + 0.18, Math.cos(ca) * 0.22),
      new THREE.Vector3(Math.sin(ca) * 0.35, c.upperTerraceY - 0.48, Math.cos(ca) * 0.35),
      0.016,
      mats.silverMoonMat,
      6,
    );
    sanctumGroup.add(chMesh);
  }
  const droplet = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), mats.sphatikCrystalMat);
  droplet.position.y = kalashY - 0.42;
  droplet.userData.noMerge = true;
  droplet.userData.noSpin = true;
  droplet.userData.nonCollidable = true;

  const beamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uPulse: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uPulse;
      varying vec2 vUv;
      void main() {
        float fadeY = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.1, vUv.y);
        float shimmer = 0.72 + 0.28 * sin(uTime * 2.2 + vUv.x * 12.56);
        float alpha = fadeY * shimmer * (0.14 + uPulse * 0.16);
        gl_FragColor = vec4(1.0, 0.82, 0.42, alpha);
      }
    `,
  });
  const goldenCone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 2.15, 4.9, 20, 1, true),
    beamMat,
  );
  goldenCone.position.y = c.garbhagrihaY + 2.65;
  goldenCone.userData.noMerge = true;
  goldenCone.userData.noSpin = true;
  goldenCone.userData.nonCollidable = true;

  let sanctumOfferBoost = 0;
  const triggerInnerOffering = () => {
    sanctumOfferBoost = 1.0;
  };
  droplet.userData.onEnvironmentUpdate = (env: { elapsed: number }) => {
    sanctumOfferBoost = Math.max(0, sanctumOfferBoost - 0.015);
    beamMat.uniforms.uTime.value = env.elapsed;
    beamMat.uniforms.uPulse.value = sanctumOfferBoost;
    const dropPhase = (env.elapsed * 0.65) % 1;
    droplet.position.y = THREE.MathUtils.lerp(kalashY - 0.35, c.garbhagrihaY + 2.35, dropPhase * dropPhase);
    for (let k = 0; k < sconceFlames.length; k++) {
      const f = sconceFlames[k];
      const sc = 0.85 + Math.sin(env.elapsed * 11.0 + k * 1.9) * 0.2 + sanctumOfferBoost * 0.35;
      f.scale.set(0.8, 1.6 * sc, 0.8);
    }
  };
  animatedNodes.push(droplet);

  sanctumGroup.add(
    altarPlinth,
    brassYoni,
    jalahariSpout,
    innerBlackBase,
    sphatikLingam,
    sheshCoil,
    sheshStem,
    sheshHood,
    altarGarland,
    silverKalash,
    droplet,
    goldenCone,
  );

  const sanctumLight = new THREE.PointLight(0xffb44c, 3.6, 22, 1.3);
  sanctumLight.position.set(0, c.garbhagrihaY + 4.1, 0);
  sanctumLight.userData.interiorSanctum = true;
  sanctumLight.userData.warmFlicker = true;
  sanctumLight.userData.flickerAmp = 0.08;
  sanctumLight.userData.intensityScale = 2.6;
  sanctumGroup.add(sanctumLight);
  beaconLights.push(sanctumLight);

  const innerLingamHitTarget = new THREE.Mesh(
    new THREE.CylinderGeometry(2.3, 2.3, 3.2, 12),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  innerLingamHitTarget.position.y = c.garbhagrihaY + 1.6;
  innerLingamHitTarget.layers.set(2);
  innerLingamHitTarget.userData.noMerge = true;
  innerLingamHitTarget.userData.nonCollidable = true;
  sanctumGroup.add(innerLingamHitTarget);
  sanctumGroup.traverse((o) => {
    o.userData.nonCollidable = true;
  });

  return { sanctumGroup, innerLingamHitTarget, triggerInnerOffering };
}

function applyBoxPlanarUvs(geo: THREE.BufferGeometry, scale = 0.35): void {
  geo.computeVertexNormals();
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  if (!pos || !norm || !uv) return;
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));
    if (ny >= nx && ny >= nz) {
      uv.setXY(i, pos.getX(i) * scale, pos.getZ(i) * scale);
    } else if (nx >= nz) {
      uv.setXY(i, pos.getZ(i) * scale, pos.getY(i) * scale);
    } else {
      uv.setXY(i, pos.getX(i) * scale, pos.getY(i) * scale);
    }
  }
  uv.needsUpdate = true;
}

function addStairWallArchedNiche(
  parent: THREE.Group,
  mats: PumdikotPbrMaterials,
  archGeo: THREE.BufferGeometry,
  x: number,
  yBase: number,
  z: number,
  rotY: number,
  height = 1.24,
  width = 1.04,
): void {
  const g = new THREE.Group();
  g.position.set(x, yBase, z);
  g.rotation.y = rotY;

  const back = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.08), mats.nicheBackstoneMat);
  back.position.set(0, height * 0.5, 0.03);
  back.userData.nonCollidable = true;

  const sill = new THREE.Mesh(new THREE.BoxGeometry(width + 0.24, 0.1, 0.18), mats.whitePlasterMat);
  sill.position.set(0, 0.05, 0.08);
  sill.userData.nonCollidable = true;

  for (const px of [-width * 0.52, width * 0.52]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.14, height + 0.06, 0.16), mats.whitePlasterMat);
    pil.position.set(px, height * 0.5 + 0.02, 0.07);
    pil.userData.nonCollidable = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.2), mats.warmSandstoneTrimMat);
    cap.position.set(px, height + 0.04, 0.08);
    cap.userData.nonCollidable = true;
    g.add(pil, cap);
  }

  const arch = new THREE.Mesh(archGeo, mats.whitePlasterMat);
  arch.scale.set(width / 1.04, 0.72, 0.55);
  arch.position.set(0, height * 0.56, 0.07);
  arch.userData.nonCollidable = true;

  const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 10), mats.goldMat);
  crest.rotation.x = Math.PI * 0.5;
  crest.position.set(0, height + 0.18, 0.08);
  crest.userData.nonCollidable = true;

  const diya = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.055, 0.07, 10), mats.polishedBrassMat);
  diya.position.set(0, 0.13, 0.1);
  diya.userData.nonCollidable = true;
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), mats.warmLampMat);
  flame.scale.set(0.85, 1.45, 0.85);
  flame.position.set(0, 0.2, 0.1);
  flame.userData.nonCollidable = true;

  g.add(back, sill, arch, crest, diya, flame);
  parent.add(g);
}

function addSculptedNewelPier(
  parent: THREE.Group,
  mats: PumdikotPbrMaterials,
  x: number,
  yBase: number,
  z: number,
  width = 0.54,
  height = 1.08,
  withLantern = false,
): void {
  const g = new THREE.Group();
  g.position.set(x, yBase, z);

  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.14, 0.24, width + 0.14),
    mats.dressedGraniteMat,
  );
  plinth.position.y = 0.12;
  plinth.castShadow = true;
  plinth.userData.nonCollidable = true;

  const shaft = new THREE.Mesh(
    new THREE.BoxGeometry(width, height - 0.36, width),
    mats.whitePlasterMat,
  );
  shaft.position.y = 0.24 + (height - 0.36) * 0.5;
  shaft.castShadow = true;
  shaft.userData.nonCollidable = true;

  const insetPanel = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.02, height - 0.56, width * 0.56),
    mats.blushRotundaMat,
  );
  insetPanel.position.y = shaft.position.y;
  insetPanel.userData.nonCollidable = true;
  const insetPanel2 = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.56, height - 0.56, width + 0.02),
    mats.blushRotundaMat,
  );
  insetPanel2.position.y = shaft.position.y;
  insetPanel2.userData.nonCollidable = true;

  const neck = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.08, 0.06, width + 0.08),
    mats.whitePlasterMat,
  );
  neck.position.y = height - 0.1;
  neck.userData.nonCollidable = true;

  const goldCollar = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.04, 0.028, width + 0.04),
    mats.burnishedGoldMat,
  );
  goldCollar.position.y = height - 0.14;
  goldCollar.userData.nonCollidable = true;

  const cap = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.18, 0.11, width + 0.18),
    mats.dressedGraniteMat,
  );
  cap.position.y = height - 0.025;
  cap.castShadow = true;
  cap.userData.nonCollidable = true;

  g.add(plinth, shaft, insetPanel, insetPanel2, neck, goldCollar, cap);

  if (withLantern) {
    const postBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.1, 12), mats.burnishedGoldMat);
    postBase.position.y = height + 0.08;
    postBase.userData.nonCollidable = true;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.076, 1.12, 14), mats.burnishedGoldMat);
    post.position.y = height + 0.62;
    post.userData.nonCollidable = true;
    for (const ry of [0.32, 0.68, 1.04]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.018, 8, 16), mats.goldMat);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.y = height + ry;
      ring.userData.nonCollidable = true;
      g.add(ring);
    }
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.12, 0.09, 12), mats.burnishedGoldMat);
    dish.position.y = height + 1.18;
    dish.userData.nonCollidable = true;
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), mats.warmLampMat);
    globe.position.y = height + 1.35;
    globe.userData.nonCollidable = true;
    for (let c = 0; c < 4; c++) {
      const ca = (c / 4) * Math.PI * 2 + Math.PI * 0.25;
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 6), mats.goldMat);
      strut.position.set(Math.sin(ca) * 0.17, height + 1.35, Math.cos(ca) * 0.17);
      strut.userData.nonCollidable = true;
      g.add(strut);
    }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.23, 0.22, 12), mats.burnishedGoldMat);
    roof.position.y = height + 1.56;
    roof.userData.nonCollidable = true;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 8), mats.goldMat);
    spire.position.y = height + 1.72;
    spire.userData.nonCollidable = true;
    g.add(postBase, post, dish, globe, roof, spire);
  } else {
    const finial = createTurnedKalashUrn(mats.burnishedGoldMat, 0.42);
    finial.position.y = height + 0.03;
    finial.userData.nonCollidable = true;
    g.add(finial);
  }
  parent.add(g);
}

export function buildPumdikotStairsAndTerrace(
  c: typeof PUMDIKOT_COMPLEX,
  mats: PumdikotPbrMaterials,
  cameraOccluders: THREE.Object3D[],
): THREE.Group {
  const stairsAndTerrace = new THREE.Group();
  const dummy = new THREE.Object3D();
  const nicheArchGeo = createCuspedArchSpandrelGeo(1.04, 0.62, 0.78, 0.48, 0.14);

  // -------------------------------------------------------------------------
  // 1. MONUMENTAL TWIN SPLIT STAIRCASES (MARBLE RISERS, GRANITE BULLNOSES,
  //    BRASS INLAYS, SLOPED COPING STRINGERS, ARCHED NICHES & NEWEL PIERS)
  // -------------------------------------------------------------------------
  for (const sx of [-1, 1]) {
    const outerSideX = sx * 16.2 + sx * 1.98;
    const innerSideX = sx * 16.2 - sx * 1.98;

    // 1a. Lower South-facing flight: |lx| in [14.2..18.2], lz in [-1.6 .. -6.8] (12 crisp steps)
    const lowerSteps = 12;
    const stepDepth = Math.abs(c.stairLowerEndZ - c.stairLowerStartZ) / lowerSteps;
    for (let s = 0; s < lowerSteps; s++) {
      const t0 = s / lowerSteps;
      const t1 = (s + 1) / lowerSteps;
      const sy = THREE.MathUtils.lerp(c.plazaY, c.stairMidY, t1);
      const sz = THREE.MathUtils.lerp(c.stairLowerStartZ, c.stairLowerEndZ, (t0 + t1) * 0.5);

      const riserH = sy - c.plazaY;
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(3.74, riserH, stepDepth + 0.03),
        mats.whitePlasterMat,
      );
      step.position.set(sx * 16.2, c.plazaY + riserH * 0.5, sz);
      step.castShadow = true;
      step.receiveShadow = true;
      step.userData.nonCollidable = true;

      // Projecting Dressed Granite Bullnose Tread Slab
      const nosing = new THREE.Mesh(
        new THREE.BoxGeometry(3.78, 0.058, stepDepth + 0.08),
        mats.dressedGraniteMat,
      );
      nosing.position.set(sx * 16.2, sy - 0.024, sz + 0.035);
      nosing.receiveShadow = true;
      nosing.userData.nonCollidable = true;

      // Brushed Brass Anti-Slip Front Tread Nosing Strip
      const brassInlay = new THREE.Mesh(
        new THREE.BoxGeometry(3.64, 0.016, 0.032),
        mats.polishedBrassMat,
      );
      brassInlay.position.set(sx * 16.2, sy + 0.004, sz + stepDepth * 0.5 + 0.025);
      brassInlay.userData.nonCollidable = true;

      // Central Dark Granite & Gold-Piped Temple Carpet Runner Inlay
      const runner = new THREE.Mesh(
        new THREE.BoxGeometry(1.52, 0.014, stepDepth + 0.06),
        mats.blackBasaltMat,
      );
      runner.position.set(sx * 16.2, sy + 0.008, sz + 0.03);
      runner.receiveShadow = true;
      runner.userData.nonCollidable = true;
      for (const rx of [-0.79, 0.79]) {
        const pipe = new THREE.Mesh(
          new THREE.BoxGeometry(0.045, 0.018, stepDepth + 0.06),
          mats.burnishedGoldMat,
        );
        pipe.position.set(sx * 16.2 + rx, sy + 0.009, sz + 0.03);
        pipe.userData.nonCollidable = true;
        stairsAndTerrace.add(pipe);
      }

      // Twin Marble Side Skirting Caps along cheek-wall inner faces
      for (const skX of [outerSideX - sx * 0.21, innerSideX + sx * 0.21]) {
        const skirt = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.1, stepDepth + 0.04),
          mats.whitePlasterMat,
        );
        skirt.position.set(skX, sy + 0.045, sz);
        skirt.userData.nonCollidable = true;
        stairsAndTerrace.add(skirt);
      }

      stairsAndTerrace.add(step, nosing, brassInlay, runner);
    }

    // Smooth Sloped Cheek-Wall Stringers + Granite Base Plinth + Double-Molded Marble Coping (Lower Flight)
    const lowerWallShape = new THREE.Shape();
    lowerWallShape.moveTo(c.stairLowerStartZ + 0.08, c.plazaY);
    lowerWallShape.lineTo(c.stairLowerEndZ, c.plazaY);
    lowerWallShape.lineTo(c.stairLowerEndZ, c.stairMidY + 0.12);
    lowerWallShape.lineTo(c.stairLowerStartZ + 0.08, c.plazaY + 0.42);
    lowerWallShape.closePath();
    const lowerWallGeo = new THREE.ExtrudeGeometry(lowerWallShape, { depth: 0.34, bevelEnabled: false });
    lowerWallGeo.translate(0, 0, -0.17);
    lowerWallGeo.rotateY(-Math.PI * 0.5);
    applyBoxPlanarUvs(lowerWallGeo, 0.35);

    const lowerPlinthShape = new THREE.Shape();
    lowerPlinthShape.moveTo(c.stairLowerStartZ + 0.14, c.plazaY);
    lowerPlinthShape.lineTo(c.stairLowerEndZ, c.plazaY);
    lowerPlinthShape.lineTo(c.stairLowerEndZ, c.plazaY + 0.42);
    lowerPlinthShape.lineTo(c.stairLowerStartZ + 0.14, c.plazaY + 0.3);
    lowerPlinthShape.closePath();
    const lowerPlinthGeo = new THREE.ExtrudeGeometry(lowerPlinthShape, { depth: 0.44, bevelEnabled: false });
    lowerPlinthGeo.translate(0, 0, -0.22);
    lowerPlinthGeo.rotateY(-Math.PI * 0.5);
    applyBoxPlanarUvs(lowerPlinthGeo, 0.35);

    const lowerCopingShape = new THREE.Shape();
    lowerCopingShape.moveTo(c.stairLowerStartZ + 0.1, c.plazaY + 0.34);
    lowerCopingShape.lineTo(c.stairLowerEndZ, c.stairMidY + 0.02);
    lowerCopingShape.lineTo(c.stairLowerEndZ, c.stairMidY + 0.18);
    lowerCopingShape.lineTo(c.stairLowerStartZ + 0.1, c.plazaY + 0.5);
    lowerCopingShape.closePath();
    const lowerCopingGeo = new THREE.ExtrudeGeometry(lowerCopingShape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 1,
    });
    lowerCopingGeo.translate(0, 0, -0.21);
    lowerCopingGeo.rotateY(-Math.PI * 0.5);
    applyBoxPlanarUvs(lowerCopingGeo, 0.35);

    const lowerTrimShape = new THREE.Shape();
    lowerTrimShape.moveTo(c.stairLowerStartZ + 0.12, c.plazaY + 0.24);
    lowerTrimShape.lineTo(c.stairLowerEndZ, c.stairMidY - 0.1);
    lowerTrimShape.lineTo(c.stairLowerEndZ, c.stairMidY - 0.01);
    lowerTrimShape.lineTo(c.stairLowerStartZ + 0.12, c.plazaY + 0.33);
    lowerTrimShape.closePath();
    const lowerTrimGeo = new THREE.ExtrudeGeometry(lowerTrimShape, { depth: 0.39, bevelEnabled: false });
    lowerTrimGeo.translate(0, 0, -0.195);
    lowerTrimGeo.rotateY(-Math.PI * 0.5);
    applyBoxPlanarUvs(lowerTrimGeo, 0.35);

    for (const sideX of [outerSideX, innerSideX]) {
      const cheekWall = new THREE.Mesh(lowerWallGeo, mats.blushRotundaMat);
      cheekWall.position.x = sideX;
      cheekWall.castShadow = true;
      cheekWall.receiveShadow = true;
      cheekWall.userData.nonCollidable = true;

      const cheekPlinth = new THREE.Mesh(lowerPlinthGeo, mats.dressedGraniteMat);
      cheekPlinth.position.x = sideX;
      cheekPlinth.receiveShadow = true;
      cheekPlinth.userData.nonCollidable = true;

      const cheekCoping = new THREE.Mesh(lowerCopingGeo, mats.whitePlasterMat);
      cheekCoping.position.x = sideX;
      cheekCoping.castShadow = true;
      cheekCoping.userData.nonCollidable = true;

      const cheekTrim = new THREE.Mesh(lowerTrimGeo, mats.dressedGraniteMat);
      cheekTrim.position.x = sideX;
      cheekTrim.userData.nonCollidable = true;

      stairsAndTerrace.add(cheekWall, cheekPlinth, cheekCoping, cheekTrim);
    }

    // Matching Carved Arched Heritage Niches & Diyas on BOTH Outer & Inner Lower Cheek-Walls
    for (const [nicheX, rotY] of [
      [sx * 18.35, sx * Math.PI * 0.5],
      [sx * 14.05, -sx * Math.PI * 0.5],
    ] as Array<[number, number]>) {
      addStairWallArchedNiche(stairsAndTerrace, mats, nicheArchGeo, nicheX, c.plazaY + 0.44, -5.45, rotY, 0.94, 0.88);
      addStairWallArchedNiche(stairsAndTerrace, mats, nicheArchGeo, nicheX, c.plazaY + 0.36, -3.72, rotY, 0.52, 0.72);
    }

    // Grand Entry Newel Piers at Foot of Lower Stairs (z = -1.52)
    addSculptedNewelPier(stairsAndTerrace, mats, outerSideX, c.plazaY, c.stairLowerStartZ + 0.08, 0.52, 1.06, false);
    addSculptedNewelPier(stairsAndTerrace, mats, innerSideX, c.plazaY, c.stairLowerStartZ + 0.08, 0.52, 1.06, false);

    // 1b. Monumental Mid-Landing Bastion (|lx| in [14.2..18.2], lz in [-10.8 .. -6.8], y = 2.45)
    const midPlinth = new THREE.Mesh(
      createUvScaledBox(4.32, 0.46, 4.32, 0.35),
      mats.dressedGraniteMat,
    );
    midPlinth.position.set(sx * 16.2, c.plazaY + 0.23, -8.8);
    midPlinth.receiveShadow = true;
    midPlinth.userData.nonCollidable = true;

    const midDado = new THREE.Mesh(
      createUvScaledBox(4.2, 0.12, 4.2, 0.35),
      mats.whitePlasterMat,
    );
    midDado.position.set(sx * 16.2, c.plazaY + 0.52, -8.8);
    midDado.userData.nonCollidable = true;

    const midBodyH = c.stairMidY - c.plazaY - 0.64;
    const midLanding = new THREE.Mesh(
      createUvScaledBox(4.08, midBodyH, 4.08, 0.35),
      mats.blushRotundaMat,
    );
    midLanding.position.set(sx * 16.2, c.plazaY + 0.58 + midBodyH * 0.5, -8.8);
    midLanding.castShadow = true;
    midLanding.receiveShadow = true;
    midLanding.userData.nonCollidable = true;

    const midCornice = new THREE.Mesh(
      createUvScaledBox(4.32, 0.24, 4.32, 0.35),
      mats.whitePlasterMat,
    );
    midCornice.position.set(sx * 16.2, c.stairMidY - 0.12, -8.8);
    midCornice.userData.nonCollidable = true;

    const midTopSlab = new THREE.Mesh(
      createUvScaledBox(4.14, 0.08, 4.14, 0.35),
      mats.terracePavingMat,
    );
    midTopSlab.position.set(sx * 16.2, c.stairMidY - 0.036, -8.8);
    midTopSlab.receiveShadow = true;
    midTopSlab.userData.nonCollidable = true;

    // Carved Granite & Brass Floor Lotus Compass Inlay on Mid-Landing Paving
    const midInlayOuter = new THREE.Mesh(
      new THREE.CylinderGeometry(1.18, 1.18, 0.012, 24),
      mats.dressedGraniteMat,
    );
    midInlayOuter.position.set(sx * 16.2, c.stairMidY + 0.004, -8.8);
    midInlayOuter.receiveShadow = true;
    midInlayOuter.userData.nonCollidable = true;
    const midInlayRing = new THREE.Mesh(
      new THREE.RingGeometry(0.86, 0.94, 24),
      mats.polishedBrassMat,
    );
    midInlayRing.rotation.x = -Math.PI * 0.5;
    midInlayRing.position.set(sx * 16.2, c.stairMidY + 0.012, -8.8);
    midInlayRing.userData.nonCollidable = true;

    stairsAndTerrace.add(midPlinth, midDado, midLanding, midCornice, midTopSlab, midInlayOuter, midInlayRing);

    // Classical Vertical Pilasters Framing Mid-Landing Bays (Outer & North Back Faces)
    for (const pz of [-6.92, -8.8, -10.68]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.14, midBodyH + 0.06, 0.22), mats.whitePlasterMat);
      pil.position.set(sx * 18.24, c.plazaY + 0.58 + midBodyH * 0.5, pz);
      pil.userData.nonCollidable = true;
      stairsAndTerrace.add(pil);
    }
    for (const px of [14.32, 16.2, 18.08]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.22, midBodyH + 0.06, 0.14), mats.whitePlasterMat);
      pil.position.set(sx * px, c.plazaY + 0.58 + midBodyH * 0.5, -10.84);
      pil.userData.nonCollidable = true;
      stairsAndTerrace.add(pil);
    }

    // Arched Heritage Niche Arcade along Mid-Landing Outer Face (2 bays) & North Back Face (2 bays)
    for (const nz of [-7.82, -9.78]) {
      addStairWallArchedNiche(
        stairsAndTerrace,
        mats,
        nicheArchGeo,
        sx * 18.24,
        c.plazaY + 0.56,
        nz,
        sx * Math.PI * 0.5,
        1.14,
        1.02,
      );
    }
    for (const nx of [15.22, 17.18]) {
      addStairWallArchedNiche(
        stairsAndTerrace,
        mats,
        nicheArchGeo,
        sx * nx,
        c.plazaY + 0.56,
        -10.84,
        Math.PI,
        1.14,
        0.98,
      );
    }

    // All 4 Mid-Landing Corner Piers + North Stair Mouth Transition Pier & Outer Back Heritage Lantern Post
    addSculptedNewelPier(stairsAndTerrace, mats, outerSideX, c.stairMidY, c.stairLowerEndZ, 0.48, 1.0, false);
    addSculptedNewelPier(stairsAndTerrace, mats, innerSideX, c.stairMidY, c.stairLowerEndZ, 0.46, 0.98, false);
    addSculptedNewelPier(stairsAndTerrace, mats, outerSideX, c.stairMidY, -10.56, 0.52, 1.04, true);
    addSculptedNewelPier(stairsAndTerrace, mats, sx * c.stairLowerInnerX, c.stairMidY, -10.56, 0.48, 1.0, false);
    addSculptedNewelPier(stairsAndTerrace, mats, sx * c.stairLowerInnerX, c.stairMidY, c.stairUpperMinZ + 0.06, 0.44, 0.98, false);

    // Connected Multi-Rail Stainless Handrails on Lower Flight & Mid-Landing (4 bars + brass collars)
    addMultiRailPolyline(
      stairsAndTerrace,
      [
        new THREE.Vector3(outerSideX, c.plazaY + 0.48, c.stairLowerStartZ + 0.08),
        new THREE.Vector3(outerSideX, c.stairMidY + 0.14, c.stairLowerEndZ),
        new THREE.Vector3(outerSideX, c.stairMidY + 0.04, -10.56),
        new THREE.Vector3(sx * c.stairLowerInnerX, c.stairMidY + 0.04, -10.56),
        new THREE.Vector3(sx * c.stairLowerInnerX, c.stairMidY + 0.14, c.stairUpperMinZ + 0.06),
      ],
      mats.stainlessRailMat,
      [0.96, 0.72, 0.48, 0.24],
      true,
      0.95,
      mats.polishedBrassMat,
    );
    addMultiRailPolyline(
      stairsAndTerrace,
      [
        new THREE.Vector3(innerSideX, c.plazaY + 0.48, c.stairLowerStartZ + 0.08),
        new THREE.Vector3(innerSideX, c.stairMidY + 0.14, c.stairLowerEndZ),
      ],
      mats.stainlessRailMat,
      [0.96, 0.72, 0.48, 0.24],
      true,
      0.95,
      mats.polishedBrassMat,
    );

    // 1c. Upper Inward-Climbing Flight: |lx| 14.2 -> 5.4, lz in [stairUpperMinZ .. stairUpperMaxZ] (18 crisp steps)
    const upperSteps = 18;
    const upperStepW = (c.stairLowerInnerX - c.stairUpperInnerX) / upperSteps;
    const upperCenterZ = (c.stairUpperMinZ + c.stairUpperMaxZ) * 0.5; // -8.15m
    const upperClearZ = c.stairUpperMaxZ - c.stairUpperMinZ; // 2.70m
    const upperNorthWallZ = c.stairUpperMinZ + 0.04; // -9.46m
    for (let s = 0; s < upperSteps; s++) {
      const t = (s + 0.5) / upperSteps;
      const ux = THREE.MathUtils.lerp(c.stairLowerInnerX, c.stairUpperInnerX, t);
      const uy = THREE.MathUtils.lerp(c.stairMidY, c.upperTerraceY, (s + 1) / upperSteps);

      const step = new THREE.Mesh(
        new THREE.BoxGeometry(upperStepW + 0.04, 0.42, upperClearZ - 0.14),
        mats.whitePlasterMat,
      );
      const stepTopOffset = s === upperSteps - 1 ? 0.214 : 0.21;
      step.position.set(sx * ux, uy - stepTopOffset, upperCenterZ);
      step.castShadow = true;
      step.receiveShadow = true;
      step.userData.nonCollidable = true;

      const nosing = new THREE.Mesh(
        new THREE.BoxGeometry(upperStepW + 0.075, 0.056, upperClearZ - 0.1),
        mats.dressedGraniteMat,
      );
      nosing.position.set(sx * ux, uy - 0.024, upperCenterZ);
      nosing.receiveShadow = true;
      nosing.userData.nonCollidable = true;

      const brassInlay = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.016, upperClearZ - 0.24),
        mats.polishedBrassMat,
      );
      brassInlay.position.set(sx * (ux + upperStepW * 0.5 + 0.015), uy + 0.004, upperCenterZ);
      brassInlay.userData.nonCollidable = true;

      const runner = new THREE.Mesh(
        new THREE.BoxGeometry(upperStepW + 0.06, 0.014, 1.18),
        mats.blackBasaltMat,
      );
      runner.position.set(sx * ux, uy + 0.008, upperCenterZ);
      runner.receiveShadow = true;
      runner.userData.nonCollidable = true;
      for (const rz of [upperCenterZ + 0.62, upperCenterZ - 0.62]) {
        const pipe = new THREE.Mesh(
          new THREE.BoxGeometry(upperStepW + 0.06, 0.018, 0.042),
          mats.burnishedGoldMat,
        );
        pipe.position.set(sx * ux, uy + 0.009, rz);
        pipe.userData.nonCollidable = true;
        stairsAndTerrace.add(pipe);
      }

      for (const skZ of [c.stairUpperMaxZ - 0.22, c.stairUpperMinZ + 0.22]) {
        const skirt = new THREE.Mesh(
          new THREE.BoxGeometry(upperStepW + 0.04, 0.1, 0.08),
          mats.whitePlasterMat,
        );
        skirt.position.set(sx * ux, uy + 0.045, skZ);
        skirt.userData.nonCollidable = true;
        stairsAndTerrace.add(skirt);
      }

      // Seal underside cleanly between steps down to spandrel wall / rotunda shell
      const underBaseY = s <= 9 ? c.plazaY : s <= 13 ? uy - 1.25 : c.upperTerraceY - 0.85;
      const underH = Math.max(0.45, uy - 0.34 - underBaseY);
      const underFill = new THREE.Mesh(
        new THREE.BoxGeometry(upperStepW + 0.05, underH, upperClearZ - 0.18),
        mats.blushRotundaMat,
      );
      underFill.position.set(sx * ux, underBaseY + underH * 0.5, upperCenterZ);
      underFill.userData.nonCollidable = true;

      stairsAndTerrace.add(step, nosing, brassInlay, runner, underFill);
    }

    // Smooth Sloped Cheek-Wall Stringers & Coping Beams Flanking Upper Flight
    const upperSouthSpandrelShape = new THREE.Shape();
    upperSouthSpandrelShape.moveTo(sx * c.stairLowerInnerX, c.plazaY);
    upperSouthSpandrelShape.lineTo(sx * c.stairUpperInnerX, c.plazaY);
    upperSouthSpandrelShape.lineTo(sx * c.stairUpperInnerX, c.upperTerraceY + 0.12);
    upperSouthSpandrelShape.lineTo(sx * c.stairLowerInnerX, c.stairMidY + 0.12);
    upperSouthSpandrelShape.closePath();
    const upperSouthSpandrelGeo = new THREE.ExtrudeGeometry(upperSouthSpandrelShape, {
      depth: 0.32,
      bevelEnabled: false,
    });
    upperSouthSpandrelGeo.translate(0, 0, -0.16);
    applyBoxPlanarUvs(upperSouthSpandrelGeo, 0.35);
    const upperSouthWall = new THREE.Mesh(upperSouthSpandrelGeo, mats.blushRotundaMat);
    upperSouthWall.position.z = -6.84;
    upperSouthWall.castShadow = true;
    upperSouthWall.receiveShadow = true;
    upperSouthWall.userData.nonCollidable = true;

    const upperSouthPlinth = new THREE.Mesh(
      createUvScaledBox(c.stairLowerInnerX - c.stairUpperInnerX + 0.16, 0.46, 0.42, 0.35),
      mats.dressedGraniteMat,
    );
    upperSouthPlinth.position.set(sx * ((c.stairLowerInnerX + c.stairUpperInnerX) * 0.5), c.plazaY + 0.23, -6.84);
    upperSouthPlinth.receiveShadow = true;
    upperSouthPlinth.userData.nonCollidable = true;

    const upperSouthDado = new THREE.Mesh(
      createUvScaledBox(c.stairLowerInnerX - c.stairUpperInnerX + 0.08, 0.12, 0.38, 0.35),
      mats.whitePlasterMat,
    );
    upperSouthDado.position.set(sx * ((c.stairLowerInnerX + c.stairUpperInnerX) * 0.5), c.plazaY + 0.52, -6.84);
    upperSouthDado.userData.nonCollidable = true;

    const upperNorthWallShape = new THREE.Shape();
    upperNorthWallShape.moveTo(sx * c.stairLowerInnerX, c.plazaY);
    upperNorthWallShape.lineTo(sx * 9.8, c.plazaY);
    upperNorthWallShape.lineTo(sx * c.stairUpperInnerX, c.upperTerraceY - 0.52);
    upperNorthWallShape.lineTo(sx * c.stairUpperInnerX, c.upperTerraceY + 0.12);
    upperNorthWallShape.lineTo(sx * c.stairLowerInnerX, c.stairMidY + 0.12);
    upperNorthWallShape.closePath();
    const upperNorthWallGeo = new THREE.ExtrudeGeometry(upperNorthWallShape, {
      depth: 0.32,
      bevelEnabled: false,
    });
    upperNorthWallGeo.translate(0, 0, -0.16);
    applyBoxPlanarUvs(upperNorthWallGeo, 0.35);
    const upperNorthWall = new THREE.Mesh(upperNorthWallGeo, mats.blushRotundaMat);
    upperNorthWall.position.z = upperNorthWallZ;
    upperNorthWall.castShadow = true;
    upperNorthWall.receiveShadow = true;
    upperNorthWall.userData.nonCollidable = true;

    const upperNorthPlinth = new THREE.Mesh(
      createUvScaledBox(4.4, 0.46, 0.42, 0.35),
      mats.dressedGraniteMat,
    );
    upperNorthPlinth.position.set(sx * 12.0, c.plazaY + 0.23, upperNorthWallZ);
    upperNorthPlinth.userData.nonCollidable = true;
    const upperNorthDado = new THREE.Mesh(
      createUvScaledBox(4.3, 0.12, 0.38, 0.35),
      mats.whitePlasterMat,
    );
    upperNorthDado.position.set(sx * 12.0, c.plazaY + 0.52, upperNorthWallZ);
    upperNorthDado.userData.nonCollidable = true;

    const upperCopingShape = new THREE.Shape();
    upperCopingShape.moveTo(sx * c.stairLowerInnerX, c.stairMidY + 0.02);
    upperCopingShape.lineTo(sx * c.stairUpperInnerX, c.upperTerraceY - 0.02);
    upperCopingShape.lineTo(sx * c.stairUpperInnerX, c.upperTerraceY + 0.16);
    upperCopingShape.lineTo(sx * c.stairLowerInnerX, c.stairMidY + 0.18);
    upperCopingShape.closePath();
    const upperCopingGeo = new THREE.ExtrudeGeometry(upperCopingShape, {
      depth: 0.4,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 1,
    });
    upperCopingGeo.translate(0, 0, -0.2);
    applyBoxPlanarUvs(upperCopingGeo, 0.35);

    const upperSlopeTrimShape = new THREE.Shape();
    upperSlopeTrimShape.moveTo(sx * c.stairLowerInnerX, c.stairMidY - 0.12);
    upperSlopeTrimShape.lineTo(sx * c.stairUpperInnerX, c.upperTerraceY - 0.16);
    upperSlopeTrimShape.lineTo(sx * c.stairUpperInnerX, c.upperTerraceY - 0.06);
    upperSlopeTrimShape.lineTo(sx * c.stairLowerInnerX, c.stairMidY - 0.02);
    upperSlopeTrimShape.closePath();
    const upperSlopeTrimGeo = new THREE.ExtrudeGeometry(upperSlopeTrimShape, { depth: 0.38, bevelEnabled: false });
    upperSlopeTrimGeo.translate(0, 0, -0.19);
    applyBoxPlanarUvs(upperSlopeTrimGeo, 0.35);

    const upperSouthCoping = new THREE.Mesh(upperCopingGeo, mats.whitePlasterMat);
    upperSouthCoping.position.z = -6.84;
    upperSouthCoping.castShadow = true;
    upperSouthCoping.userData.nonCollidable = true;
    const upperNorthCoping = new THREE.Mesh(upperCopingGeo, mats.whitePlasterMat);
    upperNorthCoping.position.z = upperNorthWallZ;
    upperNorthCoping.castShadow = true;
    upperNorthCoping.userData.nonCollidable = true;

    const upperSouthTrim = new THREE.Mesh(upperSlopeTrimGeo, mats.dressedGraniteMat);
    upperSouthTrim.position.z = -6.84;
    upperSouthTrim.userData.nonCollidable = true;
    const upperNorthTrim = new THREE.Mesh(upperSlopeTrimGeo, mats.dressedGraniteMat);
    upperNorthTrim.position.z = upperNorthWallZ;
    upperNorthTrim.userData.nonCollidable = true;

    stairsAndTerrace.add(
      upperSouthWall,
      upperSouthPlinth,
      upperSouthDado,
      upperNorthWall,
      upperNorthPlinth,
      upperNorthDado,
      upperSouthCoping,
      upperNorthCoping,
      upperSouthTrim,
      upperNorthTrim,
    );

    // Inner Stair-Side Brass Wall Sconces facing stair climbers
    for (const wx of [12.4, 9.8, 7.2]) {
      const stairTopY = THREE.MathUtils.lerp(c.stairMidY, c.upperTerraceY, (14.2 - wx) / 8.8);
      for (const [wz, dirZ] of [
        [c.stairUpperMinZ + 0.22, 1],
        [c.stairUpperMaxZ - 0.22, -1],
      ] as Array<[number, number]>) {
        const backPlate = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.04), mats.burnishedGoldMat);
        backPlate.position.set(sx * wx, stairTopY + 0.92, wz);
        backPlate.userData.nonCollidable = true;
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.14, 8), mats.burnishedGoldMat);
        arm.rotation.x = Math.PI * 0.5;
        arm.position.set(sx * wx, stairTopY + 0.9, wz + dirZ * 0.07);
        arm.userData.nonCollidable = true;
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), mats.warmLampMat);
        bulb.position.set(sx * wx, stairTopY + 0.96, wz + dirZ * 0.14);
        bulb.userData.nonCollidable = true;
        stairsAndTerrace.add(backPlate, arm, bulb);
      }
    }

    // Classical Framing Pilasters & 3 Graduated Ascending Arched Niches on South Spandrel Wall (z = -6.68)
    for (const px of [13.84, 11.48, 9.22, 6.84]) {
      const topY = THREE.MathUtils.lerp(c.stairMidY, c.upperTerraceY, (14.2 - px) / 8.8) - 0.14;
      const pilH = Math.max(0.9, topY - (c.plazaY + 0.58));
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.22, pilH, 0.12), mats.whitePlasterMat);
      pil.position.set(sx * px, c.plazaY + 0.58 + pilH * 0.5, -6.68);
      pil.userData.nonCollidable = true;
      stairsAndTerrace.add(pil);
    }
    const southNicheSpecs: Array<[number, number]> = [
      [12.64, 1.54],
      [10.35, 2.38],
      [8.04, 3.16],
    ];
    for (const [nx, nicheH] of southNicheSpecs) {
      addStairWallArchedNiche(
        stairsAndTerrace,
        mats,
        nicheArchGeo,
        sx * nx,
        c.plazaY + 0.56,
        -6.68,
        0,
        nicheH,
        1.08,
      );
    }
    // Exposed North Spandrel Arched Niche facing North
    addStairWallArchedNiche(
      stairsAndTerrace,
      mats,
      nicheArchGeo,
      sx * 12.6,
      c.plazaY + 0.56,
      c.stairUpperMinZ - 0.12,
      Math.PI,
      1.48,
      1.04,
    );

    // Upper Arrival Sculpted Newel Piers at (sx * 5.4, y = 6.25) keeping North passage wide open
    addSculptedNewelPier(stairsAndTerrace, mats, sx * c.stairUpperInnerX, c.upperTerraceY, -6.8, 0.42, 0.98, false);
    addSculptedNewelPier(stairsAndTerrace, mats, sx * c.stairUpperInnerX, c.upperTerraceY, c.stairUpperMinZ + 0.06, 0.4, 0.98, false);

    // Connected Upper Flight Guardrails anchored flush onto the sloped coping beams
    addMultiRailPolyline(
      stairsAndTerrace,
      [
        new THREE.Vector3(sx * c.stairLowerInnerX, c.stairMidY + 0.14, c.stairUpperMinZ + 0.06),
        new THREE.Vector3(sx * c.stairUpperInnerX, c.upperTerraceY + 0.1, c.stairUpperMinZ + 0.06),
      ],
      mats.stainlessRailMat,
      [0.96, 0.72, 0.48, 0.24],
      true,
      0.95,
      mats.polishedBrassMat,
    );
    addMultiRailPolyline(
      stairsAndTerrace,
      [
        new THREE.Vector3(sx * c.stairLowerInnerX, c.stairMidY + 0.14, -6.82),
        new THREE.Vector3(sx * c.stairUpperInnerX, c.upperTerraceY + 0.1, -6.8),
      ],
      mats.stainlessRailMat,
      [0.96, 0.72, 0.48, 0.24],
      true,
      0.95,
      mats.polishedBrassMat,
    );
  }

  // -------------------------------------------------------------------------
  // 2. UPPER TERRACE PAVING SLABS, SACRED PARIKRAMA MANDALA TRACK & RAILS
  // -------------------------------------------------------------------------
  const dzRim = c.stairUpperMinZ - c.rotundaCenterLocalZ; // +10.5m south of rotunda center
  const rxRim = Math.sqrt(c.upperTerraceOuterR * c.upperTerraceOuterR - dzRim * dzRim); // 10.0m
  const cutAngle = Math.atan2(rxRim, dzRim); // ~0.761 rad
  const deckShape = new THREE.Shape();
  deckShape.moveTo(c.balconyHalfX, -(c.balconyMaxZ - c.rotundaCenterLocalZ));
  deckShape.lineTo(c.balconyHalfX, -dzRim);
  deckShape.lineTo(rxRim, -dzRim);
  deckShape.absarc(0, 0, c.upperTerraceOuterR, -Math.PI * 0.5 + cutAngle, Math.PI * 1.5 - cutAngle, false);
  deckShape.lineTo(-c.balconyHalfX, -dzRim);
  deckShape.lineTo(-c.balconyHalfX, -(c.balconyMaxZ - c.rotundaCenterLocalZ));
  deckShape.closePath();

  const upperDeckGeo = new THREE.ExtrudeGeometry(deckShape, {
    depth: 0.42,
    bevelEnabled: false,
    curveSegments: 56,
  });
  upperDeckGeo.rotateX(-Math.PI * 0.5);
  applyBoxPlanarUvs(upperDeckGeo, 0.35);

  const upperDeck = new THREE.Mesh(upperDeckGeo, mats.terracePavingMat);
  upperDeck.position.set(0, c.upperTerraceY - 0.42, c.rotundaCenterLocalZ);
  upperDeck.castShadow = true;
  upperDeck.receiveShadow = true;
  upperDeck.userData.nonCollidable = true;
  cameraOccluders.push(upperDeck);

  // Concentric Upper Parikrama Sacred Walkway Track, Brass Track Bands & Radial Mandala Rays
  const parikramaThetaStart = -Math.PI * 0.5 + cutAngle + 0.02;
  const parikramaThetaLen = Math.PI * 2 - cutAngle * 2 - 0.04;
  for (const [rIn, rOut, yOff, ringMat] of [
    [10.42, 10.82, 0.008, mats.dressedGraniteMat],
    [10.82, 10.89, 0.011, mats.burnishedGoldMat],
    [11.35, 11.42, 0.011, mats.burnishedGoldMat],
    [11.42, 12.56, 0.009, mats.dachiAppaBrickMat],
    [12.56, 12.63, 0.011, mats.burnishedGoldMat],
  ] as Array<[number, number, number, THREE.Material]>) {
    const rMesh = new THREE.Mesh(
      new THREE.RingGeometry(rIn, rOut, 56, 1, parikramaThetaStart, parikramaThetaLen),
      ringMat,
    );
    rMesh.rotation.x = -Math.PI * 0.5;
    rMesh.position.set(0, c.upperTerraceY + yOff, c.rotundaCenterLocalZ);
    rMesh.receiveShadow = true;
    rMesh.userData.nonCollidable = true;
    stairsAndTerrace.add(rMesh);
  }

  // 20 Radial Brass Mandala Inlay Strips across the Circular Parikrama Track
  const rayCount = 20;
  for (let i = 0; i < rayCount; i++) {
    const ang = cutAngle + 0.14 + (i / (rayCount - 1)) * (Math.PI * 2 - cutAngle * 2 - 0.28);
    const ray = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.012, 1.24), mats.polishedBrassMat);
    ray.position.set(
      Math.sin(ang) * 11.99,
      c.upperTerraceY + 0.011,
      c.rotundaCenterLocalZ + Math.cos(ang) * 11.99,
    );
    ray.rotation.y = ang;
    ray.userData.nonCollidable = true;
    stairsAndTerrace.add(ray);
  }

  // Continuous Carved White-Marble & Granite Lingam Shelf Curb supporting all 108 Lingams
  const shelfShape = new THREE.Shape();
  const sTheta0 = -Math.PI * 0.5 + cutAngle + 0.01;
  const sTheta1 = Math.PI * 1.5 - cutAngle - 0.01;
  shelfShape.absarc(0, 0, 14.3, sTheta0, sTheta1, false);
  shelfShape.absarc(0, 0, 13.42, sTheta1, sTheta0, true);
  shelfShape.closePath();
  const shelfGeo = new THREE.ExtrudeGeometry(shelfShape, { depth: 0.055, bevelEnabled: false, curveSegments: 52 });
  shelfGeo.rotateX(-Math.PI * 0.5);
  applyBoxPlanarUvs(shelfGeo, 0.35);
  const outerLingamShelf = new THREE.Mesh(shelfGeo, mats.dressedGraniteMat);
  outerLingamShelf.position.set(0, c.upperTerraceY, c.rotundaCenterLocalZ);
  outerLingamShelf.receiveShadow = true;
  outerLingamShelf.userData.nonCollidable = true;

  const shelfTrim = new THREE.Mesh(
    new THREE.RingGeometry(13.38, 13.45, 56, 1, sTheta0, sTheta1 - sTheta0),
    mats.burnishedGoldMat,
  );
  shelfTrim.rotation.x = -Math.PI * 0.5;
  shelfTrim.position.set(0, c.upperTerraceY + 0.012, c.rotundaCenterLocalZ);
  shelfTrim.userData.nonCollidable = true;

  const frontLingamShelf = new THREE.Mesh(new THREE.BoxGeometry(7.9, 0.055, 0.68), mats.dressedGraniteMat);
  frontLingamShelf.position.set(0, c.upperTerraceY + 0.027, -7.14);
  frontLingamShelf.receiveShadow = true;
  frontLingamShelf.userData.nonCollidable = true;
  const frontShelfTrim = new THREE.Mesh(new THREE.BoxGeometry(7.94, 0.018, 0.06), mats.burnishedGoldMat);
  frontShelfTrim.position.set(0, c.upperTerraceY + 0.052, -7.47);
  frontShelfTrim.userData.nonCollidable = true;

  // Front Viewing Balcony Sacred Padma Mandala Medallion + Twin Ornamental Corner Kalash Urns
  for (const [mRIn, mROut, mY, mMat] of [
    [0.0, 1.15, 0.008, mats.dressedGraniteMat],
    [1.08, 1.18, 0.012, mats.burnishedGoldMat],
    [0.52, 0.88, 0.012, mats.dachiAppaBrickMat],
    [0.44, 0.52, 0.014, mats.polishedBrassMat],
  ] as Array<[number, number, number, THREE.Material]>) {
    const disc = new THREE.Mesh(new THREE.RingGeometry(mRIn, mROut, 32), mMat);
    disc.rotation.x = -Math.PI * 0.5;
    disc.position.set(0, c.upperTerraceY + mY, -8.55);
    disc.userData.nonCollidable = true;
    stairsAndTerrace.add(disc);
  }
  for (const bx of [-4.72, 4.72]) {
    const cornerBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.24, 12), mats.dressedGraniteMat);
    cornerBase.position.set(bx, c.upperTerraceY + 0.12, -7.28);
    cornerBase.userData.nonCollidable = true;
    const cornerUrn = createTurnedKalashUrn(mats.burnishedGoldMat, 0.62);
    cornerUrn.position.set(bx, c.upperTerraceY + 0.24, -7.28);
    cornerUrn.userData.nonCollidable = true;
    stairsAndTerrace.add(cornerBase, cornerUrn);
  }

  stairsAndTerrace.add(outerLingamShelf, shelfTrim, frontLingamShelf, frontShelfTrim);

  // Outer Stone Curb Toe-Kick + White Carved Cornice Fascia around North/Outer Terrace Arc ONLY
  const curbArcLen = Math.PI * 2 - cutAngle * 2;
  const curbGeo = new THREE.TorusGeometry(c.upperTerraceOuterR - 0.14, 0.1, 8, 52, curbArcLen);
  curbGeo.rotateX(-Math.PI * 0.5);
  const outerCurbRing = new THREE.Mesh(curbGeo, mats.whitePlasterMat);
  outerCurbRing.rotation.y = cutAngle - Math.PI * 0.5;
  outerCurbRing.position.set(0, c.upperTerraceY + 0.06, c.rotundaCenterLocalZ);
  outerCurbRing.userData.nonCollidable = true;

  const fasciaGeo = new THREE.CylinderGeometry(
    c.upperTerraceOuterR + 0.08,
    c.upperTerraceOuterR + 0.02,
    0.34,
    52,
    1,
    true,
    cutAngle,
    curbArcLen,
  );
  const outerFascia = new THREE.Mesh(fasciaGeo, mats.whitePlasterMat);
  outerFascia.position.set(0, c.upperTerraceY - 0.22, c.rotundaCenterLocalZ);
  outerFascia.userData.nonCollidable = true;

  // Front Balcony Carved White Cornice Beam & Stairwell North Rim Fascia (tucked behind portico roof)
  const frontBalconyFascia = new THREE.Mesh(
    new THREE.BoxGeometry(c.balconyHalfX * 2 + 0.22, 0.42, 0.22),
    mats.whitePlasterMat,
  );
  frontBalconyFascia.position.set(0, c.upperTerraceY - 0.2, c.balconyMaxZ - 0.06);
  frontBalconyFascia.userData.nonCollidable = true;
  stairsAndTerrace.add(frontBalconyFascia);

  const balconyCorbelGeo = createCurvedBracketGeometry(0.18, 0.44, 0.36);
  for (const sx of [-1, 1]) {
    const wellNorthFascia = new THREE.Mesh(
      new THREE.BoxGeometry(rxRim - c.balconyHalfX + 0.1, 0.44, 0.24),
      mats.whitePlasterMat,
    );
    wellNorthFascia.position.set(sx * ((rxRim + c.balconyHalfX) * 0.5), c.upperTerraceY - 0.2, c.stairUpperMinZ - 0.04);
    wellNorthFascia.userData.nonCollidable = true;

    const bCorbel = new THREE.Mesh(balconyCorbelGeo, mats.whitePlasterMat);
    bCorbel.rotation.y = 0;
    bCorbel.position.set(sx * 5.26, c.upperTerraceY - 0.56, c.balconyMaxZ - 0.06);
    bCorbel.userData.nonCollidable = true;

    stairsAndTerrace.add(wellNorthFascia, bCorbel);
  }

  stairsAndTerrace.add(upperDeck, outerCurbRing, outerFascia);

  // Continuous Multi-Rail Stainless Guardrail around Upper Terrace Arc + Carved Stone Lamp Piers
  const terraceArcPts: THREE.Vector3[] = [];
  const a0 = cutAngle + 0.015;
  const a1 = Math.PI * 2 - a0;
  const railSegs = 44;
  for (let i = 0; i <= railSegs; i++) {
    const ang = a0 + (i / railSegs) * (a1 - a0);
    terraceArcPts.push(
      new THREE.Vector3(
        Math.sin(ang) * 14.32,
        c.upperTerraceY + 0.04,
        c.rotundaCenterLocalZ + Math.cos(ang) * 14.32,
      ),
    );
  }
  addMultiRailPolyline(
    stairsAndTerrace,
    terraceArcPts,
    mats.stainlessRailMat,
    [0.96, 0.72, 0.48, 0.24],
    true,
    1.35,
    mats.polishedBrassMat,
  );

  // Sculpted Stone Baluster Piers with Alternating Golden Kalash & Glowing Heritage Lanterns along Outer Arc
  const arcPierCount = 9;
  for (let p = 0; p < arcPierCount; p++) {
    const ang = a0 + 0.18 + (p / (arcPierCount - 1)) * (a1 - a0 - 0.36);
    addSculptedNewelPier(
      stairsAndTerrace,
      mats,
      Math.sin(ang) * 14.32,
      c.upperTerraceY,
      c.rotundaCenterLocalZ + Math.cos(ang) * 14.32,
      0.42,
      1.02,
      p % 2 === 1,
    );
  }

  // Guardrails along North rim of both Stairwell cutouts connecting terraceArcPts to upper stair arrival
  for (const sx of [-1, 1]) {
    addMultiRailPolyline(
      stairsAndTerrace,
      [
        new THREE.Vector3(sx * Math.sin(a0) * 14.32, c.upperTerraceY + 0.04, c.rotundaCenterLocalZ + Math.cos(a0) * 14.32),
        new THREE.Vector3(sx * c.balconyHalfX, c.upperTerraceY + 0.1, c.stairUpperMinZ + 0.06),
      ],
      mats.stainlessRailMat,
      [0.96, 0.72, 0.48, 0.24],
      true,
      1.25,
      mats.polishedBrassMat,
    );
  }

  // Complete South Viewing Balcony Multi-Rail Guardrail connecting both arrival piers flush at z = -6.8
  addMultiRailPolyline(
    stairsAndTerrace,
    [
      new THREE.Vector3(-c.balconyHalfX, c.upperTerraceY + 0.08, -6.8),
      new THREE.Vector3(c.balconyHalfX, c.upperTerraceY + 0.08, -6.8),
    ],
    mats.stainlessRailMat,
    [0.96, 0.72, 0.48, 0.24],
    true,
    1.25,
    mats.polishedBrassMat,
  );

  // -------------------------------------------------------------------------
  // 3. 108 MINIATURE BLACK-STONE SHIVA LINGAMS (SEATED ON STEPPED GRANITE SHELF)
  // -------------------------------------------------------------------------
  const lingamPlacements = getPumdikot108LingamPlacements();
  const pedPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.26, 0.08),
    new THREE.Vector2(0.2, 0.18),
    new THREE.Vector2(0.22, 0.32),
    new THREE.Vector2(0.27, 0.38),
    new THREE.Vector2(0.0, 0.38),
  ];
  const miniPedGeo = new THREE.LatheGeometry(pedPts, 14);
  weldLatheSeamNormals(miniPedGeo, 14);

  const yoniShape = new THREE.Shape();
  yoniShape.absarc(0, 0, 0.21, 0.35, Math.PI * 2 - 0.35, false);
  yoniShape.lineTo(0.32, -0.05);
  yoniShape.lineTo(0.32, 0.05);
  yoniShape.closePath();
  const miniYoniGeo = new THREE.ExtrudeGeometry(yoniShape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.018,
    bevelSegments: 1,
    curveSegments: 8,
  });
  miniYoniGeo.rotateX(-Math.PI * 0.5);
  miniYoniGeo.rotateY(Math.PI * 0.5);

  const lingamPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.085, 0.0),
    new THREE.Vector2(0.088, 0.18),
    new THREE.Vector2(0.072, 0.25),
    new THREE.Vector2(0.0, 0.28),
  ];
  const miniLingamGeo = new THREE.LatheGeometry(lingamPts, 14);
  weldLatheSeamNormals(miniLingamGeo, 14);

  const diyoPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.055, 0.0),
    new THREE.Vector2(0.095, 0.055),
    new THREE.Vector2(0.075, 0.065),
    new THREE.Vector2(0.0, 0.025),
  ];
  const miniDiyoGeo = new THREE.LatheGeometry(diyoPts, 10);

  const miniPedInst = new THREE.InstancedMesh(miniPedGeo, mats.whitePlasterMat, lingamPlacements.length);
  const miniYoniInst = new THREE.InstancedMesh(miniYoniGeo, mats.blackBasaltMat, lingamPlacements.length);
  const miniLingamInst = new THREE.InstancedMesh(miniLingamGeo, mats.blackBasaltMat, lingamPlacements.length);
  const miniDiyoInst = new THREE.InstancedMesh(miniDiyoGeo, mats.polishedBrassMat, lingamPlacements.length);
  const miniFlameInst = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.032, 0.095, 8),
    mats.warmLampMat,
    lingamPlacements.length,
  );
  miniPedInst.userData.nonCollidable = true;
  miniYoniInst.userData.nonCollidable = true;
  miniLingamInst.userData.nonCollidable = true;
  miniDiyoInst.userData.nonCollidable = true;
  miniFlameInst.userData.nonCollidable = true;

  const shelfBaseY = c.upperTerraceY + 0.055;
  lingamPlacements.forEach((lp, idx) => {
    dummy.rotation.set(0, lp.angle, 0);
    dummy.scale.set(1, 1, 1);
    dummy.position.set(lp.localX, shelfBaseY, lp.localZ);
    dummy.updateMatrix();
    miniPedInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lp.localX, shelfBaseY + 0.38, lp.localZ);
    dummy.updateMatrix();
    miniYoniInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lp.localX, shelfBaseY + 0.46, lp.localZ);
    dummy.updateMatrix();
    miniLingamInst.setMatrixAt(idx, dummy.matrix);

    const inwardX = lp.localX - Math.sin(lp.angle) * 0.36;
    const inwardZ = lp.localZ - Math.cos(lp.angle) * 0.36;
    dummy.position.set(inwardX, c.upperTerraceY, inwardZ);
    dummy.updateMatrix();
    miniDiyoInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(inwardX, c.upperTerraceY + 0.085, inwardZ);
    dummy.updateMatrix();
    miniFlameInst.setMatrixAt(idx, dummy.matrix);
  });
  miniPedInst.computeBoundingSphere();
  miniYoniInst.computeBoundingSphere();
  miniLingamInst.computeBoundingSphere();
  miniDiyoInst.computeBoundingSphere();
  miniFlameInst.computeBoundingSphere();

  stairsAndTerrace.add(
    miniPedInst,
    miniYoniInst,
    miniLingamInst,
    miniDiyoInst,
    miniFlameInst,
  );
  stairsAndTerrace.traverse((o) => {
    o.userData.nonCollidable = true;
  });
  return stairsAndTerrace;
}

export function buildPumdikotMainDomeAndGanesh(
  c: typeof PUMDIKOT_COMPLEX,
  mats: PumdikotPbrMaterials,
  cameraOccluders: THREE.Object3D[],
): THREE.Group {
  const domeGroup = new THREE.Group();
  domeGroup.position.set(0, c.upperTerraceY, c.rotundaCenterLocalZ);

  // -------------------------------------------------------------------------
  // 1. ZERO-OVERLAP ARCHITECTURAL DRUM WITH 24 CARVED SHRINE BAYS & DIYAS
  // -------------------------------------------------------------------------
  const drumPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(c.domeRadius + 0.42, 0.0),
    new THREE.Vector2(c.domeRadius + 0.38, 0.28),
    new THREE.Vector2(c.domeRadius + 0.2, 0.38),
    new THREE.Vector2(c.domeRadius + 0.02, 0.4),
    new THREE.Vector2(c.domeRadius + 0.02, 1.42),
    new THREE.Vector2(c.domeRadius + 0.34, 1.46),
    new THREE.Vector2(c.domeRadius + 0.4, 1.66),
    new THREE.Vector2(0.0, 1.66),
  ];
  const drumGeo = new THREE.LatheGeometry(drumPts, 56);
  weldLatheSeamNormals(drumGeo, 56);
  const domeDrum = new THREE.Mesh(drumGeo, mats.whitePlasterMat);
  domeDrum.castShadow = true;
  domeDrum.receiveShadow = true;
  domeDrum.userData.nonCollidable = true;
  domeGroup.add(domeDrum);

  const drumGraniteBase = new THREE.Mesh(
    new THREE.CylinderGeometry(c.domeRadius + 0.44, c.domeRadius + 0.46, 0.28, 56, 1, true),
    mats.dressedGraniteMat,
  );
  drumGraniteBase.position.y = 0.14;
  drumGraniteBase.userData.nonCollidable = true;
  const drumLowerGoldFillet = new THREE.Mesh(
    new THREE.TorusGeometry(c.domeRadius + 0.22, 0.036, 8, 56),
    mats.burnishedGoldMat,
  );
  drumLowerGoldFillet.rotation.x = Math.PI * 0.5;
  drumLowerGoldFillet.position.y = 0.38;
  drumLowerGoldFillet.userData.nonCollidable = true;
  const drumGoldBelt = new THREE.Mesh(
    new THREE.TorusGeometry(c.domeRadius + 0.39, 0.056, 8, 56),
    mats.burnishedGoldMat,
  );
  drumGoldBelt.rotation.x = Math.PI * 0.5;
  drumGoldBelt.position.y = 1.54;
  drumGoldBelt.userData.nonCollidable = true;
  domeGroup.add(drumGraniteBase, drumLowerGoldFillet, drumGoldBelt);

  // 24 Strictly Bounded Carved Shrine Bays, Fluted Pilasters, Cusped Arches & Crown Kalash Finials
  const drumBayCount = 24;
  const drumArchGeo = createCuspedArchSpandrelGeo(1.32, 0.34, 1.04, 0.26, 0.08);
  for (let i = 0; i < drumBayCount; i++) {
    const a = (i / drumBayCount) * Math.PI * 2;
    const pilGroup = new THREE.Group();
    pilGroup.position.set(Math.sin(a) * (c.domeRadius + 0.14), 0.38, Math.cos(a) * (c.domeRadius + 0.14));
    pilGroup.rotation.y = a;

    const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.24), mats.dressedGraniteMat);
    pBase.position.y = 0.06;
    const pShaft = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.88, 0.18), mats.whitePlasterMat);
    pShaft.position.y = 0.54;
    const pFlute = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.72, 0.2), mats.blushRotundaMat);
    pFlute.position.y = 0.54;
    const pNeck = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.2), mats.burnishedGoldMat);
    pNeck.position.y = 0.96;
    const pCap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.24), mats.whitePlasterMat);
    pCap.position.y = 1.02;
    const pFinial = createTurnedKalashUrn(mats.burnishedGoldMat, 0.22);
    pFinial.position.set(0, 1.28, 0.12);
    pilGroup.add(pBase, pShaft, pFlute, pNeck, pCap, pFinial);
    domeGroup.add(pilGroup);

    const midA = a + Math.PI / drumBayCount;
    const bay = new THREE.Group();
    bay.position.set(Math.sin(midA) * (c.domeRadius + 0.08), 0.38, Math.cos(midA) * (c.domeRadius + 0.08));
    bay.rotation.y = midA;

    const frameBacking = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.92, 0.04), mats.blushRotundaMat);
    frameBacking.position.set(0, 0.5, 0.01);
    const nicheBack = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.8, 0.05), mats.nicheBackstoneMat);
    nicheBack.position.set(0, 0.48, 0.03);
    for (const sx of [-0.62, 0.62]) {
      const jamb = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.055, 0.84, 8), mats.whitePlasterMat);
      jamb.position.set(sx, 0.46, 0.07);
      bay.add(jamb);
    }
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 0.18), mats.whitePlasterMat);
    sill.position.set(0, 0.06, 0.08);
    const arch = new THREE.Mesh(drumArchGeo, mats.whitePlasterMat);
    arch.position.set(0, 0.64, 0.07);
    const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 12), mats.burnishedGoldMat);
    boss.rotation.x = Math.PI * 0.5;
    boss.position.set(0, 0.44, 0.07);
    const diya = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.045, 0.05, 8), mats.polishedBrassMat);
    diya.position.set(0, 0.125, 0.12);
    const dFlame = new THREE.Mesh(new THREE.SphereGeometry(0.034, 6, 6), mats.warmLampMat);
    dFlame.position.set(0, 0.17, 0.12);

    bay.add(frameBacking, nicheBack, sill, arch, boss, diya, dFlame);
    domeGroup.add(bay);
  }

  // -------------------------------------------------------------------------
  // 2. WATERTIGHT RIBBED DOME, 3 ASTRAGAL BELTS & HARMIKA LOTUS CROWN
  // -------------------------------------------------------------------------
  const domeHemisphere = new THREE.Mesh(
    new THREE.SphereGeometry(c.domeRadius, 64, 32, 0, Math.PI * 2, 0, Math.PI * 0.515),
    mats.ribbedDomeMat,
  );
  domeHemisphere.position.y = 1.25;
  domeHemisphere.scale.set(1.0, 0.82, 1.0);
  domeHemisphere.castShadow = true;
  domeHemisphere.receiveShadow = true;
  cameraOccluders.push(domeHemisphere);
  domeGroup.add(domeHemisphere);

  // 3 Concentric Marble & Gold Molding Belts with Golden Lotus Bosses wrapping the Dome
  for (const beltPhi of [1.3, 1.08, 0.86]) {
    const beltR = c.domeRadius * Math.sin(beltPhi) + 0.025;
    const beltY = 1.25 + c.domeRadius * 0.82 * Math.cos(beltPhi);
    const belt = new THREE.Mesh(new THREE.TorusGeometry(beltR, 0.105, 10, 60), mats.whitePlasterMat);
    belt.rotation.x = Math.PI * 0.5;
    belt.position.y = beltY;
    const goldFillet = new THREE.Mesh(new THREE.TorusGeometry(beltR + 0.075, 0.036, 8, 60), mats.burnishedGoldMat);
    goldFillet.rotation.x = Math.PI * 0.5;
    goldFillet.position.y = beltY + 0.045;
    domeGroup.add(belt, goldFillet);

    const studCount = 48;
    for (let s = 0; s < studCount; s++) {
      const sa = (s / studCount) * Math.PI * 2;
      const stud = new THREE.Mesh(new THREE.SphereGeometry(0.048, 6, 6), mats.goldMat);
      stud.position.set(Math.sin(sa) * (beltR + 0.095), beltY + 0.01, Math.cos(sa) * (beltR + 0.095));
      domeGroup.add(stud);
    }
  }

  // 24 Raised Double-Profiled Marble & Gold Meridian Ribs ascending from Drum into Harmika Crown Skirt
  const ribCount = 24;
  for (let i = 0; i < ribCount; i++) {
    const a = (i / ribCount) * Math.PI * 2;
    const ribPts: THREE.Vector3[] = [];
    const spinePts: THREE.Vector3[] = [];
    for (let s = 0; s <= 14; s++) {
      const phi = THREE.MathUtils.lerp(Math.PI * 0.495, 0.72, s / 14);
      const r = c.domeRadius * Math.sin(phi) + 0.045;
      const y = 1.25 + c.domeRadius * 0.82 * Math.cos(phi);
      ribPts.push(new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r));
      spinePts.push(new THREE.Vector3(Math.sin(a) * (r + 0.055), y, Math.cos(a) * (r + 0.055)));
    }
    const rib = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribPts), 16, 0.085, 6, false),
      mats.whitePlasterMat,
    );
    rib.castShadow = true;
    const goldSpine = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spinePts), 16, 0.026, 6, false),
      mats.burnishedGoldMat,
    );
    domeGroup.add(rib, goldSpine);
  }

  // Monumental Upper Harmika Crown Drum & Collar Skirt Seated Watertight onto the Dome Peak
  const crownBaseY = 7.22;
  const crownTopY = c.domeCrownY - c.upperTerraceY; // 9.35m
  const harmikaPts = [
    new THREE.Vector2(0.0, crownBaseY - 0.34),
    new THREE.Vector2(6.95, crownBaseY - 0.34),
    new THREE.Vector2(7.24, crownBaseY + 0.04),
    new THREE.Vector2(6.92, crownBaseY + 0.24),
    new THREE.Vector2(6.58, crownBaseY + 0.38),
    new THREE.Vector2(6.32, crownBaseY + 0.48),
    new THREE.Vector2(6.32, crownTopY - 0.48),
    new THREE.Vector2(6.58, crownTopY - 0.32),
    new THREE.Vector2(6.62, crownTopY - 0.1),
    new THREE.Vector2(6.14, crownTopY + 0.04),
    new THREE.Vector2(0.0, crownTopY + 0.04),
  ];
  const harmikaGeo = new THREE.LatheGeometry(harmikaPts, 56);
  weldLatheSeamNormals(harmikaGeo, 56);
  const harmikaDrum = new THREE.Mesh(harmikaGeo, mats.whitePlasterMat);
  harmikaDrum.castShadow = true;
  harmikaDrum.receiveShadow = true;
  domeGroup.add(harmikaDrum);

  for (const [ry, rr, rTube, rMat] of [
    [crownBaseY + 0.06, 7.25, 0.075, mats.burnishedGoldMat],
    [crownBaseY + 0.38, 6.62, 0.055, mats.goldMat],
    [crownTopY - 0.42, 6.56, 0.055, mats.goldMat],
    [crownTopY - 0.12, 6.64, 0.078, mats.burnishedGoldMat],
  ] as Array<[number, number, number, THREE.Material]>) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, rTube, 10, 56), rMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = ry;
    domeGroup.add(ring);
  }

  // 24 Engaged Harmika Pilasters, Correctly Oriented Shrine Bays, Lamps & Lotus Guard-Finials
  const crownSegs = 24;
  const harmikaArchGeo = createCuspedArchSpandrelGeo(1.06, 0.28, 0.82, 0.22, 0.06);
  for (let i = 0; i < crownSegs; i++) {
    const a = (i / crownSegs) * Math.PI * 2;
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.12, 0.22), mats.whitePlasterMat);
    pil.position.set(Math.sin(a) * 6.38, crownBaseY + 1.06, Math.cos(a) * 6.38);
    pil.rotation.y = a;

    const kalashBoss = createTurnedKalashUrn(mats.burnishedGoldMat, 0.28);
    kalashBoss.position.set(Math.sin(a) * 6.48, crownTopY - 0.1, Math.cos(a) * 6.48);

    const midA = a + Math.PI / crownSegs;
    const hBay = new THREE.Group();
    hBay.position.set(Math.sin(midA) * 6.35, crownBaseY + 0.52, Math.cos(midA) * 6.35);
    hBay.rotation.y = midA;

    const relief = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.88, 0.05), mats.blushRotundaMat);
    relief.position.set(0, 0.54, 0.0);
    const darkNiche = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.72, 0.05), mats.nicheBackstoneMat);
    darkNiche.position.set(0, 0.52, 0.02);
    const hArch = new THREE.Mesh(harmikaArchGeo, mats.whitePlasterMat);
    hArch.position.set(0, 0.66, 0.05);
    const lotusChakra = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 12), mats.goldMat);
    lotusChakra.rotation.x = Math.PI * 0.5;
    lotusChakra.position.set(0, 0.48, 0.06);
    const crownBulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), mats.warmLampMat);
    crownBulb.position.set(0, 0.18, 0.1);

    hBay.add(relief, darkNiche, hArch, lotusChakra, crownBulb);
    domeGroup.add(pil, kalashBoss, hBay);
  }

  // -------------------------------------------------------------------------
  // 3. 10 FLUSH-SEATED ARCHITECTURAL GAVAKSHA DORMER SKYLIGHTS (MARBLE & GOLD)
  // -------------------------------------------------------------------------
  const dormerHoodShape = new THREE.Shape();
  dormerHoodShape.moveTo(-0.96, 0);
  dormerHoodShape.lineTo(0.96, 0);
  dormerHoodShape.lineTo(0, 0.68);
  dormerHoodShape.closePath();
  const dormerHoodGeo = new THREE.ExtrudeGeometry(dormerHoodShape, { depth: 2.35, bevelEnabled: false });
  dormerHoodGeo.translate(0, 0, -2.12);

  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.15;
    const skGroup = new THREE.Group();
    const skR = c.domeRadius * 0.805;
    skGroup.position.set(Math.sin(a) * skR, 6.24, Math.cos(a) * skR);
    skGroup.rotation.y = a;

    const housing = new THREE.Mesh(new THREE.BoxGeometry(1.62, 1.24, 2.2), mats.whitePlasterMat);
    housing.position.set(0, -0.02, -0.94);
    housing.castShadow = true;

    const gableHood = new THREE.Mesh(dormerHoodGeo, mats.whitePlasterMat);
    gableHood.position.set(0, 0.58, 0.08);

    const frameRim = new THREE.Mesh(new THREE.BoxGeometry(1.72, 1.28, 0.14), mats.whitePlasterMat);
    frameRim.position.set(0, 0, 0.18);

    const goldArchTrim = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.08, 0.18), mats.burnishedGoldMat);
    goldArchTrim.position.set(0, 0.62, 0.2);

    for (const px of [-0.74, 0.74]) {
      const sPil = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.14, 0.18), mats.whitePlasterMat);
      sPil.position.set(px, -0.02, 0.2);
      skGroup.add(sPil);
    }

    const sillLedge = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.16, 0.38), mats.dressedGraniteMat);
    sillLedge.position.set(0, -0.64, 0.19);

    const skPane = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 0.96), mats.stainedWindowMat);
    skPane.position.set(0, 0, 0.26);

    for (const mx of [-0.32, 0, 0.32]) {
      const mBar = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.96, 0.05), mats.burnishedGoldMat);
      mBar.position.set(mx, 0, 0.28);
      skGroup.add(mBar);
    }
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.045, 0.05), mats.burnishedGoldMat);
    hBar.position.set(0, 0, 0.28);

    const finial = createTurnedKalashUrn(mats.burnishedGoldMat, 0.34);
    finial.position.set(0, 1.24, 0.14);

    skGroup.add(housing, gableHood, frameRim, goldArchTrim, sillLedge, skPane, hBar, finial);
    domeGroup.add(skGroup);
  }

  domeGroup.traverse((o) => {
    o.userData.nonCollidable = true;
  });

  return domeGroup;
}
