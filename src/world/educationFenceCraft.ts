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

interface FenceMaterials {
  limestone: THREE.MeshStandardMaterial;
  slate: THREE.MeshStandardMaterial;
  claretBrick: THREE.MeshStandardMaterial;
  verdigris: THREE.MeshStandardMaterial;
  wroughtIron: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  warmLamp: THREE.MeshStandardMaterial;
  lanternGlass: THREE.MeshPhysicalMaterial;
  gateCrestMat: THREE.MeshStandardMaterial;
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
  bayCScrollTube: THREE.TubeGeometry;
  overthrowVoluteTube: THREE.TubeGeometry;
  lanternPendulumLathe: THREE.LatheGeometry;
  lanternSpireLathe: THREE.LatheGeometry;
}

function createGatePlaqueMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  const tex = getCachedTexture('edu-fence-gate-crest-v2', () => {
    const [c, ctx] = makeCanvas(512, 192);
    const g = ctx.createLinearGradient(0, 0, 0, 192);
    g.addColorStop(0, '#141d2b');
    g.addColorStop(0.5, '#1e293b');
    g.addColorStop(1, '#0f172a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 192);

    ctx.strokeStyle = '#d4a64a';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, 492, 172);
    ctx.strokeStyle = 'rgba(212, 166, 74, 0.58)';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, 472, 152);

    for (const [rx, ry] of [
      [28, 28],
      [484, 28],
      [28, 164],
      [484, 164],
    ]) {
      ctx.fillStyle = '#e5be6b';
      ctx.beginPath();
      ctx.arc(rx, ry, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#e6c273';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.fillText('VIT VELLORE · KMSS', 256, 76);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText('EDUCATION & RESEARCH QUAD', 256, 120);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText('ACADEMIC HERITAGE PRECINCT · ESTD 1984', 256, 154);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, 'edu-fence-gate-crest-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.34,
      metalness: 0.42,
    }),
  );
}

function createLanternGlassMaterial(textures?: ProceduralTextureSet): THREE.MeshPhysicalMaterial {
  return getCachedMaterial(textures, 'edu-heritage-lantern-glass-mat-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xfff5d6,
      emissive: 0xffd27d,
      emissiveIntensity: 0.16,
      roughness: 0.08,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      side: THREE.FrontSide,
    }),
  );
}

function markNonCollidable(obj: THREE.Object3D): void {
  obj.userData.nonCollidable = true;
}

function buildFenceGeometryCache(): FenceGeoCache {
  // 1. Classical Gadrooned Urn Body Profile (height 0.44m)
  const urnPts = [
    new THREE.Vector2(0.0, 0.0),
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
    new THREE.Vector2(0.0, 0.43),
  ];
  const urnLathe = new THREE.LatheGeometry(urnPts, 16);

  // Urn Domed Fluted Lid (height 0.12m)
  const urnLidPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.142, 0.0),
    new THREE.Vector2(0.135, 0.025),
    new THREE.Vector2(0.105, 0.065),
    new THREE.Vector2(0.06, 0.098),
    new THREE.Vector2(0.045, 0.115),
    new THREE.Vector2(0.0, 0.118),
  ];
  const urnLidLathe = new THREE.LatheGeometry(urnLidPts, 14);

  // Urn Brass Acorn / Flame Finial (height 0.19m)
  const urnFinialPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.055, 0.0),
    new THREE.Vector2(0.062, 0.022),
    new THREE.Vector2(0.036, 0.045),
    new THREE.Vector2(0.056, 0.082),
    new THREE.Vector2(0.048, 0.118),
    new THREE.Vector2(0.024, 0.155),
    new THREE.Vector2(0.0, 0.195),
  ];
  const urnFinialLathe = new THREE.LatheGeometry(urnFinialPts, 10);

  // Urn S-Scroll Handle Curve
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.155, 0.41, 0),
    new THREE.Vector3(0.245, 0.43, 0),
    new THREE.Vector3(0.265, 0.36, 0),
    new THREE.Vector3(0.232, 0.285, 0),
    new THREE.Vector3(0.182, 0.265, 0),
  ]);
  const urnHandleTube = new THREE.TubeGeometry(handleCurve, 12, 0.015, 6, false);

  // 2. Attic Column Base (height 0.12m, normalized for radius ~0.07m)
  const colBasePts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.095, 0.0),
    new THREE.Vector2(0.095, 0.028),
    new THREE.Vector2(0.086, 0.048),
    new THREE.Vector2(0.066, 0.072),
    new THREE.Vector2(0.078, 0.095),
    new THREE.Vector2(0.062, 0.12),
    new THREE.Vector2(0.0, 0.12),
  ];
  const columnBaseLathe = new THREE.LatheGeometry(colBasePts, 12);

  // Indo-Saracenic Bell Column Capital (height 0.14m)
  const colCapPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.052, 0.0),
    new THREE.Vector2(0.066, 0.02),
    new THREE.Vector2(0.058, 0.045),
    new THREE.Vector2(0.078, 0.085),
    new THREE.Vector2(0.102, 0.115),
    new THREE.Vector2(0.105, 0.14),
    new THREE.Vector2(0.0, 0.14),
  ];
  const columnCapLathe = new THREE.LatheGeometry(colCapPts, 12);

  // 3. Kalasha Lotus Dome Finial (height 0.36m)
  const kalashaPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.13, 0.0),
    new THREE.Vector2(0.085, 0.03),
    new THREE.Vector2(0.052, 0.055),
    new THREE.Vector2(0.092, 0.105),
    new THREE.Vector2(0.085, 0.145),
    new THREE.Vector2(0.038, 0.175),
    new THREE.Vector2(0.06, 0.21),
    new THREE.Vector2(0.034, 0.245),
    new THREE.Vector2(0.016, 0.30),
    new THREE.Vector2(0.0, 0.37),
  ];
  const kalashaLathe = new THREE.LatheGeometry(kalashaPts, 12);

  // 4. S-Scroll Bracket Brace for Coach Lanterns
  const braceCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02, 0.0, 0),
    new THREE.Vector3(0.11, 0.03, 0),
    new THREE.Vector3(0.19, 0.14, 0),
    new THREE.Vector3(0.28, 0.25, 0),
    new THREE.Vector3(0.39, 0.28, 0),
  ]);
  const bracketBraceTube = new THREE.TubeGeometry(braceCurve, 14, 0.016, 6, false);

  // 5. Fence Bay C-Scroll Filigree Arm
  const cScrollCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.0, 0),
    new THREE.Vector3(0.10, 0.12, 0),
    new THREE.Vector3(0.22, 0.14, 0),
    new THREE.Vector3(0.29, 0.06, 0),
    new THREE.Vector3(0.25, -0.02, 0),
    new THREE.Vector3(0.18, 0.02, 0),
  ]);
  const bayCScrollTube = new THREE.TubeGeometry(cScrollCurve, 14, 0.013, 5, false);

  // 6. Overthrow Arch Spiral Volute Scroll
  const voluteCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.24, 0.0, 0),
    new THREE.Vector3(-0.12, 0.11, 0),
    new THREE.Vector3(0.04, 0.14, 0),
    new THREE.Vector3(0.16, 0.08, 0),
    new THREE.Vector3(0.14, -0.03, 0),
    new THREE.Vector3(0.05, -0.02, 0),
  ]);
  const overthrowVoluteTube = new THREE.TubeGeometry(voluteCurve, 14, 0.018, 5, false);

  // 7. Hanging Lantern Bottom Acorn Pendulum (height 0.13m hanging downward)
  const pendPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.055, 0.0),
    new THREE.Vector2(0.038, -0.025),
    new THREE.Vector2(0.048, -0.055),
    new THREE.Vector2(0.032, -0.095),
    new THREE.Vector2(0.0, -0.13),
  ];
  const lanternPendulumLathe = new THREE.LatheGeometry(pendPts, 8);

  // 8. Lantern Louvered Spire Finial (height 0.22m)
  const lSpirePts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.048, 0.03),
    new THREE.Vector2(0.056, 0.065),
    new THREE.Vector2(0.028, 0.105),
    new THREE.Vector2(0.014, 0.165),
    new THREE.Vector2(0.0, 0.225),
  ];
  const lanternSpireLathe = new THREE.LatheGeometry(lSpirePts, 8);

  return {
    urnLathe,
    urnLidLathe,
    urnFinialLathe,
    urnHandleTube,
    columnBaseLathe,
    columnCapLathe,
    kalashaLathe,
    bracketBraceTube,
    bayCScrollTube,
    overthrowVoluteTube,
    lanternPendulumLathe,
    lanternSpireLathe,
  };
}

