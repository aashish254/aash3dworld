import * as THREE from 'three';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { makeHeadlessSafeCanvas as makeCanvas } from './canvasCraft';
import { ProjectPavilionSpec, PROJECTS_FOUNDRY_PAVILIONS } from './portfolioCampusData';
import { PROJECTS_FOUNDRY_ENTRIES } from '../data/projectsFoundryData';
import { PortfolioCampusMaterials } from './portfolioCampusTextures';
import { ProceduralTextureSet } from './proceduralTextures';
import {
  HeritageLanternMaterialSet,
  buildDetailedHexLanternCage,
} from './heritageLanternCraft';
import { buildFoundryHandSignPillar } from './biometricPillarCraft';

export interface ProjectsFoundryBuilt {
  hitTargets: THREE.Mesh[];
}

interface FoundryMaterialBundle {
  basalt: THREE.MeshStandardMaterial;
  limestone: THREE.MeshStandardMaterial;
  slateFloor: THREE.MeshStandardMaterial;
  titanium: THREE.MeshStandardMaterial;
  gunmetal: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  obsidianGlass: THREE.MeshPhysicalMaterial;
  cyanGlass: THREE.MeshPhysicalMaterial;
  amberGlass: THREE.MeshPhysicalMaterial;
  emeraldGlass: THREE.MeshPhysicalMaterial;
  violetGlass: THREE.MeshPhysicalMaterial;
  crimsonGlass: THREE.MeshPhysicalMaterial;
  roseGlass: THREE.MeshPhysicalMaterial;
  storyStripMat: THREE.MeshStandardMaterial;
  tensorDiscMat: THREE.MeshStandardMaterial;
  gaugeDialMat: THREE.MeshStandardMaterial;
}

function getAccentMat(
  textures: PortfolioCampusMaterials['textures'],
  key: string,
  hex: string,
  emissiveIntensity = 0.44,
): THREE.MeshStandardMaterial {
  const calibrated = Math.min(0.56, emissiveIntensity);
  return getCachedMaterial(textures, `foundry-accent-cal-${key}-${calibrated.toFixed(2)}`, () => {
    const col = new THREE.Color(hex);
    return new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: calibrated,
      roughness: 0.26,
      metalness: 0.22,
    });
  });
}

function getAnodizedAlloyMat(
  textures: PortfolioCampusMaterials['textures'],
  key: string,
  hex: string,
): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, `foundry-anodized-${key}-v1`, () => {
    const col = new THREE.Color(hex).lerp(new THREE.Color(0x1e293b), 0.36);
    return new THREE.MeshStandardMaterial({
      color: col,
      emissive: new THREE.Color(hex),
      emissiveIntensity: 0.14,
      roughness: 0.24,
      metalness: 0.78,
    });
  });
}

function getGlassAccentMat(
  textures: PortfolioCampusMaterials['textures'],
  key: string,
  hex: string,
  opacity = 0.44,
): THREE.MeshPhysicalMaterial {
  return getCachedMaterial(textures, `foundry-glass-${key}-${opacity.toFixed(2)}`, () => {
    const col = new THREE.Color(hex);
    return new THREE.MeshPhysicalMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 0.24,
      roughness: 0.12,
      metalness: 0.10,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
      transparent: true,
      opacity,
      depthWrite: false,
    });
  });
}

function getSoftConeBeamMat(
  textures: ProceduralTextureSet,
  key: string,
  accentHex: string,
  opacity = 0.26,
): THREE.MeshBasicMaterial {
  return getCachedMaterial(textures, `foundry-cone-beam-${key}-${opacity.toFixed(2)}`, () => {
    const tex = getCachedTexture(`foundry-cone-beam-tex-${key}`, () => {
      const [c, ctx] = makeCanvas(64, 128);
      const grad = ctx.createLinearGradient(0, 0, 0, 128);
      grad.addColorStop(0.0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.28, 'rgba(255,255,255,0.42)');
      grad.addColorStop(0.75, 'rgba(255,255,255,0.85)');
      grad.addColorStop(1.0, 'rgba(255,255,255,0.12)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 128);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    });
    return new THREE.MeshBasicMaterial({
      map: tex,
      color: accentHex,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  });
}

function getFoundryBundle(mats: PortfolioCampusMaterials): FoundryMaterialBundle {
  const { textures } = mats;

  const basalt = getCachedMaterial(textures, 'foundry-honed-basalt-v2', () =>
    new THREE.MeshStandardMaterial({
      map: textures.cobbleMap,
      normalMap: textures.cobbleNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: textures.cobbleRough,
      color: 0x262e3b,
      roughness: 0.78,
      metalness: 0.12,
    }),
  );

  const titanium = getCachedMaterial(textures, 'foundry-brushed-titanium-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0xc2ccd8,
      roughness: 0.26,
      metalness: 0.88,
    }),
  );

  const gunmetal = getCachedMaterial(textures, 'foundry-anodized-gunmetal-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0x1a222e,
      roughness: 0.42,
      metalness: 0.74,
    }),
  );

  const copper = getCachedMaterial(textures, 'foundry-burnished-copper-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0xc67844,
      roughness: 0.30,
      metalness: 0.86,
    }),
  );

  const obsidianGlass = getCachedMaterial(textures, 'foundry-obsidian-glass-v2', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x0d1522,
      roughness: 0.14,
      metalness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    }),
  );

  const storyTex = getCachedTexture('foundry-aniflow-storyboard-strip-v2', () => {
    const [c, ctx] = makeCanvas(512, 256);
    ctx.fillStyle = '#07111e';
    ctx.fillRect(0, 0, 512, 256);
    for (let p = 0; p < 4; p++) {
      const px = 14 + p * 124;
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(px, 22, 112, 212);
      // Sky / dramatic scene tint
      const panelGrad = ctx.createLinearGradient(px, 32, px, 134);
      panelGrad.addColorStop(0, p % 2 === 0 ? '#0284c7' : '#0f172a');
      panelGrad.addColorStop(1, p % 2 === 0 ? '#38bdf8' : '#334155');
      ctx.fillStyle = panelGrad;
      ctx.fillRect(px + 8, 32, 96, 102);
      // Action halftone lines + silhouette accents
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 2;
      for (let ln = 0; ln < 4; ln++) {
        ctx.beginPath();
        ctx.moveTo(px + 14, 46 + ln * 16);
        ctx.lineTo(px + 96, 42 + ln * 18);
        ctx.stroke();
      }
      // Speech bubble + YOLOv8 OCR bounding box
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(px + 34, 66, 20, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0ea5e9';
      ctx.lineWidth = 3;
      ctx.strokeRect(px + 12, 38, 44, 56);
      // Lower storyboard action block + voice waveform bar
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(px + 8, 142, 96, 52);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let wi = 0; wi <= 16; wi++) {
        const wx = px + 14 + (wi / 16) * 84;
        const wy = 168 + Math.sin(wi * 1.4 + p) * 12;
        if (wi === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.stroke();
      ctx.fillStyle = '#475569';
      ctx.fillRect(px + 10, 204, 78, 10);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const storyStripMat = getCachedMaterial(textures, 'foundry-aniflow-story-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      map: storyTex,
      emissiveMap: storyTex,
      emissive: 0x7dd3fc,
      emissiveIntensity: 0.42,
      roughness: 0.32,
      metalness: 0.1,
    }),
  );

  const tensorTex = getCachedTexture('foundry-myna-tensor-disc-v2', () => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#06111b';
    ctx.fillRect(0, 0, 512, 512);
    const cx = 256;
    const cy = 256;
    for (const r of [232, 194, 156, 118, 80, 44]) {
      ctx.strokeStyle = r === 194 || r === 118 ? '#22d3ee' : 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = r === 194 ? 4.5 : 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      ctx.strokeStyle = i % 3 === 0 ? '#67e8f9' : 'rgba(34, 211, 238, 0.28)';
      ctx.lineWidth = i % 3 === 0 ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44);
      ctx.lineTo(cx + Math.cos(a) * 238, cy + Math.sin(a) * 238);
      ctx.stroke();
    }
    // Highlighted byte-probe pointer blocks around middle ring
    for (let b = 0; b < 8; b++) {
      const ba = (b / 8) * Math.PI * 2 + 0.18;
      ctx.fillStyle = b % 2 === 0 ? '#22d3ee' : '#f59e0b';
      ctx.fillRect(cx + Math.cos(ba) * 140 - 6, cy + Math.sin(ba) * 140 - 6, 12, 12);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const tensorDiscMat = getCachedMaterial(textures, 'foundry-myna-tensor-disc-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      map: tensorTex,
      emissiveMap: tensorTex,
      emissive: 0x22d3ee,
      emissiveIntensity: 0.62,
      roughness: 0.24,
      metalness: 0.68,
    }),
  );

  const gaugeTex = getCachedTexture('foundry-telemetry-gauge-v1', () => {
    const [c, ctx] = makeCanvas(128, 128);
    ctx.fillStyle = '#08101a';
    ctx.beginPath();
    ctx.arc(64, 64, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(64, 64, 52, Math.PI * 0.72, Math.PI * 2.28);
    ctx.stroke();
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * 0.72 + (i / 10) * Math.PI * 1.56;
      ctx.strokeStyle = i >= 8 ? '#ef4444' : '#e2e8f0';
      ctx.lineWidth = i % 2 === 0 ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(64 + Math.cos(a) * 38, 64 + Math.sin(a) * 38);
      ctx.lineTo(64 + Math.cos(a) * 48, 64 + Math.sin(a) * 48);
      ctx.stroke();
    }
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(64, 64);
    ctx.lineTo(95, 42);
    ctx.stroke();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });

  const gaugeDialMat = getCachedMaterial(textures, 'foundry-telemetry-gauge-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      map: gaugeTex,
      emissiveMap: gaugeTex,
      emissive: 0x7dd3fc,
      emissiveIntensity: 0.48,
      roughness: 0.24,
      metalness: 0.2,
    }),
  );

  return {
    basalt,
    limestone: mats.sandstoneMat,
    slateFloor: mats.slatePlazaMat,
    titanium,
    gunmetal,
    brass: mats.brassMat,
    copper,
    obsidianGlass,
    cyanGlass: getGlassAccentMat(textures, 'cyan', '#38bdf8', 0.40),
    amberGlass: getGlassAccentMat(textures, 'amber', '#f59e0b', 0.44),
    emeraldGlass: getGlassAccentMat(textures, 'emerald', '#10b981', 0.42),
    violetGlass: getGlassAccentMat(textures, 'violet', '#a78bfa', 0.46),
    crimsonGlass: getGlassAccentMat(textures, 'crimson', '#ef4444', 0.46),
    roseGlass: getGlassAccentMat(textures, 'rose', '#f472b6', 0.44),
    storyStripMat,
    tensorDiscMat,
    gaugeDialMat,
  };
}

function addAnimatedGroup(
  animatedNodes: THREE.Object3D[],
  node: THREE.Object3D,
  onEnvironmentUpdate: (env: { elapsed: number }) => void,
): void {
  node.userData.noMerge = true;
  node.userData.noSpin = true;
  node.userData.onEnvironmentUpdate = onEnvironmentUpdate;
  animatedNodes.push(node);
}

function attachProjectHitVolume(
  parent: THREE.Group,
  projectId: string,
  w: number,
  h: number,
  d: number,
  centerY: number,
): THREE.Mesh {
  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = centerY;
  hitMesh.layers.set(2);
  hitMesh.userData.noMerge = true;
  hitMesh.userData.nonCollidable = true;
  hitMesh.userData.projectInspectId = projectId;
  parent.add(hitMesh);
  return hitMesh;
}

/**
 * Helper to create a beveled chamfered octagon/cut-corner slab via ExtrudeGeometry lying on X-Z.
 */
function makeChamferedSlabGeometry(halfW: number, halfD: number, chamfer: number, height: number, bevel = 0.025): THREE.BufferGeometry {
  const cw = Math.max(0.1, halfW - chamfer);
  const cd = Math.max(0.1, halfD - chamfer);
  const s = new THREE.Shape();
  s.moveTo(-cw, -halfD);
  s.lineTo(cw, -halfD);
  s.lineTo(halfW, -cd);
  s.lineTo(halfW, cd);
  s.lineTo(cw, halfD);
  s.lineTo(-cw, halfD);
  s.lineTo(-halfW, cd);
  s.lineTo(-halfW, -cd);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(0.02, height - bevel * 2),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, bevel, 0);
  return geo;
}

/**
 * Helper to build a precision toothed clockwork gear wheel lying in the X-Y plane.
 */
function buildToothedGearWheel(
  radius: number,
  rimWidth: number,
  thickness: number,
  toothCount: number,
  spokeCount: number,
  wheelMat: THREE.Material,
  hubMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(radius, rimWidth, 8, Math.max(18, toothCount)),
    wheelMat,
  );
  g.add(ring);

  const toothW = (Math.PI * 2 * radius) / (toothCount * 2.25);
  const toothH = rimWidth * 1.45;
  for (let i = 0; i < toothCount; i++) {
    const a = (i / toothCount) * Math.PI * 2;
    const tooth = new THREE.Mesh(
      new THREE.BoxGeometry(toothW, toothH, thickness),
      wheelMat,
    );
    tooth.position.set(Math.cos(a) * (radius + rimWidth * 0.9), Math.sin(a) * (radius + rimWidth * 0.9), 0);
    tooth.rotation.z = a - Math.PI / 2;
    g.add(tooth);
  }

  for (let s = 0; s < spokeCount; s++) {
    const sa = (s / spokeCount) * Math.PI;
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(rimWidth * 0.95, radius * 1.88, thickness * 0.72),
      wheelMat,
    );
    spoke.rotation.z = sa;
    g.add(spoke);
  }

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, thickness * 1.5, 14), hubMat);
  hub.rotation.x = Math.PI / 2;
  g.add(hub);
  return g;
}

/**
 * Flush brass-trimmed optical fiber conduits connecting the Central Foundry Core
 * across the open slate quadrants to the 4 Cryo-Bus Spires and all 8 project courts.
 * Strictly placed outside axial sandstone walks (|x|>4.05 & |z|>4.05) to eliminate Z-fighting.
 */
