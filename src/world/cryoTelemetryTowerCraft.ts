import * as THREE from 'three';
import { getCachedMaterial, getCachedTexture } from './meshOptimization';
import { makeHeadlessSafeCanvas as makeCanvas } from './canvasCraft';
import { ProceduralTextureSet } from './proceduralTextures';

export interface CryoTowerMaterialBundle {
  basalt: THREE.MeshStandardMaterial;
  titanium: THREE.MeshStandardMaterial;
  gunmetal: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  obsidianGlass: THREE.MeshPhysicalMaterial;
  cyanGlass: THREE.MeshPhysicalMaterial;
}

export interface CryoTowerBuildOptions {
  textures: ProceduralTextureSet;
  bundle: CryoTowerMaterialBundle;
  x: number;
  z: number;
  phaseOffset: number;
  quadrantCode: string;
  innerProjectName: string;
  innerProjectHex: string;
  outerProjectName: string;
  outerProjectHex: string;
  addAnimatedGroup: (
    node: THREE.Object3D,
    onUpdate: (env: { elapsed: number }) => void,
  ) => void;
}

const UP_AXIS = new THREE.Vector3(0, 1, 0);
const _vDir = new THREE.Vector3();
const _vMid = new THREE.Vector3();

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

function makeHandWheel(
  radius: number,
  rimMat: THREE.Material,
  spokeMat: THREE.Material,
): THREE.Group {
  const wg = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.16, 8, 16), rimMat);
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.25, radius * 0.25, radius * 0.30, 8),
    spokeMat,
  );
  hub.rotation.x = Math.PI / 2;
  wg.add(rim, hub);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const spoke = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.08, radius * 0.08, radius * 1.88, 6),
      spokeMat,
    );
    spoke.rotation.z = a;
    wg.add(spoke);
  }
  return wg;
}

function getAccentEmissiveMat(
  textures: ProceduralTextureSet,
  key: string,
  hex: string,
  intensity = 0.72,
): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, `cryo-emissive-${key}-${intensity.toFixed(2)}`, () => {
    const col = new THREE.Color(hex);
    return new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: intensity,
      roughness: 0.22,
      metalness: 0.18,
    });
  });
}

function getClearBorosilicateMat(textures: ProceduralTextureSet): THREE.MeshPhysicalMaterial {
  const scaleTex = getCachedTexture('cryo-glass-scale-bands-v1', () => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.clearRect(0, 0, 512, 512);

    // Subtle frosty ice tint gradient top/bottom
    const bg = ctx.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0.0, 'rgba(186, 230, 253, 0.28)');
    bg.addColorStop(0.14, 'rgba(56, 189, 248, 0.12)');
    bg.addColorStop(0.5, 'rgba(14, 165, 233, 0.08)');
    bg.addColorStop(0.86, 'rgba(56, 189, 248, 0.12)');
    bg.addColorStop(1.0, 'rgba(186, 230, 253, 0.28)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    // Etched thermal calibration tick rings
    const marks = ['77K', '120K', '180K', '240K', '290K'];
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.50)';
    ctx.fillStyle = 'rgba(224, 242, 254, 0.78)';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < marks.length; i++) {
      const y = 440 - i * 92;
      ctx.lineWidth = 2;
      for (let x = 0; x < 512; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x + 8, y);
        ctx.lineTo(x + 36, y);
        ctx.stroke();
        ctx.fillText(marks[i], x + 40, y);
      }
    }

    // Fine intermediate graduations
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.28)';
    ctx.lineWidth = 1.5;
    for (let y = 48; y <= 464; y += 23) {
      for (let x = 0; x < 512; x += 128) {
        ctx.beginPath();
        ctx.moveTo(x + 12, y);
        ctx.lineTo(x + 26, y);
        ctx.stroke();
      }
    }

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  });

  return getCachedMaterial(textures, 'cryo-outer-borosilicate-v1', () =>
    new THREE.MeshPhysicalMaterial({
      map: scaleTex,
      color: 0xbce6ff,
      emissive: 0x0c4a6e,
      emissiveIntensity: 0.16,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      side: THREE.FrontSide,
    }),
  );
}

