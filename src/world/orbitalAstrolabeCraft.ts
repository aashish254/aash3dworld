import * as THREE from 'three';
import { EDUCATION_QUALIFICATIONS } from '../data/portfolioData';
import { getCachedTexture, mergeStaticMeshesByMaterial } from './meshOptimization';
import {
  EducationPadId,
  HARD_LIGHT_BRIDGE_SPEC,
  ORBITAL_ASTROLABE_PADS,
  ORBITAL_ASTROLABE_SPEC,
  getHardLightBridgeDeckY,
} from './orbitalAstrolabeData';
import { LandmarkBuildResult } from './proceduralModels';
import { ProceduralTextureSet } from './proceduralTextures';

const _moteDummy = new THREE.Object3D();
const _beamUp = new THREE.Vector3(0, 1, 0);

function makeSafeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  if (typeof document === 'undefined') {
    const noop = () => {};
    const fakeData = { data: new Uint8ClampedArray(w * h * 4) };
    const fakeGrad = { addColorStop: noop };
    const fakeCtx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: 'butt',
      lineJoin: 'miter',
      globalAlpha: 1,
      font: '',
      textAlign: 'left',
      textBaseline: 'alphabetic',
      fillRect: noop,
      clearRect: noop,
      strokeRect: noop,
      fillText: noop,
      strokeText: noop,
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
      getImageData: () => fakeData,
      createImageData: () => fakeData,
      putImageData: noop,
    } as unknown as CanvasRenderingContext2D;
    return [
      { width: w, height: h, getContext: () => fakeCtx } as unknown as HTMLCanvasElement,
      fakeCtx,
    ];
  }
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return [canvas, canvas.getContext('2d', { willReadFrequently: true })!];
}

function makeAstrolabePlazaTexture(): THREE.CanvasTexture {
  return getCachedTexture('orbital-astrolabe-plaza-circuit', () => {
    const size = 1024;
    const [canvas, ctx] = makeSafeCanvas(size, size);
    const cx = size / 2;
    const cy = size / 2;

    // Deep volcanic basalt gradient
    const bgGrad = ctx.createRadialGradient(cx, cy, 40, cx, cy, size * 0.5);
    bgGrad.addColorStop(0, '#161b26');
    bgGrad.addColorStop(0.65, '#1c222e');
    bgGrad.addColorStop(1, '#12161f');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, size, size);

    // Subtle stone grain variation
    for (let i = 0; i < 900; i++) {
      const ang = i * 2.39996;
      const rad = Math.sqrt((i + 1) / 900) * (size * 0.49);
      const px = cx + Math.cos(ang) * rad;
      const py = cy + Math.sin(ang) * rad;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(px, py, 3, 3);
    }

    // Concentric basalt masonry seams
    ctx.strokeStyle = 'rgba(8, 12, 18, 0.72)';
    ctx.lineWidth = 3;
    for (const r of [90, 185, 290, 395, 470]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Radial stone joints (24 sectors)
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 90, cy + Math.sin(a) * 90);
      ctx.lineTo(cx + Math.cos(a) * 470, cy + Math.sin(a) * 470);
      ctx.stroke();
    }

    // Brushed-gold astrolabe circuit rings & PCB-inspired trace geometry
    ctx.strokeStyle = '#d4a348';
    ctx.lineWidth = 4;
    for (const r of [118, 226, 336, 444]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Precision astrolabe degree ticks along outer gold circle
    ctx.lineWidth = 2.5;
    for (let d = 0; d < 72; d++) {
      const a = (d / 72) * Math.PI * 2;
      const r0 = d % 6 === 0 ? 426 : 434;
      ctx.strokeStyle = d % 6 === 0 ? '#f6cf78' : 'rgba(212, 163, 72, 0.6)';
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * 444, cy + Math.sin(a) * 444);
      ctx.stroke();
    }

    // Gold circuit buses from center to outer rim + both front sensor pads
    ctx.lineWidth = 5;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      ctx.strokeStyle = k % 2 === 0 ? '#e3b55a' : '#22d3ee';
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 62, cy + Math.sin(a) * 62);
      ctx.lineTo(cx + Math.cos(a) * 185, cy + Math.sin(a) * 185);
      const jogA = a + 0.14;
      ctx.lineTo(cx + Math.cos(jogA) * 265, cy + Math.sin(jogA) * 265);
      ctx.lineTo(cx + Math.cos(jogA) * 444, cy + Math.sin(jogA) * 444);
      ctx.stroke();

      // Gold via pad
      ctx.fillStyle = '#f6d27a';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(jogA) * 265, cy + Math.sin(jogA) * 265, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Central brushed-gold compass rose & cyan glow halo
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 62, 0, Math.PI * 2);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  });
}

