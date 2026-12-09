import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  createDetailedBrassSukundaDiyo,
  createDetailedGajurSpire,
  createRealisticDiyoFireRig,
  createRectangularHipRoofGeometry,
  updateSacredFlameTime,
} from './janakiMandirCraft';
import {
  BuddhaMaterials,
  createBotanicalLotusTextures,
  createMonumentalSeatedBuddha,
  createRoundedSpoonLotusPetalGeo,
} from './lumbiniBuddhaSculpt';
import { createTaperedLimbGeometry } from './mayaDeviSculptureGeo';
import {
  buildDetailedExcavatedBrickRuin,
  buildDetailedLumbiniBollards,
  buildDetailedPeaceLantern,
  getLumbiniGardenCraftMaterials,
} from './lumbiniGardenCraft';
import {
  buildMuseumCausewayBridge,
  buildMuseumToranaGate,
} from './lumbiniBridgeAndToranaCraft';
import {
  REFLECTIVE_WATER_ENV_UNIFORMS,
  WATER_INTERACTION_UNIFORMS,
  WATER_RIPPLE_COUNT,
  applyUnderwaterBedCaustics,
  createReflectivePondSurface,
} from './waterShader';
import { createWavingPrayerFlagGarland } from './prayerFlags';
import {
  LUMBINI_FENCE_BOUNDS,
  LUMBINI_PUSHKARINI_POND,
  LUMBINI_SACRED_POND,
  LotusFlowerPlacement,
  generateLumbiniPondLotusPlacements,
} from './worldLogic';

const _m4 = new THREE.Matrix4();
const _v3 = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _e = new THREE.Euler();
const _colorTmp = new THREE.Color();

function applyLotusFloatWaveShader(mat: THREE.MeshStandardMaterial, amplitude = 0.011): void {
  mat.customProgramCacheKey = () => `lumbini-lotus-float-v2-${amplitude.toFixed(3)}`;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWaterTime = REFLECTIVE_WATER_ENV_UNIFORMS.uWaterTime;
    shader.uniforms.uRainIntensity = REFLECTIVE_WATER_ENV_UNIFORMS.uRainIntensity;
    shader.uniforms.uWaterRipples = WATER_INTERACTION_UNIFORMS.uWaterRipples;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uWaterTime;
         uniform float uRainIntensity;
         uniform vec4 uWaterRipples[${WATER_RIPPLE_COUNT}];`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vec4 instOrigin = vec4(0.0, 0.0, 0.0, 1.0);
         #ifdef USE_INSTANCING
           instOrigin = instanceMatrix * instOrigin;
         #endif
         vec3 wPos = (modelMatrix * instOrigin).xyz;
         float wt = uWaterTime * 1.15;
         float phase = wPos.x * 0.85 + wPos.z * 0.72;
         float bob = sin(wt + phase) * ${amplitude.toFixed(4)}
                   + cos(wt * 1.65 - wPos.z * 1.1) * ${(amplitude * 0.42).toFixed(4)};
         float rippleLift = 0.0;
         vec2 rippleTilt = vec2(0.0);
         for (int i = 0; i < ${WATER_RIPPLE_COUNT}; i++) {
           vec4 rSlot = uWaterRipples[i];
           if (rSlot.z > 0.0) {
             float age = uWaterTime - rSlot.z;
             if (age >= 0.0 && age < 3.6) {
               vec2 rDiff = wPos.xz - rSlot.xy;
               float dist = length(rDiff);
               float front = age * 3.1;
               float ringD = (dist - front) / 1.15;
               float ring = exp(-(ringD * ringD)) * (1.0 - smoothstep(0.5, 3.6, age));
               float rWave = sin((dist - front) * 5.4) * ring * rSlot.w;
               rippleLift += rWave * ${(amplitude * 1.85).toFixed(4)};
               rippleTilt += (rDiff / max(dist, 0.05)) * rWave * 0.06;
             }
           }
         }
         float rainJiggle = clamp(uRainIntensity, 0.0, 1.0)
                          * sin(uWaterTime * 11.5 + wPos.x * 7.3 + wPos.z * 5.9)
                          * 0.0055;
         transformed.y += bob + rippleLift + rainJiggle + dot(transformed.xz, rippleTilt);
         transformed.x += sin(wt * 0.92 + phase) * ${(amplitude * 0.55).toFixed(4)};`,
      );
  };
}

function createCuppedLotusPadGeometry(): THREE.BufferGeometry {
  const segs = 28;
  const rings = 4;
  const gapHalf = 0.16;
  const startAng = gapHalf;
  const sweep = Math.PI * 2 - gapHalf * 2;

  const positions: number[] = [0, 0.002, 0];
  const uvs: number[] = [0.5, 0.5];
  const indices: number[] = [];

  for (let r = 1; r <= rings; r++) {
    const radialT = r / rings;
    const y = r === 1 ? -0.004 : r === 2 ? 0.001 : r === 3 ? 0.008 : 0.022;
    for (let s = 0; s <= segs; s++) {
      const ang = startAng + (s / segs) * sweep;
      const wave = r === rings ? Math.sin(ang * 6.0) * 0.004 : 0;
      const rad = radialT * (r === rings ? 1.0 + Math.sin(ang * 7.0) * 0.028 : 1.0);
      positions.push(Math.cos(ang) * rad, y + wave, Math.sin(ang) * rad);
      uvs.push(0.5 + Math.cos(ang) * radialT * 0.5, 0.5 + Math.sin(ang) * radialT * 0.5);
    }
  }

  const ringStride = segs + 1;
  for (let s = 0; s < segs; s++) {
    indices.push(0, 1 + s + 1, 1 + s);
  }
  for (let r = 1; r < rings; r++) {
    const baseA = 1 + (r - 1) * ringStride;
    const baseB = 1 + r * ringStride;
    for (let s = 0; s < segs; s++) {
      const a0 = baseA + s;
      const a1 = baseA + s + 1;
      const b0 = baseB + s;
      const b1 = baseB + s + 1;
      indices.push(a0, a1, b1, a0, b1, b0);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createLotusBloomRingGeometry(mode: 'outer' | 'inner'): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const baseSpoon = createRoundedSpoonLotusPetalGeo(0.095, 0.168, 0.032);
  const pushPetal = (g: THREE.BufferGeometry, ry: number, rx: number, rOff: number, yOff: number) => {
    const ni = g.index ? g.toNonIndexed() : g.clone();
    ni.rotateX(rx);
    ni.rotateY(ry);
    ni.translate(Math.sin(ry) * rOff, yOff, Math.cos(ry) * rOff);
    parts.push(ni);
    g.dispose();
  };

  if (mode === 'outer') {
    const count = 10;
    for (let i = 0; i < count; i++) {
      const az = (i / count) * Math.PI * 2;
      const p = baseSpoon.clone();
      p.scale(1.06, 1.0, 1.0);
      pushPetal(p, az, 1.04 + (i % 2) * 0.08, 0.038, 0.010);
    }
  } else {
    const count = 8;
    for (let i = 0; i < count; i++) {
      const az = ((i + 0.5) / count) * Math.PI * 2;
      const p = baseSpoon.clone();
      p.scale(0.84, 0.88, 0.88);
      pushPetal(p, az, 0.56 + (i % 2) * 0.08, 0.026, 0.018);
    }
  }
  baseSpoon.dispose();
  const merged = mergeGeometries(parts, false)!;
  parts.forEach((g) => g.dispose());
  return merged;
}

function createLotusSeedPodGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const pod = new THREE.CylinderGeometry(0.044, 0.018, 0.052, 12).toNonIndexed();
  pod.translate(0, 0.052, 0);
  parts.push(pod);
  for (let s = 0; s < 14; s++) {
    const sa = (s / 14) * Math.PI * 2;
    const st = new THREE.CylinderGeometry(0.0032, 0.0024, 0.040, 4).toNonIndexed();
    st.rotateX(0.32);
    st.rotateY(sa);
    st.translate(Math.sin(sa) * 0.044, 0.058, Math.cos(sa) * 0.044);
    parts.push(st);
  }
  const merged = mergeGeometries(parts, false)!;
  parts.forEach((p) => p.dispose());
  return merged;
}

function createLotusBudGeometry(): THREE.BufferGeometry {
  const budPts = [
    new THREE.Vector2(0.008, 0.0),
    new THREE.Vector2(0.014, 0.060),
    new THREE.Vector2(0.054, 0.115),
    new THREE.Vector2(0.058, 0.168),
    new THREE.Vector2(0.036, 0.222),
    new THREE.Vector2(0.0, 0.258),
  ];
  return new THREE.LatheGeometry(budPts, 14);
}

let cachedLotusGeos: {
  pad: THREE.BufferGeometry;
  outerBloom: THREE.BufferGeometry;
  innerBloom: THREE.BufferGeometry;
  seedPod: THREE.BufferGeometry;
  bud: THREE.BufferGeometry;
} | null = null;

function getLotusGeos() {
  if (!cachedLotusGeos) {
    cachedLotusGeos = {
      pad: createCuppedLotusPadGeometry(),
      outerBloom: createLotusBloomRingGeometry('outer'),
      innerBloom: createLotusBloomRingGeometry('inner'),
      seedPod: createLotusSeedPodGeometry(),
      bud: createLotusBudGeometry(),
    };
  }
  return cachedLotusGeos;
}

let cachedBotanicalLotusTex: {
  petalMap: THREE.CanvasTexture | null;
  padMap: THREE.CanvasTexture | null;
} | null = null;

function getSharedBotanicalLotusTex() {
  if (!cachedBotanicalLotusTex) {
    cachedBotanicalLotusTex = createBotanicalLotusTextures();
  }
  return cachedBotanicalLotusTex;
}

function buildProceduralLotusInstancedGarden(
  placements: LotusFlowerPlacement[],
  originX: number,
  originZ: number,
  waterLocalY: number,
): THREE.Group {
  const floraGroup = new THREE.Group();
  floraGroup.userData.nonCollidable = true;
  floraGroup.userData.isLotusFlora = true;
  if (placements.length === 0) return floraGroup;

  const geos = getLotusGeos();
  const lotusTex = getSharedBotanicalLotusTex();

  const padMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: lotusTex.padMap ?? undefined,
    emissive: 0x0f2e1f,
    emissiveIntensity: 0.34,
    roughness: 0.42,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  applyLotusFloatWaveShader(padMat, 0.008);

  const outerPetalMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: lotusTex.petalMap ?? undefined,
    roughness: 0.34,
    metalness: 0.03,
    side: THREE.DoubleSide,
  });
  applyLotusFloatWaveShader(outerPetalMat, 0.010);

  const innerPetalMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: lotusTex.petalMap ?? undefined,
    roughness: 0.30,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  applyLotusFloatWaveShader(innerPetalMat, 0.011);

  const podMat = new THREE.MeshStandardMaterial({
    color: 0xf5cb4c,
    emissive: 0x4b3105,
    emissiveIntensity: 0.28,
    roughness: 0.36,
    metalness: 0.12,
  });
  applyLotusFloatWaveShader(podMat, 0.011);

  const budMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: lotusTex.petalMap ?? undefined,
    roughness: 0.32,
    metalness: 0.03,
  });
  applyLotusFloatWaveShader(budMat, 0.011);

  const outerList: LotusFlowerPlacement[] = [];
  const innerList: LotusFlowerPlacement[] = [];
  const podList: LotusFlowerPlacement[] = [];
  const budList: LotusFlowerPlacement[] = [];

  for (let i = 0; i < placements.length; i++) {
    const pl = placements[i];
    if (pl.stage === 'full-bloom') {
      outerList.push(pl);
      innerList.push(pl);
      podList.push(pl);
    } else if (pl.stage === 'half-bloom') {
      outerList.push(pl);
      innerList.push(pl);
    } else if (pl.stage === 'bud') {
      budList.push(pl);
    }
  }

  // 1. Floating Notched Lily Pads (1 per placement)
  const padInst = new THREE.InstancedMesh(geos.pad, padMat, placements.length);
  padInst.receiveShadow = true;
  padInst.userData.nonCollidable = true;
  padInst.userData.isLotusFlora = true;

  const padTints = [0x2e6f3a, 0x3b7d42, 0x266235, 0x488848];
  placements.forEach((pl, idx) => {
    _v3.set(pl.x - originX, waterLocalY + 0.008, pl.z - originZ);
    _e.set(pl.padTiltX, pl.rotY, pl.padTiltZ);
    _q.setFromEuler(_e);
    _s.set(pl.padRadius, 1.0, pl.padRadius);
    _m4.compose(_v3, _q, _s);
    padInst.setMatrixAt(idx, _m4);
    _colorTmp.setHex(padTints[idx % padTints.length]);
    padInst.setColorAt(idx, _colorTmp);
  });
  padInst.instanceMatrix.needsUpdate = true;
  if (padInst.instanceColor) padInst.instanceColor.needsUpdate = true;
  padInst.computeBoundingSphere();
  floraGroup.add(padInst);

  const resolveHueHex = (variant: LotusFlowerPlacement['hueVariant'], isInner: boolean): number => {
    if (variant === 'sakura-pink') return isInner ? 0xfdc5d7 : 0xf493b7;
    if (variant === 'rose-magenta') return isInner ? 0xf79dc2 : 0xe46297;
    return isInner ? 0xfffaf6 : 0xf7e3ea;
  };

  // 2. Outer Lotus Petal Rosettes
  if (outerList.length > 0) {
    const outerInst = new THREE.InstancedMesh(geos.outerBloom, outerPetalMat, outerList.length);
    outerInst.castShadow = true;
    outerInst.receiveShadow = true;
    outerInst.userData.nonCollidable = true;
    outerInst.userData.isLotusFlora = true;
    outerList.forEach((pl, idx) => {
      const sc = pl.bloomScale * (pl.stage === 'half-bloom' ? 0.84 : 1.05);
      _v3.set(pl.x - originX, waterLocalY + 0.018, pl.z - originZ);
      _e.set(pl.padTiltX * 0.5, pl.rotY + 0.4, pl.padTiltZ * 0.5);
      _q.setFromEuler(_e);
      _s.set(sc, sc * (pl.stage === 'half-bloom' ? 1.08 : 0.96), sc);
      _m4.compose(_v3, _q, _s);
      outerInst.setMatrixAt(idx, _m4);
      _colorTmp.setHex(resolveHueHex(pl.hueVariant, false));
      outerInst.setColorAt(idx, _colorTmp);
    });
    outerInst.instanceMatrix.needsUpdate = true;
    if (outerInst.instanceColor) outerInst.instanceColor.needsUpdate = true;
    outerInst.computeBoundingSphere();
    floraGroup.add(outerInst);
  }

  // 3. Inner Upright Cupped Petals
  if (innerList.length > 0) {
    const innerInst = new THREE.InstancedMesh(geos.innerBloom, innerPetalMat, innerList.length);
    innerInst.castShadow = true;
    innerInst.userData.nonCollidable = true;
    innerInst.userData.isLotusFlora = true;
    innerList.forEach((pl, idx) => {
      const sc = pl.bloomScale * (pl.stage === 'half-bloom' ? 0.78 : 1.02);
      _v3.set(pl.x - originX, waterLocalY + 0.024, pl.z - originZ);
      _e.set(pl.padTiltX * 0.4, pl.rotY + 0.75, pl.padTiltZ * 0.4);
      _q.setFromEuler(_e);
      _s.set(sc, sc * 1.06, sc);
      _m4.compose(_v3, _q, _s);
      innerInst.setMatrixAt(idx, _m4);
      _colorTmp.setHex(resolveHueHex(pl.hueVariant, true));
      innerInst.setColorAt(idx, _colorTmp);
    });
    innerInst.instanceMatrix.needsUpdate = true;
    if (innerInst.instanceColor) innerInst.instanceColor.needsUpdate = true;
    innerInst.computeBoundingSphere();
    floraGroup.add(innerInst);
  }

  // 4. Golden Seed-Pod Receptacles & Stamens
  if (podList.length > 0) {
    const podInst = new THREE.InstancedMesh(geos.seedPod, podMat, podList.length);
    podInst.userData.nonCollidable = true;
    podInst.userData.isLotusFlora = true;
    podList.forEach((pl, idx) => {
      const sc = pl.bloomScale;
      _v3.set(pl.x - originX, waterLocalY + 0.020, pl.z - originZ);
      _q.identity();
      _s.set(sc, sc, sc);
      _m4.compose(_v3, _q, _s);
      podInst.setMatrixAt(idx, _m4);
    });
    podInst.instanceMatrix.needsUpdate = true;
    podInst.computeBoundingSphere();
    floraGroup.add(podInst);
  }

  // 5. Pointed Closed Lotus Buds
  if (budList.length > 0) {
    const budInst = new THREE.InstancedMesh(geos.bud, budMat, budList.length);
    budInst.castShadow = true;
    budInst.userData.nonCollidable = true;
    budInst.userData.isLotusFlora = true;
    budList.forEach((pl, idx) => {
      const sc = pl.bloomScale * 0.95;
      _v3.set(pl.x - originX, waterLocalY + 0.008, pl.z - originZ);
      _e.set(pl.padTiltX * 1.6, pl.rotY, pl.padTiltZ * 1.6);
      _q.setFromEuler(_e);
      _s.set(sc, sc, sc);
      _m4.compose(_v3, _q, _s);
      budInst.setMatrixAt(idx, _m4);
      _colorTmp.setHex(resolveHueHex(pl.hueVariant, false));
      budInst.setColorAt(idx, _colorTmp);
    });
    budInst.instanceMatrix.needsUpdate = true;
    if (budInst.instanceColor) budInst.instanceColor.needsUpdate = true;
    budInst.computeBoundingSphere();
    floraGroup.add(budInst);
  }

  floraGroup.userData.lotusCount = placements.length;
  return floraGroup;
}

/**
 * Builds an iconic, museum-grade Mauryan Ashoka Pillar (Stambha, 249 BCE) for Lumbini:
 * - Stepped terracotta & Chunar sandstone fenced enclosure with brass Kalash corner urns & inner offering bowls
 * - Multi-tier sculpted sandstone pedestal with corner pilasters & 4 cardinal Brahmi Edict tablets
 * - 16-petal Padma-Pitha lotus-seat base, carved octagonal dado & garland festoon collar
 * - 16-fluted entasis Chunar sandstone shaft (no rocket silhouette or black iron bands)
 * - Wide outward-flaring 20-petal Mauryan Bell-Lotus Capital & broad Dharmachakra Abacus Drum
 * - 4 sculpted directional Mauryan Lions supporting a crowning 24-spoke Golden Dharmachakra wheel
 */
