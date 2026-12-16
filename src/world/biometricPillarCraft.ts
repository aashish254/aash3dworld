import * as THREE from 'three';
import { makeHeadlessSafeCanvas as makeCanvas } from './canvasCraft';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { PortfolioCampusMaterials } from './portfolioCampusTextures';
import { ProceduralTextureSet } from './proceduralTextures';

export interface BiometricPillarConfig {
  id: string;
  accentHex: string;
  lx: number;
  lz: number;
  lookAtLx: number;
  lookAtLz: number;
  scale?: number;
  inspectKeyName?: string;
}

export interface BiometricPillarBuilt {
  group: THREE.Group;
  animatedNodes: THREE.Object3D[];
  hitTarget: THREE.Mesh;
}

function createFingerprintScanTextures(accentHex: string): {
  map: THREE.Texture;
  bumpMap: THREE.Texture;
} {
  const safeAccent = accentHex.replace(/[^a-zA-Z0-9]/g, '');
  const map = getCachedTexture(`foundry-fp-map-${safeAccent}-v1`, () => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#09111c';
    ctx.fillRect(0, 0, 512, 512);

    const radial = ctx.createRadialGradient(256, 256, 20, 256, 256, 238);
    radial.addColorStop(0, `${accentHex}66`);
    radial.addColorStop(0.55, `${accentHex}28`);
    radial.addColorStop(1, 'rgba(6, 12, 20, 0)');
    ctx.fillStyle = radial;
    ctx.beginPath();
    ctx.arc(256, 256, 238, 0, Math.PI * 2);
    ctx.fill();

    // Precision concentric whorl & arch ridge biometric lines
    ctx.lineCap = 'round';
    for (let ring = 0; ring < 15; ring++) {
      const rx = 16 + ring * 13.0;
      const ry = 21 + ring * 14.6;
      const segs = 3 + (ring % 3);
      for (let s = 0; s < segs; s++) {
        const a0 = (s / segs) * Math.PI * 2 + ring * 0.44;
        const span = (Math.PI * 2) / segs - 0.22;
        ctx.strokeStyle = ring % 2 === 0 ? accentHex : '#e2e8f0';
        ctx.globalAlpha = ring % 2 === 0 ? 0.90 : 0.46;
        ctx.lineWidth = ring < 5 ? 5.0 : 4.0;
        ctx.beginPath();
        ctx.ellipse(256, 256, rx, ry, 0.14, a0, a0 + span);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    // Crosshair vernier ticks around rim
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 3;
    for (let i = 0; i < 36; i++) {
      const ang = (i / 36) * Math.PI * 2;
      const r0 = i % 3 === 0 ? 222 : 233;
      ctx.beginPath();
      ctx.moveTo(256 + Math.cos(ang) * r0, 256 + Math.sin(ang) * r0);
      ctx.lineTo(256 + Math.cos(ang) * 245, 256 + Math.sin(ang) * 245);
      ctx.stroke();
    }

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  });

  const bumpMap = getCachedTexture('foundry-fp-bump-v1', () => {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#3c3c3c';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#f2f2f2';
    ctx.lineWidth = 3.2;
    for (let ring = 0; ring < 14; ring++) {
      ctx.beginPath();
      ctx.ellipse(128, 128, 8 + ring * 6.6, 11 + ring * 7.4, 0.14, 0, Math.PI * 2);
      ctx.stroke();
    }
    return new THREE.CanvasTexture(c);
  });

  return { map, bumpMap };
}

function createBrassGaugeDialMat(textures: ProceduralTextureSet, accentHex: string): THREE.MeshStandardMaterial {
  const safe = accentHex.replace(/[^a-zA-Z0-9]/g, '');
  return getCachedMaterial(textures, `foundry-pillar-dial-${safe}-v1`, () => {
    const tex = getCachedTexture(`foundry-pillar-dial-tex-${safe}-v1`, () => {
      const [c, ctx] = makeCanvas(128, 128);
      ctx.fillStyle = '#09101a';
      ctx.beginPath();
      ctx.arc(64, 64, 60, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(64, 64, 52, Math.PI * 0.75, Math.PI * 2.25);
      ctx.stroke();
      for (let i = 0; i <= 8; i++) {
        const a = Math.PI * 0.75 + (i / 8) * Math.PI * 1.5;
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(64 + Math.cos(a) * 40, 64 + Math.sin(a) * 40);
        ctx.lineTo(64 + Math.cos(a) * 48, 64 + Math.sin(a) * 48);
        ctx.stroke();
      }
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(64, 64);
      ctx.lineTo(94, 40);
      ctx.stroke();
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    });
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(accentHex),
      emissiveMap: tex,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.2,
    });
  });
}

