import * as THREE from 'three';
import { EastPortfolioPrecinctSpec } from './portfolioCampusData';
import { PortfolioCampusMaterials } from './portfolioCampusTextures';
import { ProceduralTextureSet } from './proceduralTextures';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { makeHeadlessSafeCanvas as makeCanvas } from './canvasCraft';
import {
  createClaretBrickMaterial,
  createMidnightSlateMaterial,
  createSilverLimestoneMaterial,
  createVerdigrisCopperMaterial,
} from './vitClockTowerCraft';
import {
  HeritageLanternMaterialSet,
  attachVirtualBeaconLight,
  buildDetailedHexLanternCage,
  buildForgedSpearFinial,
  buildScrollworkMedallion,
  createCarvedSilverLimestoneMaterial,
  createForgedWroughtIronMaterial,
  createLanternGlassMaterial,
} from './heritageLanternCraft';

interface FenceMaterials {
  limestone: THREE.MeshStandardMaterial;
  carvedLimestone: THREE.MeshStandardMaterial;
  slate: THREE.MeshStandardMaterial;
  claretBrick: THREE.MeshStandardMaterial;
  verdigris: THREE.MeshStandardMaterial;
  wroughtIron: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  warmLamp: THREE.MeshStandardMaterial;
  lanternGlass: THREE.MeshPhysicalMaterial;
  gateCrestMat: THREE.MeshStandardMaterial;
  textures?: ProceduralTextureSet;
}

interface FenceGeoCache {
  urnLathe: THREE.LatheGeometry;
  urnLidLathe: THREE.LatheGeometry;
  urnFinialLathe: THREE.LatheGeometry;
  urnHandleTube: THREE.TubeGeometry;
  columnBaseLathe: THREE.LatheGeometry;
  columnCapLathe: THREE.LatheGeometry;
  kalashaLathe: THREE.LatheGeometry;
  bracketBraceTube: THREE.TubeGeometry;
  overthrowVoluteTube: THREE.TubeGeometry;
}

function asLanternMaterials(fm: FenceMaterials): HeritageLanternMaterialSet {
  return {
    wroughtIron: fm.wroughtIron,
    brass: fm.brass,
    verdigris: fm.verdigris,
    warmLamp: fm.warmLamp,
    lanternGlass: fm.lanternGlass,
    carvedLimestone: fm.carvedLimestone,
    slate: fm.slate,
    textures: fm.textures,
  };
}

function createGatePlaqueMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  const tex = getCachedTexture('edu-fence-gate-crest-v4', () => {
    const [c, ctx] = makeCanvas(1024, 384);
    const g = ctx.createLinearGradient(0, 0, 0, 384);
    g.addColorStop(0, '#121b29');
    g.addColorStop(0.5, '#1b273b');
    g.addColorStop(1, '#0d1522');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 384);

    // Outer cast-gold double fillet border
    ctx.strokeStyle = '#dbb159';
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, 988, 348);
    ctx.strokeStyle = 'rgba(219, 177, 89, 0.62)';
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 36, 952, 312);

    // Corner filigree rosette studs
    for (const [rx, ry] of [
      [56, 56],
      [968, 56],
      [56, 328],
      [968, 328],
    ]) {
      ctx.fillStyle = '#e7c578';
      ctx.beginPath();
      ctx.arc(rx, ry, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#9b7128';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 78px Georgia, serif';
    ctx.fillText('EDUCATION QUAD', 512, 194, 860);
    ctx.textBaseline = 'alphabetic';

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, 'edu-fence-gate-crest-mat-v4', () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffe4b0,
      emissiveIntensity: 0.24,
      roughness: 0.30,
      metalness: 0.44,
    }),
  );
}

function markNonCollidable(obj: THREE.Object3D): void {
  obj.userData.nonCollidable = true;
}

function buildFenceGeometryCache(): FenceGeoCache {
  // 1. Classical Gadrooned Urn Body Profile (height 0.44m, smooth 28-segment lathe)
  const urnPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.15, 0.025),
    new THREE.Vector2(0.115, 0.045),
    new THREE.Vector2(0.075, 0.085),
    new THREE.Vector2(0.068, 0.125),
    new THREE.Vector2(0.105, 0.155),
    new THREE.Vector2(0.172, 0.215),
    new THREE.Vector2(0.19, 0.265),
    new THREE.Vector2(0.175, 0.315),
    new THREE.Vector2(0.125, 0.355),
    new THREE.Vector2(0.112, 0.382),
    new THREE.Vector2(0.158, 0.415),
    new THREE.Vector2(0.174, 0.435),
    new THREE.Vector2(0.145, 0.442),
    new THREE.Vector2(0.001, 0.43),
  ];
  const urnLathe = new THREE.LatheGeometry(urnPts, 28);
  urnLathe.computeVertexNormals();

  // Urn Domed Fluted Lid (height 0.12m)
  const urnLidPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.142, 0.0),
    new THREE.Vector2(0.135, 0.025),
    new THREE.Vector2(0.105, 0.065),
    new THREE.Vector2(0.06, 0.098),
    new THREE.Vector2(0.045, 0.115),
    new THREE.Vector2(0.001, 0.118),
  ];
  const urnLidLathe = new THREE.LatheGeometry(urnLidPts, 24);
  urnLidLathe.computeVertexNormals();

  // Urn Brass Acorn / Flame Finial (height 0.19m)
  const urnFinialPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.055, 0.0),
    new THREE.Vector2(0.062, 0.022),
    new THREE.Vector2(0.036, 0.045),
    new THREE.Vector2(0.056, 0.082),
    new THREE.Vector2(0.048, 0.118),
    new THREE.Vector2(0.024, 0.155),
    new THREE.Vector2(0.001, 0.195),
  ];
  const urnFinialLathe = new THREE.LatheGeometry(urnFinialPts, 24);
  urnFinialLathe.computeVertexNormals();

  // Urn S-Scroll Handle Curve (smooth 20-seg tube)
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.155, 0.41, 0),
    new THREE.Vector3(0.245, 0.43, 0),
    new THREE.Vector3(0.265, 0.36, 0),
    new THREE.Vector3(0.232, 0.285, 0),
    new THREE.Vector3(0.182, 0.265, 0),
  ]);
  const urnHandleTube = new THREE.TubeGeometry(handleCurve, 20, 0.015, 8, false);

  // 2. Attic Column Base (24-seg smooth)
  const colBasePts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.095, 0.0),
    new THREE.Vector2(0.095, 0.028),
    new THREE.Vector2(0.086, 0.048),
    new THREE.Vector2(0.066, 0.072),
    new THREE.Vector2(0.078, 0.095),
    new THREE.Vector2(0.062, 0.12),
    new THREE.Vector2(0.001, 0.12),
  ];
  const columnBaseLathe = new THREE.LatheGeometry(colBasePts, 24);
  columnBaseLathe.computeVertexNormals();

  // Indo-Saracenic Bell Column Capital (24-seg smooth)
  const colCapPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.052, 0.0),
    new THREE.Vector2(0.066, 0.02),
    new THREE.Vector2(0.058, 0.045),
    new THREE.Vector2(0.078, 0.085),
    new THREE.Vector2(0.102, 0.115),
    new THREE.Vector2(0.105, 0.136),
    new THREE.Vector2(0.001, 0.136),
  ];
  const columnCapLathe = new THREE.LatheGeometry(colCapPts, 24);
  columnCapLathe.computeVertexNormals();

  // 3. Kalasha Lotus Dome Finial (24-seg smooth)
  const kalashaPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.13, 0.0),
    new THREE.Vector2(0.085, 0.03),
    new THREE.Vector2(0.052, 0.055),
    new THREE.Vector2(0.092, 0.105),
    new THREE.Vector2(0.085, 0.145),
    new THREE.Vector2(0.038, 0.175),
    new THREE.Vector2(0.06, 0.21),
    new THREE.Vector2(0.034, 0.245),
    new THREE.Vector2(0.016, 0.30),
    new THREE.Vector2(0.001, 0.37),
  ];
  const kalashaLathe = new THREE.LatheGeometry(kalashaPts, 24);
  kalashaLathe.computeVertexNormals();

  // 4. S-Scroll Bracket Brace for Coach Lanterns
  const braceCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02, 0.0, 0),
    new THREE.Vector3(0.11, 0.03, 0),
    new THREE.Vector3(0.19, 0.14, 0),
    new THREE.Vector3(0.28, 0.25, 0),
    new THREE.Vector3(0.39, 0.28, 0),
  ]);
  const bracketBraceTube = new THREE.TubeGeometry(braceCurve, 24, 0.015, 8, false);

  // 5. Overthrow Arch Spiral Volute Scroll (local (0,0,0) on top of upper arch chord; foot welded at x=-0.23, eye centered at (0.065, 0.072))
  const voluteCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.23, -0.02, 0),
    new THREE.Vector3(-0.2, 0.072, 0),
    new THREE.Vector3(-0.085, 0.155, 0),
    new THREE.Vector3(0.058, 0.168, 0),
    new THREE.Vector3(0.162, 0.112, 0),
    new THREE.Vector3(0.158, 0.024, 0),
    new THREE.Vector3(0.095, 0.002, 0),
    new THREE.Vector3(0.028, 0.034, 0),
    new THREE.Vector3(0.04, 0.092, 0),
    new THREE.Vector3(0.092, 0.088, 0),
    new THREE.Vector3(0.076, 0.062, 0),
  ]);
  const overthrowVoluteTube = new THREE.TubeGeometry(voluteCurve, 36, 0.016, 8, false);

  return {
    urnLathe,
    urnLidLathe,
    urnFinialLathe,
    urnHandleTube,
    columnBaseLathe,
    columnCapLathe,
    kalashaLathe,
    bracketBraceTube,
    overthrowVoluteTube,
  };
}