function makeHardLightDeckTexture(): THREE.CanvasTexture {
  return getCachedTexture('orbital-hard-light-deck-tex', () => {
    const w = 512;
    const h = 256;
    const [canvas, ctx] = makeSafeCanvas(w, h);

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(34, 211, 238, 0.88)');
    grad.addColorStop(0.18, 'rgba(14, 165, 233, 0.34)');
    grad.addColorStop(0.5, 'rgba(56, 189, 248, 0.24)');
    grad.addColorStop(0.82, 'rgba(14, 165, 233, 0.34)');
    grad.addColorStop(1, 'rgba(34, 211, 238, 0.88)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle energy grid lines
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.42)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= w; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 12);
      ctx.lineTo(x, h - 12);
      ctx.stroke();
    }
    for (const y of [44, 128, 212]) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Forward hard-light directional chevrons
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.72)';
    ctx.lineWidth = 4;
    for (let x = 32; x < w; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x - 14, h * 0.34);
      ctx.lineTo(x + 6, h * 0.5);
      ctx.lineTo(x - 14, h * 0.66);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(4, 1);
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  });
}

function makeHoloCardTexture(index: number): THREE.CanvasTexture {
  const item = EDUCATION_QUALIFICATIONS.vit.carousel[index % EDUCATION_QUALIFICATIONS.vit.carousel.length];
  return getCachedTexture(`orbital-holo-card-${item.id}`, () => {
    const w = 512;
    const h = 320;
    const [canvas, ctx] = makeSafeCanvas(w, h);

    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#071525');
    bg.addColorStop(1, '#0d2238');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle circuit motif in corner
    ctx.strokeStyle = item.accentHex;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w - 64, 68, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w - 64, 68, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Glowing holographic frame
    ctx.strokeStyle = item.accentHex;
    ctx.lineWidth = 5;
    ctx.strokeRect(10, 10, w - 20, h - 20);

    // Slot badge text
    ctx.fillStyle = item.accentHex;
    ctx.font = 'bold 20px monospace';
    ctx.fillText(item.slotLabel.toUpperCase(), 28, 52);

    // Main title (wrapped manually cleanly)
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 31px sans-serif';
    const words = item.title.split(' ');
    let line = '';
    let y = 112;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (test.length > 22) {
        ctx.fillText(line, 28, y);
        line = word;
        y += 38;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 28, y);

    // Sub-metrics bar
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(28, h - 78, w - 56, 44);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 18px sans-serif';
    ctx.fillText(item.metrics, 42, h - 49);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  });
}

function makePadLabelTexture(padId: EducationPadId, title: string, subtitle: string, accent: string): THREE.CanvasTexture {
  return getCachedTexture(`orbital-pad-label-${padId}`, () => {
    const w = 512;
    const h = 144;
    const [canvas, ctx] = makeSafeCanvas(w, h);

    ctx.fillStyle = 'rgba(8, 15, 28, 0.92)';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, w - 12, h - 12);

    ctx.fillStyle = accent;
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(subtitle, w / 2, 46);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(title, w / 2, 98);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  });
}

