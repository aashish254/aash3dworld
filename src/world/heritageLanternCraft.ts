import * as THREE from 'three';
import { makeHeadlessSafeCanvas as makeCanvas } from './canvasCraft';
import { mulberry32 } from './mathCraft';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { ProceduralTextureSet } from './proceduralTextures';

export interface VirtualBeaconLightSpec {
  color?: number;
  distance?: number;
  decay?: number;
  intensityScale?: number;
  warmFlicker?: boolean;
  flickerAmp?: number;
  flickerPhase?: number;
  interiorSanctum?: boolean;
}

export interface HeritageLanternMaterialSet {
  wroughtIron: THREE.Material;
  brass: THREE.Material;
  verdigris: THREE.Material;
  warmLamp: THREE.Material;
  lanternGlass?: THREE.Material;
  carvedLimestone?: THREE.Material;
  slate?: THREE.Material;
  textures?: ProceduralTextureSet;
}

export function attachVirtualBeaconLight(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  spec: VirtualBeaconLightSpec = {},
): THREE.Object3D {
  const anchor = new THREE.Object3D();
  anchor.name = 'VirtualBeaconLightAnchor';
  anchor.position.set(x, y, z);
  anchor.userData.nonCollidable = true;
  anchor.userData.virtualBeaconLight = {
    color: spec.color ?? 0xffb65c,
    distance: spec.distance ?? 18,
    decay: spec.decay ?? 1.55,
    intensityScale: spec.intensityScale ?? 2.35,
    warmFlicker: spec.warmFlicker ?? true,
    flickerAmp: spec.flickerAmp ?? 0.035,
    flickerPhase: spec.flickerPhase,
    interiorSanctum: spec.interiorSanctum ?? false,
  };
  parent.add(anchor);
  return anchor;
}

function markNonCollidable(obj: THREE.Object3D): void {
  obj.userData.nonCollidable = true;
}

/**
 * Fine-grained Himalayan Silver-Pearl Carved Limestone (NO ashlar mortar grid lines),
 * crafted specifically for curved columns, capitals, bases, voussoir arches, bollards, and moldings.
 */
