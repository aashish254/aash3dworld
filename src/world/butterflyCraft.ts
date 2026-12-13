import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeHeadlessSafeCanvas } from './canvasCraft';
import { toCleanNonIndexed } from './botanicalCraft';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { ProceduralTextureSet } from './proceduralTextures';

export type ButterflySpeciesId =
  | 'monarch'
  | 'rose-swallowtail'
  | 'blue-morpho'
  | 'golden-birdwing';

export interface DetailedButterflyRig {
  root: THREE.Group;
  forewingL: THREE.Mesh;
  forewingR: THREE.Mesh;
  hindwingL: THREE.Mesh;
  hindwingR: THREE.Mesh;
}

interface SpeciesPalette {
  id: ButterflySpeciesId;
  baseInner: string;
  baseMid: string;
  baseOuter: string;
  hindInner: string;
  hindMid: string;
  hindOuter: string;
  veinColor: string;
  borderColor: string;
  spotColor: string;
  spotAccent: string;
  ocellusRing: string;
  sheenColor: number;
  emissiveColor: number;
  iridescence: number;
  hasSwallowtail: boolean;
}

const SPECIES_PALETTES: Record<ButterflySpeciesId, SpeciesPalette> = {
  monarch: {
    id: 'monarch',
    baseInner: '#c2410c',
    baseMid: '#f97316',
    baseOuter: '#fbbf24',
    hindInner: '#d97706',
    hindMid: '#f59e0b',
    hindOuter: '#fde047',
    veinColor: '#16110e',
    borderColor: '#17120f',
    spotColor: '#fffbeb',
    spotAccent: '#fed7aa',
    ocellusRing: '#fb923c',
    sheenColor: 0xfdba74,
    emissiveColor: 0x261004,
    iridescence: 0.32,
    hasSwallowtail: false,
  },
  'rose-swallowtail': {
    id: 'rose-swallowtail',
    baseInner: '#1f161b',
    baseMid: '#be123c',
    baseOuter: '#fb7185',
    hindInner: '#241820',
    hindMid: '#e11d48',
    hindOuter: '#fda4af',
    veinColor: '#120d10',
    borderColor: '#161014',
    spotColor: '#fff1f2',
    spotAccent: '#fecdd3',
    ocellusRing: '#fb7185',
    sheenColor: 0xfda4af,
    emissiveColor: 0x22060e,
    iridescence: 0.44,
    hasSwallowtail: true,
  },
  'blue-morpho': {
    id: 'blue-morpho',
    baseInner: '#0369a1',
    baseMid: '#0ea5e9',
    baseOuter: '#67e8f9',
    hindInner: '#075985',
    hindMid: '#0284c7',
    hindOuter: '#38bdf8',
    veinColor: '#0c1824',
    borderColor: '#13171d',
    spotColor: '#ecfeff',
    spotAccent: '#a5f3fc',
    ocellusRing: '#38bdf8',
    sheenColor: 0x7dd3fc,
    emissiveColor: 0x041926,
    iridescence: 0.82,
    hasSwallowtail: false,
  },
  'golden-birdwing': {
    id: 'golden-birdwing',
    baseInner: '#111815',
    baseMid: '#059669',
    baseOuter: '#34d399',
    hindInner: '#ca8a04',
    hindMid: '#facc15',
    hindOuter: '#fef08a',
    veinColor: '#141714',
    borderColor: '#121512',
    spotColor: '#fef9c3',
    spotAccent: '#a7f3d0',
    ocellusRing: '#facc15',
    sheenColor: 0xfde047,
    emissiveColor: 0x1c1704,
    iridescence: 0.56,
    hasSwallowtail: false,
  },
};