export function buildAuthenticAshokaPillar(
  stoneMat: THREE.Material,
  brickMat: THREE.Material,
  _ironMat: THREE.Material,
  brassMat: THREE.Material,
  edictMap: THREE.Texture,
  edictNormal: THREE.Texture,
): THREE.Group {
  const g = new THREE.Group();

  const appendPart = (
    bucket: THREE.BufferGeometry[],
    geo: THREE.BufferGeometry,
    px = 0,
    py = 0,
    pz = 0,
    rx = 0,
    ry = 0,
    rz = 0,
    sx = 1,
    sy = 1,
    sz = 1,
  ) => {
    _v3.set(px, py, pz);
    _e.set(rx, ry, rz, 'YXZ');
    _q.setFromEuler(_e);
    _s.set(sx, sy, sz);
    _m4.compose(_v3, _q, _s);
    const cloned = geo.index ? geo.toNonIndexed() : geo.clone();
    cloned.applyMatrix4(_m4);
    if (!cloned.getAttribute('normal')) cloned.computeVertexNormals();
    if (!cloned.getAttribute('uv')) {
      const count = cloned.getAttribute('position').count;
      cloned.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(count * 2), 2));
    }
    for (const attrName of Object.keys(cloned.attributes)) {
      if (attrName !== 'position' && attrName !== 'normal' && attrName !== 'uv') {
        cloned.deleteAttribute(attrName);
      }
    }
    bucket.push(cloned);
  };

  // -------------------------------------------------------------------------
  // 1. Stepped brick & Chunar sandstone fenced enclosure (3.92m x 3.92m)
  // -------------------------------------------------------------------------
  const brickBase = new THREE.Mesh(new THREE.BoxGeometry(3.92, 0.24, 3.92), brickMat);
  brickBase.position.y = 0.12;
  brickBase.castShadow = true;
  brickBase.receiveShadow = true;

  const brickTrim = new THREE.Mesh(new THREE.BoxGeometry(3.64, 0.08, 3.64), stoneMat);
  brickTrim.position.y = 0.28;
  brickTrim.castShadow = true;
  brickTrim.receiveShadow = true;

  const stoneDeck = new THREE.Mesh(new THREE.BoxGeometry(3.34, 0.16, 3.34), stoneMat);
  stoneDeck.position.y = 0.40;
  stoneDeck.castShadow = true;
  stoneDeck.receiveShadow = true;

  const innerCurb = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.10, 2.28), brickMat);
  innerCurb.position.y = 0.52;
  innerCurb.receiveShadow = true;
  g.add(brickBase, brickTrim, stoneDeck, innerCurb);

  // 4 sculpted lotus-embossed brass offering bowls seated cleanly on corner stone pedestals outside pedLower
  const bowlParts: THREE.BufferGeometry[] = [];
  const bowlLathe = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.068, 0.0),
      new THREE.Vector2(0.064, 0.012),
      new THREE.Vector2(0.040, 0.026),
      new THREE.Vector2(0.032, 0.044),
      new THREE.Vector2(0.052, 0.062),
      new THREE.Vector2(0.104, 0.092),
      new THREE.Vector2(0.118, 0.118),
      new THREE.Vector2(0.110, 0.128),
      new THREE.Vector2(0.094, 0.122),
      new THREE.Vector2(0.082, 0.094),
      new THREE.Vector2(0.0, 0.086),
    ],
    36,
  ).toNonIndexed();
  bowlParts.push(bowlLathe);
  const bowlRimBead = new THREE.TorusGeometry(0.112, 0.0085, 10, 36).toNonIndexed();
  bowlRimBead.rotateX(Math.PI / 2);
  bowlRimBead.translate(0, 0.122, 0);
  bowlParts.push(bowlRimBead);
  const bowlEmbossedPetal = createRoundedSpoonLotusPetalGeo(0.028, 0.052, 0.008);
  for (let bp = 0; bp < 12; bp++) {
    const ba = (bp / 12) * Math.PI * 2;
    const petal = bowlEmbossedPetal.clone().toNonIndexed();
    petal.rotateX(0.72);
    petal.rotateY(ba);
    petal.translate(Math.sin(ba) * 0.066, 0.072, Math.cos(ba) * 0.066);
    bowlParts.push(petal);
  }
  bowlEmbossedPetal.dispose();
  for (const part of bowlParts) {
    if (!part.getAttribute('normal')) part.computeVertexNormals();
    if (!part.getAttribute('uv')) {
      const c = part.getAttribute('position').count;
      part.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(c * 2), 2));
    }
    for (const attrName of Object.keys(part.attributes)) {
      if (attrName !== 'position' && attrName !== 'normal' && attrName !== 'uv') {
        part.deleteAttribute(attrName);
      }
    }
  }
  const bowlGeo = mergeGeometries(bowlParts, false)!;
  bowlParts.forEach((p) => p.dispose());

  const offeringPedBaseGeo = new THREE.BoxGeometry(0.26, 0.055, 0.26);
  const offeringPedPadGeo = new THREE.CylinderGeometry(0.095, 0.112, 0.025, 24);
  const ashokaFlames: THREE.Group[] = [];

  for (const bx of [-1.35, 1.35]) {
    for (const bz of [-1.35, 1.35]) {
      const pedBase = new THREE.Mesh(offeringPedBaseGeo, stoneMat);
      pedBase.position.set(bx, 0.505, bz);
      pedBase.castShadow = true;
      pedBase.receiveShadow = true;

      const pedPad = new THREE.Mesh(offeringPedPadGeo, stoneMat);
      pedPad.position.set(bx, 0.545, bz);
      pedPad.castShadow = true;

      const bowl = new THREE.Mesh(bowlGeo, brassMat);
      bowl.position.set(bx, 0.556, bz);
      bowl.castShadow = true;
      bowl.receiveShadow = true;

      const fireRig = createRealisticDiyoFireRig({
        includeGheeBowlRadius: 0.083,
        includeWick: true,
        flameRadius: 0.024,
        flameHeight: 0.098,
        haloScale: 1.05,
        wickLeanZ: (bx * bz > 0 ? 1 : -1) * 0.06,
      });
      fireRig.name = `AshokaOfferingFire_${bx > 0 ? 'E' : 'W'}_${bz > 0 ? 'S' : 'N'}`;
      fireRig.position.set(bx, 0.654, bz);
      ashokaFlames.push(fireRig);

      g.add(pedBase, pedPad, bowl, fireRig);
    }
  }

  const flameAnimNode = new THREE.Object3D();
  flameAnimNode.name = 'AshokaOfferingFlamesController';
  flameAnimNode.userData.noMerge = true;
  flameAnimNode.userData.onFlickerUpdate = (elapsed: number) => {
    updateSacredFlameTime(elapsed);
  };
  g.add(flameAnimNode);
  g.userData.flameAnimNode = flameAnimNode;
  g.userData.offeringFlames = ashokaFlames;

  // Turned brass Kalash urn finials & carved fence corner posts
  const fenceUrnGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.075, 0.0),
      new THREE.Vector2(0.055, 0.03),
      new THREE.Vector2(0.088, 0.075),
      new THREE.Vector2(0.042, 0.125),
      new THREE.Vector2(0.056, 0.155),
      new THREE.Vector2(0.014, 0.21),
      new THREE.Vector2(0.0, 0.24),
    ],
    14,
  );
  for (const sx of [-1.70, 1.70]) {
    for (const sz of [-1.70, 1.70]) {
      const pFoot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.24), stoneMat);
      pFoot.position.set(sx, 0.34, sz);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.86, 0.16), stoneMat);
      post.position.set(sx, 0.82, sz);
      post.castShadow = true;
      const pCap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.22), stoneMat);
      pCap.position.set(sx, 1.26, sz);
      const cap = new THREE.Mesh(fenceUrnGeo, brassMat);
      cap.position.set(sx, 1.30, sz);
      g.add(pFoot, post, pCap, cap);
    }
  }
  const railGeoX = new THREE.BoxGeometry(3.40, 0.058, 0.058);
  const railGeoZ = new THREE.BoxGeometry(0.058, 0.058, 3.40);
  for (const ry of [0.58, 1.12]) {
    for (const side of [-1.70, 1.70]) {
      const rx = new THREE.Mesh(railGeoX, brassMat);
      rx.position.set(0, ry, side);
      const rz = new THREE.Mesh(railGeoZ, brassMat);
      rz.position.set(side, ry, 0);
      g.add(rx, rz);
    }
  }
  const picketCoords: Array<[number, number]> = [];
  for (let i = -4; i <= 4; i++) {
    picketCoords.push([i * 0.34, -1.70], [i * 0.34, 1.70], [-1.70, i * 0.34], [1.70, i * 0.34]);
  }
  const picketGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.58, 8);
  const pickets = new THREE.InstancedMesh(picketGeo, brassMat, picketCoords.length);
  picketCoords.forEach(([px, pz], idx) => {
    _v3.set(px, 0.85, pz);
    _q.identity();
    _s.setScalar(1);
    _m4.compose(_v3, _q, _s);
    pickets.setMatrixAt(idx, _m4);
  });
  pickets.instanceMatrix.needsUpdate = true;
  pickets.computeBoundingSphere();
  g.add(pickets);

  // 4 Dharmachakra rail medallions centered along each railing span
  const railWheelRingGeo = new THREE.TorusGeometry(0.11, 0.016, 8, 18);
  for (const [mx, mz, ry] of [
    [0, 1.70, 0],
    [0, -1.70, 0],
    [1.70, 0, Math.PI / 2],
    [-1.70, 0, Math.PI / 2],
  ] as Array<[number, number, number]>) {
    const rw = new THREE.Mesh(railWheelRingGeo, brassMat);
    rw.position.set(mx, 0.85, mz);
    rw.rotation.y = ry;
    g.add(rw);
  }

  // -------------------------------------------------------------------------
  // 2. Sculpted Mauryan Pedestal with Corner Pilasters & 4 Brahmi Edicts
  // -------------------------------------------------------------------------
  const pedLower = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.20, 1.88), stoneMat);
  pedLower.position.y = 0.66;
  pedLower.castShadow = true;
  pedLower.receiveShadow = true;

  const pedWaist = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.08, 1.66), brickMat);
  pedWaist.position.y = 0.80;
  pedWaist.receiveShadow = true;

  const pedSquare = new THREE.Mesh(new THREE.BoxGeometry(1.50, 0.44, 1.50), stoneMat);
  pedSquare.position.y = 1.06;
  pedSquare.castShadow = true;
  pedSquare.receiveShadow = true;

  const pilasterGeo = new THREE.BoxGeometry(0.16, 0.46, 0.16);
  for (const px of [-0.72, 0.72]) {
    for (const pz of [-0.72, 0.72]) {
      const pil = new THREE.Mesh(pilasterGeo, stoneMat);
      pil.position.set(px, 1.06, pz);
      pil.castShadow = true;
      g.add(pil);
    }
  }

  const pedCornice = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.09, 1.64), stoneMat);
  pedCornice.position.y = 1.325;
  pedCornice.castShadow = true;

  const pedOctBase = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.14, 8), stoneMat);
  pedOctBase.position.y = 1.44;
  pedOctBase.rotation.y = Math.PI / 8;
  pedOctBase.castShadow = true;
  g.add(pedLower, pedWaist, pedSquare, pedCornice, pedOctBase);

  const edictMat = new THREE.MeshStandardMaterial({
    map: edictMap,
    normalMap: edictNormal,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughness: 0.74,
  });

  // 4 cardinal Brahmi Edict tablets recessed inside brass frames on pedestal faces
  const frameZ = new THREE.BoxGeometry(0.84, 0.30, 0.04);
  const plaqueZ = new THREE.BoxGeometry(0.74, 0.23, 0.055);
  for (const dir of [-1, 1]) {
    const fz = new THREE.Mesh(frameZ, brassMat);
    fz.position.set(0, 1.06, dir * 0.755);
    const pz = new THREE.Mesh(plaqueZ, edictMat);
    pz.position.set(0, 1.06, dir * 0.762);
    const fx = new THREE.Mesh(frameZ, brassMat);
    fx.rotation.y = Math.PI / 2;
    fx.position.set(dir * 0.755, 1.06, 0);
    const px = new THREE.Mesh(plaqueZ, edictMat);
    px.rotation.y = Math.PI / 2;
    px.position.set(dir * 0.762, 1.06, 0);
    g.add(fz, pz, fx, px);
  }

  // -------------------------------------------------------------------------
  // 3. 16-Petal Padma-Pitha (Lotus Seat Base) & Carved Octagonal Dado
  // -------------------------------------------------------------------------
  const lotusBaseCoreGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.66, 0.0),
      new THREE.Vector2(0.62, 0.07),
      new THREE.Vector2(0.55, 0.14),
      new THREE.Vector2(0.60, 0.21),
      new THREE.Vector2(0.49, 0.30),
      new THREE.Vector2(0.0, 0.30),
    ],
    28,
  );
  const lotusBaseCore = new THREE.Mesh(lotusBaseCoreGeo, stoneMat);
  lotusBaseCore.position.y = 1.51;
  lotusBaseCore.castShadow = true;
  g.add(lotusBaseCore);

  const stoneOrnamentParts: THREE.BufferGeometry[] = [];
  const brassOrnamentParts: THREE.BufferGeometry[] = [];

  // 16 sculpted upward lotus petals wrapping the Padma-Pitha seat (solid 3D closed geometry)
  const seatPetalUnit = new THREE.SphereGeometry(0.082, 10, 8);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    appendPart(
      stoneOrnamentParts,
      seatPetalUnit,
      Math.cos(a) * 0.57,
      1.64,
      Math.sin(a) * 0.57,
      0.24,
      Math.PI / 2 - a,
      0,
      1.05,
      1.75,
      0.46,
    );
  }
  seatPetalUnit.dispose();

  const padmaFillet = new THREE.Mesh(new THREE.TorusGeometry(0.495, 0.022, 8, 28), brassMat);
  padmaFillet.rotation.x = Math.PI / 2;
  padmaFillet.position.y = 1.81;
  g.add(padmaFillet);

  // Lower Octagonal Carved Dado (y = 1.80 .. 2.74)
  const octDado = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.49, 0.94, 8), stoneMat);
  octDado.position.y = 2.27;
  octDado.rotation.y = Math.PI / 8;
  octDado.castShadow = true;
  octDado.receiveShadow = true;
  g.add(octDado);

  // Recessed carved sandstone inscription panels on South/East & golden lotus rosettes on North/West
  const dadoEdictGeo = new THREE.BoxGeometry(0.30, 0.62, 0.03);
  const dadoEdictFrameGeo = new THREE.BoxGeometry(0.34, 0.66, 0.02);
  for (const [dx, dz, rotY] of [
    [0, 0.448, 0],
    [0.448, 0, Math.PI / 2],
  ] as Array<[number, number, number]>) {
    const df = new THREE.Mesh(dadoEdictFrameGeo, brassMat);
    df.position.set(dx, 2.27, dz);
    df.rotation.y = rotY;
    const dp = new THREE.Mesh(dadoEdictGeo, edictMat);
    dp.position.set(dx * 1.01, 2.27, dz * 1.01);
    dp.rotation.y = rotY;
    g.add(df, dp);
  }
  const dadoRosetteGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.03, 12);
  for (const [dx, dz, rx, rz] of [
    [0, -0.452, Math.PI / 2, 0],
    [-0.452, 0, 0, Math.PI / 2],
  ] as Array<[number, number, number, number]>) {
    appendPart(brassOrnamentParts, dadoRosetteGeo, dx, 2.27, dz, rx, 0, rz);
  }
  dadoRosetteGeo.dispose();

  // Carved Stone Garland & Pearl-Festoon Collar (y = 2.74 .. 2.98) — replaces old black bands
  const dadoNeckTorus = new THREE.Mesh(new THREE.TorusGeometry(0.475, 0.038, 10, 28), stoneMat);
  dadoNeckTorus.rotation.x = Math.PI / 2;
  dadoNeckTorus.position.y = 2.76;
  const dadoCap = new THREE.Mesh(new THREE.CylinderGeometry(0.448, 0.488, 0.14, 24), stoneMat);
  dadoCap.position.y = 2.91;
  dadoCap.castShadow = true;
  g.add(dadoNeckTorus, dadoCap);

  const festoonBeadGeo = new THREE.SphereGeometry(0.024, 8, 8);
  const festoonDropGeo = new THREE.ConeGeometry(0.020, 0.065, 8);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const bx = Math.cos(a) * 0.495;
    const bz = Math.sin(a) * 0.495;
    appendPart(brassOrnamentParts, festoonBeadGeo, bx, 2.83, bz);
    appendPart(brassOrnamentParts, festoonDropGeo, bx * 0.99, 2.71, bz * 0.99, Math.PI, 0, 0);
  }
  festoonBeadGeo.dispose();
  festoonDropGeo.dispose();

  // -------------------------------------------------------------------------
  // 4. 16-Fluted Entasis Chunar Sandstone Mid-Shaft (y = 2.98 .. 5.22)
  // -------------------------------------------------------------------------
  const shaftStartY = 2.98;
  const shaftEndY = 5.22;
  const shaftHSegs = 22;
  const shaftRSegs = 64;
  const sPos: number[] = [];
  const sUv: number[] = [];
  const sIdx: number[] = [];
  for (let iy = 0; iy <= shaftHSegs; iy++) {
    const f = iy / shaftHSegs;
    const py = THREE.MathUtils.lerp(shaftStartY, shaftEndY, f);
    const baseR = THREE.MathUtils.lerp(0.442, 0.402, f) + 0.014 * Math.sin(f * Math.PI);
    const endFade =
      THREE.MathUtils.smoothstep(f, 0.0, 0.08) * (1 - THREE.MathUtils.smoothstep(f, 0.92, 1.0));
    for (let ir = 0; ir <= shaftRSegs; ir++) {
      const u = ir / shaftRSegs;
      const a = u * Math.PI * 2;
      // 16 classical concave flutes between crisp sandstone arris ridges
      const fluteWave = Math.abs(Math.sin(a * 8));
      const r = baseR - (1 - fluteWave) * 0.020 * endFade;
      sPos.push(Math.cos(a) * r, py, Math.sin(a) * r);
      sUv.push(u * 2.0, f * 2.5);
    }
  }
  const sStride = shaftRSegs + 1;
  for (let iy = 0; iy < shaftHSegs; iy++) {
    for (let ir = 0; ir < shaftRSegs; ir++) {
      const a = iy * sStride + ir;
      const b = a + 1;
      const c = (iy + 1) * sStride + ir + 1;
      const d = (iy + 1) * sStride + ir;
      sIdx.push(a, d, b, b, d, c);
    }
  }
  const shaftGeo = new THREE.BufferGeometry();
  shaftGeo.setAttribute('position', new THREE.Float32BufferAttribute(sPos, 3));
  shaftGeo.setAttribute('uv', new THREE.Float32BufferAttribute(sUv, 2));
  shaftGeo.setIndex(sIdx);
  shaftGeo.computeVertexNormals();
  const shaft = new THREE.Mesh(shaftGeo, stoneMat);
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  g.add(shaft);

  // Subtle carved stone mid-column band with 8 small lotus rosettes (warm stone/gold, zero black bands)
  const midCollar = new THREE.Mesh(new THREE.TorusGeometry(0.442, 0.025, 10, 32), stoneMat);
  midCollar.rotation.x = Math.PI / 2;
  midCollar.position.y = 4.10;
  g.add(midCollar);
  const midBossGeo = new THREE.SphereGeometry(0.024, 8, 8);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    appendPart(brassOrnamentParts, midBossGeo, Math.cos(a) * 0.462, 4.10, Math.sin(a) * 0.462);
  }
  midBossGeo.dispose();

  // -------------------------------------------------------------------------
  // 5. Wide Outward-Flaring 20-Petal Mauryan Bell-Lotus Capital (y = 5.22 .. 5.96)
  // -------------------------------------------------------------------------
  const capNeckRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.034, 10, 32), stoneMat);
  capNeckRing.rotation.x = Math.PI / 2;
  capNeckRing.position.y = 5.24;
  const capCableRing = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.024, 10, 32), brassMat);
  capCableRing.rotation.x = Math.PI / 2;
  capCableRing.position.y = 5.31;
  g.add(capNeckRing, capCableRing);

  const bellCoreGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.41, 0.0),
      new THREE.Vector2(0.44, 0.10),
      new THREE.Vector2(0.52, 0.24),
      new THREE.Vector2(0.65, 0.40),
      new THREE.Vector2(0.76, 0.54),
      new THREE.Vector2(0.77, 0.60),
      new THREE.Vector2(0.73, 0.64),
      new THREE.Vector2(0.0, 0.64),
    ],
    32,
  );
  const bellCore = new THREE.Mesh(bellCoreGeo, stoneMat);
  bellCore.position.y = 5.32;
  bellCore.castShadow = true;
  bellCore.receiveShadow = true;
  g.add(bellCore);

  // 20 3D overhanging sculpted stone petals + gilded sepal tips along the flaring bell
  const bellPetalGeo = new THREE.CylinderGeometry(0.064, 0.030, 0.54, 7);
  const sepalTipGeo = new THREE.SphereGeometry(0.026, 7, 7);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const midR = 0.58;
    appendPart(
      stoneOrnamentParts,
      bellPetalGeo,
      Math.cos(a) * midR,
      5.61,
      Math.sin(a) * midR,
      0.54,
      Math.PI / 2 - a,
      0,
      1.0,
      1.0,
      0.55,
    );
    const sa = a + Math.PI / 20;
    appendPart(
      brassOrnamentParts,
      sepalTipGeo,
      Math.cos(sa) * 0.76,
      5.84,
      Math.sin(sa) * 0.76,
      0,
      0,
      0,
      0.9,
      1.3,
      0.9,
    );
  }
  bellPetalGeo.dispose();
  sepalTipGeo.dispose();

  // -------------------------------------------------------------------------
  // 6. Broad Sculpted Abacus Drum (y = 5.96 .. 6.48, r = 0.86) with 4 Dharmachakras
  // -------------------------------------------------------------------------
  const abacusLowerTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.77, 0.72, 0.08, 32), stoneMat);
  abacusLowerTrim.position.y = 6.00;
  const abacusDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.79, 0.79, 0.34, 32), stoneMat);
  abacusDrum.position.y = 6.21;
  abacusDrum.castShadow = true;
  abacusDrum.receiveShadow = true;
  const abacusUpperCornice = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.80, 0.09, 32), stoneMat);
  abacusUpperCornice.position.y = 6.425;
  abacusUpperCornice.castShadow = true;
  const abacusGoldTrim = new THREE.Mesh(new THREE.TorusGeometry(0.835, 0.018, 8, 32), brassMat);
  abacusGoldTrim.rotation.x = Math.PI / 2;
  abacusGoldTrim.position.y = 6.40;
  g.add(abacusLowerTrim, abacusDrum, abacusUpperCornice, abacusGoldTrim);

  // 4 carved 12-spoke Dharmachakra wheels on N/S/E/W faces of the Abacus + 4 diagonal lotus bosses
  const buildWheelParts = (
    targetBucket: THREE.BufferGeometry[],
    cx: number,
    cy: number,
    cz: number,
    rotY: number,
    radius: number,
    tubeR: number,
    spokeCount: number,
  ) => {
    const outerRim = new THREE.TorusGeometry(radius, tubeR, 10, 32);
    appendPart(targetBucket, outerRim, cx, cy, cz, 0, rotY, 0);
    outerRim.dispose();

    const innerRim = new THREE.TorusGeometry(radius * 0.25, tubeR * 0.85, 8, 18);
    appendPart(targetBucket, innerRim, cx, cy, cz, 0, rotY, 0);
    innerRim.dispose();

    const hub = new THREE.SphereGeometry(tubeR * 1.9, 10, 10);
    appendPart(targetBucket, hub, cx, cy, cz);
    hub.dispose();

    const spokeLen = radius - radius * 0.14;
    const spokeGeo = new THREE.CylinderGeometry(tubeR * 0.42, tubeR * 0.56, spokeLen, 6);
    const finGeo = new THREE.SphereGeometry(tubeR * 1.15, 6, 6);
    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    for (let s = 0; s < spokeCount; s++) {
      const sa = (s / spokeCount) * Math.PI * 2;
      const localX = Math.cos(sa) * (radius * 0.52);
      const localY = Math.sin(sa) * (radius * 0.52);
      const wx = cx + localX * cosY;
      const wz = cz - localX * sinY;
      // Rotate spoke axis around local Z in wheel plane, then rotY
      _v3.set(wx, cy + localY, wz);
      _e.set(0, rotY, sa - Math.PI / 2, 'YXZ');
      _q.setFromEuler(_e);
      _s.set(1, 1, 1);
      _m4.compose(_v3, _q, _s);
      const sc = spokeGeo.toNonIndexed();
      sc.applyMatrix4(_m4);
      targetBucket.push(sc);

      const fx = cx + Math.cos(sa) * (radius + tubeR * 1.05) * cosY;
      const fz = cz - Math.cos(sa) * (radius + tubeR * 1.05) * sinY;
      appendPart(targetBucket, finGeo, fx, cy + Math.sin(sa) * (radius + tubeR * 1.05), fz);
    }
    spokeGeo.dispose();
    finGeo.dispose();
  };

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    buildWheelParts(
      brassOrnamentParts,
      Math.sin(a) * 0.805,
      6.21,
      Math.cos(a) * 0.805,
      a,
      0.145,
      0.014,
      12,
    );
    const da = a + Math.PI / 4;
    const bossGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.04, 12);
    appendPart(
      brassOrnamentParts,
      bossGeo,
      Math.sin(da) * 0.795,
      6.21,
      Math.cos(da) * 0.795,
      Math.PI / 2,
      da,
      0,
    );
    bossGeo.dispose();
  }

  // -------------------------------------------------------------------------
  // 7. Four Sculpted Mauryan Lions + Grand 24-Spoke Dharmachakra Crown (y = 6.47 .. 8.15)
  // -------------------------------------------------------------------------
  const lionCorePillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.35, 0.62, 24),
    stoneMat,
  );
  lionCorePillar.position.y = 6.78;
  lionCorePillar.castShadow = true;
  g.add(lionCorePillar);

  // Build detailed Mauryan Lion sub-geometries (zero blocky boxes; smooth sculpted anatomical forms)
  const abacusTopY = 6.47;
  const lionHaunchGeo = new THREE.SphereGeometry(0.165, 18, 14);
  const lionChestGeo = new THREE.SphereGeometry(0.185, 20, 16);
  const lionNeckGeo = new THREE.SphereGeometry(0.135, 16, 12);
  const lionHeadGeo = new THREE.SphereGeometry(0.132, 20, 16);
  const lionCheekGeo = new THREE.SphereGeometry(0.052, 12, 10);
  const lionBrowGeo = new THREE.SphereGeometry(0.034, 12, 10);
  const lionEyeGeo = new THREE.SphereGeometry(0.021, 10, 10);
  const lionWhiskerPadGeo = new THREE.SphereGeometry(0.044, 14, 12);
  const lionNoseTipGeo = new THREE.SphereGeometry(0.026, 12, 10);
  const lionChinGeo = new THREE.SphereGeometry(0.038, 12, 10);
  const lionEarGeo = new THREE.SphereGeometry(0.038, 12, 10);
  const lionShoulderGeo = new THREE.SphereGeometry(0.066, 14, 12);
  const lionPawGeo = new THREE.SphereGeometry(0.055, 14, 10);
  const lionToeGeo = new THREE.SphereGeometry(0.017, 8, 8);
  const lionTailTuftGeo = new THREE.SphereGeometry(0.032, 10, 8);
  const lionRuffCurlGeo = createRoundedSpoonLotusPetalGeo(0.038, 0.072, 0.022);
  const lionManeLockGeo = createRoundedSpoonLotusPetalGeo(0.044, 0.098, 0.024);

  const lionNoseBridgeGeo = createTaperedLimbGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.708, 0.518),
      new THREE.Vector3(0, 0.692, 0.562),
      new THREE.Vector3(0, 0.674, 0.594),
    ]),
    (t) => 0.034 - 0.008 * t,
    10,
    10,
  );
  const lionLowerJawGeo = createTaperedLimbGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.618, 0.495),
      new THREE.Vector3(0, 0.602, 0.542),
      new THREE.Vector3(0, 0.598, 0.578),
    ]),
    (t) => 0.044 - 0.012 * t,
    10,
    10,
  );
  const lionLeftForelegGeo = createTaperedLimbGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.104, 0.42, 0.39),
      new THREE.Vector3(-0.108, 0.24, 0.405),
      new THREE.Vector3(-0.098, 0.055, 0.455),
    ]),
    (t) => 0.058 - 0.014 * t,
    12,
    12,
  );
  const lionRightForelegGeo = createTaperedLimbGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.104, 0.42, 0.39),
      new THREE.Vector3(0.108, 0.24, 0.405),
      new THREE.Vector3(0.098, 0.055, 0.455),
    ]),
    (t) => 0.058 - 0.014 * t,
    12,
    12,
  );
  const lionTailGeo = createTaperedLimbGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.02, 0.16, 0.16),
      new THREE.Vector3(0.15, 0.13, 0.20),
      new THREE.Vector3(0.18, 0.07, 0.29),
      new THREE.Vector3(0.145, 0.032, 0.37),
    ]),
    (t) => 0.026 * (1 - 0.32 * t),
    12,
    8,
  );
  const lionCollarGeo = new THREE.TorusGeometry(0.126, 0.015, 12, 24);

  const appendLionPart = (
    bucket: THREE.BufferGeometry[],
    geo: THREE.BufferGeometry,
    la: number,
    lx: number,
    ly: number,
    lz: number,
    rx = 0,
    ry = 0,
    rz = 0,
    sx = 1,
    sy = 1,
    sz = 1,
  ) => {
    const sinA = Math.sin(la);
    const cosA = Math.cos(la);
    const wx = lx * cosA + lz * sinA;
    const wz = -lx * sinA + lz * cosA;
    const wy = abacusTopY + ly;
    appendPart(bucket, geo, wx, wy, wz, rx, la + ry, rz, sx, sy, sz);
  };

  for (let li = 0; li < 4; li++) {
    const la = (li / 4) * Math.PI * 2;

    // Anatomical Haunches, Broad Ribcage Chest & Neck
    appendLionPart(stoneOrnamentParts, lionHaunchGeo, la, 0, 0.20, 0.22, 0, 0, 0, 0.96, 1.16, 1.06);
    appendLionPart(stoneOrnamentParts, lionChestGeo, la, 0, 0.42, 0.34, 0, 0, 0, 0.98, 1.18, 1.04);
    appendLionPart(stoneOrnamentParts, lionNeckGeo, la, 0, 0.56, 0.38, 0, 0, 0, 0.96, 1.02, 0.98);

    // Sculpted Cranium, Zygomatic Cheeks, Brow Ridges & Eyes
    appendLionPart(stoneOrnamentParts, lionHeadGeo, la, 0, 0.68, 0.43, 0, 0, 0, 0.94, 1.00, 1.08);
    appendLionPart(stoneOrnamentParts, lionNoseBridgeGeo, la, 0, 0, 0);
    appendLionPart(stoneOrnamentParts, lionNoseTipGeo, la, 0, 0.672, 0.602, 0, 0, 0, 1.28, 0.84, 0.92);
    appendLionPart(stoneOrnamentParts, lionLowerJawGeo, la, 0, 0, 0);
    appendLionPart(stoneOrnamentParts, lionChinGeo, la, 0, 0.594, 0.576, 0, 0, 0, 1.12, 0.72, 1.20);

    for (const side of [-1, 1]) {
      appendLionPart(stoneOrnamentParts, lionCheekGeo, la, side * 0.086, 0.642, 0.478, 0, 0, 0, 0.86, 0.88, 1.14);
      appendLionPart(stoneOrnamentParts, lionBrowGeo, la, side * 0.050, 0.724, 0.524, 0.18, 0, -side * 0.25, 1.35, 0.58, 0.95);
      appendLionPart(stoneOrnamentParts, lionEyeGeo, la, side * 0.050, 0.696, 0.528, 0, 0, 0, 1.10, 0.82, 0.86);
      appendLionPart(stoneOrnamentParts, lionWhiskerPadGeo, la, side * 0.036, 0.640, 0.566, 0, side * 0.18, 0, 1.04, 0.86, 1.24);
      appendLionPart(stoneOrnamentParts, lionEarGeo, la, side * 0.104, 0.792, 0.412, -0.15, 0, -side * 0.22, 0.84, 1.26, 0.54);
    }

    // Two-tier Sculpted Mauryan Curled Mane (swept overlapping shoulder locks + sculpted facial ruff locks)
    for (let m = 0; m < 15; m++) {
      const mArc = -0.82 * Math.PI + (m / 14) * 1.64 * Math.PI;
      const mx = Math.sin(mArc) * 0.132;
      const my = 0.625 + Math.cos(mArc) * 0.132;
      const mz = 0.352 - Math.abs(Math.sin(mArc)) * 0.024;
      appendLionPart(stoneOrnamentParts, lionManeLockGeo, la, mx, my, mz, -0.96, Math.sin(mArc) * 0.24, -mArc * 0.86, 1.04, 1.0, 1.0);
    }
    for (let r = 0; r < 14; r++) {
      const rArc = -0.78 * Math.PI + (r / 13) * 1.56 * Math.PI;
      const rxp = Math.sin(rArc) * 0.118;
      const ryp = 0.674 + Math.cos(rArc) * 0.118;
      appendLionPart(stoneOrnamentParts, lionRuffCurlGeo, la, rxp, ryp, 0.432, -0.62, Math.sin(rArc) * 0.18, -rArc * 0.88, 1.02, 1.0, 1.0);
    }

    // Muscular Shoulders, Tapered Forelegs & 4-Toed Paws Seated Cleanly on Abacus
    appendLionPart(stoneOrnamentParts, lionLeftForelegGeo, la, 0, 0, 0);
    appendLionPart(stoneOrnamentParts, lionRightForelegGeo, la, 0, 0, 0);
    for (const side of [-1, 1]) {
      const px = side * 0.102;
      appendLionPart(stoneOrnamentParts, lionShoulderGeo, la, px, 0.43, 0.39, 0, 0, 0, 0.92, 1.15, 0.96);
      appendLionPart(stoneOrnamentParts, lionPawGeo, la, side * 0.096, 0.032, 0.495, 0, 0, 0, 1.05, 0.56, 1.32);
      for (const toeOff of [-0.028, -0.009, 0.009, 0.028]) {
        appendLionPart(stoneOrnamentParts, lionToeGeo, la, side * 0.096 + toeOff, 0.022, 0.552, 0, 0, 0, 0.88, 0.78, 1.42);
      }
    }

    // Sweeping S-Curved Tail & Tuft
    appendLionPart(stoneOrnamentParts, lionTailGeo, la, 0, 0, 0);
    appendLionPart(stoneOrnamentParts, lionTailTuftGeo, la, 0.145, 0.030, 0.388, 0, 0, 0, 0.95, 0.78, 1.35);

    // Delicate antique-gold royal neck collar fitted snugly to the chest/neck
    appendLionPart(brassOrnamentParts, lionCollarGeo, la, 0, 0.535, 0.365, Math.PI / 2 - 0.24, 0, 0);
  }

  for (const dGeo of [
    lionHaunchGeo,
    lionChestGeo,
    lionNeckGeo,
    lionHeadGeo,
    lionCheekGeo,
    lionBrowGeo,
    lionEyeGeo,
    lionWhiskerPadGeo,
    lionNoseTipGeo,
    lionChinGeo,
    lionEarGeo,
    lionShoulderGeo,
    lionPawGeo,
    lionToeGeo,
    lionTailTuftGeo,
    lionRuffCurlGeo,
    lionManeLockGeo,
    lionNoseBridgeGeo,
    lionLowerJawGeo,
    lionLeftForelegGeo,
    lionRightForelegGeo,
    lionTailGeo,
    lionCollarGeo,
  ]) {
    dGeo.dispose();
  }

  // Grand 24-Spoke Golden Dharmachakra Wheel seated on a turned lotus hub atop the 4 lions
  const chakraBaseHub = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.32, 0.0),
        new THREE.Vector2(0.26, 0.08),
        new THREE.Vector2(0.30, 0.14),
        new THREE.Vector2(0.18, 0.22),
        new THREE.Vector2(0.22, 0.28),
        new THREE.Vector2(0.12, 0.34),
        new THREE.Vector2(0.0, 0.34),
      ],
      24,
    ),
    brassMat,
  );
  chakraBaseHub.position.y = 7.05;
  chakraBaseHub.castShadow = true;
  g.add(chakraBaseHub);

  // Two intersecting upright 24-spoke Dharmachakra planes (N-S & E-W) or primary wide face + orthogonal support wheel?
  // A primary bold 24-spoke Dharmachakra facing South/North (+Z/-Z) with a crisp sculptural center jewel hub
  buildWheelParts(brassOrnamentParts, 0, 7.72, 0, 0, 0.46, 0.032, 24);

  const mergedStoneOrnaments = mergeGeometries(stoneOrnamentParts, false);
  stoneOrnamentParts.forEach((p) => p.dispose());
  if (mergedStoneOrnaments) {
    const som = new THREE.Mesh(mergedStoneOrnaments, stoneMat);
    som.castShadow = true;
    som.receiveShadow = true;
    g.add(som);
  }

  const mergedBrassOrnaments = mergeGeometries(brassOrnamentParts, false);
  brassOrnamentParts.forEach((p) => p.dispose());
  if (mergedBrassOrnaments) {
    const bom = new THREE.Mesh(mergedBrassOrnaments, brassMat);
    bom.castShadow = true;
    bom.receiveShadow = true;
    g.add(bom);
  }

  g.userData.cameraOccluderMeshes = [brickBase, stoneDeck, pedSquare, octDado, shaft, abacusDrum];

  return g;
}

