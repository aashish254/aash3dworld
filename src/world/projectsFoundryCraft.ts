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
import { buildLimenMonument } from './limenMonumentCraft';
import { buildBurnMonument } from './burnMonumentCraft';
import { buildOriginLayerMonument } from './originLayerMonumentCraft';
import { buildMynaMonument } from './mynaMonumentCraft';
import { buildSpilloverMonument } from './spilloverMonumentCraft';
import { buildStratMateMonument } from './stratMateMonumentCraft';
import { buildCryoTelemetrySpire } from './cryoTelemetryTowerCraft';
import { buildGrandFoundryAstrolabeRotunda } from './foundryAstrolabeCraft';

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
  const core = buildGrandFoundryAstrolabeRotunda({
    textures: mats.textures,
    bundle: {
      basalt: b.basalt,
      limestone: b.limestone,
      titanium: b.titanium,
      gunmetal: b.gunmetal,
      brass: b.brass,
      copper: b.copper,
      obsidianGlass: b.obsidianGlass,
      cyanGlass: b.cyanGlass,
    },
    foundryHubMat: mats.foundryHubMat,
    lanternMats,
    projectAccents: PROJECTS_FOUNDRY_PAVILIONS.map((p) => ({ id: p.id, hex: p.accent })),
    addAnimatedGroup: (node, onUpdate) => addAnimatedGroup(animatedNodes, node, onUpdate),
  });

  const hubHit = attachProjectHitVolume(core, 'foundry-hub', 8.6, 14.2, 8.6, 7.1);
  group.add(core);
  return hubHit;
}

