import * as THREE from 'three';
import {
  OPEN_SOURCE_MONUMENTS,
  OPEN_SOURCE_MONUMENTS_BY_ID,
  OPEN_SOURCE_SNAPSHOT,
  OpenSourceMonumentEntry,
} from '../data/openSourceData';
import { makeHeadlessSafeCanvas as makeCanvas } from './canvasCraft';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { PortfolioCampusMaterials } from './portfolioCampusTextures';
import { ProceduralTextureSet } from './proceduralTextures';

export interface OpenSourcePlazaBuilt {
  group: THREE.Group;
  animatedNodes: THREE.Object3D[];
  hitTargets: THREE.Mesh[];
}

function drawRoundedPanel(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  topHex: string,
  botHex: string,
  borderHex: string,
): void {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, topHex);
  grad.addColorStop(1, botHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = borderHex;
  ctx.lineWidth = Math.max(4, w * 0.008);
  ctx.strokeRect(12, 12, w - 24, h - 24);

  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  ctx.strokeRect(22, 22, w - 44, h - 44);
}

function fitCenterText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxW: number,
  fontFamily: string,
  startPx: number,
  weight = 'bold',
): void {
  let px = startPx;
  while (px > 12) {
    ctx.font = `${weight} ${px}px ${fontFamily}`;
    if (ctx.measureText(text).width <= maxW) break;
    px -= 2;
  }
  ctx.fillText(text, x, y, maxW);
}

function createFingerprintTextures(textures: ProceduralTextureSet, accentHex: string): {
  map: THREE.Texture;
  bumpMap: THREE.Texture;
} {
  const safeAccent = accentHex.replace(/[^a-zA-Z0-9]/g, '');
  const map = getCachedTexture(`oss-fingerprint-map-${safeAccent}-v1`, () => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#0a121c';
    ctx.fillRect(0, 0, 512, 512);

    const radial = ctx.createRadialGradient(256, 256, 24, 256, 256, 236);
    radial.addColorStop(0, `${accentHex}55`);
    radial.addColorStop(0.55, `${accentHex}24`);
    radial.addColorStop(1, 'rgba(6, 12, 20, 0)');
    ctx.fillStyle = radial;
    ctx.beginPath();
    ctx.arc(256, 256, 236, 0, Math.PI * 2);
    ctx.fill();

    // Concentric biometric fingerprint arches & whorl ridges
    ctx.lineCap = 'round';
    for (let ring = 0; ring < 14; ring++) {
      const rx = 18 + ring * 13.5;
      const ry = 24 + ring * 15.2;
      const segs = 3 + (ring % 3);
      for (let s = 0; s < segs; s++) {
        const a0 = (s / segs) * Math.PI * 2 + ring * 0.42;
        const span = (Math.PI * 2) / segs - 0.24;
        ctx.strokeStyle = ring % 2 === 0 ? accentHex : '#e2e8f0';
        ctx.globalAlpha = ring % 2 === 0 ? 0.86 : 0.42;
        ctx.lineWidth = ring < 5 ? 5.2 : 4.2;
        ctx.beginPath();
        ctx.ellipse(256, 256, rx, ry, 0.14, a0, a0 + span);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    // Outer verification calibration ring ticks
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 3;
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      const r0 = i % 3 === 0 ? 226 : 234;
      ctx.beginPath();
      ctx.moveTo(256 + Math.cos(ang) * r0, 256 + Math.sin(ang) * r0);
      ctx.lineTo(256 + Math.cos(ang) * 244, 256 + Math.sin(ang) * 244);
      ctx.stroke();
    }

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  });

  const bumpMap = getCachedTexture('oss-fingerprint-bump-v1', () => {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#404040';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#ececec';
    ctx.lineWidth = 3.2;
    for (let ring = 0; ring < 14; ring++) {
      ctx.beginPath();
      ctx.ellipse(128, 128, 9 + ring * 6.8, 12 + ring * 7.6, 0.14, 0, Math.PI * 2);
      ctx.stroke();
    }
    return new THREE.CanvasTexture(c);
  });
  void textures;
  return { map, bumpMap };
}

function getFingerprintPadMaterial(
  textures: ProceduralTextureSet,
  accentHex: string,
): THREE.MeshStandardMaterial {
  const safe = accentHex.replace(/[^a-zA-Z0-9]/g, '');
  return getCachedMaterial(textures, `oss-fp-pad-${safe}-v1`, () => {
    const { map, bumpMap } = createFingerprintTextures(textures, accentHex);
    return new THREE.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 0.03,
      emissive: new THREE.Color(accentHex),
      emissiveMap: map,
      emissiveIntensity: 0.72,
      roughness: 0.28,
      metalness: 0.35,
    });
  });
}

function getHeroPlaqueMaterial(
  textures: ProceduralTextureSet,
  key: string,
  eyebrow: string,
  title: string,
  statLine: string,
  detailLine: string,
  accentHex: string,
): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, `oss-hero-plaque-${key}-v2`, () => {
    const [c, ctx] = makeCanvas(1024, 512);
    drawRoundedPanel(ctx, 1024, 512, '#0b1623', '#050a12', accentHex);
    ctx.textAlign = 'center';
    ctx.fillStyle = accentHex;
    fitCenterText(ctx, eyebrow, 512, 86, 910, 'monospace', 26, 'bold');
    ctx.fillStyle = '#ffffff';
    fitCenterText(ctx, title, 512, 184, 910, 'Georgia, serif', 52, 'bold');
    ctx.fillStyle = '#e2e8f0';
    fitCenterText(ctx, statLine, 512, 272, 910, 'monospace', 31, 'bold');
    ctx.fillStyle = '#cbd5e1';
    fitCenterText(ctx, detailLine, 512, 354, 910, 'sans-serif', 25, 'normal');
    ctx.fillStyle = accentHex;
    fitCenterText(ctx, 'CLICK SCULPTURE OR TOUCH FINGERPRINT STONE TO INSPECT MERGED PRs', 512, 444, 910, 'monospace', 21, 'bold');
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.42,
      roughness: 0.32,
      metalness: 0.25,
    });
  });
}

function getOrgPlaqueMaterial(
  textures: ProceduralTextureSet,
  entry: OpenSourceMonumentEntry,
): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, `oss-org-monument-plaque-${entry.id}-v2`, () => {
    const [c, ctx] = makeCanvas(512, 512);
    drawRoundedPanel(ctx, 512, 512, '#0a1420', '#050a10', entry.accent);

    ctx.textAlign = 'center';
    ctx.fillStyle = entry.accent;
    fitCenterText(
      ctx,
      entry.kind === 'joined-org' ? entry.roleLabel.toUpperCase() : 'UPSTREAM OPEN SOURCE',
      256,
      78,
      440,
      'monospace',
      21,
      'bold',
    );

    ctx.fillStyle = '#ffffff';
    fitCenterText(ctx, entry.owner, 256, 152, 440, 'Georgia, serif', 44, 'bold');

    ctx.fillStyle = entry.accent;
    fitCenterText(
      ctx,
      `${entry.mergedPRs} Merged PR${entry.mergedPRs === 1 ? '' : 's'}`,
      256,
      252,
      440,
      'Georgia, serif',
      48,
      'bold',
    );

    const repoNames = entry.repos.map((r) => r.shortName).join(' · ') || '@aashish254';
    ctx.fillStyle = '#cbd5e1';
    fitCenterText(ctx, repoNames, 256, 324, 430, 'monospace', 23, 'normal');

    ctx.fillStyle = '#94a3b8';
    fitCenterText(ctx, `${entry.commits} commit${entry.commits === 1 ? '' : 's'} · ${entry.repos.length} repo${entry.repos.length === 1 ? '' : 's'}`, 256, 376, 430, 'sans-serif', 21, 'normal');

    ctx.fillStyle = entry.accent;
    fitCenterText(ctx, '[ CLICK OR PRESS E TO INSPECT PRs ]', 256, 448, 440, 'monospace', 18, 'bold');

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.36,
      roughness: 0.35,
      metalness: 0.25,
    });
  });
}

function getSectionBannerMaterial(
  textures: ProceduralTextureSet,
  entry: OpenSourceMonumentEntry,
): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, `oss-section-banner-${entry.id}-v2`, () => {
    const [c, ctx] = makeCanvas(768, 224);
    drawRoundedPanel(ctx, 768, 224, '#09131f', '#040910', entry.accent);

    const hasFlankBadge = entry.id === 'nandhakishorm' || entry.id === 'code-charity';
    const textMaxW = hasFlankBadge ? 488 : 690;

    ctx.textAlign = 'center';
    ctx.fillStyle = entry.accent;
    const tag =
      entry.kind === 'joined-org'
        ? `JOINED ORG WING · ${entry.roleLabel.split('(')[0].trim().toUpperCase()}`
        : entry.kind === 'hero-owner'
          ? 'FLAGSHIP SANCTUARY WING'
          : `DEDICATED SECTION · ${entry.repos.length} REPO${entry.repos.length === 1 ? '' : 'S'}`;
    fitCenterText(ctx, tag, 384, 58, textMaxW, 'monospace', 21, 'bold');

    ctx.fillStyle = '#ffffff';
    fitCenterText(
      ctx,
      `${entry.owner.toUpperCase()} COURT`,
      384,
      126,
      textMaxW,
      'Georgia, serif',
      44,
      'bold',
    );

    ctx.fillStyle = '#cbd5e1';
    fitCenterText(
      ctx,
      `${entry.mergedPRs} MERGED PR${entry.mergedPRs === 1 ? '' : 's'} · ${entry.commits} COMMIT${entry.commits === 1 ? '' : 's'}`,
      384,
      180,
      textMaxW,
      'monospace',
      23,
      'bold',
    );

    if (entry.id === 'nandhakishorm') {
      drawLayaSpiralLogo2D(ctx, 76, 112, 28);
      drawLayaSpiralLogo2D(ctx, 692, 112, 28);
    } else if (entry.id === 'code-charity') {
      for (const bx of [76, 692]) {
        drawCodeCharityCrowdLogo2D(ctx, bx, 112, 40);
        ctx.strokeStyle = entry.accent;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(bx, 112, 40, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.38,
      roughness: 0.3,
      metalness: 0.25,
    });
  });
}

function getAccentMat(
  textures: ProceduralTextureSet,
  hex: string,
  emissiveIntensity = 0.78,
  metalness = 0.25,
  roughness = 0.22,
): THREE.MeshStandardMaterial {
  const safe = hex.replace(/[^a-zA-Z0-9]/g, '');
  return getCachedMaterial(
    textures,
    `oss-accent-${safe}-${Math.round(emissiveIntensity * 100)}-${Math.round(metalness * 100)}`,
    () =>
      new THREE.MeshStandardMaterial({
        color: hex,
        emissive: new THREE.Color(hex),
        emissiveIntensity,
        metalness,
        roughness,
      }),
  );
}

function addFramedBoardToGroup(
  parent: THREE.Group,
  w: number,
  h: number,
  boardMat: THREE.Material,
  frameMat: THREE.Material,
  x: number,
  y: number,
  z: number,
  rotY = 0,
  doubleSided = true,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const backing = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, h + 0.18, 0.12), frameMat);
  backing.castShadow = true;
  g.add(backing);
  const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), boardMat);
  front.position.z = 0.064;
  g.add(front);
  if (doubleSided) {
    const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), boardMat);
    back.rotation.y = Math.PI;
    back.position.z = -0.064;
    g.add(back);
  }
  parent.add(g);
  return g;
}

function makeCarvedHandGeo(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.085, -0.105);
  s.lineTo(0.085, -0.105);
  s.lineTo(0.10, -0.015);
  s.lineTo(0.15, 0.025); // thumb
  s.lineTo(0.12, 0.065);
  s.lineTo(0.08, 0.018);
  s.lineTo(0.088, 0.13); // pinky
  s.lineTo(0.052, 0.13);
  s.lineTo(0.044, 0.032);
  s.lineTo(0.036, 0.165); // ring
  s.lineTo(0.0, 0.165);
  s.lineTo(-0.004, 0.04);
  s.lineTo(-0.012, 0.18); // middle
  s.lineTo(-0.048, 0.18);
  s.lineTo(-0.052, 0.04);
  s.lineTo(-0.064, 0.155); // index
  s.lineTo(-0.10, 0.155);
  s.lineTo(-0.095, -0.015);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

/**
 * Builds the signature Carved Basalt & Champagne-Brass "Hand-Holding / Fingerprint Verification Stone Pillar"
 * with concentric glowing fingerprint pad, carved stone palm relief, animated beacon diamond, and Layer 2 click target.
 */
function buildFingerprintVerificationPillar(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
  lx: number,
  lz: number,
  lookAtLx: number,
  lookAtLz: number,
  scale = 1.0,
): { group: THREE.Group; animatedNodes: THREE.Object3D[]; hitTarget: THREE.Mesh } {
  const group = new THREE.Group();
  group.position.set(lx, 0.1, lz);
  // Face OUTWARD away from the statue toward the approaching visitor
  group.rotation.y = Math.atan2(lx - lookAtLx, lz - lookAtLz);
  group.scale.setScalar(scale);

  const animatedNodes: THREE.Object3D[] = [];
  const accentMat = getAccentMat(textures, entry.accent, 0.85, 0.25, 0.18);
  const fpMat = getFingerprintPadMaterial(textures, entry.accent);

  const basePlinth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.68, 0.22, 8),
    mats.obsidianSteelMat,
  );
  basePlinth.position.y = 0.11;
  basePlinth.castShadow = true;
  basePlinth.receiveShadow = true;

  const brassStep = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.52, 0.07, 8),
    mats.brassMat,
  );
  brassStep.position.y = 0.255;

  // Fluted carved stone column shaft
  const shaftProfile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.24, 0.12),
    new THREE.Vector2(0.21, 0.45),
    new THREE.Vector2(0.19, 0.72),
    new THREE.Vector2(0.27, 0.84),
    new THREE.Vector2(0.001, 0.84),
  ];
  const shaft = new THREE.Mesh(
    new THREE.LatheGeometry(shaftProfile, 16),
    mats.obsidianSteelMat,
  );
  shaft.position.y = 0.29;
  shaft.castShadow = true;

  const midCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.215, 0.02, 8, 24),
    mats.brassMat,
  );
  midCollar.rotation.x = Math.PI / 2;
  midCollar.position.y = 0.72;

  // Sloped obsidian touch-console lectern head
  const cap = new THREE.Group();
  cap.position.set(0, 1.15, 0.04);
  cap.rotation.x = 0.46;

  const slateBlock = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.11, 0.66), mats.obsidianSteelMat);
  slateBlock.castShadow = true;
  const brassRim = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.032, 0.60), mats.brassMat);
  brassRim.position.y = 0.062;

  // Fingerprint circular stone disc + biometric halo ring
  const fpDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.22, 0.025, 28), fpMat);
  fpDisc.position.set(-0.12, 0.088, 0.0);
  const fpHalo = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.015, 8, 28), accentMat);
  fpHalo.rotation.x = Math.PI / 2;
  fpHalo.position.set(-0.12, 0.095, 0.0);

  // Carved Stone Hand Cradle beside fingerprint scanner
  const handMesh = new THREE.Mesh(makeCarvedHandGeo(), mats.brushedAluminumMat);
  handMesh.position.set(0.17, 0.078, 0.03);
  handMesh.castShadow = true;

  cap.add(slateBlock, brassRim, fpDisc, fpHalo, handMesh);

  // Subtle hovering crystal scan beacon
  const beacon = new THREE.Group();
  beacon.position.set(0, 1.56, 0.06);
  beacon.userData.noMerge = true;
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.105, 0), accentMat);
  crystal.scale.set(0.85, 1.35, 0.85);
  const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.011, 8, 24), accentMat);
  orbitRing.rotation.x = 0.75;
  beacon.add(crystal, orbitRing);
  animatedNodes.push(beacon);

  // Invisible Layer 2 interactive hit target
  const hitTarget = new THREE.Mesh(
    new THREE.CylinderGeometry(0.82, 0.88, 2.4, 10),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitTarget.position.y = 1.1;
  hitTarget.layers.set(2);
  hitTarget.userData.noMerge = true;
  hitTarget.userData.nonCollidable = true;
  hitTarget.userData.ossInspectId = entry.id;

  group.add(basePlinth, brassStep, shaft, midCollar, cap, beacon, hitTarget);
  return { group, animatedNodes, hitTarget };
}

function attachMonumentHitVolume(
  parent: THREE.Group,
  entryId: string,
  w: number,
  h: number,
  d: number,
  centerY: number,
): THREE.Mesh {
  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = centerY;
  hitMesh.layers.set(2);
  hitMesh.userData.noMerge = true;
  hitMesh.userData.nonCollidable = true;
  hitMesh.userData.ossInspectId = entryId;
  parent.add(hitMesh);
  return hitMesh;
}

/**
 * 3D Sculpted GitHub Crest Medallion (circular obsidian frame + brushed-chrome silhouette head/ears/tentacles)
 */
