import * as THREE from 'three';
import { PashupatinathPbrMaterials } from './pashupatinathTextures';

export interface PashupatinathWestGateBuild {
  group: THREE.Group;
  beaconLights: THREE.PointLight[];
}

/**
 * Builds a single carved Kathmandu stone column with stepped square plinth,
 * tapered dark-basalt shaft, necking collar rings, and multi-layered Corinthian/Newari lotus-leaf capital.
 */
function buildGateBasaltColumn(
  totalHeight: number,
  radius: number,
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const col = new THREE.Group();

  // 1. Stepped square stone plinth base
  const plinth1 = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 3.1, 0.22, radius * 3.1),
    mats.gateCapitalStoneMat,
  );
  plinth1.position.y = 0.11;
  plinth1.castShadow = true;
  plinth1.receiveShadow = true;

  const plinth2 = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 2.65, 0.16, radius * 2.65),
    mats.gateCapitalStoneMat,
  );
  plinth2.position.y = 0.30;

  const baseTorus = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 1.12, radius * 0.18, 8, 16),
    mats.gateCapitalStoneMat,
  );
  baseTorus.rotation.x = Math.PI * 0.5;
  baseTorus.position.y = 0.43;

  // 2. Tapered smooth dark-grey basalt shaft
  const capitalHeight = 0.72;
  const baseHeight = 0.48;
  const shaftHeight = Math.max(1.2, totalHeight - capitalHeight - baseHeight);
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.88, radius, shaftHeight, 16),
    mats.gateBasaltShaftMat,
  );
  shaft.position.y = baseHeight + shaftHeight * 0.5;
  shaft.castShadow = true;
  shaft.receiveShadow = true;

  // Necking collar ring below capital
  const neckY = baseHeight + shaftHeight;
  const neckRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.94, radius * 0.12, 8, 16),
    mats.gateCapitalStoneMat,
  );
  neckRing.rotation.x = Math.PI * 0.5;
  neckRing.position.y = neckY;

  // 3. Multi-layered carved dark-basalt lotus-leaf & volute capital
  const capBell = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.38, radius * 0.9, 0.46, 12),
    mats.gateCapitalStoneMat,
  );
  capBell.position.y = neckY + 0.26;

  // Two staggered tiers of 8 carved acanthus/lotus leaves around the capital bell
  for (let tier = 0; tier < 2; tier++) {
    const count = 8;
    const leafY = neckY + 0.12 + tier * 0.20;
    const leafRad = radius * (1.02 + tier * 0.20);
    const rotOff = tier * (Math.PI / count);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + rotOff;
      const leaf = new THREE.Mesh(
        new THREE.ConeGeometry(radius * 0.24, 0.28, 5),
        mats.gateCapitalStoneMat,
      );
      leaf.position.set(Math.cos(a) * leafRad, leafY, Math.sin(a) * leafRad);
      leaf.rotation.z = -Math.cos(a) * 0.52;
      leaf.rotation.x = Math.sin(a) * 0.52;
      col.add(leaf);
    }
  }

  // Four corner volute curls under abacus
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const volute = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.22, radius * 0.08, 6, 12),
      mats.gateCapitalStoneMat,
    );
    volute.position.set(Math.cos(a) * radius * 1.48, neckY + 0.48, Math.sin(a) * radius * 1.48);
    volute.rotation.y = -a;
    col.add(volute);
  }

  // Stepped overhanging abacus block
  const abacus1 = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 2.95, 0.14, radius * 2.95),
    mats.gateCapitalStoneMat,
  );
  abacus1.position.y = neckY + 0.55;
  const abacus2 = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 3.35, 0.12, radius * 3.35),
    mats.gateCapitalStoneMat,
  );
  abacus2.position.y = neckY + 0.67;

  col.add(plinth1, plinth2, baseTorus, shaft, neckRing, capBell, abacus1, abacus2);
  return col;
}

/**
 * Builds an upper-story cream veranda column with dark stone base & carved bracket capital.
 */
function buildUpperVerandaColumn(
  height: number,
  radius: number,
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const col = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 2.9, 0.16, radius * 2.9),
    mats.gateDarkWoodMat,
  );
  base.position.y = 0.08;

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.88, radius, height - 0.38, 12),
    mats.gateStuccoMat,
  );
  shaft.position.y = 0.16 + (height - 0.38) * 0.5;
  shaft.castShadow = true;

  const neck = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.96, radius * 0.11, 6, 12),
    mats.gateDarkWoodMat,
  );
  neck.rotation.x = Math.PI * 0.5;
  neck.position.y = height - 0.24;

  const cap = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 2.95, 0.18, radius * 2.95),
    mats.gateDarkWoodMat,
  );
  cap.position.y = height - 0.09;

  col.add(base, shaft, neck, cap);
  return col;
}

/**
 * Builds a LatheGeometry Nepali Golden Gajur pinnacle with lotus base, ribbed Kalash bulbs & spire finial.
 */
function buildDetailedGoldenGajur(
  height: number,
  radius: number,
  goldMat: THREE.Material,
  darkMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(radius * 1.15, 0.02 * height),
    new THREE.Vector2(radius * 1.35, 0.09 * height),
    new THREE.Vector2(radius * 0.82, 0.16 * height),
    new THREE.Vector2(radius * 1.05, 0.26 * height),
    new THREE.Vector2(radius * 0.95, 0.36 * height),
    new THREE.Vector2(radius * 0.42, 0.46 * height),
    new THREE.Vector2(radius * 0.68, 0.55 * height),
    new THREE.Vector2(radius * 0.56, 0.65 * height),
    new THREE.Vector2(radius * 0.24, 0.75 * height),
    new THREE.Vector2(radius * 0.32, 0.82 * height),
    new THREE.Vector2(radius * 0.10, 0.92 * height),
    new THREE.Vector2(0.01, height),
  ];
  const lathe = new THREE.Mesh(new THREE.LatheGeometry(pts, 14), goldMat);
  lathe.castShadow = true;
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 2.6, 0.12 * height, radius * 2.6),
    darkMat,
  );
  plinth.position.y = 0.06 * height;
  g.add(plinth, lathe);
  return g;
}

/**
 * Builds the richly sculpted, deeply layered Repoussé Bronze & Gold Torana tympanum
 * over the central Paschim Dwar portal: Chepu/Kirtimukha guardian at apex, twin Makaras,
 * central multi-armed deity relief, concentric beaded/flame rings, and apical finial.
 */
