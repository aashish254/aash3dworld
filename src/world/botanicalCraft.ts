import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { ProceduralTextureSet } from './proceduralTextures';

const BOTANICAL_WIND_TIME = { value: 0 };
const BOTANICAL_WIND_STRENGTH = { value: 0.65 };

export function updateBotanicalCraftTime(elapsed: number, windSpeed = 1.0): void {
  BOTANICAL_WIND_TIME.value = elapsed;
  BOTANICAL_WIND_STRENGTH.value = THREE.MathUtils.clamp(0.4 + windSpeed * 0.28, 0.3, 1.45);
}

/**
 * Synchronized macro-crown wind sway shader for outer woody twigs/branches in tree-local space.
 * Lower trunk & primary crotch (y <= 1.9m) remain locked for solid BVH collision alignment.
 */
function applyTreeBranchWindShader(mat: THREE.MeshStandardMaterial, cacheKey: string): void {
  mat.customProgramCacheKey = () => cacheKey;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uBotWindTime = BOTANICAL_WIND_TIME;
    shader.uniforms.uBotWindStr = BOTANICAL_WIND_STRENGTH;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uBotWindTime;
uniform float uBotWindStr;`,
      )
      .replace(
        '#include <project_vertex>',
        `vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
  mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
#endif
float crownFlex = smoothstep(1.90, 5.15, mvPosition.y);
float macroPhase = mvPosition.x * 0.48 + mvPosition.z * 0.56;
mvPosition.x += sin(uBotWindTime * 1.18 + macroPhase) * 0.058 * uBotWindStr * crownFlex;
mvPosition.z += cos(uBotWindTime * 0.94 + macroPhase * 1.12) * 0.046 * uBotWindStr * crownFlex;
mvPosition.y += sin(uBotWindTime * 1.65 + macroPhase * 0.8) * 0.012 * uBotWindStr * crownFlex;
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,
      );
  };
}

/**
 * Synchronized wind + petiole-anchored leaf flutter shader for InstancedMesh tree sprays.
 * uv.y == 0 (woody twig junction) stays 100% locked onto the twig while leaf tips flutter,
 * and mvPosition applies the EXACT same macro crown sway as the outer twigs.
 */
function applyTreeFoliageWindShader(mat: THREE.MeshStandardMaterial, cacheKey: string): void {
  mat.customProgramCacheKey = () => cacheKey;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uBotWindTime = BOTANICAL_WIND_TIME;
    shader.uniforms.uBotWindStr = BOTANICAL_WIND_STRENGTH;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uBotWindTime;
uniform float uBotWindStr;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vec4 bAnchor = vec4(0.0, 0.0, 0.0, 1.0);
#ifdef USE_INSTANCING
  bAnchor = instanceMatrix * bAnchor;
#endif
float tipFlutter = smoothstep(0.04, 0.96, uv.y);
float leafPhase = bAnchor.x * 2.35 + bAnchor.y * 1.75 + bAnchor.z * 2.65;
float flutterWave = sin(uBotWindTime * 3.1 + leafPhase) * 0.026 + sin(uBotWindTime * 5.2 + leafPhase * 1.9) * 0.011;
transformed.z += flutterWave * uBotWindStr * tipFlutter;
transformed.x += cos(uBotWindTime * 2.4 + leafPhase * 1.3) * 0.018 * uBotWindStr * tipFlutter;`,
      )
      .replace(
        '#include <project_vertex>',
        `vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
  mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
#endif
float crownFlex = smoothstep(1.90, 5.15, mvPosition.y);
float macroPhase = mvPosition.x * 0.48 + mvPosition.z * 0.56;
mvPosition.x += sin(uBotWindTime * 1.18 + macroPhase) * 0.058 * uBotWindStr * crownFlex;
mvPosition.z += cos(uBotWindTime * 0.94 + macroPhase * 1.12) * 0.046 * uBotWindStr * crownFlex;
mvPosition.y += sin(uBotWindTime * 1.65 + macroPhase * 0.8) * 0.012 * uBotWindStr * crownFlex;
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,
      );
  };
}

/**
 * Graceful parabolic breeze wave for palm fronds & arched ferns (anchored at uv.y == 0).
 */
function applyFrondWindShader(
  mat: THREE.MeshStandardMaterial,
  cacheKey: string,
  swayAmp = 0.095,
  speed = 1.65,
): void {
  mat.customProgramCacheKey = () => cacheKey;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uBotWindTime = BOTANICAL_WIND_TIME;
    shader.uniforms.uBotWindStr = BOTANICAL_WIND_STRENGTH;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uBotWindTime;
uniform float uBotWindStr;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
float tipMask = smoothstep(0.05, 0.96, uv.y);
float fPhase = position.x * 1.7 + position.z * 1.9 + position.y * 0.9;
transformed.y += sin(uBotWindTime * ${speed.toFixed(2)} + fPhase) * ${swayAmp.toFixed(4)} * uBotWindStr * tipMask;
transformed.x += cos(uBotWindTime * ${(speed * 0.82).toFixed(2)} + fPhase * 1.25) * ${(swayAmp * 0.65).toFixed(4)} * uBotWindStr * tipMask;`,
      );
  };
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Headless-safe canvas factory so worldLogic.test.ts runs cleanly under Node without DOM.
 */
export function makeHeadlessSafeCanvas(
  w: number,
  h: number,
): [HTMLCanvasElement, CanvasRenderingContext2D] {
  if (typeof document === 'undefined') {
    const noop = () => {};
    let lazyData: { data: Uint8ClampedArray } | null = null;
    const getLazyData = () => {
      if (!lazyData) lazyData = { data: new Uint8ClampedArray(w * h * 4) };
      return lazyData;
    };
    const fakeGrad = { addColorStop: noop };
    const fakeCtx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: 'butt',
      lineJoin: 'miter',
      globalAlpha: 1,
      shadowColor: 'transparent',
      shadowBlur: 0,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
      font: '',
      textAlign: 'left',
      textBaseline: 'alphabetic',
      fillRect: noop,
      clearRect: noop,
      strokeRect: noop,
      fillText: noop,
      strokeText: noop,
      measureText: (txt: string) => ({ width: txt.length * 14 }),
      setLineDash: noop,
      beginPath: noop,
      arc: noop,
      ellipse: noop,
      moveTo: noop,
      lineTo: noop,
      quadraticCurveTo: noop,
      bezierCurveTo: noop,
      closePath: noop,
      clip: noop,
      fill: noop,
      stroke: noop,
      save: noop,
      restore: noop,
      translate: noop,
      rotate: noop,
      scale: noop,
      createLinearGradient: () => fakeGrad,
      createRadialGradient: () => fakeGrad,
      getImageData: getLazyData,
      createImageData: getLazyData,
      putImageData: noop,
    } as unknown as CanvasRenderingContext2D;
    return [
      { width: w, height: h, getContext: () => fakeCtx } as unknown as HTMLCanvasElement,
      fakeCtx,
    ];
  }
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })!];
}

/**
 * Photorealistic branch-attached Crimson Japanese Maple shoot spray (512x512).
 * Forked mahogany woody twig starts cleanly at bottom-center (256, 512 -> uv.y = 0)
 * and splits into lateral twiglets + slender petioles feeding 38 serrated 5-lobed
 * maple leaves—zero disconnected puffs and zero bare needle lines sticking past margins.
 */
export function createBranchAttachedMapleSprayTexture(): THREE.CanvasTexture {
  return getCachedTexture('botanical-maple-branch-spray-v4', () => {
    const [c, ctx] = makeHeadlessSafeCanvas(512, 512);
    const rand = mulberry32(9417);
    ctx.clearRect(0, 0, 512, 512);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const twigPaths: Array<{
      x0: number;
      y0: number;
      cx: number;
      cy: number;
      x1: number;
      y1: number;
      w0: number;
      w1: number;
    }> = [
      // Central woody shoot stem rising from bottom-center (256, 512)
      { x0: 256, y0: 512, cx: 249, cy: 360, x1: 255, y1: 158, w0: 11.5, w1: 4.5 },
      // Lower-left & lower-right forked twiglets
      { x0: 253, y0: 448, cx: 192, cy: 392, x1: 122, y1: 325, w0: 7.2, w1: 3.0 },
      { x0: 254, y0: 432, cx: 318, cy: 382, x1: 392, y1: 312, w0: 7.2, w1: 3.0 },
      // Mid forked twiglets
      { x0: 251, y0: 342, cx: 184, cy: 282, x1: 132, y1: 215, w0: 6.2, w1: 2.6 },
      { x0: 253, y0: 326, cx: 324, cy: 272, x1: 382, y1: 204, w0: 6.2, w1: 2.6 },
      // Upper forked terminal twiglets
      { x0: 253, y0: 238, cx: 212, cy: 184, x1: 182, y1: 134, w0: 5.0, w1: 2.2 },
      { x0: 254, y0: 224, cx: 298, cy: 176, x1: 332, y1: 128, w0: 5.0, w1: 2.2 },
    ];

    const evalQuad = (
      x0: number,
      y0: number,
      cx: number,
      cy: number,
      x1: number,
      y1: number,
      t: number,
    ): [number, number] => {
      const mt = 1 - t;
      return [
        mt * mt * x0 + 2 * mt * t * cx + t * t * x1,
        mt * mt * y0 + 2 * mt * t * cy + t * t * y1,
      ];
    };

    // Paint tapered woody twig spine & forks with natural bark highlight
    for (const tw of twigPaths) {
      const steps = 10;
      for (let s = 0; s < steps; s++) {
        const t0 = s / steps;
        const t1 = (s + 1) / steps;
        const [ax, ay] = evalQuad(tw.x0, tw.y0, tw.cx, tw.cy, tw.x1, tw.y1, t0);
        const [bx, by] = evalQuad(tw.x0, tw.y0, tw.cx, tw.cy, tw.x1, tw.y1, t1);
        const lw = THREE.MathUtils.lerp(tw.w0, tw.w1, (t0 + t1) * 0.5);
        ctx.strokeStyle = '#3b211a';
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(138, 76, 60, 0.45)';
        ctx.lineWidth = Math.max(1.0, lw * 0.32);
        ctx.beginPath();
        ctx.moveTo(ax - lw * 0.14, ay);
        ctx.lineTo(bx - lw * 0.14, by);
        ctx.stroke();
      }
    }

    const paintMapleLeafOnPetiole = (
      twigX: number,
      twigY: number,
      petioleAngle: number,
      petioleLen: number,
      leafAngle: number,
      size: number,
      layer: 0 | 1 | 2,
    ) => {
      const lx = twigX + Math.sin(petioleAngle) * petioleLen;
      const ly = twigY - Math.cos(petioleAngle) * petioleLen;

      // Curved reddish-mahogany petiole physically connecting twig node to leaf base
      ctx.strokeStyle = layer === 0 ? '#4d1a19' : '#6e231f';
      ctx.lineWidth = layer === 0 ? 2.6 : 2.2;
      ctx.beginPath();
      ctx.moveTo(twigX, twigY);
      ctx.quadraticCurveTo(
        (twigX + lx) * 0.5 + (rand() - 0.5) * 8,
        (twigY + ly) * 0.5 + 4,
        lx,
        ly,
      );
      ctx.stroke();

      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(leafAngle);

      if (layer > 0) {
        ctx.shadowColor = 'rgba(28, 4, 6, 0.36)';
        ctx.shadowBlur = 7;
        ctx.shadowOffsetX = 1.5;
        ctx.shadowOffsetY = 2.5;
      }

      const grad = ctx.createLinearGradient(-size * 0.35, 0, size * 0.4, -size * 1.15);
      if (layer === 0) {
        grad.addColorStop(0, '#45090b');
        grad.addColorStop(0.55, '#671012');
        grad.addColorStop(1, '#851817');
      } else if (layer === 1) {
        grad.addColorStop(0, '#781213');
        grad.addColorStop(0.5, '#a31c19');
        grad.addColorStop(1, '#c52c1d');
      } else {
        const amberTip = rand() > 0.45;
        grad.addColorStop(0, '#9c1b18');
        grad.addColorStop(0.55, '#ce351d');
        grad.addColorStop(1, amberTip ? '#ea6728' : '#de4822');
      }
      ctx.fillStyle = grad;

      // Sculpted 5-lobed serrated Japanese Maple palmate blade (base notch at (0,0))
      const w = size * 0.56;
      const h = size;
      const asym = (rand() - 0.5) * 0.08;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      // Right basal lobe
      ctx.quadraticCurveTo(w * 0.36, h * 0.14, w * 0.72, h * 0.08);
      ctx.quadraticCurveTo(w * 0.52, -h * 0.08, w * 0.36, -h * 0.16);
      // Right sweeping lateral lobe (with subtle serration)
      ctx.quadraticCurveTo(w * 0.78, -h * (0.28 + asym), w * 1.12, -h * 0.52);
      ctx.quadraticCurveTo(w * 0.82, -h * 0.54, w * 0.62, -h * 0.50);
      ctx.quadraticCurveTo(w * 0.46, -h * 0.46, w * 0.34, -h * 0.44);
      // Central tall spear lobe
      ctx.quadraticCurveTo(w * 0.44, -h * 0.72, w * 0.18, -h * 0.90);
      ctx.lineTo(w * asym * 0.5, -h * 1.16);
      ctx.lineTo(-w * 0.18, -h * 0.90);
      ctx.quadraticCurveTo(-w * 0.44, -h * 0.72, -w * 0.34, -h * 0.44);
      // Left sweeping lateral lobe
      ctx.quadraticCurveTo(-w * 0.46, -h * 0.46, -w * 0.62, -h * 0.50);
      ctx.quadraticCurveTo(-w * 0.82, -h * 0.54, -w * 1.12, -h * (0.52 - asym));
      ctx.quadraticCurveTo(-w * 0.78, -h * 0.28, -w * 0.36, -h * 0.16);
      // Left basal lobe
      ctx.quadraticCurveTo(-w * 0.52, -h * 0.08, -w * 0.72, h * 0.08);
      ctx.quadraticCurveTo(-w * 0.36, h * 0.14, 0, 0);
      ctx.closePath();
      ctx.fill();

      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;

      // Delicate radiating palmate veins from petiole junction into every lobe
      const veinAlpha = layer === 0 ? 0.16 : layer === 1 ? 0.24 : 0.34;
      ctx.strokeStyle = `rgba(255, 210, 175, ${veinAlpha})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(0, -1);
      ctx.lineTo(0, -h * 1.04);
      ctx.moveTo(0, -h * 0.08);
      ctx.lineTo(w * 0.94, -h * 0.47);
      ctx.moveTo(0, -h * 0.08);
      ctx.lineTo(-w * 0.94, -h * 0.47);
      ctx.moveTo(0, -h * 0.02);
      ctx.lineTo(w * 0.58, h * 0.06);
      ctx.moveTo(0, -h * 0.02);
      ctx.lineTo(-w * 0.58, h * 0.06);
      ctx.stroke();

      ctx.restore();
    };

    // Place 40 leaves strictly anchored to nodes along our 7 woody twig paths
    interface TwigLeafSpec {
      twIdx: number;
      t: number;
      pAng: number;
      pLen: number;
      lAng: number;
      sz: number;
      layer: 0 | 1 | 2;
    }
    const specs: TwigLeafSpec[] = [];
    for (let twIdx = 0; twIdx < twigPaths.length; twIdx++) {
      const countOnTwig = twIdx === 0 ? 10 : 5;
      for (let k = 0; k < countOnTwig; k++) {
        const t = THREE.MathUtils.lerp(twIdx === 0 ? 0.18 : 0.25, 0.98, k / Math.max(1, countOnTwig - 1));
        const side = k % 2 === 0 ? -1 : 1;
        const baseTilt =
          twIdx === 0
            ? side * (0.45 + rand() * 0.55)
            : (twIdx % 2 === 1 ? -0.58 : 0.58) + side * (0.35 + rand() * 0.42);
        const layer: 0 | 1 | 2 = k < 2 && twIdx === 0 ? 0 : (k + twIdx) % 3 === 0 ? 0 : (k + twIdx) % 2 === 0 ? 1 : 2;
        specs.push({
          twIdx,
          t,
          pAng: baseTilt,
          pLen: 18 + rand() * 24,
          lAng: baseTilt + (rand() - 0.5) * 0.35,
          sz: (layer === 0 ? 64 : layer === 1 ? 68 : 58) + rand() * 24,
          layer,
        });
      }
    }
    // Crown tip rosette at central twig apex
    specs.push(
      { twIdx: 0, t: 0.99, pAng: -0.25, pLen: 20, lAng: -0.28, sz: 72, layer: 2 },
      { twIdx: 0, t: 0.99, pAng: 0.25, pLen: 20, lAng: 0.28, sz: 70, layer: 2 },
      { twIdx: 0, t: 0.99, pAng: 0.0, pLen: 26, lAng: 0.03, sz: 74, layer: 2 },
    );

    // Draw back-to-front by occlusion layer (0 -> 1 -> 2)
    specs.sort((a, b) => a.layer - b.layer);
    for (const sp of specs) {
      const tw = twigPaths[sp.twIdx];
      const [tx, ty] = evalQuad(tw.x0, tw.y0, tw.cx, tw.cy, tw.x1, tw.y1, sp.t);
      paintMapleLeafOnPetiole(tx, ty, sp.pAng, sp.pLen, sp.lAng, sp.sz, sp.layer);
    }

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });
}

