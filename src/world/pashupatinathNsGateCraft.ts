import * as THREE from 'three';
import { weldLatheSeamNormals } from './janakiMandirCraft';
import { PashupatinathPbrMaterials } from './pashupatinathTextures';
import { buildCarvedTundalStrut } from './pashupatinathTempleCraft';
import {
  buildAshtamangalaRosetteMedallion,
  buildDetailedAnkhiJhyaWindow,
  buildDetailedGwakhapDiyoNiche,
  buildDetailedHangingTempleLantern,
  buildSculptedPadmaDiyoLamp,
} from './pashupatinathTempleDetails';
import {
  buildDetailedGateSimhaLion,
  buildDetailedGoldenGajur,
  buildOrnateCarvedTorana,
} from './pashupatinathWestGate';

function createUvScaledBox(
  w: number,
  h: number,
  d: number,
  tileU = 1.2,
  tileV = 1.2,
): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.getAttribute('uv');
  const norm = geo.getAttribute('normal');
  if (!uv || !norm) return geo;

  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    let su = 1;
    let sv = 1;
    if (nx > 0.5) {
      su = d / tileU;
      sv = h / tileV;
    } else if (ny > 0.5) {
      su = w / tileU;
      sv = d / tileV;
    } else {
      su = w / tileU;
      sv = h / tileV;
    }
    uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  }
  uv.needsUpdate = true;
  return geo;
}

interface RectPagodaRoofSpec {
  outerHalfX: number;
  outerHalfZ: number;
  innerHalfX: number;
  innerHalfZ: number;
  height: number;
  cornerLift: number;
  ribCount?: number;
}

function evalRectPagodaY(sNorm: number, v: number, spec: RectPagodaRoofSpec): number {
  const bellY = spec.height * (1 - Math.pow(v, 0.74));
  const cornerFactor = Math.pow(Math.abs(sNorm), 2.25) * Math.pow(v, 1.75);
  return bellY + cornerFactor * spec.cornerLift;
}

/**
 * Generates an exact watertight rectangular concave-flared Nepali pagoda roof mesh
 * with swept Kuna corner eaves and subtle standing-seam wave (zero ConeGeometry skew).
 */
function createConcaveRectPagodaRoofGeo(
  spec: RectPagodaRoofSpec,
  uSegs = 28,
  ringSegs = 10,
  yOffset = 0,
  flipWinding = false,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const ribFreq = spec.ribCount ?? 16;

  // 4 rectangular hipped trapezoids: 0=+Z (South), 1=-Z (North), 2=+X (East), 3=-X (West)
  for (let side = 0; side < 4; side++) {
    const isZSide = side < 2;
    const sign = side % 2 === 0 ? 1 : -1;
    const baseVertOffset = positions.length / 3;
    const segs = isZSide ? uSegs : Math.max(12, Math.round(uSegs * (spec.outerHalfZ / spec.outerHalfX)));

    for (let r = 0; r <= ringSegs; r++) {
      const v = r / ringSegs;
      const hx = THREE.MathUtils.lerp(spec.innerHalfX, spec.outerHalfX, v);
      const hz = THREE.MathUtils.lerp(spec.innerHalfZ, spec.outerHalfZ, v);

      for (let i = 0; i <= segs; i++) {
        const s = (i / segs) * 2 - 1;
        let wx: number;
        let wz: number;
        if (side === 0) {
          wx = s * hx;
          wz = hz;
        } else if (side === 1) {
          wx = -s * hx;
          wz = -hz;
        } else if (side === 2) {
          wx = hx;
          wz = -s * hz;
        } else {
          wx = -hx;
          wz = s * hz;
        }
        const ribWave = Math.sin((i / segs) * Math.PI * ribFreq) * 0.014 * v;
        const wy = evalRectPagodaY(s, v, spec) + ribWave + yOffset;
        positions.push(wx, wy, wz);
        uvs.push((i / segs) * (isZSide ? spec.outerHalfX : spec.outerHalfZ) * 0.65, v * 1.8);
      }
    }

    const rowStride = segs + 1;
    for (let r = 0; r < ringSegs; r++) {
      for (let i = 0; i < segs; i++) {
        const a = baseVertOffset + r * rowStride + i;
        const b = a + 1;
        const c = a + rowStride;
        const d = c + 1;
        if (flipWinding) {
          indices.push(a, b, c, b, d, c);
        } else {
          indices.push(a, c, b, b, c, d);
        }
      }
    }
  }

  // Watertight rectangular ridge cap sealing the top aperture
  const capOffset = positions.length / 3;
  const ry = spec.height + yOffset;
  positions.push(
    -spec.innerHalfX, ry, -spec.innerHalfZ,
    spec.innerHalfX, ry, -spec.innerHalfZ,
    spec.innerHalfX, ry, spec.innerHalfZ,
    -spec.innerHalfX, ry, spec.innerHalfZ,
  );
  uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
  if (flipWinding) {
    indices.push(capOffset, capOffset + 1, capOffset + 2, capOffset, capOffset + 2, capOffset + 3);
  } else {
    indices.push(capOffset, capOffset + 2, capOffset + 1, capOffset, capOffset + 3, capOffset + 2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

interface NsGateSharedGeos {
  thambaShaftGeo: THREE.BufferGeometry;
  methaWingGeo: THREE.BufferGeometry;
  kinkiniBellGeo: THREE.BufferGeometry;
  trishulSpikeGeo: THREE.BufferGeometry;
  lowerRoofGeo: THREE.BufferGeometry;
  lowerSoffitGeo: THREE.BufferGeometry;
  upperRoofGeo: THREE.BufferGeometry;
  upperSoffitGeo: THREE.BufferGeometry;
  juttaRoofGeo: THREE.BufferGeometry;
  juttaSoffitGeo: THREE.BufferGeometry;
}

let cachedNsGateGeos: NsGateSharedGeos | null = null;

const LOWER_ROOF_SPEC: RectPagodaRoofSpec = {
  outerHalfX: 5.35,
  outerHalfZ: 2.55,
  innerHalfX: 2.85,
  innerHalfZ: 0.08,
  height: 1.24,
  cornerLift: 0.24,
  ribCount: 18,
};

const UPPER_ROOF_SPEC: RectPagodaRoofSpec = {
  outerHalfX: 3.05,
  outerHalfZ: 1.68,
  innerHalfX: 1.42,
  innerHalfZ: 0.06,
  height: 0.96,
  cornerLift: 0.19,
  ribCount: 14,
};

const JUTTA_ROOF_SPEC: RectPagodaRoofSpec = {
  outerHalfX: 3.55,
  outerHalfZ: 2.65,
  innerHalfX: 1.05,
  innerHalfZ: 0.10,
  height: 1.38,
  cornerLift: 0.20,
  ribCount: 16,
};

function getNsGateSharedGeos(): NsGateSharedGeos {
  if (cachedNsGateGeos) return cachedNsGateGeos;

  const shaftPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.136, 0.045),
    new THREE.Vector2(0.110, 0.09),
    new THREE.Vector2(0.112, 0.36),
    new THREE.Vector2(0.132, 0.40),
    new THREE.Vector2(0.132, 0.54),
    new THREE.Vector2(0.104, 0.58),
    new THREE.Vector2(0.098, 0.89),
    new THREE.Vector2(0.128, 0.95),
    new THREE.Vector2(0.116, 1.0),
    new THREE.Vector2(0.0, 1.0),
  ];
  const thambaShaftGeo = weldLatheSeamNormals(new THREE.LatheGeometry(shaftPts, 20), 20);

  const wingShape = new THREE.Shape();
  wingShape.moveTo(-0.14, 0);
  wingShape.lineTo(0.14, 0);
  wingShape.lineTo(0.38, 0.13);
  wingShape.bezierCurveTo(0.44, 0.19, 0.35, 0.24, 0.26, 0.24);
  wingShape.lineTo(-0.26, 0.24);
  wingShape.bezierCurveTo(-0.35, 0.24, -0.44, 0.19, -0.38, 0.13);
  wingShape.closePath();
  const methaWingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 10,
  });
  methaWingGeo.translate(0, 0, -0.12);
  methaWingGeo.computeVertexNormals();

  const bellPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.062, 0.0),
    new THREE.Vector2(0.048, 0.03),
    new THREE.Vector2(0.038, 0.08),
    new THREE.Vector2(0.028, 0.12),
    new THREE.Vector2(0.014, 0.15),
    new THREE.Vector2(0.0, 0.16),
  ];
  const kinkiniBellGeo = weldLatheSeamNormals(new THREE.LatheGeometry(bellPts, 12), 12);

  const trishulSpikeGeo = new THREE.ConeGeometry(0.028, 0.32, 8);

  const lowerRoofGeo = createConcaveRectPagodaRoofGeo(LOWER_ROOF_SPEC, 28, 10, 0, false);
  const lowerSoffitGeo = createConcaveRectPagodaRoofGeo(LOWER_ROOF_SPEC, 28, 10, -0.075, true);
  const upperRoofGeo = createConcaveRectPagodaRoofGeo(UPPER_ROOF_SPEC, 24, 9, 0, false);
  const upperSoffitGeo = createConcaveRectPagodaRoofGeo(UPPER_ROOF_SPEC, 24, 9, -0.065, true);
  const juttaRoofGeo = createConcaveRectPagodaRoofGeo(JUTTA_ROOF_SPEC, 24, 9, 0, false);
  const juttaSoffitGeo = createConcaveRectPagodaRoofGeo(JUTTA_ROOF_SPEC, 24, 9, -0.065, true);

  cachedNsGateGeos = {
    thambaShaftGeo,
    methaWingGeo,
    kinkiniBellGeo,
    trishulSpikeGeo,
    lowerRoofGeo,
    lowerSoffitGeo,
    upperRoofGeo,
    upperSoffitGeo,
    juttaRoofGeo,
    juttaSoffitGeo,
  };
  return cachedNsGateGeos;
}