/**
 * Ornate Forged Wrought-Iron & Brass Wall-Mounted Coach Bracket Lantern (for Gatehouse Pylons).
 */
function buildCoachBracketLantern(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  sideSign: -1 | 1,
  fm: FenceMaterials,
  geo: FenceGeoCache,
): void {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  if (sideSign === 1) {
    g.rotation.y = Math.PI;
  }

  // 1. Cast-Iron Escutcheon Wall Plate + Brass Bezel & Stud Rivets
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.48, 0.17), fm.wroughtIron);
  plate.position.set(0.02, -0.08, 0);
  const plateInner = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.36, 0.105), fm.brass);
  plateInner.position.set(0.022, -0.08, 0);
  markNonCollidable(plate);
  markNonCollidable(plateInner);
  g.add(plate, plateInner);

  for (const [ry, rz] of [
    [0.11, -0.058],
    [0.11, 0.058],
    [-0.27, -0.058],
    [-0.27, 0.058],
  ]) {
    const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 8), fm.brass);
    rivet.position.set(0.048, ry, rz);
    markNonCollidable(rivet);
    g.add(rivet);
  }

  // 2. Upper Cantilever Arm + Brass Collar + Curled Tip Volute + Lower S-Scroll Brace
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.042, 0.046), fm.wroughtIron);
  arm.position.set(0.24, 0.06, 0);
  const armClamp = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.064, 0.066), fm.brass);
  armClamp.position.set(0.32, 0.06, 0);
  const tipCurl = new THREE.Mesh(
    new THREE.TorusGeometry(0.048, 0.013, 8, 22, Math.PI * 1.45),
    fm.wroughtIron,
  );
  tipCurl.position.set(0.47, 0.10, 0);
  const tipBall = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), fm.brass);
  tipBall.position.set(0.47 + Math.cos(Math.PI * 1.45) * 0.048, 0.10 + Math.sin(Math.PI * 1.45) * 0.048, 0);
  const brace = new THREE.Mesh(geo.bracketBraceTube, fm.wroughtIron);
  brace.position.set(0.02, -0.24, 0);
  const scrollRing = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.012, 8, 24), fm.wroughtIron);
  scrollRing.position.set(0.14, -0.04, 0);
  const scrollBoss = new THREE.Mesh(new THREE.SphereGeometry(0.019, 10, 8), fm.brass);
  scrollBoss.position.set(0.14, -0.04, 0);

  for (const m of [arm, armClamp, tipCurl, tipBall, brace, scrollRing, scrollBoss]) markNonCollidable(m);
  g.add(arm, armClamp, tipCurl, tipBall, brace, scrollRing, scrollBoss);

  // 3. Forged Hanging Swivel Shackle & Bell Suspension Loop
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.009, 8, 18), fm.brass);
  shackle.position.set(0.38, 0.015, 0);
  const chainLink = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.008, 8, 18), fm.wroughtIron);
  chainLink.rotation.y = Math.PI / 2;
  chainLink.position.set(0.38, -0.028, 0);
  const hangRing = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.009, 8, 18), fm.brass);
  hangRing.position.set(0.38, -0.065, 0);
  for (const m of [shackle, chainLink, hangRing]) markNonCollidable(m);
  g.add(shackle, chainLink, hangRing);

  // 4. Glazed Hexagonal Coach Lantern Body suspended cleanly below ring
  const lanternAnchor = new THREE.Group();
  lanternAnchor.position.set(0.38, -0.63, 0);
  buildDetailedHexLanternCage(lanternAnchor, 0, 0.142, 0.28, 6, asLanternMaterials(fm), {
    hangingDrop: true,
    lightIntensityScale: 2.35,
    lightDistance: 17,
  });
  g.add(lanternAnchor);

  parent.add(g);
}

/**
 * Tall Heritage Pier Lantern with stepped slate socle, 4 forged scroll claw feet,
 * turned fluted brass pedestal, and full 6-sided glazed lantern cage.
 */
function buildHeritagePierLantern(
  parent: THREE.Group,
  x: number,
  baseY: number,
  z: number,
  scale: number,
  fm: FenceMaterials,
): void {
  const g = new THREE.Group();
  g.position.set(x, baseY, z);
  g.scale.setScalar(scale);

  // Stepped octagonal slate & carved limestone pedestal
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.08, 16), fm.slate);
  plinth.position.y = 0.04;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.07, 24), fm.wroughtIron);
  collar.position.y = 0.115;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.125, 0.18, 24), fm.brass);
  neck.position.y = 0.235;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.015, 10, 24), fm.wroughtIron);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.22;
  markNonCollidable(ring);
  g.add(plinth, collar, neck, ring);

  // 4 diagonal forged claw scrolls gripping the pedestal
  for (let i = 0; i < 4; i++) {
    const clawGroup = new THREE.Group();
    clawGroup.rotation.y = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const claw = new THREE.Mesh(
      new THREE.TorusGeometry(0.068, 0.013, 8, 20, Math.PI * 0.92),
      fm.wroughtIron,
    );
    claw.position.set(0.13, 0.145, 0);
    claw.rotation.z = -0.3;
    const clawBoss = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), fm.brass);
    clawBoss.position.set(0.185, 0.13, 0);
    markNonCollidable(claw);
    markNonCollidable(clawBoss);
    clawGroup.add(claw, clawBoss);
    g.add(clawGroup);
  }

  buildDetailedHexLanternCage(g, 0.32, 0.18, 0.35, 6, asLanternMaterials(fm), {
    hangingDrop: false,
    lightIntensityScale: 2.35,
    lightDistance: 18,
  });
  parent.add(g);
}

/**
 * Museum-Grade Lathe-Turned Classical Gadrooned Limestone & Brushed-Brass Urn Finial.
 */
function buildFlutedUrnFinial(
  parent: THREE.Group,
  x: number,
  baseY: number,
  z: number,
  fm: FenceMaterials,
  geo: FenceGeoCache,
): void {
  const g = new THREE.Group();
  g.position.set(x, baseY, z);

  // Stepped slate & carved limestone socle (no brick seams)
  const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.065, 0.42), fm.slate);
  s1.position.y = 0.032;
  const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.195, 0.055, 24), fm.carvedLimestone);
  s2.position.y = 0.09;
  g.add(s1, s2);

  // Turned amphora urn body + domed lid + brass finial
  const body = new THREE.Mesh(geo.urnLathe, fm.carvedLimestone);
  body.position.y = 0.115;
  body.castShadow = true;

  const lid = new THREE.Mesh(geo.urnLidLathe, fm.carvedLimestone);
  lid.position.y = 0.55;

  const finial = new THREE.Mesh(geo.urnFinialLathe, fm.brass);
  finial.position.y = 0.662;
  markNonCollidable(finial);
  g.add(body, lid, finial);

  // 12 sculpted vertical gadrooned fluting ribs around lower belly
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const flute = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.105, 6, 10), fm.carvedLimestone);
    flute.position.set(Math.cos(a) * 0.165, 0.345, Math.sin(a) * 0.165);
    flute.rotation.y = -a;
    flute.rotation.z = 0.22;
    markNonCollidable(flute);
    g.add(flute);
  }

  // Ornate brass waist collar, rim ring & embossed studs
  const waistBand = new THREE.Mesh(new THREE.TorusGeometry(0.188, 0.016, 10, 28), fm.brass);
  waistBand.rotation.x = Math.PI / 2;
  waistBand.position.y = 0.382;
  const neckBand = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.013, 10, 24), fm.brass);
  neckBand.rotation.x = Math.PI / 2;
  neckBand.position.y = 0.495;
  const rimBand = new THREE.Mesh(new THREE.TorusGeometry(0.166, 0.012, 10, 24), fm.brass);
  rimBand.rotation.x = Math.PI / 2;
  rimBand.position.y = 0.55;
  for (const m of [waistBand, neckBand, rimBand]) markNonCollidable(m);
  g.add(waistBand, neckBand, rimBand);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const stud = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), fm.brass);
    stud.position.set(Math.cos(a) * 0.198, 0.382, Math.sin(a) * 0.198);
    markNonCollidable(stud);
    g.add(stud);
  }

  // Twin graceful S-scroll forged brass ear handles on left & right sides
  for (const side of [-1, 1] as const) {
    const handle = new THREE.Mesh(geo.urnHandleTube, fm.brass);
    handle.position.y = 0.115;
    if (side === -1) handle.rotation.y = Math.PI;
    markNonCollidable(handle);
    g.add(handle);
  }

  parent.add(g);
}

/**
 * Shared Sculpted Indo-Saracenic Chhatri Cupola Crown for Corner Bastions & Gatehouse Pylons.
 */
