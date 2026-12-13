import * as THREE from 'three';
import { makeHeadlessSafeCanvas as makeCanvas } from './canvasCraft';
import { mulberry32 } from './mathCraft';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { ProceduralTextureSet } from './proceduralTextures';
import { PortfolioCampusMaterials } from './portfolioCampusTextures';
import {
  HeritageLanternMaterialSet,
  attachVirtualBeaconLight,
  buildDetailedHexLanternCage,
  createCarvedSilverLimestoneMaterial,
  createForgedWroughtIronMaterial,
  createLanternGlassMaterial,
} from './heritageLanternCraft';

export interface VitClockTowerBuildResult {
  root: THREE.Group;
  animatedNodes: THREE.Object3D[];
  researchHandStoneHitTarget: THREE.Mesh;
}

function makeTowerTex(
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  srgb = true,
): THREE.CanvasTexture {
  return getCachedTexture(key, () => {
    const [canvas, ctx] = makeCanvas(w, h);
    draw(ctx, w, h);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  });
}

/**
 * Cool Silver-Pearl Himalayan Limestone ashlar material (replaces beige sandstone!).
 */
export function createSilverLimestoneMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  const map = makeTowerTex('vit-tower-silver-limestone-map-v3', 512, 512, (ctx, w, h) => {
    const rand = mulberry32(8421);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#eef3f8');
    g.addColorStop(0.5, '#e3e9f1');
    g.addColorStop(1, '#d9e1eb');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Subtle mineral variation clouds
    for (let i = 0; i < 240; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const r = 10 + rand() * 34;
      const shade = Math.floor(215 + rand() * 28);
      ctx.fillStyle = `rgba(${shade}, ${shade + 4}, ${Math.min(255, shade + 10)}, 0.14)`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine dressed ashlar masonry courses (subtle pale-slate mortar seams)
    const rows = 8;
    const rowH = h / rows;
    ctx.strokeStyle = 'rgba(130, 145, 165, 0.34)';
    ctx.lineWidth = 2;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();

      const offset = (r % 2) * (w / 6);
      const cols = 3;
      const colW = w / cols;
      for (let c = 0; c <= cols; c++) {
        const x = (c * colW + offset) % w;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + rowH);
        ctx.stroke();
      }
    }

    // Fine quartz & mica micro-flecks
    for (let i = 0; i < 7000; i++) {
      const x = rand() * w;
      const y = rand() * h;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(120,136,158,0.16)';
      ctx.fillRect(x, y, 1.4, 1.4);
    }
  });
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  return getCachedMaterial(textures, 'vit-tower-silver-limestone-mat-v3', () =>
    new THREE.MeshStandardMaterial({
      map,
      normalMap: textures.sandstoneNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: textures.sandstoneRough,
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.05,
    }),
  );
}

/**
 * Deep Midnight Charcoal-Slate accent stone for water-table plinth, frieze, and consoles.
 */
export function createMidnightSlateMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'vit-tower-midnight-slate-mat-v3', () =>
    new THREE.MeshStandardMaterial({
      map: textures.cobbleMap,
      normalMap: textures.cobbleNormal,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughnessMap: textures.cobbleRough,
      color: 0x26303d,
      roughness: 0.72,
      metalness: 0.16,
    }),
  );
}

/**
 * Rich Heritage Claret-Terracotta Masonry Brick for the tower shaft & portico bays.
 */
export function createClaretBrickMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'vit-tower-claret-brick-mat-v3', () =>
    new THREE.MeshStandardMaterial({
      map: textures.brickMap,
      normalMap: textures.brickNormal,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: textures.brickRough,
      aoMap: textures.brickAo,
      aoMapIntensity: 0.85,
      color: 0xd4b6b0,
      roughness: 0.86,
      metalness: 0.04,
    }),
  );
}

/**
 * Rich Oxidized Verdigris-Teal Patina Copper for ribbed cupolas.
 */
export function createVerdigrisCopperMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'vit-tower-verdigris-copper-mat-v3', () =>
    new THREE.MeshStandardMaterial({
      color: 0x27776b,
      roughness: 0.38,
      metalness: 0.48,
    }),
  );
}

function createPorcelainClockDialMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  const dialTex = makeTowerTex('vit-tower-porcelain-clock-dial-v3', 512, 512, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;

    const bg = ctx.createRadialGradient(cx, cy, 18, cx, cy, 248);
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(0.68, '#f0f4fa');
    bg.addColorStop(0.92, '#d6dfec');
    bg.addColorStop(1, '#aebcd0');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(cx, cy, 248, 0, Math.PI * 2);
    ctx.fill();

    // Guilloche sunburst micro-lines
    ctx.strokeStyle = 'rgba(42, 62, 90, 0.10)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 48; i++) {
      const ang = (i / 48) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * 28, cy + Math.sin(ang) * 28);
      ctx.lineTo(cx + Math.cos(ang) * 145, cy + Math.sin(ang) * 145);
      ctx.stroke();
    }

    ctx.strokeStyle = '#1d2838';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, 232, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#b68a35';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 214, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#33465f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 152, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(182, 138, 53, 0.5)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy, 62, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      if (i % 5 === 0) {
        ctx.fillStyle = '#111a28';
        ctx.fillRect(-3.5, -230, 7, 17);
      } else {
        ctx.fillStyle = '#475569';
        ctx.fillRect(-1.4, -228, 2.8, 9);
      }
      ctx.restore();
    }

    const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 31px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const r = 183;
      const nx = cx + Math.sin(ang) * r;
      const ny = cy - Math.cos(ang) * r;
      ctx.save();
      ctx.translate(nx, ny);
      ctx.rotate(ang);
      ctx.fillText(romans[i], 0, 0);
      ctx.restore();
    }

    ctx.fillStyle = '#1e3a5f';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText('VIT · RESEARCH TOWER', cx, cy - 82);
    ctx.fillStyle = '#8b2421';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.fillText('WIP ARCHIVE · ESTD 1984', cx, cy + 88);

    ctx.fillStyle = '#1e3a5f';
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c89b3c';
    ctx.lineWidth = 3;
    ctx.stroke();
  });

  return getCachedMaterial(textures, 'vit-tower-porcelain-clock-mat-v3', () =>
    new THREE.MeshStandardMaterial({
      map: dialTex,
      emissiveMap: dialTex,
      emissive: 0xdbeafe,
      emissiveIntensity: 0.34,
      roughness: 0.22,
      metalness: 0.06,
    }),
  );
}

function createMoroccoLeatherMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  const leatherTex = makeTowerTex('vit-book-morocco-leather-v3', 256, 256, (ctx, w, h) => {
    const rand = mulberry32(4109);
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#5a1417');
    bg.addColorStop(0.5, '#6e1b1f');
    bg.addColorStop(1, '#4b1013');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 4200; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const a = 0.05 + rand() * 0.09;
      ctx.fillStyle = rand() > 0.5 ? `rgba(255,210,190,${a * 0.5})` : `rgba(20,4,5,${a})`;
      ctx.fillRect(x, y, 2, 2);
    }

    ctx.strokeStyle = '#d6ab52';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.strokeStyle = 'rgba(214, 171, 82, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(22, 22, w - 44, h - 44);
  });

  return getCachedMaterial(textures, 'vit-book-morocco-leather-mat-v3', () =>
    new THREE.MeshStandardMaterial({
      map: leatherTex,
      roughness: 0.5,
      metalness: 0.14,
    }),
  );
}

function createGildedPageStackMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  const edgeTex = makeTowerTex('vit-book-gilded-edge-v3', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#e7cf96';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(130, 92, 34, 0.28)' : 'rgba(255, 248, 220, 0.32)';
      ctx.fillRect(0, y, w, 1.5);
    }
  });
  edgeTex.wrapS = THREE.RepeatWrapping;
  edgeTex.wrapT = THREE.RepeatWrapping;

  return getCachedMaterial(textures, 'vit-book-gilded-edge-mat-v3', () =>
    new THREE.MeshStandardMaterial({
      map: edgeTex,
      color: 0xf4dca4,
      roughness: 0.36,
      metalness: 0.42,
      emissive: 0x3b2a10,
      emissiveIntensity: 0.14,
    }),
  );
}

