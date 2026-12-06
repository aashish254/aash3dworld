import * as THREE from 'three';
import { weldLatheSeamNormals } from './janakiMandirCraft';
import {
  createCornerKinkiniBellGeo,
  createPillarKalashGajurGeo,
  createSquareConcavePagodaCapGeo,
  createUvScaledBox,
} from './pashupatinathFenceCraft';
import { createNewariFlameGeo, createSculptedLotusPetalGeo } from './pashupatinathWestGate';
import { createRectangularConcavePagodaRoofGeo } from './pumdikotGateCraft';
import { StupaPbrMaterials } from './stupaTextures';

interface BoudhaGateSharedCache {
  lionTorsoGeo: THREE.BufferGeometry;
  lionForelegLeftGeo: THREE.BufferGeometry;
  lionForelegRightGeo: THREE.BufferGeometry;
  lionSpiralCurlGeo: THREE.BufferGeometry;
  lionPawClawGeo: THREE.BufferGeometry;
  lionTailGeo: THREE.BufferGeometry;
  lionBellGeo: THREE.BufferGeometry;
  lionTongueGeo: THREE.BufferGeometry;
  deerBodyGeo: THREE.BufferGeometry;
  deerNeckGeo: THREE.BufferGeometry;
  petalGeo: THREE.BufferGeometry;
  flameGeo: THREE.BufferGeometry;
  gajurBaseGeo: THREE.BufferGeometry;
  kinkiniBellGeo: THREE.BufferGeometry;
  lotusDropGeo: THREE.BufferGeometry;
  lanternHoodGeo: THREE.BufferGeometry;
  lanternGlassGeo: THREE.BufferGeometry;
  lanternUrnGeo: THREE.BufferGeometry;
  lanternLinkGeo: THREE.BufferGeometry;
  chaityaDomeGeo: THREE.BufferGeometry;
  buddhaThroneBaseGeo: THREE.BufferGeometry;
  buddhaLotusCoreGeo: THREE.BufferGeometry;
  buddhaThronePetalGeo: THREE.BufferGeometry;
  buddhaLapGeo: THREE.BufferGeometry;
  buddhaThighRightGeo: THREE.BufferGeometry;
  buddhaThighLeftGeo: THREE.BufferGeometry;
  buddhaRobeDrapeGeo: THREE.BufferGeometry;
  buddhaTorsoGeo: THREE.BufferGeometry;
  buddhaAntaravasakaGeo: THREE.BufferGeometry;
  buddhaSanghatiTrimGeo: THREE.BufferGeometry;
  buddhaLeftMantleGeo: THREE.BufferGeometry;
  buddhaRightShoulderTrimGeo: THREE.BufferGeometry;
  buddhaAnkleTrimRightGeo: THREE.BufferGeometry;
  buddhaAnkleTrimLeftGeo: THREE.BufferGeometry;
  buddhaArmRightGeo: THREE.BufferGeometry;
  buddhaArmLeftGeo: THREE.BufferGeometry;
  buddhaPatraGeo: THREE.BufferGeometry;
  buddhaHeadGeo: THREE.BufferGeometry;
  buddhaHairCapGeo: THREE.BufferGeometry;
  buddhaEarGeo: THREE.BufferGeometry;
  buddhaCurlGeo: THREE.BufferGeometry;
  buddhaUshnishaGeo: THREE.BufferGeometry;
  buddhaCrestGeo: THREE.BufferGeometry;
  toranaScrollRightGeo: THREE.BufferGeometry;
  toranaScrollLeftGeo: THREE.BufferGeometry;
  winColonnetteGeo: THREE.BufferGeometry;
  winEarBracketGeo: THREE.BufferGeometry;
  winCrestScrollGeo: THREE.BufferGeometry;
  singingBowlGeo: THREE.BufferGeometry;
  strikerWoodHandleGeo: THREE.BufferGeometry;
  strikerSuedeWrapGeo: THREE.BufferGeometry;
  choemeLampGeo: THREE.BufferGeometry;
  ghantaBellGeo: THREE.BufferGeometry;
  wheelHandleGeo: THREE.BufferGeometry;
  wheelCounterweightGeo: THREE.BufferGeometry;
  wheelCrownGeo: THREE.BufferGeometry;
  pleatedBannerGeo: THREE.BufferGeometry;
  flameCardGeo: THREE.BufferGeometry;
  flameHaloQuadGeo: THREE.BufferGeometry;
  smokeRibbonGeo: THREE.BufferGeometry;
  incenseBoatGeo: THREE.BufferGeometry;
  dorjeProngGeo: THREE.BufferGeometry;
}

let cachedBoudhaGateGeos: BoudhaGateSharedCache | null = null;

function createVariableRadiusCurveLimbGeo(
  points: THREE.Vector3[],
  radii: number[],
  tubularSegments = 22,
  radialSegments = 12,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const sampleRadius = (t: number) => {
    const scaled = t * (radii.length - 1);
    const i0 = Math.floor(scaled);
    const i1 = Math.min(radii.length - 1, i0 + 1);
    const f = scaled - i0;
    return radii[i0] * (1 - f) + radii[i1] * f;
  };

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const c = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r = sampleRadius(t);

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      const vx = c.x + r * (cos * N.x + sin * B.x);
      const vy = c.y + r * (cos * N.y + sin * B.y);
      const vz = c.z + r * (cos * N.z + sin * B.z);
      positions.push(vx, vy, vz);
      uvs.push(j / radialSegments, t);
    }
  }

  const rowStride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * rowStride + j;
      const b = (i + 1) * rowStride + j;
      const d = i * rowStride + (j + 1);
      const e = (i + 1) * rowStride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, e, d);
    }
  }

  // End caps
  const startCenterIdx = positions.length / 3;
  const p0 = curve.getPointAt(0);
  positions.push(p0.x, p0.y, p0.z);
  uvs.push(0.5, 0);
  for (let j = 0; j < radialSegments; j++) {
    indices.push(startCenterIdx, j + 1, j);
  }

  const endCenterIdx = positions.length / 3;
  const p1 = curve.getPointAt(1);
  positions.push(p1.x, p1.y, p1.z);
  uvs.push(0.5, 1);
  const lastRow = tubularSegments * rowStride;
  for (let j = 0; j < radialSegments; j++) {
    indices.push(endCenterIdx, lastRow + j, lastRow + j + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function getBoudhaGateSharedCache(): BoudhaGateSharedCache {
  if (cachedBoudhaGateGeos) return cachedBoudhaGateGeos;

  const lionTorsoPts = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.285, 0.045),
    new THREE.Vector2(0.305, 0.17),
    new THREE.Vector2(0.225, 0.34),
    new THREE.Vector2(0.205, 0.45),
    new THREE.Vector2(0.275, 0.62),
    new THREE.Vector2(0.245, 0.74),
    new THREE.Vector2(0.175, 0.83),
    new THREE.Vector2(0.145, 0.90),
    new THREE.Vector2(0.005, 0.93),
  ];
  const lionTorsoGeo = weldLatheSeamNormals(new THREE.LatheGeometry(lionTorsoPts, 20), 20);

  // Anatomical muscular bowed feline forelimbs (shoulder -> bowed forearm -> tapered wrist -> paw)
  const makeLionForeleg = (sx: number) =>
    createVariableRadiusCurveLimbGeo(
      [
        new THREE.Vector3(sx * 0.14, 0.56, 0.08),
        new THREE.Vector3(sx * 0.21, 0.45, 0.17),
        new THREE.Vector3(sx * 0.225, 0.30, 0.215),
        new THREE.Vector3(sx * 0.205, 0.16, 0.245),
        new THREE.Vector3(sx * 0.190, 0.065, 0.275),
        new THREE.Vector3(sx * 0.192, 0.028, 0.305),
      ],
      [0.092, 0.086, 0.075, 0.062, 0.056, 0.068],
      22,
      12,
    );
  const lionForelegLeftGeo = makeLionForeleg(-1);
  const lionForelegRightGeo = makeLionForeleg(1);

  const lionSpiralCurlGeo = new THREE.TorusGeometry(0.036, 0.017, 8, 14);
  const lionPawClawGeo = new THREE.ConeGeometry(0.016, 0.048, 7);
  lionPawClawGeo.rotateX(Math.PI * 0.46);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.14, -0.22),
    new THREE.Vector3(0, 0.24, -0.44),
    new THREE.Vector3(0.05, 0.56, -0.48),
    new THREE.Vector3(0.0, 0.85, -0.34),
    new THREE.Vector3(0.0, 0.97, -0.26),
  ]);
  const lionTailGeo = new THREE.TubeGeometry(tailCurve, 18, 0.036, 8, false);

  const lionBellGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.004, 0.0),
        new THREE.Vector2(0.044, 0.008),
        new THREE.Vector2(0.034, 0.026),
        new THREE.Vector2(0.030, 0.052),
        new THREE.Vector2(0.018, 0.068),
        new THREE.Vector2(0.004, 0.074),
      ],
      14,
    ),
    14,
  );

  const lionTongueGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.0, -0.02),
      new THREE.Vector3(0, 0.008, 0.025),
      new THREE.Vector3(0, -0.012, 0.058),
    ]),
    10,
    0.022,
    8,
    false,
  );

  // Smooth sculpted reclining Dharma Deer body (closed organic curves, zero cylinder caps!)
  const deerBodyPts = [
    new THREE.Vector2(0.005, -0.24),
    new THREE.Vector2(0.095, -0.19),
    new THREE.Vector2(0.135, -0.06),
    new THREE.Vector2(0.125, 0.09),
    new THREE.Vector2(0.105, 0.21),
    new THREE.Vector2(0.005, 0.25),
  ];
  const deerBodyGeo = weldLatheSeamNormals(new THREE.LatheGeometry(deerBodyPts, 14), 14);
  const deerNeckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.04, 0.0),
    new THREE.Vector3(-0.04, 0.16, 0.0),
    new THREE.Vector3(-0.09, 0.28, 0.0),
  ]);
  const deerNeckGeo = new THREE.TubeGeometry(deerNeckCurve, 10, 0.052, 8, false);

  const petalGeo = createSculptedLotusPetalGeo(0.11, 0.068, 0.022);
  const flameGeo = createNewariFlameGeo(0.15, 0.058, 0.024);
  const gajurBaseGeo = createPillarKalashGajurGeo();
  const kinkiniBellGeo = createCornerKinkiniBellGeo();

  const lotusDropGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.003, 0.0),
        new THREE.Vector2(0.024, 0.025),
        new THREE.Vector2(0.044, 0.064),
        new THREE.Vector2(0.030, 0.095),
        new THREE.Vector2(0.046, 0.115),
        new THREE.Vector2(0.014, 0.13),
      ],
      12,
    ),
    12,
  );

  // High-resolution 36-segment concave pagoda lantern hood with scalloped lower drip lip
  const lanternHoodGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.032, 0.135),
        new THREE.Vector2(0.078, 0.102),
        new THREE.Vector2(0.148, 0.056),
        new THREE.Vector2(0.222, 0.018),
        new THREE.Vector2(0.254, 0.004),
        new THREE.Vector2(0.250, -0.014),
        new THREE.Vector2(0.226, -0.010),
        new THREE.Vector2(0.155, 0.022),
        new THREE.Vector2(0.035, 0.068),
      ],
      36,
    ),
    36,
  );
  // 6-sided hexagonal translucent Lokta rice-paper lantern shade aligned to corner cage struts
  const lanternGlassGeo = new THREE.CylinderGeometry(0.130, 0.102, 0.226, 6, 1, false);
  const lanternUrnGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.012, 0.0),
        new THREE.Vector2(0.048, 0.018),
        new THREE.Vector2(0.064, 0.054),
        new THREE.Vector2(0.030, 0.094),
        new THREE.Vector2(0.046, 0.118),
        new THREE.Vector2(0.012, 0.136),
      ],
      24,
    ),
    24,
  );
  const lanternLinkGeo = new THREE.TorusGeometry(0.016, 0.0042, 8, 16);
  lanternLinkGeo.scale(0.68, 1.30, 0.68);

  const chaityaDomeGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.36, 0.0),
        new THREE.Vector2(0.38, 0.14),
        new THREE.Vector2(0.36, 0.30),
        new THREE.Vector2(0.25, 0.44),
        new THREE.Vector2(0.0, 0.48),
      ],
      16,
    ),
    16,
  );

  // Museum-Grade Nepalese Shakyamuni (Gautam Buddha) Double-Lotus Throne & Anatomical Geometries
  const buddhaThroneBaseGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.01, 0.0),
        new THREE.Vector2(0.228, 0.0),
        new THREE.Vector2(0.232, 0.014),
        new THREE.Vector2(0.214, 0.026),
        new THREE.Vector2(0.208, 0.040),
        new THREE.Vector2(0.234, 0.054),
        new THREE.Vector2(0.01, 0.056),
      ],
      32,
    ),
    32,
  );

  const buddhaLotusCoreGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.01, 0.0),
        new THREE.Vector2(0.212, 0.0),
        new THREE.Vector2(0.220, 0.028),
        new THREE.Vector2(0.234, 0.068),
        new THREE.Vector2(0.238, 0.098),
        new THREE.Vector2(0.228, 0.112),
        new THREE.Vector2(0.01, 0.114),
      ],
      32,
    ),
    32,
  );

  // Plump chased Nepalese repousse lotus petal with convex belly, center boss & double-lipped rim
  const buddhaThronePetalGeo = (() => {
    const uSegs = 10;
    const vSegs = 10;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    for (let iv = 0; iv <= vSegs; iv++) {
      const v = iv / vSegs;
      const halfW = Math.sin(Math.pow(v, 0.65) * Math.PI * 0.92) * 0.044;
      const y = v * 0.092;
      const baseCurveZ = Math.sin(v * Math.PI) * 0.012 + (v > 0.72 ? -(v - 0.72) * 0.04 : 0);
      for (let iu = 0; iu <= uSegs; iu++) {
        const u = (iu / uSegs) * 2 - 1; // -1..1 across petal width
        const x = u * halfW;
        // Raised inner teardrop lobe + recessed furrow + rolled outer petal lip
        const absU = Math.abs(u);
        const belly = Math.cos(absU * Math.PI * 0.5) * 0.020 * Math.sin(v * Math.PI);
        const centerBoss = Math.exp(-absU * absU * 7.5) * 0.008 * Math.sin(v * Math.PI);
        const outerLip = absU > 0.76 ? 0.004 * Math.sin(v * Math.PI) : 0;
        const z = baseCurveZ + belly + centerBoss + outerLip;
        positions.push(x, y, z);
        uvs.push(iu / uSegs, v);
      }
    }
    const stride = uSegs + 1;
    for (let iv = 0; iv < vSegs; iv++) {
      for (let iu = 0; iu < uSegs; iu++) {
        const a = iv * stride + iu;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        indices.push(a, b, c, b, d, c);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  })();

  // Padmasana crossed hip/pelvis seat + sculpted crossed thighs
  const buddhaLapGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.01, 0.0),
        new THREE.Vector2(0.188, 0.006),
        new THREE.Vector2(0.182, 0.036),
        new THREE.Vector2(0.145, 0.068),
        new THREE.Vector2(0.105, 0.088),
        new THREE.Vector2(0.01, 0.092),
      ],
      24,
    ),
    24,
  );

  const makeThighGeo = (sx: number) =>
    createVariableRadiusCurveLimbGeo(
      [
        new THREE.Vector3(sx * 0.08, 0.042, 0.00),
        new THREE.Vector3(sx * 0.165, 0.044, 0.045),
        new THREE.Vector3(sx * 0.190, 0.040, 0.082),
        new THREE.Vector3(sx * 0.125, 0.036, 0.102),
        new THREE.Vector3(sx * 0.025, 0.038, 0.088),
      ],
      [0.056, 0.054, 0.048, 0.042, 0.036],
      18,
      12,
    );
  const buddhaThighRightGeo = makeThighGeo(-1);
  const buddhaThighLeftGeo = makeThighGeo(1);

  // Flowing pleated robe fan laid gracefully onto the lotus cushion between crossed knees
  const buddhaRobeDrapeGeo = (() => {
    const uSegs = 14;
    const vSegs = 8;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    for (let iv = 0; iv <= vSegs; iv++) {
      const v = iv / vSegs; // 0 = inner lap, 1 = fanned lower hem
      const halfW = THREE.MathUtils.lerp(0.065, 0.108, Math.pow(v, 0.85));
      const y = 0.036 - v * 0.028;
      const z = 0.090 + v * 0.062;
      for (let iu = 0; iu <= uSegs; iu++) {
        const u = (iu / uSegs) * 2 - 1;
        const x = u * halfW;
        const pleat = Math.cos(u * Math.PI * 5.0) * 0.0045 * v;
        positions.push(x, y + pleat, z + Math.cos(u * Math.PI * 0.5) * 0.012);
        uvs.push(iu / uSegs, v);
      }
    }
    const stride = uSegs + 1;
    for (let iv = 0; iv < vSegs; iv++) {
      for (let iu = 0; iu < uSegs; iu++) {
        const a = iv * stride + iu;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  })();

  // Graceful broad-shouldered torso tapering to trim monastic waist & slender neck
  const buddhaTorsoProfile: Array<[number, number]> = [
    [0.01, 0.0],
    [0.114, 0.012],
    [0.086, 0.085],
    [0.096, 0.155],
    [0.122, 0.228],
    [0.116, 0.268],
    [0.054, 0.298],
    [0.040, 0.318],
    [0.038, 0.354],
    [0.01, 0.362],
  ];
  const sampleTorsoR = (ty: number): number => {
    for (let k = 0; k < buddhaTorsoProfile.length - 1; k++) {
      const [r0, y0] = buddhaTorsoProfile[k];
      const [r1, y1] = buddhaTorsoProfile[k + 1];
      if (ty >= y0 && ty <= y1 && y1 > y0) {
        return THREE.MathUtils.lerp(r0, r1, (ty - y0) / (y1 - y0));
      }
    }
    return 0.098;
  };
  const buddhaTorsoGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      buddhaTorsoProfile.map(([r, y]) => new THREE.Vector2(r, y)),
      32,
    ),
    32,
  );

  // Contour-hugging lower-chest monastic wrap (Antaravasaka) with pleated horizontal folds (zero torso clipping!)
  const buddhaAntaravasakaGeo = (() => {
    const rSegs = 32;
    const hSegs = 12;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    for (let ih = 0; ih <= hSegs; ih++) {
      const v = ih / hSegs;
      const y = THREE.MathUtils.lerp(0.128, 0.216, v);
      const baseR = sampleTorsoR(y);
      const foldRipple = Math.sin(v * Math.PI * 5.0) * 0.0022 * Math.sin(v * Math.PI);
      const r = baseR + 0.0032 + foldRipple;
      for (let ir = 0; ir <= rSegs; ir++) {
        const u = ir / rSegs;
        const theta = u * Math.PI * 2;
        positions.push(Math.sin(theta) * r * 1.06, y, Math.cos(theta) * r * 0.82);
        uvs.push(u, v);
      }
    }
    const stride = rSegs + 1;
    for (let ih = 0; ih < hSegs; ih++) {
      for (let ir = 0; ir < rSegs; ir++) {
        const a = ih * stride + ir;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        indices.push(a, b, c, b, d, c);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  })();

  // Engraved darker-gold Sanghati robe border hugging torso from back-left collar over left shoulder diagonally to lap
  const torsoSurfPt = (theta: number, y: number, offset = 0.007) => {
    const r = sampleTorsoR(y) + offset;
    return new THREE.Vector3(Math.sin(theta) * r * 1.06, y, Math.cos(theta) * r * 0.82);
  };
  const buddhaSanghatiTrimGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      torsoSurfPt(2.85, 0.292, 0.002),
      torsoSurfPt(2.15, 0.292, 0.004),
      torsoSurfPt(1.52, 0.286, 0.005),
      torsoSurfPt(0.96, 0.266, 0.005),
      torsoSurfPt(0.64, 0.222, 0.005),
      torsoSurfPt(0.46, 0.155, 0.005),
      torsoSurfPt(0.34, 0.075, 0.005),
    ]),
    28,
    0.0052,
    8,
    false,
  );

  // Subtle chased robe border resting cleanly over the outer right shoulder curve
  const buddhaRightShoulderTrimGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      torsoSurfPt(-2.30, 0.282, 0.002),
      new THREE.Vector3(-0.106, 0.266, -0.008),
      new THREE.Vector3(-0.144, 0.224, 0.005),
      new THREE.Vector3(-0.146, 0.184, 0.014),
    ]),
    14,
    0.0048,
    8,
    false,
  );

  // Sculpted left-shoulder Uttarasanga robe mantle tapering cleanly inside collar & into bicep cuff (zero cut rims!)
  const buddhaLeftMantleGeo = createVariableRadiusCurveLimbGeo(
    [
      new THREE.Vector3(0.064, 0.278, -0.024),
      new THREE.Vector3(0.104, 0.264, -0.006),
      new THREE.Vector3(0.138, 0.228, 0.006),
      new THREE.Vector3(0.150, 0.172, 0.014),
      new THREE.Vector3(0.152, 0.156, 0.016),
    ],
    [0.004, 0.034, 0.040, 0.038, 0.004],
    18,
    14,
  );

  // Engraved darker-gold robe hem curves resting gracefully over crossed ankles/shins
  const makeAnkleTrimGeo = (sx: number) =>
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.025, 0.056, 0.088),
        new THREE.Vector3(sx * 0.072, 0.068, 0.095),
        new THREE.Vector3(sx * 0.104, 0.056, 0.114),
        new THREE.Vector3(sx * 0.118, 0.032, 0.110),
      ]),
      14,
      0.0062,
      7,
      false,
    );
  const buddhaAnkleTrimRightGeo = makeAnkleTrimGeo(-1);
  const buddhaAnkleTrimLeftGeo = makeAnkleTrimGeo(1);

  // Right arm (x < 0, viewer's left): tapers cleanly inside torso shoulder & sweeps down onto right knee
  const buddhaArmRightGeo = createVariableRadiusCurveLimbGeo(
    [
      new THREE.Vector3(-0.072, 0.228, 0.002),
      new THREE.Vector3(-0.114, 0.236, 0.004),
      new THREE.Vector3(-0.144, 0.212, 0.008),
      new THREE.Vector3(-0.155, 0.145, 0.032),
      new THREE.Vector3(-0.148, 0.068, 0.088),
      new THREE.Vector3(-0.138, 0.022, 0.130),
    ],
    [0.004, 0.036, 0.034, 0.030, 0.025, 0.018],
    24,
    14,
  );

  // Left arm (x > 0, viewer's right): tapers cleanly inside torso shoulder & cradles Patra alms bowl in lap
  const buddhaArmLeftGeo = createVariableRadiusCurveLimbGeo(
    [
      new THREE.Vector3(0.072, 0.228, 0.002),
      new THREE.Vector3(0.114, 0.236, 0.004),
      new THREE.Vector3(0.144, 0.212, 0.008),
      new THREE.Vector3(0.156, 0.136, 0.020),
      new THREE.Vector3(0.118, 0.064, 0.066),
      new THREE.Vector3(0.042, 0.046, 0.098),
    ],
    [0.004, 0.038, 0.036, 0.033, 0.025, 0.019],
    24,
    14,
  );

  const buddhaPatraGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.004, 0.0),
        new THREE.Vector2(0.022, 0.004),
        new THREE.Vector2(0.043, 0.022),
        new THREE.Vector2(0.041, 0.040),
        new THREE.Vector2(0.034, 0.045),
        new THREE.Vector2(0.031, 0.022),
        new THREE.Vector2(0.004, 0.008),
      ],
      20,
    ),
    20,
  );

  // Custom sculpted Nepali Buddha Head with smooth oval jaw taper, brow arch, straight nose, lip contour & aligned face UVs
  const buddhaHeadGeo = (() => {
    const geo = new THREE.SphereGeometry(0.082, 36, 28);
    const pos = geo.getAttribute('position');
    const uv = geo.getAttribute('uv');
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i) * 0.88;
      const y = pos.getY(i) * 1.13;
      let z = pos.getZ(i) * 0.90;

      // Gentle Nepali oval jaw/chin taper
      if (y < -0.014) {
        const jt = Math.min(1, (-y - 0.014) / 0.076);
        x *= 1 - 0.21 * jt * jt;
        z += 0.004 * jt * (z > 0 ? 1 : 0);
      }

      // Front facial anatomical sculpting (subtle orbital hollows, brow shelf, crisp straight nose, soft lips)
      if (z > 0.01) {
        const nxAbs = Math.abs(x);
        // Subtle brow shelf
        if (y > 0.004 && y < 0.024 && nxAbs > 0.008 && nxAbs < 0.044) {
          const bt = Math.sin(((y - 0.004) / 0.020) * Math.PI) * Math.cos(((nxAbs - 0.024) / 0.020) * Math.PI * 0.5);
          z += Math.max(0, bt) * 0.0045;
        }
        // Gentle orbital eye hollow under brow
        if (y > -0.010 && y < 0.008 && nxAbs > 0.012 && nxAbs < 0.042) {
          const et = Math.sin(((y + 0.010) / 0.018) * Math.PI) * Math.sin(((nxAbs - 0.012) / 0.030) * Math.PI);
          z -= Math.max(0, et) * 0.0028;
        }
        // Refined straight narrow nose bridge, crisp tip & subtle nostril alae
        if (nxAbs < 0.015 && y > -0.028 && y < 0.014) {
          const wx = Math.cos((nxAbs / 0.015) * Math.PI * 0.5);
          const wy = (0.014 - y) / 0.042;
          const tipDrop = y < -0.017 ? Math.cos(((-0.017 - y) / 0.011) * Math.PI * 0.5) : 1.0;
          z += wx * (0.005 + 0.013 * Math.pow(wy, 0.76)) * tipDrop;
        }
        // Subtle pursed bow-lip fullness
        if (nxAbs < 0.019 && y > -0.048 && y < -0.031) {
          const lx = Math.cos((nxAbs / 0.019) * Math.PI * 0.5);
          const ly = Math.sin(((y + 0.048) / 0.017) * Math.PI);
          z += lx * ly * 0.0042;
        }
      }

      pos.setXYZ(i, x, y, z);

      // Front-projected face UV aligned cleanly with buddhaFaceTex (512x512)
      if (z > 0.004) {
        const u = THREE.MathUtils.clamp(0.5 + x / 0.165, 0.02, 0.98);
        const v = THREE.MathUtils.clamp(0.50 + y / 0.195, 0.02, 0.98);
        uv.setXY(i, u, v);
      } else {
        uv.setXY(i, 0.06, 0.90);
      }
    }
    pos.needsUpdate = true;
    uv.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  })();

  // Dark blue-black hair dome cleanly enveloping crown, forehead arch, back & sides with zero scalp poke-through
  const buddhaHairCapGeo = new THREE.SphereGeometry(0.086, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.48);
  buddhaHairCapGeo.scale(0.92, 1.04, 0.98);

  // Slender sculpted Nepali ear pinna with carved profile & long graceful earlobe reaching toward shoulders
  const buddhaEarGeo = (() => {
    const s = new THREE.Shape();
    s.moveTo(0.0, 0.028);
    s.quadraticCurveTo(0.010, 0.030, 0.013, 0.014);
    s.quadraticCurveTo(0.011, -0.008, 0.007, -0.024);
    s.quadraticCurveTo(0.008, -0.052, 0.005, -0.074);
    s.quadraticCurveTo(0.001, -0.080, -0.003, -0.072);
    s.quadraticCurveTo(-0.004, -0.040, -0.002, 0.0);
    s.closePath();
    const gEar = new THREE.ExtrudeGeometry(s, {
      depth: 0.007,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.0024,
      bevelThickness: 0.0024,
    });
    gEar.translate(0, 0, -0.0035);
    gEar.computeVertexNormals();
    return gEar;
  })();

  // Tight plump snail-shell curl sphere packed edge-to-edge without gaps
  const buddhaCurlGeo = new THREE.SphereGeometry(0.0086, 8, 7);
  buddhaCurlGeo.scale(1.0, 1.0, 0.92);
  // Taller pointed Ushnisha dome matching Nepalese Shakyamuni reference
  const buddhaUshnishaGeo = new THREE.SphereGeometry(0.031, 14, 12);
  buddhaUshnishaGeo.scale(0.96, 1.18, 0.96);

  const buddhaCrestGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.002, 0.0),
        new THREE.Vector2(0.011, 0.005),
        new THREE.Vector2(0.009, 0.015),
        new THREE.Vector2(0.004, 0.025),
        new THREE.Vector2(0.001, 0.032),
      ],
      12,
    ),
    12,
  );

  const makeScrollGeo = (sx: number) =>
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.45, 0.24, 0.0),
        new THREE.Vector3(sx * 0.64, 0.21, 0.01),
        new THREE.Vector3(sx * 0.86, 0.34, 0.015),
        new THREE.Vector3(sx * 0.96, 0.56, 0.01),
        new THREE.Vector3(sx * 0.80, 0.72, 0.008),
        new THREE.Vector3(sx * 0.62, 0.64, 0.012),
        new THREE.Vector3(sx * 0.69, 0.52, 0.015),
      ]),
      22,
      0.022,
      7,
      false,
    );
  const toranaScrollRightGeo = makeScrollGeo(1);
  const toranaScrollLeftGeo = makeScrollGeo(-1);

  // Turned Newari Ankhi-Jhya window colonnette & carved bracket geometries
  const winColonnetteGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.005, 0.0),
        new THREE.Vector2(0.056, 0.0),
        new THREE.Vector2(0.056, 0.065),
        new THREE.Vector2(0.040, 0.095),
        new THREE.Vector2(0.034, 0.24),
        new THREE.Vector2(0.052, 0.36),
        new THREE.Vector2(0.034, 0.50),
        new THREE.Vector2(0.054, 0.64),
        new THREE.Vector2(0.033, 0.80),
        new THREE.Vector2(0.042, 0.94),
        new THREE.Vector2(0.062, 1.00),
        new THREE.Vector2(0.062, 1.06),
        new THREE.Vector2(0.005, 1.06),
      ],
      14,
    ),
    14,
  );

  const earShape = new THREE.Shape();
  earShape.moveTo(0.0, 0.0);
  earShape.lineTo(0.14, 0.04);
  earShape.quadraticCurveTo(0.20, 0.14, 0.13, 0.24);
  earShape.quadraticCurveTo(0.08, 0.31, 0.18, 0.34);
  earShape.lineTo(0.0, 0.30);
  earShape.closePath();
  const winEarBracketGeo = new THREE.ExtrudeGeometry(earShape, {
    depth: 0.072,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.010,
    bevelThickness: 0.010,
  });
  winEarBracketGeo.translate(0, 0, -0.036);
  winEarBracketGeo.computeVertexNormals();

  const crestShape = new THREE.Shape();
  crestShape.moveTo(-0.34, 0.0);
  crestShape.quadraticCurveTo(-0.22, 0.11, -0.10, 0.06);
  crestShape.quadraticCurveTo(0.0, 0.16, 0.10, 0.06);
  crestShape.quadraticCurveTo(0.22, 0.11, 0.34, 0.0);
  crestShape.closePath();
  const winCrestScrollGeo = new THREE.ExtrudeGeometry(crestShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.008,
    bevelThickness: 0.008,
  });
  winCrestScrollGeo.translate(0, 0, -0.018);
  winCrestScrollGeo.computeVertexNormals();

  // 44-segment hand-hammered Tibetan singing bowl profile with engraved rim band & lotus-boss belly
  const singingBowlGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.004, 0.0),
        new THREE.Vector2(0.45, 0.0),
        new THREE.Vector2(0.55, 0.055),
        new THREE.Vector2(0.75, 0.175),
        new THREE.Vector2(0.91, 0.355),
        new THREE.Vector2(0.985, 0.565),
        new THREE.Vector2(0.972, 0.610), // subtle engraved rim groove
        new THREE.Vector2(1.002, 0.648), // thickened rolled lip shoulder
        new THREE.Vector2(0.978, 0.682),
        new THREE.Vector2(0.928, 0.674),
        new THREE.Vector2(0.892, 0.562),
        new THREE.Vector2(0.812, 0.355),
        new THREE.Vector2(0.645, 0.185),
        new THREE.Vector2(0.425, 0.092),
        new THREE.Vector2(0.18, 0.082),
        new THREE.Vector2(0.004, 0.092), // gentle raised center belly inside bowl
      ],
      44,
    ),
    44,
  );

  // Split 2-piece singing bowl striker: turned rosewood handle + rubbed suede head
  const strikerWoodHandleGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.004, 0.0),
        new THREE.Vector2(0.014, 0.006),
        new THREE.Vector2(0.018, 0.022), // pommel bead
        new THREE.Vector2(0.011, 0.036),
        new THREE.Vector2(0.012, 0.115),
        new THREE.Vector2(0.016, 0.132), // grip ring
        new THREE.Vector2(0.013, 0.148),
        new THREE.Vector2(0.015, 0.188),
        new THREE.Vector2(0.004, 0.192),
      ],
      22,
    ),
    22,
  );
  const strikerSuedeWrapGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.004, 0.182),
        new THREE.Vector2(0.023, 0.192),
        new THREE.Vector2(0.030, 0.228),
        new THREE.Vector2(0.031, 0.268),
        new THREE.Vector2(0.022, 0.288),
        new THREE.Vector2(0.004, 0.294),
      ],
      24,
    ),
    24,
  );

  // Classic 36-segment Nepali brass Choeme butter-lamp goblet with stepped foot & wide lotus cup
  const choemeLampGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.004, 0.0),
        new THREE.Vector2(0.060, 0.004),
        new THREE.Vector2(0.056, 0.015),
        new THREE.Vector2(0.042, 0.028),
        new THREE.Vector2(0.017, 0.052),
        new THREE.Vector2(0.029, 0.078), // central baluster collar
        new THREE.Vector2(0.016, 0.104),
        new THREE.Vector2(0.024, 0.116),
        new THREE.Vector2(0.070, 0.146),
        new THREE.Vector2(0.076, 0.172),
        new THREE.Vector2(0.064, 0.174),
        new THREE.Vector2(0.055, 0.146),
        new THREE.Vector2(0.044, 0.130),
        new THREE.Vector2(0.004, 0.124),
      ],
      36,
    ),
    36,
  );

  // Authentic Tibetan Ghanta ritual bell skirt (flared mouth, relief bands & hollow cavity)
  const ghantaBellGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.054, 0.008),
        new THREE.Vector2(0.058, 0.0),
        new THREE.Vector2(0.068, 0.0),
        new THREE.Vector2(0.070, 0.012),
        new THREE.Vector2(0.058, 0.022),
        new THREE.Vector2(0.051, 0.046),
        new THREE.Vector2(0.054, 0.052), // horizontal relief cord
        new THREE.Vector2(0.047, 0.060),
        new THREE.Vector2(0.042, 0.088),
        new THREE.Vector2(0.045, 0.094),
        new THREE.Vector2(0.032, 0.108),
        new THREE.Vector2(0.014, 0.118),
        new THREE.Vector2(0.004, 0.120),
        new THREE.Vector2(0.004, 0.096), // inner hollow bell ceiling
        new THREE.Vector2(0.034, 0.082),
        new THREE.Vector2(0.046, 0.045),
        new THREE.Vector2(0.054, 0.008),
      ],
      36,
    ),
    36,
  );

  // Turned Rosewood Table Prayer Wheel Baluster Handle
  const wheelHandleGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.004, 0.0),
        new THREE.Vector2(0.022, 0.006),
        new THREE.Vector2(0.015, 0.024),
        new THREE.Vector2(0.021, 0.068), // ergonomic hand swell
        new THREE.Vector2(0.013, 0.114),
        new THREE.Vector2(0.018, 0.132), // upper neck collar
        new THREE.Vector2(0.010, 0.144),
        new THREE.Vector2(0.004, 0.146),
      ],
      24,
    ),
    24,
  );

  // Teardrop hammered bronze counterweight for prayer wheel chain
  const wheelCounterweightGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.002, -0.022),
        new THREE.Vector2(0.013, -0.012),
        new THREE.Vector2(0.015, 0.0),
        new THREE.Vector2(0.009, 0.015),
        new THREE.Vector2(0.004, 0.024),
        new THREE.Vector2(0.002, 0.026),
      ],
      20,
    ),
    20,
  );

  // Multi-tiered lotus crown cap for tabletop Mani prayer wheel
  const wheelCrownGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.052, 0.0),
        new THREE.Vector2(0.058, 0.006),
        new THREE.Vector2(0.054, 0.014),
        new THREE.Vector2(0.038, 0.030),
        new THREE.Vector2(0.026, 0.044),
        new THREE.Vector2(0.030, 0.050),
        new THREE.Vector2(0.016, 0.064),
        new THREE.Vector2(0.012, 0.076),
        new THREE.Vector2(0.003, 0.088),
      ],
      28,
    ),
    28,
  );

  // 3D sinuous pleated five-color Tibetan silk banner cloth with swallowtail notch
  const pleatedBannerGeo = new THREE.PlaneGeometry(0.165, 0.90, 14, 24);
  const pbPos = pleatedBannerGeo.attributes.position;
  for (let i = 0; i < pbPos.count; i++) {
    const x = pbPos.getX(i);
    let y = pbPos.getY(i);
    const uNorm = x / 0.165 + 0.5; // 0..1 across width
    const vDown = 0.5 - y / 0.90; // 0 top .. 1 bottom
    // Crisp folded fabric pleats deepening gradually down the silk drape + gentle wind billow
    const pleatZ =
      Math.sin(uNorm * Math.PI * 5.0) * 0.013 * (0.18 + 0.82 * vDown) +
      Math.sin(vDown * Math.PI * 1.4) * 0.012;
    // Slight inward pinch at top yoke + swallowtail V-cut at lower edge
    const xPinch = x * (1.0 - 0.10 * (1.0 - vDown));
    if (vDown > 0.88) {
      const notchT = 1.0 - Math.abs(uNorm - 0.5) * 2.0; // 1 at center, 0 at edges
      y += notchT * 0.075 * ((vDown - 0.88) / 0.12);
    }
    pbPos.setXYZ(i, xPinch, y, pleatZ);
  }
  pleatedBannerGeo.computeVertexNormals();

  // Softly bowed flame quad anchored at y=0..1 for volumetric multi-plane fire cluster
  const flameCardGeo = new THREE.PlaneGeometry(1.0, 1.0, 2, 4);
  flameCardGeo.translate(0, 0.5, 0);
  const fcPos = flameCardGeo.attributes.position;
  for (let i = 0; i < fcPos.count; i++) {
    const x = fcPos.getX(i);
    const y = fcPos.getY(i);
    fcPos.setZ(i, (0.5 - Math.abs(x)) * 0.16 * Math.sin(y * Math.PI));
  }
  flameCardGeo.computeVertexNormals();

  const flameHaloQuadGeo = new THREE.PlaneGeometry(1.0, 1.0);

  // Subtle wavy twisted ribbon for rising incense smoke plume
  const smokeRibbonGeo = new THREE.PlaneGeometry(0.065, 0.26, 2, 14);
  smokeRibbonGeo.translate(0, 0.13, 0);
  const srPos = smokeRibbonGeo.attributes.position;
  for (let i = 0; i < srPos.count; i++) {
    const y = srPos.getY(i);
    const t = y / 0.26;
    srPos.setX(i, srPos.getX(i) + Math.sin(t * Math.PI * 2.5) * 0.014 * t);
    srPos.setZ(i, Math.cos(t * Math.PI * 2.0) * 0.010 * t);
  }
  smokeRibbonGeo.computeVertexNormals();

  // Carved Tibetan boat-shaped incense holder (Dhup-dan)
  const boatShape = new THREE.Shape();
  boatShape.moveTo(-0.14, 0);
  boatShape.quadraticCurveTo(-0.08, 0.036, 0.0, 0.038);
  boatShape.quadraticCurveTo(0.08, 0.036, 0.14, 0);
  boatShape.quadraticCurveTo(0.08, -0.036, 0.0, -0.038);
  boatShape.quadraticCurveTo(-0.08, -0.036, -0.14, 0);
  const incenseBoatGeo = new THREE.ExtrudeGeometry(boatShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.004,
    bevelThickness: 0.005,
    curveSegments: 16,
  });
  incenseBoatGeo.rotateX(-Math.PI * 0.5);

  // Curved outer prong for 5-pronged Tibetan Dorje (Vajra)
  const dorjeProngGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.011, 0.0),
      new THREE.Vector3(0.015, 0.017, 0.0),
      new THREE.Vector3(0.038, 0.015, 0.0),
      new THREE.Vector3(0.056, 0.004, 0.0),
    ]),
    14,
    0.0026,
    8,
    false,
  );

  cachedBoudhaGateGeos = {
    lionTorsoGeo,
    lionForelegLeftGeo,
    lionForelegRightGeo,
    lionSpiralCurlGeo,
    lionPawClawGeo,
    lionTailGeo,
    lionBellGeo,
    lionTongueGeo,
    deerBodyGeo,
    deerNeckGeo,
    petalGeo,
    flameGeo,
    gajurBaseGeo,
    kinkiniBellGeo,
    lotusDropGeo,
    lanternHoodGeo,
    lanternGlassGeo,
    lanternUrnGeo,
    lanternLinkGeo,
    chaityaDomeGeo,
    buddhaThroneBaseGeo,
    buddhaLotusCoreGeo,
    buddhaThronePetalGeo,
    buddhaLapGeo,
    buddhaThighRightGeo,
    buddhaThighLeftGeo,
    buddhaRobeDrapeGeo,
    buddhaTorsoGeo,
    buddhaAntaravasakaGeo,
    buddhaSanghatiTrimGeo,
    buddhaLeftMantleGeo,
    buddhaRightShoulderTrimGeo,
    buddhaAnkleTrimRightGeo,
    buddhaAnkleTrimLeftGeo,
    buddhaArmRightGeo,
    buddhaArmLeftGeo,
    buddhaPatraGeo,
    buddhaHeadGeo,
    buddhaHairCapGeo,
    buddhaEarGeo,
    buddhaCurlGeo,
    buddhaUshnishaGeo,
    buddhaCrestGeo,
    toranaScrollRightGeo,
    toranaScrollLeftGeo,
    winColonnetteGeo,
    winEarBracketGeo,
    winCrestScrollGeo,
    singingBowlGeo,
    strikerWoodHandleGeo,
    strikerSuedeWrapGeo,
    choemeLampGeo,
    ghantaBellGeo,
    wheelHandleGeo,
    wheelCounterweightGeo,
    wheelCrownGeo,
    pleatedBannerGeo,
    flameCardGeo,
    flameHaloQuadGeo,
    smokeRibbonGeo,
    incenseBoatGeo,
    dorjeProngGeo,
  };
  return cachedBoudhaGateGeos;
}