function buildIndoSaracenicChhatri(
  parent: THREE.Group,
  baseY: number,
  colOffset: number,
  colHeight: number,
  domeRadius: number,
  fm: FenceMaterials,
  geo: FenceGeoCache,
): void {
  const chhatri = new THREE.Group();
  chhatri.position.y = baseY;

  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(colOffset * 2.85, 0.08, colOffset * 2.85),
    fm.slate,
  );
  deck.position.y = 0.04;
  chhatri.add(deck);

  // 4 Carved Columns with slate plinths, smooth Attic bases, brass mid-rings, and bell capitals
  const shaftH = colHeight - 0.24;
  for (const cx of [-colOffset, colOffset]) {
    for (const cz of [-colOffset, colOffset]) {
      const colG = new THREE.Group();
      colG.position.set(cx, 0.08, cz);

      const sqBase = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.18), fm.slate);
      sqBase.position.y = 0.022;
      const attic = new THREE.Mesh(geo.columnBaseLathe, fm.carvedLimestone);
      attic.scale.setScalar(0.88);
      attic.position.y = 0.04;

      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.056, 0.064, shaftH, 20),
        fm.carvedLimestone,
      );
      shaft.position.y = 0.14 + shaftH * 0.5;
      shaft.castShadow = true;

      const brassRing = new THREE.Mesh(new THREE.TorusGeometry(0.063, 0.011, 8, 20), fm.brass);
      brassRing.rotation.x = Math.PI / 2;
      brassRing.position.y = 0.14 + shaftH * 0.48;
      markNonCollidable(brassRing);

      const cap = new THREE.Mesh(geo.columnCapLathe, fm.carvedLimestone);
      cap.scale.setScalar(0.95);
      cap.position.y = 0.13 + shaftH;

      const abacus = new THREE.Mesh(new THREE.BoxGeometry(0.195, 0.044, 0.195), fm.carvedLimestone);
      abacus.position.y = 0.278 + shaftH;

      colG.add(sqBase, attic, shaft, brassRing, cap, abacus);
      chhatri.add(colG);

      // Corner mini-dome finial atop eave above each column
      const miniDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.072, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
        fm.verdigris,
      );
      miniDome.position.set(cx, 0.18 + colHeight + 0.09, cz);
      const miniTip = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.095, 16), fm.brass);
      miniTip.position.set(cx, 0.18 + colHeight + 0.205, cz);
      markNonCollidable(miniTip);
      chhatri.add(miniDome, miniTip);
    }
  }

  // Smooth Curved Cusped Arches + Brass Keystones between columns on all 4 faces
  const archSpan = colOffset * 2 - 0.12;
  const archBaseY = 0.14 + shaftH - 0.01;
  const archPts: THREE.Vector3[] = [];
  for (let k = 0; k <= 12; k++) {
    const t = k / 12 - 0.5;
    archPts.push(new THREE.Vector3(t * archSpan, Math.cos(t * Math.PI) * 0.115, 0));
  }
  const archTubeGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archPts), 20, 0.036, 10, false);

  for (let s = 0; s < 4; s++) {
    const face = new THREE.Group();
    face.rotation.y = (s * Math.PI) / 2;
    face.position.set(
      s === 1 ? colOffset : s === 3 ? -colOffset : 0,
      archBaseY,
      s === 0 ? colOffset : s === 2 ? -colOffset : 0,
    );

    const archRibbon = new THREE.Mesh(archTubeGeo, fm.carvedLimestone);
    markNonCollidable(archRibbon);
    const keystone = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.105, 16), fm.brass);
    keystone.rotation.x = Math.PI / 2;
    keystone.position.set(0, 0.115, 0);
    markNonCollidable(keystone);
    face.add(archRibbon, keystone);
    chhatri.add(face);
  }

  // Projecting Octagonal Stone Chajja Eave + 12 Underside Corbel Brackets
  const eaveY = 0.18 + colHeight;
  const eave = new THREE.Mesh(
    new THREE.CylinderGeometry(domeRadius + 0.13, domeRadius + 0.21, 0.085, 8),
    fm.carvedLimestone,
  );
  eave.position.y = eaveY;
  eave.castShadow = true;
  chhatri.add(eave);

  for (let b = 0; b < 12; b++) {
    const a = (b / 12) * Math.PI * 2;
    const brk = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.12), fm.slate);
    brk.position.set(Math.sin(a) * (domeRadius + 0.06), eaveY - 0.055, Math.cos(a) * (domeRadius + 0.06));
    brk.rotation.y = a;
    markNonCollidable(brk);
    chhatri.add(brk);
  }

  // Ornate Interior 8-Sided Beacon Lantern
  const interiorPed = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.19, 0.10, 16),
    fm.slate,
  );
  interiorPed.position.y = 0.13;
  chhatri.add(interiorPed);
  buildDetailedHexLanternCage(chhatri, 0.18, 0.155, 0.30, 8, asLanternMaterials(fm), {
    hangingDrop: false,
    lightIntensityScale: 1.85,
    lightDistance: 14,
  });

  // Ribbed Verdigris-Copper Lotus Dome & Brass Kalasha Spire
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(domeRadius, domeRadius + 0.025, 0.12, 24),
    fm.slate,
  );
  drum.position.y = eaveY + 0.095;

  const padmaCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(domeRadius + 0.015, domeRadius - 0.02, 0.05, 24),
    fm.brass,
  );
  padmaCollar.position.y = eaveY + 0.165;

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(domeRadius, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
    fm.verdigris,
  );
  dome.position.y = eaveY + 0.18;
  dome.castShadow = true;

  for (let r = 0; r < 8; r++) {
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(domeRadius + 0.006, 0.012, 8, 22, Math.PI * 0.5),
      fm.brass,
    );
    rib.position.y = eaveY + 0.18;
    rib.rotation.y = (r / 8) * Math.PI * 2;
    markNonCollidable(rib);
    chhatri.add(rib);
  }

  const kalasha = new THREE.Mesh(geo.kalashaLathe, fm.brass);
  kalasha.position.y = eaveY + 0.18 + domeRadius - 0.02;
  markNonCollidable(kalasha);

  chhatri.add(drum, padmaCollar, dome, kalasha);
  parent.add(chhatri);
}

/**
 * Intermediate Architectural Masonry Pier (~2.13m stone + ornate lantern OR fluted urn finial)
 */
function buildIntermediatePier(
  parent: THREE.Group,
  x: number,
  z: number,
  hasLantern: boolean,
  fm: FenceMaterials,
  geo: FenceGeoCache,
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.20, 0.86), fm.slate);
  s1.position.y = 0.09;
  s1.castShadow = true;
  s1.receiveShadow = true;

  const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.11, 0.75), fm.carvedLimestone);
  s2.position.y = 0.245;
  s2.castShadow = true;
  s2.receiveShadow = true;

  const core = new THREE.Mesh(new THREE.BoxGeometry(0.60, 1.52, 0.60), fm.limestone);
  core.position.y = 1.04;
  core.castShadow = true;
  core.receiveShadow = true;

  const brickPanelX = new THREE.Mesh(new THREE.BoxGeometry(0.63, 1.08, 0.36), fm.claretBrick);
  brickPanelX.position.y = 1.06;
  const brickPanelZ = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.08, 0.63), fm.claretBrick);
  brickPanelZ.position.y = 1.06;

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.085, 0.72), fm.slate);
  belt.position.y = 0.68;

  for (const cx of [-0.24, 0.24]) {
    for (const cz of [-0.24, 0.24]) {
      const quoin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.50, 0.18), fm.limestone);
      quoin.position.set(cx, 1.04, cz);
      quoin.castShadow = true;
      g.add(quoin);
    }
  }

  for (const [fx, fz, ry] of [
    [0, 0.325, 0],
    [0, -0.325, 0],
    [0.325, 0, Math.PI / 2],
    [-0.325, 0, Math.PI / 2],
  ] as Array<[number, number, number]>) {
    const rosette = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.068, 0.026, 20), fm.brass);
    rosette.rotation.x = Math.PI / 2;
    rosette.rotation.z = ry;
    rosette.position.set(fx, 1.24, fz);
    const rosetteBoss = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), fm.wroughtIron);
    rosetteBoss.position.set(
      fx + (ry === 0 ? 0 : Math.sign(fx) * 0.014),
      1.24,
      fz + (ry === 0 ? Math.sign(fz) * 0.014 : 0),
    );
    markNonCollidable(rosette);
    markNonCollidable(rosetteBoss);
    g.add(rosette, rosetteBoss);
  }

  // Entablature Necking, Sculpted Stepped Dentils & Carved Molded Cornice Cap
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.08, 0.70), fm.slate);
  neck.position.y = 1.82;

  for (const d of [-0.21, 0, 0.21]) {
    const dx = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.048, 0.77), fm.carvedLimestone);
    dx.position.set(d, 1.852, 0);
    const dxLip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.02, 0.80), fm.carvedLimestone);
    dxLip.position.set(d, 1.882, 0);
    const dz = new THREE.Mesh(new THREE.BoxGeometry(0.77, 0.048, 0.075), fm.carvedLimestone);
    dz.position.set(0, 1.852, d);
    const dzLip = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.02, 0.09), fm.carvedLimestone);
    dzLip.position.set(0, 1.882, d);
    for (const m of [dx, dxLip, dz, dzLip]) markNonCollidable(m);
    g.add(dx, dxLip, dz, dzLip);
  }

  const cornice1 = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.085, 0.84), fm.carvedLimestone);
  cornice1.position.y = 1.915;
  cornice1.castShadow = true;
  const cornice2 = new THREE.Mesh(new THREE.BoxGeometry(0.91, 0.068, 0.91), fm.carvedLimestone);
  cornice2.position.y = 1.99;
  cornice2.castShadow = true;
  const pyramidCap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.58, 0.11, 4), fm.slate);
  pyramidCap.rotation.y = Math.PI / 4;
  pyramidCap.position.y = 2.075;

  g.add(s1, s2, core, brickPanelX, brickPanelZ, belt, neck, cornice1, cornice2, pyramidCap);

  if (hasLantern) {
    buildHeritagePierLantern(g, 0, 2.13, 0, 0.94, fm);
  } else {
    buildFlutedUrnFinial(g, 0, 2.13, 0, fm, geo);
  }

  parent.add(g);
}

/**
 * Grand Corner Bastion Pier with quadruple corner pilasters, recessed claret brick panels,
 * brass heraldic rosettes, and a sculpted Indo-Saracenic Verdigris Chhatri Pavilion.
 */
