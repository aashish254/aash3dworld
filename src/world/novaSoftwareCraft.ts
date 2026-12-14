import * as THREE from 'three';
import { makeHeadlessSafeCanvas as makeCanvas } from './canvasCraft';
import { mulberry32 } from './mathCraft';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { ProceduralTextureSet } from './proceduralTextures';
import type { PortfolioCampusMaterials } from './portfolioCampusTextures';
import { attachVirtualBeaconLight } from './heritageLanternCraft';
import {
  addGroundedLeafyShrub,
  getBotanicalMaterialBundle,
} from './botanicalCraft';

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

/**
 * Draws the official Nova Software Company Pvt. Ltd. ("NS") emblem centered at (cx, cy)
 * inside a crimson square tile of side `size` onto a 2D Canvas context.
 */
export function drawNovaSoftwareLogo2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  bgColor = '#dc1e1e',
): void {
  const x0 = cx - size * 0.5;
  const y0 = cy - size * 0.5;
  const px = (u: number) => x0 + u * size;
  const py = (v: number) => y0 + (1 - v) * size;

  ctx.save();

  ctx.fillStyle = bgColor;
  ctx.fillRect(x0, y0, size, size);

  // White bold geometric 'N' wedge
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(px(0.13), py(0.12));
  ctx.lineTo(px(0.39), py(0.12));
  ctx.lineTo(px(0.39), py(0.27));
  ctx.lineTo(px(0.54), py(0.12));
  ctx.lineTo(px(0.79), py(0.12));
  ctx.lineTo(px(0.22), py(0.68));
  ctx.lineTo(px(0.22), py(0.22));
  ctx.closePath();
  ctx.fill();

  // Upper-right white corner triangle wedge
  ctx.beginPath();
  ctx.moveTo(px(0.66), py(0.67));
  ctx.lineTo(px(0.79), py(0.67));
  ctx.lineTo(px(0.79), py(0.54));
  ctx.closePath();
  ctx.fill();

  // Black calligraphic sweeping 'S' flame ribbon
  ctx.fillStyle = '#0a0b0e';
  ctx.beginPath();
  ctx.moveTo(px(0.43), py(0.97));
  ctx.bezierCurveTo(px(0.31), py(0.85), px(0.33), py(0.68), px(0.44), py(0.56));
  ctx.bezierCurveTo(px(0.58), py(0.42), px(0.77), py(0.28), px(0.79), py(0.12));
  ctx.bezierCurveTo(px(0.90), py(0.24), px(0.88), py(0.40), px(0.77), py(0.48));
  ctx.bezierCurveTo(px(0.66), py(0.57), px(0.43), py(0.72), px(0.43), py(0.97));
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function createNovaMaterials(textures: ProceduralTextureSet) {
  const basaltTex = getCachedTexture('nova-atelier-basalt-tex-v3', () => {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = mulberry32(8401);
    ctx.fillStyle = '#1b2029';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 7200; i++) {
      const v = rand() > 0.45 ? Math.floor(44 + rand() * 26) : Math.floor(12 + rand() * 14);
      ctx.fillStyle = `rgba(${v}, ${v + 2}, ${v + 5}, 0.36)`;
      ctx.fillRect(rand() * 512, rand() * 512, 1.8, 1.8);
    }
    ctx.strokeStyle = 'rgba(7, 9, 14, 0.62)';
    ctx.lineWidth = 2;
    for (let g = 64; g < 512; g += 64) {
      ctx.beginPath();
      ctx.moveTo(0, g);
      ctx.lineTo(512, g);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, 512);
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

  const limestoneTex = getCachedTexture('nova-atelier-limestone-tex-v3', () => {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = mulberry32(8402);
    ctx.fillStyle = '#c8ced8';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 6500; i++) {
      const v = rand() > 0.4 ? Math.floor(204 + rand() * 32) : Math.floor(136 + rand() * 28);
      ctx.fillStyle = `rgba(${v}, ${v + 1}, ${v + 3}, 0.24)`;
      ctx.fillRect(rand() * 512, rand() * 512, 1.5, 1.5);
    }
    ctx.strokeStyle = 'rgba(105, 115, 130, 0.44)';
    ctx.lineWidth = 2.5;
    for (let y = 64; y < 512; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
      for (let x = y % 128 === 0 ? 0 : 64; x < 512; x += 128) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 64);
        ctx.stroke();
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

  const zincRoofTex = getCachedTexture('nova-atelier-zinc-roof-tex-v2', () => {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = mulberry32(8405);
    ctx.fillStyle = '#6b7480';
    ctx.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x += 32) {
      ctx.fillStyle = x % 64 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.09)';
      ctx.fillRect(x, 0, 3, 512);
    }
    for (let i = 0; i < 4200; i++) {
      const v = Math.floor(90 + rand() * 44);
      ctx.fillStyle = `rgba(${v}, ${v + 4}, ${v + 10}, 0.16)`;
      ctx.fillRect(rand() * 512, rand() * 512, 1.2, 4);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const hardwoodTex = getCachedTexture('nova-atelier-oak-tex-v2', () => {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = mulberry32(8406);
    ctx.fillStyle = '#845532';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 24) {
      const tone = Math.floor(-12 + rand() * 24);
      ctx.fillStyle = `rgb(${130 + tone}, ${84 + Math.floor(tone * 0.7)}, ${50 + Math.floor(tone * 0.4)})`;
      ctx.fillRect(0, y, 512, 22);
      ctx.fillStyle = 'rgba(32, 16, 6, 0.40)';
      ctx.fillRect(0, y + 22, 512, 2);
    }
    for (let i = 0; i < 2400; i++) {
      ctx.fillStyle = 'rgba(42, 22, 8, 0.14)';
      ctx.fillRect(rand() * 512, rand() * 512, 14 + rand() * 26, 1.2);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const stoneBumpTex = getCachedTexture('nova-atelier-bump-v3', () => {
    const [c, ctx] = makeCanvas(256, 256);
    const rand = mulberry32(8403);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3800; i++) {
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

  const darkBasaltMat = getCachedMaterial(textures, 'nova-atelier-basalt-mat-v3', () =>
    new THREE.MeshStandardMaterial({
      map: basaltTex,
      bumpMap: stoneBumpTex,
      bumpScale: 0.022,
      roughness: 0.74,
      metalness: 0.12,
    }),
  );

  const archLimestoneMat = getCachedMaterial(textures, 'nova-atelier-limestone-mat-v3', () =>
    new THREE.MeshStandardMaterial({
      map: limestoneTex,
      bumpMap: stoneBumpTex,
      bumpScale: 0.018,
      roughness: 0.70,
      metalness: 0.06,
    }),
  );

  const standingSeamZincMat = getCachedMaterial(textures, 'nova-atelier-zinc-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      map: zincRoofTex,
      roughness: 0.34,
      metalness: 0.76,
    }),
  );

  const brushedTitaniumMat = getCachedMaterial(textures, 'nova-atelier-titanium-mat-v3', () =>
    new THREE.MeshStandardMaterial({
      color: 0xb6c0cc,
      roughness: 0.25,
      metalness: 0.88,
    }),
  );

  const darkAnodizedSteelMat = getCachedMaterial(textures, 'nova-atelier-dark-steel-mat-v3', () =>
    new THREE.MeshStandardMaterial({
      color: 0x202733,
      roughness: 0.40,
      metalness: 0.80,
    }),
  );

  const galvanizedSteelMat = getCachedMaterial(textures, 'nova-atelier-galv-steel-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0x8f9aa8,
      roughness: 0.38,
      metalness: 0.78,
    }),
  );

  const warmBronzeMat = getCachedMaterial(textures, 'nova-atelier-bronze-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0xc89a4b,
      roughness: 0.28,
      metalness: 0.86,
    }),
  );

  const crimsonLacquerMat = getCachedMaterial(textures, 'nova-atelier-crimson-mat-v3', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xdc1e1e,
      roughness: 0.20,
      metalness: 0.22,
      clearcoat: 0.90,
      clearcoatRoughness: 0.14,
    }),
  );

  const logoWhiteCeramicMat = getCachedMaterial(textures, 'nova-atelier-logo-white-v3', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      roughness: 0.18,
      metalness: 0.06,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    }),
  );

  const logoPianoBlackMat = getCachedMaterial(textures, 'nova-atelier-logo-black-v3', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x090b10,
      roughness: 0.12,
      metalness: 0.42,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    }),
  );

  const walnutTimberMat = getCachedMaterial(textures, 'nova-atelier-walnut-mat-v3', () =>
    new THREE.MeshStandardMaterial({
      map: hardwoodTex,
      roughness: 0.54,
      metalness: 0.04,
    }),
  );

  const leatherSeatMat = getCachedMaterial(textures, 'nova-atelier-leather-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0x2a2421,
      roughness: 0.48,
      metalness: 0.08,
    }),
  );

  const acousticFeltMat = getCachedMaterial(textures, 'nova-atelier-acoustic-felt-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0x151921,
      roughness: 0.92,
      metalness: 0.02,
    }),
  );

  const rugWeaveMat = getCachedMaterial(textures, 'nova-atelier-rug-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0x263140,
      roughness: 0.88,
      metalness: 0.02,
    }),
  );

  const curtainGlassMat = getCachedMaterial(textures, 'nova-atelier-curtain-glass-v3', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x1a3b5e,
      roughness: 0.06,
      metalness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    }),
  );

  const warmSoffitStripMat = getCachedMaterial(textures, 'nova-atelier-warm-soffit-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0xffefc9,
      roughness: 0.22,
      metalness: 0.05,
      emissive: new THREE.Color(0xffcf84),
      emissiveIntensity: 0.82,
    }),
  );

  const subtleCrimsonAccentMat = getCachedMaterial(textures, 'nova-atelier-subtle-crimson-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0xc92024,
      roughness: 0.26,
      metalness: 0.28,
      emissive: new THREE.Color(0x7c0e12),
      emissiveIntensity: 0.36,
    }),
  );

  const copperPipeMat = getCachedMaterial(textures, 'nova-atelier-copper-pipe-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0xb87344,
      roughness: 0.28,
      metalness: 0.88,
    }),
  );

  const ideMonitorMat = getCachedMaterial(textures, 'nova-atelier-ide-monitor-v1', () => {
    const tex = getCachedTexture('nova-atelier-ide-monitor-tex-v1', () => {
      const [c, ctx] = makeCanvas(512, 256);
      ctx.fillStyle = '#0d1522';
      ctx.fillRect(0, 0, 512, 256);
      // Left explorer sidebar
      ctx.fillStyle = '#131d2f';
      ctx.fillRect(0, 0, 96, 256);
      // Top tab bar
      ctx.fillStyle = '#18243a';
      ctx.fillRect(96, 0, 416, 24);
      ctx.fillStyle = '#dc1e1e';
      ctx.fillRect(96, 22, 92, 2);
      // Syntax-highlighted code lines
      const colors = ['#7dd3fc', '#c084fc', '#4ade80', '#fde68a', '#f87171', '#94a3b8'];
      const rand = mulberry32(4411);
      for (let y = 40; y < 185; y += 13) {
        const indent = Math.floor(rand() * 4) * 14;
        let x = 110 + indent;
        const segs = 2 + Math.floor(rand() * 3);
        for (let s = 0; s < segs; s++) {
          const w = 18 + rand() * 54;
          ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
          ctx.fillRect(x, y, w, 6);
          x += w + 8;
        }
      }
      // Bottom integrated terminal split
      ctx.fillStyle = '#080e18';
      ctx.fillRect(96, 192, 416, 64);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(108, 204, 160, 5);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(108, 218, 210, 5);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(108, 232, 130, 5);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
      return t;
    });
    return new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.25,
      metalness: 0.12,
      emissive: new THREE.Color(0x163854),
      emissiveIntensity: 0.65,
    });
  });

  const kanbanBoardMat = getCachedMaterial(textures, 'nova-atelier-kanban-mat-v1', () => {
    const tex = getCachedTexture('nova-atelier-kanban-tex-v1', () => {
      const [c, ctx] = makeCanvas(512, 256);
      ctx.fillStyle = '#0f1b2d';
      ctx.fillRect(0, 0, 512, 256);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.strokeRect(6, 6, 500, 244);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 16px monospace';
      ctx.fillText('NOVA SPRINT BOARD · ARCHITECTURE & CI/CD', 22, 30);

      const cols = ['BACKLOG', 'IN DEV', 'REVIEW', 'PROD'];
      const colColors = ['#64748b', '#38bdf8', '#f59e0b', '#22c55e'];
      for (let i = 0; i < 4; i++) {
        const cx = 18 + i * 121;
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(cx, 46, 112, 194);
        ctx.fillStyle = colColors[i];
        ctx.fillRect(cx, 46, 112, 22);
        ctx.fillStyle = '#09111d';
        ctx.font = 'bold 12px monospace';
        ctx.fillText(cols[i], cx + 10, 61);
        for (let card = 0; card < 3; card++) {
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(cx + 8, 78 + card * 52, 96, 42);
          ctx.fillStyle = colColors[i];
          ctx.fillRect(cx + 8, 78 + card * 52, 4, 42);
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(cx + 18, 88 + card * 52, 68, 5);
          ctx.fillStyle = '#64748b';
          ctx.fillRect(cx + 18, 100 + card * 52, 48, 4);
        }
      }
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
      return t;
    });
    return new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.30,
      metalness: 0.14,
      emissive: new THREE.Color(0x0f2c44),
      emissiveIntensity: 0.55,
    });
  });

  const gaugeDialMat = getCachedMaterial(textures, 'nova-atelier-gauge-dial-v1', () => {
    const tex = getCachedTexture('nova-atelier-gauge-dial-tex-v1', () => {
      const [c, ctx] = makeCanvas(128, 128);
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(64, 64, 60, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 6;
      ctx.stroke();
      for (let a = -2.2; a <= 2.2; a += 0.35) {
        ctx.strokeStyle = a > 1.2 ? '#dc2626' : '#334155';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(64 + Math.sin(a) * 40, 64 - Math.cos(a) * 40);
        ctx.lineTo(64 + Math.sin(a) * 50, 64 - Math.cos(a) * 50);
        ctx.stroke();
      }
      ctx.strokeStyle = '#dc1e1e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(64, 64);
      ctx.lineTo(94, 42);
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(64, 64, 7, 0, Math.PI * 2);
      ctx.fill();
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
      return t;
    });
    return new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.25,
      metalness: 0.1,
    });
  });

  const crownFriezeMat = getCachedMaterial(textures, 'nova-atelier-crown-frieze-v3', () => {
    const tex = getCachedTexture('nova-atelier-crown-frieze-tex-v3', () => {
      const w = 1024;
      const h = 192;
      const [c, ctx] = makeCanvas(w, h);
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, '#0f1622');
      grad.addColorStop(0.5, '#172336');
      grad.addColorStop(1, '#0f1622');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = '#c89a4b';
      ctx.lineWidth = 4;
      ctx.strokeRect(8, 8, w - 16, h - 16);

      drawNovaSoftwareLogo2D(ctx, 108, h / 2, 126);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 46px Georgia, serif';
      ctx.fillText('NOVA SOFTWARE', 512, 86, 670);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 21px monospace';
      ctx.fillText('ENGINEERING ATELIER  ·  KATHMANDU', 512, 138, 670);

      drawNovaSoftwareLogo2D(ctx, w - 108, h / 2, 126);

      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
      return t;
    });
    return new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.34,
      metalness: 0.24,
      emissive: new THREE.Color(0x162238),
      emissiveIntensity: 0.26,
    });
  });

  const interiorServerRackMat = getCachedMaterial(textures, 'nova-atelier-server-rack-v3', () => {
    const tex = getCachedTexture('nova-atelier-server-rack-tex-v3', () => {
      const [c, ctx] = makeCanvas(512, 256);
      ctx.fillStyle = '#111a28';
      ctx.fillRect(0, 0, 512, 256);
      for (let rx = 18; rx < 492; rx += 58) {
        ctx.fillStyle = '#182436';
        ctx.fillRect(rx, 16, 48, 224);
        ctx.strokeStyle = '#334155';
        ctx.strokeRect(rx, 16, 48, 224);
        for (let ry = 28; ry < 224; ry += 14) {
          ctx.fillStyle = '#253349';
          ctx.fillRect(rx + 5, ry, 38, 9);
          ctx.fillStyle = ry % 42 === 28 ? '#38bdf8' : '#22c55e';
          ctx.fillRect(rx + 8, ry + 3, 4, 3);
        }
      }
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
      return t;
    });
    return new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.44,
      metalness: 0.38,
      emissive: new THREE.Color(0x0c2438),
      emissiveIntensity: 0.42,
    });
  });

  return {
    darkBasaltMat,
    archLimestoneMat,
    standingSeamZincMat,
    brushedTitaniumMat,
    darkAnodizedSteelMat,
    galvanizedSteelMat,
    warmBronzeMat,
    crimsonLacquerMat,
    logoWhiteCeramicMat,
    logoPianoBlackMat,
    walnutTimberMat,
    leatherSeatMat,
    acousticFeltMat,
    rugWeaveMat,
    curtainGlassMat,
    warmSoffitStripMat,
    subtleCrimsonAccentMat,
    copperPipeMat,
    ideMonitorMat,
    kanbanBoardMat,
    gaugeDialMat,
    crownFriezeMat,
    interiorServerRackMat,
  };
}

