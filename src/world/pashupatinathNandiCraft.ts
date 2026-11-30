import * as THREE from 'three';
import {
  createCarvedLotusPetalGeometry,
  createMarigoldFloretGeometry,
  createTaperedLimbGeometry,
} from './mayaDeviSculptureGeo';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { PashupatinathPbrMaterials } from './pashupatinathTextures';

const _cTmp = new THREE.Color();
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();

// Authentic gilded brass & oxidized bronze cavity palette for Pashupatinath Nandi
const NANDI_GOLD_DARK = new THREE.Color(0x5b3709);
const NANDI_GOLD_MID = new THREE.Color(0xd19828);
const NANDI_GOLD_BRIGHT = new THREE.Color(0xfbd668);

const NANDI_PATINA_DARK = new THREE.Color(0x1b1209);
const NANDI_PATINA_MID = new THREE.Color(0x3a2512);
const NANDI_PATINA_CREST = new THREE.Color(0x694722);

function hash2(x: number, y: number, seed = 41): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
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
          Math.sin(nx * 4.0 + Math.cos(ny * 3.0) * 0.45) * 0.28 +
          Math.cos(ny * 4.0 - Math.sin(nx * 3.0) * 0.45) * 0.28 +
          Math.sin(nx * 9.0 + ny * 5.0) * 0.14;
        const grain = (hash2(x, y, 59) - 0.5) * 0.16;
        heights[y * size + x] = hammer * 0.42 + grain;
      }
    }

    for (let y = 0; y < size; y++) {
      const ym = (y - 1 + size) % size;
      const yp = (y + 1) % size;
      for (let x = 0; x < size; x++) {
        const xm = (x - 1 + size) % size;
        const xp = (x + 1) % size;
        const dx = (heights[y * size + xp] - heights[y * size + xm]) * 0.85;
        const dy = (heights[yp * size + x] - heights[ym * size + x]) * 0.85;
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
          Math.sin(nx * 4.0 + Math.cos(ny * 3.0) * 0.45) * 0.28 +
          Math.cos(ny * 4.0 - Math.sin(nx * 3.0) * 0.45) * 0.28;
        const grain = (hash2(x, y, 59) - 0.5) * 0.16;
        const rVal = Math.round(THREE.MathUtils.clamp(192 + hammer * 24 + grain * 34, 138, 240));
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

/**
 * Twist-free stabilized anatomical loft along a sagittal (XY) CatmullRomCurve3.
 * theta = 0 is ALWAYS dorsal (+Y / ridge), theta = PI/2 is right (+Z), theta = PI is ventral (-Y).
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
  return geo;
}

/**
 * Evaluates the sculpted couchant Nandi torso cross-section so both anatomical
 * torso lofting and the draped repoussé saddle-cloth conform identically.
 */
function getNandiTorsoSpine(): THREE.CatmullRomCurve3 {
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.34, 0.44, 0), // Rounded pelvic rump
    new THREE.Vector3(-0.84, 0.56, 0), // Loin & pelvic crest
    new THREE.Vector3(-0.22, 0.62, 0), // Deep rib barrel
    new THREE.Vector3(0.38, 0.66, 0),  // Withers & massive shoulder barrel
    new THREE.Vector3(0.86, 0.66, 0),  // Broad muscular chest & brisket
    new THREE.Vector3(1.12, 0.62, 0),  // Brisket-to-neck junction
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
  const endCap = Math.max(0.14, Math.pow(sinPi, 0.34));

  // Bovine silhouette modulation: broad pelvis -> subtle loin -> deep barrel -> heavy shoulders -> chest
  const haunch = Math.exp(-Math.pow((u - 0.19) / 0.15, 2)) * 0.14;
  const loinTuck = -Math.exp(-Math.pow((u - 0.36) / 0.12, 2)) * 0.055;
  const ribBarrel = Math.exp(-Math.pow((u - 0.56) / 0.22, 2)) * 0.19;
  const shoulderMuscles =
    Math.exp(-Math.pow((u - 0.77) / 0.13, 2)) *
    0.115 *
    Math.exp(-Math.pow((absSin - 0.84) / 0.36, 2));

  // Dorsal spine groove & paraspinal back fullness
  const spineGroove = -Math.exp(-Math.pow((1 - cosT) / 0.08, 2)) * 0.042 * sinPi;
  const backLoins =
    Math.exp(-Math.pow((absSin - 0.42) / 0.24, 2)) * Math.max(0, cosT) * 0.046 * sinPi;

  // Withers rise & broad flat resting brisket/belly settling gently on cushion
  const withersRise = Math.exp(-Math.pow((u - 0.78) / 0.14, 2)) * Math.max(0, cosT) * 0.10;
  const brisketDrop = Math.exp(-Math.pow((u - 0.85) / 0.16, 2)) * Math.max(0, -cosT) * 0.14;
  const bellyFlatten = cosT < -0.52 ? -((-cosT - 0.52) / 0.48) * 0.095 * sinPi : 0;

  // Subtle anatomical rib-cage contour & chased muscle folds
  const ribRelief =
    Math.exp(-Math.pow((u - 0.56) / 0.18, 2)) *
    Math.exp(-Math.pow(cosT / 0.55, 2)) *
    Math.sin(u * 38.0) *
    0.008;

  const baseV = (0.44 + haunch + loinTuck + ribBarrel) * endCap;
  const baseH = (0.43 + haunch * 0.96 + loinTuck * 1.15 + ribBarrel * 0.82) * endCap;

  const dorsalR = Math.max(0.06, baseV + spineGroove + backLoins + withersRise + brisketDrop + bellyFlatten);
  const lateralR = Math.max(0.06, baseH + shoulderMuscles + ribRelief);

  let cavity = 0.28;
  if (cosT < -0.35) cavity += 0.38 * (-cosT - 0.35);
  if (cosT > 0.85) cavity += 0.26 * Math.exp(-Math.pow((1 - cosT) / 0.06, 2));
  if (u < 0.10 || u > 0.92) cavity += 0.24;
  cavity -= shoulderMuscles * 1.2 + backLoins * 1.4;

  return {
    dorsalR,
    lateralR,
    dorsalShift: withersRise * 0.28 - brisketDrop * 0.18,
    cavity,
  };
}

function createNandiTorsoGeo(): THREE.BufferGeometry {
  const spine = getNandiTorsoSpine();
  return createAnatomicalLoftGeo(spine, 44, 36, (u, theta) => sampleNandiTorsoSection(u, theta));
}

/**
 * Iconic towering Zebu bull hump (Kakud) rising organically from the withers/shoulders.
 */
function createNandiHumpGeo(): THREE.BufferGeometry {
  const humpCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.46, 0.88, 0),
    new THREE.Vector3(0.54, 1.16, 0),
    new THREE.Vector3(0.59, 1.44, 0),
    new THREE.Vector3(0.62, 1.66, 0),
    new THREE.Vector3(0.60, 1.78, 0),
  ]);

  return createAnatomicalLoftGeo(humpCurve, 26, 28, (u, theta) => {
    const cosT = Math.cos(theta);
    const absSin = Math.abs(Math.sin(theta));
    const cap = Math.max(0.08, Math.pow(Math.sin(Math.pow(u, 0.72) * Math.PI), 0.42));
    const baseTaper = THREE.MathUtils.lerp(1.0, 0.28, Math.pow(u, 1.35));

    // Slightly swept forward crest (theta=0 is forward/dorsal on near-vertical curve)
    const sag = 0.42 * baseTaper * cap + Math.max(0, cosT) * 0.045 * (1 - u * 0.5);
    const lat = 0.36 * baseTaper * cap - Math.exp(-Math.pow((absSin - 0.7) / 0.35, 2)) * 0.014;
    const crease = Math.sin(u * 14.0) * 0.004 * (1 - u);

    const cavity = 0.24 + (1 - u) * 0.18 + (cosT < -0.4 ? 0.18 : 0);
    return {
      dorsalR: Math.max(0.03, sag + crease),
      lateralR: Math.max(0.03, lat + crease),
      cavity,
    };
  });
}

/**
 * Heavy arched bull neck rising from chest/withers seamlessly into the skull occiput.
 */
