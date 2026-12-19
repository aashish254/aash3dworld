import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const _globalTextureCache = new Map<string, THREE.Texture>();
const _scopedMaterialCache = new WeakMap<object, Map<string, THREE.Material>>();
const _globalMaterialCache = new Map<string, THREE.Material>();

const _invRootMat = new THREE.Matrix4();
const _localToRoot = new THREE.Matrix4();

export function getCachedTexture<T extends THREE.Texture>(key: string, factory: () => T): T {
  const existing = _globalTextureCache.get(key);
  if (existing) return existing as T;
  const created = factory();
  created.userData = { ...created.userData, __cachedSingleton: true };
  _globalTextureCache.set(key, created);
  return created;
}

export function getCachedMaterial<T extends THREE.Material>(
  scope: object | null | undefined,
  key: string,
  factory: () => T,
): T {
  if (!scope) {
    const existing = _globalMaterialCache.get(key);
    if (existing) return existing as T;
    const created = factory();
    created.userData = { ...created.userData, __cachedSingleton: true };
    _globalMaterialCache.set(key, created);
    return created;
  }

  let map = _scopedMaterialCache.get(scope);
  if (!map) {
    map = new Map<string, THREE.Material>();
    _scopedMaterialCache.set(scope, map);
  }
  const existing = map.get(key);
  if (existing) return existing as T;
  const created = factory();
  map.set(key, created);
  return created;
}

export function isInsideNoMergeSubtree(obj: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    const ud = cur.userData;
    if (
      ud &&
      (ud.noMerge ||
        ud.isInteractiveProp ||
        ud.isReflectiveWater ||
        typeof ud.prayerFlagMode === 'string')
    ) {
      return true;
    }
    cur = cur.parent;
  }
  return false;
}

export function isInsideOccluderSubtree(
  obj: THREE.Object3D,
  extraOccluders?: Set<THREE.Object3D>,
): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (cur.userData?.isOccluder || extraOccluders?.has(cur)) return true;
    cur = cur.parent;
  }
  return false;
}

function isInsideNonCollidableSubtree(obj: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (cur.userData?.nonCollidable) return true;
    cur = cur.parent;
  }
  return false;
}

function isInsideSkipNavMeshSubtree(obj: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (cur.userData?.skipNavMesh) return true;
    cur = cur.parent;
  }
  return false;
}

function flipNonIndexedWinding(geo: THREE.BufferGeometry): void {
  const attrs = geo.attributes;
  const pos = attrs.position;
  if (!pos) return;
  const vertCount = pos.count;
  for (const attrName of Object.keys(attrs)) {
    const attr = attrs[attrName] as THREE.BufferAttribute;
    const itemSize = attr.itemSize;
    const arr = attr.array as Float32Array;
    if (!arr || typeof arr.length !== 'number') continue;
    for (let i = 0; i + 2 < vertCount; i += 3) {
      const i1 = (i + 1) * itemSize;
      const i2 = (i + 2) * itemSize;
      for (let k = 0; k < itemSize; k++) {
        const tmp = arr[i1 + k];
        arr[i1 + k] = arr[i2 + k];
        arr[i2 + k] = tmp;
      }
    }
    attr.needsUpdate = true;
  }
}

export interface MergeStaticMeshesOptions {
  skipObjects?: Set<THREE.Object3D>;
  occluderSet?: Set<THREE.Object3D>;
  cameraOccludersOut?: THREE.Object3D[];
  minBucketSize?: number;
  preserveCustomShaderMaterials?: boolean;
}

/**
 * Merges static non-interactive meshes sharing the same material and physical/shadow/occluder flags
 * into single BufferGeometry meshes relative to `root` to drastically cut draw calls with zero visual loss.
 */
