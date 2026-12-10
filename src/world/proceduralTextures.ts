import * as THREE from 'three';
import { JanakiMandirTextures, createJanakiMandirTextures } from './janakiMandirTextures';

export interface ProceduralTextureSet {
  janaki: JanakiMandirTextures;
  meadowMap: THREE.CanvasTexture;
  meadowNormal: THREE.CanvasTexture;
  meadowRough: THREE.CanvasTexture;
  meadowAo: THREE.CanvasTexture;
  pebbleMap: THREE.CanvasTexture;
  pebbleNormal: THREE.CanvasTexture;
  pebbleRough: THREE.CanvasTexture;
  pebbleAo: THREE.CanvasTexture;
  cobbleMap: THREE.CanvasTexture;
  cobbleNormal: THREE.CanvasTexture;
  cobbleRough: THREE.CanvasTexture;
  cobbleAo: THREE.CanvasTexture;
  brickMap: THREE.CanvasTexture;
  brickNormal: THREE.CanvasTexture;
  brickRough: THREE.CanvasTexture;
  brickAo: THREE.CanvasTexture;
  sandstoneMap: THREE.CanvasTexture;
  sandstoneNormal: THREE.CanvasTexture;
  sandstoneRough: THREE.CanvasTexture;
  sandstoneAo: THREE.CanvasTexture;
  whiteStuccoMap: THREE.CanvasTexture;
  whiteStuccoNormal: THREE.CanvasTexture;
  whiteStuccoRough: THREE.CanvasTexture;
  roofTileMap: THREE.CanvasTexture;
  roofTileNormal: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  woodNormal: THREE.CanvasTexture;
  barkMap: THREE.CanvasTexture;
  barkNormal: THREE.CanvasTexture;
  pineCanopyMap: THREE.CanvasTexture;
  pineNeedlesMap: THREE.CanvasTexture;
  palmFrondMap: THREE.CanvasTexture;
  palmBarkMap: THREE.CanvasTexture;
  palmBarkNormal: THREE.CanvasTexture;
  palmCrownFiberMap: THREE.CanvasTexture;
  coconutHuskMap: THREE.CanvasTexture;
  coconutHuskNormal: THREE.CanvasTexture;
  rockMap: THREE.CanvasTexture;
  rockNormal: THREE.CanvasTexture;
  rockRough: THREE.CanvasTexture;
  rockAo: THREE.CanvasTexture;
  waterNormal: THREE.CanvasTexture;
  crateFaceMap: THREE.CanvasTexture;
  crateNormal: THREE.CanvasTexture;
  windowGlassMap: THREE.CanvasTexture;
  dhakaMap: THREE.CanvasTexture;
  stupaEyesMap: THREE.CanvasTexture;
  stupaDomeMap: THREE.CanvasTexture;
  janakiFacadeMap: THREE.CanvasTexture;
  pashupatiGateMap: THREE.CanvasTexture;
  tigerPeltMap: THREE.CanvasTexture;
  marbleWalkMap: THREE.CanvasTexture;
  marbleWalkNormal: THREE.CanvasTexture;
  marbleWalkRough: THREE.CanvasTexture;
  marbleWalkAo: THREE.CanvasTexture;
  monumentPlaqueTex: THREE.CanvasTexture;
  monumentPlaqueNormal: THREE.CanvasTexture;
  valleyMapBoardTex: THREE.CanvasTexture;
  courtyardMandalaMap: THREE.CanvasTexture;
  courtyardMandalaNormal: THREE.CanvasTexture;
  terracottaMap: THREE.CanvasTexture;
  terracottaNormal: THREE.CanvasTexture;
  terracottaRough: THREE.CanvasTexture;
  leatherBallMap: THREE.CanvasTexture;
  leatherBallNormal: THREE.CanvasTexture;
  leatherBallRough: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  aniflowScreenMap: THREE.CanvasTexture;
  agentScreenMap: THREE.CanvasTexture;
  clockFaceMap: THREE.CanvasTexture;
  basaltCarvedMap: THREE.CanvasTexture;
  basaltCarvedNormal: THREE.CanvasTexture;
  basaltCarvedRough: THREE.CanvasTexture;
  basaltCarvedAo: THREE.CanvasTexture;
  agedBronzeMap: THREE.CanvasTexture;
  agedBronzeNormal: THREE.CanvasTexture;
  agedBronzeRough: THREE.CanvasTexture;
  sakuraBlossomMap: THREE.CanvasTexture;
  mapleFoliageMap: THREE.CanvasTexture;
  broadleafFoliageMap: THREE.CanvasTexture;
  jacarandaBloomMap: THREE.CanvasTexture;
  gulmoharBloomMap: THREE.CanvasTexture;
  rhodoBloomMap: THREE.CanvasTexture;
  birchLeafMap: THREE.CanvasTexture;
  barkSilverBirchMap: THREE.CanvasTexture;
  barkSilverBirchNormal: THREE.CanvasTexture;
  barkCherryMap: THREE.CanvasTexture;
  cypressFoliageMap: THREE.CanvasTexture;
  fernFrondMap: THREE.CanvasTexture;
  createSignTexture: (title: string, subtitle: string, accent: string) => THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  return [canvas, ctx];
}

function makeSeedRand(s: number): () => number {
  let state = s >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * Converts a grayscale height canvas into a tileable tangent-space normal map canvas
 * using a Sobel filter so stone joints, brick recesses, wood grain, and rock catch real light.
 */
function heightToNormalCanvas(heightCanvas: HTMLCanvasElement, strength = 2.4): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const hCtx = heightCanvas.getContext('2d', { willReadFrequently: true })!;
  const src = hCtx.getImageData(0, 0, w, h).data;

  const [outCanvas, outCtx] = makeCanvas(w, h);
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x: number, y: number): number => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dX = tr + 2 * r + br - (tl + 2 * l + bl);
      const dY = bl + 2 * b + br - (tl + 2 * t + tr);

      let nx = -dX * strength;
      let ny = -dY * strength;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }

  outCtx.putImageData(outImg, 0, 0);
  return outCanvas;
}

/**
 * Computes crevice ambient occlusion from a grayscale heightmap canvas so mortar joints,
 * stone cobble seams, and rock fissures shade realistically under indirect illumination.
 */