function createNandiNeckGeo(): THREE.BufferGeometry {
  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.76, 0.74, 0),
    new THREE.Vector3(1.04, 0.96, 0),
    new THREE.Vector3(1.26, 1.20, 0),
    new THREE.Vector3(1.42, 1.42, 0),
  ]);

  return createAnatomicalLoftGeo(neckCurve, 28, 28, (u, theta) => {
    const cosT = Math.cos(theta);
    const absSin = Math.abs(Math.sin(theta));
    const topTuck = u > 0.88 ? 1.0 - ((u - 0.88) / 0.12) * 0.22 : 1.0;
    const taper = (1.0 - u * 0.32) * topTuck;
    const baseR = 0.48 * taper;

    const napeCrest = Math.exp(-Math.pow((1 - cosT) / 0.16, 2)) * 0.055 * (1 - u * 0.3);
    const throatKeel = Math.max(0, -cosT) * 0.068 * (1 - u * 0.35);
    const neckMuscle = Math.exp(-Math.pow((absSin - 0.75) / 0.30, 2)) * 0.036 * (1 - u * 0.4);
    const skinFolds = Math.sin(u * 26.0) * 0.011 * Math.sin(u * Math.PI);

    let cavity = 0.26 + u * 0.08;
    if (cosT < -0.45) cavity += 0.22;
    if (skinFolds < 0) cavity += (-skinFolds / 0.011) * 0.18;

    return {
      dorsalR: Math.max(0.05, baseR * 1.12 + napeCrest + throatKeel + skinFolds),
      lateralR: Math.max(0.05, baseR * 0.84 + neckMuscle + skinFolds * 0.5),
      cavity,
    };
  });
}

/**
 * Multi-lobed undulating Zebu dewlap (Galakambala) hanging beneath throat and chest brisket.
 */
function createNandiDewlapGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(1.58, 1.16);
  shape.bezierCurveTo(1.52, 0.94, 1.46, 0.78, 1.35, 0.64);
  shape.bezierCurveTo(1.26, 0.50, 1.18, 0.40, 1.06, 0.35);
  shape.bezierCurveTo(0.95, 0.32, 0.88, 0.38, 0.84, 0.52);
  shape.lineTo(0.96, 0.84);
  shape.lineTo(1.24, 1.18);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.048,
    bevelSize: 0.036,
    bevelSegments: 4,
    curveSegments: 18,
  });
  geo.translate(0, 0, -0.055);

  // Sculpt realistic undulating vertical skin-fold waves along the hanging dewlap fin
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const wave = Math.sin(x * 16.0 - y * 11.0) * 0.022;
    const edgeDrop = Math.max(0, 1.0 - (y - 0.35) / 0.82);
    pos.setZ(i, z + wave * (0.4 + edgeDrop * 0.8));
  }
  geo.computeVertexNormals();
  applyCavityGradient(geo, (i, p) => {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = Math.abs(p.getZ(i));
    const foldDark = Math.max(0, -Math.sin(x * 16.0 - y * 11.0)) * 0.28;
    return THREE.MathUtils.clamp(0.45 - z * 2.4 + foldDark, 0.14, 0.82);
  });
  return geo;
}

/**
 * Anatomically sculpted Zebu bull skull: broad cranium, supraorbital brow ridges,
 * deep orbital eye sockets, strong cheekbones, tapered nasal bridge, broad flared bovine
 * muzzle, dark nostril cavities, sculpted lips & serene jaw. Faces +X.
 */
function createNandiHeadGeo(): THREE.BufferGeometry {
  const headAxis = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.28, 1.50, 0), // Occiput / poll behind horns
    new THREE.Vector3(1.48, 1.48, 0), // Broad cranium / horn pedestal
    new THREE.Vector3(1.68, 1.41, 0), // Forehead & orbital brow
    new THREE.Vector3(1.90, 1.29, 0), // Nasal bridge
    new THREE.Vector3(2.09, 1.17, 0), // Broadened bovine muzzle & nostrils
    new THREE.Vector3(2.20, 1.11, 0), // Rounded nose pad & lips
  ]);

  return createAnatomicalLoftGeo(headAxis, 42, 40, (u, theta) => {
    const cosT = Math.cos(theta);
    const absTheta = Math.abs(((theta + Math.PI) % (Math.PI * 2)) - Math.PI);

    const capEnv = Math.max(0, Math.sin(Math.pow(u, 0.58) * Math.PI));
    const baseCap = Math.max(0.20, Math.pow(capEnv, 0.34));

    // Bovine skull proportions: wide cranium + wide blunt square-ish muzzle
    const craniumW = 0.28 * Math.exp(-Math.pow((u - 0.28) / 0.28, 2));
    const muzzleW = 0.185 * (1.0 - Math.max(0, u - 0.65) * 0.24);
    const baseLat = (craniumW + muzzleW) * baseCap;
    const baseDor = (craniumW * 0.96 + muzzleW * 0.92) * baseCap;

    // Deep sculpted orbital eye sockets (u ~ 0.44, |theta| ~ 1.04)
    const eyeSocket =
      -0.052 *
      Math.exp(-Math.pow((u - 0.44) / 0.095, 2)) *
      Math.exp(-Math.pow((absTheta - 1.04) / 0.34, 2));

    // Prominent supraorbital brow ridge arching over each eye
    const browRidge =
      0.044 *
      Math.exp(-Math.pow((u - 0.44) / 0.11, 2)) *
      Math.exp(-Math.pow((absTheta - 0.56) / 0.24, 2));

    // Strong bovine cheekbone ridge below eye
    const cheekRidge =
      0.036 *
      Math.exp(-Math.pow((u - 0.42) / 0.15, 2)) *
      Math.exp(-Math.pow((absTheta - 1.56) / 0.28, 2));

    // Heavy masseter jaw & lower mandible chin
    const jawBulge =
      0.062 *
      Math.exp(-Math.pow((u - 0.26) / 0.14, 2)) *
      Math.exp(-Math.pow((absTheta - 2.25) / 0.46, 2));
    const chinFull =
      0.026 *
      Math.exp(-Math.pow((u - 0.86) / 0.12, 2)) *
      Math.max(0, -cosT);

    // Sculpted nasal bridge crest
    const nasalCrest =
      0.024 *
      Math.exp(-Math.pow((u - 0.68) / 0.22, 2)) *
      Math.exp(-Math.pow(absTheta / 0.42, 2));

    // Broad bovine nostril wings & recessed dark nostril pits
    const nostrilWing =
      0.036 *
      Math.exp(-Math.pow((u - 0.84) / 0.08, 2)) *
      Math.exp(-Math.pow((absTheta - 0.72) / 0.30, 2));
    const nostrilPit =
      -0.036 *
      Math.exp(-Math.pow((u - 0.90) / 0.045, 2)) *
      Math.exp(-Math.pow((absTheta - 0.56) / 0.20, 2));

    // Mouth cleft line & peaceful smile crease
    const mouthCleft =
      -0.022 *
      Math.exp(-Math.pow((u - 0.84) / 0.14, 2)) *
      Math.exp(-Math.pow((absTheta - 2.28) / 0.16, 2));

    const dorsalR = Math.max(
      0.03,
      baseDor + browRidge + nasalCrest + jawBulge * 0.4 + chinFull + mouthCleft + nostrilPit * 0.45,
    );
    const lateralR = Math.max(
      0.03,
      baseLat + eyeSocket + cheekRidge + jawBulge + nostrilWing + nostrilPit,
    );

    const stopShift =
      -0.026 * Math.exp(-Math.pow((u - 0.52) / 0.12, 2)) +
      0.022 * Math.exp(-Math.pow((u - 0.26) / 0.16, 2));

    let cavity = 0.24;
    if (eyeSocket < -0.01) cavity += (-eyeSocket / 0.052) * 0.58;
    if (nostrilPit < -0.008) cavity += (-nostrilPit / 0.036) * 0.68;
    if (mouthCleft < -0.005) cavity += 0.48;
    if (cosT < -0.45) cavity += 0.20;
    cavity -= browRidge * 5.2 + cheekRidge * 4.5;

    return { dorsalR, lateralR, dorsalShift: stopShift, cavity };
  });
}

/**
 * Cupped drooping leaf-shaped Zebu bull ear (pinna) with rolled edge & inner auricle concavity.
 */
