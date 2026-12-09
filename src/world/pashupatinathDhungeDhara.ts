import * as THREE from 'three';
import {
  SACRED_FLAME_UNIFORM_TIME,
  createAnimatedWaterStreamMaterial,
  createRealisticDiyoFireRig,
} from './janakiMandirCraft';
import { PashupatinathPbrMaterials } from './pashupatinathTextures';
import { applyRealisticWaterShader, applyUnderwaterBedCaustics } from './waterShader';

export interface DhungeDharaBuild {
  group: THREE.Group;
  beaconLights: THREE.PointLight[];
  update: (elapsed: number) => void;
}

function createLotusPetalGeo(width: number, height: number, depth: number): THREE.ExtrudeGeometry {
  const hw = width * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(hw * 1.15, height * 0.30, hw * 0.84, height * 0.68);
  shape.quadraticCurveTo(hw * 0.34, height * 0.92, 0, height);
  shape.quadraticCurveTo(-hw * 0.34, height * 0.92, -hw * 0.84, height * 0.68);
  shape.quadraticCurveTo(-hw * 1.15, height * 0.30, 0, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

function createMakaraEarFinGeo(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(0.055, 0.02, 0.11, 0.07);
  shape.quadraticCurveTo(0.145, 0.13, 0.08, 0.165);
  shape.quadraticCurveTo(0.035, 0.125, 0.015, 0.08);
  shape.quadraticCurveTo(-0.015, 0.04, 0, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -0.008);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a rectangular concave-flared Newari Jhingati clay-tile pagoda roof
 * with upturned Kuna corner eaves and standing-seam tile rib corrugations.
 */
function createConcaveRectPagodaRoofGeo(
  outerHalfX: number,
  outerHalfZ: number,
  topHalfX: number,
  topHalfZ: number,
  height: number,
  cornerLift: number,
  segsPerEdge = 24,
  ringSegs = 8,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let side = 0; side < 4; side++) {
    const baseVertOffset = positions.length / 3;
    const isZSide = side === 0 || side === 2;
    const ribCycles = isZSide ? 14 : 6;

    for (let r = 0; r <= ringSegs; r++) {
      const v = r / ringSegs; // 0 = upper ridge saddle, 1 = outer eaves
      const spanX = THREE.MathUtils.lerp(topHalfX, outerHalfX, v);
      const spanZ = THREE.MathUtils.lerp(topHalfZ, outerHalfZ, v);
      const bellY = height * (1 - Math.pow(v, 0.74));

      for (let s = 0; s <= segsPerEdge; s++) {
        const t = s / segsPerEdge;
        const u = t * 2 - 1; // -1 .. +1
        let wx = 0;
        let wz = 0;
        if (side === 0) {
          wx = u * spanX;
          wz = spanZ;
        } else if (side === 1) {
          wx = spanX;
          wz = -u * spanZ;
        } else if (side === 2) {
          wx = -u * spanX;
          wz = -spanZ;
        } else {
          wx = -spanX;
          wz = u * spanZ;
        }

        const cornerFactor = Math.pow(Math.abs(u), 2.35) * Math.pow(v, 1.75);
        const ribWave = Math.sin(t * Math.PI * ribCycles * 2) * 0.011 * v;
        const wy = bellY + cornerFactor * cornerLift + ribWave;

        positions.push(wx, wy, wz);
        uvs.push(t * (isZSide ? 3.2 : 1.5), v * 1.4);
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
 * Generates a curved underside timber/bronze fascia skirt bridging cleanly from a flat
 * eave beam up to the upturned Kuna corners of createConcaveRectPagodaRoofGeo.
 */
function createConcaveRectEaveSkirtGeo(
  outerHalfX: number,
  outerHalfZ: number,
  cornerLift: number,
  baseDrop = 0.024,
  segsPerEdge = 24,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let side = 0; side < 4; side++) {
    const baseVert = positions.length / 3;
    for (let s = 0; s <= segsPerEdge; s++) {
      const t = s / segsPerEdge;
      const u = t * 2 - 1;
      let wx = 0;
      let wz = 0;
      if (side === 0) {
        wx = u * outerHalfX;
        wz = outerHalfZ;
      } else if (side === 1) {
        wx = outerHalfX;
        wz = -u * outerHalfZ;
      } else if (side === 2) {
        wx = -u * outerHalfX;
        wz = -outerHalfZ;
      } else {
        wx = -outerHalfX;
        wz = u * outerHalfZ;
      }
      const topY = Math.pow(Math.abs(u), 2.35) * cornerLift + 0.008;
      positions.push(wx, topY, wz);
      positions.push(wx, -baseDrop, wz);
      uvs.push(t, 1);
      uvs.push(t, 0);
    }

    for (let s = 0; s < segsPerEdge; s++) {
      const a = baseVert + s * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c);
      indices.push(b, d, c);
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
 * Builds an authentic, richly detailed traditional Nepali Dhunge Dhara (Hiti):
 * - Non-overlapping multi-tiered granite & Dachi Appa brick sunken basin with carved coping & front descent steps
 * - 4 sculpted multi-part Newari carved stone & gilded-bronze Lotus Kalash bollards at corners
 * - Wet stone floor bed with submerged river pebbles & offered brass coins
 * - Animated GLSL rippling clear basin water surface
 * - Traditional Dachi Appa brick & carved Sal-wood shrine niche wall topped with carved Tundal rafters,
 *   Jhingati tile pagoda roof & golden Gajur (strictly zero coplanar overlaps)
 * - Sculpted cast-gold & aged-bronze Makara (crocodile-elephant) waterspout with curved U-trough jaw,
 *   properly seated ivory tusks, curled proboscis & flared aquatic ear-fins
 * - Dual-layer parabolic animated GLSL water jet + expanding concentric splash ripples & airborne spray droplets
 * - Flanking niche Diyo oil lamps + lathe-turned hammered copper/brass Gagri water pitchers & marigold Puja Thali
 */
export function buildDetailedDhungeDhara(mats: PashupatinathPbrMaterials): DhungeDharaBuild {
  const dhara = new THREE.Group();
  dhara.name = 'PashupatiDhungeDhara';
  const beaconLights: THREE.PointLight[] = [];

  const flagstoneMat = mats.graniteFlagstoneMat;
  const graniteMat = mats.granitePlinthMat;
  const sandstoneMat = mats.sandstoneCopingMat;
  const darkBasaltMat = mats.blackBasaltMat;
  const honedBasaltMat = mats.gateBasaltShaftMat;
  const carvedBasaltMat = mats.gateCapitalStoneMat;
  const brickMat = mats.dachiAppaBrickMat;
  const woodMat = mats.carvedSalWoodMat;
  const latticeMat = mats.salLatticeMat;
  const tileMat = mats.jhingatiTileMat;
  const bronzeMat = mats.agedBronzeMat;
  const copperMat = mats.gildedCopperRoofMat;
  const ivoryMat = mats.gateIvoryMat;

  // Smooth cast-gold material (no cabinet-grid texture) for organic Makara sculpture, Kalash tips & coins
  const castGoldMat = new THREE.MeshStandardMaterial({
    color: 0xf4c74e,
    metalness: 0.88,
    roughness: 0.22,
  });

  // =========================================================================
  // 1. MULTI-TIERED SUNKEN STONE HITI BASIN & CARVED COPING WALLS (5.6m x 5.6m)
  // =========================================================================
  // Outer carved granite flagstone apron slab (5.6m x 5.6m x 0.10m) with honed basalt skirt
  const outerApron = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.10, 5.6), flagstoneMat);
  outerApron.position.y = 0.05;
  outerApron.receiveShadow = true;
  outerApron.castShadow = true;
  const apronSkirt = new THREE.Mesh(new THREE.BoxGeometry(5.36, 0.06, 5.36), honedBasaltMat);
  apronSkirt.position.y = 0.13;
  apronSkirt.receiveShadow = true;
  dhara.add(outerApron, apronSkirt);

  // Dark wet sunken basin floor bed inside the raised stone walls (y = 0.16..0.22)
  const wetStoneFloorMat = new THREE.MeshStandardMaterial({
    color: 0x1a2428,
    roughness: 0.22,
    metalness: 0.10,
  });
  const submergedBasinFloorMat = new THREE.MeshStandardMaterial({
    color: 0x355860,
    roughness: 0.56,
    metalness: 0.06,
  });
  applyUnderwaterBedCaustics(submergedBasinFloorMat, {
    causticScale: 2.0,
    strength: 0.95,
  });
  const basinFloor = new THREE.Mesh(new THREE.BoxGeometry(3.64, 0.06, 3.64), submergedBasinFloorMat);
  basinFloor.position.set(0, 0.19, 0.1125);
  basinFloor.receiveShadow = true;
  dhara.add(basinFloor);

  // Submerged smooth river stones & glinting brass offering coins on the wet basin floor
  const pebbleGeo = new THREE.SphereGeometry(0.11, 10, 8);
  const pebbleOffsets: Array<[number, number, number, number]> = [
    [-0.95, 0.225, -0.82, 1.15],
    [-0.45, 0.225, -0.52, 0.85],
    [0.32, 0.225, -0.70, 1.05],
    [0.88, 0.225, -0.45, 1.25],
    [-1.18, 0.225, 0.35, 0.92],
    [0.52, 0.225, 0.62, 1.10],
    [-0.22, 0.225, 0.95, 0.96],
    [1.15, 0.225, 0.25, 0.88],
    [0.08, 0.225, -0.30, 0.78],
  ];
  for (const [px, py, pz, ps] of pebbleOffsets) {
    const peb = new THREE.Mesh(pebbleGeo, carvedBasaltMat);
    peb.scale.set(ps * 1.25, ps * 0.42, ps * 0.95);
    peb.position.set(px, py, pz);
    dhara.add(peb);
  }
  const coinGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.008, 12);
  for (const [cx, cz] of [
    [-0.18, -0.44],
    [0.14, -0.50],
    [0.04, -0.35],
    [-0.32, -0.62],
    [0.26, -0.66],
  ]) {
    const coin = new THREE.Mesh(coinGeo, castGoldMat);
    coin.position.set(cx, 0.226, cz);
    dhara.add(coin);
  }

  // Carved 4-sided raised Dachi Appa brick basin walls (strictly non-overlapping at corners!)
  // Inner pool clear span: X in [-1.82..+1.82], Z in [-1.755..+1.98]
  const wallH = 0.38;
  const wallBaseY = 0.16 + wallH * 0.5; // 0.16..0.54
  const curbSpecs: Array<{ w: number; d: number; x: number; z: number }> = [
    { w: 5.14, d: 0.72, x: 0, z: 2.34 }, // Front (+Z: 1.98..2.70)
    { w: 5.14, d: 0.85, x: 0, z: -2.18 }, // Rear (-Z: -2.605..-1.755)
    { w: 0.75, d: 3.73, x: -2.195, z: 0.1125 }, // Left (-X: -2.57..-1.82, Z: -1.7525..1.9775)
    { w: 0.75, d: 3.73, x: 2.195, z: 0.1125 }, // Right (+X: 1.82..2.57, Z: -1.7525..1.9775)
  ];
  for (const spec of curbSpecs) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(spec.w, wallH, spec.d), brickMat);
    wall.position.set(spec.x, wallBaseY, spec.z);
    wall.castShadow = true;
    wall.receiveShadow = true;
    dhara.add(wall);
  }

  // Sculpted carved-stone corner piers & intermediate pilasters proud of brick faces (zero coplanar overlap)
  for (const [px, pz, pw, pd] of [
    [-2.48, 2.61, 0.26, 0.26],
    [2.48, 2.61, 0.26, 0.26],
    [-2.48, -2.52, 0.26, 0.26],
    [2.48, -2.52, 0.26, 0.26],
    [-1.25, 2.61, 0.26, 0.24],
    [1.25, 2.61, 0.26, 0.24],
    [-2.49, 0.11, 0.24, 0.28],
    [2.49, 0.11, 0.24, 0.28],
  ] as Array<[number, number, number, number]>) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(pw, wallH - 0.004, pd), graniteMat);
    pil.position.set(px, wallBaseY, pz);
    pil.castShadow = true;
    pil.receiveShadow = true;
    dhara.add(pil);
  }

  // Carved honed-granite ashlar inner basin liner (strictly non-overlapping, Y: 0.22..0.54)
  const linerH = 0.32;
  const linerY = 0.22 + linerH * 0.5;
  const innerLinerSpecs: Array<{ w: number; d: number; x: number; z: number }> = [
    { w: 3.64, d: 0.08, x: 0, z: 1.94 },
    { w: 3.64, d: 0.08, x: 0, z: -1.715 },
    { w: 0.08, d: 3.57, x: -1.78, z: 0.1125 },
    { w: 0.08, d: 3.57, x: 1.78, z: 0.1125 },
  ];
  for (const spec of innerLinerSpecs) {
    const liner = new THREE.Mesh(new THREE.BoxGeometry(spec.w, linerH, spec.d), honedBasaltMat);
    liner.position.set(spec.x, linerY, spec.z);
    liner.receiveShadow = true;
    dhara.add(liner);
  }

  // Molded carved-granite coping lip framing the basin top (strictly non-overlapping at corners!)
  const lipH = 0.08;
  const lipY = 0.54 + lipH * 0.5; // 0.54..0.62
  const lipSpecs: Array<{ w: number; d: number; x: number; z: number }> = [
    { w: 5.36, d: 0.82, x: 0, z: 2.34 }, // Front Z: 1.93..2.75
    { w: 5.36, d: 0.94, x: 0, z: -2.18 }, // Rear Z: -2.65..-1.71
    { w: 0.86, d: 3.636, x: -2.25, z: 0.11 }, // Left Z: -1.708..1.928 (clear of Front/Rear!)
    { w: 0.86, d: 3.636, x: 2.25, z: 0.11 }, // Right Z: -1.708..1.928
  ];
  for (const spec of lipSpecs) {
    const lip = new THREE.Mesh(new THREE.BoxGeometry(spec.w, lipH, spec.d), graniteMat);
    lip.position.set(spec.x, lipY, spec.z);
    lip.castShadow = true;
    lip.receiveShadow = true;
    dhara.add(lip);
  }

  // Raised sandstone inner rim curb framing the pool aperture cleanly above the granite coping (y = 0.62..0.648)
  // Front rim is notched around x = -1.35 [-1.53..-1.17] for the Jalahari spillway gutter
  const rimSpecs: Array<{ w: number; d: number; x: number; z: number }> = [
    { w: 0.39, d: 0.12, x: -1.725, z: 1.99 }, // Front-left segment [-1.92..-1.53]
    { w: 3.09, d: 0.12, x: 0.375, z: 1.99 }, // Front-right segment [-1.17..+1.92]
    { w: 3.84, d: 0.12, x: 0, z: -1.77 },
    { w: 0.12, d: 3.636, x: -1.86, z: 0.11 },
    { w: 0.12, d: 3.636, x: 1.86, z: 0.11 },
  ];
  for (const spec of rimSpecs) {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(spec.w, 0.028, spec.d), sandstoneMat);
    rim.position.set(spec.x, 0.634, spec.z);
    rim.receiveShadow = true;
    dhara.add(rim);
  }

  // Two-stepped carved granite ceremonial entrance + interior bathing descent steps on +Z Front Side
  const frontStepLower = new THREE.Mesh(new THREE.BoxGeometry(2.60, 0.11, 0.36), sandstoneMat);
  frontStepLower.position.set(0, 0.055, 2.74);
  frontStepLower.receiveShadow = true;
  const frontStepUpper = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.12, 0.24), graniteMat);
  frontStepUpper.position.set(0, 0.17, 2.66);
  frontStepUpper.receiveShadow = true;
  for (const sx of [-1.42, 1.42]) {
    const cheekBlock = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.32), honedBasaltMat);
    cheekBlock.position.set(sx, 0.12, 2.72);
    cheekBlock.castShadow = true;
    dhara.add(cheekBlock);
  }
  const innerPoolStep1 = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.12, 0.34), sandstoneMat);
  innerPoolStep1.position.set(0, 0.37, 1.72);
  innerPoolStep1.receiveShadow = true;
  const innerPoolStep2 = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.09, 0.32), honedBasaltMat);
  innerPoolStep2.position.set(0, 0.265, 1.38);
  innerPoolStep2.receiveShadow = true;
  dhara.add(frontStepLower, frontStepUpper, innerPoolStep1, innerPoolStep2);

  // Carved Stone Jalahari Spillway Gutter cleanly above coping top (y >= 0.62, zero z-fighting)
  for (const cx of [-0.14, 0.14]) {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.08, 0.84), sandstoneMat);
    cheek.position.set(-1.35 + cx, 0.66, 2.34);
    cheek.castShadow = true;
    dhara.add(cheek);
  }
  const drainBed = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.024, 0.85), wetStoneFloorMat);
  drainBed.position.set(-1.35, 0.632, 2.345);
  const drainSpoutLip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.036, 0.12), graniteMat);
  drainSpoutLip.position.set(-1.35, 0.628, 2.79);
  dhara.add(drainBed, drainSpoutLip);

  // =========================================================================
  // 1B. 4 SCULPTED NEWARI STONE & BRONZE LOTUS KALASH CORNER BOLLARDS
  // =========================================================================
  const bollardPetalGeo = createLotusPetalGeo(0.095, 0.135, 0.022);
  const bollardDrumGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.01, 0.0),
      new THREE.Vector2(0.155, 0.0),
      new THREE.Vector2(0.155, 0.045),
      new THREE.Vector2(0.125, 0.085),
      new THREE.Vector2(0.135, 0.145),
      new THREE.Vector2(0.01, 0.145),
    ],
    24,
  );
  bollardDrumGeo.computeVertexNormals();

  const kalashBodyGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.01, 0.0),
      new THREE.Vector2(0.115, 0.0),
      new THREE.Vector2(0.155, 0.065),
      new THREE.Vector2(0.162, 0.115),
      new THREE.Vector2(0.132, 0.165),
      new THREE.Vector2(0.082, 0.205),
      new THREE.Vector2(0.098, 0.232),
      new THREE.Vector2(0.01, 0.232),
    ],
    24,
  );
  kalashBodyGeo.computeVertexNormals();

  const finialBudGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.004, 0.0),
      new THREE.Vector2(0.068, 0.0),
      new THREE.Vector2(0.042, 0.032),
      new THREE.Vector2(0.062, 0.068),
      new THREE.Vector2(0.036, 0.115),
      new THREE.Vector2(0.012, 0.155),
      new THREE.Vector2(0.002, 0.175),
    ],
    20,
  );
  finialBudGeo.computeVertexNormals();

  const pearlBeadGeo = new THREE.SphereGeometry(0.015, 8, 6);

  for (const [bx, bz] of [
    [-2.35, -2.35],
    [2.35, -2.35],
    [-2.35, 2.35],
    [2.35, 2.35],
  ] as Array<[number, number]>) {
    const bolGroup = new THREE.Group();
    bolGroup.position.set(bx, 0.62, bz);

    // Tiered chamfered granite & sandstone sub-plinth
    const bStep1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.055, 0.42), graniteMat);
    bStep1.position.y = 0.0275;
    bStep1.castShadow = true;
    bStep1.receiveShadow = true;
    const bStep2 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.045, 0.35), sandstoneMat);
    bStep2.position.y = 0.0775;
    bStep2.castShadow = true;

    // Honed basalt waisted drum
    const drum = new THREE.Mesh(bollardDrumGeo, honedBasaltMat);
    drum.position.y = 0.10;
    drum.castShadow = true;

    // 10 Sculpted 3D Lotus Petals ringing the drum in warm sandstone
    for (let p = 0; p < 10; p++) {
      const pa = (p / 10) * Math.PI * 2;
      const petal = new THREE.Mesh(bollardPetalGeo, p % 2 === 0 ? sandstoneMat : graniteMat);
      petal.rotation.order = 'YXZ';
      petal.rotation.y = Math.PI * 0.5 - pa;
      petal.rotation.x = 0.46;
      petal.position.set(Math.cos(pa) * 0.132, 0.135, Math.sin(pa) * 0.132);
      bolGroup.add(petal);
    }

    // Aged-bronze astragal ring + 8 gilded brass pearls
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.138, 0.017, 8, 22), bronzeMat);
    belt.rotation.x = Math.PI * 0.5;
    belt.position.y = 0.245;
    for (let b = 0; b < 8; b++) {
      const ba = (b / 8) * Math.PI * 2;
      const pearl = new THREE.Mesh(pearlBeadGeo, castGoldMat);
      pearl.position.set(Math.cos(ba) * 0.152, 0.245, Math.sin(ba) * 0.152);
      bolGroup.add(pearl);
    }

    // Carved sandstone Kalash vessel + gilded belly band + bronze neck collar + gilded lotus-bud finial
    const kalash = new THREE.Mesh(kalashBodyGeo, sandstoneMat);
    kalash.position.y = 0.245;
    kalash.castShadow = true;

    const bellyBand = new THREE.Mesh(new THREE.TorusGeometry(0.160, 0.013, 8, 22), bronzeMat);
    bellyBand.rotation.x = Math.PI * 0.5;
    bellyBand.position.y = 0.355;

    const neckCollar = new THREE.Mesh(new THREE.TorusGeometry(0.086, 0.014, 8, 20), bronzeMat);
    neckCollar.rotation.x = Math.PI * 0.5;
    neckCollar.position.y = 0.468;

    const finial = new THREE.Mesh(finialBudGeo, castGoldMat);
    finial.position.y = 0.477;
    finial.castShadow = true;

    bolGroup.add(bStep1, bStep2, drum, belt, kalash, bellyBand, neckCollar, finial);
    dhara.add(bolGroup);
  }

  // Animated Realistic GLSL Rippling Clear Pool Water Surface (y = 0.34m, strictly inside innerLiner!)
  const basinPoolMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.06,
    metalness: 0.0,
    envMapIntensity: 0.12,
    transparent: true,
    opacity: 1.0,
    depthWrite: false,
  });
  applyRealisticWaterShader(basinPoolMat, SACRED_FLAME_UNIFORM_TIME, {
    mode: 'pond',
    clearBasin: true,
    deepTint: 0x075a8e,
    shallowTint: 0x24cde6,
    flowSpeed: 0.95,
    maxRadius: 2.2,
    causticScale: 2.0,
  });
  const basinWater = new THREE.Mesh(new THREE.PlaneGeometry(3.44, 3.52, 24, 24), basinPoolMat);
  basinWater.rotation.x = -Math.PI * 0.5;
  basinWater.position.set(0, 0.34, 0.1125);
  basinWater.userData.noMerge = true;
  basinWater.userData.nonCollidable = true;
  dhara.add(basinWater);

  // =========================================================================
  // 2. CARVED BRICK, STONE & TIMBER SHRINE NICHE WALL + JHINGATI PAGODA ROOF
  // =========================================================================
  const shrineWallZ = -2.18;
  const shrineBaseY = 0.62;

  // Stepped honed basalt & granite shrine sill (y = 0.62..0.80)
  const shrinePlinth = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.18, 1.04), honedBasaltMat);
  shrinePlinth.position.set(0, shrineBaseY + 0.09, shrineWallZ);
  shrinePlinth.castShadow = true;
  shrinePlinth.receiveShadow = true;
  dhara.add(shrinePlinth);

  // Main Dachi Appa brick backdrop wall (2.14m wide x 1.48m tall -> X in [-1.07, 1.07], Y in [0.80, 2.28], Z in [shrineWallZ-0.39, +0.39])
  // Strictly narrower than outer pilasters so side faces NEVER Z-fight!
  const brickCore = new THREE.Mesh(new THREE.BoxGeometry(2.14, 1.48, 0.78), brickMat);
  brickCore.position.set(0, shrineBaseY + 0.92, shrineWallZ);
  brickCore.castShadow = true;
  brickCore.receiveShadow = true;
  dhara.add(brickCore);

  // Recessed central stone arch niche (Deva-Kotha) with jambs, sill, lintel & gilded Torana hood
  const nicheSill = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.08, 0.20), graniteMat);
  nicheSill.position.set(0, shrineBaseY + 0.22, shrineWallZ + 0.43);
  const nicheLintel = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.10, 0.20), graniteMat);
  nicheLintel.position.set(0, shrineBaseY + 1.40, shrineWallZ + 0.43);
  for (const jx of [-0.47, 0.47]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.08, 0.14), graniteMat);
    jamb.position.set(jx, shrineBaseY + 0.80, shrineWallZ + 0.42);
    jamb.castShadow = true;
    dhara.add(jamb);
  }
  // Recessed dark basalt niche backing panel (z = +0.405, recessed inside jambs at +0.49)
  const nicheBack = new THREE.Mesh(new THREE.BoxGeometry(0.81, 1.08, 0.03), darkBasaltMat);
  nicheBack.position.set(0, shrineBaseY + 0.80, shrineWallZ + 0.405);
  dhara.add(nicheSill, nicheLintel, nicheBack);

  // Sculpted Gilded Torana Arch framing the top of the niche (proud of brick wall at z = +0.49)
  const nicheArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.41, 0.044, 10, 24, Math.PI),
    castGoldMat,
  );
  nicheArch.position.set(0, shrineBaseY + 1.02, shrineWallZ + 0.49);
  const nicheArchInner = new THREE.Mesh(
    new THREE.TorusGeometry(0.35, 0.022, 8, 20, Math.PI),
    bronzeMat,
  );
  nicheArchInner.position.set(0, shrineBaseY + 1.02, shrineWallZ + 0.49);
  const archApex = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.19, 8), castGoldMat);
  archApex.position.set(0, shrineBaseY + 1.50, shrineWallZ + 0.50);
  dhara.add(nicheArch, nicheArchInner, archApex);

  // Sculpted flanking honed-basalt pilasters (X: ±[1.03..1.27], cleanly proud of brickCore ±1.07!)
  for (const sx of [-1, 1] as const) {
    const pilBase = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.08, 0.92), graniteMat);
    pilBase.position.set(sx * 1.15, shrineBaseY + 0.22, shrineWallZ);
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.32, 0.86), honedBasaltMat);
    pilaster.position.set(sx * 1.15, shrineBaseY + 0.92, shrineWallZ);
    pilaster.castShadow = true;
    pilaster.receiveShadow = true;
    // Stepped stone capital resting cleanly on pilaster (Y: 1.58..1.68, stopping right under timberBeam!)
    const pilCap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.10, 0.94), graniteMat);
    pilCap.position.set(sx * 1.15, shrineBaseY + 1.63, shrineWallZ);

    // Traditional Newari carved Sal-wood Ankhe Jhyal lattice window (sx * 0.78)
    const winX = sx * 0.78;
    const winBack = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.46, 0.024), darkBasaltMat);
    winBack.position.set(winX, shrineBaseY + 0.94, shrineWallZ + 0.402);
    const winFrameTop = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.055, 0.07), woodMat);
    winFrameTop.position.set(winX, shrineBaseY + 1.20, shrineWallZ + 0.42);
    const winFrameBot = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.055, 0.07), woodMat);
    winFrameBot.position.set(winX, shrineBaseY + 0.68, shrineWallZ + 0.42);
    for (const wx of [-0.16, 0.16]) {
      const stile = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.465, 0.07), woodMat);
      stile.position.set(winX + wx, shrineBaseY + 0.94, shrineWallZ + 0.42);
      dhara.add(stile);
    }
    for (const lx of [-0.06, 0.06]) {
      const barV = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.46, 0.022), latticeMat);
      barV.position.set(winX + lx, shrineBaseY + 0.94, shrineWallZ + 0.420);
      dhara.add(barV);
    }
    for (const ly of [-0.11, 0, 0.11]) {
      const barH = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.022, 0.022), latticeMat);
      barH.position.set(winX, shrineBaseY + 0.94 + ly, shrineWallZ + 0.436);
      dhara.add(barH);
    }

    // Carved stone lamp bracket shelf below each lattice window
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 0.22), graniteMat);
    shelf.position.set(winX, shrineBaseY + 0.45, shrineWallZ + 0.47);
    dhara.add(pilBase, pilaster, pilCap, winBack, winFrameTop, winFrameBot, shelf);

    // Warm glowing Diyo oil lamp on each flanking stone shelf
    const nicheFlame = createRealisticDiyoFireRig({
      includeGheeBowlRadius: 0.052,
      includeWick: true,
      flameRadius: 0.020,
      flameHeight: 0.095,
      haloScale: 0.40,
      wickLeanZ: 0.04,
    });
    nicheFlame.position.set(winX, shrineBaseY + 0.49, shrineWallZ + 0.50);
    dhara.add(nicheFlame);
  }

  // Carved Sal-wood cornice beam cleanly ABOVE brickCore (1.66) & pilCap (1.68): Y = 1.68..1.82
  const timberBeam = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.14, 0.96), woodMat);
  timberBeam.position.set(0, shrineBaseY + 1.75, shrineWallZ);
  timberBeam.castShadow = true;
  dhara.add(timberBeam);

  // Detailed multi-part carved Newari Tundal roof struts supporting front eaves cleanly between pilasters
  const tundalShape = new THREE.Shape();
  tundalShape.moveTo(0, 0);
  tundalShape.lineTo(0.085, 0.02);
  tundalShape.quadraticCurveTo(0.11, 0.14, 0.21, 0.26);
  tundalShape.lineTo(0.24, 0.30);
  tundalShape.lineTo(0.12, 0.30);
  tundalShape.quadraticCurveTo(0.05, 0.18, 0, 0.06);
  tundalShape.closePath();
  const tundalStrutGeo = new THREE.ExtrudeGeometry(tundalShape, {
    depth: 0.068,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 8,
  });
  tundalStrutGeo.translate(0, 0, -0.034);
  tundalStrutGeo.rotateY(-Math.PI * 0.5);
  tundalStrutGeo.computeVertexNormals();

  const strutDropGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.004, 0.0),
      new THREE.Vector2(0.018, 0.015),
      new THREE.Vector2(0.012, 0.038),
      new THREE.Vector2(0.026, 0.062),
      new THREE.Vector2(0.016, 0.088),
      new THREE.Vector2(0.003, 0.105),
    ],
    12,
  );

  for (const tx of [-0.82, -0.32, 0.32, 0.82]) {
    const strutGroup = new THREE.Group();
    strutGroup.position.set(tx, shrineBaseY + 1.54, shrineWallZ + 0.42);

    const wallCorbel = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.085, 0.075), woodMat);
    wallCorbel.position.set(0, 0.02, 0.01);

    const carvedStrut = new THREE.Mesh(tundalStrutGeo, woodMat);
    carvedStrut.position.set(0, 0.02, 0.015);
    carvedStrut.castShadow = true;

    const eaveBracket = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.05, 0.115), woodMat);
    eaveBracket.position.set(0, 0.285, 0.205);

    const bronzeBolster = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.007, 6, 12), bronzeMat);
    bronzeBolster.rotation.y = Math.PI * 0.5;
    bronzeBolster.position.set(0, 0.19, 0.15);

    const pendant = new THREE.Mesh(strutDropGeo, castGoldMat);
    pendant.rotation.x = Math.PI;
    pendant.position.set(0, 0.275, 0.225);

    strutGroup.add(wallCorbel, carvedStrut, eaveBracket, bronzeBolster, pendant);
    dhara.add(strutGroup);
  }

  // Underside exposed timber rafters supporting the overhanging Jhingati pagoda roof
  for (const rx of [-1.24, -0.84, -0.42, 0, 0.42, 0.84, 1.24]) {
    const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.045, 1.28), woodMat);
    rafter.position.set(rx, shrineBaseY + 1.805, shrineWallZ);
    dhara.add(rafter);
  }

  // Layered Sal-wood eave fascia & molded bronze trim ring cleanly above rafters
  const roofEaveFascia = new THREE.Mesh(new THREE.BoxGeometry(3.18, 0.052, 1.28), woodMat);
  roofEaveFascia.position.set(0, shrineBaseY + 1.855, shrineWallZ);
  const fasciaMolding = new THREE.Mesh(new THREE.BoxGeometry(3.24, 0.024, 1.32), bronzeMat);
  fasciaMolding.position.set(0, shrineBaseY + 1.893, shrineWallZ);
  dhara.add(roofEaveFascia, fasciaMolding);

  // Concave Bell-Curved Jhingati Clay-Tile Pagoda Roof + 4 Cast-Bronze Hip Ridges
  const roofBaseY = shrineBaseY + 1.905;
  const roofOuterX = 1.62;
  const roofOuterZ = 0.65;
  const roofTopX = 0.34;
  const roofTopZ = 0.14;
  const roofHeight = 0.84;
  const roofCornerLift = 0.13;

  const concaveRoofGeo = createConcaveRectPagodaRoofGeo(
    roofOuterX,
    roofOuterZ,
    roofTopX,
    roofTopZ,
    roofHeight,
    roofCornerLift,
    24,
    8,
  );
  const shrineRoof = new THREE.Mesh(concaveRoofGeo, tileMat);
  shrineRoof.position.set(0, roofBaseY, shrineWallZ);
  shrineRoof.castShadow = true;
  shrineRoof.receiveShadow = true;
  const eaveSkirtMat = woodMat.clone();
  eaveSkirtMat.side = THREE.DoubleSide;
  const eaveSkirt = new THREE.Mesh(
    createConcaveRectEaveSkirtGeo(roofOuterX - 0.015, roofOuterZ - 0.015, roofCornerLift, 0.02, 24),
    eaveSkirtMat,
  );
  eaveSkirt.position.set(0, roofBaseY, shrineWallZ);
  dhara.add(shrineRoof, eaveSkirt);

  // 4 Sweeping Cast-Bronze Hip Ridge Rib Moldings from upper ridge saddle to upturned Kuna corners
  const hipCollarGeo = new THREE.SphereGeometry(0.022, 8, 6);
  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      const hipPts: THREE.Vector3[] = [];
      for (let s = 0; s <= 6; s++) {
        const v = s / 6;
        const hx = sx * THREE.MathUtils.lerp(roofTopX, roofOuterX, v);
        const hz = sz * THREE.MathUtils.lerp(roofTopZ, roofOuterZ, v);
        const hy = roofHeight * (1 - Math.pow(v, 0.74)) + Math.pow(v, 1.75) * roofCornerLift + 0.015;
        hipPts.push(new THREE.Vector3(hx, hy, hz));
      }
      const hipCurve = new THREE.CatmullRomCurve3(hipPts);
      const hipTube = new THREE.Mesh(new THREE.TubeGeometry(hipCurve, 18, 0.024, 8, false), bronzeMat);
      hipTube.position.set(0, roofBaseY, shrineWallZ);
      hipTube.castShadow = true;
      dhara.add(hipTube);

      // Decorative gilded bead collars along each hip rib
      for (const frac of [0.35, 0.72]) {
        const pt = hipCurve.getPoint(frac);
        const bead = new THREE.Mesh(hipCollarGeo, castGoldMat);
        bead.position.set(pt.x, roofBaseY + pt.y, shrineWallZ + pt.z);
        dhara.add(bead);
      }
    }
  }

  // Terracotta semicircular Jhingati circular eave-tile end medallions along front & back eaves
  const jhingatiCapGeo = new THREE.CylinderGeometry(0.030, 0.030, 0.032, 10);
  jhingatiCapGeo.rotateX(Math.PI * 0.5);
  for (const sz of [-1, 1] as const) {
    for (let i = -6; i <= 6; i++) {
      const u = i / 6.6;
      const capX = u * (roofOuterX - 0.04);
      const cLift = Math.pow(Math.abs(u), 2.35) * roofCornerLift;
      const cap = new THREE.Mesh(jhingatiCapGeo, i % 2 === 0 ? tileMat : bronzeMat);
      cap.position.set(capX, roofBaseY + cLift + 0.012, shrineWallZ + sz * (roofOuterZ - 0.005));
      dhara.add(cap);
    }
  }

  // 12 Suspended Bronze Kinkini Wind Bells hanging cleanly along the front & side overhanging eaves
  const roofBellBodyGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.004, 0.068),
      new THREE.Vector2(0.016, 0.062),
      new THREE.Vector2(0.022, 0.034),
      new THREE.Vector2(0.032, 0.008),
      new THREE.Vector2(0.036, 0.0),
      new THREE.Vector2(0.026, 0.0),
    ],
    12,
  );
  const roofBellRingGeo = new THREE.TorusGeometry(0.010, 0.003, 6, 10);
  const roofBellClapperGeo = new THREE.SphereGeometry(0.0085, 8, 6);

  const addEaveBell = (bx: number, by: number, bz: number) => {
    const bg = new THREE.Group();
    bg.position.set(bx, by, bz);
    const ring = new THREE.Mesh(roofBellRingGeo, castGoldMat);
    ring.position.y = -0.008;
    const bell = new THREE.Mesh(roofBellBodyGeo, bronzeMat);
    bell.position.y = -0.078;
    const clap = new THREE.Mesh(roofBellClapperGeo, castGoldMat);
    clap.position.y = -0.080;
    bg.add(ring, bell, clap);
    dhara.add(bg);
  };
  for (let i = 0; i < 8; i++) {
    const bx = THREE.MathUtils.lerp(-1.34, 1.34, i / 7);
    const uNorm = Math.min(1, Math.abs(bx) / roofOuterX);
    const bellLift = Math.pow(uNorm, 2.35) * roofCornerLift;
    addEaveBell(bx, roofBaseY + bellLift - 0.028, shrineWallZ + 0.635);
  }
  for (const sx of [-1, 1] as const) {
    for (const bzOffset of [-0.32, 0.32]) {
      const uNormZ = Math.min(1, Math.abs(bzOffset) / roofOuterZ);
      const bellLift = Math.max(Math.pow(0.95, 2.35) * roofCornerLift, Math.pow(uNormZ, 2.35) * roofCornerLift) * 0.65;
      addEaveBell(sx * 1.56, roofBaseY + bellLift - 0.028, shrineWallZ + bzOffset);
    }
  }

  // 4 Multi-Part Sculpted Brass Lotus-Kalash & Scroll Acroteria Finials at the upturned roof corners
  const cornerKalashGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.004, 0.0),
      new THREE.Vector2(0.056, 0.0),
      new THREE.Vector2(0.042, 0.025),
      new THREE.Vector2(0.068, 0.065),
      new THREE.Vector2(0.058, 0.105),
      new THREE.Vector2(0.026, 0.132),
      new THREE.Vector2(0.044, 0.148),
      new THREE.Vector2(0.016, 0.185),
      new THREE.Vector2(0.003, 0.235),
    ],
    16,
  );
  const cornerPetalGeo = createLotusPetalGeo(0.036, 0.062, 0.009);
  const cornerScrollCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.01, -0.02),
    new THREE.Vector3(0, 0.08, 0.03),
    new THREE.Vector3(0, 0.14, 0.065),
    new THREE.Vector3(0, 0.17, 0.015),
  ]);
  const cornerScrollTubeGeo = new THREE.TubeGeometry(cornerScrollCurve, 12, 0.012, 6, false);

  for (const cx of [-1, 1] as const) {
    for (const cz of [-1, 1] as const) {
      const finialGroup = new THREE.Group();
      finialGroup.position.set(
        cx * (roofOuterX - 0.03),
        roofBaseY + roofCornerLift + 0.01,
        shrineWallZ + cz * (roofOuterZ - 0.03),
      );
      finialGroup.rotation.y = Math.atan2(cx, cz);

      const saddleBase = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.074, 0.036, 12), bronzeMat);
      saddleBase.position.y = 0.012;
      const urn = new THREE.Mesh(cornerKalashGeo, castGoldMat);
      urn.position.y = 0.026;
      urn.castShadow = true;
      const neckBand = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.006, 6, 14), bronzeMat);
      neckBand.rotation.x = Math.PI * 0.5;
      neckBand.position.y = 0.158;
      const dragonScroll = new THREE.Mesh(cornerScrollTubeGeo, bronzeMat);
      dragonScroll.position.set(0, 0.02, 0.015);

      finialGroup.add(saddleBase, urn, neckBand, dragonScroll);
      for (let p = 0; p < 6; p++) {
        const pa = (p / 6) * Math.PI * 2;
        const pet = new THREE.Mesh(cornerPetalGeo, p % 2 === 0 ? castGoldMat : bronzeMat);
        pet.rotation.order = 'YXZ';
        pet.rotation.y = Math.PI * 0.5 - pa;
        pet.rotation.x = 0.52;
        pet.position.set(Math.cos(pa) * 0.048, 0.032, Math.sin(pa) * 0.048);
        finialGroup.add(pet);
      }
      dhara.add(finialGroup);
    }
  }

  // Ornate Sculpted Cast-Bronze Dhuri Ridge Saddle + 16-Petal Padma Pedestal + Multi-Tier Golden Gajur
  const ridgeBaseY = roofBaseY + roofHeight - 0.02;
  const dhuriBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.78, 12), bronzeMat);
  dhuriBeam.rotation.z = Math.PI * 0.5;
  dhuriBeam.position.set(0, ridgeBaseY + 0.02, shrineWallZ);
  dhuriBeam.castShadow = true;
  dhara.add(dhuriBeam);

  for (const sx of [-1, 1] as const) {
    const endCap = new THREE.Mesh(cornerKalashGeo, castGoldMat);
    endCap.scale.setScalar(0.68);
    endCap.position.set(sx * 0.40, ridgeBaseY + 0.025, shrineWallZ);
    const endRing = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.014, 8, 16), castGoldMat);
    endRing.rotation.y = Math.PI * 0.5;
    endRing.position.set(sx * 0.37, ridgeBaseY + 0.02, shrineWallZ);
    dhara.add(endCap, endRing);
  }

  const gajurGroup = new THREE.Group();
  gajurGroup.position.set(0, ridgeBaseY + 0.055, shrineWallZ);

  const saddlePlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.065, 16), bronzeMat);
  saddlePlinth.position.y = 0.032;
  const lotusCushion = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.01, 0.0),
        new THREE.Vector2(0.21, 0.0),
        new THREE.Vector2(0.15, 0.045),
        new THREE.Vector2(0.195, 0.088),
        new THREE.Vector2(0.01, 0.088),
      ],
      24,
    ),
    bronzeMat,
  );
  lotusCushion.position.y = 0.065;
  gajurGroup.add(saddlePlinth, lotusCushion);

  const gajurPetalGeo = createLotusPetalGeo(0.052, 0.095, 0.013);
  for (let p = 0; p < 16; p++) {
    const pa = (p / 16) * Math.PI * 2;
    const pet = new THREE.Mesh(gajurPetalGeo, p % 2 === 0 ? castGoldMat : bronzeMat);
    pet.rotation.order = 'YXZ';
    pet.rotation.y = Math.PI * 0.5 - pa;
    pet.rotation.x = 0.44;
    pet.position.set(Math.cos(pa) * 0.165, 0.112, Math.sin(pa) * 0.165);
    gajurGroup.add(pet);
  }

  // Multi-Tier Lathe-Turned Nepali Golden Gajur (Amalaka -> Poorna-Kalash -> Chattra Parasol -> Spire)
  const gajurSpireProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.155, 0.0),
    new THREE.Vector2(0.125, 0.036),
    new THREE.Vector2(0.162, 0.078), // Amalaka cushion
    new THREE.Vector2(0.095, 0.118),
    new THREE.Vector2(0.148, 0.185), // Kalash belly
    new THREE.Vector2(0.136, 0.245),
    new THREE.Vector2(0.062, 0.295),
    new THREE.Vector2(0.145, 0.318), // Flared Chattra parasol disc
    new THREE.Vector2(0.048, 0.345),
    new THREE.Vector2(0.075, 0.388),
    new THREE.Vector2(0.030, 0.455),
    new THREE.Vector2(0.011, 0.545),
    new THREE.Vector2(0.002, 0.620),
  ];
  const gajurSpire = new THREE.Mesh(new THREE.LatheGeometry(gajurSpireProfile, 28), castGoldMat);
  gajurSpire.position.y = 0.148;
  gajurSpire.castShadow = true;

  const gajurBellyCollar = new THREE.Mesh(new THREE.TorusGeometry(0.150, 0.012, 8, 24), bronzeMat);
  gajurBellyCollar.rotation.x = Math.PI * 0.5;
  gajurBellyCollar.position.y = 0.355;

  const gajurChattraRim = new THREE.Mesh(new THREE.TorusGeometry(0.144, 0.009, 6, 24), bronzeMat);
  gajurChattraRim.rotation.x = Math.PI * 0.5;
  gajurChattraRim.position.y = 0.466;
  gajurGroup.add(gajurSpire, gajurBellyCollar, gajurChattraRim);

  // 4 Delicate Hanging Kinkini Bells beneath the Gajur Chattra Parasol Rim
  for (let b = 0; b < 4; b++) {
    const ba = b * Math.PI * 0.5 + Math.PI * 0.25;
    const bellG = new THREE.Group();
    bellG.scale.setScalar(0.65);
    bellG.position.set(Math.cos(ba) * 0.132, 0.458, Math.sin(ba) * 0.132);
    const ring = new THREE.Mesh(roofBellRingGeo, castGoldMat);
    ring.position.y = -0.008;
    const bell = new THREE.Mesh(roofBellBodyGeo, bronzeMat);
    bell.position.y = -0.078;
    const clap = new THREE.Mesh(roofBellClapperGeo, castGoldMat);
    clap.position.y = -0.080;
    bellG.add(ring, bell, clap);
    gajurGroup.add(bellG);
  }
  dhara.add(gajurGroup);

  // Subtle warm Shrine Niche PointLight pooled cleanly by WorldEngine
  const shrineLight = new THREE.PointLight(0xffb454, 1.4, 8, 1.6);
  shrineLight.position.set(0, shrineBaseY + 0.95, shrineWallZ + 0.78);
  shrineLight.userData.warmFlicker = true;
  shrineLight.userData.flickerAmp = 0.06;
  shrineLight.userData.intensityScale = 1.1;
  dhara.add(shrineLight);
  beaconLights.push(shrineLight);

  // =========================================================================
  // 3. SCULPTED GILDED-BRONZE MAKARA WATERSPOUT (SUVARNA-DHARA)
  // =========================================================================
  const makaraGroup = new THREE.Group();
  makaraGroup.position.set(0, shrineBaseY + 0.56, shrineWallZ + 0.43);

  // Carved stone lotus escutcheon collar emerging cleanly from the recessed niche
  const wallEscutcheon = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.26, 0.07, 20), graniteMat);
  wallEscutcheon.rotation.x = Math.PI * 0.5;
  wallEscutcheon.position.set(0, 0, 0.02);
  const escutcheonPetalGeo = createLotusPetalGeo(0.065, 0.085, 0.014);
  for (let p = 0; p < 12; p++) {
    const pa = (p / 12) * Math.PI * 2;
    const ep = new THREE.Mesh(escutcheonPetalGeo, sandstoneMat);
    ep.position.set(Math.cos(pa) * 0.18, Math.sin(pa) * 0.18, 0.052);
    ep.rotation.z = pa - Math.PI * 0.5;
    makaraGroup.add(ep);
  }
  const bronzeCollar = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.028, 10, 22), bronzeMat);
  bronzeCollar.position.set(0, 0, 0.07);
  makaraGroup.add(wallEscutcheon, bronzeCollar);

  // Fluted bronze conduit barrel with gilded lotus ring bands projecting forward (+Z)
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.145, 0.40, 20), bronzeMat);
  barrel.rotation.x = Math.PI * 0.5;
  barrel.position.set(0, -0.01, 0.24);
  barrel.castShadow = true;
  const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.020, 10, 20), castGoldMat);
  midRing.position.set(0, -0.01, 0.28);
  const neckRing = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.018, 10, 20), castGoldMat);
  neckRing.position.set(0, -0.005, 0.40);
  makaraGroup.add(barrel, midRing, neckRing);

  // Organic Sculpted Makara Cranium, Rounded Snout Bridge & Brow Crest (NO boxy cabinet grid!)
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 16), castGoldMat);
  cranium.scale.set(0.95, 0.88, 1.20);
  cranium.position.set(0, 0.02, 0.50);
  cranium.castShadow = true;

  const upperSnoutCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.082, 0.118, 0.24, 16),
    castGoldMat,
  );
  upperSnoutCore.rotation.x = Math.PI * 0.5 - 0.12;
  upperSnoutCore.scale.set(1.12, 1.0, 0.68);
  upperSnoutCore.position.set(0, 0.055, 0.66);
  upperSnoutCore.castShadow = true;

  const snoutTipBoss = new THREE.Mesh(new THREE.SphereGeometry(0.086, 16, 12), castGoldMat);
  snoutTipBoss.scale.set(1.12, 0.72, 0.95);
  snoutTipBoss.position.set(0, 0.072, 0.765);

  const palateRidge = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.026, 0.20), bronzeMat);
  palateRidge.position.set(0, 0.016, 0.64);
  palateRidge.rotation.x = -0.12;

  const crownCrest = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.12, 8), bronzeMat);
  crownCrest.position.set(0, 0.16, 0.49);
  crownCrest.rotation.x = -0.35;

  makaraGroup.add(cranium, upperSnoutCore, snoutTipBoss, palateRidge, crownCrest);

  // Curved Semi-Cylindrical Aqueduct Lower Jaw Trough (water pours cleanly off the rounded bronze lip!)
  const jawChannelGeo = new THREE.CylinderGeometry(
    0.105,
    0.120,
    0.34,
    18,
    1,
    true,
    -Math.PI * 0.5,
    Math.PI,
  );
  jawChannelGeo.computeVertexNormals();
  const jawTroughMat = new THREE.MeshStandardMaterial({
    color: 0x6b4f2d,
    metalness: 0.84,
    roughness: 0.30,
    side: THREE.DoubleSide,
  });
  const jawTrough = new THREE.Mesh(jawChannelGeo, jawTroughMat);
  jawTrough.rotation.z = Math.PI * 0.5;
  jawTrough.rotation.y = Math.PI * 0.5;
  // Orient curved U-trough horizontally projecting +Z with slight downward tilt
  const jawHolder = new THREE.Group();
  jawHolder.position.set(0, -0.045, 0.65);
  jawHolder.rotation.x = 0.18;

  const troughMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.098, 0.114, 0.34, 18, 1, true, Math.PI * 0.5, Math.PI),
    jawTroughMat,
  );
  troughMesh.rotation.x = Math.PI * 0.5;
  troughMesh.castShadow = true;

  // Rounded front U-lip collar & side gold gunwales framing the open mouth channel
  const jawFrontRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.098, 0.015, 8, 16, Math.PI),
    castGoldMat,
  );
  jawFrontRim.rotation.z = Math.PI;
  jawFrontRim.position.set(0, 0, 0.17);
  for (const sx of [-1, 1] as const) {
    const rimRail = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.34, 10), castGoldMat);
    rimRail.rotation.x = Math.PI * 0.5;
    rimRail.position.set(sx * 0.102, 0.0, 0);
    jawHolder.add(rimRail);
  }
  // Sculpted bronze chin beard crest beneath the trough
  const chinBeard = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), bronzeMat);
  chinBeard.scale.set(1.15, 0.55, 1.35);
  chinBeard.position.set(0, -0.10, -0.05);
  jawHolder.add(troughMesh, jawFrontRim, chinBeard);
  makaraGroup.add(jawHolder);

  // Curled bronze tongue seated cleanly inside the jaw channel
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), bronzeMat);
  tongue.scale.set(0.95, 0.45, 1.6);
  tongue.position.set(0, -0.055, 0.61);
  tongue.rotation.x = 0.18;
  makaraGroup.add(tongue);

  const earFinGeo = createMakaraEarFinGeo();
  for (const sx of [-1, 1] as const) {
    // Sculpted arched brow ridge + recessed socket + gleaming gold iris + obsidian pupil
    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.075, 0.09, 0.44),
      new THREE.Vector3(sx * 0.115, 0.105, 0.52),
      new THREE.Vector3(sx * 0.095, 0.078, 0.59),
    ]);
    const brow = new THREE.Mesh(new THREE.TubeGeometry(browCurve, 10, 0.018, 8, false), bronzeMat);
    const eyeSocket = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), darkBasaltMat);
    eyeSocket.position.set(sx * 0.112, 0.055, 0.525);
    const eyeOrb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), castGoldMat);
    eyeOrb.position.set(sx * 0.125, 0.055, 0.53);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), darkBasaltMat);
    pupil.position.set(sx * 0.135, 0.055, 0.535);

    // Flared nostril scroll on tip of snout
    const nostril = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.008, 8, 14), bronzeMat);
    nostril.rotation.y = Math.PI * 0.5;
    nostril.position.set(sx * 0.088, 0.082, 0.76);

    // Flared curved aquatic Makara ear-fins & cheek scroll volutes
    const earFin = new THREE.Mesh(earFinGeo, castGoldMat);
    earFin.position.set(sx * 0.128, 0.045, 0.42);
    earFin.rotation.y = sx > 0 ? 0.35 : Math.PI - 0.35;
    earFin.rotation.x = -0.25;

    const cheekScroll = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.015, 8, 14), bronzeMat);
    cheekScroll.rotation.y = Math.PI * 0.5;
    cheekScroll.position.set(sx * 0.132, -0.02, 0.44);

    // Properly seated curved ivory tusks inside mouth gap (STRICTLY clear of trough bottom!)
    const upperTuskCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.078, 0.025, 0.72),
      new THREE.Vector3(sx * 0.084, -0.005, 0.745),
      new THREE.Vector3(sx * 0.076, -0.032, 0.732),
    ]);
    const upperTusk = new THREE.Mesh(
      new THREE.TubeGeometry(upperTuskCurve, 8, 0.012, 8, false),
      ivoryMat,
    );
    const lowerTusk = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.038, 8), ivoryMat);
    lowerTusk.position.set(sx * 0.082, -0.045, 0.745);
    lowerTusk.rotation.x = -0.22;

    makaraGroup.add(brow, eyeSocket, eyeOrb, pupil, nostril, earFin, cheekScroll, upperTusk, lowerTusk);
  }

  // Iconic Upward-Curled Elephant-Trunk Proboscis Spiral crowning Makara Snout + ornamental rings
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.088, 0.78),
    new THREE.Vector3(0, 0.195, 0.855),
    new THREE.Vector3(0, 0.30, 0.805),
    new THREE.Vector3(0, 0.325, 0.705),
    new THREE.Vector3(0, 0.245, 0.68),
  ]);
  const trunkTube = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 22, 0.030, 12, false), castGoldMat);
  trunkTube.castShadow = true;
  const trunkRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.008, 8, 14), bronzeMat);
  trunkRing1.position.set(0, 0.15, 0.835);
  trunkRing1.rotation.x = 0.85;
  const trunkRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.008, 8, 14), bronzeMat);
  trunkRing2.position.set(0, 0.29, 0.815);
  trunkRing2.rotation.x = -0.45;
  const trunkTip = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 10), bronzeMat);
  trunkTip.position.set(0, 0.245, 0.68);
  makaraGroup.add(trunkTube, trunkRing1, trunkRing2, trunkTip);

  // Miniature Bhagiratha / Water-Spirit Relief Seated on Carved Stone Bracket Under Makara Chin
  const bhagirathPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.12, 14), graniteMat);
  bhagirathPedestal.position.set(0, -0.48, 0.24);
  const bhagirathBody = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.082, 0.21, 12), bronzeMat);
  bhagirathBody.position.set(0, -0.32, 0.24);
  const bhagirathHead = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), bronzeMat);
  bhagirathHead.position.set(0, -0.17, 0.24);
  const bhagirathCrown = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.075, 8), castGoldMat);
  bhagirathCrown.position.set(0, -0.10, 0.24);
  makaraGroup.add(bhagirathPedestal, bhagirathBody, bhagirathHead, bhagirathCrown);

  dhara.add(makaraGroup);

  // =========================================================================
  // 4. ANIMATED PARABOLIC GLSL WATER JET, SPLASH RIPPLES & DROPLET MIST
  // =========================================================================
  const streamOuterMat = createAnimatedWaterStreamMaterial(SACRED_FLAME_UNIFORM_TIME, {
    speed: 4.1,
    opacity: 0.80,
    tint: 0x8be7f5,
  });
  const streamCoreMat = createAnimatedWaterStreamMaterial(SACRED_FLAME_UNIFORM_TIME, {
    speed: 5.8,
    opacity: 0.92,
    tint: 0xecfeff,
  });

  // Water exits smoothly from curved Makara trough lip (z = -0.94, y = 1.07) down into basin surface (y = 0.34, z = -0.46)
  const waterArc = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.07, -0.96),
    new THREE.Vector3(0, 0.97, -0.76),
    new THREE.Vector3(0, 0.72, -0.58),
    new THREE.Vector3(0, 0.33, -0.46),
  ]);
  const streamOuter = new THREE.Mesh(new THREE.TubeGeometry(waterArc, 18, 0.042, 10, false), streamOuterMat);
  streamOuter.renderOrder = 4;
  streamOuter.userData.noMerge = true;
  streamOuter.userData.nonCollidable = true;

  const streamCore = new THREE.Mesh(new THREE.TubeGeometry(waterArc, 18, 0.020, 8, false), streamCoreMat);
  streamCore.renderOrder = 5;
  streamCore.userData.noMerge = true;
  streamCore.userData.nonCollidable = true;
  dhara.add(streamOuter, streamCore);

  // Frothy white-aqua impact foam crown + 3 expanding concentric splash ripples at z=-0.46, y=0.348
  const impactX = 0;
  const impactY = 0.348;
  const impactZ = -0.46;

  const splashFoamMat = new THREE.MeshBasicMaterial({
    color: 0xe6fcff,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const splashCrown = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.022, 8, 18), splashFoamMat);
  splashCrown.rotation.x = Math.PI * 0.5;
  splashCrown.position.set(impactX, impactY + 0.01, impactZ);
  splashCrown.userData.noMerge = true;
  splashCrown.userData.nonCollidable = true;
  dhara.add(splashCrown);

  const rippleGeo = new THREE.RingGeometry(0.055, 0.088, 24);
  rippleGeo.rotateX(-Math.PI * 0.5);
  const animatedRipples: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    phase: number;
  }> = [];
  for (let r = 0; r < 3; r++) {
    const rMat = new THREE.MeshBasicMaterial({
      color: 0xdafaff,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const rMesh = new THREE.Mesh(rippleGeo, rMat);
    rMesh.position.set(impactX, impactY + 0.004, impactZ);
    rMesh.userData.noMerge = true;
    rMesh.userData.nonCollidable = true;
    dhara.add(rMesh);
    animatedRipples.push({ mesh: rMesh, mat: rMat, phase: r / 3 });
  }

  // 8 bouncing clear water droplets radiating from the jet splash zone
  const dropGeo = new THREE.SphereGeometry(0.018, 6, 6);
  const animatedDroplets: Array<{
    mesh: THREE.Mesh;
    angle: number;
    phase: number;
    speed: number;
    reach: number;
  }> = [];
  for (let d = 0; d < 8; d++) {
    const drop = new THREE.Mesh(dropGeo, splashFoamMat);
    drop.position.set(impactX, impactY, impactZ);
    drop.userData.noMerge = true;
    drop.userData.nonCollidable = true;
    dhara.add(drop);
    animatedDroplets.push({
      mesh: drop,
      angle: (d / 8) * Math.PI * 2 + 0.35,
      phase: (d * 0.37) % 1,
      speed: 1.55 + (d % 3) * 0.35,
      reach: 0.16 + (d % 2) * 0.07,
    });
  }

  // =========================================================================
  // 5. HAMMERED COPPER/BRASS GAGRI PITCHERS & MARIGOLD PUJA THALI ON LEDGE
  // =========================================================================
  const gagriProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.13, 0.0),
    new THREE.Vector2(0.11, 0.04),
    new THREE.Vector2(0.24, 0.16),
    new THREE.Vector2(0.27, 0.28),
    new THREE.Vector2(0.23, 0.40),
    new THREE.Vector2(0.13, 0.48),
    new THREE.Vector2(0.10, 0.54),
    new THREE.Vector2(0.145, 0.58),
    new THREE.Vector2(0.125, 0.59),
    new THREE.Vector2(0.085, 0.53),
  ];
  const gagriGeo = new THREE.LatheGeometry(gagriProfile, 22);
  gagriGeo.computeVertexNormals();

  for (const [gx, gz, pScale, rotY] of [
    [-1.86, 2.34, 0.88, 0.35],
    [1.76, 2.32, 0.88, -0.45],
  ] as Array<[number, number, number, number]>) {
    const pitcher = new THREE.Mesh(gagriGeo, copperMat);
    pitcher.scale.setScalar(pScale);
    pitcher.rotation.y = rotY;
    pitcher.position.set(gx, 0.62, gz);
    pitcher.castShadow = true;

    const waistBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.268 * pScale, 0.014 * pScale, 8, 20),
      castGoldMat,
    );
    waistBand.rotation.x = Math.PI * 0.5;
    waistBand.position.set(gx, 0.62 + 0.28 * pScale, gz);
    dhara.add(pitcher, waistBand);
  }

  // Small spouted ceremonial copper Karwa water vessel beside the Puja Thali
  const karwaX = 0.80;
  const karwaZ = 2.32;
  const karwaBody = new THREE.Mesh(gagriGeo, copperMat);
  karwaBody.scale.setScalar(0.46);
  karwaBody.position.set(karwaX, 0.62, karwaZ);
  karwaBody.castShadow = true;
  const karwaSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.028, 0.16, 10), castGoldMat);
  karwaSpout.position.set(karwaX + 0.11, 0.78, karwaZ);
  karwaSpout.rotation.z = -0.85;
  dhara.add(karwaBody, karwaSpout);

  // Brass Puja Thali offering plate with marigold blooms & glowing Diyo on front-right step ledge
  const thaliX = 1.24;
  const thaliZ = 2.28;
  const thaliPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.17, 0.025, 20), castGoldMat);
  thaliPlate.position.set(thaliX, 0.635, thaliZ);
  const flowerGeo = new THREE.SphereGeometry(0.036, 8, 6);
  for (let f = 0; f < 5; f++) {
    const fa = (f / 5) * Math.PI * 2;
    const marigold = new THREE.Mesh(flowerGeo, mats.marigoldMat);
    marigold.position.set(thaliX + Math.cos(fa) * 0.095, 0.66, thaliZ + Math.sin(fa) * 0.095);
    dhara.add(marigold);
  }
  const thaliDiyo = createRealisticDiyoFireRig({
    includeGheeBowlRadius: 0.036,
    includeWick: true,
    flameRadius: 0.016,
    flameHeight: 0.075,
    haloScale: 0.32,
  });
  thaliDiyo.position.set(thaliX, 0.655, thaliZ);
  dhara.add(thaliPlate, thaliDiyo);

  const update = (elapsed: number) => {
    const pulse = 0.92 + 0.12 * Math.sin(elapsed * 9.5);
    splashCrown.scale.set(pulse, pulse, 1);

    for (const r of animatedRipples) {
      const t = (elapsed * 0.95 + r.phase) % 1;
      const sc = 0.8 + t * 5.2;
      r.mesh.scale.set(sc, 1, sc);
      r.mat.opacity = (1 - t) * (1 - t) * 0.58;
    }

    for (const dp of animatedDroplets) {
      const t = (elapsed * dp.speed + dp.phase) % 1;
      const rad = dp.reach * t;
      const arcY = Math.sin(t * Math.PI) * 0.11;
      dp.mesh.position.set(
        impactX + Math.cos(dp.angle) * rad,
        impactY + arcY,
        impactZ + Math.sin(dp.angle) * rad,
      );
      const s = Math.sin(t * Math.PI);
      dp.mesh.scale.setScalar(Math.max(0.15, s));
    }
  };

  return { group: dhara, beaconLights, update };
}
