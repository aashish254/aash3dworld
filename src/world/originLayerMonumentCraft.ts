import * as THREE from 'three';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { makeHeadlessSafeCanvas as makeCanvas } from './canvasCraft';
import { ProceduralTextureSet } from './proceduralTextures';

export interface OriginLayerMaterialBundle {
  basalt: THREE.MeshStandardMaterial;
  titanium: THREE.MeshStandardMaterial;
  gunmetal: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  obsidianGlass: THREE.MeshPhysicalMaterial;
  violetGlass: THREE.MeshPhysicalMaterial;
  cyanGlass: THREE.MeshPhysicalMaterial;
  amberGlass: THREE.MeshPhysicalMaterial;
}

export interface OriginLayerBuildOptions {
  textures: ProceduralTextureSet;
  bundle: OriginLayerMaterialBundle;
  accentMat: THREE.MeshStandardMaterial;
  violetAlloy: THREE.MeshStandardMaterial;
  cyanAccentMat: THREE.MeshStandardMaterial;
  amberAccentMat: THREE.MeshStandardMaterial;
  roseAccentMat: THREE.MeshStandardMaterial;
  emeraldAccentMat: THREE.MeshStandardMaterial;
  stageZ: number;
  faceDir: number;
  makeChamferedSlab: (
    halfW: number,
    halfD: number,
    chamfer: number,
    height: number,
    bevel?: number,
  ) => THREE.BufferGeometry;
  addAnimatedGroup: (
    node: THREE.Object3D,
    onUpdate: (env: { elapsed: number }) => void,
  ) => void;
}

const UP_AXIS = new THREE.Vector3(0, 1, 0);
const _vDir = new THREE.Vector3();
const _vMid = new THREE.Vector3();
const _quat = new THREE.Quaternion();

function makeStrutBetween(
  a: THREE.Vector3,
  b: THREE.Vector3,
  radiusTop: number,
  radiusBottom: number,
  radialSegments: number,
  mat: THREE.Material,
): THREE.Mesh {
  _vDir.subVectors(b, a);
  const len = _vDir.length();
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, Math.max(0.001, len), radialSegments),
    mat,
  );
  _vMid.addVectors(a, b).multiplyScalar(0.5);
  mesh.position.copy(_vMid);
  if (len > 0.0001) {
    _vDir.multiplyScalar(1 / len);
    mesh.quaternion.setFromUnitVectors(UP_AXIS, _vDir);
  }
  return mesh;
}

const SIGNAL_SPECS = [
  { code: '01 DCT', hex: '#a78bfa' },
  { code: '02 PRNU', hex: '#22d3ee' },
  { code: '03 ELA', hex: '#f59e0b' },
  { code: '04 CHRM', hex: '#f472b6' },
  { code: '05 META', hex: '#10b981' },
  { code: '06 ROLL', hex: '#818cf8' },
  { code: '07 NEUR', hex: '#e879f9' },
] as const;

/**
 * Engraved optical bench polar FFT/DCT coordinate platter texture with 8×8 JPEG grid & heatmap.
 */
function getOriginPlatterMat(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  const tex = getCachedTexture('originlayer-platter-dct-v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    const cx = 256;
    const cy = 256;

    const bg = ctx.createRadialGradient(cx, cy, 12, cx, cy, 256);
    bg.addColorStop(0.0, '#1e1038');
    bg.addColorStop(0.45, '#0f0e22');
    bg.addColorStop(0.85, '#080c18');
    bg.addColorStop(1.0, '#04060c');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(cx, cy, 254, 0, Math.PI * 2);
    ctx.fill();

    // Clip inner 8×8 DCT / JPEG quantization grid lattice
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 232, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.16)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i <= 16; i++) {
      const p = i * 32;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, 512);
      ctx.moveTo(0, p);
      ctx.lineTo(512, p);
      ctx.stroke();
    }
    ctx.restore();

    // Concentric polar spectral rings
    const ringSpecs: Array<[number, string, number]> = [
      [240, 'rgba(217, 179, 108, 0.85)', 4],
      [208, 'rgba(167, 139, 250, 0.50)', 2],
      [164, 'rgba(34, 211, 238, 0.36)', 1.8],
      [118, 'rgba(217, 179, 108, 0.38)', 1.5],
      [70, 'rgba(232, 121, 249, 0.45)', 2],
    ];
    for (const [r, col, lw] of ringSpecs) {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 36 vernier azimuth ticks around edge
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const major = i % 3 === 0;
      ctx.strokeStyle = major ? '#f3d9a4' : 'rgba(148, 163, 184, 0.5)';
      ctx.lineWidth = major ? 2.8 : 1.4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (major ? 216 : 224), cy + Math.sin(a) * (major ? 216 : 224));
      ctx.lineTo(cx + Math.cos(a) * 238, cy + Math.sin(a) * 238);
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 16px "JetBrains Mono", monospace';
    ctx.fillStyle = '#ddd6fe';
    ctx.fillText('2D DCT SPECTRUM', cx, cy + 188);
    ctx.fillStyle = '#67e8f9';
    ctx.fillText('PRNU · ELA · C2PA', cx, cy - 188);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, 'originlayer-platter-dct-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xa78bfa,
      emissiveIntensity: 0.36,
      roughness: 0.28,
      metalness: 0.42,
    }),
  );
}

