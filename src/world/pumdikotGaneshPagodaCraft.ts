import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRealisticDiyoFireRig, weldLatheSeamNormals } from './janakiMandirCraft';
import {
  createCornerKinkiniBellGeo,
  createUvScaledBox,
} from './pashupatinathFenceCraft';
import { mirrorGeometryX } from './pashupatinathTempleDetails';
import { PumdikotPbrMaterials } from './pumdikotTextures';
import {
  GaneshPagodaRealMats,
  getGaneshPagodaRealMaterials,
} from './pumdikotGaneshPagodaMaterials';
import {
  buildDetailedGaneshMurtiAndThrone,
  buildDetailedGaneshPujaThali,
  buildDetailedGarudaCornerFinial,
  buildDetailedMushikaVahana,
  buildDetailedNewariSukundaLamp,
  buildRealAshtamangalaRosette,
  createDetailedGaneshTempleBell,
  GaneshDetailSharedGeos,
  getGaneshDetailSharedGeos,
  prepGaneshGeo,
} from './pumdikotGaneshPagodaDetails';

function mergePrepared(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const prepped = geos.map((g) => prepGaneshGeo(g));
  const merged = mergeGeometries(prepped, false)!;
  prepped.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

interface GaneshArchSharedGeos {
  kinkiniBellGeo: THREE.BufferGeometry;
  purnaKalashGeo: THREE.BufferGeometry;
  thamaShaftGeo: THREE.BufferGeometry;
  methaBracketGeo: THREE.BufferGeometry;
  cheekScrollGeo: THREE.BufferGeometry;
  winColonnetteGeo: THREE.BufferGeometry;
  winCorbelGeo: THREE.BufferGeometry;
  winToranaCrestGeo: THREE.BufferGeometry;
  winWingBracketGeo: THREE.BufferGeometry;
  winWingBracketLeftGeo: THREE.BufferGeometry;
  grandToranaArchGeo: THREE.BufferGeometry;
  tudalTopBracketGeo: THREE.BufferGeometry;
  tudalBotBracketGeo: THREE.BufferGeometry;
  tudalCanopyGeo: THREE.BufferGeometry;
  tudalLotusBaseGeo: THREE.BufferGeometry;
  tudalDhotiGeo: THREE.BufferGeometry;
  tudalTorsoGeo: THREE.BufferGeometry;
  tudalMukutGeo: THREE.BufferGeometry;
  harmikaGajurGeo: THREE.BufferGeometry;
}

let cachedArchGeos: GaneshArchSharedGeos | null = null;

function getGaneshArchSharedGeos(): GaneshArchSharedGeos {
  if (cachedArchGeos) return cachedArchGeos;

  const kinkiniBellGeo = prepGaneshGeo(createCornerKinkiniBellGeo());

  const purnaPts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.095, 0.0),
    new THREE.Vector2(0.102, 0.022),
    new THREE.Vector2(0.068, 0.048),
    new THREE.Vector2(0.132, 0.115),
    new THREE.Vector2(0.138, 0.165),
    new THREE.Vector2(0.098, 0.220),
    new THREE.Vector2(0.052, 0.252),
    new THREE.Vector2(0.078, 0.282),
    new THREE.Vector2(0.064, 0.302),
    new THREE.Vector2(0.024, 0.338),
    new THREE.Vector2(0.001, 0.382),
  ];
  const purnaKalashGeo = prepGaneshGeo(
    weldLatheSeamNormals(new THREE.LatheGeometry(purnaPts, 24), 24),
  );

  // Turned 24-segment Newari Thama pillar shaft
  const thamaPts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.195, 0.0),
    new THREE.Vector2(0.195, 0.06),
    new THREE.Vector2(0.165, 0.11),
    new THREE.Vector2(0.185, 0.17),
    new THREE.Vector2(0.158, 0.23),
    new THREE.Vector2(0.154, 0.78),
    new THREE.Vector2(0.172, 0.82),
    new THREE.Vector2(0.150, 0.86),
    new THREE.Vector2(0.142, 1.56),
    new THREE.Vector2(0.166, 1.61),
    new THREE.Vector2(0.138, 1.66),
    new THREE.Vector2(0.135, 1.94),
    new THREE.Vector2(0.185, 2.02),
    new THREE.Vector2(0.215, 2.10),
    new THREE.Vector2(0.205, 2.18),
    new THREE.Vector2(0.001, 2.18),
  ];
  const thamaShaftGeo = prepGaneshGeo(
    weldLatheSeamNormals(new THREE.LatheGeometry(thamaPts, 24), 24),
  );

  // Sculpted S-scrolled Metha bracket arm
  const methaFull = new THREE.Shape();
  methaFull.moveTo(-0.48, 0.08);
  methaFull.bezierCurveTo(-0.42, -0.02, -0.26, -0.02, -0.22, -0.10);
  methaFull.lineTo(0.22, -0.10);
  methaFull.bezierCurveTo(0.26, -0.02, 0.42, -0.02, 0.48, 0.08);
  methaFull.lineTo(0.48, 0.18);
  methaFull.lineTo(-0.48, 0.18);
  methaFull.closePath();
  const methaRaw = new THREE.ExtrudeGeometry(methaFull, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 10,
  });
  methaRaw.translate(0, 0, -0.11);
  methaRaw.computeVertexNormals();
  const methaBracketGeo = prepGaneshGeo(methaRaw);

  // S-curved stair cheek coping scroll
  const scrollShape = new THREE.Shape();
  scrollShape.moveTo(0.0, 0.42);
  scrollShape.lineTo(0.0, 0.88);
  scrollShape.lineTo(0.26, 0.88);
  scrollShape.bezierCurveTo(0.56, 0.88, 0.78, 0.68, 1.12, 0.62);
  scrollShape.bezierCurveTo(1.24, 0.60, 1.26, 0.46, 1.18, 0.42);
  scrollShape.closePath();
  const cheekRaw = new THREE.ExtrudeGeometry(scrollShape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.020,
    bevelSize: 0.020,
    bevelSegments: 2,
    curveSegments: 12,
  });
  cheekRaw.translate(0, 0, -0.14);
  cheekRaw.rotateY(-Math.PI * 0.5);
  cheekRaw.computeVertexNormals();
  const cheekScrollGeo = prepGaneshGeo(cheekRaw);

  const wColPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.052, 0.0),
    new THREE.Vector2(0.056, 0.04),
    new THREE.Vector2(0.038, 0.08),
    new THREE.Vector2(0.056, 0.14),
    new THREE.Vector2(0.036, 0.18),
    new THREE.Vector2(0.035, 0.54),
    new THREE.Vector2(0.050, 0.58),
    new THREE.Vector2(0.034, 0.62),
    new THREE.Vector2(0.033, 0.98),
    new THREE.Vector2(0.054, 1.03),
    new THREE.Vector2(0.036, 1.07),
    new THREE.Vector2(0.060, 1.13),
    new THREE.Vector2(0.056, 1.16),
    new THREE.Vector2(0.001, 1.16),
  ];
  const winColonnetteGeo = prepGaneshGeo(
    weldLatheSeamNormals(new THREE.LatheGeometry(wColPts, 18), 18),
  );

  const wcShape = new THREE.Shape();
  wcShape.moveTo(0, 0);
  wcShape.lineTo(0.12, 0);
  wcShape.bezierCurveTo(0.13, -0.07, 0.045, -0.11, 0.015, -0.15);
  wcShape.lineTo(0, -0.15);
  wcShape.closePath();
  const wcRaw = new THREE.ExtrudeGeometry(wcShape, {
    depth: 0.065,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 8,
  });
  wcRaw.translate(0, 0, -0.0325);
  wcRaw.rotateY(-Math.PI * 0.5);
  wcRaw.computeVertexNormals();
  const winCorbelGeo = prepGaneshGeo(wcRaw);

  const wtShape = new THREE.Shape();
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI;
    const r = 0.44 + Math.sin(a) * 0.045;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r * 0.90;
    if (i === 0) wtShape.moveTo(x, y);
    else wtShape.lineTo(x, y);
  }
  for (let i = 24; i >= 0; i--) {
    const a = (i / 24) * Math.PI;
    const cusp = Math.abs(Math.sin(a * 5.0)) * 0.028;
    const r = 0.32 - cusp;
    wtShape.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.90);
  }
  wtShape.closePath();
  const wtRaw = new THREE.ExtrudeGeometry(wtShape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.007,
    bevelSegments: 2,
    curveSegments: 10,
  });
  wtRaw.computeVertexNormals();
  const winToranaCrestGeo = prepGaneshGeo(wtRaw);

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.lineTo(0.20, 0);
  wingShape.bezierCurveTo(0.18, -0.10, 0.11, -0.17, 0.0, -0.24);
  wingShape.closePath();
  const wingRaw = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.010,
    bevelSegments: 1,
    curveSegments: 8,
  });
  wingRaw.translate(0, 0, -0.055);
  wingRaw.computeVertexNormals();
  const winWingBracketGeo = prepGaneshGeo(wingRaw);
  const winWingBracketLeftGeo = prepGaneshGeo(mirrorGeometryX(wingRaw));

  const gtShape = new THREE.Shape();
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI;
    const x = Math.cos(a) * 1.24;
    const y = Math.sin(a) * 1.12;
    if (i === 0) gtShape.moveTo(x, y);
    else gtShape.lineTo(x, y);
  }
  for (let i = 40; i >= 0; i--) {
    const a = (i / 40) * Math.PI;
    const cusp = Math.abs(Math.sin(a * 7.0)) * 0.048;
    gtShape.lineTo(Math.cos(a) * (0.94 - cusp), Math.sin(a) * (0.84 - cusp));
  }
  gtShape.closePath();
  const gtRaw = new THREE.ExtrudeGeometry(gtShape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 14,
  });
  gtRaw.computeVertexNormals();
  const grandToranaArchGeo = prepGaneshGeo(gtRaw);

  const topShape = new THREE.Shape();
  topShape.moveTo(-0.07, 0);
  topShape.lineTo(0.14, 0);
  topShape.bezierCurveTo(0.15, -0.08, 0.07, -0.14, 0.02, -0.17);
  topShape.lineTo(-0.07, -0.17);
  topShape.closePath();
  const tbRaw = new THREE.ExtrudeGeometry(topShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.010,
    bevelSegments: 1,
    curveSegments: 8,
  });
  tbRaw.translate(0, 0, -0.08);
  tbRaw.rotateY(-Math.PI * 0.5);
  const tudalTopBracketGeo = prepGaneshGeo(tbRaw);

  const botShape = new THREE.Shape();
  botShape.moveTo(-0.07, 0);
  botShape.lineTo(0.13, 0);
  botShape.bezierCurveTo(0.13, 0.08, 0.06, 0.14, 0.01, 0.17);
  botShape.lineTo(-0.07, 0.17);
  botShape.closePath();
  const bbRaw = new THREE.ExtrudeGeometry(botShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.010,
    bevelSegments: 1,
    curveSegments: 8,
  });
  bbRaw.translate(0, 0, -0.08);
  bbRaw.rotateY(-Math.PI * 0.5);
  const tudalBotBracketGeo = prepGaneshGeo(bbRaw);

  const canShape = new THREE.Shape();
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * Math.PI;
    const x = Math.cos(a) * 0.21;
    const y = Math.sin(a) * 0.13;
    if (i === 0) canShape.moveTo(x, y);
    else canShape.lineTo(x, y);
  }
  for (let i = 14; i >= 0; i--) {
    const a = (i / 14) * Math.PI;
    const cusp = Math.abs(Math.sin(a * 3)) * 0.018;
    canShape.lineTo(Math.cos(a) * (0.14 - cusp), Math.sin(a) * (0.08 - cusp));
  }
  canShape.closePath();
  const canRaw = new THREE.ExtrudeGeometry(canShape, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.007,
    bevelSegments: 1,
    curveSegments: 6,
  });
  canRaw.translate(0, 0, -0.025);
  const tudalCanopyGeo = prepGaneshGeo(canRaw);

  const tudalLotusBaseGeo = prepGaneshGeo(
    weldLatheSeamNormals(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.001, 0.0),
          new THREE.Vector2(0.105, 0.0),
          new THREE.Vector2(0.132, 0.028),
          new THREE.Vector2(0.088, 0.068),
          new THREE.Vector2(0.138, 0.102),
          new THREE.Vector2(0.120, 0.125),
          new THREE.Vector2(0.001, 0.125),
        ],
        16,
      ),
      16,
    ),
  );

  const tudalDhotiGeo = prepGaneshGeo(
    weldLatheSeamNormals(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.065, 0.0),
          new THREE.Vector2(0.095, 0.04),
          new THREE.Vector2(0.108, 0.16),
          new THREE.Vector2(0.100, 0.30),
          new THREE.Vector2(0.078, 0.40),
          new THREE.Vector2(0.001, 0.40),
        ],
        16,
      ),
      16,
    ),
  );

  const tudalTorsoGeo = prepGaneshGeo(
    weldLatheSeamNormals(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.001, 0.0),
          new THREE.Vector2(0.078, 0.02),
          new THREE.Vector2(0.064, 0.12),
          new THREE.Vector2(0.102, 0.25),
          new THREE.Vector2(0.094, 0.31),
          new THREE.Vector2(0.038, 0.35),
          new THREE.Vector2(0.001, 0.36),
        ],
        16,
      ),
      16,
    ),
  );

  const tudalMukutGeo = prepGaneshGeo(
    weldLatheSeamNormals(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.001, 0.0),
          new THREE.Vector2(0.074, 0.0),
          new THREE.Vector2(0.084, 0.026),
          new THREE.Vector2(0.064, 0.065),
          new THREE.Vector2(0.072, 0.095),
          new THREE.Vector2(0.046, 0.138),
          new THREE.Vector2(0.052, 0.165),
          new THREE.Vector2(0.022, 0.210),
          new THREE.Vector2(0.001, 0.245),
        ],
        16,
      ),
      16,
    ),
  );

  const gajurPts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.32, 0.05),
    new THREE.Vector2(0.21, 0.11),
    new THREE.Vector2(0.16, 0.17),
    new THREE.Vector2(0.28, 0.28),
    new THREE.Vector2(0.29, 0.38),
    new THREE.Vector2(0.21, 0.49),
    new THREE.Vector2(0.10, 0.56),
    new THREE.Vector2(0.16, 0.63),
    new THREE.Vector2(0.13, 0.71),
    new THREE.Vector2(0.16, 0.78),
    new THREE.Vector2(0.075, 0.87),
    new THREE.Vector2(0.105, 0.94),
    new THREE.Vector2(0.045, 1.06),
    new THREE.Vector2(0.018, 1.24),
    new THREE.Vector2(0.001, 1.38),
  ];
  const harmikaGajurGeo = prepGaneshGeo(
    weldLatheSeamNormals(new THREE.LatheGeometry(gajurPts, 28), 28),
  );

  cachedArchGeos = {
    kinkiniBellGeo,
    purnaKalashGeo,
    thamaShaftGeo,
    methaBracketGeo,
    cheekScrollGeo,
    winColonnetteGeo,
    winCorbelGeo,
    winToranaCrestGeo,
    winWingBracketGeo,
    winWingBracketLeftGeo,
    grandToranaArchGeo,
    tudalTopBracketGeo,
    tudalBotBracketGeo,
    tudalCanopyGeo,
    tudalLotusBaseGeo,
    tudalDhotiGeo,
    tudalTorsoGeo,
    tudalMukutGeo,
    harmikaGajurGeo,
  };
  return cachedArchGeos;
}