/**
 * Builds an ornate multi-tier Tibetan Kalash Gajur finial with lotus cushion, ribbed Kalash urn,
 * Harmika collar, and flame spire.
 */
export function buildTibetanGoldenGajur(
  height: number,
  radius: number,
  goldMat: THREE.Material,
  darkBronzeMat: THREE.Material,
  turquoiseMat?: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 2.4, 0.11 * height, radius * 2.4),
    darkBronzeMat,
  );
  base.position.y = 0.055 * height;
  base.castShadow = true;

  const pts = [
    new THREE.Vector2(0.01, 0.10 * height),
    new THREE.Vector2(radius * 1.18, 0.12 * height),
    new THREE.Vector2(radius * 1.38, 0.20 * height),
    new THREE.Vector2(radius * 0.80, 0.27 * height),
    new THREE.Vector2(radius * 1.08, 0.38 * height),
    new THREE.Vector2(radius * 0.96, 0.48 * height),
    new THREE.Vector2(radius * 0.44, 0.57 * height),
    new THREE.Vector2(radius * 0.72, 0.66 * height),
    new THREE.Vector2(radius * 0.56, 0.75 * height),
    new THREE.Vector2(radius * 0.22, 0.84 * height),
    new THREE.Vector2(radius * 0.30, 0.89 * height),
    new THREE.Vector2(radius * 0.08, 0.96 * height),
    new THREE.Vector2(0.005, height),
  ];
  const latheGeo = weldLatheSeamNormals(new THREE.LatheGeometry(pts, 16), 16);
  const spire = new THREE.Mesh(latheGeo, goldMat);
  spire.castShadow = true;
  g.add(base, spire);

  if (turquoiseMat) {
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      const cab = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.16, 8, 6), turquoiseMat);
      cab.position.set(
        Math.cos(ang) * radius * 1.05,
        0.42 * height,
        Math.sin(ang) * radius * 1.05,
      );
      g.add(cab);
    }
  }
  return g;
}

/**
 * Builds an anatomical sculpted Tibetan Snow Lion (Senge) seated on a 3-tier carved stone & lotus
 * pedestal with turquoise-and-gold spiral mane curls, roaring jaws, gilded crown, and flame tail.
 */
export function buildSculptedTibetanSnowLion(
  mats: StupaPbrMaterials,
  options: { scale?: number; compactPedestal?: boolean } = {},
): THREE.Group {
  const { scale = 1.0, compactPedestal = false } = options;
  const g = getBoudhaGateSharedCache();
  const root = new THREE.Group();

  const bodyMat = mats.snowLionMarbleMat;
  const goldMat = mats.gildedCopperMat;
  const brightGold = mats.buddhaGoldMat;
  const bronzeMat = mats.agedBronzeMat;
  const turqMat = mats.turquoiseCabochonMat;
  const coralMat = mats.coralCabochonMat;
  const stoneMat = mats.graniteCurbMat;
  const basaltMat = mats.carvedBasaltMat;

  // 1. Multi-tier Carved Basalt & Granite Lotus Pedestal
  const pedH = compactPedestal ? 0.52 : 0.68;
  const pFoot = new THREE.Mesh(
    createUvScaledBox(1.16, 0.16, 1.24, 0.8, 0.3),
    basaltMat,
  );
  pFoot.position.y = 0.08;
  pFoot.castShadow = true;
  pFoot.receiveShadow = true;

  const pWaist = new THREE.Mesh(
    createUvScaledBox(0.96, pedH - 0.28, 1.04, 0.8, 0.4),
    stoneMat,
  );
  pWaist.position.y = 0.16 + (pedH - 0.28) * 0.5;
  pWaist.castShadow = true;
  pWaist.receiveShadow = true;

  const pCap = new THREE.Mesh(
    createUvScaledBox(1.10, 0.11, 1.18, 0.8, 0.25),
    basaltMat,
  );
  pCap.position.y = pedH - 0.055;
  pCap.castShadow = true;
  pCap.receiveShadow = true;

  const pTrim = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.036, 1.10), goldMat);
  pTrim.position.y = pedH - 0.125;
  root.add(pFoot, pWaist, pCap, pTrim);

  // Sculpted 3D golden lotus petals tucked neatly beneath pCap rim (no cap protrusion)
  for (const zDir of [-1, 1]) {
    for (let px = -3; px <= 3; px++) {
      const petal = new THREE.Mesh(g.petalGeo, goldMat);
      petal.scale.set(0.76, 0.62, 0.76);
      petal.position.set(px * 0.14, pedH - 0.175, zDir * 0.53);
      petal.rotation.x = zDir * 0.34;
      if (zDir < 0) petal.rotation.y = Math.PI;
      root.add(petal);
    }
  }

  // Turquoise lotus medallions on front & both sides of pedestal waist
  const waistMidY = 0.16 + (pedH - 0.28) * 0.5;
  const frontBoss = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.020, 6, 14), goldMat);
  frontBoss.position.set(0, waistMidY, 0.53);
  const frontGem = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), turqMat);
  frontGem.scale.set(1, 1, 0.5);
  frontGem.position.set(0, waistMidY, 0.54);
  root.add(frontBoss, frontGem);
  for (const sx of [-1, 1]) {
    const sideBoss = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.018, 6, 14), goldMat);
    sideBoss.rotation.y = Math.PI * 0.5;
    sideBoss.position.set(sx * 0.49, waistMidY, 0);
    const sideGem = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), coralMat);
    sideGem.scale.set(0.5, 1, 1);
    sideGem.position.set(sx * 0.50, waistMidY, 0);
    root.add(sideBoss, sideGem);
  }

  // 2. Sculpted Anatomical Seated Snow Lion Body (facing +Z)
  const baseY = pedH;
  const torso = new THREE.Mesh(g.lionTorsoGeo, bodyMat);
  torso.rotation.x = 0.22;
  torso.position.set(0, baseY + 0.01, -0.09);
  torso.castShadow = true;
  root.add(torso);

  // Muscular folded hind haunches, curved thigh joints & clawed rear paws
  for (const sx of [-1, 1]) {
    const thigh = new THREE.Mesh(new THREE.SphereGeometry(0.172, 14, 10), bodyMat);
    thigh.scale.set(0.76, 1.14, 1.28);
    thigh.position.set(sx * 0.205, baseY + 0.205, -0.05);
    thigh.rotation.x = 0.32;
    thigh.castShadow = true;

    const hipFlame = new THREE.Mesh(g.flameGeo, turqMat);
    hipFlame.scale.set(0.75, 0.85, 0.65);
    hipFlame.position.set(sx * 0.305, baseY + 0.24, -0.06);
    hipFlame.rotation.y = sx * Math.PI * 0.45;
    hipFlame.rotation.z = -sx * 0.35;

    const hindPaw = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), bodyMat);
    hindPaw.scale.set(0.84, 0.45, 1.26);
    hindPaw.position.set(sx * 0.22, baseY + 0.036, 0.09);
    root.add(thigh, hipFlame, hindPaw);
  }

  // Bowed, muscular feline forelimbs, elbow flame-scrolls, wrist bangles & clawed 4-toed paws
  for (const sx of [-1, 1]) {
    const legGeo = sx < 0 ? g.lionForelegLeftGeo : g.lionForelegRightGeo;
    const legMesh = new THREE.Mesh(legGeo, bodyMat);
    legMesh.position.y = baseY;
    legMesh.castShadow = true;

    const elbowTuft = new THREE.Mesh(g.flameGeo, turqMat);
    elbowTuft.scale.set(0.68, 0.82, 0.62);
    elbowTuft.position.set(sx * 0.245, baseY + 0.33, 0.145);
    elbowTuft.rotation.x = -0.78;
    elbowTuft.rotation.z = -sx * 0.32;

    const wristX = sx * 0.190;
    const anklet = new THREE.Mesh(new THREE.TorusGeometry(0.060, 0.015, 8, 16), goldMat);
    anklet.rotation.x = Math.PI * 0.5;
    anklet.position.set(wristX, baseY + 0.072, 0.275);

    const pawPad = new THREE.Mesh(new THREE.SphereGeometry(0.092, 12, 8), bodyMat);
    pawPad.scale.set(0.96, 0.44, 1.12);
    pawPad.position.set(wristX, baseY + 0.028, 0.315);

    root.add(legMesh, elbowTuft, anklet, pawPad);

    // 4 sculpted toe knuckles + curved gilded claws planted onto pedestal cap
    for (let t = -1.5; t <= 1.5; t += 1) {
      const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), bodyMat);
      knuckle.scale.set(0.85, 0.72, 1.25);
      knuckle.position.set(wristX + t * 0.031, baseY + 0.024, 0.388);
      const claw = new THREE.Mesh(g.lionPawClawGeo, brightGold);
      claw.position.set(wristX + t * 0.031, baseY + 0.018, 0.415);
      root.add(knuckle, claw);
    }
  }

  // Tightly embedded layered chest bib curls & snug gilded bell collar (zero floating torus!)
  for (let row = 0; row < 3; row++) {
    const ry = baseY + 0.44 + row * 0.095;
    const rz = 0.145 - row * 0.022;
    const count = 4 - (row % 2);
    for (let k = 0; k < count; k++) {
      const cx = (k - (count - 1) * 0.5) * 0.082;
      const archZ = Math.cos(cx * 3.8) * 0.035;
      const curl = new THREE.Mesh(g.lionSpiralCurlGeo, row === 2 ? goldMat : turqMat);
      curl.scale.setScalar(0.82);
      curl.position.set(cx, ry, rz + archZ);
      curl.lookAt(cx * 2.4, ry + 0.04, rz + 0.35);
      const curlCore = new THREE.Mesh(
        new THREE.SphereGeometry(0.017, 7, 6),
        row === 2 ? turqMat : goldMat,
      );
      curlCore.position.set(cx, ry, rz + archZ + 0.008);
      root.add(curl, curlCore);
    }
  }

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.152, 0.022, 8, 20), coralMat);
  collar.rotation.x = Math.PI * 0.45;
  collar.position.set(0, baseY + 0.72, 0.095);
  const bellMount = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.006, 6, 10), goldMat);
  bellMount.position.set(0, baseY + 0.695, 0.242);
  const bell = new THREE.Mesh(g.lionBellGeo, brightGold);
  bell.position.set(0, baseY + 0.625, 0.246);
  const bellClapper = new THREE.Mesh(new THREE.SphereGeometry(0.016, 7, 6), turqMat);
  bellClapper.position.set(0, baseY + 0.620, 0.246);
  root.add(collar, bellMount, bell, bellClapper);

  // 3. Fierce Sculpted Leonine Head (brow ridge, nasal bridge, whisker muzzle, open roaring fangs)
  const headY = baseY + 0.92;
  const headZ = 0.14;

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.215, 16, 14), bodyMat);
  cranium.scale.set(1.08, 0.92, 1.04);
  cranium.position.set(0, headY, headZ);
  cranium.castShadow = true;

  // Sculpted feline nasal bridge & furrowed brow plate
  const noseBridge = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.115, 0.135), bodyMat);
  noseBridge.position.set(0, headY + 0.015, headZ + 0.155);
  noseBridge.rotation.x = 0.34;

  // Recessed roaring mouth cavity + articulated lower jaw + curled coral tongue
  const mouthCavity = new THREE.Mesh(new THREE.SphereGeometry(0.092, 12, 8), bronzeMat);
  mouthCavity.scale.set(1.16, 0.58, 0.75);
  mouthCavity.position.set(0, headY - 0.088, headZ + 0.165);

  const lowerJaw = new THREE.Mesh(new THREE.SphereGeometry(0.096, 12, 8), bodyMat);
  lowerJaw.scale.set(1.04, 0.46, 1.18);
  lowerJaw.position.set(0, headY - 0.142, headZ + 0.152);

  const chinBeard = new THREE.Mesh(g.flameGeo, turqMat);
  chinBeard.scale.set(0.75, 0.65, 0.75);
  chinBeard.rotation.x = Math.PI - 0.38;
  chinBeard.position.set(0, headY - 0.155, headZ + 0.215);

  const tongue = new THREE.Mesh(g.lionTongueGeo, coralMat);
  tongue.position.set(0, headY - 0.105, headZ + 0.185);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.040, 10, 8), bronzeMat);
  nose.scale.set(1.32, 0.78, 0.72);
  nose.position.set(0, headY - 0.012, headZ + 0.252);

  const urna = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), turqMat);
  urna.position.set(0, headY + 0.088, headZ + 0.202);

  // Compact three-part gilded temple crown diadem (not a vertical spike)
  const crownBand = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.016, 6, 16, Math.PI * 1.1), goldMat);
  crownBand.rotation.x = -0.35;
  crownBand.position.set(0, headY + 0.145, headZ + 0.08);
  const crownJewel = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), coralMat);
  crownJewel.position.set(0, headY + 0.165, headZ + 0.165);
  const crownCrest = new THREE.Mesh(g.flameGeo, brightGold);
  crownCrest.scale.set(0.95, 0.92, 0.90);
  crownCrest.position.set(0, headY + 0.185, headZ + 0.055);
  crownCrest.rotation.x = 0.22;

  root.add(
    cranium,
    noseBridge,
    mouthCavity,
    lowerJaw,
    chinBeard,
    tongue,
    nose,
    urna,
    crownBand,
    crownJewel,
    crownCrest,
  );

  for (const sx of [-1, 1]) {
    // Paired sculpted whisker muzzle pads & flared nostril wings
    const whiskerPad = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), bodyMat);
    whiskerPad.scale.set(1.06, 0.80, 1.10);
    whiskerPad.position.set(sx * 0.056, headY - 0.050, headZ + 0.185);

    const cheekBone = new THREE.Mesh(new THREE.SphereGeometry(0.074, 10, 8), bodyMat);
    cheekBone.scale.set(1.08, 0.78, 0.94);
    cheekBone.position.set(sx * 0.118, headY - 0.018, headZ + 0.118);

    // Sculpted fierce supraorbital brow ridge + deep-set amber eye with gilded eyelid rim
    const browPlate = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.032, 0.068), bodyMat);
    browPlate.position.set(sx * 0.082, headY + 0.070, headZ + 0.175);
    browPlate.rotation.z = -sx * 0.34;
    browPlate.rotation.y = sx * 0.22;

    const browScroll = new THREE.Mesh(new THREE.TorusGeometry(0.040, 0.012, 6, 10, Math.PI * 0.88), turqMat);
    browScroll.position.set(sx * 0.086, headY + 0.078, headZ + 0.188);
    browScroll.rotation.z = -sx * 0.32;

    const eyeRim = new THREE.Mesh(new THREE.TorusGeometry(0.033, 0.008, 6, 14), goldMat);
    eyeRim.position.set(sx * 0.082, headY + 0.038, headZ + 0.182);
    eyeRim.rotation.y = sx * 0.22;

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), brightGold);
    eye.position.set(sx * 0.082, headY + 0.038, headZ + 0.178);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), basaltMat);
    pupil.position.set(sx * 0.086, headY + 0.038, headZ + 0.200);

    // Upper & lower interlocking canine fangs
    const upperFang = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.048, 7), bodyMat);
    upperFang.rotation.x = Math.PI;
    upperFang.position.set(sx * 0.056, headY - 0.075, headZ + 0.226);

    const lowerFang = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.038, 6), bodyMat);
    lowerFang.position.set(sx * 0.048, headY - 0.112, headZ + 0.214);

    // Swept sculpted lion ears tucked outward against the mane ruff
    const earOuter = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), bodyMat);
    earOuter.scale.set(0.95, 0.68, 0.56);
    earOuter.position.set(sx * 0.195, headY + 0.095, headZ + 0.015);
    earOuter.rotation.z = -sx * 0.42;
    const earInner = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), turqMat);
    earInner.scale.set(0.9, 0.65, 0.45);
    earInner.position.set(sx * 0.200, headY + 0.095, headZ + 0.032);
    earInner.rotation.z = -sx * 0.42;

    root.add(
      whiskerPad,
      cheekBone,
      browPlate,
      browScroll,
      eyeRim,
      eye,
      pupil,
      upperFang,
      lowerFang,
      earOuter,
      earInner,
    );
  }

  // Dense overlapping radial mane ruff curls hugging cranium & jawline (11 curls)
  for (let i = 0; i < 11; i++) {
    const a = -Math.PI * 0.18 + (i / 10) * Math.PI * 1.36;
    const cx = Math.cos(a) * 0.210;
    const cy = headY + Math.sin(a) * 0.188;
    const curl = new THREE.Mesh(g.lionSpiralCurlGeo, i % 2 === 0 ? turqMat : goldMat);
    curl.scale.setScalar(0.92);
    curl.position.set(cx, cy, headZ - 0.01);
    curl.lookAt(cx * 2.2, cy + 0.04, headZ + 0.25);
    const curlGem = new THREE.Mesh(
      new THREE.SphereGeometry(0.019, 6, 6),
      i % 2 === 0 ? goldMat : turqMat,
    );
    curlGem.position.set(cx, cy, headZ);
    root.add(curl, curlGem);
  }

  // Sweeping S-curved tail & multi-tongue turquoise/gold flame plume
  const tail = new THREE.Mesh(g.lionTailGeo, bodyMat);
  tail.position.y = baseY;
  tail.castShadow = true;
  const tailTuft = new THREE.Mesh(g.flameGeo, turqMat);
  tailTuft.scale.set(1.22, 1.32, 1.15);
  tailTuft.position.set(0, baseY + 0.98, -0.25);
  tailTuft.rotation.x = 0.24;
  const tailTuftGold = new THREE.Mesh(g.flameGeo, brightGold);
  tailTuftGold.scale.set(0.85, 0.95, 0.85);
  tailTuftGold.position.set(0, baseY + 0.99, -0.235);
  tailTuftGold.rotation.x = 0.26;
  root.add(tail, tailTuft, tailTuftGold);

  root.scale.setScalar(scale);
  return root;
}

