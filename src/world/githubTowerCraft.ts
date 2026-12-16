import * as THREE from 'three';
import { OPEN_SOURCE_SNAPSHOT, OpenSourceMonumentEntry } from '../data/openSourceData';
import { makeHeadlessSafeCanvas as makeCanvas } from './canvasCraft';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { PortfolioCampusMaterials } from './portfolioCampusTextures';
import { ProceduralTextureSet } from './proceduralTextures';

export interface GitHubTowerSharedHelpers {
  getAccentMat: (
    textures: ProceduralTextureSet,
    hex: string,
    emissiveIntensity?: number,
    metalness?: number,
    roughness?: number,
  ) => THREE.MeshStandardMaterial;
  getPolishedBrassMat: (textures: ProceduralTextureSet) => THREE.MeshStandardMaterial;
  getHonedBasaltMat: (textures: ProceduralTextureSet) => THREE.MeshStandardMaterial;
  getCharcoalObsidianMat: (textures: ProceduralTextureSet) => THREE.MeshStandardMaterial;
  getMuseumGlassMat: (textures: ProceduralTextureSet, tintHex?: number) => THREE.MeshPhysicalMaterial;
  addShiningCrystalCore: (
    parent: THREE.Object3D,
    textures: ProceduralTextureSet,
    accentHex: string,
    radius: number,
    scaleX: number,
    scaleY: number,
    scaleZ: number,
    yOffset?: number,
  ) => THREE.Group;
  addBeaconLightAnchor: (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    colorHex: string | number,
    distance: number,
    intensityScale: number,
  ) => THREE.Object3D;
  buildCagedCrystalLantern: (
    textures: ProceduralTextureSet,
    mats: PortfolioCampusMaterials,
    accentMat: THREE.Material,
    scale?: number,
    withGlass?: boolean,
    withPointLight?: boolean,
    metalOverride?: THREE.Material,
    darkOverride?: THREE.Material,
    gentleCrystal?: boolean,
  ) => THREE.Group;
  addDetailedStanchionRing: (
    parent: THREE.Group,
    textures: ProceduralTextureSet,
    mats: PortfolioCampusMaterials,
    positions: Array<{ x: number; z: number; accentMat: THREE.Material }>,
    baseY: number,
    closedLoop?: boolean,
    metalOverride?: THREE.Material,
    darkOverride?: THREE.Material,
    gentleCrystal?: boolean,
  ) => void;
  addFramedBoardToGroup: (
    parent: THREE.Group,
    w: number,
    h: number,
    boardMat: THREE.Material,
    frameMat: THREE.Material,
    x: number,
    y: number,
    z: number,
    rotY?: number,
    doubleSided?: boolean,
    textures?: ProceduralTextureSet,
  ) => THREE.Group;
  attachMonumentHitVolume: (
    parent: THREE.Group,
    entryId: string,
    w: number,
    h: number,
    d: number,
    centerY: number,
  ) => THREE.Mesh;
  buildFingerprintVerificationPillar: (
    textures: ProceduralTextureSet,
    mats: PortfolioCampusMaterials,
    entry: OpenSourceMonumentEntry,
    lx: number,
    lz: number,
    lookAtLx: number,
    lookAtLz: number,
    scale?: number,
  ) => { group: THREE.Group; animatedNodes: THREE.Object3D[]; hitTarget: THREE.Mesh };
  drawRoundedPanel: (
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    topHex: string,
    botHex: string,
    borderHex: string,
  ) => void;
  fitCenterText: (
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    maxW: number,
    fontFamily: string,
    startPx: number,
    weight?: string,
  ) => void;
}

/**
 * Draws the exact official GitHub Octocat Invertocat circle emblem onto a 2D Canvas.
 */
