import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRealisticDiyoFireRig, weldLatheSeamNormals } from './janakiMandirCraft';
import { getFloralBlossomGeos } from './pashupatinathBagmatiBridgeCraft';
import { getPlanterBotanyMaterials } from './pashupatinathPlanterBotany';
import { createUvScaledBox } from './pashupatinathFenceCraft';
import { getCachedMaterial, getCachedTexture, mergeStaticMeshesByMaterial } from './meshOptimization';
import {
  PumdikotPbrMaterials,
  getPumdikotCobraRealisticMaterials,
} from './pumdikotTextures';
import { applyUnderwaterBedCaustics } from './waterShader';
import {
  createCobraCephalicPlatesGeometry,
  createCobraEyeCorneaGeometry,
  createCobraMouthPalateGeometry,
  createCobraUpperLabialScalesGeometry,
  createContinuousCobraNeckAndHood,
  createCurvedCobraFangGeometry,
  createForkedCobraTongueGeometry,
  createRealisticCobraDiademGeometry,
  createRealisticCobraHeadGeometry,
  createRealisticCobraJawGeometry,
  createRealisticSerpentBodyGeometry,
  createSculptedSerpentBifurcationHubGeometry,
} from './pashupatinathGarbhagrihaRealism';
export { buildPumdikotDetailedGaneshPagoda } from './pumdikotGaneshPagodaCraft';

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
  pedestalMats: PumdikotPbrMaterials = mats,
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
    const subSlab = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.08, 1.12), pedestalMats.dressedGraniteMat);
    subSlab.position.y = 0.04;
    subSlab.castShadow = true;
    subSlab.receiveShadow = true;

    const basaltPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.08, 0.98), pedestalMats.blackBasaltMat);
    basaltPlinth.position.y = 0.12;
    basaltPlinth.castShadow = true;
    basaltPlinth.receiveShadow = true;

    const ogeeBase = new THREE.Mesh(ogeeBaseGeo, pedestalMats.greyPagodaStoneMat);
    ogeeBase.rotation.y = Math.PI * 0.25;
    ogeeBase.scale.set(1.32, 1.0, 1.32);
    ogeeBase.position.y = 0.16;

    const waistCore = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.30, 0.70), pedestalMats.blackBasaltMat);
    waistCore.position.y = 0.395;
    waistCore.castShadow = true;
    waistCore.receiveShadow = true;

    const cornice = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.08, 0.94), pedestalMats.greyPagodaStoneMat);
    cornice.position.y = 0.585;
    cornice.castShadow = true;
    cornice.receiveShadow = true;

    const topCap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.05, 0.76), pedestalMats.blackBasaltMat);
    topCap.position.y = 0.65;
    pillar.add(subSlab, basaltPlinth, ogeeBase, waistCore, cornice, topCap);

    // 4 Lathe-turned corner stone balusters + 4 corner brass mini-Kalashes
    for (const sx of [-1, 1] as const) {
      for (const sz of [-1, 1] as const) {
        const bal = new THREE.Mesh(cornerBalusterGeo, pedestalMats.greyPagodaStoneMat);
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
      const innerSlab = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.17, 0.030), pedestalMats.greyPagodaStoneMat);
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
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.15, 0.016), mats.nicheBackstoneMat);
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

    mergeStaticMeshesByMaterial(pillar, { preserveCustomShaderMaterials: true });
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