/**
 * Builds a realistic multi-layered volumetric oil/butter flame (braided cotton wick,
 * brass wick-holder spiral, hot blue-white combustion core, feathered translucent amber-orange
 * flame tongue planes, and soft atmospheric glow halo).
 */
function buildRealisticFlameCluster(
  flameScale: number,
  mats: StupaPbrMaterials,
  includeWick = true,
): THREE.Group {
  const g = getBoudhaGateSharedCache();
  const fg = new THREE.Group();
  fg.userData.noMerge = true;

  if (includeWick) {
    const wickHolder = new THREE.Mesh(
      new THREE.TorusGeometry(0.0065 * flameScale, 0.0018 * flameScale, 6, 12),
      mats.hammeredBronzeBowlMat,
    );
    wickHolder.rotation.x = Math.PI * 0.5;
    wickHolder.position.y = 0.002 * flameScale;

    const cottonWick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0018 * flameScale, 0.0030 * flameScale, 0.015 * flameScale, 8),
      mats.wroughtIronMat,
    );
    cottonWick.position.y = 0.0065 * flameScale;
    fg.add(wickHolder, cottonWick);
  }

  const baseWickY = includeWick ? 0.008 * flameScale : 0;

  // 3-angle intersecting translucent outer amber flame planes
  for (let a = 0; a < 3; a++) {
    const outer = new THREE.Mesh(g.flameCardGeo, mats.flameOuterMat);
    outer.scale.set(0.032 * flameScale, 0.056 * flameScale, 1);
    outer.position.y = baseWickY - 0.002 * flameScale;
    outer.rotation.y = (a / 3) * Math.PI + (a === 1 ? 0.18 : 0);
    outer.renderOrder = 2;
    fg.add(outer);

    const core = new THREE.Mesh(g.flameCardGeo, mats.flameCoreMat);
    core.scale.set(0.018 * flameScale, 0.034 * flameScale, 1);
    core.position.y = baseWickY;
    core.rotation.y = (a / 3) * Math.PI + 0.12;
    core.renderOrder = 3;
    fg.add(core);
  }

  // Crossed soft light-bloom atmospheric aura quads
  for (let h = 0; h < 2; h++) {
    const halo = new THREE.Mesh(g.flameHaloQuadGeo, mats.flameHaloMat);
    halo.scale.setScalar(0.095 * flameScale);
    halo.position.y = baseWickY + 0.022 * flameScale;
    halo.rotation.y = h * Math.PI * 0.5 + 0.35;
    halo.renderOrder = 4;
    fg.add(halo);
  }

  return fg;
}

/**
 * Builds an ornate hanging brass Sukunda/Chhatri temple oil lantern suspended cleanly
 * by linked chain, hexagonal brass lattice cage, handmade Lokta paper shade, interior
 * oil flame, upturned pagoda eaves with corner bells, and crimson silk drop tassel.
 */
function buildGateHangingLantern(dropLen: number, mats: StupaPbrMaterials): THREE.Group {
  const g = getBoudhaGateSharedCache();
  const root = new THREE.Group();
  const bronze = mats.agedBronzeMat;
  const gold = mats.hammeredBronzeBowlMat;

  const hookMount = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.034, 0.016, 12), bronze);
  hookMount.position.y = -0.006;
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.006, 8, 16), bronze);
  hook.position.y = -0.024;
  root.add(hookMount, hook);

  const linkCount = Math.max(3, Math.round(dropLen / 0.038));
  const step = dropLen / linkCount;
  for (let i = 0; i < linkCount; i++) {
    const link = new THREE.Mesh(g.lanternLinkGeo, i % 2 === 0 ? bronze : gold);
    link.position.y = -0.028 - (i + 0.5) * step;
    if (i % 2 === 1) link.rotation.y = Math.PI * 0.5;
    root.add(link);
  }

  const body = new THREE.Group();
  body.position.y = -dropLen - 0.145;

  // Top urn finial seated cleanly atop pagoda canopy & touching lowest chain link
  const urn = new THREE.Mesh(g.lanternUrnGeo, gold);
  urn.position.y = 0.095;
  const topLoop = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0045, 8, 14), gold);
  topLoop.position.y = 0.225;

  // Smooth 36-segment hammered bronze pagoda roof canopy + 6 corner eave ribs + bells
  const hood = new THREE.Mesh(g.lanternHoodGeo, gold);

  // Hexagonal translucent rice-paper shade
  const glass = new THREE.Mesh(g.lanternGlassGeo, mats.ricePaperLanternMat);
  glass.position.y = -0.112;

  // Real interior brass oil cup + multi-layer glowing oil flame (no solid stark-white ball!)
  const interiorCup = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.028, 0.024, 16), bronze);
  interiorCup.position.y = -0.195;
  const interiorOil = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.004, 16), mats.meltedGheeMat);
  interiorOil.position.y = -0.184;
  const flame = buildRealisticFlameCluster(1.25, mats, true);
  flame.position.y = -0.182;

  // Molded upper & lower hexagonal brass cage collars
  const upperCollar = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.011, 8, 6), bronze);
  upperCollar.rotation.x = Math.PI * 0.5;
  upperCollar.rotation.z = Math.PI / 6;
  upperCollar.position.y = 0.002;

  const lowerRing = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.013, 8, 6), gold);
  lowerRing.rotation.x = Math.PI * 0.5;
  lowerRing.rotation.z = Math.PI / 6;
  lowerRing.position.y = -0.224;

  // Inverted lotus cup finial + crimson silk drop tassel
  const drop = new THREE.Mesh(g.lanternUrnGeo, bronze);
  drop.rotation.x = Math.PI;
  drop.scale.setScalar(0.85);
  drop.position.y = -0.216;
  const tasselCap = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.018, 12), gold);
  tasselCap.position.y = -0.338;
  const tasselCord = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.088, 14), mats.crimsonBrocadeMat);
  tasselCord.position.y = -0.388;

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    // Corner bronze mullion post
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.007, 0.232, 8), bronze);
    strut.position.set(ca * 0.118, -0.112, sa * 0.118);
    strut.rotation.z = Math.sin(a) * 0.04;
    strut.rotation.x = -Math.cos(a) * 0.04;
    strut.rotation.order = 'YXZ';
    strut.rotation.y = -a;
    strut.rotation.set(0, -a, -0.125);

    // Delicate Tibetan horizontal fretwork lattice bars between corner posts
    const aNext = ((i + 1) / 6) * Math.PI * 2;
    const midX = (ca + Math.cos(aNext)) * 0.5 * 0.118;
    const midZ = (sa + Math.sin(aNext)) * 0.5 * 0.118;
    const barMid = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.008, 0.114), bronze);
    barMid.position.set(midX, -0.112, midZ);
    barMid.rotation.y = -(a + Math.PI / 6);

    // Upturned pagoda eave rib + corner tinkling Kinkini bell
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.012, 0.014), gold);
    rib.position.set(ca * 0.175, 0.036, sa * 0.175);
    rib.rotation.y = -a;
    rib.rotation.z = -0.28;

    const kBell = new THREE.Mesh(g.kinkiniBellGeo, gold);
    kBell.scale.setScalar(0.58);
    kBell.position.set(ca * 0.232, -0.025, sa * 0.232);
    body.add(strut, barMid, rib, kBell);
  }

  body.add(
    urn,
    topLoop,
    hood,
    glass,
    interiorCup,
    interiorOil,
    flame,
    upperCollar,
    lowerRing,
    drop,
    tasselCap,
    tasselCord,
  );
  root.add(body);
  return root;
}

/**
 * Builds a carved diagonal Newari-Tibetan Tundal roof strut with stepped lotus bracket base,
 * carved vermilion-and-gold torso relief, and upper Makara-scroll eave support.
 */
function buildTibetanTundalStrut(
  len: number,
  mats: StupaPbrMaterials,
): THREE.Group {
  const g = getBoudhaGateSharedCache();
  const strut = new THREE.Group();

  const beam = new THREE.Mesh(
    createUvScaledBox(0.15, len, 0.18, 0.5, 0.8),
    mats.carvedTeakWoodMat,
  );
  beam.position.y = len * 0.5;
  beam.castShadow = true;

  const frontTrim = new THREE.Mesh(
    createUvScaledBox(0.11, len * 0.72, 0.06, 0.4, 0.6),
    mats.tibetanVermilionWoodMat,
  );
  frontTrim.position.set(0, len * 0.50, 0.095);

  const lowerLotus = new THREE.Mesh(g.lotusDropGeo, mats.gildedCopperMat);
  lowerLotus.scale.set(1.6, 1.4, 1.6);
  lowerLotus.position.set(0, 0.02, 0.04);

  const midSculpt = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), mats.gildedCopperMat);
  midSculpt.scale.set(0.85, 1.65, 0.75);
  midSculpt.position.set(0, len * 0.52, 0.135);

  const crownHead = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), mats.turquoiseCabochonMat);
  crownHead.position.set(0, len * 0.66, 0.145);

  const upperCorbel = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.26), mats.gildedCopperMat);
  upperCorbel.position.set(0, len - 0.06, 0.02);

  strut.add(beam, frontTrim, lowerLotus, midSculpt, crownHead, upperCorbel);
  return strut;
}

/**
 * Builds an anatomical museum-grade Nepalese Shakyamuni (Gautam Buddha) statue in
 * Bhumisparsha Mudra (earth-touching right hand + left hand cradling golden Patra alms bowl)
 * seated in Padmasana on a plump chased gilded-bronze lotus throne with beaded Muktavali rim,
 * featuring cold-gold UV-painted serene face, sculpted elongated ears, deep indigo snail-shell
 * Dakshinavarta curls & Ushnisha, Trivali neck rings, and chased floral brocade Sanghati robes.
 */
export function buildSculptedDhyaniBuddha(
  mats: StupaPbrMaterials,
  options: {
    scale?: number;
    reliefFlattenZ?: number;
    includePrabhamandala?: boolean;
  } = {},
): THREE.Group {
  const { scale = 1.0, reliefFlattenZ = 1.0, includePrabhamandala = false } = options;
  const g = getBoudhaGateSharedCache();
  const root = new THREE.Group();

  const gold = mats.gildedCopperMat;
  const brightGold = mats.buddhaGoldMat;
  const grooveGold = mats.buddhaPedestalGrooveMat;
  const brocade = mats.buddhaBrocadeTrimMat;
  const faceMat = mats.buddhaFaceMat;
  const hairMat = mats.buddhaIndigoHairMat;
  const coral = mats.coralCabochonMat;
  const turq = mats.turquoiseCabochonMat;

  // 1. Optional Prabhamandala Halo (only when explicitly enabled on architectural Torana gables)
  if (includePrabhamandala) {
    const haloZ = -0.145;
    const bodyHaloY = 0.465;

    const haloDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.305, 0.016, 28), grooveGold);
    haloDisc.rotation.x = Math.PI * 0.5;
    haloDisc.position.set(0, bodyHaloY, haloZ);

    const outerRim = new THREE.Mesh(new THREE.TorusGeometry(0.310, 0.018, 8, 32), brightGold);
    outerRim.position.set(0, bodyHaloY, haloZ + 0.012);

    const midRim = new THREE.Mesh(new THREE.TorusGeometry(0.248, 0.008, 6, 28), gold);
    midRim.position.set(0, bodyHaloY, haloZ + 0.013);
    root.add(haloDisc, outerRim, midRim);

    for (let i = 0; i <= 12; i++) {
      const ang = 0.02 * Math.PI + (i / 12) * 0.96 * Math.PI;
      const flame = new THREE.Mesh(g.flameGeo, i % 2 === 0 ? brightGold : gold);
      flame.scale.set(0.38, 0.44, 0.38);
      flame.position.set(Math.cos(ang) * 0.320, bodyHaloY + Math.sin(ang) * 0.320, haloZ + 0.011);
      flame.rotation.z = ang - Math.PI * 0.5;
      root.add(flame);

      if (i % 2 === 1) {
        const stud = new THREE.Mesh(
          new THREE.SphereGeometry(0.013, 7, 6),
          i % 4 === 1 ? turq : coral,
        );
        stud.scale.set(1, 1, 0.55);
        stud.position.set(Math.cos(ang) * 0.278, bodyHaloY + Math.sin(ang) * 0.278, haloZ + 0.018);
        root.add(stud);
      }
    }

    const headHaloY = 0.615;
    const headHaloDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.014, 22), grooveGold);
    headHaloDisc.rotation.x = Math.PI * 0.5;
    headHaloDisc.position.set(0, headHaloY, haloZ + 0.022);
    const headHaloRim = new THREE.Mesh(new THREE.TorusGeometry(0.140, 0.010, 7, 24), brightGold);
    headHaloRim.position.set(0, headHaloY, haloZ + 0.029);
    root.add(headHaloDisc, headHaloRim);
  }

  // 2. Museum-Grade Double Lotus Pedestal (Stepped Plinth, 2 Tiers of Lotus Petals, Dark-Gold Petal Grooves & Thin Beaded Top Rim)
  const throneGroup = new THREE.Group();
  const baseStep = new THREE.Mesh(g.buddhaThroneBaseGeo, brightGold);
  baseStep.castShadow = true;

  const basePlinthGroove = new THREE.Mesh(new THREE.TorusGeometry(0.214, 0.004, 6, 32), grooveGold);
  basePlinthGroove.rotation.x = Math.PI * 0.5;
  basePlinthGroove.position.y = 0.026;

  // Recessed lotus core in slightly darker gold so spaces between carved petals have authentic depth
  const lotusCore = new THREE.Mesh(g.buddhaLotusCoreGeo, grooveGold);
  lotusCore.position.y = 0.052;
  lotusCore.castShadow = true;

  const seatCushion = new THREE.Mesh(new THREE.CylinderGeometry(0.236, 0.232, 0.016, 32), brightGold);
  seatCushion.position.y = 0.168;

  const upperSeatFillet = new THREE.Mesh(new THREE.TorusGeometry(0.238, 0.005, 6, 32), grooveGold);
  upperSeatFillet.rotation.x = Math.PI * 0.5;
  upperSeatFillet.position.y = 0.167;

  const lowerSeatFillet = new THREE.Mesh(new THREE.TorusGeometry(0.236, 0.0045, 6, 32), grooveGold);
  lowerSeatFillet.rotation.x = Math.PI * 0.5;
  lowerSeatFillet.position.y = 0.156;

  throneGroup.add(baseStep, basePlinthGroove, lotusCore, seatCushion, upperSeatFillet, lowerSeatFillet);

  // Two tiers of carved gilded lotus petals + small pointed guard petals tucked in gaps
  const petalCount = 16;
  for (let i = 0; i < petalCount; i++) {
    const a = (i / petalCount) * Math.PI * 2;
    const sinA = Math.sin(a);
    const cosA = Math.cos(a);

    // Upper plump curved main lotus petal
    const upperPetal = new THREE.Mesh(g.buddhaThronePetalGeo, brightGold);
    upperPetal.scale.set(1.06, 1.02, 1.05);
    upperPetal.position.set(sinA * 0.228, 0.068, cosA * 0.228);
    upperPetal.rotation.y = a;
    upperPetal.rotation.x = 0.08;
    throneGroup.add(upperPetal);

    // Lower outward lotus petal row along bottom edge
    const aOff = a + Math.PI / petalCount;
    const sinB = Math.sin(aOff);
    const cosB = Math.cos(aOff);
    const lowerPetal = new THREE.Mesh(g.buddhaThronePetalGeo, brightGold);
    lowerPetal.scale.set(0.92, 0.44, 0.88);
    lowerPetal.position.set(sinB * 0.220, 0.084, cosB * 0.220);
    lowerPetal.rotation.y = aOff;
    lowerPetal.rotation.x = Math.PI - 0.24;
    throneGroup.add(lowerPetal);

    // Guard petal tip peeking gracefully between main petals (just like the reference)
    const guardPetal = new THREE.Mesh(g.buddhaThronePetalGeo, grooveGold);
    guardPetal.scale.set(0.42, 0.34, 0.56);
    guardPetal.position.set(sinB * 0.224, 0.118, cosB * 0.224);
    guardPetal.rotation.y = aOff;
    guardPetal.rotation.x = 0.16;
    throneGroup.add(guardPetal);
  }

  // Thin crisp beaded rim circling upper edge of lotus pedestal
  const pearlCount = 52;
  const pearlGeo = new THREE.SphereGeometry(0.0050, 6, 5);
  for (let p = 0; p < pearlCount; p++) {
    const pa = (p / pearlCount) * Math.PI * 2;
    const pearl = new THREE.Mesh(pearlGeo, brightGold);
    pearl.position.set(Math.sin(pa) * 0.241, 0.162, Math.cos(pa) * 0.241);
    throneGroup.add(pearl);
  }

  throneGroup.scale.set(1.22, 1.0, 0.86 * reliefFlattenZ);
  root.add(throneGroup);

  // 3. Sculpted Shakyamuni Figure seated in Vajrasana at y = 0.174
  const fig = new THREE.Group();
  fig.position.y = 0.174;
  fig.scale.set(1.0, 1.0, reliefFlattenZ);

  // Vajrasana Crossed Legs, Thighs, Visible Folded Feet & Soft Robe Folds
  const lap = new THREE.Mesh(g.buddhaLapGeo, brightGold);
  lap.scale.set(1.16, 1.0, 0.84);
  lap.castShadow = true;
  const thighR = new THREE.Mesh(g.buddhaThighRightGeo, brightGold);
  thighR.castShadow = true;
  const thighL = new THREE.Mesh(g.buddhaThighLeftGeo, brightGold);
  thighL.castShadow = true;
  const robeFan = new THREE.Mesh(g.buddhaRobeDrapeGeo, brightGold);
  const ankleTrimR = new THREE.Mesh(g.buddhaAnkleTrimRightGeo, brocade);
  const ankleTrimL = new THREE.Mesh(g.buddhaAnkleTrimLeftGeo, brocade);
  fig.add(lap, thighR, thighL, robeFan, ankleTrimR, ankleTrimL);

  // Visible upturned feet resting smoothly on opposite thighs
  for (const sx of [-1, 1]) {
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.029, 10, 8), brightGold);
    foot.scale.set(1.48, 0.44, 0.72);
    foot.position.set(sx * 0.072, 0.078, 0.068);
    foot.rotation.y = sx * 0.34;
    fig.add(foot);
  }

  // Smooth Broad-Shouldered Torso + 3 Delicate Trivali Neck Creases
  const torso = new THREE.Mesh(g.buddhaTorsoGeo, brightGold);
  torso.scale.set(1.06, 1.0, 0.82);
  torso.position.y = 0.068;
  torso.castShadow = true;
  fig.add(torso);

  for (let r = 0; r < 3; r++) {
    const trivali = new THREE.Mesh(new THREE.TorusGeometry(0.039, 0.0017, 6, 20), grooveGold);
    trivali.rotation.x = Math.PI * 0.5;
    trivali.scale.set(1.05, 0.82, 1.0);
    trivali.position.y = 0.388 + r * 0.011;
    fig.add(trivali);
  }

  // Contour-Hugging Lower Chest Monastic Wrap (Antaravasaka) + Left-Shoulder Sanghati & Darker Engraved Scroll Borders
  const antaravasaka = new THREE.Mesh(g.buddhaAntaravasakaGeo, brightGold);
  antaravasaka.position.y = 0.068;

  // Fine darker engraved scroll edge bands along upper & lower Antaravasaka borders
  const antarTopTrim = new THREE.Mesh(new THREE.TorusGeometry(0.123, 0.0034, 6, 28), brocade);
  antarTopTrim.rotation.x = Math.PI * 0.5;
  antarTopTrim.scale.set(1.06, 0.82, 1.0);
  antarTopTrim.position.y = 0.284;

  const antarBotTrim = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.0034, 6, 28), brocade);
  antarBotTrim.rotation.x = Math.PI * 0.5;
  antarBotTrim.scale.set(1.06, 0.82, 1.0);
  antarBotTrim.position.y = 0.196;

  const sanghatiTrim = new THREE.Mesh(g.buddhaSanghatiTrimGeo, brocade);
  sanghatiTrim.position.y = 0.068;

  const rightShoulderTrim = new THREE.Mesh(g.buddhaRightShoulderTrimGeo, brocade);
  rightShoulderTrim.position.y = 0.068;
  const rightShoulderTrimTip = new THREE.Mesh(new THREE.SphereGeometry(0.0047, 6, 5), brocade);
  rightShoulderTrimTip.position.set(-0.146, 0.184 + 0.068, 0.014);

  const leftMantle = new THREE.Mesh(g.buddhaLeftMantleGeo, brightGold);
  leftMantle.position.y = 0.068;

  // Engraved scroll band hugging left bicep & bottom edge of draped sleeve + forearm cuff
  const leftBicepBand = new THREE.Mesh(new THREE.TorusGeometry(0.0385, 0.0046, 6, 18), brocade);
  leftBicepBand.rotation.x = Math.PI * 0.5;
  leftBicepBand.rotation.y = 0.10;
  leftBicepBand.position.set(0.150, 0.240, 0.014);

  const leftCuffBand = new THREE.Mesh(new THREE.TorusGeometry(0.029, 0.0044, 6, 14), brocade);
  leftCuffBand.rotation.x = Math.PI * 0.25;
  leftCuffBand.rotation.y = -0.65;
  leftCuffBand.position.set(0.118, 0.132, 0.066);

  // Smooth rounded shoulder joint spheres blending arms seamlessly into torso deltoids
  for (const [sx, rS] of [[-1, 0.0365], [1, 0.0385]] as Array<[number, number]>) {
    const shCap = new THREE.Mesh(new THREE.SphereGeometry(rS, 14, 12), brightGold);
    shCap.scale.set(1.04, 0.96, 0.92);
    shCap.position.set(sx * 0.114, 0.304, 0.004);
    fig.add(shCap);
  }

  fig.add(
    antaravasaka,
    antarTopTrim,
    antarBotTrim,
    sanghatiTrim,
    rightShoulderTrim,
    rightShoulderTrimTip,
    leftMantle,
    leftBicepBand,
    leftCuffBand,
  );

  // 4. Bhumisparsha Mudra Right Arm + Sculpted Hand & 5 Tapering Fingers Hugging Knee + Left Palm-Up Hand Holding Bowl
  const armR = new THREE.Mesh(g.buddhaArmRightGeo, brightGold);
  armR.position.y = 0.068;
  armR.castShadow = true;

  const armL = new THREE.Mesh(g.buddhaArmLeftGeo, brightGold);
  armL.position.y = 0.068;
  armL.castShadow = true;
  fig.add(armR, armL);

  // Right Bhumisparsha Hand resting naturally over front of right knee, 5 closely gathered tapering fingers touching lotus base
  const rightHandGroup = new THREE.Group();
  rightHandGroup.position.set(-0.138, 0.078, 0.132);
  rightHandGroup.rotation.z = -0.05;

  const rightPalm = new THREE.Mesh(new THREE.SphereGeometry(0.0175, 12, 10), brightGold);
  rightPalm.scale.set(0.98, 1.38, 0.54);
  rightPalm.rotation.x = 0.22;
  rightHandGroup.add(rightPalm);

  const fingerSpecs: Array<{ x: number; len: number; splay: number }> = [
    { x: -0.0110, len: 0.048, splay: -0.0012 }, // pinky
    { x: -0.0037, len: 0.057, splay: -0.0004 }, // ring
    { x: 0.0037, len: 0.061, splay: 0.0004 }, // middle
    { x: 0.0110, len: 0.055, splay: 0.0012 }, // index
  ];
  for (const fs of fingerSpecs) {
    const fGeo = createVariableRadiusCurveLimbGeo(
      [
        new THREE.Vector3(fs.x, -0.010, 0.006),
        new THREE.Vector3(fs.x + fs.splay * 0.4, -0.010 - fs.len * 0.46, 0.012),
        new THREE.Vector3(fs.x + fs.splay, -0.010 - fs.len, 0.006),
      ],
      [0.0040, 0.0034, 0.0025],
      10,
      7,
    );
    const fingerMesh = new THREE.Mesh(fGeo, brightGold);
    const tipCap = new THREE.Mesh(new THREE.SphereGeometry(0.0025, 6, 5), brightGold);
    tipCap.position.set(fs.x + fs.splay, -0.010 - fs.len, 0.006);
    rightHandGroup.add(fingerMesh, tipCap);
  }
  // Slender inner thumb tucked gracefully along index edge
  const thumbGeo = createVariableRadiusCurveLimbGeo(
    [
      new THREE.Vector3(0.012, 0.004, 0.004),
      new THREE.Vector3(0.0185, -0.014, 0.007),
      new THREE.Vector3(0.018, -0.030, 0.005),
    ],
    [0.0042, 0.0035, 0.0026],
    8,
    7,
  );
  const rightThumb = new THREE.Mesh(thumbGeo, brightGold);
  const thumbTip = new THREE.Mesh(new THREE.SphereGeometry(0.0026, 6, 5), brightGold);
  thumbTip.position.set(0.018, -0.030, 0.005);
  rightHandGroup.add(rightThumb, thumbTip);
  fig.add(rightHandGroup);

  // Left Upward-Turned Open Hand with clearly visible fingers cradling the Round Golden Patra Alms Bowl
  const leftHandGroup = new THREE.Group();
  leftHandGroup.position.set(0.022, 0.106, 0.102);
  const leftPalm = new THREE.Mesh(new THREE.SphereGeometry(0.021, 10, 8), brightGold);
  leftPalm.scale.set(1.22, 0.36, 0.96);
  leftHandGroup.add(leftPalm);

  for (let lf = 0; lf < 4; lf++) {
    const fz = -0.002 + lf * 0.0085;
    const lFingerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.006, -0.003, fz),
      new THREE.Vector3(-0.026, -0.002, fz + 0.012),
      new THREE.Vector3(-0.044, 0.006, fz + 0.015),
    ]);
    const lFinger = new THREE.Mesh(new THREE.TubeGeometry(lFingerCurve, 6, 0.0029, 5, false), brightGold);
    leftHandGroup.add(lFinger);
  }
  const leftThumbCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.002, 0.002, 0.016),
    new THREE.Vector3(-0.018, 0.009, 0.028),
    new THREE.Vector3(-0.030, 0.016, 0.026),
  ]);
  const leftThumb = new THREE.Mesh(new THREE.TubeGeometry(leftThumbCurve, 6, 0.0030, 5, false), brightGold);
  leftHandGroup.add(leftThumb);

  const patra = new THREE.Mesh(g.buddhaPatraGeo, brightGold);
  patra.position.set(-0.022, 0.006, 0.002);
  patra.castShadow = true;
  leftHandGroup.add(patra);
  fig.add(leftHandGroup);

  // 5. Warm Polished-Gold Serene Oval Head, Raised Urna, Long Slender Earlobes, Matte Blue-Black Snail Curls & Tall Ushnisha
  const headY = 0.468;
  const headZ = 0.008;

  const head = new THREE.Mesh(g.buddhaHeadGeo, faceMat);
  head.position.set(0, headY, headZ);
  head.castShadow = true;

  // Tiny 3D raised Urna dot between eyebrows
  const urnaDot = new THREE.Mesh(new THREE.SphereGeometry(0.0030, 8, 6), hairMat);
  urnaDot.scale.set(1.0, 1.0, 0.65);
  urnaDot.position.set(0, headY + 0.025, headZ + 0.0715);

  // Matte Dark Blue-Black Hair Dome & Temple Sweeps completely sealing scalp beneath curls
  const hairCap = new THREE.Mesh(g.buddhaHairCapGeo, hairMat);
  hairCap.position.set(0, headY + 0.016, headZ - 0.002);
  hairCap.rotation.x = -0.22;

  for (const sx of [-1, 1]) {
    const temple = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), hairMat);
    temple.scale.set(0.55, 1.38, 0.94);
    temple.position.set(sx * 0.062, headY + 0.022, headZ + 0.016);
    fig.add(temple);
  }

  // Tall pointed Ushnisha + tiny gold tip
  const ushnisha = new THREE.Mesh(g.buddhaUshnishaGeo, hairMat);
  ushnisha.position.set(0, headY + 0.106, headZ - 0.004);

  const crestFinial = new THREE.Mesh(g.buddhaCrestGeo, brightGold);
  crestFinial.position.set(0, headY + 0.138, headZ - 0.004);
  fig.add(head, urnaDot, hairCap, ushnisha, crestFinial);

  // Long Slender Sculpted Earlobes tucked naturally close alongside cheeks, hanging nearly to shoulders
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(g.buddhaEarGeo, brightGold);
    ear.position.set(sx * 0.070, headY - 0.012, headZ - 0.008);
    ear.rotation.set(0.06, sx > 0 ? 0.50 : Math.PI - 0.50, sx * -0.04);
    fig.add(ear);
  }

  // Tightly Packed Dark Blue-Black Snail Curls covering whole dome edge-to-edge (6 concentric rings)
  const curlRingSpecs: Array<{
    latAngle: number;
    count: number;
    rScale: number;
  }> = [
    { latAngle: 0.45 * Math.PI, count: 32, rScale: 0.97 }, // crisp dense hairline above forehead & temples
    { latAngle: 0.37 * Math.PI, count: 30, rScale: 0.99 },
    { latAngle: 0.29 * Math.PI, count: 24, rScale: 1.00 },
    { latAngle: 0.21 * Math.PI, count: 18, rScale: 1.00 },
    { latAngle: 0.13 * Math.PI, count: 12, rScale: 1.00 },
    { latAngle: 0.05 * Math.PI, count: 6, rScale: 1.00 },
  ];
  const cosT = Math.cos(-0.22);
  const sinT = Math.sin(-0.22);
  for (const ring of curlRingSpecs) {
    for (let c = 0; c < ring.count; c++) {
      const az = (c / ring.count) * Math.PI * 2 + ring.latAngle * 0.35;
      const cx0 = Math.sin(ring.latAngle) * Math.sin(az) * 0.078 * ring.rScale;
      const cy0 = Math.cos(ring.latAngle) * 0.088 * ring.rScale;
      const cz0 = Math.sin(ring.latAngle) * Math.cos(az) * 0.082 * ring.rScale;
      const cy = cy0 * cosT - cz0 * sinT;
      const cz = cy0 * sinT + cz0 * cosT;

      const curl = new THREE.Mesh(g.buddhaCurlGeo, hairMat);
      curl.position.set(cx0, headY + 0.016 + cy, headZ - 0.002 + cz);
      fig.add(curl);
    }
  }

  // Additional temple sideburn curls framing above ears
  for (const sx of [-1, 1]) {
    for (let t = 0; t < 3; t++) {
      const tc = new THREE.Mesh(g.buddhaCurlGeo, hairMat);
      tc.position.set(sx * 0.068, headY + 0.032 - t * 0.012, headZ + 0.022 - t * 0.004);
      fig.add(tc);
    }
  }

  // Dense Tight Snail Curls wrapping the Tall Pointed Ushnisha (3 concentric rings)
  for (const [uLat, uCount] of [
    [0.42 * Math.PI, 14],
    [0.27 * Math.PI, 10],
    [0.13 * Math.PI, 5],
  ] as Array<[number, number]>) {
    for (let c = 0; c < uCount; c++) {
      const az = (c / uCount) * Math.PI * 2 + uLat;
      const curl = new THREE.Mesh(g.buddhaCurlGeo, hairMat);
      curl.scale.setScalar(0.84);
      curl.position.set(
        Math.sin(uLat) * Math.sin(az) * 0.028,
        headY + 0.106 + Math.cos(uLat) * 0.034,
        headZ - 0.004 + Math.sin(uLat) * Math.cos(az) * 0.028,
      );
      fig.add(curl);
    }
  }

  root.add(fig);
  root.scale.setScalar(scale);
  return root;
}

