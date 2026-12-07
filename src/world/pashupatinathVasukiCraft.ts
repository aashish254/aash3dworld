import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { weldLatheSeamNormals } from './janakiMandirCraft';
import {
  createCobraEyeCorneaGeometry,
  createCobraMouthPalateGeometry,
  createCurvedCobraFangGeometry,
  createForkedCobraTongueGeometry,
  createRealisticCobraDiademGeometry,
  createRealisticCobraHeadGeometry,
  createRealisticCobraHoodGeometry,
  createRealisticCobraHoodRimGeometry,
  createRealisticCobraJawGeometry,
  createRealisticSerpentBodyGeometry,
} from './pashupatinathGarbhagrihaRealism';
import { getGarbhagrihaMaterials } from './pashupatinathGarbhagrihaCraft';
import {
  buildCarvedAnkhiJhyaWindow,
  buildCarvedTundalStrut,
  buildCornerGarudaFinial,
  buildGwakhapDiyoNiche,
  buildSculptedDvarapala,
  createConcavePagodaRoofGeometry,
  createConcavePagodaSoffitAndFasciaGeometry,
  createSlopedPagodaRaftersGeometry,
  sampleConcavePagodaRoofY,
} from './pashupatinathTempleCraft';
import {
  buildAshtamangalaRosetteMedallion,
  buildCarvedBrickDadoPanel,
  buildDetailedStairwayPujaThali,
  buildSculptedPadmaDiyoLamp,
} from './pashupatinathTempleDetails';
import { PashupatinathPbrMaterials } from './pashupatinathTextures';
import {
  buildDetailedGoldenGajur,
  buildOrnateCarvedTorana,
  createSculptedLotusPetalGeo,
} from './pashupatinathWestGate';

export interface VasukiNathPagodaBuild {
  group: THREE.Group;
  beaconLights: THREE.PointLight[];
  update: (elapsed: number, windSpeed: number) => void;
}

/**
 * Generates a curved Pataka banner ribbon draping cleanly over both concave West
 * slopes of the Vasuki Nath Pagoda from Harmika ridge down to the lower eave.
 */
function createVasukiPatakaGeometry(width: number): THREE.BufferGeometry {
  const segs = 22;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    let x: number;
    let y: number;
    if (t < 0.42) {
      const u = t / 0.42;
      x = -THREE.MathUtils.lerp(0.94, 3.84, u);
      y = 7.06 + 1.38 * (1 - Math.pow(u, 0.72)) + 0.055;
    } else {
      const u = (t - 0.42) / 0.58;
      x = -THREE.MathUtils.lerp(2.02, 5.44, u);
      y = 4.02 + 1.54 * (1 - Math.pow(u, 0.72)) + 0.055;
    }
    const zHalf = width * 0.5 * (1 + t * 0.16);
    positions.push(x, y, -zHalf, x, y, zHalf);
    uvs.push(0, t, 1, t);
  }
  for (let i = 0; i < segs; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an ornate Newari carved Sal-Wood Thamba veranda column with stepped
 * basalt Ilaka shoe, 20-segment Lathe shaft, bronze collars, and winged Metha bracket capital.
 */
function buildVasukiVerandaColumn(
  columnHeight: number,
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const col = new THREE.Group();
  col.name = 'VasukiVerandaColumn';

  const basalt = mats.blackBasaltMat;
  const stone = mats.gateCapitalStoneMat;
  const wood = mats.carvedSalWoodMat;
  const bronze = mats.agedBronzeMat;
  const gold = mats.castGoldSculptureMat;

  // 1. Stepped Carved Stone Shoe (Ilaka)
  const shoeFoot = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 0.36), basalt);
  shoeFoot.position.y = 0.055;
  shoeFoot.castShadow = true;
  shoeFoot.receiveShadow = true;

  const shoeCap = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.06, 0.30), stone);
  shoeCap.position.y = 0.135;

  const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.015, 8, 20), bronze);
  baseRing.rotation.x = Math.PI * 0.5;
  baseRing.position.y = 0.175;
  col.add(shoeFoot, shoeCap, baseRing);

  // 2. 20-Segment Turned Carved Sal-Wood Shaft (y = 0.165 .. columnHeight - 0.36)
  const shaftTop = columnHeight - 0.36;
  const shaftSpan = Math.max(1.5, shaftTop - 0.165);
  const shaftPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.125, 0.0),
    new THREE.Vector2(0.118, 0.04 * shaftSpan),
    new THREE.Vector2(0.098, 0.08 * shaftSpan),
    new THREE.Vector2(0.102, 0.36 * shaftSpan),
    new THREE.Vector2(0.122, 0.40 * shaftSpan),
    new THREE.Vector2(0.122, 0.52 * shaftSpan),
    new THREE.Vector2(0.094, 0.56 * shaftSpan),
    new THREE.Vector2(0.090, 0.88 * shaftSpan),
    new THREE.Vector2(0.118, 0.94 * shaftSpan),
    new THREE.Vector2(0.106, shaftSpan),
    new THREE.Vector2(0.0, shaftSpan),
  ];
  const shaftGeo = weldLatheSeamNormals(new THREE.LatheGeometry(shaftPts, 20), 20);
  const shaft = new THREE.Mesh(shaftGeo, wood);
  shaft.position.y = 0.165;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  col.add(shaft);

  // Carved square mid-block relief & twin cast-bronze lotus bands
  const midBlock = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.24), wood);
  midBlock.position.y = 0.165 + 0.46 * shaftSpan;
  midBlock.castShadow = true;
  const midRosette = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.012, 8, 20), gold);
  midRosette.rotation.x = Math.PI * 0.5;
  midRosette.position.y = 0.165 + 0.56 * shaftSpan;
  const neckRing = new THREE.Mesh(new THREE.TorusGeometry(0.114, 0.014, 8, 20), bronze);
  neckRing.rotation.x = Math.PI * 0.5;
  neckRing.position.y = shaftTop - 0.08;
  col.add(midBlock, midRosette, neckRing);

  // 3. Newari Carved Winged Metha Bracket Capital
  const capNeck = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, 0.28), wood);
  capNeck.position.y = shaftTop + 0.045;

  const wingShape = new THREE.Shape();
  wingShape.moveTo(-0.15, 0);
  wingShape.lineTo(0.15, 0);
  wingShape.lineTo(0.42, 0.15);
  wingShape.bezierCurveTo(0.46, 0.22, 0.36, 0.25, 0.28, 0.25);
  wingShape.lineTo(-0.28, 0.25);
  wingShape.bezierCurveTo(-0.36, 0.25, -0.46, 0.22, -0.42, 0.15);
  wingShape.closePath();
  const methaGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 8,
  });
  methaGeo.translate(0, 0, -0.12);
  methaGeo.computeVertexNormals();

  const methaPrimary = new THREE.Mesh(methaGeo, wood);
  methaPrimary.position.y = shaftTop + 0.09;
  methaPrimary.castShadow = true;

  const methaCross = new THREE.Mesh(methaGeo, wood);
  methaCross.rotation.y = Math.PI * 0.5;
  methaCross.scale.set(0.84, 0.92, 0.84);
  methaCross.position.y = shaftTop + 0.11;

  const capPlate = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.055, 0.36), wood);
  capPlate.position.y = columnHeight - 0.028;

  col.add(capNeck, methaPrimary, methaCross, capPlate);
  return col;
}

