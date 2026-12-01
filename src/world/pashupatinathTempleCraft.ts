import * as THREE from 'three';
import { PashupatinathPbrMaterials } from './pashupatinathTextures';
import {
  addSculptedArm,
  buildDetailedGateSimhaLion,
  buildDetailedGoldenGajur,
  buildOrnateCarvedTorana,
  buildSculptedLotusPedestal,
  createNewariFlameGeo,
  createSculptedLotusPetalGeo,
} from './pashupatinathWestGate';

/**
 * Generates a square concave-flared Nepali pagoda roof geometry with upturned Kuna corner eaves
 * and clean standing-seam radial ribs.
 */
export function createConcavePagodaRoofGeometry(
  outerHalf: number,
  innerHalf: number,
  height: number,
  cornerLift: number,
  radialSegs = 28,
): THREE.BufferGeometry {
  const segsPerEdge = radialSegs;
  const ringSegs = 10;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let side = 0; side < 4; side++) {
    const angle = (side * Math.PI) / 2;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const baseVertOffset = positions.length / 3;

    for (let r = 0; r <= ringSegs; r++) {
      const v = r / ringSegs; // 0 = top ridge, 1 = outer eave
      const halfSpan = THREE.MathUtils.lerp(innerHalf, outerHalf, v);
      const bellY = height * (1 - Math.pow(v, 0.72));

      for (let s = 0; s <= segsPerEdge; s++) {
        const u = (s / segsPerEdge) * 2 - 1;
        const lx = u * halfSpan;
        const lz = halfSpan;
        const wx = lx * cosA - lz * sinA;
        const wz = lx * sinA + lz * cosA;

        const cornerFactor = Math.pow(Math.abs(u), 2.35) * Math.pow(v, 1.8);
        const ribWave = Math.sin((s / segsPerEdge) * Math.PI * 16) * 0.022 * v;
        const wy = bellY + cornerFactor * cornerLift + ribWave;

        positions.push(wx, wy, wz);
        uvs.push(s / segsPerEdge, v);
      }
    }

    const rowStride = segsPerEdge + 1;
    for (let r = 0; r < ringSegs; r++) {
      for (let s = 0; s < segsPerEdge; s++) {
        const a = baseVertOffset + r * rowStride + s;
        const b = a + 1;
        const c = a + rowStride;
        const d = c + 1;
        indices.push(a, c, b);
        indices.push(b, c, d);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Authentic Newari Carved Sal-Wood Ankhi Jhya / Tikijhya Lattice Window
 * with projecting stepped lintels, lotus-bud corbels, diagonal wooden latticework & gilded Kalash crest.
 */
export function buildCarvedAnkhiJhyaWindow(mats: PashupatinathPbrMaterials): THREE.Group {
  const win = new THREE.Group();
  const wood = mats.carvedSalWoodMat;
  const latticeMat = mats.salLatticeMat;
  const gold = mats.castGoldSculptureMat;

  // Dark recessed backing shadow box
  const recess = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.72, 0.08), mats.blackBasaltMat);
  recess.position.set(0, 0, 0.02);

  // Outer carved outer frame (4 separate non-overlapping beams around the opening)
  const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.84, 0.22), wood);
  leftPost.position.set(-0.87, 0, 0.08);
  const rightPost = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.84, 0.22), wood);
  rightPost.position.set(0.87, 0, 0.08);

  // Inner colonnette shafts flanking lattice aperture
  for (const sx of [-0.71, 0.71]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.058, 1.56, 8), wood);
    col.position.set(sx, 0, 0.14);
    win.add(col);
  }

  // Stepped carved bottom sill + projecting lotus-bud brackets
  const sillMain = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.14, 0.30), wood);
  sillMain.position.set(0, -0.98, 0.11);
  const sillLower = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.10, 0.24), wood);
  sillLower.position.set(0, -1.10, 0.09);
  for (const bx of [-0.78, -0.26, 0.26, 0.78]) {
    const corbel = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), wood);
    corbel.scale.set(0.85, 1.25, 1.0);
    corbel.position.set(bx, -1.19, 0.14);
    win.add(corbel);
  }

  // Stepped projecting carved top cornice & raking Newari pediment hood
  const lintel1 = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.14, 0.28), wood);
  lintel1.position.set(0, 0.99, 0.10);
  const lintel2 = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.12, 0.36), wood);
  lintel2.position.set(0, 1.12, 0.14);
  const crownCap = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.10, 0.28), wood);
  crownCap.position.set(0, 1.23, 0.13);

  // Subtle warm sanctuary ember glow behind lattice aperture so Tikijhya pops cleanly against brick
  const warmBackGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.24, 1.48),
    new THREE.MeshBasicMaterial({ color: 0x3b1d0a }),
  );
  warmBackGlow.position.set(0, 0, 0.068);

  // Miniature Gilded Newari Arch Crest & Kalash crowning window lintel
  const miniArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.042, 8, 16, Math.PI),
    gold,
  );
  miniArch.position.set(0, 1.24, 0.16);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), gold);
  finial.scale.set(1, 1.45, 1);
  finial.position.set(0, 1.74, 0.17);

  // 3D Diagonal Tikijhya Wooden Latticework inside aperture
  const innerFrameH = new THREE.BoxGeometry(1.30, 0.065, 0.07);
  const innerFrameV = new THREE.BoxGeometry(0.065, 1.56, 0.07);
  for (const sy of [-0.74, 0, 0.74]) {
    const bar = new THREE.Mesh(innerFrameH, latticeMat);
    bar.position.set(0, sy, 0.10);
    win.add(bar);
  }
  for (const sx of [-0.62, 0, 0.62]) {
    const bar = new THREE.Mesh(innerFrameV, latticeMat);
    bar.position.set(sx, 0, 0.10);
    win.add(bar);
  }
  // Diagonal diamond-mesh slats inside 4 quadrants
  const slatGeo = new THREE.BoxGeometry(0.036, 0.74, 0.040);
  for (const qx of [-0.31, 0.31]) {
    for (const qy of [-0.37, 0.37]) {
      for (const rotZ of [-0.72, 0.72]) {
        for (const off of [-0.12, 0.12]) {
          const slat = new THREE.Mesh(slatGeo, latticeMat);
          slat.position.set(qx + off * 0.55, qy, 0.095);
          slat.rotation.z = rotZ;
          win.add(slat);
        }
      }
      // Center carved gilded lotus rosette inside each lattice pane
      const boss = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), gold);
      boss.scale.set(1, 1, 0.5);
      boss.position.set(qx, qy, 0.125);
      win.add(boss);
    }
  }

  win.add(recess, warmBackGlow, leftPost, rightPost, sillMain, sillLower, lintel1, lintel2, crownCap, miniArch, finial);
  return win;
}

/**
 * Recessed Gwakhap Brick & Carved-Timber Wall Niche holding a turned brass Padma-Diyo Oil Lamp.
 */
export function buildGwakhapDiyoNiche(
  mats: PashupatinathPbrMaterials,
  diyoFlameMat: THREE.Material,
): THREE.Group {
  const niche = new THREE.Group();
  const wood = mats.carvedSalWoodMat;
  const gold = mats.castGoldSculptureMat;

  const backDark = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.84, 0.06), mats.blackBasaltMat);
  backDark.position.set(0, 0, 0.01);

  for (const sx of [-0.36, 0.36]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.88, 0.18), wood);
    jamb.position.set(sx, 0, 0.07);
    const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.78, 8), wood);
    pil.position.set(sx * 0.86, 0, 0.14);
    niche.add(jamb, pil);
  }

  const sill = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.11, 0.28), wood);
  sill.position.set(0, -0.49, 0.11);
  const topCornice = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.11, 0.24), wood);
  topCornice.position.set(0, 0.49, 0.09);

  // Cusped gilded arch hood inside niche top
  const archHood = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.038, 8, 16, Math.PI),
    gold,
  );
  archHood.position.set(0, 0.16, 0.11);

  // Turned brass Padma-Diyo oil chalice
  const diyoPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.11, 0.02),
    new THREE.Vector2(0.04, 0.08),
    new THREE.Vector2(0.06, 0.14),
    new THREE.Vector2(0.15, 0.22),
    new THREE.Vector2(0.12, 0.24),
    new THREE.Vector2(0.01, 0.18),
  ];
  const diyoChalice = new THREE.Mesh(new THREE.LatheGeometry(diyoPts, 12), gold);
  diyoChalice.position.set(0, -0.43, 0.16);

  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.17, 8), diyoFlameMat);
  flame.position.set(0, -0.13, 0.16);

  niche.add(backDark, sill, topCornice, archHood, diyoChalice, flame);
  return niche;
}

/**
 * Life-size Repoussé Silver & Cast-Gold Dvarapala Guardian flanking each Pashupatinath doorway.
 */