function buildGitHubCrestMedallion(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  radius: number,
): THREE.Group {
  const crest = new THREE.Group();
  const emeraldMat = getAccentMat(textures, '#10b981', 0.9, 0.2, 0.18);

  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius, radius * 0.09, 14, 36),
    mats.brushedAluminumMat,
  );
  const innerRim = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.91, radius * 0.032, 10, 36),
    emeraldMat,
  );
  const backingDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.92, radius * 0.92, radius * 0.12, 32),
    mats.obsidianSteelMat,
  );
  backingDisc.rotation.x = Math.PI / 2;

  // Stylized Octocat-inspired head + cat ears + shoulders + curved tentacle silhouette
  const silhouette = new THREE.Shape();
  silhouette.absarc(0, 0.14 * radius, radius * 0.34, Math.PI * 0.18, Math.PI * 0.82, false);
  // Left ear
  silhouette.lineTo(-radius * 0.34, radius * 0.56);
  silhouette.lineTo(-radius * 0.14, radius * 0.44);
  silhouette.lineTo(radius * 0.14, radius * 0.44);
  // Right ear
  silhouette.lineTo(radius * 0.34, radius * 0.56);
  silhouette.lineTo(radius * 0.31, radius * 0.24);
  // Torso taper into base
  silhouette.quadraticCurveTo(radius * 0.34, -radius * 0.25, radius * 0.22, -radius * 0.72);
  silhouette.lineTo(-radius * 0.22, -radius * 0.72);
  silhouette.quadraticCurveTo(-radius * 0.34, -radius * 0.25, -radius * 0.31, radius * 0.24);
  silhouette.closePath();

  const emblemGeo = new THREE.ExtrudeGeometry(silhouette, {
    depth: radius * 0.11,
    bevelEnabled: true,
    bevelThickness: radius * 0.025,
    bevelSize: radius * 0.02,
    bevelSegments: 2,
  });

  const frontEmblem = new THREE.Mesh(emblemGeo, mats.brushedAluminumMat);
  frontEmblem.position.z = radius * 0.04;
  const backEmblem = new THREE.Mesh(emblemGeo, mats.brushedAluminumMat);
  backEmblem.rotation.y = Math.PI;
  backEmblem.position.z = -radius * 0.04;

  // Sweeping coiled tail tentacle curve on both faces
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-radius * 0.2, -radius * 0.44, radius * 0.1),
    new THREE.Vector3(-radius * 0.48, -radius * 0.36, radius * 0.12),
    new THREE.Vector3(-radius * 0.58, -radius * 0.12, radius * 0.12),
    new THREE.Vector3(-radius * 0.42, -radius * 0.02, radius * 0.11),
  ]);
  const tailF = new THREE.Mesh(
    new THREE.TubeGeometry(tailCurve, 18, radius * 0.045, 8, false),
    mats.brushedAluminumMat,
  );
  const tailB = tailF.clone();
  tailB.rotation.y = Math.PI;

  // Glowing emerald cyber eyes
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 0.045, 10, 10),
        emeraldMat,
      );
      eye.position.set(sx * radius * 0.13, radius * 0.16, sz * radius * 0.17);
      crest.add(eye);
    }
  }

  crest.add(outerRing, innerRim, backingDisc, frontEmblem, backEmblem, tailF, tailB);
  return crest;
}

/**
 * CENTRAL MONUMENT (0, 0): GitHub Sovereign Platform & Commit-DAG Constellation
 */
function buildCentralGitHubMonument(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { group: THREE.Group; animatedNodes: THREE.Object3D[]; hitTargets: THREE.Mesh[] } {
  const group = new THREE.Group();
  const animatedNodes: THREE.Object3D[] = [];
  const hitTargets: THREE.Mesh[] = [];

  const emeraldMat = getAccentMat(textures, '#10b981', 0.85, 0.22, 0.2);
  const cyanMat = getAccentMat(textures, '#22d3ee', 0.85, 0.22, 0.2);

  // 1. Multi-tier chamfered octagonal obsidian & silver podium
  const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(4.35, 4.65, 0.26, 8), mats.obsidianSteelMat);
  tier1.position.y = 0.23;
  tier1.castShadow = true;
  tier1.receiveShadow = true;

  const emeraldSeam = new THREE.Mesh(new THREE.CylinderGeometry(3.88, 3.92, 0.07, 8), emeraldMat);
  emeraldSeam.position.y = 0.39;

  const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(3.62, 3.85, 0.32, 8), mats.sandstoneMat);
  tier2.position.y = 0.58;
  tier2.castShadow = true;
  tier2.receiveShadow = true;

  const tier3 = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 2.85, 0.38, 8), mats.obsidianSteelMat);
  tier3.position.y = 0.93;
  tier3.castShadow = true;

  group.add(tier1, emeraldSeam, tier2, tier3);

  // 8 perimeter brass bollards + catenary bronze chains
  const bollardR = 4.05;
  const bollardPts: THREE.Vector3[] = [];
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const bx = Math.cos(ang) * bollardR;
    const bz = Math.sin(ang) * bollardR;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.72, 10), mats.brassMat);
    post.position.set(bx, 0.72, bz);
    post.castShadow = true;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), emeraldMat);
    cap.position.set(bx, 1.12, bz);
    group.add(post, cap);
    bollardPts.push(new THREE.Vector3(bx, 0.98, bz));
  }
  for (let i = 0; i < 8; i++) {
    const a = bollardPts[i];
    const b = bollardPts[(i + 1) % 8];
    const mid = a.clone().lerp(b, 0.5);
    mid.y -= 0.16;
    const chain = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, mid, b]), 10, 0.022, 6, false),
      mats.brassMat,
    );
    group.add(chain);
  }

  // 2. Four swept architectural flying buttress arches converging at y = 10.6m
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const cx = Math.cos(ang);
    const cz = Math.sin(ang);
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx * 2.35, 1.1, cz * 2.35),
      new THREE.Vector3(cx * 2.15, 4.4, cz * 2.15),
      new THREE.Vector3(cx * 1.45, 7.8, cz * 1.45),
      new THREE.Vector3(cx * 0.72, 10.6, cz * 0.72),
    ]);
    const rib = new THREE.Mesh(
      new THREE.TubeGeometry(archCurve, 28, 0.24, 10, false),
      mats.obsidianSteelMat,
    );
    rib.castShadow = true;
    const accentSpine = new THREE.Mesh(
      new THREE.TubeGeometry(archCurve, 28, 0.06, 8, false),
      emeraldMat,
    );
    accentSpine.position.y = 0.08;
    group.add(rib, accentSpine);
  }

  // Central octagonal lantern core & crown collar
  const coreColumn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.92, 9.6, 8),
    mats.obsidianSteelMat,
  );
  coreColumn.position.y = 5.9;
  coreColumn.castShadow = true;

  const crownCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 0.96, 0.64, 16),
    mats.brassMat,
  );
  crownCollar.position.y = 10.75;
  group.add(coreColumn, crownCollar);

  // 3. Sculpted 3D GitHub Crest Medallions facing cardinal directions at y = 7.4m
  const crestEW = buildGitHubCrestMedallion(textures, mats, 1.55);
  crestEW.position.set(0, 7.4, 0);
  crestEW.rotation.y = Math.PI / 2;
  const crestNS = buildGitHubCrestMedallion(textures, mats, 1.55);
  crestNS.position.set(0, 7.4, 0);
  group.add(crestEW, crestNS);

  // Master Ledger plaques at pedestrian eye-height (3.0m) on West & North approaches
  const ledgerMat = getHeroPlaqueMaterial(
    textures,
    'github-hub-master',
    `GITHUB REST API SNAPSHOT · ${OPEN_SOURCE_SNAPSHOT.snapshotLabel.toUpperCase()}`,
    '434 Merged PRs · 400 External',
    '32 External Repos · 21 Owners · +57,873 / −4,536 Lines',
    '1,321 Files · code-charity Member · locvel Admin · NandhaKishorM/laya (322)',
    '#10b981',
  );
  addFramedBoardToGroup(group, 4.4, 2.2, ledgerMat, mats.brassMat, -2.55, 2.75, 0, -Math.PI / 2, true);
  addFramedBoardToGroup(group, 4.4, 2.2, ledgerMat, mats.brassMat, 0, 2.75, -2.55, 0, true);

  // 4. Animated Commit-DAG Constellation Orrery crowning the spire (y = 13.2m)
  const orrery = new THREE.Group();
  orrery.position.set(0, 13.3, 0);
  orrery.userData.noMerge = true;

  const crystalCore = new THREE.Mesh(new THREE.OctahedronGeometry(1.05, 0), mats.brushedAluminumMat);
  const innerCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), emeraldMat);
  orrery.add(crystalCore, innerCore);

  const ringSpecs: Array<{ r: number; tube: number; mat: THREE.Material; tiltX: number; tiltZ: number; nodes: number }> = [
    { r: 2.25, tube: 0.065, mat: emeraldMat, tiltX: 0.58, tiltZ: 0.25, nodes: 6 },
    { r: 1.85, tube: 0.052, mat: cyanMat, tiltX: -0.78, tiltZ: 0.62, nodes: 4 },
    { r: 1.45, tube: 0.045, mat: mats.brassMat, tiltX: 1.1, tiltZ: -0.45, nodes: 4 },
  ];
  for (const rs of ringSpecs) {
    const ringGrp = new THREE.Group();
    ringGrp.rotation.set(rs.tiltX, 0, rs.tiltZ);
    ringGrp.userData.noMerge = true;
    const torus = new THREE.Mesh(new THREE.TorusGeometry(rs.r, rs.tube, 10, 36), rs.mat);
    ringGrp.add(torus);
    for (let k = 0; k < rs.nodes; k++) {
      const a = (k / rs.nodes) * Math.PI * 2;
      const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), k % 2 === 0 ? emeraldMat : cyanMat);
      node.position.set(Math.cos(a) * rs.r, Math.sin(a) * rs.r, 0);
      ringGrp.add(node);
    }
    orrery.add(ringGrp);
    animatedNodes.push(ringGrp);
  }
  animatedNodes.push(crystalCore);
  group.add(orrery);

  // Hit volume on central GitHub sculpture + dedicated Fingerprint Stone Pillar
  hitTargets.push(attachMonumentHitVolume(group, entry.id, 6.2, 13.5, 6.2, 7.0));
  const pillar = buildFingerprintVerificationPillar(
    textures,
    mats,
    entry,
    entry.pillarLx,
    entry.pillarLz,
    0,
    0,
    1.15,
  );
  group.add(pillar.group);
  animatedNodes.push(...pillar.animatedNodes);
  hitTargets.push(pillar.hitTarget);

  return { group, animatedNodes, hitTargets };
}

interface CodeCharityCrowdPoint {
  nx: number;
  ny: number;
  coatHex: string;
  headHex: string;
  scale: number;
}

const CODE_CHARITY_COAT_PALETTE = [
  '#b91c1c',
  '#1d4ed8',
  '#d97706',
  '#047857',
  '#7c3aed',
  '#be185d',
  '#0369a1',
  '#ea580c',
  '#334155',
  '#ca8a04',
  '#0f766e',
  '#1e293b',
  '#e2e8f0',
  '#dc2626',
] as const;

const CODE_CHARITY_HEAD_PALETTE = [
  '#f3d2b3',
  '#d2996c',
  '#8d5524',
  '#292524',
  '#44403c',
  '#57341b',
  '#e5b887',
] as const;

let cachedCodeCharityCrowd: CodeCharityCrowdPoint[] | null = null;

/**
 * Generates deterministic packed crowd coordinates forming the exact 3-part Code Charity
 * crowd-of-people lightbulb silhouette (`image_3d8c6539.png`):
 * - Upper pear bulb dome (with subtle sunlit filament clearing near upper center)
 * - Two crisp separated horizontal Edison screw bands
 * - Bottom inverted triangular contact cap
 * - ~36 scattered walking figures converging around the outer pearl-ivory stage
 */
function getCodeCharityCrowdPoints(): CodeCharityCrowdPoint[] {
  if (cachedCodeCharityCrowd) return cachedCodeCharityCrowd;

  let seed = 20210212;
  const rand = (): number => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const isInsideBulbPart = (nx: number, ny: number): 'bulb' | 'band1' | 'band2' | 'tip' | null => {
    const ax = Math.abs(nx);
    // 1. Bold Pear Bulb Silhouette (ny in [-0.14, +0.76], exact fullness matching image_3d8c6539.png)
    if (ny >= -0.14 && ny <= 0.76) {
      let halfW = 0;
      if (ny >= 0.2) {
        const dy = ny - 0.32;
        const rMax = 0.44;
        if (Math.abs(dy) <= rMax) {
          halfW = Math.sqrt(Math.max(0, rMax * rMax - dy * dy));
        }
      } else {
        const t = (0.2 - ny) / 0.34;
        const smooth = t * t * (3 - 2 * t);
        halfW = 0.423 * (1 - smooth) + 0.255 * smooth;
      }
      if (ax <= halfW) return 'bulb';
    }
    // 2. First Horizontal Edison Screw Band (clean crisp gap below bulb cutoff)
    if (ny >= -0.305 && ny <= -0.22 && ax <= 0.245) return 'band1';
    // 3. Second Horizontal Edison Screw Band
    if (ny >= -0.43 && ny <= -0.345 && ax <= 0.225) return 'band2';
    // 4. Inverted Triangular Contact Tip
    if (ny >= -0.73 && ny <= -0.49) {
      const t = (-0.49 - ny) / 0.24;
      const halfW = 0.205 * (1 - 0.85 * t);
      if (ax <= halfW) return 'tip';
    }
    return null;
  };

  const pts: CodeCharityCrowdPoint[] = [];
  const step = 0.044;
  for (let gx = -0.46; gx <= 0.46; gx += step) {
    for (let gy = -0.74; gy <= 0.76; gy += step) {
      const nx = gx + (rand() - 0.5) * step * 0.65;
      const ny = gy + (rand() - 0.5) * step * 0.65;
      const zone = isInsideBulbPart(nx, ny);
      if (!zone) continue;
      pts.push({
        nx,
        ny,
        coatHex: CODE_CHARITY_COAT_PALETTE[Math.floor(rand() * CODE_CHARITY_COAT_PALETTE.length)],
        headHex: CODE_CHARITY_HEAD_PALETTE[Math.floor(rand() * CODE_CHARITY_HEAD_PALETTE.length)],
        scale: 0.92 + rand() * 0.28,
      });
    }
  }

  // Scattered walking/converging individuals around the outer pearl-ivory perimeter
  for (let w = 0; w < 42; w++) {
    const ang = (w / 42) * Math.PI * 2 + (rand() - 0.5) * 0.16;
    const rad = 0.68 + rand() * 0.22;
    const nx = Math.cos(ang) * rad * 0.96;
    const ny = Math.sin(ang) * rad * 0.94;
    if (ny > -0.86 && ny < 0.88 && Math.abs(nx) < 0.86 && !isInsideBulbPart(nx, ny)) {
      pts.push({
        nx,
        ny,
        coatHex: CODE_CHARITY_COAT_PALETTE[Math.floor(rand() * CODE_CHARITY_COAT_PALETTE.length)],
        headHex: CODE_CHARITY_HEAD_PALETTE[Math.floor(rand() * CODE_CHARITY_HEAD_PALETTE.length)],
        scale: 0.74 + rand() * 0.22,
      });
    }
  }

  cachedCodeCharityCrowd = pts;
  return pts;
}

/**
 * Renders the Real Code Charity Crowd-Lightbulb Logo (`image_3d8c6539.png`) onto any 2D Canvas,
 * complete with bright pearl-ivory radial backdrop, 10-o'clock directional ground shadows, and crowd figures.
 */
function drawCodeCharityCrowdLogo2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  includePedestalShadows = true,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();

  // Studio luminous pearl-ivory backdrop matching image_3d8c6539.png
  const bg = ctx.createRadialGradient(cx, cy - radius * 0.08, radius * 0.08, cx, cy, radius);
  bg.addColorStop(0, '#ffffff');
  bg.addColorStop(0.68, '#eef2f6');
  bg.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = bg;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

  const pts = getCodeCharityCrowdPoints();
  const unit = radius * 0.96;

  // Pass 1: crisp angled cast shadows streaming toward bottom-right
  if (includePedestalShadows) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const px = cx + p.nx * unit;
      const py = cy - p.ny * unit;
      const figR = Math.max(1.2, unit * 0.015 * p.scale);
      ctx.beginPath();
      ctx.ellipse(px + figR * 1.15, py + figR * 1.35, figR * 1.35, figR * 0.65, 0.72, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Pass 2: colorful jacket torsos + heads
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const px = cx + p.nx * unit;
    const py = cy - p.ny * unit;
    const figR = Math.max(1.3, unit * 0.016 * p.scale);

    ctx.fillStyle = p.coatHex;
    ctx.beginPath();
    ctx.ellipse(px, py + figR * 0.32, figR * 0.92, figR * 1.1, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = p.headHex;
    ctx.beginPath();
    ctx.arc(px, py - figR * 0.48, figR * 0.66, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function getCodeCharityHeroPlaqueMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-codecharity-hero-plaque-v3', () => {
    const [c, ctx] = makeCanvas(1024, 512);
    drawRoundedPanel(ctx, 1024, 512, '#161108', '#090603', '#f59e0b');

    // Left satin ivory medallion badge featuring the real Code Charity Crowd-Lightbulb
    drawCodeCharityCrowdLogo2D(ctx, 154, 214, 102);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(154, 214, 102, 0, Math.PI * 2);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#fbbf24';
    fitCenterText(ctx, 'JOINED ORG · PUBLIC MEMBER · EST. 2021-02-12', 292, 92, 680, 'monospace', 23, 'bold');
    ctx.fillStyle = '#ffffff';
    fitCenterText(ctx, 'Code Charity (`code-charity`)', 292, 174, 680, 'Georgia, serif', 50, 'bold');
    ctx.fillStyle = '#fcd34d';
    fitCenterText(ctx, '1 Merged PR · code-charity/youtube (#4364)', 292, 246, 680, 'monospace', 28, 'bold');
    ctx.fillStyle = '#e2e8f0';
    fitCenterText(ctx, 'Fulfilling Global Wishes for 850,000+ FOSS Users Worldwide', 292, 314, 680, 'sans-serif', 24, 'normal');
    ctx.fillStyle = '#cbd5e1';
    fitCenterText(ctx, 'Blocked OPUS Audio Codec Toggle (#4363) · Top-1 FOSS Extension', 292, 360, 680, 'sans-serif', 22, 'normal');

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fbbf24';
    fitCenterText(ctx, 'CLICK SCULPTURE OR TOUCH FINGERPRINT STONE TO INSPECT MERGED PRs', 512, 452, 920, 'monospace', 20, 'bold');

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.42,
      roughness: 0.3,
      metalness: 0.25,
    });
  });
}

