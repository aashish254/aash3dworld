import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { BirdEnvironmentState } from './janakiMandirBirds';

export interface MonkeySoundEvent {
  monkeyId: string;
  kind:
    | 'eat_chatter'
    | 'screech_throw'
    | 'banana_splat'
    | 'peel_splat'
    | 'branch_grab'
    | 'shoulder_hop'
    | 'shoulder_chatter'
    | 'shoulder_drop';
  x: number;
  y: number;
  z: number;
  pan: number;
  distanceGain: number;
}

export interface BirdNestSoundEvent {
  nestId: string;
  kind: 'nestling_chirp' | 'brooding_coo' | 'twig_settle' | 'nest_flutter';
  x: number;
  y: number;
  z: number;
  pan: number;
  distanceGain: number;
}

export interface TreeSoundEvent {
  treeId: string;
  species: 'rudraksha' | 'bel';
  kind: 'canopy_breeze' | 'branch_creak' | 'fruit_rustle';
  x: number;
  y: number;
  z: number;
  pan: number;
  distanceGain: number;
  windStrength: number;
}

export type MonkeyBehaviorPhase =
  | 'eating'
  | 'throwing_banana'
  | 'leaping_to_branch'
  | 'hanging_branch'
  | 'returning_from_branch'
  | 'throwing_peel'
  | 'leaping_to_shoulder'
  | 'on_shoulder'
  | 'falling_from_shoulder';

export interface MonkeyHomeSpec {
  id: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  branchHangX: number;
  branchHangY: number;
  branchHangZ: number;
  branchYaw: number;
  branchRadius?: number;
  prefersTreeBranch: boolean;
  homeTreeId?: string;
  homeTreeSpecies?: 'rudraksha' | 'bel';
  homeTreeX?: number;
  homeTreeZ?: number;
  homeTreePlatformHalf?: number;
}

export interface ChautaraTreeSpec {
  localX: number;
  localZ: number;
  species: 'rudraksha' | 'bel';
  platformHalf: number;
}

export interface ChautaraBranchHangSpec {
  pos: THREE.Vector3;
  yaw: number;
  radius: number;
}

export interface ChautaraTreeBuild {
  treeId: string;
  species: 'rudraksha' | 'bel';
  localX: number;
  localZ: number;
  crownCenterLocal: THREE.Vector3;
  group: THREE.Group;
  branchHangAnchors: THREE.Vector3[];
  branchHangSpecs: ChautaraBranchHangSpec[];
  branchNestAnchors: Array<{ pos: THREE.Vector3; yaw: number }>;
  twigCurvePoints: THREE.Vector3[];
  leafAttachmentPoints: THREE.Vector3[];
  fruitAttachmentData: Array<{
    twigAnchor: THREE.Vector3;
    stemEnd: THREE.Vector3;
    fruitPos: THREE.Vector3;
  }>;
  hitTarget: THREE.Mesh;
  sfxCooldown: number;
  rustlePulse: number;
  update: (elapsed: number, windSpeed: number) => void;
}

export interface CourtyardMonkeyController {
  id: string;
  spec: MonkeyHomeSpec;
  root: THREE.Group;
  bodyPivot: THREE.Group;
  pelvisGroup: THREE.Group;
  torsoGroup: THREE.Group;
  headPivot: THREE.Group;
  jawPivot: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  tailSeg1: THREE.Group;
  tailSeg2: THREE.Group;
  tailSeg3: THREE.Group;
  handBanana: THREE.Group;
  bananaProjectile: THREE.Group;
  peelProjectile: THREE.Group;
  projShadow: THREE.Mesh;
  phase: MonkeyBehaviorPhase;
  phaseTimer: number;
  phaseDuration: number;
  cooldownTimer: number;
  startPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  startYaw: number;
  targetYaw: number;
  projVel: THREE.Vector3;
  projActive: 'none' | 'banana' | 'peel';
  projSettledTimer: number;
  projGroundY: number;
  hasThrownInPhase: boolean;
  chatterTimer: number;
  shoulderChatterTimer: number;
  phaseOffset: number;
}

export interface CourtyardMonkeysBuild {
  group: THREE.Group;
  monkeys: CourtyardMonkeyController[];
  update: (
    env: BirdEnvironmentState & {
      playerLocalX?: number;
      playerLocalZ?: number;
      worldOriginX?: number;
      worldOriginZ?: number;
      playerBodyYaw?: number;
      isFirstPerson?: boolean;
      onMonkeySfx?: (evt: MonkeySoundEvent) => void;
      onTreeSfx?: (evt: TreeSoundEvent) => void;
      randomFn?: () => number;
    },
    courtyardY: number,
  ) => void;
}

const CHAUTARA_FOLIAGE_TIME = { value: 0 };
const CHAUTARA_FOLIAGE_WIND = { value: 0.6 };

const _mScratchA = new THREE.Vector3();
const _mScratchB = new THREE.Vector3();
const _mScratchFwd = new THREE.Vector3();
const _mScratchRight = new THREE.Vector3();

function hash2(x: number, y: number, seed = 17): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  return [c, ctx];
}

function heightCanvasToNormal(heightCanvas: HTMLCanvasElement, strength = 2.0): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d')!;
  const src = srcCtx.getImageData(0, 0, w, h).data;
  const [out, dstCtx] = makeCanvas(w, h)!;
  const dst = dstCtx.createImageData(w, h);
  const sample = (x: number, y: number): number => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const u = sample(x, y - 1);
      const d = sample(x, y + 1);
      const dx = (l - r) * strength;
      const dy = (u - d) * strength;
      const len = Math.hypot(dx, dy, 1);
      const idx = (y * w + x) * 4;
      dst.data[idx] = Math.round(((dx / len) * 0.5 + 0.5) * 255);
      dst.data[idx + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255);
      dst.data[idx + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
      dst.data[idx + 3] = 255;
    }
  }
  dstCtx.putImageData(dst, 0, 0);
  return out;
}

const _natureTexCache = new Map<string, THREE.CanvasTexture>();
function cachedCanvasTex(
  key: string,
  builder: () => HTMLCanvasElement | null,
  srgb: boolean,
  repX = 1,
  repY = 1,
): THREE.CanvasTexture | null {
  const existing = _natureTexCache.get(key);
  if (existing) return existing;
  const c = builder();
  if (!c) return null;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.needsUpdate = true;
  _natureTexCache.set(key, tex);
  return tex;
}

const _natureMatCache = new Map<string, THREE.Material>();

// ============================================================================
// 1. REALISTIC ORGANIC BARK, SOIL, LEAF SPRIGS & NEST MATERIALS
// ============================================================================

function getTreeBarkMaterial(species: 'rudraksha' | 'bel'): THREE.MeshStandardMaterial {
  const key = `pashupati-tree-bark-${species}-v2`;
  const found = _natureMatCache.get(key);
  if (found) return found as THREE.MeshStandardMaterial;

  let map: THREE.CanvasTexture | null = null;
  let normalMap: THREE.CanvasTexture | null = null;

  const pair = makeCanvas(512, 512);
  if (pair) {
    const [aC, aCtx] = pair;
    const [hC, hCtx] = makeCanvas(512, 512)!;
    aCtx.fillStyle = species === 'rudraksha' ? '#514135' : '#6f6354';
    aCtx.fillRect(0, 0, 512, 512);
    hCtx.fillStyle = '#808080';
    hCtx.fillRect(0, 0, 512, 512);

    // Soft organic mottling first (avoids sharp polka-dot contrast)
    for (let i = 0; i < 160; i++) {
      const mx = hash2(i, 5, 17) * 512;
      const my = hash2(i, 11, 29) * 512;
      const rx = 18 + hash2(i, 13, 41) * 32;
      const ry = 60 + hash2(i, 19, 53) * 110;
      const tone =
        i % 3 === 0
          ? 'rgba(84, 102, 66, 0.14)'
          : i % 2 === 0
            ? species === 'rudraksha'
              ? 'rgba(62, 50, 40, 0.22)'
              : 'rgba(128, 116, 98, 0.22)'
            : 'rgba(38, 30, 23, 0.20)';
      for (const oy of [-512, 0, 512]) {
        for (const ox of [-512, 0, 512]) {
          if (mx + ox < -rx || mx + ox > 512 + rx || my + oy < -ry || my + oy > 512 + ry) continue;
          aCtx.fillStyle = tone;
          aCtx.beginPath();
          aCtx.ellipse(mx + ox, my + oy, rx, ry, 0, 0, Math.PI * 2);
          aCtx.fill();
        }
      }
    }

    // Continuous interlocking longitudinal bark ridges & fine vertical fissures (wrapped across UV boundaries)
    for (let i = 0; i < 560; i++) {
      const x = hash2(i, 3, 21) * 512;
      const y = hash2(i, 7, 43) * 512;
      const len = 110 + hash2(i, 17, 79) * 240;
      const wid = 1.4 + hash2(i, 11, 61) * 3.8;
      const sway = (hash2(i, 23, 97) - 0.5) * 16;
      const isFurrow = i % 2 === 0;

      const alCol = isFurrow
        ? species === 'rudraksha'
          ? 'rgba(32, 24, 18, 0.52)'
          : 'rgba(54, 44, 34, 0.48)'
        : species === 'rudraksha'
          ? 'rgba(116, 98, 80, 0.36)'
          : 'rgba(156, 142, 122, 0.38)';
      const htCol = isFurrow ? 'rgba(38, 38, 38, 0.62)' : 'rgba(205, 205, 205, 0.42)';

      for (const oy of [-512, 0, 512]) {
        for (const ox of [-512, 0, 512]) {
          const sx = x + ox;
          const sy = y + oy;
          if (sx < -32 || sx > 544 || sy < -len || sy > 512 + len) continue;
          aCtx.strokeStyle = alCol;
          aCtx.lineWidth = wid;
          aCtx.lineCap = 'round';
          aCtx.beginPath();
          aCtx.moveTo(sx, sy);
          aCtx.quadraticCurveTo(sx + sway, sy + len * 0.5, sx + sway * 0.35, sy + len);
          aCtx.stroke();

          hCtx.strokeStyle = htCol;
          hCtx.lineWidth = wid;
          hCtx.lineCap = 'round';
          hCtx.beginPath();
          hCtx.moveTo(sx, sy);
          hCtx.quadraticCurveTo(sx + sway, sy + len * 0.5, sx + sway * 0.35, sy + len);
          hCtx.stroke();
        }
      }
    }

    // Subtle horizontal lenticel marks & micro-grain
    for (let i = 0; i < 220; i++) {
      const lx = hash2(i, 31, 5) * 512;
      const ly = hash2(i, 37, 13) * 512;
      const lw = 6 + hash2(i, 41, 29) * 16;
      aCtx.fillStyle =
        i % 5 === 0
          ? 'rgba(84, 106, 66, 0.24)'
          : species === 'bel'
            ? 'rgba(164, 152, 132, 0.24)'
            : 'rgba(118, 104, 86, 0.20)';
      aCtx.fillRect(lx, ly, lw, 1.5);
    }

    map = cachedCanvasTex(`${key}-albedo`, () => aC, true, 3, 2);
    normalMap = cachedCanvasTex(`${key}-normal`, () => heightCanvasToNormal(hC, 2.0), false, 3, 2);
  }

  const mat = new THREE.MeshStandardMaterial({
    map: map ?? undefined,
    normalMap: normalMap ?? undefined,
    normalScale: new THREE.Vector2(0.95, 0.95),
    color: species === 'rudraksha' ? 0xc8b9ab : 0xd9cebe,
    roughness: 0.92,
    metalness: 0.02,
  });
  _natureMatCache.set(key, mat);
  return mat;
}

function getTreeSoilMaterial(): THREE.MeshStandardMaterial {
  const key = 'pashupati-chautara-soil-v1';
  const found = _natureMatCache.get(key);
  if (found) return found as THREE.MeshStandardMaterial;

  let map: THREE.CanvasTexture | null = null;
  let normalMap: THREE.CanvasTexture | null = null;
  const pair = makeCanvas(256, 256);
  if (pair) {
    const [aC, aCtx] = pair;
    const [hC, hCtx] = makeCanvas(256, 256)!;
    aCtx.fillStyle = '#36281c';
    aCtx.fillRect(0, 0, 256, 256);
    hCtx.fillStyle = '#808080';
    hCtx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 900; i++) {
      const x = hash2(i, 3, 91) * 256;
      const y = hash2(i, 9, 37) * 256;
      const r = 1.2 + hash2(i, 15, 53) * 4.2;
      const sel = i % 7;
      aCtx.fillStyle =
        sel === 0
          ? 'rgba(72, 102, 46, 0.65)' // moss patch
          : sel === 1
            ? 'rgba(138, 98, 48, 0.55)' // dry leaf litter
            : sel < 4
              ? 'rgba(84, 64, 46, 0.65)'
              : 'rgba(34, 24, 16, 0.72)';
      aCtx.beginPath();
      aCtx.arc(x, y, r, 0, Math.PI * 2);
      aCtx.fill();

      hCtx.fillStyle = i % 2 === 0 ? '#bdbdbd' : '#4a4a4a';
      hCtx.beginPath();
      hCtx.arc(x, y, r * 0.85, 0, Math.PI * 2);
      hCtx.fill();
    }
    map = cachedCanvasTex(`${key}-albedo`, () => aC, true, 1, 1);
    normalMap = cachedCanvasTex(`${key}-normal`, () => heightCanvasToNormal(hC, 1.8), false, 1, 1);
  }

  const mat = new THREE.MeshStandardMaterial({
    map: map ?? undefined,
    normalMap: normalMap ?? undefined,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.96,
    metalness: 0.0,
  });
  _natureMatCache.set(key, mat);
  return mat;
}

