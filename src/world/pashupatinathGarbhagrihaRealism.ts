import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { weldLatheSeamNormals } from './janakiMandirCraft';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { PashupatinathPbrMaterials } from './pashupatinathTextures';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  if (typeof document === 'undefined') {
    const noop = () => {};
    const fakeData = { data: new Uint8ClampedArray(w * h * 4) };
    const fakeGrad = { addColorStop: noop };
    const fakeCtx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: 'round',
      lineJoin: 'round',
      globalAlpha: 1,
      fillRect: noop,
      strokeRect: noop,
      clearRect: noop,
      rect: noop,
      clip: noop,
      beginPath: noop,
      arc: noop,
      ellipse: noop,
      moveTo: noop,
      lineTo: noop,
      quadraticCurveTo: noop,
      bezierCurveTo: noop,
      closePath: noop,
      fill: noop,
      stroke: noop,
      translate: noop,
      rotate: noop,
      scale: noop,
      save: noop,
      restore: noop,
      createLinearGradient: () => fakeGrad,
      createRadialGradient: () => fakeGrad,
      getImageData: () => fakeData,
      createImageData: () => fakeData,
      putImageData: noop,
    } as unknown as CanvasRenderingContext2D;
    return [{ width: w, height: h, getContext: () => fakeCtx } as unknown as HTMLCanvasElement, fakeCtx];
  }
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })!];
}

function hash2d(x: number, y: number, seed = 43): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function heightCanvasToNormal(heightCanvas: HTMLCanvasElement, strength = 2.0): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const ctx = heightCanvas.getContext('2d', { willReadFrequently: true });
  const src = ctx ? ctx.getImageData(0, 0, w, h).data : new Uint8ClampedArray(w * h * 4);
  const [out, outCtx] = makeCanvas(w, h);
  const img = outCtx.createImageData(w, h);
  const dst = img.data;
  const sample = (x: number, y: number) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;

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
      const dx = tr + 2 * r + br - (tl + 2 * l + bl);
      const dy = bl + 2 * b + br - (tl + 2 * t + tr);
      let nx = -dx * strength;
      let ny = -dy * strength;
      let nz = 1.0;
      const inv = 1 / Math.hypot(nx, ny, nz);
      nx *= inv;
      ny *= inv;
      nz *= inv;
      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  outCtx.putImageData(img, 0, 0);
  return out;
}