export function drawGitHubOctocatLogo2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  bgHex = '#070b12',
  catHex = '#ffffff',
  ringHex = '#10b981',
): void {
  const R = radius;
  ctx.save();

  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fillStyle = bgHex;
  ctx.fill();

  if (ringHex) {
    ctx.strokeStyle = ringHex;
    ctx.lineWidth = Math.max(2, R * 0.055);
    ctx.stroke();
  }

  ctx.fillStyle = catHex;
  ctx.beginPath();
  ctx.moveTo(cx + 0.242 * R, cy + 0.970 * R);
  ctx.bezierCurveTo(cx + 0.246 * R, cy + 0.78 * R, cx + 0.246 * R, cy + 0.58 * R, cx + 0.205 * R, cy + 0.455 * R);
  ctx.bezierCurveTo(cx + 0.49 * R, cy + 0.425 * R, cx + 0.72 * R, cy + 0.24 * R, cx + 0.72 * R, cy - 0.045 * R);
  ctx.bezierCurveTo(cx + 0.72 * R, cy - 0.21 * R, cx + 0.66 * R, cy - 0.34 * R, cx + 0.56 * R, cy - 0.415 * R);
  ctx.bezierCurveTo(cx + 0.585 * R, cy - 0.525 * R, cx + 0.575 * R, cy - 0.615 * R, cx + 0.545 * R, cy - 0.665 * R);
  ctx.bezierCurveTo(cx + 0.44 * R, cy - 0.660 * R, cx + 0.315 * R, cy - 0.595 * R, cx + 0.215 * R, cy - 0.515 * R);
  ctx.bezierCurveTo(cx + 0.08 * R, cy - 0.548 * R, cx - 0.08 * R, cy - 0.548 * R, cx - 0.215 * R, cy - 0.515 * R);
  ctx.bezierCurveTo(cx - 0.315 * R, cy - 0.595 * R, cx - 0.44 * R, cy - 0.660 * R, cx - 0.545 * R, cy - 0.665 * R);
  ctx.bezierCurveTo(cx - 0.575 * R, cy - 0.615 * R, cx - 0.585 * R, cy - 0.525 * R, cx - 0.56 * R, cy - 0.415 * R);
  ctx.bezierCurveTo(cx - 0.66 * R, cy - 0.34 * R, cx - 0.72 * R, cy - 0.21 * R, cx - 0.72 * R, cy - 0.045 * R);
  ctx.bezierCurveTo(cx - 0.72 * R, cy + 0.24 * R, cx - 0.49 * R, cy + 0.425 * R, cx - 0.205 * R, cy + 0.455 * R);
  ctx.bezierCurveTo(cx - 0.228 * R, cy + 0.505 * R, cx - 0.240 * R, cy + 0.555 * R, cx - 0.242 * R, cy + 0.605 * R);
  ctx.bezierCurveTo(cx - 0.37 * R, cy + 0.615 * R, cx - 0.49 * R, cy + 0.535 * R, cx - 0.585 * R, cy + 0.445 * R);
  ctx.bezierCurveTo(cx - 0.645 * R, cy + 0.390 * R, cx - 0.705 * R, cy + 0.385 * R, cx - 0.745 * R, cy + 0.415 * R);
  ctx.bezierCurveTo(cx - 0.768 * R, cy + 0.432 * R, cx - 0.758 * R, cy + 0.468 * R, cx - 0.725 * R, cy + 0.492 * R);
  ctx.bezierCurveTo(cx - 0.625 * R, cy + 0.565 * R, cx - 0.545 * R, cy + 0.715 * R, cx - 0.395 * R, cy + 0.745 * R);
  ctx.bezierCurveTo(cx - 0.325 * R, cy + 0.758 * R, cx - 0.275 * R, cy + 0.742 * R, cx - 0.244 * R, cy + 0.715 * R);
  ctx.lineTo(cx - 0.242 * R, cy + 0.970 * R);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/**
 * Exact 3D THREE.Shape of the official GitHub Octocat Invertocat silhouette (+Y up, scaled by R).
 */
function createGitHubOctocatShape(R: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0.242 * R, -0.970 * R);
  s.bezierCurveTo(0.246 * R, -0.78 * R, 0.246 * R, -0.58 * R, 0.205 * R, -0.455 * R);
  s.bezierCurveTo(0.49 * R, -0.425 * R, 0.72 * R, -0.24 * R, 0.72 * R, 0.045 * R);
  s.bezierCurveTo(0.72 * R, 0.21 * R, 0.66 * R, 0.34 * R, 0.56 * R, 0.415 * R);
  s.bezierCurveTo(0.585 * R, 0.525 * R, 0.575 * R, 0.615 * R, 0.545 * R, 0.665 * R);
  s.bezierCurveTo(0.44 * R, 0.660 * R, 0.315 * R, 0.595 * R, 0.215 * R, 0.515 * R);
  s.bezierCurveTo(0.08 * R, 0.548 * R, -0.08 * R, 0.548 * R, -0.215 * R, 0.515 * R);
  s.bezierCurveTo(-0.315 * R, 0.595 * R, -0.44 * R, 0.660 * R, -0.545 * R, 0.665 * R);
  s.bezierCurveTo(-0.575 * R, 0.615 * R, -0.585 * R, 0.525 * R, -0.56 * R, 0.415 * R);
  s.bezierCurveTo(-0.66 * R, 0.34 * R, -0.72 * R, 0.21 * R, -0.72 * R, 0.045 * R);
  s.bezierCurveTo(-0.72 * R, -0.24 * R, -0.49 * R, -0.425 * R, -0.205 * R, -0.455 * R);
  s.bezierCurveTo(-0.228 * R, -0.505 * R, -0.240 * R, -0.555 * R, -0.242 * R, -0.605 * R);
  s.bezierCurveTo(-0.37 * R, -0.615 * R, -0.49 * R, -0.535 * R, -0.585 * R, -0.445 * R);
  s.bezierCurveTo(-0.645 * R, -0.390 * R, -0.705 * R, -0.385 * R, -0.745 * R, -0.415 * R);
  s.bezierCurveTo(-0.768 * R, -0.432 * R, -0.758 * R, -0.468 * R, -0.725 * R, -0.492 * R);
  s.bezierCurveTo(-0.625 * R, -0.565 * R, -0.545 * R, -0.715 * R, -0.395 * R, -0.745 * R);
  s.bezierCurveTo(-0.325 * R, -0.758 * R, -0.275 * R, -0.742 * R, -0.244 * R, -0.715 * R);
  s.lineTo(-0.242 * R, -0.970 * R);
  s.quadraticCurveTo(0, -1.002 * R, 0.242 * R, -0.970 * R);
  s.closePath();
  return s;
}

/**
 * Outer notched C-ring bezel matching the official GitHub circular badge where the Octocat torso exits cleanly at the bottom.
 */
function createNotchedCircleBezelShape(outerR: number, innerR: number): THREE.Shape {
  const stemHalfAngle = Math.asin(0.246);
  const startA = -Math.PI / 2 + stemHalfAngle;
  const endA = Math.PI * 1.5 - stemHalfAngle;
  const s = new THREE.Shape();
  s.absarc(0, 0, outerR, startA, endA, false);
  s.absarc(0, 0, innerR, endA, startA, true);
  s.closePath();
  return s;
}

function getPearlPlatinumOctocatMat(textures: ProceduralTextureSet): THREE.MeshPhysicalMaterial {
  return getCachedMaterial(textures, 'oss-github-pearl-platinum-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xf4f7fb,
      emissive: new THREE.Color(0xcffafe),
      emissiveIntensity: 0.24,
      roughness: 0.16,
      metalness: 0.34,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
    }),
  );
}

function getObsidianFieldMat(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  const tex = getCachedTexture('oss-github-dial-field-v1', () => {
    const [c, ctx] = makeCanvas(1024, 1024);
    const cx = 512;
    const cy = 512;

    const bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, 500);
    bg.addColorStop(0, '#0f1b2b');
    bg.addColorStop(0.58, '#080e17');
    bg.addColorStop(1, '#04070c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 1024);

    for (let r = 120; r <= 470; r += 58) {
      ctx.strokeStyle = r % 116 === 0 ? 'rgba(16, 185, 129, 0.28)' : 'rgba(34, 211, 238, 0.16)';
      ctx.lineWidth = r % 116 === 0 ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (let i = 0; i < 72; i++) {
      const ang = (i / 72) * Math.PI * 2;
      const isMajor = i % 6 === 0;
      const r0 = isMajor ? 430 : 454;
      const r1 = 482;
      ctx.strokeStyle = isMajor ? 'rgba(16, 185, 129, 0.68)' : 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = isMajor ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(34, 211, 238, 0.18)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + 0.12;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 180, cy + Math.sin(a) * 180);
      ctx.lineTo(cx + Math.cos(a) * 410, cy + Math.sin(a) * 410);
      ctx.stroke();
    }

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  });

  return getCachedMaterial(textures, 'oss-github-dial-field-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0x10b981),
      emissiveMap: tex,
      emissiveIntensity: 0.38,
      roughness: 0.34,
      metalness: 0.52,
    }),
  );
}

