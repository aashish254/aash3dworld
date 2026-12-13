import * as THREE from 'three';
import { makeHeadlessSafeCanvas as makeCanvas } from './canvasCraft';
import { mulberry32 } from './mathCraft';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { ProceduralTextureSet } from './proceduralTextures';
import type { PortfolioCampusMaterials } from './portfolioCampusTextures';
import { attachVirtualBeaconLight } from './heritageLanternCraft';

function addStrutBetween(
  parent: THREE.Object3D,
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  rTop: number,
  rBot: number,
  mat: THREE.Material,
  radialSegments = 8,
  castShadow = true,
): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(rTop, rBot, len, radialSegments);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.addVectors(p1, p2).multiplyScalar(0.5);
  if (len > 1e-5) {
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  }
  mesh.castShadow = castShadow;
  mesh.receiveShadow = false;
  parent.add(mesh);
  return mesh;
}

function createObeliskMaterials(textures: ProceduralTextureSet) {
  const graniteTex = getCachedTexture('career-obelisk-granite-tex-v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = mulberry32(9101);
    ctx.fillStyle = '#d3d8e0';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 360; i++) {
      const v = Math.floor(194 + rand() * 32);
      ctx.fillStyle = `rgba(${v}, ${v + 2}, ${v + 5}, 0.14)`;
      ctx.beginPath();
      ctx.arc(rand() * 512, rand() * 512, 3 + rand() * 7, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 6500; i++) {
      const pick = rand();
      const v = pick < 0.4 ? Math.floor(70 + rand() * 35) : Math.floor(220 + rand() * 30);
      ctx.fillStyle = `rgba(${v}, ${v + 1}, ${v + 2}, 0.28)`;
      ctx.fillRect(rand() * 512, rand() * 512, 1.5, 1.5);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const darkBasaltTex = getCachedTexture('career-obelisk-basalt-tex-v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = mulberry32(9102);
    ctx.fillStyle = '#242a34';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5800; i++) {
      const v = rand() > 0.5 ? Math.floor(54 + rand() * 24) : Math.floor(14 + rand() * 14);
      ctx.fillStyle = `rgba(${v}, ${v + 2}, ${v + 6}, 0.34)`;
      ctx.fillRect(rand() * 512, rand() * 512, 1.8, 1.8);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const shaftCladTex = getCachedTexture('career-obelisk-shaft-clad-v1', () => {
    const [c, ctx] = makeCanvas(512, 1024);
    const rand = mulberry32(9103);
    const grad = ctx.createLinearGradient(0, 0, 0, 1024);
    grad.addColorStop(0, '#131924');
    grad.addColorStop(0.5, '#1b2434');
    grad.addColorStop(1, '#101620');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 1024);

    // Architectural ashlar metallic panel joints & bronze hairline trim ticks
    ctx.strokeStyle = 'rgba(8, 12, 18, 0.72)';
    ctx.lineWidth = 3;
    for (let y = 64; y < 1024; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
      ctx.fillStyle = 'rgba(217, 168, 78, 0.22)';
      ctx.fillRect(0, y + 2, 512, 2);
    }
    for (let x = 64; x < 512; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 1024);
      ctx.stroke();
    }
    for (let i = 0; i < 4200; i++) {
      const v = Math.floor(30 + rand() * 44);
      ctx.fillStyle = `rgba(${v}, ${v + 6}, ${v + 16}, 0.16)`;
      ctx.fillRect(rand() * 512, rand() * 1024, 1.5, 4);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const stoneBumpTex = getCachedTexture('career-obelisk-bump-v1', () => {
    const [c, ctx] = makeCanvas(256, 256);
    const rand = mulberry32(9104);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4200; i++) {
      const v = Math.floor(96 + rand() * 64);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(rand() * 256, rand() * 256, 2, 2);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.needsUpdate = true;
    return t;
  });

  const graniteTierMat = getCachedMaterial(textures, 'career-obelisk-granite-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      map: graniteTex,
      bumpMap: stoneBumpTex,
      bumpScale: 0.02,
      roughness: 0.74,
      metalness: 0.08,
    }),
  );

  const darkBasaltMat = getCachedMaterial(textures, 'career-obelisk-basalt-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      map: darkBasaltTex,
      bumpMap: stoneBumpTex,
      bumpScale: 0.022,
      roughness: 0.68,
      metalness: 0.16,
    }),
  );

  const shaftCladMat = getCachedMaterial(textures, 'career-obelisk-shaft-clad-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      map: shaftCladTex,
      bumpMap: stoneBumpTex,
      bumpScale: 0.014,
      roughness: 0.34,
      metalness: 0.72,
    }),
  );

  const brushedBronzeMat = getCachedMaterial(textures, 'career-obelisk-bronze-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0xd9a84e,
      roughness: 0.24,
      metalness: 0.90,
      emissive: new THREE.Color(0x4a3309),
      emissiveIntensity: 0.18,
    }),
  );

  const darkSteelMat = getCachedMaterial(textures, 'career-obelisk-steel-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0x26303d,
      roughness: 0.42,
      metalness: 0.80,
    }),
  );

  const compassDialMat = getCachedMaterial(textures, 'career-obelisk-compass-dial-mat-v1', () => {
    const tex = getCachedTexture('career-obelisk-compass-dial-tex-v1', () => {
      const size = 1024;
      const cx = size / 2;
      const cy = size / 2;
      const [c, ctx] = makeCanvas(size, size);

      const bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, 500);
      bg.addColorStop(0, '#0c1b30');
      bg.addColorStop(0.6, '#091423');
      bg.addColorStop(1, '#141b24');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      // Concentric calibrated rings in visible outer annulus (r = 350..492 outside dadoSocket)
      const rings: Array<[number, string, number]> = [
        [494, '#d9a84e', 6],
        [466, '#38bdf8', 3],
        [416, 'rgba(217, 168, 78, 0.75)', 3],
        [360, 'rgba(56, 189, 248, 0.52)', 2.5],
      ];
      for (const [r, col, lw] of rings) {
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 72 degree graduation ticks around outer ring
      for (let d = 0; d < 360; d += 5) {
        const rad = (d * Math.PI) / 180;
        const major = d % 45 === 0;
        const med = d % 15 === 0;
        const rIn = major ? 426 : med ? 442 : 452;
        const rOut = 464;
        ctx.strokeStyle = major ? '#fde68a' : med ? '#38bdf8' : 'rgba(148, 163, 184, 0.55)';
        ctx.lineWidth = major ? 4 : med ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(rad) * rIn, cy + Math.sin(rad) * rIn);
        ctx.lineTo(cx + Math.cos(rad) * rOut, cy + Math.sin(rad) * rOut);
        ctx.stroke();
      }

      // 8-point sculpted mariner compass star rays radiating into exposed annulus
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2 - Math.PI / 2;
        const rTip = p % 2 === 0 ? 454 : 412;
        const rBase = 320;
        const halfSpread = 0.085;

        ctx.fillStyle = p % 2 === 0 ? '#d9a84e' : '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * rTip, cy + Math.sin(a) * rTip);
        ctx.lineTo(cx + Math.cos(a + halfSpread) * rBase, cy + Math.sin(a + halfSpread) * rBase);
        ctx.lineTo(cx, cy);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = p % 2 === 0 ? '#785719' : '#0e7490';
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * rTip, cy + Math.sin(a) * rTip);
        ctx.lineTo(cx + Math.cos(a - halfSpread) * rBase, cy + Math.sin(a - halfSpread) * rBase);
        ctx.lineTo(cx, cy);
        ctx.closePath();
        ctx.fill();
      }

      // Cardinal direction glyphs clearly visible on exposed azimuth rim
      ctx.font = 'bold 34px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const cardinals: Array<[string, number, string]> = [
        ['N', -Math.PI / 2, '#fde68a'],
        ['E', 0, '#7dd3fc'],
        ['S', Math.PI / 2, '#7dd3fc'],
        ['W', Math.PI, '#7dd3fc'],
      ];
      for (const [label, ang, col] of cardinals) {
        ctx.fillStyle = col;
        ctx.fillText(label, cx + Math.cos(ang) * 478, cy + Math.sin(ang) * 478);
      }

      // Ring typography along exposed south rim arc
      ctx.font = 'bold 17px monospace';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText('27.7172° N · 85.3240° E', cx, cy + 392);

      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
      return t;
    });
    return new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.32,
      metalness: 0.42,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
  });

  const telemetrySlotMat = getCachedMaterial(textures, 'career-obelisk-telemetry-slot-mat-v1', () => {
    const tex = getCachedTexture('career-obelisk-telemetry-slot-tex-v1', () => {
      const [c, ctx] = makeCanvas(128, 512);
      const grad = ctx.createLinearGradient(0, 0, 0, 512);
      grad.addColorStop(0, '#081826');
      grad.addColorStop(0.5, '#0c2740');
      grad.addColorStop(1, '#081826');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 512);

      ctx.strokeStyle = '#d9a84e';
      ctx.lineWidth = 4;
      ctx.strokeRect(8, 8, 112, 496);

      ctx.fillStyle = '#38bdf8';
      for (let y = 34; y < 480; y += 26) {
        const wBar = y % 52 === 8 ? 72 : 48;
        ctx.fillRect((128 - wBar) / 2, y, wBar, 6);
      }
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
      return t;
    });
    return new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.24,
      metalness: 0.3,
      emissive: new THREE.Color(0x0c4a6e),
      emissiveIntensity: 0.65,
    });
  });

  const makeMilestonePlaqueMat = (
    id: string,
    eyebrow: string,
    title: string,
    subtitle: string,
  ): THREE.MeshStandardMaterial =>
    getCachedMaterial(textures, `career-obelisk-plaque-mat-${id}-v1`, () => {
      const tex = getCachedTexture(`career-obelisk-plaque-tex-${id}-v1`, () => {
        const w = 512;
        const h = 256;
        const [c, ctx] = makeCanvas(w, h);
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#0c1b30');
        grad.addColorStop(1, '#07111e');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#d9a84e';
        ctx.lineWidth = 6;
        ctx.strokeRect(10, 10, w - 20, h - 20);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.strokeRect(20, 20, w - 40, h - 40);

        ctx.textAlign = 'center';
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 20px monospace';
        ctx.fillText(eyebrow, w / 2, 68, 444);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 34px Georgia, serif';
        ctx.fillText(title, w / 2, 134, 444);
        ctx.fillStyle = '#fde68a';
        ctx.font = '21px sans-serif';
        ctx.fillText(subtitle, w / 2, 194, 444);

        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        t.needsUpdate = true;
        return t;
      });
      return new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.34,
        metalness: 0.22,
        emissive: new THREE.Color(0x091628),
        emissiveIntensity: 0.32,
      });
    });

  return {
    graniteTierMat,
    darkBasaltMat,
    shaftCladMat,
    brushedBronzeMat,
    darkSteelMat,
    compassDialMat,
    telemetrySlotMat,
    makeMilestonePlaqueMat,
  };
}