function buildTex(
  canvas: HTMLCanvasElement,
  srgb: boolean,
  repX = 1,
  repY = 1,
  clamp = false,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// ============================================================================
// 1. REALISTIC REPOUSSÉ & KEELED SCALE TEXTURES FOR VASUKI NAGA
// ============================================================================

/**
 * Generates high-resolution 512x512 imbricated keeled cobra scale maps
 * (albedo + height->normal + roughness) replacing the old polka-dot circles.
 */
export function createRealisticNagaSilverMaterial(scope: object): THREE.MeshStandardMaterial {
  return getCachedMaterial(scope, 'pashupati-garbha-naga-silver-mat-v3', () => {
    const s = 512;
    const [aCanvas, aCtx] = makeCanvas(s, s);
    const [hCanvas, hCtx] = makeCanvas(s, s);
    const [rCanvas, rCtx] = makeCanvas(s, s);

    // Dark oxidized silver-pewter base crevices
    aCtx.fillStyle = '#333944';
    aCtx.fillRect(0, 0, s, s);
    hCtx.fillStyle = '#242424';
    hCtx.fillRect(0, 0, s, s);
    rCtx.fillStyle = '#a8a8a8'; // matte oxidized crevices (~0.66 roughness)
    rCtx.fillRect(0, 0, s, s);

    // 32 rows x 22 cols of tightly imbricated diamond/lanceolate keeled cobra scales
    const rows = 32;
    const cols = 22;
    const rowH = s / rows;
    const colW = s / cols;

    for (let r = -1; r <= rows + 1; r++) {
      const off = ((r % 2) + 2) % 2 === 1 ? colW * 0.5 : 0;
      for (let c = -1; c <= cols + 1; c++) {
        const jitterX = (hash2d(c, r, 19) - 0.5) * colW * 0.08;
        const jitterY = (hash2d(c, r, 37) - 0.5) * rowH * 0.06;
        const cx = c * colW + off + colW * 0.5 + jitterX;
        const cy = r * rowH + rowH * 0.5 + jitterY;
        const rx = colW * 0.58;
        const ry = rowH * 0.88;
        const tone = hash2d(c, r, 73);
        const shade = Math.round(196 + tone * 34);

        const drawPointedScale = (ctx: CanvasRenderingContext2D) => {
          ctx.beginPath();
          ctx.moveTo(cx, cy - ry);
          ctx.bezierCurveTo(cx + rx * 0.85, cy - ry * 0.38, cx + rx * 0.96, cy + ry * 0.35, cx, cy + ry * 0.96);
          ctx.bezierCurveTo(cx - rx * 0.96, cy + ry * 0.35, cx - rx * 0.85, cy - ry * 0.38, cx, cy - ry);
          ctx.closePath();
        };

        // Albedo: imbricated pointed scale with subtle sterling silver sheen & dark overlap rim
        const gA = aCtx.createLinearGradient(cx, cy - ry, cx, cy + ry);
        gA.addColorStop(0, `rgb(${Math.round(shade * 0.52)}, ${Math.round(shade * 0.56)}, ${Math.round(shade * 0.64)})`);
        gA.addColorStop(0.38, `rgb(${shade}, ${shade + 4}, ${Math.min(255, shade + 10)})`);
        gA.addColorStop(0.82, `rgb(${Math.round(shade * 0.84)}, ${Math.round(shade * 0.87)}, ${Math.round(shade * 0.94)})`);
        gA.addColorStop(1, '#4b5565');
        aCtx.fillStyle = gA;
        drawPointedScale(aCtx);
        aCtx.fill();
        aCtx.strokeStyle = 'rgba(22, 26, 34, 0.72)';
        aCtx.lineWidth = 1.1;
        aCtx.stroke();

        // Central longitudinal reptilian keel highlight along each scale
        aCtx.strokeStyle = 'rgba(246, 249, 255, 0.38)';
        aCtx.lineWidth = 1.25;
        aCtx.beginPath();
        aCtx.moveTo(cx, cy - ry * 0.55);
        aCtx.lineTo(cx, cy + ry * 0.65);
        aCtx.stroke();

        // Height map: pillowed convex scale plate + prominent longitudinal keel
        const gH = hCtx.createRadialGradient(cx, cy + ry * 0.05, 1, cx, cy, Math.max(rx, ry));
        gH.addColorStop(0, '#ededed');
        gH.addColorStop(0.65, '#9d9d9d');
        gH.addColorStop(1, '#2a2a2a');
        hCtx.fillStyle = gH;
        drawPointedScale(hCtx);
        hCtx.fill();

        hCtx.strokeStyle = '#ffffff';
        hCtx.lineWidth = 1.6;
        hCtx.beginPath();
        hCtx.moveTo(cx, cy - ry * 0.45);
        hCtx.lineTo(cx, cy + ry * 0.68);
        hCtx.stroke();

        // Roughness map: polished raised silver crest vs matte oxidized overlap crevices
        const rVal = Math.round(48 + tone * 26);
        rCtx.fillStyle = `rgb(${rVal}, ${rVal}, ${rVal})`;
        drawPointedScale(rCtx);
        rCtx.fill();
        rCtx.strokeStyle = '#9c9c9c';
        rCtx.lineWidth = 1.2;
        rCtx.stroke();
      }
    }

    // Subtle antique patina & micro-grain variation across the silver casting
    for (let i = 0; i < 2400; i++) {
      const gx = hash2d(i, 3, 101) * s;
      const gy = hash2d(i, 7, 107) * s;
      aCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(20,24,30,0.08)';
      aCtx.fillRect(gx, gy, 1.5, 1.5);
    }

    const albedoTex = getCachedTexture('pashupati-garbha-naga-albedo-v3', () =>
      buildTex(aCanvas, true, 2, 2),
    );
    const normalTex = getCachedTexture('pashupati-garbha-naga-normal-v3', () =>
      buildTex(heightCanvasToNormal(hCanvas, 2.5), false, 2, 2),
    );
    const roughTex = getCachedTexture('pashupati-garbha-naga-rough-v3', () =>
      buildTex(rCanvas, false, 2, 2),
    );

    return new THREE.MeshStandardMaterial({
      map: albedoTex,
      normalMap: normalTex,
      normalScale: new THREE.Vector2(1.05, 1.05),
      roughnessMap: roughTex,
      color: 0xd0d8e4,
      metalness: 0.86,
      roughness: 0.86,
      envMapIntensity: 0.90,
      side: THREE.DoubleSide,
    });
  });
}

/**
 * Generates realistic overlapping crescent ventral cobra belly scutes
 * in aged champagne-gold / antique brass patina (replacing flat yellow stripes).
 */
export function createRealisticNagaBellyMaterial(scope: object): THREE.MeshStandardMaterial {
  return getCachedMaterial(scope, 'pashupati-garbha-naga-belly-gold-mat-v3', () => {
    const s = 512;
    const [aCanvas, aCtx] = makeCanvas(s, s);
    const [hCanvas, hCtx] = makeCanvas(s, s);
    const [rCanvas, rCtx] = makeCanvas(s, s);
    aCtx.fillStyle = '#997b38';
    aCtx.fillRect(0, 0, s, s);
    hCtx.fillStyle = '#505050';
    hCtx.fillRect(0, 0, s, s);
    rCtx.fillStyle = '#808080';
    rCtx.fillRect(0, 0, s, s);

    const scutes = 20;
    const scuteH = s / scutes;
    for (let i = -1; i <= scutes + 1; i++) {
      const y = i * scuteH;
      const tone = hash2d(i, 5, 199);
      const gA = aCtx.createLinearGradient(0, y, 0, y + scuteH);
      gA.addColorStop(0, '#785a20');
      gA.addColorStop(0.18, tone > 0.5 ? '#e4ca82' : '#d9bc6e');
      gA.addColorStop(0.76, '#c4a14c');
      gA.addColorStop(1, '#684c17');

      aCtx.fillStyle = gA;
      aCtx.beginPath();
      aCtx.moveTo(0, y + scuteH * 0.14);
      aCtx.quadraticCurveTo(s * 0.5, y - scuteH * 0.12, s, y + scuteH * 0.14);
      aCtx.lineTo(s, y + scuteH * 1.05);
      aCtx.quadraticCurveTo(s * 0.5, y + scuteH * 0.80, 0, y + scuteH * 1.05);
      aCtx.closePath();
      aCtx.fill();

      // Subtle lateral edge scute border sutures
      aCtx.strokeStyle = 'rgba(58, 40, 12, 0.52)';
      aCtx.lineWidth = 1.6;
      aCtx.stroke();

      const gH = hCtx.createLinearGradient(0, y, 0, y + scuteH);
      gH.addColorStop(0, '#444444');
      gH.addColorStop(0.26, '#e2e2e2');
      gH.addColorStop(0.84, '#bdbdbd');
      gH.addColorStop(1, '#3c3c3c');
      hCtx.fillStyle = gH;
      hCtx.fill();

      const rVal = Math.round(62 + tone * 22);
      rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rCtx.fill();
    }

    // Fine longitudinal brushed striations along scutes
    for (let i = 0; i < 1600; i++) {
      const x = hash2d(i, 1, 221) * s;
      const y = hash2d(i, 2, 223) * s;
      aCtx.fillStyle = i % 2 === 0 ? 'rgba(255, 246, 210, 0.08)' : 'rgba(65, 45, 14, 0.08)';
      aCtx.fillRect(x, y, 2.0, 6.0);
    }

    const albedoTex = getCachedTexture('pashupati-garbha-belly-albedo-v3', () =>
      buildTex(aCanvas, true, 1, 1.5),
    );
    const normalTex = getCachedTexture('pashupati-garbha-belly-normal-v3', () =>
      buildTex(heightCanvasToNormal(hCanvas, 1.4), false, 1, 1.5),
    );
    const roughTex = getCachedTexture('pashupati-garbha-belly-rough-v3', () =>
      buildTex(rCanvas, false, 1, 1.5),
    );

    return new THREE.MeshStandardMaterial({
      map: albedoTex,
      normalMap: normalTex,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughnessMap: roughTex,
      color: 0xe6ce8a,
      metalness: 0.80,
      roughness: 0.72,
      envMapIntensity: 0.85,
      side: THREE.DoubleSide,
    });
  });
}

/**
 * Generates realistic reptilian cobra eyes with radial amber/ruby iris fibers
 * and a crisp vertical slit pupil under wet clearcoat.
 */
export function createRealisticNagaEyeMaterial(
  scope: object,
  isRoyalRuby: boolean,
): THREE.MeshPhysicalMaterial {
  const key = isRoyalRuby ? 'pashupati-naga-eye-ruby-mat-v1' : 'pashupati-naga-eye-amber-mat-v1';
  return getCachedMaterial(scope, key, () => {
    const texKey = isRoyalRuby ? 'pashupati-naga-eye-ruby-tex-v1' : 'pashupati-naga-eye-amber-tex-v1';
    const eyeTex = getCachedTexture(texKey, () => {
      const s = 128;
      const [c, ctx] = makeCanvas(s, s);
      const cx = s * 0.5;
      const cy = s * 0.5;

      // Dark limbal outer sclera
      ctx.fillStyle = '#140b08';
      ctx.fillRect(0, 0, s, s);

      const irisGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, s * 0.44);
      if (isRoyalRuby) {
        irisGrad.addColorStop(0, '#ff8e53');
        irisGrad.addColorStop(0.35, '#d92818');
        irisGrad.addColorStop(0.75, '#7c1008');
        irisGrad.addColorStop(1, '#1d0504');
      } else {
        irisGrad.addColorStop(0, '#ffe27a');
        irisGrad.addColorStop(0.35, '#d88c1e');
        irisGrad.addColorStop(0.78, '#7a400a');
        irisGrad.addColorStop(1, '#1a0c04');
      }
      ctx.fillStyle = irisGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.44, 0, Math.PI * 2);
      ctx.fill();

      // Radial reptilian iris striations
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 232, 168, 0.28)' : 'rgba(35, 10, 4, 0.34)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 10, cy + Math.sin(a) * 10);
        ctx.lineTo(cx + Math.cos(a) * (s * 0.41), cy + Math.sin(a) * (s * 0.41));
        ctx.stroke();
      }

      // Vertical reptilian slit pupil
      ctx.fillStyle = '#050406';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 7.5, s * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle glossy highlight fleck
      ctx.fillStyle = 'rgba(255, 250, 240, 0.72)';
      ctx.beginPath();
      ctx.arc(cx - 11, cy - 12, 4.2, 0, Math.PI * 2);
      ctx.fill();

      return buildTex(c, true, 1, 1, true);
    });

    return new THREE.MeshPhysicalMaterial({
      map: eyeTex,
      color: 0xffffff,
      emissive: isRoyalRuby ? 0x3b0705 : 0x2e1803,
      emissiveIntensity: 0.22,
      roughness: 0.04,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.015,
      ior: 1.48,
    });
  });
}

/**
 * Generates an anatomical snake eye globe whose UVs are planar-projected from the
 * +Z cornea front so the radial iris & vertical slit pupil appear centered without distortion.
 */