function buildCornerBastion(
  parent: THREE.Group,
  x: number,
  z: number,
  fm: FenceMaterials,
  geo: FenceGeoCache,
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const b1 = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.22, 1.32), fm.slate);
  b1.position.y = 0.10;
  b1.castShadow = true;
  b1.receiveShadow = true;

  const b2 = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.14, 1.16), fm.carvedLimestone);
  b2.position.y = 0.28;
  b2.castShadow = true;
  b2.receiveShadow = true;

  const dado = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.44, 1.04), fm.limestone);
  dado.position.y = 0.57;
  dado.castShadow = true;

  const dadoBelt = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.09, 1.12), fm.slate);
  dadoBelt.position.y = 0.835;

  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.58, 0.92), fm.limestone);
  shaft.position.y = 1.65;
  shaft.castShadow = true;
  shaft.receiveShadow = true;

  const brickX = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.24, 0.56), fm.claretBrick);
  brickX.position.y = 1.65;
  const brickZ = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.24, 0.96), fm.claretBrick);
  brickZ.position.y = 1.65;

  for (const cx of [-0.38, 0.38]) {
    for (const cz of [-0.38, 0.38]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.56, 0.24), fm.limestone);
      pil.position.set(cx, 1.65, cz);
      pil.castShadow = true;
      g.add(pil);
    }
  }

  for (const [fx, fz, rot] of [
    [0, 0.50, 0],
    [0, -0.50, 0],
    [0.50, 0, Math.PI / 2],
    [-0.50, 0, Math.PI / 2],
  ] as Array<[number, number, number]>) {
    const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.145, 0.038, 24), fm.brass);
    crest.rotation.x = Math.PI / 2;
    crest.rotation.z = rot;
    crest.position.set(fx, 1.72, fz);
    const crestCenter = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), fm.wroughtIron);
    crestCenter.position.set(
      fx + (rot === 0 ? 0 : Math.sign(fx) * 0.018),
      1.72,
      fz + (rot === 0 ? Math.sign(fz) * 0.018 : 0),
    );
    markNonCollidable(crest);
    markNonCollidable(crestCenter);
    g.add(crest, crestCenter);
  }

  const architrave = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.11, 1.04), fm.slate);
  architrave.position.y = 2.475;
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.11, 1.18), fm.carvedLimestone);
  cornice.position.y = 2.585;
  cornice.castShadow = true;
  const crown = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.08, 1.24), fm.carvedLimestone);
  crown.position.y = 2.68;
  crown.castShadow = true;

  g.add(b1, b2, dado, dadoBelt, shaft, brickX, brickZ, architrave, cornice, crown);
  buildIndoSaracenicChhatri(g, 2.72, 0.34, 0.68, 0.42, fm, geo);

  parent.add(g);
}

/**
 * Single hyper-detailed Fence Bay spanning `bayClearSpan` along local X (`y = 0` at plazaTopY).
 */
function buildDetailedFenceBay(
  parent: THREE.Group,
  centerX: number,
  centerZ: number,
  rotY: number,
  bayClearSpan: number,
  fm: FenceMaterials,
): void {
  const bay = new THREE.Group();
  bay.position.set(centerX, 0, centerZ);
  bay.rotation.y = rotY;

  const masonryLen = bayClearSpan + 0.08;
  const lMats = asLanternMaterials(fm);

  // 1. Multi-Course Stepped Dwarf Plinth Wall with Beveled Dentils & Framed Brick Coffers
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(masonryLen, 0.18, 0.58), fm.slate);
  plinth.position.y = 0.08;
  plinth.castShadow = true;
  plinth.receiveShadow = true;

  const baseMolding = new THREE.Mesh(new THREE.BoxGeometry(masonryLen, 0.08, 0.51), fm.carvedLimestone);
  baseMolding.position.y = 0.21;
  baseMolding.receiveShadow = true;

  const brickWall = new THREE.Mesh(new THREE.BoxGeometry(masonryLen, 0.40, 0.38), fm.claretBrick);
  brickWall.position.y = 0.45;
  brickWall.castShadow = true;
  brickWall.receiveShadow = true;

  for (const sx of [-masonryLen * 0.46, 0, masonryLen * 0.46]) {
    const stile = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.40, 0.43), fm.carvedLimestone);
    stile.position.set(sx, 0.45, 0);
    stile.receiveShadow = true;
    bay.add(stile);
  }
  for (const rx of [-masonryLen * 0.23, masonryLen * 0.23]) {
    for (const rz of [-0.205, 0.205]) {
      const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.068, 0.025, 20), fm.brass);
      stud.rotation.x = Math.PI / 2;
      stud.position.set(rx, 0.45, rz);
      const studCenter = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), fm.wroughtIron);
      studCenter.position.set(rx, 0.45, rz + Math.sign(rz) * 0.012);
      markNonCollidable(stud);
      markNonCollidable(studCenter);
      bay.add(stud, studCenter);
    }
  }

  // Stepped carved limestone dentil corbel blocks beneath overhanging coping
  const dentilCount = 10;
  for (let d = 0; d < dentilCount; d++) {
    const dx = -masonryLen * 0.44 + (d / (dentilCount - 1)) * (masonryLen * 0.88);
    const dentil = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.048, 0.49), fm.carvedLimestone);
    dentil.position.set(dx, 0.632, 0);
    const dentilCap = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.02, 0.52), fm.carvedLimestone);
    dentilCap.position.set(dx, 0.66, 0);
    markNonCollidable(dentil);
    markNonCollidable(dentilCap);
    bay.add(dentil, dentilCap);
  }

  const coping = new THREE.Mesh(new THREE.BoxGeometry(masonryLen, 0.085, 0.58), fm.carvedLimestone);
  coping.position.y = 0.695;
  coping.castShadow = true;
  coping.receiveShadow = true;

  const saddleCap = new THREE.Mesh(new THREE.BoxGeometry(masonryLen, 0.045, 0.45), fm.carvedLimestone);
  saddleCap.position.y = 0.762;
  saddleCap.receiveShadow = true;

  bay.add(plinth, baseMolding, brickWall, coping, saddleCap);

  // 2. Forged Wrought-Iron & Brass Palisade Grille (0.78m to 2.38m)
  const railSpan = bayClearSpan + 0.04;
  const shoeBar = new THREE.Mesh(new THREE.BoxGeometry(railSpan, 0.048, 0.068), fm.wroughtIron);
  shoeBar.position.y = 0.805;

  const dogRail = new THREE.Mesh(new THREE.BoxGeometry(railSpan, 0.042, 0.052), fm.wroughtIron);
  dogRail.position.y = 1.04;

  const friezeBottomRail = new THREE.Mesh(new THREE.BoxGeometry(railSpan, 0.046, 0.056), fm.wroughtIron);
  friezeBottomRail.position.y = 1.66;

  const friezeTopRail = new THREE.Mesh(new THREE.BoxGeometry(railSpan, 0.052, 0.064), fm.wroughtIron);
  friezeTopRail.position.y = 1.88;
  friezeTopRail.castShadow = true;

  bay.add(shoeBar, dogRail, friezeBottomRail, friezeTopRail);

  for (const ax of [-railSpan * 0.36, 0, railSpan * 0.36]) {
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.045, 0.15), fm.wroughtIron);
    shoe.position.set(ax, 0.79, 0);
    markNonCollidable(shoe);
    bay.add(shoe);
  }

  const picketCount = 21;
  const pitch = bayClearSpan / (picketCount + 1);
  const startX = -bayClearSpan * 0.5 + pitch;

  const mainShaftGeo = new THREE.BoxGeometry(0.032, 1.22, 0.032);
  const stdShaftGeo = new THREE.BoxGeometry(0.046, 1.38, 0.046);
  const collarGeo = new THREE.BoxGeometry(0.056, 0.052, 0.056);

  // Smooth concentric frieze rings (16-seg iron + 14-seg brass rosette)
  const ringFriezeGeo = new THREE.TorusGeometry(0.084, 0.014, 6, 16);
  const innerFriezeGeo = new THREE.TorusGeometry(0.046, 0.010, 6, 14);
  const midRingGeo = new THREE.TorusGeometry(0.038, 0.011, 6, 14);
  midRingGeo.rotateX(Math.PI / 2);
  const nibbleGeo = new THREE.BoxGeometry(0.016, 0.052, 0.016);
  const rivetGeo = new THREE.SphereGeometry(0.021, 7, 5);
  const centerStudGeo = new THREE.SphereGeometry(0.016, 7, 5);

  const medallions: Array<[number, number]> = [
    [0, 1.0],
    [-5 * pitch, 0.72],
    [5 * pitch, 0.72],
  ];

  for (let i = 0; i < picketCount; i++) {
    const px = startX + i * pitch;
    const isStandard = i % 5 === 0;
    const hasMedallionOnPicket = i === 5 || i === 10 || i === 15;

    const shaft = new THREE.Mesh(isStandard ? stdShaftGeo : mainShaftGeo, fm.wroughtIron);
    shaft.position.set(px, isStandard ? 1.50 : 1.42, 0);
    shaft.castShadow = isStandard;
    markNonCollidable(shaft);
    bay.add(shaft);

    for (const cy of [1.04, 1.66, 1.88]) {
      const col = new THREE.Mesh(collarGeo, fm.wroughtIron);
      col.position.set(px, cy, 0);
      markNonCollidable(col);
      bay.add(col);
    }

    if (isStandard && !hasMedallionOnPicket) {
      const midRing = new THREE.Mesh(midRingGeo, fm.brass);
      midRing.position.set(px, 1.35, 0);
      markNonCollidable(midRing);
      bay.add(midRing);
    }

    const tipBaseY = isStandard ? 2.19 : 2.03;
    buildForgedSpearFinial(
      bay,
      px,
      tipBaseY,
      0,
      isStandard ? 1.25 : 0.92,
      lMats,
      isStandard,
    );
  }

  // Lower Dog-Bars + Smooth Concentric Upper Frieze Rosettes
  const dogShaftGeo = new THREE.BoxGeometry(0.022, 0.36, 0.022);
  const shortDogShaftGeo = new THREE.BoxGeometry(0.022, 0.24, 0.022);

  for (let i = 0; i <= picketCount; i++) {
    const gapX = -bayClearSpan * 0.5 + (i + 0.5) * pitch;

    const ring = new THREE.Mesh(ringFriezeGeo, fm.wroughtIron);
    ring.position.set(gapX, 1.77, 0);
    markNonCollidable(ring);
    bay.add(ring);

    // Top/bottom forged radial clasp nibs connecting ring cleanly to upper/lower frieze rails
    for (const sy of [-1, 1]) {
      const nib = new THREE.Mesh(nibbleGeo, fm.wroughtIron);
      nib.position.set(gapX, 1.77 + sy * 0.092, 0);
      markNonCollidable(nib);
      bay.add(nib);
    }

    if (i % 2 === 0) {
      const inner = new THREE.Mesh(innerFriezeGeo, fm.brass);
      inner.position.set(gapX, 1.77, 0);
      const rivet = new THREE.Mesh(rivetGeo, fm.brass);
      rivet.position.set(gapX, 1.77, 0);
      markNonCollidable(inner);
      markNonCollidable(rivet);
      bay.add(inner, rivet);
    } else {
      const centerStud = new THREE.Mesh(centerStudGeo, fm.wroughtIron);
      centerStud.position.set(gapX, 1.77, 0);
      markNonCollidable(centerStud);
      bay.add(centerStud);
    }

    if (i > 0 && i < picketCount) {
      const nearMedallion = medallions.some(([mx, sc]) => Math.abs(gapX - mx) < 0.57 * sc);
      if (nearMedallion) {
        const shortDog = new THREE.Mesh(shortDogShaftGeo, fm.wroughtIron);
        shortDog.position.set(gapX, 0.93, 0);
        markNonCollidable(shortDog);
        bay.add(shortDog);
      } else {
        const dog = new THREE.Mesh(dogShaftGeo, fm.wroughtIron);
        dog.position.set(gapX, 0.99, 0);
        markNonCollidable(dog);
        bay.add(dog);
        buildForgedSpearFinial(bay, gapX, 1.165, 0, 0.65, lMats, false);
      }
    }
  }

  // Central & Quarter Symmetrical Scrollwork Lotus Medallions aligned cleanly on standard pickets
  for (const [mx, sc] of medallions) {
    buildScrollworkMedallion(bay, mx, 1.35, 0, sc, lMats, true);
  }

  parent.add(bay);
}

