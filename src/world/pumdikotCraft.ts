import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRealisticDiyoFireRig, weldLatheSeamNormals } from './janakiMandirCraft';
import { getFloralBlossomGeos } from './pashupatinathBagmatiBridgeCraft';
import { getPlanterBotanyMaterials } from './pashupatinathPlanterBotany';
import {
  createCornerKinkiniBellGeo,
  createPillarKalashGajurGeo,
  createSquareConcavePagodaCapGeo,
  createUvScaledBox,
} from './pashupatinathFenceCraft';
import { PumdikotPbrMaterials } from './pumdikotTextures';

function prepGeo(raw: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = raw.index ? raw.toNonIndexed() : raw.clone();
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  if (!g.getAttribute('uv')) {
    const cnt = g.getAttribute('position').count;
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(cnt * 2), 2));
  }
  for (const key of Object.keys(g.attributes)) {
    if (key !== 'position' && key !== 'normal' && key !== 'uv') {
      g.deleteAttribute(key);
    }
  }
  return g;
}

function createSculptedLotusPetalGeo(
  width: number,
  length: number,
  thickness = 0.016,
  cupDepth = 0.005,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(width * 0.56, length * 0.16, width * 0.62, length * 0.62, 0, length);
  shape.bezierCurveTo(-width * 0.62, length * 0.62, -width * 0.56, length * 0.16, 0, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.3,
    bevelSize: width * 0.06,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -thickness * 0.5);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const v = Math.max(0, Math.min(1, y / length));
    const uNorm = x / (width * 0.5);
    const cupZ = Math.sin(v * Math.PI) * cupDepth - uNorm * uNorm * cupDepth * 0.5;
    const curl = Math.pow(v, 2.2) * (thickness * 0.9);
    pos.setZ(i, z + cupZ - curl);
  }
  geo.computeVertexNormals();
  return prepGeo(geo);
}

function createMiniKalashFinialGeo(radius: number, height: number): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(radius * 0.85, 0),
    new THREE.Vector2(radius * 0.68, height * 0.16),
    new THREE.Vector2(radius * 1.0, height * 0.42),
    new THREE.Vector2(radius * 0.88, height * 0.62),
    new THREE.Vector2(radius * 0.36, height * 0.74),
    new THREE.Vector2(radius * 0.62, height * 0.82),
    new THREE.Vector2(radius * 0.18, height * 0.92),
    new THREE.Vector2(0.001, height),
  ];
  const geo = new THREE.LatheGeometry(pts, 14);
  weldLatheSeamNormals(geo, 14);
  return prepGeo(geo);
}

function createTaperedWoodyBranchGeo(
  points: THREE.Vector3[],
  rStart: number,
  rEnd: number,
  tubSegs = 8,
  radSegs = 6,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const v = new THREE.Vector3();
  const prevTan = curve.getTangentAt(0).normalize();
  const refAxis = Math.abs(prevTan.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const nVec = new THREE.Vector3().crossVectors(prevTan, refAxis).normalize();
  const bVec = new THREE.Vector3().crossVectors(prevTan, nVec).normalize();
  const tan = new THREE.Vector3();
  const q = new THREE.Quaternion();

  for (let i = 0; i <= tubSegs; i++) {
    const t = i / tubSegs;
    curve.getPointAt(t, P);
    if (i > 0) {
      curve.getTangentAt(t, tan).normalize();
      q.setFromUnitVectors(prevTan, tan);
      nVec.applyQuaternion(q).normalize();
      bVec.crossVectors(tan, nVec).normalize();
      prevTan.copy(tan);
    }
    const r = THREE.MathUtils.lerp(rStart, rEnd, Math.pow(t, 0.85));
    for (let j = 0; j <= radSegs; j++) {
      const ang = (j / radSegs) * Math.PI * 2;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      const knot = 1.0 + 0.08 * Math.sin(ang * 3 + t * 7.0);
      N.set(
        cos * nVec.x + sin * bVec.x,
        cos * nVec.y + sin * bVec.y,
        cos * nVec.z + sin * bVec.z,
      ).normalize();
      v.copy(P).addScaledVector(N, r * knot);
      positions.push(v.x, v.y, v.z);
      uvs.push(j / radSegs, t * 2.0);
    }
  }

  for (let i = 0; i < tubSegs; i++) {
    for (let j = 0; j < radSegs; j++) {
      const a = (radSegs + 1) * i + j;
      const b = (radSegs + 1) * (i + 1) + j;
      const c = (radSegs + 1) * (i + 1) + (j + 1);
      const d = (radSegs + 1) * i + (j + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  const endTan = curve.getTangentAt(1).normalize();
  const apex = points[points.length - 1].clone().addScaledVector(endTan, Math.max(0.008, rEnd * 1.4));
  const apexIdx = positions.length / 3;
  positions.push(apex.x, apex.y, apex.z);
  uvs.push(0.5, 2.1);
  const lastRing = (radSegs + 1) * tubSegs;
  for (let j = 0; j < radSegs; j++) {
    indices.push(lastRing + j, lastRing + j + 1, apexIdx);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  const nonIdx = geo.toNonIndexed();
  geo.dispose();
  nonIdx.computeVertexNormals();
  return nonIdx;
}

function createMultiShoot3DBoughGeo(
  width: number,
  height: number,
  arch = 0.24,
  cup = 0.08,
): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const shoots: Array<{ yaw: number; pitch: number; scale: number }> = [
    { yaw: 0, pitch: 0.16, scale: 1.0 },
    { yaw: (Math.PI * 2) / 3 + 0.12, pitch: 0.28, scale: 0.92 },
    { yaw: (Math.PI * 4) / 3 - 0.10, pitch: 0.22, scale: 0.90 },
  ];

  for (const sh of shoots) {
    const plane = new THREE.PlaneGeometry(width * sh.scale, height * sh.scale, 4, 5);
    plane.translate(0, height * sh.scale * 0.5, 0);
    const pos = plane.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const v = Math.max(0, Math.min(1, y / (height * sh.scale)));
      const uNorm = x / (width * sh.scale * 0.5);
      const droopY = -Math.pow(v, 2.05) * (arch * 0.34);
      const bendZ = Math.pow(v, 1.45) * arch - uNorm * uNorm * cup * (0.35 + 0.65 * v);
      pos.setY(i, y + droopY);
      pos.setZ(i, pos.getZ(i) + bendZ);
    }
    plane.rotateX(sh.pitch);
    plane.rotateY(sh.yaw);
    plane.computeVertexNormals();
    parts.push(prepGeo(plane));
    plane.dispose();
  }

  const merged = mergeGeometries(parts, false)!;
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

function createArchedFernBladeGeo(
  width: number,
  length: number,
  archDrop: number,
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, length, 3, 7);
  geo.translate(0, length * 0.5, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const v = Math.max(0, Math.min(1, y / length));
    const uNorm = x / (width * 0.5);
    const zOut = Math.pow(v, 1.15) * length * 0.72;
    const yArch =
      Math.sin(v * Math.PI * 0.85) * length * 0.24 -
      Math.pow(v, 2.3) * archDrop -
      uNorm * uNorm * 0.032;
    pos.setY(i, y * 0.42 + yArch);
    pos.setZ(i, pos.getZ(i) + zOut);
  }
  geo.computeVertexNormals();
  return prepGeo(geo);
}

function createFivePetalCuppedBlossomGeo(radius = 0.036): THREE.BufferGeometry {
  const pShape = new THREE.Shape();
  pShape.moveTo(0, 0);
  pShape.bezierCurveTo(radius * 0.48, radius * 0.28, radius * 0.52, radius * 0.85, 0, radius);
  pShape.bezierCurveTo(-radius * 0.52, radius * 0.85, -radius * 0.48, radius * 0.28, 0, 0);
  const singlePetal = new THREE.ExtrudeGeometry(pShape, {
    depth: 0.0025,
    bevelEnabled: false,
    curveSegments: 5,
  });
  singlePetal.translate(0, 0, -0.00125);

  const parts: THREE.BufferGeometry[] = [];
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler(0, 0, 0, 'YXZ');
  const pos = new THREE.Vector3();
  const sc = new THREE.Vector3(1, 1, 1);

  for (let p = 0; p < 5; p++) {
    const ang = (p / 5) * Math.PI * 2;
    const pg = prepGeo(singlePetal);
    e.set(1.06, ang, 0);
    q.setFromEuler(e);
    pos.set(Math.sin(ang) * radius * 0.16, 0.002, Math.cos(ang) * radius * 0.16);
    m.compose(pos, q, sc);
    pg.applyMatrix4(m);
    parts.push(pg);
  }
  singlePetal.dispose();

  const centerBud = prepGeo(new THREE.IcosahedronGeometry(radius * 0.22, 0));
  centerBud.translate(0, 0.007, 0);
  parts.push(centerBud);

  const merged = mergeGeometries(parts, false)!;
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

function createContouredRootMoundGeo(radius: number, height: number): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, height),
    new THREE.Vector2(radius * 0.30, height * 0.88),
    new THREE.Vector2(radius * 0.58, height * 0.62),
    new THREE.Vector2(radius * 0.86, height * 0.24),
    new THREE.Vector2(radius, 0.0),
    new THREE.Vector2(0.001, 0.0),
  ];
  const geo = new THREE.LatheGeometry(pts, 16).toNonIndexed();
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.01) {
      const ripple = 1.0 + 0.10 * Math.sin(x * 11.5 + z * 8.4);
      pos.setX(i, x * ripple);
      pos.setZ(i, z * ripple);
    }
  }
  geo.computeVertexNormals();
  return prepGeo(geo);
}

/**
 * Builds ultra-detailed traditional Nepali chased-brass & carved-stone Deepstambha
 * lamp pillars for the Pumdikot Mahadev Courtyard:
 * - Stepped granite/basalt Pitha pedestal with corner balusters & cardinal lotus mandala reliefs
 * - Double Vishva-Padma bronze lotus cushion & 4-niche octagonal Kirtimukha drum
 * - Fluted entasis brass column shaft with bronze arris ribs, repoussé Mekhala rings, cabochons & garlands
 * - Two radial S-scroll oil-lamp galleries with Lathe-turned Padma-Diyo chalices, Kinkini bells & volumetric flames
 * - Lotus-petal bell capital, 12-lobed Amalaka, Akhanda Mahadiyo 8-spout oil cauldron crown & warm flickering light
 */