export function createCobraEyeCorneaGeometry(radius = 0.0145): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, 18, 14);
  geo.scale(0.95, 1.0, 0.78);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const maxR = radius * 1.02;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (z >= -radius * 0.15) {
      uv.setXY(
        i,
        THREE.MathUtils.clamp(0.5 + (x / maxR) * 0.45, 0.04, 0.96),
        THREE.MathUtils.clamp(0.5 + (y / maxR) * 0.45, 0.04, 0.96),
      );
    } else {
      // Back hemisphere inside socket uses dark limbal edge
      uv.setXY(i, 0.04, 0.04);
    }
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

// ============================================================================
// 2. ANATOMICAL SCULPTED COBRA GEOMETRY (BODY, RIBBED HOOD, HEAD, JAW, FANGS, TONGUE, CROWN)
// ============================================================================

/**
 * Generates an anatomical serpent body tube with a slightly keeled dorsal ridge,
 * flatter ventral belly, and smooth coiled-tail taper.
 */
export function createRealisticSerpentBodyGeometry(
  curve: THREE.CatmullRomCurve3,
  tubularSegs: number,
  radialSegs: number,
  radiusFn: (t: number) => number,
): THREE.BufferGeometry {
  const pts = curve.getSpacedPoints(tubularSegs);
  const tangents: THREE.Vector3[] = [];
  for (let i = 0; i <= tubularSegs; i++) {
    tangents.push(curve.getTangentAt(i / tubularSegs).normalize());
  }

  const normals: THREE.Vector3[] = [];
  const binormals: THREE.Vector3[] = [];
  const t0 = tangents[0];
  const ref = Math.abs(t0.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const n0 = new THREE.Vector3().crossVectors(t0, ref).normalize();
  const b0 = new THREE.Vector3().crossVectors(t0, n0).normalize();
  normals.push(n0);
  binormals.push(b0);

  for (let i = 1; i <= tubularSegs; i++) {
    const prevN = normals[i - 1].clone();
    const axis = new THREE.Vector3().crossVectors(tangents[i - 1], tangents[i]);
    if (axis.lengthSq() > 1e-8) {
      axis.normalize();
      const angle = Math.acos(THREE.MathUtils.clamp(tangents[i - 1].dot(tangents[i]), -1, 1));
      prevN.applyAxisAngle(axis, angle).normalize();
    }
    const bi = new THREE.Vector3().crossVectors(tangents[i], prevN).normalize();
    normals.push(prevN);
    binormals.push(bi);
  }

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    const baseR = Math.max(0.001, radiusFn(t));
    const p = pts[i];
    const n = normals[i];
    const b = binormals[i];

    for (let j = 0; j <= radialSegs; j++) {
      const u = j / radialSegs;
      const theta = u * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      // Subtle reptilian muscular rib + dorsal spinal ridge cross-section
      const dorsalKeel = cosT > 0.4 ? Math.pow((cosT - 0.4) / 0.6, 2.0) * 0.12 : 0;
      const ventralFlat = cosT < -0.35 ? -Math.pow((-cosT - 0.35) / 0.65, 1.5) * 0.10 : 0;
      const muscleRipple = 1.0 + 0.025 * Math.sin(t * Math.PI * 14.0);
      const r = baseR * (1.0 + dorsalKeel + ventralFlat) * muscleRipple;

      positions.push(
        p.x + (n.x * cosT + b.x * sinT) * r,
        p.y + (n.y * cosT + b.y * sinT) * r,
        p.z + (n.z * cosT + b.z * sinT) * r,
      );
      uvs.push(u * 1.4, t * 5.2);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + j + 1;
      const d = i * stride + j + 1;
      indices.push(a, d, b, b, d, c);
    }
  }

  // Tapered tip caps
  const startTip = positions.length / 3;
  const sp = pts[0].clone().addScaledVector(tangents[0], -radiusFn(0) * 1.2);
  positions.push(sp.x, sp.y, sp.z);
  uvs.push(0.5, 0);
  for (let j = 0; j < radialSegs; j++) {
    indices.push(startTip, j + 1, j);
  }
  const endRing = tubularSegs * stride;
  const endTip = positions.length / 3;
  const ep = pts[tubularSegs].clone().addScaledVector(tangents[tubularSegs], radiusFn(1) * 0.8);
  positions.push(ep.x, ep.y, ep.z);
  uvs.push(0.5, 1);
  for (let j = 0; j < radialSegs; j++) {
    indices.push(endRing + j, endRing + j + 1, endTip);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates an anatomical expanded Cobra Hood with sculpted cervical rib
 * undulations, concave cupped throat, dorsal spinal crest, and tapered occipital neck.
 */
export function createRealisticCobraHoodGeometry(isBellyShield: boolean): THREE.BufferGeometry {
  if (isBellyShield) {
    const vSegs = 28;
    const uSegs = 20;
    const height = 0.44;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let iv = 0; iv <= vSegs; iv++) {
      const v = iv / vSegs;
      const y = 0.015 + v * height;
      // Sleek pear/teardrop anatomical cobra hood flare (not circular balloon)
      const hoodFlare = Math.sin(Math.pow(v, 0.82) * Math.PI) * (0.65 + 0.35 * Math.sin(v * Math.PI * 0.72));
      const halfW = 0.028 + 0.098 * Math.pow(Math.max(0, hoodFlare), 0.78);
      const archForwardZ = Math.pow(v, 1.38) * 0.088;

      for (let iu = 0; iu <= uSegs; iu++) {
        const u = iu / uSegs;
        const s = (u - 0.5) * 2;
        const x = s * halfW;
        const edgeCup = Math.pow(Math.abs(s), 1.85) * 0.030 * Math.sin(v * Math.PI);
        const centralColumn = Math.exp(-Math.pow(s / 0.34, 2)) * 0.014 * Math.sin(v * Math.PI);
        // Subtle 7-rib anatomical cervical rib flutes sweeping outward along hood
        const ribFlute =
          Math.sin(v * Math.PI * 14.0 - Math.abs(s) * 2.4) *
          0.0032 *
          Math.sin(Math.abs(s) * Math.PI) *
          Math.sin(v * Math.PI);
        const z = archForwardZ + edgeCup + centralColumn + ribFlute + 0.008;
        positions.push(x, y, z);
        uvs.push(u, v * 1.4);
      }
    }

    const stride = uSegs + 1;
    for (let iv = 0; iv < vSegs; iv++) {
      for (let iu = 0; iu < uSegs; iu++) {
        const a = iv * stride + iu;
        const b = a + 1;
        const c = (iv + 1) * stride + iu + 1;
        const d = (iv + 1) * stride + iu;
        indices.push(a, b, c, a, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  // Solid 3D volumetric dorsal+ventral hood with distinct rib ridges & dorsal spectacle emboss
  const vSegs = 34;
  const thetaSegs = 38;
  const height = 0.485;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    const y = v * height;
    const hoodFlare = Math.sin(Math.pow(v, 0.82) * Math.PI) * (0.65 + 0.35 * Math.sin(v * Math.PI * 0.72));
    const halfW = 0.038 + 0.132 * Math.pow(Math.max(0, hoodFlare), 0.78);
    const archForwardZ = Math.pow(v, 1.38) * 0.088;
    const halfThick = 0.030 * (1 - 0.52 * v) + 0.011 * Math.sin(v * Math.PI);

    for (let it = 0; it <= thetaSegs; it++) {
      const u = it / thetaSegs;
      const theta = u * Math.PI * 2;
      const s = Math.cos(theta); // -1 .. +1 across width
      const dirZ = Math.sin(theta); // +1 front, -1 back
      const x = s * halfW;

      const edgeCup = Math.pow(Math.abs(s), 1.85) * 0.036 * Math.sin(v * Math.PI);
      const dorsalSpine = dirZ < 0 ? Math.exp(-Math.pow(s / 0.22, 2)) * 0.022 * Math.sin(v * Math.PI) : 0;
      const ribRelief =
        Math.sin(v * Math.PI * 14.0 - Math.abs(s) * 2.4) *
        0.0034 *
        Math.sin(Math.abs(s) * Math.PI) *
        Math.sin(v * Math.PI);

      // Subtle chased Cobra Spectacle / Binocellate dorsal markings around v=0.62
      const eyeSpotDist = Math.hypot((Math.abs(s) - 0.38) * 1.1, (v - 0.62) * 2.1);
      const spectacleBoss =
        dirZ < -0.25 ? Math.exp(-Math.pow((eyeSpotDist - 0.14) / 0.06, 2)) * 0.0045 : 0;

      const zOffset =
        dirZ > 0
          ? dirZ * (0.007 * Math.sin(v * Math.PI) + 0.019 * (1 - v)) + ribRelief
          : dirZ * halfThick - dorsalSpine - spectacleBoss - ribRelief * 0.6;
      const z = archForwardZ + edgeCup + zOffset;

      positions.push(x, y, z);
      uvs.push(u * 1.8, v * 1.4);
    }
  }

  const stride = thetaSegs + 1;
  for (let iv = 0; iv < vSegs; iv++) {
    for (let it = 0; it < thetaSegs; it++) {
      const a = iv * stride + it;
      const b = a + 1;
      const c = (iv + 1) * stride + it + 1;
      const d = (iv + 1) * stride + it;
      indices.push(a, c, b, a, d, c);
    }
  }

  const topRing = vSegs * stride;
  const capIdx = positions.length / 3;
  positions.push(0, height + 0.012, Math.pow(1, 1.38) * 0.088);
  uvs.push(0.5, 1.4);
  for (let it = 0; it < thetaSegs; it++) {
    indices.push(topRing + it, capIdx, topRing + it + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a delicate filigree hood-rim piping that traces the exact perimeter contour
 * of `createRealisticCobraHoodGeometry(false)` with zero floating gap or thick cartoon borders.
 */
export function createRealisticCobraHoodRimGeometry(): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  const steps = 16;
  const height = 0.485;
  const sampleEdge = (v: number, sx: number) => {
    const hoodFlare = Math.sin(Math.pow(v, 0.82) * Math.PI) * (0.65 + 0.35 * Math.sin(v * Math.PI * 0.72));
    const halfW = 0.038 + 0.132 * Math.pow(Math.max(0, hoodFlare), 0.78);
    const archForwardZ = Math.pow(v, 1.38) * 0.088;
    const edgeCup = 0.036 * Math.sin(v * Math.PI);
    return new THREE.Vector3(sx * halfW, v * height, archForwardZ + edgeCup);
  };
  for (let i = 0; i <= steps; i++) {
    pts.push(sampleEdge(i / steps, -1));
  }
  for (let i = steps - 1; i >= 0; i--) {
    pts.push(sampleEdge(i / steps, 1));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, 44, 0.0040, 8, false);
}

/**
 * Generates an anatomical recessed mouth palate cavity tucked inside the upper cobra skull.
 */
export function createCobraMouthPalateGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.056, 16, 10);
  geo.scale(0.86, 0.24, 1.36);
  return geo;
}

/**
 * Generates an anatomical venomous Cobra skull/head with flared temporal muscles,
 * overhanging supraocular brow ridges, deep orbital eye sockets, nostril pits,
 * sculpted rostral shield, and flat parietal cephalic plates.
 */
export function createRealisticCobraHeadGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.086, 32, 24);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i);
    let y = p.getY(i);
    let z = p.getZ(i);
    const zNorm = THREE.MathUtils.clamp(z / 0.086, -1, 1); // -1 occiput .. +1 snout
    const xAbs = Math.abs(x / 0.086);

    // Sharp triangular viper/cobra head taper: wide temporal jaws, blunt squared snout
    const jawFlare =
      zNorm < 0.08
        ? 1.24 - 0.22 * Math.abs(zNorm)
        : 1.24 - 0.64 * Math.pow(zNorm, 1.18);

    // Pronounced supraocular brow ridges shielding the eyes
    const browRidge =
      y > 0.008 && zNorm > -0.05 && zNorm < 0.62
        ? 0.022 * Math.exp(-Math.pow((xAbs - 0.48) / 0.20, 2))
        : 0;
    // Deep recessed orbital eye sockets beneath the brow ridges
    const eyeHollow =
      y > -0.015 && y < 0.024 && zNorm > 0.22 && zNorm < 0.56
        ? -0.015 * Math.exp(-Math.pow((xAbs - 0.58) / 0.16, 2))
        : 0;
    // Paired nostril pits near the snout tip
    const nostrilPit =
      y > -0.006 && y < 0.022 && zNorm > 0.72 && zNorm < 0.92
        ? -0.007 * Math.exp(-Math.pow((xAbs - 0.24) / 0.10, 2))
        : 0;
    // Subtle midline labial notch at snout front for tongue emergence
    const labialNotch =
      y < -0.008 && zNorm > 0.80
        ? 0.008 * Math.exp(-Math.pow(xAbs / 0.16, 2))
        : 0;
    // Flattened reptilian parietal crown shield
    const crownPlate = y > 0.026 ? -0.018 * (y - 0.026) * 2.8 : 0;
    // Subtle inter-ocular cranial groove
    const midGroove =
      y > 0.012 && zNorm > 0.12 && zNorm < 0.70
        ? -0.006 * Math.exp(-Math.pow(xAbs / 0.14, 2))
        : 0;

    x *= 1.02 * jawFlare;
    y = y * (y < 0 ? 0.34 : 0.68) + browRidge + eyeHollow + nostrilPit + labialNotch + crownPlate + midGroove;
    z *= 1.62;
    p.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates an articulated tapered lower mandible jaw with chin mental groove.
 */
export function createRealisticCobraJawGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.068, 22, 16);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i);
    let y = p.getY(i);
    let z = p.getZ(i);
    const zNorm = THREE.MathUtils.clamp(z / 0.068, -1, 1);
    const taper = zNorm > 0 ? 1.05 - 0.54 * Math.pow(zNorm, 1.15) : 1.05;
    x *= 0.88 * taper;
    y *= y > 0 ? 0.14 : 0.32;
    z *= 1.48;
    p.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a delicately curved hollow-aspect venom fang (Lathe + curvature).
 */