function addPlazaOpticalConduits(
  group: THREE.Group,
  b: FoundryMaterialBundle,
  mats: PortfolioCampusMaterials,
): void {
  const plazaY = 0.10;
  const conduitMat = getAccentMat(mats.textures, 'plaza-bus-cyan', '#22d3ee', 0.72);

  const addRun = (x1: number, z1: number, x2: number, z2: number, accent?: THREE.Material) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const fullLen = Math.hypot(dx, dz);
    if (fullLen < 0.45) return;
    const trimEnd = 0.24;
    const len = fullLen - trimEnd * 2;
    const angle = Math.atan2(dx, dz);
    const mx = (x1 + x2) * 0.5;
    const mz = (z1 + z2) * 0.5;

    const raceway = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.016, len), b.brass);
    raceway.position.set(mx, plazaY + 0.008, mz);
    raceway.rotation.y = angle;
    raceway.receiveShadow = true;

    const core = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.022, Math.max(0.05, len - 0.04)),
      accent ?? conduitMat,
    );
    core.position.set(mx, plazaY + 0.014, mz);
    core.rotation.y = angle;
    group.add(raceway, core);
  };

  const addJunctionNode = (x: number, z: number, r = 0.38) => {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.08, 0.032, 8), b.gunmetal);
    pad.position.set(x, plazaY + 0.016, z);
    pad.rotation.y = Math.PI / 8;
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.64, r * 0.64, 0.040, 8), b.brass);
    ring.position.set(x, plazaY + 0.020, z);
    ring.rotation.y = Math.PI / 8;
    const capBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.048, 6), b.titanium);
    capBolt.position.set(x, plazaY + 0.024, z);
    group.add(pad, ring, capBolt);
  };

  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      addJunctionNode(sx * 4.55, sz * 4.55, 0.34);
      addRun(sx * 4.55, sz * 4.55, sx * 6.8, sz * 6.8);

      const innerCourt = PROJECTS_FOUNDRY_PAVILIONS.find(
        (p) => Math.sign(p.lx) === sx && Math.sign(p.lz) === sz && Math.abs(p.lx) < 15,
      );
      if (innerCourt) {
        const innerAccent = getAccentMat(mats.textures, innerCourt.id, innerCourt.accent, 0.72);
        addRun(sx * 6.8, sz * 6.8, sx * 11.0, sz * 6.8, innerAccent);
        addJunctionNode(sx * 11.0, sz * 6.8, 0.36);
        addRun(sx * 11.0, sz * 6.8, sx * 11.0, sz * 11.4, innerAccent);
        addJunctionNode(sx * 11.0, sz * 11.4, 0.40);
        addRun(
          sx * 11.0,
          sz * 11.4,
          innerCourt.lx,
          innerCourt.lz - sz * (innerCourt.halfZ - 0.1),
          innerAccent,
        );
      }

      const outerCourt = PROJECTS_FOUNDRY_PAVILIONS.find(
        (p) => Math.sign(p.lx) === sx && Math.sign(p.lz) === sz && Math.abs(p.lx) > 15,
      );
      if (outerCourt) {
        const outerAccent = getAccentMat(mats.textures, outerCourt.id, outerCourt.accent, 0.72);
        addRun(sx * 6.8, sz * 6.8, sx * 6.8, sz * 11.4, outerAccent);
        addJunctionNode(sx * 6.8, sz * 11.4, 0.36);
        addRun(sx * 6.8, sz * 11.4, sx * 11.0, sz * 11.4, outerAccent);
        addRun(sx * 11.0, sz * 11.4, outerCourt.lx, sz * 11.4, outerAccent);
        addJunctionNode(outerCourt.lx, sz * 11.4, 0.36);
        addRun(
          outerCourt.lx,
          sz * 11.4,
          outerCourt.lx,
          outerCourt.lz - sz * (outerCourt.halfZ - 0.1),
          outerAccent,
        );
      }
    }
  }
}

/**
 * 1. CENTRAL SOVEREIGN FOUNDRY ASTROLABE ROTUNDA (at 0,0 within ±4.6m collider)
 */
function buildCentralFoundryAstrolabe(
  group: THREE.Group,
  b: FoundryMaterialBundle,
  mats: PortfolioCampusMaterials,
  lanternMats: HeritageLanternMaterialSet,
  animatedNodes: THREE.Object3D[],
): THREE.Mesh {
  const core = new THREE.Group();
  core.position.y = 0.1;

  // 3-Tier Octagonal Amphitheater Plinth + 8 Radial Brass Floor Ribs
  const step1 = new THREE.Mesh(new THREE.CylinderGeometry(4.36, 4.50, 0.24, 8), b.basalt);
  step1.position.y = 0.12;
  step1.rotation.y = Math.PI / 8;
  step1.castShadow = true;
  step1.receiveShadow = true;

  const step1Brass = new THREE.Mesh(new THREE.TorusGeometry(4.38, 0.042, 8, 8), b.brass);
  step1Brass.rotation.x = Math.PI / 2;
  step1Brass.rotation.z = Math.PI / 8;
  step1Brass.position.y = 0.252;

  const step2 = new THREE.Mesh(new THREE.CylinderGeometry(3.66, 3.82, 0.28, 8), b.limestone);
  step2.position.y = 0.41;
  step2.rotation.y = Math.PI / 8;
  step2.castShadow = true;
  step2.receiveShadow = true;

  const step3 = new THREE.Mesh(new THREE.CylinderGeometry(2.86, 3.00, 0.24, 16), b.gunmetal);
  step3.position.y = 0.67;
  step3.castShadow = true;
  step3.receiveShadow = true;

  for (let ri = 0; ri < 8; ri++) {
    const a = (ri / 8) * Math.PI * 2;
    const ribInlay = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.035, 1.45), b.brass);
    ribInlay.position.set(Math.sin(a) * 3.55, 0.555, Math.cos(a) * 3.55);
    ribInlay.rotation.y = a;
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.34, 8), b.brass);
    bollard.position.set(Math.sin(a + Math.PI / 8) * 4.18, 0.40, Math.cos(a + Math.PI / 8) * 4.18);
    core.add(ribInlay, bollard);
  }

  const deckCompassRing = new THREE.Mesh(new THREE.TorusGeometry(2.22, 0.055, 8, 36), b.brass);
  deckCompassRing.rotation.x = Math.PI / 2;
  deckCompassRing.position.y = 0.80;

  const cyanGlowMat = getAccentMat(mats.textures, 'atrium-cyan', '#38bdf8', 0.95);
  const deckGlowRing = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.032, 8, 36), cyanGlowMat);
  deckGlowRing.rotation.x = Math.PI / 2;
  deckGlowRing.position.y = 0.805;

  core.add(step1, step1Brass, step2, step3, deckCompassRing, deckGlowRing);

  // 4 Swept Parabolic Arch Ribs + Oculus Crown Lattice
  const oculusY = 7.65;
  const oculusR = 2.55;
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 1.05, 8), b.gunmetal);
    pier.position.set(cos * 3.25, 1.02, sin * 3.25);
    pier.castShadow = true;
    const pierBrass = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.085, 12), b.brass);
    pierBrass.position.set(cos * 3.25, 1.56, sin * 3.25);
    const pierFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.10, 8), b.brass);
    pierFlange.position.set(cos * 3.25, 0.56, sin * 3.25);
    core.add(pier, pierBrass, pierFlange);

    const ribCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cos * 3.25, 1.55, sin * 3.25),
      new THREE.Vector3(cos * 3.58, 3.40, sin * 3.58),
      new THREE.Vector3(cos * 3.22, 5.45, sin * 3.22),
      new THREE.Vector3(cos * oculusR, oculusY, sin * oculusR),
    ]);
    const rib = new THREE.Mesh(new THREE.TubeGeometry(ribCurve, 28, 0.16, 10, false), b.titanium);
    rib.castShadow = true;
    core.add(rib);

    // Rib clamping collars at 2 elevations
    for (const [ry, rr] of [
      [3.0, 3.52],
      [5.35, 3.24],
    ] as Array<[number, number]>) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.14, 10), b.brass);
      band.position.set(cos * rr, ry, sin * rr);
      core.add(band);
    }

    const accentCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cos * 3.40, 1.70, sin * 3.40),
      new THREE.Vector3(cos * 3.74, 3.45, sin * 3.74),
      new THREE.Vector3(cos * 3.38, 5.48, sin * 3.38),
      new THREE.Vector3(cos * (oculusR + 0.14), oculusY, sin * (oculusR + 0.14)),
    ]);
    const accentRib = new THREE.Mesh(
      new THREE.TubeGeometry(accentCurve, 28, 0.044, 8, false),
      cyanGlowMat,
    );
    core.add(accentRib);

    const shoulderG = new THREE.Group();
    shoulderG.position.set(cos * 3.52, 3.78, sin * 3.52);
    const lanternSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.23, 0.16, 8), b.brass);
    shoulderG.add(lanternSeat);
    buildDetailedHexLanternCage(shoulderG, 0.08, 0.14, 0.28, 6, lanternMats, {
      hangingDrop: false,
      lightIntensityScale: 1.25,
      lightDistance: 12,
    });
    core.add(shoulderG);
  }

  // Open Double-Ringed Oculus Crown + 12 Radial Strut Lattice Spokes
  const oculusOuter = new THREE.Mesh(new THREE.TorusGeometry(oculusR + 0.20, 0.15, 12, 48), b.gunmetal);
  oculusOuter.rotation.x = Math.PI / 2;
  oculusOuter.position.y = oculusY;
  oculusOuter.castShadow = true;

  const oculusBrass = new THREE.Mesh(new THREE.TorusGeometry(oculusR - 0.16, 0.088, 10, 48), b.brass);
  oculusBrass.rotation.x = Math.PI / 2;
  oculusBrass.position.y = oculusY + 0.12;

  const oculusHalo = new THREE.Mesh(new THREE.TorusGeometry(oculusR, 0.042, 8, 48), cyanGlowMat);
  oculusHalo.rotation.x = Math.PI / 2;
  oculusHalo.position.y = oculusY - 0.08;
  core.add(oculusOuter, oculusBrass, oculusHalo);

  for (let li = 0; li < 12; li++) {
    const la = (li / 12) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.10, oculusR - 0.35), b.brass);
    spoke.position.set(Math.sin(la) * (oculusR * 0.52), oculusY + 0.10, Math.cos(la) * (oculusR * 0.52));
    spoke.rotation.y = la;
    core.add(spoke);
  }

  // 4 Cardinal Cantilevered Telemetry Consoles (foundryHubMat) with rear cooling louvers & corner bolts
  for (let c = 0; c < 4; c++) {
    const a = (c * Math.PI) / 2;
    const cg = new THREE.Group();
    cg.rotation.y = a;

    for (const sx of [-1.25, 1.25]) {
      const strutCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.72, 0.78, 1.95),
        new THREE.Vector3(sx * 0.92, 1.95, 2.55),
        new THREE.Vector3(sx, 2.95, 2.72),
      ]);
      const strut = new THREE.Mesh(new THREE.TubeGeometry(strutCurve, 14, 0.068, 8, false), b.gunmetal);
      strut.castShadow = true;
      const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.08, 10), b.brass);
      flange.position.set(sx * 0.72, 0.80, 1.95);
      cg.add(strut, flange);
    }

    const panel = new THREE.Group();
    panel.position.set(0, 3.45, 2.78);
    panel.rotation.x = -0.14;

    const frame = new THREE.Mesh(new THREE.BoxGeometry(3.45, 1.82, 0.12), b.gunmetal);
    frame.castShadow = true;
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(3.56, 1.92, 0.055), b.brass);
    bezel.position.z = -0.055;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(3.22, 1.62), mats.foundryHubMat);
    face.position.z = 0.072;
    const cowl = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.095, 0.24), b.titanium);
    cowl.position.set(0, 0.96, 0.08);
    panel.add(frame, bezel, face, cowl);

    for (const bx of [-1.66, 1.66]) {
      for (const by of [-0.84, 0.84]) {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.04, 6), b.brass);
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(bx, by, 0.075);
        panel.add(bolt);
      }
    }
    for (let fi = -4; fi <= 4; fi++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.35, 0.09), b.copper);
      fin.position.set(fi * 0.28, 0, -0.12);
      panel.add(fin);
    }
    cg.add(panel);
    core.add(cg);
  }

  // Lower Kinetic Reactor Core
  const centralPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.74, 0.94, 12), b.titanium);
  centralPedestal.position.y = 1.24;
  core.add(centralPedestal);

  const lowerGyro = new THREE.Group();
  lowerGyro.position.y = 2.85;
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.055, 10, 36), b.brass);
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.048, 10, 32), b.titanium);
  ringB.rotation.x = Math.PI / 3;
  const crystalCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 0), cyanGlowMat);
  const cageRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.70, 0.026, 8, 24), b.brass);
  const cageRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.70, 0.026, 8, 24), b.brass);
  cageRing2.rotation.y = Math.PI / 2;
  lowerGyro.add(ringA, ringB, crystalCore, cageRing1, cageRing2);
  core.add(lowerGyro);

  addAnimatedGroup(animatedNodes, lowerGyro, ({ elapsed }) => {
    ringA.rotation.y = elapsed * 0.65;
    ringA.rotation.x = Math.sin(elapsed * 0.42) * 0.35;
    ringB.rotation.z = -elapsed * 0.85;
    crystalCore.rotation.y = elapsed * 1.1;
    crystalCore.position.y = Math.sin(elapsed * 1.8) * 0.09;
    cageRing1.rotation.z = elapsed * 0.5;
    cageRing2.rotation.x = -elapsed * 0.5;
  });

  // Upper Sovereign Armillary Sphere, Sighting Calipers & 4 Orbiting Satellites
  const spireSupportRing = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 1.35, 12), b.brass);
  spireSupportRing.position.y = oculusY + 0.65;
  const horizonGroup = new THREE.Group();
  horizonGroup.position.y = oculusY + 2.35;
  const horizonRing = new THREE.Mesh(new THREE.TorusGeometry(2.08, 0.055, 10, 48), b.gunmetal);
  horizonRing.rotation.x = Math.PI / 2;
  horizonGroup.add(horizonRing);
  for (let hi = 0; hi < 24; hi++) {
    const ha = (hi / 24) * Math.PI * 2;
    const lug = new THREE.Mesh(
      new THREE.BoxGeometry(hi % 6 === 0 ? 0.08 : 0.04, 0.09, 0.11),
      hi % 6 === 0 ? b.brass : b.titanium,
    );
    lug.position.set(Math.cos(ha) * 2.08, 0, Math.sin(ha) * 2.08);
    lug.rotation.y = -ha;
    horizonGroup.add(lug);
  }
  for (let bi = 0; bi < 4; bi++) {
    const ba = (bi * Math.PI) / 2;
    const bracketCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(ba) * (oculusR - 0.16), oculusY + 0.14, Math.sin(ba) * (oculusR - 0.16)),
      new THREE.Vector3(Math.cos(ba) * 2.28, oculusY + 1.25, Math.sin(ba) * 2.28),
      new THREE.Vector3(Math.cos(ba) * 2.08, oculusY + 2.32, Math.sin(ba) * 2.08),
    ]);
    const bracket = new THREE.Mesh(new THREE.TubeGeometry(bracketCurve, 12, 0.036, 8, false), b.brass);
    core.add(bracket);
  }
  core.add(spireSupportRing, horizonGroup);

  const astrolabe = new THREE.Group();
  astrolabe.position.y = oculusY + 2.35;

  const astroOuter = new THREE.Mesh(new THREE.TorusGeometry(1.88, 0.075, 12, 42), b.brass);
  for (let di = 0; di < 16; di++) {
    const da = (di / 16) * Math.PI * 2;
    const notch = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.14, 0.06), b.titanium);
    notch.position.set(Math.cos(da) * 1.98, Math.sin(da) * 1.98, 0);
    notch.rotation.z = da - Math.PI / 2;
    astroOuter.add(notch);
  }
  const astroMid = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.06, 10, 36), b.titanium);
  astroMid.rotation.x = Math.PI / 3;
  const astroInner = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.045, 10, 32), cyanGlowMat);
  astroInner.rotation.y = Math.PI / 4;
  const astroSun = new THREE.Mesh(new THREE.IcosahedronGeometry(0.48, 0), b.titanium);
  const astroGlow = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), b.cyanGlass);

  // 4 Articulated Quadrant Sighting Diopters mounted on the astrolabe outer meridian
  for (let q = 0; q < 4; q++) {
    const qa = (q * Math.PI) / 2;
    const diopter = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.34, 10), b.copper);
    diopter.position.set(Math.cos(qa) * 1.88, Math.sin(qa) * 1.88, 0);
    diopter.rotation.z = qa;
    astroOuter.add(diopter);
  }

  const satColors = ['#38bdf8', '#ef4444', '#a78bfa', '#f59e0b'];
  const satNodes: THREE.Mesh[] = [];
  for (let si = 0; si < 4; si++) {
    const satMat = getAccentMat(mats.textures, `atrium-sat-${si}`, satColors[si], 0.48);
    const sat = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), satMat);
    const a = (si * Math.PI) / 2;
    sat.position.set(Math.cos(a) * 1.92, Math.sin(a * 2) * 0.25, Math.sin(a) * 1.92);
    satNodes.push(sat);
    astrolabe.add(sat);
  }
  astrolabe.add(astroOuter, astroMid, astroInner, astroSun, astroGlow);
  core.add(astrolabe);

  addAnimatedGroup(animatedNodes, astrolabe, ({ elapsed }) => {
    astroOuter.rotation.y = elapsed * 0.35;
    astroOuter.rotation.z = Math.sin(elapsed * 0.25) * 0.22;
    astroMid.rotation.y = -elapsed * 0.55;
    astroMid.rotation.x = Math.PI / 3 + Math.cos(elapsed * 0.3) * 0.2;
    astroInner.rotation.z = elapsed * 0.78;
    astroSun.rotation.y = elapsed * 0.9;
    astroGlow.rotation.y = -elapsed * 0.6;
    for (let si = 0; si < satNodes.length; si++) {
      const a = elapsed * 0.75 + (si * Math.PI) / 2;
      satNodes[si].position.set(
        Math.cos(a) * 1.98,
        Math.sin(elapsed * 1.3 + si * 1.5) * 0.42,
        Math.sin(a) * 1.98,
      );
      satNodes[si].rotation.y = elapsed * 1.4;
    }
  });

  const hubHit = attachProjectHitVolume(core, 'foundry-hub', 8.6, 11.5, 8.6, 5.75);
  group.add(core);
  return hubHit;
}

