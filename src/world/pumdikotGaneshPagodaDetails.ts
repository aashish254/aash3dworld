import * as THREE from 'three';
import { createRealisticDiyoFireRig, weldLatheSeamNormals } from './janakiMandirCraft';
import {
  createCarvedLotusPetalGeometry,
  createMarigoldFloretGeometry,
  createTaperedLimbGeometry,
} from './mayaDeviSculptureGeo';
import { mirrorGeometryX } from './pashupatinathTempleDetails';
import { createNewariFlameGeo } from './pashupatinathWestGate';
import { GaneshPagodaRealMats } from './pumdikotGaneshPagodaMaterials';

export function prepGaneshGeo(raw: THREE.BufferGeometry): THREE.BufferGeometry {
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

function createSplineLatheGeo(
  ctrlPts: THREE.Vector2[],
  radialSegs: number,
  vSamples: number,
): THREE.BufferGeometry {
  const curve = new THREE.SplineCurve(ctrlPts);
  const pts = curve.getPoints(vSamples).map((p) => new THREE.Vector2(Math.max(0.001, p.x), p.y));
  const raw = new THREE.LatheGeometry(pts, radialSegs);
  return prepGaneshGeo(weldLatheSeamNormals(raw, radialSegs));
}

function createSculptedCurvedEarGeo(sideSign: number): THREE.BufferGeometry {
  // Parametric anatomical elephant ear fan with concave inner bowl & rolled outer helix rim
  const cols = 10;
  const rows = 14;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r <= rows; r++) {
    const v = r / rows; // 0 bottom lobe -> 1 top arch
    const ang = THREE.MathUtils.lerp(-Math.PI * 0.44, Math.PI * 0.42, v);
    const outerRadiusX = 0.34 + 0.08 * Math.sin(v * Math.PI * 0.85) - 0.04 * Math.pow(1 - v, 2);
    const outerHeightY = Math.sin(ang) * 0.31 + 0.02 * v;
    for (let c = 0; c <= cols; c++) {
      const u = c / cols; // 0 attached hinge -> 1 outer helix edge
      const px = sideSign * (0.015 + u * outerRadiusX * Math.cos(ang * 0.45));
      const py = THREE.MathUtils.lerp(THREE.MathUtils.lerp(-0.14, 0.16, v), outerHeightY, Math.pow(u, 0.82));
      // Smooth cupped concavity toward viewer (+Z at outer rim, gentle scoop inside)
      const bowl = -Math.sin(u * Math.PI) * 0.052 + Math.pow(u, 2.8) * 0.035;
      const rimThickness = (1 - Math.pow(u, 3.0)) * 0.018;
      const pz = bowl + rimThickness + Math.sin(v * Math.PI * 3.0) * 0.008 * u;
      positions.push(px, py, pz);
      uvs.push(u, v);
    }
  }

  // Front shell & back shell so ear is solid double-sided manifold
  const stride = cols + 1;
  const frontCount = positions.length / 3;
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      const i = (r * stride + c) * 3;
      const u = c / cols;
      const backDepth = 0.026 * (1 - 0.55 * Math.pow(u, 1.5));
      positions.push(positions[i], positions[i + 1], positions[i + 2] - backDepth);
      uvs.push(u, r / rows);
    }
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * stride + c;
      const b = a + 1;
      const d = a + stride;
      const e = d + 1;
      if (sideSign > 0) {
        indices.push(a, b, d, b, e, d);
        indices.push(frontCount + a, frontCount + d, frontCount + b, frontCount + b, frontCount + d, frontCount + e);
      } else {
        indices.push(a, d, b, b, d, e);
        indices.push(frontCount + a, frontCount + b, frontCount + d, frontCount + b, frontCount + e, frontCount + d);
      }
    }
  }

  // Stitch outer edge c === cols
  for (let r = 0; r < rows; r++) {
    const f0 = r * stride + cols;
    const f1 = (r + 1) * stride + cols;
    const b0 = frontCount + f0;
    const b1 = frontCount + f1;
    if (sideSign > 0) {
      indices.push(f0, b0, f1, f1, b0, b1);
    } else {
      indices.push(f0, f1, b0, f1, b1, b0);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return prepGaneshGeo(geo);
}

export interface GaneshDetailSharedGeos {
  cuppedPetalGeo: THREE.BufferGeometry;
  marigoldGeo: THREE.BufferGeometry;
  flameGeo: THREE.BufferGeometry;
  miniKalashGeo: THREE.BufferGeometry;
  modakGeo: THREE.BufferGeometry;
  belLeafGeo: THREE.BufferGeometry;
  bananaLeafGeo: THREE.BufferGeometry;
  pipalLeafGeo: THREE.BufferGeometry;
  sukundaBodyGeo: THREE.BufferGeometry;
  garudaFeatherGeo: THREE.BufferGeometry;
  garudaFeatherLeftGeo: THREE.BufferGeometry;
  ganeshEarRightGeo: THREE.BufferGeometry;
  ganeshEarLeftGeo: THREE.BufferGeometry;
  ganeshCrownGeo: THREE.BufferGeometry;
  parashuBladeGeo: THREE.BufferGeometry;
  nagaHoodGeo: THREE.BufferGeometry;
  thaliGeo: THREE.BufferGeometry;
  katoriGeo: THREE.BufferGeometry;
  rafterTipGeo: THREE.BufferGeometry;
  aapMukhMedallionGeo: THREE.BufferGeometry;
}

let cachedDetailGeos: GaneshDetailSharedGeos | null = null;

export function getGaneshDetailSharedGeos(): GaneshDetailSharedGeos {
  if (cachedDetailGeos) return cachedDetailGeos;

  const cuppedPetalGeo = prepGaneshGeo(createCarvedLotusPetalGeometry(0.11, 0.145, 0.032));
  const marigoldGeo = prepGaneshGeo(createMarigoldFloretGeometry(0.036));
  const flameGeo = prepGaneshGeo(createNewariFlameGeo(0.135, 0.052, 0.020));

  const miniKalashGeo = createSplineLatheGeo(
    [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.072, 0),
      new THREE.Vector2(0.054, 0.036),
      new THREE.Vector2(0.088, 0.105),
      new THREE.Vector2(0.074, 0.155),
      new THREE.Vector2(0.030, 0.185),
      new THREE.Vector2(0.054, 0.205),
      new THREE.Vector2(0.018, 0.232),
      new THREE.Vector2(0.001, 0.256),
    ],
    18,
    24,
  );

  // Peaked fluted Modak sweet
  const modakRaw = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.022, 0.0),
      new THREE.Vector2(0.030, 0.014),
      new THREE.Vector2(0.027, 0.028),
      new THREE.Vector2(0.014, 0.044),
      new THREE.Vector2(0.004, 0.056),
      new THREE.Vector2(0.001, 0.060),
    ],
    16,
  );
  const mp = modakRaw.attributes.position;
  for (let i = 0; i < mp.count; i++) {
    const x = mp.getX(i);
    const y = mp.getY(i);
    const z = mp.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.005) {
      const ang = Math.atan2(z, x);
      const flute = 1.0 + 0.095 * Math.cos(ang * 7.0) * Math.sin((y / 0.060) * Math.PI);
      mp.setXYZ(i, x * flute, y, z * flute);
    }
  }
  modakRaw.computeVertexNormals();
  const modakGeo = prepGaneshGeo(weldLatheSeamNormals(modakRaw, 16));

  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.bezierCurveTo(0.024, 0.018, 0.026, 0.052, 0, 0.072);
  leafShape.bezierCurveTo(-0.026, 0.052, -0.024, 0.018, 0, 0);
  const leafRaw = new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.003,
    bevelEnabled: false,
    curveSegments: 8,
  });
  leafRaw.rotateX(-Math.PI * 0.5);
  const belLeafGeo = prepGaneshGeo(leafRaw);

  // Banana leaf pad for Puja Thali liner
  const banShape = new THREE.Shape();
  banShape.absellipse(0, 0, 0.165, 0.145, 0, Math.PI * 2, false, 0);
  const banRaw = new THREE.ExtrudeGeometry(banShape, {
    depth: 0.003,
    bevelEnabled: false,
    curveSegments: 16,
  });
  banRaw.rotateX(-Math.PI * 0.5);
  const bananaLeafGeo = prepGaneshGeo(banRaw);

  // Heart-shaped Pipal leaf wind-catcher suspended beneath Kinkini bells
  const pipalShape = new THREE.Shape();
  pipalShape.moveTo(0, 0.028);
  pipalShape.bezierCurveTo(0.032, 0.034, 0.036, 0.004, 0.016, -0.026);
  pipalShape.lineTo(0, -0.062);
  pipalShape.lineTo(-0.016, -0.026);
  pipalShape.bezierCurveTo(-0.036, 0.004, -0.032, 0.034, 0, 0.028);
  const pipalRaw = new THREE.ExtrudeGeometry(pipalShape, {
    depth: 0.003,
    bevelEnabled: true,
    bevelThickness: 0.001,
    bevelSize: 0.001,
    bevelSegments: 1,
    curveSegments: 8,
  });
  pipalRaw.translate(0, 0, -0.0015);
  const pipalLeafGeo = prepGaneshGeo(pipalRaw);

  // Smooth 32-seg Spline Lathe Newari Sukunda Body (no sharp facets!)
  const sukundaBodyGeo = createSplineLatheGeo(
    [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.225, 0.0),
      new THREE.Vector2(0.232, 0.024),
      new THREE.Vector2(0.185, 0.056),
      new THREE.Vector2(0.118, 0.125),
      new THREE.Vector2(0.105, 0.175),
      new THREE.Vector2(0.162, 0.255), // Kalash oil belly widest at y=0.255
      new THREE.Vector2(0.144, 0.340),
      new THREE.Vector2(0.078, 0.440), // Constricted baluster waist
      new THREE.Vector2(0.116, 0.530), // Upper neck knop
      new THREE.Vector2(0.076, 0.625),
      new THREE.Vector2(0.172, 0.695), // Flaring oil saucer
      new THREE.Vector2(0.218, 0.765),
      new THREE.Vector2(0.205, 0.782),
      new THREE.Vector2(0.165, 0.735),
      new THREE.Vector2(0.098, 0.702),
      new THREE.Vector2(0.002, 0.694),
    ],
    32,
    46,
  );

  // Detailed Garuda sculpted wing feather blade
  const fShape = new THREE.Shape();
  fShape.moveTo(0, 0);
  fShape.bezierCurveTo(0.034, 0.08, 0.040, 0.22, 0.012, 0.34);
  fShape.quadraticCurveTo(0, 0.37, -0.012, 0.33);
  fShape.bezierCurveTo(-0.026, 0.20, -0.022, 0.08, 0, 0);
  const fwRaw = new THREE.ExtrudeGeometry(fShape, {
    depth: 0.010,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 10,
  });
  fwRaw.translate(0, 0, -0.005);
  fwRaw.computeVertexNormals();
  const garudaFeatherGeo = prepGaneshGeo(fwRaw);
  const garudaFeatherLeftGeo = prepGaneshGeo(mirrorGeometryX(fwRaw));

  const ganeshEarRightGeo = createSculptedCurvedEarGeo(1);
  const ganeshEarLeftGeo = createSculptedCurvedEarGeo(-1);

  // Smooth 5-tier sculpted Ratna-Mukut Crown
  const ganeshCrownGeo = prepGaneshGeo(
    weldLatheSeamNormals(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.001, 0.0),
          new THREE.Vector2(0.258, 0.0),
          new THREE.Vector2(0.278, 0.044),
          new THREE.Vector2(0.236, 0.074),
          new THREE.Vector2(0.206, 0.135),
          new THREE.Vector2(0.230, 0.162),
          new THREE.Vector2(0.166, 0.236),
          new THREE.Vector2(0.186, 0.264),
          new THREE.Vector2(0.122, 0.340),
          new THREE.Vector2(0.138, 0.366),
          new THREE.Vector2(0.068, 0.436),
          new THREE.Vector2(0.082, 0.462),
          new THREE.Vector2(0.026, 0.528),
          new THREE.Vector2(0.001, 0.585),
        ],
        28,
      ),
      28,
    ),
  );

  // Crescent Parashu Axe Blade
  const axeShape = new THREE.Shape();
  axeShape.moveTo(0, -0.036);
  axeShape.quadraticCurveTo(-0.088, -0.050, -0.165, -0.122);
  axeShape.bezierCurveTo(-0.215, -0.048, -0.215, 0.048, -0.165, 0.122);
  axeShape.quadraticCurveTo(-0.088, 0.050, 0, 0.036);
  axeShape.closePath();
  const axeRaw = new THREE.ExtrudeGeometry(axeShape, {
    depth: 0.020,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 12,
  });
  axeRaw.translate(0, 0, -0.010);
  axeRaw.computeVertexNormals();
  const parashuBladeGeo = prepGaneshGeo(axeRaw);

  // Scalloped 5-hooded Naga Cobra Canopy for Sukunda
  const hoodShape = new THREE.Shape();
  hoodShape.moveTo(-0.095, 0);
  hoodShape.bezierCurveTo(-0.145, 0.10, -0.115, 0.21, -0.055, 0.24);
  hoodShape.quadraticCurveTo(0, 0.275, 0.055, 0.24);
  hoodShape.bezierCurveTo(0.115, 0.21, 0.145, 0.10, 0.095, 0);
  hoodShape.closePath();
  const hoodRaw = new THREE.ExtrudeGeometry(hoodShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 10,
  });
  hoodRaw.translate(0, 0, -0.009);
  const hp = hoodRaw.attributes.position;
  for (let i = 0; i < hp.count; i++) {
    const py = hp.getY(i);
    const t = Math.max(0, Math.min(1, py / 0.275));
    // Arch gently forward over miniature Ganesha
    hp.setZ(i, hp.getZ(i) + Math.pow(t, 1.55) * 0.125);
  }
  hoodRaw.computeVertexNormals();
  const nagaHoodGeo = prepGaneshGeo(hoodRaw);

  const thaliGeo = prepGaneshGeo(
    weldLatheSeamNormals(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.001, 0.0),
          new THREE.Vector2(0.14, 0.0),
          new THREE.Vector2(0.16, 0.008),
          new THREE.Vector2(0.215, 0.025),
          new THREE.Vector2(0.238, 0.042),
          new THREE.Vector2(0.222, 0.047),
          new THREE.Vector2(0.19, 0.028),
          new THREE.Vector2(0.15, 0.014),
          new THREE.Vector2(0.001, 0.012),
        ],
        28,
      ),
      28,
    ),
  );

  const katoriGeo = prepGaneshGeo(
    weldLatheSeamNormals(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.001, 0.0),
          new THREE.Vector2(0.026, 0.0),
          new THREE.Vector2(0.042, 0.018),
          new THREE.Vector2(0.046, 0.034),
          new THREE.Vector2(0.039, 0.035),
          new THREE.Vector2(0.030, 0.015),
          new THREE.Vector2(0.001, 0.012),
        ],
        18,
      ),
      18,
    ),
  );

  // Carved Tundal-lip wooden rafter end shoe protruding beneath eaves fascia
  const rtShape = new THREE.Shape();
  rtShape.moveTo(0, 0);
  rtShape.lineTo(0.11, 0);
  rtShape.lineTo(0.11, -0.055);
  rtShape.bezierCurveTo(0.075, -0.095, 0.035, -0.075, 0.0, -0.105);
  rtShape.closePath();
  const rtRaw = new THREE.ExtrudeGeometry(rtShape, {
    depth: 0.068,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 8,
  });
  rtRaw.translate(0, 0, -0.034);
  rtRaw.rotateY(-Math.PI * 0.5);
  rtRaw.computeVertexNormals();
  const rafterTipGeo = prepGaneshGeo(rtRaw);

  // Circular Embossed Aap-Mukh Eave Terracotta Tile End-Cap Medallion (normal along +Z)
  const aapRaw = new THREE.CylinderGeometry(0.044, 0.048, 0.026, 16);
  aapRaw.rotateX(Math.PI * 0.5);
  const aapMukhMedallionGeo = prepGaneshGeo(aapRaw);

  cachedDetailGeos = {
    cuppedPetalGeo,
    marigoldGeo,
    flameGeo,
    miniKalashGeo,
    modakGeo,
    belLeafGeo,
    bananaLeafGeo,
    pipalLeafGeo,
    sukundaBodyGeo,
    garudaFeatherGeo,
    garudaFeatherLeftGeo,
    ganeshEarRightGeo,
    ganeshEarLeftGeo,
    ganeshCrownGeo,
    parashuBladeGeo,
    nagaHoodGeo,
    thaliGeo,
    katoriGeo,
    rafterTipGeo,
    aapMukhMedallionGeo,
  };
  return cachedDetailGeos;
}

