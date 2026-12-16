import * as THREE from 'three';
import {
  SACRED_FLAME_UNIFORM_TIME,
  createRealisticDiyoFireRig,
  weldLatheSeamNormals,
} from './janakiMandirCraft';
import {
  createCornerKinkiniBellGeo,
  createPillarKalashGajurGeo,
  createSquareConcavePagodaCapGeo,
  createUvScaledBox,
} from './pashupatinathFenceCraft';
import { createNewariFlameGeo, createSculptedLotusPetalGeo } from './pashupatinathWestGate';
import { createRectangularConcavePagodaRoofGeo } from './pumdikotGateCraft';
import { StupaPbrMaterials } from './stupaTextures';

interface BoudhaGateSharedCache {
  lionTorsoGeo: THREE.BufferGeometry;
  lionForelegLeftGeo: THREE.BufferGeometry;
  lionForelegRightGeo: THREE.BufferGeometry;
  lionSpiralCurlGeo: THREE.BufferGeometry;
  lionPawClawGeo: THREE.BufferGeometry;
  lionTailGeo: THREE.BufferGeometry;
  lionBellGeo: THREE.BufferGeometry;
  lionTongueGeo: THREE.BufferGeometry;
  lionHeadGeo: THREE.BufferGeometry;
  lionLowerJawGeo: THREE.BufferGeometry;
  lionOralDomeGeo: THREE.BufferGeometry;
  lionUpperGumGeo: THREE.BufferGeometry;
  lionLowerGumGeo: THREE.BufferGeometry;
  lionNosePadGeo: THREE.BufferGeometry;
  lionEarOuterLeftGeo: THREE.BufferGeometry;
  lionEarOuterRightGeo: THREE.BufferGeometry;
  lionEarInnerLeftGeo: THREE.BufferGeometry;
  lionEarInnerRightGeo: THREE.BufferGeometry;
  lionBrowScrollLeftGeo: THREE.BufferGeometry;
  lionBrowScrollRightGeo: THREE.BufferGeometry;
  lionEyelidUpperLeftGeo: THREE.BufferGeometry;
  lionEyelidUpperRightGeo: THREE.BufferGeometry;
  lionEyelidLowerLeftGeo: THREE.BufferGeometry;
  lionEyelidLowerRightGeo: THREE.BufferGeometry;
  lionEyelashUpperLeftGeo: THREE.BufferGeometry;
  lionEyelashUpperRightGeo: THREE.BufferGeometry;
  lionEyeSphereGeo: THREE.BufferGeometry;
  lionUpperFangLeftGeo: THREE.BufferGeometry;
  lionUpperFangRightGeo: THREE.BufferGeometry;
  lionLowerFangLeftGeo: THREE.BufferGeometry;
  lionLowerFangRightGeo: THREE.BufferGeometry;
  lionIncisorGeo: THREE.BufferGeometry;
  deerBodyGeo: THREE.BufferGeometry;
  deerNeckGeo: THREE.BufferGeometry;
  petalGeo: THREE.BufferGeometry;
  flameGeo: THREE.BufferGeometry;
  gajurBaseGeo: THREE.BufferGeometry;
  kinkiniBellGeo: THREE.BufferGeometry;
  lotusDropGeo: THREE.BufferGeometry;
  lanternHoodGeo: THREE.BufferGeometry;
  lanternGlassGeo: THREE.BufferGeometry;
  lanternUrnGeo: THREE.BufferGeometry;
  lanternLinkGeo: THREE.BufferGeometry;
  chaityaDomeGeo: THREE.BufferGeometry;
  buddhaThroneBaseGeo: THREE.BufferGeometry;
  buddhaLotusCoreGeo: THREE.BufferGeometry;
  buddhaThronePetalGeo: THREE.BufferGeometry;
  buddhaLapGeo: THREE.BufferGeometry;
  buddhaThighRightGeo: THREE.BufferGeometry;
  buddhaThighLeftGeo: THREE.BufferGeometry;
  buddhaRobeDrapeGeo: THREE.BufferGeometry;
  buddhaTorsoGeo: THREE.BufferGeometry;
  buddhaAntaravasakaGeo: THREE.BufferGeometry;
  buddhaSanghatiTrimGeo: THREE.BufferGeometry;
  buddhaLeftMantleGeo: THREE.BufferGeometry;
  buddhaRightShoulderTrimGeo: THREE.BufferGeometry;
  buddhaAnkleTrimRightGeo: THREE.BufferGeometry;
  buddhaAnkleTrimLeftGeo: THREE.BufferGeometry;
  buddhaArmRightGeo: THREE.BufferGeometry;
  buddhaArmLeftGeo: THREE.BufferGeometry;
  buddhaPatraGeo: THREE.BufferGeometry;
  buddhaHeadGeo: THREE.BufferGeometry;
  buddhaHairCapGeo: THREE.BufferGeometry;
  buddhaEarGeo: THREE.BufferGeometry;
  buddhaCurlGeo: THREE.BufferGeometry;
  buddhaUshnishaGeo: THREE.BufferGeometry;
  buddhaCrestGeo: THREE.BufferGeometry;
  toranaScrollRightGeo: THREE.BufferGeometry;
  toranaScrollLeftGeo: THREE.BufferGeometry;
  winColonnetteGeo: THREE.BufferGeometry;
  winEarBracketGeo: THREE.BufferGeometry;
  winCrestScrollGeo: THREE.BufferGeometry;
  singingBowlGeo: THREE.BufferGeometry;
  strikerWoodHandleGeo: THREE.BufferGeometry;
  strikerSuedeWrapGeo: THREE.BufferGeometry;
  choemeLampGeo: THREE.BufferGeometry;
  choemeSaucerGeo: THREE.BufferGeometry;
  ghantaBellGeo: THREE.BufferGeometry;
  wheelHandleGeo: THREE.BufferGeometry;
  wheelCounterweightGeo: THREE.BufferGeometry;
  wheelCrownGeo: THREE.BufferGeometry;
  pleatedBannerGeo: THREE.BufferGeometry;
  smokeFilamentGeo: THREE.BufferGeometry;
  incenseBoatGeo: THREE.BufferGeometry;
  incenseBoatRimGeo: THREE.BufferGeometry;
  incenseAshBedGeo: THREE.BufferGeometry;
  incenseSocketGeo: THREE.BufferGeometry;
  dorjeProngGeo: THREE.BufferGeometry;
  scrollJarVesselGeo: THREE.BufferGeometry;
  chaityaCanopyGeo: THREE.BufferGeometry;
  lanternOilBowlGeo: THREE.BufferGeometry;
  detailedKinkiniBellGeo: THREE.BufferGeometry;
  pipalLeafGeo: THREE.BufferGeometry;
  tundalScrollCorbelGeo: THREE.BufferGeometry;
  ajimaLampBasaltGeo: THREE.BufferGeometry;
  ajimaLampChaliceGeo: THREE.BufferGeometry;
  ajimaWickGobletGeo: THREE.BufferGeometry;
  ajimaCenterKalashGeo: THREE.BufferGeometry;
}

let cachedBoudhaGateGeos: BoudhaGateSharedCache | null = null;

function createVariableRadiusCurveLimbGeo(
  points: THREE.Vector3[],
  radii: number[],
  tubularSegments = 22,
  radialSegments = 12,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const sampleRadius = (t: number) => {
    const scaled = t * (radii.length - 1);
    const i0 = Math.floor(scaled);
    const i1 = Math.min(radii.length - 1, i0 + 1);
    const f = scaled - i0;
    return radii[i0] * (1 - f) + radii[i1] * f;
  };

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const c = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r = sampleRadius(t);

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      const vx = c.x + r * (cos * N.x + sin * B.x);
      const vy = c.y + r * (cos * N.y + sin * B.y);
      const vz = c.z + r * (cos * N.z + sin * B.z);
      positions.push(vx, vy, vz);
      uvs.push(j / radialSegments, t);
    }
  }

  const rowStride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * rowStride + j;
      const b = (i + 1) * rowStride + j;
      const d = i * rowStride + (j + 1);
      const e = (i + 1) * rowStride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, e, d);
    }
  }

  // End caps
  const startCenterIdx = positions.length / 3;
  const p0 = curve.getPointAt(0);
  positions.push(p0.x, p0.y, p0.z);
  uvs.push(0.5, 0);
  for (let j = 0; j < radialSegments; j++) {
    indices.push(startCenterIdx, j + 1, j);
  }

  const endCenterIdx = positions.length / 3;
  const p1 = curve.getPointAt(1);
  positions.push(p1.x, p1.y, p1.z);
  uvs.push(0.5, 1);
  const lastRow = tubularSegments * rowStride;
  for (let j = 0; j < radialSegments; j++) {
    indices.push(endCenterIdx, lastRow + j, lastRow + j + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

interface SnowLionFaceMaterialSet {
  eyeIrisMat: THREE.MeshPhysicalMaterial;
  noseLeatherMat: THREE.MeshStandardMaterial;
  ivoryFangMat: THREE.MeshStandardMaterial;
  oralInteriorMat: THREE.MeshStandardMaterial;
  gumMat: THREE.MeshStandardMaterial;
}

let cachedSnowLionFaceMats: SnowLionFaceMaterialSet | null = null;

function createLionEyeIrisTexture(): THREE.DataTexture {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / (size - 1);
      const v = y / (size - 1);
      const dx = (u - 0.5) * 2.0;
      const dy = v - 0.5;
      const r = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);

      let cr = 232;
      let cg = 216;
      let cb = 186;

      // Subtle sclera shading near iris border
      if (r > 0.165) {
        const sclShade = Math.max(0.76, 1.0 - (r - 0.165) * 0.45);
        cr = Math.round(234 * sclShade);
        cg = Math.round(218 * sclShade);
        cb = Math.round(188 * sclShade);
      } else if (r > 0.136) {
        // Dark umber limbal ring framing the golden amber iris
        const t = (r - 0.136) / 0.029;
        const mixDark = Math.sin(t * Math.PI);
        cr = Math.round(145 * (1 - mixDark) + 34 * mixDark);
        cg = Math.round(88 * (1 - mixDark) + 20 * mixDark);
        cb = Math.round(24 * (1 - mixDark) + 12 * mixDark);
      } else {
        // Radiant amber-gold feline iris with fine radial stromal fibers
        const radial = r / 0.136;
        const fiber =
          0.5 +
          0.5 *
            Math.sin(
              ang * 26 +
                Math.sin(ang * 7 + radial * 4) * 1.4 +
                Math.cos(ang * 13) * 0.8,
            );
        const innerGlow = 1.0 - Math.min(1, radial * 0.65);
        cr = Math.round(212 + fiber * 36 + innerGlow * 14);
        cg = Math.round(134 + fiber * 42 + innerGlow * 36);
        cb = Math.round(24 + fiber * 18 + innerGlow * 12);
      }

      // Fierce slightly vertical-oval obsidian pupil
      const pDist = Math.hypot(dx / 0.048, dy / 0.072);
      if (pDist < 1.0) {
        const edge = pDist > 0.84 ? (1.0 - pDist) / 0.16 : 1.0;
        cr = Math.round(cr * (1 - edge) + 10 * edge);
        cg = Math.round(cg * (1 - edge) + 11 * edge);
        cb = Math.round(cb * (1 - edge) + 15 * edge);
      }

      // Crisp specular cornea catchlight
      const glint = Math.hypot(dx + 0.032, dy - 0.036);
      if (glint < 0.022) {
        const gMix = 1.0 - glint / 0.022;
        cr = Math.round(cr * (1 - gMix) + 255 * gMix);
        cg = Math.round(cg * (1 - gMix) + 250 * gMix);
        cb = Math.round(cb * (1 - gMix) + 236 * gMix);
      }

      const idx = (y * size + x) * 4;
      data[idx] = Math.max(0, Math.min(255, cr));
      data[idx + 1] = Math.max(0, Math.min(255, cg));
      data[idx + 2] = Math.max(0, Math.min(255, cb));
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function getSnowLionFaceMaterials(): SnowLionFaceMaterialSet {
  if (cachedSnowLionFaceMats) return cachedSnowLionFaceMats;
  const irisTex = createLionEyeIrisTexture();
  cachedSnowLionFaceMats = {
    eyeIrisMat: new THREE.MeshPhysicalMaterial({
      map: irisTex,
      color: 0xffffff,
      roughness: 0.10,
      metalness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    }),
    noseLeatherMat: new THREE.MeshStandardMaterial({
      color: 0x261815,
      roughness: 0.42,
      metalness: 0.06,
    }),
    ivoryFangMat: new THREE.MeshStandardMaterial({
      color: 0xf7f1e3,
      roughness: 0.22,
      metalness: 0.04,
    }),
    oralInteriorMat: new THREE.MeshStandardMaterial({
      color: 0x260d0e,
      roughness: 0.78,
      metalness: 0.02,
    }),
    gumMat: new THREE.MeshStandardMaterial({
      color: 0x732320,
      roughness: 0.56,
      metalness: 0.02,
    }),
  };
  return cachedSnowLionFaceMats;
}

function smoothLionBell(val: number, mu: number, halfWidth: number): number {
  const d = Math.abs(val - mu) / halfWidth;
  if (d >= 1) return 0;
  return 0.5 + 0.5 * Math.cos(Math.PI * d);
}

function createEllipticCurveLimbGeo(
  points: THREE.Vector3[],
  radiiX: number[],
  radiiY: number[],
  tubularSegments: number,
  radialSegments: number,
  upHint: THREE.Vector3 = new THREE.Vector3(0, 1, 0),
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const sampleArr = (arr: number[], t: number) => {
    const scaled = t * (arr.length - 1);
    const i0 = Math.floor(scaled);
    const i1 = Math.min(arr.length - 1, i0 + 1);
    const f = scaled - i0;
    return arr[i0] * (1 - f) + arr[i1] * f;
  };

  const T = new THREE.Vector3();
  const B = new THREE.Vector3();
  const N = new THREE.Vector3();
  const fallbackUp = new THREE.Vector3(1, 0, 0);

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const c = curve.getPointAt(t);
    curve.getTangentAt(t, T).normalize();
    B.crossVectors(T, upHint);
    if (B.lengthSq() < 1e-6) {
      B.crossVectors(T, fallbackUp);
    }
    B.normalize();
    N.crossVectors(B, T).normalize();

    const rx = sampleArr(radiiX, t);
    const ry = sampleArr(radiiY, t);

    for (let j = 0; j <= radialSegments; j++) {
      const angle = (j / radialSegments) * Math.PI * 2;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const vx = c.x + rx * cosA * B.x + ry * sinA * N.x;
      const vy = c.y + rx * cosA * B.y + ry * sinA * N.y;
      const vz = c.z + rx * cosA * B.z + ry * sinA * N.z;
      positions.push(vx, vy, vz);
      uvs.push(j / radialSegments, t);
    }
  }

  const rowStride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * rowStride + j;
      const b = (i + 1) * rowStride + j;
      const d = i * rowStride + (j + 1);
      const e = (i + 1) * rowStride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, e, d);
    }
  }

  const startCenterIdx = positions.length / 3;
  const p0 = curve.getPointAt(0);
  positions.push(p0.x, p0.y, p0.z);
  uvs.push(0.5, 0);
  for (let j = 0; j < radialSegments; j++) {
    indices.push(startCenterIdx, j, j + 1);
  }

  const endCenterIdx = positions.length / 3;
  const p1 = curve.getPointAt(1);
  positions.push(p1.x, p1.y, p1.z);
  uvs.push(0.5, 1);
  const lastRow = tubularSegments * rowStride;
  for (let j = 0; j < radialSegments; j++) {
    indices.push(endCenterIdx, lastRow + j + 1, lastRow + j);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildDeformedSphereGeo(
  uSegs: number,
  vSegs: number,
  evalPoint: (theta: number, phi: number, out: THREE.Vector3) => void,
): THREE.BufferGeometry {
  const rowStride = uSegs + 1;
  const vertCount = (vSegs + 1) * rowStride;
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices: number[] = [];
  const p = new THREE.Vector3();

  for (let j = 0; j <= vSegs; j++) {
    const v = j / vSegs;
    const phi = v * Math.PI;
    for (let i = 0; i <= uSegs; i++) {
      const u = i / uSegs;
      const theta = -Math.PI + u * Math.PI * 2;
      evalPoint(theta, phi, p);
      const idx = j * rowStride + i;
      positions[idx * 3] = p.x;
      positions[idx * 3 + 1] = p.y;
      positions[idx * 3 + 2] = p.z;
      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = 1 - v;
    }
  }

  for (let j = 0; j < vSegs; j++) {
    for (let i = 0; i < uSegs; i++) {
      const a = j * rowStride + i;
      const b = (j + 1) * rowStride + i;
      const d = j * rowStride + (i + 1);
      const e = (j + 1) * rowStride + (i + 1);
      if (j > 0) {
        indices.push(a, b, d);
      }
      if (j < vSegs - 1) {
        indices.push(b, e, d);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Weld theta = -PI / +PI seam normals and poles for zero shading creases
  const norm = geo.attributes.normal as THREE.BufferAttribute;
  for (let j = 0; j <= vSegs; j++) {
    const i0 = j * rowStride;
    const i1 = j * rowStride + uSegs;
    const nx = norm.getX(i0) + norm.getX(i1);
    const ny = norm.getY(i0) + norm.getY(i1);
    const nz = norm.getZ(i0) + norm.getZ(i1);
    const len = Math.hypot(nx, ny, nz) || 1;
    norm.setXYZ(i0, nx / len, ny / len, nz / len);
    norm.setXYZ(i1, nx / len, ny / len, nz / len);
  }
  for (const poleRow of [0, vSegs]) {
    let sx = 0;
    let sy = 0;
    let sz = 0;
    for (let i = 0; i <= uSegs; i++) {
      const idx = poleRow * rowStride + i;
      sx += norm.getX(idx);
      sy += norm.getY(idx);
      sz += norm.getZ(idx);
    }
    const len = Math.hypot(sx, sy, sz) || 1;
    for (let i = 0; i <= uSegs; i++) {
      const idx = poleRow * rowStride + i;
      norm.setXYZ(idx, sx / len, sy / len, sz / len);
    }
  }
  norm.needsUpdate = true;
  return geo;
}

function evalLionHeadPoint(theta: number, phi: number, out: THREE.Vector3): THREE.Vector3 {
  const sinPhi = Math.sin(phi);
  const ny = Math.cos(phi);
  const nx = sinPhi * Math.sin(theta);
  const nz = sinPhi * Math.cos(theta);

  // Base leonine cranial proportions
  let x = nx * 0.212;
  let y = ny * 0.194;
  let z = nz * 0.214;

  // Pole safety & front-hemisphere mask
  const poleWeight = THREE.MathUtils.smoothstep(sinPhi, 0.04, 0.28);
  const frontMask = THREE.MathUtils.smoothstep(nz, -0.35, 0.28) * poleWeight;
  const absT = Math.abs(theta);
  const signT = theta >= 0 ? 1 : -1;

  // Subtle parietal temple fullness & broad noble forehead
  x *= 1 + 0.055 * smoothLionBell(ny, 0.26, 0.48) * poleWeight;
  z -= 0.012 * smoothLionBell(absT, 0, 0.45) * smoothLionBell(ny, 0.50, 0.28) * frontMask;

  // Gentle occiput / nape taper at back of skull for neck & mane collar seating
  if (nz < -0.20) {
    const backTaper = THREE.MathUtils.smoothstep(nz, -0.20, -0.95) * smoothLionBell(ny, -0.35, 0.50);
    z += backTaper * 0.018;
  }

  if (frontMask > 0.001) {
    // 1. Sweeping organic supraorbital brow ridges (replaces rectangular brow boxes)
    const browProgress = THREE.MathUtils.clamp((absT - 0.10) / 0.58, 0, 1);
    const browCenterNy = 0.24 + 0.105 * Math.sin(browProgress * Math.PI * 0.85);
    const browRidge =
      smoothLionBell(ny, browCenterNy, 0.112) *
      smoothLionBell(absT, 0.42, 0.34) *
      frontMask;
    z += browRidge * 0.036;
    y += browRidge * 0.014;

    // Fierce glabella frown furrow + subtle vertical corrugator ridges between brows
    const glabellaFurrow =
      smoothLionBell(absT, 0, 0.11) * smoothLionBell(ny, 0.27, 0.13) * frontMask;
    const innerBrowKnot =
      smoothLionBell(absT, 0.15, 0.09) * smoothLionBell(ny, 0.25, 0.11) * frontMask;
    z += innerBrowKnot * 0.012 - glabellaFurrow * 0.014;

    // 2. Deep-set almond orbital sockets + sculpted infraorbital rim
    const thetaEye = 0.43;
    const halfTEye = 0.21;
    const nyEye = 0.145;
    const halfNyEye = 0.132;
    const dT = (absT - thetaEye) / halfTEye;
    const eyeTilt = THREE.MathUtils.clamp(dT, -1, 1) * 0.030;
    const dNy = (ny - (nyEye + eyeTilt)) / halfNyEye;
    const rEye = Math.hypot(dT, dNy);
    if (rEye < 1.0) {
      const socket = (0.5 + 0.5 * Math.cos(Math.PI * rEye)) * frontMask;
      z -= socket * 0.044;
      y -= socket * 0.004;
    }
    const infraRim =
      smoothLionBell(absT, 0.45, 0.22) * smoothLionBell(ny, -0.02, 0.08) * frontMask;
    z += infraRim * 0.014;

    // 3. Sweeping diagonal zygomatic cheekbone arches & sculpted sub-zygomatic hollow (replaces circular spheres)
    const zygProgress = THREE.MathUtils.clamp((absT - 0.50) / 0.78, 0, 1);
    const cheekCenterNy = -0.045 + 0.045 * zygProgress;
    const zygoma =
      smoothLionBell(absT, 0.88, 0.48) * smoothLionBell(ny, cheekCenterNy, 0.17) * frontMask;
    x += signT * zygoma * 0.024;
    z += zygoma * 0.020;

    const buccalHollow =
      smoothLionBell(absT, 0.84, 0.34) * smoothLionBell(ny, -0.32, 0.18) * frontMask;
    x -= signT * buccalHollow * 0.012;
    z -= buccalHollow * 0.012;

    // 4. Seamless tapered feline nasal bridge & flared nostril wings (replaces rectangular box)
    if (ny > -0.19 && ny < 0.31 && absT < 0.42) {
      const tNose = THREE.MathUtils.clamp((0.26 - ny) / 0.38, 0, 1);
      const bridgeHW = 0.175 + 0.115 * tNose;
      const bridgeCross = Math.pow(smoothLionBell(absT, 0, bridgeHW), 0.9);
      const bridgeAlong = smoothLionBell(ny, 0.04, 0.26);
      const tipDome = tNose * smoothLionBell(ny, -0.08, 0.15);
      const snarlRipples =
        Math.sin((ny - 0.02) * 82) *
        0.0022 *
        bridgeCross *
        smoothLionBell(ny, 0.07, 0.12);
      z += (bridgeCross * (0.044 * bridgeAlong + 0.046 * tipDome) + snarlRipples) * frontMask;

      const alarWing =
        smoothLionBell(absT, 0.19, 0.10) * smoothLionBell(ny, -0.12, 0.09) * frontMask;
      z += alarWing * 0.018;
      x += signT * alarWing * 0.010;
    }

    // 5. Continuous sculpted upper muzzle, whisker cushion, philtrum cleft & roaring upper lip arch
    const muzzleBody =
      smoothLionBell(absT, 0, 0.62) * smoothLionBell(ny, -0.28, 0.24) * frontMask;
    const muzzleWidth =
      smoothLionBell(absT, 0.34, 0.25) * smoothLionBell(ny, -0.26, 0.18) * frontMask;
    const whiskerGrooves =
      Math.cos((ny + 0.26) * 105) *
      0.0022 *
      smoothLionBell(absT, 0.24, 0.17) *
      smoothLionBell(ny, -0.26, 0.11) *
      frontMask;
    const philtrumCleft =
      smoothLionBell(absT, 0, 0.12) * smoothLionBell(ny, -0.23, 0.12) * frontMask;

    z += muzzleBody * 0.068 + whiskerGrooves - philtrumCleft * 0.020;
    x += signT * muzzleWidth * 0.022;

    // Upper lip arch tucking cleanly open for the roaring mouth & fangs
    if (ny < -0.32) {
      const lipArch =
        smoothLionBell(absT, 0, 0.44) * smoothLionBell(ny, -0.52, 0.20) * frontMask;
      y += lipArch * 0.026;
      z -= lipArch * 0.024;
    }
  }

  return out.set(x, y, z);
}

function buildSculptedLionFaceGeometryPack() {
  const lionHeadGeo = buildDeformedSphereGeo(76, 56, evalLionHeadPoint);

  // Sculpted U-shaped feline lower mandible (chin symphysis + curved rami)
  const lionLowerJawGeo = createEllipticCurveLimbGeo(
    [
      new THREE.Vector3(-0.104, -0.088, 0.048),
      new THREE.Vector3(-0.080, -0.128, 0.145),
      new THREE.Vector3(-0.044, -0.141, 0.214),
      new THREE.Vector3(0.0, -0.144, 0.230),
      new THREE.Vector3(0.044, -0.141, 0.214),
      new THREE.Vector3(0.080, -0.128, 0.145),
      new THREE.Vector3(0.104, -0.088, 0.048),
    ],
    [0.028, 0.032, 0.038, 0.042, 0.038, 0.032, 0.028],
    [0.024, 0.026, 0.026, 0.025, 0.026, 0.026, 0.024],
    34,
    14,
  );

  // Dark oral throat dome + sculpted upper & lower gum arches
  const lionOralDomeGeo = new THREE.SphereGeometry(0.068, 16, 12);
  lionOralDomeGeo.scale(1.06, 0.62, 0.96);

  const lionUpperGumGeo = createEllipticCurveLimbGeo(
    [
      new THREE.Vector3(-0.066, -0.078, 0.165),
      new THREE.Vector3(-0.050, -0.070, 0.232),
      new THREE.Vector3(0.0, -0.067, 0.244),
      new THREE.Vector3(0.050, -0.070, 0.232),
      new THREE.Vector3(0.066, -0.078, 0.165),
    ],
    [0.011, 0.012, 0.011, 0.012, 0.011],
    [0.010, 0.011, 0.010, 0.011, 0.010],
    22,
    8,
  );

  const lionLowerGumGeo = createEllipticCurveLimbGeo(
    [
      new THREE.Vector3(-0.056, -0.116, 0.165),
      new THREE.Vector3(-0.044, -0.124, 0.222),
      new THREE.Vector3(0.0, -0.126, 0.233),
      new THREE.Vector3(0.044, -0.124, 0.222),
      new THREE.Vector3(0.056, -0.116, 0.165),
    ],
    [0.010, 0.011, 0.010, 0.011, 0.010],
    [0.009, 0.010, 0.009, 0.010, 0.009],
    22,
    8,
  );

  // Broad, slightly grooved feline tongue resting inside the lower mandible
  const lionTongueGeo = createEllipticCurveLimbGeo(
    [
      new THREE.Vector3(0, 0.002, -0.025),
      new THREE.Vector3(0, 0.008, 0.018),
      new THREE.Vector3(0, -0.002, 0.048),
      new THREE.Vector3(0, -0.018, 0.066),
    ],
    [0.026, 0.031, 0.026, 0.013],
    [0.011, 0.011, 0.009, 0.005],
    14,
    12,
  );

  // Sculpted triangular-pentagonal feline rhinarium nose pad
  const lionNosePadGeo = buildDeformedSphereGeo(26, 18, (theta, phi, out) => {
    const sinPhi = Math.sin(phi);
    const ny = Math.cos(phi);
    const nx = sinPhi * Math.sin(theta);
    const nz = sinPhi * Math.cos(theta);

    const upperWidth = 0.022 + 0.020 * THREE.MathUtils.smoothstep(ny, -0.85, 0.45);
    const x = nx * upperWidth;
    const y = ny * 0.023 + 0.002 * Math.cos(nx * Math.PI * 0.8);
    let z = nz > 0 ? Math.pow(nz, 0.76) * 0.021 : nz * 0.018;

    if (nz > 0) {
      const philtrum = smoothLionBell(nx, 0, 0.24) * smoothLionBell(ny, -0.42, 0.58);
      const nostrilRecess =
        smoothLionBell(Math.abs(nx), 0.56, 0.26) * smoothLionBell(ny, -0.08, 0.34);
      z -= (philtrum * 0.0035 + nostrilRecess * 0.0055) * nz;
    }
    out.set(x, y, z);
  });

  // Cupped rounded-triangular lion ears (outer marble pinna + recessed turquoise concha)
  const makeCuppedEar = (sx: number, isInner: boolean) =>
    buildDeformedSphereGeo(22, 16, (theta, phi, out) => {
      const sinPhi = Math.sin(phi);
      const ny = Math.cos(phi);
      const nx = sinPhi * Math.sin(theta);
      const nz = sinPhi * Math.cos(theta);

      const tUp = THREE.MathUtils.clamp((ny + 1) * 0.5, 0, 1);
      const baseScale = isInner ? 0.58 : 1.0;
      const widthEnv =
        0.052 *
        baseScale *
        (0.72 + 0.36 * Math.sin(tUp * Math.PI * 0.82)) *
        (1 - 0.32 * Math.pow(tUp, 2.2));
      const x = nx * widthEnv + sx * (isInner ? 0.002 : 0);
      const y = (ny + 0.60) * 0.048 * (isInner ? 0.66 : 1.0);

      const tDepth = (isInner ? 0.009 : 0.017) * (0.45 + 0.55 * (1 - tUp * 0.55));
      const cupZ = -0.016 * (1 - nx * nx * 0.90) * Math.sin(tUp * Math.PI * 0.88);
      let z = nz * tDepth + cupZ;
      if (!isInner && nz > 0) {
        const hollow = smoothLionBell(nx, 0, 0.72) * smoothLionBell(tUp, 0.46, 0.40);
        z -= hollow * 0.008 * nz;
      }
      if (isInner) {
        z += 0.009;
      }
      out.set(x, y, z);
    });

  const lionEarOuterLeftGeo = makeCuppedEar(-1, false);
  const lionEarOuterRightGeo = makeCuppedEar(1, false);
  const lionEarInnerLeftGeo = makeCuppedEar(-1, true);
  const lionEarInnerRightGeo = makeCuppedEar(1, true);

  // Swept turquoise brow flame scrolls seated flush along the sculpted supraorbital ridge
  const sampleHeadOffset = (theta: number, nyVal: number, normalOffset: number) => {
    const phi = Math.acos(THREE.MathUtils.clamp(nyVal, -0.99, 0.99));
    const pt = evalLionHeadPoint(theta, phi, new THREE.Vector3());
    const dir = pt.clone().normalize();
    return pt.addScaledVector(dir, normalOffset);
  };

  const makeBrowScroll = (sx: number) => {
    const pts = [
      sampleHeadOffset(sx * 0.14, 0.245, 0.005),
      sampleHeadOffset(sx * 0.30, 0.320, 0.008),
      sampleHeadOffset(sx * 0.48, 0.348, 0.009),
      sampleHeadOffset(sx * 0.66, 0.312, 0.008),
      sampleHeadOffset(sx * 0.78, 0.245, 0.007),
      sampleHeadOffset(sx * 0.70, 0.285, 0.010),
    ];
    return createVariableRadiusCurveLimbGeo(
      pts,
      [0.009, 0.013, 0.014, 0.012, 0.009, 0.005],
      22,
      10,
    );
  };
  const lionBrowScrollLeftGeo = makeBrowScroll(-1);
  const lionBrowScrollRightGeo = makeBrowScroll(1);

  // Sculpted upper & lower eyelid folds hugging each eyeball inside the orbital socket
  const makeEyelidUpper = (sx: number) =>
    createEllipticCurveLimbGeo(
      [
        new THREE.Vector3(sx * 0.056, 0.022, 0.180),
        new THREE.Vector3(sx * 0.072, 0.044, 0.193),
        new THREE.Vector3(sx * 0.092, 0.048, 0.192),
        new THREE.Vector3(sx * 0.114, 0.032, 0.175),
      ],
      [0.0045, 0.0075, 0.0075, 0.0045],
      [0.0040, 0.0060, 0.0060, 0.0040],
      16,
      8,
    );
  const makeEyelidLower = (sx: number) =>
    createEllipticCurveLimbGeo(
      [
        new THREE.Vector3(sx * 0.056, 0.020, 0.180),
        new THREE.Vector3(sx * 0.074, 0.006, 0.192),
        new THREE.Vector3(sx * 0.094, 0.008, 0.190),
        new THREE.Vector3(sx * 0.114, 0.028, 0.175),
      ],
      [0.0040, 0.0065, 0.0065, 0.0040],
      [0.0035, 0.0050, 0.0050, 0.0035],
      16,
      8,
    );

  const lionEyelidUpperLeftGeo = makeEyelidUpper(-1);
  const lionEyelidUpperRightGeo = makeEyelidUpper(1);
  const lionEyelidLowerLeftGeo = makeEyelidLower(-1);
  const lionEyelidLowerRightGeo = makeEyelidLower(1);

  const makeEyelashUpper = (sx: number) =>
    createEllipticCurveLimbGeo(
      [
        new THREE.Vector3(sx * 0.057, 0.021, 0.182),
        new THREE.Vector3(sx * 0.072, 0.039, 0.195),
        new THREE.Vector3(sx * 0.092, 0.043, 0.194),
        new THREE.Vector3(sx * 0.113, 0.030, 0.177),
      ],
      [0.0022, 0.0036, 0.0036, 0.0022],
      [0.0020, 0.0030, 0.0030, 0.0020],
      16,
      8,
    );
  const lionEyelashUpperLeftGeo = makeEyelashUpper(-1);
  const lionEyelashUpperRightGeo = makeEyelashUpper(1);

  const lionEyeSphereGeo = new THREE.SphereGeometry(0.029, 20, 16);
  lionEyeSphereGeo.rotateY(-Math.PI * 0.5);
  lionEyeSphereGeo.scale(1.04, 0.96, 0.92);

  // Curved anatomical upper & lower ivory canine fangs + front incisor tooth (explicit Z upHint keeps outward normals positive)
  const fangUpHint = new THREE.Vector3(0, 0, 1);
  const makeUpperFang = (sx: number) =>
    createEllipticCurveLimbGeo(
      [
        new THREE.Vector3(sx * 0.052, -0.064, 0.230),
        new THREE.Vector3(sx * 0.052, -0.084, 0.234),
        new THREE.Vector3(sx * 0.049, -0.106, 0.232),
      ],
      [0.0110, 0.0072, 0.0018],
      [0.0110, 0.0072, 0.0018],
      12,
      8,
      fangUpHint,
    );
  const makeLowerFang = (sx: number) =>
    createEllipticCurveLimbGeo(
      [
        new THREE.Vector3(sx * 0.044, -0.126, 0.220),
        new THREE.Vector3(sx * 0.043, -0.108, 0.224),
        new THREE.Vector3(sx * 0.041, -0.092, 0.222),
      ],
      [0.0092, 0.0058, 0.0016],
      [0.0092, 0.0058, 0.0016],
      12,
      8,
      fangUpHint,
    );

  const lionUpperFangLeftGeo = makeUpperFang(-1);
  const lionUpperFangRightGeo = makeUpperFang(1);
  const lionLowerFangLeftGeo = makeLowerFang(-1);
  const lionLowerFangRightGeo = makeLowerFang(1);

  const lionIncisorGeo = new THREE.ConeGeometry(0.0055, 0.016, 6);
  lionIncisorGeo.scale(1.15, 1.0, 0.72);

  return {
    lionHeadGeo,
    lionLowerJawGeo,
    lionOralDomeGeo,
    lionUpperGumGeo,
    lionLowerGumGeo,
    lionTongueGeo,
    lionNosePadGeo,
    lionEarOuterLeftGeo,
    lionEarOuterRightGeo,
    lionEarInnerLeftGeo,
    lionEarInnerRightGeo,
    lionBrowScrollLeftGeo,
    lionBrowScrollRightGeo,
    lionEyelidUpperLeftGeo,
    lionEyelidUpperRightGeo,
    lionEyelidLowerLeftGeo,
    lionEyelidLowerRightGeo,
    lionEyelashUpperLeftGeo,
    lionEyelashUpperRightGeo,
    lionEyeSphereGeo,
    lionUpperFangLeftGeo,
    lionUpperFangRightGeo,
    lionLowerFangLeftGeo,
    lionLowerFangRightGeo,
    lionIncisorGeo,
  };
}

export function getBoudhaGateSharedCache(): BoudhaGateSharedCache {
  if (cachedBoudhaGateGeos) return cachedBoudhaGateGeos;

  const lionTorsoPts = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.285, 0.045),
    new THREE.Vector2(0.305, 0.17),
    new THREE.Vector2(0.225, 0.34),
    new THREE.Vector2(0.205, 0.45),
    new THREE.Vector2(0.275, 0.62),
    new THREE.Vector2(0.245, 0.74),
    new THREE.Vector2(0.175, 0.83),
    new THREE.Vector2(0.145, 0.90),
    new THREE.Vector2(0.005, 0.93),
  ];
  const lionTorsoGeo = weldLatheSeamNormals(new THREE.LatheGeometry(lionTorsoPts, 20), 20);

  // Anatomical muscular bowed feline forelimbs (shoulder -> bowed forearm -> tapered wrist -> paw)
  const makeLionForeleg = (sx: number) =>
    createVariableRadiusCurveLimbGeo(
      [
        new THREE.Vector3(sx * 0.14, 0.56, 0.08),
        new THREE.Vector3(sx * 0.21, 0.45, 0.17),
        new THREE.Vector3(sx * 0.225, 0.30, 0.215),
        new THREE.Vector3(sx * 0.205, 0.16, 0.245),
        new THREE.Vector3(sx * 0.190, 0.065, 0.275),
        new THREE.Vector3(sx * 0.192, 0.028, 0.305),
      ],
      [0.092, 0.086, 0.075, 0.062, 0.056, 0.068],
      22,
      12,
    );
  const lionForelegLeftGeo = makeLionForeleg(-1);
  const lionForelegRightGeo = makeLionForeleg(1);

  const lionSpiralCurlGeo = new THREE.TorusGeometry(0.036, 0.017, 8, 14);
  const lionPawClawGeo = new THREE.ConeGeometry(0.016, 0.048, 7);
  lionPawClawGeo.rotateX(Math.PI * 0.46);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.14, -0.22),
    new THREE.Vector3(0, 0.24, -0.44),
    new THREE.Vector3(0.05, 0.56, -0.48),
    new THREE.Vector3(0.0, 0.85, -0.34),
    new THREE.Vector3(0.0, 0.97, -0.26),
  ]);
  const lionTailGeo = new THREE.TubeGeometry(tailCurve, 18, 0.036, 8, false);

  const lionBellGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.004, 0.0),
        new THREE.Vector2(0.044, 0.008),
        new THREE.Vector2(0.034, 0.026),
        new THREE.Vector2(0.030, 0.052),
        new THREE.Vector2(0.018, 0.068),
        new THREE.Vector2(0.004, 0.074),
      ],
      14,
    ),
    14,
  );

  const lionFacialPack = buildSculptedLionFaceGeometryPack();
  const {
    lionHeadGeo,
    lionLowerJawGeo,
    lionOralDomeGeo,
    lionUpperGumGeo,
    lionLowerGumGeo,
    lionTongueGeo,
    lionNosePadGeo,
    lionEarOuterLeftGeo,
    lionEarOuterRightGeo,
    lionEarInnerLeftGeo,
    lionEarInnerRightGeo,
    lionBrowScrollLeftGeo,
    lionBrowScrollRightGeo,
    lionEyelidUpperLeftGeo,
    lionEyelidUpperRightGeo,
    lionEyelidLowerLeftGeo,
    lionEyelidLowerRightGeo,
    lionEyelashUpperLeftGeo,
    lionEyelashUpperRightGeo,
    lionEyeSphereGeo,
    lionUpperFangLeftGeo,
    lionUpperFangRightGeo,
    lionLowerFangLeftGeo,
    lionLowerFangRightGeo,
    lionIncisorGeo,
  } = lionFacialPack;

  // Smooth sculpted reclining Dharma Deer body (closed organic curves, zero cylinder caps!)
  const deerBodyPts = [
    new THREE.Vector2(0.005, -0.24),
    new THREE.Vector2(0.095, -0.19),
    new THREE.Vector2(0.135, -0.06),
    new THREE.Vector2(0.125, 0.09),
    new THREE.Vector2(0.105, 0.21),
    new THREE.Vector2(0.005, 0.25),
  ];
  const deerBodyGeo = weldLatheSeamNormals(new THREE.LatheGeometry(deerBodyPts, 14), 14);
  const deerNeckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.04, 0.0),
    new THREE.Vector3(-0.04, 0.16, 0.0),
    new THREE.Vector3(-0.09, 0.28, 0.0),
  ]);
  const deerNeckGeo = new THREE.TubeGeometry(deerNeckCurve, 10, 0.052, 8, false);

  const petalGeo = createSculptedLotusPetalGeo(0.11, 0.068, 0.022);
  const flameGeo = createNewariFlameGeo(0.15, 0.058, 0.024);
  const gajurBaseGeo = createPillarKalashGajurGeo();
  const kinkiniBellGeo = createCornerKinkiniBellGeo();

  const lotusDropGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.003, 0.0),
        new THREE.Vector2(0.024, 0.025),
        new THREE.Vector2(0.044, 0.064),
        new THREE.Vector2(0.030, 0.095),
        new THREE.Vector2(0.046, 0.115),
        new THREE.Vector2(0.014, 0.13),
      ],
      12,
    ),
    12,
  );

  // High-resolution 36-segment concave pagoda lantern hood with scalloped lower drip lip
  const lanternHoodGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.032, 0.135),
        new THREE.Vector2(0.078, 0.102),
        new THREE.Vector2(0.148, 0.056),
        new THREE.Vector2(0.222, 0.018),
        new THREE.Vector2(0.254, 0.004),
        new THREE.Vector2(0.250, -0.014),
        new THREE.Vector2(0.226, -0.010),
        new THREE.Vector2(0.155, 0.022),
        new THREE.Vector2(0.035, 0.068),
      ],
      36,
    ),
    36,
  );
  // 6-sided hexagonal translucent Lokta rice-paper lantern shade aligned to corner cage struts
  const lanternGlassGeo = new THREE.CylinderGeometry(0.130, 0.102, 0.226, 6, 1, false);
  const lanternUrnGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.012, 0.0),
        new THREE.Vector2(0.048, 0.018),
        new THREE.Vector2(0.064, 0.054),
        new THREE.Vector2(0.030, 0.094),
        new THREE.Vector2(0.046, 0.118),
        new THREE.Vector2(0.012, 0.136),
      ],
      24,
    ),
    24,
  );
  const lanternLinkGeo = new THREE.TorusGeometry(0.016, 0.0042, 8, 16);
  lanternLinkGeo.scale(0.68, 1.30, 0.68);

  // Smooth 48-segment Boudha/Swayambhu-style Garbha Chaitya dome (zero faceting)
  const chaityaDomePts = new THREE.SplineCurve([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.355, 0.0),
    new THREE.Vector2(0.378, 0.11),
    new THREE.Vector2(0.382, 0.21),
    new THREE.Vector2(0.352, 0.31),
    new THREE.Vector2(0.278, 0.40),
    new THREE.Vector2(0.168, 0.46),
    new THREE.Vector2(0.002, 0.48),
  ]).getPoints(36);
  const chaityaDomeGeo = weldLatheSeamNormals(new THREE.LatheGeometry(chaityaDomePts, 48), 48);

  // Museum-Grade Nepalese Shakyamuni (Gautam Buddha) Double-Lotus Throne & Anatomical Geometries
  const buddhaThroneBaseGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.01, 0.0),
        new THREE.Vector2(0.228, 0.0),
        new THREE.Vector2(0.232, 0.014),
        new THREE.Vector2(0.214, 0.026),
        new THREE.Vector2(0.208, 0.040),
        new THREE.Vector2(0.234, 0.054),
        new THREE.Vector2(0.01, 0.056),
      ],
      32,
    ),
    32,
  );

  const buddhaLotusCoreGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.01, 0.0),
        new THREE.Vector2(0.212, 0.0),
        new THREE.Vector2(0.220, 0.028),
        new THREE.Vector2(0.234, 0.068),
        new THREE.Vector2(0.238, 0.098),
        new THREE.Vector2(0.228, 0.112),
        new THREE.Vector2(0.01, 0.114),
      ],
      32,
    ),
    32,
  );

  // Plump chased Nepalese repousse lotus petal with convex belly, center boss & double-lipped rim
  const buddhaThronePetalGeo = (() => {
    const uSegs = 10;
    const vSegs = 10;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    for (let iv = 0; iv <= vSegs; iv++) {
      const v = iv / vSegs;
      const halfW = Math.sin(Math.pow(v, 0.65) * Math.PI * 0.92) * 0.044;
      const y = v * 0.092;
      const baseCurveZ = Math.sin(v * Math.PI) * 0.012 + (v > 0.72 ? -(v - 0.72) * 0.04 : 0);
      for (let iu = 0; iu <= uSegs; iu++) {
        const u = (iu / uSegs) * 2 - 1; // -1..1 across petal width
        const x = u * halfW;
        // Raised inner teardrop lobe + recessed furrow + rolled outer petal lip
        const absU = Math.abs(u);
        const belly = Math.cos(absU * Math.PI * 0.5) * 0.020 * Math.sin(v * Math.PI);
        const centerBoss = Math.exp(-absU * absU * 7.5) * 0.008 * Math.sin(v * Math.PI);
        const outerLip = absU > 0.76 ? 0.004 * Math.sin(v * Math.PI) : 0;
        const z = baseCurveZ + belly + centerBoss + outerLip;
        positions.push(x, y, z);
        uvs.push(iu / uSegs, v);
      }
    }
    const stride = uSegs + 1;
    for (let iv = 0; iv < vSegs; iv++) {
      for (let iu = 0; iu < uSegs; iu++) {
        const a = iv * stride + iu;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        indices.push(a, b, c, b, d, c);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  })();

  // Padmasana crossed hip/pelvis seat + sculpted crossed thighs
  const buddhaLapGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.01, 0.0),
        new THREE.Vector2(0.188, 0.006),
        new THREE.Vector2(0.182, 0.036),
        new THREE.Vector2(0.145, 0.068),
        new THREE.Vector2(0.105, 0.088),
        new THREE.Vector2(0.01, 0.092),
      ],
      24,
    ),
    24,
  );

  const makeThighGeo = (sx: number) =>
    createVariableRadiusCurveLimbGeo(
      [
        new THREE.Vector3(sx * 0.08, 0.042, 0.00),
        new THREE.Vector3(sx * 0.165, 0.044, 0.045),
        new THREE.Vector3(sx * 0.190, 0.040, 0.082),
        new THREE.Vector3(sx * 0.125, 0.036, 0.102),
        new THREE.Vector3(sx * 0.025, 0.038, 0.088),
      ],
      [0.056, 0.054, 0.048, 0.042, 0.036],
      18,
      12,
    );
  const buddhaThighRightGeo = makeThighGeo(-1);
  const buddhaThighLeftGeo = makeThighGeo(1);

  // Flowing pleated robe fan laid gracefully onto the lotus cushion between crossed knees
  const buddhaRobeDrapeGeo = (() => {
    const uSegs = 14;
    const vSegs = 8;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    for (let iv = 0; iv <= vSegs; iv++) {
      const v = iv / vSegs; // 0 = inner lap, 1 = fanned lower hem
      const halfW = THREE.MathUtils.lerp(0.065, 0.108, Math.pow(v, 0.85));
      const y = 0.036 - v * 0.028;
      const z = 0.090 + v * 0.062;
      for (let iu = 0; iu <= uSegs; iu++) {
        const u = (iu / uSegs) * 2 - 1;
        const x = u * halfW;
        const pleat = Math.cos(u * Math.PI * 5.0) * 0.0045 * v;
        positions.push(x, y + pleat, z + Math.cos(u * Math.PI * 0.5) * 0.012);
        uvs.push(iu / uSegs, v);
      }
    }
    const stride = uSegs + 1;
    for (let iv = 0; iv < vSegs; iv++) {
      for (let iu = 0; iu < uSegs; iu++) {
        const a = iv * stride + iu;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  })();

  // Graceful broad-shouldered torso tapering to trim monastic waist & slender neck
  const buddhaTorsoProfile: Array<[number, number]> = [
    [0.01, 0.0],
    [0.114, 0.012],
    [0.086, 0.085],
    [0.096, 0.155],
    [0.122, 0.228],
    [0.116, 0.268],
    [0.054, 0.298],
    [0.040, 0.318],
    [0.038, 0.354],
    [0.01, 0.362],
  ];
  const sampleTorsoR = (ty: number): number => {
    for (let k = 0; k < buddhaTorsoProfile.length - 1; k++) {
      const [r0, y0] = buddhaTorsoProfile[k];
      const [r1, y1] = buddhaTorsoProfile[k + 1];
      if (ty >= y0 && ty <= y1 && y1 > y0) {
        return THREE.MathUtils.lerp(r0, r1, (ty - y0) / (y1 - y0));
      }
    }
    return 0.098;
  };
  const buddhaTorsoGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      buddhaTorsoProfile.map(([r, y]) => new THREE.Vector2(r, y)),
      32,
    ),
    32,
  );

  // Contour-hugging lower-chest monastic wrap (Antaravasaka) with pleated horizontal folds (zero torso clipping!)
  const buddhaAntaravasakaGeo = (() => {
    const rSegs = 32;
    const hSegs = 12;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    for (let ih = 0; ih <= hSegs; ih++) {
      const v = ih / hSegs;
      const y = THREE.MathUtils.lerp(0.128, 0.216, v);
      const baseR = sampleTorsoR(y);
      const foldRipple = Math.sin(v * Math.PI * 5.0) * 0.0022 * Math.sin(v * Math.PI);
      const r = baseR + 0.0032 + foldRipple;
      for (let ir = 0; ir <= rSegs; ir++) {
        const u = ir / rSegs;
        const theta = u * Math.PI * 2;
        positions.push(Math.sin(theta) * r * 1.06, y, Math.cos(theta) * r * 0.82);
        uvs.push(u, v);
      }
    }
    const stride = rSegs + 1;
    for (let ih = 0; ih < hSegs; ih++) {
      for (let ir = 0; ir < rSegs; ir++) {
        const a = ih * stride + ir;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        indices.push(a, b, c, b, d, c);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  })();

  // Engraved darker-gold Sanghati robe border hugging torso from back-left collar over left shoulder diagonally to lap
  const torsoSurfPt = (theta: number, y: number, offset = 0.007) => {
    const r = sampleTorsoR(y) + offset;
    return new THREE.Vector3(Math.sin(theta) * r * 1.06, y, Math.cos(theta) * r * 0.82);
  };
  const buddhaSanghatiTrimGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      torsoSurfPt(2.85, 0.292, 0.002),
      torsoSurfPt(2.15, 0.292, 0.004),
      torsoSurfPt(1.52, 0.286, 0.005),
      torsoSurfPt(0.96, 0.266, 0.005),
      torsoSurfPt(0.64, 0.222, 0.005),
      torsoSurfPt(0.46, 0.155, 0.005),
      torsoSurfPt(0.34, 0.075, 0.005),
    ]),
    28,
    0.0052,
    8,
    false,
  );

  // Subtle chased robe border resting cleanly over the outer right shoulder curve
  const buddhaRightShoulderTrimGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      torsoSurfPt(-2.30, 0.282, 0.002),
      new THREE.Vector3(-0.106, 0.266, -0.008),
      new THREE.Vector3(-0.144, 0.224, 0.005),
      new THREE.Vector3(-0.146, 0.184, 0.014),
    ]),
    14,
    0.0048,
    8,
    false,
  );

  // Sculpted left-shoulder Uttarasanga robe mantle tapering cleanly inside collar & into bicep cuff (zero cut rims!)
  const buddhaLeftMantleGeo = createVariableRadiusCurveLimbGeo(
    [
      new THREE.Vector3(0.064, 0.278, -0.024),
      new THREE.Vector3(0.104, 0.264, -0.006),
      new THREE.Vector3(0.138, 0.228, 0.006),
      new THREE.Vector3(0.150, 0.172, 0.014),
      new THREE.Vector3(0.152, 0.156, 0.016),
    ],
    [0.004, 0.034, 0.040, 0.038, 0.004],
    18,
    14,
  );

  // Engraved darker-gold robe hem curves resting gracefully over crossed ankles/shins
  const makeAnkleTrimGeo = (sx: number) =>
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.025, 0.056, 0.088),
        new THREE.Vector3(sx * 0.072, 0.068, 0.095),
        new THREE.Vector3(sx * 0.104, 0.056, 0.114),
        new THREE.Vector3(sx * 0.118, 0.032, 0.110),
      ]),
      14,
      0.0062,
      7,
      false,
    );
  const buddhaAnkleTrimRightGeo = makeAnkleTrimGeo(-1);
  const buddhaAnkleTrimLeftGeo = makeAnkleTrimGeo(1);

  // Right arm (x < 0, viewer's left): tapers cleanly inside torso shoulder & sweeps down onto right knee
  const buddhaArmRightGeo = createVariableRadiusCurveLimbGeo(
    [
      new THREE.Vector3(-0.072, 0.228, 0.002),
      new THREE.Vector3(-0.114, 0.236, 0.004),
      new THREE.Vector3(-0.144, 0.212, 0.008),
      new THREE.Vector3(-0.155, 0.145, 0.032),
      new THREE.Vector3(-0.148, 0.068, 0.088),
      new THREE.Vector3(-0.138, 0.022, 0.130),
    ],
    [0.004, 0.036, 0.034, 0.030, 0.025, 0.018],
    24,
    14,
  );

  // Left arm (x > 0, viewer's right): tapers cleanly inside torso shoulder & cradles Patra alms bowl in lap
  const buddhaArmLeftGeo = createVariableRadiusCurveLimbGeo(
    [
      new THREE.Vector3(0.072, 0.228, 0.002),
      new THREE.Vector3(0.114, 0.236, 0.004),
      new THREE.Vector3(0.144, 0.212, 0.008),
      new THREE.Vector3(0.156, 0.136, 0.020),
      new THREE.Vector3(0.118, 0.064, 0.066),
      new THREE.Vector3(0.042, 0.046, 0.098),
    ],
    [0.004, 0.038, 0.036, 0.033, 0.025, 0.019],
    24,
    14,
  );

  const buddhaPatraGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.004, 0.0),
        new THREE.Vector2(0.022, 0.004),
        new THREE.Vector2(0.043, 0.022),
        new THREE.Vector2(0.041, 0.040),
        new THREE.Vector2(0.034, 0.045),
        new THREE.Vector2(0.031, 0.022),
        new THREE.Vector2(0.004, 0.008),
      ],
      20,
    ),
    20,
  );

  // Custom sculpted Nepali Buddha Head with smooth oval jaw taper, brow arch, straight nose, lip contour & aligned face UVs
  const buddhaHeadGeo = (() => {
    const geo = new THREE.SphereGeometry(0.082, 36, 28);
    const pos = geo.getAttribute('position');
    const uv = geo.getAttribute('uv');
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i) * 0.88;
      const y = pos.getY(i) * 1.13;
      let z = pos.getZ(i) * 0.90;

      // Gentle Nepali oval jaw/chin taper
      if (y < -0.014) {
        const jt = Math.min(1, (-y - 0.014) / 0.076);
        x *= 1 - 0.21 * jt * jt;
        z += 0.004 * jt * (z > 0 ? 1 : 0);
      }

      // Front facial anatomical sculpting (subtle orbital hollows, brow shelf, crisp straight nose, soft lips)
      if (z > 0.01) {
        const nxAbs = Math.abs(x);
        // Subtle brow shelf
        if (y > 0.004 && y < 0.024 && nxAbs > 0.008 && nxAbs < 0.044) {
          const bt = Math.sin(((y - 0.004) / 0.020) * Math.PI) * Math.cos(((nxAbs - 0.024) / 0.020) * Math.PI * 0.5);
          z += Math.max(0, bt) * 0.0045;
        }
        // Gentle orbital eye hollow under brow
        if (y > -0.010 && y < 0.008 && nxAbs > 0.012 && nxAbs < 0.042) {
          const et = Math.sin(((y + 0.010) / 0.018) * Math.PI) * Math.sin(((nxAbs - 0.012) / 0.030) * Math.PI);
          z -= Math.max(0, et) * 0.0028;
        }
        // Refined straight narrow nose bridge, crisp tip & subtle nostril alae
        if (nxAbs < 0.015 && y > -0.028 && y < 0.014) {
          const wx = Math.cos((nxAbs / 0.015) * Math.PI * 0.5);
          const wy = (0.014 - y) / 0.042;
          const tipDrop = y < -0.017 ? Math.cos(((-0.017 - y) / 0.011) * Math.PI * 0.5) : 1.0;
          z += wx * (0.005 + 0.013 * Math.pow(wy, 0.76)) * tipDrop;
        }
        // Subtle pursed bow-lip fullness
        if (nxAbs < 0.019 && y > -0.048 && y < -0.031) {
          const lx = Math.cos((nxAbs / 0.019) * Math.PI * 0.5);
          const ly = Math.sin(((y + 0.048) / 0.017) * Math.PI);
          z += lx * ly * 0.0042;
        }
      }

      pos.setXYZ(i, x, y, z);

      // Front-projected face UV aligned cleanly with buddhaFaceTex (512x512)
      if (z > 0.004) {
        const u = THREE.MathUtils.clamp(0.5 + x / 0.165, 0.02, 0.98);
        const v = THREE.MathUtils.clamp(0.50 + y / 0.195, 0.02, 0.98);
        uv.setXY(i, u, v);
      } else {
        uv.setXY(i, 0.06, 0.90);
      }
    }
    pos.needsUpdate = true;
    uv.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  })();

  // Dark blue-black hair dome cleanly enveloping crown, forehead arch, back & sides with zero scalp poke-through
  const buddhaHairCapGeo = new THREE.SphereGeometry(0.086, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.48);
  buddhaHairCapGeo.scale(0.92, 1.04, 0.98);

  // Slender sculpted Nepali ear pinna with carved profile & long graceful earlobe reaching toward shoulders
  const buddhaEarGeo = (() => {
    const s = new THREE.Shape();
    s.moveTo(0.0, 0.028);
    s.quadraticCurveTo(0.010, 0.030, 0.013, 0.014);
    s.quadraticCurveTo(0.011, -0.008, 0.007, -0.024);
    s.quadraticCurveTo(0.008, -0.052, 0.005, -0.074);
    s.quadraticCurveTo(0.001, -0.080, -0.003, -0.072);
    s.quadraticCurveTo(-0.004, -0.040, -0.002, 0.0);
    s.closePath();
    const gEar = new THREE.ExtrudeGeometry(s, {
      depth: 0.007,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.0024,
      bevelThickness: 0.0024,
    });
    gEar.translate(0, 0, -0.0035);
    gEar.computeVertexNormals();
    return gEar;
  })();

  // Tight plump snail-shell curl sphere packed edge-to-edge without gaps
  const buddhaCurlGeo = new THREE.SphereGeometry(0.0086, 8, 7);
  buddhaCurlGeo.scale(1.0, 1.0, 0.92);
  // Taller pointed Ushnisha dome matching Nepalese Shakyamuni reference
  const buddhaUshnishaGeo = new THREE.SphereGeometry(0.031, 14, 12);
  buddhaUshnishaGeo.scale(0.96, 1.18, 0.96);

  const buddhaCrestGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.002, 0.0),
        new THREE.Vector2(0.011, 0.005),
        new THREE.Vector2(0.009, 0.015),
        new THREE.Vector2(0.004, 0.025),
        new THREE.Vector2(0.001, 0.032),
      ],
      12,
    ),
    12,
  );

  const makeScrollGeo = (sx: number) =>
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.45, 0.24, 0.0),
        new THREE.Vector3(sx * 0.64, 0.21, 0.01),
        new THREE.Vector3(sx * 0.86, 0.34, 0.015),
        new THREE.Vector3(sx * 0.96, 0.56, 0.01),
        new THREE.Vector3(sx * 0.80, 0.72, 0.008),
        new THREE.Vector3(sx * 0.62, 0.64, 0.012),
        new THREE.Vector3(sx * 0.69, 0.52, 0.015),
      ]),
      22,
      0.022,
      7,
      false,
    );
  const toranaScrollRightGeo = makeScrollGeo(1);
  const toranaScrollLeftGeo = makeScrollGeo(-1);

  // Turned Newari Ankhi-Jhya window colonnette & carved bracket geometries
  const winColonnetteGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.005, 0.0),
        new THREE.Vector2(0.056, 0.0),
        new THREE.Vector2(0.056, 0.065),
        new THREE.Vector2(0.040, 0.095),
        new THREE.Vector2(0.034, 0.24),
        new THREE.Vector2(0.052, 0.36),
        new THREE.Vector2(0.034, 0.50),
        new THREE.Vector2(0.054, 0.64),
        new THREE.Vector2(0.033, 0.80),
        new THREE.Vector2(0.042, 0.94),
        new THREE.Vector2(0.062, 1.00),
        new THREE.Vector2(0.062, 1.06),
        new THREE.Vector2(0.005, 1.06),
      ],
      14,
    ),
    14,
  );

  const earShape = new THREE.Shape();
  earShape.moveTo(0.0, 0.0);
  earShape.lineTo(0.14, 0.04);
  earShape.quadraticCurveTo(0.20, 0.14, 0.13, 0.24);
  earShape.quadraticCurveTo(0.08, 0.31, 0.18, 0.34);
  earShape.lineTo(0.0, 0.30);
  earShape.closePath();
  const winEarBracketGeo = new THREE.ExtrudeGeometry(earShape, {
    depth: 0.072,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.010,
    bevelThickness: 0.010,
  });
  winEarBracketGeo.translate(0, 0, -0.036);
  winEarBracketGeo.computeVertexNormals();

  const crestShape = new THREE.Shape();
  crestShape.moveTo(-0.34, 0.0);
  crestShape.quadraticCurveTo(-0.22, 0.11, -0.10, 0.06);
  crestShape.quadraticCurveTo(0.0, 0.16, 0.10, 0.06);
  crestShape.quadraticCurveTo(0.22, 0.11, 0.34, 0.0);
  crestShape.closePath();
  const winCrestScrollGeo = new THREE.ExtrudeGeometry(crestShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.008,
    bevelThickness: 0.008,
  });
  winCrestScrollGeo.translate(0, 0, -0.018);
  winCrestScrollGeo.computeVertexNormals();

  // 44-segment hand-hammered Tibetan singing bowl profile with engraved rim band & lotus-boss belly
  const singingBowlGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.004, 0.0),
        new THREE.Vector2(0.45, 0.0),
        new THREE.Vector2(0.55, 0.055),
        new THREE.Vector2(0.75, 0.175),
        new THREE.Vector2(0.91, 0.355),
        new THREE.Vector2(0.985, 0.565),
        new THREE.Vector2(0.972, 0.610), // subtle engraved rim groove
        new THREE.Vector2(1.002, 0.648), // thickened rolled lip shoulder
        new THREE.Vector2(0.978, 0.682),
        new THREE.Vector2(0.928, 0.674),
        new THREE.Vector2(0.892, 0.562),
        new THREE.Vector2(0.812, 0.355),
        new THREE.Vector2(0.645, 0.185),
        new THREE.Vector2(0.425, 0.092),
        new THREE.Vector2(0.18, 0.082),
        new THREE.Vector2(0.004, 0.092), // gentle raised center belly inside bowl
      ],
      44,
    ),
    44,
  );

  // Split 2-piece singing bowl striker: turned rosewood handle + rubbed suede head
  const strikerWoodHandleGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.004, 0.0),
        new THREE.Vector2(0.014, 0.006),
        new THREE.Vector2(0.018, 0.022), // pommel bead
        new THREE.Vector2(0.011, 0.036),
        new THREE.Vector2(0.012, 0.115),
        new THREE.Vector2(0.016, 0.132), // grip ring
        new THREE.Vector2(0.013, 0.148),
        new THREE.Vector2(0.015, 0.188),
        new THREE.Vector2(0.004, 0.192),
      ],
      22,
    ),
    22,
  );
  const strikerSuedeWrapGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.004, 0.182),
        new THREE.Vector2(0.023, 0.192),
        new THREE.Vector2(0.030, 0.228),
        new THREE.Vector2(0.031, 0.268),
        new THREE.Vector2(0.022, 0.288),
        new THREE.Vector2(0.004, 0.294),
      ],
      24,
    ),
    24,
  );

  // High-resolution 48-segment Tibetan Choeme butter-lamp goblet with stepped lotus foot,
  // carved central kalasha knop, flared chalice bowl, thick rolled lip, and deep inner oil cavity
  const choemeOuterPts = new THREE.SplineCurve([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.064, 0.0),
    new THREE.Vector2(0.066, 0.005),
    new THREE.Vector2(0.060, 0.011),
    new THREE.Vector2(0.056, 0.018),
    new THREE.Vector2(0.044, 0.029),
    new THREE.Vector2(0.022, 0.044),
    new THREE.Vector2(0.016, 0.055),
    new THREE.Vector2(0.032, 0.078), // carved central baluster knop
    new THREE.Vector2(0.016, 0.102),
    new THREE.Vector2(0.022, 0.114),
    new THREE.Vector2(0.048, 0.130),
    new THREE.Vector2(0.072, 0.150),
    new THREE.Vector2(0.080, 0.168),
    new THREE.Vector2(0.082, 0.176), // rolled outer rim bead
    new THREE.Vector2(0.074, 0.180),
    new THREE.Vector2(0.066, 0.175),
    new THREE.Vector2(0.063, 0.158),
    new THREE.Vector2(0.053, 0.140),
    new THREE.Vector2(0.036, 0.129),
    new THREE.Vector2(0.002, 0.125),
  ]).getPoints(54);
  const choemeLampGeo = weldLatheSeamNormals(new THREE.LatheGeometry(choemeOuterPts, 48), 48);

  const choemeSaucerPts = new THREE.SplineCurve([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.076, 0.0),
    new THREE.Vector2(0.090, 0.007),
    new THREE.Vector2(0.095, 0.015),
    new THREE.Vector2(0.091, 0.018),
    new THREE.Vector2(0.078, 0.010),
    new THREE.Vector2(0.066, 0.006),
    new THREE.Vector2(0.002, 0.005),
  ]).getPoints(20);
  const choemeSaucerGeo = weldLatheSeamNormals(new THREE.LatheGeometry(choemeSaucerPts, 40), 40);

  // Authentic Tibetan Ghanta ritual bell skirt (flared mouth, relief bands & hollow cavity)
  const ghantaBellGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.054, 0.008),
        new THREE.Vector2(0.058, 0.0),
        new THREE.Vector2(0.068, 0.0),
        new THREE.Vector2(0.070, 0.012),
        new THREE.Vector2(0.058, 0.022),
        new THREE.Vector2(0.051, 0.046),
        new THREE.Vector2(0.054, 0.052), // horizontal relief cord
        new THREE.Vector2(0.047, 0.060),
        new THREE.Vector2(0.042, 0.088),
        new THREE.Vector2(0.045, 0.094),
        new THREE.Vector2(0.032, 0.108),
        new THREE.Vector2(0.014, 0.118),
        new THREE.Vector2(0.004, 0.120),
        new THREE.Vector2(0.004, 0.096), // inner hollow bell ceiling
        new THREE.Vector2(0.034, 0.082),
        new THREE.Vector2(0.046, 0.045),
        new THREE.Vector2(0.054, 0.008),
      ],
      36,
    ),
    36,
  );

  // Turned Rosewood Table Prayer Wheel Baluster Handle
  const wheelHandleGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.004, 0.0),
        new THREE.Vector2(0.022, 0.006),
        new THREE.Vector2(0.015, 0.024),
        new THREE.Vector2(0.021, 0.068), // ergonomic hand swell
        new THREE.Vector2(0.013, 0.114),
        new THREE.Vector2(0.018, 0.132), // upper neck collar
        new THREE.Vector2(0.010, 0.144),
        new THREE.Vector2(0.004, 0.146),
      ],
      24,
    ),
    24,
  );

  // Teardrop hammered bronze counterweight for prayer wheel chain
  const wheelCounterweightGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.002, -0.022),
        new THREE.Vector2(0.013, -0.012),
        new THREE.Vector2(0.015, 0.0),
        new THREE.Vector2(0.009, 0.015),
        new THREE.Vector2(0.004, 0.024),
        new THREE.Vector2(0.002, 0.026),
      ],
      20,
    ),
    20,
  );

  // Multi-tiered lotus crown cap for tabletop Mani prayer wheel
  const wheelCrownGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.052, 0.0),
        new THREE.Vector2(0.058, 0.006),
        new THREE.Vector2(0.054, 0.014),
        new THREE.Vector2(0.038, 0.030),
        new THREE.Vector2(0.026, 0.044),
        new THREE.Vector2(0.030, 0.050),
        new THREE.Vector2(0.016, 0.064),
        new THREE.Vector2(0.012, 0.076),
        new THREE.Vector2(0.003, 0.088),
      ],
      28,
    ),
    28,
  );

  // High-resolution 3D sinuous pleated five-color Tibetan silk banner cloth with crisp accordion folds & swallowtail V-cut
  const pleatedBannerGeo = new THREE.PlaneGeometry(0.165, 0.86, 28, 40);
  const pbPos = pleatedBannerGeo.attributes.position;
  for (let i = 0; i < pbPos.count; i++) {
    const x = pbPos.getX(i);
    let y = pbPos.getY(i);
    const uNorm = x / 0.165 + 0.5; // 0..1 across width
    const vDown = 0.5 - y / 0.86; // 0 top .. 1 bottom
    // Crisp folded fabric pleats deepening gradually down the silk drape + gentle wind billow
    const pleatZ =
      Math.sin(uNorm * Math.PI * 5.0) * 0.015 * (0.14 + 0.86 * vDown) +
      Math.cos(uNorm * Math.PI * 10.0) * 0.0025 * vDown +
      Math.sin(vDown * Math.PI * 1.35) * 0.013;
    // Slight inward pinch at top yoke + crisp swallowtail V-cut at lower edge
    const xPinch = x * (1.0 - 0.08 * (1.0 - vDown));
    if (vDown > 0.88) {
      const notchT = 1.0 - Math.abs(uNorm - 0.5) * 2.0; // 1 at center, 0 at edges
      y += notchT * 0.072 * ((vDown - 0.88) / 0.12);
    }
    pbPos.setXYZ(i, xPinch, y, pleatZ);
  }
  pleatedBannerGeo.computeVertexNormals();

  // High-res dual crossed S-twisted ribbon mesh for silky laminar-to-turbulent incense smoke filament
  const ribbonParts: THREE.BufferGeometry[] = [];
  for (let r = 0; r < 2; r++) {
    const pRaw = new THREE.PlaneGeometry(0.052, 0.36, 6, 36);
    const p = pRaw.index ? pRaw.toNonIndexed() : pRaw;
    p.translate(0, 0.18, 0);
    p.rotateY(r * Math.PI * 0.5 + 0.35);
    ribbonParts.push(p);
  }
  const smokeFilamentGeo = (() => {
    const posArr: number[] = [];
    const normArr: number[] = [];
    const uvArr: number[] = [];
    for (const part of ribbonParts) {
      const pAttr = part.getAttribute('position');
      const nAttr = part.getAttribute('normal');
      const uAttr = part.getAttribute('uv');
      for (let i = 0; i < pAttr.count; i++) {
        posArr.push(pAttr.getX(i), pAttr.getY(i), pAttr.getZ(i));
        normArr.push(nAttr.getX(i), nAttr.getY(i), nAttr.getZ(i));
        uvArr.push(uAttr.getX(i), uAttr.getY(i));
      }
      part.dispose();
    }
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
    merged.setAttribute('normal', new THREE.Float32BufferAttribute(normArr, 3));
    merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
    return merged;
  })();

  // True 3D hollowed carved rosewood Tibetan boat incense holder (Dhup-dan) with concave ash channel
  const boatHalfLen = 0.148;
  const boatEval = (u: number) => {
    const absU = Math.abs(u);
    const w = Math.max(0.0032, 0.043 * Math.pow(Math.max(0.004, 1 - u * u), 0.54));
    const yKeel = 0.011 * Math.pow(absU, 2.2);
    const yRim = 0.034 + 0.024 * Math.pow(absU, 2.05);
    // Trough rises smoothly to rim near prow & stern tips so ends are solid carved wood
    const tipT = Math.max(0, (absU - 0.78) / 0.22);
    const tipSolid = tipT * tipT * (3 - 2 * tipT);
    const baseFloor = 0.016 + 0.024 * Math.pow(absU, 2.0);
    const yFloor = baseFloor + (yRim + 0.0015 - baseFloor) * tipSolid;
    return { x: u * boatHalfLen, w, yKeel, yRim, yFloor };
  };
  const incenseBoatGeo = (() => {
    const uSteps = 32;
    const ringPts = 12; // closed loop counter-clockwise around +X
    const stride = ringPts + 1;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i <= uSteps; i++) {
      const u = -1 + (i / uSteps) * 2;
      const { x, w, yKeel, yRim, yFloor } = boatEval(u);
      const innerW = w * 0.72;
      const lipW = w * 0.80;
      const prof: Array<[number, number]> = [
        [yKeel, 0],
        [yKeel + 0.004, w * 0.58],
        [yKeel + (yRim - yKeel) * 0.55, w * 0.94],
        [yRim, w],
        [yRim + 0.0025, lipW],
        [yFloor + 0.004, innerW * 0.78],
        [yFloor, 0],
        [yFloor + 0.004, -innerW * 0.78],
        [yRim + 0.0025, -lipW],
        [yRim, -w],
        [yKeel + (yRim - yKeel) * 0.55, -w * 0.94],
        [yKeel + 0.004, -w * 0.58],
        [yKeel, 0],
      ];
      for (let j = 0; j < stride; j++) {
        positions.push(x, prof[j][0], prof[j][1]);
        uvs.push(i / uSteps, j / ringPts);
      }
    }
    for (let i = 0; i < uSteps; i++) {
      for (let j = 0; j < ringPts; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const d = i * stride + (j + 1);
        const e = (i + 1) * stride + (j + 1);
        indices.push(a, b, d);
        indices.push(b, e, d);
      }
    }
    // End caps at prow (u=-1, facing -X) & stern (u=+1, facing +X)
    const addEndCap = (stationIdx: number, facePositiveX: boolean) => {
      const u = stationIdx === 0 ? -1 : 1;
      const { x, yKeel, yRim } = boatEval(u);
      const centerIdx = positions.length / 3;
      positions.push(x, (yKeel + yRim) * 0.5, 0);
      uvs.push(stationIdx === 0 ? 0 : 1, 0.5);
      const base = stationIdx * stride;
      for (let j = 0; j < ringPts; j++) {
        if (facePositiveX) {
          indices.push(centerIdx, base + j + 1, base + j);
        } else {
          indices.push(centerIdx, base + j, base + j + 1);
        }
      }
    };
    addEndCap(0, false);
    addEndCap(uSteps, true);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  })();

  // Brass gunwale rim collar hugging the upper boat lip cleanly
  const boatRimPts: THREE.Vector3[] = [];
  for (let k = 0; k <= 24; k++) {
    const u = -1 + (k / 24) * 2;
    const { x, w, yRim } = boatEval(u);
    boatRimPts.push(new THREE.Vector3(x, yRim + 0.002, w * 0.91));
  }
  for (let k = 23; k >= 1; k--) {
    const u = -1 + (k / 24) * 2;
    const { x, w, yRim } = boatEval(u);
    boatRimPts.push(new THREE.Vector3(x, yRim + 0.002, -w * 0.91));
  }
  const incenseBoatRimGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(boatRimPts, true),
    64,
    0.0026,
    8,
    true,
  );

  // Softly mounded rippled powdery ash bed nestled strictly inside the hollowed boat trough
  const incenseAshBedGeo = (() => {
    const uSteps = 26;
    const vSteps = 10;
    const stride = vSteps + 1;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    for (let i = 0; i <= uSteps; i++) {
      const uNorm = i / uSteps;
      const u = -0.82 + uNorm * 1.64;
      const { x, w, yFloor, yRim } = boatEval(u);
      const troughHalfW = Math.max(0.002, w * 0.68);
      const endFade = Math.sin(uNorm * Math.PI);
      for (let j = 0; j <= vSteps; j++) {
        const vNorm = j / vSteps;
        const zFrac = vNorm * 2 - 1;
        const z = zFrac * troughHalfW;
        const arch = Math.sqrt(Math.max(0, 1 - zFrac * zFrac));
        const ripple =
          Math.sin(u * 14.0 + zFrac * 3.1) * 0.0008 +
          Math.cos(u * 23.0 - zFrac * 4.5) * 0.0005;
        const moundH = (0.0075 * endFade + ripple * endFade) * arch;
        const y = Math.min(yRim - 0.003, yFloor + 0.001 + moundH);
        positions.push(x, y, z);
        uvs.push(uNorm, vNorm);
      }
    }
    for (let i = 0; i < uSteps; i++) {
      for (let j = 0; j < vSteps; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const d = i * stride + (j + 1);
        const e = (i + 1) * stride + (j + 1);
        indices.push(a, d, b);
        indices.push(b, d, e);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  })();

  // Lathe-turned stepped brass lotus incense stick nozzle pedestal
  const socketPts = new THREE.SplineCurve([
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.015, 0.0),
    new THREE.Vector2(0.015, 0.004),
    new THREE.Vector2(0.011, 0.009),
    new THREE.Vector2(0.007, 0.014),
    new THREE.Vector2(0.013, 0.019),
    new THREE.Vector2(0.011, 0.025),
    new THREE.Vector2(0.001, 0.026),
  ]).getPoints(20);
  const incenseSocketGeo = weldLatheSeamNormals(new THREE.LatheGeometry(socketPts, 24), 24);

  // Curved outer prong for 5-pronged Tibetan Dorje (Vajra)
  const dorjeProngGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.011, 0.0),
      new THREE.Vector3(0.015, 0.017, 0.0),
      new THREE.Vector3(0.038, 0.015, 0.0),
      new THREE.Vector3(0.056, 0.004, 0.0),
    ]),
    14,
    0.0026,
    8,
    false,
  );

  // True 48-segment hollowed carved rosewood scroll jar (zero coplanar well Z-fighting!)
  const scrollJarVesselGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.002, 0.0),
        new THREE.Vector2(0.155, 0.0),
        new THREE.Vector2(0.157, 0.016),
        new THREE.Vector2(0.143, 0.032),
        new THREE.Vector2(0.132, 0.042),
        new THREE.Vector2(0.146, 0.175),
        new THREE.Vector2(0.161, 0.312),
        new THREE.Vector2(0.166, 0.326),
        new THREE.Vector2(0.158, 0.336),
        new THREE.Vector2(0.142, 0.336),
        new THREE.Vector2(0.135, 0.322),
        new THREE.Vector2(0.124, 0.102),
        new THREE.Vector2(0.002, 0.095),
      ],
      48,
    ),
    48,
  );

  // Scalloped golden Chhatra parasol canopy for Chaitya spires
  const chaityaCanopyGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.002, 0.042),
        new THREE.Vector2(0.042, 0.038),
        new THREE.Vector2(0.088, 0.022),
        new THREE.Vector2(0.118, 0.004),
        new THREE.Vector2(0.122, -0.006),
        new THREE.Vector2(0.112, -0.006),
        new THREE.Vector2(0.082, 0.014),
        new THREE.Vector2(0.035, 0.028),
        new THREE.Vector2(0.002, 0.032),
      ],
      36,
    ),
    36,
  );

  // Turned 32-segment brass interior oil bowl for hanging pagoda lanterns
  const lanternOilBowlGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.002, -0.012),
        new THREE.Vector2(0.028, -0.012),
        new THREE.Vector2(0.034, -0.006),
        new THREE.Vector2(0.044, 0.008),
        new THREE.Vector2(0.046, 0.014),
        new THREE.Vector2(0.040, 0.014),
        new THREE.Vector2(0.036, 0.004),
        new THREE.Vector2(0.002, 0.002),
      ],
      32,
    ),
    32,
  );

  // High-resolution 32-segment spline-smoothed Tibetan temple Kinkini bell body
  const detailedKinkiniBellPts = new THREE.SplineCurve([
    new THREE.Vector2(0.002, 0.142),
    new THREE.Vector2(0.026, 0.136),
    new THREE.Vector2(0.038, 0.114),
    new THREE.Vector2(0.045, 0.084),
    new THREE.Vector2(0.052, 0.052),
    new THREE.Vector2(0.062, 0.024),
    new THREE.Vector2(0.072, 0.006),
    new THREE.Vector2(0.066, 0.0),
    new THREE.Vector2(0.056, 0.008),
    new THREE.Vector2(0.042, 0.038),
    new THREE.Vector2(0.024, 0.068),
    new THREE.Vector2(0.002, 0.072),
  ]).getPoints(36);
  const detailedKinkiniBellGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(detailedKinkiniBellPts, 32),
    32,
  );

  // Embossed Tibetan Pipal-leaf wind-catcher pendulum hanging from bell clapper
  const pipalLeafShape = new THREE.Shape();
  pipalLeafShape.moveTo(0, 0);
  pipalLeafShape.bezierCurveTo(0.024, -0.012, 0.030, -0.044, 0.016, -0.068);
  pipalLeafShape.bezierCurveTo(0.006, -0.084, 0.002, -0.094, 0, -0.104);
  pipalLeafShape.bezierCurveTo(-0.002, -0.094, -0.006, -0.084, -0.016, -0.068);
  pipalLeafShape.bezierCurveTo(-0.030, -0.044, -0.024, -0.012, 0, 0);
  const pipalLeafGeo = new THREE.ExtrudeGeometry(pipalLeafShape, {
    depth: 0.005,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.0022,
    bevelThickness: 0.0022,
  });
  pipalLeafGeo.translate(0, 0, -0.0025);
  pipalLeafGeo.computeVertexNormals();

  // Carved Makara-scroll upper bracket cushion tucked strictly below y = 0 (anchor = soffit top)
  const tundalCorbelShape = new THREE.Shape();
  tundalCorbelShape.moveTo(-0.085, -0.125);
  tundalCorbelShape.lineTo(0.085, -0.125);
  tundalCorbelShape.quadraticCurveTo(0.115, -0.065, 0.092, -0.015);
  tundalCorbelShape.lineTo(0.072, 0.0);
  tundalCorbelShape.lineTo(-0.078, 0.0);
  tundalCorbelShape.quadraticCurveTo(-0.105, -0.045, -0.085, -0.125);
  const tundalScrollCorbelGeo = new THREE.ExtrudeGeometry(tundalCorbelShape, {
    depth: 0.145,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.012,
    bevelThickness: 0.012,
  });
  tundalScrollCorbelGeo.translate(0, 0, -0.0725);
  tundalScrollCorbelGeo.rotateY(Math.PI * 0.5);
  tundalScrollCorbelGeo.computeVertexNormals();

  // 40-segment carved black basalt stepped lotus plinth for Ajima Shrine oil lamp
  const ajimaLampBasaltGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.005, 0.0),
        new THREE.Vector2(0.315, 0.0),
        new THREE.Vector2(0.315, 0.032),
        new THREE.Vector2(0.286, 0.048),
        new THREE.Vector2(0.286, 0.072),
        new THREE.Vector2(0.246, 0.088),
        new THREE.Vector2(0.246, 0.112),
        new THREE.Vector2(0.268, 0.128),
        new THREE.Vector2(0.252, 0.140),
        new THREE.Vector2(0.005, 0.140),
      ],
      40,
    ),
    40,
  );

  // 48-segment Catmull-Rom spline-smoothed brass chalice pedestal with integrated rolled rim
  const ajimaLampChalicePts = new THREE.SplineCurve([
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.212, 0.0),
    new THREE.Vector2(0.220, 0.018),
    new THREE.Vector2(0.184, 0.048),
    new THREE.Vector2(0.122, 0.105),
    new THREE.Vector2(0.084, 0.175),
    new THREE.Vector2(0.104, 0.235),
    new THREE.Vector2(0.154, 0.295),
    new THREE.Vector2(0.156, 0.328),
    new THREE.Vector2(0.102, 0.382),
    new THREE.Vector2(0.076, 0.445),
    new THREE.Vector2(0.105, 0.520),
    new THREE.Vector2(0.195, 0.600),
    new THREE.Vector2(0.296, 0.672),
    new THREE.Vector2(0.346, 0.716),
    new THREE.Vector2(0.354, 0.732),
    new THREE.Vector2(0.342, 0.746),
    new THREE.Vector2(0.314, 0.744),
    new THREE.Vector2(0.294, 0.718),
    new THREE.Vector2(0.252, 0.684),
    new THREE.Vector2(0.160, 0.675),
    new THREE.Vector2(0.004, 0.674),
  ]).getPoints(80);
  const ajimaLampChaliceGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(ajimaLampChalicePts, 48),
    48,
  );

  // 28-segment sculpted brass mini diyo chalice cup for the 5-wick ritual tray
  const ajimaWickGobletPts = new THREE.SplineCurve([
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.024, 0.0),
    new THREE.Vector2(0.025, 0.006),
    new THREE.Vector2(0.013, 0.014),
    new THREE.Vector2(0.014, 0.023),
    new THREE.Vector2(0.032, 0.034),
    new THREE.Vector2(0.041, 0.045),
    new THREE.Vector2(0.038, 0.050),
    new THREE.Vector2(0.032, 0.048),
    new THREE.Vector2(0.024, 0.036),
    new THREE.Vector2(0.002, 0.034),
  ]).getPoints(32);
  const ajimaWickGobletGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(ajimaWickGobletPts, 28),
    28,
  );

  // 36-segment sculpted sacred golden Kalash central finial spire
  const ajimaCenterKalashPts = new THREE.SplineCurve([
    new THREE.Vector2(0.003, 0.0),
    new THREE.Vector2(0.058, 0.0),
    new THREE.Vector2(0.062, 0.016),
    new THREE.Vector2(0.042, 0.032),
    new THREE.Vector2(0.028, 0.048),
    new THREE.Vector2(0.058, 0.082),
    new THREE.Vector2(0.056, 0.114),
    new THREE.Vector2(0.024, 0.138),
    new THREE.Vector2(0.034, 0.154),
    new THREE.Vector2(0.018, 0.184),
    new THREE.Vector2(0.008, 0.222),
    new THREE.Vector2(0.002, 0.245),
  ]).getPoints(44);
  const ajimaCenterKalashGeo = weldLatheSeamNormals(
    new THREE.LatheGeometry(ajimaCenterKalashPts, 36),
    36,
  );

  cachedBoudhaGateGeos = {
    lionTorsoGeo,
    lionForelegLeftGeo,
    lionForelegRightGeo,
    lionSpiralCurlGeo,
    lionPawClawGeo,
    lionTailGeo,
    lionBellGeo,
    lionTongueGeo,
    lionHeadGeo,
    lionLowerJawGeo,
    lionOralDomeGeo,
    lionUpperGumGeo,
    lionLowerGumGeo,
    lionNosePadGeo,
    lionEarOuterLeftGeo,
    lionEarOuterRightGeo,
    lionEarInnerLeftGeo,
    lionEarInnerRightGeo,
    lionBrowScrollLeftGeo,
    lionBrowScrollRightGeo,
    lionEyelidUpperLeftGeo,
    lionEyelidUpperRightGeo,
    lionEyelidLowerLeftGeo,
    lionEyelidLowerRightGeo,
    lionEyelashUpperLeftGeo,
    lionEyelashUpperRightGeo,
    lionEyeSphereGeo,
    lionUpperFangLeftGeo,
    lionUpperFangRightGeo,
    lionLowerFangLeftGeo,
    lionLowerFangRightGeo,
    lionIncisorGeo,
    deerBodyGeo,
    deerNeckGeo,
    petalGeo,
    flameGeo,
    gajurBaseGeo,
    kinkiniBellGeo,
    lotusDropGeo,
    lanternHoodGeo,
    lanternGlassGeo,
    lanternUrnGeo,
    lanternLinkGeo,
    chaityaDomeGeo,
    buddhaThroneBaseGeo,
    buddhaLotusCoreGeo,
    buddhaThronePetalGeo,
    buddhaLapGeo,
    buddhaThighRightGeo,
    buddhaThighLeftGeo,
    buddhaRobeDrapeGeo,
    buddhaTorsoGeo,
    buddhaAntaravasakaGeo,
    buddhaSanghatiTrimGeo,
    buddhaLeftMantleGeo,
    buddhaRightShoulderTrimGeo,
    buddhaAnkleTrimRightGeo,
    buddhaAnkleTrimLeftGeo,
    buddhaArmRightGeo,
    buddhaArmLeftGeo,
    buddhaPatraGeo,
    buddhaHeadGeo,
    buddhaHairCapGeo,
    buddhaEarGeo,
    buddhaCurlGeo,
    buddhaUshnishaGeo,
    buddhaCrestGeo,
    toranaScrollRightGeo,
    toranaScrollLeftGeo,
    winColonnetteGeo,
    winEarBracketGeo,
    winCrestScrollGeo,
    singingBowlGeo,
    strikerWoodHandleGeo,
    strikerSuedeWrapGeo,
    choemeLampGeo,
    choemeSaucerGeo,
    ghantaBellGeo,
    wheelHandleGeo,
    wheelCounterweightGeo,
    wheelCrownGeo,
    pleatedBannerGeo,
    smokeFilamentGeo,
    incenseBoatGeo,
    incenseBoatRimGeo,
    incenseAshBedGeo,
    incenseSocketGeo,
    dorjeProngGeo,
    scrollJarVesselGeo,
    chaityaCanopyGeo,
    lanternOilBowlGeo,
    detailedKinkiniBellGeo,
    pipalLeafGeo,
    tundalScrollCorbelGeo,
    ajimaLampBasaltGeo,
    ajimaLampChaliceGeo,
    ajimaWickGobletGeo,
    ajimaCenterKalashGeo,
  };
  return cachedBoudhaGateGeos;
}

/**
 * Builds an ornate multi-tier Tibetan Kalash Gajur finial with lotus cushion, ribbed Kalash urn,
 * Harmika collar, and flame spire.
 */
export function buildTibetanGoldenGajur(
  height: number,
  radius: number,
  goldMat: THREE.Material,
  darkBronzeMat: THREE.Material,
  turquoiseMat?: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const segs = height >= 0.35 ? 32 : 18;

  // 1. Multi-Tiered Harmika Plinth with Chamfered Cornice & Corner Bezel Jewels (y = 0 .. 0.145 * height)
  const lowerPlinth = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 2.16, 0.052 * height, radius * 2.16),
    darkBronzeMat,
  );
  lowerPlinth.position.y = 0.026 * height;
  lowerPlinth.castShadow = true;

  const midMolding = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 2.30, 0.024 * height, radius * 2.30),
    goldMat,
  );
  midMolding.position.y = 0.064 * height;

  const harmikaCore = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 1.88, 0.048 * height, radius * 1.88),
    darkBronzeMat,
  );
  harmikaCore.position.y = 0.098 * height;

  const upperCornice = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 2.18, 0.022 * height, radius * 2.18),
    goldMat,
  );
  upperCornice.position.y = 0.132 * height;
  g.add(lowerPlinth, midMolding, harmikaCore, upperCornice);

  // Corner pilasters & cardinal jewel cabochons on the Harmika plinth
  if (height >= 0.35) {
    const cornerGeo = new THREE.BoxGeometry(radius * 0.22, 0.056 * height, radius * 0.22);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const pil = new THREE.Mesh(cornerGeo, goldMat);
        pil.position.set(sx * radius * 0.92, 0.098 * height, sz * radius * 0.92);
        g.add(pil);
      }
    }
  }
  if (turquoiseMat) {
    const bezelGeo = new THREE.TorusGeometry(radius * 0.16, radius * 0.042, 8, 16);
    const cabGeo = new THREE.SphereGeometry(radius * 0.135, 10, 8);
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      const bez = new THREE.Mesh(bezelGeo, goldMat);
      bez.position.set(Math.cos(ang) * radius * 0.96, 0.098 * height, Math.sin(ang) * radius * 0.96);
      bez.rotation.y = -ang + Math.PI * 0.5;
      const cab = new THREE.Mesh(cabGeo, turquoiseMat);
      cab.scale.set(1.0, 1.0, 0.55);
      cab.position.set(Math.cos(ang) * radius * 0.98, 0.098 * height, Math.sin(ang) * radius * 0.98);
      cab.rotation.y = -ang + Math.PI * 0.5;
      g.add(bez, cab);
    }
  }

  // 2. Sculpted 16-Petal Lotus Cushion & Sacred Kalasha Urn Base (y = 0.142 .. 0.315 * height)
  const urnPts = new THREE.SplineCurve([
    new THREE.Vector2(0.002, 0.142 * height),
    new THREE.Vector2(radius * 1.02, 0.144 * height),
    new THREE.Vector2(radius * 1.18, 0.168 * height), // lotus cushion swell
    new THREE.Vector2(radius * 0.94, 0.194 * height), // lotus neck constriction
    new THREE.Vector2(radius * 1.10, 0.236 * height), // sacred Kalasha belly
    new THREE.Vector2(radius * 0.98, 0.278 * height),
    new THREE.Vector2(radius * 0.78, 0.308 * height), // collar below Bhumis
    new THREE.Vector2(0.002, 0.312 * height),
  ]).getPoints(28);
  const urnGeo = weldLatheSeamNormals(new THREE.LatheGeometry(urnPts, segs), segs);
  const urnMesh = new THREE.Mesh(urnGeo, goldMat);
  urnMesh.castShadow = true;
  g.add(urnMesh);

  const collarRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.96, radius * 0.052, 8, segs),
    darkBronzeMat,
  );
  collarRing.rotation.x = Math.PI * 0.5;
  collarRing.position.y = 0.194 * height;
  g.add(collarRing);

  if (height >= 0.35) {
    const petalCount = 14;
    const petalGeo = new THREE.SphereGeometry(radius * 0.155, 8, 6);
    for (let p = 0; p < petalCount; p++) {
      const a = (p / petalCount) * Math.PI * 2;
      const pet = new THREE.Mesh(petalGeo, p % 2 === 0 ? goldMat : darkBronzeMat);
      pet.scale.set(0.88, 1.32, 0.42);
      pet.position.set(Math.sin(a) * radius * 1.10, 0.168 * height, Math.cos(a) * radius * 1.10);
      pet.rotation.set(0.24, a, 0);
      g.add(pet);
    }
  }

  // 3. 13 Crisp Stepped Chhatravali (Bhumi) Parasol Discs around Dark-Bronze Recessed Core (y = 0.308 .. 0.722 * height)
  const bhumiStart = 0.308 * height;
  const bhumiSpan = 0.412 * height;
  const coreShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.19, radius * 0.64, bhumiSpan, Math.max(16, segs - 4)),
    darkBronzeMat,
  );
  coreShaft.position.y = bhumiStart + bhumiSpan * 0.5;
  coreShaft.castShadow = true;
  g.add(coreShaft);

  const bhumiCount = height >= 0.35 ? 13 : 9;
  const stepH = bhumiSpan / bhumiCount;
  for (let b = 0; b < bhumiCount; b++) {
    const t = b / (bhumiCount - 1);
    const discR = radius * (1.03 - Math.pow(t, 0.92) * 0.68);
    const yCenter = bhumiStart + (b + 0.5) * stepH;
    // Crisp beveled Bhumi ring (slightly narrower top slope + sharp vertical rim catching sunlight)
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(discR * 0.87, discR, stepH * 0.68, segs),
      goldMat,
    );
    disc.position.y = yCenter;
    disc.castShadow = true;
    g.add(disc);
  }

  // 4. Wide Gilded Chhatra (Royal Parasol Canopy) + Beaded Rim + 8 Micro Kinkini Drops (y = 0.720 .. 0.790 * height)
  const chhatraPts = [
    new THREE.Vector2(0.002, 0.778 * height),
    new THREE.Vector2(radius * 0.24, 0.774 * height),
    new THREE.Vector2(radius * 0.52, 0.752 * height),
    new THREE.Vector2(radius * 0.70, 0.726 * height),
    new THREE.Vector2(radius * 0.72, 0.714 * height),
    new THREE.Vector2(radius * 0.64, 0.714 * height),
    new THREE.Vector2(radius * 0.46, 0.738 * height),
    new THREE.Vector2(0.002, 0.750 * height),
  ];
  const chhatraGeo = weldLatheSeamNormals(new THREE.LatheGeometry(chhatraPts, segs), segs);
  const chhatraMesh = new THREE.Mesh(chhatraGeo, goldMat);
  chhatraMesh.castShadow = true;
  g.add(chhatraMesh);

  const chhatraRim = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.70, radius * 0.036, 8, segs),
    darkBronzeMat,
  );
  chhatraRim.rotation.x = Math.PI * 0.5;
  chhatraRim.position.y = 0.718 * height;
  g.add(chhatraRim);

  if (height >= 0.40) {
    const dropGeo = new THREE.ConeGeometry(radius * 0.034, 0.036 * height, 8);
    const dropBeadGeo = new THREE.SphereGeometry(radius * 0.032, 6, 6);
    for (let k = 0; k < 8; k++) {
      const ka = (k / 8) * Math.PI * 2;
      const dx = Math.cos(ka) * radius * 0.67;
      const dz = Math.sin(ka) * radius * 0.67;
      const dCone = new THREE.Mesh(dropGeo, goldMat);
      dCone.position.set(dx, 0.696 * height, dz);
      const dBead = new THREE.Mesh(dropBeadGeo, turquoiseMat ?? darkBronzeMat);
      dBead.position.set(dx, 0.676 * height, dz);
      g.add(dCone, dBead);
    }
  }

  // 5. Celestial Nyi-Dawa (Crescent Moon + Sun Disc) & Sharp Chintamani Flame Jewel Spire (y = 0.778 .. 1.00 * height)
  const apexStem = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.14, radius * 0.22, 0.038 * height, 18),
    goldMat,
  );
  apexStem.position.y = 0.794 * height;

  const crescentR = radius * 0.21;
  const crescentTube = radius * 0.048;
  const crescentStart = Math.PI * 0.925;
  const crescentArc = Math.PI * 1.15;
  const crescent = new THREE.Mesh(
    new THREE.TorusGeometry(crescentR, crescentTube, 8, 20, crescentArc),
    goldMat,
  );
  crescent.rotation.z = crescentStart;
  crescent.position.y = 0.838 * height;

  const hornCapGeo = new THREE.SphereGeometry(crescentTube * 0.98, 8, 6);
  for (const ang of [crescentStart, crescentStart + crescentArc]) {
    const cap = new THREE.Mesh(hornCapGeo, goldMat);
    cap.position.set(Math.cos(ang) * crescentR, 0.838 * height + Math.sin(ang) * crescentR, 0);
    g.add(cap);
  }

  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.125, 14, 10),
    goldMat,
  );
  sunDisc.scale.set(1.0, 1.0, 0.68);
  sunDisc.position.y = 0.854 * height;

  const flamePts = new THREE.SplineCurve([
    new THREE.Vector2(0.002, 0.876 * height),
    new THREE.Vector2(radius * 0.11, 0.882 * height),
    new THREE.Vector2(radius * 0.16, 0.914 * height),
    new THREE.Vector2(radius * 0.095, 0.952 * height),
    new THREE.Vector2(radius * 0.032, 0.984 * height),
    new THREE.Vector2(0.001, height),
  ]).getPoints(20);
  const flameGeo = weldLatheSeamNormals(new THREE.LatheGeometry(flamePts, Math.max(20, segs - 4)), Math.max(20, segs - 4));
  const flameTip = new THREE.Mesh(flameGeo, goldMat);
  flameTip.castShadow = true;

  g.add(apexStem, crescent, sunDisc, flameTip);
  return g;
}

/**
 * Builds an anatomical sculpted Tibetan Snow Lion (Senge) seated on a 3-tier carved stone & lotus
 * pedestal with turquoise-and-gold spiral mane curls, roaring jaws, gilded crown, and flame tail.
 */
export function buildSculptedTibetanSnowLion(
  mats: StupaPbrMaterials,
  options: { scale?: number; compactPedestal?: boolean } = {},
): THREE.Group {
  const { scale = 1.0, compactPedestal = false } = options;
  const g = getBoudhaGateSharedCache();
  const root = new THREE.Group();

  const bodyMat = mats.snowLionMarbleMat;
  const goldMat = mats.gildedCopperMat;
  const brightGold = mats.buddhaGoldMat;
  const bronzeMat = mats.agedBronzeMat;
  const turqMat = mats.turquoiseCabochonMat;
  const coralMat = mats.coralCabochonMat;
  const stoneMat = mats.graniteCurbMat;
  const basaltMat = mats.carvedBasaltMat;

  // 1. Multi-tier Carved Basalt & Granite Lotus Pedestal
  const pedH = compactPedestal ? 0.52 : 0.68;
  const pFoot = new THREE.Mesh(
    createUvScaledBox(1.16, 0.16, 1.24, 0.8, 0.3),
    basaltMat,
  );
  pFoot.position.y = 0.08;
  pFoot.castShadow = true;
  pFoot.receiveShadow = true;

  const pWaist = new THREE.Mesh(
    createUvScaledBox(0.96, pedH - 0.28, 1.04, 0.8, 0.4),
    stoneMat,
  );
  pWaist.position.y = 0.16 + (pedH - 0.28) * 0.5;
  pWaist.castShadow = true;
  pWaist.receiveShadow = true;

  const pCap = new THREE.Mesh(
    createUvScaledBox(1.10, 0.11, 1.18, 0.8, 0.25),
    basaltMat,
  );
  pCap.position.y = pedH - 0.055;
  pCap.castShadow = true;
  pCap.receiveShadow = true;

  const pTrim = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.036, 1.10), goldMat);
  pTrim.position.y = pedH - 0.125;
  root.add(pFoot, pWaist, pCap, pTrim);

  // Sculpted 3D golden lotus petals tucked neatly beneath pCap rim (no cap protrusion)
  for (const zDir of [-1, 1]) {
    for (let px = -3; px <= 3; px++) {
      const petal = new THREE.Mesh(g.petalGeo, goldMat);
      petal.scale.set(0.76, 0.62, 0.76);
      petal.position.set(px * 0.14, pedH - 0.175, zDir * 0.53);
      petal.rotation.x = zDir * 0.34;
      if (zDir < 0) petal.rotation.y = Math.PI;
      root.add(petal);
    }
  }

  // Turquoise lotus medallions on front & both sides of pedestal waist
  const waistMidY = 0.16 + (pedH - 0.28) * 0.5;
  const frontBoss = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.020, 6, 14), goldMat);
  frontBoss.position.set(0, waistMidY, 0.53);
  const frontGem = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), turqMat);
  frontGem.scale.set(1, 1, 0.5);
  frontGem.position.set(0, waistMidY, 0.54);
  root.add(frontBoss, frontGem);
  for (const sx of [-1, 1]) {
    const sideBoss = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.018, 6, 14), goldMat);
    sideBoss.rotation.y = Math.PI * 0.5;
    sideBoss.position.set(sx * 0.49, waistMidY, 0);
    const sideGem = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), coralMat);
    sideGem.scale.set(0.5, 1, 1);
    sideGem.position.set(sx * 0.50, waistMidY, 0);
    root.add(sideBoss, sideGem);
  }

  // 2. Sculpted Anatomical Seated Snow Lion Body (facing +Z)
  const baseY = pedH;
  const torso = new THREE.Mesh(g.lionTorsoGeo, bodyMat);
  torso.rotation.x = 0.22;
  torso.position.set(0, baseY + 0.01, -0.09);
  torso.castShadow = true;
  root.add(torso);

  // Muscular folded hind haunches, curved thigh joints & clawed rear paws
  for (const sx of [-1, 1]) {
    const thigh = new THREE.Mesh(new THREE.SphereGeometry(0.172, 14, 10), bodyMat);
    thigh.scale.set(0.76, 1.14, 1.28);
    thigh.position.set(sx * 0.205, baseY + 0.205, -0.05);
    thigh.rotation.x = 0.32;
    thigh.castShadow = true;

    const hipFlame = new THREE.Mesh(g.flameGeo, turqMat);
    hipFlame.scale.set(0.75, 0.85, 0.65);
    hipFlame.position.set(sx * 0.305, baseY + 0.24, -0.06);
    hipFlame.rotation.y = sx * Math.PI * 0.45;
    hipFlame.rotation.z = -sx * 0.35;

    const hindPaw = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), bodyMat);
    hindPaw.scale.set(0.84, 0.45, 1.26);
    hindPaw.position.set(sx * 0.22, baseY + 0.036, 0.09);
    root.add(thigh, hipFlame, hindPaw);
  }

  // Bowed, muscular feline forelimbs, elbow flame-scrolls, wrist bangles & clawed 4-toed paws
  for (const sx of [-1, 1]) {
    const legGeo = sx < 0 ? g.lionForelegLeftGeo : g.lionForelegRightGeo;
    const legMesh = new THREE.Mesh(legGeo, bodyMat);
    legMesh.position.y = baseY;
    legMesh.castShadow = true;

    const elbowTuft = new THREE.Mesh(g.flameGeo, turqMat);
    elbowTuft.scale.set(0.68, 0.82, 0.62);
    elbowTuft.position.set(sx * 0.245, baseY + 0.33, 0.145);
    elbowTuft.rotation.x = -0.78;
    elbowTuft.rotation.z = -sx * 0.32;

    const wristX = sx * 0.190;
    const anklet = new THREE.Mesh(new THREE.TorusGeometry(0.060, 0.015, 8, 16), goldMat);
    anklet.rotation.x = Math.PI * 0.5;
    anklet.position.set(wristX, baseY + 0.072, 0.275);

    const pawPad = new THREE.Mesh(new THREE.SphereGeometry(0.092, 12, 8), bodyMat);
    pawPad.scale.set(0.96, 0.44, 1.12);
    pawPad.position.set(wristX, baseY + 0.028, 0.315);

    root.add(legMesh, elbowTuft, anklet, pawPad);

    // 4 sculpted toe knuckles + curved gilded claws planted onto pedestal cap
    for (let t = -1.5; t <= 1.5; t += 1) {
      const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), bodyMat);
      knuckle.scale.set(0.85, 0.72, 1.25);
      knuckle.position.set(wristX + t * 0.031, baseY + 0.024, 0.388);
      const claw = new THREE.Mesh(g.lionPawClawGeo, brightGold);
      claw.position.set(wristX + t * 0.031, baseY + 0.018, 0.415);
      root.add(knuckle, claw);
    }
  }

  // Tightly embedded layered chest bib curls & snug gilded bell collar (zero floating torus!)
  for (let row = 0; row < 3; row++) {
    const ry = baseY + 0.44 + row * 0.095;
    const rz = 0.145 - row * 0.022;
    const count = 4 - (row % 2);
    for (let k = 0; k < count; k++) {
      const cx = (k - (count - 1) * 0.5) * 0.082;
      const archZ = Math.cos(cx * 3.8) * 0.035;
      const curl = new THREE.Mesh(g.lionSpiralCurlGeo, row === 2 ? goldMat : turqMat);
      curl.scale.setScalar(0.82);
      curl.position.set(cx, ry, rz + archZ);
      curl.lookAt(cx * 2.4, ry + 0.04, rz + 0.35);
      const curlCore = new THREE.Mesh(
        new THREE.SphereGeometry(0.017, 7, 6),
        row === 2 ? turqMat : goldMat,
      );
      curlCore.position.set(cx, ry, rz + archZ + 0.008);
      root.add(curl, curlCore);
    }
  }

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.152, 0.022, 8, 20), coralMat);
  collar.rotation.x = Math.PI * 0.45;
  collar.position.set(0, baseY + 0.72, 0.095);
  const bellMount = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.006, 6, 10), goldMat);
  bellMount.position.set(0, baseY + 0.695, 0.242);
  const bell = new THREE.Mesh(g.lionBellGeo, brightGold);
  bell.position.set(0, baseY + 0.625, 0.246);
  const bellClapper = new THREE.Mesh(new THREE.SphereGeometry(0.016, 7, 6), turqMat);
  bellClapper.position.set(0, baseY + 0.620, 0.246);
  root.add(collar, bellMount, bell, bellClapper);

  // 3. Anatomically Sculpted Leonine Head (continuous cranium, brow arches, orbital sockets, tapered muzzle, roaring jaws)
  const headY = baseY + 0.92;
  const headZ = 0.14;
  const lionMats = getSnowLionFaceMaterials();
  const turqDetailMat = mats.turquoiseVeinedMat ?? turqMat;
  const coralDetailMat = mats.coralNaturalMat ?? coralMat;

  const headGroup = new THREE.Group();
  headGroup.position.set(0, headY, headZ);

  const skullMesh = new THREE.Mesh(g.lionHeadGeo, bodyMat);
  skullMesh.castShadow = true;
  skullMesh.receiveShadow = true;

  // Sculpted dark triangular-pentagonal feline rhinarium + recessed nostrils
  const nosePad = new THREE.Mesh(g.lionNosePadGeo, lionMats.noseLeatherMat);
  nosePad.position.set(0, -0.016, 0.276);
  nosePad.rotation.x = -0.14;
  nosePad.castShadow = true;

  // Recessed dark oral cavity, gums, articulated U-shaped lower mandible & grooved coral tongue
  const oralDome = new THREE.Mesh(g.lionOralDomeGeo, lionMats.oralInteriorMat);
  oralDome.position.set(0, -0.088, 0.168);

  const upperGum = new THREE.Mesh(g.lionUpperGumGeo, lionMats.gumMat);
  const lowerGum = new THREE.Mesh(g.lionLowerGumGeo, lionMats.gumMat);

  const lowerJaw = new THREE.Mesh(g.lionLowerJawGeo, bodyMat);
  lowerJaw.castShadow = true;
  lowerJaw.receiveShadow = true;

  const chinBeard = new THREE.Mesh(g.flameGeo, turqDetailMat);
  chinBeard.scale.set(0.72, 0.62, 0.72);
  chinBeard.rotation.x = Math.PI - 0.34;
  chinBeard.position.set(0, -0.160, 0.212);

  const tongue = new THREE.Mesh(g.lionTongueGeo, coralDetailMat);
  tongue.position.set(0, -0.114, 0.186);

  // Recessed gilded bezel + veined turquoise urna (third-eye jewel) nestled flush in glabella
  const urnaBezel = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.005, 8, 18), goldMat);
  urnaBezel.position.set(0, 0.068, 0.192);
  urnaBezel.rotation.x = -0.20;
  const urna = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 10), turqDetailMat);
  urna.scale.set(1.0, 1.0, 0.60);
  urna.position.set(0, 0.068, 0.194);
  urna.rotation.x = -0.20;

  // Compact three-part gilded temple crown diadem seated flush on upper forehead & crown
  const crownBand = new THREE.Mesh(new THREE.TorusGeometry(0.156, 0.012, 8, 24, Math.PI * 0.96), goldMat);
  crownBand.rotation.x = 0.56;
  crownBand.position.set(0, 0.052, 0.044);
  const crownJewelBezel = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0055, 8, 16), goldMat);
  crownJewelBezel.position.set(0, 0.136, 0.148);
  crownJewelBezel.rotation.x = -0.58;
  const crownJewel = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), coralDetailMat);
  crownJewel.scale.set(1.0, 1.0, 0.64);
  crownJewel.position.set(0, 0.138, 0.151);
  crownJewel.rotation.x = -0.58;
  const crownCrest = new THREE.Mesh(g.flameGeo, brightGold);
  crownCrest.scale.set(0.92, 0.88, 0.88);
  crownCrest.position.set(0, 0.184, 0.052);
  crownCrest.rotation.x = 0.20;

  headGroup.add(
    skullMesh,
    nosePad,
    oralDome,
    upperGum,
    lowerGum,
    lowerJaw,
    chinBeard,
    tongue,
    urnaBezel,
    urna,
    crownBand,
    crownJewelBezel,
    crownJewel,
    crownCrest,
  );

  // Upper & lower front incisor teeth between the canine fangs
  for (const ix of [-0.026, -0.009, 0.009, 0.026]) {
    const upperIncisor = new THREE.Mesh(g.lionIncisorGeo, lionMats.ivoryFangMat);
    upperIncisor.rotation.x = Math.PI + 0.12;
    upperIncisor.position.set(ix, -0.070, 0.234 - Math.abs(ix) * 0.18);
    const lowerIncisor = new THREE.Mesh(g.lionIncisorGeo, lionMats.ivoryFangMat);
    lowerIncisor.scale.set(0.88, 0.85, 0.88);
    lowerIncisor.rotation.x = -0.14;
    lowerIncisor.position.set(ix * 0.84, -0.124, 0.226 - Math.abs(ix) * 0.16);
    headGroup.add(upperIncisor, lowerIncisor);
  }

  for (const sx of [-1, 1]) {
    // Deep-set realistic textured amber-gold lion eye inside sculpted orbital socket
    const eye = new THREE.Mesh(g.lionEyeSphereGeo, lionMats.eyeIrisMat);
    eye.position.set(sx * 0.085, 0.027, 0.168);
    eye.rotation.set(0.04, sx * 0.30, 0);

    // Sculpted upper & lower eyelid folds + dark lash line framing almond eye aperture
    const upperLid = new THREE.Mesh(
      sx < 0 ? g.lionEyelidUpperLeftGeo : g.lionEyelidUpperRightGeo,
      bodyMat,
    );
    const lowerLid = new THREE.Mesh(
      sx < 0 ? g.lionEyelidLowerLeftGeo : g.lionEyelidLowerRightGeo,
      bodyMat,
    );
    const upperLash = new THREE.Mesh(
      sx < 0 ? g.lionEyelashUpperLeftGeo : g.lionEyelashUpperRightGeo,
      basaltMat,
    );

    // Swept organic turquoise brow flame scroll hugging the sculpted supraorbital arch
    const browScroll = new THREE.Mesh(
      sx < 0 ? g.lionBrowScrollLeftGeo : g.lionBrowScrollRightGeo,
      turqDetailMat,
    );

    // Dark recessed nostril cavity on each side of the nose pad
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.0082, 8, 6), lionMats.oralInteriorMat);
    nostril.scale.set(1.25, 0.65, 0.75);
    nostril.position.set(sx * 0.020, -0.020, 0.294);
    nostril.rotation.y = sx * 0.35;

    // Curved sculpted ivory upper & lower canine fangs
    const upperFang = new THREE.Mesh(
      sx < 0 ? g.lionUpperFangLeftGeo : g.lionUpperFangRightGeo,
      lionMats.ivoryFangMat,
    );
    const lowerFang = new THREE.Mesh(
      sx < 0 ? g.lionLowerFangLeftGeo : g.lionLowerFangRightGeo,
      lionMats.ivoryFangMat,
    );

    // Cupped rounded-triangular lion ears with recessed turquoise inner tuft (zero Z-fighting!)
    const earOuter = new THREE.Mesh(
      sx < 0 ? g.lionEarOuterLeftGeo : g.lionEarOuterRightGeo,
      bodyMat,
    );
    earOuter.position.set(sx * 0.186, 0.104, 0.012);
    earOuter.rotation.set(0.08, sx * 0.30, -sx * 0.44);
    earOuter.castShadow = true;

    const earInner = new THREE.Mesh(
      sx < 0 ? g.lionEarInnerLeftGeo : g.lionEarInnerRightGeo,
      turqDetailMat,
    );
    earInner.position.set(sx * 0.186, 0.104, 0.012);
    earInner.rotation.set(0.08, sx * 0.30, -sx * 0.44);

    headGroup.add(
      eye,
      upperLid,
      lowerLid,
      upperLash,
      browScroll,
      nostril,
      upperFang,
      lowerFang,
      earOuter,
      earInner,
    );
  }

  root.add(headGroup);

  // Dense overlapping radial mane ruff curls hugging cranium & jawline (13 curls)
  for (let i = 0; i < 13; i++) {
    const a = -Math.PI * 0.24 + (i / 12) * Math.PI * 1.48;
    const cx = Math.cos(a) * 0.214;
    const cy = headY + Math.sin(a) * 0.192;
    const curl = new THREE.Mesh(g.lionSpiralCurlGeo, i % 2 === 0 ? turqDetailMat : goldMat);
    curl.scale.setScalar(0.92);
    curl.position.set(cx, cy, headZ - 0.018);
    curl.lookAt(cx * 2.2, cy + 0.04, headZ + 0.25);
    const curlGem = new THREE.Mesh(
      new THREE.SphereGeometry(0.019, 6, 6),
      i % 2 === 0 ? goldMat : turqDetailMat,
    );
    curlGem.position.set(cx, cy, headZ - 0.008);
    root.add(curl, curlGem);
  }

  // Sweeping S-curved tail & multi-tongue turquoise/gold flame plume
  const tail = new THREE.Mesh(g.lionTailGeo, bodyMat);
  tail.position.y = baseY;
  tail.castShadow = true;
  const tailTuft = new THREE.Mesh(g.flameGeo, turqMat);
  tailTuft.scale.set(1.22, 1.32, 1.15);
  tailTuft.position.set(0, baseY + 0.98, -0.25);
  tailTuft.rotation.x = 0.24;
  const tailTuftGold = new THREE.Mesh(g.flameGeo, brightGold);
  tailTuftGold.scale.set(0.85, 0.95, 0.85);
  tailTuftGold.position.set(0, baseY + 0.99, -0.235);
  tailTuftGold.rotation.x = 0.26;
  root.add(tail, tailTuft, tailTuftGold);

  root.scale.setScalar(scale);
  return root;
}

let cachedIncenseSmokeFilamentMat: THREE.ShaderMaterial | null = null;
function getIncenseSmokeFilamentMat(): THREE.ShaderMaterial {
  if (cachedIncenseSmokeFilamentMat) return cachedIncenseSmokeFilamentMat;
  cachedIncenseSmokeFilamentMat = new THREE.ShaderMaterial({
    uniforms: { uTime: SACRED_FLAME_UNIFORM_TIME },
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide,
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying float vSeed;
      void main() {
        vUv = uv;
        float h = clamp(uv.y, 0.0, 1.0);
        vec4 originW = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float seed = dot(originW.xz, vec2(1.93, 2.71)) + originW.y * 1.13;
        vSeed = seed;

        vec3 p = position;
        // Laminar straight stem at ember (h < 0.16), transitioning smoothly into graceful helical eddies
        float eddy = smoothstep(0.06, 0.85, h);
        float swirlA = sin(h * 7.5 - uTime * 1.65 + seed) * 0.015 * eddy;
        float swirlB = cos(h * 11.2 - uTime * 2.25 + seed * 1.4) * 0.008 * eddy;
        float driftX = pow(h, 1.35) * 0.018;
        p.x += swirlA + swirlB + driftX;
        p.z += cos(h * 6.8 - uTime * 1.45 + seed * 0.7) * 0.014 * eddy;
        p.x *= mix(0.25, 1.65, pow(h, 0.78));
        p.z *= mix(0.25, 1.65, pow(h, 0.78));

        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying float vSeed;

      float sHash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float sNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(sHash(i), sHash(i + vec2(1.0, 0.0)), f.x),
          mix(sHash(i + vec2(0.0, 1.0)), sHash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float sFbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 m = mat2(0.8, -0.6, 0.6, 0.8);
        for (int i = 0; i < 3; i++) {
          v += a * sNoise(p);
          p = m * p * 2.08 + vec2(9.2, 5.7);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        float h = clamp(vUv.y, 0.0, 1.0);
        float uCentered = vUv.x * 2.0 - 1.0;

        // Domain-warped curl coordinates rising smoothly upward
        float warp = sFbm(vec2(uCentered * 1.8 + vSeed, h * 3.2 - uTime * 0.72));
        float turb = sFbm(vec2(uCentered * 3.1 + warp * 1.4 + vSeed, h * 5.6 - uTime * 1.12));

        // Razor-thin silky laminar thread at base -> braided twin wisps higher up
        float laminarMix = 1.0 - smoothstep(0.06, 0.34, h);
        float centerSway = sin(h * 8.4 - uTime * 1.85 + vSeed) * 0.24 * smoothstep(0.08, 0.85, h)
                         + (warp - 0.5) * 0.56 * smoothstep(0.14, 0.95, h);
        float strandWidth = mix(0.26, 0.11, laminarMix);
        float distMain = abs(uCentered - centerSway);
        float dMainN = distMain / strandWidth;
        float threadMain = exp(-(dMainN * dMainN) * 2.6);

        float distTwin = abs(uCentered + centerSway * 0.65 - 0.18 * sin(h * 11.0 - uTime * 2.1));
        float dTwinN = distTwin / (strandWidth * 1.25);
        float threadTwin = exp(-(dTwinN * dTwinN) * 2.4) * (1.0 - laminarMix);

        float wisp = max(threadMain, threadTwin * 0.72) * (0.42 + turb * 0.88);

        // Edge-free fade on all 4 borders
        float edgeMask = smoothstep(0.98, 0.52, abs(uCentered));
        float vertMask = smoothstep(0.0, 0.04, h) * pow(1.0 - smoothstep(0.38, 1.0, h), 1.35);
        float alpha = clamp(wisp * edgeMask * vertMask * 0.68, 0.0, 0.56);
        if (alpha < 0.01) discard;

        // Warm amber-ivory tint close to hot coal -> cool silvery blue-grey incense haze higher up
        vec3 warmEmberSmoke = vec3(0.86, 0.78, 0.68);
        vec3 coolSilverySmoke = vec3(0.76, 0.81, 0.88);
        vec3 col = mix(warmEmberSmoke, coolSilverySmoke, smoothstep(0.02, 0.32, h));
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  return cachedIncenseSmokeFilamentMat;
}

let cachedIncenseSmokePointsMat: THREE.ShaderMaterial | null = null;
function getIncenseSmokePointsMat(): THREE.ShaderMaterial {
  if (cachedIncenseSmokePointsMat) return cachedIncenseSmokePointsMat;
  cachedIncenseSmokePointsMat = new THREE.ShaderMaterial({
    uniforms: { uTime: SACRED_FLAME_UNIFORM_TIME },
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    vertexShader: `
      attribute vec4 aWisp; // x=phase, y=speed, z=swirlAmp, w=sizePx
      uniform float uTime;
      varying float vAge;
      varying float vRot;
      varying float vAlpha;

      void main() {
        float phase = aWisp.x;
        float speed = aWisp.y;
        float swirlAmp = aWisp.z;
        float baseSize = aWisp.w;

        float t = fract(uTime * speed + phase);
        vAge = t;
        float pRad = phase * 6.283185;
        vRot = pRad + t * 2.4;

        float spread = swirlAmp * (0.25 + pow(t, 1.18) * 1.45);
        float sw = uTime * 1.35 + pRad + t * 6.2;
        vec3 pos = vec3(
          position.x + sin(sw) * spread + pow(t, 1.25) * 0.028,
          position.y + 0.06 + pow(t, 0.88) * 0.48,
          position.z + cos(sw * 0.88 + 0.8) * spread
        );

        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        float camDist = max(0.18, -mvPos.z);
        float fadeIn = smoothstep(0.0, 0.14, t);
        float fadeOut = pow(1.0 - smoothstep(0.24, 1.0, t), 1.45);
        float nearFade = smoothstep(0.14, 0.38, camDist);
        float farFade = 1.0 - smoothstep(18.0, 42.0, camDist);
        vAlpha = fadeIn * fadeOut * nearFade * farFade * 0.34;

        gl_Position = projectionMatrix * mvPos;
        float worldPx = mix(10.0, 38.0, pow(t, 0.72)) * baseSize;
        gl_PointSize = clamp(worldPx / camDist, 2.0, 56.0);
      }
    `,
    fragmentShader: `
      varying float vAge;
      varying float vRot;
      varying float vAlpha;

      void main() {
        if (vAlpha < 0.006) discard;
        vec2 uv = gl_PointCoord - vec2(0.5);
        float c = cos(vRot);
        float s = sin(vRot);
        vec2 r = vec2(uv.x * c - uv.y * s, uv.x * s + uv.y * c);
        vec2 q = vec2(r.x * 1.45, r.y * 0.78);
        q += 0.13 * vec2(sin(q.y * 8.5 + vAge * 6.0), cos(q.x * 7.8 - vAge * 5.0));

        float dist = length(q) * 2.0;
        if (dist > 0.94) discard;
        float radial = pow(smoothstep(0.94, 0.06, dist), 1.65);
        float curlTex = 0.54 + 0.46 * sin(q.x * 10.5 + q.y * 7.0 + vAge * 4.5) * cos(q.y * 9.0 - q.x * 5.5);

        vec3 col = mix(vec3(0.84, 0.79, 0.72), vec3(0.76, 0.81, 0.88), smoothstep(0.0, 0.55, vAge));
        float alpha = clamp(radial * curlTex * vAlpha, 0.0, 0.30);
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  return cachedIncenseSmokePointsMat;
}

let cachedIncenseEmberShaderMat: THREE.ShaderMaterial | null = null;
function getIncenseEmberShaderMat(): THREE.ShaderMaterial {
  if (cachedIncenseEmberShaderMat) return cachedIncenseEmberShaderMat;
  cachedIncenseEmberShaderMat = new THREE.ShaderMaterial({
    uniforms: { uTime: SACRED_FLAME_UNIFORM_TIME },
    vertexShader: `
      varying vec3 vNormalV;
      varying vec3 vViewV;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vNormalV;
      varying vec3 vViewV;
      varying vec3 vLocalPos;
      void main() {
        float breath = 0.76 + 0.24 * sin(uTime * 3.1) * cos(uTime * 1.9);
        float tipHeat = smoothstep(0.002, -0.003, vLocalPos.x);
        float ndotv = clamp(dot(normalize(vNormalV), normalize(vViewV)), 0.0, 1.0);
        float heat = clamp(tipHeat * 0.7 + ndotv * 0.45, 0.0, 1.0) * breath;
        vec3 ashChar = vec3(0.14, 0.09, 0.07);
        vec3 cherryRed = vec3(0.95, 0.14, 0.01);
        vec3 orangeCoal = vec3(1.0, 0.48, 0.08);
        vec3 col = mix(ashChar, cherryRed, smoothstep(0.18, 0.56, heat));
        col = mix(col, orangeCoal, smoothstep(0.62, 0.96, heat));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return cachedIncenseEmberShaderMat;
}

export function createRealisticIncenseSmokePlume(): THREE.Group {
  const g = getBoudhaGateSharedCache();
  const group = new THREE.Group();
  group.userData.noMerge = true;
  group.userData.nonCollidable = true;

  // Layer 1: Continuous silky laminar-to-turbulent curling filament anchored at ember
  const filament = new THREE.Mesh(g.smokeFilamentGeo, getIncenseSmokeFilamentMat());
  filament.renderOrder = 4;
  filament.userData.noMerge = true;
  filament.userData.nonCollidable = true;
  group.add(filament);

  // Layer 2: Soft billowing turbulent smoke eddy particles dispersing upward
  const count = 42;
  const pos = new Float32Array(count * 3);
  const wisp = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const t = i / count;
    pos[i * 3] = 0;
    pos[i * 3 + 1] = 0;
    pos[i * 3 + 2] = 0;
    wisp[i * 4] = t; // phase
    wisp[i * 4 + 1] = 0.22 + (i % 5) * 0.025; // speed
    wisp[i * 4 + 2] = 0.014 + (i % 4) * 0.004; // swirlAmp
    wisp[i * 4 + 3] = 0.95 + (i % 3) * 0.22; // size scale
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  pGeo.setAttribute('aWisp', new THREE.BufferAttribute(wisp, 4));
  const points = new THREE.Points(pGeo, getIncenseSmokePointsMat());
  points.frustumCulled = false;
  points.renderOrder = 5;
  points.userData.noMerge = true;
  points.userData.nonCollidable = true;
  group.add(points);

  return group;
}

/**
 * Builds a museum-grade multi-part Tibetan Choeme Brass Butter Lamp:
 * scalloped brass offering saucer, 48-segment hollowed goblet, 32 relief lotus petals,
 * double pearl beading collars, engraved mantra relief band, turquoise/coral knop cabochons,
 * coiled brass wick holder, concave molten ghee bath, and realistic volumetric animated fire.
 */
export function buildDetailedChoemeButterLamp(
  mats: StupaPbrMaterials,
  scale = 1.0,
): THREE.Group {
  const g = getBoudhaGateSharedCache();
  const root = new THREE.Group();
  const brass = mats.hammeredBronzeBowlMat;
  const brightGold = mats.buddhaGoldMat;
  const bronze = mats.agedBronzeMat;
  const turq = mats.turquoiseVeinedMat;
  const coral = mats.coralNaturalMat;

  // 1. Turned Brass Lotus Offering Saucer seated flush at y = 0
  const saucer = new THREE.Mesh(g.choemeSaucerGeo, bronze);
  saucer.castShadow = true;
  saucer.receiveShadow = true;
  root.add(saucer);

  const gobletWrap = new THREE.Group();
  gobletWrap.position.y = 0.005;

  // 2. High-Resolution 48-Segment Hollowed Tibetan Choeme Chalice
  const goblet = new THREE.Mesh(g.choemeLampGeo, brass);
  goblet.castShadow = true;
  goblet.receiveShadow = true;
  gobletWrap.add(goblet);

  // 3. 16 Sculpted Relief Lotus Petals around Bell Foot + 16 Petals cradling Underside of Bowl
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const footPet = new THREE.Mesh(g.petalGeo, i % 2 === 0 ? brightGold : bronze);
    footPet.scale.set(0.115, 0.145, 0.105);
    footPet.position.set(Math.cos(a) * 0.051, 0.022, Math.sin(a) * 0.051);
    footPet.rotation.y = -a + Math.PI * 0.5;
    footPet.rotation.x = 0.72;
    gobletWrap.add(footPet);

    const bowlPet = new THREE.Mesh(g.petalGeo, i % 2 === 0 ? brightGold : brass);
    bowlPet.scale.set(0.14, 0.21, 0.12);
    bowlPet.position.set(Math.cos(a) * 0.052, 0.132, Math.sin(a) * 0.052);
    bowlPet.rotation.y = -a + Math.PI * 0.5;
    bowlPet.rotation.x = 0.92;
    gobletWrap.add(bowlPet);
  }

  // 4. Beaded Pearl Collars around Foot Base (24 beads) & Upper Chalice Rim (28 beads)
  for (let b = 0; b < 24; b++) {
    const a = (b / 24) * Math.PI * 2;
    const fBead = new THREE.Mesh(new THREE.SphereGeometry(0.0026, 8, 6), brightGold);
    fBead.position.set(Math.cos(a) * 0.062, 0.010, Math.sin(a) * 0.062);
    gobletWrap.add(fBead);
  }
  for (let b = 0; b < 28; b++) {
    const a = (b / 28) * Math.PI * 2;
    const rBead = new THREE.Mesh(new THREE.SphereGeometry(0.0028, 8, 6), brightGold);
    rBead.position.set(Math.cos(a) * 0.081, 0.168, Math.sin(a) * 0.081);
    gobletWrap.add(rBead);
  }

  // 5. Engraved Tibetan Mantra Waist Band & Knop Cabochon Gemstones
  const mantraBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.079, 0.070, 0.014, 36, 1, true),
    mats.engravedManiBrassMat,
  );
  mantraBand.position.y = 0.157;
  gobletWrap.add(mantraBand);

  const upperCollarRing = new THREE.Mesh(new THREE.TorusGeometry(0.023, 0.0032, 8, 28), brightGold);
  upperCollarRing.rotation.x = Math.PI * 0.5;
  upperCollarRing.position.y = 0.114;
  const lowerCollarRing = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0030, 8, 28), brightGold);
  lowerCollarRing.rotation.x = Math.PI * 0.5;
  lowerCollarRing.position.y = 0.045;
  gobletWrap.add(upperCollarRing, lowerCollarRing);

  for (let gIdx = 0; gIdx < 8; gIdx++) {
    const a = (gIdx / 8) * Math.PI * 2;
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.0046, 0.0014, 6, 12), brightGold);
    bezel.position.set(Math.cos(a) * 0.031, 0.078, Math.sin(a) * 0.031);
    bezel.rotation.y = -a + Math.PI * 0.5;
    const gem = new THREE.Mesh(
      new THREE.SphereGeometry(0.0038, 10, 8),
      gIdx % 2 === 0 ? turq : coral,
    );
    gem.scale.set(1.0, 1.0, 0.55);
    gem.position.set(Math.cos(a) * 0.032, 0.078, Math.sin(a) * 0.032);
    gem.rotation.y = -a + Math.PI * 0.5;
    gobletWrap.add(bezel, gem);
  }

  // 6. Coiled Brass Wick-Holder Pedestal + Concave Molten Ghee + Volumetric Turbulent Fire Rig
  const wickSupportBase = new THREE.Mesh(
    new THREE.TorusGeometry(0.0085, 0.0016, 8, 18),
    brightGold,
  );
  wickSupportBase.rotation.x = Math.PI * 0.5;
  wickSupportBase.position.y = 0.151;
  gobletWrap.add(wickSupportBase);

  const fireRig = createRealisticDiyoFireRig({
    flameRadius: 0.022,
    flameHeight: 0.092,
    includeGheeBowlRadius: 0.0575,
    includeWick: true,
    haloScale: 0.82,
    wickLeanZ: 0.04,
  });
  fireRig.position.y = 0.151;
  gobletWrap.add(fireRig);

  root.add(gobletWrap);
  root.scale.setScalar(scale);
  return root;
}

/**
 * Builds an ornate hanging brass Sukunda/Chhatri temple oil lantern suspended cleanly
 * by linked chain, hexagonal brass lattice cage, handmade Lokta paper shade, interior
 * oil flame, upturned pagoda eaves with corner bells, and crimson silk drop tassel.
 */
export function buildGateHangingLantern(dropLen: number, mats: StupaPbrMaterials): THREE.Group {
  const g = getBoudhaGateSharedCache();
  const root = new THREE.Group();
  const bronze = mats.agedBronzeMat;
  const gold = mats.hammeredBronzeBowlMat;

  const hookMount = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.034, 0.016, 12), bronze);
  hookMount.position.y = -0.006;
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.006, 8, 16), bronze);
  hook.position.y = -0.024;
  root.add(hookMount, hook);

  const linkCount = Math.max(3, Math.round(dropLen / 0.038));
  const step = dropLen / linkCount;
  for (let i = 0; i < linkCount; i++) {
    const link = new THREE.Mesh(g.lanternLinkGeo, i % 2 === 0 ? bronze : gold);
    link.position.y = -0.028 - (i + 0.5) * step;
    if (i % 2 === 1) link.rotation.y = Math.PI * 0.5;
    root.add(link);
  }

  const body = new THREE.Group();
  body.position.y = -dropLen - 0.145;

  // Top urn finial seated cleanly atop pagoda canopy & touching lowest chain link
  const urn = new THREE.Mesh(g.lanternUrnGeo, gold);
  urn.position.y = 0.095;
  const topLoop = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0045, 8, 14), gold);
  topLoop.position.y = 0.225;

  // Smooth 36-segment hammered bronze pagoda roof canopy + 6 corner eave ribs + bells
  const hood = new THREE.Mesh(g.lanternHoodGeo, gold);

  // Hexagonal translucent rice-paper shade
  const glass = new THREE.Mesh(g.lanternGlassGeo, mats.ricePaperLanternMat);
  glass.position.y = -0.112;

  // Turned 32-segment brass interior oil bowl + volumetric animated oil flame
  const interiorCup = new THREE.Mesh(g.lanternOilBowlGeo, gold);
  interiorCup.position.y = -0.196;
  const flame = createRealisticDiyoFireRig({
    flameRadius: 0.017,
    flameHeight: 0.072,
    includeGheeBowlRadius: 0.037,
    includeWick: true,
    haloScale: 0.85,
    wickLeanZ: 0.04,
  });
  flame.position.y = -0.190;

  // Molded upper & lower hexagonal brass cage collars aligned strictly to glass & corner struts
  const upperCollar = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.011, 10, 6), bronze);
  upperCollar.rotation.x = Math.PI * 0.5;
  upperCollar.rotation.z = Math.PI / 6;
  upperCollar.position.y = 0.002;

  const lowerRing = new THREE.Mesh(new THREE.TorusGeometry(0.104, 0.012, 10, 6), gold);
  lowerRing.rotation.x = Math.PI * 0.5;
  lowerRing.rotation.z = Math.PI / 6;
  lowerRing.position.y = -0.224;

  // Inverted lotus cup finial + ornate brass bell cap + flared crimson silk drop tassel
  const drop = new THREE.Mesh(g.lanternUrnGeo, bronze);
  drop.rotation.x = Math.PI;
  drop.scale.setScalar(0.85);
  drop.position.y = -0.222;
  const tasselCap = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.015, 0.018, 14), gold);
  tasselCap.position.y = -0.340;
  const tasselPearl = new THREE.Mesh(new THREE.SphereGeometry(0.010, 10, 8), mats.buddhaGoldMat);
  tasselPearl.position.y = -0.352;
  const tasselCord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.022, 0.084, 16), mats.crimsonBrocadeMat);
  tasselCord.position.y = -0.398;

  const upAxis = new THREE.Vector3(0, 1, 0);
  const placeSegmentRod = (
    pA: THREE.Vector3,
    pB: THREE.Vector3,
    rTop: number,
    rBot: number,
    mat: THREE.Material,
    radialSegs = 10,
  ) => {
    const dir = new THREE.Vector3().subVectors(pB, pA);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(pA, pB).multiplyScalar(0.5);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, len, radialSegs), mat);
    rod.position.copy(mid);
    rod.quaternion.setFromUnitVectors(upAxis, dir.normalize());
    return rod;
  };

  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) / 6) * Math.PI * 2;
    const aNext = ((i + 1.5) / 6) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const caN = Math.cos(aNext);
    const saN = Math.sin(aNext);

    const pTop = new THREE.Vector3(ca * 0.132, 0.002, sa * 0.132);
    const pBot = new THREE.Vector3(ca * 0.104, -0.224, sa * 0.104);
    const pTopN = new THREE.Vector3(caN * 0.132, 0.002, saN * 0.132);
    const pBotN = new THREE.Vector3(caN * 0.104, -0.224, saN * 0.104);

    // Exact corner-to-corner bronze strut seated inside sculpted corner finial bosses
    const strut = placeSegmentRod(pBot, pTop, 0.0078, 0.0068, bronze, 10);
    const topJoint = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 10, 8), gold);
    topJoint.position.copy(pTop);
    const botJoint = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), gold);
    botJoint.position.copy(pBot);

    // Exact-length Tibetan horizontal fretwork lattice bars & center vertical mullion (zero protruding ends)
    for (const frac of [0.28, 0.54]) {
      const fL = new THREE.Vector3().lerpVectors(pBot, pTop, frac);
      const fR = new THREE.Vector3().lerpVectors(pBotN, pTopN, frac);
      body.add(placeSegmentRod(fL, fR, 0.0038, 0.0038, bronze, 8));
    }
    const midTop = new THREE.Vector3().addVectors(pTop, pTopN).multiplyScalar(0.5);
    const midBot = new THREE.Vector3().addVectors(pBot, pBotN).multiplyScalar(0.5);
    body.add(placeSegmentRod(midBot, midTop, 0.0034, 0.0034, gold, 8));

    const faceCenter = new THREE.Vector3().lerpVectors(midBot, midTop, 0.42);
    const faceMedallion = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 8, 6), gold);
    faceMedallion.position.copy(faceCenter);

    // Upturned pagoda eave rib + corner tinkling Kinkini bell aligned with hex corner
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.012, 0.014), gold);
    rib.position.set(ca * 0.172, 0.036, sa * 0.172);
    rib.rotation.y = -a;
    rib.rotation.z = -0.28;

    const kBell = new THREE.Mesh(g.kinkiniBellGeo, gold);
    kBell.scale.setScalar(0.58);
    kBell.position.set(ca * 0.230, -0.025, sa * 0.230);
    body.add(strut, topJoint, botJoint, faceMedallion, rib, kBell);
  }

  body.add(
    urn,
    topLoop,
    hood,
    glass,
    interiorCup,
    flame,
    upperCollar,
    lowerRing,
    drop,
    tasselCap,
    tasselPearl,
    tasselCord,
  );
  root.add(body);
  return root;
}

/**
 * Builds an authentic multi-part Tibetan silk & brass drop tassel (gold suspension eyelet,
 * turned bell ferrule cap, pearl bead collar, and flared silk fringe skirt — zero upside-down spikes).
 */
export function buildTibetanSilkTassel(
  mats: StupaPbrMaterials,
  scale = 1.0,
  crimson = true,
): THREE.Group {
  const tg = new THREE.Group();
  const gold = mats.buddhaGoldMat;
  const brass = mats.hammeredBronzeBowlMat;
  const skirtMat = crimson ? mats.crimsonBrocadeMat : mats.buddhaGoldMat;

  const eyelet = new THREE.Mesh(new THREE.TorusGeometry(0.0055, 0.0016, 6, 12), gold);
  eyelet.position.y = -0.004;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.011, 0.014, 12), brass);
  cap.position.y = -0.014;
  const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.0072, 10, 8), gold);
  pearl.position.y = -0.024;
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.017, 0.048, 14), skirtMat);
  skirt.position.y = -0.050;
  const skirtBand = new THREE.Mesh(new THREE.TorusGeometry(0.0145, 0.0016, 6, 14), gold);
  skirtBand.rotation.x = Math.PI * 0.5;
  skirtBand.position.y = -0.068;

  tg.add(eyelet, cap, pearl, skirt, skirtBand);
  tg.scale.setScalar(scale);
  return tg;
}

/**
 * Builds a museum-grade miniature Nepalese gilded Votive Chaitya for merchant stalls:
 * stepped carved rosewood & brass lotus plinth, 16-petal lotus cushion, 48-seg gilded Garbha dome
 * with pearl garland & 4 directional Tathagata shrine niches, hand-painted Wisdom-Eye Harmika,
 * scalloped parasol canopy, 13-tier Chhatravali spire, and flame Gajur finial.
 */
export function buildMuseumVotiveChaitya(mats: StupaPbrMaterials): THREE.Group {
  const g = getBoudhaGateSharedCache();
  const root = new THREE.Group();
  const gold = mats.buddhaGoldMat;
  const brass = mats.hammeredBronzeBowlMat;
  const bronze = mats.agedBronzeMat;
  const deepTeak = mats.deepTeakWoodMat;
  const turq = mats.turquoiseVeinedMat;
  const coral = mats.coralNaturalMat;

  // 1. Stepped Carved Rosewood & Bronze Plinth seated flush at y = 0
  const baseFoot = new THREE.Mesh(new THREE.BoxGeometry(0.188, 0.018, 0.188), deepTeak);
  baseFoot.position.y = 0.009;
  const baseMid = new THREE.Mesh(new THREE.BoxGeometry(0.168, 0.016, 0.168), bronze);
  baseMid.position.y = 0.026;
  const baseCap = new THREE.Mesh(new THREE.BoxGeometry(0.174, 0.008, 0.174), gold);
  baseCap.position.y = 0.038;
  root.add(baseFoot, baseMid, baseCap);

  // 2. Circular Lotus Cushion + 16 Sculpted Gold Lotus Petals cradling Dome Base
  const lotusCollar = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.007, 10, 32), brass);
  lotusCollar.rotation.x = Math.PI * 0.5;
  lotusCollar.position.y = 0.044;
  root.add(lotusCollar);
  for (let p = 0; p < 16; p++) {
    const a = (p / 16) * Math.PI * 2;
    const pet = new THREE.Mesh(g.petalGeo, p % 2 === 0 ? gold : brass);
    pet.scale.set(0.11, 0.14, 0.10);
    pet.position.set(Math.cos(a) * 0.078, 0.048, Math.sin(a) * 0.078);
    pet.rotation.y = -a + Math.PI * 0.5;
    pet.rotation.x = 0.72;
    root.add(pet);
  }

  // 3. Smooth 48-Segment Mirror-Gilded Garbha Dome + Pearl Garland + 4 Cardinal Niches
  const domeScale = 0.22;
  const domeBaseY = 0.044;
  const dome = new THREE.Mesh(g.chaityaDomeGeo, gold);
  dome.scale.setScalar(domeScale);
  dome.position.y = domeBaseY;
  dome.castShadow = true;
  root.add(dome);

  const garlandY = domeBaseY + 0.044;
  const garlandR = 0.084;
  const garlandRing = new THREE.Mesh(new THREE.TorusGeometry(garlandR, 0.0022, 8, 36), bronze);
  garlandRing.rotation.x = Math.PI * 0.5;
  garlandRing.position.y = garlandY;
  root.add(garlandRing);
  for (let b = 0; b < 24; b++) {
    const a = (b / 24) * Math.PI * 2;
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.0024, 8, 6), gold);
    bead.position.set(Math.cos(a) * garlandR, garlandY, Math.sin(a) * garlandR);
    root.add(bead);
  }

  for (let d = 0; d < 4; d++) {
    const a = (d / 4) * Math.PI * 2;
    const niche = new THREE.Group();
    niche.position.set(Math.cos(a) * 0.083, domeBaseY + 0.028, Math.sin(a) * 0.083);
    niche.rotation.y = -a + Math.PI * 0.5;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.028, 0.007), bronze);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.010, 0.0024, 6, 14, Math.PI), gold);
    arch.position.set(0, 0.012, 0.003);
    const gem = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 8, 6), d % 2 === 0 ? turq : coral);
    gem.scale.set(1, 1.15, 0.55);
    gem.position.set(0, 0.0, 0.004);
    niche.add(frame, arch, gem);
    root.add(niche);
  }

  // 4. Stepped Harmika with Authentic Hand-Painted Buddha Wisdom Eyes + Cornice Collar
  const harmikaY = domeBaseY + 0.48 * domeScale; // 0.1496
  const harmikaCore = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.038, 0.068), mats.harmikaEyesMat);
  harmikaCore.position.y = harmikaY + 0.018;
  const harmikaBaseMold = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.008, 0.076), bronze);
  harmikaBaseMold.position.y = harmikaY + 0.002;
  const harmikaCapMold = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.009, 0.078), gold);
  harmikaCapMold.position.y = harmikaY + 0.039;
  root.add(harmikaCore, harmikaBaseMold, harmikaCapMold);

  // 5. Multi-Tier Chhatravali Spire + Scalloped Chhatra Parasol Canopy + Jewel Gajur
  const spireBaseY = harmikaY + 0.043;
  const spire = buildTibetanGoldenGajur(0.145, 0.028, gold, bronze, turq);
  spire.position.y = spireBaseY;
  const parasol = new THREE.Mesh(g.chaityaCanopyGeo, brass);
  parasol.scale.setScalar(0.32);
  parasol.position.y = spireBaseY + 0.104;
  root.add(spire, parasol);

  return root;
}

/**
 * Builds a high-detail sculpted corner Kinkini temple bell assembly suspended from y = 0
 * (mounting plate flush under eave soffit -> 3-link bronze chain -> chased lotus shoulder ->
 * 32-segment hammered bronze bell body with gilded waist cordons -> spherical clapper &
 * embossed Pipal-leaf wind-catcher pendulum).
 */
export function buildDetailedKinkiniBellAssembly(
  mats: StupaPbrMaterials,
  scale = 1.0,
): THREE.Group {
  const g = getBoudhaGateSharedCache();
  const root = new THREE.Group();
  const bronze = mats.agedBronzeMat;
  const bellBronze = mats.hammeredBronzeBowlMat;
  const gold = mats.gildedCopperMat;
  const brightGold = mats.buddhaGoldMat;

  const soffitPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.036, 0.012, 16),
    bronze,
  );
  soffitPlate.position.y = -0.004;

  const topEye = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0042, 8, 16), bronze);
  topEye.position.y = -0.018;
  root.add(soffitPlate, topEye);

  for (let i = 0; i < 3; i++) {
    const link = new THREE.Mesh(g.lanternLinkGeo, bronze);
    link.position.y = -0.038 - i * 0.024;
    if (i % 2 === 1) link.rotation.y = Math.PI * 0.5;
    root.add(link);
  }

  const bellTopY = -0.104;
  const crownLoop = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0045, 8, 16), brightGold);
  crownLoop.position.y = bellTopY + 0.008;

  const crownCap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.030, 0.014, 20), brightGold);
  crownCap.position.y = bellTopY - 0.006;

  const bellBody = new THREE.Mesh(g.detailedKinkiniBellGeo, bellBronze);
  bellBody.position.y = bellTopY - 0.142;
  bellBody.castShadow = true;

  const waistCordonUpper = new THREE.Mesh(new THREE.TorusGeometry(0.047, 0.0042, 8, 28), gold);
  waistCordonUpper.rotation.x = Math.PI * 0.5;
  waistCordonUpper.position.y = bellTopY - 0.062;

  const waistCordonLower = new THREE.Mesh(new THREE.TorusGeometry(0.059, 0.0046, 8, 28), brightGold);
  waistCordonLower.rotation.x = Math.PI * 0.5;
  waistCordonLower.position.y = bellTopY - 0.112;

  const clapperStem = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.105, 8), bronze);
  clapperStem.position.y = bellTopY - 0.125;

  const clapperBall = new THREE.Mesh(new THREE.SphereGeometry(0.0135, 12, 10), brightGold);
  clapperBall.position.y = bellTopY - 0.154;

  const leafLink = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0028, 6, 12), bronze);
  leafLink.rotation.y = Math.PI * 0.5;
  leafLink.position.y = bellTopY - 0.172;

  const pipalLeaf = new THREE.Mesh(g.pipalLeafGeo, brightGold);
  pipalLeaf.position.y = bellTopY - 0.176;

  root.add(
    crownLoop,
    crownCap,
    bellBody,
    waistCordonUpper,
    waistCordonLower,
    clapperStem,
    clapperBall,
    leafLink,
    pipalLeaf,
  );
  root.scale.setScalar(scale);
  return root;
}

/**
 * Builds a carved diagonal Newari-Tibetan Tundal roof strut with stepped lotus bracket base,
 * carved vermilion-and-gold Salabhanjika deity relief, and sculpted Makara-scroll upper bracket
 * tucked strictly at y <= len so zero geometry ever pokes above the sloped roof soffit.
 */
export function buildTibetanTundalStrut(
  len: number,
  mats: StupaPbrMaterials,
): THREE.Group {
  const g = getBoudhaGateSharedCache();
  const strut = new THREE.Group();

  const beamLen = Math.max(0.32, len - 0.045);
  const beam = new THREE.Mesh(
    createUvScaledBox(0.138, beamLen, 0.145, 0.5, 0.8),
    mats.carvedTeakWoodMat,
  );
  beam.position.y = beamLen * 0.5;
  beam.castShadow = true;

  const frontTrim = new THREE.Mesh(
    createUvScaledBox(0.104, beamLen * 0.72, 0.048, 0.4, 0.6),
    mats.tibetanVermilionWoodMat,
  );
  frontTrim.position.set(0, len * 0.48, 0.082);

  const lowerLotus = new THREE.Mesh(g.lotusDropGeo, mats.gildedCopperMat);
  lowerLotus.scale.set(1.45, 1.35, 1.45);
  lowerLotus.position.set(0, 0.02, 0.036);

  const waistBand = new THREE.Mesh(new THREE.BoxGeometry(0.150, 0.042, 0.162), mats.agedBronzeMat);
  waistBand.position.set(0, len * 0.24, 0.008);

  const midSculpt = new THREE.Mesh(new THREE.SphereGeometry(0.076, 14, 10), mats.gildedCopperMat);
  midSculpt.scale.set(0.84, 1.58, 0.72);
  midSculpt.position.set(0, len * 0.48, 0.118);

  const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.009, 6, 14), mats.buddhaGoldMat);
  collarRing.rotation.x = Math.PI * 0.35;
  collarRing.position.set(0, len * 0.57, 0.125);

  const crownHead = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), mats.turquoiseCabochonMat);
  crownHead.position.set(0, len * 0.62, 0.128);

  const mukutaCrown = new THREE.Mesh(g.flameGeo, mats.buddhaGoldMat);
  mukutaCrown.scale.set(0.55, 0.68, 0.55);
  mukutaCrown.position.set(0, len * 0.67, 0.124);

  const upperCorbel = new THREE.Mesh(g.tundalScrollCorbelGeo, mats.gildedCopperMat);
  upperCorbel.position.set(0, len - 0.01, -0.006);

  strut.add(
    beam,
    frontTrim,
    lowerLotus,
    waistBand,
    midSculpt,
    collarRing,
    crownHead,
    mukutaCrown,
    upperCorbel,
  );
  return strut;
}

/**
 * Builds an anatomical museum-grade Nepalese Shakyamuni (Gautam Buddha) statue in
 * Bhumisparsha Mudra (earth-touching right hand + left hand cradling golden Patra alms bowl)
 * seated in Padmasana on a plump chased gilded-bronze lotus throne with beaded Muktavali rim,
 * featuring cold-gold UV-painted serene face, sculpted elongated ears, deep indigo snail-shell
 * Dakshinavarta curls & Ushnisha, Trivali neck rings, and chased floral brocade Sanghati robes.
 */
export function buildSculptedDhyaniBuddha(
  mats: StupaPbrMaterials,
  options: {
    scale?: number;
    reliefFlattenZ?: number;
    includePrabhamandala?: boolean;
  } = {},
): THREE.Group {
  const { scale = 1.0, reliefFlattenZ = 1.0, includePrabhamandala = false } = options;
  const g = getBoudhaGateSharedCache();
  const root = new THREE.Group();

  const gold = mats.gildedCopperMat;
  const brightGold = mats.buddhaGoldMat;
  const grooveGold = mats.buddhaPedestalGrooveMat;
  const brocade = mats.buddhaBrocadeTrimMat;
  const faceMat = mats.buddhaFaceMat;
  const hairMat = mats.buddhaIndigoHairMat;
  const coral = mats.coralCabochonMat;
  const turq = mats.turquoiseCabochonMat;

  // 1. Optional Prabhamandala Halo (only when explicitly enabled on architectural Torana gables)
  if (includePrabhamandala) {
    const haloZ = -0.145;
    const bodyHaloY = 0.465;

    const haloDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.305, 0.016, 28), grooveGold);
    haloDisc.rotation.x = Math.PI * 0.5;
    haloDisc.position.set(0, bodyHaloY, haloZ);

    const outerRim = new THREE.Mesh(new THREE.TorusGeometry(0.310, 0.018, 8, 32), brightGold);
    outerRim.position.set(0, bodyHaloY, haloZ + 0.012);

    const midRim = new THREE.Mesh(new THREE.TorusGeometry(0.248, 0.008, 6, 28), gold);
    midRim.position.set(0, bodyHaloY, haloZ + 0.013);
    root.add(haloDisc, outerRim, midRim);

    for (let i = 0; i <= 12; i++) {
      const ang = 0.02 * Math.PI + (i / 12) * 0.96 * Math.PI;
      const flame = new THREE.Mesh(g.flameGeo, i % 2 === 0 ? brightGold : gold);
      flame.scale.set(0.38, 0.44, 0.38);
      flame.position.set(Math.cos(ang) * 0.320, bodyHaloY + Math.sin(ang) * 0.320, haloZ + 0.011);
      flame.rotation.z = ang - Math.PI * 0.5;
      root.add(flame);

      if (i % 2 === 1) {
        const stud = new THREE.Mesh(
          new THREE.SphereGeometry(0.013, 7, 6),
          i % 4 === 1 ? turq : coral,
        );
        stud.scale.set(1, 1, 0.55);
        stud.position.set(Math.cos(ang) * 0.278, bodyHaloY + Math.sin(ang) * 0.278, haloZ + 0.018);
        root.add(stud);
      }
    }

    const headHaloY = 0.615;
    const headHaloDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.014, 22), grooveGold);
    headHaloDisc.rotation.x = Math.PI * 0.5;
    headHaloDisc.position.set(0, headHaloY, haloZ + 0.022);
    const headHaloRim = new THREE.Mesh(new THREE.TorusGeometry(0.140, 0.010, 7, 24), brightGold);
    headHaloRim.position.set(0, headHaloY, haloZ + 0.029);
    root.add(headHaloDisc, headHaloRim);
  }

  // 2. Museum-Grade Double Lotus Pedestal (Stepped Plinth, 2 Tiers of Lotus Petals, Dark-Gold Petal Grooves & Thin Beaded Top Rim)
  const throneGroup = new THREE.Group();
  const baseStep = new THREE.Mesh(g.buddhaThroneBaseGeo, brightGold);
  baseStep.castShadow = true;

  const basePlinthGroove = new THREE.Mesh(new THREE.TorusGeometry(0.214, 0.004, 6, 32), grooveGold);
  basePlinthGroove.rotation.x = Math.PI * 0.5;
  basePlinthGroove.position.y = 0.026;

  // Recessed lotus core in slightly darker gold so spaces between carved petals have authentic depth
  const lotusCore = new THREE.Mesh(g.buddhaLotusCoreGeo, grooveGold);
  lotusCore.position.y = 0.052;
  lotusCore.castShadow = true;

  const seatCushion = new THREE.Mesh(new THREE.CylinderGeometry(0.236, 0.232, 0.016, 32), brightGold);
  seatCushion.position.y = 0.168;

  const upperSeatFillet = new THREE.Mesh(new THREE.TorusGeometry(0.238, 0.005, 6, 32), grooveGold);
  upperSeatFillet.rotation.x = Math.PI * 0.5;
  upperSeatFillet.position.y = 0.167;

  const lowerSeatFillet = new THREE.Mesh(new THREE.TorusGeometry(0.236, 0.0045, 6, 32), grooveGold);
  lowerSeatFillet.rotation.x = Math.PI * 0.5;
  lowerSeatFillet.position.y = 0.156;

  throneGroup.add(baseStep, basePlinthGroove, lotusCore, seatCushion, upperSeatFillet, lowerSeatFillet);

  // Two tiers of carved gilded lotus petals + small pointed guard petals tucked in gaps
  const petalCount = 16;
  for (let i = 0; i < petalCount; i++) {
    const a = (i / petalCount) * Math.PI * 2;
    const sinA = Math.sin(a);
    const cosA = Math.cos(a);

    // Upper plump curved main lotus petal
    const upperPetal = new THREE.Mesh(g.buddhaThronePetalGeo, brightGold);
    upperPetal.scale.set(1.06, 1.02, 1.05);
    upperPetal.position.set(sinA * 0.228, 0.068, cosA * 0.228);
    upperPetal.rotation.y = a;
    upperPetal.rotation.x = 0.08;
    throneGroup.add(upperPetal);

    // Lower outward lotus petal row along bottom edge
    const aOff = a + Math.PI / petalCount;
    const sinB = Math.sin(aOff);
    const cosB = Math.cos(aOff);
    const lowerPetal = new THREE.Mesh(g.buddhaThronePetalGeo, brightGold);
    lowerPetal.scale.set(0.92, 0.44, 0.88);
    lowerPetal.position.set(sinB * 0.220, 0.084, cosB * 0.220);
    lowerPetal.rotation.y = aOff;
    lowerPetal.rotation.x = Math.PI - 0.24;
    throneGroup.add(lowerPetal);

    // Guard petal tip peeking gracefully between main petals (just like the reference)
    const guardPetal = new THREE.Mesh(g.buddhaThronePetalGeo, grooveGold);
    guardPetal.scale.set(0.42, 0.34, 0.56);
    guardPetal.position.set(sinB * 0.224, 0.118, cosB * 0.224);
    guardPetal.rotation.y = aOff;
    guardPetal.rotation.x = 0.16;
    throneGroup.add(guardPetal);
  }

  // Thin crisp beaded rim circling upper edge of lotus pedestal
  const pearlCount = 52;
  const pearlGeo = new THREE.SphereGeometry(0.0050, 6, 5);
  for (let p = 0; p < pearlCount; p++) {
    const pa = (p / pearlCount) * Math.PI * 2;
    const pearl = new THREE.Mesh(pearlGeo, brightGold);
    pearl.position.set(Math.sin(pa) * 0.241, 0.162, Math.cos(pa) * 0.241);
    throneGroup.add(pearl);
  }

  throneGroup.scale.set(1.22, 1.0, 0.86 * reliefFlattenZ);
  root.add(throneGroup);

  // 3. Sculpted Shakyamuni Figure seated in Vajrasana at y = 0.174
  const fig = new THREE.Group();
  fig.position.y = 0.174;
  fig.scale.set(1.0, 1.0, reliefFlattenZ);

  // Vajrasana Crossed Legs, Thighs, Visible Folded Feet & Soft Robe Folds
  const lap = new THREE.Mesh(g.buddhaLapGeo, brightGold);
  lap.scale.set(1.16, 1.0, 0.84);
  lap.castShadow = true;
  const thighR = new THREE.Mesh(g.buddhaThighRightGeo, brightGold);
  thighR.castShadow = true;
  const thighL = new THREE.Mesh(g.buddhaThighLeftGeo, brightGold);
  thighL.castShadow = true;
  const robeFan = new THREE.Mesh(g.buddhaRobeDrapeGeo, brightGold);
  const ankleTrimR = new THREE.Mesh(g.buddhaAnkleTrimRightGeo, brocade);
  const ankleTrimL = new THREE.Mesh(g.buddhaAnkleTrimLeftGeo, brocade);
  fig.add(lap, thighR, thighL, robeFan, ankleTrimR, ankleTrimL);

  // Visible upturned feet resting smoothly on opposite thighs
  for (const sx of [-1, 1]) {
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.029, 10, 8), brightGold);
    foot.scale.set(1.48, 0.44, 0.72);
    foot.position.set(sx * 0.072, 0.078, 0.068);
    foot.rotation.y = sx * 0.34;
    fig.add(foot);
  }

  // Smooth Broad-Shouldered Torso + 3 Delicate Trivali Neck Creases
  const torso = new THREE.Mesh(g.buddhaTorsoGeo, brightGold);
  torso.scale.set(1.06, 1.0, 0.82);
  torso.position.y = 0.068;
  torso.castShadow = true;
  fig.add(torso);

  for (let r = 0; r < 3; r++) {
    const trivali = new THREE.Mesh(new THREE.TorusGeometry(0.039, 0.0017, 6, 20), grooveGold);
    trivali.rotation.x = Math.PI * 0.5;
    trivali.scale.set(1.05, 0.82, 1.0);
    trivali.position.y = 0.388 + r * 0.011;
    fig.add(trivali);
  }

  // Contour-Hugging Lower Chest Monastic Wrap (Antaravasaka) + Left-Shoulder Sanghati & Darker Engraved Scroll Borders
  const antaravasaka = new THREE.Mesh(g.buddhaAntaravasakaGeo, brightGold);
  antaravasaka.position.y = 0.068;

  // Fine darker engraved scroll edge bands along upper & lower Antaravasaka borders
  const antarTopTrim = new THREE.Mesh(new THREE.TorusGeometry(0.123, 0.0034, 6, 28), brocade);
  antarTopTrim.rotation.x = Math.PI * 0.5;
  antarTopTrim.scale.set(1.06, 0.82, 1.0);
  antarTopTrim.position.y = 0.284;

  const antarBotTrim = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.0034, 6, 28), brocade);
  antarBotTrim.rotation.x = Math.PI * 0.5;
  antarBotTrim.scale.set(1.06, 0.82, 1.0);
  antarBotTrim.position.y = 0.196;

  const sanghatiTrim = new THREE.Mesh(g.buddhaSanghatiTrimGeo, brocade);
  sanghatiTrim.position.y = 0.068;

  const rightShoulderTrim = new THREE.Mesh(g.buddhaRightShoulderTrimGeo, brocade);
  rightShoulderTrim.position.y = 0.068;
  const rightShoulderTrimTip = new THREE.Mesh(new THREE.SphereGeometry(0.0047, 6, 5), brocade);
  rightShoulderTrimTip.position.set(-0.146, 0.184 + 0.068, 0.014);

  const leftMantle = new THREE.Mesh(g.buddhaLeftMantleGeo, brightGold);
  leftMantle.position.y = 0.068;

  // Engraved scroll band hugging left bicep & bottom edge of draped sleeve + forearm cuff
  const leftBicepBand = new THREE.Mesh(new THREE.TorusGeometry(0.0385, 0.0046, 6, 18), brocade);
  leftBicepBand.rotation.x = Math.PI * 0.5;
  leftBicepBand.rotation.y = 0.10;
  leftBicepBand.position.set(0.150, 0.240, 0.014);

  const leftCuffBand = new THREE.Mesh(new THREE.TorusGeometry(0.029, 0.0044, 6, 14), brocade);
  leftCuffBand.rotation.x = Math.PI * 0.25;
  leftCuffBand.rotation.y = -0.65;
  leftCuffBand.position.set(0.118, 0.132, 0.066);

  // Smooth rounded shoulder joint spheres blending arms seamlessly into torso deltoids
  for (const [sx, rS] of [[-1, 0.0365], [1, 0.0385]] as Array<[number, number]>) {
    const shCap = new THREE.Mesh(new THREE.SphereGeometry(rS, 14, 12), brightGold);
    shCap.scale.set(1.04, 0.96, 0.92);
    shCap.position.set(sx * 0.114, 0.304, 0.004);
    fig.add(shCap);
  }

  fig.add(
    antaravasaka,
    antarTopTrim,
    antarBotTrim,
    sanghatiTrim,
    rightShoulderTrim,
    rightShoulderTrimTip,
    leftMantle,
    leftBicepBand,
    leftCuffBand,
  );

  // 4. Bhumisparsha Mudra Right Arm + Sculpted Hand & 5 Tapering Fingers Hugging Knee + Left Palm-Up Hand Holding Bowl
  const armR = new THREE.Mesh(g.buddhaArmRightGeo, brightGold);
  armR.position.y = 0.068;
  armR.castShadow = true;

  const armL = new THREE.Mesh(g.buddhaArmLeftGeo, brightGold);
  armL.position.y = 0.068;
  armL.castShadow = true;
  fig.add(armR, armL);

  // Right Bhumisparsha Hand resting naturally over front of right knee, 5 closely gathered tapering fingers touching lotus base
  const rightHandGroup = new THREE.Group();
  rightHandGroup.position.set(-0.138, 0.078, 0.132);
  rightHandGroup.rotation.z = -0.05;

  const rightPalm = new THREE.Mesh(new THREE.SphereGeometry(0.0175, 12, 10), brightGold);
  rightPalm.scale.set(0.98, 1.38, 0.54);
  rightPalm.rotation.x = 0.22;
  rightHandGroup.add(rightPalm);

  const fingerSpecs: Array<{ x: number; len: number; splay: number }> = [
    { x: -0.0110, len: 0.048, splay: -0.0012 }, // pinky
    { x: -0.0037, len: 0.057, splay: -0.0004 }, // ring
    { x: 0.0037, len: 0.061, splay: 0.0004 }, // middle
    { x: 0.0110, len: 0.055, splay: 0.0012 }, // index
  ];
  for (const fs of fingerSpecs) {
    const fGeo = createVariableRadiusCurveLimbGeo(
      [
        new THREE.Vector3(fs.x, -0.010, 0.006),
        new THREE.Vector3(fs.x + fs.splay * 0.4, -0.010 - fs.len * 0.46, 0.012),
        new THREE.Vector3(fs.x + fs.splay, -0.010 - fs.len, 0.006),
      ],
      [0.0040, 0.0034, 0.0025],
      10,
      7,
    );
    const fingerMesh = new THREE.Mesh(fGeo, brightGold);
    const tipCap = new THREE.Mesh(new THREE.SphereGeometry(0.0025, 6, 5), brightGold);
    tipCap.position.set(fs.x + fs.splay, -0.010 - fs.len, 0.006);
    rightHandGroup.add(fingerMesh, tipCap);
  }
  // Slender inner thumb tucked gracefully along index edge
  const thumbGeo = createVariableRadiusCurveLimbGeo(
    [
      new THREE.Vector3(0.012, 0.004, 0.004),
      new THREE.Vector3(0.0185, -0.014, 0.007),
      new THREE.Vector3(0.018, -0.030, 0.005),
    ],
    [0.0042, 0.0035, 0.0026],
    8,
    7,
  );
  const rightThumb = new THREE.Mesh(thumbGeo, brightGold);
  const thumbTip = new THREE.Mesh(new THREE.SphereGeometry(0.0026, 6, 5), brightGold);
  thumbTip.position.set(0.018, -0.030, 0.005);
  rightHandGroup.add(rightThumb, thumbTip);
  fig.add(rightHandGroup);

  // Left Upward-Turned Open Hand with clearly visible fingers cradling the Round Golden Patra Alms Bowl
  const leftHandGroup = new THREE.Group();
  leftHandGroup.position.set(0.022, 0.106, 0.102);
  const leftPalm = new THREE.Mesh(new THREE.SphereGeometry(0.021, 10, 8), brightGold);
  leftPalm.scale.set(1.22, 0.36, 0.96);
  leftHandGroup.add(leftPalm);

  for (let lf = 0; lf < 4; lf++) {
    const fz = -0.002 + lf * 0.0085;
    const lFingerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.006, -0.003, fz),
      new THREE.Vector3(-0.026, -0.002, fz + 0.012),
      new THREE.Vector3(-0.044, 0.006, fz + 0.015),
    ]);
    const lFinger = new THREE.Mesh(new THREE.TubeGeometry(lFingerCurve, 6, 0.0029, 5, false), brightGold);
    leftHandGroup.add(lFinger);
  }
  const leftThumbCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.002, 0.002, 0.016),
    new THREE.Vector3(-0.018, 0.009, 0.028),
    new THREE.Vector3(-0.030, 0.016, 0.026),
  ]);
  const leftThumb = new THREE.Mesh(new THREE.TubeGeometry(leftThumbCurve, 6, 0.0030, 5, false), brightGold);
  leftHandGroup.add(leftThumb);

  const patra = new THREE.Mesh(g.buddhaPatraGeo, brightGold);
  patra.position.set(-0.022, 0.006, 0.002);
  patra.castShadow = true;
  leftHandGroup.add(patra);
  fig.add(leftHandGroup);

  // 5. Warm Polished-Gold Serene Oval Head, Raised Urna, Long Slender Earlobes, Matte Blue-Black Snail Curls & Tall Ushnisha
  const headY = 0.468;
  const headZ = 0.008;

  const head = new THREE.Mesh(g.buddhaHeadGeo, faceMat);
  head.position.set(0, headY, headZ);
  head.castShadow = true;

  // Tiny 3D raised Urna dot between eyebrows
  const urnaDot = new THREE.Mesh(new THREE.SphereGeometry(0.0030, 8, 6), hairMat);
  urnaDot.scale.set(1.0, 1.0, 0.65);
  urnaDot.position.set(0, headY + 0.025, headZ + 0.0715);

  // Matte Dark Blue-Black Hair Dome & Temple Sweeps completely sealing scalp beneath curls
  const hairCap = new THREE.Mesh(g.buddhaHairCapGeo, hairMat);
  hairCap.position.set(0, headY + 0.016, headZ - 0.002);
  hairCap.rotation.x = -0.22;

  for (const sx of [-1, 1]) {
    const temple = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), hairMat);
    temple.scale.set(0.55, 1.38, 0.94);
    temple.position.set(sx * 0.062, headY + 0.022, headZ + 0.016);
    fig.add(temple);
  }

  // Tall pointed Ushnisha + tiny gold tip
  const ushnisha = new THREE.Mesh(g.buddhaUshnishaGeo, hairMat);
  ushnisha.position.set(0, headY + 0.106, headZ - 0.004);

  const crestFinial = new THREE.Mesh(g.buddhaCrestGeo, brightGold);
  crestFinial.position.set(0, headY + 0.138, headZ - 0.004);
  fig.add(head, urnaDot, hairCap, ushnisha, crestFinial);

  // Long Slender Sculpted Earlobes tucked naturally close alongside cheeks, hanging nearly to shoulders
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(g.buddhaEarGeo, brightGold);
    ear.position.set(sx * 0.070, headY - 0.012, headZ - 0.008);
    ear.rotation.set(0.06, sx > 0 ? 0.50 : Math.PI - 0.50, sx * -0.04);
    fig.add(ear);
  }

  // Tightly Packed Dark Blue-Black Snail Curls covering whole dome edge-to-edge (6 concentric rings)
  const curlRingSpecs: Array<{
    latAngle: number;
    count: number;
    rScale: number;
  }> = [
    { latAngle: 0.45 * Math.PI, count: 32, rScale: 0.97 }, // crisp dense hairline above forehead & temples
    { latAngle: 0.37 * Math.PI, count: 30, rScale: 0.99 },
    { latAngle: 0.29 * Math.PI, count: 24, rScale: 1.00 },
    { latAngle: 0.21 * Math.PI, count: 18, rScale: 1.00 },
    { latAngle: 0.13 * Math.PI, count: 12, rScale: 1.00 },
    { latAngle: 0.05 * Math.PI, count: 6, rScale: 1.00 },
  ];
  const cosT = Math.cos(-0.22);
  const sinT = Math.sin(-0.22);
  for (const ring of curlRingSpecs) {
    for (let c = 0; c < ring.count; c++) {
      const az = (c / ring.count) * Math.PI * 2 + ring.latAngle * 0.35;
      const cx0 = Math.sin(ring.latAngle) * Math.sin(az) * 0.078 * ring.rScale;
      const cy0 = Math.cos(ring.latAngle) * 0.088 * ring.rScale;
      const cz0 = Math.sin(ring.latAngle) * Math.cos(az) * 0.082 * ring.rScale;
      const cy = cy0 * cosT - cz0 * sinT;
      const cz = cy0 * sinT + cz0 * cosT;

      const curl = new THREE.Mesh(g.buddhaCurlGeo, hairMat);
      curl.position.set(cx0, headY + 0.016 + cy, headZ - 0.002 + cz);
      fig.add(curl);
    }
  }

  // Additional temple sideburn curls framing above ears
  for (const sx of [-1, 1]) {
    for (let t = 0; t < 3; t++) {
      const tc = new THREE.Mesh(g.buddhaCurlGeo, hairMat);
      tc.position.set(sx * 0.068, headY + 0.032 - t * 0.012, headZ + 0.022 - t * 0.004);
      fig.add(tc);
    }
  }

  // Dense Tight Snail Curls wrapping the Tall Pointed Ushnisha (3 concentric rings)
  for (const [uLat, uCount] of [
    [0.42 * Math.PI, 14],
    [0.27 * Math.PI, 10],
    [0.13 * Math.PI, 5],
  ] as Array<[number, number]>) {
    for (let c = 0; c < uCount; c++) {
      const az = (c / uCount) * Math.PI * 2 + uLat;
      const curl = new THREE.Mesh(g.buddhaCurlGeo, hairMat);
      curl.scale.setScalar(0.84);
      curl.position.set(
        Math.sin(uLat) * Math.sin(az) * 0.028,
        headY + 0.106 + Math.cos(uLat) * 0.034,
        headZ - 0.004 + Math.sin(uLat) * Math.cos(az) * 0.028,
      );
      fig.add(curl);
    }
  }

  root.add(fig);
  root.scale.setScalar(scale);
  return root;
}

/**
 * Builds a projecting sculpted Newari-Tibetan Gilded Torana Tympanum + Kirtimukha crest +
 * Makara-scroll horseshoe arch + central Dhyani Buddha relief on a Double-Lotus throne.
 */
export function buildTibetanToranaPediment(
  scale: number,
  mats: StupaPbrMaterials,
  opts?: { dormerDepth?: number },
): THREE.Group {
  const g = getBoudhaGateSharedCache();
  const dormerDepth = opts?.dormerDepth ?? 1.88;
  const torana = new THREE.Group();
  const gold = mats.gildedCopperMat;
  const brightGold = mats.buddhaGoldMat;
  const bronze = mats.agedBronzeMat;
  const teak = mats.carvedTeakWoodMat;
  const vermilion = mats.tibetanVermilionWoodMat;
  const turq = mats.turquoiseCabochonMat;
  const coral = mats.coralCabochonMat;

  // 1. Carved horizontal Torana sill beam with gilded molding
  const sill = new THREE.Mesh(createUvScaledBox(3.36, 0.14, 0.24, 1.0, 0.4), teak);
  sill.position.set(0, 0.07, 0.04);
  const sillGold = new THREE.Mesh(new THREE.BoxGeometry(3.28, 0.075, 0.26), gold);
  sillGold.position.set(0, 0.11, 0.05);
  torana.add(sill, sillGold);

  // 2. Sculpted semi-elliptical back tympanum panel + pitched Nepalese Gable Dormer Bonnet
  const archRx = 1.48;
  const archRy = 1.06;
  const tympShape = new THREE.Shape();
  tympShape.moveTo(-archRx, 0);
  for (let i = 0; i <= 28; i++) {
    const theta = Math.PI - (i / 28) * Math.PI;
    tympShape.lineTo(Math.cos(theta) * archRx, Math.sin(theta) * archRy);
  }
  tympShape.closePath();
  const tympGeo = new THREE.ExtrudeGeometry(tympShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.02,
    bevelThickness: 0.02,
  });
  tympGeo.translate(0, 0, -0.06);
  tympGeo.computeVertexNormals();
  const tympanumBack = new THREE.Mesh(tympGeo, vermilion);
  tympanumBack.position.set(0, 0.15, 0.02);
  tympanumBack.castShadow = true;

  // Arched Nepalese Jhingati Gable Dormer Bonnet cleanly spanning ABOVE tympanumBack & outerRim
  const dormerShape = new THREE.Shape();
  dormerShape.moveTo(-1.74, 0.20);
  dormerShape.bezierCurveTo(-1.60, 1.04, -0.84, 1.44, 0.0, 1.58);
  dormerShape.bezierCurveTo(0.84, 1.44, 1.60, 1.04, 1.74, 0.20);
  dormerShape.lineTo(1.62, 0.08);
  dormerShape.bezierCurveTo(1.50, 0.88, 0.78, 1.28, 0.0, 1.42);
  dormerShape.bezierCurveTo(-0.78, 1.28, -1.50, 0.88, -1.62, 0.08);
  dormerShape.closePath();
  const dormerGeo = new THREE.ExtrudeGeometry(dormerShape, {
    depth: dormerDepth,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: 0.015,
    bevelThickness: 0.015,
  });
  dormerGeo.translate(0, 0, -(dormerDepth - 0.04));
  dormerGeo.computeVertexNormals();
  const dormerRoof = new THREE.Mesh(dormerGeo, mats.jhingatiRoofMat);
  dormerRoof.castShadow = true;

  const ridgeLen = Math.max(0.14, dormerDepth - 0.02);
  const dormerRidgeBar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, ridgeLen), gold);
  dormerRidgeBar.position.set(0, 1.58, -dormerDepth * 0.5 + 0.04);

  // Tapered interior brace tucked strictly beneath dormer roof underside (never pokes through dormer!)
  const braceShape = new THREE.Shape();
  braceShape.moveTo(-1.46, 0.10);
  braceShape.bezierCurveTo(-1.38, 0.80, -0.72, 1.18, 0.0, 1.32);
  braceShape.bezierCurveTo(0.72, 1.18, 1.38, 0.80, 1.46, 0.10);
  braceShape.closePath();
  const braceDepth = Math.max(0.08, dormerDepth - 0.18);
  const braceGeo = new THREE.ExtrudeGeometry(braceShape, {
    depth: braceDepth,
    bevelEnabled: false,
  });
  braceGeo.translate(0, 0, -(braceDepth + 0.08));
  braceGeo.computeVertexNormals();
  const tympanumBrace = new THREE.Mesh(braceGeo, teak);
  torana.add(tympanumBack, dormerRoof, dormerRidgeBar, tympanumBrace);

  // 3. Stepped gilded horseshoe Torana arch rims + beaded pearl molding + turquoise & coral cabochons
  const outerCurvePts: THREE.Vector3[] = [];
  const innerCurvePts: THREE.Vector3[] = [];
  const beadCurvePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 32; i++) {
    const a = (i / 32) * Math.PI;
    outerCurvePts.push(new THREE.Vector3(Math.cos(a) * (archRx + 0.06), 0.15 + Math.sin(a) * (archRy + 0.06), 0.06));
    innerCurvePts.push(new THREE.Vector3(Math.cos(a) * (archRx - 0.18), 0.15 + Math.sin(a) * (archRy - 0.16), 0.07));
    beadCurvePts.push(new THREE.Vector3(Math.cos(a) * (archRx - 0.25), 0.15 + Math.sin(a) * (archRy - 0.22), 0.072));
  }
  const outerRim = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(outerCurvePts), 32, 0.085, 8, false),
    gold,
  );
  const innerRim = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(innerCurvePts), 28, 0.052, 8, false),
    bronze,
  );
  const innerPearlRim = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(beadCurvePts), 28, 0.022, 6, false),
    brightGold,
  );
  torana.add(outerRim, innerRim, innerPearlRim);

  // Radial embossed flame plumes + turquoise/coral jewel cabochons along Torana arch
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI;
    const fx = Math.cos(a) * (archRx + 0.13);
    const fy = 0.15 + Math.sin(a) * (archRy + 0.13);
    const flame = new THREE.Mesh(g.flameGeo, i % 2 === 0 ? brightGold : gold);
    flame.scale.set(0.95, 1.05, 0.95);
    flame.position.set(fx, fy, 0.05);
    flame.rotation.z = a - Math.PI * 0.5;
    torana.add(flame);

    if (i > 0 && i < 10) {
      const gem = new THREE.Mesh(
        new THREE.SphereGeometry(0.052, 8, 8),
        i % 2 === 1 ? turq : coral,
      );
      gem.scale.set(1, 1, 0.6);
      gem.position.set(
        Math.cos(a) * (archRx - 0.04),
        0.15 + Math.sin(a) * (archRy - 0.04),
        0.13,
      );
      torana.add(gem);
    }
  }

  // Symmetrical Repoussé Foliate S-Scrolls & Lotus Buds inside left & right Tympanum fields
  const scrollR = new THREE.Mesh(g.toranaScrollRightGeo, gold);
  scrollR.position.set(0, 0, 0.068);
  const scrollL = new THREE.Mesh(g.toranaScrollLeftGeo, gold);
  scrollL.position.set(0, 0, 0.068);
  torana.add(scrollR, scrollL);

  for (const sx of [-1, 1]) {
    const budGem = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), turq);
    budGem.scale.set(1, 1, 0.6);
    budGem.position.set(sx * 0.69, 0.52, 0.095);

    const upperLeaf = new THREE.Mesh(g.petalGeo, brightGold);
    upperLeaf.scale.set(0.95, 1.15, 0.85);
    upperLeaf.position.set(sx * 0.90, 0.38, 0.082);
    upperLeaf.rotation.z = -sx * 0.72;

    const lowerLeaf = new THREE.Mesh(g.petalGeo, gold);
    lowerLeaf.scale.set(0.85, 0.95, 0.80);
    lowerLeaf.position.set(sx * 0.58, 0.24, 0.082);
    lowerLeaf.rotation.z = -sx * 1.15;

    const coralBud = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), coral);
    coralBud.scale.set(1, 1, 0.6);
    coralBud.position.set(sx * 0.88, 0.62, 0.092);
    torana.add(budGem, upperLeaf, lowerLeaf, coralBud);
  }

  // Sculpted Makara Corner Brackets flanking left & right base of Torana
  for (const sx of [-1, 1]) {
    const mx = sx * (archRx + 0.10);
    const makaraSnout = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.046, 8, 16, Math.PI * 1.38), gold);
    makaraSnout.position.set(mx, 0.23, 0.075);
    makaraSnout.rotation.z = sx * 0.85;

    const makaraJaw = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.028, 7, 12, Math.PI * 1.1), bronze);
    makaraJaw.position.set(mx - sx * 0.04, 0.16, 0.075);
    makaraJaw.rotation.z = -sx * 0.55;

    const makaraCrest = new THREE.Mesh(g.flameGeo, brightGold);
    makaraCrest.scale.set(0.75, 0.85, 0.75);
    makaraCrest.position.set(mx + sx * 0.06, 0.36, 0.075);
    makaraCrest.rotation.z = -sx * 0.65;

    const makaraEye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), turq);
    makaraEye.scale.set(1, 1, 0.65);
    makaraEye.position.set(mx + sx * 0.02, 0.24, 0.12);

    const makaraFang = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.055, 6), brightGold);
    makaraFang.position.set(mx - sx * 0.08, 0.21, 0.10);
    makaraFang.rotation.z = sx * 0.45;
    torana.add(makaraSnout, makaraJaw, makaraCrest, makaraEye, makaraFang);
  }

  // 4. Sculpted Central Dhyani Buddha Relief on Double-Lotus Throne inside Layered Prabhamandala
  //    Supported by a projecting carved sill console cleanly in front of sillGold (z in [0.155..0.365], zero overlap)
  const throneConsole = new THREE.Mesh(createUvScaledBox(0.68, 0.148, 0.20, 0.4, 0.3), teak);
  throneConsole.position.set(0, 0.074, 0.258);
  const throneConsoleCap = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.032, 0.215), gold);
  throneConsoleCap.position.set(0, 0.148, 0.262);
  torana.add(throneConsole, throneConsoleCap);

  const buddhaRelief = buildSculptedDhyaniBuddha(mats, {
    scale: 0.88,
    reliefFlattenZ: 0.65,
    includePrabhamandala: true,
  });
  buddhaRelief.position.set(0, 0.164, 0.232);
  torana.add(buddhaRelief);

  // 5. Sculpted Kirtimukha (Chepu) Guardian Mask & Golden Kalash Crown at Apex
  const chepuY = 0.15 + archRy + 0.06;
  const chepuGroup = new THREE.Group();
  chepuGroup.position.set(0, chepuY, 0.115);

  const chepuCranium = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 10), brightGold);
  chepuCranium.scale.set(1.28, 0.88, 0.68);
  const chepuSnout = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 8), gold);
  chepuSnout.scale.set(1.25, 0.68, 0.78);
  chepuSnout.position.set(0, -0.045, 0.055);
  const chepuMouth = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.05), coral);
  chepuMouth.position.set(0, -0.082, 0.072);
  const chepuNose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), bronze);
  chepuNose.scale.set(1.2, 0.85, 0.8);
  chepuNose.position.set(0, -0.015, 0.108);
  const chepuUrna = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), coral);
  chepuUrna.position.set(0, 0.068, 0.095);
  const chepuCrest = new THREE.Mesh(g.flameGeo, brightGold);
  chepuCrest.scale.set(1.05, 0.95, 0.85);
  chepuCrest.position.set(0, 0.115, 0.02);
  chepuGroup.add(chepuCranium, chepuSnout, chepuMouth, chepuNose, chepuUrna, chepuCrest);

  for (const sx of [-1, 1]) {
    const chepuEye = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), turq);
    chepuEye.position.set(sx * 0.068, 0.026, 0.088);
    const chepuBrow = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.013, 6, 10, Math.PI), bronze);
    chepuBrow.position.set(sx * 0.068, 0.048, 0.082);
    chepuBrow.rotation.z = -sx * 0.25;
    const chepuHorn = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.095, 6), gold);
    chepuHorn.position.set(sx * 0.145, 0.085, 0.02);
    chepuHorn.rotation.z = -sx * 0.72;
    const chepuFang = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.048, 6), brightGold);
    chepuFang.rotation.x = Math.PI;
    chepuFang.position.set(sx * 0.048, -0.096, 0.092);
    const chepuPaw = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), gold);
    chepuPaw.scale.set(1.15, 0.75, 0.85);
    chepuPaw.position.set(sx * 0.205, -0.055, 0.045);
    chepuGroup.add(chepuEye, chepuBrow, chepuHorn, chepuFang, chepuPaw);
  }

  const topGajur = buildTibetanGoldenGajur(0.60, 0.125, brightGold, bronze, turq);
  topGajur.position.set(0, 1.56, -0.02);
  torana.add(chepuGroup, topGajur);

  torana.scale.setScalar(scale);
  return torana;
}

/**
 * Builds the iconic Tibetan Golden Dharmachakra (Wheel of Dharma) flanked by Twin Kneeling Golden Deer
 * using smooth LatheGeometry anatomical deer bodies on sculpted lotus cushions.
 */
export function buildDharmachakraAndTwinDeer(mats: StupaPbrMaterials, scale = 1.0): THREE.Group {
  const g = getBoudhaGateSharedCache();
  const group = new THREE.Group();
  const gold = mats.buddhaGoldMat;
  const bronze = mats.agedBronzeMat;
  const turq = mats.turquoiseCabochonMat;

  const pedestal = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.16, 0.64), bronze);
  pedestal.position.set(0, 0.08, 0);
  const pedTrim = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.06, 0.56), gold);
  pedTrim.position.set(0, 0.18, 0);
  group.add(pedestal, pedTrim);

  // Sculpted lotus petals along front and back of Dharmachakra pedestal
  for (const zDir of [-1, 1]) {
    for (let px = -5; px <= 5; px++) {
      const pedPetal = new THREE.Mesh(g.petalGeo, px % 2 === 0 ? gold : bronze);
      pedPetal.scale.setScalar(0.75);
      pedPetal.position.set(px * 0.19, 0.13, zDir * 0.29);
      pedPetal.rotation.x = zDir * 0.38;
      if (zDir < 0) pedPetal.rotation.y = Math.PI;
      group.add(pedPetal);
    }
  }

  const wheel = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.048, 8, 28), gold);
  const innerRim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.024, 6, 20), bronze);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.08, 14), gold);
  hub.rotation.x = Math.PI * 0.5;
  const hubGem = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), turq);
  hubGem.scale.set(1, 1, 0.5);
  hubGem.position.z = 0.04;
  const wheelFinial = new THREE.Mesh(g.flameGeo, gold);
  wheelFinial.scale.set(0.9, 1.05, 0.9);
  wheelFinial.position.set(0, 0.50, 0);
  wheel.add(rim, innerRim, hub, hubGem, wheelFinial);
  for (let i = 0; i < 8; i++) {
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.88, 6), gold);
    spoke.rotation.z = (i / 8) * Math.PI;
    wheel.add(spoke);
  }
  wheel.position.set(0, 0.72, 0);
  const wheelBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.12, 16), gold);
  wheelBase.position.set(0, 0.25, 0);
  group.add(wheelBase, wheel);

  // Flanking kneeling anatomical golden deer facing the Dharma Wheel
  for (const sx of [-1, 1]) {
    const deer = new THREE.Group();
    const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.08, 14), bronze);
    cushion.position.set(0, 0.04, 0);
    const dBody = new THREE.Mesh(g.deerBodyGeo, gold);
    dBody.rotation.z = sx * Math.PI * 0.48;
    dBody.position.set(0, 0.17, 0);
    const dHaunch = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), gold);
    dHaunch.scale.set(1.25, 0.75, 0.95);
    dHaunch.position.set(sx * 0.14, 0.14, 0.02);
    const dForeleg = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), gold);
    dForeleg.scale.set(1.35, 0.62, 0.85);
    dForeleg.position.set(-sx * 0.18, 0.11, 0.02);
    const dTail = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.09, 6), gold);
    dTail.position.set(sx * 0.24, 0.21, 0);
    dTail.rotation.z = -sx * 0.85;
    const dNeck = new THREE.Mesh(g.deerNeckGeo, gold);
    dNeck.position.set(-sx * 0.16, 0.20, 0);
    if (sx < 0) dNeck.rotation.y = Math.PI;
    const dCollar = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.014, 6, 12), turq);
    dCollar.rotation.x = Math.PI * 0.44;
    dCollar.position.set(-sx * 0.19, 0.28, 0);
    const dHead = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), gold);
    dHead.scale.set(1.42, 0.82, 0.80);
    dHead.position.set(-sx * 0.28, 0.48, 0);
    const dEar = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.08, 6), gold);
    dEar.position.set(-sx * 0.22, 0.54, 0.03);
    dEar.rotation.z = -sx * 0.45;
    const antler = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.16, 6), bronze);
    antler.position.set(-sx * 0.24, 0.60, 0);
    antler.rotation.z = -sx * 0.24;
    deer.add(cushion, dBody, dHaunch, dForeleg, dTail, dNeck, dCollar, dHead, dEar, antler);
    deer.position.set(sx * 0.82, 0.20, 0.0);
    group.add(deer);
  }

  group.scale.setScalar(scale);
  return group;
}

/**
 * Builds an architectural museum-grade Newari-Tibetan Ankhi-Jhya carved wooden lattice window
 * with strictly recessed amber glass (zero Z-fighting), hollow 4-piece carved jambs, turned Lathe
 * colonnettes, central diamond trellis + lotus rosette medallion, dentil cornice, drip hood,
 * scrolled side ear brackets, and gilded Kalash crown.
 */
export function buildDetailedNewariAnkhiJhyaWindow(
  mats: StupaPbrMaterials,
  options: { scale?: number; showSideEars?: boolean } = {},
): THREE.Group {
  const { scale = 1.0, showSideEars = true } = options;
  const g = getBoudhaGateSharedCache();
  const win = new THREE.Group();

  const teak = mats.carvedTeakWoodMat;
  const deepTeak = mats.deepTeakWoodMat;
  const vermilion = mats.tibetanVermilionWoodMat;
  const gold = mats.gildedCopperMat;
  const brightGold = mats.buddhaGoldMat;
  const bronze = mats.agedBronzeMat;
  const turq = mats.turquoiseCabochonMat;

  // 1. Dark interior reveal backplate (z in [0.002 .. 0.014]) + deeply recessed warm amber glass (z in [0.019 .. 0.033])
  const revealBack = new THREE.Mesh(new THREE.BoxGeometry(0.98, 1.12, 0.012), deepTeak);
  revealBack.position.set(0, 0, 0.008);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.90, 1.04, 0.014), mats.koraHouseWindowGlassMat);
  glass.position.set(0, 0, 0.026);
  win.add(revealBack, glass);

  // 2. Stepped gilded inner bead casing around the window aperture (z in [0.036 .. 0.060])
  for (const sy of [-1, 1]) {
    const innerHoriz = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.032, 0.024), gold);
    innerHoriz.position.set(0, sy * 0.536, 0.048);
    win.add(innerHoriz);
  }
  for (const sx of [-1, 1]) {
    const innerVert = new THREE.Mesh(new THREE.BoxGeometry(0.032, 1.104, 0.024), gold);
    innerVert.position.set(sx * 0.464, 0, 0.048);
    win.add(innerVert);
  }

  // 3. 3D Carved Ankhi-Jhya Lattice & Central Lotus Rosette (z in [0.042 .. 0.088], completely in front of glass)
  for (const mx of [-0.225, 0, 0.225]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.028, 1.04, 0.024), teak);
    bar.position.set(mx, 0, 0.055);
    win.add(bar);
  }
  for (const my of [-0.26, 0, 0.26]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.90, 0.028, 0.024), teak);
    bar.position.set(0, my, 0.058);
    win.add(bar);
  }

  // Diagonal Ankhi-Jhya diamond lattice in central grid & outer corner braces
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const diagMid = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.34, 0.020), deepTeak);
      diagMid.position.set(sx * 0.112, sy * 0.130, 0.064);
      diagMid.rotation.z = sx * sy * 0.72;
      win.add(diagMid);

      const cornerBrace = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.22, 0.018), deepTeak);
      cornerBrace.position.set(sx * 0.335, sy * 0.390, 0.064);
      cornerBrace.rotation.z = -sx * sy * 0.75;
      win.add(cornerBrace);
    }
  }

  // Central carved lotus rosette medallion with turquoise jewel cabochon
  const rosetteRing = new THREE.Mesh(new THREE.TorusGeometry(0.086, 0.013, 6, 18), gold);
  rosetteRing.position.set(0, 0, 0.074);
  const rosetteCenter = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), turq);
  rosetteCenter.scale.set(1, 1, 0.55);
  rosetteCenter.position.set(0, 0, 0.084);
  win.add(rosetteRing, rosetteCenter);
  for (let p = 0; p < 8; p++) {
    const pa = (p / 8) * Math.PI * 2;
    const petal = new THREE.Mesh(g.petalGeo, p % 2 === 0 ? brightGold : gold);
    petal.scale.set(0.32, 0.36, 0.32);
    petal.position.set(Math.cos(pa) * 0.032, Math.sin(pa) * 0.032, 0.072);
    petal.rotation.z = pa - Math.PI * 0.5;
    win.add(petal);
  }

  // 4. Hollow 4-Piece Carved Outer Jambs, Turned Lathe Colonnettes & Scrolled Side Ear Brackets
  for (const sx of [-1, 1]) {
    const jamb = new THREE.Mesh(createUvScaledBox(0.22, 1.40, 0.11, 0.3, 0.8), teak);
    jamb.position.set(sx * 0.56, 0, 0.060);
    jamb.castShadow = true;

    const colonnette = new THREE.Mesh(g.winColonnetteGeo, deepTeak);
    colonnette.position.set(sx * 0.56, -0.53, 0.118);

    const studTop = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.022, 10), bronze);
    studTop.rotation.x = Math.PI * 0.5;
    studTop.position.set(sx * 0.56, 0.61, 0.136);

    win.add(jamb, colonnette, studTop);

    if (showSideEars) {
      const ear = new THREE.Mesh(g.winEarBracketGeo, teak);
      ear.position.set(sx * 0.67, 0.42, 0.068);
      if (sx < 0) ear.rotation.y = Math.PI;
      win.add(ear);
    }
  }

  const headerBeam = new THREE.Mesh(createUvScaledBox(1.38, 0.18, 0.125, 0.8, 0.25), teak);
  headerBeam.position.set(0, 0.61, 0.066);
  const headerFrieze = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.062, 0.024), vermilion);
  headerFrieze.position.set(0, 0.61, 0.134);
  const headerTrim = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.020, 0.026), gold);
  headerTrim.position.set(0, 0.57, 0.136);
  win.add(headerBeam, headerFrieze, headerTrim);

  // 5. Dentil Cornice, Overhanging Lacquered Lintel, Sloped Drip Hood & Kalash Crest
  for (let d = -4; d <= 4; d++) {
    const dentil = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.054, 0.058), d % 2 === 0 ? gold : deepTeak);
    dentil.position.set(d * 0.155, 0.728, 0.145);
    win.add(dentil);
  }

  const lintelCap = new THREE.Mesh(createUvScaledBox(1.72, 0.11, 0.23, 0.9, 0.25), vermilion);
  lintelCap.position.set(0, 0.798, 0.118);
  lintelCap.castShadow = true;

  const dripHood = new THREE.Mesh(createUvScaledBox(1.84, 0.048, 0.28, 0.9, 0.25), teak);
  dripHood.position.set(0, 0.876, 0.138);
  dripHood.rotation.x = 0.20;
  dripHood.castShadow = true;

  const crestPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.042, 0.09), bronze);
  crestPlinth.position.set(0, 0.916, 0.132);
  const crestScrolls = new THREE.Mesh(g.winCrestScrollGeo, gold);
  crestScrolls.position.set(0, 0.916, 0.136);
  const crestKalash = new THREE.Mesh(g.gajurBaseGeo, brightGold);
  crestKalash.scale.setScalar(0.42);
  crestKalash.position.set(0, 0.935, 0.132);
  win.add(lintelCap, dripHood, crestPlinth, crestScrolls, crestKalash);

  // 6. Stepped Molded Sill, Lower Apron & Turned Lotus-Bud Drops
  const sillCap = new THREE.Mesh(createUvScaledBox(1.62, 0.105, 0.21, 0.9, 0.25), teak);
  sillCap.position.set(0, -0.615, 0.108);
  sillCap.castShadow = true;
  const sillGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.026, 0.22), gold);
  sillGoldTrim.position.set(0, -0.570, 0.112);
  const sillApron = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.075, 0.14), deepTeak);
  sillApron.position.set(0, -0.702, 0.078);
  win.add(sillCap, sillGoldTrim, sillApron);

  for (let i = -2; i <= 2; i++) {
    const drop = new THREE.Mesh(g.lotusDropGeo, i === 0 ? brightGold : gold);
    drop.scale.setScalar(0.68);
    drop.position.set(i * 0.26, -0.768, 0.145);
    win.add(drop);
  }

  win.scale.setScalar(scale);
  return win;
}

/**
 * Builds a richly detailed, sculpted Newari-Tibetan Kora House with Ankhi-Jhya carved lattice
 * windows, warm subdued interior amber glass, carved Tundal overhang brackets, ribbed Jhingati
 * pagoda roof, and golden ridge finials.
 */
export function buildDetailedKoraHouse(
  width: number,
  depth: number,
  stories: number,
  mats: StupaPbrMaterials,
  accentColorHex: number,
): THREE.Group {
  const g = getBoudhaGateSharedCache();
  const house = new THREE.Group();
  const storyH = 3.15;
  const totalH = stories * storyH;

  const facadeMat = new THREE.MeshStandardMaterial({
    color: accentColorHex,
    normalMap: mats.newariWallPlasterMat.normalMap,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.84,
    metalness: 0.02,
  });

  // 1. Stepped carved granite plinth base + dark Dachi brick dado skirt
  const plinth = new THREE.Mesh(
    createUvScaledBox(width + 0.42, 0.46, depth + 0.42, 1.5, 0.5),
    mats.graniteCurbMat,
  );
  plinth.position.y = 0.23;
  plinth.receiveShadow = true;
  house.add(plinth);

  // 2. Main plaster masonry shell + corner carved teak pilasters + vermilion Tibetan parapet collar
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, totalH, depth), facadeMat);
  body.position.y = 0.46 + totalH * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  house.add(body);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cornerPilaster = new THREE.Mesh(
        createUvScaledBox(0.24, totalH - 0.52, 0.24, 0.3, 1.5),
        mats.carvedTeakWoodMat,
      );
      cornerPilaster.position.set(
        sx * (width * 0.5 - 0.04),
        0.46 + (totalH - 0.52) * 0.5,
        sz * (depth * 0.5 - 0.04),
      );
      house.add(cornerPilaster);
    }
  }

  // Dark Tibetan upper frieze band (`Gyamtse` / `Penbe` red & gold collar under roof eaves)
  const upperCollar = new THREE.Mesh(
    createUvScaledBox(width + 0.22, 0.48, depth + 0.22, 1.8, 0.5),
    mats.tibetanFriezeWoodMat,
  );
  upperCollar.position.y = 0.46 + totalH - 0.26;
  house.add(upperCollar);

  // Story timber string-courses with lower gilded fillet
  for (let s = 1; s < stories; s++) {
    const band = new THREE.Mesh(
      createUvScaledBox(width + 0.26, 0.18, depth + 0.26, 1.8, 0.3),
      mats.carvedTeakWoodMat,
    );
    band.position.y = 0.46 + s * storyH - 0.08;
    const bandTrim = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.28, 0.045, depth + 0.28),
      mats.tibetanVermilionWoodMat,
    );
    bandTrim.position.y = 0.46 + s * storyH + 0.02;
    house.add(band, bandTrim);
  }

  // 3. Detailed Carved Newari Ankhi-Jhya Lattice Windows along front/back & side walls
  const winCount = Math.max(2, Math.floor(width / 3.1));
  const sideWinCount = depth >= 14 ? 2 : 1;
  for (let s = 0; s < stories; s++) {
    const wy = 0.46 + s * storyH + 1.52;
    for (let w = 0; w < winCount; w++) {
      const wx = ((w + 0.5) / winCount - 0.5) * (width - 2.0);
      for (const zDir of [-1, 1]) {
        const win = buildDetailedNewariAnkhiJhyaWindow(mats, { scale: 1.0, showSideEars: true });
        win.position.set(wx, wy, zDir * (depth * 0.5 + 0.002));
        if (zDir < 0) win.rotation.y = Math.PI;
        house.add(win);
      }
    }
    for (let sw = 0; sw < sideWinCount; sw++) {
      const wz = sideWinCount === 1 ? 0 : ((sw + 0.5) / sideWinCount - 0.5) * (depth - 3.6);
      for (const xDir of [-1, 1]) {
        const sideWin = buildDetailedNewariAnkhiJhyaWindow(mats, { scale: 0.94, showSideEars: true });
        sideWin.position.set(xDir * (width * 0.5 + 0.002), wy, wz);
        sideWin.rotation.y = xDir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
        house.add(sideWin);
      }
    }
  }

  // 4. Concave Ribbed Jhingati Pagoda Roof (or stepped Tibetan rooftop terrace on alternating townhouses)
  const roofY = 0.46 + totalH;
  const isFlatTerraceRoof = Math.round(width + depth) % 2 === 1;
  if (isFlatTerraceRoof) {
    // Authentic Kathmandu Boudha Kora flat-roofed Tibetan-Newari townhouse terrace with Gyamtse red-gold parapet & rooftop pergola
    const parapetH = 0.62;
    const roofDeck = new THREE.Mesh(
      createUvScaledBox(width + 0.16, 0.16, depth + 0.16, 2.0, 2.0),
      mats.graniteCurbMat,
    );
    roofDeck.position.y = roofY + 0.08;
    roofDeck.receiveShadow = true;
    house.add(roofDeck);

    for (const zDir of [-1, 1]) {
      const pFront = new THREE.Mesh(
        createUvScaledBox(width + 0.18, parapetH, 0.24, 1.5, 0.4),
        facadeMat,
      );
      pFront.position.set(0, roofY + 0.16 + parapetH * 0.5, zDir * (depth * 0.5 - 0.04));
      const pCap = new THREE.Mesh(
        new THREE.BoxGeometry(width + 0.24, 0.08, 0.30),
        mats.tibetanVermilionWoodMat,
      );
      pCap.position.set(0, roofY + 0.16 + parapetH + 0.04, zDir * (depth * 0.5 - 0.04));
      house.add(pFront, pCap);
    }
    for (const xDir of [-1, 1]) {
      const pSide = new THREE.Mesh(
        createUvScaledBox(0.24, parapetH, depth - 0.24, 1.5, 0.4),
        facadeMat,
      );
      pSide.position.set(xDir * (width * 0.5 - 0.04), roofY + 0.16 + parapetH * 0.5, 0);
      const pCapS = new THREE.Mesh(
        new THREE.BoxGeometry(0.30, 0.08, depth - 0.18),
        mats.tibetanVermilionWoodMat,
      );
      pCapS.position.set(xDir * (width * 0.5 - 0.04), roofY + 0.16 + parapetH + 0.04, 0);
      house.add(pSide, pCapS);
    }

    // Small stepped rooftop stair-head shrine pavilion & gilt kalash
    const pentW = Math.min(4.6, width * 0.38);
    const pentD = Math.min(3.8, depth * 0.38);
    const pentBody = new THREE.Mesh(
      createUvScaledBox(pentW, 1.65, pentD, 1.2, 0.8),
      facadeMat,
    );
    pentBody.position.y = roofY + 0.16 + 0.825;
    const pentRoof = new THREE.Mesh(
      createRectangularConcavePagodaRoofGeo(pentW * 0.5 + 0.45, pentD * 0.5 + 0.45, pentW * 0.25, pentD * 0.25, 0.92, 0.12, 8, 6),
      mats.jhingatiRoofMat,
    );
    pentRoof.position.y = roofY + 1.81;
    const gajur = buildTibetanGoldenGajur(0.82, 0.18, mats.gildedCopperMat, mats.agedBronzeMat, mats.turquoiseCabochonMat);
    gajur.position.y = roofY + 2.72;
    house.add(pentBody, pentRoof, gajur);
  } else {
    const roofGeo = createRectangularConcavePagodaRoofGeo(
      width * 0.5 + 0.85,
      depth * 0.5 + 0.85,
      Math.max(0.8, width * 0.24),
      Math.max(0.6, depth * 0.14),
      1.95,
      0.16,
      Math.max(8, Math.round(width * 1.1)),
      Math.max(6, Math.round(depth * 0.9)),
    );
    const roof = new THREE.Mesh(roofGeo, mats.jhingatiRoofMat);
    roof.position.y = roofY;
    roof.castShadow = true;
    roof.receiveShadow = true;
    house.add(roof);

    // Under-eave carved timber Tundal brackets cleanly anchored below roof soffit
    const strutCount = Math.max(3, Math.floor(width / 3.6));
    for (let i = 0; i < strutCount; i++) {
      const sx = ((i + 0.5) / strutCount - 0.5) * (width - 1.6);
      for (const zDir of [-1, 1]) {
        const carrier = new THREE.Group();
        carrier.position.set(sx, roofY - 0.62, zDir * (depth * 0.5 + 0.02));
        if (zDir < 0) carrier.rotation.y = Math.PI;
        const strut = buildTibetanTundalStrut(0.74, mats);
        strut.rotation.x = 0.84;
        carrier.add(strut);
        house.add(carrier);
      }
    }

    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const bell = buildDetailedKinkiniBellAssembly(mats, 1.05);
        bell.position.set(sx * (width * 0.5 + 0.68), roofY + 0.14, sz * (depth * 0.5 + 0.68));
        house.add(bell);
      }
    }

    const gajur = buildTibetanGoldenGajur(1.05, 0.22, mats.gildedCopperMat, mats.agedBronzeMat, mats.turquoiseCabochonMat);
    gajur.position.y = roofY + 1.92;
    house.add(gajur);
  }

  return house;
}

export interface BoudhaGateBuildOptions {
  gx: number;
  gz: number;
  rotY: number;
  isMainSouth: boolean;
  plazaY: number;
  mats: StupaPbrMaterials;
  dynamicGroup: THREE.Group;
  beaconLights: THREE.PointLight[];
  prayerWheelSpinners: THREE.Object3D[];
}

/**
 * Builds an ultra-detailed monumental Newari-Tibetan Kora Dwar / Cardinal Pagoda Gatehouse
 * with carved basalt-granite pier pedestals, quoined Dachi brick piers, ajar carved Khaapa timber doors,
 * multi-layered non-stretched carved timber entablature with recessed Boudhanath plaque,
 * proud gilded Torana tympanum + Dharmachakra Twin Deer crest, carved Tundal roof struts,
 * ribbed Jhingati concave pagoda roofs, hanging brass Sukunda lanterns, and sculpted Snow Lions.
 */
export function buildDetailedBoudhaGatehouse(opts: BoudhaGateBuildOptions): THREE.Group {
  const { gx, gz, rotY, isMainSouth, plazaY, mats, dynamicGroup, beaconLights, prayerWheelSpinners } = opts;
  const g = getBoudhaGateSharedCache();
  const gate = new THREE.Group();
  gate.name = isMainSouth ? 'BoudhanathSouthKoraDwar' : 'BoudhanathCardinalGatehouse';
  gate.position.set(gx, plazaY, gz);
  gate.rotation.y = rotY;

  const spanHalf = isMainSouth ? 4.45 : 3.95;
  const pierH = isMainSouth ? 5.10 : 4.25;
  const lintelCenterY = isMainSouth ? 5.56 : 4.72;
  const roof1BaseY = isMainSouth ? 6.24 : 5.40;
  const apronW = isMainSouth ? 9.2 : 8.4;

  // =========================================================================
  // 1. FORECOURT GRANITE APPROACH STEPS, BORDER CURBS & CARVED STONE BOLLARDS
  //    (Smooth 3-step entrance ramp cleanly bridging road deck 0.27m -> apron plazaY 0.35m)
  // =========================================================================
  const rampOuterZ = 6.502;
  for (let st = 0; st < 3; st++) {
    const stepD = 0.56;
    const stepTop = -((st + 1) * (0.10 / 3));
    const stepH = stepTop + 0.22;
    const stepBox = new THREE.Mesh(
      createUvScaledBox(apronW + 0.16, stepH, stepD + 0.04, 2.2, 0.35),
      mats.graniteFlagstoneMat,
    );
    stepBox.position.set(0, stepTop - stepH * 0.5 + 0.002, rampOuterZ + (st + 0.5) * stepD);
    stepBox.receiveShadow = true;
    stepBox.castShadow = true;
    gate.add(stepBox);
  }

  for (const sx of [-1, 1]) {
    const curbX = sx * (apronW * 0.5 - 0.22);
    const curb = new THREE.Mesh(
      createUvScaledBox(0.36, 0.16, 5.2, 0.6, 0.3),
      mats.graniteCurbMat,
    );
    curb.position.set(curbX, 0.06, 3.85);
    curb.receiveShadow = true;
    curb.castShadow = true;
    gate.add(curb);

    // Threshold stone bollard with lotus finial at road-to-apron entrance corner
    const bollardBase = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.56, 0.54), mats.carvedBasaltMat);
    bollardBase.position.set(curbX, 0.28, 6.18);
    bollardBase.castShadow = true;
    const bollardCap = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.12, 0.60), mats.graniteCurbMat);
    bollardCap.position.set(curbX, 0.62, 6.18);
    const bollardFinial = new THREE.Mesh(g.gajurBaseGeo, mats.agedBronzeMat);
    bollardFinial.scale.setScalar(0.95);
    bollardFinial.position.set(curbX, 0.68, 6.18);
    gate.add(bollardBase, bollardCap, bollardFinial);
  }

  // Carved Granite Threshold Sill Strip flush with plaza surface across portal
  const thresholdStrip = new THREE.Mesh(
    createUvScaledBox(spanHalf * 2 - 1.55, 0.036, 1.65, 1.2, 1.0),
    mats.graniteCurbMat,
  );
  thresholdStrip.position.set(0, 0.014, 0);
  thresholdStrip.receiveShadow = true;
  gate.add(thresholdStrip);

  // =========================================================================
  // 2. MULTI-TIERED PIER COLUMNS, CARVED ILOHAN BRACKETS & REAR KHAAPA DOORS
  // =========================================================================
  const ilohanShape = new THREE.Shape();
  ilohanShape.moveTo(0, 0.34);
  ilohanShape.lineTo(0.62, 0.34);
  ilohanShape.lineTo(0.62, 0.20);
  ilohanShape.quadraticCurveTo(0.46, 0.16, 0.36, 0.06);
  ilohanShape.quadraticCurveTo(0.22, -0.02, 0.0, 0.0);
  ilohanShape.closePath();
  const ilohanGeo = new THREE.ExtrudeGeometry(ilohanShape, {
    depth: 0.44,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.02,
    bevelThickness: 0.02,
  });
  ilohanGeo.translate(0, 0, -0.22);
  ilohanGeo.computeVertexNormals();

  for (const sx of [-spanHalf, spanHalf]) {
    const sign = sx < 0 ? -1 : 1;

    // 3-stepped carved stone pedestal (basalt base -> granite dado -> sandstone lotus collar)
    const footBasalt = new THREE.Mesh(
      createUvScaledBox(1.86, 0.26, 1.96, 1.0, 0.4),
      mats.carvedBasaltMat,
    );
    footBasalt.position.set(sx, 0.13, 0);
    footBasalt.castShadow = true;
    footBasalt.receiveShadow = true;

    const dadoGranite = new THREE.Mesh(
      createUvScaledBox(1.70, 0.34, 1.80, 1.0, 0.4),
      mats.graniteCurbMat,
    );
    dadoGranite.position.set(sx, 0.43, 0);
    dadoGranite.castShadow = true;

    const collarSand = new THREE.Mesh(
      new THREE.BoxGeometry(1.62, 0.14, 1.72),
      mats.sandstoneCopingMat,
    );
    collarSand.position.set(sx, 0.67, 0);

    // Main Dachi-Appa Brick Pier Shaft
    const shaftH = pierH - 0.74;
    const pier = new THREE.Mesh(
      createUvScaledBox(1.48, shaftH, 1.56, 1.4, 1.4),
      mats.dachiBrickMat,
    );
    pier.position.set(sx, 0.74 + shaftH * 0.5, 0);
    pier.castShadow = true;
    pier.receiveShadow = true;

    // Corner carved teak quoin pilasters + bronze mid-band medallions on front & back faces
    for (const qx of [-0.71, 0.71]) {
      for (const qz of [-0.75, 0.75]) {
        const quoin = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, shaftH - 0.10, 0.14),
          mats.carvedTeakWoodMat,
        );
        quoin.position.set(sx + qx, 0.74 + shaftH * 0.5, qz);
        gate.add(quoin);
      }
    }

    for (const zDir of [-1, 1]) {
      const zFace = zDir * 0.80;
      const medallionRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.036, 8, 18),
        mats.gildedCopperMat,
      );
      medallionRing.position.set(sx, 0.74 + shaftH * 0.48, zFace);
      const medallionGem = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 10, 8),
        mats.turquoiseCabochonMat,
      );
      medallionGem.scale.set(1, 1, 0.45);
      medallionGem.position.set(sx, 0.74 + shaftH * 0.48, zFace + zDir * 0.01);
      gate.add(medallionRing, medallionGem);
    }

    // Stepped Capital Moldings (stucco frieze -> flush teakwood capital -> non-overlapping solid Ilohan wings)
    const whiteBand = new THREE.Mesh(
      new THREE.BoxGeometry(1.66, 0.22, 1.74),
      mats.whiteStuccoMat,
    );
    whiteBand.position.set(sx, pierH - 0.33, 0);

    const woodCapital = new THREE.Mesh(
      createUvScaledBox(1.86, 0.16, 1.94, 0.8, 0.4),
      mats.carvedTeakWoodMat,
    );
    woodCapital.position.set(sx, pierH - 0.14, 0);

    // Solid Sculpted Stepped Newari Ilohan Bracket Wings + Closed Rosette Medallions (positive-det rotation, zero overlap!)
    for (const dirX of [-1, 1]) {
      const corbel = new THREE.Mesh(ilohanGeo, mats.tibetanVermilionWoodMat);
      corbel.position.set(sx + dirX * 0.832, pierH - 0.42, 0);
      if (dirX < 0) corbel.rotation.y = Math.PI;
      corbel.castShadow = true;

      for (const zDir of [-1, 1]) {
        const rosette = new THREE.Mesh(
          new THREE.CylinderGeometry(0.095, 0.095, 0.04, 14),
          mats.gildedCopperMat,
        );
        rosette.rotation.x = Math.PI * 0.5;
        rosette.position.set(sx + dirX * 1.06, pierH - 0.24, zDir * 0.245);
        const gem = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), mats.turquoiseCabochonMat);
        gem.scale.set(1, 1, 0.5);
        gem.position.set(sx + dirX * 1.06, pierH - 0.24, zDir * 0.265);
        gate.add(rosette, gem);
      }
      gate.add(corbel);
    }

    // Centered fence-abutment tie wall linking pier core seamlessly to perimeter fence link without touching pier dado faces
    const sideShoulderWall = new THREE.Mesh(
      createUvScaledBox(0.22, 0.48, 0.42, 0.4, 0.6),
      mats.dachiBrickMat,
    );
    sideShoulderWall.position.set(sx + sign * 0.84, 0.37, 0);
    sideShoulderWall.castShadow = true;
    sideShoulderWall.receiveShadow = true;

    const sideShoulderCurb = new THREE.Mesh(
      createUvScaledBox(0.22, 0.13, 0.54, 0.4, 0.3),
      mats.mossyCarvedStoneMat,
    );
    sideShoulderCurb.position.set(sx + sign * 0.84, 0.065, 0);

    const sideShoulderCoping = new THREE.Mesh(
      createUvScaledBox(0.22, 0.14, 0.50, 0.4, 0.3),
      mats.sandstoneCopingMat,
    );
    sideShoulderCoping.position.set(sx + sign * 0.84, 0.68, 0);

    // Fixed full-height teakwood door jamb anchored directly into the rear brick pier & pedestal (zero air gap!)
    const doorJambH = pierH - 0.14;
    const doorJambPost = new THREE.Mesh(
      createUvScaledBox(0.20, doorJambH, 0.30, 0.35, 1.4),
      mats.carvedTeakWoodMat,
    );
    doorJambPost.position.set(sx - sign * 0.80, doorJambH * 0.5 + 0.02, -0.83);
    doorJambPost.castShadow = true;
    doorJambPost.receiveShadow = true;

    // Upper carved header tie block connecting door hinge post cleanly under the pier capital
    const doorHeaderTie = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.22, 0.38),
      mats.carvedTeakWoodMat,
    );
    doorHeaderTie.position.set(sx - sign * 0.80, pierH - 0.56, -0.83);
    doorHeaderTie.castShadow = true;

    // Open Carved Newari Temple Doors (Khaapa) hinged cleanly onto visible forged knuckle barrels
    const doorH = pierH - 0.74;
    const doorW = 1.04;
    const hingeX = sx - sign * 0.80;
    const hingeZ = -1.01;
    const hingeYs = [doorH * 0.18, Math.max(2.15, doorH * 0.55), doorH * 0.84];

    for (const hy of hingeYs) {
      // Bronze collar band wrapping visibly around fixed jamb post (never protrudes through front brick face)
      const jambCollar = new THREE.Mesh(
        new THREE.BoxGeometry(0.236, 0.125, 0.22),
        mats.agedBronzeMat,
      );
      jambCollar.position.set(hingeX, hy, -0.89);

      // Prominent gilded knuckle barrel hinge visibly bridging jamb and swinging door stile
      const hingeBarrel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.048, 0.048, 0.24, 12),
        mats.gildedCopperMat,
      );
      hingeBarrel.position.set(hingeX, hy, hingeZ);

      const capTop = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), mats.gildedCopperMat);
      capTop.position.set(hingeX, hy + 0.125, hingeZ);
      const capBot = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), mats.gildedCopperMat);
      capBot.position.set(hingeX, hy - 0.125, hingeZ);
      gate.add(jambCollar, hingeBarrel, capTop, capBot);
    }

    const doorPivot = new THREE.Group();
    doorPivot.position.set(hingeX, 0.04, hingeZ);
    doorPivot.rotation.y = sign * 0.08;

    const doorPost = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, doorH + 0.04, 0.14),
      mats.carvedTeakWoodMat,
    );
    doorPost.position.set(0, doorH * 0.5, -0.06);
    doorPost.castShadow = true;
    const doorFrame = new THREE.Mesh(
      createUvScaledBox(0.11, doorH, doorW, 0.6, 1.2),
      mats.carvedTeakWoodMat,
    );
    // Overlap 3cm cleanly into doorPost so frame and stile are joined with zero seam gap
    doorFrame.position.set(0, doorH * 0.5, -doorW * 0.5 - 0.10);
    doorFrame.castShadow = true;
    const doorInset = new THREE.Mesh(
      createUvScaledBox(0.13, doorH - 0.34, doorW - 0.28, 0.6, 1.0),
      mats.tibetanVermilionWoodMat,
    );
    doorInset.position.set(0, doorH * 0.5, -doorW * 0.5 - 0.10);
    doorPivot.add(doorPost, doorFrame, doorInset);

    // Forged horizontal bronze strap hinges wrapping visibly across both faces of the swinging door leaf
    const rivetGeo = new THREE.SphereGeometry(0.018, 7, 6);
    for (const hy of hingeYs) {
      const localHy = hy - 0.04;
      const hingeStrap = new THREE.Mesh(
        new THREE.BoxGeometry(0.178, 0.105, 0.68),
        mats.agedBronzeMat,
      );
      hingeStrap.position.set(0, localHy, -0.32);
      doorPivot.add(hingeStrap);

      for (const rz of [-0.18, -0.38, -0.58]) {
        for (const rx of [-0.094, 0.094]) {
          const rivet = new THREE.Mesh(rivetGeo, mats.gildedCopperMat);
          rivet.position.set(rx, localHy, rz);
          doorPivot.add(rivet);
        }
      }
    }

    for (let r = 0; r < 5; r++) {
      for (let cCol = 0; cCol < 3; cCol++) {
        const stud = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), mats.prayerWheelBrassMat);
        stud.position.set(
          -sign * 0.072,
          0.55 + r * ((doorH - 1.1) / 4),
          -0.34 - cCol * 0.28,
        );
        doorPivot.add(stud);
      }
    }
    const knockerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.11, 0.022, 6, 14),
      mats.gildedCopperMat,
    );
    knockerRing.rotation.y = Math.PI * 0.5;
    knockerRing.position.set(-sign * 0.085, 1.75, -doorW * 0.5 - 0.10);
    doorPivot.add(knockerRing);

    gate.add(
      footBasalt,
      dadoGranite,
      collarSand,
      pier,
      whiteBand,
      woodCapital,
      sideShoulderWall,
      sideShoulderCurb,
      sideShoulderCoping,
      doorJambPost,
      doorHeaderTie,
      doorPivot,
    );
  }

  // =========================================================================
  // 3. STRICTLY LAYERED ENTABLATURE, DHALIN RAFTERS & PLAQUE (ZERO Z-FIGHTING!)
  // =========================================================================
  const entabW = spanHalf * 2 + 2.0;

  // Layer A: Lower carved teak architrave beam [-0.52 .. -0.36]
  const lowerTeakBeam = new THREE.Mesh(
    createUvScaledBox(entabW + 0.16, 0.16, 1.82, 1.4, 0.35),
    mats.carvedTeakWoodMat,
  );
  lowerTeakBeam.position.set(0, lintelCenterY - 0.44, 0);
  lowerTeakBeam.castShadow = true;

  // Layer B: Row of projecting square Dhalin joist beam ends [-0.36 .. -0.22]
  const dhalinCount = isMainSouth ? 19 : 17;
  for (let i = 0; i < dhalinCount; i++) {
    const dx = ((i + 0.5) / dhalinCount - 0.5) * (entabW - 0.5);
    const joist = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.14, 2.22),
      mats.carvedTeakWoodMat,
    );
    joist.position.set(dx, lintelCenterY - 0.29, 0);
    joist.castShadow = true;
    for (const zDir of [-1, 1]) {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.155, 0.036), mats.gildedCopperMat);
      cap.position.set(dx, lintelCenterY - 0.29, zDir * 1.125);
      gate.add(cap);
    }
    gate.add(joist);
  }

  // Layer C: Main lacquered Tibetan Vermilion beam [-0.22 .. +0.34]
  const mainLintelBeam = new THREE.Mesh(
    createUvScaledBox(entabW, 0.56, 1.70, 1.8, 0.65),
    mats.tibetanVermilionWoodMat,
  );
  mainLintelBeam.position.set(0, lintelCenterY + 0.06, 0);
  mainLintelBeam.castShadow = true;

  // Layer D: Carved red/gold frieze band [+0.34 .. +0.50] + clean dark teak cap plate [+0.50 .. +0.57]
  const upperFriezeTrim = new THREE.Mesh(
    createUvScaledBox(entabW + 0.24, 0.16, 1.90, 1.6, 0.32),
    mats.tibetanFriezeWoodMat,
  );
  upperFriezeTrim.position.set(0, lintelCenterY + 0.42, 0);
  upperFriezeTrim.castShadow = true;

  const upperTeakCap = new THREE.Mesh(
    createUvScaledBox(entabW + 0.36, 0.16, 2.04, 1.6, 0.3),
    mats.carvedTeakWoodMat,
  );
  upperTeakCap.position.set(0, lintelCenterY + 0.58, 0);

  gate.add(lowerTeakBeam, mainLintelBeam, upperFriezeTrim, upperTeakCap);

  // Turned golden lotus-bud pendant drops cleanly beneath both front & back lower teak edges
  for (let i = 0; i < 13; i++) {
    const lx = ((i + 0.5) / 13 - 0.5) * (spanHalf * 2 - 1.6);
    for (const zDir of [-1, 1]) {
      const drop = new THREE.Mesh(g.lotusDropGeo, mats.gildedCopperMat);
      drop.position.set(lx, lintelCenterY - 0.64, zDir * 0.84);
      gate.add(drop);
    }
  }

  // Gilt-Framed Boudhanath Heritage Plaque strictly inside mainLintelBeam bounds (z = ±0.885)
  const medXs = isMainSouth ? [2.55, 3.75] : [2.35, 3.45];
  for (const zDir of [-1, 1]) {
    const plaqueFrame = new THREE.Mesh(
      createUvScaledBox(3.40, 0.50, 0.06, 1.0, 0.5),
      mats.gildedCopperMat,
    );
    plaqueFrame.position.set(0, lintelCenterY + 0.06, zDir * 0.885);

    const plaquePanel = new THREE.Mesh(
      new THREE.BoxGeometry(3.22, 0.40, 0.036),
      mats.boudhaPlaqueMat,
    );
    plaquePanel.position.set(0, lintelCenterY + 0.06, zDir * 0.918);
    if (zDir < 0) plaquePanel.rotation.y = Math.PI;

    gate.add(plaqueFrame, plaquePanel);

    // Flanking Ashtamangala medallions clear of all Tundal struts
    for (const side of [-1, 1]) {
      for (const mx of medXs) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.18, 0.032, 8, 18),
          mats.gildedCopperMat,
        );
        ring.position.set(side * mx, lintelCenterY + 0.06, zDir * 0.875);
        const boss = new THREE.Mesh(
          new THREE.SphereGeometry(0.09, 10, 8),
          mx > 3.0 ? mats.coralCabochonMat : mats.turquoiseCabochonMat,
        );
        boss.scale.set(1, 1, 0.5);
        boss.position.set(side * mx, lintelCenterY + 0.06, zDir * 0.885);
        gate.add(ring, boss);
      }
    }
  }

  // =========================================================================
  // 4. HANGING BRASS SUKUNDA / CHHATRI TEMPLE LANTERNS UNDER PORTAL EAVES
  // =========================================================================
  for (const sx of [-2.45, 2.45]) {
    const lantern = buildGateHangingLantern(0.42, mats);
    lantern.position.set(sx, lintelCenterY - 0.52, 0.65);
    gate.add(lantern);
  }

  // =========================================================================
  // 5. WATER-TIGHT RIBBED JHINGATI PAGODA ROOF + RAFTERS + CLEAN TUNDAL STRUTS
  // =========================================================================
  const roof1HalfX = spanHalf + 1.85;
  const roof1HalfZ = 2.55;
  const roof1InnerX = isMainSouth ? 3.25 : 2.15;
  const roof1InnerZ = isMainSouth ? 1.15 : 0.72;
  const roof1H = isMainSouth ? 1.85 : 1.72;

  const roof1Geo = createRectangularConcavePagodaRoofGeo(
    roof1HalfX,
    roof1HalfZ,
    roof1InnerX,
    roof1InnerZ,
    roof1H,
    0.26,
    18,
    8,
  );
  const roof1 = new THREE.Mesh(roof1Geo, mats.jhingatiRoofMat);
  roof1.position.set(0, roof1BaseY, 0);
  roof1.castShadow = true;
  roof1.receiveShadow = true;
  gate.add(roof1);

  // Carved Gilded Ridge Beam (only on single-tier gates; Main South upper pavilion covers ridge!)
  if (!isMainSouth) {
    const ridgeBeam = new THREE.Mesh(
      new THREE.BoxGeometry(roof1InnerX * 2 + 0.24, 0.16, 0.24),
      mats.gildedCopperMat,
    );
    ridgeBeam.position.set(0, roof1BaseY + roof1H + 0.06, 0);
    gate.add(ridgeBeam);
  }

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const ex = sx * (roof1HalfX - 0.16);
      const ez = sz * (roof1HalfZ - 0.16);
      const eaveCornerSoffitY = roof1BaseY + 0.205;
      const bell = buildDetailedKinkiniBellAssembly(mats, 1.36);
      bell.position.set(ex, eaveCornerSoffitY, ez);

      const cornerShoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.14), mats.gildedCopperMat);
      cornerShoe.position.set(ex, roof1BaseY + 0.36, ez);
      const cornerFlame = new THREE.Mesh(g.flameGeo, mats.buddhaGoldMat);
      cornerFlame.scale.set(1.45, 1.65, 1.45);
      cornerFlame.position.set(ex, roof1BaseY + 0.42, ez);
      cornerFlame.rotation.z = -sx * 0.42;
      cornerFlame.rotation.x = sz * 0.42;
      gate.add(bell, cornerShoe, cornerFlame);
    }
  }

  // Exposed Carved Rafter Beams sealing neatly beneath roof1 soffit
  for (let i = -8; i <= 8; i++) {
    const rx = i * (roof1HalfX / 9.4);
    const rafter = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, 0.12, roof1HalfZ * 1.72),
      mats.carvedTeakWoodMat,
    );
    rafter.position.set(rx, roof1BaseY - 0.04, 0);
    gate.add(rafter);
  }

  // Diagonal Tundal Roof Struts strictly between medallions & tucked cleanly below roof1 soffit
  const strutPositionsX = isMainSouth
    ? [-4.45, -3.15, -1.94, 1.94, 3.15, 4.45]
    : [-3.95, -2.90, -1.86, 1.86, 2.90, 3.95];
  for (const sx of strutPositionsX) {
    for (const zDir of [-1, 1]) {
      const carrier = new THREE.Group();
      carrier.position.set(sx, lintelCenterY - 0.18, zDir * 0.96);
      if (zDir < 0) carrier.rotation.y = Math.PI;

      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.16), mats.carvedTeakWoodMat);
      shoe.position.set(0, -0.02, -0.05);
      const strut = buildTibetanTundalStrut(1.12, mats);
      strut.rotation.x = 0.86;
      carrier.add(shoe, strut);
      gate.add(carrier);
    }
  }

  // =========================================================================
  // 6. PROUD CANTILEVERED DORMER TORANA TYMPANUM (ZERO ROOF CLIPPING!)
  // =========================================================================
  const toranaZ = isMainSouth ? 2.66 : 2.64;
  const toranaY = roof1BaseY + 0.18;
  for (const zDir of [-1, 1]) {
    // Cantilevered gable shelf brackets strictly beneath roof1 soffit tying Torana sill back to entablature
    for (const bx of [-1.18, 1.18]) {
      const consoleBeam = new THREE.Mesh(
        createUvScaledBox(0.18, 0.16, 1.62, 0.4, 0.8),
        mats.carvedTeakWoodMat,
      );
      consoleBeam.position.set(bx, roof1BaseY - 0.04, zDir * 1.76);
      gate.add(consoleBeam);
    }
    const torana = buildTibetanToranaPediment(isMainSouth ? 0.90 : 0.78, mats);
    torana.position.set(0, toranaY, zDir * toranaZ);
    if (zDir < 0) torana.rotation.y = Math.PI;
    gate.add(torana);
  }

  // =========================================================================
  // 7. UPPER TIER CLERESTORY PAVILION (MAIN SOUTH) / DHARMACHAKRA CREST (EAST/NORTH)
  // =========================================================================
  if (isMainSouth) {
    const upperBaseY = roof1BaseY + roof1H - 0.12;
    // Carved teak & gilded copper saddle skirt extending well below roof1 slope (zero perimeter gap!)
    const upperSaddlePlinth = new THREE.Mesh(
      createUvScaledBox(6.94, 0.42, 2.58, 2.0, 0.4),
      mats.carvedTeakWoodMat,
    );
    upperSaddlePlinth.position.set(0, roof1BaseY + roof1H - 0.30, 0);
    const upperSaddleGoldTrim = new THREE.Mesh(
      new THREE.BoxGeometry(6.98, 0.055, 2.62),
      mats.gildedCopperMat,
    );
    upperSaddleGoldTrim.position.set(0, roof1BaseY + roof1H - 0.08, 0);

    const upperBox = new THREE.Mesh(
      createUvScaledBox(6.8, 1.80, 2.45, 2.0, 1.0),
      mats.whiteStuccoMat,
    );
    upperBox.position.set(0, upperBaseY + 0.68, 0);
    upperBox.castShadow = true;

    const upperRedBand = new THREE.Mesh(
      createUvScaledBox(6.94, 0.36, 2.58, 2.0, 0.4),
      mats.tibetanFriezeWoodMat,
    );
    upperRedBand.position.set(0, upperBaseY + 1.42, 0);
    gate.add(upperSaddlePlinth, upperSaddleGoldTrim, upperBox, upperRedBand);

    for (const wx of [-2.1, 0, 2.1]) {
      for (const zDir of [-1, 1]) {
        const clerestoryWin = buildDetailedNewariAnkhiJhyaWindow(mats, {
          scale: 0.66,
          showSideEars: false,
        });
        clerestoryWin.position.set(wx, upperBaseY + 0.68, zDir * 1.228);
        if (zDir < 0) clerestoryWin.rotation.y = Math.PI;
        gate.add(clerestoryWin);
      }
    }

    const roof2BaseY = upperBaseY + 1.56;
    const roof2H = 1.42;
    const roof2Geo = createRectangularConcavePagodaRoofGeo(
      4.45,
      1.95,
      1.65,
      0.52,
      roof2H,
      0.22,
      14,
      6,
    );
    const roof2 = new THREE.Mesh(roof2Geo, mats.gildedCopperMat);
    roof2.position.set(0, roof2BaseY, 0);
    roof2.castShadow = true;
    gate.add(roof2);

    const roof2Ridge = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.14, 0.20),
      mats.agedBronzeMat,
    );
    roof2Ridge.position.set(0, roof2BaseY + roof2H + 0.05, 0);
    gate.add(roof2Ridge);

    const mainGajur = buildTibetanGoldenGajur(
      1.85,
      0.34,
      mats.buddhaGoldMat,
      mats.agedBronzeMat,
      mats.turquoiseCabochonMat,
    );
    mainGajur.position.set(0, roof2BaseY + roof2H + 0.04, 0);
    gate.add(mainGajur);

    for (const sx of [-1.45, 1.45]) {
      const sideGajur = buildTibetanGoldenGajur(
        1.15,
        0.22,
        mats.gildedCopperMat,
        mats.agedBronzeMat,
        mats.coralCabochonMat,
      );
      sideGajur.position.set(sx, roof2BaseY + roof2H + 0.04, 0);
      gate.add(sideGajur);
    }

    // Proud upper Dharmachakra pedestal cleanly elevated above roof2 slope (z in [0.85..1.59], top at +1.02 > slope max 0.97)
    const crestPlinth = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.76, 0.74), mats.agedBronzeMat);
    crestPlinth.position.set(0, roof2BaseY + 0.64, 1.22);
    const crestPlinthCap = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.07, 0.82), mats.gildedCopperMat);
    crestPlinthCap.position.set(0, roof2BaseY + 1.00, 1.22);
    const dharmaCrest = buildDharmachakraAndTwinDeer(mats, 0.84);
    dharmaCrest.position.set(0, roof2BaseY + 1.03, 1.24);
    gate.add(crestPlinth, crestPlinthCap, dharmaCrest);
  } else {
    const roofTopY = roof1BaseY + roof1H + 0.04;
    // Proud upper Dharmachakra pedestal cleanly elevated above roof1 slope (z in [1.07..1.81], top at +1.32 > slope max 1.24)
    const crestPlinth = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.82, 0.74), mats.agedBronzeMat);
    crestPlinth.position.set(0, roof1BaseY + 0.91, 1.44);
    const crestPlinthCap = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.07, 0.82), mats.gildedCopperMat);
    crestPlinthCap.position.set(0, roof1BaseY + 1.30, 1.44);
    const dharmaCrest = buildDharmachakraAndTwinDeer(mats, 0.84);
    dharmaCrest.position.set(0, roof1BaseY + 1.33, 1.46);
    gate.add(crestPlinth, crestPlinthCap, dharmaCrest);

    const mainGajur = buildTibetanGoldenGajur(
      1.68,
      0.30,
      mats.buddhaGoldMat,
      mats.agedBronzeMat,
      mats.turquoiseCabochonMat,
    );
    mainGajur.position.set(0, roofTopY, 0);
    gate.add(mainGajur);

    for (const sx of [-1.65, 1.65]) {
      const sideGajur = buildTibetanGoldenGajur(
        1.02,
        0.19,
        mats.gildedCopperMat,
        mats.agedBronzeMat,
        mats.coralCabochonMat,
      );
      sideGajur.position.set(sx, roofTopY, 0);
      gate.add(sideGajur);
    }
  }

  // =========================================================================
  // 8. GUARDIAN SNOW LIONS, PRAYER WHEEL RACKS & PLAQUE STAND (SOUTH KORA DWAR)
  // =========================================================================
  if (isMainSouth) {
    for (const sx of [-3.52, 3.52]) {
      const lion = buildSculptedTibetanSnowLion(mats, { scale: 0.96 });
      lion.position.set(sx, 0, -2.96);
      lion.rotation.y = Math.PI;
      gate.add(lion);
    }

    for (const side of [-1, 1]) {
      const rx = side * 6.4;
      const rackPlinth = new THREE.Mesh(
        createUvScaledBox(3.4, 0.24, 0.64, 1.2, 0.3),
        mats.graniteCurbMat,
      );
      rackPlinth.position.set(rx, 0.12, -1.8);
      const rackFrame = new THREE.Mesh(
        createUvScaledBox(3.2, 1.48, 0.48, 1.2, 0.6),
        mats.tibetanVermilionWoodMat,
      );
      rackFrame.position.set(rx, 0.96, -1.8);
      rackFrame.castShadow = true;
      const rackCap = new THREE.Mesh(
        createRectangularConcavePagodaRoofGeo(1.75, 0.42, 1.25, 0.12, 0.45, 0.08, 10, 4),
        mats.jhingatiRoofMat,
      );
      rackCap.position.set(rx, 1.70, -1.8);
      gate.add(rackPlinth, rackFrame, rackCap);

      for (let w = 0; w < 3; w++) {
        const wheel = new THREE.Group();
        const cyl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.19, 0.19, 0.44, 14),
          mats.prayerWheelBrassMat,
        );
        const cap = new THREE.Mesh(
          new THREE.ConeGeometry(0.20, 0.11, 14),
          mats.gildedCopperMat,
        );
        cap.position.y = 0.27;
        const botCap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.08, 0.08, 12),
          mats.agedBronzeMat,
        );
        botCap.position.y = -0.26;
        wheel.add(cyl, cap, botCap);
        wheel.userData.noMerge = true;
        wheel.userData.prayerWheel = { angle: w * 0.6, velocity: 0.25 };
        wheel.position.set(gx + rx - 0.8 + w * 0.8, plazaY + 0.98, gz - 1.8);
        dynamicGroup.add(wheel);
        prayerWheelSpinners.push(wheel);
      }
    }

    // Freestanding Carved Brick & Granite Heritage Plaque Stand inside right of South Gate
    const standPlinth = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.28, 0.56), mats.graniteCurbMat);
    standPlinth.position.set(4.8, 0.14, -4.8);
    const plaqueStand = new THREE.Mesh(
      createUvScaledBox(1.75, 2.05, 0.26, 1.0, 1.0),
      mats.dachiBrickMat,
    );
    plaqueStand.position.set(4.8, 1.30, -4.8);
    plaqueStand.castShadow = true;
    const standCap = new THREE.Mesh(
      createRectangularConcavePagodaRoofGeo(1.06, 0.34, 0.65, 0.10, 0.42, 0.06, 8, 3),
      mats.jhingatiRoofMat,
    );
    standCap.position.set(4.8, 2.32, -4.8);
    const plaqueFace = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.78, 0.04), mats.boudhaPlaqueMat);
    plaqueFace.position.set(4.8, 1.54, -4.645);
    const plaqueBack = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.78, 0.04), mats.boudhaPlaqueMat);
    plaqueBack.rotation.y = Math.PI;
    plaqueBack.position.set(4.8, 1.54, -4.955);
    gate.add(standPlinth, plaqueStand, standCap, plaqueFace, plaqueBack);
  }

  // Warm Gatehouse Portal Beacon Light (for all 3 gates)
  const gateLight = new THREE.PointLight(0xffb454, isMainSouth ? 4.8 : 3.6, 20, 1.8);
  gateLight.position.set(
    gx - Math.sin(rotY) * 0.8,
    plazaY + (isMainSouth ? 4.3 : 3.7),
    gz - Math.cos(rotY) * 0.8,
  );
  beaconLights.push(gateLight);
  dynamicGroup.add(gateLight);

  return gate;
}

/**
 * Builds an authentic multi-tiered Newari votive Chaitya stupa replacing crude Box+Cone corners.
 * Supports pure whitewashed Boudhanath Mandala & Kora-wall Chaitya stupas (`allWhitewashed: true`).
 */
export function buildDetailedVotiveChaitya(
  mats: StupaPbrMaterials,
  scale = 1.0,
  options?: { allWhitewashed?: boolean },
): THREE.Group {
  const g = getBoudhaGateSharedCache();
  const chaitya = new THREE.Group();
  const whitewashed = options?.allWhitewashed ?? false;

  const step1 = new THREE.Mesh(
    new THREE.BoxGeometry(1.02, 0.24, 1.02),
    whitewashed ? mats.whiteStuccoMat : mats.carvedBasaltMat,
  );
  step1.position.y = 0.12;
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.28, 0.86), mats.whiteStuccoMat);
  step2.position.y = 0.38;
  const lotusCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.36, 0.055, 8, 16),
    whitewashed ? mats.whiteStuccoMat : mats.gildedCopperMat,
  );
  lotusCollar.rotation.x = Math.PI * 0.5;
  lotusCollar.position.y = 0.54;
  const dome = new THREE.Mesh(g.chaityaDomeGeo, mats.whiteStuccoMat);
  dome.position.y = 0.55;
  dome.castShadow = true;

  if (whitewashed) {
    // Pure whitewashed Harmika + conical ringed whitewashed spire & white lotus bud finial (real Boudhanath look)
    const harmika = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.20, 0.34), mats.whiteStuccoMat);
    harmika.position.y = 1.11;
    const harmikaRim = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.05, 0.39), mats.whiteStuccoMat);
    harmikaRim.position.y = 1.22;

    const spirePts: THREE.Vector2[] = [new THREE.Vector2(0.002, 0.0), new THREE.Vector2(0.18, 0.0)];
    for (let r = 0; r < 7; r++) {
      const y0 = r * 0.068;
      const rad0 = THREE.MathUtils.lerp(0.175, 0.045, r / 7);
      spirePts.push(new THREE.Vector2(rad0, y0 + 0.012));
      spirePts.push(new THREE.Vector2(rad0 * 0.82, y0 + 0.056));
    }
    spirePts.push(
      new THREE.Vector2(0.068, 0.50),
      new THREE.Vector2(0.075, 0.55),
      new THREE.Vector2(0.032, 0.62),
      new THREE.Vector2(0.002, 0.68),
    );
    const whiteSpireGeo = weldLatheSeamNormals(new THREE.LatheGeometry(spirePts, 16), 16);
    const whiteSpire = new THREE.Mesh(whiteSpireGeo, mats.whiteStuccoMat);
    whiteSpire.position.y = 1.24;
    whiteSpire.castShadow = true;
    chaitya.add(step1, step2, lotusCollar, dome, harmika, harmikaRim, whiteSpire);
  } else {
    const harmika = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.34), mats.gildedCopperMat);
    harmika.position.y = 1.12;
    const gajur = buildTibetanGoldenGajur(0.68, 0.14, mats.buddhaGoldMat, mats.agedBronzeMat, mats.turquoiseCabochonMat);
    gajur.position.y = 1.23;
    chaitya.add(step1, step2, lotusCollar, dome, harmika, gajur);
  }

  chaitya.scale.setScalar(scale);
  return chaitya;
}

export interface AjimaShrineBuild {
  staticGroup: THREE.Group;
  flameNodes: THREE.Object3D[];
}

/**
 * Builds an intricate, multi-tiered Newari-Tibetan Ajima (Hariti) Two-Tier Pagoda Shrine
 * with stepped basalt-granite lotus plinth, guarded South stairs, recessed Sanctum Portal
 * housing a sculpted golden Hariti/Tara idol under a projecting Torana tympanum,
 * Ankhi-Jhya lattice windows on all sides, Dhalin rafters, 24 carved Tundal struts,
 * ribbed Jhingati + gilded copper pagoda roofs with tethered corner bells, Harmika crown,
 * and a sculpted 5-wick brass Diyo butter-lamp altar.
 */
export function buildDetailedAjimaShrine(mats: StupaPbrMaterials): AjimaShrineBuild {
  const g = getBoudhaGateSharedCache();
  const root = new THREE.Group();
  root.name = 'BoudhanathAjimaShrine';

  const gold = mats.gildedCopperMat;
  const brightGold = mats.buddhaGoldMat;
  const bronze = mats.agedBronzeMat;
  const teak = mats.carvedTeakWoodMat;
  const deepTeak = mats.deepTeakWoodMat;
  const vermilion = mats.tibetanVermilionWoodMat;
  const basalt = mats.carvedBasaltMat;
  const granite = mats.graniteCurbMat;
  const sandstone = mats.sandstoneCopingMat;
  const turq = mats.turquoiseCabochonMat;
  const coral = mats.coralCabochonMat;

  // -------------------------------------------------------------------------
  // 1. MULTI-STEPPED CARVED BASALT, GRANITE & BRICK LOTUS PLINTH (y = 0..0.86)
  // -------------------------------------------------------------------------
  const footBasalt = new THREE.Mesh(
    createUvScaledBox(4.88, 0.22, 4.88, 1.8, 0.4),
    basalt,
  );
  footBasalt.position.y = 0.11;
  footBasalt.castShadow = true;
  footBasalt.receiveShadow = true;

  const dadoGranite = new THREE.Mesh(
    createUvScaledBox(4.44, 0.34, 4.44, 1.8, 0.4),
    granite,
  );
  dadoGranite.position.y = 0.39;
  dadoGranite.castShadow = true;
  dadoGranite.receiveShadow = true;

  const copingSand = new THREE.Mesh(
    createUvScaledBox(4.24, 0.16, 4.24, 1.8, 0.35),
    sandstone,
  );
  copingSand.position.y = 0.64;
  copingSand.receiveShadow = true;

  const collarBasalt = new THREE.Mesh(
    createUvScaledBox(3.76, 0.14, 3.76, 1.4, 0.3),
    basalt,
  );
  collarBasalt.position.y = 0.79;
  collarBasalt.receiveShadow = true;
  root.add(footBasalt, dadoGranite, copingSand, collarBasalt);

  // Recessed brick dado panels & gilded lotus medallions on plinth sides
  for (let side = 0; side < 4; side++) {
    const faceGroup = new THREE.Group();
    faceGroup.rotation.y = side * Math.PI * 0.5;
    if (side === 0) {
      // South facade flanks stair with twin recessed dado bays
      for (const sx of [-1.48, 1.48]) {
        const panel = new THREE.Mesh(createUvScaledBox(1.06, 0.22, 0.036, 0.8, 0.4), mats.dachiBrickMat);
        panel.position.set(sx, 0.39, 2.238);
        const boss = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.014, 6, 14), gold);
        boss.position.set(sx, 0.39, 2.262);
        const gem = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), coral);
        gem.scale.set(1, 1, 0.5);
        gem.position.set(sx, 0.39, 2.268);
        faceGroup.add(panel, boss, gem);
      }
    } else {
      for (const sx of [-1.10, 0, 1.10]) {
        const panel = new THREE.Mesh(createUvScaledBox(0.92, 0.22, 0.036, 0.8, 0.4), mats.dachiBrickMat);
        panel.position.set(sx, 0.39, 2.238);
        const boss = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.014, 6, 14), gold);
        boss.position.set(sx, 0.39, 2.262);
        const gem = new THREE.Mesh(
          new THREE.SphereGeometry(0.038, 8, 6),
          sx === 0 ? turq : coral,
        );
        gem.scale.set(1, 1, 0.5);
        gem.position.set(sx, 0.39, 2.268);
        faceGroup.add(panel, boss, gem);
      }
    }
    root.add(faceGroup);
  }

  // South Approach Stairway + Guardian Stone Cheek Lions
  for (let st = 0; st < 4; st++) {
    const stepH = 0.18;
    const stepD = 0.20;
    const step = new THREE.Mesh(
      createUvScaledBox(1.56, stepH, 0.52 - st * 0.08, 1.0, 0.3),
      st % 2 === 0 ? granite : sandstone,
    );
    step.position.set(0, 0.09 + st * stepH, 2.50 - st * stepD);
    step.castShadow = true;
    step.receiveShadow = true;
    root.add(step);
  }
  for (const sx of [-1, 1]) {
    const cheek = new THREE.Mesh(createUvScaledBox(0.42, 0.36, 0.62, 0.5, 0.4), basalt);
    cheek.position.set(sx * 0.96, 0.18, 2.38);
    cheek.castShadow = true;
    const miniLion = buildSculptedTibetanSnowLion(mats, { scale: 0.38, compactPedestal: true });
    miniLion.position.set(sx * 0.96, 0.36, 2.42);
    root.add(cheek, miniLion);
  }

  // -------------------------------------------------------------------------
  // 2. DACHI-APPA SANCTUM CUBE, CARVED CORNER PILASTERS & HARITI PORTAL
  // -------------------------------------------------------------------------
  const sanctumBrick = new THREE.Mesh(
    createUvScaledBox(3.28, 2.66, 3.28, 1.8, 1.6),
    mats.dachiBrickMat,
  );
  sanctumBrick.position.y = 0.86 + 1.33;
  sanctumBrick.castShadow = true;
  sanctumBrick.receiveShadow = true;
  root.add(sanctumBrick);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pilaster = new THREE.Mesh(
        createUvScaledBox(0.28, 2.52, 0.28, 0.4, 1.6),
        teak,
      );
      pilaster.position.set(sx * 1.56, 0.86 + 1.26, sz * 1.56);
      const pilShoe = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.34), basalt);
      pilShoe.position.set(sx * 1.56, 0.95, sz * 1.56);
      const pilCap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.34), gold);
      pilCap.position.set(sx * 1.56, 3.31, sz * 1.56);
      root.add(pilaster, pilShoe, pilCap);
    }
  }

  // Carved South (+Z) Recessed Sanctum Portal housing Sculpted Golden Hariti/Tara Deity
  const portal = new THREE.Group();
  portal.position.set(0, 0.86, 1.642);

  const recessBack = new THREE.Mesh(new THREE.BoxGeometry(1.26, 2.02, 0.036), basalt);
  recessBack.position.set(0, 1.01, 0.020);
  const thresholdSill = new THREE.Mesh(createUvScaledBox(1.76, 0.12, 0.46, 0.8, 0.3), sandstone);
  thresholdSill.position.set(0, 0.06, 0.22);
  const doorHeader = new THREE.Mesh(createUvScaledBox(1.88, 0.18, 0.28, 0.9, 0.35), teak);
  doorHeader.position.set(0, 2.10, 0.12);
  const doorHeaderFrieze = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.085, 0.05), vermilion);
  doorHeaderFrieze.position.set(0, 2.10, 0.27);
  portal.add(recessBack, thresholdSill, doorHeader, doorHeaderFrieze);

  for (const sx of [-1, 1]) {
    const jamb = new THREE.Mesh(createUvScaledBox(0.24, 1.94, 0.20, 0.3, 1.1), teak);
    jamb.position.set(sx * 0.72, 1.09, 0.10);
    jamb.castShadow = true;
    const colonnette = new THREE.Mesh(g.winColonnetteGeo, deepTeak);
    colonnette.scale.set(1.25, 1.72, 1.25);
    colonnette.position.set(sx * 0.72, 0.12, 0.21);

    // Visible brass hinge barrels anchoring each temple shutter cleanly onto the inner front corner of jamb
    for (const hy of [0.46, 1.62]) {
      const sHinge = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.11, 8), gold);
      sHinge.position.set(sx * 0.60, hy, 0.21);
      portal.add(sHinge);
    }

    // Open gilded-and-vermilion temple shutters swung wide outward (clear of inner altar & lotus throne!)
    const leafPivot = new THREE.Group();
    leafPivot.position.set(sx * 0.60, 0.12, 0.22);
    leafPivot.rotation.y = sx * 1.66;
    const leafFrame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.82, 0.06), teak);
    leafFrame.position.set(-sx * 0.23, 0.91, 0);
    const leafPanel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.56, 0.078), vermilion);
    leafPanel.position.set(-sx * 0.23, 0.91, 0);
    for (let b = 0; b < 4; b++) {
      for (const zf of [-0.044, 0.044]) {
        const boss = new THREE.Mesh(new THREE.SphereGeometry(0.024, 7, 6), brightGold);
        boss.position.set(-sx * 0.23, 0.36 + b * 0.36, zf);
        leafPivot.add(boss);
      }
    }
    leafPivot.add(leafFrame, leafPanel);
    portal.add(jamb, colonnette, leafPivot);
  }

  // Interior Altar Plinth + Sculpted Golden Ajima/Tara Idol + Offering Bowls (cleanly clear of open shutters)
  const innerAltar = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.24, 0.42), bronze);
  innerAltar.position.set(0, 0.22, 0.22);
  const idol = buildSculptedDhyaniBuddha(mats, {
    scale: 1.04,
    reliefFlattenZ: 0.90,
    includePrabhamandala: false,
  });
  idol.position.set(0, 0.34, 0.21);
  portal.add(innerAltar, idol);

  for (const bx of [-0.33, 0.33]) {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.024, 0.036, 10), brightGold);
    bowl.position.set(bx, 0.358, 0.30);
    portal.add(bowl);
  }

  // Projecting Gilded Torana Tympanum Arch crowning the South Portal cleanly up to upperFrieze
  const portalTorana = buildTibetanToranaPediment(0.48, mats, { dormerDepth: 0.21 });
  portalTorana.position.set(0, 2.19, 0.24);
  portal.add(portalTorana);
  root.add(portal);

  // Carved Ankhi-Jhya Lattice Windows on East, West, and North Sanctum walls
  for (let side = 1; side <= 3; side++) {
    const winWrap = new THREE.Group();
    winWrap.rotation.y = side * Math.PI * 0.5;
    const win = buildDetailedNewariAnkhiJhyaWindow(mats, { scale: 0.96, showSideEars: true });
    win.position.set(0, 2.16, 1.642);
    winWrap.add(win);
    root.add(winWrap);
  }

  // -------------------------------------------------------------------------
  // 3. DHALIN RAFTERS, ENTABLATURE COLLAR & 16 TUNDAL STRUTS
  // -------------------------------------------------------------------------
  const architrave = new THREE.Mesh(createUvScaledBox(3.48, 0.14, 3.48, 1.8, 0.3), teak);
  architrave.position.y = 3.31;
  const upperFrieze = new THREE.Mesh(
    createUvScaledBox(3.58, 0.20, 3.58, 1.8, 0.35),
    mats.tibetanFriezeWoodMat,
  );
  upperFrieze.position.y = 3.56;
  root.add(architrave, upperFrieze);

  for (let side = 0; side < 4; side++) {
    const sideGroup = new THREE.Group();
    sideGroup.rotation.y = side * Math.PI * 0.5;

    for (let j = -3; j <= 3; j++) {
      if (side === 0 && Math.abs(j) <= 1) continue;
      const jx = side === 0 && Math.abs(j) === 2 ? Math.sign(j) * 0.96 : j * 0.44;
      const joist = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.30), teak);
      joist.position.set(jx, 3.44, 1.72);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.13, 0.03), gold);
      cap.position.set(jx, 3.44, 1.88);
      sideGroup.add(joist, cap);
    }

    const strutXs = side === 0 ? [-1.32, -0.96, 0.96, 1.32] : [-1.24, -0.52, 0.52, 1.24];
    for (const sx of strutXs) {
      const strut = buildTibetanTundalStrut(0.90, mats);
      strut.position.set(sx, 3.00, 1.64);
      strut.rotation.x = 0.88;
      sideGroup.add(strut);
    }
    root.add(sideGroup);
  }

  // -------------------------------------------------------------------------
  // 4. FIRST RIBBED JHINGATI PAGODA ROOF, HIP RIDGES & TETHERED KINKINI BELLS
  // -------------------------------------------------------------------------
  const roof1Y = 3.60;
  const roof1 = new THREE.Mesh(
    createSquareConcavePagodaCapGeo(2.88, 1.16, 1.24, 0.24, 16),
    mats.jhingatiRoofMat,
  );
  roof1.position.y = roof1Y;
  roof1.castShadow = true;
  roof1.receiveShadow = true;
  root.add(roof1);

  // Under-eave dark teak rafter lattice tucked strictly beneath roof1 soffit & split clear of portal dormer
  for (let i = -3; i <= 3; i++) {
    const off = i * 0.62;
    if (i >= 2) {
      for (const sx of [-1, 1]) {
        const rxSide = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.068, 0.085), deepTeak);
        rxSide.position.set(sx * 1.60, roof1Y - 0.036, off);
        root.add(rxSide);
      }
    } else {
      const rx = new THREE.Mesh(new THREE.BoxGeometry(4.68, 0.068, 0.085), deepTeak);
      rx.position.set(0, roof1Y - 0.036, off);
      root.add(rx);
    }

    if (Math.abs(i) <= 1) {
      const rzBack = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.068, 3.16), deepTeak);
      rzBack.position.set(off, roof1Y - 0.036, -0.76);
      root.add(rzBack);
    } else {
      const rz = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.068, 4.68), deepTeak);
      rz.position.set(off, roof1Y - 0.036, 0);
      root.add(rz);
    }
  }

  // 4 Gilded hip-ridge ribs seated flush along exact concave roof1 curve, corner finials & Kinkini bells
  const r1Eave = Math.max(0.024, Math.min(0.09, 2.88 * 0.075));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const hipPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 12; i++) {
        const v = (i / 12) * 0.965;
        const h = THREE.MathUtils.lerp(1.16, 2.88, v);
        const surfY =
          r1Eave +
          (1.24 - r1Eave) * (1 - Math.pow(v, 0.72)) +
          Math.pow(v, 1.75) * 0.24;
        hipPts.push(new THREE.Vector3(sx * h, roof1Y + surfY + 0.015, sz * h));
      }
      const hipGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hipPts), 20, 0.050, 10, false);
      const hip = new THREE.Mesh(hipGeo, gold);
      root.add(hip);

      const cx = sx * 2.80;
      const cz = sz * 2.80;
      const cornerFlame = new THREE.Mesh(g.flameGeo, brightGold);
      cornerFlame.scale.set(1.25, 1.45, 1.25);
      cornerFlame.position.set(cx, roof1Y + 0.33, cz);
      cornerFlame.rotation.z = -sx * 0.42;
      cornerFlame.rotation.x = sz * 0.42;

      const bell1 = buildDetailedKinkiniBellAssembly(mats, 1.28);
      bell1.position.set(sx * 2.68, roof1Y + 0.195, sz * 2.68);
      root.add(cornerFlame, bell1);
    }
  }

  // -------------------------------------------------------------------------
  // 5. SECOND STORY CLERESTORY PAVILION (4 ANKHI-JHYA WINDOWS + 8 STRUTS)
  // -------------------------------------------------------------------------
  const upperBaseY = 4.74;
  const upperCore = new THREE.Mesh(
    createUvScaledBox(2.26, 1.54, 2.26, 1.4, 1.0),
    mats.dachiBrickMat,
  );
  upperCore.position.y = upperBaseY + 0.77;
  upperCore.castShadow = true;

  const upperBaseCollar = new THREE.Mesh(
    createUvScaledBox(2.40, 0.14, 2.40, 1.2, 0.3),
    basalt,
  );
  upperBaseCollar.position.y = upperBaseY + 0.07;

  const upperFriezeBand = new THREE.Mesh(
    createUvScaledBox(2.42, 0.28, 2.42, 1.4, 0.35),
    mats.tibetanFriezeWoodMat,
  );
  upperFriezeBand.position.y = upperBaseY + 1.40;
  root.add(upperCore, upperBaseCollar, upperFriezeBand);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const upPil = new THREE.Mesh(new THREE.BoxGeometry(0.20, 1.34, 0.20), teak);
      upPil.position.set(sx * 1.08, upperBaseY + 0.81, sz * 1.08);
      root.add(upPil);
    }
  }

  for (let side = 0; side < 4; side++) {
    const sGroup = new THREE.Group();
    sGroup.rotation.y = side * Math.PI * 0.5;
    const upWin = buildDetailedNewariAnkhiJhyaWindow(mats, { scale: 0.70, showSideEars: true });
    upWin.position.set(0, upperBaseY + 0.76, 1.132);
    sGroup.add(upWin);

    for (const sx of [-0.84, 0.84]) {
      const upStrut = buildTibetanTundalStrut(0.64, mats);
      upStrut.position.set(sx, upperBaseY + 1.00, 1.12);
      upStrut.rotation.x = 0.86;
      sGroup.add(upStrut);
    }
    root.add(sGroup);
  }

  // -------------------------------------------------------------------------
  // 6. SECOND GILDED PAGODA ROOF, HARMIKA CROWN, CHHATRA & KALASH GAJUR
  // -------------------------------------------------------------------------
  const roof2Y = 6.26;
  const roof2 = new THREE.Mesh(
    createSquareConcavePagodaCapGeo(2.08, 0.34, 1.08, 0.20, 14),
    gold,
  );
  roof2.position.y = roof2Y;
  roof2.castShadow = true;
  root.add(roof2);

  const r2Eave = Math.max(0.024, Math.min(0.09, 2.08 * 0.075));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const hipPts2: THREE.Vector3[] = [];
      for (let i = 0; i <= 12; i++) {
        const v = (i / 12) * 0.96;
        const h = THREE.MathUtils.lerp(0.34, 2.08, v);
        const surfY =
          r2Eave +
          (1.08 - r2Eave) * (1 - Math.pow(v, 0.72)) +
          Math.pow(v, 1.75) * 0.20;
        hipPts2.push(new THREE.Vector3(sx * h, roof2Y + surfY + 0.012, sz * h));
      }
      const hip2 = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hipPts2), 18, 0.038, 10, false),
        bronze,
      );
      const flame2 = new THREE.Mesh(g.flameGeo, brightGold);
      flame2.scale.set(1.05, 1.22, 1.05);
      flame2.position.set(sx * 2.00, roof2Y + 0.27, sz * 2.00);
      flame2.rotation.z = -sx * 0.42;
      flame2.rotation.x = sz * 0.42;

      const bell2 = buildDetailedKinkiniBellAssembly(mats, 1.08);
      bell2.position.set(sx * 1.92, roof2Y + 0.158, sz * 1.92);
      root.add(hip2, flame2, bell2);
    }
  }

  const harmika = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.56), bronze);
  harmika.position.y = roof2Y + 1.14;
  const harmikaTrim = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.62), brightGold);
  harmikaTrim.position.y = roof2Y + 1.24;
  root.add(harmika, harmikaTrim);

  const aGajur = buildTibetanGoldenGajur(1.36, 0.24, brightGold, bronze, turq);
  aGajur.position.y = roof2Y + 1.26;
  const chhatraRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.020, 7, 22), brightGold);
  chhatraRing.rotation.x = Math.PI * 0.5;
  chhatraRing.position.y = roof2Y + 1.82;
  root.add(aGajur, chhatraRing);

  // -------------------------------------------------------------------------
  // 7. MUSEUM-GRADE 5-WICK CHASED BRASS TEMPLE OIL-LAMP PEDESTAL (FRONT +Z ALTAR)
  // -------------------------------------------------------------------------
  const lampGroup = new THREE.Group();
  lampGroup.position.set(0, 0, 2.74);

  const lampBasaltPlinth = new THREE.Mesh(g.ajimaLampBasaltGeo, basalt);
  lampBasaltPlinth.castShadow = true;
  lampBasaltPlinth.receiveShadow = true;

  const lampGraniteRing = new THREE.Mesh(new THREE.TorusGeometry(0.246, 0.013, 10, 36), mats.graniteCurbMat);
  lampGraniteRing.rotation.x = Math.PI * 0.5;
  lampGraniteRing.position.y = 0.136;

  const lampStand = new THREE.Mesh(g.ajimaLampChaliceGeo, mats.hammeredBronzeBowlMat);
  lampStand.position.y = 0.14;
  lampStand.castShadow = true;
  lampStand.receiveShadow = true;

  // Sculpted gilded lotus petals cupping pedestal foot (y = 0.16) & main bowl underside (y = 0.72)
  for (let p = 0; p < 12; p++) {
    const a = (p / 12) * Math.PI * 2;
    const footPetal = new THREE.Mesh(g.petalGeo, p % 2 === 0 ? brightGold : gold);
    footPetal.scale.set(0.56, 0.52, 0.55);
    footPetal.position.set(Math.cos(a) * 0.184, 0.168, Math.sin(a) * 0.184);
    footPetal.rotation.order = 'YXZ';
    footPetal.rotation.y = Math.atan2(Math.cos(a), Math.sin(a));
    footPetal.rotation.x = 0.78;
    lampGroup.add(footPetal);
  }
  for (let p = 0; p < 16; p++) {
    const a = (p / 16) * Math.PI * 2;
    const bowlPetal = new THREE.Mesh(g.petalGeo, p % 2 === 0 ? brightGold : gold);
    bowlPetal.scale.set(0.68, 0.78, 0.62);
    bowlPetal.position.set(Math.cos(a) * 0.215, 0.718, Math.sin(a) * 0.215);
    bowlPetal.rotation.order = 'YXZ';
    bowlPetal.rotation.y = Math.atan2(Math.cos(a), Math.sin(a));
    bowlPetal.rotation.x = 1.05;
    lampGroup.add(bowlPetal);
  }

  // Pearl bead belt & turquoise/coral cabochons around the bulbous Kumbha knop (y = 0.455)
  const knopRing = new THREE.Mesh(new THREE.TorusGeometry(0.156, 0.0085, 10, 36), brightGold);
  knopRing.rotation.x = Math.PI * 0.5;
  knopRing.position.y = 0.455;
  lampGroup.add(knopRing);

  for (let j = 0; j < 8; j++) {
    const a = (j / 8) * Math.PI * 2;
    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.019, 0.012, 12), brightGold);
    bezel.position.set(Math.cos(a) * 0.156, 0.455, Math.sin(a) * 0.156);
    bezel.rotation.order = 'YXZ';
    bezel.rotation.y = Math.atan2(Math.cos(a), Math.sin(a));
    bezel.rotation.x = Math.PI * 0.5;
    const cab = new THREE.Mesh(
      new THREE.SphereGeometry(0.012, 10, 8),
      j % 2 === 0 ? turq : coral,
    );
    cab.scale.set(1, 1, 0.6);
    cab.position.set(Math.cos(a) * 0.162, 0.455, Math.sin(a) * 0.162);
    cab.rotation.order = 'YXZ';
    cab.rotation.y = Math.atan2(Math.cos(a), Math.sin(a));
    lampGroup.add(bezel, cab);
  }

  // Recessed interior dark bronze basin & golden ghee oil pool
  const innerOilWell = new THREE.Mesh(new THREE.CylinderGeometry(0.242, 0.228, 0.016, 36), bronze);
  innerOilWell.position.y = 0.810;
  const innerGheePool = new THREE.Mesh(new THREE.CylinderGeometry(0.232, 0.232, 0.006, 36), brightGold);
  innerGheePool.position.y = 0.818;

  // High-resolution sculpted golden central Kalash finial & turquoise Chintamani jewel
  const centerKalash = new THREE.Mesh(g.ajimaCenterKalashGeo, brightGold);
  centerKalash.position.y = 0.816;
  centerKalash.castShadow = true;
  const centerKalashBand = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.005, 8, 24), gold);
  centerKalashBand.rotation.x = Math.PI * 0.5;
  centerKalashBand.position.y = 0.914;
  const centerChintamani = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 10), turq);
  centerChintamani.position.y = 1.064;
  const centerFlameCrest = new THREE.Mesh(g.flameGeo, brightGold);
  centerFlameCrest.scale.set(0.42, 0.54, 0.42);
  centerFlameCrest.position.y = 1.078;

  lampGroup.add(
    lampBasaltPlinth,
    lampGraniteRing,
    lampStand,
    innerOilWell,
    innerGheePool,
    centerKalash,
    centerKalashBand,
    centerChintamani,
    centerFlameCrest,
  );
  root.add(lampGroup);

  const flameNodes: THREE.Object3D[] = [];
  for (let w = 0; w < 5; w++) {
    const a = (w / 5) * Math.PI * 2;
    const fx = Math.cos(a) * 0.214;
    const fz = Math.sin(a) * 0.214;
    const wickGoblet = new THREE.Mesh(g.ajimaWickGobletGeo, mats.hammeredBronzeBowlMat);
    wickGoblet.position.set(fx, 0.818, 2.74 + fz);
    wickGoblet.castShadow = true;
    const wickRim = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0038, 8, 24), brightGold);
    wickRim.rotation.x = Math.PI * 0.5;
    wickRim.position.set(fx, 0.865, 2.74 + fz);
    root.add(wickGoblet, wickRim);

    const flame = createRealisticDiyoFireRig({
      flameRadius: 0.020,
      flameHeight: 0.086,
      includeGheeBowlRadius: 0.030,
      includeWick: true,
      haloScale: 0.88,
      wickLeanZ: 0.04,
    });
    flame.position.set(fx, 0.854, 2.74 + fz);
    flame.userData.noMerge = true;
    flameNodes.push(flame);
  }

  return { staticGroup: root, flameNodes };
}

/**
 * Builds an architectural carved teakwood & copper-roofed Newari Temple Bell Pavilion
 * replacing primitive box posts and cylinder bells.
 */
export function buildSculptedTempleBellPavilion(
  mats: StupaPbrMaterials,
): THREE.Group {
  const g = getBoudhaGateSharedCache();
  const bellGroup = new THREE.Group();
  const frameMat = mats.deepTeakWoodMat;
  const goldMat = mats.gildedCopperMat;
  const bronzeMat = mats.agedBronzeMat;

  for (const sx of [-1, 1]) {
    const stoneFoot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.24), mats.carvedBasaltMat);
    stoneFoot.position.set(sx * 0.38, 0.07, 0);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.50, 0.11), frameMat);
    post.position.set(sx * 0.38, 0.89, 0);
    post.castShadow = true;
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.26, 0.06), mats.carvedTeakWoodMat);
    brace.position.set(sx * 0.28, 1.48, 0);
    brace.rotation.z = sx * 0.72;
    bellGroup.add(stoneFoot, post, brace);
  }

  const beam = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.14, 0.18), mats.tibetanVermilionWoodMat);
  beam.position.y = 1.66;
  const capRoof = new THREE.Mesh(
    createRectangularConcavePagodaRoofGeo(0.72, 0.30, 0.42, 0.08, 0.32, 0.06, 8, 4),
    goldMat,
  );
  capRoof.position.y = 1.72;
  const capFinial = new THREE.Mesh(g.gajurBaseGeo, mats.buddhaGoldMat);
  capFinial.scale.setScalar(0.55);
  capFinial.position.y = 2.02;
  bellGroup.add(beam, capRoof, capFinial);

  const swingPivot = new THREE.Group();
  swingPivot.position.y = 1.58;
  const hanger = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 12), bronzeMat);
  hanger.position.y = -0.05;

  const bellPts = new THREE.SplineCurve([
    new THREE.Vector2(0.008, 0.0),
    new THREE.Vector2(0.246, 0.014),
    new THREE.Vector2(0.225, 0.056),
    new THREE.Vector2(0.184, 0.145),
    new THREE.Vector2(0.158, 0.255),
    new THREE.Vector2(0.142, 0.355),
    new THREE.Vector2(0.088, 0.428),
    new THREE.Vector2(0.010, 0.462),
  ]).getPoints(32);
  const bellLathe = weldLatheSeamNormals(
    new THREE.LatheGeometry(bellPts, 32),
    32,
  );
  const bellBody = new THREE.Mesh(bellLathe, mats.hammeredBronzeBowlMat);
  bellBody.position.y = -0.52;
  bellBody.castShadow = true;
  const bellBand = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.014, 10, 28), mats.buddhaGoldMat);
  bellBand.rotation.x = Math.PI * 0.5;
  bellBand.position.y = -0.44;
  const bellShoulderBand = new THREE.Mesh(new THREE.TorusGeometry(0.148, 0.011, 8, 26), mats.buddhaGoldMat);
  bellShoulderBand.rotation.x = Math.PI * 0.5;
  bellShoulderBand.position.y = -0.20;
  swingPivot.add(bellShoulderBand);

  const clapperPivot = new THREE.Group();
  clapperPivot.position.y = -0.44;
  const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), goldMat);
  clapper.position.y = -0.14;
  clapperPivot.add(clapper);

  swingPivot.add(hanger, bellBody, bellBand, clapperPivot);
  bellGroup.add(swingPivot);
  bellGroup.userData.bellSwingPivot = swingPivot;
  bellGroup.userData.bellClapperPivot = clapperPivot;
  return bellGroup;
}

/**
 * Builds an ultra-detailed, authentic Boudhanath Kora Thangka & Singing-Bowl Merchant Stall
 * featuring a carved granite plinth, paneled Newari teak-and-vermilion counter with Tibetan
 * brocade runner, 4-post sloped pavilion roof with exposed rafters and scalloped valance pelmet,
 * hanging Sukunda lanterns, 3 physical dowel-mounted silk Thangka scrolls, rolled scroll rack,
 * hammered singing bowls on cushions with mallets, standing Mani prayer wheels, miniature Buddha
 * & votive Chaitya riser, velvet Mala bead easel, Ghanta/Vajra set, and butter lamp.
 */
export function buildDetailedTibetanMerchantStall(
  mats: StupaPbrMaterials,
  variantIdx = 0,
): THREE.Group {
  const g = getBoudhaGateSharedCache();
  const root = new THREE.Group();

  const teak = mats.carvedTeakWoodMat;
  const deepTeak = mats.deepTeakWoodMat;
  const vermilion = mats.tibetanVermilionWoodMat;
  const frieze = mats.tibetanFriezeWoodMat;
  const gold = mats.gildedCopperMat;
  const brightGold = mats.buddhaGoldMat;
  const brass = mats.prayerWheelBrassMat;
  const bronze = mats.agedBronzeMat;
  const basalt = mats.carvedBasaltMat;
  const granite = mats.graniteCurbMat;
  const cushion = mats.crimsonBrocadeMat;
  const turq = mats.turquoiseVeinedMat;
  const coral = mats.coralNaturalMat;
  const iron = mats.wroughtIronMat;
  const bronzeCraft = mats.hammeredBronzeBowlMat;

  const flipLayout = variantIdx % 2 === 1 ? -1 : 1;

  // =========================================================================
  // 1. CARVED GRANITE PLINTH & PANELED NEWARI TEAK COUNTER (y = 0.00 .. 0.96)
  // =========================================================================
  const stonePlinth = new THREE.Mesh(
    createUvScaledBox(4.32, 0.12, 1.44, 2.2, 0.4),
    granite,
  );
  stonePlinth.position.y = 0.06;
  stonePlinth.castShadow = true;
  stonePlinth.receiveShadow = true;
  root.add(stonePlinth);

  const counterCore = new THREE.Mesh(
    createUvScaledBox(4.02, 0.76, 1.24, 2.0, 0.6),
    teak,
  );
  counterCore.position.y = 0.50;
  counterCore.castShadow = true;
  counterCore.receiveShadow = true;

  const bottomRail = new THREE.Mesh(createUvScaledBox(4.14, 0.08, 1.32, 2.0, 0.2), deepTeak);
  bottomRail.position.y = 0.16;
  const upperRail = new THREE.Mesh(createUvScaledBox(4.14, 0.08, 1.32, 2.0, 0.2), deepTeak);
  upperRail.position.y = 0.84;
  const topGoldFillet = new THREE.Mesh(new THREE.BoxGeometry(4.22, 0.028, 1.38), gold);
  topGoldFillet.position.y = 0.878;
  const tableTop = new THREE.Mesh(createUvScaledBox(4.28, 0.068, 1.44, 2.2, 0.8), teak);
  tableTop.position.y = 0.926; // Top face strictly at y = 0.960
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  root.add(counterCore, bottomRail, upperRail, topGoldFillet, tableTop);

  for (const sx of [-1.96, -0.68, 0.68, 1.96]) {
    const stile = new THREE.Mesh(createUvScaledBox(0.14, 0.72, 1.30, 0.2, 0.6), deepTeak);
    stile.position.set(sx, 0.50, 0);
    root.add(stile);
  }

  for (const zDir of [-1, 1]) {
    const zBase = zDir * 0.625;
    for (let b = -1; b <= 1; b++) {
      const bx = b * 1.32;
      const panel = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.52, 0.024), vermilion);
      panel.position.set(bx, 0.50, zBase);
      root.add(panel);

      for (const sy of [-1, 1]) {
        const trimH = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.024, 0.026), gold);
        trimH.position.set(bx, 0.50 + sy * 0.26, zBase + zDir * 0.012);
        root.add(trimH);
      }
      for (const sx of [-1, 1]) {
        const trimV = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.52, 0.026), gold);
        trimV.position.set(bx + sx * 0.53, 0.50, zBase + zDir * 0.012);
        root.add(trimV);
      }

      const rosette = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.014, 8, 22), gold);
      rosette.position.set(bx, 0.50, zBase + zDir * 0.018);
      const jewel = new THREE.Mesh(
        new THREE.SphereGeometry(0.032, 12, 10),
        (b + variantIdx) % 2 === 0 ? turq : coral,
      );
      jewel.scale.set(1, 1, 0.55);
      jewel.position.set(bx, 0.50, zBase + zDir * 0.022);
      root.add(rosette, jewel);
      for (let p = 0; p < 6; p++) {
        const pa = (p / 6) * Math.PI * 2;
        const pet = new THREE.Mesh(g.petalGeo, p % 2 === 0 ? brightGold : gold);
        pet.scale.set(0.45, 0.52, 0.42);
        pet.position.set(
          bx + Math.cos(pa) * 0.055,
          0.50 + Math.sin(pa) * 0.055,
          zBase + zDir * 0.016,
        );
        pet.rotation.z = pa - Math.PI * 0.5;
        root.add(pet);
      }
    }
  }

  for (const sx of [-1, 1]) {
    const sidePanel = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.52, 1.02), vermilion);
    sidePanel.position.set(sx * 2.02, 0.50, 0);
    const sideRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.014, 8, 22), gold);
    sideRing.rotation.y = Math.PI * 0.5;
    sideRing.position.set(sx * 2.038, 0.50, 0);
    root.add(sidePanel, sideRing);
  }

  // Woven Crimson-and-Gold Tibetan Brocade Countertop Runner + Front Hanging Skirt
  const runnerTop = new THREE.Mesh(new THREE.BoxGeometry(2.88, 0.014, 1.38), cushion);
  runnerTop.position.set(0, 0.967, 0.02); // Top face at y = 0.974
  runnerTop.receiveShadow = true;
  root.add(runnerTop);

  for (const sx of [-1, 1]) {
    const sideTrim = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.016, 1.38), gold);
    sideTrim.position.set(sx * 1.44, 0.968, 0.02);
    root.add(sideTrim);
  }
  const runnerFrontDrop = new THREE.Mesh(new THREE.BoxGeometry(2.88, 0.34, 0.018), cushion);
  runnerFrontDrop.position.set(0, 0.795, 0.728);
  const runnerHem = new THREE.Mesh(new THREE.BoxGeometry(2.90, 0.058, 0.024), frieze);
  runnerHem.position.set(0, 0.60, 0.730);
  root.add(runnerFrontDrop, runnerHem);

  // Multi-part Tibetan silk & brass tassels mounted flush below runnerHem (y = 0.571)
  const hemCord = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 2.88, 10), brightGold);
  hemCord.rotation.z = Math.PI * 0.5;
  hemCord.position.set(0, 0.570, 0.730);
  root.add(hemCord);
  for (let t = -6; t <= 6; t++) {
    const tassel = buildTibetanSilkTassel(mats, 1.0, t % 2 === 0);
    tassel.position.set(t * 0.22, 0.569, 0.730);
    root.add(tassel);
  }

  // =========================================================================
  // 2. 4-POST CARVED PAVILION TIMBER FRAME, BRACKETS & ANCHORED CANOPY ROOF
  // =========================================================================
  const frontZ = 0.56;
  const backZ = -0.56;
  const frontTopY = 2.34;
  const backTopY = 2.80;

  for (const px of [-1.92, 1.92]) {
    for (const [pz, topY] of [
      [frontZ, frontTopY],
      [backZ, backTopY],
    ] as Array<[number, number]>) {
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.24), basalt);
      shoe.position.set(px, 0.20, pz);
      const shoeRing = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.105, 0.06, 16), bronze);
      shoeRing.position.set(px, 0.30, pz);
      root.add(shoe, shoeRing);

      const lowerPost = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.72, 0.145), deepTeak);
      lowerPost.position.set(px, 0.62, pz);
      const upperLen = topY - 0.96;
      const upperPost = new THREE.Mesh(
        new THREE.CylinderGeometry(0.068, 0.074, upperLen, 16),
        vermilion,
      );
      upperPost.position.set(px, 0.96 + upperLen * 0.5, pz);
      upperPost.castShadow = true;

      // Carved decorative bronze & gold post collars + mid-shaft lotus band
      const waistRing = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.014, 10, 20), gold);
      waistRing.rotation.x = Math.PI * 0.5;
      waistRing.position.set(px, 1.00, pz);

      const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.011, 8, 20), bronze);
      midRing.rotation.x = Math.PI * 0.5;
      midRing.position.set(px, 0.96 + upperLen * 0.48, pz);

      const upperRing = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.013, 10, 20), gold);
      upperRing.rotation.x = Math.PI * 0.5;
      upperRing.position.set(px, topY - 0.14, pz);

      const corbelX = new THREE.Mesh(createUvScaledBox(0.42, 0.09, 0.17, 0.4, 0.2), teak);
      corbelX.position.set(px, topY - 0.04, pz);
      const corbelZ = new THREE.Mesh(createUvScaledBox(0.17, 0.08, 0.44, 0.2, 0.4), vermilion);
      corbelZ.position.set(px, topY - 0.10, pz);

      root.add(lowerPost, upperPost, waistRing, midRing, upperRing, corbelX, corbelZ);
    }

    const tieMidY = (frontTopY + backTopY) * 0.5 - 0.14;
    const tieLen = frontZ - backZ;
    const sideTie = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, tieLen), deepTeak);
    sideTie.position.set(px, tieMidY, 0);
    sideTie.rotation.x = Math.atan2(backTopY - frontTopY, tieLen);
    root.add(sideTie);
  }

  const frontPurlin = new THREE.Mesh(createUvScaledBox(4.44, 0.11, 0.12, 2.2, 0.2), teak);
  frontPurlin.position.set(0, frontTopY, frontZ);
  frontPurlin.castShadow = true;

  const backPurlin = new THREE.Mesh(createUvScaledBox(4.44, 0.11, 0.12, 2.2, 0.2), teak);
  backPurlin.position.set(0, backTopY, backZ);
  backPurlin.castShadow = true;
  root.add(frontPurlin, backPurlin);

  const slopeAngle = Math.atan2(backTopY - frontTopY, frontZ - backZ);
  const roofPivot = new THREE.Group();
  roofPivot.position.set(0, (frontTopY + backTopY) * 0.5 + 0.065, 0);
  roofPivot.rotation.x = slopeAngle;

  for (let r = -3; r <= 3; r++) {
    const rx = r * 0.64;
    const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.085, 2.22), deepTeak);
    rafter.position.set(rx, 0, 0.12);
    rafter.castShadow = true;
    const rafterCap = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.094, 0.024), gold);
    rafterCap.position.set(rx, 0, 1.24);
    roofPivot.add(rafter, rafterCap);
  }

  for (const bz of [-0.68, 0.14, 0.92]) {
    const batten = new THREE.Mesh(new THREE.BoxGeometry(4.48, 0.036, 0.055), teak);
    batten.position.set(0, 0.056, bz);
    roofPivot.add(batten);
  }

  const canopyLiner = new THREE.Mesh(new THREE.BoxGeometry(4.52, 0.022, 2.22), cushion);
  canopyLiner.position.set(0, 0.082, 0.12);

  const canopyTop = new THREE.Mesh(
    createUvScaledBox(4.56, 0.042, 2.26, 2.0, 1.0),
    mats.pleatedBannerClothMat,
  );
  canopyTop.position.set(0, 0.112, 0.12);
  canopyTop.castShadow = true;
  canopyTop.receiveShadow = true;

  const ridgeCap = new THREE.Mesh(new THREE.BoxGeometry(4.58, 0.052, 0.085), gold);
  ridgeCap.position.set(0, 0.126, -0.99);
  const frontEaveTrim = new THREE.Mesh(new THREE.BoxGeometry(4.58, 0.044, 0.048), frieze);
  frontEaveTrim.position.set(0, 0.105, 1.25);
  roofPivot.add(canopyLiner, canopyTop, ridgeCap, frontEaveTrim);

  for (const sx of [-1, 1]) {
    const barge = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.075, 2.26), deepTeak);
    barge.position.set(sx * 2.28, 0.098, 0.12);
    roofPivot.add(barge);
  }
  root.add(roofPivot);

  const eaveWorldZ = 1.14;
  const eaveWorldY = 2.635 - eaveWorldZ * Math.tan(slopeAngle);
  const frontPelmet = new THREE.Mesh(
    createUvScaledBox(4.56, 0.17, 0.020, 3.0, 1.0),
    mats.pleatedBannerClothMat,
  );
  frontPelmet.position.set(0, eaveWorldY - 0.06, eaveWorldZ);
  const pelmetHem = new THREE.Mesh(new THREE.BoxGeometry(4.56, 0.028, 0.024), gold);
  pelmetHem.position.set(0, eaveWorldY - 0.15, eaveWorldZ);
  root.add(frontPelmet, pelmetHem);

  const pelmetCord = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 4.54, 10), brightGold);
  pelmetCord.rotation.z = Math.PI * 0.5;
  pelmetCord.position.set(0, eaveWorldY - 0.164, eaveWorldZ);
  root.add(pelmetCord);
  for (let i = -7; i <= 7; i++) {
    const drop = buildTibetanSilkTassel(mats, 0.88, i % 2 !== 0);
    drop.position.set(i * 0.29, eaveWorldY - 0.165, eaveWorldZ);
    root.add(drop);
  }

  // Twin Detailed Hanging Temple Lanterns + Pleated Five-Color Silk Streamer Banners
  // Positioned cleanly apart: lanterns hang from front eave, banners mount outside corner posts (ZERO beam collision!)
  for (const sx of [-1, 1]) {
    const lx = sx * 1.66;
    const lz = 1.06;
    const hookY = 2.635 - lz * Math.tan(slopeAngle) - 0.015;

    const lantern = buildGateHangingLantern(0.18, mats);
    lantern.scale.setScalar(0.76);
    lantern.position.set(lx, hookY, lz);
    root.add(lantern);

    // Ornate 3D Sinuous Pleated Five-Color Silk Streamer Banner mounted OUTSIDE the post & rings
    const bannerWrap = new THREE.Group();
    bannerWrap.position.set(sx * 2.15, 2.24, frontZ + 0.02);

    // Post clamp collar around upperPost (at local x = -sx * 0.23, z = -0.02) + carved gilt bracket arm
    const postClamp = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.010, 10, 20), bronze);
    postClamp.rotation.x = Math.PI * 0.5;
    postClamp.position.set(-sx * 0.23, 0.025, -0.02);
    const hangerArm = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.012, 0.34, 12), bronze);
    hangerArm.rotation.z = Math.PI * 0.5;
    hangerArm.position.set(-sx * 0.06, 0.025, 0);
    const armBrace = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.014, 0.014), gold);
    armBrace.position.set(-sx * 0.15, -0.025, 0);
    armBrace.rotation.z = sx * 0.52;

    // Twin brass hanging eyelets suspending top gilt crossbar cleanly
    for (const ex of [-0.065, 0.065]) {
      const eyelet = new THREE.Mesh(new THREE.TorusGeometry(0.0085, 0.0024, 8, 14), brightGold);
      eyelet.rotation.y = Math.PI * 0.5;
      eyelet.position.set(ex, 0.012, 0);
      bannerWrap.add(eyelet);
    }

    const topRod = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.215, 14), gold);
    topRod.rotation.z = Math.PI * 0.5;
    for (const kx of [-0.112, 0.112]) {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.010, 12), bronze);
      collar.rotation.z = Math.PI * 0.5;
      collar.position.set(kx * 0.94, 0, 0);
      const endKnob = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 10), brightGold);
      endKnob.position.set(kx, 0, 0);
      bannerWrap.add(collar, endKnob);
    }

    // Multi-layered crimson brocade header yoke with gilt lotus bezel & turquoise jewel
    const hoodBox = new THREE.Mesh(new THREE.BoxGeometry(0.174, 0.064, 0.028), cushion);
    hoodBox.position.set(0, -0.036, 0);
    const hoodGiltTrim = new THREE.Mesh(new THREE.BoxGeometry(0.178, 0.010, 0.032), brightGold);
    hoodGiltTrim.position.set(0, -0.066, 0);
    const hoodMedallion = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0032, 8, 18), brightGold);
    hoodMedallion.position.set(0, -0.036, 0.015);
    const hoodJewel = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 8), turq);
    hoodJewel.scale.set(1, 1, 0.55);
    hoodJewel.position.set(0, -0.036, 0.017);

    // High-res 3D pleated five-color silk cloth (tilts gently outward, NEVER back toward post!)
    const silkCloth = new THREE.Mesh(g.pleatedBannerGeo, mats.pleatedBannerClothMat);
    silkCloth.position.set(0, -0.49, 0);
    silkCloth.rotation.z = sx * 0.006;

    // Weighted brass stabilizer bar aligned cleanly above the swallowtail V-cut + 3 multi-part silk tassels
    const botRod = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.184, 12), bronze);
    botRod.rotation.z = Math.PI * 0.5;
    botRod.position.set(0, -0.825, 0);
    for (const bx of [-0.095, 0.095]) {
      const bKnob = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), brightGold);
      bKnob.position.set(bx, -0.825, 0);
      bannerWrap.add(bKnob);
    }
    const tasselAnchors: Array<[number, number, boolean]> = [
      [-0.068, -0.905, true],
      [0.0, -0.835, false],
      [0.068, -0.905, true],
    ];
    for (const [tx, ty, crimson] of tasselAnchors) {
      const bt = buildTibetanSilkTassel(mats, 0.85, crimson);
      bt.position.set(tx, ty, 0.005);
      bannerWrap.add(bt);
    }

    bannerWrap.add(postClamp, hangerArm, armBrace, topRod, hoodBox, hoodGiltTrim, hoodMedallion, hoodJewel, silkCloth, botRod);
    root.add(bannerWrap);
  }

  // =========================================================================
  // 3. REAR GALLERY DISPLAY ROD & 3 PHYSICAL FRAMED THANGKA SCROLLS
  // =========================================================================
  const rackZ = -0.45;
  const rackBarY = 2.48;
  const rackBar = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 3.88, 16), deepTeak);
  rackBar.rotation.z = Math.PI * 0.5;
  rackBar.position.set(0, rackBarY, rackZ);
  const lowerSteadyBar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 3.80, 14), teak);
  lowerSteadyBar.rotation.z = Math.PI * 0.5;
  lowerSteadyBar.position.set(0, 1.12, rackZ - 0.03);
  root.add(rackBar, lowerSteadyBar);

  for (const sx of [-1, 1]) {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.14), iron);
    bracket.position.set(sx * 1.92, rackBarY, -0.50);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), brightGold);
    finial.position.set(sx * 1.98, rackBarY, rackZ);
    root.add(bracket, finial);
  }

  const buildFramedThangkaScroll = (
    tw: number,
    th: number,
    cx: number,
    cy: number,
    cz: number,
    yaw = 0,
  ) => {
    const sg = new THREE.Group();
    sg.position.set(cx, cy, cz);
    sg.rotation.y = yaw;

    const backing = new THREE.Mesh(new THREE.BoxGeometry(tw, th, 0.016), deepTeak);
    const silkFace = new THREE.Mesh(new THREE.PlaneGeometry(tw - 0.02, th - 0.02), mats.thangkaArtMat);
    silkFace.position.z = 0.010;
    sg.add(backing, silkFace);

    for (const sy of [-1, 1]) {
      const dy = sy * (th * 0.5 + 0.018);
      const dowel = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, tw + 0.14, 14), gold);
      dowel.rotation.z = Math.PI * 0.5;
      dowel.position.set(0, dy, 0.004);
      sg.add(dowel);

      for (const sx of [-1, 1]) {
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), brightGold);
        knob.position.set(sx * (tw * 0.5 + 0.075), dy, 0.004);
        sg.add(knob);
      }
    }

    const cordTopY = rackBarY - cy;
    const cordBotY = th * 0.5 + 0.022;
    const cordSpanY = Math.max(0.10, cordTopY - cordBotY);
    const cordLen = Math.hypot(tw * 0.34, cordSpanY);
    for (const sx of [-1, 1]) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, cordLen, 8), cushion);
      cord.position.set(sx * tw * 0.19, cordBotY + cordSpanY * 0.5, 0.004);
      cord.rotation.z = sx * Math.atan2(tw * 0.34, cordSpanY);
      const tassel = buildTibetanSilkTassel(mats, 1.15, true);
      tassel.position.set(sx * (tw * 0.44), -th * 0.5 - 0.036, 0.004);
      sg.add(cord, tassel);
    }
    return sg;
  };

  root.add(
    buildFramedThangkaScroll(0.96, 1.32, 0.0, 1.68, rackZ + 0.02, 0),
    buildFramedThangkaScroll(0.72, 1.06, -1.16, 1.78, rackZ + 0.05, 0.08),
    buildFramedThangkaScroll(0.72, 1.06, 1.16, 1.78, rackZ + 0.05, -0.08),
  );

  // True Hollowed 48-Segment Carved Rosewood Scroll Jar (ZERO coplanar Z-fighting!) + Brocade Thangka Scrolls
  const counterY = 0.960;
  const runnerY = 0.974;
  const basketX = flipLayout * 1.68;
  const basketZ = -0.14;
  const scrollJar = new THREE.Group();
  scrollJar.position.set(basketX, counterY, basketZ);

  const jarVessel = new THREE.Mesh(g.scrollJarVesselGeo, deepTeak);
  jarVessel.castShadow = true;
  jarVessel.receiveShadow = true;

  // Recessed dark crimson velvet well liner seated flush inside hollow bore (y = 0.095..0.107, zero overlap!)
  const jarVelvetWell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.121, 0.121, 0.012, 32),
    mats.darkVelvetLinerMat,
  );
  jarVelvetWell.position.y = 0.101;

  // Molded gilt upper lip collar + twin riveted bronze barrel hoops with brass dome rivets
  const bucketRim = new THREE.Mesh(new THREE.TorusGeometry(0.153, 0.011, 12, 40), bronzeCraft);
  bucketRim.rotation.x = Math.PI * 0.5;
  bucketRim.position.y = 0.335;
  for (const hy of [0.105, 0.255]) {
    const hr = 0.138 + ((hy - 0.042) / 0.270) * 0.023;
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(hr, 0.0068, 10, 36), bronze);
    hoop.rotation.x = Math.PI * 0.5;
    hoop.position.y = hy;
    scrollJar.add(hoop);
    for (let rv = 0; rv < 12; rv++) {
      const ra = (rv / 12) * Math.PI * 2;
      const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.0036, 8, 6), brightGold);
      rivet.position.set(Math.cos(ra) * (hr + 0.006), hy, Math.sin(ra) * (hr + 0.006));
      scrollJar.add(rivet);
    }
  }
  // 12 carved vertical stave ribs following outer flare + twin lotus bronze ring handles
  for (let s = 0; s < 12; s++) {
    const a = (s / 12) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.268, 0.010), teak);
    rib.position.set(Math.cos(a) * 0.146, 0.178, Math.sin(a) * 0.146);
    rib.rotation.y = -a;
    rib.rotation.z = -0.105;
    scrollJar.add(rib);
  }
  for (const hx of [-1, 1]) {
    const plate = new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 10), bronzeCraft);
    plate.scale.set(0.45, 1.0, 1.0);
    plate.position.set(hx * 0.156, 0.22, 0);
    const jewel = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 6), turq);
    jewel.scale.set(0.55, 1.0, 1.0);
    jewel.position.set(hx * 0.165, 0.22, 0);
    const ringH = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0045, 8, 20), brightGold);
    ringH.rotation.y = Math.PI * 0.5;
    ringH.position.set(hx * 0.165, 0.196, 0);
    scrollJar.add(plate, jewel, ringH);
  }
  scrollJar.add(jarVessel, jarVelvetWell, bucketRim);

  // 4 Rolled Thangka Scrolls in authentic silk brocade wrappers, spiral parchment ends & turned gilt finials
  for (let r = 0; r < 4; r++) {
    const rollWrap = new THREE.Group();
    const rx = ((r % 2) - 0.5) * 0.088;
    const rz = (Math.floor(r / 2) - 0.5) * 0.088;
    const rollLen = 0.56 + (r % 2) * 0.09;

    rollWrap.position.set(rx, 0.112, rz);
    rollWrap.rotation.z = -rx * 0.78;
    rollWrap.rotation.x = rz * 0.78;

    const parchmentCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, rollLen + 0.016, 20),
      mats.rolledParchmentSpiralMat,
    );
    parchmentCore.position.y = rollLen * 0.5;

    const rollCloth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0295, 0.0295, rollLen - 0.024, 24),
      r % 2 === 0 ? cushion : mats.thangkaScrollBrocadeMat,
    );
    rollCloth.position.y = rollLen * 0.5;
    rollCloth.castShadow = true;

    const goldPipeTop = new THREE.Mesh(
      new THREE.TorusGeometry(0.0298, 0.0024, 8, 24),
      brightGold,
    );
    goldPipeTop.rotation.x = Math.PI * 0.5;
    goldPipeTop.position.y = rollLen - 0.014;

    const centerAxle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0075, 0.0075, rollLen + 0.072, 14),
      deepTeak,
    );
    centerAxle.position.y = rollLen * 0.5 + 0.016;
    const knobCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.010, 14), bronzeCraft);
    knobCollar.position.y = rollLen + 0.044;
    const topEndKnob = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 14, 10), brightGold);
    topEndKnob.position.y = rollLen + 0.056;
    const topGem = new THREE.Mesh(new THREE.SphereGeometry(0.005, 8, 6), r % 2 === 0 ? turq : coral);
    topGem.position.y = rollLen + 0.068;

    // Snug tied silk ribbon collar + bow loops + gold-tipped ribbon tails
    const sashY = rollLen * 0.70;
    const ribbonCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0315, 0.0315, 0.020, 22),
      r % 2 === 0 ? brightGold : cushion,
    );
    ribbonCollar.position.y = sashY;
    const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 10, 8), brightGold);
    bowKnot.position.set(0, sashY, 0.032);
    for (const bx of [-1, 1]) {
      const bowLoop = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0032, 6, 12), r % 2 === 0 ? brightGold : cushion);
      bowLoop.position.set(bx * 0.012, sashY + 0.005, 0.031);
      bowLoop.rotation.z = -bx * 0.45;
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.068, 0.004), brightGold);
      tail.position.set(bx * 0.011, sashY - 0.032, 0.032);
      tail.rotation.z = bx * 0.22;
      tail.rotation.x = -0.10;
      rollWrap.add(bowLoop, tail);
    }

    rollWrap.add(
      parchmentCore,
      rollCloth,
      goldPipeTop,
      centerAxle,
      knobCollar,
      topEndKnob,
      topGem,
      ribbonCollar,
      bowKnot,
    );
    scrollJar.add(rollWrap);
  }
  root.add(scrollJar);

  // =========================================================================
  // 4. COUNTERTOP ARTISAN MERCHANDISE (SEATED FLUSH ON y = 0.960 / 0.974)
  // =========================================================================

  // A. Two-Stepped Carved Teak Riser Shelf with Miniature Buddha, Museum Votive Chaitya & Detailed Mani Wheels
  const riserX = -flipLayout * 0.98;
  const riserZ = 0.04;
  const riserStep1 = new THREE.Mesh(createUvScaledBox(1.18, 0.11, 0.38, 0.8, 0.2), teak);
  riserStep1.position.set(riserX, runnerY + 0.055, riserZ);
  const riserStep2 = new THREE.Mesh(createUvScaledBox(0.76, 0.12, 0.24, 0.5, 0.2), vermilion);
  riserStep2.position.set(riserX, runnerY + 0.17, riserZ - 0.05);
  const riserTrim = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.018, 0.25), gold);
  riserTrim.position.set(riserX, runnerY + 0.23, riserZ - 0.05);
  root.add(riserStep1, riserStep2, riserTrim);

  const miniBuddha = buildSculptedDhyaniBuddha(mats, {
    scale: 0.44,
    reliefFlattenZ: 0.92,
    includePrabhamandala: false,
  });
  miniBuddha.position.set(riserX - flipLayout * 0.16, runnerY + 0.239, riserZ - 0.05);
  root.add(miniBuddha);

  const chaityaX = riserX + flipLayout * 0.19;
  const museumChaitya = buildMuseumVotiveChaitya(mats);
  museumChaitya.position.set(chaityaX, runnerY + 0.239, riserZ - 0.05);
  root.add(museumChaitya);

  // Pair of Hyper-Detailed Table Prayer Wheels (Turned Rosewood Handle, Engraved Mantra Drum,
  // Lotus Pearl Collars, Multi-Tier Crown & Linked Brass Counterweight Chain)
  for (const wOffset of [-0.46, 0.46]) {
    const mw = new THREE.Group();
    mw.position.set(riserX + wOffset, runnerY + 0.11, riserZ + 0.06);

    // Stepped carved rosewood & bronze foot seated flush at y = 0
    const footWood = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.064, 0.022, 24), deepTeak);
    footWood.position.y = 0.011;
    const footCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.044, 0.014, 24), bronzeCraft);
    footCollar.position.y = 0.028;

    // Turned rosewood baluster grip handle + brass ferrule rings
    const handle = new THREE.Mesh(g.wheelHandleGeo, teak);
    handle.position.y = 0.032;
    const gripFerrule = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.004, 8, 18), bronzeCraft);
    gripFerrule.rotation.x = Math.PI * 0.5;
    gripFerrule.position.y = 0.162;

    // Engraved brass drum bearing Om Mani Padme Hum script + beaded pearl rings
    const drum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.048, 0.096, 32),
      mats.engravedManiBrassMat,
    );
    drum.position.y = 0.226;
    const botPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.053, 0.048, 0.012, 32), bronzeCraft);
    botPlate.position.y = 0.176;

    // 14 embossed gold pearl beads around top & bottom collars of drum
    for (const py of [0.180, 0.272]) {
      for (let b = 0; b < 14; b++) {
        const a = (b / 14) * Math.PI * 2;
        const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 8, 6), brightGold);
        pearl.position.set(Math.cos(a) * 0.051, py, Math.sin(a) * 0.051);
        mw.add(pearl);
      }
    }

    // Multi-tier sculpted conical lotus crown & Kalash bud finial
    const crown = new THREE.Mesh(g.wheelCrownGeo, bronzeCraft);
    crown.position.y = 0.274;
    const apexJewel = new THREE.Mesh(new THREE.SphereGeometry(0.007, 10, 8), turq);
    apexJewel.position.y = 0.362;

    // Brass eyelet loop on drum shoulder + 3 vertical brass chain links + teardrop counterweight
    const eyelet = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0025, 8, 14), brightGold);
    eyelet.position.set(0.054, 0.246, 0);
    for (let c = 0; c < 3; c++) {
      const link = new THREE.Mesh(new THREE.TorusGeometry(0.0065, 0.0018, 6, 12), brightGold);
      link.scale.set(0.65, 1.35, 0.65);
      link.position.set(0.060, 0.232 - c * 0.013, 0);
      if (c % 2 === 1) link.rotation.y = Math.PI * 0.5;
      mw.add(link);
    }
    const weight = new THREE.Mesh(g.wheelCounterweightGeo, bronzeCraft);
    weight.position.set(0.060, 0.178, 0);

    mw.add(footWood, footCollar, handle, gripFerrule, drum, botPlate, crown, apexJewel, eyelet, weight);
    root.add(mw);
  }

  // B. Graduated Hand-Hammered Tibetan Singing Bowls + Quilted Brocade Cushions + Suede Mallets
  const bowlClusterX = flipLayout * 0.42;
  const bowlSpecs: Array<{
    dx: number;
    dz: number;
    radius: number;
    mat: THREE.Material;
    strikerAngle?: number;
  }> = [
    { dx: 0.0, dz: 0.12, radius: 0.22, mat: bronzeCraft, strikerAngle: 0.32 },
    { dx: flipLayout * 0.48, dz: 0.20, radius: 0.165, mat: mats.engravedManiBrassMat, strikerAngle: -0.45 },
    { dx: flipLayout * 0.34, dz: -0.14, radius: 0.13, mat: bronzeCraft },
    { dx: -flipLayout * 0.38, dz: 0.24, radius: 0.105, mat: brightGold, strikerAngle: 0.65 },
  ];

  for (const bs of bowlSpecs) {
    const bx = bowlClusterX + bs.dx;
    const bz = bs.dz;
    const isOnRunner = Math.abs(bx) <= 1.42;
    const baseSurfaceY = isOnRunner ? runnerY : counterY;

    // Plump quilted crimson brocade ring cushion + corded radial gold pleats + center button pad
    const cushionGroup = new THREE.Group();
    cushionGroup.position.set(bx, baseSurfaceY, bz);

    const cushionRing = new THREE.Mesh(
      new THREE.TorusGeometry(bs.radius * 0.55, bs.radius * 0.145, 16, 36),
      cushion,
    );
    cushionRing.rotation.x = Math.PI * 0.5;
    cushionRing.position.y = bs.radius * 0.135;
    cushionGroup.add(cushionRing);

    const centerPad = new THREE.Mesh(
      new THREE.CylinderGeometry(bs.radius * 0.46, bs.radius * 0.48, bs.radius * 0.14, 24),
      cushion,
    );
    centerPad.position.y = bs.radius * 0.075;
    cushionGroup.add(centerPad);

    for (let q = 0; q < 10; q++) {
      const qa = (q / 10) * Math.PI * 2;
      const cord = new THREE.Mesh(
        new THREE.TorusGeometry(bs.radius * 0.15, bs.radius * 0.016, 6, 14),
        brightGold,
      );
      cord.position.set(
        Math.cos(qa) * bs.radius * 0.55,
        bs.radius * 0.135,
        Math.sin(qa) * bs.radius * 0.55,
      );
      cord.rotation.y = -qa;
      cushionGroup.add(cord);
    }
    for (let t = 0; t < 4; t++) {
      const ta = (t / 4) * Math.PI * 2 + Math.PI * 0.25;
      const cTassel = new THREE.Mesh(
        new THREE.ConeGeometry(bs.radius * 0.055, bs.radius * 0.16, 8),
        brightGold,
      );
      cTassel.rotation.z = -Math.cos(ta) * 1.15;
      cTassel.rotation.x = Math.sin(ta) * 1.15;
      cTassel.position.set(
        Math.cos(ta) * bs.radius * 0.73,
        bs.radius * 0.08,
        Math.sin(ta) * bs.radius * 0.73,
      );
      cushionGroup.add(cTassel);
    }
    root.add(cushionGroup);

    // High-resolution 44-segment hand-hammered singing bowl seated cleanly into cushion (NO oval stretching!)
    const bowl = new THREE.Mesh(g.singingBowlGeo, bs.mat);
    bowl.scale.setScalar(bs.radius);
    bowl.position.set(bx, baseSurfaceY + bs.radius * 0.09, bz);
    bowl.castShadow = true;
    root.add(bowl);

    // Inner engraved dharma center medallion on large bowls
    const innerDisc = new THREE.Mesh(
      new THREE.RingGeometry(bs.radius * 0.14, bs.radius * 0.24, 24),
      brightGold,
    );
    innerDisc.rotation.x = -Math.PI * 0.5;
    innerDisc.position.set(bx, baseSurfaceY + bs.radius * 0.184, bz);
    root.add(innerDisc);

    // 2-Piece Rosewood & Cognac Suede Mallet resting cleanly beside bowl on notched teak cradle (ZERO clipping!)
    if (bs.strikerAngle !== undefined) {
      const malletGroup = new THREE.Group();
      const offsetDist = bs.radius + 0.068;
      malletGroup.position.set(
        bx + Math.sin(bs.strikerAngle) * offsetDist * 0.65,
        baseSurfaceY,
        bz + Math.cos(bs.strikerAngle) * offsetDist,
      );
      malletGroup.rotation.y = bs.strikerAngle + Math.PI * 0.15;

      // Tiny notched teak mallet rest block seated flush on counter/runner
      const restBlock = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.016, 0.026), deepTeak);
      restBlock.position.set(-0.02, 0.008, 0);

      // Horizontal rosewood handle + suede-wrapped striker barrel resting neatly at y = 0.028
      const malletBody = new THREE.Group();
      malletBody.position.set(-0.115, 0.028, 0);
      malletBody.rotation.z = -Math.PI * 0.5;
      malletBody.scale.setScalar(0.82);
      const handleMesh = new THREE.Mesh(g.strikerWoodHandleGeo, teak);
      const suedeMesh = new THREE.Mesh(g.strikerSuedeWrapGeo, mats.suedeLeatherMat);
      const brassFerrule = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.017, 0.010, 18), brightGold);
      brassFerrule.position.y = 0.186;
      malletBody.add(handleMesh, suedeMesh, brassFerrule);

      malletGroup.add(restBlock, malletBody);
      root.add(malletGroup);
    }
  }

  // C. Ritual Bronze Ghanta Bell & 5-Pronged Dorje (Vajra) on Brass-Rimmed Brocade Tray
  const ritualX = -flipLayout * 0.34;
  const ritualZ = 0.48;
  const ritualGroup = new THREE.Group();
  ritualGroup.position.set(ritualX, runnerY, ritualZ);

  const ritualTray = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.020, 0.24), deepTeak);
  ritualTray.position.y = 0.010;
  for (const rz of [-0.115, 0.115]) {
    const lipH = new THREE.Mesh(new THREE.BoxGeometry(0.424, 0.012, 0.012), bronzeCraft);
    lipH.position.set(0, 0.024, rz);
    ritualGroup.add(lipH);
  }
  for (const rx of [-0.205, 0.205]) {
    const lipV = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.24), bronzeCraft);
    lipV.position.set(rx, 0.024, 0);
    ritualGroup.add(lipV);
  }
  const ritualPad = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.012, 0.19), cushion);
  ritualPad.position.y = 0.024;
  ritualGroup.add(ritualTray, ritualPad);

  // Detailed Tibetan Ghanta Bell (36-seg skirt + 8 embossed petals + inner clapper + vase handle + vajra crown)
  const ghantaGroup = new THREE.Group();
  ghantaGroup.position.set(-0.088, 0.030, 0);
  const bellSkirt = new THREE.Mesh(g.ghantaBellGeo, bronzeCraft);
  const innerClapperRod = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.075, 8), bronze);
  innerClapperRod.position.y = 0.056;
  const innerClapperBall = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), brightGold);
  innerClapperBall.position.y = 0.022;
  for (let p = 0; p < 8; p++) {
    const pa = (p / 8) * Math.PI * 2;
    const pet = new THREE.Mesh(g.petalGeo, brightGold);
    pet.scale.set(0.14, 0.18, 0.14);
    pet.position.set(Math.cos(pa) * 0.044, 0.072, Math.sin(pa) * 0.044);
    pet.rotation.y = -pa + Math.PI * 0.5;
    pet.rotation.x = 0.35;
    ghantaGroup.add(pet);
  }
  const handleBaseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.019, 0.018, 16), brightGold);
  handleBaseCollar.position.y = 0.126;
  const handleVase = new THREE.Mesh(new THREE.SphereGeometry(0.017, 16, 12), gold);
  handleVase.scale.set(0.85, 1.35, 0.85);
  handleVase.position.y = 0.152;
  const handleNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.012, 0.028, 14), bronzeCraft);
  handleNeck.position.y = 0.180;
  // Miniature 4-prong half-vajra handle crown + top loop
  for (let vp = 0; vp < 4; vp++) {
    const va = (vp / 4) * Math.PI * 2;
    const prong = new THREE.Mesh(g.dorjeProngGeo, brightGold);
    prong.scale.setScalar(0.52);
    prong.rotation.order = 'YXZ';
    prong.rotation.set(0, va, Math.PI * 0.5);
    prong.position.y = 0.194;
    ghantaGroup.add(prong);
  }
  const crownTip = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0036, 8, 16), brightGold);
  crownTip.position.y = 0.228;
  ghantaGroup.add(bellSkirt, innerClapperRod, innerClapperBall, handleBaseCollar, handleVase, handleNeck, crownTip);
  ritualGroup.add(ghantaGroup);

  // Authentic 5-Pronged Tibetan Dorje / Vajra resting horizontally on pad
  const dorjeGroup = new THREE.Group();
  dorjeGroup.position.set(0.088, 0.050, 0.005);
  dorjeGroup.rotation.y = 0.28;

  const dorjeCenter = new THREE.Mesh(new THREE.SphereGeometry(0.017, 16, 12), bronzeCraft);
  const centerBelt = new THREE.Mesh(new THREE.TorusGeometry(0.0175, 0.0028, 8, 20), brightGold);
  centerBelt.rotation.y = Math.PI * 0.5;
  dorjeGroup.add(dorjeCenter, centerBelt);

  // Both symmetrical ends (central tapered spear + 4 curved outer prongs + lotus calyx ring)
  for (const dir of [-1, 1]) {
    const calyxBase = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.009, 0.010, 16), gold);
    calyxBase.rotation.z = -dir * Math.PI * 0.5;
    calyxBase.position.x = dir * 0.021;

    const beadCollar = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.003, 8, 18), brightGold);
    beadCollar.rotation.y = Math.PI * 0.5;
    beadCollar.position.x = dir * 0.027;

    const innerShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0042, 0.062, 12), brightGold);
    innerShaft.rotation.z = -dir * Math.PI * 0.5;
    innerShaft.position.x = dir * 0.056;

    const endTip = new THREE.Mesh(new THREE.ConeGeometry(0.0045, 0.018, 12), brightGold);
    endTip.rotation.z = -dir * Math.PI * 0.5;
    endTip.position.x = dir * 0.090;

    dorjeGroup.add(calyxBase, beadCollar, innerShaft, endTip);

    for (let p = 0; p < 4; p++) {
      const pa = (p / 4) * Math.PI * 2 + Math.PI * 0.25;
      const prong = new THREE.Mesh(g.dorjeProngGeo, bronzeCraft);
      if (dir === -1) {
        prong.rotation.y = Math.PI;
        prong.rotation.x = pa;
      } else {
        prong.rotation.x = pa;
      }
      prong.position.x = dir * 0.028;
      dorjeGroup.add(prong);
    }
  }
  ritualGroup.add(dorjeGroup);
  root.add(ritualGroup);

  // D. Brass-Framed Velvet Mala Display Easel with Twin Hanging Knotted 32-Bead Turquoise & Coral Malas
  const easelX = flipLayout * 1.48;
  const easelZ = 0.34;
  const easelWrap = new THREE.Group();
  easelWrap.position.set(easelX, counterY, easelZ);
  easelWrap.rotation.y = -flipLayout * 0.32;

  const easelLeg = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.27, 0.036), deepTeak);
  easelLeg.position.set(0, 0.125, -0.098);
  easelLeg.rotation.x = 0.44;
  const easelBoard = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.39, 0.022), deepTeak);
  easelBoard.position.set(0, 0.175, 0);
  easelBoard.rotation.x = -0.40;
  const easelVelvet = new THREE.Mesh(new THREE.BoxGeometry(0.305, 0.345, 0.026), cushion);
  easelVelvet.position.set(0, 0.175, 0.003);
  easelVelvet.rotation.x = -0.40;
  easelWrap.add(easelLeg, easelBoard, easelVelvet);

  const malaHolder = new THREE.Group();
  malaHolder.position.set(0, 0.175, 0.017);
  malaHolder.rotation.x = -0.40;

  // Raised gilt bezel border on velvet board
  for (const sy of [-0.176, 0.176]) {
    const fH = new THREE.Mesh(new THREE.BoxGeometry(0.325, 0.012, 0.010), bronzeCraft);
    fH.position.set(0, sy, 0.002);
    malaHolder.add(fH);
  }
  for (const sx of [-0.156, 0.156]) {
    const fV = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.36, 0.010), bronzeCraft);
    fV.position.set(sx, 0, 0.002);
    malaHolder.add(fV);
  }

  for (const [mIdx, beadMat, spacerMat, offsetX] of [
    [0, turq, coral, -0.072],
    [1, coral, turq, 0.072],
  ] as Array<[number, THREE.Material, THREE.Material, number]>) {
    // Brass hanging display peg at top of board
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0055, 0.026, 10), brightGold);
    peg.rotation.x = Math.PI * 0.5;
    peg.position.set(offsetX, 0.125, 0.012);
    const pegCap = new THREE.Mesh(new THREE.SphereGeometry(0.007, 10, 8), brightGold);
    pegCap.position.set(offsetX, 0.125, 0.024);
    malaHolder.add(peg, pegCap);

    // Build smooth closed teardrop catenary path draping naturally from peg to Guru bead
    const loopPts: THREE.Vector3[] = [];
    const totalPts = 36;
    for (let i = 0; i < totalPts; i++) {
      const a = (i / totalPts) * Math.PI * 2;
      const pinchTop = 0.65 + 0.35 * (1.0 - Math.sin(a) * 0.55);
      const px = offsetX + Math.cos(a) * 0.048 * pinchTop;
      const py = 0.015 + Math.sin(a) * 0.110;
      loopPts.push(new THREE.Vector3(px, py, 0.009));
    }
    const malaCurve = new THREE.CatmullRomCurve3(loopPts, true);

    // Continuous braided crimson/gold silk cord linking all beads physically
    const cordGeo = new THREE.TubeGeometry(malaCurve, 56, 0.0022, 6, true);
    const cordMesh = new THREE.Mesh(cordGeo, mIdx === 0 ? brightGold : cushion);
    malaHolder.add(cordMesh);

    // 32 tightly kissing beads along the curve + filigree brass/gemstone marker beads every 8th slot
    const beadCount = 32;
    for (let b = 0; b < beadCount; b++) {
      const t = b / beadCount;
      const pt = malaCurve.getPointAt(t);
      const isBottomSlot = Math.abs(t - 0.75) < 0.032; // Guru stupa occupies bottom apex
      if (isBottomSlot) continue;

      const isMarker = b % 8 === 0;
      const beadR = isMarker ? 0.0102 : 0.0094;
      const bead = new THREE.Mesh(
        new THREE.SphereGeometry(beadR, 12, 10),
        isMarker ? spacerMat : beadMat,
      );
      bead.position.copy(pt);
      malaHolder.add(bead);

      if (isMarker) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0098, 0.0018, 6, 12), brightGold);
        ring.position.copy(pt);
        malaHolder.add(ring);
      }
    }

    // 3-tier brass Guru stupa bead at bottom apex (y = 0.015 - 0.110 = -0.095) + twin silk tassels
    const guruPos = malaCurve.getPointAt(0.75);
    const guruCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.012, 0.010, 12), brightGold);
    guruCollar.position.set(guruPos.x, guruPos.y + 0.004, guruPos.z);
    const guruSphere = new THREE.Mesh(new THREE.SphereGeometry(0.014, 14, 10), bronzeCraft);
    guruSphere.position.set(guruPos.x, guruPos.y - 0.008, guruPos.z);
    const guruCap = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.014, 12), brightGold);
    guruCap.rotation.x = Math.PI;
    guruCap.position.set(guruPos.x, guruPos.y - 0.022, guruPos.z);
    malaHolder.add(guruCollar, guruSphere, guruCap);

    for (const tx of [-1, 1]) {
      const bellCap = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.008, 10), brightGold);
      bellCap.position.set(guruPos.x + tx * 0.009, guruPos.y - 0.032, guruPos.z);
      const tassel = new THREE.Mesh(
        new THREE.ConeGeometry(0.009, 0.036, 10),
        mIdx === 0 ? cushion : brightGold,
      );
      tassel.position.set(guruPos.x + tx * 0.011, guruPos.y - 0.052, guruPos.z);
      tassel.rotation.z = tx * 0.14;
      malaHolder.add(bellCap, tassel);
    }
  }
  easelWrap.add(malaHolder);
  root.add(easelWrap);

  // E. Detailed Choeme Brass Butter Lamp + Hollowed Carved Rosewood Boat Incense Burner (Dhup-dan)
  //    Seated cleanly on the bare oiled rosewood counter outside the brocade runner trim!
  const lampX = -flipLayout * 1.69;
  const lampZ = 0.31;
  const butterLamp = buildDetailedChoemeButterLamp(mats, 1.0);
  butterLamp.position.set(lampX, counterY, lampZ);

  const burnerGroup = new THREE.Group();
  burnerGroup.position.set(-flipLayout * 1.65, counterY, 0.55);
  burnerGroup.rotation.y = flipLayout * 0.16;

  // 4 sculpted brass bun feet with collar pads seated flush at y = 0
  for (const fx of [-0.072, 0.072]) {
    for (const fz of [-0.021, 0.021]) {
      const footCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.005, 0.004, 12), bronze);
      footCollar.position.set(fx, 0.006, fz);
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.0068, 12, 10), brightGold);
      foot.scale.set(1.0, 0.72, 1.0);
      foot.position.set(fx, 0.004, fz);
      burnerGroup.add(footCollar, foot);
    }
  }

  // Hollowed carved rosewood boat hull + hammered brass gunwale rim + prow/stern finials
  const boatHull = new THREE.Mesh(g.incenseBoatGeo, deepTeak);
  boatHull.position.y = 0.006;
  boatHull.castShadow = true;
  boatHull.receiveShadow = true;

  const boatBrassRim = new THREE.Mesh(g.incenseBoatRimGeo, bronzeCraft);
  boatBrassRim.position.y = 0.006;

  for (const sx of [-1, 1]) {
    const prowCap = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 12, 10), brightGold);
    prowCap.scale.set(1.4, 0.85, 0.85);
    prowCap.position.set(sx * 0.148, 0.062, 0);
    const prowTip = new THREE.Mesh(new THREE.ConeGeometry(0.0055, 0.016, 12), brightGold);
    prowTip.rotation.z = -sx * Math.PI * 0.36;
    prowTip.position.set(sx * 0.156, 0.067, 0);
    burnerGroup.add(prowCap, prowTip);
  }

  // Side brass filigree medallions with turquoise & coral cabochon inlays on boat flanks
  for (const sz of [-1, 1]) {
    for (const mx of [-0.055, 0.0, 0.055]) {
      const zOff = sz * (mx === 0 ? 0.0415 : 0.0368);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0055, 0.0014, 8, 14), brightGold);
      ring.position.set(mx, 0.025, zOff);
      ring.rotation.y = -sz * mx * 2.2;
      const cab = new THREE.Mesh(
        new THREE.SphereGeometry(0.0042, 10, 8),
        mx === 0 ? coral : turq,
      );
      cab.scale.set(1.0, 1.0, 0.55);
      cab.position.set(mx, 0.025, zOff + sz * 0.0008);
      burnerGroup.add(ring, cab);
    }
  }

  // Sculpted powdery mottled incense ash mound nestled strictly inside the hollowed boat trough
  const ashBed = new THREE.Mesh(g.incenseAshBedGeo, mats.incenseAshMat);
  ashBed.position.y = 0.006;
  ashBed.receiveShadow = true;

  // Delicate fallen burnt ash segments resting naturally atop the ash bed beneath the lit ember
  for (let aIdx = 0; aIdx < 3; aIdx++) {
    const fallenAsh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0022, 0.0025, 0.014 - aIdx * 0.002, 8),
      mats.incenseAshMat,
    );
    fallenAsh.rotation.set(0.04, 0.35 - aIdx * 0.52, Math.PI * 0.5);
    fallenAsh.position.set(-0.042 - aIdx * 0.018, 0.0325, (aIdx - 1) * 0.007);
    burnerGroup.add(fallenAsh);
  }

  // Multi-part lathe-turned brass lotus incense socket at stern (x = +0.105)
  const stickHolderBase = new THREE.Mesh(g.incenseSocketGeo, bronzeCraft);
  stickHolderBase.position.set(0.104, 0.032, 0);
  const nozzleSleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0065, 0.0085, 0.024, 14),
    brightGold,
  );
  nozzleSleeve.rotation.z = Math.PI * 0.5 - 0.28;
  nozzleSleeve.position.set(0.096, 0.056, 0);
  burnerGroup.add(boatHull, boatBrassRim, ashBed, stickHolderBase, nozzleSleeve);

  // Two properly UPWARD-angled Tibetan masala sandalwood incense sticks (NEGATIVE rotZ lifts -X!)
  const incenseSticks = [
    { rotZ: -0.26, rotY: 0.06, len: 0.175, lit: true },
    { rotZ: -0.34, rotY: -0.10, len: 0.145, lit: false },
  ];
  for (const st of incenseSticks) {
    const stickPivot = new THREE.Group();
    stickPivot.position.set(0.098, 0.056, 0);
    stickPivot.rotation.set(0, st.rotY, st.rotZ);

    // Natural split-bamboo core tail entering the brass nozzle sleeve
    const bambooTail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0017, 0.0017, 0.032, 10),
      mats.bambooSplitMat,
    );
    bambooTail.rotation.z = Math.PI * 0.5;
    bambooTail.position.x = -0.016;

    // Hand-rolled textured Tibetan sandalwood masala incense stick
    const sandStick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0027, 0.0029, st.len, 12),
      mats.incenseStickMat,
    );
    sandStick.rotation.z = Math.PI * 0.5;
    sandStick.position.x = -0.032 - st.len * 0.5;
    sandStick.castShadow = true;
    stickPivot.add(bambooTail, sandStick);

    if (st.lit) {
      // Flaky pale-grey burnt ash tip collar + animated pulsing cherry-red coal ember
      const ashTip = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0025, 0.0028, 0.009, 10),
        mats.incenseAshMat,
      );
      ashTip.rotation.z = Math.PI * 0.5;
      ashTip.position.x = -0.032 - st.len - 0.004;

      const emberTip = new THREE.Mesh(
        new THREE.SphereGeometry(0.0030, 12, 10),
        getIncenseEmberShaderMat(),
      );
      emberTip.scale.set(1.35, 1.0, 1.0);
      emberTip.position.x = -0.032 - st.len - 0.009;
      emberTip.userData.noMerge = true;

      // Two-layer volumetric animated curling smoke plume rising strictly upright in world Y
      const smokePlume = createRealisticIncenseSmokePlume();
      smokePlume.position.set(-0.032 - st.len - 0.010, 0.002, 0);
      smokePlume.rotation.order = 'ZYX';
      smokePlume.rotation.set(0, -st.rotY, -st.rotZ);
      stickPivot.add(ashTip, emberTip, smokePlume);
    }
    burnerGroup.add(stickPivot);
  }

  root.add(butterLamp, burnerGroup);

  return root;
}