function evalSqPagodaY(
  uNorm: number,
  v: number,
  height: number,
  cornerLift: number,
  eaveThickness: number,
): number {
  const bell = eaveThickness + (height - eaveThickness) * (1 - Math.pow(v, 0.72));
  const lift = Math.pow(Math.abs(uNorm), 2.25) * Math.pow(v, 1.75) * cornerLift;
  return bell + lift;
}

function sidePointSq(side: number, s: number, half: number): [number, number] {
  if (side === 0) return [s * half, half];
  if (side === 1) return [-s * half, -half];
  if (side === 2) return [half, -s * half];
  return [-half, s * half];
}

function buildRealBrickDadoPanel(
  lenZ: number,
  hY: number,
  faceSign: number,
  realMats: GaneshPagodaRealMats,
  detailGeos: GaneshDetailSharedGeos,
): THREE.Group {
  const panel = new THREE.Group();
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, hY + 0.055, lenZ + 0.065),
    realMats.carvedStoneTrimMat,
  );
  frame.position.x = faceSign * 0.009;
  const bezel = new THREE.Mesh(
    new THREE.BoxGeometry(0.015, hY + 0.025, lenZ + 0.03),
    realMats.granitePlinthMat,
  );
  bezel.position.x = faceSign * 0.016;
  const brick = new THREE.Mesh(
    createUvScaledBox(0.014, hY, lenZ, 0.85, 0.45),
    realMats.dachiBrickMat,
  );
  brick.position.x = faceSign * 0.022;
  panel.add(frame, bezel, brick);

  const rosScale = Math.min(1.0, Math.max(0.58, hY / 0.22));
  const ros = buildRealAshtamangalaRosette(realMats, detailGeos, rosScale);
  ros.position.x = faceSign * 0.032;
  ros.rotation.y = faceSign > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
  panel.add(ros);

  const studGeo = new THREE.SphereGeometry(0.012, 6, 5);
  for (const sy of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const stud = new THREE.Mesh(studGeo, realMats.templeBrassMat);
      stud.scale.set(0.55, 1, 1);
      stud.position.set(faceSign * 0.026, sy * (hY * 0.5 - 0.016), sz * (lenZ * 0.5 - 0.020));
      panel.add(stud);
    }
  }
  return panel;
}

function buildRealAnkhiJhyalWindow(
  realMats: GaneshPagodaRealMats,
  archGeos: GaneshArchSharedGeos,
  detailGeos: GaneshDetailSharedGeos,
  scale = 1.0,
): THREE.Group {
  const win = new THREE.Group();
  win.scale.setScalar(scale);

  const wood = realMats.salWoodMat;
  const darkWood = realMats.darkSalWoodMat;
  const gold = realMats.antiqueGoldMat;
  const brass = realMats.templeBrassMat;
  const bronze = realMats.castBronzeMat;

  const recess = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.24, 0.06), darkWood);
  recess.position.set(0, 0, 0.015);
  const emberGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.08), realMats.emberMat);
  emberGlow.position.set(0, 0, 0.048);
  win.add(recess, emberGlow);

  for (const sx of [-1, 1] as const) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.30, 0.16), wood);
    post.position.set(sx * 0.62, 0, 0.06);
    const brassStrip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.22, 0.03), bronze);
    brassStrip.position.set(sx * 0.62, 0, 0.145);

    const col = new THREE.Mesh(archGeos.winColonnetteGeo, darkWood);
    col.scale.y = 1.26 / 1.16;
    col.position.set(sx * 0.51, -0.63, 0.115);

    const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.008, 6, 12), gold);
    midRing.rotation.x = Math.PI * 0.5;
    midRing.position.set(sx * 0.51, 0, 0.115);
    win.add(post, brassStrip, col, midRing);
  }

  const sill1 = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.095, 0.24), wood);
  sill1.position.set(0, -0.68, 0.08);
  const sill2 = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.075, 0.18), darkWood);
  sill2.position.set(0, -0.76, 0.065);
  win.add(sill1, sill2);

  for (const bx of [-0.54, -0.18, 0.18, 0.54]) {
    const corbel = new THREE.Mesh(archGeos.winCorbelGeo, wood);
    corbel.position.set(bx, -0.79, 0.085);
    const drop = new THREE.Mesh(detailGeos.cuppedPetalGeo, brass);
    drop.scale.setScalar(0.38);
    drop.position.set(bx, -0.82, 0.15);
    drop.rotation.x = Math.PI * 0.85;
    win.add(corbel, drop);
  }

  const lintel1 = new THREE.Mesh(new THREE.BoxGeometry(1.50, 0.095, 0.21), wood);
  lintel1.position.set(0, 0.69, 0.075);
  const lintel2 = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.090, 0.27), darkWood);
  lintel2.position.set(0, 0.785, 0.105);
  const crownCap = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.075, 0.21), wood);
  crownCap.position.set(0, 0.865, 0.095);
  win.add(lintel1, lintel2, crownCap);

  for (const sx of [-1, 1] as const) {
    const wing = new THREE.Mesh(
      sx < 0 ? archGeos.winWingBracketLeftGeo : archGeos.winWingBracketGeo,
      wood,
    );
    wing.position.set(sx * 0.68, 0.74, 0.105);
    win.add(wing);
  }

  const dentilGeo = new THREE.BoxGeometry(0.058, 0.058, 0.075);
  for (let d = -4; d <= 4; d++) {
    const dentil = new THREE.Mesh(dentilGeo, d % 2 === 0 ? gold : wood);
    dentil.position.set(d * 0.155, 0.625, 0.148);
    win.add(dentil);
  }

  const torY = 0.90;
  const torZ = 0.105;
  const torArch = new THREE.Mesh(archGeos.winToranaCrestGeo, gold);
  torArch.position.set(0, torY, torZ);
  const med = buildRealAshtamangalaRosette(realMats, detailGeos, 1.05);
  med.position.set(0, torY + 0.14, torZ + 0.01);
  win.add(torArch, med);

  for (let f = -3; f <= 3; f++) {
    const ang = (f / 4) * Math.PI * 0.44;
    const fl = new THREE.Mesh(detailGeos.flameGeo, f === 0 ? gold : brass);
    fl.scale.setScalar(0.62);
    fl.position.set(Math.sin(ang) * 0.44, torY + Math.cos(ang) * 0.41, torZ + 0.015);
    fl.rotation.z = -ang;
    win.add(fl);
  }
  const kal = new THREE.Mesh(detailGeos.miniKalashGeo, gold);
  kal.scale.setScalar(0.75);
  kal.position.set(0, torY + 0.40, torZ + 0.02);
  win.add(kal);

  const hBarGeo = new THREE.BoxGeometry(0.94, 0.048, 0.062);
  const vBarGeo = new THREE.BoxGeometry(0.048, 1.12, 0.054);
  for (const sy of [-0.54, 0, 0.54]) {
    const b = new THREE.Mesh(hBarGeo, wood);
    b.position.set(0, sy, 0.085);
    win.add(b);
  }
  for (const sx of [-0.45, 0, 0.45]) {
    const b = new THREE.Mesh(vBarGeo, wood);
    b.position.set(sx, 0, 0.079);
    win.add(b);
  }

  const slatGeo = new THREE.BoxGeometry(0.024, 0.54, 0.028);
  for (const qx of [-0.225, 0.225]) {
    for (const qy of [-0.27, 0.27]) {
      for (const rz of [-0.72, 0.72]) {
        const zOff = rz < 0 ? 0.070 : 0.080;
        for (const off of [-0.11, 0.0, 0.11]) {
          const sl = new THREE.Mesh(slatGeo, darkWood);
          sl.position.set(qx + off * 0.52, qy, zOff);
          sl.rotation.z = rz;
          win.add(sl);
        }
      }
      const ros = buildRealAshtamangalaRosette(realMats, detailGeos, 0.65);
      ros.position.set(qx, qy, 0.095);
      win.add(ros);
    }
  }

  return win;
}