export function buildSculptedDvarapala(
  sideSign: -1 | 1,
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const guard = new THREE.Group();
  guard.name = 'PashupatiDvarapala';
  const silver = mats.castSilverSculptureMat;
  const gold = mats.castGoldSculptureMat;
  const flameGeo = createNewariFlameGeo(0.12, 0.048, 0.02);
  const petalGeo = createSculptedLotusPetalGeo(0.11, 0.068, 0.022);

  // Stepped Granite + Lotus Padmapitha Pedestal
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.28, 0.84), mats.granitePlinthMat);
  plinth.position.y = 0.14;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  const plinthCap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.09, 0.76), mats.sandstoneCopingMat);
  plinthCap.position.y = 0.325;
  const lotusBase = buildSculptedLotusPedestal(0.32, 0.22, gold, mats.agedBronzeMat, petalGeo);
  lotusBase.position.y = 0.37;
  guard.add(plinth, plinthCap, lotusBase);

  const baseY = 0.58;
  // Armor-clad dhoti & legs
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.072, 0.62, 10), silver);
    leg.position.set(sx * 0.12, baseY + 0.30, 0);
    const anklet = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.02, 6, 12), gold);
    anklet.rotation.x = Math.PI * 0.5;
    anklet.position.set(sx * 0.12, baseY + 0.08, 0);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), silver);
    foot.scale.set(0.85, 0.55, 1.45);
    foot.position.set(sx * 0.12, baseY + 0.03, 0.05);
    guard.add(leg, anklet, foot);
  }
  const waistSash = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.29, 0.42, 12), mats.crimsonTrimMat);
  waistSash.position.y = baseY + 0.52;
  const goldBelt = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 16), gold);
  goldBelt.rotation.x = Math.PI * 0.5;
  goldBelt.position.y = baseY + 0.66;
  guard.add(waistSash, goldBelt);

  // Muscular Silver Chest & Gilded Shoulder Pauldrons
  const torsoPts = [
    new THREE.Vector2(0.18, 0),
    new THREE.Vector2(0.23, 0.22),
    new THREE.Vector2(0.29, 0.52),
    new THREE.Vector2(0.21, 0.66),
    new THREE.Vector2(0.12, 0.72),
  ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 14), silver);
  torso.position.y = baseY + 0.62;
  torso.castShadow = true;

  // Sacred necklace collar & diagonal upavita sash
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.032, 8, 14), gold);
  collar.rotation.x = Math.PI * 0.42;
  collar.position.set(0, baseY + 1.24, 0.04);

  // Articulated Arms (outer holds tall Gada / Mace, inner raised in Abhaya mudra)
  const maceHand = new THREE.Vector3(sideSign * 0.36, baseY + 0.88, 0.18);
  addSculptedArm(
    guard,
    new THREE.Vector3(sideSign * 0.28, baseY + 1.18, 0),
    new THREE.Vector3(sideSign * 0.38, baseY + 0.96, 0.05),
    maceHand,
    0.055,
    silver,
    gold,
  );
  addSculptedArm(
    guard,
    new THREE.Vector3(-sideSign * 0.28, baseY + 1.18, 0),
    new THREE.Vector3(-sideSign * 0.36, baseY + 0.95, 0.12),
    new THREE.Vector3(-sideSign * 0.24, baseY + 1.16, 0.26),
    0.055,
    silver,
    gold,
  );

  // Heavy Golden Gada (Ceremonial Mace) resting upright on plinth
  const gadaShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 1.24, 10), gold);
  gadaShaft.position.set(sideSign * 0.36, baseY + 0.72, 0.18);
  const gadaHead = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), gold);
  gadaHead.scale.set(1, 1.25, 1);
  gadaHead.position.set(sideSign * 0.36, baseY + 0.14, 0.18);
  const gadaTip = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.18, 8), gold);
  gadaTip.position.set(sideSign * 0.36, baseY + 1.42, 0.18);

  // Sculpted Face, Earrings, Flame Prabhavali Halo & Tall 3-Tier Golden Mukut Crown
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), gold);
  head.scale.set(0.95, 1.12, 0.96);
  head.position.set(0, baseY + 1.44, 0.02);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.07, 6), gold);
  nose.rotation.x = Math.PI * 0.45;
  nose.position.set(0, baseY + 1.44, 0.19);
  const thirdEye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), mats.sindoorMat);
  thirdEye.position.set(0, baseY + 1.50, 0.175);
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.014, 6, 12), gold);
    ear.rotation.y = Math.PI * 0.5;
    ear.position.set(sx * 0.18, baseY + 1.38, 0.01);
    guard.add(ear);
  }

  const crownPts = [
    new THREE.Vector2(0.17, 0),
    new THREE.Vector2(0.19, 0.06),
    new THREE.Vector2(0.13, 0.16),
    new THREE.Vector2(0.14, 0.24),
    new THREE.Vector2(0.07, 0.36),
    new THREE.Vector2(0.01, 0.46),
  ];
  const crown = new THREE.Mesh(new THREE.LatheGeometry(crownPts, 12), gold);
  crown.position.set(0, baseY + 1.56, 0.01);

  // Flame halo behind guardian head
  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.024, 6, 18), gold);
  haloRing.position.set(0, baseY + 1.48, -0.09);
  for (let i = -3; i <= 3; i++) {
    const ang = (i / 4) * Math.PI * 0.45;
    const fl = new THREE.Mesh(flameGeo, gold);
    fl.position.set(Math.sin(ang) * 0.34, baseY + 1.48 + Math.cos(ang) * 0.34, -0.09);
    fl.rotation.z = -ang;
    guard.add(fl);
  }

  guard.add(torso, collar, gadaShaft, gadaHead, gadaTip, head, nose, thirdEye, crown, haloRing);
  return guard;
}

/**
 * Sculpted Multi-Part Newari Guardian Elephant on the 4 corners of the Peti Plinth.
 */
export function buildGuardianPlinthElephant(mats: PashupatinathPbrMaterials): THREE.Group {
  const elephant = new THREE.Group();
  elephant.name = 'PashupatiGuardianElephant';
  const stone = mats.granitePlinthMat;
  const carve = mats.gateCapitalStoneMat;
  const gold = mats.castGoldSculptureMat;

  // Molded 2-step plinth (non-overlapping top heights!)
  const ped1 = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.26, 1.36), stone);
  ped1.position.y = 0.13;
  ped1.castShadow = true;
  ped1.receiveShadow = true;
  const ped2 = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.18, 1.22), carve);
  ped2.position.y = 0.35;
  elephant.add(ped1, ped2);

  const bY = 0.44;
  // Pillar legs with sculpted ankle bells & toenail bosses
  for (const lx of [-0.25, 0.25]) {
    for (const lz of [-0.32, 0.32]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.145, 0.48, 10), stone);
      leg.position.set(lx, bY + 0.24, lz);
      leg.castShadow = true;
      const anklet = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.022, 6, 12), gold);
      anklet.rotation.x = Math.PI * 0.5;
      anklet.position.set(lx, bY + 0.08, lz);
      elephant.add(leg, anklet);
    }
  }

  // Sculpted rounded barrel torso & haunches
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 12), stone);
  body.scale.set(0.88, 0.84, 1.24);
  body.position.set(0, bY + 0.60, -0.02);
  body.castShadow = true;

  // Crimson & Gold Ceremonial Saddle Caparison (Jhul)
  const saddle = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.62, 14, 1, false, -0.95, 1.9), mats.crimsonTrimMat);
  saddle.rotation.z = Math.PI * 0.5;
  saddle.rotation.y = Math.PI * 0.5;
  saddle.position.set(0, bY + 0.64, -0.02);
  const saddleTrim = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.08, 0.68), gold);
  saddleTrim.position.set(0, bY + 0.46, -0.02);

  // Domed Elephant Head with Forehead Crown Bosses & Flared Ears
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), stone);
  head.scale.set(0.96, 1.06, 0.98);
  head.position.set(0, bY + 0.80, 0.50);
  head.castShadow = true;

  const crownOrn = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 6, 14), gold);
  crownOrn.position.set(0, bY + 0.98, 0.68);

  const earShape = new THREE.Shape();
  earShape.moveTo(0, 0);
  earShape.quadraticCurveTo(0.28, 0.16, 0.24, -0.18);
  earShape.quadraticCurveTo(0.12, -0.32, 0, -0.22);
  earShape.closePath();
  const earGeo = new THREE.ExtrudeGeometry(earShape, { depth: 0.04, bevelEnabled: true, bevelSegments: 1, bevelSize: 0.012, bevelThickness: 0.012 });
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, stone);
    ear.position.set(sx * 0.26, bY + 0.88, 0.42);
    ear.rotation.y = sx * -0.45;
    if (sx < 0) ear.scale.x = -1;
    elephant.add(ear);
  }

  // Curved Ivory Tusks
  for (const sx of [-1, 1]) {
    const tuskCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.13, bY + 0.64, 0.68),
      new THREE.Vector3(sx * 0.17, bY + 0.58, 0.86),
      new THREE.Vector3(sx * 0.14, bY + 0.68, 1.02),
    ]);
    const tusk = new THREE.Mesh(new THREE.TubeGeometry(tuskCurve, 10, 0.032, 8, false), mats.creamPolychromeMat);
    elephant.add(tusk);
  }

  // S-Curved Trunk Holding a Ceremonial Golden Kalash Urn
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, bY + 0.68, 0.74),
    new THREE.Vector3(0, bY + 0.44, 0.88),
    new THREE.Vector3(0, bY + 0.34, 0.80),
    new THREE.Vector3(0, bY + 0.44, 0.96),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 14, 0.075, 10, false), stone);
  const kalash = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), gold);
  kalash.position.set(0, bY + 0.48, 0.99);

  elephant.add(body, saddle, saddleTrim, head, crownOrn, trunk, kalash);
  return elephant;
}