export function createCurvedCobraFangGeometry(): THREE.BufferGeometry {
  const geo = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0046, 0.0),
        new THREE.Vector2(0.0042, -0.006),
        new THREE.Vector2(0.0030, -0.015),
        new THREE.Vector2(0.0014, -0.023),
        new THREE.Vector2(0.0, -0.028),
      ],
      10,
    ),
    10,
  );
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = THREE.MathUtils.clamp(-y / 0.028, 0, 1);
    // Curve fang tip gently backward into the mouth
    pos.setZ(i, pos.getZ(i) - 0.006 * t * t);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a realistic Y-forked serpent tongue geometry (single merged mesh).
 */
export function createForkedCobraTongueGeometry(): THREE.BufferGeometry {
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, -0.006, 0.032),
    new THREE.Vector3(0, -0.015, 0.056),
  ]);
  const stem = new THREE.TubeGeometry(stemCurve, 8, 0.0032, 6, false).toNonIndexed();

  const forkParts: THREE.BufferGeometry[] = [stem];
  for (const sx of [-1, 1]) {
    const tineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.015, 0.054),
      new THREE.Vector3(sx * 0.008, -0.020, 0.072),
      new THREE.Vector3(sx * 0.017, -0.026, 0.086),
    ]);
    const tine = new THREE.TubeGeometry(tineCurve, 6, 0.0018, 5, false).toNonIndexed();
    forkParts.push(tine);
  }
  const merged = mergeGeometries(forkParts, false)!;
  merged.computeVertexNormals();
  return merged;
}

/**
 * Generates a chased Nepalese Makuta lotus-diadem crown (replacing the plain yellow cone)
 * with a low scalloped band and 5 sculpted upright lotus-crest petals.
 */