/**
 * Builds a museum-grade 5-Headed Sculpted Vasuki Nagraj Canopy (Pancha-Shira Vasuki)
 * crowning the West Entrance Portal Torana: scaled coiled serpent knot, sculpted
 * keeled necks, 5 anatomically ribbed Cobra Hoods, filigree hood rims, golden
 * belly scutes, brow-ridged skulls, vertical-slit eyes, curved ivory fangs, forked
 * tongues, lotus-petal Makuta crowns, and a ruby Nagamani crest jewel.
 */
function buildVasukiFiveHeadedNagaSculpture(mats: PashupatinathPbrMaterials): THREE.Group {
  const gm = getGarbhagrihaMaterials(mats);
  const gold = mats.castGoldSculptureMat;
  const bronze = mats.agedBronzeMat;

  const nagaGroup = new THREE.Group();
  nagaGroup.name = 'VasukiFiveHeadedNagaSculpture';

  const bodyScaleMat = gm.nagaScaleSilverMat;
  const bellyMat = gm.nagaBellyGoldMat;

  // 1. Sculpted Twin-Tail Coiled Serpent Knot Resting Across the Portal Lintel Crown
  for (const sx of [-1, 1] as const) {
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.82, 0.015, -0.04),
      new THREE.Vector3(sx * 0.54, 0.038, 0.055),
      new THREE.Vector3(sx * 0.28, 0.075, -0.025),
      new THREE.Vector3(sx * 0.12, 0.115, 0.045),
      new THREE.Vector3(0, 0.165, 0.02),
    ]);
    const tailGeo = createRealisticSerpentBodyGeometry(tailCurve, 40, 14, (t) =>
      THREE.MathUtils.lerp(0.011, 0.052, Math.pow(t, 0.72)),
    );
    const tailMesh = new THREE.Mesh(tailGeo, bodyScaleMat);
    tailMesh.castShadow = true;
    nagaGroup.add(tailMesh);
  }

  // Ornate Central Lotus-Medallion Collar Hub Concealing the 5-Neck Bifurcation
  const collarHub = new THREE.Mesh(new THREE.SphereGeometry(0.072, 18, 14), bodyScaleMat);
  collarHub.position.set(0, 0.168, 0.025);
  const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.013, 8, 22), bronze);
  collarRing.position.set(0, 0.168, 0.035);
  const centerGem = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), gold);
  centerGem.scale.set(1, 1, 0.55);
  centerGem.position.set(0, 0.168, 0.095);
  nagaGroup.add(collarHub, collarRing, centerGem);

  // Shared anatomical cobra parts (built once per call / cached per Vasuki shrine)
  const hoodGeo = createRealisticCobraHoodGeometry(false);
  const bellyShieldGeo = createRealisticCobraHoodGeometry(true);
  const hoodRimGeo = createRealisticCobraHoodRimGeometry();
  const headGeo = createRealisticCobraHeadGeometry();
  const palateGeo = createCobraMouthPalateGeometry();
  const jawGeo = createRealisticCobraJawGeometry();
  const eyeGeo = createCobraEyeCorneaGeometry();
  const fangGeo = createCurvedCobraFangGeometry();
  const tongueGeo = createForkedCobraTongueGeometry();
  const crownGeo = createRealisticCobraDiademGeometry();

  const hubOrigin = new THREE.Vector3(0, 0.168, 0.025);

  // 2. Five Fanning Keeled Serpentine Necks & Flared Ribbed Cobra Hoods (-2 .. +2)
  for (let h = -2; h <= 2; h++) {
    const absH = Math.abs(h);
    const fanAngle = h * 0.34;
    const scaleH = 0.86 - absH * 0.09;
    const hoodX = Math.sin(fanAngle) * 0.56;
    const hoodY = 0.25 + Math.cos(fanAngle) * 0.14 - absH * 0.035;
    const hoodZ = 0.035 + (2 - absH) * 0.028;

    const neckEnd = new THREE.Vector3(hoodX, hoodY + 0.06, hoodZ);
    const neckMid = new THREE.Vector3(
      hoodX * 0.54,
      (hubOrigin.y + neckEnd.y) * 0.5 - 0.015,
      (hubOrigin.z + neckEnd.z) * 0.5 + 0.03,
    );
    const neckGeo = createRealisticSerpentBodyGeometry(
      new THREE.CatmullRomCurve3([hubOrigin, neckMid, neckEnd]),
      20,
      12,
      (t) => THREE.MathUtils.lerp(0.038, 0.028 * scaleH, t),
    );
    const neckMesh = new THREE.Mesh(neckGeo, bodyScaleMat);
    neckMesh.castShadow = true;
    nagaGroup.add(neckMesh);

    const hoodGrp = new THREE.Group();
    hoodGrp.position.set(hoodX, hoodY, hoodZ);
    hoodGrp.rotation.order = 'YXZ';
    hoodGrp.rotation.y = fanAngle * 0.42;
    hoodGrp.rotation.x = 0.18;
    hoodGrp.rotation.z = -fanAngle * 0.14;
    hoodGrp.scale.setScalar(scaleH);

    const dorsalHood = new THREE.Mesh(hoodGeo, bodyScaleMat);
    dorsalHood.castShadow = true;
    const bellyShield = new THREE.Mesh(bellyShieldGeo, bellyMat);
    const hoodRim = new THREE.Mesh(hoodRimGeo, bronze);
    hoodGrp.add(dorsalHood, bellyShield, hoodRim);

    // Anatomical Cobra Skull + Brow Ridges + Slit Eyes + Ivory Fangs + Forked Tongue + Makuta Crown
    const skullGrp = new THREE.Group();
    skullGrp.position.set(0, 0.47, 0.112);
    skullGrp.rotation.x = 0.30;

    const head = new THREE.Mesh(headGeo, bodyScaleMat);
    const palate = new THREE.Mesh(palateGeo, gm.nagaPalateMat);
    palate.position.set(0, -0.020, 0.036);
    const lowerJaw = new THREE.Mesh(jawGeo, bellyMat);
    lowerJaw.position.set(0, -0.044, 0.008);
    lowerJaw.rotation.x = 0.15;
    const crown = new THREE.Mesh(crownGeo, gold);
    crown.position.set(0, 0.046, -0.016);
    crown.rotation.x = -0.16;
    const tongue = new THREE.Mesh(tongueGeo, gm.crimsonSilkMat);
    tongue.position.set(0, -0.024, 0.106);
    tongue.rotation.x = 0.12;

    const eyeMat = h === 0 ? gm.nagaEyeRubyMat : gm.nagaEyeAmberMat;
    for (const sx of [-1, 1]) {
      const eyeRim = new THREE.Mesh(new THREE.TorusGeometry(0.0155, 0.0032, 6, 14), bronze);
      eyeRim.position.set(sx * 0.050, 0.005, 0.049);
      eyeRim.rotation.y = sx * 0.62;
      eyeRim.rotation.x = -0.10;

      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(sx * 0.052, 0.005, 0.051);
      eye.rotation.y = sx * 0.62;
      eye.rotation.x = -0.08;

      const fang = new THREE.Mesh(fangGeo, gm.jasmineWhiteMat);
      fang.position.set(sx * 0.022, -0.022, 0.104);
      fang.rotation.x = -0.14;
      skullGrp.add(eyeRim, eye, fang);
    }

    if (h === 0) {
      const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.006, 8, 18), gold);
      bezel.position.set(0, 0.072, 0.030);
      bezel.rotation.x = -0.14;
      const nagamani = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 1), gm.rubyGemMat);
      nagamani.scale.set(0.95, 1.15, 0.72);
      nagamani.position.set(0, 0.072, 0.033);
      skullGrp.add(bezel, nagamani);
    } else {
      const sideGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.012, 1), gm.emeraldGemMat);
      sideGem.scale.set(0.9, 1.15, 0.7);
      sideGem.position.set(0, 0.066, 0.024);
      skullGrp.add(sideGem);
    }

    skullGrp.add(head, palate, lowerJaw, crown, tongue);
    hoodGrp.add(skullGrp);
    nagaGroup.add(hoodGrp);
  }

  return nagaGroup;
}

