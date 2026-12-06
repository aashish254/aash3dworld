import * as THREE from 'three';
import { createRealisticDiyoFireRig } from './janakiMandirCraft';
import {
  createCarvedLotusPetalGeometry,
  createMarigoldFloretGeometry,
} from './mayaDeviSculptureGeo';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { createUvScaledBox } from './pashupatinathFenceCraft';
import { PashupatinathPbrMaterials } from './pashupatinathTextures';
import type { PumdikotPbrMaterials } from './pumdikotTextures';

const _cTmp = new THREE.Color();
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

// Authentic gilded brass & oxidized bronze cavity palette for Pashupatinath Nandi (swapped cleanly for Pumdikot copy)
const PASHUPATI_GOLD_DARK = new THREE.Color(0x5c380a);
const PASHUPATI_GOLD_MID = new THREE.Color(0xc88e22);
const PASHUPATI_GOLD_BRIGHT = new THREE.Color(0xf6cf62);

const PASHUPATI_PATINA_DARK = new THREE.Color(0x211509);
const PASHUPATI_PATINA_MID = new THREE.Color(0x4a2f15);
const PASHUPATI_PATINA_CREST = new THREE.Color(0x825a27);

let NANDI_GOLD_DARK = PASHUPATI_GOLD_DARK;
let NANDI_GOLD_MID = PASHUPATI_GOLD_MID;
let NANDI_GOLD_BRIGHT = PASHUPATI_GOLD_BRIGHT;

let NANDI_PATINA_DARK = PASHUPATI_PATINA_DARK;
let NANDI_PATINA_MID = PASHUPATI_PATINA_MID;
let NANDI_PATINA_CREST = PASHUPATI_PATINA_CREST;

function hash2(x: number, y: number, seed = 41): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

/** Smooth periodic angular Gaussian pair symmetric around theta = 0 (zero derivative at seam). */
function symAnglePair(theta: number, center: number, width: number): number {
  const dPos = Math.atan2(Math.sin(theta - center), Math.cos(theta - center));
  const dNeg = Math.atan2(Math.sin(theta + center), Math.cos(theta + center));
  return Math.exp(-(dPos * dPos) / (width * width)) + Math.exp(-(dNeg * dNeg) / (width * width));
}

function angleSingle(theta: number, center: number, width: number): number {
  const d = Math.atan2(Math.sin(theta - center), Math.cos(theta - center));
  return Math.exp(-(d * d) / (width * width));
}

/**
 * Generates seamless chased hammered gilt-bronze normal & roughness DataTextures
 * (safe in both WebGL and headless Node unit tests).
 */
function getNandiCastBronzeTextures(): {
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
} {
  const normalMap = getCachedTexture('pashupati-nandi-bronze-normal', () => {
    const size = 128;
    const normData = new Uint8Array(size * size * 4);
    const heights = new Float32Array(size * size);

    for (let y = 0; y < size; y++) {
      const ny = (y / size) * Math.PI * 2;
      for (let x = 0; x < size; x++) {
        const nx = (x / size) * Math.PI * 2;
        const hammer =
          Math.sin(nx * 4.0 + Math.cos(ny * 3.0) * 0.45) * 0.22 +
          Math.cos(ny * 4.0 - Math.sin(nx * 3.0) * 0.45) * 0.22 +
          Math.sin(nx * 9.0 + ny * 5.0) * 0.10;
        const grain = (hash2(x, y, 59) - 0.5) * 0.12;
        heights[y * size + x] = hammer * 0.36 + grain;
      }
    }

    for (let y = 0; y < size; y++) {
      const ym = (y - 1 + size) % size;
      const yp = (y + 1) % size;
      for (let x = 0; x < size; x++) {
        const xm = (x - 1 + size) % size;
        const xp = (x + 1) % size;
        const dx = (heights[y * size + xp] - heights[y * size + xm]) * 0.75;
        const dy = (heights[yp * size + x] - heights[ym * size + x]) * 0.75;
        const invLen = 1.0 / Math.hypot(dx, dy, 1.0);
        const idx = (y * size + x) * 4;
        normData[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
        normData[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
        normData[idx + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
        normData[idx + 3] = 255;
      }
    }

    const tex = new THREE.DataTexture(normData, size, size, THREE.RGBAFormat);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 4);
    tex.colorSpace = THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  });

  const roughnessMap = getCachedTexture('pashupati-nandi-bronze-rough', () => {
    const size = 128;
    const roughData = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) {
      const ny = (y / size) * Math.PI * 2;
      for (let x = 0; x < size; x++) {
        const nx = (x / size) * Math.PI * 2;
        const hammer =
          Math.sin(nx * 4.0 + Math.cos(ny * 3.0) * 0.45) * 0.25 +
          Math.cos(ny * 4.0 - Math.sin(nx * 3.0) * 0.45) * 0.25;
        const grain = (hash2(x, y, 59) - 0.5) * 0.14;
        const rVal = Math.round(THREE.MathUtils.clamp(198 + hammer * 22 + grain * 28, 150, 242));
        const idx = (y * size + x) * 4;
        roughData[idx] = rVal;
        roughData[idx + 1] = rVal;
        roughData[idx + 2] = rVal;
        roughData[idx + 3] = 255;
      }
    }
    const tex = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 4);
    tex.colorSpace = THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  });

  return { normalMap, roughnessMap };
}

function applyUniformVertexColor(geo: THREE.BufferGeometry, color: THREE.Color): THREE.BufferGeometry {
  const pos = geo.getAttribute('position');
  if (!pos) return geo;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geo;
}

function applyCavityGradient(
  geo: THREE.BufferGeometry,
  cavityAt: (i: number, pos: THREE.BufferAttribute) => number,
  darkC = NANDI_GOLD_DARK,
  midC = NANDI_GOLD_MID,
  brightC = NANDI_GOLD_BRIGHT,
): THREE.BufferGeometry {
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const cav = THREE.MathUtils.clamp(cavityAt(i, pos), 0, 1);
    if (cav > 0.5) {
      _cTmp.lerpColors(midC, darkC, (cav - 0.5) * 2.0);
    } else {
      _cTmp.lerpColors(brightC, midC, cav * 2.0);
    }
    colors[i * 3] = _cTmp.r;
    colors[i * 3 + 1] = _cTmp.g;
    colors[i * 3 + 2] = _cTmp.b;
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geo;
}

/** Welds seam vertex normals across j=0 and j=vSteps for any (uSteps+1)*(vSteps+1) UV-wrapped loft. */
function weldLoftSeamNormals(geo: THREE.BufferGeometry, uSteps: number, vSteps: number): void {
  const norm = geo.getAttribute('normal') as THREE.BufferAttribute | undefined;
  if (!norm) return;
  const stride = vSteps + 1;
  for (let i = 0; i <= uSteps; i++) {
    const idxA = i * stride;
    const idxB = i * stride + vSteps;
    if (idxB >= norm.count) break;
    const nx = norm.getX(idxA) + norm.getX(idxB);
    const ny = norm.getY(idxA) + norm.getY(idxB);
    const nz = norm.getZ(idxA) + norm.getZ(idxB);
    const len = Math.hypot(nx, ny, nz) || 1;
    norm.setXYZ(idxA, nx / len, ny / len, nz / len);
    norm.setXYZ(idxB, nx / len, ny / len, nz / len);
  }
  norm.needsUpdate = true;
}

/**
 * Twist-free stabilized anatomical loft along a sagittal (XY) CatmullRomCurve3.
 * Welds seam normals across theta=0 / 2PI to eliminate center forehead/spine shading creases.
 */
function createAnatomicalLoftGeo(
  curve: THREE.CatmullRomCurve3,
  uSteps: number,
  vSteps: number,
  sampleSection: (u: number, theta: number) => {
    dorsalR: number;
    lateralR: number;
    dorsalShift?: number;
    cavity?: number;
  },
): THREE.BufferGeometry {
  const pts = curve.getSpacedPoints(uSteps);
  const rightRef = new THREE.Vector3(0, 0, 1);

  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= uSteps; i++) {
    const u = i / uSteps;
    const p = pts[i];
    const tangent = curve.getTangentAt(u).normalize();
    const dorsal = _vA.crossVectors(rightRef, tangent).normalize();
    const right = _vB.crossVectors(tangent, dorsal).normalize();

    for (let j = 0; j <= vSteps; j++) {
      const v = j / vSteps;
      const theta = v * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const sec = sampleSection(u, theta);
      const dOff = sec.dorsalShift ?? 0;
      const dCoord = cosT * sec.dorsalR + dOff;
      const rCoord = sinT * sec.lateralR;

      _vC
        .copy(p)
        .addScaledVector(dorsal, dCoord)
        .addScaledVector(right, rCoord);
      positions.push(_vC.x, _vC.y, _vC.z);
      uvs.push(v, u);

      const cav = THREE.MathUtils.clamp(sec.cavity ?? 0.34, 0, 1);
      if (cav > 0.5) {
        _cTmp.lerpColors(NANDI_GOLD_MID, NANDI_GOLD_DARK, (cav - 0.5) * 2.0);
      } else {
        _cTmp.lerpColors(NANDI_GOLD_BRIGHT, NANDI_GOLD_MID, cav * 2.0);
      }
      colors.push(_cTmp.r, _cTmp.g, _cTmp.b);
    }
  }

  const stride = vSteps + 1;
  for (let i = 0; i < uSteps; i++) {
    for (let j = 0; j < vSteps; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  const startCenterIdx = positions.length / 3;
  const p0 = pts[0];
  const s0 = sampleSection(0, 0);
  const t0 = curve.getTangentAt(0).normalize();
  const d0 = _vA.crossVectors(rightRef, t0).normalize();
  _vC.copy(p0).addScaledVector(d0, s0.dorsalShift ?? 0);
  positions.push(_vC.x, _vC.y, _vC.z);
  uvs.push(0.5, 0);
  colors.push(NANDI_GOLD_DARK.r, NANDI_GOLD_DARK.g, NANDI_GOLD_DARK.b);

  const endCenterIdx = positions.length / 3;
  const pN = pts[uSteps];
  const sN = sampleSection(1, 0);
  const tN = curve.getTangentAt(1).normalize();
  const dN = _vA.crossVectors(rightRef, tN).normalize();
  _vC.copy(pN).addScaledVector(dN, sN.dorsalShift ?? 0);
  positions.push(_vC.x, _vC.y, _vC.z);
  uvs.push(0.5, 1);
  colors.push(NANDI_GOLD_MID.r, NANDI_GOLD_MID.g, NANDI_GOLD_MID.b);

  for (let j = 0; j < vSteps; j++) {
    indices.push(startCenterIdx, j + 1, j);
    const base = uSteps * stride;
    indices.push(endCenterIdx, base + j, base + j + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  weldLoftSeamNormals(geo, uSteps, vSteps);
  return geo;
}

/**
 * Generates a continuous smooth 3D limb loft with Bishop parallel-transport frames,
 * rounded hemispherical terminal domes (eliminating exposed flat cylinder cutoffs),
 * and welded seam normals.
 */
function createContinuousLimbGeo(
  curve: THREE.CatmullRomCurve3,
  radiusAt: (t: number, theta: number) => number,
  tubularSegments = 38,
  radialSegments = 16,
  capStartDome = true,
  capEndDome = true,
): THREE.BufferGeometry {
  const pts = curve.getSpacedPoints(tubularSegments);
  const tangents: THREE.Vector3[] = [];
  for (let i = 0; i <= tubularSegments; i++) {
    tangents.push(curve.getTangentAt(i / tubularSegments).normalize());
  }

  const normals: THREE.Vector3[] = [];
  const binormals: THREE.Vector3[] = [];
  const ref = Math.abs(tangents[0].y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const n0 = new THREE.Vector3().crossVectors(tangents[0], ref).normalize();
  const b0 = new THREE.Vector3().crossVectors(tangents[0], n0).normalize();
  normals.push(n0);
  binormals.push(b0);

  const axis = new THREE.Vector3();
  const q = new THREE.Quaternion();
  for (let i = 1; i <= tubularSegments; i++) {
    const prevN = normals[i - 1].clone();
    axis.crossVectors(tangents[i - 1], tangents[i]);
    if (axis.lengthSq() > 1e-8) {
      axis.normalize();
      const angle = Math.acos(THREE.MathUtils.clamp(tangents[i - 1].dot(tangents[i]), -1, 1));
      q.setFromAxisAngle(axis, angle);
      prevN.applyQuaternion(q).normalize();
    }
    const bi = new THREE.Vector3().crossVectors(tangents[i], prevN).normalize();
    normals.push(prevN);
    binormals.push(bi);
  }

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const pushRing = (
    center: THREE.Vector3,
    n: THREE.Vector3,
    b: THREE.Vector3,
    tCoord: number,
    radFn: (theta: number) => number,
  ) => {
    for (let j = 0; j <= radialSegments; j++) {
      const v = j / radialSegments;
      const theta = v * Math.PI * 2;
      const r = Math.max(0.001, radFn(theta));
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      positions.push(
        center.x + r * (cosT * n.x + sinT * b.x),
        center.y + r * (cosT * n.y + sinT * b.y),
        center.z + r * (cosT * n.z + sinT * b.z),
      );
      uvs.push(v, tCoord);
    }
  };

  let ringCount = 0;
  if (capStartDome) {
    for (const frac of [0.25, 0.65]) {
      const c = pts[0].clone().addScaledVector(tangents[0], -radiusAt(0, 0) * (1 - frac) * 0.55);
      const scale = Math.sqrt(Math.max(0.05, 1 - (1 - frac) * (1 - frac)));
      pushRing(c, normals[0], binormals[0], 0, (th) => radiusAt(0, th) * scale);
      ringCount++;
    }
  }

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    pushRing(pts[i], normals[i], binormals[i], t, (th) => radiusAt(t, th));
    ringCount++;
  }

  if (capEndDome) {
    const last = tubularSegments;
    for (const frac of [0.65, 0.25]) {
      const c = pts[last].clone().addScaledVector(tangents[last], radiusAt(1, 0) * (1 - frac) * 0.55);
      const scale = Math.sqrt(Math.max(0.05, 1 - (1 - frac) * (1 - frac)));
      pushRing(c, normals[last], binormals[last], 1, (th) => radiusAt(1, th) * scale);
      ringCount++;
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < ringCount - 1; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  const startCenterIdx = positions.length / 3;
  const startCapOffset = capStartDome ? -radiusAt(0, 0) * 0.55 : 0;
  positions.push(
    pts[0].x + tangents[0].x * startCapOffset,
    pts[0].y + tangents[0].y * startCapOffset,
    pts[0].z + tangents[0].z * startCapOffset,
  );
  uvs.push(0.5, 0);

  const endCenterIdx = positions.length / 3;
  const lastPt = pts[tubularSegments];
  const endCapOffset = capEndDome ? radiusAt(1, 0) * 0.55 : 0;
  positions.push(
    lastPt.x + tangents[tubularSegments].x * endCapOffset,
    lastPt.y + tangents[tubularSegments].y * endCapOffset,
    lastPt.z + tangents[tubularSegments].z * endCapOffset,
  );
  uvs.push(0.5, 1);

  for (let j = 0; j < radialSegments; j++) {
    indices.push(startCenterIdx, j + 1, j);
    const base = (ringCount - 1) * stride;
    indices.push(endCenterIdx, base + j, base + j + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  weldLoftSeamNormals(geo, ringCount - 1, radialSegments);
  return geo;
}

/**
 * Evaluates the massive, compact couchant Zebu Nandi torso so the body sits grounded
 * cleanly on the cushion with broad haunches, full rib barrel, muscular shoulders, and deep brisket.
 */
function getNandiTorsoSpine(): THREE.CatmullRomCurve3 {
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.30, 0.42, 0),
    new THREE.Vector3(-0.82, 0.52, 0),
    new THREE.Vector3(-0.22, 0.58, 0),
    new THREE.Vector3(0.36, 0.62, 0),
    new THREE.Vector3(0.84, 0.60, 0),
    new THREE.Vector3(1.14, 0.56, 0),
  ]);
}

function sampleNandiTorsoSection(u: number, theta: number): {
  dorsalR: number;
  lateralR: number;
  dorsalShift: number;
  cavity: number;
} {
  const absSin = Math.abs(Math.sin(theta));
  const cosT = Math.cos(theta);
  const sinPi = Math.sin(u * Math.PI);
  const endCap = Math.max(0.16, Math.pow(sinPi, 0.30));

  const haunch = Math.exp(-Math.pow((u - 0.18) / 0.16, 2)) * 0.16;
  const loinTuck = -Math.exp(-Math.pow((u - 0.36) / 0.12, 2)) * 0.04;
  const ribBarrel = Math.exp(-Math.pow((u - 0.56) / 0.24, 2)) * 0.21;
  const shoulderMuscles =
    Math.exp(-Math.pow((u - 0.78) / 0.15, 2)) *
    0.135 *
    Math.exp(-Math.pow((absSin - 0.84) / 0.38, 2));

  const spineGroove = -angleSingle(theta, 0, 0.22) * 0.028 * sinPi;
  const backLoins = symAnglePair(theta, 0.46, 0.30) * Math.max(0, cosT) * 0.045 * sinPi;

  const withersRise = Math.exp(-Math.pow((u - 0.78) / 0.16, 2)) * Math.max(0, cosT) * 0.13;
  const brisketDrop = Math.exp(-Math.pow((u - 0.86) / 0.17, 2)) * Math.max(0, -cosT) * 0.18;
  const bellyFlatten = cosT < -0.45 ? -((-cosT - 0.45) / 0.55) * 0.08 * sinPi : 0;

  const baseV = (0.46 + haunch + loinTuck + ribBarrel) * endCap;
  const baseH = (0.45 + haunch * 0.96 + loinTuck * 1.1 + ribBarrel * 0.86) * endCap;

  const dorsalR = Math.max(0.06, baseV + spineGroove + backLoins + withersRise + brisketDrop + bellyFlatten);
  const lateralR = Math.max(0.06, baseH + shoulderMuscles);

  let cavity = 0.28;
  if (cosT < -0.35) cavity += 0.34 * (-cosT - 0.35);
  if (cosT > 0.85) cavity += 0.20 * angleSingle(theta, 0, 0.22);
  if (u < 0.10 || u > 0.92) cavity += 0.22;
  cavity -= shoulderMuscles * 1.2 + backLoins * 1.4;

  return {
    dorsalR,
    lateralR,
    dorsalShift: withersRise * 0.26 - brisketDrop * 0.22,
    cavity,
  };
}

function sampleNandiTorsoSurface(
  spine: THREE.CatmullRomCurve3,
  u: number,
  theta: number,
  lift = 0,
): THREE.Vector3 {
  const rightRef = new THREE.Vector3(0, 0, 1);
  const cu = THREE.MathUtils.clamp(u, 0.001, 0.999);
  const p = spine.getPointAt(cu);
  const tangent = spine.getTangentAt(cu).normalize();
  const dorsal = new THREE.Vector3().crossVectors(rightRef, tangent).normalize();
  const right = new THREE.Vector3().crossVectors(tangent, dorsal).normalize();
  const sec = sampleNandiTorsoSection(cu, theta);
  const dCoord = Math.cos(theta) * (sec.dorsalR + lift) + sec.dorsalShift;
  const rCoord = Math.sin(theta) * (sec.lateralR + lift);
  return p.clone().addScaledVector(dorsal, dCoord).addScaledVector(right, rCoord);
}

function createNandiTorsoGeo(spine: THREE.CatmullRomCurve3): THREE.BufferGeometry {
  return createAnatomicalLoftGeo(spine, 46, 38, (u, theta) => sampleNandiTorsoSection(u, theta));
}

/**
 * Broad, muscular, rounded sculptural Zebu hump (Kakud) rising organically from the withers
 * (never a thin pointy shark fin), blending smoothly into neck & shoulder musculature.
 */
function createNandiHumpGeo(): THREE.BufferGeometry {
  const humpCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.42, 0.72, 0),
    new THREE.Vector3(0.54, 1.00, 0),
    new THREE.Vector3(0.62, 1.26, 0),
    new THREE.Vector3(0.64, 1.44, 0),
    new THREE.Vector3(0.58, 1.54, 0),
  ]);

  return createAnatomicalLoftGeo(humpCurve, 30, 30, (u, theta) => {
    const cosT = Math.cos(theta);
    // Broad rounded dome silhouette blending softly into withers & neck crest
    const domeEnv = Math.sin(Math.pow(u, 0.58) * Math.PI);
    const cap = Math.max(0.14, Math.pow(domeEnv, 0.44));
    const baseSkirt = THREE.MathUtils.lerp(1.24, 0.54, Math.pow(u, 1.20));

    const sag = 0.46 * baseSkirt * cap + Math.max(0, cosT) * 0.04 * (1 - u * 0.4);
    const lat = 0.39 * baseSkirt * cap;
    const ridgeCrease = Math.sin(u * 18.0) * 0.002 * (1 - u);

    const cavity = 0.24 + (1 - u) * 0.16 + (cosT < -0.4 ? 0.18 : 0);
    return {
      dorsalR: Math.max(0.04, sag + ridgeCrease),
      lateralR: Math.max(0.04, lat + ridgeCrease),
      cavity,
    };
  });
}

/**
 * Muscular, graceful, tapered arched bull neck flowing cleanly from chest/withers
 * into the skull occiput & jaw with concentric pleated dewlap skin folds (no bloated bulge).
 */
function getNandiNeckSpine(): THREE.CatmullRomCurve3 {
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.68, 0.63, 0),
    new THREE.Vector3(0.96, 0.85, 0),
    new THREE.Vector3(1.20, 1.10, 0),
    new THREE.Vector3(1.36, 1.32, 0),
  ]);
}