function buildRealGrandGaneshTorana(
  realMats: GaneshPagodaRealMats,
  archGeos: GaneshArchSharedGeos,
  detailGeos: GaneshDetailSharedGeos,
): THREE.Group {
  const torana = new THREE.Group();
  const gold = realMats.antiqueGoldMat;
  const brass = realMats.templeBrassMat;
  const bronze = realMats.castBronzeMat;
  const crimson = realMats.sindoorCrimsonMat;
  const ivory = realMats.ivoryMat;

  const tympBack = new THREE.Mesh(new THREE.CircleGeometry(0.98, 28, 0, Math.PI), crimson);
  tympBack.scale.set(1.0, 0.90, 1.0);
  tympBack.position.set(0, 0.02, -0.01);

  const innerFiligree = new THREE.Mesh(
    new THREE.TorusGeometry(0.84, 0.026, 8, 28, Math.PI),
    brass,
  );
  innerFiligree.scale.set(1.04, 0.92, 1.0);
  innerFiligree.position.set(0, 0.02, 0.03);
  torana.add(tympBack, innerFiligree);

  const mainArch = new THREE.Mesh(archGeos.grandToranaArchGeo, gold);
  mainArch.castShadow = true;
  torana.add(mainArch);

  for (let f = -7; f <= 7; f++) {
    const a = (f / 8.2) * Math.PI * 0.48;
    const fl = new THREE.Mesh(detailGeos.flameGeo, f === 0 ? gold : brass);
    const sc = f === 0 ? 1.15 : 0.85;
    fl.scale.setScalar(sc);
    fl.position.set(Math.sin(a) * 1.29, Math.cos(a) * 1.17, 0.03);
    fl.rotation.z = -a;
    torana.add(fl);
  }

  const heartBacking = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.02, 24), bronze);
  heartBacking.rotation.x = Math.PI * 0.5;
  heartBacking.position.set(0, 0.42, 0.01);
  const heartRos = buildRealAshtamangalaRosette(realMats, detailGeos, 2.2);
  heartRos.position.set(0, 0.42, 0.035);
  const heartGem = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), gold);
  heartGem.scale.set(1.0, 1.15, 0.72);
  heartGem.position.set(0, 0.43, 0.075);
  const heartCrown = new THREE.Mesh(detailGeos.miniKalashGeo, brass);
  heartCrown.scale.setScalar(0.55);
  heartCrown.position.set(0, 0.48, 0.075);
  torana.add(heartBacking, heartRos, heartGem, heartCrown);

  const chepu = new THREE.Group();
  chepu.position.set(0, 1.02, 0.08);
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 12), gold);
  cranium.scale.set(1.28, 0.92, 0.68);
  const thirdEye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), realMats.rubyGemMat);
  thirdEye.position.set(0, 0.078, 0.095);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), brass);
  snout.scale.set(1.2, 0.75, 0.9);
  snout.position.set(0, 0.005, 0.105);
  chepu.add(cranium, thirdEye, snout);

  for (const sx of [-1, 1]) {
    const eyeBall = new THREE.Mesh(new THREE.SphereGeometry(0.030, 10, 8), ivory);
    eyeBall.position.set(sx * 0.072, 0.038, 0.092);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), realMats.obsidianMat);
    pupil.position.set(sx * 0.072, 0.038, 0.114);
    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.024, 0.056, 0.10),
      new THREE.Vector3(sx * 0.078, 0.088, 0.096),
      new THREE.Vector3(sx * 0.145, 0.078, 0.072),
    ]);
    const brow = new THREE.Mesh(new THREE.TubeGeometry(browCurve, 8, 0.015, 6, false), brass);
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.045, 6), ivory);
    fang.rotation.x = Math.PI;
    fang.position.set(sx * 0.055, -0.055, 0.105);

    const nagaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.15, -0.04, 0.02),
      new THREE.Vector3(sx * 0.58, -0.14, 0.03),
      new THREE.Vector3(sx * 0.94, -0.48, 0.02),
      new THREE.Vector3(sx * 1.12, -0.88, 0.02),
    ]);
    const nagaBody = new THREE.Mesh(new THREE.TubeGeometry(nagaCurve, 14, 0.030, 7, false), bronze);
    chepu.add(eyeBall, pupil, brow, fang, nagaBody);
  }
  const apexKalash = new THREE.Mesh(detailGeos.miniKalashGeo, gold);
  apexKalash.scale.setScalar(1.05);
  apexKalash.position.set(0, 0.12, 0.02);
  chepu.add(apexKalash);
  torana.add(chepu);

  for (const sx of [-1, 1]) {
    const makara = new THREE.Group();
    makara.position.set(sx * 1.16, 0.08, 0.06);
    const bodyScroll = new THREE.Mesh(
      new THREE.TorusGeometry(0.085, 0.024, 6, 14, Math.PI * 1.5),
      bronze,
    );
    bodyScroll.rotation.z = sx * 0.5;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), gold);
    head.scale.set(1.15, 0.88, 0.85);
    head.position.set(sx * 0.06, 0.03, 0.02);
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.10, 0.04, 0.03),
      new THREE.Vector3(sx * 0.20, 0.12, 0.05),
      new THREE.Vector3(sx * 0.22, 0.22, 0.03),
      new THREE.Vector3(sx * 0.16, 0.23, 0.02),
    ]);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 10, 0.024, 6, false), brass);
    makara.add(bodyScroll, head, trunk);
    torana.add(makara);
  }

  const garCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.20, 0.04, 0.06),
    new THREE.Vector3(-0.62, -0.22, 0.09),
    new THREE.Vector3(0.0, -0.32, 0.10),
    new THREE.Vector3(0.62, -0.22, 0.09),
    new THREE.Vector3(1.20, 0.04, 0.06),
  ]);
  const cord = new THREE.Mesh(
    new THREE.TubeGeometry(garCurve, 18, 0.012, 6, false),
    realMats.belLeafMat,
  );
  torana.add(cord);
  const blossomCount = 15;
  for (let i = 0; i < blossomCount; i++) {
    const t = (i + 0.5) / blossomCount;
    const pt = garCurve.getPointAt(t);
    const isCrimson = i % 3 === 1;
    const flower = new THREE.Mesh(
      detailGeos.marigoldGeo,
      isCrimson ? crimson : realMats.marigoldMat,
    );
    flower.scale.setScalar(i === 7 ? 1.55 : 1.28);
    flower.position.copy(pt);
    flower.rotation.set(i * 0.4, i * 0.9, 0);
    torana.add(flower);

    if (i % 2 === 0) {
      const leaf = new THREE.Mesh(detailGeos.belLeafGeo, realMats.belLeafMat);
      leaf.scale.setScalar(1.3);
      leaf.position.set(pt.x, pt.y - 0.03, pt.z + 0.01);
      leaf.rotation.x = 0.6;
      torana.add(leaf);
    }
  }

  return torana;
}

function buildRealGaneshTudalStrut(
  strutLen: number,
  realMats: GaneshPagodaRealMats,
  archGeos: GaneshArchSharedGeos,
  detailGeos: GaneshDetailSharedGeos,
): THREE.Group {
  const grp = new THREE.Group();
  const wood = realMats.salWoodMat;
  const darkWood = realMats.darkSalWoodMat;
  const gold = realMats.antiqueGoldMat;
  const brass = realMats.templeBrassMat;
  const bronze = realMats.castBronzeMat;
  const crimson = realMats.sindoorCrimsonMat;

  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.16, strutLen, 0.17), wood);
  beam.castShadow = true;
  const backTrim = new THREE.Mesh(new THREE.BoxGeometry(0.19, strutLen * 0.68, 0.028), darkWood);
  backTrim.position.set(0, 0, 0.088);

  const topBrk = new THREE.Mesh(archGeos.tudalTopBracketGeo, darkWood);
  topBrk.position.set(0, strutLen * 0.5, 0);
  const botBrk = new THREE.Mesh(archGeos.tudalBotBracketGeo, darkWood);
  botBrk.position.set(0, -strutLen * 0.5, 0);
  const footRing = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.014, 6, 12), bronze);
  footRing.rotation.x = Math.PI * 0.5;
  footRing.position.set(0, -strutLen * 0.42, 0.01);
  grp.add(beam, backTrim, topBrk, botBrk, footRing);

  const dScale = Math.min(0.68, strutLen * 0.34);
  const deity = new THREE.Group();
  deity.scale.setScalar(dScale);
  deity.position.set(0, -0.02, 0.115);

  const lotusBase = new THREE.Mesh(archGeos.tudalLotusBaseGeo, bronze);
  lotusBase.position.y = -0.58;
  deity.add(lotusBase);

  for (let p = -2; p <= 2; p++) {
    const a = p * 0.40;
    const pet = new THREE.Mesh(detailGeos.cuppedPetalGeo, p % 2 === 0 ? gold : bronze);
    pet.scale.setScalar(0.38);
    pet.position.set(Math.sin(a) * 0.118, -0.50, Math.cos(a) * 0.118);
    pet.rotation.order = 'YXZ';
    pet.rotation.y = a;
    pet.rotation.x = 0.42;
    deity.add(pet);
  }

  const dhoti = new THREE.Mesh(archGeos.tudalDhotiGeo, crimson);
  dhoti.position.y = -0.46;
  const waist = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.015, 6, 14), gold);
  waist.rotation.x = Math.PI * 0.5;
  waist.position.y = -0.06;
  const torso = new THREE.Mesh(archGeos.tudalTorsoGeo, gold);
  torso.position.y = -0.06;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), gold);
  head.scale.set(0.92, 1.08, 0.88);
  head.position.set(0, 0.36, 0.01);
  const crown = new THREE.Mesh(archGeos.tudalMukutGeo, brass);
  crown.position.set(0, 0.42, 0.01);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.015, 6, 16), gold);
  halo.position.set(0, 0.42, -0.04);
  const canopy = new THREE.Mesh(archGeos.tudalCanopyGeo, darkWood);
  canopy.position.set(0, 0.68, -0.04);
  deity.add(dhoti, waist, torso, head, crown, halo, canopy);

  for (const sx of [-1, 1]) {
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.10, 0.23, 0.01),
      new THREE.Vector3(sx * 0.16, 0.11, 0.04),
      new THREE.Vector3(sx * 0.11, 0.08, 0.11),
    ]);
    const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 8, 0.024, 6, false), gold);
    const mudraBud = new THREE.Mesh(new THREE.SphereGeometry(0.022, 7, 6), brass);
    mudraBud.position.set(sx * 0.11, 0.08, 0.115);
    deity.add(arm, mudraBud);
  }

  grp.add(deity);
  return grp;
}

