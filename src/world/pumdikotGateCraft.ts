import * as THREE from 'three';
import { createRealisticDiyoFireRig, weldLatheSeamNormals } from './janakiMandirCraft';
import { buildDetailedPeaceLantern } from './lumbiniGardenCraft';
import { getFloralBlossomGeos } from './pashupatinathBagmatiBridgeCraft';
import {
  createCornerKinkiniBellGeo,
  createPicketBronzeCollarGeo,
  createPillarKalashGajurGeo,
  createSpearheadFinialGeo,
  createSquareConcavePagodaCapGeo,
  createUvScaledBox,
} from './pashupatinathFenceCraft';
import { createNewariFlameGeo, createSculptedLotusPetalGeo } from './pashupatinathWestGate';
import { PumdikotPbrMaterials } from './pumdikotTextures';

/**
 * Watertight 4-sided concave-flared rectangular Newari Jhingati pagoda roof
 * with upturned Kuna corner eaves, standing metal ribs, solid outer fascia thickness,
 * and a contoured underside soffit so no view from below ever sees through the roof.
 */
export function createRectangularConcavePagodaRoofGeo(
  outerHalfX: number,
  outerHalfZ: number,
  innerHalfX: number,
  innerHalfZ: number,
  height: number,
  cornerLift = 0.14,
  ribCountX = 16,
  ribCountZ = 6,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const ringSegs = 8;
  const eaveThickness = Math.max(0.036, Math.min(0.095, Math.min(outerHalfX, outerHalfZ) * 0.08));
  const innerBotX = Math.min(outerHalfX * 0.82, Math.max(innerHalfX * 1.08, outerHalfX * 0.65));
  const innerBotZ = Math.min(outerHalfZ * 0.68, Math.max(innerHalfZ * 1.15, outerHalfZ * 0.45));

  const evalTopY = (sNorm: number, v: number): number => {
    const bell = eaveThickness + (height - eaveThickness) * (1 - Math.pow(v, 0.74));
    const lift = Math.pow(Math.abs(sNorm), 2.1) * Math.pow(v, 1.75) * cornerLift;
    return bell + lift;
  };
  const evalRib = (tNorm: number, v: number, ribs: number): number =>
    Math.abs(Math.sin(tNorm * Math.PI * ribs)) * 0.011 * v;

  const sidePoint = (side: number, s: number, hx: number, hz: number): [number, number] => {
    if (side === 0) return [s * hx, hz];
    if (side === 1) return [-s * hx, -hz];
    if (side === 2) return [hx, -s * hz];
    return [-hx, s * hz];
  };

  for (let side = 0; side < 4; side++) {
    const isLongSide = side === 0 || side === 1;
    const uSegs = isLongSide ? 24 : 10;
    const ribs = isLongSide ? ribCountX : ribCountZ;
    const rowStride = uSegs + 1;

    // 1. Upper sloped & standing-seam ribbed skin
    const topOff = positions.length / 3;
    for (let r = 0; r <= ringSegs; r++) {
      const v = r / ringSegs;
      const hx = THREE.MathUtils.lerp(innerHalfX, outerHalfX, v);
      const hz = THREE.MathUtils.lerp(innerHalfZ, outerHalfZ, v);
      for (let i = 0; i <= uSegs; i++) {
        const t = i / uSegs;
        const s = t * 2 - 1;
        const [x, z] = sidePoint(side, s, hx, hz);
        positions.push(x, evalTopY(s, v) + evalRib(t, v, ribs), z);
        uvs.push(t * (isLongSide ? 3.2 : 1.2), v * 1.6);
      }
    }
    for (let r = 0; r < ringSegs; r++) {
      for (let i = 0; i < uSegs; i++) {
        const a = topOff + r * rowStride + i;
        const b = a + 1;
        const c = a + rowStride;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    // 2. Contoured underside soffit sealing all the way to upturned corner eaves
    const botOff = positions.length / 3;
    for (let r = 0; r <= ringSegs; r++) {
      const v = r / ringSegs;
      const hx = THREE.MathUtils.lerp(innerBotX, outerHalfX, v);
      const hz = THREE.MathUtils.lerp(innerBotZ, outerHalfZ, v);
      for (let i = 0; i <= uSegs; i++) {
        const t = i / uSegs;
        const s = t * 2 - 1;
        const [x, z] = sidePoint(side, s, hx, hz);
        const outerBotY = evalTopY(s, 1) + evalRib(t, 1, ribs) - eaveThickness;
        positions.push(x, outerBotY * Math.pow(v, 1.45), z);
        uvs.push(t, v);
      }
    }
    for (let r = 0; r < ringSegs; r++) {
      for (let i = 0; i < uSegs; i++) {
        const a = botOff + r * rowStride + i;
        const b = a + 1;
        const c = a + rowStride;
        const d = c + 1;
        indices.push(a, b, c, b, d, c);
      }
    }

    // 3. Solid vertical outer fascia rim
    const rimTop = positions.length / 3;
    for (let i = 0; i <= uSegs; i++) {
      const t = i / uSegs;
      const s = t * 2 - 1;
      const [x, z] = sidePoint(side, s, outerHalfX, outerHalfZ);
      positions.push(x, evalTopY(s, 1) + evalRib(t, 1, ribs), z);
      uvs.push(t, 1);
    }
    const rimBot = positions.length / 3;
    for (let i = 0; i <= uSegs; i++) {
      const t = i / uSegs;
      const s = t * 2 - 1;
      const [x, z] = sidePoint(side, s, outerHalfX, outerHalfZ);
      positions.push(x, evalTopY(s, 1) + evalRib(t, 1, ribs) - eaveThickness, z);
      uvs.push(t, 0);
    }
    for (let i = 0; i < uSegs; i++) {
      const t0 = rimTop + i;
      const t1 = t0 + 1;
      const b0 = rimBot + i;
      const b1 = b0 + 1;
      indices.push(t0, b0, t1, t1, b0, b1);
    }
  }

  // Top ridge cap
  const topCap = positions.length / 3;
  positions.push(
    -innerHalfX, height, -innerHalfZ,
    innerHalfX, height, -innerHalfZ,
    innerHalfX, height, innerHalfZ,
    -innerHalfX, height, innerHalfZ,
  );
  uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
  indices.push(topCap, topCap + 2, topCap + 1, topCap, topCap + 3, topCap + 2);

  // Bottom flat inner seat
  const botCap = positions.length / 3;
  positions.push(
    -innerBotX, 0, -innerBotZ,
    innerBotX, 0, -innerBotZ,
    innerBotX, 0, innerBotZ,
    -innerBotX, 0, innerBotZ,
  );
  uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
  indices.push(botCap, botCap + 1, botCap + 2, botCap, botCap + 2, botCap + 3);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Multi-lobed cusped Newari Torana arch spandrel spanning between the entrance piers.
 */
function createCuspedGateArchGeo(
  spanWidth: number,
  totalHeight: number,
  archClearHeight: number,
  depth: number,
): THREE.ExtrudeGeometry {
  const hw = spanWidth * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(-hw, totalHeight);
  shape.lineTo(hw, totalHeight);
  shape.lineTo(hw, 0);

  const cuspSteps = 32;
  for (let i = 0; i <= cuspSteps; i++) {
    const t = i / cuspSteps;
    const ang = t * Math.PI;
    const x = Math.cos(ang) * hw;
    const baseY = Math.sin(ang) * archClearHeight;
    const cuspRipple = Math.abs(Math.sin(t * Math.PI * 5)) * 0.135 * Math.sin(ang);
    const y = Math.max(0, baseY - cuspRipple);
    shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.022,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Continuous 3-lobed Newari cusped niche surround matching traditional Kathmandu valley stonework.
 */
function createCuspedNicheFrameGeo(
  outerW: number,
  outerH: number,
  innerW: number,
  innerH: number,
  depth: number,
): THREE.ExtrudeGeometry {
  const hw = outerW * 0.5;
  const ihw = innerW * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, outerH * 0.72);
  shape.quadraticCurveTo(hw * 0.92, outerH * 0.94, 0, outerH);
  shape.quadraticCurveTo(-hw * 0.92, outerH * 0.94, -hw, outerH * 0.72);
  shape.closePath();

  const hole = new THREE.Path();
  hole.moveTo(-ihw, 0.04);
  hole.lineTo(ihw, 0.04);
  hole.lineTo(ihw, innerH * 0.56);
  hole.quadraticCurveTo(ihw * 0.88, innerH * 0.80, ihw * 0.42, innerH * 0.82);
  hole.quadraticCurveTo(ihw * 0.30, innerH, 0, innerH);
  hole.quadraticCurveTo(-ihw * 0.30, innerH, -ihw * 0.42, innerH * 0.82);
  hole.quadraticCurveTo(-ihw * 0.88, innerH * 0.80, -ihw, innerH * 0.56);
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 12,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Tapered sculpted silver crescent moon (Chandra) with razor-sharp horn tips.
 */
function createCrescentMoonGeo(outerR: number, thickness: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const outerSteps = 28;
  const aStart = -Math.PI * 0.14;
  const aEnd = Math.PI * 1.14;
  for (let i = 0; i <= outerSteps; i++) {
    const t = i / outerSteps;
    const a = THREE.MathUtils.lerp(aStart, aEnd, t);
    const px = Math.cos(a) * outerR;
    const py = -Math.sin(a) * outerR;
    if (i === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  }
  const innerR = outerR * 0.84;
  const offsetY = -outerR * 0.25;
  for (let i = outerSteps; i >= 0; i--) {
    const t = i / outerSteps;
    const a = THREE.MathUtils.lerp(aStart, aEnd, t);
    const px = Math.cos(a) * innerR;
    const py = offsetY - Math.sin(a) * innerR * 0.86;
    shape.lineTo(px, py);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.28,
    bevelSize: thickness * 0.24,
    bevelSegments: 2,
    curveSegments: 16,
  });
  geo.translate(0, 0, -thickness * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Symmetrical beveled 3D forged Trishul central Shakti lance blade (zero flat noisy triangles).
 */
function createForgedTrishulBladeGeo(height: number, width: number, depth: number): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(-width * 0.52, height * 0.18, -width * 0.65, height * 0.44, 0, height);
  s.bezierCurveTo(width * 0.65, height * 0.44, width * 0.52, height * 0.18, 0, 0);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.42,
    bevelSize: depth * 0.35,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Curved tapered golden Trishul side fork prong ending in a forged flame-blade tip.
 */
function buildSculptedTrishulWingProng(
  sideSign: -1 | 1,
  mat: THREE.Material,
  flameGeo: THREE.BufferGeometry,
): THREE.Group {
  const g = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.0, 0),
    new THREE.Vector3(sideSign * 0.22, 0.04, 0),
    new THREE.Vector3(sideSign * 0.34, 0.22, 0),
    new THREE.Vector3(sideSign * 0.35, 0.48, 0),
    new THREE.Vector3(sideSign * 0.28, 0.68, 0),
  ]);
  const arm = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.032, 10, false), mat);
  arm.castShadow = true;

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.011, 8, 12), mat);
  collar.rotation.x = Math.PI * 0.5;
  collar.rotation.y = sideSign * 0.22;
  collar.position.set(sideSign * 0.285, 0.66, 0);

  const tip = new THREE.Mesh(flameGeo, mat);
  tip.scale.set(1.45, 1.55, 1.35);
  tip.position.set(sideSign * 0.28, 0.665, 0);
  tip.rotation.z = sideSign * 0.22;

  g.add(arm, collar, tip);
  return g;
}

/**
 * Richly turned Padma-Pitha + hourglass cast-brass Damaru drum with criss-cross cords & beaters.
 */
