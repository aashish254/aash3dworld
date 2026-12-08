import * as THREE from 'three';
import { BOUDHA_COMPLEX } from './boudhanathData';
import { buildSculptedDhyaniBuddha } from './boudhanathGateCraft';
import { weldLatheSeamNormals } from './janakiMandirCraft';
import { StupaPbrMaterials } from './stupaTextures';

function addCleanStaticMesh(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  castShadow = true,
  receiveShadow = true,
  nonCollidable = false,
): THREE.Mesh {
  if (!geo.getAttribute('uv')) {
    const count = geo.getAttribute('position')?.count ?? 0;
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  if (!geo.getAttribute('normal')) {
    geo.computeVertexNormals();
  }
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  if (nonCollidable) {
    mesh.userData.nonCollidable = true;
  }
  parent.add(mesh);
  return mesh;
}

/**
 * Creates a world-scaled beveled square/rectangular prism via ExtrudeGeometry centered on X/Z,
 * standing cleanly from local y=0 to local y=height, with crisp chamfered specular edges.
 */
function createBeveledSquareTierGeo(
  width: number,
  height: number,
  bevelSize: number,
  bevelThickness: number,
  uvMetersPerTile = 2.2,
): THREE.BufferGeometry {
  const innerW = Math.max(0.2, width - bevelSize * 2);
  const hw = innerW * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hw);
  shape.lineTo(hw, -hw);
  shape.lineTo(hw, hw);
  shape.lineTo(-hw, hw);
  shape.closePath();

  const extrudeDepth = Math.max(0.02, height - bevelThickness * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeDepth,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments: 2,
    curveSegments: 2,
  });
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, bevelThickness, 0);

  // Normalize UVs cleanly in meters so repousse copper plates & rivets stay uniform across all 13 Bhumis
  const pos = geo.getAttribute('position');
  const uv = geo.getAttribute('uv');
  if (pos && uv) {
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const u = (x + z) / uvMetersPerTile;
      const v = y / Math.max(0.25, height);
      uv.setXY(i, u, v);
    }
    uv.needsUpdate = true;
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a genuine 3D undulating pleated circular brocade valance skirt with scalloped lower hem.
 */
function createPleatedCircularValanceGeo(
  topRadius: number,
  bottomRadius: number,
  height: number,
  radialSegments = 96,
  pleats = 32,
  pleatAmp = 0.055,
  scallopAmp = 0.065,
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(
    topRadius,
    bottomRadius,
    height,
    radialSegments,
    6,
    true,
  );
  const pos = geo.getAttribute('position');
  const uv = geo.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const vNorm = THREE.MathUtils.clamp((height * 0.5 - y) / height, 0, 1); // 0 top -> 1 bottom hem
    const theta = Math.atan2(x, z);
    const r = Math.hypot(x, z) || 1;
    const pleatWave = Math.sin(theta * pleats) * pleatAmp * Math.pow(vNorm, 0.85);
    const scaleR = (r + pleatWave) / r;
    const scallopDrop = -Math.abs(Math.sin(theta * pleats * 0.5)) * scallopAmp * vNorm;
    pos.setXYZ(i, x * scaleR, y + scallopDrop, z * scaleR);
    if (uv) {
      uv.setXY(i, uv.getX(i) * 2.0, uv.getY(i));
    }
  }
  pos.needsUpdate = true;
  if (uv) uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a flat 3D pleated silk valance curtain strip hanging along one Harmika face.
 */
function createPleatedFaceValanceGeo(
  width: number,
  height: number,
  pleats = 12,
  pleatAmp = 0.048,
  scallopAmp = 0.052,
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, height, pleats * 4, 6);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const vNorm = THREE.MathUtils.clamp((height * 0.5 - y) / height, 0, 1);
    const uNorm = (x + width * 0.5) / width;
    const zWave = Math.sin(uNorm * Math.PI * 2 * pleats) * pleatAmp * Math.pow(vNorm, 0.8);
    const scallopDrop = -Math.abs(Math.sin(uNorm * Math.PI * pleats)) * scallopAmp * vNorm;
    pos.setXYZ(i, x, y + scallopDrop, zWave);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a sleek curved Torana crescent pediment with pointed Kirtimukha apex for Harmika crowns.
 */
function createToranaCrownArchGeo(width: number, height: number, depth: number): THREE.BufferGeometry {
  const hw = width * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.quadraticCurveTo(-hw * 0.88, height * 0.58, -hw * 0.24, height * 0.84);
  shape.quadraticCurveTo(0, height * 1.04, 0, height * 1.12);
  shape.quadraticCurveTo(0, height * 1.04, hw * 0.24, height * 0.84);
  shape.quadraticCurveTo(hw * 0.88, height * 0.58, hw, 0);
  shape.lineTo(hw * 0.82, 0);
  shape.quadraticCurveTo(hw * 0.58, height * 0.42, 0, height * 0.58);
  shape.quadraticCurveTo(-hw * 0.58, height * 0.42, -hw * 0.82, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.035,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.translate(0, 0, -depth * 0.5);
  const pos = geo.getAttribute('position');
  const uv = geo.getAttribute('uv');
  if (pos && uv) {
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) + hw) / Math.max(0.5, width), pos.getY(i) / Math.max(0.5, height));
    }
    uv.needsUpdate = true;
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an ornate bronze Kinkini hanging temple bell with flared skirt, clapper ball & suspension loop.
 */
function createKinkiniBellGeo(scale = 1.0): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.068 * scale, 0.0),
    new THREE.Vector2(0.062 * scale, 0.025 * scale),
    new THREE.Vector2(0.044 * scale, 0.08 * scale),
    new THREE.Vector2(0.036 * scale, 0.145 * scale),
    new THREE.Vector2(0.018 * scale, 0.18 * scale),
    new THREE.Vector2(0.004 * scale, 0.20 * scale),
  ];
  return weldLatheSeamNormals(new THREE.LatheGeometry(pts, 14), 14);
}

