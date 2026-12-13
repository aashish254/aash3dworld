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
import {
  REFLECTIVE_WATER_ENV_UNIFORMS,
  applyRealisticWaterShader,
  applyUnderwaterBedCaustics,
} from './waterShader';
import {
  createUrliSculptedLilyPadGeo,
  createUrliWaterDiscGeo,
} from './urliLotusCraft';
import {
  createBotanicalLotusTextures,
  createRoundedSpoonLotusPetalGeo,
} from './lumbiniBuddhaSculpt';

export interface CertPlaqueEntry {
  id: string;
  title: string;
  issuer: string;
  date: string;
  accent: string;
}

export interface CredentialsOrreryConfig {
  triadLabel: string;
  triadSubtitle: string;
  primaryAccentHex: string;
  secondaryAccentHex: string;
  certs: [CertPlaqueEntry, CertPlaqueEntry, CertPlaqueEntry];
  seed: number;
}

function addStrutBetween(
  parent: THREE.Object3D,
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  rTop: number,
  rBot: number,
  mat: THREE.Material,
  radialSegments = 16,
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

function createOrreryMaterials(
  textures: ProceduralTextureSet,
  wingKey: string,
  primaryAccentHex: string,
  triadLabel: string,
  triadSubtitle: string,
) {
  const basaltTex = getCachedTexture('nova-orrery-basalt-tex-v2', () => {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = mulberry32(9101);
    ctx.fillStyle = '#1d222b';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 8200; i++) {
      const v = rand() > 0.45 ? Math.floor(42 + rand() * 26) : Math.floor(14 + rand() * 14);
      ctx.fillStyle = `rgba(${v}, ${v + 2}, ${v + 6}, 0.34)`;
      ctx.fillRect(rand() * 512, rand() * 512, 1.6, 1.6);
    }
    ctx.strokeStyle = 'rgba(8, 10, 16, 0.55)';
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

  const travertineTex = getCachedTexture('nova-orrery-travertine-tex-v2', () => {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = mulberry32(9102);
    ctx.fillStyle = '#d4cab8';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 64) {
      ctx.fillStyle = `rgba(182, 168, 145, ${0.14 + rand() * 0.14})`;
      ctx.fillRect(0, y, 512, 62);
      ctx.fillStyle = 'rgba(118, 106, 88, 0.36)';
      ctx.fillRect(0, y + 62, 512, 2);
    }
    for (let i = 0; i < 5200; i++) {
      const v = Math.floor(160 + rand() * 64);
      ctx.fillStyle = `rgba(${v}, ${v - 8}, ${v - 18}, 0.22)`;
      ctx.fillRect(rand() * 512, rand() * 512, 4 + rand() * 10, 1.4);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const darkBasaltMat = getCachedMaterial(textures, 'nova-orrery-basalt-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      map: basaltTex,
      normalMap: textures.rockNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.70,
      metalness: 0.14,
    }),
  );

  // Submerged basin floor & river pebble bed with animated river-matched Voronoi caustics
  const submergedBasinMat = getCachedMaterial(textures, 'nova-orrery-submerged-basin-v2', () => {
    const m = new THREE.MeshStandardMaterial({
      map: textures.pebbleMap ?? basaltTex,
      normalMap: textures.pebbleNormal ?? textures.rockNormal,
      normalScale: new THREE.Vector2(0.75, 0.75),
      color: 0x3b4852,
      roughness: 0.42,
      metalness: 0.08,
    });
    applyUnderwaterBedCaustics(m, {
      waterY: 0.50,
      causticScale: 1.45,
      strength: 1.05,
      baseLift: 0.26,
      tint: 0x26d8ef,
    });
    return m;
  });

  const riverCobbleMat = getCachedMaterial(textures, 'nova-orrery-cobble-mat-v2', () => {
    const m = new THREE.MeshStandardMaterial({
      map: textures.pebbleMap ?? textures.rockMap,
      normalMap: textures.pebbleNormal ?? textures.rockNormal,
      normalScale: new THREE.Vector2(0.65, 0.65),
      color: 0x62737c,
      roughness: 0.36,
      metalness: 0.06,
    });
    applyUnderwaterBedCaustics(m, {
      waterY: 0.50,
      causticScale: 1.45,
      strength: 0.95,
      baseLift: 0.22,
      tint: 0x26d8ef,
    });
    return m;
  });

  const travertineMat = getCachedMaterial(textures, 'nova-orrery-travertine-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      map: travertineTex,
      normalMap: textures.marbleWalkNormal ?? textures.sandstoneNormal,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughness: 0.66,
      metalness: 0.06,
    }),
  );

  const obsidianSteelMat = getCachedMaterial(textures, 'nova-orrery-obsidian-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0x1b222e,
      roughness: 0.32,
      metalness: 0.86,
    }),
  );

  const brushedTitaniumMat = getCachedMaterial(textures, 'nova-orrery-titanium-mat-v3', () =>
    new THREE.MeshStandardMaterial({
      color: 0xa3adb9,
      roughness: 0.38,
      metalness: 0.76,
      envMapIntensity: 0.50,
    }),
  );

  const clockworkBrassMat = getCachedMaterial(textures, 'nova-orrery-brass-mat-v3', () =>
    new THREE.MeshStandardMaterial({
      color: 0xa47d3d,
      roughness: 0.46,
      metalness: 0.72,
      envMapIntensity: 0.50,
    }),
  );

  const antiqueBronzeMat = getCachedMaterial(textures, 'nova-orrery-bronze-mat-v3', () =>
    new THREE.MeshStandardMaterial({
      color: 0x63482b,
      roughness: 0.52,
      metalness: 0.68,
      envMapIntensity: 0.45,
    }),
  );

  const copperConduitMat = getCachedMaterial(textures, 'nova-orrery-copper-mat-v3', () =>
    new THREE.MeshStandardMaterial({
      color: 0x9e5e36,
      roughness: 0.44,
      metalness: 0.74,
      envMapIntensity: 0.50,
    }),
  );

  const museumGlassMat = getCachedMaterial(textures, 'nova-orrery-glass-mat-v3', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xe2eef8,
      roughness: 0.24,
      metalness: 0.0,
      clearcoat: 0.14,
      clearcoatRoughness: 0.36,
      transparent: true,
      opacity: 0.07,
      depthWrite: false,
    }),
  );

  // Exact river-matched water surface shader (same deepTint & shallowTint as mountainAndTerrain.ts river)
  const fountainWaterMat = getCachedMaterial(textures, 'nova-orrery-river-water-mat-v2', () => {
    const m = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.06,
      metalness: 0.0,
      envMapIntensity: 0.14,
      transparent: true,
      opacity: 1.0,
      depthWrite: false,
    });
    applyRealisticWaterShader(m, REFLECTIVE_WATER_ENV_UNIFORMS.uWaterTime, {
      mode: 'pond',
      shape: 'circle',
      innerRadius: 1.12,
      maxRadius: 3.20,
      flowSpeed: 1.38,
      deepTint: 0x065386,
      shallowTint: 0x1fc4dd,
      clearBasin: true,
      causticScale: 1.25,
      depthScale: 1.05,
    });
    return m;
  });

  const waterJetCoreMat = getCachedMaterial(textures, 'nova-orrery-waterjet-core-v3', () => {
    const m = new THREE.MeshPhysicalMaterial({
      color: 0xe4fbff,
      roughness: 0.04,
      metalness: 0.04,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      emissive: new THREE.Color(0x22d3ee),
      emissiveIntensity: 0.28,
    });
    m.customProgramCacheKey = () => 'nova-orrery-jet-core-flow-v1';
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uStreamTime = REFLECTIVE_WATER_ENV_UNIFORMS.uWaterTime;
      shader.vertexShader = `
        varying vec2 vStreamUv;
        ${shader.vertexShader}
      `.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vStreamUv = uv;`,
      );
      shader.fragmentShader = `
        uniform float uStreamTime;
        varying vec2 vStreamUv;
        ${shader.fragmentShader}
      `.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float flowA = sin(vStreamUv.x * 26.0 - uStreamTime * 12.5 + sin(vStreamUv.y * 12.566) * 1.4);
         float flowB = sin(vStreamUv.x * 48.0 - uStreamTime * 18.0 - vStreamUv.y * 18.849);
         float streak = smoothstep(0.15, 0.92, flowA * 0.55 + flowB * 0.45);
         diffuseColor.rgb = mix(vec3(0.45, 0.88, 0.97), vec3(0.96, 1.0, 1.0), streak * 0.72);
         float endSoft = 1.0 - smoothstep(0.90, 1.0, vStreamUv.x);
         diffuseColor.a *= (0.70 + 0.26 * streak) * (0.35 + 0.65 * endSoft);`,
      );
    };
    return m;
  });

  const waterJetMistMat = getCachedMaterial(textures, 'nova-orrery-waterjet-mist-v3', () => {
    const m = new THREE.MeshPhysicalMaterial({
      color: 0xb8f3fc,
      roughness: 0.10,
      metalness: 0.02,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      emissive: new THREE.Color(0x0ea5e9),
      emissiveIntensity: 0.16,
    });
    m.customProgramCacheKey = () => 'nova-orrery-jet-mist-flow-v1';
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uStreamTime = REFLECTIVE_WATER_ENV_UNIFORMS.uWaterTime;
      shader.vertexShader = `
        varying vec2 vMistUv;
        ${shader.vertexShader}
      `.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vMistUv = uv;`,
      );
      shader.fragmentShader = `
        uniform float uStreamTime;
        varying vec2 vMistUv;
        ${shader.fragmentShader}
      `.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float mistBand = sin(vMistUv.x * 32.0 - uStreamTime * 14.2 + vMistUv.y * 12.566);
         float mistAero = smoothstep(0.20, 0.95, mistBand * 0.5 + 0.5);
         float aerate = smoothstep(0.08, 0.85, vMistUv.x);
         diffuseColor.rgb = mix(vec3(0.32, 0.82, 0.94), vec3(0.94, 0.99, 1.0), mistAero * (0.35 + 0.55 * aerate));
         diffuseColor.a *= (0.28 + 0.52 * mistAero) * (1.0 - smoothstep(0.92, 1.0, vMistUv.x) * 0.65);`,
      );
    };
    return m;
  });

  const splashFoamMat = getCachedMaterial(textures, 'nova-orrery-splash-foam-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0xeafcff,
      roughness: 0.25,
      metalness: 0.02,
      transparent: true,
      opacity: 0.78,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.22,
      depthWrite: false,
    }),
  );

  const nozzleBoreMat = getCachedMaterial(textures, 'nova-orrery-nozzle-bore-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0x090d14,
      roughness: 0.85,
      metalness: 0.15,
    }),
  );

  const filamentCoreMat = getCachedMaterial(textures, 'nova-orrery-filament-core-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0xffe6b3,
      roughness: 0.14,
      metalness: 0.02,
      emissive: new THREE.Color(0xffaa44),
      emissiveIntensity: 0.95,
    }),
  );

  const warmSpotMat = getCachedMaterial(textures, 'nova-orrery-warm-spot-v4', () =>
    new THREE.MeshStandardMaterial({
      color: 0xffe9c2,
      roughness: 0.22,
      metalness: 0.04,
      emissive: new THREE.Color(0xffb65c),
      emissiveIntensity: 0.56,
    }),
  );

  const lampGlowHaloMat = getCachedMaterial(textures, 'nova-orrery-lamp-glow-halo-v2', () => {
    const glowTex = getCachedTexture('nova-orrery-lamp-glow-tex-v2', () => {
      const [c, ctx] = makeCanvas(256, 256);
      const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 124);
      g.addColorStop(0.0, 'rgba(255, 240, 198, 0.72)');
      g.addColorStop(0.28, 'rgba(255, 196, 108, 0.32)');
      g.addColorStop(0.62, 'rgba(255, 158, 56, 0.08)');
      g.addColorStop(1.0, 'rgba(255, 140, 35, 0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
      return t;
    });
    return new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0xffcf7e,
      transparent: true,
      opacity: 0.10,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  });

  const bollardGroundGlowMat = getCachedMaterial(textures, 'nova-orrery-bollard-ground-glow-v2', () => {
    const poolTex = getCachedTexture('nova-orrery-bollard-ground-tex-v2', () => {
      const [c, ctx] = makeCanvas(256, 256);
      const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
      g.addColorStop(0.0, 'rgba(255, 218, 142, 0.44)');
      g.addColorStop(0.36, 'rgba(255, 178, 78, 0.22)');
      g.addColorStop(0.72, 'rgba(255, 142, 42, 0.06)');
      g.addColorStop(1.0, 'rgba(255, 120, 20, 0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
      return t;
    });
    return new THREE.MeshBasicMaterial({
      map: poolTex,
      color: 0xe6ad5c,
      transparent: true,
      opacity: 0.10,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  });

  const spotBeamMat = getCachedMaterial(textures, 'nova-orrery-spot-beam-v2', () => {
    const beamTex = getCachedTexture('nova-orrery-spot-beam-tex-v2', () => {
      const [c, ctx] = makeCanvas(64, 256);
      const grad = ctx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0.0, 'rgba(255, 228, 174, 0.28)');
      grad.addColorStop(0.28, 'rgba(255, 204, 124, 0.12)');
      grad.addColorStop(0.72, 'rgba(255, 185, 92, 0.03)');
      grad.addColorStop(1.0, 'rgba(255, 175, 72, 0.0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 256);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
      return t;
    });
    return new THREE.MeshBasicMaterial({
      map: beamTex,
      color: 0xffdea6,
      transparent: true,
      opacity: 0.09,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  });

  const reflectorInnerMat = getCachedMaterial(textures, 'nova-orrery-reflector-inner-v4', () =>
    new THREE.MeshStandardMaterial({
      color: 0xe6cfa0,
      roughness: 0.34,
      metalness: 0.74,
      emissive: new THREE.Color(0xffbd66),
      emissiveIntensity: 0.16,
      side: THREE.DoubleSide,
    }),
  );

  const frostedLampGlassMat = getCachedMaterial(textures, 'nova-orrery-frosted-glass-v4', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xfff5e4,
      roughness: 0.18,
      metalness: 0.02,
      clearcoat: 0.25,
      transparent: true,
      opacity: 0.18,
      emissive: new THREE.Color(0xffc978),
      emissiveIntensity: 0.12,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  const walnutGrainTex = getCachedTexture('nova-orrery-walnut-grain-tex-v3', () => {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = mulberry32(9421);
    const bg = ctx.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0.0, '#6a3d20');
    bg.addColorStop(0.35, '#7c4a28');
    bg.addColorStop(0.68, '#5f351b');
    bg.addColorStop(1.0, '#724324');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    // Rich continuous longitudinal walnut fibers & warm heartwood figure (zero blocky grid!)
    for (let y = 0; y < 512; y += 1) {
      const band = Math.sin(y * 0.17) * 0.5 + Math.cos(y * 0.047) * 0.5;
      ctx.fillStyle =
        band > 0.24
          ? 'rgba(48, 22, 10, 0.20)'
          : band < -0.24
            ? 'rgba(176, 118, 72, 0.14)'
            : 'rgba(84, 46, 22, 0.07)';
      ctx.fillRect(0, y, 512, 1);
    }

    ctx.strokeStyle = 'rgba(42, 19, 8, 0.22)';
    ctx.lineWidth = 1.6;
    for (let k = 0; k < 24; k++) {
      const yBase = ((k * 23) % 496) + 8;
      ctx.beginPath();
      ctx.moveTo(0, yBase);
      ctx.bezierCurveTo(
        170,
        yBase + Math.sin(k * 1.7) * 14,
        340,
        yBase - Math.cos(k * 1.3) * 14,
        512,
        yBase,
      );
      ctx.stroke();
    }

    // Subtle fine wood pores along fiber direction
    for (let p = 0; p < 1400; p++) {
      const px = rand() * 512;
      const py = rand() * 512;
      ctx.fillStyle = 'rgba(34, 15, 6, 0.18)';
      ctx.fillRect(px, py, 6 + rand() * 14, 1);
    }

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const walnutBenchMat = getCachedMaterial(textures, 'nova-orrery-walnut-mat-v3', () =>
    new THREE.MeshPhysicalMaterial({
      map: walnutGrainTex,
      bumpMap: walnutGrainTex,
      bumpScale: 0.0045,
      color: 0xffffff,
      roughness: 0.42,
      metalness: 0.03,
      clearcoat: 0.22,
      clearcoatRoughness: 0.34,
    }),
  );

  const lotusTex = createBotanicalLotusTextures();
  if (lotusTex.petalMap) lotusTex.petalMap.anisotropy = 8;
  if (lotusTex.padMap) lotusTex.padMap.anisotropy = 8;

  const lotusPetalMat = getCachedMaterial(textures, 'nova-orrery-lotus-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: lotusTex.petalMap,
      roughness: 0.44,
      metalness: 0.02,
      emissive: new THREE.Color(0x6b1838),
      emissiveIntensity: 0.12,
      side: THREE.DoubleSide,
    }),
  );

  const lotusSepalMat = getCachedMaterial(textures, 'nova-orrery-lotus-sepal-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0x3b7329,
      roughness: 0.56,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
  );

  const lotusPodMat = getCachedMaterial(textures, 'nova-orrery-lotus-pod-v2', () =>
    new THREE.MeshStandardMaterial({
      color: 0xd9a126,
      roughness: 0.62,
      metalness: 0.04,
    }),
  );

  const lilyPadMat = getCachedMaterial(textures, 'nova-orrery-lily-mat-v2', () =>
    new THREE.MeshStandardMaterial({
      color: lotusTex.padMap ? 0xffffff : 0x2d6a2d,
      map: lotusTex.padMap,
      roughness: 0.50,
      metalness: 0.04,
      side: THREE.DoubleSide,
    }),
  );

  const crestPlaqueMat = getCachedMaterial(textures, `nova-orrery-crest-${wingKey}-v4`, () => {
    const tex = getCachedTexture(`nova-orrery-crest-tex-${wingKey}-v4`, () => {
      const [c, ctx] = makeCanvas(1280, 448);
      const grad = ctx.createRadialGradient(640, 210, 40, 640, 224, 660);
      grad.addColorStop(0, '#132236');
      grad.addColorStop(0.65, '#0b1422');
      grad.addColorStop(1, '#060a12');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1280, 448);

      // Subtle guilloche corner rosette filigree
      ctx.save();
      ctx.strokeStyle = `${primaryAccentHex}1c`;
      ctx.lineWidth = 1.5;
      for (const [cx, cy] of [
        [88, 88],
        [1192, 88],
        [88, 360],
        [1192, 360],
      ]) {
        for (let r = 18; r <= 56; r += 12) {
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();

      // Double recessed hairline bronze & accent border with mitered corner pins
      ctx.strokeStyle = '#9c783c';
      ctx.lineWidth = 7;
      ctx.strokeRect(18, 18, 1244, 412);
      ctx.strokeStyle = `${primaryAccentHex}bb`;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(34, 34, 1212, 380);
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(46, 46, 1188, 356);

      for (const [px, py] of [
        [34, 34],
        [1246, 34],
        [34, 414],
        [1246, 414],
      ]) {
        ctx.fillStyle = '#9c783c';
        ctx.beginPath();
        ctx.arc(px, py, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = primaryAccentHex;
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = primaryAccentHex;
      ctx.font = 'bold 34px monospace';
      ctx.fillText(triadSubtitle.toUpperCase(), 640, 126, 1100);

      // Ornamental engraved divider rule with central compass diamond
      ctx.strokeStyle = '#9c783c';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(220, 162);
      ctx.lineTo(612, 162);
      ctx.moveTo(668, 162);
      ctx.lineTo(1060, 162);
      ctx.stroke();
      ctx.fillStyle = '#d4af6a';
      ctx.beginPath();
      ctx.moveTo(640, 148);
      ctx.lineTo(654, 162);
      ctx.lineTo(640, 176);
      ctx.lineTo(626, 162);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 74px Georgia, serif';
      ctx.fillText(triadLabel.toUpperCase(), 640, 274, 1120);

      // Bottom engraved micro-rule & provenance line
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 22px monospace';
      ctx.fillText('AASHISH KUMAR MAHATO  ·  AUTHENTICATED CREDENTIAL ARCHIVE', 640, 354, 1080);

      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
      return t;
    });
    return new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.56,
      metalness: 0.08,
      emissive: new THREE.Color(primaryAccentHex),
      emissiveIntensity: 0.10,
    });
  });

  const wingAccentMat = getCachedMaterial(textures, `nova-orrery-accent-${wingKey}-v3`, () =>
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(primaryAccentHex),
      roughness: 0.26,
      metalness: 0.42,
      emissive: new THREE.Color(primaryAccentHex),
      emissiveIntensity: 0.46,
    }),
  );

  return {
    darkBasaltMat,
    submergedBasinMat,
    riverCobbleMat,
    travertineMat,
    obsidianSteelMat,
    brushedTitaniumMat,
    clockworkBrassMat,
    antiqueBronzeMat,
    copperConduitMat,
    museumGlassMat,
    fountainWaterMat,
    waterJetCoreMat,
    waterJetMistMat,
    splashFoamMat,
    nozzleBoreMat,
    filamentCoreMat,
    warmSpotMat,
    lampGlowHaloMat,
    bollardGroundGlowMat,
    spotBeamMat,
    reflectorInnerMat,
    frostedLampGlassMat,
    walnutBenchMat,
    lotusPetalMat,
    lotusSepalMat,
    lotusPodMat,
    lilyPadMat,
    crestPlaqueMat,
    wingAccentMat,
  };
}

/**
 * Builds a smoothly tapered tubular BufferGeometry along a 3D curve with clean
 * radial normals and longitudinal UVs (u in [0..1] from nozzle tip to water splash).
 */
function createTaperedWaterStreamGeo(
  curve: THREE.Curve<THREE.Vector3>,
  tubularSegs: number,
  radialSegs: number,
  rStart: number,
  rMid: number,
  rEnd: number,
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const pos: number[] = [];
  const norm: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const P = new THREE.Vector3();
  const Nvec = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, P);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r =
      t < 0.5
        ? THREE.MathUtils.lerp(rStart, rMid, THREE.MathUtils.smoothstep(t * 2, 0, 1))
        : THREE.MathUtils.lerp(rMid, rEnd, THREE.MathUtils.smoothstep((t - 0.5) * 2, 0, 1));

    for (let j = 0; j <= radialSegs; j++) {
      const v = j / radialSegs;
      const theta = v * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      Nvec.set(
        cosT * N.x + sinT * B.x,
        cosT * N.y + sinT * B.y,
        cosT * N.z + sinT * B.z,
      ).normalize();
      pos.push(P.x + r * Nvec.x, P.y + r * Nvec.y, P.z + r * Nvec.z);
      norm.push(Nvec.x, Nvec.y, Nvec.z);
      uv.push(t, v);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      idx.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return geo;
}

/**
 * Builds a precision machined bevelled involute-toothed spoked clockwork gear wheel
 * using ExtrudeGeometry with pierced web cutouts, bearing race, hub rivets & steel axle.
 */
function buildMachinedGear(
  radius: number,
  teeth: number,
  thickness: number,
  gearMat: THREE.Material,
  hubMat: THREE.Material,
): THREE.Group {
  const gear = new THREE.Group();

  const rootR = radius * 0.87;
  const tipR = radius * 1.02;
  const stepAngle = (Math.PI * 2) / teeth;

  const gearShape = new THREE.Shape();
  for (let i = 0; i < teeth; i++) {
    const a0 = i * stepAngle;
    const a1 = a0 + stepAngle * 0.16;
    const a2 = a0 + stepAngle * 0.28;
    const a3 = a0 + stepAngle * 0.56;
    const a4 = a0 + stepAngle * 0.68;
    const p0x = Math.cos(a0) * rootR;
    const p0y = Math.sin(a0) * rootR;
    if (i === 0) gearShape.moveTo(p0x, p0y);
    else gearShape.lineTo(p0x, p0y);
    gearShape.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
    gearShape.lineTo(Math.cos(a2) * tipR, Math.sin(a2) * tipR);
    gearShape.lineTo(Math.cos(a3) * tipR, Math.sin(a3) * tipR);
    gearShape.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
  }
  gearShape.closePath();

  // 6 pierced circular/sector-style cutout windows for true open-spoke watchmaker silhouette
  const holeRingR = radius * 0.51;
  const holeR = radius * 0.175;
  for (let hi = 0; hi < 6; hi++) {
    const ha = (hi / 6) * Math.PI * 2;
    const hole = new THREE.Path();
    hole.absarc(Math.cos(ha) * holeRingR, Math.sin(ha) * holeRingR, holeR, 0, Math.PI * 2, true);
    gearShape.holes.push(hole);
  }
  // Center bore
  const bore = new THREE.Path();
  bore.absarc(0, 0, radius * 0.18, 0, Math.PI * 2, true);
  gearShape.holes.push(bore);

  const gearGeo = new THREE.ExtrudeGeometry(gearShape, {
    depth: thickness * 0.78,
    bevelEnabled: true,
    bevelThickness: thickness * 0.11,
    bevelSize: radius * 0.015,
    bevelSegments: 2,
    curveSegments: 10,
  });
  gearGeo.translate(0, 0, -thickness * 0.39);

  const gearBody = new THREE.Mesh(gearGeo, gearMat);
  gearBody.castShadow = true;
  gear.add(gearBody);

  // Raised concentric bearing race & rim rivet pins
  const raceRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.77, radius * 0.022, 10, 32),
    hubMat,
  );
  gear.add(raceRing);

  for (let ri = 0; ri < 6; ri++) {
    const ra = ((ri + 0.5) / 6) * Math.PI * 2;
    const rivet = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.026, radius * 0.026, thickness * 1.15, 8),
      hubMat,
    );
    rivet.rotation.x = Math.PI / 2;
    rivet.position.set(Math.cos(ra) * (radius * 0.77), Math.sin(ra) * (radius * 0.77), 0);
    gear.add(rivet);
  }

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.24, radius * 0.26, thickness * 1.38, 20),
    hubMat,
  );
  hub.rotation.x = Math.PI / 2;
  const hubCollar = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.23, radius * 0.018, 8, 20),
    gearMat,
  );
  const axleCap = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.11, radius * 0.11, thickness * 1.92, 16),
    gearMat,
  );
  axleCap.rotation.x = Math.PI / 2;
  gear.add(hub, hubCollar, axleCap);

  return gear;
}