/**
 * Shared Hexagonal/Octagonal Glazed Heritage Lantern Cage with:
 * - Molded iron bottom gallery pan & upper frieze cornice
 * - 6 thick outer forged corner mullions + horizontal brass glazing sash + diagonal window glazing bars
 * - Clear warm beveled glass panes (`lanternGlass`)
 * - Compact glowing inner Edison filament bulb + brass burner socket (`warmLamp`) so iron cage stays crisp!
 * - Two-tier ventilated louvered verdigris pagoda hood + corner crockets + turned brass spire
 */
function buildDetailedHexLanternCage(
  parent: THREE.Group,
  y: number,
  radius: number,
  height: number,
  sides: number,
  fm: FenceMaterials,
  geo: FenceGeoCache,
  hangingDrop = false,
  bulbAccentMat?: THREE.Material,
): void {
  const cage = new THREE.Group();
  cage.position.y = y;

  const botR = radius * 0.82;
  const topR = radius * 1.04;
  const midR = (botR + topR) * 0.5;

  // Bottom hexagonal cast-iron pan & brass molding ring
  const botPan = new THREE.Mesh(
    new THREE.CylinderGeometry(botR + 0.02, botR * 0.72, 0.05, sides),
    fm.wroughtIron,
  );
  botPan.position.y = 0.025;
  const botBrassRing = new THREE.Mesh(
    new THREE.CylinderGeometry(botR + 0.028, botR + 0.024, 0.022, sides),
    fm.brass,
  );
  botBrassRing.position.y = 0.052;
  cage.add(botPan, botBrassRing);

  if (hangingDrop) {
    const drop = new THREE.Mesh(geo.lanternPendulumLathe, fm.brass);
    drop.position.y = 0.005;
    markNonCollidable(drop);
    cage.add(drop);
  }

  // Clear beveled glass frustum (FrontSide, subtle warm amber reflection, lets inner bulb & outer mullions shine)
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(topR * 0.93, botR * 0.93, height - 0.05, sides, 1, true),
    fm.lanternGlass,
  );
  glass.position.y = height * 0.5 + 0.02;
  glass.renderOrder = 2;
  markNonCollidable(glass);
  cage.add(glass);

  // Inner brass burner base, chimney cup & compact glowing incandescent filament bulb
  const burnerBase = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.22, radius * 0.28, 0.055, 8),
    fm.brass,
  );
  burnerBase.position.y = 0.075;
  const bulbNeck = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.12, radius * 0.16, 0.035, 8),
    fm.brass,
  );
  bulbNeck.position.y = 0.115;
  const bulbMat = bulbAccentMat ?? fm.warmLamp;
  const filamentBulb = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.34, 10, 8),
    bulbMat,
  );
  filamentBulb.scale.set(0.9, 1.35, 0.9);
  filamentBulb.position.y = height * 0.44;
  const topReflector = new THREE.Mesh(
    new THREE.ConeGeometry(radius * 0.38, 0.04, 8),
    fm.brass,
  );
  topReflector.rotation.x = Math.PI;
  topReflector.position.y = height * 0.72;
  for (const m of [burnerBase, bulbNeck, filamentBulb, topReflector]) markNonCollidable(m);
  cage.add(burnerBase, bulbNeck, filamentBulb, topReflector);

  // Thick proud corner stanchions + top/mid horizontal frames + diagonal face glazing mullions
  const topCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(topR + 0.038, topR + 0.025, 0.048, sides),
    fm.wroughtIron,
  );
  topCollar.position.y = height + 0.015;
  const midSash = new THREE.Mesh(
    new THREE.TorusGeometry(midR + 0.012, 0.011, 5, sides),
    fm.brass,
  );
  midSash.rotation.x = Math.PI / 2;
  midSash.rotation.z = Math.PI / sides;
  midSash.position.y = height * 0.54;
  markNonCollidable(midSash);
  cage.add(topCollar, midSash);

  const tiltAng = Math.atan2(topR - botR, height);
  const ribLen = Math.hypot(topR - botR, height - 0.02);

  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    const rx = Math.sin(a) * (midR + 0.008);
    const rz = Math.cos(a) * (midR + 0.008);

    // Corner iron stanchion tilted cleanly along frustum taper
    const stanchionGroup = new THREE.Group();
    stanchionGroup.position.set(rx, height * 0.5 + 0.02, rz);
    stanchionGroup.rotation.y = a;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.028, ribLen, 0.028), fm.wroughtIron);
    rib.rotation.x = -tiltAng;
    const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.018, 5, 5), fm.brass);
    rivet.position.set(0, height * 0.04, 0.016);
    markNonCollidable(rib);
    markNonCollidable(rivet);
    stanchionGroup.add(rib, rivet);

    // Corner pagoda crocket finial at top eave
    const crocket = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.065, 4), fm.brass);
    crocket.position.set(
      Math.sin(a) * (topR + 0.065),
      height + 0.068,
      Math.cos(a) * (topR + 0.065),
    );
    markNonCollidable(crocket);
    cage.add(stanchionGroup, crocket);

    // Subtle central vertical glazing muntin on each glass face
    const faceA = a + Math.PI / sides;
    const faceR = midR * Math.cos(Math.PI / sides) + 0.004;
    const muntinGroup = new THREE.Group();
    muntinGroup.position.set(Math.sin(faceA) * faceR, height * 0.5 + 0.02, Math.cos(faceA) * faceR);
    muntinGroup.rotation.y = faceA;
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.012, ribLen * 0.94, 0.012), fm.wroughtIron);
    vBar.rotation.x = -tiltAng;
    markNonCollidable(vBar);
    muntinGroup.add(vBar);
    cage.add(muntinGroup);
  }

  // Two-tier Ventilated Louvered Verdigris Pagoda Hood + Turned Brass Spire
  const lowerHood = new THREE.Mesh(
    new THREE.CylinderGeometry(topR * 0.44, topR + 0.095, 0.135, sides),
    fm.verdigris,
  );
  lowerHood.position.y = height + 0.105;
  const louverDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(topR * 0.44, topR * 0.46, 0.055, sides),
    fm.wroughtIron,
  );
  louverDrum.position.y = height + 0.195;
  const louverRim = new THREE.Mesh(
    new THREE.CylinderGeometry(topR * 0.52, topR * 0.52, 0.018, sides),
    fm.brass,
  );
  louverRim.position.y = height + 0.225;
  const upperHood = new THREE.Mesh(
    new THREE.ConeGeometry(topR * 0.48, 0.105, sides),
    fm.verdigris,
  );
  upperHood.position.y = height + 0.285;
  const spire = new THREE.Mesh(geo.lanternSpireLathe, fm.brass);
  spire.position.y = height + 0.325;

  for (const m of [lowerHood, louverDrum, louverRim, upperHood, spire]) markNonCollidable(m);
  cage.add(lowerHood, louverDrum, louverRim, upperHood, spire);

  parent.add(cage);
}

