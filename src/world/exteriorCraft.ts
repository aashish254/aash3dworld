import * as THREE from 'three';
import { ProceduralTextureSet } from './proceduralTextures';
import { sampleTerrainMeshHeight } from './mountainAndTerrain';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { makeHeadlessSafeCanvas } from './canvasCraft';
import { addGroundedLeafyShrub, getBotanicalMaterialBundle } from './botanicalCraft';
import { groundHeightAt } from './worldLogic';

export interface ExteriorDetailsBuildResult {
  group: THREE.Group;
}

function makeSeedRand(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Remaps BoxGeometry UVs in real-world meters so brick/stone/timber textures never
 * stretch or squish across mismatched dimensions.
 */
function makeWorldBoxGeo(w: number, h: number, d: number, tileMeters = 1.0): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(w, h, d);
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    if (nx > 0.5) {
      uv.setXY(i, (pz + d * 0.5) / tileMeters, (py + h * 0.5) / tileMeters);
    } else if (ny > 0.5) {
      uv.setXY(i, (px + w * 0.5) / tileMeters, (pz + d * 0.5) / tileMeters);
    } else {
      uv.setXY(i, (px + w * 0.5) / tileMeters, (py + h * 0.5) / tileMeters);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

/**
 * Builds an extruded horizontal slab (centered at X=0, Z=0, bottom at Y=0) with crisp beveled edges
 * and world-meter UV coordinates.
 */
function makeBeveledSlabGeo(
  w: number,
  d: number,
  h: number,
  bevel = 0.014,
  tileMeters = 0.85,
): THREE.BufferGeometry {
  const hw = Math.max(0.02, w * 0.5 - bevel);
  const hd = Math.max(0.02, d * 0.5 - bevel);
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hd);
  shape.lineTo(hw, -hd);
  shape.lineTo(hw, hd);
  shape.lineTo(-hw, hd);
  shape.closePath();

  const innerDepth = Math.max(0.008, h - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerDepth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 4,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, bevel, 0);
  geo.computeVertexNormals();

  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  if (uv) {
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const nx = Math.abs(norm.getX(i));
      const ny = Math.abs(norm.getY(i));
      if (ny > 0.5) {
        uv.setXY(i, (x + w * 0.5) / tileMeters, (z + d * 0.5) / tileMeters);
      } else if (nx > 0.5) {
        uv.setXY(i, (z + d * 0.5) / tileMeters, y / tileMeters);
      } else {
        uv.setXY(i, (x + w * 0.5) / tileMeters, y / tileMeters);
      }
    }
    uv.needsUpdate = true;
  }
  return geo;
}

/**
 * Builds a single-piece sculpted wooden arrow-blade geometry pointing strictly along +X
 * starting at x = startX (clear of central post) out to x = startX + totalLen.
 */
function makeArrowBladeGeo(
  startX: number,
  totalLen: number,
  height: number,
  thickness: number,
  tipLen = 0.19,
): THREE.BufferGeometry {
  const hh = height * 0.5;
  const bodyEnd = startX + totalLen - tipLen;
  const endX = startX + totalLen;
  const s = new THREE.Shape();
  s.moveTo(startX, -hh);
  s.lineTo(bodyEnd, -hh);
  s.lineTo(endX, 0);
  s.lineTo(bodyEnd, hh);
  s.lineTo(startX, hh);
  s.closePath();

  const bevel = 0.007;
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(0.01, thickness - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -(thickness - bevel * 2) * 0.5);
  geo.computeVertexNormals();

  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  if (uv) {
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - startX) * 0.9, (pos.getY(i) + hh) * 1.8);
    }
    uv.needsUpdate = true;
  }
  return geo;
}

