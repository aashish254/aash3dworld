import * as THREE from 'three';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { makeHeadlessSafeCanvas as makeCanvas } from './canvasCraft';
import { ProceduralTextureSet } from './proceduralTextures';
import { HeritageLanternMaterialSet } from './heritageLanternCraft';

export interface FoundryAstrolabeMaterialBundle {
  basalt: THREE.MeshStandardMaterial;
  limestone: THREE.MeshStandardMaterial;
  titanium: THREE.MeshStandardMaterial;
  gunmetal: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  obsidianGlass: THREE.MeshPhysicalMaterial;
  cyanGlass: THREE.MeshPhysicalMaterial;
}

export interface FoundryAstrolabeBuildOptions {
  textures: ProceduralTextureSet;
  bundle: FoundryAstrolabeMaterialBundle;
  foundryHubMat: THREE.MeshStandardMaterial;
  lanternMats: HeritageLanternMaterialSet;
  projectAccents: ReadonlyArray<{ id: string; hex: string }>;
  addAnimatedGroup: (
    node: THREE.Object3D,
    onUpdate: (env: { elapsed: number }) => void,
  ) => void;
}

const UP_AXIS = new THREE.Vector3(0, 1, 0);
const _vDir = new THREE.Vector3();
const _vMid = new THREE.Vector3();
const _dummy = new THREE.Object3D();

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

function getEmissiveMat(
  textures: ProceduralTextureSet,
  key: string,
  hex: string,
  intensity = 0.85,
): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, `astro-emissive-${key}-${intensity.toFixed(2)}`, () => {
    const col = new THREE.Color(hex);
    return new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: intensity,
      roughness: 0.22,
      metalness: 0.20,
    });
  });
}

function getCompassDeckMat(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  const tex = getCachedTexture('foundry-hub-compass-deck-v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    const cx = 256;
    const cy = 256;

    // Dark honed gunmetal slate disc
    const bg = ctx.createRadialGradient(cx, cy, 18, cx, cy, 256);
    bg.addColorStop(0.0, '#102436');
    bg.addColorStop(0.55, '#0c1622');
    bg.addColorStop(1.0, '#09101a');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(cx, cy, 254, 0, Math.PI * 2);
    ctx.fill();

    // Concentric brass rings
    for (const [r, w, col] of [
      [242, 6, '#d4aa62'],
      [212, 3, 'rgba(212,170,98,0.65)'],
      [168, 4, '#38bdf8'],
      [126, 2.5, 'rgba(212,170,98,0.55)'],
      [78, 3, '#d4aa62'],
    ] as Array<[number, number, string]>) {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 72 degree tick marks around outer azimuth band
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const major = i % 9 === 0;
      const mid = i % 3 === 0;
      const r0 = major ? 214 : mid ? 222 : 228;
      ctx.strokeStyle = major ? '#f0f9ff' : mid ? '#d4aa62' : 'rgba(186,230,253,0.45)';
      ctx.lineWidth = major ? 3.5 : 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * 239, cy + Math.sin(a) * 239);
      ctx.stroke();
    }

    // 8-point brass foundry compass star & diagonal cyan bus traces
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const diag = i % 2 === 1;
      ctx.strokeStyle = diag ? '#38bdf8' : '#d4aa62';
      ctx.lineWidth = diag ? 4 : 3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 32, cy + Math.sin(a) * 32);
      ctx.lineTo(cx + Math.cos(a) * 212, cy + Math.sin(a) * 212);
      ctx.stroke();

      // Cardinal triangle kite
      ctx.fillStyle = diag ? 'rgba(56,189,248,0.28)' : 'rgba(212,170,98,0.34)';
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 165, cy + Math.sin(a) * 165);
      ctx.lineTo(cx + Math.cos(a + 0.14) * 86, cy + Math.sin(a + 0.14) * 86);
      ctx.lineTo(cx + Math.cos(a - 0.14) * 86, cy + Math.sin(a - 0.14) * 86);
      ctx.closePath();
      ctx.fill();
    }

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  });

  return getCachedMaterial(textures, 'foundry-hub-compass-deck-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.22,
      roughness: 0.36,
      metalness: 0.55,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
}

function getHorizonAzimuthRingMat(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  const tex = getCachedTexture('foundry-hub-azimuth-band-v1', () => {
    const [c, ctx] = makeCanvas(512, 128);
    ctx.fillStyle = '#0d1520';
    ctx.fillRect(0, 0, 512, 128);

    ctx.strokeStyle = '#d4aa62';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.lineTo(512, 12);
    ctx.moveTo(0, 116);
    ctx.lineTo(512, 116);
    ctx.stroke();

    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const labels = ['000°', '045°', '090°', '135°', '180°', '225°', '270°', '315°'];
    for (let i = 0; i < 32; i++) {
      const x = (i / 32) * 512;
      const major = i % 4 === 0;
      ctx.strokeStyle = major ? '#38bdf8' : 'rgba(212,170,98,0.65)';
      ctx.lineWidth = major ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(x, major ? 14 : 26);
      ctx.lineTo(x, major ? 54 : 44);
      ctx.moveTo(x, major ? 74 : 84);
      ctx.lineTo(x, major ? 114 : 102);
      ctx.stroke();
      if (major) {
        ctx.fillText(labels[i / 4], x + 28, 64);
      }
    }

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  });

  return getCachedMaterial(textures, 'foundry-hub-azimuth-band-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0x7dd3fc,
      emissiveIntensity: 0.28,
      roughness: 0.34,
      metalness: 0.65,
      side: THREE.DoubleSide,
    }),
  );
}

function getConsoleDialMat(textures: ProceduralTextureSet, label: string): THREE.MeshStandardMaterial {
  const tex = getCachedTexture(`foundry-hub-console-dial-${label}-v1`, () => {
    const [c, ctx] = makeCanvas(128, 128);
    ctx.fillStyle = '#07131e';
    ctx.beginPath();
    ctx.arc(64, 64, 62, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#d4aa62';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(64, 64, 58, 0, Math.PI * 2);
    ctx.stroke();

    const startA = Math.PI * 0.75;
    const sweep = Math.PI * 1.5;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(64, 64, 44, startA, startA + sweep * 0.68);
    ctx.stroke();
    ctx.strokeStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(64, 64, 44, startA + sweep * 0.68, startA + sweep);
    ctx.stroke();

    ctx.fillStyle = '#bae6fd';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 64, 86);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  });

  return getCachedMaterial(textures, `foundry-hub-console-dial-mat-${label}-v1`, () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.45,
      roughness: 0.28,
      metalness: 0.14,
    }),
  );
}