function buildArchedHardLightBridgeGeometry(
  localMinX: number,
  localMaxX: number,
  halfW: number,
  segments = 36,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const plazaY = ORBITAL_ASTROLABE_SPEC.plazaY;

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const lx = localMinX + (localMaxX - localMinX) * t;
    const wx = ORBITAL_ASTROLABE_SPEC.centerX + lx;
    const deckWorldY = getHardLightBridgeDeckY(wx, HARD_LIGHT_BRIDGE_SPEC.centerZ) ?? plazaY + 0.03;
    const ly = deckWorldY - plazaY;

    positions.push(lx, ly, -halfW);
    positions.push(lx, ly, halfW);
    uvs.push(t, 0, t, 1);

    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createOrbitalAstrolabe(_textures: ProceduralTextureSet): LandmarkBuildResult {
  const group = new THREE.Group();
  group.name = 'OrbitalAstrolabeComplex';

  const beaconLights: THREE.PointLight[] = [];
  const animatedNodes: THREE.Object3D[] = [];
  const cameraOccluders: THREE.Object3D[] = [];

  // Shared materials
  const basaltMat = new THREE.MeshStandardMaterial({
    color: 0x1a202c,
    roughness: 0.72,
    metalness: 0.28,
  });
  const brushedGoldMat = new THREE.MeshStandardMaterial({
    color: 0xe6b84c,
    roughness: 0.24,
    metalness: 0.9,
  });
  const warmBronzeGoldMat = new THREE.MeshStandardMaterial({
    color: 0xc98a35,
    roughness: 0.28,
    metalness: 0.88,
    emissive: new THREE.Color(0x523108),
    emissiveIntensity: 0.35,
  });
  const cyanMetalMat = new THREE.MeshStandardMaterial({
    color: 0x22a6c9,
    roughness: 0.22,
    metalness: 0.86,
    emissive: new THREE.Color(0x0b4c63),
    emissiveIntensity: 0.55,
  });
  const emissiveCyanMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: new THREE.Color(0x22d3ee),
    emissiveIntensity: 1.55,
    roughness: 0.2,
    metalness: 0.3,
  });
  const emissiveGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: new THREE.Color(0xf59e0b),
    emissiveIntensity: 1.45,
    roughness: 0.22,
    metalness: 0.4,
  });

  // === 1. BASE PLAZA (r = 14m flat circular basalt & brushed-gold circuit platform) ===
  const plazaRadius = ORBITAL_ASTROLABE_SPEC.plazaRadius;
  const plazaTex = makeAstrolabePlazaTexture();
  const plazaTopMat = new THREE.MeshStandardMaterial({
    map: plazaTex,
    roughness: 0.42,
    metalness: 0.48,
  });

  const plazaSlab = new THREE.Mesh(
    new THREE.CylinderGeometry(plazaRadius, plazaRadius + 0.35, 0.14, 72),
    basaltMat,
  );
  plazaSlab.position.y = -0.03;
  plazaSlab.receiveShadow = true;
  group.add(plazaSlab);

  const circuitDisc = new THREE.Mesh(new THREE.CircleGeometry(plazaRadius - 0.12, 72), plazaTopMat);
  circuitDisc.rotation.x = -Math.PI / 2;
  circuitDisc.position.y = 0.043;
  circuitDisc.receiveShadow = true;
  group.add(circuitDisc);

  // Low-profile brushed-gold perimeter rim & emissive cyan runic trim
  const goldRim = new THREE.Mesh(new THREE.TorusGeometry(plazaRadius - 0.06, 0.11, 10, 84), brushedGoldMat);
  goldRim.rotation.x = Math.PI / 2;
  goldRim.position.y = 0.05;
  group.add(goldRim);

  const cyanRunicTrim = new THREE.Mesh(
    new THREE.TorusGeometry(plazaRadius - 0.24, 0.045, 8, 84),
    emissiveCyanMat,
  );
  cyanRunicTrim.rotation.x = Math.PI / 2;
  cyanRunicTrim.position.y = 0.065;
  group.add(cyanRunicTrim);

  // Central narrow emitter pedestal (radius 1.05m — compact core anchor preserving clear horizon)
  const corePedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.08, 0.48, 24), basaltMat);
  corePedestal.position.y = 0.24;
  corePedestal.castShadow = true;
  corePedestal.receiveShadow = true;
  group.add(corePedestal);

  const coreCollar = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.06, 10, 32), brushedGoldMat);
  coreCollar.rotation.x = Math.PI / 2;
  coreCollar.position.y = 0.48;
  group.add(coreCollar);

  const coreLens = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.05, 24), emissiveCyanMat);
  coreLens.position.y = 0.49;
  group.add(coreLens);

  // === 2. TRANSLUCENT CYAN HARD-LIGHT BRIDGE OVER THE BAGMATI RIVER ===
  const bridgeMinLx = HARD_LIGHT_BRIDGE_SPEC.minX - ORBITAL_ASTROLABE_SPEC.centerX; // -39.5
  const bridgeMaxLx = HARD_LIGHT_BRIDGE_SPEC.maxX - ORBITAL_ASTROLABE_SPEC.centerX; // -14.0
  const bridgeHalfW = HARD_LIGHT_BRIDGE_SPEC.halfWidth;

  const hardLightDeckGeo = buildArchedHardLightBridgeGeometry(bridgeMinLx, bridgeMaxLx, bridgeHalfW, 32);
  const hardLightDeckMat = new THREE.MeshPhysicalMaterial({
    map: makeHardLightDeckTexture(),
    color: 0x38bdf8,
    emissive: new THREE.Color(0x0ea5e9),
    emissiveIntensity: 0.75,
    roughness: 0.14,
    metalness: 0.15,
    transparent: true,
    opacity: 0.74,
    side: THREE.DoubleSide,
  });
  const hardLightDeck = new THREE.Mesh(hardLightDeckGeo, hardLightDeckMat);
  hardLightDeck.userData.noMerge = true;
  hardLightDeck.userData.nonCollidable = true;
  group.add(hardLightDeck);

  // Glowing side light-rail filaments & low-profile bridgehead projector pylons on both riverbanks
  for (const sideSign of [-1, 1] as const) {
    const railPoints: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const lx = bridgeMinLx + (bridgeMaxLx - bridgeMinLx) * t;
      const wx = ORBITAL_ASTROLABE_SPEC.centerX + lx;
      const deckWorldY =
        getHardLightBridgeDeckY(wx, HARD_LIGHT_BRIDGE_SPEC.centerZ) ?? ORBITAL_ASTROLABE_SPEC.plazaY;
      railPoints.push(
        new THREE.Vector3(
          lx,
          deckWorldY - ORBITAL_ASTROLABE_SPEC.plazaY + 0.62,
          sideSign * (bridgeHalfW - 0.12),
        ),
      );
    }
    const railCurve = new THREE.CatmullRomCurve3(railPoints);
    const railMesh = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 32, 0.045, 6, false), emissiveCyanMat);
    railMesh.userData.noMerge = true;
    group.add(railMesh);
  }

  for (const endX of [bridgeMinLx, bridgeMaxLx]) {
    const endApron = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.24, bridgeHalfW * 2 + 0.9), basaltMat);
    endApron.position.set(endX, 0.0, 0);
    endApron.receiveShadow = true;
    group.add(endApron);

    for (const sideSign of [-1, 1] as const) {
      const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 1.05, 8), basaltMat);
      pylon.position.set(endX, 0.52, sideSign * (bridgeHalfW + 0.12));
      pylon.castShadow = true;
      const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), emissiveCyanMat);
      tip.position.set(endX, 1.15, sideSign * (bridgeHalfW + 0.12));
      group.add(pylon, tip);
    }
  }

  // Merge all static plaza & bridgehead masonry parts into clean batched draw calls
  mergeStaticMeshesByMaterial(group);

  // === 3. LEVITATING ORBITAL ASTROLABE RINGS & 5 HOLOGRAPHIC CARDS ===
  const ringCenterY = ORBITAL_ASTROLABE_SPEC.ringCenterHeight + 0.04;
  const astrolabePivot = new THREE.Group();
  astrolabePivot.position.set(0, ringCenterY, 0);
  astrolabePivot.userData.noMerge = true;
  group.add(astrolabePivot);

  // Outer Ring (VIT Vellore, radius 6.5m)
  const outerRingGroup = new THREE.Group();
  outerRingGroup.rotation.set(0.32, 0, -0.22);
  outerRingGroup.userData.noMerge = true;
  astrolabePivot.add(outerRingGroup);

  const outerMainTorus = new THREE.Mesh(
    new THREE.TorusGeometry(ORBITAL_ASTROLABE_SPEC.outerRingRadius, 0.22, 16, 84),
    cyanMetalMat,
  );
  outerMainTorus.castShadow = true;
  const outerGoldTrack = new THREE.Mesh(
    new THREE.TorusGeometry(ORBITAL_ASTROLABE_SPEC.outerRingRadius + 0.24, 0.065, 10, 84),
    brushedGoldMat,
  );
  const outerInnerGlow = new THREE.Mesh(
    new THREE.TorusGeometry(ORBITAL_ASTROLABE_SPEC.outerRingRadius - 0.23, 0.04, 8, 84),
    emissiveCyanMat,
  );
  outerRingGroup.add(outerMainTorus, outerGoldTrack, outerInnerGlow);

  // Cardinal gold astrolabe bracket calipers on outer ring
  for (let b = 0; b < 4; b++) {
    const a = (b / 4) * Math.PI * 2;
    const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.62, 0.56), brushedGoldMat);
    clamp.position.set(
      Math.cos(a) * ORBITAL_ASTROLABE_SPEC.outerRingRadius,
      Math.sin(a) * ORBITAL_ASTROLABE_SPEC.outerRingRadius,
      0,
    );
    clamp.rotation.z = a;
    outerRingGroup.add(clamp);
  }

  // Inner Ring (KMSS Kathmandu, radius 4.2m counter-rotating warm bronze-gold gyroscope)
  const innerRingGroup = new THREE.Group();
  innerRingGroup.rotation.set(-0.46, 0.28, 0.36);
  innerRingGroup.userData.noMerge = true;
  astrolabePivot.add(innerRingGroup);

  const innerGyroTorus = new THREE.Mesh(
    new THREE.TorusGeometry(ORBITAL_ASTROLABE_SPEC.innerRingRadius, 0.17, 14, 72),
    warmBronzeGoldMat,
  );
  innerGyroTorus.castShadow = true;
  const innerGlowTrack = new THREE.Mesh(
    new THREE.TorusGeometry(ORBITAL_ASTROLABE_SPEC.innerRingRadius - 0.18, 0.036, 8, 72),
    emissiveGoldMat,
  );
  innerRingGroup.add(innerGyroTorus, innerGlowTrack);

  for (let b = 0; b < 4; b++) {
    const a = (b / 4) * Math.PI * 2 + Math.PI / 4;
    const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), brushedGoldMat);
    node.position.set(
      Math.cos(a) * ORBITAL_ASTROLABE_SPEC.innerRingRadius,
      Math.sin(a) * ORBITAL_ASTROLABE_SPEC.innerRingRadius,
      0,
    );
    innerRingGroup.add(node);
  }

  // 5 small orbiting holographic glass photo cards around the Outer Ring
  const orbitCardsPivot = new THREE.Group();
  orbitCardsPivot.userData.noMerge = true;
  astrolabePivot.add(orbitCardsPivot);

  const cardGeo = new THREE.PlaneGeometry(2.05, 1.28);
  const frameGeo = new THREE.PlaneGeometry(2.19, 1.42);
  const glassBackMat = new THREE.MeshBasicMaterial({
    color: 0x0ea5e9,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const orbitCardNodes: THREE.Group[] = [];
  for (let c = 0; c < 5; c++) {
    const angle = (c / 5) * Math.PI * 2;
    const orbitR = ORBITAL_ASTROLABE_SPEC.outerRingRadius + 1.55;
    const cardWrap = new THREE.Group();
    cardWrap.position.set(
      Math.cos(angle) * orbitR,
      Math.sin(angle * 2) * 0.72,
      Math.sin(angle) * orbitR,
    );
    cardWrap.lookAt(0, cardWrap.position.y, 0);
    cardWrap.rotateY(Math.PI); // face outward toward plaza / approaching viewer

    const frame = new THREE.Mesh(frameGeo, glassBackMat);
    const faceMat = new THREE.MeshBasicMaterial({
      map: makeHoloCardTexture(c),
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
    });
    const face = new THREE.Mesh(cardGeo, faceMat);
    face.position.z = 0.015;
    cardWrap.add(frame, face);
    orbitCardsPivot.add(cardWrap);
    orbitCardNodes.push(cardWrap);
  }

  // === 4. CENTRAL GLOWING CYAN OCTAHEDRON CRYSTAL & ADDITIVE LIGHT BEAM ===
  const coreCrystalGroup = new THREE.Group();
  coreCrystalGroup.userData.noMerge = true;
  astrolabePivot.add(coreCrystalGroup);

  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: 0x67e8f9,
    emissive: new THREE.Color(0x06b6d4),
    emissiveIntensity: 1.7,
    roughness: 0.1,
    metalness: 0.15,
    transparent: true,
    opacity: 0.92,
  });
  const coreCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.92, 0), crystalMat);
  const coreCage = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.25, 0),
    new THREE.MeshBasicMaterial({
      color: 0xf6cf78,
      wireframe: true,
      transparent: true,
      opacity: 0.65,
    }),
  );
  coreCrystalGroup.add(coreCrystal, coreCage);

  const verticalBeamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color('#22d3ee') },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float fadeTop = 1.0 - smoothstep(0.45, 1.0, vUv.y);
        float fadeBot = smoothstep(0.0, 0.08, vUv.y);
        float pulse = 0.78 + 0.22 * sin(uTime * 2.4 - vUv.y * 8.0);
        float alpha = fadeTop * fadeBot * pulse * 0.24;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
  const verticalBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.85, 15.5, 20, 1, true),
    verticalBeamMat,
  );
  verticalBeam.position.y = 8.15;
  verticalBeam.userData.noMerge = true;
  verticalBeam.userData.nonCollidable = true;
  group.add(verticalBeam);

  // Subtle single cyan point light anchored in the crystal center
  const astrolabeLight = new THREE.PointLight('#38bdf8', 2.4, 24, 1.6);
  astrolabeLight.position.set(0, ringCenterY, 0);
  group.add(astrolabeLight);
  beaconLights.push(astrolabeLight);

  // === 5. 120 INSTANCED FLOATING GOLD / CYAN DATA MOTES ===
  const moteCount = ORBITAL_ASTROLABE_SPEC.moteCount;
  const moteGeo = new THREE.OctahedronGeometry(0.085, 0);
  const moteMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.9,
  });
  const motesInst = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
  motesInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  motesInst.userData.noMerge = true;
  motesInst.userData.nonCollidable = true;

  const cyanColor = new THREE.Color('#38bdf8');
  const goldColor = new THREE.Color('#fbbf24');
  const moteSeeds: Array<{
    radius: number;
    angle: number;
    speed: number;
    baseY: number;
    bobAmp: number;
    bobSpeed: number;
    scale: number;
  }> = [];

  for (let i = 0; i < moteCount; i++) {
    const isGold = i % 3 === 0;
    motesInst.setColorAt(i, isGold ? goldColor : cyanColor);
    const t = (i * 0.6180339887) % 1;
    const ringBand = i % 2 === 0 ? 5.2 + t * 4.5 : 2.6 + t * 3.4;
    const seed = {
      radius: ringBand,
      angle: i * 2.399963,
      speed: (i % 2 === 0 ? 1 : -1) * (0.22 + (i % 7) * 0.035),
      baseY: ringCenterY + ((i % 11) - 5) * 0.62,
      bobAmp: 0.25 + (i % 5) * 0.09,
      bobSpeed: 0.9 + (i % 6) * 0.25,
      scale: 0.65 + (i % 4) * 0.28,
    };
    moteSeeds.push(seed);
    _moteDummy.position.set(
      Math.cos(seed.angle) * seed.radius,
      seed.baseY,
      Math.sin(seed.angle) * seed.radius,
    );
    _moteDummy.scale.setScalar(seed.scale);
    _moteDummy.updateMatrix();
    motesInst.setMatrixAt(i, _moteDummy.matrix);
  }
  if (motesInst.instanceColor) motesInst.instanceColor.needsUpdate = true;
  motesInst.instanceMatrix.needsUpdate = true;
  group.add(motesInst);

  // === 6. INTERACTIVE PRESSURE PADS & DYNAMIC ENERGY TETHERS ===
  interface PadVisualState {
    id: EducationPadId;
    ringMat: THREE.MeshStandardMaterial;
    coreMat: THREE.MeshStandardMaterial;
    tetherMat: THREE.MeshBasicMaterial;
    pulseRing: THREE.Mesh;
    labelGroup: THREE.Group;
    baseColorHex: string;
    targetTetherOpacity: number;
    currentTetherOpacity: number;
  }

  const padVisuals: Record<EducationPadId, PadVisualState> = {} as Record<EducationPadId, PadVisualState>;
  const padHitTargets: THREE.Mesh[] = [];

  for (const padSpec of ORBITAL_ASTROLABE_PADS) {
    const padGroup = new THREE.Group();
    padGroup.position.set(padSpec.lx, 0.05, padSpec.lz);
    padGroup.userData.noMerge = true;
    group.add(padGroup);

    const bezel = new THREE.Mesh(
      new THREE.CylinderGeometry(padSpec.radius + 0.14, padSpec.radius + 0.24, 0.1, 32),
      basaltMat,
    );
    bezel.receiveShadow = true;
    padGroup.add(bezel);

    const padCoreMat = new THREE.MeshStandardMaterial({
      color: padSpec.accentHex,
      emissive: new THREE.Color(padSpec.accentHex),
      emissiveIntensity: 0.72,
      roughness: 0.22,
      metalness: 0.45,
    });
    const padDisc = new THREE.Mesh(new THREE.CylinderGeometry(padSpec.radius - 0.1, padSpec.radius - 0.1, 0.12, 32), padCoreMat);
    padDisc.position.y = 0.005;
    padGroup.add(padDisc);

    const padRingMat = new THREE.MeshStandardMaterial({
      color: padSpec.accentHex,
      emissive: new THREE.Color(padSpec.accentHex),
      emissiveIntensity: 1.35,
      roughness: 0.2,
    });
    const pulseRing = new THREE.Mesh(new THREE.TorusGeometry(padSpec.radius - 0.16, 0.055, 8, 40), padRingMat);
    pulseRing.rotation.x = Math.PI / 2;
    pulseRing.position.y = 0.075;
    padGroup.add(pulseRing);

    // Floating 3D holographic label placard hovering cleanly above each sensor pad
    const qual = EDUCATION_QUALIFICATIONS[padSpec.id];
    const labelTex = makePadLabelTexture(padSpec.id, qual.padLabel, 'STEP OR CLICK TO INSPECT', padSpec.accentHex);
    const labelGroup = new THREE.Group();
    labelGroup.position.set(0, 1.65, 0);
    // Angle slightly toward approaching player coming off the West hard-light bridge
    labelGroup.rotation.y = padSpec.id === 'vit' ? -0.35 : -0.58;
    const labelMat = new THREE.MeshBasicMaterial({
      map: labelTex,
      transparent: true,
      opacity: 0.96,
      side: THREE.DoubleSide,
    });
    const labelMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.9), labelMat);
    labelGroup.add(labelMesh);
    padGroup.add(labelGroup);

    // Clickable invisible cylinder hit target for canvas clicks
    const hitTarget = new THREE.Mesh(
      new THREE.CylinderGeometry(padSpec.radius, padSpec.radius, 2.2, 16),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hitTarget.position.set(padSpec.lx, 1.1, padSpec.lz);
    hitTarget.userData.astrolabePadId = padSpec.id;
    hitTarget.userData.nonCollidable = true;
    hitTarget.layers.set(2);
    group.add(hitTarget);
    padHitTargets.push(hitTarget);

    // Energy Tether connecting this pad up to its target ring (Outer Ring for VIT, Inner Ring for KMSS)
    const startPt = new THREE.Vector3(padSpec.lx, 0.14, padSpec.lz);
    const targetRingR =
      padSpec.id === 'vit' ? ORBITAL_ASTROLABE_SPEC.outerRingRadius * 0.85 : ORBITAL_ASTROLABE_SPEC.innerRingRadius * 0.78;
    const endPt = new THREE.Vector3(
      padSpec.lx < 0 ? -targetRingR * 0.55 : targetRingR * 0.55,
      ringCenterY - (padSpec.id === 'vit' ? 3.2 : 2.3),
      targetRingR * 0.58,
    );
    const tetherLen = startPt.distanceTo(endPt);
    const tetherMat = new THREE.MeshBasicMaterial({
      color: padSpec.accentHex,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const tetherMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.15, tetherLen, 12, 1, true), tetherMat);
    tetherMesh.position.copy(startPt).addScaledVector(endPt.clone().sub(startPt), 0.5);
    tetherMesh.quaternion.setFromUnitVectors(_beamUp, endPt.clone().sub(startPt).normalize());
    tetherMesh.userData.noMerge = true;
    tetherMesh.userData.nonCollidable = true;
    group.add(tetherMesh);

    padVisuals[padSpec.id] = {
      id: padSpec.id,
      ringMat: padRingMat,
      coreMat: padCoreMat,
      tetherMat,
      pulseRing,
      labelGroup,
      baseColorHex: padSpec.accentHex,
      targetTetherOpacity: 0.14,
      currentTetherOpacity: 0.14,
    };
  }

  // Invisible center interaction hit target for clicking the monument itself
  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(8.2, 8.2, 14.0, 16),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.set(0, 7.0, 0);
  hitMesh.userData.nonCollidable = true;
  group.add(hitMesh);

  // Controller state for pad tether illumination & per-frame animation
  let activePadState: EducationPadId | null = null;
  const visitedPadSet = new Set<EducationPadId>();

  const updatePadVisualTargets = () => {
    for (const id of ['vit', 'kmss'] as const) {
      const pv = padVisuals[id];
      const isActive = activePadState === id;
      const isVisited = visitedPadSet.has(id);
      pv.targetTetherOpacity = isActive ? 0.88 : isVisited ? 0.54 : 0.14;
      pv.coreMat.emissiveIntensity = isActive ? 1.85 : isVisited ? 1.15 : 0.65;
      pv.ringMat.emissiveIntensity = isActive ? 2.2 : isVisited ? 1.55 : 1.15;
    }
  };

  group.userData.astrolabePadHitTargets = padHitTargets;
  group.userData.setAstrolabePadState = (
    activePad: EducationPadId | null,
    visitedPads?: ReadonlySet<EducationPadId> | readonly EducationPadId[],
  ) => {
    activePadState = activePad;
    if (visitedPads) {
      visitedPadSet.clear();
      for (const p of visitedPads) {
        visitedPadSet.add(p);
      }
    }
    updatePadVisualTargets();
  };

  // Single unified per-frame animation hook (Zero per-frame allocations!)
  astrolabePivot.userData.noSpin = true;
  astrolabePivot.userData.onEnvironmentUpdate = (env: {
    elapsed: number;
    dt?: number;
    emissiveScale?: number;
  }) => {
    const t = env.elapsed;
    const dt = Math.min(0.05, Math.max(0.001, env.dt ?? 0.016));
    const emScale = env.emissiveScale ?? 1.0;

    // Gentle dual-axis precession of the Outer Ring (VIT Vellore)
    outerRingGroup.rotation.y = t * 0.24;
    outerRingGroup.rotation.x = 0.32 + Math.sin(t * 0.31) * 0.14;
    outerRingGroup.rotation.z = -0.22 + Math.cos(t * 0.27) * 0.12;

    // Counter-rotating Inner Gyroscope (KMSS Kathmandu)
    innerRingGroup.rotation.y = -t * 0.38;
    innerRingGroup.rotation.x = -0.46 + Math.cos(t * 0.42) * 0.18;
    innerRingGroup.rotation.z = 0.36 + Math.sin(t * 0.35) * 0.16;

    // 5 Orbiting holographic glass photo cards
    orbitCardsPivot.rotation.y = -t * 0.16;
    for (let i = 0; i < orbitCardNodes.length; i++) {
      orbitCardNodes[i].position.y = Math.sin(t * 1.1 + i * 1.25) * 0.45;
    }

    // Core octahedron crystal spin & gentle levitation
    coreCrystalGroup.position.y = Math.sin(t * 1.45) * 0.24;
    coreCrystalGroup.rotation.y = t * 0.72;
    coreCage.rotation.y = -t * 0.45;
    coreCage.rotation.x = Math.sin(t * 0.5) * 0.22;

    verticalBeamMat.uniforms.uTime.value = t;
    astrolabeLight.intensity = (2.1 + Math.sin(t * 2.2) * 0.3) * Math.min(1.8, Math.max(0.75, emScale));

    // Update 120 instanced floating gold/cyan data motes with zero heap allocations
    for (let i = 0; i < moteCount; i++) {
      const s = moteSeeds[i];
      const ang = s.angle + t * s.speed;
      const py = s.baseY - ringCenterY + Math.sin(t * s.bobSpeed + i) * s.bobAmp;
      _moteDummy.position.set(
        Math.cos(ang) * s.radius,
        py + ringCenterY,
        Math.sin(ang) * s.radius,
      );
      _moteDummy.rotation.set(t * 0.8 + i, t * 1.1, 0);
      _moteDummy.scale.setScalar(s.scale * (0.85 + 0.18 * Math.sin(t * 2.1 + i)));
      _moteDummy.updateMatrix();
      motesInst.setMatrixAt(i, _moteDummy.matrix);
    }
    motesInst.instanceMatrix.needsUpdate = true;

    // Smooth energy tether fade & floating 3D pad label hover
    const blend = 1 - Math.exp(-8.0 * dt);
    for (const id of ['vit', 'kmss'] as const) {
      const pv = padVisuals[id];
      pv.currentTetherOpacity = THREE.MathUtils.lerp(
        pv.currentTetherOpacity,
        pv.targetTetherOpacity,
        blend,
      );
      const shimmer = activePadState === id ? 0.9 + 0.1 * Math.sin(t * 6.0) : 1.0;
      pv.tetherMat.opacity = pv.currentTetherOpacity * shimmer;
      pv.pulseRing.scale.setScalar(1.0 + Math.sin(t * 2.8 + (id === 'vit' ? 0 : 1.5)) * 0.035);
      pv.labelGroup.position.y = 1.65 + Math.sin(t * 1.8 + (id === 'vit' ? 0 : 2.1)) * 0.08;
    }
  };

  animatedNodes.push(astrolabePivot);

  return {
    group,
    hitMesh,
    beaconLights,
    animatedNodes,
    cameraOccluders,
  };
}