function buildSafeLathe(points: Array<[number, number]>, segments: number): THREE.BufferGeometry {
  const vecs = points.map(([r, y]) => new THREE.Vector2(Math.max(0.00045, r), y));
  const geo = new THREE.LatheGeometry(vecs, segments);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the anatomical multi-part chitin body + head + coiled proboscis + 6 folded legs
 * along +Z forward, -Z posterior, +Y dorsal.
 */
function buildBodyChitinGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // 1. Sculpted 3-part thorax (prothorax, mesothorax with dorsal ridge, metathorax)
  const thorax = buildSafeLathe(
    [
      [0.001, -0.011],
      [0.0052, -0.008],
      [0.0078, -0.002],
      [0.0085, 0.004],
      [0.0076, 0.010],
      [0.0054, 0.015],
      [0.0015, 0.017],
    ],
    14,
  );
  thorax.rotateX(Math.PI / 2);
  thorax.scale(0.95, 1.08, 1.0);
  thorax.translate(0, 0.0008, 0.004);
  parts.push(toCleanNonIndexed(thorax));

  // Collar pronotum ring behind head
  const collar = new THREE.TorusGeometry(0.0048, 0.0013, 8, 14);
  collar.translate(0, 0.001, 0.0165);
  parts.push(toCleanNonIndexed(collar));

  // 2. Segmented 7-ring tapered curved abdomen (z: -0.006 -> -0.048)
  const abdPts: Array<[number, number]> = [];
  const abdLen = 0.044;
  const abdSteps = 24;
  for (let i = 0; i <= abdSteps; i++) {
    const t = i / abdSteps;
    const baseR =
      0.0066 * Math.sin(Math.pow(t, 0.65) * Math.PI * 0.94 + 0.14) * (1 - 0.18 * t);
    const segmentRipple = 1 + 0.095 * Math.sin(t * Math.PI * 14);
    const r = Math.max(0.00055, baseR * segmentRipple);
    abdPts.push([r, t * abdLen]);
  }
  const abdomen = buildSafeLathe(abdPts, 14);
  abdomen.rotateX(-Math.PI / 2);
  // Subtle natural downward arch along the abdomen tail
  const aPos = abdomen.attributes.position;
  for (let i = 0; i < aPos.count; i++) {
    const z = aPos.getZ(i);
    const bt = THREE.MathUtils.clamp(-z / abdLen, 0, 1);
    aPos.setY(i, aPos.getY(i) - bt * bt * 0.0048);
  }
  abdomen.translate(0, 0.0002, -0.0065);
  abdomen.computeVertexNormals();
  parts.push(toCleanNonIndexed(abdomen));

  // 3. Sculpted head capsule
  const head = new THREE.SphereGeometry(0.0048, 12, 10);
  head.scale(1.12, 0.96, 0.95);
  head.translate(0, 0.0016, 0.0205);
  parts.push(toCleanNonIndexed(head));

  // 4. Labial palps flanking the head face
  for (const s of [-1, 1]) {
    const palpCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.0018, -0.0008, 0.0232),
      new THREE.Vector3(s * 0.0022, 0.0008, 0.0265),
      new THREE.Vector3(s * 0.0016, 0.0024, 0.0278),
    ]);
    const palpGeo = new THREE.TubeGeometry(palpCurve, 6, 0.00075, 5, false);
    parts.push(toCleanNonIndexed(palpGeo));
  }

  // 5. Coiled proboscis spiral beneath the head
  const probPts: THREE.Vector3[] = [];
  const coilSteps = 18;
  for (let i = 0; i <= coilSteps; i++) {
    const t = i / coilSteps;
    const ang = t * Math.PI * 2.5 - Math.PI * 0.35;
    const rad = THREE.MathUtils.lerp(0.0042, 0.0011, t);
    const z = 0.0235 + Math.cos(ang) * rad;
    const y = -0.0026 + Math.sin(ang) * rad;
    probPts.push(new THREE.Vector3(0, y, z));
  }
  const probCurve = new THREE.CatmullRomCurve3(probPts);
  const probGeo = new THREE.TubeGeometry(probCurve, 18, 0.00052, 5, false);
  parts.push(toCleanNonIndexed(probGeo));

  // 6. Twin curved antenna shafts + sculpted teardrop clubs
  for (const s of [-1, 1]) {
    const antCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.002, 0.0042, 0.022),
      new THREE.Vector3(s * 0.006, 0.010, 0.030),
      new THREE.Vector3(s * 0.0115, 0.0155, 0.039),
      new THREE.Vector3(s * 0.015, 0.0188, 0.045),
    ]);
    const shaft = new THREE.TubeGeometry(antCurve, 12, 0.00052, 5, false);
    parts.push(toCleanNonIndexed(shaft));

    const club = new THREE.SphereGeometry(0.00135, 8, 7);
    club.scale(0.85, 0.85, 2.2);
    club.rotateX(-0.35);
    club.rotateY(s * 0.42);
    club.translate(s * 0.0156, 0.0193, 0.0462);
    parts.push(toCleanNonIndexed(club));
  }

  // 7. 6 delicate folded anatomical legs (femur-tibia-tarsus) tucked beneath thorax
  const legAnchors: Array<{ z0: number; splayZ: number; reachX: number; dropY: number }> = [
    { z0: 0.011, splayZ: 0.007, reachX: 0.0075, dropY: 0.0095 },
    { z0: 0.003, splayZ: -0.002, reachX: 0.009, dropY: 0.011 },
    { z0: -0.005, splayZ: -0.013, reachX: 0.0085, dropY: 0.0105 },
  ];
  for (const s of [-1, 1]) {
    for (const leg of legAnchors) {
      const lCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.003, -0.0038, leg.z0),
        new THREE.Vector3(s * leg.reachX, -0.0062, leg.z0 + leg.splayZ * 0.4),
        new THREE.Vector3(s * (leg.reachX * 0.72), -leg.dropY, leg.z0 + leg.splayZ),
        new THREE.Vector3(s * (leg.reachX * 0.42), -leg.dropY - 0.0012, leg.z0 + leg.splayZ * 1.25),
      ]);
      const legGeo = new THREE.TubeGeometry(lCurve, 8, 0.00042, 4, false);
      parts.push(toCleanNonIndexed(legGeo));
    }
  }

  const merged = mergeGeometries(parts, false)!;
  for (const p of parts) p.dispose();
  merged.computeVertexNormals();
  return merged;
}