function createIlluminatedBookPageMaterial(
  textures: ProceduralTextureSet,
  side: 'left' | 'right',
): THREE.MeshStandardMaterial {
  const tex = makeTowerTex(`vit-book-manuscript-${side}-v3`, 512, 512, (ctx, w, h) => {
    const rand = mulberry32(side === 'left' ? 771 : 992);

    const bg = ctx.createRadialGradient(w * 0.5, h * 0.48, 40, w * 0.5, h * 0.5, 360);
    bg.addColorStop(0, '#fcf6e6');
    bg.addColorStop(0.75, '#f2e3c2');
    bg.addColorStop(1, '#d7be8f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const gutterX = side === 'left' ? w : 0;
    const gutterGrad = ctx.createLinearGradient(
      gutterX,
      0,
      side === 'left' ? w - 72 : 72,
      0,
    );
    gutterGrad.addColorStop(0, 'rgba(72, 48, 22, 0.38)');
    gutterGrad.addColorStop(1, 'rgba(72, 48, 22, 0)');
    ctx.fillStyle = gutterGrad;
    ctx.fillRect(side === 'left' ? w - 72 : 0, 0, 72, h);

    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = `rgba(140, 102, 52, ${0.03 + rand() * 0.05})`;
      ctx.fillRect(rand() * w, rand() * h, 2 + rand() * 4, 1.5);
    }

    ctx.strokeStyle = '#8b2421';
    ctx.lineWidth = 3;
    ctx.strokeRect(32, 34, w - 64, h - 68);
    ctx.strokeStyle = '#c49635';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(40, 42, w - 80, h - 84);

    if (side === 'left') {
      ctx.fillStyle = '#7b1d1c';
      ctx.font = 'bold 23px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('WORK IN PROGRESS · WIP', w * 0.5, 82);

      ctx.fillStyle = '#c6932f';
      ctx.fillRect(62, 108, 72, 72);
      ctx.strokeStyle = '#7b1d1c';
      ctx.lineWidth = 3;
      ctx.strokeRect(62, 108, 72, 72);
      ctx.fillStyle = '#fff9e6';
      ctx.font = 'bold 52px Georgia, serif';
      ctx.fillText('R', 98, 162);

      ctx.fillStyle = '#332418';
      ctx.textAlign = 'left';
      const topLines = [
        'ESEARCH TOWER ARCHIVE',
        'Preprints & Peer Review',
        'Zenodo #24552593',
      ];
      ctx.font = 'italic 16px Georgia, serif';
      topLines.forEach((txt, idx) => {
        ctx.fillText(txt, 148, 128 + idx * 24);
      });

      const dcx = w * 0.5;
      const dcy = 310;
      ctx.strokeStyle = '#2e4c70';
      ctx.lineWidth = 2.4;
      for (const rad of [92, 68, 38]) {
        ctx.beginPath();
        ctx.arc(dcx, dcy, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = '#b47d24';
      ctx.lineWidth = 2;
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(dcx, dcy);
        ctx.lineTo(dcx + Math.cos(a) * 94, dcy + Math.sin(a) * 94);
        ctx.stroke();
      }
      ctx.strokeStyle = '#8b2421';
      ctx.lineWidth = 2;
      ctx.strokeRect(dcx - 48, dcy - 48, 96, 96);

      ctx.fillStyle = '#402e1f';
      for (let line = 0; line < 3; line++) {
        ctx.fillRect(64, 422 + line * 16, w - 128 - (line === 2 ? 95 : 0), 4);
      }
    } else {
      ctx.fillStyle = '#243c5a';
      ctx.font = 'bold 23px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('VIT · RESEARCH & TRUTH', w * 0.5, 82);

      const dcx = w * 0.5;
      const dcy = 212;
      ctx.strokeStyle = '#8b2421';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let t = 0; t <= 120; t++) {
        const u = t / 120;
        const px = 72 + u * (w - 144);
        const py = dcy + Math.sin(u * Math.PI * 4) * 34 * (0.45 + 0.55 * Math.sin(u * Math.PI));
        if (t === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      ctx.strokeStyle = '#b47d24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(68, dcy);
      ctx.lineTo(w - 68, dcy);
      ctx.stroke();

      const pts: Array<[number, number]> = [
        [w * 0.5, 316],
        [w * 0.5 - 74, 344],
        [w * 0.5 + 74, 344],
        [w * 0.5 - 46, 392],
        [w * 0.5 + 46, 392],
      ];
      ctx.strokeStyle = '#2e4c70';
      ctx.lineWidth = 2;
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          ctx.beginPath();
          ctx.moveTo(pts[i][0], pts[i][1]);
          ctx.lineTo(pts[j][0], pts[j][1]);
          ctx.stroke();
        }
      }
      for (const [px, py] of pts) {
        ctx.fillStyle = '#c6932f';
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#7b1d1c';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.fillStyle = '#402e1f';
      for (let line = 0; line < 4; line++) {
        ctx.fillRect(64, 418 + line * 14, w - 128 - (line === 3 ? 110 : 0), 3.6);
      }
    }
  });

  return getCachedMaterial(textures, `vit-book-manuscript-${side}-mat-v3`, () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffe4b0,
      emissiveIntensity: 0.25,
      roughness: 0.66,
      metalness: 0.04,
      side: THREE.DoubleSide,
    }),
  );
}

function createResearchConsolePlaqueMaterial(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  const tex = makeTowerTex('vit-research-hand-stone-plaque-v1', 512, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0f1b2d');
    g.addColorStop(1, '#18283e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.strokeStyle = '#d6ab52';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, w - 36, h - 36);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText('RESEARCH TOWER · WIP ARCHIVE', w / 2, 68);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.fillText('IN-REVIEW MANUSCRIPTS', w / 2, 124);

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText('CLICK HAND OR PRESS E · HOLOGRAM', w / 2, 188);
  });

  return getCachedMaterial(textures, 'vit-research-hand-stone-plaque-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.28,
      roughness: 0.34,
      metalness: 0.16,
    }),
  );
}

/**
 * Builds a sculpted extruded stone arch bay with true radially-tapered beveled voussoir wedge stones,
 * stepped carved keystone with 8-petal brass rosette boss, molded imposts, and brass-trimmed soffit.
 */
function createStoneArchBay(
  spanWidth: number,
  bayHeight: number,
  archRadius: number,
  depth: number,
  stoneMat: THREE.Material,
  slateMat: THREE.Material,
  brassMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const halfSpan = spanWidth * 0.5;
  const springY = Math.max(0.12, bayHeight - archRadius - 0.34);

  const shape = new THREE.Shape();
  shape.moveTo(-halfSpan, springY);
  shape.lineTo(-archRadius, springY);
  shape.absarc(0, springY, archRadius, Math.PI, 0, true);
  shape.lineTo(halfSpan, springY);
  shape.lineTo(halfSpan, bayHeight);
  shape.lineTo(-halfSpan, bayHeight);
  shape.closePath();

  const spandrelGeo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 2,
    curveSegments: 32,
  });
  spandrelGeo.translate(0, 0, -depth * 0.5);

  const spandrelMesh = new THREE.Mesh(spandrelGeo, stoneMat);
  spandrelMesh.castShadow = true;
  spandrelMesh.receiveShadow = true;
  g.add(spandrelMesh);

  // Molded springline impost blocks seated flush at y = 0.00..0.12 right atop column abacuses
  for (const sx of [-1, 1] as const) {
    const impW = halfSpan - archRadius;
    const impX = sx * (archRadius + impW * 0.5);
    const impBase = new THREE.Mesh(
      new THREE.BoxGeometry(impW + 0.02, 0.06, depth + 0.07),
      stoneMat,
    );
    impBase.position.set(impX, springY - 0.03, 0);
    const impTrim = new THREE.Mesh(
      new THREE.BoxGeometry(impW + 0.05, 0.06, depth + 0.10),
      slateMat,
    );
    impTrim.position.set(impX, springY - 0.09, 0);
    g.add(impBase, impTrim);
  }

  // Smooth 32-seg inner slate intrados soffit arch + thin brass inner archivolt bead
  for (const zSign of [-1, 1] as const) {
    const soffitRing = new THREE.Mesh(
      new THREE.TorusGeometry(archRadius + 0.012, 0.042, 10, 32, Math.PI),
      slateMat,
    );
    soffitRing.position.set(0, springY, zSign * (depth * 0.5 + 0.012));

    const brassBead = new THREE.Mesh(
      new THREE.TorusGeometry(archRadius + 0.056, 0.014, 8, 32, Math.PI),
      brassMat,
    );
    brassBead.position.set(0, springY, zSign * (depth * 0.5 + 0.022));
    g.add(soffitRing, brassBead);
  }

  // True Radial Trapezoidal Beveled Voussoir Wedge Stones (13 wedges + proud foliated keystone)
  const stoneCount = 13;
  const midIdx = Math.floor(stoneCount / 2);
  const gapAngle = 0.012;
  const stepAngle = Math.PI / stoneCount;
  const rInner = archRadius + 0.045;

  for (let i = 0; i < stoneCount; i++) {
    const isKeystone = i === midIdx;
    const rOuter = archRadius + (isKeystone ? 0.35 : 0.255);
    const aCenter = Math.PI - (i + 0.5) * stepAngle;
    const halfAng = stepAngle * 0.5 - gapAngle;

    // Build wedge in local coordinates centered around aCenter = PI/2 (pointing straight up +Y),
    // then rotate around (0, springY) so every stone's side edges radiate true from the arch center!
    const wInnerHalf = Math.tan(halfAng) * rInner;
    const wOuterHalf = Math.tan(halfAng) * rOuter;
    const vShape = new THREE.Shape();
    vShape.moveTo(-wInnerHalf, rInner);
    vShape.lineTo(wInnerHalf, rInner);
    vShape.lineTo(wOuterHalf, rOuter);
    vShape.lineTo(-wOuterHalf, rOuter);
    vShape.closePath();

    const vDepth = depth + (isKeystone ? 0.14 : 0.075);
    const vGeo = new THREE.ExtrudeGeometry(vShape, {
      depth: vDepth,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.009,
      bevelSegments: 2,
    });
    vGeo.translate(0, 0, -vDepth * 0.5);

    const vPivot = new THREE.Group();
    vPivot.position.set(0, springY, 0);
    vPivot.rotation.z = aCenter - Math.PI / 2;

    const voussoir = new THREE.Mesh(vGeo, stoneMat);
    voussoir.castShadow = true;
    voussoir.receiveShadow = true;
    vPivot.add(voussoir);

    if (isKeystone) {
      // Sculpted brass lotus rosette boss on front & back of the keystone
      const rMid = (rInner + rOuter) * 0.5;
      for (const sideSign of [-1, 1] as const) {
        const bz = sideSign * (vDepth * 0.5 + 0.015);
        const bossBase = new THREE.Mesh(
          new THREE.CylinderGeometry(0.068, 0.076, 0.024, 20),
          brassMat,
        );
        bossBase.rotation.x = Math.PI / 2;
        bossBase.position.set(0, rMid, bz);
        const bossDome = new THREE.Mesh(
          new THREE.SphereGeometry(0.042, 12, 10),
          brassMat,
        );
        bossDome.scale.set(1, 1, 0.6);
        bossDome.position.set(0, rMid, bz + sideSign * 0.01);
        vPivot.add(bossBase, bossDome);
      }
    }

    g.add(vPivot);
  }

  return g;
}

/**
 * Builds an Indo-Saracenic ribbed verdigris copper dome with carved brass meridian ribs,
 * horizontal gilded acanthus garland ring, lotus calyx, and kalash finial.
 */