/**
 * Detailed perched golden Garuda + curled Makara scroll corner finial for upturned Kuna eaves.
 */
export function buildDetailedGarudaCornerFinial(
  realMats: GaneshPagodaRealMats,
  geos: GaneshDetailSharedGeos,
  scale = 0.44,
): THREE.Group {
  const grp = new THREE.Group();
  grp.scale.setScalar(scale);
  const gold = realMats.antiqueGoldMat;
  const brass = realMats.templeBrassMat;
  const bronze = realMats.castBronzeMat;

  // 1. Octagonal Lotus Throne Perch & Curled Dragon Scroll Volute
  const perchBase = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.175, 0.09, 10), bronze);
  perchBase.position.y = 0.045;
  const perchRing = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.018, 6, 16), gold);
  perchRing.rotation.x = Math.PI * 0.5;
  perchRing.position.y = 0.09;
  grp.add(perchBase, perchRing);

  for (let p = 0; p < 8; p++) {
    const a = (p / 8) * Math.PI * 2;
    const pet = new THREE.Mesh(geos.cuppedPetalGeo, p % 2 === 0 ? gold : brass);
    pet.scale.setScalar(0.45);
    pet.position.set(Math.sin(a) * 0.14, 0.08, Math.cos(a) * 0.14);
    pet.rotation.order = 'YXZ';
    pet.rotation.y = a;
    pet.rotation.x = 0.45;
    grp.add(pet);
  }

  // Sculpted bird talons gripping perch + muscular legs
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.020, 0.12, 8), brass);
    leg.position.set(sx * 0.062, 0.145, 0.03);
    const talon = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), gold);
    talon.scale.set(1.1, 0.65, 1.35);
    talon.position.set(sx * 0.062, 0.105, 0.065);
    grp.add(leg, talon);
  }

  // 2. Sculpted Garuda Torso, Chest Medallion, Neck Ruff & Crowned Eagle Head
  const torsoCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.16, -0.02),
    new THREE.Vector3(0, 0.30, 0.03),
    new THREE.Vector3(0, 0.46, 0.05),
  ]);
  const torso = new THREE.Mesh(
    createTaperedLimbGeometry(
      torsoCurve,
      (t) => THREE.MathUtils.lerp(0.085, 0.135, Math.sin(t * Math.PI * 0.72)),
      10,
      10,
    ),
    gold,
  );
  const chestPlate = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.016, 6, 14), brass);
  chestPlate.position.set(0, 0.36, 0.085);
  chestPlate.rotation.x = 0.25;
  const chestRuby = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), realMats.rubyGemMat);
  chestRuby.position.set(0, 0.36, 0.135);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.098, 12, 10), gold);
  head.scale.set(0.94, 1.05, 1.08);
  head.position.set(0, 0.54, 0.06);

  // Hooked eagle beak + golden crest crown + halo behind head
  const beakCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.545, 0.13),
    new THREE.Vector3(0, 0.540, 0.205),
    new THREE.Vector3(0, 0.495, 0.245),
  ]);
  const beak = new THREE.Mesh(
    createTaperedLimbGeometry(beakCurve, (t) => THREE.MathUtils.lerp(0.034, 0.005, t), 8, 7),
    brass,
  );
  const crown = new THREE.Mesh(geos.miniKalashGeo, gold);
  crown.scale.setScalar(0.62);
  crown.position.set(0, 0.62, 0.04);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.014, 6, 16), brass);
  halo.position.set(0, 0.56, -0.02);
  grp.add(torso, chestPlate, chestRuby, head, beak, crown, halo);

  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), realMats.obsidianMat);
    eye.position.set(sx * 0.060, 0.555, 0.132);
    grp.add(eye);
  }

  // 3. Layered Two-Tier Feathered Wings (6 primary + 4 secondary sculpted blades per side)
  for (const sx of [-1, 1]) {
    const fGeo = sx < 0 ? geos.garudaFeatherLeftGeo : geos.garudaFeatherGeo;
    for (let f = 0; f < 6; f++) {
      const feather = new THREE.Mesh(fGeo, f % 2 === 0 ? gold : brass);
      feather.position.set(sx * 0.105, 0.39 - f * 0.012, -0.015);
      feather.rotation.order = 'YXZ';
      feather.rotation.y = -sx * 0.36;
      feather.rotation.z = -sx * (0.28 + f * 0.21);
      feather.scale.setScalar(1.20 - f * 0.09);
      grp.add(feather);
    }
    for (let f = 0; f < 4; f++) {
      const covert = new THREE.Mesh(fGeo, bronze);
      covert.position.set(sx * 0.095, 0.36, 0.018);
      covert.rotation.order = 'YXZ';
      covert.rotation.y = -sx * 0.32;
      covert.rotation.z = -sx * (0.38 + f * 0.22);
      covert.scale.setScalar(0.68 - f * 0.06);
      grp.add(covert);
    }
  }

  // 4. Fanned Rear Tail Plumage (5 downward/rear curved feathers)
  for (let t = -2; t <= 2; t++) {
    const tailFeather = new THREE.Mesh(geos.garudaFeatherGeo, t === 0 ? gold : brass);
    tailFeather.position.set(t * 0.022, 0.22, -0.08);
    tailFeather.rotation.order = 'YXZ';
    tailFeather.rotation.x = -2.25;
    tailFeather.rotation.z = t * 0.18;
    tailFeather.scale.setScalar(0.86 - Math.abs(t) * 0.08);
    grp.add(tailFeather);
  }

  return grp;
}