/**
 * Builds the monumental stepped Pushkarini Sacred Pond (26.0m x 17.6m) directly south-east of Maya Devi Temple,
 * with 4 descending terracotta-red brick ghat tiers, dark stone pool bed, blooming lotus clusters,
 * and animated mirror-reflective water reflecting the temple facade.
 */
export function buildPushkariniPond(
  terracottaMat: THREE.Material,
  brickMat: THREE.Material,
  chunarMat: THREE.Material,
  _waterNormal: THREE.Texture,
  isSoftwareGl = false,
): THREE.Group {
  const g = new THREE.Group();

  const outerW = 26.0; // X
  const outerD = 17.6; // Z
  const waterW = 22.0;
  const waterD = 13.4;

  // Solid carved stone basin bed with sunlit Voronoi caustics beneath crystal-clear water
  const pondFloorMat = new THREE.MeshStandardMaterial({ color: 0x3a626b, roughness: 0.86, metalness: 0.04 });
  applyUnderwaterBedCaustics(pondFloorMat, {
    waterY: LUMBINI_PUSHKARINI_POND.waterLevel,
    causticScale: 1.15,
    strength: 1.0,
  });
  const pondFloor = new THREE.Mesh(
    new THREE.BoxGeometry(waterW + 2.4, 0.24, waterD + 2.4),
    pondFloorMat,
  );
  pondFloor.position.y = -0.68; // top at ly = -0.56 (world -0.21m, 42cm below water)
  pondFloor.receiveShadow = true;
  g.add(pondFloor);

  // 4 stepped descending terracotta-brick ghat tiers (from outer coping at y=+0.34 down to -0.68)
  const tiers: Array<[number, number, number, number, number]> = [
    [outerW, outerD, 1.5, -0.18, 0.34], // outer parapet rim
    [outerW - 1.35, outerD - 1.35, 1.2, -0.32, 0.14], // upper ghat step
    [outerW - 2.6, outerD - 2.6, 0.92, -0.45, -0.06], // water-level step
    [outerW - 3.6, outerD - 3.6, 0.62, -0.58, -0.26], // submerged step
  ];
  tiers.forEach(([w, d, rimT, cy, h], idx) => {
    const mat = idx === 0 ? terracottaMat : brickMat;
    const nRim = new THREE.Mesh(new THREE.BoxGeometry(w, h + 0.82, rimT), mat);
    nRim.position.set(0, cy, -d * 0.5 + rimT * 0.5);
    const sRim = new THREE.Mesh(new THREE.BoxGeometry(w, h + 0.82, rimT), mat);
    sRim.position.set(0, cy, d * 0.5 - rimT * 0.5);
    const sideLen = Math.max(0.2, d - rimT * 2.004);
    const wRim = new THREE.Mesh(new THREE.BoxGeometry(rimT, h + 0.82, sideLen), mat);
    wRim.position.set(-w * 0.5 + rimT * 0.5, cy, 0);
    const eRim = new THREE.Mesh(new THREE.BoxGeometry(rimT, h + 0.82, sideLen), mat);
    eRim.position.set(w * 0.5 - rimT * 0.5, cy, 0);
    [nRim, sRim, wRim, eRim].forEach((m) => {
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    });
  });

  // Flush inset Chunar sandstone ritual ghat stair treads centered on North & South pond banks
  for (const dir of [-1, 1]) {
    const zEdge = dir * (waterD * 0.5 + 0.38);
    for (let st = 0; st < 3; st++) {
      const tread = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 0.56), chunarMat);
      tread.position.set(0, 0.16 - st * 0.16, zEdge - dir * (st * 0.48));
      tread.receiveShadow = true;
      g.add(tread);
    }
    for (const sx of [-2.02, 2.02]) {
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 1.38), chunarMat);
      cheek.position.set(sx, 0.15, zEdge - dir * 0.22);
      cheek.castShadow = true;
      cheek.receiveShadow = true;
      g.add(cheek);
    }
  }

  // Real-time planar mirror-reflective sacred water surface (y = -0.14 in local = +0.21 world)
  g.userData.waterTimeUniform = REFLECTIVE_WATER_ENV_UNIFORMS.uWaterTime;
  const waterMesh = createReflectivePondSurface(new THREE.PlaneGeometry(waterW, waterD, 24, 16), {
    isSoftwareGl,
    textureSize: isSoftwareGl ? 128 : 512,
    deepTint: 0x064f80,
    shallowTint: 0x1bc4de,
    reflectivity: 0.84,
    rippleStrength: 0.022,
    causticScale: 1.15,
    anchorWorldPos: new THREE.Vector3(
      LUMBINI_PUSHKARINI_POND.centerX,
      LUMBINI_PUSHKARINI_POND.waterLevel,
      LUMBINI_PUSHKARINI_POND.centerZ,
    ),
  });
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = -0.14;
  waterMesh.userData.nonCollidable = true;
  g.add(waterMesh);

  // Procedural floating lotus pads, multi-tier blossoms, buds & golden seed pods
  const pushkariniLotuses = generateLumbiniPondLotusPlacements().filter(
    (p) => p.pond === 'pushkarini',
  );
  const pushkariniFlora = buildProceduralLotusInstancedGarden(
    pushkariniLotuses,
    LUMBINI_PUSHKARINI_POND.centerX,
    LUMBINI_PUSHKARINI_POND.centerZ,
    -0.14,
  );
  g.add(pushkariniFlora);
  g.userData.lotusCount = pushkariniLotuses.length;

  return g;
}

