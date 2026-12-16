import * as THREE from 'three';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { makeHeadlessSafeCanvas as makeCanvas } from './canvasCraft';
import { ProceduralTextureSet } from './proceduralTextures';

export interface LimenMaterialBundle {
  basalt: THREE.MeshStandardMaterial;
  titanium: THREE.MeshStandardMaterial;
  gunmetal: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  obsidianGlass: THREE.MeshPhysicalMaterial;
  emeraldGlass: THREE.MeshPhysicalMaterial;
  amberGlass: THREE.MeshPhysicalMaterial;
  gaugeDialMat: THREE.MeshStandardMaterial;
}

export interface LimenBuildOptions {
  textures: ProceduralTextureSet;
  bundle: LimenMaterialBundle;
  accentMat: THREE.MeshStandardMaterial;
  emeraldAlloy: THREE.MeshStandardMaterial;
  amberAccentMat: THREE.MeshStandardMaterial;
  stageZ: number;
  faceDir: number;
  makeChamferedSlab: (
    halfW: number,
    halfD: number,
    chamfer: number,
    height: number,
    bevel?: number,
  ) => THREE.BufferGeometry;
  buildGear: (
    radius: number,
    rimWidth: number,
    thickness: number,
    toothCount: number,
    spokeCount: number,
    wheelMat: THREE.Material,
    hubMat: THREE.Material,
  ) => THREE.Group;
  addAnimatedGroup: (
    node: THREE.Object3D,
    onUpdate: (env: { elapsed: number }) => void,
  ) => void;
}

const UP_AXIS = new THREE.Vector3(0, 1, 0);
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vDir = new THREE.Vector3();
const _vMid = new THREE.Vector3();
const _quat = new THREE.Quaternion();

/**
 * Helper to span a straight cylindrical strut/beam precisely between two 3D points.
 */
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

/**
 * Procedural high-resolution Threshold Calibration Dial (`PASS` emerald / `ABSTAIN` amber).
 */
function getLimenThresholdDialMat(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  const dialTex = getCachedTexture('foundry-limen-threshold-dial-v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    const cx = 256;
    const cy = 256;

    // Deep obsidian face with subtle radial vignette
    const bg = ctx.createRadialGradient(cx, cy, 24, cx, cy, 250);
    bg.addColorStop(0, '#0a1f1c');
    bg.addColorStop(0.65, '#051014');
    bg.addColorStop(1, '#020709');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(cx, cy, 252, 0, Math.PI * 2);
    ctx.fill();

    // Outer engraved gold astrolabe rings
    ctx.strokeStyle = 'rgba(217, 179, 108, 0.78)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 234, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(16, 185, 129, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 198, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(217, 179, 108, 0.42)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 138, 0, Math.PI * 2);
    ctx.stroke();

    // PASS arc (left-upper emerald zone) & ABSTAIN arc (right-upper amber zone)
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(cx, cy, 174, Math.PI * 0.80, Math.PI * 1.47);
    ctx.stroke();

    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(cx, cy, 174, Math.PI * 1.53, Math.PI * 2.20);
    ctx.stroke();

    // 48 precision vernier tick marks
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const major = i % 4 === 0;
      const r0 = major ? 202 : 214;
      const r1 = 228;
      ctx.strokeStyle = major ? '#f3d9a4' : 'rgba(148, 163, 184, 0.55)';
      ctx.lineWidth = major ? 3.5 : 1.8;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }

    // Subtle geometric crosshair reticle
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.28)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 125, cy);
    ctx.lineTo(cx + 125, cy);
    ctx.moveTo(cx, cy - 125);
    ctx.lineTo(cx, cy + 125);
    ctx.stroke();

    // Diamond emblem center
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 36);
    ctx.lineTo(cx + 28, cy);
    ctx.lineTo(cx, cy + 36);
    ctx.lineTo(cx - 28, cy);
    ctx.closePath();
    ctx.stroke();

    // Crisp typography
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 28px "JetBrains Mono", monospace';
    ctx.fillStyle = '#e2f9f0';
    ctx.fillText('LIMEN', cx, cy - 68);

    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillStyle = '#34d399';
    ctx.fillText('PASS', cx - 104, cy + 106);

    ctx.fillStyle = '#fbbf24';
    ctx.fillText('ABSTAIN', cx + 98, cy + 106);

    ctx.font = '600 16px "JetBrains Mono", monospace';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('SYS-1 · 0-DEP', cx, cy + 68);

    // Zero-threshold top marker triangle
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 190);
    ctx.lineTo(cx - 10, cy - 208);
    ctx.lineTo(cx + 10, cy - 208);
    ctx.closePath();
    ctx.fill();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  });

  return getCachedMaterial(textures, 'foundry-limen-threshold-dial-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      map: dialTex,
      emissiveMap: dialTex,
      emissive: 0x6ee7b7,
      emissiveIntensity: 0.42,
      roughness: 0.22,
      metalness: 0.32,
    }),
  );
}

/**
 * Procedural circuit-etched policy plate for shutter carriages and pedestal front.
 */
function getLimenPolicyPlateMat(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  const tex = getCachedTexture('foundry-limen-policy-plate-v1', () => {
    const [c, ctx] = makeCanvas(256, 512);
    ctx.fillStyle = '#071315';
    ctx.fillRect(0, 0, 256, 512);

    ctx.strokeStyle = 'rgba(217, 179, 108, 0.72)';
    ctx.lineWidth = 5;
    ctx.strokeRect(12, 12, 232, 488);

    ctx.strokeStyle = 'rgba(16, 185, 129, 0.52)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 6; i++) {
      const y = 58 + i * 72;
      ctx.beginPath();
      ctx.moveTo(30, y);
      ctx.lineTo(94, y);
      ctx.lineTo(116, y - 16);
      ctx.lineTo(224, y - 16);
      ctx.stroke();

      ctx.fillStyle = i % 2 === 0 ? '#10b981' : '#f59e0b';
      ctx.beginPath();
      ctx.arc(34, y, 5, 0, Math.PI * 2);
      ctx.arc(222, y - 16, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center diamond glyph
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(128, 198);
    ctx.lineTo(176, 256);
    ctx.lineTo(128, 314);
    ctx.lineTo(80, 256);
    ctx.closePath();
    ctx.stroke();

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, 'foundry-limen-policy-plate-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0x34d399,
      emissiveIntensity: 0.34,
      roughness: 0.28,
      metalness: 0.45,
    }),
  );
}

/**
 * Translucent scanline curtain texture for the sweeping spectrometer beam.
 */
