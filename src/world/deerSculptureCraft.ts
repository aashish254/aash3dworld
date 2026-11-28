import * as THREE from 'three';
import {
  createCarvedLotusPetalGeometry,
  createTaperedLimbGeometry,
} from './mayaDeviSculptureGeo';

const _cTmp = new THREE.Color();
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();

const DEER_GOLD_DARK = new THREE.Color(0x4a2e07);
const DEER_GOLD_MID = new THREE.Color(0xc89024);
const DEER_GOLD_BRIGHT = new THREE.Color(0xf8ce5c);

const DEER_PATINA_DARK = new THREE.Color(0x1f1408);
const DEER_PATINA_MID = new THREE.Color(0x4b3116);
const DEER_PATINA_CREST = new THREE.Color(0x7e5727);

function hash2(x: number, y: number, seed = 31): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * Generates seamless procedural normal & roughness DataTextures simulating
 * chased Tibetan/Nepali repousse gilt-bronze micro-grain (safe in Node tests & WebGL).
 */
function createDeerCastBronzeTextures(size = 128): {
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
} {
  const normData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const ny = (y / size) * Math.PI * 2;
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * Math.PI * 2;
      const hammer =
        Math.sin(nx * 3.0 + Math.cos(ny * 4.0) * 0.4) * 0.32 +
        Math.cos(ny * 3.0 - Math.sin(nx * 4.0) * 0.4) * 0.32 +
        Math.sin(nx * 8.0 + ny * 2.0) * 0.16;
      const grain = (hash2(x, y, 47) - 0.5) * 0.18;
      const h = hammer * 0.45 + grain;
      heights[y * size + x] = h;

      const rVal = Math.round(THREE.MathUtils.clamp(208 + hammer * 22 + grain * 36, 158, 248));
      const idx = (y * size + x) * 4;
      roughData[idx] = rVal;
      roughData[idx + 1] = rVal;
      roughData[idx + 2] = rVal;
      roughData[idx + 3] = 255;
    }
  }

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dx = (heights[y * size + xp] - heights[y * size + xm]) * 0.92;
      const dy = (heights[yp * size + x] - heights[ym * size + x]) * 0.92;
      const invLen = 1.0 / Math.hypot(dx, dy, 1.0);
      const idx = (y * size + x) * 4;
      normData[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      normData[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      normData[idx + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
      normData[idx + 3] = 255;
    }
  }

  const normalMap = new THREE.DataTexture(normData, size, size, THREE.RGBAFormat);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(3, 3);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 3);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.needsUpdate = true;

  return { normalMap, roughnessMap };
}

function applyUniformColor(geo: THREE.BufferGeometry, color: THREE.Color): THREE.BufferGeometry {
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
  darkC = DEER_GOLD_DARK,
  midC = DEER_GOLD_MID,
  brightC = DEER_GOLD_BRIGHT,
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

/**
 * Twist-free stabilized anatomical loft along a sagittal (XY) CatmullRomCurve3.
 * theta = 0 is ALWAYS dorsal (+Y / nape), theta = PI/2 is right (+Z), theta = PI is ventral (-Y / throat).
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

      const cav = THREE.MathUtils.clamp(sec.cavity ?? 0.35, 0, 1);
      if (cav > 0.5) {
        _cTmp.lerpColors(DEER_GOLD_MID, DEER_GOLD_DARK, (cav - 0.5) * 2.0);
      } else {
        _cTmp.lerpColors(DEER_GOLD_BRIGHT, DEER_GOLD_MID, cav * 2.0);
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
  colors.push(DEER_GOLD_DARK.r, DEER_GOLD_DARK.g, DEER_GOLD_DARK.b);

  const endCenterIdx = positions.length / 3;
  const pN = pts[uSteps];
  const sN = sampleSection(1, 0);
  const tN = curve.getTangentAt(1).normalize();
  const dN = _vA.crossVectors(rightRef, tN).normalize();
  _vC.copy(pN).addScaledVector(dN, sN.dorsalShift ?? 0);
  positions.push(_vC.x, _vC.y, _vC.z);
  uvs.push(0.5, 1);
  colors.push(DEER_GOLD_MID.r, DEER_GOLD_MID.g, DEER_GOLD_MID.b);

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
  return geo;
}

/**
 * Sculpted anatomical deer torso (rump -> loin tuck -> deep ribcage -> muscular shoulders -> brisket)
 * with chased repousse fur striations, subtle sacred Chital dappled spot relief, and spinal furrow.
 */
function createDeerTorsoGeo(): THREE.BufferGeometry {
  const spine = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.222, 0.244, 0),
    new THREE.Vector3(-0.148, 0.276, 0),
    new THREE.Vector3(-0.040, 0.282, 0),
    new THREE.Vector3(0.082, 0.288, 0),
    new THREE.Vector3(0.172, 0.304, 0),
    new THREE.Vector3(0.225, 0.280, 0),
  ]);

  return createAnatomicalLoftGeo(spine, 44, 36, (u, theta) => {
    const absSin = Math.abs(Math.sin(theta));
    const cosT = Math.cos(theta);
    const endCap = Math.max(0.10, Math.pow(Math.sin(u * Math.PI), 0.38));

    const haunch = Math.exp(-Math.pow((u - 0.20) / 0.14, 2)) * 0.023;
    const loinTuck = -Math.exp(-Math.pow((u - 0.40) / 0.12, 2)) * 0.013;
    const ribBarrel = Math.exp(-Math.pow((u - 0.64) / 0.22, 2)) * 0.028;
    const shoulderBlade =
      Math.exp(-Math.pow((u - 0.80) / 0.11, 2)) *
      0.020 *
      Math.exp(-Math.pow((absSin - 0.84) / 0.35, 2));

    const spineGroove =
      -Math.exp(-Math.pow((1 - cosT) / 0.08, 2)) * 0.008 * Math.sin(u * Math.PI);
    const backMuscles =
      Math.exp(-Math.pow((absSin - 0.38) / 0.24, 2)) *
      Math.max(0, cosT) *
      0.009 *
      Math.sin(u * Math.PI);

    const withersLift =
      Math.exp(-Math.pow((u - 0.82) / 0.12, 2)) * Math.max(0, cosT) * 0.021;
    const brisketDrop =
      Math.exp(-Math.pow((u - 0.85) / 0.15, 2)) * Math.max(0, -cosT) * 0.027;

    // Fine chased fur waves + raised Chital dappled spots along upper flanks
    const repousseFur = Math.sin(u * 42.0 + absSin * 12.0) * 0.0012 * Math.sin(u * Math.PI);
    const flankMask =
      Math.exp(-Math.pow((u - 0.50) / 0.30, 2)) *
      Math.exp(-Math.pow((cosT - 0.18) / 0.45, 2));
    const spotWave =
      Math.pow(Math.max(0, Math.sin(u * 26.0) * Math.cos(absSin * 14.0)), 4) *
      0.0022 *
      flankMask;

    const baseV = (0.068 + haunch + loinTuck + ribBarrel) * endCap;
    const baseH = (0.064 + haunch * 0.92 + loinTuck * 1.1 + ribBarrel * 0.65) * endCap;

    const dorsalR = baseV + spineGroove + backMuscles + withersLift + brisketDrop + repousseFur;
    const lateralR = baseH + shoulderBlade + repousseFur + spotWave;

    let cavity = 0.30;
    if (cosT < -0.35) cavity += 0.38 * (-cosT - 0.35);
    if (cosT > 0.85) cavity += 0.32 * Math.exp(-Math.pow((1 - cosT) / 0.06, 2));
    if (u < 0.12 || u > 0.93) cavity += 0.22;
    cavity -= shoulderBlade * 6.5 + spotWave * 45.0;

    return { dorsalR, lateralR, dorsalShift: withersLift * 0.25 - brisketDrop * 0.2, cavity };
  });
}