export function createCarvedSilverLimestoneMaterial(
  textures?: ProceduralTextureSet,
): THREE.MeshStandardMaterial {
  const map = getCachedTexture('heritage-carved-silver-limestone-map-v2', () => {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = mulberry32(6143);
    const g = ctx.createLinearGradient(0, 0, 512, 512);
    g.addColorStop(0, '#eef3f9');
    g.addColorStop(0.5, '#e5ebf3');
    g.addColorStop(1, '#dce3ec');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle limestone mineral veining & fossilized clouding (zero ashlar block lines)
    for (let i = 0; i < 220; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const r = 10 + rand() * 32;
      const v = Math.floor(216 + rand() * 28);
      ctx.fillStyle = `rgba(${v}, ${v + 4}, ${Math.min(255, v + 10)}, 0.13)`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine honed quartz & mica speckles
    for (let i = 0; i < 9500; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      ctx.fillStyle = rand() > 0.48 ? 'rgba(255,255,255,0.22)' : 'rgba(132,146,166,0.16)';
      ctx.fillRect(x, y, 1.3, 1.3);
    }

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const bumpMap = getCachedTexture('heritage-carved-limestone-bump-v2', () => {
    const [c, ctx] = makeCanvas(256, 256);
    const rand = mulberry32(7219);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3200; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      const shade = Math.floor(110 + rand() * 38);
      ctx.fillStyle = `rgba(${shade}, ${shade}, ${shade}, 0.22)`;
      ctx.fillRect(x, y, 1.5, 1.5);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.NoColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, 'heritage-carved-silver-limestone-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 0.0045,
      color: 0xffffff,
      roughness: 0.70,
      metalness: 0.05,
    }),
  );
}

/**
 * Hand-forged hammered wrought-iron material with subtle micro-relief so lantern frames
 * and fence scrolls catch warm specular highlights instead of flat black silhouettes.
 */
export function createForgedWroughtIronMaterial(
  textures?: ProceduralTextureSet,
): THREE.MeshStandardMaterial {
  const bump = getCachedTexture('heritage-forged-wrought-iron-bump-v1', () => {
    const [c, ctx] = makeCanvas(256, 256);
    const rand = mulberry32(9917);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2400; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      const r = 1.2 + rand() * 3.2;
      const shade = Math.floor(96 + rand() * 68);
      ctx.fillStyle = `rgba(${shade}, ${shade}, ${shade}, 0.24)`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.NoColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, 'heritage-forged-wrought-iron-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0x202731,
      bumpMap: bump,
      bumpScale: 0.006,
      roughness: 0.36,
      metalness: 0.85,
    }),
  );
}

export function createLanternGlassMaterial(
  textures?: ProceduralTextureSet,
): THREE.MeshPhysicalMaterial {
  return getCachedMaterial(textures, 'edu-heritage-lantern-glass-mat-v4', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xffe8ba,
      emissive: 0xffab3d,
      emissiveIntensity: 0.46,
      roughness: 0.16,
      metalness: 0.04,
      clearcoat: 0.35,
      clearcoatRoughness: 0.18,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
}

function createLanternHurricaneChimneyMaterial(
  textures?: ProceduralTextureSet,
): THREE.MeshPhysicalMaterial {
  return getCachedMaterial(textures, 'edu-heritage-hurricane-chimney-mat-v3', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xfff3d6,
      emissive: 0xffba4d,
      emissiveIntensity: 0.54,
      roughness: 0.16,
      metalness: 0.02,
      clearcoat: 0.32,
      clearcoatRoughness: 0.16,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
}

function createLanternGlowHaloMaterial(
  textures?: ProceduralTextureSet,
): THREE.MeshBasicMaterial {
  const glowTex = getCachedTexture('heritage-lantern-radial-glow-v3', () => {
    const [c, ctx] = makeCanvas(256, 256);
    const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 124);
    g.addColorStop(0.0, 'rgba(255, 246, 212, 0.96)');
    g.addColorStop(0.32, 'rgba(255, 204, 108, 0.68)');
    g.addColorStop(0.66, 'rgba(255, 162, 54, 0.28)');
    g.addColorStop(1.0, 'rgba(255, 140, 35, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, 'heritage-lantern-glow-halo-mat-v4', () =>
    new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0xffd682,
      transparent: true,
      opacity: 0.54,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
}

function createLanternPorcelainMaterial(
  textures?: ProceduralTextureSet,
): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'heritage-lantern-porcelain-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0xf4f6f9,
      roughness: 0.16,
      metalness: 0.04,
    }),
  );
}

function createBollardGroundGlowMaterial(
  textures?: ProceduralTextureSet,
): THREE.MeshBasicMaterial {
  const poolTex = getCachedTexture('heritage-bollard-ground-glow-v1', () => {
    const [c, ctx] = makeCanvas(256, 256);
    const g = ctx.createRadialGradient(128, 128, 16, 128, 128, 124);
    g.addColorStop(0.0, 'rgba(255, 224, 148, 0.55)');
    g.addColorStop(0.32, 'rgba(255, 186, 84, 0.34)');
    g.addColorStop(0.68, 'rgba(255, 148, 42, 0.11)');
    g.addColorStop(1.0, 'rgba(255, 120, 20, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, 'heritage-bollard-ground-glow-mat-v2', () =>
    new THREE.MeshBasicMaterial({
      map: poolTex,
      color: 0xe6ad5c,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
}

function createHeritageLampBulbMaterial(
  textures?: ProceduralTextureSet,
): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'heritage-lantern-filament-bulb-mat-v5', () =>
    new THREE.MeshStandardMaterial({
      color: 0xfff0cc,
      emissive: 0xffb338,
      emissiveIntensity: 3.1,
      roughness: 0.14,
      metalness: 0.02,
    }),
  );
}

interface SharedLanternGeos {
  pendulumGeo: THREE.LatheGeometry;
  spireFinialGeo: THREE.LatheGeometry;
  acornCrocketGeo: THREE.LatheGeometry;
  hurricaneChimneyGeo: THREE.LatheGeometry;
  concaveReflectorGeo: THREE.LatheGeometry;
  filamentHairpinGeo: THREE.TubeGeometry;
  spearExtrudeGeo: THREE.BufferGeometry;
  spearFerruleGeo: THREE.CylinderGeometry;
  spearCollarRingGeo: THREE.TorusGeometry;
  bollardAtticBaseGeo: THREE.LatheGeometry;
  bollardDomeGeo: THREE.LatheGeometry;
  bollardFinialGeo: THREE.LatheGeometry;
  cScrollVoluteGeo: THREE.TubeGeometry;
  medallionOuterGeo: THREE.TorusGeometry;
  medallionInnerGeo: THREE.TorusGeometry;
  medallionCenterGeo: THREE.CylinderGeometry;
  medallionDomeGeo: THREE.SphereGeometry;
  medallionPetalGeo: THREE.SphereGeometry;
  medallionLugGeo: THREE.CylinderGeometry;
  medallionBudGeo: THREE.SphereGeometry;
}

let _sharedGeos: SharedLanternGeos | null = null;

function getSharedHeritageGeos(): SharedLanternGeos {
  if (_sharedGeos) return _sharedGeos;

  // Smooth 24-segment turned brass hanging acorn pendulum (height 0.14m downward)
  const pendPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.058, 0.0),
    new THREE.Vector2(0.044, -0.018),
    new THREE.Vector2(0.028, -0.032),
    new THREE.Vector2(0.052, -0.062),
    new THREE.Vector2(0.044, -0.095),
    new THREE.Vector2(0.02, -0.125),
    new THREE.Vector2(0.001, -0.148),
  ];
  const pendulumGeo = new THREE.LatheGeometry(pendPts, 24);
  pendulumGeo.computeVertexNormals();

  // Smooth 24-segment turned brass flame/urn spire finial (height 0.24m)
  const spirePts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.052, 0.022),
    new THREE.Vector2(0.062, 0.054),
    new THREE.Vector2(0.034, 0.086),
    new THREE.Vector2(0.046, 0.118),
    new THREE.Vector2(0.028, 0.155),
    new THREE.Vector2(0.013, 0.20),
    new THREE.Vector2(0.001, 0.245),
  ];
  const spireFinialGeo = new THREE.LatheGeometry(spirePts, 24);
  spireFinialGeo.computeVertexNormals();

  // Turned 20-segment corner acorn crocket (height 0.068m)
  const acornPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.022, 0.0),
    new THREE.Vector2(0.024, 0.014),
    new THREE.Vector2(0.014, 0.024),
    new THREE.Vector2(0.02, 0.04),
    new THREE.Vector2(0.012, 0.056),
    new THREE.Vector2(0.001, 0.07),
  ];
  const acornCrocketGeo = new THREE.LatheGeometry(acornPts, 20);
  acornCrocketGeo.computeVertexNormals();

  // Beveled Halberd / Fleur-de-lis Wrought-Iron Spearhead silhouette (y = 0 at ferrule base -> 0.17m tip)
  const spearShape = new THREE.Shape();
  spearShape.moveTo(0, 0);
  spearShape.lineTo(0.022, 0.008);
  spearShape.quadraticCurveTo(0.042, 0.036, 0.034, 0.062);
  spearShape.quadraticCurveTo(0.019, 0.095, 0.005, 0.155);
  spearShape.lineTo(0, 0.172);
  spearShape.lineTo(-0.005, 0.155);
  spearShape.quadraticCurveTo(-0.019, 0.095, -0.034, 0.062);
  spearShape.quadraticCurveTo(-0.042, 0.036, -0.022, 0.008);
  spearShape.closePath();

  const spearExtrudeGeo = new THREE.ExtrudeGeometry(spearShape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 1,
    curveSegments: 5,
  });
  spearExtrudeGeo.translate(0, 0, -0.008);
  spearExtrudeGeo.computeBoundingBox();
  const spearUv = spearExtrudeGeo.attributes.uv;
  const spearPos = spearExtrudeGeo.attributes.position;
  if (spearUv && spearPos) {
    for (let i = 0; i < spearPos.count; i++) {
      spearUv.setXY(i, (spearPos.getX(i) + 0.05) / 0.10, spearPos.getY(i) / 0.175);
    }
    spearUv.needsUpdate = true;
  }
  spearExtrudeGeo.computeVertexNormals();

  // Normalized sculpted hurricane glass chimney profile (y: 0..1, radial unit 1)
  const chimneyPts = [
    new THREE.Vector2(0.56, 0.0),
    new THREE.Vector2(0.68, 0.08),
    new THREE.Vector2(0.98, 0.28),
    new THREE.Vector2(1.00, 0.44),
    new THREE.Vector2(0.76, 0.66),
    new THREE.Vector2(0.60, 0.82),
    new THREE.Vector2(0.64, 0.94),
    new THREE.Vector2(0.70, 1.00),
  ];
  const hurricaneChimneyGeo = new THREE.LatheGeometry(chimneyPts, 20);
  hurricaneChimneyGeo.computeVertexNormals();

  // Normalized concave stepped brass upper reflector dish (r: 0.08..1.0)
  const reflPts = [
    new THREE.Vector2(0.08, 0.04),
    new THREE.Vector2(0.46, 0.032),
    new THREE.Vector2(0.84, 0.012),
    new THREE.Vector2(0.98, -0.012),
    new THREE.Vector2(1.02, -0.022),
    new THREE.Vector2(0.94, -0.026),
  ];
  const concaveReflectorGeo = new THREE.LatheGeometry(reflPts, 20);
  concaveReflectorGeo.computeVertexNormals();

  // Normalized tungsten Edison squirrel-cage hairpin filament loop (y: 0..1, r: ~1)
  const filCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.32, 0.0, 0),
    new THREE.Vector3(0.74, 0.24, 0),
    new THREE.Vector3(0.94, 0.56, 0),
    new THREE.Vector3(0.76, 0.88, 0),
    new THREE.Vector3(0.40, 1.00, 0),
  ]);
  const filamentHairpinGeo = new THREE.TubeGeometry(filCurve, 10, 0.048, 5, false);

  const spearFerruleGeo = new THREE.CylinderGeometry(0.024, 0.020, 0.044, 10);
  const spearCollarRingGeo = new THREE.TorusGeometry(0.042, 0.0095, 6, 14);
  spearCollarRingGeo.rotateX(Math.PI / 2);

  // 24-seg Bollard Attic Base Molding (height 0.13m)
  const bollardBasePts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.245, 0.0),
    new THREE.Vector2(0.245, 0.032),
    new THREE.Vector2(0.222, 0.058),
    new THREE.Vector2(0.195, 0.085),
    new THREE.Vector2(0.212, 0.108),
    new THREE.Vector2(0.186, 0.132),
    new THREE.Vector2(0.001, 0.132),
  ];
  const bollardAtticBaseGeo = new THREE.LatheGeometry(bollardBasePts, 24);
  bollardAtticBaseGeo.computeVertexNormals();

  // 24-seg Stepped Molded Bronze Dome Cap for Bollards (height 0.15m)
  const domePts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.178, 0.0),
    new THREE.Vector2(0.184, 0.022),
    new THREE.Vector2(0.162, 0.045),
    new THREE.Vector2(0.138, 0.082),
    new THREE.Vector2(0.092, 0.118),
    new THREE.Vector2(0.048, 0.142),
    new THREE.Vector2(0.001, 0.152),
  ];
  const bollardDomeGeo = new THREE.LatheGeometry(domePts, 24);
  bollardDomeGeo.computeVertexNormals();

  // 24-seg Bollard Brass Acorn Finial (height 0.145m)
  const finPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.055, 0.0),
    new THREE.Vector2(0.04, 0.022),
    new THREE.Vector2(0.058, 0.058),
    new THREE.Vector2(0.046, 0.095),
    new THREE.Vector2(0.022, 0.125),
    new THREE.Vector2(0.001, 0.148),
  ];
  const bollardFinialGeo = new THREE.LatheGeometry(finPts, 24);
  bollardFinialGeo.computeVertexNormals();

  // Smooth 16-seg spiral C-volute scroll arm
  const cCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.0, 0),
    new THREE.Vector3(0.09, 0.11, 0),
    new THREE.Vector3(0.20, 0.145, 0),
    new THREE.Vector3(0.285, 0.08, 0),
    new THREE.Vector3(0.275, -0.015, 0),
    new THREE.Vector3(0.21, -0.038, 0),
    new THREE.Vector3(0.165, 0.012, 0),
    new THREE.Vector3(0.195, 0.048, 0),
  ]);
  const cScrollVoluteGeo = new THREE.TubeGeometry(cCurve, 16, 0.0125, 6, false);

  const medallionOuterGeo = new THREE.TorusGeometry(0.24, 0.019, 7, 22);
  const medallionInnerGeo = new THREE.TorusGeometry(0.145, 0.015, 7, 18);
  const medallionCenterGeo = new THREE.CylinderGeometry(0.056, 0.062, 0.028, 14);
  medallionCenterGeo.rotateX(Math.PI / 2);
  const medallionDomeGeo = new THREE.SphereGeometry(0.036, 10, 8);
  const medallionPetalGeo = new THREE.SphereGeometry(0.028, 7, 5);
  const medallionLugGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.095, 6);
  const medallionBudGeo = new THREE.SphereGeometry(0.018, 7, 5);

  _sharedGeos = {
    pendulumGeo,
    spireFinialGeo,
    acornCrocketGeo,
    hurricaneChimneyGeo,
    concaveReflectorGeo,
    filamentHairpinGeo,
    spearExtrudeGeo,
    spearFerruleGeo,
    spearCollarRingGeo,
    bollardAtticBaseGeo,
    bollardDomeGeo,
    bollardFinialGeo,
    cScrollVoluteGeo,
    medallionOuterGeo,
    medallionInnerGeo,
    medallionCenterGeo,
    medallionDomeGeo,
    medallionPetalGeo,
    medallionLugGeo,
    medallionBudGeo,
  };
  return _sharedGeos;
}