function getTelemetryGrilleMat(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  const tex = getCachedTexture('oss-github-telemetry-grille-v1', () => {
    const [c, ctx] = makeCanvas(512, 256);
    ctx.fillStyle = '#060c14';
    ctx.fillRect(0, 0, 512, 256);

    const cols = 24;
    const rows = 10;
    const cw = (512 - 32) / cols;
    const ch = (256 - 24) / rows;
    for (let x = 0; x < cols; x++) {
      for (let y = 0; y < rows; y++) {
        const hash = ((x * 73 + y * 37) % 19) / 19;
        if (hash > 0.72) ctx.fillStyle = '#10b981';
        else if (hash > 0.48) ctx.fillStyle = '#22d3ee';
        else if (hash > 0.28) ctx.fillStyle = '#065f46';
        else ctx.fillStyle = '#0f172a';
        ctx.fillRect(16 + x * cw + 2, 12 + y * ch + 2, cw - 4, ch - 4);
      }
    }

    ctx.strokeStyle = 'rgba(216, 170, 82, 0.55)';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 504, 248);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  });

  return getCachedMaterial(textures, 'oss-github-telemetry-grille-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.55,
      roughness: 0.28,
      metalness: 0.45,
    }),
  );
}

function getGitHubTowerPlaqueMaterial(
  textures: ProceduralTextureSet,
  helpers: GitHubTowerSharedHelpers,
): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'oss-github-tower-ledger-plaque-v3', () => {
    const [c, ctx] = makeCanvas(1280, 640);
    helpers.drawRoundedPanel(ctx, 1280, 640, '#091522', '#040911', '#10b981');

    drawGitHubOctocatLogo2D(ctx, 134, 152, 74, '#050910', '#ffffff', '#10b981');
    drawGitHubOctocatLogo2D(ctx, 1146, 152, 74, '#050910', '#ffffff', '#22d3ee');

    ctx.textAlign = 'center';
    ctx.fillStyle = '#10b981';
    helpers.fitCenterText(
      ctx,
      `GITHUB SOVEREIGN SPIRE · @${OPEN_SOURCE_SNAPSHOT.login.toUpperCase()} · ${OPEN_SOURCE_SNAPSHOT.snapshotLabel.toUpperCase()}`,
      640,
      92,
      780,
      'monospace',
      24,
      'bold',
    );

    ctx.fillStyle = '#ffffff';
    helpers.fitCenterText(ctx, '434 Merged PRs · 400 External', 640, 186, 780, 'Georgia, serif', 56, 'bold');

    ctx.fillStyle = '#38bdf8';
    helpers.fitCenterText(
      ctx,
      '32 External Repos · 21 Owners · +57,873 / −4,536 Lines · 1,321 Files',
      640,
      276,
      1140,
      'monospace',
      28,
      'bold',
    );

    ctx.fillStyle = '#e2e8f0';
    helpers.fitCenterText(
      ctx,
      '2,038 Contributions (12M) · code-charity Member · locvel Admin · NandhaKishorM/laya (322)',
      640,
      344,
      1140,
      'sans-serif',
      25,
      'normal',
    );

    const months = OPEN_SOURCE_SNAPSHOT.byMonth;
    const barBaseY = 502;
    const maxVal = 265;
    const slotW = 240;
    const startX = 640 - slotW * 1.5;
    for (let i = 0; i < months.length; i++) {
      const m = months[i];
      const bx = startX + i * slotW;
      const barW = 140;
      const barH = Math.max(12, Math.round((m.merged / maxVal) * 84));
      ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
      ctx.fillRect(bx - barW * 0.5, barBaseY - 90, barW, 90);
      const grad = ctx.createLinearGradient(0, barBaseY - barH, 0, barBaseY);
      grad.addColorStop(0, '#34d399');
      grad.addColorStop(1, '#059669');
      ctx.fillStyle = grad;
      ctx.fillRect(bx - barW * 0.5, barBaseY - barH, barW, barH);
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx - barW * 0.5, barBaseY - 90, barW, 90);

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 20px monospace';
      ctx.fillText(`${m.month}: ${m.merged}`, bx, barBaseY + 30);
    }

    ctx.fillStyle = '#34d399';
    helpers.fitCenterText(
      ctx,
      'CLICK TOWER OR TOUCH FINGERPRINT STONE TO INSPECT MERGED PR LEDGER',
      640,
      592,
      1140,
      'monospace',
      21,
      'bold',
    );

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity: 0.44,
      roughness: 0.30,
      metalness: 0.25,
    });
  });
}

/**
 * Builds a precision, richly beveled 3D Sculpted GitHub Octocat Crest Medallion
 * matching the official attached Octocat Invertocat silhouette on both front & back faces.
 */