/**
 * Graceful arched S-curved deer neck extending seamlessly from brisket/withers
 * deep into the occiput & throat-latch of the skull (zero exposed cutoff seam!).
 */
function createDeerNeckGeo(): THREE.BufferGeometry {
  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.168, 0.280, 0),
    new THREE.Vector3(0.222, 0.362, 0),
    new THREE.Vector3(0.248, 0.460, 0),
    new THREE.Vector3(0.252, 0.558, 0),
  ]);

  return createAnatomicalLoftGeo(neckCurve, 30, 28, (u, theta) => {
    const cosT = Math.cos(theta);
    const absSin = Math.abs(Math.sin(theta));
    // Smooth tuck at top (u -> 1) so top ring nestles inside skull occiput
    const topTuck = u > 0.88 ? 1.0 - ((u - 0.88) / 0.12) * 0.28 : 1.0;
    const taper = (1.0 - u * 0.44) * topTuck;
    const baseR = 0.068 * taper;

    const throatKeel = Math.max(0, -cosT) * 0.011 * (1 - u * 0.55);
    const napeCrest = Math.exp(-Math.pow((1 - cosT) / 0.14, 2)) * 0.0085 * (1 - u * 0.35);
    const muscleRidge =
      Math.exp(-Math.pow((absSin - 0.72) / 0.28, 2)) * 0.0055 * (1 - u * 0.45);
    const throatHollow =
      -Math.exp(-Math.pow((absSin - 0.42) / 0.22, 2)) * Math.max(0, -cosT) * 0.004;

    const dorsalR = baseR * 1.18 + throatKeel + napeCrest;
    const lateralR = baseR * 0.80 + muscleRidge + throatHollow;

    let cavity = 0.26 + u * 0.08;
    if (throatHollow < -0.001) cavity += 0.26;
    if (cosT < -0.5) cavity += 0.16;
    return { dorsalR, lateralR, cavity };
  });
}

/**
 * Anatomically sculpted cervid skull, brow ridges, deep orbital eye sockets,
 * prominent cheekbones, broader natural deer muzzle with sculpted lower mandible,
 * flared nostril wings, and philtrum cleft. Faces +X.
 */