/**
 * 2. LIQUID-COOLED CRYO-TELEMETRY BUS TOWERS (±6.8, ±6.8 within r <= 1.05m)
 */
function buildCryoTelemetryTower(
  group: THREE.Group,
  x: number,
  z: number,
  phaseOffset: number,
  b: FoundryMaterialBundle,
  mats: PortfolioCampusMaterials,
  animatedNodes: THREE.Object3D[],
): void {
  const tower = new THREE.Group();
  tower.position.set(x, 0.1, z);

  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 1.06, 0.26, 8), b.basalt);
  base1.position.y = 0.13;
  base1.rotation.y = Math.PI / 8;
  base1.castShadow = true;
  base1.receiveShadow = true;

  const baseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.85, 0.18, 12), b.brass);
  baseCollar.position.y = 0.35;

  // Dual pressure dial gauges around lower manifold
  for (const sx of [-1, 1]) {
    const gCase = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 12), b.brass);
    gCase.rotation.x = Math.PI / 2;
    gCase.position.set(sx * 0.46, 0.35, 0.72 * (z < 0 ? 1 : -1));
    const gFace = new THREE.Mesh(new THREE.CircleGeometry(0.095, 14), b.gaugeDialMat);
    gFace.position.set(sx * 0.46, 0.35, (0.768) * (z < 0 ? 1 : -1));
    if (z >= 0) gFace.rotation.y = Math.PI;
    tower.add(gCase, gFace);
  }

  const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.74, 0.26, 12), b.gunmetal);
  topCap.position.y = 3.24;
  topCap.castShadow = true;

  const finialDome = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), b.brass);
  finialDome.position.y = 3.36;
  const beaconTip = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    getAccentMat(mats.textures, 'cryo-beacon', '#22d3ee', 1.05),
  );
  beaconTip.position.y = 3.78;

  const glassCol = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.50, 2.66, 20), b.cyanGlass);
  glassCol.position.y = 1.77;
  glassCol.renderOrder = 2;
  tower.add(base1, baseCollar, topCap, finialDome, beaconTip, glassCol);

  // 4 Stepped Copper Thermal Radiator Fin Assemblies + Bolted Baffle Rings
  for (let ri = 0; ri < 4; ri++) {
    const a = (ri * Math.PI) / 2 + Math.PI / 4;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.74, 0.26), b.copper);
    fin.position.set(Math.cos(a) * 0.64, 1.77, Math.sin(a) * 0.64);
    fin.rotation.y = -a + Math.PI / 2;
    fin.castShadow = true;
    const ribBoltT = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.14, 6), b.brass);
    ribBoltT.position.set(Math.cos(a) * 0.68, 3.12, Math.sin(a) * 0.68);
    const ribBoltB = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.14, 6), b.brass);
    ribBoltB.position.set(Math.cos(a) * 0.68, 0.44, Math.sin(a) * 0.68);
    tower.add(fin, ribBoltT, ribBoltB);
  }
  for (let bi = 0; bi < 7; bi++) {
    const baffle = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.025, 8, 24), b.brass);
    baffle.rotation.x = Math.PI / 2;
    baffle.position.y = 0.72 + bi * 0.36;
    tower.add(baffle);
  }

  // Double-helix coolant coils rotating counter-phase inside the glass chamber
  const helixGroup = new THREE.Group();
  const buildHelix = (phase: number, mat: THREE.Material) => {
    const pts: THREE.Vector3[] = [];
    const samples = 44;
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const a = t * Math.PI * 2 * 3.5 + phase;
      pts.push(new THREE.Vector3(Math.cos(a) * 0.27, 0.56 + t * 2.40, Math.sin(a) * 0.27));
    }
    return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 56, 0.042, 8, false), mat);
  };
  const h1 = buildHelix(0, getAccentMat(mats.textures, 'cryo-helix', '#38bdf8', 0.92));
  const h2 = buildHelix(Math.PI, b.copper);
  helixGroup.add(h1, h2);
  tower.add(helixGroup);

  addAnimatedGroup(animatedNodes, helixGroup, ({ elapsed }) => {
    helixGroup.rotation.y = elapsed * 1.15 + phaseOffset;
  });

  group.add(tower);
}

/**
 * Shared Museum Court Platform + Ornate Micro-Lantern Balustrades + Multi-Strut Telemetry Console.
 */
function buildProjectCourtBaseAndConsole(
  spec: ProjectPavilionSpec,
  b: FoundryMaterialBundle,
  mats: PortfolioCampusMaterials,
  lanternMats: HeritageLanternMaterialSet,
): { court: THREE.Group; hitTarget: THREE.Mesh } {
  const court = new THREE.Group();
  court.position.set(spec.lx, 0.1, spec.lz);

  const faceDir = spec.lz < 0 ? 1 : -1;
  const rotY = faceDir > 0 ? 0 : Math.PI;
  const accentMat = getAccentMat(mats.textures, `court-${spec.id}`, spec.accent, 0.92);

  // Chamfered Stepped Octagonal-Corner Plinth (ExtrudeGeometry with real bevel — zero plain box stack)
  const hw = spec.halfX - 0.14;
  const hd = spec.halfZ - 0.14;
  const curbGeo = makeChamferedSlabGeometry(hw, hd, 0.65, 0.15, 0.025);
  const curb = new THREE.Mesh(curbGeo, b.basalt);
  curb.receiveShadow = true;
  curb.castShadow = true;

  const brassInlayGeo = makeChamferedSlabGeometry(hw - 0.14, hd - 0.14, 0.56, 0.036, 0.008);
  const brassInlay = new THREE.Mesh(brassInlayGeo, b.brass);
  brassInlay.position.y = 0.145;

  const deckGeo = makeChamferedSlabGeometry(hw - 0.22, hd - 0.22, 0.50, 0.11, 0.022);
  const deck = new THREE.Mesh(deckGeo, b.limestone);
  deck.position.y = 0.175;
  deck.receiveShadow = true;
  deck.castShadow = true;

  // Front Avenue Approach Threshold Apron Step
  const apronStep = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.12, 0.34), b.basalt);
  apronStep.position.set(0, 0.06, faceDir * (hd + 0.02));
  apronStep.receiveShadow = true;
  const apronBrass = new THREE.Mesh(new THREE.BoxGeometry(2.70, 0.028, 0.08), b.brass);
  apronBrass.position.set(0, 0.132, faceDir * (hd + 0.16));

  // Recessed glowing trim along deck edge facing avenue
  const frontLaserStrip = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.25, 0.022, 0.045), accentMat);
  frontLaserStrip.position.set(0, 0.285, faceDir * (hd - 0.25));

  // Multi-Tiered Central Sculpted Dais with 24-tooth brass vernier compass bezel
  const stageZ = -faceDir * 0.42;
  const stageR = Math.min(2.58, spec.halfZ - 1.10);
  const stageBase = new THREE.Mesh(new THREE.CylinderGeometry(stageR, stageR + 0.22, 0.19, 24), b.gunmetal);
  stageBase.position.set(0, 0.365, stageZ);
  stageBase.receiveShadow = true;
  stageBase.castShadow = true;

  const stageStep = new THREE.Mesh(new THREE.CylinderGeometry(stageR - 0.18, stageR - 0.04, 0.06, 24), b.basalt);
  stageStep.position.set(0, 0.47, stageZ);

  const stageRing = new THREE.Mesh(new THREE.TorusGeometry(stageR - 0.05, 0.042, 8, 36), b.brass);
  stageRing.rotation.x = Math.PI / 2;
  stageRing.position.set(0, 0.465, stageZ);

  const stageGlow = new THREE.Mesh(new THREE.TorusGeometry(stageR - 0.34, 0.024, 8, 36), accentMat);
  stageGlow.rotation.x = Math.PI / 2;
  stageGlow.position.set(0, 0.502, stageZ);

  court.add(
    curb,
    brassInlay,
    deck,
    apronStep,
    apronBrass,
    frontLaserStrip,
    stageBase,
    stageStep,
    stageRing,
    stageGlow,
  );

  // 12 Radial Brass Clamping Dogs around circular stage dais
  for (let d = 0; d < 12; d++) {
    const a = (d / 12) * Math.PI * 2;
    const dog = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.09, 0.18), b.brass);
    dog.position.set(Math.cos(a) * (stageR + 0.02), 0.38, stageZ + Math.sin(a) * (stageR + 0.02));
    dog.rotation.y = -a + Math.PI / 2;
    court.add(dog);
  }

  // 4 Ornate Micro-Lantern Corner Bollards + Scroll Corbels + Brass Tension Rails (Flush Seat, Zero Gap!)
  const bxOff = hw - 0.32;
  const bzOff = hd - 0.32;
  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      const bx = sx * bxOff;
      const bz = sz * bzOff;
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.185, 0.12, 8), b.basalt);
      plinth.position.set(bx, 0.33, bz);
      const flangeBrass = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.148, 0.036, 8), b.brass);
      flangeBrass.position.set(bx, 0.405, bz);
      for (let bi = 0; bi < 4; bi++) {
        const ba = (bi * Math.PI) / 2 + Math.PI / 4;
        const hexBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 6), b.titanium);
        hexBolt.position.set(bx + Math.cos(ba) * 0.145, 0.405, bz + Math.sin(ba) * 0.145);
        court.add(hexBolt);
      }

      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.106, 0.44, 8), b.gunmetal);
      col.position.set(bx, 0.635, bz);
      col.castShadow = true;

      // 4 Vertical Brass Flutes + Mid-Height Band Collar along bollard column
      for (let fi = 0; fi < 4; fi++) {
        const fa = (fi * Math.PI) / 2;
        const flute = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.014, 0.41, 6), b.brass);
        flute.position.set(bx + Math.cos(fa) * 0.090, 0.635, bz + Math.sin(fa) * 0.090);
        court.add(flute);
      }
      const midBand = new THREE.Mesh(new THREE.TorusGeometry(0.094, 0.015, 8, 16), b.brass);
      midBand.rotation.x = Math.PI / 2;
      midBand.position.set(bx, 0.64, bz);

      const neckTorus = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.016, 8, 16), b.brass);
      neckTorus.rotation.x = Math.PI / 2;
      neckTorus.position.set(bx, 0.855, bz);

      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.105, 0.052, 8), b.brass);
      collar.position.set(bx, 0.886, bz);

      // 4 S-Scroll Brackets supporting the lantern gallery pan from the neck torus
      for (let si = 0; si < 4; si++) {
        const sa = (si * Math.PI) / 2 + Math.PI / 4;
        const sCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(bx + Math.cos(sa) * 0.084, 0.82, bz + Math.sin(sa) * 0.084),
          new THREE.Vector3(bx + Math.cos(sa) * 0.125, 0.865, bz + Math.sin(sa) * 0.125),
          new THREE.Vector3(bx + Math.cos(sa) * 0.096, 0.918, bz + Math.sin(sa) * 0.096),
        ]);
        const scroll = new THREE.Mesh(new THREE.TubeGeometry(sCurve, 10, 0.011, 6, false), b.brass);
        court.add(scroll);
      }

      // Mount lantern cage directly at y = 0.0 on collar top (y = 0.910 -> zero air gap!)
      const capG = new THREE.Group();
      capG.position.set(bx, 0.910, bz);
      buildDetailedHexLanternCage(capG, 0, 0.092, 0.20, 6, lanternMats, {
        hangingDrop: false,
        lightIntensityScale: 0,
      });
      court.add(plinth, flangeBrass, col, midBand, neckTorus, collar, capG);
    }
  }

  // Low Brass Guard Rails connecting Back & Side Bollards (leaving front avenue open)
  const addRailSegment = (x1: number, z1: number, x2: number, z2: number) => {
    const len = Math.hypot(x2 - x1, z2 - z1) - 0.22;
    if (len < 0.3) return;
    const mx = (x1 + x2) * 0.5;
    const mz = (z1 + z2) * 0.5;
    const ang = Math.atan2(x2 - x1, z2 - z1);
    for (const ry of [0.54, 0.76]) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, len, 8), b.brass);
      bar.position.set(mx, ry, mz);
      bar.rotation.y = ang;
      bar.rotation.x = Math.PI / 2;
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.08, 10), b.copper);
      sleeve.position.set(mx, ry, mz);
      sleeve.rotation.y = ang;
      sleeve.rotation.x = Math.PI / 2;
      court.add(bar, sleeve);
    }
    // Mid-span turned stanchion + brass base ring
    const midFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.086, 0.08, 8), b.brass);
    midFoot.position.set(mx, 0.32, mz);
    const midPost = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.052, 0.50, 8), b.gunmetal);
    midPost.position.set(mx, 0.57, mz);
    const midFinial = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), b.brass);
    midFinial.position.set(mx, 0.85, mz);
    court.add(midFoot, midPost, midFinial);
  };
  addRailSegment(-bxOff, -faceDir * bzOff, bxOff, -faceDir * bzOff); // Rear rail
  addRailSegment(-bxOff, -bzOff, -bxOff, bzOff); // Left rail
  addRailSegment(bxOff, -bzOff, bxOff, bzOff); // Right rail

  // Ultra-Detailed Cantilevered Spec Telemetry Console facing avenue
  const consoleG = new THREE.Group();
  consoleG.position.set(0, 0.28, faceDir * (spec.halfZ - 0.72));
  consoleG.rotation.y = rotY;

  for (const lx of [-0.98, 0.98]) {
    const legShoe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.30), b.brass);
    legShoe.position.set(lx, 0.04, -0.04);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.098, 0.84, 12), b.gunmetal);
    leg.position.set(lx, 0.44, -0.04);
    leg.castShadow = true;
    const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.22), b.brass);
    gusset.position.set(lx, 0.24, -0.08);
    consoleG.add(legShoe, leg, gusset);
  }
  const crossBrace = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.040, 2.02, 10), b.brass);
  crossBrace.rotation.z = Math.PI / 2;
  crossBrace.position.set(0, 0.38, -0.04);
  consoleG.add(crossBrace);

  const head = new THREE.Group();
  head.position.set(0, 0.92, 0.02);
  head.rotation.x = -0.58;

  const screenW = 2.66;
  const screenH = 1.48;
  const tray = new THREE.Mesh(new THREE.BoxGeometry(screenW + 0.18, screenH + 0.18, 0.095), b.gunmetal);
  tray.castShadow = true;
  const rim = new THREE.Mesh(new THREE.BoxGeometry(screenW + 0.26, screenH + 0.26, 0.056), b.brass);
  rim.position.z = -0.048;
  const screenFace = new THREE.Mesh(
    new THREE.PlaneGeometry(screenW, screenH),
    mats.getProjectScreenMat(spec),
  );
  screenFace.position.z = 0.054;
  const browBar = new THREE.Mesh(new THREE.BoxGeometry(screenW + 0.16, 0.055, 0.16), b.titanium);
  browBar.position.set(0, screenH * 0.5 + 0.065, 0.055);
  const accentLed = new THREE.Mesh(new THREE.BoxGeometry(screenW * 0.56, 0.026, 0.032), accentMat);
  accentLed.position.set(0, screenH * 0.5 + 0.045, 0.125);
  head.add(tray, rim, screenFace, browBar, accentLed);

  // Rear copper cooling louvers & 4 brass corner bolts on spec head
  for (let fi = -4; fi <= 4; fi++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.038, 1.15, 0.07), b.copper);
    fin.position.set(fi * 0.24, 0, -0.088);
    head.add(fin);
  }
  for (const bx of [-screenW * 0.5 - 0.03, screenW * 0.5 + 0.03]) {
    for (const by of [-screenH * 0.5 - 0.03, screenH * 0.5 + 0.03]) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.036, 6), b.brass);
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(bx, by, 0.055);
      head.add(bolt);
    }
  }

  consoleG.add(head);
  court.add(consoleG);

  const hitTarget = attachProjectHitVolume(
    court,
    spec.id,
    spec.halfX * 1.85,
    5.4,
    spec.halfZ * 1.85,
    2.6,
  );

  return { court, hitTarget };
}

