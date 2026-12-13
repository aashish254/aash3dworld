import * as THREE from 'three';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { makeHeadlessSafeCanvas as makeCanvas } from './canvasCraft';
import { mulberry32 } from './mathCraft';
import { EastPortfolioPrecinctSpec } from './portfolioCampusData';
import { PortfolioCampusMaterials } from './portfolioCampusTextures';
import {
  HeritageLanternMaterialSet,
  buildDetailedHexLanternCage,
} from './heritageLanternCraft';

export interface MonumentalPrecinctGateConfig {
  gateHalfW: number;
  isConnected: boolean;
  localOutSign: -1 | 1;
  gateTitle: string;
  trimMat: THREE.Material;
  archAccentMat: THREE.Material;
  lanternMats: HeritageLanternMaterialSet;
  mats: PortfolioCampusMaterials;
}

function resolveAccentPalette(archAccentMat: THREE.Material): {
  hex: string;
  rgbSoft: string;
} {
  const std = archAccentMat as THREE.MeshStandardMaterial;
  if (std && std.color) {
    const c = std.color;
    const hex = '#' + c.getHexString();
    const r = Math.round(c.r * 255);
    const g = Math.round(c.g * 255);
    const b = Math.round(c.b * 255);
    return { hex, rgbSoft: `rgba(${r}, ${g}, ${b}, 0.28)` };
  }
  return { hex: '#38bdf8', rgbSoft: 'rgba(56, 189, 248, 0.28)' };
}

function getCarvedCharcoalBasaltMat(mats: PortfolioCampusMaterials): THREE.MeshStandardMaterial {
  return getCachedMaterial(mats.textures, 'east-gate-charcoal-basalt-v1', () =>
    new THREE.MeshStandardMaterial({
      map: mats.textures.cobbleMap,
      normalMap: mats.textures.cobbleNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: mats.textures.cobbleRough,
      color: 0x35404f,
      roughness: 0.72,
      metalness: 0.14,
    }),
  );
}

function getRestrainedSatinAccentMat(
  mats: PortfolioCampusMaterials,
  archAccentMat: THREE.Material,
  accentHex: string,
): THREE.MeshStandardMaterial {
  const std = archAccentMat as THREE.MeshStandardMaterial;
  const rawColor = std?.color ? std.color.clone() : new THREE.Color(accentHex);
  // Keep linear tint ultra-restrained (8% over deep charcoal-obsidian slate) so bright cyan never renders neon blue
  const heritageBase = new THREE.Color(0x161b22);
  const refined = heritageBase.lerp(rawColor, 0.08);
  return getCachedMaterial(mats.textures, `east-gate-heritage-patina-${accentHex}-v3`, () =>
    new THREE.MeshStandardMaterial({
      color: refined,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.44,
      metalness: 0.46,
    }),
  );
}

function getPortalHeaderPlaqueMat(
  mats: PortfolioCampusMaterials,
  gateTitle: string,
  accentHex: string,
  rgbSoft: string,
): THREE.MeshStandardMaterial {
  const safeKey = gateTitle.replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase();
  const tex = getCachedTexture(`east-gate-header-tex-${safeKey}-${accentHex}-v1`, () => {
    const w = 1440;
    const h = 256;
    const [canvas, ctx] = makeCanvas(w, h);
    const rand = mulberry32(4177 + gateTitle.length * 37);

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#16202d');
    grad.addColorStop(0.5, '#1d2939');
    grad.addColorStop(1, '#121a24');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 4200; i++) {
      const gx = rand() * w;
      const gy = rand() * h;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(gx, gy, 1.5, 1.5);
    }

    const glow = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, w * 0.45);
    glow.addColorStop(0, rgbSoft);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#c89b4b';
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, w - 24, h - 24);

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(24, 24, w - 48, h - 48);

    for (const [cx, cy] of [
      [42, 42],
      [w - 42, 42],
      [42, h - 42],
      [w - 42, h - 42],
    ]) {
      ctx.fillStyle = '#d4af37';
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#d8b467';
    ctx.font = '600 22px Georgia, serif';
    ctx.fillText('AASHISH MAHATO · EAST PORTFOLIO PRECINCT', w * 0.5, 62);

    ctx.fillStyle = '#f8fafc';
    let fontSize = 62;
    while (fontSize > 28) {
      ctx.font = `700 ${fontSize}px Georgia, serif`;
      if (ctx.measureText(gateTitle).width <= w - 180) break;
      fontSize -= 2;
    }
    ctx.fillText(gateTitle, w * 0.5, 146);

    ctx.strokeStyle = '#c89b4b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(180, 206);
    ctx.lineTo(w * 0.5 - 120, 206);
    ctx.moveTo(w * 0.5 + 120, 206);
    ctx.lineTo(w - 180, 206);
    ctx.stroke();

    ctx.fillStyle = accentHex;
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText('WALKABLE COURTYARD ARCHWAY', w * 0.5, 206);

    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(mats.textures, `east-gate-header-mat-${safeKey}-${accentHex}-v1`, () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.42,
      metalness: 0.12,
    }),
  );
}

function getPylonCrestPlaqueMat(
  mats: PortfolioCampusMaterials,
  gateTitle: string,
  accentHex: string,
): THREE.MeshStandardMaterial {
  const safeKey = gateTitle.replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase();
  const tex = getCachedTexture(`east-gate-pylon-crest-${safeKey}-${accentHex}-v1`, () => {
    const w = 512;
    const h = 320;
    const [canvas, ctx] = makeCanvas(w, h);

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#1e2736');
    grad.addColorStop(1, '#121822');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#c89b4b';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(22, 22, w - 44, h - 44);

    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w * 0.5, 78, 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, 56);
    ctx.lineTo(w * 0.5 + 10, 78);
    ctx.lineTo(w * 0.5, 100);
    ctx.lineTo(w * 0.5 - 10, 78);
    ctx.closePath();
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e2c074';
    ctx.font = '700 20px Georgia, serif';
    ctx.fillText('PRECINCT PORTAL', w * 0.5, 134);

    const words = gateTitle.replace('·', ' ').trim().split(/\s+/);
    const mid = Math.ceil(words.length / 2);
    const line1 = words.slice(0, mid).join(' ');
    const line2 = words.slice(mid).join(' ');
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 30px Georgia, serif';
    if (line2) {
      ctx.fillText(line1, w * 0.5, 186, w - 64);
      ctx.fillText(line2, w * 0.5, 226, w - 64);
    } else {
      ctx.fillText(line1, w * 0.5, 206, w - 64);
    }

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText('OPEN VISITOR ACCESS', w * 0.5, 274);

    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(mats.textures, `east-gate-pylon-crest-mat-${safeKey}-${accentHex}-v1`, () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.44,
      metalness: 0.14,
    }),
  );
}

function addDetailedGateLeaf(
  parent: THREE.Group,
  hingeX: number,
  sideSign: -1 | 1,
  outSign: -1 | 1,
  ironMat: THREE.Material,
  brassMat: THREE.Material,
): void {
  const leaf = new THREE.Group();
  leaf.position.set(hingeX, 0.26, -outSign * 0.36);
  leaf.rotation.y = -sideSign * outSign * (Math.PI / 2 - 0.14);

  const leafLen = 0.88;
  const leafH = 1.62;
  const dir = -sideSign;

  const stileGeo = new THREE.BoxGeometry(0.055, leafH, 0.055);
  for (const lx of [0, dir * leafLen]) {
    const stile = new THREE.Mesh(stileGeo, ironMat);
    stile.position.set(lx, leafH * 0.5, 0);
    stile.castShadow = true;
    leaf.add(stile);
  }

  for (const hy of [0.24, 1.38]) {
    const hinge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 0.08, 12),
      brassMat,
    );
    hinge.position.set(0, hy, 0);
    leaf.add(hinge);
  }

  for (const ry of [0.12, 0.72, 1.44]) {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(leafLen, 0.044, 0.044),
      ironMat,
    );
    rail.position.set(dir * leafLen * 0.5, ry, 0);
    leaf.add(rail);
  }

  const midTrim = new THREE.Mesh(
    new THREE.BoxGeometry(leafLen - 0.04, 0.022, 0.050),
    brassMat,
  );
  midTrim.position.set(dir * leafLen * 0.5, 0.72, 0);
  leaf.add(midTrim);

  const picketCount = 6;
  const geos = perimGeos();
  for (let pi = 1; pi < picketCount; pi++) {
    const t = pi / picketCount;
    const px = dir * t * leafLen;
    const archDrop = Math.sin(t * Math.PI) * 0.14;
    const pH = leafH - 0.12 + archDrop;
    const bar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, pH, 8),
      ironMat,
    );
    bar.position.set(px, 0.12 + pH * 0.5, 0);

    const spearBaseY = 0.12 + pH;
    const collar = new THREE.Mesh(geos.spearCollarGeo, brassMat);
    collar.position.set(px, spearBaseY, 0);
    collar.scale.setScalar(0.85);
    const spear = new THREE.Mesh(geos.mainSpearGeo, ironMat);
    spear.position.set(px, spearBaseY + 0.025, 0);
    spear.scale.setScalar(0.85);
    const boss = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), brassMat);
    boss.position.set(px, spearBaseY + 0.068, 0);
    leaf.add(bar, collar, spear, boss);
  }

  const scrollPts = [
    new THREE.Vector3(dir * 0.18, 0.92, 0),
    new THREE.Vector3(dir * 0.36, 1.24, 0),
    new THREE.Vector3(dir * 0.54, 0.98, 0),
    new THREE.Vector3(dir * 0.72, 1.22, 0),
  ];
  const scrollMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(scrollPts), 18, 0.012, 8, false),
    brassMat,
  );
  leaf.add(scrollMesh);

  parent.add(leaf);
}

/**
 * Top-suspended forged wrought-iron gooseneck coach-bracket lantern with swivel shackle,
 * suspension chain, brass rivets, and a warm glowing VirtualBeaconLightAnchor.
 */