function getCodeCharityWingSpecPlaqueMaterial(
  textures: ProceduralTextureSet,
  side: 'left' | 'right',
): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, `oss-codecharity-spec-${side}-v1`, () => {
    const [c, ctx] = makeCanvas(768, 448);
    drawRoundedPanel(ctx, 768, 448, '#140f08', '#080503', side === 'left' ? '#f59e0b' : '#38bdf8');
    drawCodeCharityCrowdLogo2D(ctx, 96, 98, 46);
    ctx.strokeStyle = side === 'left' ? '#f59e0b' : '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(96, 98, 46, 0, Math.PI * 2);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = side === 'left' ? '#fbbf24' : '#38bdf8';
    fitCenterText(
      ctx,
      side === 'left' ? 'GLOBAL FOSS COMMUNITY' : 'YOUTUBE PLAYER CONTRIBUTION',
      168,
      86,
      550,
      'monospace',
      22,
      'bold',
    );
    ctx.fillStyle = '#ffffff';
    fitCenterText(
      ctx,
      side === 'left' ? '850,000+ Users · Member' : 'PR #4364 · OPUS Codec',
      168,
      142,
      550,
      'Georgia, serif',
      38,
      'bold',
    );

    ctx.textAlign = 'center';
    const lines =
      side === 'left'
        ? [
            '"Thinkers & Friends — Fulfill Global Community Wishes"',
            'Public Organization Member Joined on GitHub (Est. 2021)',
            'Top-1 FOSS Browser Extension · 4,717+ Stars on GitHub',
            'Collaborative Open-Source Accessibility & Choice',
          ]
        : [
            'feat(player): Add Option to Block the OPUS Audio Codec',
            'Merged Upstream into code-charity/youtube (#4364 / #4363)',
            'Pure Client-Side JavaScript Preference & Codec Filtering',
            'Empowering Viewer Audio Format Control Across Streams',
          ];
    lines.forEach((line, idx) => {
      ctx.fillStyle = idx % 2 === 0 ? '#f8fafc' : '#cbd5e1';
      fitCenterText(ctx, line, 384, 226 + idx * 48, 690, 'sans-serif', 22, idx === 0 ? 'bold' : 'normal');
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.38,
      roughness: 0.32,
      metalness: 0.25,
    });
  });
}

/**
 * Sculpted Double-Sided 3D Crowd-of-People Code Charity Lightbulb Medallion (`image_3d8c6539.png`)
 * Features a luminous satin pearl-ivory studio plate with crisp directional shadow canvas,
 * surrounded by a turned obsidian & champagne-brass astrolabe bezel with 24 index lugs,
 * and ~800 instanced 3D miniature multi-colored figures standing out on BOTH front and rear faces
 * in the exact 3-tier lightbulb formation (pear bulb + 2 screw bands + base tip + walkers).
 */