/**
 * 2. LIQUID-COOLED CRYO-TELEMETRY BUS TOWERS (±6.8, ±6.8 within r <= 1.15m collider)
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
  const sx = Math.sign(x);
  const sz = Math.sign(z);
  const quadCode =
    sx < 0 && sz < 0 ? 'NW-01' : sx > 0 && sz < 0 ? 'NE-02' : sx < 0 && sz > 0 ? 'SW-03' : 'SE-04';

  const innerCourt = PROJECTS_FOUNDRY_PAVILIONS.find(
    (p) => Math.sign(p.lx) === sx && Math.sign(p.lz) === sz && Math.abs(p.lx) < 15,
  );
  const outerCourt = PROJECTS_FOUNDRY_PAVILIONS.find(
    (p) => Math.sign(p.lx) === sx && Math.sign(p.lz) === sz && Math.abs(p.lx) > 15,
  );

  buildCryoTelemetrySpire(group, {
    textures: mats.textures,
    bundle: {
      basalt: b.basalt,
      titanium: b.titanium,
      gunmetal: b.gunmetal,
      brass: b.brass,
      copper: b.copper,
      obsidianGlass: b.obsidianGlass,
      cyanGlass: b.cyanGlass,
    },
    x,
    z,
    phaseOffset,
    quadrantCode: quadCode,
    innerProjectName: innerCourt?.name ?? 'INNER',
    innerProjectHex: innerCourt?.accent ?? '#34d399',
    outerProjectName: outerCourt?.name ?? 'OUTER',
    outerProjectHex: outerCourt?.accent ?? '#f472b6',
    addAnimatedGroup: (node, onUpdate) => addAnimatedGroup(animatedNodes, node, onUpdate),
  });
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
        withLight: true,
        lightColor: 0xffb85c,
        lightIntensityScale: 0.78,
        lightDistance: 8.5,
      });
      court.add(plinth, flangeBrass, col, midBand, neckTorus, collar, capG);
    }
  }

  // Low Brass Guard Rails connecting Back & Side Bollards (leaving front avenue open)
  const _railUp = new THREE.Vector3(0, 1, 0);
  const addRailSegment = (x1: number, z1: number, x2: number, z2: number) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const rawLen = Math.hypot(dx, dz);
    const len = rawLen - 0.22;
    if (len < 0.3) return;
    const dir = new THREE.Vector3(dx / rawLen, 0, dz / rawLen);
    const mx = (x1 + x2) * 0.5;
    const mz = (z1 + z2) * 0.5;
    const quat = new THREE.Quaternion().setFromUnitVectors(_railUp, dir);
    for (const ry of [0.54, 0.76]) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, len, 8), b.brass);
      bar.position.set(mx, ry, mz);
      bar.quaternion.copy(quat);
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.08, 10), b.copper);
      sleeve.position.set(mx, ry, mz);
      sleeve.quaternion.copy(quat);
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
 * PROJECT 3: Limen — Ultra-Detailed System-One Threshold Gate & Bifurcated Signal Pendulum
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
  const accentMat = getAccentMat(mats.textures, 'limen-glow', spec.accent, 0.46);
  const amberAccentMat = getAccentMat(mats.textures, 'limen-abstain-amber', '#f59e0b', 0.44);
  const emeraldAlloy = getAnodizedAlloyMat(mats.textures, 'limen-alloy', spec.accent);

  buildLimenMonument(court, {
    textures: mats.textures,
    bundle: {
      basalt: b.basalt,
      titanium: b.titanium,
      gunmetal: b.gunmetal,
      brass: b.brass,
      copper: b.copper,
      obsidianGlass: b.obsidianGlass,
      emeraldGlass: b.emeraldGlass,
      amberGlass: b.amberGlass,
      gaugeDialMat: b.gaugeDialMat,
    },
    accentMat,
    emeraldAlloy,
    amberAccentMat,
    stageZ,
    faceDir,
    makeChamferedSlab: makeChamferedSlabGeometry,
    buildGear: buildToothedGearWheel,
    addAnimatedGroup: (node, onUpdate) => addAnimatedGroup(animatedNodes, node, onUpdate),
  });
}

/**
 * PROJECT 4: burn — Ultra-Detailed ULP 1.0 Chronometer Token Ledger Orrery & Abacus Towers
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
  const accentMat = getAccentMat(mats.textures, 'burn-glow', spec.accent, 0.46);
  const crimsonAccentMat = getAccentMat(mats.textures, 'burn-cutoff-red', '#ef4444', 0.46);
  const amberAlloy = getAnodizedAlloyMat(mats.textures, 'burn-alloy', spec.accent);

  buildBurnMonument(court, {
    textures: mats.textures,
    bundle: {
      basalt: b.basalt,
      titanium: b.titanium,
      gunmetal: b.gunmetal,
      brass: b.brass,
      copper: b.copper,
      obsidianGlass: b.obsidianGlass,
      amberGlass: b.amberGlass,
      crimsonGlass: b.crimsonGlass,
      gaugeDialMat: b.gaugeDialMat,
    },
    accentMat,
    amberAlloy,
    crimsonAccentMat,
    stageZ,
    faceDir,
    makeChamferedSlab: makeChamferedSlabGeometry,
    buildGear: buildToothedGearWheel,
    addAnimatedGroup: (node, onUpdate) => addAnimatedGroup(animatedNodes, node, onUpdate),
  });
}

/**
 * PROJECT 5: OriginLayer — Ultra-Detailed 7-Signal Spectral Interferometer & Layered Forensics Prism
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
  const cyanAccentMat = getAccentMat(mats.textures, 'origin-prnu-cyan', '#22d3ee', 0.46);
  const amberAccentMat = getAccentMat(mats.textures, 'origin-ela-amber', '#f59e0b', 0.44);
  const roseAccentMat = getAccentMat(mats.textures, 'origin-chroma-rose', '#f472b6', 0.44);
  const emeraldAccentMat = getAccentMat(mats.textures, 'origin-meta-emerald', '#10b981', 0.44);

  buildOriginLayerMonument(court, {
    textures: mats.textures,
    bundle: {
      basalt: b.basalt,
      titanium: b.titanium,
      gunmetal: b.gunmetal,
      brass: b.brass,
      copper: b.copper,
      obsidianGlass: b.obsidianGlass,
      violetGlass: b.violetGlass,
      cyanGlass: b.cyanGlass,
      amberGlass: b.amberGlass,
    },
    accentMat,
    violetAlloy,
    cyanAccentMat,
    amberAccentMat,
    roseAccentMat,
    emeraldAccentMat,
    stageZ,
    faceDir,
    makeChamferedSlab: makeChamferedSlabGeometry,
    addAnimatedGroup: (node, onUpdate) => addAnimatedGroup(animatedNodes, node, onUpdate),
  });
}

/**
 * PROJECT 6: Myna — Ultra-Detailed Mechanical Hill Myna Automaton & Zero-Re-Read ONNX Pointer-Probe Turntable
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
  const amberAccentMat = getAccentMat(mats.textures, 'myna-amber-glow', '#f59e0b', 0.40);
  const emeraldAccentMat = getAccentMat(mats.textures, 'myna-emerald-glow', '#34d399', 0.40);

  buildMynaMonument(court, {
    textures: mats.textures,
    bundle: {
      basalt: b.basalt,
      titanium: b.titanium,
      gunmetal: b.gunmetal,
      brass: b.brass,
      copper: b.copper,
      obsidianGlass: b.obsidianGlass,
      cyanGlass: b.cyanGlass,
      amberGlass: b.amberGlass,
      tensorDiscMat: b.tensorDiscMat,
    },
    accentMat,
    cyanAlloy,
    amberAccentMat,
    emeraldAccentMat,
    stageZ,
    faceDir,
    makeChamferedSlab: makeChamferedSlabGeometry,
    addAnimatedGroup: (node, onUpdate) => addAnimatedGroup(animatedNodes, node, onUpdate),
  });
}

/**
 * PROJECT 7: Spillover — Ultra-Detailed Dual-Vault Cloud Hydro-Siphon & Atomic SHA-256 Verifier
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
  const cyanAccentMat = getAccentMat(mats.textures, 'spillover-cyan-glow', '#22d3ee', 0.40);
  const amberAccentMat = getAccentMat(mats.textures, 'spillover-amber-glow', '#f59e0b', 0.38);

  buildSpilloverMonument(court, {
    textures: mats.textures,
    bundle: {
      basalt: b.basalt,
      titanium: b.titanium,
      gunmetal: b.gunmetal,
      brass: b.brass,
      copper: b.copper,
      obsidianGlass: b.obsidianGlass,
      emeraldGlass: b.emeraldGlass,
      cyanGlass: b.cyanGlass,
      amberGlass: b.amberGlass,
    },
    accentMat,
    emeraldAlloy,
    cyanAccentMat,
    amberAccentMat,
    stageZ,
    faceDir,
    makeChamferedSlab: makeChamferedSlabGeometry,
    addAnimatedGroup: (node, onUpdate) => addAnimatedGroup(animatedNodes, node, onUpdate),
  });
}

/**
 * PROJECT 8: StratMate — Ultra-Detailed Orbital Alliance Command War-Table & Synchronized UTC Relay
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
  const cyanAccentMat = getAccentMat(mats.textures, 'stratmate-cyan-glow', '#22d3ee', 0.40);
  const amberAccentMat = getAccentMat(mats.textures, 'stratmate-amber-glow', '#f59e0b', 0.38);
  const emeraldAccentMat = getAccentMat(mats.textures, 'stratmate-emerald-glow', '#34d399', 0.38);

  buildStratMateMonument(court, {
    textures: mats.textures,
    bundle: {
      basalt: b.basalt,
      titanium: b.titanium,
      gunmetal: b.gunmetal,
      brass: b.brass,
      copper: b.copper,
      obsidianGlass: b.obsidianGlass,
      roseGlass: b.roseGlass,
      cyanGlass: b.cyanGlass,
      amberGlass: b.amberGlass,
    },
    accentMat,
    roseAlloy,
    cyanAccentMat,
    amberAccentMat,
    emeraldAccentMat,
    stageZ,
    faceDir,
    makeChamferedSlab: makeChamferedSlabGeometry,
    addAnimatedGroup: (node, onUpdate) => addAnimatedGroup(animatedNodes, node, onUpdate),
  });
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