export function mergeStaticMeshesByMaterial(
  root: THREE.Group,
  options: MergeStaticMeshesOptions = {},
): THREE.Mesh[] {
  root.updateMatrixWorld(true);
  _invRootMat.copy(root.matrixWorld).invert();

  const skipObjects = options.skipObjects;
  const occluderSet = options.occluderSet;
  const minBucketSize = options.minBucketSize ?? 2;
  const preserveCustomShaderMaterials = options.preserveCustomShaderMaterials ?? false;

  interface MergeBucket {
    mat: THREE.Material;
    castShadow: boolean;
    receiveShadow: boolean;
    isOccluder: boolean;
    nonCollidable: boolean;
    skipNavMesh: boolean;
    renderOrder: number;
    meshes: THREE.Mesh[];
  }

  const buckets = new Map<string, MergeBucket>();
  const matIds = new Map<THREE.Material, number>();
  let nextMatId = 1;
  const preservedOccluders: THREE.Object3D[] = [];

  root.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    if ((obj as THREE.InstancedMesh).isInstancedMesh) return;
    if ((obj as THREE.SkinnedMesh).isSkinnedMesh) return;
    const mesh = obj as THREE.Mesh;
    if (mesh.morphTargetInfluences && mesh.morphTargetInfluences.length > 0) return;

    const occ = isInsideOccluderSubtree(mesh, occluderSet);

    if (
      obj === root ||
      skipObjects?.has(obj) ||
      obj.layers.mask !== 1 ||
      isInsideNoMergeSubtree(obj) ||
      Array.isArray(mesh.material) ||
      !mesh.material ||
      !mesh.geometry
    ) {
      if (occ) preservedOccluders.push(mesh);
      return;
    }

    const mat = mesh.material;
    if ((mat as THREE.ShaderMaterial).isShaderMaterial) {
      if (occ) preservedOccluders.push(mesh);
      return;
    }
    if (preserveCustomShaderMaterials && typeof mat.onBeforeCompile === 'function') {
      const hasCustom =
        mat.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile &&
        Boolean(mat.customProgramCacheKey);
      if (hasCustom) {
        if (occ) preservedOccluders.push(mesh);
        return;
      }
    }
    // Keep additive / depthWrite=false transparent overlays independent so draw sorting stays exact
    if (mat.transparent && !mat.depthWrite) {
      if (occ) preservedOccluders.push(mesh);
      return;
    }

    let mId = matIds.get(mat);
    if (!mId) {
      mId = nextMatId++;
      matIds.set(mat, mId);
    }

    const nonCollidable = isInsideNonCollidableSubtree(mesh);
    const skipNavMesh = isInsideSkipNavMeshSubtree(mesh);
    const key = `${mId}_${mesh.castShadow ? 1 : 0}_${mesh.receiveShadow ? 1 : 0}_${occ ? 1 : 0}_${nonCollidable ? 1 : 0}_${skipNavMesh ? 1 : 0}_${mesh.renderOrder}`;

    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        mat,
        castShadow: mesh.castShadow,
        receiveShadow: mesh.receiveShadow,
        isOccluder: occ,
        nonCollidable,
        skipNavMesh,
        renderOrder: mesh.renderOrder,
        meshes: [],
      };
      buckets.set(key, bucket);
    }
    bucket.meshes.push(mesh);
  });

  const mergedMeshes: THREE.Mesh[] = [];
  const toRemove: THREE.Mesh[] = [];
  const geosToMergeFrom: Set<THREE.BufferGeometry> = new Set();

  for (const bucket of buckets.values()) {
    if (bucket.meshes.length < minBucketSize) {
      if (bucket.isOccluder) {
        for (const m of bucket.meshes) preservedOccluders.push(m);
      }
      continue;
    }

    let hasAnyColor = false;
    for (const m of bucket.meshes) {
      if (m.geometry.getAttribute('color')) {
        hasAnyColor = true;
        break;
      }
    }

    const geos: THREE.BufferGeometry[] = [];
    for (const m of bucket.meshes) {
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      if (!g.getAttribute('normal')) {
        g.computeVertexNormals();
      }
      const posAttr = g.getAttribute('position');
      if (!posAttr || posAttr.count === 0) {
        g.dispose();
        continue;
      }
      if (!g.getAttribute('uv')) {
        g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(posAttr.count * 2), 2));
      }
      if (!g.getAttribute('uv1')) {
        g.setAttribute('uv1', g.getAttribute('uv').clone());
      }
      if (hasAnyColor && !g.getAttribute('color')) {
        const colArr = new Float32Array(posAttr.count * 3);
        colArr.fill(1);
        g.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
      }

      for (const attrName of Object.keys(g.attributes)) {
        if (
          attrName !== 'position' &&
          attrName !== 'normal' &&
          attrName !== 'uv' &&
          attrName !== 'uv1' &&
          !(hasAnyColor && attrName === 'color')
        ) {
          g.deleteAttribute(attrName);
        }
      }

      _localToRoot.copy(_invRootMat).multiply(m.matrixWorld);
      g.applyMatrix4(_localToRoot);
      if (_localToRoot.determinant() < 0) {
        flipNonIndexedWinding(g);
      }
      geos.push(g);
    }

    if (geos.length === 0) continue;
    const merged = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    if (!merged) {
      if (bucket.isOccluder) {
        for (const m of bucket.meshes) preservedOccluders.push(m);
      }
      continue;
    }

    for (const m of bucket.meshes) {
      geosToMergeFrom.add(m.geometry);
      toRemove.push(m);
    }

    const mergedMesh = new THREE.Mesh(merged, bucket.mat);
    mergedMesh.castShadow = bucket.castShadow;
    mergedMesh.receiveShadow = bucket.receiveShadow;
    mergedMesh.renderOrder = bucket.renderOrder;
    mergedMesh.userData.isMergedBatch = true;
    if (bucket.nonCollidable) mergedMesh.userData.nonCollidable = true;
    if (bucket.skipNavMesh) mergedMesh.userData.skipNavMesh = true;
    if (bucket.isOccluder) mergedMesh.userData.isOccluder = true;
    root.add(mergedMesh);
    mergedMeshes.push(mergedMesh);
    if (bucket.isOccluder) preservedOccluders.push(mergedMesh);
  }

  for (const m of toRemove) {
    m.parent?.remove(m);
  }
  const stillReferenced = new Set<THREE.BufferGeometry>();
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh && (obj as THREE.Mesh).geometry) {
      stillReferenced.add((obj as THREE.Mesh).geometry);
    }
  });
  geosToMergeFrom.forEach((g) => {
    if (!stillReferenced.has(g)) g.dispose();
  });

  if (options.cameraOccludersOut) {
    options.cameraOccludersOut.length = 0;
    options.cameraOccludersOut.push(...preservedOccluders);
  }

  return mergedMeshes;
}

