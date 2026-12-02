import * as THREE from 'three';
import { weldLatheSeamNormals } from './janakiMandirCraft';
import { createMarigoldFloretGeometry } from './mayaDeviSculptureGeo';
import {
  buildAshtamangalaRosetteMedallion,
  buildBalustradeHandrailFinial,
  buildCarvedBrickDadoPanel,
  buildDetailedAnkhiJhyaWindow,
  buildDetailedDvarapala,
  buildDetailedGuardianElephant,
  buildDetailedGwakhapDiyoNiche,
  buildDetailedStairwayPujaThali,
  buildDetailedTundalStrut,
  buildPurnaKalashPanchaRatna,
  buildSculptedNewelMakaraCorbel,
  buildSculptedPadmaDiyoLamp,
  buildSimhaNewelLotusCollar,
  mirrorGeometryX,
} from './pashupatinathTempleDetails';
import { PashupatinathPbrMaterials } from './pashupatinathTextures';
import {
  buildDetailedChaturmukhaShivaLingamAssembly,
  buildDetailedGarbhagrihaRailing,
} from './pashupatinathGarbhagrihaCraft';
import {
  buildDetailedGateSimhaLion,
  buildDetailedGoldenGajur,
  buildOrnateCarvedTorana,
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
 * Evaluates the exact surface Y (relative to roof group base) of a square
 * concave pagoda roof created with `createConcavePagodaRoofGeometry` at
 * `(uCoord, distFromCenter)` in any quadrant.
 */
export function sampleConcavePagodaRoofY(
  uCoord: number,
  distFromCenter: number,
  outerHalf: number,
  innerHalf: number,
  height: number,
  cornerLift: number,
): number {
  const v = THREE.MathUtils.clamp((distFromCenter - innerHalf) / Math.max(0.01, outerHalf - innerHalf), 0, 1);
  const halfSpan = THREE.MathUtils.lerp(innerHalf, outerHalf, v);
  const uNorm = THREE.MathUtils.clamp(Math.abs(uCoord) / Math.max(0.01, halfSpan), 0, 1);
  const bellY = height * (1 - Math.pow(v, 0.72));
  const cornerFactor = Math.pow(uNorm, 2.35) * Math.pow(v, 1.8);
  return bellY + cornerFactor * cornerLift;
}

/**
 * Generates a closed downward-facing timber ceiling soffit lining AND a watertight
 * vertical/beveled outer eave fascia border matching `createConcavePagodaRoofGeometry`,
 * sealing the perimeter eave and upturned corner wingtips completely with zero light gaps.
 */
export function createConcavePagodaSoffitAndFasciaGeometry(
  outerHalf: number,
  innerHalf: number,
  height: number,
  cornerLift: number,
  soffitDrop = 0.065,
  radialSegs = 24,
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
    const pushVert = (lx: number, wy: number, lz: number, uvX: number, uvY: number) => {
      positions.push(lx * cosA - lz * sinA, wy, lx * sinA + lz * cosA);
      uvs.push(uvX, uvY);
    };

    // 1. Downward-facing underside soffit ribs (r = 0 inner ridge -> ringSegs outer eave)
    const soffitBaseOffset = positions.length / 3;
    for (let r = 0; r <= ringSegs; r++) {
      const v = r / ringSegs;
      const halfSpan = THREE.MathUtils.lerp(innerHalf, outerHalf - 0.02, v);
      const bellY = height * (1 - Math.pow(v, 0.72));
      for (let s = 0; s <= segsPerEdge; s++) {
        const u = (s / segsPerEdge) * 2 - 1;
        const cornerFactor = Math.pow(Math.abs(u), 2.35) * Math.pow(v, 1.8);
        const wy = bellY + cornerFactor * cornerLift - soffitDrop;
        pushVert(u * halfSpan, wy, halfSpan, s / segsPerEdge, v);
      }
    }
    const rowStride = segsPerEdge + 1;
    for (let r = 0; r < ringSegs; r++) {
      for (let s = 0; s < segsPerEdge; s++) {
        const a = soffitBaseOffset + r * rowStride + s;
        const b = a + 1;
        const c = a + rowStride;
        const d = c + 1;
        // Outward downward-inward normals (-Y, -Z in local frame)
        indices.push(a, b, c, b, d, c);
      }
    }

    // 2. Closed vertical + underside beveled outer Eave Fascia Border at v = 1
    // Rings: [0]=top tucked into roof eave, [1]=outer fascia bottom lip, [2]=inner soffit perimeter
    const fasciaBaseOffset = positions.length / 3;
    for (let s = 0; s <= segsPerEdge; s++) {
      const u = (s / segsPerEdge) * 2 - 1;
      const cLift = Math.pow(Math.abs(u), 2.35) * cornerLift;
      const lxTop = u * (outerHalf - 0.003);
      const lxInner = u * (outerHalf - 0.02);
      pushVert(lxTop, cLift + 0.022, outerHalf - 0.003, s / segsPerEdge, 0.0);
      pushVert(lxTop, cLift - soffitDrop - 0.018, outerHalf - 0.003, s / segsPerEdge, 0.5);
      pushVert(lxInner, cLift - soffitDrop, outerHalf - 0.02, s / segsPerEdge, 1.0);
    }
    for (let s = 0; s < segsPerEdge; s++) {
      const i0 = fasciaBaseOffset + s * 3;
      const i1 = fasciaBaseOffset + (s + 1) * 3;
      // Outer fascia face (+Z outward)
      indices.push(i0, i0 + 1, i1, i0 + 1, i1 + 1, i1);
      // Bottom fascia drip bevel (-Y downward)
      indices.push(i0 + 1, i0 + 2, i1 + 1, i0 + 2, i1 + 2, i1 + 1);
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
 * Generates continuous curved Dhalin timber rafters spanning smoothly under a
 * concave pagoda soffit from the supporting wall/hip valley out to the eave fascia,
 * tracking exact roof curvature and corner uplift without floating outer stubs.
 */
export function createSlopedPagodaRaftersGeometry(params: {
  outerHalf: number;
  innerHalf: number;
  height: number;
  cornerLift: number;
  soffitDrop: number;
  wallZ: number;
  rafterCountPerSide: number;
  uMax: number;
  rafterWidth: number;
  rafterDepth: number;
  longitudinalSegs?: number;
}): THREE.BufferGeometry {
  const {
    outerHalf,
    innerHalf,
    height,
    cornerLift,
    soffitDrop,
    wallZ,
    rafterCountPerSide,
    uMax,
    rafterWidth,
    rafterDepth,
    longitudinalSegs = 6,
  } = params;

  const hw = rafterWidth * 0.5;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let side = 0; side < 4; side++) {
    const angle = (side * Math.PI) / 2;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const pushVert = (lx: number, wy: number, lz: number, uUv: number, vUv: number) => {
      positions.push(lx * cosA - lz * sinA, wy, lx * sinA + lz * cosA);
      uvs.push(uUv, vUv);
    };

    for (let i = 0; i < rafterCountPerSide; i++) {
      const frac = rafterCountPerSide === 1 ? 0.5 : i / (rafterCountPerSide - 1);
      const uCoord = THREE.MathUtils.lerp(-uMax, uMax, frac);
      // Inner start clamps against either the support wall or the 45-deg diagonal hip beam
      const zStart = Math.max(wallZ - 0.08, Math.abs(uCoord) + 0.16);
      const zEnd = outerHalf - 0.06;
      if (zEnd - zStart < 0.18) continue;

      const baseIdx = positions.length / 3;
      for (let k = 0; k <= longitudinalSegs; k++) {
        const t = k / longitudinalSegs;
        const z = THREE.MathUtils.lerp(zStart, zEnd, t);
        const roofY = sampleConcavePagodaRoofY(uCoord, z, outerHalf, innerHalf, height, cornerLift);
        const soffitY = roofY - soffitDrop;
        const yTop = soffitY + 0.018;
        const yBot = soffitY - rafterDepth;
        // 4 corners around rafter cross section: 0=BL, 1=BR, 2=TR, 3=TL
        pushVert(uCoord - hw, yBot, z, 0, t);
        pushVert(uCoord + hw, yBot, z, 0.33, t);
        pushVert(uCoord + hw, yTop, z, 0.66, t);
        pushVert(uCoord - hw, yTop, z, 1, t);
      }

      for (let k = 0; k < longitudinalSegs; k++) {
        const r0 = baseIdx + k * 4;
        const r1 = baseIdx + (k + 1) * 4;
        // Bottom face (-Y)
        indices.push(r0 + 0, r0 + 1, r1 + 0, r0 + 1, r1 + 1, r1 + 0);
        // Right face (+X)
        indices.push(r0 + 1, r0 + 2, r1 + 1, r0 + 2, r1 + 2, r1 + 1);
        // Top face (+Y)
        indices.push(r0 + 2, r0 + 3, r1 + 2, r0 + 3, r1 + 3, r1 + 2);
        // Left face (-X)
        indices.push(r0 + 3, r0 + 0, r1 + 3, r0 + 0, r1 + 0, r1 + 3);
      }
      // End cap facing outer eave (+Z)
      const endR = baseIdx + longitudinalSegs * 4;
      indices.push(endR + 0, endR + 3, endR + 1, endR + 1, endR + 3, endR + 2);
      // Inner cap facing wall (-Z)
      indices.push(baseIdx + 0, baseIdx + 1, baseIdx + 3, baseIdx + 1, baseIdx + 2, baseIdx + 3);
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
  return buildDetailedAnkhiJhyaWindow(mats);
}

/**
 * Recessed Gwakhap Brick & Carved-Timber Wall Niche holding a turned brass Padma-Diyo Oil Lamp.
 */
export function buildGwakhapDiyoNiche(
  mats: PashupatinathPbrMaterials,
  _diyoFlameMat: THREE.Material,
): THREE.Group {
  return buildDetailedGwakhapDiyoNiche(mats);
}

/**
 * Life-size Repoussé Silver & Cast-Gold Dvarapala Guardian flanking each Pashupatinath doorway.
 */
export function buildSculptedDvarapala(
  sideSign: -1 | 1,
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  return buildDetailedDvarapala(sideSign, mats);
}

/**
 * Sculpted Multi-Part Newari Guardian Elephant on the 4 corners of the Peti Plinth.
 */
export function buildGuardianPlinthElephant(mats: PashupatinathPbrMaterials): THREE.Group {
  return buildDetailedGuardianElephant(mats);
}

/**
 * Carved 45-degree Sal-Wood Tundal Strut with High-Relief Deity Sculpture & Makara Base.
 */
export function buildCarvedTundalStrut(
  strutLen: number,
  isLower: boolean,
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  return buildDetailedTundalStrut(strutLen, isLower, mats);
}

interface GarudaGeoCache {
  perchGeo: THREE.BufferGeometry;
  petalGeo: THREE.BufferGeometry;
  torsoGeo: THREE.BufferGeometry;
  headGeo: THREE.BufferGeometry;
  upperBeakGeo: THREE.BufferGeometry;
  lowerBeakGeo: THREE.BufferGeometry;
  crestGeo: THREE.BufferGeometry;
  wingBladeRightGeo: THREE.BufferGeometry;
  wingBladeLeftGeo: THREE.BufferGeometry;
  tailPlumeGeo: THREE.BufferGeometry;
}

let cachedGarudaGeo: GarudaGeoCache | null = null;

function getGarudaGeoCache(): GarudaGeoCache {
  if (cachedGarudaGeo) return cachedGarudaGeo;

  const perchGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.11, 0.0),
        new THREE.Vector2(0.145, 0.045),
        new THREE.Vector2(0.125, 0.095),
        new THREE.Vector2(0.195, 0.165),
        new THREE.Vector2(0.215, 0.210),
        new THREE.Vector2(0.165, 0.235),
        new THREE.Vector2(0.0, 0.235),
      ],
      18,
    ),
    18,
  );
  const petalGeo = createSculptedLotusPetalGeo(0.095, 0.075, 0.024);

  // Muscular arched eagle torso with pronounced breast keel
  const torsoGeo = new THREE.SphereGeometry(0.18, 18, 14);
  const tp = torsoGeo.attributes.position;
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i);
    let y = tp.getY(i);
    let z = tp.getZ(i);
    const ny = y / 0.18;
    const breastForward = ny > -0.35 ? (0.045 * Math.cos(ny * 1.4) * Math.max(0, z / 0.18)) : 0;
    const waistTaper = ny < -0.25 ? 0.72 + 0.28 * (1 + ny) : 1.0;
    y *= 1.38;
    z = z * 1.05 + breastForward;
    tp.setXYZ(i, x * 0.92 * waistTaper, y, z * waistTaper);
  }
  torsoGeo.computeVertexNormals();

  // Sculpted Garuda raptor head with brow ridges & cheek crests
  const headGeo = new THREE.SphereGeometry(0.115, 16, 12);
  const hp = headGeo.attributes.position;
  for (let i = 0; i < hp.count; i++) {
    let x = hp.getX(i);
    let y = hp.getY(i);
    let z = hp.getZ(i);
    const zN = z / 0.115;
    const brow = y > 0.015 && zN > 0.15 ? 0.016 * Math.exp(-Math.pow((Math.abs(x) - 0.048) / 0.025, 2)) : 0;
    x *= 0.94 * (zN > 0 ? 1 - 0.18 * zN : 1.06);
    y = y * 0.96 + brow;
    z *= 1.18;
    hp.setXYZ(i, x, y, z);
  }
  headGeo.computeVertexNormals();

  // Hooked eagle upper beak + lower bill
  const beakCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.015, 0),
    new THREE.Vector3(0, 0.012, 0.085),
    new THREE.Vector3(0, -0.015, 0.145),
    new THREE.Vector3(0, -0.052, 0.158),
  ]);
  const upperBeakGeo = new THREE.TubeGeometry(beakCurve, 12, 0.026, 8, false);
  const ubp = upperBeakGeo.attributes.position;
  for (let i = 0; i < ubp.count; i++) {
    const z = ubp.getZ(i);
    const taper = THREE.MathUtils.clamp(1.0 - z / 0.175, 0.14, 1.0);
    ubp.setX(i, ubp.getX(i) * taper * 0.85);
  }
  upperBeakGeo.computeVertexNormals();

  const lowerBeakGeo = new THREE.ConeGeometry(0.022, 0.095, 8);
  lowerBeakGeo.rotateX(Math.PI * 0.56);

  // Tapered feathered blade (shared for wings & fanned tail plumes)
  const featherShape = new THREE.Shape();
  featherShape.moveTo(0, 0);
  featherShape.bezierCurveTo(0.048, 0.14, 0.052, 0.34, 0.016, 0.48);
  featherShape.quadraticCurveTo(0, 0.52, -0.014, 0.47);
  featherShape.bezierCurveTo(-0.036, 0.32, -0.030, 0.12, 0, 0);
  const wingBladeRightGeo = new THREE.ExtrudeGeometry(featherShape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 10,
  });
  wingBladeRightGeo.translate(0, 0, -0.008);
  wingBladeRightGeo.computeVertexNormals();
  const wingBladeLeftGeo = mirrorGeometryX(wingBladeRightGeo);

  const tailPlumeGeo = wingBladeRightGeo.clone();
  tailPlumeGeo.scale(0.85, 0.72, 1.0);

  const crestGeo = createNewariFlameGeo(0.075, 0.24, 0.018);

  cachedGarudaGeo = {
    perchGeo,
    petalGeo,
    torsoGeo,
    headGeo,
    upperBeakGeo,
    lowerBeakGeo,
    crestGeo,
    wingBladeRightGeo,
    wingBladeLeftGeo,
    tailPlumeGeo,
  };
  return cachedGarudaGeo;
}