/**
 * Builds an authentic Newari Sukunda Ceremonial Oil Lamp Stand with smooth 32-segment spline Lathe,
 * flush-fitted double lotus petal collars (zero floating petals), extended wick lip, twin S-handles,
 * hanging Chammach spoon, and rear miniature Ganesha beneath a 5-hooded Naga-Chhatra cobra canopy.
 */
export function buildDetailedNewariSukundaLamp(
  realMats: GaneshPagodaRealMats,
  geos: GaneshDetailSharedGeos,
): THREE.Group {
  const sukunda = new THREE.Group();
  sukunda.name = 'DetailedNewariSukunda';
  sukunda.userData.nonCollidable = true;

  const brass = realMats.templeBrassMat;
  const gold = realMats.antiqueGoldMat;
  const bronze = realMats.castBronzeMat;

  // 1. Smooth 32-segment Spline Turned Brass Pedestal + Kalash Reservoir
  const body = new THREE.Mesh(geos.sukundaBodyGeo, brass);
  body.castShadow = true;
  body.receiveShadow = true;
  sukunda.add(body);

  // Embossed decorative brass & bronze waist rings matching exact spline radii
  const ringSpecs: Array<[number, number, number, THREE.Material]> = [
    [0.232, 0.012, 0.024, bronze],
    [0.162, 0.011, 0.255, gold],
    [0.080, 0.012, 0.440, bronze],
    [0.118, 0.012, 0.530, gold],
    [0.214, 0.012, 0.770, gold],
  ];
  for (const [r, tube, ry, mat] of ringSpecs) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 28), mat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = ry;
    sukunda.add(ring);
  }

  // 2. Flush-Seated Double Lotus Petal Collars Hugging Belly & Upper Saucer Base
  for (let p = 0; p < 12; p++) {
    const a = (p / 12) * Math.PI * 2;
    const pet = new THREE.Mesh(geos.cuppedPetalGeo, p % 2 === 0 ? gold : brass);
    pet.scale.setScalar(0.56);
    pet.position.set(Math.sin(a) * 0.145, 0.255, Math.cos(a) * 0.145);
    pet.rotation.order = 'YXZ';
    pet.rotation.y = a;
    pet.rotation.x = 0.24;
    sukunda.add(pet);
  }
  for (let p = 0; p < 10; p++) {
    const a = ((p + 0.5) / 10) * Math.PI * 2;
    const pet = new THREE.Mesh(geos.cuppedPetalGeo, p % 2 === 0 ? bronze : gold);
    pet.scale.setScalar(0.46);
    pet.position.set(Math.sin(a) * 0.112, 0.525, Math.cos(a) * 0.112);
    pet.rotation.order = 'YXZ';
    pet.rotation.y = a;
    pet.rotation.x = 0.28;
    sukunda.add(pet);
  }

  // 3. Pinched Front Wick Spout (Batti Lip) Extending Toward +Z
  const spoutShape = new THREE.Shape();
  spoutShape.moveTo(-0.075, 0);
  spoutShape.lineTo(-0.032, 0.14);
  spoutShape.quadraticCurveTo(0, 0.165, 0.032, 0.14);
  spoutShape.lineTo(0.075, 0);
  spoutShape.closePath();
  const spoutGeo = new THREE.ExtrudeGeometry(spoutShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
  });
  spoutGeo.rotateX(Math.PI * 0.5);
  const spout = new THREE.Mesh(spoutGeo, gold);
  spout.position.set(0, 0.775, 0.165);
  sukunda.add(spout);

  // 4. Twin S-Scrolled Brass Handles + Hanging Ritual Chammach Spoon
  for (const sx of [-1, 1]) {
    const hCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.195, 0.72, 0),
      new THREE.Vector3(sx * 0.265, 0.65, 0),
      new THREE.Vector3(sx * 0.245, 0.52, 0),
      new THREE.Vector3(sx * 0.115, 0.49, 0),
    ]);
    const handle = new THREE.Mesh(new THREE.TubeGeometry(hCurve, 14, 0.013, 8, false), brass);
    sukunda.add(handle);
  }
  const chainSpoon = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.16, 6), bronze);
  chainSpoon.position.set(0.245, 0.54, 0.02);
  const spoonBowl = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), gold);
  spoonBowl.scale.set(0.9, 0.35, 1.3);
  spoonBowl.position.set(0.245, 0.455, 0.02);
  sukunda.add(chainSpoon, spoonBowl);

  // 5. Rear Miniature Ganesha Seated Under a 5-Hooded Naga-Chhatra Canopy (z = -0.175)
  const miniG = new THREE.Group();
  miniG.position.set(0, 0.77, -0.165);
  const mgBase = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.082, 0.032, 12), bronze);
  mgBase.position.y = 0.016;
  const mgBelly = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), gold);
  mgBelly.position.y = 0.072;
  const mgHead = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), gold);
  mgHead.position.y = 0.132;
  const mgCrown = new THREE.Mesh(geos.miniKalashGeo, brass);
  mgCrown.scale.setScalar(0.24);
  mgCrown.position.y = 0.165;
  const mgTrunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.125, 0.032),
    new THREE.Vector3(0.012, 0.10, 0.048),
    new THREE.Vector3(0.025, 0.085, 0.035),
  ]);
  const mgTrunk = new THREE.Mesh(new THREE.TubeGeometry(mgTrunkCurve, 6, 0.011, 6, false), gold);
  const nagaHood = new THREE.Mesh(geos.nagaHoodGeo, gold);
  nagaHood.position.set(0, 0.03, -0.055);
  const hoodRim = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.008, 6, 14, Math.PI), brass);
  hoodRim.position.set(0, 0.17, 0.03);
  hoodRim.rotation.x = 0.35;
  miniG.add(mgBase, mgBelly, mgHead, mgCrown, mgTrunk, nagaHood, hoodRim);
  sukunda.add(miniG);

  // 6. Extended Oil Flame Rig Seated over Center Bowl + Front Spout Lip
  const diyoRig = createRealisticDiyoFireRig({
    includeGheeBowlRadius: 0.165,
    includeWick: true,
    flameRadius: 0.052,
    flameHeight: 0.24,
    haloScale: 0.50,
    wickLeanZ: 0.15,
  });
  diyoRig.position.set(0, 0.74, 0.02);
  sukunda.add(diyoRig);

  return sukunda;
}