function makeChamferedDeckGeometry(
  width: number,
  depth: number,
  height: number,
  chamfer: number,
): THREE.ExtrudeGeometry {
  const hw = width * 0.5;
  const hd = depth * 0.5;
  const ch = Math.min(chamfer, hw * 0.45, hd * 0.45);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + ch, -hd);
  shape.lineTo(hw - ch, -hd);
  shape.lineTo(hw, -hd + ch);
  shape.lineTo(hw, hd - ch);
  shape.lineTo(hw - ch, hd);
  shape.lineTo(-hw + ch, hd);
  shape.lineTo(-hw, hd - ch);
  shape.lineTo(-hw, -hd + ch);
  shape.closePath();

  const bt = Math.min(0.022, height * 0.35);
  const innerDepth = Math.max(0.002, height - bt * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerDepth,
    bevelEnabled: true,
    bevelThickness: bt,
    bevelSize: Math.min(0.022, ch * 0.4),
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  // Normalize so geometry spans strictly y in [0, height] with zero bevel overhang
  geo.translate(0, bt, 0);
  return geo;
}

/**
 * Detailed multi-part engineering workstation desk + dual IDE monitors + keyboard + mug + task chair.
 * Front faces +X when `facingDir = 1` or -X when `facingDir = -1`.
 */
function buildDetailedWorkstation(
  nMats: ReturnType<typeof createNovaMaterials>,
  facingDir: 1 | -1,
): THREE.Group {
  const ws = new THREE.Group();

  // Cantilevered Walnut Desktop + Steel Under-Frame & Dual C-Legs
  const deskTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.66, 0.045, 1.08),
    nMats.walnutTimberMat,
  );
  deskTop.position.set(0, 0.72, 0);
  deskTop.castShadow = true;

  const cableTray = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.07, 0.88),
    nMats.darkAnodizedSteelMat,
  );
  cableTray.position.set(-0.18 * facingDir, 0.64, 0);
  ws.add(deskTop, cableTray);

  for (const lz of [-0.45, 0.45]) {
    const legCol = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.68, 0.06),
      nMats.darkAnodizedSteelMat,
    );
    legCol.position.set(-0.12 * facingDir, 0.35, lz);
    const footShoe = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.035, 0.08),
      nMats.brushedTitaniumMat,
    );
    footShoe.position.set(0, 0.0175, lz);
    ws.add(legCol, footShoe);
  }

  // Dual Articulated Widescreen Monitors with Real IDE Code Display
  const armPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.026, 0.34, 8),
    nMats.brushedTitaniumMat,
  );
  armPost.position.set(-0.22 * facingDir, 0.91, 0);
  ws.add(armPost);

  for (const [mz, yaw] of [
    [-0.24, 0.16 * facingDir],
    [0.24, -0.16 * facingDir],
  ]) {
    const monG = new THREE.Group();
    monG.position.set(-0.14 * facingDir, 1.00, mz);
    monG.rotation.y = yaw + (facingDir < 0 ? Math.PI : 0);

    const bezel = new THREE.Mesh(
      new THREE.BoxGeometry(0.028, 0.28, 0.44),
      nMats.darkAnodizedSteelMat,
    );
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.41, 0.25),
      nMats.ideMonitorMat,
    );
    screen.rotation.y = Math.PI / 2;
    screen.position.x = 0.016;
    monG.add(bezel, screen);
    ws.add(monG);
  }

  // Mechanical Keyboard, Mouse Pad, Coffee Mug & Desk Task Lamp
  const kbd = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.018, 0.34),
    nMats.darkAnodizedSteelMat,
  );
  kbd.position.set(0.10 * facingDir, 0.752, -0.02);
  const mouse = new THREE.Mesh(
    new THREE.BoxGeometry(0.085, 0.022, 0.055),
    nMats.brushedTitaniumMat,
  );
  mouse.position.set(0.10 * facingDir, 0.753, 0.23);
  const mug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.034, 0.030, 0.082, 10),
    nMats.crimsonLacquerMat,
  );
  mug.position.set(0.12 * facingDir, 0.785, -0.35);
  ws.add(kbd, mouse, mug);

  // Articulated Architect Desk Lamp
  const lampBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.058, 0.062, 0.02, 10),
    nMats.darkAnodizedSteelMat,
  );
  lampBase.position.set(-0.18 * facingDir, 0.752, 0.40);
  addStrutBetween(
    ws,
    new THREE.Vector3(-0.18 * facingDir, 0.76, 0.40),
    new THREE.Vector3(-0.08 * facingDir, 1.04, 0.34),
    0.011,
    0.013,
    nMats.brushedTitaniumMat,
    6,
    false,
  );
  const lampHead = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.022, 0.055),
    nMats.warmSoffitStripMat,
  );
  lampHead.position.set(-0.02 * facingDir, 1.04, 0.32);
  ws.add(lampBase, lampHead);

  // Ergonomic 5-Star Wheeled Task Chair tucked neatly at desk front
  const chair = new THREE.Group();
  chair.position.set(0.45 * facingDir, 0, 0);
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.36, 8),
    nMats.brushedTitaniumMat,
  );
  hub.position.y = 0.24;
  chair.add(hub);
  for (let wi = 0; wi < 5; wi++) {
    const wa = (wi / 5) * Math.PI * 2;
    addStrutBetween(
      chair,
      new THREE.Vector3(0, 0.08, 0),
      new THREE.Vector3(Math.cos(wa) * 0.24, 0.04, Math.sin(wa) * 0.24),
      0.016,
      0.016,
      nMats.darkAnodizedSteelMat,
      6,
      false,
    );
    const wheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 0.024, 8),
      nMats.darkAnodizedSteelMat,
    );
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(Math.cos(wa) * 0.24, 0.026, Math.sin(wa) * 0.24);
    chair.add(wheel);
  }
  const seatPan = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.065, 0.44),
    nMats.leatherSeatMat,
  );
  seatPan.position.y = 0.45;
  const backRest = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, 0.52, 0.38),
    nMats.leatherSeatMat,
  );
  backRest.position.set(0.19 * facingDir, 0.72, 0);
  backRest.rotation.z = -0.10 * facingDir;
  chair.add(seatPan, backRest);
  for (const az of [-0.24, 0.24]) {
    const armPad = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.032, 0.05),
      nMats.darkAnodizedSteelMat,
    );
    armPad.position.set(0.02 * facingDir, 0.62, az);
    const armPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 0.16, 6),
      nMats.brushedTitaniumMat,
    );
    armPost.position.set(0.02 * facingDir, 0.54, az);
    chair.add(armPad, armPost);
  }
  ws.add(chair);
  return ws;
}

