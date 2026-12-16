import * as THREE from 'three';

export interface NavMeshVertex {
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
}

export interface HorizontalCollisionResult {
  x: number;
  z: number;
  collided: boolean;
  hitNormalX: number;
  hitNormalZ: number;
}

export interface WallClearanceResult {
  x: number;
  z: number;
  pushed: boolean;
  normalX: number;
  normalZ: number;
}

export interface PhysicsWorldStats {
  floorTriangles: number;
  wallTriangles: number;
  instancedColliders: number;
  navVertices: number;
  floorBvhNodes: number;
  wallBvhNodes: number;
}

export interface SanitizedBarrierBox {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  isFloor: boolean;
  name?: string;
  collisionRole?: string;
}

export interface NamedCollisionBox {
  name: string;
  box: THREE.Box3;
}

export interface HandTrishulCollisionBoundsReport {
  handBoxes: NamedCollisionBox[];
  trishulBoxes: NamedCollisionBox[];
  adjustedCount: number;
  overlaps: number;
}

export interface GeometrySanitizeOptions {
  excludeRoots?: Set<THREE.Object3D>;
  excludeSnapCategories?: boolean;
  reportedTargets?: Array<string | THREE.Object3D>;
  minWallThickness?: number;
  minFloorThickness?: number;
}

export interface GeometrySanitizeReport {
  scannedMeshes: number;
  repairedGeometries: number;
  strippedDegenerateTris: number;
  recomputedNormals: number;
  addedUv1Count: number;
  sanitizedBarriers: number;
  sanitizedBarrierBoxes: SanitizedBarrierBox[];
}

interface FlatBvh {
  nodeCount: number;
  minX: Float32Array;
  minY: Float32Array;
  minZ: Float32Array;
  maxX: Float32Array;
  maxY: Float32Array;
  maxZ: Float32Array;
  leftOrStart: Int32Array;
  rightOrCount: Int32Array; // > 0 => internal (right child index); <= 0 => leaf (-count)
  indices: Int32Array;
}

interface TriList {
  count: number;
  capacity: number;
  ax: Float32Array;
  ay: Float32Array;
  az: Float32Array;
  bx: Float32Array;
  by: Float32Array;
  bz: Float32Array;
  cx: Float32Array;
  cy: Float32Array;
  cz: Float32Array;
  ny: Float32Array;
  minX: Float32Array;
  minY: Float32Array;
  minZ: Float32Array;
  maxX: Float32Array;
  maxY: Float32Array;
  maxZ: Float32Array;
  centX: Float32Array;
  centY: Float32Array;
  centZ: Float32Array;
}

interface InstancedCollider {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  cx: number;
  cz: number;
  radius: number;
}

const LEAF_MAX_PRIMS = 16;
const MAX_BVH_DEPTH = 24;
const NAV_CELL_SIZE = 2.0;

function createTriList(initialCapacity = 2048): TriList {
  return {
    count: 0,
    capacity: initialCapacity,
    ax: new Float32Array(initialCapacity),
    ay: new Float32Array(initialCapacity),
    az: new Float32Array(initialCapacity),
    bx: new Float32Array(initialCapacity),
    by: new Float32Array(initialCapacity),
    bz: new Float32Array(initialCapacity),
    cx: new Float32Array(initialCapacity),
    cy: new Float32Array(initialCapacity),
    cz: new Float32Array(initialCapacity),
    ny: new Float32Array(initialCapacity),
    minX: new Float32Array(initialCapacity),
    minY: new Float32Array(initialCapacity),
    minZ: new Float32Array(initialCapacity),
    maxX: new Float32Array(initialCapacity),
    maxY: new Float32Array(initialCapacity),
    maxZ: new Float32Array(initialCapacity),
    centX: new Float32Array(initialCapacity),
    centY: new Float32Array(initialCapacity),
    centZ: new Float32Array(initialCapacity),
  };
}

function growTriList(list: TriList): void {
  const nextCap = Math.max(256, list.capacity * 2);
  const resize = (arr: Float32Array): Float32Array => {
    const out = new Float32Array(nextCap);
    out.set(arr);
    return out;
  };
  list.ax = resize(list.ax);
  list.ay = resize(list.ay);
  list.az = resize(list.az);
  list.bx = resize(list.bx);
  list.by = resize(list.by);
  list.bz = resize(list.bz);
  list.cx = resize(list.cx);
  list.cy = resize(list.cy);
  list.cz = resize(list.cz);
  list.ny = resize(list.ny);
  list.minX = resize(list.minX);
  list.minY = resize(list.minY);
  list.minZ = resize(list.minZ);
  list.maxX = resize(list.maxX);
  list.maxY = resize(list.maxY);
  list.maxZ = resize(list.maxZ);
  list.centX = resize(list.centX);
  list.centY = resize(list.centY);
  list.centZ = resize(list.centZ);
  list.capacity = nextCap;
}

function pushTri(
  list: TriList,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  cx: number,
  cy: number,
  cz: number,
  ny: number,
): void {
  if (list.count >= list.capacity) {
    growTriList(list);
  }
  const i = list.count++;
  list.ax[i] = ax;
  list.ay[i] = ay;
  list.az[i] = az;
  list.bx[i] = bx;
  list.by[i] = by;
  list.bz[i] = bz;
  list.cx[i] = cx;
  list.cy[i] = cy;
  list.cz[i] = cz;
  list.ny[i] = ny;

  const minX = ax < bx ? (ax < cx ? ax : cx) : bx < cx ? bx : cx;
  const minY = ay < by ? (ay < cy ? ay : cy) : by < cy ? by : cy;
  const minZ = az < bz ? (az < cz ? az : cz) : bz < cz ? bz : cz;
  const maxX = ax > bx ? (ax > cx ? ax : cx) : bx > cx ? bx : cx;
  const maxY = ay > by ? (ay > cy ? ay : cy) : by > cy ? by : cy;
  const maxZ = az > bz ? (az > cz ? az : cz) : bz > cz ? bz : cz;

  list.minX[i] = minX;
  list.minY[i] = minY;
  list.minZ[i] = minZ;
  list.maxX[i] = maxX;
  list.maxY[i] = maxY;
  list.maxZ[i] = maxZ;

  list.centX[i] = (ax + bx + cx) / 3;
  list.centY[i] = (ay + by + cy) / 3;
  list.centZ[i] = (az + bz + cz) / 3;
}

function emptyFlatBvh(): FlatBvh {
  return {
    nodeCount: 0,
    minX: new Float32Array(0),
    minY: new Float32Array(0),
    minZ: new Float32Array(0),
    maxX: new Float32Array(0),
    maxY: new Float32Array(0),
    maxZ: new Float32Array(0),
    leftOrStart: new Int32Array(0),
    rightOrCount: new Int32Array(0),
    indices: new Int32Array(0),
  };
}

function buildFlatBvh(
  count: number,
  minX: Float32Array,
  minY: Float32Array,
  minZ: Float32Array,
  maxX: Float32Array,
  maxY: Float32Array,
  maxZ: Float32Array,
  centX: Float32Array,
  centY: Float32Array,
  centZ: Float32Array,
): FlatBvh {
  if (count === 0) return emptyFlatBvh();

  const indices = new Int32Array(count);
  for (let i = 0; i < count; i++) indices[i] = i;

  let cap = Math.max(64, Math.ceil((count / (LEAF_MAX_PRIMS * 0.5)) * 2 + 16));
  let bMinXArr = new Float32Array(cap);
  let bMinYArr = new Float32Array(cap);
  let bMinZArr = new Float32Array(cap);
  let bMaxXArr = new Float32Array(cap);
  let bMaxYArr = new Float32Array(cap);
  let bMaxZArr = new Float32Array(cap);
  let leftOrStartArr = new Int32Array(cap);
  let rightOrCountArr = new Int32Array(cap);
  let nodeCount = 0;

  const ensureCap = (needed: number): void => {
    if (needed <= cap) return;
    const nextCap = Math.max(needed, cap * 2);
    const growF = (src: Float32Array) => {
      const dst = new Float32Array(nextCap);
      dst.set(src);
      return dst;
    };
    const growI = (src: Int32Array) => {
      const dst = new Int32Array(nextCap);
      dst.set(src);
      return dst;
    };
    bMinXArr = growF(bMinXArr);
    bMinYArr = growF(bMinYArr);
    bMinZArr = growF(bMinZArr);
    bMaxXArr = growF(bMaxXArr);
    bMaxYArr = growF(bMaxYArr);
    bMaxZArr = growF(bMaxZArr);
    leftOrStartArr = growI(leftOrStartArr);
    rightOrCountArr = growI(rightOrCountArr);
    cap = nextCap;
  };

  const allocNodeBounds = (start: number, end: number): number => {
    const nIdx = nodeCount++;
    ensureCap(nodeCount);
    let bMinX = Infinity;
    let bMinY = Infinity;
    let bMinZ = Infinity;
    let bMaxX = -Infinity;
    let bMaxY = -Infinity;
    let bMaxZ = -Infinity;
    for (let k = start; k < end; k++) {
      const idx = indices[k];
      const x0 = minX[idx];
      const y0 = minY[idx];
      const z0 = minZ[idx];
      const x1 = maxX[idx];
      const y1 = maxY[idx];
      const z1 = maxZ[idx];
      if (x0 < bMinX) bMinX = x0;
      if (y0 < bMinY) bMinY = y0;
      if (z0 < bMinZ) bMinZ = z0;
      if (x1 > bMaxX) bMaxX = x1;
      if (y1 > bMaxY) bMaxY = y1;
      if (z1 > bMaxZ) bMaxZ = z1;
    }
    bMinXArr[nIdx] = bMinX;
    bMinYArr[nIdx] = bMinY;
    bMinZArr[nIdx] = bMinZ;
    bMaxXArr[nIdx] = bMaxX;
    bMaxYArr[nIdx] = bMaxY;
    bMaxZArr[nIdx] = bMaxZ;
    leftOrStartArr[nIdx] = start;
    rightOrCountArr[nIdx] = -(end - start);
    return nIdx;
  };

  // Flat job stack: 4 ints per entry (nodeIdx, start, end, depth)
  const stack = new Int32Array((MAX_BVH_DEPTH + 4) * 8);
  let sp = 0;

  allocNodeBounds(0, count);
  stack[sp++] = 0;
  stack[sp++] = 0;
  stack[sp++] = count;
  stack[sp++] = 0;

  while (sp > 0) {
    const depth = stack[--sp];
    const end = stack[--sp];
    const start = stack[--sp];
    const nodeIdx = stack[--sp];

    const primCount = end - start;
    if (primCount <= LEAF_MAX_PRIMS || depth >= MAX_BVH_DEPTH) continue;

    // Centroid bounds to choose split axis
    let cMinX = Infinity;
    let cMinY = Infinity;
    let cMinZ = Infinity;
    let cMaxX = -Infinity;
    let cMaxY = -Infinity;
    let cMaxZ = -Infinity;
    for (let k = start; k < end; k++) {
      const idx = indices[k];
      const cx = centX[idx];
      const cy = centY[idx];
      const cz = centZ[idx];
      if (!Number.isFinite(cx) || !Number.isFinite(cy) || !Number.isFinite(cz)) continue;
      if (cx < cMinX) cMinX = cx;
      if (cy < cMinY) cMinY = cy;
      if (cz < cMinZ) cMinZ = cz;
      if (cx > cMaxX) cMaxX = cx;
      if (cy > cMaxY) cMaxY = cy;
      if (cz > cMaxZ) cMaxZ = cz;
    }

    const spanX = cMaxX - cMinX;
    const spanY = cMaxY - cMinY;
    const spanZ = cMaxZ - cMinZ;
    let centArr = centX;
    let midVal = (cMinX + cMaxX) * 0.5;
    let activeSpan = spanX;
    if (spanY >= spanX && spanY >= spanZ) {
      centArr = centY;
      midVal = (cMinY + cMaxY) * 0.5;
      activeSpan = spanY;
    } else if (spanZ >= spanX && spanZ >= spanY) {
      centArr = centZ;
      midVal = (cMinZ + cMaxZ) * 0.5;
      activeSpan = spanZ;
    }

    if (!Number.isFinite(activeSpan) || !Number.isFinite(midVal) || activeSpan < 1e-5) {
      continue;
    }

    // Partition in place around centroid midpoint with non-finite guard
    let left = start;
    let right = end - 1;
    while (left <= right) {
      while (left <= right) {
        const cv = centArr[indices[left]];
        if (!Number.isFinite(cv) || cv < midVal) left++;
        else break;
      }
      while (left <= right) {
        const cv = centArr[indices[right]];
        if (Number.isFinite(cv) && cv >= midVal) right--;
        else break;
      }
      if (left < right) {
        const tmp = indices[left];
        indices[left] = indices[right];
        indices[right] = tmp;
        left++;
        right--;
      } else {
        break;
      }
    }

    let split = left;
    if (split <= start || split >= end) {
      split = (start + end) >> 1;
    }

    const leftIdx = allocNodeBounds(start, split);
    const rightIdx = allocNodeBounds(split, end);

    leftOrStartArr[nodeIdx] = leftIdx;
    rightOrCountArr[nodeIdx] = rightIdx;

    stack[sp++] = rightIdx;
    stack[sp++] = split;
    stack[sp++] = end;
    stack[sp++] = depth + 1;

    stack[sp++] = leftIdx;
    stack[sp++] = start;
    stack[sp++] = split;
    stack[sp++] = depth + 1;
  }

  return {
    nodeCount,
    minX: bMinXArr,
    minY: bMinYArr,
    minZ: bMinZArr,
    maxX: bMaxXArr,
    maxY: bMaxYArr,
    maxZ: bMaxZArr,
    leftOrStart: leftOrStartArr,
    rightOrCount: rightOrCountArr,
    indices,
  };
}