/**
 * Photorealistic branch-attached Emerald Peepal (Ficus religiosa) shoot spray (512x512).
 * Olive-umber woody twig starts at bottom-center (256, 512 -> uv.y = 0) and splits into
 * forked twiglets + curved petioles feeding glossy heart-shaped long-drip-tip Peepal leaves.
 */
export function createBranchAttachedPeepalSprayTexture(): THREE.CanvasTexture {
  return getCachedTexture('botanical-peepal-branch-spray-v4', () => {
    const [c, ctx] = makeHeadlessSafeCanvas(512, 512);
    const rand = mulberry32(7253);
    ctx.clearRect(0, 0, 512, 512);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const twigPaths: Array<{
      x0: number;
      y0: number;
      cx: number;
      cy: number;
      x1: number;
      y1: number;
      w0: number;
      w1: number;
    }> = [
      { x0: 256, y0: 512, cx: 262, cy: 360, x1: 255, y1: 155, w0: 11.5, w1: 4.5 },
      { x0: 258, y0: 448, cx: 196, cy: 394, x1: 126, y1: 326, w0: 7.2, w1: 3.0 },
      { x0: 259, y0: 434, cx: 322, cy: 382, x1: 392, y1: 314, w0: 7.2, w1: 3.0 },
      { x0: 259, y0: 340, cx: 190, cy: 280, x1: 136, y1: 214, w0: 6.2, w1: 2.6 },
      { x0: 258, y0: 324, cx: 326, cy: 270, x1: 382, y1: 204, w0: 6.2, w1: 2.6 },
      { x0: 257, y0: 238, cx: 215, cy: 184, x1: 184, y1: 134, w0: 5.0, w1: 2.2 },
      { x0: 256, y0: 222, cx: 298, cy: 176, x1: 332, y1: 128, w0: 5.0, w1: 2.2 },
    ];

    const evalQuad = (
      x0: number,
      y0: number,
      cx: number,
      cy: number,
      x1: number,
      y1: number,
      t: number,
    ): [number, number] => {
      const mt = 1 - t;
      return [
        mt * mt * x0 + 2 * mt * t * cx + t * t * x1,
        mt * mt * y0 + 2 * mt * t * cy + t * t * y1,
      ];
    };

    for (const tw of twigPaths) {
      const steps = 10;
      for (let s = 0; s < steps; s++) {
        const t0 = s / steps;
        const t1 = (s + 1) / steps;
        const [ax, ay] = evalQuad(tw.x0, tw.y0, tw.cx, tw.cy, tw.x1, tw.y1, t0);
        const [bx, by] = evalQuad(tw.x0, tw.y0, tw.cx, tw.cy, tw.x1, tw.y1, t1);
        const lw = THREE.MathUtils.lerp(tw.w0, tw.w1, (t0 + t1) * 0.5);
        ctx.strokeStyle = '#4a3a28';
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(134, 146, 86, 0.38)';
        ctx.lineWidth = Math.max(1.0, lw * 0.3);
        ctx.beginPath();
        ctx.moveTo(ax + lw * 0.14, ay);
        ctx.lineTo(bx + lw * 0.14, by);
        ctx.stroke();
      }
    }

    const paintPeepalLeafOnPetiole = (
      twigX: number,
      twigY: number,
      petioleAngle: number,
      petioleLen: number,
      leafAngle: number,
      size: number,
      layer: 0 | 1 | 2,
    ) => {
      const lx = twigX + Math.sin(petioleAngle) * petioleLen;
      const ly = twigY - Math.cos(petioleAngle) * petioleLen;

      ctx.strokeStyle = layer === 0 ? '#3e4f22' : '#5e732c';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(twigX, twigY);
      ctx.quadraticCurveTo((twigX + lx) * 0.5 + (rand() - 0.5) * 7, (twigY + ly) * 0.5 + 3, lx, ly);
      ctx.stroke();

      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(leafAngle);

      if (layer > 0) {
        ctx.shadowColor = 'rgba(8, 24, 6, 0.34)';
        ctx.shadowBlur = 6;
        ctx.shadowOffsetX = 1.5;
        ctx.shadowOffsetY = 2.5;
      }

      const grad = ctx.createLinearGradient(-size * 0.3, 0, size * 0.35, -size * 1.12);
      if (layer === 0) {
        grad.addColorStop(0, '#183815');
        grad.addColorStop(0.55, '#28541e');
        grad.addColorStop(1, '#397027');
      } else if (layer === 1) {
        grad.addColorStop(0, '#2c6122');
        grad.addColorStop(0.55, '#43832e');
        grad.addColorStop(1, '#5ca039');
      } else {
        grad.addColorStop(0, '#3e7d29');
        grad.addColorStop(0.55, '#64a63a');
        grad.addColorStop(1, '#84c14a');
      }
      ctx.fillStyle = grad;

      // Iconic cordate heart-shaped Peepal blade tapering into slender acuminate drip-tip
      const w = size * 0.52;
      const h = size;
      const asym = (rand() - 0.5) * 0.08;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(w * 0.52, h * 0.14, w * 1.08, -h * 0.14, w * 0.94, -h * 0.48);
      ctx.bezierCurveTo(w * 0.80, -h * 0.72, w * 0.18, -h * 0.88, w * asym * 0.6, -h * 1.18);
      ctx.bezierCurveTo(-w * 0.18, -h * 0.88, -w * 0.80, -h * 0.72, -w * 0.94, -h * 0.48);
      ctx.bezierCurveTo(-w * 1.08, -h * 0.14, -w * 0.52, h * 0.14, 0, 0);
      ctx.closePath();
      ctx.fill();

      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;

      if (layer === 2) {
        const sheen = ctx.createRadialGradient(-w * 0.18, -h * 0.42, 2, 0, -h * 0.44, h * 0.45);
        sheen.addColorStop(0, 'rgba(224, 248, 160, 0.22)');
        sheen.addColorStop(1, 'rgba(224, 248, 160, 0)');
        ctx.fillStyle = sheen;
        ctx.fill();
      }

      const veinAlpha = layer === 0 ? 0.18 : layer === 1 ? 0.28 : 0.38;
      ctx.strokeStyle = `rgba(216, 242, 152, ${veinAlpha})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -1);
      ctx.lineTo(w * asym * 0.4, -h * 1.06);
      ctx.stroke();

      ctx.lineWidth = 0.95;
      for (let v = 1; v <= 5; v++) {
        const vt = v * 0.15;
        const vy = -h * vt;
        const vw = w * 0.72 * Math.sin(vt * Math.PI * 0.94);
        ctx.beginPath();
        ctx.moveTo(0, vy);
        ctx.quadraticCurveTo(vw * 0.5, vy - h * 0.08, vw, vy - h * 0.18);
        ctx.moveTo(0, vy);
        ctx.quadraticCurveTo(-vw * 0.5, vy - h * 0.08, -vw, vy - h * 0.18);
        ctx.stroke();
      }

      ctx.restore();
    };

    interface TwigLeafSpec {
      twIdx: number;
      t: number;
      pAng: number;
      pLen: number;
      lAng: number;
      sz: number;
      layer: 0 | 1 | 2;
    }
    const specs: TwigLeafSpec[] = [];
    for (let twIdx = 0; twIdx < twigPaths.length; twIdx++) {
      const countOnTwig = twIdx === 0 ? 10 : 5;
      for (let k = 0; k < countOnTwig; k++) {
        const t = THREE.MathUtils.lerp(twIdx === 0 ? 0.18 : 0.24, 0.98, k / Math.max(1, countOnTwig - 1));
        const side = k % 2 === 0 ? -1 : 1;
        const baseTilt =
          twIdx === 0
            ? side * (0.46 + rand() * 0.52)
            : (twIdx % 2 === 1 ? -0.58 : 0.58) + side * (0.34 + rand() * 0.42);
        const layer: 0 | 1 | 2 = k < 2 && twIdx === 0 ? 0 : (k + twIdx) % 3 === 0 ? 0 : (k + twIdx) % 2 === 0 ? 1 : 2;
        specs.push({
          twIdx,
          t,
          pAng: baseTilt,
          pLen: 18 + rand() * 24,
          lAng: baseTilt + (rand() - 0.5) * 0.32,
          sz: (layer === 0 ? 64 : layer === 1 ? 68 : 58) + rand() * 24,
          layer,
        });
      }
    }
    specs.push(
      { twIdx: 0, t: 0.99, pAng: -0.24, pLen: 20, lAng: -0.26, sz: 72, layer: 2 },
      { twIdx: 0, t: 0.99, pAng: 0.24, pLen: 20, lAng: 0.26, sz: 70, layer: 2 },
      { twIdx: 0, t: 0.99, pAng: 0.0, pLen: 26, lAng: 0.02, sz: 74, layer: 2 },
    );

    specs.sort((a, b) => a.layer - b.layer);
    for (const sp of specs) {
      const tw = twigPaths[sp.twIdx];
      const [tx, ty] = evalQuad(tw.x0, tw.y0, tw.cx, tw.cy, tw.x1, tw.y1, sp.t);
      paintPeepalLeafOnPetiole(tx, ty, sp.pAng, sp.pLen, sp.lAng, sp.sz, sp.layer);
    }

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });
}

/**
 * Borderless photorealistic botanical garden leaf-spray card (512x512) with 3 occlusion
 * depth layers, delicate organic curved twiglets, serrated/wavy natural leaf margins,
 * soft contact shadows (zero black cartoon outlines!), translucent midribs & lateral veins.
 */
export function createBorderlessLeafSprayTexture(): THREE.CanvasTexture {
  return getCachedTexture('botanical-borderless-leaf-spray-v3', () => {
    const [c, ctx] = makeHeadlessSafeCanvas(512, 512);
    const rand = mulberry32(6143);
    ctx.clearRect(0, 0, 512, 512);

    // Subtle branching woody twigs from bottom-center outward
    ctx.lineCap = 'round';
    const twigs: Array<[number, number, number, number, number]> = [
      [256, 508, 254, 128, 9],
      [256, 434, 136, 186, 6.5],
      [256, 418, 376, 180, 6.5],
      [254, 322, 162, 134, 5],
      [254, 312, 348, 128, 5],
      [186, 276, 122, 232, 3.8],
      [326, 266, 392, 224, 3.8],
    ];
    for (const [x0, y0, x1, y1, lw] of twigs) {
      ctx.strokeStyle = '#473321';
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(
        (x0 + x1) * 0.5 + (rand() - 0.5) * 24,
        (y0 + y1) * 0.5,
        x1,
        y1,
      );
      ctx.stroke();
    }

    const paintBotanicalLeaf = (
      lx: number,
      ly: number,
      angle: number,
      len: number,
      wid: number,
      layer: number,
      hueShift: number,
    ) => {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(angle);

      if (layer > 0) {
        ctx.shadowColor = 'rgba(10, 22, 7, 0.34)';
        ctx.shadowBlur = 6;
        ctx.shadowOffsetX = 1.5;
        ctx.shadowOffsetY = 2.5;
      }

      ctx.strokeStyle = layer === 0 ? '#2f3d1c' : '#4a5c28';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, 8);
      ctx.lineTo(0, -3);
      ctx.stroke();

      const g = ctx.createLinearGradient(-wid * 0.4, 0, wid * 0.5, -len);
      if (layer === 0) {
        g.addColorStop(0, '#193514');
        g.addColorStop(0.55, '#264d1d');
        g.addColorStop(1, '#366526');
      } else if (layer === 1) {
        g.addColorStop(0, hueShift > 0.5 ? '#28521b' : '#2e5920');
        g.addColorStop(0.55, hueShift > 0.5 ? '#3d7427' : '#467e2c');
        g.addColorStop(1, hueShift > 0.5 ? '#558e33' : '#5d9837');
      } else {
        g.addColorStop(0, '#3a6c23');
        g.addColorStop(0.5, hueShift > 0.5 ? '#589331' : '#639e38');
        g.addColorStop(1, hueShift > 0.5 ? '#7bb645' : '#85bf4c');
      }

      ctx.fillStyle = g;
      const asym = (rand() - 0.5) * 0.14;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(
        -wid * (0.85 + asym),
        -len * 0.22,
        -wid * (1.02 - asym),
        -len * 0.55,
        -wid * 0.44,
        -len * 0.82,
      );
      ctx.quadraticCurveTo(-wid * 0.18, -len * 0.94, 0, -len);
      ctx.quadraticCurveTo(wid * 0.2, -len * 0.93, wid * 0.46, -len * 0.81);
      ctx.bezierCurveTo(
        wid * (1.04 + asym),
        -len * 0.53,
        wid * (0.84 - asym),
        -len * 0.22,
        0,
        0,
      );
      ctx.closePath();
      ctx.fill();

      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;

      if (layer === 2) {
        const sheen = ctx.createRadialGradient(-wid * 0.22, -len * 0.48, 2, 0, -len * 0.5, len * 0.55);
        sheen.addColorStop(0, 'rgba(214, 245, 148, 0.22)');
        sheen.addColorStop(1, 'rgba(214, 245, 148, 0)');
        ctx.fillStyle = sheen;
        ctx.fill();
      }

      const veinAlpha = layer === 0 ? 0.18 : layer === 1 ? 0.3 : 0.4;
      ctx.strokeStyle = `rgba(196, 232, 134, ${veinAlpha})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -3);
      ctx.quadraticCurveTo(wid * asym * 0.4, -len * 0.5, 0, -len * 0.92);
      ctx.stroke();

      ctx.lineWidth = 0.95;
      ctx.strokeStyle = `rgba(196, 232, 134, ${veinAlpha * 0.72})`;
      for (let v = 1; v <= 5; v++) {
        const vt = v * 0.155;
        const vy = -len * vt;
        const vw = wid * 0.62 * Math.sin(vt * Math.PI * 0.92);
        ctx.beginPath();
        ctx.moveTo(0, vy);
        ctx.quadraticCurveTo(-vw * 0.45, vy - len * 0.05, -vw, vy - len * 0.13);
        ctx.moveTo(0, vy);
        ctx.quadraticCurveTo(vw * 0.45, vy - len * 0.05, vw, vy - len * 0.13);
        ctx.stroke();
      }

      ctx.restore();
    };

    for (let i = 0; i < 88; i++) {
      const layer = i < 26 ? 0 : i < 60 ? 1 : 2;
      const r =
        layer === 0
          ? 20 + rand() * 115
          : layer === 1
            ? 35 + rand() * 145
            : 45 + rand() * 155;
      const polar = -Math.PI / 2 + (rand() - 0.5) * Math.PI * 1.45;
      const lx = 256 + Math.cos(polar) * r * 1.04;
      const ly = 345 + Math.sin(polar) * r * 0.88 - layer * 14;
      const angle = ((lx - 256) / 185) * 0.92 + (rand() - 0.5) * 0.82;
      const len = (layer === 0 ? 52 : layer === 1 ? 58 : 48) + rand() * 34;
      const wid = len * (0.37 + rand() * 0.12);
      paintBotanicalLeaf(lx, ly, angle, len, wid, layer, rand());
    }

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });
}