/**
 * Projects clean lengthwise wood grain UVs onto extruded walnut slats and sculpted armrests
 * so cathedral grain runs naturally without grid or corduroy artifacts.
 */
function normalizePlanarWoodUVs(
  geo: THREE.BufferGeometry,
  axis: 'x' | 'z',
  uScale = 0.85,
  vScale = 2.6,
): void {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  if (!pos || !uv) return;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    const u = (axis === 'x' ? px : pz) * uScale + 0.5;
    const v = ((axis === 'x' ? pz : px) + py * 0.7) * vScale + 0.5;
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
}

/**
 * Builds an ultra-detailed museum-grade brass & anodized-obsidian gooseneck gallery lamp:
 * - Bolted brass escutcheon flange + hex locknut
 * - Ribbed corrugated flex-conduit brass gooseneck (14 individual ferrule rings)
 * - Knurled swivel knuckle + tension thumbwheel + yoke cradle
 * - Radial cooling-fin housing + rear brass toggle switch & finial
 * - Parabolic gold reflector, glowing halogen capsule filament, Fresnel concentric lens,
 *   precision radial brass reticle + additive glow halo + downward volumetric spotlight beam cone
 */
function buildMuseumGalleryGooseneckLamp(
  lx: number,
  mountY: number,
  dirZ: -1 | 1,
  oMats: ReturnType<typeof createOrreryMaterials>,
): THREE.Group {
  const lamp = new THREE.Group();

  // 1. Bolted Stepped Brass Mounting Escutcheon & Hex Locknut on vitrine bezel
  const escutcheonPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.050, 0.0),
    new THREE.Vector2(0.048, 0.012),
    new THREE.Vector2(0.034, 0.024),
    new THREE.Vector2(0.023, 0.040),
    new THREE.Vector2(0.0, 0.040),
  ];
  const escutcheon = new THREE.Mesh(
    new THREE.LatheGeometry(escutcheonPts, 24),
    oMats.clockworkBrassMat,
  );
  escutcheon.position.set(lx, mountY, dirZ * 0.035);

  for (let fi = 0; fi < 4; fi++) {
    const fa = (fi / 4) * Math.PI * 2 + Math.PI / 4;
    const screw = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0042, 0.0042, 0.008, 6),
      oMats.brushedTitaniumMat,
    );
    screw.position.set(lx + Math.cos(fa) * 0.038, mountY + 0.013, dirZ * 0.035 + Math.sin(fa) * 0.038);
    lamp.add(screw);
  }

  const lockNut = new THREE.Mesh(
    new THREE.CylinderGeometry(0.023, 0.023, 0.018, 6),
    oMats.brushedTitaniumMat,
  );
  lockNut.position.set(lx, mountY + 0.046, dirZ * 0.035);
  lamp.add(escutcheon, lockNut);

  // 2. Curved Ribbed Brass Gooseneck Conduit + 14 Corrugated Brass Collar Ferrule Rings
  const pStart = new THREE.Vector3(lx, mountY + 0.050, dirZ * 0.035);
  const pApex = new THREE.Vector3(lx, mountY + 0.205, dirZ * 0.165);
  const pEnd = new THREE.Vector3(lx, mountY + 0.125, dirZ * 0.315);
  const neckCurve = new THREE.CatmullRomCurve3([pStart, pApex, pEnd]);
  const neckMesh = new THREE.Mesh(
    new THREE.TubeGeometry(neckCurve, 28, 0.0125, 14, false),
    oMats.antiqueBronzeMat,
  );
  lamp.add(neckMesh);

  const upAxis = new THREE.Vector3(0, 1, 0);
  const ringGeo = new THREE.TorusGeometry(0.0145, 0.0032, 8, 16);
  ringGeo.rotateX(Math.PI / 2);
  for (let ri = 1; ri <= 13; ri++) {
    const t = ri / 14;
    const pt = neckCurve.getPointAt(t);
    const tan = neckCurve.getTangentAt(t).normalize();
    const rib = new THREE.Mesh(ringGeo, oMats.clockworkBrassMat);
    rib.position.copy(pt);
    rib.quaternion.setFromUnitVectors(upAxis, tan);
    lamp.add(rib);
  }

  // Brass swivel knuckle joint & knurled tension thumb-wheel
  const knuckle = new THREE.Mesh(
    new THREE.SphereGeometry(0.021, 16, 12),
    oMats.clockworkBrassMat,
  );
  knuckle.position.copy(pEnd);
  const thumbWheel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.016, 0.008, 16),
    oMats.clockworkBrassMat,
  );
  thumbWheel.rotation.z = Math.PI / 2;
  thumbWheel.position.set(lx + 0.024, pEnd.y, pEnd.z);
  lamp.add(knuckle, thumbWheel);

  // 3. Articulated Lamp Head Assembly tilted inward toward the vitrine plaque face
  const head = new THREE.Group();
  head.position.copy(pEnd);
  head.rotation.x = dirZ * -0.56;

  // Rear finned heat-sink body + glare snoot barrel (28 segs)
  const finProfile = [
    new THREE.Vector2(0.0, 0.060),
    new THREE.Vector2(0.016, 0.060),
    new THREE.Vector2(0.026, 0.050),
    new THREE.Vector2(0.026, 0.042),
    new THREE.Vector2(0.036, 0.040),
    new THREE.Vector2(0.028, 0.034),
    new THREE.Vector2(0.038, 0.030),
    new THREE.Vector2(0.030, 0.024),
    new THREE.Vector2(0.040, 0.020),
    new THREE.Vector2(0.034, 0.010),
    new THREE.Vector2(0.040, -0.026),
    new THREE.Vector2(0.052, -0.042),
    new THREE.Vector2(0.058, -0.064),
    new THREE.Vector2(0.049, -0.068),
    new THREE.Vector2(0.037, -0.024),
    new THREE.Vector2(0.0, -0.024),
  ];
  const barrel = new THREE.Mesh(
    new THREE.LatheGeometry(finProfile, 28),
    oMats.obsidianSteelMat,
  );
  head.add(barrel);

  // 8 radial brass cooling louver fins + rear brass toggle switch & finial
  for (let fi = 0; fi < 8; fi++) {
    const fa = (fi / 8) * Math.PI * 2;
    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(0.004, 0.042, 0.010),
      oMats.clockworkBrassMat,
    );
    fin.position.set(Math.sin(fa) * 0.038, 0.022, Math.cos(fa) * 0.038);
    fin.rotation.y = fa;
    head.add(fin);
  }

  const rearFinial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.016, 0.020, 16),
    oMats.clockworkBrassMat,
  );
  rearFinial.position.y = 0.068;

  const focusRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.041, 0.0055, 10, 28),
    oMats.clockworkBrassMat,
  );
  focusRing.rotation.x = Math.PI / 2;
  focusRing.position.y = -0.016;

  const frontBezel = new THREE.Mesh(
    new THREE.TorusGeometry(0.054, 0.007, 12, 28),
    oMats.clockworkBrassMat,
  );
  frontBezel.rotation.x = Math.PI / 2;
  frontBezel.position.y = -0.066;

  const yokeBracket = new THREE.Mesh(
    new THREE.TorusGeometry(0.050, 0.0055, 8, 24, Math.PI),
    oMats.clockworkBrassMat,
  );
  yokeBracket.rotation.y = Math.PI / 2;
  yokeBracket.position.y = 0.006;

  // Inner specular parabolic reflector + glowing halogen bulb capsule + concentric Fresnel lens rings
  const reflectorCup = new THREE.Mesh(
    new THREE.ConeGeometry(0.047, 0.044, 24, 1, true),
    oMats.reflectorInnerMat,
  );
  reflectorCup.rotation.x = Math.PI;
  reflectorCup.position.y = -0.036;

  const halogenCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.016, 14, 10),
    oMats.filamentCoreMat,
  );
  halogenCore.scale.set(0.95, 1.35, 0.95);
  halogenCore.position.y = -0.034;

  const lensDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.039, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
    oMats.warmSpotMat,
  );
  lensDome.rotation.x = Math.PI;
  lensDome.scale.set(1, 0.42, 1);
  lensDome.position.y = -0.038;

  // Recessed precision brass concentric reticle & center diffuser boss (cleanly inside bezel!)
  const innerReticleRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.026, 0.0022, 6, 24),
    oMats.clockworkBrassMat,
  );
  innerReticleRing.rotation.x = Math.PI / 2;
  innerReticleRing.position.y = -0.054;

  const centerBoss = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0085, 0.0095, 0.008, 14),
    oMats.clockworkBrassMat,
  );
  centerBoss.position.y = -0.054;

  for (const rotY of [0, Math.PI / 2]) {
    const fineVane = new THREE.Mesh(
      new THREE.BoxGeometry(0.088, 0.006, 0.0020),
      oMats.clockworkBrassMat,
    );
    fineVane.rotation.y = rotY;
    fineVane.position.y = -0.054;
    head.add(fineVane);
  }

  const glassCover = new THREE.Mesh(
    new THREE.CylinderGeometry(0.047, 0.047, 0.005, 24),
    oMats.frostedLampGlassMat,
  );
  glassCover.position.y = -0.059;
  glassCover.userData.noMerge = true;

  // Additive optical aperture glow halo + downward soft volumetric spotlight beam cone
  const apertureHalo = new THREE.Mesh(new THREE.CircleGeometry(0.085, 24), oMats.lampGlowHaloMat);
  apertureHalo.rotation.x = Math.PI / 2;
  apertureHalo.position.y = -0.068;
  apertureHalo.userData.noMerge = true;
  apertureHalo.userData.nonCollidable = true;

  const beamCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.38, 0.96, 24, 1, true),
    oMats.spotBeamMat,
  );
  beamCone.position.y = -0.54;
  beamCone.userData.noMerge = true;
  beamCone.userData.nonCollidable = true;

  head.add(
    rearFinial,
    focusRing,
    frontBezel,
    yokeBracket,
    reflectorCup,
    halogenCore,
    lensDome,
    innerReticleRing,
    centerBoss,
    glassCover,
    apertureHalo,
    beamCone,
  );
  lamp.add(head);
  return lamp;
}