export function buildFineCopperNormalTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 128;
  let canvas: HTMLCanvasElement;
  if (typeof document === 'undefined') {
    const noop = () => {};
    const fakeData = { data: new Uint8ClampedArray(w * h * 4) };
    const fakeCtx = {
      fillStyle: '',
      fillRect: noop,
      getImageData: () => fakeData,
      createImageData: () => fakeData,
      putImageData: noop,
    } as unknown as CanvasRenderingContext2D;
    canvas = { width: w, height: h, getContext: () => fakeCtx } as unknown as HTMLCanvasElement;
  } else {
    canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const hgt = document.createElement('canvas');
    hgt.width = w;
    hgt.height = h;
    const hCtx = hgt.getContext('2d', { willReadFrequently: true })!;
    hCtx.fillStyle = '#808080';
    hCtx.fillRect(0, 0, w, h);
    // Fine lathe chasing + micro-planished copper polish (no large golf-ball dimples)
    for (let y = 0; y < h; y += 2) {
      const s = 124 + Math.round(Math.sin(y * 0.85) * 5);
      hCtx.fillStyle = `rgb(${s},${s},${s})`;
      hCtx.fillRect(0, y, w, 1);
    }
    for (let i = 0; i < 220; i++) {
      const px = ((Math.sin(i * 91.7) * 43758.5) % 1 + 1) % 1 * w;
      const py = ((Math.sin(i * 47.3) * 19341.2) % 1 + 1) % 1 * h;
      const shade = 120 + (i % 16);
      hCtx.fillStyle = `rgba(${shade},${shade},${shade},0.35)`;
      hCtx.fillRect(px, py, 2.5, 2.0);
    }
    const src = hCtx.getImageData(0, 0, w, h).data;
    const dst = ctx.createImageData(w, h);
    const sample = (px: number, py: number) => src[(((py % h) + h) % h * w + (((px % w) + w) % w)) * 4] / 255;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = (sample(x + 1, y) - sample(x - 1, y)) * 0.35;
        const dy = (sample(x, y + 1) - sample(x, y - 1)) * 0.35;
        const inv = 1 / Math.hypot(-dx, -dy, 1.0);
        const idx = (y * w + x) * 4;
        dst.data[idx] = Math.round((-dx * inv * 0.5 + 0.5) * 255);
        dst.data[idx + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255);
        dst.data[idx + 2] = Math.round((inv * 0.5 + 0.5) * 255);
        dst.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(dst, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildCoconutCoirTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const map = getCachedTexture('pumdikot-coconut-coir-map-v1', () => {
    const w = 256;
    const h = 256;
    let canvas: HTMLCanvasElement;
    if (typeof document === 'undefined') {
      const noop = () => {};
      const fakeCtx = { fillStyle: '', strokeStyle: '', lineWidth: 1, fillRect: noop, beginPath: noop, moveTo: noop, lineTo: noop, stroke: noop } as unknown as CanvasRenderingContext2D;
      canvas = { width: w, height: h, getContext: () => fakeCtx } as unknown as HTMLCanvasElement;
    } else {
      canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#5c361c';
      ctx.fillRect(0, 0, w, h);
      // Directional dark & golden-tan coir husk fibers running pole-to-pole
      for (let i = 0; i < 680; i++) {
        const x = (((Math.sin(i * 127.1) * 43758.5) % 1 + 1) % 1) * w;
        const y = (((Math.sin(i * 311.7) * 19341.2) % 1 + 1) % 1) * h;
        const len = 14 + (i % 24);
        const lean = (((Math.sin(i * 74.7) * 9187.3) % 1 + 1) % 1 - 0.5) * 7;
        const tone = i % 5 === 0 ? '#84522b' : i % 3 === 0 ? '#3f220f' : '#6c4021';
        ctx.strokeStyle = tone;
        ctx.lineWidth = i % 4 === 0 ? 1.8 : 1.0;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + lean, y + len);
        ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  });

  const bumpMap = getCachedTexture('pumdikot-coconut-coir-bump-v1', () => {
    const w = 256;
    const h = 256;
    let canvas: HTMLCanvasElement;
    if (typeof document === 'undefined') {
      const noop = () => {};
      const fakeCtx = { fillStyle: '', strokeStyle: '', lineWidth: 1, fillRect: noop, beginPath: noop, moveTo: noop, lineTo: noop, stroke: noop } as unknown as CanvasRenderingContext2D;
      canvas = { width: w, height: h, getContext: () => fakeCtx } as unknown as HTMLCanvasElement;
    } else {
      canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 680; i++) {
        const x = (((Math.sin(i * 127.1) * 43758.5) % 1 + 1) % 1) * w;
        const y = (((Math.sin(i * 311.7) * 19341.2) % 1 + 1) % 1) * h;
        const len = 14 + (i % 24);
        const lean = (((Math.sin(i * 74.7) * 9187.3) % 1 + 1) % 1 - 0.5) * 7;
        ctx.strokeStyle = i % 2 === 0 ? '#cfcfcf' : '#3a3a3a';
        ctx.lineWidth = i % 4 === 0 ? 1.8 : 1.0;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + lean, y + len);
        ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.needsUpdate = true;
    return tex;
  });

  return { map, bumpMap };
}

export function createVeinedMangoLeafGeo(width: number, length: number): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, length, 4, 8);
  geo.translate(0, length * 0.5, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const v = Math.max(0, Math.min(1, y / length));
    const widthScale = Math.sin(Math.pow(v, 0.72) * Math.PI);
    const scaledX = x * (0.20 + 0.92 * widthScale);
    const midribV = Math.abs(scaledX / (width * 0.5)) * 0.009;
    const archZ = Math.pow(v, 1.4) * length * 0.36;
    const tipDrop = -Math.pow(v, 2.2) * (length * 0.20);
    pos.setXYZ(i, scaledX, y + tipDrop, archZ + midribV);
  }
  geo.computeVertexNormals();
  return prepGeo(geo);
}