/**
 * Builds a projecting sculpted Newari-Tibetan Gilded Torana Tympanum + Kirtimukha crest +
 * Makara-scroll horseshoe arch + central Dhyani Buddha relief on a Double-Lotus throne.
 */
function buildTibetanToranaPediment(
  scale: number,
  mats: StupaPbrMaterials,
): THREE.Group {
  const g = getBoudhaGateSharedCache();
  const torana = new THREE.Group();
  const gold = mats.gildedCopperMat;
  const brightGold = mats.buddhaGoldMat;
  const bronze = mats.agedBronzeMat;
  const teak = mats.carvedTeakWoodMat;
  const vermilion = mats.tibetanVermilionWoodMat;
  const turq = mats.turquoiseCabochonMat;
  const coral = mats.coralCabochonMat;

  // 1. Carved horizontal Torana sill beam with gilded molding
  const sill = new THREE.Mesh(createUvScaledBox(3.45, 0.16, 0.28, 1.0, 0.4), teak);
  sill.position.set(0, 0.08, 0);
  const sillGold = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.075, 0.30), gold);
  sillGold.position.set(0, 0.12, 0.01);
  torana.add(sill, sillGold);

  // 2. Sculpted semi-elliptical back tympanum panel + sloped Gable Dormer Bonnet tying into roof
  const archRx = 1.48;
  const archRy = 1.06;
  const tympShape = new THREE.Shape();
  tympShape.moveTo(-archRx, 0);
  for (let i = 0; i <= 28; i++) {
    const theta = Math.PI - (i / 28) * Math.PI;
    tympShape.lineTo(Math.cos(theta) * archRx, Math.sin(theta) * archRy);
  }
  tympShape.closePath();
  const tympGeo = new THREE.ExtrudeGeometry(tympShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.02,
    bevelThickness: 0.02,
  });
  tympGeo.translate(0, 0, -0.06);
  tympGeo.computeVertexNormals();
  const tympanumBack = new THREE.Mesh(tympGeo, vermilion);
  tympanumBack.position.set(0, 0.15, -0.02);
  tympanumBack.castShadow = true;

  // Pitched concave Jhingati Gable Dormer Bonnet & brace strictly behind tympanumBack (z <= -0.05 -> zero front poke!)
  const dormerShape = new THREE.Shape();
  dormerShape.moveTo(-1.66, 0.14);
  dormerShape.quadraticCurveTo(-0.72, 0.68, 0.0, 1.38);
  dormerShape.quadraticCurveTo(0.72, 0.68, 1.66, 0.14);
  dormerShape.lineTo(1.56, 0.02);
  dormerShape.quadraticCurveTo(0.68, 0.56, 0.0, 1.24);
  dormerShape.quadraticCurveTo(-0.68, 0.56, -1.56, 0.02);
  dormerShape.closePath();
  const dormerGeo = new THREE.ExtrudeGeometry(dormerShape, {
    depth: 1.88,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: 0.015,
    bevelThickness: 0.015,
  });
  dormerGeo.translate(0, 0, -1.94);
  dormerGeo.computeVertexNormals();
  const dormerRoof = new THREE.Mesh(dormerGeo, mats.jhingatiRoofMat);
  dormerRoof.castShadow = true;

  const dormerRidgeBar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 1.88), gold);
  dormerRidgeBar.position.set(0, 1.40, -1.00);

  const tympanumBrace = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.78, 1.48), teak);
  tympanumBrace.position.set(0, 0.44, -0.82);
  torana.add(tympanumBack, dormerRoof, dormerRidgeBar, tympanumBrace);

  // 3. Stepped gilded horseshoe Torana arch rims + beaded pearl molding + turquoise & coral cabochons
  const outerCurvePts: THREE.Vector3[] = [];
  const innerCurvePts: THREE.Vector3[] = [];
  const beadCurvePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 32; i++) {
    const a = (i / 32) * Math.PI;
    outerCurvePts.push(new THREE.Vector3(Math.cos(a) * (archRx + 0.06), 0.15 + Math.sin(a) * (archRy + 0.06), 0.06));
    innerCurvePts.push(new THREE.Vector3(Math.cos(a) * (archRx - 0.18), 0.15 + Math.sin(a) * (archRy - 0.16), 0.07));
    beadCurvePts.push(new THREE.Vector3(Math.cos(a) * (archRx - 0.25), 0.15 + Math.sin(a) * (archRy - 0.22), 0.072));
  }
  const outerRim = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(outerCurvePts), 32, 0.085, 8, false),
    gold,
  );
  const innerRim = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(innerCurvePts), 28, 0.052, 8, false),
    bronze,
  );
  const innerPearlRim = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(beadCurvePts), 28, 0.022, 6, false),
    brightGold,
  );
  torana.add(outerRim, innerRim, innerPearlRim);

  // Radial embossed flame plumes + turquoise/coral jewel cabochons along Torana arch
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI;
    const fx = Math.cos(a) * (archRx + 0.13);
    const fy = 0.15 + Math.sin(a) * (archRy + 0.13);
    const flame = new THREE.Mesh(g.flameGeo, i % 2 === 0 ? brightGold : gold);
    flame.scale.set(0.95, 1.05, 0.95);
    flame.position.set(fx, fy, 0.05);
    flame.rotation.z = a - Math.PI * 0.5;
    torana.add(flame);

    if (i > 0 && i < 10) {
      const gem = new THREE.Mesh(
        new THREE.SphereGeometry(0.052, 8, 8),
        i % 2 === 1 ? turq : coral,
      );
      gem.scale.set(1, 1, 0.6);
      gem.position.set(
        Math.cos(a) * (archRx - 0.04),
        0.15 + Math.sin(a) * (archRy - 0.04),
        0.13,
      );
      torana.add(gem);
    }
  }

  // Symmetrical Repoussé Foliate S-Scrolls & Lotus Buds inside left & right Tympanum fields
  const scrollR = new THREE.Mesh(g.toranaScrollRightGeo, gold);
  scrollR.position.set(0, 0, 0.068);
  const scrollL = new THREE.Mesh(g.toranaScrollLeftGeo, gold);
  scrollL.position.set(0, 0, 0.068);
  torana.add(scrollR, scrollL);

  for (const sx of [-1, 1]) {
    const budGem = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), turq);
    budGem.scale.set(1, 1, 0.6);
    budGem.position.set(sx * 0.69, 0.52, 0.095);

    const upperLeaf = new THREE.Mesh(g.petalGeo, brightGold);
    upperLeaf.scale.set(0.95, 1.15, 0.85);
    upperLeaf.position.set(sx * 0.90, 0.38, 0.082);
    upperLeaf.rotation.z = -sx * 0.72;

    const lowerLeaf = new THREE.Mesh(g.petalGeo, gold);
    lowerLeaf.scale.set(0.85, 0.95, 0.80);
    lowerLeaf.position.set(sx * 0.58, 0.24, 0.082);
    lowerLeaf.rotation.z = -sx * 1.15;

    const coralBud = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), coral);
    coralBud.scale.set(1, 1, 0.6);
    coralBud.position.set(sx * 0.88, 0.62, 0.092);
    torana.add(budGem, upperLeaf, lowerLeaf, coralBud);
  }

  // Sculpted Makara Corner Brackets flanking left & right base of Torana
  for (const sx of [-1, 1]) {
    const mx = sx * (archRx + 0.10);
    const makaraSnout = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.046, 8, 16, Math.PI * 1.38), gold);
    makaraSnout.position.set(mx, 0.23, 0.075);
    makaraSnout.rotation.z = sx * 0.85;

    const makaraJaw = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.028, 7, 12, Math.PI * 1.1), bronze);
    makaraJaw.position.set(mx - sx * 0.04, 0.16, 0.075);
    makaraJaw.rotation.z = -sx * 0.55;

    const makaraCrest = new THREE.Mesh(g.flameGeo, brightGold);
    makaraCrest.scale.set(0.75, 0.85, 0.75);
    makaraCrest.position.set(mx + sx * 0.06, 0.36, 0.075);
    makaraCrest.rotation.z = -sx * 0.65;

    const makaraEye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), turq);
    makaraEye.scale.set(1, 1, 0.65);
    makaraEye.position.set(mx + sx * 0.02, 0.24, 0.12);

    const makaraFang = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.055, 6), brightGold);
    makaraFang.position.set(mx - sx * 0.08, 0.21, 0.10);
    makaraFang.rotation.z = sx * 0.45;
    torana.add(makaraSnout, makaraJaw, makaraCrest, makaraEye, makaraFang);
  }

  // 4. Sculpted Central Dhyani Buddha Relief on Double-Lotus Throne inside Layered Prabhamandala
  //    Supported by a projecting carved sill console cleanly in front of sillGold (z in [0.155..0.365], zero overlap)
  const throneConsole = new THREE.Mesh(createUvScaledBox(0.68, 0.148, 0.20, 0.4, 0.3), teak);
  throneConsole.position.set(0, 0.074, 0.258);
  const throneConsoleCap = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.032, 0.215), gold);
  throneConsoleCap.position.set(0, 0.148, 0.262);
  torana.add(throneConsole, throneConsoleCap);

  const buddhaRelief = buildSculptedDhyaniBuddha(mats, {
    scale: 0.88,
    reliefFlattenZ: 0.65,
    includePrabhamandala: true,
  });
  buddhaRelief.position.set(0, 0.164, 0.232);
  torana.add(buddhaRelief);

  // 5. Sculpted Kirtimukha (Chepu) Guardian Mask & Golden Kalash Crown at Apex
  const chepuY = 0.15 + archRy + 0.06;
  const chepuGroup = new THREE.Group();
  chepuGroup.position.set(0, chepuY, 0.115);

  const chepuCranium = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 10), brightGold);
  chepuCranium.scale.set(1.28, 0.88, 0.68);
  const chepuSnout = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 8), gold);
  chepuSnout.scale.set(1.25, 0.68, 0.78);
  chepuSnout.position.set(0, -0.045, 0.055);
  const chepuMouth = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.05), coral);
  chepuMouth.position.set(0, -0.082, 0.072);
  const chepuNose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), bronze);
  chepuNose.scale.set(1.2, 0.85, 0.8);
  chepuNose.position.set(0, -0.015, 0.108);
  const chepuUrna = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), coral);
  chepuUrna.position.set(0, 0.068, 0.095);
  const chepuCrest = new THREE.Mesh(g.flameGeo, brightGold);
  chepuCrest.scale.set(1.05, 0.95, 0.85);
  chepuCrest.position.set(0, 0.115, 0.02);
  chepuGroup.add(chepuCranium, chepuSnout, chepuMouth, chepuNose, chepuUrna, chepuCrest);

  for (const sx of [-1, 1]) {
    const chepuEye = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), turq);
    chepuEye.position.set(sx * 0.068, 0.026, 0.088);
    const chepuBrow = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.013, 6, 10, Math.PI), bronze);
    chepuBrow.position.set(sx * 0.068, 0.048, 0.082);
    chepuBrow.rotation.z = -sx * 0.25;
    const chepuHorn = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.095, 6), gold);
    chepuHorn.position.set(sx * 0.145, 0.085, 0.02);
    chepuHorn.rotation.z = -sx * 0.72;
    const chepuFang = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.048, 6), brightGold);
    chepuFang.rotation.x = Math.PI;
    chepuFang.position.set(sx * 0.048, -0.096, 0.092);
    const chepuPaw = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), gold);
    chepuPaw.scale.set(1.15, 0.75, 0.85);
    chepuPaw.position.set(sx * 0.205, -0.055, 0.045);
    chepuGroup.add(chepuEye, chepuBrow, chepuHorn, chepuFang, chepuPaw);
  }

  const topGajur = buildTibetanGoldenGajur(0.58, 0.12, brightGold, bronze, turq);
  topGajur.position.set(0, 0.15 + archRy + 0.18, 0.05);
  torana.add(chepuGroup, topGajur);

  torana.scale.setScalar(scale);
  return torana;
}

/**
 * Builds the iconic Tibetan Golden Dharmachakra (Wheel of Dharma) flanked by Twin Kneeling Golden Deer
 * using smooth LatheGeometry anatomical deer bodies on sculpted lotus cushions.
 */
export function buildDharmachakraAndTwinDeer(mats: StupaPbrMaterials, scale = 1.0): THREE.Group {
  const g = getBoudhaGateSharedCache();
  const group = new THREE.Group();
  const gold = mats.buddhaGoldMat;
  const bronze = mats.agedBronzeMat;
  const turq = mats.turquoiseCabochonMat;

  const pedestal = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.16, 0.64), bronze);
  pedestal.position.set(0, 0.08, 0);
  const pedTrim = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.06, 0.56), gold);
  pedTrim.position.set(0, 0.18, 0);
  group.add(pedestal, pedTrim);

  // Sculpted lotus petals along front and back of Dharmachakra pedestal
  for (const zDir of [-1, 1]) {
    for (let px = -5; px <= 5; px++) {
      const pedPetal = new THREE.Mesh(g.petalGeo, px % 2 === 0 ? gold : bronze);
      pedPetal.scale.setScalar(0.75);
      pedPetal.position.set(px * 0.19, 0.13, zDir * 0.29);
      pedPetal.rotation.x = zDir * 0.38;
      if (zDir < 0) pedPetal.rotation.y = Math.PI;
      group.add(pedPetal);
    }
  }

  const wheel = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.048, 8, 28), gold);
  const innerRim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.024, 6, 20), bronze);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.08, 14), gold);
  hub.rotation.x = Math.PI * 0.5;
  const hubGem = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), turq);
  hubGem.scale.set(1, 1, 0.5);
  hubGem.position.z = 0.04;
  const wheelFinial = new THREE.Mesh(g.flameGeo, gold);
  wheelFinial.scale.set(0.9, 1.05, 0.9);
  wheelFinial.position.set(0, 0.50, 0);
  wheel.add(rim, innerRim, hub, hubGem, wheelFinial);
  for (let i = 0; i < 8; i++) {
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.88, 6), gold);
    spoke.rotation.z = (i / 8) * Math.PI;
    wheel.add(spoke);
  }
  wheel.position.set(0, 0.72, 0);
  const wheelBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.12, 16), gold);
  wheelBase.position.set(0, 0.25, 0);
  group.add(wheelBase, wheel);

  // Flanking kneeling anatomical golden deer facing the Dharma Wheel
  for (const sx of [-1, 1]) {
    const deer = new THREE.Group();
    const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.08, 14), bronze);
    cushion.position.set(0, 0.04, 0);
    const dBody = new THREE.Mesh(g.deerBodyGeo, gold);
    dBody.rotation.z = sx * Math.PI * 0.48;
    dBody.position.set(0, 0.17, 0);
    const dHaunch = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), gold);
    dHaunch.scale.set(1.25, 0.75, 0.95);
    dHaunch.position.set(sx * 0.14, 0.14, 0.02);
    const dForeleg = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), gold);
    dForeleg.scale.set(1.35, 0.62, 0.85);
    dForeleg.position.set(-sx * 0.18, 0.11, 0.02);
    const dTail = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.09, 6), gold);
    dTail.position.set(sx * 0.24, 0.21, 0);
    dTail.rotation.z = -sx * 0.85;
    const dNeck = new THREE.Mesh(g.deerNeckGeo, gold);
    dNeck.position.set(-sx * 0.16, 0.20, 0);
    if (sx < 0) dNeck.rotation.y = Math.PI;
    const dCollar = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.014, 6, 12), turq);
    dCollar.rotation.x = Math.PI * 0.44;
    dCollar.position.set(-sx * 0.19, 0.28, 0);
    const dHead = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), gold);
    dHead.scale.set(1.42, 0.82, 0.80);
    dHead.position.set(-sx * 0.28, 0.48, 0);
    const dEar = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.08, 6), gold);
    dEar.position.set(-sx * 0.22, 0.54, 0.03);
    dEar.rotation.z = -sx * 0.45;
    const antler = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.16, 6), bronze);
    antler.position.set(-sx * 0.24, 0.60, 0);
    antler.rotation.z = -sx * 0.24;
    deer.add(cushion, dBody, dHaunch, dForeleg, dTail, dNeck, dCollar, dHead, dEar, antler);
    deer.position.set(sx * 0.82, 0.20, 0.0);
    group.add(deer);
  }

  group.scale.setScalar(scale);
  return group;
}

/**
 * Builds an architectural museum-grade Newari-Tibetan Ankhi-Jhya carved wooden lattice window
 * with strictly recessed amber glass (zero Z-fighting), hollow 4-piece carved jambs, turned Lathe
 * colonnettes, central diamond trellis + lotus rosette medallion, dentil cornice, drip hood,
 * scrolled side ear brackets, and gilded Kalash crown.
 */
function buildDetailedNewariAnkhiJhyaWindow(
  mats: StupaPbrMaterials,
  options: { scale?: number; showSideEars?: boolean } = {},
): THREE.Group {
  const { scale = 1.0, showSideEars = true } = options;
  const g = getBoudhaGateSharedCache();
  const win = new THREE.Group();

  const teak = mats.carvedTeakWoodMat;
  const deepTeak = mats.deepTeakWoodMat;
  const vermilion = mats.tibetanVermilionWoodMat;
  const gold = mats.gildedCopperMat;
  const brightGold = mats.buddhaGoldMat;
  const bronze = mats.agedBronzeMat;
  const turq = mats.turquoiseCabochonMat;

  // 1. Dark interior reveal backplate (z in [0.002 .. 0.014]) + deeply recessed warm amber glass (z in [0.019 .. 0.033])
  const revealBack = new THREE.Mesh(new THREE.BoxGeometry(0.98, 1.12, 0.012), deepTeak);
  revealBack.position.set(0, 0, 0.008);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.90, 1.04, 0.014), mats.koraHouseWindowGlassMat);
  glass.position.set(0, 0, 0.026);
  win.add(revealBack, glass);

  // 2. Stepped gilded inner bead casing around the window aperture (z in [0.036 .. 0.060])
  for (const sy of [-1, 1]) {
    const innerHoriz = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.032, 0.024), gold);
    innerHoriz.position.set(0, sy * 0.536, 0.048);
    win.add(innerHoriz);
  }
  for (const sx of [-1, 1]) {
    const innerVert = new THREE.Mesh(new THREE.BoxGeometry(0.032, 1.104, 0.024), gold);
    innerVert.position.set(sx * 0.464, 0, 0.048);
    win.add(innerVert);
  }

  // 3. 3D Carved Ankhi-Jhya Lattice & Central Lotus Rosette (z in [0.042 .. 0.088], completely in front of glass)
  for (const mx of [-0.225, 0, 0.225]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.028, 1.04, 0.024), teak);
    bar.position.set(mx, 0, 0.055);
    win.add(bar);
  }
  for (const my of [-0.26, 0, 0.26]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.90, 0.028, 0.024), teak);
    bar.position.set(0, my, 0.058);
    win.add(bar);
  }

  // Diagonal Ankhi-Jhya diamond lattice in central grid & outer corner braces
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const diagMid = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.34, 0.020), deepTeak);
      diagMid.position.set(sx * 0.112, sy * 0.130, 0.064);
      diagMid.rotation.z = sx * sy * 0.72;
      win.add(diagMid);

      const cornerBrace = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.22, 0.018), deepTeak);
      cornerBrace.position.set(sx * 0.335, sy * 0.390, 0.064);
      cornerBrace.rotation.z = -sx * sy * 0.75;
      win.add(cornerBrace);
    }
  }

  // Central carved lotus rosette medallion with turquoise jewel cabochon
  const rosetteRing = new THREE.Mesh(new THREE.TorusGeometry(0.086, 0.013, 6, 18), gold);
  rosetteRing.position.set(0, 0, 0.074);
  const rosetteCenter = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), turq);
  rosetteCenter.scale.set(1, 1, 0.55);
  rosetteCenter.position.set(0, 0, 0.084);
  win.add(rosetteRing, rosetteCenter);
  for (let p = 0; p < 8; p++) {
    const pa = (p / 8) * Math.PI * 2;
    const petal = new THREE.Mesh(g.petalGeo, p % 2 === 0 ? brightGold : gold);
    petal.scale.set(0.32, 0.36, 0.32);
    petal.position.set(Math.cos(pa) * 0.032, Math.sin(pa) * 0.032, 0.072);
    petal.rotation.z = pa - Math.PI * 0.5;
    win.add(petal);
  }

  // 4. Hollow 4-Piece Carved Outer Jambs, Turned Lathe Colonnettes & Scrolled Side Ear Brackets
  for (const sx of [-1, 1]) {
    const jamb = new THREE.Mesh(createUvScaledBox(0.22, 1.40, 0.11, 0.3, 0.8), teak);
    jamb.position.set(sx * 0.56, 0, 0.060);
    jamb.castShadow = true;

    const colonnette = new THREE.Mesh(g.winColonnetteGeo, deepTeak);
    colonnette.position.set(sx * 0.56, -0.53, 0.118);

    const studTop = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.022, 10), bronze);
    studTop.rotation.x = Math.PI * 0.5;
    studTop.position.set(sx * 0.56, 0.61, 0.136);

    win.add(jamb, colonnette, studTop);

    if (showSideEars) {
      const ear = new THREE.Mesh(g.winEarBracketGeo, teak);
      ear.position.set(sx * 0.67, 0.42, 0.068);
      if (sx < 0) ear.rotation.y = Math.PI;
      win.add(ear);
    }
  }

  const headerBeam = new THREE.Mesh(createUvScaledBox(1.38, 0.18, 0.125, 0.8, 0.25), teak);
  headerBeam.position.set(0, 0.61, 0.066);
  const headerFrieze = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.062, 0.024), vermilion);
  headerFrieze.position.set(0, 0.61, 0.134);
  const headerTrim = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.020, 0.026), gold);
  headerTrim.position.set(0, 0.57, 0.136);
  win.add(headerBeam, headerFrieze, headerTrim);

  // 5. Dentil Cornice, Overhanging Lacquered Lintel, Sloped Drip Hood & Kalash Crest
  for (let d = -4; d <= 4; d++) {
    const dentil = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.054, 0.058), d % 2 === 0 ? gold : deepTeak);
    dentil.position.set(d * 0.155, 0.728, 0.145);
    win.add(dentil);
  }

  const lintelCap = new THREE.Mesh(createUvScaledBox(1.72, 0.11, 0.23, 0.9, 0.25), vermilion);
  lintelCap.position.set(0, 0.798, 0.118);
  lintelCap.castShadow = true;

  const dripHood = new THREE.Mesh(createUvScaledBox(1.84, 0.048, 0.28, 0.9, 0.25), teak);
  dripHood.position.set(0, 0.876, 0.138);
  dripHood.rotation.x = 0.20;
  dripHood.castShadow = true;

  const crestPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.042, 0.09), bronze);
  crestPlinth.position.set(0, 0.916, 0.132);
  const crestScrolls = new THREE.Mesh(g.winCrestScrollGeo, gold);
  crestScrolls.position.set(0, 0.916, 0.136);
  const crestKalash = new THREE.Mesh(g.gajurBaseGeo, brightGold);
  crestKalash.scale.setScalar(0.42);
  crestKalash.position.set(0, 0.935, 0.132);
  win.add(lintelCap, dripHood, crestPlinth, crestScrolls, crestKalash);

  // 6. Stepped Molded Sill, Lower Apron & Turned Lotus-Bud Drops
  const sillCap = new THREE.Mesh(createUvScaledBox(1.62, 0.105, 0.21, 0.9, 0.25), teak);
  sillCap.position.set(0, -0.615, 0.108);
  sillCap.castShadow = true;
  const sillGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.026, 0.22), gold);
  sillGoldTrim.position.set(0, -0.570, 0.112);
  const sillApron = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.075, 0.14), deepTeak);
  sillApron.position.set(0, -0.702, 0.078);
  win.add(sillCap, sillGoldTrim, sillApron);

  for (let i = -2; i <= 2; i++) {
    const drop = new THREE.Mesh(g.lotusDropGeo, i === 0 ? brightGold : gold);
    drop.scale.setScalar(0.68);
    drop.position.set(i * 0.26, -0.768, 0.145);
    win.add(drop);
  }

  win.scale.setScalar(scale);
  return win;
}

