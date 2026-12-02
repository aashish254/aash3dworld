import * as THREE from 'three';
import {
  createDetailedBrassSukundaDiyo,
  createDetailedGajurSpire,
  createRealisticDiyoFireRig,
  getConcaveGheeMeniscusGeo,
} from './janakiMandirCraft';
import { createMarigoldFloretGeometry } from './mayaDeviSculptureGeo';
import {
  PIGEON_FLOCK_STARTLE_RADIUS,
  PigeonBehaviorState,
  PigeonFlockCoordinator,
  PigeonNestSite,
  PigeonSpatialCooTrigger,
  PigeonSpatialSoundEmitter,
  PigeonSpatialWingFlapTrigger,
  createPigeonBehaviorState,
  stepPigeonBehavior,
  triggerPigeonNesting,
} from './pigeonBehavior';
import { PashupatinathPbrMaterials } from './pashupatinathTextures';
import {
  type BirdNestSoundEvent,
  type ChautaraTreeBuild,
  buildHyperDetailedBirdNest,
} from './pashupatinathNatureCraft';

/**
 * Creates a smooth concave bell-curved Newari tiered pagoda roof geometry
 * with subtle radial tile ridges and upturned corner eaves (zero flat cone faces).
 */
function buildConcavePagodaRoofGeo(
  width: number,
  topWidth: number,
  height: number,
  cornerLift = 0.16,
  segsPerSide = 8,
): THREE.BufferGeometry {
  const halfB = width * 0.5;
  const halfT = topWidth * 0.5;
  const rings = 7;
  const ringVerts = segsPerSide * 4;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r <= rings; r++) {
    const v = r / rings; // 0 = bottom eave, 1 = top ridge
    const half = THREE.MathUtils.lerp(halfB, halfT, v);
    // Concave Newari sag: steeper near top, flaring gracefully out at eave
    const baseY = height * (1 - Math.pow(1 - v, 1.38));

    for (let s = 0; s < 4; s++) {
      for (let i = 0; i < segsPerSide; i++) {
        const t = i / segsPerSide; // 0..1 along edge
        let x = 0;
        let z = 0;
        if (s === 0) {
          x = THREE.MathUtils.lerp(-half, half, t);
          z = half;
        } else if (s === 1) {
          x = half;
          z = THREE.MathUtils.lerp(half, -half, t);
        } else if (s === 2) {
          x = THREE.MathUtils.lerp(half, -half, t);
          z = -half;
        } else {
          x = -half;
          z = THREE.MathUtils.lerp(-half, half, t);
        }
        // Subtle upturned corner wingtips at outer eave corners
        const edgeDist = Math.abs(t * 2 - 1); // 1 at corners, 0 at edge center
        const lift = Math.pow(edgeDist, 2.2) * cornerLift * (1 - v) * (1 - v * 0.5);
        const rib = Math.sin(t * Math.PI * segsPerSide) * 0.012 * (1 - v * 0.7);
        positions.push(x, baseY + lift + rib, z);
        uvs.push(t * 4.0, v * 2.4);
      }
    }
  }

  for (let r = 0; r < rings; r++) {
    const rowA = r * ringVerts;
    const rowB = (r + 1) * ringVerts;
    for (let k = 0; k < ringVerts; k++) {
      const next = (k + 1) % ringVerts;
      const a = rowA + k;
      const b = rowA + next;
      const c = rowB + next;
      const d = rowB + k;
      // Outer shell CCW outward
      indices.push(a, b, c);
      indices.push(a, c, d);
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
 * Samples local surface Y (relative to roof group origin) of a Ghanta roof tier.
 */
function sampleGhantaPagodaRoofY(
  uCoord: number,
  distFromCenter: number,
  width: number,
  topWidth: number,
  height: number,
  cornerLift: number,
): number {
  const halfB = width * 0.5;
  const halfT = topWidth * 0.5;
  const v = THREE.MathUtils.clamp((halfB - distFromCenter) / Math.max(0.01, halfB - halfT), 0, 1);
  const half = THREE.MathUtils.lerp(halfB, halfT, v);
  const edgeDist = THREE.MathUtils.clamp(Math.abs(uCoord) / Math.max(0.01, half), 0, 1);
  const baseY = height * (1 - Math.pow(1 - v, 1.38));
  const lift = Math.pow(edgeDist, 2.2) * cornerLift * (1 - v) * (1 - v * 0.5);
  return baseY + lift;
}

/**
 * Generates a downward-facing dark Sal-wood soffit shell + closed vertical/beveled
 * eave fascia border matching `buildConcavePagodaRoofGeo` with zero open perimeter gaps.
 */
function buildConcavePagodaSoffitAndFasciaGeo(
  width: number,
  topWidth: number,
  height: number,
  cornerLift = 0.16,
  soffitDrop = 0.055,
  segsPerSide = 12,
): THREE.BufferGeometry {
  const halfB = width * 0.5;
  const halfT = topWidth * 0.5;
  const rings = 7;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let s = 0; s < 4; s++) {
    const pushSideVert = (uRatio: number, halfSpan: number, y: number, uvX: number, uvY: number) => {
      let x = 0;
      let z = 0;
      const t = (uRatio + 1) * 0.5;
      if (s === 0) {
        x = THREE.MathUtils.lerp(-halfSpan, halfSpan, t);
        z = halfSpan;
      } else if (s === 1) {
        x = halfSpan;
        z = THREE.MathUtils.lerp(halfSpan, -halfSpan, t);
      } else if (s === 2) {
        x = THREE.MathUtils.lerp(halfSpan, -halfSpan, t);
        z = -halfSpan;
      } else {
        x = -halfSpan;
        z = THREE.MathUtils.lerp(-halfSpan, halfSpan, t);
      }
      positions.push(x, y, z);
      uvs.push(uvX, uvY);
    };

    const soffitBase = positions.length / 3;
    const rowStride = segsPerSide + 1;
    for (let r = 0; r <= rings; r++) {
      const v = r / rings;
      const half = THREE.MathUtils.lerp(halfB - 0.018, halfT, v);
      const baseY = height * (1 - Math.pow(1 - v, 1.38));
      for (let i = 0; i <= segsPerSide; i++) {
        const uRatio = (i / segsPerSide) * 2 - 1;
        const lift = Math.pow(Math.abs(uRatio), 2.2) * cornerLift * (1 - v) * (1 - v * 0.5);
        pushSideVert(uRatio, half, baseY + lift - soffitDrop, (i / segsPerSide) * 4.0, v * 2.4);
      }
    }
    for (let r = 0; r < rings; r++) {
      for (let i = 0; i < segsPerSide; i++) {
        const a = soffitBase + r * rowStride + i;
        const b = a + 1;
        const c = a + rowStride + 1;
        const d = a + rowStride;
        // Downward-inward normals (-Y, -Z)
        indices.push(a, c, b, a, d, c);
      }
    }

    // Closed outer eave fascia border along r = 0 (top inside roof eave -> bottom lip -> soffit outer edge)
    const fasciaBase = positions.length / 3;
    for (let i = 0; i <= segsPerSide; i++) {
      const uRatio = (i / segsPerSide) * 2 - 1;
      const lift = Math.pow(Math.abs(uRatio), 2.2) * cornerLift;
      const uvX = (i / segsPerSide) * 4.0;
      pushSideVert(uRatio, halfB - 0.002, lift + 0.018, uvX, 0.0);
      pushSideVert(uRatio, halfB - 0.002, lift - soffitDrop - 0.016, uvX, 0.5);
      pushSideVert(uRatio, halfB - 0.018, lift - soffitDrop, uvX, 1.0);
    }
    for (let i = 0; i < segsPerSide; i++) {
      const i0 = fasciaBase + i * 3;
      const i1 = fasciaBase + (i + 1) * 3;
      // Outer fascia face
      indices.push(i0, i0 + 1, i1, i0 + 1, i1 + 1, i1);
      // Bottom fascia drip bevel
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
 * Generates continuous curved Dhalin timber rafters under a Ghanta pagoda soffit
 * anchored seamlessly from inner wall/hip valley out to the eave fascia.
 */
function buildSlopedGhantaRaftersGeo(params: {
  width: number;
  topWidth: number;
  height: number;
  cornerLift: number;
  soffitDrop: number;
  wallZ: number;
  rafterCountPerSide: number;
  uMax: number;
  rafterWidth: number;
  rafterDepth: number;
}): THREE.BufferGeometry {
  const {
    width,
    topWidth,
    height,
    cornerLift,
    soffitDrop,
    wallZ,
    rafterCountPerSide,
    uMax,
    rafterWidth,
    rafterDepth,
  } = params;
  const halfB = width * 0.5;
  const hw = rafterWidth * 0.5;
  const segs = 6;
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
      const zStart = Math.max(wallZ - 0.06, Math.abs(uCoord) + 0.14);
      const zEnd = halfB - 0.05;
      if (zEnd - zStart < 0.16) continue;

      const baseIdx = positions.length / 3;
      for (let k = 0; k <= segs; k++) {
        const t = k / segs;
        const z = THREE.MathUtils.lerp(zStart, zEnd, t);
        const roofY = sampleGhantaPagodaRoofY(uCoord, z, width, topWidth, height, cornerLift);
        const soffitY = roofY - soffitDrop;
        const yTop = soffitY + 0.015;
        const yBot = soffitY - rafterDepth;
        pushVert(uCoord - hw, yBot, z, 0, t);
        pushVert(uCoord + hw, yBot, z, 0.33, t);
        pushVert(uCoord + hw, yTop, z, 0.66, t);
        pushVert(uCoord - hw, yTop, z, 1, t);
      }
      for (let k = 0; k < segs; k++) {
        const r0 = baseIdx + k * 4;
        const r1 = baseIdx + (k + 1) * 4;
        indices.push(r0 + 0, r0 + 1, r1 + 0, r0 + 1, r1 + 1, r1 + 0);
        indices.push(r0 + 1, r0 + 2, r1 + 1, r0 + 2, r1 + 2, r1 + 1);
        indices.push(r0 + 2, r0 + 3, r1 + 2, r0 + 3, r1 + 3, r1 + 2);
        indices.push(r0 + 3, r0 + 0, r1 + 3, r0 + 0, r1 + 0, r1 + 3);
      }
      const endR = baseIdx + segs * 4;
      indices.push(endR + 0, endR + 3, endR + 1, endR + 1, endR + 3, endR + 2);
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
 * Builds a traditional Nepali carved S-curved Newari roof strut (Tundal) via ExtrudeGeometry.
 */
function buildNewariTundalStrutGeo(length: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.065, 0);
  shape.lineTo(0.065, 0);
  shape.bezierCurveTo(0.085, length * 0.25, 0.035, length * 0.45, 0.075, length * 0.68);
  shape.bezierCurveTo(0.105, length * 0.85, 0.07, length * 0.96, 0.055, length);
  shape.lineTo(-0.055, length);
  shape.bezierCurveTo(-0.075, length * 0.84, -0.025, length * 0.62, -0.068, length * 0.36);
  shape.bezierCurveTo(-0.09, length * 0.18, -0.075, length * 0.06, -0.065, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.translate(0, 0, -0.055);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a carved stone lotus petal for column shoes, floor mandalas & shrine crowns.
 */
function buildCarvedStoneLotusPetalGeo(width = 0.14, length = 0.24, depth = 0.026): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(width * 0.56, length * 0.16, width * 0.62, length * 0.58, width * 0.30, length * 0.82);
  s.quadraticCurveTo(width * 0.10, length * 0.95, 0, length);
  s.quadraticCurveTo(-width * 0.10, length * 0.95, -width * 0.30, length * 0.82);
  s.bezierCurveTo(-width * 0.62, length * 0.58, -width * 0.56, length * 0.16, 0, 0);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.38,
    bevelSize: depth * 0.32,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -depth * 0.5);
  // Subtle upward spine crest & gentle tip curl
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = THREE.MathUtils.clamp(y / length, 0, 1);
    const spine = Math.max(0, 1 - Math.abs(x) / (width * 0.45)) * depth * 0.35 * Math.sin(t * Math.PI);
    const cup = Math.sin(t * Math.PI * 0.9) * depth * 0.4;
    pos.setZ(i, pos.getZ(i) + cup + (pos.getZ(i) > 0 ? spine : 0));
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a museum-grade 32-segment Lathe-turned Ceremonial Bronze Temple Bell (Maha-Ghanta)
 * with forged suspension shackle & chain links, lotus petal shoulder collar, raised soundbow ribs,
 * bronze clapper pendulum, and braided crimson silk pull-rope with golden tassel.
 * Preserves `userData.bellSwingPivot` and `userData.bellClapperPivot` for interactive ringing!
 */
export function buildDetailedCourtyardGhantaBell(
  bronzeMat: THREE.Material,
  goldMat: THREE.Material,
  ropeMat: THREE.Material,
): THREE.Group {
  const bellGroup = new THREE.Group();
  bellGroup.name = 'PashupatiMahaGhantaBell';
  bellGroup.userData.noMerge = true;
  bellGroup.userData.nonCollidable = true;

  // 1. Fixed overhead forged bronze suspension chain & clevis yoke (3 links)
  const linkGeo = new THREE.TorusGeometry(0.042, 0.013, 8, 16);
  for (let i = 0; i < 3; i++) {
    const link = new THREE.Mesh(linkGeo, bronzeMat);
    link.position.y = -0.055 - i * 0.068;
    link.rotation.y = (i % 2) * (Math.PI * 0.5);
    bellGroup.add(link);
  }

  // 2. Swing Pivot anchored at suspension eye
  const swingPivot = new THREE.Group();
  swingPivot.position.y = -0.23;
  swingPivot.userData.noMerge = true;
  bellGroup.userData.bellSwingPivot = swingPivot;

  // Sculpted double-scroll Garuda/Lotus crown loop atop bell
  const crownShackle = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.018, 10, 20), goldMat);
  crownShackle.position.y = 0.025;
  const crownCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.145, 0.065, 18), bronzeMat);
  crownCollar.position.y = -0.032;
  swingPivot.add(crownShackle, crownCollar);

  // 32-segment Lathe-turned bell body (inner acoustic cavity + chamfered lip + outer waisted profile)
  const bellProfile = [
    new THREE.Vector2(0.0, -0.11),
    new THREE.Vector2(0.135, -0.145),
    new THREE.Vector2(0.185, -0.34),
    new THREE.Vector2(0.24, -0.56),
    new THREE.Vector2(0.385, -0.825),
    new THREE.Vector2(0.405, -0.855),
    new THREE.Vector2(0.455, -0.855),
    new THREE.Vector2(0.475, -0.825),
    new THREE.Vector2(0.425, -0.775),
    new THREE.Vector2(0.31, -0.61),
    new THREE.Vector2(0.255, -0.42),
    new THREE.Vector2(0.228, -0.23),
    new THREE.Vector2(0.185, -0.095),
    new THREE.Vector2(0.115, -0.03),
    new THREE.Vector2(0.0, 0.0),
  ];
  const bellGeo = new THREE.LatheGeometry(bellProfile, 32);
  bellGeo.computeVertexNormals();
  const bellBody = new THREE.Mesh(bellGeo, bronzeMat);
  bellBody.position.y = -0.04;
  bellBody.castShadow = true;
  swingPivot.add(bellBody);

  // Embossed gilded bronze relief bands & lotus shoulder collar around bell exterior
  const shoulderRing = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.014, 10, 32), goldMat);
  shoulderRing.rotation.x = Math.PI * 0.5;
  shoulderRing.position.y = -0.22;

  const midBandUpper = new THREE.Mesh(new THREE.TorusGeometry(0.246, 0.013, 10, 32), goldMat);
  midBandUpper.rotation.x = Math.PI * 0.5;
  midBandUpper.position.y = -0.41;

  const midBandLower = new THREE.Mesh(new THREE.TorusGeometry(0.278, 0.013, 10, 32), goldMat);
  midBandLower.rotation.x = Math.PI * 0.5;
  midBandLower.position.y = -0.50;

  const soundbowBand = new THREE.Mesh(new THREE.TorusGeometry(0.432, 0.016, 10, 32), goldMat);
  soundbowBand.rotation.x = Math.PI * 0.5;
  soundbowBand.position.y = -0.815;

  swingPivot.add(shoulderRing, midBandUpper, midBandLower, soundbowBand);

  // 14 raised ornamental bronze lotus petals draping from bell shoulder
  const bellPetalGeo = buildCarvedStoneLotusPetalGeo(0.055, 0.11, 0.012);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const petalPivot = new THREE.Group();
    petalPivot.rotation.y = a;
    const petal = new THREE.Mesh(bellPetalGeo, goldMat);
    petal.position.set(0, -0.215, 0.214);
    petal.rotation.x = Math.PI - 0.16;
    petalPivot.add(petal);
    swingPivot.add(petalPivot);
  }

  // 8 sacred raised medallions around waist frieze
  const studGeo = new THREE.OctahedronGeometry(0.018, 1);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const stud = new THREE.Mesh(studGeo, goldMat);
    stud.position.set(Math.sin(a) * 0.262, -0.455, Math.cos(a) * 0.262);
    swingPivot.add(stud);
  }

  // 3. Inner Bronze Clapper Pendulum & Braided Crimson Silk Bell-Ringer Rope + Golden Tassel
  const clapperPivot = new THREE.Group();
  clapperPivot.position.y = -0.22;
  clapperPivot.userData.noMerge = true;
  bellGroup.userData.bellClapperPivot = clapperPivot;

  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.64, 10), bronzeMat);
  rod.position.y = -0.32;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 10), goldMat);
  ball.position.y = -0.65;
  const ropeEye = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.010, 8, 14), bronzeMat);
  ropeEye.position.y = -0.745;

  // Braided knotted crimson rope segment (beaded Lathe twist silhouette)
  const ropeKnotGeo = new THREE.SphereGeometry(0.026, 10, 8);
  ropeKnotGeo.scale(1.0, 1.35, 1.0);
  for (let k = 0; k < 10; k++) {
    const knot = new THREE.Mesh(ropeKnotGeo, ropeMat);
    knot.position.y = -0.79 - k * 0.056;
    clapperPivot.add(knot);
  }
  const handleFerrule = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.05, 12), goldMat);
  handleFerrule.position.y = -1.35;
  const tasselSkirt = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.14, 12), goldMat);
  tasselSkirt.position.y = -1.43;

  clapperPivot.add(rod, ball, ropeEye, handleFerrule, tasselSkirt);
  swingPivot.add(clapperPivot);

  bellGroup.add(swingPivot);
  return bellGroup;
}