/**
 * Carved 45-degree Sal-Wood Tundal Strut with High-Relief Deity Sculpture & Makara Base.
 */
export function buildCarvedTundalStrut(
  strutLen: number,
  isLower: boolean,
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const grp = new THREE.Group();
  const wood = mats.carvedSalWoodMat;
  const gold = mats.castGoldSculptureMat;
  const red = mats.crimsonTrimMat;

  // Main beveled Sal-wood strut beam
  const beam = new THREE.Mesh(
    new THREE.BoxGeometry(isLower ? 0.24 : 0.20, strutLen, isLower ? 0.26 : 0.22),
    wood,
  );
  beam.castShadow = true;

  // Top & Bottom bracket scrolls
  const topBracket = new THREE.Mesh(new THREE.BoxGeometry(isLower ? 0.32 : 0.26, 0.34, 0.36), wood);
  topBracket.position.set(0, strutLen * 0.46, 0.04);
  const botBracket = new THREE.Mesh(new THREE.BoxGeometry(isLower ? 0.30 : 0.24, 0.32, 0.32), wood);
  botBracket.position.set(0, -strutLen * 0.46, 0.04);
  grp.add(beam, topBracket, botBracket);

  // Carved deity in high relief (Ashtamatrika / Bhairava) + lotus bracket & flame halo
  const dScale = isLower ? 1.0 : 0.74;
  const deity = new THREE.Group();
  deity.scale.setScalar(dScale);
  deity.position.set(0, 0.06, isLower ? 0.16 : 0.13);

  const lotusPed = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.09, 0.14, 10), gold);
  lotusPed.position.y = -0.64;
  const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.08, 0.48, 8), red);
  legs.position.y = -0.34;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.42, 8), gold);
  torso.position.y = 0.08;
  const arms = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.036, 6, 12, Math.PI * 1.2), gold);
  arms.rotation.z = -0.35;
  arms.position.y = 0.18;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), gold);
  head.position.y = 0.42;
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.24, 7), gold);
  crown.position.y = 0.60;
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.022, 6, 14), gold);
  halo.position.set(0, 0.44, -0.04);

  deity.add(lotusPed, legs, torso, arms, head, crown, halo);
  grp.add(deity);

  return grp;
}

/**
 * Corner Gilded Bird / Garuda Phoenix Finial perched on upturned Kuna Roof Corners.
 */
export function buildCornerGarudaFinial(scale: number, mats: PashupatinathPbrMaterials): THREE.Group {
  const bird = new THREE.Group();
  bird.scale.setScalar(scale);
  const gold = mats.castGoldSculptureMat;

  const baseBracket = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.10, 0.22, 8), gold);
  baseBracket.position.y = 0.11;

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), gold);
  body.scale.set(0.85, 1.35, 1.05);
  body.position.set(0, 0.36, 0.04);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), gold);
  head.position.set(0, 0.60, 0.10);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 6), gold);
  beak.rotation.x = Math.PI * 0.46;
  beak.position.set(0, 0.58, 0.23);
  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.20, 6), gold);
  crest.rotation.x = -0.35;
  crest.position.set(0, 0.72, 0.05);

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.quadraticCurveTo(0.32, 0.28, 0.44, 0.42);
  wingShape.quadraticCurveTo(0.24, 0.06, 0.10, -0.14);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.03, bevelEnabled: true, bevelSegments: 1, bevelSize: 0.008, bevelThickness: 0.008 });
  for (const sx of [-1, 1]) {
    const wing = new THREE.Mesh(wingGeo, gold);
    wing.position.set(sx * 0.12, 0.36, -0.04);
    wing.rotation.y = sx * -0.42;
    if (sx < 0) wing.scale.x = -1;
    bird.add(wing);
  }

  // Upward curled tail plumes
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.36, 6), gold);
  tail.rotation.x = -0.95;
  tail.position.set(0, 0.44, -0.18);

  bird.add(baseBracket, body, head, beak, crest, tail);
  return bird;
}

/**
 * Stepped Harmika Collar, Triple Golden Gajur, Chains & Tall Trishul + Damaru Summit Assembly.
 */
export function buildHarmikaAndTripleGajur(
  summitBaseY: number,
  mats: PashupatinathPbrMaterials,
): { summitGroup: THREE.Group; roofCloth: THREE.Mesh } {
  const summitGroup = new THREE.Group();
  const gold = mats.castGoldSculptureMat;
  const bronze = mats.agedBronzeMat;
  const petalGeo = createSculptedLotusPetalGeo(0.26, 0.16, 0.045);

  // Harmika Base Collar & Stepped Gilded Pedestal
  const harmikaWood = new THREE.Mesh(new THREE.BoxGeometry(4.55, 0.46, 4.55), mats.carvedSalWoodMat);
  harmikaWood.position.y = summitBaseY - 0.12;
  const summitPlinth = new THREE.Mesh(new THREE.BoxGeometry(4.35, 0.48, 4.35), gold);
  summitPlinth.position.y = summitBaseY + 0.35;
  const summitCap = new THREE.Mesh(new THREE.BoxGeometry(4.56, 0.14, 4.56), bronze);
  summitCap.position.y = summitBaseY + 0.66;
  summitGroup.add(harmikaWood, summitPlinth, summitCap);

  // Sculpted golden lotus petals ringing the Harmika base
  for (let side = 0; side < 4; side++) {
    const ang = (side * Math.PI) / 2;
    const sinA = Math.sin(ang);
    const cosA = Math.cos(ang);
    for (let i = -3; i <= 3; i++) {
      const u = i * 0.56;
      const p = new THREE.Mesh(petalGeo, gold);
      p.position.set(u * cosA + 2.24 * sinA, summitBaseY + 0.48, -u * sinA + 2.24 * cosA);
      p.rotation.y = ang;
      p.rotation.x = 0.32;
      summitGroup.add(p);
    }
  }

  // Monumental Central Golden Gajur (5.3m tall) + Multi-Tier Ceremonial Chhatra Canopy
  const mainGajur = buildDetailedGoldenGajur(5.3, 0.92, gold, bronze);
  mainGajur.position.set(0, summitBaseY + 0.72, 0);
  summitGroup.add(mainGajur);

  const chhatraDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(1.12, 1.38, 0.16, 16),
    gold,
  );
  chhatraDisc.position.set(0, summitBaseY + 4.35, 0);
  const chhatraRim = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.045, 8, 24), bronze);
  chhatraRim.rotation.x = Math.PI * 0.5;
  chhatraRim.position.set(0, summitBaseY + 4.27, 0);
  summitGroup.add(chhatraDisc, chhatraRim);

  // Twin Flanking Side Golden Gajurs + 4 Corner Harmika Urns
  for (const sz of [-1.45, 1.45]) {
    const sideGajur = buildDetailedGoldenGajur(2.95, 0.50, gold, bronze);
    sideGajur.position.set(0, summitBaseY + 0.72, sz);
    summitGroup.add(sideGajur);
  }
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cornerUrn = buildDetailedGoldenGajur(1.15, 0.22, gold, bronze);
      cornerUrn.position.set(sx * 1.98, summitBaseY + 0.72, sz * 1.98);
      summitGroup.add(cornerUrn);

      // 4 Delicate Gilded Chains Draping from Chhatra Rim to Corner Urns
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.92, summitBaseY + 4.25, sz * 0.92),
        new THREE.Vector3(sx * 1.48, summitBaseY + 2.35, sz * 1.48),
        new THREE.Vector3(sx * 1.98, summitBaseY + 1.15, sz * 1.98),
      ]);
      const chain = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.028, 6, false), gold);
      summitGroup.add(chain);
    }
  }

  // Tall Golden Trishul + Hourglass Damaru + Fluttering Crimson Dhvaja Banner
  const trishulX = 0.88;
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 5.25, 10), gold);
  staff.position.set(trishulX, summitBaseY + 3.15, 0);

  // Sculpted outward-curving Trishul prongs
  for (const sz of [-1, 1]) {
    const prongCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(trishulX, summitBaseY + 5.15, 0),
      new THREE.Vector3(trishulX, summitBaseY + 5.38, sz * 0.48),
      new THREE.Vector3(trishulX, summitBaseY + 5.95, sz * 0.56),
      new THREE.Vector3(trishulX, summitBaseY + 6.22, sz * 0.44),
    ]);
    const prong = new THREE.Mesh(new THREE.TubeGeometry(prongCurve, 12, 0.055, 8, false), gold);
    summitGroup.add(prong);
  }
  const centerBlade = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.05, 8), gold);
  centerBlade.position.set(trishulX, summitBaseY + 5.95, 0);

  // Hourglass Damaru drum tied below Trishul prongs
  const damaruPts = [
    new THREE.Vector2(0.18, -0.22),
    new THREE.Vector2(0.06, 0),
    new THREE.Vector2(0.18, 0.22),
  ];
  const damaru = new THREE.Mesh(new THREE.LatheGeometry(damaruPts, 12), gold);
  damaru.rotation.x = Math.PI * 0.5;
  damaru.rotation.z = 0.45;
  damaru.position.set(trishulX, summitBaseY + 4.72, 0.22);

  const roofCloth = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 2.2, 2, 6), mats.crimsonClothMat);
  roofCloth.position.set(trishulX, summitBaseY + 3.82, 0.28);
  roofCloth.userData.noMerge = true;
  roofCloth.userData.noSpin = true;

  summitGroup.add(staff, centerBlade, damaru, roofCloth);
  return { summitGroup, roofCloth };
}