/**
 * Builds an ultra-detailed 32-segment architectural bronze, brass & obsidian bollard luminaire
 * with glowing Edison filament, additive inner aura, Fresnel prism ribs, louvers, and ground light pool.
 */
function buildDetailedPerimeterBollard(
  x: number,
  y: number,
  z: number,
  oMats: ReturnType<typeof createOrreryMaterials>,
): THREE.Group {
  const lamp = new THREE.Group();
  lamp.position.set(x, y, z);

  // 1. Two-Tier Chamfered Basalt Footing + Turned Brass Base Flange (32 segs) + 4 Corner Brass Clamp Lugs
  const footLower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.128, 0.142, 0.018, 32),
    oMats.darkBasaltMat,
  );
  footLower.position.y = 0.009;
  footLower.receiveShadow = true;

  const footUpper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.114, 0.124, 0.016, 32),
    oMats.darkBasaltMat,
  );
  footUpper.position.y = 0.025;
  footUpper.receiveShadow = true;

  const baseProfile = [
    new THREE.Vector2(0.0, 0.032),
    new THREE.Vector2(0.112, 0.032),
    new THREE.Vector2(0.108, 0.052),
    new THREE.Vector2(0.088, 0.074),
    new THREE.Vector2(0.072, 0.082),
    new THREE.Vector2(0.068, 0.098),
    new THREE.Vector2(0.0, 0.098),
  ];
  const brassBase = new THREE.Mesh(
    new THREE.LatheGeometry(baseProfile, 32),
    oMats.clockworkBrassMat,
  );
  brassBase.castShadow = true;
  lamp.add(footLower, footUpper, brassBase);

  for (let bi = 0; bi < 4; bi++) {
    const ba = (bi / 4) * Math.PI * 2 + Math.PI / 4;
    const lug = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.014, 0.024), oMats.antiqueBronzeMat);
    lug.position.set(Math.cos(ba) * 0.102, 0.044, Math.sin(ba) * 0.102);
    lug.rotation.y = -ba;
    const bolt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0075, 0.0075, 0.014, 6),
      oMats.brushedTitaniumMat,
    );
    bolt.position.set(Math.cos(ba) * 0.102, 0.056, Math.sin(ba) * 0.102);
    lamp.add(lug, bolt);
  }

  // 2. Tapered Fluted Obsidian Column (32 segs) + 8 Brushed-Brass Ribs + Studded Ornamental Collar Band
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.053, 0.067, 0.275, 32),
    oMats.obsidianSteelMat,
  );
  shaft.position.y = 0.23;
  shaft.castShadow = true;
  lamp.add(shaft);

  for (let ri = 0; ri < 8; ri++) {
    const ra = (ri / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0055, 0.0065, 0.25, 8),
      oMats.clockworkBrassMat,
    );
    rib.position.set(Math.cos(ra) * 0.060, 0.23, Math.sin(ra) * 0.060);
    lamp.add(rib);
  }

  const midCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.066, 0.068, 0.028, 32),
    oMats.antiqueBronzeMat,
  );
  midCollar.position.y = 0.22;
  const midCollarRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.066, 0.0055, 8, 32),
    oMats.clockworkBrassMat,
  );
  midCollarRim.rotation.x = Math.PI / 2;
  midCollarRim.position.y = 0.234;
  for (let si = 0; si < 8; si++) {
    const sa = (si / 8) * Math.PI * 2 + Math.PI / 8;
    const stud = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 8, 6), oMats.clockworkBrassMat);
    stud.position.set(Math.cos(sa) * 0.068, 0.22, Math.sin(sa) * 0.068);
    lamp.add(stud);
  }

  // 3. Lower Gallery Brass Tray + Glowing Filament Core + 3 Brass Anti-Glare Louver Rings
  //    + 12 Prismatic Glass Fresnel Ribs + Additive Glow Halo + 6 Guard Stanchions
  const galleryLower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.058, 0.022, 32),
    oMats.clockworkBrassMat,
  );
  galleryLower.position.y = 0.372;

  const coreFilament = new THREE.Mesh(
    new THREE.CylinderGeometry(0.020, 0.024, 0.072, 18),
    oMats.filamentCoreMat,
  );
  coreFilament.position.y = 0.422;

  const coreTopCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.020, 16, 10),
    oMats.filamentCoreMat,
  );
  coreTopCap.position.y = 0.458;

  for (const ly of [0.398, 0.424, 0.450]) {
    const louver = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.052, 0.0055, 24, 1, true),
      oMats.clockworkBrassMat,
    );
    louver.position.y = ly;
    lamp.add(louver);
  }

  const glassSleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.052, 0.098, 32, 1, true),
    oMats.frostedLampGlassMat,
  );
  glassSleeve.position.y = 0.428;
  glassSleeve.userData.noMerge = true;

  for (let pr = 0; pr < 12; pr++) {
    const pa = (pr / 12) * Math.PI * 2;
    const prism = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0032, 0.0032, 0.094, 6),
      oMats.frostedLampGlassMat,
    );
    prism.position.set(Math.cos(pa) * 0.052, 0.428, Math.sin(pa) * 0.052);
    prism.userData.noMerge = true;
    lamp.add(prism);
  }

  // Luminous crossed additive glow aura inside lantern chamber
  const haloGeo = new THREE.PlaneGeometry(0.15, 0.13);
  for (const ang of [0, Math.PI / 2]) {
    const halo = new THREE.Mesh(haloGeo, oMats.lampGlowHaloMat);
    halo.position.y = 0.428;
    halo.rotation.y = ang;
    halo.userData.noMerge = true;
    halo.userData.nonCollidable = true;
    lamp.add(halo);
  }

  for (let gi = 0; gi < 6; gi++) {
    const ga = (gi / 6) * Math.PI * 2;
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0045, 0.0055, 0.106, 10),
      oMats.clockworkBrassMat,
    );
    post.position.set(Math.cos(ga) * 0.060, 0.428, Math.sin(ga) * 0.060);
    lamp.add(post);
  }

  // 4. Stepped Pagoda-Bevel Brass Cap Hood (32 segs) + 6 Radial Seam Ribs + Underside Reflector + Turned Acorn Finial
  const capProfile = [
    new THREE.Vector2(0.0, 0.476),
    new THREE.Vector2(0.058, 0.476),
    new THREE.Vector2(0.098, 0.478),
    new THREE.Vector2(0.095, 0.490),
    new THREE.Vector2(0.066, 0.514),
    new THREE.Vector2(0.024, 0.528),
    new THREE.Vector2(0.011, 0.536),
    new THREE.Vector2(0.016, 0.546),
    new THREE.Vector2(0.009, 0.556),
    new THREE.Vector2(0.0, 0.564),
  ];
  const brassCap = new THREE.Mesh(
    new THREE.LatheGeometry(capProfile, 32),
    oMats.clockworkBrassMat,
  );
  brassCap.castShadow = true;

  for (let cr = 0; cr < 6; cr++) {
    const ca = (cr / 6) * Math.PI * 2;
    const ribCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(ca) * 0.096, 0.484, Math.sin(ca) * 0.096),
      new THREE.Vector3(Math.cos(ca) * 0.064, 0.516, Math.sin(ca) * 0.064),
      new THREE.Vector3(Math.cos(ca) * 0.024, 0.531, Math.sin(ca) * 0.024),
    ]);
    lamp.add(
      new THREE.Mesh(new THREE.TubeGeometry(ribCurve, 8, 0.0032, 6, false), oMats.antiqueBronzeMat),
    );
  }

  const underReflector = new THREE.Mesh(
    new THREE.CircleGeometry(0.058, 28),
    oMats.reflectorInnerMat,
  );
  underReflector.rotation.x = Math.PI / 2;
  underReflector.position.y = 0.475;

  // Warm radial light pool cast onto stone terrace beneath bollard + VirtualBeaconLight
  const groundPool = new THREE.Mesh(
    new THREE.CircleGeometry(0.95, 28),
    oMats.bollardGroundGlowMat,
  );
  groundPool.rotation.x = -Math.PI / 2;
  groundPool.position.y = 0.005;
  groundPool.userData.noMerge = true;
  groundPool.userData.nonCollidable = true;

  attachVirtualBeaconLight(lamp, 0, 0.43, 0, {
    color: 0xffcf88,
    distance: 7.5,
    decay: 1.75,
    intensityScale: 0.58,
    warmFlicker: true,
    flickerAmp: 0.025,
  });

  lamp.add(
    midCollar,
    midCollarRim,
    galleryLower,
    coreFilament,
    coreTopCap,
    glassSleeve,
    brassCap,
    underReflector,
    groundPool,
  );
  return lamp;
}

/**
 * Builds an ultra-detailed museum viewing bench:
 * - Chamfered titanium & basalt anchor plates with 4 brass hex anchor bolts
 * - ExtrudeGeometry arched cast-steel leg frames with molded flanges, inset forged brass
 *   filigree diamond medallions, and angled knee gusset brackets
 * - Stepped dark-steel & brass under-seat truss stretcher with flush hex acorn end-caps,
 *   center bronze turnbuckle collar, and diagonal sway struts (no raw poking pipes!)
 * - Twin longitudinal steel & brass seat apron rails + engraved brass museum plaque
 * - 7 ergonomically waterfall-contoured oiled-walnut slats (clean lengthwise wood grain UVs)
 *   fastened with twin brass dome carriage bolts & flat brass washer rings
 * - Sculpted curved beveled walnut armrests supported by forged curved C-scroll brackets
 */
function buildDetailedMuseumBench(
  x: number,
  y: number,
  z: number,
  yaw: number,
  oMats: ReturnType<typeof createOrreryMaterials>,
): THREE.Group {
  const bench = new THREE.Group();
  bench.position.set(x, y, z);
  bench.rotation.y = yaw;

  // Sculpted A-frame cast-steel leg profile in Y-Z plane (extruded along X)
  const legShape = new THREE.Shape();
  legShape.moveTo(-0.185, 0.024);
  legShape.lineTo(0.185, 0.024);
  legShape.lineTo(0.165, 0.080);
  legShape.quadraticCurveTo(0.140, 0.21, 0.150, 0.335);
  legShape.lineTo(0.200, 0.376);
  legShape.lineTo(-0.200, 0.376);
  legShape.lineTo(-0.150, 0.335);
  legShape.quadraticCurveTo(-0.140, 0.21, -0.165, 0.080);
  legShape.closePath();

  const legCutout = new THREE.Path();
  legCutout.moveTo(-0.085, 0.085);
  legCutout.lineTo(0.085, 0.085);
  legCutout.lineTo(0.068, 0.310);
  legCutout.lineTo(-0.068, 0.310);
  legCutout.closePath();
  legShape.holes.push(legCutout);

  const legGeo = new THREE.ExtrudeGeometry(legShape, {
    depth: 0.048,
    bevelEnabled: true,
    bevelThickness: 0.009,
    bevelSize: 0.008,
    bevelSegments: 3,
    curveSegments: 12,
  });
  legGeo.translate(0, 0, -0.024);
  legGeo.rotateY(Math.PI / 2);

  // Curved C-scroll wrought-iron & brass armrest bracket profile in Z-Y plane
  const armBracketCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.376, -0.155),
    new THREE.Vector3(0, 0.455, -0.165),
    new THREE.Vector3(0, 0.506, -0.115),
    new THREE.Vector3(0, 0.512, 0.095),
    new THREE.Vector3(0, 0.494, 0.155),
    new THREE.Vector3(0, 0.435, 0.145),
    new THREE.Vector3(0, 0.376, 0.135),
  ]);
  const armBracketGeo = new THREE.TubeGeometry(armBracketCurve, 22, 0.011, 10, false);

  // Sculpted curved beveled walnut armrest profile (Z-Y cross-section extruded along X width)
  const armPadShape = new THREE.Shape();
  armPadShape.moveTo(-0.175, -0.012);
  armPadShape.lineTo(0.165, -0.012);
  armPadShape.quadraticCurveTo(0.205, -0.012, 0.205, 0.004);
  armPadShape.quadraticCurveTo(0.202, 0.016, 0.165, 0.018);
  armPadShape.lineTo(-0.165, 0.018);
  armPadShape.quadraticCurveTo(-0.192, 0.016, -0.192, 0.002);
  armPadShape.quadraticCurveTo(-0.192, -0.012, -0.175, -0.012);
  armPadShape.closePath();

  const armPadGeo = new THREE.ExtrudeGeometry(armPadShape, {
    depth: 0.056,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 3,
    curveSegments: 10,
  });
  armPadGeo.translate(0, 0, -0.028);
  armPadGeo.rotateY(Math.PI / 2);
  normalizePlanarWoodUVs(armPadGeo, 'z', 1.1, 3.2);

  for (const lxOff of [-0.46, 0.46]) {
    const signX = lxOff < 0 ? -1 : 1;

    // 1. Chamfered Brushed-Titanium & Basalt Anchor Plate + 4 Brass Hex Anchor Bolts
    const basePlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.125, 0.018, 0.43),
      oMats.brushedTitaniumMat,
    );
    basePlate.position.set(lxOff, 0.009, 0);
    basePlate.receiveShadow = true;

    const footPad = new THREE.Mesh(
      new THREE.BoxGeometry(0.098, 0.014, 0.39),
      oMats.darkBasaltMat,
    );
    footPad.position.set(lxOff, 0.022, 0);

    for (const bx of [-0.040, 0.040]) {
      for (const bz of [-0.180, 0.180]) {
        const bolt = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0085, 0.0085, 0.016, 6),
          oMats.clockworkBrassMat,
        );
        bolt.position.set(lxOff + bx, 0.025, bz);
        bench.add(bolt);
      }
    }

    const legFrame = new THREE.Mesh(legGeo, oMats.obsidianSteelMat);
    legFrame.position.set(lxOff, 0, 0);
    legFrame.castShadow = true;
    legFrame.receiveShadow = true;

    // 2. Inset Forged Brass Filigree Medallion & Cross Bars inside Leg Cutout
    const filigreeRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.054, 0.007, 8, 22),
      oMats.clockworkBrassMat,
    );
    filigreeRing.rotation.y = Math.PI / 2;
    filigreeRing.position.set(lxOff, 0.195, 0);

    const filigreeHub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.024, 12),
      oMats.antiqueBronzeMat,
    );
    filigreeHub.rotation.z = Math.PI / 2;
    filigreeHub.position.set(lxOff, 0.195, 0);

    for (const ang of [0, Math.PI / 2]) {
      const bar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0055, 0.0055, 0.135, 8),
        oMats.clockworkBrassMat,
      );
      bar.position.set(lxOff, 0.195, 0);
      bar.rotation.x = ang;
      bench.add(bar);
    }

    // Outer cheek brass medallion boss + stretcher flush acorn locknut cap
    const boss = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 0.014, 18),
      oMats.clockworkBrassMat,
    );
    boss.rotation.z = Math.PI / 2;
    boss.position.set(lxOff + signX * 0.034, 0.335, 0);

    const stretcherEndCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.020, 0.022, 0.022, 6),
      oMats.clockworkBrassMat,
    );
    stretcherEndCap.rotation.z = Math.PI / 2;
    stretcherEndCap.position.set(lxOff + signX * 0.036, 0.195, 0);

    const stretcherCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.023, 0.023, 0.018, 16),
      oMats.antiqueBronzeMat,
    );
    stretcherCollar.rotation.z = Math.PI / 2;
    stretcherCollar.position.set(lxOff - signX * 0.038, 0.195, 0);

    // 3. Curved Forged C-Scroll Armrest Stanchion + Sculpted Walnut Armpad + Brass Bolsters
    const armX = lxOff * 1.12;
    const armBracket = new THREE.Mesh(armBracketGeo, oMats.obsidianSteelMat);
    armBracket.position.x = armX;
    armBracket.castShadow = true;

    for (const az of [-0.145, 0.140]) {
      const postCollar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.018, 0.016, 12),
        oMats.clockworkBrassMat,
      );
      postCollar.position.set(armX, 0.390, az);
      const topEscutcheon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.015, 0.012, 0.014, 12),
        oMats.clockworkBrassMat,
      );
      topEscutcheon.position.set(armX, 0.498, az * 0.78);
      bench.add(postCollar, topEscutcheon);
    }

    const armPad = new THREE.Mesh(armPadGeo, oMats.walnutBenchMat);
    armPad.position.set(armX, 0.522, 0.005);
    armPad.castShadow = true;
    armPad.receiveShadow = true;

    bench.add(
      basePlate,
      footPad,
      legFrame,
      filigreeRing,
      filigreeHub,
      boss,
      stretcherEndCap,
      stretcherCollar,
      armBracket,
      armPad,
    );
  }

  // 4. Stepped Under-Seat Brushed-Titanium & Brass Truss Stretcher (fits flush inside legs!)
  const stretcher = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.92, 18),
    oMats.brushedTitaniumMat,
  );
  stretcher.rotation.z = Math.PI / 2;
  stretcher.position.set(0, 0.195, 0);

  const turnbuckle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.105, 8),
    oMats.clockworkBrassMat,
  );
  turnbuckle.rotation.z = Math.PI / 2;
  turnbuckle.position.set(0, 0.195, 0);

  // Twin longitudinal steel & brass under-seat apron rails + centered engraved brass nameplate
  for (const rz of [-0.155, 0.155]) {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 0.026, 0.022),
      oMats.obsidianSteelMat,
    );
    rail.position.set(0, 0.362, rz);
    const railBead = new THREE.Mesh(
      new THREE.BoxGeometry(1.04, 0.008, 0.026),
      oMats.clockworkBrassMat,
    );
    railBead.position.set(0, 0.352, rz);
    bench.add(rail, railBead);
  }

  const centerSpine = new THREE.Mesh(
    new THREE.BoxGeometry(0.048, 0.026, 0.34),
    oMats.obsidianSteelMat,
  );
  centerSpine.position.set(0, 0.366, 0);

  const nameplate = new THREE.Mesh(
    new THREE.BoxGeometry(0.145, 0.022, 0.008),
    oMats.clockworkBrassMat,
  );
  nameplate.position.set(0, 0.362, 0.168);

  // Diagonal truss struts from center turnbuckle up to longitudinal apron rails
  for (const sx of [-1, 1]) {
    addStrutBetween(
      bench,
      new THREE.Vector3(sx * 0.045, 0.195, 0),
      new THREE.Vector3(sx * 0.34, 0.358, 0),
      0.010,
      0.011,
      oMats.clockworkBrassMat,
      10,
      false,
    );
  }
  bench.add(stretcher, turnbuckle, centerSpine, nameplate);

  // 5. 7 Ergonomically Contoured Beveled Walnut Slats with Clean Wood Grain + Brass Carriage Bolts & Washers
  const slatShape = new THREE.Shape();
  slatShape.moveTo(-0.022, -0.013);
  slatShape.lineTo(0.022, -0.013);
  slatShape.lineTo(0.024, 0.007);
  slatShape.quadraticCurveTo(0.022, 0.015, 0.014, 0.015);
  slatShape.lineTo(-0.014, 0.015);
  slatShape.quadraticCurveTo(-0.022, 0.015, -0.024, 0.007);
  slatShape.closePath();

  const slatGeo = new THREE.ExtrudeGeometry(slatShape, {
    depth: 1.18,
    bevelEnabled: true,
    bevelThickness: 0.0045,
    bevelSize: 0.0035,
    bevelSegments: 2,
    curveSegments: 6,
  });
  slatGeo.translate(0, 0, -0.59);
  slatGeo.rotateY(Math.PI / 2);
  normalizePlanarWoodUVs(slatGeo, 'x', 0.72, 2.8);

  for (let si = 0; si < 7; si++) {
    const t = si / 6 - 0.5; // -0.5 .. +0.5
    const sz = t * 0.345;
    // Slight ergonomic dip in center + bullnose waterfall droop on frontmost slat
    const waterfallDrop = si === 6 ? -0.006 : 0;
    const contourY = 0.392 - Math.cos(t * Math.PI) * 0.011 + waterfallDrop;
    const tiltX = -t * 0.10 + (si === 6 ? 0.16 : 0);
    const slat = new THREE.Mesh(slatGeo, oMats.walnutBenchMat);
    slat.position.set(0, contourY, sz);
    slat.rotation.x = tiltX;
    slat.castShadow = true;
    slat.receiveShadow = true;
    bench.add(slat);

    for (const lxOff of [-0.46, 0.46]) {
      const washer = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0095, 0.0095, 0.003, 12),
        oMats.antiqueBronzeMat,
      );
      washer.position.set(lxOff, contourY + 0.016, sz);
      const boltHead = new THREE.Mesh(
        new THREE.SphereGeometry(0.0062, 10, 8),
        oMats.clockworkBrassMat,
      );
      boltHead.scale.y = 0.45;
      boltHead.position.set(lxOff, contourY + 0.018, sz);
      bench.add(washer, boltHead);
    }
  }

  return bench;
}