/**
 * Builds an ornate, carved Nepali Newari Timber Ghanta Bell Pavilion (Mandapa):
 * - 3-tier granite, basalt & sandstone Peti pad with cardinal entry steps & central 16-petal floor Mandala
 * - 4 carved Sal-wood pillars at (±2.1, ±2.1) with sculpted stone lotus Ilaka shoes, bronze bands & double Metha brackets
 * - Hollow openwork carved ceiling grid, cross-beams, central lotus boss & 32 exposed Dalin roof rafters
 * - 8 S-curved carved Newari Tundal eave struts + dentil frieze
 * - Concave double-tier Jhingati & gilded copper roofs, 24 hanging Kinkini wind-bells & crowning Gajur spire
 * - Ceremonial Maha-Ghanta bronze bell with swing & clapper pivots
 */
export function buildDetailedGhantaPavilion(mats: PashupatinathPbrMaterials): {
  group: THREE.Group;
  bell: THREE.Group;
} {
  const pav = new THREE.Group();
  pav.name = 'PashupatiGhantaPavilion';

  // 1. Stepped 3-Tier Stone Plinth Pad (zero coplanar BoxGeometry faces; low 0.20m curb for clean walk-in)
  const padStep1 = new THREE.Mesh(new THREE.BoxGeometry(5.32, 0.075, 5.32), mats.granitePlinthMat);
  padStep1.position.y = 0.0375;
  padStep1.receiveShadow = true;
  padStep1.castShadow = true;

  const padStep2 = new THREE.Mesh(new THREE.BoxGeometry(4.92, 0.065, 4.92), mats.blackBasaltMat);
  padStep2.position.y = 0.1075;
  padStep2.receiveShadow = true;

  const padDeck = new THREE.Mesh(new THREE.BoxGeometry(4.64, 0.06, 4.64), mats.sandstoneCopingMat);
  padDeck.position.y = 0.17;
  padDeck.receiveShadow = true;
  pav.add(padStep1, padStep2, padDeck);

  // 4 Cardinal Stone Threshold Entry Steps (non-overlapping outside padStep1)
  for (const [sx, sz, rotY] of [
    [0, 2.83, 0],
    [0, -2.83, Math.PI],
    [2.83, 0, Math.PI * 0.5],
    [-2.83, 0, -Math.PI * 0.5],
  ] as Array<[number, number, number]>) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.09, 0.34), mats.granitePlinthMat);
    step.position.set(sx, 0.045, sz);
    step.rotation.y = rotY;
    step.receiveShadow = true;
    pav.add(step);
  }

  // Central Carved 16-Petal Stone Lotus Mandala Medallion on the floor under the bell
  const mandalaRing = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.026, 8, 32), mats.blackBasaltMat);
  mandalaRing.rotation.x = Math.PI * 0.5;
  mandalaRing.scale.set(1, 1, 0.45);
  mandalaRing.position.y = 0.205;

  const mandalaDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.91, 0.016, 28), mats.granitePlinthMat);
  mandalaDisc.position.y = 0.208;
  mandalaDisc.receiveShadow = true;

  const floorPetalGeo = buildCarvedStoneLotusPetalGeo(0.14, 0.34, 0.014);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const pPivot = new THREE.Group();
    pPivot.rotation.y = a;
    const petal = new THREE.Mesh(floorPetalGeo, mats.sandstoneCopingMat);
    petal.rotation.x = -Math.PI * 0.5;
    petal.position.set(0, 0.218, 0.42);
    pPivot.add(petal);
    pav.add(pPivot);
  }
  const mandalaCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.024, 16), mats.agedBronzeMat);
  mandalaCenter.position.y = 0.22;
  pav.add(mandalaRing, mandalaDisc, mandalaCenter);

  // 2. 4 Ornate Carved Sal-Wood Pillars at (±2.1, ±2.1) matching collision posts
  const stoneShoePetalGeo = buildCarvedStoneLotusPetalGeo(0.095, 0.15, 0.016);
  const shaftProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.165, 0.0),
    new THREE.Vector2(0.17, 0.14),
    new THREE.Vector2(0.135, 0.22),
    new THREE.Vector2(0.145, 0.72),
    new THREE.Vector2(0.178, 0.80),
    new THREE.Vector2(0.142, 0.88),
    new THREE.Vector2(0.132, 1.85),
    new THREE.Vector2(0.168, 1.94),
    new THREE.Vector2(0.128, 2.02),
    new THREE.Vector2(0.145, 2.52),
    new THREE.Vector2(0.165, 2.60),
    new THREE.Vector2(0.0, 2.60),
  ];
  const turnedShaftGeo = new THREE.LatheGeometry(shaftProfile, 12);
  turnedShaftGeo.computeVertexNormals();

  for (const bx of [-2.1, 2.1]) {
    for (const bz of [-2.1, 2.1]) {
      // Multi-tier stone Ilaka column shoe
      const shoe1 = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.14, 0.60), mats.granitePlinthMat);
      shoe1.position.set(bx, 0.27, bz);
      shoe1.castShadow = true;
      shoe1.receiveShadow = true;

      const shoe2 = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.10, 0.48), mats.blackBasaltMat);
      shoe2.position.set(bx, 0.39, bz);

      const shoeCushion = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.25, 0.14, 12), mats.granitePlinthMat);
      shoeCushion.position.set(bx, 0.51, bz);
      pav.add(shoe1, shoe2, shoeCushion);

      // 8 carved stone lotus petals ringing the column shoe
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const sp = new THREE.Group();
        sp.position.set(bx, 0.44 + (i % 2) * 0.004, bz);
        sp.rotation.y = a;
        const pet = new THREE.Mesh(stoneShoePetalGeo, mats.sandstoneCopingMat);
        pet.position.set(0, 0, 0.23);
        pet.rotation.x = -0.34;
        sp.add(pet);
        pav.add(sp);
      }

      // Square lower timber pedestal block -> turned Sal shaft -> upper capital block
      const colPedestal = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.40, 0.32), mats.carvedSalWoodMat);
      colPedestal.position.set(bx, 0.78, bz);
      colPedestal.castShadow = true;

      const turnedShaft = new THREE.Mesh(turnedShaftGeo, mats.carvedSalWoodMat);
      turnedShaft.position.set(bx, 0.98, bz);
      turnedShaft.castShadow = true;

      // Cast bronze collar rings accenting the turned timber shaft
      for (const cy of [1.78, 2.92, 3.56]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.168, 0.018, 8, 18), mats.agedBronzeMat);
        ring.rotation.x = Math.PI * 0.5;
        ring.position.set(bx, cy, bz);
        pav.add(ring);
      }

      // Stepped double-arm Newari Metha bracket capitals (non-coplanar heights)
      const capBlock = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.36), mats.carvedSalWoodMat);
      capBlock.position.set(bx, 3.52, bz);
      const methaX = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.14, 0.32), mats.carvedSalWoodMat);
      methaX.position.set(bx, 3.67, bz);
      const methaZ = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.145, 0.82), mats.carvedSalWoodMat);
      methaZ.position.set(bx, 3.674, bz);

      const upperBolsterX = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.11, 0.30), mats.gildedTrimMat);
      upperBolsterX.position.set(bx, 3.79, bz);
      const upperBolsterZ = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.115, 1.10), mats.gildedTrimMat);
      upperBolsterZ.position.set(bx, 3.795, bz);

      pav.add(colPedestal, turnedShaft, capBlock, methaX, methaZ, upperBolsterX, upperBolsterZ);
    }
  }

  // 3. Openwork Timber Entablature Beams, Coffered Ceiling Joists & Central Lotus Boss (y = 3.84..4.02)
  // 4 Perimeter Architrave Beams (beam top sits at y=4.02 to support the perched temple monkey cleanly!)
  for (const sz of [-2.1, 2.1]) {
    const beamX = new THREE.Mesh(new THREE.BoxGeometry(4.56, 0.24, 0.28), mats.carvedSalWoodMat);
    beamX.position.set(0, 3.90, sz);
    beamX.castShadow = true;
    const giltFrieze = new THREE.Mesh(new THREE.BoxGeometry(4.58, 0.055, 0.31), mats.gildedTrimMat);
    giltFrieze.position.set(0, 3.99, sz);
    pav.add(beamX, giltFrieze);

    // Carved dentil blocks along outer cornice
    const sgn = Math.sign(sz);
    for (let dx = -1.8; dx <= 1.81; dx += 0.36) {
      const dentil = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.08), mats.crimsonTrimMat);
      dentil.position.set(dx, 3.87, sz + sgn * 0.17);
      pav.add(dentil);
    }
  }
  for (const sx of [-2.1, 2.1]) {
    const beamZ = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.252, 4.02), mats.carvedSalWoodMat);
    beamZ.position.set(sx, 3.906, 0);
    beamZ.castShadow = true;
    const giltFrieze = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.062, 4.04), mats.gildedTrimMat);
    giltFrieze.position.set(sx, 3.996, 0);
    pav.add(beamZ, giltFrieze);

    const sgn = Math.sign(sx);
    for (let dz = -1.62; dz <= 1.63; dz += 0.36) {
      const dentil = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.11), mats.crimsonTrimMat);
      dentil.position.set(sx + sgn * 0.17, 3.87, dz);
      pav.add(dentil);
    }
  }

  // Orthogonal & Cross Ceiling Suspension Joists inside the open canopy
  const mainCrossX = new THREE.Mesh(new THREE.BoxGeometry(4.06, 0.22, 0.24), mats.carvedSalWoodMat);
  mainCrossX.position.set(0, 3.93, 0);
  const mainCrossZ = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.232, 4.06), mats.carvedSalWoodMat);
  mainCrossZ.position.set(0, 3.936, 0);
  pav.add(mainCrossX, mainCrossZ);

  for (const off of [-1.02, 1.02]) {
    const jx = new THREE.Mesh(new THREE.BoxGeometry(4.02, 0.13, 0.12), mats.carvedSalWoodMat);
    jx.position.set(0, 3.98, off);
    const jz = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.142, 4.02), mats.carvedSalWoodMat);
    jz.position.set(off, 3.986, 0);
    pav.add(jx, jz);
  }

  // Central Carved Wooden & Gilded Lotus Ceiling Boss anchoring the bell
  const ceilingHub = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 0.12, 16), mats.carvedSalWoodMat);
  ceilingHub.position.set(0, 3.81, 0);
  const ceilingGiltBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.06, 16), mats.gildedTrimMat);
  ceilingGiltBoss.position.set(0, 3.74, 0);
  const anchorRing = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.024, 10, 18), mats.agedBronzeMat);
  anchorRing.position.set(0, 3.68, 0);
  pav.add(ceilingHub, ceilingGiltBoss, anchorRing);

  // 8 Carved Angled Newari Tundal Roof Struts supporting the wide eaves
  const tundalGeo = buildNewariTundalStrutGeo(1.18);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      // Strut projecting outward along ±X (profile carved in XY plane, visible from ±Z)
      const strutX = new THREE.Mesh(tundalGeo, mats.carvedSalWoodMat);
      strutX.position.set(sx * 2.16, 2.98, sz * 1.92);
      strutX.rotation.z = -sx * 0.62;
      strutX.castShadow = true;

      // Strut projecting outward along ±Z (wrapped in Y=PI/2 group so XY profile turns cleanly into ZY)
      const strutZPivot = new THREE.Group();
      strutZPivot.position.set(sx * 1.92, 2.98, sz * 2.16);
      strutZPivot.rotation.y = Math.PI * 0.5;
      const strutZ = new THREE.Mesh(tundalGeo, mats.carvedSalWoodMat);
      strutZ.rotation.z = sz * 0.62;
      strutZ.castShadow = true;
      strutZPivot.add(strutZ);

      pav.add(strutX, strutZPivot);
    }
  }

  // 20 Radiating Continuous Sloped Timber Rafters (Dalin) under the lower eave overhang
  const lowerRaftersMesh = new THREE.Mesh(
    buildSlopedGhantaRaftersGeo({
      width: 6.08,
      topWidth: 1.96,
      height: 1.18,
      cornerLift: 0.18,
      soffitDrop: 0.055,
      wallZ: 1.02,
      rafterCountPerSide: 5,
      uMax: 1.88,
      rafterWidth: 0.075,
      rafterDepth: 0.075,
    }),
    mats.carvedSalWoodMat,
  );
  lowerRaftersMesh.position.y = 4.04;
  pav.add(lowerRaftersMesh);

  // 4. Concave Bell-Curved Newari Double-Tiered Roof, Downward Timber Soffits, Tundal Struts, Kinkini Wind Bells & Gajur Spire
  // Lower Jhingati Terracotta Roof (bottom eave y=4.04 so monkey at z=2.0, y=4.02 stays cleanly clear on the beam!)
  const lowerRoofGeo = buildConcavePagodaRoofGeo(6.08, 1.96, 1.18, 0.18, 12);
  const lowerRoof = new THREE.Mesh(lowerRoofGeo, mats.jhingatiTileMat);
  lowerRoof.position.y = 4.04;
  lowerRoof.castShadow = true;
  lowerRoof.receiveShadow = true;

  // Watertight downward-facing carved timber soffit + eave fascia border under the Jhingati roof
  const soffitGeo = buildConcavePagodaSoffitAndFasciaGeo(6.08, 1.96, 1.18, 0.18, 0.055, 12);
  const soffit = new THREE.Mesh(soffitGeo, mats.carvedSalWoodMat);
  soffit.position.y = 4.04;

  // Carved Sal-wood apex ceiling collar sealing the center lantern top around Harmika (y = 5.18)
  const lowerApexCollar = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.10, 2.04), mats.carvedSalWoodMat);
  lowerApexCollar.position.y = 5.18;
  pav.add(lowerRoof, soffit, lowerApexCollar);

  // 4 Curved Gilded Hip Ridge Ribs & Upturned Corner Finials (Lower Roof)
  for (let side = 0; side < 4; side++) {
    const hipGroup = new THREE.Group();
    hipGroup.rotation.y = side * (Math.PI * 0.5) + Math.PI * 0.25;
    const hipCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 5.22, 1.35),
      new THREE.Vector3(0, 4.72, 2.70),
      new THREE.Vector3(0, 4.28, 3.85),
      new THREE.Vector3(0, 4.24, 4.28),
      new THREE.Vector3(0, 4.38, 4.36),
    ]);
    const hipRib = new THREE.Mesh(
      new THREE.TubeGeometry(hipCurve, 14, 0.042, 8, false),
      mats.gildedTrimMat,
    );
    const tipBud = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), mats.gildedTrimMat);
    tipBud.position.set(0, 4.39, 4.36);
    hipGroup.add(hipRib, tipBud);
    pav.add(hipGroup);
  }

  // 24 Hanging Brass Kinkini Wind Bells with Hanger Stems Anchored Flush Along Curved Lower Roof Eaves
  const kinkiniProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.025, 0.055),
    new THREE.Vector2(0.015, 0.095),
    new THREE.Vector2(0.005, 0.105),
    new THREE.Vector2(0.005, 0.148),
    new THREE.Vector2(0.0, 0.150),
  ];
  const kinkiniGeo = new THREE.LatheGeometry(kinkiniProfile, 10);
  const kinkiniInst = new THREE.InstancedMesh(kinkiniGeo, mats.gildedTrimMat, 24);
  const dummy = new THREE.Object3D();
  let kIdx = 0;
  for (let side = 0; side < 4; side++) {
    for (let i = 0; i < 6; i++) {
      const t = ((i + 0.5) / 6) * 2 - 1;
      const dist = 2.94;
      const edgeU = t * 2.55;
      let kx = 0;
      let kz = 0;
      if (side === 0) {
        kx = edgeU;
        kz = dist;
      } else if (side === 1) {
        kx = dist;
        kz = -edgeU;
      } else if (side === 2) {
        kx = -edgeU;
        kz = -dist;
      } else {
        kx = -dist;
        kz = edgeU;
      }
      const localSoffitY =
        4.04 + sampleGhantaPagodaRoofY(edgeU, dist, 6.08, 1.96, 1.18, 0.18) - 0.055;
      dummy.position.set(kx, localSoffitY - 0.125, kz);
      dummy.updateMatrix();
      kinkiniInst.setMatrixAt(kIdx++, dummy.matrix);
    }
  }
  kinkiniInst.instanceMatrix.needsUpdate = true;
  kinkiniInst.computeBoundingSphere();
  pav.add(kinkiniInst);

  // Ornate Upper Clerestory Harmika Lantern & Enclosed Attic Masonry Collar (y = 5.18 .. 6.40)
  const harmikaBrick = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.50, 1.78), mats.dachiAppaBrickMat);
  harmikaBrick.position.y = 5.43;
  const harmikaTimber = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.11, 1.94), mats.carvedSalWoodMat);
  harmikaTimber.position.y = 5.66;

  // Enclosed stepped brick-and-timber upper attic rising cleanly into the upper roof cavity (zero air gap!)
  const harmikaAtticBrick = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.48, 1.66), mats.dachiAppaBrickMat);
  harmikaAtticBrick.position.y = 5.90;
  const harmikaUpperCornice = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.09, 1.76), mats.carvedSalWoodMat);
  harmikaUpperCornice.position.y = 6.09;
  const harmikaLanternCollar = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.30, 1.06), mats.carvedSalWoodMat);
  harmikaLanternCollar.position.y = 6.24;
  const harmikaApexSeal = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.10, 0.68), mats.carvedSalWoodMat);
  harmikaApexSeal.position.y = 6.37;
  pav.add(
    harmikaBrick,
    harmikaTimber,
    harmikaAtticBrick,
    harmikaUpperCornice,
    harmikaLanternCollar,
    harmikaApexSeal,
  );

  // Corner carved Sal-wood pilasters & recessed wooden Tikijhya lattice window accents on all 4 Harmika faces
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const hPil = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.14), mats.carvedSalWoodMat);
      hPil.position.set(sx * 0.89, 5.44, sz * 0.89);
      pav.add(hPil);
    }
  }
  for (let side = 0; side < 4; side++) {
    const hf = new THREE.Group();
    hf.rotation.y = side * (Math.PI * 0.5);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.34, 0.08), mats.carvedSalWoodMat);
    frame.position.set(0, 5.43, 0.89);
    const lattice = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.22, 0.10), mats.salLatticeMat);
    lattice.position.set(0, 5.43, 0.895);
    const giltCap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.05, 0.11), mats.gildedTrimMat);
    giltCap.position.set(0, 5.61, 0.90);
    hf.add(frame, lattice, giltCap);
    pav.add(hf);
  }

  // 8 Carved Newari Upper Tundal Support Struts + 12 Continuous Sloped Upper Dhalin Rafters
  const upperTundalGeo = buildNewariTundalStrutGeo(0.76);
  for (let side = 0; side < 4; side++) {
    const uf = new THREE.Group();
    uf.rotation.y = side * (Math.PI * 0.5);
    for (const u of [-0.52, 0.52]) {
      const strut = new THREE.Mesh(upperTundalGeo, mats.carvedSalWoodMat);
      strut.position.set(u, 5.32, 0.86);
      strut.rotation.x = 0.86;
      strut.castShadow = true;
      uf.add(strut);
    }
    pav.add(uf);
  }

  const upperRaftersMesh = new THREE.Mesh(
    buildSlopedGhantaRaftersGeo({
      width: 3.26,
      topWidth: 0.56,
      height: 0.74,
      cornerLift: 0.12,
      soffitDrop: 0.048,
      wallZ: 0.84,
      rafterCountPerSide: 3,
      uMax: 0.76,
      rafterWidth: 0.058,
      rafterDepth: 0.058,
    }),
    mats.carvedSalWoodMat,
  );
  upperRaftersMesh.position.y = 5.68;
  pav.add(upperRaftersMesh);

  // Upper Tier Gilded Copper Pagoda Canopy + Downward Carved Timber Soffit & Closed Fascia (y = 5.68 .. 6.42)
  const upperRoofGeo = buildConcavePagodaRoofGeo(3.26, 0.56, 0.74, 0.12, 10);
  const upperRoof = new THREE.Mesh(upperRoofGeo, mats.gildedCopperRoofMat);
  upperRoof.position.y = 5.68;
  upperRoof.castShadow = true;

  const upperSoffitGeo = buildConcavePagodaSoffitAndFasciaGeo(3.26, 0.56, 0.74, 0.12, 0.048, 10);
  const upperSoffit = new THREE.Mesh(upperSoffitGeo, mats.carvedSalWoodMat);
  upperSoffit.position.y = 5.68;
  pav.add(upperRoof, upperSoffit);

  // 4 Upper Gilded Hip Ridge Ribs & Corner Buds
  for (let side = 0; side < 4; side++) {
    const hipGroup = new THREE.Group();
    hipGroup.rotation.y = side * (Math.PI * 0.5) + Math.PI * 0.25;
    const hipCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 6.42, 0.40),
      new THREE.Vector3(0, 6.08, 1.15),
      new THREE.Vector3(0, 5.82, 1.92),
      new THREE.Vector3(0, 5.79, 2.24),
      new THREE.Vector3(0, 5.88, 2.31),
    ]);
    const hipRib = new THREE.Mesh(
      new THREE.TubeGeometry(hipCurve, 10, 0.028, 8, false),
      mats.gildedTrimMat,
    );
    const tipBud = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 6), mats.gildedTrimMat);
    tipBud.position.set(0, 5.89, 2.31);
    hipGroup.add(hipRib, tipBud);
    pav.add(hipGroup);
  }

  // Lotus Collar + Turned Multi-Tier Nepali Gajur Finial Spire (y = 6.40 .. 7.45)
  const gajurBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.10, 16), mats.agedBronzeMat);
  gajurBase.position.y = 6.42;
  const gajurSpire = createDetailedGajurSpire(mats.gildedTrimMat, mats.agedBronzeMat, 1.05, 0.90);
  gajurSpire.position.y = 6.46;
  pav.add(gajurBase, gajurSpire);

  // 5. Great Bronze Maha-Ghanta Bell suspended from central ceiling anchor ring
  const ghantaBell = buildDetailedCourtyardGhantaBell(
    mats.agedBronzeMat,
    mats.gildedTrimMat,
    mats.crimsonClothMat,
  );
  ghantaBell.position.set(0, 3.68, 0);
  ghantaBell.scale.setScalar(1.38);
  pav.add(ghantaBell);

  return { group: pav, bell: ghantaBell };
}