/**
 * Waist-high Carved Sal-Wood & Turned-Brass Garbhagriha Railing with Corner Lotus Finials.
 */
export function buildOpenworkGarbhagrihaRailing(
  railR: number,
  wallBaseY: number,
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const grp = new THREE.Group();
  const wood = mats.carvedSalWoodMat;
  const gold = mats.castGoldSculptureMat;

  const balusterPts = [
    new THREE.Vector2(0.065, 0),
    new THREE.Vector2(0.072, 0.08),
    new THREE.Vector2(0.042, 0.20),
    new THREE.Vector2(0.068, 0.36),
    new THREE.Vector2(0.038, 0.52),
    new THREE.Vector2(0.065, 0.66),
    new THREE.Vector2(0.052, 0.78),
  ];
  const balusterGeo = new THREE.LatheGeometry(balusterPts, 10);

  for (let side = 0; side < 4; side++) {
    const rFace = new THREE.Group();
    rFace.rotation.y = (side * Math.PI) / 2;
    const len = railR * 2 - 0.24;
    const lowCurb = new THREE.Mesh(new THREE.BoxGeometry(len, 0.22, 0.22), wood);
    lowCurb.position.set(0, wallBaseY + 0.11, railR);

    const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, len, 10), gold);
    topRail.rotation.z = Math.PI * 0.5;
    topRail.position.set(0, wallBaseY + 1.02, railR);

    const midRail = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, len, 8), gold);
    midRail.rotation.z = Math.PI * 0.5;
    midRail.position.set(0, wallBaseY + 0.62, railR);

    rFace.add(lowCurb, topRail, midRail);

    // 7 turned brass balusters along each side
    for (let p = -3; p <= 3; p++) {
      if (Math.abs(p) === 3) continue; // corners get heavy posts
      const bal = new THREE.Mesh(balusterGeo, gold);
      bal.position.set(p * 0.84, wallBaseY + 0.22, railR);
      rFace.add(bal);
    }
    grp.add(rFace);
  }

  // 4 Heavy Corner Sal-Wood & Brass Finial Posts (avoiding corner overlap!)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.12, 0.24), wood);
      post.position.set(sx * railR, wallBaseY + 0.56, sz * railR);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 8), gold);
      finial.scale.set(1, 1.4, 1);
      finial.position.set(sx * railR, wallBaseY + 1.22, sz * railR);
      grp.add(post, finial);
    }
  }
  return grp;
}

/**
 * Museum-Grade Chaturmukha Shiva Lingam, Silver/Gold Yoni-Peeth, Coiled Vasuki Naga & Abhisheka Kalash.
 */