/**
 * Builds the 3D Recessed Repoussé Silver Portal & Double-Leaf Embossed Sanctum
 * Doors with Ashtamangala lotus medallions, ring knockers, gilded pearl lintel,
 * bronze Torana tympanum, and 5-Headed Sculpted Vasuki Nagraj crown.
 * Local face orientation: faces +Z (when rotated around Y by -PI/2, faces -X West).
 */
function buildVasukiWestPortal(mats: PashupatinathPbrMaterials): THREE.Group {
  const portal = new THREE.Group();
  portal.name = 'VasukiWestPortal';

  const wood = mats.carvedSalWoodMat;
  const silver = mats.castSilverSculptureMat;
  const repousse = mats.repousseSilverMat;
  const gold = mats.castGoldSculptureMat;
  const bronze = mats.agedBronzeMat;
  const basalt = mats.blackBasaltMat;

  const doorOpenW = 1.66;
  const jambH = 2.16;
  const floorY = 0.38;

  // 1. Stepped Carved Stone & Gilded Brass Doorway Threshold Sill
  const sillBase = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.10, 0.34), basalt);
  sillBase.position.set(0, floorY + 0.05, 0.08);
  sillBase.receiveShadow = true;
  const sillTrim = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.032, 0.14), gold);
  sillTrim.position.set(0, floorY + 0.116, 0.19);
  portal.add(sillBase, sillTrim);

  // Dark warm Sanctum interior threshold recess behind the slightly ajar doors
  const innerBacking = new THREE.Mesh(
    new THREE.PlaneGeometry(doorOpenW - 0.04, jambH - 0.10),
    new THREE.MeshBasicMaterial({ color: 0x261005 }),
  );
  innerBacking.position.set(0, floorY + 0.10 + (jambH - 0.10) * 0.5, 0.01);
  portal.add(innerBacking);

  // 2. Outer Carved Sal-Wood Jambs + Embossed Repoussé Silver Door Jambs
  for (const sx of [-1, 1] as const) {
    const outerWoodPost = new THREE.Mesh(new THREE.BoxGeometry(0.18, jambH + 0.10, 0.22), wood);
    outerWoodPost.position.set(sx * 1.07, floorY + (jambH + 0.10) * 0.5, 0.08);
    outerWoodPost.castShadow = true;

    const silverJamb = new THREE.Mesh(new THREE.BoxGeometry(0.22, jambH, 0.24), silver);
    silverJamb.position.set(sx * 0.90, floorY + jambH * 0.5, 0.11);
    silverJamb.castShadow = true;

    const jambFoot = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.16, 0.09), bronze);
    jambFoot.position.set(sx * 0.90, floorY + 0.092, 0.23);

    const jambCap = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.15, 0.10), gold);
    jambCap.position.set(sx * 0.90, floorY + jambH - 0.090, 0.23);

    const innerColonnette = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.038, jambH - 0.34, 10),
      gold,
    );
    innerColonnette.position.set(sx * 0.78, floorY + jambH * 0.5, 0.22);

    portal.add(outerWoodPost, silverJamb, jambFoot, jambCap, innerColonnette);

    // Sculpted Embossed Double-Leaf Repoussé Silver Doors
    const leafW = 0.75;
    const leafH = 2.00;
    const leafD = 0.055;
    const stileW = 0.082;
    const railH = 0.09;
    const innerW = leafW - stileW * 2;
    const innerH = leafH - railH * 2;

    const leafPivot = new THREE.Group();
    leafPivot.position.set(sx * 0.76, floorY + 0.11 + leafH * 0.5, 0.11);
    // Subtle authentic ajar reveal (~4 deg outward) catching crisp rim highlights
    leafPivot.rotation.y = sx * -0.07;

    const leafGrp = new THREE.Group();
    leafGrp.position.x = -sx * (leafW * 0.5);

    for (const lx of [-1, 1]) {
      const stile = new THREE.Mesh(new THREE.BoxGeometry(stileW, leafH, leafD), silver);
      stile.position.x = lx * (leafW * 0.5 - stileW * 0.5);
      leafGrp.add(stile);
    }
    for (const ly of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(innerW - 0.004, railH, leafD), silver);
      rail.position.y = ly * (leafH * 0.5 - railH * 0.5);
      leafGrp.add(rail);
    }

    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(innerW - 0.008, innerH - 0.008, 0.034),
      repousse,
    );
    plate.position.z = 0.004;
    leafGrp.add(plate);

    const midMullion = new THREE.Mesh(
      new THREE.BoxGeometry(0.048, innerH - 0.01, 0.024),
      silver,
    );
    midMullion.position.z = 0.036;
    leafGrp.add(midMullion);

    for (const ry of [-innerH / 6, innerH / 6]) {
      for (const cx of [-innerW * 0.25 - 0.012, innerW * 0.25 + 0.012]) {
        const cross = new THREE.Mesh(
          new THREE.BoxGeometry(innerW * 0.5 - 0.032, 0.046, 0.022),
          silver,
        );
        cross.position.set(cx, ry, 0.034);
        leafGrp.add(cross);
      }
    }

    // 6 Sculpted Ashtamangala Gold & Silver Lotus Medallions inside door bays
    for (const bx of [-innerW * 0.25, innerW * 0.25]) {
      for (const by of [-innerH / 3, 0, innerH / 3]) {
        const medRing = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.011, 8, 16), gold);
        medRing.position.set(bx, by, 0.028);
        const medBoss = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 8), silver);
        medBoss.scale.set(1, 1, 0.48);
        medBoss.position.set(bx, by, 0.032);
        leafGrp.add(medRing, medBoss);
      }
    }

    // Brass Hinge Barrels & Lion-Ring Door Knocker
    for (const hy of [-0.70, 0, 0.70]) {
      const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.11, 8), gold);
      hinge.position.set(sx * (leafW * 0.5 + 0.005), hy, 0.016);
      leafGrp.add(hinge);
    }

    const knockerRing = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.016, 8, 18), gold);
    knockerRing.position.set(0, -0.09, 0.056);
    const knockerBoss = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), gold);
    knockerBoss.scale.set(1, 1, 0.6);
    knockerBoss.position.set(0, -0.02, 0.052);
    leafGrp.add(knockerRing, knockerBoss);

    leafPivot.add(leafGrp);
    portal.add(leafPivot);
  }

  // 3. Stepped Repoussé Silver & Gold Lintel Architrave + Pearl Beads + Lotus Drops
  const lintelY = floorY + jambH;
  const silverLintel = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.22, 0.28), silver);
  silverLintel.position.set(0, lintelY + 0.11, 0.12);
  silverLintel.castShadow = true;

  const goldFrieze = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.075, 0.05), gold);
  goldFrieze.position.set(0, lintelY + 0.11, 0.265);
  portal.add(silverLintel, goldFrieze);

  const dropGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.002, 0.0),
        new THREE.Vector2(0.018, 0.022),
        new THREE.Vector2(0.028, 0.050),
        new THREE.Vector2(0.016, 0.075),
        new THREE.Vector2(0.005, 0.095),
      ],
      10,
    ),
    10,
  );
  for (let d = -4; d <= 4; d++) {
    const drop = new THREE.Mesh(dropGeo, gold);
    drop.position.set(d * 0.20, lintelY - 0.09, 0.23);
    portal.add(drop);
  }

  // 4. Ornate Carved Repoussé Bronze & Gold Newari Torana Arch Crown
  const torana = buildOrnateCarvedTorana(mats);
  torana.scale.set(0.46, 0.46, 0.46);
  torana.position.set(0, lintelY + 0.25, 0.20);
  portal.add(torana);

  // Sculpted Bronze & Gold Nagapitha Bracket Shelf physically seating the coiled Vasuki Naga
  const nagaBracket = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.055, 0.30), bronze);
  nagaBracket.position.set(0, lintelY + 0.235, 0.37);
  const nagaBracketTrim = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.024, 0.05), gold);
  nagaBracketTrim.position.set(0, lintelY + 0.235, 0.525);
  portal.add(nagaBracket, nagaBracketTrim);

  // 5. Hero Sculpture: 5-Headed Scaled Silver & Gold Vasuki Nagraj Canopy
  const vasukiNaga = buildVasukiFiveHeadedNagaSculpture(mats);
  vasukiNaga.scale.setScalar(0.92);
  vasukiNaga.position.set(0, lintelY + 0.26, 0.45);
  portal.add(vasukiNaga);

  // Offering Puja Thali centered politely beside threshold
  const thali = buildDetailedStairwayPujaThali(mats);
  thali.scale.setScalar(0.84);
  thali.position.set(0.62, floorY + 0.004, 0.36);
  portal.add(thali);

  return portal;
}