/**
 * 1. MONUMENTAL ANDA DOME, STEPPED DRUM CORNICE, 36 NICHE FRIEZE & 4 CARDINAL SHRIINES
 */
export function buildBoudhanathAndaDome(
  staticGroup: THREE.Group,
  mats: StupaPbrMaterials,
): void {
  const c = BOUDHA_COMPLEX;
  const rBase = c.domeRadius;

  // High-segment stepped circular lime-plaster drum & lotus molding collar (y = tier3Y .. tier3Y + 1.25)
  const drumPts: THREE.Vector2[] = [
    new THREE.Vector2(rBase - 0.1, 0.0),
    new THREE.Vector2(rBase + 0.58, 0.0),
    new THREE.Vector2(rBase + 0.56, 0.22),
    new THREE.Vector2(rBase + 0.44, 0.28),
    new THREE.Vector2(rBase + 0.44, 0.58),
    new THREE.Vector2(rBase + 0.50, 0.68),
    new THREE.Vector2(rBase + 0.34, 0.80),
    new THREE.Vector2(rBase + 0.24, 1.06),
    new THREE.Vector2(rBase + 0.02, 1.18),
    new THREE.Vector2(rBase - 0.12, 1.18),
  ];
  const drumGeo = weldLatheSeamNormals(new THREE.LatheGeometry(drumPts, 84), 84);
  const drumMesh = addCleanStaticMesh(staticGroup, drumGeo, mats.whiteStuccoMat, true, true);
  drumMesh.position.y = c.tier3Y;

  // Granite stone water-table skirting at Tier 3 junction
  const skirtGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(rBase + 0.50, 0.0),
        new THREE.Vector2(rBase + 0.70, 0.0),
        new THREE.Vector2(rBase + 0.66, 0.16),
        new THREE.Vector2(rBase + 0.52, 0.20),
      ],
      72,
    ),
    72,
  );
  const skirtMesh = addCleanStaticMesh(staticGroup, skirtGeo, mats.graniteCurbMat, false, true);
  skirtMesh.position.y = c.tier3Y;

  // High-resolution whitewashed Anda hemisphere (96x56 segments — silky smooth silhouette!)
  const domeGeo = new THREE.SphereGeometry(rBase, 96, 56, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const dome = new THREE.Mesh(domeGeo, mats.stupaDomeChhyonMat);
  dome.scale.set(1.0, 0.89, 1.0);
  dome.position.y = c.tier3Y + 0.20;
  dome.castShadow = true;
  dome.receiveShadow = true;
  staticGroup.add(dome);

  // Crisp bright whitewashed drum cornice ring (matching real Boudhanath continuous drum lip)
  const corniceRing = new THREE.Mesh(
    new THREE.TorusGeometry(rBase + 0.13, 0.095, 10, 84),
    mats.whiteStuccoMat,
  );
  corniceRing.rotation.x = Math.PI * 0.5;
  corniceRing.position.y = c.tier3Y + 1.14;
  staticGroup.add(corniceRing);

  // 72 Crisp Recessed Dark Chaitya Lamp/Deity Window Slots around the white drum (skipping 4 cardinal shrine corridors)
  const bayCount = 72;
  const slotRecessGeo = new THREE.BoxGeometry(0.22, 0.40, 0.14);
  const slotLintelGeo = new THREE.BoxGeometry(0.32, 0.065, 0.16);
  const slotSillGeo = new THREE.BoxGeometry(0.30, 0.055, 0.16);
  const miniLampBowlGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.002, 0.0),
        new THREE.Vector2(0.042, 0.0),
        new THREE.Vector2(0.020, 0.024),
        new THREE.Vector2(0.068, 0.048),
        new THREE.Vector2(0.060, 0.062),
        new THREE.Vector2(0.002, 0.058),
      ],
      10,
    ),
    10,
  );
  for (let i = 0; i < bayCount; i++) {
    const ang = (i / bayCount) * Math.PI * 2;
    // Skip slots colliding with the 4 cardinal Dhyani Buddha shrines (0, 90, 180, 270 deg)
    if (Math.abs(Math.sin(ang)) < 0.105 || Math.abs(Math.cos(ang)) < 0.105) continue;
    const sn = Math.sin(ang);
    const cs = Math.cos(ang);
    const nx = sn * (rBase + 0.39);
    const nz = cs * (rBase + 0.39);

    const recess = addCleanStaticMesh(staticGroup, slotRecessGeo, mats.darkVelvetLinerMat, false, true, true);
    recess.position.set(nx, c.tier3Y + 0.56, nz);
    recess.rotation.y = ang;

    const lintel = addCleanStaticMesh(staticGroup, slotLintelGeo, mats.whiteStuccoMat, false, true, true);
    lintel.position.set(nx + sn * 0.015, c.tier3Y + 0.78, nz + cs * 0.015);
    lintel.rotation.y = ang;

    const sill = addCleanStaticMesh(staticGroup, slotSillGeo, mats.whiteStuccoMat, false, true, true);
    sill.position.set(nx + sn * 0.015, c.tier3Y + 0.33, nz + cs * 0.015);
    sill.rotation.y = ang;

    const lamp = addCleanStaticMesh(staticGroup, miniLampBowlGeo, mats.prayerWheelBrassMat, false, true, true);
    lamp.position.set(nx + sn * 0.07, c.tier3Y + 0.36, nz + cs * 0.07);
  }

  // 4 Cardinal Gilded Dhyani Buddha Tabernacle Shrines at Dome Foot (keeping r <= 14.08 so Tier 3 deck r=15.0 is unobstructed)
  for (let dirIdx = 0; dirIdx < 4; dirIdx++) {
    const yaw = dirIdx * Math.PI * 0.5;
    const shrine = new THREE.Group();
    shrine.rotation.y = yaw;
    const sz = rBase + 0.16;

    const sill = addCleanStaticMesh(
      shrine,
      new THREE.BoxGeometry(1.52, 0.24, 0.62),
      mats.carvedBasaltMat,
      true,
      true,
      true,
    );
    sill.position.set(0, c.tier3Y + 0.12, sz);

    const frameBack = addCleanStaticMesh(
      shrine,
      new THREE.BoxGeometry(1.26, 1.56, 0.34),
      mats.tibetanVermilionWoodMat,
      true,
      true,
      true,
    );
    frameBack.position.set(0, c.tier3Y + 0.96, sz - 0.04);

    for (const sx of [-0.52, 0.52]) {
      const pilaster = addCleanStaticMesh(
        shrine,
        new THREE.BoxGeometry(0.14, 1.48, 0.24),
        mats.harmikaGoldMat,
        true,
        true,
        true,
      );
      pilaster.position.set(sx, c.tier3Y + 0.94, sz + 0.10);
    }

    const torana = addCleanStaticMesh(
      shrine,
      createToranaCrownArchGeo(1.42, 0.72, 0.16),
      mats.harmikaGoldMat,
      true,
      true,
      true,
    );
    torana.position.set(0, c.tier3Y + 1.68, sz + 0.14);

    const buddha = buildSculptedDhyaniBuddha(mats, {
      scale: 0.74,
      reliefFlattenZ: 0.75,
      includePrabhamandala: true,
    });
    buddha.position.set(0, c.tier3Y + 0.28, sz + 0.12);
    buddha.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.userData.nonCollidable = true;
      }
    });
    shrine.add(buddha);

    staticGroup.add(shrine);
  }

  // Sculpted Gilded Lotus-Petal Collar Ring bridging top of Anda dome to Harmika plinth (y = 17.35 .. 17.85)
  const collarPts: THREE.Vector2[] = [
    new THREE.Vector2(2.2, 0.0),
    new THREE.Vector2(3.98, 0.0),
    new THREE.Vector2(4.06, 0.12),
    new THREE.Vector2(3.84, 0.24),
    new THREE.Vector2(3.62, 0.36),
    new THREE.Vector2(2.4, 0.36),
  ];
  const crownCollarGeo = weldLatheSeamNormals(new THREE.LatheGeometry(collarPts, 48), 48);
  const crownCollar = addCleanStaticMesh(staticGroup, crownCollarGeo, mats.harmikaGoldMat, true, true);
  crownCollar.position.y = 17.44;

  // 28 Carved Gilded Lotus Petals hugging the dome crown collar
  const petalGeo = new THREE.SphereGeometry(0.26, 8, 6);
  for (let p = 0; p < 28; p++) {
    const a = (p / 28) * Math.PI * 2;
    const pm = addCleanStaticMesh(staticGroup, petalGeo, mats.buddhaGoldMat, false, true);
    pm.scale.set(0.75, 1.35, 0.36);
    pm.position.set(Math.sin(a) * 3.84, 17.56, Math.cos(a) * 3.84);
    pm.rotation.set(0.38, a, 0);
  }
}