export function buildPumdikotDetailedDeepstambha(
  spots: ReadonlyArray<[number, number]>,
  plazaY: number,
  mats: PumdikotPbrMaterials,
  beaconLights: THREE.PointLight[],
): THREE.Group {
  const container = new THREE.Group();
  container.name = 'PumdikotDetailedDeepstambhas';

  // Shared geometries built once and placed across all 8 pillars (merged cleanly later by material)
  const plinthPetalUpGeo = createSculptedLotusPetalGeo(0.095, 0.145, 0.018, 0.005);
  const plinthPetalDownGeo = createSculptedLotusPetalGeo(0.090, 0.125, 0.016, 0.004);
  const capitalPetalLowGeo = createSculptedLotusPetalGeo(0.095, 0.175, 0.018, 0.006);
  const capitalPetalHighGeo = createSculptedLotusPetalGeo(0.105, 0.205, 0.020, 0.006);
  const cauldronPetalGeo = createSculptedLotusPetalGeo(0.092, 0.155, 0.016, 0.005);
  const mandalaPetalGeo = createSculptedLotusPetalGeo(0.032, 0.048, 0.008, 0.002);
  const miniKalashGeo = createMiniKalashFinialGeo(0.052, 0.165);
  const nicheEmblemGeo = createMiniKalashFinialGeo(0.028, 0.105);

  const cornerBalusterGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.056, 0.0),
      new THREE.Vector2(0.042, 0.05),
      new THREE.Vector2(0.064, 0.13),
      new THREE.Vector2(0.036, 0.21),
      new THREE.Vector2(0.054, 0.26),
      new THREE.Vector2(0.058, 0.30),
      new THREE.Vector2(0.002, 0.30),
    ],
    12,
  );
  weldLatheSeamNormals(cornerBalusterGeo, 12);

  const kinkiniBellGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.003, 0.056),
      new THREE.Vector2(0.014, 0.050),
      new THREE.Vector2(0.018, 0.030),
      new THREE.Vector2(0.026, 0.008),
      new THREE.Vector2(0.030, 0.002),
      new THREE.Vector2(0.022, 0.002),
    ],
    10,
  );
  weldLatheSeamNormals(kinkiniBellGeo, 10);

  const diyoChaliceGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.001, -0.026),
      new THREE.Vector2(0.034, -0.026),
      new THREE.Vector2(0.016, -0.008),
      new THREE.Vector2(0.048, 0.014),
      new THREE.Vector2(0.072, 0.040),
      new THREE.Vector2(0.080, 0.048),
      new THREE.Vector2(0.062, 0.046),
      new THREE.Vector2(0.042, 0.026),
      new THREE.Vector2(0.001, 0.020),
    ],
    14,
  );
  weldLatheSeamNormals(diyoChaliceGeo, 14);

  const diyoSpoutGeo = new THREE.ConeGeometry(0.022, 0.052, 4);
  diyoSpoutGeo.rotateX(Math.PI * 0.5);

  const scrollCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.0, 0.0),
    new THREE.Vector3(0.07, -0.035, 0.0),
    new THREE.Vector3(0.14, 0.025, 0.0),
    new THREE.Vector3(0.18, 0.072, 0.0),
    new THREE.Vector3(0.21, 0.042, 0.0),
  ]);
  const scrollGeo = new THREE.TubeGeometry(scrollCurve, 12, 0.011, 6, false);

  // Entasis brass pillar shaft (y = 0..1.74m relative to shaft base)
  const shaftProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.195, 0.0),
    new THREE.Vector2(0.184, 0.14),
    new THREE.Vector2(0.172, 0.45),
    new THREE.Vector2(0.158, 0.90),
    new THREE.Vector2(0.142, 1.35),
    new THREE.Vector2(0.128, 1.68),
    new THREE.Vector2(0.142, 1.74),
    new THREE.Vector2(0.001, 1.74),
  ];
  const shaftGeo = new THREE.LatheGeometry(shaftProfile, 24);
  weldLatheSeamNormals(shaftGeo, 24);

  // Crown Akhanda Mahadiyo Cauldron (wide fluted sacred lamp basin at summit)
  const crownCauldronProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.135, 0.0),
    new THREE.Vector2(0.195, 0.045),
    new THREE.Vector2(0.295, 0.115),
    new THREE.Vector2(0.355, 0.185),
    new THREE.Vector2(0.382, 0.215),
    new THREE.Vector2(0.338, 0.218),
    new THREE.Vector2(0.285, 0.165),
    new THREE.Vector2(0.185, 0.118),
    new THREE.Vector2(0.001, 0.105),
  ];
  const crownCauldronGeo = new THREE.LatheGeometry(crownCauldronProfile, 24);
  weldLatheSeamNormals(crownCauldronGeo, 24);

  const ogeePedProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.45, 0.0),
    new THREE.Vector2(0.43, 0.036),
    new THREE.Vector2(0.38, 0.068),
    new THREE.Vector2(0.37, 0.085),
    new THREE.Vector2(0.005, 0.085),
  ];
  const ogeeBaseGeo = new THREE.LatheGeometry(ogeePedProfile, 4);

  const cushionProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.35, 0.0),
    new THREE.Vector2(0.31, 0.055),
    new THREE.Vector2(0.275, 0.10),
    new THREE.Vector2(0.325, 0.145),
    new THREE.Vector2(0.24, 0.185),
    new THREE.Vector2(0.005, 0.185),
  ];
  const cushionGeo = new THREE.LatheGeometry(cushionProfile, 20);
  weldLatheSeamNormals(cushionGeo, 20);

  const capBellProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.135, 0.0),
    new THREE.Vector2(0.165, 0.07),
    new THREE.Vector2(0.225, 0.155),
    new THREE.Vector2(0.268, 0.22),
    new THREE.Vector2(0.24, 0.255),
    new THREE.Vector2(0.005, 0.255),
  ];
  const capBellGeo = new THREE.LatheGeometry(capBellProfile, 20);
  weldLatheSeamNormals(capBellGeo, 20);

  const crownSpoutGeo = new THREE.ConeGeometry(0.055, 0.11, 4);
  crownSpoutGeo.rotateX(Math.PI * 0.5);

  const beadGeo = new THREE.SphereGeometry(0.015, 7, 6);
  const jewelGeo = new THREE.OctahedronGeometry(0.022, 0);
  const amalakaLobeGeo = new THREE.SphereGeometry(0.042, 8, 7);
  const clapperGeo = new THREE.SphereGeometry(0.007, 6, 5);
  const ringGeo = new THREE.TorusGeometry(0.009, 0.0028, 6, 8);
  const armCurveCache = new Map<number, THREE.TubeGeometry>();
  const getArmGeo = (reach: number) => {
    const key = Math.round(reach * 100);
    let g = armCurveCache.get(key);
    if (!g) {
      const c = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.0, 0.0, 0.0),
        new THREE.Vector3(reach * 0.28, -0.052, 0.0),
        new THREE.Vector3(reach * 0.65, -0.024, 0.0),
        new THREE.Vector3(reach * 0.90, 0.032, 0.0),
        new THREE.Vector3(reach, 0.016, 0.0),
      ]);
      g = new THREE.TubeGeometry(c, 12, 0.014, 7, false);
      armCurveCache.set(key, g);
    }
    return g;
  };

  for (let idx = 0; idx < spots.length; idx++) {
    const [dx, dz] = spots[idx];
    const pillar = new THREE.Group();
    pillar.name = `PumdikotBrassDeepstambha_${idx + 1}`;
    pillar.position.set(dx, plazaY, dz);

    const flameGroup = new THREE.Group();
    flameGroup.userData.noMerge = true;
    flameGroup.userData.nonCollidable = true;
    pillar.add(flameGroup);

    // -----------------------------------------------------------------------
    // 1. CARVED GRANITE & BASALT PITHA PEDESTAL (y = 0 .. 0.90m)
    // -----------------------------------------------------------------------
    const subSlab = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.08, 1.12), mats.dressedGraniteMat);
    subSlab.position.y = 0.04;
    subSlab.castShadow = true;
    subSlab.receiveShadow = true;

    const basaltPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.08, 0.98), mats.blackBasaltMat);
    basaltPlinth.position.y = 0.12;
    basaltPlinth.castShadow = true;
    basaltPlinth.receiveShadow = true;

    const ogeeBase = new THREE.Mesh(ogeeBaseGeo, mats.greyPagodaStoneMat);
    ogeeBase.rotation.y = Math.PI * 0.25;
    ogeeBase.scale.set(1.32, 1.0, 1.32);
    ogeeBase.position.y = 0.16;

    const waistCore = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.30, 0.70), mats.blackBasaltMat);
    waistCore.position.y = 0.395;
    waistCore.castShadow = true;
    waistCore.receiveShadow = true;

    const cornice = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.08, 0.94), mats.greyPagodaStoneMat);
    cornice.position.y = 0.585;
    cornice.castShadow = true;
    cornice.receiveShadow = true;

    const topCap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.05, 0.76), mats.blackBasaltMat);
    topCap.position.y = 0.65;
    pillar.add(subSlab, basaltPlinth, ogeeBase, waistCore, cornice, topCap);

    // 4 Lathe-turned corner stone balusters + 4 corner brass mini-Kalashes
    for (const sx of [-1, 1] as const) {
      for (const sz of [-1, 1] as const) {
        const bal = new THREE.Mesh(cornerBalusterGeo, mats.greyPagodaStoneMat);
        bal.position.set(sx * 0.37, 0.245, sz * 0.37);
        bal.castShadow = true;
        pillar.add(bal);

        const cKalash = new THREE.Mesh(miniKalashGeo, mats.polishedBrassMat);
        cKalash.position.set(sx * 0.39, 0.625, sz * 0.39);
        pillar.add(cKalash);
      }
    }

    // 4 Cardinal Bronze-Framed Mandala Lotus Relief Panels on waist faces
    for (let f = 0; f < 4; f++) {
      const a = (f / 4) * Math.PI * 2;
      const faceGroup = new THREE.Group();
      faceGroup.rotation.y = a;
      faceGroup.position.set(Math.sin(a) * 0.354, 0.395, Math.cos(a) * 0.354);

      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.23, 0.025), mats.agedBronzeMat);
      const innerSlab = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.17, 0.030), mats.greyPagodaStoneMat);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.009, 6, 16), mats.polishedBrassMat);
      ring.position.z = 0.018;
      const centerBoss = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), mats.goldMat);
      centerBoss.position.z = 0.024;
      faceGroup.add(frame, innerSlab, ring, centerBoss);

      for (let p = 0; p < 8; p++) {
        const pa = (p / 8) * Math.PI * 2;
        const pet = new THREE.Mesh(mandalaPetalGeo, mats.goldMat);
        pet.position.set(Math.cos(pa) * 0.024, Math.sin(pa) * 0.024, 0.019);
        pet.rotation.z = pa - Math.PI * 0.5;
        faceGroup.add(pet);
      }
      pillar.add(faceGroup);
    }

    // -----------------------------------------------------------------------
    // 2. VISHVA-PADMA LOTUS CUSHION & OCTAGONAL 4-NICHE DRUM (y = 0.675 .. 1.18m)
    // -----------------------------------------------------------------------
    const cushionY = 0.675;
    const cushion = new THREE.Mesh(cushionGeo, mats.agedBronzeMat);
    cushion.position.y = cushionY;
    cushion.castShadow = true;
    pillar.add(cushion);

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const pDown = new THREE.Mesh(plinthPetalDownGeo, mats.agedBronzeMat);
      pDown.rotation.order = 'YXZ';
      pDown.rotation.y = Math.PI * 0.5 - a;
      pDown.rotation.x = 2.48;
      pDown.position.set(Math.cos(a) * 0.30, cushionY + 0.082, Math.sin(a) * 0.30);

      const aUp = a + Math.PI / 12;
      const pUp = new THREE.Mesh(plinthPetalUpGeo, mats.polishedBrassMat);
      pUp.rotation.order = 'YXZ';
      pUp.rotation.y = Math.PI * 0.5 - aUp;
      pUp.rotation.x = 0.44;
      pUp.position.set(Math.cos(aUp) * 0.255, cushionY + 0.115, Math.sin(aUp) * 0.255);
      pillar.add(pDown, pUp);
    }

    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const bead = new THREE.Mesh(beadGeo, mats.goldMat);
      bead.position.set(Math.cos(a) * 0.245, cushionY + 0.185, Math.sin(a) * 0.245);
      pillar.add(bead);
    }

    const drumY = cushionY + 0.19;
    const octDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.24, 0.22, 8), mats.agedBronzeMat);
    octDrum.rotation.y = Math.PI / 8;
    octDrum.position.y = drumY + 0.11;
    octDrum.castShadow = true;
    const drumRim = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.23, 0.036, 8), mats.polishedBrassMat);
    drumRim.rotation.y = Math.PI / 8;
    drumRim.position.y = drumY + 0.235;
    pillar.add(octDrum, drumRim);

    // 4 Cardinal Shrine Niches on Octagonal Drum
    for (let f = 0; f < 4; f++) {
      const a = (f / 4) * Math.PI * 2;
      const niche = new THREE.Group();
      niche.rotation.y = a;
      niche.position.set(Math.sin(a) * 0.224, drumY + 0.11, Math.cos(a) * 0.224);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.15, 0.016), mats.blackBasaltMat);
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.008, 6, 12, Math.PI), mats.goldMat);
      arch.position.set(0, 0.032, 0.010);
      const emblem = new THREE.Mesh(nicheEmblemGeo, mats.goldMat);
      emblem.position.set(0, -0.052, 0.014);
      niche.add(back, arch, emblem);
      pillar.add(niche);
    }

    // -----------------------------------------------------------------------
    // 3. FLUTED CHASED BRASS SHAFT, MEKHALA RINGS & GARLANDS (y = 1.12 .. 2.86m)
    // -----------------------------------------------------------------------
    const shaftBaseY = drumY + 0.25;
    const shaft = new THREE.Mesh(shaftGeo, mats.polishedBrassMat);
    shaft.position.y = shaftBaseY;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    pillar.add(shaft);

    // 8 Raised Vertical Bronze Arris Flutes running along shaft
    for (let f = 0; f < 8; f++) {
      const a = (f / 8) * Math.PI * 2;
      const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.015, 1.66, 6), mats.agedBronzeMat);
      rib.position.set(Math.cos(a) * 0.154, shaftBaseY + 0.85, Math.sin(a) * 0.154);
      rib.rotation.order = 'YXZ';
      rib.rotation.y = -a;
      rib.rotation.z = 0.036;
      pillar.add(rib);
    }

    // 2 Repoussé Mekhala Collar Bands with Rosettes, Crimson Jewels & Marigold Garlands
    const ringHeights = [0.56, 1.18];
    for (let rIdx = 0; rIdx < ringHeights.length; rIdx++) {
      const ry = shaftBaseY + ringHeights[rIdx];
      const rad = rIdx === 0 ? 0.172 : 0.152;
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(rad + 0.026, rad + 0.026, 0.088, 16), mats.agedBronzeMat);
      collar.position.y = ry;
      const topTorus = new THREE.Mesh(new THREE.TorusGeometry(rad + 0.028, 0.012, 7, 20), mats.goldMat);
      topTorus.rotation.x = Math.PI * 0.5;
      topTorus.position.y = ry + 0.044;
      const botTorus = topTorus.clone();
      botTorus.position.y = ry - 0.044;
      pillar.add(collar, topTorus, botTorus);

      for (let j = 0; j < 8; j++) {
        const a = (j / 8) * Math.PI * 2;
        const boss = new THREE.Mesh(
          jewelGeo,
          j % 2 === 0 ? mats.crimsonGateMat : mats.goldMat,
        );
        boss.position.set(Math.cos(a) * (rad + 0.030), ry, Math.sin(a) * (rad + 0.030));
        pillar.add(boss);
      }

      // 4 Draped Marigold & Crimson Garland Swags suspended under lower Mekhala ring
      if (rIdx === 0) {
        for (let g = 0; g < 4; g++) {
          const a0 = (g / 4) * Math.PI * 2;
          const a1 = ((g + 1) / 4) * Math.PI * 2;
          const aMid = (a0 + a1) * 0.5;
          const gCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(Math.cos(a0) * (rad + 0.03), ry - 0.02, Math.sin(a0) * (rad + 0.03)),
            new THREE.Vector3(Math.cos(aMid) * (rad + 0.055), ry - 0.16, Math.sin(aMid) * (rad + 0.055)),
            new THREE.Vector3(Math.cos(a1) * (rad + 0.03), ry - 0.02, Math.sin(a1) * (rad + 0.03)),
          ]);
          const garland = new THREE.Mesh(
            new THREE.TubeGeometry(gCurve, 10, 0.018, 6, false),
            g % 2 === 0 ? mats.marigoldMat : mats.crimsonGateMat,
          );
          pillar.add(garland);
        }
      }
    }

    // -----------------------------------------------------------------------
    // 4. TWO RADIAL S-SCROLL OIL-LAMP GALLERIES (y = 2.04m & y = 2.58m)
    // -----------------------------------------------------------------------
    const tiers = [
      { y: shaftBaseY + 0.92, reach: 0.34, shaftR: 0.156, offset: 0 },
      { y: shaftBaseY + 1.44, reach: 0.28, shaftR: 0.136, offset: Math.PI / 6 },
    ];
    for (const tier of tiers) {
      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(tier.shaftR + 0.024, tier.shaftR + 0.024, 0.068, 16),
        mats.agedBronzeMat,
      );
      hub.position.y = tier.y;
      const hubLip = new THREE.Mesh(
        new THREE.TorusGeometry(tier.shaftR + 0.026, 0.010, 6, 18),
        mats.goldMat,
      );
      hubLip.rotation.x = Math.PI * 0.5;
      hubLip.position.y = tier.y + 0.034;
      pillar.add(hub, hubLip);

      const armCount = 6;
      const armGeo = getArmGeo(tier.reach);
      for (let i = 0; i < armCount; i++) {
        const a = (i / armCount) * Math.PI * 2 + tier.offset;
        const dirX = Math.cos(a);
        const dirZ = Math.sin(a);
        const rStart = tier.shaftR + 0.014;
        const tipR = rStart + tier.reach;

        const armRoot = new THREE.Group();
        armRoot.position.set(dirX * rStart, tier.y, dirZ * rStart);
        armRoot.rotation.y = -a;

        const armMesh = new THREE.Mesh(armGeo, mats.agedBronzeMat);
        const scroll = new THREE.Mesh(scrollGeo, mats.polishedBrassMat);
        scroll.position.set(0.01, -0.095, 0);

        const chalice = new THREE.Mesh(diyoChaliceGeo, mats.goldMat);
        chalice.position.set(tier.reach, 0.016, 0);

        const spout = new THREE.Mesh(diyoSpoutGeo, mats.goldMat);
        spout.position.set(tier.reach + 0.072, 0.050, 0);
        spout.rotation.y = Math.PI * 0.5;

        const bellRing = new THREE.Mesh(ringGeo, mats.goldMat);
        bellRing.position.set(tier.reach, -0.018, 0);
        const kBell = new THREE.Mesh(kinkiniBellGeo, mats.agedBronzeMat);
        kBell.position.set(tier.reach, -0.078, 0);
        const clapper = new THREE.Mesh(clapperGeo, mats.goldMat);
        clapper.position.set(tier.reach, -0.082, 0);

        armRoot.add(armMesh, scroll, chalice, spout, bellRing, kBell, clapper);
        pillar.add(armRoot);

        // Volumetric oil-lamp flame seated inside Padma-Diyo chalice
        const subFlame = createRealisticDiyoFireRig({
          includeGheeBowlRadius: 0.048,
          includeWick: true,
          flameRadius: 0.020,
          flameHeight: 0.092,
          haloScale: 0.34,
          wickLeanZ: 0.08,
        });
        subFlame.position.set(dirX * tipR, tier.y + 0.054, dirZ * tipR);
        flameGroup.add(subFlame);
      }
    }

    // -----------------------------------------------------------------------
    // 5. VISHVA-PADMA CAPITAL, AMALAKA & AKHANDA MAHADIYO CROWN BASIN
    // -----------------------------------------------------------------------
    const capY = shaftBaseY + 1.74;
    const neckT1 = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.016, 7, 20), mats.agedBronzeMat);
    neckT1.rotation.x = Math.PI * 0.5;
    neckT1.position.y = capY + 0.01;
    const neckT2 = new THREE.Mesh(new THREE.TorusGeometry(0.140, 0.013, 7, 20), mats.goldMat);
    neckT2.rotation.x = Math.PI * 0.5;
    neckT2.position.y = capY + 0.038;
    const capBell = new THREE.Mesh(capBellGeo, mats.agedBronzeMat);
    capBell.position.y = capY + 0.042;
    capBell.castShadow = true;
    pillar.add(neckT1, neckT2, capBell);

    for (let t = 0; t < 2; t++) {
      const count = 12;
      const leafGeo = t === 0 ? capitalPetalLowGeo : capitalPetalHighGeo;
      const ly = capY + 0.055 + t * 0.085;
      const lrad = 0.152 + t * 0.052;
      const rotOff = t * (Math.PI / count);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + rotOff;
        const leaf = new THREE.Mesh(leafGeo, t === 0 ? mats.polishedBrassMat : mats.goldMat);
        leaf.rotation.order = 'YXZ';
        leaf.rotation.y = Math.PI * 0.5 - a;
        leaf.rotation.x = 0.50 + t * 0.10;
        leaf.position.set(Math.cos(a) * lrad, ly, Math.sin(a) * lrad);
        pillar.add(leaf);
      }
    }

    // 12-Lobed Ribbed Amalaka Cushion & Octagonal Abacus
    const amalakaY = capY + 0.315;
    const amalakaCore = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.062, 16), mats.agedBronzeMat);
    amalakaCore.position.y = amalakaY;
    pillar.add(amalakaCore);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const lobe = new THREE.Mesh(amalakaLobeGeo, mats.polishedBrassMat);
      lobe.scale.set(0.82, 0.76, 1.30);
      lobe.rotation.y = Math.PI * 0.5 - a;
      lobe.position.set(Math.cos(a) * 0.232, amalakaY, Math.sin(a) * 0.232);
      pillar.add(lobe);
    }

    const abacusY = amalakaY + 0.062;
    const abacus = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.044, 8), mats.polishedBrassMat);
    abacus.rotation.y = Math.PI / 8;
    abacus.position.y = abacusY;
    pillar.add(abacus);

    // 4 Corner Hanging Kinkini Bells on Abacus
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      const px = Math.cos(a) * 0.26;
      const pz = Math.sin(a) * 0.26;
      const bRing = new THREE.Mesh(ringGeo, mats.goldMat);
      bRing.position.set(px, abacusY - 0.015, pz);
      const cBell = new THREE.Mesh(kinkiniBellGeo, mats.agedBronzeMat);
      cBell.position.set(px, abacusY - 0.074, pz);
      const clap = new THREE.Mesh(clapperGeo, mats.goldMat);
      clap.position.set(px, abacusY - 0.078, pz);
      pillar.add(bRing, cBell, clap);
    }

    // Wide Fluted Akhanda Mahadiyo Oil Cauldron at Summit
    const cauldronY = abacusY + 0.022;
    const cauldron = new THREE.Mesh(crownCauldronGeo, mats.goldMat);
    cauldron.position.y = cauldronY;
    cauldron.castShadow = true;
    pillar.add(cauldron);

    const cauldronCollar = new THREE.Mesh(new THREE.TorusGeometry(0.365, 0.016, 8, 24), mats.agedBronzeMat);
    cauldronCollar.rotation.x = Math.PI * 0.5;
    cauldronCollar.position.y = cauldronY + 0.205;
    pillar.add(cauldronCollar);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const spout = new THREE.Mesh(crownSpoutGeo, mats.polishedBrassMat);
      spout.rotation.y = Math.PI * 0.5 - a;
      spout.position.set(Math.cos(a) * 0.37, cauldronY + 0.195, Math.sin(a) * 0.37);

      const cPet = new THREE.Mesh(cauldronPetalGeo, mats.agedBronzeMat);
      cPet.rotation.order = 'YXZ';
      cPet.rotation.y = Math.PI * 0.5 - a;
      cPet.rotation.x = 0.62;
      cPet.position.set(Math.cos(a) * 0.22, cauldronY + 0.04, Math.sin(a) * 0.22);
      pillar.add(spout, cPet);
    }

    // Large Central Volumetric Sacred Oil Flame + Molten Ghee Pool + Flickering Light
    const crownFlame = createRealisticDiyoFireRig({
      includeGheeBowlRadius: 0.24,
      includeWick: true,
      flameRadius: 0.072,
      flameHeight: 0.295,
      haloScale: 0.48,
      wickLeanZ: 0.04,
    });
    crownFlame.position.y = cauldronY + 0.165;
    flameGroup.add(crownFlame);

    const light = new THREE.PointLight(0xffb64c, 1.35, 11.5, 1.65);
    light.position.set(dx, plazaY + cauldronY + 0.44, dz);
    light.userData.warmFlicker = true;
    light.userData.flickerAmp = 0.075;
    light.userData.intensityScale = 1.1;
    container.add(light);
    beaconLights.push(light);

    container.add(pillar);
  }

  return container;
}