/**
 * Multi-tier glass-front Server Rack Cabinet with individual 1U/2U blades & LED strips.
 */
function buildDetailedServerCabinet(
  nMats: ReturnType<typeof createNovaMaterials>,
  facingDir: 1 | -1,
): THREE.Group {
  const cab = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 1.24, 1.08),
    nMats.darkAnodizedSteelMat,
  );
  body.position.y = 0.62;
  const facePanel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.96, 1.12),
    nMats.interiorServerRackMat,
  );
  facePanel.rotation.y = facingDir > 0 ? Math.PI / 2 : -Math.PI / 2;
  facePanel.position.set(0.288 * facingDir, 0.62, 0);
  const bezelTrim = new THREE.Mesh(
    new THREE.BoxGeometry(0.024, 1.26, 1.12),
    nMats.brushedTitaniumMat,
  );
  bezelTrim.position.set(0.268 * facingDir, 0.62, 0);
  cab.add(body, facePanel, bezelTrim);
  return cab;
}

/**
 * Builds a high-craft architectural carved stone bench with cast steel C-frames,
 * chamfered walnut slats, and brushed titanium side armrests.
 */
function buildArchitecturalBench(
  nMats: ReturnType<typeof createNovaMaterials>,
): THREE.Group {
  const bench = new THREE.Group();

  // Longitudinal Steel Chassis Beam underneath Seat
  const spine = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.045, 0.08),
    nMats.darkAnodizedSteelMat,
  );
  spine.position.set(0, 0.34, 0);
  bench.add(spine);

  for (const lxOff of [-0.52, 0.52]) {
    // Machined Floor-Bolted Foot Flange + Anchor Bolts + Sculpted C-Frame Cast Leg
    const footPad = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.024, 0.44),
      nMats.brushedTitaniumMat,
    );
    footPad.position.set(lxOff, 0.012, 0);
    for (const fz of [-0.17, 0.17]) {
      const fBolt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.010, 0.010, 0.012, 6),
        nMats.warmBronzeMat,
      );
      fBolt.position.set(lxOff, 0.026, fz);
      bench.add(fBolt);
    }
    const vPostFront = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.36, 0.06),
      nMats.darkAnodizedSteelMat,
    );
    vPostFront.position.set(lxOff, 0.19, 0.16);
    const vPostBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.54, 0.06),
      nMats.darkAnodizedSteelMat,
    );
    vPostBack.position.set(lxOff, 0.28, -0.16);
    const seatRail = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.045, 0.40),
      nMats.darkAnodizedSteelMat,
    );
    seatRail.position.set(lxOff, 0.36, 0);
    const armRest = new THREE.Mesh(
      new THREE.BoxGeometry(0.065, 0.032, 0.38),
      nMats.brushedTitaniumMat,
    );
    armRest.position.set(lxOff, 0.56, -0.02);
    const armFrontSupport = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.19, 8),
      nMats.brushedTitaniumMat,
    );
    armFrontSupport.position.set(lxOff, 0.46, 0.14);
    bench.add(footPad, vPostFront, vPostBack, seatRail, armRest, armFrontSupport);
  }

  // 5 Spaced Chamfered Walnut Slats with Bronze Carriage Bolts
  for (let si = 0; si < 5; si++) {
    const sz = -0.16 + si * 0.08;
    const slat = new THREE.Mesh(
      new THREE.BoxGeometry(1.30, 0.036, 0.062),
      nMats.walnutTimberMat,
    );
    slat.position.set(0, 0.40, sz);
    slat.castShadow = true;
    bench.add(slat);
    for (const bx of [-0.52, 0.52]) {
      const bolt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.008, 0.008, 0.01, 6),
        nMats.warmBronzeMat,
      );
      bolt.position.set(bx, 0.422, sz);
      bench.add(bolt);
    }
  }
  return bench;
}

/**
 * Constructs a rich 3D multi-layer beveled relief of the official Nova Software "NS" logo
 * facing +Z, centered at (0, 0) in X/Y with back face at z = 0.
 */
function buildNova3DLogoRelief(
  size: number,
  nMats: ReturnType<typeof createNovaMaterials>,
): THREE.Group {
  const relief = new THREE.Group();
  const mapX = (u: number) => (u - 0.5) * size;
  const mapY = (v: number) => (v - 0.5) * size;

  const frameMesh = new THREE.Mesh(
    new THREE.BoxGeometry(size * 1.10, size * 1.10, 0.08),
    nMats.darkAnodizedSteelMat,
  );
  frameMesh.position.z = 0.04;
  frameMesh.castShadow = true;
  relief.add(frameMesh);

  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const bolt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.020, 0.020, 0.03, 6),
        nMats.brushedTitaniumMat,
      );
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(sx * size * 0.515, sy * size * 0.515, 0.085);
      relief.add(bolt);
    }
  }

  const plateShape = new THREE.Shape();
  const hs = size * 0.5;
  const r = size * 0.025;
  plateShape.moveTo(-hs + r, -hs);
  plateShape.lineTo(hs - r, -hs);
  plateShape.quadraticCurveTo(hs, -hs, hs, -hs + r);
  plateShape.lineTo(hs, hs - r);
  plateShape.quadraticCurveTo(hs, hs, hs - r, hs);
  plateShape.lineTo(-hs + r, hs);
  plateShape.quadraticCurveTo(-hs, hs, -hs, hs - r);
  plateShape.lineTo(-hs, -hs + r);
  plateShape.quadraticCurveTo(-hs, -hs, -hs + r, -hs);
  const plateGeo = new THREE.ExtrudeGeometry(plateShape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.010,
    bevelSegments: 2,
  });
  const plateMesh = new THREE.Mesh(plateGeo, nMats.crimsonLacquerMat);
  plateMesh.position.z = 0.065;
  relief.add(plateMesh);

  const nShape = new THREE.Shape();
  nShape.moveTo(mapX(0.13), mapY(0.12));
  nShape.lineTo(mapX(0.39), mapY(0.12));
  nShape.lineTo(mapX(0.39), mapY(0.27));
  nShape.lineTo(mapX(0.54), mapY(0.12));
  nShape.lineTo(mapX(0.79), mapY(0.12));
  nShape.lineTo(mapX(0.22), mapY(0.68));
  nShape.lineTo(mapX(0.22), mapY(0.22));
  nShape.closePath();
  const nMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(nShape, {
      depth: 0.045,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.007,
      bevelSegments: 2,
    }),
    nMats.logoWhiteCeramicMat,
  );
  nMesh.position.z = 0.130;
  nMesh.castShadow = true;

  const triShape = new THREE.Shape();
  triShape.moveTo(mapX(0.66), mapY(0.67));
  triShape.lineTo(mapX(0.79), mapY(0.67));
  triShape.lineTo(mapX(0.79), mapY(0.54));
  triShape.closePath();
  const triMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(triShape, {
      depth: 0.045,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.007,
      bevelSegments: 2,
    }),
    nMats.logoWhiteCeramicMat,
  );
  triMesh.position.z = 0.130;

  const sShape = new THREE.Shape();
  sShape.moveTo(mapX(0.43), mapY(0.97));
  sShape.bezierCurveTo(mapX(0.31), mapY(0.85), mapX(0.33), mapY(0.68), mapX(0.44), mapY(0.56));
  sShape.bezierCurveTo(mapX(0.58), mapY(0.42), mapX(0.77), mapY(0.28), mapX(0.79), mapY(0.12));
  sShape.bezierCurveTo(mapX(0.90), mapY(0.24), mapX(0.88), mapY(0.40), mapX(0.77), mapY(0.48));
  sShape.bezierCurveTo(mapX(0.66), mapY(0.57), mapX(0.43), mapY(0.72), mapX(0.43), mapY(0.97));
  sShape.closePath();
  const sMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(sShape, {
      depth: 0.052,
      bevelEnabled: true,
      bevelThickness: 0.010,
      bevelSize: 0.007,
      bevelSegments: 2,
    }),
    nMats.logoPianoBlackMat,
  );
  sMesh.position.z = 0.136;
  sMesh.castShadow = true;

  relief.add(nMesh, triMesh, sMesh);
  return relief;
}

/**
 * Builds an articulated glazed & louvered studio wing gallery on side (-1 = West, +1 = East)
 * with strictly offset mullions vs spandrels (ZERO coplanar Z-fighting) and dense two-story
 * office workstations, ergonomic chairs, mezzanine glass guardrails, server cabinets, and Kanban boards!
 */
