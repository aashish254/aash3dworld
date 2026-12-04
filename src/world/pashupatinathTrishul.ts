import * as THREE from 'three';
import { createRealisticDiyoFireRig, weldLatheSeamNormals } from './janakiMandirCraft';
import { createMarigoldFloretGeometry } from './mayaDeviSculptureGeo';
import { PashupatinathPbrMaterials } from './pashupatinathTextures';

export interface TrishulMonumentBuild {
  group: THREE.Group;
  beaconLights: THREE.PointLight[];
  update: (elapsed: number, windSpeed?: number) => void;
}

interface TrishulMaterialPack {
  repousseGold: THREE.MeshStandardMaterial;
  brightGold: THREE.MeshStandardMaterial;
  agedBronze: THREE.MeshStandardMaterial;
  nagaBronze: THREE.MeshStandardMaterial;
  nagaHeadMat: THREE.MeshStandardMaterial;
  nagaBellyGold: THREE.MeshStandardMaterial;
  eyeAmber: THREE.MeshStandardMaterial;
  pupilMat: THREE.MeshStandardMaterial;
  innerMouthMat: THREE.MeshStandardMaterial;
  vibhutiWhite: THREE.MeshStandardMaterial;
  parchmentSkin: THREE.MeshStandardMaterial;
  syahiInk: THREE.MeshStandardMaterial;
  rawhideCord: THREE.MeshStandardMaterial;
  rosewoodShell: THREE.MeshStandardMaterial;
  saffronMarigold: THREE.MeshStandardMaterial;
  yellowMarigold: THREE.MeshStandardMaterial;
  mangoLeaf: THREE.MeshStandardMaterial;
  coconutMat: THREE.MeshStandardMaterial;
  carvedSandstone: THREE.MeshStandardMaterial;
}

const matPackCache = new WeakMap<PashupatinathPbrMaterials, TrishulMaterialPack>();

function createCanvas2D(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  return [c, ctx];
}

function getTrishulMaterials(mats: PashupatinathPbrMaterials): TrishulMaterialPack {
  const existing = matPackCache.get(mats);
  if (existing) return existing;

  const repousseGold = new THREE.MeshStandardMaterial({
    color: 0xf0be42,
    metalness: 0.92,
    roughness: 0.21,
  });

  const brightGold = new THREE.MeshStandardMaterial({
    color: 0xffd564,
    metalness: 0.95,
    roughness: 0.16,
  });

  const parchmentSkin = new THREE.MeshStandardMaterial({
    color: 0xebd8b4,
    roughness: 0.74,
    metalness: 0.02,
  });

  const syahiInk = new THREE.MeshStandardMaterial({
    color: 0x261f1c,
    roughness: 0.62,
    metalness: 0.05,
  });

  const rawhideCord = new THREE.MeshStandardMaterial({
    color: 0xc5a26d,
    roughness: 0.82,
    metalness: 0.03,
  });

  const rosewoodShell = new THREE.MeshStandardMaterial({
    color: 0x4f2618,
    roughness: 0.44,
    metalness: 0.12,
  });

  // Procedural hammered repoussé gold bump & parchment grain when DOM canvas is available
  const goldBumpPair = createCanvas2D(256, 256);
  if (goldBumpPair) {
    const [canvas, ctx] = goldBumpPair;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    let seed = 424242;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) | 0;
      return ((seed >>> 0) % 10000) / 10000;
    };
    for (let i = 0; i < 650; i++) {
      const x = rng() * 256;
      const y = rng() * 256;
      const r = 2.5 + rng() * 5.5;
      const v = Math.round(108 + rng() * 44);
      const grad = ctx.createRadialGradient(x, y, 0.2, x, y, r);
      grad.addColorStop(0, `rgb(${v},${v},${v})`);
      grad.addColorStop(1, 'rgba(128,128,128,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Fine horizontal chased lotus filigree lines
    ctx.strokeStyle = 'rgba(175,175,175,0.28)';
    ctx.lineWidth = 1.5;
    for (let y = 16; y < 256; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
    const bumpTex = new THREE.CanvasTexture(canvas);
    bumpTex.wrapS = THREE.RepeatWrapping;
    bumpTex.wrapT = THREE.RepeatWrapping;
    bumpTex.repeat.set(3, 6);
    repousseGold.bumpMap = bumpTex;
    repousseGold.bumpScale = 0.014;
    brightGold.bumpMap = bumpTex;
    brightGold.bumpScale = 0.008;
  }

  const nagaBronze = new THREE.MeshStandardMaterial({
    color: 0x4c3b28,
    metalness: 0.42,
    roughness: 0.36,
  });

  const nagaHeadMat = new THREE.MeshStandardMaterial({
    color: 0x4c3b28,
    metalness: 0.42,
    roughness: 0.36,
  });

  const nagaBellyGold = new THREE.MeshStandardMaterial({
    color: 0xd9a838,
    metalness: 0.84,
    roughness: 0.25,
  });

  const eyeAmber = new THREE.MeshStandardMaterial({
    color: 0xffaa18,
    emissive: 0x442200,
    roughness: 0.14,
    metalness: 0.1,
  });

  const pupilMat = new THREE.MeshStandardMaterial({
    color: 0x0b0908,
    roughness: 0.12,
    metalness: 0.05,
  });

  const innerMouthMat = new THREE.MeshStandardMaterial({
    color: 0x62121a,
    roughness: 0.55,
    metalness: 0.02,
  });

  const vibhutiWhite = new THREE.MeshStandardMaterial({
    color: 0xf4efe6,
    roughness: 0.85,
    metalness: 0.02,
  });

  // Procedural reptilian diamond scale map + bumpMap for Vasuki Naga
  const scaleColorPair = createCanvas2D(256, 256);
  const scaleBumpPair = createCanvas2D(256, 256);
  if (scaleColorPair && scaleBumpPair) {
    const [cCanvas, cCtx] = scaleColorPair;
    const [bCanvas, bCtx] = scaleBumpPair;
    cCtx.fillStyle = '#2d2217';
    cCtx.fillRect(0, 0, 256, 256);
    bCtx.fillStyle = '#303030';
    bCtx.fillRect(0, 0, 256, 256);

    const rows = 14;
    const cols = 10;
    const rowH = 256 / rows;
    const colW = 256 / cols;
    for (let r = -1; r <= rows; r++) {
      for (let c = -1; c <= cols; c++) {
        const cx = (c + (r % 2 === 0 ? 0 : 0.5)) * colW;
        const cy = r * rowH;
        // Raised diamond/hexagonal cobra scale
        const cGrad = cCtx.createRadialGradient(cx, cy - rowH * 0.12, 1, cx, cy, colW * 0.56);
        cGrad.addColorStop(0, '#785c39');
        cGrad.addColorStop(0.55, '#4b3824');
        cGrad.addColorStop(1, '#1e160e');
        cCtx.fillStyle = cGrad;
        cCtx.beginPath();
        cCtx.moveTo(cx, cy - rowH * 0.58);
        cCtx.quadraticCurveTo(cx + colW * 0.52, cy, cx, cy + rowH * 0.62);
        cCtx.quadraticCurveTo(cx - colW * 0.52, cy, cx, cy - rowH * 0.58);
        cCtx.fill();
        cCtx.strokeStyle = '#17110b';
        cCtx.lineWidth = 1.1;
        cCtx.stroke();

        const bGrad = bCtx.createRadialGradient(cx, cy - rowH * 0.1, 1, cx, cy, colW * 0.54);
        bGrad.addColorStop(0, '#efefef');
        bGrad.addColorStop(0.65, '#8a8a8a');
        bGrad.addColorStop(1, '#202020');
        bCtx.fillStyle = bGrad;
        bCtx.beginPath();
        bCtx.moveTo(cx, cy - rowH * 0.58);
        bCtx.quadraticCurveTo(cx + colW * 0.52, cy, cx, cy + rowH * 0.62);
        bCtx.quadraticCurveTo(cx - colW * 0.52, cy, cx, cy - rowH * 0.58);
        bCtx.fill();
      }
    }

    const bodyColorTex = new THREE.CanvasTexture(cCanvas);
    bodyColorTex.colorSpace = THREE.SRGBColorSpace;
    bodyColorTex.wrapS = THREE.RepeatWrapping;
    bodyColorTex.wrapT = THREE.RepeatWrapping;
    bodyColorTex.repeat.set(2, 18);

    const bodyBumpTex = new THREE.CanvasTexture(bCanvas);
    bodyBumpTex.wrapS = THREE.RepeatWrapping;
    bodyBumpTex.wrapT = THREE.RepeatWrapping;
    bodyBumpTex.repeat.set(2, 18);

    nagaBronze.color.setHex(0xffffff);
    nagaBronze.map = bodyColorTex;
    nagaBronze.bumpMap = bodyBumpTex;
    nagaBronze.bumpScale = 0.018;

    const headColorTex = bodyColorTex.clone();
    headColorTex.needsUpdate = true;
    headColorTex.repeat.set(1.5, 1.5);
    const headBumpTex = bodyBumpTex.clone();
    headBumpTex.needsUpdate = true;
    headBumpTex.repeat.set(1.5, 1.5);

    nagaHeadMat.color.setHex(0xffffff);
    nagaHeadMat.map = headColorTex;
    nagaHeadMat.bumpMap = headBumpTex;
    nagaHeadMat.bumpScale = 0.012;
  }

  const saffronMarigold = new THREE.MeshStandardMaterial({
    color: 0xf47a08,
    roughness: 0.86,
    metalness: 0.02,
  });

  const yellowMarigold = new THREE.MeshStandardMaterial({
    color: 0xffb81c,
    roughness: 0.84,
    metalness: 0.02,
  });

  const mangoLeaf = new THREE.MeshStandardMaterial({
    color: 0x286626,
    roughness: 0.58,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });

  const coconutMat = new THREE.MeshStandardMaterial({
    color: 0x6b4326,
    roughness: 0.92,
    metalness: 0.02,
  });

  const cocoBumpPair = createCanvas2D(128, 128);
  if (cocoBumpPair) {
    const [cc, cctx] = cocoBumpPair;
    cctx.fillStyle = '#808080';
    cctx.fillRect(0, 0, 128, 128);
    let cs = 9911;
    const crng = () => {
      cs = (cs * 1664525 + 1013904223) | 0;
      return ((cs >>> 0) % 10000) / 10000;
    };
    for (let i = 0; i < 420; i++) {
      const x = crng() * 128;
      const y = crng() * 128;
      const v = Math.round(70 + crng() * 120);
      cctx.strokeStyle = `rgb(${v},${v},${v})`;
      cctx.lineWidth = 1 + crng() * 1.2;
      cctx.beginPath();
      cctx.moveTo(x, y);
      cctx.lineTo(x + (crng() - 0.5) * 4, y + 10 + crng() * 18);
      cctx.stroke();
    }
    const cocoBump = new THREE.CanvasTexture(cc);
    cocoBump.wrapS = THREE.RepeatWrapping;
    cocoBump.wrapT = THREE.RepeatWrapping;
    cocoBump.repeat.set(2, 2);
    coconutMat.bumpMap = cocoBump;
    coconutMat.bumpScale = 0.015;
  }

  const carvedSandstone = new THREE.MeshStandardMaterial({
    color: 0xcabaa0,
    roughness: 0.78,
    metalness: 0.04,
  });

  const pack: TrishulMaterialPack = {
    repousseGold,
    brightGold,
    agedBronze: mats.agedBronzeMat,
    nagaBronze,
    nagaHeadMat,
    nagaBellyGold,
    eyeAmber,
    pupilMat,
    innerMouthMat,
    vibhutiWhite,
    parchmentSkin,
    syahiInk,
    rawhideCord,
    rosewoodShell,
    saffronMarigold,
    yellowMarigold,
    mangoLeaf,
    coconutMat,
    carvedSandstone,
  };
  matPackCache.set(mats, pack);
  return pack;
}

/** Creates a sculpted 3D cupped lotus petal with raised midrib curvature (for collars & hubs). */
function buildCuppedLotusPetalGeo(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.055, 0.015, 0.068, 0.072, 0.038, 0.125);
  s.quadraticCurveTo(0.014, 0.160, 0, 0.180);
  s.quadraticCurveTo(-0.014, 0.160, -0.038, 0.125);
  s.bezierCurveTo(-0.068, 0.072, -0.055, 0.015, 0, 0);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -0.009);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp(y / 0.18, 0, 1);
    const midrib = Math.max(0, 1 - Math.abs(x) / 0.042) * 0.008 * Math.sin(t * Math.PI);
    const bowl = Math.sin(t * Math.PI * 0.85) * 0.014 + Math.pow(t, 2.0) * 0.012;
    pos.setZ(i, z + bowl + (z > 0 ? midrib : 0));
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a broad sculpted Newari Padma-pitha lotus petal with deep beveled lip,
 * outer rim fold, and curled tip for continuous overlapping stone/bronze lotus rings.
 */