function buildSculptedBrassDamaru(mats: PumdikotPbrMaterials, scale = 1.0): THREE.Group {
  const damaru = new THREE.Group();
  damaru.scale.setScalar(scale);

  const shellPts = [
    new THREE.Vector2(0.0, -0.145),
    new THREE.Vector2(0.115, -0.145),
    new THREE.Vector2(0.122, -0.125),
    new THREE.Vector2(0.072, -0.065),
    new THREE.Vector2(0.032, -0.015),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.032, 0.015),
    new THREE.Vector2(0.072, 0.065),
    new THREE.Vector2(0.122, 0.125),
    new THREE.Vector2(0.115, 0.145),
    new THREE.Vector2(0.0, 0.145),
  ];
  const shellGeo = weldLatheSeamNormals(new THREE.LatheGeometry(shellPts, 20), 20);
  const shell = new THREE.Mesh(shellGeo, mats.polishedBrassMat);
  shell.castShadow = true;

  for (const sy of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.014, 8, 20), mats.burnishedGoldMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = sy * 0.132;
    const headSkin = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.108, 0.008, 16), mats.ivoryMat);
    headSkin.position.y = sy * 0.143;
    damaru.add(rim, headSkin);
  }

  // Crimson silk waist wrap & brass band
  const waistWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.055, 14), mats.crimsonGateMat);
  const waistRing = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.009, 8, 16), mats.burnishedGoldMat);
  waistRing.rotation.x = Math.PI * 0.5;
  damaru.add(waistWrap, waistRing);

  // Criss-cross crimson tension cords around Damaru waist
  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * Math.PI * 2;
    const a1 = a0 + Math.PI / 8;
    const cordCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a0) * 0.12, -0.13, Math.sin(a0) * 0.12),
      new THREE.Vector3(Math.cos((a0 + a1) * 0.5) * 0.048, 0, Math.sin((a0 + a1) * 0.5) * 0.048),
      new THREE.Vector3(Math.cos(a1) * 0.12, 0.13, Math.sin(a1) * 0.12),
    ]);
    const cord = new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 8, 0.005, 5, false), mats.crimsonGateMat);
    damaru.add(cord);
  }

  // Hanging knotted striker cords
  for (const sx of [-1, 1]) {
    const sCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.042, 0, 0),
      new THREE.Vector3(sx * 0.11, -0.07, 0.02),
      new THREE.Vector3(sx * 0.09, -0.16, 0.01),
    ]);
    const sCord = new THREE.Mesh(new THREE.TubeGeometry(sCurve, 8, 0.0055, 6, false), mats.saffronClothMat);
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), mats.burnishedGoldMat);
    knot.position.set(sx * 0.09, -0.165, 0.01);
    damaru.add(sCord, knot);
  }

  return damaru;
}

/**
 * Museum-grade sculpted Newari Makara aquatic dragon finial seated on ridge spine ends.
 */
function buildGateRidgeMakaraFinial(
  sideSign: -1 | 1,
  mats: PumdikotPbrMaterials,
  flameGeo: THREE.BufferGeometry,
): THREE.Group {
  const makara = new THREE.Group();
  const sx = sideSign; // +1 on right end (+X), facing outward +X

  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.24), mats.polishedBrassMat);
  bracket.position.set(sx * 0.06, 0.04, 0);
  makara.add(bracket);

  // Scaled arched body rising cleanly out of ridge beam
  const bodyCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-sx * 0.12, 0.08, 0),
    new THREE.Vector3(sx * 0.04, 0.14, 0),
    new THREE.Vector3(sx * 0.18, 0.24, 0),
    new THREE.Vector3(sx * 0.22, 0.34, 0),
  ]);
  const body = new THREE.Mesh(new THREE.TubeGeometry(bodyCurve, 14, 0.082, 10, false), mats.burnishedGoldMat);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), mats.burnishedGoldMat);
  chest.scale.set(1.15, 0.92, 0.78);
  chest.position.set(sx * 0.10, 0.19, 0);
  makara.add(body, chest);

  // Clawed foreleg planted on bracket
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.11, 8), mats.polishedBrassMat);
  leg.position.set(sx * 0.14, 0.12, 0.04);
  leg.rotation.z = -sx * 0.22;
  const foot = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), mats.burnishedGoldMat);
  foot.scale.set(1.28, 0.55, 0.92);
  foot.position.set(sx * 0.17, 0.085, 0.04);
  makara.add(leg, foot);

  // Sculpted Makara head, brow crest, eyes & foliate ear-fins
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 10), mats.burnishedGoldMat);
  head.scale.set(1.18, 0.90, 0.80);
  head.position.set(sx * 0.23, 0.36, 0);
  makara.add(head);

  for (const sz of [-1, 1]) {
    const socket = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), mats.wroughtIronMat);
    socket.position.set(sx * 0.24, 0.385, sz * 0.064);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 8), mats.ivoryMat);
    eye.position.set(sx * 0.24, 0.385, sz * 0.072);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), mats.wroughtIronMat);
    pupil.position.set(sx * 0.245, 0.385, sz * 0.082);
    const ear = new THREE.Mesh(flameGeo, mats.polishedBrassMat);
    ear.scale.set(0.95, 1.10, 0.85);
    ear.position.set(sx * 0.15, 0.40, sz * 0.055);
    ear.rotation.z = sx * 0.65;
    makara.add(socket, eye, pupil, ear);
  }

  // Gaping jaws, ivory fangs & crimson tongue facing outward (+sx)
  const upperJaw = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.25, 0.38, 0),
        new THREE.Vector3(sx * 0.36, 0.40, 0),
        new THREE.Vector3(sx * 0.42, 0.43, 0),
      ]),
      10,
      0.032,
      8,
      false,
    ),
    mats.burnishedGoldMat,
  );
  const lowerJaw = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.24, 0.31, 0),
        new THREE.Vector3(sx * 0.34, 0.27, 0),
        new THREE.Vector3(sx * 0.41, 0.27, 0),
      ]),
      10,
      0.025,
      8,
      false,
    ),
    mats.burnishedGoldMat,
  );
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), mats.crimsonGateMat);
  tongue.scale.set(1.4, 0.55, 0.72);
  tongue.position.set(sx * 0.34, 0.32, 0);

  for (const sz of [-1, 1]) {
    const uFang = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.044, 6), mats.ivoryMat);
    uFang.position.set(sx * 0.39, 0.37, sz * 0.022);
    uFang.rotation.z = Math.PI + sx * 0.22;
    const lFang = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.038, 6), mats.ivoryMat);
    lFang.position.set(sx * 0.38, 0.305, sz * 0.020);
    lFang.rotation.z = -sx * 0.18;
    makara.add(uFang, lFang);
  }
  makara.add(upperJaw, lowerJaw, tongue);

  // Iconic upward-coiled elephant-trunk proboscis with solid lotus tip sphere
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(sx * 0.40, 0.42, 0),
    new THREE.Vector3(sx * 0.47, 0.50, 0),
    new THREE.Vector3(sx * 0.43, 0.59, 0),
    new THREE.Vector3(sx * 0.34, 0.59, 0),
    new THREE.Vector3(sx * 0.33, 0.52, 0),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 16, 0.022, 8, false), mats.burnishedGoldMat);
  const trunkTip = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), mats.burnishedGoldMat);
  trunkTip.position.set(sx * 0.33, 0.52, 0);
  makara.add(trunk, trunkTip);

  // Sweeping multi-plume foliate dorsal crest rising gracefully along the back
  for (const [ox, oy, rot, sc] of [
    [-0.04, 0.28, 0.45, 1.35],
    [0.02, 0.42, 0.18, 1.45],
    [0.12, 0.50, -0.25, 1.25],
    [0.24, 0.48, -0.62, 1.05],
  ] as Array<[number, number, number, number]>) {
    const plume = new THREE.Mesh(flameGeo, mats.polishedBrassMat);
    plume.scale.set(sc, sc * 1.2, sc * 0.85);
    plume.position.set(sx * ox, oy, 0);
    plume.rotation.z = sx * rot;
    makara.add(plume);
  }

  return makara;
}

/**
 * Museum-grade chiseled Himalayan Stone Simha Guardian Lion (100% organic curves, zero boxes/cones).
 */