/**
 * Builds ultra-detailed carved stone & fluted terracotta urn planters populated with
 * multi-stemmed woody shrubs, 3-tier layered serrated 3D leaf boughs, draping sword ferns,
 * mossy river stones, and sculpted multi-petal Sayapatri marigold, crimson Makhamali,
 * Chameli jasmine, and scarlet hibiscus blossoms (zero geometric green spheres).
 */
export function buildPumdikotDetailedPlanters(
  spots: ReadonlyArray<[number, number]>,
  plazaY: number,
  mats: PumdikotPbrMaterials,
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'PumdikotDetailedBotanicalPlanters';

  const bMats = getPlanterBotanyMaterials();
  const floralGeos = getFloralBlossomGeos();

  // Lathe-turned fluted terracotta urn geometry (bottom at y = 0, soil rim at y = 0.58)
  const urnProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.42, 0.06),
    new THREE.Vector2(0.49, 0.16),
    new THREE.Vector2(0.60, 0.34),
    new THREE.Vector2(0.58, 0.46),
    new THREE.Vector2(0.67, 0.54),
    new THREE.Vector2(0.69, 0.58),
    new THREE.Vector2(0.57, 0.58),
    new THREE.Vector2(0.52, 0.46),
    new THREE.Vector2(0.005, 0.44),
  ];
  const urnLatheGeo = new THREE.LatheGeometry(urnProfile, 24);
  weldLatheSeamNormals(urnLatheGeo, 24);

  const stoneCollarGeo = new THREE.TorusGeometry(0.63, 0.056, 8, 24);
  stoneCollarGeo.rotateX(Math.PI * 0.5);

  const brassBellyBandGeo = new THREE.TorusGeometry(0.602, 0.022, 8, 24);
  brassBellyBandGeo.rotateX(Math.PI * 0.5);

  const fluteRibGeo = new THREE.CapsuleGeometry(0.024, 0.24, 4, 6);
  const lotusBossGeo = new THREE.CylinderGeometry(0.032, 0.042, 0.018, 8);
  lotusBossGeo.rotateX(Math.PI * 0.5);

  const plinthGeo = new THREE.CylinderGeometry(0.61, 0.66, 0.09, 8);
  const revealRingGeo = new THREE.CylinderGeometry(0.50, 0.53, 0.045, 16);

  const woodParts: THREE.BufferGeometry[] = [];
  const moundParts: THREE.BufferGeometry[] = [];
  const baseMound = createContouredRootMoundGeo(0.54, 0.15);

  const boughTransforms: Array<{ pos: THREE.Vector3; eul: THREE.Euler; scale: number; tone: number }> = [];
  const fernTransforms: Array<{ pos: THREE.Vector3; eul: THREE.Euler; scale: number; tone: number }> = [];
  const mgLeafTransforms: Array<{ pos: THREE.Vector3; eul: THREE.Euler; scale: number; tone: number }> = [];
  const goldBloomTransforms: Array<{ pos: THREE.Vector3; eul: THREE.Euler; scale: number }> = [];
  const saffronBloomTransforms: Array<{ pos: THREE.Vector3; eul: THREE.Euler; scale: number }> = [];
  const crimsonBloomTransforms: Array<{ pos: THREE.Vector3; eul: THREE.Euler; scale: number }> = [];
  const jasmineBloomTransforms: Array<{ pos: THREE.Vector3; eul: THREE.Euler; scale: number }> = [];
  const hibiscusBloomTransforms: Array<{ pos: THREE.Vector3; eul: THREE.Euler; scale: number }> = [];
  const pebbleTransforms: Array<{ pos: THREE.Vector3; eul: THREE.Euler; scale: THREE.Vector3; tone: number }> = [];

  const GOLDEN_ANGLE = 2.399963229728653;

  spots.forEach(([px, pz], idx) => {
    const planter = new THREE.Group();
    planter.name = `PumdikotOrnatePlanter_${idx + 1}`;
    planter.position.set(px, plazaY, pz);

    // 1. Carved Octagonal Granite Plinth + Basalt Reveal Ring
    const plinth = new THREE.Mesh(plinthGeo, mats.dressedGraniteMat);
    plinth.rotation.y = Math.PI / 8;
    plinth.position.y = 0.045;
    plinth.castShadow = true;
    plinth.receiveShadow = true;

    const revealRing = new THREE.Mesh(revealRingGeo, mats.blackBasaltMat);
    revealRing.position.y = 0.105;

    // 2. Fluted Lathe Terracotta Urn + Carved Stone Rim + Embossed Brass Belly Hoop
    const urnBaseY = 0.12;
    const urn = new THREE.Mesh(urnLatheGeo, mats.terracottaUrnMat);
    urn.position.y = urnBaseY;
    urn.castShadow = true;
    urn.receiveShadow = true;

    const collar = new THREE.Mesh(stoneCollarGeo, mats.greyPagodaStoneMat);
    collar.position.y = urnBaseY + 0.56;
    collar.castShadow = true;
    collar.receiveShadow = true;

    const brassBand = new THREE.Mesh(brassBellyBandGeo, mats.polishedBrassMat);
    brassBand.position.y = urnBaseY + 0.36;

    planter.add(plinth, revealRing, urn, collar, brassBand);

    for (let f = 0; f < 16; f++) {
      const a = (f / 16) * Math.PI * 2;
      const rib = new THREE.Mesh(fluteRibGeo, mats.dachiAppaBrickMat);
      rib.rotation.y = -a;
      rib.rotation.z = -0.22;
      rib.position.set(Math.cos(a) * 0.545, urnBaseY + 0.24, Math.sin(a) * 0.545);
      planter.add(rib);
    }

    for (let b = 0; b < 12; b++) {
      const a = (b / 12) * Math.PI * 2;
      const boss = new THREE.Mesh(lotusBossGeo, mats.goldMat);
      boss.rotation.y = Math.PI * 0.5 - a;
      boss.position.set(Math.cos(a) * 0.620, urnBaseY + 0.36, Math.sin(a) * 0.620);
      planter.add(boss);
    }

    group.add(planter);

    // Soil & plant coordinates in world/complex space
    const soilY = plazaY + urnBaseY + 0.51;
    const mound = baseMound.clone();
    mound.rotateY(idx * 0.72);
    mound.translate(px, soilY - 0.04, pz);
    moundParts.push(mound);

    // 3. Multi-stemmed Woody Shrub Skeleton + 3-Tier Layered Leaf Canopy + Blossoms
    const mainTrunkPts = [
      new THREE.Vector3(px, soilY + 0.04, pz),
      new THREE.Vector3(px + (idx % 2 === 0 ? 0.04 : -0.04), soilY + 0.24, pz + 0.03),
      new THREE.Vector3(px + (idx % 2 === 0 ? 0.08 : -0.07), soilY + 0.46, pz - 0.02),
    ];
    woodParts.push(createTaperedWoodyBranchGeo(mainTrunkPts, 0.044, 0.018, 7, 6));

    // Secondary forked woody boughs radiating outward
    const forkCount = 6;
    for (let fk = 0; fk < forkCount; fk++) {
      const a = fk * GOLDEN_ANGLE + idx * 0.9;
      const spread = 0.26 + (fk % 2) * 0.08;
      const h = 0.32 + (fk % 3) * 0.09;
      const pts = [
        new THREE.Vector3(px + Math.cos(a) * 0.04, soilY + 0.10, pz + Math.sin(a) * 0.04),
        new THREE.Vector3(px + Math.cos(a) * (spread * 0.58), soilY + h * 0.62, pz + Math.sin(a) * (spread * 0.58)),
        new THREE.Vector3(px + Math.cos(a) * spread, soilY + h, pz + Math.sin(a) * spread),
      ];
      woodParts.push(createTaperedWoodyBranchGeo(pts, 0.024, 0.008, 6, 5));

      const tipX = px + Math.cos(a) * spread;
      const tipY = soilY + h;
      const tipZ = pz + Math.sin(a) * spread;

      boughTransforms.push({
        pos: new THREE.Vector3(tipX, tipY - 0.04, tipZ),
        eul: new THREE.Euler(0.18 + (fk % 2) * 0.14, a, ((fk % 3) - 1) * 0.12, 'YXZ'),
        scale: 0.56 + (fk % 3) * 0.07,
        tone: 0.35 + ((fk * 17 + idx) % 10) * 0.06,
      });

      // Terminal blossoms on fork tips (hibiscus / marigold / jasmine alternation)
      if (fk % 3 === 0) {
        hibiscusBloomTransforms.push({
          pos: new THREE.Vector3(tipX + Math.cos(a) * 0.04, tipY + 0.12, tipZ + Math.sin(a) * 0.04),
          eul: new THREE.Euler(0.38, a, 0.15, 'YXZ'),
          scale: 1.08,
        });
      } else if (fk % 3 === 1) {
        goldBloomTransforms.push({
          pos: new THREE.Vector3(tipX + Math.cos(a) * 0.03, tipY + 0.10, tipZ + Math.sin(a) * 0.03),
          eul: new THREE.Euler(0.28, a + 0.4, -0.1, 'YXZ'),
          scale: 1.45,
        });
      } else {
        crimsonBloomTransforms.push({
          pos: new THREE.Vector3(tipX + Math.cos(a) * 0.03, tipY + 0.11, tipZ + Math.sin(a) * 0.03),
          eul: new THREE.Euler(0.32, a - 0.3, 0.08, 'YXZ'),
          scale: 1.38,
        });
      }
    }

    // Upper central leafy crown boughs
    for (let u = 0; u < 4; u++) {
      const a = u * GOLDEN_ANGLE + idx * 1.3;
      const r = 0.08 + (u % 2) * 0.05;
      boughTransforms.push({
        pos: new THREE.Vector3(px + Math.cos(a) * r, soilY + 0.34 + (u % 2) * 0.08, pz + Math.sin(a) * r),
        eul: new THREE.Euler(0.12, a, 0.05, 'YXZ'),
        scale: 0.62 - u * 0.03,
        tone: 0.55 + (u % 3) * 0.15,
      });
    }

    // Lower skirt of Marigold foliage sprays + clustered Sayapatri & Makhamali blooms
    const mgCount = 8;
    for (let m = 0; m < mgCount; m++) {
      const a = (m / mgCount) * Math.PI * 2 + idx * 0.41;
      const r = 0.33 + (m % 2) * 0.07;
      const bx = px + Math.cos(a) * r;
      const bz = pz + Math.sin(a) * r;
      const by = soilY + 0.09 + (m % 2) * 0.04;

      mgLeafTransforms.push({
        pos: new THREE.Vector3(bx, by, bz),
        eul: new THREE.Euler(0.45, a, ((m % 2) - 0.5) * 0.2, 'YXZ'),
        scale: 0.42 + (m % 3) * 0.05,
        tone: 0.4 + ((m * 11) % 5) * 0.12,
      });

      const bloomPos = new THREE.Vector3(
        px + Math.cos(a) * (r + 0.06),
        by + 0.11 + (m % 3) * 0.03,
        pz + Math.sin(a) * (r + 0.06),
      );
      const bloomEul = new THREE.Euler(0.42, a, 0.08, 'YXZ');
      if (m % 4 === 0) {
        saffronBloomTransforms.push({ pos: bloomPos, eul: bloomEul, scale: 1.50 });
      } else if (m % 4 === 1) {
        goldBloomTransforms.push({ pos: bloomPos, eul: bloomEul, scale: 1.48 });
      } else if (m % 4 === 2) {
        crimsonBloomTransforms.push({ pos: bloomPos, eul: bloomEul, scale: 1.42 });
      } else {
        jasmineBloomTransforms.push({ pos: bloomPos, eul: bloomEul, scale: 1.15 });
      }
    }

    // Outer gracefully arching pinnate sword-fern fronds cascading over the stone rim
    const fernCount = 10;
    for (let fn = 0; fn < fernCount; fn++) {
      const a = (fn / fernCount) * Math.PI * 2 + idx * 0.28;
      const r = 0.38 + (fn % 2) * 0.05;
      fernTransforms.push({
        pos: new THREE.Vector3(px + Math.cos(a) * r, soilY + 0.05, pz + Math.sin(a) * r),
        eul: new THREE.Euler(0.18 + (fn % 3) * 0.08, Math.PI * 0.5 - a, 0, 'YXZ'),
        scale: 0.72 + (fn % 3) * 0.09,
        tone: 0.32 + ((fn * 19 + idx) % 10) * 0.06,
      });
    }

    // Scattered mossy river pebbles nestled around the root crown on the humus soil
    for (let pb = 0; pb < 7; pb++) {
      const a = pb * GOLDEN_ANGLE + idx * 0.8;
      const r = 0.22 + (pb % 3) * 0.09;
      pebbleTransforms.push({
        pos: new THREE.Vector3(px + Math.cos(a) * r, soilY + 0.03, pz + Math.sin(a) * r),
        eul: new THREE.Euler(pb * 0.6, a, pb * 0.4),
        scale: new THREE.Vector3(0.68 + (pb % 3) * 0.16, 0.36, 0.58 + (pb % 2) * 0.14),
        tone: 0.35 + ((pb * 13) % 7) * 0.08,
      });
    }
  });

  if (woodParts.length > 0) {
    const mergedWood = mergeGeometries(woodParts, false)!;
    woodParts.forEach((p) => p.dispose());
    const woodMesh = new THREE.Mesh(mergedWood, bMats.barkMat);
    woodMesh.name = 'PumdikotPlanterWoodyStems';
    woodMesh.castShadow = true;
    woodMesh.receiveShadow = true;
    woodMesh.userData.nonCollidable = true;
    group.add(woodMesh);
  }

  if (moundParts.length > 0) {
    const mergedMound = mergeGeometries(moundParts, false)!;
    moundParts.forEach((p) => p.dispose());
    const moundMesh = new THREE.Mesh(mergedMound, bMats.soilMat);
    moundMesh.name = 'PumdikotPlanterHumusSoil';
    moundMesh.receiveShadow = true;
    moundMesh.userData.nonCollidable = true;
    group.add(moundMesh);
  }
  baseMound.dispose();

  const buildInstancedLayer = (
    name: string,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    items: Array<{ pos: THREE.Vector3; eul: THREE.Euler; scale: number | THREE.Vector3; tone?: number }>,
    tintMode: 'foliage' | 'stone' | 'none',
    castShadow = true,
  ) => {
    if (items.length === 0) return;
    const inst = new THREE.InstancedMesh(geo, mat, items.length);
    inst.name = name;
    inst.castShadow = castShadow;
    inst.receiveShadow = true;
    inst.userData.noMerge = true;
    inst.userData.nonCollidable = true;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      dummy.position.copy(it.pos);
      dummy.rotation.copy(it.eul);
      if (typeof it.scale === 'number') {
        dummy.scale.setScalar(it.scale);
      } else {
        dummy.scale.copy(it.scale);
      }
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);

      if (tintMode === 'foliage') {
        const t = it.tone ?? 0.5;
        color.setRGB(0.78 + t * 0.24, 0.82 + t * 0.22, 0.74 + t * 0.20);
        inst.setColorAt(i, color);
      } else if (tintMode === 'stone') {
        const t = it.tone ?? 0.5;
        color.setRGB(0.68 + t * 0.28, 0.72 + t * 0.26, 0.66 + t * 0.24);
        inst.setColorAt(i, color);
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  };

  // Dedicated rich multi-petal flower PBR materials (distinct warm marigold gold, saffron, crimson)
  const marigoldGoldMat = new THREE.MeshStandardMaterial({
    color: 0xf6a81b,
    emissive: 0x3b1f00,
    emissiveIntensity: 0.14,
    roughness: 0.52,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const marigoldSaffronMat = new THREE.MeshStandardMaterial({
    color: 0xe86416,
    emissive: 0x361000,
    emissiveIntensity: 0.14,
    roughness: 0.54,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const makhamaliCrimsonMat = new THREE.MeshStandardMaterial({
    color: 0xb61b52,
    emissive: 0x2c0212,
    emissiveIntensity: 0.14,
    roughness: 0.56,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const boughGeo = createMultiShoot3DBoughGeo(0.72, 0.74, 0.20, 0.08);
  const fernGeo = createArchedFernBladeGeo(0.26, 0.52, 0.11);
  const mgLeafGeo = createMultiShoot3DBoughGeo(0.62, 0.64, 0.15, 0.06);
  const jasmineGeo = createFivePetalCuppedBlossomGeo(0.032);
  const hibiscusGeo = createFivePetalCuppedBlossomGeo(0.044);
  const pebbleGeo = new THREE.IcosahedronGeometry(0.062, 1);

  buildInstancedLayer('PumdikotPlanterShrubBoughs', boughGeo, bMats.shrubSprigMat, boughTransforms, 'foliage', true);
  buildInstancedLayer('PumdikotPlanterFernFronds', fernGeo, bMats.fernFrondMat, fernTransforms, 'foliage', true);
  buildInstancedLayer('PumdikotPlanterMarigoldFoliage', mgLeafGeo, bMats.marigoldSprigMat, mgLeafTransforms, 'foliage', true);
  buildInstancedLayer('PumdikotPlanterMarigoldGold', floralGeos.marigoldHeadGeo, marigoldGoldMat, goldBloomTransforms, 'none', true);
  buildInstancedLayer('PumdikotPlanterMarigoldSaffron', floralGeos.marigoldHeadGeo, marigoldSaffronMat, saffronBloomTransforms, 'none', true);
  buildInstancedLayer('PumdikotPlanterMakhamali', floralGeos.makhamaliHeadGeo, makhamaliCrimsonMat, crimsonBloomTransforms, 'none', true);
  buildInstancedLayer('PumdikotPlanterJasmine', jasmineGeo, bMats.jasminePetalMat, jasmineBloomTransforms, 'none', false);
  buildInstancedLayer('PumdikotPlanterHibiscus', hibiscusGeo, bMats.hibiscusPetalMat, hibiscusBloomTransforms, 'none', false);
  buildInstancedLayer('PumdikotPlanterPebbles', pebbleGeo, bMats.pebbleMat, pebbleTransforms, 'stone', false);

  return group;
}

/**
 * Builds ultra-detailed inner polygonal View Plaza balustrades with stepped basalt shadow
 * plinths, molded white stone rails, Lathe-turned Kalash-vase balusters with bronze waist
 * collars, carved pedestal piers with inset mandala medallions, and caged heritage lanterns.
 */
export function buildPumdikotDetailedBalustrades(
  balSegments: ReadonlyArray<[number, number, number, number]>,
  plazaY: number,
  mats: PumdikotPbrMaterials,
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'PumdikotDetailedBalustrades';

  const postMap = new Map<string, { x: number; z: number; lamp: boolean }>();

  for (const [x1, z1, x2, z2] of balSegments) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const rotY = Math.atan2(x2 - x1, z2 - z1) - Math.PI * 0.5;
    const midX = (x1 + x2) * 0.5;
    const midZ = (z1 + z2) * 0.5;
    const trimLen = Math.max(0.25, len - 0.34);

    // Stepped basalt shadow plinth + molded lower marble sill + beveled curb lip
    const shadowPlinth = new THREE.Mesh(
      createUvScaledBox(trimLen, 0.055, 0.40, 1.0, 0.35),
      mats.blackBasaltMat,
    );
    shadowPlinth.position.set(midX, plazaY + 0.0275, midZ);
    shadowPlinth.rotation.y = rotY;
    shadowPlinth.receiveShadow = true;

    const sillBody = new THREE.Mesh(
      createUvScaledBox(trimLen, 0.145, 0.34, 1.0, 0.35),
      mats.whitePlasterMat,
    );
    sillBody.position.set(midX, plazaY + 0.1275, midZ);
    sillBody.rotation.y = rotY;
    sillBody.castShadow = true;
    sillBody.receiveShadow = true;

    const sillLip = new THREE.Mesh(
      createUvScaledBox(trimLen, 0.045, 0.38, 1.0, 0.35),
      mats.whitePlasterMat,
    );
    sillLip.position.set(midX, plazaY + 0.2225, midZ);
    sillLip.rotation.y = rotY;

    // Sculpted multi-profile upper handrail (soffit fillet + neck + bullnose coping cap)
    const railSoffit = new THREE.Mesh(
      createUvScaledBox(trimLen, 0.036, 0.34, 1.0, 0.35),
      mats.whitePlasterMat,
    );
    railSoffit.position.set(midX, plazaY + 0.908, midZ);
    railSoffit.rotation.y = rotY;

    const railCoping = new THREE.Mesh(
      createUvScaledBox(trimLen, 0.062, 0.41, 1.0, 0.35),
      mats.whitePlasterMat,
    );
    railCoping.position.set(midX, plazaY + 0.957, midZ);
    railCoping.rotation.y = rotY;
    railCoping.castShadow = true;

    const railTopCap = new THREE.Mesh(
      createUvScaledBox(trimLen, 0.034, 0.35, 1.0, 0.35),
      mats.whitePlasterMat,
    );
    railTopCap.position.set(midX, plazaY + 1.005, midZ);
    railTopCap.rotation.y = rotY;

    group.add(shadowPlinth, sillBody, sillLip, railSoffit, railCoping, railTopCap);

    const steps = Math.max(2, Math.round(len / 1.35));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const px = x1 + (x2 - x1) * t;
      const pz = z1 + (z2 - z1) * t;
      const key = `${Math.round(px * 20)},${Math.round(pz * 20)}`;
      const isLamp = s === 0 || s === steps || s % 4 === 0;
      const existing = postMap.get(key);
      if (existing) {
        existing.lamp = existing.lamp || isLamp;
      } else {
        postMap.set(key, { x: px, z: pz, lamp: isLamp });
      }
    }
  }

  const allPosts = Array.from(postMap.values());
  const balusterPosts = allPosts.filter((p) => !p.lamp);
  const lampPosts = allPosts.filter((p) => p.lamp);

  // Turned Kalash-Vase stone balusters (y = 0 .. 0.645m spanning sillLip -> railSoffit)
  const balusterProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.112, 0.0),
    new THREE.Vector2(0.112, 0.055),
    new THREE.Vector2(0.078, 0.105),
    new THREE.Vector2(0.116, 0.225),
    new THREE.Vector2(0.104, 0.325),
    new THREE.Vector2(0.062, 0.435),
    new THREE.Vector2(0.080, 0.515),
    new THREE.Vector2(0.066, 0.575),
    new THREE.Vector2(0.104, 0.625),
    new THREE.Vector2(0.108, 0.648),
    new THREE.Vector2(0.002, 0.648),
  ];
  const balusterGeo = new THREE.LatheGeometry(balusterProfile, 18);
  weldLatheSeamNormals(balusterGeo, 18);

  const collarGeo = new THREE.TorusGeometry(0.066, 0.011, 7, 16);
  collarGeo.rotateX(Math.PI * 0.5);

  const dummy = new THREE.Object3D();

  if (balusterPosts.length > 0) {
    const balInst = new THREE.InstancedMesh(balusterGeo, mats.whitePlasterMat, balusterPosts.length);
    balInst.name = 'PumdikotBalustradeKalashBalusters';
    balInst.castShadow = true;
    balInst.receiveShadow = true;
    balInst.userData.noMerge = true;

    const balCollarInst = new THREE.InstancedMesh(collarGeo, mats.agedBronzeMat, balusterPosts.length);
    balCollarInst.name = 'PumdikotBalustradeBronzeCollars';
    balCollarInst.userData.noMerge = true;
    balCollarInst.userData.nonCollidable = true;

    balusterPosts.forEach((p, idx) => {
      dummy.position.set(p.x, plazaY + 0.245, p.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      balInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x, plazaY + 0.68, p.z);
      dummy.updateMatrix();
      balCollarInst.setMatrixAt(idx, dummy.matrix);
    });
    balInst.instanceMatrix.needsUpdate = true;
    balCollarInst.instanceMatrix.needsUpdate = true;
    balInst.computeBoundingSphere();
    balCollarInst.computeBoundingSphere();
    group.add(balInst, balCollarInst);
  }

  // Carved Pedestal Piers + Recessed Medallion Plates + Ornate Caged Heritage Lanterns
  if (lampPosts.length > 0) {
    const pierBaseGeo = createUvScaledBox(0.50, 0.12, 0.50, 1.0, 0.35);
    const pierShaftGeo = createUvScaledBox(0.42, 0.92, 0.42, 1.0, 0.35);
    const pierNeckGeo = createUvScaledBox(0.46, 0.045, 0.46, 1.0, 0.35);
    const pierCapGeo = createUvScaledBox(0.52, 0.085, 0.52, 1.0, 0.35);
    const pierInsetGeo = new THREE.BoxGeometry(0.24, 0.52, 0.435);
    const pierInsetCrossGeo = new THREE.BoxGeometry(0.435, 0.52, 0.24);
    const bossGeo = new THREE.CylinderGeometry(0.052, 0.062, 0.448, 10);
    bossGeo.rotateX(Math.PI * 0.5);
    const bossCrossGeo = new THREE.CylinderGeometry(0.052, 0.062, 0.448, 10);
    bossCrossGeo.rotateZ(Math.PI * 0.5);

    // Ornate Lantern Base, Onion Frosted Glass, Wrought-Iron Cage Ribs & Pagoda Brass Finial Cap
    const lanternFootProfile: THREE.Vector2[] = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.165, 0.0),
      new THREE.Vector2(0.155, 0.025),
      new THREE.Vector2(0.095, 0.050),
      new THREE.Vector2(0.128, 0.082),
      new THREE.Vector2(0.118, 0.098),
      new THREE.Vector2(0.002, 0.098),
    ];
    const lanternFootGeo = new THREE.LatheGeometry(lanternFootProfile, 16);
    weldLatheSeamNormals(lanternFootGeo, 16);

    const lanternGlassProfile: THREE.Vector2[] = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.096, 0.0),
      new THREE.Vector2(0.132, 0.075),
      new THREE.Vector2(0.136, 0.145),
      new THREE.Vector2(0.112, 0.215),
      new THREE.Vector2(0.086, 0.255),
      new THREE.Vector2(0.002, 0.255),
    ];
    const lanternGlassGeo = new THREE.LatheGeometry(lanternGlassProfile, 16);
    weldLatheSeamNormals(lanternGlassGeo, 16);

    // 6-rib cage combined into a single BufferGeometry for ultra-low draw calls
    const cageParts: THREE.BufferGeometry[] = [];
    for (let r = 0; r < 6; r++) {
      const ang = (r / 6) * Math.PI * 2;
      const ribCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(ang) * 0.104, 0.0, Math.sin(ang) * 0.104),
        new THREE.Vector3(Math.cos(ang) * 0.146, 0.095, Math.sin(ang) * 0.146),
        new THREE.Vector3(Math.cos(ang) * 0.144, 0.175, Math.sin(ang) * 0.144),
        new THREE.Vector3(Math.cos(ang) * 0.096, 0.258, Math.sin(ang) * 0.096),
      ]);
      const rib = prepGeo(new THREE.TubeGeometry(ribCurve, 10, 0.009, 5, false));
      cageParts.push(rib);
    }
    const botRing = prepGeo(new THREE.TorusGeometry(0.112, 0.011, 6, 18));
    botRing.rotateX(Math.PI * 0.5);
    botRing.translate(0, 0.012, 0);
    const midRing = prepGeo(new THREE.TorusGeometry(0.148, 0.009, 6, 18));
    midRing.rotateX(Math.PI * 0.5);
    midRing.translate(0, 0.135, 0);
    const topRing = prepGeo(new THREE.TorusGeometry(0.104, 0.011, 6, 18));
    topRing.rotateX(Math.PI * 0.5);
    topRing.translate(0, 0.252, 0);
    cageParts.push(botRing, midRing, topRing);
    const lanternCageGeo = mergeGeometries(cageParts, false)!;
    cageParts.forEach((p) => p.dispose());

    const lanternCapProfile: THREE.Vector2[] = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.185, 0.0),
      new THREE.Vector2(0.160, 0.024),
      new THREE.Vector2(0.092, 0.068),
      new THREE.Vector2(0.048, 0.102),
      new THREE.Vector2(0.056, 0.118),
      new THREE.Vector2(0.024, 0.142),
      new THREE.Vector2(0.002, 0.168),
    ];
    const lanternCapGeo = new THREE.LatheGeometry(lanternCapProfile, 16);
    weldLatheSeamNormals(lanternCapGeo, 16);

    const makeInst = (name: string, geo: THREE.BufferGeometry, mat: THREE.Material, yOff: number, nonCol = false) => {
      const inst = new THREE.InstancedMesh(geo, mat, lampPosts.length);
      inst.name = name;
      inst.castShadow = !nonCol;
      inst.receiveShadow = true;
      inst.userData.noMerge = true;
      if (nonCol) inst.userData.nonCollidable = true;
      lampPosts.forEach((p, idx) => {
        dummy.position.set(p.x, plazaY + yOff, p.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        inst.setMatrixAt(idx, dummy.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      group.add(inst);
    };

    makeInst('PumdikotPierBases', pierBaseGeo, mats.blackBasaltMat, 0.06);
    makeInst('PumdikotPierShafts', pierShaftGeo, mats.whitePlasterMat, 0.58);
    makeInst('PumdikotPierNecks', pierNeckGeo, mats.blackBasaltMat, 1.04);
    makeInst('PumdikotPierCaps', pierCapGeo, mats.whitePlasterMat, 1.105);
    makeInst('PumdikotPierPanelsNS', pierInsetGeo, mats.blackBasaltMat, 0.58, true);
    makeInst('PumdikotPierPanelsEW', pierInsetCrossGeo, mats.blackBasaltMat, 0.58, true);
    makeInst('PumdikotPierBossesNS', bossGeo, mats.agedBronzeMat, 0.58, true);
    makeInst('PumdikotPierBossesEW', bossCrossGeo, mats.agedBronzeMat, 0.58, true);
    makeInst('PumdikotLanternFeet', lanternFootGeo, mats.agedBronzeMat, 1.148, true);
    makeInst('PumdikotLanternGlass', lanternGlassGeo, mats.warmLampMat, 1.242, true);
    makeInst('PumdikotLanternCages', lanternCageGeo, mats.wroughtIronMat, 1.242, true);
    makeInst('PumdikotLanternCaps', lanternCapGeo, mats.polishedBrassMat, 1.495, true);
  }

  return group;
}

/**
 * Builds carved Nepali dressed-granite & black-basalt temple courtyard benches
 * featuring stepped floor pads, S-scroll volute pedestal legs with bronze rosettes,
 * carved apron stretcher beams, and bullnose-beveled dressed granite seat slabs.
 */
export function buildPumdikotDetailedBenches(
  benchCoords: ReadonlyArray<[number, number, number]>,
  plazaY: number,
  mats: PumdikotPbrMaterials,
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'PumdikotDetailedGraniteBenches';

  // Carved S-scroll volute pedestal leg profile (side elevation in YZ, extruded along X)
  const legShape = new THREE.Shape();
  legShape.moveTo(-0.31, 0.0);
  legShape.lineTo(0.31, 0.0);
  legShape.lineTo(0.31, 0.07);
  legShape.bezierCurveTo(0.24, 0.12, 0.21, 0.20, 0.23, 0.28);
  legShape.bezierCurveTo(0.26, 0.34, 0.30, 0.37, 0.30, 0.42);
  legShape.lineTo(-0.30, 0.42);
  legShape.bezierCurveTo(-0.30, 0.37, -0.26, 0.34, -0.23, 0.28);
  legShape.bezierCurveTo(-0.21, 0.20, -0.24, 0.12, -0.31, 0.07);
  legShape.closePath();

  const legGeo = new THREE.ExtrudeGeometry(legShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.018,
    bevelSegments: 2,
    curveSegments: 10,
  });
  legGeo.rotateY(Math.PI * 0.5);
  legGeo.translate(-0.11, 0, 0);

  const floorPadGeo = createUvScaledBox(0.36, 0.045, 0.72, 0.8, 0.35);
  const apronGeo = createUvScaledBox(1.82, 0.12, 0.16, 0.8, 0.35);
  const shadowRevealGeo = createUvScaledBox(2.36, 0.036, 0.62, 0.8, 0.35);
  const seatMainGeo = createUvScaledBox(2.44, 0.085, 0.72, 1.0, 0.35);
  const seatBevelGeo = createUvScaledBox(2.50, 0.045, 0.77, 1.0, 0.35);
  const rosetteGeo = new THREE.CylinderGeometry(0.058, 0.068, 0.022, 12);
  rosetteGeo.rotateX(Math.PI * 0.5);
  const studGeo = new THREE.SphereGeometry(0.022, 8, 6);

  for (let idx = 0; idx < benchCoords.length; idx++) {
    const [bx, bz, rot] = benchCoords[idx];
    const bGroup = new THREE.Group();
    bGroup.name = `PumdikotGraniteBench_${idx + 1}`;
    bGroup.position.set(bx, plazaY, bz);
    bGroup.rotation.y = rot;

    for (const sx of [-0.90, 0.90]) {
      const pad = new THREE.Mesh(floorPadGeo, mats.blackBasaltMat);
      pad.position.set(sx, 0.0225, 0);
      pad.receiveShadow = true;

      const leg = new THREE.Mesh(legGeo, mats.dressedGraniteMat);
      leg.position.set(sx, 0.045, 0);
      leg.castShadow = true;
      leg.receiveShadow = true;

      const sideBoss = new THREE.Mesh(rosetteGeo, mats.agedBronzeMat);
      sideBoss.rotation.y = Math.PI * 0.5;
      sideBoss.position.set(sx + Math.sign(sx) * 0.128, 0.24, 0);

      bGroup.add(pad, leg, sideBoss);
    }

    const apron = new THREE.Mesh(apronGeo, mats.greyPagodaStoneMat);
    apron.position.y = 0.35;
    apron.castShadow = true;

    const centerRosette = new THREE.Mesh(rosetteGeo, mats.agedBronzeMat);
    centerRosette.position.set(0, 0.35, 0.086);
    const centerRosetteBack = centerRosette.clone();
    centerRosetteBack.position.z = -0.086;

    const shadowReveal = new THREE.Mesh(shadowRevealGeo, mats.blackBasaltMat);
    shadowReveal.position.y = 0.465;

    const seatMain = new THREE.Mesh(seatMainGeo, mats.dressedGraniteMat);
    seatMain.position.y = 0.525;
    seatMain.castShadow = true;
    seatMain.receiveShadow = true;

    const seatBevel = new THREE.Mesh(seatBevelGeo, mats.greyPagodaStoneMat);
    seatBevel.position.y = 0.58;
    seatBevel.castShadow = true;
    seatBevel.receiveShadow = true;

    bGroup.add(apron, centerRosette, centerRosetteBack, shadowReveal, seatMain, seatBevel);

    for (const sx of [-1.14, 1.14]) {
      for (const sz of [-0.30, 0.30]) {
        const cornerStud = new THREE.Mesh(studGeo, mats.agedBronzeMat);
        cornerStud.scale.set(1, 0.45, 1);
        cornerStud.position.set(sx, 0.605, sz);
        cornerStud.userData.nonCollidable = true;
        bGroup.add(cornerStud);
      }
    }

    group.add(bGroup);
  }

  return group;
}

/**
 * Builds the ultra-detailed Nepali Stone Pagoda Shrine (Sumeru / Ganesh Mandir) with
 * stepped dressed-granite Pitha plinth, flanked stairs, carved Ankhi-Jhyal lattice windows,
 * embossed brass Torana arch, 8 angled Tudal roof struts, visible eave rafters,
 * 4-armed seated Ganesha on double lotus throne, and volumetric Sukunda oil-lamp stands.
 */
export function buildPumdikotDetailedGaneshPagoda(
  mats: PumdikotPbrMaterials,
  bellOut: THREE.Group[],
  beaconLights: THREE.PointLight[],
  createHangingBronzeBellFn: (m: PumdikotPbrMaterials, scale?: number) => THREE.Group,
): THREE.Group {
  const pagoda = new THREE.Group();
  pagoda.name = 'PumdikotGaneshPagodaShrine';

  // 1. Stepped Molded Granite & Basalt Pitha Plinth (6.9m x 6.9m) + Checkered Approach Stairs
  const p1Basalt = new THREE.Mesh(createUvScaledBox(6.98, 0.08, 6.98, 1.2, 0.35), mats.blackBasaltMat);
  p1Basalt.position.y = 0.04;
  p1Basalt.receiveShadow = true;

  const p1 = new THREE.Mesh(createUvScaledBox(6.9, 0.22, 6.9, 1.2, 0.35), mats.dressedGraniteMat);
  p1.position.y = 0.17;
  p1.receiveShadow = true;
  p1.castShadow = true;

  const p2Basalt = new THREE.Mesh(createUvScaledBox(6.22, 0.06, 6.22, 1.2, 0.35), mats.blackBasaltMat);
  p2Basalt.position.y = 0.31;

  const p2 = new THREE.Mesh(createUvScaledBox(6.1, 0.24, 6.1, 1.2, 0.35), mats.greyPagodaStoneMat);
  p2.position.y = 0.44;
  p2.receiveShadow = true;
  p2.castShadow = true;

  // Approach steps (+Z front) + flanking cheek blocks & mini brass Kalashes
  const step1 = new THREE.Mesh(createUvScaledBox(3.15, 0.26, 0.90, 1.0, 0.35), mats.dressedGraniteMat);
  step1.position.set(0, 0.13, 3.88);
  step1.receiveShadow = true;
  step1.userData.nonCollidable = true;
  const step2 = new THREE.Mesh(createUvScaledBox(3.15, 0.26, 0.78, 1.0, 0.35), mats.greyPagodaStoneMat);
  step2.position.set(0, 0.39, 3.52);
  step2.receiveShadow = true;
  step2.userData.nonCollidable = true;

  const kalashFinialGeo = createMiniKalashFinialGeo(0.085, 0.25);
  for (const sx of [-1.66, 1.66]) {
    const cheek = new THREE.Mesh(createUvScaledBox(0.28, 0.42, 1.05, 1.0, 0.35), mats.blackBasaltMat);
    cheek.position.set(sx, 0.21, 3.82);
    cheek.castShadow = true;
    cheek.userData.nonCollidable = true;
    const finial = new THREE.Mesh(kalashFinialGeo, mats.polishedBrassMat);
    finial.position.set(sx, 0.42, 4.18);
    finial.userData.nonCollidable = true;
    pagoda.add(cheek, finial);
  }
  pagoda.add(p1Basalt, p1, p2Basalt, p2, step1, step2);

  const deckY = 0.56;

  // 2. Sanctum Walls with Dachi Appa Frieze, Basalt Pilasters & Carved Ankhi-Jhyal Windows
  const backWall = new THREE.Mesh(createUvScaledBox(3.54, 2.75, 0.46, 1.1, 0.35), mats.greyPagodaStoneMat);
  backWall.position.set(0, deckY + 1.375, -1.55);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  const backBrickFrieze = new THREE.Mesh(createUvScaledBox(3.60, 0.36, 0.50, 1.1, 0.35), mats.dachiAppaBrickMat);
  backBrickFrieze.position.set(0, deckY + 2.52, -1.55);
  pagoda.add(backWall, backBrickFrieze);

  for (const sx of [-1, 1]) {
    const sideWall = new THREE.Mesh(createUvScaledBox(0.46, 2.75, 3.54, 1.1, 0.35), mats.greyPagodaStoneMat);
    sideWall.position.set(sx * 1.55, deckY + 1.375, 0);
    sideWall.castShadow = true;
    sideWall.receiveShadow = true;

    const sideBrickFrieze = new THREE.Mesh(createUvScaledBox(0.50, 0.36, 3.60, 1.1, 0.35), mats.dachiAppaBrickMat);
    sideBrickFrieze.position.set(sx * 1.55, deckY + 2.52, 0);
    pagoda.add(sideWall, sideBrickFrieze);

    // Carved Newari Ankhi-Jhyal Lattice Window on exterior face of each side wall
    const winGroup = new THREE.Group();
    winGroup.position.set(sx * 1.79, deckY + 1.50, 0.05);
    winGroup.rotation.y = sx > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    const winBack = new THREE.Mesh(new THREE.BoxGeometry(1.10, 1.15, 0.04), mats.blackBasaltMat);
    const winTop = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.14, 0.11), mats.carvedTimberMat);
    winTop.position.set(0, 0.62, 0.03);
    const winBot = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.12, 0.11), mats.carvedTimberMat);
    winBot.position.set(0, -0.60, 0.03);
    winGroup.add(winBack, winTop, winBot);
    for (const wx of [-0.56, 0.56]) {
      const stile = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.24, 0.10), mats.carvedTimberMat);
      stile.position.set(wx, 0, 0.03);
      winGroup.add(stile);
    }
    for (let gx = -2; gx <= 2; gx++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.08, 0.045), mats.carvedTimberMat);
      bar.position.set(gx * 0.18, 0, 0.025);
      winGroup.add(bar);
    }
    for (let gy = -2; gy <= 2; gy++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.035, 0.045), mats.carvedTimberMat);
      bar.position.set(0, gy * 0.20, 0.025);
      winGroup.add(bar);
    }
    const winCrest = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 6, 14, Math.PI), mats.polishedBrassMat);
    winCrest.position.set(0, 0.68, 0.05);
    winGroup.add(winCrest);
    pagoda.add(winGroup);
  }

  // Front Sanctum Carved Portal Pilasters & Rich Brass Torana Tympanum Arch
  for (const sx of [-1.26, 1.26]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.48, 0.34), mats.carvedTimberMat);
    jamb.position.set(sx, deckY + 1.24, 1.66);
    jamb.castShadow = true;
    pagoda.add(jamb);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.24, 0.38), mats.carvedTimberMat);
  lintel.position.set(0, deckY + 2.52, 1.66);
  pagoda.add(lintel);

  const toranaGroup = new THREE.Group();
  toranaGroup.position.set(0, deckY + 2.38, 1.84);
  const toranaBack = new THREE.Mesh(
    new THREE.CircleGeometry(1.12, 22, 0, Math.PI),
    mats.crimsonGateMat,
  );
  const toranaArch = new THREE.Mesh(
    new THREE.TorusGeometry(1.12, 0.085, 8, 24, Math.PI),
    mats.goldMat,
  );
  const toranaInnerArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.84, 0.045, 7, 20, Math.PI),
    mats.polishedBrassMat,
  );
  const kirtiApex = new THREE.Mesh(createMiniKalashFinialGeo(0.11, 0.26), mats.goldMat);
  kirtiApex.position.set(0, 1.12, 0.02);
  toranaGroup.add(toranaBack, toranaArch, toranaInnerArch, kirtiApex);
  pagoda.add(toranaGroup);

  // 3. Four Outer Multi-Part Carved Temple Columns + 8 Angled Tudal Roof Struts + Eave Rafters
  const colShaftGeo = new THREE.CylinderGeometry(0.145, 0.165, 2.28, 12);
  const colCapGeo = new THREE.BoxGeometry(0.48, 0.16, 0.48);
  const colBracketGeo = new THREE.BoxGeometry(0.76, 0.15, 0.24);
  for (const sx of [-2.4, 2.4]) {
    for (const sz of [-2.4, 2.4]) {
      const colRoot = new THREE.Group();
      colRoot.position.set(sx, deckY, sz);
      const base = new THREE.Mesh(createUvScaledBox(0.42, 0.26, 0.42, 0.8, 0.35), mats.blackBasaltMat);
      base.position.y = 0.13;
      const shaft = new THREE.Mesh(colShaftGeo, mats.carvedTimberMat);
      shaft.position.y = 1.40;
      shaft.castShadow = true;
      const band1 = new THREE.Mesh(new THREE.TorusGeometry(0.162, 0.020, 7, 14), mats.polishedBrassMat);
      band1.rotation.x = Math.PI * 0.5;
      band1.position.y = 0.72;
      const band2 = band1.clone();
      band2.position.y = 2.02;
      const cap = new THREE.Mesh(colCapGeo, mats.carvedTimberMat);
      cap.position.y = 2.60;
      const metha1 = new THREE.Mesh(colBracketGeo, mats.carvedTimberMat);
      metha1.position.y = 2.72;
      const metha2 = new THREE.Mesh(colBracketGeo, mats.carvedTimberMat);
      metha2.rotation.y = Math.PI * 0.5;
      metha2.position.y = 2.72;
      colRoot.add(base, shaft, band1, band2, cap, metha1, metha2);
      pagoda.add(colRoot);
    }
  }

  // Visible Carved Under-Eave Rafters (Dhalin) & 8 Angled Tudal Struts
  const rafterGeo = new THREE.BoxGeometry(0.08, 0.08, 1.24);
  for (let side = 0; side < 4; side++) {
    const rot = (side / 4) * Math.PI * 2;
    for (let r = -3; r <= 3; r++) {
      const rf = new THREE.Mesh(rafterGeo, mats.carvedTimberMat);
      const off = r * 0.68;
      rf.rotation.order = 'YXZ';
      rf.rotation.y = rot;
      rf.rotation.x = 0.20;
      rf.position.set(
        Math.sin(rot) * 2.38 + Math.cos(rot) * off,
        deckY + 2.79,
        Math.cos(rot) * 2.38 - Math.sin(rot) * off,
      );
      rf.userData.nonCollidable = true;
      pagoda.add(rf);
    }
  }

  const tudalStrutGeo = new THREE.BoxGeometry(0.14, 1.08, 0.16);
  const tudalAccentGeo = new THREE.CylinderGeometry(0.06, 0.08, 0.34, 8);
  for (let t = 0; t < 8; t++) {
    const a = ((t + 0.5) / 8) * Math.PI * 2;
    const strut = new THREE.Mesh(tudalStrutGeo, mats.carvedTimberMat);
    strut.position.set(Math.sin(a) * 2.18, deckY + 2.48, Math.cos(a) * 2.18);
    strut.rotation.order = 'YXZ';
    strut.rotation.y = a;
    strut.rotation.x = 0.58;
    strut.userData.nonCollidable = true;
    const accent = new THREE.Mesh(tudalAccentGeo, mats.agedBronzeMat);
    accent.position.set(Math.sin(a) * 2.24, deckY + 2.52, Math.cos(a) * 2.24);
    accent.rotation.order = 'YXZ';
    accent.rotation.y = a;
    accent.rotation.x = 0.58;
    accent.userData.nonCollidable = true;
    pagoda.add(strut, accent);
  }

  // 4. Sculpted 4-Armed Seated Ganesha Murti on Double Vishva-Padma Lotus Throne
  const ganesh = new THREE.Group();
  ganesh.name = 'SculptedGaneshMurti';
  ganesh.position.set(0, deckY, -0.35);

  // Double Basalt & Bronze Vishva-Padma Lotus Throne
  const throneBase = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.86, 0.24, 16), mats.blackBasaltMat);
  throneBase.position.y = 0.12;
  const throneDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.22, 20), mats.greyPagodaStoneMat);
  throneDrum.position.y = 0.35;
  const lotusSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.58, 0.10, 20), mats.polishedBrassMat);
  lotusSeat.position.y = 0.50;
  ganesh.add(throneBase, throneDrum, lotusSeat);

  const gPetalGeo = createSculptedLotusPetalGeo(0.11, 0.17, 0.018, 0.005);
  for (let p = 0; p < 14; p++) {
    const a = (p / 14) * Math.PI * 2;
    const pet = new THREE.Mesh(gPetalGeo, p % 2 === 0 ? mats.goldMat : mats.polishedBrassMat);
    pet.rotation.order = 'YXZ';
    pet.rotation.y = Math.PI * 0.5 - a;
    pet.rotation.x = 0.52;
    pet.position.set(Math.cos(a) * 0.59, 0.44, Math.sin(a) * 0.59);
    ganesh.add(pet);
  }

  // Ornate Radiant Brass Prabhavali Halo Arch behind Ganesh
  const prabhavaliGroup = new THREE.Group();
  prabhavaliGroup.position.set(0, 1.32, -0.34);
  const haloArch = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.046, 8, 28, Math.PI * 1.25), mats.goldMat);
  haloArch.rotation.z = -Math.PI * 0.125;
  const haloInner = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.022, 7, 24, Math.PI * 1.25), mats.polishedBrassMat);
  haloInner.rotation.z = -Math.PI * 0.125;
  const haloApex = new THREE.Mesh(createMiniKalashFinialGeo(0.08, 0.22), mats.goldMat);
  haloApex.position.set(0, 0.79, 0);
  prabhavaliGroup.add(haloArch, haloInner, haloApex);
  for (let fl = 0; fl < 9; fl++) {
    const a = -0.2 + (fl / 8) * (Math.PI + 0.4);
    const pet = new THREE.Mesh(gPetalGeo, mats.goldMat);
    pet.scale.setScalar(0.75);
    pet.position.set(Math.cos(a) * 0.78, Math.sin(a) * 0.78, 0);
    pet.rotation.z = a - Math.PI * 0.5;
    prabhavaliGroup.add(pet);
  }
  ganesh.add(prabhavaliGroup);

  // Folded Padmasana Legs, Crimson-Gold Dhoti & Plump Sculpted Belly
  const dhotiBase = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 0.24, 18), mats.crimsonGateMat);
  dhotiBase.position.y = 0.64;
  for (const sx of [-1, 1]) {
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.165, 0.34, 6, 12), mats.crimsonGateMat);
    thigh.rotation.order = 'YXZ';
    thigh.rotation.y = sx * 0.68;
    thigh.rotation.z = Math.PI * 0.46;
    thigh.position.set(sx * 0.28, 0.64, 0.14);
    const anklet = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.022, 6, 12), mats.goldMat);
    anklet.position.set(sx * 0.14, 0.63, 0.36);
    anklet.rotation.x = Math.PI * 0.4;
    ganesh.add(thigh, anklet);
  }

  const gBelly = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14), mats.goldMat);
  gBelly.scale.set(1.12, 0.96, 0.94);
  gBelly.position.set(0, 0.96, 0.03);
  gBelly.castShadow = true;

  const gChest = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 12), mats.goldMat);
  gChest.scale.set(1.15, 0.92, 0.88);
  gChest.position.set(0, 1.24, 0.0);

  const gWaistBelt = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.034, 8, 22), mats.crimsonGateMat);
  gWaistBelt.rotation.x = Math.PI * 0.5;
  gWaistBelt.position.set(0, 0.82, 0.04);

  const janaiCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.24, 1.42, 0.06),
    new THREE.Vector3(-0.08, 1.20, 0.34),
    new THREE.Vector3(0.18, 0.98, 0.38),
    new THREE.Vector3(0.34, 0.82, 0.18),
  ]);
  const janai = new THREE.Mesh(new THREE.TubeGeometry(janaiCurve, 14, 0.022, 6, false), mats.polishedBrassMat);
  const necklace = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 8, 18), mats.polishedBrassMat);
  necklace.rotation.x = Math.PI * 0.38;
  necklace.position.set(0, 1.38, 0.14);
  ganesh.add(dhotiBase, gBelly, gChest, gWaistBelt, janai, necklace);

  // 4 Articulated Arms (Abhaya Blessing, Modak Bowl, Parashu Axe, Pasha Noose)
  const addArm = (pts: THREE.Vector3[], rStart = 0.085, rEnd = 0.062) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const armMesh = new THREE.Mesh(
      createTaperedWoodyBranchGeo(pts, rStart, rEnd, 10, 10),
      mats.goldMat,
    );
    const wrist = pts[pts.length - 1];
    const bangle = new THREE.Mesh(new THREE.TorusGeometry(rEnd * 1.15, 0.015, 6, 12), mats.polishedBrassMat);
    bangle.position.copy(wrist);
    bangle.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), curve.getTangentAt(1).normalize());
    ganesh.add(armMesh, bangle);
  };
  // Lower right arm (Abhaya mudra)
  addArm([new THREE.Vector3(-0.34, 1.28, 0.02), new THREE.Vector3(-0.46, 1.04, 0.18), new THREE.Vector3(-0.36, 0.98, 0.38)]);
  const abhayaPalm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.13, 0.035), mats.goldMat);
  abhayaPalm.position.set(-0.36, 1.05, 0.41);
  // Lower left arm (holding Modak bowl)
  addArm([new THREE.Vector3(0.34, 1.28, 0.02), new THREE.Vector3(0.46, 1.00, 0.16), new THREE.Vector3(0.30, 0.94, 0.38)]);
  const modakBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.06, 0.07, 12), mats.polishedBrassMat);
  modakBowl.position.set(0.28, 0.96, 0.41);
  const modakPile = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.10, 10), mats.goldMat);
  modakPile.position.set(0.28, 1.03, 0.41);
  // Upper right arm (Parashu axe)
  addArm([new THREE.Vector3(-0.32, 1.32, -0.05), new THREE.Vector3(-0.56, 1.36, -0.02), new THREE.Vector3(-0.54, 1.62, 0.08)], 0.075, 0.055);
  const axeShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 8), mats.polishedBrassMat);
  axeShaft.position.set(-0.56, 1.68, 0.08);
  const axeBlade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.025), mats.polishedBrassMat);
  axeBlade.position.set(-0.63, 1.84, 0.08);
  // Upper left arm (Pasha lotus noose)
  addArm([new THREE.Vector3(0.32, 1.32, -0.05), new THREE.Vector3(0.56, 1.36, -0.02), new THREE.Vector3(0.54, 1.62, 0.08)], 0.075, 0.055);
  const pashaRing = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.016, 7, 14), mats.polishedBrassMat);
  pashaRing.position.set(0.55, 1.72, 0.08);
  ganesh.add(abhayaPalm, modakBowl, modakPile, axeShaft, axeBlade, pashaRing);

  // Detailed Elephant Head, Fan Ears, Tusks, Curled Ribbed S-Trunk & 3-Tier Ratna-Mukut Crown
  const gHead = new THREE.Mesh(new THREE.SphereGeometry(0.31, 18, 14), mats.goldMat);
  gHead.scale.set(1.04, 1.08, 1.02);
  gHead.position.set(0, 1.58, 0.06);
  const tilak = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.11, 0.02), mats.crimsonGateMat);
  tilak.position.set(0, 1.68, 0.365);
  ganesh.add(gHead, tilak);

  const earShape = new THREE.Shape();
  earShape.moveTo(0, 0.14);
  earShape.bezierCurveTo(0.28, 0.26, 0.38, -0.02, 0.24, -0.24);
  earShape.bezierCurveTo(0.12, -0.34, 0.02, -0.22, 0, -0.10);
  earShape.closePath();
  const earGeo = new THREE.ExtrudeGeometry(earShape, {
    depth: 0.035,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 8,
  });
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, mats.goldMat);
    ear.position.set(sx * 0.24, 1.58, 0.02);
    ear.scale.x = sx;
    ear.rotation.y = -sx * 0.32;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), mats.blackBasaltMat);
    eye.scale.set(1.2, 0.72, 0.6);
    eye.position.set(sx * 0.13, 1.63, 0.33);
    ganesh.add(ear, eye);
  }

  // Right whole ivory tusk & Left broken ivory tusk
  const wholeTuskCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.13, 1.44, 0.28),
    new THREE.Vector3(-0.17, 1.38, 0.42),
    new THREE.Vector3(-0.13, 1.44, 0.52),
  ]);
  const wholeTusk = new THREE.Mesh(
    createTaperedWoodyBranchGeo(wholeTuskCurve.getPoints(4), 0.036, 0.008, 8, 8),
    mats.ivoryMat,
  );
  const brokenTuskCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.13, 1.44, 0.28),
    new THREE.Vector3(0.16, 1.40, 0.38),
  ]);
  const brokenTusk = new THREE.Mesh(
    createTaperedWoodyBranchGeo(brokenTuskCurve.getPoints(2), 0.036, 0.022, 5, 8),
    mats.ivoryMat,
  );
  ganesh.add(wholeTusk, brokenTusk);

  // Gracefully Curled Ribbed S-Trunk reaching toward the Modak bowl
  const trunkPts = [
    new THREE.Vector3(0, 1.54, 0.33),
    new THREE.Vector3(0.02, 1.36, 0.45),
    new THREE.Vector3(0.08, 1.18, 0.44),
    new THREE.Vector3(0.20, 1.07, 0.41),
    new THREE.Vector3(0.26, 1.09, 0.39),
  ];
  const gTrunk = new THREE.Mesh(
    createTaperedWoodyBranchGeo(trunkPts, 0.105, 0.042, 16, 12),
    mats.goldMat,
  );
  ganesh.add(gTrunk);

  // Ornate 3-Tier Ratna-Mukut Crown
  const crownGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.24, 0.0),
      new THREE.Vector2(0.26, 0.05),
      new THREE.Vector2(0.19, 0.14),
      new THREE.Vector2(0.21, 0.17),
      new THREE.Vector2(0.13, 0.28),
      new THREE.Vector2(0.15, 0.31),
      new THREE.Vector2(0.06, 0.42),
      new THREE.Vector2(0.002, 0.50),
    ],
    18,
  );
  weldLatheSeamNormals(crownGeo, 18);
  const gCrown = new THREE.Mesh(crownGeo, mats.polishedBrassMat);
  gCrown.position.set(0, 1.82, 0.04);
  ganesh.add(gCrown);

  pagoda.add(ganesh);

  // 5. Two-Tier Concave Flared Jhingati Pagoda Roofs + Upper Niche Tier + Lathe Gajur Crown
  const ganeshBellGeo = createCornerKinkiniBellGeo();
  const roof1 = new THREE.Mesh(
    createSquareConcavePagodaCapGeo(3.15, 1.30, 1.25, 0.28, 12),
    mats.carvedTimberMat,
  );
  roof1.position.y = deckY + 2.75;
  roof1.castShadow = true;
  roof1.userData.nonCollidable = true;

  const midCore = new THREE.Mesh(createUvScaledBox(2.8, 1.25, 2.8, 1.1, 0.35), mats.dachiAppaBrickMat);
  midCore.position.y = deckY + 4.45;
  midCore.userData.nonCollidable = true;

  // 4 Cardinal Miniature Shrine Niches on Upper Brick Tier
  const upperNicheEmblemGeo = createMiniKalashFinialGeo(0.06, 0.18);
  for (let side = 0; side < 4; side++) {
    const a = (side / 4) * Math.PI * 2;
    const ng = new THREE.Group();
    ng.rotation.y = a;
    ng.position.set(Math.sin(a) * 1.42, deckY + 4.46, Math.cos(a) * 1.42);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.72, 0.08), mats.carvedTimberMat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.54, 0.095), mats.blackBasaltMat);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.028, 6, 12, Math.PI), mats.goldMat);
    arch.position.set(0, 0.12, 0.04);
    const emblem = new THREE.Mesh(upperNicheEmblemGeo, mats.goldMat);
    emblem.position.set(0, -0.22, 0.05);
    ng.add(frame, back, arch, emblem);
    ng.userData.nonCollidable = true;
    pagoda.add(ng);
  }

  const roof2 = new THREE.Mesh(
    createSquareConcavePagodaCapGeo(2.25, 0.36, 1.15, 0.22, 10),
    mats.carvedTimberMat,
  );
  roof2.position.y = deckY + 4.92;
  roof2.castShadow = true;
  roof2.userData.nonCollidable = true;

  const gajur = new THREE.Mesh(createPillarKalashGajurGeo(), mats.goldMat);
  gajur.scale.setScalar(2.25);
  gajur.position.y = deckY + 6.06;

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const bell1 = new THREE.Mesh(ganeshBellGeo, mats.polishedBrassMat);
      bell1.scale.setScalar(1.25);
      bell1.position.set(sx * 2.82, deckY + 2.647, sz * 2.82);
      const bell2 = new THREE.Mesh(ganeshBellGeo, mats.polishedBrassMat);
      bell2.position.set(sx * 2.02, deckY + 4.837, sz * 2.02);
      pagoda.add(bell1, bell2);
    }
  }
  pagoda.add(roof1, midCore, roof2, gajur);

  // 6. Twin Hanging Bronze Bells (for bellOut test!) + Turned Brass Sukunda Lamp Stands & Volumetric Flames
  const sukundaProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.20, 0.05),
    new THREE.Vector2(0.11, 0.14),
    new THREE.Vector2(0.14, 0.24),
    new THREE.Vector2(0.085, 0.44),
    new THREE.Vector2(0.115, 0.56),
    new THREE.Vector2(0.075, 0.64),
    new THREE.Vector2(0.18, 0.72),
    new THREE.Vector2(0.21, 0.78),
    new THREE.Vector2(0.17, 0.78),
    new THREE.Vector2(0.11, 0.70),
    new THREE.Vector2(0.002, 0.69),
  ];
  const sukundaGeo = new THREE.LatheGeometry(sukundaProfile, 18);
  weldLatheSeamNormals(sukundaGeo, 18);

  for (const sx of [-1.2, 1.2]) {
    const bell = createHangingBronzeBellFn(mats, 0.72);
    bell.position.set(sx, deckY + 2.7, 2.35);
    pagoda.add(bell);
    bellOut.push(bell);

    const lampStand = new THREE.Mesh(sukundaGeo, mats.polishedBrassMat);
    lampStand.position.set(sx * 1.9, deckY, 2.45);
    lampStand.castShadow = true;
    const diyoRig = createRealisticDiyoFireRig({
      includeGheeBowlRadius: 0.15,
      includeWick: true,
      flameRadius: 0.048,
      flameHeight: 0.21,
      haloScale: 0.45,
      wickLeanZ: 0.04,
    });
    diyoRig.position.set(sx * 1.9, deckY + 0.72, 2.45);
    pagoda.add(lampStand, diyoRig);
  }

  const shrineLight = new THREE.PointLight(0xffb44c, 2.0, 14, 1.6);
  shrineLight.position.set(0, deckY + 1.85, 0.8);
  shrineLight.userData.intensityScale = 1.4;
  shrineLight.userData.warmFlicker = true;
  shrineLight.userData.flickerAmp = 0.1;
  pagoda.add(shrineLight);
  beaconLights.push(shrineLight);

  return pagoda;
}