export interface HexLanternBuildOptions {
  hangingDrop?: boolean;
  bulbAccentMat?: THREE.Material;
  withLight?: boolean;
  lightIntensityScale?: number;
  lightDistance?: number;
  lightColor?: number;
}

/**
 * Museum-grade Glazed Hexagonal / Octagonal Heritage Lantern Cage:
 * - 24-seg molded iron catch pan, brass bezel collar, and optional turned acorn drop
 * - Glazed porcelain burner socket, stepped brass burner cup, glowing Edison filament core,
 *   warm inner mantle, radial additive light-scatter halo, and concave brass upper reflector dish
 * - Clear beveled leaded glass panes with horizontal brass sash, corner chamfered mullions,
 *   brass corner rivets, and delicate diamond-cross leaded window muntins
 * - Curved 24-seg Lathe ogee verdigris copper hood with raised brass hip-seam ribs,
 *   turned brass corner acorn crockets, 16-seg louvered smoke-vent turret, and 24-seg flame spire
 * - Embedded VirtualBeaconLight anchor so nearby stonework, ironwork, and ground catch warm golden light
 */
export function buildDetailedHexLanternCage(
  parent: THREE.Group,
  y: number,
  radius: number,
  height: number,
  sides: number,
  mats: HeritageLanternMaterialSet,
  opts: HexLanternBuildOptions = {},
): THREE.Group {
  const geos = getSharedHeritageGeos();
  const glassMat = mats.lanternGlass ?? createLanternGlassMaterial(mats.textures);
  const chimneyMat = createLanternHurricaneChimneyMaterial(mats.textures);
  const haloMat = createLanternGlowHaloMaterial(mats.textures);
  const porcelainMat = createLanternPorcelainMaterial(mats.textures);
  const bulbMat = opts.bulbAccentMat ?? createHeritageLampBulbMaterial(mats.textures);

  const cage = new THREE.Group();
  cage.position.y = y;

  const botR = radius * 0.80;
  const topR = radius * 1.05;
  const midR = (botR + topR) * 0.5;
  // Scale internal vertical hardware down for short micro-lanterns (0.20-0.30m)
  // so the brass burner/socket never buries the glowing Edison filament & halo!
  const hs = Math.min(1, Math.max(0.36, height / 0.44));
  const panTopY = 0.056 * Math.max(0.48, hs);

  // 1. Sculpted 24-seg Turned Bottom Gallery Pan & Molded Brass Collar
  const panPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(botR * 0.62, 0.0),
    new THREE.Vector2(botR * 0.86, panTopY * 0.32),
    new THREE.Vector2(botR + 0.026, panTopY * 0.78),
    new THREE.Vector2(botR + 0.02, panTopY),
    new THREE.Vector2(botR * 0.72, panTopY),
    new THREE.Vector2(0.001, panTopY * 0.75),
  ];
  const panGeo = new THREE.LatheGeometry(panPts, Math.max(20, sides * 3));
  panGeo.computeVertexNormals();
  const botPan = new THREE.Mesh(panGeo, mats.wroughtIron);

  const botBrassRing = new THREE.Mesh(
    new THREE.TorusGeometry(botR + 0.022, 0.011 * Math.max(0.7, hs), 10, Math.max(20, sides * 3)),
    mats.brass,
  );
  botBrassRing.rotation.x = Math.PI / 2;
  botBrassRing.position.y = panTopY;
  cage.add(botPan, botBrassRing);

  if (opts.hangingDrop) {
    const drop = new THREE.Mesh(geos.pendulumGeo, mats.brass);
    drop.position.y = 0.004;
    drop.scale.setScalar(Math.max(0.8, radius / 0.15));
    markNonCollidable(drop);
    cage.add(drop);
  }

  // 2. Heritage Brass Burner Gallery, Porcelain Insulator, Tungsten Edison Filaments & Hurricane Chimney
  const fountH = 0.036 * hs;
  const fountBase = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.27, radius * 0.34, fountH, 16),
    mats.brass,
  );
  fountBase.position.y = panTopY + fountH * 0.4;

  const galleryH = 0.028 * hs;
  const galleryCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.21, radius * 0.25, galleryH, 16),
    mats.brass,
  );
  galleryCollar.position.y = fountBase.position.y + fountH * 0.5 + galleryH * 0.45;

  const airRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.23, 0.0065 * Math.max(0.6, hs), 6, 16),
    mats.brass,
  );
  airRing.rotation.x = Math.PI / 2;
  airRing.position.y = galleryCollar.position.y - galleryH * 0.12;

  // Knurled brass dimmer/wick-adjuster stem & wheel projecting neatly from gallery
  const wickStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0045 * Math.max(0.7, hs), 0.0045 * Math.max(0.7, hs), radius * 0.24, 6),
    mats.brass,
  );
  wickStem.rotation.z = Math.PI / 2;
  wickStem.position.set(radius * 0.28, galleryCollar.position.y, 0);
  const wickWheel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014 * Math.max(0.7, hs), 0.014 * Math.max(0.7, hs), 0.008, 12),
    mats.brass,
  );
  wickWheel.rotation.z = Math.PI / 2;
  wickWheel.position.set(radius * 0.40, galleryCollar.position.y, 0);

  const cupH = 0.026 * hs;
  const porcelainCup = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.125, radius * 0.155, cupH, 14),
    porcelainMat,
  );
  porcelainCup.position.y = galleryCollar.position.y + galleryH * 0.5 + cupH * 0.45;

  const sockH = 0.028 * hs;
  const screwSocket = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.095, radius * 0.105, sockH, 14),
    mats.brass,
  );
  screwSocket.position.y = porcelainCup.position.y + cupH * 0.5 + sockH * 0.42;

  const socketTopY = screwSocket.position.y + sockH * 0.5;
  const filamentBaseY = Math.max(socketTopY + 0.004, height * 0.30);
  const filamentH = Math.max(0.052, height * 0.38);

  const glassStem = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.036, radius * 0.050, Math.max(0.018, filamentBaseY - socketTopY + 0.012), 10),
    chimneyMat,
  );
  glassStem.position.y = socketTopY + Math.max(0.018, filamentBaseY - socketTopY) * 0.5;

  // Upper brass spider ring supporting 6 glowing arched tungsten filament hairpins
  const spiderRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.11, 0.0055 * Math.max(0.65, hs), 6, 14),
    mats.brass,
  );
  spiderRing.rotation.x = Math.PI / 2;
  spiderRing.position.y = filamentBaseY + filamentH;

  const bulbRadius = radius * (height < 0.28 ? 0.26 : 0.17);
  const filamentCore = new THREE.Mesh(
    new THREE.SphereGeometry(bulbRadius, 12, 10),
    bulbMat,
  );
  filamentCore.scale.set(1.0, 1.38, 1.0);
  filamentCore.position.y = filamentBaseY + filamentH * 0.50;

  for (let fl = 0; fl < 6; fl++) {
    const loop = new THREE.Mesh(geos.filamentHairpinGeo, bulbMat);
    loop.position.y = filamentBaseY;
    loop.rotation.y = (fl / 6) * Math.PI * 2;
    loop.scale.set(radius * 0.28, filamentH, radius * 0.28);
    markNonCollidable(loop);
    cage.add(loop);
  }

  // Twin fine brass lead-in posts framing the filament cage
  for (const sx of [-1, 1]) {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0032, 0.0038, filamentH + 0.02, 6),
      mats.brass,
    );
    post.position.set(sx * radius * 0.085, filamentBaseY + filamentH * 0.44, 0);
    markNonCollidable(post);
    cage.add(post);
  }

  // Clear-amber fluted borosilicate hurricane glass chimney surrounding the filament assembly
  const chimneyBaseY = Math.max(socketTopY - 0.010, panTopY + 0.022);
  const chimneyH = Math.max(0.08, height * 0.78 - chimneyBaseY);
  const chimney = new THREE.Mesh(geos.hurricaneChimneyGeo, chimneyMat);
  chimney.position.y = chimneyBaseY;
  chimney.scale.set(radius * 0.48, chimneyH, radius * 0.48);
  chimney.renderOrder = 1;

  const chimneyRim = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.34, 0.0055 * Math.max(0.65, hs), 6, 16),
    mats.brass,
  );
  chimneyRim.rotation.x = Math.PI / 2;
  chimneyRim.position.y = chimneyBaseY + chimneyH;

  // Slim upper/lower louver reflector rings framing the glowing chamber without blocking the bulb
  for (const ly of [height * 0.24, height * 0.76]) {
    const louverRing = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.56, radius * 0.64, 0.006, 18, 1, true),
      mats.brass,
    );
    louverRing.position.y = ly;
    markNonCollidable(louverRing);
    cage.add(louverRing);
  }

  const haloSize = radius * (height < 0.28 ? 2.15 : 1.65);
  const haloGeo = new THREE.PlaneGeometry(haloSize, height * 0.84);
  for (const ang of [0, Math.PI / 3, (2 * Math.PI) / 3]) {
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.position.y = filamentBaseY + filamentH * 0.48;
    halo.rotation.y = ang;
    halo.renderOrder = 3;
    markNonCollidable(halo);
    cage.add(halo);
  }

  // Curved concave polished brass upper reflector dish + heat-deflector smoke bell
  const topReflector = new THREE.Mesh(geos.concaveReflectorGeo, mats.brass);
  topReflector.position.y = height * 0.86;
  topReflector.scale.set(topR * 0.68, 1, topR * 0.68);

  const smokeBell = new THREE.Mesh(
    new THREE.ConeGeometry(topR * 0.22, 0.042 * Math.max(0.65, hs), 16),
    mats.brass,
  );
  smokeBell.position.y = height * 0.92;

  for (const m of [
    fountBase,
    galleryCollar,
    airRing,
    wickStem,
    wickWheel,
    porcelainCup,
    screwSocket,
    glassStem,
    spiderRing,
    filamentCore,
    chimney,
    chimneyRim,
    topReflector,
    smokeBell,
  ]) {
    markNonCollidable(m);
  }
  cage.add(
    fountBase,
    galleryCollar,
    airRing,
    wickStem,
    wickWheel,
    porcelainCup,
    screwSocket,
    glassStem,
    spiderRing,
    filamentCore,
    chimney,
    chimneyRim,
    topReflector,
    smokeBell,
  );

  // 3. Clear Beveled Glass Frustum + Precision Leaded Sash & Mullions
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(topR * 0.94, botR * 0.94, height - 0.04, sides, 1, true),
    glassMat,
  );
  glass.position.y = height * 0.5 + 0.025;
  glass.renderOrder = 2;
  markNonCollidable(glass);
  cage.add(glass);

  // Molded top iron cornice collar & brass lip
  const topCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(topR + 0.048, topR + 0.026, 0.044, sides),
    mats.wroughtIron,
  );
  topCollar.position.y = height + 0.018;
  const topBrassLip = new THREE.Mesh(
    new THREE.TorusGeometry(topR + 0.022, 0.010, 10, Math.max(20, sides * 3)),
    mats.brass,
  );
  topBrassLip.rotation.x = Math.PI / 2;
  topBrassLip.position.y = height - 0.004;

  // Smooth circular brass glazing sash hugging the inside/outside of the mullions cleanly
  const midSash = new THREE.Mesh(
    new THREE.TorusGeometry(midR + 0.005, 0.009, 10, Math.max(24, sides * 4)),
    mats.brass,
  );
  midSash.rotation.x = Math.PI / 2;
  midSash.position.y = height * 0.55;
  markNonCollidable(midSash);
  markNonCollidable(topBrassLip);
  cage.add(topCollar, topBrassLip, midSash);

  const tiltAng = Math.atan2(topR - botR, height);
  const ribLen = Math.hypot(topR - botR, height - 0.01);
  const faceCenterFactor = Math.cos(Math.PI / sides);

  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    const rx = Math.sin(a) * (midR + 0.008);
    const rz = Math.cos(a) * (midR + 0.008);

    // Sculpted chamfered corner stanchion (8-sided bar instead of sharp rectangular box)
    const stanchionGroup = new THREE.Group();
    stanchionGroup.position.set(rx, height * 0.5 + 0.02, rz);
    stanchionGroup.rotation.y = a;

    const rib = new THREE.Mesh(
      new THREE.CylinderGeometry(0.013, 0.013, ribLen, 8),
      mats.wroughtIron,
    );
    rib.rotation.x = -tiltAng;

    const midBoss = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), mats.brass);
    midBoss.position.set(0, height * 0.04, 0.008);
    const topBoss = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), mats.brass);
    topBoss.position.set(0, ribLen * 0.44, 0.008);
    markNonCollidable(rib);
    markNonCollidable(midBoss);
    markNonCollidable(topBoss);
    stanchionGroup.add(rib, midBoss, topBoss);
    cage.add(stanchionGroup);

    // Turned brass acorn crocket seated cleanly on each hood eave corner
    const eaveCornerR = topR + 0.072;
    const crocket = new THREE.Mesh(geos.acornCrocketGeo, mats.brass);
    crocket.position.set(
      Math.sin(a) * eaveCornerR,
      height + 0.056,
      Math.cos(a) * eaveCornerR,
    );
    crocket.scale.setScalar(Math.max(0.8, radius / 0.16));
    markNonCollidable(crocket);
    cage.add(crocket);

    // Leaded window muntin cross-bars on each glazed face
    const faceA = a + Math.PI / sides;
    const faceR = midR * faceCenterFactor + 0.004;
    const faceW = 2 * midR * Math.sin(Math.PI / sides) * 0.78;
    const muntinGroup = new THREE.Group();
    muntinGroup.position.set(Math.sin(faceA) * faceR, height * 0.5 + 0.02, Math.cos(faceA) * faceR);
    muntinGroup.rotation.y = faceA;

    const vBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0045, 0.0045, ribLen * 0.92, 6),
      mats.wroughtIron,
    );
    vBar.rotation.x = -tiltAng;

    // Fine leaded diamond cross tracery in upper transom section
    const diagLen = Math.hypot(faceW * 0.85, height * 0.36);
    const diagAng = Math.atan2(faceW * 0.85, height * 0.36);
    for (const s of [-1, 1]) {
      const diag = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0036, 0.0036, diagLen, 6),
        mats.wroughtIron,
      );
      diag.position.set(0, height * 0.21, 0);
      diag.rotation.z = s * diagAng;
      diag.rotation.x = -tiltAng;
      markNonCollidable(diag);
      muntinGroup.add(diag);
    }
    markNonCollidable(vBar);
    muntinGroup.add(vBar);
    cage.add(muntinGroup);
  }

  // 4. Curved 24-seg Ogee Verdigris Copper Hood with Raised Brass Hip Ribs
  const hoodBaseY = height + 0.036;
  const hoodH = height * 0.44;
  const hoodPts: THREE.Vector2[] = [];
  const hoodSteps = 10;
  const eaveR = topR + 0.105;
  const neckR = topR * 0.44;
  for (let i = 0; i <= hoodSteps; i++) {
    const t = i / hoodSteps;
    // Concave-to-convex ogee bell profile
    const r = eaveR - (eaveR - neckR) * Math.pow(t, 0.72) + Math.sin(t * Math.PI) * 0.016;
    const hy = Math.pow(t, 1.15) * hoodH;
    hoodPts.push(new THREE.Vector2(r, hy));
  }
  const lowerHoodGeo = new THREE.LatheGeometry(hoodPts, 24);
  lowerHoodGeo.computeVertexNormals();
  const lowerHood = new THREE.Mesh(lowerHoodGeo, mats.verdigris);
  lowerHood.position.y = hoodBaseY;
  markNonCollidable(lowerHood);
  cage.add(lowerHood);

  // Brass hip ribs hugging the exact ogee hood contour along each corner
  const hipCurvePts = hoodPts.map((p) => new THREE.Vector3(p.x + 0.005, p.y, 0));
  const hipGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hipCurvePts), 14, 0.0075, 6, false);
  for (let i = 0; i < sides; i++) {
    const rib = new THREE.Mesh(hipGeo, mats.brass);
    rib.position.y = hoodBaseY;
    rib.rotation.y = (i / sides) * Math.PI * 2 + Math.PI / 2;
    markNonCollidable(rib);
    cage.add(rib);
  }

  // 5. Louvered Smoke-Vent Turret Drum + Upper Dome + Turned Brass Spire
  const turretY = hoodBaseY + hoodH;
  const louverDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(neckR * 0.96, neckR * 1.02, 0.056, 16),
    mats.wroughtIron,
  );
  louverDrum.position.y = turretY + 0.024;
  markNonCollidable(louverDrum);
  cage.add(louverDrum);

  // 12 crisp brass vertical vent ribs around the smoke-vent drum
  for (let v = 0; v < 12; v++) {
    const va = (v / 12) * Math.PI * 2;
    const vRib = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.044, 0.012), mats.brass);
    vRib.position.set(Math.sin(va) * neckR * 1.01, turretY + 0.024, Math.cos(va) * neckR * 1.01);
    vRib.rotation.y = va;
    markNonCollidable(vRib);
    cage.add(vRib);
  }

  const louverRim = new THREE.Mesh(
    new THREE.TorusGeometry(neckR * 1.06, 0.011, 8, 20),
    mats.brass,
  );
  louverRim.rotation.x = Math.PI / 2;
  louverRim.position.y = turretY + 0.054;

  const upperHoodPts = [
    new THREE.Vector2(neckR * 1.12, 0.0),
    new THREE.Vector2(neckR * 0.78, 0.036),
    new THREE.Vector2(neckR * 0.36, 0.072),
    new THREE.Vector2(0.001, 0.095),
  ];
  const upperHoodGeo = new THREE.LatheGeometry(upperHoodPts, 24);
  upperHoodGeo.computeVertexNormals();
  const upperHood = new THREE.Mesh(upperHoodGeo, mats.verdigris);
  upperHood.position.y = turretY + 0.056;

  const spire = new THREE.Mesh(geos.spireFinialGeo, mats.brass);
  spire.position.y = turretY + 0.125;
  spire.scale.setScalar(Math.max(0.72, radius / 0.17));

  for (const m of [louverRim, upperHood, spire]) markNonCollidable(m);
  cage.add(louverRim, upperHood, spire);

  // 6. Real Warm Virtual Point Light centered in glass chamber
  if (opts.withLight !== false) {
    attachVirtualBeaconLight(cage, 0, height * 0.50, 0, {
      color: opts.lightColor ?? 0xffb65c,
      distance: opts.lightDistance ?? 18,
      decay: 1.55,
      intensityScale: opts.lightIntensityScale ?? 2.35,
      warmFlicker: true,
      flickerAmp: 0.035,
    });
  }

  parent.add(cage);
  return cage;
}

