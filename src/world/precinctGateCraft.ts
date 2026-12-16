import * as THREE from 'three';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { makeHeadlessSafeCanvas as makeCanvas } from './canvasCraft';
import { mulberry32 } from './mathCraft';
import { EastPortfolioPrecinctSpec, SteppedWallSegment } from './portfolioCampusData';
import { PortfolioCampusMaterials } from './portfolioCampusTextures';
import {
  HeritageLanternMaterialSet,
  buildDetailedHexLanternCage,
} from './heritageLanternCraft';
import { weldLatheSeamNormals } from './janakiMandirCraft';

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

function getSharedGateLeafGeos() {
  // Graceful S-volute scroll wing radiating from central heraldic medallion
  const wingScrollCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.0, 0),
    new THREE.Vector3(0.085, 0.035, 0),
    new THREE.Vector3(0.185, 0.125, 0),
    new THREE.Vector3(0.285, 0.195, 0),
    new THREE.Vector3(0.365, 0.145, 0),
    new THREE.Vector3(0.385, 0.055, 0),
    new THREE.Vector3(0.335, 0.005, 0),
    new THREE.Vector3(0.285, 0.045, 0),
    new THREE.Vector3(0.310, 0.088, 0),
  ]);
  const wingScrollGeo = new THREE.TubeGeometry(wingScrollCurve, 24, 0.012, 8, false);

  // Lower arcade C-volute scroll (pair forms an ogee heart scroll between dado and lock rail)
  const lowerVoluteCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.0, 0),
    new THREE.Vector3(0.045, 0.105, 0),
    new THREE.Vector3(0.115, 0.215, 0),
    new THREE.Vector3(0.095, 0.325, 0),
    new THREE.Vector3(0.025, 0.355, 0),
    new THREE.Vector3(-0.025, 0.310, 0),
    new THREE.Vector3(0.015, 0.265, 0),
  ]);
  const lowerVoluteGeo = new THREE.TubeGeometry(lowerVoluteCurve, 22, 0.0115, 8, false);

  // Tapered forged hinge strap arm (beveled plate widening smoothly toward heel barrel)
  const strapShape = new THREE.Shape();
  strapShape.moveTo(0, -0.044);
  strapShape.lineTo(0.16, -0.038);
  strapShape.lineTo(0.42, -0.022);
  strapShape.quadraticCurveTo(0.46, 0, 0.42, 0.022);
  strapShape.lineTo(0.16, 0.038);
  strapShape.lineTo(0, 0.044);
  strapShape.closePath();
  const strapGeo = new THREE.ExtrudeGeometry(strapShape, {
    depth: 0.088,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  strapGeo.translate(0, 0, -0.044);
  strapGeo.computeVertexNormals();

  // Brass drop-bolt crook handle
  const caneCrookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.075, 0),
    new THREE.Vector3(0.042, 0.102, 0),
    new THREE.Vector3(0.072, 0.070, 0),
  ]);
  const caneCrookGeo = new THREE.TubeGeometry(caneCrookCurve, 14, 0.012, 8, false);

  // Swept spandrel haunch scroll for portal archways
  const archHaunchCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.0, 0),
    new THREE.Vector3(0.14, 0.02, 0),
    new THREE.Vector3(0.24, 0.11, 0),
    new THREE.Vector3(0.21, 0.21, 0),
    new THREE.Vector3(0.11, 0.23, 0),
    new THREE.Vector3(0.07, 0.16, 0),
    new THREE.Vector3(0.12, 0.12, 0),
  ]);
  const archHaunchGeo = new THREE.TubeGeometry(archHaunchCurve, 20, 0.015, 8, false);

  return {
    wingScrollGeo,
    lowerVoluteGeo,
    strapGeo,
    caneCrookGeo,
    archHaunchGeo,
  };
}

let _gateLeafGeos: ReturnType<typeof getSharedGateLeafGeos> | null = null;
function gateLeafGeos() {
  if (!_gateLeafGeos) _gateLeafGeos = getSharedGateLeafGeos();
  return _gateLeafGeos;
}

function addPierHingeAnchorBracket(
  gateGroup: THREE.Group,
  anchorInset: number,
  hingeX: number,
  hingeZ: number,
  y: number,
  pylonOffset: number,
  sideSign: -1 | 1,
  outSign: -1 | 1,
  ironMat: THREE.Material,
  brassMat: THREE.Material,
): void {
  const anchorX = sideSign * (pylonOffset - anchorInset);
  const anchorZ = -outSign * anchorInset;
  const dx = hingeX - anchorX;
  const dz = hingeZ - anchorZ;
  const span = Math.hypot(dx, dz);
  const yaw = Math.atan2(-dz, dx);

  // Axis-aligned forged iron corner wrap shoe clasping the pier corner (2cm proud of corner face, zero skew protrusion)
  const shoeCenterX = sideSign * (pylonOffset - (anchorInset - 0.04));
  const shoeCenterZ = -outSign * (anchorInset - 0.04);
  const cornerShoe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.13, 0.12), ironMat);
  cornerShoe.position.set(shoeCenterX, y, shoeCenterZ);
  gateGroup.add(cornerShoe);

  for (const by of [-0.038, 0.038]) {
    const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), brassMat);
    bolt.position.set(
      shoeCenterX - sideSign * 0.062,
      y + by,
      shoeCenterZ - outSign * 0.025,
    );
    const boltSide = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), brassMat);
    boltSide.position.set(
      shoeCenterX - sideSign * 0.025,
      y + by,
      shoeCenterZ - outSign * 0.062,
    );
    gateGroup.add(bolt, boltSide);
  }

  // Horizontal forged iron pintle arm bridging corner shoe cleanly out to vertical hinge pin (stays within y ± 0.045m)
  const arm = new THREE.Mesh(new THREE.BoxGeometry(span, 0.064, 0.054), ironMat);
  arm.position.set((anchorX + hingeX) * 0.5, y, (anchorZ + hingeZ) * 0.5);
  arm.rotation.y = yaw;
  arm.castShadow = true;

  // Compact horizontal brass collar & forged web gusset kept strictly inside y ± 0.05m so no pier ledges are touched
  const armCollar = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.074, 0.066), brassMat);
  armCollar.position.set(anchorX + dx * 0.48, y, anchorZ + dz * 0.48);
  armCollar.rotation.y = yaw;

  // Cast-brass pintle pin barrel & acorn finial cap at exact hinge pivot
  const pintleBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.054, 0.054, 0.13, 16),
    brassMat,
  );
  pintleBarrel.position.set(hingeX, y, hingeZ);
  const pintleCap = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), brassMat);
  pintleCap.position.set(hingeX, y + 0.076, hingeZ);
  const pintleBotCap = new THREE.Mesh(new THREE.SphereGeometry(0.031, 10, 8), brassMat);
  pintleBotCap.position.set(hingeX, y - 0.076, hingeZ);

  gateGroup.add(arm, armCollar, pintleBarrel, pintleCap, pintleBotCap);
}