function createDeerHeadGeo(): THREE.BufferGeometry {
  const headAxis = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.212, 0.562, 0), // Occiput / back of cranium
    new THREE.Vector3(0.252, 0.566, 0), // Mid cranium / pedicle base
    new THREE.Vector3(0.292, 0.556, 0), // Orbital / forehead stop
    new THREE.Vector3(0.338, 0.542, 0), // Nasal bridge
    new THREE.Vector3(0.376, 0.531, 0), // Broadened muzzle & nostrils
    new THREE.Vector3(0.394, 0.526, 0), // Blunt velvety nose tip
  ]);

  return createAnatomicalLoftGeo(headAxis, 40, 40, (u, theta) => {
    const cosT = Math.cos(theta);
    const absTheta = Math.abs(((theta + Math.PI) % (Math.PI * 2)) - Math.PI);

    const capEnvelope = Math.max(0, Math.sin(Math.pow(u, 0.62) * Math.PI));
    const baseCap = Math.max(0.18, Math.pow(capEnvelope, 0.36));

    // Fuller cranium & wider natural deer muzzle (not a narrow bird beak!)
    const craniumW = 0.044 * Math.exp(-Math.pow((u - 0.26) / 0.28, 2));
    const muzzleW = 0.0225 * (1.0 - Math.max(0, u - 0.60) * 0.38);
    const baseLat = (craniumW + muzzleW) * baseCap;
    const baseDor = (craniumW * 1.05 + muzzleW * 0.98) * baseCap;

    // Deep concave orbital eye sockets around u = 0.44, theta ~ ±1.02 rad
    const eyeSocket =
      -0.010 *
      Math.exp(-Math.pow((u - 0.44) / 0.095, 2)) *
      Math.exp(-Math.pow((absTheta - 1.02) / 0.34, 2));

    // Prominent supraorbital brow ridge arching above eye socket
    const browRidge =
      0.0082 *
      Math.exp(-Math.pow((u - 0.44) / 0.11, 2)) *
      Math.exp(-Math.pow((absTheta - 0.56) / 0.22, 2));

    // Zygomatic cheekbone ridge below eye socket
    const cheekRidge =
      0.0068 *
      Math.exp(-Math.pow((u - 0.42) / 0.14, 2)) *
      Math.exp(-Math.pow((absTheta - 1.56) / 0.26, 2));

    // Masseter jaw bulge & defined lower mandible chin
    const jawBulge =
      0.010 *
      Math.exp(-Math.pow((u - 0.24) / 0.13, 2)) *
      Math.exp(-Math.pow((absTheta - 2.25) / 0.45, 2));
    const chinFullness =
      0.0042 *
      Math.exp(-Math.pow((u - 0.86) / 0.12, 2)) *
      Math.max(0, -cosT);

    // Sculpted nasal bridge crest along top of snout
    const nasalCrest =
      0.0042 *
      Math.exp(-Math.pow((u - 0.72) / 0.20, 2)) *
      Math.exp(-Math.pow(absTheta / 0.38, 2));

    // Flared nostril wings (alae) + recessed nostril openings near u = 0.86
    const nostrilWing =
      0.0052 *
      Math.exp(-Math.pow((u - 0.85) / 0.075, 2)) *
      Math.exp(-Math.pow((absTheta - 0.68) / 0.28, 2));
    const nostrilPit =
      -0.0058 *
      Math.exp(-Math.pow((u - 0.90) / 0.044, 2)) *
      Math.exp(-Math.pow((absTheta - 0.54) / 0.19, 2));

    // Mouth cleft line & serene smile crease
    const mouthCleft =
      -0.0034 *
      Math.exp(-Math.pow((u - 0.84) / 0.14, 2)) *
      Math.exp(-Math.pow((absTheta - 2.28) / 0.16, 2));

    const dorsalR = Math.max(
      0.004,
      baseDor + browRidge + nasalCrest + jawBulge * 0.4 + chinFullness + mouthCleft + nostrilPit * 0.45,
    );
    const lateralR = Math.max(
      0.004,
      baseLat + eyeSocket + cheekRidge + jawBulge + nostrilWing + nostrilPit,
    );

    const stopShift =
      -0.0045 * Math.exp(-Math.pow((u - 0.54) / 0.12, 2)) +
      0.004 * Math.exp(-Math.pow((u - 0.26) / 0.15, 2));

    let cavity = 0.24;
    if (eyeSocket < -0.002) cavity += (-eyeSocket / 0.010) * 0.56;
    if (nostrilPit < -0.001) cavity += (-nostrilPit / 0.0058) * 0.65;
    if (mouthCleft < -0.0008) cavity += 0.46;
    if (cosT < -0.45) cavity += 0.18;
    cavity -= browRidge * 28.0 + cheekRidge * 22.0;

    return { dorsalR, lateralR, dorsalShift: stopShift, cavity };
  });
}

/**
 * Hollow leaf-shaped curved deer ear (pinna) with rolled rim & inner auricle concavity.
 */