/**
 * Real-life scaled Myanmar Golden Temple (Lokamani Cula Pagoda) builder lives in lumbiniMyanmarPagoda.ts.
 */
export { buildMyanmarGoldenPagoda } from './lumbiniMyanmarPagoda';


/**
 * Builds the Royal Thai Monastery White-Marble Pavilion (Wat Thai Lumbini style)
 * sheltering the Monumental Golden Dhyana Buddha holding a dark alms bowl atop a red-and-gold
 * snow-lion Dharmachakra throne (combining both user reference images!).
 */
export function buildThaiMarbleSanctuary(
  whiteMarbleMat: THREE.Material,
  goldMat: THREE.Material,
  crimsonMat: THREE.Material,
  heroMats: BuddhaMaterials,
): { group: THREE.Group; light: THREE.PointLight } {
  const g = new THREE.Group();

  // 1. Wide Carved White Marble Plinth & Terrace Deck (bright white marble floor + outer gold rim frame)
  const base1 = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.38, 8.8), whiteMarbleMat);
  base1.position.y = 0.19;
  base1.castShadow = true;
  base1.receiveShadow = true;
  g.add(base1);

  // Corner marble plinth dado piers & lower coping frame around base1
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cornerPier = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.42, 0.72), whiteMarbleMat);
      cornerPier.position.set(sx * 4.10, 0.21, sz * 4.10);
      cornerPier.castShadow = true;
      cornerPier.receiveShadow = true;
      const cornerGoldCap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.045, 0.76), goldMat);
      cornerGoldCap.position.set(sx * 4.10, 0.43, sz * 4.10);
      g.add(cornerPier, cornerGoldCap);
    }
  }
  for (const sz of [-4.38, 4.38]) {
    const coping = new THREE.Mesh(new THREE.BoxGeometry(8.92, 0.075, 0.14), whiteMarbleMat);
    coping.position.set(0, 0.365, sz);
    g.add(coping);
  }
  for (const sx of [-4.38, 4.38]) {
    const coping = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.075, 8.64), whiteMarbleMat);
    coping.position.set(sx, 0.365, 0);
    g.add(coping);
  }

  const base2 = new THREE.Mesh(new THREE.BoxGeometry(7.7, 0.36, 7.7), whiteMarbleMat);
  base2.position.y = 0.56;
  base2.castShadow = true;
  base2.receiveShadow = true;
  g.add(base2);

  // Outer perimeter gold edge molding ONLY (never a solid plate covering the marble floor!)
  for (const sz of [-3.86, 3.86]) {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(7.84, 0.068, 0.11), goldMat);
    rim.position.set(0, 0.716, sz);
    g.add(rim);
  }
  for (const sx of [-3.86, 3.86]) {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.068, 7.64), goldMat);
    rim.position.set(sx, 0.716, 0);
    g.add(rim);
  }

  // Luminous upper white marble terrace deck + inlaid royal crimson-and-gold ceremonial sanctuary carpet
  const terraceDeck = new THREE.Mesh(new THREE.BoxGeometry(7.58, 0.032, 7.58), whiteMarbleMat);
  terraceDeck.position.y = 0.744;
  terraceDeck.receiveShadow = true;
  g.add(terraceDeck);

  const sanctuaryCarpet = new THREE.Mesh(new THREE.BoxGeometry(2.88, 0.016, 2.88), crimsonMat);
  sanctuaryCarpet.position.set(0, 0.766, 0);
  sanctuaryCarpet.receiveShadow = true;
  g.add(sanctuaryCarpet);
  for (const sz of [-1.45, 1.45]) {
    const cTrim = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.018, 0.055), goldMat);
    cTrim.position.set(0, 0.767, sz);
    g.add(cTrim);
  }
  for (const sx of [-1.45, 1.45]) {
    const cTrim = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.018, 2.84), goldMat);
    cTrim.position.set(sx, 0.767, 0);
    g.add(cTrim);
  }
  // Ceremonial crimson runner leading cleanly from front steps onto the sanctuary carpet
  const hallRunner = new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.015, 2.40), crimsonMat);
  hallRunner.position.set(0, 0.766, 2.65);
  hallRunner.receiveShadow = true;
  g.add(hallRunner);
  for (const sx of [-0.67, 0.67]) {
    const pipe = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.017, 2.40), goldMat);
    pipe.position.set(sx, 0.767, 2.65);
    g.add(pipe);
  }

  // 2. Detailed Ceremonial Front Marble Stairway (+Z): Chandrasila Apron, Bullnose Steps & Carved Balustrades
  const chandrasila = new THREE.Mesh(
    new THREE.CylinderGeometry(1.74, 1.82, 0.042, 24, 1, false, -Math.PI * 0.5, Math.PI),
    whiteMarbleMat,
  );
  chandrasila.position.set(0, 0.021, 5.18);
  chandrasila.receiveShadow = true;
  const chandrasilaRim = new THREE.Mesh(new THREE.TorusGeometry(1.74, 0.024, 8, 24, Math.PI), goldMat);
  chandrasilaRim.rotation.x = Math.PI / 2;
  chandrasilaRim.position.set(0, 0.034, 5.18);
  const chandrasilaLotus = new THREE.Mesh(
    new THREE.CylinderGeometry(0.86, 0.90, 0.018, 16, 1, false, -Math.PI * 0.5, Math.PI),
    crimsonMat,
  );
  chandrasilaLotus.position.set(0, 0.044, 5.18);
  g.add(chandrasila, chandrasilaRim, chandrasilaLotus);

  // 4 carved marble steps with bullnose treads, gold riser reveals, and central crimson runner
  const stepWidth = 3.40;
  for (let st = 0; st < 4; st++) {
    const riserH = 0.19;
    const stepTop = (st + 1) * riserH;
    const sz = 4.98 - st * 0.39;
    const body = new THREE.Mesh(new THREE.BoxGeometry(stepWidth, riserH - 0.035, 0.44), whiteMarbleMat);
    body.position.set(0, stepTop - riserH * 0.5 - 0.015, sz);
    body.castShadow = true;
    body.receiveShadow = true;

    const tread = new THREE.Mesh(new THREE.BoxGeometry(stepWidth + 0.08, 0.046, 0.49), whiteMarbleMat);
    tread.position.set(0, stepTop - 0.023, sz + 0.015);
    tread.castShadow = true;
    tread.receiveShadow = true;

    const bullnose = new THREE.Mesh(
      new THREE.CylinderGeometry(0.023, 0.023, stepWidth + 0.08, 10),
      whiteMarbleMat,
    );
    bullnose.rotation.z = Math.PI / 2;
    bullnose.position.set(0, stepTop - 0.023, sz + 0.26);

    const riserGold = new THREE.Mesh(new THREE.BoxGeometry(stepWidth + 0.02, 0.022, 0.024), goldMat);
    riserGold.position.set(0, stepTop - 0.056, sz + 0.228);

    const stepRunner = new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.014, 0.45), crimsonMat);
    stepRunner.position.set(0, stepTop + 0.004, sz + 0.015);
    stepRunner.receiveShadow = true;

    const brassRod = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 1.38, 8), goldMat);
    brassRod.rotation.z = Math.PI / 2;
    brassRod.position.set(0, stepTop + 0.010, sz - 0.19);

    g.add(body, tread, bullnose, riserGold, stepRunner, brassRod);
    for (const px of [-0.67, 0.67]) {
      const pipe = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.016, 0.45), goldMat);
      pipe.position.set(px, stepTop + 0.005, sz + 0.015);
      g.add(pipe);
    }
  }

  // Sculpted Thai lotus-bud newel finial profile (replaces bare sphere!)
  const lotusBudFinialGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.145, 0.0),
      new THREE.Vector2(0.145, 0.032),
      new THREE.Vector2(0.105, 0.055),
      new THREE.Vector2(0.132, 0.115),
      new THREE.Vector2(0.118, 0.185),
      new THREE.Vector2(0.072, 0.235),
      new THREE.Vector2(0.090, 0.265),
      new THREE.Vector2(0.044, 0.315),
      new THREE.Vector2(0.016, 0.385),
      new THREE.Vector2(0.0, 0.425),
    ],
    18,
  );
  const balusterGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.075, 0.0),
      new THREE.Vector2(0.075, 0.045),
      new THREE.Vector2(0.042, 0.09),
      new THREE.Vector2(0.068, 0.19),
      new THREE.Vector2(0.046, 0.30),
      new THREE.Vector2(0.064, 0.37),
      new THREE.Vector2(0.078, 0.41),
      new THREE.Vector2(0.0, 0.41),
    ],
    14,
  );

  // Carved flanking stepped balustrade cheek-walls, turned balusters, and lotus-bud newel piers
  for (const sx of [-1.88, 1.88]) {
    // Lower & upper chamfered marble newel piers
    for (const [pz, pBaseY, pH] of [
      [5.20, 0.0, 0.72],
      [3.70, 0.74, 0.68],
    ] as Array<[number, number, number]>) {
      const pFoot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.42), whiteMarbleMat);
      pFoot.position.set(sx, pBaseY + 0.06, pz);
      const pShaft = new THREE.Mesh(new THREE.BoxGeometry(0.30, pH - 0.18, 0.30), whiteMarbleMat);
      pShaft.position.set(sx, pBaseY + 0.12 + (pH - 0.18) * 0.5, pz);
      pShaft.castShadow = true;
      const pGoldNeck = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.036, 0.33), goldMat);
      pGoldNeck.position.set(sx, pBaseY + pH - 0.07, pz);
      const pCap = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.068, 0.38), whiteMarbleMat);
      pCap.position.set(sx, pBaseY + pH - 0.015, pz);

      // Recessed gold lotus rosette plaque on outer & front pier faces
      const medallion = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.028, 12), goldMat);
      medallion.rotation.z = Math.PI / 2;
      medallion.position.set(sx + Math.sign(sx) * 0.155, pBaseY + pH * 0.52, pz);

      // Sculpted Thai lotus-bud Kalash finial with radial lotus petals
      const fBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.045, 14), whiteMarbleMat);
      fBase.position.set(sx, pBaseY + pH + 0.042, pz);
      const fRing = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.022, 8, 16), goldMat);
      fRing.rotation.x = Math.PI / 2;
      fRing.position.set(sx, pBaseY + pH + 0.068, pz);
      const finial = new THREE.Mesh(lotusBudFinialGeo, goldMat);
      finial.position.set(sx, pBaseY + pH + 0.07, pz);
      finial.castShadow = true;
      g.add(pFoot, pShaft, pGoldNeck, pCap, medallion, fBase, fRing, finial);
    }

    // Stepped cheek-wall stringer + inset crimson/gold panel + 4 turned marble balusters + contoured handrail
    const stringerLower = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.36, 1.56), whiteMarbleMat);
    stringerLower.position.set(sx, 0.18, 4.44);
    stringerLower.receiveShadow = true;
    const stringerRake = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 1.62), whiteMarbleMat);
    stringerRake.position.set(sx, 0.48, 4.45);
    stringerRake.rotation.x = 0.43;
    const dadoCrimson = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.92), crimsonMat);
    dadoCrimson.position.set(sx, 0.22, 4.46);
    const dadoGoldBorder = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.22, 0.98), goldMat);
    dadoGoldBorder.position.set(sx, 0.22, 4.46);
    g.add(stringerLower, stringerRake, dadoGoldBorder, dadoCrimson);

    for (let bi = 0; bi < 4; bi++) {
      const bz = 4.94 - bi * 0.32;
      const by = 0.34 + bi * 0.145;
      const bal = new THREE.Mesh(balusterGeo, whiteMarbleMat);
      bal.position.set(sx, by, bz);
      bal.castShadow = true;
      const balRing = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.012, 6, 12), goldMat);
      balRing.rotation.x = Math.PI / 2;
      balRing.position.set(sx, by + 0.21, bz);
      g.add(bal, balRing);
    }

    const handrail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.095, 1.66), whiteMarbleMat);
    handrail.position.set(sx, 0.92, 4.45);
    handrail.rotation.x = 0.43;
    handrail.castShadow = true;
    const handrailGold = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.026, 1.58), goldMat);
    handrailGold.position.set(sx, 0.972, 4.43);
    handrailGold.rotation.x = 0.43;
    g.add(handrail, handrailGold);
  }

  // 3. Tall Thai Marble Colonnade with Sculpted Bua Klum Lotus Capitals & Clean Marble Abacus Blocks
  //    (Every vertical piece stacks strictly non-overlapping: shaft 1.12..5.84 -> lotus cap 5.84..6.10 -> abacus 6.10..6.27 -> beam 6.27..6.55)
  const buaKlumCapGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.19, 0.0),
      new THREE.Vector2(0.215, 0.03),
      new THREE.Vector2(0.24, 0.09),
      new THREE.Vector2(0.278, 0.17),
      new THREE.Vector2(0.286, 0.215),
      new THREE.Vector2(0.242, 0.255),
      new THREE.Vector2(0.0, 0.26),
    ],
    20,
  );
  const capPetalGeo = createRoundedSpoonLotusPetalGeo(0.075, 0.145, 0.024);

  const colSpecs: Array<[number, number]> = [
    [-3.15, -3.15],
    [0, -3.15],
    [3.15, -3.15],
    [-3.15, 0],
    [3.15, 0],
    [-3.15, 3.15],
    [3.15, 3.15],
  ];
  for (const [sx, sz] of colSpecs) {
    const plinthLow = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.16, 0.66), whiteMarbleMat);
    plinthLow.position.set(sx, 0.84, sz);
    plinthLow.receiveShadow = true;
    const plinthGold = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.035, 0.58), goldMat);
    plinthGold.position.set(sx, 0.935, sz);
    const plinthTop = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.54), whiteMarbleMat);
    plinthTop.position.set(sx, 1.02, sz);

    const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.036, 10, 20), goldMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.set(sx, 1.105, sz);

    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.225, 4.72, 24), whiteMarbleMat);
    col.position.set(sx, 3.48, sz);
    col.castShadow = true;

    const midBand = new THREE.Mesh(new THREE.TorusGeometry(0.208, 0.024, 8, 20), goldMat);
    midBand.rotation.x = Math.PI / 2;
    midBand.position.set(sx, 3.48, sz);

    const neckRing = new THREE.Mesh(new THREE.TorusGeometry(0.196, 0.026, 10, 20), goldMat);
    neckRing.rotation.x = Math.PI / 2;
    neckRing.position.set(sx, 5.835, sz);

    // Sculpted Thai Bua Klum golden lotus capital strictly below the marble abacus (y = 5.84 .. 6.10)
    const lotusCap = new THREE.Mesh(buaKlumCapGeo, goldMat);
    lotusCap.position.set(sx, 5.84, sz);
    lotusCap.castShadow = true;
    for (let p = 0; p < 8; p++) {
      const ang = (p / 8) * Math.PI * 2;
      const petal = new THREE.Mesh(capPetalGeo, goldMat);
      petal.position.set(sx + Math.sin(ang) * 0.215, 5.89, sz + Math.cos(ang) * 0.215);
      petal.rotation.y = ang;
      petal.rotation.x = 0.28;
      g.add(petal);
    }

    // Crisp stepped white marble abacus impost block separating gold capital cleanly from beam (y = 6.10 .. 6.27)
    const abacusLow = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.075, 0.56), whiteMarbleMat);
    abacusLow.position.set(sx, 6.1375, sz);
    const abacusTop = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.095, 0.64), whiteMarbleMat);
    abacusTop.position.set(sx, 6.2225, sz);
    abacusTop.castShadow = true;

    g.add(plinthLow, plinthGold, plinthTop, baseRing, col, midBand, neckRing, lotusCap, abacusLow, abacusTop);
  }
  capPetalGeo.dispose();

  // 4. Perimeter Cornice Architrave Beams + Clean Recessed Coffered Soffit Ceiling (y = 6.27 .. 6.60)
  for (const sz of [-3.15, 3.15]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(6.92, 0.28, 0.48), whiteMarbleMat);
    beam.position.set(0, 6.41, sz);
    beam.castShadow = true;
    const beamCrown = new THREE.Mesh(new THREE.BoxGeometry(7.04, 0.055, 0.56), whiteMarbleMat);
    beamCrown.position.set(0, 6.53, sz);
    const beamFrieze = new THREE.Mesh(new THREE.BoxGeometry(6.62, 0.042, 0.50), crimsonMat);
    beamFrieze.position.set(0, 6.41, sz);
    const beamGoldBand = new THREE.Mesh(new THREE.BoxGeometry(6.64, 0.022, 0.515), goldMat);
    beamGoldBand.position.set(0, 6.32, sz);
    g.add(beam, beamCrown, beamFrieze, beamGoldBand);
  }
  for (const sx of [-3.15, 3.15]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.28, 6.42), whiteMarbleMat);
    beam.position.set(sx, 6.41, 0);
    beam.castShadow = true;
    const beamCrown = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.055, 6.48), whiteMarbleMat);
    beamCrown.position.set(sx, 6.53, 0);
    const beamFrieze = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.042, 6.22), crimsonMat);
    beamFrieze.position.set(sx, 6.41, 0);
    const beamGoldBand = new THREE.Mesh(new THREE.BoxGeometry(0.515, 0.022, 6.24), goldMat);
    beamGoldBand.position.set(sx, 6.32, 0);
    g.add(beam, beamCrown, beamFrieze, beamGoldBand);
  }

  // Clean recessed coffered sanctuary ceiling inside the colonnade (zero stretched gold box!)
  const soffitOuter = new THREE.Mesh(new THREE.BoxGeometry(6.64, 0.06, 6.64), whiteMarbleMat);
  soffitOuter.position.y = 6.58;
  g.add(soffitOuter);
  const soffitInner = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.032, 4.0), crimsonMat);
  soffitInner.position.y = 6.544;
  g.add(soffitInner);
  // 4 narrow gold coffer molding strips framing the crimson ceiling panel
  for (const fz of [-2.06, 2.06]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(4.28, 0.04, 0.16), goldMat);
    strip.position.set(0, 6.542, fz);
    g.add(strip);
  }
  for (const fx of [-2.06, 2.06]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 4.0), goldMat);
    strip.position.set(fx, 6.542, 0);
    g.add(strip);
  }
  const soffitMandala = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.02, 0.035, 24), goldMat);
  soffitMandala.position.y = 6.536;
  const soffitCenterBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.045, 16), crimsonMat);
  soffitCenterBoss.position.y = 6.522;
  g.add(soffitMandala, soffitCenterBoss);

  // Carved gilded Thai Khan Thuai eave brackets anchored cleanly from marble abacus outward under white roof eave
  const khanThuaiShape = new THREE.Shape();
  khanThuaiShape.moveTo(0, 0);
  khanThuaiShape.lineTo(0.88, 0.44);
  khanThuaiShape.lineTo(0.88, 0.34);
  khanThuaiShape.bezierCurveTo(0.56, 0.24, 0.34, 0.08, 0.08, -0.14);
  khanThuaiShape.lineTo(0, -0.14);
  khanThuaiShape.closePath();
  const khanThuaiGeo = new THREE.ExtrudeGeometry(khanThuaiShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  khanThuaiGeo.translate(0, 0, -0.045);

  for (const [sx, sz] of colSpecs) {
    if (sx === 0 || sz === 0) {
      const bracket = new THREE.Mesh(khanThuaiGeo, goldMat);
      bracket.position.set(sx, 6.18, sz);
      // Shape extends along +X; rotate around Y so +X points outward from sanctuary center
      bracket.rotation.y = Math.atan2(-sz, sx);
      g.add(bracket);
    }
  }

  // 5. Sweeping Multi-Tiered White & Gold Thai Chofah Roofs (bright marble eave underside + perimeter gold fascia!)
  const chofahCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.06, 0.28, 0),
    new THREE.Vector3(0.22, 0.56, 0),
    new THREE.Vector3(0.14, 0.78, 0),
  ]);
  const chofahGeo = createTaperedLimbGeometry(
    chofahCurve,
    (t) => THREE.MathUtils.lerp(0.078, 0.014, t),
    12,
    8,
  );

  for (const [tier, rw, rh, ry] of [
    [0, 8.9, 1.36, 6.60],
    [1, 6.55, 1.24, 7.96],
    [2, 4.15, 1.16, 9.20],
  ] as Array<[number, number, number, number]>) {
    // Bright white marble eave slab underside + 4 crisp outer gold fascia strips (eliminates brown ceiling underside!)
    const eaveBase = new THREE.Mesh(new THREE.BoxGeometry(rw + 0.04, 0.085, rw + 0.04), whiteMarbleMat);
    eaveBase.position.y = ry + 0.042;
    const fasciaHalf = (rw + 0.14) * 0.5;
    for (const fz of [-fasciaHalf, fasciaHalf]) {
      const fStrip = new THREE.Mesh(new THREE.BoxGeometry(rw + 0.18, 0.105, 0.09), goldMat);
      fStrip.position.set(0, ry + 0.052, fz);
      g.add(fStrip);
    }
    for (const fx of [-fasciaHalf, fasciaHalf]) {
      const fStrip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.105, rw + 0.04), goldMat);
      fStrip.position.set(fx, ry + 0.052, 0);
      g.add(fStrip);
    }

    const roof = new THREE.Mesh(createRectangularHipRoofGeometry(rw, rh, rw, 0.62), whiteMarbleMat);
    roof.position.y = ry + 0.08 + rh * 0.5;
    roof.castShadow = true;
    const ridgeBand = new THREE.Mesh(new THREE.BoxGeometry(rw * 0.34, 0.09, rw * 0.34), goldMat);
    ridgeBand.position.y = ry + 0.08 + rh - 0.01;
    g.add(eaveBase, roof, ridgeBand);

    // Sculpted curved golden Chofah sky-tassel finials at gable corners
    if (tier < 2) {
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const chofah = new THREE.Mesh(chofahGeo, goldMat);
          chofah.position.set(sx * (rw * 0.45), ry + 0.10, sz * (rw * 0.45));
          chofah.rotation.y = Math.atan2(sz, sx);
          g.add(chofah);
        }
      }
    }
  }
  const spire = createDetailedGajurSpire(goldMat, crimsonMat, 0.92);
  spire.position.y = 10.38;
  g.add(spire);

  // Monumental Golden Dhyana Buddha seated cleanly on top of crimson carpet (zero Z-fighting)
  const buddha = createMonumentalSeatedBuddha(heroMats, {
    scale: 0.72,
    pose: 'dhyana',
    withNagaCanopy: false,
    withOfferingLamps: true,
    withAlmsBowl: true,
    crimsonThrone: true,
  });
  buddha.position.set(0, 0.774, 0);
  g.add(buddha);

  // Elevated forward sanctum canopy light (prevents harsh specular glare dot on chest)
  const light = new THREE.PointLight(0xffdfb0, 1.65, 16, 1.45);
  light.position.set(0, 5.88, 2.75);
  g.add(light);

  g.userData.cameraOccluderMeshes = [base1, base2, soffitOuter];

  return { group: g, light };
}