function buildSculptedGuardianLion(mats: PumdikotPbrMaterials, sideSign: number): THREE.Group {
  const lion = new THREE.Group();
  const scaleRoot = new THREE.Group();
  scaleRoot.scale.setScalar(0.80);

  // 1. Ornate 3-tier Carved Newari Basalt & Granite Pedestal with Corner Pilasters & Lotus Medallion
  const base1 = new THREE.Mesh(createUvScaledBox(1.06, 0.20, 1.06, 0.8, 0.4), mats.blackBasaltMat);
  base1.position.y = 0.10;
  base1.castShadow = true;
  base1.receiveShadow = true;

  const baseStep = new THREE.Mesh(createUvScaledBox(0.96, 0.08, 0.96, 0.8, 0.3), mats.honedSandstoneMat);
  baseStep.position.y = 0.24;

  const waist = new THREE.Mesh(createUvScaledBox(0.82, 0.30, 0.82, 0.7, 0.5), mats.honedSandstoneMat);
  waist.position.y = 0.43;
  waist.castShadow = true;

  for (const sx of [-0.37, 0.37]) {
    for (const sz of [-0.37, 0.37]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.32, 0.12), mats.graniteCurbMat);
      p.position.set(sx, 0.43, sz);
      scaleRoot.add(p);
    }
  }
  const frontLotus = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 8, 16), mats.graniteCurbMat);
  frontLotus.position.set(0, 0.43, 0.42);
  const frontBoss = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), mats.burnishedGoldMat);
  frontBoss.scale.set(1, 1, 0.5);
  frontBoss.position.set(0, 0.43, 0.43);

  const capMold = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.06, 0.94), mats.honedSandstoneMat);
  capMold.position.y = 0.61;
  const cap = new THREE.Mesh(createUvScaledBox(1.04, 0.10, 1.04, 0.8, 0.3), mats.graniteCurbMat);
  cap.position.y = 0.69;
  cap.castShadow = true;
  cap.receiveShadow = true;
  scaleRoot.add(base1, baseStep, waist, frontLotus, frontBoss, capMold, cap);

  // 2. Sculpted Newari Stone Simha Lion Anatomy (facing +Z South)
  const stoneMat = mats.honedSandstoneMat;
  const carveMat = mats.graniteCurbMat;
  const toothMat = mats.ivoryMat;
  const eyeMat = mats.ivoryMat;
  const tongueMat = mats.dachiAppaBrickMat;
  const tilakMat = mats.crimsonGateMat;
  const baseY = 0.74;

  const bodyProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.28, 0.04),
    new THREE.Vector2(0.30, 0.16),
    new THREE.Vector2(0.23, 0.34),
    new THREE.Vector2(0.21, 0.46),
    new THREE.Vector2(0.27, 0.62),
    new THREE.Vector2(0.24, 0.76),
    new THREE.Vector2(0.14, 0.86),
    new THREE.Vector2(0.01, 0.90),
  ];
  const torsoGeo = weldLatheSeamNormals(new THREE.LatheGeometry(bodyProfile, 18), 18);
  const torsoMesh = new THREE.Mesh(torsoGeo, stoneMat);
  torsoMesh.rotation.x = 0.30;
  torsoMesh.position.set(0, baseY + 0.01, -0.10);
  torsoMesh.castShadow = true;
  scaleRoot.add(torsoMesh);

  for (const sx of [-1, 1]) {
    const thigh = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), stoneMat);
    thigh.scale.set(0.75, 1.15, 1.35);
    thigh.position.set(sx * 0.21, baseY + 0.19, -0.06);
    thigh.rotation.x = 0.35;

    const hindFoot = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 8), stoneMat);
    hindFoot.scale.set(0.78, 0.48, 1.35);
    hindFoot.position.set(sx * 0.22, baseY + 0.04, 0.06);
    scaleRoot.add(thigh, hindFoot);
  }

  // Layered spiral stone chest curls & carved bronze collar bell
  for (let row = 0; row < 3; row++) {
    const ry = baseY + 0.36 + row * 0.13;
    const rz = 0.19 - row * 0.015;
    const count = 4 - (row % 2);
    for (let k = 0; k < count; k++) {
      const cx = (k - (count - 1) * 0.5) * 0.105;
      const curl = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.021, 8, 14), carveMat);
      curl.position.set(cx, ry, rz);
      curl.rotation.y = cx * 1.4;
      const curlCore = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), stoneMat);
      curlCore.position.set(cx, ry, rz + 0.008);
      scaleRoot.add(curl, curlCore);
    }
  }
  const neckCollar = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.022, 8, 18), mats.burnishedGoldMat);
  neckCollar.rotation.x = Math.PI * 0.42;
  neckCollar.position.set(0, baseY + 0.65, 0.14);
  const bellPendant = new THREE.Mesh(new THREE.SphereGeometry(0.040, 10, 8), mats.polishedBrassMat);
  bellPendant.position.set(0, baseY + 0.61, 0.282);
  scaleRoot.add(neckCollar, bellPendant);

  // Muscular forelegs with shoulders, elbows, stone anklets & 4 carved toes per paw
  for (const sx of [-1, 1]) {
    const xPos = sx * 0.18;
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), stoneMat);
    shoulder.scale.set(0.85, 1.15, 1.0);
    shoulder.position.set(xPos, baseY + 0.50, 0.19);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.074, 0.28, 12), stoneMat);
    upperArm.position.set(xPos, baseY + 0.36, 0.22);
    upperArm.rotation.x = -0.14;

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.064, 0.28, 12), stoneMat);
    forearm.position.set(xPos, baseY + 0.16, 0.24);

    const anklet = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.018, 8, 14), carveMat);
    anklet.rotation.x = Math.PI * 0.5;
    anklet.position.set(xPos, baseY + 0.09, 0.24);

    const pawPad = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 8), stoneMat);
    pawPad.scale.set(0.92, 0.42, 1.05);
    pawPad.position.set(xPos, baseY + 0.032, 0.28);

    for (let t = -1.5; t <= 1.5; t += 1) {
      const toe = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.08, 8), carveMat);
      toe.rotation.x = Math.PI * 0.44;
      toe.position.set(xPos + t * 0.036, baseY + 0.028, 0.36);
      const toeTip = new THREE.Mesh(new THREE.SphereGeometry(0.019, 8, 6), carveMat);
      toeTip.position.set(xPos + t * 0.036, baseY + 0.022, 0.398);
      scaleRoot.add(toe, toeTip);
    }
    scaleRoot.add(shoulder, upperArm, forearm, anklet, pawPad);
  }

  // 3. Monolithic Chiseled Newari Lion Head & Face
  const headY = baseY + 0.85;
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.215, 22, 18), stoneMat);
  cranium.scale.set(1.04, 0.96, 0.98);
  cranium.position.set(0, headY, 0.165);

  const noseBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.056, 0.135, 14), stoneMat);
  noseBridge.rotation.x = -0.34;
  noseBridge.scale.set(1.05, 1.0, 0.85);
  noseBridge.position.set(0, headY + 0.018, 0.335);

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), carveMat);
  noseTip.scale.set(1.22, 0.72, 0.88);
  noseTip.position.set(0, headY - 0.036, 0.382);
  for (const sx of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), mats.wroughtIronMat);
    nostril.scale.set(1.2, 0.8, 0.8);
    nostril.position.set(sx * 0.028, headY - 0.044, 0.418);
    scaleRoot.add(nostril);
  }

  for (const sx of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), stoneMat);
    cheek.scale.set(0.95, 0.84, 1.0);
    cheek.position.set(sx * 0.105, headY - 0.038, 0.27);

    const muzzlePad = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), stoneMat);
    muzzlePad.scale.set(1.08, 0.72, 1.02);
    muzzlePad.position.set(sx * 0.056, headY - 0.075, 0.342);
    scaleRoot.add(cheek, muzzlePad);
  }

  const mouthCavity = new THREE.Mesh(new THREE.SphereGeometry(0.076, 12, 10), mats.wroughtIronMat);
  mouthCavity.scale.set(1.05, 0.55, 0.85);
  mouthCavity.position.set(0, headY - 0.115, 0.33);

  const lowerJaw = new THREE.Mesh(new THREE.SphereGeometry(0.088, 16, 12), stoneMat);
  lowerJaw.scale.set(1.04, 0.50, 1.02);
  lowerJaw.rotation.x = 0.22;
  lowerJaw.position.set(0, headY - 0.158, 0.325);

  const chinLip = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.024, 8, 14, Math.PI), carveMat);
  chinLip.rotation.z = Math.PI;
  chinLip.rotation.x = -0.35;
  chinLip.position.set(0, headY - 0.145, 0.345);

  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), tongueMat);
  tongue.scale.set(1.05, 0.42, 1.25);
  tongue.position.set(0, headY - 0.128, 0.355);

  for (const sx of [-1, 1]) {
    const upperFang = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.015, 0.044, 10), toothMat);
    upperFang.rotation.x = Math.PI;
    upperFang.position.set(sx * 0.056, headY - 0.105, 0.388);
    const lowerFang = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.013, 0.038, 10), toothMat);
    lowerFang.position.set(sx * 0.046, headY - 0.132, 0.382);
    scaleRoot.add(upperFang, lowerFang);
  }
  for (let t = -1.5; t <= 1.5; t += 1) {
    const incisor = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), toothMat);
    incisor.scale.set(0.85, 1.25, 0.75);
    incisor.position.set(t * 0.020, headY - 0.098, 0.392);
    scaleRoot.add(incisor);
  }

  for (const sx of [-1, 1]) {
    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.025, headY + 0.072, 0.355),
      new THREE.Vector3(sx * 0.082, headY + 0.098, 0.348),
      new THREE.Vector3(sx * 0.145, headY + 0.082, 0.305),
    ]);
    const browRidge = new THREE.Mesh(new THREE.TubeGeometry(browCurve, 12, 0.021, 8, false), carveMat);

    const upperLid = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.011, 6, 12, Math.PI), carveMat);
    upperLid.position.set(sx * 0.088, headY + 0.042, 0.335);
    upperLid.rotation.z = sx * -0.15;

    const lowerLid = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.009, 6, 12, Math.PI), carveMat);
    lowerLid.position.set(sx * 0.088, headY + 0.046, 0.332);
    lowerLid.rotation.z = Math.PI - sx * 0.15;

    const eyeBall = new THREE.Mesh(new THREE.SphereGeometry(0.031, 12, 10), eyeMat);
    eyeBall.scale.set(1.12, 0.68, 0.65);
    eyeBall.position.set(sx * 0.088, headY + 0.044, 0.326);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), mats.wroughtIronMat);
    iris.scale.set(1, 1, 0.65);
    iris.position.set(sx * 0.088, headY + 0.044, 0.342);

    const whiskerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.095, headY - 0.068, 0.365),
      new THREE.Vector3(sx * 0.152, headY - 0.062, 0.335),
      new THREE.Vector3(sx * 0.185, headY - 0.095, 0.285),
      new THREE.Vector3(sx * 0.155, headY - 0.125, 0.268),
    ]);
    const whisker = new THREE.Mesh(new THREE.TubeGeometry(whiskerCurve, 14, 0.016, 8, false), carveMat);

    const earOuter = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), stoneMat);
    earOuter.scale.set(0.78, 1.12, 0.48);
    earOuter.position.set(sx * 0.182, headY + 0.145, 0.155);
    earOuter.rotation.z = -sx * 0.38;
    const earHollow = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), carveMat);
    earHollow.scale.set(0.75, 1.0, 0.45);
    earHollow.position.set(sx * 0.178, headY + 0.140, 0.172);
    earHollow.rotation.z = -sx * 0.38;

    scaleRoot.add(browRidge, upperLid, lowerLid, eyeBall, iris, whisker, earOuter, earHollow);
  }
  scaleRoot.add(cranium, noseBridge, noseTip, mouthCavity, lowerJaw, chinLip, tongue);

  // Two-tier Spiral Rosette Mane Curls + Crown Lotus Crest
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const cx = Math.cos(a) * 0.215;
    const cy = headY + Math.sin(a) * 0.21;
    const curl = new THREE.Mesh(new THREE.TorusGeometry(0.050, 0.023, 8, 14), carveMat);
    curl.position.set(cx, cy, 0.145);
    curl.rotation.y = Math.cos(a) * 0.38;
    const curlBoss = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), stoneMat);
    curlBoss.position.set(cx, cy, 0.155);
    scaleRoot.add(curl, curlBoss);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.26;
    const bx = Math.cos(a) * 0.245;
    const by = headY - 0.03 + Math.sin(a) * 0.225;
    const backRing = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.024, 8, 12), stoneMat);
    backRing.position.set(bx, by, 0.045);
    backRing.rotation.y = Math.cos(a) * 0.55;
    const backBoss = new THREE.Mesh(new THREE.SphereGeometry(0.030, 8, 6), carveMat);
    backBoss.position.set(bx, by, 0.055);
    scaleRoot.add(backRing, backBoss);
  }

  for (const [ox, oy, s] of [[0, 0.245, 1.0], [-0.042, 0.225, 0.72], [0.042, 0.225, 0.72]]) {
    const crestPetal = new THREE.Mesh(new THREE.SphereGeometry(0.042 * s, 10, 8), carveMat);
    crestPetal.scale.set(0.85, 1.25, 0.65);
    crestPetal.position.set(ox, headY + oy, 0.175);
    scaleRoot.add(crestPetal);
  }
  const tika = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), tilakMat);
  tika.scale.set(0.85, 1.2, 0.45);
  tika.position.set(0, headY + 0.115, 0.352);

  // Sculpted S-curved tail tucked cleanly behind the torso over the pedestal
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, baseY + 0.10, -0.33),
    new THREE.Vector3(sideSign * 0.15, baseY + 0.30, -0.38),
    new THREE.Vector3(sideSign * 0.09, baseY + 0.56, -0.26),
    new THREE.Vector3(sideSign * 0.02, baseY + 0.66, -0.18),
  ]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 12, 0.032, 8, false), stoneMat);
  const tailTuft = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), carveMat);
  tailTuft.scale.set(0.85, 1.35, 0.85);
  tailTuft.position.set(sideSign * 0.02, baseY + 0.70, -0.17);
  tailTuft.rotation.x = 0.4;

  scaleRoot.add(tika, tail, tailTuft);
  lion.add(scaleRoot);
  lion.userData.nonCollidable = true;
  return lion;
}

/**
 * Ornate Turned Brass Poorna-Kalash Vessel topped with sculpted mango leaves & sacred coconut bud.
 */
function buildGateBrassKalash(
  mats: PumdikotPbrMaterials,
  petalGeo: THREE.BufferGeometry,
): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(createUvScaledBox(0.46, 0.28, 0.46, 0.7, 0.4), mats.blackBasaltMat);
  base.position.y = 0.14;
  base.receiveShadow = true;
  const plinthCap = new THREE.Mesh(createUvScaledBox(0.52, 0.07, 0.52, 0.7, 0.3), mats.graniteCurbMat);
  plinthCap.position.y = 0.315;

  const vesselPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.14, 0.0),
    new THREE.Vector2(0.15, 0.04),
    new THREE.Vector2(0.085, 0.08),
    new THREE.Vector2(0.18, 0.21),
    new THREE.Vector2(0.20, 0.32),
    new THREE.Vector2(0.14, 0.42),
    new THREE.Vector2(0.078, 0.48),
    new THREE.Vector2(0.145, 0.55),
    new THREE.Vector2(0.10, 0.57),
    new THREE.Vector2(0.0, 0.57),
  ];
  const vesselGeo = weldLatheSeamNormals(new THREE.LatheGeometry(vesselPts, 18), 18);
  const vessel = new THREE.Mesh(vesselGeo, mats.polishedBrassMat);
  vessel.position.y = 0.35;
  vessel.castShadow = true;

  // Decorative belly fillet ring
  const waistRing = new THREE.Mesh(new THREE.TorusGeometry(0.202, 0.014, 8, 20), mats.burnishedGoldMat);
  waistRing.rotation.x = Math.PI * 0.5;
  waistRing.position.y = 0.66;

  // 8 Sculpted Brass Mango/Lotus Leaves fanning outward from Kalash mouth
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const leaf = new THREE.Mesh(petalGeo, i % 2 === 0 ? mats.belLeafMat : mats.burnishedGoldMat);
    leaf.scale.set(1.25, 1.45, 1.0);
    leaf.position.set(Math.sin(a) * 0.068, 0.90, Math.cos(a) * 0.068);
    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = a;
    leaf.rotation.x = 0.65;
    g.add(leaf);
  }

  // Turned Sacred Coconut & Kalash Bud nestled inside mango leaf crown
  const coconut = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), mats.burnishedGoldMat);
  coconut.scale.set(0.92, 1.28, 0.92);
  coconut.position.y = 0.96;

  const finialBud = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), mats.crimsonGateMat);
  finialBud.scale.set(0.9, 1.4, 0.9);
  finialBud.position.y = 1.05;

  g.add(base, plinthCap, vessel, waistRing, coconut, finialBud);
  g.userData.nonCollidable = true;
  return g;
}

