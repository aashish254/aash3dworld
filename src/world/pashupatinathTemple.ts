import * as THREE from 'three';
import { mergeStaticMeshesByMaterial } from './meshOptimization';
import { PASHUPATI_COMPLEX } from './pashupatinathData';
import { PashupatinathPbrMaterials } from './pashupatinathTextures';
import {
  buildCarvedAnkhiJhyaWindow,
  buildCarvedTundalStrut,
  buildChaturmukhaShivaLingamAssembly,
  buildCornerGarudaFinial,
  buildDetailedTempleStairway,
  buildGwakhapDiyoNiche,
  buildHarmikaAndTripleGajur,
  buildOpenworkGarbhagrihaRailing,
  buildOrnateCarvedTorana,
  buildSculptedDvarapala,
  createConcavePagodaRoofGeometry,
  createTempleStairSharedCache,
  buildGuardianPlinthElephant,
} from './pashupatinathTempleCraft';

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

  const addSeg = (cx: number, cz: number, sx: number, sz: number) => {
    const bodyH = Math.max(0.1, height - 0.10);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(sx, bodyH, sz), bodyMat);
    slab.position.set(cx, yBot + bodyH * 0.5, cz);
    slab.castShadow = true;
    slab.receiveShadow = true;

    const rim = new THREE.Mesh(new THREE.BoxGeometry(sx + 0.04, 0.10, sz + 0.04), corniceMat);
    rim.position.set(cx, yBot + height - 0.05, cz);
    rim.receiveShadow = true;
    parent.add(slab, rim);
  };

  for (const s of [-1, 1]) {
    // North/South strips between corners
    addSeg(-nsCenterU, s * nsCenterZ, nsSpan, ringDepth);
    addSeg(nsCenterU, s * nsCenterZ, nsSpan, ringDepth);
    // East/West strips covering corners cleanly without overlap
    addSeg(s * ewCenterX, -ewCenterU, ringDepth, ewSpan);
    addSeg(s * ewCenterX, ewCenterU, ringDepth, ewSpan);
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
  const coreSlab = new THREE.Mesh(
    new THREE.BoxGeometry(c.plinthDeckHalf * 2, coreH, c.plinthDeckHalf * 2),
    mats.granitePlinthMat,
  );
  coreSlab.position.y = c.courtyardY + coreH * 0.5;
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

  // Concentric inlaid brass mandala strips on interior floor
  for (const r of [3.25, 5.4, 7.1]) {
    const brassRing = new THREE.Mesh(
      new THREE.RingGeometry(r - 0.055, r + 0.055, 56),
      mats.castGoldSculptureMat,
    );
    brassRing.rotation.x = -Math.PI * 0.5;
    brassRing.position.y = c.plinthDeckY + 0.008;
    group.add(brassRing);
  }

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

    // Stone base molding plinth course around sanctum exterior wall base
    const pierLen = wallSideHalf - c.sanctumDoorHalf; // 6.05m
    const pierCenterU = c.sanctumDoorHalf + pierLen * 0.5; // 4.775m
    for (const sx of [-1, 1]) {
      const brickBaseBand = new THREE.Mesh(
        new THREE.BoxGeometry(pierLen, 0.34, c.sanctumWallThick + 0.14),
        mats.granitePlinthMat,
      );
      brickBaseBand.position.set(sx * pierCenterU, wallBaseY + 0.17, wallMidR);
      face.add(brickBaseBand);

      const pier = new THREE.Mesh(
        new THREE.BoxGeometry(pierLen, wallH - 0.34, c.sanctumWallThick),
        mats.dachiAppaBrickMat,
      );
      pier.position.set(sx * pierCenterU, wallBaseY + 0.34 + (wallH - 0.34) * 0.5, wallMidR);
      pier.castShadow = true;
      pier.receiveShadow = true;
      face.add(pier);

      // Carved Sal-wood corner pilaster with stepped plinth & bracket capital
      const cornerPost = new THREE.Mesh(
        new THREE.BoxGeometry(0.66, wallH, 0.98),
        mats.carvedSalWoodMat,
      );
      cornerPost.position.set(sx * (wallSideHalf - 0.16), wallBaseY + wallH * 0.5, wallMidR);
      const cornerCap = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 0.28, 1.14),
        mats.carvedSalWoodMat,
      );
      cornerCap.position.set(sx * (wallSideHalf - 0.16), wallBaseY + wallH - 0.14, wallMidR);
      face.add(cornerPost, cornerCap);

      // Ornate Newari Ankhi Jhya / Tikijhya Lattice Window
      const ankhiWin = buildCarvedAnkhiJhyaWindow(mats);
      ankhiWin.position.set(sx * 5.95, wallBaseY + 2.88, wallSideHalf + 0.01);
      face.add(ankhiWin);

      // Recessed Gwakhap Wall Niche with Turned Brass Diyo Lamp
      const diyoNiche = buildGwakhapDiyoNiche(mats, diyoFlameMat);
      diyoNiche.position.set(sx * 4.58, wallBaseY + 1.55, wallSideHalf + 0.01);
      face.add(diyoNiche);
    }

    // Upper Dachi Appa masonry header above doorway
    const headerH = wallH - doorH;
    const header = new THREE.Mesh(
      new THREE.BoxGeometry(doorW + 0.18, headerH, c.sanctumWallThick),
      mats.dachiAppaSootMat,
    );
    header.position.set(0, wallBaseY + doorH + headerH * 0.5, wallMidR);
    header.castShadow = true;
    face.add(header);

    // Multi-level horizontal carved Sal-wood cornices & dentil frieze band
    for (const cy of [wallBaseY + 4.32, wallBaseY + 6.95]) {
      const cornice = new THREE.Mesh(
        new THREE.BoxGeometry(wallSideHalf * 2 + 0.44, 0.26, 0.34),
        mats.carvedSalWoodMat,
      );
      cornice.position.set(0, cy, wallSideHalf + 0.10);
      face.add(cornice);
    }
    // Carved wooden lotus dentils along upper cornice
    for (let d = -12; d <= 12; d++) {
      const dentil = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.22), mats.carvedSalWoodMat);
      dentil.position.set(d * 0.62, wallBaseY + 6.76, wallSideHalf + 0.06);
      face.add(dentil);
    }

    // Repoussé Silver Portal Frame + Open Flush Silver Double Doors + Knockers
    const silverPortalTop = new THREE.Mesh(
      new THREE.BoxGeometry(doorW + 0.96, 0.44, c.sanctumWallThick + 0.24),
      mats.repousseSilverMat,
    );
    silverPortalTop.position.set(0, wallBaseY + doorH - 0.12, wallMidR);
    face.add(silverPortalTop);

    for (const sx of [-1, 1] as const) {
      const jamb = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, doorH, c.sanctumWallThick + 0.24),
        mats.repousseSilverMat,
      );
      jamb.position.set(sx * (c.sanctumDoorHalf + 0.21), wallBaseY + doorH * 0.5, wallMidR);
      face.add(jamb);

      // Inner silver pilaster molding strip (outside walkable |u| <= 1.75)
      const jambBead = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.065, doorH - 0.2, 8),
        mats.castGoldSculptureMat,
      );
      jambBead.position.set(sx * (c.sanctumDoorHalf + 0.04), wallBaseY + doorH * 0.5, wallSideHalf + 0.12);
      face.add(jambBead);

      // Open silver double-leaf door folded back flush against flanking brick wall so portal & Dvarapalas stay wide open!
      const leaf = new THREE.Mesh(
        new THREE.BoxGeometry(1.18, doorH - 0.34, 0.14),
        mats.repousseSilverMat,
      );
      leaf.position.set(sx * (c.sanctumDoorHalf + 0.88), wallBaseY + (doorH - 0.34) * 0.5, wallSideHalf + 0.15);
      leaf.rotation.y = sx * -0.06;
      face.add(leaf);

      // Brass circular lion-ring door knocker facing courtyard
      const knocker = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 8, 14), mats.castGoldSculptureMat);
      knocker.position.set(sx * (c.sanctumDoorHalf + 0.92), wallBaseY + 1.85, wallSideHalf + 0.21);
      face.add(knocker);

      // Life-size Sculpted Repoussé Silver & Gold Dvarapala Guardian set wide at |u| = 3.42
      const guard = buildSculptedDvarapala(sx, mats);
      guard.position.set(sx * 3.42, wallBaseY, wallSideHalf + 0.56);
      face.add(guard);
    }

    // Ornate Multi-Layered Newari Torana Tympanum over each silver portal
    const torana = buildOrnateCarvedTorana(mats);
    torana.scale.set(1.04, 1.06, 1.04);
    torana.position.set(0, wallBaseY + doorH + 0.12, wallSideHalf + 0.18);
    face.add(torana);

    // Interior wall-mounted glowing brass Diyos flanking inside portal
    for (const sx of [-1, 1]) {
      const inDiyo = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.08, 0.10, 8), mats.castGoldSculptureMat);
      inDiyo.position.set(sx * 2.48, wallBaseY + 1.85, wallMidR - 0.62);
      const inFlame = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), diyoFlameMat);
      inFlame.scale.set(0.8, 1.5, 0.8);
      inFlame.position.set(sx * 2.48, wallBaseY + 1.98, wallMidR - 0.62);
      face.add(inDiyo, inFlame);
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
  const lowerRoof = new THREE.Mesh(
    createConcavePagodaRoofGeometry(11.2, 5.2, 4.6, 0.72, 28),
    mats.gildedCopperRoofMat,
  );
  lowerRoof.position.y = lowerRoofY;
  lowerRoof.castShadow = true;
  lowerRoof.receiveShadow = true;
  roofSection.add(lowerRoof);

  // Raised gilded hip-ridge spine ribs along the 4 diagonal roof ridges + corner Garudas
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const hipPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 10; i++) {
        const v = i / 10;
        const h = THREE.MathUtils.lerp(5.2, 11.2, v);
        const y = lowerRoofY + 4.6 * (1 - Math.pow(v, 0.72)) + Math.pow(v, 1.8) * 0.72 + 0.04;
        hipPts.push(new THREE.Vector3(sx * h, y, sz * h));
      }
      const hipRib = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hipPts), 14, 0.095, 8, false),
        mats.castGoldSculptureMat,
      );
      roofSection.add(hipRib);

      const garuda = buildCornerGarudaFinial(1.18, mats);
      garuda.position.set(sx * 11.12, lowerRoofY + 0.68, sz * 11.12);
      garuda.rotation.y = Math.atan2(sx, sz);
      roofSection.add(garuda);
    }
  }

  // Under-eave timber cornice ring & projecting Dhalin rafter tails
  const lowerEaveBeam = new THREE.Mesh(
    new THREE.BoxGeometry(22.1, 0.24, 22.1),
    mats.carvedSalWoodMat,
  );
  lowerEaveBeam.position.y = lowerRoofY - 0.05;
  roofSection.add(lowerEaveBeam);

  // Upper Clerestory (10.2m x 10.2m, y: 13.7..16.75m) with warm ember backing, pilasters & carved Tikijhya gallery
  const upperStory = new THREE.Mesh(
    new THREE.BoxGeometry(10.0, 3.05, 10.0),
    mats.dachiAppaBrickMat,
  );
  upperStory.position.y = 15.22;
  upperStory.castShadow = true;
  roofSection.add(upperStory);

  const upperLattice = new THREE.Mesh(
    new THREE.BoxGeometry(10.35, 1.82, 10.35),
    mats.salLatticeMat,
  );
  upperLattice.position.y = 15.10;
  roofSection.add(upperLattice);

  for (const cy of [14.12, 16.08]) {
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
  const upperRoof = new THREE.Mesh(
    createConcavePagodaRoofGeometry(7.2, 2.2, 4.0, 0.56, 24),
    mats.gildedCopperRoofMat,
  );
  upperRoof.position.y = upperRoofY;
  upperRoof.castShadow = true;
  roofSection.add(upperRoof);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const hipPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 8; i++) {
        const v = i / 8;
        const h = THREE.MathUtils.lerp(2.2, 7.2, v);
        const y = upperRoofY + 4.0 * (1 - Math.pow(v, 0.72)) + Math.pow(v, 1.8) * 0.56 + 0.04;
        hipPts.push(new THREE.Vector3(sx * h, y, sz * h));
      }
      const hipRib = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hipPts), 12, 0.075, 8, false),
        mats.castGoldSculptureMat,
      );
      roofSection.add(hipRib);

      const garuda = buildCornerGarudaFinial(0.92, mats);
      garuda.position.set(sx * 7.12, upperRoofY + 0.52, sz * 7.12);
      garuda.rotation.y = Math.atan2(sx, sz);
      roofSection.add(garuda);
    }
  }

  // 48 Carved 45-deg Sal-Wood Tudal Struts with Deity Reliefs (32 lower roof + 16 upper roof)
  // + Under-Eave Dhalin Rafter Beam Ends
  for (let side = 0; side < 4; side++) {
    const face = new THREE.Group();
    face.rotation.y = (side * Math.PI) / 2;

    // 8 lower carved deity struts per face = 32
    for (let i = 0; i < 8; i++) {
      const u = -6.8 + (i / 7) * 13.6;
      const strut = buildCarvedTundalStrut(3.42, true, mats);
      strut.position.set(u, 8.15, 8.95);
      strut.rotation.x = 0.72;
      face.add(strut);
    }
    // 14 under-eave Dhalin rafter tails per lower face
    for (let i = 0; i < 14; i++) {
      const u = -10.1 + (i / 13) * 20.2;
      const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.48), mats.carvedSalWoodMat);
      rafter.position.set(u, lowerRoofY - 0.16, 10.92);
      face.add(rafter);
    }
    // 4 upper carved deity struts per face = 16 -> Total = 48 Tudal struts!
    for (let i = 0; i < 4; i++) {
      const u = -3.4 + (i / 3) * 6.8;
      const strut = buildCarvedTundalStrut(2.38, false, mats);
      strut.position.set(u, 15.8, 5.95);
      strut.rotation.x = 0.72;
      face.add(strut);
    }
    roofSection.add(face);
  }

  // Perimeter Swaying Bronze Wind Bells (Kinkini) along both eaves — Single InstancedMesh (88 bells)
  const bellPositions: Array<{ x: number; y: number; z: number; phase: number }> = [];
  for (let side = 0; side < 4; side++) {
    const ang = (side * Math.PI) / 2;
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);
    // 14 bells per lower edge = 56
    for (let i = 0; i < 14; i++) {
      const u = -10.5 + (i / 13) * 21.0;
      const wx = u * cosA - 11.15 * sinA;
      const wz = u * sinA + 11.15 * cosA;
      bellPositions.push({ x: wx, y: lowerRoofY - 0.22, z: wz, phase: i * 0.43 + side });
    }
    // 8 bells per upper edge = 32 -> Total = 88 bells
    for (let i = 0; i < 8; i++) {
      const u = -6.5 + (i / 7) * 13.0;
      const wx = u * cosA - 7.12 * sinA;
      const wz = u * sinA + 7.12 * cosA;
      bellPositions.push({ x: wx, y: upperRoofY - 0.2, z: wz, phase: i * 0.57 + side });
    }
  }
  const kinkiniProfile = [
    new THREE.Vector2(0.005, 0.16),
    new THREE.Vector2(0.055, 0.12),
    new THREE.Vector2(0.092, 0.02),
    new THREE.Vector2(0.145, -0.14),
    new THREE.Vector2(0.165, -0.18),
    new THREE.Vector2(0.135, -0.18),
  ];
  const kinkiniGeo = new THREE.LatheGeometry(kinkiniProfile, 10);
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
  // 16 Carved Octagonal Sal-Wood Pillars on Stone Lotus Bases + Double Bracket Capitals
  for (const px of [-5.25, -2.55, 2.55, 5.25]) {
    for (const pz of [-5.25, -2.55, 2.55, 5.25]) {
      if (Math.abs(px) < 3.0 && Math.abs(pz) < 3.0) continue; // keep center Garbhagriha clear
      const pillar = new THREE.Group();
      pillar.position.set(px, wallBaseY, pz);
      const sqBase = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.20, 0.74), mats.granitePlinthMat);
      sqBase.position.y = 0.10;
      const lotusBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.40, 0.26, 8),
        mats.sandstoneCopingMat,
      );
      lotusBase.position.y = 0.33;
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.27, 5.56, 8),
        mats.carvedSalWoodMat,
      );
      shaft.position.y = 3.24;
      const neckBand = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.04, 6, 12), mats.castGoldSculptureMat);
      neckBand.rotation.x = Math.PI * 0.5;
      neckBand.position.y = 5.95;
      const capital = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.26, 0.76),
        mats.carvedSalWoodMat,
      );
      capital.position.y = 6.18;
      const bracketArm = new THREE.Mesh(
        new THREE.BoxGeometry(1.18, 0.18, 0.34),
        mats.carvedSalWoodMat,
      );
      bracketArm.position.y = 6.38;
      pillar.add(sqBase, lotusBase, shaft, neckBand, capital, bracketArm);
      group.add(pillar);
    }
  }

  // Coffered Dark-Timber Interior Ceiling & Mandala Skylight Frame (y = 8.45m)
  for (const [cx, cz, sx, sz] of [
    [0, -5.2, 13.6, 3.4],
    [0, 5.2, 13.6, 3.4],
    [-5.2, 0, 3.4, 7.0],
    [5.2, 0, 3.4, 7.0],
  ] as Array<[number, number, number, number]>) {
    const coffer = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.22, sz), mats.carvedSalWoodMat);
    coffer.position.set(cx, wallBaseY + 6.45, cz);
    roofSection.add(coffer);
  }
  const mandalaFrame = new THREE.Mesh(new THREE.TorusGeometry(3.55, 0.16, 8, 24), mats.castGoldSculptureMat);
  mandalaFrame.rotation.x = Math.PI * 0.5;
  mandalaFrame.position.set(0, wallBaseY + 6.42, 0);
  roofSection.add(mandalaFrame);

  // 4 Interior Hanging Bronze Sanctuary Bells in Pradakshina corners
  for (const [bx, bz] of [
    [-4.35, -4.35],
    [4.35, -4.35],
    [-4.35, 4.35],
    [4.35, 4.35],
  ] as Array<[number, number]>) {
    const bellGroup = new THREE.Group();
    bellGroup.position.set(bx, wallBaseY + 4.85, bz);
    bellGroup.userData.noMerge = true;
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.55, 6), mats.castGoldSculptureMat);
    chain.position.y = 0.77;
    bellGroup.add(chain);
    const swingPivot = new THREE.Group();
    const bellDome = new THREE.Mesh(kinkiniGeo, mats.agedBronzeMat);
    bellDome.scale.setScalar(2.15);
    bellDome.position.y = -0.18;
    const clapperPivot = new THREE.Group();
    clapperPivot.position.y = -0.40;
    const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), mats.castGoldSculptureMat);
    clapper.position.y = -0.14;
    clapperPivot.add(clapper);
    swingPivot.add(bellDome, clapperPivot);
    bellGroup.add(swingPivot);
    bellGroup.userData.bellSwingPivot = swingPivot;
    bellGroup.userData.bellClapperPivot = clapperPivot;
    group.add(bellGroup);
    templeBells.push(bellGroup);
  }

  // Waist-high Carved Sal-Wood & Turned-Brass Garbhagriha Railing
  group.add(buildOpenworkGarbhagrihaRailing(c.railingHalf, wallBaseY, mats));

  // =========================================================================
  // 5. CHATURMUKHA SHIVA LINGAM, YONI-PEETH, VASUKI HOOD & ABHISHEKA KALASH
  // =========================================================================
  const { sanctumGroup, kalashY } = buildChaturmukhaShivaLingamAssembly(mats);
  sanctumGroup.position.set(0, wallBaseY, 0);
  group.add(sanctumGroup);

  // Animated dripping Abhisheka water droplet
  const droplet = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.85 }),
  );
  droplet.position.y = kalashY - 0.48;
  droplet.userData.noMerge = true;
  droplet.userData.noSpin = true;
  sanctumGroup.add(droplet);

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
        float glow = pow(1.0 - d * 2.0, 2.0);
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

    const dropPhase = (env.elapsed * 0.62) % 1;
    droplet.position.y = THREE.MathUtils.lerp(kalashY - 0.48, 2.86, dropPhase * dropPhase);
    droplet.scale.setScalar(dropPhase > 0.92 ? 1.45 : 1.0);
  };
  animatedNodes.push(droplet);

  // Sanctum warm interior light + golden roof spotlight (balanced so silver portals stay crisp at night)
  const sanctumLight = new THREE.PointLight(0xffb44c, 2.2, 18, 1.4);
  sanctumLight.position.set(0, wallBaseY + 4.4, 0);
  sanctumLight.userData.interiorSanctum = true;
  sanctumLight.userData.warmFlicker = true;
  sanctumLight.userData.flickerAmp = 0.08;
  sanctumLight.userData.intensityScale = 1.45;
  group.add(sanctumLight);
  beaconLights.push(sanctumLight);

  const westRoofLight = new THREE.PointLight(0xffcb6e, 1.5, 28, 1.5);
  westRoofLight.position.set(-10.5, 11.2, 0);
  westRoofLight.userData.intensityScale = 0.90;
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
  mergeStaticMeshesByMaterial(group, {
    preserveCustomShaderMaterials: true,
    occluderSet: new Set<THREE.Object3D>([wallOccludersGroup, roofSection]),
    cameraOccludersOut: cameraOccluders,
  });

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