export function buildChaturmukhaShivaLingamAssembly(mats: PashupatinathPbrMaterials): {
  sanctumGroup: THREE.Group;
  kalashY: number;
} {
  const sanctumGroup = new THREE.Group();
  const gold = mats.castGoldSculptureMat;
  const silver = mats.castSilverSculptureMat;
  const petalGeo = createSculptedLotusPetalGeo(0.22, 0.14, 0.036);

  // 1. Tiered Hammered Silver & Cast-Gold Yoni-Peeth Pedestal
  const peethBase = new THREE.Mesh(new THREE.CylinderGeometry(1.58, 1.82, 0.34, 24), silver);
  peethBase.position.y = 0.17;
  const peethWaist = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.48, 0.20, 24), gold);
  peethWaist.position.y = 0.44;
  const peethRim = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.12, 10, 28), gold);
  peethRim.rotation.x = Math.PI * 0.5;
  peethRim.position.y = 0.58;
  const peethTop = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.32, 0.22, 24), silver);
  peethTop.position.y = 0.64;

  // Ring of 16 carved lotus petals around Yoni-Peeth waist
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const petal = new THREE.Mesh(petalGeo, gold);
    petal.position.set(Math.sin(a) * 1.44, 0.38, Math.cos(a) * 1.44);
    petal.rotation.y = a;
    petal.rotation.x = 0.35;
    sanctumGroup.add(petal);
  }

  // North-pointing Jaladhari Yoni Spout (-Z) with gilded rim channel
  const spout = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, 1.05), silver);
  spout.position.set(0, 0.56, -1.68);
  const spoutRim = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.08, 1.08), gold);
  spoutRim.position.set(0, 0.66, -1.69);
  sanctumGroup.add(peethBase, peethWaist, peethRim, peethTop, spout, spoutRim);

  // 2. Sacred Black Shaligram Chaturmukha Shiva Lingam + Braided Collar
  const lingamCollar = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.08, 10, 24), gold);
  lingamCollar.rotation.x = Math.PI * 0.5;
  lingamCollar.position.y = 0.78;
  const lingamShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 1.62, 24), mats.blackBasaltMat);
  lingamShaft.position.y = 1.52;
  const lingamApex = new THREE.Mesh(
    new THREE.SphereGeometry(0.56, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
    mats.blackBasaltMat,
  );
  lingamApex.position.y = 2.33;
  // Crescent Moon (Chandra) resting on crown of Lingam
  const moonCrescent = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.036, 8, 16, Math.PI * 1.15), silver);
  moonCrescent.rotation.z = 0.45;
  moonCrescent.position.set(-0.22, 2.58, 0.22);
  sanctumGroup.add(lingamCollar, lingamShaft, lingamApex, moonCrescent);

  // 3. Four Sculpted Cardinal Faces (Sadyojata W, Vamadeva N, Aghora S, Tatpurusha E)
  const triPundraMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xf1f5f9,
    emissiveIntensity: 0.25,
    roughness: 0.48,
  });
  for (let side = 0; side < 4; side++) {
    const face = new THREE.Group();
    face.rotation.y = (side * Math.PI) / 2;
    face.position.y = 1.64;

    const headOval = new THREE.Mesh(new THREE.SphereGeometry(0.29, 16, 14), mats.blackBasaltMat);
    headOval.scale.set(0.96, 1.18, 0.54);
    headOval.position.z = 0.52;

    // Ornate golden Mukuta diadem + central crest
    const crownBand = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.038, 8, 16, Math.PI), gold);
    crownBand.position.set(0, 0.22, 0.57);
    const crownCrest = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.16, 6), gold);
    crownCrest.position.set(0, 0.44, 0.58);

    // Sculpted Eyes, Brows & Ear Ornaments
    for (const sx of [-1, 1]) {
      const eyeWhite = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), triPundraMat);
      eyeWhite.scale.set(1.35, 0.65, 0.5);
      eyeWhite.position.set(sx * 0.09, 0.06, 0.67);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), mats.blackBasaltMat);
      pupil.position.set(sx * 0.09, 0.06, 0.684);
      const earRing = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.014, 6, 12), gold);
      earRing.rotation.y = Math.PI * 0.5;
      earRing.position.set(sx * 0.26, -0.02, 0.53);
      face.add(eyeWhite, pupil, earRing);
    }

    // 3 White Tripundra Vibhuti Ash Bands + Vertical Sindoor Third Eye
    for (let t = 0; t < 3; t++) {
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.035), triPundraMat);
      line.position.set(0, 0.125 + t * 0.032, 0.67);
      face.add(line);
    }
    const thirdEye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), mats.sindoorMat);
    thirdEye.scale.set(0.85, 1.35, 0.6);
    thirdEye.position.set(0, 0.155, 0.692);

    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.11, 0.055), mats.blackBasaltMat);
    nose.position.set(0, 0.02, 0.68);
    const lips = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), mats.sindoorMat);
    lips.scale.set(1.35, 0.48, 0.5);
    lips.position.set(0, -0.085, 0.665);

    face.add(headOval, crownBand, crownCrest, thirdEye, nose, lips);
    sanctumGroup.add(face);
  }

  // 4. Segmented Beaded Sayapatri Marigold Blossom Garlands & Trifoliate Bilva Leaves
  const marigoldGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0x78350f,
    emissiveIntensity: 0.14,
    roughness: 0.68,
  });
  const blossomGeo = new THREE.DodecahedronGeometry(0.088, 0);
  for (const [gy, rad, count, tiltX, tiltZ] of [
    [2.30, 0.61, 22, 0.06, -0.05],
    [1.14, 0.66, 24, -0.04, 0.04],
    [0.77, 1.16, 34, 0, 0],
  ] as Array<[number, number, number, number, number]>) {
    const garlandRing = new THREE.Group();
    garlandRing.position.y = gy;
    garlandRing.rotation.set(tiltX, 0, tiltZ);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const puff = new THREE.Mesh(blossomGeo, i % 3 === 0 ? marigoldGoldMat : mats.marigoldMat);
      puff.position.set(Math.cos(a) * rad, Math.sin(a * 3) * 0.014, Math.sin(a) * rad);
      puff.rotation.set(i * 0.7, a, i * 0.5);
      puff.scale.set(1.05, 0.88, 1.05);
      garlandRing.add(puff);
    }
    sanctumGroup.add(garlandRing);
  }
  const belLeafletGeo = new THREE.CircleGeometry(0.072, 7);
  for (let b = 0; b < 10; b++) {
    const a = (b / 10) * Math.PI * 2;
    const belCluster = new THREE.Group();
    belCluster.position.set(Math.cos(a) * 0.50, 2.38 + (b % 2) * 0.03, Math.sin(a) * 0.50);
    belCluster.rotation.y = -a;
    for (const [ox, oz, s] of [
      [0, 0.055, 1.05],
      [-0.052, -0.025, 0.86],
      [0.052, -0.025, 0.86],
    ]) {
      const lf = new THREE.Mesh(belLeafletGeo, mats.belLeafMat);
      lf.rotation.x = -Math.PI * 0.42;
      lf.position.set(ox, 0, oz);
      lf.scale.set(s * 0.82, s * 1.25, s);
      belCluster.add(lf);
    }
    sanctumGroup.add(belCluster);
  }

  // 5. Sculpted 7-Hooded Repoussé Silver Vasuki Naga Canopy & Coiled Body
  const coilCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.45, 0.78, -0.58),
    new THREE.Vector3(0.86, 0.82, 0.15),
    new THREE.Vector3(0.68, 0.88, 0.65),
    new THREE.Vector3(0.76, 1.10, 0.28),
    new THREE.Vector3(0.94, 1.82, 0.06),
    new THREE.Vector3(0.76, 2.66, 0.0),
    new THREE.Vector3(0.24, 3.04, 0.0),
  ]);
  const cobraBody = new THREE.Mesh(new THREE.TubeGeometry(coilCurve, 32, 0.082, 10, false), silver);
  sanctumGroup.add(cobraBody);

  // Back dorsal ribbed hood backing shield + 7 individually sculpted fanned Naga heads
  const hoodArray = new THREE.Group();
  hoodArray.position.set(0.18, 3.08, 0);
  hoodArray.rotation.z = 0.24;
  for (let h = -3; h <= 3; h++) {
    const fanAngle = h * 0.25;
    const scaleH = 1.0 - Math.abs(h) * 0.095;
    const singleHood = new THREE.Group();
    singleHood.position.set(Math.abs(h) * 0.045, Math.cos(fanAngle) * 0.16 - 0.12, Math.sin(fanAngle) * 0.56);
    singleHood.rotation.x = fanAngle * 0.72;
    singleHood.scale.setScalar(scaleH);

    // Flared cobra hood spoon + golden chest rib band + curved serpent head + crown jewel
    const hoodFlare = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.055, 0.44, 10), silver);
    hoodFlare.scale.set(0.42, 1.0, 1.15);
    hoodFlare.position.y = 0.22;

    const bellyPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.045, 0.40, 8), gold);
    bellyPlate.scale.set(0.28, 1.0, 0.90);
    bellyPlate.position.set(-0.022, 0.21, 0);

    const snakeHead = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 8), silver);
    snakeHead.scale.set(1.38, 0.72, 0.92);
    snakeHead.position.set(-0.065, 0.44, 0);

    const mukutCrest = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.13, 6), gold);
    mukutCrest.position.set(-0.02, 0.54, 0);

    if (h === 0) {
      const nagamani = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), mats.sindoorMat);
      nagamani.position.set(-0.14, 0.46, 0);
      singleHood.add(nagamani);
    }
    for (const ez of [-0.045, 0.045]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), gold);
      eye.position.set(-0.12, 0.45, ez);
      singleHood.add(eye);
    }

    singleHood.add(hoodFlare, bellyPlate, snakeHead, mukutCrest);
    hoodArray.add(singleHood);
  }
  sanctumGroup.add(hoodArray);

  // 6. Suspended Silver & Gold Abhisheka Kalash
  const kalashY = 4.68;
  const kalashPts = [
    new THREE.Vector2(0.01, -0.32),
    new THREE.Vector2(0.09, -0.18),
    new THREE.Vector2(0.32, 0.02),
    new THREE.Vector2(0.28, 0.22),
    new THREE.Vector2(0.14, 0.32),
    new THREE.Vector2(0.24, 0.42),
    new THREE.Vector2(0.18, 0.44),
  ];
  const kalashVessel = new THREE.Mesh(new THREE.LatheGeometry(kalashPts, 16), silver);
  kalashVessel.position.y = kalashY;
  const kalashRim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.028, 6, 16), gold);
  kalashRim.rotation.x = Math.PI * 0.5;
  kalashRim.position.y = kalashY + 0.42;
  const kalashTip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 10), gold);
  kalashTip.rotation.x = Math.PI;
  kalashTip.position.y = kalashY - 0.38;
  sanctumGroup.add(kalashVessel, kalashRim, kalashTip);

  for (const a of [0.78, 2.35, 3.92, 5.49]) {
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.65, 6), gold);
    chain.position.set(Math.cos(a) * 0.42, kalashY + 0.88, Math.sin(a) * 0.42);
    chain.rotation.z = Math.cos(a) * -0.22;
    chain.rotation.x = Math.sin(a) * 0.22;
    sanctumGroup.add(chain);
  }

  return { sanctumGroup, kalashY };
}

export interface TempleStairSharedCache {
  petalGeo: THREE.BufferGeometry;
  flameGeo: THREE.BufferGeometry;
  treadCapGeo: THREE.BufferGeometry;
  bullnoseGeo: THREE.BufferGeometry;
  brassNosingGeo: THREE.BufferGeometry;
  riserBodyGeo: THREE.BufferGeometry;
  riserFrameGeo: THREE.BufferGeometry;
  riserRecessGeo: THREE.BufferGeometry;
  rosetteTorusGeo: THREE.BufferGeometry;
  rosetteBossGeo: THREE.BufferGeometry;
  sideRunnerGeo: THREE.BufferGeometry;
  cheekScrollGeo: THREE.BufferGeometry;
  balusterLatheGeo: THREE.BufferGeometry;
  handrailTubeGeo: THREE.BufferGeometry;
  diyoBowlGeo: THREE.BufferGeometry;
  makaraCorbelGeo: THREE.BufferGeometry;
  garlandTubeGeo: THREE.BufferGeometry;
}

/**
 * Prebuilds shared BufferGeometries for the 4 cardinal Pashupatinath temple stairways
 * so all 4 stairways stay lightweight and merge cleanly by material.
 */