export function createRealisticCobraDiademGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const band = weldLatheSeamNormals(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.036, 0.0),
        new THREE.Vector2(0.044, 0.008),
        new THREE.Vector2(0.041, 0.022),
        new THREE.Vector2(0.032, 0.026),
        new THREE.Vector2(0.0, 0.024),
      ],
      18,
    ),
    18,
  ).toNonIndexed();
  parts.push(band);

  // 5 scalloped lotus-leaf crestlets around the front/sides of the diadem
  const petalShape = new THREE.Shape();
  petalShape.moveTo(-0.012, 0);
  petalShape.quadraticCurveTo(-0.015, 0.022, 0, 0.038);
  petalShape.quadraticCurveTo(0.015, 0.022, 0.012, 0);
  petalShape.closePath();
  const basePetal = new THREE.ExtrudeGeometry(petalShape, {
    depth: 0.006,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 1,
    curveSegments: 6,
  }).toNonIndexed();

  for (let i = 0; i < 5; i++) {
    const a = ((i - 2) / 2) * 0.72;
    const p = basePetal.clone();
    const sc = i === 2 ? 1.25 : 1.0 - Math.abs(i - 2) * 0.14;
    p.scale(sc, sc, sc);
    p.rotateX(-0.18);
    p.translate(0, 0.016, 0.036);
    p.rotateY(a);
    parts.push(p);
  }

  const merged = mergeGeometries(parts, false)!;
  merged.computeVertexNormals();
  return merged;
}

// ============================================================================
// 3. PHOTOREALISTIC ANIMATED MILK POOL, STREAM & FOAM BUBBLES
// ============================================================================

/**
 * Generates a high-resolution polar milk-pool disc (40 radial rings x 64 segments)
 * with a concave capillary meniscus curving gently up against the hammered copper bowl wall.
 */
export function createMilkPoolMeniscusGeometry(radius = 0.344): THREE.BufferGeometry {
  const radialRings = 40;
  const angSegs = 64;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  positions.push(0, 0, 0);
  uvs.push(0.5, 0.5);

  for (let ir = 1; ir <= radialRings; ir++) {
    const rNorm = ir / radialRings;
    const r = rNorm * radius;
    // Capillary meniscus curls slightly upward right at the copper rim
    const meniscusY = Math.pow(Math.max(0, (rNorm - 0.84) / 0.16), 2.2) * 0.0055;
    for (let ia = 0; ia <= angSegs; ia++) {
      const theta = (ia / angSegs) * Math.PI * 2;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      positions.push(x, meniscusY, z);
      uvs.push(0.5 + (x / radius) * 0.5, 0.5 + (z / radius) * 0.5);
    }
  }

  const stride = angSegs + 1;
  for (let ia = 0; ia < angSegs; ia++) {
    indices.push(0, 1 + ia + 1, 1 + ia);
  }
  for (let ir = 1; ir < radialRings; ir++) {
    const rowA = 1 + (ir - 1) * stride;
    const rowB = 1 + ir * stride;
    for (let ia = 0; ia < angSegs; ia++) {
      const a = rowA + ia;
      const b = rowA + ia + 1;
      const c = rowB + ia + 1;
      const d = rowB + ia;
      indices.push(a, b, c, a, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a gravity-accelerated parabolic Panchamrit milk stream with natural
 * continuity thinning & Rayleigh-Plateau surface-tension necking.
 */
export function createRealisticMilkStreamGeometry(): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.584, -1.988),
    new THREE.Vector3(0, 0.562, -2.028),
    new THREE.Vector3(0, 0.495, -2.056),
    new THREE.Vector3(0, 0.382, -2.073),
    new THREE.Vector3(0, 0.240, -2.080),
  ]);
  const tubularSegs = 40;
  const radialSegs = 16;
  const pts = curve.getSpacedPoints(tubularSegs);
  const tangents: THREE.Vector3[] = [];
  for (let i = 0; i <= tubularSegs; i++) {
    tangents.push(curve.getTangentAt(i / tubularSegs).normalize());
  }
  const normals: THREE.Vector3[] = [];
  const binormals: THREE.Vector3[] = [];
  const n0 = new THREE.Vector3(1, 0, 0);
  const b0 = new THREE.Vector3().crossVectors(tangents[0], n0).normalize();
  normals.push(n0);
  binormals.push(b0);
  for (let i = 1; i <= tubularSegs; i++) {
    const prevN = normals[i - 1].clone();
    const axis = new THREE.Vector3().crossVectors(tangents[i - 1], tangents[i]);
    if (axis.lengthSq() > 1e-8) {
      axis.normalize();
      const angle = Math.acos(THREE.MathUtils.clamp(tangents[i - 1].dot(tangents[i]), -1, 1));
      prevN.applyAxisAngle(axis, angle).normalize();
    }
    const bi = new THREE.Vector3().crossVectors(tangents[i], prevN).normalize();
    normals.push(prevN);
    binormals.push(bi);
  }

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    const baseR = THREE.MathUtils.lerp(0.022, 0.0085, Math.pow(t, 0.55));
    const plateauPinch = 1.0 + 0.14 * Math.sin(t * Math.PI * 10.0) * Math.pow(t, 1.3);
    const r = baseR * plateauPinch;
    const p = pts[i];
    const n = normals[i];
    const b = binormals[i];

    for (let j = 0; j <= radialSegs; j++) {
      const u = j / radialSegs;
      const theta = u * Math.PI * 2;
      // Slightly wider ribbon-like flattening as it spills off the spout lip
      const ribbonFlatten = 1.0 + (1 - t) * 0.28 * Math.cos(theta * 2.0);
      const rx = r * ribbonFlatten;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      positions.push(
        p.x + (n.x * cosT + b.x * sinT) * rx,
        p.y + (n.y * cosT + b.y * sinT) * rx,
        p.z + (n.z * cosT + b.z * sinT) * rx,
      );
      uvs.push(u, t);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + j + 1;
      const d = i * stride + j + 1;
      indices.push(a, d, b, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a PBR MeshPhysicalMaterial for the milk pool inside the Copper Kund
 * extended with onBeforeCompile so concentric impact ripples, swirling cream eddies,
 * copper-bowl rim warmth, and frothy aeration foam animate smoothly with real PBR lighting.
 */
export function createAnimatedMilkPoolMaterial(): {
  material: THREE.MeshPhysicalMaterial;
  uniforms: { uTime: { value: number } };
} {
  const uniforms = { uTime: { value: 0 } };
  const material = new THREE.MeshPhysicalMaterial({
    color: 0xf7f1e1,
    emissive: 0xfff2d6,
    emissiveIntensity: 0.032,
    roughness: 0.035,
    metalness: 0.01,
    clearcoat: 1.0,
    clearcoatRoughness: 0.018,
    ior: 1.35,
    sheen: 0.30,
    sheenRoughness: 0.36,
    sheenColor: new THREE.Color(0xfff7e6),
    envMapIntensity: 0.88,
    transparent: true,
    opacity: 0.97,
  });

  material.customProgramCacheKey = () => 'pashupati-milk-pool-v2';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.vertexShader =
      `uniform float uTime;\nvarying vec2 vPoolPos;\nvarying float vRippleH;\n` +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
          #include <beginnormal_vertex>
          float _r = length(position.xz);
          float _d = max(0.001, _r);
          float _w1 = cos(_d * 82.0 - uTime * 9.5) * exp(-_d * 7.2) * 0.0024;
          float _w2 = cos(_d * 142.0 - uTime * 13.0) * exp(-_d * 10.5) * 0.0011;
          float _dH = (_w1 * 82.0 + _w2 * 142.0);
          vec2 _rad = position.xz / _d;
          objectNormal = normalize(vec3(-_rad.x * _dH, 1.0, -_rad.y * _dH));
          `,
        )
        .replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          vPoolPos = position.xz;
          float _pr = length(position.xz);
          float _ripple = sin(_pr * 82.0 - uTime * 9.5) * exp(-_pr * 7.2) * 0.0024
                        + sin(_pr * 142.0 - uTime * 13.0) * exp(-_pr * 10.5) * 0.0011;
          vRippleH = _ripple;
          transformed.y += _ripple;
          `,
        );

    shader.fragmentShader =
      `uniform float uTime;\nvarying vec2 vPoolPos;\nvarying float vRippleH;\n` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        float _dist = length(vPoolPos);
        float _ang = atan(vPoolPos.y, vPoolPos.x);
        float _swirl = sin(_ang * 3.0 + _dist * 26.0 - uTime * 1.15) * 0.5 + 0.5;
        float _eddy = sin(_ang * 5.0 - _dist * 38.0 + uTime * 0.90) * 0.5 + 0.5;
        // Rich creamy Panchamrit cow's milk with subtle warm ghee eddies & cool ripple troughs
        vec3 _creamTint = vec3(0.975, 0.922, 0.805);
        vec3 _pureMilk = vec3(0.955, 0.948, 0.925);
        diffuseColor.rgb = mix(_pureMilk, _creamTint, 0.24 + 0.42 * _swirl * _eddy);

        // Micro-shading along concentric wave crests vs troughs for crisp surface relief
        diffuseColor.rgb *= (0.94 + clamp(vRippleH * 38.0, -0.06, 0.07));

        // Warm copper-bowl meniscus bounce tint & translucent edge depth near outer wall
        float _rimFactor = smoothstep(0.20, 0.344, _dist);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.65, 0.48), _rimFactor * 0.46);

        // Frothy aeration foam halo around central stream impact
        float _foamRing = exp(-pow((_dist - 0.024) / 0.022, 2.0));
        float _foamNoise = sin(_ang * 14.0 + uTime * 3.2) * cos(_dist * 165.0 - uTime * 6.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.996, 0.985), clamp(_foamRing * (0.48 + 0.38 * _foamNoise), 0.0, 0.80));
        `,
      );
  };

  return { material, uniforms };
}

/**
 * Generates a scalloped wavy liquid splash collar where the milk stream impacts the pool.
 */
export function createSplashCrownGeometry(): THREE.BufferGeometry {
  const segs = 36;
  const vSegs = 6;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    for (let is = 0; is <= segs; is++) {
      const u = is / segs;
      const theta = u * Math.PI * 2;
      const crownWave = 0.5 + 0.5 * Math.sin(theta * 9.0);
      const r = THREE.MathUtils.lerp(0.011, 0.028, Math.pow(v, 0.72)) + crownWave * 0.004 * v;
      const y = Math.sin(v * Math.PI * 0.85) * (0.006 + crownWave * 0.008) - 0.001;
      positions.push(Math.cos(theta) * r, y, Math.sin(theta) * r);
      uvs.push(u, v);
    }
  }
  const stride = segs + 1;
  for (let iv = 0; iv < vSegs; iv++) {
    for (let is = 0; is < segs; is++) {
      const a = iv * stride + is;
      const b = a + 1;
      const c = (iv + 1) * stride + is + 1;
      const d = (iv + 1) * stride + is;
      indices.push(a, c, b, a, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Animated PBR milk sheet for the horizontal/sloped Jaladhari spout channel (`position.z` flow).
 */
export function createAnimatedSpoutMilkMaterial(): {
  material: THREE.MeshPhysicalMaterial;
  uniforms: { uTime: { value: number } };
} {
  const uniforms = { uTime: { value: 0 } };
  const material = new THREE.MeshPhysicalMaterial({
    color: 0xf7f2e5,
    emissive: 0xfff5e0,
    emissiveIntensity: 0.05,
    transparent: true,
    opacity: 0.90,
    roughness: 0.035,
    metalness: 0.01,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    ior: 1.35,
    envMapIntensity: 0.92,
  });

  material.customProgramCacheKey = () => 'pashupati-spout-milk-v1';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.vertexShader =
      `uniform float uTime;\nvarying vec3 vSpoutPos;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vSpoutPos = position;
        float _sWave = sin(position.z * 32.0 - uTime * 11.0 + position.x * 26.0) * 0.0014;
        if (position.y > 0.068) transformed.y += _sWave;
        `,
      );
    shader.fragmentShader =
      `uniform float uTime;\nvarying vec3 vSpoutPos;\n` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        float _rib = sin(vSpoutPos.x * 48.0 + sin(vSpoutPos.z * 16.0 - uTime * 8.5)) * 0.5 + 0.5;
        float _surge = sin(vSpoutPos.z * 28.0 - uTime * 11.0) * 0.5 + 0.5;
        diffuseColor.rgb = mix(vec3(0.92, 0.90, 0.86), vec3(0.995, 0.985, 0.965), 0.35 + 0.60 * _rib * _surge);
        `,
      );
  };

  return { material, uniforms };
}