/**
 * Builds one museum-grade, double-sided illuminated certificate vitrine mounted on a sculpted
 * submerged basalt & travertine island pier (zero curb intersection) with brass bearing collar,
 * hydraulic dampers, braided copper conduits, and ultra-detailed gooseneck gallery lamps.
 */
function buildCertificateVitrineEasel(
  cert: CertPlaqueEntry,
  certMat: THREE.MeshStandardMaterial,
  oMats: ReturnType<typeof createOrreryMaterials>,
  textures: ProceduralTextureSet,
  animatedNodes: THREE.Object3D[],
  phaseSeed: number,
): THREE.Group {
  const easel = new THREE.Group();

  const accentGlowMat = getCachedMaterial(textures, `nova-vitrine-accent-${cert.id}-v3`, () =>
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(cert.accent),
      roughness: 0.24,
      metalness: 0.38,
      emissive: new THREE.Color(cert.accent),
      emissiveIntensity: 0.48,
    }),
  );

  // 1. Sculpted 32-Segment Lathe Stone Island Pier submerged cleanly inside the water basin (y = 0.32 .. 1.04)
  const pierBasaltProfile = [
    new THREE.Vector2(0.0, 0.32),
    new THREE.Vector2(0.42, 0.32),
    new THREE.Vector2(0.42, 0.40),
    new THREE.Vector2(0.37, 0.43),
    new THREE.Vector2(0.35, 0.56),
    new THREE.Vector2(0.31, 0.62),
    new THREE.Vector2(0.31, 0.84),
    new THREE.Vector2(0.0, 0.84),
  ];
  const islandPier = new THREE.Mesh(
    new THREE.LatheGeometry(pierBasaltProfile, 32),
    oMats.darkBasaltMat,
  );
  islandPier.castShadow = true;
  islandPier.receiveShadow = true;

  // Waterline bronze collar ring at y = 0.505
  const waterlineRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.355, 0.016, 10, 32),
    oMats.antiqueBronzeMat,
  );
  waterlineRing.rotation.x = Math.PI / 2;
  waterlineRing.position.y = 0.505;

  // 8 vertical inlaid bronze flute ribs around the basalt drum
  for (let fi = 0; fi < 8; fi++) {
    const fa = (fi / 8) * Math.PI * 2;
    const flute = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 0.23, 10),
      oMats.antiqueBronzeMat,
    );
    flute.position.set(Math.sin(fa) * 0.312, 0.72, Math.cos(fa) * 0.312);
    easel.add(flute);
  }

  // Carved Stepped Travertine Pier Capital (y = 0.84 .. 0.95)
  const capProfile = [
    new THREE.Vector2(0.0, 0.83),
    new THREE.Vector2(0.33, 0.83),
    new THREE.Vector2(0.38, 0.86),
    new THREE.Vector2(0.39, 0.92),
    new THREE.Vector2(0.36, 0.95),
    new THREE.Vector2(0.0, 0.95),
  ];
  const pierCap = new THREE.Mesh(
    new THREE.LatheGeometry(capProfile, 32),
    oMats.travertineMat,
  );
  pierCap.castShadow = true;
  pierCap.receiveShadow = true;

  // Machined Brass Rotary Bearing Housing + 12 Perimeter Cap Bolts (y = 0.95 .. 1.05)
  const turntableProfile = [
    new THREE.Vector2(0.0, 0.95),
    new THREE.Vector2(0.32, 0.95),
    new THREE.Vector2(0.31, 0.99),
    new THREE.Vector2(0.27, 1.02),
    new THREE.Vector2(0.25, 1.05),
    new THREE.Vector2(0.0, 1.05),
  ];
  const rotaryTurntable = new THREE.Mesh(
    new THREE.LatheGeometry(turntableProfile, 32),
    oMats.clockworkBrassMat,
  );
  easel.add(islandPier, waterlineRing, pierCap, rotaryTurntable);

  for (let bi = 0; bi < 12; bi++) {
    const ba = (bi / 12) * Math.PI * 2;
    const capBolt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.011, 0.016, 6),
      oMats.brushedTitaniumMat,
    );
    capBolt.position.set(Math.cos(ba) * 0.275, 1.028, Math.sin(ba) * 0.275);
    easel.add(capBolt);
  }

  // 2. Twin Articulated Hydraulic Damper Struts + Copper Conduits + Union Nuts (y = 1.04 .. 1.72)
  const mainMast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.088, 0.115, 0.66, 20),
    oMats.obsidianSteelMat,
  );
  mainMast.position.y = 1.37;
  const mastBaseCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.118, 0.018, 10, 24),
    oMats.clockworkBrassMat,
  );
  mastBaseCollar.rotation.x = Math.PI / 2;
  mastBaseCollar.position.y = 1.06;
  const mastTopCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.102, 0.018, 10, 24),
    oMats.clockworkBrassMat,
  );
  mastTopCollar.rotation.x = Math.PI / 2;
  mastTopCollar.position.y = 1.61;
  easel.add(mainMast, mastBaseCollar, mastTopCollar);

  for (const sx of [-0.25, 0.25]) {
    const pLoF = new THREE.Vector3(sx * 0.88, 1.04, 0.11);
    const pHi = new THREE.Vector3(sx * 2.02, 1.65, 0.0);
    const pLoB = new THREE.Vector3(sx * 0.88, 1.04, -0.11);
    const pMidF = pLoF.clone().lerp(pHi, 0.52);
    const pMidB = pLoB.clone().lerp(pHi, 0.52);

    // Lower bronze damper barrel + upper brushed-titanium piston rod + brass gland seal
    addStrutBetween(easel, pLoF, pMidF, 0.034, 0.038, oMats.antiqueBronzeMat, 14, true);
    addStrutBetween(easel, pMidF, pHi, 0.020, 0.022, oMats.brushedTitaniumMat, 14, true);
    addStrutBetween(easel, pLoB, pMidB, 0.034, 0.038, oMats.antiqueBronzeMat, 14, false);
    addStrutBetween(easel, pMidB, pHi, 0.020, 0.022, oMats.brushedTitaniumMat, 14, false);

    for (const glandP of [pMidF, pMidB]) {
      const gland = new THREE.Mesh(
        new THREE.CylinderGeometry(0.039, 0.039, 0.036, 14),
        oMats.clockworkBrassMat,
      );
      gland.position.copy(glandP);
      gland.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        pHi.clone().sub(glandP).normalize(),
      );
      easel.add(gland);
    }

    const conduitPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.54, 1.05, 0.04),
      new THREE.Vector3(sx * 0.94, 1.29, 0.14),
      new THREE.Vector3(sx * 1.44, 1.63, 0.04),
    ]);
    const conduit = new THREE.Mesh(
      new THREE.TubeGeometry(conduitPath, 16, 0.014, 10, false),
      oMats.copperConduitMat,
    );
    const unionNut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.026, 6),
      oMats.clockworkBrassMat,
    );
    unionNut.position.set(sx * 0.54, 1.06, 0.04);
    easel.add(conduit, unionNut);
  }

  // Machined Cross-Yoke Cradle Bar with Chamfered Gusset Ribs
  const yokeBeam = new THREE.Mesh(
    new THREE.BoxGeometry(1.44, 0.082, 0.185),
    oMats.obsidianSteelMat,
  );
  yokeBeam.position.y = 1.66;
  const yokeBrassCap = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 0.022, 0.205),
    oMats.clockworkBrassMat,
  );
  yokeBrassCap.position.y = 1.705;
  easel.add(yokeBeam, yokeBrassCap);

  // 3. Double-Sided Museum Glass Vitrine Frame (centered at y = 2.48)
  const frameCenterY = 2.48;
  const plaqueW = 1.90;
  const plaqueH = 1.24;
  const chassisW = 2.04;
  const chassisH = 1.38;

  const vitrineGroup = new THREE.Group();
  vitrineGroup.position.set(0, frameCenterY, 0);

  const coreChassis = new THREE.Mesh(
    new THREE.BoxGeometry(chassisW, chassisH, 0.11),
    oMats.obsidianSteelMat,
  );
  coreChassis.castShadow = true;
  coreChassis.receiveShadow = true;
  vitrineGroup.add(coreChassis);

  const frameDepth = 0.184;
  const frameBarT = 0.075;
  const topBar = new THREE.Mesh(
    new THREE.BoxGeometry(chassisW + frameBarT * 2, frameBarT, frameDepth),
    oMats.clockworkBrassMat,
  );
  topBar.position.y = (chassisH + frameBarT) * 0.5;
  const botBar = new THREE.Mesh(
    new THREE.BoxGeometry(chassisW + frameBarT * 2, frameBarT, frameDepth),
    oMats.clockworkBrassMat,
  );
  botBar.position.y = -(chassisH + frameBarT) * 0.5;
  const leftBar = new THREE.Mesh(
    new THREE.BoxGeometry(frameBarT, chassisH, frameDepth),
    oMats.clockworkBrassMat,
  );
  leftBar.position.x = -(chassisW + frameBarT) * 0.5;
  const rightBar = new THREE.Mesh(
    new THREE.BoxGeometry(frameBarT, chassisH, frameDepth),
    oMats.clockworkBrassMat,
  );
  rightBar.position.x = (chassisW + frameBarT) * 0.5;
  vitrineGroup.add(topBar, botBar, leftBar, rightBar);

  // Corner Clasp Brackets + Accent Jewel Pins
  for (const cx of [-1, 1]) {
    for (const cy of [-1, 1]) {
      const cornerClasp = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.14, frameDepth + 0.018),
        oMats.brushedTitaniumMat,
      );
      cornerClasp.position.set(cx * (chassisW * 0.5 + 0.04), cy * (chassisH * 0.5 + 0.04), 0);
      vitrineGroup.add(cornerClasp);
      for (const fz of [-1, 1]) {
        const rivet = new THREE.Mesh(
          new THREE.CylinderGeometry(0.020, 0.020, 0.018, 12),
          accentGlowMat,
        );
        rivet.rotation.x = Math.PI / 2;
        rivet.position.set(
          cx * (chassisW * 0.5 + 0.04),
          cy * (chassisH * 0.5 + 0.04),
          fz * (frameDepth * 0.5 + 0.012),
        );
        vitrineGroup.add(rivet);
      }
    }
  }

  // Front & Back Diploma Plaques + Recessed Museum Glass + Sculpted Seal Medallions + Gallery Lamps + Wash Lights
  const topBezelSurfaceY = (chassisH + frameBarT) * 0.5 + frameBarT * 0.5;
  for (const dirZ of [-1, 1] as const) {
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(plaqueW, plaqueH),
      certMat,
    );
    plaque.position.z = dirZ * 0.060;
    if (dirZ < 0) plaque.rotation.y = Math.PI;
    vitrineGroup.add(plaque);

    // Inner beveled antique-bronze picture frame molding fillet framing the diploma
    for (const fy of [-plaqueH * 0.5 - 0.015, plaqueH * 0.5 + 0.015]) {
      const hTrim = new THREE.Mesh(
        new THREE.BoxGeometry(plaqueW + 0.045, 0.022, 0.018),
        oMats.antiqueBronzeMat,
      );
      hTrim.position.set(0, fy, dirZ * 0.068);
      vitrineGroup.add(hTrim);
    }
    for (const fx of [-plaqueW * 0.5 - 0.015, plaqueW * 0.5 + 0.015]) {
      const vTrim = new THREE.Mesh(
        new THREE.BoxGeometry(0.022, plaqueH + 0.02, 0.018),
        oMats.antiqueBronzeMat,
      );
      vTrim.position.set(fx, 0, dirZ * 0.068);
      vitrineGroup.add(vTrim);
    }

    const glassPane = new THREE.Mesh(
      new THREE.PlaneGeometry(plaqueW + 0.06, plaqueH + 0.06),
      oMats.museumGlassMat,
    );
    glassPane.position.z = dirZ * 0.088;
    glassPane.userData.noMerge = true;
    if (dirZ < 0) glassPane.rotation.y = Math.PI;
    vitrineGroup.add(glassPane);

    const sealMedallion = new THREE.Mesh(
      new THREE.CylinderGeometry(0.064, 0.064, 0.024, 24),
      oMats.antiqueBronzeMat,
    );
    sealMedallion.rotation.x = Math.PI / 2;
    sealMedallion.position.set(0, -(chassisH + frameBarT) * 0.5, dirZ * (frameDepth * 0.5 + 0.010));
    const sealRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.060, 0.008, 8, 24),
      oMats.clockworkBrassMat,
    );
    sealRing.position.set(0, -(chassisH + frameBarT) * 0.5, dirZ * (frameDepth * 0.5 + 0.020));
    const sealGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.032, 0),
      accentGlowMat,
    );
    sealGem.position.set(0, -(chassisH + frameBarT) * 0.5, dirZ * (frameDepth * 0.5 + 0.026));
    vitrineGroup.add(sealMedallion, sealRing, sealGem);

    for (const lx of [-0.50, 0.50]) {
      vitrineGroup.add(buildMuseumGalleryGooseneckLamp(lx, topBezelSurfaceY, dirZ, oMats));
    }

    // Gentle museum gallery wash positioned well clear of the glass so certificates read crisply without glare
    attachVirtualBeaconLight(vitrineGroup, 0, 0.92, dirZ * 1.18, {
      color: 0xffebcc,
      distance: 6.5,
      decay: 1.85,
      intensityScale: 0.48,
      warmFlicker: false,
      interiorSanctum: false,
    });
  }

  // 4. Floating Accent Crystal & Brass Finial Crown above each Vitrine
  const crownPedestal = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.082, 0.0),
        new THREE.Vector2(0.072, 0.024),
        new THREE.Vector2(0.044, 0.068),
        new THREE.Vector2(0.056, 0.108),
        new THREE.Vector2(0.036, 0.132),
        new THREE.Vector2(0.0, 0.132),
      ],
      20,
    ),
    oMats.clockworkBrassMat,
  );
  crownPedestal.position.y = topBezelSurfaceY;
  vitrineGroup.add(crownPedestal);

  const kineticFinial = new THREE.Group();
  kineticFinial.position.y = topBezelSurfaceY + 0.31;
  kineticFinial.userData.noMerge = true;

  const finialRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.14, 0.014, 12, 32),
    oMats.clockworkBrassMat,
  );
  const finialInnerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.105, 0.008, 10, 28),
    oMats.brushedTitaniumMat,
  );
  finialInnerRing.rotation.x = Math.PI / 3;
  const finialGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.076, 0),
    accentGlowMat,
  );
  kineticFinial.add(finialRing, finialInnerRing, finialGem);
  kineticFinial.userData.onFlickerUpdate = (elapsed: number) => {
    kineticFinial.rotation.y = elapsed * 0.85 + phaseSeed;
    finialInnerRing.rotation.z = -elapsed * 1.1 + phaseSeed;
    finialGem.rotation.x = Math.sin(elapsed * 1.4 + phaseSeed) * 0.35;
  };
  vitrineGroup.add(kineticFinial);
  animatedNodes.push(kineticFinial);

  easel.add(vitrineGroup);
  return easel;
}