/**
 * Builds a recessed Newari Sacred Tower Niche housing either:
 * - Sculpted Golden Pancha-Mukha Shiva Lingam + Coiled Vasuki Naga Canopy + Brass Sukunda Diyo Lamp
 * - Or a carved 45° diagonal Tikijhya wooden lattice window with brass Poorna-Kalash on the sill
 */
function buildTowerSacredNiche(
  mats: PumdikotPbrMaterials,
  opts: {
    hasLingamShrine: boolean;
    hasDiyoFlame: boolean;
    nicheFrameGeo: THREE.BufferGeometry;
    sideColGeo: THREE.BufferGeometry;
    gajurGeo: THREE.BufferGeometry;
    petalGeo: THREE.BufferGeometry;
    flameGeo: THREE.BufferGeometry;
  },
): THREE.Group {
  const nGrp = new THREE.Group();

  // Warm smoked dark stone inner sanctum backplate (smooth sandstone, zero dotted grid!)
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.12, 0.045), mats.nicheBackstoneMat);
  back.position.set(0, 0.58, 0.585);

  const frame = new THREE.Mesh(opts.nicheFrameGeo, mats.honedSandstoneMat);
  frame.position.set(0, 0.02, 0.635);
  frame.castShadow = true;

  const sill = new THREE.Mesh(createUvScaledBox(0.92, 0.09, 0.38, 0.8, 0.3), mats.graniteCurbMat);
  sill.position.set(0, 0.02, 0.71);
  sill.receiveShadow = true;

  // Turned Ghata-Pallava Side Colonnettes framing the cusped arch
  for (const sx of [-1, 1]) {
    const colBase = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.11), mats.graniteCurbMat);
    colBase.position.set(sx * 0.355, 0.095, 0.665);
    const sideCol = new THREE.Mesh(opts.sideColGeo, mats.carvedTimberMat);
    sideCol.position.set(sx * 0.355, 0.125, 0.665);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.009, 6, 12), mats.polishedBrassMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.set(sx * 0.355, 0.56, 0.665);
    nGrp.add(colBase, sideCol, ring);
  }

  // Carved Lotus Saddle + Golden Kalash Gajur seated flush atop cusped niche apex
  const apexSaddle = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.092, 0.045, 12), mats.carvedTimberMat);
  apexSaddle.position.set(0, 1.38, 0.648);
  const apexGajur = new THREE.Mesh(opts.gajurGeo, mats.burnishedGoldMat);
  apexGajur.scale.setScalar(0.55);
  apexGajur.position.set(0, 1.395, 0.648);
  nGrp.add(back, frame, sill, apexSaddle, apexGajur);

  if (opts.hasLingamShrine) {
    // Embossed Golden Prabhamandala Aureole Halo + 9 Jwala Flame Rays behind Lingam
    const haloY = 0.56;
    const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.014, 8, 22), mats.burnishedGoldMat);
    haloRing.position.set(0, haloY, 0.614);
    const haloInner = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.009, 6, 18), mats.polishedBrassMat);
    haloInner.position.set(0, haloY, 0.616);
    nGrp.add(haloRing, haloInner);

    for (let r = -4; r <= 4; r++) {
      const a = (r / 4) * (Math.PI * 0.58);
      const ray = new THREE.Mesh(opts.flameGeo, mats.burnishedGoldMat);
      ray.scale.set(0.45, 0.52, 0.45);
      ray.position.set(Math.sin(a) * 0.215, haloY + Math.cos(a) * 0.215, 0.616);
      ray.rotation.z = -a;
      nGrp.add(ray);
    }

    // Stepped Carved Black-Basalt & Brass Yoni-Peeth (Argha) Pedestal
    const shrineZ = 0.70;
    const peethPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.105, 0.0),
      new THREE.Vector2(0.110, 0.025),
      new THREE.Vector2(0.082, 0.055),
      new THREE.Vector2(0.098, 0.088),
      new THREE.Vector2(0.104, 0.110),
      new THREE.Vector2(0.068, 0.116),
      new THREE.Vector2(0.0, 0.116),
    ];
    const peethGeo = weldLatheSeamNormals(new THREE.LatheGeometry(peethPts, 18), 18);
    const peeth = new THREE.Mesh(peethGeo, mats.blackBasaltMat);
    peeth.position.set(0, 0.065, shrineZ);

    const peethRim = new THREE.Mesh(new THREE.TorusGeometry(0.104, 0.009, 8, 18), mats.polishedBrassMat);
    peethRim.rotation.x = Math.PI * 0.5;
    peethRim.position.set(0, 0.166, shrineZ);

    // Projecting Som-Sutra Jalahari Spout on right side
    const spout = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.028, 0.048), mats.blackBasaltMat);
    spout.position.set(0.105, 0.160, shrineZ);

    // Contoured Lathe-Turned Golden Pancha-Mukha Shiva Lingam + Silver Tripundra Bands
    const lingamPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.056, 0.0),
      new THREE.Vector2(0.052, 0.06),
      new THREE.Vector2(0.050, 0.14),
      new THREE.Vector2(0.045, 0.19),
      new THREE.Vector2(0.030, 0.228),
      new THREE.Vector2(0.0, 0.242),
    ];
    const lingamGeo = weldLatheSeamNormals(new THREE.LatheGeometry(lingamPts, 20), 20);
    const lingam = new THREE.Mesh(lingamGeo, mats.burnishedGoldMat);
    lingam.position.set(0, 0.176, shrineZ);

    for (let t = 0; t < 3; t++) {
      const ashBar = new THREE.Mesh(
        new THREE.TorusGeometry(0.049, 0.0036, 6, 12, Math.PI * 0.45),
        mats.silverMoonMat,
      );
      ashBar.rotation.x = Math.PI * 0.5;
      ashBar.rotation.z = Math.PI * 0.275;
      ashBar.position.set(0, 0.342 + t * 0.015, shrineZ + 0.002);
      nGrp.add(ashBar);
    }
    const tilakGem = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), mats.crimsonGateMat);
    tilakGem.scale.set(0.8, 1.3, 0.5);
    tilakGem.position.set(0, 0.358, shrineZ + 0.052);

    // Sculpted Coiled Golden Vasuki Naga Canopy Arching Over the Shiva Lingam
    const nagaCoil = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.013, 8, 18), mats.polishedBrassMat);
    nagaCoil.rotation.x = Math.PI * 0.5;
    nagaCoil.position.set(0, 0.188, shrineZ);

    const nagaSpineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.188, shrineZ - 0.065),
      new THREE.Vector3(0, 0.315, shrineZ - 0.075),
      new THREE.Vector3(0, 0.440, shrineZ - 0.045),
      new THREE.Vector3(0, 0.482, shrineZ + 0.008),
    ]);
    const nagaSpine = new THREE.Mesh(
      new THREE.TubeGeometry(nagaSpineCurve, 14, 0.016, 8, false),
      mats.burnishedGoldMat,
    );

    const nagaHood = new THREE.Mesh(new THREE.SphereGeometry(0.066, 12, 10), mats.burnishedGoldMat);
    nagaHood.scale.set(1.25, 0.65, 0.42);
    nagaHood.rotation.x = 0.45;
    nagaHood.position.set(0, 0.478, shrineZ + 0.008);

    for (let h = -2; h <= 2; h++) {
      const cobraHead = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 6), mats.burnishedGoldMat);
      cobraHead.scale.set(0.85, 0.75, 1.35);
      cobraHead.position.set(h * 0.025, 0.495 - Math.abs(h) * 0.008, shrineZ + 0.032 - Math.abs(h) * 0.006);
      nGrp.add(cobraHead);
    }
    nGrp.add(peeth, peethRim, spout, lingam, tilakGem, nagaCoil, nagaSpine, nagaHood);

    // Traditional Standing Brass Sukunda / Diyo Oil Lamp Seated Cleanly in Front on Sill
    if (opts.hasDiyoFlame) {
      const diyoFootPts = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.038, 0.0),
        new THREE.Vector2(0.022, 0.020),
        new THREE.Vector2(0.013, 0.044),
        new THREE.Vector2(0.036, 0.068),
        new THREE.Vector2(0.032, 0.078),
        new THREE.Vector2(0.0, 0.078),
      ];
      const diyoFootGeo = weldLatheSeamNormals(new THREE.LatheGeometry(diyoFootPts, 14), 14);
      const diyoFoot = new THREE.Mesh(diyoFootGeo, mats.polishedBrassMat);
      diyoFoot.position.set(0, 0.065, 0.845);

      const flameRig = createRealisticDiyoFireRig({
        flameRadius: 0.015,
        flameHeight: 0.072,
        includeGheeBowlRadius: 0.026,
        haloScale: 0.60,
        wickLeanZ: 0.05,
      });
      flameRig.position.set(0, 0.141, 0.845);
      nGrp.add(diyoFoot, flameRig);
    }
  } else {
    // Carved 45° Diagonal Tikijhya Lattice Grille + Upper Lotus Medallion + Sill Kalash
    const latW = 0.44;
    const latH = 0.76;
    const latCy = 0.50;
    const centerBar = new THREE.Mesh(new THREE.BoxGeometry(0.032, latH, 0.032), mats.carvedTimberMat);
    centerBar.position.set(0, latCy, 0.618);
    const midTransom = new THREE.Mesh(new THREE.BoxGeometry(latW, 0.032, 0.032), mats.carvedTimberMat);
    midTransom.position.set(0, latCy, 0.618);
    nGrp.add(centerBar, midTransom);

    const hh = latH * 0.46;
    const hw = latW * 0.46;
    for (const dir of [-1, 1] as const) {
      for (let c = -(hw + hh); c <= hw + hh; c += 0.115) {
        const u0 = Math.max(-hw, Math.min((-hh - c) * dir, (hh - c) * dir));
        const u1 = Math.min(hw, Math.max((-hh - c) * dir, (hh - c) * dir));
        if (u1 - u0 < 0.06) continue;
        const uMid = (u0 + u1) * 0.5;
        const yMid = dir * uMid + c;
        const bar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0085, 0.0085, (u1 - u0) * Math.SQRT2 - 0.01, 5),
          mats.carvedTimberMat,
        );
        bar.position.set(uMid, latCy + yMid, 0.614);
        bar.rotation.z = dir * Math.PI * 0.25;
        nGrp.add(bar);
      }
    }

    // Upper Trefoil Lotus Medallion
    const medRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.014, 8, 18), mats.burnishedGoldMat);
    medRing.position.set(0, 0.99, 0.625);
    const medBoss = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), mats.burnishedGoldMat);
    medBoss.scale.set(1, 1, 0.5);
    medBoss.position.set(0, 0.99, 0.628);
    nGrp.add(medRing, medBoss);
    for (let p = 0; p < 8; p++) {
      const a = (p / 8) * Math.PI * 2;
      const pet = new THREE.Mesh(opts.petalGeo, mats.polishedBrassMat);
      pet.scale.set(0.55, 0.55, 0.6);
      pet.position.set(Math.sin(a) * 0.048, 0.99 + Math.cos(a) * 0.048, 0.626);
      pet.rotation.z = -a;
      nGrp.add(pet);
    }

    // Turned Brass Poorna-Kalash Pitcher on Rear Sill
    const sillKalashPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.052, 0.0),
      new THREE.Vector2(0.040, 0.022),
      new THREE.Vector2(0.078, 0.075),
      new THREE.Vector2(0.072, 0.115),
      new THREE.Vector2(0.030, 0.148),
      new THREE.Vector2(0.052, 0.172),
      new THREE.Vector2(0.022, 0.220),
      new THREE.Vector2(0.0, 0.238),
    ];
    const sillKalashGeo = weldLatheSeamNormals(new THREE.LatheGeometry(sillKalashPts, 14), 14);
    const sillKalash = new THREE.Mesh(sillKalashGeo, mats.burnishedGoldMat);
    sillKalash.position.set(0, 0.065, 0.685);
    nGrp.add(sillKalash);
  }

  nGrp.userData.nonCollidable = true;
  return nGrp;
}

/**
 * Recursively marks every descendant nonCollidable (and optionally noMerge) for clean physics & rendering.
 */
function markTreeFlags(root: THREE.Object3D, opts: { nonCollidable?: boolean; noMerge?: boolean }): void {
  root.traverse((obj) => {
    if (opts.nonCollidable) obj.userData.nonCollidable = true;
    if (opts.noMerge) obj.userData.noMerge = true;
  });
}