/**
 * Corner Gilded Garuda Phoenix Finial perched on upturned Kuna Roof Corners,
 * featuring lotus pedestal perch, feathered torso & gorget, hooked raptor beak,
 * flame diadem crown, 7-feather arched wings, and curled tail plumage.
 */
export function buildCornerGarudaFinial(scale: number, mats: PashupatinathPbrMaterials): THREE.Group {
  const bird = new THREE.Group();
  bird.scale.setScalar(scale);
  const gold = mats.castGoldSculptureMat;
  const bronze = mats.agedBronzeMat;
  const g = getGarudaGeoCache();

  // 1. Stepped Padmapitha Lotus Perch Bracket wrapping roof corner tip
  const perch = new THREE.Mesh(g.perchGeo, gold);
  bird.add(perch);
  for (let p = 0; p < 8; p++) {
    const a = (p / 8) * Math.PI * 2;
    const petal = new THREE.Mesh(g.petalGeo, p % 2 === 0 ? gold : bronze);
    petal.position.set(Math.sin(a) * 0.195, 0.18, Math.cos(a) * 0.195);
    petal.rotation.order = 'YXZ';
    petal.rotation.y = a;
    petal.rotation.x = 0.44;
    bird.add(petal);
  }

  // 2. Sculpted Feathered Chest, Neck Armor & Shoulder Pauldrons
  const body = new THREE.Mesh(g.torsoGeo, gold);
  body.position.set(0, 0.39, 0.035);
  const neckGorget = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.022, 8, 20), bronze);
  neckGorget.rotation.x = Math.PI * 0.5;
  neckGorget.position.set(0, 0.55, 0.065);
  bird.add(body, neckGorget);

  // 3. Sculpted Eagle-Deity Head, Hooked Raptor Beak, Ruby Eyes & Flame Crown
  const head = new THREE.Mesh(g.headGeo, gold);
  head.position.set(0, 0.64, 0.095);
  const upperBeak = new THREE.Mesh(g.upperBeakGeo, gold);
  upperBeak.position.set(0, 0.635, 0.185);
  const lowerBeak = new THREE.Mesh(g.lowerBeakGeo, bronze);
  lowerBeak.position.set(0, 0.595, 0.215);
  const crest = new THREE.Mesh(g.crestGeo, gold);
  crest.position.set(0, 0.72, 0.075);
  crest.rotation.x = -0.22;
  const crownBand = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.018, 8, 18), bronze);
  crownBand.rotation.x = Math.PI * 0.5;
  crownBand.position.set(0, 0.71, 0.095);

  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), mats.sindoorMat);
    eye.position.set(sx * 0.068, 0.655, 0.178);
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), gold);
    pauldron.scale.set(0.85, 1.15, 0.95);
    pauldron.position.set(sx * 0.15, 0.49, 0.03);
    bird.add(eye, pauldron);
  }
  bird.add(head, upperBeak, lowerBeak, crest, crownBand);

  // 4. Multi-Tiered 7-Feather Arched Repoussé Wings (left & right positive-winding fans)
  for (const sx of [-1, 1]) {
    const wingGrp = new THREE.Group();
    wingGrp.position.set(sx * 0.14, 0.45, -0.02);
    wingGrp.rotation.order = 'YXZ';
    wingGrp.rotation.y = sx * -0.45;
    wingGrp.rotation.z = sx * -0.32;
    const featherGeo = sx < 0 ? g.wingBladeLeftGeo : g.wingBladeRightGeo;
    for (let f = 0; f < 7; f++) {
      const t = f / 6;
      const feather = new THREE.Mesh(featherGeo, f % 2 === 0 ? gold : bronze);
      const fanRotZ = sx * (-0.12 - t * 0.98);
      const fanPitch = -0.18 + t * 0.34;
      const lenScale = 1.08 - Math.abs(t - 0.35) * 0.45;
      feather.scale.set(0.95, lenScale, 1.0);
      feather.rotation.set(fanPitch, 0, fanRotZ);
      feather.position.set(sx * t * 0.04, t * 0.035, -t * 0.055);
      wingGrp.add(feather);
    }
    bird.add(wingGrp);
  }

  // 5. Fanned 5-Plume Upward Tail Fan
  for (let tf = -2; tf <= 2; tf++) {
    const plume = new THREE.Mesh(g.tailPlumeGeo, Math.abs(tf) === 1 ? bronze : gold);
    plume.position.set(tf * 0.036, 0.30, -0.14);
    plume.rotation.order = 'YXZ';
    plume.rotation.y = tf * 0.18;
    plume.rotation.x = -0.68 - (2 - Math.abs(tf)) * 0.08;
    bird.add(plume);
  }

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
 * Waist-high Carved Sal-Wood & Openwork Turned-Brass Garbhagriha Railing with Padmapitha Purna-Kalash Finials.
 */