function buildOrnateCarvedTorana(mats: PashupatinathPbrMaterials): THREE.Group {
  const torana = new THREE.Group();
  // Local orientation: faces +Z (when rotated -PI/2 around Y, faces -X west)

  const archRadius = 1.72;
  // 1. Bottom horizontal gilded lintel beam with carved end caps and lotus drops
  const lintel = new THREE.Mesh(
    new THREE.BoxGeometry(4.15, 0.24, 0.32),
    mats.gateDarkWoodMat,
  );
  lintel.position.y = 0.0;
  const goldLintelTrim = new THREE.Mesh(
    new THREE.BoxGeometry(4.02, 0.12, 0.35),
    mats.gildedTrimMat,
  );
  goldLintelTrim.position.y = 0.02;
  torana.add(lintel, goldLintelTrim);

  // Small gilded lotus drops along lintel underside
  for (let i = -6; i <= 6; i++) {
    const drop = new THREE.Mesh(
      new THREE.ConeGeometry(0.045, 0.11, 6),
      mats.gildedTrimMat,
    );
    drop.rotation.x = Math.PI;
    drop.position.set(i * 0.30, -0.15, 0.11);
    torana.add(drop);
  }

  // 2. Dark Carved Timber Outer Arch Frame Housing
  const timberOuterArc = new THREE.Mesh(
    new THREE.TorusGeometry(archRadius + 0.16, 0.14, 10, 28, Math.PI),
    mats.gateDarkWoodMat,
  );
  timberOuterArc.position.set(0, 0.08, -0.02);
  torana.add(timberOuterArc);

  // 3. Recessed Repoussé Oxidized Bronze & Gold Tympanum Slab with normalized planar UVs
  const tympanumShape = new THREE.Shape();
  tympanumShape.absarc(0, 0, archRadius + 0.04, 0, Math.PI, false);
  tympanumShape.closePath();
  const tympanumGeo = new THREE.ExtrudeGeometry(tympanumShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.03,
    bevelThickness: 0.03,
  });
  const tympPos = tympanumGeo.attributes.position as THREE.BufferAttribute;
  const tympUv = tympanumGeo.attributes.uv as THREE.BufferAttribute;
  const maxR = archRadius + 0.08;
  for (let i = 0; i < tympPos.count; i++) {
    const px = tympPos.getX(i);
    const py = tympPos.getY(i);
    tympUv.setXY(i, 0.5 + px / (2 * maxR), Math.max(0, Math.min(1, py / maxR)));
  }
  tympUv.needsUpdate = true;
  const tympanum = new THREE.Mesh(tympanumGeo, mats.gateToranaBronzeMat);
  tympanum.position.set(0, 0.08, -0.04);
  torana.add(tympanum);

  // 4. Three Concentric Sculpted Gilded Arch Moldings + Lotus Petals & Radial Flame Finials
  const outerGoldRim = new THREE.Mesh(
    new THREE.TorusGeometry(archRadius + 0.03, 0.08, 10, 28, Math.PI),
    mats.gildedTrimMat,
  );
  outerGoldRim.position.set(0, 0.08, 0.11);

  const midBeadRim = new THREE.Mesh(
    new THREE.TorusGeometry(archRadius * 0.74, 0.055, 8, 24, Math.PI),
    mats.gildedTrimMat,
  );
  midBeadRim.position.set(0, 0.08, 0.13);

  const innerAureole = new THREE.Mesh(
    new THREE.TorusGeometry(archRadius * 0.46, 0.045, 8, 20, Math.PI),
    mats.gildedTrimMat,
  );
  innerAureole.position.set(0, 0.08, 0.15);
  torana.add(outerGoldRim, midBeadRim, innerAureole);

  // Radial flame-scroll bosses, foliate rosettes & lotus petals across the arch bands
  for (let i = 1; i < 20; i++) {
    const a = (i / 20) * Math.PI;
    const bx = Math.cos(a) * (archRadius + 0.03);
    const by = 0.08 + Math.sin(a) * (archRadius + 0.03);
    const boss = new THREE.Mesh(
      new THREE.SphereGeometry(0.048, 8, 6),
      mats.gildedTrimMat,
    );
    boss.position.set(bx, by, 0.17);
    torana.add(boss);

    // Mid-band repoussé scrollwork rosettes filling the ring between outer and mid rims
    const mx = Math.cos(a) * (archRadius * 0.87);
    const my = 0.08 + Math.sin(a) * (archRadius * 0.87);
    const rosette = new THREE.Mesh(
      new THREE.TorusGeometry(0.068, 0.022, 6, 10),
      mats.gildedTrimMat,
    );
    rosette.position.set(mx, my, 0.155);
    torana.add(rosette);

    // Inner lotus-petal drops between mid and inner rims
    if (i % 2 === 1 && i > 2 && i < 18) {
      const ix = Math.cos(a) * (archRadius * 0.60);
      const iy = 0.08 + Math.sin(a) * (archRadius * 0.60);
      const petal = new THREE.Mesh(
        new THREE.ConeGeometry(0.052, 0.14, 5),
        mats.gildedTrimMat,
      );
      petal.position.set(ix, iy, 0.16);
      petal.rotation.z = a - Math.PI * 0.5;
      torana.add(petal);
    }

    if (i % 2 === 0 && i !== 10) {
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.055, 0.16, 5),
        mats.gildedTrimMat,
      );
      flame.position.set(
        Math.cos(a) * (archRadius + 0.21),
        0.08 + Math.sin(a) * (archRadius + 0.21),
        0.06,
      );
      flame.rotation.z = a - Math.PI * 0.5;
      torana.add(flame);
    }
  }

  // 5. Central High-Relief Multi-Armed Deity, Radiant Aureole, Twin Coiled Nagas & Attendants
  const deityHalo = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.03, 16),
    mats.gildedTrimMat,
  );
  deityHalo.rotation.x = Math.PI * 0.5;
  deityHalo.position.set(0, 0.82, 0.14);

  const deityLotus = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.22, 0.12, 10),
    mats.gildedTrimMat,
  );
  deityLotus.position.set(0, 0.34, 0.16);
  const deityTorso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.18, 0.38, 10),
    mats.gildedTrimMat,
  );
  deityTorso.position.set(0, 0.60, 0.17);
  const deityHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.115, 10, 8),
    mats.gildedTrimMat,
  );
  deityHead.position.set(0, 0.87, 0.18);
  const deityCrown = new THREE.Mesh(
    new THREE.ConeGeometry(0.10, 0.22, 8),
    mats.gildedTrimMat,
  );
  deityCrown.position.set(0, 1.04, 0.18);
  torana.add(deityHalo, deityLotus, deityTorso, deityHead, deityCrown);

  // Sculpted arms, twin coiled golden Nagas & flanking attendants
  for (const sx of [-1, 1]) {
    for (const ay of [0.58, 0.72]) {
      const arm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.032, 0.32, 6),
        mats.gildedTrimMat,
      );
      arm.position.set(sx * 0.24, ay, 0.16);
      arm.rotation.z = sx * (ay > 0.65 ? -0.65 : -1.15);
      torana.add(arm);
    }

    // Coiled Naga serpent curving up beside the central deity toward Chepu
    const nagaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 1.10, 0.44, 0.16),
      new THREE.Vector3(sx * 0.96, 0.76, 0.17),
      new THREE.Vector3(sx * 0.72, 1.08, 0.17),
      new THREE.Vector3(sx * 0.36, 1.32, 0.18),
    ]);
    const nagaBody = new THREE.Mesh(
      new THREE.TubeGeometry(nagaCurve, 12, 0.042, 6, false),
      mats.gildedTrimMat,
    );
    const nagaHood = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 8, 6),
      mats.gildedTrimMat,
    );
    nagaHood.scale.set(1.1, 1.3, 0.55);
    nagaHood.position.set(sx * 0.96, 0.88, 0.18);
    torana.add(nagaBody, nagaHood);

    // Flanking attending deities in lower spandrels
    const attBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.11, 0.09, 8),
      mats.gildedTrimMat,
    );
    attBase.position.set(sx * 0.74, 0.26, 0.15);
    const attBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.11, 0.32, 8),
      mats.gildedTrimMat,
    );
    attBody.position.set(sx * 0.74, 0.47, 0.16);
    const attHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 8, 6),
      mats.gildedTrimMat,
    );
    attHead.position.set(sx * 0.74, 0.68, 0.16);
    torana.add(attBase, attBody, attHead);

    // 6. Twin 3D Makara Sea-Creatures at bottom corners of the Torana arch
    const makaraBody = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 10, 8),
      mats.gildedTrimMat,
    );
    makaraBody.scale.set(1.35, 0.88, 0.75);
    makaraBody.position.set(sx * 1.48, 0.28, 0.17);
    const makaraUpperJaw = new THREE.Mesh(
      new THREE.ConeGeometry(0.075, 0.24, 6),
      mats.gildedTrimMat,
    );
    makaraUpperJaw.rotation.z = sx * Math.PI * 0.34;
    makaraUpperJaw.position.set(sx * 1.24, 0.42, 0.18);
    const makaraLowerJaw = new THREE.Mesh(
      new THREE.ConeGeometry(0.055, 0.18, 6),
      mats.gildedTrimMat,
    );
    makaraLowerJaw.rotation.z = sx * Math.PI * 0.56;
    makaraLowerJaw.position.set(sx * 1.24, 0.27, 0.18);
    const makaraTail = new THREE.Mesh(
      new THREE.TorusGeometry(0.15, 0.042, 6, 12, Math.PI * 1.45),
      mats.gildedTrimMat,
    );
    makaraTail.position.set(sx * 1.66, 0.48, 0.15);
    makaraTail.rotation.z = sx * 0.6;
    torana.add(makaraBody, makaraUpperJaw, makaraLowerJaw, makaraTail);
  }

  // 7. Fierce Carved Bronze/Gold Chepu (Kirtimukha) Guardian at Apex of Tympanum + Top Gajur Crest
  const chepuGroup = new THREE.Group();
  chepuGroup.position.set(0, archRadius - 0.20, 0.18);
  const chepuFace = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.22, 1),
    mats.gildedTrimMat,
  );
  chepuFace.scale.set(1.26, 0.88, 0.62);
  chepuGroup.add(chepuFace);
  // Crown crest & radial mane spikes behind Chepu head
  for (let r = -2; r <= 2; r++) {
    const ray = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 5), mats.gildedTrimMat);
    ray.position.set(r * 0.09, 0.21 - Math.abs(r) * 0.03, 0.02);
    ray.rotation.z = -r * 0.32;
    chepuGroup.add(ray);
  }
  for (const sx of [-1, 1]) {
    // Deep-set sculpted brow & bronze-gold eye (no stark white cartoon balls)
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.04, 0.07), mats.gildedTrimMat);
    brow.position.set(sx * 0.09, 0.09, 0.14);
    brow.rotation.z = -sx * 0.28;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), mats.gateToranaBronzeMat);
    eye.position.set(sx * 0.09, 0.04, 0.13);
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.17, 6), mats.gildedTrimMat);
    horn.position.set(sx * 0.17, 0.16, 0.04);
    horn.rotation.z = -sx * 0.58;
    const claw = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.075, 0.08), mats.gildedTrimMat);
    claw.position.set(sx * 0.26, -0.06, 0.09);
    chepuGroup.add(brow, eye, horn, claw);
  }
  torana.add(chepuGroup);

  // Apical Kalash finial crowning the outer Torana arch
  const crestFinial = buildDetailedGoldenGajur(0.46, 0.14, mats.gildedTrimMat, mats.gateDarkWoodMat);
  crestFinial.position.set(0, archRadius + 0.20, 0.04);
  torana.add(crestFinial);

  return torana;
}

/**
 * Builds the lower Newari cusped trefoil blind-arch niche seen at ground level in both side bays.
 */
function buildTrefoilBlindNiche(mats: PashupatinathPbrMaterials): THREE.Group {
  const niche = new THREE.Group();
  // Faces -X (width along Z = 1.28m, height along Y = 1.76m)

  const upperIntersect = (
    x1: number,
    y1: number,
    r1: number,
    x2: number,
    y2: number,
    r2: number,
  ): [number, number] => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const d = Math.hypot(dx, dy);
    const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
    const mx = x1 + (a * dx) / d;
    const my = y1 + (a * dy) / d;
    const p1x = mx - (h * dy) / d;
    const p1y = my + (h * dx) / d;
    const p2x = mx + (h * dy) / d;
    const p2y = my - (h * dx) / d;
    return p1y >= p2y ? [p1x, p1y] : [p2x, p2y];
  };

  // Molded dark timber base sill with stepped plinth trim
  const sill = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 1.44), mats.gateDarkWoodMat);
  sill.position.set(-0.02, 0.06, 0);
  const subSill = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 1.34), mats.gateDarkWoodMat);
  subSill.position.set(-0.01, 0.15, 0);

  const stemH = 0.96;
  const outSideX = 0.32;
  const outSideR = 0.32;
  const outTopY = stemH + 0.30;
  const outTopR = 0.34;
  const [outLX, outLY] = upperIntersect(-outSideX, stemH, outSideR, 0, outTopY, outTopR);
  const [outRX, outRY] = upperIntersect(outSideX, stemH, outSideR, 0, outTopY, outTopR);

  const inSideX = 0.30;
  const inSideR = 0.21;
  const inTopY = stemH + 0.27;
  const inTopR = 0.23;
  const [inLX, inLY] = upperIntersect(-inSideX, stemH, inSideR, 0, inTopY, inTopR);
  const [inRX, inRY] = upperIntersect(inSideX, stemH, inSideR, 0, inTopY, inTopR);

  // Recessed cream plaster back panel shaped cleanly inside the trefoil contour (zero poking corners!)
  const backShape = new THREE.Shape();
  backShape.moveTo(-(outSideX + outSideR - 0.02), 0);
  backShape.lineTo(-(outSideX + outSideR - 0.02), stemH);
  backShape.absarc(-outSideX, stemH, outSideR - 0.02, Math.PI, Math.atan2(outLY - stemH, outLX + outSideX), true);
  backShape.absarc(0, outTopY, outTopR - 0.02, Math.atan2(outLY - outTopY, outLX), Math.atan2(outRY - outTopY, outRX), true);
  backShape.absarc(outSideX, stemH, outSideR - 0.02, Math.atan2(outRY - stemH, outRX - outSideX), 0, true);
  backShape.lineTo(outSideX + outSideR - 0.02, 0);
  backShape.closePath();

  const backPanel = new THREE.Mesh(
    new THREE.ExtrudeGeometry(backShape, { depth: 0.06, bevelEnabled: false }),
    mats.gateStuccoMat,
  );
  backPanel.rotation.y = -Math.PI * 0.5;
  backPanel.position.set(0.05, 0.18, 0);

  // Continuous seamless cusped Newari 3-lobed arch surround (exact mathematical cusp intersections)
  const frameShape = new THREE.Shape();
  frameShape.moveTo(-(outSideX + outSideR), 0);
  frameShape.lineTo(-(outSideX + outSideR), stemH);
  frameShape.absarc(-outSideX, stemH, outSideR, Math.PI, Math.atan2(outLY - stemH, outLX + outSideX), true);
  frameShape.absarc(0, outTopY, outTopR, Math.atan2(outLY - outTopY, outLX), Math.atan2(outRY - outTopY, outRX), true);
  frameShape.absarc(outSideX, stemH, outSideR, Math.atan2(outRY - stemH, outRX - outSideX), 0, true);
  frameShape.lineTo(outSideX + outSideR, 0);
  frameShape.lineTo(inSideX + inSideR, 0);
  frameShape.lineTo(inSideX + inSideR, stemH);
  frameShape.absarc(inSideX, stemH, inSideR, 0, Math.atan2(inRY - stemH, inRX - inSideX), false);
  frameShape.absarc(0, inTopY, inTopR, Math.atan2(inRY - inTopY, inRX), Math.atan2(inLY - inTopY, inLX), false);
  frameShape.absarc(-inSideX, stemH, inSideR, Math.atan2(inLY - stemH, inLX + inSideX), Math.PI, false);
  frameShape.lineTo(-(inSideX + inSideR), 0);
  frameShape.closePath();

  const frameGeo = new THREE.ExtrudeGeometry(frameShape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.012,
    bevelThickness: 0.012,
  });
  const archFrame = new THREE.Mesh(frameGeo, mats.gateDarkWoodMat);
  archFrame.rotation.y = -Math.PI * 0.5;
  archFrame.position.set(0.03, 0.18, 0);

  // Two crisp small symmetrical dark ventilation triangles inside upper cream plaster (matching real photo)
  for (const sz of [-0.21, 0.21]) {
    const ventTri = new THREE.Mesh(
      new THREE.ConeGeometry(0.05, 0.095, 3),
      mats.gateDarkWoodMat,
    );
    ventTri.scale.set(0.32, 1.0, 1.0);
    ventTri.rotation.y = Math.PI * 0.5;
    ventTri.position.set(-0.02, 1.12, sz);
    niche.add(ventTri);
  }

  // Carved apex Kalash finial above center trefoil lobe
  const apexKnob = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.14, 8), mats.gateDarkWoodMat);
  apexKnob.position.set(-0.03, 1.88, 0);

  niche.add(sill, subSill, backPanel, archFrame, apexKnob);
  return niche;
}