// Pre-allocated scratch buffers for zero-allocation frame queries
const _travStack = new Int32Array(128);
const _clipInX = new Float64Array(8);
const _clipInY = new Float64Array(8);
const _clipInZ = new Float64Array(8);
const _clipTmpX = new Float64Array(8);
const _clipTmpY = new Float64Array(8);
const _clipTmpZ = new Float64Array(8);
const _clipOutX = new Float64Array(8);
const _clipOutY = new Float64Array(8);
const _clipOutZ = new Float64Array(8);

const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();
const _instMat = new THREE.Matrix4();
const _worldInstMat = new THREE.Matrix4();
const _instBox = new THREE.Box3();
const _localPos = new THREE.Vector3();
const _worldPos = new THREE.Vector3();

function clipYPlane(
  inCount: number,
  inX: Float64Array,
  inY: Float64Array,
  inZ: Float64Array,
  outX: Float64Array,
  outY: Float64Array,
  outZ: Float64Array,
  planeY: number,
  keepAbove: boolean,
): number {
  if (inCount === 0) return 0;
  let outCount = 0;

  let prevX = inX[inCount - 1];
  let prevY = inY[inCount - 1];
  let prevZ = inZ[inCount - 1];
  let prevInside = keepAbove ? prevY >= planeY : prevY <= planeY;

  for (let i = 0; i < inCount; i++) {
    const curX = inX[i];
    const curY = inY[i];
    const curZ = inZ[i];
    const curInside = keepAbove ? curY >= planeY : curY <= planeY;

    if (curInside !== prevInside) {
      const denom = curY - prevY;
      const t = Math.abs(denom) > 1e-8 ? (planeY - prevY) / denom : 0;
      outX[outCount] = prevX + (curX - prevX) * t;
      outY[outCount] = planeY;
      outZ[outCount] = prevZ + (curZ - prevZ) * t;
      outCount++;
    }
    if (curInside) {
      outX[outCount] = curX;
      outY[outCount] = curY;
      outZ[outCount] = curZ;
      outCount++;
    }

    prevX = curX;
    prevY = curY;
    prevZ = curZ;
    prevInside = curInside;
  }

  return outCount;
}

function pointInConvexPolyXZ(
  px: number,
  pz: number,
  polyX: Float64Array,
  polyZ: Float64Array,
  count: number,
): boolean {
  if (count < 3) return false;
  let posSign = 0;
  let negSign = 0;
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % count;
    const ex = polyX[j] - polyX[i];
    const ez = polyZ[j] - polyZ[i];
    const cross = ex * (pz - polyZ[i]) - ez * (px - polyX[i]);
    if (cross > 1e-6) posSign++;
    else if (cross < -1e-6) negSign++;
    if (posSign > 0 && negSign > 0) return false;
  }
  return posSign > 0 || negSign > 0;
}

function sampleTriangleYAtXZ(
  x: number,
  z: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  cx: number,
  cy: number,
  cz: number,
): number | null {
  const v0x = cx - ax;
  const v0z = cz - az;
  const v1x = bx - ax;
  const v1z = bz - az;
  const v2x = x - ax;
  const v2z = z - az;

  const dot00 = v0x * v0x + v0z * v0z;
  const dot01 = v0x * v1x + v0z * v1z;
  const dot02 = v0x * v2x + v0z * v2z;
  const dot11 = v1x * v1x + v1z * v1z;
  const dot12 = v1x * v2x + v1z * v2z;

  const denom = dot00 * dot11 - dot01 * dot01;
  if (Math.abs(denom) < 1e-9) return null;
  const invDenom = 1 / denom;
  const u = (dot11 * dot02 - dot01 * dot12) * invDenom;
  const v = (dot00 * dot12 - dot01 * dot02) * invDenom;

  const eps = -0.0025;
  if (u >= eps && v >= eps && u + v <= 1 - eps) {
    const cu = Math.max(0, Math.min(1, u));
    const cv = Math.max(0, Math.min(1 - cu, v));
    const cw = 1 - cu - cv;
    return cw * ay + cv * by + cu * cy;
  }
  return null;
}

function isObjectExcluded(
  obj: THREE.Object3D,
  excludeRoots: Set<THREE.Object3D>,
  excludeSnapCategories: boolean,
): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (excludeRoots.has(cur)) return true;
    if (cur.userData?.nonCollidable) return true;
    if (excludeSnapCategories && cur.userData?.snapCategory) return true;
    cur = cur.parent;
  }
  return false;
}

function isMaterialCollidable(mat: THREE.Material | THREE.Material[]): boolean {
  const m = Array.isArray(mat) ? mat[0] : mat;
  if (!m) return false;
  if (m.visible === false) return false;
  if (m.depthWrite === false) return false;
  if (m.transparent) return false;
  if ('alphaTest' in m && Number((m as THREE.Material & { alphaTest?: number }).alphaTest) > 0) {
    return false;
  }
  return true;
}

function computeLowTrunkRadiusXZ(geo: THREE.BufferGeometry, maxLocalY = 2.2): number {
  const pos = geo.getAttribute('position');
  if (!pos) return 0.35;
  let minY = Infinity;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (y < minY) minY = y;
  }
  const cutoffY = minY + maxLocalY;
  let maxR2 = 0;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) <= cutoffY) {
      const r2 = pos.getX(i) * pos.getX(i) + pos.getZ(i) * pos.getZ(i);
      if (r2 > maxR2) maxR2 = r2;
    }
  }
  if (maxR2 <= 1e-6) {
    if (!geo.boundingBox) geo.computeBoundingBox();
    const bb = geo.boundingBox;
    if (!bb) return 0.35;
    return Math.max(
      Math.abs(bb.max.x - bb.min.x),
      Math.abs(bb.max.z - bb.min.z),
    ) * 0.45;
  }
  return Math.sqrt(maxR2);
}

const _sanitizeLocalBox = new THREE.Box3();
const _sanitizeWorldBox = new THREE.Box3();

function matchesReportedTarget(
  obj: THREE.Object3D,
  targetNames: string[],
  targetObjects: Set<THREE.Object3D>,
): boolean {
  if (targetObjects.size === 0 && targetNames.length === 0) return false;
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (targetObjects.has(cur)) return true;
    if (cur.name && targetNames.length > 0) {
      const lower = cur.name.toLowerCase();
      for (let i = 0; i < targetNames.length; i++) {
        if (lower.includes(targetNames[i])) return true;
      }
    }
    cur = cur.parent;
  }
  return false;
}

function populateMissingUvsAndUv1(geo: THREE.BufferGeometry): boolean {
  const pos = geo.getAttribute('position');
  if (!pos) return false;
  let uv = geo.getAttribute('uv');
  if (!uv || uv.count !== pos.count) {
    const uvArr = new Float32Array(pos.count * 2);
    const norm = geo.getAttribute('normal');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      if (norm) {
        const ax = Math.abs(norm.getX(i));
        const ay = Math.abs(norm.getY(i));
        const az = Math.abs(norm.getZ(i));
        if (ay >= ax && ay >= az) {
          uvArr[i * 2] = x;
          uvArr[i * 2 + 1] = z;
        } else if (ax >= az) {
          uvArr[i * 2] = z;
          uvArr[i * 2 + 1] = y;
        } else {
          uvArr[i * 2] = x;
          uvArr[i * 2 + 1] = y;
        }
      } else {
        uvArr[i * 2] = x;
        uvArr[i * 2 + 1] = z;
      }
    }
    uv = new THREE.BufferAttribute(uvArr, 2);
    geo.setAttribute('uv', uv);
  }
  const uv1 = geo.getAttribute('uv1');
  if (!uv1 || uv1.count !== pos.count) {
    geo.setAttribute('uv1', uv);
    return true;
  }
  return false;
}