function createNandiEarGeo(): THREE.BufferGeometry {
  const uSegs = 16;
  const vSegs = 14;
  const len = 0.44;

  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= uSegs; i++) {
    const u = i / uSegs;
    const profileW = Math.sin(Math.pow(u, 0.72) * Math.PI) * 0.115 + (1 - u) * 0.024;
    const thick = THREE.MathUtils.lerp(0.022, 0.006, u);
    const y = u * len;
    const cupSweep = Math.sin(u * Math.PI) * 0.042;

    for (let j = 0; j <= vSegs; j++) {
      const v = j / vSegs;
      const phi = v * Math.PI * 2;
      const sinP = Math.sin(phi);
      const cosP = Math.cos(phi);

      const w = sinP * profileW;
      const cup = Math.pow(Math.abs(sinP), 1.4) * 0.038 * Math.sin(u * Math.PI);
      const innerHollow = cosP < 0 ? Math.abs(cosP) * 0.022 * Math.sin(u * Math.PI) : 0;
      const centralRidge =
        cosP < 0 ? Math.exp(-Math.pow(sinP / 0.24, 2)) * 0.011 * Math.sin(u * Math.PI) : 0;
      const x = -cupSweep + cosP * thick + cup + innerHollow + centralRidge;

      positions.push(x, y, w);
      uvs.push(v, u);

      const cav = cosP < 0 ? 0.68 - Math.abs(sinP) * 0.36 : 0.22 + u * 0.12;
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
  return geo;
}

/**
 * Builds a sculpted two-toed cloven bovine hoof with dewclaws in oxidized patina bronze.
 */
function buildBovineClovenHoof(
  giltMat: THREE.Material,
  patinaMat: THREE.Material,
): THREE.Group {
  const hoof = new THREE.Group();

  const cleatProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.068, 0.048),
    new THREE.Vector2(0.056, 0.095),
    new THREE.Vector2(0.048, 0.12),
    new THREE.Vector2(0.0, 0.12),
  ];
  const toeGeo = new THREE.LatheGeometry(cleatProfile, 12);
  toeGeo.scale(1.42, 1.0, 0.72);
  toeGeo.computeVertexNormals();
  applyCavityGradient(
    toeGeo,
    (i, p) => THREE.MathUtils.clamp(0.45 - p.getY(i) * 2.2, 0.16, 0.72),
    NANDI_PATINA_DARK,
    NANDI_PATINA_MID,
    NANDI_PATINA_CREST,
  );

  for (const tz of [-0.042, 0.042]) {
    const toe = new THREE.Mesh(toeGeo, patinaMat);
    toe.position.set(0.02, -0.02, tz);
    toe.rotation.y = tz > 0 ? 0.10 : -0.10;
    toe.castShadow = true;
    hoof.add(toe);
  }

  // Ornate gilded ankle bangle (Nupur / Kada) above the hoof coronet
  const bangleGeo = new THREE.TorusGeometry(0.088, 0.020, 8, 16);
  applyUniformVertexColor(bangleGeo, NANDI_GOLD_BRIGHT);
  const bangle = new THREE.Mesh(bangleGeo, giltMat);
  bangle.rotation.y = Math.PI * 0.5;
  bangle.rotation.x = 0.25;
  bangle.position.set(-0.04, 0.095, 0);
  hoof.add(bangle);

  // Tiny rear dewclaw pair
  const dewGeo = new THREE.ConeGeometry(0.020, 0.048, 6);
  applyUniformVertexColor(dewGeo, NANDI_PATINA_MID);
  for (const tz of [-0.032, 0.032]) {
    const dew = new THREE.Mesh(dewGeo, patinaMat);
    dew.position.set(-0.078, 0.052, tz);
    dew.rotation.z = -2.25;
    hoof.add(dew);
  }

  return hoof;
}

/**
 * Anatomically folded kneeling foreleg: muscular forearm -> resting carpal knee ->
 * tucked backward cannon bone -> fetlock -> cloven hoof.
 */
function buildKneelingForeleg(
  sideZ: number,
  giltMat: THREE.Material,
  brightGoldMat: THREE.Material,
  patinaMat: THREE.Material,
): THREE.Group {
  const leg = new THREE.Group();
  const zShoulder = sideZ * 0.34;
  const zKnee = sideZ * 0.58;
  const zCannon = sideZ * 0.56;
  const zHoof = sideZ * 0.50;

  // Muscular shoulder/elbow -> forearm sweeping forward onto carpal knee
  const upperCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.72, 0.54, zShoulder),
    new THREE.Vector3(0.86, 0.40, sideZ * 0.50),
    new THREE.Vector3(1.06, 0.24, sideZ * 0.56),
    new THREE.Vector3(1.24, 0.15, zKnee),
  ]);
  const upperGeo = createTaperedLimbGeometry(
    upperCurve,
    (t) => THREE.MathUtils.lerp(0.22, 0.135, Math.pow(t, 0.85)),
    20,
    14,
  );
  applyCavityGradient(upperGeo, (i, pos) =>
    THREE.MathUtils.clamp(0.42 - (pos.getY(i) - 0.14) * 1.1, 0.15, 0.78),
  );
  const upperMesh = new THREE.Mesh(upperGeo, giltMat);
  upperMesh.castShadow = true;

  // Folded lower leg sweeping cleanly BACK under the ribcage/brisket
  const lowerCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.24, 0.15, zKnee),
    new THREE.Vector3(1.05, 0.11, zCannon),
    new THREE.Vector3(0.74, 0.095, zHoof),
    new THREE.Vector3(0.56, 0.095, zHoof),
  ]);
  const lowerGeo = createTaperedLimbGeometry(
    lowerCurve,
    (t) => 0.115 - Math.sin(t * Math.PI) * 0.018,
    16,
    12,
  );
  applyCavityGradient(lowerGeo, (i, pos) =>
    THREE.MathUtils.clamp(0.48 - (Math.abs(pos.getZ(i)) - 0.42) * 1.4, 0.20, 0.82),
  );
  const lowerMesh = new THREE.Mesh(lowerGeo, giltMat);
  lowerMesh.castShadow = true;

  const hoof = buildBovineClovenHoof(brightGoldMat, patinaMat);
  hoof.position.set(0.52, 0.08, zHoof);
  hoof.rotation.y = Math.PI + sideZ * 0.22;

  leg.add(upperMesh, lowerMesh, hoof);
  return leg;
}

/**
 * Anatomically folded kneeling hindleg: heavy gluteal thigh -> stifle -> gaskin ->
 * hock joint -> forward-tucked cannon bone -> cloven hoof beside belly.
 */
function buildKneelingHindleg(
  sideZ: number,
  giltMat: THREE.Material,
  brightGoldMat: THREE.Material,
  patinaMat: THREE.Material,
): THREE.Group {
  const leg = new THREE.Group();
  const zSocket = sideZ * 0.30;
  const zThigh = sideZ * 0.56;
  const zStifle = sideZ * 0.68;
  const zHock = sideZ * 0.64;
  const zHoof = sideZ * 0.56;

  // Muscular thigh -> stifle -> gaskin -> hock
  const upperCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.02, 0.58, zSocket),
    new THREE.Vector3(-0.88, 0.46, zThigh),
    new THREE.Vector3(-0.46, 0.28, zStifle),
    new THREE.Vector3(-0.78, 0.18, sideZ * 0.66),
    new THREE.Vector3(-1.26, 0.15, zHock),
  ]);
  const upperGeo = createTaperedLimbGeometry(
    upperCurve,
    (t) => {
      if (t < 0.35) return THREE.MathUtils.lerp(0.24, 0.26, t / 0.35);
      if (t < 0.72) return THREE.MathUtils.lerp(0.26, 0.15, (t - 0.35) / 0.37);
      return THREE.MathUtils.lerp(0.15, 0.115, (t - 0.72) / 0.28);
    },
    22,
    14,
  );
  applyCavityGradient(upperGeo, (i, pos) =>
    THREE.MathUtils.clamp(0.44 - (pos.getY(i) - 0.15) * 0.9, 0.14, 0.80),
  );
  const upperMesh = new THREE.Mesh(upperGeo, giltMat);
  upperMesh.castShadow = true;

  // Folded hind cannon bone sweeping forward along cushion edge
  const cannonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.25, 0.15, zHock),
    new THREE.Vector3(-0.92, 0.11, zHock),
    new THREE.Vector3(-0.56, 0.095, zHoof),
  ]);
  const cannonGeo = createTaperedLimbGeometry(
    cannonCurve,
    (t) => 0.11 - Math.sin(t * Math.PI) * 0.014,
    14,
    12,
  );
  applyCavityGradient(cannonGeo, (i, pos) =>
    THREE.MathUtils.clamp(0.46 - (Math.abs(pos.getZ(i)) - 0.45) * 1.4, 0.20, 0.80),
  );
  const cannonMesh = new THREE.Mesh(cannonGeo, giltMat);
  cannonMesh.castShadow = true;

  const hoof = buildBovineClovenHoof(brightGoldMat, patinaMat);
  hoof.position.set(-0.50, 0.08, zHoof);
  hoof.rotation.y = sideZ * 0.18;

  leg.add(upperMesh, cannonMesh, hoof);
  return leg;
}