/**
 * Hinged wrought-iron & brass double carriage gate leaf mounted inside each gatehouse pylon,
 * swung ~86° inward along the walkway border so the 7.6m gateway remains 100% open & walkable.
 */
function buildOpenGateLeaf(
  parent: THREE.Group,
  hingeX: number,
  sideSign: -1 | 1,
  fm: FenceMaterials,
): void {
  const leaf = new THREE.Group();
  leaf.position.set(hingeX, 0.14, -0.05);
  leaf.rotation.y = sideSign === -1 ? Math.PI * 0.48 : -Math.PI * 0.48;

  const lMats = asLanternMaterials(fm);
  const w = 2.08;
  const dir = -sideSign;
  const midX = dir * (w * 0.5);

  // Pintle & Gudgeon Strap Hinges with Brass Hinge Pins & Bolts
  for (const hy of [0.35, 1.55]) {
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.11, 20), fm.brass);
    hinge.position.set(0, hy, 0);
    const hingePin = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), fm.brass);
    hingePin.position.set(0, hy + 0.06, 0);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.058, 0.088), fm.wroughtIron);
    strap.position.set(dir * 0.16, hy, 0);
    const strapBolt = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), fm.brass);
    strapBolt.position.set(dir * 0.24, hy, 0.045);
    const strapBoltBack = strapBolt.clone();
    strapBoltBack.position.z = -0.045;
    for (const m of [hinge, hingePin, strap, strapBolt, strapBoltBack]) markNonCollidable(m);
    leaf.add(hinge, hingePin, strap, strapBolt, strapBoltBack);
  }

  const heelStile = new THREE.Mesh(new THREE.BoxGeometry(0.075, 2.04, 0.075), fm.wroughtIron);
  heelStile.position.set(dir * 0.04, 1.02, 0);
  const slamStile = new THREE.Mesh(new THREE.BoxGeometry(0.068, 2.26, 0.068), fm.wroughtIron);
  slamStile.position.set(dir * (w - 0.04), 1.13, 0);

  // Detailed Twin-Panel Riveted Kick Plate with Central Mullion & Brass Moulding
  const kickPlate = new THREE.Mesh(new THREE.BoxGeometry(w, 0.36, 0.042), fm.wroughtIron);
  kickPlate.position.set(midX, 0.22, 0);
  const kickCenterStile = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.37, 0.058), fm.wroughtIron);
  kickCenterStile.position.set(midX, 0.22, 0);
  leaf.add(kickCenterStile);
  markNonCollidable(kickCenterStile);

  for (const px of [dir * (w * 0.26), dir * (w * 0.74)]) {
    const brassFrame = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.23, 0.05), fm.brass);
    brassFrame.position.set(px, 0.22, 0);
    const recessedPanel = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.17, 0.056), fm.slate);
    recessedPanel.position.set(px, 0.22, 0);
    const rosette = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.064, 20), fm.brass);
    rosette.rotation.x = Math.PI / 2;
    rosette.position.set(px, 0.22, 0);
    for (const m of [brassFrame, recessedPanel, rosette]) markNonCollidable(m);
    leaf.add(brassFrame, recessedPanel, rosette);
  }

  for (let r = 0; r < 9; r++) {
    const rx = dir * ((r + 0.5) / 9) * w;
    for (const rz of [-0.025, 0.025]) {
      const riv = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), fm.brass);
      riv.position.set(rx, 0.375, rz);
      markNonCollidable(riv);
      leaf.add(riv);
    }
  }

  for (const ry of [0.42, 1.08, 1.66, 1.88]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.048, 0.055), fm.wroughtIron);
    rail.position.set(midX, ry, 0);
    markNonCollidable(rail);
    leaf.add(rail);
  }

  // Swept Curved Top Arch Bar matching rising picket profile
  const topCurvePts: THREE.Vector3[] = [];
  for (let s = 0; s <= 14; s++) {
    const t = s / 14;
    const tx = dir * (0.04 + t * (w - 0.08));
    const ty = 1.92 + Math.sin(t * Math.PI * 0.5) * 0.28;
    topCurvePts.push(new THREE.Vector3(tx, ty, 0));
  }
  const sweptTopRail = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(topCurvePts), 24, 0.024, 8, false),
    fm.wroughtIron,
  );
  markNonCollidable(sweptTopRail);
  leaf.add(sweptTopRail);

  // Slam Stile Finial Spearhead + Sculpted Brass Mortise Lockbox & Drop Latch
  buildForgedSpearFinial(leaf, dir * (w - 0.04), 2.26, 0, 1.22, lMats, true);

  const lockBox = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.072), fm.wroughtIron);
  lockBox.position.set(dir * (w - 0.14), 1.08, 0);
  const lockEscutcheon = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.19, 0.082), fm.brass);
  lockEscutcheon.position.set(dir * (w - 0.14), 1.08, 0);
  const handleRing = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.011, 8, 20), fm.brass);
  handleRing.position.set(dir * (w - 0.14), 1.04, 0.052);
  const handleRingBack = handleRing.clone();
  handleRingBack.position.z = -0.052;
  for (const m of [lockBox, lockEscutcheon, handleRing, handleRingBack]) markNonCollidable(m);
  leaf.add(lockBox, lockEscutcheon, handleRing, handleRingBack);

  const gatePickets = 8;
  const collarGeo = new THREE.BoxGeometry(0.052, 0.048, 0.052);
  const friezeRingGeo = new THREE.TorusGeometry(0.076, 0.013, 10, 26);

  for (let i = 1; i <= gatePickets; i++) {
    const t = i / (gatePickets + 1);
    const px = dir * (t * w);
    const topH = 1.92 + Math.sin(t * Math.PI * 0.5) * 0.28;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.028, topH - 0.2, 0.028), fm.wroughtIron);
    bar.position.set(px, (topH + 0.2) * 0.5, 0);
    markNonCollidable(bar);
    leaf.add(bar);

    for (const cy of [1.08, 1.66, 1.88]) {
      const col = new THREE.Mesh(collarGeo, fm.wroughtIron);
      col.position.set(px, cy, 0);
      markNonCollidable(col);
      leaf.add(col);
    }

    buildForgedSpearFinial(leaf, px, topH, 0, 0.9, lMats, i % 2 === 0);

    // Smooth upper frieze rosettes between gate pickets
    if (i < gatePickets) {
      const gapX = dir * (((i + 0.5) / (gatePickets + 1)) * w);
      const rRing = new THREE.Mesh(friezeRingGeo, fm.wroughtIron);
      rRing.position.set(gapX, 1.77, 0);
      const rStud = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), fm.brass);
      rStud.position.set(gapX, 1.77, 0);
      markNonCollidable(rRing);
      markNonCollidable(rStud);
      leaf.add(rRing, rStud);
    }
  }

  // Symmetrical 4-Scroll Lotus Medallion centered cleanly on gate leaf (fixes lone `?` scroll!)
  buildScrollworkMedallion(leaf, midX, 1.37, 0, 0.88, lMats, true);

  for (const m of [heelStile, slamStile, kickPlate]) {
    markNonCollidable(m);
  }
  leaf.add(heelStile, slamStile, kickPlate);
  parent.add(leaf);
}