/**
 * Builds the projecting dark-wood carved shelf with 5 corbel brackets and smooth rounded lotus-petal cushion
 * supporting each Ganesha / Devi shrine relief.
 */
function buildCarvedDeityShelf(mats: PashupatinathPbrMaterials): THREE.Group {
  const shelf = new THREE.Group();
  const topPlank = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.10, 1.88), mats.gateDarkWoodMat);
  topPlank.position.set(-0.14, 0, 0);
  const subMolding = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 1.76), mats.gateDarkWoodMat);
  subMolding.position.set(-0.10, -0.09, 0);
  shelf.add(topPlank, subMolding);

  // 5 carved S-scroll bracket corbels underneath
  for (let i = -2; i <= 2; i++) {
    const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.09), mats.gateDarkWoodMat);
    corbel.position.set(-0.10, -0.20, i * 0.38);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), mats.gateDarkWoodMat);
    tip.position.set(-0.22, -0.24, i * 0.38);
    shelf.add(corbel, tip);
  }

  // Smooth sculpted dark-wood bolster rim + overlapping rounded multi-color lotus petals along shelf edge
  const cushionBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.06, 1.54),
    mats.gildedTrimMat,
  );
  cushionBar.position.set(-0.24, 0.075, 0);
  shelf.add(cushionBar);

  for (let i = -6; i <= 6; i++) {
    const petalMat =
      Math.abs(i) % 3 === 0
        ? mats.gateLotusPinkMat
        : Math.abs(i) % 2 === 0
          ? mats.gateIvoryMat
          : mats.gildedTrimMat;
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), petalMat);
    petal.scale.set(0.65, 0.78, 1.15);
    petal.position.set(-0.31, 0.085, i * 0.115);
    shelf.add(petal);
  }
  return shelf;
}

/**
 * Builds an arched polychrome bas-relief shrine for Lord Ganesha (North bay) or Devi/Bhairav (South bay).
 */
function buildDeityBasReliefShrine(
  variant: 'ganesha' | 'devi',
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const shrine = new THREE.Group();
  // Built facing +Z; rotated -PI/2 around Y when mounted on West wall

  // 1. Arched Polychrome Bas-Relief Slab with Normalized UVs [0..1] + Sobel Bas-Relief Normal Map
  const archW = 1.48;
  const rectH = 0.85;
  const totalH = rectH + archW * 0.5;
  const archShape = new THREE.Shape();
  archShape.moveTo(-archW * 0.5, 0);
  archShape.lineTo(-archW * 0.5, rectH);
  archShape.absarc(0, rectH, archW * 0.5, Math.PI, 0, true);
  archShape.lineTo(archW * 0.5, 0);
  archShape.closePath();

  const backGeo = new THREE.ShapeGeometry(archShape, 28);
  const posAttr = backGeo.attributes.position as THREE.BufferAttribute;
  const uvAttr = backGeo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    uvAttr.setXY(i, (x + archW * 0.5) / archW, y / totalH);
  }
  uvAttr.needsUpdate = true;

  const backMesh = new THREE.Mesh(
    backGeo,
    variant === 'ganesha' ? mats.gateGaneshaReliefMat : mats.gateDeviReliefMat,
  );
  backMesh.position.z = 0.02;
  shrine.add(backMesh);

  // 2. Sculpted Golden Arched Beaded Border & Crown Finial
  const goldArchRim = new THREE.Mesh(
    new THREE.TorusGeometry(archW * 0.5 + 0.03, 0.048, 8, 28, Math.PI),
    mats.gildedTrimMat,
  );
  goldArchRim.position.set(0, rectH, 0.05);
  for (let b = 1; b < 14; b++) {
    const ang = (b / 14) * Math.PI;
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), mats.gildedTrimMat);
    bead.position.set(
      Math.cos(ang) * (archW * 0.5 + 0.05),
      rectH + Math.sin(ang) * (archW * 0.5 + 0.05),
      0.065,
    );
    shrine.add(bead);
  }
  for (const sx of [-1, 1]) {
    const sideGold = new THREE.Mesh(
      new THREE.BoxGeometry(0.075, rectH, 0.065),
      mats.gildedTrimMat,
    );
    sideGold.position.set(sx * (archW * 0.5 + 0.02), rectH * 0.5, 0.05);
    shrine.add(sideGold);
  }
  const topCrownKnob = new THREE.Mesh(
    new THREE.ConeGeometry(0.075, 0.18, 8),
    mats.gildedTrimMat,
  );
  topCrownKnob.position.set(0, totalH + 0.11, 0.05);
  shrine.add(goldArchRim, topCrownKnob);

  if (variant === 'devi') {
    // Sleek raised 3D Golden Trishul aligned cleanly with painted Trishul on Devi's right side
    const trishulShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.013, 0.013, 0.92, 8),
      mats.gildedTrimMat,
    );
    trishulShaft.position.set(0.42, 0.84, 0.045);
    trishulShaft.rotation.z = -0.06;
    const trishulArc = new THREE.Mesh(
      new THREE.TorusGeometry(0.068, 0.013, 6, 12, Math.PI),
      mats.gildedTrimMat,
    );
    trishulArc.rotation.z = Math.PI - 0.06;
    trishulArc.position.set(0.45, 1.26, 0.045);
    const trishulTip = new THREE.Mesh(
      new THREE.ConeGeometry(0.022, 0.09, 6),
      mats.gildedTrimMat,
    );
    trishulTip.position.set(0.452, 1.31, 0.045);
    trishulTip.rotation.z = -0.06;
    shrine.add(trishulShaft, trishulArc, trishulTip);
  }

  return shrine;
}

/**
 * Builds the detailed Guardian Simha Stone Lion sitting on a 3-tier carved grey stone pedestal,
 * with sculpted curly mane, roaring jaws, planted paws, and subtle ceremonial crimson/gold accents.
 */