/**
 * Replaces stacked copper spheres with authentic hammered-copper Lathe Gagri & Purna-Kalash
 * water vessels seated on woven brass rings and crowned with mango leaves, coconut & marigolds.
 */
export function buildPumdikotDetailedKalashClusters(
  spots: ReadonlyArray<[number, number]>,
  plazaY: number,
  mats: PumdikotPbrMaterials,
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'PumdikotDetailedCopperKalashes';

  const gagriProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.175, 0.0),
    new THREE.Vector2(0.245, 0.09),
    new THREE.Vector2(0.290, 0.22),
    new THREE.Vector2(0.268, 0.34),
    new THREE.Vector2(0.142, 0.43),
    new THREE.Vector2(0.135, 0.48),
    new THREE.Vector2(0.185, 0.53),
    new THREE.Vector2(0.165, 0.535),
    new THREE.Vector2(0.118, 0.48),
    new THREE.Vector2(0.002, 0.43),
  ];
  const gagriGeo = new THREE.LatheGeometry(gagriProfile, 22);
  weldLatheSeamNormals(gagriGeo, 22);

  const ringBaseGeo = new THREE.TorusGeometry(0.185, 0.030, 8, 20);
  ringBaseGeo.rotateX(Math.PI * 0.5);
  const bellyBandGeo = new THREE.TorusGeometry(0.292, 0.012, 6, 22);
  bellyBandGeo.rotateX(Math.PI * 0.5);
  const mangoLeafGeo = createSculptedLotusPetalGeo(0.068, 0.20, 0.008, 0.014);
  const coconutGeo = new THREE.SphereGeometry(0.092, 12, 10);
  const marigoldGeo = getFloralBlossomGeos().marigoldHeadGeo;

  spots.forEach(([kx, kz], idx) => {
    const cluster = new THREE.Group();
    cluster.name = `PumdikotKalashCluster_${idx + 1}`;
    cluster.position.set(kx, plazaY, kz);

    const cushionRing = new THREE.Mesh(ringBaseGeo, mats.agedBronzeMat);
    cushionRing.position.y = 0.025;

    const lowerGagri = new THREE.Mesh(gagriGeo, mats.copperMat);
    lowerGagri.position.y = 0.028;
    lowerGagri.castShadow = true;
    lowerGagri.receiveShadow = true;

    const lowerBand = new THREE.Mesh(bellyBandGeo, mats.polishedBrassMat);
    lowerBand.position.y = 0.25;

    const upperKalash = new THREE.Mesh(gagriGeo, mats.copperMat);
    upperKalash.scale.setScalar(0.72);
    upperKalash.position.y = 0.51;
    upperKalash.castShadow = true;

    const upperBand = new THREE.Mesh(bellyBandGeo, mats.polishedBrassMat);
    upperBand.scale.setScalar(0.72);
    upperBand.position.y = 0.67;

    const leafBaseY = 0.87;
    for (let l = 0; l < 7; l++) {
      const a = (l / 7) * Math.PI * 2 + idx * 0.5;
      const leaf = new THREE.Mesh(mangoLeafGeo, mats.belLeafMat);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = Math.PI * 0.5 - a;
      leaf.rotation.x = 0.92;
      leaf.position.set(Math.cos(a) * 0.055, leafBaseY, Math.sin(a) * 0.055);
      leaf.userData.nonCollidable = true;
      cluster.add(leaf);
    }

    const coconut = new THREE.Mesh(coconutGeo, mats.rudrakshaMat);
    coconut.scale.set(1.0, 1.24, 1.0);
    coconut.position.y = 0.93;
    coconut.userData.nonCollidable = true;

    const topBloom = new THREE.Mesh(marigoldGeo, mats.marigoldMat);
    topBloom.position.y = 1.045;
    topBloom.scale.setScalar(1.35);
    topBloom.userData.nonCollidable = true;

    cluster.add(cushionRing, lowerGagri, lowerBand, upperKalash, upperBand, coconut, topBloom);
    group.add(cluster);
  });

  return group;
}