/**
 * Museum-Grade Sculpted Heritage Gate Apron Stone & Louvered Bronze Lantern Bollard.
 * Replaces coarse 5-primitive cylinder/cone bollards with fluted limestone masonry,
 * Attic base, glowing bronze louvered light collar, and turned finial.
 */
export function buildDetailedHeritageStoneBollard(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  mats: HeritageLanternMaterialSet,
  withLight = true,
): THREE.Group {
  const geos = getSharedHeritageGeos();
  const limestone = mats.carvedLimestone ?? createCarvedSilverLimestoneMaterial(mats.textures);
  const slate = mats.slate ?? mats.wroughtIron;
  const chimneyMat = createLanternHurricaneChimneyMaterial(mats.textures);
  const porcelainMat = createLanternPorcelainMaterial(mats.textures);
  const bulbMat = createHeritageLampBulbMaterial(mats.textures);
  const haloMat = createLanternGlowHaloMaterial(mats.textures);
  const groundGlowMat = createBollardGroundGlowMaterial(mats.textures);

  const g = new THREE.Group();
  g.position.set(x, y, z);

  // 1. Two-Tier Chamfered Slate Plinth + 4 Cast Bronze Corner Clamp Lugs & Hex Anchor Bolts
  const plinthLower = new THREE.Mesh(new THREE.CylinderGeometry(0.268, 0.285, 0.046, 16), slate);
  plinthLower.position.y = 0.023;
  plinthLower.castShadow = true;
  plinthLower.receiveShadow = true;

  const plinthUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.246, 0.262, 0.042, 16), slate);
  plinthUpper.position.y = 0.066;
  plinthUpper.castShadow = true;
  plinthUpper.receiveShadow = true;
  g.add(plinthLower, plinthUpper);

  for (let b = 0; b < 4; b++) {
    const ba = (b / 4) * Math.PI * 2 + Math.PI / 4;
    const lug = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.024, 0.046), mats.brass);
    lug.position.set(Math.cos(ba) * 0.228, 0.092, Math.sin(ba) * 0.228);
    lug.rotation.y = -ba;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.020, 6), mats.brass);
    bolt.position.set(Math.cos(ba) * 0.230, 0.106, Math.sin(ba) * 0.230);
    markNonCollidable(lug);
    markNonCollidable(bolt);
    g.add(lug, bolt);
  }

  // 2. Lathe-Turned Attic Base Molding + Dual Brass Astragal Rings
  const atticBase = new THREE.Mesh(geos.bollardAtticBaseGeo, limestone);
  atticBase.position.y = 0.086;
  atticBase.castShadow = true;
  g.add(atticBase);

  const baseBrassRing = new THREE.Mesh(new THREE.TorusGeometry(0.186, 0.012, 10, 28), mats.brass);
  baseBrassRing.rotation.x = Math.PI / 2;
  baseBrassRing.position.y = 0.218;
  markNonCollidable(baseBrassRing);
  g.add(baseBrassRing);

  // 3. Turned Limestone Shaft with Carved Apophyge + Recessed Fluted Pilasters + Studded Bronze Band Collar
  const shaftProfile = [
    new THREE.Vector2(0.001, 0.218),
    new THREE.Vector2(0.186, 0.218),
    new THREE.Vector2(0.174, 0.244),
    new THREE.Vector2(0.168, 0.340),
    new THREE.Vector2(0.158, 0.440),
    new THREE.Vector2(0.150, 0.560),
    new THREE.Vector2(0.146, 0.625),
    new THREE.Vector2(0.158, 0.652),
    new THREE.Vector2(0.174, 0.678),
    new THREE.Vector2(0.176, 0.706),
    new THREE.Vector2(0.001, 0.706),
  ];
  const shaftGeo = new THREE.LatheGeometry(shaftProfile, 28);
  shaftGeo.computeVertexNormals();
  const shaft = new THREE.Mesh(shaftGeo, limestone);
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  g.add(shaft);

  // Mid-shaft heritage bronze medallion belt + 12 micro brass rosette studs
  const midBelt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.165, 0.168, 0.036, 28),
    mats.wroughtIron,
  );
  midBelt.position.y = 0.445;
  const midBeltTopRim = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.007, 8, 28), mats.brass);
  midBeltTopRim.rotation.x = Math.PI / 2;
  midBeltTopRim.position.y = 0.464;
  const midBeltBotRim = new THREE.Mesh(new THREE.TorusGeometry(0.168, 0.007, 8, 28), mats.brass);
  midBeltBotRim.rotation.x = Math.PI / 2;
  midBeltBotRim.position.y = 0.426;
  markNonCollidable(midBelt);
  markNonCollidable(midBeltTopRim);
  markNonCollidable(midBeltBotRim);
  g.add(midBelt, midBeltTopRim, midBeltBotRim);

  for (let s = 0; s < 12; s++) {
    const sa = (s / 12) * Math.PI * 2;
    const stud = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 8, 6), mats.brass);
    stud.position.set(Math.sin(sa) * 0.167, 0.445, Math.cos(sa) * 0.167);
    markNonCollidable(stud);
    g.add(stud);
  }

  // Sculpted tapered vertical limestone pilasters split cleanly above and below the bronze belt
  const fluteSlopeLower = Math.atan2(0.175 - 0.163, 0.16);
  const fluteSlopeUpper = Math.atan2(0.159 - 0.147, 0.15);
  for (let f = 0; f < 12; f++) {
    const fa = (f / 12) * Math.PI * 2;
    const fLowerG = new THREE.Group();
    fLowerG.position.set(Math.sin(fa) * 0.166, 0.33, Math.cos(fa) * 0.166);
    fLowerG.rotation.y = fa;
    const fLower = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.012, 0.155, 8), limestone);
    fLower.rotation.x = -fluteSlopeLower;
    markNonCollidable(fLower);
    fLowerG.add(fLower);

    const fUpperG = new THREE.Group();
    fUpperG.position.set(Math.sin(fa) * 0.151, 0.548, Math.cos(fa) * 0.151);
    fUpperG.rotation.y = fa;
    const fUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.145, 8), limestone);
    fUpper.rotation.x = -fluteSlopeUpper;
    markNonCollidable(fUpper);
    fUpperG.add(fUpper);

    g.add(fLowerG, fUpperG);
  }

  // Capital Neck Brass Gallery Tray & Astragal Ring
  const neckBrass = new THREE.Mesh(new THREE.TorusGeometry(0.176, 0.013, 10, 28), mats.brass);
  neckBrass.rotation.x = Math.PI / 2;
  neckBrass.position.y = 0.706;
  const galleryDeck = new THREE.Mesh(new THREE.CylinderGeometry(0.164, 0.172, 0.016, 24), slate);
  galleryDeck.position.y = 0.708;
  markNonCollidable(neckBrass);
  markNonCollidable(galleryDeck);
  g.add(neckBrass, galleryDeck);

  // 4. Illuminated Lantern Gallery: Brass Socket, Porcelain Insulator, Edison Hairpins,
  //    Stacked Brass Anti-Glare Louvers, Prismatic Glass Fresnel Sleeve & Additive Halo Aura
  const bollardSocket = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.068, 0.022, 16), mats.brass);
  bollardSocket.position.y = 0.724;
  const bollardInsulator = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.018, 14), porcelainMat);
  bollardInsulator.position.y = 0.740;
  const bollardFilamentCore = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), bulbMat);
  bollardFilamentCore.scale.set(0.95, 1.38, 0.95);
  bollardFilamentCore.position.y = 0.778;
  const bollardSpider = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.0055, 8, 16), mats.brass);
  bollardSpider.rotation.x = Math.PI / 2;
  bollardSpider.position.y = 0.812;

  for (let bf = 0; bf < 6; bf++) {
    const ba = (bf / 6) * Math.PI * 2;
    const loop = new THREE.Mesh(geos.filamentHairpinGeo, bulbMat);
    loop.position.y = 0.746;
    loop.rotation.y = ba;
    loop.scale.set(0.044, 0.064, 0.044);
    markNonCollidable(loop);
    g.add(loop);
  }

  // 3 Stacked Precision Brass Anti-Glare Louver Rings channeling warm light outward
  for (const ly of [0.746, 0.774, 0.802]) {
    const louver = new THREE.Mesh(
      new THREE.CylinderGeometry(0.118, 0.132, 0.008, 24, 1, true),
      mats.brass,
    );
    louver.position.y = ly;
    markNonCollidable(louver);
    g.add(louver);
  }

  // Clear fluted Fresnel glass sleeve + 12 prismatic glass refractor ribs
  const glowDiffuser = new THREE.Mesh(
    new THREE.CylinderGeometry(0.134, 0.134, 0.118, 24, 1, true),
    chimneyMat,
  );
  glowDiffuser.position.y = 0.772;
  glowDiffuser.renderOrder = 2;

  for (let pr = 0; pr < 12; pr++) {
    const pa = (pr / 12) * Math.PI * 2;
    const prism = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.112, 6), chimneyMat);
    prism.position.set(Math.sin(pa) * 0.134, 0.772, Math.cos(pa) * 0.134);
    prism.renderOrder = 2;
    markNonCollidable(prism);
    g.add(prism);
  }

  // Luminous crossed additive optical halo inside chamber (always softly glowing!)
  const haloGeo = new THREE.PlaneGeometry(0.24, 0.16);
  for (const ang of [0, Math.PI / 2]) {
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.position.y = 0.774;
    halo.rotation.y = ang;
    halo.renderOrder = 3;
    markNonCollidable(halo);
    g.add(halo);
  }

  for (const m of [bollardSocket, bollardInsulator, bollardFilamentCore, bollardSpider, glowDiffuser]) {
    markNonCollidable(m);
  }
  g.add(bollardSocket, bollardInsulator, bollardFilamentCore, bollardSpider, glowDiffuser);

  // 8 sculpted chamfered bronze & wrought-iron guard stanchions with brass base/top collars
  for (let m = 0; m < 8; m++) {
    const ma = (m / 8) * Math.PI * 2;
    const bx = Math.sin(ma) * 0.158;
    const bz = Math.cos(ma) * 0.158;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.128, 8), mats.wroughtIron);
    bar.position.set(bx, 0.772, bz);
    const botCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.016, 0.014, 8), mats.brass);
    botCollar.position.set(bx, 0.716, bz);
    const topCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.015, 0.014, 8), mats.brass);
    topCollar.position.set(bx, 0.828, bz);
    markNonCollidable(bar);
    markNonCollidable(botCollar);
    markNonCollidable(topCollar);
    g.add(bar, botCollar, topCollar);
  }

  // 5. Ribbed Molded Bronze Dome Cap + Upper Reflector + 24-seg Turned Brass Acorn Finial
  const domeReflector = new THREE.Mesh(geos.concaveReflectorGeo, mats.brass);
  domeReflector.position.y = 0.832;
  domeReflector.scale.set(0.145, 1, 0.145);
  markNonCollidable(domeReflector);

  const domeCap = new THREE.Mesh(geos.bollardDomeGeo, slate);
  domeCap.position.y = 0.828;
  domeCap.castShadow = true;

  // 8 curved raised bronze standing-seam ribs sweeping up the cupola dome
  const domeRibCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.178, 0.012, 0),
    new THREE.Vector3(0.146, 0.068, 0),
    new THREE.Vector3(0.092, 0.118, 0),
    new THREE.Vector3(0.044, 0.146, 0),
  ]);
  const domeRibGeo = new THREE.TubeGeometry(domeRibCurve, 10, 0.0055, 6, false);
  for (let dr = 0; dr < 8; dr++) {
    const rib = new THREE.Mesh(domeRibGeo, mats.brass);
    rib.position.y = 0.828;
    rib.rotation.y = (dr / 8) * Math.PI * 2;
    markNonCollidable(rib);
    g.add(rib);
  }

  const domeRim = new THREE.Mesh(new THREE.TorusGeometry(0.180, 0.012, 10, 28), mats.brass);
  domeRim.rotation.x = Math.PI / 2;
  domeRim.position.y = 0.832;
  const finial = new THREE.Mesh(geos.bollardFinialGeo, mats.brass);
  finial.position.y = 0.972;
  finial.scale.setScalar(0.88);
  markNonCollidable(domeRim);
  markNonCollidable(finial);
  g.add(domeReflector, domeCap, domeRim, finial);

  if (withLight) {
    // Soft golden radial light pool cast onto the stone apron around the bollard
    const groundPool = new THREE.Mesh(new THREE.CircleGeometry(1.18, 28), groundGlowMat);
    groundPool.rotation.x = -Math.PI / 2;
    groundPool.position.y = 0.005;
    groundPool.renderOrder = 2;
    markNonCollidable(groundPool);
    g.add(groundPool);

    attachVirtualBeaconLight(g, 0, 0.78, 0, {
      color: 0xffc675,
      distance: 11.5,
      decay: 1.65,
      intensityScale: 0.95,
      warmFlicker: true,
      flickerAmp: 0.025,
    });
  }

  parent.add(g);
  return g;
}