function addTopSuspendedGateCoachLantern(
  faceG: THREE.Group,
  ironMat: THREE.Material,
  brassMat: THREE.Material,
  lanternMats: HeritageLanternMaterialSet,
): void {
  const g = new THREE.Group();
  g.position.set(0, 3.24, 0.022);

  // Wall escutcheon plate + brass center strip + 4 rivets
  const wallPlate = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.44, 0.032), ironMat);
  wallPlate.position.set(0, -0.06, 0.004);
  const innerPlate = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.34, 0.042), brassMat);
  innerPlate.position.set(0, -0.06, 0.008);
  g.add(wallPlate, innerPlate);

  for (const [rx, ry] of [
    [-0.046, 0.12],
    [0.046, 0.12],
    [-0.046, -0.24],
    [0.046, -0.24],
  ]) {
    const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 6), brassMat);
    rivet.position.set(rx, ry, 0.026);
    g.add(rivet);
  }

  // Horizontal forged arm + brass clamp + curled volute tip + lower S-scroll brace
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.040, 0.040, 0.42), ironMat);
  arm.position.set(0, 0.08, 0.21);
  const armClamp = new THREE.Mesh(new THREE.BoxGeometry(0.060, 0.060, 0.046), brassMat);
  armClamp.position.set(0, 0.08, 0.29);
  const tipCurl = new THREE.Mesh(
    new THREE.TorusGeometry(0.042, 0.011, 8, 18, Math.PI * 1.45),
    ironMat,
  );
  tipCurl.rotation.y = Math.PI / 2;
  tipCurl.position.set(0, 0.115, 0.42);
  const tipBall = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), brassMat);
  tipBall.position.set(0, 0.115 + Math.sin(Math.PI * 1.45) * 0.042, 0.42 + Math.cos(Math.PI * 1.45) * 0.042);

  const braceCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.22, 0.02),
    new THREE.Vector3(0, -0.18, 0.11),
    new THREE.Vector3(0, -0.07, 0.19),
    new THREE.Vector3(0, 0.03, 0.27),
    new THREE.Vector3(0, 0.06, 0.35),
  ]);
  const brace = new THREE.Mesh(new THREE.TubeGeometry(braceCurve, 18, 0.014, 8, false), ironMat);
  const scrollRing = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.011, 8, 18), ironMat);
  scrollRing.rotation.y = Math.PI / 2;
  scrollRing.position.set(0, -0.02, 0.13);
  const scrollBoss = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 6), brassMat);
  scrollBoss.position.set(0, -0.02, 0.13);
  g.add(arm, armClamp, tipCurl, tipBall, brace, scrollRing, scrollBoss);

  // Hanging swivel shackle & iron chain link directly above the lantern spire!
  const hangZ = 0.355;
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.008, 8, 14), brassMat);
  shackle.rotation.y = Math.PI / 2;
  shackle.position.set(0, 0.040, hangZ);
  const chainLink = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.007, 8, 14), ironMat);
  chainLink.position.set(0, 0.0, hangZ);
  const hangRing = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.008, 8, 14), brassMat);
  hangRing.rotation.y = Math.PI / 2;
  hangRing.position.set(0, -0.036, hangZ);
  g.add(shackle, chainLink, hangRing);

  // Hexagonal glazed lantern suspended cleanly by its TOP spire (spire apex reaches y + 0.711m on h=0.25, r=0.132)
  const lanternAnchor = new THREE.Group();
  lanternAnchor.position.set(0, -0.745, hangZ);
  buildDetailedHexLanternCage(lanternAnchor, 0, 0.132, 0.25, 6, lanternMats, {
    hangingDrop: true,
    lightIntensityScale: 2.15,
    lightDistance: 16,
  });
  g.add(lanternAnchor);
  faceG.add(g);
}

/**
 * Builds an architectural heritage-modernist monumental gatehouse portal with
 * top-hung warm-lit coach lanterns, crowning cupola beacons, wrought-iron gate leaves,
 * fluted limestone corner pilasters, carved dentil cornices, and engraved portal header banners.
 */