function buildGateThambaPilaster(
  height: number,
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const geos = getNsGateSharedGeos();
  const col = new THREE.Group();
  col.name = 'NsGateThambaPilaster';
  const wood = mats.carvedSalWoodMat;
  const bronze = mats.agedBronzeMat;
  const gold = mats.castGoldSculptureMat;

  const foot = new THREE.Mesh(createUvScaledBox(0.34, 0.14, 0.34, 0.8, 0.8), mats.blackBasaltMat);
  foot.position.y = 0.07;
  foot.castShadow = true;

  const cap = new THREE.Mesh(createUvScaledBox(0.29, 0.08, 0.29, 0.8, 0.8), mats.granitePlinthMat);
  cap.position.y = 0.18;

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.140, 0.016, 8, 18), bronze);
  collar.rotation.x = Math.PI * 0.5;
  collar.position.y = 0.23;

  const shaftTop = height - 0.32;
  const shaftSpan = Math.max(1.2, shaftTop - 0.22);
  const shaft = new THREE.Mesh(geos.thambaShaftGeo, wood);
  shaft.scale.set(1, shaftSpan, 1);
  shaft.position.y = 0.22;
  shaft.castShadow = true;

  const kumbha = new THREE.Mesh(createUvScaledBox(0.272, 0.30, 0.272, 0.6, 0.6), wood);
  kumbha.position.y = 0.22 + 0.46 * shaftSpan;

  const lowerKumbhaRing = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.014, 8, 18), bronze);
  lowerKumbhaRing.rotation.x = Math.PI * 0.5;
  lowerKumbhaRing.position.y = 0.22 + 0.405 * shaftSpan;

  const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.014, 8, 18), gold);
  midRing.rotation.x = Math.PI * 0.5;
  midRing.position.y = 0.22 + 0.535 * shaftSpan;

  const methaX = new THREE.Mesh(geos.methaWingGeo, wood);
  methaX.position.y = shaftTop + 0.06;
  methaX.castShadow = true;

  const methaZ = new THREE.Mesh(geos.methaWingGeo, wood);
  methaZ.rotation.y = Math.PI * 0.5;
  methaZ.scale.set(0.80, 0.90, 0.80);
  methaZ.position.y = shaftTop + 0.08;

  const abacus = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.056, 0.34), wood);
  abacus.position.y = height - 0.032;

  col.add(
    foot,
    cap,
    collar,
    shaft,
    kumbha,
    lowerKumbhaRing,
    midRing,
    methaX,
    methaZ,
    abacus,
  );
  return col;
}