function buildStudioGalleryWing(
  side: -1 | 1,
  nMats: ReturnType<typeof createNovaMaterials>,
  mats: PortfolioCampusMaterials,
  botMats: ReturnType<typeof getBotanicalMaterialBundle>,
): THREE.Group {
  const wing = new THREE.Group();

  const xIn = 2.05 * side;
  const xOut = 5.10 * side;
  const xCenter = (xIn + xOut) * 0.5;
  const spanX = Math.abs(xOut - xIn); // 3.05m
  const zBack = -3.05;
  const zFront = 1.48;
  const zCenter = (zBack + zFront) * 0.5; // -0.785
  const spanZ = zFront - zBack; // 4.53m

  // Structural Under-Pier Core & Concrete Pedestal Pads
  const underPier = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 0.58, 3.35),
    nMats.darkBasaltMat,
  );
  underPier.position.set(2.85 * side, 0.93, zCenter);
  underPier.castShadow = true;
  wing.add(underPier);

  // Cantilevered Steel V-Strut Columns with Baseplate Shoes under Outer Overhang
  for (const vz of [-2.35, -0.78, 0.85]) {
    const pFoot = new THREE.Vector3(3.32 * side, 0.64, vz);
    const pOuter = new THREE.Vector3(4.82 * side, 1.20, vz);
    const pInner = new THREE.Vector3(2.82 * side, 1.20, vz);
    addStrutBetween(wing, pFoot, pOuter, 0.055, 0.072, nMats.brushedTitaniumMat, 8, true);
    addStrutBetween(wing, pFoot, pInner, 0.048, 0.065, nMats.darkAnodizedSteelMat, 8, false);
    const baseShoe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.19, 0.07, 10),
      nMats.darkAnodizedSteelMat,
    );
    baseShoe.position.set(pFoot.x, 0.675, vz);
    wing.add(baseShoe);
  }

  // Cantilevered Floor Deck (y = 1.18 .. 1.38) + Hardwood Interior Floor
  const floorSlab = new THREE.Mesh(
    new THREE.BoxGeometry(spanX, 0.20, spanZ),
    nMats.archLimestoneMat,
  );
  floorSlab.position.set(xCenter, 1.28, zCenter);
  floorSlab.castShadow = true;
  floorSlab.receiveShadow = true;

  const woodDeck = new THREE.Mesh(
    new THREE.BoxGeometry(spanX - 0.18, 0.05, spanZ - 0.18),
    nMats.walnutTimberMat,
  );
  woodDeck.position.set(xCenter, 1.40, zCenter);

  // 2nd-Floor Mezzanine Slab (y = 2.74) with Walnut Flooring & Glass Guardrail
  const mezzSlab = new THREE.Mesh(
    new THREE.BoxGeometry(spanX * 0.78, 0.12, spanZ - 0.55),
    nMats.darkAnodizedSteelMat,
  );
  mezzSlab.position.set(xCenter + 0.18 * side, 2.76, zCenter);
  const mezzWood = new THREE.Mesh(
    new THREE.BoxGeometry(spanX * 0.76, 0.03, spanZ - 0.60),
    nMats.walnutTimberMat,
  );
  mezzWood.position.set(xCenter + 0.18 * side, 2.835, zCenter);
  // Mezzanine Glass Safety Balustrade overlooking inner atrium edge
  const mezzRailGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.025, 0.62, spanZ - 0.65),
    nMats.curtainGlassMat,
  );
  mezzRailGlass.position.set(xIn + 0.58 * side, 3.16, zCenter);
  const mezzTopRail = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, spanZ - 0.62, 8),
    nMats.brushedTitaniumMat,
  );
  mezzTopRail.rotation.x = Math.PI / 2;
  mezzTopRail.position.set(xIn + 0.58 * side, 3.48, zCenter);
  wing.add(floorSlab, woodDeck, mezzSlab, mezzWood, mezzRailGlass, mezzTopRail);

  // Interior Server Rack Cabinet (ground bay) + Illuminated Mezzanine Kanban Sprint Board (facing +Z)
  const serverCab = buildDetailedServerCabinet(nMats, side);
  serverCab.position.set(xIn + 0.36 * side, 1.425, -2.24);
  wing.add(serverCab);

  const kanbanBack = new THREE.Mesh(
    new THREE.BoxGeometry(1.52, 0.96, 0.06),
    nMats.darkAnodizedSteelMat,
  );
  kanbanBack.position.set(xCenter + 0.16 * side, 3.44, zBack + 0.56);
  const kanbanFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.42, 0.86),
    nMats.kanbanBoardMat,
  );
  kanbanFace.position.set(xCenter + 0.16 * side, 3.44, zBack + 0.594);
  for (const kx of [-0.55, 0.55]) {
    const kPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 1.06, 8),
      nMats.brushedTitaniumMat,
    );
    kPost.position.set(xCenter + 0.16 * side + kx, 3.38, zBack + 0.56);
    wing.add(kPost);
  }
  wing.add(kanbanBack, kanbanFace);

  // 4 Detailed Dual-Monitor Engineering Workstations (2 Ground Floor + 2 Mezzanine — zero overlap!)
  for (const [wx, wy, wz] of [
    [xCenter + 0.08 * side, 1.425, -0.92],
    [xCenter + 0.08 * side, 1.425, 0.36],
    [xCenter + 0.34 * side, 2.85, -0.78],
    [xCenter + 0.34 * side, 2.85, 0.48],
  ]) {
    const ws = buildDetailedWorkstation(nMats, -side as 1 | -1);
    ws.position.set(wx, wy, wz);
    wing.add(ws);
  }

  // Acoustic Linear Ceiling Light Baffles under Mezzanine & Wing Roof Soffit
  for (const lz of [-2.05, -0.78, 0.48]) {
    const lightBarLow = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 0.04, 0.07),
      nMats.warmSoffitStripMat,
    );
    lightBarLow.position.set(xCenter + 0.25 * side, 2.68, lz);
    const lightBarHigh = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.04, 0.07),
      nMats.warmSoffitStripMat,
    );
    lightBarHigh.position.set(xCenter + 0.12 * side, 4.14, lz);
    wing.add(lightBarLow, lightBarHigh);
  }

  // Indoor Corner Architectural Potted Plant inside Ground Floor Glass Bay (clear of pier & front desk)
  const indoorPot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.20, 0.16, 0.26, 14),
    nMats.darkBasaltMat,
  );
  indoorPot.position.set(xOut - 0.88 * side, 1.555, 1.05);
  wing.add(indoorPot);
  addGroundedLeafyShrub(wing, xOut - 0.88 * side, 1.68, 1.05, 0.50, botMats, side > 0 ? 521 : 527, {
    withMulchMound: true,
    withRocks: false,
    flowerKind: 'none',
    cardCount: 16,
  });

  // Articulated Corner Limestone Ashlar Pilasters (ONLY corners — leaving wide glazed bays!)
  for (const cz of [zBack + 0.24, zFront - 0.24]) {
    const cornerPier = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 2.94, 0.56),
      nMats.archLimestoneMat,
    );
    cornerPier.position.set(xOut - 0.26 * side, 2.86, cz);
    cornerPier.castShadow = true;
    const pierShoe = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.16, 0.62),
      nMats.darkAnodizedSteelMat,
    );
    pierShoe.position.set(xOut - 0.26 * side, 1.46, cz);
    wing.add(cornerPier, pierShoe);
  }

  // Floor-to-Ceiling Curtain-Wall Glazing Recessed cleanly BEHIND Spandrels & Mullions (ZERO Z-fighting!)
  const glassSide = new THREE.Mesh(
    new THREE.PlaneGeometry(spanZ - 0.96, 2.72),
    nMats.curtainGlassMat,
  );
  glassSide.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
  glassSide.position.set(xOut - 0.14 * side, 2.80, zCenter);

  const glassFront = new THREE.Mesh(
    new THREE.PlaneGeometry(spanX - 0.54, 2.72),
    nMats.curtainGlassMat,
  );
  glassFront.position.set(xCenter - 0.18 * side, 2.80, zFront - 0.14);

  const glassBack = new THREE.Mesh(
    new THREE.PlaneGeometry(spanX - 0.54, 2.72),
    nMats.curtainGlassMat,
  );
  glassBack.rotation.y = Math.PI;
  glassBack.position.set(xCenter - 0.18 * side, 2.80, zBack + 0.14);
  wing.add(glassSide, glassFront, glassBack);

  // Horizontal Spandrel Transoms recessed cleanly INWARD (offset 7cm inside vertical mullions!)
  for (const ty of [2.15, 2.95, 3.75]) {
    const spandrelSide = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.075, spanZ - 0.18),
      nMats.darkAnodizedSteelMat,
    );
    spandrelSide.position.set(xOut - 0.095 * side, ty, zCenter);
    const spandrelFront = new THREE.Mesh(
      new THREE.BoxGeometry(spanX - 0.24, 0.075, 0.055),
      nMats.darkAnodizedSteelMat,
    );
    spandrelFront.position.set(xCenter, ty, zFront - 0.095);
    const spandrelBack = new THREE.Mesh(
      new THREE.BoxGeometry(spanX - 0.24, 0.075, 0.055),
      nMats.darkAnodizedSteelMat,
    );
    spandrelBack.position.set(xCenter, ty, zBack + 0.095);
    wing.add(spandrelSide, spandrelFront, spandrelBack);
  }

  // Vertical Brushed-Titanium Curtain-Wall Mullions strictly PROUD outside spandrels (no coplanar faces!)
  for (const tz of [-1.85, -0.78, 0.28]) {
    const vMull = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 2.82, 0.095),
      nMats.brushedTitaniumMat,
    );
    vMull.position.set(xOut - 0.025 * side, 2.80, tz);
    vMull.castShadow = true;
    wing.add(vMull);
  }
  for (const mx of [2.85 * side, 3.72 * side, 4.45 * side]) {
    for (const [mz, signZ] of [
      [zFront - 0.025, 1],
      [zBack + 0.025, -1],
    ]) {
      const fMull = new THREE.Mesh(
        new THREE.BoxGeometry(0.085, 2.82, 0.055),
        nMats.brushedTitaniumMat,
      );
      fMull.position.set(mx, 2.80, mz + signZ * 0.0);
      wing.add(fMull);
    }
  }

  // 10 Architectural Angled Walnut Sun-Shade Louver Blades mounted on Steel Outriggers
  for (let li = 0; li < 10; li++) {
    const lzPos = zBack + 0.68 + li * 0.355;
    const louver = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 2.70, 0.048),
      nMats.walnutTimberMat,
    );
    louver.position.set(xOut + 0.14 * side, 2.80, lzPos);
    louver.rotation.y = side * 0.42;
    louver.castShadow = true;
    wing.add(louver);

    for (const oy of [1.60, 3.98]) {
      const bracket = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.03, 0.03),
        nMats.brushedTitaniumMat,
      );
      bracket.position.set(xOut + 0.04 * side, oy, lzPos);
      wing.add(bracket);
    }
  }

  // Wing Upper Spandrel Fascia Beam & Acoustic Timber Soffit Eave (stepped widths to avoid Z-fighting)
  const fasciaUpper = new THREE.Mesh(
    new THREE.BoxGeometry(spanX + 0.22, 0.22, spanZ + 0.22),
    nMats.darkAnodizedSteelMat,
  );
  fasciaUpper.position.set(xCenter, 4.30, zCenter);
  fasciaUpper.castShadow = true;

  const fasciaTrim = new THREE.Mesh(
    new THREE.BoxGeometry(spanX + 0.26, 0.048, spanZ + 0.26),
    nMats.brushedTitaniumMat,
  );
  fasciaTrim.position.set(xCenter, 4.434, zCenter);

  const subtleTrim = new THREE.Mesh(
    new THREE.BoxGeometry(spanX + 0.28, 0.024, spanZ + 0.28),
    nMats.subtleCrimsonAccentMat,
  );
  subtleTrim.position.set(xCenter, 4.21, zCenter);

  wing.add(fasciaUpper, fasciaTrim, subtleTrim);
  return wing;
}

/**
 * Builds a realistic stainless-steel HVAC Cooling & Chiller Pod with recessed copper/aluminum
 * heat-exchanger fin coil bank, angled metal louvers, wire fan safety guard, pressure dials,
 * service latch handles, and insulated copper manifold piping.
 */
function buildDetailedChillerPod(
  nMats: ReturnType<typeof createNovaMaterials>,
  mats: PortfolioCampusMaterials,
  side: -1 | 1,
): THREE.Group {
  const pod = new THREE.Group();

  // Rubber-isolated steel base skids with anchor feet
  for (const rz of [-0.28, 0.28]) {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 0.055, 0.10),
      nMats.darkAnodizedSteelMat,
    );
    rail.position.set(0, 0.0275, rz);
    pod.add(rail);
  }

  // Main galvanized steel housing + brushed titanium corner angles
  const cabinet = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.78, 0.68),
    nMats.galvanizedSteelMat,
  );
  cabinet.position.y = 0.445;
  cabinet.castShadow = true;
  pod.add(cabinet);

  for (const cx of [-0.555, 0.555]) {
    for (const cz of [-0.335, 0.335]) {
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.048, 0.80, 0.048),
        nMats.darkAnodizedSteelMat,
      );
      post.position.set(cx, 0.445, cz);
      pod.add(post);
    }
  }

  // Recessed Evaporator Coil Bank (18 vertical fins) + Louvered Intake Frame on Rear (-Z)
  const coilRecess = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.52, 0.03),
    nMats.darkAnodizedSteelMat,
  );
  coilRecess.position.set(-0.20, 0.45, -0.345);
  pod.add(coilRecess);

  for (let fi = 0; fi < 14; fi++) {
    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.46, 0.028),
      nMats.copperPipeMat,
    );
    fin.position.set(-0.42 + fi * 0.034, 0.45, -0.352);
    pod.add(fin);
  }
  for (let si = 0; si < 7; si++) {
    const slat = new THREE.Mesh(
      new THREE.BoxGeometry(0.50, 0.016, 0.045),
      nMats.brushedTitaniumMat,
    );
    slat.position.set(-0.20, 0.25 + si * 0.066, -0.372);
    slat.rotation.x = 0.42;
    pod.add(slat);
  }

  // Service Access Control Panel with Dual Analog Pressure Gauges, Latch Handle & Status LEDs
  const ctrlBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.52, 0.045),
    nMats.brushedTitaniumMat,
  );
  ctrlBox.position.set(0.30, 0.45, -0.352);
  const latch = new THREE.Mesh(
    new THREE.BoxGeometry(0.025, 0.11, 0.025),
    nMats.darkAnodizedSteelMat,
  );
  latch.position.set(0.18, 0.44, -0.382);
  const okDot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.018, 8),
    mats.emeraldAccentMat,
  );
  okDot.rotation.x = Math.PI / 2;
  okDot.position.set(0.38, 0.62, -0.38);
  const warnDot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.018, 8),
    nMats.subtleCrimsonAccentMat,
  );
  warnDot.rotation.x = Math.PI / 2;
  warnDot.position.set(0.33, 0.62, -0.38);
  pod.add(ctrlBox, latch, okDot, warnDot);

  for (const gx of [0.26, 0.37]) {
    const gBezel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, 0.02, 14),
      nMats.darkAnodizedSteelMat,
    );
    gBezel.rotation.x = Math.PI / 2;
    gBezel.position.set(gx, 0.50, -0.378);
    const gDial = new THREE.Mesh(
      new THREE.CircleGeometry(0.036, 14),
      nMats.gaugeDialMat,
    );
    gDial.rotation.y = Math.PI;
    gDial.position.set(gx, 0.50, -0.39);
    pod.add(gBezel, gDial);
  }

  // Top Shrouded Axial Condenser Fan Ring + 6-Blade Fan + Wire Guard Concentric Rings
  const shroud = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.25, 0.11, 20, 1, true),
    nMats.darkAnodizedSteelMat,
  );
  shroud.position.set(0.20, 0.89, 0);
  const fanHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.08, 12),
    nMats.brushedTitaniumMat,
  );
  fanHub.position.set(0.20, 0.865, 0);
  pod.add(shroud, fanHub);
  for (let bi = 0; bi < 6; bi++) {
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.010, 0.048),
      nMats.darkAnodizedSteelMat,
    );
    const ang = (bi / 6) * Math.PI * 2;
    blade.position.set(0.20 + Math.cos(ang) * 0.11, 0.865, Math.sin(ang) * 0.11);
    blade.rotation.y = -ang;
    blade.rotation.x = 0.35;
    pod.add(blade);
  }
  for (const gr of [0.09, 0.16, 0.22]) {
    const guardRing = new THREE.Mesh(
      new THREE.TorusGeometry(gr, 0.006, 6, 20),
      nMats.brushedTitaniumMat,
    );
    guardRing.rotation.x = Math.PI / 2;
    guardRing.position.set(0.20, 0.94, 0);
    pod.add(guardRing);
  }
  for (let wi = 0; wi < 4; wi++) {
    const spoke = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.006, 0.46, 6),
      nMats.brushedTitaniumMat,
    );
    spoke.rotation.z = Math.PI / 2;
    spoke.rotation.y = (wi / 4) * Math.PI;
    spoke.position.set(0.20, 0.94, 0);
    pod.add(spoke);
  }

  // Twin Insulated Copper Refrigerant Pipes + Brass Shutoff Valves routing into Building Wall (+Z)
  for (const px of [-0.14 * side, -0.02 * side]) {
    const pipePath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(px, 0.34, 0.34),
      new THREE.Vector3(px, 0.34, 0.50),
      new THREE.Vector3(px, 0.62, 0.56),
      new THREE.Vector3(px, 0.62, 0.70),
    ]);
    const pipe = new THREE.Mesh(
      new THREE.TubeGeometry(pipePath, 16, 0.024, 8, false),
      nMats.copperPipeMat,
    );
    const valveBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 0.06, 10),
      nMats.warmBronzeMat,
    );
    valveBody.rotation.x = Math.PI / 2;
    valveBody.position.set(px, 0.34, 0.44);
    const valveHandle = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.015, 0.02),
      nMats.crimsonLacquerMat,
    );
    valveHandle.position.set(px, 0.385, 0.44);
    pod.add(pipe, valveBody, valveHandle);
  }

  return pod;
}