/**
 * Builds an intricate 2-tier Nepali Pancha-Diyo / Prabha-Torana Brass Oil-Lamp Stand:
 * - Stepped granite, basalt & carved sandstone pedestal with front offering step
 * - Turned 32-segment LatheGeometry brass baluster side pillars crowned by Gajur finials
 * - Openwork arched brass Prabha-Torana crown with central Kirtimukha-Kalash, flame scrolls & 3 Kinkini bells
 * - 2 raised-rim brass offering trays on S-scroll brackets with hanging lotus drops
 * - 10 sculpted Lathe Padma-Diyo chalices filled with golden ghee & twisted cotton wicks + volumetric fire rigs
 * - Always-lit brass Sukunda pilot lamp, marigold offerings & copper ghee pot on the stone plinth deck
 */
export function buildDetailedGheeLampRack(
  mats: PashupatinathPbrMaterials,
  rackIndex: number,
): {
  group: THREE.Group;
  flames: THREE.Object3D[];
  halos: THREE.Object3D[];
} {
  const rack = new THREE.Group();
  rack.name = `PashupatiGheeLampRack_${rackIndex}`;

  // 1. Multi-Tier Stepped Stone Pedestal (footprint 2.16m x 1.10m, strictly inside ±1.25 x ±0.78 collider)
  const plinth1 = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.14, 1.10), mats.granitePlinthMat);
  plinth1.position.y = 0.07;
  plinth1.castShadow = true;
  plinth1.receiveShadow = true;

  const plinth2 = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.11, 0.90), mats.blackBasaltMat);
  plinth2.position.y = 0.195;
  plinth2.castShadow = true;

  const plinthTop = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.12, 0.98), mats.sandstoneCopingMat);
  plinthTop.position.y = 0.31;
  plinthTop.castShadow = true;
  plinthTop.receiveShadow = true;

  // Small cardinal offering step in front (+Z toward courtyard walker)
  const frontStep = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.085, 0.22), mats.granitePlinthMat);
  frontStep.position.set(0, 0.0425, 0.64);
  frontStep.receiveShadow = true;
  rack.add(plinth1, plinth2, plinthTop, frontStep);

  // 2. Turned Lathe Brass Baluster Side Pillars at x = ±0.84, y = 0.37 .. 1.90
  const postProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.115, 0.045),
    new THREE.Vector2(0.075, 0.09),
    new THREE.Vector2(0.095, 0.16),
    new THREE.Vector2(0.062, 0.24),
    new THREE.Vector2(0.072, 0.50),
    new THREE.Vector2(0.095, 0.55),
    new THREE.Vector2(0.058, 0.61),
    new THREE.Vector2(0.068, 1.04),
    new THREE.Vector2(0.092, 1.10),
    new THREE.Vector2(0.055, 1.16),
    new THREE.Vector2(0.076, 1.44),
    new THREE.Vector2(0.105, 1.49),
    new THREE.Vector2(0.088, 1.53),
    new THREE.Vector2(0.0, 1.53),
  ];
  const postGeo = new THREE.LatheGeometry(postProfile, 24);
  postGeo.computeVertexNormals();

  for (const sx of [-0.84, 0.84]) {
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.055, 0.23), mats.agedBronzeMat);
    shoe.position.set(sx, 0.3975, 0);
    const post = new THREE.Mesh(postGeo, mats.gildedTrimMat);
    post.position.set(sx, 0.425, 0);
    post.castShadow = true;

    const sideFinial = createDetailedGajurSpire(mats.gildedTrimMat, mats.agedBronzeMat, 0.34, 0.92);
    sideFinial.position.set(sx, 1.955, 0);
    rack.add(shoe, post, sideFinial);
  }

  // 3. Openwork Brass Prabha-Torana Crown Arch, Flame Scrolls & Hanging Kinkini Bells
  // Anchor both outer & inner arches solidly inside the turned baluster pillars (posts sit at x = ±0.88)
  const outerArchCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.84, 1.855, 0),
    new THREE.Vector3(-0.56, 2.08, 0),
    new THREE.Vector3(0, 2.17, 0),
    new THREE.Vector3(0.56, 2.08, 0),
    new THREE.Vector3(0.84, 1.855, 0),
  ]);
  const outerArch = new THREE.Mesh(
    new THREE.TubeGeometry(outerArchCurve, 28, 0.030, 12, false),
    mats.gildedTrimMat,
  );
  const innerArchCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.84, 1.71, 0),
    new THREE.Vector3(-0.46, 1.93, 0),
    new THREE.Vector3(0, 2.02, 0),
    new THREE.Vector3(0.46, 1.93, 0),
    new THREE.Vector3(0.84, 1.71, 0),
  ]);
  const innerArch = new THREE.Mesh(
    new THREE.TubeGeometry(innerArchCurve, 24, 0.019, 10, false),
    mats.agedBronzeMat,
  );
  rack.add(outerArch, innerArch);

  // Sculpted Torana Mandala Medallion nested cleanly between outer & inner arch (zero collision into gold!)
  const toranaDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.068, 0.026, 24),
    mats.agedBronzeMat,
  );
  toranaDisc.rotation.x = Math.PI * 0.5;
  toranaDisc.position.set(0, 2.095, 0);
  const toranaBezel = new THREE.Mesh(
    new THREE.TorusGeometry(0.068, 0.012, 10, 24),
    mats.gildedTrimMat,
  );
  toranaBezel.position.set(0, 2.095, 0);
  const toranaBoss = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 10), mats.gildedTrimMat);
  toranaBoss.scale.set(1, 1, 0.6);
  toranaBoss.position.set(0, 2.095, 0.012);
  const toranaBossBack = toranaBoss.clone();
  toranaBossBack.position.set(0, 2.095, -0.012);

  // Stepped gilded pedestal pad resting atop outerArch crown (y=2.202) seating apexCrest cleanly
  const apexPad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.066, 0.082, 0.026, 20),
    mats.gildedTrimMat,
  );
  apexPad.position.set(0, 2.206, 0);
  const apexCrest = createDetailedGajurSpire(mats.gildedTrimMat, mats.agedBronzeMat, 0.32, 0.90);
  apexCrest.position.set(0, 2.219, 0);
  rack.add(toranaDisc, toranaBezel, toranaBoss, toranaBossBack, apexPad, apexCrest);

  // 3 Detailed Hollow Lathe-Turned Miniature Hanging Nepali Kinkini Bells under the inner arch
  const miniBellProfile = [
    new THREE.Vector2(0.0, -0.014),
    new THREE.Vector2(0.012, -0.018),
    new THREE.Vector2(0.018, -0.042),
    new THREE.Vector2(0.025, -0.070),
    new THREE.Vector2(0.039, -0.098),
    new THREE.Vector2(0.042, -0.104),
    new THREE.Vector2(0.048, -0.104),
    new THREE.Vector2(0.050, -0.098),
    new THREE.Vector2(0.043, -0.090),
    new THREE.Vector2(0.031, -0.068),
    new THREE.Vector2(0.024, -0.044),
    new THREE.Vector2(0.020, -0.022),
    new THREE.Vector2(0.013, -0.008),
    new THREE.Vector2(0.0, 0.0),
  ];
  const miniBellGeo = new THREE.LatheGeometry(miniBellProfile, 24);
  miniBellGeo.computeVertexNormals();
  const miniLinkGeo = new THREE.TorusGeometry(0.011, 0.0032, 7, 14);
  const miniCrownCollarGeo = new THREE.CylinderGeometry(0.011, 0.015, 0.012, 16);
  const miniShoulderRingGeo = new THREE.TorusGeometry(0.023, 0.0034, 8, 22);
  miniShoulderRingGeo.rotateX(Math.PI * 0.5);
  const miniWaistRingGeo = new THREE.TorusGeometry(0.029, 0.0032, 8, 22);
  miniWaistRingGeo.rotateX(Math.PI * 0.5);
  const miniLipRingGeo = new THREE.TorusGeometry(0.045, 0.0038, 8, 24);
  miniLipRingGeo.rotateX(Math.PI * 0.5);
  const miniStudGeo = new THREE.OctahedronGeometry(0.0042, 0);
  const miniClapperRodGeo = new THREE.CylinderGeometry(0.0028, 0.0032, 0.078, 8);
  const miniClapperBallGeo = new THREE.SphereGeometry(0.011, 10, 8);

  const archSamples = innerArchCurve.getPoints(64);
  for (const bx of [-0.38, 0, 0.38]) {
    // Sample exact arch underside Y at bx so chain meets innerArch with zero gap
    let closestPt = archSamples[0];
    let bestDx = Infinity;
    for (const pt of archSamples) {
      const dx = Math.abs(pt.x - bx);
      if (dx < bestDx) {
        bestDx = dx;
        closestPt = pt;
      }
    }
    const anchorY = closestPt.y - 0.014;
    const bellUnit = new THREE.Group();
    bellUnit.position.set(bx, anchorY, 0);

    // 3 interlocking suspension chain links
    for (let lIdx = 0; lIdx < 3; lIdx++) {
      const link = new THREE.Mesh(miniLinkGeo, mats.agedBronzeMat);
      link.position.y = -0.008 - lIdx * 0.015;
      link.rotation.y = (lIdx % 2) * Math.PI * 0.5;
      bellUnit.add(link);
    }

    const bellTopY = -0.048;
    const crownShackle = new THREE.Mesh(miniLinkGeo, mats.gildedTrimMat);
    crownShackle.position.y = bellTopY + 0.003;
    const crownCollar = new THREE.Mesh(miniCrownCollarGeo, mats.agedBronzeMat);
    crownCollar.position.y = bellTopY - 0.006;

    const bellBody = new THREE.Mesh(miniBellGeo, mats.agedBronzeMat);
    bellBody.position.y = bellTopY - 0.008;
    bellBody.castShadow = true;

    const shoulderBand = new THREE.Mesh(miniShoulderRingGeo, mats.gildedTrimMat);
    shoulderBand.position.y = bellTopY - 0.034;
    const waistBand = new THREE.Mesh(miniWaistRingGeo, mats.gildedTrimMat);
    waistBand.position.y = bellTopY - 0.064;
    const soundbowBand = new THREE.Mesh(miniLipRingGeo, mats.gildedTrimMat);
    soundbowBand.position.y = bellTopY - 0.102;

    bellUnit.add(crownShackle, crownCollar, bellBody, shoulderBand, waistBand, soundbowBand);

    for (let sIdx = 0; sIdx < 6; sIdx++) {
      const sa = (sIdx / 6) * Math.PI * 2;
      const stud = new THREE.Mesh(miniStudGeo, mats.gildedTrimMat);
      stud.position.set(Math.sin(sa) * 0.032, bellTopY - 0.072, Math.cos(sa) * 0.032);
      bellUnit.add(stud);
    }

    const clapperRod = new THREE.Mesh(miniClapperRodGeo, mats.agedBronzeMat);
    clapperRod.position.y = bellTopY - 0.060;
    const clapperBall = new THREE.Mesh(miniClapperBallGeo, mats.gildedTrimMat);
    clapperBall.position.y = bellTopY - 0.104;
    bellUnit.add(clapperRod, clapperBall);

    rack.add(bellUnit);
  }

  // 4. Two Ornate Raised-Rim Offering Trays + Carved Brackets + 10 Sculpted Brass Padma-Diyo Chalices
  const chaliceProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.048, 0.0),
    new THREE.Vector2(0.052, 0.014),
    new THREE.Vector2(0.022, 0.030),
    new THREE.Vector2(0.018, 0.048),
    new THREE.Vector2(0.032, 0.064),
    new THREE.Vector2(0.072, 0.088),
    new THREE.Vector2(0.092, 0.114),
    new THREE.Vector2(0.084, 0.116),
    new THREE.Vector2(0.066, 0.090),
    new THREE.Vector2(0.0, 0.074),
  ];
  const chaliceGeo = new THREE.LatheGeometry(chaliceProfile, 20);
  chaliceGeo.computeVertexNormals();

  const gheeDiscGeo = getConcaveGheeMeniscusGeo();
  const solidGheeMat = new THREE.MeshStandardMaterial({
    color: 0xdca02a,
    roughness: 0.24,
    metalness: 0.05,
  });
  const cottonWickMat = new THREE.MeshStandardMaterial({
    color: 0xf0e4c8,
    roughness: 0.9,
  });
  const wickGeo = new THREE.CylinderGeometry(0.0045, 0.007, 0.028, 6);
  const dropGeo = new THREE.ConeGeometry(0.018, 0.055, 8);
  dropGeo.rotateX(Math.PI);

  const flames: THREE.Object3D[] = [];
  const halos: THREE.Object3D[] = [];

  for (const tierY of [0.92, 1.46]) {
    // Hammered bronze tray floor
    const trayBed = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.044, 0.42), mats.agedBronzeMat);
    trayBed.position.y = tierY;
    trayBed.castShadow = true;
    trayBed.receiveShadow = true;
    rack.add(trayBed);

    // 4 non-overlapping rolled brass perimeter frame rails around the tray
    for (const [rx, rz, rw, rd] of [
      [0, 0.225, 1.72, 0.032],
      [0, -0.225, 1.72, 0.032],
      [-0.844, 0, 0.032, 0.416],
      [0.844, 0, 0.032, 0.416],
    ] as Array<[number, number, number, number]>) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.068, rd), mats.gildedTrimMat);
      rail.position.set(rx, tierY + 0.012, rz);
      rack.add(rail);
    }

    // Carved S-scroll knee brackets under tray ends & hanging front lotus drops
    for (const sx of [-1, 1]) {
      const brCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.78, tierY - 0.19, 0),
        new THREE.Vector3(sx * 0.70, tierY - 0.09, 0),
        new THREE.Vector3(sx * 0.56, tierY - 0.03, 0),
      ]);
      const bracket = new THREE.Mesh(
        new THREE.TubeGeometry(brCurve, 10, 0.018, 8, false),
        mats.gildedTrimMat,
      );
      rack.add(bracket);
    }
    for (let d = -3; d <= 3; d++) {
      const drop = new THREE.Mesh(dropGeo, mats.gildedTrimMat);
      drop.position.set(d * 0.22, tierY - 0.048, 0.225);
      rack.add(drop);
    }

    // 5 Sculpted Brass Padma-Diyo Chalices per tier with ghee pool, cotton wick & volumetric fire rig
    for (let w = -2; w <= 2; w++) {
      const cx = w * 0.31;
      const baseTop = tierY + 0.022;

      const cup = new THREE.Mesh(chaliceGeo, mats.gildedTrimMat);
      cup.position.set(cx, baseTop, 0);
      cup.castShadow = true;

      // Flared bronze collar ring around the chalice waist
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.006, 6, 14), mats.agedBronzeMat);
      collar.rotation.x = Math.PI * 0.5;
      collar.position.set(cx, baseTop + 0.048, 0);

      // Unlit solidified ghee & cotton wick (hidden while burning so fireRig's molten pool & glowing wick render cleanly)
      const unlitCore = new THREE.Group();
      unlitCore.position.set(cx, baseTop + 0.098, 0);
      const ghee = new THREE.Mesh(gheeDiscGeo, solidGheeMat);
      ghee.scale.set(0.072, 1.0, 0.072);
      const wick = new THREE.Mesh(wickGeo, cottonWickMat);
      wick.position.y = 0.014;
      unlitCore.add(ghee, wick);
      unlitCore.visible = false;

      // Realistic Volumetric Sacred Fire Rig (lit by default for lively temple atmosphere!)
      const fireRig = createRealisticDiyoFireRig({
        flameRadius: 0.025,
        flameHeight: 0.132 + (Math.abs(w) % 2) * 0.012,
        includeGheeBowlRadius: 0.072,
        includeWick: true,
        haloScale: 0.44,
        wickLeanZ: w % 2 === 0 ? 0.05 : -0.05,
      });
      fireRig.position.set(cx, baseTop + 0.100, 0);
      fireRig.visible = true;
      fireRig.userData.unlitPair = unlitCore;

      rack.add(cup, collar, unlitCore, fireRig);
      flames.push(fireRig);
    }
  }

  // 5. Sacred Altar Props on the Top Stone Plinth Deck (y = 0.37)
  // Center-front always-lit miniature brass Sukunda pilot lamp so the altar always looks alive & sacred
  const pilotFlameMat = new THREE.MeshBasicMaterial({ color: 0xffd275 });
  const pilotSukunda = createDetailedBrassSukundaDiyo(
    mats.gildedTrimMat,
    mats.agedBronzeMat,
    pilotFlameMat,
    0.92,
    true,
  );
  pilotSukunda.position.set(0, 0.37, 0.31);
  rack.add(pilotSukunda);

  // Detailed Marigold Puja Thali Plates: brass saucer + mango leaves + layered saffron/gold marigold florets + kumkum tips
  const thaliProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.095, 0.0),
    new THREE.Vector2(0.128, 0.012),
    new THREE.Vector2(0.136, 0.022),
    new THREE.Vector2(0.128, 0.024),
    new THREE.Vector2(0.092, 0.008),
    new THREE.Vector2(0.0, 0.006),
  ];
  const thaliGeo = new THREE.LatheGeometry(thaliProfile, 24);
  thaliGeo.computeVertexNormals();

  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.020, 0.024, 0.008, 0.068);
  leafShape.lineTo(0, 0.082);
  leafShape.lineTo(-0.008, 0.068);
  leafShape.quadraticCurveTo(-0.020, 0.024, 0, 0);
  const mangoLeafGeo = new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.003,
    bevelEnabled: true,
    bevelThickness: 0.001,
    bevelSize: 0.001,
    bevelSegments: 1,
    curveSegments: 8,
  });
  mangoLeafGeo.rotateX(Math.PI * 0.5);
  mangoLeafGeo.computeVertexNormals();

  const mangoLeafMat = new THREE.MeshStandardMaterial({
    color: 0x255c2b,
    roughness: 0.58,
    metalness: 0.04,
  });
  const saffronMarigoldMat = new THREE.MeshStandardMaterial({
    color: 0xea640d,
    roughness: 0.72,
    metalness: 0.02,
  });
  const goldenMarigoldMat = new THREE.MeshStandardMaterial({
    color: 0xf6aa1c,
    roughness: 0.70,
    metalness: 0.02,
  });
  const kumkumCenterMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    roughness: 0.65,
  });
  const marigoldBlossomGeo = createMarigoldFloretGeometry(0.028);
  const stamenTipGeo = new THREE.SphereGeometry(0.0085, 8, 6);

  for (const [plateIdx, mx] of [-0.46, 0.46].entries()) {
    const thaliGroup = new THREE.Group();
    thaliGroup.position.set(mx, 0.37, 0.31);

    const saucer = new THREE.Mesh(thaliGeo, mats.gildedTrimMat);
    saucer.receiveShadow = true;
    thaliGroup.add(saucer);

    // 6 glossy green mango leaves fanned under the blossoms
    for (let l = 0; l < 6; l++) {
      const la = (l / 6) * Math.PI * 2 + plateIdx * 0.45;
      const leaf = new THREE.Mesh(mangoLeafGeo, mangoLeafMat);
      leaf.position.set(Math.cos(la) * 0.044, 0.011, Math.sin(la) * 0.044);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = Math.PI * 0.5 - la;
      leaf.rotation.x = -0.14;
      thaliGroup.add(leaf);
    }

    // Outer ring of 6 ruffled marigold florets
    for (let m = 0; m < 6; m++) {
      const a = (m / 6) * Math.PI * 2 + plateIdx * 0.35;
      const floret = new THREE.Mesh(
        marigoldBlossomGeo,
        m % 2 === 0 ? saffronMarigoldMat : goldenMarigoldMat,
      );
      const fx = Math.cos(a) * 0.056;
      const fz = Math.sin(a) * 0.056;
      floret.position.set(fx, 0.025, fz);
      floret.rotation.set((m % 3) * 0.25, a, 0.18);
      floret.scale.set(1.06, 0.96, 1.06);
      const tip = new THREE.Mesh(stamenTipGeo, kumkumCenterMat);
      tip.position.set(fx, 0.043, fz);
      thaliGroup.add(floret, tip);
    }

    // Inner elevated crown of 3 marigold blossoms
    for (let c = 0; c < 3; c++) {
      const ca = (c / 3) * Math.PI * 2 + 0.5;
      const floret = new THREE.Mesh(
        marigoldBlossomGeo,
        c % 2 === 0 ? goldenMarigoldMat : saffronMarigoldMat,
      );
      const fx = Math.cos(ca) * 0.023;
      const fz = Math.sin(ca) * 0.023;
      floret.position.set(fx, 0.047, fz);
      floret.rotation.set(0.2, ca, -0.15);
      floret.scale.set(1.1, 1.02, 1.1);
      const tip = new THREE.Mesh(stamenTipGeo, kumkumCenterMat);
      tip.position.set(fx, 0.066, fz);
      thaliGroup.add(floret, tip);
    }

    rack.add(thaliGroup);
  }

  const lotaProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.044, 0.0),
    new THREE.Vector2(0.072, 0.055),
    new THREE.Vector2(0.068, 0.105),
    new THREE.Vector2(0.032, 0.138),
    new THREE.Vector2(0.048, 0.165),
    new THREE.Vector2(0.038, 0.165),
    new THREE.Vector2(0.025, 0.135),
    new THREE.Vector2(0.0, 0.11),
  ];
  const gheeLota = new THREE.Mesh(new THREE.LatheGeometry(lotaProfile, 18), mats.agedBronzeMat);
  gheeLota.position.set(-0.34, 0.37, -0.26);
  rack.add(gheeLota);

  return { group: rack, flames, halos };
}