function buildCircularMandalaWindow(mats: PashupatinathPbrMaterials): THREE.Group {
  const win = new THREE.Group();
  const wood = mats.carvedSalWoodMat;
  const lattice = mats.salLatticeMat;
  const bronze = mats.agedBronzeMat;
  const gold = mats.castGoldSculptureMat;

  const backDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.38, 0.05, 22),
    mats.blackBasaltMat,
  );
  backDisc.rotation.x = Math.PI * 0.5;
  backDisc.position.z = 0.02;

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.40, 0.062, 10, 26), wood);
  outerRing.position.z = 0.07;

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.028, 8, 22), wood);
  innerRing.position.z = 0.075;

  const bronzeFiligree = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.013, 8, 24), bronze);
  bronzeFiligree.position.z = 0.105;

  win.add(backDisc, outerRing, innerRing, bronzeFiligree);

  for (let i = 0; i < 4; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.60, 0.036), lattice);
    bar.rotation.z = (i * Math.PI) / 4;
    bar.position.z = 0.065;
    win.add(bar);
  }

  const rosette = buildAshtamangalaRosetteMedallion(mats, 0.98);
  rosette.position.z = 0.092;
  win.add(rosette);

  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.19, 10), gold);
  crest.position.set(0, 0.52, 0.08);
  win.add(crest);
  return win;
}

/**
 * Adds curved standing-seam ribs, crimson upturned eave tubes, rafters, and hanging Kinkini
 * wind-bells onto a rectangular concave pagoda roof built with `LOWER_ROOF_SPEC` or `UPPER_ROOF_SPEC`.
 */
function populateRectPagodaRoofDetails(
  roofGroup: THREE.Group,
  spec: RectPagodaRoofSpec,
  mats: PashupatinathPbrMaterials,
  bellCountPerLongSide: number,
): void {
  const geos = getNsGateSharedGeos();
  const up = new THREE.Vector3(0, 1, 0);

  // 1. Curved crimson upturned eave fascia tubes along all 4 sides
  const longPtsCount = 15;
  for (const sz of [-1, 1] as const) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < longPtsCount; i++) {
      const s = (i / (longPtsCount - 1)) * 2 - 1;
      pts.push(
        new THREE.Vector3(
          s * spec.outerHalfX,
          evalRectPagodaY(s, 1, spec) - 0.015,
          sz * spec.outerHalfZ,
        ),
      );
    }
    roofGroup.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.055, 6, false),
        mats.crimsonTrimMat,
      ),
    );
  }
  const shortPtsCount = 9;
  for (const sx of [-1, 1] as const) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < shortPtsCount; i++) {
      const s = (i / (shortPtsCount - 1)) * 2 - 1;
      pts.push(
        new THREE.Vector3(
          sx * spec.outerHalfX,
          evalRectPagodaY(s, 1, spec) - 0.015,
          s * spec.outerHalfZ,
        ),
      );
    }
    roofGroup.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.055, 6, false),
        mats.crimsonTrimMat,
      ),
    );
  }

  // 2. Sculpted gilded corner Kuna hip spine ribs + upturned corner dragon-scroll tips
  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      const hipPts: THREE.Vector3[] = [];
      for (let r = 0; r <= 6; r++) {
        const v = r / 6;
        const hx = THREE.MathUtils.lerp(spec.innerHalfX, spec.outerHalfX, v);
        const hz = THREE.MathUtils.lerp(spec.innerHalfZ, spec.outerHalfZ, v);
        hipPts.push(
          new THREE.Vector3(sx * hx, evalRectPagodaY(1, v, spec) + 0.032, sz * hz),
        );
      }
      roofGroup.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hipPts), 12, 0.046, 6, false),
          mats.agedBronzeMat,
        ),
      );

      const tipBall = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), mats.gildedTrimMat);
      tipBall.position.set(
        sx * (spec.outerHalfX + 0.03),
        evalRectPagodaY(1, 1, spec) + 0.04,
        sz * (spec.outerHalfZ + 0.03),
      );
      roofGroup.add(tipBall);
    }
  }

  // 3. Standing-seam terracotta ribs along front & back slopes
  const ribSpanSteps = Math.max(8, Math.floor(spec.innerHalfX * 3.6));
  for (let i = -ribSpanSteps; i <= ribSpanSteps; i++) {
    const frac = i / (ribSpanSteps + 1);
    for (const sz of [-1, 1] as const) {
      const pTop = new THREE.Vector3(
        frac * spec.innerHalfX,
        evalRectPagodaY(frac, 0.05, spec) + 0.022,
        sz * THREE.MathUtils.lerp(spec.innerHalfZ, spec.outerHalfZ, 0.05),
      );
      const pBot = new THREE.Vector3(
        frac * spec.outerHalfX,
        evalRectPagodaY(frac, 0.98, spec) + 0.022,
        sz * THREE.MathUtils.lerp(spec.innerHalfZ, spec.outerHalfZ, 0.98),
      );
      const mid = pTop.clone().add(pBot).multiplyScalar(0.5);
      const delta = pBot.clone().sub(pTop);
      const len = delta.length();
      const rib = new THREE.Mesh(
        new THREE.CylinderGeometry(0.028, 0.034, len, 6),
        mats.dachiAppaBrickMat,
      );
      rib.position.copy(mid);
      rib.quaternion.setFromUnitVectors(up, delta.normalize());
      roofGroup.add(rib);
    }
  }

  // 4. Exposed sloped Dhalin rafters underneath the soffit + Hanging Brass Kinkini Eave Bells
  const rafterCount = bellCountPerLongSide;
  for (let i = 0; i < rafterCount; i++) {
    const s = -0.88 + (i / (rafterCount - 1)) * 1.76;
    for (const sz of [-1, 1] as const) {
      const rTop = new THREE.Vector3(
        s * THREE.MathUtils.lerp(spec.innerHalfX, spec.outerHalfX, 0.18),
        evalRectPagodaY(s, 0.18, spec) - 0.11,
        sz * THREE.MathUtils.lerp(spec.innerHalfZ, spec.outerHalfZ, 0.18),
      );
      const rBot = new THREE.Vector3(
        s * THREE.MathUtils.lerp(spec.innerHalfX, spec.outerHalfX, 0.96),
        evalRectPagodaY(s, 0.96, spec) - 0.11,
        sz * THREE.MathUtils.lerp(spec.innerHalfZ, spec.outerHalfZ, 0.96),
      );
      const mid = rTop.clone().add(rBot).multiplyScalar(0.5);
      const delta = rBot.clone().sub(rTop);
      const rafter = new THREE.Mesh(
        new THREE.BoxGeometry(0.085, delta.length(), 0.085),
        mats.carvedSalWoodMat,
      );
      rafter.position.copy(mid);
      rafter.quaternion.setFromUnitVectors(up, delta.normalize());
      roofGroup.add(rafter);

      // Plumb hanging bronze Kinkini eave bell
      const bell = new THREE.Mesh(geos.kinkiniBellGeo, mats.agedBronzeMat);
      bell.position.set(
        s * spec.outerHalfX * 0.96,
        evalRectPagodaY(s, 0.96, spec) - 0.232,
        sz * (spec.outerHalfZ * 0.96),
      );
      roofGroup.add(bell);
    }
  }
}