/**
 * 4 bespoke translucent forensic image-slice textures representing OriginLayer's decomposed layers.
 */
function getForensicSliceMat(
  textures: ProceduralTextureSet,
  kind: 'rgb' | 'dct' | 'prnu' | 'ela',
): THREE.MeshBasicMaterial {
  const tex = getCachedTexture(`originlayer-slice-${kind}-v1`, () => {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.clearRect(0, 0, 256, 256);

    if (kind === 'rgb') {
      // Base input provenance frame with C2PA crosshair reticles
      ctx.fillStyle = 'rgba(203, 213, 225, 0.16)';
      ctx.fillRect(10, 10, 236, 236);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.85)';
      ctx.lineWidth = 4;
      ctx.strokeRect(10, 10, 236, 236);
      // Stylized geometric mountain/portrait silhouette placeholder frame
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.65)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(28, 188);
      ctx.lineTo(94, 96);
      ctx.lineTo(148, 152);
      ctx.lineTo(186, 114);
      ctx.lineTo(228, 188);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(174, 72, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(241, 245, 249, 0.92)';
      ctx.fillText('SRC · C2PA', 24, 230);
    } else if (kind === 'dct') {
      // Concentric 2D DCT spectral energy heatmap
      const grad = ctx.createRadialGradient(128, 128, 6, 128, 128, 124);
      grad.addColorStop(0.0, 'rgba(232, 121, 249, 0.62)');
      grad.addColorStop(0.35, 'rgba(139, 92, 246, 0.42)');
      grad.addColorStop(0.75, 'rgba(79, 70, 229, 0.18)');
      grad.addColorStop(1.0, 'rgba(30, 27, 75, 0.08)');
      ctx.fillStyle = grad;
      ctx.fillRect(10, 10, 236, 236);
      ctx.strokeStyle = 'rgba(196, 181, 253, 0.78)';
      ctx.lineWidth = 3.5;
      ctx.strokeRect(10, 10, 236, 236);
      ctx.lineWidth = 1.6;
      for (let r = 24; r <= 104; r += 20) {
        ctx.beginPath();
        ctx.arc(128, 128, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.fillStyle = '#ddd6fe';
      ctx.fillText('2D DCT FFT', 24, 230);
    } else if (kind === 'prnu') {
      // Deterministic pseudo-random CMOS PRNU sensor noise residual speckle matrix
      ctx.fillStyle = 'rgba(8, 47, 73, 0.24)';
      ctx.fillRect(10, 10, 236, 236);
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.85)';
      ctx.lineWidth = 3.5;
      ctx.strokeRect(10, 10, 236, 236);
      for (let y = 20; y < 232; y += 12) {
        for (let x = 20; x < 232; x += 12) {
          const h = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
          const v = h - Math.floor(h);
          if (v > 0.56) {
            ctx.fillStyle = v > 0.84 ? 'rgba(103, 232, 249, 0.72)' : 'rgba(34, 211, 238, 0.34)';
            ctx.fillRect(x, y, 6, 6);
          }
        }
      }
      ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.fillStyle = '#67e8f9';
      ctx.fillText('PRNU NOISE', 24, 230);
    } else {
      // ELA Error Level Analysis amber/magenta tamper bounding-box mask
      ctx.fillStyle = 'rgba(69, 10, 10, 0.22)';
      ctx.fillRect(10, 10, 236, 236);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.88)';
      ctx.lineWidth = 3.5;
      ctx.strokeRect(10, 10, 236, 236);
      // 8x8 anomaly patch grid
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.34)';
      ctx.lineWidth = 1.2;
      for (let k = 1; k < 8; k++) {
        const p = 10 + (k / 8) * 236;
        ctx.beginPath();
        ctx.moveTo(p, 10);
        ctx.lineTo(p, 246);
        ctx.moveTo(10, p);
        ctx.lineTo(246, p);
        ctx.stroke();
      }
      // Highlighted detected manipulation zone
      ctx.fillStyle = 'rgba(244, 63, 94, 0.34)';
      ctx.fillRect(72, 68, 92, 74);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.strokeRect(72, 68, 92, 74);
      ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.fillStyle = '#fde68a';
      ctx.fillText('ELA MASK', 24, 230);
    }

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, `originlayer-slice-mat-${kind}-v1`, () =>
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
}

