import * as THREE from 'three';

export const LUNGTA_PALETTE = [
  0x2563eb, // Sky / Wisdom (Blue)
  0xf8fafc, // Clouds / Air (White)
  0xdc2626, // Fire / Dharma (Red)
  0x16a34a, // Water / Nature (Green)
  0xeab308, // Earth / Prosperity (Yellow/Gold)
] as const;

export const PRAYER_FLAG_UNIFORMS = {
  uTime: { value: 0 },
  // x, z = wind vector in world space; y = wind speed multiplier (~0.35..1.25)
  uWind: { value: new THREE.Vector3(0.45, 0.58, 0.25) },
};

export function updatePrayerFlagUniforms(
  elapsed: number,
  windX = 0.45,
  windZ = 0.25,
  windSpeed = 0.58,
): void {
  PRAYER_FLAG_UNIFORMS.uTime.value = elapsed;
  PRAYER_FLAG_UNIFORMS.uWind.value.set(windX, THREE.MathUtils.clamp(windSpeed, 0.3, 1.45), windZ);
}

let cachedSingleTextures: THREE.Texture[] | null = null;
let cachedFiveBandTexture: THREE.Texture | null = null;
let cachedRopeMat: THREE.MeshStandardMaterial | null = null;
let cachedPoleMat: THREE.MeshStandardMaterial | null = null;
let cachedFinialMat: THREE.MeshStandardMaterial | null = null;
let cachedDrapeMats: THREE.MeshStandardMaterial[] | null = null;
let cachedPoleBannerMat: THREE.MeshStandardMaterial | null = null;