/**
 * Replaces the old Jutta Ghar skewed ConeGeometry roof with a watertight concave rectangular
 * Nepali Jhingati pagoda roof + standing-seam ribs + crimson eave fascia + golden Kalash finial.
 */
export function buildDetailedJuttaGharRoof(
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const geos = getNsGateSharedGeos();
  const roof = new THREE.Group();
  roof.position.y = 3.05;

  const topMesh = new THREE.Mesh(geos.juttaRoofGeo, mats.jhingatiTileMat);
  topMesh.castShadow = true;
  topMesh.receiveShadow = true;

  const soffitMesh = new THREE.Mesh(geos.juttaSoffitGeo, mats.carvedSalWoodMat);
  roof.add(soffitMesh, topMesh);

  populateRectPagodaRoofDetails(roof, JUTTA_ROOF_SPEC, mats, 9);

  const ridgeBeam = new THREE.Mesh(
    createUvScaledBox(JUTTA_ROOF_SPEC.innerHalfX * 2 + 0.24, 0.16, 0.24, 0.8, 0.8),
    mats.dachiAppaBrickMat,
  );
  ridgeBeam.position.y = JUTTA_ROOF_SPEC.height + 0.06;

  const gajur = buildDetailedGoldenGajur(0.88, 0.17, mats.gildedTrimMat, mats.gateDarkWoodMat);
  gajur.position.y = JUTTA_ROOF_SPEC.height + 0.14;

  roof.add(ridgeBeam, gajur);
  return roof;
}

/**
 * Builds an ultra-detailed, two-tier Newari Dachi-Appa Brick, Basalt & Carved Sal-Wood
 * Monumental Entrance Gatehouse (Uttar Dwar & Dakshin Dwar) with:
 * - Stepped granite & basalt plinths + inlaid Chandrasila lotus threshold (walkable |x| <= 2.28m)
 * - Sculpted Simha Guardian Lions + twin Padma-Diyo brass oil-lamp pedestals
 * - Carved Thamba pilasters, winged Metha capitals, open brass-studded double temple doors
 * - Recessed Gwakhap Diyo oil-lamp niches + museum-grade Ankhi-Jhya windows on all piers
 * - Dual Repousse Gilded Toranas crowning both outer and courtyard portals
 * - Coffered timber tunnel ceiling with hanging brass oil lanterns & nighttime warm PointLight
 * - Two-tier parametric concave Jhingati Pagoda Roofs (zero skewed cones), sloped Tundal struts,
 *   hanging Kinkini wind-bells, circular Gaa-Jhya attic window, and Triple Golden Gajur Spire.
 */