function buildRealCodeCharityLogo3D(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  discR = 1.9,
): { medallion: THREE.Group } {
  const medallion = new THREE.Group();

  const ivoryPlateMat = getCachedMaterial(textures, 'oss-codecharity-ivory-plate-v2', () => {
    const [c, ctx] = makeCanvas(1024, 1024);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, 1024, 1024);

    // Subtle studio pearl-silver gradient so cast shadows & multi-colored 3D figures contrast sharply
    const bg = ctx.createRadialGradient(512, 470, 50, 512, 512, 512);
    bg.addColorStop(0, '#f8fafc');
    bg.addColorStop(0.7, '#e2e8f0');
    bg.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 1024);

    const pts = getCodeCharityCrowdPoints();
    const unit = 472;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const px = 512 + p.nx * unit;
      const py = 512 - p.ny * unit;
      const r = 9.2 * p.scale;
      ctx.beginPath();
      ctx.ellipse(px + r * 1.15, py + r * 1.25, r * 1.38, r * 0.68, 0.72, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color('#f8fafc'),
      emissiveMap: tex,
      emissiveIntensity: 0.14,
      roughness: 0.48,
      metalness: 0.06,
    });
  });

  const amberRimMat = getAccentMat(textures, '#f59e0b', 0.85, 0.22, 0.16);

  // 1. Structural Dark Obsidian Core + Double-Sided Pearl-Ivory Crowd Canvas Faces
  const discCore = new THREE.Mesh(
    new THREE.CylinderGeometry(discR, discR, 0.18, 56),
    mats.obsidianSteelMat,
  );
  discCore.rotation.x = Math.PI / 2;
  discCore.castShadow = true;
  discCore.receiveShadow = true;

  const frontPlate = new THREE.Mesh(new THREE.CircleGeometry(discR - 0.06, 56), ivoryPlateMat);
  frontPlate.position.z = 0.094;
  const backPlate = new THREE.Mesh(new THREE.CircleGeometry(discR - 0.06, 56), ivoryPlateMat);
  backPlate.rotation.y = Math.PI;
  backPlate.position.z = -0.094;

  // Machined Champagne-Brass, Obsidian & Amber Astrolabe Bezel + 24 Radial Index Lugs
  const outerObsidianBezel = new THREE.Mesh(
    new THREE.TorusGeometry(discR + 0.05, 0.105, 14, 56),
    mats.obsidianSteelMat,
  );
  outerObsidianBezel.castShadow = true;

  const midBrassBezel = new THREE.Mesh(
    new THREE.TorusGeometry(discR - 0.055, 0.048, 12, 56),
    mats.brassMat,
  );

  const innerAmberHalo = new THREE.Mesh(
    new THREE.TorusGeometry(discR - 0.12, 0.02, 8, 56),
    amberRimMat,
  );

  medallion.add(discCore, frontPlate, backPlate, outerObsidianBezel, midBrassBezel, innerAmberHalo);

  const lugGeo = new THREE.BoxGeometry(0.055, 0.16, 0.25);
  for (let i = 0; i < 24; i++) {
    const ang = (i / 24) * Math.PI * 2;
    const lug = new THREE.Mesh(lugGeo, i % 3 === 0 ? mats.brassMat : mats.brushedAluminumMat);
    const rLug = discR + 0.06;
    lug.position.set(Math.cos(ang) * rLug, Math.sin(ang) * rLug, 0);
    lug.rotation.z = ang - Math.PI / 2;
    if (i % 3 === 0) lug.scale.set(1.25, 1.35, 1.08);
    medallion.add(lug);
  }

  // 2. Sculpted 3-Part Articulated 3D Relief Crowd (trousers + colored coat torso + head sphere) on BOTH faces
  const crowdPts = getCodeCharityCrowdPoints();
  const totalInstances = crowdPts.length * 2;
  const unitR = discR * 0.915;

  const legsGeo = new THREE.CylinderGeometry(0.02, 0.023, 0.04, 8);
  const bodyGeo = new THREE.CylinderGeometry(0.022, 0.03, 0.066, 8);
  const headGeo = new THREE.SphereGeometry(0.021, 8, 8);
  const crowdLegsMat = getCachedMaterial(textures, 'oss-codecharity-crowd-legs-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.55,
      metalness: 0.08,
    }),
  );
  const crowdBodyMat = getCachedMaterial(textures, 'oss-codecharity-crowd-body-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.45,
      metalness: 0.1,
    }),
  );
  const crowdHeadMat = getCachedMaterial(textures, 'oss-codecharity-crowd-head-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.4,
      metalness: 0.05,
    }),
  );

  const legsInst = new THREE.InstancedMesh(legsGeo, crowdLegsMat, totalInstances);
  const bodyInst = new THREE.InstancedMesh(bodyGeo, crowdBodyMat, totalInstances);
  const headInst = new THREE.InstancedMesh(headGeo, crowdHeadMat, totalInstances);
  legsInst.userData.noMerge = true;
  bodyInst.userData.noMerge = true;
  headInst.userData.noMerge = true;

  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  let idx = 0;

  for (const sideSign of [1, -1] as const) {
    for (let i = 0; i < crowdPts.length; i++) {
      const p = crowdPts[i];
      const px = sideSign * p.nx * unitR;
      const py = p.ny * unitR;
      const s = p.scale;

      // Dark trousers/base anchored cleanly onto the ivory plate
      dummy.position.set(px, py - 0.022 * s, sideSign * (0.094 + 0.018 * s));
      dummy.rotation.set(sideSign * 1.18, 0, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      legsInst.setMatrixAt(idx, dummy.matrix);

      // Colored jacket/shirt torso emerging cleanly outward in 3D relief
      dummy.position.set(px, py - 0.004 * s, sideSign * (0.094 + 0.044 * s));
      dummy.rotation.set(sideSign * 1.18, 0, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      bodyInst.setMatrixAt(idx, dummy.matrix);
      tmpColor.set(p.coatHex);
      bodyInst.setColorAt(idx, tmpColor);

      // Sculpted head sphere in natural hair/skin tones
      dummy.position.set(px, py + 0.018 * s, sideSign * (0.094 + 0.076 * s));
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      headInst.setMatrixAt(idx, dummy.matrix);
      tmpColor.set(p.headHex);
      headInst.setColorAt(idx, tmpColor);

      idx++;
    }
  }
  legsInst.instanceMatrix.needsUpdate = true;
  bodyInst.instanceMatrix.needsUpdate = true;
  headInst.instanceMatrix.needsUpdate = true;
  if (bodyInst.instanceColor) bodyInst.instanceColor.needsUpdate = true;
  if (headInst.instanceColor) headInst.instanceColor.needsUpdate = true;
  legsInst.computeBoundingSphere();
  bodyInst.computeBoundingSphere();
  headInst.computeBoundingSphere();
  medallion.add(legsInst, bodyInst, headInst);

  return { medallion };
}

/**
 * NW HERO (-74.5, -64.5): `code-charity` Crowd-Lightbulb Sanctuary & Crystal Edison Citadel (1 Merged PR · 850k+ Users)
 */
function buildCodeCharityMonument(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { group: THREE.Group; animatedNodes: THREE.Object3D[]; hitTargets: THREE.Mesh[] } {
  const root = new THREE.Group();
  const group = new THREE.Group();
  group.position.set(entry.lx, 0.1, entry.lz);
  group.rotation.y = entry.lz < 0 ? 0 : Math.PI;

  const animatedNodes: THREE.Object3D[] = [];
  const hitTargets: THREE.Mesh[] = [];
  const amberMat = getAccentMat(textures, '#f59e0b', 0.9, 0.22, 0.16);
  const goldMat = getAccentMat(textures, '#fde047', 0.88, 0.25, 0.15);
  const skyMat = getAccentMat(textures, '#38bdf8', 0.85, 0.22, 0.18);
  const deg = Math.PI / 180;
  const UP = new THREE.Vector3(0, 1, 0);

  // 1. Stepped Dodecagonal Obsidian, Champagne-Brass & Warm-Amber Sanctuary Terrace (r <= 4.35m)
  const lowerPlinth = new THREE.Mesh(
    new THREE.CylinderGeometry(4.14, 4.35, 0.28, 12),
    mats.obsidianSteelMat,
  );
  lowerPlinth.position.y = 0.14;
  lowerPlinth.castShadow = true;
  lowerPlinth.receiveShadow = true;

  const brassStepTrim = new THREE.Mesh(
    new THREE.CylinderGeometry(3.68, 3.78, 0.08, 12),
    mats.brassMat,
  );
  brassStepTrim.position.y = 0.32;

  const upperDais = new THREE.Mesh(
    new THREE.CylinderGeometry(3.44, 3.64, 0.28, 12),
    mats.obsidianSteelMat,
  );
  upperDais.position.y = 0.5;
  upperDais.castShadow = true;
  upperDais.receiveShadow = true;

  const amberStepStrip = new THREE.Mesh(
    new THREE.TorusGeometry(3.46, 0.036, 8, 48),
    amberMat,
  );
  amberStepStrip.rotation.x = Math.PI / 2;
  amberStepStrip.position.y = 0.65;

  group.add(lowerPlinth, brassStepTrim, upperDais, amberStepStrip);

  // Flush Brass Compass Floor Inlay around Upper Dais Deck (y = 0.646m)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.86), mats.brassMat);
    spoke.position.set(Math.cos(a) * 2.9, 0.646, Math.sin(a) * 2.9);
    spoke.rotation.y = -a + Math.PI / 2;
    group.add(spoke);
  }
  const floorInlayRing = new THREE.Mesh(new THREE.TorusGeometry(2.66, 0.03, 8, 48), mats.brassMat);
  floorInlayRing.rotation.x = Math.PI / 2;
  floorInlayRing.position.y = 0.65;
  group.add(floorInlayRing);

  // 10 Sculpted Perimeter Stanchion Bollards + Brass Guard Chains seated squarely on lowerPlinth rim (r = 3.96m)
  const bollardCoords: THREE.Vector3[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (132 + (i / 9) * 276) * deg;
    const bx = Math.cos(a) * 3.96;
    const bz = Math.sin(a) * 3.96;

    const footPad = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.15, 0.06, 8), mats.brassMat);
    footPad.position.set(bx, 0.31, bz);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.1, 0.68, 10), mats.obsidianSteelMat);
    post.position.set(bx, 0.68, bz);
    post.castShadow = true;

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 10), mats.brassMat);
    collar.position.set(bx, 1.055, bz);

    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), i % 2 === 0 ? amberMat : skyMat);
    orb.position.set(bx, 1.2, bz);

    group.add(footPad, post, collar, orb);
    bollardCoords.push(new THREE.Vector3(bx, 0.99, bz));
  }
  for (let i = 0; i < bollardCoords.length - 1; i++) {
    const a = bollardCoords[i];
    const b = bollardCoords[i + 1];
    const mid = a.clone().lerp(b, 0.5);
    mid.y -= 0.14;
    const chain = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, mid, b]), 10, 0.02, 6, false),
      mats.brassMat,
    );
    group.add(chain);
  }

  // 14 Sculpted 3-Part Miniature 3D Community Walkers gathering around the open East/North/West Terrace Rim (zero plaque obstruction!)
  const walkerAnglesDeg = [184, 197, 210, 224, 238, 252, 265, 278, 292, 306, 320, 334, 346, 357];
  for (let w = 0; w < walkerAnglesDeg.length; w++) {
    const wa = walkerAnglesDeg[w] * deg;
    const wr = 2.94 + (w % 3) * 0.14;
    const wx = Math.cos(wa) * wr;
    const wz = Math.sin(wa) * wr;
    const coatColor = CODE_CHARITY_COAT_PALETTE[w % CODE_CHARITY_COAT_PALETTE.length];
    const headColor = CODE_CHARITY_HEAD_PALETTE[w % CODE_CHARITY_HEAD_PALETTE.length];
    const coatMat = getAccentMat(textures, coatColor, 0.18, 0.12, 0.45);
    const headMat = getAccentMat(textures, headColor, 0.08, 0.08, 0.5);

    const wPlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.04, 10), mats.brassMat);
    wPlinth.position.set(wx, 0.66, wz);

    const wLegs = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.12, 8), mats.obsidianSteelMat);
    wLegs.position.set(wx, 0.74, wz);

    const wTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.06, 0.16, 10), coatMat);
    wTorso.position.set(wx, 0.87, wz);
    wTorso.castShadow = true;

    const wHead = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 10), headMat);
    wHead.position.set(wx, 0.99, wz);

    group.add(wPlinth, wLegs, wTorso, wHead);
  }

  // 2. Machined Fluted Titanium, Obsidian & Warm-Amber Pedestal Drum (y = 0.64 .. 2.78m)
  const drumLowerBrass = new THREE.Mesh(new THREE.CylinderGeometry(2.36, 2.42, 0.14, 24), mats.brassMat);
  drumLowerBrass.position.y = 0.71;

  const drumCore = new THREE.Mesh(new THREE.CylinderGeometry(2.16, 2.28, 1.64, 24), mats.obsidianSteelMat);
  drumCore.position.y = 1.6;
  drumCore.castShadow = true;
  drumCore.receiveShadow = true;

  const drumUpperBrass = new THREE.Mesh(new THREE.CylinderGeometry(2.34, 2.22, 0.14, 24), mats.brassMat);
  drumUpperBrass.position.y = 2.49;

  const drumCrownDeck = new THREE.Mesh(new THREE.CylinderGeometry(2.38, 2.44, 0.22, 24), mats.obsidianSteelMat);
  drumCrownDeck.position.y = 2.67;
  group.add(drumLowerBrass, drumCore, drumUpperBrass, drumCrownDeck);

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const rx = Math.cos(a) * 2.24;
    const rz = Math.sin(a) * 2.24;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.54, 0.15), mats.brushedAluminumMat);
    rib.position.set(rx, 1.6, rz);
    rib.rotation.y = -a + Math.PI / 2;
    group.add(rib);

    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.055, 8), mats.brushedAluminumMat);
    bolt.position.set(Math.cos(a) * 2.31, 2.58, Math.sin(a) * 2.31);
    group.add(bolt);

    if (i % 2 === 0) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.036, 1.38, 0.085), amberMat);
      fin.position.set(Math.cos(a + 0.13) * 2.22, 1.6, Math.sin(a + 0.13) * 2.22);
      fin.rotation.y = -(a + 0.13) + Math.PI / 2;
      group.add(fin);
    }
  }

  // 3. Three Museum Exhibition Plaques with Rear Struts & Warm Brass Gooseneck Gallery Lamps
  const mainPlaqueMat = getCodeCharityHeroPlaqueMaterial(textures);
  const frontPlaque = addFramedBoardToGroup(
    group,
    3.04,
    1.46,
    mainPlaqueMat,
    mats.brassMat,
    0,
    1.56,
    2.58,
    0,
    false,
  );
  for (const sx of [-0.92, 0.92] as const) {
    for (const sy of [-0.34, 0.34] as const) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.42), mats.brushedAluminumMat);
      strut.position.set(sx, sy, -0.24);
      frontPlaque.add(strut);
    }
  }
  for (const lx of [-0.72, 0.72] as const) {
    const lampCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 2.68, 2.32),
      new THREE.Vector3(lx, 2.7, 2.58),
      new THREE.Vector3(lx, 2.54, 2.78),
    ]);
    const armMesh = new THREE.Mesh(new THREE.TubeGeometry(lampCurve, 10, 0.026, 8, false), mats.brassMat);
    group.add(armMesh);
  }
  const lampHood = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.06, 0.14), mats.brassMat);
  lampHood.position.set(0, 2.55, 2.78);
  const lampTube = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.72, 8), mats.warmLampMat);
  lampTube.rotation.z = Math.PI / 2;
  lampTube.position.set(0, 2.51, 2.78);
  group.add(lampHood, lampTube);

  const leftSpecMat = getCodeCharityWingSpecPlaqueMaterial(textures, 'left');
  const rightSpecMat = getCodeCharityWingSpecPlaqueMaterial(textures, 'right');
  const wingSpecs: Array<{ sign: -1 | 1; mat: THREE.Material }> = [
    { sign: -1, mat: leftSpecMat },
    { sign: 1, mat: rightSpecMat },
  ];
  for (const { sign, mat } of wingSpecs) {
    const az = 65 * deg;
    const wx = sign * Math.sin(az) * 2.62;
    const wz = Math.cos(az) * 2.62;
    const wingBoard = addFramedBoardToGroup(
      group,
      1.9,
      1.16,
      mat,
      mats.brushedAluminumMat,
      wx,
      1.56,
      wz,
      sign * az,
      false,
    );
    for (const sx of [-0.56, 0.56] as const) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.42), mats.obsidianSteelMat);
      strut.position.set(sx, 0, -0.24);
      wingBoard.add(strut);
    }
    const wingLampArm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.04, 0.2), mats.brassMat);
    wingLampArm.position.set(0, 0.72, 0.12);
    const wingLampGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.96, 8), mats.warmLampMat);
    wingLampGlow.rotation.z = Math.PI / 2;
    wingLampGlow.position.set(0, 0.69, 0.19);
    wingBoard.add(wingLampArm, wingLampGlow);
  }

  // 4. Three Exterior Cathedral-Truss Buttress Pylons (-90° Rear, -6° Right, 186° Left)
  const centerY = 6.28;
  const pylonAnglesDeg = [-90, -6, 186];
  const projectorNodes: THREE.Group[] = [];

  for (let p = 0; p < pylonAnglesDeg.length; p++) {
    const ang = pylonAnglesDeg[p] * deg;
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.68), mats.obsidianSteelMat);
    shoe.position.set(cosA * 1.98, 3.0, sinA * 1.98);
    shoe.rotation.y = -ang;
    shoe.castShadow = true;
    const shoeCap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.1, 0.76), mats.brassMat);
    shoeCap.position.set(cosA * 1.98, 3.25, sinA * 1.98);
    shoeCap.rotation.y = -ang;
    group.add(shoe, shoeCap);

    const innerRadii: Array<[number, number]> = [
      [1.84, 2.86],
      [3.32, 4.65],
      [3.68, centerY],
      [3.24, 8.05],
      [1.98, 9.48],
      [0.62, 10.02],
    ];
    const outerRadii: Array<[number, number]> = [
      [2.2, 2.86],
      [3.8, 4.65],
      [4.16, centerY],
      [3.72, 8.05],
      [2.4, 9.52],
      [0.78, 10.06],
    ];

    const innerPts = innerRadii.map(([r, y]) => new THREE.Vector3(cosA * r, y, sinA * r));
    const outerPts = outerRadii.map(([r, y]) => new THREE.Vector3(cosA * r, y, sinA * r));
    const spinePts = outerRadii.map(([r, y]) => new THREE.Vector3(cosA * (r + 0.13), y, sinA * (r + 0.13)));
    const midPts = innerPts.map((pt, idx) => pt.clone().lerp(outerPts[idx], 0.5));

    const innerCurve = new THREE.CatmullRomCurve3(innerPts);
    const outerCurve = new THREE.CatmullRomCurve3(outerPts);
    const midCurve = new THREE.CatmullRomCurve3(midPts);
    const spineCurve = new THREE.CatmullRomCurve3(spinePts);

    const outerChord = new THREE.Mesh(new THREE.TubeGeometry(outerCurve, 36, 0.125, 10, false), mats.obsidianSteelMat);
    outerChord.castShadow = true;
    const innerChord = new THREE.Mesh(new THREE.TubeGeometry(innerCurve, 36, 0.088, 10, false), mats.brushedAluminumMat);
    innerChord.castShadow = true;
    const conduit = new THREE.Mesh(
      new THREE.TubeGeometry(midCurve, 32, 0.036, 8, false),
      p === 0 ? skyMat : amberMat,
    );
    const brassSpine = new THREE.Mesh(new THREE.TubeGeometry(spineCurve, 36, 0.036, 8, false), mats.brassMat);
    group.add(outerChord, innerChord, conduit, brassSpine);

    for (let b = 1; b <= 7; b++) {
      const t = b / 8;
      const pOut = outerCurve.getPoint(t);
      const pIn = innerCurve.getPoint(t);
      const dir = pOut.clone().sub(pIn);
      const len = dir.length();
      const quat = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());

      const brace = new THREE.Mesh(
        new THREE.CylinderGeometry(0.044, 0.044, len, 8),
        b % 2 === 0 ? mats.brassMat : mats.brushedAluminumMat,
      );
      brace.position.copy(pIn).lerp(pOut, 0.5);
      brace.quaternion.copy(quat);
      group.add(brace);

      const collarIn = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.1, 10), mats.brassMat);
      collarIn.position.copy(pIn);
      collarIn.quaternion.setFromUnitVectors(UP, innerCurve.getTangent(t).normalize());

      const collarOut = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.148, 0.12, 10), mats.brassMat);
      collarOut.position.copy(pOut);
      collarOut.quaternion.setFromUnitVectors(UP, outerCurve.getTangent(t).normalize());
      group.add(collarIn, collarOut);
    }

    const tieStart = new THREE.Vector3(cosA * 2.98, centerY, sinA * 2.98);
    const tieEnd = new THREE.Vector3(cosA * 3.68, centerY, sinA * 3.68);
    const tieDir = tieEnd.clone().sub(tieStart);
    const tieStrut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.068, tieDir.length(), 10),
      mats.brassMat,
    );
    tieStrut.position.copy(tieStart).lerp(tieEnd, 0.5);
    tieStrut.quaternion.setFromUnitVectors(UP, tieDir.clone().normalize());
    group.add(tieStrut);

    for (const endPt of [tieStart, tieEnd]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.11, 10), mats.obsidianSteelMat);
      cap.position.copy(endPt);
      cap.quaternion.setFromUnitVectors(UP, tieDir.clone().normalize());
      group.add(cap);
    }

    if (p > 0) {
      const tProj = 0.36;
      const mountPt = outerCurve.getPoint(tProj);
      const outPos = new THREE.Vector3(mountPt.x + cosA * 0.56, mountPt.y + 0.06, mountPt.z + sinA * 0.56);
      const armVec = outPos.clone().sub(mountPt);
      const armBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.058, 0.072, armVec.length(), 10),
        mats.brassMat,
      );
      armBeam.position.copy(mountPt).lerp(outPos, 0.5);
      armBeam.quaternion.setFromUnitVectors(UP, armVec.clone().normalize());
      group.add(armBeam);

      const podGrp = new THREE.Group();
      podGrp.position.copy(outPos);
      podGrp.lookAt(0, centerY, 0);

      const podBody = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.23, 0.52, 16), mats.brushedAluminumMat);
      podBody.rotation.x = Math.PI / 2;
      podBody.castShadow = true;

      const podCollarF = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.032, 10, 24), mats.brassMat);
      podCollarF.position.z = 0.22;
      const podCollarB = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 10, 24), mats.obsidianSteelMat);
      podCollarB.position.z = -0.22;

      const lensDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.145, 16, 12),
        p === 1 ? amberMat : goldMat,
      );
      lensDome.position.z = 0.25;
      lensDome.scale.set(1, 1, 0.55);

      const rotorRing = new THREE.Group();
      rotorRing.userData.noMerge = true;
      rotorRing.userData.noSpin = true;
      const rotorTorus = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.022, 8, 24), mats.brassMat);
      rotorRing.add(rotorTorus);
      for (let rn = 0; rn < 3; rn++) {
        const ra = (rn / 3) * Math.PI * 2;
        const rFin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.08), amberMat);
        rFin.position.set(Math.cos(ra) * 0.32, Math.sin(ra) * 0.32, 0);
        rotorRing.add(rFin);
      }
      podGrp.add(podBody, podCollarF, podCollarB, lensDome, rotorRing);
      group.add(podGrp);
      projectorNodes.push(rotorRing);
    }
  }

  // 5. Outer Stationary Astrolabe Meridian Ring (R = 2.92m around y = 6.28m) + Vertical Stems & Rear Spider Yoke
  const outerFrameRing = new THREE.Mesh(new THREE.TorusGeometry(2.92, 0.095, 14, 64), mats.obsidianSteelMat);
  outerFrameRing.position.set(0, centerY, 0);
  outerFrameRing.castShadow = true;

  const outerFrameBrass = new THREE.Mesh(new THREE.TorusGeometry(2.79, 0.036, 10, 64), mats.brassMat);
  outerFrameBrass.position.set(0, centerY, 0);
  group.add(outerFrameRing, outerFrameBrass);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.22), mats.brassMat);
    clamp.position.set(Math.cos(a) * 2.86, centerY + Math.sin(a) * 2.86, 0);
    clamp.rotation.z = a - Math.PI / 2;
    group.add(clamp);
  }

  const lowerStem = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 0.56, 12), mats.obsidianSteelMat);
  lowerStem.position.set(0, 3.04, 0);
  const lowerBaseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.1, 12), mats.brassMat);
  lowerBaseCollar.position.set(0, 2.82, 0);
  const lowerSaddle = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.12, 12), mats.brassMat);
  lowerSaddle.position.set(0, 3.3, 0);

  const upperStem = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.74, 12), mats.obsidianSteelMat);
  upperStem.position.set(0, 9.6, 0);
  const upperSaddle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.12, 12), mats.brassMat);
  upperSaddle.position.set(0, 9.26, 0);
  group.add(lowerStem, lowerBaseCollar, lowerSaddle, upperStem, upperSaddle);

  const rearBearing = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.36, 16), mats.brassMat);
  rearBearing.rotation.x = Math.PI / 2;
  rearBearing.position.set(0, centerY, -0.28);
  group.add(rearBearing);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const spiderCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.34, centerY + sa * 0.34, -0.42),
      new THREE.Vector3(ca * 1.65, centerY + sa * 1.65, -0.44),
      new THREE.Vector3(ca * 2.86, centerY + sa * 2.86, -0.34),
      new THREE.Vector3(ca * 2.92, centerY + sa * 2.92, 0),
    ]);
    const spiderArm = new THREE.Mesh(new THREE.TubeGeometry(spiderCurve, 18, 0.055, 8, false), mats.brassMat);
    group.add(spiderArm);
  }

  // 6. CENTERPIECE: Sculpted 3D Real Crowd-of-People Lightbulb Medallion (`image_3d8c6539.png`)
  const { medallion } = buildRealCodeCharityLogo3D(textures, mats, 1.9);
  medallion.position.set(0, centerY, 0);
  group.add(medallion);

  // 7. Dual Counter-Rotating Warm-Amber & Sky Wish-Constellation Gimbal Rings (R=2.34 & R=2.58)
  const gimbalAnchor = new THREE.Group();
  gimbalAnchor.position.set(0, centerY, 0);
  gimbalAnchor.userData.noMerge = true;
  gimbalAnchor.userData.noSpin = true;

  const gimbalRingA = new THREE.Group();
  gimbalRingA.position.z = 0.18;
  gimbalRingA.userData.noMerge = true;
  const torusA = new THREE.Mesh(new THREE.TorusGeometry(2.34, 0.032, 10, 56), amberMat);
  gimbalRingA.add(torusA);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.088, 0), mats.brassMat);
    node.position.set(Math.cos(a) * 2.34, Math.sin(a) * 2.34, 0);
    gimbalRingA.add(node);
  }

  const gimbalRingB = new THREE.Group();
  gimbalRingB.position.z = -0.18;
  gimbalRingB.userData.noMerge = true;
  const torusB = new THREE.Mesh(new THREE.TorusGeometry(2.58, 0.032, 10, 60), skyMat);
  gimbalRingB.add(torusB);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.088, 0), i % 2 === 0 ? goldMat : skyMat);
    node.position.set(Math.cos(a) * 2.58, Math.sin(a) * 2.58, 0);
    gimbalRingB.add(node);
  }
  gimbalAnchor.add(gimbalRingA, gimbalRingB);
  group.add(gimbalAnchor);

  // 8. Crowning High-Resolution Smooth Crystal Edison Bulb & Double-Helix Filament Finial (y = 9.96 .. 12.15m)
  const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 1.0, 0.34, 16), mats.obsidianSteelMat);
  crownBase.position.y = 10.12;
  group.add(crownBase);

  // Turned 48-segment ribbed Brass Edison Screw Socket
  const screwPts: THREE.Vector2[] = [new THREE.Vector2(0.001, 0)];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const y = t * 0.56;
    const wave = Math.sin(t * Math.PI * 7) * 0.032;
    screwPts.push(new THREE.Vector2(0.46 + wave, y));
  }
  screwPts.push(new THREE.Vector2(0.5, 0.58), new THREE.Vector2(0.001, 0.58));
  const crownEdison = new THREE.Mesh(new THREE.LatheGeometry(screwPts, 48), mats.brassMat);
  crownEdison.position.y = 10.28;
  crownEdison.castShadow = true;
  group.add(crownEdison);

  // Smooth 64-radial x 22-vertical Crystal Glass Lightbulb Crown (zero facets!)
  const crownBulbPts: THREE.Vector2[] = [];
  for (let i = 0; i <= 22; i++) {
    const t = i / 22;
    const y = t * 1.48;
    let r = 0.48;
    if (t < 0.25) {
      const k = t / 0.25;
      r = 0.46 + 0.14 * (k * k);
    } else if (t < 0.65) {
      const k = (t - 0.25) / 0.4;
      r = 0.6 + 0.24 * Math.sin(k * Math.PI * 0.55);
    } else {
      const k = (t - 0.65) / 0.35;
      r = Math.max(0.001, 0.84 * Math.cos(k * Math.PI * 0.5));
    }
    crownBulbPts.push(new THREE.Vector2(r, y));
  }
  const crownGlassMat = getCachedMaterial(textures, 'oss-codecharity-bulb-glass-smooth-v2', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0.26,
      roughness: 0.06,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const crownBulb = new THREE.Mesh(new THREE.LatheGeometry(crownBulbPts, 64), crownGlassMat);
  crownBulb.position.y = 10.82;
  crownBulb.userData.noMerge = true;
  group.add(crownBulb);

  // Internal glass stem pinch mount, molybdenum lead posts & double-helix tungsten filament inside Crown Bulb
  const glassStem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.085, 0.42, 12), mats.brushedAluminumMat);
  glassStem.position.y = 11.02;
  const stemBead = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.055, 12), mats.brassMat);
  stemBead.position.y = 11.22;
  group.add(glassStem, stemBead);

  for (const sx of [-1, 1] as const) {
    const leadCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.04, 11.23, 0),
      new THREE.Vector3(sx * 0.16, 11.34, 0),
      new THREE.Vector3(sx * 0.26, 11.02, 0),
    ]);
    const leadWire = new THREE.Mesh(new THREE.TubeGeometry(leadCurve, 12, 0.014, 6, false), mats.brushedAluminumMat);
    group.add(leadWire);
  }

  const coreGlowOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.22, depthWrite: false }),
  );
  coreGlowOrb.position.y = 11.62;
  group.add(coreGlowOrb);

  const filPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 28; i++) {
    const t = i / 28;
    const a = t * Math.PI * 5;
    const archY = 11.02 + Math.sin(t * Math.PI) * 0.86;
    const spanX = -0.26 + t * 0.52;
    filPts.push(new THREE.Vector3(spanX + Math.cos(a) * 0.045, archY, Math.sin(a) * 0.055));
  }
  const filament = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(filPts), 64, 0.022, 8, false),
    goldMat,
  );
  group.add(filament);

  const crownHalo = new THREE.Group();
  crownHalo.position.y = 11.68;
  crownHalo.userData.noMerge = true;
  crownHalo.userData.noSpin = true;
  const crownHaloRing = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.024, 10, 48), mats.brassMat);
  crownHaloRing.rotation.x = 0.62;
  crownHalo.add(crownHaloRing);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const spark = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.065, 0),
      k % 2 === 0 ? amberMat : skyMat,
    );
    spark.position.set(Math.cos(a) * 1.18, Math.sin(a) * 1.18 * Math.sin(0.62), Math.sin(a) * 1.18 * Math.cos(0.62));
    crownHalo.add(spark);
  }
  group.add(crownHalo);

  gimbalAnchor.userData.onEnvironmentUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed || 0;
    gimbalRingA.rotation.z = t * 0.4;
    gimbalRingB.rotation.z = -t * 0.28;
    crownHalo.rotation.y = t * 0.72;
    for (let s = 0; s < projectorNodes.length; s++) {
      projectorNodes[s].rotation.z = t * (s === 0 ? 0.95 : -0.95);
    }
  };
  animatedNodes.push(gimbalAnchor, crownHalo, ...projectorNodes);

  hitTargets.push(attachMonumentHitVolume(group, entry.id, 7.2, 12.2, 7.2, 6.1));
  root.add(group);

  const pillar = buildFingerprintVerificationPillar(
    textures,
    mats,
    entry,
    entry.pillarLx,
    entry.pillarLz,
    entry.lx,
    entry.lz,
    1.1,
  );
  root.add(pillar.group);
  animatedNodes.push(...pillar.animatedNodes);
  hitTargets.push(pillar.hitTarget);

  return { group: root, animatedNodes, hitTargets };
}

/**
 * SW GUARDIAN (-18.5, 17.0): `locvel` Sovereign Shield & Cyan Veil Statue
 */