export type CourtyardPigeonSpecies = 'blue_rock_pigeon' | 'white_dove' | 'ringneck_dove';

export interface CourtyardPigeonController {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  leftWingPivot: THREE.Group;
  rightWingPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  tailPivot: THREE.Group;
  shadowMesh: THREE.Mesh | null;
  mode: 'peck' | 'circle';
  baseX: number;
  baseZ: number;
  phase: number;
  scale: number;
  behavior: PigeonBehaviorState;
  spatialEmitter: PigeonSpatialSoundEmitter;
  flockCoordinator?: PigeonFlockCoordinator;
}

export interface CourtyardPigeonsUpdateContext {
  dt?: number;
  worldOriginX?: number;
  worldOriginZ?: number;
  playerLocalX?: number;
  playerY?: number;
  playerLocalZ?: number;
  playerForwardX?: number;
  playerForwardZ?: number;
  isPlaying?: boolean;
  onSpatialCoo?: (evt: PigeonSpatialCooTrigger) => void;
  onSpatialWingFlap?: (evt: PigeonSpatialWingFlapTrigger) => void;
  onProximityCoo?: (pan: number, distanceGain: number) => void;
  onFlyAway?: (pan: number, flockSize: number) => void;
  onBirdNestSfx?: (evt: BirdNestSoundEvent) => void;
}