function getInnerLinerMat(textures: ProceduralTextureSet): THREE.MeshPhysicalMaterial {
  return getCachedMaterial(textures, 'cryo-inner-thermal-liner-v1', () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      emissive: 0x0369a1,
      emissiveIntensity: 0.22,
      roughness: 0.15,
      metalness: 0.05,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
}

function getValveWheelRedMat(textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return getCachedMaterial(textures, 'cryo-valve-enamel-red-v1', () =>
    new THREE.MeshStandardMaterial({
      color: 0xb91c1c,
      roughness: 0.34,
      metalness: 0.28,
    }),
  );
}

function getFrostBeamMat(textures: ProceduralTextureSet): THREE.MeshBasicMaterial {
  return getCachedMaterial(textures, 'cryo-apex-halo-beam-v1', () => {
    const tex = getCachedTexture('cryo-apex-halo-tex-v1', () => {
      const [c, ctx] = makeCanvas(64, 128);
      const grad = ctx.createLinearGradient(0, 0, 0, 128);
      grad.addColorStop(0.0, 'rgba(34, 211, 238, 0.0)');
      grad.addColorStop(0.35, 'rgba(56, 189, 248, 0.28)');
      grad.addColorStop(0.82, 'rgba(186, 230, 253, 0.72)');
      grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.08)');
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
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  });
}

function getCryoGaugeDialMat(
  textures: ProceduralTextureSet,
  kind: 'temp' | 'psi',
): THREE.MeshStandardMaterial {
  const tex = getCachedTexture(`cryo-analog-dial-${kind}-v1`, () => {
    const [c, ctx] = makeCanvas(256, 256);
    const cx = 128;
    const cy = 128;

    const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, 124);
    bg.addColorStop(0.0, '#0c2330');
    bg.addColorStop(0.75, '#07141d');
    bg.addColorStop(1.0, '#03080d');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(cx, cy, 124, 0, Math.PI * 2);
    ctx.fill();

    // Engraved brass rim
    ctx.strokeStyle = '#d4aa62';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx, cy, 118, 0, Math.PI * 2);
    ctx.stroke();

    // Outer arc scale
    const startA = Math.PI * 0.75;
    const sweep = Math.PI * 1.5;

    ctx.lineWidth = 14;
    // Safe zone (ice cyan)
    ctx.strokeStyle = kind === 'temp' ? '#38bdf8' : '#34d399';
    ctx.beginPath();
    ctx.arc(cx, cy, 88, startA, startA + sweep * 0.62);
    ctx.stroke();
    // Warning amber
    ctx.strokeStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(cx, cy, 88, startA + sweep * 0.62, startA + sweep * 0.84);
    ctx.stroke();
    // Critical red
    ctx.strokeStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(cx, cy, 88, startA + sweep * 0.84, startA + sweep);
    ctx.stroke();

    // Tick marks
    for (let i = 0; i <= 18; i++) {
      const a = startA + (i / 18) * sweep;
      const major = i % 3 === 0;
      const r0 = major ? 66 : 74;
      const r1 = 98;
      ctx.strokeStyle = major ? '#f0f9ff' : 'rgba(186,230,253,0.55)';
      ctx.lineWidth = major ? 4 : 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }

    // Labels
    ctx.fillStyle = '#bae6fd';
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(kind === 'temp' ? 'LN₂ K' : 'BAR', cx, cy - 28);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 34px monospace';
    ctx.fillText(kind === 'temp' ? '77K' : '14.2', cx, cy + 56);

    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(kind === 'temp' ? 'CRYO LOOP' : 'MANIFOLD', cx, cy + 86);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  });

  return getCachedMaterial(textures, `cryo-analog-dial-mat-${kind}-v1`, () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0x7dd3fc,
      emissiveIntensity: 0.48,
      roughness: 0.25,
      metalness: 0.12,
    }),
  );
}

function getCryoNameplateMat(
  textures: ProceduralTextureSet,
  quadrantCode: string,
  innerName: string,
  innerHex: string,
  outerName: string,
  outerHex: string,
): THREE.MeshStandardMaterial {
  const key = `cryo-plaque-${quadrantCode}-v1`;
  const tex = getCachedTexture(key, () => {
    const [c, ctx] = makeCanvas(512, 160);
    ctx.fillStyle = '#09131c';
    ctx.fillRect(0, 0, 512, 160);

    // Subtle brass double border
    ctx.strokeStyle = '#d4aa62';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 144);
    ctx.strokeStyle = 'rgba(212,170,98,0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, 476, 124);

    // Corner rivets
    ctx.fillStyle = '#e2c286';
    for (const rx of [28, 484]) {
      for (const ry of [28, 132]) {
        ctx.beginPath();
        ctx.arc(rx, ry, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 28px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`CRYO-BUS ${quadrantCode} · 77K LN₂`, 256, 58);

    // Divider line
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(64, 86);
    ctx.lineTo(448, 86);
    ctx.stroke();

    // Inner & Outer wired project indicators
    ctx.font = 'bold 22px monospace';
    ctx.fillStyle = innerHex;
    ctx.fillText(`● ${innerName.toUpperCase()}`, 160, 114);
    ctx.fillStyle = outerHex;
    ctx.fillText(`● ${outerName.toUpperCase()}`, 356, 114);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  });

  return getCachedMaterial(textures, key, () =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xbae6fd,
      emissiveIntensity: 0.34,
      roughness: 0.32,
      metalness: 0.25,
    }),
  );
}

/**
 * Shared unit geometries cached across all 4 spires to minimize GPU memory & state churn.
 */
interface SharedCryoGeos {
  hexBolt: THREE.CylinderGeometry;
  louverFin: THREE.BoxGeometry;
  baffleClamp: THREE.BoxGeometry;
  bubble: THREE.SphereGeometry;
  rivet: THREE.SphereGeometry;
  helixCyan: THREE.TubeGeometry;
  helixCopper: THREE.TubeGeometry;
}

let cachedGeos: SharedCryoGeos | null = null;

function getSharedCryoGeos(): SharedCryoGeos {
  if (cachedGeos) return cachedGeos;

  const buildHelixGeo = (phase: number) => {
    const pts: THREE.Vector3[] = [];
    const samples = 48;
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const a = t * Math.PI * 2 * 3.5 + phase;
      pts.push(new THREE.Vector3(Math.cos(a) * 0.28, 0.65 + t * 2.38, Math.sin(a) * 0.28));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.036, 8, false);
  };

  cachedGeos = {
    hexBolt: new THREE.CylinderGeometry(0.022, 0.022, 0.034, 6),
    louverFin: new THREE.BoxGeometry(0.205, 0.028, 0.145),
    baffleClamp: new THREE.BoxGeometry(0.048, 0.048, 0.056),
    bubble: new THREE.SphereGeometry(0.022, 8, 6),
    rivet: new THREE.SphereGeometry(0.015, 6, 5),
    helixCyan: buildHelixGeo(0),
    helixCopper: buildHelixGeo(Math.PI),
  };
  return cachedGeos;
}