function buildLocvelMonument(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { group: THREE.Group; animatedNodes: THREE.Object3D[]; hitTargets: THREE.Mesh[] } {
  const root = new THREE.Group();
  const group = new THREE.Group();
  group.position.set(entry.lx, 0.1, entry.lz);
  group.rotation.y = entry.lz < 0 ? 0 : Math.PI;

  const animatedNodes: THREE.Object3D[] = [];
  const hitTargets: THREE.Mesh[] = [];
  const cyanMat = getAccentMat(textures, '#22d3ee', 0.85, 0.25, 0.18);
  const tealMat = getAccentMat(textures, '#06b6d4', 0.6, 0.35, 0.22);

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.85, 0.42, 8), mats.obsidianSteelMat);
  pedestal.position.y = 0.21;
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;

  const cyanStep = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 3.1, 0.28, 8), mats.brushedAluminumMat);
  cyanStep.position.y = 0.56;

  const plinthDrum = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.32, 2.2), mats.obsidianSteelMat);
  plinthDrum.position.y = 1.36;
  plinthDrum.castShadow = true;

  // Sculpted Heraldic Knight Shield Silhouette (matching image_23a00898.png!)
  const shieldShape = new THREE.Shape();
  shieldShape.moveTo(0, 1.95);
  shieldShape.lineTo(1.52, 1.68);
  shieldShape.quadraticCurveTo(1.54, -0.35, 0, -1.78);
  shieldShape.quadraticCurveTo(-1.54, -0.35, -1.52, 1.68);
  shieldShape.closePath();

  const innerShield = new THREE.Shape();
  innerShield.moveTo(0, 1.66);
  innerShield.lineTo(1.24, 1.44);
  innerShield.quadraticCurveTo(1.26, -0.25, 0, -1.48);
  innerShield.quadraticCurveTo(-1.26, -0.25, -1.24, 1.44);
  innerShield.closePath();

  const shieldGroup = new THREE.Group();
  shieldGroup.position.set(0, 4.18, 0);

  const outerShieldMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shieldShape, {
      depth: 0.36,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 2,
    }),
    mats.brushedAluminumMat,
  );
  outerShieldMesh.position.z = -0.18;
  outerShieldMesh.castShadow = true;

  const coreShieldMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(innerShield, {
      depth: 0.44,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.03,
      bevelSegments: 2,
    }),
    mats.obsidianSteelMat,
  );
  coreShieldMesh.position.z = -0.22;

  // Stylized Silver-Cyan 'L' Monolith inside Shield
  const lShape = new THREE.Shape();
  lShape.moveTo(-0.72, 1.05);
  lShape.lineTo(-0.34, 1.05);
  lShape.lineTo(-0.34, -0.62);
  lShape.lineTo(0.68, -0.62);
  lShape.lineTo(0.68, -0.98);
  lShape.lineTo(-0.72, -0.98);
  lShape.closePath();
  const lGeo = new THREE.ExtrudeGeometry(lShape, {
    depth: 0.54,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  const lMesh = new THREE.Mesh(lGeo, mats.brushedAluminumMat);
  lMesh.position.z = -0.27;

  // Flowing Cyan-Teal 'Vel' Veil Cloak sweeping across the shield (visible on both faces)
  const veilShape = new THREE.Shape();
  veilShape.moveTo(-0.32, 0.92);
  veilShape.quadraticCurveTo(0.45, 0.85, 0.95, 0.12);
  veilShape.quadraticCurveTo(0.45, -0.32, 0.82, -0.82);
  veilShape.quadraticCurveTo(0.15, -0.58, -0.28, -0.54);
  veilShape.quadraticCurveTo(-0.18, 0.25, -0.32, 0.92);
  veilShape.closePath();
  const veilMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(veilShape, {
      depth: 0.58,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.025,
      bevelSegments: 2,
    }),
    tealMat,
  );
  veilMesh.position.z = -0.29;

  // Orbiting Acoustic Voice-Wave Ring (representing Voite local-first voice diary)
  const waveRing = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.055, 10, 40), cyanMat);
  waveRing.rotation.x = 0.68;
  waveRing.userData.noMerge = true;
  animatedNodes.push(waveRing);

  shieldGroup.add(outerShieldMesh, coreShieldMesh, lMesh, veilMesh, waveRing);

  const plaqueMat = getHeroPlaqueMaterial(
    textures,
    'locvel-hero',
    'JOINED ORGANIZATION · ADMIN · EST. 2026-11-15',
    'Locvel (`locvel`)',
    '7 Merged PRs · locvel/voite (4) · locvel/.github (3)',
    'Privacy-first, local-first software · 34 Commits · Governance & Role Ladder',
    '#22d3ee',
  );
  addFramedBoardToGroup(group, 3.0, 1.5, plaqueMat, mats.brushedAluminumMat, 0, 1.38, 1.18, 0, false);

  group.add(pedestal, cyanStep, plinthDrum, shieldGroup);
  hitTargets.push(attachMonumentHitVolume(group, entry.id, 4.4, 7.2, 4.4, 3.6));
  root.add(group);

  const pillar = buildFingerprintVerificationPillar(
    textures,
    mats,
    entry,
    entry.pillarLx,
    entry.pillarLz,
    entry.lx,
    entry.lz,
    1.1,
  );
  root.add(pillar.group);
  animatedNodes.push(...pillar.animatedNodes);
  hitTargets.push(pillar.hitTarget);

  return { group: root, animatedNodes, hitTargets };
}

const LAYA_BEAD_SPECS: ReadonlyArray<{
  angDeg: number;
  orbitFrac: number;
  radFrac: number;
  colorHex: number;
  emissiveHex: number;
  emissiveIntensity: number;
  alpha2d: number;
}> = [
  { angDeg: -29.5, orbitFrac: 0.988, radFrac: 0.147, colorHex: 0x3b76d4, emissiveHex: 0x1d4ea3, emissiveIntensity: 0.72, alpha2d: 1.0 },
  { angDeg: -3.2,  orbitFrac: 0.928, radFrac: 0.136, colorHex: 0x3870cb, emissiveHex: 0x1b499c, emissiveIntensity: 0.65, alpha2d: 0.95 },
  { angDeg: 22.2,  orbitFrac: 0.848, radFrac: 0.123, colorHex: 0x3569be, emissiveHex: 0x184390, emissiveIntensity: 0.58, alpha2d: 0.90 },
  { angDeg: 46.9,  orbitFrac: 0.758, radFrac: 0.109, colorHex: 0x3262b0, emissiveHex: 0x163d82, emissiveIntensity: 0.52, alpha2d: 0.85 },
  { angDeg: 71.0,  orbitFrac: 0.650, radFrac: 0.101, colorHex: 0x2f59a0, emissiveHex: 0x143572, emissiveIntensity: 0.45, alpha2d: 0.78 },
  { angDeg: 94.7,  orbitFrac: 0.530, radFrac: 0.090, colorHex: 0x2b4f8c, emissiveHex: 0x122d61, emissiveIntensity: 0.38, alpha2d: 0.70 },
  { angDeg: 118.1, orbitFrac: 0.401, radFrac: 0.081, colorHex: 0x274578, emissiveHex: 0x0f2652, emissiveIntensity: 0.31, alpha2d: 0.60 },
  { angDeg: 140.8, orbitFrac: 0.271, radFrac: 0.065, colorHex: 0x233d68, emissiveHex: 0x0d2045, emissiveIntensity: 0.25, alpha2d: 0.50 },
  { angDeg: 163.0, orbitFrac: 0.145, radFrac: 0.050, colorHex: 0x1f3559, emissiveHex: 0x0a1936, emissiveIntensity: 0.19, alpha2d: 0.40 },
];

/**
 * Draws the exact Real Laya Spiral Logo (outer thick cobalt C-arc + 9 graduated inward spiral beads + central eye dot)
 */