function sanitizeBufferGeometry(geo: THREE.BufferGeometry): {
  repaired: boolean;
  strippedDegenerate: number;
  recomputedNormals: boolean;
  addedUv1: boolean;
} {
  const pos = geo.getAttribute('position');
  if (!pos || pos.count < 3) {
    return { repaired: false, strippedDegenerate: 0, recomputedNormals: false, addedUv1: false };
  }

  let repaired = false;
  let geomModified = false;
  let strippedDegenerate = 0;
  let recomputedNormals = false;

  const posArr =
    (pos as THREE.BufferAttribute).isBufferAttribute &&
    !(pos as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute &&
    pos.itemSize === 3
      ? pos.array
      : null;

  // 1. Repair any non-finite vertex positions in place before checking triangles
  if (posArr) {
    for (let i = 0, len = pos.count * 3; i < len; i += 3) {
      const x = posArr[i];
      const y = posArr[i + 1];
      const z = posArr[i + 2];
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
        posArr[i] = Number.isFinite(x) ? x : 0;
        posArr[i + 1] = Number.isFinite(y) ? y : 0;
        posArr[i + 2] = Number.isFinite(z) ? z : 0;
        repaired = true;
      }
    }
  } else {
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
        pos.setXYZ(i, Number.isFinite(x) ? x : 0, Number.isFinite(y) ? y : 0, Number.isFinite(z) ? z : 0);
        repaired = true;
      }
    }
  }
  if (repaired) {
    pos.needsUpdate = true;
    geomModified = true;
  }

  // 2. Strip zero-area degenerate triangles
  const index = geo.getIndex();
  const idxArr =
    index && !(index as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute
      ? index.array
      : null;
  if (index) {
    const triCount = Math.floor(index.count / 3);
    let hasDegenerate = false;
    if (posArr && idxArr) {
      for (let t = 0; t < triCount; t++) {
        const b = t * 3;
        const i0 = idxArr[b];
        const i1 = idxArr[b + 1];
        const i2 = idxArr[b + 2];
        if (i0 === i1 || i1 === i2 || i0 === i2) {
          hasDegenerate = true;
          break;
        }
        const o0 = i0 * 3;
        const o1 = i1 * 3;
        const o2 = i2 * 3;
        const x0 = posArr[o0], y0 = posArr[o0 + 1], z0 = posArr[o0 + 2];
        const abx = posArr[o1] - x0, aby = posArr[o1 + 1] - y0, abz = posArr[o1 + 2] - z0;
        const acx = posArr[o2] - x0, acy = posArr[o2 + 1] - y0, acz = posArr[o2 + 2] - z0;
        const cx = aby * acz - abz * acy;
        const cy = abz * acx - abx * acz;
        const cz = abx * acy - aby * acx;
        if (cx * cx + cy * cy + cz * cz < 1e-12) {
          hasDegenerate = true;
          break;
        }
      }
    } else {
      for (let t = 0; t < triCount; t++) {
        const i0 = index.getX(t * 3);
        const i1 = index.getX(t * 3 + 1);
        const i2 = index.getX(t * 3 + 2);
        if (i0 === i1 || i1 === i2 || i0 === i2) {
          hasDegenerate = true;
          break;
        }
        const abx = pos.getX(i1) - pos.getX(i0);
        const aby = pos.getY(i1) - pos.getY(i0);
        const abz = pos.getZ(i1) - pos.getZ(i0);
        const acx = pos.getX(i2) - pos.getX(i0);
        const acy = pos.getY(i2) - pos.getY(i0);
        const acz = pos.getZ(i2) - pos.getZ(i0);
        const cx = aby * acz - abz * acy;
        const cy = abz * acx - abx * acz;
        const cz = abx * acy - aby * acx;
        if (cx * cx + cy * cy + cz * cz < 1e-12) {
          hasDegenerate = true;
          break;
        }
      }
    }

    if (hasDegenerate) {
      const validIndices: number[] = [];
      for (let t = 0; t < triCount; t++) {
        const i0 = idxArr ? idxArr[t * 3] : index.getX(t * 3);
        const i1 = idxArr ? idxArr[t * 3 + 1] : index.getX(t * 3 + 1);
        const i2 = idxArr ? idxArr[t * 3 + 2] : index.getX(t * 3 + 2);
        if (i0 === i1 || i1 === i2 || i0 === i2) {
          strippedDegenerate++;
          continue;
        }
        const abx = posArr ? posArr[i1 * 3] - posArr[i0 * 3] : pos.getX(i1) - pos.getX(i0);
        const aby = posArr ? posArr[i1 * 3 + 1] - posArr[i0 * 3 + 1] : pos.getY(i1) - pos.getY(i0);
        const abz = posArr ? posArr[i1 * 3 + 2] - posArr[i0 * 3 + 2] : pos.getZ(i1) - pos.getZ(i0);
        const acx = posArr ? posArr[i2 * 3] - posArr[i0 * 3] : pos.getX(i2) - pos.getX(i0);
        const acy = posArr ? posArr[i2 * 3 + 1] - posArr[i0 * 3 + 1] : pos.getY(i2) - pos.getY(i0);
        const acz = posArr ? posArr[i2 * 3 + 2] - posArr[i0 * 3 + 2] : pos.getZ(i2) - pos.getZ(i0);
        const cx = aby * acz - abz * acy;
        const cy = abz * acx - abx * acz;
        const cz = abx * acy - aby * acx;
        if (cx * cx + cy * cy + cz * cz < 1e-12) {
          strippedDegenerate++;
          continue;
        }
        validIndices.push(i0, i1, i2);
      }
      if (strippedDegenerate > 0 && validIndices.length >= 3) {
        geo.setIndex(validIndices);
        repaired = true;
        geomModified = true;
      }
    }
  } else {
    const triCount = Math.floor(pos.count / 3);
    let hasDegenerate = false;
    if (posArr) {
      for (let t = 0; t < triCount; t++) {
        const o0 = t * 9;
        const o1 = o0 + 3;
        const o2 = o0 + 6;
        const x0 = posArr[o0], y0 = posArr[o0 + 1], z0 = posArr[o0 + 2];
        const abx = posArr[o1] - x0, aby = posArr[o1 + 1] - y0, abz = posArr[o1 + 2] - z0;
        const acx = posArr[o2] - x0, acy = posArr[o2 + 1] - y0, acz = posArr[o2 + 2] - z0;
        const cx = aby * acz - abz * acy;
        const cy = abz * acx - abx * acz;
        const cz = abx * acy - aby * acx;
        if (cx * cx + cy * cy + cz * cz < 1e-12) {
          hasDegenerate = true;
          break;
        }
      }
    } else {
      for (let t = 0; t < triCount; t++) {
        const i0 = t * 3;
        const i1 = t * 3 + 1;
        const i2 = t * 3 + 2;
        const abx = pos.getX(i1) - pos.getX(i0);
        const aby = pos.getY(i1) - pos.getY(i0);
        const abz = pos.getZ(i1) - pos.getZ(i0);
        const acx = pos.getX(i2) - pos.getX(i0);
        const acy = pos.getY(i2) - pos.getY(i0);
        const acz = pos.getZ(i2) - pos.getZ(i0);
        const cx = aby * acz - abz * acy;
        const cy = abz * acx - abx * acz;
        const cz = abx * acy - aby * acx;
        if (cx * cx + cy * cy + cz * cz < 1e-12) {
          hasDegenerate = true;
          break;
        }
      }
    }
    if (hasDegenerate) {
      const keepTri = new Uint32Array(triCount);
      let keepCount = 0;
      if (posArr) {
        for (let t = 0; t < triCount; t++) {
          const o0 = t * 9;
          const o1 = o0 + 3;
          const o2 = o0 + 6;
          const x0 = posArr[o0], y0 = posArr[o0 + 1], z0 = posArr[o0 + 2];
          const abx = posArr[o1] - x0, aby = posArr[o1 + 1] - y0, abz = posArr[o1 + 2] - z0;
          const acx = posArr[o2] - x0, acy = posArr[o2 + 1] - y0, acz = posArr[o2 + 2] - z0;
          const cx = aby * acz - abz * acy;
          const cy = abz * acx - abx * acz;
          const cz = abx * acy - aby * acx;
          if (cx * cx + cy * cy + cz * cz < 1e-12) {
            strippedDegenerate++;
          } else {
            keepTri[keepCount++] = t;
          }
        }
      } else {
        for (let t = 0; t < triCount; t++) {
          const i0 = t * 3;
          const i1 = t * 3 + 1;
          const i2 = t * 3 + 2;
          const abx = pos.getX(i1) - pos.getX(i0);
          const aby = pos.getY(i1) - pos.getY(i0);
          const abz = pos.getZ(i1) - pos.getZ(i0);
          const acx = pos.getX(i2) - pos.getX(i0);
          const acy = pos.getY(i2) - pos.getY(i0);
          const acz = pos.getZ(i2) - pos.getZ(i0);
          const cx = aby * acz - abz * acy;
          const cy = abz * acx - abx * acz;
          const cz = abx * acy - aby * acx;
          if (cx * cx + cy * cy + cz * cz < 1e-12) {
            strippedDegenerate++;
          } else {
            keepTri[keepCount++] = t;
          }
        }
      }
      if (strippedDegenerate > 0 && keepCount > 0) {
        const nextCount = keepCount * 3;
        for (const attrName of Object.keys(geo.attributes)) {
          const attr = geo.getAttribute(attrName);
          if (!attr || !('itemSize' in attr)) continue;
          const itemSize = attr.itemSize;
          const stride = itemSize * 3;
          const srcArr = attr.array;
          const nextArr = new Float32Array(nextCount * itemSize);
          if (stride === 9) {
            for (let k = 0; k < keepCount; k++) {
              const s = keepTri[k] * 9;
              const d = k * 9;
              nextArr[d] = srcArr[s];
              nextArr[d + 1] = srcArr[s + 1];
              nextArr[d + 2] = srcArr[s + 2];
              nextArr[d + 3] = srcArr[s + 3];
              nextArr[d + 4] = srcArr[s + 4];
              nextArr[d + 5] = srcArr[s + 5];
              nextArr[d + 6] = srcArr[s + 6];
              nextArr[d + 7] = srcArr[s + 7];
              nextArr[d + 8] = srcArr[s + 8];
            }
          } else if (stride === 6) {
            for (let k = 0; k < keepCount; k++) {
              const s = keepTri[k] * 6;
              const d = k * 6;
              nextArr[d] = srcArr[s];
              nextArr[d + 1] = srcArr[s + 1];
              nextArr[d + 2] = srcArr[s + 2];
              nextArr[d + 3] = srcArr[s + 3];
              nextArr[d + 4] = srcArr[s + 4];
              nextArr[d + 5] = srcArr[s + 5];
            }
          } else {
            let writeIdx = 0;
            for (let k = 0; k < keepCount; k++) {
              const srcStart = keepTri[k] * stride;
              for (let c = 0; c < stride; c++) {
                nextArr[writeIdx++] = srcArr[srcStart + c];
              }
            }
          }
          geo.setAttribute(attrName, new THREE.BufferAttribute(nextArr, itemSize));
        }
        repaired = true;
        geomModified = true;
      }
    }
  }

  // 3. Recompute missing or corrupted vertex normals
  const norm = geo.getAttribute('normal');
  let needsNormals = !norm || norm.count !== geo.getAttribute('position').count;
  if (!needsNormals && norm) {
    const sampleStep = Math.max(1, Math.floor(norm.count / 128));
    for (let i = 0; i < norm.count; i += sampleStep) {
      const nx = norm.getX(i);
      const ny = norm.getY(i);
      const nz = norm.getZ(i);
      if (!Number.isFinite(nx) || !Number.isFinite(ny) || !Number.isFinite(nz) || nx * nx + ny * ny + nz * nz < 1e-8) {
        needsNormals = true;
        break;
      }
    }
  }
  if (needsNormals) {
    geo.computeVertexNormals();
    recomputedNormals = true;
    repaired = true;
    geomModified = true;
  }

  // 4. Populate missing uv & uv1 so Three.js aoMap (channel 1) renders properly
  const addedUv1 = populateMissingUvsAndUv1(geo);
  if (addedUv1) repaired = true;

  if (!geo.boundingBox || geomModified) geo.computeBoundingBox();
  if (!geo.boundingSphere || geomModified) geo.computeBoundingSphere();

  return { repaired, strippedDegenerate, recomputedNormals, addedUv1 };
}

/**
 * World Geometry Sanitizer:
 * Scans static scene geometry and reported meshes, strips degenerate/NaN triangles,
 * repairs normals, populates `uv1` for AO maps, and builds solid watertight physical
 * barrier boxes for thin single-sided, inverted, or pass-through meshes.
 */
export function ensureAoMapUv1(root: THREE.Object3D): number {
  let added = 0;
  const seen = new Set<THREE.BufferGeometry>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    const isInst = Boolean((obj as THREE.InstancedMesh).isInstancedMesh);
    if (!mesh.isMesh && !isInst) return;
    if (!mesh.geometry || seen.has(mesh.geometry)) return;
    const matField = mesh.material;
    const mats = Array.isArray(matField) ? matField : [matField];
    const usesAo = mats.some((m) => Boolean((m as THREE.MeshStandardMaterial | undefined)?.aoMap));
    if (!usesAo) return;
    seen.add(mesh.geometry);
    if (populateMissingUvsAndUv1(mesh.geometry)) {
      added++;
    }
  });
  return added;
}