/**
 * Photorealistic 5-petal cupped hibiscus blossom texture (256x256 alpha cutout)
 * with ruffled translucent crimson-magenta petals, deep velvety throat, and delicate veins.
 */
function createHibiscusBlossomTexture(): THREE.CanvasTexture {
  return getCachedTexture('botanical-hibiscus-blossom-v2', () => {
    const [c, ctx] = makeHeadlessSafeCanvas(256, 256);
    const rand = mulberry32(4189);
    ctx.clearRect(0, 0, 256, 256);

    const cx = 128;
    const cy = 128;

    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);

      ctx.shadowColor = 'rgba(55, 4, 22, 0.36)';
      ctx.shadowBlur = 7;

      const pGrad = ctx.createRadialGradient(0, -14, 6, 0, -64, 98);
      pGrad.addColorStop(0, '#5a0720');
      pGrad.addColorStop(0.24, '#9f1239');
      pGrad.addColorStop(0.62, '#db2459');
      pGrad.addColorStop(0.88, '#ec4876');
      pGrad.addColorStop(1, '#f88aa6');
      ctx.fillStyle = pGrad;

      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.bezierCurveTo(-24, -22, -56, -54, -44, -92);
      ctx.quadraticCurveTo(-26, -110, -10, -104);
      ctx.quadraticCurveTo(-2, -116, 12, -106);
      ctx.quadraticCurveTo(30, -112, 46, -90);
      ctx.bezierCurveTo(56, -52, 24, -22, 0, 2);
      ctx.closePath();
      ctx.fill();

      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;

      ctx.strokeStyle = 'rgba(255, 198, 214, 0.24)';
      ctx.lineWidth = 1.1;
      for (let v = -4; v <= 4; v++) {
        const vx = v * 9 + (rand() - 0.5) * 3;
        ctx.beginPath();
        ctx.moveTo(v * 2, -14);
        ctx.quadraticCurveTo(vx * 0.7, -56, vx * 1.1, -98);
        ctx.stroke();
      }
      ctx.restore();
    }

    const throat = ctx.createRadialGradient(cx, cy, 2, cx, cy, 24);
    throat.addColorStop(0, '#450516');
    throat.addColorStop(0.65, '#830e32');
    throat.addColorStop(1, 'rgba(131, 14, 50, 0)');
    ctx.fillStyle = throat;
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.fill();

    for (let st = 0; st < 12; st++) {
      const sa = (st / 12) * Math.PI * 2 + rand() * 0.25;
      const sr = 12 + rand() * 9;
      ctx.strokeStyle = 'rgba(248, 176, 194, 0.72)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(sa) * sr, cy + Math.sin(sa) * sr);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(sa) * sr, cy + Math.sin(sa) * sr, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });
}

/**
 * Photorealistic ruffled golden-orange marigold rosette texture (256x256 alpha cutout)
 * with concentric rings of scalloped florets replacing solid yellow blocks in planters.
 */
function createMarigoldRosetteTexture(): THREE.CanvasTexture {
  return getCachedTexture('botanical-marigold-rosette-v2', () => {
    const [c, ctx] = makeHeadlessSafeCanvas(256, 256);
    const rand = mulberry32(8321);
    ctx.clearRect(0, 0, 256, 256);

    const cx = 128;
    const cy = 128;
    const rings: Array<{ count: number; radius: number; len: number; wid: number; cols: string[] }> = [
      { count: 16, radius: 42, len: 64, wid: 26, cols: ['#c2410c', '#d97706', '#ea580c'] },
      { count: 14, radius: 28, len: 52, wid: 22, cols: ['#ea580c', '#f59e0b', '#d97706'] },
      { count: 12, radius: 16, len: 38, wid: 18, cols: ['#f59e0b', '#fbbf24', '#f97316'] },
      { count: 8, radius: 6, len: 24, wid: 13, cols: ['#fbbf24', '#fde047', '#f59e0b'] },
    ];

    for (let rIdx = 0; rIdx < rings.length; rIdx++) {
      const ring = rings[rIdx];
      for (let i = 0; i < ring.count; i++) {
        const a = (i / ring.count) * Math.PI * 2 + rIdx * 0.37 + (rand() - 0.5) * 0.14;
        ctx.save();
        ctx.translate(cx + Math.cos(a) * ring.radius, cy + Math.sin(a) * ring.radius);
        ctx.rotate(a + Math.PI / 2);
        ctx.shadowColor = 'rgba(72, 22, 4, 0.35)';
        ctx.shadowBlur = 4;

        const baseCol = ring.cols[i % ring.cols.length];
        ctx.fillStyle = baseCol;
        ctx.beginPath();
        ctx.moveTo(0, 4);
        ctx.quadraticCurveTo(-ring.wid, -ring.len * 0.45, -ring.wid * 0.65, -ring.len * 0.9);
        ctx.quadraticCurveTo(-ring.wid * 0.2, -ring.len * 1.05, 0, -ring.len * 0.88);
        ctx.quadraticCurveTo(ring.wid * 0.2, -ring.len * 1.05, ring.wid * 0.65, -ring.len * 0.9);
        ctx.quadraticCurveTo(ring.wid, -ring.len * 0.45, 0, 4);
        ctx.closePath();
        ctx.fill();

        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = 'rgba(255, 245, 175, 0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, -2);
        ctx.lineTo(0, -ring.len * 0.75);
        ctx.stroke();
        ctx.restore();
      }
    }

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });
}

export interface BotanicalMaterialBundle {
  soilMulchMat: THREE.MeshStandardMaterial;
  mossStoneMat: THREE.MeshStandardMaterial;
  barkMat: THREE.MeshStandardMaterial;
  twigWindBarkMat: THREE.MeshStandardMaterial;
  palmBarkMat: THREE.MeshStandardMaterial;
  palmCrownshaftMat: THREE.MeshStandardMaterial;
  coconutMat: THREE.MeshStandardMaterial;
  palmFrondMat: THREE.MeshStandardMaterial;
  fernMat: THREE.MeshStandardMaterial;
  leafSpraySunMat: THREE.MeshStandardMaterial;
  leafSprayDeepMat: THREE.MeshStandardMaterial;
  hibiscusMat: THREE.MeshStandardMaterial;
  marigoldMat: THREE.MeshStandardMaterial;
  stamenGoldMat: THREE.MeshStandardMaterial;
  stamenStemMat: THREE.MeshStandardMaterial;
  mapleSunMat: THREE.MeshStandardMaterial;
  mapleDeepMat: THREE.MeshStandardMaterial;
  peepalSunMat: THREE.MeshStandardMaterial;
  peepalDeepMat: THREE.MeshStandardMaterial;
  mapleBranchSprayMat: THREE.MeshStandardMaterial;
  peepalBranchSprayMat: THREE.MeshStandardMaterial;
  fallenMapleLeafMat: THREE.MeshStandardMaterial;
  fallenPeepalLeafMat: THREE.MeshStandardMaterial;
  grassBladeSunMat: THREE.MeshStandardMaterial;
  grassBladeDeepMat: THREE.MeshStandardMaterial;
}

export function getBotanicalMaterialBundle(
  textures: ProceduralTextureSet,
): BotanicalMaterialBundle {
  const soilMulchTex = getCachedTexture('botanical-soil-mulch-tex-v2', () => {
    const [c, ctx] = makeHeadlessSafeCanvas(512, 512);
    const rand = mulberry32(8837);
    ctx.fillStyle = '#38261a';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4800; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const pick = rand();
      ctx.fillStyle =
        pick < 0.42 ? '#23170e' : pick < 0.78 ? '#4c3523' : '#5e442d';
      ctx.fillRect(x, y, 2 + rand() * 4.5, 1.5 + rand() * 3.5);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 2);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  });

  const soilMulchMat = getCachedMaterial(textures, 'botanical-soil-mulch-mat', () =>
    new THREE.MeshStandardMaterial({
      map: soilMulchTex,
      bumpMap: soilMulchTex,
      bumpScale: 0.045,
      roughness: 0.94,
      metalness: 0.01,
    }),
  );

  const mossStoneMat = getCachedMaterial(textures, 'botanical-moss-stone-mat', () =>
    new THREE.MeshStandardMaterial({
      map: textures.rockMap,
      normalMap: textures.rockNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      color: 0x8f9a89,
      roughness: 0.9,
      metalness: 0.02,
    }),
  );

  const barkMat = getCachedMaterial(textures, 'botanical-bark-mat', () =>
    new THREE.MeshStandardMaterial({
      map: textures.barkMap,
      normalMap: textures.barkNormal,
      normalScale: new THREE.Vector2(1.05, 1.05),
      color: 0xffffff,
      roughness: 0.91,
    }),
  );

  const twigWindBarkMat = getCachedMaterial(textures, 'botanical-twig-wind-bark-mat-v2', () => {
    const mat = new THREE.MeshStandardMaterial({
      map: textures.barkMap,
      normalMap: textures.barkNormal,
      normalScale: new THREE.Vector2(0.95, 0.95),
      color: 0xffffff,
      roughness: 0.9,
    });
    applyTreeBranchWindShader(mat, 'botanical-twig-wind-bark-shader-v1');
    return mat;
  });

  const palmBarkMat = getCachedMaterial(textures, 'botanical-palm-bark-mat', () =>
    new THREE.MeshStandardMaterial({
      map: textures.barkMap,
      normalMap: textures.barkNormal,
      normalScale: new THREE.Vector2(0.95, 0.95),
      color: 0xc2b39f,
      roughness: 0.89,
    }),
  );

  const palmCrownshaftMat = getCachedMaterial(textures, 'botanical-palm-crownshaft-mat', () =>
    new THREE.MeshStandardMaterial({
      color: 0x587a38,
      roughness: 0.66,
    }),
  );

  const coconutMat = getCachedMaterial(textures, 'botanical-coconut-mat', () =>
    new THREE.MeshStandardMaterial({
      color: 0x523b1c,
      roughness: 0.82,
    }),
  );

  const palmFrondMat = getCachedMaterial(textures, 'botanical-palm-frond-mat-v2', () => {
    const mat = new THREE.MeshStandardMaterial({
      map: textures.palmFrondMap,
      alphaTest: 0.34,
      side: THREE.DoubleSide,
      color: 0xeaf4d8,
      roughness: 0.64,
      metalness: 0.01,
    });
    applyFrondWindShader(mat, 'botanical-palm-frond-wind-v1', 0.115, 1.55);
    return mat;
  });

  const fernMat = getCachedMaterial(textures, 'botanical-fern-mat', () =>
    new THREE.MeshStandardMaterial({
      map: textures.fernFrondMap,
      alphaTest: 0.36,
      side: THREE.DoubleSide,
      color: 0xdff2c8,
      roughness: 0.66,
      metalness: 0.01,
    }),
  );

  const leafSprayTex = createBorderlessLeafSprayTexture();
  const leafSpraySunMat = getCachedMaterial(textures, 'botanical-leaf-spray-sun-mat-v2', () => {
    const mat = new THREE.MeshStandardMaterial({
      map: leafSprayTex,
      alphaTest: 0.38,
      side: THREE.DoubleSide,
      color: 0xffffff,
      roughness: 0.56,
      metalness: 0.02,
    });
    applyFrondWindShader(mat, 'botanical-shrub-sun-wind-v1', 0.014, 2.35);
    return mat;
  });
  const leafSprayDeepMat = getCachedMaterial(textures, 'botanical-leaf-spray-deep-mat-v2', () => {
    const mat = new THREE.MeshStandardMaterial({
      map: leafSprayTex,
      alphaTest: 0.38,
      side: THREE.DoubleSide,
      color: 0x9ab88c,
      roughness: 0.7,
      metalness: 0.01,
    });
    applyFrondWindShader(mat, 'botanical-shrub-deep-wind-v1', 0.01, 2.15);
    return mat;
  });

  const hibiscusTex = createHibiscusBlossomTexture();
  const hibiscusMat = getCachedMaterial(textures, 'botanical-hibiscus-mat', () =>
    new THREE.MeshStandardMaterial({
      map: hibiscusTex,
      alphaTest: 0.36,
      side: THREE.DoubleSide,
      color: 0xffffff,
      roughness: 0.44,
      metalness: 0.02,
    }),
  );

  const marigoldTex = createMarigoldRosetteTexture();
  const marigoldMat = getCachedMaterial(textures, 'botanical-marigold-mat', () =>
    new THREE.MeshStandardMaterial({
      map: marigoldTex,
      alphaTest: 0.36,
      side: THREE.DoubleSide,
      color: 0xffffff,
      roughness: 0.52,
      metalness: 0.02,
    }),
  );

  const stamenGoldMat = getCachedMaterial(textures, 'botanical-stamen-gold-mat', () =>
    new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.42 }),
  );
  const stamenStemMat = getCachedMaterial(textures, 'botanical-stamen-stem-mat', () =>
    new THREE.MeshStandardMaterial({ color: 0xfbcfe8, roughness: 0.45 }),
  );

  const mapleBranchTex = createBranchAttachedMapleSprayTexture();
  const peepalBranchTex = createBranchAttachedPeepalSprayTexture();

  const mapleBranchSprayMat = getCachedMaterial(textures, 'botanical-maple-branch-spray-mat-v4', () => {
    const mat = new THREE.MeshStandardMaterial({
      map: mapleBranchTex,
      alphaTest: 0.36,
      side: THREE.DoubleSide,
      color: 0xffffff,
      roughness: 0.62,
      metalness: 0.02,
    });
    applyTreeFoliageWindShader(mat, 'botanical-maple-foliage-wind-v4');
    return mat;
  });

  const peepalBranchSprayMat = getCachedMaterial(textures, 'botanical-peepal-branch-spray-mat-v4', () => {
    const mat = new THREE.MeshStandardMaterial({
      map: peepalBranchTex,
      alphaTest: 0.36,
      side: THREE.DoubleSide,
      color: 0xffffff,
      roughness: 0.58,
      metalness: 0.02,
    });
    applyTreeFoliageWindShader(mat, 'botanical-peepal-foliage-wind-v4');
    return mat;
  });

  const mapleSunMat = getCachedMaterial(textures, 'botanical-maple-sun-mat', () =>
    new THREE.MeshStandardMaterial({
      map: mapleBranchTex,
      alphaTest: 0.38,
      side: THREE.DoubleSide,
      color: 0xf4c2ba,
      roughness: 0.66,
      metalness: 0.01,
    }),
  );
  const mapleDeepMat = getCachedMaterial(textures, 'botanical-maple-deep-mat', () =>
    new THREE.MeshStandardMaterial({
      map: mapleBranchTex,
      alphaTest: 0.38,
      side: THREE.DoubleSide,
      color: 0xb8706a,
      roughness: 0.76,
      metalness: 0.01,
    }),
  );

  const peepalSunMat = getCachedMaterial(textures, 'botanical-peepal-sun-mat', () =>
    new THREE.MeshStandardMaterial({
      map: peepalBranchTex,
      alphaTest: 0.38,
      side: THREE.DoubleSide,
      color: 0xe8f5d4,
      roughness: 0.64,
      metalness: 0.01,
    }),
  );
  const peepalDeepMat = getCachedMaterial(textures, 'botanical-peepal-deep-mat', () =>
    new THREE.MeshStandardMaterial({
      map: peepalBranchTex,
      alphaTest: 0.38,
      side: THREE.DoubleSide,
      color: 0xa6c292,
      roughness: 0.76,
      metalness: 0.01,
    }),
  );

  const fallenMapleLeafMat = getCachedMaterial(textures, 'botanical-fallen-maple-leaf-mat', () =>
    new THREE.MeshStandardMaterial({
      color: 0xb8281c,
      roughness: 0.72,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
  );

  const fallenPeepalLeafMat = getCachedMaterial(textures, 'botanical-fallen-peepal-leaf-mat', () =>
    new THREE.MeshStandardMaterial({
      color: 0x9aa434,
      roughness: 0.68,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
  );

  const grassBladeSunMat = getCachedMaterial(textures, 'botanical-grass-sun-mat-v2', () => {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x5c9630,
      roughness: 0.7,
      side: THREE.DoubleSide,
    });
    applyFrondWindShader(mat, 'botanical-grass-sun-wind-v1', 0.018, 2.6);
    return mat;
  });
  const grassBladeDeepMat = getCachedMaterial(textures, 'botanical-grass-deep-mat-v2', () => {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x3e6d22,
      roughness: 0.78,
      side: THREE.DoubleSide,
    });
    applyFrondWindShader(mat, 'botanical-grass-deep-wind-v1', 0.014, 2.4);
    return mat;
  });

  return {
    soilMulchMat,
    mossStoneMat,
    barkMat,
    twigWindBarkMat,
    palmBarkMat,
    palmCrownshaftMat,
    coconutMat,
    palmFrondMat,
    fernMat,
    leafSpraySunMat,
    leafSprayDeepMat,
    hibiscusMat,
    marigoldMat,
    stamenGoldMat,
    stamenStemMat,
    mapleSunMat,
    mapleDeepMat,
    peepalSunMat,
    peepalDeepMat,
    mapleBranchSprayMat,
    peepalBranchSprayMat,
    fallenMapleLeafMat,
    fallenPeepalLeafMat,
    grassBladeSunMat,
    grassBladeDeepMat,
  };
}