/**
 * Builds an ultra-detailed Nepali Jhingati Pagoda Roof Tier with:
 * - Contoured kiln-fired terracotta Jhingati roof skin
 * - Closed Sal-wood soffit & beveled dark Sal outer fascia
 * - Full-length standing-seam clay ribs + 3 horizontal tile overlap ridges + circular Aap-Mukh eave medallions
 * - Continuous perimeter eaves purlin + carved Tundal-lip Dhalin rafter shoes
 * - Gilded Kuna hip spines + curled Makara dragon scrolls + layered-feather Garuda corner finials
 * - Chain-hung Kinkini wind-bells with swaying Pipal-leaf wind catchers
 */
function buildDetailedGaneshPagodaRoof(params: {
  outerHalf: number;
  innerHalf: number;
  height: number;
  cornerLift: number;
  eaveThickness: number;
  wallHalf: number;
  ribCountPerSide: number;
  rafterCountPerSide: number;
  bellCountPerSide: number;
  realMats: GaneshPagodaRealMats;
  archGeos: GaneshArchSharedGeos;
  detailGeos: GaneshDetailSharedGeos;
}): THREE.Group {
  const {
    outerHalf,
    innerHalf,
    height,
    cornerLift,
    eaveThickness,
    wallHalf,
    ribCountPerSide,
    rafterCountPerSide,
    bellCountPerSide,
    realMats,
    archGeos,
    detailGeos,
  } = params;

  const roof = new THREE.Group();
  roof.userData.nonCollidable = true;

  const uSegs = 28;
  const ringSegs = 10;
  const soffitDrop = eaveThickness;

  const roofPos: number[] = [];
  const roofUv: number[] = [];
  const roofIdx: number[] = [];

  const soffitPos: number[] = [];
  const soffitUv: number[] = [];
  const soffitIdx: number[] = [];

  for (let side = 0; side < 4; side++) {
    const baseRoof = roofPos.length / 3;
    for (let r = 0; r <= ringSegs; r++) {
      const v = r / ringSegs;
      const half = THREE.MathUtils.lerp(innerHalf, outerHalf, v);
      for (let i = 0; i <= uSegs; i++) {
        const s = (i / uSegs) * 2 - 1;
        const [x, z] = sidePointSq(side, s, half);
        const ribRipple = Math.sin((i / uSegs) * Math.PI * ribCountPerSide * 2) * 0.012 * v;
        const wy = evalSqPagodaY(s, v, height, cornerLift, eaveThickness) + ribRipple;
        roofPos.push(x, wy, z);
        roofUv.push((i / uSegs) * 1.5, v * 1.4);
      }
    }
    const stride = uSegs + 1;
    for (let r = 0; r < ringSegs; r++) {
      for (let i = 0; i < uSegs; i++) {
        const a = baseRoof + r * stride + i;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        roofIdx.push(a, c, b, b, c, d);
      }
    }

    const baseSoffit = soffitPos.length / 3;
    for (let r = 0; r <= ringSegs; r++) {
      const v = r / ringSegs;
      const half = THREE.MathUtils.lerp(innerHalf, outerHalf - 0.01, v);
      for (let i = 0; i <= uSegs; i++) {
        const s = (i / uSegs) * 2 - 1;
        const [x, z] = sidePointSq(side, s, half);
        const wy = evalSqPagodaY(s, v, height, cornerLift, eaveThickness) - soffitDrop;
        soffitPos.push(x, wy, z);
        soffitUv.push(i / uSegs, v);
      }
    }
    for (let r = 0; r < ringSegs; r++) {
      for (let i = 0; i < uSegs; i++) {
        const a = baseSoffit + r * stride + i;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        soffitIdx.push(a, b, c, b, d, c);
      }
    }

    const fBase = soffitPos.length / 3;
    for (let i = 0; i <= uSegs; i++) {
      const s = (i / uSegs) * 2 - 1;
      const topY = evalSqPagodaY(s, 1, height, cornerLift, eaveThickness) + 0.016;
      const botY = topY - soffitDrop - 0.032;
      const [xt, zt] = sidePointSq(side, s, outerHalf + 0.006);
      const [xi, zi] = sidePointSq(side, s, outerHalf - 0.014);
      soffitPos.push(xt, topY, zt);
      soffitUv.push(i / uSegs, 0);
      soffitPos.push(xt, botY, zt);
      soffitUv.push(i / uSegs, 0.5);
      soffitPos.push(xi, botY + 0.014, zi);
      soffitUv.push(i / uSegs, 1);
    }
    for (let i = 0; i < uSegs; i++) {
      const i0 = fBase + i * 3;
      const i1 = fBase + (i + 1) * 3;
      soffitIdx.push(i0, i0 + 1, i1, i0 + 1, i1 + 1, i1);
      soffitIdx.push(i0 + 1, i0 + 2, i1 + 1, i0 + 2, i1 + 2, i1 + 1);
    }
  }

  const roofGeo = new THREE.BufferGeometry();
  roofGeo.setAttribute('position', new THREE.Float32BufferAttribute(roofPos, 3));
  roofGeo.setAttribute('uv', new THREE.Float32BufferAttribute(roofUv, 2));
  roofGeo.setIndex(roofIdx);
  roofGeo.computeVertexNormals();
  const roofMesh = new THREE.Mesh(roofGeo, realMats.jhingatiRoofMat);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  roof.add(roofMesh);

  const soffitGeo = new THREE.BufferGeometry();
  soffitGeo.setAttribute('position', new THREE.Float32BufferAttribute(soffitPos, 3));
  soffitGeo.setAttribute('uv', new THREE.Float32BufferAttribute(soffitUv, 2));
  soffitGeo.setIndex(soffitIdx);
  soffitGeo.computeVertexNormals();
  const soffitMesh = new THREE.Mesh(soffitGeo, realMats.salWoodMat);
  soffitMesh.receiveShadow = true;
  roof.add(soffitMesh);

  // Full-Length Standing-Seam Jhingati Ribs + Horizontal Courses + Circular Aap-Mukh Eave End Caps
  const clayRibGeos: THREE.BufferGeometry[] = [];
  const ribSubSegs = 7;
  for (let side = 0; side < 4; side++) {
    const sideYaw = (side * Math.PI) / 2;
    const adjustedYaw =
      side === 0 ? 0 : side === 1 ? Math.PI : side === 2 ? Math.PI * 0.5 : -Math.PI * 0.5;
    for (let r = 0; r < ribCountPerSide; r++) {
      const s = -0.94 + (r / Math.max(1, ribCountPerSide - 1)) * 1.88;
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= ribSubSegs; k++) {
        const v = 0.03 + (k / ribSubSegs) * 0.97;
        const half = THREE.MathUtils.lerp(innerHalf, outerHalf + 0.014, v);
        const [x, z] = sidePointSq(side, s, half);
        const y = evalSqPagodaY(s, v, height, cornerLift, eaveThickness) + 0.015;
        pts.push(new THREE.Vector3(x, y, z));
      }
      clayRibGeos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.022, 6, false));

      // Circular embossed Aap-Mukh terracotta tile end cap seated cleanly along eave fascia
      const [ex, ez] = sidePointSq(side, s, outerHalf + 0.018);
      const ey = evalSqPagodaY(s, 1.0, height, cornerLift, eaveThickness) + 0.008;
      const cap = new THREE.Mesh(
        detailGeos.aapMukhMedallionGeo,
        r % 2 === 0 ? realMats.jhingatiRidgeMat : realMats.castBronzeMat,
      );
      cap.position.set(ex, ey, ez);
      cap.rotation.y = adjustedYaw + (sideYaw - sideYaw);
      roof.add(cap);
    }

    for (const vCourse of [0.28, 0.54, 0.78, 0.94]) {
      const half = THREE.MathUtils.lerp(innerHalf, outerHalf, vCourse);
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 8; k++) {
        const s = -0.98 + (k / 8) * 1.96;
        const [x, z] = sidePointSq(side, s, half);
        const y = evalSqPagodaY(s, vCourse, height, cornerLift, eaveThickness) + 0.012;
        pts.push(new THREE.Vector3(x, y, z));
      }
      clayRibGeos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.016, 4, false));
    }
  }
  const mergedClayRibs = mergePrepared(clayRibGeos);
  clayRibGeos.forEach((g) => g.dispose());
  const clayRibMesh = new THREE.Mesh(mergedClayRibs, realMats.jhingatiRidgeMat);
  clayRibMesh.castShadow = true;
  roof.add(clayRibMesh);

  // Gilded Eave Lip Trim + Sculpted Kuna Hip Spines + Makara Dragon Scrolls + Detailed Garuda Finials
  const goldTrimGeos: THREE.BufferGeometry[] = [];
  for (let side = 0; side < 4; side++) {
    const lipPts: THREE.Vector3[] = [];
    for (let k = 0; k <= 10; k++) {
      const s = -1 + (k / 10) * 2;
      const [x, z] = sidePointSq(side, s, outerHalf + 0.012);
      const y = evalSqPagodaY(s, 1, height, cornerLift, eaveThickness) - 0.012;
      lipPts.push(new THREE.Vector3(x, y, z));
    }
    goldTrimGeos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lipPts), 14, 0.022, 6, false));
  }

  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      const hipPts: THREE.Vector3[] = [];
      for (let r = 0; r <= 8; r++) {
        const v = r / 8;
        const h = THREE.MathUtils.lerp(innerHalf, outerHalf + 0.03, v);
        const y =
          evalSqPagodaY(1, Math.min(1, v), height, cornerLift, eaveThickness) +
          0.032 +
          (v > 0.9 ? (v - 0.9) * 0.45 : 0);
        hipPts.push(new THREE.Vector3(sx * h, y, sz * h));
      }
      goldTrimGeos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hipPts), 14, 0.038, 7, false));

      const cornerY = evalSqPagodaY(1, 1, height, cornerLift, eaveThickness) + 0.075;
      const scrollTorus = new THREE.TorusGeometry(0.068, 0.020, 6, 14, Math.PI * 1.45);
      scrollTorus.rotateY(Math.atan2(sx, sz) + Math.PI * 0.5);
      scrollTorus.translate(sx * (outerHalf + 0.03), cornerY + 0.01, sz * (outerHalf + 0.03));
      goldTrimGeos.push(scrollTorus);

      const bird = buildDetailedGarudaCornerFinial(
        realMats,
        detailGeos,
        outerHalf > 2.8 ? 0.44 : 0.35,
      );
      bird.position.set(sx * (outerHalf - 0.06), cornerY - 0.02, sz * (outerHalf - 0.06));
      bird.rotation.y = Math.atan2(sx, sz);
      roof.add(bird);

      // Corner Kinkini Wind-Bell with Iron Chain & Pipal Wind Catcher
      const cChain = new THREE.Mesh(
        new THREE.CylinderGeometry(0.006, 0.006, 0.14, 6),
        realMats.wroughtIronMat,
      );
      cChain.position.set(sx * (outerHalf - 0.16), cornerY - 0.14, sz * (outerHalf - 0.16));
      const cBell = new THREE.Mesh(archGeos.kinkiniBellGeo, realMats.templeBrassMat);
      cBell.scale.setScalar(outerHalf > 2.8 ? 1.35 : 1.08);
      cBell.position.set(sx * (outerHalf - 0.16), cornerY - 0.25, sz * (outerHalf - 0.16));
      const cPipal = new THREE.Mesh(detailGeos.pipalLeafGeo, realMats.antiqueGoldMat);
      cPipal.scale.setScalar(outerHalf > 2.8 ? 1.15 : 0.95);
      cPipal.position.set(sx * (outerHalf - 0.16), cornerY - 0.34, sz * (outerHalf - 0.16));
      cPipal.rotation.y = Math.atan2(sx, sz);
      roof.add(cChain, cBell, cPipal);
    }
  }
  const mergedGoldTrim = mergePrepared(goldTrimGeos);
  goldTrimGeos.forEach((g) => g.dispose());
  const goldTrimMesh = new THREE.Mesh(mergedGoldTrim, realMats.antiqueGoldMat);
  goldTrimMesh.castShadow = true;
  roof.add(goldTrimMesh);

  // Continuous Curved Dhalin Timber Rafters + Carved Tundal-Lip Eave Rafter Shoes + Outer Purlin
  const rafterGeos: THREE.BufferGeometry[] = [];
  const uMax = outerHalf - 0.24;
  for (let side = 0; side < 4; side++) {
    const rotSide =
      side === 0 ? 0 : side === 1 ? Math.PI : side === 2 ? Math.PI * 0.5 : -Math.PI * 0.5;

    // Continuous perimeter timber Nas purlin tying rafters cleanly together behind fascia
    const purlinPts: THREE.Vector3[] = [];
    for (let k = 0; k <= 10; k++) {
      const s = -0.94 + (k / 10) * 1.88;
      const [px, pz] = sidePointSq(side, s, outerHalf - 0.22);
      const py = evalSqPagodaY(s, 0.90, height, cornerLift, eaveThickness) - soffitDrop - 0.055;
      purlinPts.push(new THREE.Vector3(px, py, pz));
    }
    rafterGeos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(purlinPts), 12, 0.032, 6, false));

    for (let r = 0; r < rafterCountPerSide; r++) {
      const frac = rafterCountPerSide === 1 ? 0.5 : r / (rafterCountPerSide - 1);
      const uCoord = THREE.MathUtils.lerp(-uMax, uMax, frac);
      const zStart = Math.max(wallHalf - 0.06, Math.abs(uCoord) + 0.14);
      const zEnd = outerHalf - 0.05;
      if (zEnd - zStart < 0.14) continue;

      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 5; k++) {
        const z = THREE.MathUtils.lerp(zStart, zEnd, k / 5);
        const v = THREE.MathUtils.clamp(
          (z - innerHalf) / Math.max(0.01, outerHalf - innerHalf),
          0,
          1,
        );
        const halfAtV = THREE.MathUtils.lerp(innerHalf, outerHalf, v);
        const uNorm = THREE.MathUtils.clamp(uCoord / Math.max(0.01, halfAtV), -1, 1);
        const wy = evalSqPagodaY(uNorm, v, height, cornerLift, eaveThickness) - soffitDrop - 0.025;
        const [wx, wz] = sidePointSq(side, uNorm, z);
        pts.push(new THREE.Vector3(wx, wy, wz));
      }
      rafterGeos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 6, 0.038, 6, false));

      // Carved Tundal-lip wooden rafter end shoe + brass pin at eave end
      const endPt = pts[pts.length - 1];
      const shoe = new THREE.Mesh(detailGeos.rafterTipGeo, realMats.darkSalWoodMat);
      shoe.position.set(endPt.x, endPt.y + 0.02, endPt.z);
      shoe.rotation.y = rotSide + Math.PI * 0.5;
      const pin = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 5), realMats.templeBrassMat);
      pin.position.set(endPt.x, endPt.y - 0.025, endPt.z);
      roof.add(shoe, pin);
    }

    // Hanging Kinkini Wind-Bells with Chain Drops & Pipal-Leaf Wind Catchers along Eaves
    for (let b = 0; b < bellCountPerSide; b++) {
      const s = -0.72 + (b / Math.max(1, bellCountPerSide - 1)) * 1.44;
      const [bx, bz] = sidePointSq(side, s, outerHalf - 0.12);
      const by = evalSqPagodaY(s, 0.96, height, cornerLift, eaveThickness) - soffitDrop - 0.13;
      const chain = new THREE.Mesh(
        new THREE.CylinderGeometry(0.005, 0.005, 0.10, 5),
        realMats.wroughtIronMat,
      );
      chain.position.set(bx, by + 0.07, bz);
      const bell = new THREE.Mesh(archGeos.kinkiniBellGeo, realMats.templeBrassMat);
      bell.scale.setScalar(0.95);
      bell.position.set(bx, by, bz);
      const pipal = new THREE.Mesh(detailGeos.pipalLeafGeo, realMats.antiqueGoldMat);
      pipal.position.set(bx, by - 0.08, bz);
      pipal.rotation.y = rotSide;
      roof.add(chain, bell, pipal);
    }
  }
  const mergedRafters = mergePrepared(rafterGeos);
  rafterGeos.forEach((g) => g.dispose());
  const rafterMesh = new THREE.Mesh(mergedRafters, realMats.salWoodMat);
  rafterMesh.castShadow = true;
  roof.add(rafterMesh);

  return roof;
}