export function createTempleStairSharedCache(): TempleStairSharedCache {
  const petalGeo = createSculptedLotusPetalGeo(0.11, 0.068, 0.022);
  const flameGeo = createNewariFlameGeo(0.145, 0.056, 0.022);

  const treadCapGeo = new THREE.BoxGeometry(4.68, 0.048, 0.365);
  const bullnoseGeo = new THREE.CylinderGeometry(0.024, 0.024, 4.68, 10);
  bullnoseGeo.rotateZ(Math.PI * 0.5);

  const brassNosingGeo = new THREE.BoxGeometry(4.42, 0.014, 0.024);
  const riserBodyGeo = new THREE.BoxGeometry(4.64, 0.165, 0.32);
  const riserFrameGeo = new THREE.BoxGeometry(0.96, 0.115, 0.026);
  const riserRecessGeo = new THREE.BoxGeometry(0.82, 0.082, 0.018);
  const rosetteTorusGeo = new THREE.TorusGeometry(0.036, 0.011, 6, 12);
  const rosetteBossGeo = new THREE.SphereGeometry(0.024, 8, 6);
  const sideRunnerGeo = new THREE.BoxGeometry(0.09, 0.012, 0.33);

  // Sweeping S-curved Newari Makara-Sunda stone coping spine (local X -> +Z after -PI/2 Y rotation)
  const scrollShape = new THREE.Shape();
  scrollShape.moveTo(0.0, 0.58);
  scrollShape.lineTo(0.0, 2.02);
  scrollShape.lineTo(0.52, 2.02);
  scrollShape.bezierCurveTo(1.12, 2.02, 1.65, 1.15, 2.38, 0.94);
  scrollShape.bezierCurveTo(2.58, 0.89, 2.66, 0.68, 2.48, 0.60);
  scrollShape.lineTo(2.34, 0.58);
  scrollShape.closePath();

  const cheekScrollGeo = new THREE.ExtrudeGeometry(scrollShape, {
    depth: 0.48,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.032,
    bevelSegments: 2,
    curveSegments: 16,
  });
  cheekScrollGeo.translate(0, 0, -0.24);
  cheekScrollGeo.rotateY(-Math.PI * 0.5);

  // Turned brass balustrade colonnette post
  const balPts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.056, 0.02),
    new THREE.Vector2(0.042, 0.06),
    new THREE.Vector2(0.024, 0.12),
    new THREE.Vector2(0.040, 0.18),
    new THREE.Vector2(0.022, 0.25),
    new THREE.Vector2(0.036, 0.31),
    new THREE.Vector2(0.048, 0.35),
    new THREE.Vector2(0.01, 0.36),
  ];
  const balusterLatheGeo = new THREE.LatheGeometry(balPts, 10);

  // Continuous sloped brass handrail along the cheek coping spine
  const railCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 2.34, 10.42),
    new THREE.Vector3(0, 2.24, 10.78),
    new THREE.Vector3(0, 1.88, 11.45),
    new THREE.Vector3(0, 1.48, 12.15),
    new THREE.Vector3(0, 1.26, 12.58),
  ]);
  const handrailTubeGeo = new THREE.TubeGeometry(railCurve, 22, 0.030, 8, false);

  // Turned brass Padma-Diyo oil-lamp bowl
  const diyoPts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.095, 0.018),
    new THREE.Vector2(0.036, 0.065),
    new THREE.Vector2(0.048, 0.11),
    new THREE.Vector2(0.125, 0.17),
    new THREE.Vector2(0.105, 0.185),
    new THREE.Vector2(0.01, 0.135),
  ];
  const diyoBowlGeo = new THREE.LatheGeometry(diyoPts, 12);

  // Sculpted curled Makara snout / scroll bracket projecting from lower front of newel pedestal
  const makaraShape = new THREE.Shape();
  makaraShape.moveTo(0.0, 0.0);
  makaraShape.lineTo(0.0, 0.34);
  makaraShape.bezierCurveTo(0.16, 0.35, 0.32, 0.28, 0.36, 0.16);
  makaraShape.bezierCurveTo(0.38, 0.06, 0.24, 0.02, 0.18, 0.10);
  makaraShape.bezierCurveTo(0.14, 0.16, 0.22, 0.20, 0.24, 0.14);
  makaraShape.lineTo(0.14, 0.0);
  makaraShape.closePath();
  const makaraCorbelGeo = new THREE.ExtrudeGeometry(makaraShape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.022,
    bevelSegments: 2,
    curveSegments: 12,
  });
  makaraCorbelGeo.translate(0, 0, -0.14);
  makaraCorbelGeo.rotateY(-Math.PI * 0.5);

  // Catenary brass/marigold festoon garland between Purna-Kalash corner lotus buds
  const garlandCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.24, 0.20, 0),
    new THREE.Vector3(-0.12, 0.09, 0.04),
    new THREE.Vector3(0.0, 0.05, 0.06),
    new THREE.Vector3(0.12, 0.09, 0.04),
    new THREE.Vector3(0.24, 0.20, 0),
  ]);
  const garlandTubeGeo = new THREE.TubeGeometry(garlandCurve, 12, 0.016, 6, false);

  return {
    petalGeo,
    flameGeo,
    treadCapGeo,
    bullnoseGeo,
    brassNosingGeo,
    riserBodyGeo,
    riserFrameGeo,
    riserRecessGeo,
    rosetteTorusGeo,
    rosetteBossGeo,
    sideRunnerGeo,
    cheekScrollGeo,
    balusterLatheGeo,
    handrailTubeGeo,
    diyoBowlGeo,
    makaraCorbelGeo,
    garlandTubeGeo,
  };
}

function sampleSpineHeight(z: number): number {
  const t = THREE.MathUtils.clamp((z - 10.70) / (12.56 - 10.70), 0, 1);
  // Evaluates the S-curve coping profile height cleanly so brass balusters seat firmly into stone
  const s = t * t * (3 - 2 * t);
  return 2.02 - s * 1.06;
}

/**
 * Builds one monumental, intricately sculpted Newari stone-and-brass cardinal stairway:
 * - Semicircular Chandrasila moonstone threshold apse with brass lotus inlay (nonCollidable)
 * - 9 overhanging bullnose granite steps with carved basalt riser relief panels, bronze lotus bosses & brass nosing
 * - Ceremonial crimson-and-gold brocade stair runner with brass stair rods (West entrance)
 * - Tiered carved stone cheek balustrades with terracotta & bronze dado inlays, sweeping beveled Makara-Sunda
 *   coping scrolls, turned brass colonnette railings, and glowing Padma-Diyo oil lamps
 * - Multi-tier carved Padmapitha newel thrones crowned by Guardian Simha Lions (West) or
 *   Purna-Kalash Pancha-Ratna finials & Makara scroll brackets (N/E/S)
 */