function stitchSeamNormals(
  geo: THREE.BufferGeometry,
  tubularSegs: number,
  radialSegs: number,
): void {
  const norm = geo.attributes.normal;
  if (!norm) return;
  const stride = radialSegs + 1;
  for (let i = 0; i <= tubularSegs; i++) {
    const a = i * stride;
    const b = a + radialSegs;
    const nx = norm.getX(a) + norm.getX(b);
    const ny = norm.getY(a) + norm.getY(b);
    const nz = norm.getZ(a) + norm.getZ(b);
    const len = Math.hypot(nx, ny, nz) || 1;
    norm.setXYZ(a, nx / len, ny / len, nz / len);
    norm.setXYZ(b, nx / len, ny / len, nz / len);
  }
  norm.needsUpdate = true;
}

/**
 * Builds a gently cupped curved 3D card geometry (retains standard position/normal/uv
 * so mergeStaticMeshesByMaterial merges across meshes cleanly).
 */
export function buildCuppedCardGeometry(
  w: number,
  h: number,
  cupDepth = 0.22,
  segX = 2,
  segY = 2,
): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(w, h, segX, segY);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const nx = px / (w * 0.5);
    const ny = py / (h * 0.5);
    const r2 = nx * nx * 0.55 + ny * ny * 0.55;
    pos.setZ(i, (1.0 - r2) * w * cupDepth);
  }
  g.computeVertexNormals();
  return g;
}

/**
 * Builds a flared-root furrowed bark trunk along a Catmull-Rom curve.
 */