/**
 * Builds the Sacred Bodhi (Pipal) Tree Chautara platform beside Pushkarini Pond:
 * stepped octagonal brick & white stucco platform, gnarled root buttresses, saffron prayer scarf,
 * InstancedMesh botanical Bodhi foliage, and 5-color Buddhist prayer flag canopy.
 */
function createBodhiBarkTextures(): {
  map: THREE.CanvasTexture | null;
  normalMap: THREE.CanvasTexture | null;
  roughnessMap: THREE.CanvasTexture | null;
} {
  if (typeof document === 'undefined') return { map: null, normalMap: null, roughnessMap: null };
  const w = 512;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  // Pale weathered ash-grey-buff Ficus religiosa bark base
  ctx.fillStyle = '#9b8f7f';
  ctx.fillRect(0, 0, w, h);

  const hc = document.createElement('canvas');
  hc.width = w;
  hc.height = h;
  const hctx = hc.getContext('2d')!;
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, w, h);

  const rc = document.createElement('canvas');
  rc.width = w;
  rc.height = h;
  const rctx = rc.getContext('2d')!;
  rctx.fillStyle = '#e0e0e0';
  rctx.fillRect(0, 0, w, h);

  let seed = 419;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Vertical bark plates & twisted organic Ficus flutes
  for (let i = 0; i < 1100; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const len = 24 + rnd() * 88;
    const wid = 1.4 + rnd() * 4.2;
    const tone = rnd();
    ctx.strokeStyle =
      tone < 0.38
        ? 'rgba(66, 56, 46, 0.42)'
        : tone < 0.72
          ? 'rgba(132, 122, 108, 0.32)'
          : 'rgba(196, 186, 170, 0.36)';
    ctx.lineWidth = wid;
    ctx.beginPath();
    ctx.moveTo(x, y);
    const cx1 = x + (rnd() - 0.5) * 18;
    const cy1 = y + len * 0.35;
    const cx2 = x + (rnd() - 0.5) * 18;
    const cy2 = y + len * 0.7;
    const ex = x + (rnd() - 0.5) * 10;
    const ey = y + len;
    ctx.bezierCurveTo(cx1, cy1, cx2, cy2, ex, ey);
    ctx.stroke();

    const hv = tone < 0.38 ? 64 : tone < 0.72 ? 132 : 196;
    hctx.strokeStyle = `rgb(${hv},${hv},${hv})`;
    hctx.lineWidth = wid;
    hctx.beginPath();
    hctx.moveTo(x, y);
    hctx.bezierCurveTo(cx1, cy1, cx2, cy2, ex, ey);
    hctx.stroke();
  }

  // Signature Ficus horizontal lenticel bands & warm pale bark ridges
  for (let i = 0; i < 420; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const len = 6 + rnd() * 20;
    const light = rnd() > 0.4;
    ctx.strokeStyle = light ? 'rgba(206, 196, 178, 0.38)' : 'rgba(72, 62, 52, 0.34)';
    ctx.lineWidth = 1.2 + rnd() * 1.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (rnd() - 0.5) * 2.5);
    ctx.stroke();

    hctx.strokeStyle = light ? 'rgb(208,208,208)' : 'rgb(74,74,74)';
    hctx.lineWidth = 1.4;
    hctx.beginPath();
    hctx.moveTo(x, y);
    hctx.lineTo(x + len, y);
    hctx.stroke();
  }

  // Lichen medallions & subtle emerald moss speckles in shaded pockets
  for (let i = 0; i < 240; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const rx = 3 + rnd() * 11;
    const ry = 2 + rnd() * 6;
    const rot = rnd() * Math.PI;
    const m = rnd();
    ctx.fillStyle =
      m > 0.62
        ? 'rgba(92, 116, 62, 0.28)'
        : m > 0.25
          ? 'rgba(182, 176, 158, 0.26)'
          : 'rgba(118, 126, 98, 0.22)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    ctx.fill();
    if (m > 0.62) {
      rctx.fillStyle = 'rgba(242,242,242,0.5)';
      rctx.beginPath();
      rctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
      rctx.fill();
    }
  }

  const img = hctx.getImageData(0, 0, w, h).data;
  const nc = document.createElement('canvas');
  nc.width = w;
  nc.height = h;
  const nctx = nc.getContext('2d')!;
  const nImg = nctx.createImageData(w, h);
  const dst = nImg.data;
  const sampleH = (px: number, py: number) => img[(((py + h) % h) * w + ((px + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (sampleH(x + 1, y) - sampleH(x - 1, y)) * 2.4;
      const dy = (sampleH(x, y + 1) - sampleH(x, y - 1)) * 2.4;
      const inv = 1 / Math.hypot(-dx, -dy, 1);
      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((-dx * inv * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((inv * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  nctx.putImageData(nImg, 0, 0);

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 5);
  map.colorSpace = THREE.SRGBColorSpace;

  const normalMap = new THREE.CanvasTexture(nc);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(3, 5);

  const roughnessMap = new THREE.CanvasTexture(rc);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 5);

  return { map, normalMap, roughnessMap };
}

function createSacredThreadWrapTextures(): {
  map: THREE.CanvasTexture | null;
  normalMap: THREE.CanvasTexture | null;
} {
  if (typeof document === 'undefined') return { map: null, normalMap: null };
  const w = 512;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#cf5a10';
  ctx.fillRect(0, 0, w, h);

  const hc = document.createElement('canvas');
  hc.width = w;
  hc.height = h;
  const hctx = hc.getContext('2d')!;
  hctx.fillStyle = '#484848';
  hctx.fillRect(0, 0, w, h);

  let seed = 881;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const threadColors = ['#ef6f16', '#f4951d', '#f5bc38', '#d44214', '#e86112', '#f7ac28'];

  // Hundreds of layered horizontal + slightly crossing hand-wound cotton yarn strands
  for (let i = 0; i < 220; i++) {
    const y0 = (i / 220) * h + (rnd() - 0.5) * 4;
    const tilt = (rnd() - 0.5) * 14;
    const thick = 1.6 + rnd() * 2.4;
    const col = threadColors[Math.floor(rnd() * threadColors.length)];
    // Deep shadow crease beneath each cord
    ctx.strokeStyle = 'rgba(58, 18, 4, 0.46)';
    ctx.lineWidth = thick + 1.4;
    ctx.beginPath();
    ctx.moveTo(0, y0 + 1.1);
    ctx.bezierCurveTo(w * 0.33, y0 + tilt * 0.5 + 1.1, w * 0.66, y0 - tilt * 0.4 + 1.1, w, y0 + tilt + 1.1);
    ctx.stroke();

    ctx.strokeStyle = col;
    ctx.lineWidth = thick;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(w * 0.33, y0 + tilt * 0.5, w * 0.66, y0 - tilt * 0.4, w, y0 + tilt);
    ctx.stroke();

    // Subtle twisted fiber highlight ridge
    ctx.strokeStyle = 'rgba(255, 224, 160, 0.25)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(0, y0 - thick * 0.25);
    ctx.lineTo(w, y0 + tilt - thick * 0.25);
    ctx.stroke();

    const hv = Math.round(145 + rnd() * 95);
    hctx.strokeStyle = `rgb(${hv},${hv},${hv})`;
    hctx.lineWidth = thick;
    hctx.beginPath();
    hctx.moveTo(0, y0);
    hctx.bezierCurveTo(w * 0.33, y0 + tilt * 0.5, w * 0.66, y0 - tilt * 0.4, w, y0 + tilt);
    hctx.stroke();
  }

  const img = hctx.getImageData(0, 0, w, h).data;
  const nc = document.createElement('canvas');
  nc.width = w;
  nc.height = h;
  const nctx = nc.getContext('2d')!;
  const nImg = nctx.createImageData(w, h);
  const dst = nImg.data;
  const sampleH = (px: number, py: number) => img[(((py + h) % h) * w + ((px + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (sampleH(x + 1, y) - sampleH(x - 1, y)) * 2.2;
      const dy = (sampleH(x, y + 1) - sampleH(x, y - 1)) * 2.6;
      const inv = 1 / Math.hypot(-dx, -dy, 1);
      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((-dx * inv * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((inv * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  nctx.putImageData(nImg, 0, 0);

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 1);
  map.colorSpace = THREE.SRGBColorSpace;

  const normalMap = new THREE.CanvasTexture(nc);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(3, 1);

  return { map, normalMap };
}

/**
 * Builds the Sacred Bodhi (Pipal) Tree Chautara platform beside Pushkarini Pond:
 * stepped octagonal brick & white stucco platform, gnarled fluted Ficus trunk & bifurcated buttress roots,
 * hundreds of multi-turn wound saffron/yellow/vermilion sacred prayer strings with side tie knots & tassels,
 * wide-spreading multi-tier botanical Pipal leaf canopy with hanging brass votive bells, and perimeter prayer flags.
 */
export function buildSacredBodhiChautara(
  brickMat: THREE.Material,
  whiteStuccoMat: THREE.Material,
  _timberMat: THREE.Material,
  goldMat: THREE.Material,
  bronzeMat: THREE.Material,
  flameMat: THREE.Material,
): THREE.Group {
  const bodhi = new THREE.Group();

  const barkTex = createBodhiBarkTextures();
  const barkMat = new THREE.MeshStandardMaterial({
    map: barkTex.map ?? undefined,
    normalMap: barkTex.normalMap ?? undefined,
    normalScale: new THREE.Vector2(1.35, 1.35),
    roughnessMap: barkTex.roughnessMap ?? undefined,
    color: 0xe6ddd0,
    roughness: 0.88,
    metalness: 0.02,
  });

  const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.0, 0.36, 8), brickMat);
  tier1.position.y = 0.18;
  tier1.castShadow = true;
  tier1.receiveShadow = true;
  const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(2.22, 2.34, 0.38, 8), whiteStuccoMat);
  tier2.position.y = 0.55;
  tier2.castShadow = true;
  tier2.receiveShadow = true;
  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(1.92, 1.98, 0.14, 20),
    new THREE.MeshStandardMaterial({ color: 0x3f2f21, roughness: 0.96 }),
  );
  soil.position.y = 0.72;
  soil.receiveShadow = true;
  bodhi.add(tier1, tier2, soil);

  // Solid inner gnarled Ficus heartwood core + custom organically fluted trunk + 3 slender clinging aerial roots
  const corePts = [
    new THREE.Vector2(0.0, 0.66),
    new THREE.Vector2(0.50, 0.66),
    new THREE.Vector2(0.42, 1.25),
    new THREE.Vector2(0.38, 1.95),
    new THREE.Vector2(0.35, 2.75),
    new THREE.Vector2(0.30, 3.65),
    new THREE.Vector2(0.22, 4.35),
    new THREE.Vector2(0.0, 4.40),
  ];
  const trunkCore = new THREE.Mesh(new THREE.LatheGeometry(corePts, 20), barkMat);
  trunkCore.position.set(0.03, 0, 0.02);
  trunkCore.castShadow = true;
  trunkCore.receiveShadow = true;
  bodhi.add(trunkCore);

  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.68, 0),
    new THREE.Vector3(0.06, 1.85, 0.04),
    new THREE.Vector3(-0.04, 3.15, -0.02),
    new THREE.Vector3(0.03, 4.40, 0.02),
  ]);
  const trunkRadiusAt = (t: number) => THREE.MathUtils.lerp(0.54, 0.28, Math.pow(t, 0.75));

  // Helper querying exact trunk centerline & base radius at height y
  const sampleTrunkCenterAtY = (targetY: number): { center: THREE.Vector3; radius: number; t: number } => {
    const t = THREE.MathUtils.clamp((targetY - 0.68) / (4.40 - 0.68), 0, 1);
    return {
      center: trunkCurve.getPointAt(t),
      radius: trunkRadiusAt(t),
      t,
    };
  };

  // Smooth, integrated organic bark fluting (no detached pole cage!)
  const sampleFlutedTrunkRadiusAt = (targetY: number, angle: number): number => {
    const { radius, t } = sampleTrunkCenterAtY(targetY);
    const flare = Math.pow(1 - t, 1.45);
    const fluteAmp = 0.012 + 0.042 * flare;
    const fluteWave =
      Math.cos(angle * 5 + t * 1.15 + 0.35) * 0.68 +
      Math.sin(angle * 3 - t * 0.85 + 0.9) * 0.32;
    return radius + fluteAmp * fluteWave;
  };

  // Sculpted continuous fluted Ficus religiosa trunk mesh
  const trunkHSegs = 28;
  const trunkRSegs = 40;
  const tPos: number[] = [];
  const tUv: number[] = [];
  const tIdx: number[] = [];
  for (let iy = 0; iy <= trunkHSegs; iy++) {
    const f = iy / trunkHSegs;
    const py = THREE.MathUtils.lerp(0.68, 4.40, f);
    const { center } = sampleTrunkCenterAtY(py);
    for (let ir = 0; ir <= trunkRSegs; ir++) {
      const u = ir / trunkRSegs;
      const a = u * Math.PI * 2;
      const r = sampleFlutedTrunkRadiusAt(py, a);
      tPos.push(center.x + Math.cos(a) * r, py, center.z + Math.sin(a) * r);
      tUv.push(u, f);
    }
  }
  const tStride = trunkRSegs + 1;
  for (let iy = 0; iy < trunkHSegs; iy++) {
    for (let ir = 0; ir < trunkRSegs; ir++) {
      const a = iy * tStride + ir;
      const b = a + 1;
      const c = (iy + 1) * tStride + ir + 1;
      const d = (iy + 1) * tStride + ir;
      tIdx.push(a, d, b, b, d, c);
    }
  }
  const trunkGeo = new THREE.BufferGeometry();
  trunkGeo.setAttribute('position', new THREE.Float32BufferAttribute(tPos, 3));
  trunkGeo.setAttribute('uv', new THREE.Float32BufferAttribute(tUv, 2));
  trunkGeo.setIndex(tIdx);
  trunkGeo.computeVertexNormals();
  const trunk = new THREE.Mesh(trunkGeo, barkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  bodhi.add(trunk);

  // Just 3 slender, asymmetrical clinging aerial root tendrils hugging the trunk bark cleanly
  const aerialSpecs: Array<{ startAngle: number; twist: number; startY: number; rootR: number }> = [
    { startAngle: 0.42, twist: 0.24, startY: 3.55, rootR: 0.028 },
    { startAngle: 2.52, twist: -0.20, startY: 3.78, rootR: 0.025 },
    { startAngle: 4.55, twist: 0.18, startY: 3.38, rootR: 0.026 },
  ];
  const sampleAerialRootAngleAtY = (spec: { startAngle: number; twist: number; startY: number }, py: number) => {
    const f = THREE.MathUtils.clamp((spec.startY - py) / (spec.startY - 0.72), 0, 1);
    return spec.startAngle + spec.twist * f;
  };
  const aerialMeshes: THREE.Mesh[] = [];
  for (const spec of aerialSpecs) {
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 7; k++) {
      const f = k / 7;
      const py = THREE.MathUtils.lerp(spec.startY, 0.72, f);
      const { center } = sampleTrunkCenterAtY(py);
      const a = sampleAerialRootAngleAtY(spec, py);
      const barkR = sampleFlutedTrunkRadiusAt(py, a);
      const lowFlare = f > 0.78 ? Math.pow((f - 0.78) / 0.22, 1.5) * 0.24 : 0;
      const r = barkR + spec.rootR * 0.45 + lowFlare;
      pts.push(new THREE.Vector3(center.x + Math.cos(a) * r, py, center.z + Math.sin(a) * r));
    }
    const ac = new THREE.CatmullRomCurve3(pts);
    const am = new THREE.Mesh(
      createTaperedLimbGeometry(ac, (t) => THREE.MathUtils.lerp(spec.rootR * 0.65, spec.rootR * 1.25, t), 16, 7),
      barkMat,
    );
    am.castShadow = true;
    am.receiveShadow = true;
    bodhi.add(am);
    aerialMeshes.push(am);
  }

  // Exact exterior bark + clinging-root envelope at (y, angle) so every sacred string wraps strictly OUTSIDE
  const sampleOuterTrunkEnvelopeAt = (targetY: number, angle: number): number => {
    let r = sampleFlutedTrunkRadiusAt(targetY, angle);
    for (const spec of aerialSpecs) {
      if (targetY > spec.startY) continue;
      const ra = sampleAerialRootAngleAtY(spec, targetY);
      const dAng = Math.abs(Math.atan2(Math.sin(angle - ra), Math.cos(angle - ra)));
      const angularSpan = 0.22;
      if (dAng < angularSpan) {
        const tent = Math.cos((dAng / angularSpan) * (Math.PI * 0.5));
        const f = THREE.MathUtils.clamp((spec.startY - targetY) / (spec.startY - 0.72), 0, 1);
        const rootProfileR = THREE.MathUtils.lerp(spec.rootR * 0.65, spec.rootR * 1.25, f);
        r = Math.max(r, r + tent * (spec.rootR * 0.52 + rootProfileR));
      }
    }
    return r;
  };

  // =========================================================================
  // MULTI-TURN WOUND SACRED COTTON THREADS (RAKSHA SUTRA / MAULI) — STRICTLY EXTERIOR
  // =========================================================================
  const threadTex = createSacredThreadWrapTextures();
  if (threadTex.map) threadTex.map.dispose();
  if (threadTex.normalMap) threadTex.normalMap.dispose();
  const threadStrandMats = [
    new THREE.MeshStandardMaterial({ color: 0xef6c12, roughness: 0.84, metalness: 0.0 }),
    new THREE.MeshStandardMaterial({ color: 0xf4981c, roughness: 0.82, metalness: 0.0 }),
    new THREE.MeshStandardMaterial({ color: 0xf7c334, roughness: 0.80, metalness: 0.02 }),
    new THREE.MeshStandardMaterial({ color: 0xd03814, roughness: 0.85, metalness: 0.0 }),
  ];

  // 58 individual overlapping 3D cotton cords wound cleanly around the OUTSIDE of the trunk & clinging roots
  const strandPartsByMat: THREE.BufferGeometry[][] = threadStrandMats.map(() => []);
  const cordCount = 58;
  for (let si = 0; si < cordCount; si++) {
    const layer = si % 3;
    const frac = Math.floor(si / 3) / Math.ceil(cordCount / 3);
    const yBase = THREE.MathUtils.lerp(1.56, 2.24, frac) + (layer - 1) * 0.011;
    const tiltAmp = ((si % 5) - 2) * 0.018 + (layer === 2 ? 0.014 : 0);
    const phase = si * 1.23;
    const cordRadius = 0.0072 + (si % 3) * 0.0018;
    const layerRadialLift = 0.008 + layer * 0.011 + (frac > 0.2 && frac < 0.8 ? 0.008 : 0.0);
    const pts: THREE.Vector3[] = [];
    const segs = 36;
    for (let k = 0; k <= segs; k++) {
      const a = (k / segs) * Math.PI * 2;
      const py = yBase + Math.sin(a * 1.0 + phase) * tiltAmp + Math.cos(a * 2.0 + phase * 0.5) * 0.006;
      const { center } = sampleTrunkCenterAtY(py);
      const outerR = sampleOuterTrunkEnvelopeAt(py, a);
      const r = outerR + cordRadius + layerRadialLift;
      pts.push(new THREE.Vector3(center.x + Math.cos(a) * r, py, center.z + Math.sin(a) * r));
    }
    const cCurve = new THREE.CatmullRomCurve3(pts, true);
    const tube = new THREE.TubeGeometry(cCurve, 48, cordRadius, 6, true);
    const nonIdx = tube.index ? tube.toNonIndexed() : tube;
    strandPartsByMat[si % threadStrandMats.length].push(nonIdx);
    if (nonIdx !== tube) tube.dispose();
  }

  // 3 cinched hand-tied exterior side knots + bundled hanging frayed thread tassels draping cleanly outside the trunk
  const knotAngles = [0.78, 2.85, -1.35];
  for (let ki = 0; ki < knotAngles.length; ki++) {
    const ka = knotAngles[ki];
    const ky = 1.84 + (ki % 2) * 0.12;
    const { center } = sampleTrunkCenterAtY(ky);
    const kr = sampleOuterTrunkEnvelopeAt(ky, ka) + 0.048;
    const kx = center.x + Math.cos(ka) * kr;
    const kz = center.z + Math.sin(ka) * kr;
    const loopPts = [
      new THREE.Vector3(kx + Math.sin(ka) * 0.024, ky + 0.052, kz - Math.cos(ka) * 0.024),
      new THREE.Vector3(kx + Math.cos(ka) * 0.032, ky + 0.014, kz + Math.sin(ka) * 0.032),
      new THREE.Vector3(kx - Math.sin(ka) * 0.022, ky - 0.050, kz + Math.cos(ka) * 0.022),
      new THREE.Vector3(kx - Math.cos(ka) * 0.014, ky, kz - Math.sin(ka) * 0.014),
    ];
    const loopGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loopPts, true), 16, 0.013, 6, true);
    strandPartsByMat[ki % threadStrandMats.length].push(loopGeo.index ? loopGeo.toNonIndexed() : loopGeo);

    for (let ti = 0; ti < 4; ti++) {
      const tAng = ka + (ti - 1.5) * 0.045;
      const dropLen = 0.30 + (ti % 3) * 0.14;
      const midY = ky - dropLen * 0.45;
      const endY = ky - dropLen;
      const midR = Math.max(kr + 0.016, sampleOuterTrunkEnvelopeAt(midY, tAng) + 0.032);
      const endR = Math.max(midR + 0.022, sampleOuterTrunkEnvelopeAt(endY, tAng) + 0.042);
      const midC = sampleTrunkCenterAtY(midY).center;
      const endC = sampleTrunkCenterAtY(endY).center;
      const tCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(kx, ky - 0.02, kz),
        new THREE.Vector3(midC.x + Math.cos(tAng) * midR, midY, midC.z + Math.sin(tAng) * midR),
        new THREE.Vector3(
          endC.x + Math.cos(tAng + 0.05 * (ti % 2 === 0 ? 1 : -1)) * endR,
          endY,
          endC.z + Math.sin(tAng + 0.05 * (ti % 2 === 0 ? 1 : -1)) * endR,
        ),
      ]);
      const tTube = new THREE.TubeGeometry(tCurve, 10, 0.0082, 5, false);
      strandPartsByMat[(ki + ti) % threadStrandMats.length].push(tTube.index ? tTube.toNonIndexed() : tTube);
    }
  }

  for (let mi = 0; mi < threadStrandMats.length; mi++) {
    const parts = strandPartsByMat[mi];
    if (parts.length === 0) continue;
    const mergedStrands = mergeGeometries(parts, false);
    parts.forEach((p) => p.dispose());
    if (mergedStrands) {
      const m = new THREE.Mesh(mergedStrands, threadStrandMats[mi]);
      m.castShadow = true;
      m.userData.isSacredThreadBundle = true;
      bodhi.add(m);
    }
  }

  const diyo = createDetailedBrassSukundaDiyo(goldMat, bronzeMat, flameMat, 0.75, true);
  diyo.position.set(1.18, 0.74, 1.65);
  bodhi.add(diyo);

  // 7 asymmetrical base buttress roots flaring cleanly BELOW the wrapped strings into the soil bed
  for (let r = 0; r < 7; r++) {
    const a = (r / 7) * Math.PI * 2 + 0.22 + (r % 2 === 0 ? 0.08 : -0.06);
    const startH = 1.18 + (r % 3) * 0.08;
    const reach = 1.32 + (r % 3) * 0.14;
    const rc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.30, startH, Math.sin(a) * 0.30),
      new THREE.Vector3(Math.cos(a + 0.07) * (reach * 0.52), 0.92, Math.sin(a + 0.07) * (reach * 0.52)),
      new THREE.Vector3(Math.cos(a - 0.04) * reach, 0.73, Math.sin(a - 0.04) * reach),
    ]);
    const rm = new THREE.Mesh(
      createTaperedLimbGeometry(rc, (t) => THREE.MathUtils.lerp(0.145, 0.040, t), 12, 8),
      barkMat,
    );
    rm.castShadow = true;
    rm.receiveShadow = true;
    bodhi.add(rm);

    if (r % 2 === 0 && r < 6) {
      const midPt = rc.getPoint(0.54);
      const forkAng = a + (r % 4 === 0 ? 0.36 : -0.34);
      const fc = new THREE.CatmullRomCurve3([
        midPt,
        new THREE.Vector3(midPt.x + Math.cos(forkAng) * 0.44, 0.79, midPt.z + Math.sin(forkAng) * 0.44),
        new THREE.Vector3(midPt.x + Math.cos(forkAng) * 0.78, 0.73, midPt.z + Math.sin(forkAng) * 0.78),
      ]);
      const fm = new THREE.Mesh(
        createTaperedLimbGeometry(fc, (t) => THREE.MathUtils.lerp(0.078, 0.024, t), 8, 6),
        barkMat,
      );
      fm.castShadow = true;
      bodhi.add(fm);
    }
  }

  // Primary, central apical, secondary & tertiary branches forming a broad sacred Ficus canopy dome
  const branchEndpoints: THREE.Vector3[] = [];
  const flagAnchors: THREE.Vector3[] = [];
  const bellMounts: THREE.Vector3[] = [];

  const apicalCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.03, 4.18, 0.02),
    new THREE.Vector3(-0.04, 5.20, 0.05),
    new THREE.Vector3(0.05, 6.25, -0.02),
  ]);
  const apicalMesh = new THREE.Mesh(
    createTaperedLimbGeometry(apicalCurve, (t) => THREE.MathUtils.lerp(0.24, 0.070, t), 12, 9),
    barkMat,
  );
  apicalMesh.castShadow = true;
  bodhi.add(apicalMesh);
  for (let up = 0; up < 5; up++) {
    const ua = (up / 5) * Math.PI * 2 + 0.55;
    const uOrigin = apicalCurve.getPoint(0.42 + (up % 2) * 0.25);
    const uc = new THREE.CatmullRomCurve3([
      uOrigin,
      new THREE.Vector3(uOrigin.x + Math.cos(ua) * 0.92, uOrigin.y + 0.48, uOrigin.z + Math.sin(ua) * 0.92),
      new THREE.Vector3(uOrigin.x + Math.cos(ua) * 1.72, uOrigin.y + 0.76, uOrigin.z + Math.sin(ua) * 1.72),
    ]);
    const um = new THREE.Mesh(
      createTaperedLimbGeometry(uc, (t) => THREE.MathUtils.lerp(0.11, 0.026, t), 10, 7),
      barkMat,
    );
    um.castShadow = true;
    bodhi.add(um);
    branchEndpoints.push(uc.getPoint(0.42), uc.getPoint(0.72), uc.getPoint(1.0));
  }

  for (let b = 0; b < 7; b++) {
    const a = (b / 7) * Math.PI * 2 + 0.28;
    const reach = 3.05 + (b % 2) * 0.52;
    const topY = 5.38 + (b % 3) * 0.44;
    const bc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.03, 3.60 + (b % 2) * 0.22, 0.02),
      new THREE.Vector3(Math.cos(a) * reach * 0.52, 4.55, Math.sin(a) * reach * 0.52),
      new THREE.Vector3(Math.cos(a) * reach, topY, Math.sin(a) * reach),
    ]);
    const bm = new THREE.Mesh(
      createTaperedLimbGeometry(bc, (t) => THREE.MathUtils.lerp(0.22, 0.052, t), 14, 9),
      barkMat,
    );
    bm.castShadow = true;
    bodhi.add(bm);

    const midPt = bc.getPoint(0.54);
    const tipPt = bc.getPoint(1.0);
    branchEndpoints.push(bc.getPoint(0.45), midPt, bc.getPoint(0.78), tipPt);
    if (b < 6) flagAnchors.push(bc.getPoint(0.60));
    if (b % 2 === 0) bellMounts.push(bc.getPoint(0.74));

    for (const side of [-1, 1]) {
      const sa = a + side * 0.42;
      const twigReach = reach * 0.60;
      const sc = new THREE.CatmullRomCurve3([
        midPt,
        new THREE.Vector3(
          midPt.x + Math.cos(sa) * twigReach * 0.55,
          midPt.y + 0.50,
          midPt.z + Math.sin(sa) * twigReach * 0.55,
        ),
        new THREE.Vector3(
          midPt.x + Math.cos(sa) * twigReach,
          midPt.y + 0.88 + (b % 2) * 0.24,
          midPt.z + Math.sin(sa) * twigReach,
        ),
      ]);
      const tm = new THREE.Mesh(
        createTaperedLimbGeometry(sc, (t) => THREE.MathUtils.lerp(0.105, 0.026, t), 10, 7),
        barkMat,
      );
      tm.castShadow = true;
      bodhi.add(tm);
      const secMid = sc.getPoint(0.52);
      const secTip = sc.getPoint(1.0);
      branchEndpoints.push(secMid, sc.getPoint(0.78), secTip);

      const ta = sa + side * 0.34;
      const tc = new THREE.CatmullRomCurve3([
        secMid,
        new THREE.Vector3(
          secMid.x + Math.cos(ta) * 0.58,
          secMid.y + 0.36,
          secMid.z + Math.sin(ta) * 0.58,
        ),
        new THREE.Vector3(
          secMid.x + Math.cos(ta) * 1.05,
          secMid.y + 0.58,
          secMid.z + Math.sin(ta) * 1.05,
        ),
      ]);
      const ttm = new THREE.Mesh(
        createTaperedLimbGeometry(tc, (t) => THREE.MathUtils.lerp(0.052, 0.016, t), 8, 6),
        barkMat,
      );
      ttm.castShadow = true;
      bodhi.add(ttm);
      branchEndpoints.push(tc.getPoint(0.55), tc.getPoint(1.0));
    }
  }

  // Hanging miniature brass offering bells & crimson cords suspended gently beneath outer boughs
  const bellCapGeo = new THREE.ConeGeometry(0.068, 0.11, 10, 1, true);
  const bellCordGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.34, 5);
  const bellClapperGeo = new THREE.SphereGeometry(0.018, 6, 6);
  for (const bmPt of bellMounts) {
    const cord = new THREE.Mesh(bellCordGeo, threadStrandMats[3]);
    cord.position.set(bmPt.x, bmPt.y - 0.17, bmPt.z);
    const bellBody = new THREE.Mesh(bellCapGeo, goldMat);
    bellBody.position.set(bmPt.x, bmPt.y - 0.36, bmPt.z);
    const clapper = new THREE.Mesh(bellClapperGeo, bronzeMat);
    clapper.position.set(bmPt.x, bmPt.y - 0.42, bmPt.z);
    bodhi.add(cord, bellBody, clapper);
  }

  let pipalClusterMap: THREE.CanvasTexture | null = null;
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, 512, 512);
      const leaves: Array<[number, number, number, number, string]> = [
        [256, 176, 0.0, 0.72, '#d5ecc0'],
        [184, 212, -0.64, 0.66, '#b7da96'],
        [328, 212, 0.64, 0.66, '#c1e1a0'],
        [142, 294, -0.95, 0.62, '#9fc77d'],
        [370, 294, 0.95, 0.62, '#a8ce86'],
        [214, 118, -0.35, 0.58, '#e3f4d0'],
        [298, 118, 0.35, 0.58, '#d9eeca'],
        [256, 266, 0.14, 0.68, '#b0d58e'],
        [194, 344, -0.45, 0.60, '#9ac178'],
        [318, 344, 0.45, 0.60, '#a2c980'],
        [256, 368, -0.08, 0.58, '#95bc73'],
        [128, 178, -0.82, 0.54, '#cbe6ad'],
        [384, 178, 0.82, 0.54, '#c7e3aa'],
        [256, 86, 0.06, 0.52, '#e8f7d6'],
      ];
      ctx.strokeStyle = '#5c4e38';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(256, 470);
      ctx.lineTo(256, 170);
      ctx.moveTo(256, 330);
      ctx.lineTo(150, 220);
      ctx.moveTo(256, 330);
      ctx.lineTo(362, 220);
      ctx.stroke();

      for (const [lx, ly, rot, sc, fill] of leaves) {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rot);
        ctx.scale(sc, sc);
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.moveTo(0, -68);
        ctx.bezierCurveTo(10, -40, 44, -22, 42, 12);
        ctx.bezierCurveTo(40, 40, 16, 48, 0, 34);
        ctx.bezierCurveTo(-16, 48, -40, 40, -42, 12);
        ctx.bezierCurveTo(-44, -22, -10, -40, 0, -68);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(244, 250, 224, 0.58)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(0, 32);
        ctx.lineTo(0, -62);
        for (const vy of [-24, -4, 14]) {
          ctx.moveTo(0, vy);
          ctx.quadraticCurveTo(16, vy - 6, 28, vy - 14);
          ctx.moveTo(0, vy);
          ctx.quadraticCurveTo(-16, vy - 6, -28, vy - 14);
        }
        ctx.stroke();
        ctx.restore();
      }
      pipalClusterMap = new THREE.CanvasTexture(c);
      pipalClusterMap.colorSpace = THREE.SRGBColorSpace;
      pipalClusterMap.needsUpdate = true;
    }
  }

  const cardA = new THREE.PlaneGeometry(0.56, 0.62, 2, 2);
  const posA = cardA.attributes.position;
  for (let vi = 0; vi < posA.count; vi++) {
    const px = posA.getX(vi);
    const py = posA.getY(vi);
    posA.setZ(vi, -0.09 * (px * px + py * py));
  }
  cardA.computeVertexNormals();
  const cardB = cardA.clone();
  cardB.rotateY(Math.PI * 0.48);
  cardB.rotateX(0.24);
  const sprigGeo = mergeGeometries([cardA, cardB], false)!;
  cardA.dispose();
  cardB.dispose();

  const bodhiWindUniforms = {
    uBodhiTime: { value: 0 },
    uBodhiWind: { value: 0.45 },
  };
  const sprigMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: pipalClusterMap ?? undefined,
    alphaTest: pipalClusterMap ? 0.36 : 0,
    side: THREE.DoubleSide,
    roughness: 0.62,
    metalness: 0.02,
  });
  sprigMat.customProgramCacheKey = () => 'bodhi-pipal-foliage-v1';
  sprigMat.onBeforeCompile = (shader) => {
    shader.uniforms.uBodhiTime = bodhiWindUniforms.uBodhiTime;
    shader.uniforms.uBodhiWind = bodhiWindUniforms.uBodhiWind;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uBodhiTime;
         uniform float uBodhiWind;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vec4 bOrig = vec4(0.0, 0.0, 0.0, 1.0);
         #ifdef USE_INSTANCING
           bOrig = instanceMatrix * bOrig;
         #endif
         float bPhase = bOrig.x * 1.3 + bOrig.z * 1.1 + bOrig.y * 0.7;
         float bSway = sin(uBodhiTime * 2.1 + bPhase) * (0.045 + uBodhiWind * 0.085);
         transformed.x += bSway * (0.5 + position.y);
         transformed.z += cos(uBodhiTime * 1.7 + bPhase * 0.8) * (0.032 + uBodhiWind * 0.055);`,
      );
  };

  const leafPalette = [0x4c8339, 0x5c9443, 0x3b6c2c, 0x6ba24a, 0x7cb052, 0x89ba55];
  const leafCount = 2200;
  const leafInst = new THREE.InstancedMesh(sprigGeo, sprigMat, leafCount);
  leafInst.castShadow = true;
  leafInst.receiveShadow = true;
  leafInst.userData.nonCollidable = true;
  for (let i = 0; i < leafCount; i++) {
    const center = branchEndpoints[i % branchEndpoints.length];
    const ga = i * 2.39996323;
    const rad = Math.sqrt(((i * 19) % 100) / 100) * 0.58;
    const hVar = (((i * 37) % 100) / 100) * 0.68 - 0.24;
    _v3.set(
      center.x + Math.cos(ga) * rad,
      Math.max(4.02, center.y + hVar),
      center.z + Math.sin(ga) * rad,
    );
    _q.setFromEuler(_e.set(((i * 7) % 10) * 0.12 - 0.55, ga, ((i * 11) % 10) * 0.10 - 0.45));
    _s.setScalar(0.76 + ((i * 13) % 10) * 0.048);
    _m4.compose(_v3, _q, _s);
    leafInst.setMatrixAt(i, _m4);
    _colorTmp.setHex(leafPalette[i % leafPalette.length]);
    leafInst.setColorAt(i, _colorTmp);
  }
  leafInst.instanceMatrix.needsUpdate = true;
  if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
  leafInst.computeBoundingSphere();
  bodhi.add(leafInst);
  bodhi.userData.cameraOccluderMeshes = [tier1, tier2, soil, trunkCore, trunk, ...aerialMeshes];

  // Drifting golden-green falling Bodhi leaves circling down around the Chautara
  const fallingCount = 72;
  const fPos = new Float32Array(fallingCount * 3);
  const fSeed = new Float32Array(fallingCount);
  for (let i = 0; i < fallingCount; i++) {
    const a = i * 2.39996323;
    const r = 1.2 + ((i * 29) % 100) / 100 * 4.4;
    fPos[i * 3] = Math.cos(a) * r;
    fPos[i * 3 + 1] = 0.6 + ((i * 41) % 100) / 100 * 5.2;
    fPos[i * 3 + 2] = Math.sin(a) * r;
    fSeed[i] = ((i * 17) % 100) / 100 * 6.2831;
  }
  const fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  fGeo.setAttribute('aSeed', new THREE.BufferAttribute(fSeed, 1));
  const fMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: bodhiWindUniforms.uBodhiTime,
      uWind: bodhiWindUniforms.uBodhiWind,
    },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute float aSeed;
      uniform float uTime;
      uniform float uWind;
      varying float vAlpha;
      varying float vSpin;
      void main() {
        vec3 p = position;
        float cycle = mod(p.y - uTime * (0.28 + uWind * 0.16) + aSeed, 5.2);
        p.y = 0.55 + cycle;
        float sway = 0.45 + uWind * 0.75;
        p.x += sin(uTime * 1.15 + aSeed * 2.0 + cycle * 1.4) * sway;
        p.z += cos(uTime * 0.95 + aSeed * 1.7 + cycle * 1.2) * sway;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(32.0 / max(1.4, -mv.z), 3.0, 11.0);
        vAlpha = smoothstep(0.55, 1.35, p.y) * (1.0 - smoothstep(4.9, 5.75, p.y));
        vSpin = uTime * 2.2 + aSeed;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying float vAlpha;
      varying float vSpin;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float c = cos(vSpin);
        float s = sin(vSpin);
        vec2 ruv = vec2(uv.x * c - uv.y * s, uv.x * s + uv.y * c);
        float heart = length(vec2(ruv.x * 1.35, ruv.y - abs(ruv.x) * 0.38));
        if (heart > 0.34) discard;
        vec3 col = mix(vec3(0.46, 0.72, 0.24), vec3(0.84, 0.76, 0.24), 0.4 + 0.4 * sin(vSpin));
        gl_FragColor = vec4(col, vAlpha * 0.88);
      }
    `,
  });
  const fallingLeaves = new THREE.Points(fGeo, fMat);
  fallingLeaves.name = 'BodhiFallingLeaves';
  fallingLeaves.frustumCulled = false;
  fallingLeaves.userData.noMerge = true;
  fallingLeaves.userData.nonCollidable = true;
  fallingLeaves.userData.onEnvironmentUpdate = (env: { elapsed: number; windSpeed: number }) => {
    bodhiWindUniforms.uBodhiTime.value = env.elapsed;
    bodhiWindUniforms.uBodhiWind.value = Math.min(1, Math.max(0.15, env.windSpeed * 0.28));
  };
  bodhi.add(fallingLeaves);
  bodhi.userData.animatedLeaves = fallingLeaves;

  // 6 carved stone & bronze perimeter bollards rotated +PI/6 so East entrance corridor opens symmetrically between posts
  const canopyRadius = 3.08;
  const canopyPosts: THREE.Vector3[] = [];
  const bodhiBollardCoords: Array<[number, number]> = [];
  for (let p = 0; p < 6; p++) {
    const angle = (p / 6) * Math.PI * 2 + Math.PI / 6;
    const bx = Math.cos(angle) * canopyRadius;
    const bz = Math.sin(angle) * canopyRadius;
    bodhiBollardCoords.push([bx, bz]);
    canopyPosts.push(new THREE.Vector3(bx, 1.40, bz));
  }
  const bodhiBollards = buildDetailedLumbiniBollards(bodhiBollardCoords, {
    baseY: 0.02,
    heightScale: 1.56,
    radiusScale: 0.85,
    bronzeMat,
    giltMat: goldMat,
  });
  bodhi.add(bodhiBollards);
  for (let p = 0; p < canopyPosts.length; p++) {
    const anchor = flagAnchors[p] ?? new THREE.Vector3(0, 4.6, 0);
    const radialLine = createWavingPrayerFlagGarland(anchor, canopyPosts[p], {
      flagCount: 5,
      flagWidth: 0.26,
      flagHeight: 0.34,
      sag: 0.24,
    });
    radialLine.group.userData.nonCollidable = true;
    bodhi.add(radialLine.group);

    const nextPost = canopyPosts[(p + 1) % canopyPosts.length];
    const ringLine = createWavingPrayerFlagGarland(canopyPosts[p], nextPost, {
      flagCount: 5,
      flagWidth: 0.26,
      flagHeight: 0.34,
      sag: 0.22,
    });
    ringLine.group.userData.nonCollidable = true;
    bodhi.add(ringLine.group);
  }

  const diyoLight = new THREE.PointLight(0xffb454, 1.85, 14, 1.5);
  diyoLight.position.set(1.18, 1.5, 1.65);
  diyoLight.userData = {
    flickerPhase: 1.7,
    flickerAmp: 0.14,
    intensityScale: 0.88,
    warmFlicker: true,
  };
  bodhi.add(diyoLight);
  bodhi.userData.diyoLight = diyoLight;

  return bodhi;
}

