import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { weldLatheSeamNormals } from './janakiMandirCraft';
import { mergeStaticMeshesByMaterial } from './meshOptimization';
import { PASHUPATI_COMPLEX } from './pashupatinathData';
import { PashupatinathPbrMaterials } from './pashupatinathTextures';
import {
  buildCarvedAnkhiJhyaWindow,
  buildCarvedTundalStrut,
  buildCornerGarudaFinial,
  buildDetailedTempleStairway,
  buildGwakhapDiyoNiche,
  buildHarmikaAndTripleGajur,
  buildOpenworkGarbhagrihaRailing,
  buildOrnateCarvedTorana,
  buildSculptedDvarapala,
  createConcavePagodaRoofGeometry,
  createConcavePagodaSoffitAndFasciaGeometry,
  createSlopedPagodaRaftersGeometry,
  createTempleStairSharedCache,
  buildGuardianPlinthElephant,
  sampleConcavePagodaRoofY,
} from './pashupatinathTempleCraft';
import {
  buildCofferedSanctumCeiling,
  buildDetailedChaturmukhaShivaLingamAssembly,
  buildInteriorPortalSconce,
  buildSanctuaryCornerGhantaBell,
  buildSanctumFloorMandalaAndOfferings,
  buildSanctumOctagonalPillar,
} from './pashupatinathGarbhagrihaCraft';

export interface PashupatinathTempleBuild {
  group: THREE.Group;
  beaconLights: THREE.PointLight[];
  animatedNodes: THREE.Object3D[];
  cameraOccluders: THREE.Object3D[];
  templeBells: THREE.Group[];
  lingamHitTarget: THREE.Mesh;
  triggerLingamOffering: () => void;
}

/**
 * Adds a non-overlapping rectangular ring tier around [innerHalf .. outerHalf]
 * leaving open |u| < stairHalf notches on all 4 cardinal stairways.
 */
function addSegmentedPlinthRing(
  parent: THREE.Group,
  innerHalf: number,
  outerHalf: number,
  yBot: number,
  height: number,
  stairHalf: number,
  bodyMat: THREE.Material,
  corniceMat: THREE.Material,
): void {
  const ringDepth = outerHalf - innerHalf;
  const nsSpan = innerHalf - stairHalf;
  const nsCenterU = stairHalf + nsSpan * 0.5;
  const nsCenterZ = innerHalf + ringDepth * 0.5;

  const ewSpan = outerHalf - stairHalf;
  const ewCenterU = stairHalf + ewSpan * 0.5;
  const ewCenterX = innerHalf + ringDepth * 0.5;

  const addSeg = (
    cx: number,
    cz: number,
    sx: number,
    sz: number,
    trimRimX: number,
  ) => {
    const rawBodyH = Math.max(0.1, height - 0.10);
    const bodyEmbed = 0.18;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(sx, rawBodyH + bodyEmbed, sz), bodyMat);
    slab.position.set(cx, yBot + rawBodyH * 0.5 - bodyEmbed * 0.5, cz);
    slab.castShadow = true;
    slab.receiveShadow = true;

    const rim = new THREE.Mesh(
      new THREE.BoxGeometry(Math.max(0.2, sx + trimRimX), 0.10, sz + 0.04),
      corniceMat,
    );
    rim.position.set(cx, yBot + height - 0.05, cz);
    rim.receiveShadow = true;
    parent.add(slab, rim);
  };

  for (const s of [-1, 1]) {
    // North/South strips between corners (rim trimmed -0.046 so E/W corner rim owns [-0.02..+0.02] cleanly)
    addSeg(-nsCenterU, s * nsCenterZ, nsSpan, ringDepth, -0.046);
    addSeg(nsCenterU, s * nsCenterZ, nsSpan, ringDepth, -0.046);
    // East/West strips covering corners cleanly without overlap
    addSeg(s * ewCenterX, -ewCenterU, ringDepth, ewSpan, 0.04);
    addSeg(s * ewCenterX, ewCenterU, ringDepth, ewSpan, 0.04);
  }
}

/**
 * Creates a smooth single-quad walkable ramp collider matching a stairway slope
 * (100% upward-facing floor triangles, zero vertical riser walls).
 */