/**
 * 2. HARMIKA WISDOM EYES SANCTUARY WITH 3D RELIEF FEATURES, PLEATED VALANCES & PANCHABUDDHA CROWNS
 */
export function buildBoudhanathHarmika(
  staticGroup: THREE.Group,
  mats: StupaPbrMaterials,
): void {
  // Multi-tiered beveled golden Harmika plinth (y = 17.65 .. 18.28)
  const base1 = addCleanStaticMesh(
    staticGroup,
    createBeveledSquareTierGeo(5.68, 0.26, 0.07, 0.06),
    mats.agedBronzeMat,
  );
  base1.position.y = 17.64;

  const base2 = addCleanStaticMesh(
    staticGroup,
    createBeveledSquareTierGeo(5.38, 0.26, 0.06, 0.06),
    mats.harmikaGoldMat,
  );
  base2.position.y = 17.88;

  const base3 = addCleanStaticMesh(
    staticGroup,
    createBeveledSquareTierGeo(5.06, 0.18, 0.05, 0.04),
    mats.buddhaGoldMat,
  );
  base3.position.y = 18.12;

  // Main Harmika Sanctuary Cube with 1024x1024 painted + height-normal Wisdom Eyes (y = 18.28 .. 21.58)
  const cubeH = 3.30;
  const cubeW = 4.80;
  const harmikaCenterY = 18.28 + cubeH * 0.5; // 19.93
  const harmikaEyesBox = new THREE.Mesh(
    new THREE.BoxGeometry(cubeW, cubeH, cubeW),
    mats.harmikaEyesMat,
  );
  harmikaEyesBox.position.y = harmikaCenterY;
  harmikaEyesBox.castShadow = true;
  harmikaEyesBox.receiveShadow = true;
  staticGroup.add(harmikaEyesBox);

  // Corner Gilded Pilasters with capitals & turquoise/coral cabochon medallions
  const halfW = cubeW * 0.5;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pilaster = addCleanStaticMesh(
        staticGroup,
        new THREE.BoxGeometry(0.28, cubeH + 0.14, 0.28),
        mats.harmikaGoldMat,
      );
      pilaster.position.set(sx * (halfW - 0.02), harmikaCenterY, sz * (halfW - 0.02));

      const cap = addCleanStaticMesh(
        staticGroup,
        createBeveledSquareTierGeo(0.42, 0.22, 0.04, 0.04),
        mats.buddhaGoldMat,
      );
      cap.position.set(sx * (halfW - 0.02), 21.38, sz * (halfW - 0.02));

      // Corner pearl-bead rosette
      const jewel = addCleanStaticMesh(
        staticGroup,
        new THREE.SphereGeometry(0.085, 8, 8),
        mats.turquoiseCabochonMat,
        false,
        false,
      );
      jewel.position.set(sx * (halfW + 0.11), harmikaCenterY + 0.85, sz * (halfW + 0.11));
    }
  }

  // Build shared 3D sculpted relief geometries for the 4 cardinal Wisdom Eyes faces
  // Face UV height = 3.30m (local y in -1.65..+1.65), width = 4.80m (local x in -2.40..+2.40)
  // Note UV proportions from stupaTextures.ts (s=1024):
  // - Eyebrow centers at eyeX = ±1.04m, eyeY = +0.15m
  // - Urna at y = +0.76m
  // - Nepali "१" from y = -0.35m down to -1.18m
  const buildEyeBrowCurve = (sideX: number) =>
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(sideX * 0.20, 0.58, 0.02),
      new THREE.Vector3(sideX * 0.76, 0.84, 0.045),
      new THREE.Vector3(sideX * 1.38, 0.78, 0.04),
      new THREE.Vector3(sideX * 1.92, 0.52, 0.02),
    ]);
  const browGeoL = new THREE.TubeGeometry(buildEyeBrowCurve(-1), 20, 0.055, 8, false);
  const browGeoR = new THREE.TubeGeometry(buildEyeBrowCurve(1), 20, 0.055, 8, false);

  const buildEyelidRimCurve = (sideX: number, upper: boolean) =>
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(sideX * 0.22, 0.11, 0.02),
      new THREE.Vector3(sideX * 0.98, upper ? 0.36 : -0.10, 0.042),
      new THREE.Vector3(sideX * 1.88, 0.11, 0.02),
    ]);
  const upperLidL = new THREE.TubeGeometry(buildEyelidRimCurve(-1, true), 18, 0.036, 7, false);
  const lowerLidL = new THREE.TubeGeometry(buildEyelidRimCurve(-1, false), 18, 0.028, 7, false);
  const upperLidR = new THREE.TubeGeometry(buildEyelidRimCurve(1, true), 18, 0.036, 7, false);
  const lowerLidR = new THREE.TubeGeometry(buildEyelidRimCurve(1, false), 18, 0.028, 7, false);

  // Curly 3D Nepali numeral "१" (Ek) nose relief
  const ekCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.18, -0.38, 0.028),
    new THREE.Vector3(-0.04, -0.24, 0.042),
    new THREE.Vector3(0.16, -0.34, 0.045),
    new THREE.Vector3(0.14, -0.54, 0.042),
    new THREE.Vector3(-0.06, -0.60, 0.04),
    new THREE.Vector3(0.14, -0.78, 0.045),
    new THREE.Vector3(0.02, -1.02, 0.04),
    new THREE.Vector3(-0.22, -1.24, 0.03),
  ]);
  const ekTubeGeo = new THREE.TubeGeometry(ekCurve, 28, 0.064, 8, false);

  const urnaBezelGeo = new THREE.TorusGeometry(0.19, 0.034, 8, 22);
  const urnaGemGeo = new THREE.SphereGeometry(0.16, 12, 10);
  const studGemGeo = new THREE.SphereGeometry(0.055, 8, 6);
  const studBezelGeo = new THREE.TorusGeometry(0.068, 0.018, 6, 12);
  const irisDomeGeo = new THREE.SphereGeometry(0.24, 14, 10);

  for (let dirIdx = 0; dirIdx < 4; dirIdx++) {
    const face = new THREE.Group();
    face.rotation.y = dirIdx * Math.PI * 0.5;
    const fz = halfW + 0.005;

    // 3D Sculpted Eyebrows, Eyelid Bezels & Glossy Iris Reliefs
    for (const geo of [browGeoL, browGeoR, upperLidL, lowerLidL, upperLidR, lowerLidR]) {
      const m = addCleanStaticMesh(face, geo, mats.buddhaPedestalGrooveMat, false, true);
      m.position.set(0, harmikaCenterY, fz);
    }

    // Subtle 3D sapphire eye-iris glints inside each eye
    for (const sx of [-1, 1]) {
      const iris = addCleanStaticMesh(face, irisDomeGeo, mats.harmikaEyesMat, false, false);
      iris.scale.set(1.0, 0.92, 0.14);
      iris.position.set(sx * 1.03, harmikaCenterY + 0.12, fz + 0.006);
    }

    // 3D Jewel-Set Urna (Third Eye)
    const bezel = addCleanStaticMesh(face, urnaBezelGeo, mats.buddhaGoldMat, false, true);
    bezel.scale.set(0.85, 1.12, 1.0);
    bezel.position.set(0, harmikaCenterY + 0.76, fz + 0.02);

    const urnaGem = addCleanStaticMesh(face, urnaGemGeo, mats.coralCabochonMat, false, false);
    urnaGem.scale.set(0.82, 1.08, 0.34);
    urnaGem.position.set(0, harmikaCenterY + 0.76, fz + 0.022);

    // 3D Raised Nepali "१" Ek Emblem
    const ekMesh = addCleanStaticMesh(face, ekTubeGeo, mats.buddhaPedestalGrooveMat, true, true);
    ekMesh.position.set(0, harmikaCenterY, fz + 0.01);

    // Upper crimson-and-jewel frieze studs below Harmika valance (7 per face)
    for (let j = -3; j <= 3; j++) {
      const jx = j * 0.58;
      const jy = harmikaCenterY + 1.38;
      const jBezel = addCleanStaticMesh(face, studBezelGeo, mats.buddhaGoldMat, false, true);
      jBezel.position.set(jx, jy, fz + 0.025);
      const jCab = addCleanStaticMesh(
        face,
        studGemGeo,
        Math.abs(j) % 2 === 0 ? mats.turquoiseCabochonMat : mats.coralCabochonMat,
        false,
        false,
      );
      jCab.scale.set(1, 1, 0.45);
      jCab.position.set(jx, jy, fz + 0.032);
    }

    // 3D Bold Crimson-and-Gold Tibetan Awning Valance Skirt projecting cleanly outside the Harmika crown
    const faceValanceGeo = createPleatedFaceValanceGeo(5.46, 0.62, 16, 0.048, 0.042);
    const faceValance = addCleanStaticMesh(face, faceValanceGeo, mats.harmikaCrimsonValanceMat, true, true);
    faceValance.position.set(0, 21.22, halfW + 0.34);

    // 4 Panchabuddha Torana Crowns seated cleanly on the Bhumi base plinth above the red awning canopy
    const torana = addCleanStaticMesh(
      face,
      createToranaCrownArchGeo(2.65, 1.32, 0.20),
      mats.harmikaGoldMat,
      true,
      true,
    );
    torana.position.set(0, 21.96, halfW - 0.26);
    torana.rotation.x = -0.14;

    // Miniature sculpted Dhyani Buddha medallion seated inside each Harmika Torana crown
    const crownBuddha = buildSculptedDhyaniBuddha(mats, {
      scale: 0.66,
      reliefFlattenZ: 0.65,
      includePrabhamandala: false,
    });
    crownBuddha.position.set(0, 21.98, halfW - 0.10);
    face.add(crownBuddha);

    staticGroup.add(face);
  }

  // Projecting Crimson Tibetan Canopy Roof Block + Golden Upper Rim (y = 21.38 .. 21.94)
  const crimsonAwningCap = addCleanStaticMesh(
    staticGroup,
    createBeveledSquareTierGeo(5.68, 0.32, 0.08, 0.06),
    mats.harmikaCrimsonValanceMat,
  );
  crimsonAwningCap.position.y = 21.38;

  const cap2 = addCleanStaticMesh(
    staticGroup,
    createBeveledSquareTierGeo(5.42, 0.20, 0.06, 0.05),
    mats.harmikaGoldMat,
  );
  cap2.position.y = 21.68;
}