/**
 * Builds the Eternal Peace Flame (Shanti Deep) monument with 3-tier carved stone lotus terrace,
 * embossed bronze torch cauldron, ember coal pit, and animated volumetric multi-tongue flame shader.
 */
export function buildEternalPeaceFlame(
  chunarStoneMat: THREE.Material,
  marbleWalkMat: THREE.Material,
  warmBronzeMat: THREE.Material,
  giltGoldMat: THREE.Material,
  _flameGlowMat: THREE.Material,
): { group: THREE.Group; flameNode: THREE.Object3D; light: THREE.PointLight } {
  const g = new THREE.Group();

  // 1. Stepped octagonal stone & marble lotus terrace
  const b1 = new THREE.Mesh(new THREE.CylinderGeometry(2.02, 2.18, 0.28, 8), chunarStoneMat);
  b1.position.y = 0.14;
  b1.castShadow = true;
  b1.receiveShadow = true;
  const b2 = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.68, 0.34, 8), marbleWalkMat);
  b2.position.y = 0.45;
  b2.castShadow = true;
  b2.receiveShadow = true;
  const b3 = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.18, 0.22, 8), chunarStoneMat);
  b3.position.y = 0.72;
  b3.castShadow = true;
  g.add(b1, b2, b3);

  // Corner stone guardrail piers & lotus finials around terrace
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const px = Math.cos(a) * 1.82;
    const pz = Math.sin(a) * 1.82;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.44, 0.18), chunarStoneMat);
    post.position.set(px, 0.48, pz);
    post.rotation.y = -a;
    post.castShadow = true;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), giltGoldMat);
    cap.position.set(px, 0.74, pz);
    g.add(post, cap);
  }

  // 2. Sculpted fluted bronze baluster pedestal + embossed lotus cauldron bowl
  const pedPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.76, 0.0),
    new THREE.Vector2(0.68, 0.10),
    new THREE.Vector2(0.52, 0.26),
    new THREE.Vector2(0.36, 0.48),
    new THREE.Vector2(0.46, 0.64),
    new THREE.Vector2(0.34, 0.78),
    new THREE.Vector2(0.42, 0.92),
  ];
  const ped = new THREE.Mesh(new THREE.LatheGeometry(pedPts, 24), warmBronzeMat);
  ped.position.y = 0.82;
  ped.castShadow = true;

  const bowlPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.44, 0.02),
    new THREE.Vector2(0.76, 0.16),
    new THREE.Vector2(0.92, 0.34),
    new THREE.Vector2(0.96, 0.44),
    new THREE.Vector2(0.84, 0.46),
    new THREE.Vector2(0.72, 0.26),
    new THREE.Vector2(0.0, 0.18),
  ];
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 28), warmBronzeMat);
  bowl.position.y = 1.70;
  bowl.castShadow = true;

  // Gilded beaded rim & 4 scrolled cauldron handles
  const rimCollar = new THREE.Mesh(new THREE.TorusGeometry(0.90, 0.048, 10, 28), giltGoldMat);
  rimCollar.rotation.x = Math.PI / 2;
  rimCollar.position.y = 2.13;
  const neckCollar = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.036, 8, 24), giltGoldMat);
  neckCollar.rotation.x = Math.PI / 2;
  neckCollar.position.y = 1.72;
  g.add(ped, bowl, rimCollar, neckCollar);

  for (let h = 0; h < 4; h++) {
    const ha = (h / 4) * Math.PI * 2 + Math.PI / 4;
    const hRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.024, 8, 16), giltGoldMat);
    hRing.position.set(Math.cos(ha) * 0.94, 1.96, Math.sin(ha) * 0.94);
    hRing.rotation.y = -ha + Math.PI / 2;
    g.add(hRing);
  }

  // Embossed lotus petal relief ring cupping the bronze cauldron belly
  const cauldronPetalGeo = createRoundedSpoonLotusPetalGeo(0.24, 0.42, 0.055);
  const petalInst = new THREE.InstancedMesh(cauldronPetalGeo, giltGoldMat, 14);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    _v3.set(Math.sin(a) * 0.68, 1.74, Math.cos(a) * 0.68);
    _q.setFromEuler(_e.set(0.48, a, 0));
    _s.set(1.0, 1.0, 1.0);
    _m4.compose(_v3, _q, _s);
    petalInst.setMatrixAt(i, _m4);
  }
  petalInst.instanceMatrix.needsUpdate = true;
  petalInst.computeBoundingSphere();
  g.add(petalInst);

  // Dark basalt ash & glowing ember coal bed inside bowl
  const coalBed = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.42),
    new THREE.MeshStandardMaterial({ color: 0x261a14, roughness: 0.94 }),
  );
  coalBed.scale.set(1.0, 0.32, 1.0);
  coalBed.position.y = 1.88;
  g.add(coalBed);

  const emberGeo = new THREE.DodecahedronGeometry(0.085, 0);
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0x5c1806,
    emissive: 0xff5a16,
    emissiveIntensity: 1.9,
    roughness: 0.75,
  });
  const emberInst = new THREE.InstancedMesh(emberGeo, emberMat, 14);
  for (let e = 0; e < 14; e++) {
    const a = e * 2.39996;
    const r = e === 0 ? 0 : 0.14 + Math.sqrt(e / 14) * 0.40;
    _v3.set(Math.cos(a) * r, 1.96 + (1 - r) * 0.08, Math.sin(a) * r);
    _q.setFromEuler(_e.set(e * 0.4, a, e * 0.3));
    _s.set(1.2, 0.65, 1.0);
    _m4.compose(_v3, _q, _s);
    emberInst.setMatrixAt(e, _m4);
  }
  emberInst.instanceMatrix.needsUpdate = true;
  emberInst.computeBoundingSphere();
  g.add(emberInst);

  // 3. Realistic animated volumetric multi-tongue Peace Flame GLSL shader + rising sparks
  const flameTime = { value: 0 };
  const flameShaderMat = new THREE.ShaderMaterial({
    uniforms: { uTime: flameTime },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying float vEdge;
      void main() {
        vUv = uv;
        vec3 p = position;
        float h = uv.y;
        float sway = sin(uTime * 5.2 + h * 5.8 + position.x * 4.0) * 0.11 * h * h;
        float swayZ = cos(uTime * 4.4 + h * 4.9 + position.z * 4.0) * 0.09 * h * h;
        p.x += sway;
        p.z += swayZ;
        vEdge = abs(uv.x * 2.0 - 1.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying float vEdge;
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        float h = vUv.y;
        float n1 = vnoise(vec2(vUv.x * 5.5, h * 4.5 - uTime * 3.8));
        float n2 = vnoise(vec2(vUv.x * 11.0 + 3.1, h * 9.0 - uTime * 6.2));
        float turb = n1 * 0.65 + n2 * 0.35;
        float taper = mix(0.95, 0.08, pow(h, 0.72));
        float mask = smoothstep(taper, taper * 0.25, vEdge + (turb - 0.5) * 0.42);
        float tipMask = smoothstep(0.0, 0.12, h) * (1.0 - smoothstep(0.45, 1.0, h + turb * 0.32));
        float alpha = mask * tipMask * 0.78;
        if (alpha < 0.015) discard;
        vec3 outerOrange = vec3(1.0, 0.32, 0.04);
        vec3 midAmber = vec3(1.0, 0.74, 0.16);
        vec3 coreWhite = vec3(1.0, 0.96, 0.80);
        vec3 col = mix(outerOrange, midAmber, smoothstep(0.0, 0.55, 1.0 - vEdge));
        col = mix(col, coreWhite, smoothstep(0.35, 0.92, (1.0 - h) * (1.0 - vEdge)));
        gl_FragColor = vec4(col * 1.35, alpha);
      }
    `,
  });

  const flameNode = new THREE.Group();
  flameNode.position.y = 1.98;
  flameNode.userData.nonCollidable = true;
  flameNode.userData.noMerge = true;

  // Crossed tapered flame ribbon sheets for full 360-degree volumetric fire silhouette
  for (let i = 0; i < 4; i++) {
    const sheetGeo = new THREE.PlaneGeometry(0.84 - (i % 2) * 0.18, 1.35 - (i % 2) * 0.16, 4, 10);
    sheetGeo.translate(0, (1.35 - (i % 2) * 0.16) * 0.5, 0);
    const sheet = new THREE.Mesh(sheetGeo, flameShaderMat);
    sheet.rotation.y = (i / 4) * Math.PI;
    flameNode.add(sheet);
  }

  // Rising golden embers around flame
  const sparkCount = 24;
  const spPos = new Float32Array(sparkCount * 3);
  const spSeed = new Float32Array(sparkCount);
  for (let i = 0; i < sparkCount; i++) {
    const a = i * 2.39996;
    const r = 0.08 + ((i * 19) % 100) / 100 * 0.28;
    spPos[i * 3] = Math.cos(a) * r;
    spPos[i * 3 + 1] = 0.1 + ((i * 31) % 100) / 100 * 1.4;
    spPos[i * 3 + 2] = Math.sin(a) * r;
    spSeed[i] = i * 0.73;
  }
  const spGeo = new THREE.BufferGeometry();
  spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
  spGeo.setAttribute('aSeed', new THREE.BufferAttribute(spSeed, 1));
  const spMat = new THREE.ShaderMaterial({
    uniforms: { uTime: flameTime },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute float aSeed;
      uniform float uTime;
      varying float vAlpha;
      void main() {
        float life = fract(aSeed * 0.37 + uTime * 0.62);
        vec3 p = position;
        p.y = life * 1.75;
        p.x += sin(life * 7.0 + uTime * 2.4 + aSeed) * 0.14;
        p.z += cos(life * 6.0 + uTime * 2.1 + aSeed) * 0.14;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(14.0 / max(1.2, -mv.z), 2.0, 6.0);
        vAlpha = smoothstep(0.0, 0.18, life) * (1.0 - smoothstep(0.55, 1.0, life));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying float vAlpha;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c);
        if (d > 0.5) discard;
        gl_FragColor = vec4(1.0, 0.78, 0.25, (1.0 - d * 2.0) * vAlpha * 0.9);
      }
    `,
  });
  const sparks = new THREE.Points(spGeo, spMat);
  sparks.userData.nonCollidable = true;
  flameNode.add(sparks);

  flameNode.userData.noMerge = true;
  flameNode.userData.onFlickerUpdate = (elapsed: number) => {
    flameTime.value = elapsed;
    const pulse = 1 + Math.sin(elapsed * 6.4) * 0.05 + Math.cos(elapsed * 10.2) * 0.03;
    flameNode.scale.set(1, pulse, 1);
  };

  const light = new THREE.PointLight(0xffa43c, 2.35, 19, 1.45);
  light.position.set(0, 2.85, 0);

  g.add(flameNode, light);
  return { group: g, flameNode, light };
}