const _foldLeftQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(1.08, 1.50, -0.18, 'YXZ'));
const _foldRightQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(1.08, -1.50, 0.18, 'YXZ'));
const _spreadLeftQuat = new THREE.Quaternion();
const _spreadRightQuat = new THREE.Quaternion();
const _spreadEuler = new THREE.Euler();

function createPigeonWingGeo(side: 1 | -1, span: number, chord: number): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, chord * 0.42);
  s.quadraticCurveTo(side * span * 0.35, chord * 0.56, side * span * 0.78, chord * 0.24);
  s.quadraticCurveTo(side * span * 1.02, chord * 0.06, side * span, -chord * 0.15);
  s.quadraticCurveTo(side * span * 0.80, -chord * 0.35, side * span * 0.50, -chord * 0.44);
  s.quadraticCurveTo(side * span * 0.22, -chord * 0.52, 0, -chord * 0.38);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.011,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 10,
  });
  // Center extrusion around Z=0 then rotateX(+PI/2) so +Y shape -> +Z forward, -Y -> -Z aft
  geo.translate(0, 0, -0.0055);
  geo.rotateX(Math.PI * 0.5);
  geo.computeVertexNormals();
  return geo;
}

function createPigeonTailFanGeo(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.020, 0);
  s.lineTo(0.020, 0);
  s.quadraticCurveTo(0.060, -0.075, 0.056, -0.145);
  s.quadraticCurveTo(0, -0.165, -0.056, -0.145);
  s.quadraticCurveTo(-0.060, -0.075, -0.020, 0);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.009,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -0.0045);
  geo.rotateX(Math.PI * 0.5);
  geo.computeVertexNormals();
  return geo;
}