/**
 * 3. CRAFTED 13-STEP BODHISATTVA SPIRE (BHUMIS) WITH BEVELED TIERS, REPOUSSE PLATES & CORNER FINS
 */
export function buildBoudhanathBhumiSpire(
  staticGroup: THREE.Group,
  mats: StupaPbrMaterials,
): void {
  // Transition stepped lotus plinth bridging Harmika roof (5.46m) -> Bhumi Step 1 (4.48m)
  const plinthA = addCleanStaticMesh(
    staticGroup,
    createBeveledSquareTierGeo(4.86, 0.22, 0.06, 0.04),
    mats.agedBronzeMat,
  );
  plinthA.position.y = 21.84;

  const stepCount = 13;
  const baseY = 22.02;
  const pitchY = 0.825;

  for (let s = 0; s < stepCount; s++) {
    const t = s / (stepCount - 1);
    const stepW = THREE.MathUtils.lerp(4.46, 1.44, t);
    const sy = baseY + s * pitchY;

    // 1) Dark-gilded recessed waist band creating sharp stepped tier shadows
    const waist = addCleanStaticMesh(
      staticGroup,
      new THREE.BoxGeometry(stepW * 0.89, 0.20, stepW * 0.89),
      mats.buddhaPedestalGrooveMat,
      true,
      true,
    );
    waist.position.y = sy + 0.10;

    // 2) Beveled repoussé copper main Bhumi riser (with rivets & lotus friezes)
    const riser = addCleanStaticMesh(
      staticGroup,
      createBeveledSquareTierGeo(stepW, 0.44, 0.045, 0.045, 2.0),
      mats.repousseSpireGoldMat,
      true,
      true,
    );
    riser.position.y = sy + 0.18;

    // 3) Overhanging crisp cornice eave lip crowning each Bhumi step
    const eave = addCleanStaticMesh(
      staticGroup,
      createBeveledSquareTierGeo(stepW * 1.055, 0.17, 0.04, 0.035, 2.0),
      mats.harmikaGoldMat,
      true,
      true,
    );
    eave.position.y = sy + 0.60;

    // 4) Corner vertical bronze seam ribs & upturned lotus bracket tabs catching night/sun rim light
    const cornerOff = stepW * 0.505;
    const ribGeo = new THREE.BoxGeometry(0.085, 0.52, 0.085);
    const finGeo = new THREE.ConeGeometry(0.075, 0.22, 4);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const rib = addCleanStaticMesh(staticGroup, ribGeo, mats.buddhaGoldMat, false, true);
        rib.position.set(sx * cornerOff, sy + 0.42, sz * cornerOff);

        const fin = addCleanStaticMesh(staticGroup, finGeo, mats.buddhaGoldMat, false, true);
        fin.position.set(sx * (stepW * 0.535), sy + 0.78, sz * (stepW * 0.535));
        fin.rotation.set(sz * 0.22, Math.PI * 0.25, -sx * 0.22);
      }
    }
  }
}