function getLimenScanCurtainMat(textures: ProceduralTextureSet): THREE.MeshBasicMaterial {
  const tex = getCachedTexture('foundry-limen-scan-curtain-v1', () => {
    const [c, ctx] = makeCanvas(256, 64);
    const vGrad = ctx.createLinearGradient(0, 0, 0, 64);
    vGrad.addColorStop(0.0, 'rgba(16, 185, 129, 0.0)');
    vGrad.addColorStop(0.32, 'rgba(16, 185, 129, 0.26)');
    vGrad.addColorStop(0.50, 'rgba(167, 243, 208, 0.72)');
    vGrad.addColorStop(0.68, 'rgba(16, 185, 129, 0.26)');
    vGrad.addColorStop(1.0, 'rgba(16, 185, 129, 0.0)');
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, 256, 64);

    // Delicate vertical interferometer interference lines
    for (let x = 0; x < 256; x += 8) {
      ctx.fillStyle = x % 24 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(52,211,153,0.14)';
      ctx.fillRect(x, 8, 2, 48);
    }

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, 'foundry-limen-scan-curtain-mat-v1', () =>
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
}

/**
 * Shared reusable parabolic copper collector dish geometry created via LatheGeometry.
 */
function buildParabolicDishGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  // Inner concave parabolic surface (tip -> rim)
  const rMax = 0.34;
  const depth = 0.14;
  const steps = 12;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const r = 0.04 + u * (rMax - 0.04);
    const y = u * u * depth;
    pts.push(new THREE.Vector2(r, y));
  }
  // Thickened stepped lip rim
  pts.push(new THREE.Vector2(rMax + 0.025, depth + 0.012));
  pts.push(new THREE.Vector2(rMax + 0.025, depth - 0.018));
  // Outer convex shell back to rear hub
  for (let i = steps; i >= 0; i--) {
    const u = i / steps;
    const r = 0.06 + u * (rMax - 0.06);
    const y = u * u * depth - 0.036;
    pts.push(new THREE.Vector2(r, y));
  }
  const geo = new THREE.LatheGeometry(pts, 28);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Shared precision 12-edge brass octahedral wireframe cage with corner vertex nodes.
 */
function buildOctahedronFrameCage(
  radius: number,
  strutRadius: number,
  nodeRadius: number,
  frameMat: THREE.Material,
  nodeMat: THREE.Material,
): THREE.Group {
  const cage = new THREE.Group();
  const verts = [
    new THREE.Vector3(radius, 0, 0),
    new THREE.Vector3(-radius, 0, 0),
    new THREE.Vector3(0, radius, 0),
    new THREE.Vector3(0, -radius, 0),
    new THREE.Vector3(0, 0, radius),
    new THREE.Vector3(0, 0, -radius),
  ];
  const edges: Array<[number, number]> = [
    [0, 2], [0, 3], [0, 4], [0, 5],
    [1, 2], [1, 3], [1, 4], [1, 5],
    [2, 4], [4, 3], [3, 5], [5, 2],
  ];
  for (const [i, j] of edges) {
    cage.add(makeStrutBetween(verts[i], verts[j], strutRadius, strutRadius, 6, frameMat));
  }
  const nodeGeo = new THREE.SphereGeometry(nodeRadius, 10, 8);
  for (const v of verts) {
    const node = new THREE.Mesh(nodeGeo, nodeMat);
    node.position.copy(v);
    cage.add(node);
  }
  return cage;
}

/**
 * Builds the ultra-detailed Limen Threshold Gate & Bifurcated Signal Pendulum monument.
 * Grounded flush at y = 0 inside the returned group placed at the stage dais top (y = 0.49).
 */