export function getCourtyardPigeonNestSites(
  courtyardY: number,
  chautaraBuilds?: ReadonlyArray<ChautaraTreeBuild>,
): PigeonNestSite[] {
  const tier2TopY = courtyardY + 1.215;
  const cupSeatOffset = 0.045;

  const swNestA = chautaraBuilds?.[0]?.branchNestAnchors[0];
  const swNestB = chautaraBuilds?.[0]?.branchNestAnchors[1];
  const neNest = chautaraBuilds?.[1]?.branchNestAnchors[0];
  const seNest = chautaraBuilds?.[2]?.branchNestAnchors[0];

  return [
    {
      id: 'nest-pagoda-sw',
      label: 'Pagoda Plinth South Nest',
      x: -10.65,
      y: tier2TopY + cupSeatOffset,
      z: 6.2,
      yaw: -Math.PI * 0.5,
      branchMounted: false,
    },
    {
      id: 'nest-pagoda-nw',
      label: 'Pagoda Plinth North Nest',
      x: -10.65,
      y: tier2TopY + cupSeatOffset,
      z: -6.2,
      yaw: -Math.PI * 0.5,
      branchMounted: false,
    },
    {
      id: 'nest-chautara-sw-ne',
      label: 'Rudraksha Canopy East Nest',
      x: swNestA ? swNestA.pos.x : -36.55,
      y: (swNestA ? courtyardY + swNestA.pos.y : courtyardY + 3.55) + cupSeatOffset,
      z: swNestA ? swNestA.pos.z : 23.05,
      yaw: swNestA ? swNestA.yaw : 0.7,
      branchMounted: true,
    },
    {
      id: 'nest-chautara-sw-sw',
      label: 'Rudraksha Canopy West Nest',
      x: swNestB ? swNestB.pos.x : -39.25,
      y: (swNestB ? courtyardY + swNestB.pos.y : courtyardY + 3.85) + cupSeatOffset,
      z: swNestB ? swNestB.pos.z : 24.95,
      yaw: swNestB ? swNestB.yaw : -2.4,
      branchMounted: true,
    },
    {
      id: 'nest-chautara-ne',
      label: 'Bel Canopy North Nest',
      x: neNest ? neNest.pos.x : 32.95,
      y: (neNest ? courtyardY + neNest.pos.y : courtyardY + 3.65) + cupSeatOffset,
      z: neNest ? neNest.pos.z : -37.2,
      yaw: neNest ? neNest.yaw : -1.8,
      branchMounted: true,
    },
    {
      id: 'nest-chautara-se',
      label: 'Rudraksha Canopy South Nest',
      x: seNest ? seNest.pos.x : 32.95,
      y: (seNest ? courtyardY + seNest.pos.y : courtyardY + 3.65) + cupSeatOffset,
      z: seNest ? seNest.pos.z : 37.2,
      yaw: seNest ? seNest.yaw : 1.8,
      branchMounted: true,
    },
  ];
}

function buildMarkedPigeonNestSitesGroup(nestSites: ReadonlyArray<PigeonNestSite>): {
  sitesGroup: THREE.Group;
  nestHitTargets: THREE.Mesh[];
} {
  const sitesGroup = new THREE.Group();
  sitesGroup.name = 'PashupatiMarkedPigeonNestSites';
  sitesGroup.userData.noMerge = true;
  sitesGroup.userData.nonCollidable = true;
  const nestHitTargets: THREE.Mesh[] = [];

  const cupSeatOffset = 0.045;
  const hitGeo = new THREE.SphereGeometry(0.45, 8, 6);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  nestSites.forEach((site, idx) => {
    const nestRoot = buildHyperDetailedBirdNest(
      site.id,
      site.label,
      site.x,
      site.y - cupSeatOffset,
      site.z,
      site.yaw,
      idx,
      { branchMounted: site.branchMounted },
    );
    const hitTarget = new THREE.Mesh(hitGeo, hitMat);
    hitTarget.position.set(0, 0.06, 0);
    hitTarget.userData.noMerge = true;
    hitTarget.userData.nonCollidable = true;
    hitTarget.userData.pashupatiNestId = site.id;
    hitTarget.userData.pashupatiNestLabel = site.label;
    hitTarget.userData.pashupatiNestPos = new THREE.Vector3(site.x, site.y, site.z);
    nestRoot.add(hitTarget);
    nestHitTargets.push(hitTarget);

    sitesGroup.add(nestRoot);
  });

  return { sitesGroup, nestHitTargets };
}

/**
 * Builds sculpted anatomical courtyard pigeons & temple doves (blue rock pigeons, white doves,
 * ringneck doves) with articulated stepping legs grounded strictly at local y=0, flush-folded
 * wings that unfold for takeoff/flight, sculpted Lathe torso, iridescent neck collar, fleshy cere + beak,
 * amber eyes, fanned tail, soft contact shadows, scattered temple grain, and marked 3D nesting sites.
 */