export function buildMonumentalPrecinctGate(
  gateGroup: THREE.Group,
  cfg: MonumentalPrecinctGateConfig,
): void {
  const { gateHalfW, isConnected, localOutSign, gateTitle, archAccentMat, lanternMats, mats } = cfg;
  const basaltMat = getCarvedCharcoalBasaltMat(mats);
  const limestoneMat = lanternMats.carvedLimestone ?? mats.sandstoneMat;
  const sandstoneMat = mats.sandstoneMat;
  const brassMat = mats.brassMat;
  const ironMat = lanternMats.wroughtIron;
  const accentInfo = resolveAccentPalette(archAccentMat);
  const accentSatinMat = getRestrainedSatinAccentMat(mats, archAccentMat, accentInfo.hex);
  const pylonCrestMat = getPylonCrestPlaqueMat(mats, gateTitle, accentInfo.hex);
  const headerPlaqueMat = getPortalHeaderPlaqueMat(
    mats,
    gateTitle,
    accentInfo.hex,
    accentInfo.rgbSoft,
  );

  const pylonOffset = gateHalfW + 0.35;

  for (const sideSign of [-1, 1] as const) {
    const gx = sideSign * pylonOffset;
    const pG = new THREE.Group();
    pG.position.set(gx, 0, 0);

    const foot1 = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.22, 1.10), basaltMat);
    foot1.position.y = 0.11;
    foot1.castShadow = true;
    foot1.receiveShadow = true;

    const footBrass = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.028, 1.14), brassMat);
    footBrass.position.y = 0.234;

    const dado = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.69, 0.98), sandstoneMat);
    dado.position.y = 0.595;
    dado.castShadow = true;
    dado.receiveShadow = true;

    const dadoCofferX = new THREE.Mesh(new THREE.BoxGeometry(1.01, 0.44, 0.60), basaltMat);
    dadoCofferX.position.y = 0.595;
    const dadoCofferZ = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.44, 1.01), basaltMat);
    dadoCofferZ.position.y = 0.595;
    const dadoFrameX = new THREE.Mesh(new THREE.BoxGeometry(1.00, 0.49, 0.66), limestoneMat);
    dadoFrameX.position.y = 0.595;
    const dadoFrameZ = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.49, 1.00), limestoneMat);
    dadoFrameZ.position.y = 0.595;

    for (const [rx, rz] of [
      [0, 0.515],
      [0, -0.515],
      [0.515, 0],
      [-0.515, 0],
    ]) {
      const dRos = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.082, 0.024, 12), brassMat);
      dRos.rotation.x = rz !== 0 ? Math.PI / 2 : 0;
      dRos.rotation.z = rx !== 0 ? Math.PI / 2 : 0;
      dRos.position.set(rx, 0.595, rz);
      const dStud = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), basaltMat);
      dStud.position.set(rx * 1.02, 0.595, rz * 1.02);
      pG.add(dRos, dStud);
    }

    for (const cy of [0.33, 0.86]) {
      const cleat = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.032, 1.02), brassMat);
      cleat.position.y = cy;
      pG.add(cleat);
    }

    const beltStone = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.11, 1.10), limestoneMat);
    beltStone.position.y = 0.995;
    beltStone.castShadow = true;
    const beltBrass = new THREE.Mesh(new THREE.BoxGeometry(1.13, 0.024, 1.13), brassMat);
    beltBrass.position.y = 1.062;

    pG.add(foot1, footBrass, dado, dadoFrameX, dadoFrameZ, dadoCofferX, dadoCofferZ, beltStone, beltBrass);

    const shaftCore = new THREE.Mesh(new THREE.BoxGeometry(0.84, 2.60, 0.84), basaltMat);
    shaftCore.position.y = 2.37;
    shaftCore.castShadow = true;
    shaftCore.receiveShadow = true;
    pG.add(shaftCore);

    for (const cx of [-0.35, 0.35]) {
      for (const cz of [-0.35, 0.35]) {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.58, 0.22), limestoneMat);
        pil.position.set(cx, 2.37, cz);
        pil.castShadow = true;
        pil.receiveShadow = true;

        const pilBase = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.07, 0.25), brassMat);
        pilBase.position.set(cx, 1.11, cz);
        const pilCap = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.26), limestoneMat);
        pilCap.position.set(cx, 3.63, cz);

        const fluteStripX = new THREE.Mesh(new THREE.BoxGeometry(0.024, 2.28, 0.232), basaltMat);
        fluteStripX.position.set(cx, 2.37, cz);
        const fluteStripZ = new THREE.Mesh(new THREE.BoxGeometry(0.232, 2.28, 0.024), basaltMat);
        fluteStripZ.position.set(cx, 2.37, cz);

        pG.add(pil, pilBase, pilCap, fluteStripX, fluteStripZ);
      }
    }

    for (const [fx, fz, ry, isWalkwayInner, isFrontOrBack] of [
      [0, 0.425, 0, false, true],
      [0, -0.425, Math.PI, false, true],
      [-sideSign * 0.425, 0, -sideSign * (Math.PI / 2), true, false],
      [sideSign * 0.425, 0, sideSign * (Math.PI / 2), false, false],
    ] as Array<[number, number, number, boolean, boolean]>) {
      const faceG = new THREE.Group();
      faceG.position.set(fx, 0, fz);
      faceG.rotation.y = ry;

      const nicheFrame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 2.12, 0.022), brassMat);
      nicheFrame.position.set(0, 2.36, 0.008);
      const nicheInset = new THREE.Mesh(new THREE.BoxGeometry(0.39, 2.02, 0.028), basaltMat);
      nicheInset.position.set(0, 2.36, 0.012);

      const archHood = new THREE.Mesh(
        new THREE.TorusGeometry(0.18, 0.026, 8, 18, Math.PI),
        limestoneMat,
      );
      archHood.position.set(0, 3.16, 0.026);
      const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.098, 0.044), brassMat);
      keystone.position.set(0, 3.35, 0.028);

      const accentInlay = new THREE.Mesh(
        new THREE.BoxGeometry(0.056, 1.38, 0.018),
        accentSatinMat,
      );
      accentInlay.position.set(0, 2.32, 0.024);
      const inlayTrim = new THREE.Mesh(
        new THREE.BoxGeometry(0.088, 1.42, 0.012),
        brassMat,
      );
      inlayTrim.position.set(0, 2.32, 0.020);

      const rosette = new THREE.Mesh(
        new THREE.CylinderGeometry(0.088, 0.096, 0.024, 12),
        brassMat,
      );
      rosette.rotation.x = Math.PI / 2;
      rosette.position.set(0, 2.94, 0.028);
      const rosetteCenter = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), basaltMat);
      rosetteCenter.position.set(0, 2.94, 0.042);

      faceG.add(nicheFrame, nicheInset, archHood, keystone, inlayTrim, accentInlay, rosette, rosetteCenter);

      if (isFrontOrBack) {
        const pBoardBacking = new THREE.Mesh(
          new THREE.BoxGeometry(0.54, 0.36, 0.032),
          brassMat,
        );
        pBoardBacking.position.set(0, 1.88, 0.028);
        const pBoardFace = new THREE.Mesh(
          new THREE.PlaneGeometry(0.48, 0.30),
          pylonCrestMat,
        );
        pBoardFace.position.set(0, 1.88, 0.046);
        faceG.add(pBoardBacking, pBoardFace);
      }

      if (isWalkwayInner) {
        addTopSuspendedGateCoachLantern(faceG, ironMat, brassMat, lanternMats);
      }

      pG.add(faceG);
    }

    const neckBrass = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.045, 0.94), brassMat);
    neckBrass.position.y = 3.70;
    const frieze = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.24, 0.98), sandstoneMat);
    frieze.position.y = 3.84;
    frieze.castShadow = true;

    for (const d of [-0.30, -0.10, 0.10, 0.30]) {
      const dentX = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.055, 1.06), limestoneMat);
      dentX.position.set(d, 3.98, 0);
      const dentZ = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.055, 0.075), limestoneMat);
      dentZ.position.set(0, 3.98, d);
      pG.add(dentX, dentZ);
    }

    const corniceLower = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.12, 1.16), limestoneMat);
    corniceLower.position.y = 4.06;
    corniceLower.castShadow = true;
    const corniceUpper = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.08, 1.24), sandstoneMat);
    corniceUpper.position.y = 4.16;
    corniceUpper.castShadow = true;
    const corniceBrassLip = new THREE.Mesh(new THREE.BoxGeometry(1.27, 0.024, 1.27), brassMat);
    corniceBrassLip.position.y = 4.212;
    pG.add(neckBrass, frieze, corniceLower, corniceUpper, corniceBrassLip);

    const turretBaseY = 4.22;
    if (isConnected) {
      const atticBlock = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.06, 0.96), limestoneMat);
      atticBlock.position.y = turretBaseY + 0.53;
      atticBlock.castShadow = true;

      const atticInsetX = new THREE.Mesh(new THREE.BoxGeometry(0.99, 0.72, 0.62), basaltMat);
      atticInsetX.position.y = turretBaseY + 0.53;
      const atticInsetZ = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.99), basaltMat);
      atticInsetZ.position.y = turretBaseY + 0.53;

      const atticAccent = new THREE.Mesh(
        new THREE.BoxGeometry(1.02, 0.048, 1.02),
        accentSatinMat,
      );
      atticAccent.position.y = turretBaseY + 0.88;

      const atticCap = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.10, 1.12), sandstoneMat);
      atticCap.position.y = turretBaseY + 1.11;
      atticCap.castShadow = true;

      pG.add(atticBlock, atticInsetX, atticInsetZ, atticAccent, atticCap);
    }

    const lanternBaseY = isConnected ? turretBaseY + 1.16 : turretBaseY;
    const pedGroup = new THREE.Group();
    pedGroup.position.set(0, lanternBaseY, 0);
    const lanternPedBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.38, 0.08, 8),
      basaltMat,
    );
    lanternPedBase.position.y = 0.04;
    const lanternPedCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, 0.09, 16),
      brassMat,
    );
    lanternPedCollar.position.y = 0.12;
    pedGroup.add(lanternPedBase, lanternPedCollar);
    buildDetailedHexLanternCage(pedGroup, 0.11, 0.21, 0.40, 6, lanternMats, {
      hangingDrop: false,
      lightIntensityScale: 2.05,
      lightDistance: 19,
    });
    pG.add(pedGroup);

    gateGroup.add(pG);

    addDetailedGateLeaf(
      gateGroup,
      sideSign * (pylonOffset - 0.45),
      sideSign,
      localOutSign,
      ironMat,
      brassMat,
    );
  }

  const archSpanHalf = pylonOffset - 0.44;
  const fullArchSpan = archSpanHalf * 2;

  if (isConnected) {
    const corbelShape = new THREE.Shape();
    corbelShape.moveTo(0, 0);
    corbelShape.lineTo(0.20, 0);
    corbelShape.bezierCurveTo(0.24, 0.22, 0.46, 0.34, 0.56, 0.62);
    corbelShape.lineTo(0, 0.62);
    corbelShape.closePath();
    const corbelGeo = new THREE.ExtrudeGeometry(corbelShape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    });
    corbelGeo.translate(0, 0, -0.21);

    for (const sideSign of [-1, 1] as const) {
      const corbel = new THREE.Mesh(corbelGeo, limestoneMat);
      corbel.position.set(sideSign * (pylonOffset - 0.42), 3.84, 0);
      if (sideSign > 0) corbel.rotation.y = Math.PI;
      corbel.castShadow = true;

      const voluteBoss = new THREE.Mesh(
        new THREE.CylinderGeometry(0.068, 0.072, 0.48, 16),
        brassMat,
      );
      voluteBoss.rotation.x = Math.PI / 2;
      voluteBoss.position.set(sideSign * (pylonOffset - 0.72), 4.24, 0);
      gateGroup.add(corbel, voluteBoss);
    }

    const archCurvePts: THREE.Vector3[] = [];
    const samples = 36;
    const archHeight = (t: number) => 4.14 + Math.sin(t * Math.PI) * 0.34;
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const ax = -archSpanHalf + t * fullArchSpan;
      archCurvePts.push(new THREE.Vector3(ax, archHeight(t), 0));
    }

    for (const zOff of [-0.28, 0.28]) {
      const lowerRib = new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(archCurvePts.map((p) => new THREE.Vector3(p.x, p.y, zOff))),
          40,
          0.032,
          10,
          false,
        ),
        ironMat,
      );
      const brassChord = new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(archCurvePts.map((p) => new THREE.Vector3(p.x, p.y + 0.045, zOff))),
          40,
          0.016,
          8,
          false,
        ),
        brassMat,
      );
      gateGroup.add(lowerRib, brassChord);

      const balusterCount = 16;
      for (let bi = 1; bi < balusterCount; bi++) {
        const t = bi / balusterCount;
        const bx = -archSpanHalf + t * fullArchSpan;
        const yBot = archHeight(t) + 0.04;
        const yTop = 4.54;
        const h = yTop - yBot;
        if (h > 0.08) {
          const bal = new THREE.Mesh(
            new THREE.CylinderGeometry(0.014, 0.014, h, 8),
            ironMat,
          );
          bal.position.set(bx, yBot + h * 0.5, zOff);
          gateGroup.add(bal);
        }
        if (h > 0.19) {
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(Math.min(0.085, h * 0.36), 0.012, 8, 16),
            brassMat,
          );
          ring.position.set(bx, yBot + h * 0.5, zOff);
          gateGroup.add(ring);
        }
      }
    }

    const architrave = new THREE.Mesh(
      new THREE.BoxGeometry(fullArchSpan + 0.16, 0.14, 0.94),
      limestoneMat,
    );
    architrave.position.set(0, 4.61, 0);
    architrave.castShadow = true;
    architrave.receiveShadow = true;

    const architraveBrassTrim = new THREE.Mesh(
      new THREE.BoxGeometry(fullArchSpan + 0.22, 0.026, 0.98),
      brassMat,
    );
    architraveBrassTrim.position.set(0, 4.54, 0);

    for (let li = -2; li <= 2; li++) {
      const sx = li * (fullArchSpan * 0.18);
      const bezel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.10, 0.11, 0.024, 16),
        brassMat,
      );
      bezel.position.set(sx, 4.525, 0);
      const lens = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.075, 0.016, 14),
        lanternMats.warmLamp,
      );
      lens.position.set(sx, 4.516, 0);
      gateGroup.add(bezel, lens);
    }

    const friezeBeam = new THREE.Mesh(
      new THREE.BoxGeometry(fullArchSpan + 0.08, 0.46, 0.86),
      basaltMat,
    );
    friezeBeam.position.set(0, 4.91, 0);
    friezeBeam.castShadow = true;

    const boardW = Math.min(5.2, fullArchSpan * 0.68);
    const boardH = 0.36;
    for (const sign of [-1, 1]) {
      for (const frac of [0.58, 0.82]) {
        const tx = sign * (boardW * 0.5 + (fullArchSpan * 0.5 - boardW * 0.5) * frac);
        const triglyph = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, 0.42, 0.92),
          limestoneMat,
        );
        triglyph.position.set(tx, 4.91, 0);
        const triAccent = new THREE.Mesh(
          new THREE.BoxGeometry(0.075, 0.30, 0.94),
          accentSatinMat,
        );
        triAccent.position.set(tx, 4.91, 0);
        gateGroup.add(triglyph, triAccent);
      }
    }

    const headerFrame = new THREE.Mesh(
      new THREE.BoxGeometry(boardW + 0.14, boardH + 0.09, 0.92),
      brassMat,
    );
    headerFrame.position.set(0, 4.91, 0);
    for (const faceZ of [0.466, -0.466]) {
      const signFace = new THREE.Mesh(
        new THREE.PlaneGeometry(boardW, boardH),
        headerPlaqueMat,
      );
      signFace.position.set(0, 4.91, faceZ);
      if (faceZ < 0) signFace.rotation.y = Math.PI;
      gateGroup.add(signFace);
    }

    const corniceSoffit = new THREE.Mesh(
      new THREE.BoxGeometry(fullArchSpan + 0.24, 0.075, 0.98),
      sandstoneMat,
    );
    corniceSoffit.position.set(0, 5.178, 0);

    const dentilStep = 0.32;
    const dentilHalfCount = Math.floor((fullArchSpan * 0.48) / dentilStep);
    for (let di = -dentilHalfCount; di <= dentilHalfCount; di++) {
      const dent = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.06, 1.03),
        limestoneMat,
      );
      dent.position.set(di * dentilStep, 5.14, 0);
      gateGroup.add(dent);
    }

    const corniceCap = new THREE.Mesh(
      new THREE.BoxGeometry(fullArchSpan + 0.42, 0.11, 1.08),
      limestoneMat,
    );
    corniceCap.position.set(0, 5.27, 0);
    corniceCap.castShadow = true;

    const topAccentStrip = new THREE.Mesh(
      new THREE.BoxGeometry(fullArchSpan + 0.16, 0.044, 0.94),
      basaltMat,
    );
    topAccentStrip.position.set(0, 5.346, 0);
    const topBrassFillet = new THREE.Mesh(
      new THREE.BoxGeometry(fullArchSpan + 0.24, 0.022, 1.00),
      brassMat,
    );
    topBrassFillet.position.set(0, 5.378, 0);

    gateGroup.add(
      architrave,
      architraveBrassTrim,
      friezeBeam,
      headerFrame,
      corniceSoffit,
      corniceCap,
      topAccentStrip,
      topBrassFillet,
    );

    // Architectural Broken Swan-Neck Scroll Pediment + Flanking Acroteria Urns + Heraldic Compass Tabernacle
    const pedPlinth = new THREE.Mesh(
      new THREE.BoxGeometry(3.64, 0.16, 0.96),
      basaltMat,
    );
    pedPlinth.position.set(0, 5.47, 0);
    pedPlinth.castShadow = true;
    const pedPlinthCap = new THREE.Mesh(
      new THREE.BoxGeometry(3.72, 0.055, 1.02),
      limestoneMat,
    );
    pedPlinthCap.position.set(0, 5.575, 0);

    // Sweeping S-curved Swan-Neck Pediment Wings rising gracefully from outer acroteria UP toward central tabernacle
    const swanShape = new THREE.Shape();
    swanShape.moveTo(0.0, 0.0);
    swanShape.lineTo(1.16, 0.0);
    swanShape.lineTo(1.16, 0.64);
    swanShape.bezierCurveTo(0.86, 0.68, 0.64, 0.22, 0.24, 0.18);
    swanShape.lineTo(0.0, 0.18);
    swanShape.closePath();
    const swanGeo = new THREE.ExtrudeGeometry(swanShape, {
      depth: 0.68,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.016,
      bevelSegments: 2,
      curveSegments: 16,
    });
    swanGeo.translate(0, 0, -0.34);

    // Matching curved brass & limestone raking coping molding hugging the upper S-curve
    const copingCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.02, 0.20, 0),
      new THREE.Vector3(0.32, 0.21, 0),
      new THREE.Vector3(0.68, 0.36, 0),
      new THREE.Vector3(0.94, 0.62, 0),
      new THREE.Vector3(1.16, 0.67, 0),
    ]);
    const copingCurveGeo = new THREE.TubeGeometry(copingCurve, 18, 0.036, 8, false);

    const geos = perimGeos();
    for (const s of [-1, 1] as const) {
      const wing = new THREE.Mesh(swanGeo, limestoneMat);
      wing.position.set(s * 1.60, 5.60, 0);
      if (s > 0) wing.rotation.y = Math.PI;
      wing.castShadow = true;
      gateGroup.add(wing);

      for (const zR of [-0.30, 0.30]) {
        const rakeMold = new THREE.Mesh(copingCurveGeo, brassMat);
        rakeMold.position.set(s * 1.60, 5.60, zR);
        if (s > 0) rakeMold.rotation.y = Math.PI;
        gateGroup.add(rakeMold);
      }

      // Outer & inner turned brass spiral scroll rosettes tucked at the swan-neck curls
      for (const zFace of [-0.355, 0.355]) {
        const outerVolute = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.018, 8, 18), brassMat);
        outerVolute.position.set(s * 1.54, 5.72, zFace);
        const outerBoss = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), basaltMat);
        outerBoss.position.set(s * 1.54, 5.72, zFace);

        const innerVolute = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.022, 8, 18), brassMat);
        innerVolute.position.set(s * 0.56, 6.18, zFace);
        const innerBoss = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), brassMat);
        innerBoss.position.set(s * 0.56, 6.18, zFace);

        gateGroup.add(outerVolute, outerBoss, innerVolute, innerBoss);
      }

      // Flanking classical turned stone-and-brass urns seated on outer acroteria blocks
      const acroBlock = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.20, 0.78), sandstoneMat);
      acroBlock.position.set(s * 1.72, 5.70, 0);
      const acroUrn = new THREE.Mesh(geos.urnBody, limestoneMat);
      acroUrn.position.set(s * 1.72, 5.80, 0);
      acroUrn.scale.setScalar(0.85);
      const acroLid = new THREE.Mesh(geos.urnLid, brassMat);
      acroLid.position.set(s * 1.72, 6.14, 0);
      acroLid.scale.setScalar(0.85);
      gateGroup.add(acroBlock, acroUrn, acroLid);
    }

    // Central Sculpted Heraldic Escutcheon Tabernacle (x = 0, y = 5.60 .. 6.95)
    const centralPed = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.78, 0.82), basaltMat);
    centralPed.position.set(0, 5.99, 0);
    centralPed.castShadow = true;

    for (const px of [-0.42, 0.42]) {
      for (const pz of [-0.39, 0.39]) {
        const tPil = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.76, 0.14), limestoneMat);
        tPil.position.set(px, 5.99, pz);
        const tFoot = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.06, 0.17), brassMat);
        tFoot.position.set(px, 5.63, pz);
        const tCap = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.06, 0.17), limestoneMat);
        tCap.position.set(px, 6.35, pz);
        gateGroup.add(tPil, tFoot, tCap);
      }
    }

    for (const zOff of [0.42, -0.42]) {
      const escFrame = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.022), brassMat);
      escFrame.position.set(0, 5.99, zOff);
      const escPanel = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.54, 0.028), basaltMat);
      escPanel.position.set(0, 5.99, zOff);

      const brassWreath = new THREE.Mesh(
        new THREE.TorusGeometry(0.22, 0.022, 10, 28),
        brassMat,
      );
      brassWreath.position.set(0, 5.99, zOff + Math.sign(zOff) * 0.014);
      const shieldDisc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.19, 0.19, 0.026, 18),
        accentSatinMat,
      );
      shieldDisc.rotation.x = Math.PI / 2;
      shieldDisc.position.set(0, 5.99, zOff + Math.sign(zOff) * 0.012);
      const innerRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.125, 0.014, 8, 20),
        brassMat,
      );
      innerRing.position.set(0, 5.99, zOff + Math.sign(zOff) * 0.024);
      const shieldBoss = new THREE.Mesh(
        new THREE.SphereGeometry(0.052, 12, 8),
        brassMat,
      );
      shieldBoss.position.set(0, 5.99, zOff + Math.sign(zOff) * 0.030);

      // 8-point brass compass star rays inside the heraldic wreath
      for (let ri = 0; ri < 4; ri++) {
        const ray = new THREE.Mesh(
          new THREE.CylinderGeometry(0.008, 0.008, 0.34, 6),
          brassMat,
        );
        ray.position.set(0, 5.99, zOff + Math.sign(zOff) * 0.024);
        ray.rotation.z = (ri / 4) * Math.PI;
        gateGroup.add(ray);
      }

      gateGroup.add(escFrame, escPanel, brassWreath, shieldDisc, innerRing, shieldBoss);
    }

    const centralDent = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.055, 0.90), sandstoneMat);
    centralDent.position.set(0, 6.405, 0);
    const centralCap = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.085, 0.98), limestoneMat);
    centralCap.position.set(0, 6.475, 0);
    const centralBrassRim = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.024, 1.02), brassMat);
    centralBrassRim.position.set(0, 6.528, 0);

    // Proportional stepped octagonal cupola drum + turned brass urn spire seated flush
    const cupolaDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.33, 0.14, 8),
      basaltMat,
    );
    cupolaDrum.position.set(0, 6.61, 0);
    const finialBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.25, 0.075, 16),
      brassMat,
    );
    finialBase.position.set(0, 6.715, 0);
    const finialSpire = new THREE.Mesh(geos.urnLid, brassMat);
    finialSpire.position.set(0, 6.745, 0);
    finialSpire.scale.setScalar(1.52);

    gateGroup.add(
      pedPlinth,
      pedPlinthCap,
      centralPed,
      centralDent,
      centralCap,
      centralBrassRim,
      cupolaDrum,
      finialBase,
      finialSpire,
    );
  } else {
    const archY = (t: number) => 3.72 + Math.sin(t * Math.PI) * 1.18;
    const lowerPts: THREE.Vector3[] = [];
    const upperPts: THREE.Vector3[] = [];
    const trimPts: THREE.Vector3[] = [];
    const samples = 36;
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const ax = -archSpanHalf + t * fullArchSpan;
      const ay = archY(t);
      lowerPts.push(new THREE.Vector3(ax, ay, 0));
      upperPts.push(new THREE.Vector3(ax, ay + 0.32, 0));
      trimPts.push(new THREE.Vector3(ax, ay + 0.048, 0));
    }

    const lowerChord = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lowerPts), 44, 0.036, 10, false),
      ironMat,
    );
    const upperChord = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(upperPts), 44, 0.032, 10, false),
      ironMat,
    );
    const brassRib = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trimPts), 44, 0.018, 8, false),
      brassMat,
    );
    gateGroup.add(lowerChord, upperChord, brassRib);

    const picketCount = 24;
    for (let i = 1; i < picketCount; i++) {
      const t = i / picketCount;
      const px = -archSpanHalf + t * fullArchSpan;
      const py = archY(t);
      const radialTilt = Math.cos(t * Math.PI) * 0.22;
      const picket = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.014, 0.32, 8),
        ironMat,
      );
      picket.position.set(px, py + 0.16, 0);
      picket.rotation.z = radialTilt;
      gateGroup.add(picket);
      if (i % 2 === 0) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.085, 0.014, 8, 16),
          brassMat,
        );
        ring.position.set(px, py + 0.16, 0);
        gateGroup.add(ring);
      }
    }

    const apexY = archY(0.5);
    const apexRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.032, 10, 28), brassMat);
    apexRing.position.set(0, apexY + 0.28, 0);
    const apexDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.04, 16),
      accentSatinMat,
    );
    apexDisc.rotation.x = Math.PI / 2;
    apexDisc.position.set(0, apexY + 0.28, 0);
    const apexInner = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.018, 8, 18), brassMat);
    apexInner.position.set(0, apexY + 0.28, 0);
    const apexBoss = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), brassMat);
    apexBoss.position.set(0, apexY + 0.28, 0);
    const apexFinial = new THREE.Mesh(perimGeos().urnLid, brassMat);
    apexFinial.position.set(0, apexY + 0.60, 0);
    apexFinial.scale.setScalar(1.25);
    gateGroup.add(apexRing, apexDisc, apexInner, apexBoss, apexFinial);
  }
}