/**
 * 4. ORNATE CHHATRA PARASOL CANOPY, CABLE ANCHOR RING, PLEATED VALANCE, KINKINI BELLS & GAJUR FINIAL
 *    (Preserves top pinnacle height >= 38.4m for boudhaSwayambhu.test.ts)
 */
export function buildBoudhanathChhatraAndGajur(
  staticGroup: THREE.Group,
  mats: StupaPbrMaterials,
): void {
  // 1) Square-to-Circular Lotus Crown above Bhumi 13 (y = 32.68 .. 33.10)
  const spireCap = addCleanStaticMesh(
    staticGroup,
    createBeveledSquareTierGeo(1.62, 0.20, 0.05, 0.04),
    mats.harmikaGoldMat,
  );
  spireCap.position.y = 32.66;

  // 2) Heavy Forged Gilded Prayer-Flag Cable Anchor Ring + 16 Radial Clevis Lugs (y = 32.82, r = 1.05m)
  const anchorRing = addCleanStaticMesh(
    staticGroup,
    new THREE.TorusGeometry(1.02, 0.075, 10, 48),
    mats.agedBronzeMat,
    true,
    true,
  );
  anchorRing.rotation.x = Math.PI * 0.5;
  anchorRing.position.y = 32.82;

  const anchorGoldTrim = addCleanStaticMesh(
    staticGroup,
    new THREE.TorusGeometry(1.06, 0.032, 8, 48),
    mats.buddhaGoldMat,
    false,
    true,
  );
  anchorGoldTrim.rotation.x = Math.PI * 0.5;
  anchorGoldTrim.position.y = 32.84;

  const lugGeo = new THREE.TorusGeometry(0.075, 0.022, 6, 12);
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) / 16) * Math.PI * 2;
    const lug = addCleanStaticMesh(staticGroup, lugGeo, mats.buddhaGoldMat, false, false);
    lug.position.set(Math.cos(a) * 1.08, 32.80, Math.sin(a) * 1.08);
    lug.rotation.y = -a;
  }

  // 3) High-Res Turned Lotus Yasti Column Neck + 4 Curved Parasol Support Brackets (y = 32.78 .. 34.02)
  const neckPts: THREE.Vector2[] = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.96, 0.0),
    new THREE.Vector2(0.98, 0.14),
    new THREE.Vector2(0.76, 0.28),
    new THREE.Vector2(0.68, 0.45),
    new THREE.Vector2(0.74, 0.72),
    new THREE.Vector2(0.64, 1.02),
    new THREE.Vector2(0.84, 1.24),
    new THREE.Vector2(0.002, 1.24),
  ];
  const neckGeo = weldLatheSeamNormals(new THREE.LatheGeometry(neckPts, 48), 48);
  const neckMesh = addCleanStaticMesh(staticGroup, neckGeo, mats.repousseSpireGoldMat, true, true);
  neckMesh.position.y = 32.78;

  // 4 Carved radial support struts bracing Chhatra umbrella soffit
  for (let b = 0; b < 4; b++) {
    const yaw = (b / 4) * Math.PI * 2 + Math.PI * 0.25;
    const strutCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.66, 33.15, 0),
      new THREE.Vector3(1.18, 33.48, 0),
      new THREE.Vector3(1.92, 33.86, 0),
    ]);
    const strutGeo = new THREE.TubeGeometry(strutCurve, 14, 0.058, 8, false);
    const strut = addCleanStaticMesh(staticGroup, strutGeo, mats.buddhaGoldMat, true, true);
    strut.rotation.y = yaw;
  }

  // 4) Ornate Sculpted Chhatra Parasol Canopy & Repoussé Drum (y = 33.85 .. 36.15)
  const canopyPts: THREE.Vector2[] = [
    new THREE.Vector2(0.68, 0.0),
    new THREE.Vector2(2.12, 0.02),
    new THREE.Vector2(2.34, 0.10), // Flared parasol eave lip
    new THREE.Vector2(2.26, 0.24),
    new THREE.Vector2(2.08, 0.30),
    new THREE.Vector2(2.08, 0.92), // Repoussé drum band
    new THREE.Vector2(2.18, 1.00), // Upper lotus molding
    new THREE.Vector2(1.96, 1.10),
    new THREE.Vector2(1.48, 1.38), // Bell-curved dome profile
    new THREE.Vector2(0.95, 1.72),
    new THREE.Vector2(0.56, 2.12),
    new THREE.Vector2(0.46, 2.24),
    new THREE.Vector2(0.002, 2.24),
  ];
  const canopyGeo = weldLatheSeamNormals(new THREE.LatheGeometry(canopyPts, 64), 64);
  const canopyMesh = addCleanStaticMesh(staticGroup, canopyGeo, mats.repousseSpireGoldMat, true, true);
  canopyMesh.position.y = 33.88;

  // 16 Radial Repoussé Rib Ridges hugging the Chhatra canopy bell dome
  const ribCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.10, 34.86, 0),
    new THREE.Vector3(1.62, 35.16, 0),
    new THREE.Vector3(1.02, 35.56, 0),
    new THREE.Vector3(0.56, 36.02, 0),
  ]);
  const canopyRibGeo = new THREE.TubeGeometry(ribCurve, 16, 0.036, 7, false);
  for (let r = 0; r < 16; r++) {
    const rib = addCleanStaticMesh(staticGroup, canopyRibGeo, mats.buddhaGoldMat, false, true);
    rib.rotation.y = (r / 16) * Math.PI * 2;
  }

  // Turquoise & coral jeweled cornice collar circling Chhatra canopy drum
  const jewelGeo = new THREE.SphereGeometry(0.068, 8, 6);
  for (let j = 0; j < 24; j++) {
    const a = (j / 24) * Math.PI * 2;
    const cab = addCleanStaticMesh(
      staticGroup,
      jewelGeo,
      j % 2 === 0 ? mats.turquoiseCabochonMat : mats.coralCabochonMat,
      false,
      false,
    );
    cab.scale.set(1, 1, 0.5);
    cab.position.set(Math.sin(a) * 2.12, 34.42, Math.cos(a) * 2.12);
    cab.rotation.y = a;
  }

  // 5) Bold Crimson-and-Gold Upper Drum Wrap + 5-Color Pleated Silk Brocade Skirt + 24 Hanging Kinkini Bells
  const crimsonWrapGeo = createPleatedCircularValanceGeo(2.14, 2.20, 0.56, 72, 24, 0.032, 0.025);
  const crimsonWrap = addCleanStaticMesh(
    staticGroup,
    crimsonWrapGeo,
    mats.harmikaCrimsonValanceMat,
    true,
    true,
  );
  crimsonWrap.position.y = 34.48;

  const canopyValanceGeo = createPleatedCircularValanceGeo(2.18, 2.30, 0.84, 96, 32, 0.055, 0.062);
  const canopyValance = addCleanStaticMesh(
    staticGroup,
    canopyValanceGeo,
    mats.valanceBrocadeMat,
    true,
    true,
  );
  canopyValance.position.y = 33.76;

  const bellGeo = createKinkiniBellGeo(1.15);
  const clapperGeo = new THREE.SphereGeometry(0.028, 7, 6);
  for (let b = 0; b < 24; b++) {
    const a = (b / 24) * Math.PI * 2;
    const bx = Math.cos(a) * 2.22;
    const bz = Math.sin(a) * 2.22;
    const bell = addCleanStaticMesh(staticGroup, bellGeo, mats.agedBronzeMat, false, true);
    bell.position.set(bx, 33.14, bz);
    const clapper = addCleanStaticMesh(staticGroup, clapperGeo, mats.buddhaGoldMat, false, false);
    clapper.position.set(bx, 33.13, bz);
  }

  // 6) Sacred Multi-Tier Kalash + Ringed Spire + Iconic Open 4-Ribbed Brass Gajur Canopy + Sun/Moon Finial (y = 36.10 .. 38.52)
  const gajurPts: THREE.Vector2[] = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.56, 0.0),
    new THREE.Vector2(0.62, 0.08),
    new THREE.Vector2(0.42, 0.22),
    new THREE.Vector2(0.58, 0.42),
    new THREE.Vector2(0.38, 0.64),
    new THREE.Vector2(0.24, 0.76),
    new THREE.Vector2(0.32, 0.84),
    new THREE.Vector2(0.21, 0.94),
  ];
  for (let k = 0; k < 5; k++) {
    const f = k / 5;
    const y0 = 0.96 + f * 0.75;
    const y1 = 0.96 + (f + 0.55 / 5) * 0.75;
    const rO = THREE.MathUtils.lerp(0.24, 0.11, f);
    gajurPts.push(new THREE.Vector2(rO, y0), new THREE.Vector2(rO * 0.74, y1));
  }
  gajurPts.push(
    new THREE.Vector2(0.18, 1.76),
    new THREE.Vector2(0.06, 1.88),
    new THREE.Vector2(0.14, 2.08),
    new THREE.Vector2(0.05, 2.28),
    new THREE.Vector2(0.002, 2.42), // Pinnacle needle at y = 38.52m
  );
  const gajurGeo = weldLatheSeamNormals(new THREE.LatheGeometry(gajurPts, 40), 40);
  const gajurMesh = addCleanStaticMesh(staticGroup, gajurGeo, mats.buddhaGoldMat, true, true);
  gajurMesh.position.y = 36.10;

  // Open 4-ribbed gilded filigree cone frame crowning the Chhatra umbrella bell (signature silhouette in real Boudhanath)
  const canopyFrameCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.68, 36.12, 0),
    new THREE.Vector3(0.54, 36.74, 0),
    new THREE.Vector3(0.32, 37.48, 0),
    new THREE.Vector3(0.08, 38.24, 0),
  ]);
  const canopyFrameGeo = new THREE.TubeGeometry(canopyFrameCurve, 18, 0.042, 7, false);
  for (let f = 0; f < 4; f++) {
    const strut = addCleanStaticMesh(staticGroup, canopyFrameGeo, mats.buddhaGoldMat, true, true);
    strut.rotation.y = (f / 4) * Math.PI * 2 + Math.PI * 0.25;
  }
  for (const [ry, rad] of [
    [36.74, 0.54],
    [37.48, 0.32],
    [38.12, 0.11],
  ]) {
    const hoop = addCleanStaticMesh(
      staticGroup,
      new THREE.TorusGeometry(rad, 0.032, 7, 24),
      mats.harmikaGoldMat,
      false,
      true,
    );
    hoop.rotation.x = Math.PI * 0.5;
    hoop.position.y = ry;
  }

  // Crescent Moon & Solar Disc Emblem flanking top Gajur
  const crescent = addCleanStaticMesh(
    staticGroup,
    new THREE.TorusGeometry(0.20, 0.032, 8, 18, Math.PI * 1.15),
    mats.buddhaGoldMat,
    false,
    true,
  );
  crescent.position.y = 37.98;
  crescent.rotation.z = -Math.PI * 0.075;

  const sunDisc = addCleanStaticMesh(
    staticGroup,
    new THREE.SphereGeometry(0.14, 14, 12),
    mats.buddhaGoldMat,
    false,
    true,
  );
  sunDisc.scale.set(1.0, 1.0, 0.45);
  sunDisc.position.y = 38.12;
}