/**
 * PROJECT 1: AniFlow — Ultra-Detailed Kinetic Storyboard Zoetrope & Clockwork Twin-Reel Cinema Camera
 * Directly eliminates blocky geometry shown in `image_a81c50b3.png`.
 */
function buildAniFlowSculpture(
  court: THREE.Group,
  spec: ProjectPavilionSpec,
  b: FoundryMaterialBundle,
  mats: PortfolioCampusMaterials,
  animatedNodes: THREE.Object3D[],
): void {
  const faceDir = spec.lz < 0 ? 1 : -1;
  const stageZ = -faceDir * 0.42;
  const accentMat = getAccentMat(mats.textures, 'aniflow-glow', spec.accent, 0.44);

  const g = new THREE.Group();
  g.position.set(0, 0.49, stageZ);
  g.rotation.y = faceDir > 0 ? 0 : Math.PI;

  // 1. Tripod Cinema Turret Pedestal with 3 Radial Buttresses, Azimuth Gear Ring & Coolant Manifold
  const hubFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 0.24, 16), b.gunmetal);
  hubFoot.position.y = 0.12;
  hubFoot.castShadow = true;
  const azimuthGear = buildToothedGearWheel(0.54, 0.045, 0.07, 18, 6, b.brass, b.gunmetal);
  azimuthGear.rotation.x = Math.PI / 2;
  azimuthGear.position.y = 0.28;
  g.add(hubFoot, azimuthGear);

  for (let ti = 0; ti < 3; ti++) {
    const a = (ti / 3) * Math.PI * 2 + Math.PI / 6;
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 1.05, 0.06, Math.sin(a) * 1.05),
      new THREE.Vector3(Math.cos(a) * 0.72, 0.55, Math.sin(a) * 0.72),
      new THREE.Vector3(Math.cos(a) * 0.34, 0.95, Math.sin(a) * 0.34),
    ]);
    const legTube = new THREE.Mesh(new THREE.TubeGeometry(legCurve, 14, 0.075, 10, false), b.gunmetal);
    legTube.castShadow = true;
    const footPad = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.08, 12), b.brass);
    footPad.position.set(Math.cos(a) * 1.05, 0.04, Math.sin(a) * 1.05);
    g.add(legTube, footPad);
  }

  const colCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.12, 16), b.brass);
  colCollar.position.y = 0.98;
  const axleMast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.20, 2.28, 14), b.titanium);
  axleMast.position.y = 2.08;
  g.add(colCollar, axleMast);

  // Twin parallel vertical brass guide rods + worm-gear collar around mast
  for (const gx of [-0.26, 0.26]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 2.10, 10), b.copper);
    rod.position.set(gx, 2.04, 0);
    g.add(rod);
  }

  // 2. Precision Optical Zoetrope Drum with 10 Framed Storyboard Panes, 20 Shutter Slats & Tension Spiders
  const drumGroup = new THREE.Group();
  drumGroup.position.y = 1.92;

  const drumTopRing = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.052, 10, 40), b.brass);
  drumTopRing.rotation.x = Math.PI / 2;
  drumTopRing.position.y = 0.64;
  const drumBotRing = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.052, 10, 40), b.brass);
  drumBotRing.rotation.x = Math.PI / 2;
  drumBotRing.position.y = -0.64;
  const drumMidRing = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.024, 8, 40), b.titanium);
  drumMidRing.rotation.x = Math.PI / 2;

  // Inner Xenon Arc Lamp Core & Glass Diffuser Sleeve + Top/Bottom Spoke Tension Spiders
  const lampCore = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.18, 16), accentMat);
  const lampSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 1.24, 18), b.cyanGlass);
  lampSleeve.renderOrder = 2;
  drumGroup.add(drumTopRing, drumBotRing, drumMidRing, lampCore, lampSleeve);

  for (const sy of [-0.62, 0.62]) {
    for (let sp = 0; sp < 5; sp++) {
      const sa = (sp / 5) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.36, 8), b.brass);
      spoke.rotation.z = Math.PI / 2;
      spoke.rotation.y = sa;
      spoke.position.set(Math.cos(sa) * 0.68, sy, Math.sin(sa) * 0.68);
      drumGroup.add(spoke);
    }
  }

  const frameCount = 10;
  for (let i = 0; i < frameCount; i++) {
    const a = (i / frameCount) * Math.PI * 2;
    const fg = new THREE.Group();
    fg.position.set(Math.cos(a) * 1.38, 0, Math.sin(a) * 1.38);
    fg.rotation.y = -a + Math.PI / 2;

    const backing = new THREE.Mesh(new THREE.BoxGeometry(0.64, 1.18, 0.042), b.gunmetal);
    const frameRim = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.22, 0.022), b.brass);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 1.02), b.storyStripMat);
    pane.position.z = 0.026;
    const paneBack = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 1.02), b.storyStripMat);
    paneBack.position.z = -0.026;
    paneBack.rotation.y = Math.PI;
    fg.add(backing, frameRim, pane, paneBack);

    // Sprocket divider shutter stile between panels
    const sa = a + Math.PI / frameCount;
    const stile = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.28, 0.085), b.brass);
    stile.position.set(Math.cos(sa) * 1.38, 0, Math.sin(sa) * 1.38);
    stile.rotation.y = -sa + Math.PI / 2;
    drumGroup.add(fg, stile);
  }
  g.add(drumGroup);

  // 3. Sculpted Clockwork Cinema Camera Head (Replaces plain box in image_a81c50b3.png!)
  const headY = 3.44;
  const cameraHead = new THREE.Group();
  cameraHead.position.set(0, headY, 0);

  // Beveled stepped silhouette chassis (side-extruded cinema camera housing)
  const bodyProfile = new THREE.Shape();
  bodyProfile.moveTo(-0.46, -0.34);
  bodyProfile.lineTo(0.40, -0.34);
  bodyProfile.lineTo(0.46, -0.22);
  bodyProfile.lineTo(0.46, 0.24);
  bodyProfile.lineTo(0.32, 0.36);
  bodyProfile.lineTo(-0.28, 0.36);
  bodyProfile.lineTo(-0.46, 0.18);
  bodyProfile.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(bodyProfile, {
    depth: 0.72,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 2,
  });
  bodyGeo.rotateY(Math.PI / 2);
  bodyGeo.translate(-0.36, 0, 0);
  const projectorChassis = new THREE.Mesh(bodyGeo, b.gunmetal);
  projectorChassis.castShadow = true;
  cameraHead.add(projectorChassis);

  // Brass shoulder trim rails + top optical viewfinder loupe & carry handle
  for (const sx of [-0.41, 0.41]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.90), b.brass);
    rail.position.set(sx, 0.26, -0.02);
    cameraHead.add(rail);
  }
  const carryHandle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.56), b.titanium);
  carryHandle.position.set(-0.22, 0.48, -0.05);
  for (const hz of [-0.26, 0.16]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 8), b.brass);
    post.position.set(-0.22, 0.40, hz);
    cameraHead.add(post);
  }
  // Optical Viewfinder Eyepiece on right shoulder
  const vfBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.42, 12), b.titanium);
  vfBarrel.rotation.x = Math.PI / 2;
  vfBarrel.position.set(0.46, 0.18, -0.10);
  const vfCup = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.068, 0.10, 12), b.gunmetal);
  vfCup.rotation.x = Math.PI / 2;
  vfCup.position.set(0.46, 0.18, -0.34);
  cameraHead.add(carryHandle, vfBarrel, vfCup);

  // Rear Slotted Copper Heat-Sink Fins (-Z)
  for (let ri = -3; ri <= 3; ri++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.52, 0.16), b.copper);
    fin.position.set(ri * 0.10, -0.02, -0.52);
    cameraHead.add(fin);
  }

  // Side Visible Brass Clockwork Gear Train Window (Left & Right sides)
  const sideGearGroup = new THREE.Group();
  for (const sx of [-0.44, 0.44]) {
    const winRim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.022, 8, 24), b.brass);
    winRim.rotation.y = Math.PI / 2;
    winRim.position.set(sx, -0.04, 0.04);
    const gear = buildToothedGearWheel(0.18, 0.024, 0.032, 12, 4, sx < 0 ? b.brass : b.titanium, b.gunmetal);
    gear.rotation.y = Math.PI / 2;
    gear.position.set(sx * 1.03, -0.04, 0.04);
    sideGearGroup.add(gear);
    cameraHead.add(winRim);
  }
  cameraHead.add(sideGearGroup);

  // 5-Stage Anodized Cinema Telephoto Lens Barrel + Knurled Focus Gear Ring + 4-Flap Matte Box Hood
  const mountFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.35, 0.12, 20), b.brass);
  mountFlange.rotation.x = Math.PI / 2;
  mountFlange.position.set(0, 0, 0.50);

  const midBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.29, 0.38, 20), b.gunmetal);
  midBarrel.rotation.x = Math.PI / 2;
  midBarrel.position.set(0, 0, 0.72);

  const knurlRing = buildToothedGearWheel(0.275, 0.028, 0.09, 20, 4, b.brass, b.gunmetal);
  knurlRing.position.set(0, 0, 0.68);

  const frontRing = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.18, 20), b.titanium);
  frontRing.rotation.x = Math.PI / 2;
  frontRing.position.set(0, 0, 0.96);

  const lensGlass = new THREE.Mesh(new THREE.SphereGeometry(0.21, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.45), accentMat);
  lensGlass.rotation.x = Math.PI / 2;
  lensGlass.position.set(0, 0, 0.96);

  // Matte-Box Sun Hood + 4 Hinged Barn-Door Flaps
  const hoodRim = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.52, 0.14), b.gunmetal);
  hoodRim.position.set(0, 0, 1.08);
  const flapAngles: Array<[number, number, number, number, number]> = [
    [0, 0.31, 0.56, 0.16, -0.38], // top
    [0, -0.31, 0.56, 0.16, 0.38], // bottom
    [-0.36, 0, 0.16, 0.46, 0], // left
    [0.36, 0, 0.16, 0.46, 0], // right
  ];
  for (const [fx, fy, fw, fh, tiltX] of flapAngles) {
    const flap = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.025), b.gunmetal);
    flap.position.set(fx, fy, 1.20);
    flap.rotation.x = tiltX;
    if (fy === 0) flap.rotation.y = fx < 0 ? 0.38 : -0.38;
    cameraHead.add(flap);
  }
  cameraHead.add(mountFlange, midBarrel, knurlRing, frontRing, lensGlass, hoodRim);
  g.add(cameraHead);

  // Feathered Additive Volumetric Projection Beam + Hovering Dual-Layer YOLOv8 Optical Reticle
  const beamCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.84, 1.38, 24, 1, true),
    getSoftConeBeamMat(mats.textures, 'aniflow-proj', spec.accent, 0.24),
  );
  beamCone.rotation.x = -Math.PI / 2;
  beamCone.position.set(0, headY, 1.78);
  beamCone.renderOrder = 3;
  g.add(beamCone);

  const reticleG = new THREE.Group();
  reticleG.position.set(0, headY, 2.28);
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const hArm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.042, 0.042), accentMat);
      hArm.position.set(sx * 0.44, sy * 0.50, 0);
      const vArm = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.24, 0.042), accentMat);
      vArm.position.set(sx * 0.54, sy * 0.40, 0);
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), b.brass);
      dot.position.set(sx * 0.54, sy * 0.50, 0);
      reticleG.add(hArm, vArm, dot);
    }
  }
  const scanLine = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.025, 0.025), accentMat);
  reticleG.add(scanLine);

  // 4. Twin 7-Spoke Perforated Brass Cinema Film Reels + Idler Rollers + Spline Film Strip
  const makeDetailedReel = (rx: number) => {
    const rG = new THREE.Group();
    rG.position.set(rx, headY + 0.84, -0.02);
    const flangeF = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.046, 10, 28), b.brass);
    flangeF.position.z = 0.085;
    const flangeB = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.046, 10, 28), b.brass);
    flangeB.position.z = -0.085;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.20, 14), b.titanium);
    hub.rotation.x = Math.PI / 2;
    const filmRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.13, 24), b.gunmetal);
    filmRoll.rotation.x = Math.PI / 2;
    const lockNut = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.24, 6), b.brass);
    lockNut.rotation.x = Math.PI / 2;
    rG.add(flangeF, flangeB, hub, filmRoll, lockNut);
    for (let s = 0; s < 7; s++) {
      const a = (s / 7) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.46, 0.022), b.titanium);
      spoke.position.set(Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0.085);
      spoke.rotation.z = a - Math.PI / 2;
      const spokeB = spoke.clone();
      spokeB.position.z = -0.085;
      rG.add(spoke, spokeB);
    }
    return rG;
  };
  const leftReel = makeDetailedReel(-0.58);
  const rightReel = makeDetailedReel(0.58);

  // Idler tension rollers + curved spline film ribbon
  for (const ix of [-0.34, 0.34]) {
    const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.16, 12), b.brass);
    roller.rotation.x = Math.PI / 2;
    roller.position.set(ix, headY + 0.44, -0.02);
    g.add(roller);
  }
  const filmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.58, headY + 0.40, -0.02),
    new THREE.Vector3(-0.34, headY + 0.38, -0.02),
    new THREE.Vector3(0.0, headY + 0.36, -0.02),
    new THREE.Vector3(0.34, headY + 0.38, -0.02),
    new THREE.Vector3(0.58, headY + 0.40, -0.02),
  ]);
  const filmRibbon = new THREE.Mesh(new THREE.TubeGeometry(filmCurve, 20, 0.024, 6, false), b.gunmetal);
  g.add(filmRibbon);

  const animGroup = new THREE.Group();
  animGroup.add(drumGroup, leftReel, rightReel, reticleG, sideGearGroup);
  g.add(animGroup);

  addAnimatedGroup(animatedNodes, animGroup, ({ elapsed }) => {
    drumGroup.rotation.y = elapsed * 0.42;
    leftReel.rotation.z = -elapsed * 1.35;
    rightReel.rotation.z = -elapsed * 1.35;
    reticleG.rotation.z = Math.sin(elapsed * 0.8) * 0.07;
    scanLine.position.y = Math.sin(elapsed * 2.4) * 0.36;
    const pulse = 1 + Math.sin(elapsed * 2.2) * 0.05;
    reticleG.scale.set(pulse, pulse, 1);
  });

  court.add(g);
}