// ============================================================================
// HYPER-DETAILED HERITAGE-MODERNIST PERIMETER FENCE & CORNER BASTIONS
// ============================================================================

function buildBeveledBladeGeo(
  baseW: number,
  shoulderW: number,
  height: number,
  depth: number,
  bevel: number,
): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(baseW, 0);
  // Concave forged waist inward then flaring outward into broad lance shoulders
  s.quadraticCurveTo(baseW * 0.55, height * 0.16, shoulderW, height * 0.34);
  s.quadraticCurveTo(shoulderW * 0.85, height * 0.65, 0, height);
  s.quadraticCurveTo(-shoulderW * 0.85, height * 0.65, -shoulderW, height * 0.34);
  s.quadraticCurveTo(-baseW * 0.55, height * 0.16, -baseW, 0);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

function getSharedPerimeterGeos() {
  const urnPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.14, 0.0),
    new THREE.Vector2(0.145, 0.025),
    new THREE.Vector2(0.095, 0.055),
    new THREE.Vector2(0.068, 0.10),
    new THREE.Vector2(0.165, 0.195),
    new THREE.Vector2(0.18, 0.255),
    new THREE.Vector2(0.16, 0.305),
    new THREE.Vector2(0.105, 0.35),
    new THREE.Vector2(0.15, 0.395),
    new THREE.Vector2(0.132, 0.415),
    new THREE.Vector2(0.001, 0.405),
  ];
  const urnBody = new THREE.LatheGeometry(urnPts, 24);
  urnBody.computeVertexNormals();

  const urnLidPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.135, 0.0),
    new THREE.Vector2(0.10, 0.055),
    new THREE.Vector2(0.045, 0.11),
    new THREE.Vector2(0.056, 0.15),
    new THREE.Vector2(0.026, 0.20),
    new THREE.Vector2(0.001, 0.25),
  ];
  const urnLid = new THREE.LatheGeometry(urnLidPts, 22);
  urnLid.computeVertexNormals();

  const urnHandleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.115, 0.34, 0),
    new THREE.Vector3(0.225, 0.36, 0),
    new THREE.Vector3(0.245, 0.27, 0),
    new THREE.Vector3(0.165, 0.20, 0),
  ]);
  const urnHandle = new THREE.TubeGeometry(urnHandleCurve, 16, 0.016, 8, false);

  const scrollPts = [
    new THREE.Vector3(0.0, 0.0, 0),
    new THREE.Vector3(0.075, 0.095, 0),
    new THREE.Vector3(0.175, 0.125, 0),
    new THREE.Vector3(0.245, 0.065, 0),
    new THREE.Vector3(0.230, -0.02, 0),
    new THREE.Vector3(0.165, -0.025, 0),
    new THREE.Vector3(0.145, 0.022, 0),
  ];
  const scrollTube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(scrollPts), 14, 0.011, 6, false);

  // Real-life Forged Wrought-Iron Lance Spearhead + Imperial Fleur-de-Lis Calyx Petals
  const mainSpearGeo = buildBeveledBladeGeo(0.014, 0.036, 0.145, 0.010, 0.005);
  const stdSpearGeo = buildBeveledBladeGeo(0.018, 0.044, 0.195, 0.012, 0.006);
  const dogSpearGeo = buildBeveledBladeGeo(0.010, 0.024, 0.092, 0.008, 0.004);

  // Turned brass/iron astragal spool collar mounted cleanly beneath each spear blade
  const collarPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.024, 0.0),
    new THREE.Vector2(0.028, 0.009),
    new THREE.Vector2(0.016, 0.019),
    new THREE.Vector2(0.025, 0.030),
    new THREE.Vector2(0.016, 0.038),
    new THREE.Vector2(0.001, 0.038),
  ];
  const spearCollarGeo = new THREE.LatheGeometry(collarPts, 14);
  spearCollarGeo.computeVertexNormals();

  // Flared side petal wing for fleur-de-lis standard spears
  const wingCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.008, 0.0, 0),
    new THREE.Vector3(0.046, 0.032, 0),
    new THREE.Vector3(0.058, 0.072, 0),
    new THREE.Vector3(0.038, 0.096, 0),
  ]);
  const fleurWingGeo = new THREE.TubeGeometry(wingCurve, 12, 0.0085, 6, false);

  return {
    urnBody,
    urnLid,
    urnHandle,
    scrollTube,
    mainSpearGeo,
    stdSpearGeo,
    dogSpearGeo,
    spearCollarGeo,
    fleurWingGeo,
  };
}