function buildDetailedGateSimhaLion(mats: PashupatinathPbrMaterials): THREE.Group {
  const lion = new THREE.Group();

  // 1. Ornate 3-tier Carved Newari Basalt Pedestal with Recessed Waist Medallions
  const base1 = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.20, 1.08), mats.gateCapitalStoneMat);
  base1.position.y = 0.10;
  base1.castShadow = true;
  base1.receiveShadow = true;

  const baseStep = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.08, 0.98), mats.gateBasaltShaftMat);
  baseStep.position.y = 0.24;

  const waist = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.30, 0.84), mats.gateBasaltShaftMat);
  waist.position.y = 0.43;
  waist.castShadow = true;

  // Carved stone corner pilasters & lotus medallion reliefs on pedestal waist
  for (const sx of [-0.38, 0.38]) {
    for (const sz of [-0.38, 0.38]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.32, 0.12), mats.gateCapitalStoneMat);
      p.position.set(sx, 0.43, sz);
      lion.add(p);
    }
  }
  const frontLotus = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.025, 8, 16),
    mats.gateCapitalStoneMat,
  );
  frontLotus.position.set(0, 0.43, 0.43);
  const frontBoss = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), mats.gateCapitalStoneMat);
  frontBoss.scale.set(1, 1, 0.5);
  frontBoss.position.set(0, 0.43, 0.44);

  const capMold = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.06, 0.96), mats.gateBasaltShaftMat);
  capMold.position.y = 0.61;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.10, 1.06), mats.gateCapitalStoneMat);
  cap.position.y = 0.69;
  cap.castShadow = true;
  lion.add(base1, baseStep, waist, frontLotus, frontBoss, capMold, cap);

  // 2. Sculpted Newari Stone Simha Lion Anatomy (facing +Z locally; rotated -PI/2 around Y to face West)
  const stoneMat = mats.gateBasaltShaftMat;
  const carveMat = mats.gateCapitalStoneMat;
  const baseY = 0.74;

  // Matte pale-stone material for carved teeth & sclera (authentic stone carving, never bright white plastic)
  const carvedToothMat = mats.sandstoneCopingMat;
  const carvedEyeMat = mats.sandstoneCopingMat;
  const carvedTongueMat = mats.dachiAppaBrickMat;
  const sindoorTilakMat = mats.sindoorMat;

  // Smoothly tapered seated body profile (haunches -> narrow waist -> broad muscular chest)
  const bodyProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.28, 0.04),
    new THREE.Vector2(0.30, 0.16),
    new THREE.Vector2(0.23, 0.34),
    new THREE.Vector2(0.21, 0.46),
    new THREE.Vector2(0.27, 0.62),
    new THREE.Vector2(0.24, 0.76),
    new THREE.Vector2(0.14, 0.86),
    new THREE.Vector2(0.01, 0.90),
  ];
  const torsoMesh = new THREE.Mesh(new THREE.LatheGeometry(bodyProfile, 18), stoneMat);
  torsoMesh.rotation.x = 0.30;
  torsoMesh.position.set(0, baseY + 0.01, -0.10);
  torsoMesh.castShadow = true;
  lion.add(torsoMesh);

  // Folded muscular hind thighs & rounded rear paws resting firmly on pedestal
  for (const sx of [-1, 1]) {
    const thigh = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), stoneMat);
    thigh.scale.set(0.75, 1.15, 1.35);
    thigh.position.set(sx * 0.21, baseY + 0.19, -0.06);
    thigh.rotation.x = 0.35;

    const hindFoot = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 8), stoneMat);
    hindFoot.scale.set(0.78, 0.48, 1.35);
    hindFoot.position.set(sx * 0.22, baseY + 0.04, 0.06);
    lion.add(thigh, hindFoot);
  }

  // Layered spiral stone chest curls & carved pendant bell medallion
  for (let row = 0; row < 3; row++) {
    const ry = baseY + 0.36 + row * 0.13;
    const rz = 0.19 - row * 0.015;
    const count = 4 - (row % 2);
    for (let k = 0; k < count; k++) {
      const cx = (k - (count - 1) * 0.5) * 0.105;
      const curl = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.021, 8, 14), carveMat);
      curl.position.set(cx, ry, rz);
      curl.rotation.y = cx * 1.4;
      const curlCore = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), stoneMat);
      curlCore.position.set(cx, ry, rz + 0.008);
      lion.add(curl, curlCore);
    }
  }
  const neckCollar = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.026, 8, 18), carveMat);
  neckCollar.rotation.x = Math.PI * 0.42;
  neckCollar.position.set(0, baseY + 0.65, 0.15);
  const bellPendant = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), carveMat);
  bellPendant.position.set(0, baseY + 0.61, 0.31);
  lion.add(neckCollar, bellPendant);

  // Muscular forelegs with sculpted shoulders, elbows, stone anklets & rounded paws + 4 carved toes
  for (const sx of [-1, 1]) {
    const xPos = sx * 0.18;
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), stoneMat);
    shoulder.scale.set(0.85, 1.15, 1.0);
    shoulder.position.set(xPos, baseY + 0.50, 0.19);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.074, 0.28, 12), stoneMat);
    upperArm.position.set(xPos, baseY + 0.36, 0.22);
    upperArm.rotation.x = -0.14;

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.064, 0.28, 12), stoneMat);
    forearm.position.set(xPos, baseY + 0.16, 0.24);

    const anklet = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.018, 8, 14), carveMat);
    anklet.rotation.x = Math.PI * 0.5;
    anklet.position.set(xPos, baseY + 0.09, 0.24);

    const pawPad = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 8), stoneMat);
    pawPad.scale.set(0.92, 0.42, 1.05);
    pawPad.position.set(xPos, baseY + 0.032, 0.28);

    // 4 carved stone toes & rounded claws on each forepaw
    for (let t = -1.5; t <= 1.5; t += 1) {
      const toe = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.08, 8), carveMat);
      toe.rotation.x = Math.PI * 0.44;
      toe.position.set(xPos + t * 0.036, baseY + 0.028, 0.36);
      const toeTip = new THREE.Mesh(new THREE.SphereGeometry(0.019, 8, 6), carveMat);
      toeTip.position.set(xPos + t * 0.036, baseY + 0.022, 0.398);
      lion.add(toe, toeTip);
    }
    lion.add(shoulder, upperArm, forearm, anklet, pawPad);
  }

  // 3. Monolithic Chiseled Newari Lion Head & Face (100% smooth sculpted organic curves, zero boxes!)
  const headY = baseY + 0.85;
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.215, 22, 18), stoneMat);
  cranium.scale.set(1.04, 0.96, 0.98);
  cranium.position.set(0, headY, 0.165);

  // Tapered curved stone nasal bridge sloping seamlessly from forehead into wide feline nose pad
  const noseBridge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.056, 0.135, 14),
    stoneMat,
  );
  noseBridge.rotation.x = -0.34;
  noseBridge.scale.set(1.05, 1.0, 0.85);
  noseBridge.position.set(0, headY + 0.018, 0.335);

  // Broad rounded feline stone nose tip + carved dark nostril hollows
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), carveMat);
  noseTip.scale.set(1.22, 0.72, 0.88);
  noseTip.position.set(0, headY - 0.036, 0.382);
  for (const sx of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), mats.wroughtIronMat);
    nostril.scale.set(1.2, 0.8, 0.8);
    nostril.position.set(sx * 0.028, headY - 0.044, 0.418);
    lion.add(nostril);
  }

  // Sculpted rounded cheekbone jowls + plump twin feline whisker-muzzle cushions
  for (const sx of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), stoneMat);
    cheek.scale.set(0.95, 0.84, 1.0);
    cheek.position.set(sx * 0.105, headY - 0.038, 0.27);

    const muzzlePad = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), stoneMat);
    muzzlePad.scale.set(1.08, 0.72, 1.02);
    muzzlePad.position.set(sx * 0.056, headY - 0.075, 0.342);
    lion.add(cheek, muzzlePad);
  }

  // Dark recessed mouth cavity & curved sculpted lower jaw + carved bearded chin curls
  const mouthCavity = new THREE.Mesh(new THREE.SphereGeometry(0.076, 12, 10), mats.wroughtIronMat);
  mouthCavity.scale.set(1.05, 0.55, 0.85);
  mouthCavity.position.set(0, headY - 0.115, 0.33);

  const lowerJaw = new THREE.Mesh(new THREE.SphereGeometry(0.088, 16, 12), stoneMat);
  lowerJaw.scale.set(1.04, 0.50, 1.02);
  lowerJaw.rotation.x = 0.22;
  lowerJaw.position.set(0, headY - 0.158, 0.325);

  const chinLip = new THREE.Mesh(
    new THREE.TorusGeometry(0.066, 0.024, 8, 14, Math.PI),
    carveMat,
  );
  chinLip.rotation.z = Math.PI;
  chinLip.rotation.x = -0.35;
  chinLip.position.set(0, headY - 0.145, 0.345);

  // Subtle matte dark-terracotta stone tongue inside mouth cavity
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), carvedTongueMat);
  tongue.scale.set(1.05, 0.42, 1.25);
  tongue.position.set(0, headY - 0.128, 0.355);

  // Matte honed stone canines & 4 carved front incisors
  for (const sx of [-1, 1]) {
    const upperFang = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.015, 0.044, 10), carvedToothMat);
    upperFang.rotation.x = Math.PI;
    upperFang.position.set(sx * 0.056, headY - 0.105, 0.388);
    const lowerFang = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.013, 0.038, 10), carvedToothMat);
    lowerFang.position.set(sx * 0.046, headY - 0.132, 0.382);
    lion.add(upperFang, lowerFang);
  }
  for (let t = -1.5; t <= 1.5; t += 1) {
    const incisor = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), carvedToothMat);
    incisor.scale.set(0.85, 1.25, 0.75);
    incisor.position.set(t * 0.020, headY - 0.098, 0.392);
    lion.add(incisor);
  }

  // Carved S-scroll Brow Ridges, Almond Stone Eyelids, Stone Eyes & Cheek Whisker Scrolls
  for (const sx of [-1, 1]) {
    // S-curved chiseled brow ridge sweeping cleanly over each eye
    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.025, headY + 0.072, 0.355),
      new THREE.Vector3(sx * 0.082, headY + 0.098, 0.348),
      new THREE.Vector3(sx * 0.145, headY + 0.082, 0.305),
    ]);
    const browRidge = new THREE.Mesh(new THREE.TubeGeometry(browCurve, 12, 0.021, 8, false), carveMat);

    // Carved upper & lower stone eyelid rims framing almond stone eye
    const upperLid = new THREE.Mesh(
      new THREE.TorusGeometry(0.038, 0.011, 6, 12, Math.PI),
      carveMat,
    );
    upperLid.position.set(sx * 0.088, headY + 0.042, 0.335);
    upperLid.rotation.z = sx * -0.15;

    const lowerLid = new THREE.Mesh(
      new THREE.TorusGeometry(0.036, 0.009, 6, 12, Math.PI),
      carveMat,
    );
    lowerLid.position.set(sx * 0.088, headY + 0.046, 0.332);
    lowerLid.rotation.z = Math.PI - sx * 0.15;

    const eyeBall = new THREE.Mesh(new THREE.SphereGeometry(0.031, 12, 10), carvedEyeMat);
    eyeBall.scale.set(1.12, 0.68, 0.65);
    eyeBall.position.set(sx * 0.088, headY + 0.044, 0.326);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), carveMat);
    iris.scale.set(1, 1, 0.65);
    iris.position.set(sx * 0.088, headY + 0.044, 0.342);

    // Sculpted S-scroll feline whisker curl sweeping along cheek
    const whiskerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.095, headY - 0.068, 0.365),
      new THREE.Vector3(sx * 0.152, headY - 0.062, 0.335),
      new THREE.Vector3(sx * 0.185, headY - 0.095, 0.285),
      new THREE.Vector3(sx * 0.155, headY - 0.125, 0.268),
    ]);
    const whisker = new THREE.Mesh(new THREE.TubeGeometry(whiskerCurve, 14, 0.016, 8, false), carveMat);

    // Sculpted rounded lion ear with dark concave inner hollow (zero sharp cones!)
    const earOuter = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), stoneMat);
    earOuter.scale.set(0.78, 1.12, 0.48);
    earOuter.position.set(sx * 0.182, headY + 0.145, 0.155);
    earOuter.rotation.z = -sx * 0.38;
    const earHollow = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), carveMat);
    earHollow.scale.set(0.75, 1.0, 0.45);
    earHollow.position.set(sx * 0.178, headY + 0.140, 0.172);
    earHollow.rotation.z = -sx * 0.38;

    lion.add(browRidge, upperLid, lowerLid, eyeBall, iris, whisker, earOuter, earHollow);
  }
  lion.add(cranium, noseBridge, noseTip, mouthCavity, lowerJaw, chinLip, tongue);

  // 4. Lush Two-Tier Carved Newari Spiral Rosette Mane Curls + Crown Lotus Crest
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const cx = Math.cos(a) * 0.215;
    const cy = headY + Math.sin(a) * 0.21;
    const curl = new THREE.Mesh(new THREE.TorusGeometry(0.050, 0.023, 8, 14), carveMat);
    curl.position.set(cx, cy, 0.145);
    curl.rotation.y = Math.cos(a) * 0.38;
    const curlBoss = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), stoneMat);
    curlBoss.position.set(cx, cy, 0.155);
    lion.add(curl, curlBoss);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.26;
    const bx = Math.cos(a) * 0.245;
    const by = headY - 0.03 + Math.sin(a) * 0.225;
    const backRing = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.024, 8, 12), stoneMat);
    backRing.position.set(bx, by, 0.045);
    backRing.rotation.y = Math.cos(a) * 0.55;
    const backBoss = new THREE.Mesh(new THREE.SphereGeometry(0.030, 8, 6), carveMat);
    backBoss.position.set(bx, by, 0.055);
    lion.add(backRing, backBoss);
  }

  // Carved 3-lobe rounded stone crown medallion & delicate flush matte vermilion tilak
  for (const [ox, oy, s] of [[0, 0.245, 1.0], [-0.042, 0.225, 0.72], [0.042, 0.225, 0.72]]) {
    const crestPetal = new THREE.Mesh(new THREE.SphereGeometry(0.042 * s, 10, 8), carveMat);
    crestPetal.scale.set(0.85, 1.25, 0.65);
    crestPetal.position.set(ox, headY + oy, 0.175);
    lion.add(crestPetal);
  }
  const tika = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), sindoorTilakMat);
  tika.scale.set(0.85, 1.2, 0.45);
  tika.position.set(0, headY + 0.115, 0.352);

  // S-curved sculpted tail rising up the back with carved lotus tuft
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, baseY + 0.10, -0.33),
    new THREE.Vector3(0.16, baseY + 0.30, -0.40),
    new THREE.Vector3(0.10, baseY + 0.56, -0.28),
    new THREE.Vector3(0.02, baseY + 0.66, -0.20),
  ]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 12, 0.034, 8, false), stoneMat);
  const tailTuft = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), carveMat);
  tailTuft.scale.set(0.85, 1.35, 0.85);
  tailTuft.position.set(0.02, baseY + 0.70, -0.19);
  tailTuft.rotation.x = 0.4;

  lion.add(tika, tail, tailTuft);
  return lion;
}

/**
 * Builds the 3D Sculpted Blue Lord Shiva standing in front of the Kailash & Ganga tableau,
 * complete with four arms, tall golden Trishul, tiger-skin dhoti, crescent moon & Rudraksha garland.
 */