export interface ChunkInstancedMeshesOptions {
  skipObjects?: Set<THREE.Object3D>;
  cellSize?: number;
  minHorizontalSpan?: number;
  minInstances?: number;
}

export interface ChunkInstancedMeshesReport {
  splitCount: number;
  addedChunks: number;
  removedOriginals: number;
}

const _chunkInstMat = new THREE.Matrix4();
const _chunkWorldMat = new THREE.Matrix4();
const _chunkWorldPos = new THREE.Vector3();
const _chunkColor = new THREE.Color();
const _chunkLocalBox = new THREE.Box3();
const _chunkWorldBox = new THREE.Box3();

function isInsideNoChunkSubtree(obj: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    const ud = cur.userData;
    if (
      ud &&
      (ud.noChunk ||
        ud.isDynamic ||
        ud.isAnimated ||
        ud.isInteractiveProp ||
        ud.isReflectiveWater)
    ) {
      return true;
    }
    cur = cur.parent;
  }
  return false;
}

/**
 * Splits static world-spanning InstancedMeshes into spatial grid chunks sharing the exact same
 * BufferGeometry and Material. Preserves every instance transform, color, shader uniform, and
 * shadow identically while unlocking per-chunk camera frustum and shadow-frustum culling.
 */
export function chunkStaticWorldInstancedMeshes(
  roots: THREE.Object3D[],
  options: ChunkInstancedMeshesOptions = {},
): ChunkInstancedMeshesReport {
  const skipObjects = options.skipObjects;
  const cellSize = options.cellSize ?? 84;
  const minHorizontalSpan = options.minHorizontalSpan ?? 120;
  const minInstances = options.minInstances ?? 16;

  const candidates: THREE.InstancedMesh[] = [];
  for (const root of roots) {
    if (!root) continue;
    root.updateMatrixWorld(true);
    root.traverse((obj) => {
      if (!(obj as THREE.InstancedMesh).isInstancedMesh) return;
      const im = obj as THREE.InstancedMesh;
      if (
        !im.parent ||
        im.count < minInstances ||
        im.layers.mask !== 1 ||
        skipObjects?.has(im) ||
        isInsideNoChunkSubtree(im) ||
        Object.prototype.hasOwnProperty.call(im, 'onBeforeRender') ||
        !im.geometry
      ) {
        return;
      }
      if (!im.boundingBox) im.computeBoundingBox();
      if (!im.boundingBox || im.boundingBox.isEmpty()) return;
      _chunkLocalBox.copy(im.boundingBox);
      _chunkWorldBox.copy(_chunkLocalBox).applyMatrix4(im.matrixWorld);
      const spanX = _chunkWorldBox.max.x - _chunkWorldBox.min.x;
      const spanZ = _chunkWorldBox.max.z - _chunkWorldBox.min.z;
      if (Math.max(spanX, spanZ) < minHorizontalSpan) return;
      candidates.push(im);
    });
  }

  let splitCount = 0;
  let addedChunks = 0;
  let removedOriginals = 0;

  for (const im of candidates) {
    const parent = im.parent;
    if (!parent) continue;

    const buckets = new Map<string, number[]>();
    for (let i = 0; i < im.count; i++) {
      im.getMatrixAt(i, _chunkInstMat);
      _chunkWorldMat.multiplyMatrices(im.matrixWorld, _chunkInstMat);
      _chunkWorldPos.setFromMatrixPosition(_chunkWorldMat);
      const cx = Math.floor(_chunkWorldPos.x / cellSize);
      const cz = Math.floor(_chunkWorldPos.z / cellSize);
      const key = `${cx}_${cz}`;
      let list = buckets.get(key);
      if (!list) {
        list = [];
        buckets.set(key, list);
      }
      list.push(i);
    }

    if (buckets.size < 2) continue;

    const hasColors = Boolean(im.instanceColor);
    const created: THREE.InstancedMesh[] = [];
    for (const indices of buckets.values()) {
      const chunk = new THREE.InstancedMesh(im.geometry, im.material, indices.length);
      chunk.name = im.name;
      chunk.position.copy(im.position);
      chunk.quaternion.copy(im.quaternion);
      chunk.scale.copy(im.scale);
      chunk.castShadow = im.castShadow;
      chunk.receiveShadow = im.receiveShadow;
      chunk.renderOrder = im.renderOrder;
      chunk.frustumCulled = im.frustumCulled;
      chunk.layers.mask = im.layers.mask;
      chunk.userData = { ...im.userData, isSpatialChunk: true };

      for (let j = 0; j < indices.length; j++) {
        const srcIdx = indices[j];
        im.getMatrixAt(srcIdx, _chunkInstMat);
        chunk.setMatrixAt(j, _chunkInstMat);
        if (hasColors) {
          im.getColorAt(srcIdx, _chunkColor);
          chunk.setColorAt(j, _chunkColor);
        }
      }
      chunk.instanceMatrix.needsUpdate = true;
      if (chunk.instanceColor) chunk.instanceColor.needsUpdate = true;
      chunk.computeBoundingBox();
      chunk.computeBoundingSphere();
      created.push(chunk);
    }

    for (const chunk of created) {
      parent.add(chunk);
      addedChunks++;
    }
    parent.remove(im);
    // Intentionally do NOT dispose shared geometry/material because all chunks reuse them.
    im.dispose();
    splitCount++;
    removedOriginals++;
  }

  return { splitCount, addedChunks, removedOriginals };
}