function drawLayaSpiralLogo2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
): void {
  ctx.save();
  const arcWidth = radius * 0.242;
  const deg = Math.PI / 180;

  // 1. Thick rounded outer C-arc (115° counter-clockwise through 180°/270° to 305°, flipped for canvas Y-down)
  ctx.strokeStyle = '#3b76d4';
  ctx.lineWidth = arcWidth;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, radius, -115 * deg, -305 * deg, true);
  ctx.stroke();

  // 2. 9 Graduated Spiral Beads matching exact measured spiral geometry
  for (let k = 0; k < LAYA_BEAD_SPECS.length; k++) {
    const spec = LAYA_BEAD_SPECS[k];
    const a = spec.angDeg * deg;
    const rOrbit = radius * spec.orbitFrac;
    const bx = cx + Math.cos(a) * rOrbit;
    const by = cy - Math.sin(a) * rOrbit;
    const br = radius * spec.radFrac;
    ctx.fillStyle = `rgba(59, 118, 212, ${spec.alpha2d.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Solid Central Cobalt-Azure Seed/Eye Sphere
  ctx.fillStyle = '#3b78d8';
  ctx.beginPath();
  ctx.arc(cx + radius * 0.061, cy - radius * 0.044, radius * 0.132, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function getLayaHeroPlaqueMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-laya-hero-plaque-real-v3', () => {
    const [c, ctx] = makeCanvas(1024, 512);
    drawRoundedPanel(ctx, 1024, 512, '#09131f', '#040911', '#3882f6');

    // Left dark medallion badge containing the real Laya spiral emblem
    ctx.fillStyle = '#0c1218';
    ctx.beginPath();
    ctx.arc(154, 214, 104, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3882f6';
    ctx.lineWidth = 4;
    ctx.stroke();
    drawLayaSpiralLogo2D(ctx, 154, 214, 62);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#60a5fa';
    fitCenterText(ctx, 'LEAD OUTSIDE CONTRIBUTOR · 533 COMMITS', 292, 92, 680, 'monospace', 24, 'bold');
    ctx.fillStyle = '#ffffff';
    fitCenterText(ctx, 'NandhaKishorM / laya', 292, 174, 680, 'Georgia, serif', 54, 'bold');
    ctx.fillStyle = '#34d399';
    fitCenterText(ctx, '322 Merged PRs (laya) + 1 PR (vegaml)', 292, 246, 680, 'monospace', 30, 'bold');
    ctx.fillStyle = '#cbd5e1';
    fitCenterText(ctx, 'Non-Autoregressive System 1 Decision Engine · 100+ Languages', 292, 314, 680, 'sans-serif', 24, 'normal');
    ctx.fillStyle = '#94a3b8';
    fitCenterText(ctx, 'Fail-Closed Abstention · Evals · TypeScript Batch Parity · MCP · Router', 292, 360, 680, 'sans-serif', 22, 'normal');

    ctx.textAlign = 'center';
    ctx.fillStyle = '#60a5fa';
    fitCenterText(ctx, 'CLICK SCULPTURE OR TOUCH FINGERPRINT STONE TO INSPECT ALL MERGED PRs', 512, 452, 920, 'monospace', 20, 'bold');

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.44,
      roughness: 0.3,
      metalness: 0.25,
    });
  });
}

function getLayaWingSpecPlaqueMaterial(
  textures: ProceduralTextureSet,
  side: 'left' | 'right',
): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, `oss-laya-spec-${side}-v1`, () => {
    const [c, ctx] = makeCanvas(768, 448);
    drawRoundedPanel(ctx, 768, 448, '#08111c', '#04080f', side === 'left' ? '#3882f6' : '#10b981');
    drawLayaSpiralLogo2D(ctx, 96, 98, 42);

    ctx.textAlign = 'left';
    ctx.fillStyle = side === 'left' ? '#60a5fa' : '#34d399';
    fitCenterText(
      ctx,
      side === 'left' ? 'SYSTEM 1 DECISION ARCHITECTURE' : 'PRODUCTION ENGINE & MCP TOOLING',
      168,
      86,
      550,
      'monospace',
      22,
      'bold',
    );
    ctx.fillStyle = '#ffffff';
    fitCenterText(
      ctx,
      side === 'left' ? 'Choice · Score · Yes/No' : 'laya-ts · MCP · vegaml',
      168,
      142,
      550,
      'Georgia, serif',
      38,
      'bold',
    );

    ctx.textAlign = 'center';
    const lines =
      side === 'left'
        ? [
            'Single Forward-Pass Typed Decisions Across 100+ Languages',
            'Fail-Closed Refusal on Malformed Questions (#1476)',
            'Engine Choice-Label Reverse Translation (#1519)',
            'Calibration Hooks · Evals · Video Evidence Verification',
          ]
        : [
            'laya-ts Structured Decisions & Batch Parity (#339, #520)',
            'MCP Tools: laya_predict_batch & laya_route_batch (#513)',
            'predict_long Windowed State Router Scanning (#497)',
            'vegaml CLI Prose-Safe `=` Instruction Parsing (#41)',
          ];
    lines.forEach((line, idx) => {
      ctx.fillStyle = idx % 2 === 0 ? '#e2e8f0' : '#94a3b8';
      fitCenterText(ctx, line, 384, 226 + idx * 48, 690, 'sans-serif', 22, idx === 0 ? 'bold' : 'normal');
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.36,
      roughness: 0.32,
      metalness: 0.25,
    });
  });
}

/**
 * Sculpted Double-Sided 3D Real Laya Spiral Medallion (`image_7ae107dc.png`)
 * Features matte obsidian-slate backing disc, multi-tier machined titanium/brass chronograph bezel
 * with 24 degree index lugs, and exact sculpted cobalt-azure 3D C-arc (115°–305°),
 * 9 graduated spiral cabochon orbs, and central cobalt seed sphere.
 */
function buildRealLayaLogo3D(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  arcRadius = 1.24,
): { medallion: THREE.Group } {
  const medallion = new THREE.Group();
  const deg = Math.PI / 180;

  // Glossy Laya Cobalt-Azure materials matching image_7ae107dc.png (#3b76d4)
  const layaBluePrimary = getCachedMaterial(textures, 'oss-laya-cobalt-primary-v2', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x3b76d4,
      emissive: new THREE.Color(0x1d4ea3),
      emissiveIntensity: 0.72,
      roughness: 0.16,
      metalness: 0.18,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
    }),
  );
  const darkSlateMat = getCachedMaterial(textures, 'oss-laya-slate-disc-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0x0c1218,
      roughness: 0.45,
      metalness: 0.28,
    }),
  );
  const recessedCradleMat = getCachedMaterial(textures, 'oss-laya-recessed-collar-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0x111a26,
      roughness: 0.4,
      metalness: 0.55,
    }),
  );
  const highlightFiberMat = getAccentMat(textures, '#5b9bff', 0.85, 0.2, 0.16);

  // 1. Machined Dark Obsidian-Slate Medallion Disc & Stepped Titanium/Brass Astrolabe Bezel
  const discR = arcRadius * 1.56;
  const discCore = new THREE.Mesh(
    new THREE.CylinderGeometry(discR, discR, 0.2, 48),
    darkSlateMat,
  );
  discCore.rotation.x = Math.PI / 2;
  discCore.castShadow = true;
  discCore.receiveShadow = true;

  const outerTitaniumBezel = new THREE.Mesh(
    new THREE.TorusGeometry(discR + 0.05, 0.11, 14, 56),
    mats.brushedAluminumMat,
  );
  outerTitaniumBezel.castShadow = true;

  const midBrassBezel = new THREE.Mesh(
    new THREE.TorusGeometry(discR - 0.06, 0.048, 12, 56),
    mats.brassMat,
  );

  const innerCobaltRim = new THREE.Mesh(
    new THREE.TorusGeometry(discR - 0.13, 0.02, 8, 56),
    highlightFiberMat,
  );

  medallion.add(discCore, outerTitaniumBezel, midBrassBezel, innerCobaltRim);

  // 24 Machined Radial Brass & Titanium Degree Index Lugs around perimeter
  const lugGeo = new THREE.BoxGeometry(0.055, 0.16, 0.26);
  for (let i = 0; i < 24; i++) {
    const ang = (i / 24) * Math.PI * 2;
    const lug = new THREE.Mesh(lugGeo, i % 3 === 0 ? mats.brassMat : mats.brushedAluminumMat);
    const rLug = discR + 0.06;
    lug.position.set(Math.cos(ang) * rLug, Math.sin(ang) * rLug, 0);
    lug.rotation.z = ang - Math.PI / 2;
    if (i % 3 === 0) lug.scale.set(1.25, 1.35, 1.08);
    medallion.add(lug);
  }

  // 2. Exact C-Arc Geometry (115° counter-clockwise to 305°, exact stroke radius 0.121 * R)
  const arcTubeR = arcRadius * 0.121;
  const startTheta = 115 * deg;
  const endTheta = 305 * deg;
  const arcPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 36; i++) {
    const th = startTheta + (endTheta - startTheta) * (i / 36);
    arcPts.push(new THREE.Vector3(Math.cos(th) * arcRadius, Math.sin(th) * arcRadius, 0));
  }
  const arcCurve = new THREE.CatmullRomCurve3(arcPts, false);
  const arcBodyGeo = new THREE.TubeGeometry(arcCurve, 64, arcTubeR, 20, false);
  const endCapGeo = new THREE.SphereGeometry(arcTubeR, 20, 16);

  const beadMaterials = LAYA_BEAD_SPECS.map((spec, k) =>
    getCachedMaterial(textures, `oss-laya-bead-mat-v2-${k}`, () =>
      new THREE.MeshPhysicalMaterial({
        color: spec.colorHex,
        emissive: new THREE.Color(spec.emissiveHex),
        emissiveIntensity: spec.emissiveIntensity,
        roughness: 0.16 + k * 0.02,
        metalness: 0.18,
        clearcoat: 0.9 - k * 0.04,
      }),
    ),
  );

  // Build one face relief group & clone onto opposite side so logo is razor-sharp 360°
  const buildReliefFace = (): THREE.Group => {
    const face = new THREE.Group();

    // Ultra-subtle dark reticle rings etched flush into slate plate (never competing with blue spiral)
    for (const frac of [0.55, 1.0, 1.28]) {
      const reticle = new THREE.Mesh(
        new THREE.TorusGeometry(arcRadius * frac, 0.006, 6, 48),
        recessedCradleMat,
      );
      reticle.position.z = 0.004;
      face.add(reticle);
    }

    // Primary Laya Cobalt-Azure Thick Swept C-Arc + Exact Rounded Hemispherical End Caps (proud at z = +0.045)
    const arcMesh = new THREE.Mesh(arcBodyGeo, layaBluePrimary);
    arcMesh.position.z = 0.045;
    arcMesh.scale.set(1, 1, 0.72);
    arcMesh.castShadow = true;
    face.add(arcMesh);

    for (const th of [startTheta, endTheta]) {
      const tip = new THREE.Mesh(endCapGeo, layaBluePrimary);
      tip.position.set(Math.cos(th) * arcRadius, Math.sin(th) * arcRadius, 0.045);
      tip.scale.set(1, 1, 0.72);
      tip.castShadow = true;
      face.add(tip);
    }

    // 9 Graduated Sculpted Cobalt Spiral Cabochon Orbs (exact pixel-matched positions, sizes, and fade)
    for (let k = 0; k < LAYA_BEAD_SPECS.length; k++) {
      const spec = LAYA_BEAD_SPECS[k];
      const a = spec.angDeg * deg;
      const rOrbit = arcRadius * spec.orbitFrac;
      const bx = Math.cos(a) * rOrbit;
      const by = Math.sin(a) * rOrbit;
      const br = arcRadius * spec.radFrac;

      const bead = new THREE.Mesh(new THREE.SphereGeometry(br, 22, 16), beadMaterials[k]);
      bead.position.set(bx, by, 0.045);
      bead.scale.set(1, 1, 0.72);
      bead.castShadow = true;
      face.add(bead);
    }

    // Central Solid Laya Cobalt Seed / Eye Orb (clean, exact match to image_7ae107dc.png)
    const eyeX = arcRadius * 0.061;
    const eyeY = arcRadius * 0.044;
    const eyeR = arcRadius * 0.132;

    const eyeOrb = new THREE.Mesh(new THREE.SphereGeometry(eyeR, 24, 18), layaBluePrimary);
    eyeOrb.position.set(eyeX, eyeY, 0.052);
    eyeOrb.scale.set(1, 1, 0.76);
    eyeOrb.castShadow = true;
    face.add(eyeOrb);

    return face;
  };

  const frontFace = buildReliefFace();
  frontFace.position.z = 0.098;
  medallion.add(frontFace);

  const backFace = buildReliefFace();
  backFace.rotation.y = Math.PI;
  backFace.position.z = -0.098;
  medallion.add(backFace);

  return { medallion };
}

/**
 * NE HERO (74.5, -64.5): `NandhaKishorM / laya` Real Laya Spiral Observatory & Decision Citadel (323 Merged PRs)
 */
function buildLayaNeuralRouterMonument(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { group: THREE.Group; animatedNodes: THREE.Object3D[]; hitTargets: THREE.Mesh[] } {
  const root = new THREE.Group();
  const group = new THREE.Group();
  group.position.set(entry.lx, 0.1, entry.lz);
  group.rotation.y = entry.lz < 0 ? 0 : Math.PI;

  const animatedNodes: THREE.Object3D[] = [];
  const hitTargets: THREE.Mesh[] = [];
  const emeraldMat = getAccentMat(textures, '#10b981', 0.85, 0.25, 0.18);
  const cobaltMat = getAccentMat(textures, '#3b82f6', 0.9, 0.24, 0.16);
  const deg = Math.PI / 180;
  const UP = new THREE.Vector3(0, 1, 0);

  // 1. Stepped Dodecagonal Obsidian, Brass & Cobalt-Lit Observatory Terrace (r <= 4.35m)
  const lowerPlinth = new THREE.Mesh(
    new THREE.CylinderGeometry(4.14, 4.35, 0.28, 12),
    mats.obsidianSteelMat,
  );
  lowerPlinth.position.y = 0.14;
  lowerPlinth.castShadow = true;
  lowerPlinth.receiveShadow = true;

  const brassStepTrim = new THREE.Mesh(
    new THREE.CylinderGeometry(3.68, 3.78, 0.08, 12),
    mats.brassMat,
  );
  brassStepTrim.position.y = 0.32;

  const upperDais = new THREE.Mesh(
    new THREE.CylinderGeometry(3.44, 3.64, 0.28, 12),
    mats.obsidianSteelMat,
  );
  upperDais.position.y = 0.5;
  upperDais.castShadow = true;
  upperDais.receiveShadow = true;

  const cobaltStepStrip = new THREE.Mesh(
    new THREE.TorusGeometry(3.46, 0.036, 8, 48),
    cobaltMat,
  );
  cobaltStepStrip.rotation.x = Math.PI / 2;
  cobaltStepStrip.position.y = 0.65;

  group.add(lowerPlinth, brassStepTrim, upperDais, cobaltStepStrip);

  // Flush Brass Compass Floor Inlay around the dais deck (y = 0.646m)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.86), mats.brassMat);
    spoke.position.set(Math.cos(a) * 2.9, 0.646, Math.sin(a) * 2.9);
    spoke.rotation.y = -a + Math.PI / 2;
    group.add(spoke);
  }
  const floorInlayRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.66, 0.03, 8, 48),
    mats.brassMat,
  );
  floorInlayRing.rotation.x = Math.PI / 2;
  floorInlayRing.position.y = 0.65;
  group.add(floorInlayRing);

  // 10 Sculpted Perimeter Stanchion Bollards + Brass Guard Chains cleanly seated on lowerPlinth rim (r = 3.96m)
  const bollardCoords: THREE.Vector3[] = [];
  for (let i = 0; i < 10; i++) {
    // Spread from 132° around the back to 48° (leaving front +90° ±42° viewing bay wide open)
    const a = (132 + (i / 9) * 276) * deg;
    const bx = Math.cos(a) * 3.96;
    const bz = Math.sin(a) * 3.96;

    const footPad = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.15, 0.06, 8), mats.brassMat);
    footPad.position.set(bx, 0.31, bz);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.1, 0.68, 10), mats.obsidianSteelMat);
    post.position.set(bx, 0.68, bz);
    post.castShadow = true;

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 10), mats.brassMat);
    collar.position.set(bx, 1.055, bz);

    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), i % 2 === 0 ? cobaltMat : emeraldMat);
    orb.position.set(bx, 1.2, bz);

    group.add(footPad, post, collar, orb);
    bollardCoords.push(new THREE.Vector3(bx, 0.99, bz));
  }
  for (let i = 0; i < bollardCoords.length - 1; i++) {
    const a = bollardCoords[i];
    const b = bollardCoords[i + 1];
    const mid = a.clone().lerp(b, 0.5);
    mid.y -= 0.14;
    const chain = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, mid, b]), 10, 0.02, 6, false),
      mats.brassMat,
    );
    group.add(chain);
  }

  // 2. Machined Fluted Titanium & Cobalt-Lit Pedestal Drum (y = 0.64 .. 2.78m, r <= 2.38m)
  const drumLowerBrass = new THREE.Mesh(
    new THREE.CylinderGeometry(2.36, 2.42, 0.14, 24),
    mats.brassMat,
  );
  drumLowerBrass.position.y = 0.71;

  const drumCore = new THREE.Mesh(
    new THREE.CylinderGeometry(2.16, 2.28, 1.64, 24),
    mats.obsidianSteelMat,
  );
  drumCore.position.y = 1.6;
  drumCore.castShadow = true;
  drumCore.receiveShadow = true;

  const drumUpperBrass = new THREE.Mesh(
    new THREE.CylinderGeometry(2.34, 2.22, 0.14, 24),
    mats.brassMat,
  );
  drumUpperBrass.position.y = 2.49;

  const drumCrownDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(2.38, 2.44, 0.22, 24),
    mats.obsidianSteelMat,
  );
  drumCrownDeck.position.y = 2.67;
  group.add(drumLowerBrass, drumCore, drumUpperBrass, drumCrownDeck);

  // 24 Fluted Vertical Titanium Pilasters + 12 Glowing Cobalt Optical Fins + Flange Bolts
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const rx = Math.cos(a) * 2.24;
    const rz = Math.sin(a) * 2.24;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.54, 0.15), mats.brushedAluminumMat);
    rib.position.set(rx, 1.6, rz);
    rib.rotation.y = -a + Math.PI / 2;
    group.add(rib);

    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.055, 8), mats.brushedAluminumMat);
    bolt.position.set(Math.cos(a) * 2.31, 2.58, Math.sin(a) * 2.31);
    group.add(bolt);

    if (i % 2 === 0) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.036, 1.38, 0.085), cobaltMat);
      fin.position.set(Math.cos(a + 0.13) * 2.22, 1.6, Math.sin(a + 0.13) * 2.22);
      fin.rotation.y = -(a + 0.13) + Math.PI / 2;
      group.add(fin);
    }
  }

  // 3. Three Museum Exhibition Plaques cleanly recessed below drumUpperBrass with Rear Struts & Gooseneck Gallery Lights
  const mainPlaqueMat = getLayaHeroPlaqueMaterial(textures);
  const frontPlaque = addFramedBoardToGroup(
    group,
    3.04,
    1.46,
    mainPlaqueMat,
    mats.brassMat,
    0,
    1.56,
    2.58,
    0,
    false,
  );
  // Twin machined titanium mounting struts bolting frontPlaque into drumCore
  for (const sx of [-0.92, 0.92] as const) {
    for (const sy of [-0.34, 0.34] as const) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.42), mats.brushedAluminumMat);
      strut.position.set(sx, sy, -0.24);
      frontPlaque.add(strut);
    }
  }
  // Twin arched brass gallery lamp arms projecting forward from drumCrownDeck above frontPlaque
  for (const lx of [-0.72, 0.72] as const) {
    const lampCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 2.68, 2.32),
      new THREE.Vector3(lx, 2.7, 2.58),
      new THREE.Vector3(lx, 2.54, 2.78),
    ]);
    const armMesh = new THREE.Mesh(new THREE.TubeGeometry(lampCurve, 10, 0.026, 8, false), mats.brassMat);
    group.add(armMesh);
  }
  const lampHood = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.06, 0.14), mats.brassMat);
  lampHood.position.set(0, 2.55, 2.78);
  const lampTube = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.72, 8), mats.warmLampMat);
  lampTube.rotation.z = Math.PI / 2;
  lampTube.position.set(0, 2.51, 2.78);
  group.add(lampHood, lampTube);

  const leftSpecMat = getLayaWingSpecPlaqueMaterial(textures, 'left');
  const rightSpecMat = getLayaWingSpecPlaqueMaterial(textures, 'right');
  const wingSpecs: Array<{ sign: -1 | 1; mat: THREE.Material }> = [
    { sign: -1, mat: leftSpecMat },
    { sign: 1, mat: rightSpecMat },
  ];
  for (const { sign, mat } of wingSpecs) {
    const az = 65 * deg;
    const wx = sign * Math.sin(az) * 2.62;
    const wz = Math.cos(az) * 2.62;
    const wingBoard = addFramedBoardToGroup(
      group,
      1.9,
      1.16,
      mat,
      mats.brushedAluminumMat,
      wx,
      1.56,
      wz,
      sign * az,
      false,
    );
    for (const sx of [-0.56, 0.56] as const) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.42), mats.obsidianSteelMat);
      strut.position.set(sx, 0, -0.24);
      wingBoard.add(strut);
    }
    const wingLampArm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.04, 0.2), mats.brassMat);
    wingLampArm.position.set(0, 0.72, 0.12);
    const wingLampGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.96, 8), mats.warmLampMat);
    wingLampGlow.rotation.z = Math.PI / 2;
    wingLampGlow.position.set(0, 0.69, 0.19);
    wingBoard.add(wingLampArm, wingLampGlow);
  }

  // 4. Three Exterior Cathedral-Truss Buttress Pylons (-90° Rear, -6° Right, 186° Left)
  // Every curve point remains >= 3.64m from (0, 6.28, 0), guaranteeing zero intersection with the R=3.02m Meridian Frame!
  const centerY = 6.28;
  const pylonAnglesDeg = [-90, -6, 186];
  const projectorNodes: THREE.Group[] = [];

  for (let p = 0; p < pylonAnglesDeg.length; p++) {
    const ang = pylonAnglesDeg[p] * deg;
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);

    // Bolted Obsidian Base Shoe & Brass Collar squarely inside Drum Crown Deck (r = 1.98m)
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.68), mats.obsidianSteelMat);
    shoe.position.set(cosA * 1.98, 3.0, sinA * 1.98);
    shoe.rotation.y = -ang;
    shoe.castShadow = true;
    const shoeCap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.1, 0.76), mats.brassMat);
    shoeCap.position.set(cosA * 1.98, 3.25, sinA * 1.98);
    shoeCap.rotation.y = -ang;
    group.add(shoe, shoeCap);

    const innerRadii: Array<[number, number]> = [
      [1.84, 2.86],
      [3.32, 4.65],
      [3.68, centerY],
      [3.24, 8.05],
      [1.98, 9.48],
      [0.62, 10.02],
    ];
    const outerRadii: Array<[number, number]> = [
      [2.2, 2.86],
      [3.8, 4.65],
      [4.16, centerY],
      [3.72, 8.05],
      [2.4, 9.52],
      [0.78, 10.06],
    ];

    const innerPts = innerRadii.map(([r, y]) => new THREE.Vector3(cosA * r, y, sinA * r));
    const outerPts = outerRadii.map(([r, y]) => new THREE.Vector3(cosA * r, y, sinA * r));
    const spinePts = outerRadii.map(([r, y]) => new THREE.Vector3(cosA * (r + 0.13), y, sinA * (r + 0.13)));
    const midPts = innerPts.map((pt, idx) => pt.clone().lerp(outerPts[idx], 0.5));

    const innerCurve = new THREE.CatmullRomCurve3(innerPts);
    const outerCurve = new THREE.CatmullRomCurve3(outerPts);
    const midCurve = new THREE.CatmullRomCurve3(midPts);
    const spineCurve = new THREE.CatmullRomCurve3(spinePts);

    const outerChord = new THREE.Mesh(new THREE.TubeGeometry(outerCurve, 36, 0.125, 10, false), mats.obsidianSteelMat);
    outerChord.castShadow = true;
    const innerChord = new THREE.Mesh(new THREE.TubeGeometry(innerCurve, 36, 0.088, 10, false), mats.brushedAluminumMat);
    innerChord.castShadow = true;
    const conduit = new THREE.Mesh(
      new THREE.TubeGeometry(midCurve, 32, 0.036, 8, false),
      p === 0 ? emeraldMat : cobaltMat,
    );
    const brassSpine = new THREE.Mesh(new THREE.TubeGeometry(spineCurve, 36, 0.036, 8, false), mats.brassMat);
    group.add(outerChord, innerChord, conduit, brassSpine);

    // 7 Precision Radial Lattice Cross-Braces + Forged Brass Node Sleeves
    for (let b = 1; b <= 7; b++) {
      const t = b / 8;
      const pOut = outerCurve.getPoint(t);
      const pIn = innerCurve.getPoint(t);
      const dir = pOut.clone().sub(pIn);
      const len = dir.length();
      const quat = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());

      const brace = new THREE.Mesh(
        new THREE.CylinderGeometry(0.044, 0.044, len, 8),
        b % 2 === 0 ? mats.brassMat : mats.brushedAluminumMat,
      );
      brace.position.copy(pIn).lerp(pOut, 0.5);
      brace.quaternion.copy(quat);
      group.add(brace);

      const collarIn = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.1, 10), mats.brassMat);
      collarIn.position.copy(pIn);
      collarIn.quaternion.setFromUnitVectors(UP, innerCurve.getTangent(t).normalize());

      const collarOut = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.148, 0.12, 10), mats.brassMat);
      collarOut.position.copy(pOut);
      collarOut.quaternion.setFromUnitVectors(UP, outerCurve.getTangent(t).normalize());
      group.add(collarIn, collarOut);
    }

    // Horizontal Equatorial Truss-to-Meridian Stabilizer Strut (y = centerY, r = 2.98 .. 3.68m)
    const tieStart = new THREE.Vector3(cosA * 2.98, centerY, sinA * 2.98);
    const tieEnd = new THREE.Vector3(cosA * 3.68, centerY, sinA * 3.68);
    const tieDir = tieEnd.clone().sub(tieStart);
    const tieStrut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.068, tieDir.length(), 10),
      mats.brassMat,
    );
    tieStrut.position.copy(tieStart).lerp(tieEnd, 0.5);
    tieStrut.quaternion.setFromUnitVectors(UP, tieDir.clone().normalize());
    group.add(tieStrut);

    for (const endPt of [tieStart, tieEnd]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.11, 10), mats.obsidianSteelMat);
      cap.position.copy(endPt);
      cap.quaternion.setFromUnitVectors(UP, tieDir.clone().normalize());
      group.add(cap);
    }

    // Twin Outrigger Aerospace Optical Projectors mounted cleanly OUTSIDE Left & Right Outer Truss Arches
    if (p > 0) {
      const tProj = 0.36;
      const mountPt = outerCurve.getPoint(tProj);
      const outPos = new THREE.Vector3(mountPt.x + cosA * 0.56, mountPt.y + 0.06, mountPt.z + sinA * 0.56);
      const armVec = outPos.clone().sub(mountPt);
      const armBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.058, 0.072, armVec.length(), 10),
        mats.brassMat,
      );
      armBeam.position.copy(mountPt).lerp(outPos, 0.5);
      armBeam.quaternion.setFromUnitVectors(UP, armVec.clone().normalize());
      group.add(armBeam);

      const podGrp = new THREE.Group();
      podGrp.position.copy(outPos);
      podGrp.lookAt(0, centerY, 0);

      const podBody = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.23, 0.52, 16), mats.brushedAluminumMat);
      podBody.rotation.x = Math.PI / 2;
      podBody.castShadow = true;

      const podCollarF = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.032, 10, 24), mats.brassMat);
      podCollarF.position.z = 0.22;
      const podCollarB = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 10, 24), mats.obsidianSteelMat);
      podCollarB.position.z = -0.22;

      const lensDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.145, 16, 12),
        p === 1 ? cobaltMat : emeraldMat,
      );
      lensDome.position.z = 0.25;
      lensDome.scale.set(1, 1, 0.55);

      const rotorRing = new THREE.Group();
      rotorRing.userData.noMerge = true;
      rotorRing.userData.noSpin = true;
      const rotorTorus = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.022, 8, 24), mats.brassMat);
      rotorRing.add(rotorTorus);
      for (let rn = 0; rn < 3; rn++) {
        const ra = (rn / 3) * Math.PI * 2;
        const rFin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.08), cobaltMat);
        rFin.position.set(Math.cos(ra) * 0.32, Math.sin(ra) * 0.32, 0);
        rotorRing.add(rFin);
      }
      podGrp.add(podBody, podCollarF, podCollarB, lensDome, rotorRing);
      group.add(podGrp);
      projectorNodes.push(rotorRing);
    }
  }

  // 5. Outer Stationary Astrolabe Meridian Ring (R = 2.92m around y = 6.28m) + Vertical Stems & Rear Spider Yoke
  const outerFrameRing = new THREE.Mesh(new THREE.TorusGeometry(2.92, 0.095, 14, 64), mats.obsidianSteelMat);
  outerFrameRing.position.set(0, centerY, 0);
  outerFrameRing.castShadow = true;

  const outerFrameBrass = new THREE.Mesh(new THREE.TorusGeometry(2.79, 0.036, 10, 64), mats.brassMat);
  outerFrameBrass.position.set(0, centerY, 0);
  group.add(outerFrameRing, outerFrameBrass);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.22), mats.brassMat);
    clamp.position.set(Math.cos(a) * 2.86, centerY + Math.sin(a) * 2.86, 0);
    clamp.rotation.z = a - Math.PI / 2;
    group.add(clamp);
  }

  // Lower & Upper Vertical Meridian Anchor Columns (cleanly spanning Pedestal -> Meridian Ring -> Crown Hub)
  const lowerStem = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 0.56, 12), mats.obsidianSteelMat);
  lowerStem.position.set(0, 3.04, 0);
  const lowerBaseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.1, 12), mats.brassMat);
  lowerBaseCollar.position.set(0, 2.82, 0);
  const lowerSaddle = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.12, 12), mats.brassMat);
  lowerSaddle.position.set(0, 3.3, 0);

  const upperStem = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.74, 12), mats.obsidianSteelMat);
  upperStem.position.set(0, 9.6, 0);
  const upperSaddle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.12, 12), mats.brassMat);
  upperSaddle.position.set(0, 9.26, 0);
  group.add(lowerStem, lowerBaseCollar, lowerSaddle, upperStem, upperSaddle);

  // Precision 4-Arm Rear Astrolabe Spider Yoke (z = -0.44m, cleanly behind GimbalRingB z = -0.27m)
  const rearBearing = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.36, 16), mats.brassMat);
  rearBearing.rotation.x = Math.PI / 2;
  rearBearing.position.set(0, centerY, -0.28);
  group.add(rearBearing);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const spiderCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.34, centerY + sa * 0.34, -0.42),
      new THREE.Vector3(ca * 1.65, centerY + sa * 1.65, -0.44),
      new THREE.Vector3(ca * 2.86, centerY + sa * 2.86, -0.34),
      new THREE.Vector3(ca * 2.92, centerY + sa * 2.92, 0),
    ]);
    const spiderArm = new THREE.Mesh(
      new THREE.TubeGeometry(spiderCurve, 18, 0.055, 8, false),
      mats.brassMat,
    );
    group.add(spiderArm);
  }

  // 6. CENTERPIECE: Sculpted 3D Real Laya Spiral Medallion (r <= 2.09m, |z| <= 0.145m)
  const { medallion } = buildRealLayaLogo3D(textures, mats, 1.22);
  medallion.position.set(0, centerY, 0);
  group.add(medallion);

  // 7. Counter-Rotating Kinetic Gimbal Rings in Exclusive Radial Shells & Z-Layers (zero collisions!)
  const gimbalAnchor = new THREE.Group();
  gimbalAnchor.position.set(0, centerY, 0);
  gimbalAnchor.userData.noMerge = true;
  gimbalAnchor.userData.noSpin = true;

  const gimbalRingA = new THREE.Group();
  gimbalRingA.position.z = 0.18;
  gimbalRingA.userData.noMerge = true;
  const torusA = new THREE.Mesh(new THREE.TorusGeometry(2.34, 0.032, 10, 56), cobaltMat);
  gimbalRingA.add(torusA);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.088, 0), mats.brassMat);
    node.position.set(Math.cos(a) * 2.34, Math.sin(a) * 2.34, 0);
    gimbalRingA.add(node);
  }

  const gimbalRingB = new THREE.Group();
  gimbalRingB.position.z = -0.18;
  gimbalRingB.userData.noMerge = true;
  const torusB = new THREE.Mesh(new THREE.TorusGeometry(2.58, 0.032, 10, 60), emeraldMat);
  gimbalRingB.add(torusB);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const node = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.088, 0),
      i % 2 === 0 ? cobaltMat : emeraldMat,
    );
    node.position.set(Math.cos(a) * 2.58, Math.sin(a) * 2.58, 0);
    gimbalRingB.add(node);
  }
  gimbalAnchor.add(gimbalRingA, gimbalRingB);
  group.add(gimbalAnchor);

  // 8. Crowning Observatory Spire Finial cleanly elevated above Meridian Frame (y = 9.96 .. 11.75m)
  const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 1.0, 0.42, 12), mats.obsidianSteelMat);
  crownBase.position.y = 10.16;
  const crownCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.74, 0.24, 12), mats.brassMat);
  crownCollar.position.y = 10.48;
  const spireShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.24, 0.72, 10), mats.brushedAluminumMat);
  spireShaft.position.y = 10.94;
  group.add(crownBase, crownCollar, spireShaft);

  const spireBeacon = new THREE.Group();
  spireBeacon.position.y = 11.52;
  spireBeacon.userData.noMerge = true;
  spireBeacon.userData.noSpin = true;
  const spireDiamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), cobaltMat);
  spireDiamond.scale.set(0.85, 1.35, 0.85);
  const spireRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.025, 8, 28), mats.brassMat);
  spireRing.rotation.x = 0.72;
  spireBeacon.add(spireDiamond, spireRing);
  group.add(spireBeacon);

  // Frame-rate independent deterministic choreography via onEnvironmentUpdate
  gimbalAnchor.userData.onEnvironmentUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed || 0;
    gimbalRingA.rotation.z = t * 0.42;
    gimbalRingB.rotation.z = -t * 0.3;
    spireBeacon.rotation.y = t * 0.9;
    spireBeacon.position.y = 11.52 + Math.sin(t * 1.9) * 0.06;
    for (let s = 0; s < projectorNodes.length; s++) {
      projectorNodes[s].rotation.z = t * (s === 0 ? 0.95 : -0.95);
    }
  };
  animatedNodes.push(gimbalAnchor, spireBeacon, ...projectorNodes);

  hitTargets.push(attachMonumentHitVolume(group, entry.id, 7.2, 11.8, 7.2, 5.9));
  root.add(group);

  const pillar = buildFingerprintVerificationPillar(
    textures,
    mats,
    entry,
    entry.pillarLx,
    entry.pillarLz,
    entry.lx,
    entry.lz,
    1.1,
  );
  root.add(pillar.group);
  animatedNodes.push(...pillar.animatedNodes);
  hitTargets.push(pillar.hitTarget);

  return { group: root, animatedNodes, hitTargets };
}

/**
 * SE HERO (18.5, 17.0): `Meta` Sculpted Chrome & Sapphire Infinity Ribbon (18 Merged PRs)
 */
function buildMetaInfinityMonument(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { group: THREE.Group; animatedNodes: THREE.Object3D[]; hitTargets: THREE.Mesh[] } {
  const root = new THREE.Group();
  const group = new THREE.Group();
  group.position.set(entry.lx, 0.1, entry.lz);
  group.rotation.y = entry.lz < 0 ? 0 : Math.PI;

  const animatedNodes: THREE.Object3D[] = [];
  const hitTargets: THREE.Mesh[] = [];
  const blueMat = getAccentMat(textures, '#3b82f6', 0.88, 0.28, 0.18);

  const terrace = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.95, 0.44, 16), mats.obsidianSteelMat);
  terrace.position.y = 0.22;
  terrace.castShadow = true;
  terrace.receiveShadow = true;

  const pedestal = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.38, 2.0), mats.obsidianSteelMat);
  pedestal.position.y = 1.13;
  pedestal.castShadow = true;

  const blueTrim = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.12, 2.12), blueMat);
  blueTrim.position.y = 1.85;

  // Twin brushed-chrome cradle pylons
  for (const sx of [-1.0, 1.0]) {
    const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.25, 12), mats.brushedAluminumMat);
    pylon.position.set(sx, 2.48, 0);
    pylon.castShadow = true;
    group.add(pylon);
  }

  // Smooth Lemniscate Infinity Ribbon Curve (TubeGeometry)
  const infPts: THREE.Vector3[] = [];
  const segs = 72;
  for (let i = 0; i <= segs; i++) {
    const t = (i / segs) * Math.PI * 2;
    const denom = 1 + Math.sin(t) * Math.sin(t);
    const x = (2.15 * Math.cos(t)) / denom;
    const y = (1.55 * Math.sin(t) * Math.cos(t)) / denom;
    const z = 0.28 * Math.sin(t);
    infPts.push(new THREE.Vector3(x, 3.95 + y, z));
  }
  const infCurve = new THREE.CatmullRomCurve3(infPts, true);
  const infinityMesh = new THREE.Mesh(
    new THREE.TubeGeometry(infCurve, 80, 0.24, 14, true),
    mats.brushedAluminumMat,
  );
  infinityMesh.castShadow = true;

  const infinityGlow = new THREE.Mesh(
    new THREE.TubeGeometry(infCurve, 80, 0.085, 8, true),
    blueMat,
  );
  infinityGlow.position.z = 0.16;

  // Orbiting Astryx node ring
  const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.045, 8, 40), blueMat);
  orbitRing.position.y = 3.95;
  orbitRing.rotation.x = 0.92;
  orbitRing.userData.noMerge = true;
  animatedNodes.push(orbitRing);

  const plaqueMat = getHeroPlaqueMaterial(
    textures,
    'meta-hero',
    'UPSTREAM ORGANIZATION · 4 REPOSITORIES',
    'Meta (`meta`)',
    '18 Merged PRs · astryx (13) · lexical (3)',
    'Plus meta/jscodeshift (1) & meta/prophet (1) · Core Parsing, A11y & AST',
    '#3b82f6',
  );
  addFramedBoardToGroup(group, 3.0, 1.5, plaqueMat, mats.brushedAluminumMat, 0, 1.15, 1.08, 0, false);

  group.add(terrace, pedestal, blueTrim, infinityMesh, infinityGlow, orbitRing);
  hitTargets.push(attachMonumentHitVolume(group, entry.id, 4.6, 6.2, 4.4, 3.1));
  root.add(group);

  const pillar = buildFingerprintVerificationPillar(
    textures,
    mats,
    entry,
    entry.pillarLx,
    entry.pillarLz,
    entry.lx,
    entry.lz,
    1.1,
  );
  root.add(pillar.group);
  animatedNodes.push(...pillar.animatedNodes);
  hitTargets.push(pillar.hitTarget);

  return { group: root, animatedNodes, hitTargets };
}

/**
 * Custom 3D Brand-Logo Sculpture crowned atop each of the 16 radial Org Monuments
 */
function buildOrgLogoSculpture(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): THREE.Group {
  const g = new THREE.Group();
  const accentMat = getAccentMat(textures, entry.accent, 0.85, 0.25, 0.2);
  const chrome = mats.brushedAluminumMat;
  const brass = mats.brassMat;
  const obsidian = mats.obsidianSteelMat;

  switch (entry.sculptureStyle) {
    case 'apple': {
      // Sculpted bitten-apple silhouette + tilted detached leaf
      const s = new THREE.Shape();
      s.moveTo(0, -0.58);
      s.bezierCurveTo(-0.22, -0.66, -0.52, -0.44, -0.56, -0.02);
      s.bezierCurveTo(-0.6, 0.42, -0.34, 0.62, -0.1, 0.56);
      s.lineTo(0, 0.48);
      s.lineTo(0.1, 0.56);
      s.bezierCurveTo(0.32, 0.62, 0.52, 0.46, 0.54, 0.3);
      // Iconic bite cutout on right flank
      s.bezierCurveTo(0.34, 0.22, 0.34, -0.12, 0.55, -0.18);
      s.bezierCurveTo(0.48, -0.46, 0.22, -0.66, 0, -0.58);
      const appleGeo = new THREE.ExtrudeGeometry(s, {
        depth: 0.22,
        bevelEnabled: true,
        bevelThickness: 0.06,
        bevelSize: 0.045,
        bevelSegments: 3,
      });
      const appleMesh = new THREE.Mesh(appleGeo, chrome);
      appleMesh.position.z = -0.11;
      appleMesh.castShadow = true;

      const leaf = new THREE.Shape();
      leaf.moveTo(0, 0);
      leaf.quadraticCurveTo(0.04, 0.24, 0.26, 0.28);
      leaf.quadraticCurveTo(0.22, 0.04, 0, 0);
      const leafMesh = new THREE.Mesh(
        new THREE.ExtrudeGeometry(leaf, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015 }),
        chrome,
      );
      leafMesh.position.set(0.02, 0.56, -0.03);
      g.add(appleMesh, leafMesh);
      break;
    }

    case 'microsoft': {
      // 4-Pane Luminous Kinetic Window Quad
      const colors = ['#f25022', '#7fba00', '#00a4ef', '#ffb900'];
      const offsets: Array<[number, number]> = [
        [-0.27, 0.27],
        [0.27, 0.27],
        [-0.27, -0.27],
        [0.27, -0.27],
      ];
      offsets.forEach(([ox, oy], idx) => {
        const paneMat = getAccentMat(textures, colors[idx], 0.78, 0.22, 0.16);
        const pane = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.44, 0.14), paneMat);
        pane.position.set(ox, oy, 0);
        pane.castShadow = true;
        g.add(pane);
      });
      const frame = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.035, 8, 24), obsidian);
      g.add(frame);
      break;
    }

    case 'freecodecamp': {
      // Twin angle brackets < > flanking a layered campfire flame
      for (const sx of [-1, 1]) {
        const upper = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.48, 0.12), chrome);
        upper.position.set(sx * 0.48, 0.18, 0);
        upper.rotation.z = sx * 0.55;
        const lower = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.48, 0.12), chrome);
        lower.position.set(sx * 0.48, -0.18, 0);
        lower.rotation.z = -sx * 0.55;
        g.add(upper, lower);
      }
      const flamePts = [
        new THREE.Vector2(0.001, -0.35),
        new THREE.Vector2(0.28, -0.25),
        new THREE.Vector2(0.32, 0.02),
        new THREE.Vector2(0.16, 0.34),
        new THREE.Vector2(0.001, 0.58),
      ];
      const flame = new THREE.Mesh(new THREE.LatheGeometry(flamePts, 18), accentMat);
      g.add(flame);
      break;
    }

    case 'public-apis': {
      // Globe wireframe icosphere + orbiting amber API nodes
      const globe = new THREE.Mesh(new THREE.IcosahedronGeometry(0.48, 1), accentMat);
      globe.scale.setScalar(0.85);
      const equator = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 8, 28), brass);
      equator.rotation.x = Math.PI / 2.4;
      const meridian = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 8, 28), chrome);
      meridian.rotation.y = Math.PI / 3;
      g.add(globe, equator, meridian);
      break;
    }

    case 'mdn': {
      // Web Docs Monolith Slab with proud stylized 'M' ribbon
      const backing = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.05, 0.18), obsidian);
      for (const [px, py, rot] of [
        [-0.28, 0, 0],
        [-0.12, 0.08, -0.45],
        [0.12, 0.08, 0.45],
        [0.28, 0, 0],
      ] as Array<[number, number, number]>) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.68, 0.26), accentMat);
        bar.position.set(px, py, 0);
        bar.rotation.z = rot;
        g.add(bar);
      }
      g.add(backing);
      break;
    }

    case 'odysseus': {
      // Fail-closed Vault Shield + Interlocking Lock Bar
      const vault = new THREE.Mesh(new THREE.OctahedronGeometry(0.54, 0), accentMat);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 8, 24), obsidian);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.22), brass);
      g.add(vault, collar, bar);
      break;
    }

    case 'stablyai': {
      // Sculpted Orca Dorsal Fin + Ocean Wave Crest
      const fin = new THREE.Shape();
      fin.moveTo(-0.46, -0.45);
      fin.quadraticCurveTo(-0.18, 0.25, 0.22, 0.66);
      fin.quadraticCurveTo(0.08, 0.06, 0.46, -0.45);
      fin.closePath();
      const finMesh = new THREE.Mesh(
        new THREE.ExtrudeGeometry(fin, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03 }),
        obsidian,
      );
      finMesh.position.z = -0.09;
      const wave = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.06, 8, 24, Math.PI), accentMat);
      wave.position.y = -0.35;
      g.add(finMesh, wave);
      break;
    }

    case 'openclaw': {
      // Twin curved robotic pincher claws
      for (const sx of [-1, 1]) {
        const claw = new THREE.Mesh(
          new THREE.TorusGeometry(0.46, 0.095, 10, 20, Math.PI * 1.15),
          accentMat,
        );
        claw.position.set(sx * 0.16, 0.05, 0);
        claw.rotation.z = sx === -1 ? 0.65 : Math.PI - 0.65;
        if (sx === 1) claw.scale.x = -1;
        g.add(claw);
      }
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), chrome);
      core.position.y = -0.34;
      g.add(core);
      break;
    }

    case 'openworker': {
      // Concentric Deep-Learning Neural Ring + Glowing Spark Core
      const outer = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.075, 10, 32), accentMat);
      const inner = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 8, 24), brass);
      inner.rotation.x = Math.PI / 3;
      const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.19, 0), accentMat);
      g.add(outer, inner, spark);
      break;
    }

    case 'mempalace': {
      // Miniature Knowledge-Graph Palace Columns + Lintel + Graph Triplet Nodes
      for (const sx of [-0.36, 0, 0.36]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.72, 10), chrome);
        col.position.set(sx, -0.08, 0);
        g.add(col);
      }
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.36, 4), accentMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 0.44;
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 0.46), obsidian);
      base.position.y = -0.48;
      g.add(roof, base);
      break;
    }

    case 'headroom': {
      // Compressed Token Stepped Pyramid Prism
      const pyr = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.85, 4), accentMat);
      pyr.rotation.y = Math.PI / 4;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.14, 0.75), chrome);
      cap.position.y = 0.48;
      g.add(pyr, cap);
      break;
    }

    case 'paperclipai': {
      // Continuous Looped Chrome Paperclip TubeGeometry
      const clipCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.22, -0.45, 0),
        new THREE.Vector3(-0.22, 0.42, 0),
        new THREE.Vector3(0.0, 0.62, 0),
        new THREE.Vector3(0.24, 0.42, 0),
        new THREE.Vector3(0.24, -0.48, 0),
        new THREE.Vector3(0.04, -0.62, 0),
        new THREE.Vector3(-0.12, -0.44, 0),
        new THREE.Vector3(-0.12, 0.25, 0),
        new THREE.Vector3(0.0, 0.36, 0),
        new THREE.Vector3(0.12, 0.25, 0),
        new THREE.Vector3(0.12, -0.25, 0),
      ]);
      const clipMesh = new THREE.Mesh(
        new THREE.TubeGeometry(clipCurve, 56, 0.065, 10, false),
        accentMat,
      );
      g.add(clipMesh);
      break;
    }

    case 'pycqa': {
      // Interlocking Dual-Helix Code Quality Rings
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.09, 10, 28), accentMat);
      r1.position.x = -0.18;
      r1.rotation.y = 0.55;
      const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.09, 10, 28), brass);
      r2.position.x = 0.18;
      r2.rotation.y = -0.55;
      g.add(r1, r2);
      break;
    }

    case 'stellarcanary': {
      // Sculpted 5-Pointed Star Emblem
      const star = new THREE.Shape();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const r = i % 2 === 0 ? 0.62 : 0.26;
        if (i === 0) star.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else star.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      star.closePath();
      const starMesh = new THREE.Mesh(
        new THREE.ExtrudeGeometry(star, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025 }),
        accentMat,
      );
      starMesh.position.z = -0.08;
      g.add(starMesh);
      break;
    }

    case 'tt-a1i': {
      // Architectural Solver Wireframe Lattice Cube
      const boxEdges = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.76, 0.76),
        new THREE.MeshStandardMaterial({ color: entry.accent, wireframe: true, emissive: entry.accent, emissiveIntensity: 0.7 }),
      );
      const innerNode = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), brass);
      g.add(boxEdges, innerNode);
      break;
    }

    default: {
      // bureado & chuckwondo: Dual Security Shield + Geo Polyhedron
      const gem = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), accentMat);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 8, 28), brass);
      halo.rotation.x = Math.PI / 3;
      g.add(gem, halo);
      break;
    }
  }
  return g;
}

/**
 * Builds one of the 16 radial Sculpted Organization Logo Monuments + integrated front Fingerprint Stone Pillar
 */
function buildRadialOrgSculptureMonument(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): { group: THREE.Group; animatedNodes: THREE.Object3D[]; hitTargets: THREE.Mesh[] } {
  const root = new THREE.Group();
  const group = new THREE.Group();
  group.position.set(entry.lx, 0.1, entry.lz);
  group.rotation.y = Math.atan2(-entry.lx, -entry.lz);

  const animatedNodes: THREE.Object3D[] = [];
  const hitTargets: THREE.Mesh[] = [];
  const accentMat = getAccentMat(textures, entry.accent, 0.78, 0.25, 0.2);

  // Turned 8-sided stepped basalt & brass podium
  const plinthA = new THREE.Mesh(new THREE.CylinderGeometry(1.04, 1.18, 0.24, 8), mats.obsidianSteelMat);
  plinthA.position.y = 0.12;
  plinthA.castShadow = true;
  plinthA.receiveShadow = true;

  const brassCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.94, 0.08, 8), mats.brassMat);
  brassCollar.position.y = 0.28;

  const pedestalShaft = new THREE.Mesh(new THREE.BoxGeometry(1.24, 1.72, 0.62), mats.obsidianSteelMat);
  pedestalShaft.position.y = 1.18;
  pedestalShaft.castShadow = true;

  const topCrown = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.14, 0.82), mats.brassMat);
  topCrown.position.y = 2.11;

  // Front crisp plaque board on the pedestal shaft
  const pMat = getOrgPlaqueMaterial(textures, entry);
  addFramedBoardToGroup(group, 1.12, 1.12, pMat, mats.brushedAluminumMat, 0, 1.24, 0.34, 0, false);

  // Bespoke animated 3D Brand-Logo Sculpture floating proudly on top of the stone crown
  const crest = buildOrgLogoSculpture(textures, mats, entry);
  crest.position.set(0, 3.05, 0);
  crest.userData.noMerge = true;
  animatedNodes.push(crest);

  // Glowing halo ring beneath crest
  const baseHalo = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.025, 8, 28), accentMat);
  baseHalo.rotation.x = Math.PI / 2;
  baseHalo.position.y = 2.22;

  group.add(plinthA, brassCollar, pedestalShaft, topCrown, baseHalo, crest);
  // Scale org-stele monument proudly inside its dedicated 17m x 15m section (stays well within r <= 1.55m)
  group.scale.setScalar(1.26);
  hitTargets.push(attachMonumentHitVolume(group, entry.id, 1.9, 4.1, 1.9, 2.05));
  root.add(group);

  // Interactive Fingerprint Verification Stone Pillar standing cleanly in front
  const fpPillar = buildFingerprintVerificationPillar(
    textures,
    mats,
    entry,
    entry.pillarLx,
    entry.pillarLz,
    entry.lx,
    entry.lz,
    0.94,
  );
  root.add(fpPillar.group);
  animatedNodes.push(...fpPillar.animatedNodes);
  hitTargets.push(fpPillar.hitTarget);

  return { group: root, animatedNodes, hitTargets };
}

/**
 * Secondary stone gallery walkways connecting all 21 individual sections cleanly across the 188m x 156m sanctuary
 */
function buildSecondaryGalleryPromenades(mats: PortfolioCampusMaterials): THREE.Group {
  const g = new THREE.Group();
  const walkY = 0.106;

  // North-South secondary gallery avenues (at lx = ±35.0 and lx = ±58.5)
  for (const gx of [-35.0, 35.0, -58.5, 58.5]) {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.022, 148.0),
      mats.sandstoneMat,
    );
    strip.position.set(gx, walkY, 0);
    strip.receiveShadow = true;
    g.add(strip);
  }

  // East-West secondary gallery avenues (at lz = ±30.5 and lz = ±51.5)
  for (const [gz, width] of [
    [-30.5, 3.8],
    [30.5, 3.8],
    [-51.5, 3.4],
    [51.5, 3.4],
  ] as Array<[number, number]>) {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(178.0, 0.024, width),
      mats.sandstoneMat,
    );
    strip.position.set(0, walkY + 0.002, gz);
    strip.receiveShadow = true;
    g.add(strip);
  }

  // Outer perimeter internal ring garden walkways (at lx = ±89.5 and lz = ±74.5 inside fence)
  for (const gx of [-89.5, 89.5]) {
    const ringNS = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.02, 150.0), mats.sandstoneMat);
    ringNS.position.set(gx, walkY, 0);
    ringNS.receiveShadow = true;
    g.add(ringNS);
  }

  return g;
}

/**
 * Architectural court dividers, stepped accent-trimmed courtyard pads, corner stone-and-brass parapet walls,
 * glowing corner lanterns, and dedicated overhead section nameplate gateways for each individual section.
 */
function buildIndividualSectionEnclosure(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
): THREE.Group {
  const g = new THREE.Group();
  const accentMat = getAccentMat(textures, entry.accent, 0.72, 0.25, 0.22);

  if (entry.kind === 'github-hub') {
    // Octagonal Sovereign Rotunda border ring around central (0,0) GitHub monument
    const rotundaPad = new THREE.Mesh(
      new THREE.CylinderGeometry(10.4, 10.6, 0.04, 16),
      mats.obsidianSteelMat,
    );
    rotundaPad.position.set(0, 0.115, 0);
    rotundaPad.receiveShadow = true;

    const ringBorder = new THREE.Mesh(
      new THREE.TorusGeometry(10.2, 0.09, 10, 48),
      accentMat,
    );
    ringBorder.rotation.x = Math.PI / 2;
    ringBorder.position.set(0, 0.145, 0);
    g.add(rotundaPad, ringBorder);

    // 8 Rotunda corner piers positioned cleanly between cardinal avenues
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const px = Math.cos(a) * 10.1;
      const pz = Math.sin(a) * 10.1;
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.35, 0.62), mats.obsidianSteelMat);
      pier.position.set(px, 0.78, pz);
      pier.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.14, 0.74), mats.brassMat);
      cap.position.set(px, 1.5, pz);
      const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), accentMat);
      lamp.position.set(px, 1.78, pz);
      g.add(pier, cap, lamp);
    }
    return g;
  }

  g.position.set(entry.lx, 0.1, entry.lz);
  const hx = entry.courtHalfX;
  const hz = entry.courtHalfZ;
  const isHero = entry.kind !== 'org-stele';
  const doorHalfX = isHero ? 3.6 : 2.8;
  const doorHalfZ = isHero ? 3.2 : 2.6;

  // 1. Stepped individual basalt floor deck + inner accent inlay seam
  const floorDeck = new THREE.Mesh(
    new THREE.BoxGeometry(hx * 2, 0.045, hz * 2),
    mats.obsidianSteelMat,
  );
  floorDeck.position.y = 0.022;
  floorDeck.receiveShadow = true;
  g.add(floorDeck);

  // Subtle brass outer trim strips along deck perimeter
  const nsTrimW = hx * 2 - 0.18;
  const ewTrimD = hz * 2 - 0.18;
  for (const sz of [-1, 1] as const) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(nsTrimW, 0.018, 0.12), accentMat);
    seam.position.set(0, 0.048, sz * (hz - 0.55));
    g.add(seam);
  }
  for (const sx of [-1, 1] as const) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.018, ewTrimD), accentMat);
    seam.position.set(sx * (hx - 0.55), 0.048, 0);
    g.add(seam);
  }

  // 2. Four Corner L-Shaped Granite & Champagne-Brass Parapet Walls (leaving 4 wide open portals)
  const armLenX = hx - doorHalfX;
  const armMidX = (doorHalfX + hx) * 0.5;
  const armLenZ = hz - doorHalfZ;
  const armMidZ = (doorHalfZ + hz) * 0.5;
  const wallH = isHero ? 0.88 : 0.72;

  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      // North/South parapet arm
      const wallNS = new THREE.Mesh(
        new THREE.BoxGeometry(armLenX + 0.16, wallH, 0.42),
        mats.obsidianSteelMat,
      );
      wallNS.position.set(sx * armMidX, wallH * 0.5 + 0.02, sz * hz);
      wallNS.castShadow = true;
      wallNS.receiveShadow = true;

      const capNS = new THREE.Mesh(
        new THREE.BoxGeometry(armLenX + 0.24, 0.09, 0.52),
        mats.brassMat,
      );
      capNS.position.set(sx * armMidX, wallH + 0.06, sz * hz);

      // East/West parapet arm
      const wallEW = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, wallH, armLenZ + 0.16),
        mats.obsidianSteelMat,
      );
      wallEW.position.set(sx * hx, wallH * 0.5 + 0.02, sz * armMidZ);
      wallEW.castShadow = true;
      wallEW.receiveShadow = true;

      const capEW = new THREE.Mesh(
        new THREE.BoxGeometry(0.52, 0.09, armLenZ + 0.24),
        mats.brassMat,
      );
      capEW.position.set(sx * hx, wallH + 0.06, sz * armMidZ);

      // Outer corner stone bastion pier with glowing section-colored crystal finial
      const cornerPier = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, wallH + 0.44, 0.76),
        mats.obsidianSteelMat,
      );
      cornerPier.position.set(sx * hx, (wallH + 0.44) * 0.5 + 0.02, sz * hz);
      cornerPier.castShadow = true;

      const cornerCap = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.12, 0.88), mats.brassMat);
      cornerCap.position.set(sx * hx, wallH + 0.52, sz * hz);

      const cornerLamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), accentMat);
      cornerLamp.position.set(sx * hx, wallH + 0.78, sz * hz);

      // Doorway jamb bollards marking open portal threshold
      const jambNS = new THREE.Mesh(
        new THREE.BoxGeometry(0.52, wallH + 0.24, 0.52),
        mats.brassMat,
      );
      jambNS.position.set(sx * doorHalfX, (wallH + 0.24) * 0.5 + 0.02, sz * hz);
      const jambOrb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), accentMat);
      jambOrb.position.set(sx * doorHalfX, wallH + 0.42, sz * hz);

      g.add(wallNS, capNS, wallEW, capEW, cornerPier, cornerCap, cornerLamp, jambNS, jambOrb);
    }
  }

  // 3. Dedicated Front Section Portal:
  // - Hero Courts use Twin Open Ceremonial Obelisks + Wing Court Signboards over the left & right parapet wings
  //   so the grand centerpiece sculpture & plaques stay 100% unblocked from the promenade!
  // - Organization Courts keep an elevated full-span Section Header Archway above the 4m org sculpture.
  const portalSideZ = entry.lz > 0 ? -1 : 1;
  const portalZ = portalSideZ * hz;
  const bannerMat = getSectionBannerMaterial(textures, entry);

  if (isHero) {
    const obeliskH = 4.65;
    for (const sx of [-1, 1] as const) {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.28, obeliskH, 12),
        mats.obsidianSteelMat,
      );
      col.position.set(sx * doorHalfX, obeliskH * 0.5 + 0.05, portalZ);
      col.castShadow = true;

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.2, 12), mats.brassMat);
      cap.position.set(sx * doorHalfX, obeliskH + 0.12, portalZ);

      const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), accentMat);
      beacon.position.set(sx * doorHalfX, obeliskH + 0.48, portalZ);

      g.add(col, cap, beacon);

      // Illuminated court nameplate resting cleanly on twin brass stanchions over each flanking parapet wing
      const signX = sx * armMidX;
      for (const legOff of [-1.45, 1.45] as const) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.68, 8), mats.brassMat);
        leg.position.set(signX + legOff, wallH + 0.36, portalZ);
        g.add(leg);
      }
      addFramedBoardToGroup(
        g,
        4.6,
        1.34,
        bannerMat,
        mats.brassMat,
        signX,
        wallH + 1.24,
        portalZ,
        portalSideZ > 0 ? 0 : Math.PI,
        true,
      );
    }

    // Flush illuminated threshold runner across open gateway bay
    const thresholdTrim = new THREE.Mesh(
      new THREE.BoxGeometry(doorHalfX * 2 - 0.3, 0.022, 0.28),
      accentMat,
    );
    thresholdTrim.position.set(0, 0.052, portalZ);
    g.add(thresholdTrim);
  } else {
    const archH = 3.75;
    const spanW = doorHalfX * 2;

    for (const sx of [-1, 1] as const) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.22, archH, 10),
        mats.obsidianSteelMat,
      );
      post.position.set(sx * doorHalfX, archH * 0.5 + 0.05, portalZ);
      post.castShadow = true;
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 10), mats.brassMat);
      collar.position.set(sx * doorHalfX, archH + 0.04, portalZ);
      const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), accentMat);
      finial.position.set(sx * doorHalfX, archH + 0.36, portalZ);
      g.add(post, collar, finial);
    }

    const headerBeam = new THREE.Mesh(
      new THREE.BoxGeometry(spanW + 0.65, 0.26, 0.42),
      mats.obsidianSteelMat,
    );
    headerBeam.position.set(0, archH + 0.08, portalZ);
    headerBeam.castShadow = true;
    const headerTrim = new THREE.Mesh(
      new THREE.BoxGeometry(spanW + 0.72, 0.08, 0.48),
      accentMat,
    );
    headerTrim.position.set(0, archH + 0.24, portalZ);
    g.add(headerBeam, headerTrim);

    addFramedBoardToGroup(
      g,
      4.6,
      1.32,
      bannerMat,
      mats.brassMat,
      0,
      archH + 1.32 * 0.5 + 0.34,
      portalZ,
      portalSideZ > 0 ? 0 : Math.PI,
      true,
    );
  }

  return g;
}

/**
 * Builds the entire Relocated & Expanded 188m x 156m Open Source Sanctuary:
 * - Central GitHub Sovereign Rotunda & Commit-DAG Constellation
 * - 4 Dedicated Corner Hero Sanctuary Courts (`code-charity`, `locvel`, `NandhaKishorM/laya`, `Meta`)
 * - 16 Individual Upstream Organization Courts + Arch Gateways + Interactive Fingerprint Stone Pillars
 */
export function buildOpenSourceCommonsMonuments(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
): OpenSourcePlazaBuilt {
  const group = new THREE.Group();
  const animatedNodes: THREE.Object3D[] = [];
  const hitTargets: THREE.Mesh[] = [];

  // Interconnecting secondary sandstone gallery avenues across the 188m x 156m park
  group.add(buildSecondaryGalleryPromenades(mats));

  // Individual bordered architectural section courts + gateways for all 21 monuments
  for (const entry of OPEN_SOURCE_MONUMENTS) {
    group.add(buildIndividualSectionEnclosure(textures, mats, entry));
  }

  const hub = OPEN_SOURCE_MONUMENTS_BY_ID['github-hub'];
  if (hub) {
    const built = buildCentralGitHubMonument(textures, mats, hub);
    group.add(built.group);
    animatedNodes.push(...built.animatedNodes);
    hitTargets.push(...built.hitTargets);
  }

  const codeCharity = OPEN_SOURCE_MONUMENTS_BY_ID['code-charity'];
  if (codeCharity) {
    const built = buildCodeCharityMonument(textures, mats, codeCharity);
    group.add(built.group);
    animatedNodes.push(...built.animatedNodes);
    hitTargets.push(...built.hitTargets);
  }

  const locvel = OPEN_SOURCE_MONUMENTS_BY_ID['locvel'];
  if (locvel) {
    const built = buildLocvelMonument(textures, mats, locvel);
    group.add(built.group);
    animatedNodes.push(...built.animatedNodes);
    hitTargets.push(...built.hitTargets);
  }

  const laya = OPEN_SOURCE_MONUMENTS_BY_ID['nandhakishorm'];
  if (laya) {
    const built = buildLayaNeuralRouterMonument(textures, mats, laya);
    group.add(built.group);
    animatedNodes.push(...built.animatedNodes);
    hitTargets.push(...built.hitTargets);
  }

  const meta = OPEN_SOURCE_MONUMENTS_BY_ID['meta'];
  if (meta) {
    const built = buildMetaInfinityMonument(textures, mats, meta);
    group.add(built.group);
    animatedNodes.push(...built.animatedNodes);
    hitTargets.push(...built.hitTargets);
  }

  for (const entry of OPEN_SOURCE_MONUMENTS) {
    if (entry.kind !== 'org-stele') continue;
    const built = buildRadialOrgSculptureMonument(textures, mats, entry);
    group.add(built.group);
    animatedNodes.push(...built.animatedNodes);
    hitTargets.push(...built.hitTargets);
  }

  return { group, animatedNodes, hitTargets };
}