/**
 * Builds an ultra-detailed, multi-material Career Timeline Compass & Astrolabe Monumental Obelisk.
 * Grounded cleanly at y = 0.1 within the r = 3.30m plaza collider with zero intersecting geometry.
 */
export function buildCareerCompassObelisk(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
): { group: THREE.Group; animatedNodes: THREE.Object3D[] } {
  const obMats = createObeliskMaterials(textures);
  const obelisk = new THREE.Group();
  obelisk.position.y = 0.1;

  const animatedNodes: THREE.Object3D[] = [];

  // ---------------------------------------------------------------------------
  // 1. MULTI-TIERED STEPPED GRANITE & BASALT COMPASS TERRACE (r <= 3.26m)
  // ---------------------------------------------------------------------------
  const step1 = new THREE.Mesh(
    new THREE.CylinderGeometry(3.22, 3.26, 0.18, 16),
    obMats.darkBasaltMat,
  );
  step1.position.y = 0.09;
  step1.castShadow = true;
  step1.receiveShadow = true;

  const step2 = new THREE.Mesh(
    new THREE.CylinderGeometry(2.78, 2.86, 0.20, 16),
    obMats.graniteTierMat,
  );
  step2.position.y = 0.28;
  step2.castShadow = true;
  step2.receiveShadow = true;

  const step2BrassRim = new THREE.Mesh(
    new THREE.TorusGeometry(2.80, 0.024, 10, 48),
    obMats.brushedBronzeMat,
  );
  step2BrassRim.rotation.x = Math.PI / 2;
  step2BrassRim.position.y = 0.382;

  const step3 = new THREE.Mesh(
    new THREE.CylinderGeometry(2.26, 2.34, 0.20, 16),
    obMats.darkBasaltMat,
  );
  step3.position.y = 0.48;
  step3.castShadow = true;
  step3.receiveShadow = true;

  // Radial bronze inlay ribs across terrace landing
  for (let ri = 0; ri < 16; ri++) {
    const ang = (ri / 16) * Math.PI * 2;
    addStrutBetween(
      obelisk,
      new THREE.Vector3(Math.cos(ang) * 2.34, 0.385, Math.sin(ang) * 2.34),
      new THREE.Vector3(Math.cos(ang) * 2.78, 0.385, Math.sin(ang) * 2.78),
      0.016,
      0.016,
      obMats.brushedBronzeMat,
      6,
      false,
    );
  }

  // Engraved 1024px Azimuth Compass Rose Medallion seated cleanly above step3
  const dialDisc = new THREE.Mesh(
    new THREE.CircleGeometry(2.20, 64),
    obMats.compassDialMat,
  );
  dialDisc.rotation.x = -Math.PI / 2;
  dialDisc.position.y = 0.592;
  dialDisc.receiveShadow = true;

  const dialBezel = new THREE.Mesh(
    new THREE.TorusGeometry(2.20, 0.032, 10, 64),
    obMats.brushedBronzeMat,
  );
  dialBezel.rotation.x = Math.PI / 2;
  dialBezel.position.y = 0.592;

  obelisk.add(step1, step2, step2BrassRim, step3, dialDisc, dialBezel);

  // ---------------------------------------------------------------------------
  // 2. 8 PERIMETER LANTERN BOLLARDS + 4 QUADRANT GUARD BALUSTRADES
  // ---------------------------------------------------------------------------
  const hollowBollardProfile = [
    new THREE.Vector2(0.056, 0.004),
    new THREE.Vector2(0.056, -0.002),
    new THREE.Vector2(0.084, -0.012),
    new THREE.Vector2(0.084, -0.006),
    new THREE.Vector2(0.056, 0.004),
  ];
  const hollowBollardLouverGeo = new THREE.LatheGeometry(hollowBollardProfile, 24);

  const bollardR = 3.06;
  const bollardAngles: number[] = [];
  for (let bi = 0; bi < 8; bi++) {
    const ba = (bi / 8) * Math.PI * 2 + Math.PI / 8;
    bollardAngles.push(ba);
    const bx = Math.cos(ba) * bollardR;
    const bz = Math.sin(ba) * bollardR;

    const bol = new THREE.Group();
    bol.position.set(bx, 0.18, bz);

    const bPlinth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.098, 0.115, 0.06, 16),
      obMats.darkSteelMat,
    );
    bPlinth.position.y = 0.03;
    const bShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.082, 0.52, 16),
      obMats.darkBasaltMat,
    );
    bShaft.position.y = 0.32;
    bShaft.castShadow = true;
    const bCollar = new THREE.Mesh(
      new THREE.TorusGeometry(0.072, 0.009, 8, 20),
      obMats.brushedBronzeMat,
    );
    bCollar.rotation.x = Math.PI / 2;
    bCollar.position.y = 0.58;

    // Non-colliding frosted lantern core inside hollow louver rings & outer bronze rods
    const bCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.14, 16),
      mats.warmLampMat,
    );
    bCore.position.y = 0.66;
    const bCoreDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      mats.warmLampMat,
    );
    bCoreDome.position.y = 0.73;
    bol.add(bPlinth, bShaft, bCollar, bCore, bCoreDome);

    for (let li = 0; li < 3; li++) {
      const lRing = new THREE.Mesh(hollowBollardLouverGeo, obMats.darkSteelMat);
      lRing.position.y = 0.625 + li * 0.044;
      bol.add(lRing);
    }
    for (let ri = 0; ri < 3; ri++) {
      const ra = (ri / 3) * Math.PI * 2;
      const rod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.006, 0.006, 0.21, 6),
        obMats.brushedBronzeMat,
      );
      rod.position.set(Math.cos(ra) * 0.082, 0.685, Math.sin(ra) * 0.082);
      bol.add(rod);
    }
    const bCapBrim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.086, 0.104, 0.022, 20),
      obMats.darkSteelMat,
    );
    bCapBrim.position.y = 0.798;
    const bCap = new THREE.Mesh(
      new THREE.ConeGeometry(0.090, 0.065, 20),
      obMats.darkSteelMat,
    );
    bCap.position.y = 0.84;
    const bFinial = new THREE.Mesh(
      new THREE.SphereGeometry(0.016, 8, 8),
      obMats.brushedBronzeMat,
    );
    bFinial.position.y = 0.875;
    bol.add(bCapBrim, bCap, bFinial);

    obelisk.add(bol);
  }

  // 4 Quadrant Curved Bronze & Steel Balustrades (leaving N/E/S/W lectern approaches open!)
  for (let qi = 0; qi < 4; qi++) {
    const idxA = qi * 2;
    const idxB = qi * 2 + 1;
    const a1 = bollardAngles[idxA];
    const a2 = bollardAngles[idxB];
    const p1 = new THREE.Vector3(Math.cos(a1) * bollardR, 0.70, Math.sin(a1) * bollardR);
    const p2 = new THREE.Vector3(Math.cos(a2) * bollardR, 0.70, Math.sin(a2) * bollardR);
    for (const ry of [0.36, 0.64]) {
      addStrutBetween(
        obelisk,
        new THREE.Vector3(p1.x, ry, p1.z),
        new THREE.Vector3(p2.x, ry, p2.z),
        0.018,
        0.018,
        ry > 0.5 ? obMats.brushedBronzeMat : obMats.darkSteelMat,
        8,
        false,
      );
    }
    for (let si = 1; si <= 3; si++) {
      const f = si / 4;
      const sx = THREE.MathUtils.lerp(p1.x, p2.x, f);
      const sz = THREE.MathUtils.lerp(p1.z, p2.z, f);
      const spindle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.018, 0.46, 6),
        obMats.darkSteelMat,
      );
      spindle.position.set(sx, 0.41, sz);
      obelisk.add(spindle);
    }
  }

  // ---------------------------------------------------------------------------
  // 3. 4 CARDINAL BRASS-FRAMED CAREER MILESTONE LECTERNS (N, E, S, W)
  // ---------------------------------------------------------------------------
  const milestones: Array<[number, string, string, string, string]> = [
    [0, 'north', 'EPOCH I · 2022–2024', 'Foundations & CS', 'Kathmandu · Algorithms & Systems Core'],
    [Math.PI / 2, 'east', 'EPOCH II · MAY–JUN 2025', 'Nepal Telecom', 'Chhauni · FTTH/ODN & Microwave Relay'],
    [Math.PI, 'south', 'EPOCH III · 2022–2026', 'VIT Vellore', 'B.Tech CSE · Research & Patents'],
    [-Math.PI / 2, 'west', 'EPOCH IV · JUL 2026–NOW', 'Nova Software', 'Full-Time Software Developer'],
  ];
  for (const [az, id, eyebrow, title, subtitle] of milestones) {
    const lect = new THREE.Group();
    const lr = 2.52;
    lect.position.set(Math.sin(az) * lr, 0.38, Math.cos(az) * lr);
    lect.rotation.y = az;

    const lFoot = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.08, 0.30),
      obMats.darkBasaltMat,
    );
    lFoot.position.y = 0.04;
    const lPost = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.64, 0.16),
      obMats.graniteTierMat,
    );
    lPost.position.y = 0.40;
    lPost.castShadow = true;

    const head = new THREE.Group();
    head.position.set(0, 0.74, 0.04);
    head.rotation.x = -0.72;
    const pBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 0.52, 0.06),
      obMats.darkSteelMat,
    );
    const pRim = new THREE.Mesh(
      new THREE.BoxGeometry(0.90, 0.46, 0.03),
      obMats.brushedBronzeMat,
    );
    pRim.position.z = 0.025;
    const pFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.84, 0.42),
      obMats.makeMilestonePlaqueMat(id, eyebrow, title, subtitle),
    );
    pFace.position.z = 0.043;
    head.add(pBack, pRim, pFace);
    lect.add(lFoot, lPost, head);
    obelisk.add(lect);
  }

  // ---------------------------------------------------------------------------
  // 4. SCULPTED PEDESTAL DADO, 4 FLYING BUTTRESSES & RECESSED TELEMETRY NICHES
  // ---------------------------------------------------------------------------
  const dadoSocketProfile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(1.56, 0.0),
    new THREE.Vector2(1.56, 0.12),
    new THREE.Vector2(1.44, 0.18),
    new THREE.Vector2(1.44, 0.28),
    new THREE.Vector2(1.36, 0.38),
    new THREE.Vector2(1.34, 0.46),
    new THREE.Vector2(0.001, 0.46),
  ];
  const dadoSocket = new THREE.Mesh(
    new THREE.LatheGeometry(dadoSocketProfile, 8),
    obMats.graniteTierMat,
  );
  dadoSocket.rotation.y = Math.PI / 8;
  dadoSocket.position.y = 0.58;
  dadoSocket.castShadow = true;
  dadoSocket.receiveShadow = true;

  const dadoCore = new THREE.Mesh(
    new THREE.CylinderGeometry(1.24, 1.38, 1.58, 8),
    obMats.darkBasaltMat,
  );
  dadoCore.rotation.y = Math.PI / 8;
  dadoCore.position.y = 1.83;
  dadoCore.castShadow = true;
  dadoCore.receiveShadow = true;

  // Overhanging Stepped Dado Entablature Cornice + 16 Dentil Brackets
  const dadoCorniceLow = new THREE.Mesh(
    new THREE.CylinderGeometry(1.48, 1.28, 0.14, 8),
    obMats.graniteTierMat,
  );
  dadoCorniceLow.rotation.y = Math.PI / 8;
  dadoCorniceLow.position.y = 2.66;
  const dadoCorniceBrass = new THREE.Mesh(
    new THREE.CylinderGeometry(1.52, 1.48, 0.06, 8),
    obMats.brushedBronzeMat,
  );
  dadoCorniceBrass.rotation.y = Math.PI / 8;
  dadoCorniceBrass.position.y = 2.76;
  const dadoCorniceTop = new THREE.Mesh(
    new THREE.CylinderGeometry(1.16, 1.44, 0.12, 8),
    obMats.darkBasaltMat,
  );
  dadoCorniceTop.rotation.y = Math.PI / 8;
  dadoCorniceTop.position.y = 2.85;
  obelisk.add(dadoSocket, dadoCore, dadoCorniceLow, dadoCorniceBrass, dadoCorniceTop);

  // 4 Stepped Diagonal Flying-Buttress Pylons on NE, SE, SW, NW Corners
  const buttressShape = new THREE.Shape();
  buttressShape.moveTo(0, 0);
  buttressShape.lineTo(0.68, 0);
  buttressShape.lineTo(0.68, 0.24);
  buttressShape.lineTo(0.50, 0.56);
  buttressShape.lineTo(0.46, 1.28);
  buttressShape.lineTo(0.24, 1.94);
  buttressShape.lineTo(0, 1.94);
  buttressShape.closePath();
  const buttressGeo = new THREE.ExtrudeGeometry(buttressShape, {
    depth: 0.26,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.024,
    bevelSegments: 3,
  });
  buttressGeo.translate(0, 0, -0.13);

  for (let bi = 0; bi < 4; bi++) {
    const ba = (bi / 4) * Math.PI * 2 + Math.PI / 4;
    const bGroup = new THREE.Group();
    bGroup.rotation.y = ba;
    const fin = new THREE.Mesh(buttressGeo, obMats.graniteTierMat);
    fin.position.set(0.92, 0.62, 0);
    fin.castShadow = true;
    const finSpine = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 1.48, 0.095),
      obMats.brushedBronzeMat,
    );
    finSpine.position.set(1.32, 1.56, 0);
    finSpine.rotation.z = 0.22;
    const finCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 10, 8),
      obMats.brushedBronzeMat,
    );
    finCap.position.set(1.18, 2.58, 0);
    bGroup.add(fin, finSpine, finCap);
    obelisk.add(bGroup);
  }

  // 4 Recessed Illuminated Dado Alcove Panels on N, E, S, W Faces
  for (let fi = 0; fi < 4; fi++) {
    const fa = (fi / 4) * Math.PI * 2;
    const faceG = new THREE.Group();
    faceG.rotation.y = fa;

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 1.18, 0.08),
      obMats.darkSteelMat,
    );
    frame.position.set(0, 1.82, 1.24);
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 1.10, 0.04),
      obMats.brushedBronzeMat,
    );
    trim.position.set(0, 1.82, 1.27);
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(0.64, 0.98),
      obMats.telemetrySlotMat,
    );
    panel.position.set(0, 1.82, 1.294);
    faceG.add(frame, trim, panel);

    for (const mx of [-0.18, 0.18]) {
      const bar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.015, 0.015, 0.98, 6),
        obMats.brushedBronzeMat,
      );
      bar.position.set(mx, 1.82, 1.31);
      faceG.add(bar);
    }
    obelisk.add(faceG);
  }

  // ---------------------------------------------------------------------------
  // 5. TAPERED FLUTED ARCHITECTURAL SHAFT + BRONZE EXOSKELETON + CROSS-ARMS
  // ---------------------------------------------------------------------------
  const shaftBotY = 2.91;
  const shaftTopY = 8.38;
  const shaftH = shaftTopY - shaftBotY;
  const shaftBotR = 0.94;
  const shaftTopR = 0.52;

  const shaftCore = new THREE.Mesh(
    new THREE.CylinderGeometry(shaftTopR, shaftBotR, shaftH, 8, 8),
    obMats.shaftCladMat,
  );
  shaftCore.rotation.y = Math.PI / 8;
  shaftCore.position.y = (shaftBotY + shaftTopY) * 0.5;
  shaftCore.castShadow = true;
  shaftCore.receiveShadow = true;
  obelisk.add(shaftCore);

  // 8 Full-Height Vertical Brushed-Bronze Corner Arris Spine Ribs
  for (let vi = 0; vi < 8; vi++) {
    const va = (vi / 8) * Math.PI * 2 + Math.PI / 8;
    const pBot = new THREE.Vector3(
      Math.cos(va) * (shaftBotR + 0.025),
      shaftBotY,
      Math.sin(va) * (shaftBotR + 0.025),
    );
    const pTop = new THREE.Vector3(
      Math.cos(va) * (shaftTopR + 0.022),
      shaftTopY,
      Math.sin(va) * (shaftTopR + 0.022),
    );
    addStrutBetween(obelisk, pBot, pTop, 0.032, 0.048, obMats.brushedBronzeMat, 6, true);
  }

  // 3 Tiered Bronze & Cyan-Glow Structural Collar Bands along Shaft
  for (const frac of [0.26, 0.56, 0.84]) {
    const cy = THREE.MathUtils.lerp(shaftBotY, shaftTopY, frac);
    const cr = THREE.MathUtils.lerp(shaftBotR, shaftTopR, frac);

    const clampBand = new THREE.Mesh(
      new THREE.CylinderGeometry(cr + 0.075, cr + 0.085, 0.16, 8),
      obMats.darkSteelMat,
    );
    clampBand.rotation.y = Math.PI / 8;
    clampBand.position.y = cy;

    const cyanRing = new THREE.Mesh(
      new THREE.TorusGeometry(cr + 0.072, 0.022, 8, 32),
      mats.cyanAccentMat,
    );
    cyanRing.rotation.x = Math.PI / 2;
    cyanRing.position.y = cy;

    for (const dy of [-0.08, 0.08]) {
      const bLip = new THREE.Mesh(
        new THREE.TorusGeometry(cr + 0.068, 0.015, 6, 32),
        obMats.brushedBronzeMat,
      );
      bLip.rotation.x = Math.PI / 2;
      bLip.position.y = cy + dy;
      obelisk.add(bLip);
    }
    obelisk.add(clampBand, cyanRing);
  }

  // 4 Cardinal Vertical Glowing Data Channels along N/E/S/W Faces
  const apothemBot = shaftBotR * Math.cos(Math.PI / 8);
  const apothemTop = shaftTopR * Math.cos(Math.PI / 8);
  const tiltAngle = Math.atan2(apothemBot - apothemTop, shaftH);
  const faceSlopeLen = Math.hypot(shaftH, apothemBot - apothemTop);
  for (let fi = 0; fi < 4; fi++) {
    const fa = (fi / 4) * Math.PI * 2;
    const chG = new THREE.Group();
    chG.rotation.y = fa;

    const railGroup = new THREE.Group();
    railGroup.position.set(0, (shaftBotY + shaftTopY) * 0.5, (apothemBot + apothemTop) * 0.5);
    railGroup.rotation.x = -tiltAngle;

    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, faceSlopeLen - 0.18, 0.04),
      obMats.darkSteelMat,
    );
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, faceSlopeLen - 0.24, 0.05),
      mats.cyanAccentMat,
    );
    railGroup.add(housing, strip);
    chG.add(railGroup);
    obelisk.add(chG);
  }

  // Mid-Tower Cardinal Bronze Compass Pointer Arms (y = 5.98m)
  const armBaseY = THREE.MathUtils.lerp(shaftBotY, shaftTopY, 0.56);
  const armInnerR = THREE.MathUtils.lerp(shaftBotR, shaftTopR, 0.56);
  for (let ai = 0; ai < 4; ai++) {
    const aa = (ai / 4) * Math.PI * 2;
    const pInner = new THREE.Vector3(Math.sin(aa) * armInnerR, armBaseY, Math.cos(aa) * armInnerR);
    const pTip = new THREE.Vector3(Math.sin(aa) * 1.46, armBaseY + 0.14, Math.cos(aa) * 1.46);
    const pBrace = new THREE.Vector3(
      Math.sin(aa) * (armInnerR + 0.08),
      armBaseY - 0.88,
      Math.cos(aa) * (armInnerR + 0.08),
    );
    addStrutBetween(obelisk, pInner, pTip, 0.026, 0.044, obMats.brushedBronzeMat, 8, true);
    addStrutBetween(
      obelisk,
      pBrace,
      new THREE.Vector3(Math.sin(aa) * 1.24, armBaseY + 0.10, Math.cos(aa) * 1.24),
      0.018,
      0.022,
      obMats.darkSteelMat,
      6,
      false,
    );

    const vaneCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.068, 0.24, 6),
      obMats.brushedBronzeMat,
    );
    vaneCone.position.copy(pTip).add(new THREE.Vector3(Math.sin(aa) * 0.10, 0.01, Math.cos(aa) * 0.10));
    vaneCone.rotation.order = 'YXZ';
    vaneCone.rotation.y = aa;
    vaneCone.rotation.x = Math.PI / 2;

    const sightGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.065, 0),
      mats.cyanAccentMat,
    );
    sightGem.position.set(Math.sin(aa) * 1.18, armBaseY + 0.24, Math.cos(aa) * 1.18);
    obelisk.add(vaneCone, sightGem);
  }

  // ---------------------------------------------------------------------------
  // 6. CAPITAL DRUM, FACETED PYRAMIDION & NON-COLLIDING GYROSCOPIC ASTROLABE
  // ---------------------------------------------------------------------------
  const capLow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.56, 0.18, 8),
    obMats.graniteTierMat,
  );
  capLow.rotation.y = Math.PI / 8;
  capLow.position.y = 8.47;

  const capGlow = new THREE.Mesh(
    new THREE.TorusGeometry(0.74, 0.028, 8, 32),
    mats.cyanAccentMat,
  );
  capGlow.rotation.x = Math.PI / 2;
  capGlow.position.y = 8.59;

  const capTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.86, 0.78, 0.16, 8),
    obMats.darkSteelMat,
  );
  capTop.rotation.y = Math.PI / 8;
  capTop.position.y = 8.70;

  const capGoldDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.66, 0.84, 0.12, 8),
    obMats.brushedBronzeMat,
  );
  capGoldDeck.rotation.y = Math.PI / 8;
  capGoldDeck.position.y = 8.84;

  // 8 Cantilevered Bronze Corbel Brackets beneath Capital Crown
  for (let ci = 0; ci < 8; ci++) {
    const ca = (ci / 8) * Math.PI * 2 + Math.PI / 8;
    addStrutBetween(
      obelisk,
      new THREE.Vector3(Math.cos(ca) * 0.52, 8.20, Math.sin(ca) * 0.52),
      new THREE.Vector3(Math.cos(ca) * 0.80, 8.68, Math.sin(ca) * 0.80),
      0.024,
      0.024,
      obMats.brushedBronzeMat,
      6,
      false,
    );
  }
  obelisk.add(capLow, capGlow, capTop, capGoldDeck);

  // Stepped Faceted Brushed-Gold Pyramidion Capstone (y = 8.90 .. 10.92m, max r = 0.54m)
  const pyrBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.62, 0.12, 8),
    obMats.darkBasaltMat,
  );
  pyrBase.rotation.y = Math.PI / 8;
  pyrBase.position.y = 8.96;

  const pyrCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.54, 1.46, 8),
    obMats.brushedBronzeMat,
  );
  pyrCone.rotation.y = Math.PI / 8;
  pyrCone.position.y = 9.75;
  pyrCone.castShadow = true;

  const pyrBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.35, 0.022, 8, 32),
    mats.cyanAccentMat,
  );
  pyrBand.rotation.x = Math.PI / 2;
  pyrBand.position.y = 9.54;

  for (let pi = 0; pi < 8; pi++) {
    const pa = (pi / 8) * Math.PI * 2 + Math.PI / 8;
    addStrutBetween(
      obelisk,
      new THREE.Vector3(Math.cos(pa) * 0.54, 9.02, Math.sin(pa) * 0.54),
      new THREE.Vector3(0, 10.48, 0),
      0.014,
      0.024,
      obMats.darkSteelMat,
      6,
      false,
    );
  }

  // Summit Spire Mast above Pyramidion Tip (y = 10.48 .. 11.08m, safely inside innerGimbal y_top = 11.206m)
  const apexCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.12, 0.10, 12),
    obMats.darkSteelMat,
  );
  apexCollar.position.y = 10.48;
  const apexSpire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.052, 0.54, 10),
    obMats.brushedBronzeMat,
  );
  apexSpire.position.y = 10.80;
  obelisk.add(pyrBase, pyrCone, pyrBand, apexCollar, apexSpire);

  // Outer Fixed Horizon Meridian Ring & 4 Swept L-Cradle Struts (r = 1.58m, y_base = 8.16m -> strictly OUTSIDE gimbal sweep sphere!)
  const meridianCenterY = 10.24;
  const horizonRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.58, 0.044, 10, 48),
    obMats.brushedBronzeMat,
  );
  horizonRing.rotation.x = Math.PI / 2;
  horizonRing.position.y = meridianCenterY;
  obelisk.add(horizonRing);

  for (let mi = 0; mi < 4; mi++) {
    const ma = (mi / 4) * Math.PI * 2 + Math.PI / 4;
    const pShaftMount = new THREE.Vector3(Math.cos(ma) * 0.56, 8.16, Math.sin(ma) * 0.56);
    const pElbow = new THREE.Vector3(Math.cos(ma) * 1.58, 8.16, Math.sin(ma) * 1.58);
    const pTop = new THREE.Vector3(Math.cos(ma) * 1.58, meridianCenterY, Math.sin(ma) * 1.58);
    addStrutBetween(obelisk, pShaftMount, pElbow, 0.028, 0.032, obMats.darkSteelMat, 8, true);
    addStrutBetween(obelisk, pElbow, pTop, 0.026, 0.028, obMats.darkSteelMat, 8, true);
    const elbowJoint = new THREE.Mesh(
      new THREE.SphereGeometry(0.058, 10, 8),
      obMats.brushedBronzeMat,
    );
    elbowJoint.position.copy(pElbow);
    const node = new THREE.Mesh(
      new THREE.SphereGeometry(0.072, 12, 10),
      obMats.brushedBronzeMat,
    );
    node.position.copy(pTop);
    obelisk.add(elbowJoint, node);
  }

  // Kinetic Nested Gyroscopic Astrolabe Rings (r = 1.24m & 1.00m -> zero collision at all tilt angles!)
  const outerGimbal = new THREE.Group();
  outerGimbal.position.y = meridianCenterY;
  outerGimbal.userData.noMerge = true;
  const outerRingMesh = new THREE.Mesh(
    new THREE.TorusGeometry(1.24, 0.038, 10, 48),
    obMats.brushedBronzeMat,
  );
  const outerCyanBand = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.018, 8, 48),
    mats.cyanAccentMat,
  );
  outerGimbal.add(outerRingMesh, outerCyanBand);
  for (let ni = 0; ni < 4; ni++) {
    const na = (ni / 4) * Math.PI * 2;
    const pin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.030, 0.030, 0.14, 8),
      obMats.darkSteelMat,
    );
    pin.position.set(Math.cos(na) * 1.24, Math.sin(na) * 1.24, 0);
    pin.rotation.z = na + Math.PI / 2;
    outerGimbal.add(pin);
  }
  outerGimbal.userData.onFlickerUpdate = (elapsed: number) => {
    outerGimbal.rotation.y = elapsed * 0.42;
    outerGimbal.rotation.x = Math.PI / 3 + Math.sin(elapsed * 0.35) * 0.16;
  };
  obelisk.add(outerGimbal);
  animatedNodes.push(outerGimbal);

  const innerGimbal = new THREE.Group();
  innerGimbal.position.y = meridianCenterY;
  innerGimbal.userData.noMerge = true;
  const innerRingMesh = new THREE.Mesh(
    new THREE.TorusGeometry(1.00, 0.034, 10, 40),
    mats.cyanAccentMat,
  );
  const innerCollarMesh = new THREE.Mesh(
    new THREE.TorusGeometry(0.96, 0.014, 8, 40),
    obMats.brushedBronzeMat,
  );
  innerGimbal.add(innerRingMesh, innerCollarMesh);
  innerGimbal.userData.onFlickerUpdate = (elapsed: number) => {
    innerGimbal.rotation.y = -elapsed * 0.58;
    innerGimbal.rotation.z = Math.PI / 5 + Math.cos(elapsed * 0.48) * 0.22;
  };
  obelisk.add(innerGimbal);
  animatedNodes.push(innerGimbal);

  // Floating/Spinning North-Star Summit Prism cleanly above Astrolabe Sweep Sphere (y = 11.86m)
  const summitStar = new THREE.Group();
  summitStar.position.y = 11.86;
  summitStar.userData.noMerge = true;
  const starCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    mats.cyanAccentMat,
  );
  const starCage = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.22, 0),
    new THREE.MeshBasicMaterial({ color: 0xfde68a, wireframe: true }),
  );
  summitStar.add(starCore, starCage);
  summitStar.userData.onFlickerUpdate = (elapsed: number) => {
    summitStar.rotation.y = elapsed * 0.9;
    summitStar.position.y = 11.86 + Math.sin(elapsed * 1.8) * 0.03;
  };
  obelisk.add(summitStar);
  animatedNodes.push(summitStar);

  // Subtle virtual monument glow accents (adds 0 THREE.PointLight instances)
  attachVirtualBeaconLight(obelisk, 0, 9.65, 0, {
    color: 0x38bdf8,
    distance: 18,
    decay: 1.5,
    intensityScale: 1.25,
    warmFlicker: false,
  });
  attachVirtualBeaconLight(obelisk, 0, 1.9, 0, {
    color: 0xf5c451,
    distance: 12,
    decay: 1.6,
    intensityScale: 1.05,
    warmFlicker: false,
  });

  return { group: obelisk, animatedNodes };
}