export function buildLimenMonument(court: THREE.Group, opts: LimenBuildOptions): void {
  const {
    textures,
    bundle: b,
    accentMat,
    emeraldAlloy,
    amberAccentMat,
    stageZ,
    faceDir,
    makeChamferedSlab,
    buildGear,
    addAnimatedGroup,
  } = opts;

  const dialMat = getLimenThresholdDialMat(textures);
  const policyPlateMat = getLimenPolicyPlateMat(textures);
  const scanCurtainMat = getLimenScanCurtainMat(textures);

  const g = new THREE.Group();
  g.position.set(0, 0.49, stageZ);
  g.rotation.y = faceDir > 0 ? 0 : Math.PI;

  const coreCenterY = 2.38;
  const shutterCarriages: Array<{
    group: THREE.Group;
    vanes: THREE.Group[];
    jaws: THREE.Group;
    sx: number;
  }> = [];
  const dataPacketRefs: Array<{
    mesh: THREE.Mesh;
    points: THREE.Vector3[];
    speed: number;
    phase: number;
  }> = [];
  const pinionGears: THREE.Group[] = [];

  // Shared dish geometry (reused left & right)
  const dishGeo = buildParabolicDishGeometry();

  // Sample curve helper for clean point matching
  const sampleAtY = (curve: THREE.CatmullRomCurve3, targetY: number): THREE.Vector3 => {
    let best = curve.getPointAt(0);
    let bestDiff = Math.abs(best.y - targetY);
    for (let i = 1; i <= 80; i++) {
      const p = curve.getPointAt(i / 80);
      const d = Math.abs(p.y - targetY);
      if (d < bestDiff) {
        bestDiff = d;
        best = p;
      }
    }
    return best;
  };

  let tieBeamLeftAnchor = new THREE.Vector3(-0.72, 3.48, 0);
  let tieBeamRightAnchor = new THREE.Vector3(0.72, 3.48, 0);

  // =========================================================================
  // 1. TWIN 3-CHORD TRUSS-WEBBED GOTHIC-PARABOLIC ARCH PYLONS + BUTTRESSES
  // =========================================================================
  for (const sx of [-1, 1] as const) {
    const outerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 1.78, 0.06, 0.0),
      new THREE.Vector3(sx * 1.72, 1.48, 0.0),
      new THREE.Vector3(sx * 1.44, 2.74, 0.0),
      new THREE.Vector3(sx * 0.89, 3.80, 0.0),
      new THREE.Vector3(sx * 0.24, 4.44, 0.0),
    ]);
    const innerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 1.48, 0.14, 0.0),
      new THREE.Vector3(sx * 1.42, 1.42, 0.0),
      new THREE.Vector3(sx * 1.18, 2.58, 0.0),
      new THREE.Vector3(sx * 0.69, 3.55, 0.0),
      new THREE.Vector3(sx * 0.20, 4.18, 0.0),
    ]);
    const rearCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 1.72, 0.06, -0.34),
      new THREE.Vector3(sx * 1.64, 1.46, -0.34),
      new THREE.Vector3(sx * 1.38, 2.68, -0.34),
      new THREE.Vector3(sx * 0.84, 3.74, -0.34),
      new THREE.Vector3(sx * 0.22, 4.38, -0.26),
    ]);
    const opticalBusCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 1.40, 0.24, 0.05),
      new THREE.Vector3(sx * 1.34, 1.40, 0.05),
      new THREE.Vector3(sx * 1.11, 2.54, 0.05),
      new THREE.Vector3(sx * 0.63, 3.48, 0.05),
      new THREE.Vector3(sx * 0.18, 4.12, 0.04),
    ]);

    if (sx < 0) tieBeamLeftAnchor = sampleAtY(innerCurve, 3.48);
    else tieBeamRightAnchor = sampleAtY(innerCurve, 3.48);

    const outerRib = new THREE.Mesh(
      new THREE.TubeGeometry(outerCurve, 34, 0.105, 14, false),
      b.titanium,
    );
    outerRib.castShadow = true;
    const innerRail = new THREE.Mesh(
      new THREE.TubeGeometry(innerCurve, 30, 0.056, 10, false),
      emeraldAlloy,
    );
    innerRail.castShadow = true;
    const rearSpine = new THREE.Mesh(
      new THREE.TubeGeometry(rearCurve, 28, 0.052, 10, false),
      b.gunmetal,
    );
    rearSpine.castShadow = true;
    const busFiber = new THREE.Mesh(
      new THREE.TubeGeometry(opticalBusCurve, 28, 0.017, 6, false),
      sx < 0 ? accentMat : amberAccentMat,
    );
    g.add(outerRib, innerRail, rearSpine, busFiber);

    // 11 Tangent-Aligned Brass Rib Collars + Warren-Truss Webbing + Optical Nodes
    const stations = 11;
    let prevOuter: THREE.Vector3 | null = null;
    let prevInner: THREE.Vector3 | null = null;
    let prevRear: THREE.Vector3 | null = null;

    for (let i = 0; i < stations; i++) {
      const t = 0.06 + (i / (stations - 1)) * 0.88;
      const pOut = outerCurve.getPointAt(t);
      const pIn = innerCurve.getPointAt(t);
      const pRear = rearCurve.getPointAt(t);
      const tan = outerCurve.getTangentAt(t).normalize();

      // Tangent-aligned brass collar around primary rib (perfectly flush with slope!)
      _quat.setFromUnitVectors(UP_AXIS, tan);
      const outerCollar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.132, 0.132, 0.078, 14),
        i % 2 === 0 ? b.brass : b.gunmetal,
      );
      outerCollar.position.copy(pOut);
      outerCollar.quaternion.copy(_quat);
      g.add(outerCollar);

      const collarRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.136, 0.014, 6, 16),
        b.copper,
      );
      collarRing.position.copy(pOut);
      collarRing.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan);
      g.add(collarRing);

      // Inner rail collar + subtle glowing fiber node
      const inTan = innerCurve.getTangentAt(t).normalize();
      const inCollar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.072, 0.072, 0.056, 10),
        b.brass,
      );
      inCollar.position.copy(pIn);
      inCollar.quaternion.setFromUnitVectors(UP_AXIS, inTan);
      g.add(inCollar);

      const nodePip = new THREE.Mesh(
        new THREE.SphereGeometry(0.024, 8, 8),
        sx < 0 ? accentMat : amberAccentMat,
      );
      nodePip.position.copy(opticalBusCurve.getPointAt(t));
      g.add(nodePip);

      // Radial tie struts uniting all 3 chords into a rigid space-frame
      g.add(makeStrutBetween(pOut, pIn, 0.022, 0.022, 6, b.brass));
      g.add(makeStrutBetween(pOut, pRear, 0.022, 0.022, 6, b.copper));
      g.add(makeStrutBetween(pIn, pRear, 0.018, 0.018, 6, b.gunmetal));

      // Diagonal Warren truss diagonals between adjacent stations
      if (prevOuter && prevInner && prevRear) {
        if (i % 2 === 1) {
          g.add(makeStrutBetween(prevOuter, pIn, 0.016, 0.016, 6, b.copper));
          g.add(makeStrutBetween(prevOuter, pRear, 0.015, 0.015, 6, b.brass));
        } else {
          g.add(makeStrutBetween(prevInner, pOut, 0.016, 0.016, 6, b.brass));
          g.add(makeStrutBetween(prevRear, pOut, 0.015, 0.015, 6, b.titanium));
        }
      }

      prevOuter = pOut;
      prevInner = pIn;
      prevRear = pRear;
    }

    // Stepped Chamfered Octagonal Footing Plinths (flush at y = 0)
    const footX = sx * 1.65;
    const footZ = -0.15;
    const plinthBase = new THREE.Mesh(makeChamferedSlab(0.42, 0.46, 0.14, 0.15, 0.022), b.gunmetal);
    plinthBase.position.set(footX, 0, footZ);
    plinthBase.castShadow = true;
    plinthBase.receiveShadow = true;

    const plinthMid = new THREE.Mesh(makeChamferedSlab(0.35, 0.39, 0.11, 0.075, 0.014), emeraldAlloy);
    plinthMid.position.set(footX, 0.15, footZ);

    const plinthCap = new THREE.Mesh(makeChamferedSlab(0.30, 0.33, 0.09, 0.075, 0.014), b.brass);
    plinthCap.position.set(footX, 0.225, footZ);

    g.add(plinthBase, plinthMid, plinthCap);

    // 8 Hex Anchor Bolts around brass base flange
    for (let bi = 0; bi < 8; bi++) {
      const ba = (bi / 8) * Math.PI * 2 + Math.PI / 8;
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.06, 6), b.titanium);
      bolt.position.set(footX + Math.cos(ba) * 0.33, 0.175, footZ + Math.sin(ba) * 0.36);
      g.add(bolt);
    }

    // Machined cylindrical socket cuffs embracing outer, inner, and rear chords at base
    const outCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.185, 0.22, 14), b.brass);
    outCuff.position.set(sx * 1.78, 0.26, 0);
    const inCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.115, 0.18, 12), b.copper);
    inCuff.position.set(sx * 1.48, 0.24, 0);
    const rearCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.115, 0.18, 12), b.gunmetal);
    rearCuff.position.set(sx * 1.72, 0.24, -0.34);
    g.add(outCuff, inCuff, rearCuff);

    // Rear Diagonal Flying Buttress A-Frame (anchors upper arch shoulder onto dais rear)
    const butFootPos = new THREE.Vector3(sx * 1.42, 0.08, -1.28);
    const butShoulder = rearCurve.getPointAt(0.54);
    const butLower = rearCurve.getPointAt(0.26);
    const buttressCurve = new THREE.CatmullRomCurve3([
      butFootPos,
      new THREE.Vector3(sx * 1.42, 1.38, -0.96),
      butShoulder,
    ]);
    const buttressSpine = new THREE.Mesh(
      new THREE.TubeGeometry(buttressCurve, 18, 0.064, 10, false),
      b.titanium,
    );
    buttressSpine.castShadow = true;
    const buttressShoe = new THREE.Mesh(makeChamferedSlab(0.22, 0.24, 0.07, 0.13, 0.018), b.gunmetal);
    buttressShoe.position.set(butFootPos.x, 0, butFootPos.z);
    const buttressBrass = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.13, 0.12, 8), b.brass);
    buttressBrass.position.set(butFootPos.x, 0.15, butFootPos.z);
    const crossWeb1 = makeStrutBetween(buttressCurve.getPointAt(0.32), butLower, 0.024, 0.024, 6, b.brass);
    const crossWeb2 = makeStrutBetween(buttressCurve.getPointAt(0.62), butLower, 0.020, 0.020, 6, b.copper);
    g.add(buttressSpine, buttressShoe, buttressBrass, crossWeb1, crossWeb2);

    // Grounded Front-Flank Hydraulic Recoil Damper bracing inner base to inner arch rail
    const dampA = new THREE.Vector3(sx * 1.12, 0.16, 0.16);
    const dampB = innerCurve.getPointAt(0.28);
    const dampMid = new THREE.Vector3().lerpVectors(dampA, dampB, 0.56);
    const dampPed = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.18, 10), b.brass);
    dampPed.position.set(dampA.x, 0.09, dampA.z);
    const barrel = makeStrutBetween(dampA, dampMid, 0.056, 0.062, 12, b.copper);
    const gland = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.074, 0.07, 6), b.brass);
    gland.position.copy(dampMid);
    _vDir.subVectors(dampB, dampA).normalize();
    gland.quaternion.setFromUnitVectors(UP_AXIS, _vDir);
    const rod = makeStrutBetween(dampMid, dampB, 0.028, 0.028, 10, b.titanium);
    g.add(dampPed, barrel, gland, rod);

    // Grounded Policy Filter & Pressure Telemetry Manifold Pod (at side front)
    const podG = new THREE.Group();
    podG.position.set(sx * 1.32, 0, 0.62);
    const podBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.29, 0.14, 8), b.gunmetal);
    podBase.position.y = 0.07;
    const podBrassRing = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.024, 8, 16), b.brass);
    podBrassRing.rotation.x = Math.PI / 2;
    podBrassRing.position.y = 0.15;
    const sightGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.145, 0.145, 0.52, 16),
      sx < 0 ? b.emeraldGlass : b.amberGlass,
    );
    sightGlass.position.y = 0.42;
    sightGlass.renderOrder = 2;
    const coreFilament = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, 0.50, 10),
      sx < 0 ? accentMat : amberAccentMat,
    );
    coreFilament.position.y = 0.42;
    // Stacked copper cooling fins around middle
    for (let fi = 0; fi < 4; fi++) {
      const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.022, 16), b.copper);
      fin.position.y = 0.24 + fi * 0.11;
      podG.add(fin);
    }
    const podCap = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.21, 0.12, 8), b.brass);
    podCap.position.y = 0.72;
    const gaugePod = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.07, 16), b.brass);
    gaugePod.rotation.x = Math.PI / 2;
    gaugePod.position.set(0, 0.58, 0.18);
    const gaugeFace = new THREE.Mesh(new THREE.CircleGeometry(0.095, 16), b.gaugeDialMat);
    gaugeFace.position.set(0, 0.58, 0.22);
    // Spoked copper needle-valve handwheel
    const valveStem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.14, 8), b.titanium);
    valveStem.rotation.z = Math.PI / 2;
    valveStem.position.set(sx * 0.21, 0.42, 0);
    const handWheel = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.012, 6, 14), b.copper);
    handWheel.rotation.y = Math.PI / 2;
    handWheel.position.set(sx * 0.28, 0.42, 0);
    for (let sp = 0; sp < 3; sp++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.13, 0.014), b.brass);
      spoke.position.set(sx * 0.28, 0.42, 0);
      spoke.rotation.x = (sp * Math.PI) / 3;
      podG.add(spoke);
    }
    podG.add(podBase, podBrassRing, sightGlass, coreFilament, podCap, gaugePod, gaugeFace, valveStem, handWheel);
    g.add(podG);

    // Capillary copper pipe feeding manifold pod cleanly into arch plinth
    const capCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 1.32, 0.72, 0.62),
      new THREE.Vector3(sx * 1.52, 0.88, 0.36),
      new THREE.Vector3(sx * 1.62, 0.54, 0.06),
    ]);
    const capPipe = new THREE.Mesh(new THREE.TubeGeometry(capCurve, 14, 0.026, 8, false), b.copper);
    g.add(capPipe);

    // =========================================================================
    // 2. ARTICULATED PARABOLIC PHASE-ARRAY OPTICAL COLLECTOR DISH (y ≈ 2.42)
    // =========================================================================
    const dishMountAnchor = outerCurve.getPointAt(0.54);
    const dishCenter = new THREE.Vector3(sx * 1.56, 2.48, 0.28);

    // Twin-arm brass gimbal yoke bolted flush onto the outer arch collar
    const yokeArmL = makeStrutBetween(
      new THREE.Vector3(dishMountAnchor.x, dishMountAnchor.y + 0.07, 0.04),
      new THREE.Vector3(dishCenter.x + sx * 0.12, dishCenter.y, dishCenter.z - 0.10),
      0.030,
      0.036,
      8,
      b.brass,
    );
    const yokeArmR = makeStrutBetween(
      new THREE.Vector3(dishMountAnchor.x, dishMountAnchor.y - 0.12, -0.02),
      new THREE.Vector3(dishCenter.x + sx * 0.12, dishCenter.y - 0.06, dishCenter.z - 0.12),
      0.030,
      0.036,
      8,
      b.brass,
    );
    const mountCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.14, 14), b.gunmetal);
    mountCuff.position.copy(dishMountAnchor);
    mountCuff.quaternion.setFromUnitVectors(UP_AXIS, outerCurve.getTangentAt(0.54).normalize());
    g.add(yokeArmL, yokeArmR, mountCuff);

    const dishGroup = new THREE.Group();
    dishGroup.position.copy(dishCenter);
    // Aim concave parabolic dish directly inward toward the central threshold prism
    const aimDir = new THREE.Vector3(0, coreCenterY, 0).sub(dishCenter).normalize();
    dishGroup.quaternion.setFromUnitVectors(UP_AXIS, aimDir);

    const dishShell = new THREE.Mesh(dishGeo, b.copper);
    dishShell.castShadow = true;
    const dishRim = new THREE.Mesh(new THREE.TorusGeometry(0.355, 0.022, 8, 28), b.brass);
    dishRim.rotation.x = Math.PI / 2;
    dishRim.position.y = 0.145;
    const rearDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.18, 12), b.gunmetal);
    rearDrum.position.y = -0.10;
    const rearRing = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.016, 6, 16), b.brass);
    rearRing.rotation.x = Math.PI / 2;
    rearRing.position.y = -0.16;
    dishGroup.add(dishShell, dishRim, rearDrum, rearRing);

    // 8 radial exterior ribs on back of parabolic dish
    for (let ri = 0; ri < 8; ri++) {
      const ra = (ri / 8) * Math.PI * 2;
      const ribA = new THREE.Vector3(Math.cos(ra) * 0.10, -0.05, Math.sin(ra) * 0.10);
      const ribB = new THREE.Vector3(Math.cos(ra) * 0.34, 0.12, Math.sin(ra) * 0.34);
      dishGroup.add(makeStrutBetween(ribA, ribB, 0.012, 0.015, 6, b.brass));
    }

    // 3-leg titanium spider tripod holding machined optical feed horn & glowing lens
    const hornPos = new THREE.Vector3(0, 0.34, 0);
    for (let si = 0; si < 3; si++) {
      const sa = (si / 3) * Math.PI * 2 + 0.35;
      const foot = new THREE.Vector3(Math.cos(sa) * 0.32, 0.13, Math.sin(sa) * 0.32);
      dishGroup.add(makeStrutBetween(foot, hornPos, 0.011, 0.013, 6, b.titanium));
    }
    const hornBody = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.072, 0.14, 12), b.titanium);
    hornBody.position.set(0, 0.30, 0);
    const hornLens = new THREE.Mesh(
      new THREE.SphereGeometry(0.046, 12, 10),
      sx < 0 ? accentMat : amberAccentMat,
    );
    hornLens.position.set(0, 0.37, 0);
    const hornCollar = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.012, 6, 14), b.brass);
    hornCollar.rotation.x = Math.PI / 2;
    hornCollar.position.set(0, 0.31, 0);
    dishGroup.add(hornBody, hornLens, hornCollar);
    g.add(dishGroup);

    // Subtle glowing laser calibration ray from collector lens to prism
    const dishWorldLens = new THREE.Vector3(0, 0.39, 0)
      .applyQuaternion(dishGroup.quaternion)
      .add(dishCenter);
    const ray = makeStrutBetween(
      dishWorldLens,
      new THREE.Vector3(sx * 0.44, coreCenterY, 0),
      0.008,
      0.008,
      6,
      sx < 0 ? accentMat : amberAccentMat,
    );
    g.add(ray);

    // =========================================================================
    // 3. VERTICAL RACK-AND-PINION LEAD-SCREWS & INTERLOCK SHUTTER CARRIAGES
    // =========================================================================
    const trackX = sx * 1.13;
    const trackTopAnchor = sampleAtY(innerCurve, 2.72);
    const trackTopY = Math.max(2.58, trackTopAnchor.y);

    // Ground trunnion pedestal + upper arch clamping bracket
    const railBase = new THREE.Mesh(makeChamferedSlab(0.16, 0.16, 0.04, 0.24, 0.015), b.gunmetal);
    railBase.position.set(trackX, 0, 0);
    const railBaseBrass = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 0.08, 10), b.brass);
    railBaseBrass.position.set(trackX, 0.26, 0);
    const railTopBlock = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.26), b.brass);
    railTopBlock.position.set(trackX, trackTopY, 0);
    const railTopBrace = makeStrutBetween(
      new THREE.Vector3(trackX, trackTopY, 0),
      trackTopAnchor,
      0.036,
      0.036,
      8,
      b.gunmetal,
    );
    g.add(railBase, railBaseBrass, railTopBlock, railTopBrace);

    // Twin titanium guide rods + central brass lead-screw
    const rodHeight = trackTopY - 0.26;
    const rodMidY = 0.26 + rodHeight * 0.5;
    for (const rz of [-0.08, 0.08]) {
      const guideRod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, rodHeight, 8),
        b.titanium,
      );
      guideRod.position.set(trackX, rodMidY, rz);
      g.add(guideRod);
    }
    const leadScrew = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, rodHeight, 10),
      b.brass,
    );
    leadScrew.position.set(trackX, rodMidY, 0);
    g.add(leadScrew);

    // Rotating toothed brass pinion gear crowning the top trunnion block
    const topPinion = buildGear(0.12, 0.016, 0.028, 12, 4, b.brass, b.copper);
    topPinion.rotation.x = Math.PI / 2;
    topPinion.position.set(trackX, trackTopY + 0.11, 0);
    topPinion.userData.noMerge = true;
    pinionGears.push(topPinion);
    g.add(topPinion);

    // Articulated sliding shutter carriage riding along the guide rods
    const carriage = new THREE.Group();
    carriage.userData.noMerge = true;
    carriage.position.set(trackX, 2.02, 0);

    const carBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.26), b.gunmetal);
    const carPlate = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.02), policyPlateMat);
    carPlate.position.set(0, 0, 0.135);
    const carPlateBack = carPlate.clone();
    carPlateBack.position.z = -0.135;
    const carTrimTop = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.042, 0.29), b.brass);
    carTrimTop.position.y = 0.16;
    const carTrimBot = carTrimTop.clone();
    carTrimBot.position.y = -0.16;
    carriage.add(carBody, carPlate, carPlateBack, carTrimTop, carTrimBot);

    // 4 brass roller bushings clamping the twin titanium rods
    for (const rz of [-0.08, 0.08]) {
      for (const ry of [-0.14, 0.14]) {
        const bush = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.06, 10), b.copper);
        bush.position.set(0, ry, rz);
        carriage.add(bush);
      }
    }

    // 3 articulated louvered policy baffle vanes per side
    const vanes: THREE.Group[] = [];
    for (let vi = -1; vi <= 1; vi++) {
      const vaneG = new THREE.Group();
      vaneG.position.set(-sx * 0.14, vi * 0.10, 0);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.032, 0.22), emeraldAlloy);
      blade.position.x = -sx * 0.08;
      const tipEdge = new THREE.Mesh(
        new THREE.BoxGeometry(0.036, 0.038, 0.23),
        sx < 0 ? accentMat : amberAccentMat,
      );
      tipEdge.position.x = -sx * 0.16;
      vaneG.add(blade, tipEdge);
      vanes.push(vaneG);
      carriage.add(vaneG);
    }

    // Inward optical collimator jaw arm holding the laser sweep rail
    const jaws = new THREE.Group();
    const jawCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.16, 12), b.brass);
    jawCollar.rotation.z = Math.PI / 2;
    jawCollar.position.set(-sx * 0.20, 0, 0);
    const jawShroud = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.20), b.titanium);
    jawShroud.position.set(-sx * 0.26, 0, 0);
    jaws.add(jawCollar, jawShroud);
    carriage.add(jaws);

    shutterCarriages.push({ group: carriage, vanes, jaws, sx });
    g.add(carriage);
  }

  // =========================================================================
  // 4. UPPER LATTICE TIE-BEAM TRUSS & DUAL-FACED THRESHOLD CALIBRATION DIAL
  // =========================================================================
  const beamY = 3.48;
  const beamSpan = Math.abs(tieBeamRightAnchor.x - tieBeamLeftAnchor.x);
  const beamHalf = beamSpan * 0.5;

  // Socket collars bolted precisely onto both inner arch rails
  for (const anchor of [tieBeamLeftAnchor, tieBeamRightAnchor]) {
    const sock = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.22), b.brass);
    sock.position.copy(anchor);
    g.add(sock);
  }

  // Twin parallel horizontal chords (upper & lower)
  const chordTop = new THREE.Mesh(new THREE.BoxGeometry(beamSpan, 0.056, 0.11), b.titanium);
  chordTop.position.set(0, beamY + 0.09, 0);
  const chordBot = new THREE.Mesh(new THREE.BoxGeometry(beamSpan, 0.056, 0.11), b.gunmetal);
  chordBot.position.set(0, beamY - 0.09, 0);
  g.add(chordTop, chordBot);

  // Truss diagonal webbing & vertical brass posts along tie-beam
  const trussSegs = 8;
  for (let i = 0; i <= trussSegs; i++) {
    const x = -beamHalf + (i / trussSegs) * beamSpan;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.18, 6), b.brass);
    post.position.set(x, beamY, 0);
    g.add(post);
    if (i < trussSegs) {
      const nextX = -beamHalf + ((i + 1) / trussSegs) * beamSpan;
      const pA = new THREE.Vector3(x, i % 2 === 0 ? beamY - 0.09 : beamY + 0.09, 0);
      const pB = new THREE.Vector3(nextX, i % 2 === 0 ? beamY + 0.09 : beamY - 0.09, 0);
      g.add(makeStrutBetween(pA, pB, 0.014, 0.014, 6, b.copper));
    }
  }

  // Knee-braces stabilizing the beam into the arch above & below
  for (const sx of [-1, 1] as const) {
    g.add(
      makeStrutBetween(
        new THREE.Vector3(sx * (beamHalf - 0.24), beamY - 0.09, 0),
        new THREE.Vector3(sx * (beamHalf + 0.20), beamY - 0.42, 0),
        0.024,
        0.024,
        6,
        b.brass,
      ),
    );
  }

  // Central Dual-Faced Threshold Calibration Dial housing
  const dialHousing = new THREE.Group();
  dialHousing.position.set(0, beamY, 0.0);
  const dialDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.18, 28), b.gunmetal);
  dialDrum.rotation.x = Math.PI / 2;
  const dialBezelF = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.028, 8, 32), b.brass);
  dialBezelF.position.z = 0.088;
  const dialBezelB = dialBezelF.clone();
  dialBezelB.position.z = -0.088;
  const dialFaceF = new THREE.Mesh(new THREE.CircleGeometry(0.32, 28), dialMat);
  dialFaceF.position.z = 0.095;
  const dialFaceB = new THREE.Mesh(new THREE.CircleGeometry(0.32, 28), dialMat);
  dialFaceB.rotation.y = Math.PI;
  dialFaceB.position.z = -0.095;

  // Live sweeping indicator needle on front & back of Threshold Dial
  const dialNeedleF = new THREE.Group();
  dialNeedleF.userData.noMerge = true;
  dialNeedleF.position.z = 0.11;
  const nBar = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.23, 0.012), amberAccentMat);
  nBar.position.y = 0.085;
  const nCap = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.028, 12), b.brass);
  nCap.rotation.x = Math.PI / 2;
  dialNeedleF.add(nBar, nCap);
  const dialNeedleB = dialNeedleF.clone();
  dialNeedleB.userData.noMerge = true;
  dialNeedleB.position.z = -0.11;
  dialNeedleB.rotation.y = Math.PI;
  dialHousing.add(dialDrum, dialBezelF, dialBezelB, dialFaceF, dialFaceB, dialNeedleF, dialNeedleB);
  g.add(dialHousing);

  // Flanking counterweight plumb bobs hanging gracefully from tie beam
  const plumbBobs: THREE.Group[] = [];
  for (const sx of [-1, 1] as const) {
    const plumbG = new THREE.Group();
    plumbG.userData.noMerge = true;
    plumbG.position.set(sx * 0.50, beamY - 0.10, 0);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.42, 6), b.titanium);
    stem.position.y = -0.21;
    const bob = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), b.brass);
    bob.scale.y = 1.45;
    bob.position.y = -0.44;
    const bobRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.062, 0.010, 6, 14),
      sx < 0 ? accentMat : amberAccentMat,
    );
    bobRing.rotation.x = Math.PI / 2;
    bobRing.position.y = -0.44;
    plumbG.add(stem, bob, bobRing);
    plumbBobs.push(plumbG);
    g.add(plumbG);
  }

  // =========================================================================
  // 5. ORNATE KEYSTONE SANCTUARY CROWN & HERITAGE-PRECISION FINIAL SPIRE
  // =========================================================================
  const keyY = 4.44;
  const keyHousing = new THREE.Mesh(
    makeChamferedSlab(0.32, 0.28, 0.09, 0.34, 0.022),
    b.gunmetal,
  );
  keyHousing.position.set(0, keyY - 0.17, -0.06);
  const keyBrassCapTop = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, 0.12, 8), b.brass);
  keyBrassCapTop.position.set(0, keyY + 0.22, -0.04);
  const keyBrassCapBot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.18, 0.14, 8), b.copper);
  keyBrassCapBot.position.set(0, keyY - 0.24, -0.04);
  g.add(keyHousing, keyBrassCapTop, keyBrassCapBot);

  // Double counter-rotating astrolabe halo rings behind keystone
  const haloOuter = new THREE.Group();
  haloOuter.userData.noMerge = true;
  haloOuter.position.set(0, keyY, -0.02);
  const haloBrassRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.026, 8, 36), b.brass);
  haloOuter.add(haloBrassRing);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(i % 6 === 0 ? 0.04 : 0.02, i % 6 === 0 ? 0.12 : 0.06, 0.025),
      i % 6 === 0 ? b.copper : b.titanium,
    );
    tick.position.set(Math.cos(a) * 0.59, Math.sin(a) * 0.59, 0);
    tick.rotation.z = a - Math.PI / 2;
    haloOuter.add(tick);
  }

  const haloInner = new THREE.Group();
  haloInner.userData.noMerge = true;
  haloInner.position.set(0, keyY, 0.04);
  const haloEmeraldRing = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.020, 8, 32), emeraldAlloy);
  haloInner.add(haloEmeraldRing);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), accentMat);
    gem.position.set(Math.cos(a) * 0.41, Math.sin(a) * 0.41, 0);
    haloInner.add(gem);
  }

  const keyCoreGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), accentMat);
  keyCoreGem.userData.noMerge = true;
  keyCoreGem.position.set(0, keyY, 0.16);
  const keyCoreShell = new THREE.Mesh(new THREE.OctahedronGeometry(0.30, 0), b.emeraldGlass);
  keyCoreShell.userData.noMerge = true;
  keyCoreShell.position.set(0, keyY, 0.16);
  keyCoreShell.renderOrder = 3;
  g.add(haloOuter, haloInner, keyCoreGem, keyCoreShell);

  // Crowning Architectural Pagoda-Precision Finial Spire (y = 4.72 -> 5.56)
  const spireTier1 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.12, 8), b.copper);
  spireTier1.position.set(0, keyY + 0.34, -0.04);
  const spireNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.11, 0.18, 10), b.brass);
  spireNeck.position.set(0, keyY + 0.48, -0.04);
  const spireBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), accentMat);
  spireBeacon.position.set(0, keyY + 0.62, -0.04);
  const spireCage = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.012, 6, 16), b.brass);
  spireCage.position.set(0, keyY + 0.62, -0.04);
  const spireNeedle = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.036, 0.44, 8), b.titanium);
  spireNeedle.position.set(0, keyY + 0.90, -0.04);
  const spireTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), accentMat);
  spireTip.position.set(0, keyY + 1.12, -0.04);
  g.add(spireTier1, spireNeck, spireBeacon, spireCage, spireNeedle, spireTip);

  // =========================================================================
  // 6. CENTRAL Y-JUNCTION BIFURCATION PEDESTAL, CONDUITS & DATA PACKETS
  // =========================================================================
  const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.68, 0.24, 8), b.gunmetal);
  pedBase.position.y = 0.12;
  pedBase.castShadow = true;
  pedBase.receiveShadow = true;
  const pedBrass = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.54, 0.10, 8), b.brass);
  pedBrass.position.y = 0.29;
  const pedBody = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.46, 0.72, 8), b.basalt);
  pedBody.position.y = 0.70;
  pedBody.castShadow = true;
  const pedCollar = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.034, 8, 24), b.brass);
  pedCollar.rotation.x = Math.PI / 2;
  pedCollar.position.y = 1.07;
  // Front Y-valve sight glass dome peeking right above the console brow
  const yValveGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.34, 16), b.emeraldGlass);
  yValveGlass.position.y = 1.26;
  yValveGlass.renderOrder = 2;
  const yValveCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), accentMat);
  yValveCore.userData.noMerge = true;
  yValveCore.position.y = 1.26;
  const yValveCap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.09, 12), b.brass);
  yValveCap.position.y = 1.47;
  g.add(pedBase, pedBrass, pedBody, pedCollar, yValveGlass, yValveCore, yValveCap);

  // Cantilevered brass swan-neck yoke rising from pedCollar to support the arc scale & signal pendulum clear of gimbal rings
  const yokeLeft = makeStrutBetween(
    new THREE.Vector3(-0.26, 1.07, 0.28),
    new THREE.Vector3(-0.18, 1.62, 0.34),
    0.022,
    0.028,
    8,
    b.brass,
  );
  const yokeRight = makeStrutBetween(
    new THREE.Vector3(0.26, 1.07, 0.28),
    new THREE.Vector3(0.18, 1.62, 0.34),
    0.022,
    0.028,
    8,
    b.brass,
  );
  const yokeCross = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.056, 0.09), b.gunmetal);
  yokeCross.position.set(0, 1.62, 0.34);
  const pivotBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.09, 12), b.brass);
  pivotBoss.rotation.x = Math.PI / 2;
  pivotBoss.position.set(0, 1.62, 0.35);
  g.add(yokeLeft, yokeRight, yokeCross, pivotBoss);

  // Calibrated arc scale plate bolted to the yoke legs + swinging Signal Pendulum (clearly visible above console!)
  const arcScale = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.018, 6, 22, Math.PI * 0.62),
    b.brass,
  );
  arcScale.position.set(0, 1.62, 0.34);
  arcScale.rotation.z = Math.PI * 1.19;
  g.add(arcScale);
  for (const sx of [-1, 1] as const) {
    const aEnd = sx < 0 ? Math.PI * 1.19 : Math.PI * 1.81;
    const scaleTip = new THREE.Vector3(Math.cos(aEnd) * 0.42, 1.62 + Math.sin(aEnd) * 0.42, 0.34);
    g.add(makeStrutBetween(new THREE.Vector3(sx * 0.24, 1.24, 0.30), scaleTip, 0.014, 0.016, 6, b.copper));
  }
  for (let ti = 0; ti <= 6; ti++) {
    const ta = Math.PI * 1.19 + (ti / 6) * Math.PI * 0.62;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.062, 0.018), ti === 3 ? accentMat : b.copper);
    tick.position.set(Math.cos(ta) * 0.42, 1.62 + Math.sin(ta) * 0.42, 0.36);
    tick.rotation.z = ta - Math.PI / 2;
    g.add(tick);
  }

  const pendulumPivot = new THREE.Group();
  pendulumPivot.userData.noMerge = true;
  pendulumPivot.position.set(0, 1.62, 0.36);
  const pendArm = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.40, 6), b.titanium);
  pendArm.position.y = -0.20;
  const pendBob = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.044, 16), b.brass);
  pendBob.rotation.x = Math.PI / 2;
  pendBob.position.y = -0.40;
  const pendGem = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 8), accentMat);
  pendGem.position.set(0, -0.40, 0.02);
  pendulumPivot.add(pendArm, pendBob, pendGem);
  g.add(pendulumPivot);

  // Bifurcated Optical Conduits: Left = PASS (Emerald), Right = ABSTAIN (Amber/Copper)
  for (const sx of [-1, 1] as const) {
    const isPass = sx < 0;
    const conduitGlass = isPass ? b.emeraldGlass : b.amberGlass;
    const conduitCoreMat = isPass ? accentMat : amberAccentMat;

    // Upper sweeping branch from Y-valve crown out to inner arch shoulder / filter tower
    const branchFront = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.20, 1.32, 0.08),
      new THREE.Vector3(sx * 0.72, 1.38, 0.22),
      new THREE.Vector3(sx * 1.16, 1.08, 0.44),
      new THREE.Vector3(sx * 1.32, 0.72, 0.62),
    ]);
    const branchOuter = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.28, 1.24, -0.06),
      new THREE.Vector3(sx * 0.86, 1.56, -0.04),
      new THREE.Vector3(sx * 1.28, 1.18, -0.04),
      new THREE.Vector3(sx * 1.48, 0.28, 0.0),
    ]);

    for (const curve of [branchFront, branchOuter]) {
      const glassTube = new THREE.Mesh(new THREE.TubeGeometry(curve, 22, 0.046, 10, false), conduitGlass);
      glassTube.renderOrder = 2;
      const innerWire = new THREE.Mesh(new THREE.TubeGeometry(curve, 22, 0.015, 6, false), conduitCoreMat);
      g.add(glassTube, innerWire);

      // Decorative brass flange rings along conduit
      for (const ft of [0.22, 0.52, 0.80]) {
        const fp = curve.getPointAt(ft);
        const ftan = curve.getTangentAt(ft).normalize();
        const flange = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.011, 6, 12), b.brass);
        flange.position.copy(fp);
        flange.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), ftan);
        g.add(flange);
      }

      // Animated data-packet beads traveling along each bifurcation path
      const sampled = curve.getPoints(40);
      for (let pi = 0; pi < 2; pi++) {
        const packet = new THREE.Mesh(new THREE.OctahedronGeometry(0.058, 0), conduitCoreMat);
        packet.userData.noMerge = true;
        packet.position.copy(sampled[0]);
        g.add(packet);
        dataPacketRefs.push({
          mesh: packet,
          points: sampled,
          speed: isPass ? 0.34 : 0.24,
          phase: pi * 0.5 + (isPass ? 0 : 0.25),
        });
      }
    }
  }

  // =========================================================================
  // 7. HERO CENTERPIECE: MULTI-LAYER PRISM INTERFEROMETER & GIMBAL RINGS
  // =========================================================================
  const animG = new THREE.Group();
  const coreG = new THREE.Group();
  coreG.position.set(0, coreCenterY, 0);

  // Inner radiant emerald heart + glass octahedron + machined brass edge wireframe cage
  const prismCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), accentMat);
  const prismShell = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), b.emeraldGlass);
  prismShell.renderOrder = 3;
  const brassCage = buildOctahedronFrameCage(0.42, 0.014, 0.028, b.brass, b.copper);

  // Outer hollow 3-axis intersecting geometric diamond frame
  const outerPolyCage = new THREE.Group();
  for (const [rx, ry, rz] of [
    [0, 0, 0],
    [Math.PI / 2, 0, 0],
    [0, Math.PI / 2, 0],
  ] as Array<[number, number, number]>) {
    const diamond = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.014, 6, 4), b.titanium);
    diamond.rotation.set(rx, ry, rz);
    outerPolyCage.add(diamond);
  }
  coreG.add(prismCore, prismShell, brassCage, outerPolyCage);

  // Triple concentric astrolabe gimbal rings (generous clearance from sweeping jaws!)
  const outerGimbal = new THREE.Group();
  const ogRing = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.024, 10, 44), b.brass);
  outerGimbal.add(ogRing);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const isMajor = i % 9 === 0;
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(isMajor ? 0.040 : 0.016, isMajor ? 0.082 : 0.040, 0.022),
      isMajor ? b.copper : b.titanium,
    );
    tick.position.set(Math.cos(a) * 0.78, Math.sin(a) * 0.78, 0);
    tick.rotation.z = a - Math.PI / 2;
    outerGimbal.add(tick);
  }
  // 2 glowing partial telemetry arcs mounted around outer gimbal rim
  for (let ai = 0; ai < 2; ai++) {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(0.75, 0.013, 6, 18, Math.PI * 0.36),
      ai === 0 ? accentMat : amberAccentMat,
    );
    arc.position.z = 0.024;
    arc.rotation.z = ai * Math.PI + 0.32;
    outerGimbal.add(arc);
  }

  const midGimbal = new THREE.Group();
  const mgRing = new THREE.Mesh(new THREE.TorusGeometry(0.63, 0.020, 8, 36), b.titanium);
  midGimbal.add(mgRing);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const lens = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), accentMat);
    lens.position.set(Math.cos(a) * 0.63, Math.sin(a) * 0.63, 0);
    midGimbal.add(lens);
  }

  const innerGimbal = new THREE.Group();
  const igRing = new THREE.Mesh(new THREE.TorusGeometry(0.53, 0.017, 8, 32), b.copper);
  innerGimbal.add(igRing);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.021, 8, 6), b.brass);
    bead.position.set(Math.cos(a) * 0.53, Math.sin(a) * 0.53, 0);
    innerGimbal.add(bead);
  }

  coreG.add(outerGimbal, midGimbal, innerGimbal);
  animG.add(coreG);

  // Sweeping Dual-Beam Optical Spectrometer & Translucent Scan Curtain
  const sweepGroup = new THREE.Group();
  sweepGroup.position.set(0, 2.08, 0);
  const beamSpanSweep = 1.72;
  for (const bz of [-0.075, 0.075]) {
    const laserBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, beamSpanSweep, 8),
      accentMat,
    );
    laserBar.rotation.z = Math.PI / 2;
    laserBar.position.z = bz;
    sweepGroup.add(laserBar);
  }
  const scanCurtain = new THREE.Mesh(
    new THREE.PlaneGeometry(beamSpanSweep, 0.28),
    scanCurtainMat,
  );
  scanCurtain.renderOrder = 4;
  sweepGroup.add(scanCurtain);
  animG.add(sweepGroup);

  g.add(animG);

  // =========================================================================
  // 8. ZERO-GC CHOREOGRAPHED KINETIC ANIMATION LOOP
  // =========================================================================
  addAnimatedGroup(animG, ({ elapsed }) => {
    // Heart crystal & brass wireframe cage counter-rotation
    prismCore.rotation.y = elapsed * 1.15;
    prismCore.rotation.x = Math.sin(elapsed * 0.7) * 0.35;
    const corePulse = 1 + Math.sin(elapsed * 2.4) * 0.06;
    prismCore.scale.setScalar(corePulse);

    prismShell.rotation.y = -elapsed * 0.68;
    brassCage.rotation.y = -elapsed * 0.68;
    brassCage.rotation.z = Math.sin(elapsed * 0.48) * 0.22;

    outerPolyCage.rotation.x = elapsed * 0.36;
    outerPolyCage.rotation.y = elapsed * 0.48;

    // Triple astrolabe gimbal precession
    outerGimbal.rotation.y = elapsed * 0.28;
    outerGimbal.rotation.x = Math.sin(elapsed * 0.52) * 0.36;
    midGimbal.rotation.x = elapsed * 0.54;
    midGimbal.rotation.z = elapsed * 0.22;
    innerGimbal.rotation.y = -elapsed * 0.72;
    innerGimbal.rotation.z = Math.cos(elapsed * 0.64) * 0.45;

    // Synchronized spectrometer beam + rack-and-pinion shutter carriages
    const scanWave = Math.sin(elapsed * 1.25);
    const sweepY = 2.08 + scanWave * 0.44;
    sweepGroup.position.y = sweepY;

    const vanePitch = 0.32 + Math.sin(elapsed * 1.25 + 0.5) * 0.28;
    for (let si = 0; si < shutterCarriages.length; si++) {
      const sc = shutterCarriages[si];
      sc.group.position.y = sweepY;
      for (let vi = 0; vi < sc.vanes.length; vi++) {
        sc.vanes[vi].rotation.z = sc.sx * vanePitch * (vi === 0 ? 1 : 0.85);
      }
      sc.jaws.position.x = -sc.sx * (0.02 + (scanWave + 1) * 0.015);
    }

    // Rotate crown pinion gears in sync with lead-screw travel derivative
    const gearAngle = Math.cos(elapsed * 1.25) * 2.2;
    for (let pi = 0; pi < pinionGears.length; pi++) {
      pinionGears[pi].rotation.z = pi === 0 ? gearAngle : -gearAngle;
    }

    // Upper Threshold Dial needles & counterweight plumbs
    const needleAngle = Math.sin(elapsed * 0.85) * 0.78;
    dialNeedleF.rotation.z = needleAngle;
    dialNeedleB.rotation.z = -needleAngle;
    plumbBobs[0].rotation.z = Math.sin(elapsed * 1.45) * 0.06;
    plumbBobs[1].rotation.z = -Math.sin(elapsed * 1.45) * 0.06;

    // Keystone halo rings & core prism shimmer
    haloOuter.rotation.z = elapsed * 0.24;
    haloInner.rotation.z = -elapsed * 0.38;
    keyCoreGem.rotation.y = elapsed * 0.95;
    keyCoreShell.rotation.y = -elapsed * 0.55;

    // Lower Y-valve heart + calibrated Signal Pendulum
    yValveCore.rotation.y = elapsed * 1.3;
    pendulumPivot.rotation.z = Math.sin(elapsed * 1.55) * 0.42;

    // Flowing optical data packets along PASS / ABSTAIN bifurcation conduits (zero GC!)
    for (let di = 0; di < dataPacketRefs.length; di++) {
      const ref = dataPacketRefs[di];
      const u = (elapsed * ref.speed + ref.phase) % 1;
      const idx = Math.min(ref.points.length - 1, Math.floor(u * (ref.points.length - 1)));
      const nextIdx = Math.min(ref.points.length - 1, idx + 1);
      const frac = u * (ref.points.length - 1) - idx;
      _vA.copy(ref.points[idx]);
      _vB.copy(ref.points[nextIdx]);
      ref.mesh.position.lerpVectors(_vA, _vB, frac);
      ref.mesh.rotation.y = elapsed * 2.2;
      ref.mesh.rotation.x = elapsed * 1.7;
    }
  });

  court.add(g);
}