export function sanitizeSceneGeometry(
  scene: THREE.Object3D,
  options: GeometrySanitizeOptions = {},
): GeometrySanitizeReport {
  const excludeRoots = options.excludeRoots ?? new Set<THREE.Object3D>();
  const excludeSnapCategories = Boolean(options.excludeSnapCategories);
  const minWallThickness = options.minWallThickness ?? 0.22;
  const minFloorThickness = options.minFloorThickness ?? 0.1;

  const targetNames: string[] = [];
  const targetObjects = new Set<THREE.Object3D>();
  if (options.reportedTargets) {
    for (const target of options.reportedTargets) {
      if (typeof target === 'string') {
        const trimmed = target.trim().toLowerCase();
        if (trimmed) targetNames.push(trimmed);
      } else if (target) {
        targetObjects.add(target);
      }
    }
  }

  scene.updateMatrixWorld(true);

  const seenGeos = new Set<THREE.BufferGeometry>();
  const sanitizedBarrierBoxes: SanitizedBarrierBox[] = [];
  let scannedMeshes = 0;
  let repairedGeometries = 0;
  let strippedDegenerateTris = 0;
  let recomputedNormals = 0;
  let addedUv1Count = 0;

  const visitStack: THREE.Object3D[] = [scene];
  while (visitStack.length > 0) {
    const obj = visitStack.pop()!;
    if (excludeRoots.has(obj)) continue;

    // Even nonCollidable or transparent/aoMap subtrees need uv1 populated when their material binds aoMap
    const anyMesh = obj as THREE.Mesh;
    const isInstObj = Boolean((obj as THREE.InstancedMesh).isInstancedMesh);
    if ((anyMesh.isMesh || isInstObj) && anyMesh.geometry && !seenGeos.has(anyMesh.geometry)) {
      const matField = anyMesh.material;
      const mats = Array.isArray(matField) ? matField : [matField];
      if (mats.some((m) => Boolean((m as THREE.MeshStandardMaterial | undefined)?.aoMap))) {
        if (populateMissingUvsAndUv1(anyMesh.geometry)) {
          addedUv1Count++;
        }
      }
    }

    if (obj.userData?.nonCollidable) continue;
    if (excludeSnapCategories && obj.userData?.snapCategory) continue;

    for (let ci = obj.children.length - 1; ci >= 0; ci--) {
      visitStack.push(obj.children[ci]);
    }

    if (!obj.visible && !obj.userData?.forceCollidable) continue;
    if (obj.layers.mask !== 1) continue;
    if ((obj as THREE.Points).isPoints || (obj as THREE.Line).isLine || (obj as THREE.Sprite).isSprite) {
      continue;
    }

    const mesh = obj as THREE.Mesh;
    const isInst = Boolean((obj as THREE.InstancedMesh).isInstancedMesh);
    if (!mesh.isMesh && !isInst) continue;
    if (!mesh.geometry) continue;

    const isReported = matchesReportedTarget(mesh, targetNames, targetObjects);
    if (!isReported && !mesh.userData?.forceCollidable && !isMaterialCollidable(mesh.material)) continue;

    scannedMeshes++;

    if (!seenGeos.has(mesh.geometry)) {
      seenGeos.add(mesh.geometry);
      const res = sanitizeBufferGeometry(mesh.geometry);
      if (res.repaired) repairedGeometries++;
      strippedDegenerateTris += res.strippedDegenerate;
      if (res.recomputedNormals) recomputedNormals++;
      if (res.addedUv1) addedUv1Count++;
    }

    if (isInst) continue;
    if (mesh.userData?.terrainGrid || mesh.userData?.isTerrainTile) continue;

    const geo = mesh.geometry;
    if (!geo.boundingBox) geo.computeBoundingBox();
    if (!geo.boundingBox || geo.boundingBox.isEmpty()) continue;

    _sanitizeLocalBox.copy(geo.boundingBox);
    _sanitizeWorldBox.copy(_sanitizeLocalBox).applyMatrix4(mesh.matrixWorld);

    const minX = _sanitizeWorldBox.min.x;
    const minY = _sanitizeWorldBox.min.y;
    const minZ = _sanitizeWorldBox.min.z;
    const maxX = _sanitizeWorldBox.max.x;
    const maxY = _sanitizeWorldBox.max.y;
    const maxZ = _sanitizeWorldBox.max.z;

    const dx = maxX - minX;
    const dy = maxY - minY;
    const dz = maxZ - minZ;

    // Detect single-sided vertical walls, unmerged razor-thin vertical walls/balustrades,
    // unmerged negative-scale inverted shells, or explicitly reported clipping targets.
    // Never boxify merged batches (whose combined AABB spans empty courtyards/gates/walkways),
    // never boxify thin floors/caps (whose real upward triangles already live in floorTris),
    // and never boxify unforced PlaneGeometry decals/flags/surfaces.
    const isMergedBatch = Boolean(mesh.userData?.isMergedBatch);
    const isPlaneGeo = geo instanceof THREE.PlaneGeometry;
    const forceBarrierBox = Boolean(mesh.userData?.forceBarrierBox);
    const preserveExactBounds = Boolean(mesh.userData?.preserveExactBounds || forceBarrierBox);
    const collisionRole =
      typeof mesh.userData?.collisionRole === 'string' ? mesh.userData.collisionRole : undefined;
    const minHoriz = Math.min(dx, dz);
    const maxHoriz = Math.max(dx, dz);
    const isThinWall =
      !isMergedBatch &&
      !isPlaneGeo &&
      dy >= 0.35 &&
      minHoriz < minWallThickness &&
      maxHoriz >= 0.28;
    const isNegativeDet =
      !isMergedBatch &&
      !isPlaneGeo &&
      mesh.matrixWorld.determinant() < 0 &&
      dy >= 0.35;
    const isSingleSidedPlane =
      Boolean(mesh.userData?.forceCollidable) &&
      isPlaneGeo &&
      dy >= 0.35;

    if (isReported || isThinWall || isNegativeDet || isSingleSidedPlane || forceBarrierBox) {
      let bMinX = minX;
      let bMaxX = maxX;
      let bMinZ = minZ;
      let bMaxZ = maxZ;
      let bMinY = minY;
      const bMaxY = maxY;

      if (dy < minFloorThickness && !(isReported && dy >= 0.35) && !preserveExactBounds) {
        bMinY = Math.min(minY, maxY - minFloorThickness);
        sanitizedBarrierBoxes.push({
          minX: bMinX,
          minY: bMinY,
          minZ: bMinZ,
          maxX: bMaxX,
          maxY: bMaxY,
          maxZ: bMaxZ,
          isFloor: true,
          name: mesh.name || undefined,
          collisionRole,
        });
      } else {
        if (!preserveExactBounds) {
          if (dx < minWallThickness) {
            const padX = (minWallThickness - dx) * 0.5;
            bMinX -= padX;
            bMaxX += padX;
          }
          if (dz < minWallThickness) {
            const padZ = (minWallThickness - dz) * 0.5;
            bMinZ -= padZ;
            bMaxZ += padZ;
          }
          if (dy < minFloorThickness) {
            bMinY = Math.min(minY, maxY - minFloorThickness);
          }
        }
        sanitizedBarrierBoxes.push({
          minX: bMinX,
          minY: bMinY,
          minZ: bMinZ,
          maxX: bMaxX,
          maxY: bMaxY,
          maxZ: bMaxZ,
          isFloor: false,
          name: mesh.name || undefined,
          collisionRole,
        });
      }

      mesh.userData.sanitizedBarrier = true;
    }
  }

  return {
    scannedMeshes,
    repairedGeometries,
    strippedDegenerateTris,
    recomputedNormals,
    addedUv1Count,
    sanitizedBarriers: sanitizedBarrierBoxes.length,
    sanitizedBarrierBoxes,
  };
}

const _reconcileInvWorld = new THREE.Matrix4();
const _reconcileTmpBox = new THREE.Box3();
const _reconcileVec = new THREE.Vector3();

function isShivaHandColliderMesh(obj: THREE.Object3D): obj is THREE.Mesh {
  if (!(obj as THREE.Mesh).isMesh) return false;
  if (obj.userData?.nonCollidable) return false;
  const role = obj.userData?.collisionRole;
  if (role === 'shiva-hand') return true;
  return (
    obj.name === 'ShivaLeftHand' ||
    obj.name === 'ShivaLeftPalm' ||
    obj.name === 'ShivaLeftThumb' ||
    obj.name === 'ShivaLeftHandOuterCollider' ||
    obj.name === 'ShivaLeftHandFrontCollider'
  );
}

function isShivaTrishulColliderPart(obj: THREE.Object3D): boolean {
  if (obj.userData?.nonCollidable) return false;
  if (obj.name === 'ShivaTrishulStaff' || obj.name === 'ShivaTrishulDamaru' || obj.name === 'ShivaTrishulDamaruStrap' || obj.name === 'ShivaTrishulHead') {
    return true;
  }
  if (obj.name.startsWith('ShivaTrishulRing_')) return true;
  if (obj.userData?.collisionRole === 'shiva-trishul' && (obj as THREE.Mesh).isMesh) return true;
  return false;
}

function clampMeshLocalBoxOutsideWorldClearance(
  mesh: THREE.Mesh,
  targetWorldBox: THREE.Box3,
  obstacleBox: THREE.Box3,
  minGap: number,
): boolean {
  if (!targetWorldBox.intersectsBox(obstacleBox)) return false;

  // Determine minimal outward push axis (respecting anatomical hand side when named)
  const penNegZ = targetWorldBox.max.z - (obstacleBox.min.z - minGap);
  const penPosZ = (obstacleBox.max.z + minGap) - targetWorldBox.min.z;
  const penNegX = targetWorldBox.max.x - (obstacleBox.min.x - minGap);
  const penPosX = (obstacleBox.max.x + minGap) - targetWorldBox.min.x;

  type PushAxis = 'negZ' | 'posZ' | 'negX' | 'posX';
  let axis: PushAxis = 'negZ';
  if (mesh.name === 'ShivaLeftPalm' || mesh.name === 'ShivaLeftHand') {
    axis = 'negZ';
  } else if (mesh.name === 'ShivaLeftThumb') {
    axis = 'negX';
  } else if (mesh.name === 'ShivaLeftHandOuterCollider') {
    axis = 'posX';
  } else if (mesh.name === 'ShivaLeftHandFrontCollider') {
    axis = 'posZ';
  } else {
    const candidates: Array<{ a: PushAxis; d: number }> = [
      { a: 'negZ', d: penNegZ },
      { a: 'posZ', d: penPosZ },
      { a: 'negX', d: penNegX },
      { a: 'posX', d: penPosX },
    ];
    candidates.sort((c1, c2) => c1.d - c2.d);
    axis = candidates[0].a;
  }

  if (axis === 'negZ') {
    targetWorldBox.max.z = Math.min(targetWorldBox.max.z, obstacleBox.min.z - minGap);
    if (targetWorldBox.min.z >= targetWorldBox.max.z) {
      targetWorldBox.min.z = targetWorldBox.max.z - 0.04;
    }
  } else if (axis === 'posZ') {
    targetWorldBox.min.z = Math.max(targetWorldBox.min.z, obstacleBox.max.z + minGap);
    if (targetWorldBox.max.z <= targetWorldBox.min.z) {
      targetWorldBox.max.z = targetWorldBox.min.z + 0.04;
    }
  } else if (axis === 'negX') {
    targetWorldBox.max.x = Math.min(targetWorldBox.max.x, obstacleBox.min.x - minGap);
    if (targetWorldBox.min.x >= targetWorldBox.max.x) {
      targetWorldBox.min.x = targetWorldBox.max.x - 0.04;
    }
  } else {
    targetWorldBox.min.x = Math.max(targetWorldBox.min.x, obstacleBox.max.x + minGap);
    if (targetWorldBox.max.x <= targetWorldBox.min.x) {
      targetWorldBox.max.x = targetWorldBox.min.x + 0.04;
    }
  }

  // Push clamped world bounds back into the mesh's local BufferGeometry vertices so its
  // geometric bounding box and BVH triangles stay strictly non-overlapping.
  mesh.updateMatrixWorld(true);
  _reconcileInvWorld.copy(mesh.matrixWorld).invert();
  const posAttr = mesh.geometry?.getAttribute('position') as THREE.BufferAttribute | undefined;
  if (posAttr && posAttr.count > 0) {
    let changed = false;
    for (let i = 0; i < posAttr.count; i++) {
      _reconcileVec.fromBufferAttribute(posAttr, i).applyMatrix4(mesh.matrixWorld);
      const cx = THREE.MathUtils.clamp(_reconcileVec.x, targetWorldBox.min.x, targetWorldBox.max.x);
      const cy = THREE.MathUtils.clamp(_reconcileVec.y, targetWorldBox.min.y, targetWorldBox.max.y);
      const cz = THREE.MathUtils.clamp(_reconcileVec.z, targetWorldBox.min.z, targetWorldBox.max.z);
      if (
        Math.abs(cx - _reconcileVec.x) > 1e-6 ||
        Math.abs(cy - _reconcileVec.y) > 1e-6 ||
        Math.abs(cz - _reconcileVec.z) > 1e-6
      ) {
        _reconcileVec.set(cx, cy, cz).applyMatrix4(_reconcileInvWorld);
        posAttr.setXYZ(i, _reconcileVec.x, _reconcileVec.y, _reconcileVec.z);
        changed = true;
      }
    }
    if (changed) {
      posAttr.needsUpdate = true;
      mesh.geometry.computeBoundingBox();
      mesh.geometry.computeBoundingSphere();
    }
  }
  return true;
}

/**
 * Reconciles Shiva hand and Trishul collision bounding volumes in a scene so every hand
 * collision box is distinct and strictly non-overlapping with every Trishul bounding volume,
 * and updates `report.sanitizedBarrierBoxes` in sync.
 */