let _perimGeos: ReturnType<typeof getSharedPerimeterGeos> | null = null;
function perimGeos() {
  if (!_perimGeos) _perimGeos = getSharedPerimeterGeos();
  return _perimGeos;
}

function buildPerimeterFenceBay(
  parent: THREE.Group,
  cx: number,
  cz: number,
  rotY: number,
  bayLen: number,
  basaltMat: THREE.Material,
  limestoneMat: THREE.Material,
  sandstoneMat: THREE.Material,
  brassMat: THREE.Material,
  ironMat: THREE.Material,
  accentMat: THREE.Material,
): void {
  const bay = new THREE.Group();
  bay.position.set(cx, 0, cz);
  bay.rotation.y = rotY;
  const geos = perimGeos();

  // 1. Multi-course Stepped Basalt, Coffered Sandstone, Limestone Picture-Frames & Coping (y = 0 .. 0.69m)
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(bayLen, 0.18, 0.56), basaltMat);
  plinth.position.y = 0.09;
  plinth.castShadow = true;
  plinth.receiveShadow = true;

  const baseBelt = new THREE.Mesh(new THREE.BoxGeometry(bayLen, 0.065, 0.50), limestoneMat);
  baseBelt.position.y = 0.212;
  baseBelt.receiveShadow = true;

  const dadoWall = new THREE.Mesh(new THREE.BoxGeometry(bayLen, 0.30, 0.40), sandstoneMat);
  dadoWall.position.y = 0.395;
  dadoWall.castShadow = true;
  dadoWall.receiveShadow = true;

  // Coffered basalt dado panels framed by sculpted limestone surrounds + cast-brass sunburst rosettes
  const usableBay = Math.max(1.2, bayLen - 0.36);
  const cofferCount = bayLen >= 3.2 ? 2 : 1;
  const cofferW = cofferCount === 2 ? Math.max(0.55, usableBay * 0.42) : Math.max(0.6, usableBay * 0.78);
  const cofferXs =
    cofferCount === 2 ? [-usableBay * 0.26, usableBay * 0.26] : [0];

  for (const sx of cofferXs) {
    const outerFrame = new THREE.Mesh(
      new THREE.BoxGeometry(cofferW + 0.10, 0.23, 0.415),
      limestoneMat,
    );
    outerFrame.position.set(sx, 0.395, 0);
    const cofferPanel = new THREE.Mesh(
      new THREE.BoxGeometry(cofferW, 0.175, 0.432),
      basaltMat,
    );
    cofferPanel.position.set(sx, 0.395, 0);
    bay.add(outerFrame, cofferPanel);

    for (const sz of [-0.222, 0.222]) {
      const rRing = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.009, 6, 14), brassMat);
      rRing.position.set(sx, 0.395, sz);
      const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.040, 0.018, 10), brassMat);
      boss.rotation.x = Math.PI / 2;
      boss.position.set(sx, 0.395, sz);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), basaltMat);
      knob.position.set(sx, 0.395, sz + Math.sign(sz) * 0.008);
      bay.add(rRing, boss, knob);
    }
  }

  if (cofferCount === 2) {
    const centerStile = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.31, 0.45), limestoneMat);
    centerStile.position.y = 0.395;
    const centerFlute = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.22, 0.464), basaltMat);
    centerFlute.position.y = 0.395;
    bay.add(centerStile, centerFlute);
  }

  // Carved bracketed dentils tucked under overhanging limestone coping
  const dentCount = Math.max(5, Math.floor(bayLen / 0.42));
  for (let di = 0; di < dentCount; di++) {
    const dx = -bayLen * 0.45 + (di / Math.max(1, dentCount - 1)) * (bayLen * 0.90);
    const dent = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.045, 0.49), limestoneMat);
    dent.position.set(dx, 0.562, 0);
    bay.add(dent);
  }

  // Articulated stone coping blocks with crisp ashlar joints + chamfered saddle
  const coping = new THREE.Mesh(new THREE.BoxGeometry(bayLen, 0.072, 0.55), limestoneMat);
  coping.position.y = 0.618;
  coping.castShadow = true;
  coping.receiveShadow = true;

  const jointCount = Math.max(3, Math.floor(bayLen / 0.95));
  for (let ji = 1; ji < jointCount; ji++) {
    const jx = -bayLen * 0.5 + (ji / jointCount) * bayLen;
    const joint = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.078, 0.562), basaltMat);
    joint.position.set(jx, 0.618, 0);
    bay.add(joint);
  }

  const saddle = new THREE.Mesh(new THREE.BoxGeometry(bayLen, 0.036, 0.42), sandstoneMat);
  saddle.position.y = 0.672;

  bay.add(plinth, baseBelt, dadoWall, coping, saddle);

  // 2. Forged Wrought-Iron & Brass Palisade Grille (y = 0.69 .. 1.78m) with end anchor shoes
  const railSpan = bayLen;
  const shoeBar = new THREE.Mesh(new THREE.BoxGeometry(railSpan, 0.044, 0.068), ironMat);
  shoeBar.position.y = 0.71;
  const dogRail = new THREE.Mesh(new THREE.BoxGeometry(railSpan, 0.036, 0.050), ironMat);
  dogRail.position.y = 0.90;
  const friezeBot = new THREE.Mesh(new THREE.BoxGeometry(railSpan, 0.040, 0.054), ironMat);
  friezeBot.position.y = 1.28;
  const friezeTop = new THREE.Mesh(new THREE.BoxGeometry(railSpan, 0.050, 0.064), ironMat);
  friezeTop.position.y = 1.46;
  friezeTop.castShadow = true;
  const topBrassTrim = new THREE.Mesh(new THREE.BoxGeometry(railSpan, 0.014, 0.072), brassMat);
  topBrassTrim.position.y = 1.49;
  bay.add(shoeBar, dogRail, friezeBot, friezeTop, topBrassTrim);

  // Cast-iron wall-anchor flange brackets at both bay ends so rails tie cleanly into masonry piers/pylons
  for (const ex of [-railSpan * 0.5 + 0.055, railSpan * 0.5 - 0.055]) {
    for (const ry of [0.90, 1.28, 1.46]) {
      const wallFlange = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.088, 0.095), brassMat);
      wallFlange.position.set(ex, ry, 0);
      bay.add(wallFlange);
    }
  }

  const picketCount = Math.max(7, Math.round((bayLen - 0.24) / 0.35));
  const pitch = (railSpan - 0.22) / (picketCount + 1);
  const startX = -(railSpan - 0.22) * 0.5 + pitch;

  const mainShaftGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.80, 8);
  const stdShaftGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.91, 8);
  const knuckleGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.038, 8);
  const friezeRingGeo = new THREE.TorusGeometry(0.070, 0.012, 6, 12);
  const innerRingGeo = new THREE.TorusGeometry(0.036, 0.008, 6, 10);
  const dogShaftGeo = new THREE.CylinderGeometry(0.010, 0.010, 0.27, 8);
  const rivetBossGeo = new THREE.SphereGeometry(0.012, 8, 6);

  for (let i = 0; i < picketCount; i++) {
    const px = startX + i * pitch;
    const isStd = i % 4 === 0;
    const shaft = new THREE.Mesh(isStd ? stdShaftGeo : mainShaftGeo, ironMat);
    shaft.position.set(px, isStd ? 1.165 : 1.10, 0);
    bay.add(shaft);

    // Forged base shoe & rail knuckle collars
    const pShoe = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.028, 0.044), brassMat);
    pShoe.position.set(px, 0.742, 0);
    bay.add(pShoe);

    for (const cy of [0.90, 1.28, 1.46]) {
      const col = new THREE.Mesh(knuckleGeo, ironMat);
      col.position.set(px, cy, 0);
      bay.add(col);
    }

    if (isStd) {
      // Imperial Fleur-de-Lis Standard Spearhead: turned brass astragal collar + side lotus petals + beveled forged lance blade
      const collar = new THREE.Mesh(geos.spearCollarGeo, brassMat);
      collar.position.set(px, 1.62, 0);
      collar.scale.setScalar(1.18);
      const blade = new THREE.Mesh(geos.stdSpearGeo, ironMat);
      blade.position.set(px, 1.652, 0);
      const centerStud = new THREE.Mesh(rivetBossGeo, brassMat);
      centerStud.position.set(px, 1.718, 0);
      bay.add(collar, blade, centerStud);

      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(geos.fleurWingGeo, brassMat);
        wing.position.set(px, 1.655, 0);
        wing.scale.set(side, 1, 1);
        bay.add(wing);
      }
    } else {
      // Forged Broad-Lance Picket Spearhead: iron neck collar + sculpted beveled blade + brass rivet pin
      const collar = new THREE.Mesh(geos.spearCollarGeo, ironMat);
      collar.position.set(px, 1.50, 0);
      collar.scale.setScalar(0.92);
      const blade = new THREE.Mesh(geos.mainSpearGeo, ironMat);
      blade.position.set(px, 1.53, 0);
      const neckBead = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 6, 12), brassMat);
      neckBead.rotation.x = Math.PI / 2;
      neckBead.position.set(px, 1.522, 0);
      bay.add(collar, neckBead, blade);
    }
  }

  for (let i = 0; i <= picketCount; i++) {
    const gapX = -(railSpan - 0.22) * 0.5 + (i + 0.5) * pitch;
    const ring = new THREE.Mesh(friezeRingGeo, ironMat);
    ring.position.set(gapX, 1.37, 0);
    bay.add(ring);

    if (i % 2 === 0) {
      const inner = new THREE.Mesh(innerRingGeo, brassMat);
      inner.position.set(gapX, 1.37, 0);
      bay.add(inner);
    }

    if (i > 0 && i < picketCount && Math.abs(gapX) > 0.36) {
      const dog = new THREE.Mesh(dogShaftGeo, ironMat);
      dog.position.set(gapX, 0.845, 0);
      const dCollar = new THREE.Mesh(geos.spearCollarGeo, brassMat);
      dCollar.position.set(gapX, 0.98, 0);
      dCollar.scale.setScalar(0.72);
      const dogTip = new THREE.Mesh(geos.dogSpearGeo, ironMat);
      dogTip.position.set(gapX, 1.004, 0);
      bay.add(dog, dCollar, dogTip);
    }
  }

  // 3. Central Forged C-Scrollwork & Heritage Heraldic Sunburst Crest (x = 0, y = 1.09)
  const medOuter = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.017, 8, 20), ironMat);
  medOuter.position.set(0, 1.09, 0);
  const medInner = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.013, 8, 18), brassMat);
  medInner.position.set(0, 1.09, 0);
  const crestPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.112, 0.112, 0.024, 16),
    accentMat,
  );
  crestPlate.rotation.x = Math.PI / 2;
  crestPlate.position.set(0, 1.09, 0);
  const crestCompassRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.068, 0.008, 6, 16),
    brassMat,
  );
  crestCompassRing.position.set(0, 1.09, 0);
  const crestCenterBoss = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), brassMat);
  crestCenterBoss.position.set(0, 1.09, 0);
  bay.add(medOuter, medInner, crestPlate, crestCompassRing, crestCenterBoss);

  // 4 cardinal forged brass finial lugs bridging outer & inner rings
  for (let ri = 0; ri < 4; ri++) {
    const ra = (ri / 4) * Math.PI * 2;
    const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.013, 0.09, 6), brassMat);
    lug.position.set(Math.cos(ra) * 0.15, 1.09 + Math.sin(ra) * 0.15, 0);
    lug.rotation.z = ra - Math.PI / 2;
    bay.add(lug);
  }

  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const scroll = new THREE.Mesh(geos.scrollTube, sx * sy > 0 ? brassMat : ironMat);
      scroll.position.set(sx * 0.15, 1.09, 0);
      scroll.scale.set(sx, sy, 1);
      bay.add(scroll);
    }
  }

  parent.add(bay);
}