/**
 * Builds a multi-tier sculpted 3D sacred Nelumbo lotus blossom + notched radial-veined lily pad.
 */
function buildSculptedLotusCluster(
  x: number,
  waterY: number,
  z: number,
  yaw: number,
  hasFlower: boolean,
  oMats: ReturnType<typeof createOrreryMaterials>,
): THREE.Group {
  const cluster = new THREE.Group();
  cluster.position.set(x, waterY + 0.006, z);
  cluster.rotation.y = yaw;

  const padGeo = createUrliSculptedLilyPadGeo(0.24, 28);
  const padMesh = new THREE.Mesh(padGeo, oMats.lilyPadMat);
  padMesh.receiveShadow = true;
  cluster.add(padMesh);

  // Smaller companion leaf pad tucked beside the main pad
  const buddyPad = new THREE.Mesh(createUrliSculptedLilyPadGeo(0.15, 22), oMats.lilyPadMat);
  buddyPad.position.set(0.22, -0.002, 0.14);
  buddyPad.rotation.y = 2.1;
  cluster.add(buddyPad);

  if (hasFlower) {
    const lotus = new THREE.Group();
    lotus.position.set(0.03, 0.008, -0.02);

    const sepalBase = createRoundedSpoonLotusPetalGeo(0.044, 0.088, 0.012);
    for (let s = 0; s < 6; s++) {
      const a = (s / 6) * Math.PI * 2 + 0.15;
      const sp = new THREE.Mesh(sepalBase, oMats.lotusSepalMat);
      sp.position.set(Math.sin(a) * 0.028, 0.004, Math.cos(a) * 0.028);
      sp.rotation.set(1.28, a, 0, 'YXZ');
      lotus.add(sp);
    }

    const petalBase = createRoundedSpoonLotusPetalGeo(0.068, 0.125, 0.024);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const p = new THREE.Mesh(petalBase, oMats.lotusPetalMat);
      p.position.set(Math.sin(a) * 0.030, 0.010, Math.cos(a) * 0.030);
      p.rotation.set(0.96 + (i % 2) * 0.08, a, 0, 'YXZ');
      lotus.add(p);
    }
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * Math.PI * 2;
      const p = new THREE.Mesh(petalBase, oMats.lotusPetalMat);
      p.scale.set(0.86, 0.90, 0.88);
      p.position.set(Math.sin(a) * 0.022, 0.016, Math.cos(a) * 0.022);
      p.rotation.set(0.56 + (i % 2) * 0.06, a, 0, 'YXZ');
      lotus.add(p);
    }
    for (let i = 0; i < 6; i++) {
      const a = ((i + 0.25) / 6) * Math.PI * 2;
      const p = new THREE.Mesh(petalBase, oMats.lotusPetalMat);
      p.scale.set(0.70, 0.78, 0.76);
      p.position.set(Math.sin(a) * 0.012, 0.022, Math.cos(a) * 0.012);
      p.rotation.set(0.24, a, 0, 'YXZ');
      lotus.add(p);
    }

    const pod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.014, 0.034, 16),
      oMats.lotusPodMat,
    );
    pod.position.y = 0.032;
    lotus.add(pod);

    cluster.add(lotus);
  } else {
    // Pointed imbricated lotus bud on curved stem
    const bud = new THREE.Group();
    bud.position.set(0.05, 0.045, 0.02);
    const budPetal = createRoundedSpoonLotusPetalGeo(0.036, 0.072, 0.014);
    for (let b = 0; b < 6; b++) {
      const a = (b / 6) * Math.PI * 2;
      const bp = new THREE.Mesh(budPetal, oMats.lotusPetalMat);
      bp.position.set(Math.sin(a) * 0.006, 0, Math.cos(a) * 0.006);
      bp.rotation.set(0.14 + (b % 2) * 0.04, a, 0, 'YXZ');
      bud.add(bp);
    }
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.007, 0.06, 8),
      oMats.lotusSepalMat,
    );
    stem.position.y = -0.025;
    bud.add(stem);
    cluster.add(bud);
  }

  return cluster;
}

/**
 * Builds an extraordinary, non-building 3D Kinetic Horological Certificate Orrery & Illuminated
 * Museum Glass-Vitrine Crescent Monument with river-matched water shader, caustics, sculpted lotuses,
 * high-poly machined gears, gallery spotlights, bollards, benches, and zero-clipping vitrine piers.
 */