export function reconcileHandAndTrishulCollisionBounds(
  scene: THREE.Object3D,
  report?: GeometrySanitizeReport,
  minGap = 0.005,
): HandTrishulCollisionBoundsReport {
  scene.updateMatrixWorld(true);

  const handMeshes: THREE.Mesh[] = [];
  const trishulObjects: THREE.Object3D[] = [];
  const seenTrishul = new Set<THREE.Object3D>();

  scene.traverse((obj) => {
    if (isShivaHandColliderMesh(obj)) {
      handMeshes.push(obj);
      return;
    }
    if (isShivaTrishulColliderPart(obj)) {
      let ancestorIncluded = false;
      let p = obj.parent;
      while (p) {
        if (seenTrishul.has(p)) {
          ancestorIncluded = true;
          break;
        }
        p = p.parent;
      }
      if (!ancestorIncluded) {
        seenTrishul.add(obj);
        trishulObjects.push(obj);
      }
    }
  });

  const trishulBoxes: NamedCollisionBox[] = [];
  for (const tObj of trishulObjects) {
    _reconcileTmpBox.makeEmpty();
    _reconcileTmpBox.setFromObject(tObj);
    if (_reconcileTmpBox.isEmpty()) continue;
    const box = _reconcileTmpBox.clone();
    tObj.userData.collisionBox = box.clone();
    trishulBoxes.push({ name: tObj.name || 'ShivaTrishulPart', box });
  }

  let adjustedCount = 0;
  const handBoxes: NamedCollisionBox[] = [];
  for (const hMesh of handMeshes) {
    hMesh.geometry?.computeBoundingBox();
    _reconcileTmpBox.setFromObject(hMesh);
    if (_reconcileTmpBox.isEmpty()) continue;
    const hBox = _reconcileTmpBox.clone();

    for (const tEntry of trishulBoxes) {
      if (hBox.intersectsBox(tEntry.box)) {
        if (clampMeshLocalBoxOutsideWorldClearance(hMesh, hBox, tEntry.box, minGap)) {
          adjustedCount++;
        }
      }
    }

    hMesh.userData.collisionBox = hBox.clone();
    handBoxes.push({ name: hMesh.name || 'ShivaLeftHandPart', box: hBox });
  }

  if (report) {
    // Replace or inject exact hand & trishul barrier boxes cleanly
    const handNames = new Set(handBoxes.map((b) => b.name));
    const trishulNames = new Set(trishulBoxes.map((b) => b.name));
    report.sanitizedBarrierBoxes = report.sanitizedBarrierBoxes.filter(
      (b) => !b.name || (!handNames.has(b.name) && !trishulNames.has(b.name)),
    );
    for (const hb of handBoxes) {
      report.sanitizedBarrierBoxes.push({
        minX: hb.box.min.x,
        minY: hb.box.min.y,
        minZ: hb.box.min.z,
        maxX: hb.box.max.x,
        maxY: hb.box.max.y,
        maxZ: hb.box.max.z,
        isFloor: false,
        name: hb.name,
        collisionRole: 'shiva-hand',
      });
    }
    for (const tb of trishulBoxes) {
      if (tb.name === 'ShivaTrishulStaff' || tb.name.startsWith('ShivaTrishul')) {
        report.sanitizedBarrierBoxes.push({
          minX: tb.box.min.x,
          minY: tb.box.min.y,
          minZ: tb.box.min.z,
          maxX: tb.box.max.x,
          maxY: tb.box.max.y,
          maxZ: tb.box.max.z,
          isFloor: false,
          name: tb.name,
          collisionRole: 'shiva-trishul',
        });
      }
    }
    report.sanitizedBarriers = report.sanitizedBarrierBoxes.length;
  }

  let overlaps = 0;
  for (const hb of handBoxes) {
    for (const tb of trishulBoxes) {
      if (hb.box.intersectsBox(tb.box)) {
        overlaps++;
      }
    }
  }

  return { handBoxes, trishulBoxes, adjustedCount, overlaps };
}

/**
 * Triangle-level + per-instance Static Bounding Volume Hierarchy (BVH) physics
 * and spatial-hashed Floor Navigation Mesh for WorldEngine.
 */
export class StaticPhysicsWorld {
  private floorTris = createTriList(16384);
  private wallTris = createTriList(16384);
  private floorBvh: FlatBvh = emptyFlatBvh();
  private wallBvh: FlatBvh = emptyFlatBvh();

  private instancedColliders: InstancedCollider[] = [];
  private instBvh: FlatBvh = emptyFlatBvh();

  private navVertices: NavMeshVertex[] = [];
  private navGrid = new Map<number, number[]>();
  private navVoxelSeen = new Set<number>();
  private sanitizedBarriers: SanitizedBarrierBox[] = [];

  public setSanitizedBarriers(barriers: SanitizedBarrierBox[]): void {
    this.sanitizedBarriers = barriers.slice();
  }

  private pushOutwardBoxFace(
    list: TriList,
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    cx: number,
    cy: number,
    cz: number,
    dx: number,
    dy: number,
    dz: number,
    ny: number,
  ): void {
    pushTri(list, ax, ay, az, bx, by, bz, cx, cy, cz, ny);
    pushTri(list, ax, ay, az, cx, cy, cz, dx, dy, dz, ny);
  }

  private injectSanitizedBarriers(): void {
    for (let i = 0; i < this.sanitizedBarriers.length; i++) {
      const b = this.sanitizedBarriers[i];
      if (b.maxX <= b.minX || b.maxY <= b.minY || b.maxZ <= b.minZ) continue;

      if (b.isFloor) {
        // Walkable top face (+Y) + nav mesh vertices only — never emit vertical wall cages around floors
        this.pushOutwardBoxFace(
          this.floorTris,
          b.minX, b.maxY, b.maxZ,
          b.maxX, b.maxY, b.maxZ,
          b.maxX, b.maxY, b.minZ,
          b.minX, b.maxY, b.minZ,
          1,
        );
        this.addNavMeshTriangleVertices(
          b.minX, b.maxY, b.maxZ,
          b.maxX, b.maxY, b.maxZ,
          b.maxX, b.maxY, b.minZ,
          0, 1, 0,
        );
        this.addNavMeshTriangleVertices(
          b.minX, b.maxY, b.maxZ,
          b.maxX, b.maxY, b.minZ,
          b.minX, b.maxY, b.minZ,
          0, 1, 0,
        );
        continue;
      }

      // 4 watertight vertical side walls (+Z, -Z, +X, -X)
      this.pushOutwardBoxFace(
        this.wallTris,
        b.minX, b.minY, b.maxZ,
        b.maxX, b.minY, b.maxZ,
        b.maxX, b.maxY, b.maxZ,
        b.minX, b.maxY, b.maxZ,
        0,
      );
      this.pushOutwardBoxFace(
        this.wallTris,
        b.maxX, b.minY, b.minZ,
        b.minX, b.minY, b.minZ,
        b.minX, b.maxY, b.minZ,
        b.maxX, b.maxY, b.minZ,
        0,
      );
      this.pushOutwardBoxFace(
        this.wallTris,
        b.maxX, b.minY, b.maxZ,
        b.maxX, b.minY, b.minZ,
        b.maxX, b.maxY, b.minZ,
        b.maxX, b.maxY, b.maxZ,
        0,
      );
      this.pushOutwardBoxFace(
        this.wallTris,
        b.minX, b.minY, b.minZ,
        b.minX, b.minY, b.maxZ,
        b.minX, b.maxY, b.maxZ,
        b.minX, b.maxY, b.minZ,
        0,
      );
    }
  }

  public buildFromScene(
    scene: THREE.Object3D,
    excludeRoots: Set<THREE.Object3D> = new Set(),
    options: { excludeSnapCategories?: boolean } = {},
  ): void {
    this.floorTris = createTriList(16384);
    this.wallTris = createTriList(16384);
    this.instancedColliders = [];
    this.navVertices = [];
    this.navGrid.clear();
    this.navVoxelSeen.clear();

    scene.updateMatrixWorld(true);
    this.extractSubtree(scene, excludeRoots, Boolean(options.excludeSnapCategories));
    this.injectSanitizedBarriers();
    this.rebuildStructures();
  }

  public appendStaticObjects(
    roots: THREE.Object3D[],
    excludeRoots: Set<THREE.Object3D> = new Set(),
  ): void {
    const prevFloor = this.floorTris.count;
    const prevWall = this.wallTris.count;
    const prevInst = this.instancedColliders.length;
    for (const root of roots) {
      root.updateMatrixWorld(true);
      this.extractSubtree(root, excludeRoots, false);
    }
    this.rebuildStructures(
      this.floorTris.count !== prevFloor,
      this.wallTris.count !== prevWall,
      this.instancedColliders.length !== prevInst,
    );
  }

  private extractSubtree(
    root: THREE.Object3D,
    excludeRoots: Set<THREE.Object3D>,
    excludeSnapCategories: boolean,
  ): void {
    const stack: THREE.Object3D[] = [root];
    while (stack.length > 0) {
      const obj = stack.pop()!;
      if (excludeRoots.has(obj)) continue;
      if (obj.userData?.nonCollidable) continue;
      if (excludeSnapCategories && obj.userData?.snapCategory) continue;

      for (let ci = obj.children.length - 1; ci >= 0; ci--) {
        stack.push(obj.children[ci]);
      }

      if (!obj.visible && !obj.userData?.forceCollidable) continue;
      if (obj.layers.mask !== 1) continue; // skip raycast hitMeshes (layers 1, 2)
      if ((obj as THREE.Points).isPoints || (obj as THREE.Line).isLine || (obj as THREE.Sprite).isSprite) {
        continue;
      }

      if ((obj as THREE.InstancedMesh).isInstancedMesh) {
        this.extractInstancedMesh(obj as THREE.InstancedMesh);
        continue;
      }

      if ((obj as THREE.Mesh).isMesh) {
        this.extractMesh(obj as THREE.Mesh);
      }
    }
  }

  private extractMesh(mesh: THREE.Mesh): void {
    if (mesh.userData?.isTerrainTile) return;
    if (!mesh.geometry || (!mesh.userData?.forceCollidable && !isMaterialCollidable(mesh.material))) return;
    const isTerrainGrid = Boolean(mesh.userData?.terrainGrid);
    const skipNavMesh = Boolean(mesh.userData?.skipNavMesh);
    const skipNavSubdiv = isTerrainGrid || Boolean(mesh.userData?.skipNavSubdiv);
    this.extractGeometryTriangles(
      mesh.geometry,
      mesh.matrixWorld,
      isTerrainGrid,
      skipNavMesh,
      skipNavSubdiv,
      Boolean(mesh.userData?.forceCollidable),
    );
  }