function buildPerimeterPierOrBastion(
  parent: THREE.Group,
  x: number,
  z: number,
  kind: 'urn' | 'lantern' | 'corner-bastion',
  basaltMat: THREE.Material,
  limestoneMat: THREE.Material,
  sandstoneMat: THREE.Material,
  brassMat: THREE.Material,
  ironMat: THREE.Material,
  accentMat: THREE.Material,
  lanternMats: HeritageLanternMaterialSet,
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const isCorner = kind === 'corner-bastion';
  const s = isCorner ? 1.24 : 1.0;
  const geos = perimGeos();

  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.86 * s, 0.18, 0.86 * s), basaltMat);
  foot.position.y = 0.09;
  foot.castShadow = true;
  foot.receiveShadow = true;

  const plinthBelt = new THREE.Mesh(new THREE.BoxGeometry(0.78 * s, 0.08, 0.78 * s), limestoneMat);
  plinthBelt.position.y = 0.22;

  const shaftH = isCorner ? 1.50 : 1.26;
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.58 * s, shaftH, 0.58 * s), sandstoneMat);
  core.position.y = 0.26 + shaftH * 0.5;
  core.castShadow = true;
  core.receiveShadow = true;

  const panelX = new THREE.Mesh(
    new THREE.BoxGeometry(0.60 * s, shaftH * 0.76, 0.34 * s),
    basaltMat,
  );
  panelX.position.y = 0.26 + shaftH * 0.50;
  const panelZ = new THREE.Mesh(
    new THREE.BoxGeometry(0.34 * s, shaftH * 0.76, 0.60 * s),
    basaltMat,
  );
  panelZ.position.y = 0.26 + shaftH * 0.50;

  // 4 Continuous Fluted Carved Limestone Corner Pilasters with Attic Plinth Shoes & Capitals (zero clipping bands!)
  for (const cx of [-0.23 * s, 0.23 * s]) {
    for (const cz of [-0.23 * s, 0.23 * s]) {
      const pilShoe = new THREE.Mesh(
        new THREE.BoxGeometry(0.20 * s, 0.08, 0.20 * s),
        basaltMat,
      );
      pilShoe.position.set(cx, 0.30, cz);
      const pilBrassFoot = new THREE.Mesh(
        new THREE.BoxGeometry(0.185 * s, 0.025, 0.185 * s),
        brassMat,
      );
      pilBrassFoot.position.set(cx, 0.352, cz);

      const quoin = new THREE.Mesh(
        new THREE.BoxGeometry(0.16 * s, shaftH - 0.12, 0.16 * s),
        limestoneMat,
      );
      quoin.position.set(cx, 0.26 + shaftH * 0.5, cz);
      quoin.castShadow = true;

      const fluteX = new THREE.Mesh(
        new THREE.BoxGeometry(0.022 * s, shaftH - 0.24, 0.172 * s),
        basaltMat,
      );
      fluteX.position.set(cx, 0.26 + shaftH * 0.5, cz);
      const fluteZ = new THREE.Mesh(
        new THREE.BoxGeometry(0.172 * s, shaftH - 0.24, 0.022 * s),
        basaltMat,
      );
      fluteZ.position.set(cx, 0.26 + shaftH * 0.5, cz);

      const pilCap = new THREE.Mesh(
        new THREE.BoxGeometry(0.20 * s, 0.075, 0.20 * s),
        limestoneMat,
      );
      pilCap.position.set(cx, 0.26 + shaftH - 0.04, cz);
      g.add(pilShoe, pilBrassFoot, quoin, fluteX, fluteZ, pilCap);
    }
  }

  // Ornate Brass-Framed Escutcheon Cartouche & 8-Petal Cast-Brass Sunburst Rosette on all 4 faces
  const faceDist = 0.305 * s;
  const midY = 0.26 + shaftH * 0.50;
  for (const [fx, fz, ry] of [
    [0, faceDist, 0],
    [0, -faceDist, Math.PI],
    [faceDist, 0, Math.PI / 2],
    [-faceDist, 0, -Math.PI / 2],
  ] as Array<[number, number, number]>) {
    const faceG = new THREE.Group();
    faceG.position.set(fx, 0, fz);
    faceG.rotation.y = ry;

    const plaqueFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.22 * s, shaftH * 0.56, 0.018),
      brassMat,
    );
    plaqueFrame.position.set(0, midY, 0.006);
    const plaqueInset = new THREE.Mesh(
      new THREE.BoxGeometry(0.17 * s, shaftH * 0.50, 0.022),
      basaltMat,
    );
    plaqueInset.position.set(0, midY, 0.008);

    // Subtle patinated slate-bronze vertical heraldic flute (no bright cyan rectangle!)
    const heraldicStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.052 * s, shaftH * 0.26, 0.018),
      accentMat,
    );
    heraldicStrip.position.set(0, midY - 0.14 * s, 0.016);
    const stripRim = new THREE.Mesh(
      new THREE.BoxGeometry(0.074 * s, shaftH * 0.28, 0.012),
      brassMat,
    );
    stripRim.position.set(0, midY - 0.14 * s, 0.013);

    // 8-Petal Sculpted Cast-Brass Sunburst Rosette above plaque strip
    const rosY = midY + 0.16 * s;
    const rRing = new THREE.Mesh(new THREE.TorusGeometry(0.062 * s, 0.010, 8, 18), brassMat);
    rRing.position.set(0, rosY, 0.022);
    const rDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.056 * s, 0.060 * s, 0.018, 12), accentMat);
    rDisc.rotation.x = Math.PI / 2;
    rDisc.position.set(0, rosY, 0.018);
    const rBoss = new THREE.Mesh(new THREE.SphereGeometry(0.022 * s, 10, 8), brassMat);
    rBoss.position.set(0, rosY, 0.028);
    faceG.add(plaqueFrame, plaqueInset, stripRim, heraldicStrip, rRing, rDisc, rBoss);

    for (let pi = 0; pi < 8; pi++) {
      const pa = (pi / 8) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.SphereGeometry(0.014 * s, 6, 5), brassMat);
      petal.position.set(Math.cos(pa) * 0.044 * s, rosY + Math.sin(pa) * 0.044 * s, 0.026);
      faceG.add(petal);
    }

    // 4 Corner brass escutcheon rivets
    for (const rx of [-0.085 * s, 0.085 * s]) {
      for (const ryR of [-shaftH * 0.24, shaftH * 0.24]) {
        const riv = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 5), brassMat);
        riv.position.set(rx, midY + ryR, 0.019);
        faceG.add(riv);
      }
    }

    g.add(faceG);
  }

  const topY = 0.26 + shaftH;
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.68 * s, 0.075, 0.68 * s), basaltMat);
  neck.position.y = topY + 0.03;

  for (const d of [-0.20 * s, 0, 0.20 * s]) {
    const dx = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.045, 0.74 * s), limestoneMat);
    dx.position.set(d, topY + 0.085, 0);
    const dz = new THREE.Mesh(new THREE.BoxGeometry(0.74 * s, 0.045, 0.068), limestoneMat);
    dz.position.set(0, topY + 0.085, d);
    g.add(dx, dz);
  }

  const corn1 = new THREE.Mesh(new THREE.BoxGeometry(0.80 * s, 0.08, 0.80 * s), limestoneMat);
  corn1.position.y = topY + 0.14;
  corn1.castShadow = true;
  const corn2 = new THREE.Mesh(new THREE.BoxGeometry(0.88 * s, 0.065, 0.88 * s), sandstoneMat);
  corn2.position.y = topY + 0.21;
  corn2.castShadow = true;
  const capTrim = new THREE.Mesh(new THREE.BoxGeometry(0.90 * s, 0.022, 0.90 * s), brassMat);
  capTrim.position.y = topY + 0.252;

  g.add(foot, plinthBelt, core, panelX, panelZ, neck, corn1, corn2, capTrim);

  const finialBaseY = topY + 0.265;
  if (kind === 'urn') {
    const uSocle = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.055, 0.40), basaltMat);
    uSocle.position.y = finialBaseY + 0.028;
    const uRingSocle = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.185, 0.045, 16), brassMat);
    uRingSocle.position.y = finialBaseY + 0.072;
    const uBody = new THREE.Mesh(geos.urnBody, limestoneMat);
    uBody.position.y = finialBaseY + 0.095;
    uBody.castShadow = true;
    const uCollar = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.015, 8, 20), brassMat);
    uCollar.rotation.x = Math.PI / 2;
    uCollar.position.y = finialBaseY + 0.34;
    const uLid = new THREE.Mesh(geos.urnLid, brassMat);
    uLid.position.y = finialBaseY + 0.50;
    g.add(uSocle, uRingSocle, uBody, uCollar, uLid);

    for (const hSide of [-1, 1]) {
      const hMesh = new THREE.Mesh(geos.urnHandle, brassMat);
      hMesh.position.y = finialBaseY + 0.095;
      hMesh.scale.set(hSide, 1, 1);
      g.add(hMesh);
    }
  } else {
    const lPed = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18 * s, 0.23 * s, 0.08, 12),
      basaltMat,
    );
    lPed.position.y = finialBaseY + 0.04;
    const lNeck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11 * s, 0.15 * s, 0.10, 12),
      brassMat,
    );
    lNeck.position.y = finialBaseY + 0.125;
    g.add(lPed, lNeck);

    // 4 Corner diagonal wrought-iron S-scroll buttresses hugging the lantern pedestal base cleanly
    const buttressCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.15 * s, 0.14, 0),
      new THREE.Vector3(0.21 * s, 0.10, 0),
      new THREE.Vector3(0.25 * s, 0.02, 0),
    ]);
    const buttressGeo = new THREE.TubeGeometry(buttressCurve, 10, 0.013, 6, false);
    for (let bi = 0; bi < 4; bi++) {
      const bAngle = (bi / 4) * Math.PI * 2 + Math.PI / 4;
      const bButtress = new THREE.Mesh(buttressGeo, brassMat);
      bButtress.position.y = finialBaseY;
      bButtress.rotation.y = bAngle;
      g.add(bButtress);
    }

    // Real pooled point light on ALL lantern piers and corner bastions (WorldEngine pools the closest 18-26 lights!)
    buildDetailedHexLanternCage(
      g,
      finialBaseY + 0.175,
      isCorner ? 0.17 : 0.14,
      isCorner ? 0.34 : 0.27,
      6,
      lanternMats,
      {
        hangingDrop: false,
        withLight: true,
        lightIntensityScale: isCorner ? 2.25 : 1.95,
        lightDistance: isCorner ? 18 : 15,
      },
    );
  }

  parent.add(g);
}