function getSignalBadgeMat(
  textures: ProceduralTextureSet,
  idx: number,
  code: string,
  accentHex: string,
): THREE.MeshStandardMaterial {
  const tex = getCachedTexture(`originlayer-sig-badge-${idx}-v1`, () => {
    const [c, ctx] = makeCanvas(192, 72);
    ctx.fillStyle = '#0a0b16';
    ctx.fillRect(0, 0, 192, 72);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 5;
    ctx.strokeRect(5, 5, 182, 62);
    ctx.fillStyle = accentHex;
    ctx.fillRect(14, 20, 10, 32);
    ctx.font = '700 28px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(code, 108, 37);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, `originlayer-sig-badge-mat-${idx}-v1`, () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color(accentHex),
      emissiveIntensity: 0.42,
      roughness: 0.28,
      metalness: 0.35,
    }),
  );
}

function getPatentPlateMat(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  const tex = getCachedTexture('originlayer-patent-plate-v1', () => {
    const [c, ctx] = makeCanvas(448, 104);
    ctx.fillStyle = '#0c0b1a';
    ctx.fillRect(0, 0, 448, 104);
    ctx.strokeStyle = '#d9b36c';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 436, 92);
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.72)';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, 420, 76);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillStyle = '#ddd6fe';
    ctx.fillText('PATENT #202641117426', 224, 39);
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillStyle = '#67e8f9';
    ctx.fillText('7-SIGNAL FORENSIC INTERFEROMETER', 224, 70);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, 'originlayer-patent-plate-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xa78bfa,
      emissiveIntensity: 0.38,
      roughness: 0.26,
      metalness: 0.42,
    }),
  );
}