/**
 * Builds a richly detailed, sculpted Newari-Tibetan Kora House with Ankhi-Jhya carved lattice
 * windows, warm subdued interior amber glass, carved Tundal overhang brackets, ribbed Jhingati
 * pagoda roof, and golden ridge finials.
 */
export function buildDetailedKoraHouse(
  width: number,
  depth: number,
  stories: number,
  mats: StupaPbrMaterials,
  accentColorHex: number,
): THREE.Group {
  const g = getBoudhaGateSharedCache();
  const house = new THREE.Group();
  const storyH = 3.15;
  const totalH = stories * storyH;

  const facadeMat = new THREE.MeshStandardMaterial({
    color: accentColorHex,
    normalMap: mats.newariWallPlasterMat.normalMap,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.84,
    metalness: 0.02,
  });

  // 1. Stepped carved granite plinth base + dark Dachi brick dado skirt
  const plinth = new THREE.Mesh(
    createUvScaledBox(width + 0.42, 0.46, depth + 0.42, 1.5, 0.5),
    mats.graniteCurbMat,
  );
  plinth.position.y = 0.23;
  plinth.receiveShadow = true;
  house.add(plinth);

  // 2. Main plaster masonry shell + corner carved teak pilasters + vermilion Tibetan parapet collar
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, totalH, depth), facadeMat);
  body.position.y = 0.46 + totalH * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  house.add(body);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cornerPilaster = new THREE.Mesh(
        createUvScaledBox(0.24, totalH - 0.52, 0.24, 0.3, 1.5),
        mats.carvedTeakWoodMat,
      );
      cornerPilaster.position.set(
        sx * (width * 0.5 - 0.04),
        0.46 + (totalH - 0.52) * 0.5,
        sz * (depth * 0.5 - 0.04),
      );
      house.add(cornerPilaster);
    }
  }

  // Dark Tibetan upper frieze band (`Gyamtse` / `Penbe` red & gold collar under roof eaves)
  const upperCollar = new THREE.Mesh(
    createUvScaledBox(width + 0.22, 0.48, depth + 0.22, 1.8, 0.5),
    mats.tibetanFriezeWoodMat,
  );
  upperCollar.position.y = 0.46 + totalH - 0.26;
  house.add(upperCollar);

  // Story timber string-courses with lower gilded fillet
  for (let s = 1; s < stories; s++) {
    const band = new THREE.Mesh(
      createUvScaledBox(width + 0.26, 0.18, depth + 0.26, 1.8, 0.3),
      mats.carvedTeakWoodMat,
    );
    band.position.y = 0.46 + s * storyH - 0.08;
    const bandTrim = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.28, 0.045, depth + 0.28),
      mats.tibetanVermilionWoodMat,
    );
    bandTrim.position.y = 0.46 + s * storyH + 0.02;
    house.add(band, bandTrim);
  }

  // 3. Detailed Carved Newari Ankhi-Jhya Lattice Windows along front/back & side walls
  const winCount = Math.max(2, Math.floor(width / 3.1));
  const sideWinCount = depth >= 14 ? 2 : 1;
  for (let s = 0; s < stories; s++) {
    const wy = 0.46 + s * storyH + 1.52;
    for (let w = 0; w < winCount; w++) {
      const wx = ((w + 0.5) / winCount - 0.5) * (width - 2.0);
      for (const zDir of [-1, 1]) {
        const win = buildDetailedNewariAnkhiJhyaWindow(mats, { scale: 1.0, showSideEars: true });
        win.position.set(wx, wy, zDir * (depth * 0.5 + 0.002));
        if (zDir < 0) win.rotation.y = Math.PI;
        house.add(win);
      }
    }
    for (let sw = 0; sw < sideWinCount; sw++) {
      const wz = sideWinCount === 1 ? 0 : ((sw + 0.5) / sideWinCount - 0.5) * (depth - 3.6);
      for (const xDir of [-1, 1]) {
        const sideWin = buildDetailedNewariAnkhiJhyaWindow(mats, { scale: 0.94, showSideEars: true });
        sideWin.position.set(xDir * (width * 0.5 + 0.002), wy, wz);
        sideWin.rotation.y = xDir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
        house.add(sideWin);
      }
    }
  }

  // 4. Concave Ribbed Jhingati Pagoda Roof + Corner Kinkini Bells + Golden Kalash Finial
  const roofY = 0.46 + totalH;
  const roofGeo = createRectangularConcavePagodaRoofGeo(
    width * 0.5 + 0.95,
    depth * 0.5 + 0.95,
    Math.max(0.8, width * 0.24),
    Math.max(0.6, depth * 0.14),
    2.15,
    0.18,
    Math.max(8, Math.round(width * 1.1)),
    Math.max(6, Math.round(depth * 0.9)),
  );
  const roof = new THREE.Mesh(roofGeo, mats.jhingatiRoofMat);
  roof.position.y = roofY;
  roof.castShadow = true;
  roof.receiveShadow = true;
  house.add(roof);

  // Under-eave carved timber Tundal brackets cleanly anchored above top-story window crests
  const strutCount = Math.max(3, Math.floor(width / 3.6));
  for (let i = 0; i < strutCount; i++) {
    const sx = ((i + 0.5) / strutCount - 0.5) * (width - 1.6);
    for (const zDir of [-1, 1]) {
      const strut = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.64, 0.14),
        mats.carvedTeakWoodMat,
      );
      strut.position.set(sx, roofY - 0.16, zDir * (depth * 0.5 + 0.24));
      strut.rotation.x = zDir * 0.62;
      house.add(strut);
    }
  }

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const bell = new THREE.Mesh(g.kinkiniBellGeo, mats.prayerWheelBrassMat);
      bell.scale.setScalar(1.1);
      bell.position.set(sx * (width * 0.5 + 0.75), roofY - 0.04, sz * (depth * 0.5 + 0.75));
      house.add(bell);
    }
  }

  const gajur = buildTibetanGoldenGajur(1.25, 0.24, mats.gildedCopperMat, mats.agedBronzeMat, mats.turquoiseCabochonMat);
  gajur.position.y = roofY + 2.12;
  house.add(gajur);

  return house;
}

export interface BoudhaGateBuildOptions {
  gx: number;
  gz: number;
  rotY: number;
  isMainSouth: boolean;
  plazaY: number;
  mats: StupaPbrMaterials;
  dynamicGroup: THREE.Group;
  beaconLights: THREE.PointLight[];
  prayerWheelSpinners: THREE.Object3D[];
}

/**
 * Builds an ultra-detailed monumental Newari-Tibetan Kora Dwar / Cardinal Pagoda Gatehouse
 * with carved basalt-granite pier pedestals, quoined Dachi brick piers, ajar carved Khaapa timber doors,
 * multi-layered non-stretched carved timber entablature with recessed Boudhanath plaque,
 * proud gilded Torana tympanum + Dharmachakra Twin Deer crest, carved Tundal roof struts,
 * ribbed Jhingati concave pagoda roofs, hanging brass Sukunda lanterns, and sculpted Snow Lions.
 */
export function buildDetailedBoudhaGatehouse(opts: BoudhaGateBuildOptions): THREE.Group {
  const { gx, gz, rotY, isMainSouth, plazaY, mats, dynamicGroup, beaconLights, prayerWheelSpinners } = opts;
  const g = getBoudhaGateSharedCache();
  const gate = new THREE.Group();
  gate.name = isMainSouth ? 'BoudhanathSouthKoraDwar' : 'BoudhanathCardinalGatehouse';
  gate.position.set(gx, plazaY, gz);
  gate.rotation.y = rotY;

  const spanHalf = isMainSouth ? 4.45 : 3.95;
  const pierH = isMainSouth ? 5.10 : 4.25;
  const lintelCenterY = isMainSouth ? 5.56 : 4.72;
  const roof1BaseY = isMainSouth ? 6.24 : 5.40;
  const apronW = isMainSouth ? 9.2 : 8.4;

  // =========================================================================
  // 1. FORECOURT GRANITE APPROACH STEPS, BORDER CURBS & CARVED STONE BOLLARDS
  //    (Smooth 3-step entrance ramp cleanly bridging road deck 0.27m -> apron plazaY 0.35m)
  // =========================================================================
  const rampOuterZ = 6.502;
  for (let st = 0; st < 3; st++) {
    const stepD = 0.56;
    const stepTop = -((st + 1) * (0.10 / 3));
    const stepH = stepTop + 0.22;
    const stepBox = new THREE.Mesh(
      createUvScaledBox(apronW + 0.16, stepH, stepD + 0.04, 2.2, 0.35),
      mats.graniteFlagstoneMat,
    );
    stepBox.position.set(0, stepTop - stepH * 0.5 + 0.002, rampOuterZ + (st + 0.5) * stepD);
    stepBox.receiveShadow = true;
    stepBox.castShadow = true;
    gate.add(stepBox);
  }

  for (const sx of [-1, 1]) {
    const curbX = sx * (apronW * 0.5 - 0.22);
    const curb = new THREE.Mesh(
      createUvScaledBox(0.36, 0.16, 5.2, 0.6, 0.3),
      mats.graniteCurbMat,
    );
    curb.position.set(curbX, 0.06, 3.85);
    curb.receiveShadow = true;
    curb.castShadow = true;
    gate.add(curb);

    // Threshold stone bollard with lotus finial at road-to-apron entrance corner
    const bollardBase = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.56, 0.54), mats.carvedBasaltMat);
    bollardBase.position.set(curbX, 0.28, 6.18);
    bollardBase.castShadow = true;
    const bollardCap = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.12, 0.60), mats.graniteCurbMat);
    bollardCap.position.set(curbX, 0.62, 6.18);
    const bollardFinial = new THREE.Mesh(g.gajurBaseGeo, mats.agedBronzeMat);
    bollardFinial.scale.setScalar(0.95);
    bollardFinial.position.set(curbX, 0.68, 6.18);
    gate.add(bollardBase, bollardCap, bollardFinial);
  }

  // Carved Granite Threshold Sill Strip flush with plaza surface across portal
  const thresholdStrip = new THREE.Mesh(
    createUvScaledBox(spanHalf * 2 - 1.55, 0.036, 1.65, 1.2, 1.0),
    mats.graniteCurbMat,
  );
  thresholdStrip.position.set(0, 0.014, 0);
  thresholdStrip.receiveShadow = true;
  gate.add(thresholdStrip);

  // =========================================================================
  // 2. MULTI-TIERED PIER COLUMNS, CARVED ILOHAN BRACKETS & REAR KHAAPA DOORS
  // =========================================================================
  const ilohanShape = new THREE.Shape();
  ilohanShape.moveTo(0, 0.34);
  ilohanShape.lineTo(0.62, 0.34);
  ilohanShape.lineTo(0.62, 0.20);
  ilohanShape.quadraticCurveTo(0.46, 0.16, 0.36, 0.06);
  ilohanShape.quadraticCurveTo(0.22, -0.02, 0.0, 0.0);
  ilohanShape.closePath();
  const ilohanGeo = new THREE.ExtrudeGeometry(ilohanShape, {
    depth: 0.44,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.02,
    bevelThickness: 0.02,
  });
  ilohanGeo.translate(0, 0, -0.22);
  ilohanGeo.computeVertexNormals();

  for (const sx of [-spanHalf, spanHalf]) {
    const sign = sx < 0 ? -1 : 1;

    // 3-stepped carved stone pedestal (basalt base -> granite dado -> sandstone lotus collar)
    const footBasalt = new THREE.Mesh(
      createUvScaledBox(1.86, 0.26, 1.96, 1.0, 0.4),
      mats.carvedBasaltMat,
    );
    footBasalt.position.set(sx, 0.13, 0);
    footBasalt.castShadow = true;
    footBasalt.receiveShadow = true;

    const dadoGranite = new THREE.Mesh(
      createUvScaledBox(1.70, 0.34, 1.80, 1.0, 0.4),
      mats.graniteCurbMat,
    );
    dadoGranite.position.set(sx, 0.43, 0);
    dadoGranite.castShadow = true;

    const collarSand = new THREE.Mesh(
      new THREE.BoxGeometry(1.62, 0.14, 1.72),
      mats.sandstoneCopingMat,
    );
    collarSand.position.set(sx, 0.67, 0);

    // Main Dachi-Appa Brick Pier Shaft
    const shaftH = pierH - 0.74;
    const pier = new THREE.Mesh(
      createUvScaledBox(1.48, shaftH, 1.56, 1.4, 1.4),
      mats.dachiBrickMat,
    );
    pier.position.set(sx, 0.74 + shaftH * 0.5, 0);
    pier.castShadow = true;
    pier.receiveShadow = true;

    // Corner carved teak quoin pilasters + bronze mid-band medallions on front & back faces
    for (const qx of [-0.71, 0.71]) {
      for (const qz of [-0.75, 0.75]) {
        const quoin = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, shaftH - 0.10, 0.14),
          mats.carvedTeakWoodMat,
        );
        quoin.position.set(sx + qx, 0.74 + shaftH * 0.5, qz);
        gate.add(quoin);
      }
    }

    for (const zDir of [-1, 1]) {
      const zFace = zDir * 0.80;
      const medallionRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.036, 8, 18),
        mats.gildedCopperMat,
      );
      medallionRing.position.set(sx, 0.74 + shaftH * 0.48, zFace);
      const medallionGem = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 10, 8),
        mats.turquoiseCabochonMat,
      );
      medallionGem.scale.set(1, 1, 0.45);
      medallionGem.position.set(sx, 0.74 + shaftH * 0.48, zFace + zDir * 0.01);
      gate.add(medallionRing, medallionGem);
    }

    // Stepped Capital Moldings (stucco frieze -> flush teakwood capital -> non-overlapping solid Ilohan wings)
    const whiteBand = new THREE.Mesh(
      new THREE.BoxGeometry(1.66, 0.22, 1.74),
      mats.whiteStuccoMat,
    );
    whiteBand.position.set(sx, pierH - 0.33, 0);

    const woodCapital = new THREE.Mesh(
      createUvScaledBox(1.86, 0.16, 1.94, 0.8, 0.4),
      mats.carvedTeakWoodMat,
    );
    woodCapital.position.set(sx, pierH - 0.14, 0);

    // Solid Sculpted Stepped Newari Ilohan Bracket Wings + Closed Rosette Medallions (positive-det rotation, zero overlap!)
    for (const dirX of [-1, 1]) {
      const corbel = new THREE.Mesh(ilohanGeo, mats.tibetanVermilionWoodMat);
      corbel.position.set(sx + dirX * 0.832, pierH - 0.42, 0);
      if (dirX < 0) corbel.rotation.y = Math.PI;
      corbel.castShadow = true;

      for (const zDir of [-1, 1]) {
        const rosette = new THREE.Mesh(
          new THREE.CylinderGeometry(0.095, 0.095, 0.04, 14),
          mats.gildedCopperMat,
        );
        rosette.rotation.x = Math.PI * 0.5;
        rosette.position.set(sx + dirX * 1.06, pierH - 0.24, zDir * 0.245);
        const gem = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), mats.turquoiseCabochonMat);
        gem.scale.set(1, 1, 0.5);
        gem.position.set(sx + dirX * 1.06, pierH - 0.24, zDir * 0.265);
        gate.add(rosette, gem);
      }
      gate.add(corbel);
    }

    // Centered fence-abutment tie wall linking pier core seamlessly to perimeter fence link without touching pier dado faces
    const sideShoulderWall = new THREE.Mesh(
      createUvScaledBox(0.22, 0.48, 0.42, 0.4, 0.6),
      mats.dachiBrickMat,
    );
    sideShoulderWall.position.set(sx + sign * 0.84, 0.37, 0);
    sideShoulderWall.castShadow = true;
    sideShoulderWall.receiveShadow = true;

    const sideShoulderCurb = new THREE.Mesh(
      createUvScaledBox(0.22, 0.13, 0.54, 0.4, 0.3),
      mats.mossyCarvedStoneMat,
    );
    sideShoulderCurb.position.set(sx + sign * 0.84, 0.065, 0);

    const sideShoulderCoping = new THREE.Mesh(
      createUvScaledBox(0.22, 0.14, 0.50, 0.4, 0.3),
      mats.sandstoneCopingMat,
    );
    sideShoulderCoping.position.set(sx + sign * 0.84, 0.68, 0);

    // Open Carved Newari Temple Doors (Khaapa) tucked cleanly behind rear pier corner (zero lion pedestal overlap!)
    const doorPivot = new THREE.Group();
    const doorX = sx - sign * 0.72;
    doorPivot.position.set(doorX, 0.04, -0.96);
    doorPivot.rotation.y = sign * 0.08;

    const doorH = pierH - 0.74;
    const doorW = 1.04;
    const doorPost = new THREE.Mesh(new THREE.BoxGeometry(0.16, doorH + 0.06, 0.16), mats.carvedTeakWoodMat);
    doorPost.position.set(0, doorH * 0.5, 0.04);
    const doorFrame = new THREE.Mesh(
      createUvScaledBox(0.11, doorH, doorW, 0.6, 1.2),
      mats.carvedTeakWoodMat,
    );
    doorFrame.position.set(0, doorH * 0.5, -doorW * 0.5 - 0.04);
    doorFrame.castShadow = true;
    const doorInset = new THREE.Mesh(
      createUvScaledBox(0.13, doorH - 0.34, doorW - 0.28, 0.6, 1.0),
      mats.tibetanVermilionWoodMat,
    );
    doorInset.position.set(0, doorH * 0.5, -doorW * 0.5 - 0.04);
    doorPivot.add(doorPost, doorFrame, doorInset);

    for (let r = 0; r < 5; r++) {
      for (let cCol = 0; cCol < 3; cCol++) {
        const stud = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), mats.prayerWheelBrassMat);
        stud.position.set(
          -sign * 0.072,
          0.55 + r * ((doorH - 1.1) / 4),
          -0.25 - cCol * 0.31,
        );
        doorPivot.add(stud);
      }
    }
    const knockerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.11, 0.022, 6, 14),
      mats.gildedCopperMat,
    );
    knockerRing.rotation.y = Math.PI * 0.5;
    knockerRing.position.set(-sign * 0.085, 1.75, -doorW * 0.5 - 0.04);
    doorPivot.add(knockerRing);

    gate.add(
      footBasalt,
      dadoGranite,
      collarSand,
      pier,
      whiteBand,
      woodCapital,
      sideShoulderWall,
      sideShoulderCurb,
      sideShoulderCoping,
      doorPivot,
    );
  }

  // =========================================================================
  // 3. STRICTLY LAYERED ENTABLATURE, DHALIN RAFTERS & PLAQUE (ZERO Z-FIGHTING!)
  // =========================================================================
  const entabW = spanHalf * 2 + 2.0;

  // Layer A: Lower carved teak architrave beam [-0.52 .. -0.36]
  const lowerTeakBeam = new THREE.Mesh(
    createUvScaledBox(entabW + 0.16, 0.16, 1.82, 1.4, 0.35),
    mats.carvedTeakWoodMat,
  );
  lowerTeakBeam.position.set(0, lintelCenterY - 0.44, 0);
  lowerTeakBeam.castShadow = true;

  // Layer B: Row of projecting square Dhalin joist beam ends [-0.36 .. -0.22]
  const dhalinCount = isMainSouth ? 19 : 17;
  for (let i = 0; i < dhalinCount; i++) {
    const dx = ((i + 0.5) / dhalinCount - 0.5) * (entabW - 0.5);
    const joist = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.14, 2.22),
      mats.carvedTeakWoodMat,
    );
    joist.position.set(dx, lintelCenterY - 0.29, 0);
    joist.castShadow = true;
    for (const zDir of [-1, 1]) {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.155, 0.036), mats.gildedCopperMat);
      cap.position.set(dx, lintelCenterY - 0.29, zDir * 1.125);
      gate.add(cap);
    }
    gate.add(joist);
  }

  // Layer C: Main lacquered Tibetan Vermilion beam [-0.22 .. +0.34]
  const mainLintelBeam = new THREE.Mesh(
    createUvScaledBox(entabW, 0.56, 1.70, 1.8, 0.65),
    mats.tibetanVermilionWoodMat,
  );
  mainLintelBeam.position.set(0, lintelCenterY + 0.06, 0);
  mainLintelBeam.castShadow = true;

  // Layer D: Carved red/gold frieze band [+0.34 .. +0.50] + clean dark teak cap plate [+0.50 .. +0.57]
  const upperFriezeTrim = new THREE.Mesh(
    createUvScaledBox(entabW + 0.24, 0.16, 1.90, 1.6, 0.32),
    mats.tibetanFriezeWoodMat,
  );
  upperFriezeTrim.position.set(0, lintelCenterY + 0.42, 0);
  upperFriezeTrim.castShadow = true;

  const upperTeakCap = new THREE.Mesh(
    createUvScaledBox(entabW + 0.36, 0.16, 2.04, 1.6, 0.3),
    mats.carvedTeakWoodMat,
  );
  upperTeakCap.position.set(0, lintelCenterY + 0.58, 0);

  gate.add(lowerTeakBeam, mainLintelBeam, upperFriezeTrim, upperTeakCap);

  // Turned golden lotus-bud pendant drops cleanly beneath both front & back lower teak edges
  for (let i = 0; i < 13; i++) {
    const lx = ((i + 0.5) / 13 - 0.5) * (spanHalf * 2 - 1.6);
    for (const zDir of [-1, 1]) {
      const drop = new THREE.Mesh(g.lotusDropGeo, mats.gildedCopperMat);
      drop.position.set(lx, lintelCenterY - 0.64, zDir * 0.84);
      gate.add(drop);
    }
  }

  // Gilt-Framed Boudhanath Heritage Plaque strictly inside mainLintelBeam bounds (z = ±0.885)
  const medXs = isMainSouth ? [2.55, 3.75] : [2.35, 3.45];
  for (const zDir of [-1, 1]) {
    const plaqueFrame = new THREE.Mesh(
      createUvScaledBox(3.40, 0.50, 0.06, 1.0, 0.5),
      mats.gildedCopperMat,
    );
    plaqueFrame.position.set(0, lintelCenterY + 0.06, zDir * 0.885);

    const plaquePanel = new THREE.Mesh(
      new THREE.BoxGeometry(3.22, 0.40, 0.036),
      mats.boudhaPlaqueMat,
    );
    plaquePanel.position.set(0, lintelCenterY + 0.06, zDir * 0.918);
    if (zDir < 0) plaquePanel.rotation.y = Math.PI;

    gate.add(plaqueFrame, plaquePanel);

    // Flanking Ashtamangala medallions clear of all Tundal struts
    for (const side of [-1, 1]) {
      for (const mx of medXs) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.18, 0.032, 8, 18),
          mats.gildedCopperMat,
        );
        ring.position.set(side * mx, lintelCenterY + 0.06, zDir * 0.875);
        const boss = new THREE.Mesh(
          new THREE.SphereGeometry(0.09, 10, 8),
          mx > 3.0 ? mats.coralCabochonMat : mats.turquoiseCabochonMat,
        );
        boss.scale.set(1, 1, 0.5);
        boss.position.set(side * mx, lintelCenterY + 0.06, zDir * 0.885);
        gate.add(ring, boss);
      }
    }
  }

  // =========================================================================
  // 4. HANGING BRASS SUKUNDA / CHHATRI TEMPLE LANTERNS UNDER PORTAL EAVES
  // =========================================================================
  for (const sx of [-2.45, 2.45]) {
    const lantern = buildGateHangingLantern(0.42, mats);
    lantern.position.set(sx, lintelCenterY - 0.52, 0.65);
    gate.add(lantern);
  }

  // =========================================================================
  // 5. WATER-TIGHT RIBBED JHINGATI PAGODA ROOF + RAFTERS + CLEAN TUNDAL STRUTS
  // =========================================================================
  const roof1HalfX = spanHalf + 1.85;
  const roof1HalfZ = 2.55;
  const roof1InnerX = isMainSouth ? 3.25 : 2.15;
  const roof1InnerZ = isMainSouth ? 1.15 : 0.72;
  const roof1H = isMainSouth ? 1.85 : 1.72;

  const roof1Geo = createRectangularConcavePagodaRoofGeo(
    roof1HalfX,
    roof1HalfZ,
    roof1InnerX,
    roof1InnerZ,
    roof1H,
    0.26,
    18,
    8,
  );
  const roof1 = new THREE.Mesh(roof1Geo, mats.jhingatiRoofMat);
  roof1.position.set(0, roof1BaseY, 0);
  roof1.castShadow = true;
  roof1.receiveShadow = true;
  gate.add(roof1);

  // Carved Gilded Ridge Beam + Upturned Corner Flame Finials (on top!) + Free-Hanging Kinkini Bells (below!)
  const ridgeBeam = new THREE.Mesh(
    new THREE.BoxGeometry(roof1InnerX * 2 + 0.24, 0.16, 0.24),
    mats.gildedCopperMat,
  );
  ridgeBeam.position.set(0, roof1BaseY + roof1H + 0.06, 0);
  gate.add(ridgeBeam);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const ex = sx * (roof1HalfX - 0.16);
      const ez = sz * (roof1HalfZ - 0.16);
      const eaveCornerBotY = roof1BaseY + 0.24;
      const hookLink = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 6), mats.agedBronzeMat);
      hookLink.position.set(ex, eaveCornerBotY - 0.08, ez);

      const bell = new THREE.Mesh(g.kinkiniBellGeo, mats.prayerWheelBrassMat);
      bell.scale.setScalar(1.38);
      bell.position.set(ex, eaveCornerBotY - 0.22, ez);

      const cornerShoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.14), mats.gildedCopperMat);
      cornerShoe.position.set(ex, roof1BaseY + 0.36, ez);
      const cornerFlame = new THREE.Mesh(g.flameGeo, mats.buddhaGoldMat);
      cornerFlame.scale.set(1.45, 1.65, 1.45);
      cornerFlame.position.set(ex, roof1BaseY + 0.42, ez);
      cornerFlame.rotation.z = -sx * 0.42;
      cornerFlame.rotation.x = sz * 0.42;
      gate.add(hookLink, bell, cornerShoe, cornerFlame);
    }
  }

  // Exposed Carved Rafter Beams sealing neatly between upperTeakCap and roof1 soffit
  for (let i = -8; i <= 8; i++) {
    const rx = i * (roof1HalfX / 9.2);
    const rafter = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, 0.14, roof1HalfZ * 1.88),
      mats.carvedTeakWoodMat,
    );
    rafter.position.set(rx, roof1BaseY + 0.02, 0);
    gate.add(rafter);
  }

  // Diagonal Tundal Roof Struts strictly between medallions & rotated via yawed carriers (zero Euler flip!)
  const strutPositionsX = isMainSouth
    ? [-4.45, -3.15, -1.94, 1.94, 3.15, 4.45]
    : [-3.95, -2.90, -1.86, 1.86, 2.90, 3.95];
  for (const sx of strutPositionsX) {
    for (const zDir of [-1, 1]) {
      const carrier = new THREE.Group();
      carrier.position.set(sx, lintelCenterY - 0.16, zDir * 1.00);
      if (zDir < 0) carrier.rotation.y = Math.PI;

      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.18), mats.carvedTeakWoodMat);
      shoe.position.set(0, -0.02, -0.04);
      const strut = buildTibetanTundalStrut(1.34, mats);
      strut.rotation.x = 0.78;
      carrier.add(shoe, strut);
      gate.add(carrier);
    }
  }

  // =========================================================================
  // 6. PROUD CANTILEVERED DORMER TORANA TYMPANUM (ZERO ROOF CLIPPING!)
  // =========================================================================
  const toranaZ = isMainSouth ? 2.44 : 2.42;
  const toranaY = roof1BaseY + 0.22;
  for (const zDir of [-1, 1]) {
    // Cantilevered gable shelf brackets tying Torana sill cleanly back to entablature
    for (const bx of [-1.25, 1.25]) {
      const consoleBeam = new THREE.Mesh(
        createUvScaledBox(0.20, 0.20, 1.68, 0.4, 0.8),
        mats.carvedTeakWoodMat,
      );
      consoleBeam.position.set(bx, toranaY - 0.08, zDir * 1.68);
      gate.add(consoleBeam);
    }
    const torana = buildTibetanToranaPediment(isMainSouth ? 0.90 : 0.78, mats);
    torana.position.set(0, toranaY, zDir * toranaZ);
    if (zDir < 0) torana.rotation.y = Math.PI;
    gate.add(torana);
  }

  // =========================================================================
  // 7. UPPER TIER CLERESTORY PAVILION (MAIN SOUTH) / DHARMACHAKRA CREST (EAST/NORTH)
  // =========================================================================
  if (isMainSouth) {
    const upperBaseY = roof1BaseY + roof1H - 0.12;
    const upperBox = new THREE.Mesh(
      createUvScaledBox(6.8, 1.58, 2.45, 2.0, 1.0),
      mats.whiteStuccoMat,
    );
    upperBox.position.set(0, upperBaseY + 0.79, 0);
    upperBox.castShadow = true;

    const upperRedBand = new THREE.Mesh(
      createUvScaledBox(6.94, 0.36, 2.58, 2.0, 0.4),
      mats.tibetanFriezeWoodMat,
    );
    upperRedBand.position.set(0, upperBaseY + 1.42, 0);
    gate.add(upperBox, upperRedBand);

    for (const wx of [-2.1, 0, 2.1]) {
      for (const zDir of [-1, 1]) {
        const clerestoryWin = buildDetailedNewariAnkhiJhyaWindow(mats, {
          scale: 0.66,
          showSideEars: false,
        });
        clerestoryWin.position.set(wx, upperBaseY + 0.68, zDir * 1.228);
        if (zDir < 0) clerestoryWin.rotation.y = Math.PI;
        gate.add(clerestoryWin);
      }
    }

    const roof2BaseY = upperBaseY + 1.56;
    const roof2H = 1.42;
    const roof2Geo = createRectangularConcavePagodaRoofGeo(
      4.45,
      1.95,
      1.65,
      0.52,
      roof2H,
      0.22,
      14,
      6,
    );
    const roof2 = new THREE.Mesh(roof2Geo, mats.gildedCopperMat);
    roof2.position.set(0, roof2BaseY, 0);
    roof2.castShadow = true;
    gate.add(roof2);

    const roof2Ridge = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.14, 0.20),
      mats.agedBronzeMat,
    );
    roof2Ridge.position.set(0, roof2BaseY + roof2H + 0.05, 0);
    gate.add(roof2Ridge);

    const mainGajur = buildTibetanGoldenGajur(
      1.85,
      0.34,
      mats.buddhaGoldMat,
      mats.agedBronzeMat,
      mats.turquoiseCabochonMat,
    );
    mainGajur.position.set(0, roof2BaseY + roof2H + 0.04, 0);
    gate.add(mainGajur);

    for (const sx of [-1.45, 1.45]) {
      const sideGajur = buildTibetanGoldenGajur(
        1.15,
        0.22,
        mats.gildedCopperMat,
        mats.agedBronzeMat,
        mats.coralCabochonMat,
      );
      sideGajur.position.set(sx, roof2BaseY + roof2H + 0.04, 0);
      gate.add(sideGajur);
    }

    // Proud upper Dharmachakra pedestal cleanly elevated above roof2 slope (z in [0.85..1.59], top at +1.02 > slope max 0.97)
    const crestPlinth = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.76, 0.74), mats.agedBronzeMat);
    crestPlinth.position.set(0, roof2BaseY + 0.64, 1.22);
    const crestPlinthCap = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.07, 0.82), mats.gildedCopperMat);
    crestPlinthCap.position.set(0, roof2BaseY + 1.00, 1.22);
    const dharmaCrest = buildDharmachakraAndTwinDeer(mats, 0.84);
    dharmaCrest.position.set(0, roof2BaseY + 1.03, 1.24);
    gate.add(crestPlinth, crestPlinthCap, dharmaCrest);
  } else {
    const roofTopY = roof1BaseY + roof1H + 0.04;
    // Proud upper Dharmachakra pedestal cleanly elevated above roof1 slope (z in [1.07..1.81], top at +1.32 > slope max 1.24)
    const crestPlinth = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.82, 0.74), mats.agedBronzeMat);
    crestPlinth.position.set(0, roof1BaseY + 0.91, 1.44);
    const crestPlinthCap = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.07, 0.82), mats.gildedCopperMat);
    crestPlinthCap.position.set(0, roof1BaseY + 1.30, 1.44);
    const dharmaCrest = buildDharmachakraAndTwinDeer(mats, 0.84);
    dharmaCrest.position.set(0, roof1BaseY + 1.33, 1.46);
    gate.add(crestPlinth, crestPlinthCap, dharmaCrest);

    const mainGajur = buildTibetanGoldenGajur(
      1.68,
      0.30,
      mats.buddhaGoldMat,
      mats.agedBronzeMat,
      mats.turquoiseCabochonMat,
    );
    mainGajur.position.set(0, roofTopY, 0);
    gate.add(mainGajur);

    for (const sx of [-1.65, 1.65]) {
      const sideGajur = buildTibetanGoldenGajur(
        1.02,
        0.19,
        mats.gildedCopperMat,
        mats.agedBronzeMat,
        mats.coralCabochonMat,
      );
      sideGajur.position.set(sx, roofTopY, 0);
      gate.add(sideGajur);
    }
  }

  // =========================================================================
  // 8. GUARDIAN SNOW LIONS, PRAYER WHEEL RACKS & PLAQUE STAND (SOUTH KORA DWAR)
  // =========================================================================
  if (isMainSouth) {
    for (const sx of [-3.52, 3.52]) {
      const lion = buildSculptedTibetanSnowLion(mats, { scale: 0.96 });
      lion.position.set(sx, 0, -2.96);
      lion.rotation.y = Math.PI;
      gate.add(lion);
    }

    for (const side of [-1, 1]) {
      const rx = side * 6.4;
      const rackPlinth = new THREE.Mesh(
        createUvScaledBox(3.4, 0.24, 0.64, 1.2, 0.3),
        mats.graniteCurbMat,
      );
      rackPlinth.position.set(rx, 0.12, -1.8);
      const rackFrame = new THREE.Mesh(
        createUvScaledBox(3.2, 1.48, 0.48, 1.2, 0.6),
        mats.tibetanVermilionWoodMat,
      );
      rackFrame.position.set(rx, 0.96, -1.8);
      rackFrame.castShadow = true;
      const rackCap = new THREE.Mesh(
        createRectangularConcavePagodaRoofGeo(1.75, 0.42, 1.25, 0.12, 0.45, 0.08, 10, 4),
        mats.jhingatiRoofMat,
      );
      rackCap.position.set(rx, 1.70, -1.8);
      gate.add(rackPlinth, rackFrame, rackCap);

      for (let w = 0; w < 3; w++) {
        const wheel = new THREE.Group();
        const cyl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.19, 0.19, 0.44, 14),
          mats.prayerWheelBrassMat,
        );
        const cap = new THREE.Mesh(
          new THREE.ConeGeometry(0.20, 0.11, 14),
          mats.gildedCopperMat,
        );
        cap.position.y = 0.27;
        const botCap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.08, 0.08, 12),
          mats.agedBronzeMat,
        );
        botCap.position.y = -0.26;
        wheel.add(cyl, cap, botCap);
        wheel.userData.noMerge = true;
        wheel.userData.prayerWheel = { angle: w * 0.6, velocity: 0.25 };
        wheel.position.set(gx + rx - 0.8 + w * 0.8, plazaY + 0.98, gz - 1.8);
        dynamicGroup.add(wheel);
        prayerWheelSpinners.push(wheel);
      }
    }

    // Freestanding Carved Brick & Granite Heritage Plaque Stand inside right of South Gate
    const standPlinth = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.28, 0.56), mats.graniteCurbMat);
    standPlinth.position.set(4.8, 0.14, -4.8);
    const plaqueStand = new THREE.Mesh(
      createUvScaledBox(1.75, 2.05, 0.26, 1.0, 1.0),
      mats.dachiBrickMat,
    );
    plaqueStand.position.set(4.8, 1.30, -4.8);
    plaqueStand.castShadow = true;
    const standCap = new THREE.Mesh(
      createRectangularConcavePagodaRoofGeo(1.06, 0.34, 0.65, 0.10, 0.42, 0.06, 8, 3),
      mats.jhingatiRoofMat,
    );
    standCap.position.set(4.8, 2.32, -4.8);
    const plaqueFace = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.78, 0.04), mats.boudhaPlaqueMat);
    plaqueFace.position.set(4.8, 1.54, -4.645);
    const plaqueBack = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.78, 0.04), mats.boudhaPlaqueMat);
    plaqueBack.rotation.y = Math.PI;
    plaqueBack.position.set(4.8, 1.54, -4.955);
    gate.add(standPlinth, plaqueStand, standCap, plaqueFace, plaqueBack);
  }

  // Warm Gatehouse Portal Beacon Light (for all 3 gates)
  const gateLight = new THREE.PointLight(0xffb454, isMainSouth ? 4.8 : 3.6, 20, 1.8);
  gateLight.position.set(
    gx - Math.sin(rotY) * 0.8,
    plazaY + (isMainSouth ? 4.3 : 3.7),
    gz - Math.cos(rotY) * 0.8,
  );
  beaconLights.push(gateLight);
  dynamicGroup.add(gateLight);

  return gate;
}