function sampleNandiNeckSection(u: number, theta: number): {
  dorsalR: number;
  lateralR: number;
  cavity: number;
} {
  const cosT = Math.cos(theta);
  const topTuck = u > 0.84 ? 1.0 - ((u - 0.84) / 0.16) * 0.24 : 1.0;
  const taper = (1.0 - u * 0.42) * topTuck;
  const baseR = 0.39 * taper;

  const napeCrest = angleSingle(theta, 0, 0.42) * 0.055 * (1 - u * 0.30);
  // Refined sculpted dewlap brisket fold along throat (-cosT) without bloated chest protrusion
  const throatKeel = Math.max(0, -cosT) * 0.068 * Math.sin(Math.pow(u, 0.72) * Math.PI * 0.85);
  const neckMuscle = symAnglePair(theta, 1.18, 0.45) * 0.032 * (1 - u * 0.40);
  // Crisp concentric horizontal skin collar folds across throat & chest matching Reference 1 & 2
  const foldEnvelope = Math.max(0, -cosT * 0.72 + 0.28) * Math.sin(u * Math.PI);
  const skinFolds = Math.sin(u * 38.0) * 0.012 * foldEnvelope;

  let cavity = 0.24 + u * 0.06;
  if (cosT < -0.45) cavity += 0.18;
  if (skinFolds < 0) cavity += (-skinFolds / 0.012) * 0.24;

  return {
    dorsalR: Math.max(0.05, baseR * 1.10 + napeCrest + throatKeel + skinFolds),
    lateralR: Math.max(0.05, baseR * 0.90 + neckMuscle + skinFolds * 0.65),
    cavity,
  };
}

function sampleNandiNeckSurface(
  spine: THREE.CatmullRomCurve3,
  u: number,
  theta: number,
  lift = 0,
): THREE.Vector3 {
  const rightRef = new THREE.Vector3(0, 0, 1);
  const cu = THREE.MathUtils.clamp(u, 0.001, 0.999);
  const p = spine.getPointAt(cu);
  const tangent = spine.getTangentAt(cu).normalize();
  const dorsal = new THREE.Vector3().crossVectors(rightRef, tangent).normalize();
  const right = new THREE.Vector3().crossVectors(tangent, dorsal).normalize();
  const sec = sampleNandiNeckSection(cu, theta);
  const dCoord = Math.cos(theta) * (sec.dorsalR + lift);
  const rCoord = Math.sin(theta) * (sec.lateralR + lift);
  return p.clone().addScaledVector(dorsal, dCoord).addScaledVector(right, rCoord);
}

function createNandiNeckGeo(spine: THREE.CatmullRomCurve3): THREE.BufferGeometry {
  return createAnatomicalLoftGeo(spine, 38, 34, (u, theta) => sampleNandiNeckSection(u, theta));
}

/**
 * Regal, broad-muzzled Zebu bull skull matching classical Indian/Nepali golden Nandi sculpture:
 * broad cranium, strong arched brow ridges, serene recessed almond eye sockets, straight strong
 * nasal bridge, WIDE squared-off blunt muzzle, flared nostril alae, carved nostril cavities,
 * and peaceful sculpted lips & rounded jaw. Faces +X.
 */
function getNandiHeadSpine(): THREE.CatmullRomCurve3 {
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.26, 1.40, 0), // Broad occiput / poll
    new THREE.Vector3(1.46, 1.38, 0), // Cranium & horn pedestal
    new THREE.Vector3(1.66, 1.30, 0), // Forehead & supraorbital brow
    new THREE.Vector3(1.88, 1.17, 0), // Straight strong nasal bridge
    new THREE.Vector3(2.07, 1.05, 0), // Broadened blunt bovine muzzle
    new THREE.Vector3(2.19, 1.00, 0), // Squared nose pad & serene lips
  ]);
}

function sampleNandiHeadSection(u: number, theta: number): {
  dorsalR: number;
  lateralR: number;
  dorsalShift: number;
  cavity: number;
} {
  const cosT = Math.cos(theta);
  const capEnv = Math.max(0, Math.sin(Math.pow(u, 0.56) * Math.PI));
  const baseCap = Math.max(0.14, Math.pow(capEnv, 0.34));

  // Broad regal cranium blending into a WIDE blunt squared bovine muzzle (NOT balloon-wide, NOT skinny/pointy!)
  const craniumBump = 0.085 * Math.exp(-Math.pow((u - 0.24) / 0.24, 2));
  const baseBodyW = THREE.MathUtils.lerp(0.185, 0.155, Math.pow(u, 0.85)) * (1.0 - Math.max(0, u - 0.78) * 0.16);
  const baseLat = (baseBodyW + craniumBump) * baseCap;
  const baseDor = (baseBodyW * 0.92 + craniumBump * 0.96) * baseCap;

  // Sculpted almond orbital eye sockets (u ~ 0.42, |theta| ~ 0.98)
  const eyeSocket =
    -0.048 *
    Math.exp(-Math.pow((u - 0.42) / 0.085, 2)) *
    symAnglePair(theta, 0.98, 0.26);

  // Prominent supraorbital brow ridge arching cleanly over each eye
  const browRidge =
    0.046 *
    Math.exp(-Math.pow((u - 0.41) / 0.105, 2)) *
    symAnglePair(theta, 0.54, 0.24);

  // Sculpted zygomatic cheekbone plane below eye
  const cheekRidge =
    0.036 *
    Math.exp(-Math.pow((u - 0.40) / 0.15, 2)) *
    symAnglePair(theta, 1.54, 0.28);

  // Heavy masseter jaw & smooth lower mandible tapering cleanly into chin cushion
  const jawBulge =
    0.064 *
    Math.exp(-Math.pow((u - 0.26) / 0.15, 2)) *
    symAnglePair(theta, 2.25, 0.46);
  const chinFull =
    0.026 *
    Math.exp(-Math.pow((u - 0.83) / 0.14, 2)) *
    Math.max(0, -cosT);

  // Strong straight nasal bridge plane
  const nasalCrest =
    0.024 *
    Math.exp(-Math.pow((u - 0.66) / 0.24, 2)) *
    angleSingle(theta, 0, 0.44);

  // Broad flared bovine nostril wings & gentle lateral cheek groove feeding into muzzle pad
  const nostrilWing =
    0.044 *
    Math.exp(-Math.pow((u - 0.84) / 0.09, 2)) *
    symAnglePair(theta, 0.72, 0.30);
  const nostrilPit =
    -0.024 *
    Math.exp(-Math.pow((u - 0.89) / 0.05, 2)) *
    symAnglePair(theta, 0.56, 0.18);

  // Subtle lateral mouth corner crease leading smoothly into sculpted front lips
  const mouthCleft =
    -0.014 *
    Math.exp(-Math.pow((u - 0.84) / 0.12, 2)) *
    symAnglePair(theta, 2.24, 0.18);
  const upperLipFold =
    0.015 *
    Math.exp(-Math.pow((u - 0.86) / 0.12, 2)) *
    symAnglePair(theta, 1.94, 0.18);

  const dorsalR = Math.max(
    0.024,
    baseDor + browRidge + nasalCrest + jawBulge * 0.4 + chinFull + mouthCleft + nostrilPit * 0.4,
  );
  const lateralR = Math.max(
    0.024,
    baseLat + eyeSocket + cheekRidge + jawBulge + nostrilWing + nostrilPit + upperLipFold,
  );

  // Gentle forehead stop transition into straight nasal bridge
  const stopShift =
    -0.018 * Math.exp(-Math.pow((u - 0.52) / 0.12, 2)) +
    0.020 * Math.exp(-Math.pow((u - 0.24) / 0.16, 2));

  let cavity = 0.24;
  if (eyeSocket < -0.01) cavity += (-eyeSocket / 0.048) * 0.56;
  if (nostrilPit < -0.006) cavity += (-nostrilPit / 0.024) * 0.36;
  if (mouthCleft < -0.004) cavity += 0.32;
  if (cosT < -0.45) cavity += 0.16;
  cavity -= browRidge * 4.8 + cheekRidge * 4.2;

  return { dorsalR, lateralR, dorsalShift: stopShift, cavity };
}

function sampleNandiHeadSurface(
  headAxis: THREE.CatmullRomCurve3,
  u: number,
  theta: number,
  lift = 0,
): THREE.Vector3 {
  const rightRef = new THREE.Vector3(0, 0, 1);
  const cu = THREE.MathUtils.clamp(u, 0.001, 0.999);
  const p = headAxis.getPointAt(cu);
  const tangent = headAxis.getTangentAt(cu).normalize();
  const dorsal = new THREE.Vector3().crossVectors(rightRef, tangent).normalize();
  const right = new THREE.Vector3().crossVectors(tangent, dorsal).normalize();
  const sec = sampleNandiHeadSection(cu, theta);
  const dCoord = Math.cos(theta) * (sec.dorsalR + lift) + sec.dorsalShift;
  const rCoord = Math.sin(theta) * (sec.lateralR + lift);
  return p.clone().addScaledVector(dorsal, dCoord).addScaledVector(right, rCoord);
}

function sampleNandiHeadNormal(
  headAxis: THREE.CatmullRomCurve3,
  u: number,
  theta: number,
): THREE.Vector3 {
  const epsU = 0.01;
  const epsT = 0.04;
  const pU0 = sampleNandiHeadSurface(headAxis, u - epsU, theta);
  const pU1 = sampleNandiHeadSurface(headAxis, u + epsU, theta);
  const pT0 = sampleNandiHeadSurface(headAxis, u, theta - epsT);
  const pT1 = sampleNandiHeadSurface(headAxis, u, theta + epsT);
  const tU = pU1.sub(pU0).normalize();
  const tT = pT1.sub(pT0).normalize();
  const n = new THREE.Vector3().crossVectors(tT, tU).normalize();
  const center = headAxis.getPointAt(THREE.MathUtils.clamp(u, 0.001, 0.999));
  const surf = sampleNandiHeadSurface(headAxis, u, theta);
  if (n.dot(surf.sub(center)) < 0) n.negate();
  return n;
}

function createNandiHeadGeo(headAxis: THREE.CatmullRomCurve3): THREE.BufferGeometry {
  return createAnatomicalLoftGeo(headAxis, 64, 56, (u, theta) => sampleNandiHeadSection(u, theta));
}

/**
 * Cupped leaf-shaped Zebu bull ear (pinna) with rolled helical rim & inner concha ridges.
 */
function createNandiEarGeo(): THREE.BufferGeometry {
  const uSegs = 18;
  const vSegs = 16;
  const len = 0.36;

  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= uSegs; i++) {
    const u = i / uSegs;
    const profileW = Math.sin(Math.pow(u, 0.68) * Math.PI) * 0.114 + (1 - u) * 0.036;
    const thick = THREE.MathUtils.lerp(0.029, 0.009, u);
    const y = u * len;
    const cupSweep = Math.sin(u * Math.PI) * 0.044;

    for (let j = 0; j <= vSegs; j++) {
      const v = j / vSegs;
      const phi = v * Math.PI * 2;
      const sinP = Math.sin(phi);
      const cosP = Math.cos(phi);

      const w = sinP * profileW;
      const rolledMargin = Math.pow(Math.abs(sinP), 2.2) * 0.015 * Math.sin(u * Math.PI);
      const cup = Math.pow(Math.abs(sinP), 1.4) * 0.036 * Math.sin(u * Math.PI);
      const innerHollow = cosP < 0 ? Math.abs(cosP) * 0.024 * Math.sin(u * Math.PI) : 0;
      const centralRidge =
        cosP < 0 ? Math.exp(-Math.pow(sinP / 0.22, 2)) * 0.014 * Math.sin(u * Math.PI) : 0;
      const x = -cupSweep + cosP * thick + cup + rolledMargin + innerHollow + centralRidge;

      positions.push(x, y, w);
      uvs.push(v, u);

      const cav = cosP < 0 ? 0.72 - Math.abs(sinP) * 0.36 : 0.20 + u * 0.14;
      if (cav > 0.5) {
        _cTmp.lerpColors(NANDI_GOLD_MID, NANDI_GOLD_DARK, (cav - 0.5) * 2.0);
      } else {
        _cTmp.lerpColors(NANDI_GOLD_BRIGHT, NANDI_GOLD_MID, cav * 2.0);
      }
      colors.push(_cTmp.r, _cTmp.g, _cTmp.b);
    }
  }

  const stride = vSegs + 1;
  for (let i = 0; i < uSegs; i++) {
    for (let j = 0; j < vSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  weldLoftSeamNormals(geo, uSegs, vSegs);
  return geo;
}

/**
 * Builds an anatomically sculpted two-toed cloven bovine hoof ("nail") in matching
 * chased gilt-bronze fused cleanly into the coronet cuff and double-beaded Nupur anklets.
 */
function buildBovineClovenHoof(
  giltMat: THREE.Material,
  brightGoldMat: THREE.Material,
  patinaMat: THREE.Material,
): THREE.Group {
  const hoof = new THREE.Group();

  // 1. Gilt Coronet Skin Cushion bridging pastern smoothly (+X) into the hoof claws (zero gap!)
  const coronetProfile = [
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.088, 0.0),
    new THREE.Vector2(0.095, 0.028),
    new THREE.Vector2(0.092, 0.068),
    new THREE.Vector2(0.084, 0.108),
    new THREE.Vector2(0.072, 0.122),
    new THREE.Vector2(0.004, 0.122),
  ];
  const coronetGeo = new THREE.LatheGeometry(coronetProfile, 20);
  coronetGeo.rotateZ(-Math.PI * 0.5);
  coronetGeo.computeVertexNormals();
  applyCavityGradient(coronetGeo, () => 0.28);
  const coronet = new THREE.Mesh(coronetGeo, giltMat);
  coronet.position.set(-0.078, 0.020, 0);
  coronet.castShadow = true;
  hoof.add(coronet);

  // 2. Sculpted Dual Cloven Hoof Claws ("Nails") emerging directly out of the coronet cuff
  const buildSingleClawGeo = (sideSign: number): THREE.BufferGeometry => {
    const uSegs = 16;
    const vSegs = 18;
    const positions: number[] = [];
    const uvs: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i <= uSegs; i++) {
      const u = i / uSegs;
      const lenX = u * 0.180;
      const taper = Math.pow(1 - u * 0.72, 0.60);
      const slopeY = -Math.pow(u, 1.25) * 0.018;
      const growthRing = Math.sin(u * Math.PI * 4.0) * 0.0018 * Math.sin(u * Math.PI);

      for (let j = 0; j <= vSegs; j++) {
        const v = j / vSegs;
        const theta = v * Math.PI * 2;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);

        const isInner = sinT * sideSign < 0;
        const latScale = isInner ? 0.022 : 0.056;
        const vertScale = cosT >= 0 ? 0.056 : 0.032;

        const rY = cosT * vertScale * taper + (cosT > 0.35 ? growthRing : 0);
        const rZ = sinT * latScale * taper;
        const toeCurveZ = -sideSign * Math.pow(u, 1.65) * 0.011;

        positions.push(lenX, slopeY + rY, rZ + toeCurveZ);
        uvs.push(v, u);

        // Warm chased golden-bronze hoof walls with subtle patina only in the recessed cleft & sole
        const cav = THREE.MathUtils.clamp(
          0.26 + (isInner ? 0.42 : 0) + (cosT < -0.5 ? 0.24 : 0) + (growthRing < 0 ? 0.08 : -0.06),
          0.10,
          0.78,
        );
        if (cav > 0.52) {
          _cTmp.lerpColors(NANDI_GOLD_DARK, NANDI_PATINA_MID, (cav - 0.52) * 2.08);
        } else {
          _cTmp.lerpColors(NANDI_GOLD_BRIGHT, NANDI_GOLD_DARK, cav * 1.92);
        }
        colors.push(_cTmp.r, _cTmp.g, _cTmp.b);
      }
    }

    const stride = vSegs + 1;
    for (let i = 0; i < uSegs; i++) {
      for (let j = 0; j < vSegs; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + (j + 1);
        const d = i * stride + (j + 1);
        indices.push(a, d, b, b, d, c);
      }
    }

    const tipIdx = positions.length / 3;
    positions.push(0.186, -0.021, -sideSign * 0.011);
    uvs.push(0.5, 1);
    colors.push(NANDI_GOLD_MID.r, NANDI_GOLD_MID.g, NANDI_GOLD_MID.b);

    const baseIdx = positions.length / 3;
    positions.push(0, 0, 0);
    uvs.push(0.5, 0);
    colors.push(NANDI_GOLD_DARK.r, NANDI_GOLD_DARK.g, NANDI_GOLD_DARK.b);

    for (let j = 0; j < vSegs; j++) {
      indices.push(baseIdx, j + 1, j);
      const last = uSegs * stride;
      indices.push(tipIdx, last + j, last + j + 1);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    weldLoftSeamNormals(geo, uSegs, vSegs);
    return geo;
  };

  for (const tz of [-1, 1]) {
    const clawGeo = buildSingleClawGeo(tz);
    const claw = new THREE.Mesh(clawGeo, giltMat);
    claw.position.set(-0.002, 0.014, tz * 0.044);
    claw.rotation.y = tz * 0.032;
    claw.castShadow = true;
    hoof.add(claw);
  }

  // 3. Double-Ringed Beaded Golden Ankle Bangle (Nupur / Kada) hugging the coronet cleanly
  const bangleGeo = new THREE.TorusGeometry(0.094, 0.015, 8, 18);
  applyUniformVertexColor(bangleGeo, NANDI_GOLD_BRIGHT);
  const beadGeo = new THREE.SphereGeometry(0.013, 7, 6);
  applyUniformVertexColor(beadGeo, NANDI_GOLD_BRIGHT);

  for (const xOff of [-0.056, -0.024]) {
    const ringGroup = new THREE.Group();
    ringGroup.position.set(xOff, 0.022, 0);
    ringGroup.rotation.y = Math.PI * 0.5;
    ringGroup.rotation.x = 0.08;
    ringGroup.add(new THREE.Mesh(bangleGeo, brightGoldMat));
    for (let b = 0; b < 10; b++) {
      const ba = (b / 10) * Math.PI * 2;
      const bead = new THREE.Mesh(beadGeo, brightGoldMat);
      bead.position.set(Math.cos(ba) * 0.103, Math.sin(ba) * 0.103, 0);
      ringGroup.add(bead);
    }
    hoof.add(ringGroup);
  }

  // 4. Sculpted Rear Accessory Dewclaws seated flush on the coronet back
  const dewGeo = new THREE.ConeGeometry(0.017, 0.042, 7);
  applyUniformVertexColor(dewGeo, NANDI_GOLD_DARK);
  for (const tz of [-0.034, 0.034]) {
    const dew = new THREE.Mesh(dewGeo, patinaMat);
    dew.position.set(-0.072, 0.054, tz);
    dew.rotation.z = -2.18;
    hoof.add(dew);
  }

  return hoof;
}