function getSoftLaserBeamMat(
  textures: ProceduralTextureSet,
  key: string,
  hex: string,
): THREE.MeshBasicMaterial {
  const tex = getCachedTexture('originlayer-beam-fade-v1', () => {
    const [c, ctx] = makeCanvas(64, 128);
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0.0, 'rgba(255,255,255,0.0)');
    grad.addColorStop(0.25, 'rgba(255,255,255,0.55)');
    grad.addColorStop(0.85, 'rgba(255,255,255,0.85)');
    grad.addColorStop(1.0, 'rgba(255,255,255,0.12)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });

  return getCachedMaterial(textures, `originlayer-beam-mat-${key}-v1`, () =>
    new THREE.MeshBasicMaterial({
      map: tex,
      color: new THREE.Color(hex),
      transparent: true,
      opacity: 0.40,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
}

/**
 * Builds the ultra-detailed OriginLayer 7-Signal Spectral Interferometer & Layered Forensics Prism.
 * Grounded flush at y = 0 inside the returned group placed at the dais top (y = 0.49).
 * Strictly contained inside stageGlow inner radius (R = 2.216) for zero clipping.
 */
export function buildOriginLayerMonument(
  court: THREE.Group,
  opts: OriginLayerBuildOptions,
): void {
  const {
    textures,
    bundle: b,
    accentMat,
    violetAlloy,
    cyanAccentMat,
    amberAccentMat,
    roseAccentMat,
    emeraldAccentMat,
    stageZ,
    faceDir,
    makeChamferedSlab,
    addAnimatedGroup,
  } = opts;

  const platterMat = getOriginPlatterMat(textures);
  const patentPlateMat = getPatentPlateMat(textures);
  const signalAccentMats = [
    accentMat,
    cyanAccentMat,
    amberAccentMat,
    roseAccentMat,
    emeraldAccentMat,
    violetAlloy,
    accentMat,
  ];

  const g = new THREE.Group();
  g.position.set(0, 0.49, stageZ);
  g.rotation.y = faceDir > 0 ? 0 : Math.PI;

  const prismTargetY = 3.16;

  // =========================================================================
  // 1. STEPPED OPTICAL-BENCH ISOLATION PEDESTAL & 7-SIGNAL FUSION CHAMBER
  //    Max radius ≤ 1.98 < stageGlow inner edge (2.216)
  // =========================================================================
  const basePlate = new THREE.Mesh(
    new THREE.CylinderGeometry(1.52, 1.66, 0.14, 16),
    b.gunmetal,
  );
  basePlate.position.y = 0.07;
  basePlate.castShadow = true;
  basePlate.receiveShadow = true;
  const baseBrass = new THREE.Mesh(
    new THREE.TorusGeometry(1.56, 0.036, 8, 36),
    b.brass,
  );
  baseBrass.rotation.x = Math.PI / 2;
  baseBrass.position.y = 0.145;
  g.add(basePlate, baseBrass);

  // 12 Hex Anchor Bolts around isolation base ring
  for (let bi = 0; bi < 12; bi++) {
    const ba = (bi / 12) * Math.PI * 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.05, 6), b.titanium);
    bolt.position.set(Math.cos(ba) * 1.48, 0.155, Math.sin(ba) * 1.48);
    g.add(bolt);
  }

  // Central glass-walled 7-Signal Fusion Collector Chamber
  const chamberBase = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.14, 14), b.gunmetal);
  chamberBase.position.y = 0.21;
  const chamberGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.56, 0.44, 24),
    b.violetGlass,
  );
  chamberGlass.position.y = 0.50;
  chamberGlass.renderOrder = 2;
  const fusionCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), cyanAccentMat);
  fusionCore.userData.noMerge = true;
  fusionCore.position.y = 0.50;
  const fusionRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.022, 8, 24), accentMat);
  fusionRing.userData.noMerge = true;
  fusionRing.rotation.x = Math.PI / 2;
  fusionRing.position.y = 0.50;
  const chamberCap = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.66, 0.12, 14), b.brass);
  chamberCap.position.y = 0.76;
  const chamberCopper = new THREE.Mesh(new THREE.TorusGeometry(0.60, 0.036, 8, 28), b.copper);
  chamberCopper.rotation.x = Math.PI / 2;
  chamberCopper.position.y = 0.50;
  g.add(chamberBase, chamberGlass, fusionCore, fusionRing, chamberCap, chamberCopper);

  // 6 Multi-Stage Pneumatic Vibration-Isolator Legs + Diagonal Stabilizer Braces
  for (let pi = 0; pi < 6; pi++) {
    const pa = (pi / 6) * Math.PI * 2 + Math.PI / 6;
    const lx = Math.cos(pa) * 1.18;
    const lz = Math.sin(pa) * 1.18;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.08, 10), b.brass);
    foot.position.set(lx, 0.18, lz);
    const legTube = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.068, 0.56, 12), b.titanium);
    legTube.position.set(lx, 0.48, lz);
    legTube.castShadow = true;
    // 3 pneumatic bellow rings per isolator leg
    for (let ri = 0; ri < 3; ri++) {
      const bellow = new THREE.Mesh(new THREE.TorusGeometry(0.084, 0.020, 6, 14), b.copper);
      bellow.rotation.x = Math.PI / 2;
      bellow.position.set(lx, 0.34 + ri * 0.12, lz);
      g.add(bellow);
    }
    const legTop = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.08, 0.08, 10), b.brass);
    legTop.position.set(lx, 0.76, lz);
    // Diagonal cross-brace uniting leg back to chamber base
    g.add(
      makeStrutBetween(
        new THREE.Vector3(lx, 0.68, lz),
        new THREE.Vector3(Math.cos(pa) * 0.66, 0.24, Math.sin(pa) * 0.66),
        0.020,
        0.020,
        6,
        b.brass,
      ),
    );
    g.add(foot, legTube, legTop);
  }

  // Front Patent & Provenance Escutcheon Plaque mounted angled at front of bench
  const patPlaqueG = new THREE.Group();
  patPlaqueG.position.set(0, 0.46, 1.44);
  patPlaqueG.rotation.x = -0.36;
  const pBack = new THREE.Mesh(makeChamferedSlab(0.46, 0.12, 0.03, 0.04, 0.008), b.brass);
  pBack.rotation.x = Math.PI / 2;
  pBack.position.z = -0.02;
  const pFace = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.20), patentPlateMat);
  pFace.position.z = 0.024;
  patPlaqueG.add(pBack, pFace);
  // Stems built in bench space so feet anchor squarely into the flat top of basePlate (y = 0.14, R <= 1.52)
  const pStemL = makeStrutBetween(
    new THREE.Vector3(-0.30, 0.12, 1.40),
    new THREE.Vector3(-0.30, 0.44, 1.42),
    0.022,
    0.026,
    8,
    b.gunmetal,
  );
  const pStemR = makeStrutBetween(
    new THREE.Vector3(0.30, 0.12, 1.40),
    new THREE.Vector3(0.30, 0.44, 1.42),
    0.022,
    0.026,
    8,
    b.gunmetal,
  );
  g.add(patPlaqueG, pStemL, pStemR);

  // =========================================================================
  // 2. CALIBRATED 2D DCT SPECTRAL PLATTER & ANIMATED 7×7 WAVE MATRIX
  // =========================================================================
  const platterBody = new THREE.Mesh(
    new THREE.CylinderGeometry(1.70, 1.58, 0.14, 36),
    b.basalt,
  );
  platterBody.position.y = 0.84;
  platterBody.castShadow = true;
  platterBody.receiveShadow = true;
  const platterTop = new THREE.Mesh(new THREE.CircleGeometry(1.66, 42), platterMat);
  platterTop.rotation.x = -Math.PI / 2;
  platterTop.position.y = 0.916;
  const platterRim = new THREE.Mesh(new THREE.TorusGeometry(1.70, 0.052, 10, 44), b.brass);
  platterRim.rotation.x = Math.PI / 2;
  platterRim.position.y = 0.91;
  const platterLowerTrim = new THREE.Mesh(new THREE.TorusGeometry(1.60, 0.028, 8, 42), b.copper);
  platterLowerTrim.rotation.x = Math.PI / 2;
  platterLowerTrim.position.y = 0.78;
  g.add(platterBody, platterTop, platterRim, platterLowerTrim);

  // 24 perimeter machined brass vernier ticks around the optical bench platter
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.04, 0.08), i % 3 === 0 ? accentMat : b.titanium);
    tick.position.set(Math.cos(a) * 1.72, 0.94, Math.sin(a) * 1.72);
    tick.rotation.y = -a + Math.PI / 2;
    g.add(tick);
  }

  // Animated 7×7 Precision DCT Resonator Matrix (color-coded by spatial frequency band!)
  const dctAnimatedTips: Array<{
    group: THREE.Group;
    baseY: number;
    u: number;
    v: number;
    dist: number;
  }> = [];

  for (let u = -3; u <= 3; u++) {
    for (let v = -3; v <= 3; v++) {
      const dist = Math.hypot(u, v);
      if (dist > 3.75) continue;
      const dctH =
        0.22 +
        0.44 * Math.abs(Math.cos(u * 0.58) * Math.cos(v * 0.58)) +
        0.22 * Math.max(0, 1 - dist / 3.9);
      const px = u * 0.285;
      const pz = v * 0.285;

      const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.122, 0.05, 8), b.brass);
      socket.position.set(px, 0.935, pz);
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.088, dctH, 8), b.titanium);
      sleeve.position.set(px, 0.95 + dctH * 0.5, pz);
      sleeve.castShadow = true;
      const bandMat = dist < 1.3 ? cyanAccentMat : dist < 2.6 ? accentMat : amberAccentMat;
      const ringCap = new THREE.Mesh(new THREE.TorusGeometry(0.084, 0.013, 6, 12), b.brass);
      ringCap.rotation.x = Math.PI / 2;
      ringCap.position.set(px, 0.95 + dctH, pz);
      g.add(socket, sleeve, ringCap);

      // Animated rising crystal frequency probe riding each sleeve
      const tipG = new THREE.Group();
      tipG.userData.noMerge = true;
      const baseTipY = 0.95 + dctH + 0.04;
      tipG.position.set(px, baseTipY, pz);
      const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.14, 6), b.gunmetal);
      piston.position.y = -0.02;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.064, 0), bandMat);
      gem.scale.set(1, 0.85, 1);
      gem.position.y = 0.07;
      tipG.add(piston, gem);
      dctAnimatedTips.push({ group: tipG, baseY: baseTipY, u, v, dist });
      g.add(tipG);
    }
  }

  // =========================================================================
  // 3. 7 BESPOKE ARTICULATED FORENSIC SENSOR-TURRET ARCHES (7 SIGNALS!)
  // =========================================================================
  const turretLenses: THREE.Mesh[] = [];
  for (let s = 0; s < 7; s++) {
    const spec = SIGNAL_SPECS[s];
    const sigMat = signalAccentMats[s];
    // Semi-circular amphitheater fan wrapping behind the prism, keeping front wide open
    const a = -Math.PI * 1.18 + (s / 6) * Math.PI * 1.36;
    const isCenterArch = s === 3;

    // Chamfered anchor turret pedestal bolted to platter rim
    const anchorPos = new THREE.Vector3(Math.cos(a) * 1.62, 0.92, Math.sin(a) * 1.62);
    const anchorBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.12, 8), b.gunmetal);
    anchorBase.position.copy(anchorPos);
    const anchorBrass = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.08, 8), b.brass);
    anchorBrass.position.set(anchorPos.x, 1.00, anchorPos.z);
    g.add(anchorBase, anchorBrass);

    // Twin-chord curved space-frame arch (outer copper spine + inner titanium rib)
    const outerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 1.62, 0.96, Math.sin(a) * 1.62),
      new THREE.Vector3(Math.cos(a) * 1.80, 2.38, Math.sin(a) * 1.80),
      new THREE.Vector3(Math.cos(a) * 1.44, 3.38, Math.sin(a) * 1.44),
      new THREE.Vector3(Math.cos(a) * 1.08, isCenterArch ? 3.84 : 3.56, Math.sin(a) * 1.08),
    ]);
    const innerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 1.46, 0.96, Math.sin(a) * 1.46),
      new THREE.Vector3(Math.cos(a) * 1.62, 2.32, Math.sin(a) * 1.62),
      new THREE.Vector3(Math.cos(a) * 1.28, 3.24, Math.sin(a) * 1.28),
      new THREE.Vector3(Math.cos(a) * 0.98, isCenterArch ? 3.68 : 3.42, Math.sin(a) * 0.98),
    ]);

    const outerTube = new THREE.Mesh(new THREE.TubeGeometry(outerCurve, 22, 0.042, 8, false), b.copper);
    outerTube.castShadow = true;
    const innerTube = new THREE.Mesh(new THREE.TubeGeometry(innerCurve, 20, 0.024, 6, false), b.titanium);
    g.add(outerTube, innerTube);

    // 5 tangent-aligned brass collars & diagonal truss cross-webbing
    let prevOut: THREE.Vector3 | null = null;
    for (let st = 0; st < 5; st++) {
      const t = 0.14 + (st / 4) * 0.78;
      const pOut = outerCurve.getPointAt(t);
      const pIn = innerCurve.getPointAt(t);
      const tan = outerCurve.getTangentAt(t).normalize();
      _quat.setFromUnitVectors(UP_AXIS, tan);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.05, 8), b.brass);
      collar.position.copy(pOut);
      collar.quaternion.copy(_quat);
      g.add(collar);
      g.add(makeStrutBetween(pOut, pIn, 0.014, 0.014, 6, b.brass));
      if (prevOut) {
        g.add(makeStrutBetween(prevOut, pIn, 0.012, 0.012, 6, b.gunmetal));
      }
      prevOut = pOut;
    }

    // Mid-arm signal amplifier elbow sphere + optical isolator ring
    const elbowPos = outerCurve.getPointAt(0.46);
    const elbowNode = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), b.brass);
    elbowNode.position.copy(elbowPos);
    const elbowRing = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.012, 6, 14), sigMat);
    elbowRing.position.copy(elbowPos);
    elbowRing.rotation.y = -a + Math.PI / 2;
    g.add(elbowNode, elbowRing);

    // Compact labeled signal badge plaque mounted cleanly on arch shoulder facing outward/front
    const badgeMat = getSignalBadgeMat(textures, s, spec.code, spec.hex);
    const badgeG = new THREE.Group();
    const badgeAnchor = outerCurve.getPointAt(0.60);
    badgeG.position.set(
      badgeAnchor.x + Math.cos(a) * 0.14,
      badgeAnchor.y,
      badgeAnchor.z + Math.sin(a) * 0.14,
    );
    // Orient plaque smoothly toward the front viewer in local g space (independent of court world transform)
    badgeG.rotation.y = Math.atan2(-badgeG.position.x, 4.6 - badgeG.position.z);
    const bBacking = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.125, 0.024), b.gunmetal);
    const bFace = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.112), badgeMat);
    bFace.position.z = 0.014;
    const bRim = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.012), b.brass);
    bRim.position.z = -0.008;
    badgeG.add(bBacking, bFace, bRim);
    g.add(badgeG);

    // External fiber-optic conduit looping cleanly from elbow into under-bench fusion chamber port
    // Max radius = 1.92 < stageGlow inner radius (2.216)!
    const fiberCurve = new THREE.CatmullRomCurve3([
      elbowPos.clone(),
      new THREE.Vector3(Math.cos(a) * 1.90, 1.44, Math.sin(a) * 1.90),
      new THREE.Vector3(Math.cos(a) * 1.24, 0.54, Math.sin(a) * 1.24),
      new THREE.Vector3(Math.cos(a) * 0.62, 0.50, Math.sin(a) * 0.62),
    ]);
    const fiberTube = new THREE.Mesh(new THREE.TubeGeometry(fiberCurve, 18, 0.018, 6, false), sigMat);
    const manifoldPort = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.08, 8), b.brass);
    manifoldPort.position.set(Math.cos(a) * 0.62, 0.50, Math.sin(a) * 0.62);
    manifoldPort.rotation.z = Math.PI / 2;
    manifoldPort.rotation.y = -a;
    g.add(fiberTube, manifoldPort);

    // Articulated Multi-Lens Microscope Objective Head bolted straight onto arch tip
    const tipAnchor = outerCurve.getPointAt(1.0);
    const headPos = new THREE.Vector3(Math.cos(a) * 1.00, isCenterArch ? 3.74 : 3.48, Math.sin(a) * 1.00);
    const targetVec = new THREE.Vector3(0, prismTargetY, 0);
    const aimDir = targetVec.clone().sub(headPos).normalize();

    const headG = new THREE.Group();
    headG.position.copy(headPos);
    headG.quaternion.setFromUnitVectors(UP_AXIS, aimDir);

    const barrelRear = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.095, 0.16, 12), b.gunmetal);
    barrelRear.position.y = -0.04;
    const focusRing = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.016, 6, 16), b.brass);
    focusRing.rotation.x = Math.PI / 2;
    focusRing.position.y = 0.04;
    const barrelFront = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.082, 0.14, 12), b.titanium);
    barrelFront.position.y = 0.10;
    const lensMesh = new THREE.Mesh(new THREE.SphereGeometry(0.054, 12, 10), sigMat);
    lensMesh.userData.noMerge = true;
    lensMesh.position.y = 0.17;
    turretLenses.push(lensMesh);
    headG.add(barrelRear, focusRing, barrelFront, lensMesh);
    g.add(headG);

    // Bracket tying tipAnchor & inner end into barrel rear
    g.add(makeStrutBetween(tipAnchor, headPos, 0.028, 0.028, 8, b.brass));

    // Hair-thin additive laser beam converging from objective lens directly onto the layered prism!
    const lensWorldPos = new THREE.Vector3(0, 0.18, 0).applyQuaternion(headG.quaternion).add(headPos);
    const beamLen = lensWorldPos.distanceTo(targetVec) * 0.88;
    const beamEnd = lensWorldPos.clone().lerp(targetVec, 0.88);
    const beamMid = lensWorldPos.clone().add(beamEnd).multiplyScalar(0.5);
    const beamMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.036, beamLen, 8, 1, true),
      getSoftLaserBeamMat(textures, spec.code, spec.hex),
    );
    beamMesh.position.copy(beamMid);
    beamMesh.quaternion.setFromUnitVectors(UP_AXIS, aimDir);
    beamMesh.renderOrder = 4;
    g.add(beamMesh);

    // Crown Spire Finial rising cleanly from the central dorsal arch (s === 3)
    if (isCenterArch) {
      const spireBase = tipAnchor.clone();
      const spireTop = new THREE.Vector3(spireBase.x * 0.25, 4.66, spireBase.z * 0.25);
      const spireStrut = makeStrutBetween(spireBase, spireTop, 0.026, 0.044, 8, b.brass);
      const crownRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.020, 8, 24), b.brass);
      crownRing.position.copy(spireTop);
      crownRing.rotation.x = Math.PI / 2;
      const crownBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), accentMat);
      crownBeacon.position.copy(spireTop);
      const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.024, 0.42, 6), b.titanium);
      needle.position.set(spireTop.x, spireTop.y + 0.26, spireTop.z);
      g.add(spireStrut, crownRing, crownBeacon, needle);
    }
  }

  // =========================================================================
  // 4. HERO CENTERPIECE: DECOMPOSED "ORIGINLAYER" IMAGE-SLICE STACK & GIMBALS
  // =========================================================================
  const prismGroup = new THREE.Group();
  prismGroup.userData.noMerge = true;
  prismGroup.position.set(0, prismTargetY, 0);

  // Inner radiant forensic analysis core octahedron
  const coreHeart = new THREE.Mesh(new THREE.OctahedronGeometry(0.20, 0), cyanAccentMat);
  coreHeart.userData.noMerge = true;
  const coreShell = new THREE.Mesh(new THREE.OctahedronGeometry(0.30, 0), b.violetGlass);
  coreShell.renderOrder = 3;
  prismGroup.add(coreHeart, coreShell);

  // 4 Parallel Framed Translucent Glass Forensic Layer Slices (RGB, 2D DCT, PRNU, ELA)
  const sliceKinds: Array<'rgb' | 'dct' | 'prnu' | 'ela'> = ['rgb', 'dct', 'prnu', 'ela'];
  const sliceGroups: THREE.Group[] = [];
  const sliceW = 0.68;
  const sliceH = 0.68;

  for (let i = 0; i < sliceKinds.length; i++) {
    const sg = new THREE.Group();
    sg.userData.noMerge = true;
    const baseZ = (1.5 - i) * 0.18;
    sg.position.z = baseZ;

    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(sliceW, sliceH),
      getForensicSliceMat(textures, sliceKinds[i]),
    );
    plane.renderOrder = 3;

    // Crisp ultra-thin machined brass frame around each forensic layer slice
    const frameThick = 0.022;
    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(sliceW + frameThick, frameThick, frameThick), b.brass);
    frameTop.position.y = sliceH * 0.5;
    const frameBot = frameTop.clone();
    frameBot.position.y = -sliceH * 0.5;
    const frameL = new THREE.Mesh(new THREE.BoxGeometry(frameThick, sliceH + frameThick, frameThick), b.brass);
    frameL.position.x = -sliceW * 0.5;
    const frameR = frameL.clone();
    frameR.position.x = sliceW * 0.5;

    // Corner registration pin beads matching the slice color
    for (const cx of [-sliceW * 0.5, sliceW * 0.5]) {
      for (const cy of [-sliceH * 0.5, sliceH * 0.5]) {
        const pin = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), signalAccentMats[i]);
        pin.position.set(cx, cy, 0);
        sg.add(pin);
      }
    }

    sg.add(plane, frameTop, frameBot, frameL, frameR);
    sliceGroups.push(sg);
    prismGroup.add(sg);
  }

  // Triple Counter-Rotating Spectrometer Gimbal Rings framing the layer stack with generous clearance
  const outerGimbal = new THREE.Group();
  outerGimbal.userData.noMerge = true;
  const ogRing = new THREE.Mesh(new THREE.TorusGeometry(0.94, 0.026, 10, 44), b.brass);
  outerGimbal.add(ogRing);
  for (let ti = 0; ti < 36; ti++) {
    const ta = (ti / 36) * Math.PI * 2;
    const major = ti % 9 === 0;
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(major ? 0.04 : 0.018, major ? 0.08 : 0.04, 0.024),
      major ? b.copper : b.titanium,
    );
    tick.position.set(Math.cos(ta) * 0.97, Math.sin(ta) * 0.97, 0);
    tick.rotation.z = ta - Math.PI / 2;
    outerGimbal.add(tick);
  }

  const midGimbal = new THREE.Group();
  midGimbal.userData.noMerge = true;
  const mgRing = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.022, 8, 36), b.titanium);
  midGimbal.add(mgRing);
  for (let ni = 0; ni < 7; ni++) {
    const na = (ni / 7) * Math.PI * 2;
    const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), signalAccentMats[ni]);
    node.position.set(Math.cos(na) * 0.82, Math.sin(na) * 0.82, 0);
    midGimbal.add(node);
  }

  const innerGimbal = new THREE.Group();
  innerGimbal.userData.noMerge = true;
  const igRing = new THREE.Mesh(new THREE.TorusGeometry(0.70, 0.018, 8, 32), b.copper);
  innerGimbal.add(igRing);

  prismGroup.add(outerGimbal, midGimbal, innerGimbal);
  g.add(prismGroup);

  // =========================================================================
  // 5. ZERO-GC CHOREOGRAPHED KINETIC ANIMATION LOOP
  // =========================================================================
  addAnimatedGroup(prismGroup, ({ elapsed }) => {
    // Gentle levitation & presentation orbit of the decomposed image layers
    prismGroup.position.y = prismTargetY + Math.sin(elapsed * 1.15) * 0.07;
    prismGroup.rotation.y = Math.sin(elapsed * 0.35) * 0.55;

    // Layers smoothly breathe apart/together ("peeling back the origin layers")!
    const spread = 0.18 + Math.sin(elapsed * 1.1) * 0.055;
    for (let i = 0; i < sliceGroups.length; i++) {
      sliceGroups[i].position.z = (1.5 - i) * spread;
    }

    coreHeart.rotation.y = elapsed * 1.4;
    coreHeart.rotation.x = elapsed * 0.85;
    fusionCore.rotation.y = -elapsed * 0.9;
    fusionRing.rotation.z = elapsed * 1.25;

    // Counter-rotating triple astrolabe spectrometer gimbals
    outerGimbal.rotation.x = elapsed * 0.32;
    outerGimbal.rotation.z = Math.sin(elapsed * 0.45) * 0.35;
    midGimbal.rotation.y = -elapsed * 0.52;
    midGimbal.rotation.x = Math.cos(elapsed * 0.38) * 0.42;
    innerGimbal.rotation.z = elapsed * 0.68;

    // Hypnotic 2D DCT standing cosine wave across the 7×7 frequency resonator matrix!
    for (let di = 0; di < dctAnimatedTips.length; di++) {
      const item = dctAnimatedTips[di];
      const wave =
        Math.cos(item.u * 0.75 + elapsed * 1.9) *
        Math.cos(item.v * 0.75 - elapsed * 1.45) *
        0.11;
      item.group.position.y = item.baseY + wave;
      item.group.rotation.y = elapsed * 0.8 + item.dist * 0.4;
    }

    // Subtle shimmer pulse across the 7 objective turret lenses
    for (let li = 0; li < turretLenses.length; li++) {
      const s = 1 + Math.sin(elapsed * 2.8 + li * 0.9) * 0.12;
      turretLenses[li].scale.setScalar(s);
    }
  });

  court.add(g);
}