/**
 * Builds the carved Shivakunda perimeter dressed-granite curb with overhanging coping,
 * bolted stainless-steel guardrails with spherical finial caps, and the monumental central
 * Shiva Lingam shrine crowned with a 5-hooded golden Vasuki Naga canopy & sculpted Gomukha spout.
 */
export function buildPumdikotShivakundaShrineAndCurb(
  c: {
    plazaY: number;
    pondWaterHalf: number;
    pondOuterHalf: number;
    pondRailHalf: number;
    pondWaterY: number;
    pondFloorY: number;
  },
  mats: PumdikotPbrMaterials,
): THREE.Group {
  const container = new THREE.Group();
  container.name = 'PumdikotShivakundaArchitecture';

  // 1. World-UV-Scaled Dressed Granite Curb + Overhanging Coping + Turquoise Mosaic Tank Walls
  for (const sx of [-1, 1]) {
    const curbEW = new THREE.Mesh(
      createUvScaledBox(0.95, 0.22, c.pondOuterHalf * 2, 1.15, 0.35),
      mats.dressedGraniteMat,
    );
    curbEW.position.set(sx * (c.pondWaterHalf + 0.48), c.plazaY + 0.11, 0);
    curbEW.receiveShadow = true;
    curbEW.castShadow = true;

    const copingEW = new THREE.Mesh(
      createUvScaledBox(1.04, 0.06, c.pondOuterHalf * 2 + 0.08, 1.15, 0.35),
      mats.greyPagodaStoneMat,
    );
    copingEW.position.set(sx * (c.pondWaterHalf + 0.48), c.plazaY + 0.25, 0);
    copingEW.castShadow = true;

    const tileWallEW = new THREE.Mesh(
      createUvScaledBox(0.24, 1.25, c.pondWaterHalf * 2, 1.2, 0.4),
      mats.blueMosaicMat,
    );
    tileWallEW.position.set(sx * (c.pondWaterHalf + 0.08), c.plazaY - 0.56, 0);
    container.add(curbEW, copingEW, tileWallEW);
  }
  for (const sz of [-1, 1]) {
    const curbNS = new THREE.Mesh(
      createUvScaledBox((c.pondWaterHalf + 0.004) * 2, 0.22, 0.95, 1.15, 0.35),
      mats.dressedGraniteMat,
    );
    curbNS.position.set(0, c.plazaY + 0.11, sz * (c.pondWaterHalf + 0.48));
    curbNS.receiveShadow = true;
    curbNS.castShadow = true;

    const copingNS = new THREE.Mesh(
      createUvScaledBox((c.pondWaterHalf - 0.036) * 2, 0.06, 1.04, 1.15, 0.35),
      mats.greyPagodaStoneMat,
    );
    copingNS.position.set(0, c.plazaY + 0.25, sz * (c.pondWaterHalf + 0.48));
    copingNS.castShadow = true;

    const tileWallNS = new THREE.Mesh(
      createUvScaledBox((c.pondWaterHalf - 0.042) * 2, 1.25, 0.24, 1.2, 0.4),
      mats.blueMosaicMat,
    );
    tileWallNS.position.set(0, c.plazaY - 0.56, sz * (c.pondWaterHalf + 0.08));
    container.add(curbNS, copingNS, tileWallNS);
  }

  // Stepped turquoise ceramic tile shelf & pond floor
  const stepShelf = new THREE.Mesh(
    createUvScaledBox(c.pondWaterHalf * 2, 0.35, c.pondWaterHalf * 2, 1.5, 0.5),
    mats.blueMosaicMat,
  );
  stepShelf.position.y = c.pondFloorY - 0.18;
  const innerStep = new THREE.Mesh(
    createUvScaledBox(c.pondWaterHalf * 1.85, 0.28, c.pondWaterHalf * 1.85, 1.5, 0.5),
    mats.blueMosaicMat,
  );
  innerStep.position.y = c.pondFloorY + 0.02;
  container.add(stepShelf, innerStep);

  // 2. Bolted Stainless-Steel Perimeter Guardrail (base flanges, collar joints & spherical caps)
  const sr = c.pondRailHalf - 0.2;
  const flangeGeo = new THREE.CylinderGeometry(0.088, 0.102, 0.036, 12);
  const collarRingGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.065, 12);
  const capSphereGeo = new THREE.SphereGeometry(0.048, 12, 10);
  const postGeo = new THREE.CylinderGeometry(0.040, 0.040, 1.05, 12);

  const addStainlessPost = (px: number, pz: number) => {
    const post = new THREE.Mesh(postGeo, mats.stainlessRailMat);
    post.position.set(px, c.plazaY + 0.525, pz);
    post.castShadow = true;

    const flange = new THREE.Mesh(flangeGeo, mats.stainlessRailMat);
    flange.position.set(px, c.plazaY + 0.018, pz);

    const cap = new THREE.Mesh(capSphereGeo, mats.stainlessRailMat);
    cap.position.set(px, c.plazaY + 1.06, pz);

    const cLow = new THREE.Mesh(collarRingGeo, mats.stainlessRailMat);
    cLow.position.set(px, c.plazaY + 0.58, pz);
    const cHigh = new THREE.Mesh(collarRingGeo, mats.stainlessRailMat);
    cHigh.position.set(px, c.plazaY + 1.02, pz);

    container.add(post, flange, cap, cLow, cHigh);
  };

  for (const sx of [-1, 1]) {
    for (let s = -2; s <= 2; s++) {
      addStainlessPost(sx * sr, (s / 2) * sr);
    }
    for (const ry of [0.58, 1.02]) {
      const bar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.036, sr * 2, 12),
        mats.stainlessRailMat,
      );
      bar.rotation.x = Math.PI * 0.5;
      bar.position.set(sx * sr, c.plazaY + ry, 0);
      bar.castShadow = true;
      container.add(bar);
    }
  }
  for (const sz of [-1, 1]) {
    for (let s = -1; s <= 1; s++) {
      addStainlessPost((s / 2) * sr, sz * sr);
    }
    for (const ry of [0.58, 1.02]) {
      const bar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.036, sr * 2, 12),
        mats.stainlessRailMat,
      );
      bar.rotation.z = Math.PI * 0.5;
      bar.position.set(0, c.plazaY + ry, sz * sr);
      bar.castShadow = true;
      container.add(bar);
    }
  }

  // 3. Central Sculpted Shiva Lingam Shrine with 16-Petal Lotus Seat, Gomukha Spout & 5-Hooded Naga
  const lingamShrine = new THREE.Group();
  lingamShrine.name = 'PumdikotShivakundaLingamShrine';

  const centerPed = new THREE.Mesh(
    new THREE.CylinderGeometry(1.38, 1.56, 0.94, 8),
    mats.blueMosaicMat,
  );
  centerPed.rotation.y = Math.PI / 8;
  centerPed.position.y = c.pondFloorY + 0.47;

  const waterTrim = new THREE.Mesh(
    new THREE.CylinderGeometry(1.36, 1.44, 0.14, 8),
    mats.dressedGraniteMat,
  );
  waterTrim.rotation.y = Math.PI / 8;
  waterTrim.position.y = c.pondWaterY + 0.07;

  const basaltPad = new THREE.Mesh(
    new THREE.CylinderGeometry(1.22, 1.28, 0.12, 16),
    mats.blackBasaltMat,
  );
  basaltPad.position.y = c.pondWaterY + 0.19;
  lingamShrine.add(centerPed, waterTrim, basaltPad);

  // 16-petal carved black-basalt Vishva-Padma lotus seat around Yoni base
  const lotusPetalGeo = createSculptedLotusPetalGeo(0.22, 0.30, 0.035, 0.008);
  for (let p = 0; p < 16; p++) {
    const a = (p / 16) * Math.PI * 2;
    const pet = new THREE.Mesh(lotusPetalGeo, mats.blackBasaltMat);
    pet.rotation.order = 'YXZ';
    pet.rotation.y = Math.PI * 0.5 - a;
    pet.rotation.x = 0.62;
    pet.position.set(Math.cos(a) * 1.12, c.pondWaterY + 0.18, Math.sin(a) * 1.12);
    lingamShrine.add(pet);
  }

  // Lathe-turned sculpted Yoni Peetha (Jalhari)
  const yoniProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(1.06, 0.0),
    new THREE.Vector2(0.92, 0.08),
    new THREE.Vector2(0.84, 0.17),
    new THREE.Vector2(0.96, 0.26),
    new THREE.Vector2(1.16, 0.36),
    new THREE.Vector2(1.18, 0.42),
    new THREE.Vector2(1.02, 0.44),
    new THREE.Vector2(0.92, 0.38),
    new THREE.Vector2(0.46, 0.36),
    new THREE.Vector2(0.004, 0.36),
  ];
  const yoniGeo = new THREE.LatheGeometry(yoniProfile, 28);
  weldLatheSeamNormals(yoniGeo, 28);
  const yoniMesh = new THREE.Mesh(yoniGeo, mats.blackBasaltMat);
  yoniMesh.position.y = c.pondWaterY + 0.25;
  yoniMesh.castShadow = true;
  yoniMesh.receiveShadow = true;
  lingamShrine.add(yoniMesh);

  // Contoured U-channel Gomukha Water Spout extending +Z
  const spoutShape = new THREE.Shape();
  spoutShape.moveTo(-0.26, 0.0);
  spoutShape.lineTo(0.26, 0.0);
  spoutShape.lineTo(0.22, 0.20);
  spoutShape.lineTo(0.14, 0.20);
  spoutShape.lineTo(0.12, 0.08);
  spoutShape.lineTo(-0.12, 0.08);
  spoutShape.lineTo(-0.14, 0.20);
  spoutShape.lineTo(-0.22, 0.20);
  spoutShape.closePath();

  const spoutGeo = new THREE.ExtrudeGeometry(spoutShape, {
    depth: 0.72,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  const spoutMesh = new THREE.Mesh(spoutGeo, mats.blackBasaltMat);
  spoutMesh.position.set(0, c.pondWaterY + 0.50, 0.88);
  spoutMesh.castShadow = true;
  const spoutTrim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.022, 0.68), mats.silverMoonMat);
  spoutTrim.position.set(0, c.pondWaterY + 0.59, 1.24);
  lingamShrine.add(spoutMesh, spoutTrim);

  // Sculpted Dome-Crowned Black Basalt Shiva Lingam with Silver Tripundra & Crimson Tilak
  const lingamProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.47, 0.0),
    new THREE.Vector2(0.44, 0.06),
    new THREE.Vector2(0.43, 0.58),
    new THREE.Vector2(0.40, 0.74),
    new THREE.Vector2(0.32, 0.88),
    new THREE.Vector2(0.19, 0.98),
    new THREE.Vector2(0.004, 1.03),
  ];
  const lingamGeo = new THREE.LatheGeometry(lingamProfile, 26);
  weldLatheSeamNormals(lingamGeo, 26);
  const centralLingam = new THREE.Mesh(lingamGeo, mats.blackBasaltMat);
  centralLingam.position.y = c.pondWaterY + 0.61;
  centralLingam.castShadow = true;
  lingamShrine.add(centralLingam);

  for (let t = 0; t < 3; t++) {
    const stripe = new THREE.Mesh(
      new THREE.TorusGeometry(0.436, 0.014, 7, 16, Math.PI * 0.44),
      mats.silverMoonMat,
    );
    stripe.rotation.x = Math.PI * 0.5;
    stripe.rotation.z = Math.PI * 0.5 - Math.PI * 0.22;
    stripe.position.set(0, c.pondWaterY + 1.18 + t * 0.055, 0);
    lingamShrine.add(stripe);
  }
  const bindu = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), mats.crimsonGateMat);
  bindu.scale.set(1.0, 1.35, 0.45);
  bindu.position.set(0, c.pondWaterY + 1.235, 0.438);
  lingamShrine.add(bindu);

  // 5-Hooded Golden Vasuki Naga Canopy rising from -Z over Lingam crown
  const nagaNeckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, c.pondWaterY + 0.62, -0.58),
    new THREE.Vector3(0, c.pondWaterY + 1.08, -0.68),
    new THREE.Vector3(0, c.pondWaterY + 1.54, -0.46),
    new THREE.Vector3(0, c.pondWaterY + 1.80, -0.10),
  ]);
  const nagaNeck = new THREE.Mesh(
    createTaperedWoodyBranchGeo(nagaNeckCurve.getPoints(8), 0.115, 0.068, 16, 12),
    mats.goldMat,
  );
  nagaNeck.castShadow = true;
  lingamShrine.add(nagaNeck);

  const hoodShape = new THREE.Shape();
  hoodShape.moveTo(0, 0);
  hoodShape.bezierCurveTo(0.14, 0.04, 0.16, 0.24, 0.08, 0.36);
  hoodShape.bezierCurveTo(0.03, 0.43, -0.03, 0.43, -0.08, 0.36);
  hoodShape.bezierCurveTo(-0.16, 0.24, -0.14, 0.04, 0, 0);
  const hoodGeo = new THREE.ExtrudeGeometry(hoodShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 8,
  });
  for (let h = -2; h <= 2; h++) {
    const hoodGroup = new THREE.Group();
    const fanAng = h * 0.28;
    hoodGroup.position.set(Math.sin(fanAng) * 0.14, c.pondWaterY + 1.72 - Math.abs(h) * 0.025, -0.08 + Math.cos(fanAng) * 0.04);
    hoodGroup.rotation.order = 'YXZ';
    hoodGroup.rotation.y = -fanAng * 0.8;
    hoodGroup.rotation.x = 0.56;
    const hoodMesh = new THREE.Mesh(hoodGeo, mats.goldMat);
    const crestJewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.026, 0), mats.crimsonGateMat);
    crestJewel.position.set(0, 0.24, 0.048);
    hoodGroup.add(hoodMesh, crestJewel);
    lingamShrine.add(hoodGroup);
  }

  // Marigold & Bel-Leaf Garland encircling Lingam shoulder
  const garlandFloraGeo = getFloralBlossomGeos().marigoldHeadGeo;
  const gBlossomCount = 16;
  for (let b = 0; b < gBlossomCount; b++) {
    const a = (b / gBlossomCount) * Math.PI * 2;
    const fl = new THREE.Mesh(garlandFloraGeo, b % 2 === 0 ? mats.marigoldMat : mats.crimsonGateMat);
    fl.position.set(Math.cos(a) * 0.46, c.pondWaterY + 0.66 + Math.sin(a * 2) * 0.03, Math.sin(a) * 0.46);
    fl.scale.setScalar(1.3);
    lingamShrine.add(fl);
  }

  container.add(lingamShrine);
  return container;
}