export function buildDetailedNorthSouthGate(
  gz: number,
  dirSign: -1 | 1,
  courtyardY: number,
  mats: PashupatinathPbrMaterials,
  beaconLights: THREE.PointLight[],
): THREE.Group {
  const geos = getNsGateSharedGeos();
  const gate = new THREE.Group();
  gate.name = dirSign < 0 ? 'PashupatinathNorthGate' : 'PashupatinathSouthGate';
  gate.position.set(0, courtyardY, gz);

  // =========================================================================
  // 1. STEPPED GRANITE/BASALT PLINTHS, CHANDRASILA THRESHOLD & PIER CORES
  // =========================================================================
  // Flush inlaid stone threshold across 4.6m opening (nonCollidable so walking is seamless)
  const thresholdFloor = new THREE.Group();
  thresholdFloor.userData.nonCollidable = true;
  const stoneSill = new THREE.Mesh(
    createUvScaledBox(4.60, 0.020, 2.10, 1.1, 1.1),
    mats.gateCapitalStoneMat,
  );
  stoneSill.position.set(0, 0.010, 0);
  stoneSill.receiveShadow = true;

  const basaltBorder = new THREE.Mesh(
    createUvScaledBox(4.56, 0.012, 1.48, 1.0, 1.0),
    mats.blackBasaltMat,
  );
  basaltBorder.position.set(0, 0.026, 0);

  const floorMandala = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.022, 6, 24),
    mats.castGoldSculptureMat,
  );
  floorMandala.rotation.x = Math.PI * 0.5;
  floorMandala.position.set(0, 0.032, 0);
  thresholdFloor.add(stoneSill, basaltBorder, floorMandala);
  gate.add(thresholdFloor);

  for (const sx of [-1, 1] as const) {
    const pierX = sx * 3.35; // pier spans |x| in [2.30 .. 4.40], keeping |x| <= 2.30 portal open!

    // Stepped lower stone plinth base
    const plinthBase = new THREE.Mesh(
      createUvScaledBox(2.26, 0.22, 2.22, 1.0, 1.0),
      mats.granitePlinthMat,
    );
    plinthBase.position.set(pierX, 0.11, 0);
    plinthBase.castShadow = true;
    plinthBase.receiveShadow = true;

    const plinthCap = new THREE.Mesh(
      createUvScaledBox(2.18, 0.12, 2.12, 1.0, 1.0),
      mats.blackBasaltMat,
    );
    plinthCap.position.set(pierX, 0.28, 0);
    plinthCap.receiveShadow = true;

    // Main Dachi-Appa brick pier body built with corner rabbets (y = 0.34 .. 5.04)
    // so the 4 corner Thamba pilasters sit proud and unsliced in stepped masonry pockets
    const pierCoreCenter = new THREE.Mesh(
      createUvScaledBox(1.66, 4.70, 2.02, 1.1, 0.9),
      mats.dachiAppaBrickMat,
    );
    pierCoreCenter.position.set(pierX, 2.69, 0);
    pierCoreCenter.castShadow = true;
    pierCoreCenter.receiveShadow = true;

    const pierWingInner = new THREE.Mesh(
      createUvScaledBox(0.22, 4.70, 1.62, 1.1, 0.9),
      mats.dachiAppaBrickMat,
    );
    pierWingInner.position.set(sx * 2.41, 2.69, 0);
    pierWingInner.castShadow = true;
    pierWingInner.receiveShadow = true;

    const pierWingOuter = new THREE.Mesh(
      createUvScaledBox(0.22, 4.70, 1.62, 1.1, 0.9),
      mats.dachiAppaBrickMat,
    );
    pierWingOuter.position.set(sx * 4.29, 2.69, 0);
    pierWingOuter.castShadow = true;
    pierWingOuter.receiveShadow = true;

    // Side abutment shoulder bridging cleanly to the perimeter fence connector (distinct X/Y/Z bounds -> zero Z-fighting)
    const sideShoulderWall = new THREE.Mesh(
      createUvScaledBox(0.17, 2.46, 0.96, 1.0, 1.0),
      mats.dachiAppaBrickMat,
    );
    sideShoulderWall.position.set(sx * 4.455, 1.23, 0);
    sideShoulderWall.castShadow = true;
    sideShoulderWall.receiveShadow = true;
    const sideShoulderPlinth = new THREE.Mesh(
      createUvScaledBox(0.19, 0.21, 1.08, 1.0, 1.0),
      mats.granitePlinthMat,
    );
    sideShoulderPlinth.position.set(sx * 4.455, 0.105, 0);

    gate.add(
      plinthBase,
      plinthCap,
      pierCoreCenter,
      pierWingInner,
      pierWingOuter,
      sideShoulderWall,
      sideShoulderPlinth,
    );

    // Mid-height dark-soot terracotta cornice belt + carved Sal-wood belt beam
    // segmented per facade bay so they never slice through the corner Thamba pilasters
    for (const fz of [-1, 1] as const) {
      const midSootBeltFB = new THREE.Mesh(
        createUvScaledBox(1.56, 0.11, 0.06, 1.0, 0.6),
        mats.dachiAppaSootMat,
      );
      midSootBeltFB.position.set(pierX, 1.72, fz * 1.035);

      const midWoodBeltFB = new THREE.Mesh(
        createUvScaledBox(1.58, 0.12, 0.08, 1.0, 0.5),
        mats.carvedSalWoodMat,
      );
      midWoodBeltFB.position.set(pierX, 1.835, fz * 1.045);
      gate.add(midSootBeltFB, midWoodBeltFB);
    }

    const midSootBeltOut = new THREE.Mesh(
      createUvScaledBox(0.06, 0.11, 1.50, 1.0, 0.6),
      mats.dachiAppaSootMat,
    );
    midSootBeltOut.position.set(sx * 4.425, 1.72, 0);

    const midWoodBeltOut = new THREE.Mesh(
      createUvScaledBox(0.08, 0.12, 1.52, 1.0, 0.5),
      mats.carvedSalWoodMat,
    );
    midWoodBeltOut.position.set(sx * 4.435, 1.835, 0);
    gate.add(midSootBeltOut, midWoodBeltOut);

    // 4 Carved Corner Thamba Pilasters seated cleanly inside the masonry corner rabbets
    for (const cxOff of [-0.89, 0.89]) {
      for (const czOff of [-0.87, 0.87]) {
        const pil = buildGateThambaPilaster(4.70, mats);
        pil.position.set(pierX + cxOff, 0.34, czOff);
        gate.add(pil);
      }
    }

    // Front (approach) & Rear (courtyard) Pier Facade Details:
    // Lower Gwakhap Diyo oil-lamp niche + Middle 3D Ankhi-Jhya Window + Upper Brass Medallion
    for (const fz of [-1, 1] as const) {
      const faceZ = fz * 1.02;
      const rotY = fz < 0 ? Math.PI : 0;

      // Recessed carved brick dado surround
      const dadoPanel = new THREE.Mesh(
        createUvScaledBox(1.36, 1.08, 0.04, 0.9, 0.9),
        mats.dachiAppaSootMat,
      );
      dadoPanel.position.set(pierX, 0.98, faceZ);
      gate.add(dadoPanel);

      const gwakhap = buildDetailedGwakhapDiyoNiche(mats);
      gwakhap.scale.setScalar(0.76);
      gwakhap.rotation.y = rotY;
      gwakhap.position.set(pierX, 0.96, faceZ + fz * 0.02);
      gate.add(gwakhap);

      // Museum-grade 3D Carved Ankhi-Jhya Lattice Window
      const ankhiWin = buildDetailedAnkhiJhyaWindow(mats);
      ankhiWin.scale.setScalar(0.68);
      ankhiWin.rotation.y = rotY;
      ankhiWin.position.set(pierX, 2.86, faceZ + fz * 0.02);
      gate.add(ankhiWin);

      // Upper Ashtamangala Lotus Rosette Plaque framed under cornice
      const upperPlaque = new THREE.Mesh(
        createUvScaledBox(0.84, 0.44, 0.06, 0.7, 0.7),
        mats.carvedSalWoodMat,
      );
      upperPlaque.position.set(pierX, 4.32, faceZ + fz * 0.015);
      const upperRosette = buildAshtamangalaRosetteMedallion(mats, 1.05);
      upperRosette.rotation.y = rotY;
      upperRosette.position.set(pierX, 4.32, faceZ + fz * 0.055);
      gate.add(upperPlaque, upperRosette);
    }

    // Inner Passageway Wall Wainscoting (facing inward toward x=0 at x = sx * 2.29)
    const wallInnerX = sx * 2.29;
    const inDir = -sx;
    const inRotY = inDir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;

    const innerSill = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.10, 1.52),
      mats.carvedSalWoodMat,
    );
    innerSill.position.set(wallInnerX + inDir * 0.015, 0.39, 0);

    const innerBelt = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.12, 1.54),
      mats.carvedSalWoodMat,
    );
    innerBelt.position.set(wallInnerX + inDir * 0.02, 1.48, 0);

    const innerBrickDado = new THREE.Mesh(
      createUvScaledBox(0.04, 0.98, 1.44, 0.8, 0.8),
      mats.dachiAppaSootMat,
    );
    innerBrickDado.position.set(wallInnerX + inDir * 0.01, 0.94, 0);
    gate.add(innerSill, innerBelt, innerBrickDado);

    for (const rz of [-0.44, 0.44]) {
      const ros = buildAshtamangalaRosetteMedallion(mats, 0.92);
      ros.rotation.y = inRotY;
      ros.position.set(wallInnerX + inDir * 0.036, 0.94, rz);
      gate.add(ros);
    }

    // Open Double-Leaf Brass-Studded Carved Wooden Temple Doors folded neatly against inner walls
    // (sits at |x| = 2.18..2.26 so |x| <= 2.12 stays completely unobstructed!)
    for (const dz of [-0.43, 0.43]) {
      const doorLeaf = new THREE.Mesh(
        createUvScaledBox(0.075, 3.12, 0.72, 0.7, 0.9),
        mats.carvedSalWoodMat,
      );
      doorLeaf.position.set(sx * 2.21, 1.78, dz);
      doorLeaf.castShadow = true;
      gate.add(doorLeaf);

      // 3 x 5 rows of gilded brass lotus boss studs on exposed door face
      for (const py of [0.65, 1.22, 1.78, 2.34, 2.90]) {
        for (const pzOff of [-0.18, 0, 0.18]) {
          const boss = new THREE.Mesh(
            new THREE.SphereGeometry(0.032, 8, 6),
            mats.castGoldSculptureMat,
          );
          boss.scale.set(0.55, 1, 1);
          boss.position.set(sx * 2.17, py, dz + pzOff);
          gate.add(boss);
        }
      }
      // Bronze lion-ring knocker
      const knocker = new THREE.Mesh(
        new THREE.TorusGeometry(0.075, 0.015, 6, 14),
        mats.agedBronzeMat,
      );
      knocker.rotation.y = Math.PI * 0.5;
      knocker.position.set(sx * 2.165, 1.52, dz);
      gate.add(knocker);
    }

    // =========================================================================
    // 2. SCULPTED GUARDIAN SIMHA LION & PADMA-DIYO OIL LAMP ON APPROACH FLANK
    // =========================================================================
    const simha = buildDetailedGateSimhaLion(mats);
    simha.scale.setScalar(0.84);
    simha.rotation.y = dirSign > 0 ? 0 : Math.PI;
    simha.position.set(sx * 3.10, 0, dirSign * 1.72);
    gate.add(simha);

    // Carved stone Padma-Diyo pedestal beside portal jamb
    const diyoPed = new THREE.Mesh(
      createUvScaledBox(0.40, 0.52, 0.40, 0.7, 0.7),
      mats.granitePlinthMat,
    );
    diyoPed.position.set(sx * 2.48, 0.26, dirSign * 1.44);
    diyoPed.castShadow = true;
    const diyoLamp = buildSculptedPadmaDiyoLamp(mats, {
      scale: 0.92,
      flameHeight: 0.14,
      flameRadius: 0.026,
      haloScale: 0.44,
    });
    diyoLamp.position.set(sx * 2.48, 0.52, dirSign * 1.44);
    gate.add(diyoPed, diyoLamp);
  }

  // =========================================================================
  // 3. PORTAL ARCHWAY LINTEL, COFFERED PASSAGEWAY CEILING & DUAL TORANAS
  // =========================================================================
  // Heavy carved portal lintel beam spanning [-2.32 .. +2.32] cleanly clear of inner corner pilasters
  const portalLintel = new THREE.Mesh(
    createUvScaledBox(4.64, 0.26, 2.16, 1.0, 0.6),
    mats.carvedSalWoodMat,
  );
  portalLintel.position.set(0, 3.57, 0);
  portalLintel.castShadow = true;

  // Coffered timber ceiling bay cleanly framing central Ashtamangala lotus medallion (zero center beam overlap!)
  const ceilingSlab = new THREE.Mesh(
    createUvScaledBox(4.56, 0.12, 1.98, 1.0, 1.0),
    mats.carvedSalWoodMat,
  );
  ceilingSlab.position.set(0, 3.42, 0);
  gate.add(portalLintel, ceilingSlab);

  for (const bx of [-1.85, -0.82, 0.82, 1.85]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 1.94), mats.carvedSalWoodMat);
    beam.position.set(bx, 3.32, 0);
    gate.add(beam);
  }
  for (const bz of [-0.74, 0.74]) {
    const tieBeam = new THREE.Mesh(new THREE.BoxGeometry(3.70, 0.10, 0.12), mats.carvedSalWoodMat);
    tieBeam.position.set(0, 3.322, bz);
    gate.add(tieBeam);
  }

  // Sculpted Multi-Tier Ashtamangala Ceiling Mandala Medallion inside unobstructed central coffer bay
  const ceilingMandala = new THREE.Group();
  ceilingMandala.position.set(0, 3.35, 0);
  const mandalaWoodRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.042, 8, 28),
    mats.carvedSalWoodMat,
  );
  mandalaWoodRing.rotation.x = Math.PI * 0.5;
  const mandalaBronzeRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.022, 8, 24),
    mats.agedBronzeMat,
  );
  mandalaBronzeRing.rotation.x = Math.PI * 0.5;
  mandalaBronzeRing.position.y = -0.014;
  const mandalaInnerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.016, 8, 20),
    mats.castGoldSculptureMat,
  );
  mandalaInnerRing.rotation.x = Math.PI * 0.5;
  mandalaInnerRing.position.y = -0.022;
  const mandalaDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.54, 0.54, 0.024, 24),
    mats.carvedSalWoodMat,
  );
  mandalaDisc.position.y = 0.004;
  const mandalaBoss = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.055, 0.065, 16),
    mats.gildedTrimMat,
  );
  mandalaBoss.position.y = -0.032;
  ceilingMandala.add(mandalaDisc, mandalaWoodRing, mandalaBronzeRing, mandalaInnerRing, mandalaBoss);

  const ceilingPetalGeo = new THREE.SphereGeometry(0.068, 8, 6);
  ceilingPetalGeo.scale(0.65, 0.35, 1.55);
  for (let p = 0; p < 12; p++) {
    const a = (p / 12) * Math.PI * 2;
    const petal = new THREE.Mesh(
      ceilingPetalGeo,
      p % 2 === 0 ? mats.castGoldSculptureMat : mats.agedBronzeMat,
    );
    petal.position.set(Math.sin(a) * 0.33, -0.016, Math.cos(a) * 0.33);
    petal.rotation.y = a;
    ceilingMandala.add(petal);
  }
  gate.add(ceilingMandala);

  // Museum-grade Hanging Brass Temple Chandelier (Diyo-Jharna) + Warm Flickering PointLight
  const ceilingLantern = buildDetailedHangingTempleLantern(0.22, mats, { scale: 1.08 });
  ceilingLantern.position.set(0, 3.29, 0);
  gate.add(ceilingLantern);

  const gateLight = new THREE.PointLight(0xffb454, 1.65, 13.5, 1.55);
  gateLight.position.set(0, 2.75, 0);
  gateLight.userData.warmFlicker = true;
  gateLight.userData.flickerAmp = 0.09;
  gateLight.userData.intensityScale = 1.45;
  gate.add(gateLight);
  beaconLights.push(gateLight);

  // Dual Repousse Gilded & Bronze Newari Toranas crowning Outer & Courtyard Portals
  for (const fz of [-1, 1] as const) {
    const torana = buildOrnateCarvedTorana(mats);
    torana.scale.set(1.04, 0.96, 1.0);
    torana.rotation.y = fz < 0 ? Math.PI : 0;
    torana.position.set(0, 3.74, fz * 1.05);
    gate.add(torana);
  }

  // =========================================================================
  // 4. CENTRAL OVERWALL, SURYA/CHANDRA PLAQUES & ENTABLATURE CORNICE
  // =========================================================================
  const overwall = new THREE.Mesh(
    createUvScaledBox(4.60, 1.38, 1.96, 1.1, 0.9),
    mats.dachiAppaBrickMat,
  );
  overwall.position.set(0, 4.35, 0);
  overwall.castShadow = true;
  gate.add(overwall);

  // Twin gilded Surya & Chandra medallions flanking the upper central portal frieze
  for (const fz of [-1, 1] as const) {
    const rotY = fz < 0 ? Math.PI : 0;
    for (const sx of [-1.72, 1.72]) {
      const med = buildAshtamangalaRosetteMedallion(mats, 1.15);
      med.rotation.y = rotY;
      med.position.set(sx, 4.54, fz * 1.04);
      gate.add(med);
    }
  }

  // Continuous Lower Architrave Cornice + 24 Carved Dentil Corbel Pegs (y = 5.03 .. 5.26)
  const mainCornice = new THREE.Mesh(
    createUvScaledBox(9.10, 0.23, 2.26, 1.0, 0.6),
    mats.carvedSalWoodMat,
  );
  mainCornice.position.set(0, 5.145, 0);
  mainCornice.castShadow = true;
  gate.add(mainCornice);

  for (let di = -14; di <= 14; di++) {
    const dentil = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 2.40), mats.carvedSalWoodMat);
    dentil.position.set(di * 0.30, 5.04, 0);
    gate.add(dentil);
  }

  // =========================================================================
  // 5. LOWER CONCAVE-FLARED JHINGATI PAGODA ROOF + ATTIC NECK + TUNDAL STRUTS
  // =========================================================================
  // Attic clerestory brick & timber neck strictly recessed inside the 10.7m x 5.1m lower roof!
  const lowerAttic = new THREE.Mesh(
    createUvScaledBox(6.80, 0.72, 1.70, 1.0, 0.8),
    mats.dachiAppaBrickMat,
  );
  lowerAttic.position.set(0, 5.56, 0);
  lowerAttic.castShadow = true;
  gate.add(lowerAttic);

  const lowerRoofPivotY = 5.32;
  const lowerRoofGroup = new THREE.Group();
  lowerRoofGroup.position.set(0, lowerRoofPivotY, 0);
  const lowerRoofMesh = new THREE.Mesh(geos.lowerRoofGeo, mats.jhingatiTileMat);
  lowerRoofMesh.castShadow = true;
  lowerRoofMesh.receiveShadow = true;
  const lowerSoffitMesh = new THREE.Mesh(geos.lowerSoffitGeo, mats.carvedSalWoodMat);
  lowerRoofGroup.add(lowerSoffitMesh, lowerRoofMesh);
  populateRectPagodaRoofDetails(lowerRoofGroup, LOWER_ROOF_SPEC, mats, 13);
  gate.add(lowerRoofGroup);

  // 8 Lower Sloped Tundal Struts strictly flanking the brick piers (zero obstruction over central Torana or corner pilasters!)
  for (const sx of [-4.02, -2.68, 2.68, 4.02]) {
    const sNorm = sx / LOWER_ROOF_SPEC.outerHalfX;
    for (const sz of [-1, 1] as const) {
      const ay = 4.34;
      const az = sz * 1.02;
      const bz = sz * 1.94;
      const vAtB = THREE.MathUtils.clamp(
        (Math.abs(bz) - LOWER_ROOF_SPEC.innerHalfZ) /
          (LOWER_ROOF_SPEC.outerHalfZ - LOWER_ROOF_SPEC.innerHalfZ),
        0,
        1,
      );
      const by = lowerRoofPivotY + evalRectPagodaY(sNorm, vAtB, LOWER_ROOF_SPEC) - 0.10;
      const dz = bz - az;
      const dy = by - ay;
      const targetLen = Math.hypot(dz, dy);
      const angle = Math.atan2(Math.abs(dz), dy);

      const strut = buildCarvedTundalStrut(1.12, false, mats);
      strut.scale.setScalar(targetLen / 1.15);
      strut.position.set(sx, (ay + by) * 0.5, (az + bz) * 0.5);
      strut.rotation.order = 'YXZ';
      strut.rotation.y = sz < 0 ? Math.PI : 0;
      strut.rotation.x = angle;
      gate.add(strut);
    }
  }

  // =========================================================================
  // 6. UPPER SECOND-TIER SHIKHARA PAVILION, GAA-JHYA MANDALA & TRIPLE GAJUR
  // =========================================================================
  const upperPlinth = new THREE.Mesh(
    createUvScaledBox(4.36, 0.16, 1.66, 1.0, 0.8),
    mats.carvedSalWoodMat,
  );
  upperPlinth.position.set(0, 6.48, 0);

  const upperCore = new THREE.Mesh(
    createUvScaledBox(4.06, 1.12, 1.44, 1.2, 1.2),
    mats.whitePlasterMat,
  );
  upperCore.position.set(0, 7.12, 0);
  upperCore.castShadow = true;

  const upperBrickDado = new THREE.Mesh(
    createUvScaledBox(4.12, 0.36, 1.50, 1.0, 0.8),
    mats.dachiAppaBrickMat,
  );
  upperBrickDado.position.set(0, 6.74, 0);

  const upperCornice = new THREE.Mesh(
    createUvScaledBox(4.32, 0.18, 1.64, 1.0, 0.6),
    mats.carvedSalWoodMat,
  );
  upperCornice.position.set(0, 7.68, 0);
  gate.add(upperPlinth, upperCore, upperBrickDado, upperCornice);

  // Corner & intermediate bay Sal-wood pilasters framing the white-wall mandala & side lattice windows
  for (const sx of [-1.88, -0.68, 0.68, 1.88]) {
    const isCorner = Math.abs(sx) > 1.5;
    for (const sz of [-0.66, 0.66]) {
      const uPil = new THREE.Mesh(
        createUvScaledBox(isCorner ? 0.20 : 0.13, 1.08, isCorner ? 0.20 : 0.16, 0.7, 1.0),
        mats.carvedSalWoodMat,
      );
      uPil.position.set(sx, 7.12, sz);
      gate.add(uPil);
    }
  }
  for (const fz of [-1, 1] as const) {
    const rotY = fz < 0 ? Math.PI : 0;
    const mandalaWin = buildCircularMandalaWindow(mats);
    mandalaWin.rotation.y = rotY;
    mandalaWin.position.set(0, 7.16, fz * 0.73);
    gate.add(mandalaWin);

    for (const wx of [-1.26, 1.26]) {
      const miniLatticeFrame = new THREE.Mesh(
        createUvScaledBox(0.68, 0.64, 0.08, 0.6, 0.6),
        mats.carvedSalWoodMat,
      );
      miniLatticeFrame.position.set(wx, 7.16, fz * 0.74);
      const miniLattice = new THREE.Mesh(
        new THREE.BoxGeometry(0.52, 0.48, 0.04),
        mats.salLatticeMat,
      );
      miniLattice.position.set(wx, 7.16, fz * 0.765);
      const miniBoss = buildAshtamangalaRosetteMedallion(mats, 0.72);
      miniBoss.rotation.y = rotY;
      miniBoss.position.set(wx, 7.16, fz * 0.79);
      gate.add(miniLatticeFrame, miniLattice, miniBoss);
    }
  }

  // Upper Concave-Flared Pagoda Roof + Flanking Upper Tundal Struts (zero middle strut blocking white-wall mandala!)
  const upperRoofPivotY = 7.64;
  const upperRoofGroup = new THREE.Group();
  upperRoofGroup.position.set(0, upperRoofPivotY, 0);
  const upperRoofMesh = new THREE.Mesh(geos.upperRoofGeo, mats.jhingatiTileMat);
  upperRoofMesh.castShadow = true;
  upperRoofMesh.receiveShadow = true;
  const upperSoffitMesh = new THREE.Mesh(geos.upperSoffitGeo, mats.carvedSalWoodMat);
  upperRoofGroup.add(upperSoffitMesh, upperRoofMesh);
  populateRectPagodaRoofDetails(upperRoofGroup, UPPER_ROOF_SPEC, mats, 7);
  gate.add(upperRoofGroup);

  for (const sx of [-1.88, -0.68, 0.68, 1.88]) {
    const sNorm = sx / UPPER_ROOF_SPEC.outerHalfX;
    for (const sz of [-1, 1] as const) {
      const ay = 7.00;
      const az = sz * 0.72;
      const bz = sz * 1.32;
      const vAtB = THREE.MathUtils.clamp(
        (Math.abs(bz) - UPPER_ROOF_SPEC.innerHalfZ) /
          (UPPER_ROOF_SPEC.outerHalfZ - UPPER_ROOF_SPEC.innerHalfZ),
        0,
        1,
      );
      const by = upperRoofPivotY + evalRectPagodaY(sNorm, vAtB, UPPER_ROOF_SPEC) - 0.08;
      const dz = bz - az;
      const dy = by - ay;
      const targetLen = Math.hypot(dz, dy);

      const uStrut = buildCarvedTundalStrut(0.95, false, mats);
      uStrut.scale.setScalar(targetLen / 1.0);
      uStrut.position.set(sx, (ay + by) * 0.5, (az + bz) * 0.5);
      uStrut.rotation.order = 'YXZ';
      uStrut.rotation.y = sz < 0 ? Math.PI : 0;
      uStrut.rotation.x = Math.atan2(Math.abs(dz), dy);
      gate.add(uStrut);
    }
  }

  // Horizontal Terracotta Ridge Coping Beam + Triple Golden Gajur Spire + Trishul Crest
  const ridgeBaseY = upperRoofPivotY + UPPER_ROOF_SPEC.height;
  const ridgeBeam = new THREE.Mesh(
    createUvScaledBox(UPPER_ROOF_SPEC.innerHalfX * 2 + 0.28, 0.20, 0.30, 0.8, 0.5),
    mats.dachiAppaBrickMat,
  );
  ridgeBeam.position.set(0, ridgeBaseY + 0.06, 0);

  const ridgeGoldCap = new THREE.Mesh(
    createUvScaledBox(UPPER_ROOF_SPEC.innerHalfX * 2 + 0.16, 0.08, 0.22, 0.8, 0.5),
    mats.gildedTrimMat,
  );
  ridgeGoldCap.position.set(0, ridgeBaseY + 0.18, 0);
  gate.add(ridgeBeam, ridgeGoldCap);

  const centerGajur = buildDetailedGoldenGajur(
    1.45,
    0.24,
    mats.gildedTrimMat,
    mats.carvedSalWoodMat,
  );
  centerGajur.position.set(0, ridgeBaseY + 0.22, 0);
  gate.add(centerGajur);

  for (const gx of [-1.05, 1.05]) {
    const sideGajur = buildDetailedGoldenGajur(
      0.92,
      0.16,
      mats.gildedTrimMat,
      mats.carvedSalWoodMat,
    );
    sideGajur.position.set(gx, ridgeBaseY + 0.21, 0);
    gate.add(sideGajur);
  }

  // Ornate Gilded Trishul trident crowning the central Kalash
  const trishulCross = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.016, 6, 14, Math.PI),
    mats.castGoldSculptureMat,
  );
  trishulCross.rotation.z = Math.PI;
  trishulCross.position.set(0, ridgeBaseY + 1.69, 0);
  const trishulCenter = new THREE.Mesh(geos.trishulSpikeGeo, mats.castGoldSculptureMat);
  trishulCenter.position.set(0, ridgeBaseY + 1.74, 0);
  gate.add(trishulCross, trishulCenter);

  for (const sx of [-1, 1] as const) {
    const sideProng = new THREE.Mesh(
      new THREE.ConeGeometry(0.018, 0.22, 6),
      mats.castGoldSculptureMat,
    );
    sideProng.position.set(sx * 0.115, ridgeBaseY + 1.78, 0);
    sideProng.rotation.z = -sx * 0.12;
    gate.add(sideProng);
  }

  return gate;
}