export function buildFlaredTrunkGeometry(
  pts: Array<[number, number, number]>,
  rootAngles: ReadonlyArray<number>,
  rBase: number,
  rTop: number,
  tubularSegs = 18,
  radialSegs = 14,
  rootFlare = 0.95,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const P = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const rx = new THREE.Vector3();
  const rz = new THREE.Vector3();
  const N = new THREE.Vector3();
  const v = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, P);
    curve.getTangentAt(t, tan).normalize();
    rx.set(1, 0, 0).addScaledVector(tan, -tan.x);
    if (rx.lengthSq() < 1e-4) rx.set(0, 0, 1).addScaledVector(tan, -tan.z);
    rx.normalize();
    rz.crossVectors(rx, tan).normalize();

    const coreR = THREE.MathUtils.lerp(rBase, rTop, Math.pow(t, 0.72));
    const rootCollarW = Math.pow(Math.max(0, 1 - t / 0.42), 2.1) * rootFlare;

    for (let j = 0; j <= radialSegs; j++) {
      const ang = (j / radialSegs) * Math.PI * 2;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);

      let buttress = 0;
      for (let r = 0; r < rootAngles.length; r++) {
        const ra = rootAngles[r] + (1 - Math.min(1, t * 2.2)) * 0.05;
        const dAng = Math.atan2(Math.sin(ang - ra), Math.cos(ang - ra));
        buttress = Math.max(buttress, Math.exp(-dAng * dAng * 6.5));
      }
      const barkFlute =
        1.0 + 0.045 * Math.sin(ang * 4 + t * 5.0) + 0.025 * Math.cos(ang * 7 - t * 8.5);
      const finalR = coreR * barkFlute + rootCollarW * (0.032 + 0.105 * buttress);

      N.set(
        cos * rx.x + sin * rz.x,
        cos * rx.y + sin * rz.y,
        cos * rx.z + sin * rz.z,
      ).normalize();
      v.copy(P).addScaledVector(N, finalR);
      positions.push(v.x, v.y, v.z);
      normals.push(N.x, N.y, N.z);
      uvs.push(j / radialSegs, t * 2.5);
    }
  }

  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = (radialSegs + 1) * i + j;
      const b = (radialSegs + 1) * (i + 1) + j;
      const c = (radialSegs + 1) * (i + 1) + (j + 1);
      const d = (radialSegs + 1) * i + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const endTan = curve.getTangentAt(1).normalize();
  const apex = curve.getPointAt(1).addScaledVector(endTan, Math.max(0.015, rTop * 0.65));
  const apexIdx = positions.length / 3;
  positions.push(apex.x, apex.y, apex.z);
  normals.push(endTan.x, endTan.y, endTan.z);
  uvs.push(0.5, 2.65);
  const lastRing = (radialSegs + 1) * tubularSegs;
  for (let j = 0; j < radialSegs; j++) {
    indices.push(lastRing + j, apexIdx, lastRing + j + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  stitchSeamNormals(geo, tubularSegs, radialSegs);
  return geo;
}

/**
 * Builds a collar-swelled tapered curved limb/twig with closed tapered tip.
 */
export function buildTaperedBranchGeometry(
  pts: Array<[number, number, number]>,
  rStart: number,
  rEnd: number,
  tubularSegs = 9,
  radialSegs = 7,
  collarSwell = true,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const v = new THREE.Vector3();
  const prevTan = curve.getTangentAt(0).normalize();
  const refAxis =
    Math.abs(prevTan.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const nVec = new THREE.Vector3().crossVectors(prevTan, refAxis).normalize();
  const bVec = new THREE.Vector3().crossVectors(prevTan, nVec).normalize();
  const tan = new THREE.Vector3();
  const stepQuat = new THREE.Quaternion();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, P);
    if (i > 0) {
      curve.getTangentAt(t, tan).normalize();
      stepQuat.setFromUnitVectors(prevTan, tan);
      nVec.applyQuaternion(stepQuat).normalize();
      bVec.crossVectors(tan, nVec).normalize();
      prevTan.copy(tan);
    }
    const baseR = THREE.MathUtils.lerp(rStart, rEnd, Math.pow(t, 0.84));
    const swell = collarSwell && t < 0.18 ? 1.0 + 0.2 * Math.pow(1 - t / 0.18, 2) : 1.0;

    for (let j = 0; j <= radialSegs; j++) {
      const ang = (j / radialSegs) * Math.PI * 2;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      const burl = 1.0 + 0.05 * Math.sin(ang * 3 + t * 7.0) * (1 - t * 0.5);
      N.set(
        cos * nVec.x + sin * bVec.x,
        cos * nVec.y + sin * bVec.y,
        cos * nVec.z + sin * bVec.z,
      ).normalize();
      v.copy(P).addScaledVector(N, baseR * swell * burl);
      positions.push(v.x, v.y, v.z);
      normals.push(N.x, N.y, N.z);
      uvs.push(j / radialSegs, t * 2.0);
    }
  }

  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = (radialSegs + 1) * i + j;
      const b = (radialSegs + 1) * (i + 1) + j;
      const c = (radialSegs + 1) * (i + 1) + (j + 1);
      const d = (radialSegs + 1) * i + (j + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  const endTan = curve.getTangentAt(1).normalize();
  const apex = curve.getPointAt(1).addScaledVector(endTan, Math.max(0.01, rEnd * 1.4));
  const apexIdx = positions.length / 3;
  positions.push(apex.x, apex.y, apex.z);
  normals.push(endTan.x, endTan.y, endTan.z);
  uvs.push(0.5, 2.1);
  const lastRing = (radialSegs + 1) * tubularSegs;
  for (let j = 0; j < radialSegs; j++) {
    indices.push(lastRing + j, lastRing + j + 1, apexIdx);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  stitchSeamNormals(geo, tubularSegs, radialSegs);
  return geo;
}

/**
 * Builds a graceful curved ringed coconut/areca palm trunk with flared fibrous root collar
 * and distinct horizontal leaf-scar rings.
 */
function buildRingedPalmTrunkGeometry(
  height: number,
  leanX: number,
  leanZ: number,
): { geo: THREE.BufferGeometry; crownPos: THREE.Vector3 } {
  const pts: Array<[number, number, number]> = [
    [0, -0.18, 0],
    [leanX * 0.08, height * 0.22, leanZ * 0.08],
    [leanX * 0.36, height * 0.52, leanZ * 0.36],
    [leanX * 0.74, height * 0.78, leanZ * 0.74],
    [leanX, height, leanZ],
  ];
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const tubularSegs = 28;
  const radialSegs = 14;

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const P = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const rx = new THREE.Vector3();
  const rz = new THREE.Vector3();
  const N = new THREE.Vector3();
  const v = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, P);
    curve.getTangentAt(t, tan).normalize();
    rx.set(1, 0, 0).addScaledVector(tan, -tan.x);
    if (rx.lengthSq() < 1e-4) rx.set(0, 0, 1).addScaledVector(tan, -tan.z);
    rx.normalize();
    rz.crossVectors(rx, tan).normalize();

    const baseR = THREE.MathUtils.lerp(0.165, 0.082, Math.pow(t, 0.74));
    const flare = Math.pow(Math.max(0, 1 - t / 0.16), 2.0) * 0.085;
    // Distinct natural coconut palm leaf-scar annular rings
    const scarRing = t > 0.1 ? Math.sin(t * 22 * Math.PI * 2) * 0.0065 : 0;

    for (let j = 0; j <= radialSegs; j++) {
      const ang = (j / radialSegs) * Math.PI * 2;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      const finalR = baseR + flare + scarRing;
      N.set(
        cos * rx.x + sin * rz.x,
        cos * rx.y + sin * rz.y,
        cos * rx.z + sin * rz.z,
      ).normalize();
      v.copy(P).addScaledVector(N, finalR);
      positions.push(v.x, v.y, v.z);
      normals.push(N.x, N.y, N.z);
      uvs.push(j / radialSegs, t * 4.5);
    }
  }

  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = (radialSegs + 1) * i + j;
      const b = (radialSegs + 1) * (i + 1) + j;
      const c = (radialSegs + 1) * (i + 1) + (j + 1);
      const d = (radialSegs + 1) * i + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  stitchSeamNormals(geo, tubularSegs, radialSegs);

  return { geo, crownPos: curve.getPointAt(1) };
}

/**
 * Curved parabolic pinnate coconut palm frond blade with V-camber leaflet arch.
 * Aligns base (y=0) to tip (y=len) matching textures.palmFrondMap.
 */
function buildArchedPalmFrondGeometry(width: number, len: number, droop = 1.0): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(width, len, 4, 10);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const fx = pos.getX(i);
    const fy = pos.getY(i) + len * 0.5;
    const t = fy / len;
    const archY = Math.sin(t * Math.PI * 0.72) * (0.48 * len / 2.4) - t * t * (0.94 * droop * len / 2.4);
    const vCamber = -Math.abs(fx) * 0.16;
    const rollTwist = t * t * (fx > 0 ? 0.03 : -0.03);
    pos.setXYZ(i, fx, archY + vCamber + rollTwist, fy);
  }
  g.computeVertexNormals();
  return g;
}

/**
 * Arched trailing fern/ivy frond blade curving outward and gracefully drooping.
 */
function buildArchedFernFrondGeometry(width: number, len: number, droop = 0.28): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(width, len, 2, 6);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const fx = pos.getX(i);
    const fy = pos.getY(i) + len * 0.5;
    const t = fy / len;
    const archY = Math.sin(t * Math.PI * 0.68) * (len * 0.18) - t * t * droop * len;
    const camber = -Math.abs(fx) * 0.12;
    pos.setXYZ(i, fx, archY + camber, fy);
  }
  g.computeVertexNormals();
  return g;
}

/**
 * Adds a realistic 3D cupped hibiscus/ixora blossom using 2 crossed concave floral rosette
 * cards + projecting central staminal style & golden pollen anthers (zero flat hexagon discs!).
 */
export function addDetailedHibiscusBlossom(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  scale: number,
  mats: BotanicalMaterialBundle,
  seed: number,
): void {
  const rand = mulberry32(seed);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.set((rand() - 0.5) * 0.65 + 0.35, rand() * Math.PI * 2, (rand() - 0.5) * 0.45);
  g.userData.nonCollidable = true;

  // Two interlocking cupped floral rosette cards for true 3D bowl depth from any camera angle
  for (let layer = 0; layer < 2; layer++) {
    const sz = (layer === 0 ? 0.115 : 0.095) * scale;
    const cupGeo = buildCuppedCardGeometry(sz, sz, -0.26, 2, 2);
    const petalBowl = new THREE.Mesh(cupGeo, mats.hibiscusMat);
    petalBowl.rotation.x = -Math.PI / 2 + (layer === 0 ? 0.04 : 0.22);
    petalBowl.rotation.z = layer * 0.62 + rand() * 0.3;
    petalBowl.position.y = layer * 0.004 * scale;
    petalBowl.userData.nonCollidable = true;
    g.add(petalBowl);
  }

  // Projecting central hibiscus staminal column & golden pollen anthers
  const styleH = 0.042 * scale;
  const style = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0022 * scale, 0.0038 * scale, styleH, 6),
    mats.stamenStemMat,
  );
  style.position.y = styleH * 0.5;
  style.userData.nonCollidable = true;
  g.add(style);

  for (let a = 0; a < 4; a++) {
    const ang = (a / 4) * Math.PI * 2 + rand() * 0.5;
    const anther = new THREE.Mesh(
      new THREE.SphereGeometry(0.0046 * scale, 5, 5),
      mats.stamenGoldMat,
    );
    anther.position.set(
      Math.cos(ang) * 0.0075 * scale,
      styleH * (0.86 + a * 0.04),
      Math.sin(ang) * 0.0075 * scale,
    );
    anther.userData.nonCollidable = true;
    g.add(anther);
  }

  parent.add(g);
}

/**
 * Adds a plush layered 3D golden-amber marigold flower rosette made of 3 interlocking cupped
 * floral discs (zero blocky yellow dodecahedrons).
 */
export function addDetailedMarigoldBlossom(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  scale: number,
  mats: BotanicalMaterialBundle,
  seed: number,
): void {
  const rand = mulberry32(seed);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.set((rand() - 0.5) * 0.5, rand() * Math.PI * 2, (rand() - 0.5) * 0.5);
  g.userData.nonCollidable = true;

  const tilts: Array<[number, number, number]> = [
    [-Math.PI / 2, 0, 0],
    [-Math.PI / 2 + 0.62, 0.9, 0.35],
    [-Math.PI / 2 - 0.58, -0.8, -0.3],
  ];
  tilts.forEach(([rx, ry, rz], idx) => {
    const sz = (0.145 - idx * 0.014) * scale;
    const disc = new THREE.Mesh(
      buildCuppedCardGeometry(sz, sz, 0.22, 2, 2),
      mats.marigoldMat,
    );
    disc.rotation.set(rx, ry, rz);
    disc.position.y = idx * 0.006 * scale;
    disc.userData.nonCollidable = true;
    g.add(disc);
  });

  parent.add(g);
}

export function toCleanNonIndexed(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = geo.index ? geo.toNonIndexed() : geo;
  if (!out.getAttribute('normal')) out.computeVertexNormals();
  if (!out.getAttribute('uv')) {
    const count = out.getAttribute('position').count;
    out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  for (const attrName of Object.keys(out.attributes)) {
    if (attrName !== 'position' && attrName !== 'normal' && attrName !== 'uv') {
      out.deleteAttribute(attrName);
    }
  }
  return out;
}

/**
 * Builds a single base-pivoted, gently arched & V-cupped foliage card where (0, 0, 0)
 * corresponds strictly to uv.y = 0 (woody twig socket).
 */
export function buildBaseAnchoredCurvedSprayPlane(
  w: number,
  h: number,
  archDroop = 0.11,
  cupDepth = 0.08,
): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(w, h, 3, 4);
  g.translate(0, h * 0.5, 0);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const normY = THREE.MathUtils.clamp(py / h, 0, 1);
    const normX = px / (w * 0.5);
    const archZ = -archDroop * h * Math.pow(normY, 1.55) + (1.0 - normX * normX) * w * cupDepth;
    pos.setZ(i, archZ);
  }
  g.computeVertexNormals();
  return toCleanNonIndexed(g);
}

/**
 * Builds an interlocking 3D pair of base-pivoted, gently cupped branchlet sprays sharing
 * the exact same (0, 0, 0) woody petiole socket—zero flat edge-on slices from any angle.
 */
function buildTwigAnchoredCrossedSprayGeo(w: number, h: number): THREE.BufferGeometry {
  const cardA = buildBaseAnchoredCurvedSprayPlane(w, h, 0.11, 0.075);
  cardA.rotateX(0.16);

  const cardB = buildBaseAnchoredCurvedSprayPlane(w * 0.92, h * 0.94, 0.12, 0.075);
  cardB.rotateY(1.18);
  cardB.rotateX(-0.18);

  const merged = mergeGeometries([cardA, cardB], false)!;
  cardA.dispose();
  cardB.dispose();
  return merged;
}

let cachedCornerTreeSprayGeo: THREE.BufferGeometry | null = null;
function getCornerTreeSprayGeo(): THREE.BufferGeometry {
  if (!cachedCornerTreeSprayGeo) {
    cachedCornerTreeSprayGeo = buildTwigAnchoredCrossedSprayGeo(0.66, 0.72);
  }
  return cachedCornerTreeSprayGeo;
}

/**
 * Grounded realistic flowering garden shrub:
 * - Organic dark-mulch soil mound + optional mossy boulders & border ferns (zero poles into flat turf)
 * - Forked crooked woody stems whose tips feed directly into base-pivoted cupped leaf sprays
 * - Optional hibiscus or marigold floral blooms
 */