/**
 * Contoured ceremonial saddle cloth (Jhula) hugging the exact dorsal & lateral
 * curvature of Nandi's ribcage, with raised gold-zari trim borders & hanging tassels.
 */
function buildContouredSaddleCloth(
  brocadeMat: THREE.Material,
  brightGoldMat: THREE.Material,
  patinaMat: THREE.Material,
): THREE.Group {
  const saddle = new THREE.Group();
  const spine = getNandiTorsoSpine();
  const rightRef = new THREE.Vector3(0, 0, 1);

  const uMin = 0.24;
  const uMax = 0.64;
  const uSteps = 18;
  const vSteps = 22;
  const thetaMax = 1.98; // Drapes gracefully down both flanks
  const padOffset = 0.026;

  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= uSteps; i++) {
    const fu = i / uSteps;
    const u = THREE.MathUtils.lerp(uMin, uMax, fu);
    const p = spine.getPointAt(u);
    const tangent = spine.getTangentAt(u).normalize();
    const dorsal = _vA.crossVectors(rightRef, tangent).normalize();
    const right = _vB.crossVectors(tangent, dorsal).normalize();

    for (let j = 0; j <= vSteps; j++) {
      const fv = j / vSteps;
      const theta = THREE.MathUtils.lerp(-thetaMax, thetaMax, fv);
      const sec = sampleNandiTorsoSection(u, theta);
      const edgeDrop = Math.sin(fu * Math.PI) * 0.016;
      const dCoord = Math.cos(theta) * (sec.dorsalR + padOffset + edgeDrop) + sec.dorsalShift;
      const rCoord = Math.sin(theta) * (sec.lateralR + padOffset + edgeDrop);

      _vC.copy(p).addScaledVector(dorsal, dCoord).addScaledVector(right, rCoord);
      positions.push(_vC.x, _vC.y, _vC.z);
      uvs.push(fu, fv);
      // Subtle dark velvet shading near lower hem & front/back edges
      const edgeShade = 0.72 + 0.28 * Math.sin(fu * Math.PI) * Math.sin(fv * Math.PI);
      colors.push(edgeShade, edgeShade, edgeShade);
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

  const clothGeo = new THREE.BufferGeometry();
  clothGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  clothGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  clothGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  clothGeo.setIndex(indices);
  clothGeo.computeVertexNormals();

  const clothMesh = new THREE.Mesh(clothGeo, brocadeMat);
  clothMesh.castShadow = true;
  saddle.add(clothMesh);

  // Sample surface helper for piping borders, hanging gold bell-tassels, and Shiva flank medallions
  const sampleClothPt = (u: number, theta: number, lift = 0.015): THREE.Vector3 => {
    const p = spine.getPointAt(u);
    const tangent = spine.getTangentAt(u).normalize();
    const dorsal = new THREE.Vector3().crossVectors(rightRef, tangent).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, dorsal).normalize();
    const sec = sampleNandiTorsoSection(u, theta);
    const fu = (u - uMin) / (uMax - uMin);
    const edgeDrop = Math.sin(THREE.MathUtils.clamp(fu, 0, 1) * Math.PI) * 0.016;
    const dCoord = Math.cos(theta) * (sec.dorsalR + padOffset + edgeDrop + lift) + sec.dorsalShift;
    const rCoord = Math.sin(theta) * (sec.lateralR + padOffset + edgeDrop + lift);
    return p.clone().addScaledVector(dorsal, dCoord).addScaledVector(right, rCoord);
  };

  // Raised golden zari piping rails along front, back & both lower hems
  const frontPts: THREE.Vector3[] = [];
  const backPts: THREE.Vector3[] = [];
  for (let j = 0; j <= 16; j++) {
    const th = THREE.MathUtils.lerp(-thetaMax, thetaMax, j / 16);
    backPts.push(sampleClothPt(uMin, th, 0.016));
    frontPts.push(sampleClothPt(uMax, th, 0.016));
  }
  const leftHemPts: THREE.Vector3[] = [];
  const rightHemPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 14; i++) {
    const u = THREE.MathUtils.lerp(uMin, uMax, i / 14);
    leftHemPts.push(sampleClothPt(u, -thetaMax, 0.016));
    rightHemPts.push(sampleClothPt(u, thetaMax, 0.016));
  }

  for (const curvePts of [frontPts, backPts, leftHemPts, rightHemPts]) {
    const c = new THREE.CatmullRomCurve3(curvePts);
    const pipeGeo = new THREE.TubeGeometry(c, 22, 0.022, 8, false);
    applyUniformVertexColor(pipeGeo, NANDI_GOLD_BRIGHT);
    saddle.add(new THREE.Mesh(pipeGeo, brightGoldMat));
  }

  // Hanging gold bell-tassels along both lower saddle hems
  const tasselGeo = new THREE.ConeGeometry(0.024, 0.085, 8);
  applyUniformVertexColor(tasselGeo, NANDI_GOLD_BRIGHT);
  const beadGeo = new THREE.SphereGeometry(0.018, 6, 6);
  applyUniformVertexColor(beadGeo, NANDI_GOLD_BRIGHT);

  for (const sideSign of [-1, 1]) {
    for (let k = 0; k < 7; k++) {
      const u = THREE.MathUtils.lerp(uMin + 0.03, uMax - 0.03, k / 6);
      const pt = sampleClothPt(u, sideSign * thetaMax, 0.02);
      const bead = new THREE.Mesh(beadGeo, brightGoldMat);
      bead.position.copy(pt);
      const tassel = new THREE.Mesh(tasselGeo, brightGoldMat);
      tassel.position.set(pt.x, pt.y - 0.055, pt.z + sideSign * 0.008);
      saddle.add(bead, tassel);
    }

    // Ornate Carved Repoussé Lotus + Trishul + Damaru Emblem Plaque on each flank!
    const centerPt = sampleClothPt((uMin + uMax) * 0.5, sideSign * 1.42, 0.012);
    const medallion = new THREE.Group();
    medallion.position.copy(centerPt);
    medallion.rotation.y = sideSign > 0 ? 0 : Math.PI;
    medallion.rotation.x = sideSign * 0.14;

    const backPlateGeo = new THREE.CylinderGeometry(0.24, 0.25, 0.024, 24);
    backPlateGeo.rotateX(Math.PI * 0.5);
    applyUniformVertexColor(backPlateGeo, NANDI_PATINA_MID);
    medallion.add(new THREE.Mesh(backPlateGeo, patinaMat));

    const outerBezelGeo = new THREE.TorusGeometry(0.235, 0.022, 10, 28);
    applyUniformVertexColor(outerBezelGeo, NANDI_GOLD_BRIGHT);
    const bezel = new THREE.Mesh(outerBezelGeo, brightGoldMat);
    bezel.position.z = 0.014;
    medallion.add(bezel);

    const innerRingGeo = new THREE.TorusGeometry(0.165, 0.012, 8, 24);
    applyUniformVertexColor(innerRingGeo, NANDI_GOLD_BRIGHT);
    const innerRing = new THREE.Mesh(innerRingGeo, brightGoldMat);
    innerRing.position.z = 0.018;
    medallion.add(innerRing);

    // 12 carved golden lotus petals radiating around the flank emblem
    const petalGeo = createCarvedLotusPetalGeometry(0.056, 0.088, 0.014);
    applyUniformVertexColor(petalGeo, NANDI_GOLD_BRIGHT);
    for (let pIdx = 0; pIdx < 12; pIdx++) {
      const a = (pIdx / 12) * Math.PI * 2;
      const petPivot = new THREE.Group();
      petPivot.rotation.z = a;
      const pet = new THREE.Mesh(petalGeo, brightGoldMat);
      pet.position.set(0, 0.14, 0.018);
      petPivot.add(pet);
      medallion.add(petPivot);
    }

    // Miniature sculpted Golden Trishul & Damaru crest inside the flank medallion
    const trishulShaftGeo = new THREE.CylinderGeometry(0.010, 0.012, 0.23, 8);
    applyUniformVertexColor(trishulShaftGeo, NANDI_GOLD_BRIGHT);
    const tShaft = new THREE.Mesh(trishulShaftGeo, brightGoldMat);
    tShaft.position.set(0, 0.0, 0.026);
    medallion.add(tShaft);

    for (const prongSide of [-1, 1]) {
      const prongCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.025, 0.026),
        new THREE.Vector3(prongSide * 0.048, 0.045, 0.026),
        new THREE.Vector3(prongSide * 0.055, 0.098, 0.026),
      ]);
      const prongGeo = new THREE.TubeGeometry(prongCurve, 8, 0.0085, 6, false);
      applyUniformVertexColor(prongGeo, NANDI_GOLD_BRIGHT);
      medallion.add(new THREE.Mesh(prongGeo, brightGoldMat));
    }

    const damaruConeGeo = new THREE.ConeGeometry(0.024, 0.032, 8);
    applyUniformVertexColor(damaruConeGeo, NANDI_GOLD_BRIGHT);
    const dTop = new THREE.Mesh(damaruConeGeo, brightGoldMat);
    dTop.rotation.z = Math.PI * 0.5;
    dTop.position.set(-0.016, -0.025, 0.030);
    const dBot = new THREE.Mesh(damaruConeGeo, brightGoldMat);
    dBot.rotation.z = -Math.PI * 0.5;
    dBot.position.set(0.016, -0.025, 0.030);
    medallion.add(dTop, dBot);

    saddle.add(medallion);
  }

  return saddle;
}