function createDeerEarGeo(): THREE.BufferGeometry {
  const uSegs = 16;
  const vSegs = 14;
  const len = 0.096;

  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= uSegs; i++) {
    const u = i / uSegs;
    const profileW = Math.sin(Math.pow(u, 0.72) * Math.PI) * 0.023 + (1 - u) * 0.004;
    const thick = THREE.MathUtils.lerp(0.0048, 0.0012, u);
    const y = u * len;
    const cupSweep = Math.sin(u * Math.PI) * 0.009;

    for (let j = 0; j <= vSegs; j++) {
      const v = j / vSegs;
      const phi = v * Math.PI * 2;
      const sinP = Math.sin(phi);
      const cosP = Math.cos(phi);

      const w = sinP * profileW;
      const cup = Math.pow(Math.abs(sinP), 1.4) * 0.0085 * Math.sin(u * Math.PI);
      const innerHollow = cosP < 0 ? Math.abs(cosP) * 0.0048 * Math.sin(u * Math.PI) : 0;
      const centralHairRidge =
        cosP < 0 ? Math.exp(-Math.pow(sinP / 0.22, 2)) * 0.0024 * Math.sin(u * Math.PI) : 0;
      const x = -cupSweep + cosP * thick + cup + innerHollow + centralHairRidge;

      positions.push(x, y, w);
      uvs.push(v, u);

      const cav = cosP < 0 ? 0.66 - Math.abs(sinP) * 0.36 : 0.22 + u * 0.1;
      if (cav > 0.5) {
        _cTmp.lerpColors(DEER_GOLD_MID, DEER_GOLD_DARK, (cav - 0.5) * 2.0);
      } else {
        _cTmp.lerpColors(DEER_GOLD_BRIGHT, DEER_GOLD_MID, cav * 2.0);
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
  return geo;
}

/**
 * Articulated folded hind leg (gluteal thigh tucked seamlessly inside torso -> stifle ->
 * gaskin & Achilles tendon -> calcaneus hock -> cannon bone -> pastern -> cloven hoof).
 */
function buildArticulatedHindLeg(
  sideZ: number,
  giltMat: THREE.Material,
  patinaMat: THREE.Material,
): THREE.Group {
  const leg = new THREE.Group();
  const zSocket = sideZ * 0.036; // Embedded cleanly inside pelvic torso so zero cap seam shows!
  const zThigh = sideZ * 0.072;
  const zStifle = sideZ * 0.094;
  const zHock = sideZ * 0.088;
  const zHoof = sideZ * 0.070;

  // 1. Muscular thigh -> stifle -> gaskin -> hock
  const upperCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.165, 0.270, zSocket),
    new THREE.Vector3(-0.145, 0.258, zThigh),
    new THREE.Vector3(-0.072, 0.214, sideZ * 0.090),
    new THREE.Vector3(-0.025, 0.178, zStifle),
    new THREE.Vector3(-0.100, 0.167, sideZ * 0.092),
    new THREE.Vector3(-0.188, 0.156, zHock),
  ]);
  const upperGeo = createTaperedLimbGeometry(
    upperCurve,
    (t) => {
      if (t < 0.15) return THREE.MathUtils.lerp(0.038, 0.056, t / 0.15);
      if (t < 0.50) return THREE.MathUtils.lerp(0.056, 0.034, (t - 0.15) / 0.35);
      if (t < 0.68) return 0.033 + Math.sin(((t - 0.50) / 0.18) * Math.PI) * 0.005;
      return THREE.MathUtils.lerp(0.032, 0.020, (t - 0.68) / 0.32);
    },
    26,
    14,
  );
  applyCavityGradient(upperGeo, (i, pos) => {
    const y = pos.getY(i);
    const z = Math.abs(pos.getZ(i));
    return THREE.MathUtils.clamp(0.44 - (y - 0.16) * 2.2 - (z - 0.075) * 3.0, 0.12, 0.80);
  });
  const upperMesh = new THREE.Mesh(upperGeo, giltMat);
  upperMesh.castShadow = true;

  // 2. Folded cannon bone (metatarsus) & fetlock sweeping forward along lotus throne
  const cannonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.186, 0.156, zHock),
    new THREE.Vector3(-0.105, 0.150, sideZ * 0.082),
    new THREE.Vector3(-0.025, 0.152, sideZ * 0.074),
    new THREE.Vector3(0.015, 0.154, zHoof),
  ]);
  const cannonGeo = createTaperedLimbGeometry(
    cannonCurve,
    (t) => {
      const fetlockBump = Math.exp(-Math.pow((t - 0.88) / 0.12, 2)) * 0.004;
      return THREE.MathUtils.lerp(0.020, 0.0145, t) + fetlockBump;
    },
    16,
    12,
  );
  applyCavityGradient(cannonGeo, (i, pos) => 0.32 + (0.165 - pos.getY(i)) * 4.5);
  const cannonMesh = new THREE.Mesh(cannonGeo, giltMat);
  cannonMesh.castShadow = true;

  // 3. Sculpted Cloven Hoof
  const hoofGroup = buildClovenHoof(patinaMat);
  hoofGroup.position.set(0.026, 0.148, zHoof);
  hoofGroup.rotation.y = sideZ * -0.14;
  hoofGroup.rotation.z = 0.08;

  leg.add(upperMesh, cannonMesh, hoofGroup);
  return leg;
}

/**
 * Articulated kneeling foreleg (shoulder tucked seamlessly into torso -> humerus ->
 * elbow -> forearm -> kneeling carpus -> tucked-back cannon bone -> cloven hoof).
 */
function buildArticulatedForeLeg(
  sideZ: number,
  giltMat: THREE.Material,
  patinaMat: THREE.Material,
): THREE.Group {
  const leg = new THREE.Group();
  const zSocket = sideZ * 0.032; // Embedded inside shoulder wall so zero flat cap seam shows!
  const zShoulder = sideZ * 0.062;
  const zElbow = sideZ * 0.076;
  const zKnee = sideZ * 0.072;
  const zHoof = sideZ * 0.056;

  // 1. Shoulder -> upper arm -> elbow -> forearm -> kneeling carpal knee
  const foreCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.168, 0.288, zSocket),
    new THREE.Vector3(0.158, 0.276, zShoulder),
    new THREE.Vector3(0.118, 0.228, sideZ * 0.074),
    new THREE.Vector3(0.088, 0.184, zElbow),
    new THREE.Vector3(0.162, 0.172, sideZ * 0.075),
    new THREE.Vector3(0.236, 0.160, zKnee),
  ]);
  const foreGeo = createTaperedLimbGeometry(
    foreCurve,
    (t) => {
      const shoulderFlare = t < 0.15 ? THREE.MathUtils.lerp(0.028, 0.042, t / 0.15) : THREE.MathUtils.lerp(0.042, 0.019, (t - 0.15) / 0.85);
      const elbowBump = Math.exp(-Math.pow((t - 0.54) / 0.10, 2)) * 0.0055;
      const kneeBump = Math.exp(-Math.pow((t - 0.96) / 0.08, 2)) * 0.0045;
      return shoulderFlare + elbowBump + kneeBump;
    },
    26,
    14,
  );
  applyCavityGradient(foreGeo, (i, pos) => {
    const y = pos.getY(i);
    return THREE.MathUtils.clamp(0.40 - (y - 0.165) * 2.1, 0.12, 0.78);
  });
  const foreMesh = new THREE.Mesh(foreGeo, giltMat);
  foreMesh.castShadow = true;

  // 2. Tucked-back metacarpal cannon bone & pastern resting under chest
  const lowerCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.236, 0.160, zKnee),
    new THREE.Vector3(0.175, 0.150, sideZ * 0.066),
    new THREE.Vector3(0.115, 0.148, sideZ * 0.060),
    new THREE.Vector3(0.082, 0.149, zHoof),
  ]);
  const lowerGeo = createTaperedLimbGeometry(
    lowerCurve,
    (t) => THREE.MathUtils.lerp(0.0185, 0.0135, t),
    14,
    12,
  );
  applyCavityGradient(lowerGeo, (i, pos) => 0.42 + (0.165 - pos.getY(i)) * 4.5);
  const lowerMesh = new THREE.Mesh(lowerGeo, giltMat);
  lowerMesh.castShadow = true;

  // 3. Cloven Hoof tucked neatly backward under brisket
  const hoofGroup = buildClovenHoof(patinaMat);
  hoofGroup.position.set(0.072, 0.146, zHoof);
  hoofGroup.rotation.y = Math.PI + sideZ * 0.12;
  hoofGroup.rotation.z = -0.05;

  leg.add(foreMesh, lowerMesh, hoofGroup);
  return leg;
}