export function buildDetailedTempleStairway(
  side: number,
  courtyardY: number,
  plinthDeckY: number,
  plinthDeckHalf: number,
  mats: PashupatinathPbrMaterials,
  diyoFlameMat: THREE.Material,
  cache: TempleStairSharedCache,
): THREE.Group {
  const stairGroup = new THREE.Group();
  stairGroup.name = `PashupatiDetailedStairway_${side}`;
  stairGroup.rotation.y = (side * Math.PI) / 2;

  const gold = mats.castGoldSculptureMat;
  const bronze = mats.agedBronzeMat;
  const stoneBody = mats.granitePlinthMat;
  const basalt = mats.gateBasaltShaftMat;
  const carvedStone = mats.gateCapitalStoneMat;

  // -------------------------------------------------------------------------
  // 1. SEMICIRCULAR CHANDRASILA MOONSTONE THRESHOLD APSE (nonCollidable)
  // -------------------------------------------------------------------------
  const thresholdGroup = new THREE.Group();
  thresholdGroup.userData.nonCollidable = true;
  thresholdGroup.position.set(0, courtyardY, 13.06);

  const outerArc = new THREE.Mesh(
    new THREE.CylinderGeometry(2.32, 2.34, 0.020, 28, 1, false, -Math.PI * 0.5, Math.PI),
    basalt,
  );
  outerArc.position.y = 0.008;
  outerArc.receiveShadow = true;

  const midArc = new THREE.Mesh(
    new THREE.CylinderGeometry(1.94, 1.96, 0.020, 26, 1, false, -Math.PI * 0.5, Math.PI),
    carvedStone,
  );
  midArc.position.y = 0.015;
  midArc.receiveShadow = true;

  const innerArc = new THREE.Mesh(
    new THREE.CylinderGeometry(1.16, 1.18, 0.020, 22, 1, false, -Math.PI * 0.5, Math.PI),
    basalt,
  );
  innerArc.position.y = 0.022;
  innerArc.receiveShadow = true;

  // Burnished brass crescent border & radial lotus petals embedded in Chandrasila stone
  const brassArc = new THREE.Mesh(
    new THREE.TorusGeometry(1.56, 0.022, 6, 28, Math.PI),
    gold,
  );
  brassArc.rotation.x = Math.PI * 0.5;
  brassArc.position.y = 0.030;

  for (let p = 0; p < 9; p++) {
    const a = -Math.PI * 0.42 + (p / 8) * Math.PI * 0.84;
    const petal = new THREE.Mesh(cache.petalGeo, gold);
    petal.scale.set(1.2, 1.25, 0.55);
    petal.position.set(Math.sin(a) * 1.38, 0.026, Math.cos(a) * 1.38);
    petal.rotation.y = a;
    petal.rotation.x = Math.PI * 0.47;
    thresholdGroup.add(petal);
  }

  // Central carved Ashtamangala lotus medallion on Chandrasila stone
  const centerRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.022, 6, 18), gold);
  centerRing.rotation.x = Math.PI * 0.5;
  centerRing.position.set(0, 0.032, 0.46);
  const centerBoss = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), bronze);
  centerBoss.scale.set(1, 0.25, 1);
  centerBoss.position.set(0, 0.033, 0.46);

  thresholdGroup.add(outerArc, midArc, innerArc, brassArc, centerRing, centerBoss);
  stairGroup.add(thresholdGroup);

  // -------------------------------------------------------------------------
  // 2. OVERHANGING BULLNOSE GRANITE TREADS, CARVED RISER PANELS & BRASS INLAY
  // -------------------------------------------------------------------------
  const treadsVisual = new THREE.Group();
  treadsVisual.userData.nonCollidable = true;
  const stairSteps = 9;
  const totalRise = plinthDeckY - courtyardY;
  const stepH = totalRise / stairSteps;
  const zFrontStart = 13.05;
  const stepRun = (zFrontStart - plinthDeckHalf) / stairSteps;

  for (let s = 0; s < stairSteps; s++) {
    const topY = courtyardY + (s + 1) * stepH;
    const frontZ = zFrontStart - s * stepRun;
    const centerZ = frontZ - stepRun * 0.5;

    // Recessed carved basalt riser & body block
    const riser = new THREE.Mesh(cache.riserBodyGeo, stoneBody);
    riser.position.set(0, topY - 0.125, centerZ - 0.022);
    riser.castShadow = true;
    riser.receiveShadow = true;
    treadsVisual.add(riser);

    // 3 Framed carved riser relief dado panels with bronze lotus medallions on every step
    for (const rx of [-1.42, 0, 1.42]) {
      const frame = new THREE.Mesh(cache.riserFrameGeo, basalt);
      frame.position.set(rx, topY - 0.118, frontZ - 0.028);
      const recess = new THREE.Mesh(cache.riserRecessGeo, carvedStone);
      recess.position.set(rx, topY - 0.118, frontZ - 0.021);
      const rosTorus = new THREE.Mesh(cache.rosetteTorusGeo, bronze);
      rosTorus.position.set(rx, topY - 0.118, frontZ - 0.011);
      const rosBoss = new THREE.Mesh(cache.rosetteBossGeo, gold);
      rosBoss.scale.set(1, 1, 0.55);
      rosBoss.position.set(rx, topY - 0.118, frontZ - 0.008);
      treadsVisual.add(frame, recess, rosTorus, rosBoss);
    }

    // Overhanging granite tread cap + rounded stone bullnose edge
    const treadCap = new THREE.Mesh(cache.treadCapGeo, mats.graniteFlagstoneMat);
    treadCap.position.set(0, topY - 0.024, centerZ - 0.012);
    treadCap.castShadow = true;
    treadCap.receiveShadow = true;

    const bullnose = new THREE.Mesh(cache.bullnoseGeo, carvedStone);
    bullnose.position.set(0, topY - 0.024, frontZ);
    bullnose.receiveShadow = true;

    // Burnished inlaid brass nosing strip + twin side runner trim inlays
    const nosing = new THREE.Mesh(cache.brassNosingGeo, gold);
    nosing.position.set(0, topY + 0.003, frontZ - 0.018);
    treadsVisual.add(treadCap, bullnose, nosing);

    for (const sx of [-2.22, 2.22]) {
      const runner = new THREE.Mesh(cache.sideRunnerGeo, bronze);
      runner.position.set(sx, topY + 0.004, centerZ - 0.014);
      treadsVisual.add(runner);
    }

    // Ceremonial crimson-and-gold woven stair runner & brass carpet rods on Western Main Entrance
    if (side === 3) {
      const carpetTread = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.012, stepRun + 0.025), mats.crimsonClothMat);
      carpetTread.position.set(0, topY + 0.011, centerZ - 0.005);
      const carpetRiser = new THREE.Mesh(new THREE.BoxGeometry(1.48, stepH - 0.015, 0.014), mats.crimsonClothMat);
      carpetRiser.position.set(0, topY - stepH * 0.5, frontZ + 0.005);
      treadsVisual.add(carpetTread, carpetRiser);

      for (const bx of [-0.77, 0.77]) {
        const goldBorderT = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.013, stepRun + 0.026), gold);
        goldBorderT.position.set(bx, topY + 0.0115, centerZ - 0.005);
        const goldBorderR = new THREE.Mesh(new THREE.BoxGeometry(0.055, stepH - 0.015, 0.015), gold);
        goldBorderR.position.set(bx, topY - stepH * 0.5, frontZ + 0.005);
        treadsVisual.add(goldBorderT, goldBorderR);
      }

      // Turned brass stair-rod & end finials tucked neatly into inner crease
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 1.68, 8), gold);
      rod.rotation.z = Math.PI * 0.5;
      rod.position.set(0, topY + 0.016, frontZ - stepRun + 0.018);
      treadsVisual.add(rod);
      for (const fx of [-0.85, 0.85]) {
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.023, 8, 6), gold);
        tip.position.set(fx, topY + 0.016, frontZ - stepRun + 0.018);
        treadsVisual.add(tip);
      }
    }
  }

  // Subtle corner marigold blossom & brass thali threshold offerings on bottom stair corners
  for (const sx of [-1.96, 1.96]) {
    const thali = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.018, 12), gold);
    thali.position.set(sx, courtyardY + stepH + 0.009, zFrontStart - stepRun * 0.52);
    treadsVisual.add(thali);
    for (let m = 0; m < 4; m++) {
      const a = (m / 4) * Math.PI * 2;
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.036, 0), mats.marigoldMat);
      puff.position.set(
        sx + Math.cos(a) * 0.055,
        courtyardY + stepH + 0.032,
        zFrontStart - stepRun * 0.52 + Math.sin(a) * 0.055,
      );
      treadsVisual.add(puff);
    }
  }
  stairGroup.add(treadsVisual);

  // -------------------------------------------------------------------------
  // 3. SCULPTED CHEEK BALUSTRADES, SWEEPING SUNDA COPING & BRASS HANDRAILS
  // -------------------------------------------------------------------------
  for (const sx of [-2.74, 2.74]) {
    const sideSign = Math.sign(sx);

    // A. Tiered carved masonry cheek body (matches Peti plinth granite with crisp dark-basalt string-courses)
    const baseBody = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.44, 2.94), stoneBody);
    baseBody.position.set(sx, courtyardY + 0.22, 11.62);
    baseBody.castShadow = true;
    baseBody.receiveShadow = true;

    const baseCap = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 2.99), basalt);
    baseCap.position.set(sx, courtyardY + 0.48, 11.62);

    const midBody = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.52, 2.16), stoneBody);
    midBody.position.set(sx, courtyardY + 0.78, 11.25);
    midBody.castShadow = true;
    midBody.receiveShadow = true;

    const midCap = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.075, 2.22), basalt);
    midCap.position.set(sx, courtyardY + 1.075, 11.25);

    const topBody = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.48, 1.08), stoneBody);
    topBody.position.set(sx, courtyardY + 1.35, 10.71);
    topBody.castShadow = true;

    const topMold = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.07, 1.12), basalt);
    topMold.position.set(sx, courtyardY + 1.62, 10.71);

    stairGroup.add(baseBody, baseCap, midBody, midCap, topBody, topMold);

    // B. Recessed Dachi-Appa brick & bronze lotus dado medallions on BOTH inner & outer faces
    const dadoSpecs: Array<[number, number, number, number]> = [
      [11.98, courtyardY + 0.24, 0.88, 0.24],
      [11.42, courtyardY + 0.78, 0.80, 0.28],
      [10.71, courtyardY + 1.35, 0.64, 0.28],
    ];
    for (const [dz, dy, lenZ, hY] of dadoSpecs) {
      const halfW = dy < courtyardY + 0.5 ? 0.35 : dy < courtyardY + 1.1 ? 0.31 : 0.30;
      for (const faceSign of [-1, 1]) {
        const fx = sx + faceSign * (halfW + 0.012);
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.024, hY + 0.06, lenZ + 0.08), carvedStone);
        frame.position.set(fx, dy, dz);
        const brick = new THREE.Mesh(new THREE.BoxGeometry(0.026, hY, lenZ), mats.dachiAppaBrickMat);
        brick.position.set(fx + faceSign * 0.004, dy, dz);

        const medTorus = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 6, 14), bronze);
        medTorus.rotation.y = Math.PI * 0.5;
        medTorus.position.set(fx + faceSign * 0.022, dy, dz);
        const medBoss = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), gold);
        medBoss.scale.set(0.5, 1, 1);
        medBoss.position.set(fx + faceSign * 0.028, dy, dz);
        stairGroup.add(frame, brick, medTorus, medBoss);
      }
    }

    // C. Continuous Beveled Sweeping Makara-Sunda Stone Coping Spine
    const copingSpine = new THREE.Mesh(cache.cheekScrollGeo, carvedStone);
    copingSpine.position.set(sx, courtyardY, 10.18);
    copingSpine.castShadow = true;
    copingSpine.receiveShadow = true;
    stairGroup.add(copingSpine);

    // D. Turned Brass Colonnette Balusters & Continuous Curved Handrail
    const handrail = new THREE.Mesh(cache.handrailTubeGeo, gold);
    handrail.position.set(sx, courtyardY, 0);
    handrail.castShadow = true;
    stairGroup.add(handrail);

    for (const bz of [10.48, 10.98, 11.48, 11.98, 12.48]) {
      const spineTopY = sampleSpineHeight(bz);
      const bal = new THREE.Mesh(cache.balusterLatheGeo, gold);
      bal.position.set(sx, courtyardY + spineTopY - 0.05, bz);
      bal.castShadow = true;
      stairGroup.add(bal);
    }

    // Gilded finial spheres capping top & bottom ends of brass handrail
    for (const [rz, ry] of [
      [10.40, 2.34],
      [12.60, 1.26],
    ]) {
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), gold);
      knob.position.set(sx, courtyardY + ry, rz);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.09, 8), gold);
      spire.position.set(sx, courtyardY + ry + 0.075, rz);
      stairGroup.add(knob, spire);
    }

    // Upper balustrade terrace Padma-Diyo oil lamp (resting flush on flat top shoulder)
    const topDiyo = new THREE.Mesh(cache.diyoBowlGeo, gold);
    topDiyo.position.set(sx, courtyardY + 2.05, 10.26);
    const topFlame = new THREE.Mesh(cache.flameGeo, diyoFlameMat);
    topFlame.position.set(sx, courtyardY + 2.23, 10.26);
    stairGroup.add(topDiyo, topFlame);

    // -----------------------------------------------------------------------
    // 4. MONUMENTAL PADMAPITHA NEWEL PEDESTAL + MAKARA CORBEL + GUARDIAN
    // -----------------------------------------------------------------------
    const newelZ = 13.06;
    const nFoot = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.16, 0.88), stoneBody);
    nFoot.position.set(sx, courtyardY + 0.08, newelZ);
    nFoot.castShadow = true;
    nFoot.receiveShadow = true;

    const nMold = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.09, 0.80), basalt);
    nMold.position.set(sx, courtyardY + 0.205, newelZ);

    const nWaist = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.30, 0.70), stoneBody);
    nWaist.position.set(sx, courtyardY + 0.40, newelZ);
    nWaist.castShadow = true;

    const nCapMold = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.80), basalt);
    nCapMold.position.set(sx, courtyardY + 0.58, newelZ);

    const nCap = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.09, 0.86), carvedStone);
    nCap.position.set(sx, courtyardY + 0.655, newelZ);
    nCap.castShadow = true;
    stairGroup.add(nFoot, nMold, nWaist, nCapMold, nCap);

    // 4 Corner carved sandstone pilasters on newel waist
    for (const px of [-0.30, 0.30]) {
      for (const pz of [-0.32, 0.32]) {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.32, 0.11), carvedStone);
        pil.position.set(sx + px, courtyardY + 0.40, newelZ + pz);
        stairGroup.add(pil);
      }
    }

    // Carved front terracotta + bronze lotus medallion on newel waist
    const frontPlate = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.028), mats.dachiAppaBrickMat);
    frontPlate.position.set(sx, courtyardY + 0.40, newelZ + 0.36);
    const frontRing = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.018, 6, 14), bronze);
    frontRing.position.set(sx, courtyardY + 0.40, newelZ + 0.38);
    const frontBoss = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), gold);
    frontBoss.scale.set(1, 1, 0.55);
    frontBoss.position.set(sx, courtyardY + 0.40, newelZ + 0.39);
    stairGroup.add(frontPlate, frontRing, frontBoss);

    // Sculpted stone Makara scroll bracket projecting forward from lower front of newel
    const makaraCorbel = new THREE.Mesh(cache.makaraCorbelGeo, carvedStone);
    makaraCorbel.position.set(sx, courtyardY + 0.12, newelZ + 0.40);
    makaraCorbel.castShadow = true;
    const makaraEye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), gold);
    makaraEye.position.set(sx + sideSign * 0.15, courtyardY + 0.35, newelZ + 0.60);
    stairGroup.add(makaraCorbel, makaraEye);

    // Ring of 12 outward-curling carved stone lotus petals crowning the newel cornice
    for (let lp = 0; lp < 12; lp++) {
      const a = (lp / 12) * Math.PI * 2;
      const lpMesh = new THREE.Mesh(cache.petalGeo, carvedStone);
      lpMesh.scale.set(1.05, 1.05, 0.9);
      lpMesh.position.set(sx + Math.sin(a) * 0.34, courtyardY + 0.69, newelZ + Math.cos(a) * 0.34);
      lpMesh.rotation.y = a;
      lpMesh.rotation.x = 0.48;
      stairGroup.add(lpMesh);
    }

    // Dedicated front corbel shelf + Sukunda brass oil lamp clearing all newel sculptures cleanly
    const lampBracket = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.24), carvedStone);
    lampBracket.position.set(sx, courtyardY + 0.65, newelZ + 0.52);
    const frontDiyo = new THREE.Mesh(cache.diyoBowlGeo, gold);
    frontDiyo.scale.setScalar(0.80);
    frontDiyo.position.set(sx, courtyardY + 0.68, newelZ + 0.54);
    const frontFlame = new THREE.Mesh(cache.flameGeo, diyoFlameMat);
    frontFlame.scale.setScalar(0.84);
    frontFlame.position.set(sx, courtyardY + 0.83, newelZ + 0.54);
    stairGroup.add(lampBracket, frontDiyo, frontFlame);

    if (side === 3) {
      // Western Main Ceremonial Entrance: Guardian Simha Stone Lion atop lotus-crowned pedestal
      const simha = buildDetailedGateSimhaLion(mats);
      simha.scale.setScalar(0.62);
      simha.position.set(sx, courtyardY + 0.70, newelZ - 0.02);
      stairGroup.add(simha);
    } else {
      // North, East & South Stairways: Full 360-deg Padmapitha Throne + Purna-Kalash Pancha-Ratna Finial
      const padmaBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.08, 16), bronze);
      padmaBase.position.set(sx, courtyardY + 0.74, newelZ - 0.02);
      const padmaCollar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.036, 8, 18), gold);
      padmaCollar.rotation.x = Math.PI * 0.5;
      padmaCollar.position.set(sx, courtyardY + 0.81, newelZ - 0.02);
      stairGroup.add(padmaBase, padmaCollar);

      for (let gp = 0; gp < 10; gp++) {
        const a = (gp / 10) * Math.PI * 2;
        const gPetal = new THREE.Mesh(cache.petalGeo, gold);
        gPetal.scale.set(0.85, 0.90, 0.75);
        gPetal.position.set(
          sx + Math.sin(a) * 0.25,
          courtyardY + 0.79,
          newelZ - 0.02 + Math.cos(a) * 0.25,
        );
        gPetal.rotation.y = a;
        gPetal.rotation.x = 0.38;
        stairGroup.add(gPetal);
      }

      const mainKalash = buildDetailedGoldenGajur(0.92, 0.20, gold, bronze);
      mainKalash.position.set(sx, courtyardY + 0.82, newelZ - 0.02);
      stairGroup.add(mainKalash);

      // 4 Corner miniature gilded lotus-bud finials connected by draped festoon garlands
      for (const cx of [-0.24, 0.24]) {
        for (const cz of [-0.24, 0.24]) {
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.18, 8), bronze);
          stem.position.set(sx + cx, courtyardY + 0.79, newelZ - 0.02 + cz);
          const bud = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), gold);
          bud.scale.set(1, 1.38, 1);
          bud.position.set(sx + cx, courtyardY + 0.91, newelZ - 0.02 + cz);
          const budTip = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.075, 6), gold);
          budTip.position.set(sx + cx, courtyardY + 0.99, newelZ - 0.02 + cz);
          stairGroup.add(stem, bud, budTip);
        }
      }

      for (let gSide = 0; gSide < 4; gSide++) {
        const gA = (gSide * Math.PI) / 2;
        const garland = new THREE.Mesh(cache.garlandTubeGeo, mats.marigoldMat);
        garland.position.set(sx + Math.sin(gA) * 0.24, courtyardY + 0.70, newelZ - 0.02 + Math.cos(gA) * 0.24);
        garland.rotation.y = gA;
        stairGroup.add(garland);
      }
    }
  }

  return stairGroup;
}

export { buildOrnateCarvedTorana };