function buildBroadCarvedLotusPetalGeo(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.115, 0);
  s.bezierCurveTo(-0.155, 0.065, -0.158, 0.165, -0.095, 0.228);
  s.quadraticCurveTo(-0.038, 0.275, 0, 0.295);
  s.quadraticCurveTo(0.038, 0.275, 0.095, 0.228);
  s.bezierCurveTo(0.158, 0.165, 0.155, 0.065, 0.115, 0);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.034,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 3,
    curveSegments: 12,
  });
  geo.translate(0, 0, -0.017);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp(y / 0.295, 0, 1);
    const nx = Math.min(1, Math.abs(x) / 0.145);
    // Swelled center cushion + upturned curled tip + subtle side rim curl
    const bulge = Math.sin(t * Math.PI * 0.9) * (1 - nx * nx * 0.65) * 0.024;
    const tipCurl = Math.pow(t, 2.3) * 0.042;
    const midrib = Math.max(0, 1 - Math.abs(x) / 0.05) * 0.010 * Math.sin(t * Math.PI);
    pos.setZ(i, z + bulge - tipCurl + (z > 0 ? midrib : 0));
  }
  geo.computeVertexNormals();
  return geo;
}

/** Creates a curved lanceolate mango leaf blade with central vein for Kalash offerings. */
function buildMangoLeafGeo(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.024, 0.028, 0.028, 0.072, 0.014, 0.115);
  s.quadraticCurveTo(0.005, 0.136, 0, 0.148);
  s.quadraticCurveTo(-0.005, 0.136, -0.014, 0.115);
  s.bezierCurveTo(-0.028, 0.072, -0.024, 0.028, 0, 0);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.004,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 1,
    curveSegments: 10,
  });
  geo.translate(0, 0, -0.002);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp(y / 0.148, 0, 1);
    // Graceful outward arch & V-fold along midrib
    const arch = Math.pow(t, 1.55) * 0.048;
    const fold = Math.abs(x) * 0.35;
    pos.setZ(i, z + arch - fold);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a smooth lofted hollow-ground diamond-section temple spear blade (Madhya Shula)
 * with outward-facing bevel facets and crisp razor edges (no flat polygonal white-out planes).
 */