/**
 * Monumental Cardinal Entrance Gatehouse Portal at each of the 4 axial gates.
 */
function buildGatePortal(
  parent: THREE.Group,
  centerX: number,
  centerZ: number,
  rotY: number,
  gateHalfW: number,
  fm: FenceMaterials,
  geo: FenceGeoCache,
): void {
  const portal = new THREE.Group();
  portal.position.set(centerX, 0, centerZ);
  portal.rotation.y = rotY;

  const pylonOffset = gateHalfW + 0.62; // 4.42m from gate center -> clear 7.6m opening
  const lMats = asLanternMaterials(fm);

  for (const sideSign of [-1, 1] as const) {
    const px = sideSign * pylonOffset;
    const pGroup = new THREE.Group();
    pGroup.position.set(px, 0, 0);

    const f1 = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.22, 1.24), fm.slate);
    f1.position.y = 0.10;
    f1.castShadow = true;
    f1.receiveShadow = true;

    const f2 = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.14, 1.10), fm.carvedLimestone);
    f2.position.y = 0.28;
    f2.castShadow = true;

    const dado = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.46, 1.02), fm.limestone);
    dado.position.y = 0.58;
    dado.castShadow = true;

    const belt = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.09, 1.10), fm.slate);
    belt.position.y = 0.855;

    const shaftCore = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.20, 0.88), fm.limestone);
    shaftCore.position.y = 1.98;
    shaftCore.castShadow = true;
    shaftCore.receiveShadow = true;

    const brickX = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.76, 0.52), fm.claretBrick);
    brickX.position.y = 1.98;
    const brickZ = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.76, 0.92), fm.claretBrick);
    brickZ.position.y = 1.98;

    for (const cx of [-0.36, 0.36]) {
      for (const cz of [-0.36, 0.36]) {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.18, 0.22), fm.limestone);
        pil.position.set(cx, 1.98, cz);
        pil.castShadow = true;
        pGroup.add(pil);
      }
    }

    // Carved smooth limestone arch hood moldings over the claret-brick niches
    for (const [fx, fz, ry] of [
      [0, 0.47, 0],
      [0, -0.47, 0],
      [-sideSign * 0.47, 0, Math.PI / 2],
    ] as Array<[number, number, number]>) {
      const archHood = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.036, 10, 24, Math.PI),
        fm.carvedLimestone,
      );
      archHood.position.set(fx, 2.66, fz);
      archHood.rotation.y = ry;
      const key = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.11, 0.08), fm.brass);
      key.position.set(fx, 2.91, fz);
      key.rotation.y = ry;
      markNonCollidable(archHood);
      markNonCollidable(key);
      pGroup.add(archHood, key);
    }

    // Engraved Heritage Gatehouse Plaque on Front (+Z) Face
    const plaqueBacking = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.30, 0.05), fm.brass);
    plaqueBacking.position.set(0, 1.72, 0.475);
    const plaqueFace = new THREE.Mesh(new THREE.PlaneGeometry(0.60, 0.22), fm.gateCrestMat);
    plaqueFace.position.set(0, 1.72, 0.504);
    markNonCollidable(plaqueBacking);
    markNonCollidable(plaqueFace);
    pGroup.add(plaqueBacking, plaqueFace);

    // Molded Slate Frieze, Beveled Stone Dentils & Overhanging Cornice
    const frieze = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.12, 1.02), fm.slate);
    frieze.position.y = 3.12;
    for (const d of [-0.30, -0.10, 0.10, 0.30]) {
      const dx = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 1.08), fm.carvedLimestone);
      dx.position.set(d, 3.16, 0);
      const dz = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.06, 0.08), fm.carvedLimestone);
      dz.position.set(0, 3.16, d);
      markNonCollidable(dx);
      markNonCollidable(dz);
      pGroup.add(dx, dz);
    }

    const cornice = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.12, 1.18), fm.carvedLimestone);
    cornice.position.y = 3.24;
    cornice.castShadow = true;
    const crown = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.08, 1.24), fm.carvedLimestone);
    crown.position.y = 3.34;

    pGroup.add(f1, f2, dado, belt, shaftCore, brickX, brickZ, frieze, cornice, crown);

    buildIndoSaracenicChhatri(pGroup, 3.38, 0.33, 0.70, 0.42, fm, geo);
    buildCoachBracketLantern(pGroup, -sideSign * 0.45, 2.94, 0, sideSign, fm, geo);

    portal.add(pGroup);

    buildOpenGateLeaf(portal, sideSign * (pylonOffset - 0.58), sideSign, fm);
  }

  // High Ornamental Wrought-Iron & Brass Archway Overthrow (Silky-smooth continuous Tubes!)
  const archSpanHalf = pylonOffset - 0.50;
  const archY = (t: number) => 3.28 + Math.sin(t * Math.PI) * 1.48;

  const lowerPts: THREE.Vector3[] = [];
  const upperPts: THREE.Vector3[] = [];
  const trimPts: THREE.Vector3[] = [];
  const curveSamples = 32;
  for (let i = 0; i <= curveSamples; i++) {
    const t = i / curveSamples;
    const ax = -archSpanHalf + t * (archSpanHalf * 2);
    const ay = archY(t);
    lowerPts.push(new THREE.Vector3(ax, ay, 0));
    upperPts.push(new THREE.Vector3(ax, ay + 0.34, 0));
    trimPts.push(new THREE.Vector3(ax, ay + 0.048, 0));
  }

  const lowerArchChord = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lowerPts), 48, 0.036, 10, false),
    fm.wroughtIron,
  );
  const upperArchChord = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(upperPts), 48, 0.032, 10, false),
    fm.wroughtIron,
  );
  const brassArchBead = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trimPts), 48, 0.011, 8, false),
    fm.brass,
  );
  for (const m of [lowerArchChord, upperArchChord, brassArchBead]) markNonCollidable(m);
  portal.add(lowerArchChord, upperArchChord, brassArchBead);

  // Smooth Spandrel Rosette Rings (sized strictly inside the 0.34m arch band) + Welded Crest Scrolls & Finials
  const segments = 16;
  const spandrelRingGeo = new THREE.TorusGeometry(0.098, 0.013, 10, 24);
  const spandrelInnerGeo = new THREE.TorusGeometry(0.05, 0.0085, 8, 20);
  const spandrelNibGeo = new THREE.BoxGeometry(0.018, 0.056, 0.022);
  const scrollCollarGeo = new THREE.BoxGeometry(0.048, 0.048, 0.054);
  const scrollEyeStemGeo = new THREE.CylinderGeometry(0.011, 0.014, 0.082, 8);
  const crestFinialCollarGeo = new THREE.CylinderGeometry(0.032, 0.038, 0.036, 12);
  const crestFinialBaseGeo = new THREE.CylinderGeometry(0.016, 0.024, 0.06, 12);
  const crestFinialOrbGeo = new THREE.SphereGeometry(0.026, 12, 10);
  const crestFinialTipGeo = new THREE.ConeGeometry(0.018, 0.082, 14);

  for (let i = 0; i < segments; i++) {
    const t = (i + 0.5) / segments;
    const mx = -archSpanHalf + t * (archSpanHalf * 2);
    const my = archY(t);
    const dyDt = Math.cos(t * Math.PI) * Math.PI * 1.48;
    const dxDt = archSpanHalf * 2;
    const ang = Math.atan2(dyDt, dxDt);

    const spandrelRing = new THREE.Mesh(spandrelRingGeo, fm.wroughtIron);
    spandrelRing.position.set(mx, my + 0.17, 0);
    const spandrelInner = new THREE.Mesh(spandrelInnerGeo, fm.brass);
    spandrelInner.position.set(mx, my + 0.17, 0);
    const spandrelStud = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), fm.brass);
    spandrelStud.position.set(mx, my + 0.17, 0);
    for (const sy of [-1, 1]) {
      const nib = new THREE.Mesh(spandrelNibGeo, fm.wroughtIron);
      nib.position.set(mx, my + 0.17 + sy * 0.125, 0);
      markNonCollidable(nib);
      portal.add(nib);
    }
    for (const m of [spandrelRing, spandrelInner, spandrelStud]) markNonCollidable(m);
    portal.add(spandrelRing, spandrelInner, spandrelStud);

    // Welded S-scroll crests seated directly on the upper arch chord (no floating ends!)
    if (i === 2 || i === 4 || i === 11 || i === 13) {
      const scrollGroup = new THREE.Group();
      scrollGroup.position.set(mx, my + 0.34, 0);
      scrollGroup.rotation.z = ang;
      if (i > 7) scrollGroup.scale.x = -1;

      const volute = new THREE.Mesh(geo.overthrowVoluteTube, fm.wroughtIron);
      const footClampL = new THREE.Mesh(scrollCollarGeo, fm.wroughtIron);
      footClampL.position.set(-0.23, 0, 0);
      const footClampR = new THREE.Mesh(scrollCollarGeo, fm.wroughtIron);
      footClampR.position.set(0.065, 0, 0);
      const eyeStem = new THREE.Mesh(scrollEyeStemGeo, fm.wroughtIron);
      eyeStem.position.set(0.065, 0.036, 0);
      const vBud = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), fm.brass);
      vBud.position.set(0.065, 0.072, 0);

      for (const m of [volute, footClampL, footClampR, eyeStem, vBud]) markNonCollidable(m);
      scrollGroup.add(volute, footClampL, footClampR, eyeStem, vBud);
      portal.add(scrollGroup);
    }

    // Rhythmic turned brass flame finials welded atop upper arch chord between crest scrolls
    if (i === 1 || i === 3 || i === 5 || i === 10 || i === 12 || i === 14) {
      const finGroup = new THREE.Group();
      finGroup.position.set(mx, my + 0.34, 0);
      const collar = new THREE.Mesh(crestFinialCollarGeo, fm.wroughtIron);
      collar.position.y = 0.005;
      const base = new THREE.Mesh(crestFinialBaseGeo, fm.brass);
      base.position.y = 0.045;
      const orb = new THREE.Mesh(crestFinialOrbGeo, fm.brass);
      orb.position.y = 0.088;
      const tip = new THREE.Mesh(crestFinialTipGeo, fm.brass);
      tip.position.y = 0.145;
      for (const m of [collar, base, orb, tip]) markNonCollidable(m);
      finGroup.add(collar, base, orb, tip);
      portal.add(finGroup);
    }
  }

  // Central Overthrow Heritage Ashok Crest Wheel seated cleanly ATOP upperArchChord (zero rail collisions!)
  const wheelY = 5.56;
  const wheelR = 0.42;

  // Forged iron & brass saddle pedestal welding wheel base (y=5.14) solidly onto upperArchChord (y=5.10)
  const wheelSaddle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.09), fm.wroughtIron);
  wheelSaddle.position.set(0, 5.125, 0);
  const wheelSaddleTrim = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.035, 0.102), fm.brass);
  wheelSaddleTrim.position.set(0, 5.15, 0);
  markNonCollidable(wheelSaddle);
  markNonCollidable(wheelSaddleTrim);
  portal.add(wheelSaddle, wheelSaddleTrim);

  // Twin graceful flanking wrought-iron buttress scrolls rising from upperArchChord (x=±0.94) to embrace the crest wheel
  const buttressCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.94, archY(0.5 + 0.94 / (archSpanHalf * 2)) + 0.33, 0),
    new THREE.Vector3(0.84, 5.24, 0),
    new THREE.Vector3(0.66, 5.45, 0),
    new THREE.Vector3(0.43, 5.56, 0),
    new THREE.Vector3(0.51, 5.34, 0),
    new THREE.Vector3(0.67, 5.23, 0),
    new THREE.Vector3(0.71, 5.31, 0),
    new THREE.Vector3(0.65, 5.33, 0),
  ]);
  const buttressGeo = new THREE.TubeGeometry(buttressCurve, 32, 0.02, 8, false);
  const buttressFootY = archY(0.5 + 0.94 / (archSpanHalf * 2)) + 0.34;
  const buttressStemAnchorY = archY(0.5 + 0.66 / (archSpanHalf * 2)) + 0.34;

  for (const side of [-1, 1] as const) {
    const bScroll = new THREE.Mesh(buttressGeo, fm.wroughtIron);
    bScroll.scale.x = side;
    const bFootClamp = new THREE.Mesh(scrollCollarGeo, fm.wroughtIron);
    bFootClamp.position.set(side * 0.94, buttressFootY, 0);
    const bWheelClamp = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.064, 0.072), fm.brass);
    bWheelClamp.position.set(side * (wheelR + 0.006), wheelY, 0);

    const stemH = 5.31 - buttressStemAnchorY;
    const bEyeStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.015, stemH, 8),
      fm.wroughtIron,
    );
    bEyeStem.position.set(side * 0.665, buttressStemAnchorY + stemH * 0.5, 0);
    const bEyeClamp = new THREE.Mesh(scrollCollarGeo, fm.wroughtIron);
    bEyeClamp.position.set(side * 0.665, buttressStemAnchorY, 0);
    const bEyeBud = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), fm.brass);
    bEyeBud.position.set(side * 0.665, 5.31, 0);

    for (const m of [bScroll, bFootClamp, bWheelClamp, bEyeStem, bEyeClamp, bEyeBud]) {
      markNonCollidable(m);
    }
    portal.add(bScroll, bFootClamp, bWheelClamp, bEyeStem, bEyeClamp, bEyeBud);
  }

  const crestFrame = new THREE.Mesh(new THREE.TorusGeometry(wheelR, 0.03, 12, 36), fm.wroughtIron);
  crestFrame.position.set(0, wheelY, 0);
  const crestBrassOuter = new THREE.Mesh(new THREE.TorusGeometry(0.355, 0.014, 10, 32), fm.brass);
  crestBrassOuter.position.set(0, wheelY, 0);
  const crestInner = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.02, 10, 32), fm.brass);
  crestInner.position.set(0, wheelY, 0);

  // 12 Tapered Forged Brass Radial Spokes spanning strictly from hub (r=0.075) to inner rim (r=0.285)
  const spokeGeo = new THREE.CylinderGeometry(0.008, 0.013, 0.21, 8);
  for (let r = 0; r < 12; r++) {
    const sa = (r / 12) * Math.PI * 2;
    const spoke = new THREE.Mesh(spokeGeo, fm.brass);
    spoke.position.set(Math.sin(sa) * 0.18, wheelY + Math.cos(sa) * 0.18, 0);
    spoke.rotation.z = -sa;
    markNonCollidable(spoke);
    portal.add(spoke);
  }

  // Stepped Central Hub Boss
  const hubDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.09, 0.044, 24), fm.wroughtIron);
  hubDisc.rotation.x = Math.PI / 2;
  hubDisc.position.set(0, wheelY, 0);
  const hubBoss = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 12), fm.brass);
  hubBoss.scale.set(1, 1, 0.65);
  hubBoss.position.set(0, wheelY, 0);
  markNonCollidable(hubDisc);
  markNonCollidable(hubBoss);
  portal.add(hubDisc, hubBoss);

  // Beveled Cast-Iron & Brass Overthrow Nameplate Plaque + Mounting Struts + Twin Plaque Illuminators
  const crestSign = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.46, 0.095), fm.wroughtIron);
  crestSign.position.set(0, 4.22, 0);
  const crestSignTrim = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.51, 0.068), fm.brass);
  crestSignTrim.position.set(0, 4.22, 0);
  const crestSignFaceFront = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 0.34), fm.gateCrestMat);
  crestSignFaceFront.position.set(0, 4.22, 0.054);
  const crestSignFaceBack = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 0.34), fm.gateCrestMat);
  crestSignFaceBack.position.set(0, 4.22, -0.054);
  crestSignFaceBack.rotation.y = Math.PI;

  for (const sx of [-0.78, 0, 0.78]) {
    const chordY = archY(0.5 + sx / (archSpanHalf * 2));
    const strutH = chordY - 4.46;
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.036, strutH, 0.042), fm.wroughtIron);
    strut.position.set(sx, 4.46 + strutH * 0.5, 0);
    const strutCollar = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.036, 0.058), fm.brass);
    strutCollar.position.set(sx, 4.48, 0);
    markNonCollidable(strut);
    markNonCollidable(strutCollar);
    portal.add(strut, strutCollar);
  }

  // Dual brass plaque lantern hoods shining onto front & back faceplates
  for (const sideZ of [-1, 1] as const) {
    for (const sx of [-0.55, 0.55]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.16), fm.brass);
      arm.position.set(sx, 4.48, sideZ * 0.10);
      const hood = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.055, 16), fm.brass);
      hood.position.set(sx, 4.46, sideZ * 0.18);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), fm.warmLamp);
      bulb.position.set(sx, 4.435, sideZ * 0.18);
      for (const m of [arm, hood, bulb]) markNonCollidable(m);
      portal.add(arm, hood, bulb);
    }
  }
  attachVirtualBeaconLight(portal, 0, 4.35, 0.45, {
    color: 0xffc272,
    distance: 11,
    decay: 1.6,
    intensityScale: 1.45,
    warmFlicker: false,
    flickerAmp: 0,
  });

  const apexCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.076, 0.045, 16), fm.wroughtIron);
  apexCollar.position.set(0, wheelY + wheelR + 0.015, 0);
  const apexFinial = new THREE.Mesh(geo.kalashaLathe, fm.brass);
  apexFinial.position.set(0, wheelY + wheelR + 0.032, 0);

  for (const m of [
    crestFrame,
    crestBrassOuter,
    crestInner,
    crestSign,
    crestSignTrim,
    crestSignFaceFront,
    crestSignFaceBack,
    apexCollar,
    apexFinial,
  ]) {
    markNonCollidable(m);
  }
  portal.add(
    crestFrame,
    crestBrassOuter,
    crestInner,
    crestSign,
    crestSignTrim,
    crestSignFaceFront,
    crestSignFaceBack,
    apexCollar,
    apexFinial,
  );

  parent.add(portal);
}