/**
 * Continuous grounded kneeling foreleg: muscular shoulder -> forearm ->
 * slightly curved rounded carpal knee (NO flat cut ends, NO protruding ball!) ->
 * tucked cannon -> connected cloven hoof.
 */
function buildKneelingForeleg(
  sideZ: number,
  giltMat: THREE.Material,
  brightGoldMat: THREE.Material,
  patinaMat: THREE.Material,
): THREE.Group {
  const leg = new THREE.Group();
  const zShoulder = sideZ * 0.28;
  const zKnee = sideZ * 0.45;
  const zHoof = sideZ * 0.42;

  const legCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.66, 0.54, zShoulder),
    new THREE.Vector3(0.86, 0.37, sideZ * 0.39),
    new THREE.Vector3(1.06, 0.235, sideZ * 0.44),
    new THREE.Vector3(1.175, 0.165, zKnee),
    new THREE.Vector3(1.135, 0.112, zKnee),
    new THREE.Vector3(0.88, 0.095, sideZ * 0.43),
    new THREE.Vector3(0.56, 0.088, zHoof),
  ]);

  const legGeo = createContinuousLimbGeo(
    legCurve,
    (t, theta) => {
      let r: number;
      if (t < 0.44) {
        r = THREE.MathUtils.lerp(0.215, 0.124, Math.pow(t / 0.44, 0.85));
      } else if (t < 0.62) {
        const k = (t - 0.44) / 0.18;
        r = 0.124 + Math.sin(k * Math.PI) * 0.010;
      } else {
        const k = (t - 0.62) / 0.38;
        r = THREE.MathUtils.lerp(0.118, 0.086, k) - Math.sin(k * Math.PI) * 0.006;
      }
      const tendon = Math.sin(theta * 2) * 0.004 * (t > 0.60 ? 1 : 0);
      return r + tendon;
    },
    48,
    24,
    true,
    true,
  );
  applyCavityGradient(legGeo, (i, pos) =>
    THREE.MathUtils.clamp(0.40 - (pos.getY(i) - 0.08) * 1.05, 0.14, 0.76),
  );
  const legMesh = new THREE.Mesh(legGeo, giltMat);
  legMesh.name = sideZ > 0 ? 'NandiForelegRight' : 'NandiForelegLeft';
  legMesh.castShadow = true;

  const hoof = buildBovineClovenHoof(giltMat, brightGoldMat, patinaMat);
  hoof.name = sideZ > 0 ? 'NandiForeHoofRight' : 'NandiForeHoofLeft';
  hoof.position.set(0.54, 0.075, zHoof);
  hoof.rotation.y = Math.PI + sideZ * 0.12;

  leg.add(legMesh, hoof);
  return leg;
}

/**
 * Continuous grounded kneeling hindleg: full heavy gluteal thigh hugging the flank ->
 * raised stifle -> tapered gaskin -> gently curved folded hock -> forward cannon ->
 * connected cloven hoof ("nail")!
 */
function buildKneelingHindleg(
  sideZ: number,
  giltMat: THREE.Material,
  brightGoldMat: THREE.Material,
  patinaMat: THREE.Material,
): THREE.Group {
  const leg = new THREE.Group();
  const zSocket = sideZ * 0.25;
  const zThigh = sideZ * 0.42;
  const zStifle = sideZ * 0.48;
  const zHock = sideZ * 0.51;
  const zHoof = sideZ * 0.50;

  const legCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.98, 0.56, zSocket),
    new THREE.Vector3(-0.80, 0.44, zThigh),
    new THREE.Vector3(-0.62, 0.34, zStifle),
    new THREE.Vector3(-0.92, 0.22, sideZ * 0.51),
    new THREE.Vector3(-1.175, 0.155, zHock),
    new THREE.Vector3(-1.135, 0.106, zHock),
    new THREE.Vector3(-0.82, 0.092, zHoof),
    new THREE.Vector3(-0.40, 0.086, zHoof),
  ]);

  const legGeo = createContinuousLimbGeo(
    legCurve,
    (t, theta) => {
      let r: number;
      if (t < 0.28) {
        r = THREE.MathUtils.lerp(0.242, 0.212, t / 0.28);
      } else if (t < 0.52) {
        r = THREE.MathUtils.lerp(0.212, 0.122, (t - 0.28) / 0.24);
      } else if (t < 0.66) {
        const k = (t - 0.52) / 0.14;
        r = 0.122 + Math.sin(k * Math.PI) * 0.010;
      } else {
        const k = (t - 0.66) / 0.34;
        r = THREE.MathUtils.lerp(0.115, 0.084, k) - Math.sin(k * Math.PI) * 0.005;
      }
      const tendon = Math.cos(theta * 2) * 0.004 * (t > 0.62 ? 1 : 0);
      return r + tendon;
    },
    50,
    24,
    true,
    true,
  );
  applyCavityGradient(legGeo, (i, pos) =>
    THREE.MathUtils.clamp(0.42 - (pos.getY(i) - 0.08) * 0.88, 0.14, 0.78),
  );
  const legMesh = new THREE.Mesh(legGeo, giltMat);
  legMesh.name = sideZ > 0 ? 'NandiHindlegRight' : 'NandiHindlegLeft';
  legMesh.castShadow = true;

  // Sculpted Hind Cloven Hoof ("Nail") connected cleanly forward beside the belly!
  const hoof = buildBovineClovenHoof(giltMat, brightGoldMat, patinaMat);
  hoof.name = sideZ > 0 ? 'NandiHindHoofRight' : 'NandiHindHoofLeft';
  hoof.position.set(-0.38, 0.075, zHoof);
  hoof.rotation.y = sideZ * 0.10;

  leg.add(legMesh, hoof);
  return leg;
}

/**
 * Contoured ceremonial arched embroidered saddle blanket (Jhula) matching Reference 1 & 2:
 * rounded-bottom arch silhouette with central carved lotus pendant drop, embossed floral
 * scroll borders, connected eyelet tassel drops, and flush contoured repoussé Trishul medallion.
 */