/**
 * Builds an ultra-detailed cast-bronze Nepali Temple Bell specifically for the Ganesh Pagoda.
 * Preserves an unmerged THREE.LatheGeometry bellBody with outward exterior & inward interior cavity
 * normals to guarantee compliance with `pumdikot.test.ts`.
 */
export function createDetailedGaneshTempleBell(
  realMats: GaneshPagodaRealMats,
  geos: GaneshDetailSharedGeos,
  scale = 0.72,
): THREE.Group {
  const bellRoot = new THREE.Group();
  bellRoot.name = 'DetailedGaneshBronzeBell';
  bellRoot.scale.setScalar(scale);
  bellRoot.userData.noMerge = true;
  bellRoot.userData.nonCollidable = true;

  const iron = realMats.wroughtIronMat;
  const bronze = realMats.bellBronzeMat;
  const darkBronze = realMats.castBronzeMat;
  const gold = realMats.antiqueGoldMat;

  // 1. Beam Mounting Plate + 6-Link Forged Iron Suspension Chain
  const mountBracket = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.16), iron);
  mountBracket.position.y = -0.015;
  const topEye = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.009, 6, 12), iron);
  topEye.position.y = -0.048;
  bellRoot.add(mountBracket, topEye);

  const linkGeo = new THREE.TorusGeometry(0.028, 0.008, 6, 12);
  for (let l = 0; l < 6; l++) {
    const link = new THREE.Mesh(linkGeo, iron);
    link.scale.set(0.75, 1.35, 1.0);
    link.position.y = -0.088 - l * 0.046;
    if (l % 2 === 1) link.rotation.y = Math.PI * 0.5;
    bellRoot.add(link);
  }

  // 2. Articulated Swing Pivot + Ornate Vajra-Crowned Yoke
  const swingPivot = new THREE.Group();
  swingPivot.position.y = -0.35;
  swingPivot.userData.noMerge = true;

  const yokeRing = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.014, 8, 16), darkBronze);
  yokeRing.position.y = 0.025;
  const yokeCrown = new THREE.Mesh(geos.miniKalashGeo, gold);
  yokeCrown.scale.setScalar(0.35);
  yokeCrown.position.y = 0.068;
  swingPivot.add(yokeRing, yokeCrown);

  // 3. Test-Compliant 32-Seg Acoustic Lathe Bell Body (MUST stay THREE.LatheGeometry!)
  const bellPts = [
    new THREE.Vector2(0.0, -0.095),
    new THREE.Vector2(0.115, -0.135),
    new THREE.Vector2(0.155, -0.24),
    new THREE.Vector2(0.195, -0.37),
    new THREE.Vector2(0.245, -0.49),
    new THREE.Vector2(0.275, -0.535), // inner sound bow chamfer
    new THREE.Vector2(0.305, -0.538), // flat striking rim bottom
    new THREE.Vector2(0.322, -0.522), // outer stepped sound-bow bead
    new THREE.Vector2(0.296, -0.478),
    new THREE.Vector2(0.248, -0.415),
    new THREE.Vector2(0.208, -0.315),
    new THREE.Vector2(0.172, -0.205),
    new THREE.Vector2(0.138, -0.108),
    new THREE.Vector2(0.082, -0.042),
    new THREE.Vector2(0.0, 0.0),
  ];
  const bellGeo = new THREE.LatheGeometry(bellPts, 32);
  weldLatheSeamNormals(bellGeo, 32);
  const bellBody = new THREE.Mesh(bellGeo, bronze);
  bellBody.castShadow = true;
  bellBody.receiveShadow = true;
  bellBody.userData.noMerge = true;
  bellBody.userData.nonCollidable = true;
  swingPivot.add(bellBody);

  // 4. Stepped Cast-Bronze Relief Ribs, Shoulder Lotus Collar & Waist Medallions
  for (const [rad, tube, ry, mat] of [
    [0.140, 0.009, -0.110, gold],
    [0.174, 0.011, -0.205, darkBronze],
    [0.210, 0.011, -0.315, darkBronze],
    [0.285, 0.014, -0.470, gold],
  ] as Array<[number, number, number, THREE.Material]>) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(rad, tube, 7, 28), mat);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = ry;
    swingPivot.add(band);
  }

  for (let p = 0; p < 12; p++) {
    const a = (p / 12) * Math.PI * 2;
    const pet = new THREE.Mesh(geos.cuppedPetalGeo, p % 2 === 0 ? gold : darkBronze);
    pet.scale.setScalar(0.34);
    pet.position.set(Math.sin(a) * 0.138, -0.12, Math.cos(a) * 0.138);
    pet.rotation.order = 'YXZ';
    pet.rotation.y = a;
    pet.rotation.x = Math.PI - 0.35;
    swingPivot.add(pet);
  }

  for (let b = 0; b < 8; b++) {
    const a = (b / 8) * Math.PI * 2;
    const boss = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), gold);
    boss.scale.set(1.0, 1.0, 0.55);
    boss.position.set(Math.sin(a) * 0.215, -0.26, Math.cos(a) * 0.215);
    boss.rotation.y = a;
    swingPivot.add(boss);
  }

  // 5. Heavy Forged & Brass Articulated Acorn Clapper Assembly
  const clapperPivot = new THREE.Group();
  clapperPivot.position.y = -0.125;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.42, 8), iron);
  rod.position.y = -0.21;
  const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), darkBronze);
  knuckle.position.y = -0.35;
  const strikerBob = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), gold);
  strikerBob.scale.set(1.0, 1.25, 1.0);
  strikerBob.position.y = -0.435;
  const strikerDrop = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.055, 8), darkBronze);
  strikerDrop.rotation.x = Math.PI;
  strikerDrop.position.y = -0.51;
  clapperPivot.add(rod, knuckle, strikerBob, strikerDrop);

  swingPivot.add(clapperPivot);
  bellRoot.add(swingPivot);
  bellRoot.userData.bellSwingPivot = swingPivot;
  bellRoot.userData.bellClapperPivot = clapperPivot;
  return bellRoot;
}