export function addGroundedLeafyShrub(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  scale: number,
  mats: BotanicalMaterialBundle,
  seed: number,
  options?: {
    withMulchMound?: boolean;
    withRocks?: boolean;
    withBorderFerns?: boolean;
    flowerKind?: 'hibiscus' | 'marigold' | 'none';
    flowerCount?: number;
    cardCount?: number;
  },
): void {
  const rand = mulberry32(seed);
  const g = new THREE.Group();
  g.position.set(x, y, z);

  if (options?.withMulchMound !== false) {
    const moundR = 0.52 * scale;
    const moundGeo = new THREE.CylinderGeometry(moundR * 0.72, moundR, 0.11 * scale, 12);
    const mound = new THREE.Mesh(moundGeo, mats.soilMulchMat);
    mound.position.y = 0.045 * scale;
    mound.scale.set(1.08, 1.0, 0.96);
    mound.receiveShadow = true;
    mound.userData.nonCollidable = true;
    g.add(mound);
  }

  if (options?.withRocks) {
    const rockCount = 3;
    for (let r = 0; r < rockCount; r++) {
      const a = (r / rockCount) * Math.PI * 2 + rand() * 0.8;
      const dist = (0.36 + rand() * 0.14) * scale;
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry((0.11 + rand() * 0.06) * scale, 1),
        mats.mossStoneMat,
      );
      rock.position.set(Math.cos(a) * dist, 0.04 * scale, Math.sin(a) * dist);
      rock.scale.set(1.25, 0.65, 1.05);
      rock.rotation.set(rand() * 0.5, rand() * Math.PI, rand() * 0.4);
      rock.castShadow = true;
      rock.receiveShadow = true;
      rock.userData.nonCollidable = true;
      g.add(rock);
    }
  }

  if (options?.withBorderFerns) {
    const fernCount = 6;
    for (let f = 0; f < fernCount; f++) {
      const a = (f / fernCount) * Math.PI * 2 + rand() * 0.35;
      const len = (0.34 + rand() * 0.14) * scale;
      const frond = new THREE.Mesh(
        buildArchedFernFrondGeometry(len * 0.56, len, 0.32),
        mats.fernMat,
      );
      frond.position.set(Math.cos(a) * 0.16 * scale, 0.07 * scale, Math.sin(a) * 0.16 * scale);
      frond.rotation.y = -a + Math.PI / 2;
      frond.rotation.x = 0.18 + rand() * 0.16;
      frond.userData.nonCollidable = true;
      g.add(frond);
    }
  }

  // Multi-forked crooked dark-bark woody stems whose attachment nodes drive the leaf sprays
  const stemAnchors: Array<{ pos: THREE.Vector3; dir: THREE.Vector3 }> = [];
  const woodParts: THREE.BufferGeometry[] = [];
  const stemCount = 4;
  for (let s = 0; s < stemCount; s++) {
    const sa = (s / stemCount) * Math.PI * 2 + rand() * 0.55;
    const reach = (0.22 + rand() * 0.11) * scale;
    const h = (0.48 + rand() * 0.16) * scale;
    const midX = Math.cos(sa) * reach * 0.5;
    const midZ = Math.sin(sa) * reach * 0.5;
    const tipX = Math.cos(sa) * reach;
    const tipZ = Math.sin(sa) * reach;

    const p0 = new THREE.Vector3(Math.cos(sa) * 0.03 * scale, 0.02, Math.sin(sa) * 0.03 * scale);
    const p1 = new THREE.Vector3(midX, h * 0.5, midZ);
    const p2 = new THREE.Vector3(tipX, h, tipZ);
    woodParts.push(
      toCleanNonIndexed(
        buildTaperedBranchGeometry(
          [
            [p0.x, p0.y, p0.z],
            [p1.x, p1.y, p1.z],
            [p2.x, p2.y, p2.z],
          ],
          0.024 * scale,
          0.007 * scale,
          6,
          5,
        ),
      ),
    );
    stemAnchors.push(
      { pos: p1.clone().lerp(p2, 0.3), dir: p2.clone().sub(p1).normalize() },
      { pos: p2.clone(), dir: new THREE.Vector3(Math.cos(sa) * 0.65, 0.75, Math.sin(sa) * 0.65).normalize() },
    );

    const subA = sa + (s % 2 === 0 ? 0.68 : -0.68);
    const subTip = new THREE.Vector3(
      midX + Math.cos(subA) * 0.17 * scale,
      h * 0.84,
      midZ + Math.sin(subA) * 0.17 * scale,
    );
    woodParts.push(
      toCleanNonIndexed(
        buildTaperedBranchGeometry(
          [
            [p1.x, p1.y, p1.z],
            [subTip.x, subTip.y, subTip.z],
          ],
          0.014 * scale,
          0.005 * scale,
          5,
          5,
        ),
      ),
    );
    stemAnchors.push({ pos: subTip.clone(), dir: subTip.clone().sub(p1).normalize() });
  }
  const mergedWood = mergeGeometries(woodParts, false)!;
  for (const w of woodParts) w.dispose();
  const woodMesh = new THREE.Mesh(mergedWood, mats.barkMat);
  woodMesh.castShadow = true;
  woodMesh.userData.nonCollidable = true;
  g.add(woodMesh);

  // Merge shrub leaf sprays into 2 batched meshes (deep core + sunlit outer) anchored onto woody stem tips
  const sunGeos: THREE.BufferGeometry[] = [];
  const deepGeos: THREE.BufferGeometry[] = [];
  const totalCards = options?.cardCount ?? 24;
  const upVec = new THREE.Vector3(0, 1, 0);
  const shootDir = new THREE.Vector3();
  const qAlign = new THREE.Quaternion();
  const qRoll = new THREE.Quaternion();
  const m4 = new THREE.Matrix4();
  const sVec = new THREE.Vector3();

  for (let c = 0; c < totalCards; c++) {
    const isCore = c < Math.floor(totalCards * 0.34);
    const anc = stemAnchors[c % stemAnchors.length];
    const az = c * 2.39996 + rand() * 0.45;
    const radSpread = isCore ? 0.42 : 0.72;
    shootDir
      .copy(anc.dir)
      .multiplyScalar(0.55)
      .setX(anc.dir.x * 0.55 + Math.cos(az) * radSpread)
      .setZ(anc.dir.z * 0.55 + Math.sin(az) * radSpread)
      .setY(Math.max(0.18, anc.dir.y * (isCore ? 0.8 : 0.45) + (rand() - 0.35) * 0.35))
      .normalize();

    const cardW = (isCore ? 0.36 : 0.44 + rand() * 0.14) * scale;
    const cardH = cardW * (0.94 + rand() * 0.14);
    const cardGeo = buildBaseAnchoredCurvedSprayPlane(cardW, cardH, 0.11, 0.085);

    qAlign.setFromUnitVectors(upVec, shootDir);
    qRoll.setFromAxisAngle(shootDir, (rand() - 0.5) * 1.4);
    qAlign.premultiply(qRoll);
    sVec.set(1, 1, 1);
    const pos = anc.pos.clone().addScaledVector(shootDir, -0.02 * scale);
    m4.compose(pos, qAlign, sVec);
    cardGeo.applyMatrix4(m4);

    if (isCore) deepGeos.push(cardGeo);
    else sunGeos.push(cardGeo);
  }

  if (deepGeos.length > 0) {
    const deepMerged = mergeGeometries(deepGeos, false)!;
    for (const d of deepGeos) d.dispose();
    const deepMesh = new THREE.Mesh(deepMerged, mats.leafSprayDeepMat);
    deepMesh.receiveShadow = true;
    deepMesh.userData.nonCollidable = true;
    g.add(deepMesh);
  }
  if (sunGeos.length > 0) {
    const sunMerged = mergeGeometries(sunGeos, false)!;
    for (const s of sunGeos) s.dispose();
    const sunMesh = new THREE.Mesh(sunMerged, mats.leafSpraySunMat);
    sunMesh.castShadow = true;
    sunMesh.receiveShadow = true;
    sunMesh.userData.nonCollidable = true;
    g.add(sunMesh);
  }

  const fKind = options?.flowerKind ?? 'hibiscus';
  const fCount = options?.flowerCount ?? (fKind === 'none' ? 0 : 7);
  for (let f = 0; f < fCount; f++) {
    const fa = (f / Math.max(1, fCount)) * Math.PI * 2 + rand() * 0.55;
    const fr = (0.22 + rand() * 0.18) * scale;
    const fy = (0.42 + rand() * 0.24) * scale;
    if (fKind === 'marigold') {
      addDetailedMarigoldBlossom(
        g,
        Math.cos(fa) * fr,
        fy,
        Math.sin(fa) * fr,
        scale * (0.68 + rand() * 0.24),
        mats,
        seed + 400 + f * 13,
      );
    } else if (fKind === 'hibiscus') {
      addDetailedHibiscusBlossom(
        g,
        Math.cos(fa) * fr,
        fy,
        Math.sin(fa) * fr,
        scale * (0.78 + rand() * 0.25),
        mats,
        seed + 400 + f * 13,
      );
    }
  }

  parent.add(g);
}

/**
 * Photorealistic tropical palm tree:
 * - Mulch soil collar & radial groundcover ferns at flared ringed base
 * - Curved tapered ringed trunk textured with barkMap + barkNormal
 * - Smooth green crownshaft + cluster of 6 coconuts
 * - 15 parabolic arched pinnate palm fronds merged cleanly for smooth GPU wind sway
 */
export function addDetailedPalmTree(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  height: number,
  leanX: number,
  leanZ: number,
  mats: BotanicalMaterialBundle,
  seed: number,
): void {
  const rand = mulberry32(seed);
  const g = new THREE.Group();
  g.position.set(x, y, z);

  // Grounding mulch soil collar & border fern tufts around root flare
  const soilCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.46, 0.1, 12),
    mats.soilMulchMat,
  );
  soilCollar.position.y = 0.04;
  soilCollar.receiveShadow = true;
  soilCollar.userData.nonCollidable = true;
  g.add(soilCollar);

  for (let f = 0; f < 6; f++) {
    const a = (f / 6) * Math.PI * 2 + rand() * 0.35;
    const fern = new THREE.Mesh(
      buildArchedFernFrondGeometry(0.22, 0.4, 0.3),
      mats.fernMat,
    );
    fern.position.set(Math.cos(a) * 0.16, 0.06, Math.sin(a) * 0.16);
    fern.rotation.y = -a + Math.PI / 2;
    fern.rotation.x = 0.22;
    fern.userData.nonCollidable = true;
    g.add(fern);
  }

  // Curved ringed trunk
  const { geo: trunkGeo, crownPos } = buildRingedPalmTrunkGeometry(height, leanX, leanZ);
  const trunk = new THREE.Mesh(trunkGeo, mats.palmBarkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // Smooth green crownshaft collar at apex
  const crownshaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.105, 0.38, 12),
    mats.palmCrownshaftMat,
  );
  crownshaft.position.set(crownPos.x, crownPos.y + 0.1, crownPos.z);
  crownshaft.castShadow = true;
  g.add(crownshaft);

  // Cluster of 6 realistic ovoid coconuts nested beneath lower frond petioles
  for (let c = 0; c < 6; c++) {
    const a = (c / 6) * Math.PI * 2 + rand() * 0.25;
    const nut = new THREE.Mesh(new THREE.SphereGeometry(0.095, 9, 7), mats.coconutMat);
    nut.scale.set(0.92, 1.16, 0.92);
    nut.position.set(
      crownPos.x + Math.cos(a) * 0.135,
      crownPos.y - 0.06 - (c % 2) * 0.055,
      crownPos.z + Math.sin(a) * 0.135,
    );
    nut.castShadow = true;
    nut.userData.nonCollidable = true;
    g.add(nut);
  }

  // 15 Curved parabolic pinnate fronds arranged in 3 realistic tiers (merged per palm for wind shader)
  const crown = new THREE.Group();
  crown.position.set(crownPos.x, crownPos.y + 0.24, crownPos.z);
  const frondSpecs: Array<{ yaw: number; pitch: number; len: number; wid: number; droop: number }> = [];
  for (let i = 0; i < 4; i++) {
    frondSpecs.push({
      yaw: (i / 4) * Math.PI * 2 + 0.35 + (rand() - 0.5) * 0.25,
      pitch: -0.46 + (rand() - 0.5) * 0.12,
      len: 1.78 + rand() * 0.25,
      wid: 0.78,
      droop: 0.75,
    });
  }
  for (let i = 0; i < 6; i++) {
    frondSpecs.push({
      yaw: (i / 6) * Math.PI * 2 + (rand() - 0.5) * 0.22,
      pitch: -0.1 + (rand() - 0.5) * 0.16,
      len: 2.22 + rand() * 0.28,
      wid: 0.94,
      droop: 1.0,
    });
  }
  for (let i = 0; i < 5; i++) {
    frondSpecs.push({
      yaw: (i / 5) * Math.PI * 2 + 0.5 + (rand() - 0.5) * 0.2,
      pitch: 0.24 + rand() * 0.16,
      len: 2.05 + rand() * 0.26,
      wid: 0.88,
      droop: 1.22,
    });
  }

  const petioleGeos: THREE.BufferGeometry[] = [];
  const frondGeos: THREE.BufferGeometry[] = [];
  const euler = new THREE.Euler();
  const quat = new THREE.Quaternion();
  const posTmp = new THREE.Vector3();
  const scaleTmp = new THREE.Vector3(1, 1, 1);
  const matTmp = new THREE.Matrix4();

  for (const spec of frondSpecs) {
    euler.set(spec.pitch, spec.yaw, 0, 'YXZ');
    quat.setFromEuler(euler);

    const petGeo = toCleanNonIndexed(new THREE.CylinderGeometry(0.016, 0.028, 0.28, 6));
    petGeo.rotateX(Math.PI / 2);
    petGeo.translate(0, 0, 0.12);
    posTmp.set(0, 0, 0);
    matTmp.compose(posTmp, quat, scaleTmp);
    petGeo.applyMatrix4(matTmp);
    petioleGeos.push(petGeo);

    const frondGeo = toCleanNonIndexed(buildArchedPalmFrondGeometry(spec.wid, spec.len, spec.droop));
    frondGeo.translate(0, 0, 0.06);
    frondGeo.applyMatrix4(matTmp);
    frondGeos.push(frondGeo);
  }

  const mergedPetioles = mergeGeometries(petioleGeos, false)!;
  for (const pg of petioleGeos) pg.dispose();
  const petiolesMesh = new THREE.Mesh(mergedPetioles, mats.palmCrownshaftMat);
  petiolesMesh.userData.nonCollidable = true;
  crown.add(petiolesMesh);

  const mergedFronds = mergeGeometries(frondGeos, false)!;
  for (const fg of frondGeos) fg.dispose();
  const frondsMesh = new THREE.Mesh(mergedFronds, mats.palmFrondMat);
  frondsMesh.castShadow = true;
  frondsMesh.receiveShadow = true;
  frondsMesh.userData.nonCollidable = true;
  crown.add(frondsMesh);

  g.add(crown);
  parent.add(g);
}