/**
 * Twin-clawed cloven hoof + dewclaws in dark patinated bronze.
 */
function buildClovenHoof(patinaMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  for (const cz of [-0.0062, 0.0062]) {
    const clawGeo = new THREE.CylinderGeometry(0.0055, 0.0085, 0.028, 8);
    clawGeo.rotateZ(-Math.PI * 0.42);
    clawGeo.scale(1.25, 0.85, 0.72);
    applyCavityGradient(
      clawGeo,
      (i, pos) => 0.45 - pos.getY(i) * 18.0,
      DEER_PATINA_DARK,
      DEER_PATINA_MID,
      DEER_PATINA_CREST,
    );
    const claw = new THREE.Mesh(clawGeo, patinaMat);
    claw.position.set(0.010, 0.0, cz);
    g.add(claw);
  }
  const dewGeo = new THREE.SphereGeometry(0.0052, 6, 6);
  applyUniformColor(dewGeo, DEER_PATINA_MID);
  const dew = new THREE.Mesh(dewGeo, patinaMat);
  dew.position.set(-0.008, 0.006, 0);
  g.add(dew);
  return g;
}

/**
 * Multi-tine royal stag antler (beaded coronet burr, fluted lyrate main beam,
 * brow tine, bez/trez tine, and forked royal crown tines).
 */
function buildRoyalStagAntler(
  sideZ: number,
  giltMat: THREE.Material,
  patinaMat: THREE.Material,
): THREE.Group {
  const antler = new THREE.Group();

  // 1. Bony Pedicle base + Beaded Coronet Burr Rosette
  const pedicleGeo = new THREE.CylinderGeometry(0.0095, 0.0125, 0.024, 10);
  applyUniformColor(pedicleGeo, DEER_GOLD_MID);
  const pedicle = new THREE.Mesh(pedicleGeo, giltMat);
  pedicle.position.y = 0.008;
  pedicle.rotation.z = 0.22;
  pedicle.rotation.x = sideZ * 0.18;
  antler.add(pedicle);

  const burrRingGeo = new THREE.TorusGeometry(0.0125, 0.0044, 7, 14);
  burrRingGeo.rotateX(Math.PI / 2);
  applyUniformColor(burrRingGeo, DEER_PATINA_CREST);
  const burrRing = new THREE.Mesh(burrRingGeo, patinaMat);
  burrRing.position.set(-0.004, 0.019, sideZ * 0.004);
  burrRing.rotation.z = 0.22;
  antler.add(burrRing);

  const pearlGeo = new THREE.SphereGeometry(0.0040, 6, 5);
  applyUniformColor(pearlGeo, DEER_PATINA_CREST);
  for (let p = 0; p < 8; p++) {
    const a = (p / 8) * Math.PI * 2;
    const pearl = new THREE.Mesh(pearlGeo, patinaMat);
    pearl.position.set(
      -0.004 + Math.cos(a) * 0.0135,
      0.019,
      sideZ * 0.004 + Math.sin(a) * 0.0135,
    );
    antler.add(pearl);
  }

  // 2. Sweeping Lyrate Main Beam (with longitudinal pearling fluting)
  const beamCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.004, 0.019, sideZ * 0.004),
    new THREE.Vector3(-0.042, 0.068, sideZ * 0.032),
    new THREE.Vector3(-0.072, 0.132, sideZ * 0.058),
    new THREE.Vector3(-0.068, 0.194, sideZ * 0.064),
    new THREE.Vector3(-0.035, 0.244, sideZ * 0.048),
  ]);
  const beamGeo = createTaperedLimbGeometry(
    beamCurve,
    (t) => 0.0115 * (1 - t * 0.62),
    22,
    10,
  );
  const bPos = beamGeo.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < bPos.count; i++) {
    const px = bPos.getX(i);
    const py = bPos.getY(i);
    const pz = bPos.getZ(i);
    const flute = 1 + 0.02 * Math.sin(py * 115 + px * 82);
    bPos.setXYZ(i, px * flute, py, pz * flute);
  }
  beamGeo.computeVertexNormals();
  applyCavityGradient(beamGeo, (i, pos) => THREE.MathUtils.clamp(0.56 - pos.getY(i) * 1.8, 0.1, 0.72));
  const beamMesh = new THREE.Mesh(beamGeo, giltMat);
  beamMesh.castShadow = true;
  antler.add(beamMesh);

  // 3. Brow Tine
  const browCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.014, 0.032, sideZ * 0.012),
    new THREE.Vector3(0.024, 0.048, sideZ * 0.026),
    new THREE.Vector3(0.052, 0.084, sideZ * 0.024),
  ]);
  const browGeo = createTaperedLimbGeometry(browCurve, (t) => 0.0072 * (1 - t * 0.74), 10, 8);
  applyCavityGradient(browGeo, (i, pos) => 0.35 - pos.getX(i) * 3.0);
  antler.add(new THREE.Mesh(browGeo, giltMat));

  // 4. Bez / Trez Tine
  const trezCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.058, 0.105, sideZ * 0.048),
    new THREE.Vector3(-0.016, 0.132, sideZ * 0.058),
    new THREE.Vector3(0.020, 0.174, sideZ * 0.050),
  ]);
  const trezGeo = createTaperedLimbGeometry(trezCurve, (t) => 0.0066 * (1 - t * 0.74), 10, 8);
  applyCavityGradient(trezGeo, (i, pos) => 0.32 - (pos.getY(i) - 0.1) * 2.8);
  antler.add(new THREE.Mesh(trezGeo, giltMat));

  // 5. Posterior Crown Fork Tine
  const crownBackCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.068, 0.178, sideZ * 0.062),
    new THREE.Vector3(-0.090, 0.214, sideZ * 0.070),
    new THREE.Vector3(-0.084, 0.250, sideZ * 0.060),
  ]);
  const crownBackGeo = createTaperedLimbGeometry(
    crownBackCurve,
    (t) => 0.0058 * (1 - t * 0.75),
    10,
    8,
  );
  applyCavityGradient(crownBackGeo, (i, pos) => 0.28 - (pos.getY(i) - 0.17) * 2.6);
  antler.add(new THREE.Mesh(crownBackGeo, giltMat));

  return antler;
}