function buildSculptedUpperShivaFigure(mats: PashupatinathPbrMaterials): THREE.Group {
  const shiva = new THREE.Group();
  // Built facing +Z; subtle gleaming 3D gilded relief accents aligned to the detailed painted Shiva tableau

  // Tall slender 3D Golden Trishul (aligned with pixel x=654 on 2.40m plane -> x = +0.335m)
  const trishulPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.017, 0.017, 1.82, 8),
    mats.gildedTrimMat,
  );
  trishulPole.position.set(0.335, 1.14, 0.02);

  const trishulCenter = new THREE.Mesh(
    new THREE.ConeGeometry(0.036, 0.19, 8),
    mats.gildedTrimMat,
  );
  trishulCenter.position.set(0.335, 2.11, 0.02);

  const trishulArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.105, 0.016, 6, 14, Math.PI),
    mats.gildedTrimMat,
  );
  trishulArc.rotation.z = Math.PI;
  trishulArc.position.set(0.335, 2.02, 0.02);

  // Subtle 3D Golden Damaru drum & Kamandalu pot
  const damaruTop = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.06, 8), mats.gildedTrimMat);
  damaruTop.rotation.x = Math.PI;
  damaruTop.position.set(0.335, 1.77, 0.028);
  const damaruBot = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.06, 8), mats.gildedTrimMat);
  damaruBot.position.set(0.335, 1.71, 0.028);

  const kamandalu = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), mats.gildedTrimMat);
  kamandalu.scale.set(0.95, 1.1, 0.48);
  kamandalu.position.set(0.375, 1.66, 0.025);

  shiva.add(trishulPole, trishulCenter, trishulArc, damaruTop, damaruBot, kamandalu);
  return shiva;
}

/**
 * Builds a continuous sculpted 3D Golden Devanagari ॐ (Om) emblem for the upper sky-blue gable.
 */
function build3DGoldenOmEmblem(goldMat: THREE.Material): THREE.Group {
  const om = new THREE.Group();
  // Built facing +Z using smooth continuous CatmullRomCurve3 strokes with rounded end-caps

  const addStroke = (pts: Array<[number, number]>, radius: number, segments = 32) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, segments, radius, 10, false), goldMat);
    const startCap = new THREE.Mesh(new THREE.SphereGeometry(radius, 8, 8), goldMat);
    startCap.position.set(pts[0][0], pts[0][1], 0);
    const endCap = new THREE.Mesh(new THREE.SphereGeometry(radius, 8, 8), goldMat);
    endCap.position.set(pts[pts.length - 1][0], pts[pts.length - 1][1], 0);
    om.add(tube, startCap, endCap);
  };

  // Left double-bowl "३" body of Devanagari Om
  addStroke(
    [
      [-0.22, 0.17],
      [-0.08, 0.27],
      [0.04, 0.16],
      [-0.09, 0.03],
      [0.06, -0.07],
      [0.01, -0.24],
      [-0.17, -0.27],
      [-0.29, -0.14],
    ],
    0.046,
    40,
  );

  // Sweeping right auspicious tail of Om emerging from waist
  addStroke(
    [
      [-0.07, 0.03],
      [0.10, 0.07],
      [0.27, 0.03],
      [0.33, -0.12],
      [0.24, -0.25],
      [0.14, -0.20],
    ],
    0.042,
    30,
  );

  // Upward-curving Chandrabindu crescent & Bindu dot above
  addStroke(
    [
      [-0.03, 0.35],
      [0.12, 0.28],
      [0.27, 0.35],
    ],
    0.028,
    18,
  );

  const bindu = new THREE.Mesh(new THREE.SphereGeometry(0.054, 12, 10), goldMat);
  bindu.scale.set(1, 1, 0.65);
  bindu.position.set(0.12, 0.44, 0);
  om.add(bindu);

  return om;
}

/**
 * Builds an openwork dark-carved timber scrollwork panel for the upper balcony balustrade & eave bargeboards.
 */
function buildOpenworkScrollworkPanel(
  width: number,
  height: number,
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const panel = new THREE.Group();
  // Spans along Z (width) and Y (height)

  // Top & bottom thin frame rails
  for (const sy of [-1, 1]) {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(0.10, 0.06, width),
      mats.gateDarkWoodMat,
    );
    rail.position.y = sy * (height * 0.5 - 0.03);
    panel.add(rail);
  }

  // Symmetrical carved S-scroll medallions along panel width
  const count = Math.max(2, Math.round(width / 0.55));
  for (let i = 0; i < count; i++) {
    const cz = -width * 0.5 + ((i + 0.5) / count) * width;
    const scroll1 = new THREE.Mesh(
      new THREE.TorusGeometry(height * 0.30, 0.032, 6, 12, Math.PI * 1.4),
      mats.gateDarkWoodMat,
    );
    scroll1.rotation.y = Math.PI * 0.5;
    scroll1.rotation.x = i % 2 === 0 ? 0.3 : -0.3;
    scroll1.position.set(0, 0, cz - 0.08);

    const scroll2 = new THREE.Mesh(
      new THREE.TorusGeometry(height * 0.24, 0.028, 6, 12, Math.PI * 1.3),
      mats.gateDarkWoodMat,
    );
    scroll2.rotation.y = Math.PI * 0.5;
    scroll2.rotation.x = Math.PI + (i % 2 === 0 ? 0.2 : -0.2);
    scroll2.position.set(0, 0, cz + 0.09);

    const leaf = new THREE.Mesh(
      new THREE.BoxGeometry(0.07, height * 0.42, 0.05),
      mats.gateDarkWoodMat,
    );
    leaf.rotation.x = i % 2 === 0 ? 0.65 : -0.65;
    leaf.position.set(0, 0, cz);
    panel.add(scroll1, scroll2, leaf);
  }
  return panel;
}

/**
 * Builds a hollow open arched gallery veranda bay (spanning Z = 2.65..5.65 on either side of the central shrine)
 * with cream pilasters, wide elliptical open arch spandrel, dark-wood curved arch trim & corner brackets,
 * and open interior ceiling rafters visible from outside.
 */
function buildOpenVerandaWing(
  sideSign: -1 | 1,
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const wing = new THREE.Group();
  // Local coordinates relative to westGate center:
  // Wing spans Z from sideSign*2.55 to sideSign*5.55 (center Z = sideSign*4.05, span = 3.0m)
  // Y spans from 6.20 (veranda floor) to 9.45 (roof eave beam)
  const centerZ = sideSign * 4.05;
  const xFront = -1.78;
  const xBack = 1.62;
  const floorY = 6.20;
  const colHeight = 3.22;

  // Veranda stone/cream floor deck
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(3.75, 0.16, 3.15),
    mats.gateStuccoMat,
  );
  deck.position.set(-0.08, floorY + 0.08, centerZ);
  deck.receiveShadow = true;
  wing.add(deck);

  // Outer corner columns (Front & Back at Z = sideSign * 5.42) + Rear inner column
  for (const [cx, cz] of [
    [xFront, sideSign * 5.42],
    [xBack, sideSign * 5.42],
    [xBack, sideSign * 2.68],
  ] as Array<[number, number]>) {
    const col = buildUpperVerandaColumn(colHeight, 0.17, mats);
    col.position.set(cx, floorY + 0.16, cz);
    wing.add(col);
  }

  // Front & Back Wide Semi-Elliptical Open Arch Spandrels (spanning 2.60m clear width)
  const spandrelW = 2.62;
  const spandrelH = 1.38;
  const spandrelShape = new THREE.Shape();
  spandrelShape.moveTo(-spandrelW * 0.5, 0);
  spandrelShape.lineTo(-spandrelW * 0.5, spandrelH);
  spandrelShape.lineTo(spandrelW * 0.5, spandrelH);
  spandrelShape.lineTo(spandrelW * 0.5, 0);
  // Carve semi-elliptical arch cutout
  const steps = 20;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI;
    const px = Math.cos(a) * (spandrelW * 0.5);
    const py = Math.sin(a) * (spandrelH * 0.80);
    spandrelShape.lineTo(px, py);
  }
  spandrelShape.closePath();

  const spandrelGeo = new THREE.ExtrudeGeometry(spandrelShape, {
    depth: 0.24,
    bevelEnabled: false,
  });

  for (const fx of [xFront - 0.12, xBack - 0.12]) {
    const archWall = new THREE.Mesh(spandrelGeo, mats.gateStuccoMat);
    archWall.rotation.y = Math.PI * 0.5;
    archWall.position.set(fx, floorY + 2.02, centerZ);
    archWall.castShadow = true;
    wing.add(archWall);

    // Dark curved arch trim band along inner arch curve
    const archTrimPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 18; i++) {
      const a = (i / 18) * Math.PI;
      archTrimPts.push(
        new THREE.Vector3(
          fx + 0.12,
          floorY + 2.02 + Math.sin(a) * (spandrelH * 0.80),
          centerZ + Math.cos(a) * (spandrelW * 0.49),
        ),
      );
    }
    const archTrim = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archTrimPts), 18, 0.055, 6, false),
      mats.gateDarkWoodMat,
    );
    wing.add(archTrim);
  }

  // Side Outer Arch (on Z = sideSign * 5.42 spanning between xFront & xBack)
  const sideSpan = xBack - xFront - 0.28;
  const sideSpandrel = new THREE.Shape();
  sideSpandrel.moveTo(-sideSpan * 0.5, 0);
  sideSpandrel.lineTo(-sideSpan * 0.5, spandrelH);
  sideSpandrel.lineTo(sideSpan * 0.5, spandrelH);
  sideSpandrel.lineTo(sideSpan * 0.5, 0);
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * Math.PI;
    sideSpandrel.lineTo(Math.cos(a) * (sideSpan * 0.5), Math.sin(a) * (spandrelH * 0.78));
  }
  sideSpandrel.closePath();
  const sideArchMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(sideSpandrel, { depth: 0.22, bevelEnabled: false }),
    mats.gateStuccoMat,
  );
  sideArchMesh.position.set(-0.08, floorY + 2.02, sideSign * 5.32);
  wing.add(sideArchMesh);

  // Balcony Balustrade Parapet on Front & Back (Y = 6.20 .. 7.04) with openwork dark scrollwork
  for (const bx of [xFront, xBack]) {
    const lowerCurb = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.16, 2.95),
      mats.gateStuccoMat,
    );
    lowerCurb.position.set(bx, floorY + 0.22, centerZ);

    const topRail = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.14, 2.98),
      mats.gateStuccoMat,
    );
    topRail.position.set(bx, floorY + 0.88, centerZ);

    const endPier = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.80, 0.42),
      mats.gateStuccoMat,
    );
    endPier.position.set(bx, floorY + 0.52, sideSign * 5.35);

    const midPier = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.74, 0.24),
      mats.gateStuccoMat,
    );
    midPier.position.set(bx, floorY + 0.52, sideSign * 4.05);

    // Openwork carved wood scrollwork panels inside parapet openings!
    const scrollA = buildOpenworkScrollworkPanel(1.05, 0.52, mats);
    scrollA.position.set(bx, floorY + 0.54, sideSign * 3.30);
    const scrollB = buildOpenworkScrollworkPanel(1.05, 0.52, mats);
    scrollB.position.set(bx, floorY + 0.54, sideSign * 4.72);

    wing.add(lowerCurb, topRail, endPier, midPier, scrollA, scrollB);
  }

  // Dark Timber Ceiling Rafters inside the open veranda
  for (let rx = -1.4; rx <= 1.3; rx += 0.68) {
    const rafter = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.12, 3.0),
      mats.gateDarkWoodMat,
    );
    rafter.position.set(rx, floorY + 3.16, centerZ);
    wing.add(rafter);
  }

  return wing;
}

/**
 * Builds a custom stepped sweeping pagoda roof geometry matching the Paschim Dwar silhouette:
 * central peaked gable over the Om pediment flaring into upturned wing eaves with crimson fascia rim.
 */