/**
 * Ornate Forged Wrought-Iron & Brass Wall-Mounted Coach Bracket Lantern (for Gatehouse Pylons).
 * Includes diamond escutcheon backplate with brass rivets, S-scroll diagonal brace, curled arm tip,
 * hanging chain links, glazed hexagonal coach lantern with internal filament bulb, and acorn drop.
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
  // Point arm inward toward gate center (-sideSign along X)
  if (sideSign === 1) {
    g.rotation.y = Math.PI;
  }

  // 1. Cast-Iron Escutcheon Wall Plate + Brass Stud Rivets
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.46, 0.16), fm.wroughtIron);
  plate.position.set(0.02, -0.08, 0);
  const plateInner = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.34, 0.10), fm.brass);
  plateInner.position.set(0.022, -0.08, 0);
  markNonCollidable(plate);
  markNonCollidable(plateInner);
  g.add(plate, plateInner);

  for (const [ry, rz] of [
    [0.10, -0.055],
    [0.10, 0.055],
    [-0.26, -0.055],
    [-0.26, 0.055],
  ]) {
    const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.015, 5, 5), fm.brass);
    rivet.position.set(0.048, ry, rz);
    markNonCollidable(rivet);
    g.add(rivet);
  }

  // 2. Upper Cantilever Arm + Brass Collar + Curled Tip Volute + Lower S-Scroll Brace
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.042, 0.046), fm.wroughtIron);
  arm.position.set(0.24, 0.06, 0);
  const armClamp = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.062, 0.065), fm.brass);
  armClamp.position.set(0.32, 0.06, 0);
  const tipCurl = new THREE.Mesh(
    new THREE.TorusGeometry(0.048, 0.014, 5, 10, Math.PI * 1.45),
    fm.wroughtIron,
  );
  tipCurl.position.set(0.47, 0.10, 0);
  const brace = new THREE.Mesh(geo.bracketBraceTube, fm.wroughtIron);
  brace.position.set(0.02, -0.24, 0);
  const scrollRing = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.013, 5, 10), fm.wroughtIron);
  scrollRing.position.set(0.14, -0.04, 0);
  const scrollBoss = new THREE.Mesh(new THREE.SphereGeometry(0.018, 5, 5), fm.brass);
  scrollBoss.position.set(0.14, -0.04, 0);

  for (const m of [arm, armClamp, tipCurl, brace, scrollRing, scrollBoss]) markNonCollidable(m);
  g.add(arm, armClamp, tipCurl, brace, scrollRing, scrollBoss);

  // 3. Forged Hanging Swivel Shackle & Bell Suspension Loop
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.009, 5, 8), fm.brass);
  shackle.position.set(0.38, 0.015, 0);
  const chainLink = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.008, 5, 8), fm.wroughtIron);
  chainLink.rotation.y = Math.PI / 2;
  chainLink.position.set(0.38, -0.028, 0);
  const hangRing = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.009, 5, 8), fm.brass);
  hangRing.position.set(0.38, -0.065, 0);
  for (const m of [shackle, chainLink, hangRing]) markNonCollidable(m);
  g.add(shackle, chainLink, hangRing);

  // 4. Glazed Hexagonal Coach Lantern Body suspended cleanly below ring
  const lanternAnchor = new THREE.Group();
  lanternAnchor.position.set(0.38, -0.62, 0);
  buildDetailedHexLanternCage(lanternAnchor, 0, 0.135, 0.27, 6, fm, geo, true);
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
  geo: FenceGeoCache,
): void {
  const g = new THREE.Group();
  g.position.set(x, baseY, z);
  g.scale.setScalar(scale);

  // Stepped octagonal slate & limestone pedestal raising the lantern proudly above cornice
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.08, 8), fm.slate);
  plinth.position.y = 0.04;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.07, 8), fm.wroughtIron);
  collar.position.y = 0.115;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.125, 0.18, 10), fm.brass);
  neck.position.y = 0.235;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.016, 5, 10), fm.wroughtIron);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.22;
  markNonCollidable(ring);
  g.add(plinth, collar, neck, ring);

  // 4 diagonal forged claw scrolls gripping the pedestal
  for (let i = 0; i < 4; i++) {
    const clawGroup = new THREE.Group();
    clawGroup.rotation.y = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const claw = new THREE.Mesh(
      new THREE.TorusGeometry(0.065, 0.014, 5, 8, Math.PI * 0.9),
      fm.wroughtIron,
    );
    claw.position.set(0.13, 0.145, 0);
    claw.rotation.z = -0.3;
    markNonCollidable(claw);
    clawGroup.add(claw);
    g.add(clawGroup);
  }

  buildDetailedHexLanternCage(g, 0.32, 0.175, 0.34, 6, fm, geo, false);
  parent.add(g);
}

/**
 * Museum-Grade Lathe-Turned Classical Gadrooned Limestone & Brushed-Brass Urn Finial:
 * Stepped slate socle, molded base, turned amphora profile, 12 carved vertical belly flutes,
 * brass waist festoon with rivet studs, twin S-scroll ear handles, domed lid, and brass acorn finial.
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

  // Stepped octagonal slate & limestone socle
  const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.065, 0.42), fm.slate);
  s1.position.y = 0.032;
  const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.195, 0.055, 8), fm.limestone);
  s2.position.y = 0.09;
  g.add(s1, s2);

  // Turned amphora urn body + domed lid + brass finial
  const body = new THREE.Mesh(geo.urnLathe, fm.limestone);
  body.position.y = 0.115;
  body.castShadow = true;

  const lid = new THREE.Mesh(geo.urnLidLathe, fm.limestone);
  lid.position.y = 0.55;

  const finial = new THREE.Mesh(geo.urnFinialLathe, fm.brass);
  finial.position.y = 0.662;
  markNonCollidable(finial);
  g.add(body, lid, finial);

  // 12 sculpted vertical gadrooned fluting ribs around lower belly
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const flute = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.105, 4, 6), fm.limestone);
    flute.position.set(Math.cos(a) * 0.165, 0.345, Math.sin(a) * 0.165);
    flute.rotation.y = -a;
    flute.rotation.z = 0.22;
    markNonCollidable(flute);
    g.add(flute);
  }

  // Ornate brass waist collar, rim ring & embossed studs
  const waistBand = new THREE.Mesh(new THREE.TorusGeometry(0.188, 0.016, 5, 16), fm.brass);
  waistBand.rotation.x = Math.PI / 2;
  waistBand.position.y = 0.382;
  const neckBand = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.013, 5, 14), fm.brass);
  neckBand.rotation.x = Math.PI / 2;
  neckBand.position.y = 0.495;
  const rimBand = new THREE.Mesh(new THREE.TorusGeometry(0.166, 0.012, 5, 14), fm.brass);
  rimBand.rotation.x = Math.PI / 2;
  rimBand.position.y = 0.55;
  for (const m of [waistBand, neckBand, rimBand]) markNonCollidable(m);
  g.add(waistBand, neckBand, rimBand);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const stud = new THREE.Mesh(new THREE.SphereGeometry(0.016, 5, 5), fm.brass);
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
 * Shared Sculpted Indo-Saracenic Chhatri Cupola Crown for Corner Bastions & Gatehouse Pylons:
 * - 4 Attic-base, fluted, capital-crowned limestone columns
 * - Multi-foil cusped arches with brass keystones on all 4 open faces
 * - Carved stone chajja eave with 12 underside bracket corbels
 * - Interior stepped octagonal pedestal + full glazed 8-sided beacon lantern (no bare glowing block!)
 * - Ribbed verdigris lotus dome with 8 raised brass meridian ribs + Lathe kalasha spire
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

  // 4 Carved Columns with slate plinths, Lathe Attic bases, brass mid-rings, and bell capitals
  const shaftH = colHeight - 0.24;
  for (const cx of [-colOffset, colOffset]) {
    for (const cz of [-colOffset, colOffset]) {
      const colG = new THREE.Group();
      colG.position.set(cx, 0.08, cz);

      const sqBase = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.18), fm.slate);
      sqBase.position.y = 0.022;
      const attic = new THREE.Mesh(geo.columnBaseLathe, fm.limestone);
      attic.scale.setScalar(0.88);
      attic.position.y = 0.04;

      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.056, 0.064, shaftH, 12),
        fm.limestone,
      );
      shaft.position.y = 0.14 + shaftH * 0.5;
      shaft.castShadow = true;

      const brassRing = new THREE.Mesh(new THREE.TorusGeometry(0.063, 0.011, 5, 12), fm.brass);
      brassRing.rotation.x = Math.PI / 2;
      brassRing.position.y = 0.14 + shaftH * 0.48;
      markNonCollidable(brassRing);

      const cap = new THREE.Mesh(geo.columnCapLathe, fm.limestone);
      cap.scale.setScalar(0.95);
      cap.position.y = 0.13 + shaftH;

      const abacus = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.042, 0.19), fm.limestone);
      abacus.position.y = 0.275 + shaftH;

      colG.add(sqBase, attic, shaft, brassRing, cap, abacus);
      chhatri.add(colG);

      // Corner mini-dome finial atop eave above each column
      const miniDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.072, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55),
        fm.verdigris,
      );
      miniDome.position.set(cx, 0.18 + colHeight + 0.09, cz);
      const miniTip = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.095, 6), fm.brass);
      miniTip.position.set(cx, 0.18 + colHeight + 0.205, cz);
      markNonCollidable(miniTip);
      chhatri.add(miniDome, miniTip);
    }
  }

  // Cusped Arches + Carved Keystones between columns on all 4 open faces
  const archSpan = colOffset * 2 - 0.12;
  const archBaseY = 0.14 + shaftH - 0.02;
  for (let s = 0; s < 4; s++) {
    const face = new THREE.Group();
    face.rotation.y = (s * Math.PI) / 2;
    face.position.set(
      s === 1 ? colOffset : s === 3 ? -colOffset : 0,
      archBaseY,
      s === 0 ? colOffset : s === 2 ? -colOffset : 0,
    );

    // Curved arched lintel spandrel + 3 scalloped cusped drop pendants + central brass keystone
    const archSegments = 8;
    for (let k = 0; k < archSegments; k++) {
      const t0 = k / archSegments - 0.5;
      const t1 = (k + 1) / archSegments - 0.5;
      const x0 = t0 * archSpan;
      const x1 = t1 * archSpan;
      const y0 = Math.cos(t0 * Math.PI) * 0.11;
      const y1 = Math.cos(t1 * Math.PI) * 0.11;
      const seg = new THREE.Mesh(
        new THREE.BoxGeometry(Math.hypot(x1 - x0, y1 - y0) + 0.01, 0.065, 0.095),
        fm.limestone,
      );
      seg.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, 0);
      seg.rotation.z = Math.atan2(y1 - y0, x1 - x0);
      markNonCollidable(seg);
      face.add(seg);
    }

    const keystone = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.11, 6), fm.brass);
    keystone.rotation.x = Math.PI / 2;
    keystone.position.set(0, 0.11, 0);
    markNonCollidable(keystone);
    face.add(keystone);
    chhatri.add(face);
  }

  // Projecting Octagonal Stone Chajja Eave + 12 Underside Corbel Brackets
  const eaveY = 0.18 + colHeight;
  const eave = new THREE.Mesh(
    new THREE.CylinderGeometry(domeRadius + 0.13, domeRadius + 0.21, 0.085, 8),
    fm.limestone,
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

  // Ornate Interior Beacon Lantern (Replaces bare glowing block!)
  const interiorPed = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.19, 0.10, 8),
    fm.slate,
  );
  interiorPed.position.y = 0.13;
  chhatri.add(interiorPed);
  buildDetailedHexLanternCage(chhatri, 0.18, 0.155, 0.30, 8, fm, geo, false);

  // Ribbed Verdigris-Copper Lotus Dome & Brass Kalasha Spire
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(domeRadius, domeRadius + 0.025, 0.12, 12),
    fm.slate,
  );
  drum.position.y = eaveY + 0.095;

  const padmaCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(domeRadius + 0.015, domeRadius - 0.02, 0.05, 12),
    fm.brass,
  );
  padmaCollar.position.y = eaveY + 0.165;

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(domeRadius, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
    fm.verdigris,
  );
  dome.position.y = eaveY + 0.18;
  dome.castShadow = true;

  for (let r = 0; r < 8; r++) {
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(domeRadius + 0.006, 0.012, 4, 12, Math.PI * 0.5),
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

  // 1. Stepped Midnight-Slate Water-Table Plinth
  const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.20, 0.86), fm.slate);
  s1.position.y = 0.09;
  s1.castShadow = true;
  s1.receiveShadow = true;

  const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.11, 0.75), fm.limestone);
  s2.position.y = 0.245;
  s2.castShadow = true;
  s2.receiveShadow = true;

  // 2. Dado & Shaft with Limestone Corner Pilasters + Claret Brick Recessed Panels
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
    const med = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 6), fm.brass);
    med.rotation.x = Math.PI / 2;
    med.rotation.z = ry;
    med.position.set(fx, 1.24, fz);
    markNonCollidable(med);
    g.add(med);
  }

  // 3. Entablature Necking, Carved Dentils & Molded Cornice Cap
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.08, 0.70), fm.slate);
  neck.position.y = 1.82;

  // 3 dentil blocks per face under cornice
  for (const d of [-0.20, 0, 0.20]) {
    const dx = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.76), fm.limestone);
    dx.position.set(d, 1.855, 0);
    const dz = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.05, 0.08), fm.limestone);
    dz.position.set(0, 1.855, d);
    markNonCollidable(dx);
    markNonCollidable(dz);
    g.add(dx, dz);
  }

  const cornice1 = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.09, 0.84), fm.limestone);
  cornice1.position.y = 1.905;
  cornice1.castShadow = true;
  const cornice2 = new THREE.Mesh(new THREE.BoxGeometry(0.90, 0.07, 0.90), fm.limestone);
  cornice2.position.y = 1.985;
  cornice2.castShadow = true;
  const pyramidCap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.58, 0.11, 4), fm.slate);
  pyramidCap.rotation.y = Math.PI / 4;
  pyramidCap.position.y = 2.075;

  g.add(s1, s2, core, brickPanelX, brickPanelZ, belt, neck, cornice1, cornice2, pyramidCap);

  if (hasLantern) {
    buildHeritagePierLantern(g, 0, 2.13, 0, 0.94, fm, geo);
  } else {
    buildFlutedUrnFinial(g, 0, 2.13, 0, fm, geo);
  }

  parent.add(g);
}

/**
 * Grand Corner Bastion Pier with quadruple corner pilasters, recessed claret brick panels,
 * brass heraldic crests, and a sculpted Indo-Saracenic Verdigris Chhatri Pavilion.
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

  const b2 = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.14, 1.16), fm.limestone);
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
    const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 4), fm.brass);
    crest.rotation.x = Math.PI / 2;
    crest.rotation.z = rot;
    crest.position.set(fx, 1.72, fz);
    markNonCollidable(crest);
    g.add(crest);
  }

  const architrave = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.11, 1.04), fm.slate);
  architrave.position.y = 2.475;
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.11, 1.18), fm.limestone);
  cornice.position.y = 2.585;
  cornice.castShadow = true;
  const crown = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.08, 1.24), fm.limestone);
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
  geo: FenceGeoCache,
): void {
  const bay = new THREE.Group();
  bay.position.set(centerX, 0, centerZ);
  bay.rotation.y = rotY;

  const masonryLen = bayClearSpan + 0.08;

  // 1. Multi-Course Stepped Dwarf Plinth Wall with Dentils & Framed Brick Coffers
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(masonryLen, 0.18, 0.58), fm.slate);
  plinth.position.y = 0.08;
  plinth.castShadow = true;
  plinth.receiveShadow = true;

  const baseMolding = new THREE.Mesh(new THREE.BoxGeometry(masonryLen, 0.08, 0.51), fm.limestone);
  baseMolding.position.y = 0.21;
  baseMolding.receiveShadow = true;

  const brickWall = new THREE.Mesh(new THREE.BoxGeometry(masonryLen, 0.40, 0.38), fm.claretBrick);
  brickWall.position.y = 0.45;
  brickWall.castShadow = true;
  brickWall.receiveShadow = true;

  // Limestone dado frame stiles dividing the bay into 2 recessed claret brick coffers
  for (const sx of [-masonryLen * 0.46, 0, masonryLen * 0.46]) {
    const stile = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.40, 0.43), fm.limestone);
    stile.position.set(sx, 0.45, 0);
    stile.receiveShadow = true;
    bay.add(stile);
  }
  for (const rx of [-masonryLen * 0.23, masonryLen * 0.23]) {
    for (const rz of [-0.205, 0.205]) {
      const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.025, 4), fm.brass);
      stud.rotation.x = Math.PI / 2;
      stud.position.set(rx, 0.45, rz);
      markNonCollidable(stud);
      bay.add(stud);
    }
  }

  // Carved stone dentil corbel blocks beneath the overhanging coping
  const dentilCount = 10;
  for (let d = 0; d < dentilCount; d++) {
    const dx = -masonryLen * 0.44 + (d / (dentilCount - 1)) * (masonryLen * 0.88);
    const dentil = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.055, 0.49), fm.limestone);
    dentil.position.set(dx, 0.635, 0);
    markNonCollidable(dentil);
    bay.add(dentil);
  }

  const coping = new THREE.Mesh(new THREE.BoxGeometry(masonryLen, 0.09, 0.58), fm.limestone);
  coping.position.y = 0.695;
  coping.castShadow = true;
  coping.receiveShadow = true;

  const saddleCap = new THREE.Mesh(new THREE.BoxGeometry(masonryLen, 0.045, 0.45), fm.limestone);
  saddleCap.position.y = 0.762;
  saddleCap.receiveShadow = true;

  bay.add(plinth, baseMolding, brickWall, coping, saddleCap);

  // 2. Forged Wrought-Iron & Brass Palisade Grille (0.78m to 2.34m)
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
  const collarGeo = new THREE.BoxGeometry(0.054, 0.052, 0.054);
  const ferruleGeo = new THREE.CylinderGeometry(0.025, 0.02, 0.045, 6);
  const spearGeo = new THREE.ConeGeometry(0.036, 0.145, 4);
  const stdSpearGeo = new THREE.ConeGeometry(0.05, 0.195, 4);
  const ringFriezeGeo = new THREE.TorusGeometry(0.084, 0.014, 5, 10);
  const innerFriezeGeo = new THREE.TorusGeometry(0.044, 0.01, 4, 8);
  const rivetGeo = new THREE.SphereGeometry(0.02, 5, 5);

  for (let i = 0; i < picketCount; i++) {
    const px = startX + i * pitch;
    const isStandard = i % 5 === 0;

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

    // Decorative mid-shaft brass collar ring on standards
    if (isStandard) {
      const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.011, 5, 8), fm.brass);
      midRing.rotation.x = Math.PI / 2;
      midRing.position.set(px, 1.35, 0);
      markNonCollidable(midRing);
      bay.add(midRing);
    }

    const tipBaseY = isStandard ? 2.19 : 2.03;
    const ferrule = new THREE.Mesh(ferruleGeo, fm.brass);
    ferrule.position.set(px, tipBaseY + 0.022, 0);
    const spear = new THREE.Mesh(isStandard ? stdSpearGeo : spearGeo, fm.brass);
    spear.rotation.y = Math.PI / 4;
    spear.position.set(px, tipBaseY + (isStandard ? 0.13 : 0.11), 0);
    markNonCollidable(ferrule);
    markNonCollidable(spear);
    bay.add(ferrule, spear);

    if (isStandard) {
      const stdRing = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.011, 5, 10), fm.brass);
      stdRing.rotation.x = Math.PI / 2;
      stdRing.position.set(px, tipBaseY + 0.045, 0);
      markNonCollidable(stdRing);
      bay.add(stdRing);
    }
  }

  // Lower Dog-Bars + Alternating Forged Rings & Upper Concentric Scroll Rings
  const dogShaftGeo = new THREE.BoxGeometry(0.022, 0.36, 0.022);
  const dogTipGeo = new THREE.ConeGeometry(0.024, 0.09, 4);

  for (let i = 0; i <= picketCount; i++) {
    const gapX = -bayClearSpan * 0.5 + (i + 0.5) * pitch;

    const ring = new THREE.Mesh(ringFriezeGeo, fm.wroughtIron);
    ring.position.set(gapX, 1.77, 0);
    markNonCollidable(ring);
    bay.add(ring);

    if (i % 2 === 0) {
      const inner = new THREE.Mesh(innerFriezeGeo, fm.brass);
      inner.position.set(gapX, 1.77, 0);
      const rivet = new THREE.Mesh(rivetGeo, fm.brass);
      rivet.position.set(gapX, 1.77, 0);
      markNonCollidable(inner);
      markNonCollidable(rivet);
      bay.add(inner, rivet);
    }

    if (i > 0 && i < picketCount) {
      const dog = new THREE.Mesh(dogShaftGeo, fm.wroughtIron);
      dog.position.set(gapX, 0.99, 0);
      const dogTip = new THREE.Mesh(dogTipGeo, fm.brass);
      dogTip.rotation.y = Math.PI / 4;
      dogTip.position.set(gapX, 1.21, 0);
      markNonCollidable(dog);
      markNonCollidable(dogTip);
      bay.add(dog, dogTip);
    }
  }

  // Central & Quarter Ornamental Scrollwork Wreaths with C-Scroll Filigree Arms
  for (const [mx, sc] of [
    [0, 1.0],
    [-masonryLen * 0.25, 0.65],
    [masonryLen * 0.25, 0.65],
  ]) {
    const medGroup = new THREE.Group();
    medGroup.position.set(mx, 1.35, 0);
    medGroup.scale.setScalar(sc);

    const outerWreath = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.02, 5, 14), fm.wroughtIron);
    const innerBrassRing = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.016, 5, 12), fm.brass);
    const centerBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.045, 6), fm.brass);
    centerBoss.rotation.x = Math.PI / 2;
    markNonCollidable(outerWreath);
    markNonCollidable(innerBrassRing);
    markNonCollidable(centerBoss);
    medGroup.add(outerWreath, innerBrassRing, centerBoss);

    for (const sx of [-1, 1] as const) {
      for (const sy of [-1, 1] as const) {
        const cScroll = new THREE.Mesh(geo.bayCScrollTube, fm.wroughtIron);
        cScroll.position.set(sx * 0.22, sy * 0.02, 0);
        cScroll.scale.set(sx, sy, 1);
        markNonCollidable(cScroll);
        medGroup.add(cScroll);
      }
    }

    bay.add(medGroup);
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
  geo: FenceGeoCache,
): void {
  const leaf = new THREE.Group();
  leaf.position.set(hingeX, 0.14, -0.05);
  leaf.rotation.y = sideSign === -1 ? Math.PI * 0.48 : -Math.PI * 0.48;

  const w = 2.08;
  const dir = -sideSign;
  const midX = dir * (w * 0.5);

  for (const hy of [0.35, 1.55]) {
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.10, 8), fm.brass);
    hinge.position.set(0, hy, 0);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.085), fm.wroughtIron);
    strap.position.set(dir * 0.14, hy, 0);
    markNonCollidable(hinge);
    markNonCollidable(strap);
    leaf.add(hinge, strap);
  }

  const heelStile = new THREE.Mesh(new THREE.BoxGeometry(0.075, 2.04, 0.075), fm.wroughtIron);
  heelStile.position.set(dir * 0.04, 1.02, 0);
  const slamStile = new THREE.Mesh(new THREE.BoxGeometry(0.068, 2.26, 0.068), fm.wroughtIron);
  slamStile.position.set(dir * (w - 0.04), 1.13, 0);
  const kickPlate = new THREE.Mesh(new THREE.BoxGeometry(w, 0.36, 0.045), fm.wroughtIron);
  kickPlate.position.set(midX, 0.22, 0);

  for (const ry of [0.42, 1.08, 1.66, 1.88]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.048, 0.055), fm.wroughtIron);
    rail.position.set(midX, ry, 0);
    markNonCollidable(rail);
    leaf.add(rail);
  }

  const slamSpear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.20, 4), fm.brass);
  slamSpear.rotation.y = Math.PI / 4;
  slamSpear.position.set(dir * (w - 0.04), 2.34, 0);
  const latchPlate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.075), fm.brass);
  latchPlate.position.set(dir * (w - 0.14), 1.08, 0);

  const gatePickets = 8;
  for (let i = 1; i <= gatePickets; i++) {
    const t = i / (gatePickets + 1);
    const px = dir * (t * w);
    const topH = 1.92 + Math.sin(t * Math.PI * 0.5) * 0.28;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.028, topH - 0.2, 0.028), fm.wroughtIron);
    bar.position.set(px, (topH + 0.2) * 0.5, 0);
    const spear = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.125, 4), fm.brass);
    spear.rotation.y = Math.PI / 4;
    spear.position.set(px, topH + 0.062, 0);
    markNonCollidable(bar);
    markNonCollidable(spear);
    leaf.add(bar, spear);
  }

  const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.02, 5, 12), fm.brass);
  wreath.position.set(midX, 1.37, 0);
  const gateScroll = new THREE.Mesh(geo.bayCScrollTube, fm.wroughtIron);
  gateScroll.position.set(midX, 1.37, 0);
  markNonCollidable(gateScroll);

  for (const m of [heelStile, slamStile, kickPlate, slamSpear, latchPlate, wreath]) {
    markNonCollidable(m);
  }
  leaf.add(heelStile, slamStile, kickPlate, slamSpear, latchPlate, wreath, gateScroll);
  parent.add(leaf);
}

/**
 * Monumental Cardinal Entrance Gatehouse Portal at each of the 4 axial gates:
 * Twin 4.78m Limestone/Claret-Brick Chhatri Pylons + Recessed Arched Brick Niches +
 * Forged Scrollwork Coach Lanterns + High Ornamental Wrought-Iron & Brass Arch Overthrow +
 * Swung-Open Carriage Gates.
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

  for (const sideSign of [-1, 1] as const) {
    const px = sideSign * pylonOffset;
    const pGroup = new THREE.Group();
    pGroup.position.set(px, 0, 0);

    const f1 = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.22, 1.24), fm.slate);
    f1.position.y = 0.10;
    f1.castShadow = true;
    f1.receiveShadow = true;

    const f2 = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.14, 1.10), fm.limestone);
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

    // Carved limestone arch hood moldings over the claret-brick niches on front & inner faces
    for (const [fx, fz, ry] of [
      [0, 0.47, 0],
      [0, -0.47, 0],
      [-sideSign * 0.47, 0, Math.PI / 2],
    ] as Array<[number, number, number]>) {
      const archHood = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.036, 5, 10, Math.PI),
        fm.limestone,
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

    // Molded Slate Frieze, Stone Dentils & Overhanging Cornice
    const frieze = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.12, 1.02), fm.slate);
    frieze.position.y = 3.12;
    for (const d of [-0.30, -0.10, 0.10, 0.30]) {
      const dx = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 1.08), fm.limestone);
      dx.position.set(d, 3.16, 0);
      const dz = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.06, 0.08), fm.limestone);
      dz.position.set(0, 3.16, d);
      markNonCollidable(dx);
      markNonCollidable(dz);
      pGroup.add(dx, dz);
    }

    const cornice = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.12, 1.18), fm.limestone);
    cornice.position.y = 3.24;
    cornice.castShadow = true;
    const crown = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.08, 1.24), fm.limestone);
    crown.position.y = 3.34;

    pGroup.add(f1, f2, dado, belt, shaftCore, brickX, brickZ, frieze, cornice, crown);

    // Hyper-detailed Indo-Saracenic Chhatri Pavilion Crown (3.38m to 4.86m)
    buildIndoSaracenicChhatri(pGroup, 3.38, 0.33, 0.70, 0.42, fm, geo);

    // Ornate Wall-Mounted Forged Wrought-Iron & Brass Coach Bracket Lantern
    buildCoachBracketLantern(pGroup, -sideSign * 0.45, 2.94, 0, sideSign, fm, geo);

    portal.add(pGroup);

    // Hinged Swung-Open Wrought-Iron Gate Leaf anchored cleanly to inner pylon face
    buildOpenGateLeaf(portal, sideSign * (pylonOffset - 0.58), sideSign, fm, geo);
  }

  // High Ornamental Wrought-Iron & Brass Archway Overthrow (y = 3.25m to 5.40m)
  const archSpanHalf = pylonOffset - 0.50;
  const segments = 18;
  for (let i = 0; i < segments; i++) {
    const t0 = i / segments;
    const t1 = (i + 1) / segments;
    const x0 = -archSpanHalf + t0 * (archSpanHalf * 2);
    const x1 = -archSpanHalf + t1 * (archSpanHalf * 2);
    const archY = (t: number) => 3.28 + Math.sin(t * Math.PI) * 1.48;
    const y0 = archY(t0);
    const y1 = archY(t1);
    const mx = (x0 + x1) * 0.5;
    const my = (y0 + y1) * 0.5;
    const segLen = Math.hypot(x1 - x0, y1 - y0) + 0.02;
    const ang = Math.atan2(y1 - y0, x1 - x0);

    const lowerRib = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.058, 0.075), fm.wroughtIron);
    lowerRib.position.set(mx, my, 0);
    lowerRib.rotation.z = ang;

    const upperRib = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.052, 0.07), fm.wroughtIron);
    upperRib.position.set(mx, my + 0.32, 0);
    upperRib.rotation.z = ang;

    const spandrelRing = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.015, 5, 10), fm.wroughtIron);
    spandrelRing.position.set(mx, my + 0.16, 0);
    const spandrelStud = new THREE.Mesh(new THREE.SphereGeometry(0.026, 5, 5), fm.brass);
    spandrelStud.position.set(mx, my + 0.16, 0);

    // Extra spiral volute filigree every 3rd segment above upper chord
    if (i > 1 && i < segments - 2 && i % 3 === 0) {
      const volute = new THREE.Mesh(geo.overthrowVoluteTube, fm.wroughtIron);
      volute.position.set(mx, my + 0.38, 0);
      volute.rotation.z = ang;
      markNonCollidable(volute);
      portal.add(volute);
    }

    for (const m of [lowerRib, upperRib, spandrelRing, spandrelStud]) markNonCollidable(m);
    portal.add(lowerRib, upperRib, spandrelRing, spandrelStud);
  }

  // Central Overthrow University Crest Medallion (y = 4.94m) + Brass Sunburst Rays
  const crestFrame = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.032, 6, 16), fm.wroughtIron);
  crestFrame.position.set(0, 4.94, 0);
  const crestInner = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.022, 6, 14), fm.brass);
  crestInner.position.set(0, 4.94, 0);
  for (let r = 0; r < 8; r++) {
    const ray = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.62, 0.025), fm.brass);
    ray.position.set(0, 4.94, 0);
    ray.rotation.z = (r / 8) * Math.PI;
    markNonCollidable(ray);
    portal.add(ray);
  }

  const crestSign = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.44, 0.095), fm.wroughtIron);
  crestSign.position.set(0, 4.22, 0);
  const crestSignTrim = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.49, 0.065), fm.brass);
  crestSignTrim.position.set(0, 4.22, 0);
  const crestSignFaceFront = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 0.32), fm.gateCrestMat);
  crestSignFaceFront.position.set(0, 4.22, 0.054);
  const crestSignFaceBack = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 0.32), fm.gateCrestMat);
  crestSignFaceBack.position.set(0, 4.22, -0.054);
  crestSignFaceBack.rotation.y = Math.PI;

  const apexFinial = new THREE.Mesh(geo.kalashaLathe, fm.brass);
  apexFinial.position.set(0, 5.38, 0);

  for (const m of [
    crestFrame,
    crestInner,
    crestSign,
    crestSignTrim,
    crestSignFaceFront,
    crestSignFaceBack,
    apexFinial,
  ]) {
    markNonCollidable(m);
  }
  portal.add(
    crestFrame,
    crestInner,
    crestSign,
    crestSignTrim,
    crestSignFaceFront,
    crestSignFaceBack,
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

  // Classic Fluted Cast-Iron Victorian Streetlamp Urn Pedestal (height 0.78m)
  const pedPts = [
    new THREE.Vector2(0.0, 0.0),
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
    new THREE.Vector2(0.0, 0.78),
  ];
  const pedestalLathe = new THREE.LatheGeometry(pedPts, 12);

  // Flared Acanthus/Lotus Cast-Iron Frog Capital (height 0.22m)
  const frogPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.092, 0.03),
    new THREE.Vector2(0.072, 0.075),
    new THREE.Vector2(0.115, 0.145),
    new THREE.Vector2(0.165, 0.195),
    new THREE.Vector2(0.155, 0.22),
    new THREE.Vector2(0.0, 0.22),
  ];
  const frogCapitalLathe = new THREE.LatheGeometry(frogPts, 12);

  const braceCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.06, -0.18, 0),
    new THREE.Vector3(0.12, -0.13, 0),
    new THREE.Vector3(0.16, -0.05, 0),
    new THREE.Vector3(0.22, 0.0, 0),
  ]);
  const braceTube = new THREE.TubeGeometry(braceCurve, 10, 0.012, 5, false);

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
 * Replaces plain black cylinder lamp posts across the avenues with real multi-tiered craft.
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
  const fm: FenceMaterials = {
    limestone: mats.whitePlasterMat,
    slate: mats.obsidianSteelMat,
    claretBrick: mats.brickMat,
    verdigris: mats.copperDomeMat,
    wroughtIron: mats.wroughtIronMat,
    brass: mats.brassMat,
    warmLamp: mats.warmLampMat,
    lanternGlass: createLanternGlassMaterial(textures),
    gateCrestMat: mats.brassMat,
  };

  // 1. Octagonal Midnight-Slate Plinth & Cast-Iron Anchor Base with 4 Bolt Studs
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.28, 0.08, 8),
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

  // 2. Lathe-Turned Fluted Cast-Iron Urn Pedestal + Vertical Relief Flutes + Brass Rings
  const ped = new THREE.Mesh(sg.pedestalLathe, mats.wroughtIronMat);
  ped.position.y = 0.075;
  ped.castShadow = true;
  g.add(ped);

  for (let f = 0; f < 8; f++) {
    const a = (f / 8) * Math.PI * 2;
    const flute = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.34, 0.022), mats.wroughtIronMat);
    flute.position.set(Math.cos(a) * 0.14, 0.42, Math.sin(a) * 0.14);
    flute.rotation.y = -a;
    markNonCollidable(flute);
    g.add(flute);
  }

  const pedBrassRing = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.014, 5, 12), mats.brassMat);
  pedBrassRing.rotation.x = Math.PI / 2;
  pedBrassRing.position.y = 0.635;
  const pedTopRing = new THREE.Mesh(new THREE.TorusGeometry(0.116, 0.013, 5, 12), mats.brassMat);
  pedTopRing.rotation.x = Math.PI / 2;
  pedTopRing.position.y = 0.795;
  markNonCollidable(pedBrassRing);
  markNonCollidable(pedTopRing);
  g.add(pedBrassRing, pedTopRing);

  // 3. Tapered Fluted Column Shaft + 3 Decorative Brass Collar Rings
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.062, 0.082, 1.38, 12),
    mats.wroughtIronMat,
  );
  shaft.position.y = 1.54;
  shaft.castShadow = true;
  g.add(shaft);

  for (const [ry, rr] of [
    [1.15, 0.082],
    [1.62, 0.075],
    [2.08, 0.069],
  ]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.012, 5, 12), mats.brassMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = ry;
    markNonCollidable(band);
    g.add(band);
  }

  // 4. Lamplighter Crossbar + Brass Finial Balls + Scrolled Braces
  const crossbar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.028, 0.028), mats.wroughtIronMat);
  crossbar.position.y = 2.15;
  markNonCollidable(crossbar);
  g.add(crossbar);

  for (const sx of [-1, 1] as const) {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), mats.brassMat);
    ball.position.set(sx * 0.24, 2.15, 0);
    const brace = new THREE.Mesh(sg.braceTube, mats.wroughtIronMat);
    brace.position.set(0, 2.14, 0);
    if (sx === -1) brace.rotation.y = Math.PI;
    markNonCollidable(ball);
    markNonCollidable(brace);
    g.add(ball, brace);
  }

  // 5. Flared Lotus Frog Capital + Glazed Hexagonal Street Lantern
  const frog = new THREE.Mesh(sg.frogCapitalLathe, mats.wroughtIronMat);
  frog.position.y = 2.22;
  g.add(frog);

  buildDetailedHexLanternCage(g, 2.43, 0.17, 0.34, 6, fm, sg.fenceCache, false, accentMat);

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
    slate: createMidnightSlateMaterial(textures),
    claretBrick: createClaretBrickMaterial(textures),
    verdigris: createVerdigrisCopperMaterial(textures),
    wroughtIron: mats.wroughtIronMat,
    brass: mats.brassMat,
    warmLamp: mats.warmLampMat,
    lanternGlass: createLanternGlassMaterial(textures),
    gateCrestMat: createGatePlaqueMaterial(textures),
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
        buildDetailedFenceBay(root, bx, bz, wall.rotY, bayClearSpan, fm, geo);
      }
    }
  }

  return root;
}