/**
 * 5. ORNATE HERITAGE PERIMETER PRAYER-FLAG MASTS (16 Poles at r = 30.8m)
 */
export function buildBoudhanathPerimeterMast(
  staticGroup: THREE.Group,
  mats: StupaPbrMaterials,
  mx: number,
  mz: number,
  plazaY: number,
  topY: number,
): void {
  const mastGroup = new THREE.Group();
  mastGroup.position.set(mx, plazaY, mz);
  const height = topY - plazaY;

  // Carved octagonal stone pedestal plinth
  const plinthPts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.27, 0.14),
    new THREE.Vector2(0.22, 0.24),
    new THREE.Vector2(0.18, 0.36),
    new THREE.Vector2(0.14, 0.42),
    new THREE.Vector2(0.002, 0.42),
  ];
  addCleanStaticMesh(
    mastGroup,
    new THREE.LatheGeometry(plinthPts, 8),
    mats.graniteCurbMat,
    true,
    true,
    true,
  );

  // Tapered vermilion timber pole
  const pole = addCleanStaticMesh(
    mastGroup,
    new THREE.CylinderGeometry(0.078, 0.118, height, 14),
    mats.tibetanVermilionWoodMat,
    true,
    true,
    true,
  );
  pole.position.y = height * 0.5;

  // Brass ferrule reinforcement bands & Khata ceremonial cloth collar
  for (const frac of [0.12, 0.48, 0.88, 0.96]) {
    const rAt = THREE.MathUtils.lerp(0.118, 0.078, frac) + 0.01;
    const ferrule = addCleanStaticMesh(
      mastGroup,
      new THREE.TorusGeometry(rAt, 0.015, 8, 16),
      mats.buddhaGoldMat,
      false,
      false,
      true,
    );
    ferrule.rotation.x = Math.PI * 0.5;
    ferrule.position.y = height * frac;
  }

  // Tied ceremonial white Khata silk scarf collar near pulley ring
  const khataCollar = addCleanStaticMesh(
    mastGroup,
    new THREE.TorusGeometry(0.105, 0.024, 6, 14),
    mats.snowLionMarbleMat,
    false,
    false,
    true,
  );
  khataCollar.rotation.set(Math.PI * 0.46, 0.2, 0.12);
  khataCollar.position.y = height * 0.91;

  // Vertical 5-Color Lungta Silk Streamer Banner fluttering down along the perimeter pole
  const bannerGeo = new THREE.PlaneGeometry(0.22, Math.min(2.4, height * 0.45), 3, 14);
  const bPos = bannerGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const x = bPos.getX(i);
    const y = bPos.getY(i);
    const vNorm = 0.5 - y / Math.min(2.4, height * 0.45);
    bPos.setZ(i, Math.sin(vNorm * Math.PI * 3.0) * 0.065 * vNorm + (x / 0.22) * 0.02);
  }
  bannerGeo.computeVertexNormals();
  const streamer = addCleanStaticMesh(mastGroup, bannerGeo, mats.valanceBrocadeMat, false, false, true);
  const radialAng = Math.atan2(mx, mz);
  streamer.rotation.y = radialAng + Math.PI * 0.35;
  streamer.position.set(
    Math.sin(radialAng + Math.PI * 0.35) * 0.13,
    height * 0.64,
    Math.cos(radialAng + Math.PI * 0.35) * 0.13,
  );

  // Turned Kalash-Gajur golden finial crowning mast
  const mastGajurPts = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.165, 0.08),
    new THREE.Vector2(0.095, 0.16),
    new THREE.Vector2(0.125, 0.24),
    new THREE.Vector2(0.055, 0.34),
    new THREE.Vector2(0.002, 0.44),
  ];
  const finial = addCleanStaticMesh(
    mastGroup,
    weldLatheSeamNormals(new THREE.LatheGeometry(mastGajurPts, 18), 18),
    mats.buddhaGoldMat,
    true,
    true,
    true,
  );
  finial.position.y = height;

  staticGroup.add(mastGroup);
}