/**
 * Creates an animated PBR MeshPhysicalMaterial for the falling Panchamrit milk stream
 * with rapidly descending vertical liquid waves and wet specular shimmer.
 */
export function createAnimatedMilkStreamMaterial(): {
  material: THREE.MeshPhysicalMaterial;
  uniforms: { uTime: { value: number } };
} {
  const uniforms = { uTime: { value: 0 } };
  const material = new THREE.MeshPhysicalMaterial({
    color: 0xfcf9f2,
    emissive: 0xfff7e6,
    emissiveIntensity: 0.12,
    transparent: true,
    opacity: 0.91,
    roughness: 0.04,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    ior: 1.35,
    sheen: 0.25,
    sheenColor: new THREE.Color(0xffffff),
    envMapIntensity: 0.98,
  });

  material.customProgramCacheKey = () => 'pashupati-milk-stream-v1';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.vertexShader =
      `uniform float uTime;\nvarying vec2 vStreamUv;\n` +
      shader.vertexShader
        .replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          vStreamUv = uv;
          float _flowWave = sin(uv.y * 34.0 - uTime * 16.0 + uv.x * 6.28318) * 0.0014
                          + sin(uv.y * 62.0 - uTime * 22.0) * 0.0008;
          transformed += normal * (_flowWave * smoothstep(0.02, 0.25, uv.y));
          `,
        );

    shader.fragmentShader =
      `uniform float uTime;\nvarying vec2 vStreamUv;\n` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        float _streak = sin(vStreamUv.x * 18.85 + vStreamUv.y * 12.0 - uTime * 14.0) * 0.5 + 0.5;
        float _bead = sin(vStreamUv.y * 42.0 - uTime * 19.0) * 0.5 + 0.5;
        diffuseColor.rgb = mix(vec3(0.965, 0.952, 0.915), vec3(1.0, 0.998, 0.99), 0.45 + 0.55 * _streak * _bead);
        `,
      );
  };

  return { material, uniforms };
}

/**
 * Creates a translucent milky water surface for the Yoni Peeth trench with gentle concentric waves.
 */