/**
 * Profiled classical terracotta garden urn planter with dark potting soil, woody stems,
 * borderless botanical leaf sprays, trailing fern fronds over the rolled rim, and layered
 * golden-amber marigold flower clusters (replaces flat cylinder + green ball + yellow cubes).
 */
export function addDetailedTerracottaPlanter(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  terracottaMat: THREE.Material,
  mats: BotanicalMaterialBundle,
  seed = 3107,
): void {
  const rand = mulberry32(seed);
  const g = new THREE.Group();
  g.position.set(x, y, z);

  // Classical profiled terracotta urn silhouette (LatheGeometry, 28 segments)
  const urnPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.39, 0.0),
    new THREE.Vector2(0.42, 0.055),
    new THREE.Vector2(0.38, 0.095),
    new THREE.Vector2(0.45, 0.22),
    new THREE.Vector2(0.51, 0.38),
    new THREE.Vector2(0.47, 0.46),
    new THREE.Vector2(0.57, 0.51),
    new THREE.Vector2(0.57, 0.575),
    new THREE.Vector2(0.49, 0.585),
    new THREE.Vector2(0.46, 0.48),
  ];
  const urnGeo = new THREE.LatheGeometry(urnPts, 28);
  urnGeo.computeVertexNormals();
  const urnMesh = new THREE.Mesh(urnGeo, terracottaMat);
  urnMesh.castShadow = true;
  urnMesh.receiveShadow = true;
  g.add(urnMesh);

  // Dark potting soil mound inside the planter mouth
  const soilBed = new THREE.Mesh(
    new THREE.CylinderGeometry(0.44, 0.45, 0.07, 18),
    mats.soilMulchMat,
  );
  soilBed.position.y = 0.5;
  soilBed.receiveShadow = true;
  soilBed.userData.nonCollidable = true;
  g.add(soilBed);

  // Lush grounded botanical shrub growing inside the urn
  addGroundedLeafyShrub(g, 0, 0.52, 0, 0.88, mats, seed + 17, {
    withMulchMound: false,
    withRocks: false,
    withBorderFerns: false,
    flowerKind: 'marigold',
    flowerCount: 9,
    cardCount: 20,
  });

  // 6 Graceful cascading trailing fern fronds draping slightly over the terracotta rim
  for (let f = 0; f < 6; f++) {
    const a = (f / 6) * Math.PI * 2 + rand() * 0.35;
    const frond = new THREE.Mesh(
      buildArchedFernFrondGeometry(0.28, 0.46, 0.62),
      mats.fernMat,
    );
    frond.position.set(Math.cos(a) * 0.32, 0.55, Math.sin(a) * 0.32);
    frond.rotation.y = -a + Math.PI / 2;
    frond.rotation.x = 0.32 + rand() * 0.14;
    frond.castShadow = true;
    frond.userData.nonCollidable = true;
    g.add(frond);
  }

  parent.add(g);
}

/**
 * Photorealistic Hierarchical Quad Corner Specimen Tree (Crimson Japanese Maple or Emerald Peepal):
 * - Profiled chamfered sandstone tree-well curb with humus mulch, moss boulders, radial ferns & fallen leaves
 * - Flared-root furrowed bark trunk + 5 ground-hugging surface roots
 * - True 4-tier connected skeleton: 5 curved primary boughs + 2 crown leaders -> 14 secondary forked
 *   branches -> ~50 tertiary shoots -> ~150 fine crooked terminal twigs + inner shaded shootlets
 * - ~360 InstancedMesh 3D cupped branch-rooted foliage bouquets physically seated into woody twigs
 *   with synchronized GPU macro branch flex + petiole-locked leaf flutter
 */