/**
 * Builds an ornate hanging miniature bronze ritual bell (Ghanta) for Nandi's neck collar.
 */
function createMiniatureNeckBellGeo(): THREE.BufferGeometry {
  const profile = [
    new THREE.Vector2(0.0, -0.008),
    new THREE.Vector2(0.024, -0.016),
    new THREE.Vector2(0.036, -0.052),
    new THREE.Vector2(0.058, -0.095),
    new THREE.Vector2(0.064, -0.104),
    new THREE.Vector2(0.056, -0.104),
    new THREE.Vector2(0.042, -0.072),
    new THREE.Vector2(0.028, -0.038),
    new THREE.Vector2(0.016, -0.012),
    new THREE.Vector2(0.0, 0.0),
  ];
  const geo = new THREE.LatheGeometry(profile, 16);
  geo.computeVertexNormals();
  applyUniformVertexColor(geo, NANDI_GOLD_BRIGHT);
  return geo;
}

/**
 * Builds the complete museum-grade, anatomically sculpted & richly embellished
 * Golden Nandi Bull monument on its carved 3-tier Newari granite & Padmapitha lotus pedestal.
 */
export function buildDetailedGoldenNandiMonument(
  mats: PashupatinathPbrMaterials,
  diyoFlameMat: THREE.Material,
): THREE.Group {
  const nandiGroup = new THREE.Group();
  nandiGroup.name = 'PashupatiGoldenNandiMonument';

  const { normalMap, roughnessMap } = getNandiCastBronzeTextures();

  // Dedicated singleton PBR materials for Nandi sculpture (merged automatically by meshOptimization)
  const nandiGiltBronzeMat = getCachedMaterial(null, 'pashupati-nandi-gilt-bronze', () => {
    return new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.27,
      metalness: 0.78,
      normalMap,
      normalScale: new THREE.Vector2(0.42, 0.42),
      roughnessMap,
    });
  });

  const nandiBrightGoldMat = getCachedMaterial(null, 'pashupati-nandi-bright-gold', () => {
    return new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.19,
      metalness: 0.86,
      normalMap,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughnessMap,
    });
  });

  const nandiPatinaMat = getCachedMaterial(null, 'pashupati-nandi-patina-bronze', () => {
    return new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.52,
      metalness: 0.46,
      normalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
    });
  });

  const nandiBrocadeMat = getCachedMaterial(null, 'pashupati-nandi-crimson-brocade', () => {
    return new THREE.MeshStandardMaterial({
      color: 0x861916,
      vertexColors: true,
      roughness: 0.76,
      metalness: 0.06,
    });
  });

  // =========================================================================
  // 1. CARVED 3-TIER NEWARI GRANITE, BASALT & PADMAPITHA LOTUS PEDESTAL (5.5m x 3.8m)
  // =========================================================================
  const s1Base = new THREE.Mesh(new THREE.BoxGeometry(5.50, 0.12, 3.80), mats.blackBasaltMat);
  s1Base.position.y = 0.06;
  s1Base.castShadow = true;
  s1Base.receiveShadow = true;

  const s1Body = new THREE.Mesh(new THREE.BoxGeometry(5.34, 0.34, 3.64), mats.granitePlinthMat);
  s1Body.position.y = 0.29;
  s1Body.castShadow = true;
  s1Body.receiveShadow = true;

  const s1Cornice = new THREE.Mesh(new THREE.BoxGeometry(5.44, 0.09, 3.74), mats.sandstoneCopingMat);
  s1Cornice.position.y = 0.505;
  s1Cornice.castShadow = true;
  s1Cornice.receiveShadow = true;
  nandiGroup.add(s1Base, s1Body, s1Cornice);

  // Tier 1 corner pilasters & recessed carved relief panels on all 4 sides
  for (const cx of [-2.62, 2.62]) {
    for (const cz of [-1.77, 1.77]) {
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.18), mats.blackBasaltMat);
      pilaster.position.set(cx, 0.29, cz);
      nandiGroup.add(pilaster);
    }
  }
  for (const sz of [-1.83, 1.83]) {
    for (const rx of [-1.45, 0, 1.45]) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.22, 0.03), mats.blackBasaltMat);
      panel.position.set(rx, 0.29, sz);
      const mandalaDisc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.085, 0.038, 14),
        mats.sandstoneCopingMat,
      );
      mandalaDisc.rotation.x = Math.PI * 0.5;
      mandalaDisc.position.set(rx, 0.29, sz);
      nandiGroup.add(panel, mandalaDisc);
    }
  }
  for (const sx of [-2.68, 2.68]) {
    for (const rz of [-0.85, 0.85]) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.22, 1.15), mats.blackBasaltMat);
      panel.position.set(sx, 0.29, rz);
      const mandalaDisc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.085, 0.038, 14),
        mats.sandstoneCopingMat,
      );
      mandalaDisc.rotation.z = Math.PI * 0.5;
      mandalaDisc.position.set(sx, 0.29, rz);
      nandiGroup.add(panel, mandalaDisc);
    }
  }

  // Tier 2 Carved Stone Moulding & Lotus-Petal Frieze (y = 0.55 .. 1.10)
  const s2Core = new THREE.Mesh(new THREE.BoxGeometry(4.74, 0.44, 3.14), mats.granitePlinthMat);
  s2Core.position.y = 0.77;
  s2Core.castShadow = true;
  s2Core.receiveShadow = true;

  const s2Cornice = new THREE.Mesh(new THREE.BoxGeometry(4.86, 0.11, 3.26), mats.sandstoneCopingMat);
  s2Cornice.position.y = 1.045;
  s2Cornice.castShadow = true;
  s2Cornice.receiveShadow = true;
  nandiGroup.add(s2Core, s2Cornice);

  const friezePetalGeo = createCarvedLotusPetalGeometry(0.14, 0.22, 0.025);
  for (const sz of [-1.58, 1.58]) {
    const sgn = Math.sign(sz);
    for (let i = -5; i <= 5; i++) {
      const pet = new THREE.Mesh(friezePetalGeo, mats.sandstoneCopingMat);
      pet.position.set(i * 0.40, 0.68, sz + sgn * 0.02);
      if (sgn < 0) pet.rotation.y = Math.PI;
      pet.rotation.x = 0.18;
      nandiGroup.add(pet);
    }
  }
  for (const sx of [-2.38, 2.38]) {
    const sgn = Math.sign(sx);
    for (let i = -3; i <= 3; i++) {
      const pet = new THREE.Mesh(friezePetalGeo, mats.sandstoneCopingMat);
      pet.position.set(sx + sgn * 0.02, 0.68, i * 0.40);
      pet.rotation.y = sgn > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      pet.rotation.x = 0.18;
      nandiGroup.add(pet);
    }
  }

  // Tier 3 Basalt & Sandstone Padmapitha Throne Slab (y = 1.10 .. 1.50)
  const s3Basalt = new THREE.Mesh(new THREE.BoxGeometry(4.22, 0.26, 2.72), mats.blackBasaltMat);
  s3Basalt.position.y = 1.23;
  s3Basalt.castShadow = true;
  s3Basalt.receiveShadow = true;

  const s3Deck = new THREE.Mesh(new THREE.BoxGeometry(4.06, 0.14, 2.56), mats.sandstoneCopingMat);
  s3Deck.position.y = 1.43;
  s3Deck.castShadow = true;
  s3Deck.receiveShadow = true;
  nandiGroup.add(s3Basalt, s3Deck);

  // Carved Gilded Bronze Lotus Throne Rim (Padmapitha) crowning Tier 3 around the cushion
  const throneRimGeo = new THREE.CylinderGeometry(1.78, 1.92, 0.06, 36);
  throneRimGeo.scale(1.06, 1.0, 0.64);
  applyUniformVertexColor(throneRimGeo, NANDI_GOLD_MID);
  const throneRim = new THREE.Mesh(throneRimGeo, nandiGiltBronzeMat);
  throneRim.position.y = 1.525;
  nandiGroup.add(throneRim);

  const thronePetalGeo = createCarvedLotusPetalGeometry(0.18, 0.26, 0.028);
  applyUniformVertexColor(thronePetalGeo, NANDI_GOLD_BRIGHT);
  const thronePetalCount = 32;
  for (let i = 0; i < thronePetalCount; i++) {
    const a = (i / thronePetalCount) * Math.PI * 2;
    const rx = Math.cos(a) * 1.88;
    const rz = Math.sin(a) * 1.15;
    const pet = new THREE.Mesh(thronePetalGeo, nandiBrightGoldMat);
    pet.position.set(rx, 1.49, rz);
    pet.rotation.y = Math.atan2(rx, rz);
    pet.rotation.x = 0.92;
    nandiGroup.add(pet);
  }

  // Ornate Turned Lathe Brass Perimeter Guardrails & Finial Balusters
  const balusterProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.085, 0.0),
    new THREE.Vector2(0.085, 0.06),
    new THREE.Vector2(0.052, 0.12),
    new THREE.Vector2(0.068, 0.34),
    new THREE.Vector2(0.044, 0.46),
    new THREE.Vector2(0.062, 0.68),
    new THREE.Vector2(0.042, 0.88),
    new THREE.Vector2(0.072, 1.02),
    new THREE.Vector2(0.058, 1.10),
    new THREE.Vector2(0.022, 1.20),
    new THREE.Vector2(0.0, 1.23),
  ];
  const balusterGeo = new THREE.LatheGeometry(balusterProfile, 14);
  balusterGeo.computeVertexNormals();
  applyUniformVertexColor(balusterGeo, NANDI_GOLD_BRIGHT);

  for (const px of [-2.45, -0.82, 0.82, 2.45]) {
    for (const pz of [-1.62, 1.62]) {
      const post = new THREE.Mesh(balusterGeo, nandiBrightGoldMat);
      post.position.set(px, 0.55, pz);
      post.castShadow = true;
      nandiGroup.add(post);
    }
  }
  for (const pz of [-1.62, 1.62]) {
    for (const ry of [1.14, 1.54]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(4.92, 0.048, 0.055), mats.gildedTrimMat);
      rail.position.set(0, ry, pz);
      nandiGroup.add(rail);
    }
  }
  for (const px of [-2.45, 2.45]) {
    for (const ry of [1.14, 1.54]) {
      const endRail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.048, 3.26), mats.gildedTrimMat);
      endRail.position.set(px, ry, 0);
      nandiGroup.add(endRail);
    }
  }

  // Sculpted Crimson Silk-Velvet & Gold Zari Cushion Pad (Asana) at y = 1.53 .. 1.68
  const cw = 3.24;
  const cd = 1.76;
  const cr = 0.28;
  const cushionShape = new THREE.Shape();
  cushionShape.moveTo(-cw * 0.5 + cr, -cd * 0.5);
  cushionShape.lineTo(cw * 0.5 - cr, -cd * 0.5);
  cushionShape.quadraticCurveTo(cw * 0.5, -cd * 0.5, cw * 0.5, -cd * 0.5 + cr);
  cushionShape.lineTo(cw * 0.5, cd * 0.5 - cr);
  cushionShape.quadraticCurveTo(cw * 0.5, cd * 0.5, cw * 0.5 - cr, cd * 0.5);
  cushionShape.lineTo(-cw * 0.5 + cr, cd * 0.5);
  cushionShape.quadraticCurveTo(-cw * 0.5, cd * 0.5, -cw * 0.5, cd * 0.5 - cr);
  cushionShape.lineTo(-cw * 0.5, -cd * 0.5 + cr);
  cushionShape.quadraticCurveTo(-cw * 0.5, -cd * 0.5, -cw * 0.5 + cr, -cd * 0.5);

  const cushionGeo = new THREE.ExtrudeGeometry(cushionShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.036,
    bevelSize: 0.05,
    bevelSegments: 4,
    curveSegments: 10,
  });
  cushionGeo.rotateX(-Math.PI * 0.5);
  applyUniformVertexColor(cushionGeo, new THREE.Color(0x9e1b18));
  const cushionMesh = new THREE.Mesh(cushionGeo, nandiBrocadeMat);
  cushionMesh.position.y = 1.56;
  cushionMesh.receiveShadow = true;
  cushionMesh.castShadow = true;
  nandiGroup.add(cushionMesh);

  // Piped gold zari cord & 4 corner tassels on the cushion
  const zariRimGeo = new THREE.TorusGeometry(1.66, 0.022, 8, 36);
  zariRimGeo.rotateX(Math.PI * 0.5);
  zariRimGeo.scale(1.02, 1.0, 0.55);
  applyUniformVertexColor(zariRimGeo, NANDI_GOLD_BRIGHT);
  const zariRim = new THREE.Mesh(zariRimGeo, nandiBrightGoldMat);
  zariRim.position.y = 1.61;
  nandiGroup.add(zariRim);

  const cTasselGeo = new THREE.ConeGeometry(0.055, 0.14, 10);
  applyUniformVertexColor(cTasselGeo, NANDI_GOLD_BRIGHT);
  for (const tx of [-1.42, 1.42]) {
    for (const tz of [-0.78, 0.78]) {
      const ct = new THREE.Mesh(cTasselGeo, nandiBrightGoldMat);
      ct.position.set(tx, 1.53, tz);
      nandiGroup.add(ct);
    }
  }

  // =========================================================================
  // 2. ANATOMICALLY SCULPTED GILDED BRONZE COUCHANT NANDI BULL (facing East +X)
  // =========================================================================
  const bull = new THREE.Group();
  bull.name = 'PashupatiNandiStatue';
  bull.position.y = 1.66;

  // Core anatomical body lofts (Torso, Hump, Neck, Dewlap, Skull)
  const torsoMesh = new THREE.Mesh(createNandiTorsoGeo(), nandiGiltBronzeMat);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;

  const humpMesh = new THREE.Mesh(createNandiHumpGeo(), nandiGiltBronzeMat);
  humpMesh.castShadow = true;
  humpMesh.receiveShadow = true;

  const neckMesh = new THREE.Mesh(createNandiNeckGeo(), nandiGiltBronzeMat);
  neckMesh.castShadow = true;
  neckMesh.receiveShadow = true;

  const dewlapMesh = new THREE.Mesh(createNandiDewlapGeo(), nandiGiltBronzeMat);
  dewlapMesh.castShadow = true;

  const headMesh = new THREE.Mesh(createNandiHeadGeo(), nandiGiltBronzeMat);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;

  bull.add(torsoMesh, humpMesh, neckMesh, dewlapMesh, headMesh);

  // Dark Bovine Nose Pad (Planum Nasolabiale) & Recessed Nostril Accents
  const nosePadGeo = new THREE.SphereGeometry(0.115, 14, 10);
  nosePadGeo.scale(0.65, 0.85, 1.24);
  applyUniformVertexColor(nosePadGeo, NANDI_PATINA_MID);
  const nosePad = new THREE.Mesh(nosePadGeo, nandiPatinaMat);
  nosePad.position.set(2.165, 1.125, 0);
  nosePad.rotation.z = -0.35;
  bull.add(nosePad);

  // Realistic Sculpted Almond Eyes (Upper/Lower Carved Eyelids + Glossy Dark Eyeball)
  const eyeBallGeo = new THREE.SphereGeometry(0.042, 12, 10);
  applyUniformVertexColor(eyeBallGeo, NANDI_PATINA_DARK);
  const eyelidGeo = new THREE.TorusGeometry(0.044, 0.011, 8, 16, Math.PI * 1.15);
  applyUniformVertexColor(eyelidGeo, NANDI_GOLD_BRIGHT);

  for (const sz of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(1.69, 1.445, sz * 0.228);
    eyeGroup.rotation.y = sz * 0.42;
    eyeGroup.rotation.z = -0.22;

    const eyeBall = new THREE.Mesh(eyeBallGeo, nandiPatinaMat);
    const upperLid = new THREE.Mesh(eyelidGeo, nandiBrightGoldMat);
    upperLid.rotation.z = -0.15;
    upperLid.position.y = 0.008;
    const lowerLid = new THREE.Mesh(eyelidGeo, nandiBrightGoldMat);
    lowerLid.rotation.z = Math.PI - 0.15;
    lowerLid.position.y = -0.006;

    eyeGroup.add(eyeBall, upperLid, lowerLid);
    bull.add(eyeGroup);
  }

  // Graceful Lyre-Curved Horns (Singa) with Corrugated Base Rings & Brass Finial Caps
  const hornRingGeo = new THREE.TorusGeometry(0.088, 0.016, 8, 16);
  applyUniformVertexColor(hornRingGeo, NANDI_GOLD_BRIGHT);
  const hornCapTipGeo = new THREE.ConeGeometry(0.042, 0.14, 12);
  applyUniformVertexColor(hornCapTipGeo, NANDI_GOLD_BRIGHT);

  for (const sz of [-1, 1]) {
    const hornCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.42, 1.58, sz * 0.16),
      new THREE.Vector3(1.38, 1.78, sz * 0.36),
      new THREE.Vector3(1.42, 2.06, sz * 0.48),
      new THREE.Vector3(1.56, 2.30, sz * 0.42),
      new THREE.Vector3(1.74, 2.42, sz * 0.28),
    ]);
    const hornGeo = createTaperedLimbGeometry(
      hornCurve,
      (t) => {
        const base = THREE.MathUtils.lerp(0.095, 0.022, Math.pow(t, 0.82));
        // Subtle natural annular horn growth rings near base
        const ring = t < 0.42 ? Math.sin(t * 48.0) * 0.006 * (1 - t / 0.42) : 0;
        return base + ring;
      },
      26,
      14,
    );
    applyCavityGradient(hornGeo, (i, pos) =>
      THREE.MathUtils.clamp(0.38 - (pos.getY(i) - 1.58) * 0.32, 0.12, 0.65),
    );
    const hornMesh = new THREE.Mesh(hornGeo, nandiGiltBronzeMat);
    hornMesh.castShadow = true;
    bull.add(hornMesh);

    // Ornate carved base cuff ring & gilded brass horn-cap (Singa-Khola)
    const baseCuff = new THREE.Mesh(hornRingGeo, nandiBrightGoldMat);
    baseCuff.position.set(1.40, 1.66, sz * 0.24);
    baseCuff.rotation.x = sz * 0.72;
    baseCuff.rotation.y = 0.2;
    bull.add(baseCuff);

    const hornCap = new THREE.Mesh(hornCapTipGeo, nandiBrightGoldMat);
    hornCap.position.set(1.74, 2.42, sz * 0.28);
    hornCap.rotation.z = -0.92;
    hornCap.rotation.y = -sz * 0.55;
    bull.add(hornCap);
  }

  // Drooping Cupped Zebu Ears (behind horn bases)
  const earGeo = createNandiEarGeo();
  for (const sz of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, nandiGiltBronzeMat);
    ear.position.set(1.36, 1.46, sz * 0.32);
    ear.rotation.order = 'YXZ';
    ear.rotation.set(sz * 1.92, sz * 0.32, 0.42);
    ear.castShadow = true;
    bull.add(ear);
  }

  // Folded Kneeling Forelegs & Hindlegs with Cloven Hooves & Gold Anklets
  for (const sz of [-1, 1]) {
    bull.add(buildKneelingForeleg(sz, nandiGiltBronzeMat, nandiBrightGoldMat, nandiPatinaMat));
    bull.add(buildKneelingHindleg(sz, nandiGiltBronzeMat, nandiBrightGoldMat, nandiPatinaMat));
  }

  // Flowing Sculpted Tail & Fluted Hair Switch draping cleanly down the right haunch
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.32, 0.60, 0),
    new THREE.Vector3(-1.48, 0.48, 0.18),
    new THREE.Vector3(-1.52, 0.28, 0.40),
    new THREE.Vector3(-1.38, 0.12, 0.54),
    new THREE.Vector3(-1.12, 0.08, 0.62),
  ]);
  const tailGeo = createTaperedLimbGeometry(
    tailCurve,
    (t) => (t < 0.82 ? THREE.MathUtils.lerp(0.056, 0.028, t / 0.82) : THREE.MathUtils.lerp(0.028, 0.068, (t - 0.82) / 0.18)),
    24,
    12,
  );
  applyCavityGradient(tailGeo, (i, pos) =>
    THREE.MathUtils.clamp(0.42 - (pos.getY(i) - 0.08) * 0.5, 0.16, 0.72),
  );
  const tailMesh = new THREE.Mesh(tailGeo, nandiGiltBronzeMat);
  tailMesh.castShadow = true;
  bull.add(tailMesh);

  // =========================================================================
  // 3. ORNATE NEWARI METALWORK, SADDLE CLOTH, SHIVA EMBLEMS, BELLS & GARLANDS
  // =========================================================================
  // 3a. Contoured Crimson Silk & Gold Repoussé Saddle Cloth with Trishul-Damaru Flank Plaques
  bull.add(buildContouredSaddleCloth(nandiBrocadeMat, nandiBrightGoldMat, nandiPatinaMat));

  // 3b. Sacred Shaivite Forehead Tripundra, Third-Eye Tilak & Gold Shirashchakra Crown Band
  const browBandCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.44, 1.56, -0.24),
    new THREE.Vector3(1.56, 1.54, -0.14),
    new THREE.Vector3(1.62, 1.53, 0),
    new THREE.Vector3(1.56, 1.54, 0.14),
    new THREE.Vector3(1.44, 1.56, 0.24),
  ]);
  const browBandGeo = new THREE.TubeGeometry(browBandCurve, 18, 0.022, 8, false);
  applyUniformVertexColor(browBandGeo, NANDI_GOLD_BRIGHT);
  bull.add(new THREE.Mesh(browBandGeo, nandiBrightGoldMat));

  // Central embossed Shirashchakra lotus medallion + hanging forehead chains
  const browBossGeo = new THREE.CylinderGeometry(0.062, 0.072, 0.028, 16);
  browBossGeo.rotateZ(Math.PI * 0.5 - 0.35);
  applyUniformVertexColor(browBossGeo, NANDI_GOLD_BRIGHT);
  const browBoss = new THREE.Mesh(browBossGeo, nandiBrightGoldMat);
  browBoss.position.set(1.64, 1.515, 0);
  bull.add(browBoss);

  const bindiGeo = new THREE.SphereGeometry(0.028, 10, 8);
  bindiGeo.scale(0.55, 1.25, 0.95);
  const bindi = new THREE.Mesh(bindiGeo, mats.sindoorMat);
  bindi.position.set(1.74, 1.44, 0);
  bindi.rotation.z = -0.45;
  bull.add(bindi);

  // Three delicate silver-white Tripundra ash bars on forehead above bindi
  const tripundraMat = mats.repousseSilverMat;
  for (let b = -1; b <= 1; b++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.012, 0.15), tripundraMat);
    bar.position.set(1.69 - b * 0.016, 1.48 - b * 0.018, 0);
    bar.rotation.z = -0.42;
    bull.add(bar);
  }

  // 3c. Heavy Braided Chest Harness & Central Kirtimukha / Lotus Breastplate Boss
  const breastStrapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.52, 0.92, -0.46),
    new THREE.Vector3(0.92, 0.78, -0.44),
    new THREE.Vector3(1.18, 0.64, 0),
    new THREE.Vector3(0.92, 0.78, 0.44),
    new THREE.Vector3(0.52, 0.92, 0.46),
  ]);
  const breastStrapGeo = new THREE.TubeGeometry(breastStrapCurve, 24, 0.026, 8, false);
  applyUniformVertexColor(breastStrapGeo, NANDI_GOLD_BRIGHT);
  bull.add(new THREE.Mesh(breastStrapGeo, nandiBrightGoldMat));

  // Rear Crupper Harness Strap looping gracefully behind haunches under the tail
  const crupperCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.92, 0.78, -0.48),
    new THREE.Vector3(-1.26, 0.64, -0.34),
    new THREE.Vector3(-1.35, 0.56, 0),
    new THREE.Vector3(-1.26, 0.64, 0.34),
    new THREE.Vector3(-0.92, 0.78, 0.48),
  ]);
  const crupperGeo = new THREE.TubeGeometry(crupperCurve, 22, 0.022, 8, false);
  applyUniformVertexColor(crupperGeo, NANDI_GOLD_BRIGHT);
  bull.add(new THREE.Mesh(crupperGeo, nandiBrightGoldMat));

  // Ornate Sculpted Breastplate Lotus Rosette Boss at center chest
  const chestBossGroup = new THREE.Group();
  chestBossGroup.position.set(1.19, 0.64, 0);
  chestBossGroup.rotation.y = Math.PI * 0.5;
  chestBossGroup.rotation.x = 0.25;
  const cPlateGeo = new THREE.CylinderGeometry(0.11, 0.125, 0.032, 18);
  cPlateGeo.rotateX(Math.PI * 0.5);
  applyUniformVertexColor(cPlateGeo, NANDI_GOLD_BRIGHT);
  chestBossGroup.add(new THREE.Mesh(cPlateGeo, nandiBrightGoldMat));
  const cPetalGeo = createCarvedLotusPetalGeometry(0.036, 0.055, 0.010);
  applyUniformVertexColor(cPetalGeo, NANDI_GOLD_BRIGHT);
  for (let i = 0; i < 8; i++) {
    const pv = new THREE.Group();
    pv.rotation.z = (i / 8) * Math.PI * 2;
    const pMesh = new THREE.Mesh(cPetalGeo, nandiBrightGoldMat);
    pMesh.position.set(0, 0.075, 0.018);
    pv.add(pMesh);
    chestBossGroup.add(pv);
  }
  bull.add(chestBossGroup);

  // 3d. Main Ceremonial Ghanta-Mala Collar Chain + 9 Sculpted Hanging Bronze Bells!
  const bellChainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.92, 1.18, -0.36),
    new THREE.Vector3(1.14, 0.92, -0.34),
    new THREE.Vector3(1.30, 0.66, -0.18),
    new THREE.Vector3(1.34, 0.58, 0),
    new THREE.Vector3(1.30, 0.66, 0.18),
    new THREE.Vector3(1.14, 0.92, 0.34),
    new THREE.Vector3(0.92, 1.18, 0.36),
  ]);
  const bellChainGeo = new THREE.TubeGeometry(bellChainCurve, 28, 0.024, 8, false);
  applyUniformVertexColor(bellChainGeo, NANDI_GOLD_BRIGHT);
  bull.add(new THREE.Mesh(bellChainGeo, nandiBrightGoldMat));

  const neckBellGeo = createMiniatureNeckBellGeo();
  const bellClapperGeo = new THREE.SphereGeometry(0.016, 8, 6);
  applyUniformVertexColor(bellClapperGeo, NANDI_PATINA_DARK);
  const bellCount = 9;
  for (let bIdx = 0; bIdx < bellCount; bIdx++) {
    const u = THREE.MathUtils.lerp(0.12, 0.88, bIdx / (bellCount - 1));
    const pt = bellChainCurve.getPointAt(u);
    const bell = new THREE.Mesh(neckBellGeo, nandiBrightGoldMat);
    bell.position.set(pt.x + 0.02, pt.y - 0.01, pt.z);
    bell.castShadow = true;
    const clapper = new THREE.Mesh(bellClapperGeo, nandiPatinaMat);
    clapper.position.set(pt.x + 0.02, pt.y - 0.11, pt.z);
    bull.add(bell, clapper);
  }

  // 3e. Fresh Sacred Marigold & Bel-Leaf Garland (Mala) Draped Organically Around Neck & Chest
  const garlandCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.76, 1.24, 0),
    new THREE.Vector3(0.84, 1.14, -0.38),
    new THREE.Vector3(1.06, 0.86, -0.36),
    new THREE.Vector3(1.24, 0.56, -0.16),
    new THREE.Vector3(1.28, 0.44, 0),
    new THREE.Vector3(1.24, 0.56, 0.16),
    new THREE.Vector3(1.06, 0.86, 0.36),
    new THREE.Vector3(0.84, 1.14, 0.38),
  ], true);

  const blossomGeo = createMarigoldFloretGeometry(0.072);
  const saffronFlowerMat = getCachedMaterial(null, 'pashupati-nandi-marigold-saffron', () => {
    return new THREE.MeshStandardMaterial({
      color: 0xea640d,
      roughness: 0.72,
      metalness: 0.02,
    });
  });

  const garlandFlowerCount = 34;
  for (let f = 0; f < garlandFlowerCount; f++) {
    const u = f / garlandFlowerCount;
    const pt = garlandCurve.getPointAt(u);
    const flower = new THREE.Mesh(blossomGeo, f % 2 === 0 ? saffronFlowerMat : mats.marigoldMat);
    const jitter = ((f * 37) % 7) * 0.004;
    flower.position.set(pt.x + jitter, pt.y, pt.z);
    flower.rotation.set(f * 0.7, f * 1.1, f * 0.5);
    flower.scale.setScalar(f % 5 === 0 ? 1.14 : 0.96);
    flower.castShadow = true;
    bull.add(flower);

    if (f % 2 === 0) {
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.095, 0.048), mats.belLeafMat);
      leaf.position.set(pt.x - 0.015, pt.y - 0.025, pt.z * 1.04);
      leaf.rotation.set(0.35, f * 0.8, 0.45);
      bull.add(leaf);
    }
  }

  nandiGroup.add(bull);

  // =========================================================================
  // 4. SACRED RITUAL OFFERINGS ON FRONT EASTERN STONE PLINTH (facing Temple)
  // =========================================================================
  const diyoBaseGeo = new THREE.CylinderGeometry(0.11, 0.06, 0.06, 12);
  applyUniformVertexColor(diyoBaseGeo, NANDI_GOLD_BRIGHT);
  const diyoBowl = new THREE.Mesh(diyoBaseGeo, nandiBrightGoldMat);
  diyoBowl.position.set(1.86, 1.53, 0);
  const diyoFlame = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.11, 6), diyoFlameMat);
  diyoFlame.position.set(1.86, 1.61, 0);
  diyoFlame.userData.noMerge = true;
  diyoFlame.userData.nonCollidable = true;
  nandiGroup.add(diyoBowl, diyoFlame);

  // Brass Arghya Kalash vessel & marigold petals on plinth corner
  const kalashProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.075, 0.0),
    new THREE.Vector2(0.098, 0.07),
    new THREE.Vector2(0.092, 0.13),
    new THREE.Vector2(0.042, 0.17),
    new THREE.Vector2(0.062, 0.21),
    new THREE.Vector2(0.0, 0.21),
  ];
  const kalashGeo = new THREE.LatheGeometry(kalashProfile, 16);
  applyUniformVertexColor(kalashGeo, NANDI_GOLD_BRIGHT);
  const kalash = new THREE.Mesh(kalashGeo, nandiBrightGoldMat);
  kalash.position.set(1.82, 1.50, -0.52);
  kalash.castShadow = true;
  nandiGroup.add(kalash);

  for (let p = 0; p < 5; p++) {
    const petalBlossom = new THREE.Mesh(blossomGeo, p % 2 === 0 ? saffronFlowerMat : mats.marigoldMat);
    petalBlossom.position.set(1.78 + (p % 2) * 0.11, 1.525, 0.34 + p * 0.12);
    petalBlossom.scale.setScalar(0.75);
    nandiGroup.add(petalBlossom);
  }

  return nandiGroup;
}