/**
 * Beveled Forged Halberd / Fleur-de-Lis Fence Spearhead + Turned Brass Socket Ferrule.
 * Replaces coarse 4-sided pyramid cones on fence bays and gates.
 */
export function buildForgedSpearFinial(
  parent: THREE.Group,
  x: number,
  baseY: number,
  z: number,
  scale: number,
  mats: HeritageLanternMaterialSet,
  withCollarRing = false,
): void {
  const geos = getSharedHeritageGeos();

  const ferrule = new THREE.Mesh(geos.spearFerruleGeo, mats.brass);
  ferrule.position.set(x, baseY + 0.022 * scale, z);
  ferrule.scale.setScalar(scale);
  markNonCollidable(ferrule);
  parent.add(ferrule);

  const spear = new THREE.Mesh(geos.spearExtrudeGeo, mats.brass);
  spear.position.set(x, baseY + 0.042 * scale, z);
  spear.scale.setScalar(scale);
  markNonCollidable(spear);
  parent.add(spear);

  if (withCollarRing) {
    const ring = new THREE.Mesh(geos.spearCollarRingGeo, mats.brass);
    ring.position.set(x, baseY + 0.042 * scale, z);
    ring.scale.setScalar(scale);
    markNonCollidable(ring);
    parent.add(ring);
  }
}