function buildCentralSpearBladeGeo(): THREE.BufferGeometry {
  const slices = 28;
  const height = 2.08;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // 8-vertex closed diamond-ridge ring around (x, y, z):
  // 0: front ridge (0, +zPeak)
  // 1: right-front bevel (+w*0.44, +zSh)
  // 2: right edge (+w, 0)
  // 3: right-back bevel (+w*0.44, -zSh)
  // 4: back ridge (0, -zPeak)
  // 5: left-back bevel (-w*0.44, -zSh)
  // 6: left edge (-w, 0)
  // 7: left-front bevel (-w*0.44, +zSh)
  const ringCount = 8;

  for (let i = 0; i <= slices; i++) {
    const t = i / slices;
    const y = t * height;
    // Leaf-spear silhouette: flares gracefully at t=0.22, tapers cleanly to needle point at t=1
    let w: number;
    if (t < 0.22) {
      const u = t / 0.22;
      w = 0.082 + Math.sin(u * Math.PI * 0.5) * 0.148;
    } else {
      const u = (t - 0.22) / 0.78;
      w = 0.230 * Math.pow(1 - u, 0.88);
    }
    if (i === slices) w = 0.002;

    const zPeak = (0.056 - 0.052 * Math.pow(t, 1.35)) * (t < 0.06 ? 0.75 + (t / 0.06) * 0.25 : 1);
    const zSh = zPeak * 0.42;

    const ringPts: Array<[number, number]> = [
      [0, zPeak],
      [w * 0.44, zSh],
      [w, 0],
      [w * 0.44, -zSh],
      [0, -zPeak],
      [-w * 0.44, -zSh],
      [-w, 0],
      [-w * 0.44, zSh],
    ];

    for (let k = 0; k < ringCount; k++) {
      positions.push(ringPts[k][0], y, ringPts[k][1]);
      uvs.push(k / ringCount, t);
    }
  }

  for (let i = 0; i < slices; i++) {
    const row0 = i * ringCount;
    const row1 = (i + 1) * ringCount;
    for (let k = 0; k < ringCount; k++) {
      const kn = (k + 1) % ringCount;
      const a = row0 + k;
      const b = row0 + kn;
      const c = row1 + kn;
      const d = row1 + k;
      indices.push(a, b, d);
      indices.push(b, c, d);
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
 * Creates a smooth lofted inward-curving crescent-leaf spear blade for outer Trishul prongs.
 * Explicit `side` (+1 right, -1 left) avoids negative scale.x winding inversion.
 */
function buildOuterProngBladeGeo(side: 1 | -1): THREE.BufferGeometry {
  const slices = 22;
  const height = 0.80;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const ringCount = 8;

  for (let i = 0; i <= slices; i++) {
    const t = i / slices;
    const y = t * height;
    // Smooth crescent centerline curving inward toward central blade
    const cx = side * (-0.175 * Math.pow(t, 1.85));
    // Blade half-width: begins seated cleanly in ferrule (0.068) and swells into leaf tip
    let hw: number;
    if (t < 0.28) {
      const u = t / 0.28;
      hw = 0.064 + Math.sin(u * Math.PI * 0.5) * 0.056;
    } else {
      const u = (t - 0.28) / 0.72;
      hw = 0.120 * Math.pow(1 - u, 0.92);
    }
    if (i === slices) hw = 0.002;

    const zPeak = 0.044 * (1 - Math.pow(t, 1.35) * 0.92);
    const zSh = zPeak * 0.44;

    const ringPts: Array<[number, number]> = [
      [cx, zPeak],
      [cx + hw * 0.44, zSh],
      [cx + hw, 0],
      [cx + hw * 0.44, -zSh],
      [cx, -zPeak],
      [cx - hw * 0.44, -zSh],
      [cx - hw, 0],
      [cx - hw * 0.44, zSh],
    ];

    for (let k = 0; k < ringCount; k++) {
      positions.push(ringPts[k][0], y, ringPts[k][1]);
      uvs.push(k / ringCount, t);
    }
  }

  for (let i = 0; i < slices; i++) {
    const row0 = i * ringCount;
    const row1 = (i + 1) * ringCount;
    for (let k = 0; k < ringCount; k++) {
      const kn = (k + 1) % ringCount;
      const a = row0 + k;
      const b = row0 + kn;
      const c = row1 + kn;
      const d = row1 + k;
      indices.push(a, b, d);
      indices.push(b, c, d);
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
 * Lofts a muscular, anatomically tapered serpent body along a CatmullRomCurve3:
 * whip-thin tail -> muscular mid-coil -> graceful slender cobra neck.
 */
function buildTaperedSerpentBodyGeo(
  curve: THREE.CatmullRomCurve3,
  tubularSegs = 68,
  radialSegs = 14,
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const pt = new THREE.Vector3();
  const vertex = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const u = i / tubularSegs;
    curve.getPointAt(u, pt);
    const N = frames.normals[i];
    const B = frames.binormals[i];

    // Smooth anatomical taper: tail tip -> full muscular trunk -> slightly slimmer neck
    let baseR: number;
    if (u < 0.20) {
      const t = u / 0.20;
      baseR = 0.004 + Math.pow(t, 0.78) * 0.033;
    } else if (u < 0.82) {
      const t = (u - 0.20) / 0.62;
      baseR = 0.037 + Math.sin(t * Math.PI) * 0.006;
    } else {
      const t = (u - 0.82) / 0.18;
      baseR = 0.037 - t * 0.010;
    }

    for (let j = 0; j <= radialSegs; j++) {
      const v = j / radialSegs;
      const theta = v * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      // Slight elliptical dorsal/ventral compression for realistic snake cross-section
      const rx = baseR * 1.04;
      const ry = baseR * 0.92;
      vertex
        .copy(pt)
        .addScaledVector(N, cosT * rx)
        .addScaledVector(B, sinT * ry);
      positions.push(vertex.x, vertex.y, vertex.z);
      uvs.push(v, u);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function sampleCobraHoodPoint(
  u: number,
  v: number,
  face: 1 | -1,
  outOffset = 0,
): THREE.Vector3 {
  const height = 0.30;
  const y = v * height;
  let halfW: number;
  if (v < 0.55) {
    const t = v / 0.55;
    halfW = 0.030 + Math.sin(t * Math.PI * 0.5) * 0.110;
  } else {
    const t = (v - 0.55) / 0.45;
    halfW = 0.140 * Math.pow(Math.cos(t * Math.PI * 0.5), 0.72);
  }
  if (v >= 0.999) halfW = 0.008;
  const x = u * halfW;
  const edgeCup = Math.pow(Math.abs(u), 1.6) * 0.038 * Math.sin(v * Math.PI);
  const topForwardArch = Math.sin(v * Math.PI * 0.85) * 0.026;
  const thick = 0.015 * (1 - Math.abs(u) * 0.72) * (1 - Math.pow(v, 2.2) * 0.65);
  const z = topForwardArch + edgeCup + face * (Math.max(0.002, thick) + outOffset);
  return new THREE.Vector3(x, y, z);
}

/**
 * Builds a true 3D concave curved King Cobra hood shell (not a flat disc):
 * smoothly flares outward from the neck, wraps forward along the side flanks,
 * and tapers gracefully into the raised crown.
 */
function buildSculptedCobraHoodGeo(): THREE.BufferGeometry {
  const segU = 16; // across width (-1..1)
  const segV = 18; // bottom neck to top crown (0..1)
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    // Front + Back faces extruded with anatomic curvature (bowl cupping forward)
    for (const face of [1, -1] as const) {
      for (let iu = 0; iu <= segU; iu++) {
        const u = (iu / segU) * 2 - 1; // -1..1
        const p = sampleCobraHoodPoint(u, v, face, 0);
        positions.push(p.x, p.y, p.z);
        uvs.push((u + 1) * 0.5, v);
      }
    }
  }

  const rowVerts = (segU + 1) * 2;
  for (let iv = 0; iv < segV; iv++) {
    const base0 = iv * rowVerts;
    const base1 = (iv + 1) * rowVerts;
    // Front surface (face = +1 -> indices 0..segU)
    for (let iu = 0; iu < segU; iu++) {
      const a = base0 + iu;
      const b = base0 + iu + 1;
      const c = base1 + iu + 1;
      const d = base1 + iu;
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
    // Back surface (face = -1 -> offset segU+1)
    const backOff = segU + 1;
    for (let iu = 0; iu < segU; iu++) {
      const a = base0 + backOff + iu;
      const b = base0 + backOff + iu + 1;
      const c = base1 + backOff + iu + 1;
      const d = base1 + backOff + iu;
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
    // Left seam stitch (iu = 0) and Right seam stitch (iu = segU)
    indices.push(base0, base1, base0 + backOff);
    indices.push(base0 + backOff, base1, base1 + backOff);
    indices.push(base0 + segU, base0 + backOff + segU, base1 + segU);
    indices.push(base0 + backOff + segU, base1 + backOff + segU, base1 + segU);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an angular, chiseled upper cranium & tapered snout for a King Cobra
 * with brow ridges and jaw taper (replaces round sphere snouts).
 */
function buildCobraSkullGeo(): THREE.BufferGeometry {
  const slices = 10;
  const len = 0.135; // z = 0 (back of skull) -> 0.135 (snout tip)
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const ring = 8;

  for (let i = 0; i <= slices; i++) {
    const t = i / slices;
    const z = t * len;
    // Wide muscular rear skull (0.048) -> pronounced supraorbital brow at t=0.45 -> blunt viper snout
    let hw: number;
    if (t < 0.42) {
      hw = 0.044 + Math.sin((t / 0.42) * Math.PI) * 0.008;
    } else {
      const u = (t - 0.42) / 0.58;
      hw = 0.044 * (1 - u * 0.56);
    }
    const topY = 0.026 * (1 - Math.pow(t, 1.4) * 0.52);
    const botY = -0.008 * (1 - t * 0.35);
    const midY = (topY + botY) * 0.5;
    if (i === slices) hw = 0.012;

    const pts: Array<[number, number]> = [
      [0, topY],
      [hw * 0.72, topY * 0.85], // brow ridge right
      [hw, midY],
      [hw * 0.76, botY],
      [0, botY],
      [-hw * 0.76, botY],
      [-hw, midY],
      [-hw * 0.72, topY * 0.85], // brow ridge left
    ];
    for (let k = 0; k < ring; k++) {
      positions.push(pts[k][0], pts[k][1], z);
      uvs.push(k / ring, t);
    }
  }

  for (let i = 0; i < slices; i++) {
    const r0 = i * ring;
    const r1 = (i + 1) * ring;
    for (let k = 0; k < ring; k++) {
      const kn = (k + 1) % ring;
      const a = r0 + k;
      const b = r0 + kn;
      const c = r1 + kn;
      const d = r1 + k;
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }
  // Cap snout front
  const tipCenter = positions.length / 3;
  positions.push(0, 0.004, len + 0.004);
  uvs.push(0.5, 1);
  const lastRow = slices * ring;
  for (let k = 0; k < ring; k++) {
    indices.push(lastRow + k, tipCenter, lastRow + ((k + 1) % ring));
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Creates a swallowtail-notched silk temple ribbon banner with gentle vertical pleats and billow. */
function buildSwallowtailBannerGeo(width = 0.135, length = 1.98): THREE.BufferGeometry {
  const segX = 6;
  const segY = 24;
  const geo = new THREE.PlaneGeometry(width, length, segX, segY);
  // Pivot at top edge (y = 0 down to y = -length)
  geo.translate(0, -length * 0.5, 0);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = THREE.MathUtils.clamp(-y / length, 0, 1);
    const nx = x / (width * 0.5); // -1..1
    const widthScale = 0.78 + 0.30 * Math.sin(t * Math.PI * 0.82);
    const notch = t > 0.83 ? ((t - 0.83) / 0.17) * (1 - Math.abs(nx)) * 0.17 : 0;
    const pleatZ = Math.sin(nx * Math.PI * 2.0) * 0.010 * (0.35 + 0.65 * t);
    const waveZ = Math.sin(t * Math.PI * 2.4) * 0.046 * t;
    pos.setXYZ(i, x * widthScale, y + notch, waveZ + pleatZ);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a museum-grade, ultra-detailed 8.4m Colossal Pashupatinath Golden Trishul & Damaru Monument:
 * - Multi-tiered 16-sided stone Adhishthana plinth with lotus buttresses, brick/pilaster drum & 4 glowing Padma Diyos
 * - Turned Padmapitha altar seat with 16 gold lotus petals, 4 corner Kalash urns & fresh marigold offerings
 * - Contoured 28-seg Lathe cast-gold shaft with 3 beaded astragal lotus collars & coiled Vasuki Naga cobra
 * - Sculpted Makara cross-guard, crescent moon & Tripundra hub, diamond-flanged Madhya Shula blade, and curved Parshva Shula blades
 * - Gimbal-mounted turned rosewood & bronze hourglass Damaru with parchment heads, 16 zig-zag tension cords & striker beads
 * - Swinging swallowtail crimson silk Pataka banners with gold trim
 */
export function buildDetailedTrishulMonument(
  mats: PashupatinathPbrMaterials,
): TrishulMonumentBuild {
  const trishul = new THREE.Group();
  trishul.name = 'PashupatiColossalTrishul';

  const tMats = getTrishulMaterials(mats);
  const beaconLights: THREE.PointLight[] = [];

  const petalGeo = buildCuppedLotusPetalGeo();
  const broadPetalGeo = buildBroadCarvedLotusPetalGeo();
  const mangoLeafGeo = buildMangoLeafGeo();
  const centralBladeGeo = buildCentralSpearBladeGeo();
  const outerBladeLeftGeo = buildOuterProngBladeGeo(-1);
  const outerBladeRightGeo = buildOuterProngBladeGeo(1);
  const nagaHoodGeo = buildSculptedCobraHoodGeo();
  const nagaSkullGeo = buildCobraSkullGeo();
  const blossomGeo = createMarigoldFloretGeometry(0.042);
  const leafGeo = new THREE.ConeGeometry(0.022, 0.085, 4);

  // =========================================================================
  // 1. MULTI-TIERED CARVED STONE ADHISHTHANA PEDESTAL & 4 PADMA DIYOS (y = 0..1.58m)
  // =========================================================================
  const base1 = new THREE.Mesh(
    new THREE.CylinderGeometry(1.94, 2.02, 0.24, 24),
    mats.granitePlinthMat,
  );
  base1.position.y = 0.12;
  base1.castShadow = true;
  base1.receiveShadow = true;

  const baseMold = new THREE.Mesh(
    new THREE.CylinderGeometry(1.72, 1.82, 0.16, 24),
    mats.blackBasaltMat,
  );
  baseMold.position.y = 0.32;
  baseMold.castShadow = true;
  baseMold.receiveShadow = true;

  // Molded Kumbha stone lotus drum (y = 0.40..0.64)
  const kumbhaGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.05, 0.0),
      new THREE.Vector2(1.48, 0.0),
      new THREE.Vector2(1.52, 0.08),
      new THREE.Vector2(1.44, 0.16),
      new THREE.Vector2(1.38, 0.24),
      new THREE.Vector2(0.05, 0.24),
    ],
    28,
  );
  kumbhaGeo.computeVertexNormals();
  const kumbha = new THREE.Mesh(kumbhaGeo, mats.granitePlinthMat);
  kumbha.position.y = 0.40;
  kumbha.castShadow = true;
  kumbha.receiveShadow = true;
  trishul.add(base1, baseMold, kumbha);

  // Double-tier lush overlapping Padma-pitha carved stone lotus petals around Kumbha (22 outer + 22 inner)
  for (let p = 0; p < 22; p++) {
    const pa = (p / 22) * Math.PI * 2;
    const outerStonePetal = new THREE.Mesh(
      broadPetalGeo,
      p % 2 === 0 ? tMats.carvedSandstone : mats.granitePlinthMat,
    );
    outerStonePetal.rotation.order = 'YXZ';
    outerStonePetal.rotation.y = Math.PI * 0.5 - pa;
    outerStonePetal.rotation.x = 0.72;
    outerStonePetal.scale.set(1.24, 1.06, 1.12);
    outerStonePetal.position.set(Math.cos(pa) * 1.48, 0.41, Math.sin(pa) * 1.48);
    outerStonePetal.castShadow = true;

    const innerPa = pa + Math.PI / 22;
    const innerStonePetal = new THREE.Mesh(
      broadPetalGeo,
      p % 2 === 0 ? mats.granitePlinthMat : tMats.carvedSandstone,
    );
    innerStonePetal.rotation.order = 'YXZ';
    innerStonePetal.rotation.y = Math.PI * 0.5 - innerPa;
    innerStonePetal.rotation.x = 0.50;
    innerStonePetal.scale.set(1.12, 1.02, 1.04);
    innerStonePetal.position.set(Math.cos(innerPa) * 1.41, 0.47, Math.sin(innerPa) * 1.41);
    trishul.add(outerStonePetal, innerStonePetal);
  }

  // Tier 3: Carved Dachi Appa brick dado paneled with 8 granite pilasters & 8 gold lotus medallions
  const brickDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(1.30, 1.38, 0.44, 16),
    mats.dachiAppaBrickMat,
  );
  brickDrum.position.y = 0.86;
  brickDrum.castShadow = true;
  brickDrum.receiveShadow = true;

  const corniceCap = new THREE.Mesh(
    new THREE.CylinderGeometry(1.40, 1.32, 0.11, 16),
    mats.blackBasaltMat,
  );
  corniceCap.position.y = 1.135;
  corniceCap.castShadow = true;
  trishul.add(brickDrum, corniceCap);

  for (let k = 0; k < 8; k++) {
    const ang = (k / 8) * Math.PI * 2;
    const px = Math.cos(ang) * 1.34;
    const pz = Math.sin(ang) * 1.34;
    const pil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.082, 0.092, 0.44, 8),
      mats.granitePlinthMat,
    );
    pil.position.set(px, 0.86, pz);
    const pilBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.105, 0.115, 0.05, 8),
      mats.blackBasaltMat,
    );
    pilBase.position.set(px, 0.665, pz);
    const pilCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.112, 0.092, 0.055, 8),
      mats.blackBasaltMat,
    );
    pilCap.position.set(px, 1.06, pz);
    trishul.add(pil, pilBase, pilCap);

    const medAng = ang + Math.PI / 8;
    const medRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.115, 0.022, 8, 16),
      tMats.repousseGold,
    );
    medRing.rotation.y = -medAng + Math.PI * 0.5;
    medRing.position.set(Math.cos(medAng) * 1.34, 0.86, Math.sin(medAng) * 1.34);
    const medBoss = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), tMats.brightGold);
    medBoss.position.set(Math.cos(medAng) * 1.35, 0.86, Math.sin(medAng) * 1.35);
    trishul.add(medRing, medBoss);
  }

  // 4 Cardinal Brass Padma Diyo Offering Lamps seated on stepped stone projections around plinth
  const diyoChaliceGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.005, 0.0),
      new THREE.Vector2(0.095, 0.0),
      new THREE.Vector2(0.075, 0.032),
      new THREE.Vector2(0.038, 0.068),
      new THREE.Vector2(0.054, 0.088),
      new THREE.Vector2(0.038, 0.110),
      new THREE.Vector2(0.088, 0.150),
      new THREE.Vector2(0.110, 0.175),
      new THREE.Vector2(0.095, 0.178),
      new THREE.Vector2(0.068, 0.145),
      new THREE.Vector2(0.005, 0.135),
    ],
    20,
  );
  diyoChaliceGeo.computeVertexNormals();

  for (let d = 0; d < 4; d++) {
    const da = (d / 4) * Math.PI * 2 + Math.PI * 0.25;
    const dx = Math.cos(da) * 1.90;
    const dz = Math.sin(da) * 1.90;

    const dPed1 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.165, 0.185, 0.09, 8),
      mats.granitePlinthMat,
    );
    dPed1.position.set(dx, 0.285, dz);
    const dPed2 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.135, 0.155, 0.09, 8),
      mats.blackBasaltMat,
    );
    dPed2.position.set(dx, 0.375, dz);
    const dCup = new THREE.Mesh(diyoChaliceGeo, tMats.repousseGold);
    dCup.position.set(dx, 0.42, dz);
    trishul.add(dPed1, dPed2, dCup);

    const dFire = createRealisticDiyoFireRig({
      flameRadius: 0.036,
      flameHeight: 0.165,
      includeGheeBowlRadius: 0.088,
      includeWick: true,
      haloScale: 0.44,
      wickLeanZ: 0.05,
    });
    dFire.position.set(dx, 0.585, dz);
    trishul.add(dFire);
  }

  // Warm flickering ritual light crowning the Trishul altar pedestal
  const altarLight = new THREE.PointLight(0xffac52, 1.15, 9.5, 1.75);
  altarLight.position.set(0, 1.48, 0);
  altarLight.userData.warmFlicker = true;
  altarLight.userData.flickerAmp = 0.08;
  altarLight.userData.intensityScale = 0.52;
  beaconLights.push(altarLight);

  // Tier 4: Turned Padmapitha Lotus Altar Cushion with flat Kalash shelf (y = 1.19..1.52)
  const altarPadGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.04, 0.0),
      new THREE.Vector2(1.16, 0.0),
      new THREE.Vector2(1.18, 0.06),
      new THREE.Vector2(0.84, 0.06),
      new THREE.Vector2(0.76, 0.20),
      new THREE.Vector2(0.82, 0.28),
      new THREE.Vector2(0.54, 0.34),
      new THREE.Vector2(0.04, 0.34),
    ],
    28,
  );
  altarPadGeo.computeVertexNormals();
  const altarPad = new THREE.Mesh(altarPadGeo, mats.granitePlinthMat);
  altarPad.position.y = 1.19;
  altarPad.castShadow = true;
  trishul.add(altarPad);

  // Carved stone bead dentil molding around the outer Kalash shelf rim
  for (let b = 0; b < 36; b++) {
    const ba = (b / 36) * Math.PI * 2;
    const dentil = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), mats.blackBasaltMat);
    dentil.position.set(Math.cos(ba) * 1.17, 1.23, Math.sin(ba) * 1.17);
    trishul.add(dentil);
  }

  // 20 broad overlapping bronze & gilded lotus petals gracefully cradling the socket collar
  for (let p = 0; p < 20; p++) {
    const pa = (p / 20) * Math.PI * 2;
    const gPetal = new THREE.Mesh(
      broadPetalGeo,
      p % 2 === 0 ? tMats.repousseGold : tMats.agedBronze,
    );
    gPetal.rotation.order = 'YXZ';
    gPetal.rotation.y = Math.PI * 0.5 - pa;
    gPetal.rotation.x = 0.94;
    gPetal.scale.set(0.66, 0.72, 0.68);
    gPetal.position.set(Math.cos(pa) * 0.56, 1.43, Math.sin(pa) * 0.56);
    trishul.add(gPetal);
  }

  // Fresh clustered Marigold Flower Offering Garland around the altar seat (32 rosettes + 8 mango leaves)
  for (let m = 0; m < 32; m++) {
    const ma = (m / 32) * Math.PI * 2;
    const rad = 0.71 + (m % 2 === 0 ? 0.015 : -0.015);
    const flower = new THREE.Mesh(
      blossomGeo,
      m % 2 === 0 ? tMats.saffronMarigold : tMats.yellowMarigold,
    );
    flower.scale.set(1.22, 0.92, 1.22);
    flower.rotation.set(m * 0.7, ma, m * 0.4);
    flower.position.set(Math.cos(ma) * rad, 1.485 + (m % 2) * 0.012, Math.sin(ma) * rad);
    trishul.add(flower);

    if (m % 4 === 0) {
      const leaf = new THREE.Mesh(mangoLeafGeo, tMats.mangoLeaf);
      leaf.scale.setScalar(0.85);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = Math.PI * 0.5 - ma;
      leaf.rotation.x = 1.25;
      leaf.position.set(Math.cos(ma) * 0.73, 1.47, Math.sin(ma) * 0.73);
      trishul.add(leaf);
    }
  }

  // 4 ornate 32-seg Purna Kalash urns on octagonal stone coasters with broad draped mango leaves & fibrous coconuts
  const miniKalashGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.005, 0.0),
      new THREE.Vector2(0.068, 0.0),
      new THREE.Vector2(0.072, 0.016),
      new THREE.Vector2(0.056, 0.032),
      new THREE.Vector2(0.106, 0.088),
      new THREE.Vector2(0.110, 0.125),
      new THREE.Vector2(0.088, 0.162),
      new THREE.Vector2(0.048, 0.195),
      new THREE.Vector2(0.078, 0.228),
      new THREE.Vector2(0.082, 0.236),
      new THREE.Vector2(0.056, 0.232),
      new THREE.Vector2(0.012, 0.218),
    ],
    32,
  );
  miniKalashGeo.computeVertexNormals();
  for (let k = 0; k < 4; k++) {
    const ka = (k / 4) * Math.PI * 2;
    const kx = Math.cos(ka) * 0.99;
    const kz = Math.sin(ka) * 0.99;

    const coaster = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.105, 0.024, 8),
      mats.blackBasaltMat,
    );
    coaster.position.set(kx, 1.262, kz);
    trishul.add(coaster);

    const urn = new THREE.Mesh(miniKalashGeo, tMats.repousseGold);
    urn.position.set(kx, 1.274, kz);
    urn.castShadow = true;
    trishul.add(urn);

    // Ornate raised bronze belly band & golden beaded shoulder ring on the Kalash vessel
    const bellyBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.108, 0.009, 8, 28),
      tMats.agedBronze,
    );
    bellyBand.rotation.x = Math.PI * 0.5;
    bellyBand.position.set(kx, 1.385, kz);

    // Sacred crimson Mauli thread tied around Kalash neck
    const mauliNeck = new THREE.Mesh(
      new THREE.TorusGeometry(0.054, 0.008, 8, 22),
      mats.crimsonClothMat,
    );
    mauliNeck.rotation.x = Math.PI * 0.5;
    mauliNeck.position.set(kx, 1.468, kz);
    trishul.add(bellyBand, mauliNeck);

    // Fibrous 32-segment sacred coconut + top coir tuft
    const coconut = new THREE.Mesh(
      new THREE.SphereGeometry(0.056, 24, 18),
      tMats.coconutMat,
    );
    coconut.scale.set(0.94, 1.24, 0.94);
    coconut.position.set(kx, 1.535, kz);
    const coirTuft = new THREE.Mesh(
      new THREE.ConeGeometry(0.016, 0.032, 7),
      tMats.coconutMat,
    );
    coirTuft.position.set(kx, 1.608, kz);
    trishul.add(coconut, coirTuft);

    // Outward Tripundra (3 crisp white Vibhuti horizontal bars + crimson Bindu) on Kalash belly
    const tripundraGroup = new THREE.Group();
    tripundraGroup.position.set(kx + Math.cos(ka) * 0.108, 1.41, kz + Math.sin(ka) * 0.108);
    tripundraGroup.rotation.y = Math.PI * 0.5 - ka;
    for (const ty of [-0.011, 0, 0.011]) {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.044, 0.004, 0.006),
        tMats.vibhutiWhite,
      );
      bar.position.y = ty;
      tripundraGroup.add(bar);
    }
    const bindu = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 6), mats.sindoorMat);
    bindu.position.set(0, 0, 0.004);
    tripundraGroup.add(bindu);
    trishul.add(tripundraGroup);

    // 6 broad realistic mango leaves fanning outward & draping cleanly over Kalash rim
    for (let ml = 0; ml < 6; ml++) {
      const mla = (ml / 6) * Math.PI * 2 + ka + 0.25;
      const mLeaf = new THREE.Mesh(mangoLeafGeo, tMats.mangoLeaf);
      mLeaf.scale.setScalar(0.95);
      mLeaf.rotation.order = 'YXZ';
      mLeaf.rotation.y = Math.PI * 0.5 - mla;
      mLeaf.rotation.x = 1.42;
      mLeaf.position.set(kx + Math.cos(mla) * 0.056, 1.495, kz + Math.sin(mla) * 0.056);
      trishul.add(mLeaf);
    }

    // Small marigold flowers placed neatly around Kalash base
    for (let kf = 0; kf < 6; kf++) {
      const kfa = (kf / 6) * Math.PI * 2 + ka;
      const kfMesh = new THREE.Mesh(
        blossomGeo,
        kf % 2 === 0 ? tMats.saffronMarigold : tMats.yellowMarigold,
      );
      kfMesh.scale.set(0.45, 0.35, 0.45);
      kfMesh.position.set(kx + Math.cos(kfa) * 0.102, 1.268, kz + Math.sin(kfa) * 0.102);
      trishul.add(kfMesh);
    }
  }

  // Cast-bronze octagonal socket collar with 8 gold rosette bolts (y = 1.50..1.74)
  const socketCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.35, 0.24, 8),
    tMats.agedBronze,
  );
  socketCollar.position.y = 1.62;
  socketCollar.castShadow = true;
  trishul.add(socketCollar);
  for (let b = 0; b < 8; b++) {
    const ba = (b / 8) * Math.PI * 2 + Math.PI / 8;
    const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), tMats.brightGold);
    bolt.position.set(Math.cos(ba) * 0.31, 1.61, Math.sin(ba) * 0.31);
    trishul.add(bolt);
  }

  // =========================================================================
  // 2. CONTOURED CAST-GOLD DANDA SHAFT, ASTRAGAL COLLARS & COILED NAGA (y = 1.72..6.12m)
  // =========================================================================
  const shaftGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.01, 0.0),
      new THREE.Vector2(0.22, 0.0),
      new THREE.Vector2(0.23, 0.10),
      new THREE.Vector2(0.16, 0.22),
      new THREE.Vector2(0.145, 0.72),
      new THREE.Vector2(0.162, 0.76),
      new THREE.Vector2(0.140, 0.80),
      new THREE.Vector2(0.132, 1.92),
      new THREE.Vector2(0.152, 1.96),
      new THREE.Vector2(0.128, 2.00),
      new THREE.Vector2(0.122, 3.30),
      new THREE.Vector2(0.144, 3.34),
      new THREE.Vector2(0.118, 3.38),
      new THREE.Vector2(0.114, 4.18),
      new THREE.Vector2(0.152, 4.30),
      new THREE.Vector2(0.220, 4.40),
      new THREE.Vector2(0.01, 4.40),
    ],
    28,
  );
  shaftGeo.computeVertexNormals();
  const mainShaft = new THREE.Mesh(shaftGeo, tMats.repousseGold);
  mainShaft.position.y = 1.72;
  mainShaft.castShadow = true;
  trishul.add(mainShaft);

  // 3 Ornamental Astragal Bronze/Gold Lotus Collars along the shaft
  for (const collarY of [2.48, 3.68, 5.06]) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.158, 0.026, 8, 22),
      tMats.agedBronze,
    );
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = collarY;
    trishul.add(ring);

    for (let bd = 0; bd < 12; bd++) {
      const ba = (bd / 12) * Math.PI * 2;
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.020, 7, 6), tMats.brightGold);
      bead.position.set(Math.cos(ba) * 0.175, collarY, Math.sin(ba) * 0.175);
      trishul.add(bead);
    }
    for (let lp = 0; lp < 10; lp++) {
      const la = (lp / 10) * Math.PI * 2;
      const pMesh = new THREE.Mesh(petalGeo, tMats.repousseGold);
      pMesh.rotation.order = 'YXZ';
      pMesh.rotation.y = Math.PI * 0.5 - la;
      pMesh.rotation.x = 0.25;
      pMesh.scale.setScalar(0.56);
      pMesh.position.set(Math.cos(la) * 0.145, collarY + 0.02, Math.sin(la) * 0.145);
      trishul.add(pMesh);
    }
  }

  // Coiled Vasuki Naga Cobra wrapping 2.1 turns cleanly below y=3.68 collar, then arching OUTSIDE collar to present detailed King Cobra head
  const nagaPts: THREE.Vector3[] = [];
  const coilSteps = 44;
  for (let i = 0; i <= coilSteps; i++) {
    const u = i / coilSteps;
    const ang = u * Math.PI * 4.2 + 0.45;
    // Whip-tail starts flush on shaft (0.132), wraps snugly (0.162) from y=2.56..3.50 below collar
    const rad = i < 5 ? 0.132 + (i / 5) * 0.030 : 0.162;
    const ny = 2.56 + u * 0.94;
    nagaPts.push(new THREE.Vector3(Math.cos(ang) * rad, ny, Math.sin(ang) * rad));
  }
  // Sweep gracefully outward around the y=3.68 lotus collar (r=0.24) so snake NEVER clips through collar!
  nagaPts.push(new THREE.Vector3(-0.20, 3.58, 0.14));
  nagaPts.push(new THREE.Vector3(-0.24, 3.70, 0.20));
  nagaPts.push(new THREE.Vector3(-0.25, 3.84, 0.26));
  nagaPts.push(new THREE.Vector3(-0.24, 3.94, 0.29));
  const nagaCurve = new THREE.CatmullRomCurve3(nagaPts);
  const nagaBodyGeo = buildTaperedSerpentBodyGeo(nagaCurve, 68, 14);
  const nagaBody = new THREE.Mesh(nagaBodyGeo, tMats.nagaBronze);
  nagaBody.castShadow = true;
  trishul.add(nagaBody);

  // Sculpted golden ventral/lateral scute plates hugging the serpent flush along the coil (radial-stabilized, zero Frenet twist)
  const ribTangent = new THREE.Vector3();
  const outRadial = new THREE.Vector3();
  const rightAxis = new THREE.Vector3();
  const localOut = new THREE.Vector3();
  const rotMat = new THREE.Matrix4();
  for (let r = 8; r <= 35; r++) {
    const u = r / 38;
    const pt = nagaCurve.getPointAt(u);
    nagaCurve.getTangentAt(u, ribTangent).normalize();
    outRadial.set(pt.x, 0, pt.z);
    if (outRadial.lengthSq() < 1e-6) outRadial.set(0, 0, 1);
    outRadial.normalize();
    rightAxis.crossVectors(ribTangent, outRadial).normalize();
    localOut.crossVectors(rightAxis, ribTangent).normalize();

    let baseR: number;
    if (u < 0.20) {
      baseR = 0.004 + Math.pow(u / 0.20, 0.78) * 0.033;
    } else if (u < 0.82) {
      baseR = 0.037 + Math.sin(((u - 0.20) / 0.62) * Math.PI) * 0.006;
    } else {
      baseR = 0.037 - ((u - 0.82) / 0.18) * 0.010;
    }

    const scute = new THREE.Mesh(
      new THREE.TorusGeometry(baseR * 0.99, 0.0036, 6, 12, Math.PI * 0.92),
      tMats.nagaBellyGold,
    );
    scute.position.copy(pt);
    // Orient torus arc center (theta = PI * 0.46) directly along localOut, ring plane perpendicular to ribTangent
    rotMat.makeBasis(rightAxis, localOut, ribTangent);
    scute.quaternion.setFromRotationMatrix(rotMat);
    scute.rotateZ(Math.PI * 0.04);
    trishul.add(scute);
  }

  // Sculpted 3D Concave King Cobra Hood & Anatomical Head (Zero flat coin disc!)
  const nagaHeadGroup = new THREE.Group();
  nagaHeadGroup.position.set(-0.24, 3.92, 0.29);
  nagaHeadGroup.rotation.y = 0.28;

  // Seamless anatomical throat collar bridging nagaBody curve tip into base of cobra hood
  const neckCollar = new THREE.Mesh(
    new THREE.SphereGeometry(0.031, 12, 10),
    tMats.nagaHeadMat,
  );
  neckCollar.scale.set(1.0, 1.35, 0.92);
  neckCollar.position.set(0, 0.014, 0.004);
  nagaHeadGroup.add(neckCollar);

  const nagaHood = new THREE.Mesh(nagaHoodGeo, tMats.nagaHeadMat);
  nagaHood.castShadow = true;
  nagaHeadGroup.add(nagaHood);

  // 5 raised radial anatomical hood-ribs sampled strictly flush on the concave inner cobra hood
  for (let hr = -2; hr <= 2; hr++) {
    const u = hr * 0.34;
    const ribPts: THREE.Vector3[] = [];
    for (let s = 0; s <= 6; s++) {
      const v = THREE.MathUtils.lerp(0.10, 0.84, s / 6);
      ribPts.push(sampleCobraHoodPoint(u, v, 1, 0.002));
    }
    const hRib = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribPts), 10, 0.0036, 6, false),
      tMats.nagaBellyGold,
    );
    nagaHeadGroup.add(hRib);
  }

  // 7 curved golden ventral throat scutes hugging flush across inner hood face (zero protruding cylinders!)
  for (let vs = 0; vs < 7; vs++) {
    const v = 0.08 + vs * 0.072;
    const platePts: THREE.Vector3[] = [];
    for (let s = 0; s <= 6; s++) {
      const u = THREE.MathUtils.lerp(-0.48, 0.48, s / 6);
      platePts.push(sampleCobraHoodPoint(u, v, 1, 0.0035));
    }
    const vPlate = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(platePts), 8, 0.0034, 6, false),
      tMats.nagaBellyGold,
    );
    nagaHeadGroup.add(vPlate);
  }

  // Golden Binocellate Cobra Spectacle markings curved flush on the back of the hood
  const specPts: THREE.Vector3[] = [];
  for (let s = 0; s <= 10; s++) {
    const t = s / 10;
    const ang = THREE.MathUtils.lerp(-Math.PI * 0.82, Math.PI * 0.82, t);
    const u = Math.sin(ang) * 0.44;
    const v = 0.56 - Math.cos(ang) * 0.14;
    specPts.push(sampleCobraHoodPoint(u, v, -1, 0.003));
  }
  const specArc = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(specPts), 14, 0.0042, 6, false),
    tMats.nagaBellyGold,
  );
  nagaHeadGroup.add(specArc);

  // Nagamani sacred crown jewel perched above cobra brow
  const nagaCrownBase = new THREE.Mesh(
    new THREE.TorusGeometry(0.018, 0.006, 6, 12),
    tMats.brightGold,
  );
  nagaCrownBase.rotation.x = Math.PI * 0.4;
  nagaCrownBase.position.set(0, 0.268, 0.036);
  const nagaCrownGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.016, 0),
    mats.sindoorMat,
  );
  nagaCrownGem.position.set(0, 0.276, 0.038);
  nagaHeadGroup.add(nagaCrownBase, nagaCrownGem);

  // Anatomical King Cobra Head projecting forward from upper hood
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.215, 0.028);
  headPivot.rotation.x = 0.18;

  const upperSkull = new THREE.Mesh(nagaSkullGeo, tMats.nagaHeadMat);
  upperSkull.castShadow = true;
  headPivot.add(upperSkull);

  // Chiseled golden forehead shield scale & nostrils
  const browShield = new THREE.Mesh(
    new THREE.BoxGeometry(0.032, 0.006, 0.042),
    tMats.nagaBellyGold,
  );
  browShield.position.set(0, 0.026, 0.058);
  headPivot.add(browShield);

  for (const sx of [-1, 1]) {
    // Deep-set gleaming amber eyeball + vertical black slit pupil under brow ridge
    const eyeSocket = new THREE.Mesh(
      new THREE.SphereGeometry(0.012, 10, 8),
      tMats.eyeAmber,
    );
    eyeSocket.position.set(sx * 0.034, 0.014, 0.068);
    const slitPupil = new THREE.Mesh(
      new THREE.BoxGeometry(0.003, 0.015, 0.006),
      tMats.pupilMat,
    );
    slitPupil.position.set(sx * 0.038, 0.014, 0.075);

    // Dual snout nostrils
    const nostril = new THREE.Mesh(
      new THREE.SphereGeometry(0.0035, 6, 5),
      tMats.pupilMat,
    );
    nostril.position.set(sx * 0.013, 0.012, 0.125);

    // Curved ivory fangs descending from upper jaw
    const fang = new THREE.Mesh(
      new THREE.ConeGeometry(0.0042, 0.026, 6),
      tMats.parchmentSkin,
    );
    fang.rotation.x = Math.PI + 0.22;
    fang.position.set(sx * 0.016, -0.018, 0.106);

    headPivot.add(eyeSocket, slitPupil, nostril, fang);
  }

  // Hinged open lower mandible + crimson inner mouth + true Y-forked tongue
  const jawGroup = new THREE.Group();
  jawGroup.position.set(0, -0.008, 0.015);
  jawGroup.rotation.x = 0.34;
  const lowerJaw = new THREE.Mesh(nagaSkullGeo, tMats.nagaHeadMat);
  lowerJaw.scale.set(0.84, 0.62, 0.88);
  lowerJaw.rotation.z = Math.PI;
  lowerJaw.position.y = -0.004;
  const mouthCavity = new THREE.Mesh(
    new THREE.BoxGeometry(0.034, 0.010, 0.068),
    tMats.innerMouthMat,
  );
  mouthCavity.position.set(0, 0.004, 0.052);
  jawGroup.add(lowerJaw, mouthCavity);

  // Forked crimson tongue projecting out of open mouth
  const tongueStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0028, 0.0036, 0.055, 6),
    mats.crimsonClothMat,
  );
  tongueStem.rotation.x = Math.PI * 0.52;
  tongueStem.position.set(0, 0.002, 0.118);
  jawGroup.add(tongueStem);
  for (const fx of [-1, 1]) {
    const forkTip = new THREE.Mesh(
      new THREE.ConeGeometry(0.0026, 0.024, 5),
      mats.crimsonClothMat,
    );
    forkTip.rotation.x = Math.PI * 0.54;
    forkTip.rotation.z = fx * -0.45;
    forkTip.position.set(fx * 0.007, 0.0, 0.152);
    jawGroup.add(forkTip);
  }
  headPivot.add(jawGroup);
  nagaHeadGroup.add(headPivot);
  trishul.add(nagaHeadGroup);

  // Spiraled fresh Marigold Blossom Garland around upper shaft (30 clustered flowers + leaves, y = 5.14..5.78)
  for (let i = 0; i <= 29; i++) {
    const u = i / 29;
    const a = u * Math.PI * 3.0;
    const rad = 0.148;
    const fy = 5.15 + u * 0.62;
    const flower = new THREE.Mesh(
      blossomGeo,
      i % 2 === 0 ? tMats.saffronMarigold : tMats.yellowMarigold,
    );
    flower.scale.set(0.86, 0.72, 0.86);
    flower.rotation.set(i * 0.6, a, i * 0.5);
    flower.position.set(Math.cos(a) * rad, fy, Math.sin(a) * rad);
    trishul.add(flower);

    if (i % 5 === 2) {
      const leaf = new THREE.Mesh(leafGeo, tMats.mangoLeaf);
      leaf.scale.set(0.75, 0.85, 0.25);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = Math.PI * 0.5 - a;
      leaf.rotation.x = 0.95;
      leaf.position.set(Math.cos(a) * (rad + 0.03), fy - 0.01, Math.sin(a) * (rad + 0.03));
      trishul.add(leaf);
    }
  }

  // =========================================================================
  // 3. SCULPTED 3-PRONGED GOLDEN TRISHUL CROWN (y = 5.95..8.42m)
  // =========================================================================
  // Lotus Calyx Hub & Makara Sockets (y = 5.98..6.34)
  for (let lp = 0; lp < 12; lp++) {
    const la = (lp / 12) * Math.PI * 2;
    const hubPetal = new THREE.Mesh(petalGeo, tMats.brightGold);
    hubPetal.rotation.order = 'YXZ';
    hubPetal.rotation.y = Math.PI * 0.5 - la;
    hubPetal.rotation.x = 0.52;
    hubPetal.scale.setScalar(0.92);
    hubPetal.position.set(Math.cos(la) * 0.19, 6.02, Math.sin(la) * 0.19);
    trishul.add(hubPetal);
  }

  const hubCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.036, 10, 22),
    tMats.agedBronze,
  );
  hubCollar.rotation.x = Math.PI * 0.5;
  hubCollar.position.y = 6.12;
  const hubSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.20, 18, 14),
    tMats.repousseGold,
  );
  hubSphere.scale.set(1.18, 0.92, 0.85);
  hubSphere.position.y = 6.18;
  trishul.add(hubCollar, hubSphere);

  // Crescent Moon (Chandrakala) & Shiva Tripundra emblem on front/back of Trishul hub
  for (const sz of [-1, 1]) {
    const moonCurve = new THREE.Mesh(
      new THREE.TorusGeometry(0.095, 0.018, 8, 16, Math.PI * 1.15),
      tMats.brightGold,
    );
    moonCurve.rotation.z = Math.PI * 0.92;
    moonCurve.position.set(0, 6.21, sz * 0.168);
    const bindi = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), mats.sindoorMat);
    bindi.position.set(0, 6.19, sz * 0.175);
    trishul.add(moonCurve, bindi);
  }

  // Central Double-Edged Hollow-Ground Temple Spear Blade (Madhya Shula: y = 6.30..8.38)
  const bladeBaseRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.135, 0.026, 8, 18),
    tMats.agedBronze,
  );
  bladeBaseRing.rotation.x = Math.PI * 0.5;
  bladeBaseRing.position.y = 6.31;
  const bladeHilt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.088, 0.125, 0.12, 12),
    tMats.agedBronze,
  );
  bladeHilt.position.y = 6.34;
  const centralBlade = new THREE.Mesh(centralBladeGeo, tMats.repousseGold);
  centralBlade.position.y = 6.32;
  centralBlade.castShadow = true;

  // Tapered bronze fuller ridge embedded cleanly along lower-mid spine of Madhya Shula
  const centralRib = new THREE.Mesh(
    new THREE.ConeGeometry(0.028, 1.48, 4),
    tMats.agedBronze,
  );
  centralRib.scale.set(0.85, 1.0, 2.25);
  centralRib.position.y = 7.06;
  trishul.add(bladeBaseRing, bladeHilt, centralBlade, centralRib);

  // Twin Sweeping S-Curved Outer Prongs (Parshva Shula) with Makara Sockets & Carved Spear Blades
  for (const sx of [-1, 1]) {
    // Makara dragon head volute collar gripping the prong root
    const makaraHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.115, 12, 10),
      tMats.agedBronze,
    );
    makaraHead.scale.set(1.25, 0.95, 0.88);
    makaraHead.position.set(sx * 0.25, 6.16, 0);
    const makaraSnout = new THREE.Mesh(
      new THREE.TorusGeometry(0.068, 0.026, 8, 12, Math.PI),
      tMats.brightGold,
    );
    makaraSnout.rotation.z = sx * -0.5;
    makaraSnout.position.set(sx * 0.34, 6.22, 0);
    trishul.add(makaraHead, makaraSnout);

    // Sweeping golden outer prong arm ending smoothly upright into ferrule
    const prongCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.20, 6.16, 0),
      new THREE.Vector3(sx * 0.62, 6.18, 0),
      new THREE.Vector3(sx * 0.96, 6.50, 0),
      new THREE.Vector3(sx * 1.02, 6.96, 0),
      new THREE.Vector3(sx * 0.90, 7.38, 0),
    ]);
    const prongArm = new THREE.Mesh(
      new THREE.TubeGeometry(prongCurve, 24, 0.066, 12, false),
      tMats.repousseGold,
    );
    prongArm.castShadow = true;

    // Flared bronze lotus ferrule aligned along prong tangent (tilted inward ~0.24 rad)
    const prongCuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.068, 0.085, 14),
      tMats.agedBronze,
    );
    prongCuff.position.set(sx * 0.90, 7.38, 0);
    prongCuff.rotation.z = sx * 0.24;

    const cuffRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.082, 0.018, 8, 16),
      tMats.brightGold,
    );
    cuffRing.position.set(sx * 0.90, 7.36, 0);
    cuffRing.rotation.x = Math.PI * 0.5;
    cuffRing.rotation.y = sx * -0.24;

    // Lofted hollow-ground crescent-leaf blade matching tangent cleanly (no negative scale!)
    const outerBlade = new THREE.Mesh(
      sx === -1 ? outerBladeLeftGeo : outerBladeRightGeo,
      tMats.repousseGold,
    );
    outerBlade.position.set(sx * 0.89, 7.38, 0);
    outerBlade.rotation.z = sx * 0.20;
    outerBlade.castShadow = true;

    trishul.add(prongArm, prongCuff, cuffRing, outerBlade);
  }

  // =========================================================================
  // 4. ULTRA-DETAILED HOURGLASS DAMARU DRUM ON BRONZE GIMBAL BRACKET (y = 5.20..5.88m)
  // =========================================================================
  const damaruCenter = new THREE.Vector3(0.54, 5.54, 0.02);

  // Sculpted bronze S-bracket mounting Damaru cleanly clear of silk banners
  const bracketCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.11, 5.54, 0),
    new THREE.Vector3(0.28, 5.49, 0.01),
    new THREE.Vector3(0.42, 5.54, 0.02),
    new THREE.Vector3(0.50, 5.54, 0.02),
  ]);
  const bracketArm = new THREE.Mesh(
    new THREE.TubeGeometry(bracketCurve, 12, 0.024, 8, false),
    tMats.agedBronze,
  );
  const bracketCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.136, 0.024, 8, 18),
    tMats.agedBronze,
  );
  bracketCollar.rotation.x = Math.PI * 0.5;
  bracketCollar.position.y = 5.54;
  trishul.add(bracketArm, bracketCollar);

  const damaruGroup = new THREE.Group();
  damaruGroup.name = 'TrishulDamaruDrum';
  damaruGroup.position.copy(damaruCenter);
  damaruGroup.rotation.z = -0.14;

  // Turned 28-segment solid watertight concave hourglass shell (closed poles + welded seam normals)
  const damaruShellGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.001, -0.278),
      new THREE.Vector2(0.265, -0.278),
      new THREE.Vector2(0.275, -0.25),
      new THREE.Vector2(0.220, -0.17),
      new THREE.Vector2(0.125, -0.08),
      new THREE.Vector2(0.068, 0.0),
      new THREE.Vector2(0.125, 0.08),
      new THREE.Vector2(0.220, 0.17),
      new THREE.Vector2(0.275, 0.25),
      new THREE.Vector2(0.265, 0.278),
      new THREE.Vector2(0.001, 0.278),
    ],
    28,
  );
  weldLatheSeamNormals(damaruShellGeo, 28);
  const damaruShell = new THREE.Mesh(damaruShellGeo, tMats.rosewoodShell);
  damaruShell.castShadow = true;
  damaruGroup.add(damaruShell);

  // Taut parchment drumheads, Syahi struck centers, rawhide rim hoops & 16 brass eyelets
  const lacingR = 0.268;
  const lacingY = 0.265;
  for (const sy of [-1, 1]) {
    const headSkin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.258, 0.258, 0.014, 24),
      tMats.parchmentSkin,
    );
    headSkin.position.y = sy * 0.278;

    const syahiSpot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.086, 0.086, 0.017, 18),
      tMats.syahiInk,
    );
    syahiSpot.position.y = sy * 0.279;

    const rimHoop = new THREE.Mesh(
      new THREE.TorusGeometry(0.268, 0.019, 8, 26),
      tMats.brightGold,
    );
    rimHoop.rotation.x = Math.PI * 0.5;
    rimHoop.position.y = sy * 0.268;
    damaruGroup.add(headSkin, syahiSpot, rimHoop);

    for (let e = 0; e < 16; e++) {
      const ea = (e / 16) * Math.PI * 2;
      const eyelet = new THREE.Mesh(
        new THREE.SphereGeometry(0.012, 6, 5),
        tMats.agedBronze,
      );
      eyelet.position.set(Math.cos(ea) * lacingR, sy * lacingY, Math.sin(ea) * lacingR);
      damaruGroup.add(eyelet);
    }
  }

  // 16 Zig-zag rawhide tension lacing cords spanning top and bottom hoops cleanly
  const cordTop = new THREE.Vector3();
  const cordBot = new THREE.Vector3();
  const cordMid = new THREE.Vector3();
  const upVec = new THREE.Vector3(0, 1, 0);
  const cordDir = new THREE.Vector3();
  for (let c = 0; c < 16; c++) {
    const aTop = (c / 16) * Math.PI * 2;
    const aBot = ((c + (c % 2 === 0 ? 1 : -1)) / 16) * Math.PI * 2;
    cordTop.set(Math.cos(aTop) * lacingR, lacingY, Math.sin(aTop) * lacingR);
    cordBot.set(Math.cos(aBot) * lacingR, -lacingY, Math.sin(aBot) * lacingR);
    cordMid.addVectors(cordTop, cordBot).multiplyScalar(0.5);
    const len = cordTop.distanceTo(cordBot);
    cordDir.subVectors(cordTop, cordBot).normalize();
    const cord = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0065, 0.0065, len, 5),
      tMats.rawhideCord,
    );
    cord.position.copy(cordMid);
    cord.quaternion.setFromUnitVectors(upVec, cordDir);
    damaruGroup.add(cord);
  }

  // Crimson silk waist wrap + twin swinging knotted brass striker cords
  const waistWrap = new THREE.Mesh(
    new THREE.TorusGeometry(0.078, 0.025, 8, 20),
    mats.crimsonClothMat,
  );
  waistWrap.rotation.x = Math.PI * 0.5;
  const waistGold = new THREE.Mesh(
    new THREE.TorusGeometry(0.095, 0.010, 6, 18),
    tMats.brightGold,
  );
  waistGold.rotation.x = Math.PI * 0.5;
  damaruGroup.add(waistWrap, waistGold);

  for (const sx of [-1, 1]) {
    const strikerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.08, 0, 0.06),
      new THREE.Vector3(sx * 0.19, -0.09, 0.14),
      new THREE.Vector3(sx * 0.25, -0.22, 0.11),
    ]);
    const strikerCord = new THREE.Mesh(
      new THREE.TubeGeometry(strikerCurve, 10, 0.0085, 6, false),
      tMats.rawhideCord,
    );
    const strikerBead = new THREE.Mesh(
      new THREE.SphereGeometry(0.028, 10, 8),
      tMats.brightGold,
    );
    strikerBead.position.set(sx * 0.25, -0.22, 0.11);
    const strikerKnot = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 8, 6),
      mats.crimsonClothMat,
    );
    strikerKnot.position.set(sx * 0.24, -0.19, 0.12);
    damaruGroup.add(strikerCord, strikerBead, strikerKnot);
  }
  trishul.add(damaruGroup);

  // =========================================================================
  // 5. DRAPED SWALLOWTAIL CRIMSON SILK PATAKA BANNERS WITH GOLD TRIM (y = 3.86..5.90m)
  // =========================================================================
  const crossbar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.020, 0.020, 0.44, 10),
    tMats.agedBronze,
  );
  crossbar.rotation.z = Math.PI * 0.5;
  crossbar.position.set(0, 5.90, 0.18);
  trishul.add(crossbar);

  const bannerGeo = buildSwallowtailBannerGeo(0.132, 1.98);
  const bannerTrimGeo = buildSwallowtailBannerGeo(0.160, 2.02);
  // Make crimson silk double-sided so banners look rich from front and back
  const silkMat = mats.crimsonClothMat.clone();
  silkMat.side = THREE.DoubleSide;
  const goldTrimDouble = tMats.repousseGold.clone();
  goldTrimDouble.side = THREE.DoubleSide;

  const animatedBanners: THREE.Group[] = [];
  for (let b = 0; b < 2; b++) {
    const bx = b === 0 ? -0.16 : 0.16;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.030, 0.008, 6, 12),
      tMats.brightGold,
    );
    ring.position.set(bx, 5.90, 0.18);
    trishul.add(ring);

    const pivot = new THREE.Group();
    pivot.position.set(bx, 5.88, 0.18);
    pivot.userData.noMerge = true;
    pivot.userData.nonCollidable = true;

    const goldBorder = new THREE.Mesh(bannerTrimGeo, goldTrimDouble);
    goldBorder.position.z = 0;
    goldBorder.userData.noMerge = true;
    goldBorder.userData.nonCollidable = true;

    const clothFront = new THREE.Mesh(bannerGeo, silkMat);
    clothFront.position.set(0, -0.003, 0.009);
    clothFront.castShadow = true;
    clothFront.userData.noMerge = true;
    clothFront.userData.nonCollidable = true;

    const clothBack = new THREE.Mesh(bannerGeo, silkMat);
    clothBack.position.set(0, -0.003, -0.009);
    clothBack.userData.noMerge = true;
    clothBack.userData.nonCollidable = true;

    // Twin beaded golden tassels attached directly at swallowtail outer tips + center notch ornament
    for (const tx of [-0.050, 0.050]) {
      const tipBead = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), tMats.brightGold);
      tipBead.position.set(tx, -1.965, 0.042);
      tipBead.userData.noMerge = true;
      const tipTassel = new THREE.Mesh(new THREE.ConeGeometry(0.017, 0.075, 8), tMats.brightGold);
      tipTassel.position.set(tx, -2.005, 0.042);
      tipTassel.userData.noMerge = true;
      pivot.add(tipBead, tipTassel);
    }
    const notchMedallion = new THREE.Mesh(
      new THREE.SphereGeometry(0.015, 8, 6),
      tMats.brightGold,
    );
    notchMedallion.position.set(0, -1.84, 0.036);
    notchMedallion.userData.noMerge = true;

    pivot.add(goldBorder, clothFront, clothBack, notchMedallion);
    trishul.add(pivot);
    animatedBanners.push(pivot);
  }

  const update = (elapsed: number, windSpeed = 0.6) => {
    const wind = Math.max(0.35, windSpeed);
    for (let i = 0; i < animatedBanners.length; i++) {
      const p = animatedBanners[i];
      p.rotation.z = Math.sin(elapsed * 2.4 + i * 1.1) * 0.09 * wind + (i === 0 ? -0.05 : 0.05);
      p.rotation.x = 0.08 + Math.cos(elapsed * 1.9 + i * 0.8) * 0.07 * wind;
    }
  };

  return {
    group: trishul,
    beaconLights,
    update,
  };
}