/**
 * Builds the ultra-detailed, hyper-realistic "Nova Kinetic Atelier & Engineering Conservatory"
 * at (lx, 0.1, lz) within collider halfX = 6.2m, halfZ = 5.0m.
 */
export function buildNovaSoftwarePavilion(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  lx: number,
  lz: number,
): { group: THREE.Group; animatedNodes: THREE.Object3D[] } {
  const nMats = createNovaMaterials(textures);
  const botMats = getBotanicalMaterialBundle(textures);
  const nova = new THREE.Group();
  nova.position.set(lx, 0.1, lz);
  const animatedNodes: THREE.Object3D[] = [];

  // ---------------------------------------------------------------------------
  // 1. MULTI-TIER CHAMFERED BASALT & GRANITE TERRACED PODIUM (<= ±5.85m X, ±4.65m Z)
  // ---------------------------------------------------------------------------
  const lowerDeck = new THREE.Mesh(
    makeChamferedDeckGeometry(11.7, 9.3, 0.24, 0.85),
    nMats.darkBasaltMat,
  );
  lowerDeck.castShadow = true;
  lowerDeck.receiveShadow = true;

  const upperDeck = new THREE.Mesh(
    makeChamferedDeckGeometry(10.8, 7.6, 0.32, 0.75),
    nMats.archLimestoneMat,
  );
  upperDeck.position.set(0, 0.24, -0.15);
  upperDeck.castShadow = true;
  upperDeck.receiveShadow = true;

  const trimBand = new THREE.Mesh(
    makeChamferedDeckGeometry(10.92, 7.72, 0.08, 0.76),
    nMats.darkAnodizedSteelMat,
  );
  trimBand.position.set(0, 0.56, -0.15);

  const bronzeReveal = new THREE.Mesh(
    makeChamferedDeckGeometry(10.96, 7.76, 0.022, 0.76),
    nMats.warmBronzeMat,
  );
  bronzeReveal.position.set(0, 0.525, -0.15);

  nova.add(lowerDeck, upperDeck, trimBand, bronzeReveal);

  // 3-Step Front Ceremonial Staircase + Flush Bronze Threshold Nosing onto trimBand (y = 0.640)
  // trimBand front edge (including 0.022 bevel) is z = 3.732; bronzeReveal front edge is z = 3.752.
  const stairW = 3.24; // spans x in [-1.62, +1.62] meeting inner cheek faces cleanly
  const capThick = 0.022;
  const treadDepth = 0.28;
  for (let si = 0; si < 3; si++) {
    const treadZ = 4.46 - si * treadDepth; // 4.46, 4.18, 3.90 -> Step 2 back edge at 3.760 (strictly clear of bronzeReveal 3.752)
    const treadTopY = 0.34 + si * 0.10; // 0.34, 0.44, 0.54 (leading cleanly to trimBand top 0.64)
    const coreTopY = treadTopY - capThick; // 0.318, 0.418, 0.518 — strictly BELOW treadStoneCap!
    const coreH = coreTopY - 0.24; // rests solidly on lowerDeck top (y = 0.24)
    const isTopStep = si === 2;

    // For Step 2 (coreTopY = 0.518 < bronzeReveal 0.525), extend dark basalt core back to upperDeck (z = 3.672)
    // so there is zero under-lip gap beneath bronzeReveal while staying strictly below it!
    const coreBackZ = isTopStep ? 3.674 : treadZ - treadDepth * 0.5;
    const coreFrontZ = treadZ + treadDepth * 0.5;
    const coreDepth = coreFrontZ - coreBackZ;
    const coreCenterZ = (coreBackZ + coreFrontZ) * 0.5;

    const tread = new THREE.Mesh(
      new THREE.BoxGeometry(stairW, coreH, coreDepth),
      nMats.darkBasaltMat,
    );
    tread.position.set(0, 0.24 + coreH * 0.5, coreCenterZ);
    tread.castShadow = true;
    tread.receiveShadow = true;

    const capDepth = treadDepth;
    const capCenterZ = treadZ + 0.004; // strictly clear of next riser and bronzeReveal!
    const treadStoneCap = new THREE.Mesh(
      new THREE.BoxGeometry(stairW, capThick, capDepth),
      nMats.archLimestoneMat,
    );
    treadStoneCap.position.set(0, coreTopY + capThick * 0.5, capCenterZ);
    treadStoneCap.receiveShadow = true;

    const bronzeNose = new THREE.Mesh(
      new THREE.BoxGeometry(stairW - 0.02, 0.016, 0.020),
      nMats.warmBronzeMat,
    );
    bronzeNose.position.set(0, treadTopY - 0.010, capCenterZ + capDepth * 0.5 + 0.011);

    const warmUnderStep = new THREE.Mesh(
      new THREE.BoxGeometry(stairW - 0.36, 0.012, 0.014),
      nMats.warmSoffitStripMat,
    );
    warmUnderStep.position.set(0, treadTopY - 0.030, coreFrontZ + 0.008);
    nova.add(tread, treadStoneCap, bronzeNose, warmUnderStep);
  }

  // Top Threshold Bronze Nosing + Warm Step Light on trimBand front lip (z = 3.732, y = 0.640)
  const topBronzeNose = new THREE.Mesh(
    new THREE.BoxGeometry(stairW - 0.02, 0.016, 0.020),
    nMats.warmBronzeMat,
  );
  topBronzeNose.position.set(0, 0.630, 3.742);
  const topWarmStep = new THREE.Mesh(
    new THREE.BoxGeometry(stairW - 0.36, 0.012, 0.014),
    nMats.warmSoffitStripMat,
  );
  topWarmStep.position.set(0, 0.606, 3.740);
  nova.add(topBronzeNose, topWarmStep);

  // Articulated Cheek Curbs (z in [3.76, 4.62], strictly in front of bronzeReveal 3.752 & trimBand 3.732!)
  for (const sx of [-1.70, 1.70]) {
    // Recessed dark basalt rear cheek plinth bridging z in [3.672, 3.760] cleanly below bronzeReveal (y = 0.525)
    const rearCheekBridge = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.28, 0.088),
      nMats.darkBasaltMat,
    );
    rearCheekBridge.position.set(sx, 0.38, 3.716);
    nova.add(rearCheekBridge);

    const cheek = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.42, 0.86),
      nMats.archLimestoneMat,
    );
    cheek.position.set(sx, 0.45, 4.19); // spans y in [0.24, 0.66], z in [3.76, 4.62]
    cheek.castShadow = true;
    cheek.receiveShadow = true;

    const cheekCap = new THREE.Mesh(
      new THREE.BoxGeometry(0.19, 0.036, 0.87),
      nMats.darkAnodizedSteelMat,
    );
    cheekCap.position.set(sx, 0.678, 4.19); // proud cap y in [0.660, 0.696], z in [3.755, 4.625]
    cheekCap.castShadow = true;
    nova.add(cheek, cheekCap);

    const pLow = new THREE.Vector3(sx, 0.96, 4.54);
    const pHigh = new THREE.Vector3(sx, 1.38, 3.54);
    addStrutBetween(nova, pLow, pHigh, 0.024, 0.024, nMats.brushedTitaniumMat, 8, false);
    for (const [baseY, pz, topY] of [
      [0.696, 4.54, 0.96],
      [0.696, 4.16, 1.15],
      [0.640, 3.54, 1.38], // Rear post seated cleanly on trimBand (y = 0.640, z = 3.54)
    ]) {
      const flange = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.040, 0.018, 10),
        nMats.warmBronzeMat,
      );
      flange.position.set(sx, baseY + 0.009, pz);
      nova.add(flange);

      addStrutBetween(
        nova,
        new THREE.Vector3(sx, baseY + 0.016, pz),
        new THREE.Vector3(sx, topY, pz),
        0.016,
        0.020,
        nMats.darkAnodizedSteelMat,
        8,
        false,
      );
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.028, 8, 8),
        nMats.brushedTitaniumMat,
      );
      cap.position.set(sx, topY, pz);
      nova.add(cap);
    }
  }

  // ---------------------------------------------------------------------------
  // 2. CENTRAL FACETED GLASS ROTUNDA & RICH TWO-STORY ATRIUM INTERIOR
  // ---------------------------------------------------------------------------
  const rotundaBaseY = 0.64;
  const rotundaH = 4.50;
  const rotundaCenterY = rotundaBaseY + rotundaH * 0.5;

  // Ground Floor Hardwood & Terrazzo Atrium Floor + Woven Lounge Rug
  const atriumFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(2.40, 2.40, 0.08, 24),
    nMats.walnutTimberMat,
  );
  atriumFloor.position.y = 0.68;

  const loungeRug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.76, 0.02, 24),
    nMats.rugWeaveMat,
  );
  loungeRug.position.set(-1.12, 0.725, 0.25);
  nova.add(atriumFloor, loungeRug);

  // Curved Reception Desk Counter facing Entrance (+Z) with Monitor & Nova Counter Crest
  const receptionDesk = new THREE.Group();
  receptionDesk.position.set(0.38, 0.72, 0.20);
  const deskBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.95, 0.96, 16, 1, false, -0.55, 1.1),
    nMats.archLimestoneMat,
  );
  deskBody.position.y = 0.48;
  const deskCounterTop = new THREE.Mesh(
    new THREE.CylinderGeometry(1.02, 1.02, 0.06, 16, 1, false, -0.60, 1.2),
    nMats.walnutTimberMat,
  );
  deskCounterTop.position.y = 0.98;
  const recMonitor = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.28, 0.03),
    nMats.ideMonitorMat,
  );
  recMonitor.position.set(0, 1.22, 0.74);
  const recStand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.035, 0.22, 8),
    nMats.brushedTitaniumMat,
  );
  recStand.position.set(0, 1.09, 0.74);
  const recLogoBadge = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.32, 0.04),
    nMats.crimsonLacquerMat,
  );
  recLogoBadge.position.set(0, 0.56, 0.985);
  receptionDesk.add(deskBody, deskCounterTop, recMonitor, recStand, recLogoBadge);
  nova.add(receptionDesk);

  // Atrium Lounge Seating Set (Glass Coffee Table + 2 Leather/Steel Lounge Chairs)
  const coffeeTable = new THREE.Group();
  coffeeTable.position.set(-1.08, 0.735, 0.30);
  const ctTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.38, 0.03, 16),
    nMats.curtainGlassMat,
  );
  ctTop.position.y = 0.38;
  const ctBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.22, 0.36, 12),
    nMats.brushedTitaniumMat,
  );
  ctBase.position.y = 0.19;
  coffeeTable.add(ctTop, ctBase);
  nova.add(coffeeTable);

  for (const [cx, cz, cyaw] of [
    [-1.62, 0.32, Math.PI / 2],
    [-1.06, -0.36, 0],
  ]) {
    const lChair = new THREE.Group();
    lChair.position.set(cx, 0.735, cz);
    lChair.rotation.y = cyaw;
    const lBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.20, 0.34, 10),
      nMats.brushedTitaniumMat,
    );
    lBase.position.y = 0.17;
    const lSeat = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.10, 0.50),
      nMats.leatherSeatMat,
    );
    lSeat.position.y = 0.38;
    const lBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.42, 0.10),
      nMats.leatherSeatMat,
    );
    lBack.position.set(0, 0.61, -0.20);
    lBack.rotation.x = -0.18;
    lChair.add(lBase, lSeat, lBack);
    nova.add(lChair);
  }

  // Indoor Cylindrical Atrium Planter with Rich Leafy Shrub near East Entrance Bay
  const atriumPot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.22, 0.34, 16),
    nMats.darkBasaltMat,
  );
  atriumPot.position.set(1.52, 0.89, 0.92);
  nova.add(atriumPot);
  addGroundedLeafyShrub(nova, 1.52, 1.05, 0.92, 0.60, botMats, 619, {
    withMulchMound: true,
    withRocks: false,
    flowerKind: 'hibiscus',
    flowerCount: 5,
    cardCount: 18,
  });

  // Central Structural Server Core Column (centered cleanly inside spiral stair inner radius 1.26m)
  const interiorCoreColumn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.64, 0.72, rotundaH - 0.25, 12),
    nMats.interiorServerRackMat,
  );
  interiorCoreColumn.position.set(0, rotundaCenterY, 0);

  // Mezzanine Balcony Ring with Open Stairwell Sector Cutout so Spiral Stair lands cleanly
  const interiorMezzDeck = new THREE.Mesh(
    new THREE.RingGeometry(0.72, 2.38, 24, 1, Math.PI * 1.18, Math.PI * 1.26),
    nMats.walnutTimberMat,
  );
  interiorMezzDeck.rotation.x = -Math.PI / 2;
  interiorMezzDeck.position.y = 2.86;
  const interiorMezzRim = new THREE.Mesh(
    new THREE.CylinderGeometry(2.38, 2.38, 0.12, 24, 1, true),
    nMats.darkAnodizedSteelMat,
  );
  interiorMezzRim.position.y = 2.80;

  // 2nd-Floor Mezzanine Conference Table & Chairs on solid front mezzanine + Chandelier Ring
  const confTable = new THREE.Mesh(
    new THREE.CylinderGeometry(0.54, 0.54, 0.045, 18),
    nMats.walnutTimberMat,
  );
  confTable.position.set(0.55, 3.60, 1.46);
  const confPedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.26, 0.72, 12),
    nMats.darkAnodizedSteelMat,
  );
  confPedestal.position.set(0.55, 3.22, 1.46);
  const haloChandelier = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.032, 8, 36),
    nMats.warmSoffitStripMat,
  );
  haloChandelier.rotation.x = Math.PI / 2;
  haloChandelier.position.set(0, 4.76, 0);
  nova.add(interiorCoreColumn, interiorMezzDeck, interiorMezzRim, confTable, confPedestal, haloChandelier);

  // Full Helical Spiral Staircase with Stringer Spine, 12 Walnut Treads, Balusters & Tube Handrail
  const stairRailPts: THREE.Vector3[] = [];
  for (let ti = 0; ti < 12; ti++) {
    const ta = Math.PI * 0.74 + (ti / 11) * Math.PI * 0.92;
    const ty = 0.88 + ti * 0.18;
    const tread = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.055, 0.28),
      nMats.walnutTimberMat,
    );
    tread.position.set(Math.sin(ta) * 1.62, ty, Math.cos(ta) * 1.62);
    tread.rotation.y = ta;
    const baluster = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.62, 6),
      nMats.brushedTitaniumMat,
    );
    baluster.position.set(Math.sin(ta) * 1.92, ty + 0.32, Math.cos(ta) * 1.92);
    nova.add(tread, baluster);
    stairRailPts.push(new THREE.Vector3(Math.sin(ta) * 1.92, ty + 0.64, Math.cos(ta) * 1.92));
  }
  const stairHandrail = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stairRailPts), 32, 0.022, 8, false),
    nMats.brushedTitaniumMat,
  );
  nova.add(stairHandrail);

  // Outer Faceted Curtain-Wall Glazing Drum strictly separated radially from Transoms & Mullions!
  const glassDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(2.46, 2.48, rotundaH, 12, 1, true),
    nMats.curtainGlassMat,
  );
  glassDrum.rotation.y = Math.PI / 12;
  glassDrum.position.y = rotundaCenterY;
  nova.add(glassDrum);

  // Horizontal Transom Rings at r = 2.53 (2.502..2.558) -> ZERO contact with mullions at r = 2.60!
  for (const [ry, tubeMat] of [
    [1.82, nMats.darkAnodizedSteelMat],
    [2.84, nMats.brushedTitaniumMat],
    [4.02, nMats.darkAnodizedSteelMat],
    [5.08, nMats.brushedTitaniumMat],
  ] as Array<[number, THREE.Material]>) {
    const transom = new THREE.Mesh(
      new THREE.TorusGeometry(2.53, 0.028, 8, 24),
      tubeMat,
    );
    transom.rotation.x = Math.PI / 2;
    transom.position.y = ry;
    nova.add(transom);
  }

  // 12 Vertical Brushed-Titanium Curtain-Wall Mullions strictly proud at r = 2.60 (2.57..2.63)
  const mullionR = 2.60;
  for (let mi = 0; mi < 12; mi++) {
    const ma = (mi / 12) * Math.PI * 2 + Math.PI / 12;
    const mx = Math.sin(ma) * mullionR;
    const mz = Math.cos(ma) * mullionR;
    if (mz > 2.15 && Math.abs(mx) < 0.85) continue;

    const mullion = new THREE.Mesh(
      new THREE.BoxGeometry(0.082, rotundaH + 0.08, 0.056),
      nMats.brushedTitaniumMat,
    );
    mullion.position.set(mx, rotundaCenterY, mz);
    mullion.rotation.y = ma;
    mullion.castShadow = true;
    nova.add(mullion);
  }

  // Exposed Exterior Diagrid Steel Exoskeleton strictly proud at r = 2.68 (2.66..2.70)
  const diagTiers = [
    [0.72, 2.84],
    [2.84, 5.02],
  ];
  for (let mi = 0; mi < 12; mi++) {
    const a1 = (mi / 12) * Math.PI * 2 + Math.PI / 12;
    const a2 = ((mi + 1) / 12) * Math.PI * 2 + Math.PI / 12;
    const midZ = (Math.cos(a1) + Math.cos(a2)) * 0.5;
    if (midZ > 0.65) continue;
    const rDia = 2.68;
    for (const [y0, y1] of diagTiers) {
      const pBL = new THREE.Vector3(Math.sin(a1) * rDia, y0, Math.cos(a1) * rDia);
      const pBR = new THREE.Vector3(Math.sin(a2) * rDia, y0, Math.cos(a2) * rDia);
      const pTL = new THREE.Vector3(Math.sin(a1) * rDia, y1, Math.cos(a1) * rDia);
      const pTR = new THREE.Vector3(Math.sin(a2) * rDia, y1, Math.cos(a2) * rDia);
      addStrutBetween(nova, pBL, pTR, 0.020, 0.020, nMats.brushedTitaniumMat, 6, true);
      addStrutBetween(nova, pBR, pTL, 0.020, 0.020, nMats.darkAnodizedSteelMat, 6, false);
    }
  }

  // Front Glazed Atrium Portal + Walnut-Lined Entrance Canopy (z = +2.52 .. +3.18)
  const portalG = new THREE.Group();
  portalG.position.set(0, 0.64, 2.58);
  for (const px of [-1.02, 1.02]) {
    const jamb = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 3.12, 0.34),
      nMats.darkAnodizedSteelMat,
    );
    jamb.position.set(px, 1.56, 0.12);
    jamb.castShadow = true;
    const bronzeInset = new THREE.Mesh(
      new THREE.BoxGeometry(0.024, 2.94, 0.04),
      nMats.warmBronzeMat,
    );
    bronzeInset.position.set(px + (px > 0 ? -0.095 : 0.095), 1.52, 0.27);
    portalG.add(jamb, bronzeInset);
  }
  const doorHeaderTrack = new THREE.Mesh(
    new THREE.BoxGeometry(1.88, 0.16, 0.22),
    nMats.brushedTitaniumMat,
  );
  doorHeaderTrack.position.set(0, 2.86, 0.14);

  const doorGlassL = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 2.72, 0.045),
    nMats.curtainGlassMat,
  );
  doorGlassL.position.set(-0.45, 1.38, 0.14);
  const doorGlassR = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 2.72, 0.045),
    nMats.curtainGlassMat,
  );
  doorGlassR.position.set(0.45, 1.38, 0.14);

  for (const hx of [-0.14, 0.14]) {
    const pullBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.96, 8),
      nMats.brushedTitaniumMat,
    );
    pullBar.position.set(hx, 1.24, 0.21);
    portalG.add(pullBar);
  }
  const portalVisor = new THREE.Mesh(
    new THREE.BoxGeometry(2.62, 0.16, 0.92),
    nMats.darkAnodizedSteelMat,
  );
  portalVisor.position.set(0, 3.14, 0.38);
  portalVisor.castShadow = true;
  const portalSoffitWood = new THREE.Mesh(
    new THREE.BoxGeometry(2.44, 0.03, 0.78),
    nMats.walnutTimberMat,
  );
  portalSoffitWood.position.set(0, 3.045, 0.38);
  const portalEdgeTrim = new THREE.Mesh(
    new THREE.BoxGeometry(2.68, 0.038, 0.98),
    nMats.brushedTitaniumMat,
  );
  portalEdgeTrim.position.set(0, 3.235, 0.38);
  for (const lxOff of [-0.68, 0, 0.68]) {
    const downlight = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.048, 0.025, 12),
      nMats.warmSoffitStripMat,
    );
    downlight.position.set(lxOff, 3.025, 0.54);
    portalG.add(downlight);
  }
  portalG.add(
    doorHeaderTrack,
    doorGlassL,
    doorGlassR,
    portalVisor,
    portalSoffitWood,
    portalEdgeTrim,
  );
  nova.add(portalG);

  // Corporate Crown Frieze Badge above Portal (proud of transom ring on stainless standoffs)
  const friezeFrame = new THREE.Mesh(
    new THREE.BoxGeometry(3.46, 0.74, 0.10),
    nMats.brushedTitaniumMat,
  );
  friezeFrame.position.set(0, 4.38, 2.74);
  const friezeBack = new THREE.Mesh(
    new THREE.BoxGeometry(3.34, 0.64, 0.14),
    nMats.darkAnodizedSteelMat,
  );
  friezeBack.position.set(0, 4.38, 2.75);
  const friezeFace = new THREE.Mesh(
    new THREE.PlaneGeometry(3.22, 0.54),
    nMats.crownFriezeMat,
  );
  friezeFace.position.set(0, 4.38, 2.826);
  nova.add(friezeFrame, friezeBack, friezeFace);

  // ---------------------------------------------------------------------------
  // 3. TWIN GLAZED & LOUVERED CANTILEVERED STUDIO WINGS (z in [-3.05 .. +1.48])
  // ---------------------------------------------------------------------------
  nova.add(buildStudioGalleryWing(-1, nMats, mats, botMats));
  nova.add(buildStudioGalleryWing(1, nMats, mats, botMats));

  // ---------------------------------------------------------------------------
  // 4. STANDING-SEAM ZINC GULL-WING ROOF + ACOUSTIC SLATTED SOFFITS + CLEVIS STRUTS
  // ---------------------------------------------------------------------------
  const roofCurveShape = new THREE.Shape();
  roofCurveShape.moveTo(-5.82, 5.18);
  roofCurveShape.bezierCurveTo(-4.15, 4.66, -2.55, 5.16, 0, 5.88);
  roofCurveShape.bezierCurveTo(2.55, 5.16, 4.15, 4.66, 5.82, 5.18);
  roofCurveShape.lineTo(5.76, 5.42);
  roofCurveShape.bezierCurveTo(4.08, 4.90, 2.45, 5.42, 0, 6.14);
  roofCurveShape.bezierCurveTo(-2.45, 5.42, -4.08, 4.90, -5.76, 5.42);
  roofCurveShape.closePath();

  const gullWingGeo = new THREE.ExtrudeGeometry(roofCurveShape, {
    depth: 5.75,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  gullWingGeo.translate(0, 0, -3.40);
  const gullWingRoof = new THREE.Mesh(gullWingGeo, nMats.standingSeamZincMat);
  gullWingRoof.castShadow = true;
  gullWingRoof.receiveShadow = true;
  nova.add(gullWingRoof);

  const halfRoofTopBezier = new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 6.14, 0),
    new THREE.Vector3(2.45, 5.42, 0),
    new THREE.Vector3(4.08, 4.90, 0),
    new THREE.Vector3(5.76, 5.42, 0),
  );
  const halfRoofBotBezier = new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 5.88, 0),
    new THREE.Vector3(2.55, 5.16, 0),
    new THREE.Vector3(4.15, 4.66, 0),
    new THREE.Vector3(5.82, 5.18, 0),
  );
  const evalCurveYAtAbsX = (curve: THREE.CubicBezierCurve3, ax: number) => {
    let bestY = curve.getPoint(0).y;
    let bestDx = Infinity;
    for (let s = 0; s <= 40; s++) {
      const pt = curve.getPoint(s / 40);
      const dx = Math.abs(pt.x - ax);
      if (dx < bestDx) {
        bestDx = dx;
        bestY = pt.y;
      }
    }
    return bestY;
  };
  for (let ri = -9; ri <= 9; ri++) {
    const rx = ri * 0.61;
    const ry = evalCurveYAtAbsX(halfRoofTopBezier, Math.abs(rx));
    const seam = new THREE.Mesh(
      new THREE.BoxGeometry(0.042, 0.065, 5.72),
      nMats.darkAnodizedSteelMat,
    );
    seam.position.set(rx, ry + 0.055, -0.525);
    nova.add(seam);
  }

  // Sculpted Brushed-Titanium Front & Rear Curved Drip-Edge Fascia + Crimson Hairline Reveal
  const fasciaPts: THREE.Vector3[] = [];
  for (let si = -12; si <= 12; si++) {
    const fx = (si / 12) * 5.78;
    const fy = evalCurveYAtAbsX(halfRoofTopBezier, Math.abs(fx));
    fasciaPts.push(new THREE.Vector3(fx, fy - 0.05, 2.405));
  }
  const fasciaTube = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fasciaPts), 48, 0.040, 8, false),
    nMats.brushedTitaniumMat,
  );
  const fasciaCrimsonHairline = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(fasciaPts.map((p) => new THREE.Vector3(p.x, p.y - 0.068, p.z - 0.005))),
      48,
      0.016,
      6,
      false,
    ),
    nMats.subtleCrimsonAccentMat,
  );
  const fasciaBackTube = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(fasciaPts.map((p) => new THREE.Vector3(p.x, p.y, -3.455))),
      48,
      0.040,
      8,
      false,
    ),
    nMats.brushedTitaniumMat,
  );
  nova.add(fasciaTube, fasciaCrimsonHairline, fasciaBackTube);

  // Authentic Spaced Cedar Acoustic Soffit Battens (below 5cm roof bevel, clear of downlights!)
  for (const side of [-1, 1] as const) {
    for (let bi = 0; bi < 8; bi++) {
      const bx = side * (2.95 + bi * 0.34);
      const botY = evalCurveYAtAbsX(halfRoofBotBezier, Math.abs(bx));
      const yL = evalCurveYAtAbsX(halfRoofBotBezier, Math.abs(bx) - 0.07);
      const yR = evalCurveYAtAbsX(halfRoofBotBezier, Math.abs(bx) + 0.07);
      const slopeAngle = Math.atan2(yR - yL, 0.14) * side;
      const batten = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.030, 5.42),
        nMats.walnutTimberMat,
      );
      batten.position.set(bx, botY - 0.072, -0.52);
      batten.rotation.z = slopeAngle;
      nova.add(batten);
    }
    // Recessed Downlight Bezels + Warm LED Discs centered squarely in channels between battens
    // Channels: between bi=1 (3.29) & bi=2 (3.63) => 3.46; between bi=5 (4.65) & bi=6 (4.99) => 4.82
    for (const sx of [side * 3.46, side * 4.82]) {
      const botY = evalCurveYAtAbsX(halfRoofBotBezier, Math.abs(sx));
      const yL = evalCurveYAtAbsX(halfRoofBotBezier, Math.abs(sx) - 0.06);
      const yR = evalCurveYAtAbsX(halfRoofBotBezier, Math.abs(sx) + 0.06);
      const slopeAngle = Math.atan2(yR - yL, 0.12) * side;
      for (const lz of [-1.45, 0.15, 1.55]) {
        const bezel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.060, 0.064, 0.024, 14),
          nMats.darkAnodizedSteelMat,
        );
        bezel.position.set(sx, botY - 0.072, lz);
        bezel.rotation.z = slopeAngle;
        const pot = new THREE.Mesh(
          new THREE.CylinderGeometry(0.044, 0.044, 0.016, 14),
          nMats.warmSoffitStripMat,
        );
        pot.position.set(sx + Math.sin(slopeAngle) * 0.010, botY - 0.072 - Math.cos(slopeAngle) * 0.010, lz);
        pot.rotation.z = slopeAngle;
        nova.add(bezel, pot);
      }
    }
  }

  // 8 Tension Purlin Roof Struts seated cleanly onto Clevis Shoes inside channels (3.46 & 4.48)
  for (const sx of [-4.48, -3.46, 3.46, 4.48]) {
    const botY = evalCurveYAtAbsX(halfRoofBotBezier, Math.abs(sx));
    for (const sz of [-2.2, 0.95]) {
      const topAttachY = botY - 0.105;
      const shoe = new THREE.Mesh(
        new THREE.BoxGeometry(0.105, 0.060, 0.115),
        nMats.brushedTitaniumMat,
      );
      shoe.position.set(sx, topAttachY + 0.030, sz);
      nova.add(shoe);
      addStrutBetween(
        nova,
        new THREE.Vector3(sx, 4.44, sz),
        new THREE.Vector3(sx, topAttachY, sz),
        0.036,
        0.046,
        nMats.darkAnodizedSteelMat,
        6,
        false,
      );
    }
  }

  // Central Raised Clerestory Skylight Drum + Lantern Cone
  const clereBase = new THREE.Mesh(
    new THREE.CylinderGeometry(2.12, 2.32, 0.22, 12),
    nMats.darkAnodizedSteelMat,
  );
  clereBase.position.y = 6.02;

  const clereGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(1.88, 2.04, 0.66, 12),
    nMats.curtainGlassMat,
  );
  clereGlass.position.y = 6.44;

  const clereCapRing = new THREE.Mesh(
    new THREE.CylinderGeometry(1.98, 1.94, 0.14, 12),
    nMats.brushedTitaniumMat,
  );
  clereCapRing.position.y = 6.82;

  const skylightPyramid = new THREE.Mesh(
    new THREE.ConeGeometry(1.82, 0.56, 12),
    nMats.standingSeamZincMat,
  );
  skylightPyramid.position.y = 7.16;
  skylightPyramid.castShadow = true;

  for (let fi = 0; fi < 12; fi++) {
    const fa = (fi / 12) * Math.PI * 2;
    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.76, 0.13),
      nMats.brushedTitaniumMat,
    );
    fin.position.set(Math.sin(fa) * 2.0, 6.46, Math.cos(fa) * 2.0);
    fin.rotation.y = fa;
    nova.add(fin);
  }
  nova.add(clereBase, clereGlass, clereCapRing, skylightPyramid);

  // ---------------------------------------------------------------------------
  // 5. UNOBSTRUCTED COURTYARD: 3D NOVA LOGO MONUMENT (W) + CREDENTIALS DISPLAY (E)
  // ---------------------------------------------------------------------------
  const logoPylon = new THREE.Group();
  logoPylon.position.set(-3.45, 0.64, 2.70);
  logoPylon.rotation.y = 0.08;

  const pylonPlinth = new THREE.Mesh(
    new THREE.BoxGeometry(1.96, 0.20, 0.56),
    nMats.darkBasaltMat,
  );
  pylonPlinth.position.y = 0.10;
  pylonPlinth.castShadow = true;

  const pylonSubPlinth = new THREE.Mesh(
    new THREE.BoxGeometry(1.80, 0.08, 0.44),
    nMats.archLimestoneMat,
  );
  pylonSubPlinth.position.y = 0.24;

  for (const bx of [-0.90, 0.90]) {
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 3.16, 0.42),
      nMats.brushedTitaniumMat,
    );
    blade.position.set(bx, 1.82, 0);
    blade.castShadow = true;
    const bladeReveal = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 2.92, 0.44),
      nMats.darkAnodizedSteelMat,
    );
    bladeReveal.position.set(bx, 1.82, 0);
    const capFin = new THREE.Mesh(
      new THREE.SphereGeometry(0.088, 10, 8),
      nMats.warmBronzeMat,
    );
    capFin.position.set(bx, 3.44, 0);
    logoPylon.add(blade, bladeReveal, capFin);
  }
  const archCrossbar = new THREE.Mesh(
    new THREE.BoxGeometry(1.96, 0.14, 0.46),
    nMats.darkAnodizedSteelMat,
  );
  archCrossbar.position.y = 3.22;

  const logoStem = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.90, 0.34),
    nMats.darkAnodizedSteelMat,
  );
  logoStem.position.y = 0.72;
  logoPylon.add(pylonPlinth, pylonSubPlinth, archCrossbar, logoStem);

  const logoFront = buildNova3DLogoRelief(1.56, nMats);
  logoFront.position.set(0, 2.02, 0.04);
  const logoBack = buildNova3DLogoRelief(1.56, nMats);
  logoBack.position.set(0, 2.02, -0.04);
  logoBack.rotation.y = Math.PI;
  logoPylon.add(logoFront, logoBack);

  for (const lxOff of [-0.46, 0.46]) {
    const lampBoom = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.055, 0.46),
      nMats.darkAnodizedSteelMat,
    );
    lampBoom.position.set(lxOff, 3.22, 0.30);
    const lampHood = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.082, 0.11, 12, 1, true),
      nMats.brushedTitaniumMat,
    );
    lampHood.position.set(lxOff, 3.16, 0.50);
    lampHood.rotation.x = 0.45;
    const lampLens = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 10, 8),
      mats.warmLampMat,
    );
    lampLens.position.set(lxOff, 3.13, 0.49);
    logoPylon.add(lampBoom, lampHood, lampLens);
  }
  nova.add(logoPylon);

  // East Courtyard Brushed-Titanium Engineering Showcase Lectern — CLEANLY SEATED ON SADDLE BRACKETS!
  const showcase = new THREE.Group();
  showcase.position.set(3.24, 0.64, 2.70);
  showcase.rotation.y = -0.06;

  const sPlinth = new THREE.Mesh(
    new THREE.BoxGeometry(3.64, 0.18, 0.54),
    nMats.darkBasaltMat,
  );
  sPlinth.position.y = 0.09;
  const sSubPlinth = new THREE.Mesh(
    new THREE.BoxGeometry(3.48, 0.07, 0.42),
    nMats.archLimestoneMat,
  );
  sSubPlinth.position.y = 0.215;
  showcase.add(sPlinth, sSubPlinth);

  for (const sx of [-1.36, 1.36]) {
    // Base flange shoe + column stopping cleanly BELOW boardFrame bottom (y = 1.16)
    const legFlange = new THREE.Mesh(
      new THREE.CylinderGeometry(0.135, 0.145, 0.04, 12),
      nMats.darkAnodizedSteelMat,
    );
    legFlange.position.set(sx, 0.27, 0);
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.092, 0.78, 12),
      nMats.brushedTitaniumMat,
    );
    leg.position.set(sx, 0.68, 0);
    leg.castShadow = true;
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.088, 0.016, 8, 16),
      nMats.warmBronzeMat,
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(sx, 1.04, 0);
    // Machined Cradle Bracket sitting cleanly below boardTrim (y = 1.06 .. 1.15)
    const saddle = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.08, 0.22),
      nMats.darkAnodizedSteelMat,
    );
    saddle.position.set(sx, 1.11, 0);
    showcase.add(legFlange, leg, collar, saddle);
  }

  // Stepped Titanium Bezel Frame (deeper in Z than inner backing so zero coplanar clipping!)
  const boardTrim = new THREE.Mesh(
    new THREE.BoxGeometry(3.74, 1.98, 0.16),
    nMats.brushedTitaniumMat,
  );
  boardTrim.position.y = 2.14;
  boardTrim.castShadow = true;
  const boardFrame = new THREE.Mesh(
    new THREE.BoxGeometry(3.60, 1.84, 0.18),
    nMats.darkAnodizedSteelMat,
  );
  boardFrame.position.y = 2.14;
  const boardHood = new THREE.Mesh(
    new THREE.BoxGeometry(3.80, 0.08, 0.34),
    nMats.darkAnodizedSteelMat,
  );
  boardHood.position.set(0, 3.18, 0.12);
  const boardFace = new THREE.Mesh(
    new THREE.PlaneGeometry(3.44, 1.72),
    mats.novaStudioMat,
  );
  boardFace.position.set(0, 2.14, 0.096);
  const boardBackFace = new THREE.Mesh(
    new THREE.PlaneGeometry(3.44, 1.72),
    nMats.interiorServerRackMat,
  );
  boardBackFace.position.set(0, 2.14, -0.096);
  boardBackFace.rotation.y = Math.PI;
  showcase.add(boardTrim, boardFrame, boardHood, boardFace, boardBackFace);
  nova.add(showcase);

  // ---------------------------------------------------------------------------
  // 6. COURTYARD DETAILS: CAGE BOLLARDS, HOLLOW PLANTERS + BOTANICAL SHRUBS, BENCHES & HVAC
  // ---------------------------------------------------------------------------
  const hollowBollardProfile = [
    new THREE.Vector2(0.056, 0.004),
    new THREE.Vector2(0.056, -0.002),
    new THREE.Vector2(0.084, -0.012),
    new THREE.Vector2(0.084, -0.006),
    new THREE.Vector2(0.056, 0.004),
  ];
  const hollowLouverGeo = new THREE.LatheGeometry(hollowBollardProfile, 24);

  for (const bx of [-2.35, 2.35]) {
    const bol = new THREE.Group();
    bol.position.set(bx, 0.242, 4.24);
    const bFlange = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.13, 0.03, 16),
      nMats.warmBronzeMat,
    );
    bFlange.position.y = 0.015;
    const bFoot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.112, 0.055, 16),
      nMats.darkAnodizedSteelMat,
    );
    bFoot.position.y = 0.055;
    const bPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.080, 0.52, 16),
      nMats.darkBasaltMat,
    );
    bPost.position.y = 0.34;
    bPost.castShadow = true;
    const bCollar = new THREE.Mesh(
      new THREE.TorusGeometry(0.072, 0.009, 8, 20),
      nMats.warmBronzeMat,
    );
    bCollar.rotation.x = Math.PI / 2;
    bCollar.position.y = 0.60;
    const bLamp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.15, 14),
      mats.warmLampMat,
    );
    bLamp.position.y = 0.695;
    bol.add(bFlange, bFoot, bPost, bCollar, bLamp);

    for (let li = 0; li < 3; li++) {
      const lRing = new THREE.Mesh(hollowLouverGeo, nMats.darkAnodizedSteelMat);
      lRing.position.y = 0.655 + li * 0.044;
      bol.add(lRing);
    }
    // 3 Brushed-Bronze Protective Cage Struts cleanly outside louver rings
    for (let ri = 0; ri < 3; ri++) {
      const ra = (ri / 3) * Math.PI * 2;
      const rod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.006, 0.006, 0.20, 6),
        nMats.warmBronzeMat,
      );
      rod.position.set(Math.cos(ra) * 0.088, 0.70, Math.sin(ra) * 0.088);
      bol.add(rod);
    }
    const bHood = new THREE.Mesh(
      new THREE.ConeGeometry(0.098, 0.07, 18),
      nMats.brushedTitaniumMat,
    );
    bHood.position.y = 0.825;
    const bFinial = new THREE.Mesh(
      new THREE.SphereGeometry(0.015, 8, 8),
      nMats.warmBronzeMat,
    );
    bFinial.position.y = 0.865;
    bol.add(bHood, bFinial);
    nova.add(bol);
  }

  // Hollow Masonry Planter Troughs with Dark Mulch Beds & Photorealistic Leafy Blossoming Shrubs!
  for (const [idx, px] of ([-4.68, 4.68] as const).entries()) {
    const planter = new THREE.Group();
    planter.position.set(px, 0.242, 4.04);

    // Basalt planter curb walls forming real recessed hollow basin
    const floorBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.08, 0.68),
      nMats.darkBasaltMat,
    );
    floorBase.position.y = 0.04;
    for (const wz of [-0.30, 0.30]) {
      const wallFB = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 0.30, 0.08),
        nMats.darkBasaltMat,
      );
      wallFB.position.set(0, 0.23, wz);
      wallFB.castShadow = true;
      const copeFB = new THREE.Mesh(
        new THREE.BoxGeometry(0.90, 0.045, 0.11),
        nMats.archLimestoneMat,
      );
      copeFB.position.set(0, 0.40, wz);
      planter.add(wallFB, copeFB);
    }
    for (const wx of [-0.38, 0.38]) {
      const wallLR = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.30, 0.52),
        nMats.darkBasaltMat,
      );
      wallLR.position.set(wx, 0.23, 0);
      wallLR.castShadow = true;
      const copeLR = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.045, 0.52),
        nMats.archLimestoneMat,
      );
      copeLR.position.set(wx, 0.40, 0);
      planter.add(wallLR, copeLR);
    }
    // Rich dark soil bed inside planter trough (slightly inset to avoid coplanar stone edges)
    const soilBed = new THREE.Mesh(
      new THREE.BoxGeometry(0.674, 0.236, 0.514),
      botMats.soilMulchMat,
    );
    soilBed.position.y = 0.20;
    planter.add(floorBase, soilBed);

    // Photorealistic multi-stem woody shrub with serrated leaf sprays & blooming blossoms!
    addGroundedLeafyShrub(planter, 0, 0.32, 0, 0.72, botMats, 901 + idx * 37, {
      withMulchMound: true,
      withRocks: true,
      flowerKind: idx === 0 ? 'hibiscus' : 'marigold',
      flowerCount: 8,
      cardCount: 24,
    });
    nova.add(planter);
  }

  // Twin Sculpted Cast-Steel & Chamfered Walnut Architectural Plaza Benches
  for (const bx of [-3.35, 3.35]) {
    const bench = buildArchitecturalBench(nMats);
    bench.position.set(bx, 0.242, 4.18);
    nova.add(bench);
  }

  // Detailed Rear Stainless HVAC Chiller & Cooling Pods (x = ±3.45, z = -3.52)
  for (const side of [-1, 1] as const) {
    const pod = buildDetailedChillerPod(nMats, mats, side);
    pod.position.set(side * 3.45, 0.64, -3.52);
    nova.add(pod);
  }

  // ---------------------------------------------------------------------------
  // 7. KINETIC ROOFTOP NOVA GYRO-RIBBON OBSERVATORY CREST (y = 7.55 .. 9.35)
  // ---------------------------------------------------------------------------
  const spireStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.11, 0.46, 12),
    nMats.brushedTitaniumMat,
  );
  spireStem.position.y = 7.46;
  nova.add(spireStem);

  const kineticCrest = new THREE.Group();
  kineticCrest.position.y = 8.58;
  kineticCrest.userData.noMerge = true;

  const outerCrimsonRibbon = new THREE.Mesh(
    new THREE.TorusGeometry(0.76, 0.042, 10, 42),
    nMats.crimsonLacquerMat,
  );
  const outerTitaniumBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.81, 0.018, 8, 42),
    nMats.brushedTitaniumMat,
  );
  const innerBronzeOrbit = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.024, 8, 36),
    nMats.warmBronzeMat,
  );
  innerBronzeOrbit.rotation.x = Math.PI / 3;

  const corePrism = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.22, 0),
    nMats.subtleCrimsonAccentMat,
  );
  const coreWire = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 0),
    new THREE.MeshBasicMaterial({ color: 0xe2e8f0, wireframe: true }),
  );
  kineticCrest.add(outerCrimsonRibbon, outerTitaniumBand, innerBronzeOrbit, corePrism, coreWire);
  kineticCrest.userData.onFlickerUpdate = (elapsed: number) => {
    kineticCrest.rotation.y = elapsed * 0.45;
    outerCrimsonRibbon.rotation.x = Math.PI / 5 + Math.sin(elapsed * 0.6) * 0.22;
    outerTitaniumBand.rotation.x = outerCrimsonRibbon.rotation.x;
    innerBronzeOrbit.rotation.y = -elapsed * 0.72;
    corePrism.rotation.y = elapsed * 1.1;
    coreWire.rotation.y = -elapsed * 0.9;
  };
  nova.add(kineticCrest);
  animatedNodes.push(kineticCrest);

  // Subtle architectural lighting accents (adds 0 THREE.PointLight instances)
  attachVirtualBeaconLight(nova, 0, 5.1, 2.6, {
    color: 0xffedd5,
    distance: 15,
    decay: 1.5,
    intensityScale: 0.95,
    warmFlicker: false,
  });
  attachVirtualBeaconLight(nova, -3.45, 3.1, 3.25, {
    color: 0xffffff,
    distance: 10,
    decay: 1.6,
    intensityScale: 1.0,
    warmFlicker: false,
  });

  return { group: nova, animatedNodes };
}