function addDetailedGateLeaf(
  parent: THREE.Group,
  pylonOffset: number,
  gateHalfW: number,
  sideSign: -1 | 1,
  outSign: -1 | 1,
  ironMat: THREE.Material,
  brassMat: THREE.Material,
  basaltMat: THREE.Material,
  accentSatinMat: THREE.Material,
): void {
  // Position hinge axis cleanly clear of pier plinth (footBrass ±0.57 & beltBrass ±0.565)
  const hingeX = sideSign * (pylonOffset - 0.68);
  const hingeZ = -outSign * 0.67;

  // Grounded octagonal basalt & brass heel bearing plinth beneath pivot pin
  const heelPlinth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.122, 0.075, 8),
    basaltMat,
  );
  heelPlinth.position.set(hingeX, 0.038, hingeZ);
  heelPlinth.receiveShadow = true;
  const heelCup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.082, 0.042, 16),
    brassMat,
  );
  heelCup.position.set(hingeX, 0.095, hingeZ);
  parent.add(heelPlinth, heelCup);

  // Three cantilevered masonry pintle-gudgeon brackets placed strictly in clear pier zones:
  // y=0.60 (dado center, clear of cleats 0.35/0.86), y=1.32 (above pilBase 1.145), y=2.04 (mid pilaster)
  for (const [hy, inset] of [
    [0.60, 0.49],
    [1.32, 0.46],
    [2.04, 0.46],
  ] as Array<[number, number]>) {
    addPierHingeAnchorBracket(
      parent,
      inset,
      hingeX,
      hingeZ,
      hy,
      pylonOffset,
      sideSign,
      outSign,
      ironMat,
      brassMat,
    );
  }

  const leaf = new THREE.Group();
  leaf.position.set(hingeX, 0.11, hingeZ);
  leaf.rotation.y = -sideSign * outSign * (Math.PI / 2 - 0.08);

  const leafLen = Math.min(2.24, Math.max(1.88, gateHalfW * 0.53));
  const dir = -sideSign;
  const midU = leafLen * 0.5;
  const slamU = leafLen - 0.048;
  const heelU = 0.052;
  const innerSpan = slamU - heelU;
  const geos = perimGeos();
  const lGeos = gateLeafGeos();

  const crestArchY = (t: number) =>
    1.94 + Math.sin(t * Math.PI * 0.5) * 0.44 - Math.sin(t * Math.PI * 2) * 0.042;
  const lowerArchOffset = 0.20;

  // 1. Heavy Heel Stile + Brass Finial Urn & Rising Slam Stile + Grand Imperial Fleur-de-Lis Crest
  const heelStile = new THREE.Mesh(new THREE.BoxGeometry(0.084, 2.04, 0.084), ironMat);
  heelStile.position.set(dir * heelU, 1.03, 0);
  heelStile.castShadow = true;
  const heelCap = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.048, 0.11), brassMat);
  heelCap.position.set(dir * heelU, 2.07, 0);
  const heelUrn = new THREE.Mesh(geos.urnLid, brassMat);
  heelUrn.position.set(dir * heelU, 2.094, 0);
  heelUrn.scale.setScalar(0.95);
  leaf.add(heelStile, heelCap, heelUrn);

  const slamTopY = 2.42;
  const slamStile = new THREE.Mesh(new THREE.BoxGeometry(0.076, slamTopY, 0.076), ironMat);
  slamStile.position.set(dir * slamU, slamTopY * 0.5 + 0.01, 0);
  slamStile.castShadow = true;
  const slamBead = new THREE.Mesh(new THREE.BoxGeometry(0.022, slamTopY - 0.08, 0.038), brassMat);
  slamBead.position.set(dir * (slamU + 0.042), slamTopY * 0.5 + 0.01, 0);
  const slamCap = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.045, 0.105), brassMat);
  slamCap.position.set(dir * slamU, slamTopY + 0.028, 0);
  const slamCollar = new THREE.Mesh(geos.spearCollarGeo, brassMat);
  slamCollar.position.set(dir * slamU, slamTopY + 0.050, 0);
  slamCollar.scale.setScalar(1.36);
  const slamSpear = new THREE.Mesh(geos.stdSpearGeo, ironMat);
  slamSpear.position.set(dir * slamU, slamTopY + 0.092, 0);
  slamSpear.scale.setScalar(1.26);
  const slamStud = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), brassMat);
  slamStud.position.set(dir * slamU, slamTopY + 0.18, 0);
  leaf.add(slamStile, slamBead, slamCap, slamCollar, slamSpear, slamStud);
  for (const ws of [-1, 1]) {
    const wing = new THREE.Mesh(geos.fleurWingGeo, brassMat);
    wing.position.set(dir * slamU, slamTopY + 0.095, 0);
    wing.scale.set(ws * 1.24, 1.24, 1.24);
    leaf.add(wing);
  }

  // 2. Forged Tapered Strap Hinges + Dome Coach Bolts wrapping Heel Stile cleanly at bracket levels (0.49, 1.21, 1.93)
  for (const hy of [0.49, 1.21, 1.93]) {
    const strap = new THREE.Mesh(lGeos.strapGeo, ironMat);
    strap.position.set(0, hy, 0);
    if (dir < 0) strap.rotation.y = Math.PI;
    leaf.add(strap);

    for (const bx of [0.14, 0.26, 0.38]) {
      for (const bz of [-0.048, 0.048]) {
        const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 6), brassMat);
        bolt.position.set(dir * bx, hy, bz);
        leaf.add(bolt);
      }
    }
  }

  // 3. Structural Horizontal Box Rails & Brushed Brass Moulding Fillets
  for (const [ry, rh, rd, hasBrass] of [
    [0.055, 0.068, 0.070, false],
    [0.46, 0.058, 0.072, true],
    [1.04, 0.060, 0.068, true],
    [1.72, 0.050, 0.064, true],
  ] as Array<[number, number, number, boolean]>) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(leafLen - 0.14, rh, rd), ironMat);
    rail.position.set(dir * midU, ry, 0);
    rail.castShadow = true;
    leaf.add(rail);
    if (hasBrass) {
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(leafLen - 0.19, 0.020, rd + 0.012),
        brassMat,
      );
      trim.position.set(dir * midU, ry, 0);
      leaf.add(trim);
    }
  }

  // 4. Twin-Bay Riveted Coffered Kick-Plate Dado Panel (y = 0.08 .. 0.44m)
  const kickPlate = new THREE.Mesh(
    new THREE.BoxGeometry(leafLen - 0.14, 0.36, 0.036),
    ironMat,
  );
  kickPlate.position.set(dir * midU, 0.258, 0);
  const kickMullion = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.38, 0.062), ironMat);
  kickMullion.position.set(dir * midU, 0.258, 0);
  const kickMullionStud = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.12, 0.074), brassMat);
  kickMullionStud.position.set(dir * midU, 0.258, 0);
  leaf.add(kickPlate, kickMullion, kickMullionStud);

  const bayHalfW = (leafLen - 0.26) * 0.22;
  for (const bayFrac of [0.275, 0.725]) {
    const bu = leafLen * bayFrac;
    const brassFrame = new THREE.Mesh(
      new THREE.BoxGeometry(bayHalfW * 2 + 0.07, 0.25, 0.046),
      brassMat,
    );
    brassFrame.position.set(dir * bu, 0.258, 0);
    const basaltCoffer = new THREE.Mesh(
      new THREE.BoxGeometry(bayHalfW * 2, 0.185, 0.054),
      basaltMat,
    );
    basaltCoffer.position.set(dir * bu, 0.258, 0);
    const rosetteRing = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.010, 8, 18), brassMat);
    rosetteRing.position.set(dir * bu, 0.258, 0);
    const rosetteDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.046, 0.046, 0.062, 16),
      brassMat,
    );
    rosetteDisc.rotation.x = Math.PI / 2;
    rosetteDisc.position.set(dir * bu, 0.258, 0);
    const rosetteDiamond = new THREE.Mesh(
      new THREE.BoxGeometry(0.038, 0.038, 0.070),
      ironMat,
    );
    rosetteDiamond.position.set(dir * bu, 0.258, 0);
    rosetteDiamond.rotation.z = Math.PI / 4;
    leaf.add(brassFrame, basaltCoffer, rosetteRing, rosetteDisc, rosetteDiamond);

    for (const cx of [-bayHalfW - 0.015, bayHalfW + 0.015]) {
      for (const cy of [0.155, 0.36]) {
        for (const cz of [-0.028, 0.028]) {
          const cornerStud = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), brassMat);
          cornerStud.position.set(dir * bu + cx, cy, cz);
          leaf.add(cornerStud);
        }
      }
    }
  }

  for (let ri = 0; ri < 11; ri++) {
    const ru = 0.14 + (ri / 10) * (leafLen - 0.28);
    for (const ry of [0.105, 0.415]) {
      for (const rz of [-0.025, 0.025]) {
        const riv = new THREE.Mesh(new THREE.SphereGeometry(0.010, 6, 5), brassMat);
        riv.position.set(dir * ru, ry, rz);
        leaf.add(riv);
      }
    }
  }

  // 5. Twin Swept S-Curve Crown Arch Chords + Brass Crown Rib
  const topCurvePts: THREE.Vector3[] = [];
  const lowCurvePts: THREE.Vector3[] = [];
  const trimCurvePts: THREE.Vector3[] = [];
  const curveSamples = 24;
  for (let i = 0; i <= curveSamples; i++) {
    const t = i / curveSamples;
    const ux = dir * (heelU + t * innerSpan);
    const uy = crestArchY(t);
    topCurvePts.push(new THREE.Vector3(ux, uy, 0));
    lowCurvePts.push(new THREE.Vector3(ux, uy - lowerArchOffset, 0));
    trimCurvePts.push(new THREE.Vector3(ux, uy + 0.030, 0));
  }
  const topChord = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(topCurvePts), 32, 0.026, 8, false),
    ironMat,
  );
  topChord.castShadow = true;
  const lowChord = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lowCurvePts), 32, 0.022, 8, false),
    ironMat,
  );
  const crownBrassBead = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trimCurvePts), 32, 0.011, 8, false),
    brassMat,
  );
  leaf.add(topChord, lowChord, crownBrassBead);

  // 6. Central Layered Forged Heraldic Shield & Compass Rosette Medallion + 4 S-Scroll Wings
  const medU = midU;
  const medY = 1.38;
  const medOuterR = 0.285;
  const medOuterRing = new THREE.Mesh(new THREE.TorusGeometry(medOuterR, 0.022, 10, 28), ironMat);
  medOuterRing.position.set(dir * medU, medY, 0);
  const medBrassRing = new THREE.Mesh(new THREE.TorusGeometry(0.222, 0.015, 8, 24), brassMat);
  medBrassRing.position.set(dir * medU, medY, 0);
  const medShield = new THREE.Mesh(
    new THREE.CylinderGeometry(0.205, 0.205, 0.028, 20),
    accentSatinMat,
  );
  medShield.rotation.x = Math.PI / 2;
  medShield.position.set(dir * medU, medY, 0);
  const medInnerRing = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.011, 8, 20), brassMat);
  medInnerRing.position.set(dir * medU, medY, 0);
  const medBoss = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 8), brassMat);
  medBoss.scale.set(1, 1, 0.65);
  medBoss.position.set(dir * medU, medY, 0);
  leaf.add(medOuterRing, medBrassRing, medShield, medInnerRing, medBoss);

  for (let r = 0; r < 4; r++) {
    const ray = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.40, 6), brassMat);
    ray.position.set(dir * medU, medY, 0);
    ray.rotation.z = (r / 4) * Math.PI;
    leaf.add(ray);
  }

  for (const sx of [-1, 1] as const) {
    for (const sy of [-1, 1] as const) {
      const wing = new THREE.Mesh(lGeos.wingScrollGeo, sx * sy > 0 ? brassMat : ironMat);
      wing.position.set(dir * medU + sx * 0.20, medY + sy * 0.16, 0);
      wing.scale.set(sx, sy, 1);
      const wingClamp = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.042, 0.048), brassMat);
      wingClamp.position.set(dir * medU + sx * 0.26, medY + sy * 0.11, 0);
      const wingBud = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 6), brassMat);
      wingBud.position.set(dir * medU + sx * 0.51, medY + sy * 0.248, 0);
      leaf.add(wing, wingClamp, wingBud);
    }
  }

  // 7. Dense Forged Square-Stock Balustrade Pickets, Dog-Bars, Spandrel Frieze & Alternating Spears
  const picketCount = 10;
  const collarBoxGeo = new THREE.BoxGeometry(0.046, 0.044, 0.048);
  const archRingGeo = new THREE.TorusGeometry(0.068, 0.011, 8, 18);
  const archInnerRingGeo = new THREE.TorusGeometry(0.036, 0.008, 6, 14);
  const dogRingGeo = new THREE.TorusGeometry(0.048, 0.009, 6, 14);

  for (let i = 1; i <= picketCount; i++) {
    const t = i / (picketCount + 1);
    const pu = heelU + t * innerSpan;
    const px = dir * pu;
    const topY = crestArchY(t);
    const lowArchY = topY - lowerArchOffset;
    const dxMed = pu - medU;

    if (Math.abs(dxMed) < medOuterR - 0.025) {
      // Split picket cleanly around central medallion ring with welded collars
      const ringDy = Math.sqrt(Math.max(0, medOuterR * medOuterR - dxMed * dxMed));
      const botEnd = medY - ringDy;
      const topStart = medY + ringDy;
      const hBot = botEnd - 0.46;
      const hTop = topY - topStart;
      if (hBot > 0.06) {
        const pBot = new THREE.Mesh(new THREE.BoxGeometry(0.026, hBot, 0.026), ironMat);
        pBot.position.set(px, 0.46 + hBot * 0.5, 0);
        const colBot = new THREE.Mesh(collarBoxGeo, brassMat);
        colBot.position.set(px, botEnd, 0);
        leaf.add(pBot, colBot);
      }
      if (hTop > 0.06) {
        const pTop = new THREE.Mesh(new THREE.BoxGeometry(0.026, hTop, 0.026), ironMat);
        pTop.position.set(px, topStart + hTop * 0.5, 0);
        const colTop = new THREE.Mesh(collarBoxGeo, brassMat);
        colTop.position.set(px, topStart, 0);
        leaf.add(pTop, colTop);
      }
    } else {
      const fullH = topY - 0.46;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.026, fullH, 0.026), ironMat);
      bar.position.set(px, 0.46 + fullH * 0.5, 0);
      bar.castShadow = true;
      leaf.add(bar);
    }

    // Forged rail knuckle collars where pickets pierce horizontal & swept arch rails
    for (const cy of [1.04, 1.72, lowArchY, topY]) {
      if (Math.abs(dxMed) < medOuterR - 0.025 && cy > medY - medOuterR && cy < medY + medOuterR) {
        continue;
      }
      const col = new THREE.Mesh(collarBoxGeo, ironMat);
      col.position.set(px, cy, 0);
      leaf.add(col);
    }

    // Alternating Fleur-de-Lis & Broad-Lance forged spearhead crest finials
    const isStandard = i % 2 === 0;
    const collar = new THREE.Mesh(geos.spearCollarGeo, isStandard ? brassMat : ironMat);
    collar.position.set(px, topY + 0.015, 0);
    collar.scale.setScalar(isStandard ? 1.08 : 0.92);
    const blade = new THREE.Mesh(
      isStandard ? geos.stdSpearGeo : geos.mainSpearGeo,
      ironMat,
    );
    blade.position.set(px, topY + (isStandard ? 0.052 : 0.044), 0);
    blade.scale.setScalar(isStandard ? 0.96 : 0.90);
    leaf.add(collar, blade);

    if (isStandard) {
      const stud = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), brassMat);
      stud.position.set(px, topY + 0.115, 0);
      leaf.add(stud);
      for (const ws of [-1, 1]) {
        const wing = new THREE.Mesh(geos.fleurWingGeo, brassMat);
        wing.position.set(px, topY + 0.054, 0);
        wing.scale.set(ws, 1, 1);
        leaf.add(wing);
      }
    } else {
      const neckBead = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.006, 6, 12), brassMat);
      neckBead.rotation.x = Math.PI / 2;
      neckBead.position.set(px, topY + 0.040, 0);
      leaf.add(neckBead);
    }
  }

  // Bay midpoints: alternating dog-bars (y = 0.46..0.92), upper spandrel rings, and rising frieze rings
  for (let i = 0; i <= picketCount; i++) {
    const tMid = (i + 0.5) / (picketCount + 1);
    const bu = heelU + tMid * innerSpan;
    const bx = dir * bu;
    const topY = crestArchY(tMid);
    const lowY = topY - lowerArchOffset;

    // Twin-chord swept crown filigree ring + inner brass eyelet + rivet
    const ringOuter = new THREE.Mesh(archRingGeo, ironMat);
    ringOuter.position.set(bx, (topY + lowY) * 0.5, 0);
    const ringInner = new THREE.Mesh(archInnerRingGeo, brassMat);
    ringInner.position.set(bx, (topY + lowY) * 0.5, 0);
    const ringBoss = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 6), brassMat);
    ringBoss.position.set(bx, (topY + lowY) * 0.5, 0);
    leaf.add(ringOuter, ringInner, ringBoss);

    // Rising spandrel gallery ring between horizontal frieze (y=1.72) and swept lower arch chord
    const spandrelGap = lowY - 1.72;
    if (spandrelGap > 0.16) {
      const spR = Math.min(0.088, spandrelGap * 0.36);
      const spRing = new THREE.Mesh(new THREE.TorusGeometry(spR, 0.010, 8, 16), brassMat);
      spRing.position.set(bx, 1.72 + spandrelGap * 0.5, 0);
      const spStud = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), ironMat);
      spStud.position.set(bx, 1.72 + spandrelGap * 0.5, 0);
      leaf.add(spRing, spStud);
    }

    // Lower gallery dog-bars with miniature beveled spearheads & base rings
    if (i > 0 && i < picketCount) {
      const dog = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.42, 8), ironMat);
      dog.position.set(bx, 0.67, 0);
      const dCollar = new THREE.Mesh(geos.spearCollarGeo, brassMat);
      dCollar.position.set(bx, 0.88, 0);
      dCollar.scale.setScalar(0.70);
      const dTip = new THREE.Mesh(geos.dogSpearGeo, ironMat);
      dTip.position.set(bx, 0.902, 0);
      const dRing = new THREE.Mesh(dogRingGeo, brassMat);
      dRing.position.set(bx, 0.58, 0);
      leaf.add(dog, dCollar, dTip, dRing);
    }
  }

  // 8. Lower Arcade Ogee Volute Scrollwork Pairs flanking center bay (y = 0.52 .. 0.94m)
  for (const scrollU of [leafLen * 0.27, leafLen * 0.73]) {
    for (const sx of [-1, 1] as const) {
      const scroll = new THREE.Mesh(lGeos.lowerVoluteGeo, ironMat);
      scroll.position.set(dir * scrollU + sx * 0.03, 0.52, 0);
      scroll.scale.set(sx, 1, 1);
      const sBoss = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), brassMat);
      sBoss.position.set(dir * scrollU + sx * 0.045, 0.785, 0);
      leaf.add(scroll, sBoss);
    }
    const centerOrb = new THREE.Mesh(new THREE.SphereGeometry(0.020, 8, 6), brassMat);
    centerOrb.position.set(dir * scrollU, 0.74, 0);
    leaf.add(centerOrb);
  }

  // 9. Articulated Mortise Lockbox, Beveled Brass Escutcheon, Pull Rings & Ground Cane Drop-Bolt
  const lockU = slamU - 0.14;
  const lockHousing = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.25, 0.076), ironMat);
  lockHousing.position.set(dir * lockU, 1.04, 0);
  const escPlate = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.20, 0.088), brassMat);
  escPlate.position.set(dir * lockU, 1.04, 0);
  leaf.add(lockHousing, escPlate);

  for (const rz of [-0.048, 0.048]) {
    const pullMount = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.026, 0.016, 12),
      brassMat,
    );
    pullMount.rotation.x = Math.PI / 2;
    pullMount.position.set(dir * lockU, 1.06, rz);
    const pullRing = new THREE.Mesh(new THREE.TorusGeometry(0.040, 0.0095, 8, 18), brassMat);
    pullRing.position.set(dir * lockU, 1.015, rz + Math.sign(rz) * 0.014);
    const keyWard = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.036, 0.012), ironMat);
    keyWard.position.set(dir * lockU, 0.965, rz * 0.92);
    leaf.add(pullMount, pullRing, keyWard);
  }

  // Solid brass cane drop-bolt rod & grounded floor keeper stop beneath slam stile
  const boltU = slamU - 0.072;
  const caneRod = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.64, 10), brassMat);
  caneRod.position.set(dir * boltU, 0.25, 0.048);
  const caneCrook = new THREE.Mesh(lGeos.caneCrookGeo, brassMat);
  caneCrook.position.set(dir * boltU, 0.56, 0.048);
  for (const gy of [0.14, 0.44]) {
    const guide = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.038, 0.042), ironMat);
    guide.position.set(dir * boltU, gy, 0.042);
    leaf.add(guide);
  }
  const thresholdKeeper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.20), basaltMat);
  thresholdKeeper.position.set(dir * boltU, -0.088, 0.048);
  const keeperBrassSocket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.038, 0.044, 0.022, 12),
    brassMat,
  );
  keeperBrassSocket.position.set(dir * boltU, -0.064, 0.048);
  leaf.add(caneRod, caneCrook, thresholdKeeper, keeperBrassSocket);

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
  const innerPlate = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.34, 0.024), brassMat);
  innerPlate.position.set(0, -0.06, 0.016);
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
        pilCap.position.set(cx, 3.635, cz);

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

      const nicheFrame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 2.12, 0.020), brassMat);
      nicheFrame.position.set(0, 2.36, 0.005);
      const nicheInset = new THREE.Mesh(new THREE.BoxGeometry(0.39, 2.02, 0.018), basaltMat);
      nicheInset.position.set(0, 2.36, 0.015);

      if (!isWalkwayInner) {
        const archHood = new THREE.Mesh(
          new THREE.TorusGeometry(0.18, 0.026, 8, 18, Math.PI),
          limestoneMat,
        );
        archHood.position.set(0, 3.16, 0.028);
        const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.098, 0.044), brassMat);
        keystone.position.set(0, 3.35, 0.030);
        faceG.add(archHood, keystone);
      }

      // Vertical inlay recessed strip stepped cleanly proud of nicheInset (0.024) and stopped cleanly below rosette (2.94)
      const inlayTrim = new THREE.Mesh(
        new THREE.BoxGeometry(0.088, 1.12, 0.012),
        brassMat,
      );
      inlayTrim.position.set(0, 2.12, 0.027);
      const accentInlay = new THREE.Mesh(
        new THREE.BoxGeometry(0.056, 1.06, 0.012),
        accentSatinMat,
      );
      accentInlay.position.set(0, 2.12, 0.034);

      const rosette = new THREE.Mesh(
        new THREE.CylinderGeometry(0.088, 0.096, 0.020, 12),
        brassMat,
      );
      rosette.rotation.x = Math.PI / 2;
      rosette.position.set(0, 2.94, 0.032);
      const rosetteCenter = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), basaltMat);
      rosetteCenter.position.set(0, 2.94, 0.044);

      faceG.add(nicheFrame, nicheInset, inlayTrim, accentInlay, rosette, rosetteCenter);

      if (isFrontOrBack) {
        const pBoardBacking = new THREE.Mesh(
          new THREE.BoxGeometry(0.54, 0.36, 0.026),
          brassMat,
        );
        pBoardBacking.position.set(0, 1.88, 0.048);
        const pBoardFace = new THREE.Mesh(
          new THREE.PlaneGeometry(0.48, 0.30),
          pylonCrestMat,
        );
        pBoardFace.position.set(0, 1.88, 0.063);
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
      pylonOffset,
      gateHalfW,
      sideSign,
      localOutSign,
      ironMat,
      brassMat,
      basaltMat,
      accentSatinMat,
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

      // Flanking forged haunch spandrel scrolls bridging arch chord cleanly into corbel bays
      for (const sSign of [-1, 1] as const) {
        const haunchScroll = new THREE.Mesh(gateLeafGeos().archHaunchGeo, ironMat);
        haunchScroll.position.set(sSign * (archSpanHalf - 0.14), 4.18, zOff);
        haunchScroll.scale.x = -sSign;
        const haunchStud = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), brassMat);
        haunchStud.position.set(sSign * (archSpanHalf - 0.26), 4.30, zOff);
        gateGroup.add(haunchScroll, haunchStud);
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
        const stud = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), ironMat);
        stud.position.set(px, py + 0.16, 0);
        gateGroup.add(ring, stud);
      }
      if (i % 3 === 0 && i >= 3 && i <= picketCount - 3) {
        const crestSpire = new THREE.Mesh(perimGeos().mainSpearGeo, brassMat);
        crestSpire.position.set(px, py + 0.34, 0);
        crestSpire.scale.setScalar(0.82);
        gateGroup.add(crestSpire);
      }
    }

    for (const sSign of [-1, 1] as const) {
      const haunchScroll = new THREE.Mesh(gateLeafGeos().archHaunchGeo, ironMat);
      haunchScroll.position.set(sSign * (archSpanHalf - 0.10), 3.74, 0);
      haunchScroll.scale.x = -sSign;
      gateGroup.add(haunchScroll);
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

  const buildRunBetween = (
    fixedAxis: 'x' | 'z',
    fixedVal: number,
    a: number,
    b: number,
    startIsGate: boolean,
    endIsGate: boolean,
    pierParityOffset = 0,
  ) => {
    const pierJoinHalf = 0.25; // embeds 4cm cleanly inside intermediate pier core (0.29)
    const anchorStart = startIsGate ? a + 0.78 : a + 0.38;
    const anchorEnd = endIsGate ? b - 0.78 : b - 0.38;
    const embedStart = startIsGate ? a + 0.72 : a + 0.30;
    const embedEnd = endIsGate ? b - 0.72 : b - 0.30;
    const totalRun = Math.max(2.0, anchorEnd - anchorStart);
    const bayCount = Math.max(2, Math.round(totalRun / 5.2));
    const bayStep = totalRun / bayCount;
    const rotY = fixedAxis === 'x' ? Math.PI / 2 : 0;

    for (let bi = 0; bi < bayCount; bi++) {
      const j0 = anchorStart + bi * bayStep;
      const j1 = anchorStart + (bi + 1) * bayStep;
      const segStart = bi === 0 ? embedStart : j0 + pierJoinHalf;
      const segEnd = bi === bayCount - 1 ? embedEnd : j1 - pierJoinHalf;
      const bayLen = Math.max(0.8, segEnd - segStart);
      const midAlong = (segStart + segEnd) * 0.5;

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

      if (bi < bayCount - 1) {
        const px = fixedAxis === 'x' ? fixedVal : j1;
        const pz = fixedAxis === 'z' ? fixedVal : j1;
        buildPerimeterPierOrBastion(
          perimeterGroup,
          px,
          pz,
          (bi + pierParityOffset) % 2 === 0 ? 'lantern' : 'urn',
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
  };

  const buildSide = (fixedAxis: 'x' | 'z', fixedVal: number, spanHalf: number) => {
    buildRunBetween(fixedAxis, fixedVal, -spanHalf, -spec.gateHalfW, false, true);
    buildRunBetween(fixedAxis, fixedVal, spec.gateHalfW, spanHalf, true, false);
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

/**
 * Builds a tight polygon-hugged perimeter wall & corner bastions for stepped precincts
 * (such as the Open Source Sanctuary), splitting gate segments cleanly at gateHalfW.
 */
export function buildSteppedPrecinctPerimeter(
  group: THREE.Group,
  segments: ReadonlyArray<SteppedWallSegment>,
  cornerVertices: ReadonlyArray<[number, number]>,
  gateHalfW: number,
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

  const buildRunBetween = (
    fixedAxis: 'x' | 'z',
    fixedVal: number,
    a: number,
    b: number,
    startIsGate: boolean,
    endIsGate: boolean,
  ) => {
    const pierJoinHalf = 0.25;
    const anchorStart = startIsGate ? a + 0.78 : a + 0.38;
    const anchorEnd = endIsGate ? b - 0.78 : b - 0.38;
    const embedStart = startIsGate ? a + 0.72 : a + 0.30;
    const embedEnd = endIsGate ? b - 0.72 : b - 0.30;
    const totalRun = Math.max(2.0, anchorEnd - anchorStart);
    const bayCount = Math.max(2, Math.round(totalRun / 5.2));
    const bayStep = totalRun / bayCount;
    const rotY = fixedAxis === 'x' ? Math.PI / 2 : 0;

    for (let bi = 0; bi < bayCount; bi++) {
      const j0 = anchorStart + bi * bayStep;
      const j1 = anchorStart + (bi + 1) * bayStep;
      const segStart = bi === 0 ? embedStart : j0 + pierJoinHalf;
      const segEnd = bi === bayCount - 1 ? embedEnd : j1 - pierJoinHalf;
      const bayLen = Math.max(0.8, segEnd - segStart);
      const midAlong = (segStart + segEnd) * 0.5;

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

      if (bi < bayCount - 1) {
        const px = fixedAxis === 'x' ? fixedVal : j1;
        const pz = fixedAxis === 'z' ? fixedVal : j1;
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
  };

  for (const seg of segments) {
    if (seg.gateSide) {
      buildRunBetween(seg.axis, seg.fixedVal, seg.spanMin, -gateHalfW, false, true);
      buildRunBetween(seg.axis, seg.fixedVal, gateHalfW, seg.spanMax, true, false);
    } else {
      buildRunBetween(seg.axis, seg.fixedVal, seg.spanMin, seg.spanMax, false, false);
    }
  }

  for (const [cx, cz] of cornerVertices) {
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

  group.add(perimeterGroup);
}

// ============================================================================
// ULTRA-DETAILED HERITAGE-MODERNIST WAYFINDING ENTRANCE STELE PAVILION
// ============================================================================

/**
 * Builds a true rectangular hipped Nepali pagoda roof geometry with a subtle
 * concave eave sweep (`sag`), outward vertex normals, and clean UVs.
 * Avoids the Three.js scale-before-rotation skew artifact completely.
 */
function buildConcavePagodaRoofGeo(
  botW: number,
  botD: number,
  topW: number,
  topD: number,
  height: number,
  sag = 0.045,
  slices = 5,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const ringPts = (w: number, d: number, y: number): Array<[number, number, number]> => {
    const hw = w * 0.5;
    const hd = d * 0.5;
    return [
      [-hw, y, hd],
      [hw, y, hd],
      [hw, y, -hd],
      [-hw, y, -hd],
    ];
  };

  for (let s = 0; s <= slices; s++) {
    const t = s / slices;
    // Concave pagoda profile: steeper near the top ridge, flaring smoothly toward the eaves
    const curveT = Math.pow(t, 0.82);
    const w = THREE.MathUtils.lerp(botW, topW, curveT);
    const d = THREE.MathUtils.lerp(botD, topD, curveT);
    const y = t * height - Math.sin(t * Math.PI) * sag;
    const pts = ringPts(w, d, y);
    for (let ci = 0; ci < 4; ci++) {
      positions.push(pts[ci][0], pts[ci][1], pts[ci][2]);
      uvs.push(ci / 4, t);
    }
  }

  // Side slopes (4 faces x slices)
  for (let s = 0; s < slices; s++) {
    const row0 = s * 4;
    const row1 = (s + 1) * 4;
    for (let ci = 0; ci < 4; ci++) {
      const next = (ci + 1) % 4;
      const a = row0 + ci;
      const b = row0 + next;
      const c = row1 + next;
      const d = row1 + ci;
      indices.push(a, b, c, a, c, d);
    }
  }

  // Top cap & bottom soffit cap
  const topBase = slices * 4;
  indices.push(topBase, topBase + 1, topBase + 2, topBase, topBase + 2, topBase + 3);
  indices.push(0, 2, 1, 0, 3, 2);

  const rawGeo = new THREE.BufferGeometry();
  rawGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  rawGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  rawGeo.setIndex(indices);
  const nonIndexed = rawGeo.toNonIndexed();
  rawGeo.dispose();
  nonIndexed.computeVertexNormals();
  return nonIndexed;
}

function getSteleBurnishedBronzeMat(mats: PortfolioCampusMaterials): THREE.MeshStandardMaterial {
  return getCachedMaterial(mats.textures, 'east-stele-burnished-bronze-v5', () =>
    new THREE.MeshStandardMaterial({
      color: 0xc99a45,
      roughness: 0.27,
      metalness: 0.84,
    }),
  );
}

function getSteleSlateRoofMat(mats: PortfolioCampusMaterials): THREE.MeshStandardMaterial {
  return getCachedMaterial(mats.textures, 'east-stele-slate-roof-v5', () =>
    new THREE.MeshStandardMaterial({
      map: mats.textures.cobbleMap,
      roughnessMap: mats.textures.cobbleRough,
      color: 0x262d38,
      roughness: 0.62,
      metalness: 0.22,
    }),
  );
}

function getSteleTileRibMat(mats: PortfolioCampusMaterials): THREE.MeshStandardMaterial {
  return getCachedMaterial(mats.textures, 'east-stele-tile-rib-v5', () =>
    new THREE.MeshStandardMaterial({
      map: mats.textures.cobbleMap,
      roughnessMap: mats.textures.cobbleRough,
      color: 0x353f4e,
      roughness: 0.50,
      metalness: 0.26,
    }),
  );
}

/**
 * Generates a single combined BufferGeometry of concave Jhingati roof tile ribs
 * and scalloped eave antefix end-caps hugging the exact buildConcavePagodaRoofGeo slope.
 */
function buildSteleJhingatiTileRibsGeo(
  botW: number,
  botD: number,
  topW: number,
  topD: number,
  height: number,
  sag: number,
  frontStep = 0.145,
  sideStep = 0.14,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const botHW = botW * 0.5;
  const botHD = botD * 0.5;
  const topHW = topW * 0.5;
  const topHD = topD * 0.5;

  const evalRoof = (t: number) => {
    const ct = Math.pow(THREE.MathUtils.clamp(t, 0, 1), 0.82);
    const hw = THREE.MathUtils.lerp(botHW, topHW, ct);
    const hd = THREE.MathUtils.lerp(botHD, topHD, ct);
    const y = t * height - Math.sin(t * Math.PI) * sag;
    const dy = height - Math.PI * Math.cos(t * Math.PI) * sag;
    const dFactor = t > 0.001 ? 0.82 * Math.pow(t, -0.18) : 1.4;
    const dhw = (topHW - botHW) * dFactor;
    const dhd = (topHD - botHD) * dFactor;
    return { hw, hd, y, dy, dhw, dhd };
  };

  // Push a 3-ridge raised prismatic rib strip along a sampled centerline + outward normal
  const addRibStrip = (
    samples: Array<{ p: THREE.Vector3; n: THREE.Vector3; side: THREE.Vector3; halfW: number; h: number }>,
  ) => {
    if (samples.length < 2) return;
    const baseIdx = positions.length / 3;
    const rings = samples.length;
    for (let i = 0; i < rings; i++) {
      const { p, n, side, halfW, h } = samples[i];
      const vCoord = i / (rings - 1);
      // 4-point arched rib cross-section: left base -> left shoulder -> right shoulder -> right base
      const p0 = p.clone().addScaledVector(side, -halfW).addScaledVector(n, 0.0015);
      const p1 = p.clone().addScaledVector(side, -halfW * 0.42).addScaledVector(n, h);
      const p2 = p.clone().addScaledVector(side, halfW * 0.42).addScaledVector(n, h);
      const p3 = p.clone().addScaledVector(side, halfW).addScaledVector(n, 0.0015);
      for (const [k, pt] of [p0, p1, p2, p3].entries()) {
        positions.push(pt.x, pt.y, pt.z);
        uvs.push(k / 3, vCoord);
      }
    }
    for (let i = 0; i < rings - 1; i++) {
      const r0 = baseIdx + i * 4;
      const r1 = baseIdx + (i + 1) * 4;
      for (let k = 0; k < 3; k++) {
        indices.push(r0 + k, r0 + k + 1, r1 + k + 1, r0 + k, r1 + k + 1, r1 + k);
      }
    }
    // End caps so ends are water-tight solid
    const e0 = baseIdx;
    const e1 = baseIdx + (rings - 1) * 4;
    indices.push(e0, e0 + 2, e0 + 1, e0, e0 + 3, e0 + 2);
    indices.push(e1, e1 + 1, e1 + 2, e1, e1 + 2, e1 + 3);
  };

  const slices = 7;

  // Front (+Z) & Back (-Z) ribs
  const frontCount = Math.floor((botHW - 0.09) / frontStep);
  for (const sz of [-1, 1]) {
    for (let xi = -frontCount; xi <= frontCount; xi++) {
      const x = xi * frontStep;
      // Find max t where |x| stays cleanly inside the hip bevel margin (hw(t) - 0.045)
      let tMax = 0.96;
      if (Math.abs(x) > topHW - 0.045) {
        const denom = Math.max(0.001, botHW - topHW);
        const ctStop = THREE.MathUtils.clamp((botHW - (Math.abs(x) + 0.045)) / denom, 0.04, 0.96);
        tMax = Math.pow(ctStop, 1 / 0.82);
      }
      if (tMax <= 0.09) continue;

      const pts: Array<{ p: THREE.Vector3; n: THREE.Vector3; side: THREE.Vector3; halfW: number; h: number }> = [];
      for (let s = 0; s <= slices; s++) {
        const t = THREE.MathUtils.lerp(0.008, tMax, s / slices);
        const r = evalRoof(t);
        const nVec = new THREE.Vector3(0, -r.dhd, r.dy).normalize();
        const side = sz > 0 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(-1, 0, 0);
        const flare = s === 0 ? 1.32 : 1.0;
        pts.push({
          p: new THREE.Vector3(x, r.y, sz * r.hd),
          n: nVec.multiply(new THREE.Vector3(1, 1, sz)),
          side,
          halfW: 0.014 * flare,
          h: 0.013 * (s === 0 ? 1.2 : 1.0),
        });
      }
      addRibStrip(pts);
    }
  }

  // Left (-X) & Right (+X) hipped end ribs
  const sideCount = Math.floor((botHD - 0.08) / sideStep);
  for (const sx of [-1, 1]) {
    for (let zi = -sideCount; zi <= sideCount; zi++) {
      const z = zi * sideStep;
      let tMax = 0.96;
      if (Math.abs(z) > topHD - 0.04) {
        const denom = Math.max(0.001, botHD - topHD);
        const ctStop = THREE.MathUtils.clamp((botHD - (Math.abs(z) + 0.04)) / denom, 0.04, 0.96);
        tMax = Math.pow(ctStop, 1 / 0.82);
      }
      if (tMax <= 0.09) continue;

      const pts: Array<{ p: THREE.Vector3; n: THREE.Vector3; side: THREE.Vector3; halfW: number; h: number }> = [];
      for (let s = 0; s <= slices; s++) {
        const t = THREE.MathUtils.lerp(0.008, tMax, s / slices);
        const r = evalRoof(t);
        const nVec = new THREE.Vector3(sx * r.dy, -r.dhw, 0).normalize();
        const side = sx > 0 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 0, 1);
        const flare = s === 0 ? 1.32 : 1.0;
        pts.push({
          p: new THREE.Vector3(sx * r.hw, r.y, z),
          n: nVec,
          side,
          halfW: 0.013 * flare,
          h: 0.012 * (s === 0 ? 1.2 : 1.0),
        });
      }
      addRibStrip(pts);
    }
  }

  const raw = new THREE.BufferGeometry();
  raw.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  raw.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  raw.setIndex(indices);
  const nonIndexed = raw.toNonIndexed();
  raw.dispose();
  nonIndexed.computeVertexNormals();
  return nonIndexed;
}

/**
 * Creates a thick-walled, double-sided solid Nepali temple bell (Ghanti) geometry
 * with exterior flared waist, raised sound-bow moldings, and full interior cavity wall
 * so looking up from directly underneath shows rich golden bronze instead of culled voids.
 */
function buildSolidGhantiBellGeo(): THREE.BufferGeometry {
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0.0005, 0.072), // top center crown
    new THREE.Vector2(0.016, 0.070),  // shoulder dome
    new THREE.Vector2(0.022, 0.060),  // upper neck
    new THREE.Vector2(0.026, 0.056),  // shoulder bead
    new THREE.Vector2(0.023, 0.048),  // waist curve
    new THREE.Vector2(0.032, 0.026),  // lower flare
    new THREE.Vector2(0.043, 0.009),  // sound-bow swell
    new THREE.Vector2(0.045, 0.003),  // sound-bow bead
    new THREE.Vector2(0.042, 0.000),  // bottom rim
    new THREE.Vector2(0.035, 0.003),  // inner lip bevel
    new THREE.Vector2(0.030, 0.018),  // inner lower cavity
    new THREE.Vector2(0.018, 0.046),  // inner waist
    new THREE.Vector2(0.012, 0.060),  // inner crown
    new THREE.Vector2(0.0005, 0.062), // inner ceiling center
  ];
  const raw = new THREE.LatheGeometry(profile, 28);
  return weldLatheSeamNormals(raw, 28);
}

/**
 * Heart-shaped Nepali Pipal-leaf wind-catcher (Pataka) dangling under each Ghanti bell.
 */
function buildPipalLeafVaneGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0.016);
  s.bezierCurveTo(0.019, 0.020, 0.021, 0.002, 0.010, -0.015);
  s.lineTo(0, -0.036);
  s.lineTo(-0.010, -0.015);
  s.bezierCurveTo(-0.021, 0.002, -0.019, 0.020, 0, 0.016);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.0025,
    bevelEnabled: true,
    bevelThickness: 0.0008,
    bevelSize: 0.0008,
    bevelSegments: 1,
    curveSegments: 8,
  });
  g.translate(0, 0, -0.00125);
  g.computeVertexNormals();
  return g;
}

/**
 * Solid double-sided beveled Lotus Petal for Padmasana pedestals & column neckings.
 */
function buildSolidLotusPetalGeo(width = 0.046, height = 0.062, thickness = 0.010): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(width * 0.56, height * 0.14, width * 0.64, height * 0.56, width * 0.30, height * 0.82);
  s.quadraticCurveTo(width * 0.10, height * 0.96, 0, height);
  s.quadraticCurveTo(-width * 0.10, height * 0.96, -width * 0.30, height * 0.82);
  s.bezierCurveTo(-width * 0.64, height * 0.56, -width * 0.56, height * 0.14, 0, 0);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.35,
    bevelSize: thickness * 0.3,
    bevelSegments: 2,
    curveSegments: 8,
  });
  g.translate(0, 0, -thickness * 0.5);
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = THREE.MathUtils.clamp(y / height, 0, 1);
    const arch = Math.sin(t * Math.PI * 0.85) * (thickness * 1.15);
    pos.setZ(i, pos.getZ(i) + arch);
  }
  pos.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}