/**
 * Builds a carved Maurya weathered brick archaeological stupa/monastery ruin base
 * (matching excavated ruins scattered across the Sacred Garden lawns around Maya Devi Temple).
 */
export function buildExcavatedBrickRuin(
  brickMat: THREE.Material,
  w: number,
  h: number,
  d: number,
  extra?: {
    stoneMat?: THREE.Material;
    bronzeMat?: THREE.Material;
    flameMat?: THREE.Material;
    variantIndex?: number;
  },
): THREE.Group {
  const craftMats = getLumbiniGardenCraftMaterials();
  return buildDetailedExcavatedBrickRuin(
    brickMat,
    extra?.stoneMat ?? craftMats.weatheredSandstoneMat,
    extra?.bronzeMat ?? craftMats.giltBrassMat,
    extra?.flameMat ?? craftMats.giltBrassMat,
    w,
    h,
    d,
    extra?.variantIndex ?? 0,
  );
}

/**
 * Builds a carved Chunar sandstone Dharmachakra Torana ceremonial entrance archway.
 */
export function buildToranaGate(
  stoneMat: THREE.Material,
  brickMat: THREE.Material,
  goldMat: THREE.Material,
  bronzeMat: THREE.Material,
): THREE.Group {
  return buildMuseumToranaGate(stoneMat, brickMat, goldMat, bronzeMat);
}