function createFallbackTexture(rgba: [number, number, number, number]): THREE.DataTexture {
  const tex = new THREE.DataTexture(new Uint8Array(rgba), 1, 1, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function flagHash(a: number, b: number): number {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function drawLungtaWoodblock(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  inkColor: string,
  faintInk: string,
): void {
  ctx.strokeStyle = inkColor;
  ctx.fillStyle = inkColor;

  // Traditional Tibetan double woodblock border
  ctx.lineWidth = Math.max(1.6, w * 0.012);
  ctx.strokeRect(w * 0.07, h * 0.07, w * 0.86, h * 0.86);
  ctx.lineWidth = Math.max(1.0, w * 0.006);
  ctx.strokeRect(w * 0.105, h * 0.105, w * 0.79, h * 0.79);

  // Corner Four Dignities seals (Garuda, Dragon, Snow Lion, Tiger)
  const corners = [
    [w * 0.19, h * 0.20],
    [w * 0.81, h * 0.20],
    [w * 0.19, h * 0.80],
    [w * 0.81, h * 0.80],
  ];
  for (const [cx, cy] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.055, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.022, 0, Math.PI * 2);
    ctx.fill();
  }

  // Central Windhorse (Lungta) medallion & galloping silhouette carrying Norbu Wish-Fulfilling Jewel
  ctx.save();
  ctx.translate(w * 0.5, h * 0.49);
  ctx.strokeStyle = faintInk;
  ctx.lineWidth = Math.max(1.2, w * 0.008);
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.21, 0, Math.PI * 2);
  ctx.stroke();

  // Galloping Windhorse body + arched neck + flowing tail & legs
  ctx.fillStyle = inkColor;
  ctx.beginPath();
  ctx.ellipse(0, h * 0.01, w * 0.11, h * 0.055, -0.08, 0, Math.PI * 2);
  ctx.fill();
  // Head & neck
  ctx.beginPath();
  ctx.moveTo(w * 0.05, -h * 0.02);
  ctx.quadraticCurveTo(w * 0.12, -h * 0.12, w * 0.15, -h * 0.09);
  ctx.quadraticCurveTo(w * 0.13, -h * 0.04, w * 0.09, h * 0.02);
  ctx.closePath();
  ctx.fill();
  // Prancing legs & streaming tail
  ctx.lineWidth = Math.max(2.0, w * 0.015);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w * 0.07, h * 0.03);
  ctx.lineTo(w * 0.13, h * 0.11);
  ctx.moveTo(w * 0.04, h * 0.04);
  ctx.lineTo(w * 0.05, h * 0.13);
  ctx.moveTo(-w * 0.07, h * 0.03);
  ctx.lineTo(-w * 0.14, h * 0.12);
  ctx.moveTo(-w * 0.09, 0);
  ctx.quadraticCurveTo(-w * 0.17, -h * 0.04, -w * 0.19, h * 0.05);
  ctx.stroke();
  // Flaming Norbu jewel triple orb on horse back
  ctx.beginPath();
  ctx.arc(0, -h * 0.075, w * 0.025, 0, Math.PI * 2);
  ctx.arc(-w * 0.022, -h * 0.055, w * 0.020, 0, Math.PI * 2);
  ctx.arc(w * 0.022, -h * 0.055, w * 0.020, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Dense Tibetan mantra script blocks (left/right & top/bottom)
  ctx.fillStyle = faintInk;
  for (let row = 0; row < 5; row++) {
    const y = h * (0.28 + row * 0.09);
    for (let seg = 0; seg < 4; seg++) {
      const len = (0.025 + flagHash(row, seg) * 0.022) * w;
      ctx.fillRect(w * 0.14 + seg * w * 0.034, y, len, h * 0.014);
      ctx.fillRect(w * 0.72 + seg * w * 0.034, y, len, h * 0.014);
    }
  }
  for (let row = 0; row < 3; row++) {
    const y = h * (0.72 + row * 0.045);
    for (let sx = 0.27; sx < 0.70; sx += 0.045) {
      ctx.fillRect(w * sx, y, w * 0.032, h * 0.014);
    }
  }
}

function buildClothPrintTexture(hex: number, idx: number): THREE.Texture {
  if (typeof document === 'undefined') {
    const c = new THREE.Color(hex);
    return createFallbackTexture([
      Math.round(c.r * 255),
      Math.round(c.g * 255),
      Math.round(c.b * 255),
      255,
    ]);
  }
  const s = 256;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return createFallbackTexture([248, 250, 252, 255]);
  }
  const baseColor = new THREE.Color(hex);
  const r = Math.round(baseColor.r * 255);
  const g = Math.round(baseColor.g * 255);
  const b = Math.round(baseColor.b * 255);

  ctx.clearRect(0, 0, s, s);
  ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
  ctx.fillRect(0, 0, s, s);

  // Subtle Himalayan sun-fade & cotton dye mottling
  const fadeGrad = ctx.createLinearGradient(0, 0, 0, s);
  fadeGrad.addColorStop(0.0, 'rgba(0,0,0,0.06)');
  fadeGrad.addColorStop(0.3, 'rgba(255,255,255,0.04)');
  fadeGrad.addColorStop(1.0, 'rgba(255,255,255,0.14)');
  ctx.fillStyle = fadeGrad;
  ctx.fillRect(0, 0, s, s);

  // Crisp woven cotton warp/weft grain
  ctx.strokeStyle = 'rgba(255,255,255,0.075)';
  ctx.lineWidth = 1;
  for (let i = 0; i < s; i += 4) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(s, i);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, s);
    ctx.stroke();
  }

  // Woodblock Tibetan Lungta print
  const inkAlpha = idx === 1 || idx === 4 ? 0.36 : 0.42;
  drawLungtaWoodblock(
    ctx,
    s,
    s,
    `rgba(16, 18, 22, ${inkAlpha})`,
    `rgba(16, 18, 22, ${inkAlpha * 0.72})`,
  );

  // Subtle frayed cotton hem cutout along bottom 10% and outer side corners (alphaTest >= 0.45)
  ctx.globalCompositeOperation = 'destination-out';
  for (let x = 0; x < s; x += 4) {
    const notch = flagHash(x, idx + 11) * 18 + (x < 14 || x > s - 14 ? 8 : 0);
    if (notch > 4) {
      ctx.fillStyle = 'rgba(0,0,0,1)';
      ctx.fillRect(x, s - notch, 3, notch + 1);
    }
  }
  for (let y = 36; y < s; y += 7) {
    if (flagHash(y, idx + 31) > 0.65) {
      ctx.fillRect(0, y, 4 + flagHash(y, 3) * 4, 3);
      ctx.fillRect(s - 5 - flagHash(y, 7) * 4, y, 6, 3);
    }
  }
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function buildFiveBandLungtaTexture(): THREE.Texture {
  if (typeof document === 'undefined') {
    return createFallbackTexture([234, 179, 8, 255]);
  }
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return createFallbackTexture([234, 179, 8, 255]);
  }
  const bandH = canvas.height / LUNGTA_PALETTE.length;
  LUNGTA_PALETTE.forEach((hex, idx) => {
    const c = new THREE.Color(hex);
    ctx.fillStyle = `rgb(${Math.round(c.r * 255)}, ${Math.round(c.g * 255)}, ${Math.round(c.b * 255)})`;
    ctx.fillRect(0, idx * bandH, canvas.width, bandH + 1);

    ctx.strokeStyle = idx === 1 || idx === 4 ? 'rgba(18,22,28,0.28)' : 'rgba(15,18,24,0.34)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(12, idx * bandH + 5, canvas.width - 24, bandH - 10);
    ctx.beginPath();
    ctx.arc(canvas.width * 0.5, idx * bandH + bandH * 0.5, bandH * 0.26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(15, 18, 24, 0.25)';
    ctx.fillRect(22, idx * bandH + bandH * 0.45, canvas.width * 0.22, 2);
    ctx.fillRect(canvas.width * 0.66, idx * bandH + bandH * 0.45, canvas.width * 0.22, 2);
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function applyPrayerFlagClothShader(
  mat: THREE.MeshStandardMaterial,
  mode: 'drape' | 'pole',
): void {
  mat.customProgramCacheKey = () =>
    mode === 'drape' ? 'lungta-drape-flag-v1' : 'lungta-pole-banner-v1';

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = PRAYER_FLAG_UNIFORMS.uTime;
    shader.uniforms.uWind = PRAYER_FLAG_UNIFORMS.uWind;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uTime;
         uniform vec3 uWind;`,
      )
      .replace(
        '#include <begin_vertex>',
        mode === 'drape'
          ? `#include <begin_vertex>
             vec4 flagOriginW = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
             float fPhase = flagOriginW.x * 0.71 + flagOriginW.z * 0.59 + flagOriginW.y * 0.33;
             float pinMask = pow(clamp(1.0 - uv.y, 0.0, 1.0), 1.35);
             float ws = clamp(uWind.y, 0.3, 1.45);
             float waveA = sin(uTime * (3.7 + ws * 1.45) + fPhase + uv.x * 5.2 - (1.0 - uv.y) * 4.5);
             float waveB = cos(uTime * (6.9 + ws * 1.8) + fPhase * 1.7 + uv.y * 8.2);
             float waveC = sin(uTime * 2.15 + fPhase * 0.8);
             vec3 wDir = vec3(uWind.x, 0.0, uWind.z);
             vec3 axisX = normalize(vec3(modelMatrix[0][0], modelMatrix[0][1], modelMatrix[0][2]) + vec3(0.0001, 0.0, 0.0));
             vec3 axisZ = normalize(vec3(modelMatrix[2][0], modelMatrix[2][1], modelMatrix[2][2]) + vec3(0.0, 0.0, 0.0001));
             float localWindX = dot(wDir, axisX);
             float localWindZ = dot(wDir, axisZ);
             transformed.z += (waveA * 0.088 + waveB * 0.028) * pinMask * (0.75 + ws * 0.55) + localWindZ * pinMask * (0.10 + 0.05 * waveC);
             transformed.x += localWindX * pinMask * 0.08 + sin(uTime * 3.1 + fPhase + (1.0 - uv.y) * 3.4) * 0.032 * pinMask;
             transformed.y += pinMask * (0.035 * ws + 0.025 * waveC);`
          : `#include <begin_vertex>
             vec4 flagOriginW = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
             float fPhase = flagOriginW.x * 0.53 + flagOriginW.z * 0.67 + flagOriginW.y * 0.41;
             float pinMask = pow(clamp(uv.x, 0.0, 1.0), 1.15);
             float ws = clamp(uWind.y, 0.3, 1.45);
             float travel = sin(uTime * (4.3 + ws * 1.65) - uv.x * 6.4 + fPhase);
             float ripple = cos(uTime * (7.6 + ws * 2.1) - uv.x * 11.4 + uv.y * 3.4 + fPhase * 1.4);
             float lift = sin(uTime * 2.4 - uv.x * 3.8 + fPhase);
             transformed.z += (travel * 0.095 + ripple * 0.034) * pinMask * (0.78 + ws * 0.55);
             transformed.y += (lift * 0.038 + 0.032 * ws) * pinMask;
             transformed.x -= (1.0 - cos(travel * 0.24)) * pinMask * 0.04;`,
      );
  };
}

export function getLungtaDrapeMaterials(): THREE.MeshStandardMaterial[] {
  if (cachedDrapeMats) return cachedDrapeMats;
  if (!cachedSingleTextures) {
    cachedSingleTextures = LUNGTA_PALETTE.map((hex, i) => buildClothPrintTexture(hex, i));
  }
  cachedDrapeMats = cachedSingleTextures.map((tex) => {
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.86,
      metalness: 0.01,
      alphaTest: 0.45,
      side: THREE.DoubleSide,
    });
    applyPrayerFlagClothShader(mat, 'drape');
    return mat;
  });
  return cachedDrapeMats;
}

export function getLungtaPoleBannerMaterial(): THREE.MeshStandardMaterial {
  if (cachedPoleBannerMat) return cachedPoleBannerMat;
  if (!cachedFiveBandTexture) {
    cachedFiveBandTexture = buildFiveBandLungtaTexture();
  }
  cachedPoleBannerMat = new THREE.MeshStandardMaterial({
    map: cachedFiveBandTexture,
    roughness: 0.82,
    metalness: 0.01,
    side: THREE.DoubleSide,
  });
  applyPrayerFlagClothShader(cachedPoleBannerMat, 'pole');
  return cachedPoleBannerMat;
}

function getSharedPoleMat(): THREE.MeshStandardMaterial {
  if (!cachedPoleMat) {
    cachedPoleMat = new THREE.MeshStandardMaterial({ color: 0x523b28, roughness: 0.86, metalness: 0.02 });
  }
  return cachedPoleMat;
}

function getSharedRopeMat(): THREE.MeshStandardMaterial {
  if (!cachedRopeMat) {
    cachedRopeMat = new THREE.MeshStandardMaterial({ color: 0x7a6952, roughness: 0.94, metalness: 0.01 });
  }
  return cachedRopeMat;
}

function getSharedFinialMat(): THREE.MeshStandardMaterial {
  if (!cachedFinialMat) {
    cachedFinialMat = new THREE.MeshStandardMaterial({
      color: 0xe6b84c,
      roughness: 0.26,
      metalness: 0.88,
    });
  }
  return cachedFinialMat;
}

export interface PrayerFlagGarlandOptions {
  flagCount?: number;
  flagWidth?: number;
  flagHeight?: number;
  sag?: number;
  ropeRadius?: number;
  colorOffset?: number;
  includePoles?: boolean;
  poleBaseGroundY?: (x: number, z: number) => number;
  poleMaterial?: THREE.Material;
}

function buildHeritagePoleGroup(
  height: number,
  topRad: number,
  botRad: number,
  poleMat: THREE.Material,
  finialMat: THREE.Material,
): THREE.Group {
  const poleGroup = new THREE.Group();
  poleGroup.userData.nonCollidable = true;

  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x5c5852,
    roughness: 0.88,
    metalness: 0.06,
  });

  // Carved octagonal stone pedestal collar at ground foot
  const basePts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(botRad * 2.15, 0.0),
    new THREE.Vector2(botRad * 2.10, 0.08),
    new THREE.Vector2(botRad * 1.65, 0.16),
    new THREE.Vector2(botRad * 1.45, 0.24),
    new THREE.Vector2(botRad * 1.12, 0.28),
    new THREE.Vector2(0.0, 0.28),
  ];
  const basePlinth = new THREE.Mesh(new THREE.LatheGeometry(basePts, 8), plinthMat);
  basePlinth.castShadow = true;
  basePlinth.receiveShadow = true;
  basePlinth.userData.nonCollidable = true;
  poleGroup.add(basePlinth);

  // Turned tapered hardwood mast
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(topRad, botRad, height, 12),
    poleMat,
  );
  shaft.position.y = height * 0.5 + 0.04;
  shaft.castShadow = true;
  shaft.userData.nonCollidable = true;
  poleGroup.add(shaft);

  // Brass ferrule reinforcement bands along mast (foot, mid, and rope/banner collar)
  for (const frac of [0.10, 0.52, 0.92]) {
    const rAt = THREE.MathUtils.lerp(botRad, topRad, frac) + 0.006;
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(rAt, 0.0085, 8, 16),
      finialMat,
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.04 + height * frac;
    collar.userData.nonCollidable = true;
    poleGroup.add(collar);
  }

  // Coiled hemp lashing turns near upper tie point + carved cross-peg
  const ropeLashMat = getSharedRopeMat();
  for (const offsetY of [-0.14, -0.115, -0.09]) {
    const lash = new THREE.Mesh(
      new THREE.TorusGeometry(topRad + 0.011, 0.009, 6, 14),
      ropeLashMat,
    );
    lash.rotation.x = Math.PI / 2 + 0.05;
    lash.position.y = height + 0.04 + offsetY;
    lash.userData.nonCollidable = true;
    poleGroup.add(lash);
  }
  const crossPeg = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, topRad * 5.2, 8),
    poleMat,
  );
  crossPeg.rotation.z = Math.PI / 2;
  crossPeg.position.y = height - 0.16;
  crossPeg.userData.nonCollidable = true;
  poleGroup.add(crossPeg);

  // Ornate Nepali Kalash / Gajur brass finial at mast crown
  const gajurPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(topRad * 1.55, 0.0),
    new THREE.Vector2(topRad * 1.35, 0.025),
    new THREE.Vector2(topRad * 1.95, 0.055),
    new THREE.Vector2(topRad * 1.85, 0.092),
    new THREE.Vector2(topRad * 0.85, 0.125),
    new THREE.Vector2(topRad * 1.10, 0.145),
    new THREE.Vector2(topRad * 0.45, 0.185),
    new THREE.Vector2(0.004, 0.245),
    new THREE.Vector2(0.0, 0.255),
  ];
  const gajur = new THREE.Mesh(new THREE.LatheGeometry(gajurPts, 14), finialMat);
  gajur.position.y = height + 0.04;
  gajur.castShadow = true;
  gajur.userData.nonCollidable = true;
  poleGroup.add(gajur);

  return poleGroup;
}

/**
 * Creates a catenary Tibetan Lungta prayer-flag garland between two 3D points,
 * using subdivided GPU-animated cloth flags pinned cleanly along their top rope seam.
 */
export function createWavingPrayerFlagGarland(
  start: THREE.Vector3,
  end: THREE.Vector3,
  options: PrayerFlagGarlandOptions = {},
): { group: THREE.Group; flags: THREE.Mesh[] } {
  const flagCount = options.flagCount ?? 10;
  const flagW = options.flagWidth ?? 0.38;
  const flagH = options.flagHeight ?? 0.48;
  const sag = options.sag ?? 0.68;

  const group = new THREE.Group();
  const flags: THREE.Mesh[] = [];
  const mats = getLungtaDrapeMaterials();
  const ropeMat = getSharedRopeMat();
  const poleMat = options.poleMaterial ?? getSharedPoleMat();
  const finialMat = getSharedFinialMat();

  if (options.includePoles) {
    const getBaseY = options.poleBaseGroundY ?? (() => 0);
    for (const p of [start, end]) {
      const y0 = getBaseY(p.x, p.z);
      const poleH = Math.max(1.2, p.y - y0 + 0.36);
      const heritagePole = buildHeritagePoleGroup(poleH, 0.044, 0.072, poleMat, finialMat);
      heritagePole.position.set(p.x, y0 - 0.06, p.z);
      group.add(heritagePole);
    }
  }

  const ropeRadius = options.ropeRadius ?? 0.016;
  const colorOffset = options.colorOffset ?? 0;
  const mid = start.clone().lerp(end, 0.5);
  mid.y -= sag;
  const curve = new THREE.CatmullRomCurve3([start, mid, end]);
  const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 22, ropeRadius, 6, false), ropeMat);
  rope.userData.nonCollidable = true;
  group.add(rope);

  // Pin top edge of cloth mesh at local y = 0 so shader leaves the rope seam anchored
  const flagGeo = new THREE.PlaneGeometry(flagW, flagH, 5, 6);
  flagGeo.translate(0, -flagH * 0.5, 0);

  const yaw = Math.atan2(end.z - start.z, end.x - start.x);
  for (let i = 1; i <= flagCount; i++) {
    const t = i / (flagCount + 1);
    const pos = curve.getPoint(t);
    const tangent = curve.getTangent(t);
    const pitchAlongRope = Math.atan2(tangent.y, Math.hypot(tangent.x, tangent.z));
    const flag = new THREE.Mesh(flagGeo, mats[(i - 1 + colorOffset) % mats.length]);
    flag.position.set(pos.x, pos.y - ropeRadius * 0.55, pos.z);
    const jitter = (flagHash(i + colorOffset * 13, Math.round(start.x * 10 + end.z * 7)) - 0.5) * 0.14;
    flag.rotation.set(jitter * 0.45, yaw, pitchAlongRope * 0.35 + jitter * 0.25);
    const sVar = 0.94 + flagHash(i * 3, colorOffset + 5) * 0.14;
    flag.scale.set(sVar, sVar, 1);
    flag.userData.nonCollidable = true;
    flag.userData.noSpin = true;
    flag.userData.prayerFlagMode = 'drape';
    group.add(flag);
    flags.push(flag);
  }

  return { group, flags };
}

export interface WavingPoleBannerOptions {
  height?: number;
  bannerWidth?: number;
  bannerHeight?: number;
  baseYaw?: number;
  poleMaterial?: THREE.Material;
  finialMaterial?: THREE.Material;
}

/**
 * Creates a vertical mast flying a unified 5-stripe Buddhist Lungta banner with GPU cloth flutter
 * and subtle wind-vane swaying (explicitly non-spinning and non-collidable).
 */
export function createWavingPoleBanner(options: WavingPoleBannerOptions = {}): {
  group: THREE.Group;
  clothMesh: THREE.Mesh;
} {
  const height = options.height ?? 2.35;
  const bannerW = options.bannerWidth ?? 0.84;
  const bannerH = options.bannerHeight ?? 0.58;
  const baseYaw = options.baseYaw ?? 0.25;

  const group = new THREE.Group();
  group.userData.nonCollidable = true;

  const poleMat = options.poleMaterial ?? getSharedPoleMat();
  const finialMat = options.finialMaterial ?? getSharedFinialMat();
  const heritagePole = buildHeritagePoleGroup(height, 0.032, 0.048, poleMat, finialMat);

  const bannerGeo = new THREE.PlaneGeometry(bannerW, bannerH, 10, 5);
  bannerGeo.translate(bannerW * 0.5, 0, 0);

  const clothMesh = new THREE.Mesh(bannerGeo, getLungtaPoleBannerMaterial());
  clothMesh.position.set(0.025, height - bannerH * 0.58, 0);
  clothMesh.rotation.y = baseYaw;
  clothMesh.userData.nonCollidable = true;
  clothMesh.userData.noSpin = true;
  clothMesh.userData.prayerFlagMode = 'pole';
  clothMesh.userData.onEnvironmentUpdate = (env: {
    elapsed: number;
    windX: number;
    windZ: number;
  }) => {
    const targetYaw = Math.atan2(-env.windZ, env.windX);
    const windSway = Math.sin(env.elapsed * 1.15 + baseYaw * 2.3) * 0.16;
    clothMesh.rotation.y = baseYaw + Math.sin(targetYaw - baseYaw) * 0.28 + windSway;
  };

  group.add(heritagePole, clothMesh);
  return { group, clothMesh };
}