/**
 * Builds an 8-petal Ashtamangala Rosette Medallion facing +Z using isolated temple metals.
 */
export function buildRealAshtamangalaRosette(
  realMats: GaneshPagodaRealMats,
  geos: GaneshDetailSharedGeos,
  scale = 1.0,
): THREE.Group {
  const ros = new THREE.Group();
  const outer = new THREE.Mesh(
    new THREE.TorusGeometry(0.080 * scale, 0.011 * scale, 6, 20),
    realMats.templeBrassMat,
  );
  ros.add(outer);
  for (let p = 0; p < 8; p++) {
    const a = (p / 8) * Math.PI * 2;
    const pet = new THREE.Mesh(
      geos.cuppedPetalGeo,
      p % 2 === 0 ? realMats.antiqueGoldMat : realMats.castBronzeMat,
    );
    pet.scale.setScalar(0.36 * scale);
    pet.position.set(Math.cos(a) * 0.030 * scale, Math.sin(a) * 0.030 * scale, 0.008 * scale);
    pet.rotation.order = 'ZYX';
    pet.rotation.z = a - Math.PI * 0.5;
    pet.rotation.x = -0.22;
    ros.add(pet);
  }
  const boss = new THREE.Mesh(new THREE.SphereGeometry(0.022 * scale, 8, 6), realMats.antiqueGoldMat);
  boss.scale.set(1, 1, 0.55);
  boss.position.z = 0.014 * scale;
  ros.add(boss);
  return ros;
}

/**
 * Builds the ultra-detailed Seated 4-Armed Ganesha Murti, Vishva-Padma Throne,
 * and Jeweled Prabhavali Aureole.
 */