/**
 * Ornate Tibetan/Nepali Ratna-Mala (beaded jewel collar) with chased filigree
 * flush-mounted cabochon bezels & dangling lotus-bell pendant over the brisket.
 */
function buildSacredJewelCollar(
  giltMat: THREE.Material,
  patinaMat: THREE.Material,
  turquoiseMat: THREE.Material,
): THREE.Group {
  const collar = new THREE.Group();
  collar.position.set(0.202, 0.346, 0);
  collar.rotation.z = -0.44;

  // Chased collar torus band hugging the lower neck closely
  const bandGeo = new THREE.TorusGeometry(0.053, 0.0075, 8, 24);
  bandGeo.rotateX(Math.PI / 2);
  bandGeo.scale(1.16, 1.0, 0.82);
  applyCavityGradient(bandGeo, () => 0.24);
  const band = new THREE.Mesh(bandGeo, giltMat);
  collar.add(band);

  // 14 Beaded gold pearls + 5 flush bezel-set turquoise cabochons
  const beadGeo = new THREE.SphereGeometry(0.0040, 6, 5);
  applyUniformColor(beadGeo, DEER_GOLD_BRIGHT);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const bead = new THREE.Mesh(beadGeo, giltMat);
    bead.position.set(Math.cos(a) * 0.062, 0.005, Math.sin(a) * 0.044);
    collar.add(bead);
  }

  const bezelGeo = new THREE.CylinderGeometry(0.0072, 0.0082, 0.005, 10);
  bezelGeo.rotateZ(Math.PI / 2);
  applyUniformColor(bezelGeo, DEER_PATINA_CREST);
  const gemGeo = new THREE.SphereGeometry(0.0048, 8, 6);
  gemGeo.scale(0.55, 1, 1);
  for (let i = 0; i < 5; i++) {
    const a = ((i - 2) / 4) * Math.PI * 1.1;
    const bx = Math.cos(a) * 0.062;
    const bz = Math.sin(a) * 0.044;
    const bezel = new THREE.Mesh(bezelGeo, patinaMat);
    bezel.position.set(bx, -0.001, bz);
    bezel.rotation.y = -a;
    const gem = new THREE.Mesh(gemGeo, turquoiseMat);
    gem.position.set(bx + Math.cos(a) * 0.0022, -0.001, bz + Math.sin(a) * 0.0022);
    gem.rotation.y = -a;
    collar.add(bezel, gem);
  }

  // Hanging Front Chest Medallion & Miniature Golden Bell Pendant
  const pendantRingGeo = new THREE.TorusGeometry(0.0095, 0.0024, 6, 12);
  applyUniformColor(pendantRingGeo, DEER_GOLD_BRIGHT);
  const pendantRing = new THREE.Mesh(pendantRingGeo, giltMat);
  pendantRing.position.set(0.063, -0.015, 0);
  pendantRing.rotation.y = Math.PI / 2;

  const bellGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, 0.020),
      new THREE.Vector2(0.0065, 0.016),
      new THREE.Vector2(0.0085, 0.007),
      new THREE.Vector2(0.0125, 0.0),
      new THREE.Vector2(0.008, 0.0),
    ],
    12,
  );
  applyCavityGradient(bellGeo, (i, pos) => 0.35 - pos.getY(i) * 10);
  const bell = new THREE.Mesh(bellGeo, giltMat);
  bell.position.set(0.068, -0.036, 0);
  bell.rotation.z = 0.44;
  collar.add(pendantRing, bell);

  return collar;
}

/**
 * Stepped Padma-Pitha (Double-Lotus Throne Plinth) grounded cleanly onto the Torana cornice.
 */