/**
 * Builds an authentic multi-tiered Newari votive Chaitya stupa replacing crude Box+Cone corners.
 */
export function buildDetailedVotiveChaitya(
  mats: StupaPbrMaterials,
  scale = 1.0,
): THREE.Group {
  const g = getBoudhaGateSharedCache();
  const chaitya = new THREE.Group();

  const step1 = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.24, 1.02), mats.carvedBasaltMat);
  step1.position.y = 0.12;
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.28, 0.84), mats.whiteStuccoMat);
  step2.position.y = 0.38;
  const lotusCollar = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.055, 8, 16), mats.gildedCopperMat);
  lotusCollar.rotation.x = Math.PI * 0.5;
  lotusCollar.position.y = 0.54;
  const dome = new THREE.Mesh(g.chaityaDomeGeo, mats.whiteStuccoMat);
  dome.position.y = 0.55;
  dome.castShadow = true;
  const harmika = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.34), mats.gildedCopperMat);
  harmika.position.y = 1.12;
  const gajur = buildTibetanGoldenGajur(0.68, 0.14, mats.buddhaGoldMat, mats.agedBronzeMat, mats.turquoiseCabochonMat);
  gajur.position.y = 1.23;

  chaitya.add(step1, step2, lotusCollar, dome, harmika, gajur);
  chaitya.scale.setScalar(scale);
  return chaitya;
}

export interface AjimaShrineBuild {
  staticGroup: THREE.Group;
  flameNodes: THREE.Object3D[];
}

/**
 * Builds an intricate, multi-tiered Newari-Tibetan Ajima (Hariti) Two-Tier Pagoda Shrine
 * with stepped basalt-granite lotus plinth, guarded South stairs, recessed Sanctum Portal
 * housing a sculpted golden Hariti/Tara idol under a projecting Torana tympanum,
 * Ankhi-Jhya lattice windows on all sides, Dhalin rafters, 24 carved Tundal struts,
 * ribbed Jhingati + gilded copper pagoda roofs with tethered corner bells, Harmika crown,
 * and a sculpted 5-wick brass Diyo butter-lamp altar.
 */
export function buildDetailedAjimaShrine(mats: StupaPbrMaterials): AjimaShrineBuild {
  const g = getBoudhaGateSharedCache();
  const root = new THREE.Group();
  root.name = 'BoudhanathAjimaShrine';

  const gold = mats.gildedCopperMat;
  const brightGold = mats.buddhaGoldMat;
  const bronze = mats.agedBronzeMat;
  const teak = mats.carvedTeakWoodMat;
  const deepTeak = mats.deepTeakWoodMat;
  const vermilion = mats.tibetanVermilionWoodMat;
  const basalt = mats.carvedBasaltMat;
  const granite = mats.graniteCurbMat;
  const sandstone = mats.sandstoneCopingMat;
  const turq = mats.turquoiseCabochonMat;
  const coral = mats.coralCabochonMat;

  // -------------------------------------------------------------------------
  // 1. MULTI-STEPPED CARVED BASALT, GRANITE & BRICK LOTUS PLINTH (y = 0..0.86)
  // -------------------------------------------------------------------------
  const footBasalt = new THREE.Mesh(
    createUvScaledBox(4.88, 0.22, 4.88, 1.8, 0.4),
    basalt,
  );
  footBasalt.position.y = 0.11;
  footBasalt.castShadow = true;
  footBasalt.receiveShadow = true;

  const dadoGranite = new THREE.Mesh(
    createUvScaledBox(4.44, 0.34, 4.44, 1.8, 0.4),
    granite,
  );
  dadoGranite.position.y = 0.39;
  dadoGranite.castShadow = true;
  dadoGranite.receiveShadow = true;

  const copingSand = new THREE.Mesh(
    createUvScaledBox(4.24, 0.16, 4.24, 1.8, 0.35),
    sandstone,
  );
  copingSand.position.y = 0.64;
  copingSand.receiveShadow = true;

  const collarBasalt = new THREE.Mesh(
    createUvScaledBox(3.76, 0.14, 3.76, 1.4, 0.3),
    basalt,
  );
  collarBasalt.position.y = 0.79;
  collarBasalt.receiveShadow = true;
  root.add(footBasalt, dadoGranite, copingSand, collarBasalt);

  // Recessed brick dado panels & gilded lotus medallions on plinth sides
  for (let side = 0; side < 4; side++) {
    const faceGroup = new THREE.Group();
    faceGroup.rotation.y = side * Math.PI * 0.5;
    if (side === 0) {
      // South facade flanks stair with twin recessed dado bays
      for (const sx of [-1.48, 1.48]) {
        const panel = new THREE.Mesh(createUvScaledBox(1.06, 0.22, 0.036, 0.8, 0.4), mats.dachiBrickMat);
        panel.position.set(sx, 0.39, 2.238);
        const boss = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.014, 6, 14), gold);
        boss.position.set(sx, 0.39, 2.262);
        const gem = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), coral);
        gem.scale.set(1, 1, 0.5);
        gem.position.set(sx, 0.39, 2.268);
        faceGroup.add(panel, boss, gem);
      }
    } else {
      for (const sx of [-1.10, 0, 1.10]) {
        const panel = new THREE.Mesh(createUvScaledBox(0.92, 0.22, 0.036, 0.8, 0.4), mats.dachiBrickMat);
        panel.position.set(sx, 0.39, 2.238);
        const boss = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.014, 6, 14), gold);
        boss.position.set(sx, 0.39, 2.262);
        const gem = new THREE.Mesh(
          new THREE.SphereGeometry(0.038, 8, 6),
          sx === 0 ? turq : coral,
        );
        gem.scale.set(1, 1, 0.5);
        gem.position.set(sx, 0.39, 2.268);
        faceGroup.add(panel, boss, gem);
      }
    }
    root.add(faceGroup);
  }

  // South Approach Stairway + Guardian Stone Cheek Lions
  for (let st = 0; st < 4; st++) {
    const stepH = 0.18;
    const stepD = 0.20;
    const step = new THREE.Mesh(
      createUvScaledBox(1.56, stepH, 0.52 - st * 0.08, 1.0, 0.3),
      st % 2 === 0 ? granite : sandstone,
    );
    step.position.set(0, 0.09 + st * stepH, 2.50 - st * stepD);
    step.castShadow = true;
    step.receiveShadow = true;
    root.add(step);
  }
  for (const sx of [-1, 1]) {
    const cheek = new THREE.Mesh(createUvScaledBox(0.42, 0.36, 0.62, 0.5, 0.4), basalt);
    cheek.position.set(sx * 0.96, 0.18, 2.38);
    cheek.castShadow = true;
    const miniLion = buildSculptedTibetanSnowLion(mats, { scale: 0.38, compactPedestal: true });
    miniLion.position.set(sx * 0.96, 0.36, 2.42);
    root.add(cheek, miniLion);
  }

  // -------------------------------------------------------------------------
  // 2. DACHI-APPA SANCTUM CUBE, CARVED CORNER PILASTERS & HARITI PORTAL
  // -------------------------------------------------------------------------
  const sanctumBrick = new THREE.Mesh(
    createUvScaledBox(3.28, 2.66, 3.28, 1.8, 1.6),
    mats.dachiBrickMat,
  );
  sanctumBrick.position.y = 0.86 + 1.33;
  sanctumBrick.castShadow = true;
  sanctumBrick.receiveShadow = true;
  root.add(sanctumBrick);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pilaster = new THREE.Mesh(
        createUvScaledBox(0.28, 2.52, 0.28, 0.4, 1.6),
        teak,
      );
      pilaster.position.set(sx * 1.56, 0.86 + 1.26, sz * 1.56);
      const pilShoe = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.34), basalt);
      pilShoe.position.set(sx * 1.56, 0.95, sz * 1.56);
      const pilCap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.34), gold);
      pilCap.position.set(sx * 1.56, 3.31, sz * 1.56);
      root.add(pilaster, pilShoe, pilCap);
    }
  }

  // Carved South (+Z) Recessed Sanctum Portal housing Sculpted Golden Hariti/Tara Deity
  const portal = new THREE.Group();
  portal.position.set(0, 0.86, 1.642);

  const recessBack = new THREE.Mesh(new THREE.BoxGeometry(1.26, 2.02, 0.036), basalt);
  recessBack.position.set(0, 1.01, 0.020);
  const thresholdSill = new THREE.Mesh(createUvScaledBox(1.76, 0.12, 0.30, 0.8, 0.3), sandstone);
  thresholdSill.position.set(0, 0.06, 0.13);
  const doorHeader = new THREE.Mesh(createUvScaledBox(1.88, 0.22, 0.28, 0.9, 0.35), teak);
  doorHeader.position.set(0, 2.08, 0.12);
  const doorHeaderFrieze = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.09, 0.05), vermilion);
  doorHeaderFrieze.position.set(0, 2.08, 0.27);
  portal.add(recessBack, thresholdSill, doorHeader, doorHeaderFrieze);

  for (const sx of [-1, 1]) {
    const jamb = new THREE.Mesh(createUvScaledBox(0.24, 2.06, 0.20, 0.3, 1.1), teak);
    jamb.position.set(sx * 0.72, 1.03, 0.10);
    jamb.castShadow = true;
    const colonnette = new THREE.Mesh(g.winColonnetteGeo, deepTeak);
    colonnette.scale.set(1.25, 1.72, 1.25);
    colonnette.position.set(sx * 0.72, 0.12, 0.21);

    // Open gilded-and-vermilion temple shutters framing the shrine idol
    const leafPivot = new THREE.Group();
    leafPivot.position.set(sx * 0.56, 0.12, 0.16);
    leafPivot.rotation.y = sx * 0.92;
    const leafFrame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.82, 0.06), teak);
    leafFrame.position.set(-sx * 0.23, 0.91, 0);
    const leafPanel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.56, 0.075), vermilion);
    leafPanel.position.set(-sx * 0.23, 0.91, 0);
    for (let b = 0; b < 4; b++) {
      const boss = new THREE.Mesh(new THREE.SphereGeometry(0.024, 7, 6), brightGold);
      boss.position.set(-sx * 0.23, 0.36 + b * 0.36, 0.044);
      leafPivot.add(boss);
    }
    leafPivot.add(leafFrame, leafPanel);
    portal.add(jamb, colonnette, leafPivot);
  }

  // Interior Altar Plinth + Sculpted Golden Ajima/Tara Idol + Offering Bowls
  const innerAltar = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.24, 0.34), bronze);
  innerAltar.position.set(0, 0.22, 0.20);
  const idol = buildSculptedDhyaniBuddha(mats, {
    scale: 1.04,
    reliefFlattenZ: 0.90,
    includePrabhamandala: false,
  });
  idol.position.set(0, 0.34, 0.20);
  portal.add(innerAltar, idol);

  for (const bx of [-0.26, 0, 0.26]) {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.024, 0.036, 10), brightGold);
    bowl.position.set(bx, 0.14, 0.25);
    portal.add(bowl);
  }

  // Projecting Gilded Torana Tympanum Arch crowning the South Portal
  const portalTorana = buildTibetanToranaPediment(0.48, mats);
  portalTorana.position.set(0, 2.15, 0.24);
  portal.add(portalTorana);
  root.add(portal);

  // Carved Ankhi-Jhya Lattice Windows on East, West, and North Sanctum walls
  for (let side = 1; side <= 3; side++) {
    const winWrap = new THREE.Group();
    winWrap.rotation.y = side * Math.PI * 0.5;
    const win = buildDetailedNewariAnkhiJhyaWindow(mats, { scale: 0.96, showSideEars: true });
    win.position.set(0, 2.16, 1.642);
    winWrap.add(win);
    root.add(winWrap);
  }

  // -------------------------------------------------------------------------
  // 3. DHALIN RAFTERS, ENTABLATURE COLLAR & 16 TUNDAL STRUTS
  // -------------------------------------------------------------------------
  const architrave = new THREE.Mesh(createUvScaledBox(3.48, 0.14, 3.48, 1.8, 0.3), teak);
  architrave.position.y = 3.31;
  const upperFrieze = new THREE.Mesh(
    createUvScaledBox(3.58, 0.20, 3.58, 1.8, 0.35),
    mats.tibetanFriezeWoodMat,
  );
  upperFrieze.position.y = 3.56;
  root.add(architrave, upperFrieze);

  for (let side = 0; side < 4; side++) {
    const sideGroup = new THREE.Group();
    sideGroup.rotation.y = side * Math.PI * 0.5;

    for (let j = -3; j <= 3; j++) {
      const joist = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.30), teak);
      joist.position.set(j * 0.44, 3.44, 1.72);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.13, 0.03), gold);
      cap.position.set(j * 0.44, 3.44, 1.88);
      sideGroup.add(joist, cap);
    }

    const strutXs = side === 0 ? [-1.32, -0.96, 0.96, 1.32] : [-1.24, -0.52, 0.52, 1.24];
    for (const sx of strutXs) {
      const strut = buildTibetanTundalStrut(1.16, mats);
      strut.position.set(sx, 3.08, 1.66);
      strut.rotation.x = 0.78;
      sideGroup.add(strut);
    }
    root.add(sideGroup);
  }

  // -------------------------------------------------------------------------
  // 4. FIRST RIBBED JHINGATI PAGODA ROOF, HIP RIDGES & TETHERED KINKINI BELLS
  // -------------------------------------------------------------------------
  const roof1Y = 3.60;
  const roof1 = new THREE.Mesh(
    createSquareConcavePagodaCapGeo(2.88, 1.16, 1.24, 0.24, 16),
    mats.jhingatiRoofMat,
  );
  roof1.position.y = roof1Y;
  roof1.castShadow = true;
  roof1.receiveShadow = true;
  root.add(roof1);

  // Under-eave dark teak rafter lattice sealing roof1 soffit
  for (let i = -3; i <= 3; i++) {
    const rx = new THREE.Mesh(new THREE.BoxGeometry(5.12, 0.08, 0.09), deepTeak);
    rx.position.set(0, roof1Y + 0.05, i * 0.70);
    const rz = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 5.12), deepTeak);
    rz.position.set(i * 0.70, roof1Y + 0.05, 0);
    root.add(rx, rz);
  }

  // 4 Gilded hip-ridge ribs, corner flame finials & chain-tethered Kinkini bells (zero floating gap!)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const hipPts = [
        new THREE.Vector3(sx * 1.18, roof1Y + 1.24, sz * 1.18),
        new THREE.Vector3(sx * 2.02, roof1Y + 0.64, sz * 2.02),
        new THREE.Vector3(sx * 2.82, roof1Y + 0.34, sz * 2.82),
      ];
      const hipGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hipPts), 14, 0.052, 7, false);
      const hip = new THREE.Mesh(hipGeo, gold);
      root.add(hip);

      const cx = sx * 2.80;
      const cz = sz * 2.80;
      const cornerFlame = new THREE.Mesh(g.flameGeo, brightGold);
      cornerFlame.scale.set(1.25, 1.45, 1.25);
      cornerFlame.position.set(cx, roof1Y + 0.32, cz);
      cornerFlame.rotation.z = -sx * 0.42;
      cornerFlame.rotation.x = sz * 0.42;

      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6), bronze);
      chain.position.set(cx * 0.96, roof1Y + 0.22, cz * 0.96);
      const bell1 = new THREE.Mesh(g.kinkiniBellGeo, mats.prayerWheelBrassMat);
      bell1.scale.setScalar(1.28);
      bell1.position.set(cx * 0.96, roof1Y + 0.12, cz * 0.96);
      root.add(cornerFlame, chain, bell1);
    }
  }

  // -------------------------------------------------------------------------
  // 5. SECOND STORY CLERESTORY PAVILION (4 ANKHI-JHYA WINDOWS + 8 STRUTS)
  // -------------------------------------------------------------------------
  const upperBaseY = 4.74;
  const upperCore = new THREE.Mesh(
    createUvScaledBox(2.26, 1.54, 2.26, 1.4, 1.0),
    mats.dachiBrickMat,
  );
  upperCore.position.y = upperBaseY + 0.77;
  upperCore.castShadow = true;

  const upperBaseCollar = new THREE.Mesh(
    createUvScaledBox(2.40, 0.14, 2.40, 1.2, 0.3),
    basalt,
  );
  upperBaseCollar.position.y = upperBaseY + 0.07;

  const upperFriezeBand = new THREE.Mesh(
    createUvScaledBox(2.42, 0.28, 2.42, 1.4, 0.35),
    mats.tibetanFriezeWoodMat,
  );
  upperFriezeBand.position.y = upperBaseY + 1.40;
  root.add(upperCore, upperBaseCollar, upperFriezeBand);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const upPil = new THREE.Mesh(new THREE.BoxGeometry(0.20, 1.38, 0.20), teak);
      upPil.position.set(sx * 1.08, upperBaseY + 0.76, sz * 1.08);
      root.add(upPil);
    }
  }

  for (let side = 0; side < 4; side++) {
    const sGroup = new THREE.Group();
    sGroup.rotation.y = side * Math.PI * 0.5;
    const upWin = buildDetailedNewariAnkhiJhyaWindow(mats, { scale: 0.70, showSideEars: true });
    upWin.position.set(0, upperBaseY + 0.76, 1.132);
    sGroup.add(upWin);

    for (const sx of [-0.84, 0.84]) {
      const upStrut = buildTibetanTundalStrut(0.84, mats);
      upStrut.position.set(sx, upperBaseY + 1.18, 1.14);
      upStrut.rotation.x = 0.80;
      sGroup.add(upStrut);
    }
    root.add(sGroup);
  }

  // -------------------------------------------------------------------------
  // 6. SECOND GILDED PAGODA ROOF, HARMIKA CROWN, CHHATRA & KALASH GAJUR
  // -------------------------------------------------------------------------
  const roof2Y = 6.26;
  const roof2 = new THREE.Mesh(
    createSquareConcavePagodaCapGeo(2.08, 0.34, 1.08, 0.20, 14),
    gold,
  );
  roof2.position.y = roof2Y;
  roof2.castShadow = true;
  root.add(roof2);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const hipPts2 = [
        new THREE.Vector3(sx * 0.35, roof2Y + 1.08, sz * 0.35),
        new THREE.Vector3(sx * 1.24, roof2Y + 0.54, sz * 1.24),
        new THREE.Vector3(sx * 2.02, roof2Y + 0.28, sz * 2.02),
      ];
      const hip2 = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hipPts2), 12, 0.040, 7, false),
        bronze,
      );
      const flame2 = new THREE.Mesh(g.flameGeo, brightGold);
      flame2.scale.set(1.05, 1.22, 1.05);
      flame2.position.set(sx * 2.00, roof2Y + 0.26, sz * 2.00);
      flame2.rotation.z = -sx * 0.42;
      flame2.rotation.x = sz * 0.42;

      const chain2 = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.14, 6), bronze);
      chain2.position.set(sx * 1.92, roof2Y + 0.17, sz * 1.92);
      const bell2 = new THREE.Mesh(g.kinkiniBellGeo, mats.prayerWheelBrassMat);
      bell2.scale.setScalar(1.05);
      bell2.position.set(sx * 1.92, roof2Y + 0.08, sz * 1.92);
      root.add(hip2, flame2, chain2, bell2);
    }
  }

  const harmika = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.56), bronze);
  harmika.position.y = roof2Y + 1.14;
  const harmikaTrim = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.62), brightGold);
  harmikaTrim.position.y = roof2Y + 1.24;
  root.add(harmika, harmikaTrim);

  const aGajur = buildTibetanGoldenGajur(1.36, 0.24, brightGold, bronze, turq);
  aGajur.position.y = roof2Y + 1.26;
  const chhatraRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.020, 7, 22), brightGold);
  chhatraRing.rotation.x = Math.PI * 0.5;
  chhatraRing.position.y = roof2Y + 1.82;
  root.add(aGajur, chhatraRing);

  // -------------------------------------------------------------------------
  // 7. SCULPTED 5-WICK BRASS TEMPLE OIL-LAMP PEDESTAL (FRONT +Z ALTAR)
  // -------------------------------------------------------------------------
  const lampGroup = new THREE.Group();
  lampGroup.position.set(0, 0, 2.74);

  const lampFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.12, 8), basalt);
  lampFoot.position.y = 0.06;
  const lampStemGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.01, 0.0),
        new THREE.Vector2(0.20, 0.02),
        new THREE.Vector2(0.11, 0.14),
        new THREE.Vector2(0.15, 0.28),
        new THREE.Vector2(0.09, 0.44),
        new THREE.Vector2(0.14, 0.56),
        new THREE.Vector2(0.32, 0.68),
        new THREE.Vector2(0.34, 0.74),
        new THREE.Vector2(0.26, 0.74),
        new THREE.Vector2(0.20, 0.66),
        new THREE.Vector2(0.01, 0.66),
      ],
      18,
    ),
    18,
  );
  const lampStand = new THREE.Mesh(lampStemGeo, mats.hammeredBronzeBowlMat);
  lampStand.position.y = 0.12;
  lampStand.castShadow = true;

  const lampTrim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.018, 8, 28), gold);
  lampTrim.rotation.x = Math.PI * 0.5;
  lampTrim.position.y = 0.86;

  const centerFinial = new THREE.Mesh(g.gajurBaseGeo, brightGold);
  centerFinial.scale.setScalar(0.55);
  centerFinial.position.y = 0.78;
  lampGroup.add(lampFoot, lampStand, lampTrim, centerFinial);
  root.add(lampGroup);

  const flameNodes: THREE.Object3D[] = [];
  for (let w = 0; w < 5; w++) {
    const a = (w / 5) * Math.PI * 2;
    const fx = Math.cos(a) * 0.22;
    const fz = Math.sin(a) * 0.22;
    const wickCup = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.022, 0.042, 16), mats.hammeredBronzeBowlMat);
    wickCup.position.set(fx, 0.80, 2.74 + fz);
    const cupOil = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.006, 16), mats.meltedGheeMat);
    cupOil.position.set(fx, 0.820, 2.74 + fz);
    root.add(wickCup, cupOil);

    const flame = buildRealisticFlameCluster(1.55, mats, true);
    flame.position.set(fx, 0.822, 2.74 + fz);
    flame.userData.noMerge = true;
    flameNodes.push(flame);
  }

  return { staticGroup: root, flameNodes };
}