let _sharedStreetLampGeo: {
  pedestalLathe: THREE.LatheGeometry;
  frogCapitalLathe: THREE.LatheGeometry;
  braceTube: THREE.TubeGeometry;
  fenceCache: FenceGeoCache;
} | null = null;

function getSharedStreetLampGeometries() {
  if (_sharedStreetLampGeo) return _sharedStreetLampGeo;

  // Classic Fluted Cast-Iron Victorian Streetlamp Urn Pedestal (28-seg smooth lathe)
  const pedPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.185, 0.0),
    new THREE.Vector2(0.19, 0.055),
    new THREE.Vector2(0.15, 0.105),
    new THREE.Vector2(0.165, 0.14),
    new THREE.Vector2(0.135, 0.24),
    new THREE.Vector2(0.148, 0.36),
    new THREE.Vector2(0.12, 0.50),
    new THREE.Vector2(0.14, 0.56),
    new THREE.Vector2(0.095, 0.66),
    new THREE.Vector2(0.115, 0.72),
    new THREE.Vector2(0.082, 0.78),
    new THREE.Vector2(0.001, 0.78),
  ];
  const pedestalLathe = new THREE.LatheGeometry(pedPts, 28);
  pedestalLathe.computeVertexNormals();

  // Flared Acanthus/Lotus Cast-Iron Frog Capital (28-seg smooth lathe)
  const frogPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.092, 0.03),
    new THREE.Vector2(0.072, 0.075),
    new THREE.Vector2(0.115, 0.145),
    new THREE.Vector2(0.165, 0.195),
    new THREE.Vector2(0.155, 0.22),
    new THREE.Vector2(0.001, 0.22),
  ];
  const frogCapitalLathe = new THREE.LatheGeometry(frogPts, 28);
  frogCapitalLathe.computeVertexNormals();

  const braceCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.06, -0.18, 0),
    new THREE.Vector3(0.12, -0.13, 0),
    new THREE.Vector3(0.16, -0.05, 0),
    new THREE.Vector3(0.22, 0.0, 0),
  ]);
  const braceTube = new THREE.TubeGeometry(braceCurve, 20, 0.012, 8, false);

  _sharedStreetLampGeo = {
    pedestalLathe,
    frogCapitalLathe,
    braceTube,
    fenceCache: buildFenceGeometryCache(),
  };
  return _sharedStreetLampGeo;
}