/**
 * High-Detail Symmetrical 4-Scroll Forged Wrought-Iron & Brass Lotus Medallion.
 * Smooth concentric rings, 8-petal brass rosette hub, 4 tangent spiral volutes
 * with turned brass seed buds, and picket clamp collars.
 */
export function buildScrollworkMedallion(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  scale: number,
  mats: HeritageLanternMaterialSet,
  withSideScrolls = true,
): THREE.Group {
  const geos = getSharedHeritageGeos();
  const med = new THREE.Group();
  med.position.set(x, y, z);
  med.scale.setScalar(scale);

  // Outer wrought-iron wreath + inner brass ring
  const outerWreath = new THREE.Mesh(geos.medallionOuterGeo, mats.wroughtIron);
  const innerBrassRing = new THREE.Mesh(geos.medallionInnerGeo, mats.brass);
  const centerDisc = new THREE.Mesh(geos.medallionCenterGeo, mats.wroughtIron);
  const centerDome = new THREE.Mesh(geos.medallionDomeGeo, mats.brass);
  centerDome.scale.set(1, 1, 0.65);

  for (const m of [outerWreath, innerBrassRing, centerDisc, centerDome]) markNonCollidable(m);
  med.add(outerWreath, innerBrassRing, centerDisc, centerDome);

  // 8 sculpted brass rosette petals radiating between center boss and inner brass ring
  for (let p = 0; p < 8; p++) {
    const a = (p / 8) * Math.PI * 2;
    const petal = new THREE.Mesh(geos.medallionPetalGeo, mats.brass);
    petal.scale.set(0.65, 1.45, 0.45);
    petal.position.set(Math.cos(a) * 0.088, Math.sin(a) * 0.088, 0);
    petal.rotation.z = a - Math.PI / 2;
    markNonCollidable(petal);
    med.add(petal);
  }

  // 4 iron cardinal bridge lugs gripping the outer ring to the inner brass ring
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2 + Math.PI / 4;
    const lug = new THREE.Mesh(geos.medallionLugGeo, mats.wroughtIron);
    lug.position.set(Math.cos(a) * 0.192, Math.sin(a) * 0.192, 0);
    lug.rotation.z = a - Math.PI / 2;
    markNonCollidable(lug);
    med.add(lug);
  }

  if (withSideScrolls) {
    // 4 smooth symmetrical spiral C-volutes with brass terminal seed buds & picket clamp sleeves
    for (const sx of [-1, 1] as const) {
      const clampSleeve = new THREE.Mesh(
        new THREE.BoxGeometry(0.044, 0.052, 0.056),
        mats.brass,
      );
      clampSleeve.position.set(sx * 0.24, 0, 0);
      markNonCollidable(clampSleeve);
      med.add(clampSleeve);

      for (const sy of [-1, 1] as const) {
        const scroll = new THREE.Mesh(geos.cScrollVoluteGeo, mats.wroughtIron);
        scroll.position.set(sx * 0.225, sy * 0.012, 0);
        scroll.scale.set(sx, sy, 1);
        markNonCollidable(scroll);
        med.add(scroll);

        // Brass terminal seed-bud inside the spiral eye
        const bud = new THREE.Mesh(geos.medallionBudGeo, mats.brass);
        bud.position.set(sx * (0.225 + 0.195), sy * (0.012 + 0.048), 0);
        markNonCollidable(bud);
        med.add(bud);
      }
    }
  }

  parent.add(med);
  return med;
}