/**
 * Clean beveled extruded geometric hand silhouette matching the reference biometric lectern relief.
 */
function buildGeometricExtrudedHand(textures: ProceduralTextureSet): THREE.Mesh {
  const handSlateMat = getCachedMaterial(textures, 'foundry-hand-slate-silver-v3', () =>
    new THREE.MeshStandardMaterial({
      color: 0x748091,
      roughness: 0.35,
      metalness: 0.42,
    }),
  );

  const handShape = new THREE.Shape();
  handShape.moveTo(-0.11, -0.13);
  handShape.lineTo(0.11, -0.13);
  handShape.lineTo(0.13, -0.02);
  handShape.lineTo(0.19, 0.03); // thumb
  handShape.lineTo(0.15, 0.08);
  handShape.lineTo(0.10, 0.02);
  handShape.lineTo(0.11, 0.16); // pinky
  handShape.lineTo(0.065, 0.16);
  handShape.lineTo(0.055, 0.04);
  handShape.lineTo(0.045, 0.20); // ring
  handShape.lineTo(0.0, 0.20);
  handShape.lineTo(-0.005, 0.05);
  handShape.lineTo(-0.015, 0.22); // middle
  handShape.lineTo(-0.06, 0.22);
  handShape.lineTo(-0.065, 0.05);
  handShape.lineTo(-0.08, 0.19); // index
  handShape.lineTo(-0.125, 0.19);
  handShape.lineTo(-0.12, -0.02);
  handShape.closePath();

  const handGeo = new THREE.ExtrudeGeometry(handShape, {
    depth: 0.042,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  handGeo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(handGeo, handSlateMat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Builds an ultra-detailed Carved Basalt & Champagne-Brass Biometric Hand-Sign Verification Pillar
 * for Systems & Projects Foundry inspection:
 * - Bolted 2-tier octagonal plinth + optical perimeter seam + 8 brass anchor gussets & 16 hex bolts
 * - Fluted carved lathe shaft with 8 inlaid optical/brass ribs + 3 riveted collars + rear armored conduit
 * - 4 swept S-scroll corbels supporting a multi-tier beveled lectern console
 * - Left: Sapphire-domed 15-ring Biometric Fingerprint Scanner Well with 12 calibration vernier lugs
 * - Right: Articulated 3D Sculpted Hand-Sign Relief with brass knuckle pins & glowing fingertips
 * - Top Brow: Twin analog pressure telemetry gauges & knurled brass thumb dials
 * - Crown: Vertically feathered additive optical beam + 3-axis kinetic astrolabe crystal beacon
 */
export function buildFoundryHandSignPillar(
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
  cfg: BiometricPillarConfig,
): BiometricPillarBuilt {
  const group = new THREE.Group();
  group.position.set(cfg.lx, 0.1, cfg.lz);
  group.rotation.y = Math.atan2(cfg.lx - cfg.lookAtLx, cfg.lz - cfg.lookAtLz);
  group.scale.setScalar(cfg.scale ?? 0.92);

  const animatedNodes: THREE.Object3D[] = [];
  const safeAccent = cfg.accentHex.replace(/[^a-zA-Z0-9]/g, '');

  const brass = getCachedMaterial(textures, 'foundry-pillar-champagne-brass-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0xd8aa52,
      roughness: 0.24,
      metalness: 0.88,
    }),
  );
  const basalt = getCachedMaterial(textures, 'foundry-pillar-obsidian-basalt-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0x161d27,
      roughness: 0.46,
      metalness: 0.44,
    }),
  );
  const titanium = mats.brushedAluminumMat;
  const copper = getCachedMaterial(textures, 'foundry-pillar-copper-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0xc67844,
      roughness: 0.30,
      metalness: 0.86,
    }),
  );

  const accentMat = getCachedMaterial(textures, `foundry-pillar-accent-${safeAccent}-v1`, () => {
    const col = new THREE.Color(cfg.accentHex);
    return new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 0.92,
      roughness: 0.22,
      metalness: 0.18,
    });
  });

  const fpMat = getCachedMaterial(textures, `foundry-pillar-fp-mat-${safeAccent}-v1`, () => {
    const { map, bumpMap } = createFingerprintScanTextures(cfg.accentHex);
    return new THREE.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 0.032,
      emissive: new THREE.Color(cfg.accentHex),
      emissiveMap: map,
      emissiveIntensity: 0.78,
      roughness: 0.24,
      metalness: 0.36,
    });
  });

  const glassMat = getCachedMaterial(textures, `foundry-pillar-glass-${safeAccent}-v1`, () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.24,
      roughness: 0.05,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  const dialMat = createBrassGaugeDialMat(textures, cfg.accentHex);

  // 1. Two-Tier Bolted Octagonal Basalt Plinth + Optical Seam + 8 Brass Gussets & 16 Hex Bolts
  const lowerCurb = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.72, 0.14, 8), basalt);
  lowerCurb.position.y = 0.07;
  lowerCurb.rotation.y = Math.PI / 8;
  lowerCurb.castShadow = true;
  lowerCurb.receiveShadow = true;

  const brassFloorTrim = new THREE.Mesh(new THREE.TorusGeometry(0.675, 0.018, 8, 8), brass);
  brassFloorTrim.rotation.x = Math.PI / 2;
  brassFloorTrim.rotation.z = Math.PI / 8;
  brassFloorTrim.position.y = 0.142;

  const accentSeam = new THREE.Mesh(new THREE.TorusGeometry(0.525, 0.015, 8, 8), accentMat);
  accentSeam.rotation.x = Math.PI / 2;
  accentSeam.rotation.z = Math.PI / 8;
  accentSeam.position.y = 0.146;

  const upperStep = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.53, 0.12, 8), basalt);
  upperStep.position.y = 0.20;
  upperStep.rotation.y = Math.PI / 8;
  upperStep.castShadow = true;

  const brassCollarBase = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.43, 0.072, 16), brass);
  brassCollarBase.position.y = 0.292;
  group.add(lowerCurb, brassFloorTrim, accentSeam, upperStep, brassCollarBase);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.13, 0.12), brass);
    gusset.position.set(Math.cos(a) * 0.395, 0.265, Math.sin(a) * 0.395);
    gusset.rotation.y = -a + Math.PI / 2;

    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.032, 6), titanium);
    bolt.position.set(Math.cos(a) * 0.57, 0.146, Math.sin(a) * 0.57);
    const outerBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.024, 6), brass);
    outerBolt.position.set(Math.cos(a + Math.PI / 8) * 0.47, 0.262, Math.sin(a + Math.PI / 8) * 0.47);
    group.add(gusset, bolt, outerBolt);
  }

  // 2. Fluted Carved Lathe Column Shaft + 8 Optical/Brass Flutes + 3 Riveted Collars + Rear Conduit
  const shaftProfile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.285, 0.0),
    new THREE.Vector2(0.240, 0.11),
    new THREE.Vector2(0.214, 0.44),
    new THREE.Vector2(0.192, 0.65),
    new THREE.Vector2(0.188, 0.74),
    new THREE.Vector2(0.001, 0.74),
  ];
  const shaft = new THREE.Mesh(new THREE.LatheGeometry(shaftProfile, 24), basalt);
  shaft.position.y = 0.325;
  shaft.castShadow = true;

  const neckCap = new THREE.Mesh(new THREE.CylinderGeometry(0.198, 0.208, 0.036, 20), brass);
  neckCap.position.y = 1.065;
  const pivotNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.175, 0.16, 18), basalt);
  pivotNeck.position.y = 1.15;
  group.add(shaft, neckCap, pivotNeck);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const isCardinalLight = i === 0 || i === 4;
    const fluteCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ca * 0.238, 0.44, sa * 0.238),
      new THREE.Vector3(ca * 0.212, 0.76, sa * 0.212),
      new THREE.Vector3(ca * 0.188, 1.05, sa * 0.188),
    ]);
    const flute = new THREE.Mesh(
      new THREE.TubeGeometry(fluteCurve, 12, 0.012, 6, false),
      isCardinalLight ? accentMat : brass,
    );
    group.add(flute);
  }

  for (const [cy, collarR] of [
    [0.52, 0.232],
    [0.78, 0.212],
    [0.97, 0.198],
  ] as Array<[number, number]>) {
    const collar = new THREE.Mesh(new THREE.TorusGeometry(collarR, 0.018, 10, 28), brass);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = cy;
    group.add(collar);
    for (let r = 0; r < 8; r++) {
      const ra = (r / 8) * Math.PI * 2;
      const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 6), titanium);
      rivet.position.set(Math.cos(ra) * (collarR + 0.016), cy, Math.sin(ra) * (collarR + 0.016));
      group.add(rivet);
    }
  }

  // Rear pressurized copper telemetry conduit + brass junction valve along back spine (-Z)
  const conduitCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.24, -0.34),
    new THREE.Vector3(0, 0.55, -0.28),
    new THREE.Vector3(0, 0.92, -0.24),
    new THREE.Vector3(0, 1.15, -0.14),
  ]);
  const rearConduit = new THREE.Mesh(new THREE.TubeGeometry(conduitCurve, 14, 0.022, 8, false), copper);
  const rearValve = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.010, 8, 14), brass);
  rearValve.position.set(0, 0.65, -0.29);
  group.add(rearConduit, rearValve);

  // 3. Machined Inclined Biometric Lectern Console + 4 S-Scroll Brass Corbels
  const cap = new THREE.Group();
  cap.position.set(0, 1.24, 0.02);
  cap.rotation.x = 0.45;
  cap.updateMatrix();

  for (const [cx, cz] of [
    [-0.24, 0.16],
    [0.24, 0.16],
    [-0.24, -0.16],
    [0.24, -0.16],
  ] as Array<[number, number]>) {
    const ang = Math.atan2(cz, cx);
    const startPt = new THREE.Vector3(Math.cos(ang) * 0.198, 0.92, Math.sin(ang) * 0.198);
    const endPt = new THREE.Vector3(cx, -0.052, cz).applyMatrix4(cap.matrix);
    const midPt = new THREE.Vector3(Math.cos(ang) * 0.28, (0.92 + endPt.y) * 0.48, Math.sin(ang) * 0.28);
    const curve = new THREE.CatmullRomCurve3([startPt, midPt, endPt]);
    const corbel = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.021, 8, false), brass);
    const pinJoint = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), brass);
    pinJoint.position.copy(endPt);
    group.add(corbel, pinJoint);
  }

  const cw = 0.90;
  const cd = 0.76;
  const underCradle = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.075, 0.32), basalt);
  underCradle.position.set(0, -0.070, 0);

  // Chamfered console deck housing + lower titanium chassis lip
  const slateBlock = new THREE.Mesh(new THREE.BoxGeometry(cw, 0.11, cd), basalt);
  slateBlock.castShadow = true;
  const chassisBelly = new THREE.Mesh(new THREE.BoxGeometry(cw - 0.08, 0.04, cd - 0.08), titanium);
  chassisBelly.position.set(0, -0.056, 0);
  cap.add(underCradle, slateBlock, chassisBelly);

  // 4-Bar Beveled Brass Perimeter Frame + Corner Hex Rosettes + Side Illuminated Heat Vents
  const railW = 0.050;
  for (const sz of [-1, 1] as const) {
    const rFB = new THREE.Mesh(new THREE.BoxGeometry(cw + 0.02, 0.038, railW), brass);
    rFB.position.set(0, 0.058, sz * (cd * 0.5 - railW * 0.4));
    cap.add(rFB);
  }
  for (const sx of [-1, 1] as const) {
    const rLR = new THREE.Mesh(new THREE.BoxGeometry(railW, 0.038, cd + 0.02), brass);
    rLR.position.set(sx * (cw * 0.5 - railW * 0.4), 0.058, 0);
    cap.add(rLR);
    for (const vz of [-0.18, -0.06, 0.06, 0.18] as const) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.026, 0.065), accentMat);
      vent.position.set(sx * (cw * 0.5 + 0.005), 0.0, vz);
      cap.add(vent);
    }
  }
  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      const ros = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.038, 0.046, 6), brass);
      ros.position.set(sx * (cw * 0.5 - 0.022), 0.060, sz * (cd * 0.5 - 0.022));
      cap.add(ros);
    }
  }

  // Front engraved nameplate bar + twin knurled adjustment knobs
  const nameBar = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.028, 0.036), brass);
  nameBar.position.set(0, 0.012, cd * 0.5 + 0.014);
  cap.add(nameBar);
  for (const kx of [-0.30, 0.30] as const) {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.028, 12), titanium);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(kx, 0.014, cd * 0.5 + 0.014);
    cap.add(knob);
  }

  // Upper Console Brow Bar with Twin Telemetry Dial Gauges
  const browTray = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.055, 0.095), basalt);
  browTray.position.set(0, 0.072, -cd * 0.5 + 0.052);
  cap.add(browTray);
  for (const gx of [-0.12, 0.12] as const) {
    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.024, 16), brass);
    bezel.position.set(gx, 0.098, -cd * 0.5 + 0.055);
    const dialFace = new THREE.Mesh(new THREE.CircleGeometry(0.034, 16), dialMat);
    dialFace.rotation.x = -Math.PI / 2;
    dialFace.position.set(gx, 0.112, -cd * 0.5 + 0.055);
    cap.add(bezel, dialFace);
  }

  // LEFT PANEL: Optical Biometric Fingerprint Scanner Well + 12 Vernier Ticks + Sapphire Dome
  const fpWellRim = new THREE.Mesh(new THREE.TorusGeometry(0.222, 0.019, 10, 32), brass);
  fpWellRim.rotation.x = Math.PI / 2;
  fpWellRim.position.set(-0.195, 0.070, 0.01);
  const fpDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.212, 0.024, 32), fpMat);
  fpDisc.position.set(-0.195, 0.066, 0.01);
  const fpHalo = new THREE.Mesh(new THREE.TorusGeometry(0.212, 0.012, 8, 32), accentMat);
  fpHalo.rotation.x = Math.PI / 2;
  fpHalo.position.set(-0.195, 0.080, 0.01);
  const fpLens = new THREE.Mesh(new THREE.CylinderGeometry(0.200, 0.200, 0.008, 32), glassMat);
  fpLens.position.set(-0.195, 0.085, 0.01);
  cap.add(fpWellRim, fpDisc, fpHalo, fpLens);

  for (let t = 0; t < 12; t++) {
    const ta = (t / 12) * Math.PI * 2;
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(t % 3 === 0 ? 0.014 : 0.009, 0.013, 0.018),
      t % 3 === 0 ? accentMat : brass,
    );
    tick.position.set(-0.195 + Math.cos(ta) * 0.252, 0.062, 0.01 + Math.sin(ta) * 0.252);
    tick.rotation.y = -ta + Math.PI / 2;
    cap.add(tick);
  }

  // RIGHT PANEL: Clean Brass-Framed Slate Pad + Extruded Geometric Hand Relief
  const handCradleRim = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.008, 0.43), brass);
  handCradleRim.position.set(0.205, 0.056, 0.022);
  const handCradlePad = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.010, 0.40), basalt);
  handCradlePad.position.set(0.205, 0.059, 0.022);
  cap.add(handCradleRim, handCradlePad);

  const handSculpt = buildGeometricExtrudedHand(textures);
  handSculpt.scale.set(0.92, 0.80, 0.92);
  handSculpt.position.set(0.205, 0.064, 0.028);
  cap.add(handSculpt);

  // Vertically feathered additive optical beam rising flush from the tilted fingerprint lens
  const beamSegs = 28;
  const beamPositions: number[] = [];
  const beamUvs: number[] = [];
  const beamIndices: number[] = [];
  const rBot = 0.195;
  const rTop = 0.058;
  const topCenter = new THREE.Vector3(0, 1.62, 0.03);
  for (let i = 0; i <= beamSegs; i++) {
    const u = i / beamSegs;
    const th = u * Math.PI * 2;
    const ct = Math.cos(th);
    const st = Math.sin(th);
    const pBot = new THREE.Vector3(-0.195 + ct * rBot, 0.086, 0.01 + st * rBot).applyMatrix4(cap.matrix);
    const pTop = new THREE.Vector3(topCenter.x + ct * rTop, topCenter.y, topCenter.z + st * rTop);
    beamPositions.push(pBot.x, pBot.y, pBot.z, pTop.x, pTop.y, pTop.z);
    beamUvs.push(u, 0, u, 1);
    if (i < beamSegs) {
      const a = i * 2;
      const b = a + 2;
      beamIndices.push(a, b, b + 1, a, b + 1, a + 1);
    }
  }
  const beamGeo = new THREE.BufferGeometry();
  beamGeo.setAttribute('position', new THREE.Float32BufferAttribute(beamPositions, 3));
  beamGeo.setAttribute('uv', new THREE.Float32BufferAttribute(beamUvs, 2));
  beamGeo.setIndex(beamIndices);
  beamGeo.computeVertexNormals();

  const beamMat = getCachedMaterial(textures, `foundry-pillar-beam-${safeAccent}-v1`, () => {
    const tex = getCachedTexture(`foundry-pillar-beam-grad-${safeAccent}-v1`, () => {
      const [c, ctx] = makeCanvas(64, 128);
      const grad = ctx.createLinearGradient(0, 0, 0, 128);
      grad.addColorStop(0.0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.20, 'rgba(255,255,255,0.45)');
      grad.addColorStop(0.65, 'rgba(255,255,255,0.85)');
      grad.addColorStop(0.92, 'rgba(255,255,255,0.28)');
      grad.addColorStop(1.0, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 128);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    });
    return new THREE.MeshBasicMaterial({
      map: tex,
      color: cfg.accentHex,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  });
  const beamCone = new THREE.Mesh(beamGeo, beamMat);
  group.add(cap, beamCone);

  // 4. 3-Axis Kinetic Astrolabe Crystal Verification Beacon hovering above lectern
  const beacon = new THREE.Group();
  beacon.position.set(0, 1.74, 0.03);
  beacon.userData.noMerge = true;
  beacon.userData.noSpin = true;

  const heartMat = getCachedMaterial(textures, `foundry-pillar-heart-${safeAccent}-v1`, () => {
    const hot = new THREE.Color(cfg.accentHex).lerp(new THREE.Color(0xffffff), 0.56);
    return new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: hot,
      emissiveIntensity: 2.8,
      roughness: 0.08,
      metalness: 0.0,
    });
  });
  const shellMat = getCachedMaterial(textures, `foundry-pillar-shell-${safeAccent}-v1`, () => {
    const tint = new THREE.Color(cfg.accentHex).lerp(new THREE.Color(0xffffff), 0.34);
    return new THREE.MeshPhysicalMaterial({
      color: tint,
      emissive: new THREE.Color(cfg.accentHex),
      emissiveIntensity: 1.45,
      roughness: 0.05,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      flatShading: true,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    });
  });

  const crystalCore = new THREE.Group();
  const cHeart = new THREE.Mesh(new THREE.OctahedronGeometry(0.062, 0), heartMat);
  cHeart.scale.set(0.85, 1.45, 0.85);
  const cShell = new THREE.Mesh(new THREE.OctahedronGeometry(0.112, 0), shellMat);
  cShell.scale.set(0.85, 1.45, 0.85);
  cShell.renderOrder = 2;
  crystalCore.add(cHeart, cShell);
  beacon.add(crystalCore);

  // Virtual beacon light anchor
  const anchor = new THREE.Object3D();
  anchor.userData.noMerge = true;
  anchor.userData.nonCollidable = true;
  anchor.userData.virtualBeaconLight = {
    color: new THREE.Color(cfg.accentHex).getHex(),
    distance: 6.5,
    decay: 1.55,
    intensityScale: 0.92,
    warmFlicker: false,
    flickerAmp: 0.025,
    interiorSanctum: true,
  };
  beacon.add(anchor);

  const outerGimbal = new THREE.Group();
  outerGimbal.rotation.set(0.55, 0.2, 0.25);
  outerGimbal.add(new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.011, 10, 36), brass));
  for (let k = 0; k < 4; k++) {
    const ka = (k * Math.PI) / 2;
    const trunnion = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 10), brass);
    trunnion.position.set(Math.cos(ka) * 0.245, Math.sin(ka) * 0.245, 0);
    outerGimbal.add(trunnion);
  }

  const innerGimbal = new THREE.Group();
  innerGimbal.rotation.set(-0.68, 0.4, -0.3);
  innerGimbal.add(new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.009, 10, 32), accentMat));
  for (let k = 0; k < 2; k++) {
    const ka = k * Math.PI + Math.PI / 2;
    const node = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 10), brass);
    node.position.set(Math.cos(ka) * 0.175, Math.sin(ka) * 0.175, 0);
    innerGimbal.add(node);
  }

  beacon.add(outerGimbal, innerGimbal);
  beacon.userData.onEnvironmentUpdate = (env: { elapsed: number }) => {
    const t = env.elapsed || 0;
    beacon.position.y = 1.72 + Math.sin(t * 2.1 + cfg.lx * 0.3) * 0.032;
    crystalCore.rotation.y = t * 1.1;
    outerGimbal.rotation.z = t * 0.78;
    outerGimbal.rotation.y = t * 0.42;
    innerGimbal.rotation.z = -t * 1.05;
    innerGimbal.rotation.x = -0.68 + Math.sin(t * 0.9) * 0.22;
  };
  animatedNodes.push(beacon);

  // Invisible Layer 2 interactive hit target
  const hitTarget = new THREE.Mesh(
    new THREE.CylinderGeometry(0.86, 0.92, 2.5, 10),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitTarget.position.y = 1.15;
  hitTarget.layers.set(2);
  hitTarget.userData.noMerge = true;
  hitTarget.userData.nonCollidable = true;
  hitTarget.userData[cfg.inspectKeyName ?? 'projectInspectId'] = cfg.id;

  group.add(beacon, hitTarget);
  return { group, animatedNodes, hitTarget };
}