/**
 * Builds an architectural carved teakwood & copper-roofed Newari Temple Bell Pavilion
 * replacing primitive box posts and cylinder bells.
 */
export function buildSculptedTempleBellPavilion(
  mats: StupaPbrMaterials,
): THREE.Group {
  const g = getBoudhaGateSharedCache();
  const bellGroup = new THREE.Group();
  const frameMat = mats.deepTeakWoodMat;
  const goldMat = mats.gildedCopperMat;
  const bronzeMat = mats.agedBronzeMat;

  for (const sx of [-1, 1]) {
    const stoneFoot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.24), mats.carvedBasaltMat);
    stoneFoot.position.set(sx * 0.38, 0.07, 0);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.50, 0.11), frameMat);
    post.position.set(sx * 0.38, 0.89, 0);
    post.castShadow = true;
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.26, 0.06), mats.carvedTeakWoodMat);
    brace.position.set(sx * 0.28, 1.48, 0);
    brace.rotation.z = sx * 0.72;
    bellGroup.add(stoneFoot, post, brace);
  }

  const beam = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.14, 0.18), mats.tibetanVermilionWoodMat);
  beam.position.y = 1.66;
  const capRoof = new THREE.Mesh(
    createRectangularConcavePagodaRoofGeo(0.72, 0.30, 0.42, 0.08, 0.32, 0.06, 8, 4),
    goldMat,
  );
  capRoof.position.y = 1.72;
  const capFinial = new THREE.Mesh(g.gajurBaseGeo, mats.buddhaGoldMat);
  capFinial.scale.setScalar(0.55);
  capFinial.position.y = 2.02;
  bellGroup.add(beam, capRoof, capFinial);

  const swingPivot = new THREE.Group();
  swingPivot.position.y = 1.58;
  const hanger = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 12), bronzeMat);
  hanger.position.y = -0.05;

  const bellLathe = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.01, 0.0),
        new THREE.Vector2(0.24, 0.02),
        new THREE.Vector2(0.21, 0.08),
        new THREE.Vector2(0.16, 0.22),
        new THREE.Vector2(0.14, 0.36),
        new THREE.Vector2(0.08, 0.43),
        new THREE.Vector2(0.01, 0.46),
      ],
      18,
    ),
    18,
  );
  const bellBody = new THREE.Mesh(bellLathe, mats.prayerWheelBrassMat);
  bellBody.position.y = -0.52;
  bellBody.castShadow = true;
  const bellBand = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.015, 6, 18), bronzeMat);
  bellBand.rotation.x = Math.PI * 0.5;
  bellBand.position.y = -0.44;

  const clapperPivot = new THREE.Group();
  clapperPivot.position.y = -0.44;
  const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), goldMat);
  clapper.position.y = -0.14;
  clapperPivot.add(clapper);

  swingPivot.add(hanger, bellBody, bellBand, clapperPivot);
  bellGroup.add(swingPivot);
  bellGroup.userData.bellSwingPivot = swingPivot;
  bellGroup.userData.bellClapperPivot = clapperPivot;
  return bellGroup;
}

/**
 * Builds an ultra-detailed, authentic Boudhanath Kora Thangka & Singing-Bowl Merchant Stall
 * featuring a carved granite plinth, paneled Newari teak-and-vermilion counter with Tibetan
 * brocade runner, 4-post sloped pavilion roof with exposed rafters and scalloped valance pelmet,
 * hanging Sukunda lanterns, 3 physical dowel-mounted silk Thangka scrolls, rolled scroll rack,
 * hammered singing bowls on cushions with mallets, standing Mani prayer wheels, miniature Buddha
 * & votive Chaitya riser, velvet Mala bead easel, Ghanta/Vajra set, and butter lamp.
 */