/**
 * Builds an ultra-detailed Foundry MK-IV Cryo-Telemetry Coolant & Optical-Bus Spire.
 * Footing strictly fits within the R <= 1.15m plaza collider and mates cleanly with
 * the 3 inlaid plaza optical conduit runs entering (sx*6.8, sz*6.8).
 */
export function buildCryoTelemetrySpire(
  parent: THREE.Group,
  opts: CryoTowerBuildOptions,
): void {
  const {
    textures,
    bundle: b,
    x,
    z,
    phaseOffset,
    quadrantCode,
    innerProjectName,
    innerProjectHex,
    outerProjectName,
    outerProjectHex,
    addAnimatedGroup,
  } = opts;

  const geos = getSharedCryoGeos();
  const sx = x < 0 ? -1 : 1;
  const sz = z < 0 ? -1 : 1;

  const tower = new THREE.Group();
  tower.position.set(x, 0.1, z);

  const cyanGlow = getAccentEmissiveMat(textures, 'core-cyan', '#22d3ee', 0.92);
  const skyHelixMat = getAccentEmissiveMat(textures, 'helix-sky', '#38bdf8', 0.88);
  const frostRingMat = getAccentEmissiveMat(textures, 'scan-frost', '#7dd3fc', 0.95);
  const innerAccentMat = getAccentEmissiveMat(textures, `inner-${quadrantCode}`, innerProjectHex, 0.82);
  const outerAccentMat = getAccentEmissiveMat(textures, `outer-${quadrantCode}`, outerProjectHex, 0.82);
  const outerGlassMat = getClearBorosilicateMat(textures);
  const innerLinerMat = getInnerLinerMat(textures);
  const valveRedMat = getValveWheelRedMat(textures);
  const haloBeamMat = getFrostBeamMat(textures);

  // ---------------------------------------------------------------------------
  // 1. MULTI-TIER CHAMFERED OCTAGONAL PUMP-HOUSE PLINTH (R <= 1.04)
  // ---------------------------------------------------------------------------
  const baseOct = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.04, 0.16, 8), b.basalt);
  baseOct.position.y = 0.08;
  baseOct.rotation.y = Math.PI / 8;
  baseOct.castShadow = true;
  baseOct.receiveShadow = true;
  tower.add(baseOct);

  // Recessed glowing cryo trench band around plinth waist
  const baseGlowRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.015, 8, 32), cyanGlow);
  baseGlowRing.rotation.x = Math.PI / 2;
  baseGlowRing.position.y = 0.165;
  tower.add(baseGlowRing);

  // Tier 2: Gunmetal machinery apron with bevel rim
  const apron = new THREE.Mesh(new THREE.CylinderGeometry(0.81, 0.91, 0.18, 16), b.gunmetal);
  apron.position.y = 0.25;
  apron.castShadow = true;
  apron.receiveShadow = true;
  tower.add(apron);

  // Machined brass shoulder ring on apron
  const apronTrim = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.022, 8, 28), b.brass);
  apronTrim.rotation.x = Math.PI / 2;
  apronTrim.position.y = 0.33;
  tower.add(apronTrim);

  // Tier 3: Brushed titanium sump manifold flange
  const sumpFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.69, 0.77, 0.14, 16), b.titanium);
  sumpFlange.position.y = 0.41;
  sumpFlange.castShadow = true;
  tower.add(sumpFlange);

  // Lower chamber brass compression seal ring
  const lowerSeal = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.68, 0.085, 24), b.brass);
  lowerSeal.position.y = 0.52;
  const lowerGasket = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.028, 8, 28), b.gunmetal);
  lowerGasket.rotation.x = Math.PI / 2;
  lowerGasket.position.y = 0.562;
  tower.add(lowerSeal, lowerGasket);

  // Instanced hex anchor bolts around plinth apron & lower seal flange
  const boltMatrices = new THREE.InstancedMesh(geos.hexBolt, b.brass, 28);
  const _dummy = new THREE.Object3D();
  let bIdx = 0;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    _dummy.position.set(Math.cos(a) * 0.74, 0.486, Math.sin(a) * 0.74);
    _dummy.rotation.set(0, a, 0);
    _dummy.scale.setScalar(1);
    _dummy.updateMatrix();
    boltMatrices.setMatrixAt(bIdx++, _dummy.matrix);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
    _dummy.position.set(Math.cos(a) * 0.60, 0.568, Math.sin(a) * 0.60);
    _dummy.rotation.set(0, a, 0);
    _dummy.scale.setScalar(0.88);
    _dummy.updateMatrix();
    boltMatrices.setMatrixAt(bIdx++, _dummy.matrix);
  }
  boltMatrices.instanceMatrix.needsUpdate = true;
  boltMatrices.computeBoundingSphere();
  tower.add(boltMatrices);

  // ---------------------------------------------------------------------------
  // 2. THREE COLOR-CODED OPTICAL CONDUIT JUNCTION BOOTS (EXACT PLAZA ALIGNMENT)
  // ---------------------------------------------------------------------------
  const addConduitBoot = (dirX: number, dirZ: number, accentMat: THREE.Material) => {
    const ang = Math.atan2(dirX, dirZ);
    const bootG = new THREE.Group();
    bootG.rotation.y = ang;

    // Heavy gunmetal hood straddling the incoming plaza optical strip
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.34), b.gunmetal);
    hood.position.set(0, 0.07, 0.90);
    hood.castShadow = true;

    // Brass clamp strap framing the front of the boot
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.045, 0.08), b.brass);
    strap.position.set(0, 0.145, 0.94);

    // Glowing optical lens bar matching the incoming plaza conduit accent
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.24), accentMat);
    lens.position.set(0, 0.132, 0.93);

    // Twin copper armored riser elbows lifting from junction boot into sump apron
    for (const side of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.11, 0.12, 0.95),
        new THREE.Vector3(side * 0.11, 0.28, 0.94),
        new THREE.Vector3(side * 0.09, 0.36, 0.80),
      ]);
      const pipe = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.026, 8, false), b.copper);
      bootG.add(pipe);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.032, 8), b.brass);
      collar.position.set(side * 0.11, 0.15, 0.95);
      bootG.add(collar);
    }

    // Small status jewel embedded on the angled apron cheek above boot
    const jewel = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), accentMat);
    jewel.position.set(0, 0.28, 0.86);
    const jewelBezel = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 6, 12), b.brass);
    jewelBezel.position.set(0, 0.28, 0.855);

    bootG.add(hood, strap, lens, jewel, jewelBezel);
    tower.add(bootG);
  };

  // Exact match to addPlazaOpticalConduits runs meeting (sx*6.8, sz*6.8):
  addConduitBoot(-sx * Math.SQRT1_2, -sz * Math.SQRT1_2, cyanGlow); // Inward to Central Astrolabe
  addConduitBoot(sx, 0, innerAccentMat); // X-outward to inner quadrant court
  addConduitBoot(0, sz, outerAccentMat); // Z-outward to outer quadrant court

  // ---------------------------------------------------------------------------
  // 3. DUAL ANALOG CRYO GAUGES (WITH LIVE NEEDLES) & ENGRAVED BRASS NAMEPLATES
  // ---------------------------------------------------------------------------
  const tempDialMat = getCryoGaugeDialMat(textures, 'temp');
  const psiDialMat = getCryoGaugeDialMat(textures, 'psi');
  const needleMat = getAccentEmissiveMat(textures, 'gauge-needle', '#f43f5e', 0.85);
  const needlePivots: THREE.Object3D[] = [];

  const addAnalogGauge = (dirX: number, dirZ: number, dialMat: THREE.Material, yPos: number) => {
    const ang = Math.atan2(dirX, dirZ);
    const gg = new THREE.Group();
    gg.rotation.y = ang;
    gg.position.set(0, yPos, 0);

    // Mount stalk protruding cleanly out of the apron wall
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.062, 0.14, 10), b.gunmetal);
    stalk.rotation.x = Math.PI / 2;
    stalk.position.set(0, 0, 0.80);

    const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.148, 0.08, 18), b.brass);
    casing.rotation.x = Math.PI / 2;
    casing.position.set(0, 0, 0.875);

    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.014, 8, 22), b.titanium);
    bezel.position.set(0, 0, 0.916);

    const face = new THREE.Mesh(new THREE.CircleGeometry(0.122, 20), dialMat);
    face.position.set(0, 0, 0.917);

    // Live sweeping indicator needle pivoted strictly at dial center
    const nPivot = new THREE.Group();
    nPivot.position.set(0, 0, 0.923);
    const needle = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.088, 0.006), needleMat);
    needle.position.set(0, 0.036, 0);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 10), b.brass);
    cap.rotation.x = Math.PI / 2;
    nPivot.add(needle, cap);
    needlePivots.push(nPivot);

    // Subtle protective glass dome over dial
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.126, 20), innerLinerMat);
    glass.position.set(0, 0, 0.928);
    glass.renderOrder = 4;

    gg.add(stalk, casing, bezel, face, nPivot, glass);
    tower.add(gg);
  };

  // Place analog gauges facing the wide open central axial sandstone walks:
  addAnalogGauge(-sx, 0, tempDialMat, 0.34);
  addAnalogGauge(0, -sz, psiDialMat, 0.34);

  // Engraved brass quadrant nameplate angled cleanly on outward (sx, sz) and inward (-sx, -sz) corners
  const plaqueMat = getCryoNameplateMat(
    textures,
    quadrantCode,
    innerProjectName,
    innerProjectHex,
    outerProjectName,
    outerProjectHex,
  );
  const addNameplate = (dirX: number, dirZ: number, yPos: number, dist: number) => {
    const ang = Math.atan2(dirX, dirZ);
    const pg = new THREE.Group();
    pg.rotation.y = ang;
    pg.position.set(0, yPos, 0);

    const frameG = new THREE.Group();
    frameG.position.set(0, 0, dist);
    frameG.rotation.x = -0.34; // Tilt up gently toward standing viewer

    const backing = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.19, 0.032), b.brass);
    backing.position.z = -0.016;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.16), plaqueMat);
    face.position.z = 0.004;

    // Tiny mounting brackets anchoring back into the titanium sump flange
    for (const side of [-1, 1]) {
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.09, 0.17), b.gunmetal);
      bracket.position.set(side * 0.19, -0.02, -0.095);
      frameG.add(bracket);
    }

    frameG.add(backing, face);
    pg.add(frameG);
    tower.add(pg);
  };

  // Mount cleanly above the lower compression seal & conduit risers with zero overlap
  addNameplate(-sx * Math.SQRT1_2, -sz * Math.SQRT1_2, 0.54, 0.88);
  addNameplate(sx * Math.SQRT1_2, sz * Math.SQRT1_2, 0.54, 0.88);

  // ---------------------------------------------------------------------------
  // 4. TWIN-LAYER BOROSILICATE CRYO CHAMBER & INTERNAL KINETIC MECHANISM
  // ---------------------------------------------------------------------------
  const innerLiner = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 2.52, 20), innerLinerMat);
  innerLiner.position.y = 1.84;
  innerLiner.renderOrder = 2;

  const glassCol = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.50, 2.56, 24), outerGlassMat);
  glassCol.position.y = 1.84;
  glassCol.renderOrder = 3;
  tower.add(innerLiner, glassCol);

  // Top chamber brass compression seal ring
  const upperGasket = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.028, 8, 28), b.gunmetal);
  upperGasket.rotation.x = Math.PI / 2;
  upperGasket.position.y = 3.118;
  const upperSeal = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.64, 0.085, 24), b.brass);
  upperSeal.position.y = 3.16;
  tower.add(upperGasket, upperSeal);

  // Counter-rotating double-helix cryo coils + brass spacer rungs
  const helixGroup = new THREE.Group();
  helixGroup.userData.noMerge = true;
  const hCyan = new THREE.Mesh(geos.helixCyan, skyHelixMat);
  const hCopper = new THREE.Mesh(geos.helixCopper, b.copper);
  helixGroup.add(hCyan, hCopper);

  const rungCount = 11;
  for (let ri = 0; ri < rungCount; ri++) {
    const t = 0.06 + (ri / (rungCount - 1)) * 0.88;
    const a = t * Math.PI * 2 * 3.5;
    const y = 0.65 + t * 2.38;
    const pA = new THREE.Vector3(Math.cos(a) * 0.28, y, Math.sin(a) * 0.28);
    const pB = new THREE.Vector3(Math.cos(a + Math.PI) * 0.28, y, Math.sin(a + Math.PI) * 0.28);
    const rung = makeStrutBetween(pA, pB, 0.014, 0.014, 6, b.brass);
    helixGroup.add(rung);
    // Tiny glow node at helix junction
    const node = new THREE.Mesh(geos.bubble, cyanGlow);
    node.position.set(0, y, 0);
    node.scale.setScalar(0.85);
    helixGroup.add(node);
  }
  tower.add(helixGroup);

  // Central brushed titanium turbine spindle + 5 pitched impeller rotors
  const turbineGroup = new THREE.Group();
  turbineGroup.userData.noMerge = true;
  const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 2.60, 12), b.titanium);
  spindle.position.y = 1.84;
  turbineGroup.add(spindle);

  for (let ti = 0; ti < 5; ti++) {
    const ty = 0.92 + ti * 0.46;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.065, 10), b.brass);
    hub.position.y = ty;
    turbineGroup.add(hub);
    for (let bi = 0; bi < 4; bi++) {
      const ba = (bi / 4) * Math.PI * 2 + ti * 0.4;
      const bladeG = new THREE.Group();
      bladeG.position.y = ty;
      bladeG.rotation.y = ba;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.016, 0.048), b.titanium);
      blade.position.x = 0.115;
      blade.rotation.x = 0.48; // Pitched impeller fin
      bladeG.add(blade);
      turbineGroup.add(bladeG);
    }
  }
  tower.add(turbineGroup);

  // Animated vertical thermal scan ring gliding up & down inside the glass chamber
  const scanRing = new THREE.Mesh(new THREE.TorusGeometry(0.385, 0.016, 8, 28), frostRingMat);
  scanRing.rotation.x = Math.PI / 2;
  scanRing.position.y = 1.84;
  scanRing.userData.noMerge = true;
  tower.add(scanRing);

  // 12 rising luminous cryo frost bubbles inside the liquid nitrogen column (zero GC!)
  const bubbleCount = 12;
  const bubbleNodes: THREE.Mesh[] = [];
  const bubblePhases: number[] = [];
  const bubbleRadii: number[] = [];
  for (let i = 0; i < bubbleCount; i++) {
    const bm = new THREE.Mesh(geos.bubble, frostRingMat);
    const s = 0.65 + ((i * 37) % 10) * 0.065;
    bm.scale.setScalar(s);
    bm.userData.noMerge = true;
    tower.add(bm);
    bubbleNodes.push(bm);
    bubblePhases.push(i / bubbleCount);
    bubbleRadii.push(0.20 + (i % 3) * 0.065);
  }

  // ---------------------------------------------------------------------------
  // 5. FOUR SCULPTED RADIAL TRUSS-WEBBED COOLING RADIATOR FIN STACKS + TIE-RODS
  // ---------------------------------------------------------------------------
  const finAngles = [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4];
  const clampMatrices = new THREE.InstancedMesh(geos.baffleClamp, b.gunmetal, 48);
  const louverMatrices = new THREE.InstancedMesh(geos.louverFin, b.copper, 44);
  let cIdx = 0;
  let lIdx = 0;

  for (let ri = 0; ri < 4; ri++) {
    const a = finAngles[ri];
    const cosA = Math.cos(a);
    const sinA = Math.sin(a);
    const finGroup = new THREE.Group();
    finGroup.rotation.y = -a + Math.PI / 2; // Local +Z points radially outward along angle `a`

    // Structural gunmetal I-beam spine anchored flush between lower & upper seals
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.055, 2.58, 0.11), b.gunmetal);
    spine.position.set(0, 1.84, 0.635);
    spine.castShadow = true;
    finGroup.add(spine);

    // Top & bottom titanium gusset mounting brackets + brass manifold caps
    for (const endY of [0.60, 3.08]) {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.085, 0.21), b.brass);
      cap.position.set(0, endY, 0.655);
      const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.18, 0.16), b.titanium);
      gusset.position.set(0, endY === 0.60 ? 0.68 : 3.00, 0.60);
      finGroup.add(cap, gusset);
    }

    // External vertical copper heat-pipe loop running along outer face of fin stack
    const heatLoop = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.62, 0.66),
      new THREE.Vector3(0, 0.72, 0.745),
      new THREE.Vector3(0, 2.96, 0.745),
      new THREE.Vector3(0, 3.06, 0.66),
    ]);
    const heatPipe = new THREE.Mesh(new THREE.TubeGeometry(heatLoop, 22, 0.021, 8, false), b.copper);
    finGroup.add(heatPipe);

    // 11 angled copper cooling louver fins via InstancedMesh (in tower local space!)
    for (let li = 0; li < 11; li++) {
      const ly = 0.78 + li * 0.212;
      _dummy.position.set(cosA * 0.64, ly, sinA * 0.64);
      _dummy.rotation.set(0, -a + Math.PI / 2, 0);
      _dummy.rotateX(0.22); // Subtle downward heat-shedding louver tilt
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      louverMatrices.setMatrixAt(lIdx++, _dummy.matrix);
    }

    // Twin vertical brushed titanium tension tie-rods flanking each fin stack
    for (const sSide of [-1, 1]) {
      const ta = a + sSide * 0.24;
      const rx = Math.cos(ta) * 0.565;
      const rz = Math.sin(ta) * 0.565;
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 2.66, 8), b.titanium);
      rod.position.set(rx, 1.84, rz);
      tower.add(rod);

      // Machined brass hex turnbuckle at waist
      const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.16, 6), b.brass);
      tb.position.set(rx, 1.84, rz);
      tower.add(tb);

      // Clamp lugs tying each horizontal baffle hoop cleanly to the tie-rods
      for (let bi = 0; bi < 6; bi++) {
        const by = 0.90 + bi * 0.375;
        _dummy.position.set(rx, by, rz);
        _dummy.rotation.set(0, -ta, 0);
        _dummy.scale.setScalar(1);
        _dummy.updateMatrix();
        clampMatrices.setMatrixAt(cIdx++, _dummy.matrix);
      }
    }

    tower.add(finGroup);
  }
  louverMatrices.instanceMatrix.needsUpdate = true;
  louverMatrices.computeBoundingSphere();
  clampMatrices.instanceMatrix.needsUpdate = true;
  clampMatrices.computeBoundingSphere();
  tower.add(louverMatrices, clampMatrices);

  // 6 crisp precision horizontal containment baffle hoops hugging outside the borosilicate glass
  for (let bi = 0; bi < 6; bi++) {
    const by = 0.90 + bi * 0.375;
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.555, 0.017, 8, 28), b.brass);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = by;
    tower.add(hoop);
  }

  // ---------------------------------------------------------------------------
  // 6. EXTERNAL SIGHT-GLASS COOLANT TUBES + S-CURVE COPPER BYPASS PIPES
  // ---------------------------------------------------------------------------
  const addSightGlass = (dirX: number, dirZ: number) => {
    const ang = Math.atan2(dirX, dirZ);
    const sg = new THREE.Group();
    sg.rotation.y = ang;

    const glassPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.052, 2.24, 14),
      outerGlassMat,
    );
    glassPipe.position.set(0, 1.84, 0.69);
    glassPipe.renderOrder = 3;

    // Luminous cyan coolant level core inside sight glass
    const liquidCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 2.02, 10),
      cyanGlow,
    );
    liquidCore.position.set(0, 1.76, 0.69);

    // Top & bottom elbow fittings bolted into the brass seal collars
    for (const ey of [0.68, 3.00]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.08, 12), b.brass);
      cap.position.set(0, ey, 0.69);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.16, 10), b.titanium);
      neck.rotation.x = Math.PI / 2;
      neck.position.set(0, ey, 0.61);
      sg.add(cap, neck);
    }

    // Check-valve collar bands
    for (const cy of [1.28, 1.84, 2.40]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.011, 6, 14), b.brass);
      band.rotation.x = Math.PI / 2;
      band.position.set(0, cy, 0.69);
      sg.add(band);
    }

    // Crimson enameled 4-spoke gate valve hand-wheel at lower reach
    const wheelStem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.10, 8), b.titanium);
    wheelStem.rotation.x = Math.PI / 2;
    wheelStem.position.set(0, 0.90, 0.75);
    const wheel = makeHandWheel(0.088, valveRedMat, b.brass);
    wheel.position.set(0, 0.90, 0.80);

    sg.add(glassPipe, liquidCore, wheelStem, wheel);
    tower.add(sg);
  };

  // Mount sight-glass bypass tubes above the two analog gauges facing central walks
  addSightGlass(-sx, 0);
  addSightGlass(0, -sz);

  // Curved braided copper pressure-feed bypass pipes above the inner/outer conduit boots
  const addBypassFeedPipe = (dirX: number, dirZ: number, accentMat: THREE.Material) => {
    const ang = Math.atan2(dirX, dirZ);
    const pg = new THREE.Group();
    pg.rotation.y = ang;

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.44, 0.70),
      new THREE.Vector3(0, 0.66, 0.79),
      new THREE.Vector3(0, 1.84, 0.77),
      new THREE.Vector3(0, 3.00, 0.78),
      new THREE.Vector3(0, 3.16, 0.67),
    ]);
    const pipe = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.028, 10, false), b.copper);
    pipe.castShadow = true;

    // Color-coded pressure sleeve collar at waist denoting which project loop this pipe cools
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.18, 12), b.gunmetal);
    sleeve.position.set(0, 1.84, 0.77);
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.055, 12), accentMat);
    stripe.position.set(0, 1.84, 0.77);

    // Compact brass wheel shutoff on feed line
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.09, 6), b.titanium);
    stem.rotation.x = Math.PI / 2;
    stem.position.set(0, 1.06, 0.82);
    const w = makeHandWheel(0.072, b.brass, b.copper);
    w.position.set(0, 1.06, 0.865);

    pg.add(pipe, sleeve, stripe, stem, w);
    tower.add(pg);
  };

  addBypassFeedPipe(sx, 0, innerAccentMat);
  addBypassFeedPipe(0, sz, outerAccentMat);

  // ---------------------------------------------------------------------------
  // 7. RIVETED CONDENSER CROWN, LOUVERED EXHAUST DRUM & ANEMOMETER VANE RING
  // ---------------------------------------------------------------------------
  const crownSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.73, 0.18, 16), b.gunmetal);
  crownSkirt.position.y = 3.29;
  crownSkirt.castShadow = true;
  const crownRim = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.024, 8, 28), b.brass);
  crownRim.rotation.x = Math.PI / 2;
  crownRim.position.y = 3.21;
  tower.add(crownSkirt, crownRim);

  // 4 curved brass scroll buttress brackets transferring radiator loads smoothly to the exhaust collar
  for (let ri = 0; ri < 4; ri++) {
    const a = finAngles[ri];
    const brG = new THREE.Group();
    brG.rotation.y = -a + Math.PI / 2;
    const strutCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 3.12, 0.72),
      new THREE.Vector3(0, 3.28, 0.67),
      new THREE.Vector3(0, 3.40, 0.50),
    ]);
    const buttress = new THREE.Mesh(new THREE.TubeGeometry(strutCurve, 10, 0.026, 8, false), b.brass);
    brG.add(buttress);
    tower.add(brG);
  }

  // Louvered frost-vent exhaust drum with glowing inner core
  const exhaustGlowCore = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.21, 18), cyanGlow);
  exhaustGlowCore.position.y = 3.48;
  const exhaustBaseRing = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.51, 0.04, 18), b.brass);
  exhaustBaseRing.position.y = 3.38;
  const exhaustTopRing = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.49, 0.04, 18), b.brass);
  exhaustTopRing.position.y = 3.59;
  tower.add(exhaustGlowCore, exhaustBaseRing, exhaustTopRing);

  for (let vi = 0; vi < 12; vi++) {
    const va = (vi / 12) * Math.PI * 2;
    const vane = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.21, 0.088), b.gunmetal);
    vane.position.set(Math.cos(va) * 0.445, 3.485, Math.sin(va) * 0.445);
    vane.rotation.y = -va + Math.PI / 2 + 0.35; // Slight turbine louver angle
    tower.add(vane);
  }

  // Riveted burnished copper condenser dome
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.40, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
    b.copper,
  );
  dome.position.y = 3.60;
  dome.castShadow = true;
  const domeBelt = new THREE.Mesh(new THREE.TorusGeometry(0.405, 0.022, 8, 24), b.brass);
  domeBelt.rotation.x = Math.PI / 2;
  domeBelt.position.y = 3.61;
  tower.add(dome, domeBelt);

  // Equator rivets on copper dome via InstancedMesh
  const domeRivets = new THREE.InstancedMesh(geos.rivet, b.brass, 16);
  for (let i = 0; i < 16; i++) {
    const ra = (i / 16) * Math.PI * 2;
    _dummy.position.set(Math.cos(ra) * 0.40, 3.66, Math.sin(ra) * 0.40);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.setScalar(1);
    _dummy.updateMatrix();
    domeRivets.setMatrixAt(i, _dummy.matrix);
  }
  domeRivets.instanceMatrix.needsUpdate = true;
  domeRivets.computeBoundingSphere();
  tower.add(domeRivets);

  // Dual mini brass pressure-relief pop-off chimneys seated cleanly on dome shoulders
  for (const side of [-1, 1]) {
    const pop = new THREE.Group();
    pop.position.set(side * 0.28, 3.86, 0);
    pop.rotation.z = -side * 0.48;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.044, 0.16, 8), b.brass);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.050, 0.036, 0.040, 8), b.titanium);
    cap.position.y = 0.09;
    pop.add(body, cap);
    tower.add(pop);
  }

  // Rotating Telemetry Anemometer / Vane Ring orbiting the exhaust drum
  const anemoGroup = new THREE.Group();
  anemoGroup.position.y = 3.49;
  anemoGroup.userData.noMerge = true;

  const anemoTrack = new THREE.Mesh(new THREE.TorusGeometry(0.61, 0.015, 8, 28), b.brass);
  anemoTrack.rotation.x = Math.PI / 2;
  anemoGroup.add(anemoTrack);

  for (let vi = 0; vi < 3; vi++) {
    const va = (vi / 3) * Math.PI * 2;
    const armG = new THREE.Group();
    armG.rotation.y = va;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.16, 6), b.titanium);
    spoke.rotation.z = Math.PI / 2;
    spoke.position.x = 0.56;
    const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.14, 0.022), b.titanium);
    paddle.position.set(0.65, 0, 0);
    paddle.rotation.y = 0.45;
    const tipLed = new THREE.Mesh(
      geos.rivet,
      vi === 0 ? innerAccentMat : vi === 1 ? outerAccentMat : cyanGlow,
    );
    tipLed.position.set(0.66, 0.08, 0);
    tipLed.scale.setScalar(1.45);
    armG.add(spoke, paddle, tipLed);
    anemoGroup.add(armG);
  }
  tower.add(anemoGroup);

  // ---------------------------------------------------------------------------
  // 8. ASTROLABE-CAGED CRYO CRYSTAL FINIAL SPIRE
  // ---------------------------------------------------------------------------
  const finialPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.15, 12), b.brass);
  finialPedestal.position.y = 3.98;
  tower.add(finialPedestal);

  // 4 delicate curved brass containment prongs cradling the crystal
  for (let pi = 0; pi < 4; pi++) {
    const pa = (pi / 4) * Math.PI * 2;
    const pg = new THREE.Group();
    pg.rotation.y = pa;
    const prongCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.13, 4.02, 0),
      new THREE.Vector3(0.21, 4.20, 0),
      new THREE.Vector3(0.16, 4.36, 0),
      new THREE.Vector3(0.055, 4.44, 0),
    ]);
    const prong = new THREE.Mesh(new THREE.TubeGeometry(prongCurve, 12, 0.013, 6, false), b.brass);
    pg.add(prong);
    tower.add(pg);
  }

  // Faceted glowing cryo core crystal hovering inside astrolabe cage
  const crystalCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.135, 0), frostRingMat);
  crystalCore.position.y = 4.24;
  crystalCore.userData.noMerge = true;
  tower.add(crystalCore);

  // Dual counter-rotating precision astrolabe gimbal rings
  const gimbalGroup = new THREE.Group();
  gimbalGroup.position.y = 4.24;
  gimbalGroup.userData.noMerge = true;

  const gRingInner = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.014, 8, 26), b.brass);
  const gRingOuter = new THREE.Mesh(new THREE.TorusGeometry(0.305, 0.012, 8, 28), b.titanium);
  gRingOuter.rotation.y = Math.PI / 2;
  gimbalGroup.add(gRingInner, gRingOuter);
  tower.add(gimbalGroup);

  // Needle telemetry lightning/beacon antenna + subtle soft vertical halo cone
  const spireCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.068, 0.06, 10), b.brass);
  spireCollar.position.y = 4.45;
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.022, 0.28, 8), b.titanium);
  antenna.position.y = 4.60;
  const apexBead = new THREE.Mesh(new THREE.SphereGeometry(0.030, 10, 8), cyanGlow);
  apexBead.position.y = 4.75;
  const apexHalo = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.72, 16, 1, true), haloBeamMat);
  apexHalo.position.y = 5.11;
  apexHalo.rotation.x = Math.PI;
  apexHalo.renderOrder = 4;
  tower.add(spireCollar, antenna, apexBead, apexHalo);

  // ---------------------------------------------------------------------------
  // 9. ZERO-GC KINEMATIC ANIMATION LOOP
  // ---------------------------------------------------------------------------
  const animRoot = new THREE.Group();
  animRoot.userData.noMerge = true;
  tower.add(animRoot);

  addAnimatedGroup(animRoot, ({ elapsed }) => {
    const t = elapsed + phaseOffset;

    // Counter-rotating double helix coolant coils & internal axial turbine
    helixGroup.rotation.y = t * 0.92;
    turbineGroup.rotation.y = -t * 1.95;

    // Thermal scan ring gliding smoothly up & down the glass chamber
    scanRing.position.y = 1.84 + Math.sin(t * 1.35) * 1.05;

    // Spiral rising frost/LN2 telemetry bubbles (zero allocations)
    for (let i = 0; i < bubbleCount; i++) {
      const p = (bubblePhases[i] + t * 0.22) % 1;
      const ba = p * Math.PI * 4.5 + i * 1.3;
      const br = bubbleRadii[i];
      bubbleNodes[i].position.set(Math.cos(ba) * br, 0.68 + p * 2.34, Math.sin(ba) * br);
    }

    // Gentle living oscillation on analog pressure & temp needles
    if (needlePivots[0]) needlePivots[0].rotation.z = -0.35 + Math.sin(t * 1.15) * 0.16;
    if (needlePivots[1]) needlePivots[1].rotation.z = 0.28 + Math.cos(t * 1.65) * 0.22;

    // Rotating anemometer sensor vane ring
    anemoGroup.rotation.y = t * 0.68;

    // Astrolabe gimbal & bobbing cryo crystal core
    crystalCore.rotation.y = t * 1.25;
    crystalCore.position.y = 4.24 + Math.sin(t * 2.1) * 0.032;
    gRingInner.rotation.x = t * 0.72;
    gRingInner.rotation.y = t * 0.45;
    gRingOuter.rotation.y = -t * 0.58;
    gRingOuter.rotation.z = Math.sin(t * 0.5) * 0.35;
  });

  parent.add(tower);
}