/**
 * Builds authentic 36-segment spline-smooth hammered-copper Gagri & Purna-Kalash ceremonial vessels
 * seated on lotus-petalled brass Chakri rings, embossed with shoulder lotus collars, wrapped
 * Mauli thread & tassels, 2-tier veined mango leaves, detailed fibrous coconut, & marigold crown.
 */
export function buildPumdikotDetailedKalashClusters(
  spots: ReadonlyArray<[number, number]>,
  plazaY: number,
  mats: PumdikotPbrMaterials,
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'PumdikotDetailedCopperKalashes';

  const fineCopperNorm = getCachedTexture('pumdikotKalash:fineCopperNorm', buildFineCopperNormalTexture);
  const fineCopperMat = getCachedMaterial(mats, 'pumdikotKalash:copper', () =>
    new THREE.MeshStandardMaterial({
      color: 0xc96a42,
      normalMap: fineCopperNorm,
      normalScale: new THREE.Vector2(0.35, 0.35),
      metalness: 0.86,
      roughness: 0.24,
    }),
  );
  const darkCopperMat = getCachedMaterial(mats, 'pumdikotKalash:darkCopper', () =>
    new THREE.MeshStandardMaterial({
      color: 0x8f4225,
      normalMap: fineCopperNorm,
      normalScale: new THREE.Vector2(0.40, 0.40),
      metalness: 0.82,
      roughness: 0.32,
    }),
  );
  const fineBrassMat = getCachedMaterial(mats, 'pumdikotKalash:brass', () =>
    new THREE.MeshStandardMaterial({
      color: 0xd4a23a,
      normalMap: fineCopperNorm,
      normalScale: new THREE.Vector2(0.28, 0.28),
      metalness: 0.88,
      roughness: 0.22,
    }),
  );
  const mauliRedMat = getCachedMaterial(mats, 'pumdikotKalash:mauliRed', () =>
    new THREE.MeshStandardMaterial({ color: 0x9b1b1b, roughness: 0.72, metalness: 0.04 }),
  );
  const coirTex = buildCoconutCoirTextures();
  const coconutHuskMat = getCachedMaterial(mats, 'pumdikotKalash:coconut-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: coirTex.map,
      bumpMap: coirTex.bumpMap,
      bumpScale: 0.025,
      roughness: 0.88,
      metalness: 0.02,
    }),
  );
  const chandanMat = getCachedMaterial(mats, 'pumdikotKalash:chandan', () =>
    new THREE.MeshStandardMaterial({ color: 0xf7f0e2, roughness: 0.62, metalness: 0.02 }),
  );
  const darkEyeMat = getCachedMaterial(mats, 'pumdikotKalash:darkEye', () =>
    new THREE.MeshStandardMaterial({ color: 0x261409, roughness: 0.90, metalness: 0.02 }),
  );
  const doubleLeafMat = getCachedMaterial(mats, 'pumdikotKalash:mangoLeaf', () =>
    new THREE.MeshStandardMaterial({
      color: 0x2f6828,
      roughness: 0.46,
      metalness: 0.04,
      side: THREE.DoubleSide,
    }),
  );

  // Smooth 36-seg Spline-interpolated Gagri profile (zero sharp corners or vertical facets!)
  const gagriSpline = new THREE.SplineCurve([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.155, 0.0),
    new THREE.Vector2(0.172, 0.016),
    new THREE.Vector2(0.168, 0.032),
    new THREE.Vector2(0.232, 0.095),
    new THREE.Vector2(0.288, 0.195),
    new THREE.Vector2(0.295, 0.260),
    new THREE.Vector2(0.258, 0.345),
    new THREE.Vector2(0.172, 0.415),
    new THREE.Vector2(0.128, 0.455),
    new THREE.Vector2(0.138, 0.495),
    new THREE.Vector2(0.188, 0.532),
    new THREE.Vector2(0.178, 0.544),
    new THREE.Vector2(0.152, 0.525),
    new THREE.Vector2(0.118, 0.470),
    new THREE.Vector2(0.002, 0.425),
  ]);
  const gagriPts = gagriSpline.getPoints(44).map((p) => new THREE.Vector2(Math.max(0.001, p.x), p.y));
  const gagriGeo = new THREE.LatheGeometry(gagriPts, 36);
  weldLatheSeamNormals(gagriGeo, 36);

  const ringBaseGeo = new THREE.TorusGeometry(0.182, 0.028, 10, 28);
  ringBaseGeo.rotateX(Math.PI * 0.5);
  const ringBeadGeo = new THREE.TorusGeometry(0.182, 0.010, 6, 28);
  ringBeadGeo.rotateX(Math.PI * 0.5);
  const chakriPetalGeo = createSculptedLotusPetalGeo(0.056, 0.095, 0.012, 0.004);
  const bellyBandGeo = new THREE.TorusGeometry(0.295, 0.010, 8, 32);
  bellyBandGeo.rotateX(Math.PI * 0.5);
  const shoulderCollarGeo = new THREE.TorusGeometry(0.222, 0.008, 7, 28);
  shoulderCollarGeo.rotateX(Math.PI * 0.5);
  const neckLipRimGeo = new THREE.TorusGeometry(0.185, 0.009, 7, 28);
  neckLipRimGeo.rotateX(Math.PI * 0.5);

  const mangoLeafOuterGeo = createVeinedMangoLeafGeo(0.072, 0.21);
  const mangoLeafInnerGeo = createVeinedMangoLeafGeo(0.062, 0.175);
  const coconutGeo = new THREE.SphereGeometry(0.088, 28, 20);
  const marigoldGeo = getFloralBlossomGeos().marigoldHeadGeo;

  spots.forEach(([kx, kz], idx) => {
    const cluster = new THREE.Group();
    cluster.name = `PumdikotKalashCluster_${idx + 1}`;
    cluster.position.set(kx, plazaY, kz);

    // 1. Braided Lotus-Petalled Brass Chakri Stand
    const cushionRing = new THREE.Mesh(ringBaseGeo, darkCopperMat);
    cushionRing.position.y = 0.028;
    const cushionBead = new THREE.Mesh(ringBeadGeo, fineBrassMat);
    cushionBead.position.y = 0.048;
    cluster.add(cushionRing, cushionBead);

    for (let cp = 0; cp < 12; cp++) {
      const a = (cp / 12) * Math.PI * 2;
      const pet = new THREE.Mesh(chakriPetalGeo, cp % 2 === 0 ? fineBrassMat : darkCopperMat);
      pet.position.set(Math.sin(a) * 0.195, 0.024, Math.cos(a) * 0.195);
      pet.rotation.order = 'YXZ';
      pet.rotation.y = a;
      pet.rotation.x = 0.72;
      cluster.add(pet);
    }

    // 2. Large Hammered Copper Gagri Base + Embossed Brass Belly & Shoulder Bands + Lotus Collar
    const lowerGagri = new THREE.Mesh(gagriGeo, fineCopperMat);
    lowerGagri.position.y = 0.032;
    lowerGagri.castShadow = true;
    lowerGagri.receiveShadow = true;

    const lowerBellyBand = new THREE.Mesh(bellyBandGeo, fineBrassMat);
    lowerBellyBand.position.y = 0.268;
    const lowerBellyUpper = new THREE.Mesh(bellyBandGeo, darkCopperMat);
    lowerBellyUpper.scale.setScalar(0.99);
    lowerBellyUpper.position.y = 0.292;
    const lowerShoulder = new THREE.Mesh(shoulderCollarGeo, fineBrassMat);
    lowerShoulder.position.y = 0.405;
    const lowerLip = new THREE.Mesh(neckLipRimGeo, fineBrassMat);
    lowerLip.position.y = 0.562;
    cluster.add(lowerGagri, lowerBellyBand, lowerBellyUpper, lowerShoulder, lowerLip);

    for (let lp = 0; lp < 14; lp++) {
      const a = (lp / 14) * Math.PI * 2;
      const pet = new THREE.Mesh(chakriPetalGeo, lp % 2 === 0 ? fineBrassMat : darkCopperMat);
      pet.scale.setScalar(0.85);
      pet.position.set(Math.sin(a) * 0.245, 0.378, Math.cos(a) * 0.245);
      pet.rotation.order = 'YXZ';
      pet.rotation.y = a;
      pet.rotation.x = -0.38;
      cluster.add(pet);
    }

    // 3. Upper Seated Copper Purna-Kalash + Wrapped Mauli Sacred Thread & Knotted Tassels
    const upperKalash = new THREE.Mesh(gagriGeo, fineCopperMat);
    upperKalash.scale.setScalar(0.72);
    upperKalash.position.y = 0.535;
    upperKalash.castShadow = true;

    const upperBand = new THREE.Mesh(bellyBandGeo, fineBrassMat);
    upperBand.scale.setScalar(0.72);
    upperBand.position.y = 0.708;
    const upperLip = new THREE.Mesh(neckLipRimGeo, fineBrassMat);
    upperLip.scale.setScalar(0.72);
    upperLip.position.y = 0.916;
    cluster.add(upperKalash, upperBand, upperLip);

    // 3-turn Crimson & Gold Mauli Thread around upper neck + dangling knotted tassels
    for (let t = 0; t < 3; t++) {
      const mauliTurn = new THREE.Mesh(
        new THREE.TorusGeometry(0.098 + t * 0.002, 0.0085, 6, 22),
        t === 1 ? fineBrassMat : mauliRedMat,
      );
      mauliTurn.rotation.x = Math.PI * 0.5;
      mauliTurn.position.y = 0.858 + t * 0.015;
      cluster.add(mauliTurn);
    }
    for (const angOff of [-0.16, 0.16]) {
      const tasselCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.sin(angOff) * 0.10, 0.865, Math.cos(angOff) * 0.10),
        new THREE.Vector3(Math.sin(angOff * 1.4) * 0.16, 0.805, Math.cos(angOff * 1.4) * 0.16),
        new THREE.Vector3(Math.sin(angOff * 1.6) * 0.19, 0.740, Math.cos(angOff * 1.6) * 0.19),
      ]);
      const tassel = new THREE.Mesh(
        new THREE.TubeGeometry(tasselCurve, 8, 0.007, 5, false),
        mauliRedMat,
      );
      const tasselTip = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 5), fineBrassMat);
      tasselTip.position.set(Math.sin(angOff * 1.6) * 0.19, 0.735, Math.cos(angOff * 1.6) * 0.19);
      cluster.add(tassel, tasselTip);
    }

    // 4. Two Overlapping Tiers of Veined Mango Leaves (Aam-Pallava)
    const leafBaseY = 0.895;
    for (let l = 0; l < 7; l++) {
      const a = (l / 7) * Math.PI * 2 + idx * 0.45;
      const leaf = new THREE.Mesh(mangoLeafOuterGeo, doubleLeafMat);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = Math.PI * 0.5 - a;
      leaf.rotation.x = 0.94;
      leaf.position.set(Math.cos(a) * 0.056, leafBaseY, Math.sin(a) * 0.056);
      leaf.userData.nonCollidable = true;
      cluster.add(leaf);
    }
    for (let l = 0; l < 5; l++) {
      const a = ((l + 0.5) / 5) * Math.PI * 2 + idx * 0.45;
      const leaf = new THREE.Mesh(mangoLeafInnerGeo, doubleLeafMat);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = Math.PI * 0.5 - a;
      leaf.rotation.x = 0.56;
      leaf.position.set(Math.cos(a) * 0.044, leafBaseY + 0.015, Math.sin(a) * 0.044);
      leaf.userData.nonCollidable = true;
      cluster.add(leaf);
    }

    // 5. Textured Fibrous Coconut (Shrifala) with 3 Dark Eyes, Chandan Tripundra & Proud Kumkum Tilak
    const coconut = new THREE.Mesh(coconutGeo, coconutHuskMat);
    coconut.scale.set(1.0, 1.24, 1.0);
    coconut.position.y = 0.965;
    coconut.userData.nonCollidable = true;
    cluster.add(coconut);

    for (let e = 0; e < 3; e++) {
      const ea = (e / 3) * Math.PI * 2 + 0.4;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), darkEyeMat);
      eye.position.set(Math.cos(ea) * 0.046, 1.046, Math.sin(ea) * 0.046);
      cluster.add(eye);
    }
    for (const ty of [-0.011, 0.0, 0.011]) {
      const tripundraLine = new THREE.Mesh(
        new THREE.TorusGeometry(0.0885, 0.0024, 6, 14, Math.PI * 0.24),
        chandanMat,
      );
      tripundraLine.rotation.x = Math.PI * 0.5;
      tripundraLine.rotation.z = -Math.PI * 0.12 + Math.PI * 0.5;
      tripundraLine.position.set(0, 0.985 + ty, 0);
      cluster.add(tripundraLine);
    }
    const tilak = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), mauliRedMat);
    tilak.scale.set(0.85, 1.25, 0.42);
    tilak.position.set(0, 0.985, 0.092);
    cluster.add(tilak);

    // 6. Layered Marigold & Jasmine Blossom Crown
    const topBloom = new THREE.Mesh(marigoldGeo, mats.marigoldMat);
    topBloom.position.y = 1.078;
    topBloom.scale.setScalar(1.38);
    topBloom.userData.nonCollidable = true;
    cluster.add(topBloom);

    for (let j = 0; j < 4; j++) {
      const ja = (j / 4) * Math.PI * 2 + 0.35;
      const bud = new THREE.Mesh(marigoldGeo, mauliRedMat);
      bud.scale.setScalar(0.75);
      bud.position.set(Math.cos(ja) * 0.056, 1.056, Math.sin(ja) * 0.056);
      cluster.add(bud);
    }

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

  const submergedMosaicMat = mats.blueMosaicMat.clone();
  applyUnderwaterBedCaustics(submergedMosaicMat, {
    waterY: c.pondWaterY,
    causticScale: 1.15,
    strength: 1.0,
  });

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
      submergedMosaicMat,
    );
    tileWallEW.position.set(sx * (c.pondWaterHalf + 0.08), c.plazaY - 0.56, 0);
    tileWallEW.receiveShadow = true;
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
      submergedMosaicMat,
    );
    tileWallNS.position.set(0, c.plazaY - 0.56, sz * (c.pondWaterHalf + 0.08));
    tileWallNS.receiveShadow = true;
    container.add(curbNS, copingNS, tileWallNS);
  }

  // Stepped turquoise ceramic tile shelf & pond floor
  const stepShelf = new THREE.Mesh(
    createUvScaledBox(c.pondWaterHalf * 2, 0.35, c.pondWaterHalf * 2, 1.5, 0.5),
    submergedMosaicMat,
  );
  stepShelf.position.y = c.pondFloorY - 0.18;
  stepShelf.receiveShadow = true;
  const innerStep = new THREE.Mesh(
    createUvScaledBox(c.pondWaterHalf * 1.85, 0.28, c.pondWaterHalf * 1.85, 1.5, 0.5),
    submergedMosaicMat,
  );
  innerStep.position.y = c.pondFloorY + 0.02;
  innerStep.receiveShadow = true;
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
    submergedMosaicMat,
  );
  centerPed.rotation.y = Math.PI / 8;
  centerPed.position.y = c.pondFloorY + 0.47;
  centerPed.receiveShadow = true;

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
  const spoutTrim = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.020, 0.46), mats.silverMoonMat);
  spoutTrim.position.set(0, c.pondWaterY + 0.614, 1.36);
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

  // Ultra-Detailed 5-Headed Golden Vasuki Naga Canopy rising from -Z over Lingam crown
  const cobraMats = getPumdikotCobraRealisticMaterials(mats);
  const nagaTrunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, c.pondWaterY + 0.62, -0.58),
    new THREE.Vector3(0, c.pondWaterY + 1.06, -0.68),
    new THREE.Vector3(0, c.pondWaterY + 1.46, -0.54),
    new THREE.Vector3(0, c.pondWaterY + 1.70, -0.36),
  ]);
  const nagaNeck = new THREE.Mesh(
    createRealisticSerpentBodyGeometry(nagaTrunkCurve, 26, 14, (t) =>
      THREE.MathUtils.lerp(0.088, 0.062, t),
    ),
    cobraMats.scaleMat,
  );
  nagaNeck.castShadow = true;
  lingamShrine.add(nagaNeck);

  const hubOrigin = new THREE.Vector3(0, c.pondWaterY + 1.70, -0.36);
  const hubCollar = new THREE.Mesh(
    createSculptedSerpentBifurcationHubGeometry(0.062, 0.096, 0.110),
    cobraMats.headPlateMat,
  );
  hubCollar.position.copy(hubOrigin);
  lingamShrine.add(hubCollar);

  const nagaHeadGeo = createRealisticCobraHeadGeometry();
  const nagaPlatesGeo = createCobraCephalicPlatesGeometry();
  const nagaLabialGeo = createCobraUpperLabialScalesGeometry();
  const nagaJawGeo = createRealisticCobraJawGeometry();
  const nagaPalateGeo = createCobraMouthPalateGeometry();
  const nagaEyeGeo = createCobraEyeCorneaGeometry(0.0145);
  const nagaFangGeo = createCurvedCobraFangGeometry();
  const nagaTongueGeo = createForkedCobraTongueGeometry();
  const nagaDiademGeo = createRealisticCobraDiademGeometry();

  for (let h = -2; h <= 2; h++) {
    const absH = Math.abs(h);
    const fanAng = h * 0.34;
    const scaleH = 0.88 - absH * 0.08;
    const hoodX = Math.sin(fanAng) * 0.56;
    const hoodY = c.pondWaterY + 1.76 + Math.cos(fanAng) * 0.14 - absH * 0.03;
    const hoodZ = -0.30 + (2 - absH) * 0.04;

    const hoodBasePos = new THREE.Vector3(hoodX, hoodY, hoodZ);
    const continuous = createContinuousCobraNeckAndHood({
      hubOrigin,
      hoodBasePos,
      hoodYaw: h * 0.24,
      hoodPitch: 0.20,
      hoodRoll: -h * 0.08,
      headPitch: 0.24,
      scale: scaleH,
      baseNeckRadius: 0.042 * (0.85 + 0.15 * scaleH),
      waistNeckRadius: 0.035 * scaleH,
      sCurveArch: 1.0,
    });

    const dorsalMesh = new THREE.Mesh(continuous.dorsalGeo, cobraMats.scaleMat);
    dorsalMesh.castShadow = true;
    const bellyMesh = new THREE.Mesh(continuous.bellyGeo, cobraMats.bellyMat);
    const rimMesh = new THREE.Mesh(continuous.rimGeo, cobraMats.headPlateMat);
    const spectacleMesh = new THREE.Mesh(continuous.spectacleGeo, cobraMats.bellyMat);
    lingamShrine.add(dorsalMesh, bellyMesh, rimMesh, spectacleMesh);

    const headMount = new THREE.Group();
    headMount.position.copy(continuous.headAnchor.position);
    headMount.quaternion.copy(continuous.headAnchor.quaternion);
    headMount.scale.setScalar(continuous.headAnchor.scale);

    const skullMesh = new THREE.Mesh(nagaHeadGeo, cobraMats.scaleMat);
    skullMesh.castShadow = true;
    const platesMesh = new THREE.Mesh(nagaPlatesGeo, cobraMats.headPlateMat);
    const labialMesh = new THREE.Mesh(nagaLabialGeo, cobraMats.headPlateMat);
    const palateMesh = new THREE.Mesh(nagaPalateGeo, cobraMats.palateMat);
    palateMesh.position.set(0, -0.016, 0.034);
    const jawMesh = new THREE.Mesh(nagaJawGeo, cobraMats.bellyMat);
    jawMesh.position.set(0, -0.026, 0.012);
    jawMesh.rotation.x = 0.20;
    const tongueMesh = new THREE.Mesh(nagaTongueGeo, cobraMats.tongueMat);
    tongueMesh.position.set(0, -0.018, 0.096);
    tongueMesh.rotation.x = 0.10;
    const diademMesh = new THREE.Mesh(nagaDiademGeo, cobraMats.headPlateMat);
    diademMesh.position.set(0, 0.044, 0.004);
    diademMesh.rotation.x = -0.14;
    headMount.add(skullMesh, platesMesh, labialMesh, palateMesh, jawMesh, tongueMesh, diademMesh);

    for (const sx of [-1, 1]) {
      const eyeMesh = new THREE.Mesh(nagaEyeGeo, cobraMats.eyeMat);
      eyeMesh.position.set(sx * 0.045, 0.008, 0.056);
      eyeMesh.rotation.y = sx * 0.64;
      eyeMesh.rotation.x = -0.06;
      const fangMesh = new THREE.Mesh(nagaFangGeo, cobraMats.fangMat);
      fangMesh.position.set(sx * 0.022, -0.014, 0.094);
      fangMesh.rotation.x = -0.12;
      headMount.add(eyeMesh, fangMesh);
    }

    if (h === 0) {
      const gemBezel = new THREE.Mesh(
        new THREE.TorusGeometry(0.019, 0.0045, 8, 16),
        cobraMats.headPlateMat,
      );
      gemBezel.position.set(0, 0.066, 0.038);
      gemBezel.rotation.x = -0.16;
      const nagamani = new THREE.Mesh(new THREE.OctahedronGeometry(0.015, 1), mats.crimsonGateMat);
      nagamani.scale.set(0.95, 1.15, 0.68);
      nagamani.position.set(0, 0.066, 0.040);
      headMount.add(gemBezel, nagamani);
    }

    lingamShrine.add(headMount);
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