export function buildDetailedGaneshMurtiAndThrone(
  realMats: GaneshPagodaRealMats,
  geos: GaneshDetailSharedGeos,
): THREE.Group {
  const ganesh = new THREE.Group();
  ganesh.name = 'SculptedGaneshMurti';

  const gold = realMats.antiqueGoldMat;
  const brass = realMats.templeBrassMat;
  const bronze = realMats.castBronzeMat;
  const crimson = realMats.sindoorCrimsonMat;
  const zari = realMats.zariGoldMat;
  const ruby = realMats.rubyGemMat;
  const emerald = realMats.emeraldGemMat;
  const turq = realMats.turquoiseGemMat;

  // 1. Stepped Carved Stone + Bronze Vishva-Padma Lotus Throne
  const throneBase = new THREE.Mesh(new THREE.CylinderGeometry(0.80, 0.90, 0.22, 16), realMats.carvedStoneTrimMat);
  throneBase.position.y = 0.11;
  const baseBand = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.018, 6, 28), brass);
  baseBand.rotation.x = Math.PI * 0.5;
  baseBand.position.y = 0.21;

  const throneDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.22, 24), realMats.granitePlinthMat);
  throneDrum.position.y = 0.33;
  const throneFrontRos = buildRealAshtamangalaRosette(realMats, geos, 1.2);
  throneFrontRos.position.set(0, 0.33, 0.70);

  const lotusWaist = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.032, 8, 28), bronze);
  lotusWaist.rotation.x = Math.PI * 0.5;
  lotusWaist.position.y = 0.45;
  const lotusSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.61, 0.10, 24), brass);
  lotusSeat.position.y = 0.51;
  const cushion = new THREE.Mesh(new THREE.SphereGeometry(0.56, 20, 12), crimson);
  cushion.scale.set(1.0, 0.17, 0.96);
  cushion.position.y = 0.56;
  const cushionFringe = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.015, 6, 28), zari);
  cushionFringe.rotation.x = Math.PI * 0.5;
  cushionFringe.position.y = 0.555;
  ganesh.add(throneBase, baseBand, throneDrum, throneFrontRos, lotusWaist, lotusSeat, cushion, cushionFringe);

  for (let p = 0; p < 20; p++) {
    const a = (p / 20) * Math.PI * 2;
    const petDown = new THREE.Mesh(geos.cuppedPetalGeo, p % 2 === 0 ? bronze : brass);
    petDown.scale.setScalar(0.95);
    petDown.position.set(Math.cos(a) * 0.65, 0.44, Math.sin(a) * 0.65);
    petDown.rotation.order = 'YXZ';
    petDown.rotation.y = Math.PI * 0.5 - a;
    petDown.rotation.x = Math.PI - 0.48;
    ganesh.add(petDown);
  }
  for (let p = 0; p < 18; p++) {
    const a = ((p + 0.5) / 18) * Math.PI * 2;
    const petUp = new THREE.Mesh(geos.cuppedPetalGeo, p % 2 === 0 ? gold : brass);
    petUp.scale.setScalar(0.92);
    petUp.position.set(Math.cos(a) * 0.62, 0.47, Math.sin(a) * 0.62);
    petUp.rotation.order = 'YXZ';
    petUp.rotation.y = Math.PI * 0.5 - a;
    petUp.rotation.x = 0.46;
    ganesh.add(petUp);
  }

  // 2. Jeweled Prabhavali Flame Aureole + Makara Base Ends + Kirtimukha Apex
  const prabhavali = new THREE.Group();
  prabhavali.position.set(0, 1.34, -0.34);
  const haloBacking = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.048, 8, 32, Math.PI * 1.28), gold);
  haloBacking.rotation.z = -Math.PI * 0.14;
  const haloInner = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.024, 7, 28, Math.PI * 1.28), brass);
  haloInner.rotation.z = -Math.PI * 0.14;
  const haloBeads = new THREE.Mesh(new THREE.TorusGeometry(0.71, 0.014, 6, 28, Math.PI * 1.28), bronze);
  haloBeads.rotation.z = -Math.PI * 0.14;
  const haloApexKalash = new THREE.Mesh(geos.miniKalashGeo, gold);
  haloApexKalash.position.set(0, 0.78, 0);
  prabhavali.add(haloBacking, haloInner, haloBeads, haloApexKalash);

  for (let fl = 0; fl < 15; fl++) {
    const a = -0.24 + (fl / 14) * (Math.PI + 0.48);
    const flame = new THREE.Mesh(geos.flameGeo, fl % 2 === 0 ? gold : brass);
    flame.scale.setScalar(fl === 7 ? 1.15 : 0.85);
    flame.position.set(Math.cos(a) * 0.80, Math.sin(a) * 0.80, 0);
    flame.rotation.z = a - Math.PI * 0.5;
    prabhavali.add(flame);

    if (fl % 2 === 1) {
      const gem = new THREE.Mesh(new THREE.SphereGeometry(0.020, 8, 6), fl % 4 === 1 ? ruby : turq);
      gem.scale.set(1, 1, 0.65);
      gem.position.set(Math.cos(a) * 0.71, Math.sin(a) * 0.71, 0.032);
      prabhavali.add(gem);
    }
  }
  ganesh.add(prabhavali);

  // 3. Pleated Crimson Silk Dhoti + Gold Zari Brocade Border + Anklets & Bare Feet
  const dhotiBase = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.55, 0.22, 22), crimson);
  dhotiBase.position.y = 0.65;
  const zariHem = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.018, 6, 26), zari);
  zariHem.rotation.x = Math.PI * 0.5;
  zariHem.position.y = 0.555;
  const patukaCenter = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.055), zari);
  patukaCenter.position.set(0, 0.60, 0.50);
  patukaCenter.rotation.x = -0.34;
  const patukaCrimson = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.26, 0.062), crimson);
  patukaCrimson.position.set(0, 0.60, 0.503);
  patukaCrimson.rotation.x = -0.34;
  ganesh.add(dhotiBase, zariHem, patukaCenter, patukaCrimson);

  for (let pl = -4; pl <= 4; pl++) {
    const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.012, 0.21, 6), zari);
    ridge.position.set(pl * 0.022, 0.61, 0.515 - Math.abs(pl) * 0.005);
    ridge.rotation.x = -0.34;
    ganesh.add(ridge);
  }

  for (const sx of [-1, 1]) {
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.165, 0.34, 6, 14), crimson);
    thigh.rotation.order = 'YXZ';
    thigh.rotation.y = sx * 0.68;
    thigh.rotation.z = Math.PI * 0.46;
    thigh.position.set(sx * 0.28, 0.65, 0.14);
    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), gold);
    kneeCap.position.set(sx * 0.44, 0.66, 0.22);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), gold);
    foot.scale.set(1.2, 0.62, 0.85);
    foot.position.set(sx * 0.16, 0.61, 0.39);
    const anklet = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.020, 6, 14), zari);
    anklet.position.set(sx * 0.14, 0.64, 0.37);
    anklet.rotation.x = Math.PI * 0.4;
    ganesh.add(thigh, kneeCap, foot, anklet);
  }

  // 4. Sculpted Plump Belly + Naga Udarabandha Belt + Pearl-Gold Yajnopavita + Necklaces
  const gBelly = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 18), gold);
  gBelly.scale.set(1.12, 0.96, 0.95);
  gBelly.position.set(0, 0.97, 0.03);
  gBelly.castShadow = true;

  const gChest = new THREE.Mesh(new THREE.SphereGeometry(0.35, 22, 14), gold);
  gChest.scale.set(1.15, 0.92, 0.88);
  gChest.position.set(0, 1.25, 0.0);

  const gWaistBelt = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.032, 8, 26), zari);
  gWaistBelt.rotation.x = Math.PI * 0.5;
  gWaistBelt.position.set(0, 0.83, 0.04);
  const gWaistTrim = new THREE.Mesh(new THREE.TorusGeometry(0.415, 0.014, 6, 24), crimson);
  gWaistTrim.rotation.x = Math.PI * 0.5;
  gWaistTrim.position.set(0, 0.83, 0.04);
  const beltBuckle = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), brass);
  beltBuckle.scale.set(1.1, 0.95, 0.55);
  beltBuckle.position.set(0, 0.83, 0.44);
  const beltRuby = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), ruby);
  beltRuby.scale.set(1, 1, 0.6);
  beltRuby.position.set(0, 0.83, 0.478);

  const janaiCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.24, 1.43, 0.06),
    new THREE.Vector3(-0.08, 1.21, 0.35),
    new THREE.Vector3(0.18, 0.99, 0.39),
    new THREE.Vector3(0.34, 0.83, 0.18),
  ]);
  const janai = new THREE.Mesh(new THREE.TubeGeometry(janaiCurve, 18, 0.016, 7, false), zari);
  for (let b = 0; b <= 16; b++) {
    const pt = janaiCurve.getPointAt(b / 16);
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.020, 7, 6), b % 2 === 0 ? realMats.ivoryMat : gold);
    bead.position.copy(pt);
    ganesh.add(bead);
  }

  const hara1 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.024, 8, 22), brass);
  hara1.rotation.x = Math.PI * 0.38;
  hara1.position.set(0, 1.40, 0.14);
  const hara2 = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.018, 7, 22), zari);
  hara2.rotation.x = Math.PI * 0.42;
  hara2.position.set(0, 1.32, 0.16);
  const chestMedallion = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.018, 12), brass);
  chestMedallion.rotation.x = Math.PI * 0.5;
  chestMedallion.position.set(0, 1.27, 0.34);
  const chestRuby = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), ruby);
  chestRuby.scale.set(0.9, 1.15, 0.55);
  chestRuby.position.set(0, 1.27, 0.352);
  ganesh.add(gBelly, gChest, gWaistBelt, gWaistTrim, beltBuckle, beltRuby, janai, hara1, hara2, chestMedallion, chestRuby);

  // 5. Four Articulated Arms, Jeweled Keyura Armlets, Bangles, Fingers & Attributes
  const addArticulatedArm = (pts: THREE.Vector3[], rStart: number, rEnd: number) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const armGeo = createTaperedLimbGeometry(
      curve,
      (t) => THREE.MathUtils.lerp(rStart, rEnd, Math.pow(t, 0.75)),
      16,
      12,
    );
    const armMesh = new THREE.Mesh(armGeo, gold);
    armMesh.castShadow = true;

    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(rStart * 1.14, 12, 10), brass);
    shoulderCap.position.copy(pts[0]);

    const midPt = curve.getPointAt(0.36);
    const armlet = new THREE.Mesh(new THREE.TorusGeometry(rStart * 0.96, 0.016, 7, 14), zari);
    armlet.position.copy(midPt);
    armlet.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), curve.getTangentAt(0.36).normalize());
    const armletGem = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), ruby);
    armletGem.position.copy(midPt).add(new THREE.Vector3(0, 0.018, rStart * 0.92));

    // Seat bangle cleanly back around the forearm wrist (t=0.84) so it never slices through palms or props
    const bangleT = 0.84;
    const banglePt = curve.getPointAt(bangleT);
    const bangleR = THREE.MathUtils.lerp(rStart, rEnd, Math.pow(bangleT, 0.75)) * 1.12;
    const bangle = new THREE.Mesh(new THREE.TorusGeometry(bangleR, 0.015, 6, 14), brass);
    bangle.position.copy(banglePt);
    bangle.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), curve.getTangentAt(bangleT).normalize());
    ganesh.add(armMesh, shoulderCap, armlet, armletGem, bangle);
  };

  addArticulatedArm(
    [new THREE.Vector3(-0.34, 1.29, 0.02), new THREE.Vector3(-0.46, 1.04, 0.18), new THREE.Vector3(-0.36, 0.98, 0.38)],
    0.088,
    0.056,
  );
  const abhayaHand = new THREE.Group();
  abhayaHand.position.set(-0.36, 1.028, 0.415);
  const palmCore = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), gold);
  palmCore.scale.set(0.95, 1.15, 0.52);
  const palmMark = new THREE.Mesh(new THREE.SphereGeometry(0.020, 8, 6), crimson);
  palmMark.scale.set(1, 1, 0.4);
  palmMark.position.set(0, 0, 0.028);
  abhayaHand.add(palmCore, palmMark);
  for (let f = -1.5; f <= 1.5; f += 1) {
    const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.052, 4, 6), gold);
    finger.position.set(f * 0.022, 0.068 - Math.abs(f) * 0.008, 0.005);
    abhayaHand.add(finger);
  }
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.038, 4, 6), gold);
  thumb.position.set(0.048, 0.022, 0.012);
  thumb.rotation.z = -0.52;
  abhayaHand.add(thumb);
  ganesh.add(abhayaHand);

  addArticulatedArm(
    [new THREE.Vector3(0.34, 1.29, 0.02), new THREE.Vector3(0.46, 1.00, 0.16), new THREE.Vector3(0.30, 0.94, 0.38)],
    0.088,
    0.056,
  );
  const modakBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.064, 0.068, 18), brass);
  modakBowl.position.set(0.28, 0.96, 0.41);
  ganesh.add(modakBowl);
  for (const [mx, my, mz] of [
    [0.28, 0.995, 0.41],
    [0.32, 0.995, 0.42],
    [0.24, 0.995, 0.42],
    [0.28, 0.995, 0.45],
    [0.28, 1.035, 0.41],
  ]) {
    const modak = new THREE.Mesh(geos.modakGeo, gold);
    modak.scale.setScalar(1.05);
    modak.position.set(mx, my, mz);
    ganesh.add(modak);
  }

  // Upper arms sweep cleanly UNDER and OUTSIDE both sculpted ears (outer rim |x|≈0.646, bottom y≈1.28)
  addArticulatedArm(
    [new THREE.Vector3(-0.32, 1.33, -0.04), new THREE.Vector3(-0.68, 1.24, -0.03), new THREE.Vector3(-0.80, 1.56, 0.00)],
    0.076,
    0.050,
  );
  const axeShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.50, 10), brass);
  axeShaft.position.set(-0.81, 1.68, 0.00);
  const axeFinial = new THREE.Mesh(geos.miniKalashGeo, gold);
  axeFinial.scale.setScalar(0.32);
  axeFinial.position.set(-0.81, 1.93, 0.00);
  const axeBlade = new THREE.Mesh(geos.parashuBladeGeo, gold);
  axeBlade.position.set(-0.81, 1.82, 0.00);
  ganesh.add(axeShaft, axeFinial, axeBlade);

  addArticulatedArm(
    [new THREE.Vector3(0.32, 1.33, -0.04), new THREE.Vector3(0.68, 1.24, -0.03), new THREE.Vector3(0.80, 1.56, 0.00)],
    0.076,
    0.050,
  );
  const pashaOuter = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.016, 8, 20), gold);
  pashaOuter.position.set(0.81, 1.72, 0.00);
  const pashaInner = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.011, 6, 16), brass);
  pashaInner.position.set(0.81, 1.72, 0.00);
  const pashaBud = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.075, 8), ruby);
  pashaBud.position.set(0.81, 1.84, 0.00);
  ganesh.add(pashaOuter, pashaInner, pashaBud);

  // 6. Anatomical Elephant Head, Sculpted Ears + Conch Folds + Kundalas, Corrugated Trunk & Jeweled Mukut
  const gHead = new THREE.Mesh(new THREE.SphereGeometry(0.31, 24, 18), gold);
  gHead.scale.set(1.04, 1.08, 1.03);
  gHead.position.set(0, 1.59, 0.06);
  gHead.castShadow = true;
  ganesh.add(gHead);

  // Sculpted forehead Kumbha temple bosses + Tripundra + Crimson Sindoor Tilak
  for (const sx of [-0.11, 0.11]) {
    const kumbha = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), gold);
    kumbha.position.set(sx, 1.78, 0.18);
    ganesh.add(kumbha);
  }
  for (const ty of [1.73, 1.70, 1.67]) {
    const trip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.011, 0.012), realMats.ivoryMat);
    trip.position.set(0, ty, 0.355);
    ganesh.add(trip);
  }
  const tilak = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), crimson);
  tilak.scale.set(0.75, 1.65, 0.55);
  tilak.position.set(0, 1.70, 0.365);
  ganesh.add(tilak);

  for (const sx of [-1, 1]) {
    // Group ear shell and its ornaments together in ear-local space so curvature always matches
    const earG = new THREE.Group();
    earG.position.set(sx * 0.24, 1.59, 0.04);
    earG.rotation.y = -sx * 0.26;

    const ear = new THREE.Mesh(sx < 0 ? geos.ganeshEarLeftGeo : geos.ganeshEarRightGeo, gold);
    ear.castShadow = true;

    // Mirrored inner conch ridge seated cleanly on the concave front bowl (front pz≈-0.026 at u≈0.4)
    const earConch = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.012, 6, 14, Math.PI * 0.90), bronze);
    earConch.position.set(sx * 0.165, 0.0, -0.016);
    earConch.rotation.z = sx > 0 ? -Math.PI * 0.45 : Math.PI * 0.55;

    // Ruby ear-lobe stud seated proud on lower front lobe & hanging brass Kundala clearly below lobe rim
    const earRuby = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), ruby);
    earRuby.position.set(sx * 0.118, -0.17, 0.004);
    const kundala = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.012, 7, 14), brass);
    kundala.position.set(sx * 0.122, -0.258, 0.004);
    kundala.rotation.y = Math.PI * 0.18 * sx;

    earG.add(ear, earConch, earRuby, kundala);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), realMats.ivoryMat);
    sclera.scale.set(1.22, 0.72, 0.56);
    sclera.position.set(sx * 0.125, 1.64, 0.335);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.020, 10, 8), realMats.obsidianMat);
    pupil.scale.set(1.0, 1.0, 0.55);
    pupil.position.set(sx * 0.125, 1.64, 0.354);
    const upperLid = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.009, 6, 12, Math.PI), brass);
    upperLid.position.set(sx * 0.125, 1.642, 0.342);
    const brow = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.011, 6, 12, Math.PI * 0.85), bronze);
    brow.position.set(sx * 0.13, 1.675, 0.335);
    brow.rotation.z = sx * 0.18;

    ganesh.add(earG, sclera, pupil, upperLid, brow);
  }

  // Whole Right Ivory Tusk & Broken Left Ivory Tusk with Golden Base Ferrules
  const wholeTuskCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.13, 1.44, 0.28),
    new THREE.Vector3(-0.17, 1.38, 0.42),
    new THREE.Vector3(-0.13, 1.44, 0.53),
  ]);
  const wholeTusk = new THREE.Mesh(
    createTaperedLimbGeometry(wholeTuskCurve, (t) => THREE.MathUtils.lerp(0.036, 0.006, t), 12, 10),
    realMats.ivoryMat,
  );
  const brokenTuskCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.13, 1.44, 0.28),
    new THREE.Vector3(0.16, 1.40, 0.38),
  ]);
  const brokenTusk = new THREE.Mesh(
    createTaperedLimbGeometry(brokenTuskCurve, (t) => THREE.MathUtils.lerp(0.036, 0.022, t), 8, 10),
    realMats.ivoryMat,
  );
  for (const sx of [-0.13, 0.13]) {
    const ferrule = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.009, 6, 12), brass);
    ferrule.position.set(sx, 1.44, 0.29);
    ganesh.add(ferrule);
  }
  ganesh.add(wholeTusk, brokenTusk);

  // Organically Corrugated Sculpted S-Trunk curling toward Modak Bowl + Prehended Modak
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.54, 0.32),
    new THREE.Vector3(0.02, 1.37, 0.46),
    new THREE.Vector3(0.08, 1.18, 0.45),
    new THREE.Vector3(0.20, 1.07, 0.42),
    new THREE.Vector3(0.27, 1.08, 0.39),
  ]);
  const gTrunk = new THREE.Mesh(
    createTaperedLimbGeometry(
      trunkCurve,
      (t) =>
        THREE.MathUtils.lerp(0.112, 0.036, Math.pow(t, 0.85)) *
        (1.0 + 0.036 * Math.sin(t * Math.PI * 20.0) * Math.sin(t * Math.PI)),
      34,
      14,
    ),
    gold,
  );
  gTrunk.castShadow = true;
  const trunkBand = new THREE.Mesh(new THREE.TorusGeometry(0.100, 0.011, 6, 14), brass);
  trunkBand.position.set(0.01, 1.47, 0.39);
  trunkBand.rotation.x = 0.65;
  const heldModak = new THREE.Mesh(geos.modakGeo, gold);
  heldModak.scale.setScalar(0.92);
  heldModak.position.set(0.275, 1.065, 0.395);
  ganesh.add(gTrunk, trunkBand, heldModak);

  // 5-Tier Ratna-Mukut Crown with Ruby, Emerald & Turquoise Cabochon Band
  const gCrown = new THREE.Mesh(geos.ganeshCrownGeo, gold);
  gCrown.position.set(0, 1.82, 0.04);
  const diademBand = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.018, 7, 24), brass);
  diademBand.rotation.x = Math.PI * 0.5;
  diademBand.position.set(0, 1.85, 0.04);
  const crestJewel = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), ruby);
  crestJewel.scale.set(0.85, 1.25, 0.65);
  crestJewel.position.set(0, 1.90, 0.30);
  ganesh.add(gCrown, diademBand, crestJewel);

  for (let j = -3; j <= 3; j++) {
    if (j === 0) continue;
    const ja = j * 0.40;
    const gemMat = Math.abs(j) === 2 ? emerald : turq;
    const gem = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), gemMat);
    gem.position.set(Math.sin(ja) * 0.265, 1.86, 0.04 + Math.cos(ja) * 0.265);
    ganesh.add(gem);
  }

  // Draped Lush Sayapatri Marigold & Rose Garland
  const malaCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.26, 1.38, 0.10),
    new THREE.Vector3(-0.18, 1.12, 0.34),
    new THREE.Vector3(0.0, 0.96, 0.44),
    new THREE.Vector3(0.18, 1.12, 0.34),
    new THREE.Vector3(0.26, 1.38, 0.10),
  ]);
  for (let i = 0; i < 13; i++) {
    const pt = malaCurve.getPointAt((i + 0.5) / 13);
    const fl = new THREE.Mesh(
      geos.marigoldGeo,
      i % 3 === 1 ? crimson : realMats.marigoldMat,
    );
    fl.scale.setScalar(1.22);
    fl.position.copy(pt);
    fl.rotation.set(i * 0.4, i * 0.9, 0);
    ganesh.add(fl);
  }

  return ganesh;
}

