import * as THREE from 'three';
console.warn = () => {};

const makeMockCtx = (w: number, h: number) => {
  const grad = { addColorStop() {} };
  const base: Record<string, unknown> = {
    fillStyle: '', strokeStyle: '', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter',
    font: '', textAlign: 'left', textBaseline: 'alphabetic', globalAlpha: 1,
    shadowColor: 'transparent', shadowBlur: 0,
    createLinearGradient: () => grad, createRadialGradient: () => grad, createPattern: () => ({}),
    measureText: (t: string) => ({ width: t.length * 10 }),
    createImageData: (iw: number, ih: number) => ({ width: iw, height: ih, data: new Uint8ClampedArray(iw * ih * 4) }),
    getImageData: (_sx: number, _sy: number, sw: number, sh: number) => ({ width: sw, height: sh, data: new Uint8ClampedArray(sw * sh * 4).fill(128) }),
    canvas: { width: w, height: h },
  };
  return new Proxy(base, {
    get(target, prop) {
      if (prop in target) return target[prop as string];
      return () => {};
    },
    set(target, prop, value) {
      target[prop as string] = value;
      return true;
    },
  });
};

(globalThis as any).document = {
  createElement: (tag: string) => {
    if (tag !== 'canvas') return {};
    const c = { width: 256, height: 256, getContext: () => makeMockCtx(c.width, c.height) };
    return c;
  },
};

const origAdd = THREE.Object3D.prototype.add;
const items: Array<{ landmark: string; mesh: THREE.Mesh; type: string; params: any }> = [];
let currentLandmark = 'init';

THREE.Object3D.prototype.add = function (...objs: THREE.Object3D[]) {
  for (const o of objs) {
    o.traverse((sub) => {
      if ((sub as THREE.Mesh).isMesh) {
        const m = sub as THREE.Mesh;
        if (!m.userData._seen) {
          m.userData._seen = true;
          const gt = m.geometry?.type;
          if (gt === 'LatheGeometry' || gt === 'CylinderGeometry') {
            items.push({ landmark: currentLandmark, mesh: m, type: gt, params: (m.geometry as any).parameters });
          }
        }
      }
    });
  }
  return origAdd.apply(this, objs);
};

import { createProceduralTextures } from '../src/world/proceduralTextures';
import { createPashupatinathComplex } from '../src/world/pashupatinathComplex';
import { createBoudhanathComplex } from '../src/world/boudhanathComplex';
import { createPumdikotComplex } from '../src/world/pumdikotComplex';
import { createJanakiMandir } from '../src/world/janakiMandir';
import { createLumbiniBuddha } from '../src/world/lumbiniTemple';

const tex = createProceduralTextures(4);
const builders: Array<[string, () => any]> = [
  ['pashupati', () => createPashupatinathComplex(tex)],
  ['boudha', () => createBoudhanathComplex(tex)],
  ['pumdikot', () => createPumdikotComplex(tex, false)],
  ['janaki', () => createJanakiMandir(tex)],
  ['lumbini', () => createLumbiniBuddha(tex, false)],
];

// Capture pre-merge world transforms by spying on mergeStaticMeshesByMaterial? No, just compute before merge or inspect unmerged!
// Wait: mergeStaticMeshesByMaterial removes children from parent! Let's spy on Object3D.remove!
const origRemove = THREE.Object3D.prototype.remove;
const savedWorldPos = new Map<THREE.Mesh, THREE.Vector3[]>();

for (const [name, fn] of builders) {
  currentLandmark = name;
  const built = fn();
  built.group.updateMatrixWorld(true);
}

// Compute world positions for all items whose parent chain wasn't detached, OR let's check which items WERE detached vs still attached!
let attached = 0, detached = 0;
for (const it of items) {
  let cur: THREE.Object3D | null = it.mesh;
  while (cur.parent) cur = cur.parent;
  if (cur.type === 'Group' && (cur as any).children.length > 0) attached++;
  else detached++;
}
console.log(`items=${items.length} attached=${attached} detached=${detached}`);

// Group by landmark + CylinderGeometry radialSegments >= 12 where height < radiusTop * 1.5
const cylSignatures = new Map<string, number>();
for (const it of items) {
  if (it.type !== 'CylinderGeometry' || !it.params) continue;
  const { radiusTop, radiusBottom, height, radialSegments } = it.params;
  if (radialSegments >= 10 && height > 0 && height < Math.max(radiusTop, radiusBottom) * 1.2) {
    const key = `${it.landmark} rT=${radiusTop.toFixed(3)} rB=${radiusBottom.toFixed(3)} h=${height.toFixed(3)} seg=${radialSegments} inst=${(it.mesh as any).isInstancedMesh ? (it.mesh as any).count : 1}`;
    cylSignatures.set(key, (cylSignatures.get(key) || 0) + 1);
  }
}
console.log('=== Disc-like CylinderGeometries (count >= 4 or InstancedMesh >= 4) ===');
for (const [k, v] of cylSignatures.entries()) {
  if (v >= 4 || !k.endsWith('inst=1')) {
    console.log(`  x${v} : ${k}`);
  }
}