export function createAnimatedYoniMilkTrenchMaterial(): {
  material: THREE.MeshPhysicalMaterial;
  uniforms: { uTime: { value: number } };
} {
  const uniforms = { uTime: { value: 0 } };
  const material = new THREE.MeshPhysicalMaterial({
    color: 0xf4f2eb,
    emissive: 0xfff3db,
    emissiveIntensity: 0.08,
    transparent: true,
    opacity: 0.86,
    roughness: 0.045,
    metalness: 0.03,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    ior: 1.34,
    envMapIntensity: 0.92,
  });

  material.customProgramCacheKey = () => 'pashupati-yoni-trench-v1';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.vertexShader =
      `uniform float uTime;\nvarying vec2 vTrenchPos;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vTrenchPos = position.xy;
        `,
      );
    shader.fragmentShader =
      `uniform float uTime;\nvarying vec2 vTrenchPos;\n` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        float _tr = length(vTrenchPos);
        float _ta = atan(vTrenchPos.y, vTrenchPos.x);
        float _wave = sin(_tr * 38.0 - uTime * 4.2 + sin(_ta * 3.0) * 0.6) * 0.5 + 0.5;
        diffuseColor.rgb = mix(vec3(0.90, 0.91, 0.92), vec3(0.995, 0.988, 0.965), 0.4 + 0.45 * _wave);
        `,
      );
  };

  return { material, uniforms };
}

// ============================================================================
// 4. HYPER-REALISTIC BOTANICAL BOWL FLOWERS (MULTI-PETAL MARIGOLD, JASMINE, LOTUS/ROSE)
// ============================================================================

/**
 * Generates a true multi-whorl 3D Sayapatri Marigold flower built from 36 individual
 * curved, ruffled ray-floret petals arranged in golden-angle phyllotaxis with
 * vertex color depth (deep terracotta-orange throat -> bright saffron/gold tips).
 */
export function createMultiPetalMarigoldGeometry(
  radius = 0.042,
  variant: 'saffron' | 'gold' = 'saffron',
): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const petalCount = 34;
  const goldenAngle = 2.3999632;

  const deepCol = new THREE.Color(variant === 'saffron' ? 0x8f2202 : 0xa64e02);
  const midCol = new THREE.Color(variant === 'saffron' ? 0xf0650a : 0xf5a614);
  const tipCol = new THREE.Color(variant === 'saffron' ? 0xffa62b : 0xffe04a);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < petalCount; i++) {
    const t = i / (petalCount - 1); // 0 = inner center crown .. 1 = outer skirt
    const angle = i * goldenAngle;
    const radialDist = Math.pow(t, 0.65) * radius * 0.58;
    const pitch = THREE.MathUtils.lerp(0.18, 1.24, Math.pow(t, 0.78)); // upright center -> flared skirt
    const petalLen = radius * THREE.MathUtils.lerp(0.32, 0.66, Math.sin(t * Math.PI * 0.75 + 0.25));
    const petalW = petalLen * 0.52;

    const uSegs = 4;
    const vSegs = 4;
    const pPos: number[] = [];
    const pCol: number[] = [];
    const pUv: number[] = [];
    const pIdx: number[] = [];

    for (let iv = 0; iv <= vSegs; iv++) {
      const v = iv / vSegs;
      const wSpan = petalW * Math.sin(Math.pow(v, 0.62) * Math.PI * 0.92 + 0.14);
      const arch = Math.sin(v * Math.PI * 0.85) * petalLen * 0.16;
      for (let iu = 0; iu <= uSegs; iu++) {
        const u = iu / uSegs;
        const s = u * 2 - 1;
        // Ruffled ligulate petal notches & natural curl
        const ruffle = Math.sin(s * Math.PI * 2.5 + i * 0.9) * 0.0018 * v;
        const cup = (1 - s * s) * 0.0022 * Math.sin(v * Math.PI);
        const lx = s * wSpan;
        const ly = v * petalLen;
        const lz = arch + cup + ruffle;

        // Rotate by pitch around X, then by phyllotaxis angle around Y, then offset radially
        const cosP = Math.cos(pitch);
        const sinP = Math.sin(pitch);
        const ry = ly * cosP - lz * sinP;
        const rz = ly * sinP + lz * cosP + radialDist;

        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        const wx = lx * cosA + rz * sinA;
        const wz = -lx * sinA + rz * cosA;
        const wy = ry + (1 - t) * radius * 0.22;

        pPos.push(wx, wy, wz);
        pUv.push(u, v);

        // Vertex AO & rich botanical throat-to-tip gradient
        if (v < 0.45) {
          tmpCol.copy(deepCol).lerp(midCol, v / 0.45);
        } else {
          tmpCol.copy(midCol).lerp(tipCol, (v - 0.45) / 0.55);
        }
        const ao = 0.70 + 0.30 * Math.pow(v, 0.7) * (0.65 + 0.35 * t);
        pCol.push(tmpCol.r * ao, tmpCol.g * ao, tmpCol.b * ao);
      }
    }

    const stride = uSegs + 1;
    for (let iv = 0; iv < vSegs; iv++) {
      for (let iu = 0; iu < uSegs; iu++) {
        const a = iv * stride + iu;
        const b = a + 1;
        const c = (iv + 1) * stride + iu + 1;
        const d = (iv + 1) * stride + iu;
        pIdx.push(a, b, c, a, c, d);
      }
    }

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.Float32BufferAttribute(pPos, 3));
    pGeo.setAttribute('color', new THREE.Float32BufferAttribute(pCol, 3));
    pGeo.setAttribute('uv', new THREE.Float32BufferAttribute(pUv, 2));
    pGeo.setIndex(pIdx);
    const nonIdx = pGeo.toNonIndexed();
    pGeo.dispose();
    parts.push(nonIdx);
  }

  const merged = mergeGeometries(parts, false)!;
  for (const pt of parts) pt.dispose();
  merged.computeVertexNormals();
  return merged;
}

/**
 * Generates a crisp 7-petal layered Jasmine (Chameli / Bela) star flower
 * with a warm lime-saffron throat fading to creamy ivory tips so it stands out
 * against the white milk pool.
 */
export function createRealisticJasmineBlossomGeometry(radius = 0.032): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const throatCol = new THREE.Color(0xc5b858);
  const ivoryCol = new THREE.Color(0xfcf8ec);
  const tmpCol = new THREE.Color();

  // Outer 7 petals + inner 5 overlapping slightly smaller petals
  const layers = [
    { count: 7, scale: 1.0, tilt: 0.20, yOff: 0.002, phase: 0 },
    { count: 5, scale: 0.68, tilt: 0.52, yOff: 0.005, phase: 0.35 },
  ];

  for (const layer of layers) {
    for (let p = 0; p < layer.count; p++) {
      const ang = (p / layer.count) * Math.PI * 2 + layer.phase;
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);
      const perpX = -sinA;
      const perpZ = cosA;

      const uSegs = 4;
      const vSegs = 6;
      const pPos: number[] = [];
      const pCol: number[] = [];
      const pUv: number[] = [];
      const pIdx: number[] = [];

      for (let iv = 0; iv <= vSegs; iv++) {
        const v = iv / vSegs;
        const len = v * radius * layer.scale;
        const w = radius * layer.scale * 0.25 * Math.sin(Math.pow(v, 0.68) * Math.PI);
        const lift = Math.sin(v * Math.PI * 0.78) * 0.006 * layer.scale + v * Math.sin(layer.tilt) * 0.008;
        for (let iu = 0; iu <= uSegs; iu++) {
          const u = iu / uSegs;
          const s = u * 2 - 1;
          const cup = (1 - s * s) * -0.0022 * Math.sin(v * Math.PI);
          const twist = s * 0.0014 * v;
          pPos.push(
            cosA * len + perpX * s * w,
            layer.yOff + lift + cup + twist,
            sinA * len + perpZ * s * w,
          );
          pUv.push(u, v);
          tmpCol.copy(throatCol).lerp(ivoryCol, smoothStep(0.05, 0.52, v));
          pCol.push(tmpCol.r, tmpCol.g, tmpCol.b);
        }
      }

      const stride = uSegs + 1;
      for (let iv = 0; iv < vSegs; iv++) {
        for (let iu = 0; iu < uSegs; iu++) {
          const a = iv * stride + iu;
          const b = a + 1;
          const c = (iv + 1) * stride + iu + 1;
          const d = (iv + 1) * stride + iu;
          pIdx.push(a, c, b, a, d, c);
        }
      }

      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.Float32BufferAttribute(pPos, 3));
      pGeo.setAttribute('color', new THREE.Float32BufferAttribute(pCol, 3));
      pGeo.setAttribute('uv', new THREE.Float32BufferAttribute(pUv, 2));
      pGeo.setIndex(pIdx);
      const nonIdx = pGeo.toNonIndexed();
      pGeo.dispose();
      parts.push(nonIdx);
    }
  }

  const merged = mergeGeometries(parts, false)!;
  for (const pt of parts) pt.dispose();
  merged.computeVertexNormals();
  return merged;
}

function smoothStep(e0: number, e1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Generates a cupped, naturally curled crimson-rose / blush-pink lotus petal
 * floating on the milk meniscus with vertex-colored throat-to-margin veining.
 */
export function createFloatingRosePetalGeometry(
  width = 0.044,
  length = 0.052,
  variant: 'crimson' | 'lotus-pink' = 'crimson',
): THREE.BufferGeometry {
  const uSegs = 8;
  const vSegs = 10;
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const baseCol = new THREE.Color(variant === 'crimson' ? 0x6b0b1a : 0xd8557c);
  const midCol = new THREE.Color(variant === 'crimson' ? 0xb91c3a : 0xf497b6);
  const rimCol = new THREE.Color(variant === 'crimson' ? 0xe1465c : 0xffd1e0);
  const tmpCol = new THREE.Color();

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    const halfW = width * 0.5 * Math.sin(Math.pow(v, 0.55) * Math.PI * 0.92 + 0.14);
    const z = (v - 0.45) * length;
    const archY = Math.sin(v * Math.PI) * 0.0045 - Math.pow(v - 0.5, 2) * 0.006;

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const s = u * 2 - 1;
      const cup = (s * s) * 0.0052 * Math.sin(v * Math.PI);
      const edgeCurl = Math.pow(Math.max(0, v - 0.72) / 0.28, 1.8) * 0.004 * (1 - s * s * 0.5);
      positions.push(s * halfW, 0.001 + archY + cup + edgeCurl, z);
      uvs.push(u, v);

      const vein = 0.92 + 0.08 * Math.sin(s * Math.PI * 6.0);
      if (v < 0.45) {
        tmpCol.copy(baseCol).lerp(midCol, v / 0.45);
      } else {
        tmpCol.copy(midCol).lerp(rimCol, (v - 0.45) / 0.55);
      }
      colors.push(tmpCol.r * vein, tmpCol.g * vein, tmpCol.b * vein);
    }
  }

  const stride = uSegs + 1;
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = (iv + 1) * stride + iu + 1;
      const d = (iv + 1) * stride + iu;
      indices.push(a, c, b, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Velvety botanical floral materials with subtle wet sheen & vertex-color support.
 */
export function getRealisticBowlFloraMaterials(mats: PashupatinathPbrMaterials) {
  const petalTex = getCachedTexture('pashupati-bowl-petal-micro-tex-v1', () => {
    const s = 128;
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#ececec';
    ctx.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 2) {
      ctx.fillStyle = x % 4 === 0 ? 'rgba(255,255,255,0.18)' : 'rgba(180,170,165,0.15)';
      ctx.fillRect(x, 0, 1.5, s);
    }
    return buildTex(c, true, 1, 1, true);
  });

  const flowerVertexMat = getCachedMaterial(mats, 'pashupati-bowl-flower-vertex-mat-v1', () =>
    new THREE.MeshPhysicalMaterial({
      map: petalTex,
      vertexColors: true,
      roughness: 0.52,
      metalness: 0.01,
      sheen: 0.45,
      sheenRoughness: 0.55,
      sheenColor: new THREE.Color(0xfff1d6),
      clearcoat: 0.22,
      clearcoatRoughness: 0.35,
      side: THREE.DoubleSide,
    }),
  );

  const wetBelPatraMat = getCachedMaterial(mats, 'pashupati-bowl-wet-bel-mat-v1', () => {
    const w = 256;
    const h = 256;
    const [c, ctx] = makeCanvas(w, h);
    const [hC, hCtx] = makeCanvas(w, h);
    const g = ctx.createLinearGradient(0, h, 0, 0);
    g.addColorStop(0, '#18441c');
    g.addColorStop(0.55, '#256629');
    g.addColorStop(1, '#368033');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    hCtx.fillStyle = '#707070';
    hCtx.fillRect(0, 0, w, h);

    // Pinnate lateral veins + central midrib
    for (let i = 0; i < 10; i++) {
      const t = 0.12 + (i / 10) * 0.76;
      const y = (1 - t) * h;
      for (const dir of [-1, 1]) {
        ctx.strokeStyle = 'rgba(130, 190, 86, 0.65)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(w * 0.5, y);
        ctx.quadraticCurveTo(w * 0.5 + dir * w * 0.25, y - 10, w * 0.5 + dir * w * 0.46, y - 26);
        ctx.stroke();

        hCtx.strokeStyle = '#c8c8c8';
        hCtx.lineWidth = 2.2;
        hCtx.beginPath();
        hCtx.moveTo(w * 0.5, y);
        hCtx.quadraticCurveTo(w * 0.5 + dir * w * 0.25, y - 10, w * 0.5 + dir * w * 0.46, y - 26);
        hCtx.stroke();
      }
    }
    ctx.strokeStyle = '#92cc64';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, h);
    ctx.lineTo(w * 0.5, 4);
    ctx.stroke();

    hCtx.strokeStyle = '#efefef';
    hCtx.lineWidth = 5.5;
    hCtx.beginPath();
    hCtx.moveTo(w * 0.5, h);
    hCtx.lineTo(w * 0.5, 4);
    hCtx.stroke();

    const albedo = getCachedTexture('pashupati-bowl-wet-bel-albedo-v1', () =>
      buildTex(c, true, 1, 1, true),
    );
    const normal = getCachedTexture('pashupati-bowl-wet-bel-normal-v1', () =>
      buildTex(heightCanvasToNormal(hC, 1.5), false, 1, 1, true),
    );
    return new THREE.MeshPhysicalMaterial({
      map: albedo,
      normalMap: normal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      color: 0xffffff,
      roughness: 0.26,
      metalness: 0.02,
      clearcoat: 0.82,
      clearcoatRoughness: 0.10,
      side: THREE.DoubleSide,
    });
  });

  const foamBubbleMat = getCachedMaterial(mats, 'pashupati-bowl-milk-foam-mat-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      emissive: 0xfff8eb,
      emissiveIntensity: 0.14,
      roughness: 0.03,
      metalness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      transparent: true,
      opacity: 0.88,
      ior: 1.34,
    }),
  );

  return {
    flowerVertexMat,
    wetBelPatraMat,
    foamBubbleMat,
  };
}

/**
 * Generates an anatomical curved Bilva (Bel Patra) ovate-acuminate leaflet
 * with central midrib crease & curled edges.
 */
export function createRealisticBelLeafGeometry(length = 0.048, maxHalfW = 0.019): THREE.BufferGeometry {
  const uSegs = 6;
  const vSegs = 10;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    // Ovate leaf profile widening around v=0.36 and tapering to an acuminate drip-tip
    const wProfile =
      Math.sin(Math.pow(v, 0.62) * Math.PI) * Math.pow(Math.max(0.001, 1 - v * 0.25), 0.6);
    const halfW = maxHalfW * wProfile;
    const z = v * length;
    const archY = Math.sin(v * Math.PI * 0.85) * 0.0038 - v * v * 0.0022;

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const s = u * 2 - 1;
      const midribCrease = Math.abs(s) * 0.0024 * Math.sin(v * Math.PI);
      const serration = Math.sin(v * Math.PI * 12.0) * 0.0007 * Math.abs(s);
      positions.push(s * (halfW + serration), archY + midribCrease, z);
      uvs.push(u, v);
    }
  }

  const stride = uSegs + 1;
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = (iv + 1) * stride + iu + 1;
      const d = (iv + 1) * stride + iu;
      indices.push(a, c, b, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