/**
 * Builds twin glossy compound eyes + iridescent antenna club caps for material roughness contrast.
 */
function buildBodyGlossyAccentsGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    const eye = new THREE.SphereGeometry(0.003, 12, 10);
    eye.scale(0.88, 1.05, 1.08);
    eye.translate(s * 0.0042, 0.0022, 0.0212);
    parts.push(toCleanNonIndexed(eye));
  }
  const merged = mergeGeometries(parts, false)!;
  for (const p of parts) p.dispose();
  merged.computeVertexNormals();
  return merged;
}

/**
 * Builds a contoured, cambered anatomical forewing mesh (no rectangular planes!).
 * Hinged at x = 0 along thorax root; side = +1 (Right +X) or -1 (Left -X).
 */
function buildForewingGeometry(side: 1 | -1): THREE.BufferGeometry {
  const segU = 18;
  const segV = 14;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iu = 0; iu <= segU; iu++) {
    const u = iu / segU;
    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV;

      // Spanwise radial contour (swept rounded monarch/swallowtail apex)
      const apexRound = 0.16 * Math.pow(Math.max(0, v - 0.82) / 0.18, 2);
      const profile =
        0.64 +
        0.36 * Math.sin(v * Math.PI * 0.86) +
        0.13 * Math.pow(v, 1.75) -
        0.12 * Math.pow(1 - v, 2.2) -
        apexRound;
      const scallop = 0.0022 * Math.pow(u, 2.2) * Math.sin(v * Math.PI * 6);
      const xLocal = u * 0.088 * profile + scallop;

      // Swept forward costal leading edge & gently curved trailing inner margin
      const zLead = 0.0135 + 0.048 * Math.sin(u * Math.PI * 0.56) + 0.007 * u * u;
      const zTrail = -0.0025 - 0.0085 * Math.sin(u * Math.PI * 0.85) + 0.003 * u;
      const outerBow = 0.009 * Math.sin(v * Math.PI) * u * u;
      const zLocal = THREE.MathUtils.lerp(zTrail, zLead, Math.pow(v, 0.92)) + outerBow;

      // Aerodynamic dorsal camber + stiff costal vein spar lift
      const camber = 0.0048 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI);
      const costalLift = 0.002 * Math.sin(u * Math.PI * 0.7) * Math.pow(v, 2.4);
      const veinWave = 0.0006 * u * Math.sin(v * Math.PI * 6);
      const yLocal = camber + costalLift + veinWave;

      positions.push(side * xLocal, yLocal, zLocal);
      uvs.push(0.012 + u * 0.976, THREE.MathUtils.lerp(0.528, 0.982, v));
    }
  }

  for (let iu = 0; iu < segU; iu++) {
    for (let iv = 0; iv < segV; iv++) {
      const a = iu * (segV + 1) + iv;
      const b = (iu + 1) * (segV + 1) + iv;
      const c = (iu + 1) * (segV + 1) + (iv + 1);
      const d = iu * (segV + 1) + (iv + 1);
      if (side === 1) {
        indices.push(a, c, b, a, d, c);
      } else {
        indices.push(a, b, c, a, c, d);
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
 * Builds a scalloped, contoured hindwing mesh with optional swallowtail lobe projection.
 * Hinged slightly beneath the forewing root at x = 0.
 */
function buildHindwingGeometry(side: 1 | -1, hasSwallowtail: boolean): THREE.BufferGeometry {
  const segU = 18;
  const segV = 16;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iu = 0; iu <= segU; iu++) {
    const u = iu / segU;
    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV;

      const theta = THREE.MathUtils.lerp(-Math.PI * 0.45, 0.055, Math.pow(v, 0.85));
      const baseR = 0.044 + 0.026 * Math.sin(v * Math.PI * 0.92);
      const scallopR =
        1 + 0.056 * Math.pow(u, 2.3) * Math.abs(Math.sin(v * Math.PI * 4.5));
      const tailGauss = hasSwallowtail
        ? Math.exp(-Math.pow((v - 0.34) / 0.068, 2))
        : 0;
      const tailExt = hasSwallowtail ? 0.03 * Math.pow(u, 2.6) * tailGauss : 0;
      const rTotal = baseR * scallopR + tailExt;

      const hingeZ = THREE.MathUtils.lerp(-0.01, 0.005, v);
      const xLocal = u * rTotal * Math.cos(theta);
      const zLocal =
        hingeZ + u * rTotal * Math.sin(theta) - tailExt * 0.42;

      const camber = 0.0034 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI);
      const tailCurl = hasSwallowtail ? 0.0032 * Math.pow(u, 2.4) * tailGauss : 0;
      const yLocal = camber + tailCurl;

      positions.push(side * xLocal, yLocal, zLocal);
      uvs.push(0.012 + u * 0.976, THREE.MathUtils.lerp(0.018, 0.472, v));
    }
  }

  for (let iu = 0; iu < segU; iu++) {
    for (let iv = 0; iv < segV; iv++) {
      const a = iu * (segV + 1) + iv;
      const b = (iu + 1) * (segV + 1) + iv;
      const c = (iu + 1) * (segV + 1) + (iv + 1);
      const d = iu * (segV + 1) + (iv + 1);
      if (side === 1) {
        indices.push(a, c, b, a, d, c);
      } else {
        indices.push(a, b, c, a, c, d);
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
 * Helper to draw radial wing veins + closed discoidal cell across a 512x256 wing band.
 */
function paintWingVenation(
  ctx: CanvasRenderingContext2D,
  yTop: number,
  yBot: number,
  isForewing: boolean,
  strokeStyle: string,
  baseWidth: number,
): void {
  const w = 512;
  const h = yBot - yTop;
  const yMid = yTop + h * (isForewing ? 0.68 : 0.42);
  ctx.save();
  ctx.strokeStyle = strokeStyle;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Primary costal & discoidal trunk
  ctx.lineWidth = baseWidth * 1.65;
  ctx.beginPath();
  ctx.moveTo(0, yMid);
  ctx.bezierCurveTo(
    w * 0.22,
    isForewing ? yTop + h * 0.28 : yTop + h * 0.24,
    w * 0.42,
    isForewing ? yTop + h * 0.24 : yTop + h * 0.28,
    w * 0.54,
    isForewing ? yTop + h * 0.36 : yTop + h * 0.42,
  );
  ctx.stroke();

  // Cubital lower cell boundary & cross-vein closing discoidal cell
  ctx.lineWidth = baseWidth * 1.45;
  ctx.beginPath();
  ctx.moveTo(0, yMid + h * 0.04);
  ctx.quadraticCurveTo(
    w * 0.28,
    isForewing ? yTop + h * 0.66 : yTop + h * 0.64,
    w * 0.5,
    isForewing ? yTop + h * 0.52 : yTop + h * 0.56,
  );
  ctx.lineTo(w * 0.54, isForewing ? yTop + h * 0.36 : yTop + h * 0.42);
  ctx.stroke();

  // Branching radial/median/cubital veins fanning to outer margin
  const branchTargets = isForewing
    ? [0.06, 0.14, 0.24, 0.35, 0.48, 0.62, 0.77, 0.91]
    : [0.1, 0.22, 0.36, 0.51, 0.66, 0.81, 0.93];
  for (let i = 0; i < branchTargets.length; i++) {
    const ty = yTop + h * branchTargets[i];
    const startX = i < 4 ? w * 0.52 : w * 0.38;
    const startY = isForewing
      ? yTop + h * THREE.MathUtils.lerp(0.32, 0.62, i / (branchTargets.length - 1))
      : yTop + h * THREE.MathUtils.lerp(0.28, 0.62, i / (branchTargets.length - 1));
    ctx.lineWidth = baseWidth * (1.15 - i * 0.04);
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(w * 0.76, THREE.MathUtils.lerp(startY, ty, 0.55), w * 0.99, ty);
    ctx.stroke();
  }

  // Basal anal vein
  ctx.lineWidth = baseWidth * 1.2;
  ctx.beginPath();
  ctx.moveTo(0, yMid + h * 0.08);
  ctx.quadraticCurveTo(w * 0.42, yBot - h * 0.1, w * 0.96, yBot - h * 0.06);
  ctx.stroke();
  ctx.restore();
}

/**
 * Paints a shared 512x512 grayscale bump map of raised wing veins & shimmering micro-scale rows.
 */
function getButterflyVeinBumpTexture(textures: ProceduralTextureSet): THREE.CanvasTexture {
  return getCachedTexture('butterfly-vein-bump-v1', () => {
    const [canvas, ctx] = makeHeadlessSafeCanvas(512, 512);
    ctx.fillStyle = '#5c5c5c';
    ctx.fillRect(0, 0, 512, 512);

    // Delicate transverse chitin scale micro-rows
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1.1;
    for (let x = 24; x < 508; x += 6) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }

    // Raised bright wing veins on both Forewing (0..256) and Hindwing (256..512)
    paintWingVenation(ctx, 0, 256, true, '#ebebeb', 5.2);
    paintWingVenation(ctx, 256, 512, false, '#ebebeb', 4.8);

    // Raised costal ridge spar
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 512, 10);
    ctx.fillRect(0, 256, 512, 7);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }) as THREE.CanvasTexture;
}

/**
 * Paints a 512x512 high-resolution species wing albedo texture (Top 0..256: Forewing, Bottom 256..512: Hindwing).
 */
function getSpeciesWingTexture(
  textures: ProceduralTextureSet,
  species: ButterflySpeciesId,
): THREE.CanvasTexture {
  const pal = SPECIES_PALETTES[species];
  return getCachedTexture(`butterfly-species-tex-v1-${species}`, () => {
    const [canvas, ctx] = makeHeadlessSafeCanvas(512, 512);

    // Paint Forewing Band (y: 0..256) and Hindwing Band (y: 256..512)
    const bands: Array<{
      y0: number;
      y1: number;
      isFore: boolean;
      inner: string;
      mid: string;
      outer: string;
    }> = [
      { y0: 0, y1: 256, isFore: true, inner: pal.baseInner, mid: pal.baseMid, outer: pal.baseOuter },
      { y0: 256, y1: 512, isFore: false, inner: pal.hindInner, mid: pal.hindMid, outer: pal.hindOuter },
    ];

    for (const band of bands) {
      const h = band.y1 - band.y0;

      // 1. Rich radial pigment gradient from thorax hinge (x=0) to outer margin (x=512)
      const grad = ctx.createLinearGradient(0, band.y0, 512, band.y0 + h * 0.5);
      grad.addColorStop(0.0, '#181311');
      grad.addColorStop(0.08, band.inner);
      grad.addColorStop(0.45, band.mid);
      grad.addColorStop(0.76, band.outer);
      grad.addColorStop(0.84, pal.borderColor);
      grad.addColorStop(1.0, pal.borderColor);
      ctx.fillStyle = grad;
      ctx.fillRect(0, band.y0, 512, h);

      // 2. Iridescent feather-scale sheen rays in mid-cells
      ctx.save();
      for (let r = 0; r < 8; r++) {
        const cy = band.y0 + h * (0.14 + r * 0.1);
        const rayGrad = ctx.createRadialGradient(180, cy, 8, 280, cy, 185);
        rayGrad.addColorStop(0, 'rgba(255,255,255,0.22)');
        rayGrad.addColorStop(0.65, 'rgba(255,255,255,0.06)');
        rayGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = rayGrad;
        ctx.fillRect(40, band.y0, 390, h);
      }
      ctx.restore();

      // 3. Species signature markings
      if (species === 'rose-swallowtail' && band.isFore) {
        // Creamy-ivory oblique discal band across forewing
        ctx.save();
        ctx.fillStyle = pal.spotColor;
        for (let s = 0; s < 5; s++) {
          ctx.beginPath();
          ctx.ellipse(275 + s * 16, band.y0 + 48 + s * 36, 36 - s * 3, 12, -0.35, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (species === 'golden-birdwing' && band.isFore) {
        // Velvet black forewing with radiant emerald-gold coastal & submarginal radial rays
        ctx.fillStyle = '#111614';
        ctx.fillRect(0, band.y0, 512, h);
        const rayGrad = ctx.createLinearGradient(0, band.y0, 440, band.y0 + 70);
        rayGrad.addColorStop(0, '#047857');
        rayGrad.addColorStop(0.6, '#10b981');
        rayGrad.addColorStop(1, '#fde047');
        ctx.fillStyle = rayGrad;
        for (let r = 0; r < 6; r++) {
          ctx.beginPath();
          ctx.moveTo(20, band.y0 + 28 + r * 14);
          ctx.lineTo(395 - r * 14, band.y0 + 20 + r * 32);
          ctx.lineTo(385 - r * 16, band.y0 + 36 + r * 33);
          ctx.closePath();
          ctx.fill();
        }
      }

      // 4. Scalloped velvet dark outer border (x = 416..512) + costal leading bar
      const edgeGrad = ctx.createLinearGradient(392, band.y0, 456, band.y0);
      edgeGrad.addColorStop(0, 'rgba(18,14,12,0)');
      edgeGrad.addColorStop(0.55, pal.borderColor);
      edgeGrad.addColorStop(1, pal.borderColor);
      ctx.fillStyle = edgeGrad;
      ctx.fillRect(392, band.y0, 120, h);

      ctx.fillStyle = pal.borderColor;
      ctx.fillRect(0, band.y0, 512, band.isFore ? 20 : 12);

      // 5. Crisp chitin wing venation lattice
      paintWingVenation(ctx, band.y0, band.y1, band.isFore, pal.veinColor, band.isFore ? 6.2 : 5.4);

      // 6. Double row of jewel marginal spots & crescents along the dark border
      const spotCount = band.isFore ? 8 : 7;
      for (let i = 0; i < spotCount; i++) {
        const sy = band.y0 + h * THREE.MathUtils.lerp(0.11, 0.89, i / (spotCount - 1));
        ctx.fillStyle = pal.spotColor;
        ctx.beginPath();
        ctx.ellipse(478, sy, 8.5, 5.2, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = pal.spotAccent;
        ctx.beginPath();
        ctx.ellipse(444, sy + (band.isFore ? 6 : 0), 11.5, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 7. Intricate hindwing eyespots (ocelli)
      if (!band.isFore) {
        const ocelliY = [band.y0 + 62, band.y0 + 178];
        for (const oy of ocelliY) {
          ctx.fillStyle = '#0e0b0a';
          ctx.beginPath();
          ctx.arc(368, oy, 22, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = pal.ocellusRing;
          ctx.lineWidth = 4.5;
          ctx.beginPath();
          ctx.arc(368, oy, 16, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(363, oy - 5, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }) as THREE.CanvasTexture;
}

/**
 * Creates a museum-grade anatomical 3D butterfly with sculpted body, eyes, proboscis,
 * clubbed antennae, 6 folded legs, and 4 independently articulated cambered contoured wings.
 */
export function createDetailedGardenButterfly(
  textures: ProceduralTextureSet,
  species: ButterflySpeciesId,
  scale = 1.25,
): DetailedButterflyRig {
  const pal = SPECIES_PALETTES[species];
  const root = new THREE.Group();
  root.name = `DetailedButterfly-${species}`;
  root.scale.setScalar(scale);
  root.userData.noMerge = true;
  root.userData.nonCollidable = true;

  const bodyChitinMat = getCachedMaterial(textures, 'butterfly-body-chitin-mat-v1', () => {
    return new THREE.MeshStandardMaterial({
      color: 0x1a1512,
      roughness: 0.72,
      metalness: 0.08,
    });
  });

  const bodyEyeMat = getCachedMaterial(textures, 'butterfly-body-eye-mat-v1', () => {
    return new THREE.MeshPhysicalMaterial({
      color: 0x101318,
      roughness: 0.12,
      metalness: 0.28,
      clearcoat: 0.85,
      clearcoatRoughness: 0.1,
    });
  });

  const wingMat = getCachedMaterial(textures, `butterfly-wing-mat-v1-${species}`, () => {
    const colorMap = getSpeciesWingTexture(textures, species);
    const bumpMap = getButterflyVeinBumpTexture(textures);
    return new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: colorMap,
      bumpMap,
      bumpScale: 0.0028,
      roughness: 0.42,
      metalness: 0.08,
      sheen: 0.55,
      sheenRoughness: 0.4,
      sheenColor: new THREE.Color(pal.sheenColor),
      iridescence: pal.iridescence,
      iridescenceIOR: 1.38,
      emissive: new THREE.Color(pal.emissiveColor),
      emissiveIntensity: 0.22,
      side: THREE.DoubleSide,
    });
  });

  const bodyMesh = new THREE.Mesh(getSharedBodyChitinGeo(), bodyChitinMat);
  bodyMesh.castShadow = true;
  bodyMesh.userData.nonCollidable = true;
  bodyMesh.userData.noMerge = true;

  const eyesMesh = new THREE.Mesh(getSharedBodyEyesGeo(), bodyEyeMat);
  eyesMesh.userData.nonCollidable = true;
  eyesMesh.userData.noMerge = true;

  const forewingL = new THREE.Mesh(getSharedForewingGeo(-1), wingMat);
  forewingL.position.set(-0.0046, 0.0024, 0.004);
  forewingL.castShadow = true;
  forewingL.userData.nonCollidable = true;
  forewingL.userData.noMerge = true;

  const forewingR = new THREE.Mesh(getSharedForewingGeo(1), wingMat);
  forewingR.position.set(0.0046, 0.0024, 0.004);
  forewingR.castShadow = true;
  forewingR.userData.nonCollidable = true;
  forewingR.userData.noMerge = true;

  const tailKey = pal.hasSwallowtail ? 'tail' : 'std';
  const hindwingL = new THREE.Mesh(getSharedHindwingGeo(-1, pal.hasSwallowtail), wingMat);
  hindwingL.name = `HindwingL-${tailKey}`;
  hindwingL.position.set(-0.0042, 0.0002, -0.001);
  hindwingL.castShadow = true;
  hindwingL.userData.nonCollidable = true;
  hindwingL.userData.noMerge = true;

  const hindwingR = new THREE.Mesh(getSharedHindwingGeo(1, pal.hasSwallowtail), wingMat);
  hindwingR.name = `HindwingR-${tailKey}`;
  hindwingR.position.set(0.0042, 0.0002, -0.001);
  hindwingR.castShadow = true;
  hindwingR.userData.nonCollidable = true;
  hindwingR.userData.noMerge = true;

  root.add(bodyMesh, eyesMesh, forewingL, forewingR, hindwingL, hindwingR);
  return { root, forewingL, forewingR, hindwingL, hindwingR };
}

let cachedBodyChitinGeo: THREE.BufferGeometry | null = null;
let cachedBodyEyesGeo: THREE.BufferGeometry | null = null;
let cachedForewingL: THREE.BufferGeometry | null = null;
let cachedForewingR: THREE.BufferGeometry | null = null;
const cachedHindwings: Record<string, THREE.BufferGeometry> = {};

function getSharedBodyChitinGeo(): THREE.BufferGeometry {
  if (!cachedBodyChitinGeo) cachedBodyChitinGeo = buildBodyChitinGeometry();
  return cachedBodyChitinGeo;
}

function getSharedBodyEyesGeo(): THREE.BufferGeometry {
  if (!cachedBodyEyesGeo) cachedBodyEyesGeo = buildBodyGlossyAccentsGeometry();
  return cachedBodyEyesGeo;
}

function getSharedForewingGeo(side: 1 | -1): THREE.BufferGeometry {
  if (side === 1) {
    if (!cachedForewingR) cachedForewingR = buildForewingGeometry(1);
    return cachedForewingR;
  }
  if (!cachedForewingL) cachedForewingL = buildForewingGeometry(-1);
  return cachedForewingL;
}

function getSharedHindwingGeo(side: 1 | -1, hasSwallowtail: boolean): THREE.BufferGeometry {
  const key = `${side}_${hasSwallowtail ? 'tail' : 'std'}`;
  if (!cachedHindwings[key]) {
    cachedHindwings[key] = buildHindwingGeometry(side, hasSwallowtail);
  }
  return cachedHindwings[key];
}

/**
 * Shared high-detail assets for Lumbini meditation InstancedMesh butterflies:
 * - 512x512 monochrome-base species texture (tinted per instanceColor) + vein bump map
 * - Contoured multi-segment cambered wing mesh (zero boxy triangles!)
 * - Anatomical sculpted body mesh (thorax + 7-ring abdomen + head + eyes + proboscis + clubbed antennae)
 */
export function buildMeditationButterflyAssets(
  getTex: (key: string, factory: () => THREE.Texture) => THREE.Texture,
): {
  wingTexture: THREE.CanvasTexture;
  wingBumpTexture: THREE.CanvasTexture;
  wingGeo: THREE.BufferGeometry;
  bodyGeo: THREE.BufferGeometry;
} {
  const wingTexture = getTex('butterfly-wing-tex-v2', () => {
    const [canvas, ctx] = makeHeadlessSafeCanvas(512, 512);
    ctx.clearRect(0, 0, 512, 512);

    // Paint monochrome-white/pearlescent Forewing (y: 12..252) + Hindwing (y: 252..502)
    // so InstancedMesh.setColorAt multiplies vivid per-butterfly color cleanly
    const bands: Array<{ y0: number; y1: number; isFore: boolean }> = [
      { y0: 0, y1: 256, isFore: true },
      { y0: 256, y1: 512, isFore: false },
    ];
    for (const b of bands) {
      const h = b.y1 - b.y0;
      const grad = ctx.createLinearGradient(0, b.y0, 512, b.y0 + h * 0.5);
      grad.addColorStop(0.0, '#1c1816');
      grad.addColorStop(0.1, '#d4d4d4');
      grad.addColorStop(0.45, '#ffffff');
      grad.addColorStop(0.78, '#f0f0f0');
      grad.addColorStop(0.86, '#1a1614');
      grad.addColorStop(1.0, '#1a1614');
      ctx.fillStyle = grad;
      ctx.fillRect(0, b.y0, 512, h);

      ctx.fillStyle = '#1a1614';
      ctx.fillRect(0, b.y0, 512, b.isFore ? 18 : 10);

      paintWingVenation(ctx, b.y0, b.y1, b.isFore, '#181412', b.isFore ? 6.0 : 5.2);

      // Luminous white marginal crescents & spots
      const spotCount = b.isFore ? 8 : 7;
      for (let i = 0; i < spotCount; i++) {
        const sy = b.y0 + h * THREE.MathUtils.lerp(0.11, 0.89, i / (spotCount - 1));
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(478, sy, 8.5, 5.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(444, sy, 10.5, 6.0, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!b.isFore) {
        for (const oy of [b.y0 + 66, b.y0 + 178]) {
          ctx.fillStyle = '#141110';
          ctx.beginPath();
          ctx.arc(366, oy, 20, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fafafa';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(366, oy, 14, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }) as THREE.CanvasTexture;

  const wingBumpTexture = getTex('butterfly-wing-bump-v2', () => {
    const [canvas, ctx] = makeHeadlessSafeCanvas(512, 512);
    ctx.fillStyle = '#5c5c5c';
    ctx.fillRect(0, 0, 512, 512);
    paintWingVenation(ctx, 0, 256, true, '#ebebeb', 5.2);
    paintWingVenation(ctx, 256, 512, false, '#ebebeb', 4.8);
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }) as THREE.CanvasTexture;

  // Combined contoured cambered right wing (+X) merging forewing + hindwing cleanly
  const foreGeo = toCleanNonIndexed(buildForewingGeometry(1));
  foreGeo.translate(0, 0.0022, 0.004);
  const hindGeo = toCleanNonIndexed(buildHindwingGeometry(1, false));
  hindGeo.translate(0, 0.0, -0.001);
  const wingGeo = mergeGeometries([foreGeo, hindGeo], false)!;
  foreGeo.dispose();
  hindGeo.dispose();
  wingGeo.scale(1.65, 1.65, 1.65);
  wingGeo.computeVertexNormals();

  // Sculpted anatomical body scaled to match meditation butterfly size (~1.65x garden scale)
  const chitin = buildBodyChitinGeometry();
  const eyes = buildBodyGlossyAccentsGeometry();
  const bodyGeo = mergeGeometries([chitin, eyes], false)!;
  chitin.dispose();
  eyes.dispose();
  bodyGeo.scale(1.55, 1.55, 1.55);
  bodyGeo.computeVertexNormals();

  return { wingTexture, wingBumpTexture, wingGeo, bodyGeo };
}