export function buildOpenworkGarbhagrihaRailing(
  railR: number,
  wallBaseY: number,
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  return buildDetailedGarbhagrihaRailing(railR, wallBaseY, mats);
}

/**
 * Museum-Grade Chaturmukha Shiva Lingam, Silver/Gold Yoni-Peeth, Coiled Vasuki Naga & Abhisheka Kalash.
 */
export function buildChaturmukhaShivaLingamAssembly(mats: PashupatinathPbrMaterials): {
  sanctumGroup: THREE.Group;
  kalashY: number;
} {
  const { sanctumGroup, kalashY } = buildDetailedChaturmukhaShivaLingamAssembly(mats);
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

  const brassNosingGeo = new THREE.BoxGeometry(4.30, 0.014, 0.024);
  const riserBodyGeo = new THREE.BoxGeometry(4.64, 0.165, 0.32);
  const riserFrameGeo = new THREE.BoxGeometry(0.96, 0.115, 0.026);
  const riserRecessGeo = new THREE.BoxGeometry(0.82, 0.082, 0.018);
  const rosetteTorusGeo = new THREE.TorusGeometry(0.036, 0.011, 6, 12);
  const rosetteBossGeo = new THREE.SphereGeometry(0.024, 8, 6);
  const sideRunnerGeo = new THREE.BoxGeometry(0.08, 0.012, 0.24);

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

  // Turned 24-seg brass balustrade colonnette post with lotus necking & stepped base
  const balPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.062, 0.0),
    new THREE.Vector2(0.064, 0.018),
    new THREE.Vector2(0.044, 0.042),
    new THREE.Vector2(0.052, 0.065),
    new THREE.Vector2(0.025, 0.115),
    new THREE.Vector2(0.044, 0.175),
    new THREE.Vector2(0.048, 0.195),
    new THREE.Vector2(0.024, 0.248),
    new THREE.Vector2(0.038, 0.305),
    new THREE.Vector2(0.052, 0.345),
    new THREE.Vector2(0.042, 0.365),
    new THREE.Vector2(0.0, 0.365),
  ];
  const balusterLatheGeo = weldLatheSeamNormals(new THREE.LatheGeometry(balPts, 24), 24);

  // Smooth continuous sloped brass handrail along the cheek coping spine
  const railCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 2.34, 10.42),
    new THREE.Vector3(0, 2.24, 10.78),
    new THREE.Vector3(0, 1.88, 11.45),
    new THREE.Vector3(0, 1.48, 12.15),
    new THREE.Vector3(0, 1.26, 12.58),
  ]);
  const handrailTubeGeo = new THREE.TubeGeometry(railCurve, 32, 0.032, 12, false);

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
    petal.rotation.order = 'YXZ';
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

    // Overhanging granite tread cap (top step trimmed cleanly inside Z >= plinthDeckHalf + 0.005 so zero sanctumDeck Y Z-fighting!)
    const isTopStep = s === stairSteps - 1;
    const treadCap = new THREE.Mesh(cache.treadCapGeo, mats.graniteFlagstoneMat);
    if (isTopStep) {
      treadCap.scale.set(1, 1, 0.80);
      treadCap.position.set(0, topY - 0.024, frontZ - 0.140);
    } else {
      treadCap.position.set(0, topY - 0.024, centerZ - 0.012);
    }
    treadCap.castShadow = true;
    treadCap.receiveShadow = true;

    const bullnose = new THREE.Mesh(cache.bullnoseGeo, carvedStone);
    bullnose.position.set(0, topY - 0.024, frontZ);
    bullnose.receiveShadow = true;

    // Burnished inlaid brass nosing strip + twin side runner trim inlays (clear of nosing & bullnose edges)
    const nosing = new THREE.Mesh(cache.brassNosingGeo, gold);
    nosing.position.set(0, topY + 0.003, frontZ - 0.018);
    treadsVisual.add(treadCap, bullnose, nosing);

    for (const sx of [-2.22, 2.22]) {
      const runner = new THREE.Mesh(cache.sideRunnerGeo, bronze);
      runner.position.set(sx, topY + 0.002, isTopStep ? frontZ - 0.145 : centerZ - 0.005);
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

  // Component 1: Ceremonial Brass Puja Thali Plates with marigolds, mango/bel leaves, kumkum bowls & Diyo flame
  for (const sx of [-1.96, 1.96]) {
    const pujaThali = buildDetailedStairwayPujaThali(mats);
    pujaThali.position.set(sx, courtyardY + stepH + 0.002, zFrontStart - stepRun * 0.52);
    pujaThali.rotation.y = sx < 0 ? 0.35 : -0.35;
    treadsVisual.add(pujaThali);
  }
  stairGroup.add(treadsVisual);

  // -------------------------------------------------------------------------
  // 3. SCULPTED CHEEK BALUSTRADES, SWEEPING SUNDA COPING & BRASS HANDRAILS
  // -------------------------------------------------------------------------
  const socketRingGeo = new THREE.TorusGeometry(0.062, 0.012, 8, 20);
  for (const sx of [-2.74, 2.74]) {
    const sideSign = Math.sign(sx);

    // A. Tiered carved masonry cheek body (stops cleanly outside coreSlab >= 10.21 & before newel dadoes)
    const baseBody = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.44, 2.43), stoneBody);
    baseBody.position.set(sx, courtyardY + 0.22, 11.425);
    baseBody.castShadow = true;
    baseBody.receiveShadow = true;

    const baseCap = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 2.44), basalt);
    baseCap.position.set(sx, courtyardY + 0.48, 11.425);

    const midBody = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.52, 2.10), stoneBody);
    midBody.position.set(sx, courtyardY + 0.78, 11.27);
    midBody.castShadow = true;
    midBody.receiveShadow = true;

    const midCap = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.075, 2.16), basalt);
    midCap.position.set(sx, courtyardY + 1.075, 11.27);

    const topBody = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.48, 1.02), stoneBody);
    topBody.position.set(sx, courtyardY + 1.35, 10.72);
    topBody.castShadow = true;

    const topMold = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.07, 1.06), basalt);
    topMold.position.set(sx, courtyardY + 1.62, 10.72);

    stairGroup.add(baseBody, baseCap, midBody, midCap, topBody, topMold);

    // B. Outer cheek face: 3 Recessed Carved Stone + Dachi-Appa Brick + Ashtamangala Rosette Dadoes
    // (Positioned strictly in clear outer bays away from Peti Tiers 1/2 & newel pedestal!)
    const dadoSpecs: Array<[number, number, number, number, number]> = [
      [12.33, courtyardY + 0.22, 0.40, 0.19, 0.35],
      [11.72, courtyardY + 0.82, 0.84, 0.24, 0.31],
      [10.72, courtyardY + 1.40, 0.64, 0.22, 0.30],
    ];
    for (const [dz, dy, lenZ, hY, halfW] of dadoSpecs) {
      const dado = buildCarvedBrickDadoPanel(lenZ, hY, sideSign, mats);
      dado.position.set(sx + sideSign * halfW, dy, dz);
      stairGroup.add(dado);
    }

    // Inner stair-side cheek trim: stepped basalt stringer rail tucked proud of midBody/topBody without grazing baseBody
    const stringerPitchAngle = Math.atan2(totalRise, zFrontStart - plinthDeckHalf);
    const stringerLen = Math.hypot(totalRise, zFrontStart - plinthDeckHalf) * 0.70;
    const innerStringer = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, 0.11, stringerLen),
      basalt,
    );
    innerStringer.position.set(
      sx - sideSign * 0.315,
      courtyardY + totalRise * 0.54 + 0.04,
      11.30,
    );
    innerStringer.rotation.x = stringerPitchAngle;
    stairGroup.add(innerStringer);

    // C. Continuous Beveled Sweeping Makara-Sunda Stone Coping Spine
    const copingSpine = new THREE.Mesh(cache.cheekScrollGeo, carvedStone);
    copingSpine.position.set(sx, courtyardY, 10.18);
    copingSpine.castShadow = true;
    copingSpine.receiveShadow = true;
    stairGroup.add(copingSpine);

    // D. 24-Seg Turned Brass Colonnette Balusters (w/ Bronze Base Sockets) & Smooth Curved Handrail
    const handrail = new THREE.Mesh(cache.handrailTubeGeo, gold);
    handrail.position.set(sx, courtyardY, 0);
    handrail.castShadow = true;
    stairGroup.add(handrail);

    for (const bz of [10.48, 10.98, 11.48, 11.98, 12.48]) {
      const spineTopY = sampleSpineHeight(bz);
      const socket = new THREE.Mesh(socketRingGeo, bronze);
      socket.rotation.x = Math.PI * 0.5;
      socket.position.set(sx, courtyardY + spineTopY - 0.04, bz);
      const bal = new THREE.Mesh(cache.balusterLatheGeo, gold);
      bal.position.set(sx, courtyardY + spineTopY - 0.05, bz);
      bal.castShadow = true;
      stairGroup.add(socket, bal);
    }

    // Turned 24-seg miniature Gajur finials capping top & bottom ends of brass handrail
    for (const [rz, ry] of [
      [10.40, 2.34],
      [12.60, 1.26],
    ]) {
      const finial = buildBalustradeHandrailFinial(mats);
      finial.position.set(sx, courtyardY + ry - 0.01, rz);
      stairGroup.add(finial);
    }

    // Upper balustrade terrace Padma-Diyo oil lamp with animated shader flame
    const topDiyo = buildSculptedPadmaDiyoLamp(mats, {
      scale: 0.96,
      flameHeight: 0.135,
      haloScale: 0.44,
    });
    topDiyo.position.set(sx, courtyardY + 2.05, 10.26);
    stairGroup.add(topDiyo);

    // -----------------------------------------------------------------------
    // 4. MONUMENTAL PADMAPITHA NEWEL PEDESTAL + SCULPTED MAKARA CORBEL + GUARDIAN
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

    // 4 Corner carved sandstone pilasters with molded caps on newel waist
    for (const px of [-0.30, 0.30]) {
      for (const pz of [-0.32, 0.32]) {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.30, 0.11), carvedStone);
        pil.position.set(sx + px, courtyardY + 0.40, newelZ + pz);
        stairGroup.add(pil);
      }
    }

    // Recessed Dachi-Appa brick dadoes + Ashtamangala Rosettes on outer & stair-clear inner newel sides
    const newelOuterDado = buildCarvedBrickDadoPanel(0.36, 0.18, sideSign, mats);
    newelOuterDado.position.set(sx + sideSign * 0.33, courtyardY + 0.40, newelZ);
    const newelInnerDado = buildCarvedBrickDadoPanel(0.36, 0.18, -sideSign, mats);
    newelInnerDado.position.set(sx - sideSign * 0.33, courtyardY + 0.40, newelZ);
    stairGroup.add(newelOuterDado, newelInnerDado);

    // Front face brick surround framing the Sculpted Makara Corbel
    const frontFrame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.018), basalt);
    frontFrame.position.set(sx, courtyardY + 0.46, newelZ + 0.354);
    const frontPlate = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 0.018), mats.dachiAppaBrickMat);
    frontPlate.position.set(sx, courtyardY + 0.46, newelZ + 0.362);
    const frontRos = buildAshtamangalaRosetteMedallion(mats, 0.58);
    frontRos.position.set(sx, courtyardY + 0.46, newelZ + 0.376);
    stairGroup.add(frontFrame, frontPlate, frontRos);

    // Component 2B: Anatomical Carved Stone Makara Console Bracket cleanly proud of newel footing
    const makara = buildSculptedNewelMakaraCorbel(mats);
    makara.position.set(sx, courtyardY + 0.04, newelZ + 0.50);
    stairGroup.add(makara);

    // Dedicated stepped stone-and-bronze front bracket shelf + Sculpted Padma-Diyo shader oil lamp
    const bracketUnder = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.035, 0.18), basalt);
    bracketUnder.position.set(sx, courtyardY + 0.618, newelZ + 0.50);
    const lampBracket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.048, 0.26), carvedStone);
    lampBracket.position.set(sx, courtyardY + 0.658, newelZ + 0.54);
    const frontDiyo = buildSculptedPadmaDiyoLamp(mats, {
      scale: 0.86,
      flameHeight: 0.125,
      haloScale: 0.42,
    });
    frontDiyo.position.set(sx, courtyardY + 0.682, newelZ + 0.56);
    stairGroup.add(bracketUnder, lampBracket, frontDiyo);

    if (side === 3) {
      // Western Main Ceremonial Entrance: Guardian Simha Stone Lion atop low carved lotus cushion collar
      const simhaCollar = buildSimhaNewelLotusCollar(mats);
      simhaCollar.position.set(sx, courtyardY + 0.70, newelZ - 0.02);
      const simha = buildDetailedGateSimhaLion(mats);
      simha.scale.setScalar(0.62);
      simha.position.set(sx, courtyardY + 0.732, newelZ - 0.02);
      stairGroup.add(simhaCollar, simha);
    } else {
      // North, East & South Stairways: Component 2D — Full 360-deg Padmapitha + 32-seg Purna-Kalash Pancha-Ratna
      // with 4 corner mini-Kalashes, silk tassels & draped Sayapatri marigold blossom chains
      const purnaKalash = buildPurnaKalashPanchaRatna(mats);
      purnaKalash.position.set(sx, courtyardY + 0.70, newelZ - 0.02);
      stairGroup.add(purnaKalash);
    }
  }

  return stairGroup;
}

export { buildOrnateCarvedTorana };