function buildPadmaPithaPlinth(
  stoneMat: THREE.Material,
  giltMat: THREE.Material,
  patinaMat: THREE.Material,
): THREE.Group {
  const plinth = new THREE.Group();

  // 1. Visible Chamfered Chunar sandstone plinth rising cleanly above the cornice (y = -0.02 to +0.056)
  const hw = 0.295;
  const hd = 0.172;
  const ch = 0.034;
  const baseShape = new THREE.Shape();
  baseShape.moveTo(-hw + ch, -hd);
  baseShape.lineTo(hw - ch, -hd);
  baseShape.lineTo(hw, -hd + ch);
  baseShape.lineTo(hw, hd - ch);
  baseShape.lineTo(hw - ch, hd);
  baseShape.lineTo(-hw + ch, hd);
  baseShape.lineTo(-hw, hd - ch);
  baseShape.lineTo(-hw, -hd + ch);
  baseShape.closePath();

  const stoneBaseGeo = new THREE.ExtrudeGeometry(baseShape, {
    depth: 0.068,
    bevelEnabled: true,
    bevelThickness: 0.009,
    bevelSize: 0.009,
    bevelSegments: 2,
  });
  stoneBaseGeo.rotateX(-Math.PI / 2);
  const sPos = stoneBaseGeo.getAttribute('position');
  const sNorm = stoneBaseGeo.getAttribute('normal');
  const sUv = stoneBaseGeo.getAttribute('uv');
  if (sPos && sNorm && sUv) {
    for (let i = 0; i < sPos.count; i++) {
      const ny = Math.abs(sNorm.getY(i));
      const nx = Math.abs(sNorm.getX(i));
      if (ny > 0.6) sUv.setXY(i, sPos.getX(i) * 1.4, sPos.getZ(i) * 1.4);
      else if (nx > 0.5) sUv.setXY(i, sPos.getZ(i) * 1.4, sPos.getY(i) * 1.4);
      else sUv.setXY(i, sPos.getX(i) * 1.4, sPos.getY(i) * 1.4);
    }
    sUv.needsUpdate = true;
  }
  const stoneBase = new THREE.Mesh(stoneBaseGeo, stoneMat);
  stoneBase.position.y = -0.015;
  stoneBase.castShadow = true;
  stoneBase.receiveShadow = true;
  plinth.add(stoneBase);

  // 2. Waisted Oval Cast-Bronze Drum seated atop stone plinth
  const drumGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.158, 0.0),
      new THREE.Vector2(0.150, 0.013),
      new THREE.Vector2(0.130, 0.025),
      new THREE.Vector2(0.144, 0.039),
      new THREE.Vector2(0.148, 0.052),
      new THREE.Vector2(0.0, 0.052),
    ],
    28,
  );
  drumGeo.scale(1.68, 1.0, 0.94);
  applyCavityGradient(
    drumGeo,
    (i, pos) => 0.64 - (pos.getY(i) / 0.052) * 0.35,
    DEER_PATINA_DARK,
    DEER_PATINA_MID,
    DEER_PATINA_CREST,
  );
  const drum = new THREE.Mesh(drumGeo, patinaMat);
  drum.position.y = 0.058;
  drum.castShadow = true;
  plinth.add(drum);

  // 3. Beaded Ratna-Mala Pearl Ring around Lotus Rim (24 cast-gold pearls)
  const rimBeadGeo = new THREE.SphereGeometry(0.0062, 6, 5);
  applyUniformColor(rimBeadGeo, DEER_GOLD_BRIGHT);
  const rimBeadCount = 24;
  for (let i = 0; i < rimBeadCount; i++) {
    const a = (i / rimBeadCount) * Math.PI * 2;
    const bead = new THREE.Mesh(rimBeadGeo, giltMat);
    bead.position.set(Math.cos(a) * 0.244, 0.106, Math.sin(a) * 0.136);
    plinth.add(bead);
  }

  // 4. Double-Row Staggered Carved Gilt Lotus Petals (16 outer + 16 inner petals)
  const petalGeo = createCarvedLotusPetalGeometry(0.044, 0.068, 0.013);
  applyCavityGradient(petalGeo, (i, pos) => 0.35 - pos.getY(i) * 3.5);
  const petalCount = 16;
  for (let i = 0; i < petalCount; i++) {
    const a = (i / petalCount) * Math.PI * 2;
    const rx = Math.cos(a) * 0.236;
    const rz = Math.sin(a) * 0.128;
    const outerPetal = new THREE.Mesh(petalGeo, giltMat);
    outerPetal.position.set(rx, 0.095, rz);
    outerPetal.rotation.y = Math.atan2(rx, rz);
    outerPetal.rotation.x = -0.78;
    plinth.add(outerPetal);

    const a2 = ((i + 0.5) / petalCount) * Math.PI * 2;
    const rx2 = Math.cos(a2) * 0.222;
    const rz2 = Math.sin(a2) * 0.120;
    const innerPetal = new THREE.Mesh(petalGeo, giltMat);
    innerPetal.scale.setScalar(0.84);
    innerPetal.position.set(rx2, 0.104, rz2);
    innerPetal.rotation.y = Math.atan2(rx2, rz2);
    innerPetal.rotation.x = -0.52;
    plinth.add(innerPetal);
  }

  // 5. Inner Cushioned Seed-Pod Throne Deck
  const deckGeo = new THREE.CylinderGeometry(0.135, 0.142, 0.026, 24);
  deckGeo.scale(1.64, 1.0, 0.90);
  applyCavityGradient(deckGeo, (i, pos) => 0.32 - pos.getY(i) * 8);
  const deck = new THREE.Mesh(deckGeo, giltMat);
  deck.position.y = 0.130;
  deck.receiveShadow = true;
  plinth.add(deck);

  return plinth;
}

let cachedDeerMaterials: {
  giltMat: THREE.MeshStandardMaterial;
  patinaMat: THREE.MeshStandardMaterial;
  turquoiseMat: THREE.MeshStandardMaterial;
} | null = null;

function getSharedDeerMaterials() {
  if (cachedDeerMaterials) return cachedDeerMaterials;
  const { normalMap, roughnessMap } = createDeerCastBronzeTextures(128);

  const giltMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    normalMap,
    normalScale: new THREE.Vector2(0.18, 0.18),
    roughnessMap,
    roughness: 0.27,
    metalness: 0.86,
    emissive: 0x261703,
    emissiveIntensity: 0.07,
  });

  const patinaMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    normalMap,
    normalScale: new THREE.Vector2(0.16, 0.16),
    roughnessMap,
    roughness: 0.42,
    metalness: 0.72,
    emissive: 0x100802,
    emissiveIntensity: 0.04,
  });

  const turquoiseMat = new THREE.MeshStandardMaterial({
    color: 0x2aa89c,
    roughness: 0.22,
    metalness: 0.08,
    emissive: 0x093530,
    emissiveIntensity: 0.10,
  });

  cachedDeerMaterials = { giltMat, patinaMat, turquoiseMat };
  return cachedDeerMaterials;
}

/**
 * Builds a museum-grade, anatomically sculpted Nepali/Tibetan gilded-bronze
 * kneeling Dharmachakra deer (Mrigadava) sitting atop a stepped Padma-Pitha lotus throne.
 * Faces inward toward the Dharmachakra (`-side * X`).
 */