/**
 * Builds the NE Courtyard Vasuki Nath Temple (Vasuki Nagraj Mandir) in authentic
 * double-tier Newari pagoda craftsmanship:
 * - Stepped 10.4m × 10.4m carved granite & basalt Peti plinth w/ dadoes & West stairways
 * - 12-column carved Sal-wood Thamba circumambulatory colonnade & Metha brackets
 * - Recessed 3D Repoussé silver portal, Torana arch & 5-headed Vasuki Nagraj canopy
 * - Twin sculpted Dvarapala guardians, AnkhiJhya lattice windows, Gwakhap oil-lamp niches
 * - Concave double-tier Jhingati tile & gilded-copper pagoda roofs w/ timber soffits
 * - 36 carved 45° Tundal deity struts, 80 exposed Dhalin rafters, 8 corner Garuda finials
 * - 64 animated swaying bronze Kinkini wind-bells, cascading Pataka banner & Triple Chhatra Gajur.
 */
export function buildDetailedVasukiNathPagoda(
  mats: PashupatinathPbrMaterials,
): VasukiNathPagodaBuild {
  const group = new THREE.Group();
  group.name = 'VasukiNathPagoda';
  const beaconLights: THREE.PointLight[] = [];

  const wood = mats.carvedSalWoodMat;
  const basalt = mats.blackBasaltMat;
  const stone = mats.granitePlinthMat;
  const coping = mats.sandstoneCopingMat;
  const gold = mats.castGoldSculptureMat;
  const bronze = mats.agedBronzeMat;
  const brick = mats.dachiAppaBrickMat;
  const latticeMat = mats.salLatticeMat;

  // =========================================================================
  // 1. MULTI-TIER CARVED GRANITE & BASALT JAGATI PLINTH (10.4m × 10.4m, y: 0..0.38)
  // =========================================================================
  const pFoot = new THREE.Mesh(new THREE.BoxGeometry(10.42, 0.14, 10.42), stone);
  pFoot.position.y = 0.07;
  pFoot.castShadow = true;
  pFoot.receiveShadow = true;

  const pWaist = new THREE.Mesh(new THREE.BoxGeometry(10.12, 0.12, 10.12), basalt);
  pWaist.position.y = 0.195;

  const pCornice = new THREE.Mesh(new THREE.BoxGeometry(10.46, 0.09, 10.46), coping);
  pCornice.position.y = 0.295;
  pCornice.castShadow = true;
  pCornice.receiveShadow = true;

  const pDeck = new THREE.Mesh(new THREE.BoxGeometry(10.28, 0.045, 10.28), mats.graniteFlagstoneMat);
  pDeck.position.y = 0.3575;
  pDeck.receiveShadow = true;
  group.add(pFoot, pWaist, pCornice, pDeck);

  // Corner sandstone plinth pilasters + recessed Dachi-Appa brick dadoes on all 4 sides
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cPil = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.35, 0.28), coping);
      cPil.position.set(sx * 5.14, 0.175, sz * 5.14);
      cPil.castShadow = true;
      group.add(cPil);
    }
  }
  for (let side = 0; side < 4; side++) {
    const dadoFace = new THREE.Group();
    dadoFace.rotation.y = (side * Math.PI) / 2;
    const offsets = side === 3 ? [-3.18, 3.18] : [-3.18, 0, 3.18];
    for (const du of offsets) {
      const dado = buildCarvedBrickDadoPanel(1.92, 0.11, 1, mats);
      dado.rotation.y = -Math.PI * 0.5;
      dado.position.set(du, 0.195, 5.065);
      dadoFace.add(dado);
    }
    group.add(dadoFace);
  }

  // West Ceremonial 2-Step Granite Entry Stairs + Low Cheek Curbs + Chandrasila Moonstone
  for (const [stX, stTopY, stDepth, stWidth] of [
    [-5.58, 0.19, 0.38, 2.86],
    [-5.26, 0.375, 0.34, 2.82],
  ] as Array<[number, number, number, number]>) {
    const riserH = stTopY;
    const stepBlock = new THREE.Mesh(new THREE.BoxGeometry(stDepth, riserH, stWidth), stone);
    stepBlock.position.set(stX, riserH * 0.5, 0);
    stepBlock.castShadow = true;
    stepBlock.receiveShadow = true;

    const bullnose = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, stWidth, 10), coping);
    bullnose.rotation.x = Math.PI * 0.5;
    bullnose.position.set(stX - stDepth * 0.5, stTopY - 0.022, 0);

    const brassStrip = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.014, 2.66), gold);
    brassStrip.position.set(stX - stDepth * 0.5 + 0.02, stTopY + 0.005, 0);
    group.add(stepBlock, bullnose, brassStrip);
  }
  for (const sz of [-1.55, 1.55]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.24, 0.22), coping);
    curb.position.set(-5.46, 0.12, sz);
    curb.castShadow = true;
    const curbBoss = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), gold);
    curbBoss.position.set(-5.70, 0.25, sz);
    group.add(curb, curbBoss);
  }

  // Half-Moon Dark Basalt Chandrasila Threshold Stone on Courtyard at West Stair Foot
  const chandraStone = new THREE.Mesh(
    new THREE.CylinderGeometry(1.36, 1.40, 0.024, 24, 1, false, -Math.PI * 0.5, Math.PI),
    basalt,
  );
  chandraStone.rotation.y = -Math.PI * 0.5;
  chandraStone.position.set(-5.77, 0.012, 0);
  chandraStone.receiveShadow = true;
  const chandraBrassRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.37, 0.018, 6, 24, Math.PI),
    gold,
  );
  chandraBrassRim.rotation.order = 'YXZ';
  chandraBrassRim.rotation.y = -Math.PI * 0.5;
  chandraBrassRim.rotation.x = Math.PI * 0.5;
  chandraBrassRim.position.set(-5.77, 0.024, 0);
  group.add(chandraStone, chandraBrassRim);

  // Subtle Cardinal Granite Step Aprons on North, East & South Plinth Edges
  for (const [ax, az, rotY] of [
    [0, -5.38, Math.PI],
    [0, 5.38, 0],
    [5.38, 0, Math.PI * 0.5],
  ] as Array<[number, number, number]>) {
    const apr = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.185, 0.34), stone);
    apr.position.set(ax, 0.095, az);
    apr.rotation.y = rotY;
    apr.receiveShadow = true;
    group.add(apr);
  }

  // =========================================================================
  // 2. LOWER SANCTUM CORE (5.56m × 5.56m) + 4 FACADES + 5-HEADED VASUKI PORTAL
  // =========================================================================
  const deckY = 0.38;
  const sanctumBase = new THREE.Mesh(new THREE.BoxGeometry(5.64, 0.34, 5.64), stone);
  sanctumBase.position.y = deckY + 0.17;
  sanctumBase.castShadow = true;
  sanctumBase.receiveShadow = true;

  const sanctumCap = new THREE.Mesh(new THREE.BoxGeometry(5.72, 0.075, 5.72), basalt);
  sanctumCap.position.y = deckY + 0.3725;

  const sanctumCore = new THREE.Mesh(new THREE.BoxGeometry(5.44, 2.96, 5.44), brick);
  sanctumCore.position.y = deckY + 1.885;
  sanctumCore.castShadow = true;
  sanctumCore.receiveShadow = true;
  group.add(sanctumBase, sanctumCap, sanctumCore);

  // 4 Carved Corner Sal-Wood Pilasters (Thamba) + Molded Capitals (fit cleanly between pilBase and pilCap)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pilBase = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.10, 0.44), basalt);
      pilBase.position.set(sx * 2.64, deckY + 0.46, sz * 2.64);
      const pilShaft = new THREE.Mesh(new THREE.BoxGeometry(0.38, 2.86, 0.38), wood);
      pilShaft.position.set(sx * 2.64, deckY + 1.93, sz * 2.64);
      pilShaft.castShadow = true;
      const pilCap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.46), wood);
      pilCap.position.set(sx * 2.64, deckY + 3.44, sz * 2.64);
      group.add(pilBase, pilShaft, pilCap);
    }
  }

  // Facades (0: South +Z, 1: East +X, 2: North -Z, 3: West -X)
  for (let side = 0; side < 4; side++) {
    const face = new THREE.Group();
    face.rotation.y = (side * Math.PI) / 2;

    // Upper carved wood cornice frieze spanning cleanly between corner caps (length = 4.78)
    const upperCornice = new THREE.Mesh(new THREE.BoxGeometry(4.78, 0.18, 0.24), wood);
    upperCornice.position.set(0, deckY + 3.50, 2.74);
    face.add(upperCornice);

    // Carved wooden lotus dentils along upper cornice underside
    for (let d = -5; d <= 5; d++) {
      const dentil = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.10, 0.16), wood);
      dentil.position.set(d * 0.42, deckY + 3.36, 2.76);
      face.add(dentil);
    }

    if (side === 3) {
      // West Main Facade: Split lower stringcourse clearing central Torana/Vasuki Naga + Portal
      for (const sx of [-1, 1]) {
        const splitString = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.13, 0.18), wood);
        splitString.position.set(sx * 1.82, deckY + 2.78, 2.74);
        const sideDado = buildCarvedBrickDadoPanel(0.84, 0.24, 1, mats);
        sideDado.rotation.y = -Math.PI * 0.5;
        sideDado.position.set(sx * 1.82, deckY + 0.92, 2.725);
        face.add(splitString, sideDado);
      }
      const westPortal = buildVasukiWestPortal(mats);
      westPortal.position.set(0, 0, 2.72);
      face.add(westPortal);
    } else {
      // N/E/S Facades: Lower wood stringcourse + AnkhiJhya Lattice Window + Twin Gwakhap Diyo Niches + Dadoes
      const lowerString = new THREE.Mesh(new THREE.BoxGeometry(4.84, 0.13, 0.18), wood);
      lowerString.position.set(0, deckY + 3.04, 2.74);
      face.add(lowerString);

      const ankhi = buildCarvedAnkhiJhyaWindow(mats);
      ankhi.scale.setScalar(0.68);
      ankhi.position.set(0, deckY + 1.48, 2.735);
      face.add(ankhi);

      for (const sx of [-1, 1]) {
        const niche = buildGwakhapDiyoNiche(mats, gold);
        niche.scale.setScalar(0.82);
        niche.position.set(sx * 1.68, deckY + 1.48, 2.735);

        const dado = buildCarvedBrickDadoPanel(0.82, 0.22, 1, mats);
        dado.rotation.y = -Math.PI * 0.5;
        dado.position.set(sx * 1.68, deckY + 0.72, 2.725);
        face.add(niche, dado);
      }
    }

    group.add(face);
  }

  // =========================================================================
  // 3. WRAP-AROUND CARVED SAL-WOOD COLONNADE (12 THAMBA COLUMNS) + DVARAPALAS
  // =========================================================================
  const colR = 3.52;
  const colH = 3.50; // reaches y = 3.88 (0.38 + 3.50)
  const bayOff = 1.76; // Leaves generous 3.52m central vista bay on all 4 facades
  const colCoords: Array<[number, number]> = [
    [-colR, -colR],
    [colR, -colR],
    [-colR, colR],
    [colR, colR],
    [-colR, -bayOff],
    [-colR, bayOff],
    [colR, -bayOff],
    [colR, bayOff],
    [-bayOff, -colR],
    [bayOff, -colR],
    [-bayOff, colR],
    [bayOff, colR],
  ];
  for (const [cx, cz] of colCoords) {
    const col = buildVasukiVerandaColumn(colH, mats);
    col.position.set(cx, deckY, cz);
    group.add(col);
  }

  // Non-overlapping Veranda Perimeter Architrave Beam Ring (Nina, y: 3.88 .. 4.06)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const beamCorner = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.19, 0.35), wood);
      beamCorner.position.set(sx * colR, deckY + colH + 0.085, sz * colR);
      group.add(beamCorner);
    }
  }
  const beamSpan = colR * 2 - 0.38; // 6.66m clear between corner blocks
  for (const s of [-1, 1]) {
    const beamZ = new THREE.Mesh(new THREE.BoxGeometry(beamSpan, 0.20, 0.32), wood);
    beamZ.position.set(0, deckY + colH + 0.08, s * colR);
    beamZ.castShadow = true;

    const beamX = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.20, beamSpan), wood);
    beamX.position.set(s * colR, deckY + colH + 0.08, 0);
    beamX.castShadow = true;
    group.add(beamZ, beamX);
  }

  // Enclosed Veranda Ceiling Coffer Planks & Lower Sanctum Attic Core (zero coplanar crossing!)
  for (const [cx, cz, sx, sz, syOff] of [
    [0, -3.12, 7.16, 0.92, 0],
    [0, 3.12, 7.16, 0.92, 0],
    [-3.12, 0, 0.92, 5.32, -0.008],
    [3.12, 0, 0.92, 5.32, -0.008],
  ] as Array<[number, number, number, number, number]>) {
    const verandaCeiling = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.12, sz), wood);
    verandaCeiling.position.set(cx, deckY + colH + 0.18 + syOff, cz);
    group.add(verandaCeiling);
  }
  for (const [fx, fz, fsx, fsz, fh] of [
    [0, -3.42, 6.96, 0.16, 0.72],
    [0, 3.42, 6.96, 0.16, 0.72],
    [-3.42, 0, 0.16, 6.64, 0.704],
    [3.42, 0, 0.16, 6.64, 0.704],
  ] as Array<[number, number, number, number, number]>) {
    const verandaFrieze = new THREE.Mesh(new THREE.BoxGeometry(fsx, fh, fsz), wood);
    verandaFrieze.position.set(fx, 4.40, fz);
    group.add(verandaFrieze);
  }

  // Enclosed Dachi-Appa brick & Sal-wood lantern collar carrying lowerRoof seamlessly up to uCollar
  const sanctumAtticBrick = new THREE.Mesh(new THREE.BoxGeometry(5.38, 1.34, 5.38), brick);
  sanctumAtticBrick.position.y = 4.42;
  const sanctumAtticFrieze = new THREE.Mesh(new THREE.BoxGeometry(5.54, 0.16, 5.54), wood);
  sanctumAtticFrieze.position.y = 4.98;
  const sanctumLanternCollar = new THREE.Mesh(new THREE.BoxGeometry(4.14, 0.56, 4.14), brick);
  sanctumLanternCollar.position.y = 5.30;
  group.add(sanctumAtticBrick, sanctumAtticFrieze, sanctumLanternCollar);

  // Twin Sculpted Repoussé Silver & Gold Dvarapala Guardians flanking West Portal
  for (const sx of [-1, 1] as const) {
    const guard = buildSculptedDvarapala(sx, mats);
    guard.scale.setScalar(0.56);
    guard.rotation.y = -Math.PI * 0.5; // Face West (-X)
    guard.position.set(-3.16, deckY, sx * 1.30);
    group.add(guard);

    // Twin Carved Basalt Pedestals & Padma-Diyo Shader Oil Lamps flanking West Colonnade
    const lampPed = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.32), basalt);
    lampPed.position.set(-3.62, deckY + 0.22, sx * 2.22);
    lampPed.castShadow = true;
    const lampCap = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.38), coping);
    lampCap.position.set(-3.62, deckY + 0.47, sx * 2.22);
    const diyo = buildSculptedPadmaDiyoLamp(mats, {
      scale: 0.94,
      flameHeight: 0.145,
      haloScale: 0.48,
    });
    diyo.position.set(-3.62, deckY + 0.50, sx * 2.22);
    group.add(lampPed, lampCap, diyo);
  }

  // Warm Flickering Threshold PointLight Illuminating 5-Headed Vasuki Naga & Silver Doors
  const thresholdLight = new THREE.PointLight(0xffb24c, 1.35, 11.5, 1.65);
  thresholdLight.position.set(-3.65, deckY + 1.55, 0);
  thresholdLight.userData.warmFlicker = true;
  thresholdLight.userData.flickerAmp = 0.08;
  thresholdLight.userData.intensityScale = 0.72;
  group.add(thresholdLight);
  beaconLights.push(thresholdLight);

  // =========================================================================
  // 4. DOUBLE-TIER CONCAVE PAGODA ROOFS, TIMBER SOFFITS, STRUTS & KINKINI BELLS
  // =========================================================================
  const lowerRoofY = 4.04;
  const lowerOuterH = 5.44;
  const lowerInnerH = 2.02;
  const lowerRoofH = 1.54;
  const lowerCornerLift = 0.44;
  const lowerSoffitDrop = 0.065;

  const lowerRoof = new THREE.Mesh(
    createConcavePagodaRoofGeometry(lowerOuterH, lowerInnerH, lowerRoofH, lowerCornerLift, 24),
    mats.jhingatiTileMat,
  );
  lowerRoof.position.y = lowerRoofY;
  lowerRoof.castShadow = true;
  lowerRoof.receiveShadow = true;

  const lowerSoffit = new THREE.Mesh(
    createConcavePagodaSoffitAndFasciaGeometry(
      lowerOuterH,
      lowerInnerH,
      lowerRoofH,
      lowerCornerLift,
      lowerSoffitDrop,
      24,
    ),
    wood,
  );
  lowerSoffit.position.y = lowerRoofY;
  group.add(lowerRoof, lowerSoffit);

  // Diagonal Gilded Hip-Ridge Spine Moldings + Corner Garuda Finials (Lower Roof)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const hipPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 10; i++) {
        const v = i / 10;
        const h = THREE.MathUtils.lerp(lowerInnerH, lowerOuterH, v);
        const y =
          lowerRoofY +
          lowerRoofH * (1 - Math.pow(v, 0.72)) +
          Math.pow(v, 1.8) * lowerCornerLift +
          0.03;
        hipPts.push(new THREE.Vector3(sx * h, y, sz * h));
      }
      const hipRib = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hipPts), 12, 0.052, 8, false),
        gold,
      );
      group.add(hipRib);

      const garuda = buildCornerGarudaFinial(0.46, mats);
      garuda.position.set(sx * 5.34, lowerRoofY + 0.435, sz * 5.34);
      garuda.rotation.y = Math.atan2(sx, sz);
      group.add(garuda);
    }
  }

  // Upper Clerestory Tier (3.64m × 3.64m, y: 5.44 .. 8.44m enclosed into upper roof ridge)
  const uCollar = new THREE.Mesh(new THREE.BoxGeometry(3.96, 0.16, 3.96), wood);
  uCollar.position.y = 5.52;
  const uCore = new THREE.Mesh(new THREE.BoxGeometry(3.52, 1.44, 3.52), brick);
  uCore.position.y = 6.32;
  uCore.castShadow = true;
  const uLattice = new THREE.Mesh(new THREE.BoxGeometry(3.66, 0.94, 3.66), latticeMat);
  uLattice.position.y = 6.28;

  // Enclosed Upper Clerestory Attic Wall Plate + Brick Attic + Inner Lantern Drum (zero air gap above uCore!)
  const uTopFriezePlate = new THREE.Mesh(new THREE.BoxGeometry(3.78, 0.16, 3.78), wood);
  uTopFriezePlate.position.y = 7.04;
  const uAtticBrick = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.90, 3.48), brick);
  uAtticBrick.position.y = 7.47;
  const uAtticUpperMold = new THREE.Mesh(new THREE.BoxGeometry(3.54, 0.14, 3.54), wood);
  uAtticUpperMold.position.y = 7.81;
  const uInnerLanternDrum = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.60, 2.14), wood);
  uInnerLanternDrum.position.y = 8.14;
  group.add(
    uCollar,
    uCore,
    uLattice,
    uTopFriezePlate,
    uAtticBrick,
    uAtticUpperMold,
    uInnerLanternDrum,
  );

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const uPil = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.40, 0.24), wood);
      uPil.position.set(sx * 1.80, 6.32, sz * 1.80);
      group.add(uPil);
    }
  }
  for (let side = 0; side < 4; side++) {
    const uf = new THREE.Group();
    uf.rotation.y = (side * Math.PI) / 2;
    for (const cy of [5.74, 6.84]) {
      const uCornice = new THREE.Mesh(new THREE.BoxGeometry(3.38, 0.11, 0.16), wood);
      uCornice.position.set(0, cy, 1.86);
      uf.add(uCornice);
    }
    for (let m = -1; m <= 1; m++) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.98, 0.14), wood);
      mullion.position.set(m * 0.96, 6.28, 1.85);
      uf.add(mullion);
    }
    const uMedallion = buildAshtamangalaRosetteMedallion(mats, 1.05);
    uMedallion.position.set(0, 6.28, 1.94);
    uf.add(uMedallion);
    group.add(uf);
  }

  // Upper Concave Gilded-Copper Roof (yBase = 7.06m, 7.68m span)
  const upperRoofY = 7.06;
  const upperOuterH = 3.84;
  const upperInnerH = 0.94;
  const upperRoofH = 1.38;
  const upperCornerLift = 0.36;
  const upperSoffitDrop = 0.055;

  const upperRoof = new THREE.Mesh(
    createConcavePagodaRoofGeometry(upperOuterH, upperInnerH, upperRoofH, upperCornerLift, 20),
    mats.gildedCopperRoofMat,
  );
  upperRoof.position.y = upperRoofY;
  upperRoof.castShadow = true;

  const upperSoffit = new THREE.Mesh(
    createConcavePagodaSoffitAndFasciaGeometry(
      upperOuterH,
      upperInnerH,
      upperRoofH,
      upperCornerLift,
      upperSoffitDrop,
      20,
    ),
    wood,
  );
  upperSoffit.position.y = upperRoofY;
  group.add(upperRoof, upperSoffit);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const hipPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 8; i++) {
        const v = i / 8;
        const h = THREE.MathUtils.lerp(upperInnerH, upperOuterH, v);
        const y =
          upperRoofY +
          upperRoofH * (1 - Math.pow(v, 0.72)) +
          Math.pow(v, 1.8) * upperCornerLift +
          0.025;
        hipPts.push(new THREE.Vector3(sx * h, y, sz * h));
      }
      const hipRib = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hipPts), 10, 0.042, 8, false),
        gold,
      );
      group.add(hipRib);

      const garuda = buildCornerGarudaFinial(0.36, mats);
      garuda.position.set(sx * 3.76, upperRoofY + 0.355, sz * 3.76);
      garuda.rotation.y = Math.atan2(sx, sz);
      group.add(garuda);
    }
  }

  // Continuous Sloped Dhalin Timber Rafters Spanning Wall/Hip Valley to Eaves (Both Tiers)
  const lowerRaftersMesh = new THREE.Mesh(
    createSlopedPagodaRaftersGeometry({
      outerHalf: lowerOuterH,
      innerHalf: lowerInnerH,
      height: lowerRoofH,
      cornerLift: lowerCornerLift,
      soffitDrop: lowerSoffitDrop,
      wallZ: colR - 0.04,
      rafterCountPerSide: 13,
      uMax: 4.85,
      rafterWidth: 0.088,
      rafterDepth: 0.092,
    }),
    wood,
  );
  lowerRaftersMesh.position.y = lowerRoofY;

  const upperRaftersMesh = new THREE.Mesh(
    createSlopedPagodaRaftersGeometry({
      outerHalf: upperOuterH,
      innerHalf: upperInnerH,
      height: upperRoofH,
      cornerLift: upperCornerLift,
      soffitDrop: upperSoffitDrop,
      wallZ: 1.74,
      rafterCountPerSide: 9,
      uMax: 3.32,
      rafterWidth: 0.075,
      rafterDepth: 0.082,
    }),
    wood,
  );
  upperRaftersMesh.position.y = upperRoofY;
  group.add(lowerRaftersMesh, upperRaftersMesh);

  // Carved 45° Tundal Deity Struts (Both Roof Tiers)
  for (let side = 0; side < 4; side++) {
    const face = new THREE.Group();
    face.rotation.y = (side * Math.PI) / 2;

    // 5 Lower Carved Tundal Struts per face = 20 Struts (spanning veranda frieze z=3.44,y=3.55 -> soffit z=4.74,y=4.26)
    for (let i = 0; i < 5; i++) {
      const u = -2.95 + (i / 4) * 5.9;
      const strut = buildCarvedTundalStrut(2.25, true, mats);
      strut.scale.setScalar(0.62);
      strut.position.set(u, 3.88, 4.16);
      strut.rotation.x = 1.00;
      face.add(strut);
    }
    // 4 Upper Carved Tundal Struts per face = 16 Struts (spanning upper frieze z=1.84,y=6.58 -> soffit z=3.14,y=7.28)
    for (let i = 0; i < 4; i++) {
      const u = -1.55 + (i / 3) * 3.1;
      const strut = buildCarvedTundalStrut(2.15, false, mats);
      strut.scale.setScalar(0.70);
      strut.position.set(u, 6.92, 2.50);
      strut.rotation.x = 1.05;
      face.add(strut);
    }
    group.add(face);
  }

  // 64 Animated Swaying Bronze Kinkini Wind-Bells w/ Pipal-Leaf Vanes Attached Flush Along Curved Eaves
  const bellSpecs: Array<{ x: number; y: number; z: number; phase: number }> = [];
  for (let side = 0; side < 4; side++) {
    const ang = (side * Math.PI) / 2;
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);
    for (let i = 0; i < 10; i++) {
      const u = -4.85 + (i / 9) * 9.70;
      const dist = 5.34;
      const localSoffitY =
        lowerRoofY +
        sampleConcavePagodaRoofY(u, dist, lowerOuterH, lowerInnerH, lowerRoofH, lowerCornerLift) -
        lowerSoffitDrop;
      bellSpecs.push({
        x: u * cosA - dist * sinA,
        y: localSoffitY - 0.132,
        z: u * sinA + dist * cosA,
        phase: i * 0.49 + side,
      });
    }
    for (let i = 0; i < 6; i++) {
      const u = -3.30 + (i / 5) * 6.60;
      const dist = 3.75;
      const localSoffitY =
        upperRoofY +
        sampleConcavePagodaRoofY(u, dist, upperOuterH, upperInnerH, upperRoofH, upperCornerLift) -
        upperSoffitDrop;
      bellSpecs.push({
        x: u * cosA - dist * sinA,
        y: localSoffitY - 0.132,
        z: u * sinA + dist * cosA,
        phase: i * 0.63 + side + 1.5,
      });
    }
  }

  const bellProfile = [
    new THREE.Vector2(0.0, 0.09),
    new THREE.Vector2(0.030, 0.075),
    new THREE.Vector2(0.042, 0.04),
    new THREE.Vector2(0.058, 0.0),
    new THREE.Vector2(0.092, -0.09),
    new THREE.Vector2(0.106, -0.112),
    new THREE.Vector2(0.096, -0.120),
    new THREE.Vector2(0.080, -0.110),
    new THREE.Vector2(0.058, -0.05),
    new THREE.Vector2(0.032, 0.025),
    new THREE.Vector2(0.0, 0.045),
  ];
  const toNI = (g: THREE.BufferGeometry): THREE.BufferGeometry => (g.index ? g.toNonIndexed() : g);
  const bellShell = toNI(weldLatheSeamNormals(new THREE.LatheGeometry(bellProfile, 16), 16));
  const stemNI = toNI(new THREE.CylinderGeometry(0.005, 0.005, 0.07, 6).translate(0, 0.12, 0));
  const clapperNI = toNI(new THREE.CylinderGeometry(0.004, 0.004, 0.16, 6).translate(0, -0.07, 0));

  const pipalShape = new THREE.Shape();
  pipalShape.moveTo(0, 0);
  pipalShape.bezierCurveTo(0.030, -0.012, 0.034, -0.045, 0.014, -0.078);
  pipalShape.lineTo(0, -0.112);
  pipalShape.lineTo(-0.014, -0.078);
  pipalShape.bezierCurveTo(-0.034, -0.045, -0.030, -0.012, 0, 0);
  const pipalRaw = new THREE.ExtrudeGeometry(pipalShape, {
    depth: 0.006,
    bevelEnabled: false,
    curveSegments: 6,
  }).translate(0, -0.145, -0.003);
  const pipalGeo = toNI(pipalRaw);

  const kinkiniGeo = mergeGeometries([bellShell, stemNI, clapperNI, pipalGeo], false)!;
  kinkiniGeo.computeVertexNormals();

  const kinkiniInst = new THREE.InstancedMesh(kinkiniGeo, bronze, bellSpecs.length);
  kinkiniInst.name = 'VasukiKinkiniBells';
  kinkiniInst.userData.noMerge = true;
  kinkiniInst.userData.noSpin = true;
  const kDummy = new THREE.Object3D();
  for (let i = 0; i < bellSpecs.length; i++) {
    kDummy.position.set(bellSpecs[i].x, bellSpecs[i].y, bellSpecs[i].z);
    kDummy.rotation.set(0, 0, 0);
    kDummy.updateMatrix();
    kinkiniInst.setMatrixAt(i, kDummy.matrix);
  }
  kinkiniInst.instanceMatrix.needsUpdate = true;
  kinkiniInst.computeBoundingSphere();
  group.add(kinkiniInst);

  // =========================================================================
  // 5. CASCADING WEST PATAKA BANNER, HARMIKA COLLAR & MULTI-TIER GOLDEN GAJUR
  // =========================================================================
  const patakaCenterCrimson = new THREE.Mesh(
    createVasukiPatakaGeometry(0.62),
    mats.crimsonClothMat,
  );
  patakaCenterCrimson.position.y = -0.015;
  patakaCenterCrimson.userData.noMerge = true;
  patakaCenterCrimson.userData.noSpin = true;
  const patakaCenterGold = new THREE.Mesh(
    createVasukiPatakaGeometry(0.42),
    gold,
  );
  patakaCenterGold.userData.noMerge = true;
  patakaCenterGold.userData.noSpin = true;
  group.add(patakaCenterCrimson, patakaCenterGold);

  // Stepped Harmika Collar, Sculpted Lotus Petals, 4 Corner Urns & Chhatra Golden Gajur
  const summitY = upperRoofY + 1.32; // 8.38m
  const harmikaWood = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.22, 2.04), wood);
  harmikaWood.position.y = summitY + 0.04;
  const harmikaPlinth = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.24, 1.92), gold);
  harmikaPlinth.position.y = summitY + 0.27;
  const harmikaCap = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.08, 2.06), bronze);
  harmikaCap.position.y = summitY + 0.43;
  group.add(harmikaWood, harmikaPlinth, harmikaCap);

  const petalGeo = createSculptedLotusPetalGeo(0.15, 0.095, 0.028);
  for (let side = 0; side < 4; side++) {
    const ang = (side * Math.PI) / 2;
    const sinA = Math.sin(ang);
    const cosA = Math.cos(ang);
    for (let i = -2; i <= 2; i++) {
      const u = i * 0.34;
      const p = new THREE.Mesh(petalGeo, i % 2 === 0 ? gold : bronze);
      p.position.set(u * cosA + 0.99 * sinA, summitY + 0.33, -u * sinA + 0.99 * cosA);
      p.rotation.y = ang;
      p.rotation.x = 0.32;
      group.add(p);
    }
  }

  // Central Multi-Tier Lathe-Turned Golden Gajur + Chhatra Canopy + Catenary Chains + Corner Urns
  const mainGajur = buildDetailedGoldenGajur(2.25, 0.40, gold, bronze);
  mainGajur.position.set(0, summitY + 0.47, 0);
  group.add(mainGajur);

  const chhatraDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.58, 0.08, 18), gold);
  chhatraDisc.position.set(0, summitY + 1.98, 0);
  const chhatraRim = new THREE.Mesh(new THREE.TorusGeometry(0.57, 0.022, 8, 24), bronze);
  chhatraRim.rotation.x = Math.PI * 0.5;
  chhatraRim.position.set(0, summitY + 1.94, 0);
  group.add(chhatraDisc, chhatraRim);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cornerUrn = buildDetailedGoldenGajur(0.62, 0.12, gold, bronze);
      cornerUrn.position.set(sx * 0.86, summitY + 0.47, sz * 0.86);
      const chainCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.42, summitY + 1.93, sz * 0.42),
        new THREE.Vector3(sx * 0.66, summitY + 1.15, sz * 0.66),
        new THREE.Vector3(sx * 0.86, summitY + 0.72, sz * 0.86),
      ]);
      const chain = new THREE.Mesh(new THREE.TubeGeometry(chainCurve, 10, 0.015, 6, false), gold);
      group.add(cornerUrn, chain);
    }
  }

  // Miniature Sacred Brass Trishul Finial & Animated Crimson Silk Dhvaja Banner on Summit
  const finialStaff = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 1.45, 8), gold);
  finialStaff.position.set(0.32, summitY + 1.65, 0);
  const dhvajaCloth = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.95, 2, 4),
    mats.crimsonClothMat,
  );
  dhvajaCloth.position.set(0.32, summitY + 1.72, 0.15);
  dhvajaCloth.userData.noMerge = true;
  dhvajaCloth.userData.noSpin = true;
  group.add(finialStaff, dhvajaCloth);

  // Subtle roof highlight lamp illuminating the upper gilded roof & Gajur at night
  const upperRoofLight = new THREE.PointLight(0xffcb6e, 0.95, 14.0, 1.5);
  upperRoofLight.position.set(-4.8, 5.6, 0);
  upperRoofLight.userData.intensityScale = 0.45;
  group.add(upperRoofLight);
  beaconLights.push(upperRoofLight);

  const update = (elapsed: number, windSpeed: number) => {
    const amp = 0.07 + Math.min(0.18, windSpeed * 0.09);
    for (let i = 0; i < bellSpecs.length; i++) {
      const bp = bellSpecs[i];
      kDummy.position.set(bp.x, bp.y, bp.z);
      kDummy.rotation.set(
        Math.sin(elapsed * 2.9 + bp.phase) * amp,
        0,
        Math.cos(elapsed * 2.4 + bp.phase) * amp * 0.65,
      );
      kDummy.updateMatrix();
      kinkiniInst.setMatrixAt(i, kDummy.matrix);
    }
    kinkiniInst.instanceMatrix.needsUpdate = true;

    const patakaWave = Math.sin(elapsed * 2.2) * 0.012;
    patakaCenterCrimson.position.y = -0.015 + patakaWave;
    patakaCenterGold.position.y = patakaWave * 1.1;

    dhvajaCloth.rotation.z = Math.sin(elapsed * 3.3) * 0.16;
    dhvajaCloth.rotation.y = Math.cos(elapsed * 2.0) * 0.22;
  };

  return {
    group,
    beaconLights,
    update,
  };
}