function isInsideDynamicOpacitySubtree(obj: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    const ud = cur.userData;
    if (
      ud &&
      (ud.noMerge ||
        ud.isDynamic ||
        ud.isAnimated ||
        ud.isInteractiveProp ||
        ud.isDiyoFireRig ||
        ud.isReflectiveWater)
    ) {
      return true;
    }
    cur = cur.parent;
  }
  return false;
}

/**
 * Turns `transparent = false` on MeshStandard/MeshPhysical materials that are provably
 * 100% opaque (NormalBlending, opacity >= 0.999, no map/alphaMap/vertexColors/alphaTest,
 * default onBeforeCompile, no transmission, not referenced by any dynamic/animated subtree).
 * Mathematically pixel-identical while removing wasted CPU transparent sorting and enabling early-Z.
 */
export function fixOpaqueTransparentMaterials(
  root: THREE.Object3D,
  skipMaterials?: Set<THREE.Material>,
): number {
  const candidateMats = new Set<THREE.MeshStandardMaterial>();
  const unsafeMats = new Set<THREE.Material>();

  root.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    const matField = mesh.material;
    const mats = Array.isArray(matField) ? matField : [matField];
    const isDynamicMesh =
      isInsideDynamicOpacitySubtree(mesh) ||
      Object.prototype.hasOwnProperty.call(mesh, 'onBeforeRender');

    for (const mat of mats) {
      if (!mat) continue;
      if (isDynamicMesh) {
        unsafeMats.add(mat);
        continue;
      }
      if (!mat.transparent) continue;
      if (skipMaterials?.has(mat)) {
        unsafeMats.add(mat);
        continue;
      }
      const std = mat as THREE.MeshStandardMaterial & { transmission?: number };
      if (!std.isMeshStandardMaterial) {
        unsafeMats.add(mat);
        continue;
      }
      const hasCustomShader =
        std.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile ||
        Boolean(std.customProgramCacheKey && std.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey);
      const isProvablyOpaque =
        std.blending === THREE.NormalBlending &&
        std.opacity >= 0.999 &&
        !std.map &&
        !std.alphaMap &&
        !std.vertexColors &&
        std.alphaTest === 0 &&
        std.depthWrite === true &&
        !hasCustomShader &&
        !(typeof std.transmission === 'number' && std.transmission > 0) &&
        !std.userData?.allowTransparent &&
        !std.userData?.isDynamicOpacity;

      if (isProvablyOpaque) {
        candidateMats.add(std);
      } else {
        unsafeMats.add(mat);
      }
    }
  });

  let fixed = 0;
  for (const mat of candidateMats) {
    if (unsafeMats.has(mat)) continue;
    mat.transparent = false;
    mat.needsUpdate = true;
    fixed++;
  }
  return fixed;
}