/**
 * Builds an authentic 3D Newari Ankhijhyal carved lattice window bay (recessed dark bay,
 * projecting carved winged lintel, bracketed sill, and crossed diagonal + orthogonal mullions).
 */
function buildAnkhijhyalWindow(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  rotY: number,
  winW: number,
  winH: number,
  frameMat: THREE.Material,
  woodMat: THREE.Material,
  cavityMat: THREE.Material,
): void {
  const win = new THREE.Group();
  win.position.set(x, y, z);
  win.rotation.y = rotY;

  // Dark recessed backing shadow box
  const recess = new THREE.Mesh(new THREE.BoxGeometry(winW - 0.03, winH - 0.025, 0.012), cavityMat);
  recess.position.z = 0.002;

  // Outer carved bronze frame + winged upper lintel (Kapal) + bracketed lower sill
  const topLintel = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.056, 0.022, 0.028), woodMat);
  topLintel.position.set(0, winH * 0.5 + 0.004, 0.008);
  const topCrest = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.026, 0.012, 0.032), frameMat);
  topCrest.position.set(0, winH * 0.5 + 0.017, 0.010);

  const botSill = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.044, 0.018, 0.030), frameMat);
  botSill.position.set(0, -winH * 0.5 - 0.004, 0.009);

  for (const sx of [-1, 1]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.018, winH, 0.022), frameMat);
    jamb.position.set(sx * (winW * 0.5 - 0.009), 0, 0.007);
    const sillCorbel = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.016, 0.024), woodMat);
    sillCorbel.position.set(sx * (winW * 0.42), -winH * 0.5 - 0.016, 0.008);
    win.add(jamb, sillCorbel);
  }

  // Fine Ankhijhyal orthogonal + diagonal lattice fretwork
  const innerW = winW - 0.036;
  const innerH = winH - 0.028;
  for (const vx of [-innerW * 0.28, 0, innerW * 0.28]) {
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.007, innerH, 0.012), woodMat);
    vBar.position.set(vx, 0, 0.008);
    win.add(vBar);
  }
  const hBar = new THREE.Mesh(new THREE.BoxGeometry(innerW, 0.007, 0.012), woodMat);
  hBar.position.set(0, 0, 0.009);
  win.add(hBar);

  const diagLen = Math.hypot(innerH * 0.85, innerH * 0.85);
  for (const dx of [-innerW * 0.28, 0, innerW * 0.28]) {
    for (const ang of [Math.PI / 4, -Math.PI / 4]) {
      const dBar = new THREE.Mesh(new THREE.BoxGeometry(0.0055, diagLen, 0.008), frameMat);
      dBar.position.set(dx, 0, 0.009);
      dBar.rotation.z = ang;
      win.add(dBar);
    }
  }

  win.add(recess, topLintel, topCrest, botSill);
  parent.add(win);
}