/**
 * PROJECT 2: AgentVault — 12-Blade Watchmaker Iris Firewall, Stepped Hydraulic Dampers & Ed25519 Core
 * Fixes piston/gauge clipping (`image_3a706ca7.png`), removes disconnected arcs & white glare (`image_fbf0835c.png`).
 */
function buildAgentVaultSculpture(
  court: THREE.Group,
  spec: ProjectPavilionSpec,
  b: FoundryMaterialBundle,
  mats: PortfolioCampusMaterials,
  animatedNodes: THREE.Object3D[],
): void {
  const faceDir = spec.lz < 0 ? 1 : -1;
  const stageZ = -faceDir * 0.42;
  const accentMat = getAccentMat(mats.textures, 'agentvault-glow', spec.accent, 0.44);
  const crimsonAlloy = getAnodizedAlloyMat(mats.textures, 'agentvault-alloy', spec.accent);

  const g = new THREE.Group();
  g.position.set(0, 0.49, stageZ);
  g.rotation.y = faceDir > 0 ? 0 : Math.PI;

  const vaultCenterY = 2.52;
  const ringR = 1.66;

  // Twin Multi-Tier Chamfered Trunnion Pedestals + Two-Stage Hydraulic Dampers + Dedicated Offset Gauge Manifold
  for (const sx of [-1, 1]) {
    const cradleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 1.62, 0.14, 0),
      new THREE.Vector3(sx * 1.98, 1.22, 0),
      new THREE.Vector3(sx * 1.72, 2.42, 0),
    ]);
    const cradle = new THREE.Mesh(new THREE.TubeGeometry(cradleCurve, 20, 0.135, 10, false), b.gunmetal);
    cradle.castShadow = true;

    // Chamfered 2-Tier Beveled Trunnion Shoe + 4 Hex Anchor Bolts (Replaces plain box in image_3a706ca7.png)
    const shoeBase = new THREE.Mesh(makeChamferedSlabGeometry(0.30, 0.28, 0.08, 0.13, 0.022), b.gunmetal);
    shoeBase.position.set(sx * 1.62, 0, 0);
    shoeBase.castShadow = true;
    const shoeBrass = new THREE.Mesh(makeChamferedSlabGeometry(0.22, 0.20, 0.06, 0.09, 0.016), b.brass);
    shoeBrass.position.set(sx * 1.62, 0.13, 0);
    for (const bx of [-0.20, 0.20]) {
      for (const bz of [-0.18, 0.18]) {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 6), b.titanium);
        bolt.position.set(sx * 1.62 + bx, 0.15, bz);
        g.add(bolt);
      }
    }

    // Two-Stage Stepped Hydraulic Damper anchored cleanly on inner trunnion shoulder (x = sx*1.32 -> zero gauge clipping)
    const damperStart = new THREE.Vector3(sx * 1.32, 0.18, 0);
    const damperEnd = new THREE.Vector3(sx * 1.88, 1.28, 0);
    const damperDir = damperEnd.clone().sub(damperStart);
    const damperLen = damperDir.length();
    const damperG = new THREE.Group();
    damperG.position.copy(damperStart.clone().add(damperEnd).multiplyScalar(0.5));
    damperG.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), damperDir.clone().normalize());

    const outerBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.074, damperLen * 0.56, 12), b.copper);
    outerBarrel.position.y = -damperLen * 0.18;
    const glandNut = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.08, 6), b.brass);
    glandNut.position.y = damperLen * 0.08;
    const pistonRod = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, damperLen * 0.52, 10), b.titanium);
    pistonRod.position.y = damperLen * 0.24;
    const clevisPinA = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.16, 10), b.brass);
    clevisPinA.rotation.x = Math.PI / 2;
    clevisPinA.position.y = -damperLen * 0.48;
    const clevisPinB = clevisPinA.clone();
    clevisPinB.position.y = damperLen * 0.48;
    damperG.add(outerBarrel, glandNut, pistonRod, clevisPinA, clevisPinB);

    // Independent Front Pressure Telemetry Manifold Pod (cleanly offset forward at z = +0.36)
    const podG = new THREE.Group();
    podG.position.set(sx * 1.36, 0.16, 0.36);
    const podPed = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.125, 0.28, 8), b.gunmetal);
    const podCap = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.06, 12), b.brass);
    podCap.position.y = 0.15;
    const gaugeBody = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 14), b.brass);
    gaugeBody.rotation.x = Math.PI / 2;
    gaugeBody.position.set(0, 0.24, 0.04);
    const gaugeFace = new THREE.Mesh(new THREE.CircleGeometry(0.088, 16), b.gaugeDialMat);
    gaugeFace.position.set(0, 0.24, 0.078);
    // Brass Needle Valve Wheel + Capillary Tube connecting cleanly into trunnion base
    const valveStem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 8), b.titanium);
    valveStem.position.set(sx * 0.12, 0.15, 0);
    valveStem.rotation.z = sx * 0.9;
    const handWheel = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.011, 6, 14), b.copper);
    handWheel.rotation.y = Math.PI / 2;
    handWheel.position.set(sx * 0.17, 0.17, 0);
    const feedLineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.08, -0.04),
      new THREE.Vector3(sx * 0.08, 0.08, -0.18),
      new THREE.Vector3(sx * 0.22, 0.12, -0.34),
    ]);
    const feedLine = new THREE.Mesh(new THREE.TubeGeometry(feedLineCurve, 10, 0.016, 6, false), b.copper);
    podG.add(podPed, podCap, gaugeBody, gaugeFace, valveStem, handWheel, feedLine);

    g.add(cradle, shoeBase, shoeBrass, damperG, podG);
  }

  // Rear Diagonal Structural Stay Frame anchoring bulkhead back onto rear of dais (-Z)
  for (const sx of [-1, 1]) {
    const stayCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 1.15, 0.04, -1.05),
      new THREE.Vector3(sx * 1.38, 1.35, -0.62),
      new THREE.Vector3(sx * 1.50, 2.38, -0.18),
    ]);
    const stay = new THREE.Mesh(new THREE.TubeGeometry(stayCurve, 16, 0.068, 8, false), b.titanium);
    const stayShoe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.12, 8), b.brass);
    stayShoe.position.set(sx * 1.15, 0.06, -1.05);
    g.add(stay, stayShoe);
  }

  // Machined Multi-Ring Vault Bulkhead + Copper Thermal Coil + BoltedClamp Dogs + Rear Exhaust Louvers
  const mainBulkhead = new THREE.Mesh(new THREE.TorusGeometry(ringR, 0.21, 14, 42), b.gunmetal);
  mainBulkhead.position.y = vaultCenterY;
  mainBulkhead.castShadow = true;
  const brassBezelF = new THREE.Mesh(new THREE.TorusGeometry(ringR - 0.17, 0.044, 8, 42), b.brass);
  brassBezelF.position.set(0, vaultCenterY, 0.18);
  const brassBezelB = new THREE.Mesh(new THREE.TorusGeometry(ringR - 0.17, 0.044, 8, 42), b.brass);
  brassBezelB.position.set(0, vaultCenterY, -0.18);
  const rearCopperRing = new THREE.Mesh(new THREE.TorusGeometry(ringR + 0.06, 0.055, 8, 42), b.copper);
  rearCopperRing.position.set(0, vaultCenterY, -0.19);
  const frontPolicyLine = new THREE.Mesh(new THREE.TorusGeometry(ringR, 0.022, 8, 42), accentMat);
  frontPolicyLine.position.set(0, vaultCenterY, 0.205);
  g.add(mainBulkhead, brassBezelF, brassBezelB, rearCopperRing, frontPolicyLine);

  // 16 Socket-Head Bulkhead Cap Bolts + 8 Armored Radial Policy Clamps
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const capBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.44, 6), b.brass);
    capBolt.rotation.x = Math.PI / 2;
    capBolt.position.set(Math.cos(a) * ringR, vaultCenterY + Math.sin(a) * ringR, 0);
    g.add(capBolt);

    if (i % 2 === 0) {
      const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.30, 0.50), crimsonAlloy);
      clamp.position.set(Math.cos(a) * (ringR + 0.15), vaultCenterY + Math.sin(a) * (ringR + 0.15), 0);
      clamp.rotation.z = a - Math.PI / 2;
      const clampPin = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.54, 8), b.brass);
      clampPin.rotation.x = Math.PI / 2;
      clampPin.position.set(Math.cos(a) * (ringR + 0.15), vaultCenterY + Math.sin(a) * (ringR + 0.15), 0);
      g.add(clamp, clampPin);
    }
  }

  // Kinetic Watchmaker Iris Assembly: 12 Multi-Tone Chamfered Blades + Linked Actuation Ring + Structurally Supported Deflectors
  const kineticG = new THREE.Group();
  kineticG.position.y = vaultCenterY;

  const actuationTrack = buildToothedGearWheel(ringR - 0.30, 0.036, 0.045, 24, 0, b.brass, b.brass);
  actuationTrack.position.z = -0.055;
  kineticG.add(actuationTrack);

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0);
  bladeShape.lineTo(-0.32, 0.56);
  bladeShape.lineTo(-0.54, 0.36);
  bladeShape.lineTo(-0.18, -0.06);
  bladeShape.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.042,
    bevelEnabled: true,
    bevelThickness: 0.010,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  bladeGeo.translate(0, 0, -0.021);

  const irisBlades: THREE.Group[] = [];
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    const zLayer = k % 2 === 0 ? 0.028 : -0.028;
    const pivot = new THREE.Group();
    pivot.position.set(Math.cos(a) * 1.24, Math.sin(a) * 1.24, zLayer);
    pivot.rotation.z = a;
    const blade = new THREE.Mesh(bladeGeo, k % 2 === 0 ? b.gunmetal : crimsonAlloy);
    const spineRib = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.028, 0.056), b.brass);
    spineRib.position.set(-0.24, 0.24, 0);
    spineRib.rotation.z = -0.82;
    const pivotCap = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.088, 10), b.brass);
    pivotCap.rotation.x = Math.PI / 2;
    const bladeEdge = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.024, 0.054), accentMat);
    bladeEdge.position.set(-0.34, 0.16, 0);
    bladeEdge.rotation.z = -0.78;
    pivot.add(blade, spineRib, pivotCap, bladeEdge);
    irisBlades.push(pivot);
    kineticG.add(pivot);
  }

  // 3-Layer Ed25519 Containment Core (Compact Core Clearing Swept Iris Aperture >= 0.57m)
  const coreWrapper = new THREE.Group();
  const cryptoHeart = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 0), accentMat);
  const innerGlass = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), b.crimsonGlass);
  const polyCage = new THREE.Group();
  for (const rotAxis of [
    [0, 0, 0],
    [Math.PI / 2, 0, 0],
    [0, Math.PI / 2, 0],
  ] as Array<[number, number, number]>) {
    const cageLoop = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.020, 6, 4), b.titanium);
    cageLoop.rotation.set(rotAxis[0], rotAxis[1], rotAxis[2]);
    polyCage.add(cageLoop);
  }
  const gimbalBrass = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.025, 8, 28), b.brass);
  for (let gi = 0; gi < 4; gi++) {
    const ga = (gi * Math.PI) / 2;
    const node = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.07, 8), b.copper);
    node.position.set(Math.cos(ga) * 0.49, Math.sin(ga) * 0.49, 0);
    node.rotation.z = ga;
    gimbalBrass.add(node);
  }
  coreWrapper.add(cryptoHeart, innerGlass, polyCage, gimbalBrass);
  kineticG.add(coreWrapper);

  // 8 Stationary Bronze Roller-Guide Yokes mounted on Bulkhead Clamps supporting Outer Track
  for (let ri = 0; ri < 8; ri++) {
    const a = (ri / 8) * Math.PI * 2;
    const yokeArm = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.14, 0.28), b.brass);
    yokeArm.position.set(Math.cos(a) * (ringR + 0.30), vaultCenterY + Math.sin(a) * (ringR + 0.30), 0.14);
    yokeArm.rotation.z = a - Math.PI / 2;
    const guideRoller = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.06, 10), b.copper);
    guideRoller.rotation.x = Math.PI / 2;
    guideRoller.position.set(Math.cos(a) * (ringR + 0.35), vaultCenterY + Math.sin(a) * (ringR + 0.35), 0.25);
    g.add(yokeArm, guideRoller);
  }

  // Front-Track Counter-Rotating Armored Deflector Assembly (clears cradle arms & bulkhead clamps completely)
  const outerShieldFrame = new THREE.Group();
  outerShieldFrame.position.z = 0.25;
  const carrierRing = new THREE.Mesh(new THREE.TorusGeometry(ringR + 0.40, 0.028, 8, 44), b.titanium);
  outerShieldFrame.add(carrierRing);
  for (let s = 0; s < 4; s++) {
    const sa = (s * Math.PI) / 2 + Math.PI / 4;
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(ringR + 0.50, 0.046, 8, 20, Math.PI * 0.34),
      s % 2 === 0 ? crimsonAlloy : b.brass,
    );
    arc.rotation.z = sa - Math.PI * 0.17;
    outerShieldFrame.add(arc);
    for (const endOff of [-Math.PI * 0.15, 0, Math.PI * 0.15]) {
      const pa = sa + endOff;
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.13, 8), b.brass);
      strut.position.set(Math.cos(pa) * (ringR + 0.45), Math.sin(pa) * (ringR + 0.45), 0);
      strut.rotation.z = pa - Math.PI / 2;
      outerShieldFrame.add(strut);
    }
  }
  kineticG.add(outerShieldFrame);
  g.add(kineticG);

  addAnimatedGroup(animatedNodes, kineticG, ({ elapsed }) => {
    const irisSwing = 0.18 + Math.sin(elapsed * 1.35) * 0.16;
    for (let k = 0; k < irisBlades.length; k++) {
      irisBlades[k].rotation.z = (k / 12) * Math.PI * 2 + irisSwing;
    }
    actuationTrack.rotation.z = irisSwing * 1.5;
    cryptoHeart.rotation.y = elapsed * 0.9;
    cryptoHeart.rotation.x = elapsed * 0.5;
    innerGlass.rotation.y = -elapsed * 0.65;
    polyCage.rotation.x = -elapsed * 0.55;
    polyCage.rotation.z = elapsed * 0.38;
    gimbalBrass.rotation.x = elapsed * 0.72;
    gimbalBrass.rotation.y = -elapsed * 0.48;
    outerShieldFrame.rotation.z = elapsed * 0.28;
  });

  court.add(g);
}