function getExteriorPbrMaterials(textures: ProceduralTextureSet) {
  const graniteTex = getCachedTexture('ext-chiseled-granite-map-v2', () => {
    const [c, ctx] = makeHeadlessSafeCanvas(512, 512);
    const rand = makeSeedRand(4411);
    ctx.fillStyle = '#aba69c';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 6500; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const r = 0.8 + rand() * 2.4;
      const pick = rand();
      ctx.fillStyle =
        pick < 0.25
          ? 'rgba(58, 56, 52, 0.35)'
          : pick < 0.58
            ? 'rgba(138, 134, 126, 0.32)'
            : pick < 0.85
              ? 'rgba(218, 214, 206, 0.36)'
              : 'rgba(196, 186, 168, 0.28)';
      ctx.fillRect(x, y, r, r);
    }
    // Subtle chiseled tool strokes
    ctx.strokeStyle = 'rgba(72, 68, 62, 0.14)';
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 420; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const len = 5 + rand() * 14;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y + (rand() - 0.5) * 4);
      ctx.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const graniteBumpTex = getCachedTexture('ext-chiseled-granite-bump-v2', () => {
    const [c, ctx] = makeHeadlessSafeCanvas(512, 512);
    const rand = makeSeedRand(4412);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5200; i++) {
      const g = Math.floor(95 + rand() * 68);
      ctx.fillStyle = `rgb(${g},${g},${g})`;
      ctx.fillRect(rand() * 512, rand() * 512, 1.5 + rand() * 2.5, 1.5 + rand() * 2.5);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const dryStoneTex = getCachedTexture('ext-dry-stone-masonry-map-v2', () => {
    const [c, ctx] = makeHeadlessSafeCanvas(512, 512);
    const rand = makeSeedRand(7723);
    ctx.fillStyle = '#3b3730'; // Deep recessed mortar shadow
    ctx.fillRect(0, 0, 512, 512);
    const rows = 5;
    const rowH = 512 / rows;
    const stoneTones = ['#8e887b', '#7b7568', '#989182', '#6f6b60', '#877e6f', '#7e8075'];
    for (let r = 0; r < rows; r++) {
      let x = -(r % 2 === 0 ? 18 : 48);
      const y = r * rowH;
      while (x < 520) {
        const w = 68 + rand() * 58;
        const hVar = rowH - 6;
        const col = stoneTones[Math.floor(rand() * stoneTones.length)];
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.roundRect(x + 3, y + 3, w - 5, hVar, 7);
        ctx.fill();
        // Top highlight bevel on dressed stone
        ctx.fillStyle = 'rgba(235, 228, 212, 0.16)';
        ctx.fillRect(x + 7, y + 5, w - 14, 5);
        // Bottom shadow lip
        ctx.fillStyle = 'rgba(22, 20, 16, 0.24)';
        ctx.fillRect(x + 6, y + hVar - 3, w - 12, 4);
        // Mineral grain & subtle moss fleck
        for (let s = 0; s < 26; s++) {
          ctx.fillStyle = rand() < 0.18 ? 'rgba(84, 102, 58, 0.22)' : 'rgba(42, 39, 34, 0.18)';
          ctx.fillRect(x + 6 + rand() * (w - 14), y + 6 + rand() * (hVar - 10), 2 + rand() * 3, 2);
        }
        x += w;
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const dryStoneBumpTex = getCachedTexture('ext-dry-stone-masonry-bump-v2', () => {
    const [c, ctx] = makeHeadlessSafeCanvas(512, 512);
    const rand = makeSeedRand(7723);
    ctx.fillStyle = '#242424';
    ctx.fillRect(0, 0, 512, 512);
    const rows = 5;
    const rowH = 512 / rows;
    for (let r = 0; r < rows; r++) {
      let x = -(r % 2 === 0 ? 18 : 48);
      const y = r * rowH;
      while (x < 520) {
        const w = 68 + rand() * 58;
        const hVar = rowH - 6;
        const lum = Math.floor(155 + rand() * 55);
        ctx.fillStyle = `rgb(${lum},${lum},${lum})`;
        ctx.beginPath();
        ctx.roundRect(x + 3, y + 3, w - 5, hVar, 7);
        ctx.fill();
        x += w;
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const oiledWoodTex = getCachedTexture('ext-oiled-teak-map-v2', () => {
    const [c, ctx] = makeHeadlessSafeCanvas(512, 512);
    const rand = makeSeedRand(5591);
    ctx.fillStyle = '#4e2e1b';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 360; i++) {
      const y = rand() * 512;
      const alpha = 0.08 + rand() * 0.16;
      ctx.strokeStyle = rand() < 0.55 ? `rgba(28, 14, 7, ${alpha})` : `rgba(116, 72, 42, ${alpha})`;
      ctx.lineWidth = 1 + rand() * 2.6;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(
        170,
        y + (rand() - 0.5) * 14,
        340,
        y + (rand() - 0.5) * 14,
        512,
        y + (rand() - 0.5) * 8,
      );
      ctx.stroke();
    }
    // Fine open-pore wood vessels
    ctx.fillStyle = 'rgba(20, 10, 5, 0.24)';
    for (let i = 0; i < 1200; i++) {
      ctx.fillRect(rand() * 512, rand() * 512, 6 + rand() * 18, 1);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const terracottaTex = getCachedTexture('ext-terracotta-urn-map-v2', () => {
    const [c, ctx] = makeHeadlessSafeCanvas(512, 512);
    const rand = makeSeedRand(3381);
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#c26b46');
    grad.addColorStop(0.55, '#b25937');
    grad.addColorStop(1, '#8c4127');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    // Subtle potter's wheel concentric bands
    for (let y = 0; y < 512; y += 6) {
      ctx.fillStyle = rand() < 0.5 ? 'rgba(240, 185, 145, 0.08)' : 'rgba(62, 24, 14, 0.08)';
      ctx.fillRect(0, y, 512, 2 + rand() * 2);
    }
    // Porous clay mineral flecks & faint mineral efflorescence
    for (let i = 0; i < 2400; i++) {
      ctx.fillStyle = rand() < 0.25 ? 'rgba(225, 206, 188, 0.14)' : 'rgba(72, 30, 18, 0.18)';
      ctx.fillRect(rand() * 512, rand() * 512, 1.5 + rand() * 2.5, 1.5 + rand() * 2.5);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const graniteMat = getCachedMaterial(textures, 'ext-chiseled-granite-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      map: graniteTex,
      bumpMap: graniteBumpTex,
      bumpScale: 0.018,
      color: 0xd0ccc2,
      roughness: 0.84,
      metalness: 0.04,
    }),
  );

  const dryStoneMat = getCachedMaterial(textures, 'ext-dry-stone-masonry-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      map: dryStoneTex,
      bumpMap: dryStoneBumpTex,
      bumpScale: 0.032,
      color: 0xd8d3c8,
      roughness: 0.91,
      metalness: 0.03,
    }),
  );

  const cedarMat = getCachedMaterial(textures, 'ext-oiled-teak-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      map: oiledWoodTex,
      bumpMap: oiledWoodTex,
      bumpScale: 0.012,
      color: 0xffffff,
      roughness: 0.44,
      metalness: 0.04,
    }),
  );

  const forgedIronMat = getCachedMaterial(textures, 'ext-forged-iron-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0x22262c,
      roughness: 0.38,
      metalness: 0.86,
    }),
  );

  const brassMat = getCachedMaterial(textures, 'ext-burnished-brass-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0xd29c45,
      roughness: 0.26,
      metalness: 0.90,
    }),
  );

  const terracottaMat = getCachedMaterial(textures, 'ext-terracotta-urn-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      map: terracottaTex,
      bumpMap: terracottaTex,
      bumpScale: 0.012,
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.02,
    }),
  );

  const mossRockMat = getCachedMaterial(textures, 'ext-moss-cairn-rock-v2', () =>
    new THREE.MeshStandardMaterial({
      map: textures.rockMap,
      normalMap: textures.rockNormal,
      normalScale: new THREE.Vector2(1.05, 1.05),
      roughnessMap: textures.rockRough,
      aoMap: textures.rockAo,
      aoMapIntensity: 0.85,
      color: 0xa6ac9e,
      roughness: 0.90,
    }),
  );

  return {
    graniteMat,
    dryStoneMat,
    cedarMat,
    forgedIronMat,
    brassMat,
    terracottaMat,
    mossRockMat,
  };
}

function createWayfinderPlaqueTexture(label: string, arrowDir: 'left' | 'right'): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // Deep oiled rosewood & dark bronze slate inset
  const bg = ctx.createLinearGradient(0, 0, 0, 128);
  bg.addColorStop(0, '#362114');
  bg.addColorStop(0.5, '#462b1a');
  bg.addColorStop(1, '#2b190f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);

  // Subtle horizontal woodgrain lines
  ctx.fillStyle = 'rgba(18, 9, 4, 0.26)';
  for (let y = 6; y < 128; y += 9) {
    ctx.fillRect(0, y, 512, 2);
  }

  // Double engraved antique-brass filigree border
  ctx.strokeStyle = '#d4a64e';
  ctx.lineWidth = 4;
  ctx.strokeRect(7, 7, 498, 114);
  ctx.strokeStyle = 'rgba(212, 166, 78, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(14, 14, 484, 100);

  // Corner brass rivet heads
  ctx.fillStyle = '#e2b65c';
  for (const [rx, ry] of [
    [22, 22],
    [490, 22],
    [22, 106],
    [490, 106],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Geometric directional arrow chevron (clean vector chevron, never clipped)
  const drawChevron = (cx: number, cy: number, dir: 'left' | 'right') => {
    const s = dir === 'right' ? 1 : -1;
    ctx.fillStyle = '#f2c468';
    ctx.beginPath();
    ctx.moveTo(cx - 12 * s, cy - 13);
    ctx.lineTo(cx + 12 * s, cy);
    ctx.lineTo(cx - 12 * s, cy + 13);
    ctx.lineTo(cx - 4 * s, cy);
    ctx.closePath();
    ctx.fill();
  };

  const arrowX = arrowDir === 'left' ? 48 : 464;
  drawChevron(arrowX, 64, arrowDir);

  // Auto-fit serif title strictly inside clear text span [76 .. 436] (maxWidth = 348)
  const maxTextWidth = 344;
  let fontSize = 33;
  ctx.font = `bold ${fontSize}px Georgia, serif`;
  while (ctx.measureText(label).width > maxTextWidth && fontSize > 20) {
    fontSize -= 2;
    ctx.font = `bold ${fontSize}px Georgia, serif`;
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillText(label, 256 + (arrowDir === 'left' ? 12 : -12), 66);
  ctx.fillStyle = '#f7ebd2';
  ctx.fillText(label, 256 + (arrowDir === 'left' ? 12 : -12), 64);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Handcrafted roadside & valley exterior details:
 * - Sculpted Newari dry-stone & chiseled granite Chautara rest benches with forged wrought-iron
 *   scroll frames, contoured oiled teak slats, brass carriage bolts & classical terracotta marigold urns
 * - Cantilevered Cedar, Forged-Iron & Brass Trail Wayfinder Fingerposts with turned Kalash finials
 *   and zero-clipping double-sided engraved arrow blades
 * - Stacked Himalayan river-schist trail cairns & dry-stone verge curblets
 *
 * Strictly non-lantern (zero snapCategory === 'lantern', zero lights) and anchored
 * cleanly into terrain slopes with buried footings so nothing ever floats.
 */
export function createExteriorRoadsideCraft(
  textures: ProceduralTextureSet,
  terrainMesh?: THREE.Mesh,
): ExteriorDetailsBuildResult {
  const group = new THREE.Group();
  group.userData.snapCategory = 'exterior-craft-root';

  const getGroundY = (x: number, z: number): number =>
    terrainMesh ? sampleTerrainMeshHeight(terrainMesh, x, z) : groundHeightAt(x, z);

  const mats = getExteriorPbrMaterials(textures);
  const botMats = getBotanicalMaterialBundle(textures);

  // -------------------------------------------------------------------------
  // 1. Scenic Roadside Chautara Rest Benches & Classical Urn Planters (8 overlooks)
  // -------------------------------------------------------------------------
  const benchSpecs: Array<{ x: number; z: number; rotY: number }> = [
    { x: -11.5, z: 12.2, rotY: 0.72 }, // Spawn Meadow overlook facing south-east
    { x: 14.5, z: -26.5, rotY: -0.42 }, // River bridge western scenic pullout
    { x: -39.5, z: 62.5, rotY: 1.48 }, // Janaki East Boulevard meadow overlook
    { x: -71.2, z: -14.8, rotY: 0.34 }, // Northern Heritage Boulevard rest (clear of curb)
    { x: -199.5, z: 122.0, rotY: -1.55 }, // East Scenic Park Corridor facing Lumbini
    { x: -97.8, z: 214.0, rotY: 1.56 }, // Pashupatinath Western Avenue shade stop
    { x: -158.0, z: 303.5, rotY: 0.05 }, // Boudhanath East Avenue rest overlooking meadow
    { x: 64.5, z: -32.2, rotY: -0.22 }, // VIT Vellore orchard grove overlook
  ];

  // Shared high-detail bench geometries
  const benchFootingGeo = makeWorldBoxGeo(3.04, 0.40, 1.30, 0.85);
  const benchTopPadGeo = makeBeveledSlabGeo(2.94, 1.20, 0.11, 0.016, 0.75);
  const benchCornerBlockGeo = makeBeveledSlabGeo(0.20, 0.20, 0.028, 0.006, 0.45);
  const stoneShoeGeo = makeBeveledSlabGeo(0.22, 0.62, 0.065, 0.010, 0.5);
  const stonePierGeo = makeBeveledSlabGeo(0.15, 0.52, 0.24, 0.010, 0.5);
  const ironSaddleGeo = makeWorldBoxGeo(0.18, 0.024, 0.56, 0.4);

  // Forged iron scroll end-frame & armrest volute
  const scrollBackSpineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.51, 0.27),
    new THREE.Vector3(0, 0.50, -0.18),
    new THREE.Vector3(0, 0.56, -0.24),
    new THREE.Vector3(0, 1.04, -0.34),
  ]);
  const scrollBackSpineGeo = new THREE.TubeGeometry(scrollBackSpineCurve, 22, 0.021, 8, false);

  const scrollArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.81, -0.29),
    new THREE.Vector3(0, 0.78, -0.05),
    new THREE.Vector3(0, 0.77, 0.18),
    new THREE.Vector3(0, 0.72, 0.26),
    new THREE.Vector3(0, 0.62, 0.22),
    new THREE.Vector3(0, 0.52, 0.23),
  ]);
  const scrollArmTubeGeo = new THREE.TubeGeometry(scrollArmCurve, 24, 0.019, 8, false);

  const scrollVoluteCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.67, 0.23),
    new THREE.Vector3(0, 0.65, 0.15),
    new THREE.Vector3(0, 0.59, 0.14),
    new THREE.Vector3(0, 0.56, 0.19),
  ]);
  const scrollVoluteGeo = new THREE.TubeGeometry(scrollVoluteCurve, 14, 0.013, 6, false);

  const underTieBarGeo = new THREE.CylinderGeometry(0.014, 0.014, 1.56, 8);
  underTieBarGeo.rotateZ(Math.PI / 2);

  const seatSlatGeo = makeBeveledSlabGeo(1.86, 0.115, 0.044, 0.008, 0.75);
  const backSlatGeo = makeBeveledSlabGeo(1.86, 0.105, 0.038, 0.007, 0.75);
  const armCapGeo = makeBeveledSlabGeo(0.095, 0.44, 0.034, 0.007, 0.5);
  const boltHeadGeo = new THREE.SphereGeometry(0.013, 8, 6);
  boltHeadGeo.scale(1, 0.55, 1);
  const brassPlaqueGeo = makeBeveledSlabGeo(0.32, 0.014, 0.075, 0.003, 0.4);

  // Classical fluted terracotta urn lathe profile (seated flush at Y=0, height 0.39m, outer rim radius 0.245m)
  const urnPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.155, 0.0),
    new THREE.Vector2(0.168, 0.026),
    new THREE.Vector2(0.146, 0.048),
    new THREE.Vector2(0.192, 0.14),
    new THREE.Vector2(0.228, 0.25),
    new THREE.Vector2(0.205, 0.31),
    new THREE.Vector2(0.245, 0.345),
    new THREE.Vector2(0.245, 0.382),
    new THREE.Vector2(0.212, 0.390),
    new THREE.Vector2(0.195, 0.335),
  ];
  const urnGeo = new THREE.LatheGeometry(urnPts, 28);
  urnGeo.computeVertexNormals();
  const urnSoilGeo = new THREE.CylinderGeometry(0.192, 0.196, 0.045, 18);

  const benchCenterX = -0.32;
  const frameXs = [benchCenterX - 0.78, benchCenterX + 0.78]; // -1.10 and +0.46
  const allBracketXs = [benchCenterX - 0.78, benchCenterX, benchCenterX + 0.78];

  for (let bIdx = 0; bIdx < benchSpecs.length; bIdx++) {
    const spec = benchSpecs[bIdx];
    const by = getGroundY(spec.x, spec.z);
    const bench = new THREE.Group();
    bench.position.set(spec.x, by, spec.z);
    bench.rotation.y = spec.rotY;
    bench.userData.snapCategory = 'sitting';
    bench.userData.lockXZ = true;
    bench.userData.groundEmbed = 0.16;

    // 1. Buried dry-stone plinth & chiseled beveled granite terrace coping slab
    const footing = new THREE.Mesh(benchFootingGeo, mats.dryStoneMat);
    footing.position.y = -0.11;
    footing.receiveShadow = true;
    footing.castShadow = true;

    const topPad = new THREE.Mesh(benchTopPadGeo, mats.graniteMat);
    topPad.position.y = 0.09; // bottom 0.09 -> top 0.20
    topPad.receiveShadow = true;
    topPad.castShadow = true;
    bench.add(footing, topPad);

    for (const cx of [-1.34, 1.34]) {
      for (const cz of [-0.47, 0.47]) {
        const cb = new THREE.Mesh(benchCornerBlockGeo, mats.graniteMat);
        cb.position.set(cx, 0.195, cz);
        cb.receiveShadow = true;
        bench.add(cb);
      }
    }

    // 2. Two carved stone piers & forged wrought-iron scroll end-frames
    for (const fx of frameXs) {
      const shoe = new THREE.Mesh(stoneShoeGeo, mats.graniteMat);
      shoe.position.set(fx, 0.20, 0.01);
      shoe.castShadow = true;
      shoe.receiveShadow = true;

      const pier = new THREE.Mesh(stonePierGeo, mats.graniteMat);
      pier.position.set(fx, 0.265, 0.01);
      pier.castShadow = true;
      pier.receiveShadow = true;

      const saddle = new THREE.Mesh(ironSaddleGeo, mats.forgedIronMat);
      saddle.position.set(fx, 0.515, 0.01);
      saddle.castShadow = true;

      const backSpine = new THREE.Mesh(scrollBackSpineGeo, mats.forgedIronMat);
      backSpine.position.x = fx;
      backSpine.castShadow = true;

      const armScroll = new THREE.Mesh(scrollArmTubeGeo, mats.forgedIronMat);
      armScroll.position.x = fx;
      armScroll.castShadow = true;

      const volute = new THREE.Mesh(scrollVoluteGeo, mats.forgedIronMat);
      volute.position.x = fx;

      const armCap = new THREE.Mesh(armCapGeo, mats.cedarMat);
      armCap.position.set(fx, 0.782, -0.02);
      armCap.rotation.x = 0.04;
      armCap.castShadow = true;
      armCap.receiveShadow = true;

      bench.add(shoe, pier, saddle, backSpine, armScroll, volute, armCap);

      // Anchor bolts on saddle + countersunk brass rivets on arm cap
      for (const bz of [-0.23, 0.23]) {
        const sBolt = new THREE.Mesh(boltHeadGeo, mats.brassMat);
        sBolt.position.set(fx, 0.53, bz);
        const aRivet = new THREE.Mesh(boltHeadGeo, mats.brassMat);
        aRivet.position.set(fx, 0.815, bz * 0.75);
        bench.add(sBolt, aRivet);
      }
    }

    // Central under-seat iron spine & lateral tie-rod
    const centerSpine = new THREE.Mesh(scrollBackSpineGeo, mats.forgedIronMat);
    centerSpine.position.x = benchCenterX;
    centerSpine.castShadow = true;
    const tieBar = new THREE.Mesh(underTieBarGeo, mats.forgedIronMat);
    tieBar.position.set(benchCenterX, 0.44, 0.01);
    tieBar.castShadow = true;
    bench.add(centerSpine, tieBar);

    // 3. Five contoured beveled teak seat slats with brass carriage bolts
    const seatProfile: Array<{ z: number; y: number; tiltX: number }> = [
      { z: 0.25, y: 0.515, tiltX: 0.16 },
      { z: 0.125, y: 0.532, tiltX: 0.04 },
      { z: 0.0, y: 0.530, tiltX: -0.02 },
      { z: -0.125, y: 0.525, tiltX: -0.05 },
      { z: -0.235, y: 0.530, tiltX: -0.10 },
    ];
    for (const sp of seatProfile) {
      const slat = new THREE.Mesh(seatSlatGeo, mats.cedarMat);
      slat.position.set(benchCenterX, sp.y, sp.z);
      slat.rotation.x = sp.tiltX;
      slat.castShadow = true;
      slat.receiveShadow = true;
      bench.add(slat);
      for (const bx of allBracketXs) {
        const bolt = new THREE.Mesh(boltHeadGeo, mats.brassMat);
        bolt.position.set(bx, sp.y + 0.044, sp.z);
        bench.add(bolt);
      }
    }

    // 4. Three contoured reclined backrest slats + central brass nameplate
    const backProfile: Array<{ y: number; z: number }> = [
      { y: 0.675, z: -0.268 },
      { y: 0.815, z: -0.296 },
      { y: 0.955, z: -0.324 },
    ];
    for (let bi = 0; bi < backProfile.length; bi++) {
      const bp = backProfile[bi];
      const rail = new THREE.Mesh(backSlatGeo, mats.cedarMat);
      rail.position.set(benchCenterX, bp.y, bp.z);
      rail.rotation.x = Math.PI / 2 - 0.19;
      rail.castShadow = true;
      rail.receiveShadow = true;
      bench.add(rail);
      for (const bx of allBracketXs) {
        const bolt = new THREE.Mesh(boltHeadGeo, mats.brassMat);
        bolt.rotation.x = Math.PI / 2 - 0.19;
        bolt.position.set(bx, bp.y, bp.z + 0.038);
        bench.add(bolt);
      }
    }
    const crestPlate = new THREE.Mesh(brassPlaqueGeo, mats.brassMat);
    crestPlate.position.set(benchCenterX, 0.918, -0.285);
    crestPlate.rotation.x = -0.19;
    bench.add(crestPlate);

    // 5. Classical Terracotta Urn & Botanical Marigold Planter on right terrace wing (zero collision!)
    const urnX = 1.09;
    const urnZ = 0.06;
    const urnMesh = new THREE.Mesh(urnGeo, mats.terracottaMat);
    urnMesh.position.set(urnX, 0.20, urnZ);
    urnMesh.castShadow = true;
    urnMesh.receiveShadow = true;

    const urnSoil = new THREE.Mesh(urnSoilGeo, botMats.soilMulchMat);
    urnSoil.position.set(urnX, 0.545, urnZ);
    urnSoil.receiveShadow = true;
    urnSoil.userData.nonCollidable = true;
    bench.add(urnMesh, urnSoil);

    addGroundedLeafyShrub(bench, urnX, 0.555, urnZ, 0.52, botMats, 6401 + bIdx * 37, {
      withMulchMound: false,
      withRocks: false,
      withBorderFerns: false,
      flowerKind: 'marigold',
      flowerCount: 7,
      cardCount: 16,
    });

    group.add(bench);
  }

  // -------------------------------------------------------------------------
  // 2. Cantilevered Cedar, Forged-Iron & Brass Trail Wayfinder Fingerposts (9 road forks)
  // -------------------------------------------------------------------------
  const wayfinderSpecs: Array<{
    x: number;
    z: number;
    rotY: number;
    arms: Array<{ text: string; dir: 'left' | 'right'; yaw: number }>;
  }> = [
    {
      x: 10.6,
      z: 0.4,
      rotY: -0.5,
      arms: [
        { text: 'JHULUNGE PUL', dir: 'right', yaw: 0.15 },
        { text: 'JANAKI MANDIR', dir: 'left', yaw: -0.55 },
      ],
    },
    {
      x: -45.4,
      z: -12.4,
      rotY: 0.2,
      arms: [
        { text: 'PUMDIKOT SHIVA', dir: 'right', yaw: 0.08 },
        { text: 'NW CROSSROADS', dir: 'left', yaw: -0.32 },
      ],
    },
    {
      x: -103.5,
      z: 9.0,
      rotY: 0.45,
      arms: [
        { text: 'LUMBINI PARK', dir: 'left', yaw: -0.35 },
        { text: 'SPAWN COURTYARD', dir: 'right', yaw: 0.22 },
      ],
    },
    {
      x: -39.0,
      z: 134.0,
      rotY: -0.3,
      arms: [
        { text: 'JANAKI CHOWK', dir: 'left', yaw: -0.18 },
        { text: 'PASHUPATI NORTH', dir: 'right', yaw: 0.38 },
      ],
    },
    {
      x: -199.8,
      z: 171.0,
      rotY: 0.15,
      arms: [
        { text: 'LUMBINI GATE', dir: 'left', yaw: -0.22 },
        { text: 'SCENIC CORRIDOR', dir: 'right', yaw: 0.35 },
      ],
    },
    {
      x: -222.5,
      z: 310.0,
      rotY: 0.25,
      arms: [
        { text: 'BOUDHA KORA', dir: 'left', yaw: -0.25 },
        { text: 'SOUTH STUPA GATE', dir: 'right', yaw: 0.48 },
      ],
    },
    {
      // Repositioned cleanly west along road verge (8m clear of Bench #8 at 64.5, -32.2)
      x: 56.6,
      z: -31.2,
      rotY: -0.26,
      arms: [
        { text: 'EDUCATION PRECINCT', dir: 'right', yaw: 0.22 },
        { text: 'JHULUNGE BRIDGE', dir: 'left', yaw: -0.35 },
      ],
    },
    {
      x: 152.5,
      z: -35.5,
      rotY: 0.28,
      arms: [
        { text: 'PROJECTS FOUNDRY', dir: 'right', yaw: 0.25 },
        { text: 'RESEARCH LABS', dir: 'left', yaw: -0.52 },
      ],
    },
    {
      x: 171.0,
      z: 141.5,
      rotY: -0.35,
      arms: [
        { text: 'OPEN SOURCE HALL', dir: 'right', yaw: 0.32 },
        { text: 'CONTACT HUB', dir: 'left', yaw: -0.4 },
      ],
    },
  ];

  // Grounded stone & iron pedestal + turned post + Kalash copper/brass finial
  const wfFootingGeo = makeWorldBoxGeo(0.58, 0.28, 0.58, 0.6);
  const wfPedestalPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.24, 0.11),
    new THREE.Vector2(0.20, 0.15),
    new THREE.Vector2(0.18, 0.26),
    new THREE.Vector2(0.145, 0.30),
    new THREE.Vector2(0.0, 0.30),
  ];
  const wfPedestalGeo = new THREE.LatheGeometry(wfPedestalPts, 8);
  wfPedestalGeo.computeVertexNormals();

  const wfShoePts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.135, 0.0),
    new THREE.Vector2(0.135, 0.025),
    new THREE.Vector2(0.105, 0.04),
    new THREE.Vector2(0.095, 0.11),
    new THREE.Vector2(0.0, 0.11),
  ];
  const wfShoeGeo = new THREE.LatheGeometry(wfShoePts, 12);
  wfShoeGeo.computeVertexNormals();

  const wfShaftPts: THREE.Vector2[] = [
    new THREE.Vector2(0.086, 0.36),
    new THREE.Vector2(0.084, 1.62),
    new THREE.Vector2(0.092, 1.66),
    new THREE.Vector2(0.078, 1.70),
    new THREE.Vector2(0.076, 2.36),
    new THREE.Vector2(0.088, 2.40),
    new THREE.Vector2(0.072, 2.45),
    new THREE.Vector2(0.068, 2.52),
  ];
  const wfShaftGeo = new THREE.LatheGeometry(wfShaftPts, 14);
  wfShaftGeo.computeVertexNormals();

  const wfKalashPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.155, 0.015),
    new THREE.Vector2(0.072, 0.075),
    new THREE.Vector2(0.054, 0.095),
    new THREE.Vector2(0.088, 0.145),
    new THREE.Vector2(0.078, 0.19),
    new THREE.Vector2(0.032, 0.225),
    new THREE.Vector2(0.044, 0.245),
    new THREE.Vector2(0.014, 0.28),
    new THREE.Vector2(0.0, 0.32),
  ];
  const wfKalashGeo = new THREE.LatheGeometry(wfKalashPts, 16);
  wfKalashGeo.computeVertexNormals();

  const wfCollarGeo = new THREE.CylinderGeometry(0.090, 0.090, 0.095, 14);
  const wfHeelClampGeo = makeWorldBoxGeo(0.09, 0.265, 0.068, 0.4);
  const armRightGeo = makeArrowBladeGeo(0.105, 1.32, 0.255, 0.054, 0.19);
  const armLeftGeo = armRightGeo.clone();
  armLeftGeo.rotateY(Math.PI);

  const armBracketCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.08, -0.17, 0),
    new THREE.Vector3(0.20, -0.15, 0),
    new THREE.Vector3(0.35, -0.09, 0),
    new THREE.Vector3(0.48, -0.125, 0),
  ]);
  const armBracketGeoR = new THREE.TubeGeometry(armBracketCurveR, 14, 0.011, 6, false);
  const armBracketGeoL = armBracketGeoR.clone();
  armBracketGeoL.rotateY(Math.PI);

  const plaquePlaneGeo = new THREE.PlaneGeometry(0.96, 0.198);

  for (const wf of wayfinderSpecs) {
    const wy = getGroundY(wf.x, wf.z);
    const post = new THREE.Group();
    post.position.set(wf.x, wy, wf.z);
    post.rotation.y = wf.rotY;
    post.userData.snapCategory = 'milepost';
    post.userData.lockXZ = true;

    const footing = new THREE.Mesh(wfFootingGeo, mats.graniteMat);
    footing.position.y = -0.04;
    footing.castShadow = true;
    footing.receiveShadow = true;

    const pedestal = new THREE.Mesh(wfPedestalGeo, mats.graniteMat);
    pedestal.position.y = 0.08;
    pedestal.castShadow = true;
    pedestal.receiveShadow = true;

    const shoe = new THREE.Mesh(wfShoeGeo, mats.forgedIronMat);
    shoe.position.y = 0.38;
    shoe.castShadow = true;

    const shaft = new THREE.Mesh(wfShaftGeo, mats.cedarMat);
    shaft.castShadow = true;
    shaft.receiveShadow = true;

    const kalash = new THREE.Mesh(wfKalashGeo, mats.brassMat);
    kalash.position.y = 2.50;
    kalash.castShadow = true;

    post.add(footing, pedestal, shoe, shaft, kalash);

    for (const ax of [-0.11, 0.11]) {
      for (const az of [-0.11, 0.11]) {
        const bolt = new THREE.Mesh(boltHeadGeo, mats.brassMat);
        bolt.position.set(ax, 0.405, az);
        post.add(bolt);
      }
    }

    wf.arms.forEach((arm, aIdx) => {
      const armGroup = new THREE.Group();
      armGroup.position.y = 2.18 - aIdx * 0.34;
      armGroup.rotation.y = arm.yaw;

      const signDir = arm.dir === 'right' ? 1 : -1;

      const collar = new THREE.Mesh(wfCollarGeo, mats.forgedIronMat);
      collar.castShadow = true;

      const blade = new THREE.Mesh(arm.dir === 'right' ? armRightGeo : armLeftGeo, mats.cedarMat);
      blade.castShadow = true;
      blade.receiveShadow = true;

      const heelClamp = new THREE.Mesh(wfHeelClampGeo, mats.forgedIronMat);
      heelClamp.position.x = signDir * 0.15;
      heelClamp.castShadow = true;

      const underBrace = new THREE.Mesh(
        arm.dir === 'right' ? armBracketGeoR : armBracketGeoL,
        mats.forgedIronMat,
      );
      underBrace.castShadow = true;

      armGroup.add(collar, blade, heelClamp, underBrace);

      // 4 brass rivets on forged heel clamp (strictly clear of plaque at x = ±0.21..±1.17)
      for (const ry of [-0.08, 0.08]) {
        for (const rz of [-0.036, 0.036]) {
          const rivet = new THREE.Mesh(boltHeadGeo, mats.brassMat);
          rivet.rotation.x = rz > 0 ? Math.PI / 2 : -Math.PI / 2;
          rivet.position.set(signDir * 0.15, ry, rz);
          armGroup.add(rivet);
        }
      }

      const pTex = createWayfinderPlaqueTexture(arm.text, arm.dir);
      if (pTex) {
        const pMat = new THREE.MeshStandardMaterial({
          map: pTex,
          roughness: 0.50,
          metalness: 0.12,
        });
        const centerPlaqueX = signDir * 0.70;
        const faceFront = new THREE.Mesh(plaquePlaneGeo, pMat);
        faceFront.position.set(centerPlaqueX, 0, 0.029);
        const faceBack = new THREE.Mesh(plaquePlaneGeo, pMat);
        faceBack.rotation.y = Math.PI;
        faceBack.position.set(centerPlaqueX, 0, -0.029);
        armGroup.add(faceFront, faceBack);
      }

      post.add(armGroup);
    });

    group.add(post);
  }

  // -------------------------------------------------------------------------
  // 3. Stacked Himalayan Mani Trail Cairns & Detailed Dry-Stone Verge Curblets (12 bends)
  // -------------------------------------------------------------------------
  const cairnSpecs: Array<{ x: number; z: number; rotY: number; hasCurblet: boolean }> = [
    { x: -28.0, z: -17.2, rotY: -0.35, hasCurblet: true },
    { x: -83.4, z: -0.2, rotY: -0.38, hasCurblet: true },
    { x: 18.8, z: -16.2, rotY: -0.82, hasCurblet: true },
    { x: 47.4, z: -30.2, rotY: 0.12, hasCurblet: true },
    { x: -373.0, z: 166.0, rotY: 0.92, hasCurblet: true },
    { x: -372.0, z: 33.2, rotY: -0.78, hasCurblet: true },
    { x: -214.0, z: 17.5, rotY: 0.08, hasCurblet: false },
    { x: -130.0, z: 179.0, rotY: 0.22, hasCurblet: true },
    { x: -27.5, z: 184.0, rotY: 1.18, hasCurblet: false },
    { x: -226.2, z: 344.8, rotY: -1.12, hasCurblet: true },
    { x: 183.0, z: -54.2, rotY: 0.68, hasCurblet: true },
    { x: 154.0, z: -183.0, rotY: 0.35, hasCurblet: true },
  ];

  const makeCraggyRiverStoneGeo = (rx: number, ry: number, rz: number, seed: number): THREE.BufferGeometry => {
    const g = new THREE.IcosahedronGeometry(1.0, 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i);
      const vy = p.getY(i);
      const vz = p.getZ(i);
      const disp =
        0.84 +
        0.13 * Math.sin(vx * 3.4 + seed * 1.1) * Math.cos(vz * 3.1 - seed * 0.7) +
        0.07 * Math.cos(vy * 5.2 + vx * 2.9 + seed);
      const flatTop = Math.abs(vy) > 0.62 ? 0.82 : 1.0;
      p.setXYZ(i, vx * rx * disp, vy * ry * disp * flatTop, vz * rz * disp);
    }
    g.computeVertexNormals();
    return g;
  };

  const cairnQuartzMat = getCachedMaterial(textures, 'ext-cairn-quartz-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      map: textures.sandstoneMap,
      normalMap: textures.sandstoneNormal,
      normalScale: new THREE.Vector2(0.75, 0.75),
      color: 0xe3ddd0,
      roughness: 0.76,
    }),
  );
  const cairnKhadaCrimsonMat = getCachedMaterial(textures, 'ext-cairn-khada-crimson-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0xa62a2a,
      roughness: 0.84,
      metalness: 0.02,
    }),
  );
  const cairnKhadaGoldMat = getCachedMaterial(textures, 'ext-cairn-khada-gold-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0xd99e32,
      roughness: 0.78,
      metalness: 0.05,
    }),
  );
  const maniTabletMat = getCachedMaterial(textures, 'ext-mani-tablet-mat-v1', () => {
    const tex = getCachedTexture('ext-mani-tablet-tex-v1', () => {
      const [c, ctx] = makeHeadlessSafeCanvas(256, 256);
      ctx.fillStyle = '#5c6066';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#d4a64a';
      ctx.lineWidth = 6;
      ctx.strokeRect(18, 18, 220, 220);
      ctx.strokeStyle = '#a83428';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(128, 128, 68, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#e6c26e';
      ctx.lineWidth = 3;
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(128 + Math.cos(a) * 34, 128 + Math.sin(a) * 34, 22, 10, a, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#f0d68c';
      ctx.beginPath();
      ctx.arc(128, 128, 14, 0, Math.PI * 2);
      ctx.fill();
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
      return t;
    });
    return new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.84,
      metalness: 0.06,
    });
  });

  const cairnTiers = [
    { rx: 0.41, ry: 0.088, rz: 0.37, y: 0.03 },
    { rx: 0.34, ry: 0.080, rz: 0.30, y: 0.145 },
    { rx: 0.27, ry: 0.072, rz: 0.24, y: 0.25 },
    { rx: 0.21, ry: 0.064, rz: 0.19, y: 0.345 },
    { rx: 0.16, ry: 0.056, rz: 0.145, y: 0.43 },
    { rx: 0.115, ry: 0.048, rz: 0.105, y: 0.505 },
    { rx: 0.078, ry: 0.052, rz: 0.072, y: 0.575 },
  ];
  const tierGeos = cairnTiers.map((t, idx) =>
    makeCraggyRiverStoneGeo(t.rx, t.ry, t.rz, 810 + idx * 19),
  );
  const plinthCobbleGeo = makeCraggyRiverStoneGeo(0.11, 0.055, 0.095, 945);
  const maniSlabGeo = makeBeveledSlabGeo(0.28, 0.075, 0.34, 0.012, 0.4);
  const maniFaceGeo = new THREE.PlaneGeometry(0.21, 0.25);
  const offeringBowlGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.038, 0.0),
      new THREE.Vector2(0.032, 0.016),
      new THREE.Vector2(0.064, 0.042),
      new THREE.Vector2(0.068, 0.056),
      new THREE.Vector2(0.056, 0.056),
      new THREE.Vector2(0.025, 0.022),
      new THREE.Vector2(0.0, 0.020),
    ],
    14,
  );

  // Detailed segmented dry-stone verge curblet geometries
  const curbletCoreGeo = makeWorldBoxGeo(1.74, 0.34, 0.32, 0.85);
  const curbletSubPlinthGeo = makeBeveledSlabGeo(2.26, 0.62, 0.075, 0.012, 0.85);
  const curbletCourseBlockGeo = makeBeveledSlabGeo(0.32, 0.11, 0.145, 0.012, 0.55);
  const curbletCorniceGeo = makeBeveledSlabGeo(1.88, 0.44, 0.045, 0.010, 0.75);
  const curbletCapSegGeo = makeBeveledSlabGeo(0.58, 0.50, 0.088, 0.014, 0.75);
  const curbletPilasterShaftGeo = makeWorldBoxGeo(0.34, 0.44, 0.46, 0.75);
  const curbletPilasterCollarGeo = makeBeveledSlabGeo(0.40, 0.52, 0.06, 0.010, 0.65);
  const curbletPilasterCapGeo = new THREE.ConeGeometry(0.24, 0.12, 4);
  curbletPilasterCapGeo.rotateY(Math.PI / 4);
  const curbletFinialStudGeo = new THREE.SphereGeometry(0.036, 10, 8);
  const curbletPlaqueBackGeo = new THREE.BoxGeometry(0.36, 0.16, 0.03);
  const curbletPlaquePlateGeo = new THREE.BoxGeometry(0.30, 0.11, 0.02);
  const curbletTiePlateGeo = new THREE.BoxGeometry(0.09, 0.09, 0.022);
  const curbletTieRingGeo = new THREE.TorusGeometry(0.036, 0.009, 6, 12);

  for (let i = 0; i < cairnSpecs.length; i++) {
    const cs = cairnSpecs[i];
    const cy = getGroundY(cs.x, cs.z);
    const cairn = new THREE.Group();
    cairn.position.set(cs.x, cy, cs.z);
    cairn.rotation.y = cs.rotY;
    cairn.userData.lockXZ = true;

    // Circular ring of 10 grounded river-cobble plinth stones cradling the cairn
    for (let p = 0; p < 10; p++) {
      const pa = (p / 10) * Math.PI * 2 + i * 0.37;
      const pr = 0.39 + ((p + i) % 3) * 0.032;
      const cobble = new THREE.Mesh(
        plinthCobbleGeo,
        p % 2 === 0 ? mats.mossRockMat : mats.graniteMat,
      );
      cobble.position.set(Math.cos(pa) * pr, -0.02, Math.sin(pa) * pr);
      cobble.rotation.set(0.08 * Math.sin(p), pa + 0.5, 0.08 * Math.cos(p));
      cobble.scale.set(0.95 + (p % 3) * 0.12, 0.9, 0.92);
      cobble.castShadow = true;
      cobble.receiveShadow = true;
      cairn.add(cobble);
    }

    cairnTiers.forEach((tier, tIdx) => {
      const mat =
        tIdx === 2 || tIdx === 6
          ? cairnQuartzMat
          : tIdx % 2 === 0
            ? mats.mossRockMat
            : mats.graniteMat;
      const stone = new THREE.Mesh(tierGeos[tIdx], mat);
      stone.position.set(
        Math.sin(i * 1.3 + tIdx) * 0.018,
        tier.y - 0.02,
        Math.cos(i * 1.7 + tIdx) * 0.018,
      );
      stone.rotation.y = i * 0.8 + tIdx * 0.72;
      stone.castShadow = true;
      stone.receiveShadow = true;
      cairn.add(stone);
    });

    // Folded crimson & gold Khada scarf wrapped neatly around tier 4 + draped ribbons
    const khadaBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.195, 0.017, 6, 18),
      i % 2 === 0 ? cairnKhadaCrimsonMat : cairnKhadaGoldMat,
    );
    khadaBand.rotation.x = Math.PI / 2;
    khadaBand.position.set(Math.sin(i * 1.3 + 3) * 0.018, 0.325, Math.cos(i * 1.7 + 3) * 0.018);
    cairn.add(khadaBand);

    for (const tSide of [-1, 1]) {
      const tail = new THREE.Mesh(
        new THREE.BoxGeometry(0.036, 0.17, 0.012),
        tSide < 0 ? cairnKhadaCrimsonMat : cairnKhadaGoldMat,
      );
      tail.position.set(tSide * 0.04, 0.25, 0.205);
      tail.rotation.set(0.24, 0, tSide * 0.14);
      cairn.add(tail);
    }

    // Carved Mani stone prayer tablet leaning against the base plinth + brass offering cup
    const maniTablet = new THREE.Mesh(maniSlabGeo, mats.graniteMat);
    maniTablet.position.set(-0.28, -0.02, 0.28);
    maniTablet.rotation.set(-0.28, 0.48, 0);
    maniTablet.castShadow = true;
    maniTablet.receiveShadow = true;
    const maniFace = new THREE.Mesh(maniFaceGeo, maniTabletMat);
    maniFace.position.set(-0.262, 0.15, 0.312);
    maniFace.rotation.set(-0.28, 0.48, 0);
    cairn.add(maniTablet, maniFace);

    const bowl = new THREE.Mesh(offeringBowlGeo, mats.brassMat);
    bowl.position.set(0.16, 0.015, 0.39);
    bowl.castShadow = true;
    cairn.add(bowl);

    if (cs.hasCurblet) {
      const curbletCenterX = 1.32;

      // Grounded stone footing apron
      const subPlinth = new THREE.Mesh(curbletSubPlinthGeo, mats.mossRockMat);
      subPlinth.position.set(curbletCenterX, -0.06, 0);
      subPlinth.receiveShadow = true;
      cairn.add(subPlinth);

      // Recessed mortar-core masonry spine
      const wallCore = new THREE.Mesh(curbletCoreGeo, mats.dryStoneMat);
      wallCore.position.set(curbletCenterX, 0.05, 0);
      wallCore.castShadow = true;
      wallCore.receiveShadow = true;
      cairn.add(wallCore);

      // 2 staggered courses of individual protruding dressed ashlar stone blocks on both faces
      for (const faceSign of [-1, 1]) {
        for (let row = 0; row < 2; row++) {
          const cols = row === 0 ? 5 : 4;
          const spanW = 1.54;
          for (let col = 0; col < cols; col++) {
            const frac = cols > 1 ? col / (cols - 1) - 0.5 : 0;
            const bx = curbletCenterX + frac * (row === 0 ? spanW : spanW - 0.24);
            const by = -0.02 + row * 0.155;
            const bz = faceSign * (0.145 + ((col + row) % 2) * 0.012);
            const block = new THREE.Mesh(
              curbletCourseBlockGeo,
              (col + row + i) % 3 === 0 ? mats.mossRockMat : mats.graniteMat,
            );
            block.position.set(bx, by, bz);
            block.scale.set(row === 0 ? 0.94 : 1.02, 0.95, 1.0);
            block.castShadow = true;
            block.receiveShadow = true;
            cairn.add(block);
          }
        }
      }

      // Twin carved granite end-pilasters with stepped plinths, pyramidal caps & brass finials
      for (const endSign of [-1, 1]) {
        const px = curbletCenterX + endSign * 0.96;
        const pShaft = new THREE.Mesh(curbletPilasterShaftGeo, mats.dryStoneMat);
        pShaft.position.set(px, 0.08, 0);
        pShaft.castShadow = true;
        pShaft.receiveShadow = true;

        const pCollar = new THREE.Mesh(curbletPilasterCollarGeo, mats.graniteMat);
        pCollar.position.set(px, 0.28, 0);
        pCollar.castShadow = true;
        pCollar.receiveShadow = true;

        const pCap = new THREE.Mesh(curbletPilasterCapGeo, mats.graniteMat);
        pCap.position.set(px, 0.395, 0);
        pCap.castShadow = true;

        const pStud = new THREE.Mesh(curbletFinialStudGeo, mats.brassMat);
        pStud.position.set(px, 0.465, 0);
        cairn.add(pShaft, pCollar, pCap, pStud);
      }

      // Chamfered sub-cornice drip molding + 3 segmented granite coping capstones
      const cornice = new THREE.Mesh(curbletCorniceGeo, mats.mossRockMat);
      cornice.position.set(curbletCenterX, 0.205, 0);
      cornice.castShadow = true;
      cornice.receiveShadow = true;
      cairn.add(cornice);

      for (const segOff of [-0.60, 0, 0.60]) {
        const capSeg = new THREE.Mesh(curbletCapSegGeo, mats.graniteMat);
        capSeg.position.set(curbletCenterX + segOff, 0.242, 0);
        capSeg.castShadow = true;
        capSeg.receiveShadow = true;
        cairn.add(capSeg);
      }

      // Central forged-iron & brass heritage medallion plaque + twin iron tie-down rings on front face
      const plaqueBack = new THREE.Mesh(curbletPlaqueBackGeo, mats.forgedIronMat);
      plaqueBack.position.set(curbletCenterX, 0.11, 0.205);
      const plaquePlate = new THREE.Mesh(curbletPlaquePlateGeo, mats.brassMat);
      plaquePlate.position.set(curbletCenterX, 0.11, 0.214);
      cairn.add(plaqueBack, plaquePlate);

      for (const ringX of [-0.56, 0.56]) {
        const tPlate = new THREE.Mesh(curbletTiePlateGeo, mats.forgedIronMat);
        tPlate.position.set(curbletCenterX + ringX, 0.10, 0.202);
        const tRing = new THREE.Mesh(curbletTieRingGeo, mats.brassMat);
        tRing.position.set(curbletCenterX + ringX, 0.085, 0.218);
        cairn.add(tPlate, tRing);
      }

      // Grounded river pebbles tucking curblet base cleanly into grass
      for (let gp = 0; gp < 6; gp++) {
        const px = curbletCenterX - 0.85 + gp * 0.34;
        const pz = (gp % 2 === 0 ? 1 : -1) * 0.34;
        const peb = new THREE.Mesh(plinthCobbleGeo, mats.mossRockMat);
        peb.position.set(px, -0.035, pz);
        peb.scale.set(0.75, 0.65, 0.72);
        peb.rotation.y = gp * 1.1;
        peb.receiveShadow = true;
        cairn.add(peb);
      }
    }

    group.add(cairn);
  }

  return { group };
}