/**
 * Builds the complete ultra-detailed perimeter masonry dwarf walls, wrought-iron palisade
 * grilles with realistic forged lance spearheads, intermediate urn/lantern piers, and 4 corner bastions
 * with zero air gaps at gatehouse pylons or corners.
 */
export function buildDetailedPrecinctPerimeter(
  group: THREE.Group,
  spec: EastPortfolioPrecinctSpec,
  plazaTopY: number,
  mats: PortfolioCampusMaterials,
  archAccentMat: THREE.Material,
  lanternMats: HeritageLanternMaterialSet,
): void {
  const basaltMat = getCarvedCharcoalBasaltMat(mats);
  const limestoneMat = lanternMats.carvedLimestone ?? mats.sandstoneMat;
  const sandstoneMat = mats.sandstoneMat;
  const brassMat = mats.brassMat;
  const ironMat = lanternMats.wroughtIron;
  const accentInfo = resolveAccentPalette(archAccentMat);
  const accentSatinMat = getRestrainedSatinAccentMat(mats, archAccentMat, accentInfo.hex);

  const perimeterGroup = new THREE.Group();
  perimeterGroup.position.y = plazaTopY;

  const buildSide = (fixedAxis: 'x' | 'z', fixedVal: number, spanHalf: number) => {
    // Gate pylon outer dado reaches gateHalfW + 0.84, shaft reaches gateHalfW + 0.77.
    // Corner bastion shaft reaches spanHalf - 0.36, plinth reaches spanHalf - 0.53.
    const gateEmbed = spec.gateHalfW + 0.72;
    const cornerEmbed = spanHalf - 0.30;
    const pierJoinHalf = 0.25; // embeds 4cm cleanly inside intermediate pier core (0.29)

    const bayAnchorStart = spec.gateHalfW + 0.78;
    const bayAnchorEnd = spanHalf - 0.38;
    const totalRun = Math.max(2.0, bayAnchorEnd - bayAnchorStart);
    const bayCount = Math.max(3, Math.round(totalRun / 5.2));
    const bayStep = totalRun / bayCount;
    const rotY = fixedAxis === 'x' ? Math.PI / 2 : 0;

    for (const sign of [-1, 1] as const) {
      for (let bi = 0; bi < bayCount; bi++) {
        const j0 = bayAnchorStart + bi * bayStep;
        const j1 = bayAnchorStart + (bi + 1) * bayStep;
        const segStart = bi === 0 ? gateEmbed : j0 + pierJoinHalf;
        const segEnd = bi === bayCount - 1 ? cornerEmbed : j1 - pierJoinHalf;
        const bayLen = Math.max(0.8, segEnd - segStart);
        const midAlong = sign * ((segStart + segEnd) * 0.5);

        const bx = fixedAxis === 'x' ? fixedVal : midAlong;
        const bz = fixedAxis === 'z' ? fixedVal : midAlong;
        buildPerimeterFenceBay(
          perimeterGroup,
          bx,
          bz,
          rotY,
          bayLen,
          basaltMat,
          limestoneMat,
          sandstoneMat,
          brassMat,
          ironMat,
          accentSatinMat,
        );

        // Intermediate pier at junction between bays (skip bi === bayCount - 1 which meets corner bastion)
        if (bi < bayCount - 1) {
          const pierAlong = sign * j1;
          const px = fixedAxis === 'x' ? fixedVal : pierAlong;
          const pz = fixedAxis === 'z' ? fixedVal : pierAlong;
          buildPerimeterPierOrBastion(
            perimeterGroup,
            px,
            pz,
            bi % 2 === 0 ? 'lantern' : 'urn',
            basaltMat,
            limestoneMat,
            sandstoneMat,
            brassMat,
            ironMat,
            accentSatinMat,
            lanternMats,
          );
        }
      }
    }
  };

  buildSide('z', -spec.halfZ, spec.halfX);
  buildSide('z', spec.halfZ, spec.halfX);
  buildSide('x', -spec.halfX, spec.halfZ);
  buildSide('x', spec.halfX, spec.halfZ);

  // 4 Grand Corner Bastions with glowing Hex Cupola Lanterns
  for (const cx of [-spec.halfX, spec.halfX]) {
    for (const cz of [-spec.halfZ, spec.halfZ]) {
      buildPerimeterPierOrBastion(
        perimeterGroup,
        cx,
        cz,
        'corner-bastion',
        basaltMat,
        limestoneMat,
        sandstoneMat,
        brassMat,
        ironMat,
        accentSatinMat,
        lanternMats,
      );
    }
  }

  group.add(perimeterGroup);
}

// ============================================================================
// ULTRA-DETAILED HERITAGE-MODERNIST WAYFINDING ENTRANCE STELE PAVILION
// ============================================================================