export function buildDetailedTibetanMerchantStall(
  mats: StupaPbrMaterials,
  variantIdx = 0,
): THREE.Group {
  const g = getBoudhaGateSharedCache();
  const root = new THREE.Group();

  const teak = mats.carvedTeakWoodMat;
  const deepTeak = mats.deepTeakWoodMat;
  const vermilion = mats.tibetanVermilionWoodMat;
  const frieze = mats.tibetanFriezeWoodMat;
  const gold = mats.gildedCopperMat;
  const brightGold = mats.buddhaGoldMat;
  const brass = mats.prayerWheelBrassMat;
  const bronze = mats.agedBronzeMat;
  const basalt = mats.carvedBasaltMat;
  const granite = mats.graniteCurbMat;
  const cushion = mats.crimsonBrocadeMat;
  const turq = mats.turquoiseVeinedMat;
  const coral = mats.coralNaturalMat;
  const iron = mats.wroughtIronMat;
  const bronzeCraft = mats.hammeredBronzeBowlMat;

  const flipLayout = variantIdx % 2 === 1 ? -1 : 1;

  // =========================================================================
  // 1. CARVED GRANITE PLINTH & PANELED NEWARI TEAK COUNTER (y = 0.00 .. 0.96)
  // =========================================================================
  const stonePlinth = new THREE.Mesh(
    createUvScaledBox(4.32, 0.12, 1.44, 2.2, 0.4),
    granite,
  );
  stonePlinth.position.y = 0.06;
  stonePlinth.castShadow = true;
  stonePlinth.receiveShadow = true;
  root.add(stonePlinth);

  const counterCore = new THREE.Mesh(
    createUvScaledBox(4.02, 0.76, 1.24, 2.0, 0.6),
    teak,
  );
  counterCore.position.y = 0.50;
  counterCore.castShadow = true;
  counterCore.receiveShadow = true;

  const bottomRail = new THREE.Mesh(createUvScaledBox(4.14, 0.08, 1.32, 2.0, 0.2), deepTeak);
  bottomRail.position.y = 0.16;
  const upperRail = new THREE.Mesh(createUvScaledBox(4.14, 0.08, 1.32, 2.0, 0.2), deepTeak);
  upperRail.position.y = 0.84;
  const topGoldFillet = new THREE.Mesh(new THREE.BoxGeometry(4.22, 0.028, 1.38), gold);
  topGoldFillet.position.y = 0.878;
  const tableTop = new THREE.Mesh(createUvScaledBox(4.28, 0.068, 1.44, 2.2, 0.8), teak);
  tableTop.position.y = 0.926; // Top face strictly at y = 0.960
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  root.add(counterCore, bottomRail, upperRail, topGoldFillet, tableTop);

  for (const sx of [-1.96, -0.68, 0.68, 1.96]) {
    const stile = new THREE.Mesh(createUvScaledBox(0.14, 0.72, 1.30, 0.2, 0.6), deepTeak);
    stile.position.set(sx, 0.50, 0);
    root.add(stile);
  }

  for (const zDir of [-1, 1]) {
    const zBase = zDir * 0.625;
    for (let b = -1; b <= 1; b++) {
      const bx = b * 1.32;
      const panel = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.52, 0.024), vermilion);
      panel.position.set(bx, 0.50, zBase);
      root.add(panel);

      for (const sy of [-1, 1]) {
        const trimH = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.024, 0.026), gold);
        trimH.position.set(bx, 0.50 + sy * 0.26, zBase + zDir * 0.012);
        root.add(trimH);
      }
      for (const sx of [-1, 1]) {
        const trimV = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.52, 0.026), gold);
        trimV.position.set(bx + sx * 0.53, 0.50, zBase + zDir * 0.012);
        root.add(trimV);
      }

      const rosette = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.014, 8, 22), gold);
      rosette.position.set(bx, 0.50, zBase + zDir * 0.018);
      const jewel = new THREE.Mesh(
        new THREE.SphereGeometry(0.032, 12, 10),
        (b + variantIdx) % 2 === 0 ? turq : coral,
      );
      jewel.scale.set(1, 1, 0.55);
      jewel.position.set(bx, 0.50, zBase + zDir * 0.022);
      root.add(rosette, jewel);
      for (let p = 0; p < 6; p++) {
        const pa = (p / 6) * Math.PI * 2;
        const pet = new THREE.Mesh(g.petalGeo, p % 2 === 0 ? brightGold : gold);
        pet.scale.set(0.45, 0.52, 0.42);
        pet.position.set(
          bx + Math.cos(pa) * 0.055,
          0.50 + Math.sin(pa) * 0.055,
          zBase + zDir * 0.016,
        );
        pet.rotation.z = pa - Math.PI * 0.5;
        root.add(pet);
      }
    }
  }

  for (const sx of [-1, 1]) {
    const sidePanel = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.52, 1.02), vermilion);
    sidePanel.position.set(sx * 2.02, 0.50, 0);
    const sideRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.014, 8, 22), gold);
    sideRing.rotation.y = Math.PI * 0.5;
    sideRing.position.set(sx * 2.038, 0.50, 0);
    root.add(sidePanel, sideRing);
  }

  // Woven Crimson-and-Gold Tibetan Brocade Countertop Runner + Front Hanging Skirt
  const runnerTop = new THREE.Mesh(new THREE.BoxGeometry(2.88, 0.014, 1.38), cushion);
  runnerTop.position.set(0, 0.967, 0.02); // Top face at y = 0.974
  runnerTop.receiveShadow = true;
  root.add(runnerTop);

  for (const sx of [-1, 1]) {
    const sideTrim = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.016, 1.38), gold);
    sideTrim.position.set(sx * 1.44, 0.968, 0.02);
    root.add(sideTrim);
  }
  const runnerFrontDrop = new THREE.Mesh(new THREE.BoxGeometry(2.88, 0.34, 0.018), cushion);
  runnerFrontDrop.position.set(0, 0.795, 0.728);
  const runnerHem = new THREE.Mesh(new THREE.BoxGeometry(2.90, 0.058, 0.024), frieze);
  runnerHem.position.set(0, 0.60, 0.730);
  root.add(runnerFrontDrop, runnerHem);

  for (let t = -6; t <= 6; t++) {
    const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.068, 10), brightGold);
    tassel.rotation.x = Math.PI;
    tassel.position.set(t * 0.22, 0.545, 0.732);
    root.add(tassel);
  }

  // =========================================================================
  // 2. 4-POST CARVED PAVILION TIMBER FRAME, BRACKETS & ANCHORED CANOPY ROOF
  // =========================================================================
  const frontZ = 0.56;
  const backZ = -0.56;
  const frontTopY = 2.34;
  const backTopY = 2.80;

  for (const px of [-1.92, 1.92]) {
    for (const [pz, topY] of [
      [frontZ, frontTopY],
      [backZ, backTopY],
    ] as Array<[number, number]>) {
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.24), basalt);
      shoe.position.set(px, 0.20, pz);
      const shoeRing = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.105, 0.06, 16), bronze);
      shoeRing.position.set(px, 0.30, pz);
      root.add(shoe, shoeRing);

      const lowerPost = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.72, 0.145), deepTeak);
      lowerPost.position.set(px, 0.62, pz);
      const upperLen = topY - 0.96;
      const upperPost = new THREE.Mesh(
        new THREE.CylinderGeometry(0.068, 0.074, upperLen, 16),
        vermilion,
      );
      upperPost.position.set(px, 0.96 + upperLen * 0.5, pz);
      upperPost.castShadow = true;

      // Carved decorative bronze & gold post collars + mid-shaft lotus band
      const waistRing = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.014, 10, 20), gold);
      waistRing.rotation.x = Math.PI * 0.5;
      waistRing.position.set(px, 1.00, pz);

      const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.011, 8, 20), bronze);
      midRing.rotation.x = Math.PI * 0.5;
      midRing.position.set(px, 0.96 + upperLen * 0.48, pz);

      const upperRing = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.013, 10, 20), gold);
      upperRing.rotation.x = Math.PI * 0.5;
      upperRing.position.set(px, topY - 0.14, pz);

      const corbelX = new THREE.Mesh(createUvScaledBox(0.42, 0.09, 0.17, 0.4, 0.2), teak);
      corbelX.position.set(px, topY - 0.04, pz);
      const corbelZ = new THREE.Mesh(createUvScaledBox(0.17, 0.08, 0.44, 0.2, 0.4), vermilion);
      corbelZ.position.set(px, topY - 0.10, pz);

      root.add(lowerPost, upperPost, waistRing, midRing, upperRing, corbelX, corbelZ);
    }

    const tieMidY = (frontTopY + backTopY) * 0.5 - 0.14;
    const tieLen = frontZ - backZ;
    const sideTie = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, tieLen), deepTeak);
    sideTie.position.set(px, tieMidY, 0);
    sideTie.rotation.x = Math.atan2(backTopY - frontTopY, tieLen);
    root.add(sideTie);
  }

  const frontPurlin = new THREE.Mesh(createUvScaledBox(4.44, 0.11, 0.12, 2.2, 0.2), teak);
  frontPurlin.position.set(0, frontTopY, frontZ);
  frontPurlin.castShadow = true;

  const backPurlin = new THREE.Mesh(createUvScaledBox(4.44, 0.11, 0.12, 2.2, 0.2), teak);
  backPurlin.position.set(0, backTopY, backZ);
  backPurlin.castShadow = true;
  root.add(frontPurlin, backPurlin);

  const slopeAngle = Math.atan2(backTopY - frontTopY, frontZ - backZ);
  const roofPivot = new THREE.Group();
  roofPivot.position.set(0, (frontTopY + backTopY) * 0.5 + 0.065, 0);
  roofPivot.rotation.x = slopeAngle;

  for (let r = -3; r <= 3; r++) {
    const rx = r * 0.64;
    const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.085, 2.22), deepTeak);
    rafter.position.set(rx, 0, 0.12);
    rafter.castShadow = true;
    const rafterCap = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.094, 0.024), gold);
    rafterCap.position.set(rx, 0, 1.24);
    roofPivot.add(rafter, rafterCap);
  }

  for (const bz of [-0.68, 0.14, 0.92]) {
    const batten = new THREE.Mesh(new THREE.BoxGeometry(4.48, 0.036, 0.055), teak);
    batten.position.set(0, 0.056, bz);
    roofPivot.add(batten);
  }

  const canopyLiner = new THREE.Mesh(new THREE.BoxGeometry(4.52, 0.022, 2.22), cushion);
  canopyLiner.position.set(0, 0.082, 0.12);

  const canopyTop = new THREE.Mesh(
    createUvScaledBox(4.56, 0.042, 2.26, 2.0, 1.0),
    mats.pleatedBannerClothMat,
  );
  canopyTop.position.set(0, 0.112, 0.12);
  canopyTop.castShadow = true;
  canopyTop.receiveShadow = true;

  const ridgeCap = new THREE.Mesh(new THREE.BoxGeometry(4.58, 0.052, 0.085), gold);
  ridgeCap.position.set(0, 0.126, -0.99);
  const frontEaveTrim = new THREE.Mesh(new THREE.BoxGeometry(4.58, 0.044, 0.048), frieze);
  frontEaveTrim.position.set(0, 0.105, 1.25);
  roofPivot.add(canopyLiner, canopyTop, ridgeCap, frontEaveTrim);

  for (const sx of [-1, 1]) {
    const barge = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.075, 2.26), deepTeak);
    barge.position.set(sx * 2.28, 0.098, 0.12);
    roofPivot.add(barge);
  }
  root.add(roofPivot);

  const eaveWorldZ = 1.14;
  const eaveWorldY = 2.635 - eaveWorldZ * Math.tan(slopeAngle);
  const frontPelmet = new THREE.Mesh(
    createUvScaledBox(4.56, 0.17, 0.020, 3.0, 1.0),
    mats.pleatedBannerClothMat,
  );
  frontPelmet.position.set(0, eaveWorldY - 0.06, eaveWorldZ);
  const pelmetHem = new THREE.Mesh(new THREE.BoxGeometry(4.56, 0.028, 0.024), gold);
  pelmetHem.position.set(0, eaveWorldY - 0.15, eaveWorldZ);
  root.add(frontPelmet, pelmetHem);

  for (let i = -7; i <= 7; i++) {
    const drop = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.048, 10), brightGold);
    drop.rotation.x = Math.PI;
    drop.position.set(i * 0.29, eaveWorldY - 0.185, eaveWorldZ);
    root.add(drop);
  }

  // Twin Detailed Hanging Temple Lanterns + Pleated Five-Color Silk Streamer Banners
  for (const sx of [-1, 1]) {
    const lx = sx * 2.10;
    const lz = 0.96;
    const hookY = 2.635 - lz * Math.tan(slopeAngle) - 0.015;

    const lantern = buildGateHangingLantern(0.18, mats);
    lantern.scale.setScalar(0.76);
    lantern.position.set(lx, hookY, lz);
    root.add(lantern);

    // Ornate 3D Sinuous Pleated Five-Color Silk Streamer Banner mounted on gilt arm
    const bannerWrap = new THREE.Group();
    bannerWrap.position.set(sx * 2.02, 2.20, frontZ + 0.04);

    // Bracket arm & ring connecting cleanly into post top collar
    const hangerArm = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.20, 12), bronze);
    hangerArm.rotation.z = Math.PI * 0.5;
    hangerArm.position.set(-sx * 0.02, 0.02, 0);
    const topRod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.21, 14), gold);
    topRod.rotation.z = Math.PI * 0.5;
    for (const kx of [-0.11, 0.11]) {
      const endKnob = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 10), brightGold);
      endKnob.position.set(kx, 0, 0);
      bannerWrap.add(endKnob);
    }

    // Crimson brocade top collar hood
    const hoodBox = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.065, 0.026), cushion);
    hoodBox.position.set(0, -0.04, 0);

    // 3D pleated silk cloth mesh
    const silkCloth = new THREE.Mesh(g.pleatedBannerGeo, mats.pleatedBannerClothMat);
    silkCloth.position.set(0, -0.49, 0);
    silkCloth.rotation.z = -sx * 0.018;

    // Lower weighted gilt stabilizer rod & 3 silk tassels
    const botRod = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.185, 12), bronze);
    botRod.rotation.z = Math.PI * 0.5;
    botRod.position.set(0, -0.89, 0);
    for (let tx = -1; tx <= 1; tx++) {
      const tCap = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.010, 0.014, 10), brightGold);
      tCap.position.set(tx * 0.056, -0.925, 0);
      const tCord = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.056, 10), cushion);
      tCord.position.set(tx * 0.056, -0.96, 0);
      bannerWrap.add(tCap, tCord);
    }

    bannerWrap.add(hangerArm, topRod, hoodBox, silkCloth, botRod);
    root.add(bannerWrap);
  }

  // =========================================================================
  // 3. REAR GALLERY DISPLAY ROD & 3 PHYSICAL FRAMED THANGKA SCROLLS
  // =========================================================================
  const rackZ = -0.45;
  const rackBarY = 2.48;
  const rackBar = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 3.88, 16), deepTeak);
  rackBar.rotation.z = Math.PI * 0.5;
  rackBar.position.set(0, rackBarY, rackZ);
  const lowerSteadyBar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 3.80, 14), teak);
  lowerSteadyBar.rotation.z = Math.PI * 0.5;
  lowerSteadyBar.position.set(0, 1.12, rackZ - 0.03);
  root.add(rackBar, lowerSteadyBar);

  for (const sx of [-1, 1]) {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.14), iron);
    bracket.position.set(sx * 1.92, rackBarY, -0.50);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), brightGold);
    finial.position.set(sx * 1.98, rackBarY, rackZ);
    root.add(bracket, finial);
  }

  const buildFramedThangkaScroll = (
    tw: number,
    th: number,
    cx: number,
    cy: number,
    cz: number,
    yaw = 0,
  ) => {
    const sg = new THREE.Group();
    sg.position.set(cx, cy, cz);
    sg.rotation.y = yaw;

    const backing = new THREE.Mesh(new THREE.BoxGeometry(tw, th, 0.016), deepTeak);
    const silkFace = new THREE.Mesh(new THREE.PlaneGeometry(tw - 0.02, th - 0.02), mats.thangkaArtMat);
    silkFace.position.z = 0.010;
    sg.add(backing, silkFace);

    for (const sy of [-1, 1]) {
      const dy = sy * (th * 0.5 + 0.018);
      const dowel = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, tw + 0.14, 14), gold);
      dowel.rotation.z = Math.PI * 0.5;
      dowel.position.set(0, dy, 0.004);
      sg.add(dowel);

      for (const sx of [-1, 1]) {
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), brightGold);
        knob.position.set(sx * (tw * 0.5 + 0.075), dy, 0.004);
        sg.add(knob);
      }
    }

    const cordTopY = rackBarY - cy;
    const cordBotY = th * 0.5 + 0.022;
    const cordSpanY = Math.max(0.10, cordTopY - cordBotY);
    const cordLen = Math.hypot(tw * 0.34, cordSpanY);
    for (const sx of [-1, 1]) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, cordLen, 8), cushion);
      cord.position.set(sx * tw * 0.19, cordBotY + cordSpanY * 0.5, 0.004);
      cord.rotation.z = sx * Math.atan2(tw * 0.34, cordSpanY);
      const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.065, 10), brightGold);
      tassel.rotation.x = Math.PI;
      tassel.position.set(sx * (tw * 0.44), -th * 0.5 - 0.055, 0.004);
      sg.add(cord, tassel);
    }
    return sg;
  };

  root.add(
    buildFramedThangkaScroll(0.96, 1.32, 0.0, 1.68, rackZ + 0.02, 0),
    buildFramedThangkaScroll(0.72, 1.06, -1.16, 1.78, rackZ + 0.05, 0.08),
    buildFramedThangkaScroll(0.72, 1.06, 1.16, 1.78, rackZ + 0.05, -0.08),
  );

  // Carved Staved Rosewood Scroll Jar with Brass Barrel Hoops, Lion Ring Bosses & Silk-Tied Rolls
  const counterY = 0.960;
  const runnerY = 0.974;
  const basketX = flipLayout * 1.68;
  const basketZ = -0.14;
  const scrollJar = new THREE.Group();
  scrollJar.position.set(basketX, counterY, basketZ);

  const jarFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.155, 0.036, 32), teak);
  jarFoot.position.y = 0.018;
  const jarBody = new THREE.Mesh(new THREE.CylinderGeometry(0.162, 0.132, 0.31, 32), deepTeak);
  jarBody.position.y = 0.175;
  jarBody.castShadow = true;
  const jarInnerWell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.144, 0.144, 0.012, 24),
    mats.carvedBasaltMat,
  );
  jarInnerWell.position.y = 0.324;

  // Molded gilt upper lip + twin riveted bronze barrel hoops
  const bucketRim = new THREE.Mesh(new THREE.TorusGeometry(0.162, 0.014, 12, 32), bronzeCraft);
  bucketRim.rotation.x = Math.PI * 0.5;
  bucketRim.position.y = 0.332;
  for (const hy of [0.10, 0.25]) {
    const hr = 0.136 + ((hy - 0.02) / 0.31) * 0.026;
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(hr, 0.008, 10, 32), bronze);
    hoop.rotation.x = Math.PI * 0.5;
    hoop.position.y = hy;
    scrollJar.add(hoop);
  }
  // 12 vertical carved stave ribs around jar exterior + twin bronze ring handles
  for (let s = 0; s < 12; s++) {
    const a = (s / 12) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.29, 0.010), teak);
    rib.position.set(Math.cos(a) * 0.146, 0.175, Math.sin(a) * 0.146);
    rib.rotation.y = -a;
    rib.rotation.z = -0.09;
    scrollJar.add(rib);
  }
  for (const hx of [-1, 1]) {
    const plate = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), bronzeCraft);
    plate.scale.set(0.45, 1.0, 1.0);
    plate.position.set(hx * 0.156, 0.22, 0);
    const ringH = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0045, 8, 18), brightGold);
    ringH.rotation.y = Math.PI * 0.5;
    ringH.position.set(hx * 0.164, 0.198, 0);
    scrollJar.add(plate, ringH);
  }
  scrollJar.add(jarFoot, jarBody, jarInnerWell, bucketRim);

  // 4 rolled Thangkas tied snugly with silk sashes & turned ivory/brass roller knobs (ZERO floating rings!)
  const parchmentMat = mats.whiteStuccoMat;
  for (let r = 0; r < 4; r++) {
    const rollWrap = new THREE.Group();
    const rx = ((r % 2) - 0.5) * 0.11;
    const rz = (Math.floor(r / 2) - 0.5) * 0.11;
    const rollLen = 0.58 + (r % 2) * 0.10;

    rollWrap.position.set(rx, 0.12, rz);
    rollWrap.rotation.z = -rx * 0.72;
    rollWrap.rotation.x = rz * 0.72;

    const rollCloth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.034, 0.034, rollLen, 20),
      r % 2 === 0 ? cushion : mats.pleatedBannerClothMat,
    );
    rollCloth.position.y = rollLen * 0.5;
    rollCloth.castShadow = true;

    // Rolled parchment spiral core & turned wooden/gilt roller rod emerging from top
    const parchmentEnd = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, rollLen + 0.014, 16),
      parchmentMat,
    );
    parchmentEnd.position.y = rollLen * 0.5;
    const centerAxle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0085, 0.0085, rollLen + 0.075, 12),
      teak,
    );
    centerAxle.position.y = rollLen * 0.5 + 0.015;
    const topEndKnob = new THREE.Mesh(new THREE.SphereGeometry(0.013, 12, 10), brightGold);
    topEndKnob.position.y = rollLen + 0.056;

    // Snug tied silk ribbon collar (no air gap!) + bow knot + hanging ribbon tails
    const sashY = rollLen * 0.70;
    const ribbonCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0358, 0.0358, 0.022, 20),
      r % 2 === 0 ? brightGold : cushion,
    );
    ribbonCollar.position.y = sashY;
    const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8), brightGold);
    bowKnot.position.set(0, sashY, 0.036);
    for (const bx of [-1, 1]) {
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.075, 0.004), brightGold);
      tail.position.set(bx * 0.012, sashY - 0.035, 0.036);
      tail.rotation.z = bx * 0.22;
      tail.rotation.x = -0.10;
      rollWrap.add(tail);
    }

    rollWrap.add(rollCloth, parchmentEnd, centerAxle, topEndKnob, ribbonCollar, bowKnot);
    scrollJar.add(rollWrap);
  }
  root.add(scrollJar);

  // =========================================================================
  // 4. COUNTERTOP ARTISAN MERCHANDISE (SEATED FLUSH ON y = 0.960 / 0.974)
  // =========================================================================

  // A. Two-Stepped Carved Teak Riser Shelf with Miniature Buddha, Votive Chaitya & Detailed Mani Wheels
  const riserX = -flipLayout * 0.98;
  const riserZ = 0.04;
  const riserStep1 = new THREE.Mesh(createUvScaledBox(1.18, 0.11, 0.38, 0.8, 0.2), teak);
  riserStep1.position.set(riserX, runnerY + 0.055, riserZ);
  const riserStep2 = new THREE.Mesh(createUvScaledBox(0.76, 0.12, 0.24, 0.5, 0.2), vermilion);
  riserStep2.position.set(riserX, runnerY + 0.17, riserZ - 0.05);
  const riserTrim = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.018, 0.25), gold);
  riserTrim.position.set(riserX, runnerY + 0.23, riserZ - 0.05);
  root.add(riserStep1, riserStep2, riserTrim);

  const miniBuddha = buildSculptedDhyaniBuddha(mats, {
    scale: 0.44,
    reliefFlattenZ: 0.92,
    includePrabhamandala: false,
  });
  miniBuddha.position.set(riserX - flipLayout * 0.16, runnerY + 0.239, riserZ - 0.05);
  root.add(miniBuddha);

  const chaityaX = riserX + flipLayout * 0.19;
  const chaityaPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.18), bronze);
  chaityaPlinth.position.set(chaityaX, runnerY + 0.259, riserZ - 0.05);
  const chaityaDome = new THREE.Mesh(g.chaityaDomeGeo, brightGold);
  chaityaDome.scale.setScalar(0.22);
  chaityaDome.position.set(chaityaX, runnerY + 0.278, riserZ - 0.05);
  const chaityaSpire = buildTibetanGoldenGajur(0.14, 0.032, brightGold, bronze, turq);
  chaityaSpire.position.set(chaityaX, runnerY + 0.375, riserZ - 0.05);
  root.add(chaityaPlinth, chaityaDome, chaityaSpire);

  // Pair of Hyper-Detailed Table Prayer Wheels (Turned Rosewood Handle, Engraved Mantra Drum,
  // Lotus Pearl Collars, Multi-Tier Crown & Linked Brass Counterweight Chain)
  for (const wOffset of [-0.46, 0.46]) {
    const mw = new THREE.Group();
    mw.position.set(riserX + wOffset, runnerY + 0.11, riserZ + 0.06);

    // Stepped carved rosewood & bronze foot seated flush at y = 0
    const footWood = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.064, 0.022, 24), deepTeak);
    footWood.position.y = 0.011;
    const footCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.044, 0.014, 24), bronzeCraft);
    footCollar.position.y = 0.028;

    // Turned rosewood baluster grip handle + brass ferrule rings
    const handle = new THREE.Mesh(g.wheelHandleGeo, teak);
    handle.position.y = 0.032;
    const gripFerrule = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.004, 8, 18), bronzeCraft);
    gripFerrule.rotation.x = Math.PI * 0.5;
    gripFerrule.position.y = 0.162;

    // Engraved brass drum bearing Om Mani Padme Hum script + beaded pearl rings
    const drum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.048, 0.096, 32),
      mats.engravedManiBrassMat,
    );
    drum.position.y = 0.226;
    const botPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.053, 0.048, 0.012, 32), bronzeCraft);
    botPlate.position.y = 0.176;

    // 14 embossed gold pearl beads around top & bottom collars of drum
    for (const py of [0.180, 0.272]) {
      for (let b = 0; b < 14; b++) {
        const a = (b / 14) * Math.PI * 2;
        const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 8, 6), brightGold);
        pearl.position.set(Math.cos(a) * 0.051, py, Math.sin(a) * 0.051);
        mw.add(pearl);
      }
    }

    // Multi-tier sculpted conical lotus crown & Kalash bud finial
    const crown = new THREE.Mesh(g.wheelCrownGeo, bronzeCraft);
    crown.position.y = 0.274;
    const apexJewel = new THREE.Mesh(new THREE.SphereGeometry(0.007, 10, 8), turq);
    apexJewel.position.y = 0.362;

    // Brass eyelet loop on drum shoulder + 3 vertical brass chain links + teardrop counterweight
    const eyelet = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0025, 8, 14), brightGold);
    eyelet.position.set(0.054, 0.246, 0);
    for (let c = 0; c < 3; c++) {
      const link = new THREE.Mesh(new THREE.TorusGeometry(0.0065, 0.0018, 6, 12), brightGold);
      link.scale.set(0.65, 1.35, 0.65);
      link.position.set(0.060, 0.232 - c * 0.013, 0);
      if (c % 2 === 1) link.rotation.y = Math.PI * 0.5;
      mw.add(link);
    }
    const weight = new THREE.Mesh(g.wheelCounterweightGeo, bronzeCraft);
    weight.position.set(0.060, 0.178, 0);

    mw.add(footWood, footCollar, handle, gripFerrule, drum, botPlate, crown, apexJewel, eyelet, weight);
    root.add(mw);
  }

  // B. Graduated Hand-Hammered Tibetan Singing Bowls + Quilted Brocade Cushions + Suede Mallets
  const bowlClusterX = flipLayout * 0.42;
  const bowlSpecs: Array<{
    dx: number;
    dz: number;
    radius: number;
    mat: THREE.Material;
    strikerAngle?: number;
  }> = [
    { dx: 0.0, dz: 0.12, radius: 0.22, mat: bronzeCraft, strikerAngle: 0.32 },
    { dx: flipLayout * 0.48, dz: 0.20, radius: 0.165, mat: mats.engravedManiBrassMat, strikerAngle: -0.45 },
    { dx: flipLayout * 0.34, dz: -0.14, radius: 0.13, mat: bronzeCraft },
    { dx: -flipLayout * 0.38, dz: 0.24, radius: 0.105, mat: brightGold, strikerAngle: 0.65 },
  ];

  for (const bs of bowlSpecs) {
    const bx = bowlClusterX + bs.dx;
    const bz = bs.dz;
    const isOnRunner = Math.abs(bx) <= 1.42;
    const baseSurfaceY = isOnRunner ? runnerY : counterY;

    // Plump quilted crimson brocade ring cushion + corded radial gold pleats + center button pad
    const cushionGroup = new THREE.Group();
    cushionGroup.position.set(bx, baseSurfaceY, bz);

    const cushionRing = new THREE.Mesh(
      new THREE.TorusGeometry(bs.radius * 0.55, bs.radius * 0.145, 16, 36),
      cushion,
    );
    cushionRing.rotation.x = Math.PI * 0.5;
    cushionRing.position.y = bs.radius * 0.135;
    cushionGroup.add(cushionRing);

    const centerPad = new THREE.Mesh(
      new THREE.CylinderGeometry(bs.radius * 0.46, bs.radius * 0.48, bs.radius * 0.14, 24),
      cushion,
    );
    centerPad.position.y = bs.radius * 0.075;
    cushionGroup.add(centerPad);

    for (let q = 0; q < 10; q++) {
      const qa = (q / 10) * Math.PI * 2;
      const cord = new THREE.Mesh(
        new THREE.TorusGeometry(bs.radius * 0.15, bs.radius * 0.016, 6, 14),
        brightGold,
      );
      cord.position.set(
        Math.cos(qa) * bs.radius * 0.55,
        bs.radius * 0.135,
        Math.sin(qa) * bs.radius * 0.55,
      );
      cord.rotation.y = -qa;
      cushionGroup.add(cord);
    }
    for (let t = 0; t < 4; t++) {
      const ta = (t / 4) * Math.PI * 2 + Math.PI * 0.25;
      const cTassel = new THREE.Mesh(
        new THREE.ConeGeometry(bs.radius * 0.055, bs.radius * 0.16, 8),
        brightGold,
      );
      cTassel.rotation.z = -Math.cos(ta) * 1.15;
      cTassel.rotation.x = Math.sin(ta) * 1.15;
      cTassel.position.set(
        Math.cos(ta) * bs.radius * 0.73,
        bs.radius * 0.08,
        Math.sin(ta) * bs.radius * 0.73,
      );
      cushionGroup.add(cTassel);
    }
    root.add(cushionGroup);

    // High-resolution 44-segment hand-hammered singing bowl seated cleanly into cushion (NO oval stretching!)
    const bowl = new THREE.Mesh(g.singingBowlGeo, bs.mat);
    bowl.scale.setScalar(bs.radius);
    bowl.position.set(bx, baseSurfaceY + bs.radius * 0.09, bz);
    bowl.castShadow = true;
    root.add(bowl);

    // Inner engraved dharma center medallion on large bowls
    const innerDisc = new THREE.Mesh(
      new THREE.RingGeometry(bs.radius * 0.14, bs.radius * 0.24, 24),
      brightGold,
    );
    innerDisc.rotation.x = -Math.PI * 0.5;
    innerDisc.position.set(bx, baseSurfaceY + bs.radius * 0.184, bz);
    root.add(innerDisc);

    // 2-Piece Rosewood & Cognac Suede Mallet resting cleanly beside bowl on notched teak cradle (ZERO clipping!)
    if (bs.strikerAngle !== undefined) {
      const malletGroup = new THREE.Group();
      const offsetDist = bs.radius + 0.068;
      malletGroup.position.set(
        bx + Math.sin(bs.strikerAngle) * offsetDist * 0.65,
        baseSurfaceY,
        bz + Math.cos(bs.strikerAngle) * offsetDist,
      );
      malletGroup.rotation.y = bs.strikerAngle + Math.PI * 0.15;

      // Tiny notched teak mallet rest block seated flush on counter/runner
      const restBlock = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.016, 0.026), deepTeak);
      restBlock.position.set(-0.02, 0.008, 0);

      // Horizontal rosewood handle + suede-wrapped striker barrel resting neatly at y = 0.028
      const malletBody = new THREE.Group();
      malletBody.position.set(-0.115, 0.028, 0);
      malletBody.rotation.z = -Math.PI * 0.5;
      malletBody.scale.setScalar(0.82);
      const handleMesh = new THREE.Mesh(g.strikerWoodHandleGeo, teak);
      const suedeMesh = new THREE.Mesh(g.strikerSuedeWrapGeo, mats.suedeLeatherMat);
      const brassFerrule = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.017, 0.010, 18), brightGold);
      brassFerrule.position.y = 0.186;
      malletBody.add(handleMesh, suedeMesh, brassFerrule);

      malletGroup.add(restBlock, malletBody);
      root.add(malletGroup);
    }
  }

  // C. Ritual Bronze Ghanta Bell & 5-Pronged Dorje (Vajra) on Brass-Rimmed Brocade Tray
  const ritualX = -flipLayout * 0.34;
  const ritualZ = 0.48;
  const ritualGroup = new THREE.Group();
  ritualGroup.position.set(ritualX, runnerY, ritualZ);

  const ritualTray = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.020, 0.24), deepTeak);
  ritualTray.position.y = 0.010;
  for (const rz of [-0.115, 0.115]) {
    const lipH = new THREE.Mesh(new THREE.BoxGeometry(0.424, 0.012, 0.012), bronzeCraft);
    lipH.position.set(0, 0.024, rz);
    ritualGroup.add(lipH);
  }
  for (const rx of [-0.205, 0.205]) {
    const lipV = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.24), bronzeCraft);
    lipV.position.set(rx, 0.024, 0);
    ritualGroup.add(lipV);
  }
  const ritualPad = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.012, 0.19), cushion);
  ritualPad.position.y = 0.024;
  ritualGroup.add(ritualTray, ritualPad);

  // Detailed Tibetan Ghanta Bell (36-seg skirt + 8 embossed petals + inner clapper + vase handle + vajra crown)
  const ghantaGroup = new THREE.Group();
  ghantaGroup.position.set(-0.088, 0.030, 0);
  const bellSkirt = new THREE.Mesh(g.ghantaBellGeo, bronzeCraft);
  const innerClapperRod = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.075, 8), bronze);
  innerClapperRod.position.y = 0.056;
  const innerClapperBall = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), brightGold);
  innerClapperBall.position.y = 0.022;
  for (let p = 0; p < 8; p++) {
    const pa = (p / 8) * Math.PI * 2;
    const pet = new THREE.Mesh(g.petalGeo, brightGold);
    pet.scale.set(0.14, 0.18, 0.14);
    pet.position.set(Math.cos(pa) * 0.044, 0.072, Math.sin(pa) * 0.044);
    pet.rotation.y = -pa + Math.PI * 0.5;
    pet.rotation.x = 0.35;
    ghantaGroup.add(pet);
  }
  const handleBaseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.019, 0.018, 16), brightGold);
  handleBaseCollar.position.y = 0.126;
  const handleVase = new THREE.Mesh(new THREE.SphereGeometry(0.017, 16, 12), gold);
  handleVase.scale.set(0.85, 1.35, 0.85);
  handleVase.position.y = 0.152;
  const handleNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.012, 0.028, 14), bronzeCraft);
  handleNeck.position.y = 0.180;
  // Miniature 4-prong half-vajra handle crown + top loop
  for (let vp = 0; vp < 4; vp++) {
    const va = (vp / 4) * Math.PI * 2;
    const prong = new THREE.Mesh(g.dorjeProngGeo, brightGold);
    prong.scale.setScalar(0.52);
    prong.rotation.order = 'YXZ';
    prong.rotation.set(0, va, Math.PI * 0.5);
    prong.position.y = 0.194;
    ghantaGroup.add(prong);
  }
  const crownTip = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0036, 8, 16), brightGold);
  crownTip.position.y = 0.228;
  ghantaGroup.add(bellSkirt, innerClapperRod, innerClapperBall, handleBaseCollar, handleVase, handleNeck, crownTip);
  ritualGroup.add(ghantaGroup);

  // Authentic 5-Pronged Tibetan Dorje / Vajra resting horizontally on pad
  const dorjeGroup = new THREE.Group();
  dorjeGroup.position.set(0.088, 0.050, 0.005);
  dorjeGroup.rotation.y = 0.28;

  const dorjeCenter = new THREE.Mesh(new THREE.SphereGeometry(0.017, 16, 12), bronzeCraft);
  const centerBelt = new THREE.Mesh(new THREE.TorusGeometry(0.0175, 0.0028, 8, 20), brightGold);
  centerBelt.rotation.y = Math.PI * 0.5;
  dorjeGroup.add(dorjeCenter, centerBelt);

  // Both symmetrical ends (central tapered spear + 4 curved outer prongs + lotus calyx ring)
  for (const dir of [-1, 1]) {
    const calyxBase = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.009, 0.010, 16), gold);
    calyxBase.rotation.z = -dir * Math.PI * 0.5;
    calyxBase.position.x = dir * 0.021;

    const beadCollar = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.003, 8, 18), brightGold);
    beadCollar.rotation.y = Math.PI * 0.5;
    beadCollar.position.x = dir * 0.027;

    const innerShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0042, 0.062, 12), brightGold);
    innerShaft.rotation.z = -dir * Math.PI * 0.5;
    innerShaft.position.x = dir * 0.056;

    const endTip = new THREE.Mesh(new THREE.ConeGeometry(0.0045, 0.018, 12), brightGold);
    endTip.rotation.z = -dir * Math.PI * 0.5;
    endTip.position.x = dir * 0.090;

    dorjeGroup.add(calyxBase, beadCollar, innerShaft, endTip);

    for (let p = 0; p < 4; p++) {
      const pa = (p / 4) * Math.PI * 2 + Math.PI * 0.25;
      const prong = new THREE.Mesh(g.dorjeProngGeo, bronzeCraft);
      if (dir === -1) {
        prong.rotation.y = Math.PI;
        prong.rotation.x = pa;
      } else {
        prong.rotation.x = pa;
      }
      prong.position.x = dir * 0.028;
      dorjeGroup.add(prong);
    }
  }
  ritualGroup.add(dorjeGroup);
  root.add(ritualGroup);

  // D. Brass-Framed Velvet Mala Display Easel with Twin Hanging Knotted 32-Bead Turquoise & Coral Malas
  const easelX = flipLayout * 1.48;
  const easelZ = 0.34;
  const easelWrap = new THREE.Group();
  easelWrap.position.set(easelX, counterY, easelZ);
  easelWrap.rotation.y = -flipLayout * 0.32;

  const easelLeg = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.27, 0.036), deepTeak);
  easelLeg.position.set(0, 0.125, -0.098);
  easelLeg.rotation.x = 0.44;
  const easelBoard = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.39, 0.022), deepTeak);
  easelBoard.position.set(0, 0.175, 0);
  easelBoard.rotation.x = -0.40;
  const easelVelvet = new THREE.Mesh(new THREE.BoxGeometry(0.305, 0.345, 0.026), cushion);
  easelVelvet.position.set(0, 0.175, 0.003);
  easelVelvet.rotation.x = -0.40;
  easelWrap.add(easelLeg, easelBoard, easelVelvet);

  const malaHolder = new THREE.Group();
  malaHolder.position.set(0, 0.175, 0.017);
  malaHolder.rotation.x = -0.40;

  // Raised gilt bezel border on velvet board
  for (const sy of [-0.176, 0.176]) {
    const fH = new THREE.Mesh(new THREE.BoxGeometry(0.325, 0.012, 0.010), bronzeCraft);
    fH.position.set(0, sy, 0.002);
    malaHolder.add(fH);
  }
  for (const sx of [-0.156, 0.156]) {
    const fV = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.36, 0.010), bronzeCraft);
    fV.position.set(sx, 0, 0.002);
    malaHolder.add(fV);
  }

  for (const [mIdx, beadMat, spacerMat, offsetX] of [
    [0, turq, coral, -0.072],
    [1, coral, turq, 0.072],
  ] as Array<[number, THREE.Material, THREE.Material, number]>) {
    // Brass hanging display peg at top of board
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0055, 0.026, 10), brightGold);
    peg.rotation.x = Math.PI * 0.5;
    peg.position.set(offsetX, 0.125, 0.012);
    const pegCap = new THREE.Mesh(new THREE.SphereGeometry(0.007, 10, 8), brightGold);
    pegCap.position.set(offsetX, 0.125, 0.024);
    malaHolder.add(peg, pegCap);

    // Build smooth closed teardrop catenary path draping naturally from peg to Guru bead
    const loopPts: THREE.Vector3[] = [];
    const totalPts = 36;
    for (let i = 0; i < totalPts; i++) {
      const a = (i / totalPts) * Math.PI * 2;
      const pinchTop = 0.65 + 0.35 * (1.0 - Math.sin(a) * 0.55);
      const px = offsetX + Math.cos(a) * 0.048 * pinchTop;
      const py = 0.015 + Math.sin(a) * 0.110;
      loopPts.push(new THREE.Vector3(px, py, 0.009));
    }
    const malaCurve = new THREE.CatmullRomCurve3(loopPts, true);

    // Continuous braided crimson/gold silk cord linking all beads physically
    const cordGeo = new THREE.TubeGeometry(malaCurve, 56, 0.0022, 6, true);
    const cordMesh = new THREE.Mesh(cordGeo, mIdx === 0 ? brightGold : cushion);
    malaHolder.add(cordMesh);

    // 32 tightly kissing beads along the curve + filigree brass/gemstone marker beads every 8th slot
    const beadCount = 32;
    for (let b = 0; b < beadCount; b++) {
      const t = b / beadCount;
      const pt = malaCurve.getPointAt(t);
      const isBottomSlot = Math.abs(t - 0.75) < 0.032; // Guru stupa occupies bottom apex
      if (isBottomSlot) continue;

      const isMarker = b % 8 === 0;
      const beadR = isMarker ? 0.0102 : 0.0094;
      const bead = new THREE.Mesh(
        new THREE.SphereGeometry(beadR, 12, 10),
        isMarker ? spacerMat : beadMat,
      );
      bead.position.copy(pt);
      malaHolder.add(bead);

      if (isMarker) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0098, 0.0018, 6, 12), brightGold);
        ring.position.copy(pt);
        malaHolder.add(ring);
      }
    }

    // 3-tier brass Guru stupa bead at bottom apex (y = 0.015 - 0.110 = -0.095) + twin silk tassels
    const guruPos = malaCurve.getPointAt(0.75);
    const guruCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.012, 0.010, 12), brightGold);
    guruCollar.position.set(guruPos.x, guruPos.y + 0.004, guruPos.z);
    const guruSphere = new THREE.Mesh(new THREE.SphereGeometry(0.014, 14, 10), bronzeCraft);
    guruSphere.position.set(guruPos.x, guruPos.y - 0.008, guruPos.z);
    const guruCap = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.014, 12), brightGold);
    guruCap.rotation.x = Math.PI;
    guruCap.position.set(guruPos.x, guruPos.y - 0.022, guruPos.z);
    malaHolder.add(guruCollar, guruSphere, guruCap);

    for (const tx of [-1, 1]) {
      const bellCap = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.008, 10), brightGold);
      bellCap.position.set(guruPos.x + tx * 0.009, guruPos.y - 0.032, guruPos.z);
      const tassel = new THREE.Mesh(
        new THREE.ConeGeometry(0.009, 0.036, 10),
        mIdx === 0 ? cushion : brightGold,
      );
      tassel.position.set(guruPos.x + tx * 0.011, guruPos.y - 0.052, guruPos.z);
      tassel.rotation.z = tx * 0.14;
      malaHolder.add(bellCap, tassel);
    }
  }
  easelWrap.add(malaHolder);
  root.add(easelWrap);

  // E. Detailed Choeme Brass Butter Lamp (Melted Ghee, Wick & Realistic Multi-Layer Fire)
  //    + Carved Boat Incense Burner (Dhup-dan) with Pale Ash Bed, Cherry Ember & Smoke Wisps
  const lampX = -flipLayout * 1.66;
  const lampZ = 0.38;
  const butterLamp = new THREE.Mesh(g.choemeLampGeo, bronzeCraft);
  butterLamp.position.set(lampX, counterY, lampZ);
  butterLamp.castShadow = true;

  // Golden melted clarified butter oil surface disc nested inside goblet
  const gheePool = new THREE.Mesh(
    new THREE.CylinderGeometry(0.054, 0.048, 0.008, 28),
    mats.meltedGheeMat,
  );
  gheePool.position.set(lampX, counterY + 0.145, lampZ);

  const lampFlame = buildRealisticFlameCluster(1.05, mats, true);
  lampFlame.position.set(lampX, counterY + 0.149, lampZ);

  // Carved bronze & teak boat-shaped incense holder seated cleanly on 4 brass bun feet
  const burnerGroup = new THREE.Group();
  burnerGroup.position.set(lampX + flipLayout * 0.24, counterY, lampZ + 0.11);
  burnerGroup.rotation.y = flipLayout * 0.22;

  for (const fx of [-0.085, 0.085]) {
    for (const fz of [-0.020, 0.020]) {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 8, 6), brightGold);
      foot.position.set(fx, 0.005, fz);
      burnerGroup.add(foot);
    }
  }

  const boatHull = new THREE.Mesh(g.incenseBoatGeo, bronzeCraft);
  boatHull.position.y = 0.006;
  boatHull.castShadow = true;
  // Recessed ash trough & sculpted pale grey ash mound
  const ashBed = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.20, 12), mats.incenseAshMat);
  ashBed.rotation.z = Math.PI * 0.5;
  ashBed.scale.set(0.35, 1.0, 0.85);
  ashBed.position.set(0, 0.030, 0);

  // Lotus incense stick nozzle at one end + two thin realistic sandalwood incense sticks
  const stickHolderBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.014, 0.016, 12), brightGold);
  stickHolderBoss.position.set(0.098, 0.038, 0);
  burnerGroup.add(boatHull, ashBed, stickHolderBoss);

  const incenseSticks = [
    { rotZ: 0.24, rotY: 0.08, len: 0.21, lit: true },
    { rotZ: 0.30, rotY: -0.10, len: 0.17, lit: false },
  ];
  for (const st of incenseSticks) {
    const stickPivot = new THREE.Group();
    stickPivot.position.set(0.098, 0.042, 0);
    stickPivot.rotation.set(0, st.rotY, st.rotZ);

    // Bamboo split tail inside brass socket
    const bambooTail = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.035, 8), gold);
    bambooTail.rotation.z = Math.PI * 0.5;
    bambooTail.position.x = -0.017;

    // Slender fragrant brown sandalwood incense stick
    const sandStick = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0030, st.len, 8), teak);
    sandStick.rotation.z = Math.PI * 0.5;
    sandStick.position.x = -0.035 - st.len * 0.5;
    stickPivot.add(bambooTail, sandStick);

    if (st.lit) {
      // Delicate flaky grey burnt ash collar + tiny cherry-red glowing ember tip (NO glowing lightbulb!)
      const ashTip = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0029, 0.0030, 0.008, 8),
        mats.incenseAshMat,
      );
      ashTip.rotation.z = Math.PI * 0.5;
      ashTip.position.x = -0.035 - st.len - 0.003;

      const emberTip = new THREE.Mesh(
        new THREE.SphereGeometry(0.0031, 8, 8),
        mats.incenseEmberMat,
      );
      emberTip.position.x = -0.035 - st.len - 0.008;

      // Translucent curling dual-ribbon smoke plume rising straight up from ember in world Y
      const smokeGroup = new THREE.Group();
      smokeGroup.userData.noMerge = true;
      smokeGroup.position.set(-0.035 - st.len - 0.008, 0, 0);
      smokeGroup.rotation.z = -st.rotZ;
      for (let sm = 0; sm < 2; sm++) {
        const wisp = new THREE.Mesh(g.smokeRibbonGeo, mats.incenseSmokeMat);
        wisp.rotation.y = sm * Math.PI * 0.5 + 0.4;
        wisp.renderOrder = 3;
        smokeGroup.add(wisp);
      }
      stickPivot.add(ashTip, emberTip, smokeGroup);
    }
    burnerGroup.add(stickPivot);
  }

  root.add(butterLamp, gheePool, lampFlame, burnerGroup);

  return root;
}