export function addDetailedQuadCornerTree(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  species: 'crimson' | 'green',
  sandstoneMat: THREE.Material,
  mats: BotanicalMaterialBundle,
  seed: number,
): void {
  const rand = mulberry32(seed);
  const g = new THREE.Group();
  g.position.set(x, y, z);

  // 1. Profiled sandstone tree-well curb ring (LatheGeometry, open inner soil well)
  const curbPts: THREE.Vector2[] = [
    new THREE.Vector2(0.84, 0.0),
    new THREE.Vector2(1.12, 0.0),
    new THREE.Vector2(1.08, 0.24),
    new THREE.Vector2(1.03, 0.29),
    new THREE.Vector2(0.86, 0.29),
    new THREE.Vector2(0.84, 0.22),
  ];
  const curbMesh = new THREE.Mesh(new THREE.LatheGeometry(curbPts, 24), sandstoneMat);
  curbMesh.castShadow = true;
  curbMesh.receiveShadow = true;
  g.add(curbMesh);

  // Dark textured soil/mulch bed inside tree-well
  const soilBed = new THREE.Mesh(
    new THREE.CylinderGeometry(0.83, 0.85, 0.18, 20),
    mats.soilMulchMat,
  );
  soilBed.position.y = 0.11;
  soilBed.receiveShadow = true;
  g.add(soilBed);

  // Mossy accent stones & 10 radial understory fern fronds around root flare
  for (let r = 0; r < 4; r++) {
    const a = (r / 4) * Math.PI * 2 + rand() * 0.6;
    const dist = 0.58 + rand() * 0.15;
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.13 + rand() * 0.05, 1),
      mats.mossStoneMat,
    );
    rock.position.set(Math.cos(a) * dist, 0.2, Math.sin(a) * dist);
    rock.scale.set(1.25, 0.62, 1.0);
    rock.rotation.y = rand() * Math.PI;
    rock.castShadow = true;
    rock.userData.nonCollidable = true;
    g.add(rock);
  }
  for (let f = 0; f < 10; f++) {
    const a = (f / 10) * Math.PI * 2 + rand() * 0.28;
    const len = 0.42 + rand() * 0.18;
    const fern = new THREE.Mesh(
      buildArchedFernFrondGeometry(len * 0.54, len, 0.34),
      mats.fernMat,
    );
    fern.position.set(Math.cos(a) * 0.32, 0.22, Math.sin(a) * 0.32);
    fern.rotation.y = -a + Math.PI / 2;
    fern.rotation.x = 0.2 + rand() * 0.16;
    fern.userData.nonCollidable = true;
    g.add(fern);
  }

  // Scattered fallen autumn/garden leaves resting on mulch bed and stone curb rim
  const fallenGeos: THREE.BufferGeometry[] = [];
  for (let fl = 0; fl < 24; fl++) {
    const onCurb = fl >= 19;
    const fa = (fl / 24) * Math.PI * 2 + rand() * 0.5;
    const fr = onCurb ? 0.91 + rand() * 0.1 : 0.24 + rand() * 0.52;
    const fy = onCurb ? 0.296 : 0.205 + rand() * 0.012;
    const sz = 0.055 + rand() * 0.032;
    const leafGeo = toCleanNonIndexed(buildCuppedCardGeometry(sz, sz * 1.15, 0.16, 1, 2));
    leafGeo.rotateX(-Math.PI / 2 + (rand() - 0.5) * 0.24);
    leafGeo.rotateY(rand() * Math.PI * 2);
    leafGeo.translate(Math.cos(fa) * fr, fy, Math.sin(fa) * fr);
    fallenGeos.push(leafGeo);
  }
  const mergedFallen = mergeGeometries(fallenGeos, false)!;
  for (const fg of fallenGeos) fg.dispose();
  const fallenMesh = new THREE.Mesh(
    mergedFallen,
    species === 'crimson' ? mats.fallenMapleLeafMat : mats.fallenPeepalLeafMat,
  );
  fallenMesh.receiveShadow = true;
  fallenMesh.userData.nonCollidable = true;
  g.add(fallenMesh);

  // 2. Hierarchical 4-Tier Tree Skeleton
  const collidableWood: THREE.BufferGeometry[] = [];
  const windTwigsWood: THREE.BufferGeometry[] = [];

  const leanX = (rand() - 0.5) * 0.15;
  const leanZ = (rand() - 0.5) * 0.15;
  const rootAngles = [0.22, 1.48, 2.75, 4.18, 5.42].map((a) => a + (rand() - 0.5) * 0.22);

  // Sinuous flared buttress trunk
  collidableWood.push(
    toCleanNonIndexed(
      buildFlaredTrunkGeometry(
        [
          [0, 0.04, 0],
          [leanX * 0.25, 0.62, leanZ * 0.25],
          [-leanX * 0.18, 1.32, leanZ * 0.55],
          [leanX, 2.08, leanZ],
        ],
        rootAngles,
        0.27,
        0.14,
        20,
        16,
        0.95,
      ),
    ),
  );

  // Ground-hugging surface roots emerging out of lower buttress flares into the mulch bed
  for (const ra of rootAngles) {
    const rLen = 0.64 + rand() * 0.16;
    collidableWood.push(
      toCleanNonIndexed(
        buildTaperedBranchGeometry(
          [
            [Math.cos(ra) * 0.16, 0.42, Math.sin(ra) * 0.16],
            [Math.cos(ra + 0.06) * (rLen * 0.55), 0.26, Math.sin(ra + 0.06) * (rLen * 0.55)],
            [Math.cos(ra - 0.05) * rLen, 0.15, Math.sin(ra - 0.05) * rLen],
          ],
          0.088,
          0.022,
          8,
          7,
          false,
        ),
      ),
    );
  }

  interface TwigLeafNode {
    pos: THREE.Vector3;
    dir: THREE.Vector3;
    isInner: boolean;
    tierWeight: number;
  }
  const leafNodes: TwigLeafNode[] = [];
  const crownCenter = new THREE.Vector3(leanX * 0.4, 3.35, leanZ * 0.4);

  const sampleNodesOnCurve = (
    curve: THREE.CatmullRomCurve3,
    ts: ReadonlyArray<number>,
    isInner: boolean,
    tierWeight: number,
  ) => {
    for (const t of ts) {
      leafNodes.push({
        pos: curve.getPointAt(t),
        dir: curve.getTangentAt(t).normalize(),
        isInner,
        tierWeight,
      });
    }
  };

  const sproutTertiaryAndTerminalTwigs = (
    parentCurve: THREE.CatmullRomCurve3,
    parentRStart: number,
    parentREnd: number,
    parentYaw: number,
    shootTs: ReadonlyArray<number>,
    isInnerParent: boolean,
  ) => {
    for (let si = 0; si < shootTs.length; si++) {
      const st = shootTs[si];
      const origin = parentCurve.getPointAt(st);
      const pTan = parentCurve.getTangentAt(st).normalize();
      const side = si % 2 === 0 ? -1 : 1;
      const shYaw = parentYaw + side * (0.42 + rand() * 0.45);
      const shLen = 0.56 + rand() * 0.34;
      const shRise = 0.22 + rand() * 0.3;
      const pR = THREE.MathUtils.lerp(parentRStart, parentREnd, Math.pow(st, 0.84));
      const tRStart = Math.min(0.024, Math.max(0.011, pR * 0.78));
      const tREnd = Math.max(0.0065, tRStart * 0.38);

      const s1 = new THREE.Vector3(
        origin.x + Math.cos(shYaw) * shLen * 0.48 + pTan.x * 0.1,
        origin.y + shRise * 0.54 + 0.05,
        origin.z + Math.sin(shYaw) * shLen * 0.48 + pTan.z * 0.1,
      );
      const s2 = new THREE.Vector3(
        origin.x + Math.cos(shYaw + side * 0.14) * shLen,
        origin.y + shRise,
        origin.z + Math.sin(shYaw + side * 0.14) * shLen,
      );
      const terPts: Array<[number, number, number]> = [
        [origin.x, origin.y, origin.z],
        [s1.x, s1.y, s1.z],
        [s2.x, s2.y, s2.z],
      ];
      windTwigsWood.push(toCleanNonIndexed(buildTaperedBranchGeometry(terPts, tRStart, tREnd, 6, 5, true)));
      const terCurve = new THREE.CatmullRomCurve3([origin, s1, s2]);
      sampleNodesOnCurve(terCurve, [0.46, 0.82], isInnerParent || st < 0.5, 0.86);

      // Level 4: 3 fine crooked terminal woody twigs sprouting from every tertiary shoot
      const twigCount = 3;
      for (let tw = 0; tw < twigCount; tw++) {
        const twT = 0.38 + (tw / (twigCount - 1)) * 0.56;
        const tOrig = terCurve.getPointAt(twT);
        const twR = Math.min(0.009, Math.max(0.0055, THREE.MathUtils.lerp(tRStart, tREnd, twT) * 0.82));
        const twAng = shYaw + (tw - 1) * (0.58 + rand() * 0.34);
        const twLen = 0.32 + rand() * 0.22;
        const twRise = 0.11 + rand() * 0.19;
        const twMid = new THREE.Vector3(
          tOrig.x + Math.cos(twAng) * twLen * 0.5,
          tOrig.y + twRise * 0.58,
          tOrig.z + Math.sin(twAng) * twLen * 0.5,
        );
        const twEnd = new THREE.Vector3(
          tOrig.x + Math.cos(twAng + (tw - 1) * 0.14) * twLen,
          tOrig.y + twRise,
          tOrig.z + Math.sin(twAng + (tw - 1) * 0.14) * twLen,
        );
        const twigPts: Array<[number, number, number]> = [
          [tOrig.x, tOrig.y, tOrig.z],
          [twMid.x, twMid.y, twMid.z],
          [twEnd.x, twEnd.y, twEnd.z],
        ];
        windTwigsWood.push(toCleanNonIndexed(buildTaperedBranchGeometry(twigPts, twR, 0.003, 5, 4, true)));
        const twigCurve = new THREE.CatmullRomCurve3([tOrig, twMid, twEnd]);
        sampleNodesOnCurve(twigCurve, [0.36, 0.68, 0.96], false, 1.0);
      }
    }
  };

  // Level 1 (Upper Central Leaders: 2 asymmetric sinuous crown leaders)
  for (let l = 0; l < 2; l++) {
    const la = l * Math.PI * 0.92 + (seed % 5) * 0.35 + (rand() - 0.5) * 0.3;
    const lReach = 0.58 + l * 0.14;
    const l0 = new THREE.Vector3(leanX * 0.92, 1.94 + l * 0.08, leanZ * 0.92);
    const l1 = new THREE.Vector3(
      l0.x + Math.cos(la) * lReach * 0.38,
      2.68,
      l0.z + Math.sin(la) * lReach * 0.38,
    );
    const l2 = new THREE.Vector3(
      l0.x + Math.cos(la + 0.18) * lReach * 0.78,
      3.34 + (l === 0 ? 0.12 : 0),
      l0.z + Math.sin(la + 0.18) * lReach * 0.78,
    );
    const l3 = new THREE.Vector3(
      l0.x + Math.cos(la - 0.12) * lReach,
      3.86 + (l === 0 ? 0.16 : 0),
      l0.z + Math.sin(la - 0.12) * lReach,
    );
    const leaderPts: Array<[number, number, number]> = [
      [l0.x, l0.y, l0.z],
      [l1.x, l1.y, l1.z],
      [l2.x, l2.y, l2.z],
      [l3.x, l3.y, l3.z],
    ];
    collidableWood.push(toCleanNonIndexed(buildTaperedBranchGeometry(leaderPts, 0.102, 0.028, 12, 8, true)));
    const leaderCurve = new THREE.CatmullRomCurve3([l0, l1, l2, l3]);

    // Secondary forked branches off upper leaders
    for (const side of [-1, 1]) {
      const sOrigin = leaderCurve.getPointAt(side < 0 ? 0.44 : 0.68);
      const sa = la + side * (0.72 + rand() * 0.35);
      const sReach = 0.76 + rand() * 0.18;
      const sm = new THREE.Vector3(
        sOrigin.x + Math.cos(sa) * sReach * 0.52,
        sOrigin.y + 0.34,
        sOrigin.z + Math.sin(sa) * sReach * 0.52,
      );
      const se = new THREE.Vector3(
        sOrigin.x + Math.cos(sa + side * 0.14) * sReach,
        sOrigin.y + 0.62,
        sOrigin.z + Math.sin(sa + side * 0.14) * sReach,
      );
      const secPts: Array<[number, number, number]> = [
        [sOrigin.x, sOrigin.y, sOrigin.z],
        [sm.x, sm.y, sm.z],
        [se.x, se.y, se.z],
      ];
      windTwigsWood.push(toCleanNonIndexed(buildTaperedBranchGeometry(secPts, 0.044, 0.014, 7, 5, true)));
      sproutTertiaryAndTerminalTwigs(new THREE.CatmullRomCurve3([sOrigin, sm, se]), 0.044, 0.014, sa, [0.42, 0.78, 0.96], false);
    }
    sproutTertiaryAndTerminalTwigs(leaderCurve, 0.102, 0.028, la, [0.58, 0.84, 0.98], false);
  }

  // Level 1 (5 Spreading Sinuous Primary Boughs) -> Secondary -> Tertiary -> Terminal Twigs
  const boughCount = 5;
  for (let b = 0; b < boughCount; b++) {
    const a = (b / boughCount) * Math.PI * 2 + (seed % 3) * 0.42 + (rand() - 0.5) * 0.24;
    const isLower = b % 2 === 0;
    const startY = 1.76 + (isLower ? 0.0 : 0.18) + rand() * 0.08;
    const reach = (isLower ? 1.56 : 1.38) + rand() * 0.22;
    const rise = (isLower ? 1.12 : 1.36) + rand() * 0.18;

    const p0 = new THREE.Vector3(leanX * 0.9, startY, leanZ * 0.9);
    const p1 = new THREE.Vector3(
      p0.x + Math.cos(a) * reach * 0.36,
      startY + rise * 0.42,
      p0.z + Math.sin(a) * reach * 0.36,
    );
    const p2 = new THREE.Vector3(
      p0.x + Math.cos(a + 0.09) * reach * 0.72,
      startY + rise * 0.76,
      p0.z + Math.sin(a + 0.09) * reach * 0.72,
    );
    const p3 = new THREE.Vector3(
      p0.x + Math.cos(a - 0.06) * reach,
      startY + rise,
      p0.z + Math.sin(a - 0.06) * reach,
    );
    const primPts: Array<[number, number, number]> = [
      [p0.x, p0.y, p0.z],
      [p1.x, p1.y, p1.z],
      [p2.x, p2.y, p2.z],
      [p3.x, p3.y, p3.z],
    ];
    collidableWood.push(toCleanNonIndexed(buildTaperedBranchGeometry(primPts, 0.112, 0.032, 12, 8, true)));
    const primCurve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);

    // Inner-crown shaded shoots directly off mid-primary bough (prevents hollow core!)
    sproutTertiaryAndTerminalTwigs(primCurve, 0.112, 0.032, a, [0.34, 0.68, 0.94], true);

    // Level 2: 2 forked secondary branches per primary bough
    for (const side of [-1, 1]) {
      const originT = side < 0 ? 0.38 : 0.64;
      const sOrigin = primCurve.getPointAt(originT);
      const sa = a + side * (0.48 + rand() * 0.24);
      const sReach = (side < 0 ? 0.94 : 0.78) + rand() * 0.18;
      const sRise = 0.48 + rand() * 0.24;

      const s1 = new THREE.Vector3(
        sOrigin.x + Math.cos(sa) * sReach * 0.52,
        sOrigin.y + sRise * 0.55,
        sOrigin.z + Math.sin(sa) * sReach * 0.52,
      );
      const s2 = new THREE.Vector3(
        sOrigin.x + Math.cos(sa + side * 0.12) * sReach,
        sOrigin.y + sRise,
        sOrigin.z + Math.sin(sa + side * 0.12) * sReach,
      );
      const secPts: Array<[number, number, number]> = [
        [sOrigin.x, sOrigin.y, sOrigin.z],
        [s1.x, s1.y, s1.z],
        [s2.x, s2.y, s2.z],
      ];
      windTwigsWood.push(toCleanNonIndexed(buildTaperedBranchGeometry(secPts, 0.056, 0.016, 8, 6, true)));
      const secCurve = new THREE.CatmullRomCurve3([sOrigin, s1, s2]);
      sproutTertiaryAndTerminalTwigs(secCurve, 0.056, 0.016, sa, [0.36, 0.68, 0.95], false);
    }
  }

  // Merge collidable core wood (trunk + roots + primary boughs) & wind-flexed outer branches/twigs
  const mergedCoreWood = mergeGeometries(collidableWood, false)!;
  for (const w of collidableWood) w.dispose();
  const coreWoodMesh = new THREE.Mesh(mergedCoreWood, mats.barkMat);
  coreWoodMesh.castShadow = true;
  coreWoodMesh.receiveShadow = true;
  g.add(coreWoodMesh);

  const mergedOuterWood = mergeGeometries(windTwigsWood, false)!;
  for (const w of windTwigsWood) w.dispose();
  const outerWoodMesh = new THREE.Mesh(mergedOuterWood, mats.twigWindBarkMat);
  outerWoodMesh.castShadow = true;
  outerWoodMesh.receiveShadow = true;
  outerWoodMesh.userData.nonCollidable = true;
  g.add(outerWoodMesh);

  // 3. Branch-Anchored Instanced Foliage Canopy (ZERO floating clusters, 1 draw call per tree)
  const sprigGeo = getCornerTreeSprayGeo();
  const branchSprayMat =
    species === 'crimson' ? mats.mapleBranchSprayMat : mats.peepalBranchSprayMat;
  const leafInst = new THREE.InstancedMesh(sprigGeo, branchSprayMat, leafNodes.length);
  leafInst.name = `QuadCornerTreeLeaves_${species}_${seed}`;
  leafInst.userData.noMerge = true;
  leafInst.userData.nonCollidable = true;
  leafInst.castShadow = true;
  leafInst.receiveShadow = true;
  leafInst.frustumCulled = false;

  const upVec = new THREE.Vector3(0, 1, 0);
  const twigOrthoA = new THREE.Vector3();
  const twigOrthoB = new THREE.Vector3();
  const crownRadial = new THREE.Vector3();
  const shootDir = new THREE.Vector3();
  const qAlign = new THREE.Quaternion();
  const qRoll = new THREE.Quaternion();
  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();

  for (let i = 0; i < leafNodes.length; i++) {
    const node = leafNodes[i];
    twigOrthoA.crossVectors(node.dir, upVec);
    if (twigOrthoA.lengthSq() < 1e-4) twigOrthoA.set(1, 0, 0);
    twigOrthoA.normalize();
    twigOrthoB.crossVectors(twigOrthoA, node.dir).normalize();

    crownRadial.subVectors(node.pos, crownCenter);
    if (crownRadial.lengthSq() < 1e-4) crownRadial.set(0, 1, 0);
    else crownRadial.normalize();

    const az = i * 2.3999632 + (rand() - 0.5) * 0.45;
    const lateralSpread = 0.36 + rand() * 0.24;
    shootDir
      .copy(node.dir)
      .multiplyScalar(0.58)
      .addScaledVector(crownRadial, 0.34)
      .addScaledVector(twigOrthoA, Math.cos(az) * lateralSpread)
      .addScaledVector(twigOrthoB, Math.sin(az) * lateralSpread)
      .addScaledVector(upVec, 0.14 - rand() * 0.22)
      .normalize();

    // Seat the painted woody twig stem 2.8cm INSIDE the real 3D bark twig so zero gap ever shows
    dummy.position.copy(node.pos).addScaledVector(shootDir, -0.028);
    qAlign.setFromUnitVectors(upVec, shootDir);
    qRoll.setFromAxisAngle(shootDir, (rand() - 0.5) * 2.1);
    dummy.quaternion.multiplyQuaternions(qRoll, qAlign);

    const sc = (node.isInner ? 0.78 : 0.86) + rand() * 0.32 * node.tierWeight;
    dummy.scale.set(sc, sc * (0.94 + rand() * 0.18), sc);
    dummy.updateMatrix();
    leafInst.setMatrixAt(i, dummy.matrix);

    // Sun-exposure shading from shadowed core wine-burgundy/forest up to sunlit scarlet/lime outer dome
    const heightSun = THREE.MathUtils.clamp((node.pos.y - 2.15) / 2.25, 0, 1);
    const outerDist = THREE.MathUtils.clamp(
      Math.hypot(node.pos.x - crownCenter.x, node.pos.z - crownCenter.z) / 2.1,
      0,
      1,
    );
    const sunExposure = node.isInner
      ? 0.22 * heightSun
      : THREE.MathUtils.clamp(0.45 * heightSun + 0.55 * outerDist, 0, 1);

    if (species === 'crimson') {
      colorTmp.setHSL(
        0.99 + (rand() - 0.35) * 0.04,
        0.16 + (1 - sunExposure) * 0.16,
        0.64 + sunExposure * 0.34,
      );
    } else {
      colorTmp.setHSL(
        0.24 + (rand() - 0.5) * 0.04,
        0.14 + (1 - sunExposure) * 0.14,
        0.66 + sunExposure * 0.33,
      );
    }
    leafInst.setColorAt(i, colorTmp);
  }
  leafInst.instanceMatrix.needsUpdate = true;
  if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
  leafInst.computeBoundingSphere();
  g.add(leafInst);

  parent.add(g);
}