/**
 * Builds the Grand Multi-Tiered Newari Mahadev Temple Entrance Gateway (Torana Maha-Dwar)
 * for the Pumdikot complex:
 * - Twin two-tier copper-roofed masonry gatehouse towers with cusped Shiva Lingam / Vasuki Naga
 *   sanctum shrines, Tikijhya lattice windows, carved Tunal struts, Kinkini bells & Kalash Gajurs
 * - Monolithic chiseled Guardian Simha stone lions & ornate brass Poorna-Kalash vessels
 * - Overhead 5-lobed cusped Torana archway, twin garland swags & articulated Panchadhatu bell
 * - Triple-framed heritage signboard pavilion crowned by a swept copper canopy, sculpted 3D Makara
 *   ridge terminals, and a forged golden Trishul, Damaru & silver Crescent Moon
 * - Forged crimson & gold double gate leaves hinged cleanly into the inner courtyard (zero clipping)
 * - Approach Chaitya-Dipa stone & filigree-bronze pagoda lanterns
 */
export function buildDetailedPumdikotEntranceGate(
  mats: PumdikotPbrMaterials,
  opts: {
    southGateLocalZ: number;
    southGateOpenHalfX: number;
  },
  beaconLights: THREE.PointLight[],
  animatedNodes: THREE.Object3D[],
): THREE.Group {
  const gateGroup = new THREE.Group();
  gateGroup.name = 'PumdikotGrandEntranceGate';
  gateGroup.position.set(0, 0, opts.southGateLocalZ);

  const openHalf = opts.southGateOpenHalfX; // 3.40m
  const pierX = openHalf + 0.58; // ±3.98m
  const pierClearSpan = openHalf * 2; // 6.80m

  const gateGajurGeo = createPillarKalashGajurGeo();
  const bellGeo = createCornerKinkiniBellGeo();
  const spearTallGeo = createSpearheadFinialGeo(true);
  const spearShortGeo = createSpearheadFinialGeo(false);
  const collarGeo = createPicketBronzeCollarGeo();
  const floralGeos = getFloralBlossomGeos();
  const flameGeo = createNewariFlameGeo(0.145, 0.056, 0.022);
  const lotusPetalGeo = createSculptedLotusPetalGeo(0.105, 0.064, 0.020);
  const crescentMoonGeo = createCrescentMoonGeo(0.185, 0.022);
  const forgedBladeGeo = createForgedTrishulBladeGeo(0.56, 0.24, 0.026);

  const pierNicheFrameGeo = createCuspedNicheFrameGeo(0.76, 1.38, 0.46, 1.08, 0.085);
  const clerestoryWindowGeo = createCuspedNicheFrameGeo(0.54, 0.50, 0.34, 0.34, 0.045);

  const sideColPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.042, 0.0),
    new THREE.Vector2(0.044, 0.03),
    new THREE.Vector2(0.030, 0.07),
    new THREE.Vector2(0.045, 0.12),
    new THREE.Vector2(0.028, 0.17),
    new THREE.Vector2(0.026, 0.54),
    new THREE.Vector2(0.042, 0.59),
    new THREE.Vector2(0.026, 0.64),
    new THREE.Vector2(0.026, 0.86),
    new THREE.Vector2(0.046, 0.92),
    new THREE.Vector2(0.042, 0.96),
    new THREE.Vector2(0.0, 0.96),
  ];
  const sideColGeo = weldLatheSeamNormals(new THREE.LatheGeometry(sideColPts, 14), 14);

  const marigoldsGoldMat = mats.marigoldMat;
  const marigoldsCrimsonMat = mats.crimsonGateMat;

  // =========================================================================
  // 1. TWIN TWO-TIER NEWARI MASONRY GATEHOUSE TOWERS (x = ±3.98m)
  // =========================================================================
  for (const sx of [-1, 1] as const) {
    const px = sx * pierX;
    const tower = new THREE.Group();
    tower.position.set(px, 0, 0);

    // A. Stepped Basalt & Granite Pitha Foundation Plinth (y = 0 .. 0.60, plinth1 top flush at plazaY = 0.282)
    const plinth1 = new THREE.Mesh(createUvScaledBox(1.50, 0.282, 1.46, 0.9, 0.5), mats.blackBasaltMat);
    plinth1.position.y = 0.141;
    plinth1.receiveShadow = true;

    const plinth2 = new THREE.Mesh(createUvScaledBox(1.32, 0.18, 1.36, 0.9, 0.5), mats.graniteCurbMat);
    plinth2.position.y = 0.372;
    plinth2.receiveShadow = true;

    const plinth3 = new THREE.Mesh(createUvScaledBox(1.26, 0.14, 1.30, 0.9, 0.4), mats.honedSandstoneMat);
    plinth3.position.y = 0.532;
    plinth3.receiveShadow = true;

    for (const cx of [-1, 1]) {
      for (const cz of [-1, 1]) {
        const stud = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 6), mats.polishedBrassMat);
        stud.position.set(cx * 0.62, 0.53, cz * 0.64);
        tower.add(stud);
      }
    }

    // B. Articulated Dachi-Appa Brick Pier Core + Corner Honed Stone Pilasters (y = 0.60 .. 4.54)
    const pierCore = new THREE.Mesh(createUvScaledBox(1.16, 3.94, 1.18, 0.95, 1.15), mats.dachiAppaBrickMat);
    pierCore.position.y = 2.57;
    pierCore.castShadow = true;
    pierCore.receiveShadow = true;

    for (const cx of [-1, 1]) {
      for (const cz of [-1, 1]) {
        const quoin = new THREE.Mesh(
          createUvScaledBox(0.18, 3.88, 0.18, 0.7, 1.2),
          mats.honedSandstoneMat,
        );
        quoin.position.set(cx * 0.52, 2.54, cz * 0.53);
        quoin.castShadow = true;
        tower.add(quoin);
      }
    }

    // Mid-shaft granite belt molding & brass waist band
    const beltStone = new THREE.Mesh(createUvScaledBox(1.26, 0.14, 1.28, 0.9, 0.4), mats.graniteCurbMat);
    beltStone.position.y = 1.46;
    const beltBrass = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.036, 1.30), mats.burnishedGoldMat);
    beltBrass.position.y = 1.54;

    // C. Deep 3-Lobed Cusped Sacred Niches on South (+Z), North (-Z), and Inner (-sx X) Faces
    const nicheFaces: Array<{ rotY: number; hasLingamShrine: boolean; hasDiyoFlame: boolean }> = [
      { rotY: 0, hasLingamShrine: true, hasDiyoFlame: true },
      { rotY: Math.PI, hasLingamShrine: false, hasDiyoFlame: false },
      { rotY: sx > 0 ? -Math.PI * 0.5 : Math.PI * 0.5, hasLingamShrine: true, hasDiyoFlame: true },
    ];
    for (const nf of nicheFaces) {
      const niche = buildTowerSacredNiche(mats, {
        hasLingamShrine: nf.hasLingamShrine,
        hasDiyoFlame: nf.hasDiyoFlame,
        nicheFrameGeo: pierNicheFrameGeo,
        sideColGeo,
        gajurGeo: gateGajurGeo,
        petalGeo: lotusPetalGeo,
        flameGeo,
      });
      niche.rotation.y = nf.rotY;
      niche.position.y = 1.76;
      tower.add(niche);
    }

    // D. Carved Timber Necking, 16 Angled Tunal Brackets & Tier-1 Wide Copper Pagoda Roof
    const timberFrieze = new THREE.Mesh(createUvScaledBox(1.26, 0.16, 1.28, 0.9, 0.5), mats.carvedTimberMat);
    timberFrieze.position.y = 4.46;
    const soffitCollar = new THREE.Mesh(new THREE.BoxGeometry(1.40, 0.10, 1.42), mats.carvedTimberMat);
    soffitCollar.position.y = 4.59;
    const whitePlasterBand = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.12, 1.36), mats.whitePlasterMat);
    whitePlasterBand.position.y = 4.34;

    for (let side = 0; side < 4; side++) {
      const sRot = side * Math.PI * 0.5;
      for (const offset of [-0.42, -0.14, 0.14, 0.42]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.46, 0.085), mats.carvedTimberMat);
        strut.rotation.set(-0.56, sRot, 0, 'YXZ');
        const sinS = Math.sin(sRot);
        const cosS = Math.cos(sRot);
        strut.position.set(offset * cosS + 0.68 * sinS, 4.40, -offset * sinS + 0.68 * cosS);
        strut.userData.nonCollidable = true;
        tower.add(strut);
      }
    }

    const tier1Roof = new THREE.Mesh(
      createSquareConcavePagodaCapGeo(0.94, 0.42, 0.52, 0.10, 10),
      mats.copperMat,
    );
    tier1Roof.position.y = 4.64;
    tier1Roof.castShadow = true;

    for (const cx of [-1, 1]) {
      for (const cz of [-1, 1]) {
        const bell1 = new THREE.Mesh(bellGeo, mats.polishedBrassMat);
        bell1.scale.setScalar(1.28);
        bell1.position.set(cx * 0.84, 4.62, cz * 0.84);
        bell1.userData.nonCollidable = true;
        tower.add(bell1);
      }
    }

    // E. Clerestory Lantern Neck with True Carved Diagonal Tikijhya Lattice Windows (y = 5.14 .. 5.78)
    const lanternCore = new THREE.Mesh(createUvScaledBox(0.82, 0.64, 0.82, 0.8, 0.8), mats.dachiAppaBrickMat);
    lanternCore.position.y = 5.46;
    lanternCore.castShadow = true;

    const lanternSill = new THREE.Mesh(new THREE.BoxGeometry(0.90, 0.08, 0.90), mats.whitePlasterMat);
    lanternSill.position.y = 5.18;
    const lanternCornice = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.10, 0.92), mats.carvedTimberMat);
    lanternCornice.position.y = 5.78;

    for (let side = 0; side < 4; side++) {
      const sRot = side * Math.PI * 0.5;
      const winGrp = new THREE.Group();
      winGrp.rotation.y = sRot;

      const winFrame = new THREE.Mesh(clerestoryWindowGeo, mats.carvedTimberMat);
      winFrame.position.set(0, 5.23, 0.42);
      const latticeBack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.025), mats.nicheBackstoneMat);
      latticeBack.position.set(0, 5.45, 0.405);
      winGrp.add(winFrame, latticeBack);

      for (const dir of [-1, 1] as const) {
        for (const c of [-0.11, 0, 0.11]) {
          const bar = new THREE.Mesh(
            new THREE.CylinderGeometry(0.007, 0.007, 0.34 - Math.abs(c) * 1.1, 5),
            mats.carvedTimberMat,
          );
          bar.position.set(c * 0.5, 5.45 + dir * c * 0.5, 0.422);
          bar.rotation.z = dir * Math.PI * 0.25;
          winGrp.add(bar);
        }
      }
      const winBoss = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), mats.burnishedGoldMat);
      winBoss.scale.set(1, 1, 0.55);
      winBoss.position.set(0, 5.45, 0.426);
      winGrp.add(winBoss);
      tower.add(winGrp);
    }
    for (const cx of [-1, 1]) {
      for (const cz of [-1, 1]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.60, 8), mats.burnishedGoldMat);
        col.position.set(cx * 0.43, 5.48, cz * 0.43);
        tower.add(col);
      }
    }

    // F. Tier-2 Upper Swept Copper Pagoda Roof + Golden Kalash-Chhatra Gajur Spire
    const tier2Roof = new THREE.Mesh(
      createSquareConcavePagodaCapGeo(0.68, 0.14, 0.42, 0.08, 8),
      mats.copperMat,
    );
    tier2Roof.position.y = 5.82;
    tier2Roof.castShadow = true;

    for (const cx of [-1, 1]) {
      for (const cz of [-1, 1]) {
        const bell2 = new THREE.Mesh(bellGeo, mats.polishedBrassMat);
        bell2.scale.setScalar(1.02);
        bell2.position.set(cx * 0.60, 5.80, cz * 0.60);
        bell2.userData.nonCollidable = true;
        tower.add(bell2);
      }
    }

    const pierGajur = new THREE.Mesh(gateGajurGeo, mats.burnishedGoldMat);
    pierGajur.scale.setScalar(1.85);
    pierGajur.position.y = 6.23;
    pierGajur.castShadow = true;

    // G. Seamless Shoulder Connector Bridging Pier to Perimeter Fence Link (±4.65m)
    const shoulderWall = new THREE.Mesh(createUvScaledBox(0.20, 2.46, 1.06, 0.8, 0.8), mats.dachiAppaBrickMat);
    shoulderWall.position.set(sx * 0.61, 1.23, 0);
    shoulderWall.castShadow = true;
    shoulderWall.receiveShadow = true;
    const shoulderPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.32, 1.24), mats.blackBasaltMat);
    shoulderPlinth.position.set(sx * 0.61, 0.16, 0);

    // H. Carved Basalt & Iron Gate Hinge Jamb Post Seated Flush on Tower Plinth1 (z = -0.56)
    const hingeJamb = new THREE.Mesh(createUvScaledBox(0.14, 2.58, 0.16, 0.4, 0.9), mats.graniteCurbMat);
    hingeJamb.position.set(-sx * 0.63, 1.572, -0.56);
    hingeJamb.castShadow = true;
    const jambCap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.20), mats.blackBasaltMat);
    jambCap.position.set(-sx * 0.63, 2.88, -0.56);

    tower.add(
      plinth1,
      plinth2,
      plinth3,
      pierCore,
      beltStone,
      beltBrass,
      timberFrieze,
      soffitCollar,
      whitePlasterBand,
      tier1Roof,
      lanternCore,
      lanternSill,
      lanternCornice,
      tier2Roof,
      pierGajur,
      shoulderWall,
      shoulderPlinth,
      hingeJamb,
      jambCap,
    );
    gateGroup.add(tower);

    // I. Sculpted Guardian Simha Stone Lions & Ceremonial Brass Poorna-Kalash Vessels (well separated!)
    const lion = buildSculptedGuardianLion(mats, sx);
    lion.name = sx < 0 ? 'PumdikotGateGuardianLionWest' : 'PumdikotGateGuardianLionEast';
    lion.position.set(px + sx * 0.48, 0, 1.48);
    lion.rotation.y = -sx * 0.12;
    gateGroup.add(lion);

    const kalash = buildGateBrassKalash(mats, lotusPetalGeo);
    kalash.name = sx < 0 ? 'PumdikotGateKalashWest' : 'PumdikotGateKalashEast';
    kalash.position.set(px - sx * 0.48, 0, 1.06);
    gateGroup.add(kalash);

    // Warm golden sanctuary & gateway illumination per tower
    const nicheGlow = new THREE.PointLight(0xffb44c, 2.1, 16, 1.45);
    nicheGlow.position.set(px, 2.45, 1.18);
    nicheGlow.userData.intensityScale = 1.55;
    gateGroup.add(nicheGlow);
    beaconLights.push(nicheGlow);
  }

  // =========================================================================
  // 2. CUSPED NEWARI TORANA ARCHWAY, TWIN GARLAND SWAGS & SWAYING BRONZE BELL
  // =========================================================================
  const archSpandrel = new THREE.Mesh(
    createCuspedGateArchGeo(pierClearSpan + 0.08, 1.18, 0.84, 0.44),
    mats.crimsonGateMat,
  );
  archSpandrel.position.set(0, 3.66, 0);
  archSpandrel.castShadow = true;
  archSpandrel.userData.nonCollidable = true;
  gateGroup.add(archSpandrel);

  const archInnerRim = new THREE.Mesh(
    createCuspedGateArchGeo(pierClearSpan + 0.02, 1.06, 0.78, 0.52),
    mats.honedSandstoneMat,
  );
  archInnerRim.position.set(0, 3.68, 0);
  archInnerRim.userData.nonCollidable = true;
  gateGroup.add(archInnerRim);

  // Keystone Sculpted Golden Chepu / Kirtimukha Boss Seated Strictly Inside Upper Spandrel (y = 4.65)
  for (const sz of [-1, 1] as const) {
    const keystoneRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.024, 8, 18), mats.burnishedGoldMat);
    keystoneRing.position.set(0, 4.65, sz * 0.27);
    keystoneRing.userData.nonCollidable = true;

    const keystoneBoss = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), mats.polishedBrassMat);
    keystoneBoss.scale.set(1.08, 1.0, 0.48);
    keystoneBoss.position.set(0, 4.65, sz * 0.28);
    keystoneBoss.userData.nonCollidable = true;

    const crownCrest = new THREE.Mesh(flameGeo, mats.burnishedGoldMat);
    crownCrest.scale.set(0.85, 0.82, 0.7);
    crownCrest.position.set(0, 4.74, sz * 0.285);
    crownCrest.userData.nonCollidable = true;

    gateGroup.add(keystoneRing, keystoneBoss, crownCrest);
    for (let p = 0; p < 8; p++) {
      const a = (p / 8) * Math.PI * 2;
      const pet = new THREE.Mesh(lotusPetalGeo, mats.burnishedGoldMat);
      pet.scale.set(0.75, 0.75, 0.7);
      pet.position.set(Math.sin(a) * 0.085, 4.65 + Math.cos(a) * 0.085, sz * 0.275);
      pet.rotation.z = -a;
      pet.userData.nonCollidable = true;
      gateGroup.add(pet);
    }
  }

  // Sculpted 8-petal Brass Lotus Medallions Flanking the Arch Spandrels
  for (const rx of [-2.85, -2.15, 2.15, 2.85]) {
    for (const sz of [-1, 1] as const) {
      const med = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.026, 8, 16), mats.burnishedGoldMat);
      med.position.set(rx, 4.52, sz * 0.265);
      med.userData.nonCollidable = true;
      const boss = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 8), mats.polishedBrassMat);
      boss.scale.set(1, 1, 0.48);
      boss.position.set(rx, 4.52, sz * 0.275);
      boss.userData.nonCollidable = true;
      gateGroup.add(med, boss);
    }
  }

  // Twin Festive Sayapatri Marigold & Bel-Leaf Garland Swags (split cleanly around central bell bracket!)
  for (const sx of [-1, 1] as const) {
    const startX = sx * 0.34;
    const endX = sx * (openHalf - 0.08);
    const garlandPts: THREE.Vector3[] = [];
    const swagSteps = 12;
    for (let i = 0; i <= swagSteps; i++) {
      const t = i / swagSteps;
      const x = THREE.MathUtils.lerp(startX, endX, t);
      const sag = Math.sin(t * Math.PI) * 0.50;
      const y = 4.44 - sag;
      garlandPts.push(new THREE.Vector3(x, y, 0.30));
    }
    const swagCurve = new THREE.CatmullRomCurve3(garlandPts);
    const swagCord = new THREE.Mesh(
      new THREE.TubeGeometry(swagCurve, 20, 0.022, 6, false),
      mats.belLeafMat,
    );
    swagCord.userData.nonCollidable = true;
    gateGroup.add(swagCord);

    // Anchor brass clasp rosettes at both ends of swag
    for (const ax of [startX, endX]) {
      const clasp = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), mats.burnishedGoldMat);
      clasp.scale.set(1, 1, 0.55);
      clasp.position.set(ax, 4.44, 0.30);
      clasp.userData.nonCollidable = true;
      gateGroup.add(clasp);
    }

    for (let i = 1; i < swagSteps; i++) {
      const t = i / swagSteps;
      const p = swagCurve.getPointAt(t);
      const flower = new THREE.Mesh(
        floralGeos.marigoldHeadGeo,
        i % 3 === 0 ? marigoldsCrimsonMat : marigoldsGoldMat,
      );
      flower.scale.setScalar(3.15);
      flower.position.set(p.x, p.y, 0.30);
      flower.rotation.x = Math.PI * 0.45;
      flower.userData.nonCollidable = true;
      gateGroup.add(flower);

      // Fresh Bel/Ashoka leaf pairs tucked behind marigold blossoms
      for (const lz of [-1, 1]) {
        const leaf = new THREE.Mesh(lotusPetalGeo, mats.belLeafMat);
        leaf.scale.set(0.85, 0.85, 0.65);
        leaf.position.set(p.x + lz * 0.045, p.y - 0.015, 0.288);
        leaf.rotation.z = lz * 0.72 + Math.PI * 0.5;
        leaf.userData.nonCollidable = true;
        gateGroup.add(leaf);
      }

      if (i % 4 === 0) {
        const gBell = new THREE.Mesh(bellGeo, mats.polishedBrassMat);
        gBell.scale.setScalar(1.05);
        gBell.position.set(p.x, p.y - 0.11, 0.30);
        gBell.userData.nonCollidable = true;
        gateGroup.add(gBell);
      }
    }
  }

  // Gently Swaying Articulated Panchadhatu Temple Bell Suspended Cleanly from Arch Apex
  const gateBellRoot = new THREE.Group();
  gateBellRoot.position.set(0, 4.46, 0);
  gateBellRoot.userData.noMerge = true;
  gateBellRoot.userData.nonCollidable = true;

  // Forged Clevis Bracket & 3 Interlocking Chain Links
  const clevisPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.105, 0.04, 12), mats.wroughtIronMat);
  clevisPlate.position.y = -0.02;
  const clevisLoop = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.012, 8, 14), mats.wroughtIronMat);
  clevisLoop.position.y = -0.055;
  gateBellRoot.add(clevisPlate, clevisLoop);

  for (let l = 0; l < 3; l++) {
    const link = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.010, 6, 12), mats.polishedBrassMat);
    link.position.y = -0.10 - l * 0.052;
    link.rotation.y = (l % 2) * (Math.PI * 0.5);
    gateBellRoot.add(link);
  }

  const bellSwing = new THREE.Group();
  bellSwing.position.y = -0.24;
  const bellProfile = [
    new THREE.Vector2(0.0, -0.06),
    new THREE.Vector2(0.115, -0.105),
    new THREE.Vector2(0.155, -0.225),
    new THREE.Vector2(0.225, -0.365),
    new THREE.Vector2(0.248, -0.378),
    new THREE.Vector2(0.262, -0.358),
    new THREE.Vector2(0.235, -0.325),
    new THREE.Vector2(0.185, -0.225),
    new THREE.Vector2(0.138, -0.105),
    new THREE.Vector2(0.082, -0.025),
    new THREE.Vector2(0.0, 0.0),
  ];
  const gateBellGeo = weldLatheSeamNormals(new THREE.LatheGeometry(bellProfile, 22), 22);
  const gateBellBody = new THREE.Mesh(gateBellGeo, mats.polishedBrassMat);
  gateBellBody.castShadow = true;

  // Bell Crown Ring, Waist Relief Bands & Lotus Shoulder Cap
  const bellCrownRing = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 8, 14), mats.burnishedGoldMat);
  bellCrownRing.position.y = 0.015;
  const waistRib1 = new THREE.Mesh(new THREE.TorusGeometry(0.152, 0.011, 8, 22), mats.burnishedGoldMat);
  waistRib1.rotation.x = Math.PI * 0.5;
  waistRib1.position.y = -0.145;
  const waistRib2 = new THREE.Mesh(new THREE.TorusGeometry(0.212, 0.012, 8, 22), mats.burnishedGoldMat);
  waistRib2.rotation.x = Math.PI * 0.5;
  waistRib2.position.y = -0.285;
  const gateClapper = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), mats.burnishedGoldMat);
  gateClapper.position.y = -0.368;
  bellSwing.add(gateBellBody, bellCrownRing, waistRib1, waistRib2, gateClapper);

  for (let p = 0; p < 8; p++) {
    const a = (p / 8) * Math.PI * 2;
    const pet = new THREE.Mesh(lotusPetalGeo, mats.burnishedGoldMat);
    pet.scale.set(0.75, 0.72, 0.7);
    pet.position.set(Math.sin(a) * 0.095, -0.078, Math.cos(a) * 0.095);
    pet.rotation.order = 'YXZ';
    pet.rotation.y = a;
    pet.rotation.x = 2.05;
    bellSwing.add(pet);
  }

  gateBellRoot.add(bellSwing);
  gateBellRoot.userData.onEnvironmentUpdate = (env: { elapsed: number }) => {
    bellSwing.rotation.z = Math.sin(env.elapsed * 1.65) * 0.042;
    bellSwing.rotation.x = Math.cos(env.elapsed * 1.15) * 0.025;
  };
  animatedNodes.push(gateBellRoot);
  gateGroup.add(gateBellRoot);

  // =========================================================================
  // 3. MULTILAYERED ENTABLATURE BEAM, SIGNBOARD PAVILION & TRI-GAJUR ROOF
  // =========================================================================
  const mainLintel = new THREE.Mesh(
    createUvScaledBox(pierClearSpan + 0.36, 0.40, 0.78, 1.4, 0.6),
    mats.carvedTimberMat,
  );
  mainLintel.position.set(0, 4.94, 0);
  mainLintel.castShadow = true;
  mainLintel.userData.nonCollidable = true;

  const crimsonTrimBeam = new THREE.Mesh(
    new THREE.BoxGeometry(pierClearSpan + 0.20, 0.16, 0.84),
    mats.crimsonGateMat,
  );
  crimsonTrimBeam.position.set(0, 5.20, 0);
  crimsonTrimBeam.userData.nonCollidable = true;

  const goldMoldingBeam = new THREE.Mesh(
    new THREE.BoxGeometry(pierClearSpan + 0.12, 0.06, 0.88),
    mats.burnishedGoldMat,
  );
  goldMoldingBeam.position.set(0, 5.31, 0);
  goldMoldingBeam.userData.nonCollidable = true;

  gateGroup.add(mainLintel, crimsonTrimBeam, goldMoldingBeam);

  // 22 Projecting Newari Dhalin rafter dentils along front & back architrave
  for (let i = -5; i <= 5; i++) {
    const rx = i * 0.56;
    for (const sz of [-1, 1] as const) {
      const dentil = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.20), mats.carvedTimberMat);
      dentil.position.set(rx, 4.86, sz * 0.44);
      dentil.userData.nonCollidable = true;
      gateGroup.add(dentil);
    }
  }

  // Ornate Recessed Signboard Pavilion Frame + Flanking Fluted Gold Colonnettes (y = 5.34 .. 7.36)
  const signBacking = new THREE.Mesh(new THREE.BoxGeometry(6.64, 2.02, 0.44), mats.crimsonGateMat);
  signBacking.position.set(0, 6.35, 0);
  signBacking.castShadow = true;
  signBacking.userData.nonCollidable = true;

  const signGoldFrame = new THREE.Mesh(new THREE.BoxGeometry(6.48, 1.92, 0.48), mats.burnishedGoldMat);
  signGoldFrame.position.set(0, 6.35, 0);
  signGoldFrame.userData.nonCollidable = true;

  const signTimberFrame = new THREE.Mesh(new THREE.BoxGeometry(6.36, 1.84, 0.50), mats.carvedTimberMat);
  signTimberFrame.position.set(0, 6.35, 0);
  signTimberFrame.userData.nonCollidable = true;

  const signFront = new THREE.Mesh(new THREE.PlaneGeometry(6.22, 1.74), mats.signboardMat);
  signFront.position.set(0, 6.35, 0.26);
  signFront.userData.nonCollidable = true;

  const signBack = new THREE.Mesh(new THREE.PlaneGeometry(6.22, 1.74), mats.signboardMat);
  signBack.rotation.y = Math.PI;
  signBack.position.set(0, 6.35, -0.26);
  signBack.userData.nonCollidable = true;
  gateGroup.add(signBacking, signGoldFrame, signTimberFrame, signFront, signBack);

  for (const sx of [-1, 1] as const) {
    const sideCol = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.125, 2.04, 12), mats.burnishedGoldMat);
    sideCol.position.set(sx * 3.36, 6.35, 0);
    sideCol.userData.nonCollidable = true;

    const colCap = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.10, 0.52), mats.carvedTimberMat);
    colCap.position.set(sx * 3.36, 7.31, 0);
    colCap.userData.nonCollidable = true;
    gateGroup.add(sideCol, colCap);
  }

  // Angled Carved Tunal Struts Supporting the Overhanging Pagoda Canopy Roof
  for (let i = -4; i <= 4; i++) {
    const tx = i * 0.72;
    for (const sz of [-1, 1] as const) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.50, 0.10), mats.carvedTimberMat);
      strut.rotation.x = -sz * 0.56;
      strut.position.set(tx, 7.22, sz * 0.54);
      strut.userData.nonCollidable = true;
      gateGroup.add(strut);
    }
  }

  // Warm Brass Cornice Downlights Washing the Heritage Signboard
  for (const lx of [-2.0, 2.0]) {
    for (const sz of [-1, 1] as const) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.36), mats.wroughtIronMat);
      arm.position.set(lx, 7.28, sz * 0.42);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.12, 10), mats.polishedBrassMat);
      shade.position.set(lx, 7.22, sz * 0.58);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), mats.warmLampMat);
      bulb.position.set(lx, 7.17, sz * 0.58);
      bulb.userData.nonCollidable = true;
      gateGroup.add(arm, shade, bulb);
    }
  }
  const signLight = new THREE.PointLight(0xffcf78, 1.8, 14, 1.5);
  signLight.position.set(0, 6.85, 1.45);
  signLight.userData.intensityScale = 1.45;
  gateGroup.add(signLight);
  beaconLights.push(signLight);

  // C. Sweeping Rectangular Hammered-Copper Pagoda Canopy Roof + Stepped Ridge + Makara Terminals + Trishul
  const crownWoodSeat = new THREE.Mesh(
    createUvScaledBox(6.82, 0.14, 1.08, 1.5, 0.5),
    mats.carvedTimberMat,
  );
  crownWoodSeat.position.set(0, 7.37, 0);
  crownWoodSeat.userData.nonCollidable = true;

  const crownRoof = new THREE.Mesh(
    createRectangularConcavePagodaRoofGeo(3.62, 1.18, 2.75, 0.18, 0.92, 0.15, 16, 6),
    mats.copperMat,
  );
  crownRoof.position.set(0, 7.42, 0);
  crownRoof.castShadow = true;
  crownRoof.userData.nonCollidable = true;

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const roofBell = new THREE.Mesh(bellGeo, mats.polishedBrassMat);
      roofBell.scale.setScalar(1.42);
      roofBell.position.set(sx * 3.44, 7.42, sz * 1.06);
      roofBell.userData.nonCollidable = true;
      gateGroup.add(roofBell);
    }
  }

  // Molded 3-Step Golden Dhwaja-Patti Ridge Spine & Lotus Crest Buds (y = 8.34 .. 8.52)
  const ridgeBase = new THREE.Mesh(new THREE.BoxGeometry(5.54, 0.10, 0.34), mats.polishedBrassMat);
  ridgeBase.position.set(0, 8.37, 0);
  ridgeBase.userData.nonCollidable = true;

  const ridgeCrest = new THREE.Mesh(new THREE.BoxGeometry(5.38, 0.08, 0.22), mats.burnishedGoldMat);
  ridgeCrest.position.set(0, 8.45, 0);
  ridgeCrest.userData.nonCollidable = true;

  const ridgeBead = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 5.28, 10), mats.burnishedGoldMat);
  ridgeBead.rotation.z = Math.PI * 0.5;
  ridgeBead.position.set(0, 8.51, 0);
  ridgeBead.userData.nonCollidable = true;
  gateGroup.add(crownWoodSeat, crownRoof, ridgeBase, ridgeCrest, ridgeBead);

  // Ornamental Cast-Gold Ridge Lotus Crest Buds along Dhwaja-Patti
  for (const rx of [-2.25, -1.0, 1.0, 2.25]) {
    const bud = new THREE.Mesh(flameGeo, mats.burnishedGoldMat);
    bud.scale.set(0.85, 1.0, 0.85);
    bud.position.set(rx, 8.53, 0);
    bud.userData.nonCollidable = true;
    gateGroup.add(bud);
  }

  // Sculpted 3D Golden Makara Sea-Dragon Terminals & Flanking Kalash Gajurs
  for (const sx of [-1, 1] as const) {
    const ridgeMakara = buildGateRidgeMakaraFinial(sx, mats, flameGeo);
    ridgeMakara.position.set(sx * 2.68, 8.35, 0);
    ridgeMakara.userData.nonCollidable = true;
    gateGroup.add(ridgeMakara);

    const sideGajur = new THREE.Mesh(gateGajurGeo, mats.burnishedGoldMat);
    sideGajur.scale.setScalar(2.1);
    sideGajur.position.set(sx * 1.62, 8.48, 0);
    sideGajur.castShadow = true;
    sideGajur.userData.nonCollidable = true;
    gateGroup.add(sideGajur);
  }

  // Grand Center Sacred Crown: Padmapitha Lotus Pedestal, Forged Golden Trishul, Sculpted Damaru & Silver Crescent Moon
  const centerCrown = new THREE.Group();
  centerCrown.position.set(0, 8.48, 0);

  const pedPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.30, 0.06),
    new THREE.Vector2(0.22, 0.12),
    new THREE.Vector2(0.25, 0.18),
    new THREE.Vector2(0.18, 0.24),
    new THREE.Vector2(0.0, 0.25),
  ];
  const centerPedGeo = weldLatheSeamNormals(new THREE.LatheGeometry(pedPts, 18), 18);
  const centerPed = new THREE.Mesh(centerPedGeo, mats.polishedBrassMat);
  centerPed.castShadow = true;
  centerCrown.add(centerPed);

  for (let p = 0; p < 12; p++) {
    const a = (p / 12) * Math.PI * 2;
    const pet = new THREE.Mesh(lotusPetalGeo, mats.burnishedGoldMat);
    pet.scale.set(1.2, 1.25, 1.1);
    pet.position.set(Math.sin(a) * 0.21, 0.11, Math.cos(a) * 0.21);
    pet.rotation.order = 'YXZ';
    pet.rotation.y = a;
    pet.rotation.x = -0.58;
    centerCrown.add(pet);
  }

  const centerShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.058, 1.32, 12), mats.burnishedGoldMat);
  centerShaft.position.y = 0.86;
  centerShaft.castShadow = true;
  centerCrown.add(centerShaft);

  for (const cy of [0.30, 0.56, 1.06, 1.28]) {
    const cRing = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.016, 8, 14), mats.polishedBrassMat);
    cRing.rotation.x = Math.PI * 0.5;
    cRing.position.y = cy;
    centerCrown.add(cRing);
  }

  // Sculpted Symmetric Silver Chandra Crescent Moon Seated Cleanly on Gold Filigree Collar (y = 1.12)
  const moonMesh = new THREE.Mesh(crescentMoonGeo, mats.silverMoonMat);
  moonMesh.position.set(0, 1.15, 0.035);
  centerCrown.add(moonMesh);

  // Forged 3-Pronged Golden Trishul Fork (y = 1.04 .. 1.98)
  const trishulHead = new THREE.Group();
  trishulHead.position.y = 1.06;
  const centerBlade = new THREE.Mesh(forgedBladeGeo, mats.burnishedGoldMat);
  centerBlade.position.y = 0.34;
  centerBlade.castShadow = true;
  trishulHead.add(
    centerBlade,
    buildSculptedTrishulWingProng(-1, mats.burnishedGoldMat, flameGeo),
    buildSculptedTrishulWingProng(1, mats.burnishedGoldMat, flameGeo),
  );
  centerCrown.add(trishulHead);

  // Turned Brass Damaru Tied Cleanly Below Fork (y = 0.78)
  const centerDamaru = buildSculptedBrassDamaru(mats, 1.35);
  centerDamaru.rotation.z = Math.PI * 0.32;
  centerDamaru.position.set(0, 0.76, 0.04);
  centerCrown.add(centerDamaru);

  // Fluttering Crimson & Saffron Silk Pataka Scarf Draped Beneath Damaru
  const silkRibbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.62, 0.03),
    new THREE.Vector3(0.16, 0.48, 0.08),
    new THREE.Vector3(0.24, 0.28, 0.12),
    new THREE.Vector3(0.20, 0.12, 0.14),
  ]);
  const silkRibbon = new THREE.Mesh(new THREE.TubeGeometry(silkRibbonCurve, 14, 0.024, 6, false), mats.saffronClothMat);
  centerCrown.add(silkRibbon);

  centerCrown.userData.nonCollidable = true;
  gateGroup.add(centerCrown);

  // =========================================================================
  // 4. FORGED CRIMSON & GOLD DOUBLE GATE LEAVES (SWUNG CLEANLY INTO COURTYARD -Z)
  // =========================================================================
  const leafWidth = 2.90;
  const gateMedalRingGeo = new THREE.TorusGeometry(0.42, 0.032, 8, 24);
  const gateMedalGoldRingGeo = new THREE.TorusGeometry(0.34, 0.022, 8, 22);
  const gateMedalInnerRingGeo = new THREE.TorusGeometry(0.22, 0.016, 6, 16);
  const gateFriezeRingGeo = new THREE.TorusGeometry(0.095, 0.016, 6, 14);
  const gateDadoStudGeo = new THREE.SphereGeometry(0.042, 8, 6);
  gateDadoStudGeo.scale(1, 1, 0.45);

  for (const sx of [-1, 1] as const) {
    const leafPivot = new THREE.Group();
    // Hinged on north-inner corner jamb (z = -0.56), swung inward (-Z courtyard) ±80° -> ZERO niche clipping!
    leafPivot.position.set(sx * (openHalf - 0.05), 0.28, -0.56);
    leafPivot.rotation.y = -sx * 1.40;

    const hingeStile = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.74, 0.11), mats.crimsonGateMat);
    hingeStile.position.set(-sx * 0.06, 1.48, 0);
    hingeStile.castShadow = true;

    const lockStile = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.16, 0.11), mats.crimsonGateMat);
    lockStile.position.set(-sx * (leafWidth - 0.06), 1.69, 0);
    lockStile.castShadow = true;

    for (const hy of [0.42, 1.48, 2.52]) {
      const hingeKnuckle = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.18, 10), mats.polishedBrassMat);
      hingeKnuckle.position.set(0, hy, 0);
      const strapPlate = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.08, 0.13), mats.wroughtIronMat);
      strapPlate.position.set(-sx * 0.22, hy, 0);
      leafPivot.add(hingeKnuckle, strapPlate);
    }

    const bottomRail = new THREE.Mesh(new THREE.BoxGeometry(leafWidth, 0.14, 0.10), mats.crimsonGateMat);
    bottomRail.position.set(-sx * leafWidth * 0.5, 0.18, 0);

    const dadoCapRail = new THREE.Mesh(new THREE.BoxGeometry(leafWidth, 0.10, 0.11), mats.crimsonGateMat);
    dadoCapRail.position.set(-sx * leafWidth * 0.5, 0.88, 0);

    const friezeLowerRail = new THREE.Mesh(new THREE.BoxGeometry(leafWidth, 0.075, 0.085), mats.crimsonGateMat);
    friezeLowerRail.position.set(-sx * leafWidth * 0.5, 1.12, 0);

    const kickPanel = new THREE.Mesh(new THREE.BoxGeometry(leafWidth - 0.22, 0.60, 0.055), mats.crimsonGateMat);
    kickPanel.position.set(-sx * leafWidth * 0.5, 0.53, 0);
    leafPivot.add(hingeStile, lockStile, bottomRail, dadoCapRail, friezeLowerRail, kickPanel);

    for (let k = 0; k < 5; k++) {
      const px = -sx * (0.38 + k * 0.53);
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.58, 0.08), mats.wroughtIronMat);
      rib.position.set(px, 0.53, 0);
      leafPivot.add(rib);
      for (const sz of [-1, 1] as const) {
        const stud = new THREE.Mesh(gateDadoStudGeo, mats.polishedBrassMat);
        stud.position.set(px, 0.53, sz * 0.045);
        leafPivot.add(stud);
      }
    }

    const archSteps = 12;
    const archPts: THREE.Vector3[] = [];
    for (let i = 0; i <= archSteps; i++) {
      const t = i / archSteps;
      const ax = -sx * (0.06 + t * (leafWidth - 0.12));
      const ay = 2.55 + Math.pow(t, 1.35) * 0.60;
      archPts.push(new THREE.Vector3(ax, ay, 0));
    }
    const topArchRail = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archPts), 18, 0.055, 8, false),
      mats.crimsonGateMat,
    );
    const subArchPts = archPts.map((p) => new THREE.Vector3(p.x, p.y - 0.24, 0));
    const subArchRail = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(subArchPts), 18, 0.036, 8, false),
      mats.wroughtIronMat,
    );
    leafPivot.add(topArchRail, subArchRail);

    const picketCount = 11;
    for (let k = 0; k < picketCount; k++) {
      const t = (k + 0.5) / picketCount;
      const px = -sx * (0.24 + t * (leafWidth - 0.48));
      const topY = 2.55 + Math.pow(t, 1.35) * 0.60;
      const barH = topY - 0.88;
      const isTall = k % 2 === 0;

      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, barH, 8), mats.crimsonGateMat);
      bar.position.set(px, 0.88 + barH * 0.5, 0);
      bar.castShadow = true;

      const collar = new THREE.Mesh(collarGeo, mats.polishedBrassMat);
      collar.position.set(px, 1.72, 0);

      const spear = new THREE.Mesh(isTall ? spearTallGeo : spearShortGeo, isTall ? mats.burnishedGoldMat : mats.polishedBrassMat);
      spear.scale.setScalar(1.18);
      spear.position.set(px, topY + 0.03, 0);

      const ringLo = new THREE.Mesh(gateFriezeRingGeo, mats.wroughtIronMat);
      ringLo.position.set(px, 1.00, 0);
      const ringHi = new THREE.Mesh(gateFriezeRingGeo, mats.wroughtIronMat);
      ringHi.position.set(px, topY - 0.12, 0);
      const bossHi = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), mats.polishedBrassMat);
      bossHi.position.set(px, topY - 0.12, 0);

      leafPivot.add(bar, collar, spear, ringLo, ringHi, bossHi);
    }

    // Grand Central Ashtadala Lotus Chakra & Forged Trishul-Damaru Medallion on Gate Leaf
    const medX = -sx * leafWidth * 0.5;
    const medY = 1.74;
    const medOuter = new THREE.Mesh(gateMedalRingGeo, mats.wroughtIronMat);
    medOuter.position.set(medX, medY, 0);
    const medGold = new THREE.Mesh(gateMedalGoldRingGeo, mats.burnishedGoldMat);
    medGold.position.set(medX, medY, 0);
    const medInner = new THREE.Mesh(gateMedalInnerRingGeo, mats.polishedBrassMat);
    medInner.position.set(medX, medY, 0);

    const medTrishulShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.80, 8), mats.burnishedGoldMat);
    medTrishulShaft.position.set(medX, medY, 0);
    const medTrishulBlade = new THREE.Mesh(forgedBladeGeo, mats.burnishedGoldMat);
    medTrishulBlade.scale.setScalar(0.36);
    medTrishulBlade.position.set(medX, medY + 0.24, 0);
    const medDamaru = buildSculptedBrassDamaru(mats, 0.65);
    medDamaru.rotation.z = Math.PI * 0.28;
    medDamaru.position.set(medX, medY - 0.06, 0);
    leafPivot.add(medOuter, medGold, medInner, medTrishulShaft, medTrishulBlade, medDamaru);

    for (const psx of [-1, 1] as const) {
      const wing = buildSculptedTrishulWingProng(psx, mats.burnishedGoldMat, flameGeo);
      wing.scale.setScalar(0.42);
      wing.position.set(medX, medY + 0.08, 0);
      leafPivot.add(wing);
    }

    for (let p = 0; p < 8; p++) {
      const ang = (p / 8) * Math.PI * 2 + Math.PI / 8;
      const petal = new THREE.Mesh(lotusPetalGeo, mats.burnishedGoldMat);
      petal.scale.set(1.0, 1.0, 0.65);
      petal.rotation.z = ang - Math.PI * 0.5;
      petal.position.set(medX + Math.cos(ang) * 0.24, medY + Math.sin(ang) * 0.24, 0);
      leafPivot.add(petal);
    }

    const handleRing = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.018, 8, 16), mats.burnishedGoldMat);
    handleRing.position.set(-sx * (leafWidth - 0.26), 1.32, 0.07);
    leafPivot.add(handleRing);

    leafPivot.userData.nonCollidable = true;
    gateGroup.add(leafPivot);
  }

  // =========================================================================
  // 5. OUTER APPROACH STONE APRON, BORDER CURBS & CHAITYA-DIPA PAGODA LANTERNS
  // =========================================================================
  const apronShape = new THREE.Shape();
  apronShape.moveTo(-1.22, -0.04);
  apronShape.lineTo(5.50, -0.04);
  apronShape.lineTo(5.45, 0.032);
  apronShape.lineTo(0.0, 0.284);
  apronShape.lineTo(-1.22, 0.284);
  apronShape.closePath();

  const apronWidth = 6.44; // |x| <= 3.22m -> cleanly clear of Kalash (3.24), Lion (4.04), Tower (3.23) & Lantern (4.31)
  const gateApronGeo = new THREE.ExtrudeGeometry(apronShape, {
    depth: apronWidth,
    bevelEnabled: false,
  });
  gateApronGeo.translate(0, 0, -apronWidth * 0.5);
  gateApronGeo.rotateY(-Math.PI * 0.5);
  gateApronGeo.computeVertexNormals();

  const gateApron = new THREE.Mesh(gateApronGeo, mats.graniteCurbMat);
  gateApron.name = 'PumdikotGateApproachApron';
  gateApron.receiveShadow = true;
  gateApron.userData.nonCollidable = true;
  gateGroup.add(gateApron);

  const cheekCurbShape = new THREE.Shape();
  cheekCurbShape.moveTo(1.38, -0.04);
  cheekCurbShape.lineTo(5.52, -0.04);
  cheekCurbShape.lineTo(5.45, 0.11);
  cheekCurbShape.lineTo(1.38, 0.33);
  cheekCurbShape.closePath();

  const cheekCurbWidth = 0.22;
  const cheekCurbGeo = new THREE.ExtrudeGeometry(cheekCurbShape, {
    depth: cheekCurbWidth,
    bevelEnabled: false,
  });
  cheekCurbGeo.translate(0, 0, -cheekCurbWidth * 0.5);
  cheekCurbGeo.rotateY(-Math.PI * 0.5);
  cheekCurbGeo.computeVertexNormals();

  for (const sx of [-1, 1] as const) {
    // Positioned at |x| = 3.345 ([3.235..3.455], z = [1.38..5.52]) -> strictly clear of gateApron, Kalash, Lion & Lantern!
    const cheekCurb = new THREE.Mesh(cheekCurbGeo, mats.graniteCurbMat);
    cheekCurb.name = sx < 0 ? 'PumdikotGateCheekCurbWest' : 'PumdikotGateCheekCurbEast';
    cheekCurb.position.set(sx * 3.345, 0, 0);
    cheekCurb.receiveShadow = true;
    cheekCurb.castShadow = true;
    cheekCurb.userData.nonCollidable = true;

    const lanternPlinth = new THREE.Mesh(createUvScaledBox(0.76, 0.30, 0.76, 0.7, 0.3), mats.blackBasaltMat);
    lanternPlinth.name = sx < 0 ? 'PumdikotGateLanternPlinthWest' : 'PumdikotGateLanternPlinthEast';
    lanternPlinth.position.set(sx * 4.72, 0.11, 5.38);
    lanternPlinth.castShadow = true;
    lanternPlinth.receiveShadow = true;
    lanternPlinth.userData.nonCollidable = true;

    const lanternCap = new THREE.Mesh(createUvScaledBox(0.82, 0.08, 0.82, 0.7, 0.2), mats.graniteCurbMat);
    lanternCap.position.set(sx * 4.72, 0.30, 5.38);
    lanternCap.receiveShadow = true;
    lanternCap.userData.nonCollidable = true;

    const peaceLantern = buildDetailedPeaceLantern(
      mats.graniteCurbMat,
      mats.polishedBrassMat,
      mats.warmLampMat,
    );
    peaceLantern.scale.setScalar(0.76);
    peaceLantern.position.set(sx * 4.72, 0.34, 5.38);
    markTreeFlags(peaceLantern, { nonCollidable: true, noMerge: true });

    const lanternLight = new THREE.PointLight(0xffbe5c, 1.5, 11, 1.55);
    lanternLight.position.set(sx * 4.72, 1.80, 5.38);
    lanternLight.userData.intensityScale = 1.3;
    beaconLights.push(lanternLight);

    gateGroup.add(cheekCurb, lanternPlinth, lanternCap, peaceLantern, lanternLight);
  }

  return gateGroup;
}