/**
 * PROJECT 3: Limen — System-One Threshold Gate with Interlock Shutters & Phase Collector Dishes
 */
function buildLimenSculpture(
  court: THREE.Group,
  spec: ProjectPavilionSpec,
  b: FoundryMaterialBundle,
  mats: PortfolioCampusMaterials,
  animatedNodes: THREE.Object3D[],
): void {
  const faceDir = spec.lz < 0 ? 1 : -1;
  const stageZ = -faceDir * 0.42;
  const accentMat = getAccentMat(mats.textures, 'limen-glow', spec.accent, 0.44);
  const emeraldAlloy = getAnodizedAlloyMat(mats.textures, 'limen-alloy', spec.accent);

  const g = new THREE.Group();
  g.position.set(0, 0.49, stageZ);
  g.rotation.y = faceDir > 0 ? 0 : Math.PI;

  const shutters: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const pylonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 1.66, 0, 0),
      new THREE.Vector3(sx * 1.54, 1.55, 0),
      new THREE.Vector3(sx * 1.12, 3.25, 0),
      new THREE.Vector3(sx * 0.12, 4.38, 0),
    ]);
    const pylon = new THREE.Mesh(new THREE.TubeGeometry(pylonCurve, 24, 0.165, 10, false), b.titanium);
    pylon.castShadow = true;
    const baseFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.30, 8), b.gunmetal);
    baseFoot.position.set(sx * 1.66, 0.15, 0);
    const footCollar = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.032, 8, 18), b.brass);
    footCollar.rotation.x = Math.PI / 2;
    footCollar.position.set(sx * 1.66, 0.32, 0);
    g.add(pylon, baseFoot, footCollar);

    // Brass harmonic damper collars along arch pylon
    for (const [hx, hy] of [
      [1.56, 1.25],
      [1.36, 2.42],
      [0.82, 3.65],
    ]) {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.12, 12), b.brass);
      collar.position.set(sx * hx, hy, 0);
      g.add(collar);
    }

    // Parabolic Phase-Array Collector Dish mounted at shoulder of pylon aimed inward at prism
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.12, 0.16, 16), b.copper);
    dish.position.set(sx * 1.38, 2.42, 0.14);
    dish.rotation.z = sx * (Math.PI / 2 + 0.18);
    const feedTip = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), accentMat);
    feedTip.position.set(sx * 1.18, 2.38, 0.14);
    g.add(dish, feedTip);

    // Internal Guide Rail Track + Mechanical Policy Interlock Shutter
    const trackRod = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.85, 0.08), b.brass);
    trackRod.position.set(sx * 1.18, 1.75, 0);
    g.add(trackRod);

    const shutterG = new THREE.Group();
    shutterG.position.set(sx * 0.96, 1.85, 0);
    const gatePlate = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.12), emeraldAlloy);
    const gateTrim = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.15), b.brass);
    gateTrim.position.y = 0.08;
    const gateBeacon = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.032, 0.14), accentMat);
    gateBeacon.position.y = -0.06;
    shutterG.add(gatePlate, gateTrim, gateBeacon);
    shutters.push(shutterG);
    g.add(shutterG);

    const branchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.36, 2.25, 0),
      new THREE.Vector3(sx * 1.05, 1.75, 0),
      new THREE.Vector3(sx * 1.25, 0.85, 0),
      new THREE.Vector3(sx * 1.25, 0.22, 0),
    ]);
    const branchTube = new THREE.Mesh(
      new THREE.TubeGeometry(branchCurve, 18, 0.052, 8, false),
      sx < 0 ? b.emeraldGlass : b.copper,
    );
    const manifold = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.25, 0.24, 12), b.brass);
    manifold.position.set(sx * 1.25, 0.12, 0);
    const gaugeHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.06, 12), b.gunmetal);
    gaugeHousing.rotation.x = Math.PI / 2;
    gaugeHousing.position.set(sx * 1.25, 0.14, 0.24);
    const gaugeFace = new THREE.Mesh(new THREE.CircleGeometry(0.08, 14), b.gaugeDialMat);
    gaugeFace.position.set(sx * 1.25, 0.14, 0.275);
    g.add(branchTube, manifold, gaugeHousing, gaugeFace);
  }

  // Ornate Keystone Crown + Cross-Beam Balance Bar + Counterweights
  const keystone = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), b.brass);
  keystone.position.set(0, 4.38, 0);
  const keystoneRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.032, 8, 24), emeraldAlloy);
  keystoneRing.position.set(0, 4.38, 0);
  const beamBar = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.09, 0.14), b.gunmetal);
  beamBar.position.set(0, 3.56, 0);
  g.add(keystone, keystoneRing, beamBar);

  // Kinetic Scanner Bar + Counter-Tilted Gimbal Rings + Emerald Prism
  const animG = new THREE.Group();
  const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.44, 0), accentMat);
  prism.position.set(0, 2.25, 0);
  const prismShell = new THREE.Mesh(new THREE.OctahedronGeometry(0.60, 0), b.emeraldGlass);
  prismShell.position.set(0, 2.25, 0);
  const scanRing = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.038, 8, 28), b.brass);
  scanRing.rotation.x = Math.PI / 2;
  scanRing.position.set(0, 2.25, 0);
  const scanRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.028, 8, 24), b.titanium);
  scanRing2.rotation.y = Math.PI / 3;
  scanRing2.position.set(0, 2.25, 0);

  const sweepGroup = new THREE.Group();
  sweepGroup.position.set(0, 1.85, 0);
  const laserSweepBar = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.036, 0.056), accentMat);
  sweepGroup.add(laserSweepBar);
  for (const ex of [-0.92, 0.92]) {
    const emitterHead = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.18, 10), b.brass);
    emitterHead.rotation.z = Math.PI / 2;
    emitterHead.position.set(ex, 0, 0);
    sweepGroup.add(emitterHead);
  }
  animG.add(prism, prismShell, scanRing, scanRing2, sweepGroup);
  g.add(animG);

  addAnimatedGroup(animatedNodes, animG, ({ elapsed }) => {
    prism.rotation.y = elapsed * 0.95;
    prismShell.rotation.y = -elapsed * 0.62;
    scanRing.rotation.z = Math.sin(elapsed * 0.8) * 0.35;
    scanRing2.rotation.x = elapsed * 0.52;
    const sweepY = 1.85 + Math.sin(elapsed * 1.65) * 0.88;
    sweepGroup.position.y = sweepY;
    for (let si = 0; si < shutters.length; si++) {
      shutters[si].position.y = sweepY;
    }
  });

  court.add(g);
}

/**
 * PROJECT 4: burn — ULP 1.0 Chronometer Token Ledger Orrery, Escapement Wheel & Caliper Abacus Columns
 */
function buildBurnSculpture(
  court: THREE.Group,
  spec: ProjectPavilionSpec,
  b: FoundryMaterialBundle,
  mats: PortfolioCampusMaterials,
  animatedNodes: THREE.Object3D[],
): void {
  const faceDir = spec.lz < 0 ? 1 : -1;
  const stageZ = -faceDir * 0.42;
  const accentMat = getAccentMat(mats.textures, 'burn-glow', spec.accent, 0.44);
  const amberAlloy = getAnodizedAlloyMat(mats.textures, 'burn-alloy', spec.accent);

  const g = new THREE.Group();
  g.position.set(0, 0.49, stageZ);
  g.rotation.y = faceDir > 0 ? 0 : Math.PI;

  for (const sx of [-1, 1]) {
    const shoeF = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.10, 8), b.brass);
    shoeF.position.set(sx * 1.15, 0.05, 0.62);
    const shoeB = shoeF.clone();
    shoeB.position.set(sx * 1.15, 0.05, -0.62);
    const legF = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.35, 0.22), b.gunmetal);
    legF.position.set(sx * 1.15, 1.12, 0.36);
    legF.rotation.x = -0.22;
    legF.castShadow = true;
    const legB = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.35, 0.22), b.gunmetal);
    legB.position.set(sx * 1.15, 1.12, -0.36);
    legB.rotation.x = 0.22;
    legB.castShadow = true;
    const axleBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.32, 12), b.brass);
    axleBoss.rotation.z = Math.PI / 2;
    axleBoss.position.set(sx * 1.15, 2.28, 0);
    const crossStrut = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 0.88), b.brass);
    crossStrut.position.set(sx * 1.15, 1.10, 0);
    g.add(shoeF, shoeB, legF, legB, axleBoss, crossStrut);
  }

  // Inclined Chronometer Dial Assembly with Exposed Skeleton Escapement Sub-Dial
  const dialPlane = new THREE.Group();
  dialPlane.position.set(0, 2.35, 0);
  dialPlane.rotation.x = -0.42;

  const dialPlate = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.48, 0.12, 32), b.obsidianGlass);
  dialPlate.rotation.x = Math.PI / 2;
  const outerRim = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.088, 10, 36), b.brass);
  const subBezel = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.024, 8, 24), b.copper);
  subBezel.position.set(0, -0.78, 0.13);
  dialPlane.add(dialPlate, outerRim, subBezel);

  for (let ti = 0; ti < 12; ti++) {
    const a = (ti / 12) * Math.PI * 2;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.18, 0.045), b.brass);
    tick.position.set(Math.cos(a) * 1.24, Math.sin(a) * 1.24, 0.075);
    tick.rotation.z = a - Math.PI / 2;
    dialPlane.add(tick);
  }

  const gear1 = buildToothedGearWheel(0.86, 0.042, 0.036, 24, 6, b.titanium, b.brass);
  gear1.position.z = 0.090;
  const gear2 = buildToothedGearWheel(0.52, 0.034, 0.036, 16, 5, b.brass, b.gunmetal);
  gear2.position.z = 0.132;
  const escapementWheel = buildToothedGearWheel(0.26, 0.024, 0.032, 12, 4, amberAlloy, b.brass);
  escapementWheel.position.set(0, -0.78, 0.13);
  const ringGlow = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.024, 8, 28), accentMat);
  ringGlow.position.z = 0.115;

  const needleGroup = new THREE.Group();
  needleGroup.position.z = 0.175;
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.052, 1.08, 0.03), accentMat);
  needle.position.y = 0.36;
  const needleTail = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), b.brass);
  needleTail.position.y = -0.28;
  const needleHub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.07, 16), b.brass);
  needleHub.rotation.x = Math.PI / 2;
  needleGroup.add(needle, needleTail, needleHub);

  dialPlane.add(gear1, gear2, escapementWheel, ringGlow, needleGroup);
  g.add(dialPlane);

  // 4 Vertical Token-Abacus Columns with Graduated Caliper Notches & Moving Amber Ledger Sleeves
  const abacusCollars: THREE.Mesh[] = [];
  for (let ai = 0; ai < 4; ai++) {
    const ax = -1.65 + (ai < 2 ? ai * 0.34 : 2.30 + (ai - 2) * 0.34);
    const baseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.14, 12), b.brass);
    baseCollar.position.set(ax, 0.07, 0.35);
    const colRod = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 2.08, 10), b.titanium);
    colRod.position.set(ax, 1.04, 0.35);
    const capTop = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), b.brass);
    capTop.position.set(ax, 2.10, 0.35);
    for (let bi = 0; bi < 3; bi++) {
      const bead = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.025, 8, 14), b.copper);
      bead.rotation.x = Math.PI / 2;
      bead.position.set(ax, 0.24 + bi * 0.09, 0.35);
      g.add(bead);
    }
    for (let gi = 0; gi < 6; gi++) {
      const tickRing = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.008, 6, 12), b.brass);
      tickRing.rotation.x = Math.PI / 2;
      tickRing.position.set(ax, 0.62 + gi * 0.24, 0.35);
      g.add(tickRing);
    }
    const tokenCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.19, 14), amberAlloy);
    tokenCollar.position.set(ax, 1.05, 0.35);
    tokenCollar.userData.noMerge = true;
    const collarRim = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.016, 6, 14), accentMat);
    collarRim.rotation.x = Math.PI / 2;
    tokenCollar.add(collarRim);
    abacusCollars.push(tokenCollar);
    g.add(baseCollar, colRod, capTop, tokenCollar);
  }

  const animRoot = new THREE.Group();
  gear1.userData.noMerge = true;
  gear2.userData.noMerge = true;
  escapementWheel.userData.noMerge = true;
  needleGroup.userData.noMerge = true;
  animRoot.add(dialPlane);
  g.add(animRoot);

  addAnimatedGroup(animatedNodes, animRoot, ({ elapsed }) => {
    gear1.rotation.z = elapsed * 0.55;
    gear2.rotation.z = -elapsed * 0.92;
    escapementWheel.rotation.z = elapsed * 2.1;
    needleGroup.rotation.z = -elapsed * 0.42;
    for (let ai = 0; ai < abacusCollars.length; ai++) {
      abacusCollars[ai].position.y = 1.15 + Math.sin(elapsed * 1.4 + ai * 1.25) * 0.52;
    }
  });

  court.add(g);
}