function getStelePlaqueMat(
  mats: PortfolioCampusMaterials,
  title: string,
  subtitle: string,
  accentHex: string,
): THREE.MeshStandardMaterial {
  const safeKey = `${title}__${subtitle}__${accentHex}`
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .toLowerCase();

  const tex = getCachedTexture(`east-stele-plaque-tex-1024-${safeKey}-v4`, () => {
    const w = 1024;
    const h = 512;
    const [canvas, ctx] = makeCanvas(w, h);
    const rand = mulberry32(9137 + title.length * 41 + subtitle.length * 17);

    // 1. Deep honed basalt slate gradient
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#131922');
    bg.addColorStop(0.5, '#1b2330');
    bg.addColorStop(1, '#10151d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle radial gallery spotlight wash
    const spot = ctx.createRadialGradient(w * 0.5, h * 0.44, 30, w * 0.5, h * 0.48, w * 0.46);
    spot.addColorStop(0, 'rgba(255, 232, 185, 0.08)');
    spot.addColorStop(0.6, 'rgba(56, 189, 248, 0.03)');
    spot.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, w, h);

    // Honed slate micro-grain
    for (let i = 0; i < 3600; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.024)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(rand() * w, rand() * h, 1.8, 1.8);
    }

    // 2. Triple Filigree Border & Newari Corner Brackets
    ctx.strokeStyle = '#c59746';
    ctx.lineWidth = 7;
    ctx.strokeRect(18, 18, w - 36, h - 36);

    ctx.strokeStyle = accentHex;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(34, 34, w - 68, h - 68);
    ctx.globalAlpha = 1;

    ctx.strokeStyle = 'rgba(218, 178, 98, 0.42)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(46, 46, w - 92, h - 92);

    // Corner filigree L-brackets & engraved rosettes
    for (const [cx, cy, sx, sy] of [
      [54, 54, 1, 1],
      [w - 54, 54, -1, 1],
      [54, h - 54, 1, -1],
      [w - 54, h - 54, -1, -1],
    ]) {
      ctx.strokeStyle = '#d4aa58';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy + sy * 34);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + sx * 34, cy);
      ctx.stroke();

      ctx.fillStyle = '#d8b060';
      ctx.beginPath();
      ctx.arc(cx + sx * 10, cy + sy * 10, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx + sx * 10, cy + sy * 10, 9.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 3. Top Heritage Crest Header
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#d4aa58';
    ctx.font = '600 20px Georgia, serif';
    ctx.fillText('AASHISH MAHATO  ·  EAST PORTFOLIO PRECINCT', w * 0.5, 98);

    // Header flanking rules
    ctx.strokeStyle = 'rgba(212, 170, 88, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(106, 98);
    ctx.lineTo(222, 98);
    ctx.moveTo(w - 222, 98);
    ctx.lineTo(w - 106, 98);
    ctx.stroke();

    // 4. Main Title — Auto-fitted cleanly without ever truncating!
    const cleanTitle = title.trim();
    const maxTitleW = w - 136;
    let fontSize = 68;
    while (fontSize > 30) {
      ctx.font = `700 ${fontSize}px Georgia, serif`;
      if (ctx.measureText(cleanTitle).width <= maxTitleW) break;
      fontSize -= 2;
    }
    ctx.font = `700 ${fontSize}px Georgia, serif`;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillText(cleanTitle, w * 0.5 + 2, 232);
    ctx.fillStyle = '#f8f1e4';
    ctx.fillText(cleanTitle, w * 0.5, 228);

    // 5. Ornamental Center Divider + Diamond Lotus Emblem
    ctx.strokeStyle = '#c89b4b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(150, 304);
    ctx.lineTo(w * 0.5 - 32, 304);
    ctx.moveTo(w * 0.5 + 32, 304);
    ctx.lineTo(w - 150, 304);
    ctx.stroke();

    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, 290);
    ctx.lineTo(w * 0.5 + 14, 304);
    ctx.lineTo(w * 0.5, 318);
    ctx.lineTo(w * 0.5 - 14, 304);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#f3e5c8';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 6. Subtitle & Bottom Wayfinding Legend
    const cleanSub = subtitle.trim() || 'HERITAGE COURTYARD & ENGINEERING PAVILION';
    let subPx = 28;
    while (subPx > 16) {
      ctx.font = `500 ${subPx}px Georgia, serif`;
      if (ctx.measureText(cleanSub).width <= w - 160) break;
      subPx -= 1;
    }
    ctx.font = `500 ${subPx}px Georgia, serif`;
    ctx.fillStyle = '#ded4c2';
    ctx.fillText(cleanSub, w * 0.5, 366);

    ctx.fillStyle = accentHex;
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillText('WALKABLE WAYPOINT  ·  PRESS E OR CLICK TO INSPECT', w * 0.5, 426);

    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(mats.textures, `east-stele-plaque-mat-1024-${safeKey}-v4`, () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.38,
      metalness: 0.12,
    }),
  );
}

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
  const bronzeMat = getSteleBurnishedBronzeMat(mats);
  const roofSlateMat = getSteleSlateRoofMat(mats);
  const tileRibMat = getSteleTileRibMat(mats);
  const ironMat = lanternMats.wroughtIron;
  const accentSatinMat = getRestrainedSatinAccentMat(mats, mats.cyanAccentMat, accentHex);

  const darkOakWoodMat = getCachedMaterial(mats.textures, 'east-stele-carved-teak-v4', () =>
    new THREE.MeshStandardMaterial({
      map: mats.textures.woodMap,
      normalMap: mats.textures.woodNormal,
      normalScale: new THREE.Vector2(0.7, 0.7),
      color: 0x6f472b,
      roughness: 0.54,
      metalness: 0.06,
    }),
  );

  // Reusable local geometries within this stele instance (safe for mergeStaticMeshesByMaterial)
  const ghantiBellGeo = buildSolidGhantiBellGeo();
  const pipalLeafGeo = buildPipalLeafVaneGeo();
  const lotusPetalColGeo = buildSolidLotusPetalGeo(0.052, 0.062, 0.011);
  const lotusPetalGajurGeo = buildSolidLotusPetalGeo(0.056, 0.068, 0.013);
  const cornerUrnFinialGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.001, 0),
        new THREE.Vector2(0.044, 0),
        new THREE.Vector2(0.040, 0.018),
        new THREE.Vector2(0.022, 0.032),
        new THREE.Vector2(0.042, 0.064),
        new THREE.Vector2(0.032, 0.092),
        new THREE.Vector2(0.016, 0.106),
        new THREE.Vector2(0.026, 0.118),
        new THREE.Vector2(0.008, 0.146),
        new THREE.Vector2(0.001, 0.162),
      ],
      22,
    ),
    22,
  );
  const dwarfBalusterGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.001, 0),
        new THREE.Vector2(0.044, 0),
        new THREE.Vector2(0.042, 0.022),
        new THREE.Vector2(0.028, 0.045),
        new THREE.Vector2(0.048, 0.105),
        new THREE.Vector2(0.044, 0.155),
        new THREE.Vector2(0.022, 0.215),
        new THREE.Vector2(0.034, 0.242),
        new THREE.Vector2(0.038, 0.268),
        new THREE.Vector2(0.001, 0.268),
      ],
      20,
    ),
    20,
  );

  // ---------------------------------------------------------------------------
  // 1. MULTI-TIER CARVED STONE, TIMBER & BRONZE PEDESTAL PLINTH (y = 0 .. 0.46m)
  // ---------------------------------------------------------------------------
  const subPlinth = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.12, 1.30), basaltMat);
  subPlinth.position.y = 0.06;
  subPlinth.castShadow = true;
  subPlinth.receiveShadow = true;

  const subPlinthFillet = new THREE.Mesh(new THREE.BoxGeometry(2.78, 0.022, 1.22), bronzeMat);
  subPlinthFillet.position.y = 0.125;

  // Chamfered limestone water-table drip course
  const waterTable = new THREE.Mesh(new THREE.BoxGeometry(2.70, 0.08, 1.16), limestoneMat);
  waterTable.position.y = 0.17;
  waterTable.castShadow = true;
  waterTable.receiveShadow = true;

  const plinthMolding = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.036, 1.04), sandstoneMat);
  plinthMolding.position.y = 0.228;

  // Carved timber & basalt coffered dado drum
  const upperDado = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.17, 0.94), darkOakWoodMat);
  upperDado.position.y = 0.331;
  upperDado.castShadow = true;
  upperDado.receiveShadow = true;

  const plinthCapStone = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.042, 1.02), limestoneMat);
  plinthCapStone.position.y = 0.437;
  plinthCapStone.castShadow = true;

  const plinthBronzeLip = new THREE.Mesh(new THREE.BoxGeometry(2.60, 0.018, 1.06), bronzeMat);
  plinthBronzeLip.position.y = 0.465;

  stele.add(
    subPlinth,
    subPlinthFillet,
    waterTable,
    plinthMolding,
    upperDado,
    plinthCapStone,
    plinthBronzeLip,
  );

  // 4 corner bronze anchor shoes + turned lotus-kalash corner guard urns on base footing
  for (const cx of [-1.37, 1.37]) {
    for (const cz of [-0.59, 0.59]) {
      const cornerShoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.13, 0.14), bronzeMat);
      cornerShoe.position.set(cx, 0.065, cz);
      const shoeCap = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.02, 0.11), ironMat);
      shoeCap.position.set(cx, 0.14, cz);
      const cornerUrn = new THREE.Mesh(cornerUrnFinialGeo, bronzeMat);
      cornerUrn.position.set(cx, 0.15, cz);
      cornerUrn.castShadow = true;
      stele.add(cornerShoe, shoeCap, cornerUrn);
    }
  }

  // Center carved bronze apron medallion on front & back water-table
  for (const dirZ of [-1, 1]) {
    const apronPlate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.056, 0.018), bronzeMat);
    apronPlate.position.set(0, 0.17, dirZ * 0.585);
    const apronBoss = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), accentSatinMat);
    apronBoss.position.set(0, 0.17, dirZ * 0.596);
    stele.add(apronPlate, apronBoss);
  }

  // 3 Recessed Coffered Panels + Lathed Lotus Rosettes + Rivets on Front & Back Dado Faces
  for (const bx of [-0.78, 0, 0.78]) {
    for (const bz of [-0.476, 0.476]) {
      const dirZ = Math.sign(bz);
      const dadoFrame = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.118, 0.018), bronzeMat);
      dadoFrame.position.set(bx, 0.331, bz);
      const dadoInsert = new THREE.Mesh(new THREE.BoxGeometry(0.57, 0.086, 0.022), basaltMat);
      dadoInsert.position.set(bx, 0.331, bz + dirZ * 0.004);
      const rosetteOuter = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.038, 0.014, 20),
        bronzeMat,
      );
      rosetteOuter.rotation.x = Math.PI / 2;
      rosetteOuter.position.set(bx, 0.331, bz + dirZ * 0.017);
      const rosetteRing = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.004, 8, 16), ironMat);
      rosetteRing.position.set(bx, 0.331, bz + dirZ * 0.022);
      const rosetteBoss = new THREE.Mesh(new THREE.SphereGeometry(0.015, 12, 10), accentSatinMat);
      rosetteBoss.position.set(bx, 0.331, bz + dirZ * 0.024);
      stele.add(dadoFrame, dadoInsert, rosetteOuter, rosetteRing, rosetteBoss);

      for (const rx of [-0.24, 0.24]) {
        const stud = new THREE.Mesh(new THREE.SphereGeometry(0.010, 8, 8), bronzeMat);
        stud.position.set(bx + rx, 0.331, bz + dirZ * 0.016);
        stele.add(stud);
      }
    }
  }
  // End-cap lotus medallions on left & right dado faces
  for (const ex of [-1.246, 1.246]) {
    const dirX = Math.sign(ex);
    const endFrame = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.118, 0.64), bronzeMat);
    endFrame.position.set(ex, 0.331, 0);
    const endInsert = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.086, 0.58), basaltMat);
    endInsert.position.set(ex + dirX * 0.004, 0.331, 0);
    const endRosette = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.038, 0.016, 20),
      bronzeMat,
    );
    endRosette.rotation.z = Math.PI / 2;
    endRosette.position.set(ex + dirX * 0.017, 0.331, 0);
    const endBoss = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 8), accentSatinMat);
    endBoss.position.set(ex + dirX * 0.024, 0.331, 0);
    stele.add(endFrame, endInsert, endRosette, endBoss);
  }

  // Twin Front & Rear Guarded Low-Profile Bronze Ground Uplight Fixtures on Water-Table Apron
  for (const dirZ of [-1, 1]) {
    for (const ux of [-0.54, 0.54]) {
      const uRing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.056, 0.066, 0.028, 18),
        bronzeMat,
      );
      uRing.position.set(ux, 0.218, dirZ * 0.52);
      const uLens = new THREE.Mesh(
        new THREE.CylinderGeometry(0.040, 0.040, 0.010, 18),
        lanternMats.warmLamp,
      );
      uLens.position.set(ux, 0.230, dirZ * 0.52);
      // Full sculpted solid bronze glare-guard bezel & outer lip around uplight lens
      const uBezel = new THREE.Mesh(
        new THREE.TorusGeometry(0.048, 0.010, 10, 20),
        ironMat,
      );
      uBezel.rotation.x = Math.PI / 2;
      uBezel.position.set(ux, 0.232, dirZ * 0.52);
      const uHood = new THREE.Mesh(
        new THREE.BoxGeometry(0.095, 0.018, 0.026),
        bronzeMat,
      );
      uHood.position.set(ux, 0.236, dirZ * 0.562);
      stele.add(uRing, uLens, uBezel, uHood);
    }
  }

  // ---------------------------------------------------------------------------
  // 2. TURNED & FLUTED CLASSICAL-NEWARI TWIN COLUMNS + LOTUS NECKS + TUDAL STRUTS
  // ---------------------------------------------------------------------------
  const atticBaseGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.160, 0),
        new THREE.Vector2(0.156, 0.028),
        new THREE.Vector2(0.122, 0.056),
        new THREE.Vector2(0.138, 0.082),
        new THREE.Vector2(0.112, 0.106),
        new THREE.Vector2(0, 0.106),
      ],
      28,
    ),
    28,
  );
  const colCapGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.098, 0),
        new THREE.Vector2(0.118, 0.025),
        new THREE.Vector2(0.148, 0.080),
        new THREE.Vector2(0.172, 0.125),
        new THREE.Vector2(0.178, 0.155),
        new THREE.Vector2(0, 0.155),
      ],
      28,
    ),
    28,
  );

  for (const sx of [-1.08, 1.08]) {
    const colShoe = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 0.36), basaltMat);
    colShoe.position.set(sx, 0.525, 0);
    colShoe.castShadow = true;

    const colShoeTrim = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.024, 0.38), bronzeMat);
    colShoeTrim.position.set(sx, 0.586, 0);

    const colAttic = new THREE.Mesh(atticBaseGeo, bronzeMat);
    colAttic.position.set(sx, 0.598, 0);

    // Tapered carved hardwood shaft
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.096, 0.112, 1.46, 26),
      darkOakWoodMat,
    );
    shaft.position.set(sx, 1.42, 0);
    shaft.castShadow = true;

    // Lower, Middle & Upper Turned Bronze Astragal Collar Rings with Beaded Rivets
    for (const [cy, cr] of [
      [0.75, 0.115],
      [1.42, 0.109],
      [2.05, 0.103],
    ]) {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(cr, 0.014, 12, 26), bronzeMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(sx, cy, 0);
      stele.add(collar);
      for (let bi = 0; bi < 8; bi++) {
        const ba = (bi / 8) * Math.PI * 2;
        const bead = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), bronzeMat);
        bead.position.set(sx + Math.cos(ba) * (cr + 0.011), cy, Math.sin(ba) * (cr + 0.011));
        stele.add(bead);
      }
    }

    // 8 Vertical Bronze Fluting Ribs cleanly inset along shaft
    for (let fi = 0; fi < 8; fi++) {
      const fa = (fi / 8) * Math.PI * 2;
      const rib = new THREE.Mesh(
        new THREE.CylinderGeometry(0.009, 0.011, 1.38, 8),
        bronzeMat,
      );
      rib.position.set(sx + Math.cos(fa) * 0.104, 1.42, Math.sin(fa) * 0.104);
      stele.add(rib);
    }

    // 8-Petal Carved Bronze Lotus Necking Collar (Padma-Bandha) beneath Capital
    for (let pi = 0; pi < 8; pi++) {
      const pa = (pi / 8) * Math.PI * 2;
      const petal = new THREE.Mesh(lotusPetalColGeo, bronzeMat);
      petal.rotation.order = 'YXZ';
      petal.position.set(sx + Math.sin(pa) * 0.100, 2.085, Math.cos(pa) * 0.100);
      petal.rotation.y = pa;
      petal.rotation.x = -0.26;
      stele.add(petal);
    }

    // Carved Limestone Capital + Stepped Bronze Abacus + Corner Scroll Volutes
    const cap = new THREE.Mesh(colCapGeo, limestoneMat);
    cap.position.set(sx, 2.135, 0);
    const abacusLower = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.022, 0.36), bronzeMat);
    abacusLower.position.set(sx, 2.298, 0);
    const abacus = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.036, 0.40), bronzeMat);
    abacus.position.set(sx, 2.322, 0);
    stele.add(colShoe, colShoeTrim, colAttic, shaft, cap, abacusLower, abacus);

    for (const vx of [-0.148, 0.148]) {
      for (const vz of [-0.148, 0.148]) {
        const volute = new THREE.Mesh(
          new THREE.CylinderGeometry(0.030, 0.030, 0.054, 16),
          bronzeMat,
        );
        volute.rotation.z = Math.PI / 2;
        volute.position.set(sx + vx, 2.265, vz);
        const voluteEye = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), ironMat);
        voluteEye.position.set(sx + vx + Math.sign(vx) * 0.026, 2.265, vz);
        stele.add(volute, voluteEye);
      }
    }

    // Authentic Nepali Carved Tudal Eave Struts with bronze shoe, mid collar, and stepped corbel head
    for (const sz of [-1, 1]) {
      const strutCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, 2.04, sz * 0.115),
        new THREE.Vector3(sx, 2.22, sz * 0.245),
        new THREE.Vector3(sx, 2.42, sz * 0.375),
      ]);
      const tudal = new THREE.Mesh(
        new THREE.TubeGeometry(strutCurve, 14, 0.024, 10, false),
        darkOakWoodMat,
      );
      tudal.castShadow = true;
      const strutShoe = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.036, 0.062), bronzeMat);
      strutShoe.position.set(sx, 2.05, sz * 0.125);
      const strutMidRing = new THREE.Mesh(new THREE.TorusGeometry(0.030, 0.008, 8, 16), bronzeMat);
      strutMidRing.rotation.x = sz * 0.68;
      strutMidRing.position.set(sx, 2.22, sz * 0.245);
      const strutCap = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.044, 0.084), bronzeMat);
      strutCap.position.set(sx, 2.43, sz * 0.375);
      stele.add(tudal, strutShoe, strutMidRing, strutCap);
    }
  }

  // ---------------------------------------------------------------------------
  // 3. LOWER MOLDED SILL, LATHED VASE BALUSTERS & FILIGREE BRASS JALI GRILLE
  // ---------------------------------------------------------------------------
  const sillBeam = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.078, 0.24), limestoneMat);
  sillBeam.position.set(0, 0.785, 0);
  sillBeam.castShadow = true;

  const sillUnderTrim = new THREE.Mesh(new THREE.BoxGeometry(1.90, 0.018, 0.22), bronzeMat);
  sillUnderTrim.position.set(0, 0.742, 0);

  const sillBronzeCap = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.024, 0.26), bronzeMat);
  sillBronzeCap.position.set(0, 0.836, 0);
  stele.add(sillBeam, sillUnderTrim, sillBronzeCap);

  // Turned 20-segment Kalash dwarf balusters beneath sill
  for (const bx of [-0.74, -0.44, 0.44, 0.74]) {
    const bal = new THREE.Mesh(dwarfBalusterGeo, limestoneMat);
    bal.position.set(bx, 0.474, 0);
    bal.castShadow = true;
    const balRing = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.008, 8, 18), bronzeMat);
    balRing.rotation.x = Math.PI / 2;
    balRing.position.set(bx, 0.60, 0);
    stele.add(bal, balRing);
  }

  // Central diamond brass jali fretwork medallion between sill and plinth
  const jaliFrame = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.265, 0.054), ironMat);
  jaliFrame.position.set(0, 0.605, 0);
  const jaliOuterBead = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.28, 0.032), bronzeMat);
  jaliOuterBead.position.set(0, 0.605, 0);
  const jaliMedallion = new THREE.Mesh(new THREE.TorusGeometry(0.094, 0.013, 10, 24), bronzeMat);
  jaliMedallion.position.set(0, 0.605, 0);
  const jaliCenterBoss = new THREE.Mesh(new THREE.OctahedronGeometry(0.040, 0), accentSatinMat);
  jaliCenterBoss.position.set(0, 0.605, 0);
  stele.add(jaliOuterBead, jaliFrame, jaliMedallion, jaliCenterBoss);
  for (let ji = -3; ji <= 3; ji++) {
    const barA = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.22, 0.022), bronzeMat);
    barA.position.set(ji * 0.072, 0.605, 0);
    barA.rotation.z = Math.PI / 4;
    const barB = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.22, 0.022), bronzeMat);
    barB.position.set(ji * 0.072, 0.605, 0);
    barB.rotation.z = -Math.PI / 4;
    stele.add(barA, barB);
  }

  // Twin stepped bronze cradle brackets supporting bottom of plaque frame
  for (const cx of [-0.52, 0.52]) {
    const cradle = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.075, 0.22), bronzeMat);
    cradle.position.set(cx, 0.88, 0);
    const cradlePad = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.024, 0.24), ironMat);
    cradlePad.position.set(cx, 0.855, 0);
    stele.add(cradle, cradlePad);
  }

  // ---------------------------------------------------------------------------
  // 4. HIGH-RES 1024x512 ENGRAVED PLAQUE + STEPPED FILIGREE FRAME + GALLERY LAMPS
  // ---------------------------------------------------------------------------
  const plaqueMat = getStelePlaqueMat(mats, title, subtitle, accentHex);

  const boardW = 1.88;
  const boardH = 0.94;
  const boardY = 1.44;

  // Inner slate core backing (strictly smaller in Z than mitered outer rails so zero coplanar faces)
  const coreBacking = new THREE.Mesh(
    new THREE.BoxGeometry(boardW + 0.04, boardH + 0.04, 0.13),
    basaltMat,
  );
  coreBacking.position.set(0, boardY, 0);
  coreBacking.castShadow = true;
  coreBacking.receiveShadow = true;
  stele.add(coreBacking);

  // 4 Clean Mitered Burnished Bronze Perimeter Frame Bars + Inner Beaded Step Fillet
  const railThick = 0.070;
  const railDepth = 0.188;
  const topRail = new THREE.Mesh(
    new THREE.BoxGeometry(boardW + railThick * 2, railThick, railDepth),
    bronzeMat,
  );
  topRail.position.set(0, boardY + boardH * 0.5 + railThick * 0.5, 0);
  const botRail = new THREE.Mesh(
    new THREE.BoxGeometry(boardW + railThick * 2, railThick, railDepth),
    bronzeMat,
  );
  botRail.position.set(0, boardY - boardH * 0.5 - railThick * 0.5, 0);
  const leftRail = new THREE.Mesh(
    new THREE.BoxGeometry(railThick, boardH, railDepth),
    bronzeMat,
  );
  leftRail.position.set(-(boardW * 0.5 + railThick * 0.5), boardY, 0);
  const rightRail = new THREE.Mesh(
    new THREE.BoxGeometry(railThick, boardH, railDepth),
    bronzeMat,
  );
  rightRail.position.set(boardW * 0.5 + railThick * 0.5, boardY, 0);
  stele.add(topRail, botRail, leftRail, rightRail);

  // Inner recessed stepped dark-iron frame bead on both front & back
  for (const dirZ of [-1, 1]) {
    const bz = dirZ * 0.076;
    const hBeadTop = new THREE.Mesh(new THREE.BoxGeometry(boardW + 0.02, 0.014, 0.016), ironMat);
    hBeadTop.position.set(0, boardY + boardH * 0.5 + 0.004, bz);
    const hBeadBot = new THREE.Mesh(new THREE.BoxGeometry(boardW + 0.02, 0.014, 0.016), ironMat);
    hBeadBot.position.set(0, boardY - boardH * 0.5 - 0.004, bz);
    const vBeadL = new THREE.Mesh(new THREE.BoxGeometry(0.014, boardH, 0.016), ironMat);
    vBeadL.position.set(-(boardW * 0.5 + 0.004), boardY, bz);
    const vBeadR = new THREE.Mesh(new THREE.BoxGeometry(0.014, boardH, 0.016), ironMat);
    vBeadR.position.set(boardW * 0.5 + 0.004, boardY, bz);
    stele.add(hBeadTop, hBeadBot, vBeadL, vBeadR);
  }

  // Top & Bottom Center Plaque Frame Crest Cartouches
  for (const cy of [boardY + boardH * 0.5 + railThick + 0.014, boardY - boardH * 0.5 - railThick - 0.014]) {
    const cartouche = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.032, 0.16), bronzeMat);
    cartouche.position.set(0, cy, 0);
    stele.add(cartouche);
  }

  // Side carved bronze C-scroll filigree ear brackets anchoring plaque neatly to columns
  for (const sx of [-1, 1]) {
    for (const ey of [boardY - 0.30, boardY + 0.30]) {
      const mountBar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.044, 0.088), ironMat);
      mountBar.position.set(sx * (boardW * 0.5 + 0.09), ey, 0);
      const mountCollar = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.078, 0.115), bronzeMat);
      mountCollar.position.set(sx * 0.99, ey, 0);
      const scrollRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.034, 0.009, 10, 18),
        bronzeMat,
      );
      scrollRing.position.set(sx * 1.028, ey + (ey > boardY ? 0.054 : -0.054), 0);
      const scrollPearl = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), accentSatinMat);
      scrollPearl.position.set(sx * 1.028, ey + (ey > boardY ? 0.054 : -0.054), 0);
      stele.add(mountBar, mountCollar, scrollRing, scrollPearl);
    }
  }

  // 4 Corner Stepped Rosette Clasps with Bronze Diamond Bosses & Hex Rivets
  for (const cx of [-1, 1]) {
    for (const cy of [-1, 1]) {
      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.114, 0.114, 0.208), ironMat);
      clasp.position.set(
        cx * (boardW * 0.5 + railThick * 0.5),
        boardY + cy * (boardH * 0.5 + railThick * 0.5),
        0,
      );
      const claspTrim = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.082, 0.218), bronzeMat);
      claspTrim.position.copy(clasp.position);
      stele.add(clasp, claspTrim);
      for (const rz of [-0.114, 0.114]) {
        const riv = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.016, 8), bronzeMat);
        riv.rotation.x = Math.PI / 2;
        riv.position.set(clasp.position.x, clasp.position.y, rz);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), accentSatinMat);
        dome.position.set(clasp.position.x, clasp.position.y, rz + Math.sign(rz) * 0.007);
        stele.add(riv, dome);
      }
    }
  }

  // Double-Sided Crisp Engraved Plaque Faces + Deeply Recessed Brass Gallery Luminaires
  for (const faceZ of [0.072, -0.072]) {
    const dir = Math.sign(faceZ);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(boardW, boardH), plaqueMat);
    face.position.set(0, boardY, faceZ);
    if (dir < 0) face.rotation.y = Math.PI;
    stele.add(face);

    // Sculpted bronze wall escutcheons, knuckle collars & twin gooseneck picture lamp arms
    for (const lx of [-0.42, 0.42]) {
      const wallPlate = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.042, 0.024, 16),
        bronzeMat,
      );
      wallPlate.rotation.x = Math.PI / 2;
      wallPlate.position.set(lx, 2.34, dir * 0.345);

      const wallCollar = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.006, 8, 16), ironMat);
      wallCollar.position.set(lx, 2.34, dir * 0.362);

      const lArm = new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(lx, 2.34, dir * 0.35),
            new THREE.Vector3(lx, 2.365, dir * 0.475),
            new THREE.Vector3(lx, 2.255, dir * 0.515),
          ]),
          14,
          0.012,
          10,
          false,
        ),
        bronzeMat,
      );
      const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.020, 10, 8), bronzeMat);
      knuckle.position.set(lx, 2.26, dir * 0.515);
      stele.add(wallPlate, wallCollar, lArm, knuckle);
    }

    // Deeply Recessed Beveled Brass Gallery Cowl (warm tube tucked well inside shade!)
    const hoodGroup = new THREE.Group();
    hoodGroup.position.set(0, 2.24, dir * 0.515);
    hoodGroup.rotation.x = dir * 0.34;

    const hoodTop = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.022, 0.112), bronzeMat);
    hoodTop.position.set(0, 0.020, 0);

    const hoodCrownSpine = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 1.18, 14),
      bronzeMat,
    );
    hoodCrownSpine.rotation.z = Math.PI / 2;
    hoodCrownSpine.position.set(0, 0.026, 0);

    // Deep front visor lip extending down to y = -0.028 so the warm bar stays neatly shielded inside!
    const hoodOuterLip = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 0.064, 0.018),
      bronzeMat,
    );
    hoodOuterLip.position.set(0, -0.008, dir * 0.050);

    const hoodInnerLip = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 0.040, 0.016),
      bronzeMat,
    );
    hoodInnerLip.position.set(0, 0.002, -dir * 0.048);

    // Turned decorative end-caps + finial knobs + 3 brass stiffening rib straps
    for (const ex of [-0.585, 0.585]) {
      const endCap = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.060, 0.112), bronzeMat);
      endCap.position.set(ex, -0.004, 0);
      const endKnob = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), bronzeMat);
      endKnob.position.set(ex + Math.sign(ex) * 0.018, 0.002, 0);
      hoodGroup.add(endCap, endKnob);
    }
    for (const sx of [-0.42, 0, 0.42]) {
      const ribStrap = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.030, 0.120), ironMat);
      ribStrap.position.set(sx, 0.018, 0);
      hoodGroup.add(ribStrap);
    }

    // Recessed warm LED diffuser bar tucked above bottom cowl rim (y = -0.002 > -0.040 visor edge)
    const warmLedBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.010, 0.010, 1.08, 12),
      lanternMats.warmLamp,
    );
    warmLedBar.rotation.z = Math.PI / 2;
    warmLedBar.position.set(0, -0.002, 0);
    hoodGroup.add(hoodTop, hoodCrownSpine, hoodOuterLip, hoodInnerLip, warmLedBar);
    stele.add(hoodGroup);
  }

  // ---------------------------------------------------------------------------
  // 5. CARVED ENTABLATURE, TORANA CREST, ANKHIJHYAL DRUM & JHINGATI PAGODA ROOFS
  // ---------------------------------------------------------------------------
  const architrave = new THREE.Mesh(new THREE.BoxGeometry(2.78, 0.14, 0.72), darkOakWoodMat);
  architrave.position.y = 2.41;
  architrave.castShadow = true;

  // Recessed bronze architrave frieze trim & central Torana medallion crest
  for (const kz of [-0.366, 0.366]) {
    const dir = Math.sign(kz);
    for (const px of [-0.66, 0.66]) {
      const friezeStrip = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.065, 0.014), bronzeMat);
      friezeStrip.position.set(px, 2.41, kz);
      const friezeInlay = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.042, 0.018), ironMat);
      friezeInlay.position.set(px, 2.41, kz + dir * 0.002);
      stele.add(friezeStrip, friezeInlay);
    }

    const keyPlate = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.165, 0.026), bronzeMat);
    keyPlate.position.set(0, 2.41, kz);
    const toranaArch = new THREE.Mesh(
      new THREE.TorusGeometry(0.068, 0.014, 10, 20, Math.PI),
      bronzeMat,
    );
    toranaArch.position.set(0, 2.39, kz + dir * 0.016);
    const keyBezel = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.009, 8, 20), bronzeMat);
    keyBezel.position.set(0, 2.405, kz + dir * 0.018);
    const keyJewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), accentSatinMat);
    keyJewel.position.set(0, 2.405, kz + dir * 0.020);
    stele.add(keyPlate, toranaArch, keyBezel, keyJewel);
  }

  // 13 Carved Limestone Dentils + Projecting Beam-End Modillions (Dhalin)
  for (let di = -6; di <= 6; di++) {
    const dx = di * 0.21;
    const dent = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.048, 0.80), limestoneMat);
    dent.position.set(dx, 2.504, 0);
    stele.add(dent);

    if (di % 2 === 0) {
      const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.045, 0.96), darkOakWoodMat);
      rafter.position.set(dx, 2.54, 0);
      const rafterCap = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.048, 0.022), bronzeMat);
      for (const rz of [-0.482, 0.482]) {
        const cap = rafterCap.clone();
        cap.position.set(dx, 2.54, rz);
        stele.add(cap);
      }
      stele.add(rafter);
    }
  }

  const eaveCornice = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.072, 0.94), limestoneMat);
  eaveCornice.position.y = 2.562;
  eaveCornice.castShadow = true;

  const eaveBronze = new THREE.Mesh(new THREE.BoxGeometry(3.04, 0.024, 1.00), bronzeMat);
  eaveBronze.position.y = 2.610;
  stele.add(architrave, eaveCornice, eaveBronze);

  // Exposed Perimeter Timber Rafter Tails (Musi) with Carved Bronze Tips under Lower Roof Eaves
  for (let ri = -8; ri <= 8; ri++) {
    const rx = ri * 0.18;
    for (const rz of [-0.53, 0.53]) {
      const musi = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.032, 0.16), darkOakWoodMat);
      musi.position.set(rx, 2.616, rz);
      const musiTip = new THREE.Mesh(new THREE.BoxGeometry(0.050, 0.036, 0.022), bronzeMat);
      musiTip.position.set(rx, 2.616, rz + Math.sign(rz) * 0.082);
      stele.add(musi, musiTip);
    }
  }

  // Lower Concave Pagoda Roof Tier + Curved Jhingati Tile Ribs + Eave Fascia Trim
  const lowerRoofGeo = buildConcavePagodaRoofGeo(3.26, 1.24, 2.18, 0.70, 0.28, 0.042, 6);
  const lowerRoof = new THREE.Mesh(lowerRoofGeo, roofSlateMat);
  lowerRoof.position.y = 2.622;
  lowerRoof.castShadow = true;
  lowerRoof.receiveShadow = true;

  const lowerRibsGeo = buildSteleJhingatiTileRibsGeo(3.26, 1.24, 2.18, 0.70, 0.28, 0.042, 0.145, 0.14);
  const lowerRibs = new THREE.Mesh(lowerRibsGeo, tileRibMat);
  lowerRibs.position.y = 2.622;
  lowerRibs.castShadow = true;
  lowerRibs.receiveShadow = true;

  // Carved bronze eave fascia drip trim + scalloped Thapa drop medallions around lower roof perimeter
  for (const ez of [-0.625, 0.625]) {
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(3.24, 0.024, 0.024), bronzeMat);
    fascia.position.set(0, 2.625, ez);
    stele.add(fascia);
    for (let xi = -10; xi <= 10; xi++) {
      const drop = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.011, 0.016, 8), bronzeMat);
      drop.position.set(xi * 0.145, 2.612, ez + Math.sign(ez) * 0.006);
      stele.add(drop);
    }
  }
  for (const ex of [-1.635, 1.635]) {
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.024, 1.24), bronzeMat);
    fascia.position.set(ex, 2.625, 0);
    stele.add(fascia);
    for (let zi = -3; zi <= 3; zi++) {
      const drop = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.010, 0.016, 8), bronzeMat);
      drop.position.set(ex + Math.sign(ex) * 0.006, 2.612, zi * 0.14);
      stele.add(drop);
    }
  }

  // 4 Upturned Bronze Corner Hip Ridges + Makara Scroll Terminals + Solid Thick-Walled Ghanti Bells
  for (const cx of [-1, 1]) {
    for (const cz of [-1, 1]) {
      const hipCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(cx * 1.07, 2.90, cz * 0.34),
        new THREE.Vector3(cx * 1.36, 2.75, cz * 0.48),
        new THREE.Vector3(cx * 1.63, 2.628, cz * 0.62),
        new THREE.Vector3(cx * 1.695, 2.685, cz * 0.652),
      ]);
      const hipRib = new THREE.Mesh(
        new THREE.TubeGeometry(hipCurve, 18, 0.021, 12, false),
        bronzeMat,
      );
      hipRib.castShadow = true;

      // Sculpted Makara / Scroll Tip Cap + Closed Ring Volute + Finial Pearl (zero open cuts!)
      const tipPos = new THREE.Vector3(cx * 1.695, 2.685, cz * 0.652);
      const tipCap = new THREE.Mesh(new THREE.SphereGeometry(0.024, 14, 10), bronzeMat);
      tipCap.position.copy(tipPos);
      const tipCollar = new THREE.Mesh(new THREE.TorusGeometry(0.023, 0.007, 10, 18), bronzeMat);
      tipCollar.position.set(cx * 1.675, 2.668, cz * 0.642);
      tipCollar.rotation.order = 'YXZ';
      tipCollar.rotation.y = Math.atan2(cx * 0.065, cz * 0.032);
      tipCollar.rotation.x = Math.PI / 3;

      const volute = new THREE.Mesh(
        new THREE.TorusGeometry(0.020, 0.007, 10, 18),
        bronzeMat,
      );
      volute.position.set(cx * 1.710, 2.706, cz * 0.659);
      volute.rotation.y = Math.atan2(cz * 0.032, cx * 0.065);
      const tipPearl = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), accentSatinMat);
      tipPearl.position.set(cx * 1.718, 2.728, cz * 0.663);

      // Suspension eye + 3-link forged chain + solid double-walled Ghanti + internal clapper + Pipal leaf
      const bellX = cx * 1.648;
      const bellZ = cz * 0.628;
      const eaveEye = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0035, 8, 14), bronzeMat);
      eaveEye.position.set(bellX, 2.614, bellZ);

      for (let li = 0; li < 3; li++) {
        const link = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.003, 8, 14), bronzeMat);
        link.position.set(bellX, 2.600 - li * 0.014, bellZ);
        link.rotation.y = (li % 2) * (Math.PI / 2);
        stele.add(link);
      }

      const bellCrownRing = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0038, 8, 14), bronzeMat);
      bellCrownRing.position.set(bellX, 2.556, bellZ);

      const ghanti = new THREE.Mesh(ghantiBellGeo, bronzeMat);
      ghanti.position.set(bellX, 2.478, bellZ);
      ghanti.castShadow = true;

      // Exterior waist relief bands around the Ghanti
      const waistBand = new THREE.Mesh(new THREE.TorusGeometry(0.0255, 0.003, 8, 22), ironMat);
      waistBand.rotation.x = Math.PI / 2;
      waistBand.position.set(bellX, 2.534, bellZ);

      // Continuous internal clapper rod -> clapper ball -> heart-shaped Pipal leaf wind vane
      const clapperStem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0026, 0.0026, 0.088, 8),
        bronzeMat,
      );
      clapperStem.position.set(bellX, 2.496, bellZ);

      const clapperBall = new THREE.Mesh(new THREE.SphereGeometry(0.010, 12, 10), bronzeMat);
      clapperBall.position.set(bellX, 2.479, bellZ);

      const pipalVane = new THREE.Mesh(pipalLeafGeo, bronzeMat);
      pipalVane.position.set(bellX, 2.438, bellZ);
      pipalVane.rotation.y = (cx > 0 ? 0.45 : -0.45) + (cz > 0 ? 0.2 : -0.2);

      stele.add(
        hipRib,
        tipCap,
        tipCollar,
        volute,
        tipPearl,
        eaveEye,
        bellCrownRing,
        ghanti,
        waistBand,
        clapperStem,
        clapperBall,
        pipalVane,
      );
    }
  }

  // Clerestory Neck / Frieze Drum with 3D Carved Newari Ankhijhyal Lattice Windows
  const upperFrieze = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.155, 0.64), accentSatinMat);
  upperFrieze.position.y = 2.972;

  const upperFriezeBaseTrim = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.020, 0.68), bronzeMat);
  upperFriezeBaseTrim.position.y = 2.904;

  const upperBelt = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.030, 0.70), bronzeMat);
  upperBelt.position.y = 3.058;

  // Corner bronze pilasters on clerestory drum
  for (const cx of [-1.06, 1.06]) {
    for (const cz of [-0.32, 0.32]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.155, 0.044), bronzeMat);
      pil.position.set(cx, 2.972, cz);
      stele.add(pil);
    }
  }

  // 3 Front & 3 Back carved Ankhijhyal lattice windows + 2 Side End windows
  for (const wx of [-0.66, 0, 0.66]) {
    for (const dirZ of [-1, 1]) {
      buildAnkhijhyalWindow(
        stele,
        wx,
        2.974,
        dirZ * 0.321,
        dirZ > 0 ? 0 : Math.PI,
        0.30,
        0.092,
        bronzeMat,
        darkOakWoodMat,
        ironMat,
      );
    }
  }
  for (const dirX of [-1, 1]) {
    buildAnkhijhyalWindow(
      stele,
      dirX * 1.061,
      2.974,
      0,
      dirX > 0 ? Math.PI / 2 : -Math.PI / 2,
      0.28,
      0.092,
      bronzeMat,
      darkOakWoodMat,
      ironMat,
    );
  }

  // Upper Concave Pagoda Roof Tier + Jhingati Tile Ribs + Eave Trim
  const upperRoofGeo = buildConcavePagodaRoofGeo(2.44, 0.98, 1.46, 0.18, 0.27, 0.038, 6);
  const upperRoof = new THREE.Mesh(upperRoofGeo, roofSlateMat);
  upperRoof.position.y = 3.072;
  upperRoof.castShadow = true;

  const upperRibsGeo = buildSteleJhingatiTileRibsGeo(2.44, 0.98, 1.46, 0.18, 0.27, 0.038, 0.145, 0.135);
  const upperRibs = new THREE.Mesh(upperRibsGeo, tileRibMat);
  upperRibs.position.y = 3.072;
  upperRibs.castShadow = true;

  for (const ez of [-0.495, 0.495]) {
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.020, 0.020), bronzeMat);
    fascia.position.set(0, 3.075, ez);
    stele.add(fascia);
  }
  for (const ex of [-1.225, 1.225]) {
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.020, 0.98), bronzeMat);
    fascia.position.set(ex, 3.075, 0);
    stele.add(fascia);
  }

  // 4 Upper Corner Hip Ridges cleanly joining ridge ends + Upturned Scroll Horns
  for (const cx of [-1, 1]) {
    for (const cz of [-1, 1]) {
      const hipCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(cx * 0.725, 3.340, cz * 0.085),
        new THREE.Vector3(cx * 0.98, 3.190, cz * 0.285),
        new THREE.Vector3(cx * 1.22, 3.072, cz * 0.490),
        new THREE.Vector3(cx * 1.276, 3.122, cz * 0.522),
      ]);
      const hipRib = new THREE.Mesh(
        new THREE.TubeGeometry(hipCurve, 16, 0.019, 10, false),
        bronzeMat,
      );
      hipRib.castShadow = true;
      const tipCap = new THREE.Mesh(new THREE.SphereGeometry(0.021, 12, 10), bronzeMat);
      tipCap.position.set(cx * 1.276, 3.122, cz * 0.522);
      const volute = new THREE.Mesh(
        new THREE.TorusGeometry(0.017, 0.006, 8, 16),
        bronzeMat,
      );
      volute.position.set(cx * 1.288, 3.139, cz * 0.528);
      volute.rotation.y = Math.atan2(cz * 0.032, cx * 0.056);
      const volPearl = new THREE.Mesh(new THREE.SphereGeometry(0.010, 8, 8), accentSatinMat);
      volPearl.position.set(cx * 1.294, 3.157, cz * 0.531);
      stele.add(hipRib, tipCap, volute, volPearl);
    }
  }

  // Carved Bronze Dhuri Ridge Beam + Beaded Crest Spine + Flanking Turned Stupa Finials + Padmasana Gajur
  const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.055, 0.13), bronzeMat);
  ridgeBeam.position.y = 3.356;
  const ridgeCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, 1.56, 20),
    bronzeMat,
  );
  ridgeCap.rotation.z = Math.PI / 2;
  ridgeCap.position.y = 3.394;

  // Continuous scalloped ridge crest spine & beads along Dhuri
  const ridgeCrest = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.026, 0.018), bronzeMat);
  ridgeCrest.position.y = 3.430;
  stele.add(ridgeCrest);
  for (const bx of [-0.56, -0.44, -0.32, -0.20, 0.20, 0.32, 0.44, 0.56]) {
    const crestBead = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), bronzeMat);
    crestBead.position.set(bx, 3.446, 0);
    stele.add(crestBead);
  }

  // 28-segment multi-tier turned Stupa-Kalash flanking end finials + ridge end shoes
  const endFinialGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.001, 0),
        new THREE.Vector2(0.056, 0),
        new THREE.Vector2(0.052, 0.022),
        new THREE.Vector2(0.032, 0.042),
        new THREE.Vector2(0.048, 0.078),
        new THREE.Vector2(0.038, 0.108),
        new THREE.Vector2(0.022, 0.130),
        new THREE.Vector2(0.032, 0.146),
        new THREE.Vector2(0.016, 0.168),
        new THREE.Vector2(0.005, 0.228),
        new THREE.Vector2(0.001, 0.244),
      ],
      26,
    ),
    26,
  );
  for (const fx of [-0.74, 0.74]) {
    const endShoe = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.042, 0.14), ironMat);
    endShoe.position.set(fx, 3.394, 0);
    const endFinial = new THREE.Mesh(endFinialGeo, bronzeMat);
    endFinial.position.set(fx, 3.414, 0);
    endFinial.castShadow = true;
    stele.add(endShoe, endFinial);
  }

  // Central Padmasana Octagonal Pedestal + 8 Carved Lotus Petals + 32-Seg Spline Gajur Spire
  const gajurBhumi = new THREE.Mesh(
    new THREE.CylinderGeometry(0.110, 0.128, 0.046, 8),
    bronzeMat,
  );
  gajurBhumi.position.set(0, 3.416, 0);
  const gajurBhumiTrim = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.010, 10, 28), ironMat);
  gajurBhumiTrim.rotation.x = Math.PI / 2;
  gajurBhumiTrim.position.set(0, 3.440, 0);
  stele.add(gajurBhumi, gajurBhumiTrim);

  for (let pi = 0; pi < 8; pi++) {
    const pa = (pi / 8) * Math.PI * 2;
    const petal = new THREE.Mesh(lotusPetalGajurGeo, bronzeMat);
    petal.rotation.order = 'YXZ';
    petal.position.set(Math.sin(pa) * 0.095, 3.430, Math.cos(pa) * 0.095);
    petal.rotation.y = pa;
    petal.rotation.x = 0.58;
    stele.add(petal);
  }

  const gajurSpline = new THREE.SplineCurve([
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.094, 0),
    new THREE.Vector2(0.088, 0.024),
    new THREE.Vector2(0.056, 0.052),
    new THREE.Vector2(0.086, 0.115), // lush Kalasha belly
    new THREE.Vector2(0.042, 0.175), // constricted neck
    new THREE.Vector2(0.068, 0.200), // 1st Chhatra umbrella disc
    new THREE.Vector2(0.030, 0.220),
    new THREE.Vector2(0.054, 0.242), // 2nd Chhatra disc
    new THREE.Vector2(0.024, 0.260),
    new THREE.Vector2(0.038, 0.280), // 3rd Chhatra disc
    new THREE.Vector2(0.016, 0.305),
    new THREE.Vector2(0.007, 0.385),
    new THREE.Vector2(0.001, 0.420), // Bindu needle tip
  ]);
  const gajurPts = gajurSpline.getPoints(36).map((p) => new THREE.Vector2(Math.max(0.001, p.x), p.y));
  const centralGajur = new THREE.Mesh(
    weldLatheSeamNormals(new THREE.LatheGeometry(gajurPts, 32), 32),
    bronzeMat,
  );
  centralGajur.position.set(0, 3.440, 0);
  centralGajur.castShadow = true;

  stele.add(
    lowerRoof,
    lowerRibs,
    upperFrieze,
    upperFriezeBaseTrim,
    upperBelt,
    upperRoof,
    upperRibs,
    ridgeBeam,
    ridgeCap,
    centralGajur,
  );
  parent.add(stele);
}