/**
 * Builds Detailed Mushika Vahana with ear hollows, whiskers, bell collar, and offered Modak.
 */
export function buildDetailedMushikaVahana(
  realMats: GaneshPagodaRealMats,
  geos: GaneshDetailSharedGeos,
): THREE.Group {
  const grp = new THREE.Group();
  grp.name = 'SculptedMushikaVahana';
  grp.userData.nonCollidable = true;

  const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.10, 8), realMats.carvedStoneTrimMat);
  pedBase.position.y = 0.05;
  const pedShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.20, 0.14, 8), realMats.granitePlinthMat);
  pedShaft.position.y = 0.17;
  const pedCap = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.19, 0.06, 16), realMats.castBronzeMat);
  pedCap.position.y = 0.27;
  grp.add(pedBase, pedShaft, pedCap);

  for (let p = 0; p < 12; p++) {
    const a = (p / 12) * Math.PI * 2;
    const pet = new THREE.Mesh(geos.cuppedPetalGeo, p % 2 === 0 ? realMats.antiqueGoldMat : realMats.castBronzeMat);
    pet.scale.setScalar(0.42);
    pet.position.set(Math.sin(a) * 0.21, 0.26, Math.cos(a) * 0.21);
    pet.rotation.order = 'YXZ';
    pet.rotation.y = a;
    pet.rotation.x = 0.45;
    grp.add(pet);
  }

  const mouse = new THREE.Group();
  mouse.position.y = 0.30;
  mouse.rotation.y = Math.PI;

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), realMats.castBronzeMat);
  body.scale.set(0.95, 0.85, 1.35);
  body.position.set(0, 0.09, -0.02);
  body.castShadow = true;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 12), realMats.castBronzeMat);
  head.scale.set(0.88, 0.82, 1.25);
  head.position.set(0, 0.145, 0.11);

  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.088, 12), realMats.castBronzeMat);
  snout.rotation.x = Math.PI * 0.45;
  snout.position.set(0, 0.135, 0.195);

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 6), realMats.antiqueGoldMat);
  noseTip.position.set(0, 0.140, 0.240);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.012, 6, 16), realMats.antiqueGoldMat);
  collar.rotation.x = Math.PI * 0.35;
  collar.position.set(0, 0.13, 0.07);
  const collarBell = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), realMats.templeBrassMat);
  collarBell.position.set(0, 0.095, 0.132);

  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.012, 14), realMats.templeBrassMat);
    ear.rotation.x = Math.PI * 0.42;
    ear.rotation.z = -sx * 0.35;
    ear.position.set(sx * 0.058, 0.195, 0.095);

    const earInner = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.014, 12), realMats.castBronzeMat);
    earInner.rotation.copy(ear.rotation);
    earInner.position.set(sx * 0.058, 0.195, 0.098);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), realMats.obsidianMat);
    eye.position.set(sx * 0.038, 0.165, 0.165);

    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), realMats.castBronzeMat);
    paw.position.set(sx * 0.036, 0.105, 0.145);

    for (const wy of [-0.008, 0.006]) {
      const whisker = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.001, 0.065, 4), realMats.templeBrassMat);
      whisker.rotation.z = sx * (Math.PI * 0.46 + wy * 5.0);
      whisker.position.set(sx * 0.048, 0.138 + wy, 0.215);
      mouse.add(whisker);
    }
    mouse.add(ear, earInner, eye, paw);
  }

  const modak = new THREE.Mesh(geos.modakGeo, realMats.antiqueGoldMat);
  modak.scale.setScalar(0.95);
  modak.position.set(0, 0.09, 0.16);

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.045, -0.15),
    new THREE.Vector3(0.08, 0.035, -0.22),
    new THREE.Vector3(0.16, 0.025, -0.15),
    new THREE.Vector3(0.18, 0.025, -0.05),
  ]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 12, 0.012, 6, false), realMats.castBronzeMat);

  mouse.add(body, head, snout, noseTip, collar, collarBell, modak, tail);
  grp.add(mouse);
  return grp;
}