function buildContouredSaddleCloth(
  spine: THREE.CatmullRomCurve3,
  brocadeMat: THREE.Material,
  giltMat: THREE.Material,
  brightGoldMat: THREE.Material,
  patinaMat: THREE.Material,
): THREE.Group {
  const saddle = new THREE.Group();
  const rightRef = new THREE.Vector3(0, 0, 1);

  const uMin = 0.24;
  const uMax = 0.62;
  const uSteps = 30;
  const vSteps = 32;
  const maxThetaAtPeak = 1.72;

  // Curved arched saddle silhouette (drapes deeper in center, curves smoothly up at front/back)
  const thetaLimitAtFu = (fu: number): number => {
    const arch = Math.pow(Math.sin(fu * Math.PI), 0.58);
    return THREE.MathUtils.lerp(0.88, maxThetaAtPeak, arch);
  };

  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const padOffset = 0.018;
  const innerOffset = -0.004;

  const pushShellVertex = (
    p: THREE.Vector3,
    dorsal: THREE.Vector3,
    right: THREE.Vector3,
    sec: ReturnType<typeof sampleNandiTorsoSection>,
    theta: number,
    radialLift: number,
    fu: number,
    fv: number,
    shade: number,
  ): number => {
    const idx = positions.length / 3;
    const dCoord = Math.cos(theta) * (sec.dorsalR + radialLift) + sec.dorsalShift;
    const rCoord = Math.sin(theta) * (sec.lateralR + radialLift);
    _vC.copy(p).addScaledVector(dorsal, dCoord).addScaledVector(right, rCoord);
    positions.push(_vC.x, _vC.y, _vC.z);
    uvs.push(fu, fv);
    colors.push(shade, shade, shade);
    return idx;
  };

  // 1) Outer brocade surface (wound outward)
  for (let i = 0; i <= uSteps; i++) {
    const fu = i / uSteps;
    const u = THREE.MathUtils.lerp(uMin, uMax, fu);
    const p = spine.getPointAt(u);
    const tangent = spine.getTangentAt(u).normalize();
    const dorsal = _vA.crossVectors(rightRef, tangent).normalize();
    const right = _vB.crossVectors(tangent, dorsal).normalize();
    const thLim = thetaLimitAtFu(fu);
    const edgeDrop = Math.sin(fu * Math.PI) * 0.010;

    for (let j = 0; j <= vSteps; j++) {
      const fv = j / vSteps;
      const theta = THREE.MathUtils.lerp(-thLim, thLim, fv);
      const sec = sampleNandiTorsoSection(u, theta);
      const edgeShade = 0.72 + 0.28 * Math.sin(fu * Math.PI) * Math.sin(fv * Math.PI);
      pushShellVertex(p, dorsal, right, sec, theta, padOffset + edgeDrop, fu, fv, edgeShade);
    }
  }

  const stride = vSteps + 1;
  for (let i = 0; i < uSteps; i++) {
    for (let j = 0; j < vSteps; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  // 2) Inner underside surface tucked snugly onto/into torso (wound inward, zero air gap)
  const innerBase = positions.length / 3;
  for (let i = 0; i <= uSteps; i++) {
    const fu = i / uSteps;
    const u = THREE.MathUtils.lerp(uMin, uMax, fu);
    const p = spine.getPointAt(u);
    const tangent = spine.getTangentAt(u).normalize();
    const dorsal = _vA.crossVectors(rightRef, tangent).normalize();
    const right = _vB.crossVectors(tangent, dorsal).normalize();
    const thLim = thetaLimitAtFu(fu);

    for (let j = 0; j <= vSteps; j++) {
      const fv = j / vSteps;
      const theta = THREE.MathUtils.lerp(-thLim, thLim, fv);
      const sec = sampleNandiTorsoSection(u, theta);
      pushShellVertex(p, dorsal, right, sec, theta, innerOffset, fu, fv, 0.56);
    }
  }

  for (let i = 0; i < uSteps; i++) {
    for (let j = 0; j < vSteps; j++) {
      const a = innerBase + i * stride + j;
      const b = innerBase + (i + 1) * stride + j;
      const c = innerBase + (i + 1) * stride + (j + 1);
      const d = innerBase + i * stride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  // 3) Dedicated sealed perimeter skirt walls along all 4 edges (sharp normals, watertight)
  const cloneVertexAt = (srcIdx: number, shade: number): number => {
    const idx = positions.length / 3;
    positions.push(
      positions[srcIdx * 3],
      positions[srcIdx * 3 + 1],
      positions[srcIdx * 3 + 2],
    );
    uvs.push(uvs[srcIdx * 2], uvs[srcIdx * 2 + 1]);
    colors.push(shade, shade, shade);
    return idx;
  };

  // Back edge wall (i = 0) & Front edge wall (i = uSteps)
  for (const [edgeI, flipWinding] of [
    [0, false],
    [uSteps, true],
  ] as const) {
    const wallTop: number[] = [];
    const wallBot: number[] = [];
    for (let j = 0; j <= vSteps; j++) {
      wallTop.push(cloneVertexAt(edgeI * stride + j, 0.68));
      wallBot.push(cloneVertexAt(innerBase + edgeI * stride + j, 0.52));
    }
    for (let j = 0; j < vSteps; j++) {
      const t0 = wallTop[j];
      const t1 = wallTop[j + 1];
      const b0 = wallBot[j];
      const b1 = wallBot[j + 1];
      if (flipWinding) {
        indices.push(t0, t1, b0, b0, t1, b1);
      } else {
        indices.push(t0, b0, t1, b0, b1, t1);
      }
    }
  }

  // Left flank edge wall (j = 0) & Right flank edge wall (j = vSteps)
  for (const [edgeJ, flipWinding] of [
    [0, true],
    [vSteps, false],
  ] as const) {
    const wallTop: number[] = [];
    const wallBot: number[] = [];
    for (let i = 0; i <= uSteps; i++) {
      wallTop.push(cloneVertexAt(i * stride + edgeJ, 0.68));
      wallBot.push(cloneVertexAt(innerBase + i * stride + edgeJ, 0.52));
    }
    for (let i = 0; i < uSteps; i++) {
      const t0 = wallTop[i];
      const t1 = wallTop[i + 1];
      const b0 = wallBot[i];
      const b1 = wallBot[i + 1];
      if (flipWinding) {
        indices.push(t0, t1, b0, b0, t1, b1);
      } else {
        indices.push(t0, b0, t1, b0, b1, t1);
      }
    }
  }

  const clothGeo = new THREE.BufferGeometry();
  clothGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  clothGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  clothGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  clothGeo.setIndex(indices);
  clothGeo.computeVertexNormals();

  const clothMesh = new THREE.Mesh(clothGeo, brocadeMat);
  clothMesh.name = 'NandiSaddleCloth';
  clothMesh.castShadow = true;
  saddle.add(clothMesh);

  const sampleClothPt = (u: number, theta: number, lift = 0.012): THREE.Vector3 => {
    const p = spine.getPointAt(u);
    const tangent = spine.getTangentAt(u).normalize();
    const dorsal = new THREE.Vector3().crossVectors(rightRef, tangent).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, dorsal).normalize();
    const sec = sampleNandiTorsoSection(u, theta);
    const fu = THREE.MathUtils.clamp((u - uMin) / (uMax - uMin), 0, 1);
    const edgeDrop = Math.sin(fu * Math.PI) * 0.010;
    const dCoord = Math.cos(theta) * (sec.dorsalR + padOffset + edgeDrop + lift) + sec.dorsalShift;
    const rCoord = Math.sin(theta) * (sec.lateralR + padOffset + edgeDrop + lift);
    return p.clone().addScaledVector(dorsal, dCoord).addScaledVector(right, rCoord);
  };

  // Continuous double-piped golden embroidery perimeter rails following the arched hem
  const perimeterPts: THREE.Vector3[] = [];
  for (let j = 0; j <= 14; j++) {
    const th = THREE.MathUtils.lerp(-thetaLimitAtFu(0), thetaLimitAtFu(0), j / 14);
    perimeterPts.push(sampleClothPt(uMin, th, 0.004));
  }
  for (let i = 1; i <= 14; i++) {
    const fu = i / 14;
    const u = THREE.MathUtils.lerp(uMin, uMax, fu);
    perimeterPts.push(sampleClothPt(u, thetaLimitAtFu(fu), 0.004));
  }
  for (let j = 13; j >= 0; j--) {
    const th = THREE.MathUtils.lerp(-thetaLimitAtFu(1), thetaLimitAtFu(1), j / 14);
    perimeterPts.push(sampleClothPt(uMax, th, 0.004));
  }
  for (let i = 13; i >= 1; i--) {
    const fu = i / 14;
    const u = THREE.MathUtils.lerp(uMin, uMax, fu);
    perimeterPts.push(sampleClothPt(u, -thetaLimitAtFu(fu), 0.004));
  }

  const pipingCurve = new THREE.CatmullRomCurve3(perimeterPts, true);
  const pipeGeo = new THREE.TubeGeometry(pipingCurve, 84, 0.020, 8, true);
  applyUniformVertexColor(pipeGeo, NANDI_GOLD_BRIGHT);
  saddle.add(new THREE.Mesh(pipeGeo, brightGoldMat));

  // Fine beaded pearl border studs along the arched flank edges
  const studGeo = new THREE.SphereGeometry(0.013, 6, 6);
  applyUniformVertexColor(studGeo, NANDI_GOLD_BRIGHT);
  for (const sideSign of [-1, 1]) {
    for (let s = 0; s <= 12; s++) {
      const fu = s / 12;
      const u = THREE.MathUtils.lerp(uMin, uMax, fu);
      const pt = sampleClothPt(u, sideSign * thetaLimitAtFu(fu), 0.016);
      const stud = new THREE.Mesh(studGeo, brightGoldMat);
      stud.position.copy(pt);
      saddle.add(stud);
    }
  }

  // Ornate Connected Saddle Tassels & Central Trefoil Lotus Drop (matching Reference 1 & 2!)
  const eyeletGeo = new THREE.TorusGeometry(0.015, 0.005, 6, 12);
  applyUniformVertexColor(eyeletGeo, NANDI_GOLD_BRIGHT);
  const capProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.016, -0.004),
    new THREE.Vector2(0.021, -0.016),
    new THREE.Vector2(0.014, -0.024),
    new THREE.Vector2(0.024, -0.032),
    new THREE.Vector2(0.0, -0.032),
  ];
  const bellCapGeo = new THREE.LatheGeometry(capProfile, 12);
  applyUniformVertexColor(bellCapGeo, NANDI_GOLD_BRIGHT);
  const skirtGeo = new THREE.ConeGeometry(0.024, 0.064, 14, 3);
  applyCavityGradient(skirtGeo, () => 0.30);
  const dropGeo = new THREE.SphereGeometry(0.012, 7, 6);
  applyUniformVertexColor(dropGeo, NANDI_GOLD_BRIGHT);
  const trefoilPetalGeo = createCarvedLotusPetalGeometry(0.048, 0.088, 0.018);
  applyUniformVertexColor(trefoilPetalGeo, NANDI_GOLD_BRIGHT);

  for (const sideSign of [-1, 1]) {
    // Central carved lotus trefoil pendant drop hanging neatly from the lowest curve of the arched hem
    const apexPt = sampleClothPt((uMin + uMax) * 0.5, sideSign * maxThetaAtPeak, 0.014);
    const trefoil = new THREE.Mesh(trefoilPetalGeo, brightGoldMat);
    trefoil.position.set(apexPt.x, apexPt.y - 0.005, apexPt.z + sideSign * 0.010);
    trefoil.rotation.y = sideSign > 0 ? 0 : Math.PI;
    trefoil.rotation.x = Math.PI - 0.14;
    saddle.add(trefoil);

    // 5 connected brass tassel drops flanking the central trefoil
    for (let k = 0; k < 5; k++) {
      const fu = THREE.MathUtils.lerp(0.18, 0.82, k / 4);
      if (k === 2) continue;
      const u = THREE.MathUtils.lerp(uMin, uMax, fu);
      const pt = sampleClothPt(u, sideSign * thetaLimitAtFu(fu), 0.010);
      const eyelet = new THREE.Mesh(eyeletGeo, brightGoldMat);
      eyelet.position.set(pt.x, pt.y - 0.012, pt.z + sideSign * 0.006);
      const cap = new THREE.Mesh(bellCapGeo, brightGoldMat);
      cap.position.set(pt.x, pt.y - 0.020, pt.z + sideSign * 0.008);
      const skirt = new THREE.Mesh(skirtGeo, brightGoldMat);
      skirt.position.set(pt.x, pt.y - 0.078, pt.z + sideSign * 0.010);
      const tip = new THREE.Mesh(dropGeo, brightGoldMat);
      tip.position.set(pt.x, pt.y - 0.114, pt.z + sideSign * 0.010);
      saddle.add(eyelet, cap, skirt, tip);
    }

    // Flush-Contoured Sculpted Repoussé Mandala + Trishul + Damaru Flank Medallion (Zero Clipping!)
    const uMed = (uMin + uMax) * 0.5;
    const tMed = sideSign * 1.12;
    const centerPt = sampleClothPt(uMed, tMed, 0.012);
    const pU0 = sampleClothPt(uMed - 0.012, tMed, 0.012);
    const pU1 = sampleClothPt(uMed + 0.012, tMed, 0.012);
    const pV0 = sampleClothPt(uMed, tMed - 0.035, 0.012);
    const pV1 = sampleClothPt(uMed, tMed + 0.035, 0.012);
    const tangUExact = pU1.sub(pU0).divideScalar(0.024);
    const tangTExact = pV1.sub(pV0).divideScalar(0.070);
    const outNormal = new THREE.Vector3().crossVectors(tangTExact, tangUExact).normalize();
    const spinePt = spine.getPointAt(uMed);
    if (outNormal.dot(centerPt.clone().sub(spinePt)) < 0) outNormal.negate();

    // Upward vector along the flank toward dorsal spine (-sideSign * dP/dtheta projected onto tangent plane)
    const upRaw = tangTExact.clone().multiplyScalar(-sideSign);
    const orthoUp = upRaw
      .addScaledVector(outNormal, -upRaw.dot(outNormal))
      .normalize();
    // Strictly right-handed basis: orthoRight x orthoUp === outNormal (det = +1)
    const orthoRight = new THREE.Vector3().crossVectors(orthoUp, outNormal).normalize();

    const medBasis = new THREE.Matrix4().makeBasis(orthoRight, orthoUp, outNormal);
    const medallion = new THREE.Group();
    medallion.name = sideSign > 0 ? 'NandiFlankMedallionRight' : 'NandiFlankMedallionLeft';
    medallion.position.copy(centerPt);
    medallion.quaternion.setFromRotationMatrix(medBasis);

    // 2x2 tangent-plane Jacobian mapping medallion local (px, py) -> true saddle (u, theta) surface depth
    const uDotR = tangUExact.dot(orthoRight);
    const uDotU = tangUExact.dot(orthoUp);
    const tDotR = tangTExact.dot(orthoRight);
    const tDotU = tangTExact.dot(orthoUp);
    const det2 = uDotR * tDotU - uDotU * tDotR || 1;
    const flankSurfZ = (px: number, py: number): number => {
      const du = (px * tDotU - py * tDotR) / det2;
      const dt = (uDotR * py - uDotU * px) / det2;
      const uSample = THREE.MathUtils.clamp(uMed + du, uMin + 0.005, uMax - 0.005);
      const tSample = tMed + dt;
      const surfPt = sampleClothPt(uSample, tSample, 0.012);
      return surfPt.sub(centerPt).dot(outNormal);
    };
    const bendGeoToFlank = (geo: THREE.BufferGeometry): THREE.BufferGeometry => {
      const pAttr = geo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < pAttr.count; i++) {
        const px = pAttr.getX(i);
        const py = pAttr.getY(i);
        const pz = pAttr.getZ(i);
        pAttr.setZ(i, pz + flankSurfZ(px, py));
      }
      pAttr.needsUpdate = true;
      geo.computeVertexNormals();
      return geo;
    };

    // Sculpted gilded bronze mounting cup hugging the curved cloth smoothly all 360 degrees
    const collarGeo = new THREE.CylinderGeometry(0.184, 0.204, 0.044, 32);
    collarGeo.rotateX(Math.PI * 0.5);
    applyUniformVertexColor(collarGeo, NANDI_GOLD_DARK);
    bendGeoToFlank(collarGeo);
    const collar = new THREE.Mesh(collarGeo, giltMat);
    collar.position.z = -0.006;
    medallion.add(collar);

    const backDiscGeo = new THREE.CylinderGeometry(0.176, 0.182, 0.014, 32);
    backDiscGeo.rotateX(Math.PI * 0.5);
    applyUniformVertexColor(backDiscGeo, NANDI_PATINA_MID);
    bendGeoToFlank(backDiscGeo);
    const backDisc = new THREE.Mesh(backDiscGeo, patinaMat);
    backDisc.position.z = 0.015;
    medallion.add(backDisc);

    const outerBezelGeo = new THREE.TorusGeometry(0.185, 0.016, 10, 36);
    applyUniformVertexColor(outerBezelGeo, NANDI_GOLD_BRIGHT);
    bendGeoToFlank(outerBezelGeo);
    const outerBezel = new THREE.Mesh(outerBezelGeo, brightGoldMat);
    outerBezel.position.z = 0.022;
    medallion.add(outerBezel);

    const medPearlGeo = new THREE.SphereGeometry(0.010, 6, 6);
    applyUniformVertexColor(medPearlGeo, NANDI_GOLD_BRIGHT);
    for (let p = 0; p < 20; p++) {
      const pa = (p / 20) * Math.PI * 2;
      const px = Math.cos(pa) * 0.185;
      const py = Math.sin(pa) * 0.185;
      const pearl = new THREE.Mesh(medPearlGeo, brightGoldMat);
      pearl.position.set(px, py, 0.034 + flankSurfZ(px, py));
      medallion.add(pearl);
    }

    const innerRingGeo = new THREE.TorusGeometry(0.114, 0.008, 8, 28);
    applyUniformVertexColor(innerRingGeo, NANDI_GOLD_BRIGHT);
    bendGeoToFlank(innerRingGeo);
    const innerRing = new THREE.Mesh(innerRingGeo, brightGoldMat);
    innerRing.position.z = 0.024;
    medallion.add(innerRing);

    // Carved golden lotus petals radiating cleanly around the contoured flank relief
    const outerPetalGeo = createCarvedLotusPetalGeometry(0.044, 0.058, 0.010);
    applyUniformVertexColor(outerPetalGeo, NANDI_GOLD_BRIGHT);
    for (let pIdx = 0; pIdx < 16; pIdx++) {
      const a = (pIdx / 16) * Math.PI * 2;
      const px = -Math.sin(a) * 0.114;
      const py = Math.cos(a) * 0.114;
      const petPivot = new THREE.Group();
      petPivot.rotation.z = a;
      const pet = new THREE.Mesh(outerPetalGeo, brightGoldMat);
      pet.position.set(0, 0.114, 0.024 + flankSurfZ(px, py));
      pet.rotation.x = -0.05;
      petPivot.add(pet);
      medallion.add(petPivot);
    }

    // High-Relief Sculpted Shiva Trishul & Damaru emblem at medallion core
    const tShaftGeo = new THREE.CylinderGeometry(0.007, 0.010, 0.17, 8);
    applyUniformVertexColor(tShaftGeo, NANDI_GOLD_BRIGHT);
    bendGeoToFlank(tShaftGeo);
    const tShaft = new THREE.Mesh(tShaftGeo, brightGoldMat);
    tShaft.position.set(0, -0.004, 0.028);
    medallion.add(tShaft);

    const tHeadGeo = new THREE.ConeGeometry(0.018, 0.058, 4);
    tHeadGeo.scale(1.0, 1.0, 0.45);
    applyUniformVertexColor(tHeadGeo, NANDI_GOLD_BRIGHT);
    const tHead = new THREE.Mesh(tHeadGeo, brightGoldMat);
    tHead.position.set(0, 0.090, 0.029 + flankSurfZ(0, 0.090));
    medallion.add(tHead);

    for (const prongSide of [-1, 1]) {
      const prongCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.018, 0.029 + flankSurfZ(0, 0.018)),
        new THREE.Vector3(prongSide * 0.034, 0.026, 0.030 + flankSurfZ(prongSide * 0.034, 0.026)),
        new THREE.Vector3(prongSide * 0.048, 0.052, 0.030 + flankSurfZ(prongSide * 0.048, 0.052)),
        new THREE.Vector3(prongSide * 0.038, 0.082, 0.030 + flankSurfZ(prongSide * 0.038, 0.082)),
      ]);
      const prongGeo = new THREE.TubeGeometry(prongCurve, 12, 0.0065, 6, false);
      applyUniformVertexColor(prongGeo, NANDI_GOLD_BRIGHT);
      medallion.add(new THREE.Mesh(prongGeo, brightGoldMat));
    }

    const damaruProfile = [
      new THREE.Vector2(0.002, -0.032),
      new THREE.Vector2(0.018, -0.032),
      new THREE.Vector2(0.015, -0.020),
      new THREE.Vector2(0.005, 0.0),
      new THREE.Vector2(0.015, 0.020),
      new THREE.Vector2(0.018, 0.032),
      new THREE.Vector2(0.002, 0.032),
    ];
    const damaruGeo = new THREE.LatheGeometry(damaruProfile, 12);
    damaruGeo.rotateZ(Math.PI * 0.5);
    applyUniformVertexColor(damaruGeo, NANDI_GOLD_BRIGHT);
    const damaru = new THREE.Mesh(damaruGeo, brightGoldMat);
    damaru.position.set(0, -0.020, 0.035 + flankSurfZ(0, -0.020));
    damaru.rotation.z = -0.22;
    medallion.add(damaru);

    saddle.add(medallion);
  }

  return saddle;
}

/**
 * Builds an ornate multi-part hanging bronze ritual bell (Ghanta) for Nandi's neck collar.
 */
function createMiniatureNeckBellGeo(): THREE.BufferGeometry {
  const profile = [
    new THREE.Vector2(0.0, -0.006),
    new THREE.Vector2(0.016, -0.013),
    new THREE.Vector2(0.022, -0.024),
    new THREE.Vector2(0.026, -0.040),
    new THREE.Vector2(0.030, -0.044),
    new THREE.Vector2(0.044, -0.072),
    new THREE.Vector2(0.049, -0.080),
    new THREE.Vector2(0.042, -0.080),
    new THREE.Vector2(0.031, -0.056),
    new THREE.Vector2(0.020, -0.028),
    new THREE.Vector2(0.011, -0.009),
    new THREE.Vector2(0.0, 0.0),
  ];
  const geo = new THREE.LatheGeometry(profile, 18);
  geo.computeVertexNormals();
  applyCavityGradient(geo, (i, p) =>
    THREE.MathUtils.clamp(0.24 - p.getY(i) * 2.2, 0.14, 0.62),
  );
  return geo;
}

/**
 * Creates a sculpted curved lanceolate Bel/mango leaf geometry with midrib arch (no BoxGeometry!).
 */
function createSculptedBelLeafGeo(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.018, 0.018, 0.020, 0.050, 0.010, 0.078);
  s.quadraticCurveTo(0.003, 0.092, 0, 0.100);
  s.quadraticCurveTo(-0.003, 0.092, -0.010, 0.078);
  s.bezierCurveTo(-0.020, 0.050, -0.018, 0.018, 0, 0);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.0035,
    bevelEnabled: true,
    bevelThickness: 0.0015,
    bevelSize: 0.0015,
    bevelSegments: 1,
    curveSegments: 8,
  });
  geo.translate(0, 0, -0.00175);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp(y / 0.100, 0, 1);
    const arch = Math.pow(t, 1.45) * 0.032;
    const midFold = Math.abs(x) * 0.34;
    pos.setZ(i, z + arch - midFold);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a sculpted wavy multi-strand hair-switch tuft (Chamara) for the tip of Nandi's tail.
 * Outward-wound watertight solid bronze geometry (never backface-culled/transparent!).
 */
function createTailHairSwitchGeo(): THREE.BufferGeometry {
  const uSegs = 20;
  const vSegs = 24;
  const len = 0.25;
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= uSegs; i++) {
    const u = i / uSegs;
    const y = u * len;
    const env = Math.sin(Math.pow(u, 0.56) * Math.PI) * (1 - u * 0.22);
    const baseR = 0.022 + env * 0.044;
    const twist = u * 1.65;

    for (let j = 0; j <= vSegs; j++) {
      const v = j / vSegs;
      const theta = v * Math.PI * 2;
      const strand = Math.cos((theta + twist) * 8.0) * 0.010 * Math.sin(u * Math.PI);
      const r = Math.max(0.004, baseR + strand);
      positions.push(Math.cos(theta) * r, y, Math.sin(theta) * r);
      uvs.push(v, u);

      const cav = THREE.MathUtils.clamp(
        0.34 + (strand < 0 ? 0.34 : -0.10) + u * 0.14,
        0.14,
        0.80,
      );
      if (cav > 0.5) {
        _cTmp.lerpColors(NANDI_GOLD_MID, NANDI_GOLD_DARK, (cav - 0.5) * 2.0);
      } else {
        _cTmp.lerpColors(NANDI_GOLD_BRIGHT, NANDI_GOLD_MID, cav * 2.0);
      }
      colors.push(_cTmp.r, _cTmp.g, _cTmp.b);
    }
  }

  const stride = vSegs + 1;
  for (let i = 0; i < uSegs; i++) {
    for (let j = 0; j < vSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      // Outward-facing CCW winding (b-a = +Y, d-a = +theta (+Z at theta=0) -> (+Y)x(+Z)=+X outward!)
      indices.push(a, b, d, b, c, d);
    }
  }

  const baseIdx = positions.length / 3;
  positions.push(0, 0, 0);
  uvs.push(0.5, 0);
  colors.push(NANDI_GOLD_DARK.r, NANDI_GOLD_DARK.g, NANDI_GOLD_DARK.b);
  for (let j = 0; j < vSegs; j++) {
    indices.push(baseIdx, j, j + 1);
  }

  const tipIdx = positions.length / 3;
  positions.push(0, len + 0.012, 0);
  uvs.push(0.5, 1);
  colors.push(NANDI_GOLD_BRIGHT.r, NANDI_GOLD_BRIGHT.g, NANDI_GOLD_BRIGHT.b);
  const lastRow = uSegs * stride;
  for (let j = 0; j < vSegs; j++) {
    indices.push(tipIdx, lastRow + j + 1, lastRow + j);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  weldLoftSeamNormals(geo, uSegs, vSegs);
  return geo;
}

/**
 * Generates a rich multi-tiered botanical Sayapatri (marigold) flower geometry
 * with layered cupped radial petals and baked petal-valley gradient shading.
 */