export function buildCredentialsOrreryMonument(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  lx: number,
  lz: number,
  yaw: number,
  config: CredentialsOrreryConfig,
): { group: THREE.Group; animatedNodes: THREE.Object3D[] } {
  const oMats = createOrreryMaterials(
    textures,
    config.certs[0].id,
    config.primaryAccentHex,
    config.triadLabel,
    config.triadSubtitle,
  );
  const botMats = getBotanicalMaterialBundle(textures);
  const root = new THREE.Group();
  root.position.set(lx, 0.1, lz);
  root.rotation.y = yaw;
  const animatedNodes: THREE.Object3D[] = [];
  const rand = mulberry32(config.seed + 517);

  // ---------------------------------------------------------------------------
  // 1. STEPPED BASALT & TRAVERTINE REFLECTING WATER BASIN (48-seg smooth curves, r <= 5.06m)
  // ---------------------------------------------------------------------------
  const outerPlinth = new THREE.Mesh(
    new THREE.CylinderGeometry(4.98, 5.06, 0.14, 48),
    oMats.darkBasaltMat,
  );
  outerPlinth.position.y = 0.07;
  outerPlinth.castShadow = true;
  outerPlinth.receiveShadow = true;

  const outerPlinthBrass = new THREE.Mesh(
    new THREE.RingGeometry(4.91, 4.96, 64),
    oMats.antiqueBronzeMat,
  );
  outerPlinthBrass.rotation.x = -Math.PI / 2;
  outerPlinthBrass.position.y = 0.142;

  const promenadeDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(4.42, 4.50, 0.18, 48),
    oMats.travertineMat,
  );
  promenadeDeck.position.y = 0.23;
  promenadeDeck.castShadow = true;
  promenadeDeck.receiveShadow = true;

  // Flush Brushed-Brass Compass Inlay Ring embedded into promenade walkway (r = 4.18)
  const deckBrassInlay = new THREE.Mesh(
    new THREE.RingGeometry(4.14, 4.19, 64),
    oMats.clockworkBrassMat,
  );
  deckBrassInlay.rotation.x = -Math.PI / 2;
  deckBrassInlay.position.y = 0.323;
  root.add(outerPlinth, outerPlinthBrass, promenadeDeck, deckBrassInlay);

  // Front & Side 2-Step Access Risers seated cleanly inside the outer plinth collar (zero rim overhang)
  for (const [sx, sz, sYaw] of [
    [0, -4.64, 0],
    [-4.64, 0, Math.PI / 2],
    [4.64, 0, -Math.PI / 2],
  ]) {
    const stepG = new THREE.Group();
    stepG.position.set(sx, 0, sz);
    stepG.rotation.y = sYaw;
    const step1 = new THREE.Mesh(
      new THREE.BoxGeometry(1.76, 0.09, 0.26),
      oMats.darkBasaltMat,
    );
    step1.position.set(0, 0.185, -0.09);
    step1.receiveShadow = true;
    const step2 = new THREE.Mesh(
      new THREE.BoxGeometry(1.62, 0.09, 0.22),
      oMats.travertineMat,
    );
    step2.position.set(0, 0.275, 0.09);
    step2.receiveShadow = true;
    for (const [bsZ, bsY, bsW] of [
      [-0.21, 0.232, 1.72],
      [-0.01, 0.322, 1.60],
    ]) {
      const brassStrip = new THREE.Mesh(
        new THREE.BoxGeometry(bsW, 0.014, 0.022),
        oMats.clockworkBrassMat,
      );
      brassStrip.position.set(0, bsY, bsZ);
      stepG.add(brassStrip);
    }
    for (const cx of [-0.88, 0.88]) {
      const cheek = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.19, 0.32),
        oMats.darkBasaltMat,
      );
      cheek.position.set(cx, 0.235, -0.02);
      cheek.castShadow = true;
      const cheekCap = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.032, 0.34),
        oMats.travertineMat,
      );
      cheekCap.position.set(cx, 0.346, -0.02);
      stepG.add(cheek, cheekCap);
    }
    stepG.add(step1, step2);
    root.add(stepG);
  }

  // Sculpted 48-Segment Lathe Fountain Curb Wall + Overhanging Bullnose Coping + Brass Trim
  const curbProfile = [
    new THREE.Vector2(3.20, 0.32),
    new THREE.Vector2(3.58, 0.32),
    new THREE.Vector2(3.58, 0.38),
    new THREE.Vector2(3.54, 0.40),
    new THREE.Vector2(3.54, 0.54),
    new THREE.Vector2(3.59, 0.56),
    new THREE.Vector2(3.64, 0.585),
    new THREE.Vector2(3.64, 0.64),
    new THREE.Vector2(3.60, 0.66),
    new THREE.Vector2(3.18, 0.66),
    new THREE.Vector2(3.15, 0.64),
    new THREE.Vector2(3.15, 0.585),
    new THREE.Vector2(3.20, 0.56),
    new THREE.Vector2(3.20, 0.32),
  ];
  const curbMesh = new THREE.Mesh(
    new THREE.LatheGeometry(curbProfile, 48),
    oMats.travertineMat,
  );
  curbMesh.castShadow = true;
  curbMesh.receiveShadow = true;

  // Recessed Basalt Dado Band & Brass Coping Molding around outer basin rim
  const curbDado = new THREE.Mesh(
    new THREE.CylinderGeometry(3.55, 3.55, 0.12, 48, 1, true),
    oMats.darkBasaltMat,
  );
  curbDado.position.y = 0.47;
  const curbBrassTrim = new THREE.Mesh(
    new THREE.TorusGeometry(3.62, 0.012, 10, 64),
    oMats.clockworkBrassMat,
  );
  curbBrassTrim.rotation.x = Math.PI / 2;
  curbBrassTrim.position.y = 0.655;
  root.add(curbMesh, curbDado, curbBrassTrim);

  // 12 Bronze Relief Rosettes around outer basin dado
  for (let ri = 0; ri < 12; ri++) {
    const ra = (ri / 12) * Math.PI * 2;
    const rosette = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.056, 0.022, 16),
      oMats.antiqueBronzeMat,
    );
    rosette.rotation.z = Math.PI / 2;
    rosette.rotation.y = -ra;
    rosette.position.set(Math.cos(ra) * 3.552, 0.47, Math.sin(ra) * 3.552);
    root.add(rosette);
  }

  // Submerged Caustic Basin Floor (y = 0.325) + Underwater Inlaid Rings & Smooth River Cobbles
  const basinFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(3.21, 3.21, 0.04, 48),
    oMats.submergedBasinMat,
  );
  basinFloor.position.y = 0.325;
  basinFloor.receiveShadow = true;
  basinFloor.userData.noMerge = true;

  for (const ringR of [1.88, 2.74]) {
    const subRing = new THREE.Mesh(
      new THREE.RingGeometry(ringR - 0.035, ringR + 0.035, 64),
      oMats.clockworkBrassMat,
    );
    subRing.rotation.x = -Math.PI / 2;
    subRing.position.y = 0.347;
    root.add(subRing);
  }

  // Scattered smooth submerged river pebbles across the basin floor (kept clear of piers & spire)
  const vitrineAngles = [-1.08, 0, 1.08] as const;
  const vitrineR = 2.52;
  const pierCenters = vitrineAngles.map((a) => [Math.sin(a) * vitrineR, -Math.cos(a) * vitrineR] as const);

  for (let pi = 0; pi < 36; pi++) {
    const pa = (pi / 36) * Math.PI * 2 + rand() * 0.25;
    const pr = 1.48 + rand() * 1.50;
    const px = Math.sin(pa) * pr;
    const pz = Math.cos(pa) * pr;
    // Skip central spire & vitrine pier footprints
    if (Math.hypot(px, pz - 0.72) < 1.38) continue;
    if (pierCenters.some(([vx, vz]) => Math.hypot(px - vx, pz - vz) < 0.56)) continue;

    const pebble = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.045 + rand() * 0.035, 1),
      oMats.riverCobbleMat,
    );
    pebble.position.set(px, 0.352, pz);
    pebble.scale.set(1.25 + rand() * 0.35, 0.42, 0.95 + rand() * 0.35);
    pebble.rotation.set(rand() * 0.2, rand() * Math.PI, rand() * 0.2);
    pebble.userData.noMerge = true;
    root.add(pebble);
  }

  // River-Matched Optical Water Surface (Subdivided radial disc at y = 0.50 with Voronoi caustics & waves)
  const waterSurface = new THREE.Mesh(
    createUrliWaterDiscGeo(3.20, 22, 72),
    oMats.fountainWaterMat,
  );
  waterSurface.position.y = 0.50;
  waterSurface.receiveShadow = true;
  waterSurface.userData.noMerge = true;
  waterSurface.userData.nonCollidable = true;
  root.add(basinFloor, waterSurface);

  // 4 Sculpted Curb-Top Bronze Gargoyle Fountain Pedestals + True 32-Degree Parabolic Jets & Splash Crowns
  const spoutAngles = [-0.54, 0.54, Math.PI - 0.56, Math.PI + 0.56];
  const rippleDiscGeo = new THREE.RingGeometry(0.065, 0.095, 36);
  rippleDiscGeo.rotateX(-Math.PI / 2);
  const dropletGeo = new THREE.SphereGeometry(0.012, 8, 6);

  spoutAngles.forEach((fa, fi) => {
    const spR = 3.30; // Seated squarely on top of the flat coping ledge (r = 3.15 .. 3.64, y = 0.66)
    const spX = Math.sin(fa) * spR;
    const spZ = -Math.cos(fa) * spR;

    const spoutAssembly = new THREE.Group();
    spoutAssembly.position.set(spX, 0.658, spZ);
    spoutAssembly.rotation.y = -fa; // +Z points straight inward toward center (0, 0)

    // 1. Stepped Chamfered Bronze Saddle Plinth & Travertine Cheek Collar (zero wall clipping!)
    const saddleBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.036, 0.28),
      oMats.antiqueBronzeMat,
    );
    saddleBase.position.y = 0.018;
    saddleBase.castShadow = true;
    saddleBase.receiveShadow = true;

    const saddleTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.20, 0.022, 0.24),
      oMats.clockworkBrassMat,
    );
    saddleTrim.position.y = 0.044;
    spoutAssembly.add(saddleBase, saddleTrim);

    // 4 Corner Hex Anchor Bolts on the saddle flange
    for (const bx of [-0.095, 0.095]) {
      for (const bz of [-0.115, 0.115]) {
        const bolt = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0085, 0.0085, 0.018, 6),
          oMats.brushedTitaniumMat,
        );
        bolt.position.set(bx, 0.038, bz);
        spoutAssembly.add(bolt);
      }
    }

    // 2. Sculpted Pedestal Neck & Twin Curved Volute Side Scroll Brackets
    const neckPedestal = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.0, 0.052),
          new THREE.Vector2(0.088, 0.052),
          new THREE.Vector2(0.078, 0.078),
          new THREE.Vector2(0.064, 0.105),
          new THREE.Vector2(0.072, 0.125),
          new THREE.Vector2(0.0, 0.125),
        ],
        24,
      ),
      oMats.antiqueBronzeMat,
    );
    spoutAssembly.add(neckPedestal);

    for (const sx of [-1, 1]) {
      const voluteCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.078, 0.054, -0.065),
        new THREE.Vector3(sx * 0.094, 0.115, -0.025),
        new THREE.Vector3(sx * 0.074, 0.138, 0.035),
      ]);
      const volute = new THREE.Mesh(
        new THREE.TubeGeometry(voluteCurve, 14, 0.013, 8, false),
        oMats.clockworkBrassMat,
      );
      const sideBoss = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.024, 0.016, 16),
        oMats.clockworkBrassMat,
      );
      sideBoss.rotation.z = Math.PI / 2;
      sideBoss.position.set(sx * 0.082, 0.112, 0.01);
      spoutAssembly.add(volute, sideBoss);
    }

    // 3. Upward-Angled (32 deg) Fluted Bronze Fountain Cannon Barrel + Scalloped Brass Lip + Inner Bore
    const barrelGroup = new THREE.Group();
    barrelGroup.position.set(0, 0.115, 0.015);
    // Rotate +Y axis forward (+Z) and UPWARD by 32 deg (0.56 rad): rotation.x = PI/2 - 0.56
    const launchPitch = 0.56;
    barrelGroup.rotation.x = Math.PI / 2 - launchPitch;

    const barrelProfile = [
      new THREE.Vector2(0.0, -0.05),
      new THREE.Vector2(0.064, -0.05),
      new THREE.Vector2(0.072, -0.02),
      new THREE.Vector2(0.058, 0.03),
      new THREE.Vector2(0.048, 0.12),
      new THREE.Vector2(0.054, 0.145),
      new THREE.Vector2(0.038, 0.165),
      new THREE.Vector2(0.046, 0.215),
      new THREE.Vector2(0.058, 0.242),
      new THREE.Vector2(0.042, 0.252),
      new THREE.Vector2(0.022, 0.236),
      new THREE.Vector2(0.0, 0.236),
    ];
    const nozzleBarrel = new THREE.Mesh(
      new THREE.LatheGeometry(barrelProfile, 32),
      oMats.antiqueBronzeMat,
    );
    nozzleBarrel.castShadow = true;

    const unionHex = new THREE.Mesh(
      new THREE.CylinderGeometry(0.056, 0.056, 0.026, 6),
      oMats.clockworkBrassMat,
    );
    unionHex.position.y = 0.145;

    const muzzleRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.048, 0.0085, 10, 28),
      oMats.clockworkBrassMat,
    );
    muzzleRing.rotation.x = Math.PI / 2;
    muzzleRing.position.y = 0.248;

    const innerBore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.020, 0.020, 0.04, 16),
      oMats.nozzleBoreMat,
    );
    innerBore.position.y = 0.232;

    const orificeTip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.017, 0.021, 0.024, 18),
      oMats.clockworkBrassMat,
    );
    orificeTip.position.y = 0.244;

    barrelGroup.add(nozzleBarrel, unionHex, muzzleRing, innerBore, orificeTip);
    spoutAssembly.add(barrelGroup);

    // Rear Brass Supply Risers & Valve Wheel tucked behind the nozzle breech
    const rearValveStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.014, 0.055, 12),
      oMats.clockworkBrassMat,
    );
    rearValveStem.position.set(0, 0.155, -0.055);
    const valveWheel = new THREE.Mesh(
      new THREE.TorusGeometry(0.032, 0.0055, 8, 18),
      oMats.antiqueBronzeMat,
    );
    valveWheel.rotation.x = Math.PI / 2;
    valveWheel.position.set(0, 0.182, -0.055);
    spoutAssembly.add(rearValveStem, valveWheel);

    root.add(spoutAssembly);

    // 4. Exact Physics Parabolic Water Jet originating cleanly inside orificeTip!
    // Orifice world/root coordinates:
    // nozzle axis length from barrelGroup origin = 0.248m along (sin(0.56), cos(0.56))
    const sinP = Math.sin(launchPitch); // 0.5312 (upward Y)
    const cosP = Math.cos(launchPitch); // 0.8473 (inward radial)
    const tipR = spR - 0.015 - 0.244 * cosP; // ~3.078m
    const tipY = 0.658 + 0.115 + 0.244 * sinP; // ~0.903m
    const slope0 = sinP / cosP; // ~0.6269 exact tangent match to barrel pitch!
    const impactR = 2.18;
    const spanS = tipR - impactR; // ~0.898m
    // Solve y(spanS) = tipY + slope0*spanS - k*spanS^2 = 0.500 -> k = (tipY + slope0*spanS - 0.500) / spanS^2
    const gravK = (tipY + slope0 * spanS - 0.50) / (spanS * spanS);

    const parabolaPts: THREE.Vector3[] = [];
    const arcSteps = 16;
    for (let si = 0; si <= arcSteps; si++) {
      const s = (si / arcSteps) * spanS;
      const rr = tipR - s;
      const yy = tipY + slope0 * s - gravK * s * s;
      parabolaPts.push(new THREE.Vector3(Math.sin(fa) * rr, yy, -Math.cos(fa) * rr));
    }
    const streamCurve = new THREE.CatmullRomCurve3(parabolaPts);

    const coreStream = new THREE.Mesh(
      createTaperedWaterStreamGeo(streamCurve, 32, 14, 0.013, 0.016, 0.022),
      oMats.waterJetCoreMat,
    );
    coreStream.userData.noMerge = true;
    coreStream.userData.nonCollidable = true;

    const mistStream = new THREE.Mesh(
      createTaperedWaterStreamGeo(streamCurve, 32, 14, 0.017, 0.025, 0.038),
      oMats.waterJetMistMat,
    );
    mistStream.userData.noMerge = true;
    mistStream.userData.nonCollidable = true;
    root.add(coreStream, mistStream);

    // 5. Aerated Frothy Splash Crown + Animated Bouncing Droplet Pearls + Smooth Flat Expanding Ripples
    const impactX = Math.sin(fa) * impactR;
    const impactZ = -Math.cos(fa) * impactR;

    const splashCrown = new THREE.Mesh(
      new THREE.TorusGeometry(0.068, 0.020, 10, 24),
      oMats.splashFoamMat,
    );
    splashCrown.rotation.x = Math.PI / 2;
    splashCrown.position.set(impactX, 0.506, impactZ);
    splashCrown.userData.noMerge = true;
    splashCrown.userData.onFlickerUpdate = (elapsed: number) => {
      const pulse = 1.0 + Math.sin(elapsed * 7.5 + fi * 1.4) * 0.14;
      splashCrown.scale.set(pulse, pulse, 0.85 + Math.cos(elapsed * 9.0 + fi) * 0.18);
    };
    root.add(splashCrown);
    animatedNodes.push(splashCrown);

    // 8 Bouncing Translucent Water Droplets around splash zone
    for (let di = 0; di < 8; di++) {
      const da = (di / 8) * Math.PI * 2 + fi * 0.45;
      const drop = new THREE.Mesh(dropletGeo, oMats.splashFoamMat);
      drop.userData.noMerge = true;
      drop.userData.nonCollidable = true;
      const phaseOff = (di * 0.17 + fi * 0.23) % 1;
      const reach = 0.10 + (di % 3) * 0.045;
      drop.userData.onFlickerUpdate = (elapsed: number) => {
        const cyc = (elapsed * 1.55 + phaseOff) % 1;
        const arcY = 4 * cyc * (1 - cyc) * (0.11 + (di % 2) * 0.04);
        const rad = 0.04 + cyc * reach;
        drop.position.set(
          impactX + Math.cos(da) * rad,
          0.503 + arcY,
          impactZ + Math.sin(da) * rad,
        );
        const ds = 0.65 + (1 - cyc) * 0.55;
        drop.scale.setScalar(ds);
      };
      root.add(drop);
      animatedNodes.push(drop);
    }

    // 3 Smooth Flat Expanding Water Surface Ripples
    for (let rIdx = 0; rIdx < 3; rIdx++) {
      const rippleMat = new THREE.MeshBasicMaterial({
        color: 0xd8f8ff,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const ripple = new THREE.Mesh(rippleDiscGeo, rippleMat);
      ripple.position.set(impactX, 0.504, impactZ);
      ripple.userData.noMerge = true;
      ripple.userData.nonCollidable = true;
      ripple.userData.onFlickerUpdate = (elapsed: number) => {
        const phase = (elapsed * 0.68 + fi * 0.25 + rIdx / 3) % 1;
        const sc = 0.65 + phase * 3.1;
        ripple.scale.set(sc, 1, sc);
        rippleMat.opacity = Math.pow(1 - phase, 1.5) * 0.56;
      };
      root.add(ripple);
      animatedNodes.push(ripple);
    }
  });

  // Sculpted Multi-Petal Nelumbo Lotus Clusters & Veined Lily Pads on Water Pool
  for (const [la, lr, hasFlower] of [
    [0.52, 1.82, true],
    [0.74, 2.08, false],
    [-0.58, 1.88, true],
    [2.38, 2.05, true],
    [-2.42, 1.98, false],
  ] as Array<[number, number, boolean]>) {
    const lxPos = Math.sin(la) * lr;
    const lzPos = Math.cos(la) * lr;
    root.add(buildSculptedLotusCluster(lxPos, 0.50, lzPos, la, hasFlower, oMats));
  }

  // ---------------------------------------------------------------------------
  // 2. CENTRAL CLOCKWORK PLANETARY GEAR-TRAIN & CELESTIAL ARMILLARY SPIRE (z = +0.72)
  // ---------------------------------------------------------------------------
  const spireG = new THREE.Group();
  spireG.position.set(0, 0, 0.72);

  // A. Turned 32-Segment Basalt & Bronze Fountain Pier Footing (y = 0.32 .. 0.60)
  const spireBaseProfile = [
    new THREE.Vector2(0.0, 0.32),
    new THREE.Vector2(1.24, 0.32),
    new THREE.Vector2(1.24, 0.38),
    new THREE.Vector2(1.19, 0.41),
    new THREE.Vector2(1.17, 0.51),
    new THREE.Vector2(1.12, 0.545),
    new THREE.Vector2(1.08, 0.58),
    new THREE.Vector2(0.0, 0.58),
  ];
  const spireBase = new THREE.Mesh(
    new THREE.LatheGeometry(spireBaseProfile, 32),
    oMats.darkBasaltMat,
  );
  spireBase.castShadow = true;
  spireBase.receiveShadow = true;

  const spireWaterCollar = new THREE.Mesh(
    new THREE.TorusGeometry(1.175, 0.018, 10, 36),
    oMats.antiqueBronzeMat,
  );
  spireWaterCollar.rotation.x = Math.PI / 2;
  spireWaterCollar.position.y = 0.505;

  const spirePlinthLedge = new THREE.Mesh(
    new THREE.CylinderGeometry(1.09, 1.12, 0.045, 32),
    oMats.travertineMat,
  );
  spirePlinthLedge.position.y = 0.602;
  spirePlinthLedge.receiveShadow = true;
  spireG.add(spireBase, spireWaterCollar, spirePlinthLedge);

  // 6 Radial Basalt & Travertine Spur Buttresses around side/rear submerged plinth (front -Z bay has Fore-Pier)
  for (let si = 0; si < 8; si++) {
    if (si === 3 || si === 4) continue;
    const sa = (si / 8) * Math.PI * 2 + Math.PI / 8;
    const spur = new THREE.Group();
    spur.rotation.y = sa;
    const spurBlock = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.25, 0.22),
      oMats.darkBasaltMat,
    );
    spurBlock.position.set(0, 0.455, 1.11);
    spurBlock.castShadow = true;
    const spurCap = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.045, 0.24),
      oMats.travertineMat,
    );
    spurCap.position.set(0, 0.595, 1.11);
    spur.add(spurBlock, spurCap);
    spireG.add(spur);
  }

  // B. Vertical 32-Segment Architectural Drum + 7 Classical Fluted Pilaster Columns + Recessed Basalt Niches
  const spireDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.94, 0.94, 0.60, 32),
    oMats.travertineMat,
  );
  spireDrum.position.y = 0.92;
  spireDrum.castShadow = true;
  spireDrum.receiveShadow = true;
  spireG.add(spireDrum);

  // 7 Classical Fluted Bronze & Travertine Columns seated 100% flush around drum (ci = 4 skipped for front Cartouche Wing)
  const atticBaseProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.064, 0.0),
    new THREE.Vector2(0.062, 0.016),
    new THREE.Vector2(0.049, 0.028),
    new THREE.Vector2(0.054, 0.040),
    new THREE.Vector2(0.043, 0.052),
    new THREE.Vector2(0.0, 0.052),
  ];
  const colCapProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.043, 0.0),
    new THREE.Vector2(0.052, 0.018),
    new THREE.Vector2(0.064, 0.056),
    new THREE.Vector2(0.066, 0.074),
    new THREE.Vector2(0.0, 0.074),
  ];
  const atticBaseGeo = new THREE.LatheGeometry(atticBaseProfile, 18);
  const colCapGeo = new THREE.LatheGeometry(colCapProfile, 18);

  for (let ci = 0; ci < 8; ci++) {
    if (ci === 4) continue; // Front -Z face reserved for the Cartouche Wing
    const ca = (ci / 8) * Math.PI * 2;
    const colG = new THREE.Group();
    colG.position.set(Math.sin(ca) * 0.985, 0.624, Math.cos(ca) * 0.985);
    colG.rotation.y = ca;

    const plinthShoe = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.042, 0.14),
      oMats.darkBasaltMat,
    );
    plinthShoe.position.y = 0.021;
    const atticBase = new THREE.Mesh(atticBaseGeo, oMats.clockworkBrassMat);
    atticBase.position.y = 0.042;
    const colShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.039, 0.044, 0.42, 16),
      oMats.antiqueBronzeMat,
    );
    colShaft.position.y = 0.304;
    colShaft.castShadow = true;
    const midAstragal = new THREE.Mesh(
      new THREE.TorusGeometry(0.044, 0.006, 8, 16),
      oMats.clockworkBrassMat,
    );
    midAstragal.rotation.x = Math.PI / 2;
    midAstragal.position.y = 0.304;
    const colCapital = new THREE.Mesh(colCapGeo, oMats.travertineMat);
    colCapital.position.y = 0.514;
    const abacus = new THREE.Mesh(
      new THREE.BoxGeometry(0.142, 0.028, 0.142),
      oMats.clockworkBrassMat,
    );
    abacus.position.y = 0.600;
    colG.add(plinthShoe, atticBase, colShaft, midAstragal, colCapital, abacus);
    spireG.add(colG);
  }

  // 6 Recessed Dark-Basalt Dado Niches with Bronze Relief Rosettes on side/rear bays
  for (let bi = 0; bi < 8; bi++) {
    if (bi === 3 || bi === 4) continue; // Bays flanking -Z occupied by Cartouche Wing
    const ba = ((bi + 0.5) / 8) * Math.PI * 2;
    const bay = new THREE.Group();
    bay.position.set(Math.sin(ba) * 0.942, 0.92, Math.cos(ba) * 0.942);
    bay.rotation.y = ba;

    const nicheTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.44, 0.032),
      oMats.antiqueBronzeMat,
    );
    const nicheSlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.41, 0.37, 0.042),
      oMats.darkBasaltMat,
    );
    const rosetteDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.082, 0.022, 18),
      oMats.clockworkBrassMat,
    );
    rosetteDisc.rotation.x = Math.PI / 2;
    rosetteDisc.position.z = 0.024;
    const rosetteGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.030, 0),
      oMats.wingAccentMat,
    );
    rosetteGem.position.z = 0.038;
    bay.add(nicheTrim, nicheSlate, rosetteDisc, rosetteGem);
    spireG.add(bay);
  }

  // C. Multi-Stage Turned Entablature, 32 Carved Dentil Blocks & Clockwork Deck (y = 1.22 .. 1.40)
  const corniceProfile = [
    new THREE.Vector2(0.0, 1.22),
    new THREE.Vector2(0.96, 1.22),
    new THREE.Vector2(0.99, 1.245),
    new THREE.Vector2(1.03, 1.265),
    new THREE.Vector2(1.03, 1.30),
    new THREE.Vector2(1.10, 1.335),
    new THREE.Vector2(1.11, 1.365),
    new THREE.Vector2(1.06, 1.385),
    new THREE.Vector2(0.0, 1.385),
  ];
  const spireCornice = new THREE.Mesh(
    new THREE.LatheGeometry(corniceProfile, 32),
    oMats.travertineMat,
  );
  spireCornice.castShadow = true;
  spireCornice.receiveShadow = true;

  const architraveBrassRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.995, 0.012, 10, 48),
    oMats.clockworkBrassMat,
  );
  architraveBrassRing.rotation.x = Math.PI / 2;
  architraveBrassRing.position.y = 1.246;

  const corniceBrassLip = new THREE.Mesh(
    new THREE.TorusGeometry(1.11, 0.014, 10, 48),
    oMats.clockworkBrassMat,
  );
  corniceBrassLip.rotation.x = Math.PI / 2;
  corniceBrassLip.position.y = 1.362;

  for (let di = 0; di < 32; di++) {
    const da = (di / 32) * Math.PI * 2;
    const dentil = new THREE.Mesh(
      new THREE.BoxGeometry(0.052, 0.034, 0.044),
      oMats.travertineMat,
    );
    dentil.position.set(Math.sin(da) * 1.038, 1.284, Math.cos(da) * 1.038);
    dentil.rotation.y = da;
    spireG.add(dentil);
  }

  const deckCapPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.97, 1.01, 0.024, 32),
    oMats.darkBasaltMat,
  );
  deckCapPlate.position.y = 1.394;
  deckCapPlate.receiveShadow = true;
  spireG.add(spireCornice, architraveBrassRing, corniceBrassLip, deckCapPlate);

  // D. Integrated Front Architectural Cartouche Monument Wing (-Z, strictly non-overlapping & sculpted)
  const wingG = new THREE.Group();

  // D1. Grounded Multi-Tier Basalt & Bronze Fore-Pier Footing with Carved Ashlar Relief (y = 0.32 .. 0.625)
  const forePierLower = new THREE.Mesh(
    new THREE.BoxGeometry(1.74, 0.16, 0.58),
    oMats.darkBasaltMat,
  );
  forePierLower.position.set(0, 0.40, -0.89);
  forePierLower.castShadow = true;
  forePierLower.receiveShadow = true;

  const foreWaterTrim = new THREE.Mesh(
    new THREE.BoxGeometry(1.78, 0.032, 0.61),
    oMats.antiqueBronzeMat,
  );
  foreWaterTrim.position.set(0, 0.496, -0.89);

  const forePierUpper = new THREE.Mesh(
    new THREE.BoxGeometry(1.68, 0.068, 0.54),
    oMats.darkBasaltMat,
  );
  forePierUpper.position.set(0, 0.546, -0.89);
  forePierUpper.castShadow = true;
  forePierUpper.receiveShadow = true;

  for (let ai = -3; ai <= 3; ai++) {
    const ashlarBoss = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.042, 0.014),
      oMats.travertineMat,
    );
    ashlarBoss.position.set(ai * 0.22, 0.546, -1.164);
    wingG.add(ashlarBoss);
  }
  for (const bx of [-0.72, -0.42, 0.42, 0.72]) {
    const stud = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.016, 8),
      oMats.clockworkBrassMat,
    );
    stud.rotation.x = Math.PI / 2;
    stud.position.set(bx, 0.546, -1.168);
    wingG.add(stud);
  }

  const foreStepCap = new THREE.Mesh(
    new THREE.BoxGeometry(1.66, 0.045, 0.52),
    oMats.travertineMat,
  );
  foreStepCap.position.set(0, 0.6025, -0.89);
  foreStepCap.receiveShadow = true;
  wingG.add(forePierLower, foreWaterTrim, forePierUpper, foreStepCap);

  // D2. Twin Sculpted Scroll Corbel Console Brackets strictly supporting sill underside (y = 0.627 .. 0.744)
  const corbelShape = new THREE.Shape();
  corbelShape.moveTo(0.0, 0.0);
  corbelShape.lineTo(0.16, 0.0);
  corbelShape.bezierCurveTo(0.175, 0.042, 0.24, 0.056, 0.24, 0.105);
  corbelShape.lineTo(0.0, 0.105);
  corbelShape.closePath();
  const corbelGeo = new THREE.ExtrudeGeometry(corbelShape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 3,
  });
  corbelGeo.translate(0, 0.006, -0.055);
  corbelGeo.rotateY(Math.PI / 2);

  for (const cx of [-0.42, 0.42]) {
    const corbel = new THREE.Mesh(corbelGeo, oMats.travertineMat);
    corbel.position.set(cx, 0.627, -0.89);
    corbel.castShadow = true;

    const corbelFootPad = new THREE.Mesh(
      new THREE.BoxGeometry(0.145, 0.016, 0.19),
      oMats.antiqueBronzeMat,
    );
    corbelFootPad.position.set(cx, 0.633, -0.975);

    const corbelCenterSpine = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(cx, 0.635, -1.045),
          new THREE.Vector3(cx, 0.678, -1.095),
          new THREE.Vector3(cx, 0.728, -1.126),
        ]),
        12,
        0.012,
        8,
        false,
      ),
      oMats.clockworkBrassMat,
    );

    for (const side of [-1, 1]) {
      const upperVolute = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.027, 0.012, 16),
        oMats.clockworkBrassMat,
      );
      upperVolute.rotation.z = Math.PI / 2;
      upperVolute.position.set(cx + side * 0.064, 0.712, -1.088);

      const lowerVolute = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.018, 0.012, 14),
        oMats.clockworkBrassMat,
      );
      lowerVolute.rotation.z = Math.PI / 2;
      lowerVolute.position.set(cx + side * 0.064, 0.656, -1.012);

      const scrollTube = new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(cx + side * 0.063, 0.656, -1.012),
            new THREE.Vector3(cx + side * 0.063, 0.684, -1.048),
            new THREE.Vector3(cx + side * 0.063, 0.712, -1.088),
          ]),
          10,
          0.007,
          8,
          false,
        ),
        oMats.antiqueBronzeMat,
      );
      wingG.add(upperVolute, lowerVolute, scrollTube);
    }
    wingG.add(corbel, corbelFootPad, corbelCenterSpine);
  }

  // Carved Under-Sill Basalt Apron Frieze & Bronze Rosettes tucked cleanly between the two corbels
  const apronFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.118, 0.036),
    oMats.antiqueBronzeMat,
  );
  apronFrame.position.set(0, 0.685, -1.055);
  const apronSlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.088, 0.044),
    oMats.darkBasaltMat,
  );
  apronSlate.position.set(0, 0.685, -1.058);
  wingG.add(apronFrame, apronSlate);
  for (const ax of [-0.20, 0.0, 0.20]) {
    const apronBoss = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.025, 0.018, 8),
      oMats.clockworkBrassMat,
    );
    apronBoss.rotation.x = Math.PI / 2;
    apronBoss.position.set(ax, 0.685, -1.084);
    wingG.add(apronBoss);
  }

  // D3. Solid Basalt Escutcheon Pier Backing bridging cleanly from drum core (y = 0.625 .. 1.298)
  const cartoucheCasing = new THREE.Mesh(
    new THREE.BoxGeometry(1.38, 0.67, 0.34),
    oMats.darkBasaltMat,
  );
  cartoucheCasing.position.set(0, 0.96, -0.94);
  cartoucheCasing.castShadow = true;
  cartoucheCasing.receiveShadow = true;
  wingG.add(cartoucheCasing);

  // D4. Flanking Turned Classical Fluted Jamb Pilasters & Finials strictly outside sill edges (|x| = 0.72)
  for (const sx of [-0.72, 0.72]) {
    const jFootCollar = new THREE.Mesh(
      new THREE.BoxGeometry(0.168, 0.022, 0.198),
      oMats.travertineMat,
    );
    jFootCollar.position.set(sx, 0.636, -1.06);
    const jPlinth = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.093, 0.18),
      oMats.darkBasaltMat,
    );
    jPlinth.position.set(sx, 0.6935, -1.06);
    const jPlinthTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.156, 0.014, 0.186),
      oMats.antiqueBronzeMat,
    );
    jPlinthTrim.position.set(sx, 0.747, -1.06);
    const jAttic = new THREE.Mesh(atticBaseGeo, oMats.clockworkBrassMat);
    jAttic.position.set(sx, 0.754, -1.06);
    const jShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.039, 0.044, 0.48, 16),
      oMats.antiqueBronzeMat,
    );
    jShaft.position.set(sx, 1.046, -1.06);
    const jAstragal = new THREE.Mesh(
      new THREE.TorusGeometry(0.044, 0.006, 8, 16),
      oMats.clockworkBrassMat,
    );
    jAstragal.rotation.x = Math.PI / 2;
    jAstragal.position.set(sx, 1.046, -1.06);
    for (let fi = 0; fi < 6; fi++) {
      const fa = (fi / 6) * Math.PI * 2;
      const fluteRib = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0055, 0.0055, 0.44, 6),
        oMats.clockworkBrassMat,
      );
      fluteRib.position.set(sx + Math.cos(fa) * 0.042, 1.046, -1.06 + Math.sin(fa) * 0.042);
      wingG.add(fluteRib);
    }
    const jCap = new THREE.Mesh(colCapGeo, oMats.travertineMat);
    jCap.position.set(sx, 1.286, -1.06);
    const jAbacus = new THREE.Mesh(
      new THREE.BoxGeometry(0.145, 0.024, 0.145),
      oMats.clockworkBrassMat,
    );
    jAbacus.position.set(sx, 1.372, -1.06);
    const jFinial = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.0, 0.0),
          new THREE.Vector2(0.046, 0.0),
          new THREE.Vector2(0.036, 0.025),
          new THREE.Vector2(0.042, 0.055),
          new THREE.Vector2(0.020, 0.088),
          new THREE.Vector2(0.0, 0.112),
        ],
        16,
      ),
      oMats.clockworkBrassMat,
    );
    jFinial.position.set(sx, 1.384, -1.06);
    wingG.add(jFootCollar, jPlinth, jPlinthTrim, jAttic, jShaft, jAstragal, jCap, jAbacus, jFinial);
  }

  // D5. Stepped Molded Sill, Dentils, Non-Overlapping Brass Frame, Corner Clasps & Picture Light
  const plaqueW = 1.16;
  const plaqueH = 0.41;
  const plaqueY = 1.062;
  const plaqueZ = -1.142;

  const sillBeam = new THREE.Mesh(
    new THREE.BoxGeometry(1.27, 0.054, 0.16),
    oMats.travertineMat,
  );
  sillBeam.position.set(0, 0.775, -1.075);

  for (const dx of [-0.56, -0.26, -0.13, 0.0, 0.13, 0.26, 0.56]) {
    const sillDentil = new THREE.Mesh(
      new THREE.BoxGeometry(0.038, 0.018, 0.026),
      oMats.travertineMat,
    );
    sillDentil.position.set(dx, 0.739, -1.142);
    wingG.add(sillDentil);
  }

  const sillBrass = new THREE.Mesh(
    new THREE.BoxGeometry(1.26, 0.022, 0.13),
    oMats.clockworkBrassMat,
  );
  sillBrass.position.set(0, 0.813, -1.09);

  const innerFrame = new THREE.Mesh(
    new THREE.BoxGeometry(plaqueW + 0.07, plaqueH + 0.068, 0.05),
    oMats.antiqueBronzeMat,
  );
  innerFrame.position.set(0, plaqueY, -1.112);

  for (const fy of [plaqueY - plaqueH * 0.5 - 0.020, plaqueY + plaqueH * 0.5 + 0.020]) {
    const hMolding = new THREE.Mesh(
      new THREE.BoxGeometry(plaqueW + 0.08, 0.028, 0.038),
      oMats.clockworkBrassMat,
    );
    hMolding.position.set(0, fy, -1.132);
    wingG.add(hMolding);
  }
  for (const fx of [-plaqueW * 0.5 - 0.020, plaqueW * 0.5 + 0.020]) {
    const vMolding = new THREE.Mesh(
      new THREE.BoxGeometry(0.028, plaqueH + 0.04, 0.038),
      oMats.clockworkBrassMat,
    );
    vMolding.position.set(fx, plaqueY, -1.132);
    wingG.add(vMolding);
  }

  for (const cx of [-1, 1]) {
    for (const cy of [-1, 1]) {
      const clasp = new THREE.Mesh(
        new THREE.BoxGeometry(0.052, 0.052, 0.040),
        oMats.brushedTitaniumMat,
      );
      clasp.position.set(
        cx * (plaqueW * 0.5 + 0.018),
        cy < 0 ? 0.850 : 1.274,
        -1.134,
      );
      const rivet = new THREE.Mesh(
        new THREE.CylinderGeometry(0.010, 0.010, 0.016, 8),
        oMats.clockworkBrassMat,
      );
      rivet.rotation.x = Math.PI / 2;
      rivet.position.set(clasp.position.x, clasp.position.y, -1.156);
      wingG.add(clasp, rivet);
    }
  }

  const crestFace = new THREE.Mesh(
    new THREE.PlaneGeometry(plaqueW, plaqueH),
    oMats.crestPlaqueMat,
  );
  crestFace.rotation.y = Math.PI;
  crestFace.position.set(0, plaqueY, plaqueZ);

  const crestGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(plaqueW + 0.016, plaqueH + 0.016),
    oMats.museumGlassMat,
  );
  crestGlass.rotation.y = Math.PI;
  crestGlass.position.set(0, plaqueY, plaqueZ - 0.008);
  crestGlass.userData.noMerge = true;

  // Molded Pediment Cornice Hood + Central Medallion + Picture Gallery Light Bar
  const hoodCap = new THREE.Mesh(
    new THREE.BoxGeometry(1.56, 0.060, 0.22),
    oMats.travertineMat,
  );
  hoodCap.position.set(0, 1.328, -1.07);
  hoodCap.castShadow = true;
  const hoodBrassTrim = new THREE.Mesh(
    new THREE.BoxGeometry(1.60, 0.024, 0.24),
    oMats.clockworkBrassMat,
  );
  hoodBrassTrim.position.set(0, 1.370, -1.07);
  const crestArchBoss = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.120, 0.052, 20),
    oMats.antiqueBronzeMat,
  );
  crestArchBoss.rotation.x = Math.PI / 2;
  crestArchBoss.position.set(0, 1.384, -1.148);
  const crestArchRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.088, 0.011, 8, 24),
    oMats.clockworkBrassMat,
  );
  crestArchRing.position.set(0, 1.384, -1.174);
  const crestArchGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.042, 0),
    oMats.wingAccentMat,
  );
  crestArchGem.position.set(0, 1.384, -1.182);

  // Miniature Brass Picture Lamp Bar illuminating the triad plaque from above
  for (const bx of [-0.26, 0.26]) {
    const pBracket = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(bx, 1.326, -1.175),
          new THREE.Vector3(bx, 1.348, -1.235),
          new THREE.Vector3(bx, 1.320, -1.265),
        ]),
        12,
        0.009,
        8,
        false,
      ),
      oMats.clockworkBrassMat,
    );
    wingG.add(pBracket);
  }
  const picLampShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.68, 16, 1, false, Math.PI * 0.15, Math.PI * 1.15),
    oMats.clockworkBrassMat,
  );
  picLampShade.rotation.z = Math.PI / 2;
  picLampShade.position.set(0, 1.320, -1.268);
  const picLampBulb = new THREE.Mesh(
    new THREE.CylinderGeometry(0.010, 0.010, 0.62, 10),
    oMats.warmSpotMat,
  );
  picLampBulb.rotation.z = Math.PI / 2;
  picLampBulb.position.set(0, 1.309, -1.264);

  wingG.add(
    sillBeam,
    sillBrass,
    innerFrame,
    crestFace,
    crestGlass,
    hoodCap,
    hoodBrassTrim,
    crestArchBoss,
    crestArchRing,
    crestArchGem,
    picLampShade,
    picLampBulb,
  );
  spireG.add(wingG);

  // Open Steel & Brass Clockwork Yoke Frame + 4 Smooth Buttresses seated on bolted shoes (y = 1.40 .. 2.86)
  for (let bi = 0; bi < 4; bi++) {
    const ba = Math.PI * 0.25 + (bi / 4) * Math.PI * 2;
    const pBot = new THREE.Vector3(Math.sin(ba) * 0.88, 1.40, Math.cos(ba) * 0.88);
    const pMid = new THREE.Vector3(Math.sin(ba) * 0.72, 2.08, Math.cos(ba) * 0.72);
    const pTop = new THREE.Vector3(Math.sin(ba) * 0.52, 2.84, Math.cos(ba) * 0.52);
    addStrutBetween(spireG, pBot, pMid, 0.048, 0.065, oMats.obsidianSteelMat, 16, true);
    addStrutBetween(spireG, pMid, pTop, 0.042, 0.052, oMats.brushedTitaniumMat, 16, true);

    const anchorPlinth = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.036, 0.22),
      oMats.obsidianSteelMat,
    );
    anchorPlinth.position.set(pBot.x, 1.41, pBot.z);
    anchorPlinth.rotation.y = ba;
    const gusset = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.105, 0.085, 16),
      oMats.clockworkBrassMat,
    );
    gusset.position.set(pBot.x, 1.43, pBot.z);
    const midJoint = new THREE.Mesh(
      new THREE.CylinderGeometry(0.062, 0.062, 0.06, 16),
      oMats.clockworkBrassMat,
    );
    midJoint.position.copy(pMid);
    spireG.add(anchorPlinth, gusset, midJoint);
  }

  // Illuminated Fiber-Optic Core Pillar enclosed in Clear Glass Sleeve, Helical Coils & Brass Compression Rings
  const coreColumn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.145, 1.52, 24),
    oMats.wingAccentMat,
  );
  coreColumn.position.y = 2.12;

  for (let hi = 0; hi < 2; hi++) {
    const coilPts: THREE.Vector3[] = [];
    for (let s = 0; s <= 28; s++) {
      const t = s / 28;
      const a = hi * Math.PI + t * Math.PI * 5;
      const r = 0.155 - t * 0.022;
      coilPts.push(new THREE.Vector3(Math.cos(a) * r, 1.42 + t * 1.38, Math.sin(a) * r));
    }
    spireG.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), 40, 0.011, 8, false),
        oMats.clockworkBrassMat,
      ),
    );
  }

  const coreGlassTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.185, 0.215, 1.50, 24, 1, true),
    oMats.museumGlassMat,
  );
  coreGlassTube.position.y = 2.12;
  coreGlassTube.userData.noMerge = true;

  for (const ry of [1.44, 1.76, 2.08, 2.40, 2.74]) {
    const coreRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.205, 0.015, 10, 28),
      oMats.clockworkBrassMat,
    );
    coreRing.rotation.x = Math.PI / 2;
    coreRing.position.y = ry;
    spireG.add(coreRing);
  }

  const gearDeckRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.76, 0.14, 32),
    oMats.obsidianSteelMat,
  );
  gearDeckRing.position.y = 2.88;
  const gearDeckTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.70, 0.025, 12, 36),
    oMats.clockworkBrassMat,
  );
  gearDeckTrim.rotation.x = Math.PI / 2;
  gearDeckTrim.position.y = 2.94;
  spireG.add(coreColumn, coreGlassTube, gearDeckRing, gearDeckTrim);

  // Exposed Meshing Precision Involute Brass & Titanium Gear-Train + Bolted Pillow-Block Bearing Pedestal
  const gearPlaneZ = -0.38;
  const masterSunGear = buildMachinedGear(0.42, 16, 0.08, oMats.clockworkBrassMat, oMats.obsidianSteelMat);
  masterSunGear.position.set(0, 2.12, gearPlaneZ);
  masterSunGear.userData.noMerge = true;
  masterSunGear.userData.onFlickerUpdate = (elapsed: number) => {
    masterSunGear.rotation.z = elapsed * 0.55;
  };
  spireG.add(masterSunGear);
  animatedNodes.push(masterSunGear);

  addStrutBetween(
    spireG,
    new THREE.Vector3(0, 2.12, 0),
    new THREE.Vector3(0, 2.12, gearPlaneZ),
    0.042,
    0.048,
    oMats.obsidianSteelMat,
    14,
    false,
  );

  // Machined bearing pillow-block bolted on deck supporting the lower planetary gear cleanly above deck
  const pillowBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.036, 0.16),
    oMats.obsidianSteelMat,
  );
  pillowBase.position.set(0, 1.422, gearPlaneZ + 0.08);
  const pillowPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.038, 0.052, 0.22, 14),
    oMats.obsidianSteelMat,
  );
  pillowPost.position.set(0, 1.53, gearPlaneZ + 0.08);
  spireG.add(pillowBase, pillowPost);

  for (const [gx, gy, gr, teeth, speed, gMat] of [
    [-0.50, 2.42, 0.24, 10, -0.88, oMats.brushedTitaniumMat],
    [0.50, 2.42, 0.24, 10, -0.88, oMats.brushedTitaniumMat],
    [0, 1.62, 0.20, 10, -1.10, oMats.antiqueBronzeMat],
  ] as Array<[number, number, number, number, number, THREE.Material]>) {
    const pGear = buildMachinedGear(gr, teeth, 0.07, gMat, oMats.clockworkBrassMat);
    pGear.position.set(gx, gy, gearPlaneZ);
    pGear.userData.noMerge = true;
    pGear.userData.onFlickerUpdate = (elapsed: number) => {
      pGear.rotation.z = elapsed * speed + 0.31;
    };
    spireG.add(pGear);
    animatedNodes.push(pGear);
    addStrutBetween(
      spireG,
      new THREE.Vector3(0, gy, 0),
      new THREE.Vector3(gx, gy, gearPlaneZ),
      0.022,
      0.026,
      oMats.obsidianSteelMat,
      12,
      false,
    );
  }

  // Twin-Helix Brushed-Titanium Lattice Mast rising to Celestial Armillary (y = 2.94 .. 5.10)
  const mastH = 2.16;
  const mastBaseY = 2.94;
  for (let si = 0; si < 4; si++) {
    const a0 = (si / 4) * Math.PI * 2;
    const pts: THREE.Vector3[] = [];
    for (let step = 0; step <= 12; step++) {
      const t = step / 12;
      const a = a0 + t * Math.PI * 0.75;
      const r = 0.54 * (1 - t * 0.42);
      pts.push(new THREE.Vector3(Math.sin(a) * r, mastBaseY + t * mastH, Math.cos(a) * r));
    }
    const helix = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.032, 12, false),
      si % 2 === 0 ? oMats.brushedTitaniumMat : oMats.clockworkBrassMat,
    );
    spireG.add(helix);
  }
  for (const ry of [3.55, 4.25, 4.95]) {
    const t = (ry - mastBaseY) / mastH;
    const rr = 0.54 * (1 - t * 0.42);
    const collarRing = new THREE.Mesh(
      new THREE.TorusGeometry(rr, 0.022, 10, 28),
      oMats.obsidianSteelMat,
    );
    collarRing.rotation.x = Math.PI / 2;
    collarRing.position.y = ry;
    spireG.add(collarRing);
  }

  // Celestial Armillary & Gyroscope Ring Assembly (centered at y = 6.22m, apex = 8.55m)
  const armillaryY = 6.22;
  const cradleRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.76, 0.055, 14, 64),
    oMats.obsidianSteelMat,
  );
  cradleRing.position.y = armillaryY;
  spireG.add(cradleRing);

  const outerMeridian = new THREE.Group();
  outerMeridian.position.y = armillaryY;
  const meridianBand = new THREE.Mesh(
    new THREE.TorusGeometry(1.56, 0.044, 14, 64),
    oMats.clockworkBrassMat,
  );
  outerMeridian.add(meridianBand);
  for (let di = 0; di < 16; di++) {
    const da = (di / 16) * Math.PI * 2;
    const tick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.14, 10),
      oMats.brushedTitaniumMat,
    );
    tick.position.set(Math.cos(da) * 1.56, Math.sin(da) * 1.56, 0);
    tick.rotation.z = da + Math.PI / 2;
    outerMeridian.add(tick);
  }
  outerMeridian.userData.noMerge = true;
  outerMeridian.userData.onFlickerUpdate = (elapsed: number) => {
    outerMeridian.rotation.y = elapsed * 0.24 + config.seed * 0.1;
  };
  spireG.add(outerMeridian);
  animatedNodes.push(outerMeridian);

  const innerGimbals = new THREE.Group();
  innerGimbals.position.y = armillaryY;
  innerGimbals.userData.noMerge = true;

  const eqRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.24, 0.036, 12, 48),
    oMats.brushedTitaniumMat,
  );
  eqRing.rotation.x = Math.PI / 2.6;
  const ecRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.96, 0.030, 12, 48),
    oMats.clockworkBrassMat,
  );
  ecRing.rotation.y = Math.PI / 3;

  for (let ji = 0; ji < 4; ji++) {
    const ja = (ji / 4) * Math.PI * 2;
    const sat = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.085, 0),
      oMats.wingAccentMat,
    );
    sat.position.set(Math.cos(ja) * 1.24, 0, Math.sin(ja) * 1.24);
    eqRing.add(sat);
  }

  const coreCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.42, 0),
    oMats.wingAccentMat,
  );
  const coreCage = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.54, 0),
    new THREE.MeshBasicMaterial({ color: 0xfef3c7, wireframe: true }),
  );
  innerGimbals.add(eqRing, ecRing, coreCrystal, coreCage);
  innerGimbals.userData.onFlickerUpdate = (elapsed: number) => {
    eqRing.rotation.y = elapsed * 0.62;
    ecRing.rotation.x = -elapsed * 0.78;
    coreCrystal.rotation.y = elapsed * 1.15;
    coreCrystal.rotation.z = Math.sin(elapsed * 0.9) * 0.25;
    coreCage.rotation.y = -elapsed * 0.75;
  };
  spireG.add(innerGimbals);
  animatedNodes.push(innerGimbals);

  const apexNeedle = new THREE.Mesh(
    new THREE.ConeGeometry(0.075, 0.78, 16),
    oMats.clockworkBrassMat,
  );
  apexNeedle.position.y = armillaryY + 1.98;
  const apexOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 16, 12),
    oMats.wingAccentMat,
  );
  apexOrb.position.y = armillaryY + 1.56;
  spireG.add(apexNeedle, apexOrb);

  root.add(spireG);

  // ---------------------------------------------------------------------------
  // 3. THREE UNOBSTRUCTED DOUBLE-SIDED CERTIFICATE VITRINE EASELS (ARC r = 2.52m, ZERO CURB CLIP)
  // ---------------------------------------------------------------------------
  const vitrinePositions: THREE.Vector3[] = [];

  config.certs.forEach((cert, idx) => {
    const angle = vitrineAngles[idx];
    const vx = Math.sin(angle) * vitrineR;
    const vz = -Math.cos(angle) * vitrineR;
    vitrinePositions.push(new THREE.Vector3(vx, 0.96, vz));

    const certMat = mats.getCertPlaqueMat(
      cert.id,
      cert.title,
      cert.issuer,
      cert.date,
      cert.accent,
    );
    const easel = buildCertificateVitrineEasel(
      cert,
      certMat,
      oMats,
      textures,
      animatedNodes,
      config.seed + idx * 1.7,
    );
    easel.position.set(vx, 0, vz);
    easel.rotation.y = -angle;
    root.add(easel);
  });

  // Curved Braided Brass Guard Chains linking the 3 Vitrine Pedestals cleanly inside the basin
  for (let ci = 0; ci < 2; ci++) {
    const pA = vitrinePositions[ci];
    const pB = vitrinePositions[ci + 1];
    const pMid = new THREE.Vector3()
      .addVectors(pA, pB)
      .multiplyScalar(0.5)
      .add(new THREE.Vector3(0, -0.22, 0));
    const chain = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([pA, pMid, pB]), 20, 0.015, 10, false),
      oMats.clockworkBrassMat,
    );
    root.add(chain);
  }

  // ---------------------------------------------------------------------------
  // 4. PROMENADE DETAILS: SCULPTED BENCHES, FLUTED PLANTER URNS & BOLLARDS (r <= 4.40m)
  // ---------------------------------------------------------------------------
  for (const [bx, bz, bYaw] of [
    [-3.69, -1.48, 1.18],
    [3.69, -1.48, -1.18],
  ]) {
    root.add(buildDetailedMuseumBench(bx, 0.322, bz, bYaw, oMats));
  }

  // Flanking 32-Segment Turned Basalt & Travertine Planter Urns + Zero-Clipping Botanical Shrubs
  for (const [idx, px, pz] of [
    [0, -3.79, 1.39],
    [1, 3.79, 1.39],
  ] as Array<[number, number, number]>) {
    const urn = new THREE.Group();
    urn.position.set(px, 0.322, pz);

    // Sculpted 32-segment Lathe urn body (stepped foot -> fluted basalt belly -> overhanging bullnose rim)
    const urnFoot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.31, 0.055, 32),
      oMats.travertineMat,
    );
    urnFoot.position.y = 0.0275;
    urnFoot.receiveShadow = true;

    const urnBrassPlinth = new THREE.Mesh(
      new THREE.TorusGeometry(0.275, 0.012, 10, 32),
      oMats.clockworkBrassMat,
    );
    urnBrassPlinth.rotation.x = Math.PI / 2;
    urnBrassPlinth.position.y = 0.058;

    const urnBasaltProfile = [
      new THREE.Vector2(0.0, 0.055),
      new THREE.Vector2(0.27, 0.055),
      new THREE.Vector2(0.29, 0.12),
      new THREE.Vector2(0.355, 0.24),
      new THREE.Vector2(0.34, 0.34),
      new THREE.Vector2(0.30, 0.34),
      new THREE.Vector2(0.29, 0.26),
      new THREE.Vector2(0.0, 0.26),
    ];
    const urnBody = new THREE.Mesh(
      new THREE.LatheGeometry(urnBasaltProfile, 32),
      oMats.darkBasaltMat,
    );
    urnBody.castShadow = true;
    urnBody.receiveShadow = true;

    const urnBellyBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.354, 0.011, 10, 32),
      oMats.antiqueBronzeMat,
    );
    urnBellyBand.rotation.x = Math.PI / 2;
    urnBellyBand.position.y = 0.24;

    for (let rIdx = 0; rIdx < 4; rIdx++) {
      const ra = (rIdx / 4) * Math.PI * 2;
      const boss = new THREE.Mesh(
        new THREE.CylinderGeometry(0.028, 0.032, 0.018, 12),
        oMats.clockworkBrassMat,
      );
      boss.rotation.z = Math.PI / 2;
      boss.rotation.y = -ra;
      boss.position.set(Math.cos(ra) * 0.354, 0.24, Math.sin(ra) * 0.354);

      // Hanging turned brass loop handle below each rosette boss
      const ringHandle = new THREE.Mesh(
        new THREE.TorusGeometry(0.034, 0.0065, 8, 20),
        oMats.clockworkBrassMat,
      );
      ringHandle.rotation.y = -ra + Math.PI / 2;
      ringHandle.position.set(Math.cos(ra) * 0.362, 0.205, Math.sin(ra) * 0.362);
      urn.add(boss, ringHandle);
    }

    // 8 sculpted vertical basalt belly ribs flanking the urn body
    for (let fi = 0; fi < 8; fi++) {
      const fa = (fi / 8) * Math.PI * 2 + Math.PI / 8;
      const ribCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(fa) * 0.285, 0.068, Math.sin(fa) * 0.285),
        new THREE.Vector3(Math.cos(fa) * 0.348, 0.195, Math.sin(fa) * 0.348),
        new THREE.Vector3(Math.cos(fa) * 0.344, 0.320, Math.sin(fa) * 0.344),
      ]);
      urn.add(
        new THREE.Mesh(new THREE.TubeGeometry(ribCurve, 10, 0.011, 8, false), oMats.antiqueBronzeMat),
      );
    }

    const urnRimProfile = [
      new THREE.Vector2(0.30, 0.335),
      new THREE.Vector2(0.355, 0.335),
      new THREE.Vector2(0.388, 0.365),
      new THREE.Vector2(0.382, 0.398),
      new THREE.Vector2(0.335, 0.402),
      new THREE.Vector2(0.295, 0.372),
      new THREE.Vector2(0.295, 0.335),
    ];
    const urnRim = new THREE.Mesh(
      new THREE.LatheGeometry(urnRimProfile, 32),
      oMats.travertineMat,
    );
    urnRim.castShadow = true;
    urnRim.receiveShadow = true;

    const soil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.295, 0.295, 0.06, 24),
      botMats.soilMulchMat,
    );
    soil.position.y = 0.335;

    // Small, neatly nestled pebbles strictly inside r <= 0.22 (never touching or clipping the rim!)
    for (let rk = 0; rk < 7; rk++) {
      const ra = (rk / 7) * Math.PI * 2 + idx * 0.6;
      const rr = 0.13 + (rk % 3) * 0.035;
      const pebble = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.026 + (rk % 2) * 0.008, 1),
        botMats.mossStoneMat,
      );
      pebble.position.set(Math.cos(ra) * rr, 0.372, Math.sin(ra) * rr);
      pebble.scale.set(1.25, 0.52, 1.05);
      pebble.rotation.y = ra;
      urn.add(pebble);
    }

    urn.add(urnFoot, urnBrassPlinth, urnBody, urnBellyBand, urnRim, soil);
    addGroundedLeafyShrub(urn, 0, 0.365, 0, 0.72, botMats, config.seed + idx * 41, {
      withMulchMound: true,
      withRocks: false,
      flowerKind: idx === 0 ? 'hibiscus' : 'marigold',
      flowerCount: 9,
      cardCount: 28,
    });
    root.add(urn);
  }

  // 6 Ultra-Detailed Brass & Obsidian Uplight Bollards cleanly spaced on promenade deck (r = 3.84m)
  for (const ua of [-2.72, 2.72, -0.92, 0.92, -0.42, 0.42]) {
    const ux = Math.sin(ua) * 3.84;
    const uz = Math.cos(ua) * 3.84;
    root.add(buildDetailedPerimeterBollard(ux, 0.322, uz, oMats));
  }

  attachVirtualBeaconLight(root, 0, 4.6, 0, {
    color: new THREE.Color(config.primaryAccentHex).getHex(),
    distance: 11,
    decay: 1.6,
    intensityScale: 0.52,
    warmFlicker: false,
  });

  return { group: root, animatedNodes };
}