/**
 * 6. MANDALA TIER CARVED PLINTH SKIRTS, UPPER CORNICES & SCULPTED 108 DHYANI BUDDHA NICHE GEOMETRIES
 */
export function addMandalaTierMoldings(
  group: THREE.Group,
  shape: THREE.Shape,
  yBottom: number,
  yTop: number,
  mats: StupaPbrMaterials,
): void {
  // Subtle chamfered granite water-table foot skirt at bottom of Mandala plinth
  const baseSkirtGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.14,
    bevelSegments: 1,
  });
  baseSkirtGeo.rotateX(-Math.PI * 0.5);
  baseSkirtGeo.computeVertexNormals();
  const baseSkirt = addCleanStaticMesh(group, baseSkirtGeo, mats.graniteCurbMat, false, true, true);
  baseSkirt.position.y = yBottom + 0.02;

  // Molded whitewashed cornice band under terrace lip
  const corniceGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.11,
    bevelSegments: 1,
  });
  corniceGeo.rotateX(-Math.PI * 0.5);
  corniceGeo.computeVertexNormals();
  const cornice = addCleanStaticMesh(group, corniceGeo, mats.whiteStuccoMat, false, true, true);
  cornice.position.y = yTop - 0.14;
}

export function createNicheDhyaniGeometries(): {
  frameGeo: THREE.BufferGeometry;
  recessGeo: THREE.BufferGeometry;
  archGeo: THREE.BufferGeometry;
  lotusPadGeo: THREE.BufferGeometry;
  bodyGeo: THREE.BufferGeometry;
  headGeo: THREE.BufferGeometry;
} {
  // Stepped sandstone frame
  const frameGeo = new THREE.BoxGeometry(0.76, 0.96, 0.16);
  // Recessed cinnabar shrine backing
  const recessGeo = new THREE.BoxGeometry(0.54, 0.72, 0.06);
  // Pointed Chaitya Torana arch crowning each niche
  const archGeo = createToranaCrownArchGeo(0.78, 0.34, 0.11);

  // Carved double-lotus pedestal cushion
  const lotusPadGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.002, 0.0),
        new THREE.Vector2(0.24, 0.0),
        new THREE.Vector2(0.26, 0.045),
        new THREE.Vector2(0.18, 0.085),
        new THREE.Vector2(0.24, 0.125),
        new THREE.Vector2(0.21, 0.145),
        new THREE.Vector2(0.002, 0.145),
      ],
      12,
    ),
    12,
  );

  // Sculpted seated Padmasana Buddha profile (crossed knees -> waist -> broad robe shoulders -> neck)
  const bodyGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.002, 0.0),
        new THREE.Vector2(0.23, 0.0),
        new THREE.Vector2(0.25, 0.06),
        new THREE.Vector2(0.17, 0.14),
        new THREE.Vector2(0.12, 0.22),
        new THREE.Vector2(0.16, 0.34),
        new THREE.Vector2(0.14, 0.43),
        new THREE.Vector2(0.06, 0.47),
        new THREE.Vector2(0.002, 0.47),
      ],
      12,
    ),
    12,
  );
  bodyGeo.scale(1.08, 1.0, 0.72);

  // Buddha head with traditional Ushnisha crown knot
  const headGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.002, 0.0),
        new THREE.Vector2(0.065, 0.02),
        new THREE.Vector2(0.095, 0.08),
        new THREE.Vector2(0.092, 0.15),
        new THREE.Vector2(0.055, 0.19),
        new THREE.Vector2(0.042, 0.22),
        new THREE.Vector2(0.024, 0.245),
        new THREE.Vector2(0.002, 0.255),
      ],
      10,
    ),
    10,
  );

  return { frameGeo, recessGeo, archGeo, lotusPadGeo, bodyGeo, headGeo };
}