function createDetailedMarigoldBlossomGeo(
  radius = 0.048,
  palette: 'gold' | 'saffron' = 'gold',
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const valleyColor = new THREE.Color(palette === 'saffron' ? 0x8d2904 : 0xbd5404);
  const midColor = new THREE.Color(palette === 'saffron' ? 0xe55c0b : 0xf49812);
  const tipColor = new THREE.Color(palette === 'saffron' ? 0xff932e : 0xffcd38);

  const addPetal = (
    angle: number,
    ringR: number,
    ringY: number,
    tiltX: number,
    pWidth: number,
    pLen: number,
    ruffleSeed: number,
  ) => {
    const baseVtx = positions.length / 3;
    const uSegs = 2;
    const vSegs = 3;
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    const ct = Math.cos(tiltX);
    const st = Math.sin(tiltX);

    for (let iv = 0; iv <= vSegs; iv++) {
      const v = iv / vSegs;
      const wHalf = pWidth * 0.5 * Math.sin(Math.pow(v, 0.62) * Math.PI * 0.88 + 0.14);
      const cupDepth = Math.sin(v * Math.PI) * pLen * 0.22;

      for (let iu = 0; iu <= uSegs; iu++) {
        const u = iu / uSegs;
        const s = u * 2 - 1;
        const lx = s * wHalf;
        const scallop = v > 0.72 ? Math.sin((u * 2 + ruffleSeed) * Math.PI) * 0.003 : 0;
        const ly = v * pLen + scallop;
        const lz = cupDepth - (1 - s * s) * pLen * 0.16;

        // Tilt outward from vertical flower axis, then rotate around Y by ring angle
        const ty = ly * ct - lz * st + ringY;
        const tz = ly * st + lz * ct + ringR;
        const wx = lx * ca + tz * sa;
        const wz = -lx * sa + tz * ca;

        positions.push(wx, ty, wz);
        uvs.push(u, v);

        if (v < 0.45) {
          _cTmp.lerpColors(valleyColor, midColor, v / 0.45);
        } else {
          _cTmp.lerpColors(midColor, tipColor, (v - 0.45) / 0.55);
        }
        colors.push(_cTmp.r, _cTmp.g, _cTmp.b);
      }
    }

    const stride = uSegs + 1;
    for (let iv = 0; iv < vSegs; iv++) {
      for (let iu = 0; iu < uSegs; iu++) {
        const a = baseVtx + iv * stride + iu;
        const b = baseVtx + iv * stride + iu + 1;
        const c = baseVtx + (iv + 1) * stride + iu + 1;
        const d = baseVtx + (iv + 1) * stride + iu;
        indices.push(a, b, c, a, c, d, a, c, b, a, d, c);
      }
    }
  };

  // 3 lush concentric petal rings (outer flared -> mid cupped -> inner tufted crown)
  const rings: Array<{ count: number; r: number; y: number; tilt: number; w: number; l: number }> = [
    { count: 12, r: radius * 0.24, y: 0.0, tilt: 1.08, w: radius * 0.54, l: radius * 0.76 },
    { count: 9, r: radius * 0.14, y: radius * 0.12, tilt: 0.68, w: radius * 0.46, l: radius * 0.64 },
    { count: 6, r: radius * 0.05, y: radius * 0.22, tilt: 0.28, w: radius * 0.36, l: radius * 0.48 },
  ];
  rings.forEach((rg, rIdx) => {
    for (let p = 0; p < rg.count; p++) {
      const ang = ((p + rIdx * 0.45) / rg.count) * Math.PI * 2;
      addPetal(ang, rg.r, rg.y, rg.tilt, rg.w, rg.l, p + rIdx * 3);
    }
  });

  // Compact central stamen dome
  const centerIdx = positions.length / 3;
  const domeRings = 8;
  positions.push(0, radius * 0.52, 0);
  uvs.push(0.5, 0.5);
  colors.push(valleyColor.r, valleyColor.g, valleyColor.b);
  for (let d = 0; d <= domeRings; d++) {
    const a = (d / domeRings) * Math.PI * 2;
    positions.push(Math.cos(a) * radius * 0.18, radius * 0.38, Math.sin(a) * radius * 0.18);
    uvs.push(0.5, 0.5);
    colors.push(midColor.r, midColor.g, midColor.b);
  }
  for (let d = 0; d < domeRings; d++) {
    indices.push(centerIdx, centerIdx + 1 + d + 1, centerIdx + 1 + d);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

interface NandiMonumentTheme {
  name: string;
  matPrefix: string;
  bullDark: THREE.Color;
  bullMid: THREE.Color;
  bullBright: THREE.Color;
  patinaDark: THREE.Color;
  patinaMid: THREE.Color;
  patinaCrest: THREE.Color;
  giltRoughness: number;
  giltMetalness: number;
  brightRoughness: number;
  brightMetalness: number;
  envMapIntensity?: number;
  useWorldScaledPedestalUvs: boolean;
  customRailMat?: THREE.Material;
  mats: {
    blackBasaltMat: THREE.Material;
    granitePlinthMat: THREE.Material;
    tier2WallMat: THREE.Material;
    sandstoneCopingMat: THREE.Material;
    repousseSilverMat: THREE.Material;
    sindoorMat: THREE.Material;
    crimsonTrimMat: THREE.Material;
    belLeafMat: THREE.Material;
  };
}

/**
 * Builds the complete museum-grade, anatomically sculpted & richly embellished
 * Golden Nandi Bull monument on its carved 3-tier Newari granite & Padmapitha lotus pedestal.
 */
export function buildDetailedGoldenNandiMonument(
  mats: PashupatinathPbrMaterials,
  _diyoFlameMat: THREE.Material,
): THREE.Group {
  return buildNandiMonumentCore({
    name: 'PashupatiGoldenNandiMonument',
    matPrefix: 'pashupati-nandi',
    bullDark: PASHUPATI_GOLD_DARK,
    bullMid: PASHUPATI_GOLD_MID,
    bullBright: PASHUPATI_GOLD_BRIGHT,
    patinaDark: PASHUPATI_PATINA_DARK,
    patinaMid: PASHUPATI_PATINA_MID,
    patinaCrest: PASHUPATI_PATINA_CREST,
    giltRoughness: 0.28,
    giltMetalness: 0.78,
    brightRoughness: 0.22,
    brightMetalness: 0.84,
    useWorldScaledPedestalUvs: false,
    mats: {
      blackBasaltMat: mats.blackBasaltMat,
      granitePlinthMat: mats.granitePlinthMat,
      tier2WallMat: mats.granitePlinthMat,
      sandstoneCopingMat: mats.sandstoneCopingMat,
      repousseSilverMat: mats.repousseSilverMat,
      sindoorMat: mats.sindoorMat,
      crimsonTrimMat: mats.crimsonTrimMat,
      belLeafMat: mats.belLeafMat,
    },
  });
}

/**
 * Copies the full museum-grade Pashupatinath Nandi monument and carved 3-tier Newari pedestal
 * into Pumdikot using Pumdikot's dark hammered copper-bronze, dark basalt/brick/granite pedestal,
 * and brushed stainless steel perimeter guardrails (non-golden palette).
 */
export function buildPumdikotBronzeNandiMonument(
  mats: PumdikotPbrMaterials,
  pedestalMats: PumdikotPbrMaterials = mats,
): THREE.Group {
  return buildNandiMonumentCore({
    name: 'PumdikotBronzeNandiMonument',
    matPrefix: 'pumdikot-nandi',
    bullDark: new THREE.Color(0x7a470c),
    bullMid: new THREE.Color(0xd99b24),
    bullBright: new THREE.Color(0xffcf45),
    patinaDark: new THREE.Color(0x3b2208),
    patinaMid: new THREE.Color(0x734614),
    patinaCrest: new THREE.Color(0xb57a22),
    giltRoughness: 0.18,
    giltMetalness: 0.92,
    brightRoughness: 0.14,
    brightMetalness: 0.96,
    envMapIntensity: 1.38,
    useWorldScaledPedestalUvs: true,
    customRailMat: pedestalMats.stainlessRailMat,
    mats: {
      blackBasaltMat: pedestalMats.blackBasaltMat,
      granitePlinthMat: pedestalMats.dressedGraniteMat,
      tier2WallMat: pedestalMats.dachiAppaBrickMat,
      sandstoneCopingMat: pedestalMats.dressedGraniteMat,
      repousseSilverMat: pedestalMats.silverMoonMat,
      sindoorMat: pedestalMats.crimsonGateMat,
      crimsonTrimMat: pedestalMats.crimsonGateMat,
      belLeafMat: pedestalMats.belLeafMat,
    },
  });
}

function buildNandiMonumentCore(theme: NandiMonumentTheme): THREE.Group {
  const prevPalette = [
    NANDI_GOLD_DARK,
    NANDI_GOLD_MID,
    NANDI_GOLD_BRIGHT,
    NANDI_PATINA_DARK,
    NANDI_PATINA_MID,
    NANDI_PATINA_CREST,
  ];
  NANDI_GOLD_DARK = theme.bullDark;
  NANDI_GOLD_MID = theme.bullMid;
  NANDI_GOLD_BRIGHT = theme.bullBright;
  NANDI_PATINA_DARK = theme.patinaDark;
  NANDI_PATINA_MID = theme.patinaMid;
  NANDI_PATINA_CREST = theme.patinaCrest;

  try {
    const mats = theme.mats;
    const nandiGroup = new THREE.Group();
    nandiGroup.name = theme.name;

    const { normalMap, roughnessMap } = getNandiCastBronzeTextures();

    const makePedBox = (w: number, h: number, d: number) =>
      theme.useWorldScaledPedestalUvs
        ? createUvScaledBox(w, h, d, 1.0, 0.35)
        : new THREE.BoxGeometry(w, h, d);

    // Dedicated singleton PBR materials for Nandi sculpture (merged automatically by meshOptimization)
    const nandiGiltBronzeMat = getCachedMaterial(null, `${theme.matPrefix}-gilt-bronze`, () => {
      return new THREE.MeshStandardMaterial({
        color: 0xffffff,
        vertexColors: true,
        roughness: theme.giltRoughness,
        metalness: theme.giltMetalness,
        normalMap,
        normalScale: new THREE.Vector2(0.32, 0.32),
        roughnessMap,
        envMapIntensity: theme.envMapIntensity ?? 1.0,
      });
    });

    const nandiBrightGoldMat = getCachedMaterial(null, `${theme.matPrefix}-bright-gold`, () => {
      return new THREE.MeshStandardMaterial({
        color: 0xffffff,
        vertexColors: true,
        roughness: theme.brightRoughness,
        metalness: theme.brightMetalness,
        normalMap,
        normalScale: new THREE.Vector2(0.20, 0.20),
        roughnessMap,
        envMapIntensity: theme.envMapIntensity ?? 1.0,
      });
    });

    const nandiPatinaMat = getCachedMaterial(null, `${theme.matPrefix}-patina-bronze`, () => {
      return new THREE.MeshStandardMaterial({
        color: 0xffffff,
        vertexColors: true,
        roughness: 0.50,
        metalness: 0.44,
        normalMap,
        normalScale: new THREE.Vector2(0.30, 0.30),
      });
    });

    const nandiBrocadeMat = getCachedMaterial(null, `${theme.matPrefix}-crimson-brocade`, () => {
      return new THREE.MeshStandardMaterial({
        color: 0x861916,
        vertexColors: true,
        roughness: 0.76,
        metalness: 0.06,
        side: THREE.DoubleSide,
      });
    });

    const nandiMarigoldMat = getCachedMaterial(null, `${theme.matPrefix}-marigold-petal`, () => {
      return new THREE.MeshStandardMaterial({
        color: 0xffffff,
        vertexColors: true,
        roughness: 0.68,
        metalness: 0.02,
      });
    });

    const nandiCalyxMat = getCachedMaterial(null, `${theme.matPrefix}-bel-calyx`, () => {
      return new THREE.MeshStandardMaterial({
        color: 0x2f6a29,
        roughness: 0.66,
        metalness: 0.03,
      });
    });

    const nandiRailMat = theme.customRailMat ?? nandiGiltBronzeMat;

    // =========================================================================
    // 1. CARVED 3-TIER NEWARI GRANITE, BASALT & PADMAPITHA LOTUS PEDESTAL (5.5m x 3.8m)
    // =========================================================================
    const s1Base = new THREE.Mesh(makePedBox(5.50, 0.12, 3.80), mats.blackBasaltMat);
    s1Base.position.y = 0.06;
    s1Base.castShadow = true;
    s1Base.receiveShadow = true;

    const s1Body = new THREE.Mesh(makePedBox(5.34, 0.34, 3.64), mats.granitePlinthMat);
    s1Body.position.y = 0.29;
    s1Body.castShadow = true;
    s1Body.receiveShadow = true;

    const s1Cornice = new THREE.Mesh(makePedBox(5.44, 0.09, 3.74), mats.sandstoneCopingMat);
    s1Cornice.position.y = 0.505;
    s1Cornice.castShadow = true;
    s1Cornice.receiveShadow = true;
    nandiGroup.add(s1Base, s1Body, s1Cornice);

  // Tier 1 corner pilasters
  for (const cx of [-2.62, 2.62]) {
    for (const cz of [-1.77, 1.77]) {
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.18), mats.blackBasaltMat);
      pilaster.position.set(cx, 0.29, cz);
      const pCap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.22), mats.sandstoneCopingMat);
      pCap.position.set(cx, 0.44, cz);
      const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.22), mats.sandstoneCopingMat);
      pBase.position.set(cx, 0.14, cz);
      nandiGroup.add(pilaster, pCap, pBase);
    }
  }

  // Carved Framed Newari Stone Mandala Niche Panels on Tier 1
  const nichePetalGeo = createCarvedLotusPetalGeometry(0.036, 0.068, 0.010);
  const nicheOuterRingGeo = new THREE.TorusGeometry(0.072, 0.012, 8, 18);
  const nicheInnerBossGeo = new THREE.SphereGeometry(0.024, 8, 6);
  const addTier1CarvedNiche = (px: number, pz: number, rotY: number, width: number) => {
    const ng = new THREE.Group();
    ng.position.set(px, 0.29, pz);
    ng.rotation.y = rotY;

    const backPlate = new THREE.Mesh(new THREE.BoxGeometry(width, 0.21, 0.022), mats.blackBasaltMat);
    const topFrame = new THREE.Mesh(new THREE.BoxGeometry(width + 0.06, 0.034, 0.040), mats.sandstoneCopingMat);
    topFrame.position.set(0, 0.115, 0.008);
    const botFrame = new THREE.Mesh(new THREE.BoxGeometry(width + 0.06, 0.034, 0.040), mats.sandstoneCopingMat);
    botFrame.position.set(0, -0.115, 0.008);
    const lStile = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.24, 0.040), mats.sandstoneCopingMat);
    lStile.position.set(-width * 0.5 - 0.01, 0, 0.008);
    const rStile = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.24, 0.040), mats.sandstoneCopingMat);
    rStile.position.set(width * 0.5 + 0.01, 0, 0.008);

    const outerRing = new THREE.Mesh(nicheOuterRingGeo, mats.sandstoneCopingMat);
    outerRing.position.z = 0.016;
    const boss = new THREE.Mesh(nicheInnerBossGeo, mats.sandstoneCopingMat);
    boss.scale.set(1, 1, 0.55);
    boss.position.z = 0.020;
    ng.add(backPlate, topFrame, botFrame, lStile, rStile, outerRing, boss);

    for (let p = 0; p < 8; p++) {
      const pa = (p / 8) * Math.PI * 2;
      const pet = new THREE.Mesh(nichePetalGeo, mats.sandstoneCopingMat);
      pet.position.set(Math.cos(pa) * 0.022, Math.sin(pa) * 0.022, 0.016);
      pet.rotation.z = pa - Math.PI * 0.5;
      pet.rotation.x = 0.12;
      ng.add(pet);
    }

    for (const sx of [-width * 0.32, width * 0.32]) {
      const miniCol = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.020, 0.18, 8), mats.sandstoneCopingMat);
      miniCol.position.set(sx, 0, 0.014);
      ng.add(miniCol);
    }
    nandiGroup.add(ng);
  };

  for (const sz of [-1.83, 1.83]) {
    const rotY = sz > 0 ? 0 : Math.PI;
    for (const rx of [-1.45, 0, 1.45]) {
      addTier1CarvedNiche(rx, sz, rotY, 1.08);
    }
  }
  for (const sx of [-2.68, 2.68]) {
    const rotY = sx > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    for (const rz of [-0.85, 0.85]) {
      addTier1CarvedNiche(sx, rz, rotY, 1.12);
    }
  }

  // Tier 2 Carved Stone Plinth Molding, Recessed Relief Corbels & Overhanging Cornice (NO spiky white teeth!)
  const s2BaseMolding = new THREE.Mesh(makePedBox(4.86, 0.075, 3.26), mats.sandstoneCopingMat);
  s2BaseMolding.position.y = 0.587;
  s2BaseMolding.receiveShadow = true;

  const s2Core = new THREE.Mesh(makePedBox(4.74, 0.36, 3.14), mats.tier2WallMat);
  s2Core.position.y = 0.805;
  s2Core.castShadow = true;
  s2Core.receiveShadow = true;

  const s2MidBand = new THREE.Mesh(makePedBox(4.80, 0.055, 3.20), mats.blackBasaltMat);
  s2MidBand.position.y = 0.78;

  const s2Cornice = new THREE.Mesh(makePedBox(4.90, 0.11, 3.30), mats.sandstoneCopingMat);
  s2Cornice.name = 'NandiTier2Cornice';
  s2Cornice.position.y = 1.045;
  s2Cornice.castShadow = true;
  s2Cornice.receiveShadow = true;
  nandiGroup.add(s2BaseMolding, s2Core, s2MidBand, s2Cornice);

  // Carved Stone Console Corbel Brackets & Rosette Bosses seated cleanly between moldings
  const corbelGeo = new THREE.BoxGeometry(0.11, 0.14, 0.055);
  const corbelBossGeo = new THREE.CylinderGeometry(0.058, 0.068, 0.036, 12);
  corbelBossGeo.rotateX(Math.PI * 0.5);
  for (const sz of [-1.58, 1.58]) {
    const sgn = Math.sign(sz);
    for (let i = -5; i <= 5; i++) {
      const corbel = new THREE.Mesh(corbelGeo, mats.granitePlinthMat);
      corbel.position.set(i * 0.40, 0.92, sz + sgn * 0.015);
      const boss = new THREE.Mesh(corbelBossGeo, mats.sandstoneCopingMat);
      boss.position.set(i * 0.40, 0.68, sz + sgn * 0.012);
      nandiGroup.add(corbel, boss);
    }
  }
  for (const sx of [-2.38, 2.38]) {
    const sgn = Math.sign(sx);
    for (let i = -3; i <= 3; i++) {
      const corbel = new THREE.Mesh(corbelGeo, mats.granitePlinthMat);
      corbel.rotation.y = Math.PI * 0.5;
      corbel.position.set(sx + sgn * 0.015, 0.92, i * 0.40);
      const boss = new THREE.Mesh(corbelBossGeo, mats.sandstoneCopingMat);
      boss.rotation.y = Math.PI * 0.5;
      boss.position.set(sx + sgn * 0.012, 0.68, i * 0.40);
      nandiGroup.add(corbel, boss);
    }
  }

  // Tier 3 Basalt & Sandstone Padmapitha Throne Slab (y = 1.10 .. 1.50)
  const s3Basalt = new THREE.Mesh(makePedBox(4.52, 0.26, 2.88), mats.blackBasaltMat);
  s3Basalt.position.y = 1.23;
  s3Basalt.castShadow = true;
  s3Basalt.receiveShadow = true;

  const s3Deck = new THREE.Mesh(makePedBox(4.36, 0.14, 2.72), mats.sandstoneCopingMat);
  s3Deck.name = 'NandiTier3Deck';
  s3Deck.position.y = 1.43;
  s3Deck.castShadow = true;
  s3Deck.receiveShadow = true;
  nandiGroup.add(s3Basalt, s3Deck);

  // Contoured Rounded-Rectangle Padmapitha Carved Bronze Lotus Throne Rim (muted warm gilt, no white glare!)
  const makeRoundedRectShape = (w: number, d: number, r: number): THREE.Shape => {
    const s = new THREE.Shape();
    s.moveTo(-w * 0.5 + r, -d * 0.5);
    s.lineTo(w * 0.5 - r, -d * 0.5);
    s.quadraticCurveTo(w * 0.5, -d * 0.5, w * 0.5, -d * 0.5 + r);
    s.lineTo(w * 0.5, d * 0.5 - r);
    s.quadraticCurveTo(w * 0.5, d * 0.5, w * 0.5 - r, d * 0.5);
    s.lineTo(-w * 0.5 + r, d * 0.5);
    s.quadraticCurveTo(-w * 0.5, d * 0.5, -w * 0.5, d * 0.5 - r);
    s.lineTo(-w * 0.5, -d * 0.5 + r);
    s.quadraticCurveTo(-w * 0.5, -d * 0.5, -w * 0.5 + r, -d * 0.5);
    return s;
  };

  const throneBedGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(3.50, 2.02, 0.34), {
    depth: 0.052,
    bevelEnabled: true,
    bevelThickness: 0.020,
    bevelSize: 0.032,
    bevelSegments: 3,
    curveSegments: 12,
  });
  throneBedGeo.rotateX(-Math.PI * 0.5);
  applyUniformVertexColor(throneBedGeo, NANDI_GOLD_DARK);
  const throneBed = new THREE.Mesh(throneBedGeo, nandiGiltBronzeMat);
  throneBed.position.y = 1.495;
  throneBed.castShadow = true;
  nandiGroup.add(throneBed);

  const thronePetalGeo = createCarvedLotusPetalGeometry(0.14, 0.15, 0.022);
  applyUniformVertexColor(thronePetalGeo, NANDI_GOLD_MID);
  const sampleRoundedPerimeter = (
    t: number,
    hw: number,
    hd: number,
  ): { x: number; z: number; nx: number; nz: number } => {
    const a = t * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const p = 4.0;
    const norm = Math.pow(Math.pow(Math.abs(ca), p) + Math.pow(Math.abs(sa), p), -1 / p);
    const x = ca * norm * hw;
    const z = sa * norm * hd;
    const gx = (Math.sign(ca) * Math.pow(Math.abs(ca), p - 1)) / hw;
    const gz = (Math.sign(sa) * Math.pow(Math.abs(sa), p - 1)) / hd;
    const gLen = Math.hypot(gx, gz) || 1;
    return { x, z, nx: gx / gLen, nz: gz / gLen };
  };

  const thronePetalCount = 40;
  for (let i = 0; i < thronePetalCount; i++) {
    const pt = sampleRoundedPerimeter(i / thronePetalCount, 1.785, 1.045);
    const pet = new THREE.Mesh(thronePetalGeo, nandiGiltBronzeMat);
    pet.position.set(pt.x, 1.502, pt.z);
    pet.rotation.order = 'YXZ';
    pet.rotation.y = Math.atan2(pt.nx, pt.nz);
    pet.rotation.x = 0.52;
    nandiGroup.add(pet);
  }

  // Ornate Turned Lathe Brass Perimeter Guardrails seated cleanly on Tier 1 cornice (clear of Tier 2 wall)
  const balusterProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.090, 0.0),
    new THREE.Vector2(0.090, 0.06),
    new THREE.Vector2(0.056, 0.12),
    new THREE.Vector2(0.072, 0.34),
    new THREE.Vector2(0.046, 0.46),
    new THREE.Vector2(0.066, 0.68),
    new THREE.Vector2(0.045, 0.88),
    new THREE.Vector2(0.076, 1.02),
    new THREE.Vector2(0.058, 1.10),
    new THREE.Vector2(0.022, 1.20),
    new THREE.Vector2(0.0, 1.23),
  ];
  const balusterGeo = new THREE.LatheGeometry(balusterProfile, 16);
  balusterGeo.computeVertexNormals();
  if (!theme.customRailMat) applyUniformVertexColor(balusterGeo, NANDI_GOLD_MID);

  const railCollarGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.088, 14);
  if (!theme.customRailMat) applyUniformVertexColor(railCollarGeo, NANDI_GOLD_MID);
  const railFlangeGeo = new THREE.TorusGeometry(0.042, 0.014, 8, 14);
  if (!theme.customRailMat) applyUniformVertexColor(railFlangeGeo, NANDI_GOLD_DARK);

  const postXs = [-2.585, -0.86, 0.86, 2.585];
  const postZs = [-1.76, 1.76];
  let postIdx = 0;
  for (const px of postXs) {
    for (const pz of postZs) {
      const post = new THREE.Mesh(balusterGeo, nandiRailMat);
      post.name = `NandiGuardrailPost_${postIdx++}`;
      post.position.set(px, 0.55, pz);
      post.castShadow = true;
      nandiGroup.add(post);

      for (const ry of [1.14, 1.54]) {
        const collar = new THREE.Mesh(railCollarGeo, nandiRailMat);
        collar.position.set(px, ry, pz);
        nandiGroup.add(collar);

        if (px > -2.55) {
          const fl = new THREE.Mesh(railFlangeGeo, nandiRailMat);
          fl.rotation.y = Math.PI * 0.5;
          fl.position.set(px - 0.068, ry, pz);
          nandiGroup.add(fl);
        }
        if (px < 2.55) {
          const fr = new THREE.Mesh(railFlangeGeo, nandiRailMat);
          fr.rotation.y = Math.PI * 0.5;
          fr.position.set(px + 0.068, ry, pz);
          nandiGroup.add(fr);
        }
        if (Math.abs(px) > 2.50) {
          const fz = new THREE.Mesh(railFlangeGeo, nandiRailMat);
          fz.position.set(px, ry, pz - Math.sign(pz) * 0.068);
          nandiGroup.add(fz);
        }
      }
    }
  }

  const longRailGeo = new THREE.CylinderGeometry(0.028, 0.028, 5.17, 12);
  longRailGeo.rotateZ(Math.PI * 0.5);
  if (!theme.customRailMat) applyUniformVertexColor(longRailGeo, NANDI_GOLD_MID);
  for (const pz of postZs) {
    for (const ry of [1.14, 1.54]) {
      const rail = new THREE.Mesh(longRailGeo, nandiRailMat);
      rail.position.set(0, ry, pz);
      rail.castShadow = true;
      nandiGroup.add(rail);
    }
  }

  const endRailGeo = new THREE.CylinderGeometry(0.028, 0.028, 3.52, 12);
  endRailGeo.rotateX(Math.PI * 0.5);
  if (!theme.customRailMat) applyUniformVertexColor(endRailGeo, NANDI_GOLD_MID);
  for (const px of [-2.585, 2.585]) {
    for (const ry of [1.14, 1.54]) {
      const endRail = new THREE.Mesh(endRailGeo, nandiRailMat);
      endRail.position.set(px, ry, 0);
      endRail.castShadow = true;
      nandiGroup.add(endRail);
    }
  }

  // Sculpted Crimson Silk-Velvet & Gold Zari Cushion Pad (Asana) at y = 1.54 .. 1.69
  const cushionGeo = new THREE.ExtrudeGeometry(makeRoundedRectShape(3.24, 1.76, 0.28), {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.036,
    bevelSize: 0.05,
    bevelSegments: 4,
    curveSegments: 12,
  });
  cushionGeo.rotateX(-Math.PI * 0.5);
  applyUniformVertexColor(cushionGeo, new THREE.Color(0x9e1b18));
  const cushionMesh = new THREE.Mesh(cushionGeo, nandiBrocadeMat);
  cushionMesh.position.y = 1.56;
  cushionMesh.receiveShadow = true;
  cushionMesh.castShadow = true;
  nandiGroup.add(cushionMesh);

  // Subtle gold zari piping along cushion rim (non-glaring bronze-gold)
  const cushionPipingPts: THREE.Vector3[] = [];
  for (let i = 0; i < 40; i++) {
    const pt = sampleRoundedPerimeter(i / 40, 1.66, 0.92);
    cushionPipingPts.push(new THREE.Vector3(pt.x, 1.608, pt.z));
  }
  const cushionPipingCurve = new THREE.CatmullRomCurve3(cushionPipingPts, true);
  const cushionPipingGeo = new THREE.TubeGeometry(cushionPipingCurve, 64, 0.018, 8, true);
  applyUniformVertexColor(cushionPipingGeo, NANDI_GOLD_MID);
  nandiGroup.add(new THREE.Mesh(cushionPipingGeo, nandiGiltBronzeMat));

  // Downward-draping Corner Zari Cord Loops & Turned Fluted Corner Tassels
  const cLoopGeo = new THREE.TorusGeometry(0.022, 0.007, 6, 12);
  applyUniformVertexColor(cLoopGeo, NANDI_GOLD_MID);
  const cCapProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.026, -0.008),
    new THREE.Vector2(0.032, -0.026),
    new THREE.Vector2(0.018, -0.040),
    new THREE.Vector2(0.034, -0.050),
    new THREE.Vector2(0.0, -0.050),
  ];
  const cCapGeo = new THREE.LatheGeometry(cCapProfile, 14);
  applyUniformVertexColor(cCapGeo, NANDI_GOLD_MID);
  const cSkirtGeo = new THREE.ConeGeometry(0.040, 0.10, 14);
  applyCavityGradient(cSkirtGeo, () => 0.32);

  for (const tx of [-1.50, 1.50]) {
    for (const tz of [-0.82, 0.82]) {
      const cornerGroup = new THREE.Group();
      cornerGroup.position.set(tx, 1.605, tz);
      const loop = new THREE.Mesh(cLoopGeo, nandiGiltBronzeMat);
      loop.rotation.y = Math.atan2(tx, tz);
      const cap = new THREE.Mesh(cCapGeo, nandiGiltBronzeMat);
      cap.position.y = -0.012;
      const skirt = new THREE.Mesh(cSkirtGeo, nandiGiltBronzeMat);
      skirt.position.y = -0.105;
      cornerGroup.add(loop, cap, skirt);
      nandiGroup.add(cornerGroup);
    }
  }

  // =========================================================================
  // 2. ANATOMICALLY SCULPTED GILDED BRONZE COUCHANT NANDI BULL (facing East +X)
  // =========================================================================
  const bull = new THREE.Group();
  bull.name = 'PashupatiNandiStatue';
  bull.position.y = 1.66;

  const torsoSpine = getNandiTorsoSpine();
  const neckSpine = getNandiNeckSpine();
  const headAxis = getNandiHeadSpine();

  const torsoMesh = new THREE.Mesh(createNandiTorsoGeo(torsoSpine), nandiGiltBronzeMat);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;

  const humpMesh = new THREE.Mesh(createNandiHumpGeo(), nandiGiltBronzeMat);
  humpMesh.castShadow = true;
  humpMesh.receiveShadow = true;

  const neckMesh = new THREE.Mesh(createNandiNeckGeo(neckSpine), nandiGiltBronzeMat);
  neckMesh.castShadow = true;
  neckMesh.receiveShadow = true;

  const headMesh = new THREE.Mesh(createNandiHeadGeo(headAxis), nandiGiltBronzeMat);
  headMesh.name = 'NandiSculptedHead';
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;

  bull.add(torsoMesh, humpMesh, neckMesh, headMesh);

  // -------------------------------------------------------------------------
  // 2a. Serene Classical Bronze Almond Eyes (Sculpted Eyelids + Bronze Globe, NO Googly Whites!)
  // -------------------------------------------------------------------------
  const eyeSocketRimGeo = new THREE.TorusGeometry(0.050, 0.008, 8, 20);
  applyUniformVertexColor(eyeSocketRimGeo, NANDI_GOLD_DARK);
  const eyeGlobeGeo = new THREE.SphereGeometry(0.042, 16, 12);
  eyeGlobeGeo.scale(1.18, 0.78, 0.74);
  applyCavityGradient(eyeGlobeGeo, () => 0.26);
  const irisEngraveGeo = new THREE.TorusGeometry(0.022, 0.0045, 8, 16);
  applyUniformVertexColor(irisEngraveGeo, NANDI_PATINA_DARK);
  const pupilGeo = new THREE.SphereGeometry(0.015, 10, 8);
  pupilGeo.scale(1.2, 0.65, 0.5);
  applyUniformVertexColor(pupilGeo, NANDI_PATINA_DARK);

  const upperLidGeo = new THREE.TorusGeometry(0.048, 0.013, 8, 18, Math.PI * 1.08);
  applyUniformVertexColor(upperLidGeo, NANDI_GOLD_BRIGHT);
  const lowerLidGeo = new THREE.TorusGeometry(0.046, 0.010, 8, 16, Math.PI * 0.96);
  applyUniformVertexColor(lowerLidGeo, NANDI_GOLD_MID);

  for (const sz of [-1, 1]) {
    const eyePos = sampleNandiHeadSurface(headAxis, 0.42, sz * 0.98, 0.004);
    const surfNorm = sampleNandiHeadNormal(headAxis, 0.42, sz * 0.98);
    const eyeForward = surfNorm.clone().lerp(new THREE.Vector3(1, 0.04, 0), 0.30).normalize();
    const eyeRight = new THREE.Vector3().crossVectors(_up, eyeForward).normalize();
    const eyeUp = new THREE.Vector3().crossVectors(eyeForward, eyeRight).normalize();
    const eyeMat4 = new THREE.Matrix4().makeBasis(eyeRight, eyeUp, eyeForward);

    const eyeGroup = new THREE.Group();
    eyeGroup.name = sz > 0 ? 'NandiEyeRight' : 'NandiEyeLeft';
    eyeGroup.position.copy(eyePos);
    eyeGroup.quaternion.setFromRotationMatrix(eyeMat4);

    const socketRim = new THREE.Mesh(eyeSocketRimGeo, nandiGiltBronzeMat);
    socketRim.scale.set(1.18, 0.78, 1.0);
    socketRim.position.z = -0.004;

    const globe = new THREE.Mesh(eyeGlobeGeo, nandiGiltBronzeMat);
    globe.position.z = 0.002;

    const irisRing = new THREE.Mesh(irisEngraveGeo, nandiPatinaMat);
    irisRing.position.z = 0.028;

    const pupil = new THREE.Mesh(pupilGeo, nandiPatinaMat);
    pupil.position.z = 0.030;

    const upperLid = new THREE.Mesh(upperLidGeo, nandiBrightGoldMat);
    upperLid.scale.set(1.16, 0.85, 1.0);
    upperLid.rotation.z = -0.14;
    upperLid.rotation.x = 0.24;
    upperLid.position.set(0, 0.006, 0.012);

    const lowerLid = new THREE.Mesh(lowerLidGeo, nandiGiltBronzeMat);
    lowerLid.scale.set(1.14, 0.85, 1.0);
    lowerLid.rotation.z = Math.PI + 0.02;
    lowerLid.rotation.x = -0.18;
    lowerLid.position.set(0, -0.006, 0.010);

    eyeGroup.add(socketRim, globe, irisRing, pupil, upperLid, lowerLid);
    bull.add(eyeGroup);
  }

  // -------------------------------------------------------------------------
  // 2b. Broad Sculpted Bovine Muzzle Pad, Overhanging Upper Lip, Serene Mouth Seam,
  //     Rounded Lower Chin & Carved Flared Nostril Wings (No Protruding Chin Wire!)
  // -------------------------------------------------------------------------
  const muzzleOrigin = headAxis.getPointAt(0.90);
  const muzzleFwd = headAxis.getTangentAt(0.90).normalize();
  const muzzleRight = new THREE.Vector3(0, 0, 1);
  const muzzleUp = new THREE.Vector3().crossVectors(muzzleRight, muzzleFwd).normalize();
  const muzzleBasis = new THREE.Matrix4().makeBasis(muzzleFwd, muzzleUp, muzzleRight);

  const muzzleGroup = new THREE.Group();
  muzzleGroup.name = 'NandiMuzzle';
  muzzleGroup.position.copy(muzzleOrigin);
  muzzleGroup.quaternion.setFromRotationMatrix(muzzleBasis);

  // 1) Sculpted Broad Bovine Upper Muzzle Pad (Rhinarium) + Philtrum + Upper Lip Roll
  {
    const latSteps = 28;
    const lonSteps = 32;
    const positions: number[] = [];
    const uvs: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i <= latSteps; i++) {
      const v = i / latSteps;
      const phi = v * Math.PI;
      const sinP = Math.sin(phi);
      const ny = Math.cos(phi); // +1 top .. -1 bottom

      for (let j = 0; j <= lonSteps; j++) {
        const u = j / lonSteps;
        const theta = u * Math.PI * 2;
        const nx = sinP * Math.cos(theta); // +1 front .. -1 back
        const nz = sinP * Math.sin(theta); // +1 right .. -1 left

        const frontMask = Math.max(0, nx);
        const cornerRound = 1.0 + 0.14 * Math.pow(frontMask, 2) * (1.0 - nz * nz);
        const sideFlare = Math.exp(-Math.pow((Math.abs(nz) - 0.68) / 0.24, 2)) * 0.012 * Math.max(0, nx + 0.2);

        // Central vertical philtrum dimple between nostrils down to upper lip
        const philtrum =
          -0.011 *
          Math.exp(-Math.pow(nz / 0.17, 2)) *
          Math.pow(frontMask, 1.4) *
          Math.exp(-Math.pow((ny + 0.12) / 0.52, 2));

        // Gently carved nostril depressions on upper-outer corners
        const nostrilPocket =
          -0.016 *
          Math.exp(-Math.pow((Math.abs(nz) - 0.62) / 0.18, 2)) *
          Math.exp(-Math.pow((ny - 0.24) / 0.24, 2)) *
          Math.max(0, nx + 0.1);

        // Rounded overhanging upper lip roll curving gracefully up toward outer corners
        const lipArch = Math.pow(Math.abs(nz), 1.8) * 0.014;
        const lipMargin =
          ny < -0.15
            ? Math.exp(-Math.pow((ny + 0.58) / 0.34, 2)) * (0.011 * Math.max(0, nx + 0.35))
            : 0;

        const px = 0.044 + nx * 0.080 * cornerRound + philtrum + nostrilPocket + lipMargin;
        const py = 0.014 + ny * 0.049 + lipArch * (ny < 0 ? 1.0 : 0.2) - lipMargin * 0.35;
        const pz = nz * (0.114 * cornerRound + sideFlare);

        positions.push(px, py, pz);
        uvs.push(u, v);

        const highlight =
          0.22 -
          Math.max(0, -ny) * 0.14 -
          Math.abs(philtrum) * 18.0 -
          Math.abs(nostrilPocket) * 16.0 +
          lipMargin * 14.0;
        const cav = THREE.MathUtils.clamp(0.36 - highlight * 0.5, 0.08, 0.85);
        if (cav > 0.5) {
          _cTmp.lerpColors(NANDI_GOLD_MID, NANDI_GOLD_DARK, (cav - 0.5) * 2.0);
        } else {
          _cTmp.lerpColors(NANDI_GOLD_BRIGHT, NANDI_GOLD_MID, cav * 2.0);
        }
        colors.push(_cTmp.r, _cTmp.g, _cTmp.b);
      }
    }

    const stride = lonSteps + 1;
    for (let i = 0; i < latSteps; i++) {
      for (let j = 0; j < lonSteps; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + (j + 1);
        const d = i * stride + (j + 1);
        indices.push(a, b, d, b, c, d);
      }
    }

    const padGeo = new THREE.BufferGeometry();
    padGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    padGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    padGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    padGeo.setIndex(indices);
    padGeo.computeVertexNormals();
    weldLoftSeamNormals(padGeo, latSteps, lonSteps);

    const padMesh = new THREE.Mesh(padGeo, nandiGiltBronzeMat);
    padMesh.name = 'NandiMuzzlePad';
    muzzleGroup.add(padMesh);
  }

  // 2) Sculpted Golden Lower Lip & Rounded Mandible Chin Cushion (tucked cleanly under upper lip)
  {
    const latSteps = 22;
    const lonSteps = 28;
    const positions: number[] = [];
    const uvs: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i <= latSteps; i++) {
      const v = i / latSteps;
      const phi = v * Math.PI;
      const sinP = Math.sin(phi);
      const ny = Math.cos(phi);

      for (let j = 0; j <= lonSteps; j++) {
        const u = j / lonSteps;
        const theta = u * Math.PI * 2;
        const nx = sinP * Math.cos(theta);
        const nz = sinP * Math.sin(theta);

        const frontBroad = 1.0 + 0.10 * Math.pow(Math.max(0, nx), 2) * (1.0 - nz * nz);
        const lowerLipRim =
          ny > 0.10 && nx > 0.0
            ? Math.exp(-Math.pow((ny - 0.52) / 0.34, 2)) * 0.008 * nx
            : 0;

        const px = 0.020 + nx * 0.072 * frontBroad + lowerLipRim;
        const py = -0.048 + ny * 0.029 + Math.pow(Math.abs(nz), 1.8) * 0.012;
        const pz = nz * 0.088 * frontBroad;

        positions.push(px, py, pz);
        uvs.push(u, v);

        // Darken only the tucked inner top lip recess; brighten front rounded chin
        const cav = THREE.MathUtils.clamp(
          0.32 + Math.max(0, ny - 0.55) * 0.72 - Math.max(0, nx) * (1.0 - Math.max(0, ny)) * 0.18,
          0.12,
          0.82,
        );
        if (cav > 0.5) {
          _cTmp.lerpColors(NANDI_GOLD_MID, NANDI_GOLD_DARK, (cav - 0.5) * 2.0);
        } else {
          _cTmp.lerpColors(NANDI_GOLD_BRIGHT, NANDI_GOLD_MID, cav * 2.0);
        }
        colors.push(_cTmp.r, _cTmp.g, _cTmp.b);
      }
    }

    const stride = lonSteps + 1;
    for (let i = 0; i < latSteps; i++) {
      for (let j = 0; j < lonSteps; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + (j + 1);
        const d = i * stride + (j + 1);
        indices.push(a, b, d, b, c, d);
      }
    }

    const chinGeo = new THREE.BufferGeometry();
    chinGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    chinGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    chinGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    chinGeo.setIndex(indices);
    chinGeo.computeVertexNormals();
    weldLoftSeamNormals(chinGeo, latSteps, lonSteps);

    const chinMesh = new THREE.Mesh(chinGeo, nandiGiltBronzeMat);
    chinMesh.name = 'NandiLowerLipChin';
    muzzleGroup.add(chinMesh);
  }

  // 3) Tucked Inner Mouth Shadow Seam (smoothly recessed inside the closed lip parting, NEVER protruding)
  const mouthSeamCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.044, -0.016, -0.094),
    new THREE.Vector3(0.018, -0.025, -0.076),
    new THREE.Vector3(0.068, -0.029, -0.038),
    new THREE.Vector3(0.084, -0.030, 0),
    new THREE.Vector3(0.068, -0.029, 0.038),
    new THREE.Vector3(0.018, -0.025, 0.076),
    new THREE.Vector3(-0.044, -0.016, 0.094),
  ]);
  const mouthSeamGeo = new THREE.TubeGeometry(mouthSeamCurve, 24, 0.0065, 8, false);
  applyUniformVertexColor(mouthSeamGeo, NANDI_PATINA_DARK);
  const mouthSeamMesh = new THREE.Mesh(mouthSeamGeo, nandiPatinaMat);
  mouthSeamMesh.name = 'NandiMouthSeam';
  muzzleGroup.add(mouthSeamMesh);

  // 4) Sculpted Solid Golden Nostril Alae (Flared Lobes) & Recessed Matte-Bronze Nostril Slits
  const nostrilChamberMat = new THREE.MeshStandardMaterial({
    color: 0x261508,
    roughness: 0.94,
    metalness: 0.08,
  });
  const nostrilChamberGeo = new THREE.SphereGeometry(0.017, 14, 10);
  nostrilChamberGeo.scale(1.05, 0.48, 0.34);

  const nostrilLobeGeo = new THREE.SphereGeometry(0.024, 16, 12);
  nostrilLobeGeo.scale(1.38, 0.72, 0.74);
  applyCavityGradient(nostrilLobeGeo, () => 0.24);

  for (const sz of [-1, 1]) {
    // Plump sculpted golden nostril flare lobe blending smoothly into upper muzzle pad
    const lobe = new THREE.Mesh(nostrilLobeGeo, nandiGiltBronzeMat);
    lobe.name = sz > 0 ? 'NandiNostrilWingRight' : 'NandiNostrilWingLeft';
    lobe.position.set(0.056, 0.025, sz * 0.086);
    lobe.rotation.set(sz * 0.22, sz * -0.42, -0.18);

    // Subtle upper rim roll hugging the top edge of the nostril opening
    const hoodCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.086, 0.016, sz * 0.058),
      new THREE.Vector3(0.072, 0.026, sz * 0.080),
      new THREE.Vector3(0.044, 0.020, sz * 0.094),
    ]);
    const hoodGeo = createContinuousLimbGeo(
      hoodCurve,
      (u) => THREE.MathUtils.lerp(0.008, 0.014, Math.sin(u * Math.PI)),
      16,
      10,
      true,
      true,
    );
    applyCavityGradient(hoodGeo, () => 0.20);
    const hood = new THREE.Mesh(hoodGeo, nandiGiltBronzeMat);

    // Clean recessed matte dark-bronze comma-shaped nostril opening tucked beneath the golden lobe
    const chamber = new THREE.Mesh(nostrilChamberGeo, nostrilChamberMat);
    chamber.name = sz > 0 ? 'NandiNostrilOpeningRight' : 'NandiNostrilOpeningLeft';
    chamber.position.set(0.072, 0.010, sz * 0.075);
    chamber.rotation.set(sz * 0.28, sz * -0.62, -0.24);

    muzzleGroup.add(lobe, hood, chamber);
  }

  bull.add(muzzleGroup);

  // -------------------------------------------------------------------------
  // 2c. Stout Classical Lyre-Curved Horns (Singa) with Ribbed Rings & Smooth Tapered Tips
  // -------------------------------------------------------------------------
  const hornCuffProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.132, 0.0),
    new THREE.Vector2(0.136, 0.022),
    new THREE.Vector2(0.112, 0.046),
    new THREE.Vector2(0.126, 0.072),
    new THREE.Vector2(0.104, 0.095),
    new THREE.Vector2(0.0, 0.095),
  ];
  const hornCuffGeo = new THREE.LatheGeometry(hornCuffProfile, 18);
  hornCuffGeo.computeVertexNormals();
  applyUniformVertexColor(hornCuffGeo, NANDI_GOLD_BRIGHT);

  // Smoothly tapered Singa-Khola brass finial tip (exact base match r = 0.024 -> polished rounded apex)
  const hornTipSheathProfile = [
    new THREE.Vector2(0.0, -0.016),
    new THREE.Vector2(0.024, -0.016),
    new THREE.Vector2(0.026, 0.0),
    new THREE.Vector2(0.025, 0.014),
    new THREE.Vector2(0.021, 0.036),
    new THREE.Vector2(0.015, 0.068),
    new THREE.Vector2(0.008, 0.098),
    new THREE.Vector2(0.003, 0.114),
    new THREE.Vector2(0.0, 0.122),
  ];
  const hornTipSheathGeo = new THREE.LatheGeometry(hornTipSheathProfile, 16);
  hornTipSheathGeo.computeVertexNormals();
  applyCavityGradient(hornTipSheathGeo, (i, p) =>
    THREE.MathUtils.clamp(0.28 - p.getY(i) * 1.4, 0.10, 0.55),
  );

  for (const sz of [-1, 1]) {
    // Stout crescent-lyre bull horn matching Reference 1 & 2 (reaches y ≈ 2.28 -> monument max.y ≈ 3.95m >= 3.9m!)
    const hornCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.38, 1.49, sz * 0.13),
      new THREE.Vector3(1.36, 1.67, sz * 0.34),
      new THREE.Vector3(1.41, 1.94, sz * 0.42),
      new THREE.Vector3(1.52, 2.15, sz * 0.34),
      new THREE.Vector3(1.62, 2.27, sz * 0.24),
    ]);

    const hornGeo = createContinuousLimbGeo(
      hornCurve,
      (t) => {
        const base = THREE.MathUtils.lerp(0.112, 0.024, Math.pow(t, 0.78));
        // Distinct carved annular horn growth ribs along lower-mid 65% (like Reference 1 & 2)
        const ring = t < 0.68 ? Math.sin(t * 52.0) * 0.0075 * (1 - t / 0.68) : 0;
        return base + ring;
      },
      30,
      16,
      true,
      false,
    );
    applyCavityGradient(hornGeo, (i, pos) =>
      THREE.MathUtils.clamp(0.38 - (pos.getY(i) - 1.50) * 0.34, 0.12, 0.65),
    );
    const hornMesh = new THREE.Mesh(hornGeo, nandiGiltBronzeMat);
    hornMesh.name = sz > 0 ? 'NandiHornRight' : 'NandiHornLeft';
    hornMesh.castShadow = true;
    bull.add(hornMesh);

    const cuffPt = hornCurve.getPointAt(0.05);
    const cuffTan = hornCurve.getTangentAt(0.05).normalize();
    const baseCuff = new THREE.Mesh(hornCuffGeo, nandiBrightGoldMat);
    baseCuff.position.copy(cuffPt);
    baseCuff.quaternion.setFromUnitVectors(_up, cuffTan);
    bull.add(baseCuff);

    const tipPt = hornCurve.getPointAt(1.0);
    const tipTan = hornCurve.getTangentAt(1.0).normalize();
    const hornTip = new THREE.Mesh(hornTipSheathGeo, nandiBrightGoldMat);
    hornTip.name = sz > 0 ? 'NandiHornTipRight' : 'NandiHornTipLeft';
    hornTip.position.copy(tipPt);
    hornTip.quaternion.setFromUnitVectors(_up, tipTan);
    bull.add(hornTip);
  }

  // Cupped Zebu Ears sweeping cleanly outward below the horn base (zero cuff collision)
  const earGeo = createNandiEarGeo();
  const earCuffGeo = new THREE.SphereGeometry(0.044, 10, 8);
  applyUniformVertexColor(earCuffGeo, NANDI_GOLD_MID);
  for (const sz of [-1, 1]) {
    const earAttach = sampleNandiHeadSurface(headAxis, 0.16, sz * 1.50, -0.012);
    const earRoot = new THREE.Mesh(earCuffGeo, nandiGiltBronzeMat);
    earRoot.position.copy(earAttach);
    bull.add(earRoot);

    const ear = new THREE.Mesh(earGeo, nandiGiltBronzeMat);
    ear.position.copy(earAttach);
    ear.rotation.order = 'YXZ';
    ear.rotation.set(sz * 1.66, sz * 0.30, 0.36);
    ear.castShadow = true;
    bull.add(ear);
  }

  // Grounded Kneeling Forelegs & Hindlegs (Curved joints + Connected Golden Cloven Hooves!)
  for (const sz of [-1, 1]) {
    bull.add(buildKneelingForeleg(sz, nandiGiltBronzeMat, nandiBrightGoldMat, nandiPatinaMat));
    bull.add(buildKneelingHindleg(sz, nandiGiltBronzeMat, nandiBrightGoldMat, nandiPatinaMat));
  }

  // -------------------------------------------------------------------------
  // 2d. Flowing Sculpted Tail & Solid Opaque Wavy Hair Switch (Zero Leg Collision!)
  // -------------------------------------------------------------------------
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.30, 0.54, 0.0),
    new THREE.Vector3(-1.50, 0.44, 0.18),
    new THREE.Vector3(-1.56, 0.25, 0.44),
    new THREE.Vector3(-1.46, 0.10, 0.68),
    new THREE.Vector3(-1.20, 0.075, 0.78),
    new THREE.Vector3(-0.92, 0.070, 0.79),
  ]);
  const tailGeo = createContinuousLimbGeo(
    tailCurve,
    (t) => {
      const base = THREE.MathUtils.lerp(0.056, 0.024, Math.pow(t, 0.78));
      const ridge = t > 0.08 && t < 0.88 ? Math.sin(t * 58.0) * 0.0028 : 0;
      return base + ridge;
    },
    30,
    14,
    true,
    true,
  );
  applyCavityGradient(tailGeo, (i, pos) =>
    THREE.MathUtils.clamp(0.42 - (pos.getY(i) - 0.07) * 0.5, 0.16, 0.72),
  );
  const tailMesh = new THREE.Mesh(tailGeo, nandiGiltBronzeMat);
  tailMesh.name = 'NandiTailShaft';
  tailMesh.castShadow = true;
  bull.add(tailMesh);

  const claspPt = tailCurve.getPointAt(0.86);
  const claspTan = tailCurve.getTangentAt(0.86).normalize();
  const tailClaspGeo = new THREE.TorusGeometry(0.030, 0.009, 8, 16);
  applyUniformVertexColor(tailClaspGeo, NANDI_GOLD_BRIGHT);
  const tailClasp = new THREE.Mesh(tailClaspGeo, nandiBrightGoldMat);
  tailClasp.position.copy(claspPt);
  tailClasp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), claspTan);
  bull.add(tailClasp);

  const switchPt = tailCurve.getPointAt(0.88);
  const switchTan = tailCurve.getTangentAt(0.96).normalize();
  const tailSwitch = new THREE.Mesh(createTailHairSwitchGeo(), nandiGiltBronzeMat);
  tailSwitch.name = 'NandiTailSwitch';
  tailSwitch.position.copy(switchPt);
  tailSwitch.quaternion.setFromUnitVectors(_up, switchTan);
  tailSwitch.castShadow = true;
  bull.add(tailSwitch);

  // =========================================================================
  // 3. ORNATE NEWARI METALWORK, ARCHED SADDLE, SHIVA EMBLEMS, KANTHA & GARLAND
  // =========================================================================
  bull.add(
    buildContouredSaddleCloth(
      torsoSpine,
      nandiBrocadeMat,
      nandiGiltBronzeMat,
      nandiBrightGoldMat,
      nandiPatinaMat,
    ),
  );

  // Sculpted Flush Repoussé Shoulder Floral Rosettes (matching Reference 1 & 2!)
  const shoulderCollarGeo = new THREE.CylinderGeometry(0.080, 0.092, 0.022, 20);
  shoulderCollarGeo.rotateX(Math.PI * 0.5);
  applyUniformVertexColor(shoulderCollarGeo, NANDI_GOLD_DARK);
  const shoulderRingGeo = new THREE.TorusGeometry(0.082, 0.010, 8, 22);
  applyUniformVertexColor(shoulderRingGeo, NANDI_GOLD_BRIGHT);
  const shoulderRosPetalGeo = createCarvedLotusPetalGeometry(0.030, 0.050, 0.008);
  applyUniformVertexColor(shoulderRosPetalGeo, NANDI_GOLD_BRIGHT);
  const shoulderBossGeo = new THREE.SphereGeometry(0.022, 8, 6);
  applyUniformVertexColor(shoulderBossGeo, NANDI_GOLD_BRIGHT);

  for (const sideSign of [-1, 1]) {
    const uSh = 0.77;
    const tSh = sideSign * 1.44;
    const sPt = sampleNandiTorsoSurface(torsoSpine, uSh, tSh, 0.004);
    const sU0 = sampleNandiTorsoSurface(torsoSpine, uSh - 0.015, tSh, 0.004);
    const sU1 = sampleNandiTorsoSurface(torsoSpine, uSh + 0.015, tSh, 0.004);
    const sV0 = sampleNandiTorsoSurface(torsoSpine, uSh, tSh - 0.05, 0.004);
    const sV1 = sampleNandiTorsoSurface(torsoSpine, uSh, tSh + 0.05, 0.004);
    const sOut = new THREE.Vector3().crossVectors(sV1.sub(sV0), sU1.sub(sU0)).normalize();
    if (sOut.dot(sPt.clone().sub(torsoSpine.getPointAt(uSh))) < 0) sOut.negate();

    const sGroup = new THREE.Group();
    sGroup.position.copy(sPt);
    sGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), sOut);
    sGroup.add(new THREE.Mesh(shoulderCollarGeo, nandiGiltBronzeMat));
    const sRing = new THREE.Mesh(shoulderRingGeo, nandiBrightGoldMat);
    sRing.position.z = 0.010;
    const sBoss = new THREE.Mesh(shoulderBossGeo, nandiBrightGoldMat);
    sBoss.position.z = 0.014;
    sGroup.add(sRing, sBoss);
    for (let p = 0; p < 8; p++) {
      const pv = new THREE.Group();
      pv.rotation.z = (p / 8) * Math.PI * 2;
      const pm = new THREE.Mesh(shoulderRosPetalGeo, nandiBrightGoldMat);
      pm.position.set(0, 0.026, 0.012);
      pv.add(pm);
      sGroup.add(pv);
    }
    bull.add(sGroup);
  }

  // 3b. Sacred Shirashchakra Crown Band, Beaded Medallion Diadem, Tripundra & Sindoor Tilak
  const browBandPts: THREE.Vector3[] = [];
  for (let b = -6; b <= 6; b++) {
    const f = b / 6;
    const th = f * 1.28;
    const uHead = 0.24 + (1 - Math.abs(f)) * 0.05;
    browBandPts.push(sampleNandiHeadSurface(headAxis, uHead, th, 0.008));
  }
  const browBandGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(browBandPts), 22, 0.018, 8, false);
  applyUniformVertexColor(browBandGeo, NANDI_GOLD_BRIGHT);
  bull.add(new THREE.Mesh(browBandGeo, nandiBrightGoldMat));

  const crownBeadGeo = new THREE.SphereGeometry(0.014, 7, 6);
  applyUniformVertexColor(crownBeadGeo, NANDI_GOLD_BRIGHT);
  for (let b = -5; b <= 5; b++) {
    if (b === 0) continue;
    const f = b / 6;
    const th = f * 1.28;
    const uHead = 0.24 + (1 - Math.abs(f)) * 0.05;
    const bp = sampleNandiHeadSurface(headAxis, uHead, th, 0.022);
    const bead = new THREE.Mesh(crownBeadGeo, nandiBrightGoldMat);
    bead.position.copy(bp);
    bull.add(bead);
  }

  // Ornate Beaded Forehead Diadem Medallion matching Reference 1 & 2
  const browCenterPos = sampleNandiHeadSurface(headAxis, 0.29, 0, 0.012);
  const browCenterNorm = sampleNandiHeadNormal(headAxis, 0.29, 0);
  const browBossGroup = new THREE.Group();
  browBossGroup.position.copy(browCenterPos);
  browBossGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), browCenterNorm);
  const browPlateGeo = new THREE.CylinderGeometry(0.068, 0.076, 0.020, 18);
  browPlateGeo.rotateX(Math.PI * 0.5);
  applyUniformVertexColor(browPlateGeo, NANDI_GOLD_BRIGHT);
  browBossGroup.add(new THREE.Mesh(browPlateGeo, nandiBrightGoldMat));
  const browBezelGeo = new THREE.TorusGeometry(0.068, 0.011, 8, 20);
  applyUniformVertexColor(browBezelGeo, NANDI_GOLD_BRIGHT);
  const browBezel = new THREE.Mesh(browBezelGeo, nandiBrightGoldMat);
  browBezel.position.z = 0.012;
  browBossGroup.add(browBezel);
  const browPetalGeo = createCarvedLotusPetalGeometry(0.022, 0.036, 0.008);
  applyUniformVertexColor(browPetalGeo, NANDI_GOLD_BRIGHT);
  for (let i = 0; i < 10; i++) {
    const pv = new THREE.Group();
    pv.rotation.z = (i / 10) * Math.PI * 2;
    const pm = new THREE.Mesh(browPetalGeo, nandiBrightGoldMat);
    pm.position.set(0, 0.036, 0.012);
    pv.add(pm);
    browBossGroup.add(pv);
  }
  bull.add(browBossGroup);

  // Subtle curved silver Vibhuti Tripundra bars hugging the forehead surface
  for (let b = -1; b <= 1; b++) {
    const uBar = 0.42 + b * 0.030;
    const barPts: THREE.Vector3[] = [];
    for (let s = -4; s <= 4; s++) {
      barPts.push(sampleNandiHeadSurface(headAxis, uBar, (s / 4) * 0.30, 0.007));
    }
    const barGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(barPts), 12, 0.0055, 6, false);
    bull.add(new THREE.Mesh(barGeo, mats.repousseSilverMat));
  }

  // Crimson Sindoor Third-Eye Tilak flush on forehead center
  const tilakPos = sampleNandiHeadSurface(headAxis, 0.495, 0, 0.009);
  const tilakNorm = sampleNandiHeadNormal(headAxis, 0.495, 0);
  const bindiGeo = new THREE.SphereGeometry(0.021, 10, 8);
  bindiGeo.scale(0.80, 1.32, 0.52);
  const bindi = new THREE.Mesh(bindiGeo, mats.sindoorMat);
  bindi.position.copy(tilakPos);
  bindi.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tilakNorm);
  bull.add(bindi);

  // -------------------------------------------------------------------------
  // 3c. Surface-Contoured Chest Kantha Beaded Necklace + Central Pendant (Matching Reference 1 & 2!)
  // -------------------------------------------------------------------------
  const kanthaPts: THREE.Vector3[] = [];
  for (let s = 0; s <= 18; s++) {
    const f = (s / 18) * 2 - 1; // -1..+1 around lower neck/chest
    const uN = 0.14 + Math.abs(f) * 0.24;
    const th = THREE.MathUtils.lerp(Math.PI, 0, 1 - Math.abs(f)) * (f >= 0 ? 1 : -1);
    kanthaPts.push(sampleNandiNeckSurface(neckSpine, uN, th, 0.009));
  }
  const kanthaCurve = new THREE.CatmullRomCurve3(kanthaPts);
  const kanthaCordGeo = new THREE.TubeGeometry(kanthaCurve, 34, 0.014, 8, false);
  applyUniformVertexColor(kanthaCordGeo, NANDI_GOLD_MID);
  bull.add(new THREE.Mesh(kanthaCordGeo, nandiGiltBronzeMat));

  // Large golden beads (Kantha Mala) strung along the curved necklace just like Reference 1 & 2!
  const kanthaBeadGeo = new THREE.SphereGeometry(0.024, 9, 8);
  applyUniformVertexColor(kanthaBeadGeo, NANDI_GOLD_BRIGHT);
  for (let b = 0; b <= 24; b++) {
    const u = b / 24;
    const pt = kanthaCurve.getPointAt(u);
    const bead = new THREE.Mesh(kanthaBeadGeo, nandiBrightGoldMat);
    bead.position.copy(pt);
    bull.add(bead);
  }

  // Ornate Central Chest Pendant Medallion hanging flush at bottom center of Kantha
  const chestCenter = kanthaCurve.getPointAt(0.5);
  const chestOut = new THREE.Vector3(1, -0.25, 0).normalize();
  const chestBossGroup = new THREE.Group();
  chestBossGroup.position.copy(chestCenter).addScaledVector(chestOut, 0.018);
  chestBossGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), chestOut);
  const cPlateGeo = new THREE.CylinderGeometry(0.078, 0.088, 0.022, 18);
  cPlateGeo.rotateX(Math.PI * 0.5);
  applyUniformVertexColor(cPlateGeo, NANDI_GOLD_BRIGHT);
  chestBossGroup.add(new THREE.Mesh(cPlateGeo, nandiBrightGoldMat));
  const cPetalGeo = createCarvedLotusPetalGeometry(0.026, 0.042, 0.008);
  applyUniformVertexColor(cPetalGeo, NANDI_GOLD_BRIGHT);
  for (let i = 0; i < 8; i++) {
    const pv = new THREE.Group();
    pv.rotation.z = (i / 8) * Math.PI * 2;
    const pMesh = new THREE.Mesh(cPetalGeo, nandiBrightGoldMat);
    pMesh.position.set(0, 0.050, 0.012);
    pv.add(pMesh);
    chestBossGroup.add(pv);
  }
  bull.add(chestBossGroup);

  // -------------------------------------------------------------------------
  // 3d. Snug Closed Upper-Neck Ghanta-Mala Collar + 9 Sculpted Hanging Bronze Bells
  // -------------------------------------------------------------------------
  // Start at top nape (theta=0) -> sweep down right side -> front throat (theta=PI) -> up left side
  const bellCollarPts: THREE.Vector3[] = [];
  for (let s = 0; s < 24; s++) {
    const th = (s / 24) * Math.PI * 2;
    const uN = 0.64 - (1 - Math.cos(th)) * 0.04;
    bellCollarPts.push(sampleNandiNeckSurface(neckSpine, uN, th, 0.008));
  }
  const bellChainCurve = new THREE.CatmullRomCurve3(bellCollarPts, true);
  const bellChainGeo = new THREE.TubeGeometry(bellChainCurve, 44, 0.015, 8, true);
  applyUniformVertexColor(bellChainGeo, NANDI_GOLD_BRIGHT);
  bull.add(new THREE.Mesh(bellChainGeo, nandiBrightGoldMat));

  const neckBellGeo = createMiniatureNeckBellGeo();
  const bellRingGeo = new THREE.TorusGeometry(0.012, 0.0045, 6, 12);
  applyUniformVertexColor(bellRingGeo, NANDI_GOLD_BRIGHT);
  const bellClapperGeo = new THREE.SphereGeometry(0.012, 8, 6);
  applyUniformVertexColor(bellClapperGeo, NANDI_PATINA_DARK);

  const bellCount = 9;
  for (let bIdx = 0; bIdx < bellCount; bIdx++) {
    // Distribute bells cleanly along right side -> front throat -> left side (u = 0.22..0.78)
    const u = THREE.MathUtils.lerp(0.22, 0.78, bIdx / (bellCount - 1));
    const pt = bellChainCurve.getPointAt(u);
    const bellGroup = new THREE.Group();
    bellGroup.name = `NandiNeckBell_${bIdx}`;
    bellGroup.position.set(pt.x + 0.014, pt.y - 0.006, pt.z + Math.sign(pt.z) * 0.006);

    const ring = new THREE.Mesh(bellRingGeo, nandiBrightGoldMat);
    const bell = new THREE.Mesh(neckBellGeo, nandiBrightGoldMat);
    bell.position.y = -0.008;
    bell.castShadow = true;
    const clapper = new THREE.Mesh(bellClapperGeo, nandiPatinaMat);
    clapper.position.y = -0.086;

    bellGroup.add(ring, bell, clapper);
    bull.add(bellGroup);
  }

  // -------------------------------------------------------------------------
  // 3e. Lush Detailed Multi-Petal Marigold & Carved Bel-Leaf Garland (Zero Bell Collision!)
  // -------------------------------------------------------------------------
  const garlandCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0.72, 1.09, 0),
      new THREE.Vector3(0.86, 0.88, -0.39),
      new THREE.Vector3(1.04, 0.58, -0.38),
      new THREE.Vector3(1.18, 0.35, -0.19),
      new THREE.Vector3(1.26, 0.25, 0),
      new THREE.Vector3(1.18, 0.35, 0.19),
      new THREE.Vector3(1.04, 0.58, 0.38),
      new THREE.Vector3(0.86, 0.88, 0.39),
    ],
    true,
  );

  const garlandCordGeo = new THREE.TubeGeometry(garlandCurve, 48, 0.010, 7, true);
  bull.add(new THREE.Mesh(garlandCordGeo, mats.crimsonTrimMat));

  const goldMarigoldGeo = createDetailedMarigoldBlossomGeo(0.052, 'gold');
  const saffronMarigoldGeo = createDetailedMarigoldBlossomGeo(0.048, 'saffron');
  const calyxCupGeo = new THREE.CylinderGeometry(0.020, 0.008, 0.016, 6);
  const belLeafGeo = createSculptedBelLeafGeo();

  const garlandFlowerCount = 46;
  for (let f = 0; f < garlandFlowerCount; f++) {
    const u = f / garlandFlowerCount;
    const pt = garlandCurve.getPointAt(u);
    const tan = garlandCurve.getTangentAt(u).normalize();
    const outDir = new THREE.Vector3(pt.x - 0.88, pt.y - 0.62, pt.z).normalize();
    const flowerGroup = new THREE.Group();
    flowerGroup.name = `NandiGarlandBlossom_${f}`;
    const jitter = ((f * 37) % 7 - 3) * 0.0015;
    flowerGroup.position.set(pt.x + jitter, pt.y, pt.z);
    flowerGroup.quaternion.setFromUnitVectors(_up, outDir.clone().lerp(tan, 0.22).normalize());
    flowerGroup.rotateY(f * 0.9);
    flowerGroup.scale.setScalar(f % 3 === 0 ? 1.10 : 0.96);

    const calyx = new THREE.Mesh(calyxCupGeo, nandiCalyxMat);
    calyx.position.y = -0.006;
    const blossom = new THREE.Mesh(
      f % 2 === 0 ? saffronMarigoldGeo : goldMarigoldGeo,
      nandiMarigoldMat,
    );
    blossom.castShadow = true;
    flowerGroup.add(calyx, blossom);
    bull.add(flowerGroup);

    if (f % 3 === 0) {
      const leaf = new THREE.Mesh(belLeafGeo, mats.belLeafMat);
      leaf.position.set(pt.x, pt.y - 0.006, pt.z);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = Math.atan2(pt.x - 0.85, pt.z);
      leaf.rotation.x = 0.78;
      leaf.rotation.z = (f % 6 === 0 ? 1 : -1) * 0.42;
      bull.add(leaf);
    }
  }

  nandiGroup.add(bull);

  // =========================================================================
  // 4. SACRED RITUAL OFFERINGS ON FRONT EASTERN STONE PLINTH (Seated cleanly on s3Deck!)
  // =========================================================================
  // Sculpted Turned Brass Panas / Sukunda Oil Lamp with Realistic Volumetric Ghee Fire Rig
  const diyoProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.068, 0.014),
    new THREE.Vector2(0.032, 0.026),
    new THREE.Vector2(0.028, 0.044),
    new THREE.Vector2(0.092, 0.064),
    new THREE.Vector2(0.118, 0.088),
    new THREE.Vector2(0.104, 0.090),
    new THREE.Vector2(0.080, 0.072),
    new THREE.Vector2(0.0, 0.070),
  ];
  const diyoBaseGeo = new THREE.LatheGeometry(diyoProfile, 22);
  applyCavityGradient(diyoBaseGeo, (i, p) =>
    THREE.MathUtils.clamp(0.32 - p.getY(i) * 1.4, 0.14, 0.55),
  );
  const diyoBowl = new THREE.Mesh(diyoBaseGeo, nandiBrightGoldMat);
  diyoBowl.name = 'NandiDiyoBowl';
  diyoBowl.position.set(1.99, 1.50, 0);
  diyoBowl.castShadow = true;

  const diyoFireRig = createRealisticDiyoFireRig({
    flameRadius: 0.026,
    flameHeight: 0.118,
    includeGheeBowlRadius: 0.092,
    includeWick: true,
    haloScale: 1.0,
    wickLeanZ: 0.05,
  });
  diyoFireRig.name = 'NandiDiyoFireRig';
  diyoFireRig.position.set(1.99, 1.579, 0);
  nandiGroup.add(diyoBowl, diyoFireRig);

  // Sacred Mangala Kalash Urn with Bel-Leaf & Marigold Topper
  const kalashProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.075, 0.0),
    new THREE.Vector2(0.098, 0.07),
    new THREE.Vector2(0.092, 0.13),
    new THREE.Vector2(0.042, 0.17),
    new THREE.Vector2(0.062, 0.21),
    new THREE.Vector2(0.0, 0.21),
  ];
  const kalashGeo = new THREE.LatheGeometry(kalashProfile, 20);
  applyUniformVertexColor(kalashGeo, NANDI_GOLD_BRIGHT);
  const kalash = new THREE.Mesh(kalashGeo, nandiBrightGoldMat);
  kalash.name = 'NandiKalash';
  kalash.position.set(1.97, 1.50, -0.60);
  kalash.castShadow = true;
  nandiGroup.add(kalash);

  const kalashFlower = new THREE.Mesh(saffronMarigoldGeo, nandiMarigoldMat);
  kalashFlower.position.set(1.97, 1.708, -0.60);
  kalashFlower.scale.setScalar(1.05);
  nandiGroup.add(kalashFlower);
  for (let kl = 0; kl < 4; kl++) {
    const klLeaf = new THREE.Mesh(belLeafGeo, mats.belLeafMat);
    klLeaf.position.set(1.97, 1.698, -0.60);
    klLeaf.rotation.order = 'YXZ';
    klLeaf.rotation.y = (kl / 4) * Math.PI * 2;
    klLeaf.rotation.x = 1.05;
    nandiGroup.add(klLeaf);
  }

  // Ornate Brass Puja Thali (Offering Plate) holding Lush Layered Marigolds & Bel Leaves
  const thaliProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.180, 0.017),
    new THREE.Vector2(0.195, 0.031),
    new THREE.Vector2(0.177, 0.033),
    new THREE.Vector2(0.145, 0.014),
    new THREE.Vector2(0.0, 0.012),
  ];
  const thaliGeo = new THREE.LatheGeometry(thaliProfile, 24);
  applyUniformVertexColor(thaliGeo, NANDI_GOLD_BRIGHT);
  const pujaThali = new THREE.Mesh(thaliGeo, nandiBrightGoldMat);
  pujaThali.name = 'NandiPujaThali';
  pujaThali.position.set(1.97, 1.50, 0.62);
  pujaThali.castShadow = true;
  nandiGroup.add(pujaThali);

  const offerOffsets: Array<[number, number, number, boolean]> = [
    [0.0, 0.0, 1.10, true],
    [0.072, 0.036, 0.92, false],
    [-0.064, 0.054, 0.88, false],
    [0.054, -0.064, 0.92, true],
    [-0.064, -0.054, 0.86, false],
  ];
  for (const [ox, oz, sc, isSaffron] of offerOffsets) {
    const fl = new THREE.Mesh(
      isSaffron ? saffronMarigoldGeo : goldMarigoldGeo,
      nandiMarigoldMat,
    );
    fl.position.set(1.97 + ox, 1.518, 0.62 + oz);
    fl.scale.setScalar(sc);
    nandiGroup.add(fl);
  }
  for (let tl = 0; tl < 4; tl++) {
    const ta = (tl / 4) * Math.PI * 2 + 0.4;
    const tLeaf = new THREE.Mesh(belLeafGeo, mats.belLeafMat);
    tLeaf.position.set(1.97 + Math.cos(ta) * 0.055, 1.516, 0.62 + Math.sin(ta) * 0.055);
    tLeaf.rotation.order = 'YXZ';
    tLeaf.rotation.y = ta;
    tLeaf.rotation.x = 1.45;
    nandiGroup.add(tLeaf);
  }

  return nandiGroup;
  } finally {
    [
      NANDI_GOLD_DARK,
      NANDI_GOLD_MID,
      NANDI_GOLD_BRIGHT,
      NANDI_PATINA_DARK,
      NANDI_PATINA_MID,
      NANDI_PATINA_CREST,
    ] = prevPalette;
  }
}