function buildSweepingGateMainRoof(mats: PashupatinathPbrMaterials): THREE.Group {
  const roof = new THREE.Group();
  // Spans Z in [-6.35 .. +6.35], X in [-2.65 .. +2.55]
  // Central gable peak at Z=0, Y=11.02; central shoulder at |Z|=2.45, Y=9.58; wing tips upturned to Y=9.76 at |Z|=6.35!

  const zNodes = [-6.35, -5.65, -2.55, 0.0, 2.55, 5.65, 6.35];
  const xNodes = [-2.65, -1.75, 0.0, 1.75, 2.55];

  const getRidgeY = (z: number): number => {
    const az = Math.abs(z);
    if (az <= 2.55) {
      // Steep triangular gable over the Om pediment
      return 11.05 - (az / 2.55) * 1.25;
    }
    if (az <= 5.65) {
      return 9.80 - ((az - 2.55) / 3.10) * 0.10;
    }
    // Graceful Nepali upturned eave tip
    return 9.70 + ((az - 5.65) / 0.70) * 0.18;
  };

  const getRoofY = (x: number, z: number): number => {
    const az = Math.abs(z);
    const ridgeY = getRidgeY(z);
    const ax = Math.abs(x);
    if (az <= 2.55) {
      // Central gabled block pitches gently along X from center ridge outward
      return ridgeY - (ax / 2.65) * 0.34;
    }
    // Side wing roofs slope down toward front/back eaves AND slightly rise at corners
    const eaveDrop = (ax / 2.65) * 0.38;
    const cornerLift = ax > 1.7 && az > 5.4 ? 0.14 : 0;
    return ridgeY - eaveDrop + cornerLift;
  };

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const nx = xNodes.length;
  const nz = zNodes.length;

  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      const x = xNodes[ix];
      const z = zNodes[iz];
      const y = getRoofY(x, z);
      positions.push(x, y, z);
      uvs.push((z + 6.35) / 12.7, (x + 2.65) / 5.2);
    }
  }
  for (let iz = 0; iz < nz - 1; iz++) {
    for (let ix = 0; ix < nx - 1; ix++) {
      const a = iz * nx + ix;
      const b = a + 1;
      const c = a + nx;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const roofGeo = new THREE.BufferGeometry();
  roofGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  roofGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  roofGeo.setIndex(indices);
  roofGeo.computeVertexNormals();

  const roofTop = new THREE.Mesh(roofGeo, mats.gateRoofSheetMat);
  roofTop.castShadow = true;
  roofTop.receiveShadow = true;
  roof.add(roofTop);

  // Dark Timber Under-Roof Soffit Plate (offset -0.07m below top sheet)
  const soffitGeo = roofGeo.clone();
  const soffitPos = soffitGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < soffitPos.count; i++) {
    soffitPos.setY(i, soffitPos.getY(i) - 0.07);
  }
  soffitGeo.computeVertexNormals();
  const roofSoffit = new THREE.Mesh(soffitGeo, mats.gateDarkWoodMat);
  roof.add(roofSoffit);

  // Crimson-Red Pagoda Eave Fascia Border & Carved Dark-Wood Scrollwork along West & East Eaves
  for (const ex of [-2.63, 2.53]) {
    const fasciaPts: THREE.Vector3[] = [];
    for (const z of zNodes) {
      fasciaPts.push(new THREE.Vector3(ex, getRoofY(ex, z) - 0.03, z));
    }
    const fasciaPipe = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fasciaPts), 28, 0.065, 6, false),
      mats.crimsonTrimMat,
    );
    roof.add(fasciaPipe);

    // Sub-eave carved dark-wood decorative scrollwork panels along wing eaves
    for (const sz of [-1, 1]) {
      const eaveScroll = buildOpenworkScrollworkPanel(2.85, 0.34, mats);
      eaveScroll.position.set(ex + (ex < 0 ? 0.16 : -0.16), 9.26, sz * 4.05);
      roof.add(eaveScroll);
    }
  }

  // Side outer gable bargeboards at Z = ±6.32 with upturned finials
  for (const sz of [-1, 1]) {
    const sidePts = xNodes.map((x) => new THREE.Vector3(x, getRoofY(x, sz * 6.32) - 0.03, sz * 6.32));
    const sideRim = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sidePts), 12, 0.065, 6, false),
      mats.crimsonTrimMat,
    );
    roof.add(sideRim);

    // Ornate corner fretwork eave pendants (matching the stepped key pattern on photo corners)
    for (const fx of [-2.35, 2.25]) {
      const fret = new THREE.Mesh(
        new THREE.BoxGeometry(0.10, 0.32, 0.56),
        mats.gateDarkWoodMat,
      );
      fret.position.set(fx, 9.32, sz * 5.82);
      roof.add(fret);
    }
  }

  return roof;
}

/**
 * Builds the Upper Clerestory Cupola with crisp black-wood crisscross Tikijhya lattice grilles,
 * flared pagoda cap roof, and the iconic Triple Golden Gajur (Tri-Kalash) spire!
 */
function buildUpperCupolaAndTripleGajur(mats: PashupatinathPbrMaterials): THREE.Group {
  const cupola = new THREE.Group();
  const baseY = 10.65;
  const winCenterY = 11.30; // cleanly above main roof ridge peak (10.87 at X=±1.425)

  // 1. Cream Clerestory Box Frame — skirt extends seamlessly down to Y=9.38 inside the central gable
  //    so zero air gap ever appears where the pitched main roof slopes away along Z and X.
  const coreBottomY = 9.38;
  const coreTopY = baseY + 1.18; // 11.83
  const coreH = coreTopY - coreBottomY;
  const core = new THREE.Mesh(
    new THREE.BoxGeometry(2.85, coreH, 4.65),
    mats.gateStuccoMat,
  );
  core.position.set(0, coreBottomY + coreH * 0.5, 0);
  core.castShadow = true;
  cupola.add(core);

  // Helper: adds a framed Tikijhya lattice window with mathematically clipped diagonal bars (no corner overhang!)
  const addClippedLatticeWindow = (
    cx: number,
    cy: number,
    cz: number,
    winW: number,
    winH: number,
    facingX: boolean,
    sign: -1 | 1,
  ) => {
    const innerW = winW - 0.14;
    const innerH = winH - 0.14;
    const recess = new THREE.Mesh(
      facingX
        ? new THREE.BoxGeometry(0.04, innerH, innerW)
        : new THREE.BoxGeometry(innerW, innerH, 0.04),
      mats.gateIvoryMat,
    );
    recess.position.set(
      facingX ? cx + sign * 0.008 : cx,
      cy,
      facingX ? cz : cz + sign * 0.008,
    );
    cupola.add(recess);

    // 4 clean mitered outer border stiles (proud over backing so white backing never peeks outside)
    const barThick = 0.075;
    const frameDepth = 0.075;
    const topBar = new THREE.Mesh(
      facingX
        ? new THREE.BoxGeometry(frameDepth, barThick, winW)
        : new THREE.BoxGeometry(winW, barThick, frameDepth),
      mats.gateDarkWoodMat,
    );
    topBar.position.set(cx, cy + (winH - barThick) * 0.5, cz);
    const botBar = new THREE.Mesh(
      facingX
        ? new THREE.BoxGeometry(frameDepth, barThick, winW)
        : new THREE.BoxGeometry(winW, barThick, frameDepth),
      mats.gateDarkWoodMat,
    );
    botBar.position.set(cx, cy - (winH - barThick) * 0.5, cz);
    const leftBar = new THREE.Mesh(
      facingX
        ? new THREE.BoxGeometry(frameDepth, winH, barThick)
        : new THREE.BoxGeometry(barThick, winH, frameDepth),
      mats.gateDarkWoodMat,
    );
    leftBar.position.set(
      facingX ? cx : cx - (winW - barThick) * 0.5,
      cy,
      facingX ? cz - (winW - barThick) * 0.5 : cz,
    );
    const rightBar = new THREE.Mesh(
      facingX
        ? new THREE.BoxGeometry(frameDepth, winH, barThick)
        : new THREE.BoxGeometry(barThick, winH, frameDepth),
      mats.gateDarkWoodMat,
    );
    rightBar.position.set(
      facingX ? cx : cx + (winW - barThick) * 0.5,
      cy,
      facingX ? cz + (winW - barThick) * 0.5 : cz,
    );
    cupola.add(topBar, botBar, leftBar, rightBar);

    // Clipped 45-degree crisscross diagonal lattice ribs strictly inside [-hw..+hw] x [-hh..+hh]
    const hw = innerW * 0.5;
    const hh = innerH * 0.5;
    const step = 0.21;
    const diagOffset = 0.024 * sign;
    for (const dir of [-1, 1] as const) {
      for (let c = -(hw + hh); c <= hw + hh; c += step) {
        // Line: y = dir * u + c  =>  u = (y - c) * dir, clipped to u in [-hw..hw] and y in [-hh..hh]
        const uFromYMin = (-hh - c) * dir;
        const uFromYMax = (hh - c) * dir;
        const u0 = Math.max(-hw, Math.min(uFromYMin, uFromYMax));
        const u1 = Math.min(hw, Math.max(uFromYMin, uFromYMax));
        if (u1 - u0 < 0.08) continue;
        const uMid = (u0 + u1) * 0.5;
        const yMid = dir * uMid + c;
        const segLen = Math.max(0.04, (u1 - u0) * Math.SQRT2 - 0.02);
        const bar = new THREE.Mesh(
          facingX
            ? new THREE.BoxGeometry(0.036, segLen, 0.036)
            : new THREE.BoxGeometry(0.036, segLen, 0.036),
          mats.gateDarkWoodMat,
        );
        if (facingX) {
          bar.position.set(cx + diagOffset, cy + yMid, cz + uMid);
          bar.rotation.x = dir * Math.PI * 0.25;
        } else {
          bar.position.set(cx + uMid, cy + yMid, cz + diagOffset);
          bar.rotation.z = -dir * Math.PI * 0.25;
        }
        cupola.add(bar);
      }
    }
  };

  // West & East twin Tikijhya lattice grilles
  for (const fx of [-1.43, 1.43]) {
    const sign: -1 | 1 = fx < 0 ? -1 : 1;
    for (const sz of [-1, 1]) {
      addClippedLatticeWindow(fx, winCenterY, sz * 1.12, 1.96, 0.72, true, sign);
    }
  }

  // North & South side Tikijhya lattice grilles
  for (const sz of [-2.33, 2.33]) {
    const sign: -1 | 1 = sz < 0 ? -1 : 1;
    addClippedLatticeWindow(0, winCenterY, sz, 2.14, 0.70, false, sign);
  }

  // 2. Flared Concave Hipped Upper Pagoda Cap Roof (Y = 11.82 .. 12.74) with horizontal ridge & upturned corners
  const capRoofY = baseY + 1.18;
  const capXNodes = [-1.82, -1.05, 0.0, 1.05, 1.82];
  const capZNodes = [-2.95, -1.95, -1.35, 0.0, 1.35, 1.95, 2.95];
  const getCapY = (x: number, z: number): number => {
    const ax = Math.abs(x) / 1.82;
    const az = Math.abs(z);
    // Horizontal ridge between Z in [-1.35..+1.35] at X=0; hipped slopes beyond |Z| > 1.35
    const hipZ = az <= 1.35 ? 0 : (az - 1.35) / 1.60;
    const dist = Math.max(ax, hipZ);
    // Concave pagoda curve + upturned corner tip lift
    const drop = 0.86 * (1 - Math.pow(1 - dist, 1.45));
    const cornerLift = ax > 0.72 && hipZ > 0.72 ? 0.16 : 0;
    return capRoofY + 0.88 - drop + cornerLift;
  };

  const cPos: number[] = [];
  const cUv: number[] = [];
  const cIdx: number[] = [];
  const cNx = capXNodes.length;
  const cNz = capZNodes.length;
  for (let iz = 0; iz < cNz; iz++) {
    for (let ix = 0; ix < cNx; ix++) {
      const x = capXNodes[ix];
      const z = capZNodes[iz];
      cPos.push(x, getCapY(x, z), z);
      cUv.push((z + 2.95) / 5.9, (x + 1.82) / 3.64);
    }
  }
  for (let iz = 0; iz < cNz - 1; iz++) {
    for (let ix = 0; ix < cNx - 1; ix++) {
      const a = iz * cNx + ix;
      const b = a + 1;
      const c = a + cNx;
      const d = c + 1;
      cIdx.push(a, c, b, b, c, d);
    }
  }
  const capGeo = new THREE.BufferGeometry();
  capGeo.setAttribute('position', new THREE.Float32BufferAttribute(cPos, 3));
  capGeo.setAttribute('uv', new THREE.Float32BufferAttribute(cUv, 2));
  capGeo.setIndex(cIdx);
  capGeo.computeVertexNormals();

  const capRoof = new THREE.Mesh(capGeo, mats.gateRoofSheetMat);
  capRoof.castShadow = true;
  capRoof.receiveShadow = true;

  const capSoffitGeo = capGeo.clone();
  const cSoffitPos = capSoffitGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < cSoffitPos.count; i++) {
    cSoffitPos.setY(i, cSoffitPos.getY(i) - 0.065);
  }
  capSoffitGeo.computeVertexNormals();
  const capSoffit = new THREE.Mesh(capSoffitGeo, mats.gateDarkWoodMat);

  // Crimson upturned eave fascia along all 4 sides of upper pagoda roof
  for (const fx of [-1.81, 1.81]) {
    const pts = capZNodes.map((z) => new THREE.Vector3(fx, getCapY(fx, z) - 0.02, z));
    cupola.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.055, 6, false),
        mats.crimsonTrimMat,
      ),
    );
  }
  for (const sz of [-2.94, 2.94]) {
    const pts = capXNodes.map((x) => new THREE.Vector3(x, getCapY(x, sz) - 0.02, sz));
    cupola.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.055, 6, false),
        mats.crimsonTrimMat,
      ),
    );
  }

  // Horizontal ridge beam along top of upper roof
  const ridgeBeam = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.16, 2.84),
    mats.gateDarkWoodMat,
  );
  ridgeBeam.position.set(0, capRoofY + 0.88, 0);

  cupola.add(capSoffit, capRoof, ridgeBeam);

  // 3. Iconic Triple Golden Gajur Finials (Tri-Kalash Spire)
  const centerGajur = buildDetailedGoldenGajur(
    1.55,
    0.26,
    mats.gildedTrimMat,
    mats.gateDarkWoodMat,
  );
  centerGajur.position.set(0, capRoofY + 0.94, 0);
  cupola.add(centerGajur);

  for (const sz of [-1.12, 1.12]) {
    const sideGajur = buildDetailedGoldenGajur(
      1.05,
      0.19,
      mats.gildedTrimMat,
      mats.gateDarkWoodMat,
    );
    sideGajur.position.set(0, capRoofY + 0.92, sz);
    cupola.add(sideGajur);
  }

  return cupola;
}