function getLeafSprigMaterial(species: 'rudraksha' | 'bel'): THREE.MeshStandardMaterial {
  const key = `pashupati-leaf-sprig-${species}-v2`;
  const found = _natureMatCache.get(key);
  if (found) return found as THREE.MeshStandardMaterial;

  let map: THREE.CanvasTexture | null = null;
  const pair = makeCanvas(256, 256);
  if (pair) {
    const [c, ctx] = pair;
    ctx.clearRect(0, 0, 256, 256);

    const drawLeaf = (
      cx: number,
      cy: number,
      ang: number,
      len: number,
      wid: number,
      baseHue: string,
      tipHue: string,
      veinCol: string,
    ) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      const grad = ctx.createLinearGradient(0, 0, 0, -len);
      grad.addColorStop(0, baseHue);
      grad.addColorStop(0.6, baseHue);
      grad.addColorStop(1, tipHue);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-wid, -len * 0.28, -wid * 0.88, -len * 0.72, 0, -len);
      ctx.bezierCurveTo(wid * 0.88, -len * 0.72, wid, -len * 0.28, 0, 0);
      ctx.closePath();
      ctx.fill();

      // Central midrib & lateral pinnate veins
      ctx.strokeStyle = veinCol;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.lineTo(0, -len * 0.9);
      ctx.stroke();

      ctx.lineWidth = 1.05;
      for (let v = 1; v <= 5; v++) {
        const vy = -len * (0.16 + v * 0.13);
        const vw = wid * 0.62 * Math.sin((v / 6) * Math.PI);
        ctx.beginPath();
        ctx.moveTo(0, vy);
        ctx.lineTo(-vw, vy - len * 0.08);
        ctx.moveTo(0, vy);
        ctx.lineTo(vw, vy - len * 0.08);
        ctx.stroke();
      }
      ctx.restore();
    };

    // Woody petiole shoot rising right from bottom edge (uv.y = 0 -> attaches flush inside 3D twig)
    ctx.strokeStyle = '#4e3b28';
    ctx.lineWidth = 6.0;
    ctx.beginPath();
    ctx.moveTo(128, 256);
    ctx.quadraticCurveTo(125, 160, 128, 48);
    ctx.stroke();

    if (species === 'rudraksha') {
      // Full lush cluster of 9 glossy Rudraksha leaves starting right near base petiole
      const blades: Array<[number, number, number, number, number, string, string]> = [
        [128, 236, -1.08, 86, 26, '#21491d', '#40722f'],
        [128, 234, 1.06, 86, 26, '#1f441b', '#3e6e2d'],
        [127, 198, -0.84, 98, 28, '#265322', '#477b34'],
        [128, 196, 0.82, 98, 28, '#234c20', '#447632'],
        [127, 152, -0.62, 106, 30, '#2d6126', '#568c3a'],
        [128, 148, 0.60, 106, 30, '#295b24', '#4e8437'],
        [127, 104, -0.40, 98, 28, '#356c2b', '#629842'],
        [128, 102, 0.38, 98, 28, '#326628', '#5a8f3d'],
        [128, 66, 0.0, 82, 26, '#3d7932', '#6fa649'],
      ];
      for (const [bx, by, ba, bl, bw, c1, c2] of blades) {
        drawLeaf(bx, by, ba, bl, bw, c1, c2, 'rgba(176, 208, 118, 0.58)');
      }
    } else {
      // Lush Bilva (Bel Patra) trifoliate clusters starting cleanly from base petiole
      const clusters: Array<[number, number, number, number]> = [
        [128, 226, -0.82, 0.88],
        [128, 222, 0.82, 0.88],
        [127, 168, -0.52, 0.94],
        [128, 165, 0.52, 0.94],
        [128, 116, 0.0, 1.04],
      ];
      for (const [cx, cy, ca, sc] of clusters) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ca);
        ctx.scale(sc, sc);
        drawLeaf(0, 0, -0.85, 70, 26, '#2d6628', '#5d9b3f', 'rgba(192, 224, 134, 0.62)');
        drawLeaf(0, 0, 0.85, 70, 26, '#2b6126', '#58963c', 'rgba(192, 224, 134, 0.62)');
        drawLeaf(0, -10, 0.0, 94, 32, '#36752f', '#6eb049', 'rgba(198, 232, 138, 0.68)');
        ctx.restore();
      }
    }

    map = cachedCanvasTex(`${key}-albedo`, () => c, true, 1, 1);
  }

  const mat = new THREE.MeshStandardMaterial({
    map: map ?? undefined,
    color: 0xffffff,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.54,
    metalness: 0.02,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = CHAUTARA_FOLIAGE_TIME;
    shader.uniforms.uWindAmp = CHAUTARA_FOLIAGE_WIND;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform float uWindTime;\nuniform float uWindAmp;',
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 instWorld = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          instWorld = instanceMatrix * instWorld;
        #endif
        float phase = instWorld.x * 1.37 + instWorld.z * 1.91 + instWorld.y * 0.73;
        float swayWeight = smoothstep(2.4, 5.8, instWorld.y) * smoothstep(0.0, 0.8, uv.y);
        transformed.x += sin(uWindTime * 2.1 + phase) * 0.08 * uWindAmp * swayWeight;
        transformed.z += cos(uWindTime * 1.7 + phase * 1.3) * 0.065 * uWindAmp * swayWeight;`,
      );
  };
  mat.customProgramCacheKey = () => key;

  _natureMatCache.set(key, mat);
  return mat;
}

// ============================================================================
// 2. HYPER-DETAILED COURTYARD CHAUTARA TREES (RUDRAKSHA & BEL)
// ============================================================================

function stitchTubeSeamNormals(
  geo: THREE.BufferGeometry,
  tubularSegments: number,
  radialSegments: number,
): void {
  const norm = geo.getAttribute('normal');
  if (!norm) return;
  const stride = radialSegments + 1;
  for (let i = 0; i <= tubularSegments; i++) {
    const a = i * stride;
    const b = a + radialSegments;
    const nx = norm.getX(a) + norm.getX(b);
    const ny = norm.getY(a) + norm.getY(b);
    const nz = norm.getZ(a) + norm.getZ(b);
    const len = Math.hypot(nx, ny, nz) || 1;
    norm.setXYZ(a, nx / len, ny / len, nz / len);
    norm.setXYZ(b, nx / len, ny / len, nz / len);
  }
  norm.needsUpdate = true;
}

function createCurvedTaperedBranchGeometry(
  points: THREE.Vector3[],
  radiusStart: number,
  radiusEnd: number,
  tubularSegments = 14,
  radialSegments = 8,
  closeTip = true,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const v = new THREE.Vector3();
  const prevTan = curve.getTangentAt(0).normalize();
  const refAxis = Math.abs(prevTan.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const nVec = new THREE.Vector3().crossVectors(prevTan, refAxis).normalize();
  const bVec = new THREE.Vector3().crossVectors(prevTan, nVec).normalize();
  const tan = new THREE.Vector3();
  const stepQuat = new THREE.Quaternion();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, P);
    if (i > 0) {
      curve.getTangentAt(t, tan).normalize();
      stepQuat.setFromUnitVectors(prevTan, tan);
      nVec.applyQuaternion(stepQuat).normalize();
      bVec.crossVectors(tan, nVec).normalize();
      prevTan.copy(tan);
    }
    const rBase = THREE.MathUtils.lerp(radiusStart, radiusEnd, Math.pow(t, 0.82));
    for (let j = 0; j <= radialSegments; j++) {
      const ang = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(ang);
      const cos = Math.cos(ang);
      const burl =
        1.0 +
        0.065 * Math.sin(ang * 3 + t * 8.0) * (1 - t * 0.6) +
        0.035 * Math.cos(ang * 5 - t * 12.0);
      N.x = cos * nVec.x + sin * bVec.x;
      N.y = cos * nVec.y + sin * bVec.y;
      N.z = cos * nVec.z + sin * bVec.z;
      N.normalize();
      v.copy(P).addScaledVector(N, rBase * burl);
      positions.push(v.x, v.y, v.z);
      normals.push(N.x, N.y, N.z);
      uvs.push(j / radialSegments, t * 2.5);
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = (radialSegments + 1) * i + j;
      const b = (radialSegments + 1) * (i + 1) + j;
      const c = (radialSegments + 1) * (i + 1) + (j + 1);
      const d = (radialSegments + 1) * i + (j + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  // Tapered closed bud tip so zero branch ends look like sawn open pipes
  if (closeTip) {
    const endTan = curve.getTangentAt(1).normalize();
    const tipApex = points[points.length - 1].clone().addScaledVector(endTan, Math.max(0.01, radiusEnd * 1.45));
    const apexIdx = positions.length / 3;
    positions.push(tipApex.x, tipApex.y, tipApex.z);
    normals.push(endTan.x, endTan.y, endTan.z);
    uvs.push(0.5, 2.6);
    const lastRing = (radialSegments + 1) * tubularSegments;
    for (let j = 0; j < radialSegments; j++) {
      indices.push(lastRing + j, lastRing + j + 1, apexIdx);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  stitchTubeSeamNormals(geo, tubularSegments, radialSegments);
  return geo;
}

/**
 * Builds a single continuous high-resolution organic trunk with seamlessly fluted
 * basal buttress ridges (zero flat-topped root sleeve shelves or seam creases).
 */
function createFlaredTreeTrunkGeometry(
  points: THREE.Vector3[],
  rootAngles: ReadonlyArray<number>,
  radiusBase: number,
  radiusTop: number,
  tubularSegments = 26,
  radialSegments = 30,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const P = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const rx = new THREE.Vector3();
  const rz = new THREE.Vector3();
  const N = new THREE.Vector3();
  const v = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, P);
    curve.getTangentAt(t, tan).normalize();

    // Lock radial azimuth frame smoothly to world XZ (rx ≈ +X, rz ≈ +Z) so flutes match rootAngles cleanly
    rx.set(1, 0, 0).addScaledVector(tan, -tan.x).normalize();
    rz.crossVectors(rx, tan).normalize();

    const coreR = THREE.MathUtils.lerp(radiusBase, radiusTop, Math.pow(t, 0.72));
    const rootCollarWeight = Math.pow(Math.max(0, 1 - t / 0.56), 2.15);

    for (let j = 0; j <= radialSegments; j++) {
      const ang = (j / radialSegments) * Math.PI * 2;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);

      let buttressLobe = 0;
      for (let r = 0; r < rootAngles.length; r++) {
        const ra = rootAngles[r] + (1 - Math.min(1, t * 2.2)) * 0.04;
        const dAng = Math.atan2(Math.sin(ang - ra), Math.cos(ang - ra));
        buttressLobe = Math.max(buttressLobe, Math.exp(-dAng * dAng * 7.2));
      }

      const barkFlute =
        1.0 +
        0.042 * Math.sin(ang * 4 + t * 5.0) +
        0.025 * Math.cos(ang * 7 - t * 9.0);
      const finalR =
        coreR * barkFlute +
        rootCollarWeight * (0.095 + 0.185 * buttressLobe);

      N.x = cos * rx.x + sin * rz.x;
      N.y = cos * rx.y + sin * rz.y;
      N.z = cos * rx.z + sin * rz.z;
      N.normalize();

      v.copy(P).addScaledVector(N, finalR);
      positions.push(v.x, v.y, v.z);
      normals.push(N.x, N.y, N.z);
      uvs.push(j / radialSegments, t * 2.8);
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = (radialSegments + 1) * i + j;
      const b = (radialSegments + 1) * (i + 1) + j;
      const c = (radialSegments + 1) * (i + 1) + (j + 1);
      const d = (radialSegments + 1) * i + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  // Smooth rounded crown dome cap at trunk apex
  const endTan = curve.getTangentAt(1).normalize();
  const apex = points[points.length - 1].clone().addScaledVector(endTan, radiusTop * 0.45);
  const apexIdx = positions.length / 3;
  positions.push(apex.x, apex.y, apex.z);
  normals.push(endTan.x, endTan.y, endTan.z);
  uvs.push(0.5, 2.9);
  const lastRing = (radialSegments + 1) * tubularSegments;
  for (let j = 0; j < radialSegments; j++) {
    indices.push(lastRing + j, apexIdx, lastRing + j + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  stitchTubeSeamNormals(geo, tubularSegments, radialSegments);
  return geo;
}

function createCurvedLeafCardGeometry(): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(0.58, 0.66, 2, 3);
  geo.translate(0, 0.33, 0);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const normY = Math.max(0, y / 0.66);
    const droopZ = -0.10 * Math.pow(normY, 1.65) + Math.abs(x) * 0.08;
    pos.setZ(i, droopZ);
  }
  geo.computeVertexNormals();
  return geo;
}

let cachedLeafCardGeo: THREE.BufferGeometry | null = null;
function getLeafCardGeo(): THREE.BufferGeometry {
  if (!cachedLeafCardGeo) cachedLeafCardGeo = createCurvedLeafCardGeometry();
  return cachedLeafCardGeo;
}

export function buildDetailedChautaraTree(
  spec: ChautaraTreeSpec,
  mats: {
    dachiAppaBrickMat: THREE.Material;
    sandstoneCopingMat: THREE.Material;
    granitePlinthMat: THREE.Material;
  },
): ChautaraTreeBuild {
  const ch = new THREE.Group();
  ch.name = `PashupatiChautara_${spec.species}`;
  ch.position.set(spec.localX, 0, spec.localZ); // Caller adds courtyardY

  const half = spec.platformHalf;
  const platH = 0.84;
  const capTop = 0.97;

  // 1. Stepped Traditional Newari Chautara Brick Masonry Platform + Beveled Coping + Soil Bed
  const brickBase = new THREE.Mesh(new THREE.BoxGeometry(half * 2, platH, half * 2), mats.dachiAppaBrickMat);
  brickBase.position.y = platH * 0.5;
  brickBase.castShadow = true;
  brickBase.receiveShadow = true;
  ch.add(brickBase);

  // Corner granite ashlar pilasters on the Chautara walls
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cornerStone = new THREE.Mesh(new THREE.BoxGeometry(0.32, platH - 0.02, 0.32), mats.granitePlinthMat);
      cornerStone.position.set(sx * (half - 0.14), (platH - 0.02) * 0.5, sz * (half - 0.14));
      cornerStone.castShadow = true;
      cornerStone.receiveShadow = true;
      ch.add(cornerStone);
    }
  }

  // Hollow segmented stone coping border flush at top = 0.97m leaving a central open soil planter!
  const soilHalf = Math.min(1.08, half - 0.98);
  const copingOuter = half + 0.09;
  const bandW = copingOuter - soilHalf;
  const bandCenter = soilHalf + bandW * 0.5;
  const capThick = 0.13;
  const capY = capTop - capThick * 0.5;

  for (const s of [-1, 1]) {
    // North & South full bands
    const nsCap = new THREE.Mesh(
      new THREE.BoxGeometry(copingOuter * 2, capThick, bandW),
      mats.sandstoneCopingMat,
    );
    nsCap.position.set(0, capY, s * bandCenter);
    nsCap.castShadow = true;
    nsCap.receiveShadow = true;
    // East & West strips cleanly between North/South bands (zero overlap)
    const ewCap = new THREE.Mesh(
      new THREE.BoxGeometry(bandW, capThick, soilHalf * 2 - 0.01),
      mats.sandstoneCopingMat,
    );
    ewCap.position.set(s * bandCenter, capY, 0);
    ewCap.castShadow = true;
    ewCap.receiveShadow = true;
    ch.add(nsCap, ewCap);
  }

  // Dark leaf-litter & mossy humus planter soil mound inside Chautara pit
  const soilMat = getTreeSoilMaterial();
  const soilBed = new THREE.Mesh(
    new THREE.BoxGeometry(soilHalf * 2 - 0.02, 0.08, soilHalf * 2 - 0.02),
    soilMat,
  );
  soilBed.position.y = 0.885;
  soilBed.receiveShadow = true;
  ch.add(soilBed);

  const rootMound = new THREE.Mesh(
    new THREE.CylinderGeometry(soilHalf * 0.55, soilHalf * 0.92, 0.14, 16),
    soilMat,
  );
  rootMound.position.y = 0.96;
  rootMound.receiveShadow = true;
  ch.add(rootMound);

  // Smooth granite river pebbles tucked around soil border
  for (let p = 0; p < 10; p++) {
    const pa = (p / 10) * Math.PI * 2 + spec.localX * 0.17;
    const pr = soilHalf * (0.72 + hash2(p, 5, 11) * 0.18);
    const pebble = new THREE.Mesh(new THREE.SphereGeometry(0.065, 7, 5), mats.granitePlinthMat);
    pebble.scale.set(1.25, 0.55, 0.95);
    pebble.position.set(Math.cos(pa) * pr, 0.94, Math.sin(pa) * pr);
    pebble.rotation.y = pa;
    ch.add(pebble);
  }

  // 2. Continuous Flared Trunk, Integrated Buttress Lobes, Snaking Roots & Multi-Tier Branches
  const barkMat = getTreeBarkMaterial(spec.species);
  const seed = Math.abs(spec.localX * 0.37 + spec.localZ * 0.71);
  const woodParts: THREE.BufferGeometry[] = [];

  const rootAngles: number[] = [];
  for (let r = 0; r < 6; r++) {
    rootAngles.push((r / 6) * Math.PI * 2 + seed * 0.5 + (hash2(r, 2, 19) - 0.5) * 0.28);
  }

  // Continuous gnarled trunk sweeping smoothly down into 6 integrated fluted buttress flares (no cut collars!)
  const trunkTopY = spec.species === 'rudraksha' ? 3.45 : 3.25;
  const leanX = Math.sin(seed) * 0.18;
  const leanZ = Math.cos(seed) * 0.16;
  const trunkPts = [
    new THREE.Vector3(0, 0.80, 0),
    new THREE.Vector3(leanX * 0.35, 1.68, leanZ * 0.35),
    new THREE.Vector3(-leanX * 0.22, 2.52, leanZ * 0.55),
    new THREE.Vector3(leanX * 0.45, trunkTopY + 0.12, -leanZ * 0.25),
  ];
  woodParts.push(createFlaredTreeTrunkGeometry(trunkPts, rootAngles, 0.39, 0.23, 26, 30));

  // Extending ground-hugging roots emerging from strictly INSIDE the lower buttress ribs into the soil mound
  for (let r = 0; r < rootAngles.length; r++) {
    const ra = rootAngles[r];
    const rLen = 0.88 + hash2(r, 8, 29) * 0.24;
    const rootPts = [
      new THREE.Vector3(Math.cos(ra) * 0.24, 1.18, Math.sin(ra) * 0.24),
      new THREE.Vector3(Math.cos(ra + 0.06) * 0.46, 1.03, Math.sin(ra + 0.06) * 0.46),
      new THREE.Vector3(Math.cos(ra - 0.05) * (rLen * 0.74), 0.94, Math.sin(ra - 0.05) * (rLen * 0.74)),
      new THREE.Vector3(Math.cos(ra + 0.06) * rLen, 0.86, Math.sin(ra + 0.06) * rLen),
    ];
    woodParts.push(createCurvedTaperedBranchGeometry(rootPts, 0.125, 0.036, 14, 12, true));
  }

  // Branch anchors for monkeys, forked nests, and 4-tier twig attachment samples
  const branchHangAnchors: THREE.Vector3[] = [];
  const branchHangSpecs: ChautaraBranchHangSpec[] = [];
  const branchNestAnchors: Array<{ pos: THREE.Vector3; yaw: number }> = [];
  const twigCurvePoints: THREE.Vector3[] = [];
  const leafTwigNodes: Array<{ pos: THREE.Vector3; dir: THREE.Vector3; idx: number }> = [];
  const fruitTwigNodes: Array<{ pos: THREE.Vector3; dir: THREE.Vector3 }> = [];

  const registerTwigCurve = (pts: THREE.Vector3[], isTerminalTwig: boolean, rStart: number, rEnd: number) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const sampleCount = isTerminalTwig ? 4 : 3;
    for (let s = 1; s <= sampleCount; s++) {
      const tt = s / (sampleCount + (isTerminalTwig ? 0.15 : 0.4));
      const pos = curve.getPointAt(Math.min(0.98, tt));
      const dir = curve.getTangentAt(Math.min(0.98, tt)).normalize();
      twigCurvePoints.push(pos.clone());
      leafTwigNodes.push({ pos: pos.clone(), dir, idx: leafTwigNodes.length });
      if (pos.y >= 3.25 && s >= 2 && (rStart <= 0.045 || rEnd <= 0.02)) {
        fruitTwigNodes.push({ pos: pos.clone(), dir });
      }
    }
    const mid = curve.getPointAt(0.2);
    twigCurvePoints.push(mid);
  };

  const sproutTertiaryAndTwigs = (
    branchCurve: THREE.CatmullRomCurve3,
    parentRStart: number,
    parentREnd: number,
    baseAngle: number,
    seedIdx: number,
    shootsCount: number,
  ) => {
    for (let sh = 0; sh < shootsCount; sh++) {
      const startT = THREE.MathUtils.lerp(0.38, 0.94, sh / Math.max(1, shootsCount - 1));
      const parentR = THREE.MathUtils.lerp(parentRStart, parentREnd, Math.pow(startT, 0.82));
      const terRStart = Math.min(0.036, Math.max(0.014, parentR * 0.78));
      const terREnd = Math.min(0.011, terRStart * 0.42);
      const s0 = branchCurve.getPointAt(startT);
      const sTan = branchCurve.getTangentAt(startT).normalize();
      const sideSign = sh % 2 === 0 ? -1 : 1;
      const shYaw = baseAngle + sideSign * (0.45 + hash2(seedIdx, sh, 71) * 0.55);
      const shLen = 0.72 + hash2(seedIdx, sh, 83) * 0.48;
      const shRise = 0.34 + hash2(seedIdx, sh, 97) * 0.42;

      const s1 = new THREE.Vector3(
        s0.x + Math.cos(shYaw) * shLen * 0.48 + sTan.x * 0.15,
        s0.y + shRise * 0.55 + 0.08,
        s0.z + Math.sin(shYaw) * shLen * 0.48 + sTan.z * 0.15,
      );
      const s2 = new THREE.Vector3(
        s0.x + Math.cos(shYaw + sideSign * 0.14) * shLen,
        s0.y + shRise,
        s0.z + Math.sin(shYaw + sideSign * 0.14) * shLen,
      );
      const terPts = [s0, s1, s2];
      woodParts.push(createCurvedTaperedBranchGeometry(terPts, terRStart, terREnd, 6, 6, true));
      registerTwigCurve(terPts, false, terRStart, terREnd);

      // Tier 4: Fine terminal woody twigs sprouting directly off the tertiary shoot
      const terCurve = new THREE.CatmullRomCurve3(terPts);
      const twigCount = 3;
      for (let tw = 0; tw < twigCount; tw++) {
        const twT = 0.42 + (tw / (twigCount - 1)) * 0.52;
        const parentTerR = THREE.MathUtils.lerp(terRStart, terREnd, Math.pow(twT, 0.82));
        const twigRStart = Math.min(0.013, Math.max(0.006, parentTerR * 0.80));
        const tOrigin = terCurve.getPointAt(twT);
        const twAngle = shYaw + (tw - 1) * (0.62 + hash2(seedIdx + sh, tw, 113) * 0.35);
        const twLen = 0.42 + hash2(seedIdx + sh, tw, 131) * 0.34;
        const twRise = 0.14 + hash2(seedIdx + sh, tw, 149) * 0.28;
        const twMid = new THREE.Vector3(
          tOrigin.x + Math.cos(twAngle) * twLen * 0.52,
          tOrigin.y + twRise * 0.62,
          tOrigin.z + Math.sin(twAngle) * twLen * 0.52,
        );
        const twEnd = new THREE.Vector3(
          tOrigin.x + Math.cos(twAngle + (tw - 1) * 0.12) * twLen,
          tOrigin.y + twRise,
          tOrigin.z + Math.sin(twAngle + (tw - 1) * 0.12) * twLen,
        );
        const twigPts = [tOrigin, twMid, twEnd];
        woodParts.push(createCurvedTaperedBranchGeometry(twigPts, twigRStart, 0.004, 5, 5, true));
        registerTwigCurve(twigPts, true, twigRStart, 0.004);
      }
    }
  };

  // Primary spreading limbs (5–6 main boughs) + secondary branches + tertiary shoots + fine twigs
  const primaryCount = spec.species === 'rudraksha' ? 6 : 5;
  const crownCenter = trunkPts[trunkPts.length - 1];

  for (let b = 0; b < primaryCount; b++) {
    const baseAngle = (b / primaryCount) * Math.PI * 2 + seed * 0.4 + (hash2(b, 4, 3) - 0.5) * 0.26;
    const isLowerBough = b % 2 === 0;
    const startY = trunkTopY - (isLowerBough ? 0.52 : 0.12);
    const reach = (isLowerBough ? 2.48 : 2.12) + hash2(b, 12, 7) * 0.52;
    const rise = (isLowerBough ? 1.08 : 1.72) + hash2(b, 19, 11) * 0.52;

    const p0 = new THREE.Vector3(crownCenter.x * 0.7, startY, crownCenter.z * 0.7);
    const p1 = new THREE.Vector3(
      p0.x + Math.cos(baseAngle) * reach * 0.42,
      startY + rise * 0.45,
      p0.z + Math.sin(baseAngle) * reach * 0.42,
    );
    const p2 = new THREE.Vector3(
      p0.x + Math.cos(baseAngle + 0.08) * reach * 0.78,
      startY + rise * 0.78,
      p0.z + Math.sin(baseAngle + 0.08) * reach * 0.78,
    );
    const p3 = new THREE.Vector3(
      p0.x + Math.cos(baseAngle + 0.12) * reach,
      startY + rise,
      p0.z + Math.sin(baseAngle + 0.12) * reach,
    );
    const primaryPts = [p0, p1, p2, p3];
    const primRStart = 0.175;
    const primREnd = 0.068;
    woodParts.push(createCurvedTaperedBranchGeometry(primaryPts, primRStart, primREnd, 14, 10, true));

    const primCurve = new THREE.CatmullRomCurve3(primaryPts);

    // Alternate sturdy limbs for monkey hang vs branch bird nests so they sit naturally on separate boughs
    if (isLowerBough) {
      // Dedicated horizontal lateral monkey-swing limb (clear grip span in middle, twigs only at outer tip)
      const h0 = primCurve.getPointAt(0.45);
      const hangDirAngle = baseAngle + 0.54;
      const hx = Math.cos(hangDirAngle);
      const hz = Math.sin(hangDirAngle);
      const hangY = h0.y + 0.14;
      const h1 = new THREE.Vector3(h0.x + hx * 0.42, hangY, h0.z + hz * 0.42);
      const h2 = new THREE.Vector3(h0.x + hx * 0.96, hangY, h0.z + hz * 0.96);
      const h3 = new THREE.Vector3(h0.x + hx * 1.40, hangY + 0.14, h0.z + hz * 1.40);
      const hangPts = [h0, h1, h2, h3];
      const rStartHang = 0.072;
      const rEndHang = 0.032;
      woodParts.push(createCurvedTaperedBranchGeometry(hangPts, rStartHang, rEndHang, 14, 10, true));

      const hangCurve = new THREE.CatmullRomCurve3(hangPts);
      const gripT = 0.50;
      const gripLocal = hangCurve.getPointAt(gripT);
      const gripTan = hangCurve.getTangentAt(gripT).normalize();
      const gripRadius = THREE.MathUtils.lerp(rStartHang, rEndHang, Math.pow(gripT, 0.82));

      // Outward courtyard-facing horizontal normal perpendicular to branch tangent
      let outX = -gripTan.z;
      let outZ = gripTan.x;
      if (outX * gripLocal.x + outZ * gripLocal.z < 0) {
        outX = gripTan.z;
        outZ = -gripTan.x;
      }
      const hangYaw = Math.atan2(outX, outZ);
      const worldGripPos = new THREE.Vector3(
        spec.localX + gripLocal.x,
        gripLocal.y,
        spec.localZ + gripLocal.z,
      );
      branchHangAnchors.push(worldGripPos);
      branchHangSpecs.push({
        pos: worldGripPos.clone(),
        yaw: hangYaw,
        radius: gripRadius,
      });

      // Terminal foliage shoot only on the far outer tip (keeps center hanging span clean & visible!)
      const tipOrigin = hangCurve.getPointAt(0.84);
      const tipEnd = new THREE.Vector3(
        h3.x + hx * 0.34,
        h3.y + 0.24,
        h3.z + hz * 0.34,
      );
      const tipMid = tipOrigin.clone().lerp(tipEnd, 0.5);
      tipMid.y += 0.05;
      const tipTwigPts = [tipOrigin, tipMid, tipEnd];
      woodParts.push(createCurvedTaperedBranchGeometry(tipTwigPts, 0.020, 0.006, 5, 5, true));
      registerTwigCurve(tipTwigPts, true, 0.020, 0.006);
    } else if (branchNestAnchors.length < 2) {
      // Nestled right inside the sturdy V-fork crotch above p1 where secondary limb splits off
      branchNestAnchors.push({
        pos: new THREE.Vector3(
          spec.localX + p1.x * 1.05,
          p1.y + 0.09,
          spec.localZ + p1.z * 1.05,
        ),
        yaw: baseAngle + Math.PI * 0.5,
      });
    }

    sproutTertiaryAndTwigs(primCurve, primRStart, primREnd, baseAngle, b * 17 + 1, 2);

    // Fork 2 secondary sub-branches from each primary limb (subordinate start radius < parent bough)
    for (const forkSign of [-1, 1]) {
      const subAng = baseAngle + forkSign * (0.48 + hash2(b, forkSign + 2, 31) * 0.24);
      const subStart = forkSign < 0 ? p1 : p2;
      const secRStart = forkSign < 0 ? 0.090 : 0.070;
      const secREnd = 0.026;
      const subLen = 1.24 + hash2(b, forkSign + 5, 47) * 0.40;
      const subRise = 0.65 + hash2(b, forkSign + 9, 61) * 0.48;
      const sMid = new THREE.Vector3(
        subStart.x + Math.cos(subAng) * subLen * 0.55,
        subStart.y + subRise * 0.55,
        subStart.z + Math.sin(subAng) * subLen * 0.55,
      );
      const sEnd = new THREE.Vector3(
        subStart.x + Math.cos(subAng + forkSign * 0.12) * subLen,
        subStart.y + subRise,
        subStart.z + Math.sin(subAng + forkSign * 0.12) * subLen,
      );
      const secPts = [subStart, sMid, sEnd];
      woodParts.push(createCurvedTaperedBranchGeometry(secPts, secRStart, secREnd, 10, 8, true));
      const secCurve = new THREE.CatmullRomCurve3(secPts);
      sproutTertiaryAndTwigs(secCurve, secRStart, secREnd, subAng, b * 31 + (forkSign + 3) * 7, 3);
    }
  }

  // Central leader apical boughs + upper crown twigs
  for (let top = 0; top < 3; top++) {
    const ta = (top / 3) * Math.PI * 2 + 0.4 + seed;
    const t0 = new THREE.Vector3(crownCenter.x, trunkTopY - 0.10, crownCenter.z);
    const t1 = new THREE.Vector3(
      t0.x + Math.cos(ta) * 0.55,
      trunkTopY + 1.25,
      t0.z + Math.sin(ta) * 0.55,
    );
    const t2 = new THREE.Vector3(
      t0.x + Math.cos(ta + 0.25) * 1.15,
      trunkTopY + 2.32 + (top === 0 ? 0.42 : 0),
      t0.z + Math.sin(ta + 0.25) * 1.15,
    );
    const topPts = [t0, t1, t2];
    woodParts.push(createCurvedTaperedBranchGeometry(topPts, 0.135, 0.036, 12, 8, true));
    const topCurve = new THREE.CatmullRomCurve3(topPts);
    sproutTertiaryAndTwigs(topCurve, 0.135, 0.036, ta, 200 + top * 19, 3);
  }

  // 3. Sacred Rudraksha Sapphire Drupes or Bel Wood-Apple Fruits hung from real 3D woody pedicels
  const stemParts: THREE.BufferGeometry[] = [];
  const fruitAttachmentData: Array<{
    twigAnchor: THREE.Vector3;
    stemEnd: THREE.Vector3;
    fruitPos: THREE.Vector3;
  }> = [];
  const desiredFruits = Math.min(24, Math.max(14, Math.floor(fruitTwigNodes.length * 0.35)));
  const fruitR = spec.species === 'rudraksha' ? 0.044 : 0.082;
  const stemStep = Math.max(1, Math.floor(fruitTwigNodes.length / Math.max(1, desiredFruits)));

  for (let f = 0; f < desiredFruits && f * stemStep < fruitTwigNodes.length; f++) {
    const node = fruitTwigNodes[(f * stemStep + Math.floor(hash2(f, 3, 271) * 2)) % fruitTwigNodes.length];
    const twigAnchor = node.pos.clone();
    const dropLen = (spec.species === 'rudraksha' ? 0.11 : 0.14) + hash2(f, 7, 317) * 0.055;
    const swayX = (hash2(f, 11, 331) - 0.5) * 0.045;
    const swayZ = (hash2(f, 13, 337) - 0.5) * 0.045;
    const fruitScale = 0.88 + hash2(f, 17, 349) * 0.26;
    const effR = fruitR * fruitScale;

    const fruitPos = new THREE.Vector3(
      twigAnchor.x + swayX,
      twigAnchor.y - dropLen - effR * 0.65,
      twigAnchor.z + swayZ,
    );
    const stemEnd = new THREE.Vector3(fruitPos.x, fruitPos.y + effR * 0.82, fruitPos.z);
    const stemMid = new THREE.Vector3(
      (twigAnchor.x + stemEnd.x) * 0.5 + swayX * 0.35,
      (twigAnchor.y + stemEnd.y) * 0.5,
      (twigAnchor.z + stemEnd.z) * 0.5 + swayZ * 0.35,
    );

    const pedicelRaw = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(twigAnchor.x, twigAnchor.y + 0.006, twigAnchor.z),
        stemMid,
        stemEnd,
      ]),
      6,
      0.0055,
      5,
      false,
    );
    const pedicel = pedicelRaw.index ? pedicelRaw.toNonIndexed() : pedicelRaw;
    if (pedicel !== pedicelRaw) pedicelRaw.dispose();
    stemParts.push(pedicel);

    // 5-lobed botanical calyx cap clutching the top of every hanging fruit
    const calyxRaw = new THREE.CylinderGeometry(0.008, effR * 0.48, 0.014, 5);
    const calyx = calyxRaw.index ? calyxRaw.toNonIndexed() : calyxRaw;
    if (calyx !== calyxRaw) calyxRaw.dispose();
    calyx.translate(stemEnd.x, stemEnd.y, stemEnd.z);
    stemParts.push(calyx);

    fruitAttachmentData.push({ twigAnchor, stemEnd, fruitPos });
  }

  const allWoodParts = [...woodParts, ...stemParts].map((g) => {
    if (!g.index) return g;
    const ni = g.toNonIndexed();
    g.dispose();
    return ni;
  });
  const mergedWoodGeo = mergeGeometries(allWoodParts, false)!;
  for (const g of allWoodParts) g.dispose();
  const woodyTreeMesh = new THREE.Mesh(mergedWoodGeo, barkMat);
  woodyTreeMesh.castShadow = true;
  woodyTreeMesh.receiveShadow = true;
  ch.add(woodyTreeMesh);

  // 4. Dense Twig-Anchored Botanical Foliage Canopy (InstancedMesh — 0 floating sky leaves!)
  const leafCardGeo = getLeafCardGeo();
  const leafMat = getLeafSprigMaterial(spec.species);
  const cardsPerTwigNode = spec.species === 'rudraksha' ? 2 : 2;
  const totalLeafCards = leafTwigNodes.length * cardsPerTwigNode;
  const leafInst = new THREE.InstancedMesh(leafCardGeo, leafMat, totalLeafCards);
  leafInst.name = `PashupatiTreeLeaves_${spec.species}`;
  leafInst.userData.noMerge = true;
  leafInst.userData.noSpin = true;
  leafInst.castShadow = true;
  leafInst.receiveShadow = true;
  leafInst.frustumCulled = false;

  const dummy = new THREE.Object3D();
  const tintColor = new THREE.Color();
  const leafAttachmentPoints: THREE.Vector3[] = [];
  const upVec = new THREE.Vector3(0, 1, 0);
  const twigRight = new THREE.Vector3();
  const twigOrtho = new THREE.Vector3();
  const shootDir = new THREE.Vector3();
  const shootQuat = new THREE.Quaternion();
  const rollQuat = new THREE.Quaternion();
  let lIdx = 0;

  for (let n = 0; n < leafTwigNodes.length; n++) {
    const node = leafTwigNodes[n];
    twigRight.crossVectors(node.dir, upVec);
    if (twigRight.lengthSq() < 1e-4) twigRight.set(1, 0, 0);
    twigRight.normalize();
    twigOrtho.crossVectors(twigRight, node.dir).normalize();

    for (let k = 0; k < cardsPerTwigNode; k++) {
      // Spiral phyllotaxis radiating directly outward from the woody twig point
      const az = n * 2.39996 + k * Math.PI + (hash2(n, k, 103) - 0.5) * 0.55;
      const radialBias = 0.55 + hash2(n, k, 131) * 0.35;
      shootDir
        .copy(node.dir)
        .multiplyScalar(0.55)
        .addScaledVector(twigRight, Math.cos(az) * radialBias)
        .addScaledVector(twigOrtho, Math.sin(az) * radialBias)
        .addScaledVector(upVec, 0.14 - hash2(n, k, 149) * 0.24)
        .normalize();

      // Seat leaf petiole base 1.5cm inside the woody twig so it never detaches
      const lx = node.pos.x - shootDir.x * 0.015;
      const ly = node.pos.y - shootDir.y * 0.015;
      const lz = node.pos.z - shootDir.z * 0.015;
      leafAttachmentPoints.push(new THREE.Vector3(lx, ly, lz));

      dummy.position.set(lx, ly, lz);
      shootQuat.setFromUnitVectors(upVec, shootDir);
      rollQuat.setFromAxisAngle(shootDir, (k === 0 ? 0.35 : -0.45) + (hash2(n, k, 179) - 0.5) * 0.8);
      dummy.quaternion.multiplyQuaternions(rollQuat, shootQuat);

      const sc = 0.72 + hash2(n, k, 211) * 0.44;
      dummy.scale.set(sc, sc * (0.94 + hash2(n, k, 223) * 0.22), sc);
      dummy.updateMatrix();
      leafInst.setMatrixAt(lIdx, dummy.matrix);

      const sunFactor = THREE.MathUtils.clamp((ly - 3.3) / 2.8, 0, 1);
      if (spec.species === 'rudraksha') {
        tintColor.setHSL(0.28 + hash2(n, k, 241) * 0.04, 0.46, 0.26 + sunFactor * 0.15);
      } else {
        tintColor.setHSL(0.25 + hash2(n, k, 241) * 0.045, 0.50, 0.29 + sunFactor * 0.16);
      }
      leafInst.setColorAt(lIdx, tintColor);
      lIdx++;
    }
  }
  leafInst.instanceMatrix.needsUpdate = true;
  if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
  leafInst.computeBoundingSphere();
  ch.add(leafInst);

  // 5. Stem-Attached Fruits (Rudraksha textured sapphire drupes / Bel wood-apples)
  const fruitMat = new THREE.MeshPhysicalMaterial({
    color: spec.species === 'rudraksha' ? 0x224c82 : 0x7b983b,
    roughness: spec.species === 'rudraksha' ? 0.32 : 0.46,
    metalness: 0.04,
    clearcoat: spec.species === 'rudraksha' ? 0.45 : 0.15,
    clearcoatRoughness: 0.32,
  });
  const fruitGeo = new THREE.IcosahedronGeometry(fruitR, 2);
  if (spec.species === 'rudraksha') {
    // 5 subtle Mukhi bead lobes on Rudraksha berry
    const fPos = fruitGeo.getAttribute('position');
    for (let i = 0; i < fPos.count; i++) {
      const vx = fPos.getX(i);
      const vy = fPos.getY(i);
      const vz = fPos.getZ(i);
      const ang = Math.atan2(vz, vx);
      const rMod = 1 + 0.065 * Math.cos(ang * 5);
      fPos.setXYZ(i, vx * rMod, vy * 0.96, vz * rMod);
    }
    fruitGeo.computeVertexNormals();
  } else {
    fruitGeo.scale(1.04, 0.92, 1.04);
  }
  const fruitInst = new THREE.InstancedMesh(fruitGeo, fruitMat, Math.max(1, fruitAttachmentData.length));
  fruitInst.name = `PashupatiTreeFruits_${spec.species}`;
  fruitInst.userData.noMerge = true;
  fruitInst.userData.noSpin = true;
  fruitInst.frustumCulled = false;
  for (let f = 0; f < fruitAttachmentData.length; f++) {
    const fd = fruitAttachmentData[f];
    const fruitScale = 0.88 + hash2(f, 17, 349) * 0.26;
    dummy.position.copy(fd.fruitPos);
    dummy.rotation.set(0, hash2(f, 19, 367) * Math.PI * 2, 0);
    dummy.scale.setScalar(fruitScale);
    dummy.updateMatrix();
    fruitInst.setMatrixAt(f, dummy.matrix);
  }
  fruitInst.instanceMatrix.needsUpdate = true;
  fruitInst.computeBoundingSphere();
  ch.add(fruitInst);

  const treeId = `${spec.species}-${spec.localX >= 0 ? 'e' : 'w'}-${spec.localZ >= 0 ? 's' : 'n'}`;
  const crownCenterLocal = new THREE.Vector3(spec.localX, 4.45, spec.localZ);
  const hitTarget = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 8, 8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitTarget.position.set(0, 4.5, 0);
  hitTarget.userData.noMerge = true;
  hitTarget.userData.nonCollidable = true;
  hitTarget.userData.pashupatiTreeId = treeId;
  hitTarget.userData.pashupatiTreeSpecies = spec.species;
  ch.add(hitTarget);

  const buildResult: ChautaraTreeBuild = {
    treeId,
    species: spec.species,
    localX: spec.localX,
    localZ: spec.localZ,
    crownCenterLocal,
    group: ch,
    branchHangAnchors,
    branchHangSpecs,
    branchNestAnchors,
    twigCurvePoints,
    leafAttachmentPoints,
    fruitAttachmentData,
    hitTarget,
    sfxCooldown: 1.5 + hash2(spec.localX, spec.localZ, 41) * 2.0,
    rustlePulse: 0,
    update: (elapsed: number, windSpeed: number) => {
      CHAUTARA_FOLIAGE_TIME.value = elapsed;
      const pulseBoost = buildResult.rustlePulse > 0 ? buildResult.rustlePulse * 0.85 : 0;
      buildResult.rustlePulse = Math.max(0, buildResult.rustlePulse - 0.025);
      CHAUTARA_FOLIAGE_WIND.value = Math.max(0.25, Math.min(2.4, windSpeed + pulseBoost));
    },
  };
  return buildResult;
}

export function updateCourtyardTreesSpatialAudio(
  trees: ChautaraTreeBuild[],
  env: BirdEnvironmentState & {
    playerLocalX?: number;
    playerLocalZ?: number;
    worldOriginX?: number;
    worldOriginZ?: number;
  },
  courtyardY: number,
): void {
  if (!env.onTreeSfx || env.isPlaying === false) return;
  const dt = Math.min(0.05, Math.max(0.005, env.dt ?? 0.016));
  const originX = env.worldOriginX ?? 0;
  const originZ = env.worldOriginZ ?? 0;
  const pX =
    typeof env.playerLocalX === 'number'
      ? env.playerLocalX
      : typeof env.playerX === 'number'
        ? env.playerX - originX
        : 9999;
  const pZ =
    typeof env.playerLocalZ === 'number'
      ? env.playerLocalZ
      : typeof env.playerZ === 'number'
        ? env.playerZ - originZ
        : 9999;
  if (pX >= 5000) return;

  const pY = typeof env.playerY === 'number' ? env.playerY : courtyardY;
  const fX = env.playerForwardX ?? 0;
  const fZ = env.playerForwardZ ?? -1;
  const windStrength = Math.max(0.25, Math.min(2.0, env.windSpeed ?? 0.6));

  for (let i = 0; i < trees.length; i++) {
    const tr = trees[i];
    const dist = Math.hypot(tr.localX - pX, tr.localZ - pZ);
    if (dist > 14.5) continue;

    tr.sfxCooldown -= dt * (0.75 + windStrength * 0.45);
    if (tr.sfxCooldown <= 0) {
      tr.sfxCooldown = 3.8 + hash2(Math.floor(env.elapsed * 10), i, 99) * 2.6;
      const worldX = originX + tr.crownCenterLocal.x;
      const worldY = courtyardY + tr.crownCenterLocal.y;
      const worldZ = originZ + tr.crownCenterLocal.z;
      const { pan, distanceGain } = computeSpatialPanAndGain(
        tr.crownCenterLocal.x,
        worldY,
        tr.crownCenterLocal.z,
        pX,
        pY,
        pZ,
        fX,
        fZ,
        16.5,
      );
      if (distanceGain <= 0.1) continue;
      const roll = hash2(Math.floor(env.elapsed * 7), i + 13, 173);
      const kind: TreeSoundEvent['kind'] =
        roll < 0.56 ? 'canopy_breeze' : roll < 0.82 ? 'fruit_rustle' : 'branch_creak';
      env.onTreeSfx({
        treeId: tr.treeId,
        species: tr.species,
        kind,
        x: worldX,
        y: worldY,
        z: worldZ,
        pan,
        distanceGain,
        windStrength,
      });
    }
  }
}

// ============================================================================
// 3. HYPER-DETAILED BIRD NEST & SACRED CARVED TABLET (REUSED BY COURTYARD NESTS)
// ============================================================================

function getNestSharedMaterials() {
  const keyPrefix = 'pashupati-hyper-nest-v1';
  const existing = _natureMatCache.get(`${keyPrefix}-twigDark`);
  if (existing) {
    return {
      stoneTrayMat: _natureMatCache.get(`${keyPrefix}-stoneTray`) as THREE.MeshStandardMaterial,
      woodTrimMat: _natureMatCache.get(`${keyPrefix}-woodTrim`) as THREE.MeshStandardMaterial,
      mossMat: _natureMatCache.get(`${keyPrefix}-moss`) as THREE.MeshStandardMaterial,
      twigDarkMat: _natureMatCache.get(`${keyPrefix}-twigDark`) as THREE.MeshStandardMaterial,
      twigSilverMat: _natureMatCache.get(`${keyPrefix}-twigSilver`) as THREE.MeshStandardMaterial,
      strawGoldMat: _natureMatCache.get(`${keyPrefix}-strawGold`) as THREE.MeshStandardMaterial,
      downFeatherMat: _natureMatCache.get(`${keyPrefix}-down`) as THREE.MeshStandardMaterial,
      eggMat: _natureMatCache.get(`${keyPrefix}-egg`) as THREE.MeshPhysicalMaterial,
      plaqueFaceMat: _natureMatCache.get(`${keyPrefix}-plaqueFace`) as THREE.MeshStandardMaterial,
      brassMat: _natureMatCache.get(`${keyPrefix}-brass`) as THREE.MeshStandardMaterial,
    };
  }

  let eggTex: THREE.CanvasTexture | null = null;
  let plaqueTex: THREE.CanvasTexture | null = null;
  let mossTex: THREE.CanvasTexture | null = null;

  const eggC = makeCanvas(128, 128);
  if (eggC) {
    const [c, ctx] = eggC;
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#f5efe2');
    grad.addColorStop(0.55, '#ece4d3');
    grad.addColorStop(1, '#e1d7c3');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 190; i++) {
      const sx = hash2(i, 3, 55) * 128;
      const sy = hash2(i, 9, 66) * 128;
      const sr = 0.7 + hash2(i, 15, 77) * 2.1;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(138, 114, 92, 0.42)' : 'rgba(176, 156, 130, 0.34)';
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    eggTex = cachedCanvasTex(`${keyPrefix}-eggTex`, () => c, true, 1, 1);
  }

  const plaqueC = makeCanvas(256, 160);
  if (plaqueC) {
    const [c, ctx] = plaqueC;
    // Aged Nepalese copper-bronze carved shrine plaque with marigold & pigeon sanctuary emblem
    const bg = ctx.createLinearGradient(0, 0, 256, 160);
    bg.addColorStop(0, '#5a1e16');
    bg.addColorStop(0.5, '#72281d');
    bg.addColorStop(1, '#4c1710');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 160);

    // Ornate double gold inner border + corner lotus flourishes
    ctx.strokeStyle = '#d4a345';
    ctx.lineWidth = 5;
    ctx.strokeRect(10, 10, 236, 140);
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, 220, 124);

    // Central carved gold lotus & dove silhouette icon
    ctx.fillStyle = '#e7bd62';
    for (let p = -2; p <= 2; p++) {
      ctx.save();
      ctx.translate(128, 72);
      ctx.rotate(p * 0.32);
      ctx.beginPath();
      ctx.ellipse(0, -16, 7, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Stylized auspicious script line & crescent emblem
    ctx.fillStyle = '#f5d996';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('KAPOTA ASHRAM', 128, 126);
    plaqueTex = cachedCanvasTex(`${keyPrefix}-plaqueTex`, () => c, true, 1, 1);
  }

  const mossC = makeCanvas(128, 128);
  if (mossC) {
    const [c, ctx] = mossC;
    ctx.fillStyle = '#4c5f30';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 480; i++) {
      const mx = hash2(i, 4, 19) * 128;
      const my = hash2(i, 12, 23) * 128;
      ctx.fillStyle =
        i % 3 === 0 ? '#657a3c' : i % 3 === 1 ? '#3b4b24' : '#7b653c';
      ctx.beginPath();
      ctx.arc(mx, my, 1.5 + hash2(i, 16, 37) * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    mossTex = cachedCanvasTex(`${keyPrefix}-mossTex`, () => c, true, 1, 1);
  }

  const stoneTrayMat = new THREE.MeshStandardMaterial({
    color: 0x766e64,
    roughness: 0.88,
    metalness: 0.04,
  });
  const woodTrimMat = getTreeBarkMaterial('rudraksha');
  const mossMat = new THREE.MeshStandardMaterial({
    map: mossTex ?? undefined,
    color: 0xffffff,
    roughness: 0.96,
    metalness: 0.0,
  });
  const twigDarkMat = new THREE.MeshStandardMaterial({
    color: 0x4b3522,
    roughness: 0.94,
    metalness: 0.01,
  });
  const twigSilverMat = new THREE.MeshStandardMaterial({
    color: 0x756451,
    roughness: 0.92,
    metalness: 0.01,
  });
  const strawGoldMat = new THREE.MeshStandardMaterial({
    color: 0xb79452,
    roughness: 0.90,
    metalness: 0.01,
  });
  const downFeatherMat = new THREE.MeshStandardMaterial({
    color: 0xd9d2c5,
    roughness: 0.95,
    metalness: 0.0,
  });
  const eggMat = new THREE.MeshPhysicalMaterial({
    map: eggTex ?? undefined,
    color: 0xffffff,
    roughness: 0.34,
    clearcoat: 0.38,
    clearcoatRoughness: 0.30,
  });
  const plaqueFaceMat = new THREE.MeshStandardMaterial({
    map: plaqueTex ?? undefined,
    color: plaqueTex ? 0xffffff : 0x72281d,
    roughness: 0.48,
    metalness: 0.16,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc99c42,
    roughness: 0.32,
    metalness: 0.84,
  });

  _natureMatCache.set(`${keyPrefix}-stoneTray`, stoneTrayMat);
  _natureMatCache.set(`${keyPrefix}-woodTrim`, woodTrimMat);
  _natureMatCache.set(`${keyPrefix}-moss`, mossMat);
  _natureMatCache.set(`${keyPrefix}-twigDark`, twigDarkMat);
  _natureMatCache.set(`${keyPrefix}-twigSilver`, twigSilverMat);
  _natureMatCache.set(`${keyPrefix}-strawGold`, strawGoldMat);
  _natureMatCache.set(`${keyPrefix}-down`, downFeatherMat);
  _natureMatCache.set(`${keyPrefix}-egg`, eggMat);
  _natureMatCache.set(`${keyPrefix}-plaqueFace`, plaqueFaceMat);
  _natureMatCache.set(`${keyPrefix}-brass`, brassMat);

  return {
    stoneTrayMat,
    woodTrimMat,
    mossMat,
    twigDarkMat,
    twigSilverMat,
    strawGoldMat,
    downFeatherMat,
    eggMat,
    plaqueFaceMat,
    brassMat,
  };
}

interface NestGeometryBundle {
  stonePlinthGeo: THREE.BufferGeometry;
  woodCradleGeo: THREE.BufferGeometry;
  branchForkGeo: THREE.BufferGeometry;
  branchMossWrapGeo: THREE.BufferGeometry;
  mossBedGeo: THREE.BufferGeometry;
  darkTwigsGeo: THREE.BufferGeometry;
  silverTwigsGeo: THREE.BufferGeometry;
  strawWispsGeo: THREE.BufferGeometry;
  featherLiningGeo: THREE.BufferGeometry;
  eggGeo: THREE.BufferGeometry;
  postGeo: THREE.BufferGeometry;
  finialGeo: THREE.BufferGeometry;
  perchBranchGeo: THREE.BufferGeometry;
}

let cachedNestBundle: NestGeometryBundle | null = null;
function getNestGeometryBundle(): NestGeometryBundle {
  if (cachedNestBundle) return cachedNestBundle;

  // 1. Chamfered Carved Octagonal-Bevel Stone Nesting Altar Cushion (replaces cardboard rectangle!)
  const stonePlinthGeo = new THREE.CylinderGeometry(0.245, 0.275, 0.028, 12);
  stonePlinthGeo.translate(0, 0.014, 0);

  // Carved Sal-wood recessed ring dish cradling the twig nest
  const cradlePts = [
    new THREE.Vector2(0.0, 0.022),
    new THREE.Vector2(0.185, 0.022),
    new THREE.Vector2(0.205, 0.040),
    new THREE.Vector2(0.175, 0.048),
    new THREE.Vector2(0.135, 0.032),
    new THREE.Vector2(0.0, 0.028),
  ];
  const woodCradleGeo = new THREE.LatheGeometry(cradlePts, 20);
  woodCradleGeo.computeVertexNormals();

  // 2. Organic Moss & Peat Nest Foundation + Tufted Rim Clumps
  const mossParts: THREE.BufferGeometry[] = [];
  const basePadPts = [
    new THREE.Vector2(0.0, 0.028),
    new THREE.Vector2(0.115, 0.029),
    new THREE.Vector2(0.168, 0.056),
    new THREE.Vector2(0.155, 0.080),
    new THREE.Vector2(0.108, 0.052),
    new THREE.Vector2(0.0, 0.040),
  ];
  const toNI = (g: THREE.BufferGeometry): THREE.BufferGeometry => {
    if (!g.index) return g;
    const ni = g.toNonIndexed();
    g.dispose();
    return ni;
  };
  const basePad = toNI(new THREE.LatheGeometry(basePadPts, 22));
  const bp = basePad.getAttribute('position');
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i);
    const y = bp.getY(i);
    const z = bp.getZ(i);
    const ang = Math.atan2(z, x);
    const jiggle = Math.sin(ang * 7.0 + y * 55) * 0.006 + Math.cos(ang * 13.0) * 0.004;
    bp.setXYZ(i, x + Math.cos(ang) * jiggle, y + Math.sin(ang * 9) * 0.003, z + Math.sin(ang) * jiggle);
  }
  basePad.computeVertexNormals();
  mossParts.push(basePad);

  for (let m = 0; m < 16; m++) {
    const ma = (m / 16) * Math.PI * 2 + 0.2;
    const tuft = toNI(new THREE.IcosahedronGeometry(0.022 + hash2(m, 3, 71) * 0.014, 1));
    tuft.scale(1.25, 0.62, 1.05);
    tuft.rotateY(ma);
    tuft.translate(Math.cos(ma) * 0.148, 0.058 + hash2(m, 9, 81) * 0.015, Math.sin(ma) * 0.148);
    mossParts.push(tuft);
  }
  const mossBedGeo = mergeGeometries(mossParts, false)!;
  mossParts.forEach((g) => g.dispose());

  // 3. Dense Interwoven Curved Organic Bark Twigs (36 curved TubeGeometry arcs in 2 bark shades)
  const buildTwigRing = (count: number, seedOffset: number, minR: number, maxR: number, thick: number) => {
    const parts: THREE.BufferGeometry[] = [];
    for (let i = 0; i < count; i++) {
      const a0 = (i / count) * Math.PI * 2 + hash2(i, seedOffset, 19) * 0.45;
      const span = 0.95 + hash2(i, seedOffset, 31) * 0.85;
      const r0 = THREE.MathUtils.lerp(minR, maxR, hash2(i, seedOffset, 41));
      const r1 = THREE.MathUtils.lerp(minR, maxR, hash2(i, seedOffset, 59));
      const rMid = (r0 + r1) * 0.5 + 0.016;
      const y0 = 0.040 + hash2(i, seedOffset, 71) * 0.030;
      const y1 = 0.048 + hash2(i, seedOffset, 83) * 0.036;
      const yMid = Math.max(y0, y1) + 0.012 + hash2(i, seedOffset, 97) * 0.010;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a0) * r0, y0, Math.sin(a0) * r0),
        new THREE.Vector3(Math.cos(a0 + span * 0.35) * rMid, yMid, Math.sin(a0 + span * 0.35) * rMid),
        new THREE.Vector3(Math.cos(a0 + span * 0.72) * (rMid - 0.008), y1 + 0.006, Math.sin(a0 + span * 0.72) * (rMid - 0.008)),
        new THREE.Vector3(Math.cos(a0 + span) * (r1 + 0.018), y1 - 0.006, Math.sin(a0 + span) * (r1 + 0.018)),
      ]);
      const twig = toNI(new THREE.TubeGeometry(curve, 10, thick * (0.82 + hash2(i, seedOffset, 113) * 0.4), 5, false));
      parts.push(twig);
    }
    const merged = mergeGeometries(parts, false)!;
    parts.forEach((g) => g.dispose());
    return merged;
  };

  const darkTwigsGeo = buildTwigRing(24, 1, 0.125, 0.185, 0.0052);
  const silverTwigsGeo = buildTwigRing(20, 7, 0.112, 0.172, 0.0044);
  const strawWispsGeo = buildTwigRing(52, 13, 0.072, 0.152, 0.0024);

  // 4. Soft Downy Inner Feather Bowl Lining
  const featherParts: THREE.BufferGeometry[] = [];
  for (let f = 0; f < 18; f++) {
    const fa = (f / 18) * Math.PI * 2 + 0.15;
    const fr = 0.045 + hash2(f, 5, 199) * 0.055;
    const plume = toNI(new THREE.SphereGeometry(0.018, 6, 5));
    plume.scale(1.5, 0.35, 0.85);
    plume.rotateY(fa + 0.7);
    plume.rotateX(0.18);
    plume.translate(Math.cos(fa) * fr, 0.042 + hash2(f, 9, 211) * 0.008, Math.sin(fa) * fr);
    featherParts.push(plume);
  }
  const featherLiningGeo = mergeGeometries(featherParts, false)!;
  featherParts.forEach((g) => g.dispose());

  // 5. Realistic Ovoid Speckled Pigeon Egg (narrower pole + rounded plump base)
  const eggPts: THREE.Vector2[] = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const th = t * Math.PI;
    // Asymmetric avian ovoid contour
    const rx = Math.sin(th) * (0.0158 - 0.0032 * Math.cos(th));
    const ry = -Math.cos(th) * 0.022;
    eggPts.push(new THREE.Vector2(Math.max(0.0001, rx), ry));
  }
  const eggGeo = new THREE.LatheGeometry(eggPts, 14);
  eggGeo.computeVertexNormals();

  // 6. Carved Sanctuary Shrine Post, Lotus Finial & Natural Crooked Bark Perch Branch
  const postPts = [
    new THREE.Vector2(0.028, 0.0),
    new THREE.Vector2(0.024, 0.04),
    new THREE.Vector2(0.018, 0.08),
    new THREE.Vector2(0.016, 0.31),
    new THREE.Vector2(0.024, 0.34),
    new THREE.Vector2(0.015, 0.36),
  ];
  const postGeo = new THREE.LatheGeometry(postPts, 12);
  postGeo.computeVertexNormals();

  const finialPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.022, 0.010),
    new THREE.Vector2(0.026, 0.024),
    new THREE.Vector2(0.012, 0.045),
    new THREE.Vector2(0.002, 0.068),
  ];
  const finialGeo = new THREE.LatheGeometry(finialPts, 12);
  finialGeo.computeVertexNormals();

  const perchBranchGeo = createCurvedTaperedBranchGeometry(
    [
      new THREE.Vector3(-0.14, 0.048, 0.21),
      new THREE.Vector3(-0.04, 0.068, 0.225),
      new THREE.Vector3(0.07, 0.072, 0.218),
      new THREE.Vector3(0.15, 0.060, 0.205),
    ],
    0.014,
    0.009,
    10,
    6,
  );

  // Organic gnarled Y-fork bark cradle for tree-branch-mounted nests
  const forkLimbA = toNI(createCurvedTaperedBranchGeometry(
    [
      new THREE.Vector3(-0.24, -0.07, -0.06),
      new THREE.Vector3(-0.08, -0.02, -0.01),
      new THREE.Vector3(0.12, 0.006, 0.08),
      new THREE.Vector3(0.28, 0.055, 0.16),
    ],
    0.058,
    0.024,
    10,
    7,
    true,
  ));
  const forkLimbB = toNI(createCurvedTaperedBranchGeometry(
    [
      new THREE.Vector3(-0.04, -0.02, -0.01),
      new THREE.Vector3(0.08, 0.012, -0.09),
      new THREE.Vector3(0.23, 0.048, -0.17),
    ],
    0.042,
    0.018,
    8,
    6,
    true,
  ));
  const branchForkGeo = mergeGeometries([forkLimbA, forkLimbB], false)!;
  forkLimbA.dispose();
  forkLimbB.dispose();

  const wrapParts: THREE.BufferGeometry[] = [];
  for (let m = 0; m < 10; m++) {
    const ma = (m / 10) * Math.PI * 2;
    const cl = toNI(new THREE.IcosahedronGeometry(0.030 + hash2(m, 4, 88) * 0.015, 1));
    cl.scale(1.3, 0.75, 1.1);
    cl.translate(Math.cos(ma) * 0.135, 0.014 + (m % 2) * 0.01, Math.sin(ma) * 0.135);
    wrapParts.push(cl);
  }
  const branchMossWrapGeo = mergeGeometries(wrapParts, false)!;
  wrapParts.forEach((g) => g.dispose());

  cachedNestBundle = {
    stonePlinthGeo,
    woodCradleGeo,
    branchForkGeo,
    branchMossWrapGeo,
    mossBedGeo,
    darkTwigsGeo,
    silverTwigsGeo,
    strawWispsGeo,
    featherLiningGeo,
    eggGeo,
    postGeo,
    finialGeo,
    perchBranchGeo,
  };
  return cachedNestBundle;
}

export function buildHyperDetailedBirdNest(
  id: string,
  label: string,
  x: number,
  baseY: number,
  z: number,
  yaw: number,
  idx: number,
  options?: { branchMounted?: boolean },
): THREE.Group {
  const mats = getNestSharedMaterials();
  const geo = getNestGeometryBundle();
  const isBranchMounted = Boolean(options?.branchMounted);

  const nestRoot = new THREE.Group();
  nestRoot.name = `PigeonNestSite-${id}`;
  nestRoot.userData.nestSiteId = id;
  nestRoot.userData.nestLabel = label;
  nestRoot.userData.branchMounted = isBranchMounted;
  nestRoot.userData.noMerge = true;
  nestRoot.userData.nonCollidable = true;
  nestRoot.position.set(x, baseY, z);
  nestRoot.rotation.y = yaw;

  if (isBranchMounted) {
    // Organic gnarled bark fork & moss cushion wrapping cleanly around the tree bough
    const forkMesh = new THREE.Mesh(geo.branchForkGeo, mats.woodTrimMat);
    forkMesh.castShadow = true;
    forkMesh.receiveShadow = true;
    const mossWrap = new THREE.Mesh(geo.branchMossWrapGeo, mats.mossMat);
    mossWrap.receiveShadow = true;
    nestRoot.add(forkMesh, mossWrap);
  } else {
    // Architectural Pagoda plinth support: beveled octagonal stone dish + carved Sal wood ring
    const stonePlinth = new THREE.Mesh(geo.stonePlinthGeo, mats.stoneTrayMat);
    stonePlinth.castShadow = true;
    stonePlinth.receiveShadow = true;
    const woodCradle = new THREE.Mesh(geo.woodCradleGeo, mats.woodTrimMat);
    woodCradle.castShadow = true;
    woodCradle.receiveShadow = true;
    nestRoot.add(stonePlinth, woodCradle);
  }

  // 2. Interwoven Multi-Material Organic Bird Nest Cup
  const mossBed = new THREE.Mesh(geo.mossBedGeo, mats.mossMat);
  mossBed.receiveShadow = true;
  const darkTwigs = new THREE.Mesh(geo.darkTwigsGeo, mats.twigDarkMat);
  darkTwigs.castShadow = true;
  const silverTwigs = new THREE.Mesh(geo.silverTwigsGeo, mats.twigSilverMat);
  silverTwigs.castShadow = true;
  const strawWisps = new THREE.Mesh(geo.strawWispsGeo, mats.strawGoldMat);
  const featherBed = new THREE.Mesh(geo.featherLiningGeo, mats.downFeatherMat);
  nestRoot.add(mossBed, darkTwigs, silverTwigs, strawWisps, featherBed);

  // 3. Sculpted Speckled Ovoid Pigeon Eggs resting inside the feather-lined hollow
  const eggSpots: Array<[number, number, number]> =
    idx % 2 === 0
      ? [
          [-0.021, 0.009, 0.28],
          [0.020, -0.011, -0.22],
        ]
      : [
          [-0.022, 0.012, 0.24],
          [0.019, 0.014, -0.25],
          [0.002, -0.020, 0.62],
        ];
  for (const [ex, ez, er] of eggSpots) {
    const egg = new THREE.Mesh(geo.eggGeo, mats.eggMat);
    egg.position.set(ex, 0.056, ez);
    egg.rotation.set(Math.PI * 0.44, er, er * 0.5);
    egg.castShadow = true;
    nestRoot.add(egg);
  }

  // 4. Perch twig + Shrine plaque (stone-plinth nests only; tree-branch nests stay 100% natural)
  const perchBranch = new THREE.Mesh(geo.perchBranchGeo, mats.woodTrimMat);
  perchBranch.castShadow = true;
  nestRoot.add(perchBranch);

  if (!isBranchMounted) {
    const post = new THREE.Mesh(geo.postGeo, mats.woodTrimMat);
    post.position.set(-0.20, 0.026, -0.17);
    post.castShadow = true;

    const finial = new THREE.Mesh(geo.finialGeo, mats.brassMat);
    finial.position.set(-0.20, 0.386, -0.17);

    const plaqueFrame = new THREE.Mesh(new THREE.BoxGeometry(0.156, 0.098, 0.014), mats.brassMat);
    plaqueFrame.position.set(-0.128, 0.28, -0.17);
    const plaqueFront = new THREE.Mesh(new THREE.PlaneGeometry(0.142, 0.084), mats.plaqueFaceMat);
    plaqueFront.position.set(-0.128, 0.28, -0.1605);
    const plaqueBack = new THREE.Mesh(new THREE.PlaneGeometry(0.142, 0.084), mats.plaqueFaceMat);
    plaqueBack.rotation.y = Math.PI;
    plaqueBack.position.set(-0.128, 0.28, -0.1795);

    nestRoot.add(post, finial, plaqueFrame, plaqueFront, plaqueBack);
  }

  return nestRoot;
}

// ============================================================================
// 4. HYPER-DETAILED ANATOMICAL RHESUS MACAQUE MONKEYS + INTERACTIVE AI + SFX
// ============================================================================

function getMonkeyMaterials() {
  const key = 'pashupati-macaque-mats-v1';
  const existing = _natureMatCache.get(`${key}-fur`);
  if (existing) {
    return {
      furMat: _natureMatCache.get(`${key}-fur`) as THREE.MeshStandardMaterial,
      bellyMat: _natureMatCache.get(`${key}-belly`) as THREE.MeshStandardMaterial,
      skinMat: _natureMatCache.get(`${key}-skin`) as THREE.MeshStandardMaterial,
      eyeMat: _natureMatCache.get(`${key}-eye`) as THREE.MeshPhysicalMaterial,
      darkNoseMat: _natureMatCache.get(`${key}-nose`) as THREE.MeshStandardMaterial,
      bananaSkinMat: _natureMatCache.get(`${key}-banSkin`) as THREE.MeshStandardMaterial,
      bananaPulpMat: _natureMatCache.get(`${key}-banPulp`) as THREE.MeshStandardMaterial,
      bananaTipMat: _natureMatCache.get(`${key}-banTip`) as THREE.MeshStandardMaterial,
    };
  }

  let furTex: THREE.CanvasTexture | null = null;
  let furNorm: THREE.CanvasTexture | null = null;
  const pair = makeCanvas(256, 256);
  if (pair) {
    const [aC, aCtx] = pair;
    const [hC, hCtx] = makeCanvas(256, 256)!;
    aCtx.fillStyle = '#7e5c3e';
    aCtx.fillRect(0, 0, 256, 256);
    hCtx.fillStyle = '#808080';
    hCtx.fillRect(0, 0, 256, 256);

    // Fine directional tawny-agouti macaque fur strands
    for (let i = 0; i < 2400; i++) {
      const fx = hash2(i, 5, 43) * 256;
      const fy = hash2(i, 11, 89) * 256;
      const fl = 5 + hash2(i, 17, 101) * 9;
      const tilt = (hash2(i, 23, 137) - 0.5) * 2.5;
      const palette = i % 5 === 0 ? '#a9855a' : i % 3 === 0 ? '#5c4129' : '#8a6645';
      aCtx.strokeStyle = palette;
      aCtx.lineWidth = 1.1;
      aCtx.beginPath();
      aCtx.moveTo(fx, fy);
      aCtx.lineTo(fx + tilt, fy + fl);
      aCtx.stroke();

      hCtx.strokeStyle = i % 2 === 0 ? 'rgba(218,218,218,0.65)' : 'rgba(56,56,56,0.65)';
      hCtx.lineWidth = 1.2;
      hCtx.beginPath();
      hCtx.moveTo(fx, fy);
      hCtx.lineTo(fx + tilt, fy + fl);
      hCtx.stroke();
    }
    furTex = cachedCanvasTex(`${key}-furTex`, () => aC, true, 1, 1);
    furNorm = cachedCanvasTex(`${key}-furNorm`, () => heightCanvasToNormal(hC, 1.5), false, 1, 1);
  }

  let bananaTex: THREE.CanvasTexture | null = null;
  const banC = makeCanvas(128, 128);
  if (banC) {
    const [c, ctx] = banC;
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, '#788b2c');
    g.addColorStop(0.18, '#eed142');
    g.addColorStop(0.84, '#e5bc2c');
    g.addColorStop(1, '#583f1c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 85; i++) {
      ctx.fillStyle = 'rgba(102, 66, 22, 0.52)';
      ctx.beginPath();
      ctx.arc(hash2(i, 2, 13) * 128, hash2(i, 8, 29) * 128, 1 + hash2(i, 4, 7) * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    bananaTex = cachedCanvasTex(`${key}-banTex`, () => c, true, 1, 1);
  }

  const furMat = new THREE.MeshStandardMaterial({
    map: furTex ?? undefined,
    normalMap: furNorm ?? undefined,
    normalScale: new THREE.Vector2(0.75, 0.75),
    color: 0xcbb49f,
    roughness: 0.84,
    metalness: 0.02,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    map: furTex ?? undefined,
    normalMap: furNorm ?? undefined,
    normalScale: new THREE.Vector2(0.55, 0.55),
    color: 0xe2d2bc,
    roughness: 0.86,
    metalness: 0.01,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xd98a77,
    roughness: 0.58,
    metalness: 0.02,
  });
  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: 0x26170d,
    roughness: 0.10,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const darkNoseMat = new THREE.MeshStandardMaterial({
    color: 0x62362d,
    roughness: 0.55,
  });
  const bananaSkinMat = new THREE.MeshStandardMaterial({
    map: bananaTex ?? undefined,
    color: 0xf4d648,
    roughness: 0.48,
    side: THREE.DoubleSide,
  });
  const bananaPulpMat = new THREE.MeshStandardMaterial({
    color: 0xf7efcf,
    roughness: 0.62,
  });
  const bananaTipMat = new THREE.MeshStandardMaterial({
    color: 0x453118,
    roughness: 0.82,
  });

  _natureMatCache.set(`${key}-fur`, furMat);
  _natureMatCache.set(`${key}-belly`, bellyMat);
  _natureMatCache.set(`${key}-skin`, skinMat);
  _natureMatCache.set(`${key}-eye`, eyeMat);
  _natureMatCache.set(`${key}-nose`, darkNoseMat);
  _natureMatCache.set(`${key}-banSkin`, bananaSkinMat);
  _natureMatCache.set(`${key}-banPulp`, bananaPulpMat);
  _natureMatCache.set(`${key}-banTip`, bananaTipMat);

  return { furMat, bellyMat, skinMat, eyeMat, darkNoseMat, bananaSkinMat, bananaPulpMat, bananaTipMat };
}

function buildBananaMesh(peeledOpen: boolean): THREE.Group {
  const m = getMonkeyMaterials();
  const grp = new THREE.Group();

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.09, -0.02),
    new THREE.Vector3(0, -0.03, 0.015),
    new THREE.Vector3(0, 0.03, 0.022),
    new THREE.Vector3(0, 0.085, -0.005),
  ]);
  const peelBody = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.021, 7, false), m.bananaSkinMat);
  const botTip = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.022, 6), m.bananaTipMat);
  botTip.position.set(0, -0.10, -0.026);
  botTip.rotation.x = 2.6;
  grp.add(peelBody, botTip);

  if (peeledOpen) {
    // Cream-white exposed top half + 3 curled-down banana skin petals
    const pulp = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.068, 8), m.bananaPulpMat);
    pulp.position.set(0, 0.112, -0.016);
    pulp.rotation.x = -0.25;
    const pulpTip = new THREE.Mesh(new THREE.SphereGeometry(0.015, 7, 5), m.bananaPulpMat);
    pulpTip.position.set(0, 0.145, -0.024);
    grp.add(pulp, pulpTip);

    for (let p = 0; p < 3; p++) {
      const pa = (p / 3) * Math.PI * 2;
      const flapCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(pa) * 0.016, 0.075, Math.sin(pa) * 0.016 - 0.005),
        new THREE.Vector3(Math.cos(pa) * 0.044, 0.082, Math.sin(pa) * 0.044 - 0.005),
        new THREE.Vector3(Math.cos(pa) * 0.058, 0.044, Math.sin(pa) * 0.058 - 0.005),
      ]);
      const flap = new THREE.Mesh(new THREE.TubeGeometry(flapCurve, 7, 0.008, 5, false), m.bananaSkinMat);
      grp.add(flap);
    }
  } else {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.013, 0.026, 6), m.bananaTipMat);
    stem.position.set(0, 0.098, -0.012);
    stem.rotation.x = -0.3;
    grp.add(stem);
  }
  return grp;
}

function buildBananaPeelMesh(): THREE.Group {
  const m = getMonkeyMaterials();
  const grp = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.016, 0.032, 7), m.bananaTipMat);
  stem.position.y = 0.042;
  const collar = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), m.bananaSkinMat);
  collar.scale.set(1.1, 0.7, 1.1);
  collar.position.y = 0.024;
  grp.add(stem, collar);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.35;
    const petalCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.014, 0.024, Math.sin(a) * 0.014),
      new THREE.Vector3(Math.cos(a) * 0.068, 0.022, Math.sin(a) * 0.068),
      new THREE.Vector3(Math.cos(a) * 0.118, 0.005, Math.sin(a) * 0.118),
      new THREE.Vector3(Math.cos(a) * 0.138, 0.016, Math.sin(a) * 0.138),
    ]);
    const petal = new THREE.Mesh(new THREE.TubeGeometry(petalCurve, 8, 0.014, 5, false), m.bananaSkinMat);
    petal.scale.set(1, 0.55, 1);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 5), m.bananaTipMat);
    tip.position.set(Math.cos(a) * 0.140, 0.016, Math.sin(a) * 0.140);
    grp.add(petal, tip);
  }
  return grp;
}

function buildMacaqueRig(
  spec: MonkeyHomeSpec,
  phaseOffset: number,
  worldParent: THREE.Group,
): CourtyardMonkeyController {
  const m = getMonkeyMaterials();

  const root = new THREE.Group();
  root.name = `PashupatiMonkey_${spec.id}`;
  root.userData.noMerge = true;
  root.userData.noSpin = true;
  root.userData.nonCollidable = true;
  root.position.set(spec.x, spec.y, spec.z);
  root.rotation.y = spec.yaw;

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Pelvis & Muscular Haunches (bottom sits cleanly at local y=0 when perched!)
  const pelvisGroup = new THREE.Group();
  pelvisGroup.position.set(0, 0.11, 0);
  bodyPivot.add(pelvisGroup);

  const rumpMesh = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), m.furMat);
  rumpMesh.scale.set(0.96, 0.92, 1.05);
  rumpMesh.castShadow = true;
  pelvisGroup.add(rumpMesh);

  for (const cx of [-0.045, 0.045]) {
    const callosity = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), m.skinMat);
    callosity.scale.set(0.85, 0.85, 0.5);
    callosity.position.set(cx, -0.032, -0.092);
    pelvisGroup.add(callosity);
  }

  // 3-Segment Prehensile S-Curve Tail
  const tailSeg1 = new THREE.Group();
  tailSeg1.position.set(0, 0.02, -0.105);
  const t1Mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.030, 0.17, 8), m.furMat);
  t1Mesh.rotation.x = -Math.PI * 0.5;
  t1Mesh.position.z = -0.08;
  t1Mesh.castShadow = true;
  tailSeg1.add(t1Mesh);

  const tailSeg2 = new THREE.Group();
  tailSeg2.position.set(0, 0, -0.16);
  const t2Mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.024, 0.16, 8), m.furMat);
  t2Mesh.rotation.x = -Math.PI * 0.5;
  t2Mesh.position.z = -0.075;
  tailSeg2.add(t2Mesh);

  const tailSeg3 = new THREE.Group();
  tailSeg3.position.set(0, 0, -0.15);
  const t3Mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.019, 0.14, 7), m.furMat);
  t3Mesh.rotation.x = -Math.PI * 0.5;
  t3Mesh.position.z = -0.068;
  tailSeg3.add(t3Mesh);

  tailSeg2.add(tailSeg3);
  tailSeg1.add(tailSeg2);
  pelvisGroup.add(tailSeg1);

  // Muscular Torso & Cream Chest Ruff
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.06, 0.01);
  pelvisGroup.add(torsoGroup);

  const spineChest = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.16, 6, 12), m.furMat);
  spineChest.scale.set(1.06, 1.0, 0.94);
  spineChest.position.set(0, 0.125, 0.02);
  spineChest.rotation.x = 0.22;
  spineChest.castShadow = true;

  const bellyFront = new THREE.Mesh(new THREE.SphereGeometry(0.084, 12, 10), m.bellyMat);
  bellyFront.scale.set(0.88, 1.38, 0.65);
  bellyFront.position.set(0, 0.115, 0.072);
  bellyFront.rotation.x = 0.22;

  const shoulderMantle = new THREE.Mesh(new THREE.SphereGeometry(0.102, 12, 10), m.furMat);
  shoulderMantle.scale.set(1.16, 0.72, 0.92);
  shoulderMantle.position.set(0, 0.23, 0.04);
  torsoGroup.add(spineChest, bellyFront, shoulderMantle);

  // Anatomical Macaque Head, Pink Muzzle, Ears, Brow Ridge & Hinged Jaw
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.295, 0.072);
  torsoGroup.add(headPivot);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), m.furMat);
  cranium.scale.set(0.95, 0.94, 1.04);
  cranium.position.set(0, 0.045, -0.01);
  cranium.castShadow = true;

  const faceMask = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), m.skinMat);
  faceMask.scale.set(0.94, 0.88, 0.74);
  faceMask.position.set(0, 0.036, 0.052);

  const cheekRuffL = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), m.bellyMat);
  cheekRuffL.scale.set(0.75, 1.15, 0.7);
  cheekRuffL.position.set(-0.068, 0.025, 0.028);
  const cheekRuffR = cheekRuffL.clone();
  cheekRuffR.position.x = 0.068;

  // Smooth organic brow arch & tapered sculpted macaque nose bridge (zero boxy blocks!)
  const browRidge = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.068, 6, 10), m.skinMat);
  browRidge.rotation.z = Math.PI * 0.5;
  browRidge.scale.set(0.85, 1.0, 0.72);
  browRidge.position.set(0, 0.067, 0.075);

  const upperSnout = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), m.skinMat);
  upperSnout.scale.set(0.96, 0.72, 1.25);
  upperSnout.position.set(0, 0.018, 0.092);

  const noseBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.016, 5, 8), m.darkNoseMat);
  noseBridge.position.set(0, 0.036, 0.112);
  noseBridge.rotation.x = -0.32;
  for (const nx of [-0.007, 0.007]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 6, 5), m.darkNoseMat);
    nostril.position.set(nx, 0.025, 0.121);
    headPivot.add(nostril);
  }

  // Articulated Lower Jaw for Realistic Banana Chewing
  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, 0.008, 0.068);
  const mandible = new THREE.Mesh(new THREE.SphereGeometry(0.028, 9, 7), m.skinMat);
  mandible.scale.set(0.90, 0.62, 1.18);
  mandible.position.set(0, -0.008, 0.026);
  jawPivot.add(mandible);

  for (const sx of [-1, 1]) {
    // Expressive eyes
    const eyeSocket = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), m.eyeMat);
    eyeSocket.position.set(sx * 0.027, 0.050, 0.088);
    // Rounded macaque pinna ears
    const earOuter = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), m.skinMat);
    earOuter.scale.set(0.38, 1.08, 0.85);
    earOuter.position.set(sx * 0.085, 0.046, 0.005);
    earOuter.rotation.y = sx * 0.28;
    headPivot.add(eyeSocket, earOuter);
  }

  headPivot.add(cranium, faceMask, cheekRuffL, cheekRuffR, browRidge, upperSnout, noseBridge, jawPivot);

  // Articulated Forelimbs (Upper arm -> Elbow -> Forearm -> Pink Palm, Curled Fingers & Opposable Thumb)
  const makeArm = (side: -1 | 1) => {
    const sideLabel = side < 0 ? 'Left' : 'Right';
    const sh = new THREE.Group();
    sh.position.set(side * 0.115, 0.23, 0.04);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.138, 5, 8), m.furMat);
    upper.position.y = -0.086;
    upper.castShadow = true;

    const el = new THREE.Group();
    el.position.set(0, -0.172, 0);
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.132, 5, 8), m.furMat);
    fore.position.y = -0.084;
    fore.castShadow = true;

    const handGroup = new THREE.Group();
    handGroup.position.set(0, -0.162, 0);

    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.021, 8, 6), m.skinMat);
    palm.scale.set(1.05, 1.15, 0.56);
    palm.position.set(0, -0.012, 0.002);
    handGroup.add(palm);

    // 4 sculpted 2-phalanx curled primate fingers curving toward +Z palm contact
    for (let f = 0; f < 4; f++) {
      const fx = (-0.0135 + f * 0.009) * (side < 0 ? 1 : -1);
      const proxPivot = new THREE.Group();
      proxPivot.position.set(fx, -0.028, 0.006);
      proxPivot.rotation.x = -0.92;
      const proxMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.0048, 0.016, 4, 6), m.skinMat);
      proxMesh.position.y = -0.011;
      proxPivot.add(proxMesh);

      const distPivot = new THREE.Group();
      distPivot.position.set(0, -0.022, 0);
      distPivot.rotation.x = -0.84;
      const distMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.0042, 0.014, 4, 6), m.skinMat);
      distMesh.position.y = -0.009;
      distPivot.add(distMesh);

      if (f === 1) {
        const fingerTipMarker = new THREE.Object3D();
        fingerTipMarker.name = `Monkey${sideLabel}FingerTip_${spec.id}`;
        fingerTipMarker.position.set(0, -0.018, 0);
        distPivot.add(fingerTipMarker);
      }

      proxPivot.add(distPivot);
      handGroup.add(proxPivot);
    }

    // Opposable macaque thumb on medial palm edge
    const thumbPivot = new THREE.Group();
    thumbPivot.position.set(-side * 0.018, -0.012, 0.007);
    thumbPivot.rotation.set(-0.55, 0, side * 0.42);
    const thumbMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.0048, 0.015, 4, 6), m.skinMat);
    thumbMesh.position.y = -0.010;
    thumbPivot.add(thumbMesh);
    handGroup.add(thumbPivot);

    // Inner palm skin contact marker used to lock hands onto branch bark
    const gripMarker = new THREE.Object3D();
    gripMarker.name = `Monkey${sideLabel}HandGrip_${spec.id}`;
    gripMarker.position.set(0, -0.016, 0.012);
    handGroup.add(gripMarker);

    el.add(fore, handGroup);
    sh.add(upper, el);
    torsoGroup.add(sh);
    return { sh, el, hand: handGroup };
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // Detailed Ripe Partially-Peeled Banana gripped in Right Hand & oriented toward mouth
  const handBanana = buildBananaMesh(true);
  handBanana.name = `MonkeyHandBanana_${spec.id}`;
  handBanana.scale.setScalar(0.88);
  handBanana.position.set(-0.008, -0.174, 0.024);
  handBanana.rotation.set(0.32, -0.15, 0.18);
  const pulpTipMarker = new THREE.Object3D();
  pulpTipMarker.name = `MonkeyBananaPulpTip_${spec.id}`;
  pulpTipMarker.position.set(0, 0.145, -0.024);
  handBanana.add(pulpTipMarker);
  armR.el.add(handBanana);

  // Articulated Hind Legs (Hip -> Thigh -> Knee -> Shin -> Gripping Foot & Toes)
  const makeLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.088, -0.015, 0.03);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.11, 5, 8), m.furMat);
    thigh.rotation.x = Math.PI * 0.42;
    thigh.position.set(0, -0.025, 0.068);
    thigh.castShadow = true;

    const knee = new THREE.Group();
    knee.position.set(0, -0.04, 0.135);
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.11, 5, 8), m.furMat);
    shin.position.set(0, -0.065, 0);
    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.056, 4, 7), m.skinMat);
    foot.rotation.x = Math.PI * 0.5;
    foot.scale.set(1.25, 1.0, 0.65);
    foot.position.set(0, -0.125, 0.030);
    knee.add(shin, foot);
    hip.add(thigh, knee);
    pelvisGroup.add(hip);
    return { hip, knee };
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  // Dedicated Projectiles in World Courtyard Space (scaled 1.45x with crisp ground contact shadow disc)
  const bananaProjectile = buildBananaMesh(true);
  bananaProjectile.name = `MonkeyBananaProj_${spec.id}`;
  bananaProjectile.scale.setScalar(1.45);
  bananaProjectile.userData.noMerge = true;
  bananaProjectile.userData.nonCollidable = true;
  bananaProjectile.visible = false;
  worldParent.add(bananaProjectile);

  const peelProjectile = buildBananaPeelMesh();
  peelProjectile.name = `MonkeyPeelProj_${spec.id}`;
  peelProjectile.scale.setScalar(1.45);
  peelProjectile.userData.noMerge = true;
  peelProjectile.userData.nonCollidable = true;
  peelProjectile.visible = false;
  worldParent.add(peelProjectile);

  const projShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.18, 14),
    new THREE.MeshBasicMaterial({
      color: 0x0b0b10,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  projShadow.rotation.x = -Math.PI * 0.5;
  projShadow.userData.noMerge = true;
  projShadow.userData.nonCollidable = true;
  projShadow.visible = false;
  worldParent.add(projShadow);

  worldParent.add(root);

  return {
    id: spec.id,
    spec,
    root,
    bodyPivot,
    pelvisGroup,
    torsoGroup,
    headPivot,
    jawPivot,
    leftShoulder: armL.sh,
    leftElbow: armL.el,
    rightShoulder: armR.sh,
    rightElbow: armR.el,
    leftHip: legL.hip,
    leftKnee: legL.knee,
    rightHip: legR.hip,
    rightKnee: legR.knee,
    tailSeg1,
    tailSeg2,
    tailSeg3,
    handBanana,
    bananaProjectile,
    peelProjectile,
    projShadow,
    phase: 'eating',
    phaseTimer: 0,
    phaseDuration: 0,
    cooldownTimer: 0,
    startPos: new THREE.Vector3(spec.x, spec.y, spec.z),
    targetPos: new THREE.Vector3(spec.x, spec.y, spec.z),
    startYaw: spec.yaw,
    targetYaw: spec.yaw,
    projVel: new THREE.Vector3(),
    projActive: 'none',
    projSettledTimer: 0,
    projGroundY: spec.y,
    hasThrownInPhase: false,
    chatterTimer: 2.2 + phaseOffset,
    shoulderChatterTimer: 1.5,
    phaseOffset,
  };
}

function poseMacaqueSittingEating(mk: CourtyardMonkeyController, t: number): void {
  const ph = mk.phaseOffset;
  const biteCycle = Math.sin(t * 2.8 + ph);
  const armBring = THREE.MathUtils.clamp(biteCycle * 0.5 + 0.5, 0, 1);

  mk.handBanana.visible = true;
  mk.bodyPivot.rotation.set(0, 0, 0);
  mk.pelvisGroup.position.set(0, 0.11, 0);
  mk.torsoGroup.rotation.set(0.14, Math.sin(t * 1.1 + ph) * 0.06, 0);

  // Adduct right shoulder inward (-X, +Z) & flex elbow sharply so peeled banana pulp reaches the mouth directly
  mk.rightShoulder.rotation.set(-0.92 - armBring * 0.20, -0.22, -0.38);
  mk.rightElbow.rotation.set(-1.46 - armBring * 0.30, 0.05, -0.28);
  // Left hand rests lightly on knee/stone coping
  mk.leftShoulder.rotation.set(-0.35, -0.1, 0.18);
  mk.leftElbow.rotation.set(-0.45, 0, 0);

  // Seated flexed legs cleanly gripping stone surface
  mk.leftHip.rotation.set(-0.45, -0.22, 0.12);
  mk.leftKnee.rotation.set(0.62, 0, 0);
  mk.rightHip.rotation.set(-0.45, 0.22, -0.12);
  mk.rightKnee.rotation.set(0.62, 0, 0);

  // Head leans forward toward peeled banana tip while jaw chews rhythmically
  const chew = armBring > 0.55 ? Math.abs(Math.sin(t * 10.5 + ph)) * 0.26 : 0.04;
  mk.jawPivot.rotation.x = chew;
  mk.headPivot.rotation.set(0.18 + armBring * 0.14, Math.sin(t * 0.9 + ph) * 0.14, 0);

  // Expressive S-curl tail sway
  mk.tailSeg1.rotation.set(0.32 + Math.sin(t * 1.8 + ph) * 0.12, Math.sin(t * 1.3 + ph) * 0.26, 0);
  mk.tailSeg2.rotation.set(0.38, Math.sin(t * 1.6 + ph) * 0.22, 0);
  mk.tailSeg3.rotation.set(-0.28, Math.cos(t * 1.9 + ph) * 0.24, 0);
}

function poseMacaqueThrowing(mk: CourtyardMonkeyController, u: number): void {
  const whip = Math.sin(Math.min(1, u * 1.25) * Math.PI);
  mk.bodyPivot.rotation.set(0, 0, 0);
  mk.pelvisGroup.position.set(0, 0.11, 0);
  mk.torsoGroup.rotation.set(-0.18 + u * 0.42, -0.35 + u * 0.65, 0);
  mk.headPivot.rotation.set(-0.1, 0.12, 0);
  mk.jawPivot.rotation.x = whip * 0.35; // screech mouth open!
  // Right arm cocks back then flings forward cleanly
  mk.rightShoulder.rotation.set(-2.3 + u * 2.1, -0.2, -0.35);
  mk.rightElbow.rotation.set(-0.45 + u * 0.35, 0, 0);
  mk.leftShoulder.rotation.set(-0.6, 0, 0.35);
  mk.leftElbow.rotation.set(-0.5, 0, 0);
  mk.leftHip.rotation.set(-0.25, -0.15, 0.1);
  mk.rightHip.rotation.set(-0.25, 0.15, -0.1);
  mk.leftKnee.rotation.set(0.35, 0, 0);
  mk.rightKnee.rotation.set(0.35, 0, 0);
  mk.tailSeg1.rotation.set(0.65, 0, 0);
  mk.tailSeg2.rotation.set(0.35, 0, 0);
}

function poseMacaqueLeaping(mk: CourtyardMonkeyController, u: number, pelvisTargetY = 0.11): void {
  const stretch = Math.sin(u * Math.PI);
  mk.bodyPivot.rotation.set(0, 0, 0);
  mk.pelvisGroup.position.set(
    0,
    u > 0.65 ? THREE.MathUtils.lerp(0.11, pelvisTargetY, (u - 0.65) / 0.35) : 0.11,
    0,
  );
  mk.torsoGroup.rotation.set(0.45 * stretch, 0, 0);
  mk.headPivot.rotation.set(-0.28 * stretch, 0, 0);
  mk.jawPivot.rotation.x = 0.08;
  mk.leftShoulder.rotation.set(-2.35 * stretch - 0.5, 0, 0.18 * (1 - u));
  mk.rightShoulder.rotation.set(-2.35 * stretch - 0.5, 0, -0.18 * (1 - u));
  mk.leftElbow.rotation.set(-0.35, 0, 0);
  mk.rightElbow.rotation.set(-0.35, 0, 0);
  mk.leftHip.rotation.set(0.6 * stretch, -0.12, 0);
  mk.rightHip.rotation.set(0.6 * stretch, 0.12, 0);
  mk.leftKnee.rotation.set(0.3, 0, 0);
  mk.rightKnee.rotation.set(0.3, 0, 0);
  mk.tailSeg1.rotation.set(-0.45, Math.sin(u * 8) * 0.25, 0);
  mk.tailSeg2.rotation.set(-0.2, 0, 0);
  mk.tailSeg3.rotation.set(0.25, 0, 0);
}

function poseMacaqueHangingBranch(mk: CourtyardMonkeyController, t: number): void {
  const ph = mk.phaseOffset;
  const branchR = mk.spec.branchRadius ?? 0.050;
  mk.handBanana.visible = false;

  // Pivot entire rig around bodyPivot X (the exact branch centerline) so gripping palms stay locked to bark!
  const pendulumSwing = Math.sin(t * 2.2 + ph) * 0.14;
  mk.bodyPivot.rotation.set(pendulumSwing, 0, 0);

  // Solve pelvis offset directly from forearm FK so palm grip markers land on upper-front bark (R*0.96, R*0.48)
  mk.torsoGroup.rotation.set(0, 0, 0);
  mk.pelvisGroup.position.set(0, branchR * 0.96 - 0.624, branchR * 0.48 - 0.0337);

  mk.headPivot.rotation.set(0.20, Math.sin(t * 1.6 + ph) * 0.34, 0);
  mk.jawPivot.rotation.x = 0.06 + Math.max(0, Math.sin(t * 3.1 + ph)) * 0.12;

  // Both arms reach straight up from front-below and hook elbows/curled fingers cleanly over top of branch
  mk.leftShoulder.rotation.set(-2.88, 0, 0);
  mk.rightShoulder.rotation.set(-2.88, 0, 0);
  mk.leftElbow.rotation.set(-0.54, 0, 0);
  mk.rightElbow.rotation.set(-0.54, 0, 0);

  // Relaxed dangling knees kicking gently in rhythm with pendulum swing
  mk.leftHip.rotation.set(0.22 + Math.sin(t * 2.5 + ph) * 0.16, -0.1, 0.08);
  mk.rightHip.rotation.set(0.22 - Math.sin(t * 2.5 + ph) * 0.16, 0.1, -0.08);
  mk.leftKnee.rotation.set(0.75 + Math.cos(t * 2.1 + ph) * 0.2, 0, 0);
  mk.rightKnee.rotation.set(0.75 - Math.cos(t * 2.1 + ph) * 0.2, 0, 0);

  mk.tailSeg1.rotation.set(-0.55, Math.sin(t * 2.0 + ph) * 0.32, 0);
  mk.tailSeg2.rotation.set(-0.32, Math.cos(t * 2.0 + ph) * 0.24, 0);
  mk.tailSeg3.rotation.set(0.55, 0, 0);
}

function poseMacaqueOnShoulder(mk: CourtyardMonkeyController, t: number): void {
  const ph = mk.phaseOffset;
  mk.handBanana.visible = false;
  mk.bodyPivot.rotation.set(0, 0, 0);
  mk.pelvisGroup.position.set(0, 0.09, 0);
  mk.torsoGroup.rotation.set(0.16, -0.12 + Math.sin(t * 1.9 + ph) * 0.08, Math.sin(t * 2.4) * 0.05);
  // Peeks eagerly forward & turns toward player's face occasionally
  mk.headPivot.rotation.set(0.04, Math.sin(t * 1.4 + ph) * 0.32, 0);
  mk.jawPivot.rotation.x = Math.max(0, Math.sin(t * 4.5 + ph)) * 0.10;

  // Left arm reaches slightly inward toward collar/shoulder strap for balance; right paws playfully
  mk.leftShoulder.rotation.set(-0.72, 0.25, 0.22);
  mk.leftElbow.rotation.set(-0.85, 0, 0);
  mk.rightShoulder.rotation.set(-0.58 + Math.sin(t * 3.0 + ph) * 0.16, -0.15, -0.18);
  mk.rightElbow.rotation.set(-0.92, 0, 0);

  mk.leftHip.rotation.set(-0.62, -0.25, 0.12);
  mk.rightHip.rotation.set(-0.62, 0.25, -0.12);
  mk.leftKnee.rotation.set(0.95, 0, 0);
  mk.rightKnee.rotation.set(0.95, 0, 0);

  // Tail drapes down behind player's shoulder gently swinging
  mk.tailSeg1.rotation.set(-0.48, Math.sin(t * 2.6 + ph) * 0.28, 0);
  mk.tailSeg2.rotation.set(-0.22, Math.cos(t * 2.3 + ph) * 0.24, 0);
  mk.tailSeg3.rotation.set(0.32, 0, 0);
}

function computeSpatialPanAndGain(
  srcX: number,
  srcY: number,
  srcZ: number,
  playerX: number,
  playerY: number,
  playerZ: number,
  fwdX: number,
  fwdZ: number,
  maxDist = 16.0,
): { pan: number; distanceGain: number } {
  const dx = srcX - playerX;
  const dy = srcY - (playerY + 1.45);
  const dz = srcZ - playerZ;
  const dist = Math.hypot(dx, dy, dz);
  if (dist < 0.08) return { pan: 0, distanceGain: 1 };
  // Right vector = cross(fwd, up) = (-fwdZ, 0, fwdX)
  const fLen = Math.hypot(fwdX, fwdZ) || 1;
  const fx = fwdX / fLen;
  const fz = fwdZ / fLen;
  const rx = -fz;
  const rz = fx;
  const pan = THREE.MathUtils.clamp((dx * rx + dz * rz) / dist, -1, 1);
  const distanceGain = THREE.MathUtils.clamp(1 - dist / maxDist, 0.12, 1);
  return { pan, distanceGain };
}

function computePlayerShoulderPos(
  playerX: number,
  playerY: number,
  playerZ: number,
  playerBodyYaw: number | undefined,
  fwdX: number,
  fwdZ: number,
  isFirstPerson: boolean | undefined,
  out: THREE.Vector3,
): void {
  if (isFirstPerson) {
    const fLen = Math.hypot(fwdX, fwdZ) || 1;
    const fx = fwdX / fLen;
    const fz = fwdZ / fLen;
    // Right of view = (-fz, fx)
    const rx = -fz;
    const rz = fx;
    out.set(playerX + rx * 0.36 + fx * 0.24, playerY + 1.32, playerZ + rz * 0.36 + fz * 0.24);
  } else {
    const yaw = typeof playerBodyYaw === 'number' ? playerBodyYaw : Math.atan2(fwdX, fwdZ);
    // Character model local right shoulder (+0.31, 1.50, 0.03) rotated around Y by playerYaw
    const s = Math.sin(yaw);
    const c = Math.cos(yaw);
    const lx = 0.31;
    const lz = 0.03;
    out.set(playerX + lx * c + lz * s, playerY + 1.49, playerZ - lx * s + lz * c);
  }
}

export function buildDetailedCourtyardMonkeys(
  courtyardY: number,
  chautaraBuilds: ReadonlyArray<ChautaraTreeBuild>,
): CourtyardMonkeysBuild {
  const group = new THREE.Group();
  group.name = 'PashupatiCourtyardMonkeys';
  group.userData.noMerge = true;
  group.userData.nonCollidable = true;

  // Pick the horizontal branch-hang bough on each Chautara tree closest to the monkey's seated spot
  const pickBranchSpec = (
    tree: ChautaraTreeBuild | undefined,
    seatX: number,
    seatZ: number,
    fallbackX: number,
    fallbackZ: number,
    fallbackYaw: number,
  ): ChautaraBranchHangSpec => {
    const specs = tree?.branchHangSpecs;
    if (specs && specs.length > 0) {
      let best = specs[0];
      let bestD = Infinity;
      for (const s of specs) {
        const d = Math.hypot(s.pos.x - seatX, s.pos.z - seatZ);
        if (d < bestD) {
          bestD = d;
          best = s;
        }
      }
      return best;
    }
    return {
      pos: new THREE.Vector3(fallbackX, 3.45, fallbackZ),
      yaw: fallbackYaw,
      radius: 0.050,
    };
  };

  const tree0Hang = pickBranchSpec(chautaraBuilds[0], -38.15, 21.95, -38.0, 22.4, 0);
  const tree1Hang = pickBranchSpec(chautaraBuilds[1], 32.0, -36.15, 32.0, -36.5, 0);
  const tree2Hang = pickBranchSpec(chautaraBuilds[2], 32.0, 36.15, 32.0, 36.5, Math.PI);

  const monkeySpecs: MonkeyHomeSpec[] = [
    {
      id: 'monkey-chautara-sw',
      x: -38.15,
      y: courtyardY + 0.97,
      z: 21.95,
      yaw: Math.PI,
      branchHangX: tree0Hang.pos.x,
      branchHangY: courtyardY + tree0Hang.pos.y,
      branchHangZ: tree0Hang.pos.z,
      branchYaw: tree0Hang.yaw,
      branchRadius: tree0Hang.radius,
      prefersTreeBranch: true,
      homeTreeId: chautaraBuilds[0]?.treeId ?? 'rudraksha-w-s',
      homeTreeSpecies: chautaraBuilds[0]?.species ?? 'rudraksha',
      homeTreeX: chautaraBuilds[0]?.localX ?? -38.0,
      homeTreeZ: chautaraBuilds[0]?.localZ ?? 24.0,
      homeTreePlatformHalf: 2.3,
    },
    {
      id: 'monkey-chautara-ne',
      x: 32.0,
      y: courtyardY + 0.97,
      z: -36.15,
      yaw: 0,
      branchHangX: tree1Hang.pos.x,
      branchHangY: courtyardY + tree1Hang.pos.y,
      branchHangZ: tree1Hang.pos.z,
      branchYaw: tree1Hang.yaw,
      branchRadius: tree1Hang.radius,
      prefersTreeBranch: true,
      homeTreeId: chautaraBuilds[1]?.treeId ?? 'bel-e-n',
      homeTreeSpecies: chautaraBuilds[1]?.species ?? 'bel',
      homeTreeX: chautaraBuilds[1]?.localX ?? 32.0,
      homeTreeZ: chautaraBuilds[1]?.localZ ?? -38.0,
      homeTreePlatformHalf: 2.2,
    },
    {
      id: 'monkey-chautara-se',
      x: 32.0,
      y: courtyardY + 0.97,
      z: 36.15,
      yaw: Math.PI,
      branchHangX: tree2Hang.pos.x,
      branchHangY: courtyardY + tree2Hang.pos.y,
      branchHangZ: tree2Hang.pos.z,
      branchYaw: tree2Hang.yaw,
      branchRadius: tree2Hang.radius,
      prefersTreeBranch: true,
      homeTreeId: chautaraBuilds[2]?.treeId ?? 'rudraksha-e-s',
      homeTreeSpecies: chautaraBuilds[2]?.species ?? 'rudraksha',
      homeTreeX: chautaraBuilds[2]?.localX ?? 32.0,
      homeTreeZ: chautaraBuilds[2]?.localZ ?? 38.0,
      homeTreePlatformHalf: 2.2,
    },
    {
      id: 'monkey-ghanta-eave',
      x: -25.0,
      y: courtyardY + 4.02,
      z: 16.0,
      yaw: 0,
      // South coffered Sal-wood ceiling joist `jx` (0.13m x 0.12m running strictly along X at z=14+1.02)
      branchHangX: -25.55,
      branchHangY: courtyardY + 3.98,
      branchHangZ: 15.02,
      branchYaw: 0,
      branchRadius: 0.062,
      prefersTreeBranch: false,
      homeTreePlatformHalf: 0.9,
    },
  ];

  const monkeys = monkeySpecs.map((spec, idx) => buildMacaqueRig(spec, idx * 1.47, group));

  const update = (
    env: BirdEnvironmentState & {
      playerLocalX?: number;
      playerLocalZ?: number;
      worldOriginX?: number;
      worldOriginZ?: number;
      playerBodyYaw?: number;
      isFirstPerson?: boolean;
      onMonkeySfx?: (evt: MonkeySoundEvent) => void;
      onTreeSfx?: (evt: TreeSoundEvent) => void;
      randomFn?: () => number;
    },
    cY: number,
  ) => {
    const t = env.elapsed;
    const dt = Math.min(0.05, Math.max(0.005, env.dt ?? 0.016));
    const rand = env.randomFn ?? Math.random;
    const originX = env.worldOriginX ?? 0;
    const originZ = env.worldOriginZ ?? 0;
    const pX =
      typeof env.playerLocalX === 'number'
        ? env.playerLocalX
        : typeof env.playerX === 'number'
          ? env.playerX - originX
          : 9999;
    const pZ =
      typeof env.playerLocalZ === 'number'
        ? env.playerLocalZ
        : typeof env.playerZ === 'number'
          ? env.playerZ - originZ
          : 9999;
    const pY = typeof env.playerY === 'number' ? env.playerY : cY;
    const fX = env.playerForwardX ?? 0;
    const fZ = env.playerForwardZ ?? -1;
    const hasPlayer = pX < 5000 && (env.isPlaying ?? true);

    const emitSfx = (mk: CourtyardMonkeyController, kind: MonkeySoundEvent['kind']) => {
      if (!env.onMonkeySfx || !hasPlayer) return;
      const { pan, distanceGain } = computeSpatialPanAndGain(
        mk.root.position.x,
        mk.root.position.y + 0.35,
        mk.root.position.z,
        pX,
        pY,
        pZ,
        fX,
        fZ,
      );
      if (distanceGain <= 0.08 && kind !== 'shoulder_hop' && kind !== 'shoulder_drop') return;
      // Pass real world coordinates so Web Audio HRTF PannerNode localizes right on the monkey
      env.onMonkeySfx({
        monkeyId: mk.id,
        kind,
        x: originX + mk.root.position.x,
        y: mk.root.position.y + 0.35,
        z: originZ + mk.root.position.z,
        pan,
        distanceGain,
      });
    };

    const emitBranchTreeSfx = (
      mk: CourtyardMonkeyController,
      kind: TreeSoundEvent['kind'],
    ) => {
      if (!env.onTreeSfx || !hasPlayer || !mk.spec.prefersTreeBranch) return;
      const { pan, distanceGain } = computeSpatialPanAndGain(
        mk.spec.branchHangX,
        mk.spec.branchHangY,
        mk.spec.branchHangZ,
        pX,
        pY,
        pZ,
        fX,
        fZ,
        18.0,
      );
      if (distanceGain <= 0.06) return;
      env.onTreeSfx({
        treeId: mk.spec.homeTreeId ?? mk.id,
        species: mk.spec.homeTreeSpecies ?? 'rudraksha',
        kind,
        x: originX + mk.spec.branchHangX,
        y: mk.spec.branchHangY,
        z: originZ + mk.spec.branchHangZ,
        pan,
        distanceGain,
        windStrength: Math.max(0.4, env.windSpeed ?? 0.6),
      });
    };

    const someoneOnShoulder = monkeys.some(
      (m) => m.phase === 'on_shoulder' || m.phase === 'leaping_to_shoulder',
    );

    for (const mk of monkeys) {
      mk.cooldownTimer = Math.max(0, mk.cooldownTimer - dt);
      mk.phaseTimer += dt;

      // Step active thrown banana/peel projectile physics
      if (mk.projActive !== 'none') {
        const projMesh = mk.projActive === 'banana' ? mk.bananaProjectile : mk.peelProjectile;
        if (projMesh.position.y > mk.projGroundY + 0.005 || mk.projVel.y > 0) {
          mk.projVel.y -= 11.5 * dt;
          projMesh.position.addScaledVector(mk.projVel, dt);
          projMesh.rotation.x += dt * 7.2;
          projMesh.rotation.z += dt * 5.1;
          mk.projShadow.visible = true;
          mk.projShadow.position.set(projMesh.position.x, cY + 0.008, projMesh.position.z);
          const airScale = THREE.MathUtils.clamp(1.15 - (projMesh.position.y - cY) * 0.28, 0.4, 1.0);
          mk.projShadow.scale.setScalar(airScale);
          if (projMesh.position.y <= mk.projGroundY) {
            projMesh.position.y = mk.projGroundY;
            mk.projVel.set(0, 0, 0);
            projMesh.rotation.set(
              mk.projActive === 'banana' ? Math.PI * 0.48 : 0,
              rand() * Math.PI * 2,
              mk.projActive === 'banana' ? 0.14 : 0,
            );
            mk.projShadow.position.set(projMesh.position.x, cY + 0.008, projMesh.position.z);
            mk.projShadow.scale.setScalar(1.0);
            mk.projSettledTimer = 42.0;
            emitSfx(mk, mk.projActive === 'banana' ? 'banana_splat' : 'peel_splat');
          }
        } else {
          mk.projSettledTimer -= dt;
          if (mk.projSettledTimer <= 0) {
            projMesh.visible = false;
            mk.projShadow.visible = false;
            mk.projActive = 'none';
          }
        }
      }

      const distToHome = hasPlayer
        ? Math.hypot(pX - mk.spec.x, pZ - mk.spec.z)
        : 999;
      const distGroundCheck = hasPlayer && Math.abs(pY - cY) < 2.2;

      if (mk.phase === 'eating') {
        mk.root.position.set(mk.spec.x, mk.spec.y, mk.spec.z);
        mk.root.rotation.y = mk.spec.yaw;
        poseMacaqueSittingEating(mk, t);

        if (distGroundCheck && distToHome < 9.5) {
          mk.chatterTimer -= dt;
          if (mk.chatterTimer <= 0) {
            mk.chatterTimer = 3.2 + rand() * 2.5;
            emitSfx(mk, 'eat_chatter');
          }
        }

        // Trigger reaction when player walks very near!
        const triggerRadius = mk.spec.prefersTreeBranch ? 3.45 : 3.2;
        if (distGroundCheck && distToHome <= triggerRadius && mk.cooldownTimer <= 0) {
          const canShoulder = !someoneOnShoulder && mk.spec.prefersTreeBranch;
          const chooseShoulder = canShoulder && rand() < 0.5;
          mk.phase = chooseShoulder ? 'throwing_peel' : 'throwing_banana';
          mk.phaseTimer = 0;
          mk.phaseDuration = 0.36;
          mk.hasThrownInPhase = false;
          mk.bananaProjectile.visible = false;
          mk.peelProjectile.visible = false;
          mk.projShadow.visible = false;
          mk.projActive = 'none';
          mk.targetYaw = Math.atan2(pX - mk.spec.x, pZ - mk.spec.z);
          mk.startYaw = mk.root.rotation.y;
          emitSfx(mk, 'screech_throw');
        }
      } else if (mk.phase === 'throwing_banana' || mk.phase === 'throwing_peel') {
        const u = Math.min(1, mk.phaseTimer / mk.phaseDuration);
        mk.root.rotation.y = THREE.MathUtils.lerp(mk.startYaw, mk.targetYaw, Math.min(1, u * 2.2));
        poseMacaqueThrowing(mk, u);

        // Release projectile mid-throw onto visible open courtyard flagstones in front of player (never inside Chautara stone!)
        if (u >= 0.45 && !mk.hasThrownInPhase) {
          mk.hasThrownInPhase = true;
          const isPeel = mk.phase === 'throwing_peel';
          mk.handBanana.visible = false;
          const proj = isPeel ? mk.peelProjectile : mk.bananaProjectile;
          proj.visible = true;
          proj.position.set(mk.spec.x, mk.spec.y + 0.42, mk.spec.z);

          const platCenterX = mk.spec.homeTreeX ?? mk.spec.x;
          const platCenterZ = mk.spec.homeTreeZ ?? mk.spec.z;
          const platHalf = mk.spec.homeTreePlatformHalf ?? 1.8;
          const dirX = pX - platCenterX;
          const dirZ = pZ - platCenterZ;
          const distFromPlat = Math.hypot(dirX, dirZ) || 1;
          const ux = dirX / distFromPlat;
          const uz = dirZ / distFromPlat;
          // Land clearly on open flagstones right between monkey and player, outside Chautara masonry
          const clearRadius = Math.max(platHalf + 0.85, distFromPlat - 0.75);
          const sideX = -uz * (rand() - 0.5) * 0.55;
          const sideZ = ux * (rand() - 0.5) * 0.55;
          const landX = platCenterX + ux * clearRadius + sideX;
          const landZ = platCenterZ + uz * clearRadius + sideZ;

          const flightT = 0.48;
          mk.projGroundY = isPeel ? cY + 0.022 : cY + 0.056;
          mk.projVel.set(
            (landX - proj.position.x) / flightT,
            (mk.projGroundY - proj.position.y + 0.5 * 11.5 * flightT * flightT) / flightT,
            (landZ - proj.position.z) / flightT,
          );
          mk.projActive = isPeel ? 'peel' : 'banana';
        }

        if (mk.phaseTimer >= mk.phaseDuration) {
          mk.startPos.copy(mk.root.position);
          mk.startYaw = mk.root.rotation.y;
          mk.phaseTimer = 0;
          if (mk.phase === 'throwing_banana') {
            mk.phase = 'leaping_to_branch';
            mk.phaseDuration = 0.48;
            mk.targetPos.set(mk.spec.branchHangX, mk.spec.branchHangY, mk.spec.branchHangZ);
            mk.targetYaw = mk.spec.branchYaw;
          } else {
            mk.phase = 'leaping_to_shoulder';
            mk.phaseDuration = 0.42;
            computePlayerShoulderPos(
              pX,
              pY,
              pZ,
              env.playerBodyYaw,
              fX,
              fZ,
              env.isFirstPerson,
              mk.targetPos,
            );
            mk.targetYaw = typeof env.playerBodyYaw === 'number' ? env.playerBodyYaw : Math.atan2(fX, fZ);
          }
        }
      } else if (mk.phase === 'leaping_to_branch') {
        const u = Math.min(1, mk.phaseTimer / mk.phaseDuration);
        const smooth = u * u * (3 - 2 * u);
        mk.root.position.lerpVectors(mk.startPos, mk.targetPos, smooth);
        mk.root.position.y += Math.sin(u * Math.PI) * 0.65;
        mk.root.rotation.y = THREE.MathUtils.lerp(mk.startYaw, mk.targetYaw, smooth);
        poseMacaqueLeaping(mk, u, (mk.spec.branchRadius ?? 0.05) * 0.96 - 0.624);
        if (mk.phaseTimer >= mk.phaseDuration) {
          mk.root.position.copy(mk.targetPos);
          mk.phase = 'hanging_branch';
          mk.phaseTimer = 0;
          emitSfx(mk, 'branch_grab');
          emitBranchTreeSfx(mk, 'branch_creak');
        }
      } else if (mk.phase === 'hanging_branch') {
        mk.root.position.set(mk.spec.branchHangX, mk.spec.branchHangY, mk.spec.branchHangZ);
        mk.root.rotation.y = mk.spec.branchYaw;
        poseMacaqueHangingBranch(mk, t);

        if (mk.phaseTimer >= 1.5 && (!hasPlayer || distToHome > 6.2)) {
          mk.startPos.copy(mk.root.position);
          mk.targetPos.set(mk.spec.x, mk.spec.y, mk.spec.z);
          mk.startYaw = mk.root.rotation.y;
          mk.targetYaw = mk.spec.yaw;
          mk.phase = 'returning_from_branch';
          mk.phaseTimer = 0;
          mk.phaseDuration = 0.52;
          emitBranchTreeSfx(mk, 'fruit_rustle');
        }
      } else if (mk.phase === 'leaping_to_shoulder') {
        computePlayerShoulderPos(
          pX,
          pY,
          pZ,
          env.playerBodyYaw,
          fX,
          fZ,
          env.isFirstPerson,
          _mScratchA,
        );
        const u = Math.min(1, mk.phaseTimer / mk.phaseDuration);
        const smooth = u * u * (3 - 2 * u);
        mk.root.position.lerpVectors(mk.startPos, _mScratchA, smooth);
        mk.root.position.y += Math.sin(u * Math.PI) * 0.55;
        const pFaceYaw = typeof env.playerBodyYaw === 'number' ? env.playerBodyYaw : Math.atan2(fX, fZ);
        mk.root.rotation.y = THREE.MathUtils.lerp(mk.startYaw, pFaceYaw, smooth);
        poseMacaqueLeaping(mk, u);

        if (mk.phaseTimer >= mk.phaseDuration) {
          mk.root.position.copy(_mScratchA);
          mk.phase = 'on_shoulder';
          mk.phaseTimer = 0;
          mk.shoulderChatterTimer = 1.6;
          emitSfx(mk, 'shoulder_hop');
        }
      } else if (mk.phase === 'on_shoulder') {
        computePlayerShoulderPos(
          pX,
          pY,
          pZ,
          env.playerBodyYaw,
          fX,
          fZ,
          env.isFirstPerson,
          _mScratchA,
        );
        mk.root.position.copy(_mScratchA);
        const pFaceYaw = typeof env.playerBodyYaw === 'number' ? env.playerBodyYaw : Math.atan2(fX, fZ);
        mk.root.rotation.y = pFaceYaw;
        poseMacaqueOnShoulder(mk, t);

        mk.shoulderChatterTimer -= dt;
        if (mk.shoulderChatterTimer <= 0) {
          mk.shoulderChatterTimer = 2.6 + rand() * 2.0;
          emitSfx(mk, 'shoulder_chatter');
        }

        // Fall/hop off shoulder once player moves past near area (> 8.5m from monkey's home spot)
        if (mk.phaseTimer >= 1.6 && (!hasPlayer || distToHome > 8.5)) {
          mk.startPos.copy(mk.root.position);
          mk.targetPos.set(mk.spec.x, mk.spec.y, mk.spec.z);
          mk.startYaw = mk.root.rotation.y;
          mk.targetYaw = mk.spec.yaw;
          mk.phase = 'falling_from_shoulder';
          mk.phaseTimer = 0;
          mk.phaseDuration = 0.68;
          emitSfx(mk, 'shoulder_drop');
        }
      } else if (mk.phase === 'returning_from_branch' || mk.phase === 'falling_from_shoulder') {
        const u = Math.min(1, mk.phaseTimer / mk.phaseDuration);
        const smooth = u * u * (3 - 2 * u);
        mk.root.position.lerpVectors(mk.startPos, mk.targetPos, smooth);
        mk.root.position.y += Math.sin(u * Math.PI) * (mk.phase === 'falling_from_shoulder' ? 0.35 : 0.25);
        mk.root.rotation.y = THREE.MathUtils.lerp(mk.startYaw, mk.targetYaw, smooth);
        poseMacaqueLeaping(mk, u);
        if (mk.phaseTimer >= mk.phaseDuration) {
          mk.root.position.set(mk.spec.x, mk.spec.y, mk.spec.z);
          mk.root.rotation.y = mk.spec.yaw;
          mk.phase = 'eating';
          mk.phaseTimer = 0;
          mk.cooldownTimer = 3.2;
          mk.handBanana.visible = true;
          emitSfx(mk, 'eat_chatter');
        }
      }
    }

    void _mScratchB;
    void _mScratchFwd;
    void _mScratchRight;
  };

  return { group, monkeys, update };
}