/**
 * Builds an ultra-detailed Ceremonial Puja Thali with banana-leaf liner, Modak mound,
 * saffron laddus, mini arti diyo, flowers & Sindoor/Haldi Katoris.
 */
export function buildDetailedGaneshPujaThali(
  realMats: GaneshPagodaRealMats,
  geos: GaneshDetailSharedGeos,
): THREE.Group {
  const thali = new THREE.Group();
  thali.userData.nonCollidable = true;

  const plate = new THREE.Mesh(geos.thaliGeo, realMats.templeBrassMat);
  plate.castShadow = true;
  const rimBead = new THREE.Mesh(new THREE.TorusGeometry(0.232, 0.006, 6, 28), realMats.antiqueGoldMat);
  rimBead.rotation.x = Math.PI * 0.5;
  rimBead.position.y = 0.044;
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.0045, 6, 24), realMats.castBronzeMat);
  innerRing.rotation.x = Math.PI * 0.5;
  innerRing.position.y = 0.014;
  const leafPad = new THREE.Mesh(geos.bananaLeafGeo, realMats.belLeafMat);
  leafPad.position.y = 0.013;
  thali.add(plate, rimBead, innerRing, leafPad);

  for (const [mx, my, mz] of [
    [0, 0.016, 0],
    [0.052, 0.016, 0],
    [-0.052, 0.016, 0],
    [0.026, 0.016, 0.045],
    [-0.026, 0.016, 0.045],
    [0.026, 0.016, -0.045],
    [0, 0.058, 0],
  ]) {
    const m = new THREE.Mesh(geos.modakGeo, realMats.antiqueGoldMat);
    m.position.set(mx, my, mz);
    thali.add(m);
  }

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const fl = new THREE.Mesh(
      geos.marigoldGeo,
      i % 2 === 0 ? realMats.marigoldMat : realMats.sindoorCrimsonMat,
    );
    fl.scale.setScalar(0.85);
    fl.position.set(Math.cos(a) * 0.135, 0.030, Math.sin(a) * 0.135);
    const lf = new THREE.Mesh(geos.belLeafGeo, realMats.belLeafMat);
    lf.position.set(Math.cos(a + 0.25) * 0.12, 0.020, Math.sin(a + 0.25) * 0.12);
    lf.rotation.y = -a;
    thali.add(fl, lf);
  }

  // Mini glowing Arti Diyo at front rim of Thali
  const miniDiyo = createRealisticDiyoFireRig({
    includeGheeBowlRadius: 0.028,
    includeWick: true,
    flameRadius: 0.014,
    flameHeight: 0.055,
    haloScale: 0.18,
    wickLeanZ: 0.012,
  });
  miniDiyo.position.set(0, 0.024, 0.135);
  thali.add(miniDiyo);

  for (const [kx, kz, mat] of [
    [-0.105, -0.085, realMats.sindoorCrimsonMat],
    [0.105, -0.085, realMats.marigoldMat],
  ] as Array<[number, number, THREE.Material]>) {
    const katori = new THREE.Mesh(geos.katoriGeo, realMats.castBronzeMat);
    katori.position.set(kx, 0.016, kz);
    const powder = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.024, 12), mat);
    powder.position.set(kx, 0.038, kz);
    thali.add(katori, powder);
  }

  return thali;
}