/**
 * Freezes `matrixAutoUpdate` and `matrixWorldAutoUpdate` on all strictly-static Object3D nodes
 * after updating world matrices once. Every dynamic object and all of its ancestors remain
 * unfrozen so moving/rotating nodes update cleanly while static subtrees skip per-frame traversal.
 */
export function freezeStaticSceneTransforms(
  root: THREE.Object3D,
  dynamicObjects: Iterable<THREE.Object3D | null | undefined>,
): number {
  root.updateMatrixWorld(true);

  const protectedNodes = new Set<THREE.Object3D>();
  const protectWithAncestors = (node: THREE.Object3D) => {
    let cur: THREE.Object3D | null = node;
    while (cur && !protectedNodes.has(cur)) {
      protectedNodes.add(cur);
      cur = cur.parent;
    }
  };
  const protectSubtree = (node: THREE.Object3D) => {
    protectWithAncestors(node);
    node.traverse((child) => {
      protectedNodes.add(child);
    });
  };

  for (const obj of dynamicObjects) {
    if (obj) protectSubtree(obj);
  }

  root.traverse((obj) => {
    const ud = obj.userData;
    const isDynamic =
      Boolean(
        ud &&
          (ud.isDynamic ||
            ud.isAnimated ||
            ud.isInteractiveProp ||
            ud.isDiyoFireRig ||
            ud.noFreeze ||
            typeof ud.onFlickerUpdate === 'function' ||
            typeof ud.onEnvironmentUpdate === 'function'),
      ) || Object.prototype.hasOwnProperty.call(obj, 'onBeforeRender');
    if (isDynamic) {
      protectSubtree(obj);
    }
  });

  let frozenCount = 0;
  root.traverse((obj) => {
    if (obj === root || protectedNodes.has(obj)) return;
    obj.matrixAutoUpdate = false;
    obj.matrixWorldAutoUpdate = false;
    frozenCount++;
  });
  return frozenCount;
}