/**
 * PROJECT 5: OriginLayer — 7-Signal DCT Octagonal Spectral Bench, Coaxial Collector Drum & Prism
 */
function buildOriginLayerSculpture(
  court: THREE.Group,
  spec: ProjectPavilionSpec,
  b: FoundryMaterialBundle,
  mats: PortfolioCampusMaterials,
  animatedNodes: THREE.Object3D[],
): void {
  const faceDir = spec.lz < 0 ? 1 : -1;
  const stageZ = -faceDir * 0.42;
  const accentMat = getAccentMat(mats.textures, 'origin-glow', spec.accent, 0.46);
  const violetAlloy = getAnodizedAlloyMat(mats.textures, 'origin-alloy', spec.accent);

  const g = new THREE.Group();
  g.position.set(0, 0.49, stageZ);
  g.rotation.y = faceDir > 0 ? 0 : Math.PI;

  const benchCol = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.90, 0.72, 16), b.gunmetal);
  benchCol.position.y = 0.36;
  benchCol.castShadow = true;
  const underManifoldRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.048, 8, 24), b.copper);
  underManifoldRing.rotation.x = Math.PI / 2;
  underManifoldRing.position.y = 0.48;
  // 6 Fluted Pneumatic Isolation Struts around Optical Bench
  for (let pi = 0; pi < 6; pi++) {
    const pa = (pi / 6) * Math.PI * 2;
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.76, 10), b.brass);
    strut.position.set(Math.cos(pa) * 1.05, 0.38, Math.sin(pa) * 1.05);
    g.add(strut);
  }
  const benchPlatter = new THREE.Mesh(new THREE.CylinderGeometry(1.70, 1.58, 0.16, 24), b.basalt);
  benchPlatter.position.y = 0.80;
  const benchRim = new THREE.Mesh(new THREE.TorusGeometry(1.70, 0.052, 8, 36), b.brass);
  benchRim.rotation.x = Math.PI / 2;
  benchRim.position.y = 0.88;
  g.add(benchCol, underManifoldRing, benchPlatter, benchRim);

  // 7x7 Stepped Octagonal Brass-Socketed DCT Resonator Matrix (zero plain cubes!)
  for (let u = -3; u <= 3; u++) {
    for (let v = -3; v <= 3; v++) {
      const dist = Math.hypot(u, v);
      if (dist > 3.8) continue;
      const dctH =
        0.26 +
        0.48 * Math.abs(Math.cos(u * 0.58) * Math.cos(v * 0.58)) +
        0.22 * Math.max(0, 1 - dist / 4);
      const px = u * 0.30;
      const pz = v * 0.30;
      const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.130, 0.045, 8), b.brass);
      socket.position.set(px, 0.895, pz);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.098, dctH, 8), b.titanium);
      bar.position.set(px, 0.91 + dctH * 0.5, pz);
      bar.castShadow = true;
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.092, 0.036, 8), b.brass);
      crown.position.set(px, 0.91 + dctH + 0.018, pz);
      const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), accentMat);
      tip.scale.set(1, 0.65, 1);
      tip.position.set(px, 0.91 + dctH + 0.062, pz);
      g.add(socket, bar, crown, tip);
    }
  }

  // 7 Radial Forensic Pickup Turrets + Fiber-Optic Conduits looping to Under-Bench Collector
  const prismTargetY = 3.04;
  for (let s = 0; s < 7; s++) {
    const a = -Math.PI * 0.78 + (s / 6) * Math.PI * 1.56;
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 1.62, 0.88, Math.sin(a) * 1.62),
      new THREE.Vector3(Math.cos(a) * 1.74, 2.55, Math.sin(a) * 1.74),
      new THREE.Vector3(Math.cos(a) * 1.06, 3.34, Math.sin(a) * 1.06),
    ]);
    const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 18, 0.045, 8, false), b.brass);
    const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 8), b.copper);
    elbowJoint.position.set(Math.cos(a) * 1.74, 2.55, Math.sin(a) * 1.74);
    const conduitCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 1.74, 2.50, Math.sin(a) * 1.74),
      new THREE.Vector3(Math.cos(a) * 1.88, 1.35, Math.sin(a) * 1.88),
      new THREE.Vector3(Math.cos(a) * 0.78, 0.48, Math.sin(a) * 0.78),
    ]);
    const fiberLine = new THREE.Mesh(new THREE.TubeGeometry(conduitCurve, 14, 0.018, 6, false), violetAlloy);

    const opticHead = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.26, 12), b.gunmetal);
    opticHead.position.set(Math.cos(a) * 1.02, 3.32, Math.sin(a) * 1.02);
    opticHead.rotation.y = -a + Math.PI / 2;
    opticHead.rotation.x = 1.24;
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), accentMat);
    lens.position.set(Math.cos(a) * 0.92, 3.24, Math.sin(a) * 0.92);
    g.add(arm, elbowJoint, fiberLine, opticHead, lens);
  }

  // Dual-Ringed Suspended Violet Forensic Prism
  const prismGroup = new THREE.Group();
  prismGroup.position.set(0, prismTargetY, 0);
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), b.violetGlass);
  crystal.scale.set(0.85, 1.32, 0.85);
  const innerCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.30, 0), accentMat);
  const specRing = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.034, 8, 28), b.brass);
  specRing.rotation.x = Math.PI / 3;
  const specRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.026, 8, 24), violetAlloy);
  specRing2.rotation.y = Math.PI / 4;
  prismGroup.add(crystal, innerCore, specRing, specRing2);
  g.add(prismGroup);

  addAnimatedGroup(animatedNodes, prismGroup, ({ elapsed }) => {
    prismGroup.rotation.y = elapsed * 0.72;
    prismGroup.position.y = prismTargetY + Math.sin(elapsed * 1.6) * 0.09;
    specRing.rotation.z = -elapsed * 0.55;
    specRing2.rotation.x = elapsed * 0.72;
  });

  court.add(g);
}

/**
 * PROJECT 6: Myna — Sculpted Avian Wing-Arch, Crest Head & Counterweighted ONNX Pointer-Probe
 */
function buildMynaSculpture(
  court: THREE.Group,
  spec: ProjectPavilionSpec,
  b: FoundryMaterialBundle,
  mats: PortfolioCampusMaterials,
  animatedNodes: THREE.Object3D[],
): void {
  const faceDir = spec.lz < 0 ? 1 : -1;
  const stageZ = -faceDir * 0.42;
  const accentMat = getAccentMat(mats.textures, 'myna-glow', spec.accent, 0.44);
  const cyanAlloy = getAnodizedAlloyMat(mats.textures, 'myna-alloy', spec.accent);

  const g = new THREE.Group();
  g.position.set(0, 0.49, stageZ);
  g.rotation.y = faceDir > 0 ? 0 : Math.PI;

  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.84, 1.05, 16), b.gunmetal);
  ped.position.y = 0.525;
  ped.castShadow = true;
  const platterDeck = new THREE.Mesh(new THREE.CylinderGeometry(1.44, 1.50, 0.14, 32), b.brass);
  platterDeck.position.y = 1.12;
  const platterRim = new THREE.Mesh(new THREE.TorusGeometry(1.46, 0.035, 8, 32), b.copper);
  platterRim.rotation.x = Math.PI / 2;
  platterRim.position.y = 1.18;
  g.add(ped, platterDeck, platterRim);

  const tensorDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.28, 0.038, 32), b.tensorDiscMat);
  tensorDisc.position.y = 1.22;
  g.add(tensorDisc);

  // Swept Avian Fuselage Spine, Crest Crown, Beak Sensor & Dorsal Stabilizer Fin
  const wingSpine = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 2.38, 12), b.gunmetal);
  wingSpine.position.set(0, 1.88, -0.95);
  wingSpine.rotation.x = 0.22;
  const breastCowl = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), b.brass);
  breastCowl.position.set(0, 2.24, -0.82);

  // Sculpted Avian Head + Brass Beak + Cyan Optic Eyes atop Spine
  const headCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.34, 8), b.gunmetal);
  headCrown.position.set(0, 3.12, -0.68);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 6), b.brass);
  beak.rotation.x = Math.PI / 2 + 0.18;
  beak.position.set(0, 3.10, -0.44);
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), accentMat);
    eye.position.set(sx * 0.16, 3.16, -0.58);
    g.add(eye);
  }
  g.add(wingSpine, breastCowl, headCrown, beak);

  for (const sx of [-1, 1]) {
    for (let fi = 0; fi < 6; fi++) {
      const featherLen = 1.15 + fi * 0.22;
      const spreadA = 0.28 + fi * 0.16;
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(featherLen, 0.055, 0.24 - fi * 0.015),
        fi % 2 === 0 ? cyanAlloy : b.cyanGlass,
      );
      blade.position.set(
        sx * (0.38 + Math.cos(spreadA) * featherLen * 0.42),
        1.78 + fi * 0.28 + Math.sin(spreadA) * featherLen * 0.24,
        -0.88 + fi * 0.06,
      );
      blade.rotation.z = sx * spreadA;
      blade.rotation.y = -sx * 0.24;
      blade.castShadow = true;

      const quill = new THREE.Mesh(new THREE.BoxGeometry(featherLen * 0.92, 0.026, 0.036), b.brass);
      quill.position.copy(blade.position);
      quill.position.y += 0.050;
      quill.position.z += 0.014;
      quill.rotation.copy(blade.rotation);

      const trailSpar = new THREE.Mesh(new THREE.BoxGeometry(featherLen * 0.72, 0.018, 0.022), b.copper);
      trailSpar.position.copy(blade.position);
      trailSpar.position.y -= 0.025;
      trailSpar.position.z -= 0.08;
      trailSpar.rotation.copy(blade.rotation);
      g.add(blade, quill, trailSpar);
    }
  }

  // Counterweighted Studio Tonearm Gimbal, Cueing Lever & Sapphire Strobe Tower
  const strobeTower = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.095, 0.36, 10), b.gunmetal);
  strobeTower.position.set(-1.26, 1.28, 0.56);
  const strobeLamp = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), accentMat);
  strobeLamp.position.set(-1.26, 1.48, 0.56);
  g.add(strobeTower, strobeLamp);

  const armBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.88, 12), b.brass);
  armBase.position.set(1.18, 1.54, -0.58);
  g.add(armBase);

  const probeArmGroup = new THREE.Group();
  probeArmGroup.position.set(1.18, 1.98, -0.58);
  const gimbalRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 8, 18), b.brass);
  const counterweight = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 12), b.copper);
  counterweight.rotation.z = Math.PI / 2;
  counterweight.position.set(0.28, 0, -0.11);
  const armBeam = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.075, 0.095), b.titanium);
  armBeam.position.set(-0.56, 0, 0.22);
  armBeam.rotation.y = 0.36;
  const stylusHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.06, 0.34, 12), b.gunmetal);
  stylusHousing.position.set(-1.24, -0.18, 0.48);
  const stylusCrystal = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.28, 6), accentMat);
  stylusCrystal.rotation.x = Math.PI;
  stylusCrystal.position.set(-1.24, -0.46, 0.48);
  probeArmGroup.add(gimbalRing, counterweight, armBeam, stylusHousing, stylusCrystal);
  g.add(probeArmGroup);

  const animDriver = new THREE.Group();
  tensorDisc.userData.noMerge = true;
  animDriver.add(tensorDisc, probeArmGroup);
  g.add(animDriver);

  addAnimatedGroup(animatedNodes, animDriver, ({ elapsed }) => {
    tensorDisc.rotation.y = elapsed * 0.55;
    probeArmGroup.rotation.y = Math.sin(elapsed * 1.1) * 0.28;
  });

  court.add(g);
}

/**
 * PROJECT 7: Spillover — Kinetic Hydro-Siphon Vessels, Sight-Glass Gauges & Spinning Impellers
 */