export function buildDetailedCourtyardPigeons(
  courtyardY: number,
  chautaraBuilds?: ReadonlyArray<ChautaraTreeBuild>,
): {
  group: THREE.Group;
  pigeons: CourtyardPigeonController[];
  nestSites: PigeonNestSite[];
  flockCoordinator: PigeonFlockCoordinator;
  nestHitTargets: THREE.Mesh[];
} {
  const flockGroup = new THREE.Group();
  flockGroup.name = 'PashupatiCourtyardPigeons';
  flockGroup.userData.noMerge = true;
  flockGroup.userData.nonCollidable = true;

  const nestSites = getCourtyardPigeonNestSites(courtyardY, chautaraBuilds);
  const flockCoordinator = new PigeonFlockCoordinator({
    flockStartleRadius: PIGEON_FLOCK_STARTLE_RADIUS,
    nestSites,
  });

  flockGroup.userData.flockCoordinator = flockCoordinator;
  flockGroup.userData.nestSites = nestSites;

  const { sitesGroup: nestSitesGroup, nestHitTargets } = buildMarkedPigeonNestSitesGroup(nestSites);
  flockGroup.add(nestSitesGroup);

  // Shared anatomical avian geometries
  const torsoPts = [
    new THREE.Vector2(0.002, -0.132),
    new THREE.Vector2(0.022, -0.112),
    new THREE.Vector2(0.046, -0.066),
    new THREE.Vector2(0.066, -0.010),
    new THREE.Vector2(0.070, 0.044),
    new THREE.Vector2(0.054, 0.088),
    new THREE.Vector2(0.028, 0.114),
    new THREE.Vector2(0.002, 0.122),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 16);
  torsoGeo.rotateX(Math.PI * 0.5);
  torsoGeo.scale(0.92, 0.96, 1.0);
  torsoGeo.computeVertexNormals();

  const neckGeo = new THREE.CylinderGeometry(0.028, 0.044, 0.072, 12);
  const headGeo = new THREE.SphereGeometry(0.036, 12, 10);
  headGeo.scale(0.90, 0.96, 1.16);
  const cereGeo = new THREE.SphereGeometry(0.012, 8, 6);
  cereGeo.scale(1.1, 0.72, 0.9);
  const beakGeo = new THREE.ConeGeometry(0.0095, 0.034, 8);
  beakGeo.rotateX(Math.PI * 0.5);
  const eyeRingGeo = new THREE.SphereGeometry(0.0068, 8, 6);
  const pupilGeo = new THREE.SphereGeometry(0.0042, 6, 6);

  const tailGeo = createPigeonTailFanGeo();
  const tailBandGeo = new THREE.BoxGeometry(0.095, 0.008, 0.026);

  const leftWingGeo = createPigeonWingGeo(1, 0.255, 0.122);
  const rightWingGeo = createPigeonWingGeo(-1, 0.255, 0.122);
  const leftCovertGeo = createPigeonWingGeo(1, 0.148, 0.078);
  const rightCovertGeo = createPigeonWingGeo(-1, 0.148, 0.078);
  const leftWingBarGeo = createPigeonWingGeo(1, 0.112, 0.024);
  const rightWingBarGeo = createPigeonWingGeo(-1, 0.112, 0.024);

  // Articulated Legs & 3-toed splayed feet pivoted from hip (y = 0.068) so toe soles sit cleanly at y = 0.002
  const thighGeo = new THREE.CylinderGeometry(0.013, 0.008, 0.028, 8);
  const tarsusGeo = new THREE.CylinderGeometry(0.0045, 0.0042, 0.046, 6);
  const toeGeo = new THREE.CylinderGeometry(0.0028, 0.0022, 0.028, 5);
  toeGeo.rotateX(Math.PI * 0.5);

  // Radial contact-shadow texture under ground birds
  let shadowTex: THREE.DataTexture | null = null;
  if (typeof document !== 'undefined') {
    const s = 64;
    const data = new Uint8Array(s * s * 4);
    for (let y = 0; y < s; y++) {
      const ny = (y / (s - 1)) * 2 - 1;
      for (let x = 0; x < s; x++) {
        const nx = (x / (s - 1)) * 2 - 1;
        const r2 = nx * nx + ny * ny;
        const a = r2 >= 1 ? 0 : Math.pow(1 - r2, 2.2) * 105;
        const idx = (y * s + x) * 4;
        data[idx] = 16;
        data[idx + 1] = 18;
        data[idx + 2] = 24;
        data[idx + 3] = Math.round(a);
      }
    }
    shadowTex = new THREE.DataTexture(data, s, s, THREE.RGBAFormat);
    shadowTex.needsUpdate = true;
  }
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    color: 0x101218,
    transparent: true,
    opacity: shadowTex ? 0.85 : 0.30,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const shadowDiscGeo = new THREE.CircleGeometry(0.125, 14);
  shadowDiscGeo.rotateX(-Math.PI * 0.5);

  const eyeAmberMat = new THREE.MeshStandardMaterial({ color: 0xe68422, roughness: 0.22 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x111216, roughness: 0.15 });
  const cereMat = new THREE.MeshStandardMaterial({ color: 0xede6da, roughness: 0.65 });

  const palettes: Record<
    CourtyardPigeonSpecies,
    {
      body: THREE.MeshStandardMaterial;
      wing: THREE.MeshStandardMaterial;
      neckIridescent: THREE.MeshStandardMaterial;
      accentDark: THREE.MeshStandardMaterial;
      beak: THREE.MeshStandardMaterial;
      feet: THREE.MeshStandardMaterial;
    }
  > = {
    blue_rock_pigeon: {
      body: new THREE.MeshStandardMaterial({ color: 0x8d97a4, roughness: 0.68, metalness: 0.05 }),
      wing: new THREE.MeshStandardMaterial({ color: 0x768190, roughness: 0.70, metalness: 0.04 }),
      neckIridescent: new THREE.MeshStandardMaterial({ color: 0x35584f, roughness: 0.42, metalness: 0.24 }),
      accentDark: new THREE.MeshStandardMaterial({ color: 0x262c35, roughness: 0.62, metalness: 0.06 }),
      beak: new THREE.MeshStandardMaterial({ color: 0x32353c, roughness: 0.45 }),
      feet: new THREE.MeshStandardMaterial({ color: 0xc26c62, roughness: 0.55 }),
    },
    white_dove: {
      body: new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.70, metalness: 0.02 }),
      wing: new THREE.MeshStandardMaterial({ color: 0xe8e2d6, roughness: 0.72, metalness: 0.02 }),
      neckIridescent: new THREE.MeshStandardMaterial({ color: 0xf0ece2, roughness: 0.62, metalness: 0.04 }),
      accentDark: new THREE.MeshStandardMaterial({ color: 0xd4ccbd, roughness: 0.72 }),
      beak: new THREE.MeshStandardMaterial({ color: 0xc88074, roughness: 0.48 }),
      feet: new THREE.MeshStandardMaterial({ color: 0xc5756b, roughness: 0.55 }),
    },
    ringneck_dove: {
      body: new THREE.MeshStandardMaterial({ color: 0xdfd1bc, roughness: 0.72, metalness: 0.02 }),
      wing: new THREE.MeshStandardMaterial({ color: 0xcbb9a1, roughness: 0.74, metalness: 0.02 }),
      neckIridescent: new THREE.MeshStandardMaterial({ color: 0x5c4b3f, roughness: 0.64 }),
      accentDark: new THREE.MeshStandardMaterial({ color: 0x4b3f36, roughness: 0.68 }),
      beak: new THREE.MeshStandardMaterial({ color: 0x4b423c, roughness: 0.48 }),
      feet: new THREE.MeshStandardMaterial({ color: 0xc0766b, roughness: 0.55 }),
    },
  };

  function buildPigeon(
    species: CourtyardPigeonSpecies,
    scale: number,
    grounded: boolean,
  ): Omit<
    CourtyardPigeonController,
    'mode' | 'baseX' | 'baseZ' | 'phase' | 'behavior' | 'spatialEmitter'
  > {
    const pMat = palettes[species];
    const root = new THREE.Group();
    root.scale.setScalar(scale);

    // Body rig pivoted at hip height (y=0.070 when grounded) so articulated feet step cleanly on floor y=0
    const hipY = grounded ? 0.070 : 0.0;
    const bodyCenterOffsetY = grounded ? 0.048 : 0.0;
    const bodyPivot = new THREE.Group();
    bodyPivot.position.y = hipY;
    root.add(bodyPivot);

    const torso = new THREE.Mesh(torsoGeo, pMat.body);
    torso.position.y = bodyCenterOffsetY;
    torso.rotation.x = grounded ? -0.14 : 0; // slight natural upright chest posture
    torso.castShadow = grounded;
    bodyPivot.add(torso);

    // Articulated Head & Neck Pivot (pitches down toward grain without dipping below y=0)
    const headPivot = new THREE.Group();
    headPivot.position.set(0, bodyCenterOffsetY + 0.044, 0.082);

    const neck = new THREE.Mesh(neckGeo, pMat.neckIridescent);
    neck.position.set(0, 0.018, 0.008);
    neck.rotation.x = 0.30;
    headPivot.add(neck);

    const head = new THREE.Mesh(headGeo, pMat.body);
    head.position.set(0, 0.048, 0.024);
    headPivot.add(head);

    const cere = new THREE.Mesh(cereGeo, cereMat);
    cere.position.set(0, 0.049, 0.058);
    const beak = new THREE.Mesh(beakGeo, pMat.beak);
    beak.position.set(0, 0.043, 0.075);
    beak.rotation.x = 0.22;
    headPivot.add(cere, beak);

    for (const ex of [-0.028, 0.028]) {
      const eye = new THREE.Mesh(eyeRingGeo, eyeAmberMat);
      eye.position.set(ex, 0.056, 0.038);
      const pupil = new THREE.Mesh(pupilGeo, pupilMat);
      pupil.position.set(ex * 1.06, 0.056, 0.040);
      headPivot.add(eye, pupil);
    }
    bodyPivot.add(headPivot);

    // Fanned Tail Feathers + Dark Terminal Band
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, bodyCenterOffsetY + 0.006, -0.104);
    tailPivot.rotation.x = grounded ? -0.10 : 0.06;
    const tailMain = new THREE.Mesh(tailGeo, pMat.wing);
    const tailBand = new THREE.Mesh(tailBandGeo, pMat.accentDark);
    tailBand.position.set(0, 0.001, -0.128);
    tailPivot.add(tailMain, tailBand);
    bodyPivot.add(tailPivot);

    // Full-span Sculpted Airfoil Wings attached to shoulder pivots so grounded birds can fold flush OR unfold & fly!
    const leftWingPivot = new THREE.Group();
    leftWingPivot.position.set(0.044, bodyCenterOffsetY + 0.020, 0.030);
    const lMain = new THREE.Mesh(leftWingGeo, pMat.wing);
    const lCov = new THREE.Mesh(leftCovertGeo, pMat.accentDark);
    lCov.position.set(0.004, 0.008, 0.006);
    const lBar = new THREE.Mesh(leftWingBarGeo, pMat.accentDark);
    lBar.scale.set(1.0, 0.45, 1.0);
    lBar.position.set(0.075, 0.006, -0.028);
    leftWingPivot.add(lMain, lCov, lBar);

    const rightWingPivot = new THREE.Group();
    rightWingPivot.position.set(-0.044, bodyCenterOffsetY + 0.020, 0.030);
    const rMain = new THREE.Mesh(rightWingGeo, pMat.wing);
    const rCov = new THREE.Mesh(rightCovertGeo, pMat.accentDark);
    rCov.position.set(-0.004, 0.008, 0.006);
    const rBar = new THREE.Mesh(rightWingBarGeo, pMat.accentDark);
    rBar.scale.set(1.0, 0.45, 1.0);
    rBar.position.set(-0.075, 0.006, -0.028);
    rightWingPivot.add(rMain, rCov, rBar);

    if (grounded) {
      leftWingPivot.quaternion.copy(_foldLeftQuat);
      rightWingPivot.quaternion.copy(_foldRightQuat);
      leftWingPivot.scale.set(0.72, 1.0, 0.88);
      rightWingPivot.scale.set(0.72, 1.0, 0.88);
    }
    bodyPivot.add(leftWingPivot, rightWingPivot);

    // Articulated Hip Leg Pivots (feet at -0.065 below hip y=0.068 -> y=+0.003 floor)
    const leftLegPivot = new THREE.Group();
    leftLegPivot.position.set(0.024, hipY, -0.002);
    const rightLegPivot = new THREE.Group();
    rightLegPivot.position.set(-0.024, hipY, -0.002);

    let shadowMesh: THREE.Mesh | null = null;
    if (grounded) {
      for (const legPivot of [leftLegPivot, rightLegPivot]) {
        const thigh = new THREE.Mesh(thighGeo, pMat.body);
        thigh.position.set(0, -0.006, 0);
        thigh.rotation.x = 0.16;

        const tarsus = new THREE.Mesh(tarsusGeo, pMat.feet);
        tarsus.position.set(0, -0.041, 0.002);
        tarsus.rotation.x = -0.10;
        legPivot.add(thigh, tarsus);

        for (const toeAngle of [-0.36, 0, 0.36]) {
          const toe = new THREE.Mesh(toeGeo, pMat.feet);
          toe.position.set(
            Math.sin(toeAngle) * 0.011,
            -0.064,
            0.014 + Math.cos(toeAngle) * 0.006,
          );
          toe.rotation.y = toeAngle;
          legPivot.add(toe);
        }
        const hallux = new THREE.Mesh(toeGeo, pMat.feet);
        hallux.scale.set(0.9, 0.9, 0.65);
        hallux.position.set(0, -0.064, -0.010);
        legPivot.add(hallux);
      }
      root.add(leftLegPivot, rightLegPivot);

      shadowMesh = new THREE.Mesh(shadowDiscGeo, shadowMat);
      shadowMesh.position.set(0, 0.003, 0.01);
      root.add(shadowMesh);
    }

    flockGroup.add(root);
    return {
      root,
      bodyPivot,
      headPivot,
      leftWingPivot,
      rightWingPivot,
      leftLegPivot,
      rightLegPivot,
      tailPivot,
      shadowMesh,
      scale,
    };
  }

  const pigeons: CourtyardPigeonController[] = [];

  // 5 Golden Temple Rice/Maize Grain Clusters in clear walkable Pashupatinath courtyard flagstones,
  // with 2 grounded foraging pigeons anchored directly to EACH grain cluster!
  const grainClusters: Array<[number, number]> = [
    [-28.0, 8.2],
    [-29.2, 9.6],
    [-21.5, -6.7],
    [-15.0, 16.0],
    [16.0, 21.5],
  ];

  const grainMat = new THREE.MeshStandardMaterial({ color: 0xe6be5a, roughness: 0.68 });
  const grainGeo = new THREE.SphereGeometry(0.012, 5, 4);
  grainGeo.scale(1.45, 0.62, 0.88);
  grainClusters.forEach(([gx, gz], cIdx) => {
    for (let g = 0; g < 11; g++) {
      const a = (g / 11) * Math.PI * 2 + cIdx * 0.7;
      const r = g === 0 ? 0.02 : 0.06 + ((g * 37) % 11) * 0.028;
      const seed = new THREE.Mesh(grainGeo, grainMat);
      seed.position.set(gx + Math.cos(a) * r, courtyardY + 0.006, gz + Math.sin(a) * r);
      seed.rotation.y = a * 1.7;
      flockGroup.add(seed);
    }
  });

  const groundPigeonSpecs: Array<{
    clusterIdx: number;
    species: CourtyardPigeonSpecies;
    scale: number;
    initialYaw: number;
  }> = [
    { clusterIdx: 0, species: 'blue_rock_pigeon', scale: 1.32, initialYaw: 0.8 },
    { clusterIdx: 0, species: 'white_dove', scale: 1.28, initialYaw: -2.2 },
    { clusterIdx: 1, species: 'blue_rock_pigeon', scale: 1.26, initialYaw: 2.4 },
    { clusterIdx: 1, species: 'ringneck_dove', scale: 1.28, initialYaw: -0.7 },
    { clusterIdx: 2, species: 'blue_rock_pigeon', scale: 1.34, initialYaw: 1.2 },
    { clusterIdx: 2, species: 'white_dove', scale: 1.26, initialYaw: -1.9 },
    { clusterIdx: 3, species: 'blue_rock_pigeon', scale: 1.30, initialYaw: 0.4 },
    { clusterIdx: 3, species: 'ringneck_dove', scale: 1.26, initialYaw: -2.7 },
    { clusterIdx: 4, species: 'blue_rock_pigeon', scale: 1.30, initialYaw: 1.8 },
    { clusterIdx: 4, species: 'white_dove', scale: 1.28, initialYaw: -1.2 },
  ];

  groundPigeonSpecs.forEach((spec, idx) => {
    const [gx, gz] = grainClusters[spec.clusterIdx];
    const phase = idx * 1.15;
    const behavior = createPigeonBehaviorState(gx, courtyardY, gz, phase, spec.initialYaw);
    // Start each pair on opposite sides of their grain cluster facing inward toward the seeds
    const sideAngle = (idx % 2 === 0 ? 0 : Math.PI) + spec.clusterIdx * 0.8;
    behavior.x = gx + Math.cos(sideAngle) * 0.24;
    behavior.z = gz + Math.sin(sideAngle) * 0.24;
    behavior.yaw = Math.atan2(gx - behavior.x, gz - behavior.z);

    const bird = buildPigeon(spec.species, spec.scale, true);
    // Start pigeon #8 perched/settled inside the visible Main Pagoda NW marked nest site,
    // and stagger Cluster 3 (#6/#7) & #9 cooldowns so players see coordinated nesting flocks launch naturally
    if (idx === 8 && nestSites[1]) {
      triggerPigeonNesting(behavior, nestSites[1], true);
      behavior.nestRestDuration = 14.0;
    } else if (idx === 6) {
      behavior.nestCooldown = 1.2;
    } else if (idx === 7) {
      behavior.nestCooldown = 1.3;
    } else if (idx === 9) {
      behavior.nestCooldown = 9.5;
    } else {
      behavior.nestCooldown = 15.0 + idx * 3.1;
    }

    bird.root.position.set(behavior.x, behavior.y, behavior.z);
    bird.root.rotation.y = behavior.yaw;
    const spatialEmitter = new PigeonSpatialSoundEmitter(
      `pashupati-ground-pigeon-${idx}`,
      phase + 1.0,
      behavior.x,
      behavior.y,
      behavior.z,
    );
    bird.root.userData.spatialSoundEmitter = spatialEmitter;
    bird.root.userData.pigeonState = behavior.pigeonState;
    pigeons.push({
      ...bird,
      mode: 'peck',
      baseX: gx,
      baseZ: gz,
      phase,
      behavior,
      spatialEmitter,
      flockCoordinator,
    });
  });

  // 6 Sculpted Circling Overhead Courtyard Pigeons & Doves
  const flyingSpecies: CourtyardPigeonSpecies[] = [
    'white_dove',
    'blue_rock_pigeon',
    'white_dove',
    'ringneck_dove',
    'blue_rock_pigeon',
    'white_dove',
  ];
  for (let idx = 0; idx < 6; idx++) {
    const bird = buildPigeon(flyingSpecies[idx], 1.35, false);
    bird.root.position.set(18.5, 15.5, 0);
    const behavior = createPigeonBehaviorState(0, 15.5, 0, idx * 1.05, 0);
    behavior.pigeonState = 'frightened/flying';
    const spatialEmitter = new PigeonSpatialSoundEmitter(
      `pashupati-sky-pigeon-${idx}`,
      idx * 1.05 + 31.0,
      18.5,
      15.5,
      0,
    );
    spatialEmitter.lastPigeonState = 'frightened/flying';
    bird.root.userData.spatialSoundEmitter = spatialEmitter;
    bird.root.userData.pigeonState = behavior.pigeonState;
    pigeons.push({
      ...bird,
      mode: 'circle',
      baseX: 0,
      baseZ: 0,
      phase: idx * 1.05,
      behavior,
      spatialEmitter,
      flockCoordinator,
    });
  }

  return { group: flockGroup, pigeons, nestSites, flockCoordinator, nestHitTargets };
}

const _nestAmbientCooldowns = new WeakMap<PigeonNestSite, number>();

function computeNestSpatialPanAndGain(
  siteX: number,
  siteY: number,
  siteZ: number,
  px: number,
  py: number,
  pz: number,
  fwdX: number,
  fwdZ: number,
  maxDist = 14.0,
): { pan: number; distanceGain: number } {
  const dx = siteX - px;
  const dy = siteY - (py + 1.45);
  const dz = siteZ - pz;
  const dist = Math.hypot(dx, dy, dz);
  if (dist < 0.08) return { pan: 0, distanceGain: 1 };
  const fLen = Math.hypot(fwdX, fwdZ) || 1;
  const fx = fwdX / fLen;
  const fz = fwdZ / fLen;
  const rx = -fz;
  const rz = fx;
  const pan = THREE.MathUtils.clamp((dx * rx + dz * rz) / dist, -1, 1);
  const distanceGain = THREE.MathUtils.clamp(1 - dist / maxDist, 0.0, 1.0);
  return { pan, distanceGain };
}