function buildIndoSaracenicDome(
  baseRadius: number,
  domeHeight: number,
  ribCount: number,
  copperMat: THREE.Material,
  brassMat: THREE.Material,
  stoneMat: THREE.Material,
  slateMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();

  // Two-stepped stone + slate collar ring so dome seats cleanly with zero jagged clipping
  const collarStone = new THREE.Mesh(
    new THREE.CylinderGeometry(baseRadius * 1.07, baseRadius * 1.13, 0.12, 32),
    stoneMat,
  );
  collarStone.position.y = 0.06;
  collarStone.castShadow = true;

  const collarSlate = new THREE.Mesh(
    new THREE.CylinderGeometry(baseRadius * 1.02, baseRadius * 1.06, 0.07, 32),
    slateMat,
  );
  collarSlate.position.y = 0.155;

  const collarBrass = new THREE.Mesh(
    new THREE.TorusGeometry(baseRadius * 1.01, 0.042, 10, 32),
    brassMat,
  );
  collarBrass.rotation.x = Math.PI / 2;
  collarBrass.position.y = 0.2;
  g.add(collarStone, collarSlate, collarBrass);

  // Smooth ogee/onion cupola lathe profile (r, y)
  const profile: THREE.Vector2[] = [];
  const steps = 20;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r =
      t === 1
        ? 0.001
        : baseRadius *
          (Math.cos(t * Math.PI * 0.5) * (0.94 + 0.15 * Math.sin(t * Math.PI))) *
          Math.pow(1 - t * 0.08, 0.5);
    const y = 0.19 + Math.pow(t, 0.88) * domeHeight;
    profile.push(new THREE.Vector2(Math.max(0.001, r), y));
  }
  const domeGeo = new THREE.LatheGeometry(profile, 36);
  domeGeo.computeVertexNormals();
  const domeMesh = new THREE.Mesh(domeGeo, copperMat);
  domeMesh.castShadow = true;
  domeMesh.receiveShadow = true;
  g.add(domeMesh);

  // Horizontal gilded equatorial garland band around lower third of dome
  const bandPt = profile[Math.floor(steps * 0.24)];
  const eqBand = new THREE.Mesh(
    new THREE.TorusGeometry(bandPt.x + 0.015, Math.max(0.016, baseRadius * 0.016), 8, 36),
    brassMat,
  );
  eqBand.rotation.x = Math.PI / 2;
  eqBand.position.y = bandPt.y;
  g.add(eqBand);

  // Curved brass meridian ribs hugging exact profile
  const ribPts = profile.slice(0, -1).map((p) => new THREE.Vector3(p.x + 0.014, p.y, 0));
  ribPts.push(new THREE.Vector3(0.06, 0.19 + domeHeight, 0));
  const ribCurve = new THREE.CatmullRomCurve3(ribPts);
  const ribGeo = new THREE.TubeGeometry(ribCurve, 18, Math.max(0.014, baseRadius * 0.015), 6, false);
  for (let i = 0; i < ribCount; i++) {
    const rib = new THREE.Mesh(ribGeo, brassMat);
    rib.rotation.y = (i / ribCount) * Math.PI * 2;
    g.add(rib);
  }

  // Inverted brass lotus calyx + turned kalash finial spire
  const apexY = 0.19 + domeHeight;
  const lotusPts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(baseRadius * 0.21, 0.02),
    new THREE.Vector2(baseRadius * 0.27, 0.08),
    new THREE.Vector2(baseRadius * 0.12, 0.16),
    new THREE.Vector2(baseRadius * 0.18, 0.28),
    new THREE.Vector2(baseRadius * 0.19, 0.36),
    new THREE.Vector2(baseRadius * 0.075, 0.45),
    new THREE.Vector2(baseRadius * 0.11, 0.54),
    new THREE.Vector2(baseRadius * 0.036, 0.65),
    new THREE.Vector2(0.001, 0.96),
  ];
  const finialScale = Math.max(0.55, baseRadius * 0.54);
  const finialGeo = new THREE.LatheGeometry(
    lotusPts.map((p) => new THREE.Vector2(p.x, p.y * finialScale * 1.4)),
    16,
  );
  finialGeo.computeVertexNormals();
  const finialMesh = new THREE.Mesh(finialGeo, brassMat);
  finialMesh.position.y = apexY - 0.03;
  finialMesh.castShadow = true;
  g.add(finialMesh);

  return g;
}

function buildOpenBookHalf(
  side: 'left' | 'right',
  pageSpan: number,
  pageLength: number,
  stackThickness: number,
  pageMat: THREE.Material,
  gildedMat: THREE.Material,
): THREE.Group {
  const halfGroup = new THREE.Group();
  const sign = side === 'right' ? 1 : -1;

  const archY = (u: number) => Math.sin(u * Math.PI) * 0.155 - u * 0.085;
  const thickAt = (u: number) => stackThickness * (1.0 - 0.24 * Math.pow(u, 1.35));

  const samples = 20;
  const stackShape = new THREE.Shape();
  for (let i = 0; i <= samples; i++) {
    const u = i / samples;
    const x = sign * u * pageSpan;
    const y = archY(u);
    if (i === 0) stackShape.moveTo(x, y);
    else stackShape.lineTo(x, y);
  }
  for (let i = samples; i >= 0; i--) {
    const u = i / samples;
    const x = sign * u * pageSpan;
    const y = archY(u) - thickAt(u);
    stackShape.lineTo(x, y);
  }
  stackShape.closePath();

  const stackGeo = new THREE.ExtrudeGeometry(stackShape, {
    depth: pageLength,
    bevelEnabled: false,
    curveSegments: 20,
  });
  stackGeo.translate(0, 0, -pageLength * 0.5);
  stackGeo.computeVertexNormals();

  const stackMesh = new THREE.Mesh(stackGeo, gildedMat);
  stackMesh.castShadow = true;
  stackMesh.receiveShadow = true;
  halfGroup.add(stackMesh);

  const leafGeo = new THREE.PlaneGeometry(pageSpan, pageLength, samples, 4);
  leafGeo.rotateX(-Math.PI / 2);
  const posAttr = leafGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const lx = posAttr.getX(i);
    const rawU = (lx + pageSpan * 0.5) / pageSpan;
    const u = side === 'right' ? rawU : 1 - rawU;
    const worldX = sign * u * pageSpan;
    const worldY = archY(u) + 0.008;
    posAttr.setX(i, worldX);
    posAttr.setY(i, worldY);
  }
  posAttr.needsUpdate = true;
  leafGeo.computeVertexNormals();

  const leafMesh = new THREE.Mesh(leafGeo, pageMat);
  halfGroup.add(leafMesh);

  return halfGroup;
}

function buildHoveringEducationBook(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  anchorY: number,
): THREE.Group {
  const bookRoot = new THREE.Group();
  bookRoot.position.set(0, anchorY, 0);
  bookRoot.name = 'VitClockTowerHoveringOpenBook';

  const leatherMat = createMoroccoLeatherMaterial(textures);
  const gildedMat = createGildedPageStackMaterial(textures);
  const leftPageMat = createIlluminatedBookPageMaterial(textures, 'left');
  const rightPageMat = createIlluminatedBookPageMaterial(textures, 'right');

  const bookDisplay = new THREE.Group();
  bookDisplay.rotation.x = 0.34;
  bookRoot.add(bookDisplay);

  const pageSpan = 0.96;
  const pageLength = 1.36;
  const stackThick = 0.14;

  const spineGeo = new THREE.CylinderGeometry(0.115, 0.115, pageLength + 0.12, 16, 1, false, Math.PI * 0.5, Math.PI);
  spineGeo.rotateX(Math.PI / 2);
  const spineMesh = new THREE.Mesh(spineGeo, leatherMat);
  spineMesh.position.set(0, -stackThick + 0.01, 0);
  spineMesh.castShadow = true;
  bookDisplay.add(spineMesh);

  for (const sz of [-0.56, -0.28, 0, 0.28, 0.56]) {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.12, 0.016, 8, 16, Math.PI),
      mats.brassMat,
    );
    band.rotation.z = Math.PI;
    band.position.set(0, -stackThick + 0.01, sz);
    bookDisplay.add(band);
  }

  const coverW = pageSpan + 0.09;
  const coverD = pageLength + 0.11;
  const coverTilt = 0.13;
  for (const side of ['left', 'right'] as const) {
    const s = side === 'right' ? 1 : -1;
    const coverPivot = new THREE.Group();
    coverPivot.position.set(s * 0.04, -stackThick - 0.012, 0);
    coverPivot.rotation.z = -s * coverTilt;

    const board = new THREE.Mesh(new THREE.BoxGeometry(coverW, 0.038, coverD), leatherMat);
    board.position.set(s * (coverW * 0.5), 0, 0);
    board.castShadow = true;
    coverPivot.add(board);

    for (const cz of [-coverD * 0.5 + 0.06, coverD * 0.5 - 0.06]) {
      const cornerClasp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.14), mats.brassMat);
      cornerClasp.position.set(s * (coverW - 0.06), 0, cz);
      coverPivot.add(cornerClasp);
    }

    const underBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 16), mats.brassMat);
    underBoss.position.set(s * (coverW * 0.52), -0.024, 0);
    coverPivot.add(underBoss);

    bookDisplay.add(coverPivot);
  }

  const leftHalf = buildOpenBookHalf('left', pageSpan, pageLength, stackThick, leftPageMat, gildedMat);
  const rightHalf = buildOpenBookHalf('right', pageSpan, pageLength, stackThick, rightPageMat, gildedMat);
  bookDisplay.add(leftHalf, rightHalf);

  const gutterPin = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, pageLength, 10), mats.brassMat);
  gutterPin.rotation.x = Math.PI / 2;
  gutterPin.position.y = 0.006;
  bookDisplay.add(gutterPin);

  const ribbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.01, pageLength * 0.22),
    new THREE.Vector3(0.04, -0.05, pageLength * 0.52),
    new THREE.Vector3(0.11, -0.24, pageLength * 0.58),
    new THREE.Vector3(0.02, -0.48, pageLength * 0.54),
    new THREE.Vector3(-0.07, -0.74, pageLength * 0.6),
  ]);
  const ribbonMesh = new THREE.Mesh(new THREE.TubeGeometry(ribbonCurve, 18, 0.02, 6, false), mats.crimsonGateMat);
  ribbonMesh.scale.set(1.5, 1, 0.45);
  const ribbonTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.044, 0), mats.brassMat);
  ribbonTip.position.set(-0.07, -0.76, pageLength * 0.6);
  ribbonTip.scale.set(0.7, 1.35, 0.35);
  bookDisplay.add(ribbonMesh, ribbonTip);

  const outerHalo = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.02, 10, 48), mats.brassMat);
  outerHalo.rotation.set(0.42, 0.25, 0.18);

  const innerHalo = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.015, 8, 48), mats.cyanAccentMat);
  innerHalo.rotation.set(-0.38, -0.2, 0.52);

  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.046, 0), mats.warmLampMat);
    node.position.set(Math.cos(ang) * 1.4, Math.sin(ang) * 1.4, 0);
    outerHalo.add(node);
  }
  bookRoot.add(outerHalo, innerHalo);

  bookRoot.userData.noMerge = true;
  bookRoot.userData.noSpin = true;
  bookRoot.userData.onEnvironmentUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed;
    bookRoot.position.y = anchorY + Math.sin(t * 1.55) * 0.13;
    bookDisplay.rotation.y = t * 0.28;
    bookDisplay.rotation.z = Math.sin(t * 1.1) * 0.035;
    outerHalo.rotation.y = -t * 0.42;
    outerHalo.rotation.z = 0.18 + Math.sin(t * 0.8) * 0.08;
    innerHalo.rotation.x = -0.38 + Math.cos(t * 0.65) * 0.1;
    innerHalo.rotation.y = t * 0.55;
  };

  return bookRoot;
}