  private extractGeometryTriangles(
    geometry: THREE.BufferGeometry,
    matWorld: THREE.Matrix4,
    isTerrainGrid: boolean,
    skipNavMesh: boolean,
    skipNavSubdiv: boolean,
    forceCollidable = false,
  ): void {
    const pos = geometry.getAttribute('position');
    if (!pos || pos.count < 3) return;

    const detSign = matWorld.determinant() < 0 ? -1 : 1;
    const index = geometry.getIndex();
    const triCount = index ? Math.floor(index.count / 3) : Math.floor(pos.count / 3);
    if (triCount <= 0) return;
    const minLenSq = !forceCollidable && triCount > 64 ? 1.5e-5 : 1e-10;

    const e = matWorld.elements;
    const m00 = e[0], m01 = e[4], m02 = e[8], m03 = e[12];
    const m10 = e[1], m11 = e[5], m12 = e[9], m13 = e[13];
    const m20 = e[2], m21 = e[6], m22 = e[10], m23 = e[14];

    const posArr =
      (pos as THREE.BufferAttribute).isBufferAttribute &&
      !(pos as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute &&
      pos.itemSize === 3
        ? pos.array
        : null;
    const idxArr =
      index && !(index as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute
        ? index.array
        : null;

    if (posArr) {
      for (let t = 0; t < triCount; t++) {
        const b = t * 3;
        const i0 = idxArr ? idxArr[b] : index ? index.getX(b) : b;
        const i1 = idxArr ? idxArr[b + 1] : index ? index.getX(b + 1) : b + 1;
        const i2 = idxArr ? idxArr[b + 2] : index ? index.getX(b + 2) : b + 2;

        const o0 = i0 * 3;
        const o1 = i1 * 3;
        const o2 = i2 * 3;
        const lx0 = posArr[o0], ly0 = posArr[o0 + 1], lz0 = posArr[o0 + 2];
        const lx1 = posArr[o1], ly1 = posArr[o1 + 1], lz1 = posArr[o1 + 2];
        const lx2 = posArr[o2], ly2 = posArr[o2 + 1], lz2 = posArr[o2 + 2];

        const ax = m00 * lx0 + m01 * ly0 + m02 * lz0 + m03;
        const ay = m10 * lx0 + m11 * ly0 + m12 * lz0 + m13;
        const az = m20 * lx0 + m21 * ly0 + m22 * lz0 + m23;

        const bx = m00 * lx1 + m01 * ly1 + m02 * lz1 + m03;
        const by = m10 * lx1 + m11 * ly1 + m12 * lz1 + m13;
        const bz = m20 * lx1 + m21 * ly1 + m22 * lz1 + m23;

        const cx = m00 * lx2 + m01 * ly2 + m02 * lz2 + m03;
        const cy = m10 * lx2 + m11 * ly2 + m12 * lz2 + m13;
        const cz = m20 * lx2 + m21 * ly2 + m22 * lz2 + m23;

        const abx = bx - ax, aby = by - ay, abz = bz - az;
        const acx = cx - ax, acy = cy - ay, acz = cz - az;
        const nxRaw = (aby * acz - abz * acy) * detSign;
        const nyRaw = (abz * acx - abx * acz) * detSign;
        const nzRaw = (abx * acy - aby * acx) * detSign;
        const lenSq = nxRaw * nxRaw + nyRaw * nyRaw + nzRaw * nzRaw;
        if (!(lenSq > minLenSq)) continue;

        const invLen = 1 / Math.sqrt(lenSq);
        const nx = nxRaw * invLen;
        const ny = nyRaw * invLen;
        const nz = nzRaw * invLen;

        if (ny >= 0.48) {
          pushTri(this.floorTris, ax, ay, az, bx, by, bz, cx, cy, cz, ny);
          if (!isTerrainGrid && !skipNavMesh) {
            this.addNavMeshTriangleVertices(ax, ay, az, bx, by, bz, cx, cy, cz, nx, ny, nz, skipNavSubdiv);
          }
        }
        if (Math.abs(ny) < 0.72) {
          pushTri(this.wallTris, ax, ay, az, bx, by, bz, cx, cy, cz, ny);
        }
      }
    } else {
      for (let t = 0; t < triCount; t++) {
        const i0 = index ? index.getX(t * 3) : t * 3;
        const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
        const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;

        const lx0 = pos.getX(i0), ly0 = pos.getY(i0), lz0 = pos.getZ(i0);
        const lx1 = pos.getX(i1), ly1 = pos.getY(i1), lz1 = pos.getZ(i1);
        const lx2 = pos.getX(i2), ly2 = pos.getY(i2), lz2 = pos.getZ(i2);

        const ax = m00 * lx0 + m01 * ly0 + m02 * lz0 + m03;
        const ay = m10 * lx0 + m11 * ly0 + m12 * lz0 + m13;
        const az = m20 * lx0 + m21 * ly0 + m22 * lz0 + m23;

        const bx = m00 * lx1 + m01 * ly1 + m02 * lz1 + m03;
        const by = m10 * lx1 + m11 * ly1 + m12 * lz1 + m13;
        const bz = m20 * lx1 + m21 * ly1 + m22 * lz1 + m23;

        const cx = m00 * lx2 + m01 * ly2 + m02 * lz2 + m03;
        const cy = m10 * lx2 + m11 * ly2 + m12 * lz2 + m13;
        const cz = m20 * lx2 + m21 * ly2 + m22 * lz2 + m23;

        const abx = bx - ax, aby = by - ay, abz = bz - az;
        const acx = cx - ax, acy = cy - ay, acz = cz - az;
        const nxRaw = (aby * acz - abz * acy) * detSign;
        const nyRaw = (abz * acx - abx * acz) * detSign;
        const nzRaw = (abx * acy - aby * acx) * detSign;
        const lenSq = nxRaw * nxRaw + nyRaw * nyRaw + nzRaw * nzRaw;
        if (!(lenSq > minLenSq)) continue;

        const invLen = 1 / Math.sqrt(lenSq);
        const nx = nxRaw * invLen;
        const ny = nyRaw * invLen;
        const nz = nzRaw * invLen;

        if (ny >= 0.48) {
          pushTri(this.floorTris, ax, ay, az, bx, by, bz, cx, cy, cz, ny);
          if (!isTerrainGrid && !skipNavMesh) {
            this.addNavMeshTriangleVertices(ax, ay, az, bx, by, bz, cx, cy, cz, nx, ny, nz, skipNavSubdiv);
          }
        }
        if (Math.abs(ny) < 0.72) {
          pushTri(this.wallTris, ax, ay, az, bx, by, bz, cx, cy, cz, ny);
        }
      }
    }

    if (isTerrainGrid && !skipNavMesh) {
      const normAttr = geometry.getAttribute('normal');
      const normArr =
        normAttr &&
        (normAttr as THREE.BufferAttribute).isBufferAttribute &&
        !(normAttr as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute &&
        normAttr.itemSize === 3
          ? normAttr.array
          : null;
      for (let vi = 0; vi < pos.count; vi++) {
        const vo = vi * 3;
        const lx = posArr ? posArr[vo] : pos.getX(vi);
        const ly = posArr ? posArr[vo + 1] : pos.getY(vi);
        const lz = posArr ? posArr[vo + 2] : pos.getZ(vi);
        const wx = m00 * lx + m01 * ly + m02 * lz + m03;
        const wy = m10 * lx + m11 * ly + m12 * lz + m13;
        const wz = m20 * lx + m21 * ly + m22 * lz + m23;

        let wnx = 0;
        let wny = 1;
        let wnz = 0;
        if (normAttr) {
          const lnx = normArr ? normArr[vo] : normAttr.getX(vi);
          const lny = normArr ? normArr[vo + 1] : normAttr.getY(vi);
          const lnz = normArr ? normArr[vo + 2] : normAttr.getZ(vi);
          const rx = m00 * lnx + m01 * lny + m02 * lnz;
          const ry = m10 * lnx + m11 * lny + m12 * lnz;
          const rz = m20 * lnx + m21 * lny + m22 * lnz;
          const nLen = Math.hypot(rx, ry, rz) || 1;
          wnx = rx / nLen;
          wny = ry / nLen;
          wnz = rz / nLen;
        }
        if (wny >= 0.48) {
          this.pushNavVertex(wx, wy, wz, wnx, wny, wnz);
        }
      }
    }
  }

  private extractInstancedMesh(inst: THREE.InstancedMesh): void {
    if (!inst.geometry || !isMaterialCollidable(inst.material)) return;
    if (!inst.geometry.boundingBox) inst.geometry.computeBoundingBox();
    const localBb = inst.geometry.boundingBox;
    if (!localBb) return;

    const skipNavMesh = Boolean(inst.userData?.skipNavMesh);
    const isBoxGeo = inst.geometry.type === 'BoxGeometry';
    const baseRadiusXZ = computeLowTrunkRadiusXZ(inst.geometry, 2.2);
    const localCenterX = (localBb.min.x + localBb.max.x) * 0.5;
    const localCenterZ = (localBb.min.z + localBb.max.z) * 0.5;

    for (let i = 0; i < inst.count; i++) {
      inst.getMatrixAt(i, _instMat);
      _worldInstMat.multiplyMatrices(inst.matrixWorld, _instMat);
      _instBox.copy(localBb).applyMatrix4(_worldInstMat);

      const me = _worldInstMat.elements;
      const sx = Math.hypot(me[0], me[1], me[2]);
      const sz = Math.hypot(me[8], me[9], me[10]);
      const minScaleXZ = Math.max(1e-4, Math.min(sx, sz));
      const maxScaleXZ = Math.max(sx, sz);

      if (isBoxGeo || maxScaleXZ / minScaleXZ > 1.8) {
        this.extractGeometryTriangles(
          inst.geometry,
          _worldInstMat,
          false,
          skipNavMesh,
          true,
          Boolean(inst.userData?.forceCollidable),
        );
        continue;
      }

      _localPos.set(localCenterX, localBb.min.y, localCenterZ);
      _worldPos.copy(_localPos).applyMatrix4(_worldInstMat);

      const radius = Math.max(0.12, baseRadiusXZ * maxScaleXZ);
      this.instancedColliders.push({
        minX: _instBox.min.x,
        minY: _instBox.min.y,
        minZ: _instBox.min.z,
        maxX: _instBox.max.x,
        maxY: _instBox.max.y,
        maxZ: _instBox.max.z,
        cx: _worldPos.x,
        cz: _worldPos.z,
        radius,
      });
    }
  }

  private pushNavVertex(x: number, y: number, z: number, nx: number, ny: number, nz: number): void {
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return;
    // Spatial voxel deduplication (0.40m XZ x 0.25m Y) using 50-bit safe integer key (zero string alloc)
    const vx = Math.round(x * 2.5);
    const vy = Math.round(y * 4.0);
    const vz = Math.round(z * 2.5);
    const voxelKey = ((vx + 65536) * 131072 + (vz + 65536)) * 65536 + (vy + 32768);
    if (this.navVoxelSeen.has(voxelKey)) return;
    this.navVoxelSeen.add(voxelKey);

    const idx = this.navVertices.length;
    this.navVertices.push({ x, y, z, nx, ny, nz });
    const gx = Math.floor(x / NAV_CELL_SIZE);
    const gz = Math.floor(z / NAV_CELL_SIZE);
    const cellKey = (gx + 65536) * 131072 + (gz + 65536);
    let bucket = this.navGrid.get(cellKey);
    if (!bucket) {
      bucket = [];
      this.navGrid.set(cellKey, bucket);
    }
    bucket.push(idx);
  }

  private addNavMeshTriangleVertices(
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    cx: number,
    cy: number,
    cz: number,
    nx: number,
    ny: number,
    nz: number,
    skipSubdiv = false,
  ): void {
    this.pushNavVertex(ax, ay, az, nx, ny, nz);
    this.pushNavVertex(bx, by, bz, nx, ny, nz);
    this.pushNavVertex(cx, cy, cz, nx, ny, nz);

    if (skipSubdiv) return;

    const ab = Math.hypot(bx - ax, bz - az);
    const bc = Math.hypot(cx - bx, cz - bz);
    const ca = Math.hypot(ax - cx, az - cz);
    const maxEdge = Math.max(ab, bc, ca);

    // Subdivide large plaza/floor boxes so every surface has nav-mesh vertices within ~1.5m
    if (maxEdge > 2.2) {
      const divs = Math.min(8, Math.ceil(maxEdge / 1.8));
      for (let i = 0; i <= divs; i++) {
        for (let j = 0; j <= divs - i; j++) {
          if (
            (i === 0 && j === 0) ||
            (i === divs && j === 0) ||
            (i === 0 && j === divs)
          ) {
            continue;
          }
          const u = i / divs;
          const v = j / divs;
          const w = 1 - u - v;
          this.pushNavVertex(
            w * ax + u * bx + v * cx,
            w * ay + u * by + v * cy,
            w * az + u * bz + v * cz,
            nx,
            ny,
            nz,
          );
        }
      }
    }
  }

  private rebuildStructures(
    rebuildFloor = true,
    rebuildWall = true,
    rebuildInst = true,
  ): void {
    if (rebuildFloor) {
      this.floorBvh = buildFlatBvh(
        this.floorTris.count,
        this.floorTris.minX,
        this.floorTris.minY,
        this.floorTris.minZ,
        this.floorTris.maxX,
        this.floorTris.maxY,
        this.floorTris.maxZ,
        this.floorTris.centX,
        this.floorTris.centY,
        this.floorTris.centZ,
      );
    }

    if (rebuildWall) {
      this.wallBvh = buildFlatBvh(
        this.wallTris.count,
        this.wallTris.minX,
        this.wallTris.minY,
        this.wallTris.minZ,
        this.wallTris.maxX,
        this.wallTris.maxY,
        this.wallTris.maxZ,
        this.wallTris.centX,
        this.wallTris.centY,
        this.wallTris.centZ,
      );
    }

    if (rebuildInst) {
      const icCount = this.instancedColliders.length;
      if (icCount > 0) {
        const minX = new Float32Array(icCount);
        const minY = new Float32Array(icCount);
        const minZ = new Float32Array(icCount);
        const maxX = new Float32Array(icCount);
        const maxY = new Float32Array(icCount);
        const maxZ = new Float32Array(icCount);
        const centX = new Float32Array(icCount);
        const centY = new Float32Array(icCount);
        const centZ = new Float32Array(icCount);
        for (let i = 0; i < icCount; i++) {
          const c = this.instancedColliders[i];
          minX[i] = c.cx - c.radius;
          minY[i] = c.minY;
          minZ[i] = c.cz - c.radius;
          maxX[i] = c.cx + c.radius;
          maxY[i] = c.maxY;
          maxZ[i] = c.cz + c.radius;
          centX[i] = c.cx;
          centY[i] = (c.minY + c.maxY) * 0.5;
          centZ[i] = c.cz;
        }
        this.instBvh = buildFlatBvh(icCount, minX, minY, minZ, maxX, maxY, maxZ, centX, centY, centZ);
      } else {
        this.instBvh = emptyFlatBvh();
      }
    }
  }

  public getStats(): PhysicsWorldStats {
    return {
      floorTriangles: this.floorTris.count,
      wallTriangles: this.wallTris.count,
      instancedColliders: this.instancedColliders.length,
      navVertices: this.navVertices.length,
      floorBvhNodes: this.floorBvh.nodeCount,
      wallBvhNodes: this.wallBvh.nodeCount,
    };
  }

  /**
   * Returns highest walkable floor triangle Y at (x, z) <= maxCeilingY.
   */
  public sampleFloorHeight(x: number, z: number, maxCeilingY = Infinity): number | null {
    const bvh = this.floorBvh;
    if (bvh.nodeCount === 0) return null;

    const indices = bvh.indices;
    const bMinX = bvh.minX;
    const bMinY = bvh.minY;
    const bMinZ = bvh.minZ;
    const bMaxX = bvh.maxX;
    const bMaxY = bvh.maxY;
    const bMaxZ = bvh.maxZ;
    const leftOrStart = bvh.leftOrStart;
    const rightOrCount = bvh.rightOrCount;
    const tris = this.floorTris;
    let bestY = -Infinity;
    let found = false;

    let sp = 0;
    _travStack[sp++] = 0;

    while (sp > 0) {
      const nIdx = _travStack[--sp];
      if (
        x < bMinX[nIdx] - 0.02 ||
        x > bMaxX[nIdx] + 0.02 ||
        z < bMinZ[nIdx] - 0.02 ||
        z > bMaxZ[nIdx] + 0.02 ||
        bMinY[nIdx] > maxCeilingY
      ) {
        continue;
      }

      const rc = rightOrCount[nIdx];
      if (rc <= 0) {
        const count = -rc;
        const start = leftOrStart[nIdx];
        for (let k = 0; k < count; k++) {
          const idx = indices[start + k];
          if (
            x < tris.minX[idx] - 0.01 ||
            x > tris.maxX[idx] + 0.01 ||
            z < tris.minZ[idx] - 0.01 ||
            z > tris.maxZ[idx] + 0.01 ||
            tris.minY[idx] > maxCeilingY
          ) {
            continue;
          }
          const hitY = sampleTriangleYAtXZ(
            x,
            z,
            tris.ax[idx],
            tris.ay[idx],
            tris.az[idx],
            tris.bx[idx],
            tris.by[idx],
            tris.bz[idx],
            tris.cx[idx],
            tris.cy[idx],
            tris.cz[idx],
          );
          if (hitY !== null && hitY <= maxCeilingY && hitY > bestY) {
            bestY = hitY;
            found = true;
          }
        }
      } else {
        if (sp + 2 <= _travStack.length) {
          _travStack[sp++] = rc;
          _travStack[sp++] = leftOrStart[nIdx];
        }
      }
    }

    return found ? bestY : null;
  }

  /**
   * Samples center + 4 rim offsets around (x, z) so wide props (pots/crates) never sink on sloped edges or curbs.
   */
  public sampleFootprintSupportY(
    x: number,
    z: number,
    radius: number,
    maxCeilingY = Infinity,
  ): number | null {
    const r = radius * 0.82;
    let bestY = -Infinity;
    let found = false;

    const cY = this.sampleFloorHeight(x, z, maxCeilingY);
    if (cY !== null) {
      bestY = cY;
      found = true;
    }

    const r1 = this.sampleFloorHeight(x + r, z, maxCeilingY);
    if (r1 !== null && r1 > bestY) {
      bestY = r1;
      found = true;
    }
    const r2 = this.sampleFloorHeight(x - r, z, maxCeilingY);
    if (r2 !== null && r2 > bestY) {
      bestY = r2;
      found = true;
    }
    const r3 = this.sampleFloorHeight(x, z + r, maxCeilingY);
    if (r3 !== null && r3 > bestY) {
      bestY = r3;
      found = true;
    }
    const r4 = this.sampleFloorHeight(x, z - r, maxCeilingY);
    if (r4 !== null && r4 > bestY) {
      bestY = r4;
      found = true;
    }

    return found ? bestY : null;
  }

  /**
   * Spatial-hash lookup of the nearest floor navigation mesh vertex to (x, y, z).
   */
  public findNearestNavVertex(
    x: number,
    y: number,
    z: number,
    maxSearchRadius = 4.5,
  ): (NavMeshVertex & { distance: number }) | null {
    if (this.navVertices.length === 0) return null;

    const cellRad = Math.max(1, Math.ceil(maxSearchRadius / NAV_CELL_SIZE));
    const cx = Math.floor(x / NAV_CELL_SIZE);
    const cz = Math.floor(z / NAV_CELL_SIZE);
    const maxR2 = maxSearchRadius * maxSearchRadius;

    let bestIdx = -1;
    let bestScore = Infinity;
    let bestDist = Infinity;

    for (let gx = cx - cellRad; gx <= cx + cellRad; gx++) {
      const cellRow = (gx + 65536) * 131072;
      for (let gz = cz - cellRad; gz <= cz + cellRad; gz++) {
        const bucket = this.navGrid.get(cellRow + (gz + 65536));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const vIdx = bucket[i];
          const v = this.navVertices[vIdx];
          const dx = v.x - x;
          const dy = v.y - y;
          const dz = v.z - z;
          const xz2 = dx * dx + dz * dz;
          if (xz2 > maxR2) continue;
          // Prioritize vertices on the same walkable vertical tier while penalizing distant elevations
          const tierPenalty = Math.abs(dy) > 1.25 ? dy * dy * 4.0 : dy * dy * 0.65;
          const score = xz2 + tierPenalty;
          if (score < bestScore) {
            bestScore = score;
            bestIdx = vIdx;
            bestDist = Math.sqrt(xz2 + dy * dy);
          }
        }
      }
    }

    if (bestIdx < 0) return null;
    const best = this.navVertices[bestIdx];
    return {
      x: best.x,
      y: best.y,
      z: best.z,
      nx: best.nx,
      ny: best.ny,
      nz: best.nz,
      distance: bestDist,
    };
  }

  /**
   * Resolves horizontal cylinder movement against StaticWallBVH + InstancedColliders.
   * Substeps fast movement and iterates 3 relaxation passes to prevent wall tunneling.
   */
  public resolveHorizontalCollision(
    prevX: number,
    prevZ: number,
    nextX: number,
    nextZ: number,
    baseY: number,
    height: number,
    radius: number,
    stepUp = 0.24,
  ): HorizontalCollisionResult {
    const dxTotal = nextX - prevX;
    const dzTotal = nextZ - prevZ;
    const totalDist = Math.hypot(dxTotal, dzTotal);
    const maxSubstep = Math.max(0.12, radius * 0.5);
    const substeps = Math.max(1, Math.min(24, Math.ceil(totalDist / maxSubstep)));

    let curX = prevX;
    let curZ = prevZ;
    let collided = false;
    let hitNx = 0;
    let hitNz = 0;

    const clipMinY = baseY + stepUp;
    const clipMaxY = baseY + Math.max(stepUp + 0.12, height - 0.06);

    for (let s = 0; s < substeps; s++) {
      curX += dxTotal / substeps;
      curZ += dzTotal / substeps;

      for (let pass = 0; pass < 3; pass++) {
        let pushedInPass = false;

        // 1. Static wall triangle BVH push-out
        if (this.wallBvh.nodeCount > 0) {
          const res = this.resolveAgainstWallBvh(curX, curZ, clipMinY, clipMaxY, radius);
          if (res.pushed) {
            curX = res.x;
            curZ = res.z;
            collided = true;
            hitNx = res.nx;
            hitNz = res.nz;
            pushedInPass = true;
          }
        }

        // 2. Solid InstancedMesh colliders (tree trunks, boulders, courtyard columns)
        if (this.instBvh.nodeCount > 0) {
          const iRes = this.resolveAgainstInstancedBvh(curX, curZ, clipMinY, clipMaxY, radius);
          if (iRes.pushed) {
            curX = iRes.x;
            curZ = iRes.z;
            collided = true;
            hitNx = iRes.nx;
            hitNz = iRes.nz;
            pushedInPass = true;
          }
        }

        if (!pushedInPass) break;
      }
    }

    return {
      x: curX,
      z: curZ,
      collided,
      hitNormalX: hitNx,
      hitNormalZ: hitNz,
    };
  }

  /**
   * Computes flush horizontal wall clearance for static/interactive asset placement.
   */
  public findNearestWallClearance(
    x: number,
    z: number,
    baseY: number,
    height: number,
    radius: number,
  ): WallClearanceResult {
    const res = this.resolveHorizontalCollision(
      x,
      z,
      x,
      z,
      baseY,
      height,
      radius,
      0.16,
    );
    return {
      x: res.x,
      z: res.z,
      pushed: res.collided,
      normalX: res.hitNormalX,
      normalZ: res.hitNormalZ,
    };
  }

  private resolveAgainstWallBvh(
    cx: number,
    cz: number,
    clipMinY: number,
    clipMaxY: number,
    radius: number,
  ): { x: number; z: number; pushed: boolean; nx: number; nz: number } {
    const bvh = this.wallBvh;
    const indices = bvh.indices;
    const bMinX = bvh.minX;
    const bMinY = bvh.minY;
    const bMinZ = bvh.minZ;
    const bMaxX = bvh.maxX;
    const bMaxY = bvh.maxY;
    const bMaxZ = bvh.maxZ;
    const leftOrStart = bvh.leftOrStart;
    const rightOrCount = bvh.rightOrCount;
    const tris = this.wallTris;

    let curX = cx;
    let curZ = cz;
    let pushed = false;
    let outNx = 0;
    let outNz = 0;
    const rSq = radius * radius;

    let sp = 0;
    _travStack[sp++] = 0;

    while (sp > 0) {
      const nIdx = _travStack[--sp];
      if (
        curX + radius < bMinX[nIdx] ||
        curX - radius > bMaxX[nIdx] ||
        curZ + radius < bMinZ[nIdx] ||
        curZ - radius > bMaxZ[nIdx] ||
        bMaxY[nIdx] <= clipMinY ||
        bMinY[nIdx] >= clipMaxY
      ) {
        continue;
      }

      const rc = rightOrCount[nIdx];
      if (rc <= 0) {
        const count = -rc;
        const start = leftOrStart[nIdx];
        for (let k = 0; k < count; k++) {
          const idx = indices[start + k];
          if (
            curX + radius < tris.minX[idx] ||
            curX - radius > tris.maxX[idx] ||
            curZ + radius < tris.minZ[idx] ||
            curZ - radius > tris.maxZ[idx] ||
            tris.maxY[idx] <= clipMinY ||
            tris.minY[idx] >= clipMaxY
          ) {
            continue;
          }

          let polyCount = 3;
          _clipInX[0] = tris.ax[idx];
          _clipInY[0] = tris.ay[idx];
          _clipInZ[0] = tris.az[idx];
          _clipInX[1] = tris.bx[idx];
          _clipInY[1] = tris.by[idx];
          _clipInZ[1] = tris.bz[idx];
          _clipInX[2] = tris.cx[idx];
          _clipInY[2] = tris.cy[idx];
          _clipInZ[2] = tris.cz[idx];

          if (tris.minY[idx] < clipMinY || tris.maxY[idx] > clipMaxY) {
            polyCount = clipYPlane(
              3,
              _clipInX,
              _clipInY,
              _clipInZ,
              _clipTmpX,
              _clipTmpY,
              _clipTmpZ,
              clipMinY,
              true,
            );
            if (polyCount === 0) continue;
            polyCount = clipYPlane(
              polyCount,
              _clipTmpX,
              _clipTmpY,
              _clipTmpZ,
              _clipOutX,
              _clipOutY,
              _clipOutZ,
              clipMaxY,
              false,
            );
            if (polyCount < 2) continue;
          } else {
            for (let p = 0; p < 3; p++) {
              _clipOutX[p] = _clipInX[p];
              _clipOutZ[p] = _clipInZ[p];
            }
          }

          let bestDistSq = Infinity;
          let closestX = curX;
          let closestZ = curZ;

          for (let p = 0; p < polyCount; p++) {
            const q = (p + 1) % polyCount;
            const x0 = _clipOutX[p];
            const z0 = _clipOutZ[p];
            const x1 = _clipOutX[q];
            const z1 = _clipOutZ[q];
            const ex = x1 - x0;
            const ez = z1 - z0;
            const lenSq = ex * ex + ez * ez;
            let t = 0;
            if (lenSq > 1e-10) {
              t = ((curX - x0) * ex + (curZ - z0) * ez) / lenSq;
              if (t < 0) t = 0;
              else if (t > 1) t = 1;
            }
            const px = x0 + ex * t;
            const pz = z0 + ez * t;
            const dx = curX - px;
            const dz = curZ - pz;
            const dSq = dx * dx + dz * dz;
            if (dSq < bestDistSq) {
              bestDistSq = dSq;
              closestX = px;
              closestZ = pz;
            }
          }

          const inside =
            polyCount >= 3 && pointInConvexPolyXZ(curX, curZ, _clipOutX, _clipOutZ, polyCount);

          if (inside || bestDistSq < rSq) {
            const dist = Math.sqrt(bestDistSq);
            let nx: number;
            let nz: number;
            let pen: number;

            if (inside) {
              nx = dist > 1e-6 ? (closestX - curX) / dist : 0;
              nz = dist > 1e-6 ? (closestZ - curZ) / dist : 1;
              pen = radius + dist;
            } else if (dist > 1e-6) {
              nx = (curX - closestX) / dist;
              nz = (curZ - closestZ) / dist;
              pen = radius - dist;
            } else {
              // Exactly on edge: push using horizontal component of triangle normal
              _vA.set(tris.bx[idx] - tris.ax[idx], tris.by[idx] - tris.ay[idx], tris.bz[idx] - tris.az[idx]);
              _vB.set(tris.cx[idx] - tris.ax[idx], tris.cy[idx] - tris.ay[idx], tris.cz[idx] - tris.az[idx]);
              _vC.crossVectors(_vA, _vB);
              const nLen = Math.hypot(_vC.x, _vC.z);
              nx = nLen > 1e-6 ? _vC.x / nLen : 0;
              nz = nLen > 1e-6 ? _vC.z / nLen : 1;
              pen = radius;
            }

            if (pen > 0) {
              curX += nx * pen;
              curZ += nz * pen;
              pushed = true;
              outNx = nx;
              outNz = nz;
            }
          }
        }
      } else {
        if (sp + 2 <= _travStack.length) {
          _travStack[sp++] = rc;
          _travStack[sp++] = leftOrStart[nIdx];
        }
      }
    }

    return { x: curX, z: curZ, pushed, nx: outNx, nz: outNz };
  }

  private resolveAgainstInstancedBvh(
    cx: number,
    cz: number,
    clipMinY: number,
    clipMaxY: number,
    radius: number,
  ): { x: number; z: number; pushed: boolean; nx: number; nz: number } {
    const bvh = this.instBvh;
    const indices = bvh.indices;
    const bMinX = bvh.minX;
    const bMinY = bvh.minY;
    const bMinZ = bvh.minZ;
    const bMaxX = bvh.maxX;
    const bMaxY = bvh.maxY;
    const bMaxZ = bvh.maxZ;
    const leftOrStart = bvh.leftOrStart;
    const rightOrCount = bvh.rightOrCount;

    let curX = cx;
    let curZ = cz;
    let pushed = false;
    let outNx = 0;
    let outNz = 0;

    let sp = 0;
    _travStack[sp++] = 0;

    while (sp > 0) {
      const nIdx = _travStack[--sp];
      if (
        curX + radius < bMinX[nIdx] ||
        curX - radius > bMaxX[nIdx] ||
        curZ + radius < bMinZ[nIdx] ||
        curZ - radius > bMaxZ[nIdx] ||
        bMaxY[nIdx] <= clipMinY ||
        bMinY[nIdx] >= clipMaxY
      ) {
        continue;
      }

      const rc = rightOrCount[nIdx];
      if (rc <= 0) {
        const count = -rc;
        const start = leftOrStart[nIdx];
        for (let k = 0; k < count; k++) {
          const c = this.instancedColliders[indices[start + k]];
          if (c.maxY <= clipMinY || c.minY >= clipMaxY) continue;
          const dx = curX - c.cx;
          const dz = curZ - c.cz;
          const minSep = radius + c.radius;
          const distSq = dx * dx + dz * dz;
          if (distSq < minSep * minSep) {
            const dist = Math.sqrt(distSq);
            const nx = dist > 1e-6 ? dx / dist : 1;
            const nz = dist > 1e-6 ? dz / dist : 0;
            const pen = minSep - dist;
            curX += nx * pen;
            curZ += nz * pen;
            pushed = true;
            outNx = nx;
            outNz = nz;
          }
        }
      } else {
        if (sp + 2 <= _travStack.length) {
          _travStack[sp++] = rc;
          _travStack[sp++] = leftOrStart[nIdx];
        }
      }
    }

    return { x: curX, z: curZ, pushed, nx: outNx, nz: outNz };
  }

  /**
   * Zero-allocation segment raycast against the full static scene BVH (all walls, buildings,
   * roofs/floors, fences, columns, and instanced tree trunks/boulders).
   * Returns closest hit distance in [minDist, maxDist], or null if sightline is unobstructed.
   */
  public raycastSegment(
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    maxDist: number,
    minDist = 0.08,
  ): number | null {
    if (maxDist <= minDist) return null;
    let bestT = maxDist;
    let hit = false;

    const invDx = Math.abs(dx) > 1e-8 ? 1 / dx : dx >= 0 ? 1e12 : -1e12;
    const invDy = Math.abs(dy) > 1e-8 ? 1 / dy : dy >= 0 ? 1e12 : -1e12;
    const invDz = Math.abs(dz) > 1e-8 ? 1 / dz : dz >= 0 ? 1e12 : -1e12;

    const wallT = this.raycastTriBvh(
      this.wallBvh,
      this.wallTris,
      ox,
      oy,
      oz,
      dx,
      dy,
      dz,
      invDx,
      invDy,
      invDz,
      minDist,
      bestT,
    );
    if (wallT !== null) {
      bestT = wallT;
      hit = true;
    }

    const floorT = this.raycastTriBvh(
      this.floorBvh,
      this.floorTris,
      ox,
      oy,
      oz,
      dx,
      dy,
      dz,
      invDx,
      invDy,
      invDz,
      minDist,
      bestT,
    );
    if (floorT !== null) {
      bestT = floorT;
      hit = true;
    }

    const instT = this.raycastInstancedBvh(
      ox,
      oy,
      oz,
      dx,
      dy,
      dz,
      invDx,
      invDy,
      invDz,
      minDist,
      bestT,
    );
    if (instT !== null) {
      bestT = instT;
      hit = true;
    }

    return hit ? bestT : null;
  }

  private raycastTriBvh(
    bvh: FlatBvh,
    tris: TriList,
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    invDx: number,
    invDy: number,
    invDz: number,
    minDist: number,
    maxDist: number,
  ): number | null {
    if (bvh.nodeCount === 0) return null;

    const bMinX = bvh.minX;
    const bMinY = bvh.minY;
    const bMinZ = bvh.minZ;
    const bMaxX = bvh.maxX;
    const bMaxY = bvh.maxY;
    const bMaxZ = bvh.maxZ;
    const leftOrStart = bvh.leftOrStart;
    const rightOrCount = bvh.rightOrCount;
    const indices = bvh.indices;

    let bestT = maxDist;
    let found = false;
    let sp = 0;
    _travStack[sp++] = 0;

    while (sp > 0) {
      const nIdx = _travStack[--sp];

      // Slab ray-AABB test
      const tx1 = (bMinX[nIdx] - ox) * invDx;
      const tx2 = (bMaxX[nIdx] - ox) * invDx;
      let tMin = tx1 < tx2 ? tx1 : tx2;
      let tMax = tx1 > tx2 ? tx1 : tx2;

      const ty1 = (bMinY[nIdx] - oy) * invDy;
      const ty2 = (bMaxY[nIdx] - oy) * invDy;
      const tyMin = ty1 < ty2 ? ty1 : ty2;
      const tyMax = ty1 > ty2 ? ty1 : ty2;
      if (tyMin > tMin) tMin = tyMin;
      if (tyMax < tMax) tMax = tyMax;

      const tz1 = (bMinZ[nIdx] - oz) * invDz;
      const tz2 = (bMaxZ[nIdx] - oz) * invDz;
      const tzMin = tz1 < tz2 ? tz1 : tz2;
      const tzMax = tz1 > tz2 ? tz1 : tz2;
      if (tzMin > tMin) tMin = tzMin;
      if (tzMax < tMax) tMax = tzMax;

      if (tMax < tMin || tMax < minDist || tMin > bestT) {
        continue;
      }

      const rc = rightOrCount[nIdx];
      if (rc <= 0) {
        const count = -rc;
        const start = leftOrStart[nIdx];
        for (let k = 0; k < count; k++) {
          const idx = indices[start + k];
          const ax = tris.ax[idx];
          const ay = tris.ay[idx];
          const az = tris.az[idx];
          const e1x = tris.bx[idx] - ax;
          const e1y = tris.by[idx] - ay;
          const e1z = tris.bz[idx] - az;
          const e2x = tris.cx[idx] - ax;
          const e2y = tris.cy[idx] - ay;
          const e2z = tris.cz[idx] - az;

          // Double-sided Möller-Trumbore ray-triangle intersection
          const hx = dy * e2z - dz * e2y;
          const hy = dz * e2x - dx * e2z;
          const hz = dx * e2y - dy * e2x;
          const det = e1x * hx + e1y * hy + e1z * hz;
          if (det > -1e-7 && det < 1e-7) continue;

          const invDet = 1 / det;
          const sx = ox - ax;
          const sy = oy - ay;
          const sz = oz - az;
          const u = invDet * (sx * hx + sy * hy + sz * hz);
          if (u < 0 || u > 1) continue;

          const qx = sy * e1z - sz * e1y;
          const qy = sz * e1x - sx * e1z;
          const qz = sx * e1y - sy * e1x;
          const v = invDet * (dx * qx + dy * qy + dz * qz);
          if (v < 0 || u + v > 1) continue;

          const t = invDet * (e2x * qx + e2y * qy + e2z * qz);
          if (t >= minDist && t < bestT) {
            bestT = t;
            found = true;
          }
        }
      } else {
        if (sp + 2 <= _travStack.length) {
          _travStack[sp++] = rc;
          _travStack[sp++] = leftOrStart[nIdx];
        }
      }
    }

    return found ? bestT : null;
  }

  private raycastInstancedBvh(
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    invDx: number,
    invDy: number,
    invDz: number,
    minDist: number,
    maxDist: number,
  ): number | null {
    const bvh = this.instBvh;
    if (bvh.nodeCount === 0) return null;

    const bMinX = bvh.minX;
    const bMinY = bvh.minY;
    const bMinZ = bvh.minZ;
    const bMaxX = bvh.maxX;
    const bMaxY = bvh.maxY;
    const bMaxZ = bvh.maxZ;
    const leftOrStart = bvh.leftOrStart;
    const rightOrCount = bvh.rightOrCount;
    const indices = bvh.indices;

    const a = dx * dx + dz * dz;
    let bestT = maxDist;
    let found = false;
    let sp = 0;
    _travStack[sp++] = 0;

    while (sp > 0) {
      const nIdx = _travStack[--sp];

      const tx1 = (bMinX[nIdx] - ox) * invDx;
      const tx2 = (bMaxX[nIdx] - ox) * invDx;
      let tMin = tx1 < tx2 ? tx1 : tx2;
      let tMax = tx1 > tx2 ? tx1 : tx2;

      const ty1 = (bMinY[nIdx] - oy) * invDy;
      const ty2 = (bMaxY[nIdx] - oy) * invDy;
      const tyMin = ty1 < ty2 ? ty1 : ty2;
      const tyMax = ty1 > ty2 ? ty1 : ty2;
      if (tyMin > tMin) tMin = tyMin;
      if (tyMax < tMax) tMax = tyMax;

      const tz1 = (bMinZ[nIdx] - oz) * invDz;
      const tz2 = (bMaxZ[nIdx] - oz) * invDz;
      const tzMin = tz1 < tz2 ? tz1 : tz2;
      const tzMax = tz1 > tz2 ? tz1 : tz2;
      if (tzMin > tMin) tMin = tzMin;
      if (tzMax < tMax) tMax = tzMax;

      if (tMax < tMin || tMax < minDist || tMin > bestT) {
        continue;
      }

      const rc = rightOrCount[nIdx];
      if (rc <= 0) {
        const count = -rc;
        const start = leftOrStart[nIdx];
        for (let k = 0; k < count; k++) {
          const c = this.instancedColliders[indices[start + k]];
          if (a < 1e-8) continue;
          const rx = ox - c.cx;
          const rz = oz - c.cz;
          const b = 2 * (rx * dx + rz * dz);
          const cc = rx * rx + rz * rz - c.radius * c.radius;
          const disc = b * b - 4 * a * cc;
          if (disc < 0) continue;
          const sqrtD = Math.sqrt(disc);
          const t0 = (-b - sqrtD) / (2 * a);
          const t1 = (-b + sqrtD) / (2 * a);
          if (t0 >= minDist && t0 < bestT) {
            const hy = oy + dy * t0;
            if (hy >= c.minY && hy <= c.maxY) {
              bestT = t0;
              found = true;
              continue;
            }
          }
          if (t1 >= minDist && t1 < bestT) {
            const hy = oy + dy * t1;
            if (hy >= c.minY && hy <= c.maxY) {
              bestT = t1;
              found = true;
            }
          }
        }
      } else {
        if (sp + 2 <= _travStack.length) {
          _travStack[sp++] = rc;
          _travStack[sp++] = leftOrStart[nIdx];
        }
      }
    }

    return found ? bestT : null;
  }
}