export function buildDetailedGitHubOctocatCrest3D(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  helpers: GitHubTowerSharedHelpers,
  radius: number,
  options: {
    withGearTeeth?: boolean;
    withCardinalBrackets?: boolean;
    withCircuitOverlay?: boolean;
  } = {},
): THREE.Group {
  const crest = new THREE.Group();
  const emeraldMat = helpers.getAccentMat(textures, '#10b981', 0.92, 0.22, 0.18);
  const cyanMat = helpers.getAccentMat(textures, '#22d3ee', 0.88, 0.22, 0.18);
  const brassMat = helpers.getPolishedBrassMat(textures);
  const obsidianMat = helpers.getHonedBasaltMat(textures);
  const pearlMat = getPearlPlatinumOctocatMat(textures);
  const dialFieldMat = getObsidianFieldMat(textures);

  const discDepth = radius * 0.11;

  const fieldDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.94, radius * 0.94, discDepth, 48),
    dialFieldMat,
  );
  fieldDisc.rotation.x = Math.PI / 2;
  fieldDisc.castShadow = true;
  crest.add(fieldDisc);

  const outerTitaniumRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 1.01, radius * 0.068, 16, 56),
    mats.brushedAluminumMat,
  );
  const brassChannelRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.955, radius * 0.026, 12, 56),
    brassMat,
  );
  const emeraldCircuitRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.918, radius * 0.020, 10, 56),
    emeraldMat,
  );
  crest.add(outerTitaniumRing, brassChannelRing, emeraldCircuitRing);

  const notchedOuterGeo = new THREE.ExtrudeGeometry(
    createNotchedCircleBezelShape(radius * 0.96, radius * 0.865),
    {
      depth: discDepth * 0.42,
      bevelEnabled: true,
      bevelThickness: radius * 0.012,
      bevelSize: radius * 0.010,
      bevelSegments: 2,
      curveSegments: 36,
    },
  );
  for (const sz of [-1, 1] as const) {
    const lip = new THREE.Mesh(notchedOuterGeo, obsidianMat);
    lip.position.z = sz * (discDepth * 0.46);
    if (sz < 0) lip.rotation.y = Math.PI;
    crest.add(lip);
  }

  const catShape = createGitHubOctocatShape(radius * 0.925);
  const catGeo = new THREE.ExtrudeGeometry(catShape, {
    depth: radius * 0.082,
    bevelEnabled: true,
    bevelThickness: radius * 0.022,
    bevelSize: radius * 0.018,
    bevelSegments: 3,
    curveSegments: 28,
  });

  const haloShape = createGitHubOctocatShape(radius * 0.955);
  const haloGeo = new THREE.ExtrudeGeometry(haloShape, {
    depth: radius * 0.035,
    bevelEnabled: false,
    curveSegments: 24,
  });

  for (const sz of [-1, 1] as const) {
    const haloMesh = new THREE.Mesh(haloGeo, emeraldMat);
    haloMesh.position.z = sz * (discDepth * 0.50);
    if (sz < 0) haloMesh.rotation.y = Math.PI;
    crest.add(haloMesh);

    const catMesh = new THREE.Mesh(catGeo, pearlMat);
    catMesh.position.z = sz * (discDepth * 0.54);
    if (sz < 0) catMesh.rotation.y = Math.PI;
    catMesh.castShadow = true;
    crest.add(catMesh);
  }

  if (options.withGearTeeth) {
    const toothCount = 24;
    const toothGeo = new THREE.BoxGeometry(radius * 0.075, radius * 0.095, radius * 0.14);
    const rivetGeo = new THREE.CylinderGeometry(radius * 0.022, radius * 0.022, radius * 0.16, 8);
    for (let i = 0; i < toothCount; i++) {
      const ang = (i / toothCount) * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);

      const tooth = new THREE.Mesh(toothGeo, i % 3 === 0 ? brassMat : obsidianMat);
      tooth.position.set(ca * radius * 1.075, sa * radius * 1.075, 0);
      tooth.rotation.z = ang - Math.PI / 2;
      crest.add(tooth);

      const rivet = new THREE.Mesh(rivetGeo, i % 2 === 0 ? cyanMat : brassMat);
      rivet.rotation.x = Math.PI / 2;
      rivet.position.set(ca * radius * 0.955, sa * radius * 0.955, 0);
      crest.add(rivet);
    }
  }

  if (options.withCardinalBrackets) {
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      const clamp = new THREE.Group();
      clamp.rotation.z = ang;
      const yoke = new THREE.Mesh(
        new THREE.BoxGeometry(radius * 0.16, radius * 0.22, radius * 0.24),
        brassMat,
      );
      yoke.position.y = radius * 1.06;
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(radius * 0.065, 0),
        i % 2 === 0 ? emeraldMat : cyanMat,
      );
      gem.position.y = radius * 1.20;
      clamp.add(yoke, gem);
      crest.add(clamp);
    }
  }

  if (options.withCircuitOverlay) {
    for (const sz of [-1, 1] as const) {
      const zFace = sz * (discDepth * 0.54 + radius * 0.106);
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(radius * 0.18, radius * 0.022, radius * 0.015),
        cyanMat,
      );
      bar.position.set(0, -radius * 0.78, zFace);
      const node = new THREE.Mesh(
        new THREE.OctahedronGeometry(radius * 0.035, 0),
        emeraldMat,
      );
      node.position.set(0, -radius * 0.68, zFace);
      crest.add(bar, node);
    }
  }

  return crest;
}

function addContributionGraphFrieze(
  parent: THREE.Group,
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  helpers: GitHubTowerSharedHelpers,
  radius: number,
  baseY: number,
): void {
  const emeraldBright = helpers.getAccentMat(textures, '#34d399', 0.95, 0.2, 0.18);
  const emeraldMid = helpers.getAccentMat(textures, '#10b981', 0.72, 0.25, 0.22);
  const tealDeep = helpers.getAccentMat(textures, '#0d9488', 0.52, 0.3, 0.26);
  const cyanPeak = helpers.getAccentMat(textures, '#22d3ee', 1.05, 0.2, 0.16);
  const brass = helpers.getPolishedBrassMat(textures);

  const barHeights = [0.22, 0.44, 0.31, 0.62, 0.52, 0.38, 0.19];

  for (let face = 0; face < 8; face++) {
    const faceAng = (face / 8) * Math.PI * 2;
    const faceGrp = new THREE.Group();
    faceGrp.rotation.y = faceAng;

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(1.96, 0.76, 0.12),
      mats.obsidianSteelMat,
    );
    frame.position.set(0, baseY + 0.38, radius);
    faceGrp.add(frame);

    const topTrim = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.045, 0.16), brass);
    topTrim.position.set(0, baseY + 0.76, radius);
    const botTrim = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.045, 0.16), brass);
    botTrim.position.set(0, baseY + 0.02, radius);
    faceGrp.add(topTrim, botTrim);

    for (let b = 0; b < 7; b++) {
      const h = barHeights[(b + face * 2) % barHeights.length];
      const x = -0.72 + b * 0.24;
      const mat =
        h > 0.55 ? cyanPeak : h > 0.40 ? emeraldBright : h > 0.28 ? emeraldMid : tealDeep;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.15, h, 0.09), mat);
      bar.position.set(x, baseY + 0.05 + h * 0.5, radius + 0.055);
      faceGrp.add(bar);
    }

    parent.add(faceGrp);
  }
}

function buildCommitVaultGallery(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  helpers: GitHubTowerSharedHelpers,
  y: number,
  outerR: number,
  phaseOffset: number,
  speedDir: number,
): THREE.Group {
  const gallery = new THREE.Group();
  gallery.position.y = y;
  gallery.userData.noMerge = true;
  gallery.userData.noSpin = true;

  const brass = helpers.getPolishedBrassMat(textures);
  const emeraldMat = helpers.getAccentMat(textures, '#10b981', 0.9, 0.22, 0.18);
  const cyanMat = helpers.getAccentMat(textures, '#22d3ee', 0.9, 0.22, 0.18);
  const glassMat = helpers.getMuseumGlassMat(textures, 0xa7f3d0);

  const lowerRing = new THREE.Mesh(new THREE.TorusGeometry(outerR, 0.055, 10, 32), brass);
  lowerRing.rotation.x = Math.PI / 2;
  lowerRing.position.y = -0.45;
  const upperRing = new THREE.Mesh(new THREE.TorusGeometry(outerR, 0.055, 10, 32), brass);
  upperRing.rotation.x = Math.PI / 2;
  upperRing.position.y = 0.45;

  const glassWall = new THREE.Mesh(
    new THREE.CylinderGeometry(outerR * 0.94, outerR * 0.94, 0.86, 24, 1, true),
    glassMat,
  );
  glassWall.renderOrder = 2;

  for (let m = 0; m < 8; m++) {
    const a = (m / 8) * Math.PI * 2;
    const mullion = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.92, 6),
      mats.brushedAluminumMat,
    );
    mullion.position.set(Math.cos(a) * outerR, 0, Math.sin(a) * outerR);
    gallery.add(mullion);
  }
  gallery.add(lowerRing, upperRing, glassWall);

  const rotor = new THREE.Group();
  const rotorRing = new THREE.Mesh(new THREE.TorusGeometry(outerR * 0.78, 0.032, 8, 28), cyanMat);
  rotorRing.rotation.x = Math.PI / 2;
  rotor.add(rotorRing);

  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const prism = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 0),
      k % 2 === 0 ? emeraldMat : cyanMat,
    );
    prism.scale.set(0.8, 1.5, 0.8);
    prism.position.set(Math.cos(a) * outerR * 0.78, 0, Math.sin(a) * outerR * 0.78);
    rotor.add(prism);
  }
  gallery.add(rotor);

  gallery.userData.onEnvironmentUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed || 0;
    rotor.rotation.y = t * 0.55 * speedDir + phaseOffset;
  };

  return gallery;
}