/**
 * Builds the Carved Hand-Sign Research Stone Pedestal placed beside the SW ceremonial approach
 * of the Research Tower. Clicking it (or pressing E nearby) launches the WIP Research Hologram.
 */
function buildResearchHandStonePedestal(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  stoneMat: THREE.Material,
  slateMat: THREE.Material,
): { pedestal: THREE.Group; hitTarget: THREE.Mesh } {
  const pedestal = new THREE.Group();
  pedestal.position.set(-6.8, 0, 5.2);
  pedestal.rotation.y = -Math.PI * 0.28;
  pedestal.name = 'ResearchHandSignStonePedestal';

  // Stepped octagonal slate + limestone base (strictly stacked, zero overlap)
  const stepBase = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.98, 0.14, 8), slateMat);
  stepBase.position.y = 0.07;
  stepBase.castShadow = true;
  stepBase.receiveShadow = true;

  const stepUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.84, 0.16, 8), stoneMat);
  stepUpper.position.y = 0.22;
  stepUpper.castShadow = true;
  stepUpper.receiveShadow = true;

  const brassCollar = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.025, 8, 24), mats.brassMat);
  brassCollar.rotation.x = Math.PI / 2;
  brassCollar.position.y = 0.31;

  // Tapered beveled limestone monolith column
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.96, 0.64), stoneMat);
  shaft.position.y = 0.78;
  shaft.castShadow = true;
  shaft.receiveShadow = true;

  // 4 corner vertical slate inlay pilasters on monolith
  for (const sx of [-0.36, 0.36]) {
    for (const sz of [-0.3, 0.3]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.92, 0.09), slateMat);
      strip.position.set(sx, 0.78, sz);
      pedestal.add(strip);
    }
  }

  // Front illuminated engraving plaque ("RESEARCH TOWER · WIP ARCHIVE")
  const plaqueMat = createResearchConsolePlaqueMaterial(textures);
  const plaqueBacking = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.34, 0.05), mats.brassMat);
  plaqueBacking.position.set(0, 0.82, 0.335);
  const plaqueFace = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.28), plaqueMat);
  plaqueFace.position.set(0, 0.82, 0.365);

  // Sloped obsidian-slate touch console altar deck on top
  const altarCap = new THREE.Group();
  altarCap.position.set(0, 1.32, 0.02);
  altarCap.rotation.x = 0.48;

  const capStone = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 0.78), stoneMat);
  capStone.castShadow = true;
  const slateDeck = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.04, 0.66), slateMat);
  slateDeck.position.y = 0.07;
  const brassRim = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.024, 0.7), mats.brassMat);
  brassRim.position.y = 0.055;
  altarCap.add(capStone, brassRim, slateDeck);

  // Sculpted 3D Carved Hand Sign Emblem (palm + 5 fingers in glowing-rimmed stone & cyan accent)
  const handGroup = new THREE.Group();
  handGroup.position.set(0, 0.098, 0.02);

  const handShape = new THREE.Shape();
  handShape.moveTo(-0.11, -0.13);
  handShape.lineTo(0.11, -0.13);
  handShape.lineTo(0.13, -0.02);
  handShape.lineTo(0.19, 0.03); // thumb
  handShape.lineTo(0.15, 0.08);
  handShape.lineTo(0.10, 0.02);
  handShape.lineTo(0.11, 0.16); // pinky
  handShape.lineTo(0.065, 0.16);
  handShape.lineTo(0.055, 0.04);
  handShape.lineTo(0.045, 0.20); // ring
  handShape.lineTo(0.0, 0.20);
  handShape.lineTo(-0.005, 0.05);
  handShape.lineTo(-0.015, 0.22); // middle
  handShape.lineTo(-0.06, 0.22);
  handShape.lineTo(-0.065, 0.05);
  handShape.lineTo(-0.08, 0.19); // index
  handShape.lineTo(-0.125, 0.19);
  handShape.lineTo(-0.12, -0.02);
  handShape.closePath();

  const handGeo = new THREE.ExtrudeGeometry(handShape, {
    depth: 0.042,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  handGeo.rotateX(-Math.PI / 2);
  const handStoneMesh = new THREE.Mesh(handGeo, stoneMat);
  handStoneMesh.castShadow = true;

  // Cyan holographic biometric ring framing the carved stone hand
  const handHaloRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.014, 8, 32), mats.cyanAccentMat);
  handHaloRing.rotation.x = Math.PI / 2;
  handHaloRing.position.y = 0.025;

  const palmGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.035, 0), mats.cyanAccentMat);
  palmGem.position.set(-0.01, 0.062, 0.02);
  palmGem.scale.set(1, 0.5, 1);

  handGroup.add(handStoneMesh, handHaloRing, palmGem);
  altarCap.add(handGroup);

  // Shimmering Miniature Hologram Projection Crystal + Orbital Ring floating above the Hand Stone
  const holoProjector = new THREE.Group();
  holoProjector.position.set(0, 1.88, 0.08);
  holoProjector.userData.noMerge = true;
  holoProjector.userData.noSpin = true;

  const holoPrism = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), mats.cyanAccentMat);
  holoPrism.scale.set(0.85, 1.35, 0.85);
  const holoRingA = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.011, 8, 28), mats.cyanAccentMat);
  holoRingA.rotation.x = 0.65;
  const holoRingB = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.009, 8, 28), mats.warmLampMat);
  holoRingB.rotation.y = 0.72;
  holoProjector.add(holoPrism, holoRingA, holoRingB);

  holoProjector.userData.onEnvironmentUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed;
    holoProjector.position.y = 1.88 + Math.sin(t * 2.1) * 0.065;
    holoPrism.rotation.y = t * 1.1;
    holoRingA.rotation.z = t * 0.9;
    holoRingB.rotation.x = -t * 1.25;
  };

  // Invisible generous raycast click target on layer 2 (always stays unmerged)
  const hitTarget = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 0.95, 2.35, 12),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitTarget.position.set(0, 1.15, 0);
  hitTarget.layers.set(2);
  hitTarget.userData.noMerge = true;
  hitTarget.userData.nonCollidable = true;
  hitTarget.userData.isResearchHandStone = true;

  pedestal.add(
    stepBase,
    stepUpper,
    brassCollar,
    shaft,
    plaqueBacking,
    plaqueFace,
    altarCap,
    holoProjector,
    hitTarget,
  );

  return { pedestal, hitTarget };
}

/**
 * Builds the hyper-detailed Silver-Limestone, Midnight-Slate, Claret-Brick & Teal-Copper
 * VIT Research Clock Tower crowned with a hovering Open Book and accompanied by the
 * interactive Hand-Sign Research Stone Pedestal.
 */