export function buildDetailedEntranceStele(
  parent: THREE.Group,
  x: number,
  z: number,
  title: string,
  subtitle: string,
  accentHex: string,
  mats: PortfolioCampusMaterials,
  lanternMats: HeritageLanternMaterialSet,
): void {
  const stele = new THREE.Group();
  stele.position.set(x, 0.1, z);
  stele.rotation.y = 0.28;

  const basaltMat = getCarvedCharcoalBasaltMat(mats);
  const limestoneMat = lanternMats.carvedLimestone ?? mats.sandstoneMat;
  const sandstoneMat = mats.sandstoneMat;
  const brassMat = mats.brassMat;
  const ironMat = lanternMats.wroughtIron;
  const accentSatinMat = getRestrainedSatinAccentMat(mats, mats.cyanAccentMat, accentHex);

  const darkOakWoodMat = getCachedMaterial(mats.textures, 'east-stele-dark-oak-v2', () =>
    new THREE.MeshStandardMaterial({
      map: mats.textures.woodMap,
      normalMap: mats.textures.woodNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      color: 0xa87856,
      roughness: 0.62,
      metalness: 0.05,
    }),
  );

  // 1. Stepped Carved Basalt, Limestone & Timber Pedestal Plinth (y = 0 .. 0.42m)
  const subPlinth = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.16, 1.22), basaltMat);
  subPlinth.position.y = 0.08;
  subPlinth.castShadow = true;
  subPlinth.receiveShadow = true;

  const waterTable = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.09, 1.08), limestoneMat);
  waterTable.position.y = 0.205;
  waterTable.receiveShadow = true;

  const upperDado = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.12, 0.94), darkOakWoodMat);
  upperDado.position.y = 0.31;
  upperDado.castShadow = true;

  const plinthBrassLip = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.024, 0.98), brassMat);
  plinthBrassLip.position.y = 0.382;

  for (const bx of [-0.88, 0, 0.88]) {
    for (const bz of [-0.48, 0.48]) {
      const dadoPanel = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.075, 0.022), basaltMat);
      dadoPanel.position.set(bx, 0.31, bz);
      const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.016, 10), brassMat);
      boss.rotation.x = Math.PI / 2;
      boss.position.set(bx, 0.31, bz + Math.sign(bz) * 0.012);
      stele.add(dadoPanel, boss);
    }
  }
  stele.add(subPlinth, waterTable, upperDado, plinthBrassLip);

  // 2. Flanking Turned & Fluted Classical Twin Columns + Carved Scroll Corbels (sx = ±1.06)
  const atticBaseGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.145, 0),
      new THREE.Vector2(0.142, 0.03),
      new THREE.Vector2(0.115, 0.055),
      new THREE.Vector2(0.126, 0.078),
      new THREE.Vector2(0.104, 0.098),
      new THREE.Vector2(0, 0.098),
    ],
    18,
  );
  const colCapGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.102, 0),
      new THREE.Vector2(0.128, 0.04),
      new THREE.Vector2(0.155, 0.11),
      new THREE.Vector2(0.160, 0.14),
      new THREE.Vector2(0, 0.14),
    ],
    18,
  );

  for (const sx of [-1.06, 1.06]) {
    const colShoe = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.10, 0.34), basaltMat);
    colShoe.position.set(sx, 0.444, 0);
    const colAttic = new THREE.Mesh(atticBaseGeo, brassMat);
    colAttic.position.set(sx, 0.494, 0);
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.098, 0.110, 1.46, 18),
      darkOakWoodMat,
    );
    shaft.position.set(sx, 1.32, 0);
    shaft.castShadow = true;

    const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.110, 0.013, 8, 18), brassMat);
    midRing.rotation.x = Math.PI / 2;
    midRing.position.set(sx, 1.32, 0);

    for (let fi = 0; fi < 6; fi++) {
      const fa = (fi / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(
        new THREE.CylinderGeometry(0.011, 0.011, 1.36, 6),
        brassMat,
      );
      rib.position.set(sx + Math.cos(fa) * 0.103, 1.32, Math.sin(fa) * 0.103);
      stele.add(rib);
    }

    const cap = new THREE.Mesh(colCapGeo, limestoneMat);
    cap.position.set(sx, 2.05, 0);
    const abacus = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.052, 0.36), brassMat);
    abacus.position.set(sx, 2.216, 0);
    stele.add(colShoe, colAttic, shaft, midRing, cap, abacus);

    // Front & back curved timber/limestone canopy brackets under eaves
    for (const sz of [-1, 1]) {
      const bCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, 1.88, sz * 0.11),
        new THREE.Vector3(sx, 2.06, sz * 0.25),
        new THREE.Vector3(sx, 2.22, sz * 0.34),
      ]);
      const bracket = new THREE.Mesh(
        new THREE.TubeGeometry(bCurve, 10, 0.022, 8, false),
        ironMat,
      );
      stele.add(bracket);
    }
  }

  // 3. Lower Molded Sill Apron & Brass Scroll Medallion between columns (y = 0.68)
  const lowerSill = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.085, 0.24), limestoneMat);
  lowerSill.position.set(0, 0.72, 0);
  const lowerSillBrass = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.022, 0.26), brassMat);
  lowerSillBrass.position.set(0, 0.774, 0);
  stele.add(lowerSill, lowerSillBrass);

  // 4. Ornate Double-Sided Framed Plaque + Corner Escutcheon Clasps + Picture Lamps (y = 1.34)
  const plaqueTex = mats.textures.createSignTexture(title, subtitle, accentHex);
  const plaqueMat = new THREE.MeshStandardMaterial({
    map: plaqueTex,
    roughness: 0.44,
    metalness: 0.08,
  });

  const boardW = 1.84;
  const boardH = 0.92;
  const boardY = 1.34;
  const backing = new THREE.Mesh(
    new THREE.BoxGeometry(boardW + 0.16, boardH + 0.16, 0.15),
    basaltMat,
  );
  backing.position.set(0, boardY, 0);
  backing.castShadow = true;
  backing.receiveShadow = true;

  const brassBezel = new THREE.Mesh(
    new THREE.BoxGeometry(boardW + 0.10, boardH + 0.10, 0.165),
    brassMat,
  );
  brassBezel.position.set(0, boardY, 0);
  stele.add(backing, brassBezel);

  for (const cx of [-1, 1]) {
    for (const cy of [-1, 1]) {
      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.095, 0.19), ironMat);
      clasp.position.set(cx * (boardW * 0.5 + 0.025), boardY + cy * (boardH * 0.5 + 0.025), 0);
      stele.add(clasp);
      for (const rz of [-0.10, 0.10]) {
        const riv = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.016, 8), brassMat);
        riv.rotation.x = Math.PI / 2;
        riv.position.set(clasp.position.x, clasp.position.y, rz);
        stele.add(riv);
      }
    }
  }

  for (const faceZ of [0.086, -0.086]) {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(boardW, boardH), plaqueMat);
    face.position.set(0, boardY, faceZ);
    if (faceZ < 0) face.rotation.y = Math.PI;
    stele.add(face);

    // Miniature warm picture gallery light illuminating each side of the plaque
    const dir = Math.sign(faceZ);
    for (const lx of [-0.36, 0.36]) {
      const lArm = new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(lx, 2.22, dir * 0.16),
            new THREE.Vector3(lx, 2.24, dir * 0.28),
            new THREE.Vector3(lx, 2.15, dir * 0.33),
          ]),
          10,
          0.012,
          6,
          false,
        ),
        brassMat,
      );
      stele.add(lArm);
    }
    const shade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 0.94, 12, 1, false, 0, Math.PI * 1.15),
      brassMat,
    );
    shade.rotation.z = Math.PI / 2;
    shade.rotation.x = dir > 0 ? 0.4 : Math.PI - 0.4;
    shade.position.set(0, 2.14, dir * 0.335);
    const bulbBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.86, 8),
      lanternMats.warmLamp,
    );
    bulbBar.rotation.z = Math.PI / 2;
    bulbBar.position.set(0, 2.126, dir * 0.33);
    stele.add(shade, bulbBar);
  }

  // 5. Carved Entablature Frieze, Dentil Cornice, Sloped Pagoda Roof & Finial Spire (y = 2.24 .. 3.16)
  const architrave = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.14, 0.78), sandstoneMat);
  architrave.position.y = 2.31;
  architrave.castShadow = true;

  for (let di = -5; di <= 5; di++) {
    const dent = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 0.84), limestoneMat);
    dent.position.set(di * 0.23, 2.39, 0);
    stele.add(dent);
  }

  const eaveCornice = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.095, 0.96), limestoneMat);
  eaveCornice.position.y = 2.46;
  eaveCornice.castShadow = true;

  const eaveBrass = new THREE.Mesh(new THREE.BoxGeometry(3.00, 0.026, 1.00), brassMat);
  eaveBrass.position.y = 2.515;

  const lowerRoof = new THREE.Mesh(
    new THREE.CylinderGeometry(1.06, 1.48, 0.22, 4),
    basaltMat,
  );
  lowerRoof.rotation.y = Math.PI / 4;
  lowerRoof.scale.set(1.42, 1.0, 0.49);
  lowerRoof.position.y = 2.635;
  lowerRoof.castShadow = true;

  const upperFrieze = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.09, 0.56), accentSatinMat);
  upperFrieze.position.y = 2.755;

  const upperRoof = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 1.04, 0.20, 4),
    ironMat,
  );
  upperRoof.rotation.y = Math.PI / 4;
  upperRoof.scale.set(1.42, 1.0, 0.49);
  upperRoof.position.y = 2.89;
  upperRoof.castShadow = true;

  const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.055, 0.09), brassMat);
  ridgeBeam.position.y = 2.82;

  for (const fx of [-1.04, 0, 1.04]) {
    const fBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.075, 0.08, 10),
      brassMat,
    );
    fBase.position.set(fx, fx === 0 ? 3.01 : 2.86, 0);
    const fCone = new THREE.Mesh(
      new THREE.ConeGeometry(fx === 0 ? 0.062 : 0.044, fx === 0 ? 0.22 : 0.14, 10),
      brassMat,
    );
    fCone.position.set(fx, fx === 0 ? 3.16 : 2.97, 0);
    stele.add(fBase, fCone);
  }

  stele.add(
    architrave,
    eaveCornice,
    eaveBrass,
    lowerRoof,
    upperFrieze,
    upperRoof,
    ridgeBeam,
  );
  parent.add(stele);
}