/**
 * CENTRAL MONUMENT (0, 0): Colossal 37-Meter GitHub Sovereign Cathedral Tower & Octocat Crown
 */
export function buildCentralGitHubMonument(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  entry: OpenSourceMonumentEntry,
  helpers: GitHubTowerSharedHelpers,
): { group: THREE.Group; animatedNodes: THREE.Object3D[]; hitTargets: THREE.Mesh[] } {
  const group = new THREE.Group();
  const animatedNodes: THREE.Object3D[] = [];
  const hitTargets: THREE.Mesh[] = [];

  const emeraldMat = helpers.getAccentMat(textures, '#10b981', 0.90, 0.22, 0.2);
  const cyanMat = helpers.getAccentMat(textures, '#22d3ee', 0.90, 0.22, 0.2);
  const brassMat = helpers.getPolishedBrassMat(textures);
  const basaltMat = helpers.getHonedBasaltMat(textures);
  const obsidianMat = helpers.getCharcoalObsidianMat(textures);
  const telemetryMat = getTelemetryGrilleMat(textures);

  // SUBSYSTEM 1: Multi-Tier Sovereign Octagonal Observatory Plinth (y = 0.1..2.1m)
  const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(4.38, 4.62, 0.24, 8), basaltMat);
  tier1.position.y = 0.22;
  tier1.castShadow = true;
  tier1.receiveShadow = true;

  const seam1 = new THREE.Mesh(new THREE.CylinderGeometry(4.02, 4.08, 0.06, 8), emeraldMat);
  seam1.position.y = 0.36;

  const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(3.68, 3.92, 0.36, 8), mats.sandstoneMat);
  tier2.position.y = 0.57;
  tier2.castShadow = true;
  tier2.receiveShadow = true;

  const seam2 = new THREE.Mesh(new THREE.CylinderGeometry(3.16, 3.22, 0.055, 8), cyanMat);
  seam2.position.y = 0.77;

  const tier3 = new THREE.Mesh(new THREE.CylinderGeometry(2.88, 3.08, 0.38, 8), basaltMat);
  tier3.position.y = 0.98;
  tier3.castShadow = true;
  tier3.receiveShadow = true;

  const tier4 = new THREE.Mesh(new THREE.CylinderGeometry(2.22, 2.42, 0.34, 8), obsidianMat);
  tier4.position.y = 1.34;
  tier4.castShadow = true;

  const altarBrassCap = new THREE.Mesh(new THREE.CylinderGeometry(2.28, 2.24, 0.08, 8), brassMat);
  altarBrassCap.position.y = 1.54;

  group.add(tier1, seam1, tier2, seam2, tier3, tier4, altarBrassCap);

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.62, 1.15), basaltMat);
    shoe.position.set(ca * 3.12, 0.78, sa * 3.12);
    shoe.rotation.y = -ang + Math.PI / 2;
    shoe.castShadow = true;

    const shoeCap = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.08, 1.22), brassMat);
    shoeCap.position.set(ca * 3.12, 1.12, sa * 3.12);
    shoeCap.rotation.y = -ang + Math.PI / 2;

    const lantern = helpers.buildCagedCrystalLantern(
      textures,
      mats,
      i % 2 === 0 ? emeraldMat : cyanMat,
      0.86,
      true,
      false,
    );
    lantern.position.set(ca * 3.36, 1.16, sa * 3.36);

    group.add(shoe, shoeCap, lantern);
  }

  addContributionGraphFrieze(group, textures, mats, helpers, 2.78, 0.78);

  const bollardR = 4.05;
  const hubStanchions: Array<{ x: number; z: number; accentMat: THREE.Material }> = [];
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    hubStanchions.push({
      x: Math.cos(ang) * bollardR,
      z: Math.sin(ang) * bollardR,
      accentMat: i % 2 === 0 ? emeraldMat : cyanMat,
    });
  }
  helpers.addDetailedStanchionRing(group, textures, mats, hubStanchions, 0.34, true);

  const ledgerMat = getGitHubTowerPlaqueMaterial(textures, helpers);
  for (const [px, pz, rotY] of [
    [-2.92, 0, -Math.PI / 2],
    [2.92, 0, Math.PI / 2],
    [0, -2.92, Math.PI],
    [0, 2.92, 0],
  ] as Array<[number, number, number]>) {
    const easelGrp = new THREE.Group();
    easelGrp.position.set(px, 0, pz);
    easelGrp.rotation.y = rotY;
    for (const sx of [-1.25, 1.25] as const) {
      const legFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.08, 12), brassMat);
      legFoot.position.set(sx, 1.20, 0);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.85, 12), brassMat);
      leg.position.set(sx, 1.62, 0);
      easelGrp.add(legFoot, leg);
    }
    helpers.addFramedBoardToGroup(easelGrp, 3.9, 1.95, ledgerMat, brassMat, 0, 2.75, 0, 0, true, textures);
    const lampHood = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.07, 0.28), brassMat);
    lampHood.position.set(0, 3.88, 0);
    const lampStrip = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.03, 0.14), cyanMat);
    lampStrip.position.set(0, 3.84, 0);
    easelGrp.add(lampHood, lampStrip);
    group.add(easelGrp);
  }

  // SUBSYSTEM 2: Cathedral Exoskeleton Nave & Double-Helix Git Core (y = 1.5..14.0m)
  const coreColumn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 1.02, 12.6, 8),
    basaltMat,
  );
  coreColumn.position.y = 7.8;
  coreColumn.castShadow = true;
  coreColumn.receiveShadow = true;
  group.add(coreColumn);

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const fiberCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 1.04, 1.6, sa * 1.04),
      new THREE.Vector3(ca * 0.88, 7.8, sa * 0.88),
      new THREE.Vector3(ca * 0.74, 13.9, sa * 0.74),
    ]);
    const fiber = new THREE.Mesh(
      new THREE.TubeGeometry(fiberCurve, 20, 0.038, 6, false),
      i % 2 === 0 ? emeraldMat : cyanMat,
    );
    group.add(fiber);
  }

  for (const [cy, cr] of [
    [3.5, 1.12],
    [6.1, 1.04],
    [8.7, 0.96],
    [11.3, 0.88],
    [13.6, 0.84],
  ] as Array<[number, number]>) {
    const collar = new THREE.Mesh(new THREE.TorusGeometry(cr, 0.075, 10, 24), brassMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = cy;
    group.add(collar);
    for (let r = 0; r < 12; r++) {
      const ra = (r / 12) * Math.PI * 2;
      const stud = new THREE.Mesh(
        new THREE.CylinderGeometry(0.038, 0.038, 0.08, 6),
        mats.brushedAluminumMat,
      );
      stud.rotation.z = Math.PI / 2;
      stud.rotation.y = -ra;
      stud.position.set(Math.cos(ra) * (cr + 0.06), cy, Math.sin(ra) * (cr + 0.06));
      group.add(stud);
    }
  }

  const vaultSpecs: Array<[number, number, number, number]> = [
    [4.8, 1.48, 0.0, 1],
    [7.4, 1.40, 1.1, -1],
    [10.0, 1.32, 2.2, 1],
    [12.5, 1.24, 3.3, -1],
  ];
  for (const [vy, vr, phase, dir] of vaultSpecs) {
    const vault = buildCommitVaultGallery(textures, mats, helpers, vy, vr, phase, dir);
    group.add(vault);
    animatedNodes.push(vault);
  }

  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);

    const outerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 3.10, 1.15, sa * 3.10),
      new THREE.Vector3(ca * 2.85, 5.2, sa * 2.85),
      new THREE.Vector3(ca * 2.25, 9.6, sa * 2.25),
      new THREE.Vector3(ca * 1.65, 13.9, sa * 1.65),
    ]);
    const innerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 2.25, 1.45, sa * 2.25),
      new THREE.Vector3(ca * 2.08, 5.2, sa * 2.08),
      new THREE.Vector3(ca * 1.62, 9.6, sa * 1.62),
      new THREE.Vector3(ca * 1.12, 13.9, sa * 1.12),
    ]);

    const outerChord = new THREE.Mesh(
      new THREE.TubeGeometry(outerCurve, 30, 0.18, 10, false),
      basaltMat,
    );
    outerChord.castShadow = true;

    const innerChord = new THREE.Mesh(
      new THREE.TubeGeometry(innerCurve, 30, 0.13, 8, false),
      mats.brushedAluminumMat,
    );
    innerChord.castShadow = true;

    const lightSpine = new THREE.Mesh(
      new THREE.TubeGeometry(outerCurve, 30, 0.048, 6, false),
      emeraldMat,
    );
    lightSpine.position.set(ca * 0.14, 0, sa * 0.14);

    group.add(outerChord, innerChord, lightSpine);

    const strutCount = 10;
    for (let s = 0; s < strutCount; s++) {
      const t0 = s / strutCount;
      const t1 = (s + 1) / strutCount;
      const pOut0 = outerCurve.getPoint(t0);
      const pIn0 = innerCurve.getPoint(t0);
      const pOut1 = outerCurve.getPoint(t1);
      const pIn1 = innerCurve.getPoint(t1);

      const hBarCurve = new THREE.LineCurve3(pOut0, pIn0);
      const dBarCurve = new THREE.LineCurve3(s % 2 === 0 ? pOut0 : pIn0, s % 2 === 0 ? pIn1 : pOut1);

      const hStrut = new THREE.Mesh(new THREE.TubeGeometry(hBarCurve, 2, 0.055, 6, false), brassMat);
      const dStrut = new THREE.Mesh(
        new THREE.TubeGeometry(dBarCurve, 2, 0.045, 6, false),
        mats.brushedAluminumMat,
      );
      group.add(hStrut, dStrut);
    }
  }

  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const secCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 2.55, 3.9, sa * 2.55),
      new THREE.Vector3(ca * 2.15, 7.6, sa * 2.15),
      new THREE.Vector3(ca * 1.55, 11.2, sa * 1.55),
      new THREE.Vector3(ca * 1.25, 13.9, sa * 1.25),
    ]);
    const secArch = new THREE.Mesh(
      new THREE.TubeGeometry(secCurve, 24, 0.11, 8, false),
      mats.brushedAluminumMat,
    );
    secArch.castShadow = true;
    const secGlow = new THREE.Mesh(
      new THREE.TubeGeometry(secCurve, 24, 0.036, 6, false),
      cyanMat,
    );
    secGlow.position.set(ca * 0.09, 0, sa * 0.09);
    group.add(secArch, secGlow);
  }

  const helixPtsA: THREE.Vector3[] = [];
  const helixPtsB: THREE.Vector3[] = [];
  const helixSteps = 72;
  for (let k = 0; k <= helixSteps; k++) {
    const u = k / helixSteps;
    const hy = 2.6 + u * 10.6;
    const hr = THREE.MathUtils.lerp(1.62, 1.32, u);
    const ha = u * Math.PI * 6.0;
    helixPtsA.push(new THREE.Vector3(Math.cos(ha) * hr, hy, Math.sin(ha) * hr));
    helixPtsB.push(new THREE.Vector3(Math.cos(ha + Math.PI) * hr, hy, Math.sin(ha + Math.PI) * hr));
  }
  const helixCurveA = new THREE.CatmullRomCurve3(helixPtsA);
  const helixCurveB = new THREE.CatmullRomCurve3(helixPtsB);
  group.add(
    new THREE.Mesh(new THREE.TubeGeometry(helixCurveA, 84, 0.045, 7, false), emeraldMat),
    new THREE.Mesh(new THREE.TubeGeometry(helixCurveB, 84, 0.045, 7, false), cyanMat),
  );
  for (let r = 1; r < 18; r++) {
    const u = r / 18;
    const pA = helixCurveA.getPoint(u);
    const pB = helixCurveB.getPoint(u);
    const radial = new THREE.Vector3(pA.x, 0, pA.z).normalize();
    const node = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.095, 0),
      r % 2 === 0 ? brassMat : cyanMat,
    );
    node.position.copy(pA).addScaledVector(radial, 0.08);
    const nodeB = node.clone();
    nodeB.position.copy(pB).addScaledVector(radial, -0.08);
    group.add(node, nodeB);
  }

  // SUBSYSTEM 3: Grand Mezzanine Sky-Deck & 4-Way GitHub Crest Pavilion (y = 13.9..19.6m)
  const deckY = 14.15;
  const deckSlab = new THREE.Mesh(new THREE.CylinderGeometry(3.48, 3.12, 0.42, 8), basaltMat);
  deckSlab.position.y = deckY;
  deckSlab.castShadow = true;
  deckSlab.receiveShadow = true;

  const deckBrassRim = new THREE.Mesh(new THREE.CylinderGeometry(3.56, 3.52, 0.14, 8), brassMat);
  deckBrassRim.position.y = deckY + 0.24;

  const deckSoffitGlow = new THREE.Mesh(new THREE.TorusGeometry(3.22, 0.055, 8, 32), cyanMat);
  deckSoffitGlow.rotation.x = Math.PI / 2;
  deckSoffitGlow.position.y = deckY - 0.22;

  group.add(deckSlab, deckBrassRim, deckSoffitGlow);

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);

    const corbelCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.92, deckY - 1.45, sa * 0.92),
      new THREE.Vector3(ca * 2.15, deckY - 0.65, sa * 2.15),
      new THREE.Vector3(ca * 3.18, deckY - 0.18, sa * 3.18),
    ]);
    const corbel = new THREE.Mesh(
      new THREE.TubeGeometry(corbelCurve, 14, 0.12, 8, false),
      brassMat,
    );
    corbel.castShadow = true;
    group.add(corbel);

    const bPier = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.78, 0.32), basaltMat);
    bPier.position.set(ca * 3.22, deckY + 0.68, sa * 3.22);
    const bCap = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.38), brassMat);
    bCap.position.set(ca * 3.22, deckY + 1.10, sa * 3.22);
    const bLantern = helpers.buildCagedCrystalLantern(
      textures,
      mats,
      i % 2 === 0 ? emeraldMat : cyanMat,
      0.88,
      true,
      false,
    );
    bLantern.position.set(ca * 3.22, deckY + 1.14, sa * 3.22);
    group.add(bPier, bCap, bLantern);
  }

  const railRingTop = new THREE.Mesh(new THREE.TorusGeometry(3.22, 0.045, 8, 8), brassMat);
  railRingTop.rotation.x = Math.PI / 2;
  railRingTop.rotation.z = Math.PI / 8;
  railRingTop.position.y = deckY + 1.02;
  const railRingMid = new THREE.Mesh(new THREE.TorusGeometry(3.22, 0.028, 8, 8), emeraldMat);
  railRingMid.rotation.x = Math.PI / 2;
  railRingMid.rotation.z = Math.PI / 8;
  railRingMid.position.y = deckY + 0.64;
  group.add(railRingTop, railRingMid);

  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const px = ca * 2.18;
    const pz = sa * 2.18;

    const pylonBase = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.45, 0.72), brassMat);
    pylonBase.position.set(px, deckY + 0.52, pz);
    const pylonShaft = new THREE.Mesh(new THREE.BoxGeometry(0.56, 4.5, 0.56), basaltMat);
    pylonShaft.position.set(px, deckY + 2.98, pz);
    pylonShaft.castShadow = true;

    const pylonInlay = new THREE.Mesh(new THREE.BoxGeometry(0.60, 4.1, 0.14), emeraldMat);
    pylonInlay.position.set(px, deckY + 2.98, pz);
    pylonInlay.rotation.y = ang;

    const pylonCap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.34, 0.76), brassMat);
    pylonCap.position.set(px, deckY + 5.36, pz);

    group.add(pylonBase, pylonShaft, pylonInlay, pylonCap);
  }

  for (const [cx, cz, ry] of [
    [0, 2.08, 0],
    [0, -2.08, Math.PI],
    [2.08, 0, Math.PI / 2],
    [-2.08, 0, -Math.PI / 2],
  ] as Array<[number, number, number]>) {
    const crest = buildDetailedGitHubOctocatCrest3D(textures, mats, helpers, 1.38, {
      withGearTeeth: false,
      withCardinalBrackets: true,
      withCircuitOverlay: false,
    });
    crest.position.set(cx, 17.05, cz);
    crest.rotation.y = ry;
    group.add(crest);
  }

  const pavCore = helpers.addShiningCrystalCore(
    group,
    textures,
    '#10b981',
    0.72,
    0.9,
    1.55,
    0.9,
    17.05,
  );
  pavCore.userData.noMerge = true;
  animatedNodes.push(pavCore);
  helpers.addBeaconLightAnchor(group, 0, 17.05, 0, '#10b981', 16.0, 1.35);

  // SUBSYSTEM 4: Upper Cathedral Filigree Spire & Merge-Fork Crown (y = 19.4..25.4m)
  const upperDrumBase = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.75, 0.48, 8), basaltMat);
  upperDrumBase.position.y = 19.72;
  upperDrumBase.castShadow = true;

  const upperDrumGlow = new THREE.Mesh(new THREE.CylinderGeometry(2.38, 2.38, 0.92, 8), telemetryMat);
  upperDrumGlow.position.y = 20.42;

  const upperDrumCornice = new THREE.Mesh(new THREE.CylinderGeometry(2.68, 2.42, 0.36, 8), brassMat);
  upperDrumCornice.position.y = 21.05;

  group.add(upperDrumBase, upperDrumGlow, upperDrumCornice);

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const px = Math.cos(ang) * 2.32;
    const pz = Math.sin(ang) * 2.32;
    const pinShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.16, 1.35, 6), basaltMat);
    pinShaft.position.set(px, 21.85, pz);
    const pinCone = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.52, 6), brassMat);
    pinCone.position.set(px, 22.78, pz);
    const pinOrb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 0),
      i % 2 === 0 ? emeraldMat : cyanMat,
    );
    pinOrb.position.set(px, 23.16, pz);
    group.add(pinShaft, pinCone, pinOrb);
  }

  const upperShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.92, 4.2, 8), obsidianMat);
  upperShaft.position.y = 23.15;
  upperShaft.castShadow = true;
  group.add(upperShaft);

  const finShape = new THREE.Shape();
  finShape.moveTo(0.55, 0);
  finShape.lineTo(1.85, 0.72);
  finShape.lineTo(2.45, 2.35);
  finShape.lineTo(1.75, 2.65);
  finShape.lineTo(0.85, 1.65);
  finShape.lineTo(0.55, 2.95);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
  });

  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2;
    const fin = new THREE.Mesh(finGeo, basaltMat);
    fin.position.set(0, 21.3, -0.08);
    fin.rotation.y = ang;
    fin.castShadow = true;

    const tipNode = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      i % 2 === 0 ? cyanMat : emeraldMat,
    );
    tipNode.position.set(Math.cos(ang) * 2.15, 23.85, Math.sin(ang) * 2.15);

    const spireCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(ang + Math.PI / 4) * 1.65, 21.15, Math.sin(ang + Math.PI / 4) * 1.65),
      new THREE.Vector3(Math.cos(ang + Math.PI / 4) * 1.18, 23.15, Math.sin(ang + Math.PI / 4) * 1.18),
      new THREE.Vector3(Math.cos(ang + Math.PI / 4) * 0.76, 25.05, Math.sin(ang + Math.PI / 4) * 0.76),
    ]);
    const upperRib = new THREE.Mesh(
      new THREE.TubeGeometry(spireCurve, 18, 0.12, 8, false),
      mats.brushedAluminumMat,
    );
    group.add(fin, tipNode, upperRib);
  }

  const capitalProfile = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.85, 0.0),
    new THREE.Vector2(0.95, 0.25),
    new THREE.Vector2(1.38, 0.65),
    new THREE.Vector2(1.62, 0.92),
    new THREE.Vector2(1.48, 1.05),
    new THREE.Vector2(0.01, 1.05),
  ];
  const lotusCapital = new THREE.Mesh(new THREE.LatheGeometry(capitalProfile, 24), brassMat);
  lotusCapital.position.y = 24.65;
  lotusCapital.castShadow = true;
  group.add(lotusCapital);

  // SUBSYSTEM 5: THE COLOSSAL 3D GITHUB OCTOCAT CROWN & 3-AXIS COMMIT GYROSCOPE
  const crownCenterY = 29.6;

  const crownRotator = new THREE.Group();
  crownRotator.position.set(0, crownCenterY, 0);
  crownRotator.userData.noMerge = true;
  crownRotator.userData.noSpin = true;

  const colossalOctocat = buildDetailedGitHubOctocatCrest3D(textures, mats, helpers, 3.75, {
    withGearTeeth: true,
    withCardinalBrackets: true,
    withCircuitOverlay: true,
  });
  crownRotator.add(colossalOctocat);

  const stemPedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.74, 0.88, 0.72, 16),
    mats.brushedAluminumMat,
  );
  stemPedestal.position.set(0, -3.95, 0);
  crownRotator.add(stemPedestal);

  crownRotator.userData.onEnvironmentUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed || 0;
    crownRotator.rotation.y = t * 0.16;
  };
  group.add(crownRotator);
  animatedNodes.push(crownRotator);

  const gyroCenter = new THREE.Group();
  gyroCenter.position.set(0, crownCenterY, 0);
  gyroCenter.userData.noMerge = true;
  gyroCenter.userData.noSpin = true;

  const gyroRings: Array<{
    r: number;
    tube: number;
    mat: THREE.Material;
    tiltX: number;
    tiltZ: number;
    nodes: number;
    speedX: number;
    speedY: number;
    speedZ: number;
  }> = [
    { r: 4.55, tube: 0.085, mat: emeraldMat, tiltX: 0.52, tiltZ: 0.24, nodes: 8, speedX: 0.18, speedY: 0.34, speedZ: 0.12 },
    { r: 5.05, tube: 0.068, mat: cyanMat, tiltX: -0.74, tiltZ: 0.58, nodes: 6, speedX: -0.14, speedY: -0.28, speedZ: 0.22 },
    { r: 5.55, tube: 0.058, mat: brassMat, tiltX: 1.08, tiltZ: -0.44, nodes: 6, speedX: 0.11, speedY: 0.21, speedZ: -0.16 },
  ];

  const gyroAnimControllers: Array<{ grp: THREE.Group; sx: number; sy: number; sz: number; baseX: number; baseZ: number }> = [];
  for (const gr of gyroRings) {
    const rg = new THREE.Group();
    rg.rotation.set(gr.tiltX, 0, gr.tiltZ);
    rg.add(new THREE.Mesh(new THREE.TorusGeometry(gr.r, gr.tube, 12, 56), gr.mat));

    for (let k = 0; k < gr.nodes; k++) {
      const a = (k / gr.nodes) * Math.PI * 2;
      const sat = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 0),
        k % 2 === 0 ? cyanMat : emeraldMat,
      );
      sat.position.set(Math.cos(a) * gr.r, Math.sin(a) * gr.r, 0);
      const satRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.024, 8, 18), brassMat);
      satRing.position.copy(sat.position);
      satRing.rotation.x = Math.PI / 2;
      rg.add(sat, satRing);
    }

    gyroCenter.add(rg);
    gyroAnimControllers.push({
      grp: rg,
      sx: gr.speedX,
      sy: gr.speedY,
      sz: gr.speedZ,
      baseX: gr.tiltX,
      baseZ: gr.tiltZ,
    });
  }

  gyroCenter.userData.onEnvironmentUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed || 0;
    for (const c of gyroAnimControllers) {
      c.grp.rotation.x = c.baseX + Math.sin(t * c.sx) * 0.22;
      c.grp.rotation.y = t * c.sy;
      c.grp.rotation.z = c.baseZ + t * c.sz;
    }
  };
  group.add(gyroCenter);
  animatedNodes.push(gyroCenter);

  for (const sx of [-1, 1] as const) {
    const cradleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 1.35, 25.35, 0),
      new THREE.Vector3(sx * 4.25, 27.15, 0),
      new THREE.Vector3(sx * 4.32, 31.85, 0),
      new THREE.Vector3(sx * 0.65, 34.45, 0),
    ]);
    const cradleArm = new THREE.Mesh(
      new THREE.TubeGeometry(cradleCurve, 36, 0.14, 10, false),
      mats.brushedAluminumMat,
    );
    cradleArm.castShadow = true;
    const cradleGlow = new THREE.Mesh(
      new THREE.TubeGeometry(cradleCurve, 36, 0.042, 6, false),
      emeraldMat,
    );
    cradleGlow.position.x = sx * 0.12;
    group.add(cradleArm, cradleGlow);
  }

  // SUBSYSTEM 6: Apex Celestial Spire Finial (y = 34.4..37.6m)
  const apexCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.92, 0.38, 16), brassMat);
  apexCollar.position.y = 34.55;
  group.add(apexCollar);

  const apexCrystal = helpers.addShiningCrystalCore(
    group,
    textures,
    '#22d3ee',
    0.42,
    0.85,
    1.55,
    0.85,
    35.55,
  );
  apexCrystal.userData.noMerge = true;
  animatedNodes.push(apexCrystal);

  const apexRing = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.045, 10, 28), brassMat);
  apexRing.rotation.x = Math.PI / 2;
  apexRing.position.y = 35.55;
  const apexNeedle = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.55, 8), brassMat);
  apexNeedle.position.y = 37.05;
  group.add(apexRing, apexNeedle);

  helpers.addBeaconLightAnchor(group, 0, crownCenterY, 0, '#22d3ee', 28.0, 1.45);

  // SUBSYSTEM 7: Hit Volume & Interactive Fingerprint Verification Stone Pillar
  hitTargets.push(helpers.attachMonumentHitVolume(group, entry.id, 7.6, 36.5, 7.6, 18.25));
  const pillar = helpers.buildFingerprintVerificationPillar(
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