/**
 * Builds the complete, museum-grade Paschim Dwar (Western Entrance Gatehouse of Pashupatinath)
 * faithful to the real-life Kathmandu architecture down to every carving, column capital,
 * Ganesha & Devi bas-reliefs, Surya & Chandra panels, Simha lions, Devanagari signboard,
 * upper Shiva/Kailash shrine & Poorna Kalash floral panels, open arched gallery verandas,
 * Om pediment, Tikijhya cupola, and Triple Golden Gajur.
 */
export function buildPashupatinathWestGate(
  mats: PashupatinathPbrMaterials,
): PashupatinathWestGateBuild {
  const westGate = new THREE.Group();
  westGate.name = 'PaschimDwarGatehouse';
  const beaconLights: THREE.PointLight[] = [];

  // =========================================================================
  // 1. GROUND-LEVEL MASONRY BAYS, INNER PASSAGEWAY & CARVED PORTAL DOORWAY
  // =========================================================================
  // Left (North, -Z) and Right (South, +Z) solid gatehouse wings:
  // Total Z span: [-5.75 .. +5.75] (11.5m wide), X span: [-1.85 .. +1.85] (3.7m deep)
  // Central open walkable doorway: Z in [-1.95 .. +1.95] (3.9m wide), Y in [0 .. 3.35m]
  for (const sz of [-1, 1] as const) {
    const wingWall = new THREE.Mesh(
      new THREE.BoxGeometry(3.65, 5.25, 3.80),
      mats.gateStuccoMat,
    );
    wingWall.position.set(0, 2.625, sz * 3.85);
    wingWall.castShadow = true;
    wingWall.receiveShadow = true;
    westGate.add(wingWall);

    // Granite/basalt stone foundation plinth band wrapping bottom of wing wall
    const plinthBand = new THREE.Mesh(
      new THREE.BoxGeometry(3.76, 0.28, 3.90),
      mats.gateCapitalStoneMat,
    );
    plinthBand.position.set(0, 0.14, sz * 3.85);
    westGate.add(plinthBand);

    // Inner passageway timber dado & recessed decorative frame (visible when walking through portal!)
    const innerDado = new THREE.Mesh(
      new THREE.BoxGeometry(3.55, 0.14, 0.08),
      mats.gateDarkWoodMat,
    );
    innerDado.position.set(0, 1.35, sz * 1.94);
    westGate.add(innerDado);
  }

  // Central Portal Overhead Lintel Block (Y = 3.40 .. 5.25, Z in [-2.2 .. +2.2])
  const portalOverwall = new THREE.Mesh(
    new THREE.BoxGeometry(3.65, 1.85, 4.40),
    mats.gateStuccoMat,
  );
  portalOverwall.position.set(0, 4.325, 0);
  portalOverwall.castShadow = true;
  westGate.add(portalOverwall);

  // Coffered Dark-Timber Passageway Ceiling & Carved Threshold Stone Slab
  const passageCeiling = new THREE.Mesh(
    new THREE.BoxGeometry(3.65, 0.14, 4.05),
    mats.gateDarkWoodMat,
  );
  passageCeiling.position.set(0, 3.38, 0);
  westGate.add(passageCeiling);

  for (let bx = -1.5; bx <= 1.5; bx += 0.75) {
    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.14, 3.95),
      mats.gateDarkWoodMat,
    );
    beam.position.set(bx, 3.28, 0);
    westGate.add(beam);
  }

  // Carved Dark-Timber Portal Doorway Jambs & Inner Twin Colonnettes (West & East faces!)
  for (const fx of [-1.84, 1.84]) {
    // Outer dark timber doorframe posts
    for (const sz of [-1, 1]) {
      const outerJamb = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 3.36, 0.24),
        mats.gateDarkWoodMat,
      );
      outerJamb.position.set(fx, 1.68, sz * 2.02);

      // Stepped carved stone jamb plinth
      const jambPlinth = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.30, 0.32),
        mats.gateCapitalStoneMat,
      );
      jambPlinth.position.set(fx, 0.15, sz * 2.02);

      // Inner slender carved wooden colonnette post supporting portal lintel
      const innerPost = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.10, 3.12, 10),
        mats.gateDarkWoodMat,
      );
      innerPost.position.set(fx + (fx < 0 ? -0.10 : 0.10), 1.64, sz * 1.78);

      const postCap = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.16, 0.24),
        mats.gateDarkWoodMat,
      );
      postCap.position.set(fx + (fx < 0 ? -0.10 : 0.10), 3.16, sz * 1.78);

      westGate.add(outerJamb, jambPlinth, innerPost, postCap);
    }

    // Horizontal dark-wood portal lintel beam
    const doorLintel = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.26, 4.28),
      mats.gateDarkWoodMat,
    );
    doorLintel.position.set(fx, 3.32, 0);
    westGate.add(doorLintel);
  }

  // =========================================================================
  // 2. FOUR GRAND BASALT COLUMNS WITH CORINTHIAN/NEWARI LOTUS CAPITALS (WEST)
  //    + FOUR MATCHING COLUMNS ON COURTYARD SIDE (EAST)
  // =========================================================================
  const westColZPositions = [-5.42, -2.42, 2.42, 5.42];
  for (const cz of westColZPositions) {
    const col = buildGateBasaltColumn(5.05, 0.24, mats);
    col.position.set(-1.95, 0, cz);
    westGate.add(col);
  }

  // East Courtyard-facing flanking basalt columns
  for (const cz of [-5.42, -2.42, 2.42, 5.42]) {
    const eastCol = buildGateBasaltColumn(5.05, 0.22, mats);
    eastCol.position.set(1.92, 0, cz);
    westGate.add(eastCol);
  }

  // =========================================================================
  // 3. MONUMENTAL REPOUSSÉ GILDED & BRONZE TORANA OVER CENTRAL PORTAL
  // =========================================================================
  const toranaWest = buildOrnateCarvedTorana(mats);
  toranaWest.rotation.y = -Math.PI * 0.5;
  toranaWest.position.set(-1.94, 3.44, 0);
  westGate.add(toranaWest);

  // East Courtyard-facing simplified gilded Torana arch
  const toranaEast = buildOrnateCarvedTorana(mats);
  toranaEast.rotation.y = Math.PI * 0.5;
  toranaEast.scale.set(0.92, 0.88, 0.85);
  toranaEast.position.set(1.92, 3.44, 0);
  westGate.add(toranaEast);

  // =========================================================================
  // 4. LEFT & RIGHT SIDE BAYS: TREFOIL NICHES, CARVED SHELVES, GANESHA & DEVI,
  //    SURYA & CHANDRA PANELS, AND FLANKING SIMHA GUARDIAN LIONS
  // =========================================================================
  for (const sz of [-1, 1] as const) {
    const bayCenterZ = sz * 3.92;

    // Lower cusped trefoil blind-arch niche (offset slightly toward outer column, matching photo!)
    const niche = buildTrefoilBlindNiche(mats);
    niche.position.set(-1.86, 0.24, sz * 4.22);
    westGate.add(niche);

    // Carved dark-wood projecting shelf with 5 brackets & lotus petal molding
    const shelf = buildCarvedDeityShelf(mats);
    shelf.position.set(-1.84, 2.26, bayCenterZ);
    westGate.add(shelf);

    // Polychrome 3D Sculpted Bas-Relief Shrine: Ganesha on North (-Z), Devi/Bhairav on South (+Z)
    const deityShrine = buildDeityBasReliefShrine(sz < 0 ? 'ganesha' : 'devi', mats);
    deityShrine.rotation.y = -Math.PI * 0.5;
    deityShrine.position.set(-1.86, 2.38, bayCenterZ);
    westGate.add(deityShrine);

    // Upper Framed Chandra (Moon on North) & Surya (Sun on South) Polychrome Panels
    const celestialOuterFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.78, 1.14),
      mats.gateStuccoMat,
    );
    celestialOuterFrame.position.set(-1.85, 4.46, bayCenterZ);
    const celestialFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.68, 1.02),
      mats.gateDarkWoodMat,
    );
    celestialFrame.position.set(-1.87, 4.46, bayCenterZ);
    const celestialFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.92, 0.58),
      sz < 0 ? mats.gateChandraMat : mats.gateSuryaMat,
    );
    celestialFace.rotation.y = -Math.PI * 0.5;
    celestialFace.position.set(-1.95, 4.46, bayCenterZ);
    westGate.add(celestialOuterFrame, celestialFrame, celestialFace);

    // Guardian Simha Stone Lion sitting on 3-tier pedestal tucked against inner bay flank
    const simha = buildDetailedGateSimhaLion(mats);
    simha.rotation.y = -Math.PI * 0.5;
    simha.position.set(-2.42, 0, sz * 3.16);
    westGate.add(simha);

    // East Courtyard-facing decorative blind trefoil niche on rear side bays
    const eastNiche = buildTrefoilBlindNiche(mats);
    eastNiche.rotation.y = Math.PI;
    eastNiche.position.set(1.86, 0.24, bayCenterZ);
    westGate.add(eastNiche);
  }

  // =========================================================================
  // 5. HEAVY STEPPED ENTABLATURE CORNICE, DENTILS & DEVANAGARI SIGNBOARD
  //    ("卐 श्री पशुपतिनाथ मन्दिर 卐")
  // =========================================================================
  // Stepped dark carved timber entablature across full facade (Y = 5.05 .. 6.20)
  for (const fx of [-1.92, 1.92]) {
    const dir = fx < 0 ? -1 : 1;
    // Lower dark architrave beam
    const architrave = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.24, 11.75),
      mats.gateDarkWoodMat,
    );
    architrave.position.set(fx, 5.14, 0);

    // Middle stepped projecting cornice
    const midCornice = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.16, 11.95),
      mats.gateDarkWoodMat,
    );
    midCornice.position.set(fx + dir * 0.08, 5.34, 0);

    // Row of 38 carved wooden dentil corbel pegs under midCornice
    for (let i = -18; i <= 18; i++) {
      const dentil = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.14, 0.10),
        mats.gateDarkWoodMat,
      );
      dentil.position.set(fx + dir * 0.22, 5.22, i * 0.31);
      westGate.add(dentil);
    }

    // Upper stepped dark-wood frieze cap over side wings
    for (const sz of [-1, 1]) {
      const wingFrieze = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.62, 3.22),
        mats.gateDarkWoodMat,
      );
      wingFrieze.position.set(fx + dir * 0.04, 5.74, sz * 4.18);

      const wingCap = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.16, 3.36),
        mats.gateDarkWoodMat,
      );
      wingCap.position.set(fx + dir * 0.08, 6.12, sz * 4.18);
      westGate.add(wingFrieze, wingCap);
    }

    westGate.add(architrave, midCornice);
  }

  // Central Projecting Cream & Dark-Wood Fascia Box Housing the Devanagari Signboard
  const fasciaBox = new THREE.Mesh(
    new THREE.BoxGeometry(4.25, 0.96, 5.10),
    mats.gateStuccoMat,
  );
  fasciaBox.position.set(0, 5.72, 0);
  fasciaBox.castShadow = true;
  westGate.add(fasciaBox);

  // Dark carved wood fascia border around signboard (West & East)
  for (const fx of [-2.14, 2.14]) {
    const dir = fx < 0 ? -1 : 1;
    const signFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.72, 4.46),
      mats.gateDarkWoodMat,
    );
    signFrame.position.set(fx, 5.70, 0);

    const signFace = new THREE.Mesh(
      new THREE.PlaneGeometry(4.18, 0.56),
      mats.gateSignboardDevanagariMat,
    );
    signFace.rotation.y = fx < 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
    signFace.position.set(fx + dir * 0.09, 5.70, 0);

    const topCap = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.14, 5.25),
      mats.gateDarkWoodMat,
    );
    topCap.position.set(fx + dir * 0.06, 6.14, 0);

    westGate.add(signFrame, signFace, topCap);
  }

  // Two angled metal floodlight hoods illuminating "श्री पशुपतिनाथ मन्दिर" (matching photo!)
  for (const sz of [-1.45, 1.45]) {
    const arm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.28, 6),
      mats.wroughtIronMat,
    );
    arm.rotation.z = 0.85;
    arm.position.set(-2.30, 6.10, sz);
    const lampHood = new THREE.Mesh(
      new THREE.ConeGeometry(0.08, 0.14, 8),
      mats.wroughtIronMat,
    );
    lampHood.position.set(-2.40, 6.02, sz);
    lampHood.rotation.z = -0.65;
    westGate.add(arm, lampHood);
  }

  // =========================================================================
  // 6. SECOND STORY: CENTRAL SHIVA KAILASH SHRINE, POORNA KALASH FLORAL PANELS,
  //    OPEN ARCHED VERANDA WINGS, AND SKY-BLUE OM PEDIMENT GABLE
  // =========================================================================
  // Central Upper Shrine Solid Core (X in [-1.82..+1.82], Z in [-2.42..+2.42], Y = 6.20 .. 9.40)
  const upperCentralCore = new THREE.Mesh(
    new THREE.BoxGeometry(3.64, 3.20, 4.84),
    mats.gateStuccoMat,
  );
  upperCentralCore.position.set(0, 7.80, 0);
  upperCentralCore.castShadow = true;
  westGate.add(upperCentralCore);

  // Flanking Tall Cream Pilasters with Dark Carved Capitals framing the Central Shrine (West & East)
  for (const fx of [-1.88, 1.88]) {
    for (const sz of [-1, 1]) {
      const pilaster = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 3.18, 0.34),
        mats.gateStuccoMat,
      );
      pilaster.position.set(fx, 7.80, sz * 2.30);
      const pilCap = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.20, 0.44),
        mats.gateDarkWoodMat,
      );
      pilCap.position.set(fx, 9.32, sz * 2.30);
      const pilBase = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.16, 0.42),
        mats.gateDarkWoodMat,
      );
      pilBase.position.set(fx, 6.28, sz * 2.30);
      westGate.add(pilaster, pilCap, pilBase);
    }
  }

  // West & East Central Polychrome Shrine Tableau + Flanking Poorna Kalash Floral Panels
  for (const fx of [-1.84, 1.84]) {
    const dir = fx < 0 ? -1 : 1;
    const rotY = fx < 0 ? -Math.PI * 0.5 : Math.PI * 0.5;

    // Bottom horizontal green-vine & lotus frieze (Y = 6.22 .. 6.84)
    const bottomFrieze = new THREE.Mesh(
      new THREE.PlaneGeometry(4.12, 0.58),
      mats.gateVineFriezeMat,
    );
    bottomFrieze.rotation.y = rotY;
    bottomFrieze.position.set(fx + dir * 0.02, 6.54, 0);
    westGate.add(bottomFrieze);

    // Central Square Framed Mt. Kailash & Ganga Backdrop (Z in [-1.25 .. +1.25], Y = 6.84 .. 9.28)
    const shivaFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 2.48, 2.58),
      mats.gateDarkWoodMat,
    );
    shivaFrame.position.set(fx + dir * 0.04, 8.06, 0);
    const shivaBg = new THREE.Mesh(
      new THREE.PlaneGeometry(2.40, 2.30),
      mats.gateShivaTableauMat,
    );
    shivaBg.rotation.y = rotY;
    shivaBg.position.set(fx + dir * 0.11, 8.06, 0);
    westGate.add(shivaFrame, shivaBg);

    // Raised 3D Gilded Trishul & Damaru Relief aligned cleanly on the detailed Kailash & Shiva tableau
    const shiva3d = buildSculptedUpperShivaFigure(mats);
    shiva3d.rotation.y = rotY;
    shiva3d.position.set(fx + dir * 0.115, 6.96, 0);
    westGate.add(shiva3d);

    // Flanking Vertical Poorna Kalash & Floral Vine Panels (Z = ±1.74)
    for (const sz of [-1, 1]) {
      const kalashPanel = new THREE.Mesh(
        new THREE.PlaneGeometry(0.84, 2.38),
        mats.gateKalashFloralMat,
      );
      kalashPanel.rotation.y = rotY;
      kalashPanel.position.set(fx + dir * 0.03, 8.06, sz * 1.74);
      westGate.add(kalashPanel);
    }
  }

  // Open Arched Gallery Verandas on North (-Z) and South (+Z) Wings!
  westGate.add(buildOpenVerandaWing(-1, mats));
  westGate.add(buildOpenVerandaWing(1, mats));

  // Central Triangular Sky-Blue Pediment Gable with Stylized Clouds & 3D Golden ॐ (Om)
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-2.42, 0);
  gableShape.lineTo(0, 1.38);
  gableShape.lineTo(2.42, 0);
  gableShape.closePath();

  const gableSolid = new THREE.Mesh(
    new THREE.ExtrudeGeometry(gableShape, { depth: 3.85, bevelEnabled: false }),
    mats.gateStuccoMat,
  );
  gableSolid.rotation.y = Math.PI * 0.5;
  gableSolid.position.set(-1.92, 9.38, 0);
  westGate.add(gableSolid);

  for (const fx of [-1.94, 1.94]) {
    const dir = fx < 0 ? -1 : 1;
    const rotY = fx < 0 ? -Math.PI * 0.5 : Math.PI * 0.5;

    // Sky-blue cloud triangular tympanum
    const triSky = new THREE.Mesh(
      new THREE.ShapeGeometry(gableShape),
      mats.gateOmGableMat,
    );
    // Remap planar UVs cleanly into [0..1] across the triangle
    const posAttr = triSky.geometry.attributes.position as THREE.BufferAttribute;
    const uvAttr = triSky.geometry.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i++) {
      uvAttr.setXY(i, (posAttr.getX(i) + 2.42) / 4.84, posAttr.getY(i) / 1.38);
    }
    uvAttr.needsUpdate = true;
    triSky.rotation.y = rotY;
    triSky.position.set(fx + dir * 0.02, 9.38, 0);
    westGate.add(triSky);

    // 3D Sculpted Golden ॐ (Om) Emblem centered in the gable!
    const om3d = build3DGoldenOmEmblem(mats.gildedTrimMat);
    om3d.rotation.y = rotY;
    om3d.scale.setScalar(0.92);
    om3d.position.set(fx + dir * 0.075, 9.94, 0);
    westGate.add(om3d);

    // Raking dark-wood pediment cornice borders tucked cleanly under main roof eaves
    for (const sz of [-1, 1]) {
      const rake = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.10, 2.66),
        mats.gateDarkWoodMat,
      );
      rake.position.set(fx + dir * 0.03, 10.00, sz * 1.24);
      rake.rotation.x = sz * 0.485;
      westGate.add(rake);
    }
  }

  // =========================================================================
  // 7. MAIN SWEEPING PAGODA ROOF + CLERESTORY LATTICE CUPOLA + TRIPLE GAJUR
  // =========================================================================
  westGate.add(buildSweepingGateMainRoof(mats));
  westGate.add(buildUpperCupolaAndTripleGajur(mats));

  // Warm Gate Lantern & Signboard Accent PointLights (subtle, <= 3 lights)
  for (const lz of [-2.1, 2.1]) {
    const gLight = new THREE.PointLight(0xffb858, 2.2, 15, 1.6);
    gLight.position.set(-2.65, 4.4, lz);
    gLight.userData.warmFlicker = true;
    gLight.userData.flickerAmp = 0.07;
    gLight.userData.intensityScale = 1.45;
    westGate.add(gLight);
    beaconLights.push(gLight);
  }

  return { group: westGate, beaconLights };
}