/**
 * Builds an authentic, high-detail Nepali Chaitya-Dipa Pagoda Peace Lantern
 * combining dark carved basalt, pale speckled Himalayan granite, oxidized
 * copper-slate pagoda tiers, filigree bronze Jali, amber glass & inner Diyo flame.
 */
export function buildPeaceLantern(
  stoneMat: THREE.Material,
  bronzeMat: THREE.Material,
  glowMat: THREE.Material,
): THREE.Group {
  return buildDetailedPeaceLantern(stoneMat, bronzeMat, glowMat);
}

export interface SurroundingPondShoreBounds {
  inMinX: number;
  inMaxX: number;
  inMinZ: number;
  inMaxZ: number;
  outMinX: number;
  outMaxX: number;
  outMinZ: number;
  outMaxZ: number;
  chanWidth?: number;
}

/**
 * Computes seamless water shader shore-distance UVs [0.5, edgeParam] for any vertex (vx, vz)
 * across the rectangular surrounding pond annulus, eliminating straight-strip corner lines.
 */
export function computeSurroundingPondShoreUv(
  vx: number,
  vz: number,
  bounds: SurroundingPondShoreBounds,
): [number, number] {
  const dOut = Math.min(
    vx - bounds.outMinX,
    bounds.outMaxX - vx,
    vz - bounds.outMinZ,
    bounds.outMaxZ - vz,
  );
  const dxIn = Math.max(0, bounds.inMinX - vx, vx - bounds.inMaxX);
  const dzIn = Math.max(0, bounds.inMinZ - vz, vz - bounds.inMaxZ);
  const dIn = Math.hypot(dxIn, dzIn);
  const trueShoreDist = Math.max(0, Math.min(dOut, dIn));
  const chanWidth = Math.max(1.0, bounds.chanWidth ?? 5.4);
  const edgeParam = THREE.MathUtils.clamp(trueShoreDist / chanWidth, 0, 0.5);
  return [0.5, edgeParam];
}

function appendWaterChannelQuad(
  positions: number[],
  uvs: number[],
  indices: number[],
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  segX: number,
  segZ: number,
  bounds: SurroundingPondShoreBounds,
): void {
  // Reflector lies in local XY facing +Z; rotating X by -PI/2 maps (x, y, 0) -> (x, 0, -y)
  const baseVert = positions.length / 3;
  const y0 = -z1;
  const y1 = -z0;
  for (let iz = 0; iz <= segZ; iz++) {
    const v = iz / segZ;
    const vy = THREE.MathUtils.lerp(y0, y1, v);
    const vz = -vy;
    for (let ix = 0; ix <= segX; ix++) {
      const u = ix / segX;
      const vx = THREE.MathUtils.lerp(x0, x1, u);
      positions.push(vx, vy, 0);
      const [uvU, uvV] = computeSurroundingPondShoreUv(vx, vz, bounds);
      uvs.push(uvU, uvV);
    }
  }
  const stride = segX + 1;
  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = baseVert + iz * stride + ix;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }
}

function applyWorldScaledBoxUvs(
  geo: THREE.BoxGeometry,
  sx: number,
  sy: number,
  sz: number,
  tileH = 2.2,
  tileV = 1.2,
): void {
  const uvAttr = geo.getAttribute('uv');
  const normAttr = geo.getAttribute('normal');
  if (!uvAttr || !normAttr) return;
  for (let i = 0; i < uvAttr.count; i++) {
    const nx = Math.abs(normAttr.getX(i));
    const ny = Math.abs(normAttr.getY(i));
    const u = uvAttr.getX(i);
    const v = uvAttr.getY(i);
    if (ny > 0.5) {
      // Top / bottom horizontal cap: isotropic meters in X & Z
      uvAttr.setXY(i, (u * sx) / tileH, (v * sz) / tileH);
    } else if (nx > 0.5) {
      // East / West vertical face
      uvAttr.setXY(i, (u * sz) / tileH, (v * sy) / tileV);
    } else {
      // North / South vertical face
      uvAttr.setXY(i, (u * sx) / tileH, (v * sy) / tileV);
    }
  }
  uvAttr.needsUpdate = true;
}

/**
 * Builds the continuous reflective Sacred Garden Surrounding Pond moat framing Lumbini's
 * 88m x 96m inner complex: stepped terracotta & Chunar sandstone ghat retaining banks,
 * 4 arched pilgrim causeway bridges with carved balustrades, outer brick promenades,
 * stone abutment piers supporting cardinal lanterns, and sheltered lotus clusters.
 */
export function buildSacredGardenSurroundingPond(
  terracottaMat: THREE.Material,
  brickMat: THREE.Material,
  chunarMat: THREE.Material,
  goldMat: THREE.Material,
  bronzeMat: THREE.Material,
  isSoftwareGl = false,
): THREE.Group {
  const g = new THREE.Group();

  // Local extents relative to (-280, 0.25, 96)
  const inMinX = LUMBINI_SACRED_POND.innerMinX - LUMBINI_SACRED_POND.centerX; // -44.6
  const inMaxX = LUMBINI_SACRED_POND.innerMaxX - LUMBINI_SACRED_POND.centerX; // +44.6
  const inMinZ = LUMBINI_SACRED_POND.innerMinZ - LUMBINI_SACRED_POND.centerZ; // -44.6
  const inMaxZ = LUMBINI_SACRED_POND.innerMaxZ - LUMBINI_SACRED_POND.centerZ; // +52.6

  const outMinX = LUMBINI_SACRED_POND.outerMinX - LUMBINI_SACRED_POND.centerX; // -50.0
  const outMaxX = LUMBINI_SACRED_POND.outerMaxX - LUMBINI_SACRED_POND.centerX; // +50.0
  const outMinZ = LUMBINI_SACRED_POND.outerMinZ - LUMBINI_SACRED_POND.centerZ; // -52.0
  const outMaxZ = LUMBINI_SACRED_POND.outerMaxZ - LUMBINI_SACRED_POND.centerZ; // +60.0

  // 1. Solid underwater carved stone pond bed with Voronoi caustics beneath clear water
  const bedMat = new THREE.MeshStandardMaterial({
    color: 0x355c66,
    roughness: 0.88,
    metalness: 0.03,
  });
  applyUnderwaterBedCaustics(bedMat, {
    waterY: LUMBINI_SACRED_POND.waterLevel,
    causticScale: 0.95,
    strength: 0.95,
  });
  const addBedSlab = (x0: number, x1: number, z0: number, z1: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.24, z1 - z0), bedMat);
    m.position.set((x0 + x1) * 0.5, -0.90, (z0 + z1) * 0.5);
    m.receiveShadow = true;
    g.add(m);
  };
  addBedSlab(outMinX - 0.65, outMaxX + 0.65, outMinZ - 0.65, inMinZ + 0.65);
  addBedSlab(outMinX - 0.65, outMaxX + 0.65, inMaxZ - 0.65, outMaxZ + 0.65);
  addBedSlab(outMinX - 0.65, inMinX + 0.65, inMinZ + 0.65, inMaxZ - 0.65);
  addBedSlab(inMaxX - 0.65, outMaxX + 0.65, inMinZ + 0.65, inMaxZ - 0.65);

  // 2. Stepped terracotta & Chunar sandstone ghat retaining ledges (flush corners + isotropic brick UVs)
  const addBankWall = (x0: number, x1: number, z0: number, z1: number, topY: number, botY: number, mat: THREE.Material) => {
    const sx = x1 - x0;
    const sz = z1 - z0;
    if (sx <= 0.05 || sz <= 0.05) return;
    const h = topY - botY;
    const geo = new THREE.BoxGeometry(sx, h, sz);
    applyWorldScaledBoxUvs(geo, sx, h, sz, 2.2, 1.2);
    const m = new THREE.Mesh(geo, mat);
    m.position.set((x0 + x1) * 0.5, botY + h * 0.5, (z0 + z1) * 0.5);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  };

  // Inner island ghat skirt: S & N banks extend smoothly to ±44.75 (inMaxX+0.15) so W & E banks join 100% flush with zero corner overhang!
  for (const [z0, z1] of [[inMaxZ - 0.65, inMaxZ + 0.15], [inMinZ - 0.15, inMinZ + 0.65]] as Array<[number, number]>) {
    addBankWall(inMinX - 0.15, -3.4, z0, z1, 0.08, -1.12, brickMat);
    addBankWall(3.4, inMaxX + 0.15, z0, z1, 0.08, -1.12, brickMat);
    const sStepZ0 = z0 > 0 ? inMaxZ - 0.93 : inMinZ - 0.43;
    const sStepZ1 = z0 > 0 ? inMaxZ + 0.43 : inMinZ + 0.93;
    addBankWall(inMinX - 0.43, -3.4, sStepZ0, sStepZ1, -0.28, -1.12, brickMat);
    addBankWall(3.4, inMaxX + 0.43, sStepZ0, sStepZ1, -0.28, -1.12, brickMat);
  }
  for (const [x0, x1] of [[inMinX - 0.15, inMinX + 0.65], [inMaxX - 0.65, inMaxX + 0.15]] as Array<[number, number]>) {
    addBankWall(x0, x1, inMinZ + 0.65, 1.2, 0.08, -1.12, brickMat);
    addBankWall(x0, x1, 6.8, inMaxZ - 0.65, 0.08, -1.12, brickMat);
    addBankWall(x0 - 0.28, x1 + 0.28, inMinZ + 0.93, 1.2, -0.28, -1.12, brickMat);
    addBankWall(x0 - 0.28, x1 + 0.28, 6.8, inMaxZ - 0.93, -0.28, -1.12, brickMat);
  }

  // Outer pond retaining wall + stepped submerged ghat ledge + flush Chunar sandstone coping
  for (const [z0, z1] of [[outMaxZ - 0.10, outMaxZ + 0.55], [outMinZ - 0.55, outMinZ + 0.10]] as Array<[number, number]>) {
    addBankWall(outMinX - 0.55, -3.4, z0, z1, 0.10, -1.32, chunarMat);
    addBankWall(3.4, outMaxX + 0.55, z0, z1, 0.10, -1.32, chunarMat);
    const stepZ0 = z0 > 0 ? outMaxZ - 0.70 : outMinZ + 0.10;
    const stepZ1 = z0 > 0 ? outMaxZ - 0.10 : outMinZ + 0.70;
    addBankWall(outMinX + 0.10, -3.4, stepZ0, stepZ1, -0.28, -1.20, brickMat);
    addBankWall(3.4, outMaxX - 0.10, stepZ0, stepZ1, -0.28, -1.20, brickMat);
  }
  for (const [x0, x1] of [[outMinX - 0.55, outMinX + 0.10], [outMaxX - 0.10, outMaxX + 0.55]] as Array<[number, number]>) {
    addBankWall(x0, x1, outMinZ + 0.10, 1.2, 0.10, -1.32, chunarMat);
    addBankWall(x0, x1, 6.8, outMaxZ - 0.10, 0.10, -1.32, chunarMat);
    const stepX0 = x0 < 0 ? outMinX + 0.10 : outMaxX - 0.70;
    const stepX1 = x0 < 0 ? outMinX + 0.70 : outMaxX - 0.10;
    addBankWall(stepX0, stepX1, outMinZ + 0.70, 1.2, -0.28, -1.20, brickMat);
    addBankWall(stepX0, stepX1, 6.8, outMaxZ - 0.70, -0.28, -1.20, brickMat);
  }

  // 3. Clean Cardinal Axial Pilgrim Gate Avenues (top at ly = +0.10 -> world +0.35m)
  // Connects each Sacred Pond bridge directly to its expanded outer fence gate without excess red brick sprawl around the lawn.
  const addAxialAvenue = (x0: number, x1: number, z0: number, z1: number) => {
    const sx = x1 - x0;
    const sz = z1 - z0;
    const walkGeo = new THREE.BoxGeometry(sx, 0.22, sz);
    applyWorldScaledBoxUvs(walkGeo, sx, 0.22, sz, 2.2, 1.2);
    const walk = new THREE.Mesh(walkGeo, terracottaMat);
    walk.position.set((x0 + x1) * 0.5, -0.01, (z0 + z1) * 0.5);
    walk.receiveShadow = true;
    g.add(walk);
  };
  const addCurbRun = (x0: number, x1: number, z0: number, z1: number) => {
    const sx = x1 - x0;
    const sz = z1 - z0;
    const curbGeo = new THREE.BoxGeometry(sx, 0.25, sz);
    applyWorldScaledBoxUvs(curbGeo, sx, 0.25, sz, 2.2, 1.2);
    const curb = new THREE.Mesh(curbGeo, chunarMat);
    curb.position.set((x0 + x1) * 0.5, -0.01, (z0 + z1) * 0.5);
    curb.receiveShadow = true;
    curb.userData.nonCollidable = true;
    g.add(curb);
  };

  const fenceS = LUMBINI_FENCE_BOUNDS.localMaxZ; // +74.0
  const fenceN = LUMBINI_FENCE_BOUNDS.localMinZ; // -66.0
  const fenceE = LUMBINI_FENCE_BOUNDS.localMaxX; // +64.0
  // South Gate Avenue (South Sacred Bridge -> South Perimeter Gate)
  addAxialAvenue(-3.4, 3.4, 60.55, fenceS);
  addCurbRun(-3.64, -3.4, 60.55, fenceS);
  addCurbRun(3.4, 3.64, 60.55, fenceS);
  // North Gate Avenue (North Sacred Bridge -> North Perimeter Gate)
  addAxialAvenue(-3.4, 3.4, fenceN, -52.55);
  addCurbRun(-3.64, -3.4, fenceN, -52.55);
  addCurbRun(3.4, 3.64, fenceN, -52.55);
  // East Gate Avenue (East Sacred Bridge -> East Perimeter Gate)
  addAxialAvenue(50.55, fenceE, 1.4, 6.6);
  addCurbRun(50.55, fenceE, 1.16, 1.4);
  addCurbRun(50.55, fenceE, 6.6, 6.84);

  // 4. Single Combined Real-Time Planar Reflector Water Surface partitioned cleanly into 8 non-overlapping quads
  const shoreBounds: SurroundingPondShoreBounds = {
    inMinX,
    inMaxX,
    inMinZ,
    inMaxZ,
    outMinX,
    outMaxX,
    outMinZ,
    outMaxZ,
    chanWidth: 5.4,
  };
  const waterPositions: number[] = [];
  const waterUvs: number[] = [];
  const waterIndices: number[] = [];
  // Top row (North corners + North channel)
  appendWaterChannelQuad(waterPositions, waterUvs, waterIndices, outMinX, inMinX, outMinZ, inMinZ, 8, 8, shoreBounds);
  appendWaterChannelQuad(waterPositions, waterUvs, waterIndices, inMinX, inMaxX, outMinZ, inMinZ, 28, 8, shoreBounds);
  appendWaterChannelQuad(waterPositions, waterUvs, waterIndices, inMaxX, outMaxX, outMinZ, inMinZ, 8, 8, shoreBounds);
  // Middle row (West & East channels)
  appendWaterChannelQuad(waterPositions, waterUvs, waterIndices, outMinX, inMinX, inMinZ, inMaxZ, 8, 28, shoreBounds);
  appendWaterChannelQuad(waterPositions, waterUvs, waterIndices, inMaxX, outMaxX, inMinZ, inMaxZ, 8, 28, shoreBounds);
  // Bottom row (South corners + South channel)
  appendWaterChannelQuad(waterPositions, waterUvs, waterIndices, outMinX, inMinX, inMaxZ, outMaxZ, 8, 8, shoreBounds);
  appendWaterChannelQuad(waterPositions, waterUvs, waterIndices, inMinX, inMaxX, inMaxZ, outMaxZ, 28, 8, shoreBounds);
  appendWaterChannelQuad(waterPositions, waterUvs, waterIndices, inMaxX, outMaxX, inMaxZ, outMaxZ, 8, 8, shoreBounds);

  const waterGeo = new THREE.BufferGeometry();
  waterGeo.setAttribute('position', new THREE.Float32BufferAttribute(waterPositions, 3));
  waterGeo.setAttribute('uv', new THREE.Float32BufferAttribute(waterUvs, 2));
  waterGeo.setIndex(waterIndices);
  waterGeo.computeVertexNormals();

  const surroundingWater = createReflectivePondSurface(waterGeo, {
    isSoftwareGl,
    textureSize: isSoftwareGl ? 128 : 512,
    deepTint: 0x054b7a,
    shallowTint: 0x19bed9,
    reflectivity: 0.84,
    rippleStrength: 0.020,
    causticScale: 0.95,
    anchorWorldPos: new THREE.Vector3(
      LUMBINI_SACRED_POND.centerX,
      LUMBINI_SACRED_POND.waterLevel,
      LUMBINI_SACRED_POND.centerZ,
    ),
  });
  surroundingWater.rotation.x = -Math.PI / 2;
  surroundingWater.position.y = -0.22; // world y = +0.03m
  surroundingWater.userData.nonCollidable = true;
  g.add(surroundingWater);

  // 5. Four Highly Detailed Heritage Stone & Terracotta Arched Pilgrim Causeway Bridges
  const bridgeMats = {
    terracottaMat,
    brickMat,
    chunarMat,
    bronzeMat,
  };
  g.add(buildMuseumCausewayBridge('z', 0, 56.3, 8.6, 6.8, bridgeMats)); // South Sacred Bridge (ldz 52.0..60.6)
  g.add(buildMuseumCausewayBridge('z', 0, -48.3, 8.6, 6.8, bridgeMats)); // North Sacred Bridge (ldz -52.6..-44.0)
  g.add(buildMuseumCausewayBridge('x', 47.3, 4.0, 6.6, 5.6, bridgeMats)); // East Sacred Bridge (ldx 44.0..50.6)
  g.add(buildMuseumCausewayBridge('x', -47.3, 4.0, 6.6, 5.6, bridgeMats)); // West Sacred Bridge (ldx -50.6..-44.0)

  // (Water-standing bridge abutment piers & lanterns removed so the pond moat stays clean and unobstructed.)

  // 7. Procedural Floating Lotus Pads & Blossoms in calm sheltered pond colonies (away from bridges & walls)
  const surroundingLotuses = generateLumbiniPondLotusPlacements().filter(
    (p) => p.pond === 'surrounding',
  );
  const surroundingFlora = buildProceduralLotusInstancedGarden(
    surroundingLotuses,
    LUMBINI_SACRED_POND.centerX,
    LUMBINI_SACRED_POND.centerZ,
    -0.22,
  );
  g.add(surroundingFlora);
  g.userData.lotusCount = surroundingLotuses.length;

  return g;
}