/**
 * Builds the ultra-detailed authentic Nepali Pagoda Shrine (Ganesh Mandir) with:
 * - Isolated real-life Nepali color scheme (oiled Sal wood, kiln Jhingati terracotta, Dachi-Appa brick,
 *   Himalayan granite & weathered limestone, sanctum cream interior, fine-chased gold/brass/bronze)
 * - Molded stepped Pitha plinth, Chandrasila moonstone & bullnose granite approach stairs
 * - Sanctum interior with recessed Puja niches, oil diyas & coffered lotus ceiling mandala
 * - Upper story dormer/window geometry fixed (zero roof clipping, 3D Tikijhya lattice + idols)
 * - Ultra-detailed Ganesha, Mushika, Thalis, Sukunda lamps, Garuda finials & acoustic bronze bells
 */
export function buildPumdikotDetailedGaneshPagoda(
  mats: PumdikotPbrMaterials,
  bellOut: THREE.Group[],
  beaconLights: THREE.PointLight[],
  _createHangingBronzeBellFn: (m: PumdikotPbrMaterials, scale?: number) => THREE.Group,
): THREE.Group {
  const realMats = getGaneshPagodaRealMaterials(mats);
  const archGeos = getGaneshArchSharedGeos();
  const detailGeos = getGaneshDetailSharedGeos();

  const pagoda = new THREE.Group();
  pagoda.name = 'PumdikotGaneshPagodaShrine';

  const deckY = 0.56;

  // =========================================================================
  // 1. MOLDED STEPPED PITHA PLINTH (6.9m x 6.9m), BRICK DADOES & STAIRS
  // =========================================================================
  const p1Basalt = new THREE.Mesh(
    createUvScaledBox(6.98, 0.08, 6.98, 1.2, 0.35),
    realMats.carvedStoneTrimMat,
  );
  p1Basalt.position.y = 0.04;
  p1Basalt.receiveShadow = true;

  const p1 = new THREE.Mesh(
    createUvScaledBox(6.90, 0.18, 6.90, 1.2, 0.35),
    realMats.granitePlinthMat,
  );
  p1.position.y = 0.17;
  p1.receiveShadow = true;
  p1.castShadow = true;

  const p1Cornice = new THREE.Mesh(
    createUvScaledBox(7.00, 0.045, 7.00, 1.2, 0.35),
    realMats.carvedStoneTrimMat,
  );
  p1Cornice.position.y = 0.28;

  const p2Basalt = new THREE.Mesh(
    createUvScaledBox(6.22, 0.055, 6.22, 1.2, 0.35),
    realMats.carvedStoneTrimMat,
  );
  p2Basalt.position.y = 0.325;

  const p2 = new THREE.Mesh(
    createUvScaledBox(6.10, 0.21, 6.10, 1.2, 0.35),
    realMats.limestoneWallMat,
  );
  p2.position.y = 0.455;
  p2.receiveShadow = true;
  p2.castShadow = true;
  pagoda.add(p1Basalt, p1, p1Cornice, p2Basalt, p2);

  for (const side of [0, 1, 2, 3]) {
    const rot = (side * Math.PI) / 2;
    const offsets = side === 0 ? [-2.42, 2.42] : [-1.95, 0, 1.95];
    for (const off of offsets) {
      const dado = buildRealBrickDadoPanel(0.76, 0.135, 1, realMats, detailGeos);
      dado.rotation.y = rot - Math.PI * 0.5;
      dado.position.set(
        Math.sin(rot) * 3.05 + Math.cos(rot) * off,
        0.455,
        Math.cos(rot) * 3.05 - Math.sin(rot) * off,
      );
      dado.userData.nonCollidable = true;
      pagoda.add(dado);
    }
  }

  for (const sx of [-3.24, 3.24]) {
    for (const sz of [-3.24, 3.24]) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.28), realMats.carvedStoneTrimMat);
      pad.position.set(sx, 0.32, sz);
      pad.userData.nonCollidable = true;
      const fin = new THREE.Mesh(detailGeos.miniKalashGeo, realMats.templeBrassMat);
      fin.scale.setScalar(0.82);
      fin.position.set(sx, 0.34, sz);
      fin.userData.nonCollidable = true;
      pagoda.add(pad, fin);
    }
  }

  // Semicircular Chandrasila Moonstone Threshold
  const chandrasila = new THREE.Group();
  chandrasila.position.set(0, 0.0, 4.33);
  chandrasila.userData.nonCollidable = true;
  const cOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(1.48, 1.50, 0.018, 24, 1, false, -Math.PI * 0.5, Math.PI),
    realMats.carvedStoneTrimMat,
  );
  cOuter.position.y = 0.009;
  const cInner = new THREE.Mesh(
    new THREE.CylinderGeometry(1.12, 1.14, 0.018, 20, 1, false, -Math.PI * 0.5, Math.PI),
    realMats.granitePlinthMat,
  );
  cInner.position.y = 0.014;
  const cBrassArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.016, 6, 20, Math.PI),
    realMats.templeBrassMat,
  );
  cBrassArc.rotation.x = Math.PI * 0.5;
  cBrassArc.position.y = 0.022;
  chandrasila.add(cOuter, cInner, cBrassArc);
  for (let p = 0; p < 7; p++) {
    const a = -Math.PI * 0.4 + (p / 6) * Math.PI * 0.8;
    const pet = new THREE.Mesh(detailGeos.cuppedPetalGeo, realMats.antiqueGoldMat);
    pet.scale.set(0.85, 0.85, 0.4);
    pet.position.set(Math.sin(a) * 0.78, 0.020, Math.cos(a) * 0.78);
    pet.rotation.order = 'YXZ';
    pet.rotation.y = a;
    pet.rotation.x = Math.PI * 0.48;
    chandrasila.add(pet);
  }
  pagoda.add(chandrasila);

  // 3-Step Carved Bullnose Granite Approach Stairs
  const stairSteps = 3;
  const stepH = deckY / stairSteps;
  const zFrontStart = 4.33;
  const stepRun = (zFrontStart - 3.05) / stairSteps;
  const bullnoseGeo = new THREE.CylinderGeometry(0.020, 0.020, 3.08, 10);
  bullnoseGeo.rotateZ(Math.PI * 0.5);
  const brassNosingGeo = new THREE.BoxGeometry(2.88, 0.010, 0.018);

  for (let s = 0; s < stairSteps; s++) {
    const topY = (s + 1) * stepH;
    const frontZ = zFrontStart - s * stepRun;
    const centerZ = frontZ - stepRun * 0.5;
    const riser = new THREE.Mesh(
      createUvScaledBox(3.04, stepH - 0.02, stepRun + 0.04, 1.0, 0.35),
      realMats.granitePlinthMat,
    );
    riser.position.set(0, topY - stepH * 0.5 - 0.01, centerZ - 0.01);
    riser.receiveShadow = true;
    riser.userData.nonCollidable = true;

    const tread = new THREE.Mesh(
      createUvScaledBox(3.08, 0.040, stepRun + 0.05, 1.0, 0.35),
      realMats.limestoneWallMat,
    );
    tread.position.set(0, topY - 0.020, centerZ);
    tread.receiveShadow = true;
    tread.userData.nonCollidable = true;

    const bull = new THREE.Mesh(bullnoseGeo, realMats.carvedStoneTrimMat);
    bull.position.set(0, topY - 0.020, frontZ + 0.022);
    bull.userData.nonCollidable = true;

    const nosing = new THREE.Mesh(brassNosingGeo, realMats.templeBrassMat);
    nosing.position.set(0, topY + 0.002, frontZ + 0.004);
    nosing.userData.nonCollidable = true;
    pagoda.add(riser, tread, bull, nosing);

    for (const rx of [-0.94, 0, 0.94]) {
      const dado = buildRealBrickDadoPanel(0.58, 0.10, 1, realMats, detailGeos);
      dado.rotation.y = -Math.PI * 0.5;
      dado.position.set(rx, topY - stepH * 0.5 - 0.01, frontZ + 0.008);
      dado.userData.nonCollidable = true;
      pagoda.add(dado);
    }
  }

  for (const sx of [-1.68, 1.68]) {
    const sideSign = Math.sign(sx);
    const cheekBase = new THREE.Mesh(
      createUvScaledBox(0.32, 0.44, 1.24, 0.8, 0.35),
      realMats.granitePlinthMat,
    );
    cheekBase.position.set(sx, 0.22, 3.66);
    cheekBase.castShadow = true;
    cheekBase.userData.nonCollidable = true;

    const cheekScroll = new THREE.Mesh(archGeos.cheekScrollGeo, realMats.carvedStoneTrimMat);
    cheekScroll.position.set(sx, 0.0, 3.04);
    cheekScroll.castShadow = true;
    cheekScroll.userData.nonCollidable = true;

    const outerDado = buildRealBrickDadoPanel(0.76, 0.18, sideSign, realMats, detailGeos);
    outerDado.position.set(sx + sideSign * 0.16, 0.24, 3.66);
    outerDado.userData.nonCollidable = true;

    const newelPed = new THREE.Mesh(
      createUvScaledBox(0.38, 0.48, 0.40, 0.7, 0.35),
      realMats.carvedStoneTrimMat,
    );
    newelPed.position.set(sx, 0.24, 4.24);
    newelPed.userData.nonCollidable = true;
    const newelCap = new THREE.Mesh(
      createUvScaledBox(0.42, 0.06, 0.44, 0.7, 0.35),
      realMats.limestoneWallMat,
    );
    newelCap.position.set(sx, 0.51, 4.24);
    newelCap.userData.nonCollidable = true;

    const purna = new THREE.Mesh(archGeos.purnaKalashGeo, realMats.templeBrassMat);
    purna.position.set(sx, 0.54, 4.24);
    purna.castShadow = true;
    purna.userData.nonCollidable = true;

    const coconut = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), realMats.salWoodMat);
    coconut.scale.set(0.95, 1.25, 0.95);
    coconut.position.set(sx, 0.88, 4.24);
    coconut.userData.nonCollidable = true;

    for (let m = 0; m < 6; m++) {
      const ma = (m / 6) * Math.PI * 2;
      const lf = new THREE.Mesh(detailGeos.belLeafGeo, realMats.belLeafMat);
      lf.scale.setScalar(1.1);
      lf.position.set(sx + Math.cos(ma) * 0.048, 0.84, 4.24 + Math.sin(ma) * 0.048);
      lf.rotation.order = 'YXZ';
      lf.rotation.y = -ma + Math.PI * 0.5;
      lf.rotation.x = 0.28;
      lf.userData.nonCollidable = true;
      pagoda.add(lf);
    }

    pagoda.add(cheekBase, cheekScroll, outerDado, newelPed, newelCap, purna, coconut);
  }

  // =========================================================================
  // 2. SANCTUM WALLS, INTERIOR PUJA NICHES, COFFERED LOTUS CEILING & PORTAL
  // =========================================================================
  const backWall = new THREE.Mesh(
    createUvScaledBox(3.54, 2.75, 0.46, 1.1, 0.35),
    realMats.limestoneWallMat,
  );
  backWall.position.set(0, deckY + 1.375, -1.55);
  backWall.castShadow = true;
  backWall.receiveShadow = true;

  const backBaseTrim = new THREE.Mesh(
    createUvScaledBox(3.64, 0.24, 0.52, 1.1, 0.35),
    realMats.granitePlinthMat,
  );
  backBaseTrim.position.set(0, deckY + 0.12, -1.55);
  const backBeltTrim = new THREE.Mesh(
    createUvScaledBox(3.64, 0.10, 0.52, 1.1, 0.35),
    realMats.carvedStoneTrimMat,
  );
  backBeltTrim.position.set(0, deckY + 0.72, -1.55);
  const backBrickFrieze = new THREE.Mesh(
    createUvScaledBox(3.60, 0.40, 0.50, 1.1, 0.35),
    realMats.dachiBrickMat,
  );
  backBrickFrieze.position.set(0, deckY + 2.52, -1.55);
  pagoda.add(backWall, backBaseTrim, backBeltTrim, backBrickFrieze);

  // Warm cream sanctum interior lining + dark stone arched Puja niches + oil diyas
  const innerBackPanel = new THREE.Mesh(
    createUvScaledBox(2.58, 2.26, 0.04, 1.0, 0.35),
    realMats.sanctumInteriorMat,
  );
  innerBackPanel.position.set(0, deckY + 1.24, -1.30);
  innerBackPanel.receiveShadow = true;
  pagoda.add(innerBackPanel);

  for (const sx of [-1, 1]) {
    const sideWall = new THREE.Mesh(
      createUvScaledBox(0.46, 2.75, 3.54, 1.1, 0.35),
      realMats.limestoneWallMat,
    );
    sideWall.position.set(sx * 1.55, deckY + 1.375, 0);
    sideWall.castShadow = true;
    sideWall.receiveShadow = true;

    const sideBaseTrim = new THREE.Mesh(
      createUvScaledBox(0.52, 0.24, 3.64, 1.1, 0.35),
      realMats.granitePlinthMat,
    );
    sideBaseTrim.position.set(sx * 1.55, deckY + 0.12, 0);
    const sideBeltTrim = new THREE.Mesh(
      createUvScaledBox(0.52, 0.10, 3.64, 1.1, 0.35),
      realMats.carvedStoneTrimMat,
    );
    sideBeltTrim.position.set(sx * 1.55, deckY + 0.72, 0);
    const sideBrickFrieze = new THREE.Mesh(
      createUvScaledBox(0.50, 0.40, 3.60, 1.1, 0.35),
      realMats.dachiBrickMat,
    );
    sideBrickFrieze.position.set(sx * 1.55, deckY + 2.52, 0);
    pagoda.add(sideWall, sideBaseTrim, sideBeltTrim, sideBrickFrieze);

    // Interior warm cream lining + Recessed Carved Stone Puja Niche + Diyo Lamp
    const innerSide = new THREE.Mesh(
      createUvScaledBox(0.04, 2.26, 2.58, 1.0, 0.35),
      realMats.sanctumInteriorMat,
    );
    innerSide.position.set(sx * 1.30, deckY + 1.24, 0.05);
    innerSide.receiveShadow = true;
    pagoda.add(innerSide);

    const niche = new THREE.Group();
    niche.position.set(sx * 1.27, deckY + 1.18, 0.05);
    niche.rotation.y = sx > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
    niche.userData.nonCollidable = true;
    const nFrame = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.74, 0.06), realMats.salWoodMat);
    const nBack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.58, 0.05), realMats.darkSalWoodMat);
    nBack.position.z = 0.015;
    const nSill = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.06, 0.14), realMats.carvedStoneTrimMat);
    nSill.position.set(0, -0.37, 0.05);
    const nArch = new THREE.Mesh(archGeos.winToranaCrestGeo, realMats.antiqueGoldMat);
    nArch.scale.setScalar(0.46);
    nArch.position.set(0, 0.14, 0.045);
    const nLamp = createRealisticDiyoFireRig({
      includeGheeBowlRadius: 0.052,
      includeWick: true,
      flameRadius: 0.018,
      flameHeight: 0.075,
      haloScale: 0.22,
      wickLeanZ: 0.015,
    });
    nLamp.position.set(0, -0.32, 0.08);
    niche.add(nFrame, nBack, nSill, nArch, nLamp);
    pagoda.add(niche);

    // Exterior Dadoes & Ankhi-Jhyal Windows
    for (const dz of [-1.05, 1.05]) {
      const wallDado = buildRealBrickDadoPanel(0.86, 0.32, sx, realMats, detailGeos);
      wallDado.position.set(sx * 1.78, deckY + 0.46, dz);
      pagoda.add(wallDado);
    }

    const winGroup = buildRealAnkhiJhyalWindow(realMats, archGeos, detailGeos, 0.96);
    winGroup.position.set(sx * 1.79, deckY + 1.50, 0.0);
    winGroup.rotation.y = sx > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    pagoda.add(winGroup);
  }

  // Coffered Sal-Wood Sanctum Ceiling + Carved 12-Petal Golden Lotus Mandala above Ganesha
  const ceilingSlab = new THREE.Mesh(
    new THREE.BoxGeometry(2.74, 0.08, 2.74),
    realMats.darkSalWoodMat,
  );
  ceilingSlab.position.set(0, deckY + 2.68, -0.05);
  ceilingSlab.userData.nonCollidable = true;
  pagoda.add(ceilingSlab);
  const ceilingRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.035, 8, 24),
    realMats.templeBrassMat,
  );
  ceilingRing.rotation.x = Math.PI * 0.5;
  ceilingRing.position.set(0, deckY + 2.63, -0.15);
  ceilingRing.userData.nonCollidable = true;
  pagoda.add(ceilingRing);
  for (let p = 0; p < 12; p++) {
    const a = (p / 12) * Math.PI * 2;
    const pet = new THREE.Mesh(detailGeos.cuppedPetalGeo, realMats.antiqueGoldMat);
    pet.scale.setScalar(0.85);
    pet.position.set(Math.cos(a) * 0.34, deckY + 2.63, -0.15 + Math.sin(a) * 0.34);
    pet.rotation.order = 'YXZ';
    pet.rotation.y = Math.PI * 0.5 - a;
    pet.rotation.x = Math.PI * 0.5;
    pet.userData.nonCollidable = true;
    pagoda.add(pet);
  }

  // Rear Exterior Ankhi-Jhyal Window + Dadoes
  const backWin = buildRealAnkhiJhyalWindow(realMats, archGeos, detailGeos, 0.96);
  backWin.position.set(0, deckY + 1.50, -1.79);
  backWin.rotation.y = Math.PI;
  pagoda.add(backWin);
  for (const dx of [-1.05, 1.05]) {
    const backDado = buildRealBrickDadoPanel(0.86, 0.32, 1, realMats, detailGeos);
    backDado.rotation.y = Math.PI * 0.5;
    backDado.position.set(dx, deckY + 0.46, -1.78);
    pagoda.add(backDado);
  }

  // Corner Pilasters + Upper Wall Dentil Frieze Ring
  for (const sx of [-1.72, 1.72]) {
    for (const sz of [-1.72, 1.72]) {
      const pilBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), realMats.carvedStoneTrimMat);
      pilBase.position.set(sx, deckY + 0.14, sz);
      const pilShaft = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.15, 0.22), realMats.salWoodMat);
      pilShaft.position.set(sx, deckY + 1.35, sz);
      pilShaft.castShadow = true;
      const pilCap = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.28), realMats.carvedStoneTrimMat);
      pilCap.position.set(sx, deckY + 2.48, sz);
      pagoda.add(pilBase, pilShaft, pilCap);
    }
  }

  const wallDentilGeo = new THREE.BoxGeometry(0.09, 0.09, 0.12);
  for (let side = 0; side < 4; side++) {
    const rot = (side * Math.PI) / 2;
    for (let d = -5; d <= 5; d++) {
      const off = d * 0.29;
      const dentil = new THREE.Mesh(
        wallDentilGeo,
        d % 2 === 0 ? realMats.antiqueGoldMat : realMats.salWoodMat,
      );
      dentil.rotation.y = rot;
      dentil.position.set(
        Math.sin(rot) * 1.81 + Math.cos(rot) * off,
        deckY + 2.71,
        Math.cos(rot) * 1.81 - Math.sin(rot) * off,
      );
      pagoda.add(dentil);
    }
  }

  // Front Sanctum Carved Portal Jambs (Dhwakha), Threshold & Grand Torana
  const threshold = new THREE.Mesh(
    createUvScaledBox(2.75, 0.08, 0.56, 1.0, 0.35),
    realMats.carvedStoneTrimMat,
  );
  threshold.position.set(0, deckY + 0.04, 1.66);
  const thresholdBrass = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.014, 0.08), realMats.templeBrassMat);
  thresholdBrass.position.set(0, deckY + 0.084, 1.82);
  pagoda.add(threshold, thresholdBrass);

  for (const sx of [-1, 1]) {
    const jambBase = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.26, 0.48), realMats.carvedStoneTrimMat);
    jambBase.position.set(sx * 1.24, deckY + 0.13, 1.66);
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.26, 0.38), realMats.salWoodMat);
    jamb.position.set(sx * 1.24, deckY + 1.38, 1.66);
    jamb.castShadow = true;

    const brassBand = new THREE.Mesh(new THREE.BoxGeometry(0.075, 2.05, 0.045), realMats.templeBrassMat);
    brassBand.position.set(sx * 1.24, deckY + 1.38, 1.86);

    const engCol = new THREE.Mesh(archGeos.winColonnetteGeo, realMats.darkSalWoodMat);
    engCol.scale.set(1.15, 2.15 / 1.16, 1.15);
    engCol.position.set(sx * 1.08, deckY + 0.26, 1.78);

    const pataka = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.52, 0.018), realMats.sindoorCrimsonMat);
    pataka.position.set(sx * 1.38, deckY + 1.56, 1.86);
    const patakaTip = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.16, 4), realMats.antiqueGoldMat);
    patakaTip.rotation.x = Math.PI;
    patakaTip.rotation.y = Math.PI * 0.25;
    patakaTip.position.set(sx * 1.38, deckY + 0.72, 1.86);
    pagoda.add(jambBase, jamb, brassBand, engCol, pataka, patakaTip);
  }

  const lintelLower = new THREE.Mesh(new THREE.BoxGeometry(3.02, 0.16, 0.44), realMats.salWoodMat);
  lintelLower.position.set(0, deckY + 2.42, 1.66);
  const lintelUpper = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.18, 0.52), realMats.darkSalWoodMat);
  lintelUpper.position.set(0, deckY + 2.58, 1.70);
  const lintelTrim = new THREE.Mesh(new THREE.BoxGeometry(3.36, 0.05, 0.05), realMats.templeBrassMat);
  lintelTrim.position.set(0, deckY + 2.66, 1.94);
  pagoda.add(lintelLower, lintelUpper, lintelTrim);

  const toranaGroup = buildRealGrandGaneshTorana(realMats, archGeos, detailGeos);
  toranaGroup.position.set(0, deckY + 2.34, 1.90);
  toranaGroup.userData.nonCollidable = true;
  pagoda.add(toranaGroup);

  // =========================================================================
  // 3. FOUR OUTER THAMA COLUMNS, METHA BRACKETS, JHALA BEAMS & TUDAL STRUTS
  // =========================================================================
  for (const sx of [-2.40, 2.40]) {
    for (const sz of [-2.40, 2.40]) {
      const colRoot = new THREE.Group();
      colRoot.position.set(sx, deckY, sz);

      const base1 = new THREE.Mesh(
        createUvScaledBox(0.52, 0.14, 0.52, 0.8, 0.35),
        realMats.carvedStoneTrimMat,
      );
      base1.position.y = 0.07;
      const base2 = new THREE.Mesh(
        createUvScaledBox(0.42, 0.14, 0.42, 0.8, 0.35),
        realMats.granitePlinthMat,
      );
      base2.position.y = 0.21;
      const baseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.07, 16), realMats.castBronzeMat);
      baseCollar.position.y = 0.315;
      colRoot.add(base1, base2, baseCollar);

      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2;
        const pet = new THREE.Mesh(
          detailGeos.cuppedPetalGeo,
          p % 2 === 0 ? realMats.carvedStoneTrimMat : realMats.castBronzeMat,
        );
        pet.scale.setScalar(0.58);
        pet.position.set(Math.sin(a) * 0.21, 0.26, Math.cos(a) * 0.21);
        pet.rotation.order = 'YXZ';
        pet.rotation.y = a;
        pet.rotation.x = 0.48;
        colRoot.add(pet);
      }

      const shaft = new THREE.Mesh(archGeos.thamaShaftGeo, realMats.salWoodMat);
      shaft.position.y = 0.34;
      shaft.castShadow = true;
      colRoot.add(shaft);

      for (const ry of [0.56, 1.16, 1.95, 2.34]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.158, 0.018, 7, 18), realMats.templeBrassMat);
        ring.rotation.x = Math.PI * 0.5;
        ring.position.y = ry;
        colRoot.add(ring);
      }

      const abacus = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.08, 0.50), realMats.darkSalWoodMat);
      abacus.position.y = 2.54;
      const methaX = new THREE.Mesh(archGeos.methaBracketGeo, realMats.salWoodMat);
      methaX.position.y = 2.64;
      const methaZ = new THREE.Mesh(archGeos.methaBracketGeo, realMats.salWoodMat);
      methaZ.rotation.y = Math.PI * 0.5;
      methaZ.position.y = 2.64;
      colRoot.add(abacus, methaX, methaZ);

      for (const [dx, dz] of [
        [0.42, 0],
        [-0.42, 0],
        [0, 0.42],
        [0, -0.42],
      ]) {
        const drop = new THREE.Mesh(detailGeos.miniKalashGeo, realMats.castBronzeMat);
        drop.scale.setScalar(0.42);
        drop.rotation.x = Math.PI;
        drop.position.set(dx, 2.68, dz);
        drop.userData.nonCollidable = true;
        colRoot.add(drop);
      }
      pagoda.add(colRoot);
    }
  }

  for (let side = 0; side < 4; side++) {
    const rot = (side * Math.PI) / 2;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(5.16, 0.18, 0.22), realMats.salWoodMat);
    beam.position.set(Math.sin(rot) * 2.40, deckY + 2.74, Math.cos(rot) * 2.40);
    beam.rotation.y = rot;
    beam.castShadow = true;
    beam.userData.nonCollidable = true;
    pagoda.add(beam);

    for (const off of [-1.45, 0, 1.45]) {
      const ros = buildRealAshtamangalaRosette(realMats, detailGeos, 0.72);
      ros.rotation.y = rot;
      ros.position.set(
        Math.sin(rot) * 2.515 + Math.cos(rot) * off,
        deckY + 2.74,
        Math.cos(rot) * 2.515 - Math.sin(rot) * off,
      );
      ros.userData.nonCollidable = true;
      pagoda.add(ros);
    }
  }

  for (let t = 0; t < 8; t++) {
    const a = ((t + 0.5) / 8) * Math.PI * 2;
    const tudal = buildRealGaneshTudalStrut(1.06, realMats, archGeos, detailGeos);
    tudal.position.set(Math.sin(a) * 2.15, deckY + 2.45, Math.cos(a) * 2.15);
    tudal.rotation.order = 'YXZ';
    tudal.rotation.y = a;
    tudal.rotation.x = 0.56;
    tudal.userData.nonCollidable = true;
    pagoda.add(tudal);
  }

  // =========================================================================
  // 4. TWO-TIER JHINGATI ROOFS, FIXED UPPER BRICK STORY & CHHATRA GAJUR
  // =========================================================================
  const roof1 = buildDetailedGaneshPagodaRoof({
    outerHalf: 3.24,
    innerHalf: 1.44,
    height: 1.32,
    cornerLift: 0.30,
    eaveThickness: 0.085,
    wallHalf: 1.76,
    ribCountPerSide: 19,
    rafterCountPerSide: 13,
    bellCountPerSide: 5,
    realMats,
    archGeos,
    detailGeos,
  });
  roof1.position.y = deckY + 2.75;
  pagoda.add(roof1);

  const midCoreBaseCollar = new THREE.Mesh(
    createUvScaledBox(3.04, 0.14, 3.04, 1.0, 0.35),
    realMats.darkSalWoodMat,
  );
  midCoreBaseCollar.position.y = deckY + 4.02;
  midCoreBaseCollar.userData.nonCollidable = true;
  const midCoreGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(3.08, 0.045, 3.08), realMats.antiqueGoldMat);
  midCoreGoldTrim.position.y = deckY + 4.09;
  midCoreGoldTrim.userData.nonCollidable = true;
  pagoda.add(midCoreBaseCollar, midCoreGoldTrim);

  // Seated corner stone pedestals + mini Kalash finials cleanly on flat collar corners (ZERO clipping!)
  for (const sx of [-1.46, 1.46]) {
    for (const sz of [-1.46, 1.46]) {
      const cPed = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.18), realMats.carvedStoneTrimMat);
      cPed.position.set(sx, deckY + 4.135, sz);
      cPed.userData.nonCollidable = true;
      const cFin = new THREE.Mesh(detailGeos.miniKalashGeo, realMats.antiqueGoldMat);
      cFin.scale.setScalar(0.68);
      cFin.position.set(sx, deckY + 4.16, sz);
      cFin.userData.nonCollidable = true;
      pagoda.add(cPed, cFin);
    }
  }

  // Upper Brick Lantern Story (midCore) + Pilasters + Dentil Cornice
  const midCore = new THREE.Mesh(
    createUvScaledBox(2.86, 1.24, 2.86, 1.1, 0.35),
    realMats.dachiBrickMat,
  );
  midCore.position.y = deckY + 4.56;
  midCore.castShadow = true;
  midCore.userData.nonCollidable = true;
  pagoda.add(midCore);

  for (const sx of [-1.42, 1.42]) {
    for (const sz of [-1.42, 1.42]) {
      const mPil = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.18, 0.18), realMats.salWoodMat);
      mPil.position.set(sx, deckY + 4.56, sz);
      mPil.userData.nonCollidable = true;
      pagoda.add(mPil);
    }
  }

  const upperCornice = new THREE.Mesh(new THREE.BoxGeometry(3.04, 0.10, 3.04), realMats.darkSalWoodMat);
  upperCornice.position.y = deckY + 5.14;
  upperCornice.userData.nonCollidable = true;
  pagoda.add(upperCornice);
  for (let side = 0; side < 4; side++) {
    const rot = (side * Math.PI) / 2;
    for (let d = -4; d <= 4; d++) {
      const den = new THREE.Mesh(
        wallDentilGeo,
        d % 2 === 0 ? realMats.antiqueGoldMat : realMats.salWoodMat,
      );
      den.scale.setScalar(0.85);
      den.rotation.y = rot;
      den.position.set(
        Math.sin(rot) * 1.48 + Math.cos(rot) * (d * 0.28),
        deckY + 5.05,
        Math.cos(rot) * 1.48 - Math.sin(rot) * (d * 0.28),
      );
      den.userData.nonCollidable = true;
      pagoda.add(den);
    }
  }

  // 4 Cardinal Full-Detail Upper Story Shrine Windows (Tikijhya lattice + corbels + relief idol + crest!)
  const midSlatGeo = new THREE.BoxGeometry(0.016, 0.56, 0.020);
  for (let side = 0; side < 4; side++) {
    const a = (side * Math.PI) / 2;
    const ng = new THREE.Group();
    ng.rotation.y = a;
    ng.position.set(Math.sin(a) * 1.44, deckY + 4.58, Math.cos(a) * 1.44);
    ng.userData.nonCollidable = true;

    const back = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.68, 0.04), realMats.darkSalWoodMat);
    const ember = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.58), realMats.emberMat);
    ember.position.z = 0.022;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.78, 0.07), realMats.salWoodMat);
    frame.position.z = -0.015;
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.075, 0.19), realMats.salWoodMat);
    sill.position.set(0, -0.39, 0.055);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.085, 0.20), realMats.darkSalWoodMat);
    lintel.position.set(0, 0.39, 0.06);

    for (const bx of [-0.32, 0, 0.32]) {
      const corb = new THREE.Mesh(archGeos.winCorbelGeo, realMats.darkSalWoodMat);
      corb.scale.setScalar(0.68);
      corb.position.set(bx, -0.43, 0.06);
      ng.add(corb);
    }

    for (const sx of [-1, 1] as const) {
      const col = new THREE.Mesh(archGeos.winColonnetteGeo, realMats.salWoodMat);
      col.scale.setScalar(0.62);
      col.position.set(sx * 0.36, -0.35, 0.065);
      const wing = new THREE.Mesh(
        sx < 0 ? archGeos.winWingBracketLeftGeo : archGeos.winWingBracketGeo,
        realMats.salWoodMat,
      );
      wing.scale.setScalar(0.65);
      wing.position.set(sx * 0.42, 0.36, 0.065);
      ng.add(col, wing);
    }

    // 3D Diagonal Tikijhya Latticework inside upper window recess
    for (const rz of [-0.72, 0.72]) {
      for (const off of [-0.15, 0.0, 0.15]) {
        const sl = new THREE.Mesh(midSlatGeo, realMats.salWoodMat);
        sl.position.set(off, 0, rz < 0 ? 0.036 : 0.044);
        sl.rotation.z = rz;
        ng.add(sl);
      }
    }

    // Centered gilded miniature shrine emblem & Torana crest cleanly framed above sill
    const innerArch = new THREE.Mesh(archGeos.winToranaCrestGeo, realMats.antiqueGoldMat);
    innerArch.scale.setScalar(0.56);
    innerArch.position.set(0, 0.06, 0.068);
    const emblem = new THREE.Mesh(detailGeos.miniKalashGeo, realMats.antiqueGoldMat);
    emblem.scale.setScalar(0.88);
    emblem.position.set(0, -0.28, 0.078);
    const topCrest = new THREE.Mesh(archGeos.winToranaCrestGeo, realMats.templeBrassMat);
    topCrest.scale.setScalar(0.50);
    topCrest.position.set(0, 0.43, 0.068);
    const topRos = buildRealAshtamangalaRosette(realMats, detailGeos, 0.55);
    topRos.position.set(0, 0.48, 0.088);

    ng.add(back, ember, frame, sill, lintel, innerArch, emblem, topCrest, topRos);
    pagoda.add(ng);
  }

  // Tier 2 Upper Jhingati Pagoda Roof
  const roof2 = buildDetailedGaneshPagodaRoof({
    outerHalf: 2.34,
    innerHalf: 0.44,
    height: 1.18,
    cornerLift: 0.24,
    eaveThickness: 0.075,
    wallHalf: 1.42,
    ribCountPerSide: 13,
    rafterCountPerSide: 11,
    bellCountPerSide: 3,
    realMats,
    archGeos,
    detailGeos,
  });
  roof2.position.y = deckY + 4.94;
  pagoda.add(roof2);

  // Monumental Harmika + Chhatra Parasol + Chains + Gajur Spire
  const summitY = deckY + 6.08;
  const summitGroup = new THREE.Group();
  summitGroup.position.y = summitY;
  summitGroup.userData.nonCollidable = true;

  const harmikaBase = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.14, 0.96), realMats.salWoodMat);
  harmikaBase.position.y = 0.05;
  const harmikaGold = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.16, 0.84), realMats.antiqueGoldMat);
  harmikaGold.position.y = 0.18;
  const harmikaCap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.055, 0.92), realMats.templeBrassMat);
  harmikaCap.position.y = 0.28;
  summitGroup.add(harmikaBase, harmikaGold, harmikaCap);

  for (let p = 0; p < 12; p++) {
    const a = (p / 12) * Math.PI * 2;
    const pet = new THREE.Mesh(detailGeos.cuppedPetalGeo, realMats.antiqueGoldMat);
    pet.scale.setScalar(0.95);
    pet.position.set(Math.sin(a) * 0.42, 0.26, Math.cos(a) * 0.42);
    pet.rotation.order = 'YXZ';
    pet.rotation.y = a;
    pet.rotation.x = 0.34;
    summitGroup.add(pet);
  }

  const mainGajur = new THREE.Mesh(archGeos.harmikaGajurGeo, realMats.antiqueGoldMat);
  mainGajur.position.y = 0.30;
  mainGajur.castShadow = true;

  const chhatraDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.42, 0.06, 18),
    realMats.antiqueGoldMat,
  );
  chhatraDisc.position.y = 1.24;
  const chhatraRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.41, 0.016, 6, 20),
    realMats.templeBrassMat,
  );
  chhatraRim.rotation.x = Math.PI * 0.5;
  chhatraRim.position.y = 1.21;
  summitGroup.add(mainGajur, chhatraDisc, chhatraRim);

  for (let cb = 0; cb < 8; cb++) {
    const a = (cb / 8) * Math.PI * 2;
    const bell = new THREE.Mesh(archGeos.kinkiniBellGeo, realMats.templeBrassMat);
    bell.scale.setScalar(0.58);
    bell.position.set(Math.cos(a) * 0.38, 1.15, Math.sin(a) * 0.38);
    summitGroup.add(bell);
  }

  for (const sx of [-0.38, 0.38]) {
    for (const sz of [-0.38, 0.38]) {
      const cUrn = new THREE.Mesh(detailGeos.miniKalashGeo, realMats.templeBrassMat);
      cUrn.scale.setScalar(0.88);
      cUrn.position.set(sx, 0.30, sz);
      const chainCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.72, 1.21, sz * 0.72),
        new THREE.Vector3(sx * 0.90, 0.78, sz * 0.90),
        new THREE.Vector3(sx, 0.50, sz),
      ]);
      const chain = new THREE.Mesh(
        new THREE.TubeGeometry(chainCurve, 8, 0.010, 5, false),
        realMats.antiqueGoldMat,
      );
      summitGroup.add(cUrn, chain);
    }
  }

  const flagStaff = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.016, 1.05, 8),
    realMats.antiqueGoldMat,
  );
  flagStaff.position.set(0.22, 0.80, 0);
  const flagBanner = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.44, 0.012),
    realMats.sindoorCrimsonMat,
  );
  flagBanner.position.set(0.36, 1.05, 0);
  summitGroup.add(flagStaff, flagBanner);
  pagoda.add(summitGroup);

  // =========================================================================
  // 5. SEATED GANESHA MURTI, MUSHIKA VAHANA, PUJA THALIS, BELLS & SUKUNDAS
  // =========================================================================
  const ganesh = buildDetailedGaneshMurtiAndThrone(realMats, detailGeos);
  ganesh.position.set(0, deckY, -0.35);
  pagoda.add(ganesh);

  const mushika = buildDetailedMushikaVahana(realMats, detailGeos);
  mushika.position.set(0, deckY, 0.88);
  pagoda.add(mushika);

  for (const sx of [-0.62, 0.62]) {
    const thali = buildDetailedGaneshPujaThali(realMats, detailGeos);
    thali.position.set(sx, deckY, 0.72);
    thali.rotation.y = sx < 0 ? 0.35 : -0.35;
    pagoda.add(thali);
  }

  for (const sx of [-1.18, 1.18]) {
    const bell = createDetailedGaneshTempleBell(realMats, detailGeos, 0.72);
    bell.position.set(sx, deckY + 2.68, 2.35);
    pagoda.add(bell);
    bellOut.push(bell);

    const sukunda = buildDetailedNewariSukundaLamp(realMats, detailGeos);
    sukunda.position.set(sx * 1.62, deckY, 2.45);
    pagoda.add(sukunda);
  }

  // Warm Flickering Sanctum PointLight
  const shrineLight = new THREE.PointLight(0xffb44c, 2.6, 16, 1.45);
  shrineLight.position.set(0, deckY + 1.95, 0.85);
  shrineLight.userData.intensityScale = 1.5;
  shrineLight.userData.warmFlicker = true;
  shrineLight.userData.flickerAmp = 0.10;
  pagoda.add(shrineLight);
  beaconLights.push(shrineLight);

  return pagoda;
}