function createStairRampColliderGeo(
  halfWidth: number,
  yBot: number,
  zBot: number,
  yTop: number,
  zTop: number,
): THREE.BufferGeometry {
  const positions = new Float32Array([
    -halfWidth, yTop, zTop,
    -halfWidth, yBot, zBot,
    halfWidth, yBot, zBot,
    halfWidth, yTop, zTop,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds curved concave-draping Pataka metal banner ribbon hugging a pagoda roof profile.
 */
function createCurvedPatakaGeometry(width: number): THREE.BufferGeometry {
  const segs = 22;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs; // 0 = Harmika summit edge, 1 = lower eave tip
    let x: number;
    let y: number;
    if (t < 0.42) {
      const u = t / 0.42;
      x = -THREE.MathUtils.lerp(2.15, 7.22, u);
      y = 16.62 + 4.00 * (1 - Math.pow(u, 0.72)) + 0.14;
    } else {
      const u = (t - 0.42) / 0.58;
      x = -THREE.MathUtils.lerp(5.25, 11.24, u);
      y = 9.25 + 4.60 * (1 - Math.pow(u, 0.72)) + 0.14;
    }
    const zHalf = width * 0.5 * (1 + t * 0.18);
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
 * Builds the 24m x 24m x 26m Monumental Main Pashupatinath Pagoda Temple
 * with segmented 3-tier Peti plinth, 4 smoothly climbable cardinal stairways,
 * sculpted corner guardian elephants, 4 open Repoussé silver portals with Newari Toranas & Dvarapalas,
 * Ankhi Jhya lattice windows, Gwakhap oil-lamp niches, 48 carved 45-deg Tudal deity struts,
 * 88 instanced bronze Kinkini wind bells, curved Pataka banners, crowning Triple Gajur + Trishul,
 * walkable Pradakshina gallery, 16 octagonal Sal-wood pillars, and Chaturmukha Shiva Lingam.
 */
export function buildPashupatinathMainPagoda(
  mats: PashupatinathPbrMaterials,
  opts?: { skipMerge?: boolean },
): PashupatinathTempleBuild {
  const c = PASHUPATI_COMPLEX;
  const group = new THREE.Group();
  group.name = 'PashupatinathMainPagoda';

  const beaconLights: THREE.PointLight[] = [];
  const animatedNodes: THREE.Object3D[] = [];
  const cameraOccluders: THREE.Object3D[] = [];
  const templeBells: THREE.Group[] = [];

  const diyoFlameMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a0,
    emissive: 0xf59e0b,
    emissiveIntensity: 3.1,
    roughness: 0.2,
  });

  // =========================================================================
  // 1. SEGMENTED THREE-TIER STEPPED GRANITE PLINTH (PETI) — OPEN STAIRWELLS
  // =========================================================================
  // Central square upper deck base (top sits 5cm below sanctumDeck to avoid Z-fighting)
  const coreH = c.plinthDeckY - c.courtyardY - 0.05;
  const coreEmbed = 0.18;
  const coreSlab = new THREE.Mesh(
    new THREE.BoxGeometry(c.plinthDeckHalf * 2, coreH + coreEmbed, c.plinthDeckHalf * 2),
    mats.granitePlinthMat,
  );
  coreSlab.position.y = c.courtyardY + coreH * 0.5 - coreEmbed * 0.5;
  coreSlab.receiveShadow = true;
  coreSlab.castShadow = true;
  group.add(coreSlab);

  // Polished stone sanctum & Pradakshina floor inlay (flush at plinthDeckY = 2.08m!)
  const sanctumDeck = new THREE.Mesh(
    new THREE.BoxGeometry(c.plinthDeckHalf * 2, 0.05, c.plinthDeckHalf * 2),
    mats.sanctumFloorMat,
  );
  sanctumDeck.position.y = c.plinthDeckY - 0.025;
  sanctumDeck.receiveShadow = true;
  group.add(sanctumDeck);

  // Tier 2 (10.2m .. 11.1m, height 1.20m) & Tier 1 (11.1m .. 12.0m, height 0.60m),
  // cleanly segmented around |u| >= 2.38 with unified honed Kathmandu basalt coping!
  addSegmentedPlinthRing(group, 10.2, 11.1, c.courtyardY, 1.20, 2.38, mats.granitePlinthMat, mats.gateCapitalStoneMat);
  addSegmentedPlinthRing(group, 11.1, 12.0, c.courtyardY, 0.60, 2.38, mats.granitePlinthMat, mats.gateCapitalStoneMat);

  // Seamless honed slate interior mandala floor, inlaid brass lotus rings & grounded offerings
  group.add(buildSanctumFloorMandalaAndOfferings(c.plinthDeckY, mats));

  // Four Wide Cardinal Ceremonial Granite Stairways + Smooth BVH Ramp Colliders
  const stairCache = createTempleStairSharedCache();
  const rampGeo = createStairRampColliderGeo(2.36, c.courtyardY - 0.02, 13.15, c.plinthDeckY, c.plinthDeckHalf);
  const rampMat = new THREE.MeshBasicMaterial({ visible: false });

  for (let side = 0; side < 4; side++) {
    const stairGroup = buildDetailedTempleStairway(
      side,
      c.courtyardY,
      c.plinthDeckY,
      c.plinthDeckHalf,
      mats,
      diyoFlameMat,
      stairCache,
    );

    // Invisible continuous ramp collider (100% walkable floorTris in StaticPhysicsWorld!)
    const rampCollider = new THREE.Mesh(rampGeo, rampMat);
    rampCollider.name = `PashupatiStairRamp_${side}`;
    rampCollider.visible = false;
    rampCollider.userData.forceCollidable = true;
    rampCollider.userData.noMerge = true;
    stairGroup.add(rampCollider);

    group.add(stairGroup);
  }

  // 4 Sculpted Multi-Part Stone Guardian Elephants at Peti Corners (±10.65, ±10.65)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const elephant = buildGuardianPlinthElephant(mats);
      elephant.position.set(sx * 10.65, c.courtyardY + 1.20, sz * 10.65);
      elephant.rotation.y = Math.atan2(sx, sz);
      group.add(elephant);
    }
  }

  // =========================================================================
  // 2. LOWER SANCTUM WALLS (15.6m x 15.6m) + 4 OPEN SILVER PORTALS + TORANAS
  // =========================================================================
  const wallBaseY = c.plinthDeckY;
  const wallH = 7.25;
  const doorW = c.sanctumDoorHalf * 2; // 3.5m clear open portal
  const doorH = 4.20;
  const wallSideHalf = c.sanctumOuterHalf; // 7.8m
  const wallMidR = c.sanctumOuterHalf - c.sanctumWallThick * 0.5; // 7.34m

  const wallOccludersGroup = new THREE.Group();
  wallOccludersGroup.name = 'PashupatiSanctumWalls';
  group.add(wallOccludersGroup);

  for (let side = 0; side < 4; side++) {
    const face = new THREE.Group();
    face.rotation.y = (side * Math.PI) / 2;

    // Stone base molding & Dachi-Appa brick piers strictly between silver jambs (2.21) and corner pilasters (6.85)
    const jambOuterX = c.sanctumDoorHalf + 0.46; // 2.21m
    const cornerInnerX = wallMidR - 0.49; // 6.85m (meets cornerPost inner face cleanly)
    const pierSpan = cornerInnerX - jambOuterX - 0.008; // 4.632m (strictly clear of cornerPost & jambs)
    const pierCenterU = jambOuterX + 0.004 + pierSpan * 0.5; // 4.53m
    const wallTopCut = wallH - 0.30; // 6.95m (stops 2cm below cornerCap bottom so top faces never overlap)

    for (const sx of [-1, 1]) {
      const brickBaseBand = new THREE.Mesh(
        new THREE.BoxGeometry(pierSpan, 0.34, c.sanctumWallThick + 0.06),
        mats.granitePlinthMat,
      );
      brickBaseBand.position.set(sx * pierCenterU, wallBaseY + 0.17, wallMidR);
      face.add(brickBaseBand);

      const pier = new THREE.Mesh(
        new THREE.BoxGeometry(pierSpan, wallTopCut - 0.34, c.sanctumWallThick),
        mats.dachiAppaBrickMat,
      );
      pier.position.set(sx * pierCenterU, wallBaseY + 0.34 + (wallTopCut - 0.34) * 0.5, wallMidR);
      pier.castShadow = true;
      pier.receiveShadow = true;
      face.add(pier);

      // Ornate Newari Ankhi Jhya / Tikijhya Lattice Window
      const ankhiWin = buildCarvedAnkhiJhyaWindow(mats);
      ankhiWin.position.set(sx * 5.75, wallBaseY + 2.88, wallSideHalf + 0.02);
      face.add(ankhiWin);

      // Recessed Gwakhap Wall Niche with Turned Brass Diyo Lamp (clear of window & Dvarapala)
      const diyoNiche = buildGwakhapDiyoNiche(mats, diyoFlameMat);
      diyoNiche.position.set(sx * 4.22, wallBaseY + 1.55, wallSideHalf + 0.02);
      face.add(diyoNiche);
    }

    // One carved Sal-wood square corner pilaster per corner (stops cleanly beneath cornerCap)
    const cornerPost = new THREE.Mesh(
      new THREE.BoxGeometry(0.98, wallTopCut, 0.98),
      mats.carvedSalWoodMat,
    );
    cornerPost.position.set(wallMidR, wallBaseY + wallTopCut * 0.5, wallMidR);
    const cornerCap = new THREE.Mesh(
      new THREE.BoxGeometry(1.14, 0.28, 1.14),
      mats.carvedSalWoodMat,
    );
    cornerCap.position.set(wallMidR, wallBaseY + wallH - 0.14, wallMidR);
    face.add(cornerPost, cornerCap);

    // Upper Dachi Appa masonry header spanning full portal + jambs ([-2.206..+2.206]) cleanly above silver lintel
    const lintelTopY = 4.18;
    const headerBottomY = lintelTopY + 0.004;
    const headerH = wallTopCut - headerBottomY;
    const header = new THREE.Mesh(
      new THREE.BoxGeometry(jambOuterX * 2 - 0.008, headerH, c.sanctumWallThick),
      mats.dachiAppaSootMat,
    );
    header.position.set(0, wallBaseY + headerBottomY + headerH * 0.5, wallMidR);
    header.castShadow = true;
    face.add(header);

    // Horizontal carved Sal-wood cornices:
    // Lower band (wallBaseY + 4.32) is cleanly interrupted around each Ankhi Jhya golden torana ([±4.92 .. ±6.58])
    const corniceLen = side % 2 === 0 ? wallSideHalf * 2 + 0.54 : wallSideHalf * 2 - 0.15;
    const halfCornice = corniceLen * 0.5;
    const lowerCorniceCenter = new THREE.Mesh(
      new THREE.BoxGeometry(9.84, 0.26, 0.34),
      mats.carvedSalWoodMat,
    );
    lowerCorniceCenter.position.set(0, wallBaseY + 4.32, wallSideHalf + 0.10);
    face.add(lowerCorniceCenter);

    const outerCorniceSpan = halfCornice - 6.58;
    if (outerCorniceSpan > 0.05) {
      for (const sx of [-1, 1]) {
        const lowerCorniceOuter = new THREE.Mesh(
          new THREE.BoxGeometry(outerCorniceSpan, 0.26, 0.34),
          mats.carvedSalWoodMat,
        );
        lowerCorniceOuter.position.set(sx * (6.58 + outerCorniceSpan * 0.5), wallBaseY + 4.32, wallSideHalf + 0.10);
        face.add(lowerCorniceOuter);
      }
    }

    const upperCornice = new THREE.Mesh(
      new THREE.BoxGeometry(corniceLen, 0.26, 0.34),
      mats.carvedSalWoodMat,
    );
    upperCornice.position.set(0, wallBaseY + 6.95, wallSideHalf + 0.10);
    face.add(upperCornice);
    // Carved wooden lotus dentils along upper cornice (clear of corner pilasters)
    for (let d = -11; d <= 11; d++) {
      const dentil = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.22), mats.carvedSalWoodMat);
      dentil.position.set(d * 0.62, wallBaseY + 6.76, wallSideHalf + 0.06);
      face.add(dentil);
    }

    // Repoussé Silver Portal Frame (non-overlapping jambs + stepped lintel below cornice)
    const jambH = 3.82;
    const lintelH = 0.36; // spans [3.82 .. 4.18], 1cm clear reveal below cornice bottom at 4.19
    const silverPortalTop = new THREE.Mesh(
      new THREE.BoxGeometry(doorW + 0.92, lintelH, c.sanctumWallThick + 0.24),
      mats.castSilverSculptureMat,
    );
    silverPortalTop.position.set(0, wallBaseY + jambH + lintelH * 0.5, wallMidR);
    face.add(silverPortalTop);

    const silverLintelMolding = new THREE.Mesh(
      new THREE.BoxGeometry(doorW + 1.04, 0.075, 0.06),
      mats.castGoldSculptureMat,
    );
    silverLintelMolding.position.set(0, wallBaseY + jambH + lintelH * 0.5, wallSideHalf + 0.14);
    face.add(silverLintelMolding);

    for (const sx of [-1, 1] as const) {
      const jamb = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, jambH, c.sanctumWallThick + 0.20),
        mats.castSilverSculptureMat,
      );
      jamb.position.set(sx * (c.sanctumDoorHalf + 0.23), wallBaseY + jambH * 0.5, wallMidR);
      face.add(jamb);

      // Carved silver jamb base plinth & lotus capital block (clear of brick pier & jamb edges)
      const jambPlinth = new THREE.Mesh(
        new THREE.BoxGeometry(0.44, 0.26, 0.08),
        mats.castSilverSculptureMat,
      );
      jambPlinth.position.set(sx * (c.sanctumDoorHalf + 0.23), wallBaseY + 0.13, wallSideHalf + 0.14);
      const jambCapital = new THREE.Mesh(
        new THREE.BoxGeometry(0.44, 0.22, 0.08),
        mats.castSilverSculptureMat,
      );
      jambCapital.position.set(sx * (c.sanctumDoorHalf + 0.23), wallBaseY + jambH - 0.11, wallSideHalf + 0.14);
      face.add(jambPlinth, jambCapital);

      // Inner gilded pilaster molding strip (outside walkable |u| <= 1.75)
      const jambBead = new THREE.Mesh(
        new THREE.CylinderGeometry(0.048, 0.056, jambH - 0.48, 10),
        mats.castGoldSculptureMat,
      );
      jambBead.position.set(sx * (c.sanctumDoorHalf + 0.05), wallBaseY + jambH * 0.5, wallSideHalf + 0.12);
      face.add(jambBead);

      // 3D Sculpted Open Repoussé Silver Double-Leaf Door folded cleanly against flanking brick wall
      const leafW = 1.04;
      const leafH = 3.68;
      const leafD = 0.09;
      const leafCenterX = sx * (c.sanctumDoorHalf + 0.48 + leafW * 0.5); // ±2.75m -> spans [2.23..3.27]
      const leafGroup = new THREE.Group();
      leafGroup.position.set(leafCenterX, wallBaseY + 0.04 + leafH * 0.5, wallSideHalf + 0.14);
      leafGroup.rotation.y = sx * 0.025; // slight outward fold away from wall (never clips into brick!)

      // Solid cast-silver stile & rail perimeter frame (non-overlapping stiles + rails)
      const stileW = 0.11;
      const railH = 0.12;
      const innerPanelW = leafW - stileW * 2;
      const innerPanelH = leafH - railH * 2;

      for (const lx of [-1, 1]) {
        const stile = new THREE.Mesh(
          new THREE.BoxGeometry(stileW, leafH, leafD),
          mats.castSilverSculptureMat,
        );
        stile.position.x = lx * (leafW * 0.5 - stileW * 0.5);
        leafGroup.add(stile);
      }
      for (const ly of [-1, 1]) {
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(innerPanelW - 0.002, railH, leafD),
          mats.castSilverSculptureMat,
        );
        rail.position.y = ly * (leafH * 0.5 - railH * 0.5);
        leafGroup.add(rail);
      }

      // Recessed embossed repoussé silver plate (inset inside frame, clean Z-offset, zero Z-fighting!)
      const embossedPanel = new THREE.Mesh(
        new THREE.BoxGeometry(innerPanelW - 0.004, innerPanelH - 0.004, 0.055),
        mats.repousseSilverMat,
      );
      embossedPanel.position.z = 0.006;
      leafGroup.add(embossedPanel);

      // 3D raised silver vertical center mullion & horizontal cross-rails dividing door into 6 bays
      const centerMullion = new THREE.Mesh(
        new THREE.BoxGeometry(0.065, innerPanelH - 0.006, 0.032),
        mats.castSilverSculptureMat,
      );
      centerMullion.position.z = 0.052;
      leafGroup.add(centerMullion);

      for (const ry of [-innerPanelH / 6, innerPanelH / 6]) {
        for (const cx of [-innerPanelW * 0.25 - 0.016, innerPanelW * 0.25 + 0.016]) {
          const crossRail = new THREE.Mesh(
            new THREE.BoxGeometry(innerPanelW * 0.5 - 0.042, 0.065, 0.028),
            mats.castSilverSculptureMat,
          );
          crossRail.position.set(cx, ry, 0.050);
          leafGroup.add(crossRail);
        }
      }

      // Raised silver lotus bosses in the upper & lower bays
      for (const bx of [-innerPanelW * 0.25, innerPanelW * 0.25]) {
        for (const by of [-innerPanelH / 3, innerPanelH / 3]) {
          const bossRim = new THREE.Mesh(
            new THREE.TorusGeometry(0.085, 0.014, 8, 16),
            mats.castSilverSculptureMat,
          );
          bossRim.position.set(bx, by, 0.042);
          const bossDome = new THREE.Mesh(
            new THREE.SphereGeometry(0.048, 12, 8),
            mats.castSilverSculptureMat,
          );
          bossDome.scale.set(1, 1, 0.45);
          bossDome.position.set(bx, by, 0.044);
          leafGroup.add(bossRim, bossDome);
        }
      }

      // Twin cast-silver hinge barrels connecting inner stile to jamb
      for (const hy of [-1.25, 0, 1.25]) {
        const hinge = new THREE.Mesh(
          new THREE.CylinderGeometry(0.032, 0.032, 0.16, 10),
          mats.castGoldSculptureMat,
        );
        hinge.position.set(-sx * (leafW * 0.5 + 0.015), hy, 0.02);
        leafGroup.add(hinge);
      }

      // Brass circular lion-ring door knocker mounted cleanly on a raised silver rosette plate
      const knockerPlate = new THREE.Mesh(
        new THREE.CylinderGeometry(0.145, 0.165, 0.028, 16),
        mats.castSilverSculptureMat,
      );
      knockerPlate.rotation.x = Math.PI * 0.5;
      knockerPlate.position.set(0, -0.10, 0.048);
      const knockerBoss = new THREE.Mesh(
        new THREE.SphereGeometry(0.062, 10, 8),
        mats.castGoldSculptureMat,
      );
      knockerBoss.scale.set(1, 1, 0.65);
      knockerBoss.position.set(0, -0.10, 0.070);
      const knocker = new THREE.Mesh(
        new THREE.TorusGeometry(0.115, 0.024, 8, 16),
        mats.castGoldSculptureMat,
      );
      knocker.position.set(0, -0.19, 0.078);
      leafGroup.add(knockerPlate, knockerBoss, knocker);
      face.add(leafGroup);

      // Life-size Sculpted Repoussé Silver & Gold Dvarapala Guardian set cleanly clear of door leaves & niches
      const guard = buildSculptedDvarapala(sx, mats);
      guard.position.set(sx * 3.55, wallBaseY, wallSideHalf + 0.62);
      face.add(guard);
    }

    // Ornate Multi-Layered Newari Torana Tympanum seated cleanly above the lower cornice
    const torana = buildOrnateCarvedTorana(mats);
    torana.scale.set(1.04, 1.06, 1.04);
    torana.position.set(0, wallBaseY + 4.60, wallSideHalf + 0.22);
    face.add(torana);

    // Interior wall-mounted sculpted brass Padma-Diyo sconces with realistic shader flames
    for (const sx of [-1, 1]) {
      const sconce = buildInteriorPortalSconce(mats);
      sconce.position.set(sx * 2.48, wallBaseY + 1.92, wallMidR - 0.46);
      face.add(sconce);
    }

    wallOccludersGroup.add(face);
  }

  // =========================================================================
  // 3. DOUBLE-TIER GILDED COPPER ROOFS (22.4m & 14.4m), 48 TUDAL STRUTS & BELLS
  // =========================================================================
  const roofSection = new THREE.Group();
  roofSection.name = 'PashupatiPagodaRoofs';
  group.add(roofSection);

  // Lower Pagoda Roof (y: 9.25 .. 13.85m, 22.4m eaves span -> half=11.2m)
  const lowerRoofY = 9.25;
  const lowerOuterH = 11.2;
  const lowerInnerH = 5.2;
  const lowerRoofH = 4.6;
  const lowerCornerLift = 0.72;
  const lowerSoffitDrop = 0.085;

  const lowerRoof = new THREE.Mesh(
    createConcavePagodaRoofGeometry(lowerOuterH, lowerInnerH, lowerRoofH, lowerCornerLift, 28),
    mats.gildedCopperRoofMat,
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
      28,
    ),
    mats.carvedSalWoodMat,
  );
  lowerSoffit.position.y = lowerRoofY;
  roofSection.add(lowerRoof, lowerSoffit);

  // Raised gilded hip-ridge spine ribs along the 4 diagonal roof ridges + corner Garudas
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const hipPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 10; i++) {
        const v = i / 10;
        const h = THREE.MathUtils.lerp(lowerInnerH, lowerOuterH, v);
        const y = lowerRoofY + lowerRoofH * (1 - Math.pow(v, 0.72)) + Math.pow(v, 1.8) * lowerCornerLift + 0.04;
        hipPts.push(new THREE.Vector3(sx * h, y, sz * h));
      }
      const hipRib = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hipPts), 14, 0.095, 8, false),
        mats.castGoldSculptureMat,
      );
      roofSection.add(hipRib);

      const garuda = buildCornerGarudaFinial(1.18, mats);
      garuda.position.set(sx * 11.12, lowerRoofY + 0.71, sz * 11.12);
      garuda.rotation.y = Math.atan2(sx, sz);
      roofSection.add(garuda);
    }
  }

  // Sanctum Top Collar & Enclosed Lower Attic Masonry/Timber Drum (stops strictly at wall perimeter ±7.75m, zero horizontal beam protrusion!)
  for (const [ex, ez, sx, sz] of [
    [0, -6.50, 15.6, 2.60],
    [0, 6.50, 15.6, 2.60],
    [-6.50, 0, 2.60, 10.4],
    [6.50, 0, 2.60, 10.4],
  ] as Array<[number, number, number, number]>) {
    const eaveBeam = new THREE.Mesh(
      new THREE.BoxGeometry(sx, 0.24, sz),
      mats.carvedSalWoodMat,
    );
    eaveBeam.position.set(ex, lowerRoofY - 0.05, ez);
    roofSection.add(eaveBeam);
  }
  const lowerAtticBrick = new THREE.Mesh(new THREE.BoxGeometry(15.24, 2.04, 15.24), mats.dachiAppaBrickMat);
  lowerAtticBrick.position.y = 10.35;
  const lowerAtticFrieze = new THREE.Mesh(new THREE.BoxGeometry(15.48, 0.22, 15.48), mats.carvedSalWoodMat);
  lowerAtticFrieze.position.y = 11.20;
  const lowerLanternCollar = new THREE.Mesh(new THREE.BoxGeometry(10.60, 2.55, 10.60), mats.dachiAppaBrickMat);
  lowerLanternCollar.position.y = 12.56;
  roofSection.add(lowerAtticBrick, lowerAtticFrieze, lowerLanternCollar);

  // Upper Clerestory (10.2m x 10.2m, y: 13.7..20.55m enclosed cleanly into upper roof)
  const upperStory = new THREE.Mesh(
    new THREE.BoxGeometry(10.0, 3.05, 10.0),
    mats.dachiAppaBrickMat,
  );
  upperStory.position.y = 15.22;
  upperStory.castShadow = true;
  roofSection.add(upperStory);

  const upperAtticBrick = new THREE.Mesh(new THREE.BoxGeometry(9.92, 1.38, 9.92), mats.dachiAppaBrickMat);
  upperAtticBrick.position.y = 17.34;
  const upperAtticFrieze = new THREE.Mesh(new THREE.BoxGeometry(10.16, 0.22, 10.16), mats.carvedSalWoodMat);
  upperAtticFrieze.position.y = 17.84;
  const upperLanternDrum = new THREE.Mesh(new THREE.BoxGeometry(5.10, 2.58, 5.10), mats.dachiAppaBrickMat);
  upperLanternDrum.position.y = 19.28;
  roofSection.add(upperAtticBrick, upperAtticFrieze, upperLanternDrum);

  const upperLattice = new THREE.Mesh(
    new THREE.BoxGeometry(10.35, 1.82, 10.35),
    mats.salLatticeMat,
  );
  upperLattice.position.y = 15.10;
  roofSection.add(upperLattice);

  for (const cy of [14.12, 16.08, 16.68]) {
    const uCornice = new THREE.Mesh(new THREE.BoxGeometry(10.75, 0.22, 10.75), mats.carvedSalWoodMat);
    uCornice.position.y = cy;
    roofSection.add(uCornice);
  }
  for (let side = 0; side < 4; side++) {
    const uf = new THREE.Group();
    uf.rotation.y = (side * Math.PI) / 2;
    for (let p = -3; p <= 3; p++) {
      const mPil = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.86, 0.22), mats.carvedSalWoodMat);
      mPil.position.set(p * 1.25, 15.10, 5.20);
      uf.add(mPil);
    }
    const uCenterMedallion = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.055, 8, 16), mats.castGoldSculptureMat);
    uCenterMedallion.position.set(0, 15.10, 5.28);
    uf.add(uCenterMedallion);
    roofSection.add(uf);
  }
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cPil = new THREE.Mesh(new THREE.BoxGeometry(0.46, 2.95, 0.46), mats.carvedSalWoodMat);
      cPil.position.set(sx * 5.08, 15.20, sz * 5.08);
      roofSection.add(cPil);
    }
  }

  // Upper Pagoda Roof (y: 16.6 .. 20.6m, 14.4m eaves span -> half=7.2m)
  const upperRoofY = 16.6;
  const upperOuterH = 7.2;
  const upperInnerH = 2.2;
  const upperRoofH = 4.0;
  const upperCornerLift = 0.56;
  const upperSoffitDrop = 0.075;

  const upperRoof = new THREE.Mesh(
    createConcavePagodaRoofGeometry(upperOuterH, upperInnerH, upperRoofH, upperCornerLift, 24),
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
      24,
    ),
    mats.carvedSalWoodMat,
  );
  upperSoffit.position.y = upperRoofY;
  roofSection.add(upperRoof, upperSoffit);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const hipPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 8; i++) {
        const v = i / 8;
        const h = THREE.MathUtils.lerp(upperInnerH, upperOuterH, v);
        const y = upperRoofY + upperRoofH * (1 - Math.pow(v, 0.72)) + Math.pow(v, 1.8) * upperCornerLift + 0.04;
        hipPts.push(new THREE.Vector3(sx * h, y, sz * h));
      }
      const hipRib = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hipPts), 12, 0.075, 8, false),
        mats.castGoldSculptureMat,
      );
      roofSection.add(hipRib);

      const garuda = buildCornerGarudaFinial(0.92, mats);
      garuda.position.set(sx * 7.12, upperRoofY + 0.54, sz * 7.12);
      garuda.rotation.y = Math.atan2(sx, sz);
      roofSection.add(garuda);
    }
  }

  // Continuous Sloped Dhalin Timber Rafters Spanning Sanctum Wall/Hip Valley to Eaves (Both Tiers)
  const lowerRaftersMesh = new THREE.Mesh(
    createSlopedPagodaRaftersGeometry({
      outerHalf: lowerOuterH,
      innerHalf: lowerInnerH,
      height: lowerRoofH,
      cornerLift: lowerCornerLift,
      soffitDrop: lowerSoffitDrop,
      wallZ: 7.72,
      rafterCountPerSide: 14,
      uMax: 10.1,
      rafterWidth: 0.14,
      rafterDepth: 0.16,
    }),
    mats.carvedSalWoodMat,
  );
  lowerRaftersMesh.position.y = lowerRoofY;

  const upperRaftersMesh = new THREE.Mesh(
    createSlopedPagodaRaftersGeometry({
      outerHalf: upperOuterH,
      innerHalf: upperInnerH,
      height: upperRoofH,
      cornerLift: upperCornerLift,
      soffitDrop: upperSoffitDrop,
      wallZ: 4.95,
      rafterCountPerSide: 10,
      uMax: 6.4,
      rafterWidth: 0.12,
      rafterDepth: 0.13,
    }),
    mats.carvedSalWoodMat,
  );
  upperRaftersMesh.position.y = upperRoofY;
  roofSection.add(lowerRaftersMesh, upperRaftersMesh);

  // 48 Carved 45-deg Sal-Wood Tudal Struts with Deity Reliefs (32 lower roof + 16 upper roof)
  for (let side = 0; side < 4; side++) {
    const face = new THREE.Group();
    face.rotation.y = (side * Math.PI) / 2;

    // 8 lower carved deity struts per face = 32
    for (let i = 0; i < 8; i++) {
      const u = -6.8 + (i / 7) * 13.6;
      const strut = buildCarvedTundalStrut(3.42, true, mats);
      strut.position.set(u, 8.22, 8.95);
      strut.rotation.x = 0.72;
      face.add(strut);
    }
    // 4 upper carved deity struts per face = 16 -> Total = 48 Tudal struts!
    for (let i = 0; i < 4; i++) {
      const u = -3.4 + (i / 3) * 6.8;
      const strut = buildCarvedTundalStrut(2.38, false, mats);
      strut.position.set(u, 15.86, 5.95);
      strut.rotation.x = 0.72;
      face.add(strut);
    }
    roofSection.add(face);
  }

  // Perimeter Swaying Bronze Wind Bells (Kinkini) anchored cleanly along curved soffit eaves — Single InstancedMesh (88 bells)
  const bellPositions: Array<{ x: number; y: number; z: number; phase: number }> = [];
  for (let side = 0; side < 4; side++) {
    const ang = (side * Math.PI) / 2;
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);
    // 14 bells per lower edge = 56
    for (let i = 0; i < 14; i++) {
      const u = -10.5 + (i / 13) * 21.0;
      const dist = 11.08;
      const wx = u * cosA - dist * sinA;
      const wz = u * sinA + dist * cosA;
      const localSoffitY =
        lowerRoofY +
        sampleConcavePagodaRoofY(u, dist, lowerOuterH, lowerInnerH, lowerRoofH, lowerCornerLift) -
        lowerSoffitDrop;
      bellPositions.push({ x: wx, y: localSoffitY - 0.195, z: wz, phase: i * 0.43 + side });
    }
    // 8 bells per upper edge = 32 -> Total = 88 bells
    for (let i = 0; i < 8; i++) {
      const u = -6.5 + (i / 7) * 13.0;
      const dist = 7.08;
      const wx = u * cosA - dist * sinA;
      const wz = u * sinA + dist * cosA;
      const localSoffitY =
        upperRoofY +
        sampleConcavePagodaRoofY(u, dist, upperOuterH, upperInnerH, upperRoofH, upperCornerLift) -
        upperSoffitDrop;
      bellPositions.push({ x: wx, y: localSoffitY - 0.195, z: wz, phase: i * 0.57 + side });
    }
  }
  const kinkiniProfile = [
    new THREE.Vector2(0.0, 0.15),
    new THREE.Vector2(0.048, 0.13),
    new THREE.Vector2(0.064, 0.08),
    new THREE.Vector2(0.088, 0.01),
    new THREE.Vector2(0.145, -0.14),
    new THREE.Vector2(0.168, -0.175),
    new THREE.Vector2(0.152, -0.188),
    new THREE.Vector2(0.128, -0.175),
    new THREE.Vector2(0.095, -0.08),
    new THREE.Vector2(0.055, 0.04),
    new THREE.Vector2(0.0, 0.07),
  ];
  const toNI = (g: THREE.BufferGeometry): THREE.BufferGeometry => (g.index ? g.toNonIndexed() : g);
  const bellShell = toNI(weldLatheSeamNormals(new THREE.LatheGeometry(kinkiniProfile, 24), 24));
  const crownLoop = new THREE.TorusGeometry(0.022, 0.007, 8, 16);
  crownLoop.translate(0, 0.168, 0);
  const crownLoopNI = toNI(crownLoop);
  const hangerStem = new THREE.CylinderGeometry(0.006, 0.006, 0.085, 8);
  hangerStem.translate(0, 0.215, 0);
  const hangerStemNI = toNI(hangerStem);
  const shoulderRing = new THREE.TorusGeometry(0.062, 0.008, 8, 20);
  shoulderRing.rotateX(Math.PI * 0.5);
  shoulderRing.translate(0, 0.095, 0);
  const shoulderRingNI = toNI(shoulderRing);
  const clapperStem = new THREE.CylinderGeometry(0.005, 0.005, 0.24, 8);
  clapperStem.translate(0, -0.11, 0);
  const clapperStemNI = toNI(clapperStem);

  // Traditional Nepalese Pipal-leaf wind-clapper vane hanging beneath each Kinkini bell
  const pipalShape = new THREE.Shape();
  pipalShape.moveTo(0, 0);
  pipalShape.bezierCurveTo(0.045, -0.015, 0.052, -0.065, 0.020, -0.115);
  pipalShape.lineTo(0, -0.165);
  pipalShape.lineTo(-0.020, -0.115);
  pipalShape.bezierCurveTo(-0.052, -0.065, -0.045, -0.015, 0, 0);
  const pipalLeaf = new THREE.ExtrudeGeometry(pipalShape, {
    depth: 0.008,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 1,
    curveSegments: 8,
  });
  pipalLeaf.translate(0, -0.21, -0.004);
  pipalLeaf.computeVertexNormals();
  const pipalLeafNI = toNI(pipalLeaf);

  const kinkiniGeo = mergeGeometries(
    [bellShell, crownLoopNI, hangerStemNI, shoulderRingNI, clapperStemNI, pipalLeafNI],
    false,
  )!;
  const kinkiniInst = new THREE.InstancedMesh(kinkiniGeo, mats.agedBronzeMat, bellPositions.length);
  kinkiniInst.name = 'PashupatiKinkiniBells';
  kinkiniInst.userData.noMerge = true;
  kinkiniInst.userData.noSpin = true;
  const kDummy = new THREE.Object3D();
  for (let i = 0; i < bellPositions.length; i++) {
    kDummy.position.set(bellPositions[i].x, bellPositions[i].y, bellPositions[i].z);
    kDummy.rotation.set(0, 0, 0);
    kDummy.updateMatrix();
    kinkiniInst.setMatrixAt(i, kDummy.matrix);
  }
  kinkiniInst.instanceMatrix.needsUpdate = true;
  kinkiniInst.computeBoundingSphere();
  kinkiniInst.frustumCulled = false;
  kinkiniInst.userData.onEnvironmentUpdate = (env: { elapsed: number; windSpeed: number }) => {
    const amp = 0.08 + Math.min(0.18, env.windSpeed * 0.09);
    for (let i = 0; i < bellPositions.length; i++) {
      const bp = bellPositions[i];
      kDummy.position.set(bp.x, bp.y, bp.z);
      kDummy.rotation.set(
        Math.sin(env.elapsed * 2.8 + bp.phase) * amp,
        0,
        Math.cos(env.elapsed * 2.3 + bp.phase) * amp * 0.65,
      );
      kDummy.updateMatrix();
      kinkiniInst.setMatrixAt(i, kDummy.matrix);
    }
    kinkiniInst.instanceMatrix.needsUpdate = true;
  };
  roofSection.add(kinkiniInst);
  animatedNodes.push(kinkiniInst);

  // Iconic Cascading Sacred Pataka Banners hugging the West (front) roof slopes cleanly
  const patakaGroup = new THREE.Group();
  patakaGroup.userData.noMerge = true;
  patakaGroup.userData.noSpin = true;
  const patakaCenterCrimsonGeo = createCurvedPatakaGeometry(1.16);
  const patakaCenterGoldGeo = createCurvedPatakaGeometry(0.86);
  const patakaSideGeo = createCurvedPatakaGeometry(0.42);
  const patakaStrips: THREE.Mesh[] = [];

  const crimsonBack = new THREE.Mesh(patakaCenterCrimsonGeo, mats.crimsonClothMat);
  crimsonBack.position.y = -0.02;
  const goldCenter = new THREE.Mesh(patakaCenterGoldGeo, mats.castGoldSculptureMat);
  patakaGroup.add(crimsonBack, goldCenter);
  patakaStrips.push(crimsonBack, goldCenter);

  for (const pz of [-1.45, 1.45]) {
    const strip = new THREE.Mesh(patakaSideGeo, mats.castGoldSculptureMat);
    strip.position.set(0, 0, pz);
    patakaGroup.add(strip);
    patakaStrips.push(strip);
  }
  patakaGroup.userData.onEnvironmentUpdate = (env: { elapsed: number }) => {
    for (let i = 0; i < patakaStrips.length; i++) {
      patakaStrips[i].position.y = (i === 0 ? -0.02 : 0) + Math.sin(env.elapsed * 2.1 + i * 0.9) * 0.015;
    }
  };
  roofSection.add(patakaGroup);
  animatedNodes.push(patakaGroup);

  // Stepped Harmika, Triple Golden Gajur, Chains & Tall Trishul + Damaru (up to 26.5m)
  const summitBaseY = upperRoofY + 3.95; // 20.55m
  const { summitGroup, roofCloth } = buildHarmikaAndTripleGajur(summitBaseY, mats);
  roofSection.add(summitGroup);
  roofCloth.userData.onEnvironmentUpdate = (env: { elapsed: number }) => {
    roofCloth.rotation.z = Math.sin(env.elapsed * 3.4) * 0.18;
    roofCloth.rotation.y = Math.cos(env.elapsed * 2.1) * 0.22;
  };
  animatedNodes.push(roofCloth);

  // =========================================================================
  // 4. WALKABLE INTERIOR SANCTUM (PRADAKSHINA GALLERY & GARBHAGRIHA)
  // =========================================================================
  // 16 Carved Octagonal Sal-Wood Pillars with Lotus Bases & Newari Metha Bracket Capitals
  for (const px of [-5.25, -2.55, 2.55, 5.25]) {
    for (const pz of [-5.25, -2.55, 2.55, 5.25]) {
      if (Math.abs(px) < 3.0 && Math.abs(pz) < 3.0) continue; // keep center Garbhagriha clear
      group.add(buildSanctumOctagonalPillar(px, pz, wallBaseY, mats));
    }
  }

  // 3D Coffered Dark-Timber Interior Ceiling, Gilded Lotus Bosses & Ashtamangala Mandala Ring
  roofSection.add(buildCofferedSanctumCeiling(wallBaseY, mats));

  // 4 Interior Hanging Museum-Grade Bronze Sanctuary Bells in Pradakshina corners
  for (const [bx, bz] of [
    [-4.35, -4.35],
    [4.35, -4.35],
    [-4.35, 4.35],
    [4.35, 4.35],
  ] as Array<[number, number]>) {
    const bellGroup = buildSanctuaryCornerGhantaBell(bx, bz, wallBaseY, mats);
    group.add(bellGroup);
    templeBells.push(bellGroup);
  }

  // Waist-high Carved Sal-Wood & Openwork Brass Garbhagriha Railing
  group.add(buildOpenworkGarbhagrihaRailing(c.railingHalf, wallBaseY, mats));

  // =========================================================================
  // 5. CHATURMUKHA SHIVA LINGAM, YONI-PEETH, VASUKI HOOD & ABHISHEKA KALASH
  // =========================================================================
  const {
    sanctumGroup,
    dropletStartY,
    dropletEndY,
    droplet,
    splashRing,
    kundDropletStartY,
    kundDropletEndY,
    kundDroplet,
    kundSplashRing,
    updateRealism,
  } = buildDetailedChaturmukhaShivaLingamAssembly(mats);
  sanctumGroup.position.set(0, wallBaseY, 0);
  group.add(sanctumGroup);

  // Soft Edge-Faded Volumetric Golden Light Beam over Chaturmukha Lingam
  const beamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uPulse: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uPulse;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec3 n = normalize(vNormalView);
        vec3 v = normalize(vViewPos);
        float fresnel = pow(abs(dot(n, v)), 1.75);
        float verticalFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
        float shimmer = 0.88 + 0.12 * sin(uTime * 1.4 + vUv.y * 6.28);
        float alpha = fresnel * verticalFade * (0.13 + uPulse * 0.16) * shimmer;
        gl_FragColor = vec4(1.0, 0.78, 0.34, alpha);
      }
    `,
  });
  const lightBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 2.55, 5.4, 24, 1, true),
    beamMat,
  );
  lightBeam.position.y = 3.1;
  lightBeam.userData.noMerge = true;
  lightBeam.userData.noSpin = true;
  sanctumGroup.add(lightBeam);

  // Drifting Sanctum Incense Wisps & Golden Dust Motes
  const moteCount = 64;
  const motePos = new Float32Array(moteCount * 3);
  const moteSeeds = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    const a = (i * 2.3999) % (Math.PI * 2);
    const r = 0.45 + ((i * 19) % 100) / 52;
    motePos[i * 3] = Math.cos(a) * r;
    motePos[i * 3 + 1] = 0.7 + ((i * 31) % 100) / 24;
    motePos[i * 3 + 2] = Math.sin(a) * r;
    moteSeeds[i] = i * 0.71;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  moteGeo.setAttribute('aSeed', new THREE.BufferAttribute(moteSeeds, 1));
  const moteMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uBoost: { value: 0 } },
    vertexShader: `
      attribute float aSeed;
      uniform float uTime;
      uniform float uBoost;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        p.y = 0.65 + mod(p.y + uTime * 0.32 + aSeed, 4.4);
        p.x += sin(uTime * 0.9 + aSeed * 3.1) * 0.24;
        p.z += cos(uTime * 0.8 + aSeed * 2.7) * 0.24;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp((38.0 + uBoost * 22.0) / max(1.0, -mv.z), 2.0, 12.0);
        vAlpha = smoothstep(0.65, 1.4, p.y) * smoothstep(5.05, 3.6, p.y) * (0.45 + uBoost * 0.4);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float glowEdge = max(0.0, 1.0 - d * 2.0);
        float glow = glowEdge * glowEdge;
        gl_FragColor = vec4(1.0, 0.84, 0.45, glow * vAlpha);
      }
    `,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  motes.userData.noMerge = true;
  motes.userData.noSpin = true;
  sanctumGroup.add(motes);

  let offeringBoost = 0;
  const triggerLingamOffering = () => {
    offeringBoost = 1.0;
  };
  droplet.userData.onEnvironmentUpdate = (env: { elapsed: number }) => {
    offeringBoost = Math.max(0, offeringBoost - 0.015);
    beamMat.uniforms.uTime.value = env.elapsed;
    beamMat.uniforms.uPulse.value = offeringBoost;
    moteMat.uniforms.uTime.value = env.elapsed;
    moteMat.uniforms.uBoost.value = offeringBoost;
    updateRealism(env.elapsed);

    const dropPhase = (env.elapsed * 0.62) % 1;
    droplet.position.y = THREE.MathUtils.lerp(dropletStartY, dropletEndY, dropPhase * dropPhase);
    droplet.scale.set(
      dropPhase < 0.14 ? 0.6 + dropPhase * 3.0 : 1.0,
      dropPhase < 0.14 ? 1.45 : 1.05,
      dropPhase < 0.14 ? 0.6 + dropPhase * 3.0 : 1.0,
    );

    const splashMat = splashRing.material as THREE.MeshPhysicalMaterial;
    if (dropPhase > 0.88 || dropPhase < 0.28) {
      const rp = dropPhase > 0.88 ? (dropPhase - 0.88) / 0.40 : (dropPhase + 0.12) / 0.40;
      splashRing.visible = true;
      splashRing.scale.setScalar(0.55 + rp * 2.1);
      splashMat.opacity = Math.max(0, 0.72 * (1 - rp));
    } else {
      splashRing.visible = false;
    }

    // Animate secondary Abhisheka milk droplet falling from Jaladhari tip into Copper Kund
    const kPhase = (env.elapsed * 0.92 + 0.35) % 1;
    kundDroplet.position.y = THREE.MathUtils.lerp(kundDropletStartY, kundDropletEndY, kPhase * kPhase);
    kundDroplet.position.z = THREE.MathUtils.lerp(-2.00, -2.08, kPhase);
    const kSplashMat = kundSplashRing.material as THREE.MeshPhysicalMaterial;
    if (kPhase > 0.82 || kPhase < 0.34) {
      const krp = kPhase > 0.82 ? (kPhase - 0.82) / 0.52 : (kPhase + 0.18) / 0.52;
      kundSplashRing.visible = true;
      kundSplashRing.scale.setScalar(0.45 + krp * 1.9);
      kSplashMat.opacity = Math.max(0, 0.78 * (1 - krp));
    } else {
      kundSplashRing.visible = false;
    }
  };
  animatedNodes.push(droplet);

  // Sanctum warm interior light + golden roof spotlight (balanced so silver portals & brass sconces stay crisp at night)
  const sanctumLight = new THREE.PointLight(0xffb44c, 1.85, 20, 1.45);
  sanctumLight.position.set(-0.6, wallBaseY + 4.1, 0);
  sanctumLight.userData.interiorSanctum = true;
  sanctumLight.userData.warmFlicker = true;
  sanctumLight.userData.flickerAmp = 0.07;
  sanctumLight.userData.intensityScale = 1.15;
  group.add(sanctumLight);
  beaconLights.push(sanctumLight);

  const westRoofLight = new THREE.PointLight(0xffcb6e, 1.25, 28, 1.5);
  westRoofLight.position.set(-10.5, 11.2, 0);
  westRoofLight.userData.intensityScale = 0.72;
  group.add(westRoofLight);
  beaconLights.push(westRoofLight);

  // Invisible Layer-2 Hit Sphere for clicking directly on Chaturmukha Shiva Lingam
  const lingamHitTarget = new THREE.Mesh(
    new THREE.SphereGeometry(2.3, 10, 10),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  lingamHitTarget.position.set(0, wallBaseY + 1.8, 0);
  lingamHitTarget.userData.noMerge = true;
  group.add(lingamHitTarget);

  // Populate cameraOccluders with real merged THREE.Mesh objects so third-person interior occlusion raycaster hits walls & roofs!
  if (!opts?.skipMerge) {
    mergeStaticMeshesByMaterial(group, {
      preserveCustomShaderMaterials: true,
      occluderSet: new Set<THREE.Object3D>([wallOccludersGroup, roofSection]),
      cameraOccludersOut: cameraOccluders,
    });
  } else {
    cameraOccluders.push(wallOccludersGroup, roofSection);
  }

  return {
    group,
    beaconLights,
    animatedNodes,
    cameraOccluders,
    templeBells,
    lingamHitTarget,
    triggerLingamOffering,
  };
}