function buildSpilloverSculpture(
  court: THREE.Group,
  spec: ProjectPavilionSpec,
  b: FoundryMaterialBundle,
  mats: PortfolioCampusMaterials,
  animatedNodes: THREE.Object3D[],
): void {
  const faceDir = spec.lz < 0 ? 1 : -1;
  const stageZ = -faceDir * 0.42;
  const accentMat = getAccentMat(mats.textures, 'spillover-glow', spec.accent, 0.44);
  const emeraldAlloy = getAnodizedAlloyMat(mats.textures, 'spillover-alloy', spec.accent);

  const g = new THREE.Group();
  g.position.set(0, 0.49, stageZ);
  g.rotation.y = faceDir > 0 ? 0 : Math.PI;

  const impellers: THREE.Group[] = [];
  const levelFloats: Array<{ mesh: THREE.Mesh; baseY: number; amp: number; phase: number }> = [];

  const buildVaultVessel = (vx: number, vh: number, diskCount: number, phase: number) => {
    const vg = new THREE.Group();
    vg.position.set(vx, 0, 0);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.80, 0.26, 12), b.gunmetal);
    foot.position.y = 0.13;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.68, 0.26, 12), b.copper);
    cap.position.y = vh + 0.36;
    const topFlange = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.032, 8, 24), b.brass);
    topFlange.rotation.x = Math.PI / 2;
    topFlange.position.y = vh + 0.26;
    const glassChamber = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.56, vh, 20),
      b.emeraldGlass,
    );
    glassChamber.position.y = 0.26 + vh * 0.5;
    glassChamber.renderOrder = 2;
    const sightGauge = new THREE.Mesh(new THREE.CircleGeometry(0.10, 14), b.gaugeDialMat);
    sightGauge.position.set(0, 0.16, 0.74);
    vg.add(foot, cap, topFlange, glassChamber, sightGauge);

    // External Front Sight-Glass Level Tube + Check Valves + Bobbing Indicator Bead
    const levelX = vx < 0 ? 0.66 : -0.66;
    const levelTube = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, vh * 0.78, 10), b.emeraldGlass);
    levelTube.position.set(levelX, 0.36 + vh * 0.39, 0.24);
    for (const vy of [0.36, 0.36 + vh * 0.78]) {
      const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.08, 8), b.brass);
      valve.position.set(levelX, vy, 0.24);
      vg.add(valve);
    }
    const floatBead = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), accentMat);
    floatBead.position.set(levelX, 0.36 + vh * 0.39, 0.24);
    levelFloats.push({ mesh: floatBead, baseY: 0.36 + vh * 0.39, amp: vh * 0.24, phase });
    vg.add(levelTube, floatBead);

    // Spinning Internal Centrifugal Impeller Rotor
    const impG = new THREE.Group();
    impG.position.y = 0.42;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, vh * 0.85, 10), b.titanium);
    shaft.position.y = vh * 0.42;
    impG.add(shaft);
    for (let bi = 0; bi < 4; bi++) {
      const ba = (bi / 4) * Math.PI * 2;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.025), b.brass);
      fin.position.set(Math.cos(ba) * 0.20, 0.06, Math.sin(ba) * 0.20);
      fin.rotation.y = -ba + 0.4;
      impG.add(fin);
    }
    impellers.push(impG);
    vg.add(impG);

    for (let si = 0; si < 6; si++) {
      const a = (si / 6) * Math.PI * 2;
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, vh + 0.14, 8), b.brass);
      rod.position.set(Math.cos(a) * 0.62, 0.26 + vh * 0.5, Math.sin(a) * 0.62);
      const hexNut = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.06, 6), b.titanium);
      hexNut.position.set(Math.cos(a) * 0.62, vh + 0.42, Math.sin(a) * 0.62);
      vg.add(rod, hexNut);
    }

    for (let di = 0; di < diskCount; di++) {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.07, 18), emeraldAlloy);
      disc.position.y = 0.56 + di * 0.29;
      const discRim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.015, 6, 18), accentMat);
      discRim.rotation.x = Math.PI / 2;
      disc.add(discRim);
      vg.add(disc);
    }
    g.add(vg);
  };

  buildVaultVessel(-1.26, 2.35, 6, 0);
  buildVaultVessel(1.26, 1.95, 4, Math.PI);

  const siphonCurves: THREE.CatmullRomCurve3[] = [];
  for (let ci = -1; ci <= 1; ci++) {
    const zOff = ci * 0.28;
    const peakY = 3.55 - Math.abs(ci) * 0.28;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.26, 2.78, zOff),
      new THREE.Vector3(-0.68, peakY, zOff),
      new THREE.Vector3(0.0, peakY + 0.18, zOff),
      new THREE.Vector3(0.68, peakY - 0.15, zOff),
      new THREE.Vector3(1.26, 2.38, zOff),
    ]);
    siphonCurves.push(curve);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.056, 8, false), b.copper);
    const collarL = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.12, 10), b.brass);
    collarL.position.set(-1.26, 2.74, zOff);
    const collarR = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.12, 10), b.brass);
    collarR.position.set(1.26, 2.34, zOff);
    const apexUnion = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.14, 10), b.brass);
    apexUnion.rotation.z = Math.PI / 2;
    apexUnion.position.set(0, peakY + 0.18, zOff);
    g.add(tube, collarL, collarR, apexUnion);
  }

  const centerArchPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 2.05, 12), b.gunmetal);
  centerArchPillar.position.set(0, 1.025, 0);
  g.add(centerArchPillar);

  const hashRing = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.048, 8, 24), b.brass);
  hashRing.position.set(0, 2.25, 0);
  const hashRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.032, 8, 20), b.titanium);
  hashRing2.position.set(0, 2.25, 0);
  const hashCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), accentMat);
  hashCore.position.set(0, 2.25, 0);

  const packetBeads: THREE.Mesh[] = [];
  for (let pi = 0; pi < 6; pi++) {
    const bead = new THREE.Mesh(new THREE.OctahedronGeometry(0.10, 0), accentMat);
    packetBeads.push(bead);
  }
  const animG = new THREE.Group();
  animG.add(hashRing, hashRing2, hashCore, ...packetBeads);
  g.add(animG);

  const _tmpPt = new THREE.Vector3();
  addAnimatedGroup(animatedNodes, animG, ({ elapsed }) => {
    hashRing.rotation.y = elapsed * 0.85;
    hashRing2.rotation.x = elapsed * 0.65;
    hashCore.rotation.y = -elapsed * 1.1;
    for (const imp of impellers) imp.rotation.y = elapsed * 2.2;
    for (const fl of levelFloats) {
      fl.mesh.position.y = fl.baseY + Math.sin(elapsed * 1.2 + fl.phase) * fl.amp;
    }
    for (let pi = 0; pi < packetBeads.length; pi++) {
      const curve = siphonCurves[pi % siphonCurves.length];
      const t = (elapsed * 0.36 + pi / packetBeads.length) % 1;
      curve.getPoint(t, _tmpPt);
      packetBeads[pi].position.copy(_tmpPt);
      packetBeads[pi].rotation.y = elapsed * 1.5;
    }
  });

  court.add(g);
}

/**
 * PROJECT 8: StratMate — Hex-Grid Tactical War-Table, Unit Totems & Orbital Alliance Relay
 */
function buildStratMateSculpture(
  court: THREE.Group,
  spec: ProjectPavilionSpec,
  b: FoundryMaterialBundle,
  mats: PortfolioCampusMaterials,
  animatedNodes: THREE.Object3D[],
): void {
  const faceDir = spec.lz < 0 ? 1 : -1;
  const stageZ = -faceDir * 0.42;
  const accentMat = getAccentMat(mats.textures, 'stratmate-glow', spec.accent, 0.44);
  const roseAlloy = getAnodizedAlloyMat(mats.textures, 'stratmate-alloy', spec.accent);

  const g = new THREE.Group();
  g.position.set(0, 0.49, stageZ);
  g.rotation.y = faceDir > 0 ? 0 : Math.PI;

  const tablePed = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.78, 1.02, 6), b.gunmetal);
  tablePed.position.y = 0.51;
  tablePed.castShadow = true;
  const pedTrim = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.036, 6, 6), b.brass);
  pedTrim.rotation.x = Math.PI / 2;
  pedTrim.position.y = 0.24;
  g.add(tablePed, pedTrim);

  const tableTilt = new THREE.Group();
  tableTilt.position.y = 1.18;
  tableTilt.rotation.x = -0.24;

  // Perimeter Rotating Brass Azimuth Ring around Hex Board
  const azimuthGroup = new THREE.Group();
  azimuthGroup.position.y = 0.08;
  const azimuthRing = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.034, 8, 36), b.brass);
  azimuthRing.rotation.x = Math.PI / 2;
  azimuthGroup.add(azimuthRing);
  for (let ai = 0; ai < 12; ai++) {
    const a = (ai / 12) * Math.PI * 2;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.12), b.titanium);
    tick.position.set(Math.cos(a) * 1.52, 0, Math.sin(a) * 1.52);
    tick.rotation.y = -a;
    azimuthGroup.add(tick);
  }
  tableTilt.add(azimuthGroup);

  const hexOffsets: Array<[number, number, number]> = [
    [0, 0, 0.20],
    [0.92, 0, 0.14],
    [-0.92, 0, 0.14],
    [0.46, 0.80, 0.16],
    [-0.46, 0.80, 0.16],
    [0.46, -0.80, 0.16],
    [-0.46, -0.80, 0.16],
  ];
  for (let hi = 0; hi < hexOffsets.length; hi++) {
    const [hx, hz, hh] = hexOffsets[hi];
    const tile = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.52, hh, 6), b.obsidianGlass);
    tile.position.set(hx, hh * 0.5, hz);
    const edge = new THREE.Mesh(
      new THREE.TorusGeometry(0.49, 0.024, 6, 6),
      hi === 0 ? accentMat : b.brass,
    );
    edge.rotation.x = Math.PI / 2;
    edge.rotation.z = Math.PI / 6;
    edge.position.set(hx, hh + 0.015, hz);
    tableTilt.add(tile, edge);

    if (hi === 0 || hi === 1 || hi === 2 || hi === 3 || hi === 6) {
      const pawnBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.15, 0.34, 10),
        hi === 0 ? b.brass : roseAlloy,
      );
      pawnBase.position.set(hx, hh + 0.17, hz);
      const pawnCollar = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.018, 6, 12), b.brass);
      pawnCollar.rotation.x = Math.PI / 2;
      pawnCollar.position.set(hx, hh + 0.32, hz);
      const pawnHead = new THREE.Mesh(
        hi === 0 ? new THREE.OctahedronGeometry(0.16, 0) : new THREE.ConeGeometry(0.10, 0.24, 6),
        hi === 0 ? accentMat : b.titanium,
      );
      pawnHead.position.set(hx, hh + 0.45, hz);
      const tipGem = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), accentMat);
      tipGem.position.set(hx, hh + 0.58, hz);
      tableTilt.add(pawnBase, pawnCollar, pawnHead, tipGem);
    }
  }
  g.add(tableTilt);

  for (const angle of [Math.PI * 0.25, -Math.PI * 0.25]) {
    const arcCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(angle) * 1.48, 0.0, Math.sin(angle) * 1.48),
      new THREE.Vector3(Math.cos(angle) * 1.38, 2.35, Math.sin(angle) * 1.38),
      new THREE.Vector3(0, 3.68, 0),
      new THREE.Vector3(-Math.cos(angle) * 1.38, 2.35, -Math.sin(angle) * 1.38),
      new THREE.Vector3(-Math.cos(angle) * 1.48, 0.0, -Math.sin(angle) * 1.48),
    ]);
    const arch = new THREE.Mesh(new THREE.TubeGeometry(arcCurve, 32, 0.058, 8, false), b.titanium);
    arch.castShadow = true;
    g.add(arch);
  }

  const relayCrown = new THREE.Group();
  relayCrown.position.y = 3.68;
  const crownRing = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.042, 8, 24), b.brass);
  crownRing.rotation.x = Math.PI / 2;
  const crownRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.026, 8, 20), roseAlloy);
  crownRing2.rotation.z = Math.PI / 4;
  const crownDiamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.30, 0), accentMat);
  const antennaMast = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.045, 0.92, 8), b.titanium);
  antennaMast.position.y = 0.45;
  const antennaBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), accentMat);
  antennaBeacon.position.y = 0.94;
  const satA = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), b.roseGlass);
  satA.position.set(0.72, 0, 0);
  const satB = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), b.roseGlass);
  satB.position.set(-0.72, 0, 0);
  relayCrown.add(crownRing, crownRing2, crownDiamond, antennaMast, antennaBeacon, satA, satB);
  g.add(relayCrown);

  addAnimatedGroup(animatedNodes, relayCrown, ({ elapsed }) => {
    relayCrown.rotation.y = elapsed * 0.95;
    crownRing2.rotation.x = elapsed * 0.72;
    crownDiamond.position.y = Math.sin(elapsed * 2.0) * 0.08;
    azimuthGroup.rotation.y = -elapsed * 0.25;
  });

  court.add(g);
}

/**
 * Master Systems & Projects Foundry Showcase Builder:
 * - Inlaid Brass Optical Conduits & Bronze Hubs
 * - Central Sovereign Foundry Astrolabe Rotunda
 * - 4 Liquid-Cooled Cryo-Telemetry Coolant Spires
 * - 8 Bespoke Ultra-Detailed Kinetic Project Courts + Spec Consoles
 * - 9 Interactive Hand-Sign Biometric Verification Stone Pillars (1 Central + 8 Projects)
 */
export function buildCreativeProjectsFoundryShowcase(
  group: THREE.Group,
  mats: PortfolioCampusMaterials,
  lanternMats: HeritageLanternMaterialSet,
  animatedNodes: THREE.Object3D[],
): ProjectsFoundryBuilt {
  const b = getFoundryBundle(mats);
  const hitTargets: THREE.Mesh[] = [];

  // 1. Inlaid Plaza Optical Conduits
  addPlazaOpticalConduits(group, b, mats);

  // 2. Central Sovereign Foundry Astrolabe Rotunda (0, 0)
  const hubHit = buildCentralFoundryAstrolabe(group, b, mats, lanternMats, animatedNodes);
  hitTargets.push(hubHit);

  // 3. 4 Cryo-Telemetry Coolant Spires (±6.8, ±6.8)
  const cryoPositions: Array<[number, number, number]> = [
    [-6.8, -6.8, 0.0],
    [6.8, -6.8, 1.57],
    [-6.8, 6.8, 3.14],
    [6.8, 6.8, 4.71],
  ];
  for (const [cx, cz, phase] of cryoPositions) {
    buildCryoTelemetryTower(group, cx, cz, phase, b, mats, animatedNodes);
  }

  // 4. 8 Bespoke Kinetic Project Courts + Sculptures + Spec Consoles
  for (const spec of PROJECTS_FOUNDRY_PAVILIONS) {
    const { court, hitTarget } = buildProjectCourtBaseAndConsole(spec, b, mats, lanternMats);
    hitTargets.push(hitTarget);

    switch (spec.id) {
      case 'aniflow':
        buildAniFlowSculpture(court, spec, b, mats, animatedNodes);
        break;
      case 'agentvault':
        buildAgentVaultSculpture(court, spec, b, mats, animatedNodes);
        break;
      case 'limen':
        buildLimenSculpture(court, spec, b, mats, animatedNodes);
        break;
      case 'burn':
        buildBurnSculpture(court, spec, b, mats, animatedNodes);
        break;
      case 'originlayer':
        buildOriginLayerSculpture(court, spec, b, mats, animatedNodes);
        break;
      case 'myna':
        buildMynaSculpture(court, spec, b, mats, animatedNodes);
        break;
      case 'spillover':
        buildSpilloverSculpture(court, spec, b, mats, animatedNodes);
        break;
      case 'stratmate':
        buildStratMateSculpture(court, spec, b, mats, animatedNodes);
        break;
    }

    group.add(court);
  }

  // 5. 9 Interactive Hand-Sign Biometric Verification Stone Pillars (1 Central + 8 Projects)
  for (const entry of PROJECTS_FOUNDRY_ENTRIES) {
    const pillar = buildFoundryHandSignPillar(mats.textures, mats, {
      id: entry.id,
      accentHex: entry.accent,
      lx: entry.pillarLx,
      lz: entry.pillarLz,
      lookAtLx: entry.lookAtLx,
      lookAtLz: entry.lookAtLz,
      scale: entry.pillarScale,
      inspectKeyName: 'projectInspectId',
    });
    group.add(pillar.group);
    animatedNodes.push(...pillar.animatedNodes);
    hitTargets.push(pillar.hitTarget);
  }

  return { hitTargets };
}