export function buildVitClockTower(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
): VitClockTowerBuildResult {
  const tower = new THREE.Group();
  tower.position.y = 0.1;
  tower.name = 'VitVelloreClockTower';

  const animatedNodes: THREE.Object3D[] = [];

  const stoneMat = createSilverLimestoneMaterial(textures);
  const carvedStoneMat = createCarvedSilverLimestoneMaterial(textures);
  const slateMat = createMidnightSlateMaterial(textures);
  const brickMat = createClaretBrickMaterial(textures);
  const copperMat = createVerdigrisCopperMaterial(textures);
  const forgedIronMat = createForgedWroughtIronMaterial(textures);
  const porcelainClockMat = createPorcelainClockDialMaterial(textures);
  const lanternMats: HeritageLanternMaterialSet = {
    wroughtIron: forgedIronMat,
    brass: mats.brassMat,
    verdigris: copperMat,
    warmLamp: mats.warmLampMat,
    lanternGlass: createLanternGlassMaterial(textures),
    carvedLimestone: carvedStoneMat,
    slate: slateMat,
    textures,
  };

  // ===========================================================================
  // TIER 1: Stepped Octagonal Terrace, Water-Table Plinth & Exterior Stairs (ZERO Z-FIGHTING)
  // ===========================================================================
  const outerOctagonRim = new THREE.Mesh(
    new THREE.CylinderGeometry(7.14, 7.34, 0.08, 8),
    slateMat,
  );
  outerOctagonRim.rotation.y = Math.PI / 8;
  outerOctagonRim.position.y = 0.04; // 0.00 .. 0.08
  outerOctagonRim.receiveShadow = true;

  const outerOctagonDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(6.72, 6.88, 0.1, 8),
    stoneMat,
  );
  outerOctagonDeck.rotation.y = Math.PI / 8;
  outerOctagonDeck.position.y = 0.13; // 0.08 .. 0.18
  outerOctagonDeck.receiveShadow = true;
  tower.add(outerOctagonRim, outerOctagonDeck);

  // Water-table dark slate base (0.18..0.38, ±4.54)
  const plinthWaterTable = new THREE.Mesh(new THREE.BoxGeometry(9.08, 0.2, 9.08), slateMat);
  plinthWaterTable.position.y = 0.28;
  plinthWaterTable.castShadow = true;
  plinthWaterTable.receiveShadow = true;

  // Silver-limestone plinth body (0.38..0.84, ±4.38 — strictly inset 0.16m from water-table!)
  const plinthBody = new THREE.Mesh(new THREE.BoxGeometry(8.76, 0.46, 8.76), stoneMat);
  plinthBody.position.y = 0.61;
  plinthBody.castShadow = true;
  plinthBody.receiveShadow = true;

  // Molded coping ledge (0.84..0.94, ±4.44)
  const plinthCoping = new THREE.Mesh(new THREE.BoxGeometry(8.88, 0.1, 8.88), stoneMat);
  plinthCoping.position.y = 0.89;
  plinthCoping.castShadow = true;
  plinthCoping.receiveShadow = true;
  tower.add(plinthWaterTable, plinthBody, plinthCoping);

  // 4 Corner Rusticated Buttress Dies + 4 Cardinal Middle Pier Dies (all flat top at y=1.02)
  for (const sx of [-3.77, 3.77]) {
    for (const sz of [-3.77, 3.77]) {
      const cornerDie = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.56, 1.42), stoneMat);
      cornerDie.position.set(sx, 0.66, sz);
      cornerDie.castShadow = true;
      const cornerCap = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 1.48), stoneMat);
      cornerCap.position.set(sx, 0.98, sz);
      tower.add(cornerDie, cornerCap);
    }
  }
  for (const [mx, mz] of [
    [0, 3.42],
    [0, -3.42],
    [-3.42, 0],
    [3.42, 0],
  ] as Array<[number, number]>) {
    const midPierCap = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 1.18), stoneMat);
    midPierCap.position.set(mx, 0.98, mz);
    midPierCap.castShadow = true;
    midPierCap.receiveShadow = true;
    tower.add(midPierCap);
  }

  // 4 Cardinal Exterior Staircases strictly OUTSIDE ±4.54 + Dado Slate Plaques + Stair Lanterns
  for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const faceG = new THREE.Group();
    faceG.rotation.y = ry;

    // 2 recessed slate dado plaques proud of ±4.38 at z = 4.415
    for (const px of [-2.05, 2.05]) {
      const dado = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.28, 0.04), slateMat);
      dado.position.set(px, 0.61, 4.415);
      const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 12), mats.brassMat);
      boss.rotation.x = Math.PI / 2;
      boss.position.set(px, 0.61, 4.445);
      faceG.add(dado, boss);
    }

    // 3 exterior granite/limestone stairs strictly outside z >= 4.66 + bridge to 4.54
    const stepDefs = [
      { z: 5.58, d: 0.36, yTop: 0.38, yBot: 0.18, mat: slateMat, w: 3.32 },
      { z: 5.22, d: 0.36, yTop: 0.58, yBot: 0.18, mat: stoneMat, w: 3.28 },
      { z: 4.86, d: 0.36, yTop: 0.78, yBot: 0.18, mat: stoneMat, w: 3.24 },
      { z: 4.61, d: 0.14, yTop: 0.94, yBot: 0.38, mat: stoneMat, w: 3.2 },
    ];
    for (const st of stepDefs) {
      const h = st.yTop - st.yBot;
      const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(st.w, h, st.d), st.mat);
      stepMesh.position.set(0, st.yBot + h * 0.5, st.z);
      stepMesh.receiveShadow = true;
      stepMesh.castShadow = true;
      faceG.add(stepMesh);
    }

    // Flanked stair cheek walls & museum-grade glazed newel bollard lanterns (x = ±1.82)
    for (const cx of [-1.82, 1.82]) {
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.64, 1.12), stoneMat);
      cheek.position.set(cx, 0.5, 5.14);
      cheek.castShadow = true;
      const cheekCoping = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 1.16), carvedStoneMat);
      cheekCoping.position.set(cx, 0.84, 5.14);

      const newelG = new THREE.Group();
      newelG.position.set(cx, 0.18, 5.76);

      const nPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.46), slateMat);
      nPlinth.position.y = 0.06;
      nPlinth.receiveShadow = true;
      const nShaft = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.72, 0.36), stoneMat);
      nShaft.position.y = 0.48;
      nShaft.castShadow = true;
      nShaft.receiveShadow = true;

      // Recessed slate dado panels + brass rosette studs on all 4 newel faces
      const panelX = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.46, 0.22), slateMat);
      panelX.position.y = 0.48;
      const panelZ = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.46, 0.38), slateMat);
      panelZ.position.y = 0.48;
      const neckTrim = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.055, 0.42), slateMat);
      neckTrim.position.y = 0.865;
      const corniceCap = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.07, 0.48), carvedStoneMat);
      corniceCap.position.y = 0.925;
      corniceCap.castShadow = true;
      const ironBasePlate = new THREE.Mesh(
        new THREE.CylinderGeometry(0.145, 0.175, 0.045, 16),
        forgedIronMat,
      );
      ironBasePlate.position.y = 0.982;
      const brassStem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.052, 0.078, 0.085, 16),
        mats.brassMat,
      );
      brassStem.position.y = 1.045;

      newelG.add(nPlinth, nShaft, panelX, panelZ, neckTrim, corniceCap, ironBasePlate, brassStem);

      // 4 diagonal forged claw scrolls gripping the lantern pedestal
      for (let s = 0; s < 4; s++) {
        const clawG = new THREE.Group();
        clawG.rotation.y = (s / 4) * Math.PI * 2 + Math.PI / 4;
        const claw = new THREE.Mesh(
          new THREE.TorusGeometry(0.052, 0.011, 8, 16, Math.PI * 0.9),
          forgedIronMat,
        );
        claw.position.set(0.10, 1.02, 0);
        claw.rotation.z = -0.25;
        claw.userData.nonCollidable = true;
        clawG.add(claw);
        newelG.add(clawG);
      }

      // Full glazed 6-sided heritage lantern replacing crude glowing hex cylinder!
      buildDetailedHexLanternCage(newelG, 1.08, 0.135, 0.25, 6, lanternMats, {
        hangingDrop: false,
        lightIntensityScale: 1.95,
        lightDistance: 14,
      });

      faceG.add(cheek, cheekCoping, newelG);
    }

    tower.add(faceG);
  }

  // ===========================================================================
  // TIER 2: Ground Portico Colonnade, Voussoir Arches & Spandrel Medallions
  // ===========================================================================
  const porticoCore = new THREE.Mesh(new THREE.BoxGeometry(5.6, 4.78, 5.6), brickMat);
  porticoCore.position.y = 3.33;
  porticoCore.castShadow = true;
  porticoCore.receiveShadow = true;

  const porticoCoreBase = new THREE.Mesh(new THREE.BoxGeometry(5.78, 0.34, 5.78), slateMat);
  porticoCoreBase.position.y = 1.11;
  porticoCoreBase.receiveShadow = true;

  const porticoCoreCap = new THREE.Mesh(new THREE.BoxGeometry(5.84, 0.08, 5.84), stoneMat);
  porticoCoreCap.position.y = 1.32;
  tower.add(porticoCore, porticoCoreBase, porticoCoreCap);

  // 8 Deeply Recessed Arched Portico Lancet Windows (zero Z-fighting!)
  for (const [wx, wz, ry] of [
    [-1.4, 2.82, 0],
    [1.4, 2.82, 0],
    [-1.4, -2.82, Math.PI],
    [1.4, -2.82, Math.PI],
    [-2.82, 1.4, -Math.PI / 2],
    [-2.82, -1.4, -Math.PI / 2],
    [2.82, 1.4, Math.PI / 2],
    [2.82, -1.4, Math.PI / 2],
  ] as Array<[number, number, number]>) {
    const wg = new THREE.Group();
    wg.position.set(wx, 3.18, wz);
    wg.rotation.y = ry;

    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.14, 0.24), stoneMat);
    sill.position.set(0, -1.32, 0.07);
    wg.add(sill);
    for (const bx of [-0.56, 0.56]) {
      const corb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.18), stoneMat);
      corb.position.set(bx, -1.48, 0.05);
      wg.add(corb);
    }

    for (const jx of [-0.68, 0.68]) {
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.58, 0.16), stoneMat);
      jamb.position.set(jx, 0, 0.03);
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.42, 8), stoneMat);
      pil.position.set(jx * 0.8, -0.02, 0.08);
      wg.add(jamb, pil);
    }
    const header = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.24, 0.2), stoneMat);
    header.position.set(0, 1.32, 0.05);
    const keyStone = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.24), stoneMat);
    keyStone.position.set(0, 1.34, 0.07);
    wg.add(header, keyStone);

    const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 2.48), mats.windowBayMat);
    glass.position.z = 0.015;
    const centerMullion = new THREE.Mesh(new THREE.BoxGeometry(0.055, 2.48, 0.06), mats.wroughtIronMat);
    centerMullion.position.z = 0.04;
    wg.add(glass, centerMullion);

    for (const ty of [-0.56, 0.0, 0.58]) {
      const transom = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.05, 0.06), mats.wroughtIronMat);
      transom.position.set(0, ty, 0.04);
      wg.add(transom);
    }
    const crestRing = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.024, 8, 20), mats.brassMat);
    crestRing.position.set(0, 0.92, 0.05);
    wg.add(crestRing);

    tower.add(wg);
  }

  // 8 Classical Sculpted Portico Columns (Smooth carved limestone, tapered flutes, extruded acanthus petals & scroll volutes)
  const colBaseProfile = [
    new THREE.Vector2(0.43, 0.0),
    new THREE.Vector2(0.43, 0.09),
    new THREE.Vector2(0.36, 0.14),
    new THREE.Vector2(0.4, 0.19),
    new THREE.Vector2(0.325, 0.26),
  ];
  const colBaseGeo = new THREE.LatheGeometry(colBaseProfile, 28);
  colBaseGeo.computeVertexNormals();

  // Capital ends cleanly at y = 0.365 so abacus seats flush on top with zero z-fighting apex!
  const colCapProfile = [
    new THREE.Vector2(0.265, 0.0),
    new THREE.Vector2(0.315, 0.065),
    new THREE.Vector2(0.285, 0.115),
    new THREE.Vector2(0.38, 0.28),
    new THREE.Vector2(0.425, 0.365),
  ];
  const colCapGeo = new THREE.LatheGeometry(colCapProfile, 28);
  colCapGeo.computeVertexNormals();

  // Sculpted upright curved acanthus/lotus leaf profile for column capital collar
  const leafShape = new THREE.Shape();
  leafShape.moveTo(-0.042, 0.0);
  leafShape.lineTo(0.042, 0.0);
  leafShape.quadraticCurveTo(0.056, 0.09, 0.032, 0.175);
  leafShape.quadraticCurveTo(0.012, 0.22, 0.0, 0.235);
  leafShape.quadraticCurveTo(-0.012, 0.22, -0.032, 0.175);
  leafShape.quadraticCurveTo(-0.056, 0.09, -0.042, 0.0);
  leafShape.closePath();
  const lotusLeafGeo = new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.007,
    bevelSegments: 2,
    curveSegments: 10,
  });
  lotusLeafGeo.translate(0, 0, -0.012);
  lotusLeafGeo.computeVertexNormals();

  const fluteSlope = Math.atan2(0.315 - 0.265, 2.02);
  const fluteGeo = new THREE.CylinderGeometry(0.019, 0.026, 1.90, 10);
  const voluteCurlGeo = new THREE.TorusGeometry(0.055, 0.016, 8, 20, Math.PI * 1.65);

  for (const [cx, cz] of [
    [-3.42, 3.42],
    [0, 3.42],
    [3.42, 3.42],
    [-3.42, -3.42],
    [0, -3.42],
    [3.42, -3.42],
    [-3.42, 0],
    [3.42, 0],
  ] as Array<[number, number]>) {
    const colG = new THREE.Group();
    colG.position.set(cx, 1.02, cz);

    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.36, 0.86), stoneMat);
    ped.position.y = 0.18;
    ped.castShadow = true;

    const pedTrim = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.075, 0.92), slateMat);
    pedTrim.position.y = 0.3975;

    const atticBase = new THREE.Mesh(colBaseGeo, carvedStoneMat);
    atticBase.position.y = 0.435;

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.315, 2.02, 28), carvedStoneMat);
    shaft.position.y = 1.705;
    shaft.castShadow = true;

    // Lower stone astragal ring neatly capping the bottom of the flutes
    const lowerAstragal = new THREE.Mesh(new THREE.TorusGeometry(0.312, 0.02, 10, 28), carvedStoneMat);
    lowerAstragal.rotation.x = Math.PI / 2;
    lowerAstragal.position.y = 0.74;

    // 16 tapered vertical flutes sloped to match column entasis & bounded between astragal rings
    for (let f = 0; f < 16; f++) {
      const a = (f / 16) * Math.PI * 2;
      const fluteGroup = new THREE.Group();
      fluteGroup.position.set(Math.sin(a) * 0.285, 1.705, Math.cos(a) * 0.285);
      fluteGroup.rotation.y = a;
      const flute = new THREE.Mesh(fluteGeo, carvedStoneMat);
      flute.rotation.x = -fluteSlope;
      fluteGroup.add(flute);
      colG.add(fluteGroup);
    }

    // Upper stone & brushed brass double necking astragal rings
    const upperStoneRing = new THREE.Mesh(new THREE.TorusGeometry(0.272, 0.018, 10, 28), carvedStoneMat);
    upperStoneRing.rotation.x = Math.PI / 2;
    upperStoneRing.position.y = 2.665;

    const neckRing = new THREE.Mesh(new THREE.TorusGeometry(0.278, 0.022, 10, 28), mats.brassMat);
    neckRing.rotation.x = Math.PI / 2;
    neckRing.position.y = 2.705;

    const capital = new THREE.Mesh(colCapGeo, carvedStoneMat);
    capital.position.y = 2.715;

    // 12 sculpted upright beveled lotus/acanthus petals hugging the bell capital curve
    for (let p = 0; p < 12; p++) {
      const a = (p / 12) * Math.PI * 2;
      const leafG = new THREE.Group();
      leafG.position.set(Math.sin(a) * 0.292, 2.72, Math.cos(a) * 0.292);
      leafG.rotation.y = a;
      const leaf = new THREE.Mesh(lotusLeafGeo, carvedStoneMat);
      leaf.rotation.x = 0.34;
      leafG.add(leaf);
      colG.add(leafG);
    }

    // 4 Corner Indo-Saracenic Scroll Volutes supporting the abacus corners
    for (let v = 0; v < 4; v++) {
      const va = (v / 4) * Math.PI * 2 + Math.PI / 4;
      const volG = new THREE.Group();
      volG.position.set(Math.sin(va) * 0.39, 2.995, Math.cos(va) * 0.39);
      volG.rotation.y = va + Math.PI / 2;
      const vol = new THREE.Mesh(voluteCurlGeo, carvedStoneMat);
      const volEye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), mats.brassMat);
      volEye.position.set(0, 0, 0);
      volG.add(vol, volEye);
      colG.add(volG);
    }

    // Two-stepped beveled architectural abacus ending cleanly at local y = 3.225 (world y = 4.245)
    const abacusLower = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.06, 0.80), carvedStoneMat);
    abacusLower.position.y = 3.11;
    const abacusUpper = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.085, 0.88), carvedStoneMat);
    abacusUpper.position.y = 3.1825;
    abacusUpper.castShadow = true;

    colG.add(
      ped,
      pedTrim,
      atticBase,
      lowerAstragal,
      shaft,
      upperStoneRing,
      neckRing,
      capital,
      abacusLower,
      abacusUpper,
    );
    tower.add(colG);

    // Continuous Architectural Pier Spandrel & Molded Impost seated squarely ON TOP of abacusUpper (y = 4.245..5.685)
    const isCornerCol = cx !== 0 && cz !== 0;
    const pierW = isCornerCol ? 0.74 : cx === 0 ? 0.76 : 0.476;
    const pierD = isCornerCol ? 0.74 : cz === 0 ? 0.76 : 0.476;
    const bandTrimW = isCornerCol ? 0.80 : cx === 0 ? 0.76 : 0.54;
    const bandTrimD = isCornerCol ? 0.80 : cz === 0 ? 0.76 : 0.54;
    const bandBaseW = isCornerCol ? 0.77 : cx === 0 ? 0.76 : 0.51;
    const bandBaseD = isCornerCol ? 0.77 : cz === 0 ? 0.76 : 0.51;

    const pierImpostTrim = new THREE.Mesh(new THREE.BoxGeometry(bandTrimW, 0.06, bandTrimD), slateMat);
    pierImpostTrim.position.set(cx, 4.275, cz);
    const pierImpostBase = new THREE.Mesh(new THREE.BoxGeometry(bandBaseW, 0.06, bandBaseD), carvedStoneMat);
    pierImpostBase.position.set(cx, 4.335, cz);
    const pierSpandrel = new THREE.Mesh(new THREE.BoxGeometry(pierW, 1.32, pierD), carvedStoneMat);
    pierSpandrel.position.set(cx, 5.025, cz);
    pierSpandrel.castShadow = true;
    pierSpandrel.receiveShadow = true;
    tower.add(pierImpostTrim, pierImpostBase, pierSpandrel);
  }

  // 8 True Radial Extruded Stone Voussoir Archways seated flush at y = 4.245 + Glazed Portico Chandeliers
  for (const [ax, az, ry] of [
    [-1.71, 3.42, 0],
    [1.71, 3.42, 0],
    [-1.71, -3.42, 0],
    [1.71, -3.42, 0],
    [-3.42, -1.71, Math.PI / 2],
    [-3.42, 1.71, Math.PI / 2],
    [3.42, -1.71, Math.PI / 2],
    [3.42, 1.71, Math.PI / 2],
  ] as Array<[number, number, number]>) {
    const bay = createStoneArchBay(2.68, 1.44, 0.98, 0.44, carvedStoneMat, slateMat, mats.brassMat);
    bay.position.set(ax, 4.245, az);
    bay.rotation.y = ry;
    tower.add(bay);

    // Ornate Ceiling Rose flush under architrave, Chain Suspension & Glazed Hexagonal Heritage Chandelier
    const chandG = new THREE.Group();
    chandG.position.set(ax, 4.65, az);

    const ceilingRose = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.045, 0.045, 20),
      mats.brassMat,
    );
    ceilingRose.position.y = 1.02;
    const chainRod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.013, 0.013, 0.36, 10),
      forgedIronMat,
    );
    chainRod.position.y = 0.82;
    chandG.add(ceilingRose, chainRod);

    for (let lk = 0; lk < 5; lk++) {
      const link = new THREE.Mesh(
        new THREE.TorusGeometry(0.024, 0.007, 8, 16),
        lk % 2 === 0 ? forgedIronMat : mats.brassMat,
      );
      link.position.y = 0.62 - lk * 0.036;
      link.rotation.y = lk % 2 === 0 ? 0 : Math.PI / 2;
      link.userData.nonCollidable = true;
      chandG.add(link);
    }

    buildDetailedHexLanternCage(chandG, 0.02, 0.155, 0.29, 6, lanternMats, {
      hangingDrop: true,
      lightIntensityScale: 2.35,
      lightDistance: 17,
    });

    tower.add(chandG);
  }

  // Carved Spandrel Lotus Roundels over the 4 Mid-Piers (all 4 sides)
  for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const spandrelG = new THREE.Group();
    spandrelG.rotation.y = ry;
    const outerStoneRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.032, 10, 28),
      carvedStoneMat,
    );
    outerStoneRing.position.set(0, 5.26, 3.67);
    const roundel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.055, 28), slateMat);
    roundel.rotation.x = Math.PI / 2;
    roundel.position.set(0, 5.26, 3.67);
    const brassRing = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.016, 8, 24), mats.brassMat);
    brassRing.position.set(0, 5.26, 3.705);
    const brassBoss = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 10), mats.brassMat);
    brassBoss.scale.set(1, 1, 0.6);
    brassBoss.position.set(0, 5.26, 3.71);
    spandrelG.add(outerStoneRing, roundel, brassRing, brassBoss);
    for (let p = 0; p < 8; p++) {
      const pa = (p / 8) * Math.PI * 2;
      const pet = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), mats.brassMat);
      pet.scale.set(0.6, 1.45, 0.4);
      pet.position.set(Math.cos(pa) * 0.095, 5.26 + Math.sin(pa) * 0.095, 3.706);
      pet.rotation.z = pa - Math.PI / 2;
      spandrelG.add(pet);
    }
    tower.add(spandrelG);
  }

  // ===========================================================================
  // TIER 3: Entablature with Brass Rosette Metopes, Scroll Modillions & Turned Balustrade
  // ===========================================================================
  const architrave = new THREE.Mesh(new THREE.BoxGeometry(7.76, 0.18, 7.76), carvedStoneMat);
  architrave.position.y = 5.78;

  const frieze = new THREE.Mesh(new THREE.BoxGeometry(7.88, 0.22, 7.88), slateMat);
  frieze.position.y = 5.98;

  const corniceDeck = new THREE.Mesh(new THREE.BoxGeometry(8.28, 0.2, 8.28), carvedStoneMat);
  corniceDeck.position.y = 6.19;
  corniceDeck.castShadow = true;
  corniceDeck.receiveShadow = true;
  tower.add(architrave, frieze, corniceDeck);

  // Brass Metope Rosettes on Slate Frieze + 13 Stepped Scroll Modillion Brackets per Side
  for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const trimG = new THREE.Group();
    trimG.rotation.y = ry;
    for (let i = -5; i <= 5; i++) {
      const metopeRing = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.014, 8, 24), mats.brassMat);
      metopeRing.position.set(i * 0.68, 5.98, 3.96);
      const metopeBoss = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), mats.brassMat);
      metopeBoss.scale.set(1, 1, 0.65);
      metopeBoss.position.set(i * 0.68, 5.98, 3.965);
      trimG.add(metopeRing, metopeBoss);
    }
    for (let i = -6; i <= 6; i++) {
      const modBase = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.20), carvedStoneMat);
      modBase.position.set(i * 0.6, 6.01, 4.00);
      const modCap = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.075, 0.27), carvedStoneMat);
      modCap.position.set(i * 0.6, 6.08, 4.035);
      trimG.add(modBase, modCap);
    }
    tower.add(trimG);
  }

  // Turned Limestone Balustrade Railing with Brass Finial Urns
  const balusterProfile = [
    new THREE.Vector2(0.09, 0.0),
    new THREE.Vector2(0.09, 0.08),
    new THREE.Vector2(0.055, 0.14),
    new THREE.Vector2(0.1, 0.26),
    new THREE.Vector2(0.05, 0.4),
    new THREE.Vector2(0.085, 0.48),
    new THREE.Vector2(0.085, 0.54),
  ];
  const balusterGeo = new THREE.LatheGeometry(balusterProfile, 20);
  balusterGeo.computeVertexNormals();

  for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const railG = new THREE.Group();
    railG.rotation.y = ry;

    const botRail = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.1, 0.26), slateMat);
    botRail.position.set(0, 6.34, 3.74);
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.11, 0.3), carvedStoneMat);
    topRail.position.set(0, 6.92, 3.74);
    railG.add(botRail, topRail);

    for (const px of [-2.35, 0, 2.35]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.68, 0.34), carvedStoneMat);
      pier.position.set(px, 6.63, 3.74);
      const urn = new THREE.Mesh(new THREE.SphereGeometry(0.095, 18, 12), mats.brassMat);
      urn.position.set(px, 7.06, 3.74);
      railG.add(pier, urn);
    }
    for (const bx of [-1.85, -1.35, -0.85, -0.42, 0.42, 0.85, 1.35, 1.85]) {
      const bal = new THREE.Mesh(balusterGeo, carvedStoneMat);
      bal.position.set(bx, 6.38, 3.74);
      railG.add(bal);
    }
    tower.add(railG);
  }

  // 4 Grand Corner Chhatri Cupolas with Smooth Carved Columns, Brass Neck Rings, Chhajja & Copper Domes
  for (const cx of [-3.22, 3.22]) {
    for (const cz of [-3.22, 3.22]) {
      const ch = new THREE.Group();
      ch.position.set(cx, 6.29, cz);

      const mPlinth = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.22, 1.44), stoneMat);
      mPlinth.position.y = 0.11;
      const mStep = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.1, 1.26), slateMat);
      mStep.position.y = 0.27;
      ch.add(mPlinth, mStep);

      for (const px of [-0.44, 0.44]) {
        for (const pz of [-0.44, 0.44]) {
          const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.22), carvedStoneMat);
          pBase.position.set(px, 0.36, pz);
          const pTorus = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.016, 8, 20), carvedStoneMat);
          pTorus.rotation.x = Math.PI / 2;
          pTorus.position.set(px, 0.42, pz);
          const pCol = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.092, 0.94, 20), carvedStoneMat);
          pCol.position.set(px, 0.90, pz);
          pCol.castShadow = true;
          const pBrassNeck = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.013, 8, 20), mats.brassMat);
          pBrassNeck.rotation.x = Math.PI / 2;
          pBrassNeck.position.set(px, 1.35, pz);
          const pCap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.24), carvedStoneMat);
          pCap.position.set(px, 1.44, pz);
          ch.add(pBase, pTorus, pCol, pBrassNeck, pCap);
        }
      }

      const chhajja = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 1.12, 0.14, 4), carvedStoneMat);
      chhajja.rotation.y = Math.PI / 4;
      chhajja.position.y = 1.56;
      const chhajjaTrim = new THREE.Mesh(new THREE.CylinderGeometry(1.13, 1.15, 0.04, 4), slateMat);
      chhajjaTrim.rotation.y = Math.PI / 4;
      chhajjaTrim.position.y = 1.5;
      ch.add(chhajja, chhajjaTrim);

      const chDome = buildIndoSaracenicDome(0.65, 0.78, 12, copperMat, mats.brassMat, carvedStoneMat, slateMat);
      chDome.position.y = 1.62;
      ch.add(chDome);

      tower.add(ch);
    }
  }

  // ===========================================================================
  // TIER 4: Claret-Brick Tower Shaft, 20-Course Corner Quoins & Lancet Bays
  // ===========================================================================
  const shaftCollar = new THREE.Mesh(new THREE.BoxGeometry(4.68, 0.42, 4.68), stoneMat);
  shaftCollar.position.y = 6.48;
  const shaftSlate = new THREE.Mesh(new THREE.BoxGeometry(4.56, 0.12, 4.56), slateMat);
  shaftSlate.position.y = 6.75;

  const shaft = new THREE.Mesh(new THREE.BoxGeometry(4.14, 6.14, 4.14), brickMat);
  shaft.position.y = 9.58;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  tower.add(shaftCollar, shaftSlate, shaft);

  for (const bandY of [7.72, 11.32]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(4.38, 0.16, 4.38), stoneMat);
    band.position.y = bandY;
    band.castShadow = true;
    tower.add(band);
  }

  // 20 Tight Courses of Alternating Long-and-Short Beveled Limestone Corner Quoins
  const quoinH = 0.27;
  for (let row = 0; row < 20; row++) {
    const qy = 6.90 + row * (quoinH + 0.022);
    const longAlongX = row % 2 === 0;
    const wx = longAlongX ? 0.62 : 0.38;
    const wz = longAlongX ? 0.38 : 0.62;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const quoin = new THREE.Mesh(new THREE.BoxGeometry(wx, quoinH, wz), stoneMat);
        quoin.position.set(sx * (2.11 - wx * 0.34), qy, sz * (2.11 - wz * 0.34));
        quoin.castShadow = true;
        tower.add(quoin);
      }
    }
  }

  // 4 Ornate Gothic-Saracenic Lancet Window Bays + Flanking Spirelets + Heritage Cartouches
  for (const [wx, wz, ry] of [
    [0, 2.09, 0],
    [0, -2.09, Math.PI],
    [-2.09, 0, -Math.PI / 2],
    [2.09, 0, Math.PI / 2],
  ] as Array<[number, number, number]>) {
    const lBay = new THREE.Group();
    lBay.position.set(wx, 9.52, wz);
    lBay.rotation.y = ry;

    const lSill = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.16, 0.28), stoneMat);
    lSill.position.set(0, -1.66, 0.08);
    lBay.add(lSill);
    for (const bx of [-0.56, 0.56]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.2), stoneMat);
      b.position.set(bx, -1.84, 0.05);
      lBay.add(b);
    }

    for (const jx of [-0.66, 0.66]) {
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.16, 0.18), stoneMat);
      jamb.position.set(jx, -0.04, 0.03);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 2.38, 12), carvedStoneMat);
      col.position.set(jx * 0.8, -0.35, 0.08);
      // Flanking miniature spirelet finials above jambs
      const miniSpire = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.42, 8), carvedStoneMat);
      miniSpire.position.set(jx, 1.74, 0.05);
      lBay.add(jamb, col, miniSpire);
    }

    const archHeader = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.14, 10, 22, Math.PI), carvedStoneMat);
    archHeader.position.set(0, 0.96, 0.04);
    const lKeystone = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.24), stoneMat);
    lKeystone.position.set(0, 1.66, 0.08);
    lBay.add(archHeader, lKeystone);

    const lGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 2.95), mats.windowBayMat);
    lGlass.position.z = 0.02;
    const vMull = new THREE.Mesh(new THREE.BoxGeometry(0.055, 2.95, 0.05), mats.wroughtIronMat);
    vMull.position.z = 0.045;
    lBay.add(lGlass, vMull);
    for (const ty of [-0.72, 0.08, 0.85]) {
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.05, 0.05), mats.wroughtIronMat);
      hBar.position.set(0, ty, 0.045);
      lBay.add(hBar);
    }
    const roseRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.025, 8, 20), mats.brassMat);
    roseRing.position.set(0, 1.15, 0.055);
    lBay.add(roseRing);

    // Sculpted Research Tower Brass Cartouche below window
    const medBack = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.07, 20), slateMat);
    medBack.rotation.x = Math.PI / 2;
    medBack.position.set(0, -2.36, 0.03);
    const medBrass = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.038, 8, 20), mats.brassMat);
    medBrass.position.set(0, -2.36, 0.075);
    const medCenter = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), mats.brassMat);
    medCenter.position.set(0, -2.36, 0.085);
    medCenter.scale.set(1, 1, 0.45);
    lBay.add(medBack, medBrass, medCenter);

    tower.add(lBay);
  }

  // ===========================================================================
  // TIER 5: Machicolation Corbel Clock Stage, Corner Spirelets & 4 Breguet Clocks
  // ===========================================================================
  const clockCorbelShelf = new THREE.Mesh(new THREE.BoxGeometry(4.86, 0.24, 4.86), stoneMat);
  clockCorbelShelf.position.y = 12.72;
  clockCorbelShelf.castShadow = true;

  const clockHousing = new THREE.Mesh(new THREE.BoxGeometry(4.68, 2.5, 4.68), stoneMat);
  clockHousing.position.y = 14.08;
  clockHousing.castShadow = true;
  clockHousing.receiveShadow = true;

  const clockUpperFrieze = new THREE.Mesh(new THREE.BoxGeometry(4.92, 0.18, 4.92), slateMat);
  clockUpperFrieze.position.y = 15.33;

  const clockCrownCornice = new THREE.Mesh(new THREE.BoxGeometry(5.22, 0.24, 5.22), stoneMat);
  clockCrownCornice.position.y = 15.53;
  clockCrownCornice.castShadow = true;
  tower.add(clockCorbelShelf, clockHousing, clockUpperFrieze, clockCrownCornice);

  // Corner octagonal engaged piers + 4 carved limestone corner spirelet pinnacles
  for (const sx of [-2.26, 2.26]) {
    for (const sz of [-2.26, 2.26]) {
      const cPilaster = new THREE.Mesh(new THREE.BoxGeometry(0.48, 2.54, 0.48), stoneMat);
      cPilaster.position.set(sx, 14.08, sz);
      tower.add(cPilaster);

      const pinBase = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.24, 0.44), stoneMat);
      pinBase.position.set(sx * 1.03, 15.77, sz * 1.03);
      const pinShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.42, 8), slateMat);
      pinShaft.position.set(sx * 1.03, 16.08, sz * 1.03);
      const pinSpire = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.46, 8), mats.brassMat);
      pinSpire.position.set(sx * 1.03, 16.50, sz * 1.03);
      tower.add(pinBase, pinShaft, pinSpire);
    }
  }

  for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const corbelRow = new THREE.Group();
    corbelRow.rotation.y = ry;
    for (let i = -4; i <= 4; i++) {
      const lowerCorb = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.28, 0.28), stoneMat);
      lowerCorb.position.set(i * 0.5, 12.49, 2.27);
      const upperDentil = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.22), stoneMat);
      upperDentil.position.set(i * 0.55, 15.36, 2.51);
      corbelRow.add(lowerCorb, upperDentil);
    }
    tower.add(corbelRow);
  }

  const clockHandRig: Array<{ hourPivot: THREE.Group; minutePivot: THREE.Group }> = [];
  for (const [dx, dz, ry] of [
    [0, 2.36, 0],
    [0, -2.36, Math.PI],
    [-2.36, 0, -Math.PI / 2],
    [2.36, 0, Math.PI / 2],
  ] as Array<[number, number, number]>) {
    const clockG = new THREE.Group();
    clockG.position.set(dx, 14.08, dz);
    clockG.rotation.y = ry;

    const outerFrame = new THREE.Mesh(new THREE.BoxGeometry(2.44, 2.44, 0.1), slateMat);
    outerFrame.position.z = 0.02;
    clockG.add(outerFrame);

    // Flanking engaged miniature colonnettes on clock frame
    for (const cx of [-1.14, 1.14]) {
      const miniCol = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.24, 12), carvedStoneMat);
      miniCol.position.set(cx, 0, 0.09);
      clockG.add(miniCol);
    }

    for (const rx of [-0.94, 0.94]) {
      for (const rz of [-0.94, 0.94]) {
        const stud = new THREE.Mesh(new THREE.OctahedronGeometry(0.088, 0), mats.brassMat);
        stud.position.set(rx, rz, 0.09);
        stud.scale.set(1, 1, 0.45);
        clockG.add(stud);
      }
    }

    const stoneBezel = new THREE.Mesh(new THREE.TorusGeometry(1.07, 0.075, 10, 36), carvedStoneMat);
    stoneBezel.position.z = 0.085;
    const brassOuterBezel = new THREE.Mesh(new THREE.TorusGeometry(0.99, 0.055, 10, 36), mats.brassMat);
    brassOuterBezel.position.z = 0.115;

    for (let h = 0; h < 12; h++) {
      const a = (h / 12) * Math.PI * 2;
      const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), mats.brassMat);
      rivet.position.set(Math.sin(a) * 0.99, Math.cos(a) * 0.99, 0.16);
      clockG.add(rivet);
    }

    const dial = new THREE.Mesh(new THREE.CircleGeometry(0.96, 36), porcelainClockMat);
    dial.position.z = 0.1;

    const hourPivot = new THREE.Group();
    hourPivot.userData.noMerge = true;
    hourPivot.position.z = 0.125;
    const hourStem = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.48, 0.022), mats.wroughtIronMat);
    hourStem.position.y = 0.21;
    const hourTip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 4), mats.brassMat);
    hourTip.rotation.y = Math.PI / 4;
    hourTip.position.y = 0.49;
    hourPivot.add(hourStem, hourTip);
    hourPivot.rotation.z = 0.92;

    const minutePivot = new THREE.Group();
    minutePivot.userData.noMerge = true;
    minutePivot.position.z = 0.148;
    const minStem = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.72, 0.02), mats.wroughtIronMat);
    minStem.position.y = 0.32;
    const minTip = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 4), mats.brassMat);
    minTip.rotation.y = Math.PI / 4;
    minTip.position.y = 0.72;
    minutePivot.add(minStem, minTip);
    minutePivot.rotation.z = -1.04;

    const centerBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.045, 16), mats.brassMat);
    centerBoss.rotation.x = Math.PI / 2;
    centerBoss.position.z = 0.156;

    const crystalGlass = new THREE.Mesh(new THREE.CircleGeometry(0.95, 32), mats.cleanGlassMat);
    crystalGlass.position.z = 0.178;

    clockG.add(stoneBezel, brassOuterBezel, dial, hourPivot, minutePivot, centerBoss, crystalGlass);
    tower.add(clockG);
    clockHandRig.push({ hourPivot, minutePivot });
  }

  // ===========================================================================
  // TIER 6: Pierced Arched Octagonal Belfry Drum with Bell & 16-Ribbed Cupola
  // ===========================================================================
  const drumBasePlinth = new THREE.Mesh(new THREE.CylinderGeometry(2.16, 2.28, 0.22, 8), stoneMat);
  drumBasePlinth.rotation.y = Math.PI / 8;
  drumBasePlinth.position.y = 15.76;
  tower.add(drumBasePlinth);

  const lanternCore = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.48, 0.88, 24), mats.warmLampMat);
  lanternCore.position.y = 16.30;
  tower.add(lanternCore);
  attachVirtualBeaconLight(tower, 0, 16.30, 0, {
    color: 0xffb85c,
    distance: 32,
    decay: 1.45,
    intensityScale: 2.85,
    warmFlicker: true,
    flickerAmp: 0.03,
  });

  // Suspended bronze chime bell hanging inside belfry core
  const bellCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.32, 16), mats.brassMat);
  bellCrown.position.y = 16.39;
  const bellLip = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.14, 16), mats.brassMat);
  bellLip.position.y = 16.17;
  tower.add(bellCrown, bellLip);

  const drumRadius = 1.95;
  for (let i = 0; i < 8; i++) {
    const faceAng = (i / 8) * Math.PI * 2;
    const pierAng = faceAng + Math.PI / 8;

    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.0, 0.28), stoneMat);
    pier.position.set(Math.sin(pierAng) * drumRadius, 16.32, Math.cos(pierAng) * drumRadius);
    pier.rotation.y = pierAng;
    pier.castShadow = true;
    tower.add(pier);

    const faceBay = new THREE.Group();
    faceBay.position.set(Math.sin(faceAng) * (drumRadius - 0.12), 16.32, Math.cos(faceAng) * (drumRadius - 0.12));
    faceBay.rotation.y = faceAng;

    const archTop = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.085, 8, 18, Math.PI), carvedStoneMat);
    archTop.position.set(0, 0.08, 0.02);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.12, 0.2), slateMat);
    sill.position.y = -0.42;
    faceBay.add(archTop, sill);

    for (let l = 0; l < 4; l++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.04, 0.12), mats.wroughtIronMat);
      slat.position.set(0, -0.26 + l * 0.15, 0.02);
      slat.rotation.x = 0.42;
      faceBay.add(slat);
    }
    tower.add(faceBay);
  }

  const mainCupola = buildIndoSaracenicDome(1.94, 1.88, 16, copperMat, mats.brassMat, carvedStoneMat, slateMat);
  mainCupola.position.y = 16.80;
  tower.add(mainCupola);

  // ===========================================================================
  // APEX CROWN: Hovering 3D Illuminated Open Book of Research & Education (y = 20.49)
  // ===========================================================================
  const bookRoot = buildHoveringEducationBook(textures, mats, 20.49);
  tower.add(bookRoot);
  animatedNodes.push(bookRoot);

  // ===========================================================================
  // INTERACTIVE RESEARCH HAND-SIGN STONE PEDESTAL (SW Approach)
  // ===========================================================================
  const { pedestal, hitTarget } = buildResearchHandStonePedestal(textures, mats, stoneMat, slateMat);
  tower.add(pedestal);
  const holoObj = pedestal.children.find((c) => typeof c.userData?.onEnvironmentUpdate === 'function');
  if (holoObj) animatedNodes.push(holoObj);

  const clockDriver = new THREE.Group();
  clockDriver.name = 'VitClockTowerHandsDriver';
  clockDriver.userData.noMerge = true;
  clockDriver.userData.noSpin = true;
  clockDriver.userData.nonCollidable = true;
  clockDriver.userData.onEnvironmentUpdate = (env: { elapsed: number }) => {
    const minAngle = -1.04 - env.elapsed * 0.06;
    const hrAngle = 0.92 - env.elapsed * 0.005;
    for (const rig of clockHandRig) {
      rig.minutePivot.rotation.z = minAngle;
      rig.hourPivot.rotation.z = hrAngle;
    }
  };
  tower.add(clockDriver);
  animatedNodes.push(clockDriver);

  return { root: tower, animatedNodes, researchHandStoneHitTarget: hitTarget };
}