/**
 * Museum-Grade Fluted Cast-Iron, Brass & Glazed Hexagonal Heritage Campus Lamp Post.
 */
export function buildDetailedHeritageStreetLamp(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  textures: ProceduralTextureSet | undefined,
  mats: PortfolioCampusMaterials,
  accentMat?: THREE.Material,
): void {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const sg = getSharedStreetLampGeometries();
  const forgedIron = createForgedWroughtIronMaterial(textures);
  const lanternMats: HeritageLanternMaterialSet = {
    wroughtIron: forgedIron,
    brass: mats.brassMat,
    verdigris: mats.copperDomeMat,
    warmLamp: mats.warmLampMat,
    lanternGlass: createLanternGlassMaterial(textures),
    textures,
  };

  // 1. Octagonal Midnight-Slate Plinth & Cast-Iron Anchor Base with 4 Bolt Studs
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.28, 0.08, 16),
    mats.obsidianSteelMat,
  );
  plinth.position.y = 0.035;
  plinth.receiveShadow = true;
  g.add(plinth);

  for (let b = 0; b < 4; b++) {
    const a = (b / 4) * Math.PI * 2 + Math.PI / 4;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 6), mats.brassMat);
    bolt.position.set(Math.cos(a) * 0.21, 0.075, Math.sin(a) * 0.21);
    markNonCollidable(bolt);
    g.add(bolt);
  }

  // 2. Lathe-Turned Fluted Cast-Iron Urn Pedestal + 12 Half-Round Relief Flutes + Brass Rings
  const ped = new THREE.Mesh(sg.pedestalLathe, forgedIron);
  ped.position.y = 0.075;
  ped.castShadow = true;
  g.add(ped);

  for (let f = 0; f < 12; f++) {
    const a = (f / 12) * Math.PI * 2;
    const flute = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.014, 0.34, 8),
      forgedIron,
    );
    flute.position.set(Math.cos(a) * 0.142, 0.42, Math.sin(a) * 0.142);
    markNonCollidable(flute);
    g.add(flute);
  }

  const pedBrassRing = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.014, 10, 28), mats.brassMat);
  pedBrassRing.rotation.x = Math.PI / 2;
  pedBrassRing.position.y = 0.635;
  const pedTopRing = new THREE.Mesh(new THREE.TorusGeometry(0.116, 0.013, 10, 24), mats.brassMat);
  pedTopRing.rotation.x = Math.PI / 2;
  pedTopRing.position.y = 0.795;
  markNonCollidable(pedBrassRing);
  markNonCollidable(pedTopRing);
  g.add(pedBrassRing, pedTopRing);

  // 3. Smooth 24-seg Tapered Column Shaft + 3 Decorative Brass Collar Rings
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.062, 0.082, 1.38, 24),
    forgedIron,
  );
  shaft.position.y = 1.54;
  shaft.castShadow = true;
  g.add(shaft);

  for (const [ry, rr] of [
    [1.15, 0.082],
    [1.62, 0.075],
    [2.08, 0.069],
  ]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.012, 10, 24), mats.brassMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = ry;
    markNonCollidable(band);
    g.add(band);
  }

  // 4. Lamplighter Crossbar + Brass Finial Balls + Scrolled Braces
  const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.46, 12), forgedIron);
  crossbar.rotation.z = Math.PI / 2;
  crossbar.position.y = 2.15;
  markNonCollidable(crossbar);
  g.add(crossbar);

  for (const sx of [-1, 1] as const) {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 10), mats.brassMat);
    ball.position.set(sx * 0.24, 2.15, 0);
    const brace = new THREE.Mesh(sg.braceTube, forgedIron);
    brace.position.set(0, 2.14, 0);
    if (sx === -1) brace.rotation.y = Math.PI;
    markNonCollidable(ball);
    markNonCollidable(brace);
    g.add(ball, brace);
  }

  // 5. Flared Lotus Frog Capital + Glazed Hexagonal Street Lantern + Bright VirtualBeaconLight
  const frog = new THREE.Mesh(sg.frogCapitalLathe, forgedIron);
  frog.position.y = 2.22;
  g.add(frog);

  buildDetailedHexLanternCage(g, 2.43, 0.175, 0.35, 6, lanternMats, {
    hangingDrop: false,
    bulbAccentMat: accentMat,
    lightIntensityScale: 2.45,
    lightDistance: 19,
  });

  parent.add(g);
}

/**
 * Builds the complete, hyper-detailed Heritage University Limestone, Claret-Brick,
 * Verdigris-Copper & Forged Wrought-Iron Perimeter Fence enclosing the 56m x 56m
 * Education & Research Quad (with 4 monumental cardinal arched gateways open at ±3.8m).
 */
export function buildEducationPerimeterFence(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  spec: EastPortfolioPrecinctSpec,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'EducationPerimeterHeritageFence';
  root.position.y = 0.1; // Sits flush on plazaTopY = 0.1m

  const fm: FenceMaterials = {
    limestone: createSilverLimestoneMaterial(textures),
    carvedLimestone: createCarvedSilverLimestoneMaterial(textures),
    slate: createMidnightSlateMaterial(textures),
    claretBrick: createClaretBrickMaterial(textures),
    verdigris: createVerdigrisCopperMaterial(textures),
    wroughtIron: createForgedWroughtIronMaterial(textures),
    brass: mats.brassMat,
    warmLamp: mats.warmLampMat,
    lanternGlass: createLanternGlassMaterial(textures),
    gateCrestMat: createGatePlaqueMaterial(textures),
    textures,
  };

  const geo = buildFenceGeometryCache();

  const fenceHalfX = spec.halfX - 0.28; // 27.72m
  const fenceHalfZ = spec.halfZ - 0.28; // 27.72m
  const gatePylonAlong = spec.gateHalfW + 0.62; // 4.42m
  const pierSize = 0.64;

  // 1. 4 Grand Corner Bastion Piers with Verdigris Chhatri Cupolas
  for (const cx of [-fenceHalfX, fenceHalfX]) {
    for (const cz of [-fenceHalfZ, fenceHalfZ]) {
      buildCornerBastion(root, cx, cz, fm, geo);
    }
  }

  // 2. 4 Cardinal Monumental Gateways + 32 Detailed Fence Bays + 24 Intermediate Piers
  const wallSides: Array<{
    axis: 'x' | 'z';
    fixedCoord: number;
    rotY: number;
    spanHalf: number;
  }> = [
    { axis: 'z', fixedCoord: fenceHalfZ, rotY: 0, spanHalf: fenceHalfX },
    { axis: 'z', fixedCoord: -fenceHalfZ, rotY: Math.PI, spanHalf: fenceHalfX },
    { axis: 'x', fixedCoord: fenceHalfX, rotY: Math.PI / 2, spanHalf: fenceHalfZ },
    { axis: 'x', fixedCoord: -fenceHalfX, rotY: -Math.PI / 2, spanHalf: fenceHalfZ },
  ];

  const baysPerHalf = 4;

  for (const wall of wallSides) {
    const portalX = wall.axis === 'x' ? wall.fixedCoord : 0;
    const portalZ = wall.axis === 'z' ? wall.fixedCoord : 0;
    buildGatePortal(root, portalX, portalZ, wall.rotY, spec.gateHalfW, fm, geo);

    for (const sign of [-1, 1] as const) {
      const startAlong = sign * gatePylonAlong;
      const endAlong = sign * wall.spanHalf;
      const centerStep = (endAlong - startAlong) / baysPerHalf;

      for (let p = 1; p < baysPerHalf; p++) {
        const along = startAlong + centerStep * p;
        const px = wall.axis === 'x' ? wall.fixedCoord : along;
        const pz = wall.axis === 'z' ? wall.fixedCoord : along;
        buildIntermediatePier(root, px, pz, p === 2, fm, geo);
      }

      for (let b = 0; b < baysPerHalf; b++) {
        const a0 = startAlong + centerStep * b;
        const a1 = startAlong + centerStep * (b + 1);
        const startTrim = b === 0 ? 0.44 : pierSize * 0.5;
        const endTrim = b === baysPerHalf - 1 ? 0.52 : pierSize * 0.5;
        const innerA0 = a0 + sign * startTrim;
        const innerA1 = a1 - sign * endTrim;
        const bayMid = (innerA0 + innerA1) * 0.5;
        const bayClearSpan = Math.abs(innerA1 - innerA0);

        const bx = wall.axis === 'x' ? wall.fixedCoord : bayMid;
        const bz = wall.axis === 'z' ? wall.fixedCoord : bayMid;
        buildDetailedFenceBay(root, bx, bz, wall.rotY, bayClearSpan, fm);
      }
    }
  }

  return root;
}