function getConduitBeamMat(textures: ProceduralTextureSet): THREE.MeshBasicMaterial {
  return getCachedMaterial(textures, 'foundry-hub-conduit-beam-v1', () => {
    const tex = getCachedTexture('foundry-hub-conduit-beam-tex-v1', () => {
      const [c, ctx] = makeCanvas(64, 256);
      const grad = ctx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0.0, 'rgba(56, 189, 248, 0.0)');
      grad.addColorStop(0.18, 'rgba(56, 189, 248, 0.42)');
      grad.addColorStop(0.5, 'rgba(186, 230, 253, 0.65)');
      grad.addColorStop(0.82, 'rgba(56, 189, 248, 0.42)');
      grad.addColorStop(1.0, 'rgba(56, 189, 248, 0.0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 256);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    });
    return new THREE.MeshBasicMaterial({
      map: tex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  });
}

function getApexBeamMat(textures: ProceduralTextureSet): THREE.MeshBasicMaterial {
  return getCachedMaterial(textures, 'foundry-hub-apex-beam-v1', () => {
    const tex = getCachedTexture('foundry-hub-apex-beam-tex-v1', () => {
      const [c, ctx] = makeCanvas(64, 128);
      const grad = ctx.createLinearGradient(0, 0, 0, 128);
      grad.addColorStop(0.0, 'rgba(56, 189, 248, 0.0)');
      grad.addColorStop(0.45, 'rgba(125, 211, 252, 0.34)');
      grad.addColorStop(0.88, 'rgba(224, 242, 254, 0.72)');
      grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.12)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 128);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    });
    return new THREE.MeshBasicMaterial({
      map: tex,
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.20,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  });
}

/**
 * Builds the monumental Central Sovereign Foundry Astrolabe Rotunda at (0, 0).
 * All footing elements strictly remain inside the ±4.6m collider box.
 */
export function buildGrandFoundryAstrolabeRotunda(
  opts: FoundryAstrolabeBuildOptions,
): THREE.Group {
  const { textures, bundle: b, foundryHubMat, projectAccents, addAnimatedGroup } = opts;

  const core = new THREE.Group();
  core.position.y = 0.1;

  const cyanGlowMat = getEmissiveMat(textures, 'cyan-core', '#38bdf8', 0.92);
  const iceGlowMat = getEmissiveMat(textures, 'ice-spark', '#bae6fd', 1.0);
  const amberGlowMat = getEmissiveMat(textures, 'amber-led', '#f59e0b', 0.85);
  const conduitBeamMat = getConduitBeamMat(textures);
  const apexBeamMat = getApexBeamMat(textures);
  const compassDeckMat = getCompassDeckMat(textures);
  const azimuthRingMat = getHorizonAzimuthRingMat(textures);
  const dialFluxMat = getConsoleDialMat(textures, 'FLUX');
  const dialSyncMat = getConsoleDialMat(textures, 'SYNC');

  const boltGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.04, 6);
  const moteGeo = new THREE.SphereGeometry(0.036, 8, 6);
  const rivetGeo = new THREE.SphereGeometry(0.022, 6, 5);

  // ---------------------------------------------------------------------------
  // 1. GRAND OCTAGONAL AMPHITHEATER PLINTH, COMPASS DECK & CHAIN BOLLARDS
  // ---------------------------------------------------------------------------
  const step1 = new THREE.Mesh(new THREE.CylinderGeometry(4.34, 4.50, 0.24, 8), b.basalt);
  step1.position.y = 0.12;
  step1.rotation.y = Math.PI / 8;
  step1.castShadow = true;
  step1.receiveShadow = true;

  const step1Brass = new THREE.Mesh(new THREE.TorusGeometry(4.35, 0.048, 8, 8), b.brass);
  step1Brass.rotation.x = Math.PI / 2;
  step1Brass.rotation.z = Math.PI / 8;
  step1Brass.position.y = 0.25;

  const step2 = new THREE.Mesh(new THREE.CylinderGeometry(3.64, 3.84, 0.28, 8), b.limestone);
  step2.position.y = 0.38;
  step2.rotation.y = Math.PI / 8;
  step2.castShadow = true;
  step2.receiveShadow = true;

  const step2Trim = new THREE.Mesh(new THREE.TorusGeometry(3.65, 0.032, 8, 8), b.brass);
  step2Trim.rotation.x = Math.PI / 2;
  step2Trim.rotation.z = Math.PI / 8;
  step2Trim.position.y = 0.525;

  const step3 = new THREE.Mesh(new THREE.CylinderGeometry(2.86, 3.04, 0.26, 16), b.gunmetal);
  step3.position.y = 0.65;
  step3.castShadow = true;
  step3.receiveShadow = true;

  // Engraved 512x512 8-point brass & cyan Foundry Compass Rose inlaid on top deck
  const compassPlate = new THREE.Mesh(new THREE.CircleGeometry(2.82, 32), compassDeckMat);
  compassPlate.rotation.x = -Math.PI / 2;
  compassPlate.position.y = 0.786;

  // 16 glowing vertical intake louvers around step 3 machinery drum
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + Math.PI / 16;
    const louver = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.06), cyanGlowMat);
    louver.position.set(Math.sin(a) * 2.94, 0.64, Math.cos(a) * 2.94);
    louver.rotation.y = a;
    core.add(louver);
  }

  // 8 radial floor ribs (seated flush on step 2 top deck) + 8 perimeter bollards joined by chains
  // Octagon apothem: step2 top = 3.64*cos(PI/8) = 3.363, step2 bottom = 3.84*cos(PI/8) = 3.548, step3 bottom = 3.04
  const bollardPos: THREE.Vector3[] = [];
  for (let ri = 0; ri < 8; ri++) {
    const a = (ri / 8) * Math.PI * 2;
    const ribInlay = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.022, 0.44), b.brass);
    ribInlay.position.set(Math.sin(a) * 3.12, 0.531, Math.cos(a) * 3.12);
    ribInlay.rotation.y = a;
    core.add(ribInlay);

    // 4 cardinal glowing cyan step-riser cove strips tucked flush against the step1/step2 seam (apothem 3.548)
    if (ri % 2 === 0) {
      const stripG = new THREE.Group();
      stripG.rotation.y = a;
      const housing = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.056, 0.044), b.gunmetal);
      housing.position.set(0, 0.268, 3.550);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.036, 0.048), cyanGlowMat);
      strip.position.set(0, 0.262, 3.574);
      stripG.add(housing, strip);
      for (const ex of [-0.77, 0.77]) {
        const endCap = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.062, 0.092), b.brass);
        endCap.position.set(ex, 0.269, 3.568);
        stripG.add(endCap);
      }
      core.add(stripG);
    } else {
      // 4 diagonal brass-trimmed conduit intake boots aligning cleanly with plaza cryo runs (zero Z-fighting)
      const bootG = new THREE.Group();
      bootG.rotation.y = a;

      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.18, 0.36), b.gunmetal);
      boot.position.set(0, 0.09, 4.24); // y: 0.00..0.18, z: 4.06..4.42 (tucked into step1 slope)
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.51, 0.042, 0.085), b.brass);
      strap.position.set(0, 0.182, 4.26);
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.052, 0.26), cyanGlowMat);
      lens.position.set(0, 0.206, 4.30); // top 0.232 (> 0.18), front 4.43 (> 4.42) -> zero coplanar overlap
      const bezelL = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.06, 0.28), b.brass);
      bezelL.position.set(-0.108, 0.206, 4.30);
      const bezelR = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.06, 0.28), b.brass);
      bezelR.position.set(0.108, 0.206, 4.30);
      bootG.add(boot, strap, lens, bezelL, bezelR);
      core.add(bootG);
    }

    // Perimeter bollard post on step 1 corner
    const ba = a + Math.PI / 8;
    const bx = Math.sin(ba) * 4.16;
    const bz = Math.cos(ba) * 4.16;
    const bFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.08, 8), b.gunmetal);
    bFoot.position.set(bx, 0.28, bz);
    const bPost = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.078, 0.42, 8), b.brass);
    bPost.position.set(bx, 0.51, bz);
    const bCap = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), b.titanium);
    bCap.position.set(bx, 0.74, bz);
    const bJewel = new THREE.Mesh(moteGeo, cyanGlowMat);
    bJewel.position.set(bx, 0.80, bz);
    bJewel.scale.setScalar(0.85);
    core.add(bFoot, bPost, bCap, bJewel);
    bollardPos.push(new THREE.Vector3(bx, 0.62, bz));
  }

  // Draped catenary brass chains connecting all 8 perimeter bollards (skip cardinal front entrance gaps? No, decorative low railing fits collider)
  for (let i = 0; i < 8; i++) {
    const p0 = bollardPos[i];
    const p1 = bollardPos[(i + 1) % 8];
    const mid = new THREE.Vector3().addVectors(p0, p1).multiplyScalar(0.5);
    mid.y -= 0.14;
    const chainCurve = new THREE.CatmullRomCurve3([p0, mid, p1]);
    const chain = new THREE.Mesh(new THREE.TubeGeometry(chainCurve, 12, 0.018, 6, false), b.brass);
    core.add(chain);
  }

  const deckCompassRing = new THREE.Mesh(new THREE.TorusGeometry(2.24, 0.058, 8, 36), b.brass);
  deckCompassRing.rotation.x = Math.PI / 2;
  deckCompassRing.position.y = 0.805;

  const deckGlowRing = new THREE.Mesh(new THREE.TorusGeometry(1.64, 0.032, 8, 36), cyanGlowMat);
  deckGlowRing.rotation.x = Math.PI / 2;
  deckGlowRing.position.y = 0.808;

  // Instanced anchor bolts around deck perimeter ring
  const deckBolts = new THREE.InstancedMesh(boltGeo, b.brass, 24);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    _dummy.position.set(Math.cos(a) * 2.74, 0.79, Math.sin(a) * 2.74);
    _dummy.rotation.set(0, a, 0);
    _dummy.scale.setScalar(1);
    _dummy.updateMatrix();
    deckBolts.setMatrixAt(i, _dummy.matrix);
  }
  deckBolts.instanceMatrix.needsUpdate = true;
  deckBolts.computeBoundingSphere();
  core.add(step1, step1Brass, step2, step2Trim, step3, compassPlate, deckCompassRing, deckGlowRing, deckBolts);

  // ---------------------------------------------------------------------------
  // 2. FOUR CATHEDRAL DOUBLE-CHORD WARREN TRUSS PARABOLIC VAULT ARCHES
  // ---------------------------------------------------------------------------
  const oculusY = 7.65;
  const oculusR = 2.55;

  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const archG = new THREE.Group();
    archG.rotation.y = -angle + Math.PI / 2; // Local +Z points radially outward along `angle`

    // Sculpted stepped corner pier pedestal with 4 gusset buttresses
    const pierPlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.58, 0.22, 8), b.basalt);
    pierPlinth.position.set(0, 0.61, 3.25);
    const pierFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.51, 0.11, 8), b.brass);
    pierFlange.position.set(0, 0.77, 3.25);
    const pierBody = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.44, 0.90, 8), b.gunmetal);
    pierBody.position.set(0, 1.26, 3.25);
    pierBody.castShadow = true;
    const pierCap = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.37, 0.13, 12), b.brass);
    pierCap.position.set(0, 1.72, 3.25);
    archG.add(pierPlinth, pierFlange, pierBody, pierCap);

    // Chamfered buttress ribs around pier base
    for (const bx of [-1, 1]) {
      const buttress = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.86, 0.22), b.titanium);
      buttress.position.set(bx * 0.32, 1.18, 3.44);
      buttress.rotation.x = 0.22;
      archG.add(buttress);
    }

    // Recessed outward flux gauge medallion on pier waist
    const pGaugeCase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 14), b.brass);
    pGaugeCase.rotation.x = Math.PI / 2;
    pGaugeCase.position.set(0, 1.26, 3.63);
    const pGaugeFace = new THREE.Mesh(
      new THREE.CircleGeometry(0.11, 14),
      i % 2 === 0 ? dialFluxMat : dialSyncMat,
    );
    pGaugeFace.position.set(0, 1.26, 3.675);
    archG.add(pGaugeCase, pGaugeFace);

    // Twin parallel swept parabolic arch chords (outer & inner) forming a true lattice truss
    const outerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.70, 3.44),
      new THREE.Vector3(0, 3.42, 3.80),
      new THREE.Vector3(0, 5.46, 3.44),
      new THREE.Vector3(0, oculusY, oculusR + 0.22),
    ]);
    const innerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.70, 3.06),
      new THREE.Vector3(0, 3.42, 3.38),
      new THREE.Vector3(0, 5.46, 3.02),
      new THREE.Vector3(0, oculusY, oculusR - 0.18),
    ]);

    const outerChord = new THREE.Mesh(new THREE.TubeGeometry(outerCurve, 28, 0.105, 10, false), b.titanium);
    const innerChord = new THREE.Mesh(new THREE.TubeGeometry(innerCurve, 28, 0.092, 10, false), b.gunmetal);
    outerChord.castShadow = true;
    innerChord.castShadow = true;
    archG.add(outerChord, innerChord);

    // Glowing cyan spine trace hugging the outer titanium chord
    const glowCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.78, 3.55),
      new THREE.Vector3(0, 3.42, 3.91),
      new THREE.Vector3(0, 5.48, 3.55),
      new THREE.Vector3(0, oculusY, oculusR + 0.32),
    ]);
    const glowTrace = new THREE.Mesh(new THREE.TubeGeometry(glowCurve, 28, 0.036, 8, false), cyanGlowMat);
    archG.add(glowTrace);

    // External copper cryogenic feed pipe climbing inside chord pair
    const pipeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.14, 1.70, 3.25),
      new THREE.Vector3(0.14, 3.42, 3.59),
      new THREE.Vector3(0.14, 5.46, 3.23),
      new THREE.Vector3(0.14, oculusY - 0.06, oculusR),
    ]);
    const cryoPipe = new THREE.Mesh(new THREE.TubeGeometry(pipeCurve, 24, 0.032, 8, false), b.copper);
    archG.add(cryoPipe);

    // Warren diagonal cross-webbing brass struts & clamp collars uniting inner/outer chords
    const webCount = 11;
    for (let wi = 0; wi < webCount; wi++) {
      const t0 = wi / webCount;
      const t1 = (wi + 1) / webCount;
      const pOut0 = outerCurve.getPoint(t0);
      const pIn0 = innerCurve.getPoint(t0);
      const pOut1 = outerCurve.getPoint(t1);
      const pIn1 = innerCurve.getPoint(t1);

      // Transverse cross rung
      if (wi > 0) {
        const rung = makeStrutBetween(pIn0, pOut0, 0.026, 0.026, 6, b.brass);
        archG.add(rung);
      }
      // Alternating diagonal Warren brace
      const diag =
        wi % 2 === 0
          ? makeStrutBetween(pIn0, pOut1, 0.022, 0.022, 6, b.brass)
          : makeStrutBetween(pOut0, pIn1, 0.022, 0.022, 6, b.brass);
      archG.add(diag);
    }

    // 3 heavy brass clamping collars aligned cleanly along the parabolic arch tangent
    for (const ct of [0.24, 0.52, 0.78]) {
      const po = outerCurve.getPoint(ct);
      const pi = innerCurve.getPoint(ct);
      const tan = outerCurve.getTangent(ct);
      const mid = new THREE.Vector3().addVectors(po, pi).multiplyScalar(0.5);
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.11, po.z - pi.z + 0.18), b.brass);
      band.position.copy(mid);
      band.rotation.x = Math.atan2(tan.z, tan.y);
      archG.add(band);
    }

    core.add(archG);

    // Sweeping Curved Arcade Spandrel Arch bridging adjacent diagonal ribs ABOVE the cardinal consoles
    const nextAngle = ((i + 1) * Math.PI) / 2 + Math.PI / 4;
    const midAngle = (angle + nextAngle) * 0.5;
    const pStart = new THREE.Vector3(cos * 3.16, 5.20, sin * 3.16);
    const pEnd = new THREE.Vector3(Math.cos(nextAngle) * 3.16, 5.20, Math.sin(nextAngle) * 3.16);
    const pPeak = new THREE.Vector3(Math.cos(midAngle) * 2.98, 6.26, Math.sin(midAngle) * 2.98);
    const arcadeCurve = new THREE.CatmullRomCurve3([pStart, pPeak, pEnd]);
    const arcadeArch = new THREE.Mesh(new THREE.TubeGeometry(arcadeCurve, 18, 0.068, 8, false), b.brass);
    core.add(arcadeArch);

    // Lower secondary horizontal tie-cord curving slightly higher for classic arcade spandrel silhouette
    const pStartLow = new THREE.Vector3(cos * 3.28, 4.92, sin * 3.28);
    const pEndLow = new THREE.Vector3(Math.cos(nextAngle) * 3.28, 4.92, Math.sin(nextAngle) * 3.28);
    const pMidLow = new THREE.Vector3(Math.cos(midAngle) * 3.14, 5.76, Math.sin(midAngle) * 3.14);
    const lowerArcadeCurve = new THREE.CatmullRomCurve3([pStartLow, pMidLow, pEndLow]);
    const lowerArcade = new THREE.Mesh(
      new THREE.TubeGeometry(lowerArcadeCurve, 16, 0.036, 6, false),
      b.gunmetal,
    );
    core.add(lowerArcade);

    // Vertical spandrel bars tying lower & upper arcade chords
    for (let si = 1; si <= 5; si++) {
      const st = si / 6;
      const bar = makeStrutBetween(
        lowerArcadeCurve.getPoint(st),
        arcadeCurve.getPoint(st),
        0.018,
        0.018,
        6,
        b.brass,
      );
      core.add(bar);
    }

    // Glowing keystone medallion crowning each arcade bay
    const ksPos = arcadeCurve.getPoint(0.5);
    const ksBezel = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.03, 8, 16), b.brass);
    ksBezel.position.copy(ksPos);
    ksBezel.rotation.y = -midAngle + Math.PI / 2;
    const ksJewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), cyanGlowMat);
    ksJewel.position.copy(ksPos);
    core.add(ksBezel, ksJewel);
  }

  // ---------------------------------------------------------------------------
  // 3. FOUR SCULPTED CARDINAL TELEMETRY CONSOLE SHRINES (foundryHubMat)
  // ---------------------------------------------------------------------------
  const ledColors = ['#38bdf8', '#ef4444', '#10b981', '#f59e0b', '#a78bfa'];
  const ledMats = ledColors.map((hex, idx) => getEmissiveMat(textures, `hub-led-${idx}`, hex, 0.85));

  for (let c = 0; c < 4; c++) {
    const a = (c * Math.PI) / 2;
    const cg = new THREE.Group();
    cg.rotation.y = a;

    // Gusseted twin steel A-frame stanchions anchored solidly on the deck
    for (const sx of [-1.25, 1.25]) {
      const strutCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.72, 0.78, 1.92),
        new THREE.Vector3(sx * 0.92, 1.95, 2.54),
        new THREE.Vector3(sx, 2.95, 2.72),
      ]);
      const strut = new THREE.Mesh(new THREE.TubeGeometry(strutCurve, 14, 0.068, 8, false), b.gunmetal);
      strut.castShadow = true;
      const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.09, 10), b.brass);
      flange.position.set(sx * 0.72, 0.81, 1.92);
      const collarMid = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.08, 8), b.brass);
      collarMid.position.set(sx * 0.92, 1.95, 2.54);
      cg.add(strut, flange, collarMid);
    }

    // Horizontal cross-tie brace between stanchions for rigid architectural look
    const crossBar = makeStrutBetween(
      new THREE.Vector3(-0.92, 1.95, 2.54),
      new THREE.Vector3(0.92, 1.95, 2.54),
      0.036,
      0.036,
      8,
      b.brass,
    );
    cg.add(crossBar);

    const panel = new THREE.Group();
    panel.position.set(0, 3.46, 2.78);
    panel.rotation.x = -0.12;

    const frame = new THREE.Mesh(new THREE.BoxGeometry(3.48, 1.84, 0.13), b.gunmetal);
    frame.castShadow = true;
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(3.62, 1.98, 0.06), b.brass);
    bezel.position.z = -0.055;
    const innerLip = new THREE.Mesh(new THREE.BoxGeometry(3.34, 1.72, 0.02), b.titanium);
    innerLip.position.z = 0.062;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(3.22, 1.62), foundryHubMat);
    face.position.z = 0.076;

    // Top hooded brass/titanium visor cowl + arched pediment crest + corner finial spires
    const cowl = new THREE.Mesh(new THREE.BoxGeometry(3.64, 0.11, 0.28), b.titanium);
    cowl.position.set(0, 0.98, 0.08);
    const crestArchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.35, 1.03, 0.06),
      new THREE.Vector3(0, 1.38, 0.08),
      new THREE.Vector3(1.35, 1.03, 0.06),
    ]);
    const crestArch = new THREE.Mesh(new THREE.TubeGeometry(crestArchCurve, 16, 0.045, 8, false), b.brass);
    const crestJewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), cyanGlowMat);
    crestJewel.position.set(0, 1.24, 0.10);
    const crestCollar = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.022, 8, 16), b.brass);
    crestCollar.position.set(0, 1.24, 0.10);

    for (const sx of [-1, 1]) {
      // Corner finial spire
      const spireBase = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.14, 8), b.brass);
      spireBase.position.set(sx * 1.74, 1.07, 0.04);
      const spireNeedle = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.26, 8), b.titanium);
      spireNeedle.position.set(sx * 1.74, 1.26, 0.04);
      panel.add(spireBase, spireNeedle);

      // Twin side analog telemetry dial pods mounted flush on brass brackets
      const podStem = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.08), b.brass);
      podStem.position.set(sx * 1.84, 0.0, 0.02);
      const podCase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.09, 16), b.brass);
      podCase.rotation.x = Math.PI / 2;
      podCase.position.set(sx * 2.02, 0.0, 0.04);
      const podFace = new THREE.Mesh(
        new THREE.CircleGeometry(0.145, 16),
        sx < 0 ? dialFluxMat : dialSyncMat,
      );
      podFace.position.set(sx * 2.02, 0.0, 0.09);
      panel.add(podStem, podCase, podFace);
    }

    // Bottom copper manifold status strip with 5 colored project indicator jewels
    const botRail = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.10, 0.18), b.copper);
    botRail.position.set(0, -0.97, 0.06);
    for (let li = 0; li < 5; li++) {
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.036, 0.035), ledMats[li]);
      led.position.set(-1.1 + li * 0.55, -0.97, 0.15);
      panel.add(led);
    }

    // 6 perimeter brass corner/edge hex bolts
    for (const bx of [-1.68, 0, 1.68]) {
      for (const by of [-0.85, 0.85]) {
        const bolt = new THREE.Mesh(boltGeo, b.brass);
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(bx, by, 0.08);
        panel.add(bolt);
      }
    }

    // 9 rear burnished copper cooling heatsink fins visible from inside the rotunda
    for (let fi = -4; fi <= 4; fi++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.42, 0.11), b.copper);
      fin.position.set(fi * 0.31, 0, -0.13);
      panel.add(fin);
    }

    panel.add(frame, bezel, innerLip, face, cowl, crestArch, crestJewel, crestCollar, botRail);
    cg.add(panel);
    core.add(cg);
  }

  // ---------------------------------------------------------------------------
  // 4. LOWER KINETIC TURBINE REACTOR ATRIUM & VERTICAL CONDUIT BEAM
  // ---------------------------------------------------------------------------
  const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.08, 0.24, 16), b.gunmetal);
  pedBase.position.y = 0.90;
  const pedMid = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.82, 0.52, 12), b.titanium);
  pedMid.position.y = 1.28;
  const pedCap = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.68, 0.14, 16), b.brass);
  pedCap.position.y = 1.60;
  core.add(pedBase, pedMid, pedCap);

  // 4 radial curved copper coolant feeder pipes linking reactor pedestal into compass ring
  for (let ri = 0; ri < 4; ri++) {
    const a = (ri * Math.PI) / 2 + Math.PI / 4;
    const pCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.72, 1.38, Math.sin(a) * 0.72),
      new THREE.Vector3(Math.cos(a) * 1.18, 1.18, Math.sin(a) * 1.18),
      new THREE.Vector3(Math.cos(a) * 1.56, 0.80, Math.sin(a) * 1.56),
    ]);
    const pipe = new THREE.Mesh(new THREE.TubeGeometry(pCurve, 12, 0.042, 8, false), b.copper);
    core.add(pipe);
  }

  // Triple-gimbal lower reactor core gyro assembly
  const lowerGyro = new THREE.Group();
  lowerGyro.position.y = 2.95;
  lowerGyro.userData.noMerge = true;

  const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.056, 10, 36), b.brass);
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.048, 10, 32), b.titanium);
  ringB.rotation.x = Math.PI / 3;
  const ringC = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.028, 8, 28), cyanGlowMat);
  const cage1 = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.024, 8, 22), b.brass);
  const cage2 = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.024, 8, 22), b.brass);
  cage2.rotation.y = Math.PI / 2;
  const crystalCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), iceGlowMat);
  lowerGyro.add(ringA, ringB, ringC, cage1, cage2, crystalCore);
  core.add(lowerGyro);

  // Subtle translucent vertical energy column linking lower reactor -> oculus -> upper armillary sun
  const conduitBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.24, 6.80, 16, 1, true),
    conduitBeamMat,
  );
  conduitBeam.position.y = 6.50;
  conduitBeam.renderOrder = 4;
  core.add(conduitBeam);

  // 8 rising luminous data motes inside the central energy conduit
  const moteNodes: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(moteGeo, iceGlowMat);
    m.scale.setScalar(0.9 + (i % 3) * 0.25);
    m.userData.noMerge = true;
    core.add(m);
    moteNodes.push(m);
  }

  // ---------------------------------------------------------------------------
  // 5. MULTI-TIER SCULPTED OCULUS CROWN, GALLERY BALUSTRADE & HANGING PRISM
  // ---------------------------------------------------------------------------
  const oculusOuter = new THREE.Mesh(new THREE.TorusGeometry(oculusR + 0.22, 0.16, 12, 48), b.gunmetal);
  oculusOuter.rotation.x = Math.PI / 2;
  oculusOuter.position.y = oculusY;
  oculusOuter.castShadow = true;

  const oculusBrass = new THREE.Mesh(new THREE.TorusGeometry(oculusR - 0.16, 0.092, 10, 48), b.brass);
  oculusBrass.rotation.x = Math.PI / 2;
  oculusBrass.position.y = oculusY + 0.12;

  const oculusDeck = new THREE.Mesh(
    new THREE.RingGeometry(oculusR - 0.16, oculusR + 0.28, 48),
    b.titanium,
  );
  oculusDeck.rotation.x = -Math.PI / 2;
  oculusDeck.position.y = oculusY + 0.165;
  const oculusFascia = new THREE.Mesh(
    new THREE.CylinderGeometry(oculusR + 0.28, oculusR + 0.28, 0.085, 48, 1, true),
    b.gunmetal,
  );
  oculusFascia.position.y = oculusY + 0.125;

  const oculusHalo = new THREE.Mesh(new THREE.TorusGeometry(oculusR, 0.044, 8, 48), cyanGlowMat);
  oculusHalo.rotation.x = Math.PI / 2;
  oculusHalo.position.y = oculusY - 0.10;
  core.add(oculusOuter, oculusBrass, oculusDeck, oculusFascia, oculusHalo);

  // 24 architectural brass dentil brackets & perimeter gallery balusters + handrail
  const dentilGeo = new THREE.BoxGeometry(0.09, 0.16, 0.10);
  const dentilMesh = new THREE.InstancedMesh(dentilGeo, b.brass, 24);
  const balusterGeo = new THREE.CylinderGeometry(0.018, 0.022, 0.44, 6);
  const balusterMesh = new THREE.InstancedMesh(balusterGeo, b.brass, 24);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const rx = Math.cos(a);
    const rz = Math.sin(a);
    _dummy.position.set(rx * (oculusR + 0.34), oculusY - 0.06, rz * (oculusR + 0.34));
    _dummy.rotation.set(0, -a, 0);
    _dummy.scale.setScalar(1);
    _dummy.updateMatrix();
    dentilMesh.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(rx * (oculusR + 0.20), oculusY + 0.38, rz * (oculusR + 0.20));
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.setScalar(1);
    _dummy.updateMatrix();
    balusterMesh.setMatrixAt(i, _dummy.matrix);

    if (i % 3 === 0) {
      const bead = new THREE.Mesh(rivetGeo, cyanGlowMat);
      bead.position.set(rx * (oculusR + 0.20), oculusY + 0.66, rz * (oculusR + 0.20));
      bead.scale.setScalar(1.8);
      core.add(bead);
    }
  }
  dentilMesh.instanceMatrix.needsUpdate = true;
  dentilMesh.computeBoundingSphere();
  balusterMesh.instanceMatrix.needsUpdate = true;
  balusterMesh.computeBoundingSphere();

  const galleryRail = new THREE.Mesh(new THREE.TorusGeometry(oculusR + 0.20, 0.028, 8, 48), b.brass);
  galleryRail.rotation.x = Math.PI / 2;
  galleryRail.position.y = oculusY + 0.60;
  core.add(dentilMesh, balusterMesh, galleryRail);

  // 12 radial truss-ribbed soffit spokes converging on a sculpted brass keystone boss
  const hubBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.42, 16), b.brass);
  hubBoss.position.y = oculusY + 0.04;
  const hubRim = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.04, 8, 24), b.gunmetal);
  hubRim.rotation.x = Math.PI / 2;
  hubRim.position.y = oculusY - 0.14;
  core.add(hubBoss, hubRim);

  for (let li = 0; li < 12; li++) {
    const la = (li / 12) * Math.PI * 2;
    const pOut = new THREE.Vector3(Math.sin(la) * (oculusR - 0.14), oculusY + 0.10, Math.cos(la) * (oculusR - 0.14));
    const pIn = new THREE.Vector3(Math.sin(la) * 0.46, oculusY - 0.02, Math.cos(la) * 0.46);
    const spoke = makeStrutBetween(pIn, pOut, 0.036, 0.046, 6, b.brass);
    core.add(spoke);
  }

  // Suspended glowing cyan plummet prism beneath oculus hub
  const plummetGroup = new THREE.Group();
  plummetGroup.position.y = oculusY - 0.16;
  plummetGroup.userData.noMerge = true;
  const plummetRod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.66, 8), b.brass);
  plummetRod.position.y = -0.33;
  const plummetRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.018, 8, 20), b.brass);
  plummetRing.position.y = -0.68;
  const plummetCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), cyanGlowMat);
  plummetCrystal.position.y = -0.68;
  plummetGroup.add(plummetRod, plummetRing, plummetCrystal);
  core.add(plummetGroup);

  // ---------------------------------------------------------------------------
  // 6. MONUMENTAL UPPER GRAND OBSERVATORY ARMILLARY & 8-PROJECT ORRERY
  // ---------------------------------------------------------------------------
  const astroY = oculusY + 2.75; // y = 10.40 — clears outer meridian above yoke pedestal

  // Sculpted brass & glowing-core equatorial pedestal yoke seated on oculus hub
  const pedDrumBase = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.50, 0.34, 12), b.gunmetal);
  pedDrumBase.position.y = oculusY + 0.36;
  const pedDrumGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.20, 16), cyanGlowMat);
  pedDrumGlow.position.y = oculusY + 0.62;
  const pedDrumCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.32, 0.14, 12), b.brass);
  pedDrumCollar.position.y = oculusY + 0.78;
  const pedNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.38, 12), b.titanium);
  pedNeck.position.y = oculusY + 1.00;
  core.add(pedDrumBase, pedDrumGlow, pedDrumCollar, pedNeck);

  // Wide Engraved Brass Azimuth Horizon Table Ring (R = 2.42 — clears inner trackA 2.14 & outer trackB 2.66)
  const horizonR = 2.42;
  const horizonGroup = new THREE.Group();
  horizonGroup.position.y = astroY;

  const hOuter = new THREE.Mesh(new THREE.TorusGeometry(horizonR + 0.08, 0.072, 10, 56), b.gunmetal);
  hOuter.rotation.x = Math.PI / 2;
  const hInner = new THREE.Mesh(new THREE.TorusGeometry(horizonR - 0.10, 0.048, 10, 56), b.brass);
  hInner.rotation.x = Math.PI / 2;
  const hBand = new THREE.Mesh(
    new THREE.CylinderGeometry(horizonR + 0.05, horizonR + 0.05, 0.16, 56, 1, true),
    azimuthRingMat,
  );
  horizonGroup.add(hOuter, hInner, hBand);

  // 24 degree tick lugs + 4 cardinal miniature brass sighting telescope turrets
  for (let hi = 0; hi < 24; hi++) {
    const ha = (hi / 24) * Math.PI * 2;
    const isCard = hi % 6 === 0;
    const lug = new THREE.Mesh(
      new THREE.BoxGeometry(isCard ? 0.10 : 0.042, isCard ? 0.12 : 0.08, 0.14),
      isCard ? b.brass : b.titanium,
    );
    lug.position.set(Math.cos(ha) * (horizonR + 0.06), 0.06, Math.sin(ha) * (horizonR + 0.06));
    lug.rotation.y = -ha;
    horizonGroup.add(lug);

    if (isCard) {
      // Mini brass refractor sighting turret pointing upward toward the core sun
      const scopeG = new THREE.Group();
      scopeG.position.set(Math.cos(ha) * horizonR, 0.18, Math.sin(ha) * horizonR);
      scopeG.rotation.y = -ha + Math.PI / 2;
      const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.14, 8), b.brass);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.056, 0.34, 10), b.copper);
      barrel.position.set(0, 0.10, -0.06);
      barrel.rotation.x = 0.85;
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.04, 10), cyanGlowMat);
      lens.position.set(0, 0.21, -0.19);
      lens.rotation.x = 0.85 + Math.PI;
      scopeG.add(mount, barrel, lens);
      horizonGroup.add(scopeG);
    }
  }
  core.add(horizonGroup);

  // 4 curved trussed meridian buttress arches carrying horizon ring from oculus walkway
  for (let bi = 0; bi < 4; bi++) {
    const ba = (bi * Math.PI) / 2;
    const cosB = Math.cos(ba);
    const sinB = Math.sin(ba);
    const bOuter = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cosB * (oculusR + 0.08), oculusY + 0.14, sinB * (oculusR + 0.08)),
      new THREE.Vector3(cosB * 2.54, oculusY + 1.25, sinB * 2.54),
      new THREE.Vector3(cosB * (horizonR + 0.08), astroY - 0.04, sinB * (horizonR + 0.08)),
    ]);
    const bInner = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cosB * (oculusR - 0.16), oculusY + 0.14, sinB * (oculusR - 0.16)),
      new THREE.Vector3(cosB * 2.28, oculusY + 1.25, sinB * 2.28),
      new THREE.Vector3(cosB * (horizonR - 0.08), astroY - 0.04, sinB * (horizonR - 0.08)),
    ]);
    core.add(
      new THREE.Mesh(new THREE.TubeGeometry(bOuter, 14, 0.036, 8, false), b.brass),
      new THREE.Mesh(new THREE.TubeGeometry(bInner, 14, 0.028, 6, false), b.titanium),
    );
    for (let wi = 1; wi < 5; wi++) {
      const t = wi / 5;
      core.add(makeStrutBetween(bInner.getPoint(t), bOuter.getPoint(t), 0.016, 0.016, 6, b.brass));
    }

    // Upper sweeping brass crown rib rising from horizon ring to the apex weathervane cupola
    const crownRib = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cosB * horizonR, astroY + 0.06, sinB * horizonR),
      new THREE.Vector3(cosB * 1.92, astroY + 1.48, sinB * 1.92),
      new THREE.Vector3(cosB * 0.42, astroY + 2.22, sinB * 0.42),
    ]);
    core.add(new THREE.Mesh(new THREE.TubeGeometry(crownRib, 16, 0.034, 8, false), b.brass));

    // Tiny amber corner beacon globe perched on outer horizon arch
    const cornerGlow = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), amberGlowMat);
    cornerGlow.position.set(cosB * 2.52, oculusY + 1.25, sinB * 2.52);
    core.add(cornerGlow);
  }

  // Tri-Axis Counter-Rotating Grand Armillary Sphere
  const astrolabe = new THREE.Group();
  astrolabe.position.y = astroY;
  astrolabe.userData.noMerge = true;

  const astroOuter = new THREE.Mesh(new THREE.TorusGeometry(1.94, 0.078, 12, 48), b.brass);
  for (let di = 0; di < 24; di++) {
    const da = (di / 24) * Math.PI * 2;
    const isMajor = di % 6 === 0;
    const notch = new THREE.Mesh(
      new THREE.BoxGeometry(isMajor ? 0.08 : 0.048, isMajor ? 0.18 : 0.12, 0.065),
      isMajor ? b.copper : b.titanium,
    );
    notch.position.set(Math.cos(da) * 2.04, Math.sin(da) * 2.04, 0);
    notch.rotation.z = da - Math.PI / 2;
    astroOuter.add(notch);
  }
  for (let q = 0; q < 4; q++) {
    const qa = (q * Math.PI) / 2;
    const diopter = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.38, 10), b.copper);
    diopter.position.set(Math.cos(qa) * 1.94, Math.sin(qa) * 1.94, 0);
    diopter.rotation.z = qa;
    astroOuter.add(diopter);
  }

  const astroMid = new THREE.Mesh(new THREE.TorusGeometry(1.50, 0.064, 10, 42), b.titanium);
  astroMid.rotation.x = Math.PI / 3;
  const astroMidTrace = new THREE.Mesh(new THREE.TorusGeometry(1.50, 0.018, 6, 42), cyanGlowMat);
  astroMidTrace.rotation.x = Math.PI / 3;

  const astroInner = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.046, 10, 36), cyanGlowMat);
  astroInner.rotation.y = Math.PI / 4;
  const astroInnerRib = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.022, 8, 32), b.brass);
  astroInnerRib.rotation.y = -Math.PI / 4;

  // Inner Sovereign Core Sun inside pierced titanium cage
  const astroSun = new THREE.Mesh(new THREE.IcosahedronGeometry(0.46, 0), b.titanium);
  const astroSunCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), b.cyanGlass);
  const astroSunHeart = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), iceGlowMat);
  const sunCage1 = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.022, 8, 24), b.brass);
  const sunCage2 = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.022, 8, 24), b.brass);
  sunCage2.rotation.y = Math.PI / 2;

  astrolabe.add(
    astroOuter,
    astroMid,
    astroMidTrace,
    astroInner,
    astroInnerRib,
    astroSun,
    astroSunCore,
    astroSunHeart,
    sunCage1,
    sunCage2,
  );

  // Dual inclined Keplerian orbital tracks carrying ALL 8 REAL Foundry project gyro-satellites
  // Inner trackA (2.14) clears inside horizon inner edge (2.28); outer trackB (2.66) clears outside horizon outer edge (2.56)
  const trackA = new THREE.Mesh(new THREE.TorusGeometry(2.14, 0.015, 6, 56), b.brass);
  trackA.rotation.x = Math.PI / 2 + 0.24;
  const trackB = new THREE.Mesh(new THREE.TorusGeometry(2.66, 0.015, 6, 56), cyanGlowMat);
  trackB.rotation.x = Math.PI / 2 - 0.22;
  astrolabe.add(trackA, trackB);

  const satNodes: THREE.Group[] = [];
  const satCount = Math.max(1, projectAccents.length);
  for (let si = 0; si < satCount; si++) {
    const p = projectAccents[si];
    const satMat = getEmissiveMat(textures, `sat-${p.id}`, p.hex, 0.78);
    const satG = new THREE.Group();
    satG.userData.noMerge = true;

    const coreOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), satMat);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.016, 6, 16), b.brass);
    collar.rotation.x = Math.PI / 2;
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.22, 6), b.titanium);
    ant.position.y = 0.16;
    satG.add(coreOrb, collar, ant);

    satNodes.push(satG);
    astrolabe.add(satG);
  }
  core.add(astrolabe);

  // Apex Observatory Telemetry Weathervane & Beacon Spire (y = 12.15..13.85)
  const cupolaBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 0.28, 12), b.brass);
  cupolaBase.position.y = astroY + 2.28;
  const cupolaDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.31, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    b.copper,
  );
  cupolaDome.position.y = astroY + 2.40;
  const spireMast = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.055, 0.92, 10), b.titanium);
  spireMast.position.y = astroY + 3.05;
  const apexCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), iceGlowMat);
  apexCrystal.position.y = astroY + 3.60;
  const apexHalo = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.45, 16, 1, true), apexBeamMat);
  apexHalo.position.y = astroY + 4.30;
  apexHalo.rotation.x = Math.PI;
  apexHalo.renderOrder = 4;

  // Spinning apex anemometer cross-arm
  const apexVane = new THREE.Group();
  apexVane.position.y = astroY + 3.18;
  apexVane.userData.noMerge = true;
  const vBar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.86, 6), b.brass);
  vBar.rotation.z = Math.PI / 2;
  apexVane.add(vBar);
  for (const sx of [-1, 1]) {
    const cup = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8, 0, Math.PI), b.copper);
    cup.position.x = sx * 0.44;
    cup.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    apexVane.add(cup);
  }
  core.add(cupolaBase, cupolaDome, spireMast, apexCrystal, apexHalo, apexVane);

  // ---------------------------------------------------------------------------
  // 7. ZERO-GC KINEMATIC ANIMATION LOOP
  // ---------------------------------------------------------------------------
  const animRoot = new THREE.Group();
  animRoot.userData.noMerge = true;
  core.add(animRoot);

  addAnimatedGroup(animRoot, ({ elapsed }) => {
    // Lower turbine gyroscopic core
    ringA.rotation.y = elapsed * 0.62;
    ringA.rotation.x = Math.sin(elapsed * 0.42) * 0.34;
    ringB.rotation.z = -elapsed * 0.84;
    ringC.rotation.x = elapsed * 0.72;
    cage1.rotation.z = elapsed * 0.52;
    cage2.rotation.x = -elapsed * 0.52;
    crystalCore.rotation.y = elapsed * 1.15;
    crystalCore.position.y = Math.sin(elapsed * 1.8) * 0.08;

    // Suspended plummet gentle sway & spin
    plummetGroup.rotation.y = elapsed * 0.55;
    plummetGroup.rotation.z = Math.sin(elapsed * 1.05) * 0.06;

    // Rising vertical energy conduit motes (zero GC)
    for (let i = 0; i < moteNodes.length; i++) {
      const p = (i / moteNodes.length + elapsed * 0.16) % 1;
      const ma = p * Math.PI * 5 + i * 0.9;
      moteNodes[i].position.set(Math.cos(ma) * 0.18, 3.3 + p * 6.4, Math.sin(ma) * 0.18);
    }

    // Upper Grand Observatory Armillary rings
    astroOuter.rotation.y = elapsed * 0.30;
    astroOuter.rotation.z = Math.sin(elapsed * 0.22) * 0.18;
    astroMid.rotation.y = -elapsed * 0.52;
    astroMid.rotation.x = Math.PI / 3 + Math.cos(elapsed * 0.28) * 0.18;
    astroMidTrace.rotation.copy(astroMid.rotation);
    astroInner.rotation.z = elapsed * 0.74;
    astroInnerRib.rotation.z = -elapsed * 0.60;
    astroSun.rotation.y = elapsed * 0.88;
    astroSunCore.rotation.y = -elapsed * 0.62;
    astroSunHeart.rotation.x = elapsed * 1.2;
    sunCage1.rotation.x = elapsed * 0.45;
    sunCage2.rotation.z = -elapsed * 0.45;

    // All 8 project satellites riding dead-on the dual oppositely-inclined Keplerian tracks
    for (let si = 0; si < satNodes.length; si++) {
      const trackIdx = si % 2;
      const r = trackIdx === 0 ? 2.14 : 2.66;
      const tilt = trackIdx === 0 ? 0.24 : -0.22;
      const speed = trackIdx === 0 ? 0.46 : -0.36;
      const a = elapsed * speed + (si / satCount) * Math.PI * 2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      // Matches Three.js TorusGeometry rotated by rotation.x = Math.PI / 2 + tilt
      const y = -z * Math.sin(tilt);
      const zTilted = z * Math.cos(tilt);
      satNodes[si].position.set(x, y, zTilted);
      satNodes[si].rotation.y = elapsed * 1.2 + si;
    }

    // Apex weathervane & beacon crystal
    apexVane.rotation.y = elapsed * 1.85;
    apexCrystal.rotation.y = elapsed * 1.4;
  });

  return core;
}