const _defaultNestCoordinatorCache = new Map<number, PigeonFlockCoordinator>();
function getDefaultFlockCoordinator(courtyardY: number): PigeonFlockCoordinator {
  const key = Math.round(courtyardY * 100);
  let coord = _defaultNestCoordinatorCache.get(key);
  if (!coord) {
    coord = new PigeonFlockCoordinator({
      flockStartleRadius: PIGEON_FLOCK_STARTLE_RADIUS,
      nestSites: getCourtyardPigeonNestSites(courtyardY),
    });
    _defaultNestCoordinatorCache.set(key, coord);
  }
  return coord;
}

/**
 * Updates courtyard pigeon & dove animations with realistic walking stride + head-bobbing,
 * seed-directed pecking, proximity coo awareness, simultaneous flock startle takeoff,
 * nesting site visits, and circling overhead doves while ensuring pigeons never sink below `courtyardY`.
 */
export function updateCourtyardPigeons(
  pigeons: ReadonlyArray<CourtyardPigeonController>,
  courtyardY: number,
  t: number,
  ctx?: CourtyardPigeonsUpdateContext,
): void {
  const dt = Math.max(0.008, Math.min(0.05, ctx?.dt ?? 0.016));
  const hasPlayer =
    ctx?.isPlaying !== false &&
    typeof ctx?.playerLocalX === 'number' &&
    typeof ctx?.playerLocalZ === 'number';
  const px = ctx?.playerLocalX ?? 0;
  const pz = ctx?.playerLocalZ ?? 0;

  const originX = ctx?.worldOriginX ?? 0;
  const originZ = ctx?.worldOriginZ ?? 0;
  let cooCandidate: { pan: number; gain: number } | null = null;
  let flushCount = 0;
  let flushPanSum = 0;

  const groundControllers: CourtyardPigeonController[] = [];
  const groundBehaviors: PigeonBehaviorState[] = [];
  const stepResults = new Map<CourtyardPigeonController, ReturnType<typeof stepPigeonBehavior>>();
  const initialStartledGroundIndices: number[] = [];

  // Pass 1: Step individual ground pigeon behaviors and detect any player-triggered startles
  for (let i = 0; i < pigeons.length; i++) {
    const pg = pigeons[i];
    if (pg.mode !== 'peck') continue;
    const gIdx = groundControllers.length;
    groundControllers.push(pg);
    groundBehaviors.push(pg.behavior);

    pg.behavior.homeY = courtyardY;
    const res = stepPigeonBehavior(pg.behavior, {
      dt,
      elapsed: t,
      playerX: ctx?.playerLocalX,
      playerY: ctx?.playerY,
      playerZ: ctx?.playerLocalZ,
      playerForwardX: ctx?.playerForwardX,
      playerForwardZ: ctx?.playerForwardZ,
      isPlaying: ctx?.isPlaying,
      maxVerticalFlushDiff: 2.6,
    });
    stepResults.set(pg, res);
    if (res.triggeredFlyAway) {
      initialStartledGroundIndices.push(gIdx);
    }
  }

  const coordinator = pigeons[0]?.flockCoordinator ?? getDefaultFlockCoordinator(courtyardY);
  if (hasPlayer && initialStartledGroundIndices.length > 0) {
    coordinator.propagateSimultaneousStartle(
      groundBehaviors,
      initialStartledGroundIndices,
      px,
      pz,
    );
  }
  if (ctx?.dt !== undefined && ctx?.isPlaying !== false) {
    coordinator.updateNestingCycle(
      groundBehaviors,
      t,
      hasPlayer ? px : undefined,
      hasPlayer ? pz : undefined,
      4,
    );
  }

  // Pass 2: Sync spatial sound emitters and articulated 3D mesh transforms for all pigeons
  for (let i = 0; i < pigeons.length; i++) {
    const pg = pigeons[i];
    if (pg.mode === 'peck') {
      const b = pg.behavior;
      const res = stepResults.get(pg)!;
      const clampedY = Math.max(courtyardY, b.y);
      pg.root.userData.pigeonState = b.pigeonState;
      pg.root.userData.pigeonLifecycleState = b.state;

      const emitterRes = pg.spatialEmitter.update({
        dt,
        elapsed: t,
        pigeonState: b.pigeonState,
        worldX: originX + b.x,
        worldY: clampedY,
        worldZ: originZ + b.z,
        distToPlayer: res.distToPlayer,
        isNearby: res.isNearby,
        isPlaying: ctx?.isPlaying !== false,
        pan: res.pan,
        distanceGain: res.distanceGain,
        suppressWingFlap: b.state === 'nesting',
        callbacks: {
          onCoo: ctx?.onSpatialCoo,
          onWingFlap: ctx?.onSpatialWingFlap,
        },
      });

      if (res.triggeredCoo || emitterRes.triggeredCoo) {
        cooCandidate = { pan: res.pan, gain: res.distanceGain };
      }
      if (res.triggeredFlyAway || emitterRes.triggeredWingFlap) {
        flushCount++;
        flushPanSum += res.pan;
      }

      pg.root.position.set(b.x, clampedY, b.z);
      const isGroundedState = b.pigeonState === 'pecking/idle';
      pg.root.rotation.order = 'YXZ';
      pg.root.rotation.set(isGroundedState ? 0 : b.bodyPitch, b.yaw, b.bodyRoll);

      // Keep hip pivot steady while grounded; lean upper torso on pecking or nest settling
      pg.bodyPivot.position.y = 0.070 + b.bodyYOffset;
      pg.bodyPivot.rotation.x = isGroundedState ? Math.max(0, b.bodyPitch) : 0;
      pg.headPivot.position.z = 0.082 + b.headBobZ;
      pg.headPivot.rotation.set(b.headPitch, b.headYaw, 0);
      pg.tailPivot.rotation.x = b.tailPitch;

      // Articulated stepping legs with natural stride foot lift (tucked when nesting or airborne)
      pg.leftLegPivot.position.y = 0.070 + Math.abs(b.leftLegSwing) * 0.020 + b.bodyYOffset;
      pg.rightLegPivot.position.y = 0.070 + Math.abs(b.rightLegSwing) * 0.020 + b.bodyYOffset;
      pg.leftLegPivot.rotation.x = b.leftLegSwing;
      pg.rightLegPivot.rotation.x = b.rightLegSwing;

      // Smoothly SLERP wings between flush-folded flank pose and spread flapping wings!
      if (b.wingSpread <= 0.001) {
        pg.leftWingPivot.quaternion.copy(_foldLeftQuat);
        pg.rightWingPivot.quaternion.copy(_foldRightQuat);
        pg.leftWingPivot.scale.set(0.72, 1.0, 0.88);
        pg.rightWingPivot.scale.set(0.72, 1.0, 0.88);
      } else {
        _spreadEuler.set(0, 0, b.wingFlapAngle, 'YXZ');
        _spreadLeftQuat.setFromEuler(_spreadEuler);
        _spreadEuler.set(0, 0, -b.wingFlapAngle, 'YXZ');
        _spreadRightQuat.setFromEuler(_spreadEuler);

        pg.leftWingPivot.quaternion.copy(_foldLeftQuat).slerp(_spreadLeftQuat, b.wingSpread);
        pg.rightWingPivot.quaternion.copy(_foldRightQuat).slerp(_spreadRightQuat, b.wingSpread);
        const sx = THREE.MathUtils.lerp(0.72, 1.0, b.wingSpread);
        const sz = THREE.MathUtils.lerp(0.88, 1.0, b.wingSpread);
        pg.leftWingPivot.scale.set(sx, 1.0, sz);
        pg.rightWingPivot.scale.set(sx, 1.0, sz);
      }

      // Trigger localized nest twig_settle & nest_flutter sounds on nest phase transitions
      const prevNestState = pg.root.userData._prevNestState as string | undefined;
      const prevNestPhase = pg.root.userData._prevNestPhase as string | undefined;
      const prevNestSiteId = pg.root.userData._prevNestSiteId as string | null | undefined;
      const curNestPhase = b.state === 'nesting' ? b.nestingPhase : 'none';
      if (ctx?.onBirdNestSfx) {
        if (b.state === 'nesting' && b.nestSiteId && prevNestPhase === 'inbound' && curNestPhase === 'settled') {
          const { pan, distanceGain } = hasPlayer
            ? computeNestSpatialPanAndGain(
                b.nestTargetX,
                b.nestTargetY,
                b.nestTargetZ,
                px,
                ctx?.playerY ?? courtyardY,
                pz,
                ctx?.playerForwardX ?? 0,
                ctx?.playerForwardZ ?? -1,
                16.0,
              )
            : { pan: 0, distanceGain: 0.7 };
          if (distanceGain > 0.06) {
            ctx.onBirdNestSfx({
              nestId: b.nestSiteId,
              kind: 'twig_settle',
              x: originX + b.nestTargetX,
              y: b.nestTargetY,
              z: originZ + b.nestTargetZ,
              pan,
              distanceGain,
            });
          }
        } else if (prevNestState === 'nesting' && b.state === 'returning' && prevNestSiteId) {
          const prevSite = coordinator.nestSites.find((s) => s.id === prevNestSiteId);
          const sx = prevSite?.x ?? b.nestTargetX;
          const sy = prevSite?.y ?? b.nestTargetY;
          const sz = prevSite?.z ?? b.nestTargetZ;
          const { pan, distanceGain } = hasPlayer
            ? computeNestSpatialPanAndGain(
                sx,
                sy,
                sz,
                px,
                ctx?.playerY ?? courtyardY,
                pz,
                ctx?.playerForwardX ?? 0,
                ctx?.playerForwardZ ?? -1,
                16.0,
              )
            : { pan: 0, distanceGain: 0.7 };
          if (distanceGain > 0.06) {
            ctx.onBirdNestSfx({
              nestId: prevNestSiteId,
              kind: 'nest_flutter',
              x: originX + sx,
              y: sy,
              z: originZ + sz,
              pan,
              distanceGain,
            });
          }
        }
      }
      pg.root.userData._prevNestState = b.state;
      pg.root.userData._prevNestPhase = curNestPhase;
      pg.root.userData._prevNestSiteId = b.nestSiteId;

      if (pg.shadowMesh) {
        const altAboveFloor = Math.max(0, b.y - courtyardY);
        pg.shadowMesh.visible = altAboveFloor < 0.06 && b.pigeonState === 'pecking/idle';
      }
    } else {
      const ang = t * 0.48 + pg.phase;
      const rad = 18.5 + Math.sin(t * 0.3 + pg.phase) * 2.5;
      const cx = Math.cos(ang) * rad;
      const cy = 15.5 + Math.sin(t * 0.9 + pg.phase) * 1.2;
      const cz = Math.sin(ang) * rad;
      pg.root.position.set(cx, cy, cz);
      pg.root.rotation.set(0, -ang + Math.PI, 0);
      pg.spatialEmitter.worldPosition.x = originX + cx;
      pg.spatialEmitter.worldPosition.y = cy;
      pg.spatialEmitter.worldPosition.z = originZ + cz;
      const flap = Math.sin(t * 13.5 + pg.phase) * 0.62;
      pg.leftWingPivot.rotation.set(0, 0, flap);
      pg.rightWingPivot.rotation.set(0, 0, -flap);
    }
  }

  // Ambient localized nestling chirps & brooding coos when player approaches any bird nest
  if (ctx?.onBirdNestSfx && hasPlayer && ctx?.isPlaying !== false) {
    const sites = coordinator.nestSites;
    const py = ctx?.playerY ?? courtyardY;
    const fx = ctx?.playerForwardX ?? 0;
    const fz = ctx?.playerForwardZ ?? -1;
    for (let sIdx = 0; sIdx < sites.length; sIdx++) {
      const site = sites[sIdx];
      const dist = Math.hypot(site.x - px, site.z - pz);
      if (dist > 13.5) continue;
      let cd = _nestAmbientCooldowns.get(site) ?? (1.2 + sIdx * 0.7);
      cd -= dt;
      if (cd <= 0) {
        cd = 4.2 + ((Math.sin(t * 3.1 + sIdx * 1.9) * 0.5 + 0.5) * 3.2);
        const { pan, distanceGain } = computeNestSpatialPanAndGain(
          site.x,
          site.y,
          site.z,
          px,
          py,
          pz,
          fx,
          fz,
          14.5,
        );
        if (distanceGain > 0.1) {
          const hasSettledBird = pigeons.some(
            (pg) =>
              pg.mode === 'peck' &&
              pg.behavior.state === 'nesting' &&
              pg.behavior.nestSiteId === site.id &&
              pg.behavior.nestingPhase === 'settled',
          );
          const kind: BirdNestSoundEvent['kind'] = hasSettledBird
            ? Math.sin(t + sIdx) > 0
              ? 'brooding_coo'
              : 'nestling_chirp'
            : 'nestling_chirp';
          ctx.onBirdNestSfx({
            nestId: site.id,
            kind,
            x: originX + site.x,
            y: site.y,
            z: originZ + site.z,
            pan,
            distanceGain,
          });
        }
      }
      _nestAmbientCooldowns.set(site, cd);
    }
  }

  if (flushCount > 0) {
    ctx?.onFlyAway?.(flushPanSum / flushCount, flushCount);
  } else if (cooCandidate) {
    ctx?.onProximityCoo?.(cooCandidate.pan, cooCandidate.gain);
  }
}