export function createDetailedKneelingDeer(
  side: number,
  stoneMat: THREE.Material,
  _fallbackBronzeMat?: THREE.Material,
  _fallbackBrassMat?: THREE.Material,
): THREE.Group {
  const { giltMat, patinaMat, turquoiseMat } = getSharedDeerMaterials();

  const root = new THREE.Group();
  root.name = side < 0 ? 'MrigadavaDeerLeft' : 'MrigadavaDeerRight';

  const plinth = buildPadmaPithaPlinth(stoneMat, giltMat, patinaMat);
  root.add(plinth);

  const body = new THREE.Group();
  if (side > 0) {
    body.rotation.y = Math.PI;
  }

  // 1. Continuous Anatomical Torso & Sleek Natural Deer Scut Tail
  const torsoGeo = createDeerTorsoGeo();
  const torso = new THREE.Mesh(torsoGeo, giltMat);
  torso.castShadow = true;
  torso.receiveShadow = true;
  body.add(torso);

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.205, 0.258, 0),
    new THREE.Vector3(-0.232, 0.260, 0),
    new THREE.Vector3(-0.244, 0.236, 0),
    new THREE.Vector3(-0.240, 0.214, 0),
  ]);
  const tailGeo = createTaperedLimbGeometry(
    tailCurve,
    (t) => Math.sin(Math.pow(t, 0.58) * Math.PI) * 0.013 + 0.003,
    12,
    10,
  );
  applyCavityGradient(tailGeo, (i, pos) => 0.30 - (pos.getY(i) - 0.22) * 5);
  const tail = new THREE.Mesh(tailGeo, giltMat);
  tail.castShadow = true;
  body.add(tail);

  // 2. Articulated Folded Hind Legs & Tucked Forelegs
  const hindR = buildArticulatedHindLeg(1, giltMat, patinaMat);
  const hindL = buildArticulatedHindLeg(-1, giltMat, patinaMat);
  hindL.position.x = 0.014;

  const foreR = buildArticulatedForeLeg(1, giltMat, patinaMat);
  const foreL = buildArticulatedForeLeg(-1, giltMat, patinaMat);
  foreL.position.x = -0.014;
  body.add(hindR, hindL, foreR, foreL);

  // 3. Graceful S-Curved Neck & Ornate Ratna-Mala Jewel Collar
  const neckGeo = createDeerNeckGeo();
  const neck = new THREE.Mesh(neckGeo, giltMat);
  neck.castShadow = true;
  neck.receiveShadow = true;
  body.add(neck);

  const collar = buildSacredJewelCollar(giltMat, patinaMat, turquoiseMat);
  body.add(collar);

  // 4. Sculpted Head, Flat Shield Rhinarium Nose, Visible Dark Eyes + Eyelids, Hollow Ears & Royal Antlers
  const headGeo = createDeerHeadGeo();
  const head = new THREE.Mesh(headGeo, giltMat);
  head.castShadow = true;
  body.add(head);

  // Sculpted shield-shaped dark bronze deer rhinarium (nose pad) flush on snout tip
  const noseGeo = new THREE.SphereGeometry(0.0125, 12, 10);
  noseGeo.scale(0.88, 0.92, 1.18);
  applyCavityGradient(
    noseGeo,
    (i, pos) => 0.38 - pos.getX(i) * 22,
    DEER_PATINA_DARK,
    DEER_PATINA_MID,
    DEER_PATINA_CREST,
  );
  const nosePad = new THREE.Mesh(noseGeo, patinaMat);
  nosePad.position.set(0.391, 0.528, 0);
  body.add(nosePad);

  // Visible dark patinated bronze eyeballs + sculpted golden eyelid rims nestled in orbital sockets
  const eyeGeo = new THREE.SphereGeometry(0.0092, 12, 10);
  eyeGeo.scale(1.08, 0.88, 0.72);
  applyCavityGradient(
    eyeGeo,
    (i, pos) => 0.40 - pos.getY(i) * 18,
    DEER_PATINA_DARK,
    DEER_PATINA_MID,
    DEER_PATINA_CREST,
  );

  const lidGeo = new THREE.TorusGeometry(0.0098, 0.0022, 6, 14, Math.PI * 1.12);
  applyUniformColor(lidGeo, DEER_GOLD_BRIGHT);

  const earBaseGeo = createDeerEarGeo();

  for (const ez of [-1, 1]) {
    // Positioned directly on outer orbital recess so glossy eye & lid read clearly in profile & 3/4!
    const eye = new THREE.Mesh(eyeGeo, patinaMat);
    eye.position.set(0.294, 0.560, ez * 0.0325);
    eye.rotation.y = ez * 0.32;

    const lid = new THREE.Mesh(lidGeo, giltMat);
    lid.position.set(0.294, 0.561, ez * 0.0335);
    lid.rotation.y = ez * 0.32 + (ez > 0 ? 0 : Math.PI);
    lid.rotation.z = 0.08;

    const earGeo = earBaseGeo.clone();
    if (ez < 0) {
      earGeo.scale(1, 1, -1);
      const idx = earGeo.getIndex();
      if (idx) {
        const arr = idx.array as Uint16Array | Uint32Array;
        for (let k = 0; k < arr.length; k += 3) {
          const tmp = arr[k + 1];
          arr[k + 1] = arr[k + 2];
          arr[k + 2] = tmp;
        }
        idx.needsUpdate = true;
      }
      earGeo.computeVertexNormals();
    }
    const ear = new THREE.Mesh(earGeo, giltMat);
    ear.position.set(0.242, 0.580, ez * 0.028);
    ear.rotation.z = 0.58;
    ear.rotation.x = ez * 0.52;
    ear.rotation.y = ez * -0.22;
    ear.castShadow = true;

    const antler = buildRoyalStagAntler(ez, giltMat, patinaMat);
    antler.position.set(0.258, 0.592, ez * 0.017);

    body.add(eye, lid, ear, antler);
  }

  root.add(body);
  return root;
}