function heightToAoCanvas(
  heightCanvas: HTMLCanvasElement,
  radius = 3,
  strength = 1.65,
  floorMin = 84,
): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const hCtx = heightCanvas.getContext('2d', { willReadFrequently: true })!;
  const src = hCtx.getImageData(0, 0, w, h).data;

  const [outCanvas, outCtx] = makeCanvas(w, h);
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const r1 = Math.max(1, Math.round(radius));
  const r2 = Math.max(2, Math.round(radius * 2));
  const dirs = [
    [r1, 0],
    [-r1, 0],
    [0, r1],
    [0, -r1],
    [r1, r1],
    [-r1, r1],
    [r1, -r1],
    [-r1, -r1],
    [r2, 0],
    [-r2, 0],
    [0, r2],
    [0, -r2],
  ];

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const center = src[(y * w + x) * 4] / 255;
      let occ = 0;
      for (let d = 0; d < dirs.length; d++) {
        const sx = (((x + dirs[d][0]) % w) + w) % w;
        const sy = (((y + dirs[d][1]) % h) + h) % h;
        const neighbor = src[(sy * w + sx) * 4] / 255;
        if (neighbor > center) {
          occ += (neighbor - center) * (d < 8 ? 1.0 : 0.55);
        }
      }
      const cavityBoost = center < 0.42 ? (0.42 - center) * 0.48 : 0;
      const ao = Math.max(floorMin / 255, Math.min(1, 1 - (occ / 6.2) * strength - cavityBoost));
      const v = Math.round(ao * 255);
      const idx = (y * w + x) * 4;
      dst[idx] = v;
      dst[idx + 1] = v;
      dst[idx + 2] = v;
      dst[idx + 3] = 255;
    }
  }

  outCtx.putImageData(outImg, 0, 0);
  return outCanvas;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const janaki = createJanakiMandirTextures(maxAnisotropy);
  const textures: THREE.Texture[] = [];

  const register = (
    canvas: HTMLCanvasElement,
    isColor: boolean,
    repeatX = 1,
    repeatY = 1,
    clamp = false,
  ): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = Math.min(8, maxAnisotropy || 1);
    if (isColor) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    tex.needsUpdate = true;
    textures.push(tex);
    return tex;
  };

  // 1. Natural Valley Loam, Moss & Grass Turf (seamless 512x512 multi-tone turf, humus pockets & fine blade micro-relief)
  const [meadowC, meadowCtx] = makeCanvas(512, 512);
  const [meadowHC, meadowHCtx] = makeCanvas(512, 512);
  const [meadowRC, meadowRCtx] = makeCanvas(512, 512);
  meadowCtx.fillStyle = '#536b3a';
  meadowCtx.fillRect(0, 0, 512, 512);
  meadowHCtx.fillStyle = '#7e7e7e';
  meadowHCtx.fillRect(0, 0, 512, 512);
  meadowRCtx.fillStyle = '#d8d8d8';
  meadowRCtx.fillRect(0, 0, 512, 512);

  const drawWrappedDisc = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    fill: string | CanvasGradient,
  ) => {
    ctx.fillStyle = fill;
    for (let ox = -512; ox <= 512; ox += 512) {
      if (x + ox + r < 0 || x + ox - r > 512) continue;
      for (let oy = -512; oy <= 512; oy += 512) {
        if (y + oy + r < 0 || y + oy - r > 512) continue;
        ctx.beginPath();
        ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  // Smooth velvety sunlit meadow turf pockets, clover moss & humus earth underlay
  for (let i = 0; i < 680; i++) {
    const cx = (i * 197 + (i % 13) * 41) % 512;
    const cy = (i * 313 + (i % 17) * 29) % 512;
    const r = 11 + (i % 24);
    const col =
      i % 5 === 0
        ? 'rgba(58, 78, 38, 0.22)'
        : i % 5 === 1
          ? 'rgba(92, 94, 58, 0.16)'
          : i % 5 === 2
            ? 'rgba(116, 138, 68, 0.22)'
            : i % 5 === 3
              ? 'rgba(74, 102, 48, 0.20)'
              : 'rgba(132, 152, 78, 0.16)';
    drawWrappedDisc(meadowCtx, cx, cy, r, col);

    const hVal = i % 5 === 1 ? 104 : i % 2 === 0 ? 124 : 150;
    drawWrappedDisc(meadowHCtx, cx, cy, r * 0.85, `rgba(${hVal},${hVal},${hVal},0.18)`);

    const rVal = i % 5 === 1 ? 236 : 206;
    drawWrappedDisc(meadowRCtx, cx, cy, r * 0.9, `rgba(${rVal},${rVal},${rVal},0.18)`);
  }

  // Soft painterly turf strokes & tiny clover clusters
  for (let i = 0; i < 15500; i++) {
    const x = (i * 173 + (i % 19) * 31) % 512;
    const y = (i * 257 + (i % 23) * 43) % 512;
    const shade = (i * 29) % 6;
    const tilt = ((i % 7) - 3) * 0.68;
    const bLen = 3.4 + (i % 4);
    meadowCtx.strokeStyle =
      shade === 0
        ? 'rgba(52, 70, 34, 0.52)'
        : shade === 1
          ? 'rgba(82, 106, 52, 0.48)'
          : shade === 2
            ? 'rgba(108, 134, 66, 0.46)'
            : shade === 3
              ? 'rgba(96, 98, 64, 0.36)'
              : shade === 4
                ? 'rgba(134, 154, 84, 0.38)'
                : 'rgba(72, 96, 46, 0.48)';
    meadowCtx.lineWidth = shade === 3 ? 1.6 : 1.35;
    meadowCtx.beginPath();
    meadowCtx.moveTo(x, y);
    meadowCtx.lineTo(x + tilt, y - bLen);
    meadowCtx.stroke();

    const b = shade === 3 ? 92 + ((i * 23) % 42) : 124 + ((i * 37) % 100);
    meadowHCtx.strokeStyle = `rgb(${b},${b},${b})`;
    meadowHCtx.lineWidth = 1.5;
    meadowHCtx.beginPath();
    meadowHCtx.moveTo(x, y);
    meadowHCtx.lineTo(x + tilt, y - bLen);
    meadowHCtx.stroke();

    const rv = shade === 3 ? 232 : 186 + ((i * 17) % 44);
    meadowRCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    meadowRCtx.fillRect(x, y - 2, 2, 3);
  }
  const meadowMap = register(meadowC, true, 36, 36);
  const meadowNormal = register(heightToNormalCanvas(meadowHC, 1.85), false, 36, 36);
  const meadowRough = register(meadowRC, false, 36, 36);
  const meadowAo = register(heightToAoCanvas(meadowHC, 2, 1.32, 120), false, 36, 36);

  // 1b. Riverbed, Shoreline & Trail Verge Multi-Scale Himalayan River Shingle, Gravel & Coarse Sand (512x512 seamless PBR set)
  const [pebC, pebCtx] = makeCanvas(512, 512);
  const [pebHC, pebHCtx] = makeCanvas(512, 512);
  const [pebRC, pebRCtx] = makeCanvas(512, 512);
  // Textured coarse granite river sand & damp silt bed beneath stones
  pebCtx.fillStyle = '#6f695f';
  pebCtx.fillRect(0, 0, 512, 512);
  pebHCtx.fillStyle = '#4a4a4a';
  pebHCtx.fillRect(0, 0, 512, 512);
  pebRCtx.fillStyle = '#e0e0e0';
  pebRCtx.fillRect(0, 0, 512, 512);

  // Fine sand & granite silt grains across background bed
  for (let s = 0; s < 5200; s++) {
    const sx = (s * 179 + (s % 29) * 19) % 512;
    const sy = (s * 293 + (s % 23) * 31) % 512;
    const sw = 1 + (s % 3);
    const tone = 92 + ((s * 37) % 58);
    const warm = (s % 5) * 3;
    pebCtx.fillStyle = `rgb(${tone + warm},${tone + 1},${tone - 4})`;
    pebCtx.fillRect(sx, sy, sw, 1 + (s % 2));
    const sh = 66 + ((s * 19) % 34);
    pebHCtx.fillStyle = `rgb(${sh},${sh},${sh})`;
    pebHCtx.fillRect(sx, sy, sw, 2);
  }

  const drawWrappedPebble = (
    px: number,
    py: number,
    rx: number,
    ry: number,
    ang: number,
    rgb: [number, number, number],
    crownH: number,
    roughVal: number,
    speckleSeed: number,
  ) => {
    const maxR = Math.max(rx, ry) + 3;
    // Irregular 9-vertex sub-rounded river stone silhouette (organic granite/slate cobble, never plastic circles)
    const verts: Array<[number, number]> = [];
    const ptsN = 9;
    for (let k = 0; k < ptsN; k++) {
      const a = (k / ptsN) * Math.PI * 2;
      const wob =
        0.84 +
        0.16 * Math.sin(a * 2.0 + speckleSeed * 1.37) +
        0.09 * Math.cos(a * 3.0 - speckleSeed * 2.11);
      verts.push([Math.cos(a) * rx * wob, Math.sin(a) * ry * wob]);
    }
    const traceStonePath = (ctx: CanvasRenderingContext2D, scaleFactor = 1.0) => {
      ctx.beginPath();
      for (let k = 0; k < ptsN; k++) {
        const p0 = verts[k];
        const p1 = verts[(k + 1) % ptsN];
        const mx = ((p0[0] + p1[0]) * 0.5) * scaleFactor;
        const my = ((p0[1] + p1[1]) * 0.5) * scaleFactor;
        if (k === 0) {
          const pLast = verts[ptsN - 1];
          ctx.moveTo(((pLast[0] + p0[0]) * 0.5) * scaleFactor, ((pLast[1] + p0[1]) * 0.5) * scaleFactor);
        }
        ctx.quadraticCurveTo(p0[0] * scaleFactor, p0[1] * scaleFactor, mx, my);
      }
      ctx.closePath();
    };

    for (let ox = -512; ox <= 512; ox += 512) {
      if (px + ox + maxR < 0 || px + ox - maxR > 512) continue;
      for (let oy = -512; oy <= 512; oy += 512) {
        if (py + oy + maxR < 0 || py + oy - maxR > 512) continue;
        const cx = px + ox;
        const cy = py + oy;

        // Natural mineral albedo with soft contact edge & internal crystalline grain (no cartoon black outline)
        pebCtx.save();
        pebCtx.translate(cx, cy);
        pebCtx.rotate(ang);
        traceStonePath(pebCtx, 1.0);
        const sGrad = pebCtx.createLinearGradient(-rx * 0.6, -ry * 0.6, rx * 0.7, ry * 0.7);
        sGrad.addColorStop(0, `rgb(${Math.min(230, rgb[0] + 16)},${Math.min(230, rgb[1] + 15)},${Math.min(230, rgb[2] + 13)})`);
        sGrad.addColorStop(0.55, `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`);
        sGrad.addColorStop(1, `rgb(${Math.max(40, rgb[0] - 20)},${Math.max(40, rgb[1] - 20)},${Math.max(40, rgb[2] - 18)})`);
        pebCtx.fillStyle = sGrad;
        pebCtx.fill();
        pebCtx.strokeStyle = 'rgba(42, 39, 34, 0.22)';
        pebCtx.lineWidth = 0.85;
        pebCtx.stroke();

        // Mineral flecking & quartz veinlet inside larger stones
        if (rx > 4.5) {
          pebCtx.fillStyle = speckleSeed % 3 === 0 ? 'rgba(235, 232, 224, 0.22)' : 'rgba(54, 52, 48, 0.20)';
          pebCtx.fillRect(-rx * 0.34, -ry * 0.14, rx * 0.42, Math.max(1.2, ry * 0.18));
          pebCtx.fillStyle = 'rgba(220, 214, 202, 0.16)';
          pebCtx.fillRect(rx * 0.08, ry * 0.12, rx * 0.24, Math.max(1.0, ry * 0.14));
        }
        pebCtx.restore();

        // Subtle beveled river-worn height profile (flatter natural top instead of shiny bubble-wrap dome)
        pebHCtx.save();
        pebHCtx.translate(cx, cy);
        pebHCtx.rotate(ang);
        const hMid = Math.round(crownH * 0.88);
        const hEdge = Math.round(crownH * 0.56);
        traceStonePath(pebHCtx, 1.0);
        pebHCtx.fillStyle = `rgb(${hEdge},${hEdge},${hEdge})`;
        pebHCtx.fill();
        traceStonePath(pebHCtx, 0.78);
        pebHCtx.fillStyle = `rgb(${hMid},${hMid},${hMid})`;
        pebHCtx.fill();
        traceStonePath(pebHCtx, 0.48);
        pebHCtx.fillStyle = `rgb(${crownH},${crownH},${crownH})`;
        pebHCtx.fill();
        pebHCtx.restore();

        // Natural mineral roughness (granular matte-to-satin stone, zero plastic sphere sheen)
        pebRCtx.save();
        pebRCtx.translate(cx, cy);
        pebRCtx.rotate(ang);
        traceStonePath(pebRCtx, 0.92);
        pebRCtx.fillStyle = `rgb(${roughVal},${roughVal},${roughVal})`;
        pebRCtx.fill();
        pebRCtx.restore();
      }
    }
  };

  const pebbleTones: Array<[number, number, number]> = [
    [146, 142, 134], // Pale Himalayan quartzite
    [122, 126, 130], // Blue-grey river slate
    [156, 142, 122], // Warm sandstone shingle
    [108, 106, 102], // Weathered gneiss cobble
    [168, 160, 148], // Alpine granite pebble
    [138, 122, 104], // Ochre river stone
  ];

  // Fine coarse gravel bed (1100 grains)
  for (let i = 0; i < 1100; i++) {
    const gx = (i * 199 + (i % 17) * 23) % 512;
    const gy = (i * 311 + (i % 13) * 37) % 512;
    const rx = 2.0 + (i % 3.5);
    const ry = 1.6 + ((i * 3) % 2.8);
    const tone = pebbleTones[i % pebbleTones.length];
    const shade = 0.88 + ((i % 5) * 0.05);
    drawWrappedPebble(
      gx,
      gy,
      rx,
      ry,
      (i * 0.9) % Math.PI,
      [Math.round(tone[0] * shade), Math.round(tone[1] * shade), Math.round(tone[2] * shade)],
      118 + (i % 38),
      188 + (i % 40),
      i,
    );
  }
  // Medium water-worn river pebbles (460 stones)
  for (let i = 0; i < 460; i++) {
    const px = (i * 241 + (i % 19) * 31 + 17) % 512;
    const py = (i * 379 + (i % 23) * 19 + 11) % 512;
    const rx = 5.6 + (i % 8);
    const ry = 4.2 + ((i * 5) % 6);
    const tone = pebbleTones[(i * 7) % pebbleTones.length];
    const v = ((i * 13) % 24) - 12;
    drawWrappedPebble(
      px,
      py,
      rx,
      ry,
      (i * 1.17) % Math.PI,
      [tone[0] + v, tone[1] + v, tone[2] + v],
      152 + (i % 44),
      156 + (i % 42),
      i + 3,
    );
  }
  // Larger flat-topped river cobble stones (125 stones)
  for (let i = 0; i < 125; i++) {
    const px = (i * 283 + (i % 11) * 47 + 29) % 512;
    const py = (i * 409 + (i % 13) * 41 + 23) % 512;
    const rx = 11.5 + (i % 9);
    const ry = 8.5 + ((i * 3) % 7);
    const tone = pebbleTones[(i * 5 + 2) % pebbleTones.length];
    const v = ((i * 17) % 24) - 12;
    drawWrappedPebble(
      px,
      py,
      rx,
      ry,
      (i * 0.73) % Math.PI,
      [tone[0] + v, tone[1] + v, tone[2] + v],
      178 + (i % 44),
      140 + (i % 42),
      i + 9,
    );
  }
  const pebbleMap = register(pebC, true, 1, 1);
  const pebbleNormal = register(heightToNormalCanvas(pebHC, 1.45), false, 1, 1);
  const pebbleRough = register(pebRC, false, 1, 1);
  const pebbleAo = register(heightToAoCanvas(pebHC, 3, 1.25, 118), false, 1, 1);

  // 2. Hand-Dressed Nepali Quarry Slate & Buff Quartzite Flagstones (varied coursing, warm sandy-moss joints)
  const [cobbleC, cobbleCtx] = makeCanvas(512, 512);
  const [cobbleHC, cobbleHCtx] = makeCanvas(512, 512);
  const [cobbleRC, cobbleRCtx] = makeCanvas(512, 512);
  // Warm compacted sand-and-moss joint bed (replaces stark black grid lines)
  cobbleCtx.fillStyle = '#686357';
  cobbleCtx.fillRect(0, 0, 512, 512);
  cobbleHCtx.fillStyle = '#484848';
  cobbleHCtx.fillRect(0, 0, 512, 512);
  cobbleRCtx.fillStyle = '#e2e2e2';
  cobbleRCtx.fillRect(0, 0, 512, 512);

  // Subtle gritty sand & moss flecks inside the joints
  for (let m = 0; m < 1800; m++) {
    const mx = (m * 193 + (m % 23) * 17) % 512;
    const my = (m * 307 + (m % 19) * 29) % 512;
    cobbleCtx.fillStyle = m % 3 === 0 ? 'rgba(84, 98, 62, 0.34)' : 'rgba(136, 128, 112, 0.28)';
    cobbleCtx.fillRect(mx, my, 2 + (m % 3), 2);
  }

  const cobblePalette: Array<[number, number, number]> = [
    [152, 146, 134], // Warm Himalayan sandstone-slate
    [138, 137, 132], // Cool granite-grey slab
    [164, 155, 138], // Buff quartzite flagstone
    [129, 131, 125], // Deep river slate
    [146, 140, 126], // Ochre-weathered mica stone
  ];

  const rows = 8;
  const cellH = 512 / rows;
  const rowWidthPatterns = [
    [94, 72, 108, 80, 90, 68], // sums to 512
    [76, 102, 84, 96, 66, 88],
    [110, 68, 92, 74, 98, 70],
    [82, 88, 70, 104, 80, 88],
  ];

  for (let r = 0; r < rows; r++) {
    const widths = rowWidthPatterns[r % rowWidthPatterns.length];
    let curX = 0;
    for (let c = 0; c < widths.length; c++) {
      const cellW = widths[c];
      const hash = (r * 79 + c * 151 + 17) & 255;
      const tone = cobblePalette[(r * 3 + c * 5 + (hash % 3)) % cobblePalette.length];
      const v = (hash % 22) - 11;
      const warm = (hash % 10) - 5;
      const baseR = Math.min(206, Math.max(88, tone[0] + v + warm));
      const baseG = Math.min(202, Math.max(86, tone[1] + v + Math.floor(warm * 0.4)));
      const baseB = Math.min(194, Math.max(80, tone[2] + v - Math.floor(warm * 0.4)));

      const gap = 2.6;
      const x = curX + gap;
      const y = r * cellH + gap;
      const w = cellW - gap * 2;
      const h = cellH - gap * 2;

      const drawStoneShape = (
        ctx: CanvasRenderingContext2D,
        ox: number,
        oy: number,
        inset = 0,
      ) => {
        const sx = x + ox + inset;
        const sy = y + oy + inset;
        const sw = w - inset * 2;
        const sh = h - inset * 2;
        const j0 = ((hash % 5) - 2) * 0.9;
        const j1 = (((hash >> 2) % 5) - 2) * 0.9;
        const j2 = (((hash >> 4) % 5) - 2) * 0.9;
        const j3 = (((hash >> 6) % 5) - 2) * 0.9;
        const rad = 4.5;
        ctx.beginPath();
        ctx.moveTo(sx + rad + j0, sy);
        ctx.lineTo(sx + sw - rad + j1, sy + j0 * 0.4);
        ctx.quadraticCurveTo(sx + sw, sy, sx + sw, sy + rad);
        ctx.lineTo(sx + sw + j2 * 0.4, sy + sh - rad);
        ctx.quadraticCurveTo(sx + sw, sy + sh, sx + sw - rad + j2, sy + sh);
        ctx.lineTo(sx + rad + j3, sy + sh + j1 * 0.4);
        ctx.quadraticCurveTo(sx, sy + sh, sx, sy + sh - rad);
        ctx.lineTo(sx + j3 * 0.4, sy + rad);
        ctx.quadraticCurveTo(sx, sy, sx + rad + j0, sy);
        ctx.closePath();
      };

      for (const ox of [-512, 0, 512]) {
        if (x + ox + w < 0 || x + ox > 512) continue;
        // Subtle sunlit chisel stone face gradient
        const grad = cobbleCtx.createLinearGradient(x + ox, y, x + ox + w, y + h);
        grad.addColorStop(0, `rgb(${Math.min(220, baseR + 10)}, ${Math.min(218, baseG + 10)}, ${Math.min(212, baseB + 9)})`);
        grad.addColorStop(0.55, `rgb(${baseR}, ${baseG}, ${baseB})`);
        grad.addColorStop(1, `rgb(${Math.max(70, baseR - 12)}, ${Math.max(70, baseG - 12)}, ${Math.max(66, baseB - 10)})`);
        cobbleCtx.fillStyle = grad;
        drawStoneShape(cobbleCtx, ox, 0, 0);
        cobbleCtx.fill();

        // Crisp subtle top bevel glint + mineral mica flecking
        cobbleCtx.strokeStyle = 'rgba(255, 250, 238, 0.14)';
        cobbleCtx.lineWidth = 1.1;
        drawStoneShape(cobbleCtx, ox, 0, 1.0);
        cobbleCtx.stroke();

        for (let s = 0; s < 14; s++) {
          const sx = x + ox + ((hash * 13 + s * 29) % Math.max(6, Math.floor(w - 10))) + 5;
          const sy = y + ((hash * 19 + s * 17) % Math.max(6, Math.floor(h - 10))) + 5;
          cobbleCtx.fillStyle =
            s % 5 === 0
              ? 'rgba(76, 94, 56, 0.20)'
              : s % 2 === 0
                ? 'rgba(255, 250, 240, 0.10)'
                : 'rgba(65, 62, 56, 0.11)';
          cobbleCtx.fillRect(sx, sy, 3 + (s % 4), 2 + (s % 2));
        }

        // Height bevel (outer chamfer then flat worn stone top)
        const bhEdge = 148 + (hash % 30);
        const bhTop = 196 + (hash % 36);
        cobbleHCtx.fillStyle = `rgb(${bhEdge},${bhEdge},${bhEdge})`;
        drawStoneShape(cobbleHCtx, ox, 0, 0.4);
        cobbleHCtx.fill();
        cobbleHCtx.fillStyle = `rgb(${bhTop},${bhTop},${bhTop})`;
        drawStoneShape(cobbleHCtx, ox, 0, 3.0);
        cobbleHCtx.fill();

        // Natural satin stone roughness (worn centers slightly smoother 142-178)
        const rr = 144 + (hash % 36);
        cobbleRCtx.fillStyle = `rgb(${rr},${rr},${rr})`;
        drawStoneShape(cobbleRCtx, ox, 0, 0);
        cobbleRCtx.fill();
      }
      curX += cellW;
    }
  }
  const cobbleMap = register(cobbleC, true, 4, 4);
  const cobbleNormal = register(heightToNormalCanvas(cobbleHC, 2.25), false, 4, 4);
  const cobbleRough = register(cobbleRC, false, 4, 4);
  const cobbleAo = register(heightToAoCanvas(cobbleHC, 3, 1.35, 118), false, 4, 4);

  // 3. Real Weathered Newari *Dachi Appa* Kiln Terracotta Brick + Surkhi Mortar
  const [brickC, brickCtx] = makeCanvas(512, 512);
  const [brickHC, brickHCtx] = makeCanvas(512, 512);
  const [brickRC, brickRCtx] = makeCanvas(512, 512);
  brickCtx.fillStyle = '#8b7e72'; // Recessed weathered lime-sand mortar
  brickCtx.fillRect(0, 0, 512, 512);
  brickHCtx.fillStyle = '#383838';
  brickHCtx.fillRect(0, 0, 512, 512);
  brickRCtx.fillStyle = '#e5e5e5';
  brickRCtx.fillRect(0, 0, 512, 512);

  const bRows = 16;
  const bCols = 8;
  const bH = 512 / bRows;
  const bW = 512 / bCols;
  for (let r = 0; r < bRows; r++) {
    const off = (r % 2) * (bW * 0.5);
    for (let c = -1; c <= bCols; c++) {
      const hsh = (r * 59 + c * 101) & 255;
      const v = (hsh % 34) - 17;
      const soot = r > 12 || hsh % 11 === 0 ? -18 : 0;
      const cr = Math.max(60, 146 + v + soot);
      const cg = Math.max(28, 64 + Math.floor(v * 0.45) + Math.floor(soot * 0.6));
      const cb = Math.max(22, 46 + Math.floor(v * 0.35) + Math.floor(soot * 0.4));
      const bx = c * bW + off + 2;
      const by = r * bH + 2;
      brickCtx.fillStyle = `rgb(${cr}, ${cg}, ${cb})`;
      brickCtx.fillRect(bx, by, bW - 4, bH - 4);
      // Slight glaze sheen variation along top edge of fired brick
      brickCtx.fillStyle = 'rgba(255, 224, 195, 0.08)';
      brickCtx.fillRect(bx, by, bW - 4, 3);

      const bh = 185 + (hsh % 42);
      brickHCtx.fillStyle = `rgb(${bh},${bh},${bh})`;
      brickHCtx.fillRect(bx + 1, by + 1, bW - 6, bH - 6);

      const br = 158 + (hsh % 50);
      brickRCtx.fillStyle = `rgb(${br},${br},${br})`;
      brickRCtx.fillRect(bx, by, bW - 4, bH - 4);
    }
  }
  const brickMap = register(brickC, true, 2, 2);
  const brickNormal = register(heightToNormalCanvas(brickHC, 2.7), false, 2, 2);
  const brickRough = register(brickRC, false, 2, 2);
  const brickAo = register(heightToAoCanvas(brickHC, 3, 1.75), false, 2, 2);

  // 4. Natural Fine-Grained Chunar Sandstone Ashlar (warm buff mineral mottling, no wood-grain stripes)
  const [sandC, sandCtx] = makeCanvas(512, 512);
  const [sandHC, sandHCtx] = makeCanvas(512, 512);
  const [sandRC, sandRCtx] = makeCanvas(512, 512);
  sandCtx.fillStyle = '#b4a188';
  sandCtx.fillRect(0, 0, 512, 512);
  sandHCtx.fillStyle = '#888888';
  sandHCtx.fillRect(0, 0, 512, 512);
  sandRCtx.fillStyle = '#dadada';
  sandRCtx.fillRect(0, 0, 512, 512);

  for (let r = 0; r < 8; r++) {
    const off = (r % 2) * 64;
    for (let c = -1; c <= 4; c++) {
      const hsh = (r * 43 + c * 89) & 255;
      const v = (hsh % 18) - 9;
      const sx = c * 128 + off + 1;
      const sy = r * 64 + 1;
      sandCtx.fillStyle = `rgb(${208 + v}, ${184 + v}, ${152 + v})`;
      sandCtx.fillRect(sx, sy, 126, 62);

      // Subtle mineral grain flecks inside each stone slab (isotropic)
      for (let g = 0; g < 36; g++) {
        const gh = (hsh * 31 + g * 53) & 1023;
        const gx = sx + 4 + (gh % 118);
        const gy = sy + 4 + ((gh * 7) % 54);
        sandCtx.fillStyle =
          g % 3 === 0 ? 'rgba(138, 114, 86, 0.10)' : 'rgba(244, 232, 214, 0.11)';
        sandCtx.fillRect(gx, gy, 2 + (g % 2), 2);
      }

      const sh = 188 + (hsh % 30);
      sandHCtx.fillStyle = `rgb(${sh},${sh},${sh})`;
      sandHCtx.fillRect(sx + 1, sy + 1, 124, 60);
      const sr = 192 + (hsh % 34);
      sandRCtx.fillStyle = `rgb(${sr},${sr},${sr})`;
      sandRCtx.fillRect(sx, sy, 126, 62);
    }
  }
  const sandstoneMap = register(sandC, true, 2, 2);
  const sandstoneNormal = register(heightToNormalCanvas(sandHC, 1.5), false, 2, 2);
  const sandstoneRough = register(sandRC, false, 2, 2);
  const sandstoneAo = register(heightToAoCanvas(sandHC, 3, 1.25), false, 2, 2);

  // 4b. Crisp Lime-White Monument Stucco (Western White Peace Stupa & Sacred Plinths)
  const [wsC, wsCtx] = makeCanvas(512, 512);
  const [wsHC, wsHCtx] = makeCanvas(512, 512);
  const [wsRC, wsRCtx] = makeCanvas(512, 512);
  wsCtx.fillStyle = '#f5f1e7';
  wsCtx.fillRect(0, 0, 512, 512);
  wsHCtx.fillStyle = '#c8c8c8';
  wsHCtx.fillRect(0, 0, 512, 512);
  wsRCtx.fillStyle = '#cfcfcf';
  wsRCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 320; i++) {
    const hsh = (i * 97 + 31) & 4095;
    const x = (hsh * 17) % 512;
    const y = (hsh * 43) % 512;
    const r = 10 + (hsh % 26);
    const rg = wsCtx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, i % 2 === 0 ? 'rgba(255,254,250,0.08)' : 'rgba(218,210,194,0.08)');
    rg.addColorStop(1, 'rgba(245,241,231,0)');
    wsCtx.fillStyle = rg;
    wsCtx.beginPath();
    wsCtx.arc(x, y, r, 0, Math.PI * 2);
    wsCtx.fill();
  }
  for (let i = 0; i < 3600; i++) {
    const x = ((i * 73 + 19) % 512);
    const y = ((i * 137 + 41) % 512);
    const tone = (i * 29) % 100;
    wsCtx.fillStyle = tone > 50 ? 'rgba(255,255,255,0.09)' : 'rgba(182,174,160,0.08)';
    wsCtx.fillRect(x, y, 1.5, 1.5);
    const hv = 186 + (tone % 38);
    wsHCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
    wsHCtx.fillRect(x, y, 2, 2);
    const rv = 190 + (tone % 42);
    wsRCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    wsRCtx.fillRect(x, y, 2, 2);
  }
  const whiteStuccoMap = register(wsC, true, 2, 2);
  const whiteStuccoNormal = register(heightToNormalCanvas(wsHC, 0.9), false, 2, 2);
  const whiteStuccoRough = register(wsRC, false, 2, 2);

  // 5. Weathered Terracotta & Lichen *Jhingati* Scalloped Pagoda Roof Tiles
  const [roofC, roofCtx] = makeCanvas(256, 256);
  const [roofHC, roofHCtx] = makeCanvas(256, 256);
  roofCtx.fillStyle = '#4e271c';
  roofCtx.fillRect(0, 0, 256, 256);
  roofHCtx.fillStyle = '#606060';
  roofHCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 22) {
    for (let x = 0; x < 256; x += 16) {
      const v = ((x * 13 + y * 29) % 24) - 12;
      roofCtx.fillStyle = `rgb(${112 + v}, ${50 + Math.floor(v * 0.5)}, ${34 + Math.floor(v * 0.4)})`;
      roofCtx.fillRect(x + 1, y, 13, 20);
      roofCtx.fillStyle = 'rgba(20, 15, 10, 0.35)';
      roofCtx.fillRect(x + 14, y, 2, 22);
      if ((x + y) % 5 === 0) {
        roofCtx.fillStyle = 'rgba(84, 98, 56, 0.25)';
        roofCtx.fillRect(x + 3, y + 6, 6, 5);
      }
      roofHCtx.fillStyle = '#d8d8d8';
      roofHCtx.fillRect(x + 2, y + 1, 11, 18);
    }
    roofCtx.fillStyle = 'rgba(15, 8, 5, 0.4)';
    roofCtx.fillRect(0, y + 20, 256, 2);
    roofHCtx.fillStyle = '#282828';
    roofHCtx.fillRect(0, y + 20, 256, 2);
  }
  const roofTileMap = register(roofC, true, 4, 3);
  const roofTileNormal = register(heightToNormalCanvas(roofHC, 2.5), false, 4, 3);

  // 6. Dark Aged Oiled *Sal* Timber Wood Grain
  const [woodC, woodCtx] = makeCanvas(256, 256);
  const [woodHC, woodHCtx] = makeCanvas(256, 256);
  woodCtx.fillStyle = '#472c1b';
  woodCtx.fillRect(0, 0, 256, 256);
  woodHCtx.fillStyle = '#808080';
  woodHCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    const tone = ((y * 19 + ((y >> 3) * 11)) % 24) - 12;
    woodCtx.fillStyle = `rgb(${74 + tone}, ${46 + Math.floor(tone * 0.65)}, ${28 + Math.floor(tone * 0.45)})`;
    woodCtx.fillRect(0, y, 256, 3);
    const hv = 128 + tone * 3;
    woodHCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
    woodHCtx.fillRect(0, y, 256, 2);
  }
  for (let p = 0; p < 4; p++) {
    woodCtx.fillStyle = 'rgba(18, 10, 5, 0.48)';
    woodCtx.fillRect(0, p * 64, 256, 2);
    woodHCtx.fillStyle = '#262626';
    woodHCtx.fillRect(0, p * 64, 256, 2);
  }
  const woodMap = register(woodC, true, 1, 2);
  const woodNormal = register(heightToNormalCanvas(woodHC, 2.0), false, 1, 2);

  // 7. Continuous Longitudinal Fissured Tree Bark (512x512 seamless ridges, V-furrows, moss flecks & normal map)
  const [barkC, barkCtx] = makeCanvas(512, 512);
  const [barkHC, barkHCtx] = makeCanvas(512, 512);
  const barkRand = makeSeedRand(7701);
  barkCtx.fillStyle = '#4a3a2d';
  barkCtx.fillRect(0, 0, 512, 512);
  barkHCtx.fillStyle = '#7e7e7e';
  barkHCtx.fillRect(0, 0, 512, 512);

  // Soft organic bark plate mottling & faint moss patina wrapped cleanly
  for (let i = 0; i < 190; i++) {
    const mx = barkRand() * 512;
    const my = barkRand() * 512;
    const rx = 14 + barkRand() * 28;
    const ry = 54 + barkRand() * 110;
    const mCol =
      i % 7 === 0
        ? 'rgba(72, 92, 54, 0.16)'
        : i % 2 === 0
          ? 'rgba(98, 80, 62, 0.22)'
          : 'rgba(34, 25, 19, 0.24)';
    for (const ox of [-512, 0, 512]) {
      for (const oy of [-512, 0, 512]) {
        if (mx + ox < -rx || mx + ox > 512 + rx || my + oy < -ry || my + oy > 512 + ry) continue;
        barkCtx.fillStyle = mCol;
        barkCtx.beginPath();
        barkCtx.ellipse(mx + ox, my + oy, rx, ry, (barkRand() - 0.5) * 0.12, 0, Math.PI * 2);
        barkCtx.fill();
      }
    }
  }

  // Interlocking sinuous longitudinal bark plates & deep shadowed crevices
  for (let i = 0; i < 620; i++) {
    const bx = barkRand() * 512;
    const by = barkRand() * 512;
    const len = 95 + barkRand() * 230;
    const wid = 1.4 + barkRand() * 4.2;
    const sway = (barkRand() - 0.5) * 20;
    const isFurrow = i % 2 === 0;
    const alCol = isFurrow
      ? i % 4 === 0
        ? 'rgba(22, 16, 12, 0.62)'
        : 'rgba(36, 27, 20, 0.48)'
      : i % 5 === 0
        ? 'rgba(130, 108, 86, 0.36)'
        : 'rgba(104, 86, 68, 0.34)';
    const htCol = isFurrow ? 'rgba(32, 32, 32, 0.65)' : 'rgba(212, 212, 212, 0.44)';

    for (const ox of [-512, 0, 512]) {
      for (const oy of [-512, 0, 512]) {
        const sx = bx + ox;
        const sy = by + oy;
        if (sx < -32 || sx > 544 || sy < -len || sy > 512 + len) continue;
        barkCtx.strokeStyle = alCol;
        barkCtx.lineWidth = wid;
        barkCtx.lineCap = 'round';
        barkCtx.beginPath();
        barkCtx.moveTo(sx, sy);
        barkCtx.bezierCurveTo(sx + sway * 0.6, sy + len * 0.33, sx - sway * 0.4, sy + len * 0.68, sx + sway * 0.25, sy + len);
        barkCtx.stroke();

        barkHCtx.strokeStyle = htCol;
        barkHCtx.lineWidth = wid;
        barkHCtx.lineCap = 'round';
        barkHCtx.beginPath();
        barkHCtx.moveTo(sx, sy);
        barkHCtx.bezierCurveTo(sx + sway * 0.6, sy + len * 0.33, sx - sway * 0.4, sy + len * 0.68, sx + sway * 0.25, sy + len);
        barkHCtx.stroke();
      }
    }
  }
  const barkMap = register(barkC, true, 2, 2);
  const barkNormal = register(heightToNormalCanvas(barkHC, 2.7), false, 2, 2);

  // 7a. Smooth Copper-Mahogany Cherry & Maple Bark with Horizontal Lenticel Bands (512x512)
  const [chBarkC, chBarkCtx] = makeCanvas(512, 512);
  const chRand = makeSeedRand(7702);
  chBarkCtx.fillStyle = '#53382e';
  chBarkCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 240; i++) {
    const x = chRand() * 512;
    const y = chRand() * 512;
    const len = 80 + chRand() * 190;
    chBarkCtx.strokeStyle = i % 2 === 0 ? 'rgba(66, 44, 36, 0.34)' : 'rgba(96, 67, 54, 0.26)';
    chBarkCtx.lineWidth = 2 + chRand() * 4;
    for (const oy of [-512, 0, 512]) {
      chBarkCtx.beginPath();
      chBarkCtx.moveTo(x, y + oy);
      chBarkCtx.quadraticCurveTo(x + (chRand() - 0.5) * 10, y + oy + len * 0.5, x, y + oy + len);
      chBarkCtx.stroke();
    }
  }
  for (let i = 0; i < 320; i++) {
    const lx = chRand() * 512;
    const ly = chRand() * 512;
    const lw = 16 + chRand() * 58;
    const lh = 1.4 + chRand() * 3.0;
    const lCol = i % 3 === 0 ? 'rgba(154, 104, 72, 0.54)' : i % 3 === 1 ? 'rgba(124, 78, 54, 0.48)' : 'rgba(42, 26, 20, 0.52)';
    for (const ox of [-512, 0, 512]) {
      if (lx + ox < -lw || lx + ox > 512 + lw) continue;
      chBarkCtx.strokeStyle = lCol;
      chBarkCtx.lineWidth = lh;
      chBarkCtx.lineCap = 'round';
      chBarkCtx.beginPath();
      chBarkCtx.moveTo(lx + ox, ly);
      chBarkCtx.quadraticCurveTo(lx + ox + lw * 0.5, ly + (chRand() - 0.5) * 4, lx + ox + lw, ly + (chRand() - 0.5) * 2);
      chBarkCtx.stroke();
    }
  }
  const barkCherryMap = register(chBarkC, true, 2, 2);

  // 7b. Weathered Alpine Gneiss & Stratified Outcrop Rock PBR Maps (seamless 512x512 albedo, normal, roughness, AO)
  const [rockC, rockCtx] = makeCanvas(512, 512);
  const [rockHC, rockHCtx] = makeCanvas(512, 512);
  const [rockRC, rockRCtx] = makeCanvas(512, 512);
  rockCtx.fillStyle = '#696864';
  rockCtx.fillRect(0, 0, 512, 512);
  rockHCtx.fillStyle = '#848484';
  rockHCtx.fillRect(0, 0, 512, 512);
  rockRCtx.fillStyle = '#cccccc';
  rockRCtx.fillRect(0, 0, 512, 512);

  // Horizontal tectonic rock strata bands with gentle wave undulation
  for (let row = 0; row < 28; row++) {
    const baseY = (row / 28) * 512;
    const tone = ((row * 37) % 28) - 14;
    const bandR = 104 + tone + (row % 5 === 0 ? 12 : 0);
    const bandG = 102 + tone + (row % 5 === 0 ? 6 : 0);
    const bandB = 98 + tone;
    rockCtx.fillStyle = `rgba(${bandR},${bandG},${bandB},0.36)`;
    rockCtx.beginPath();
    rockCtx.moveTo(0, baseY);
    for (let x = 0; x <= 512; x += 32) {
      const wave = Math.sin((x / 512) * Math.PI * 2 + row * 0.7) * 5 + Math.cos((x / 512) * Math.PI * 4 - row) * 2.5;
      rockCtx.lineTo(x, baseY + wave);
    }
    rockCtx.lineTo(512, baseY + 22);
    rockCtx.lineTo(0, baseY + 22);
    rockCtx.closePath();
    rockCtx.fill();

    const hBand = 112 + ((row * 29) % 44);
    rockHCtx.fillStyle = `rgba(${hBand},${hBand},${hBand},0.32)`;
    rockHCtx.fillRect(0, baseY, 512, 16);
  }

  // Faceted granite/gneiss mineral blocks, iron-oxide weathering & alpine lichen spots (wrapped cleanly)
  for (let i = 0; i < 1400; i++) {
    const rx = (i * 157 + (i % 13) * 31) % 512;
    const ry = (i * 269 + (i % 17) * 23) % 512;
    const rw = 5 + (i % 20);
    const rh = 3 + ((i * 7) % 12);
    const ang = ((i % 11) - 5) * 0.14;
    const isRust = i % 13 === 0;
    const isLichen = i % 19 === 0;
    const isQuartz = i % 11 === 0;
    const col = isRust
      ? 'rgba(132, 92, 62, 0.24)'
      : isLichen
        ? 'rgba(98, 108, 64, 0.22)'
        : isQuartz
          ? 'rgba(176, 174, 168, 0.18)'
          : i % 2 === 0
            ? 'rgba(72, 74, 78, 0.24)'
            : 'rgba(132, 130, 124, 0.20)';
    const hVal = isQuartz ? 186 : i % 3 === 0 ? 74 : 154 + ((i * 19) % 55);
    const rVal = isQuartz ? 142 : i % 4 === 0 ? 236 : 178 + ((i * 13) % 48);

    for (let ox = -512; ox <= 512; ox += 512) {
      if (rx + ox + rw < 0 || rx + ox - rw > 512) continue;
      for (let oy = -512; oy <= 512; oy += 512) {
        if (ry + oy + rw < 0 || ry + oy - rw > 512) continue;
        rockCtx.save();
        rockCtx.translate(rx + ox, ry + oy);
        rockCtx.rotate(ang);
        rockCtx.fillStyle = col;
        rockCtx.fillRect(-rw / 2, -rh / 2, rw, rh);
        rockCtx.restore();

        rockHCtx.save();
        rockHCtx.translate(rx + ox, ry + oy);
        rockHCtx.rotate(ang);
        rockHCtx.fillStyle = `rgba(${hVal},${hVal},${hVal},0.46)`;
        rockHCtx.fillRect(-rw / 2, -rh / 2, rw, rh);
        rockHCtx.restore();

        rockRCtx.save();
        rockRCtx.translate(rx + ox, ry + oy);
        rockRCtx.rotate(ang);
        rockRCtx.fillStyle = `rgba(${rVal},${rVal},${rVal},0.35)`;
        rockRCtx.fillRect(-rw / 2, -rh / 2, rw, rh);
        rockRCtx.restore();
      }
    }
  }

  // Deep weathered tectonic fissures & frost-shattered joint cracks
  for (let c = 0; c < 68; c++) {
    const sx = (c * 131) % 512;
    const sy = (c * 211) % 512;
    const dx = 42 + (c % 5) * 22;
    const dy = ((c % 3) - 1) * 28 + 12;
    for (let ox = -512; ox <= 512; ox += 512) {
      for (let oy = -512; oy <= 512; oy += 512) {
        if (sx + ox < -140 || sx + ox > 650 || sy + oy < -140 || sy + oy > 650) continue;
        rockCtx.strokeStyle = c % 4 === 0 ? 'rgba(32, 30, 28, 0.56)' : 'rgba(46, 44, 42, 0.42)';
        rockCtx.lineWidth = c % 3 === 0 ? 2.2 : 1.3;
        rockCtx.beginPath();
        rockCtx.moveTo(sx + ox, sy + oy);
        rockCtx.bezierCurveTo(
          sx + ox + dx * 0.35,
          sy + oy + dy * 0.7,
          sx + ox + dx * 0.7,
          sy + oy - dy * 0.3,
          sx + ox + dx,
          sy + oy + dy,
        );
        rockCtx.stroke();

        rockHCtx.strokeStyle = 'rgba(28, 28, 28, 0.72)';
        rockHCtx.lineWidth = c % 3 === 0 ? 2.6 : 1.6;
        rockHCtx.beginPath();
        rockHCtx.moveTo(sx + ox, sy + oy);
        rockHCtx.bezierCurveTo(
          sx + ox + dx * 0.35,
          sy + oy + dy * 0.7,
          sx + ox + dx * 0.7,
          sy + oy - dy * 0.3,
          sx + ox + dx,
          sy + oy + dy,
        );
        rockHCtx.stroke();

        rockRCtx.strokeStyle = 'rgba(246, 246, 246, 0.65)';
        rockRCtx.lineWidth = 2.4;
        rockRCtx.beginPath();
        rockRCtx.moveTo(sx + ox, sy + oy);
        rockRCtx.bezierCurveTo(
          sx + ox + dx * 0.35,
          sy + oy + dy * 0.7,
          sx + ox + dx * 0.7,
          sy + oy - dy * 0.3,
          sx + ox + dx,
          sy + oy + dy,
        );
        rockRCtx.stroke();
      }
    }
  }
  const rockMap = register(rockC, true, 10, 4);
  const rockNormal = register(heightToNormalCanvas(rockHC, 2.8), false, 10, 4);
  const rockRough = register(rockRC, false, 10, 4);
  const rockAo = register(heightToAoCanvas(rockHC, 3, 1.7, 86), false, 10, 4);

  // 7c. Flowing Glacial Stream Ripple Normal Map
  const [watHC, watHCtx] = makeCanvas(256, 256);
  const watImg = watHCtx.createImageData(256, 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const u = (x / 256) * Math.PI * 2;
      const v = (y / 256) * Math.PI * 2;
      const wave =
        Math.sin(u * 4 + Math.cos(v * 2) * 1.4) * 0.45 +
        Math.cos(v * 6 - Math.sin(u * 3) * 1.2) * 0.35 +
        Math.sin((u + v) * 8) * 0.2;
      const lum = Math.max(0, Math.min(255, Math.round(128 + wave * 64)));
      const idx = (y * 256 + x) * 4;
      watImg.data[idx] = lum;
      watImg.data[idx + 1] = lum;
      watImg.data[idx + 2] = lum;
      watImg.data[idx + 3] = 255;
    }
  }
  watHCtx.putImageData(watImg, 0, 0);
  const waterNormal = register(heightToNormalCanvas(watHC, 1.4), false, 3, 24);

  // 7d. Dense Evergreen Deodar Spruce Canopy Texture (multi-tone conifer needle clusters + inner bough depth)
  const [pcC, pcCtx] = makeCanvas(256, 256);
  pcCtx.fillStyle = '#192918';
  pcCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) {
    const px = (i * 113 + (i % 13) * 17) % 256;
    const py = (i * 179 + (i % 19) * 23) % 256;
    const shade = (i % 7 === 0) ? 0.65 : 1.0;
    const g = Math.round((42 + ((i * 29) % 48)) * shade);
    pcCtx.strokeStyle = `rgba(${Math.round(g * 0.44)}, ${g}, ${Math.round(g * 0.4)}, 0.84)`;
    pcCtx.lineWidth = i % 3 === 0 ? 2.1 : 1.3;
    pcCtx.beginPath();
    pcCtx.moveTo(px, py);
    pcCtx.lineTo(px + ((i % 7) - 3) * 2.4, py + 6 + (i % 4));
    pcCtx.stroke();
  }
  const pineCanopyMap = register(pcC, true, 3, 2);

  // 8. Alpha-Cutout Botanical Foliage: Himalayan Deodar Cedar Needle Rosette Bough (512x512, rooted at uv.y=0)
  const [pineC, pineCtx] = makeCanvas(512, 512);
  pineCtx.clearRect(0, 0, 512, 512);
  const deodarRand = makeSeedRand(8101);
  pineCtx.lineCap = 'round';
  pineCtx.strokeStyle = '#4e3724';
  pineCtx.lineWidth = 10.5;
  pineCtx.beginPath();
  pineCtx.moveTo(256, 512);
  pineCtx.quadraticCurveTo(249, 320, 256, 118);
  pineCtx.stroke();
  const twigNodes: Array<{ x: number; y: number }> = [];
  for (let b = 0; b < 8; b++) {
    const t = b / 7;
    const by = 456 - t * 308;
    const dir = b % 2 === 0 ? -1 : 1;
    const span = (165 - t * 88) * (0.85 + deodarRand() * 0.25);
    const ex = 256 + dir * span;
    const ey = by - 46 - deodarRand() * 28;
    pineCtx.strokeStyle = '#5a412b';
    pineCtx.lineWidth = 6.2 - t * 2.8;
    pineCtx.beginPath();
    pineCtx.moveTo(256, by);
    pineCtx.quadraticCurveTo(256 + dir * span * 0.48, by - 12, ex, ey);
    pineCtx.stroke();
    for (let s = 1; s <= 5; s++) {
      const st = s / 5;
      twigNodes.push({
        x: THREE.MathUtils.lerp(256, ex, st),
        y: THREE.MathUtils.lerp(by, ey, st) - Math.sin(st * Math.PI) * 8,
      });
    }
  }
  for (let s = 0; s < 10; s++) {
    twigNodes.push({ x: 256 + (deodarRand() - 0.5) * 14, y: 468 - s * 39 });
  }
  // Clustered cedar needle rosettes around twig nodes (dark shadowed base -> sunlit glaucous tips)
  for (let layer = 0; layer < 2; layer++) {
    for (const node of twigNodes) {
      const nCount = layer === 0 ? 22 : 18;
      for (let n = 0; n < nCount; n++) {
        const ang = (n / nCount) * Math.PI * 2 + deodarRand() * 0.45;
        const len = (layer === 0 ? 28 : 22) + deodarRand() * 24;
        const tx = node.x + Math.cos(ang) * len;
        const ty = node.y + Math.sin(ang) * len * 0.85 - 6;
        const gBase = layer === 0 ? 58 + Math.floor(deodarRand() * 28) : 96 + Math.floor(deodarRand() * 44);
        pineCtx.strokeStyle = `rgb(${Math.round(gBase * 0.56)}, ${gBase}, ${Math.round(gBase * 0.48)})`;
        pineCtx.lineWidth = layer === 0 ? 3.2 : 2.3;
        pineCtx.beginPath();
        pineCtx.moveTo(node.x, node.y);
        pineCtx.quadraticCurveTo((node.x + tx) * 0.5, (node.y + ty) * 0.5 - 4, tx, ty);
        pineCtx.stroke();
      }
    }
  }
  const pineNeedlesMap = register(pineC, true, 1, 1, true);

  // 8b. Alpha-Cutout Detailed Cupressus Cypress Forked Branchlet & Scale-Plume Spray (512x512, rooted at uv.y=0)
  const [cypC, cypCtx] = makeCanvas(512, 512);
  cypCtx.clearRect(0, 0, 512, 512);
  const cypRand = makeSeedRand(8102);

  // Draw central cinnamon-umber woody shoot + sunlit rim rooted strictly at (256, 512)
  cypCtx.lineCap = 'round';
  cypCtx.strokeStyle = '#5a3f28';
  cypCtx.lineWidth = 10.5;
  cypCtx.beginPath();
  cypCtx.moveTo(256, 512);
  cypCtx.bezierCurveTo(248, 392, 263, 250, 256, 108);
  cypCtx.stroke();

  cypCtx.strokeStyle = '#7d5b3b';
  cypCtx.lineWidth = 3.2;
  cypCtx.beginPath();
  cypCtx.moveTo(253, 506);
  cypCtx.bezierCurveTo(245, 392, 260, 250, 254, 114);
  cypCtx.stroke();

  interface CypShootNode {
    x: number;
    y: number;
    ang: number;
    scale: number;
    layerShift: number;
  }
  const cypShootNodes: CypShootNode[] = [];

  // 8 ascending curved lateral woody branchlets + forked sub-twigs
  for (let b = 0; b < 8; b++) {
    const t = b / 7;
    const dir = b % 2 === 0 ? -1 : 1;
    const baseY = 468 - t * 296;
    const spanX = (86 - t * 44) * (0.9 + cypRand() * 0.22);
    const riseY = 88 - t * 34;
    const midX = 256 + dir * spanX * 0.56;
    const midY = baseY - riseY * 0.42;
    const endX = 256 + dir * spanX;
    const endY = baseY - riseY;

    cypCtx.strokeStyle = '#5c4129';
    cypCtx.lineWidth = 6.2 - t * 3.0;
    cypCtx.beginPath();
    cypCtx.moveTo(256, baseY);
    cypCtx.quadraticCurveTo(midX, midY + 10, endX, endY);
    cypCtx.stroke();

    cypCtx.strokeStyle = '#7c5b3c';
    cypCtx.lineWidth = 1.9 - t * 0.8;
    cypCtx.beginPath();
    cypCtx.moveTo(256, baseY - 1);
    cypCtx.quadraticCurveTo(midX, midY + 8, endX, endY - 1);
    cypCtx.stroke();

    const brAng = Math.atan2(endX - 256, -(endY - baseY));
    cypShootNodes.push(
      { x: midX, y: midY, ang: brAng * 0.72, scale: 0.92 - t * 0.25, layerShift: 0 },
      { x: endX, y: endY, ang: brAng * 0.82, scale: 1.02 - t * 0.30, layerShift: 1 },
    );

    // Forked ascending sub-twiglet off each lateral branchlet
    for (const forkSide of [-1, 1]) {
      const fAng = brAng + forkSide * 0.36;
      const fLen = (48 - t * 18) * (0.85 + cypRand() * 0.25);
      const origX = forkSide < 0 ? midX : (midX + endX) * 0.54;
      const origY = forkSide < 0 ? midY : (midY + endY) * 0.54;
      const fx = origX + Math.sin(fAng) * fLen;
      const fy = origY - Math.cos(fAng) * fLen;
      cypCtx.strokeStyle = '#654930';
      cypCtx.lineWidth = 2.6 - t * 1.1;
      cypCtx.beginPath();
      cypCtx.moveTo(origX, origY);
      cypCtx.quadraticCurveTo((origX + fx) * 0.5, (origY + fy) * 0.5 + 4, fx, fy);
      cypCtx.stroke();
      cypShootNodes.push({
        x: fx,
        y: fy,
        ang: fAng * 0.8,
        scale: 0.82 - t * 0.24,
        layerShift: forkSide > 0 ? 1 : 0,
      });
    }
  }
  // Apical shoot nodes along the top spine
  for (let a = 0; a < 5; a++) {
    const at = a / 4;
    cypShootNodes.push({
      x: 256 + (cypRand() - 0.5) * 14,
      y: 235 - at * 135,
      ang: (cypRand() - 0.5) * 0.24,
      scale: 0.86 - at * 0.28,
      layerShift: 1,
    });
  }

  // Paint feathered cypress scale-leaf sprays strictly anchored onto branchlet nodes
  const drawCypressPlume = (cx: number, cy: number, ang: number, len: number, palette: string[]) => {
    cypCtx.save();
    cypCtx.translate(cx, cy);
    cypCtx.rotate(ang);
    cypCtx.lineCap = 'round';

    // Central woody-green shoot rachis
    cypCtx.strokeStyle = palette[0];
    cypCtx.lineWidth = 3.0;
    cypCtx.beginPath();
    cypCtx.moveTo(0, 0);
    cypCtx.quadraticCurveTo(len * 0.06, -len * 0.52, 0, -len);
    cypCtx.stroke();

    const sprays = 9;
    for (let k = 0; k < sprays; k++) {
      const kt = 0.08 + (k / (sprays - 1)) * 0.86;
      const ky = -len * kt;
      const spread = (1 - kt * 0.62) * len * 0.36;
      const col = palette[Math.min(palette.length - 1, Math.floor(kt * palette.length))];
      for (const side of [-1, 1]) {
        cypCtx.strokeStyle = col;
        cypCtx.lineWidth = 2.9 - kt * 1.4;
        cypCtx.beginPath();
        cypCtx.moveTo(0, ky);
        cypCtx.quadraticCurveTo(side * spread * 0.55, ky - 7, side * spread, ky - 17);
        cypCtx.stroke();

        // Fine overlapping scale-needle sub-tufts for crisp botanical silhouette
        cypCtx.strokeStyle = palette[Math.min(palette.length - 1, Math.floor(kt * palette.length) + 1)];
        cypCtx.lineWidth = 1.9 - kt * 0.8;
        cypCtx.beginPath();
        cypCtx.moveTo(side * spread * 0.45, ky - 5);
        cypCtx.lineTo(side * spread * 0.85, ky - 19);
        cypCtx.stroke();
      }
    }
    cypCtx.restore();
  };

  const cypDeepPalette = ['#2d542d', '#3b6a38', '#4c7e45', '#5f9453'];
  const cypMidPalette = ['#396837', '#4b7e44', '#609653', '#77ad64'];
  const cypSunPalette = ['#4b7d44', '#639754', '#7db268', '#98cb7c'];

  // 2 layered sprays per woody shoot node (back shaded plume + forward sunlit plume)
  for (let layer = 0; layer < 2; layer++) {
    for (let ni = 0; ni < cypShootNodes.length; ni++) {
      const node = cypShootNodes[ni];
      const count = layer === 0 ? 3 : 3;
      for (let s = 0; s < count; s++) {
        const fan = (s - 1) * 0.28 + (cypRand() - 0.5) * 0.14;
        const plumeLen = (48 + cypRand() * 28) * node.scale;
        const pal =
          layer === 0
            ? cypDeepPalette
            : node.layerShift > 0 || s === 1
              ? cypSunPalette
              : cypMidPalette;
        drawCypressPlume(
          node.x + (s - 1) * 3.5,
          node.y + (layer === 0 ? 3 : 0),
          node.ang + fan,
          plumeLen,
          pal,
        );
      }
    }
  }

  // Tiny faceted warm-brown woody cypress cones nestled at inner branch forks
  for (let ci = 0; ci < 6; ci++) {
    const node = cypShootNodes[(ci * 3) % cypShootNodes.length];
    const cx = THREE.MathUtils.clamp(node.x + (ci % 2 === 0 ? -4 : 4), 170, 342);
    const cy = THREE.MathUtils.clamp(node.y + 8, 160, 445);
    cypCtx.save();
    cypCtx.translate(cx, cy);
    cypCtx.fillStyle = '#6c4b2d';
    cypCtx.beginPath();
    cypCtx.ellipse(0, 0, 5.2, 6.8, (ci % 2 === 0 ? -1 : 1) * 0.25, 0, Math.PI * 2);
    cypCtx.fill();
    cypCtx.strokeStyle = '#926c47';
    cypCtx.lineWidth = 1.1;
    cypCtx.beginPath();
    cypCtx.moveTo(-3.5, -1);
    cypCtx.lineTo(3.5, -1);
    cypCtx.moveTo(-3.5, 2.2);
    cypCtx.lineTo(3.5, 2.2);
    cypCtx.stroke();
    cypCtx.restore();
  }
  const cypressFoliageMap = register(cypC, true, 1, 1, true);

  // 9. Hyper-Detailed Alpha-Cutout Pinnate Coconut Palm Frond (512x1024: stout petiole base -> tapering rachis -> 76 pairs of veined leaflets)
  const [palmC, palmCtx] = makeCanvas(512, 1024);
  const palmRand = makeSeedRand(7409);
  palmCtx.clearRect(0, 0, 512, 1024);
  palmCtx.lineCap = 'round';
  palmCtx.lineJoin = 'round';

  // Fibrous olive-brown clasping petiole base (bottom 15% of frond: y = 870..1024) -> tapering golden-olive rachis spine
  for (let s = 0; s < 32; s++) {
    const t0 = s / 32;
    const t1 = (s + 1) / 32;
    const y0 = 1020 - t0 * 996;
    const y1 = 1020 - t1 * 996;
    const tMid = (t0 + t1) * 0.5;
    const lw = tMid < 0.14 ? THREE.MathUtils.lerp(24, 15, tMid / 0.14) : THREE.MathUtils.lerp(15, 2.5, (tMid - 0.14) / 0.86);
    const r = Math.round(THREE.MathUtils.lerp(116, 134, tMid));
    const g = Math.round(THREE.MathUtils.lerp(96, 152, Math.min(1, tMid * 1.8)));
    const b = Math.round(THREE.MathUtils.lerp(48, 56, tMid));
    palmCtx.strokeStyle = `rgb(${r},${g},${b})`;
    palmCtx.lineWidth = lw;
    palmCtx.beginPath();
    palmCtx.moveTo(256, y0);
    palmCtx.lineTo(256, y1);
    palmCtx.stroke();

    // Sunlit ridge highlight along rachis spine
    palmCtx.strokeStyle = 'rgba(218, 226, 134, 0.36)';
    palmCtx.lineWidth = Math.max(1.2, lw * 0.28);
    palmCtx.beginPath();
    palmCtx.moveTo(256 - lw * 0.14, y0);
    palmCtx.lineTo(256 - lw * 0.14, y1);
    palmCtx.stroke();
  }

  // Fibrous burlap-like coir strands fringing the lower petiole sheath
  for (let f = 0; f < 26; f++) {
    const side = f % 2 === 0 ? -1 : 1;
    const sy = 905 + palmRand() * 112;
    const sx = 256 + side * (8 + palmRand() * 8);
    palmCtx.strokeStyle = f % 3 === 0 ? 'rgba(92, 62, 30, 0.72)' : 'rgba(138, 102, 54, 0.62)';
    palmCtx.lineWidth = 1.6 + palmRand() * 1.4;
    palmCtx.beginPath();
    palmCtx.moveTo(sx, sy);
    palmCtx.quadraticCurveTo(sx + side * (16 + palmRand() * 18), sy - 10, sx + side * (26 + palmRand() * 20), sy - 24);
    palmCtx.stroke();
  }

  // 76 pairs of crisp sword-shaped pinnate leaflets (pinnae) attached directly to the central rachis (x=256)
  for (let i = 0; i < 76; i++) {
    const t = i / 75;
    const y = 875 - t * 848; // leaflets begin cleanly above the 15% woody petiole stalk!
    const env = Math.sin(Math.pow(t, 0.56) * Math.PI * 0.88 + 0.16);
    const baseSpan = (38 + 206 * env) * (0.94 + palmRand() * 0.12);
    for (const side of [-1, 1]) {
      // Natural wind-split gap occasionally near outer half
      if (t > 0.45 && palmRand() < 0.06) continue;
      const span = baseSpan * (0.95 + palmRand() * 0.1);
      const liftY = 24 + (1 - t) * 12 + (palmRand() - 0.5) * 8;
      const droopY = 34 + t * 14 + (palmRand() - 0.5) * 12;

      // Rich emerald-to-sun-lime leaflet gradient
      const lg = palmCtx.createLinearGradient(256, y, 256 + side * span, y + droopY);
      const shadeBoost = (palmRand() - 0.5) * 14;
      const darkG = Math.round(78 + t * 22 + shadeBoost);
      const midG = Math.round(112 + t * 28 + shadeBoost);
      const tipG = Math.round(138 + t * 26 + shadeBoost);
      lg.addColorStop(0, `rgb(${Math.round(darkG * 0.56)}, ${darkG}, ${Math.round(darkG * 0.30)})`);
      lg.addColorStop(0.52, `rgb(${Math.round(midG * 0.54)}, ${midG}, ${Math.round(midG * 0.30)})`);
      lg.addColorStop(1, `rgb(${Math.round(tipG * 0.62)}, ${tipG}, ${Math.round(tipG * 0.32)})`);

      // Subtle leaflet collar darkening where pinna joins rachis
      palmCtx.fillStyle = '#5c722c';
      palmCtx.beginPath();
      palmCtx.ellipse(256 + side * 4, y + 1, 5, 3, 0, 0, Math.PI * 2);
      palmCtx.fill();

      palmCtx.fillStyle = lg;
      palmCtx.beginPath();
      palmCtx.moveTo(256, y - 3);
      palmCtx.quadraticCurveTo(
        256 + side * span * 0.48,
        y - liftY,
        256 + side * span,
        y + droopY,
      );
      palmCtx.quadraticCurveTo(
        256 + side * span * 0.46,
        y - liftY * 0.18 + 7,
        256,
        y + 5.5,
      );
      palmCtx.closePath();
      palmCtx.fill();

      // Prominent pale chartreuse central midrib vein running full length of each leaflet
      palmCtx.strokeStyle = 'rgba(196, 224, 120, 0.52)';
      palmCtx.lineWidth = 1.45;
      palmCtx.beginPath();
      palmCtx.moveTo(256, y + 1);
      palmCtx.quadraticCurveTo(
        256 + side * span * 0.48,
        y - liftY * 0.58 + 2,
        256 + side * span * 0.96,
        y + droopY * 0.94,
      );
      palmCtx.stroke();
    }
  }
  const palmFrondMap = register(palmC, true, 1, 1, true);

  // 9b. Coconut Palm Ringed Trunk Bark + Normal Map (512x512)
  const [pBarkC, pBarkCtx] = makeCanvas(512, 512);
  const [pBarkHC, pBarkHCtx] = makeCanvas(512, 512);
  const pBarkRand = makeSeedRand(7411);
  pBarkCtx.fillStyle = '#6f5b47';
  pBarkCtx.fillRect(0, 0, 512, 512);
  pBarkHCtx.fillStyle = '#7e7e7e';
  pBarkHCtx.fillRect(0, 0, 512, 512);

  // Rhythmic horizontal annular leaf-scar rings
  const ringBandCount = 12;
  const bandH = 512 / ringBandCount;
  for (let b = 0; b < ringBandCount; b++) {
    const y0 = b * bandH;
    const toneShift = Math.round((pBarkRand() - 0.5) * 16);
    const rg = pBarkCtx.createLinearGradient(0, y0, 0, y0 + bandH);
    rg.addColorStop(0, `rgb(${94 + toneShift},${76 + toneShift},${60 + toneShift})`);
    rg.addColorStop(0.22, `rgb(${124 + toneShift},${106 + toneShift},${88 + toneShift})`);
    rg.addColorStop(0.76, `rgb(${112 + toneShift},${94 + toneShift},${76 + toneShift})`);
    rg.addColorStop(1, `rgb(${76 + toneShift},${60 + toneShift},${46 + toneShift})`);
    pBarkCtx.fillStyle = rg;
    pBarkCtx.fillRect(0, y0, 512, bandH);

    const hg = pBarkHCtx.createLinearGradient(0, y0, 0, y0 + bandH);
    hg.addColorStop(0, '#444444');
    hg.addColorStop(0.18, '#cacaca');
    hg.addColorStop(0.84, '#929292');
    hg.addColorStop(1, '#3e3e3e');
    pBarkHCtx.fillStyle = hg;
    pBarkHCtx.fillRect(0, y0, 512, bandH);

    // Wavy horizontal scar lip
    pBarkCtx.strokeStyle = 'rgba(42, 32, 22, 0.55)';
    pBarkCtx.lineWidth = 2.2;
    pBarkCtx.beginPath();
    for (let x = 0; x <= 512; x += 16) {
      const yy = y0 + 2 + Math.sin(x * 0.049 + b * 1.3) * 2.5;
      if (x === 0) pBarkCtx.moveTo(x, yy);
      else pBarkCtx.lineTo(x, yy);
    }
    pBarkCtx.stroke();
  }
  // Vertical fibrous palm-wood grain cracks & silver-grey weathered flecks
  for (let i = 0; i < 900; i++) {
    const x = pBarkRand() * 512;
    const y = pBarkRand() * 512;
    const len = 10 + pBarkRand() * 28;
    const isDark = i % 3 !== 0;
    pBarkCtx.strokeStyle = isDark ? 'rgba(46, 35, 24, 0.38)' : 'rgba(164, 152, 134, 0.28)';
    pBarkCtx.lineWidth = 1.0 + pBarkRand() * 1.6;
    pBarkCtx.beginPath();
    pBarkCtx.moveTo(x, y);
    pBarkCtx.lineTo(x + (pBarkRand() - 0.5) * 4, y + len);
    pBarkCtx.stroke();

    pBarkHCtx.strokeStyle = isDark ? 'rgba(40, 40, 40, 0.35)' : 'rgba(210, 210, 210, 0.28)';
    pBarkHCtx.lineWidth = 1.2;
    pBarkHCtx.beginPath();
    pBarkHCtx.moveTo(x, y);
    pBarkHCtx.lineTo(x, y + len);
    pBarkHCtx.stroke();
  }
  const palmBarkMap = register(pBarkC, true, 1, 1);
  const palmBarkNormal = register(heightToNormalCanvas(pBarkHC, 2.8), false, 1, 1);

  // 9c. Woven Coconut Palm Crownshaft Stipule Fiber Texture (256x256)
  const [pFibC, pFibCtx] = makeCanvas(256, 256);
  const pFibRand = makeSeedRand(7419);
  pFibCtx.fillStyle = '#5c4c2a';
  pFibCtx.fillRect(0, 0, 256, 256);
  // Subtle olive-green vertical vascular sheath ribs underneath woven brown coir matting
  for (let x = 0; x < 256; x += 6) {
    pFibCtx.strokeStyle = 'rgba(98, 122, 52, 0.38)';
    pFibCtx.lineWidth = 2.5;
    pFibCtx.beginPath();
    pFibCtx.moveTo(x, 0);
    pFibCtx.lineTo(x, 256);
    pFibCtx.stroke();
  }
  for (let i = 0; i < 420; i++) {
    const x = pFibRand() * 256;
    const y = pFibRand() * 256;
    const dir = i % 2 === 0 ? 1 : -1;
    pFibCtx.strokeStyle = i % 3 === 0 ? 'rgba(138, 106, 58, 0.65)' : 'rgba(54, 38, 20, 0.58)';
    pFibCtx.lineWidth = 1.2 + pFibRand() * 1.4;
    pFibCtx.beginPath();
    pFibCtx.moveTo(x - 16, y - dir * 16);
    pFibCtx.lineTo(x + 16, y + dir * 16);
    pFibCtx.stroke();
  }
  const palmCrownFiberMap = register(pFibC, true, 1, 1);

  // 9d. Coconut Husk Coir Texture + Normal Map (256x256 neutral warm tone so vertexColors tint green/gold/russet!)
  const [cocoC, cocoCtx] = makeCanvas(256, 256);
  const [cocoHC, cocoHCtx] = makeCanvas(256, 256);
  const cocoRand = makeSeedRand(7427);
  cocoCtx.fillStyle = '#d4cab8';
  cocoCtx.fillRect(0, 0, 256, 256);
  cocoHCtx.fillStyle = '#808080';
  cocoHCtx.fillRect(0, 0, 256, 256);
  // Subtle natural skin mottling + fibrous longitudinal striations
  for (let i = 0; i < 240; i++) {
    const x = cocoRand() * 256;
    const y = cocoRand() * 256;
    cocoCtx.fillStyle = i % 2 === 0 ? 'rgba(182, 162, 128, 0.24)' : 'rgba(232, 224, 205, 0.20)';
    cocoCtx.beginPath();
    cocoCtx.ellipse(x, y, 4 + cocoRand() * 10, 10 + cocoRand() * 18, 0, 0, Math.PI * 2);
    cocoCtx.fill();
  }
  for (let i = 0; i < 720; i++) {
    const x = cocoRand() * 256;
    const y = cocoRand() * 256;
    const len = 14 + cocoRand() * 28;
    const lean = (cocoRand() - 0.5) * 5;
    cocoCtx.strokeStyle = i % 3 === 0 ? 'rgba(136, 114, 82, 0.34)' : 'rgba(244, 236, 218, 0.28)';
    cocoCtx.lineWidth = 0.9 + cocoRand() * 1.1;
    cocoCtx.beginPath();
    cocoCtx.moveTo(x, y);
    cocoCtx.lineTo(x + lean, y + len);
    cocoCtx.stroke();

    cocoHCtx.strokeStyle = i % 2 === 0 ? 'rgba(205, 205, 205, 0.45)' : 'rgba(65, 65, 65, 0.45)';
    cocoHCtx.lineWidth = 1.0;
    cocoHCtx.beginPath();
    cocoHCtx.moveTo(x, y);
    cocoHCtx.lineTo(x + lean, y + len);
    cocoHCtx.stroke();
  }
  const coconutHuskMap = register(cocoC, true, 1, 1);
  const coconutHuskNormal = register(heightToNormalCanvas(cocoHC, 2.2), false, 1, 1);

  // 10. Weathered Expedition Timber Shipping Crate (512x512 natural pine grain, knots, bevel plank seams & stencil)
  const [crateC, crateCtx] = makeCanvas(512, 512);
  const [crateHC, crateHCtx] = makeCanvas(512, 512);
  const crateRand = makeSeedRand(3017);
  crateCtx.fillStyle = '#92704a';
  crateCtx.fillRect(0, 0, 512, 512);
  crateHCtx.fillStyle = '#929292';
  crateHCtx.fillRect(0, 0, 512, 512);
  const plankCount = 7;
  const plankH = 512 / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const py = p * plankH;
    const toneShift = ((p * 37) % 18) - 9;
    crateCtx.fillStyle = `rgb(${146 + toneShift}, ${112 + Math.floor(toneShift * 0.7)}, ${74 + Math.floor(toneShift * 0.5)})`;
    crateCtx.fillRect(0, py + 2, 512, plankH - 3);
    // Fine horizontal pine wood fibers & knots
    for (let g = 0; g < 24; g++) {
      const gy = py + 4 + (g / 24) * (plankH - 8);
      const wave = (crateRand() - 0.5) * 4;
      crateCtx.strokeStyle = g % 3 === 0 ? 'rgba(68, 45, 24, 0.22)' : 'rgba(214, 182, 140, 0.14)';
      crateCtx.lineWidth = 1.2 + crateRand() * 1.4;
      crateCtx.beginPath();
      crateCtx.moveTo(0, gy);
      crateCtx.bezierCurveTo(170, gy + wave, 340, gy - wave, 512, gy);
      crateCtx.stroke();
      const gh = g % 3 === 0 ? 114 : 158;
      crateHCtx.strokeStyle = `rgba(${gh},${gh},${gh},0.42)`;
      crateHCtx.lineWidth = 1.5;
      crateHCtx.beginPath();
      crateHCtx.moveTo(0, gy);
      crateHCtx.lineTo(512, gy);
      crateHCtx.stroke();
    }
    if (p % 2 === 1) {
      const kx = 96 + ((p * 131) % 320);
      const ky = py + plankH * 0.52;
      crateCtx.fillStyle = 'rgba(62, 40, 22, 0.42)';
      crateCtx.beginPath();
      crateCtx.ellipse(kx, ky, 14, 6, 0.08, 0, Math.PI * 2);
      crateCtx.fill();
      crateHCtx.fillStyle = '#585858';
      crateHCtx.beginPath();
      crateHCtx.ellipse(kx, ky, 13, 5, 0.08, 0, Math.PI * 2);
      crateHCtx.fill();
    }
    // Deep tongue-and-groove shadow seam between planks
    crateCtx.fillStyle = 'rgba(38, 25, 14, 0.65)';
    crateCtx.fillRect(0, py, 512, 3);
    crateCtx.fillStyle = 'rgba(255, 232, 198, 0.10)';
    crateCtx.fillRect(0, py + 3, 512, 2);
    crateHCtx.fillStyle = '#2e2e2e';
    crateHCtx.fillRect(0, py, 512, 3);
  }
  // Subtle weathered cargo stencil in matte charcoal ink
  crateCtx.save();
  crateCtx.fillStyle = 'rgba(32, 26, 20, 0.62)';
  crateCtx.font = 'bold 34px monospace';
  crateCtx.textAlign = 'center';
  crateCtx.fillText('KTM · 04', 256, 238);
  crateCtx.font = 'bold 17px monospace';
  crateCtx.fillStyle = 'rgba(38, 30, 22, 0.50)';
  crateCtx.fillText('EXPEDITION · NEPAL', 256, 266);
  crateCtx.strokeStyle = 'rgba(42, 34, 24, 0.40)';
  crateCtx.lineWidth = 3;
  crateCtx.strokeRect(148, 194, 216, 90);
  crateCtx.restore();
  const crateFaceMap = register(crateC, true, 1, 1, true);
  const crateNormal = register(heightToNormalCanvas(crateHC, 2.3), false, 1, 1, true);

  // 11. Architectural Smoked Curtain-Wall Glass & Iron Mullions
  const [glassC, glassCtx] = makeCanvas(256, 256);
  const gGrad = glassCtx.createLinearGradient(0, 0, 256, 256);
  gGrad.addColorStop(0, '#1e2f3d');
  gGrad.addColorStop(0.5, '#354f63');
  gGrad.addColorStop(1, '#16232e');
  glassCtx.fillStyle = gGrad;
  glassCtx.fillRect(0, 0, 256, 256);
  glassCtx.strokeStyle = '#222830';
  glassCtx.lineWidth = 10;
  glassCtx.strokeRect(5, 5, 246, 246);
  glassCtx.lineWidth = 5;
  glassCtx.beginPath();
  glassCtx.moveTo(128, 0);
  glassCtx.lineTo(128, 256);
  glassCtx.moveTo(0, 128);
  glassCtx.lineTo(256, 128);
  glassCtx.stroke();
  const windowGlassMap = register(glassC, true, 1, 1);

  // 12. Traditional Nepali Dhaka Geometric Textile Pattern
  const [dhakaC, dhakaCtx] = makeCanvas(256, 256);
  dhakaCtx.fillStyle = '#7c1919';
  dhakaCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 32) {
      dhakaCtx.fillStyle = '#c98821';
      dhakaCtx.beginPath();
      dhakaCtx.moveTo(x + 16, y + 2);
      dhakaCtx.lineTo(x + 30, y + 16);
      dhakaCtx.lineTo(x + 16, y + 30);
      dhakaCtx.lineTo(x + 2, y + 16);
      dhakaCtx.closePath();
      dhakaCtx.fill();

      dhakaCtx.fillStyle = '#e5ded2';
      dhakaCtx.fillRect(x + 12, y + 12, 8, 8);
      dhakaCtx.fillStyle = '#181e28';
      dhakaCtx.fillRect(x + 14, y + 14, 4, 4);
    }
  }
  const dhakaMap = register(dhakaC, true, 2, 1);

  // 13. Swayambhu Wisdom Eyes Harmika Face (weathered gilt brass + mineral pigments)
  const [eyesC, eyesCtx] = makeCanvas(256, 128);
  eyesCtx.fillStyle = '#c89228';
  eyesCtx.fillRect(0, 0, 256, 128);
  eyesCtx.strokeStyle = '#684411';
  eyesCtx.lineWidth = 6;
  eyesCtx.strokeRect(4, 4, 248, 120);
  for (const cx of [74, 182]) {
    eyesCtx.fillStyle = '#f3ede2';
    eyesCtx.beginPath();
    eyesCtx.ellipse(cx, 54, 34, 16, 0, 0, Math.PI * 2);
    eyesCtx.fill();
    eyesCtx.strokeStyle = '#1d222b';
    eyesCtx.lineWidth = 4;
    eyesCtx.stroke();

    eyesCtx.fillStyle = '#1d222b';
    eyesCtx.beginPath();
    eyesCtx.arc(cx, 54, 10, 0, Math.PI * 2);
    eyesCtx.fill();

    eyesCtx.strokeStyle = '#1d222b';
    eyesCtx.lineWidth = 5;
    eyesCtx.beginPath();
    eyesCtx.moveTo(cx - 32, 32);
    eyesCtx.quadraticCurveTo(cx, 18, cx + 32, 32);
    eyesCtx.stroke();
  }
  eyesCtx.fillStyle = '#9e2323';
  eyesCtx.beginPath();
  eyesCtx.arc(128, 30, 8, 0, Math.PI * 2);
  eyesCtx.fill();
  eyesCtx.strokeStyle = '#1d222b';
  eyesCtx.lineWidth = 5;
  eyesCtx.beginPath();
  eyesCtx.arc(128, 84, 10, 0, Math.PI * 1.5);
  eyesCtx.stroke();
  eyesCtx.beginPath();
  eyesCtx.moveTo(128, 94);
  eyesCtx.quadraticCurveTo(136, 112, 118, 116);
  eyesCtx.stroke();
  const stupaEyesMap = register(eyesC, true, 1, 1, true);

  // 14. Embossed Cast-Bronze Heritage Monument Plaque ("AASHISH KUMAR MAHATO") + Height-Derived Normal Map
  const [plqC, plqCtx] = makeCanvas(1024, 320);
  const [plqHC, plqHCtx] = makeCanvas(1024, 320);
  const pGrad = plqCtx.createLinearGradient(0, 0, 1024, 320);
  pGrad.addColorStop(0, '#332517');
  pGrad.addColorStop(0.35, '#4c3823');
  pGrad.addColorStop(0.65, '#3d2c1b');
  pGrad.addColorStop(1, '#261b10');
  plqCtx.fillStyle = pGrad;
  plqCtx.fillRect(0, 0, 1024, 320);
  plqHCtx.fillStyle = '#5c5c5c';
  plqHCtx.fillRect(0, 0, 1024, 320);

  // Subtle hammered bronze micro-pebble & verdigris oxidation patina in recesses
  const plqRand = makeSeedRand(4419);
  for (let i = 0; i < 1600; i++) {
    const px = plqRand() * 1024;
    const py = plqRand() * 320;
    const r = 1.2 + plqRand() * 2.8;
    plqCtx.fillStyle =
      i % 9 === 0
        ? 'rgba(72, 114, 92, 0.14)'
        : i % 2 === 0
          ? 'rgba(196, 152, 92, 0.06)'
          : 'rgba(18, 12, 7, 0.12)';
    plqCtx.beginPath();
    plqCtx.arc(px, py, r, 0, Math.PI * 2);
    plqCtx.fill();
    const hv = i % 2 === 0 ? 104 : 80;
    plqHCtx.fillStyle = `rgba(${hv},${hv},${hv},0.28)`;
    plqHCtx.fillRect(px, py, 2, 2);
  }

  // Raised double bronze bevel border & corner lotus rosettes
  plqCtx.strokeStyle = '#c89b56';
  plqCtx.lineWidth = 10;
  plqCtx.strokeRect(16, 16, 992, 288);
  plqHCtx.strokeStyle = '#ececec';
  plqHCtx.lineWidth = 10;
  plqHCtx.strokeRect(16, 16, 992, 288);

  plqCtx.strokeStyle = '#8b6837';
  plqCtx.lineWidth = 3;
  plqCtx.strokeRect(30, 30, 964, 260);
  plqHCtx.strokeStyle = '#bcbcbc';
  plqHCtx.lineWidth = 3;
  plqHCtx.strokeRect(30, 30, 964, 260);

  for (const [rx, ry] of [
    [48, 48],
    [976, 48],
    [48, 272],
    [976, 272],
  ]) {
    for (let p = 0; p < 8; p++) {
      const a = (p / 8) * Math.PI * 2;
      plqCtx.fillStyle = '#c99c58';
      plqCtx.beginPath();
      plqCtx.ellipse(rx + Math.cos(a) * 8, ry + Math.sin(a) * 8, 5, 2.8, a, 0, Math.PI * 2);
      plqCtx.fill();
      plqHCtx.fillStyle = '#dfdfdf';
      plqHCtx.beginPath();
      plqHCtx.ellipse(rx + Math.cos(a) * 8, ry + Math.sin(a) * 8, 5, 2.8, a, 0, Math.PI * 2);
      plqHCtx.fill();
    }
    plqCtx.fillStyle = '#e6c688';
    plqCtx.beginPath();
    plqCtx.arc(rx, ry, 4.5, 0, Math.PI * 2);
    plqCtx.fill();
    plqHCtx.fillStyle = '#ffffff';
    plqHCtx.beginPath();
    plqHCtx.arc(rx, ry, 4.5, 0, Math.PI * 2);
    plqHCtx.fill();
  }

  // Ornamental bronze divider rule & embossed serif lettering
  plqCtx.strokeStyle = '#b48849';
  plqCtx.lineWidth = 2.5;
  plqCtx.beginPath();
  plqCtx.moveTo(190, 174);
  plqCtx.lineTo(834, 174);
  plqCtx.stroke();
  plqHCtx.strokeStyle = '#d4d4d4';
  plqHCtx.lineWidth = 2.5;
  plqHCtx.beginPath();
  plqHCtx.moveTo(190, 174);
  plqHCtx.lineTo(834, 174);
  plqHCtx.stroke();

  plqCtx.textAlign = 'center';
  plqHCtx.textAlign = 'center';
  // Shadow recess behind raised bronze letters
  plqCtx.fillStyle = 'rgba(18, 12, 6, 0.72)';
  plqCtx.font = 'bold 60px Georgia, serif';
  plqCtx.fillText('AASHISH KUMAR MAHATO', 514, 140);
  plqCtx.fillStyle = '#f0d79f';
  plqCtx.fillText('AASHISH KUMAR MAHATO', 512, 137);
  plqHCtx.fillStyle = '#ffffff';
  plqHCtx.font = 'bold 60px Georgia, serif';
  plqHCtx.fillText('AASHISH KUMAR MAHATO', 512, 137);

  plqCtx.fillStyle = '#d1b581';
  plqCtx.font = '600 25px sans-serif';
  plqCtx.fillText('SYSTEMS ENGINEER · KATHMANDU VALLEY TO VELLORE', 512, 224);
  plqHCtx.fillStyle = '#e0e0e0';
  plqHCtx.font = '600 25px sans-serif';
  plqHCtx.fillText('SYSTEMS ENGINEER · KATHMANDU VALLEY TO VELLORE', 512, 224);

  plqCtx.fillStyle = '#a88754';
  plqCtx.font = 'italic 19px Georgia, serif';
  plqCtx.fillText('27°43′N 85°19′E  ·  HIMALAYAN HERITAGE TRAILHEAD', 512, 264);
  plqCtx.textAlign = 'left';
  plqHCtx.textAlign = 'left';
  const monumentPlaqueTex = register(plqC, true, 1, 1, true);
  const monumentPlaqueNormal = register(heightToNormalCanvas(plqHC, 2.35), false, 1, 1, true);

  // 15. Architectural Handmade Lokta Parchment Valley Trail Map (1024x640 Topographic Cartography)
  const [mapC, mapCtx] = makeCanvas(1024, 640);
  const mapGrad = mapCtx.createRadialGradient(512, 320, 40, 512, 320, 620);
  mapGrad.addColorStop(0, '#e2d7be');
  mapGrad.addColorStop(1, '#c4b392');
  mapCtx.fillStyle = mapGrad;
  mapCtx.fillRect(0, 0, 1024, 640);
  // Subtle Lokta paper fibers & aged coffee-stain foxing
  const mapRand = makeSeedRand(8821);
  for (let i = 0; i < 1400; i++) {
    const mx = mapRand() * 1024;
    const my = mapRand() * 640;
    mapCtx.strokeStyle = i % 3 === 0 ? 'rgba(92, 72, 46, 0.08)' : 'rgba(255, 248, 232, 0.14)';
    mapCtx.lineWidth = 1;
    mapCtx.beginPath();
    mapCtx.moveTo(mx, my);
    mapCtx.lineTo(mx + (mapRand() - 0.5) * 18, my + (mapRand() - 0.5) * 18);
    mapCtx.stroke();
  }
  mapCtx.strokeStyle = '#523b24';
  mapCtx.lineWidth = 12;
  mapCtx.strokeRect(14, 14, 996, 612);
  mapCtx.strokeStyle = '#7e5d3b';
  mapCtx.lineWidth = 2.5;
  mapCtx.strokeRect(26, 26, 972, 588);

  // Topographic elevation contour rings (Himalayan valley & foothills)
  mapCtx.strokeStyle = 'rgba(104, 84, 56, 0.24)';
  mapCtx.lineWidth = 1.8;
  for (let ring = 0; ring < 7; ring++) {
    mapCtx.beginPath();
    mapCtx.ellipse(275, 255, 70 + ring * 44, 48 + ring * 30, 0.28, 0, Math.PI * 2);
    mapCtx.stroke();
  }
  for (let ring = 0; ring < 4; ring++) {
    mapCtx.beginPath();
    mapCtx.ellipse(810, 185, 50 + ring * 34, 38 + ring * 24, -0.35, 0, Math.PI * 2);
    mapCtx.stroke();
  }
  // Glacial river contour with pale sandbar edge
  mapCtx.strokeStyle = 'rgba(218, 206, 178, 0.72)';
  mapCtx.lineWidth = 42;
  mapCtx.beginPath();
  mapCtx.moveTo(636, 36);
  mapCtx.bezierCurveTo(576, 220, 696, 420, 636, 604);
  mapCtx.stroke();
  mapCtx.strokeStyle = '#2d626e';
  mapCtx.lineWidth = 28;
  mapCtx.beginPath();
  mapCtx.moveTo(636, 36);
  mapCtx.bezierCurveTo(576, 220, 696, 420, 636, 604);
  mapCtx.stroke();
  // Dotted heritage trail paths
  mapCtx.strokeStyle = '#8b472b';
  mapCtx.lineWidth = 6;
  mapCtx.setLineDash([12, 8]);
  mapCtx.beginPath();
  mapCtx.moveTo(470, 430);
  mapCtx.lineTo(310, 330);
  mapCtx.lineTo(160, 360);
  mapCtx.moveTo(160, 360);
  mapCtx.lineTo(160, 230);
  mapCtx.moveTo(470, 430);
  mapCtx.lineTo(470, 550);
  mapCtx.moveTo(470, 430);
  mapCtx.lineTo(790, 310);
  mapCtx.lineTo(850, 136);
  mapCtx.stroke();
  mapCtx.setLineDash([]);

  // Cartographic title banner & compass rose
  mapCtx.fillStyle = 'rgba(72, 52, 32, 0.88)';
  mapCtx.font = 'bold 24px Georgia, serif';
  mapCtx.fillText('KATHMANDU VALLEY — VELLORE HERITAGE TRAIL', 48, 66);
  mapCtx.fillStyle = 'rgba(92, 68, 42, 0.75)';
  mapCtx.font = '15px monospace';
  mapCtx.fillText('ELEV. 1,350M → 220M  ·  SCALE 1:2500', 48, 92);

  // Compass rose top-right
  mapCtx.save();
  mapCtx.translate(932, 96);
  mapCtx.strokeStyle = '#523b24';
  mapCtx.lineWidth = 2;
  mapCtx.beginPath();
  mapCtx.arc(0, 0, 34, 0, Math.PI * 2);
  mapCtx.stroke();
  for (let i = 0; i < 4; i++) {
    mapCtx.save();
    mapCtx.rotate((i * Math.PI) / 2);
    mapCtx.fillStyle = i === 0 ? '#9c2d19' : '#523b24';
    mapCtx.beginPath();
    mapCtx.moveTo(0, -32);
    mapCtx.lineTo(7, -8);
    mapCtx.lineTo(0, 0);
    mapCtx.closePath();
    mapCtx.fill();
    mapCtx.restore();
  }
  mapCtx.fillStyle = '#332415';
  mapCtx.font = 'bold 13px Georgia, serif';
  mapCtx.textAlign = 'center';
  mapCtx.fillText('N', 0, -38);
  mapCtx.restore();

  const pins: Array<[number, number, string, string]> = [
    [310, 330, '#a6621c', 'PASHUPATI'],
    [152, 356, '#b47b14', 'BOUDHA'],
    [156, 230, '#19759e', 'PUMDIKOT'],
    [156, 500, '#c07119', 'JANAKPUR'],
    [470, 552, '#1c6b4d', 'LUMBINI'],
    [790, 310, '#a84332', 'VIT INDIA'],
    [850, 136, '#5a448c', 'SENSOR LAB'],
    [470, 430, '#7a3e14', 'COURTYARD'],
  ];
  for (const [px, py, col, lbl] of pins) {
    mapCtx.fillStyle = 'rgba(20, 16, 12, 0.25)';
    mapCtx.beginPath();
    mapCtx.arc(px + 2, py + 2, 12, 0, Math.PI * 2);
    mapCtx.fill();
    mapCtx.fillStyle = col;
    mapCtx.beginPath();
    mapCtx.arc(px, py, 11, 0, Math.PI * 2);
    mapCtx.fill();
    mapCtx.strokeStyle = '#efe5cf';
    mapCtx.lineWidth = 2.5;
    mapCtx.stroke();
    mapCtx.fillStyle = '#241c13';
    mapCtx.font = 'bold 18px sans-serif';
    mapCtx.fillText(lbl, px + 16, py + 6);
  }
  const valleyMapBoardTex = register(mapC, true, 1, 1, true);

  // 15a. Carved 8-Petalled Nepali Mandala & Brass Compass Medallion (Spawn Courtyard Center)
  const [cmC, cmCtx] = makeCanvas(512, 512);
  const [cmHC, cmHCtx] = makeCanvas(512, 512);
  cmCtx.fillStyle = '#6f6b63';
  cmCtx.fillRect(0, 0, 512, 512);
  cmHCtx.fillStyle = '#626262';
  cmHCtx.fillRect(0, 0, 512, 512);
  const cmRand = makeSeedRand(5527);
  for (let i = 0; i < 2400; i++) {
    const x = cmRand() * 512;
    const y = cmRand() * 512;
    cmCtx.fillStyle = i % 3 === 0 ? 'rgba(220,214,200,0.09)' : 'rgba(42,40,36,0.12)';
    cmCtx.fillRect(x, y, 2.5, 2.5);
  }
  // Outer carved sandstone ring & 16 radial masonry joints
  cmCtx.strokeStyle = '#b9ad97';
  cmCtx.lineWidth = 44;
  cmCtx.beginPath();
  cmCtx.arc(256, 256, 218, 0, Math.PI * 2);
  cmCtx.stroke();
  cmHCtx.strokeStyle = '#d4d4d4';
  cmHCtx.lineWidth = 42;
  cmHCtx.beginPath();
  cmHCtx.arc(256, 256, 218, 0, Math.PI * 2);
  cmHCtx.stroke();
  for (let j = 0; j < 16; j++) {
    const a = (j / 16) * Math.PI * 2;
    cmCtx.strokeStyle = 'rgba(48, 44, 38, 0.72)';
    cmCtx.lineWidth = 3;
    cmCtx.beginPath();
    cmCtx.moveTo(256 + Math.cos(a) * 194, 256 + Math.sin(a) * 194);
    cmCtx.lineTo(256 + Math.cos(a) * 242, 256 + Math.sin(a) * 242);
    cmCtx.stroke();
    cmHCtx.strokeStyle = '#363636';
    cmHCtx.lineWidth = 3;
    cmHCtx.beginPath();
    cmHCtx.moveTo(256 + Math.cos(a) * 194, 256 + Math.sin(a) * 194);
    cmHCtx.lineTo(256 + Math.cos(a) * 242, 256 + Math.sin(a) * 242);
    cmHCtx.stroke();
  }
  // Inner dark slate field & 8 carved lotus petals
  cmCtx.fillStyle = '#4e4e4b';
  cmCtx.beginPath();
  cmCtx.arc(256, 256, 188, 0, Math.PI * 2);
  cmCtx.fill();
  cmHCtx.fillStyle = '#828282';
  cmHCtx.beginPath();
  cmHCtx.arc(256, 256, 188, 0, Math.PI * 2);
  cmHCtx.fill();
  for (let p = 0; p < 8; p++) {
    const a = (p / 8) * Math.PI * 2;
    cmCtx.save();
    cmCtx.translate(256, 256);
    cmCtx.rotate(a);
    cmCtx.fillStyle = p % 2 === 0 ? '#a89a82' : '#968870';
    cmCtx.beginPath();
    cmCtx.moveTo(0, -64);
    cmCtx.quadraticCurveTo(38, -118, 0, -178);
    cmCtx.quadraticCurveTo(-38, -118, 0, -64);
    cmCtx.closePath();
    cmCtx.fill();
    cmCtx.strokeStyle = '#38342e';
    cmCtx.lineWidth = 3;
    cmCtx.stroke();
    cmCtx.restore();

    cmHCtx.save();
    cmHCtx.translate(256, 256);
    cmHCtx.rotate(a);
    cmHCtx.fillStyle = '#cfcfcf';
    cmHCtx.beginPath();
    cmHCtx.moveTo(0, -66);
    cmHCtx.quadraticCurveTo(34, -118, 0, -174);
    cmHCtx.quadraticCurveTo(-34, -118, 0, -66);
    cmHCtx.closePath();
    cmHCtx.fill();
    cmHCtx.restore();
  }
  // Center inlaid bronze compass star & N/E/S/W engraved collar
  cmCtx.fillStyle = '#7b5f33';
  cmCtx.beginPath();
  cmCtx.arc(256, 256, 68, 0, Math.PI * 2);
  cmCtx.fill();
  cmCtx.strokeStyle = '#c49b56';
  cmCtx.lineWidth = 5;
  cmCtx.stroke();
  cmHCtx.fillStyle = '#e4e4e4';
  cmHCtx.beginPath();
  cmHCtx.arc(256, 256, 68, 0, Math.PI * 2);
  cmHCtx.fill();
  for (let d = 0; d < 4; d++) {
    cmCtx.save();
    cmCtx.translate(256, 256);
    cmCtx.rotate((d * Math.PI) / 2);
    cmCtx.fillStyle = d === 0 ? '#e3b866' : '#b78e48';
    cmCtx.beginPath();
    cmCtx.moveTo(0, -58);
    cmCtx.lineTo(13, -12);
    cmCtx.lineTo(0, 0);
    cmCtx.lineTo(-13, -12);
    cmCtx.closePath();
    cmCtx.fill();
    cmCtx.restore();
  }
  const courtyardMandalaMap = register(cmC, true, 1, 1, true);
  const courtyardMandalaNormal = register(heightToNormalCanvas(cmHC, 2.2), false, 1, 1, true);

  // 15a2. Wheel-Thrown Terracotta Gagri Clay PBR Set (horizontal wheel grooves + kiln soot mottling)
  const [tcC, tcCtx] = makeCanvas(512, 512);
  const [tcHC, tcHCtx] = makeCanvas(512, 512);
  const [tcRC, tcRCtx] = makeCanvas(512, 512);
  const tcGrad = tcCtx.createLinearGradient(0, 0, 0, 512);
  tcGrad.addColorStop(0.0, '#613322'); // Kiln-charred dark base
  tcGrad.addColorStop(0.28, '#934c31');
  tcGrad.addColorStop(0.65, '#ab5a3a');
  tcGrad.addColorStop(0.88, '#8d482e');
  tcGrad.addColorStop(1.0, '#723a26');
  tcCtx.fillStyle = tcGrad;
  tcCtx.fillRect(0, 0, 512, 512);
  tcHCtx.fillStyle = '#888888';
  tcHCtx.fillRect(0, 0, 512, 512);
  tcRCtx.fillStyle = '#d4d4d4';
  tcRCtx.fillRect(0, 0, 512, 512);
  // Subtle wheel-throwing striations
  for (let y = 0; y < 512; y += 5) {
    const wave = Math.sin(y * 0.24) * 14;
    tcCtx.fillStyle = y % 10 === 0 ? 'rgba(54, 24, 14, 0.14)' : 'rgba(224, 152, 114, 0.10)';
    tcCtx.fillRect(0, y, 512, 3);
    const hv = Math.round(136 + wave);
    tcHCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
    tcHCtx.fillRect(0, y, 512, 3);
  }
  const tcRand = makeSeedRand(6621);
  for (let i = 0; i < 650; i++) {
    const tx = tcRand() * 512;
    const ty = tcRand() * 512;
    const r = 4 + tcRand() * 18;
    tcCtx.fillStyle =
      i % 6 === 0
        ? 'rgba(218, 206, 188, 0.08)' // mineral lime bloom
        : i % 2 === 0
          ? 'rgba(42, 22, 14, 0.12)'
          : 'rgba(196, 108, 68, 0.09)';
    tcCtx.beginPath();
    tcCtx.arc(tx, ty, r, 0, Math.PI * 2);
    tcCtx.fill();
    const rv = i % 6 === 0 ? 236 : 194 + (i % 34);
    tcRCtx.fillStyle = `rgba(${rv},${rv},${rv},0.28)`;
    tcRCtx.beginPath();
    tcRCtx.arc(tx, ty, r, 0, Math.PI * 2);
    tcRCtx.fill();
  }
  const terracottaMap = register(tcC, true, 1, 1);
  const terracottaNormal = register(heightToNormalCanvas(tcHC, 1.65), false, 1, 1);
  const terracottaRough = register(tcRC, false, 1, 1);

  // 15a3. Hand-Stitched Vintage Expedition Leather Sphere PBR Set (512x256 equirectangular)
  const [lbC, lbCtx] = makeCanvas(512, 256);
  const [lbHC, lbHCtx] = makeCanvas(512, 256);
  const [lbRC, lbRCtx] = makeCanvas(512, 256);
  lbCtx.fillStyle = '#7e4824';
  lbCtx.fillRect(0, 0, 512, 256);
  lbHCtx.fillStyle = '#b4b4b4';
  lbHCtx.fillRect(0, 0, 512, 256);
  lbRCtx.fillStyle = '#9e9e9e';
  lbRCtx.fillRect(0, 0, 512, 256);
  // 6 alternating vertical leather gores + equatorial seam
  const goreCount = 6;
  const goreW = 512 / goreCount;
  const goreColors = ['#7c4422', '#5b2819', '#9b6738', '#7c4422', '#5b2819', '#8a552c'];
  for (let g = 0; g < goreCount; g++) {
    const gx = g * goreW;
    const gGrad = lbCtx.createLinearGradient(gx, 0, gx + goreW, 0);
    gGrad.addColorStop(0, '#472512');
    gGrad.addColorStop(0.15, goreColors[g]);
    gGrad.addColorStop(0.5, goreColors[g]);
    gGrad.addColorStop(0.85, goreColors[g]);
    gGrad.addColorStop(1, '#472512');
    lbCtx.fillStyle = gGrad;
    lbCtx.fillRect(gx, 0, goreW + 1, 256);
    // Seam groove
    lbCtx.fillStyle = '#2d160b';
    lbCtx.fillRect(gx - 1.5, 0, 3, 256);
    lbHCtx.fillStyle = '#3c3c3c';
    lbHCtx.fillRect(gx - 2, 0, 4, 256);
    // Waxed linen saddle-stitch ticks along each seam
    lbCtx.fillStyle = '#d8c5a0';
    lbHCtx.fillStyle = '#e0e0e0';
    for (let sy = 14; sy < 246; sy += 10) {
      lbCtx.fillRect(gx + 3, sy, 4, 2);
      lbCtx.fillRect(gx - 7, sy, 4, 2);
      lbHCtx.fillRect(gx + 3, sy, 4, 2);
      lbHCtx.fillRect(gx - 7, sy, 4, 2);
    }
  }
  // Equatorial stitched belt
  lbCtx.fillStyle = '#2d160b';
  lbCtx.fillRect(0, 126, 512, 4);
  lbHCtx.fillStyle = '#3a3a3a';
  lbHCtx.fillRect(0, 126, 512, 4);
  lbCtx.fillStyle = '#d8c5a0';
  for (let sx = 6; sx < 510; sx += 10) {
    lbCtx.fillRect(sx, 121, 4, 2.5);
    lbCtx.fillRect(sx, 132, 4, 2.5);
  }
  // Leather grain & natural ground scuff variation
  const lbRand = makeSeedRand(7741);
  for (let i = 0; i < 900; i++) {
    const lx = lbRand() * 512;
    const ly = lbRand() * 256;
    lbCtx.fillStyle = i % 3 === 0 ? 'rgba(218, 178, 132, 0.08)' : 'rgba(32, 16, 8, 0.10)';
    lbCtx.fillRect(lx, ly, 3 + (i % 5), 2);
    const rv = 138 + (i % 68);
    lbRCtx.fillStyle = `rgba(${rv},${rv},${rv},0.25)`;
    lbRCtx.fillRect(lx, ly, 4, 3);
  }
  const leatherBallMap = register(lbC, true, 1, 1);
  const leatherBallNormal = register(heightToNormalCanvas(lbHC, 2.1), false, 1, 1);
  const leatherBallRough = register(lbRC, false, 1, 1);

  // 15b. Boudhanath Stupa Limewashed Dome + Saffron Lotus-Petal Garlands
  const [sdC, sdCtx] = makeCanvas(512, 256);
  sdCtx.fillStyle = '#dbd5c8';
  sdCtx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 400; i++) {
    const sx = (i * 97) % 512;
    const sy = (i * 61) % 256;
    sdCtx.fillStyle = i % 2 === 0 ? 'rgba(170, 162, 148, 0.14)' : 'rgba(232, 226, 214, 0.12)';
    sdCtx.fillRect(sx, sy, 14 + (i % 18), 6 + (i % 8));
  }
  // Golden-saffron lime wash lotus garlands cascading along upper hemisphere
  const petalCount = 8;
  const petalW = 512 / petalCount;
  sdCtx.fillStyle = 'rgba(202, 142, 34, 0.85)';
  for (let p = 0; p < petalCount; p++) {
    const x0 = p * petalW;
    const xm = x0 + petalW * 0.5;
    sdCtx.beginPath();
    sdCtx.moveTo(x0, 0);
    sdCtx.lineTo(x0 + petalW, 0);
    sdCtx.quadraticCurveTo(x0 + petalW * 0.72, 92, xm, 128);
    sdCtx.quadraticCurveTo(x0 + petalW * 0.28, 92, x0, 0);
    sdCtx.closePath();
    sdCtx.fill();
  }
  // Subtle monsoon patina toward base
  const baseGrad = sdCtx.createLinearGradient(0, 175, 0, 256);
  baseGrad.addColorStop(0, 'rgba(92, 86, 74, 0)');
  baseGrad.addColorStop(1, 'rgba(84, 78, 66, 0.28)');
  sdCtx.fillStyle = baseGrad;
  sdCtx.fillRect(0, 175, 512, 81);
  const stupaDomeMap = register(sdC, true, 1, 1, true);

  // 15c. Janaki Mandir Mithila-Rajput Palace Facade (arched bays, saffron jali screens & teal/terracotta trim)
  const [jmC, jmCtx] = makeCanvas(512, 256);
  jmCtx.fillStyle = '#ddd7ca';
  jmCtx.fillRect(0, 0, 512, 256);
  // Mithila teal & terracotta horizontal dado and cornice bands
  jmCtx.fillStyle = '#2d6870';
  jmCtx.fillRect(0, 6, 512, 8);
  jmCtx.fillRect(0, 126, 512, 8);
  jmCtx.fillRect(0, 244, 512, 12);
  jmCtx.fillStyle = '#a84f32';
  jmCtx.fillRect(0, 16, 512, 5);
  jmCtx.fillRect(0, 136, 512, 5);
  // 2 stories x 6 scalloped arched bays
  for (let row = 0; row < 2; row++) {
    const yTop = row === 0 ? 30 : 148;
    const bayH = 88;
    for (let col = 0; col < 6; col++) {
      const bx = 10 + col * 83;
      const bw = 70;
      // Arched masonry frame
      jmCtx.strokeStyle = '#336b73';
      jmCtx.lineWidth = 4;
      jmCtx.beginPath();
      jmCtx.moveTo(bx, yTop + bayH);
      jmCtx.lineTo(bx, yTop + 26);
      jmCtx.quadraticCurveTo(bx + bw * 0.5, yTop - 6, bx + bw, yTop + 26);
      jmCtx.lineTo(bx + bw, yTop + bayH);
      jmCtx.stroke();
      // Terracotta outer floral rib
      jmCtx.strokeStyle = '#b35737';
      jmCtx.lineWidth = 2;
      jmCtx.strokeRect(bx - 4, yTop - 2, bw + 8, bayH + 4);
      // Interior: Saffron Jali screen on upper story, dark colonnade/arches on ground
      jmCtx.fillStyle = row === 0 ? '#c98827' : '#25211e';
      jmCtx.beginPath();
      jmCtx.moveTo(bx + 7, yTop + bayH - 4);
      jmCtx.lineTo(bx + 7, yTop + 29);
      jmCtx.quadraticCurveTo(bx + bw * 0.5, yTop + 4, bx + bw - 7, yTop + 29);
      jmCtx.lineTo(bx + bw - 7, yTop + bayH - 4);
      jmCtx.closePath();
      jmCtx.fill();
      if (row === 0) {
        // Fine jali lattice dots
        jmCtx.strokeStyle = '#6c4211';
        jmCtx.lineWidth = 1.5;
        for (let lx = bx + 14; lx < bx + bw - 10; lx += 9) {
          jmCtx.beginPath();
          jmCtx.moveTo(lx, yTop + 24);
          jmCtx.lineTo(lx, yTop + bayH - 6);
          jmCtx.stroke();
        }
        for (let ly = yTop + 28; ly < yTop + bayH - 8; ly += 9) {
          jmCtx.beginPath();
          jmCtx.moveTo(bx + 9, ly);
          jmCtx.lineTo(bx + bw - 9, ly);
          jmCtx.stroke();
        }
      }
    }
  }
  const janakiFacadeMap = register(jmC, true, 1, 1, true);

  // 15d. Pashupatinath Entrance Tympanum & Sacred Om Banner
  const [pgC, pgCtx] = makeCanvas(256, 256);
  pgCtx.fillStyle = '#d4c9af';
  pgCtx.fillRect(0, 0, 256, 256);
  // Sky-blue Shiva Himalayan mural panel
  pgCtx.fillStyle = '#3276a8';
  pgCtx.fillRect(28, 36, 200, 152);
  // Snowy mountain silhouette inside mural
  pgCtx.fillStyle = '#d8e0e8';
  pgCtx.beginPath();
  pgCtx.moveTo(28, 134);
  pgCtx.lineTo(74, 84);
  pgCtx.lineTo(128, 114);
  pgCtx.lineTo(182, 78);
  pgCtx.lineTo(228, 134);
  pgCtx.lineTo(228, 188);
  pgCtx.lineTo(28, 188);
  pgCtx.closePath();
  pgCtx.fill();
  // Golden Trishul + Crescent + Om motif centered
  pgCtx.strokeStyle = '#d49a2a';
  pgCtx.lineWidth = 7;
  pgCtx.beginPath();
  pgCtx.moveTo(128, 56);
  pgCtx.lineTo(128, 168);
  pgCtx.moveTo(104, 72);
  pgCtx.quadraticCurveTo(104, 96, 128, 96);
  pgCtx.quadraticCurveTo(152, 96, 152, 72);
  pgCtx.stroke();
  pgCtx.fillStyle = '#d49a2a';
  pgCtx.font = 'bold 28px Georgia, serif';
  pgCtx.textAlign = 'center';
  pgCtx.fillText('ॐ', 128, 30);
  // Sacred green & gold temple lintel plaque bar
  pgCtx.fillStyle = '#1f3622';
  pgCtx.fillRect(18, 198, 220, 44);
  pgCtx.strokeStyle = '#c89b32';
  pgCtx.lineWidth = 3;
  pgCtx.strokeRect(20, 200, 216, 40);
  pgCtx.fillStyle = '#e8c468';
  pgCtx.font = 'bold 16px Georgia, serif';
  pgCtx.fillText('PASHUPATINATH · NEPAL', 128, 226);
  pgCtx.textAlign = 'left';
  const pashupatiGateMap = register(pgC, true, 1, 1, true);

  // 15e. Pumdikot Shiva Tiger-Skin Throne Texture
  const [tpC, tpCtx] = makeCanvas(256, 256);
  tpCtx.fillStyle = '#b86c22';
  tpCtx.fillRect(0, 0, 256, 256);
  tpCtx.fillStyle = '#1f1610';
  for (let y = 12; y < 250; y += 26) {
    tpCtx.beginPath();
    tpCtx.moveTo(0, y);
    tpCtx.bezierCurveTo(64, y - 10, 128, y + 12, 256, y - 4);
    tpCtx.lineTo(256, y + 7);
    tpCtx.bezierCurveTo(128, y + 20, 64, y - 2, 0, y + 8);
    tpCtx.closePath();
    tpCtx.fill();
  }
  tpCtx.fillStyle = 'rgba(224, 186, 122, 0.35)';
  tpCtx.fillRect(92, 0, 72, 256);
  const tigerPeltMap = register(tpC, true, 2, 1);

  // 15f. Lumbini Veined Marble Walkway & Ceremonial Threshold Tiles (full PBR: map + normal + rough + ao)
  const [mwC, mwCtx] = makeCanvas(256, 256);
  const [mwHC, mwHCtx] = makeCanvas(256, 256);
  const [mwRC, mwRCtx] = makeCanvas(256, 256);
  mwCtx.fillStyle = '#8b887e';
  mwCtx.fillRect(0, 0, 256, 256);
  mwHCtx.fillStyle = '#3c3c3c';
  mwHCtx.fillRect(0, 0, 256, 256);
  mwRCtx.fillStyle = '#d4d4d4';
  mwRCtx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const v = ((r * 17 + c * 29) % 14) - 7;
      mwCtx.fillStyle = `rgb(${194 + v}, ${190 + v}, ${180 + v})`;
      const tx = c * 64 + 2;
      const ty = r * 64 + 2;
      mwCtx.fillRect(tx, ty, 60, 60);
      mwCtx.strokeStyle = 'rgba(130, 128, 122, 0.28)';
      mwCtx.lineWidth = 1.5;
      mwCtx.beginPath();
      mwCtx.moveTo(tx + 6, ty + 14 + (c % 3) * 10);
      mwCtx.bezierCurveTo(tx + 24, ty + 30, tx + 40, ty + 18, tx + 54, ty + 46);
      mwCtx.stroke();

      const hVal = 196 + ((r * 19 + c * 31) % 24);
      mwHCtx.fillStyle = `rgb(${hVal},${hVal},${hVal})`;
      mwHCtx.fillRect(tx + 1, ty + 1, 58, 58);

      const rVal = 104 + ((r * 23 + c * 17) % 34);
      mwRCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      mwRCtx.fillRect(tx, ty, 60, 60);
    }
  }
  const marbleWalkMap = register(mwC, true, 2, 5);
  const marbleWalkNormal = register(heightToNormalCanvas(mwHC, 2.1), false, 2, 5);
  const marbleWalkRough = register(mwRC, false, 2, 5);
  const marbleWalkAo = register(heightToAoCanvas(mwHC, 2, 1.75), false, 2, 5);

  // 16. Natural Neutral Soft Contact Shadow Disc
  const [shadowC, shadowCtx] = makeCanvas(128, 128);
  const grad = shadowCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(18, 20, 22, 0.56)');
  grad.addColorStop(0.55, 'rgba(18, 20, 22, 0.22)');
  grad.addColorStop(1, 'rgba(18, 20, 22, 0)');
  shadowCtx.fillStyle = grad;
  shadowCtx.fillRect(0, 0, 128, 128);
  const contactShadowMap = register(shadowC, true, 1, 1, true);

  // 17. Screens + Detailed Roman Numeral Heritage Clock Dial
  const aniflowScreenMap = register(
    createTerminalCanvas(
      'ANIFLOW · LOCAL STUDIO',
      [
        '01. YOLOv8 panel detect  [OK]',
        '02. OCR bubble extract   [OK]',
        '03. Ollama script synth  [RUN]',
        '04. Edge TTS voiceover   [READY]',
        'github.com/aashish254/Aniflow',
      ],
      '#38bdf8',
    ),
    true,
    1,
    1,
    true,
  );

  const agentScreenMap = register(
    createTerminalCanvas(
      'LOCAL-FIRST INFRA · OSS',
      [
        '$ burn --watch --local',
        'token-spend: $0.00 (Local LLM)',
        'sandbox: strict-fs-isolation',
        'upstream: laya · openclaw · orca',
        'telemetry: zero-cloud-export',
      ],
      '#10b981',
    ),
    true,
    1,
    1,
    true,
  );

  const [clockC, clockCtx] = makeCanvas(256, 256);
  clockCtx.fillStyle = '#d4cbb8';
  clockCtx.beginPath();
  clockCtx.arc(128, 128, 122, 0, Math.PI * 2);
  clockCtx.fill();
  clockCtx.strokeStyle = '#5c4123';
  clockCtx.lineWidth = 10;
  clockCtx.stroke();
  clockCtx.strokeStyle = '#8b7355';
  clockCtx.lineWidth = 2;
  clockCtx.beginPath();
  clockCtx.arc(128, 128, 108, 0, Math.PI * 2);
  clockCtx.stroke();
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    clockCtx.save();
    clockCtx.translate(128, 128);
    clockCtx.rotate(a);
    clockCtx.fillStyle = i % 5 === 0 ? '#1b1d22' : '#645c50';
    clockCtx.fillRect(i % 5 === 0 ? -2.5 : -1, -106, i % 5 === 0 ? 5 : 2, i % 5 === 0 ? 16 : 8);
    clockCtx.restore();
  }
  const numerals = ['XII', 'III', 'VI', 'IX'];
  clockCtx.fillStyle = '#1b1d22';
  clockCtx.font = 'bold 20px Georgia, serif';
  clockCtx.textAlign = 'center';
  clockCtx.textBaseline = 'middle';
  clockCtx.fillText(numerals[0], 128, 52);
  clockCtx.fillText(numerals[1], 204, 128);
  clockCtx.fillText(numerals[2], 128, 204);
  clockCtx.fillText(numerals[3], 52, 128);
  clockCtx.textAlign = 'left';
  clockCtx.textBaseline = 'alphabetic';
  clockCtx.strokeStyle = '#181a1f';
  clockCtx.lineWidth = 7;
  clockCtx.lineCap = 'round';
  clockCtx.beginPath();
  clockCtx.moveTo(128, 128);
  clockCtx.lineTo(128, 60);
  clockCtx.moveTo(128, 128);
  clockCtx.lineTo(176, 148);
  clockCtx.stroke();
  const clockFaceMap = register(clockC, true, 1, 1, true);

  const createSignTexture = (title: string, subtitle: string, accent: string) => {
    const [sc, sctx] = makeCanvas(512, 192);
    const bgGrad = sctx.createLinearGradient(0, 0, 512, 192);
    bgGrad.addColorStop(0, '#1e2124');
    bgGrad.addColorStop(0.5, '#25292d');
    bgGrad.addColorStop(1, '#181a1d');
    sctx.fillStyle = bgGrad;
    sctx.fillRect(0, 0, 512, 192);

    // Subtle stone grain speckle
    for (let i = 0; i < 420; i++) {
      const gx = (Math.sin(i * 73.1) * 0.5 + 0.5) * 512;
      const gy = (Math.cos(i * 41.7) * 0.5 + 0.5) * 192;
      sctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.08)';
      sctx.fillRect(gx, gy, 2, 2);
    }

    // Carved double bronze & gold-leaf border with corner ornaments
    sctx.strokeStyle = '#9c783c';
    sctx.lineWidth = 6;
    sctx.strokeRect(10, 10, 492, 172);
    sctx.strokeStyle = accent;
    sctx.globalAlpha = 0.65;
    sctx.lineWidth = 2;
    sctx.strokeRect(20, 20, 472, 152);
    sctx.globalAlpha = 1;

    for (const [cx, cy] of [
      [28, 28],
      [484, 28],
      [28, 164],
      [484, 164],
    ]) {
      sctx.fillStyle = '#c89e4c';
      sctx.beginPath();
      sctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      sctx.fill();
    }

    sctx.textAlign = 'center';
    sctx.fillStyle = '#f5ead6';
    sctx.font = 'bold 34px Georgia, serif';
    sctx.fillText(title.slice(0, 24), 256, 78);

    // Engraved divider flourish
    sctx.strokeStyle = '#b98e46';
    sctx.lineWidth = 2;
    sctx.beginPath();
    sctx.moveTo(96, 98);
    sctx.lineTo(416, 98);
    sctx.stroke();

    sctx.fillStyle = '#d3c8b4';
    sctx.font = '20px Georgia, serif';
    sctx.fillText(subtitle.slice(0, 34), 256, 134);
    sctx.textAlign = 'left';
    return register(sc, true, 1, 1, true);
  };

  // 18. Photogrammetry-Grade Carved Basalt Stone & Aged Patina Bronze PBR Maps
  const [basC, basCtx] = makeCanvas(512, 512);
  const [basHC, basHCtx] = makeCanvas(512, 512);
  const [basRC, basRCtx] = makeCanvas(512, 512);
  basCtx.fillStyle = '#5a6068';
  basCtx.fillRect(0, 0, 512, 512);
  basHCtx.fillStyle = '#808080';
  basHCtx.fillRect(0, 0, 512, 512);
  basRCtx.fillStyle = '#b8b8b8';
  basRCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 2400; i++) {
    const x = (i * 193 + (i % 19) * 37) % 512;
    const y = (i * 317 + (i % 23) * 43) % 512;
    const w = 3 + (i % 14);
    const h = 2 + (i % 6);
    const tone = i % 5 === 0 ? 'rgba(32,36,42,0.22)' : i % 3 === 0 ? 'rgba(130,136,142,0.16)' : 'rgba(68,74,80,0.18)';
    basCtx.fillStyle = tone;
    basCtx.fillRect(x, y, w, h);
    basHCtx.fillStyle = i % 2 === 0 ? 'rgba(215,215,215,0.22)' : 'rgba(42,42,42,0.24)';
    basHCtx.fillRect(x, y, w, h);
    basRCtx.fillStyle = i % 4 === 0 ? 'rgba(225,225,225,0.24)' : 'rgba(145,145,145,0.2)';
    basRCtx.fillRect(x, y, w, h);
  }
  // Fine chisel-tool ridges & mineral quartz veins
  for (let v = 0; v < 42; v++) {
    const sx = (v * 97) % 512;
    const sy = (v * 149) % 512;
    basCtx.strokeStyle = v % 3 === 0 ? 'rgba(182,188,192,0.22)' : 'rgba(38,42,46,0.28)';
    basCtx.lineWidth = 1.4;
    basCtx.beginPath();
    basCtx.moveTo(sx, sy);
    basCtx.bezierCurveTo(sx + 28, sy + 18, sx + 54, sy - 14, sx + 86, sy + 12);
    basCtx.stroke();
    basHCtx.strokeStyle = 'rgba(210,210,210,0.22)';
    basHCtx.lineWidth = 1.4;
    basHCtx.beginPath();
    basHCtx.moveTo(sx, sy);
    basHCtx.bezierCurveTo(sx + 28, sy + 18, sx + 54, sy - 14, sx + 86, sy + 12);
    basHCtx.stroke();
  }
  const basaltCarvedMap = register(basC, true, 2, 2);
  const basaltCarvedNormal = register(heightToNormalCanvas(basHC, 2.6), false, 2, 2);
  const basaltCarvedRough = register(basRC, false, 2, 2);
  const basaltCarvedAo = register(heightToAoCanvas(basHC, 3, 1.6), false, 2, 2);

  const [brzC, brzCtx] = makeCanvas(512, 512);
  const [brzHC, brzHCtx] = makeCanvas(512, 512);
  const [brzRC, brzRCtx] = makeCanvas(512, 512);
  brzCtx.fillStyle = '#9e7634';
  brzCtx.fillRect(0, 0, 512, 512);
  brzHCtx.fillStyle = '#808080';
  brzHCtx.fillRect(0, 0, 512, 512);
  brzRCtx.fillStyle = '#5c5c5c';
  brzRCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1600; i++) {
    const x = (i * 227 + (i % 13) * 29) % 512;
    const y = (i * 353 + (i % 17) * 31) % 512;
    const rad = 2 + (i % 9);
    brzCtx.fillStyle =
      i % 9 === 0
        ? 'rgba(72,118,98,0.16)'
        : i % 3 === 0
          ? 'rgba(222,184,96,0.18)'
          : 'rgba(66,44,16,0.18)';
    brzCtx.beginPath();
    brzCtx.arc(x, y, rad, 0, Math.PI * 2);
    brzCtx.fill();
    brzHCtx.fillStyle = i % 2 === 0 ? 'rgba(180,180,180,0.2)' : 'rgba(85,85,85,0.2)';
    brzHCtx.beginPath();
    brzHCtx.arc(x, y, rad, 0, Math.PI * 2);
    brzHCtx.fill();
    brzRCtx.fillStyle = i % 9 === 0 ? 'rgba(195,195,195,0.35)' : 'rgba(65,65,65,0.25)';
    brzRCtx.beginPath();
    brzRCtx.arc(x, y, rad, 0, Math.PI * 2);
    brzRCtx.fill();
  }
  const agedBronzeMap = register(brzC, true, 2, 2);
  const agedBronzeNormal = register(heightToNormalCanvas(brzHC, 2.0), false, 2, 2);
  const agedBronzeRough = register(brzRC, false, 2, 2);

  // 19. High-Resolution Branch-Anchored Foliage & Blossom Shoot Sprays (100% twig/petiole-connected)
  const evalQuadPt = (
    x0: number,
    y0: number,
    cx: number,
    cy: number,
    x1: number,
    y1: number,
    t: number,
  ): [number, number, number] => {
    const mt = 1 - t;
    const x = mt * mt * x0 + 2 * mt * t * cx + t * t * x1;
    const y = mt * mt * y0 + 2 * mt * t * cy + t * t * y1;
    const dx = 2 * mt * (cx - x0) + 2 * t * (x1 - cx);
    const dy = 2 * mt * (cy - y0) + 2 * t * (y1 - cy);
    return [x, y, Math.atan2(dy, dx)];
  };

  const drawBranchAnchoredShootSkeleton = (
    ctx: CanvasRenderingContext2D,
    twigCol: string,
    twigHiCol: string,
    rand: () => number,
  ) => {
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
      // Sturdy central woody shoot rising directly out of bottom-center (256, 512) 3D twig socket
      { x0: 256, y0: 512, cx: 249, cy: 356, x1: 256, y1: 120, w0: 16.5, w1: 4.5 },
      // Lower primary forked lateral woody twigs
      { x0: 254, y0: 462, cx: 186, cy: 408, x1: 112, y1: 332, w0: 10.5, w1: 3.4 },
      { x0: 255, y0: 448, cx: 326, cy: 394, x1: 400, y1: 318, w0: 10.5, w1: 3.4 },
      // Mid primary forked twigs
      { x0: 251, y0: 368, cx: 170, cy: 298, x1: 96, y1: 204, w0: 9.0, w1: 3.0 },
      { x0: 253, y0: 352, cx: 338, cy: 282, x1: 416, y1: 190, w0: 9.0, w1: 3.0 },
      // Upper forked terminal twigs
      { x0: 253, y0: 252, cx: 194, cy: 184, x1: 148, y1: 100, w0: 7.2, w1: 2.6 },
      { x0: 255, y0: 238, cx: 314, cy: 174, x1: 364, y1: 94, w0: 7.2, w1: 2.6 },
      // Secondary sub-twigs branching cleanly off primary forks (zero disconnected gaps!)
      { x0: 186, y0: 406, cx: 142, cy: 392, x1: 94, y1: 368, w0: 5.2, w1: 2.2 },
      { x0: 186, y0: 406, cx: 172, cy: 344, x1: 160, y1: 286, w0: 4.8, w1: 2.2 },
      { x0: 326, y0: 392, cx: 372, cy: 378, x1: 422, y1: 352, w0: 5.2, w1: 2.2 },
      { x0: 326, y0: 392, cx: 342, cy: 332, x1: 356, y1: 274, w0: 4.8, w1: 2.2 },
      { x0: 170, y0: 296, cx: 196, cy: 228, x1: 212, y1: 162, w0: 4.6, w1: 2.0 },
      { x0: 338, y0: 280, cx: 312, cy: 216, x1: 296, y1: 152, w0: 4.6, w1: 2.0 },
      { x0: 194, y0: 182, cx: 156, cy: 168, x1: 120, y1: 144, w0: 4.0, w1: 2.0 },
      { x0: 314, y0: 172, cx: 352, cy: 158, x1: 390, y1: 134, w0: 4.0, w1: 2.0 },
    ];

    const nodes: Array<{ x: number; y: number; ang: number; spread: number }> = [];

    for (let bi = 0; bi < twigPaths.length; bi++) {
      const tp = twigPaths[bi];
      const segs = 9;
      for (let s = 0; s < segs; s++) {
        const t0 = s / segs;
        const t1 = (s + 1) / segs;
        const [ax, ay] = evalQuadPt(tp.x0, tp.y0, tp.cx, tp.cy, tp.x1, tp.y1, t0);
        const [bx, by] = evalQuadPt(tp.x0, tp.y0, tp.cx, tp.cy, tp.x1, tp.y1, t1);
        const lw = THREE.MathUtils.lerp(tp.w0, tp.w1, (t0 + t1) * 0.5);

        ctx.strokeStyle = twigCol;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();

        ctx.strokeStyle = twigHiCol;
        ctx.lineWidth = Math.max(1.0, lw * 0.28);
        ctx.beginPath();
        ctx.moveTo(ax - lw * 0.16, ay);
        ctx.lineTo(bx - lw * 0.16, by);
        ctx.stroke();
      }

      // Sample dense attachment nodes directly ON every woody twig curve
      const sampleCount = bi === 0 ? 7 : bi <= 6 ? 5 : 4;
      for (let k = 0; k < sampleCount; k++) {
        const t = THREE.MathUtils.lerp(bi === 0 ? 0.22 : 0.28, 0.99, k / Math.max(1, sampleCount - 1));
        const [nx, ny, dirAng] = evalQuadPt(tp.x0, tp.y0, tp.cx, tp.cy, tp.x1, tp.y1, t);
        nodes.push({
          x: nx,
          y: ny,
          ang: dirAng + (rand() - 0.5) * 0.35,
          spread: k === sampleCount - 1 ? 26 : 22,
        });
      }
    }
    return nodes;
  };

  // Helper to paint feathery bipinnate fern-like leaflet spray (used on real Gulmohar & Jacaranda beneath flowers)
  const paintBipinnateCompoundLeaf = (
    ctx: CanvasRenderingContext2D,
    twigX: number,
    twigY: number,
    ang: number,
    len: number,
    darkCol: string,
    brightCol: string,
  ) => {
    const endX = twigX + Math.cos(ang) * len;
    const endY = twigY + Math.sin(ang) * len;
    ctx.strokeStyle = darkCol;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(twigX, twigY);
    ctx.quadraticCurveTo((twigX + endX) * 0.5, (twigY + endY) * 0.5 + 4, endX, endY);
    ctx.stroke();

    const perp = ang + Math.PI * 0.5;
    const pairs = 9;
    for (let p = 1; p <= pairs; p++) {
      const pt = p / (pairs + 1);
      const px = THREE.MathUtils.lerp(twigX, endX, pt);
      const py = THREE.MathUtils.lerp(twigY, endY, pt) + 4 * pt * (1 - pt) * 4;
      const pinnaLen = (10 + 14 * Math.sin(pt * Math.PI)) * (len / 72);
      ctx.fillStyle = p % 2 === 0 ? brightCol : darkCol;
      for (const side of [-1, 1]) {
        const lx = px + Math.cos(perp) * side * pinnaLen * 0.55;
        const ly = py + Math.sin(perp) * side * pinnaLen * 0.55;
        ctx.beginPath();
        ctx.ellipse(lx, ly, pinnaLen * 0.52, 2.7, ang + side * 1.12, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  const drawLeafSprayCard = (
    seed: number,
    twigCol: string,
    shadowPalette: string[],
    midPalette: string[],
    sunPalette: string[],
    leafCount: number,
    leafLen: number,
    leafWid: number,
    shapeKind: 'maple' | 'birch' | 'heart' | 'jacaranda' | 'gulmohar' | 'rhodo' = 'heart',
  ): THREE.CanvasTexture => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.clearRect(0, 0, 512, 512);
    const rand = makeSeedRand(seed);
    const twigNodes = drawBranchAnchoredShootSkeleton(ctx, twigCol, 'rgba(195,165,134,0.34)', rand);

    // For flowering compound trees (Gulmohar & Jacaranda), first anchor lush feathery green bipinnate leaves onto the twigs!
    if (shapeKind === 'gulmohar' || shapeKind === 'jacaranda') {
      for (let i = 0; i < 38; i++) {
        const node = twigNodes[i % twigNodes.length];
        const side = i % 2 === 0 ? 1 : -1;
        const lAng = node.ang + side * (0.55 + rand() * 0.65);
        const lLen = 46 + rand() * 34;
        paintBipinnateCompoundLeaf(
          ctx,
          node.x,
          node.y,
          lAng,
          lLen,
          i % 3 === 0 ? '#2b4d1e' : '#396227',
          '#558536',
        );
      }
    }

    // Every leaf or blossom attaches via a sturdy visible petiole/pedicel directly to its parent twig node!
    for (let i = 0; i < leafCount; i++) {
      const depthLayer = i / leafCount; // 0 = dark inner depth leaves, 1 = sunlit outer tips
      const node = twigNodes[i % twigNodes.length];
      const side = i % 2 === 0 ? 1 : -1;
      const ang = node.ang + side * (0.38 + rand() * 0.92) + (rand() - 0.5) * 0.35;
      const reach = 10 + Math.pow(rand(), 0.78) * node.spread;
      const cx = THREE.MathUtils.clamp(node.x + Math.cos(ang) * reach, 34, 478);
      const cy = THREE.MathUtils.clamp(node.y + Math.sin(ang) * reach, 34, 478);
      const lAngle = Math.atan2(cy - node.y, cx - node.x) + Math.PI * 0.5 + (rand() - 0.5) * 0.36;
      const sc = 0.86 + rand() * 0.48;
      const pal = depthLayer < 0.32 ? shadowPalette : depthLayer < 0.72 ? midPalette : sunPalette;
      const col = pal[Math.floor(rand() * pal.length)];

      // Draw sturdy curved woody/green petiole or floral pedicel bridging twig node -> leaf/blossom base
      const pEndX = cx - Math.sin(lAngle) * (leafLen * 0.22 * sc);
      const pEndY = cy + Math.cos(lAngle) * (leafLen * 0.22 * sc);
      ctx.strokeStyle = shapeKind === 'birch' ? '#706a5f' : twigCol;
      ctx.lineWidth = shapeKind === 'maple' || shapeKind === 'heart' || shapeKind === 'rhodo' ? 3.0 : 2.4;
      ctx.beginPath();
      ctx.moveTo(node.x, node.y);
      ctx.quadraticCurveTo(
        (node.x + pEndX) * 0.5 + (rand() - 0.5) * 6,
        (node.y + pEndY) * 0.5 + 3,
        pEndX,
        pEndY,
      );
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(lAngle);
      ctx.scale(sc, sc);

      if (depthLayer > 0.32) {
        ctx.shadowColor = 'rgba(10, 18, 8, 0.32)';
        ctx.shadowBlur = 4;
        ctx.shadowOffsetX = 1;
        ctx.shadowOffsetY = 2;
      }

      if (shapeKind === 'maple') {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(0, leafLen * 0.28);
        ctx.quadraticCurveTo(leafWid * 0.42, leafLen * 0.52, leafWid * 0.85, leafLen * 0.46);
        ctx.quadraticCurveTo(leafWid * 0.58, leafLen * 0.22, leafWid * 0.48, leafLen * 0.12);
        ctx.quadraticCurveTo(leafWid * 0.88, -leafLen * 0.08, leafWid * 1.18, -leafLen * 0.38);
        ctx.quadraticCurveTo(leafWid * 0.72, -leafLen * 0.34, leafWid * 0.45, -leafLen * 0.28);
        ctx.quadraticCurveTo(leafWid * 0.52, -leafLen * 0.70, 0, -leafLen * 1.04);
        ctx.quadraticCurveTo(-leafWid * 0.52, -leafLen * 0.70, -leafWid * 0.45, -leafLen * 0.28);
        ctx.quadraticCurveTo(-leafWid * 0.72, -leafLen * 0.34, -leafWid * 1.18, -leafLen * 0.38);
        ctx.quadraticCurveTo(-leafWid * 0.88, -leafLen * 0.08, -leafWid * 0.48, leafLen * 0.12);
        ctx.quadraticCurveTo(-leafWid * 0.58, leafLen * 0.22, -leafWid * 0.85, leafLen * 0.46);
        ctx.quadraticCurveTo(-leafWid * 0.42, leafLen * 0.52, 0, leafLen * 0.28);
        ctx.closePath();
        ctx.fill();

        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = 'rgba(255, 225, 190, 0.28)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, leafLen * 0.24);
        ctx.lineTo(0, -leafLen * 0.90);
        ctx.moveTo(0, leafLen * 0.12);
        ctx.lineTo(leafWid * 0.98, -leafLen * 0.32);
        ctx.moveTo(0, leafLen * 0.12);
        ctx.lineTo(-leafWid * 0.98, -leafLen * 0.32);
        ctx.stroke();
      } else if (shapeKind === 'birch') {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(0, leafLen * 0.48);
        ctx.quadraticCurveTo(leafWid * 1.15, leafLen * 0.24, leafWid * 0.92, -leafLen * 0.18);
        ctx.quadraticCurveTo(leafWid * 0.52, -leafLen * 0.62, 0, -leafLen);
        ctx.quadraticCurveTo(-leafWid * 0.52, -leafLen * 0.62, -leafWid * 0.92, -leafLen * 0.18);
        ctx.quadraticCurveTo(-leafWid * 1.15, leafLen * 0.24, 0, leafLen * 0.48);
        ctx.closePath();
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = depthLayer > 0.5 ? 'rgba(255,250,200,0.32)' : 'rgba(25,38,16,0.32)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(0, leafLen * 0.44);
        ctx.lineTo(0, -leafLen * 0.9);
        for (const vy of [-0.4, -0.05, 0.25]) {
          ctx.moveTo(0, leafLen * vy);
          ctx.lineTo(leafWid * 0.62, leafLen * (vy - 0.22));
          ctx.moveTo(0, leafLen * vy);
          ctx.lineTo(-leafWid * 0.62, leafLen * (vy - 0.22));
        }
        ctx.stroke();
      } else if (shapeKind === 'jacaranda') {
        // Trumpet/bell-shaped lavender-violet Jacaranda florets clustered on the pedicel
        for (let b = -1; b <= 1; b++) {
          ctx.save();
          ctx.translate(b * 6.5, Math.abs(b) * 3.5);
          ctx.rotate(b * 0.38);
          ctx.fillStyle = b === 0 ? col : pal[(i + Math.abs(b)) % pal.length];
          ctx.beginPath();
          ctx.moveTo(-leafWid * 0.42, leafLen * 0.34);
          ctx.quadraticCurveTo(-leafWid * 0.84, -leafLen * 0.32, -leafWid * 0.32, -leafLen * 0.78);
          ctx.lineTo(0, -leafLen * 0.54);
          ctx.lineTo(leafWid * 0.32, -leafLen * 0.78);
          ctx.quadraticCurveTo(leafWid * 0.84, -leafLen * 0.32, leafWid * 0.42, leafLen * 0.34);
          ctx.closePath();
          ctx.fill();
          ctx.shadowColor = 'transparent';
          ctx.fillStyle = 'rgba(246, 236, 255, 0.48)';
          ctx.beginPath();
          ctx.arc(0, leafLen * 0.08, leafWid * 0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (shapeKind === 'gulmohar') {
        // Orchid-like 5-petaled fiery scarlet Gulmohar flower with white/gold upper standard petal
        for (let p = 0; p < 5; p++) {
          ctx.save();
          ctx.rotate((p / 5) * Math.PI * 2);
          ctx.fillStyle = p === 0 ? '#ffd86b' : col;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(-leafWid * 0.46, -leafLen * 0.52, -leafWid * 0.34, -leafLen * 0.96);
          ctx.quadraticCurveTo(0, -leafLen * 1.10, leafWid * 0.34, -leafLen * 0.96);
          ctx.quadraticCurveTo(leafWid * 0.46, -leafLen * 0.52, 0, 0);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.shadowColor = 'transparent';
        ctx.fillStyle = '#fff0a6';
        ctx.beginPath();
        ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (shapeKind === 'rhodo') {
        // Alternating glossy dark green laurel leaves & bell-truss crimson Lali Gurans blossoms
        if (i % 3 === 0) {
          ctx.fillStyle = i % 6 === 0 ? '#24471b' : '#345e25';
          ctx.beginPath();
          ctx.moveTo(0, leafLen * 0.4);
          ctx.quadraticCurveTo(leafWid * 0.95, 0, 0, -leafLen * 1.05);
          ctx.quadraticCurveTo(-leafWid * 0.95, 0, 0, leafLen * 0.4);
          ctx.closePath();
          ctx.fill();
          ctx.shadowColor = 'transparent';
          ctx.strokeStyle = 'rgba(170, 210, 120, 0.34)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(0, leafLen * 0.35);
          ctx.lineTo(0, -leafLen * 0.92);
          ctx.stroke();
        } else {
          for (let p = 0; p < 5; p++) {
            ctx.save();
            ctx.rotate((p / 5) * Math.PI * 2);
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.ellipse(0, -leafLen * 0.44, leafWid * 0.46, leafLen * 0.46, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          ctx.shadowColor = 'transparent';
          ctx.fillStyle = '#ffe594';
          ctx.beginPath();
          ctx.arc(0, 0, 3.0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(0, -leafLen * 1.12);
        ctx.bezierCurveTo(leafWid * 0.25, -leafLen * 0.62, leafWid * 1.12, -leafLen * 0.22, leafWid * 0.98, leafLen * 0.28);
        ctx.bezierCurveTo(leafWid * 0.84, leafLen * 0.64, leafWid * 0.26, leafLen * 0.62, 0, leafLen * 0.42);
        ctx.bezierCurveTo(-leafWid * 0.26, leafLen * 0.62, -leafWid * 0.84, leafLen * 0.64, -leafWid * 0.98, leafLen * 0.28);
        ctx.bezierCurveTo(-leafWid * 1.12, -leafLen * 0.22, -leafWid * 0.25, -leafLen * 0.62, 0, -leafLen * 1.12);
        ctx.closePath();
        ctx.fill();

        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = depthLayer > 0.5 ? 'rgba(240,255,212,0.32)' : 'rgba(18,32,14,0.32)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, leafLen * 0.42);
        ctx.lineTo(0, -leafLen * 0.96);
        for (const vy of [-0.35, -0.05, 0.22]) {
          ctx.moveTo(0, leafLen * vy);
          ctx.quadraticCurveTo(leafWid * 0.42, leafLen * (vy - 0.14), leafWid * 0.72, leafLen * (vy - 0.25));
          ctx.moveTo(0, leafLen * vy);
          ctx.quadraticCurveTo(-leafWid * 0.42, leafLen * (vy - 0.14), -leafWid * 0.72, leafLen * (vy - 0.25));
        }
        ctx.stroke();
      }
      ctx.restore();
    }
    return register(c, true, 1, 1, true);
  };

  // 19a. Japanese Sakura (100% pedicel-connected cherry blossom umbels + spur leaves along dark cherry twigs)
  const [sakC, sakCtx] = makeCanvas(512, 512);
  sakCtx.clearRect(0, 0, 512, 512);
  const sakRand = makeSeedRand(9101);
  const sakTwigNodes = drawBranchAnchoredShootSkeleton(
    sakCtx,
    '#3e2421',
    'rgba(182, 134, 126, 0.36)',
    sakRand,
  );
  const sakShadowCols = ['#c87592', '#d2849e', '#be6987'];
  const sakMidCols = ['#f3b5c9', '#f7c8d7', '#eea1bc'];
  const sakSunCols = ['#fce3ec', '#fff0f5', '#fad4e2'];

  // Young bronze-green serrated cherry spur leaves emerging on visible petioles at twig nodes
  for (let i = 0; i < 48; i++) {
    const node = sakTwigNodes[i % sakTwigNodes.length];
    const side = i % 2 === 0 ? 1 : -1;
    const ang = node.ang + side * (0.45 + sakRand() * 0.85);
    const dist = 12 + sakRand() * 18;
    const lx = node.x + Math.cos(ang) * dist;
    const ly = node.y + Math.sin(ang) * dist;
    sakCtx.strokeStyle = '#586936';
    sakCtx.lineWidth = 2.0;
    sakCtx.beginPath();
    sakCtx.moveTo(node.x, node.y);
    sakCtx.lineTo(lx, ly);
    sakCtx.stroke();

    sakCtx.save();
    sakCtx.translate(lx, ly);
    sakCtx.rotate(ang + Math.PI * 0.5);
    sakCtx.fillStyle = i % 2 === 0 ? '#4e6c38' : '#648247';
    sakCtx.beginPath();
    sakCtx.moveTo(0, -23);
    sakCtx.quadraticCurveTo(10.5, 0, 0, 18);
    sakCtx.quadraticCurveTo(-10.5, 0, 0, -23);
    sakCtx.fill();
    sakCtx.restore();
  }

  // 195 Sakura blossoms & plump buds 100% tethered via crimson-green pedicels directly to twig nodes
  for (let i = 0; i < 195; i++) {
    const depthLayer = i / 195;
    const node = sakTwigNodes[i % sakTwigNodes.length];
    const side = i % 2 === 0 ? 1 : -1;
    const ang = node.ang + side * (0.35 + sakRand() * 0.95) + (sakRand() - 0.5) * 0.3;
    const reach = 9 + Math.pow(sakRand(), 0.78) * node.spread;
    const bx = THREE.MathUtils.clamp(node.x + Math.cos(ang) * reach, 34, 478);
    const by = THREE.MathUtils.clamp(node.y + Math.sin(ang) * reach, 34, 478);
    const sc = 0.74 + sakRand() * 0.52;
    const pal = depthLayer < 0.3 ? sakShadowCols : depthLayer < 0.72 ? sakMidCols : sakSunCols;
    const pCol = pal[Math.floor(sakRand() * pal.length)];

    // Visible curved floral pedicel connecting EVERY blossom & bud to the woody twig spur!
    sakCtx.strokeStyle = '#6b4248';
    sakCtx.lineWidth = 2.1;
    sakCtx.beginPath();
    sakCtx.moveTo(node.x, node.y);
    sakCtx.quadraticCurveTo((node.x + bx) * 0.5, (node.y + by) * 0.5 + 3, bx, by);
    sakCtx.stroke();

    sakCtx.save();
    sakCtx.translate(bx, by);
    sakCtx.rotate(sakRand() * Math.PI * 2);
    sakCtx.scale(sc, sc);
    if (i % 7 === 0) {
      sakCtx.fillStyle = '#cf5c82';
      sakCtx.beginPath();
      sakCtx.ellipse(0, 0, 6.5, 11, 0, 0, Math.PI * 2);
      sakCtx.fill();
    } else {
      for (let p = 0; p < 5; p++) {
        sakCtx.save();
        sakCtx.rotate((p / 5) * Math.PI * 2);
        sakCtx.fillStyle = pCol;
        sakCtx.beginPath();
        sakCtx.moveTo(0, 0);
        sakCtx.quadraticCurveTo(12, -14, 5.5, -24);
        sakCtx.lineTo(0, -19.5);
        sakCtx.lineTo(-5.5, -24);
        sakCtx.quadraticCurveTo(-12, -14, 0, 0);
        sakCtx.closePath();
        sakCtx.fill();
        sakCtx.restore();
      }
      sakCtx.fillStyle = '#9e264d';
      sakCtx.beginPath();
      sakCtx.arc(0, 0, 4.5, 0, Math.PI * 2);
      sakCtx.fill();
      sakCtx.strokeStyle = '#d9728f';
      sakCtx.lineWidth = 0.9;
      for (let st = 0; st < 7; st++) {
        const sa = (st / 7) * Math.PI * 2;
        sakCtx.beginPath();
        sakCtx.moveTo(0, 0);
        sakCtx.lineTo(Math.cos(sa) * 7.2, Math.sin(sa) * 7.2);
        sakCtx.stroke();
        sakCtx.fillStyle = '#ffe285';
        sakCtx.beginPath();
        sakCtx.arc(Math.cos(sa) * 7.5, Math.sin(sa) * 7.5, 1.2, 0, Math.PI * 2);
        sakCtx.fill();
      }
    }
    sakCtx.restore();
  }
  const sakuraBlossomMap = register(sakC, true, 1, 1, true);

  // 19b. Maple, Broadleaf (Peepal), Birch
  const mapleFoliageMap = drawLeafSprayCard(
    9102,
    '#443025',
    ['#751e16', '#8a261a', '#641b13'],
    ['#b83a24', '#cf4e27', '#9b2a1e'],
    ['#df7626', '#e89532', '#efab3e'],
    135,
    27,
    22,
    'maple',
  );
  const broadleafFoliageMap = drawLeafSprayCard(
    9103,
    '#493a2b',
    ['#213b1c', '#2a4822', '#26411e'],
    ['#36592e', '#466c36', '#3d6331'],
    ['#567e3e', '#688d46', '#769a50'],
    155,
    26,
    17,
    'heart',
  );
  const birchLeafMap = drawLeafSprayCard(
    9104,
    '#7c766d',
    ['#5b702b', '#6d8234', '#4e6325'],
    ['#98aa3c', '#b4b83c', '#889e39'],
    ['#d9bc46', '#e8cf60', '#c8c448'],
    170,
    22,
    15,
    'birch',
  );

  // 19c. Jacaranda, Gulmohar, & Himalayan Rhododendron (Lali Gurans)
  const jacarandaBloomMap = drawLeafSprayCard(
    9105,
    '#4e4034',
    ['#523b96', '#6248ad', '#6b52bd'],
    ['#7b62cf', '#8f77e2', '#7056c2'],
    ['#a792ee', '#bca9f7', '#9982ea'],
    145,
    18,
    12,
    'jacaranda',
  );
  const gulmoharBloomMap = drawLeafSprayCard(
    9106,
    '#4a3a2a',
    ['#9c2214', '#b52b19', '#c2341b'],
    ['#e0431d', '#f25c22', '#cc3116'],
    ['#f77d24', '#fa9932', '#f26a20'],
    135,
    18,
    12,
    'gulmohar',
  );
  const rhodoBloomMap = drawLeafSprayCard(
    9107,
    '#473527',
    ['#87152c', '#9c1b36', '#751226'],
    ['#bf2444', '#d43152', '#ad1d3b'],
    ['#e64768', '#f0607e', '#db3959'],
    145,
    20,
    14,
    'rhodo',
  );

  // 19e. Silver Birch Papery Peeling Ivory Bark + Tapered Lenticels + Knot Scars + Normal Map (512x512)
  const [sbC, sbCtx] = makeCanvas(512, 512);
  const [sbHC, sbHCtx] = makeCanvas(512, 512);
  sbCtx.fillStyle = '#e5ded1';
  sbCtx.fillRect(0, 0, 512, 512);
  sbHCtx.fillStyle = '#848484';
  sbHCtx.fillRect(0, 0, 512, 512);
  const sbRand = makeSeedRand(9108);

  // Horizontal papery bark bands & curled peeling edges showing warm amber inner cambium
  for (let i = 0; i < 65; i++) {
    const by = sbRand() * 512;
    const bh = 8 + sbRand() * 24;
    const tone = i % 3 === 0 ? 'rgba(244, 240, 231, 0.55)' : i % 3 === 1 ? 'rgba(206, 196, 180, 0.45)' : 'rgba(176, 134, 96, 0.22)';
    for (const oy of [-512, 0, 512]) {
      sbCtx.fillStyle = tone;
      sbCtx.fillRect(0, by + oy, 512, bh);
      // Thin curled paper-bark shadow edge
      sbCtx.strokeStyle = 'rgba(128, 96, 68, 0.34)';
      sbCtx.lineWidth = 1.6;
      sbCtx.beginPath();
      sbCtx.moveTo(0, by + oy);
      sbCtx.bezierCurveTo(160, by + oy + (sbRand() - 0.5) * 6, 340, by + oy + (sbRand() - 0.5) * 6, 512, by + oy);
      sbCtx.stroke();
      sbHCtx.strokeStyle = i % 2 === 0 ? 'rgba(215,215,215,0.6)' : 'rgba(55,55,55,0.5)';
      sbHCtx.lineWidth = 2.0;
      sbHCtx.beginPath();
      sbHCtx.moveTo(0, by + oy);
      sbHCtx.lineTo(512, by + oy);
      sbHCtx.stroke();
    }
  }
  // Tapered organic dark charcoal lenticel streaks (no boxy fillRect strips!)
  for (let i = 0; i < 320; i++) {
    const lx = sbRand() * 512;
    const ly = sbRand() * 512;
    const lw = 14 + sbRand() * 72;
    const lh = 1.2 + sbRand() * 3.8;
    const lCol = sbRand() > 0.25 ? 'rgba(40, 35, 31, 0.78)' : 'rgba(92, 78, 64, 0.52)';
    for (const ox of [-512, 0, 512]) {
      if (lx + ox < -lw || lx + ox > 512 + lw) continue;
      sbCtx.fillStyle = lCol;
      sbCtx.beginPath();
      sbCtx.moveTo(lx + ox, ly);
      sbCtx.quadraticCurveTo(lx + ox + lw * 0.5, ly - lh, lx + ox + lw, ly + (sbRand() - 0.5) * 2);
      sbCtx.quadraticCurveTo(lx + ox + lw * 0.5, ly + lh, lx + ox, ly);
      sbCtx.closePath();
      sbCtx.fill();

      sbHCtx.fillStyle = 'rgba(42, 42, 42, 0.65)';
      sbHCtx.beginPath();
      sbHCtx.ellipse(lx + ox + lw * 0.5, ly, lw * 0.45, lh * 0.8, 0, 0, Math.PI * 2);
      sbHCtx.fill();
    }
  }
  // Diamond-shaped dark cork branch scars / knots
  for (let k = 0; k < 22; k++) {
    const kx = sbRand() * 512;
    const ky = sbRand() * 512;
    const kw = 14 + sbRand() * 20;
    const kh = 7 + sbRand() * 10;
    for (const ox of [-512, 0, 512]) {
      sbCtx.fillStyle = 'rgba(34, 29, 25, 0.84)';
      sbCtx.beginPath();
      sbCtx.moveTo(kx + ox - kw, ky);
      sbCtx.quadraticCurveTo(kx + ox, ky - kh, kx + ox + kw, ky);
      sbCtx.quadraticCurveTo(kx + ox, ky + kh, kx + ox - kw, ky);
      sbCtx.closePath();
      sbCtx.fill();
      sbHCtx.fillStyle = 'rgba(28, 28, 28, 0.85)';
      sbHCtx.beginPath();
      sbHCtx.ellipse(kx + ox, ky, kw * 0.8, kh * 0.8, 0, 0, Math.PI * 2);
      sbHCtx.fill();
    }
  }
  const barkSilverBirchMap = register(sbC, true, 1, 3);
  const barkSilverBirchNormal = register(heightToNormalCanvas(sbHC, 1.8), false, 1, 3);

  // 21. Crisp Feathery Pinnate Woodland Fern Frond Card (for lush understory ferns & roadside shrubs)
  const [fernC, fernCtx] = makeCanvas(512, 512);
  fernCtx.clearRect(0, 0, 512, 512);
  const fernRand = makeSeedRand(9512);
  const drawPinnateFrond = (
    rootX: number,
    rootY: number,
    len: number,
    ang: number,
    baseCol: string,
    tipCol: string,
  ) => {
    fernCtx.save();
    fernCtx.translate(rootX, rootY);
    fernCtx.rotate(ang);
    // Rachis central stem
    fernCtx.strokeStyle = '#4e6f31';
    fernCtx.lineWidth = 3.2;
    fernCtx.beginPath();
    fernCtx.moveTo(0, 0);
    fernCtx.quadraticCurveTo(10, -len * 0.5, 0, -len);
    fernCtx.stroke();

    const pairs = 15;
    for (let p = 1; p <= pairs; p++) {
      const t = p / pairs;
      const py = -t * len;
      const curveX = Math.sin(t * Math.PI) * 5;
      const pinnaLen = (1 - Math.pow(t, 1.35)) * 74 + 14;
      const pinnaW = Math.max(4.5, (1 - t * 0.55) * 11.5);
      fernCtx.fillStyle = t > 0.55 ? tipCol : baseCol;
      for (const side of [-1, 1]) {
        fernCtx.save();
        fernCtx.translate(curveX, py);
        fernCtx.rotate(side * (1.16 - t * 0.25));
        fernCtx.beginPath();
        fernCtx.moveTo(0, 0);
        fernCtx.quadraticCurveTo(pinnaW * 0.75, -pinnaLen * 0.45, 0, -pinnaLen);
        fernCtx.quadraticCurveTo(-pinnaW * 0.65, -pinnaLen * 0.45, 0, 0);
        fernCtx.closePath();
        fernCtx.fill();
        fernCtx.restore();
      }
    }
    fernCtx.restore();
  };

  for (let f = 0; f < 5; f++) {
    const offA = (f - 2) * 0.24 + (fernRand() - 0.5) * 0.08;
    const len = 340 + (f % 2) * 44;
    drawPinnateFrond(
      256 + (f - 2) * 14,
      478,
      len,
      offA,
      f % 2 === 0 ? '#3a6127' : '#4a7531',
      f % 2 === 0 ? '#689941' : '#7eb04e',
    );
  }
  const fernFrondMap = register(fernC, true, 1, 1, true);

  return {
    janaki,
    meadowMap,
    meadowNormal,
    meadowRough,
    meadowAo,
    pebbleMap,
    pebbleNormal,
    pebbleRough,
    pebbleAo,
    cobbleMap,
    cobbleNormal,
    cobbleRough,
    cobbleAo,
    brickMap,
    brickNormal,
    brickRough,
    brickAo,
    sandstoneMap,
    sandstoneNormal,
    sandstoneRough,
    sandstoneAo,
    whiteStuccoMap,
    whiteStuccoNormal,
    whiteStuccoRough,
    roofTileMap,
    roofTileNormal,
    woodMap,
    woodNormal,
    barkMap,
    barkNormal,
    pineCanopyMap,
    pineNeedlesMap,
    palmFrondMap,
    palmBarkMap,
    palmBarkNormal,
    palmCrownFiberMap,
    coconutHuskMap,
    coconutHuskNormal,
    rockMap,
    rockNormal,
    rockRough,
    rockAo,
    waterNormal,
    crateFaceMap,
    crateNormal,
    windowGlassMap,
    dhakaMap,
    stupaEyesMap,
    stupaDomeMap,
    janakiFacadeMap,
    pashupatiGateMap,
    tigerPeltMap,
    marbleWalkMap,
    marbleWalkNormal,
    marbleWalkRough,
    marbleWalkAo,
    monumentPlaqueTex,
    monumentPlaqueNormal,
    valleyMapBoardTex,
    courtyardMandalaMap,
    courtyardMandalaNormal,
    terracottaMap,
    terracottaNormal,
    terracottaRough,
    leatherBallMap,
    leatherBallNormal,
    leatherBallRough,
    contactShadowMap,
    aniflowScreenMap,
    agentScreenMap,
    clockFaceMap,
    basaltCarvedMap,
    basaltCarvedNormal,
    basaltCarvedRough,
    basaltCarvedAo,
    agedBronzeMap,
    agedBronzeNormal,
    agedBronzeRough,
    sakuraBlossomMap,
    mapleFoliageMap,
    broadleafFoliageMap,
    jacarandaBloomMap,
    gulmoharBloomMap,
    rhodoBloomMap,
    birchLeafMap,
    barkSilverBirchMap,
    barkSilverBirchNormal,
    barkCherryMap,
    cypressFoliageMap,
    fernFrondMap,
    createSignTexture,
    dispose: () => {
      janaki.dispose();
      textures.forEach((t) => t.dispose());
    },
  };
}

function createTerminalCanvas(
  header: string,
  lines: string[],
  accent: string,
): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(512, 320);
  ctx.fillStyle = '#0c121a';
  ctx.fillRect(0, 0, 512, 320);

  ctx.strokeStyle = '#2d3b4e';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 492, 300);

  ctx.fillStyle = '#182433';
  ctx.fillRect(10, 10, 492, 46);
  ctx.fillStyle = accent;
  ctx.fillRect(10, 54, 492, 3);

  ctx.fillStyle = '#e5ecf4';
  ctx.font = 'bold 21px monospace';
  ctx.fillText(header, 24, 40);

  ctx.font = '18px monospace';
  lines.forEach((line, idx) => {
    ctx.fillStyle = idx === lines.length - 1 ? accent : '#cfd9e6';
    ctx.fillText(line, 24, 96 + idx * 42);
  });

  return canvas;
}
