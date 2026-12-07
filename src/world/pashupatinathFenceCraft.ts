import * as THREE from 'three';
import { weldLatheSeamNormals } from './janakiMandirCraft';
import { PASHUPATI_COMPLEX } from './pashupatinathData';
import { PashupatinathPbrMaterials } from './pashupatinathTextures';

interface FenceBaySpec {
  cx: number;
  cz: number;
  len: number;
  rotY: number;
}

interface FencePillarSpec {
  x: number;
  z: number;
  rotY: number;
  isCorner: boolean;
  isTerminal: boolean;
}

export function createUvScaledBox(
  w: number,
  h: number,
  d: number,
  tileU = 1.0,
  tileV = 1.0,
): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.getAttribute('uv');
  const norm = geo.getAttribute('normal');
  if (!uv || !norm) return geo;

  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    let su = 1;
    let sv = 1;
    if (nx > 0.5) {
      su = d / tileU;
      sv = h / tileV;
    } else if (ny > 0.5) {
      su = w / tileU;
      sv = d / tileV;
    } else {
      su = w / tileU;
      sv = h / tileV;
    }
    uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  }
  uv.needsUpdate = true;
  return geo;
}

/**
 * Watertight 4-sided concave-flared Newari Jhingati pagoda roof cap for perimeter pillars
 * with Kuna swept corner eaves, standing tile ribs, a closed ridge cap, solid fascia thickness,
 * and a contoured underside soffit that seals cleanly all the way to the upturned corner tips.
 */
export function createSquareConcavePagodaCapGeo(
  outerHalf = 0.41,
  innerHalf = 0.085,
  height = 0.34,
  cornerLift = 0.055,
  ribCount = 6,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const uSegs = 12;
  const ringSegs = 7;
  const eaveThickness = Math.max(0.024, Math.min(0.09, outerHalf * 0.075));
  const innerBotHalf = Math.min(outerHalf * 0.58, Math.max(innerHalf * 1.15, outerHalf * 0.45));

  const evalTopY = (sNorm: number, v: number): number => {
    const bell = eaveThickness + (height - eaveThickness) * (1 - Math.pow(v, 0.72));
    const lift = Math.pow(Math.abs(sNorm), 2.2) * Math.pow(v, 1.75) * cornerLift;
    return bell + lift;
  };
  const evalRib = (i: number, v: number): number =>
    Math.abs(Math.sin((i / uSegs) * Math.PI * ribCount)) * 0.008 * v;

  const sidePoint = (side: number, s: number, h: number): [number, number] => {
    if (side === 0) return [s * h, h];
    if (side === 1) return [-s * h, -h];
    if (side === 2) return [h, -s * h];
    return [-h, s * h];
  };

  for (let side = 0; side < 4; side++) {
    // 1. Upper sloped & ribbed roof skin
    const baseOffset = positions.length / 3;
    for (let r = 0; r <= ringSegs; r++) {
      const v = r / ringSegs;
      const h = THREE.MathUtils.lerp(innerHalf, outerHalf, v);
      for (let i = 0; i <= uSegs; i++) {
        const s = (i / uSegs) * 2 - 1;
        const [x, z] = sidePoint(side, s, h);
        positions.push(x, evalTopY(s, v) + evalRib(i, v), z);
        uvs.push(i / uSegs, v * 1.4);
      }
    }

    const rowStride = uSegs + 1;
    for (let r = 0; r < ringSegs; r++) {
      for (let i = 0; i < uSegs; i++) {
        const a = baseOffset + r * rowStride + i;
        const b = a + 1;
        const c = a + rowStride;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    // 2. Contoured underside soffit sweeping from inner seat (y=0) up to outer fascia bottom
    const botOffset = positions.length / 3;
    for (let r = 0; r <= ringSegs; r++) {
      const v = r / ringSegs;
      const h = THREE.MathUtils.lerp(innerBotHalf, outerHalf, v);
      for (let i = 0; i <= uSegs; i++) {
        const s = (i / uSegs) * 2 - 1;
        const [x, z] = sidePoint(side, s, h);
        const outerBotY = evalTopY(s, 1) + evalRib(i, 1) - eaveThickness;
        positions.push(x, outerBotY * Math.pow(v, 1.45), z);
        uvs.push(i / uSegs, v);
      }
    }

    for (let r = 0; r < ringSegs; r++) {
      for (let i = 0; i < uSegs; i++) {
        const a = botOffset + r * rowStride + i;
        const b = a + 1;
        const c = a + rowStride;
        const d = c + 1;
        indices.push(a, b, c, b, d, c);
      }
    }

    // 3. Solid outer fascia rim closing top & bottom eave edges cleanly
    const rimTopStart = positions.length / 3;
    for (let i = 0; i <= uSegs; i++) {
      const s = (i / uSegs) * 2 - 1;
      const [x, z] = sidePoint(side, s, outerHalf);
      positions.push(x, evalTopY(s, 1) + evalRib(i, 1), z);
      uvs.push(i / uSegs, 1);
    }
    const rimBotStart = positions.length / 3;
    for (let i = 0; i <= uSegs; i++) {
      const s = (i / uSegs) * 2 - 1;
      const [x, z] = sidePoint(side, s, outerHalf);
      positions.push(x, evalTopY(s, 1) + evalRib(i, 1) - eaveThickness, z);
      uvs.push(i / uSegs, 0);
    }
    for (let i = 0; i < uSegs; i++) {
      const t0 = rimTopStart + i;
      const t1 = t0 + 1;
      const b0 = rimBotStart + i;
      const b1 = b0 + 1;
      indices.push(t0, b0, t1, t1, b0, b1);
    }
  }

  // Closed flat ridge cap at y = height (supporting Kalash Gajur)
  const capOff = positions.length / 3;
  positions.push(
    -innerHalf, height, -innerHalf,
    innerHalf, height, -innerHalf,
    innerHalf, height, innerHalf,
    -innerHalf, height, innerHalf,
  );
  uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
  indices.push(capOff, capOff + 2, capOff + 1, capOff, capOff + 3, capOff + 2);

  // Closed flat center soffit seat at y = 0 (meeting pilWoodPlate cleanly)
  const botOff = positions.length / 3;
  positions.push(
    -innerBotHalf, 0, -innerBotHalf,
    innerBotHalf, 0, -innerBotHalf,
    innerBotHalf, 0, innerBotHalf,
    -innerBotHalf, 0, innerBotHalf,
  );
  uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
  indices.push(botOff, botOff + 1, botOff + 2, botOff, botOff + 2, botOff + 3);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Watertight 16-segment turned golden Kalash-Chaitya pillar finial.
 */
export function createPillarKalashGajurGeo(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.088, 0.0),
    new THREE.Vector2(0.094, 0.022),
    new THREE.Vector2(0.072, 0.044),
    new THREE.Vector2(0.054, 0.062),
    new THREE.Vector2(0.086, 0.098),
    new THREE.Vector2(0.092, 0.132),
    new THREE.Vector2(0.068, 0.165),
    new THREE.Vector2(0.036, 0.188),
    new THREE.Vector2(0.056, 0.212),
    new THREE.Vector2(0.042, 0.236),
    new THREE.Vector2(0.052, 0.262),
    new THREE.Vector2(0.028, 0.296),
    new THREE.Vector2(0.036, 0.318),
    new THREE.Vector2(0.015, 0.365),
    new THREE.Vector2(0.004, 0.430),
    new THREE.Vector2(0.0, 0.440),
  ];
  const geo = new THREE.LatheGeometry(pts, 16);
  weldLatheSeamNormals(geo, 16);
  return geo;
}

/**
 * Cast-bronze hanging corner Kinkini bell drop under each pillar's pagoda eaves.
 */
export function createCornerKinkiniBellGeo(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.086),
    new THREE.Vector2(0.008, 0.082),
    new THREE.Vector2(0.013, 0.070),
    new THREE.Vector2(0.017, 0.056),
    new THREE.Vector2(0.021, 0.044),
    new THREE.Vector2(0.024, 0.032),
    new THREE.Vector2(0.027, 0.020),
    new THREE.Vector2(0.033, 0.009),
    new THREE.Vector2(0.037, 0.003),
    new THREE.Vector2(0.032, 0.0),
    new THREE.Vector2(0.024, 0.005),
    new THREE.Vector2(0.016, 0.022),
    new THREE.Vector2(0.009, 0.014),
    new THREE.Vector2(0.008, -0.016),
    new THREE.Vector2(0.0, -0.024),
  ];
  const geo = new THREE.LatheGeometry(pts, 24);
  weldLatheSeamNormals(geo, 24);
  return geo;
}

/**
 * Turned bronze baluster waist collar encircling vertical iron pickets.
 */
export function createPicketBronzeCollarGeo(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.016, -0.055),
    new THREE.Vector2(0.030, -0.042),
    new THREE.Vector2(0.026, -0.024),
    new THREE.Vector2(0.038, 0.0),
    new THREE.Vector2(0.026, 0.024),
    new THREE.Vector2(0.030, 0.042),
    new THREE.Vector2(0.016, 0.055),
  ];
  const geo = new THREE.LatheGeometry(pts, 10);
  weldLatheSeamNormals(geo, 10);
  return geo;
}

/**
 * Leaf-shaped halberd spearhead finial crowning wrought-iron pickets.
 */
export function createSpearheadFinialGeo(tall = true): THREE.BufferGeometry {
  const s = tall ? 1.0 : 0.68;
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(0.034 * s, 0.035 * s, 0.044 * s, 0.085 * s);
  shape.quadraticCurveTo(0.028 * s, 0.145 * s, 0, 0.230 * s);
  shape.quadraticCurveTo(-0.028 * s, 0.145 * s, -0.044 * s, 0.085 * s);
  shape.quadraticCurveTo(-0.034 * s, 0.035 * s, 0, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -0.008);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Continuous forged S-scroll side prong pair for central bay Trishul crests.
 */
export function createTrishulSideProngGeo(): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.125, 0.21, 0),
    new THREE.Vector3(-0.145, 0.07, 0),
    new THREE.Vector3(-0.095, -0.03, 0),
    new THREE.Vector3(0, -0.055, 0),
    new THREE.Vector3(0.095, -0.03, 0),
    new THREE.Vector3(0.145, 0.07, 0),
    new THREE.Vector3(0.125, 0.21, 0),
  ]);
  return new THREE.TubeGeometry(curve, 22, 0.015, 7, false);
}

/**
 * Watertight hourglass Damaru drum geometry tied at the waist of each bay medallion Trishul.
 */
export function createDamaruGeo(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -0.068),
    new THREE.Vector2(0.048, -0.068),
    new THREE.Vector2(0.052, -0.052),
    new THREE.Vector2(0.018, -0.008),
    new THREE.Vector2(0.018, 0.008),
    new THREE.Vector2(0.052, 0.052),
    new THREE.Vector2(0.048, 0.068),
    new THREE.Vector2(0.0, 0.068),
  ];
  const geo = new THREE.LatheGeometry(pts, 12);
  weldLatheSeamNormals(geo, 12);
  return geo;
}

/**
 * Builds the ultra-detailed Nepali heritage perimeter fence surrounding the West, North, and South
 * edges of the 108m x 124m Pashupatinath courtyard.
 *
 * Key guarantees:
 * - West gate gap spans Z in [-6.38 .. +6.38], N/S gate gaps span X in [-4.96 .. +4.96],
 *   leaving a clean 0.16m–0.20m reveal clear of all gatehouse plinths and walls (zero clipping).
 * - Corner junctions are deduplicated to 1 slightly grander pillar (no duplicate overlapping meshes).
 * - Masonry bays are trimmed cleanly to each pillar's brick dado face (zero slab-through-pillar intersections).
 * - Replaces flat 4-sided cones with bespoke concave Newari Jhingati pagoda caps, hanging bronze
 *   Kinkini corner bells, Lathe-turned gold Kalash Gajurs, sandstone corner quoins, frieze scrollwork,
 *   halberd spearhead pickets, and central cast-bronze & gold Trishul-Damaru Dharma-Chakra medallions.
 */
interface FenceRunSpec {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  spans: Array<[number, number]>;
  isHorizontalZ: boolean;
}

interface FenceGateLinkSpec {
  cx: number;
  cz: number;
  len: number;
  rotY: number;
  picketX: number;
  picketZ: number;
}

function buildHeritagePerimeterFence(
  runs: FenceRunSpec[],
  gateLinks: FenceGateLinkSpec[],
  courtyardY: number,
  mats: PashupatinathPbrMaterials,
  name: string,
): THREE.Group {
  const group = new THREE.Group();
  group.name = name;

  const bays: FenceBaySpec[] = [];
  const pillarMap = new Map<string, FencePillarSpec>();

  const registerPillar = (
    x: number,
    z: number,
    rotY: number,
    isCorner: boolean,
    isTerminal: boolean,
  ) => {
    const key = `${Math.round(x * 10)},${Math.round(z * 10)}`;
    const existing = pillarMap.get(key);
    if (existing) {
      existing.isCorner = existing.isCorner || isCorner;
      existing.isTerminal = existing.isTerminal || isTerminal;
      return;
    }
    pillarMap.set(key, { x, z, rotY, isCorner, isTerminal });
  };

  for (const run of runs) {
    const totalLen = Math.hypot(run.x2 - run.x1, run.z2 - run.z1);
    const dirX = (run.x2 - run.x1) / totalLen;
    const dirZ = (run.z2 - run.z1) / totalLen;
    const rotY = run.isHorizontalZ ? 0 : -Math.PI * 0.5;

    for (const [s0, s1] of run.spans) {
      const span = s1 - s0;
      if (span < 1.2) continue;

      const bayCount = Math.max(1, Math.round(span / 4.25));
      for (let b = 0; b <= bayCount; b++) {
        const d = s0 + (b / bayCount) * span;
        const px = run.x1 + dirX * d;
        const pz = run.z1 + dirZ * d;
        const atOuterEnd =
          (b === 0 && Math.abs(d) < 0.01) ||
          (b === bayCount && Math.abs(d - totalLen) < 0.01);
        const atGateEnd =
          (b === 0 && s0 > 0.01) ||
          (b === bayCount && s1 < totalLen - 0.01);
        registerPillar(px, pz, rotY, atOuterEnd, atGateEnd);

        if (b < bayCount) {
          const b0 = d;
          const b1 = s0 + ((b + 1) / bayCount) * span;
          const bMid = (b0 + b1) * 0.5;
          bays.push({
            cx: run.x1 + dirX * bMid,
            cz: run.z1 + dirZ * bMid,
            len: b1 - b0,
            rotY,
          });
        }
      }
    }
  }

  const pillars = Array.from(pillarMap.values());

  // =========================================================================
  // 1. MULTI-TIER MASONRY DWARF WALL BAYS (strictly trimmed to each bay span)
  // =========================================================================
  const bayGeoCache = new Map<
    string,
    {
      curbGeo: THREE.BoxGeometry;
      brickWallGeo: THREE.BoxGeometry;
      sootPanelGeo: THREE.BoxGeometry;
      copingLowerGeo: THREE.BoxGeometry;
      copingUpperGeo: THREE.BoxGeometry;
      sillIronGeo: THREE.BoxGeometry;
      railLowerGeo: THREE.BoxGeometry;
      railMidGeo: THREE.BoxGeometry;
      railUpperGeo: THREE.BoxGeometry;
      railTopGeo: THREE.BoxGeometry;
    }
  >();

  const midPilasterGeo = createUvScaledBox(0.24, 0.482, 0.46, 0.7, 0.7);
  const midPilasterBaseGeo = new THREE.BoxGeometry(0.30, 0.142, 0.59);
  const midPilasterCapGeo = new THREE.BoxGeometry(0.30, 0.052, 0.50);

  const getBayGeos = (bayLen: number) => {
    const key = bayLen.toFixed(3);
    const hit = bayGeoCache.get(key);
    if (hit) return hit;

    const curbLen = Math.max(0.8, bayLen - 0.62); // meets 0.62 pillar basalt base flush
    const wallLen = Math.max(0.8, bayLen - 0.50); // meets 0.50 pillar brick dado flush
    const panelLen = Math.max(0.3, (wallLen - 0.24) * 0.5 - 0.16);
    const ironLen = Math.max(0.8, bayLen - 0.43); // seats 5mm cleanly into 0.44 plaster shaft (zero gaps)

    const entry = {
      curbGeo: createUvScaledBox(curbLen, 0.13, 0.56, 1.0, 0.6),
      brickWallGeo: createUvScaledBox(wallLen, 0.48, 0.42, 0.9, 0.6),
      sootPanelGeo: createUvScaledBox(panelLen, 0.30, 0.028, 0.8, 0.6),
      copingLowerGeo: createUvScaledBox(wallLen, 0.085, 0.48, 1.0, 0.5),
      copingUpperGeo: createUvScaledBox(wallLen, 0.055, 0.44, 1.0, 0.5),
      sillIronGeo: new THREE.BoxGeometry(wallLen, 0.042, 0.10),
      railLowerGeo: new THREE.BoxGeometry(ironLen, 0.044, 0.058),
      railMidGeo: new THREE.BoxGeometry(ironLen, 0.038, 0.052),
      railUpperGeo: new THREE.BoxGeometry(ironLen, 0.038, 0.052),
      railTopGeo: new THREE.BoxGeometry(ironLen, 0.048, 0.064),
    };
    bayGeoCache.set(key, entry);
    return entry;
  };

  for (const bay of bays) {
    const g = getBayGeos(bay.len);
    const bayGroup = new THREE.Group();
    bayGroup.position.set(bay.cx, courtyardY, bay.cz);
    bayGroup.rotation.y = bay.rotY;

    const curb = new THREE.Mesh(g.curbGeo, mats.blackBasaltMat);
    curb.position.y = 0.065;
    curb.receiveShadow = true;

    const wall = new THREE.Mesh(g.brickWallGeo, mats.dachiAppaBrickMat);
    wall.position.y = 0.37;
    wall.castShadow = true;
    wall.receiveShadow = true;

    const midPil = new THREE.Mesh(midPilasterGeo, mats.sandstoneCopingMat);
    midPil.position.y = 0.376;

    const midPilBase = new THREE.Mesh(midPilasterBaseGeo, mats.blackBasaltMat);
    midPilBase.position.y = 0.071;

    const midPilCap = new THREE.Mesh(midPilasterCapGeo, mats.granitePlinthMat);
    midPilCap.position.y = 0.642;

    const coping1 = new THREE.Mesh(g.copingLowerGeo, mats.sandstoneCopingMat);
    coping1.position.y = 0.6525;
    coping1.receiveShadow = true;

    const coping2 = new THREE.Mesh(g.copingUpperGeo, mats.granitePlinthMat);
    coping2.position.y = 0.7225;
    coping2.receiveShadow = true;

    const sillBar = new THREE.Mesh(g.sillIronGeo, mats.wroughtIronMat);
    sillBar.position.y = 0.771;

    // 4 double-sided recessed Dachi-Appa soot dado panels flanking the central sandstone pilaster
    const wallSpan = bay.len - 0.50;
    const panelOffsetX = (wallSpan * 0.5 + 0.12) * 0.5;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const panel = new THREE.Mesh(g.sootPanelGeo, mats.dachiAppaSootMat);
        panel.position.set(sx * panelOffsetX, 0.37, sz * 0.214);
        bayGroup.add(panel);
      }
    }

    // 4 Horizontal Wrought-Iron Grille Rails framing top & bottom filigree friezes
    const railLow = new THREE.Mesh(g.railLowerGeo, mats.wroughtIronMat);
    railLow.position.y = 0.88;
    const railFriezeLow = new THREE.Mesh(g.railMidGeo, mats.wroughtIronMat);
    railFriezeLow.position.y = 1.09;
    const railFriezeHigh = new THREE.Mesh(g.railUpperGeo, mats.wroughtIronMat);
    railFriezeHigh.position.y = 2.13;
    const railTop = new THREE.Mesh(g.railTopGeo, mats.wroughtIronMat);
    railTop.position.y = 2.34;

    bayGroup.add(
      curb,
      wall,
      midPil,
      midPilBase,
      midPilCap,
      coping1,
      coping2,
      sillBar,
      railLow,
      railFriezeLow,
      railFriezeHigh,
      railTop,
    );
    group.add(bayGroup);
  }

  // Gate-link connector bays closing the reveal between terminal fence pillars and gatehouse shoulders
  const linkPickets: Array<{ x: number; z: number; rotY: number; tall: boolean }> = [];
  const linkFriezeRings: Array<{ x: number; z: number; y: number; rotY: number }> = [];
  const addGateLinkConnector = (
    cx: number,
    cz: number,
    len: number,
    rotY: number,
    picketX: number,
    picketZ: number,
  ) => {
    const link = new THREE.Group();
    link.position.set(cx, courtyardY, cz);
    link.rotation.y = rotY;

    const curb = new THREE.Mesh(
      createUvScaledBox(len, 0.13, 0.56, 1.0, 0.6),
      mats.blackBasaltMat,
    );
    curb.position.y = 0.065;
    curb.receiveShadow = true;

    const wall = new THREE.Mesh(
      createUvScaledBox(len, 0.48, 0.42, 0.9, 0.6),
      mats.dachiAppaBrickMat,
    );
    wall.position.y = 0.37;
    wall.castShadow = true;
    wall.receiveShadow = true;

    const coping1 = new THREE.Mesh(
      createUvScaledBox(len, 0.085, 0.48, 1.0, 0.5),
      mats.sandstoneCopingMat,
    );
    coping1.position.y = 0.6525;
    const coping2 = new THREE.Mesh(
      createUvScaledBox(len, 0.055, 0.44, 1.0, 0.5),
      mats.granitePlinthMat,
    );
    coping2.position.y = 0.7225;

    const sillBar = new THREE.Mesh(
      new THREE.BoxGeometry(len, 0.042, 0.10),
      mats.wroughtIronMat,
    );
    sillBar.position.y = 0.771;

    const railLow = new THREE.Mesh(new THREE.BoxGeometry(len, 0.044, 0.058), mats.wroughtIronMat);
    railLow.position.y = 0.88;
    const railFriezeLow = new THREE.Mesh(new THREE.BoxGeometry(len, 0.038, 0.052), mats.wroughtIronMat);
    railFriezeLow.position.y = 1.09;
    const railFriezeHigh = new THREE.Mesh(new THREE.BoxGeometry(len, 0.038, 0.052), mats.wroughtIronMat);
    railFriezeHigh.position.y = 2.13;
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(len, 0.048, 0.064), mats.wroughtIronMat);
    railTop.position.y = 2.34;

    link.add(
      curb,
      wall,
      coping1,
      coping2,
      sillBar,
      railLow,
      railFriezeLow,
      railFriezeHigh,
      railTop,
    );
    group.add(link);

    linkPickets.push({ x: picketX, z: picketZ, rotY, tall: true });
    linkFriezeRings.push({ x: picketX, z: picketZ, y: courtyardY + 0.985, rotY });
    linkFriezeRings.push({ x: picketX, z: picketZ, y: courtyardY + 2.235, rotY });
  };

  for (const gl of gateLinks) {
    addGateLinkConnector(gl.cx, gl.cz, gl.len, gl.rotY, gl.picketX, gl.picketZ);
  }

  // =========================================================================
  // 2. INSTANCED ULTRA-DETAILED HERITAGE PAGODA PILLARS (Deduped)
  // =========================================================================
  const pCount = pillars.length;
  const dummy = new THREE.Object3D();

  const pilBasaltInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.62, 0.15, 0.62),
    mats.blackBasaltMat,
    pCount,
  );
  pilBasaltInst.receiveShadow = true;

  const pilCollarBaseInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.56, 0.09, 0.56),
    mats.granitePlinthMat,
    pCount,
  );

  const pilBrickDadoInst = new THREE.InstancedMesh(
    createUvScaledBox(0.50, 0.50, 0.50, 0.85, 0.85),
    mats.dachiAppaBrickMat,
    pCount,
  );
  pilBrickDadoInst.castShadow = true;
  pilBrickDadoInst.receiveShadow = true;

  const pilCopingCollarInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.56, 0.07, 0.56),
    mats.sandstoneCopingMat,
    pCount,
  );

  const pilShaftInst = new THREE.InstancedMesh(
    createUvScaledBox(0.44, 1.68, 0.44, 1.1, 1.1),
    mats.whitePlasterMat,
    pCount,
  );
  pilShaftInst.castShadow = true;
  pilShaftInst.receiveShadow = true;

  const pilNeckStoneInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.52, 0.07, 0.52),
    mats.granitePlinthMat,
    pCount,
  );

  const pilWoodPlateInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.56, 0.09, 0.56),
    mats.carvedSalWoodMat,
    pCount,
  );

  const pilSoffitInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.66, 0.04, 0.66),
    mats.carvedSalWoodMat,
    pCount,
  );

  const pilPagodaRoofInst = new THREE.InstancedMesh(
    createSquareConcavePagodaCapGeo(0.43, 0.088, 0.34, 0.060, 6),
    mats.jhingatiTileMat,
    pCount,
  );
  pilPagodaRoofInst.castShadow = true;

  const pilGajurInst = new THREE.InstancedMesh(
    createPillarKalashGajurGeo(),
    mats.castGoldSculptureMat,
    pCount,
  );
  pilGajurInst.castShadow = true;

  // 4 corner sandstone quoin strips per pillar + 4 hanging corner Kinkini bells + 12 dentil brackets + 2 lotus plaques
  const quoinInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.056, 1.66, 0.056),
    mats.sandstoneCopingMat,
    pCount * 4,
  );
  const kinkiniInst = new THREE.InstancedMesh(
    createCornerKinkiniBellGeo(),
    mats.agedBronzeMat,
    pCount * 4,
  );
  const dentilInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.046, 0.072, 0.064),
    mats.carvedSalWoodMat,
    pCount * 12,
  );
  const plaqueFrameInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.115, 0.115, 0.022, 8),
    mats.agedBronzeMat,
    pCount * 2,
  );
  const plaqueBossGeo = new THREE.SphereGeometry(0.062, 10, 8);
  plaqueBossGeo.scale(1, 0.55, 1);
  const plaqueBossInst = new THREE.InstancedMesh(
    plaqueBossGeo,
    mats.castGoldSculptureMat,
    pCount * 2,
  );

  let qIdx = 0;
  let kIdx = 0;
  let dIdx = 0;
  let plIdx = 0;

  for (let i = 0; i < pCount; i++) {
    const p = pillars[i];
    const scaleXZ = p.isCorner ? 1.12 : p.isTerminal ? 1.06 : 1.0;

    dummy.scale.set(scaleXZ, 1, scaleXZ);
    dummy.rotation.set(0, p.rotY, 0);

    dummy.position.set(p.x, courtyardY + 0.075, p.z);
    dummy.updateMatrix();
    pilBasaltInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.x, courtyardY + 0.195, p.z);
    dummy.updateMatrix();
    pilCollarBaseInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.x, courtyardY + 0.49, p.z);
    dummy.updateMatrix();
    pilBrickDadoInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.x, courtyardY + 0.775, p.z);
    dummy.updateMatrix();
    pilCopingCollarInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.x, courtyardY + 1.65, p.z);
    dummy.updateMatrix();
    pilShaftInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.x, courtyardY + 2.525, p.z);
    dummy.updateMatrix();
    pilNeckStoneInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.x, courtyardY + 2.605, p.z);
    dummy.updateMatrix();
    pilWoodPlateInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.x, courtyardY + 2.65, p.z);
    dummy.updateMatrix();
    pilSoffitInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.x, courtyardY + 2.66, p.z);
    dummy.updateMatrix();
    pilPagodaRoofInst.setMatrixAt(i, dummy.matrix);

    dummy.scale.setScalar(p.isCorner ? 1.10 : 1.0);
    dummy.position.set(p.x, courtyardY + 2.995, p.z);
    dummy.updateMatrix();
    pilGajurInst.setMatrixAt(i, dummy.matrix);

    // 4 Corner Sandstone Quoin Strips & 4 Corner Hanging Bronze Kinkini Bells
    const qOff = 0.205 * scaleXZ;
    const bellOff = 0.378 * scaleXZ;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        dummy.scale.set(1, 1, 1);
        dummy.rotation.set(0, p.rotY, 0);
        const rx = sx * qOff * Math.cos(p.rotY) + sz * qOff * Math.sin(p.rotY);
        const rz = -sx * qOff * Math.sin(p.rotY) + sz * qOff * Math.cos(p.rotY);
        dummy.position.set(p.x + rx, courtyardY + 1.65, p.z + rz);
        dummy.updateMatrix();
        quoinInst.setMatrixAt(qIdx++, dummy.matrix);

        const bx = sx * bellOff * Math.cos(p.rotY) + sz * bellOff * Math.sin(p.rotY);
        const bz = -sx * bellOff * Math.sin(p.rotY) + sz * bellOff * Math.cos(p.rotY);
        dummy.rotation.set(0, 0, 0);
        dummy.position.set(p.x + bx, courtyardY + 2.577, p.z + bz);
        dummy.updateMatrix();
        kinkiniInst.setMatrixAt(kIdx++, dummy.matrix);
      }
    }

    // 12 Carved Sal-Wood Dentil Brackets under pillar architrave (3 per side)
    const dentilPush = 0.256 * scaleXZ;
    for (let side = 0; side < 4; side++) {
      const sideRot = p.rotY + side * (Math.PI * 0.5);
      for (const tOff of [-0.14, 0, 0.14]) {
        const lx = tOff * scaleXZ;
        const lz = dentilPush;
        const wx = lx * Math.cos(sideRot) + lz * Math.sin(sideRot);
        const wz = -lx * Math.sin(sideRot) + lz * Math.cos(sideRot);
        dummy.scale.set(1, 1, 1);
        dummy.rotation.set(0, sideRot, 0);
        dummy.position.set(p.x + wx, courtyardY + 2.55, p.z + wz);
        dummy.updateMatrix();
        dentilInst.setMatrixAt(dIdx++, dummy.matrix);
      }
    }

    // 2 Front & Back Ashtamangala Bronze & Gold Medallion Plaques at shaft center (y = 1.66)
    for (const sz of [-1, 1]) {
      const nOff = sz * 0.228 * scaleXZ;
      const fx = nOff * Math.sin(p.rotY);
      const fz = nOff * Math.cos(p.rotY);
      dummy.scale.set(1, 1, 1);
      dummy.rotation.set(sz > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, 0, 0);
      // Apply pillar Y rotation manually for plaque orientation:
      const q = new THREE.Quaternion()
        .setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.rotY)
        .multiply(
          new THREE.Quaternion().setFromAxisAngle(
            new THREE.Vector3(1, 0, 0),
            sz > 0 ? Math.PI * 0.5 : -Math.PI * 0.5,
          ),
        );
      dummy.quaternion.copy(q);
      dummy.position.set(p.x + fx, courtyardY + 1.66, p.z + fz);
      dummy.updateMatrix();
      plaqueFrameInst.setMatrixAt(plIdx, dummy.matrix);

      const bOff = sz * 0.242 * scaleXZ;
      dummy.position.set(
        p.x + bOff * Math.sin(p.rotY),
        courtyardY + 1.66,
        p.z + bOff * Math.cos(p.rotY),
      );
      dummy.updateMatrix();
      plaqueBossInst.setMatrixAt(plIdx, dummy.matrix);
      plIdx++;
    }
  }

  for (const inst of [
    pilBasaltInst,
    pilCollarBaseInst,
    pilBrickDadoInst,
    pilCopingCollarInst,
    pilShaftInst,
    pilNeckStoneInst,
    pilWoodPlateInst,
    pilSoffitInst,
    pilPagodaRoofInst,
    pilGajurInst,
    quoinInst,
    kinkiniInst,
    dentilInst,
    plaqueFrameInst,
    plaqueBossInst,
  ]) {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  }

  // =========================================================================
  // 3. ORNATE WROUGHT-IRON PICKETS, SCROLLWORK FRIEZES & TRISHUL MEDALLIONS
  // =========================================================================
  const bayCount = bays.length;
  const picketsPerBaySide = 4; // 4 left + 4 right + 2 short center stanchions = 10 positions
  const picketTallPositions: Array<{ x: number; z: number; rotY: number; tall: boolean }> = [
    ...linkPickets,
  ];
  const centerStanchions: Array<{ x: number; z: number; rotY: number }> = [];
  const friezeRingPositions: Array<{ x: number; z: number; y: number; rotY: number }> = [
    ...linkFriezeRings,
  ];

  for (const bay of bays) {
    const halfClear = (bay.len - 0.54) * 0.5;
    const cosR = Math.cos(bay.rotY);
    const sinR = Math.sin(bay.rotY);

    // Vertical forged pickets outside central medallion (gap around center +/-0.38m)
    const picketXOffsets: Array<{ x: number; tall: boolean }> = [];
    for (let k = 1; k <= picketsPerBaySide; k++) {
      const frac = 0.25 + (k - 1) * 0.19;
      const dist = Math.min(halfClear - 0.14, halfClear * frac + 0.14);
      const isTall = k % 2 === 1;
      picketXOffsets.push({ x: -dist, tall: isTall });
      picketXOffsets.push({ x: dist, tall: isTall });
    }
    for (const po of picketXOffsets) {
      picketTallPositions.push({
        x: bay.cx + po.x * cosR,
        z: bay.cz - po.x * sinR,
        rotY: bay.rotY,
        tall: po.tall,
      });
    }

    // Center upper/lower short stanchions anchoring central medallion cleanly into bottom & top rails
    centerStanchions.push({ x: bay.cx, z: bay.cz, rotY: bay.rotY });

    // Top & bottom scrollwork frieze rings (10 cells along each bay)
    const ringCount = 10;
    const usableSpan = bay.len - 0.72;
    for (let r = 0; r < ringCount; r++) {
      const rx = -usableSpan * 0.5 + ((r + 0.5) / ringCount) * usableSpan;
      const wx = bay.cx + rx * cosR;
      const wz = bay.cz - rx * sinR;
      friezeRingPositions.push({ x: wx, z: wz, y: courtyardY + 0.985, rotY: bay.rotY });
      friezeRingPositions.push({ x: wx, z: wz, y: courtyardY + 2.235, rotY: bay.rotY });
    }
  }

  // 3A. Full-height Pickets + Bronze Mid-Collars + Finials
  const mainPicketInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.018, 0.022, 1.56, 8),
    mats.wroughtIronMat,
    picketTallPositions.length,
  );
  const tallPicketCount = picketTallPositions.filter((p) => p.tall).length;
  const shortPicketCount = picketTallPositions.length - tallPicketCount;

  const tallSpearInst = new THREE.InstancedMesh(
    createSpearheadFinialGeo(true),
    mats.wroughtIronMat,
    tallPicketCount,
  );
  const shortSpearInst = new THREE.InstancedMesh(
    createSpearheadFinialGeo(false),
    mats.agedBronzeMat,
    shortPicketCount,
  );
  const picketCollarInst = new THREE.InstancedMesh(
    createPicketBronzeCollarGeo(),
    mats.agedBronzeMat,
    picketTallPositions.length,
  );

  let tsIdx = 0;
  let ssIdx = 0;
  for (let i = 0; i < picketTallPositions.length; i++) {
    const pk = picketTallPositions[i];
    dummy.scale.set(1, pk.tall ? 1.04 : 0.96, 1);
    dummy.rotation.set(0, pk.rotY, 0);
    dummy.position.set(pk.x, courtyardY + (pk.tall ? 1.69 : 1.63), pk.z);
    dummy.updateMatrix();
    mainPicketInst.setMatrixAt(i, dummy.matrix);

    dummy.scale.set(1, 1, 1);
    dummy.position.set(pk.x, courtyardY + 1.61, pk.z);
    dummy.updateMatrix();
    picketCollarInst.setMatrixAt(i, dummy.matrix);

    if (pk.tall) {
      dummy.position.set(pk.x, courtyardY + 2.49, pk.z);
      dummy.updateMatrix();
      tallSpearInst.setMatrixAt(tsIdx++, dummy.matrix);
    } else {
      dummy.position.set(pk.x, courtyardY + 2.38, pk.z);
      dummy.updateMatrix();
      shortSpearInst.setMatrixAt(ssIdx++, dummy.matrix);
    }
  }

  // 3B. Center Bay Short Anchor Stanchions + Crown Trishul Spearheads
  const lowStanchionInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.022, 0.024, 0.38, 8),
    mats.wroughtIronMat,
    bayCount,
  );
  const highStanchionInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.022, 0.024, 0.42, 8),
    mats.wroughtIronMat,
    bayCount,
  );
  const crownSpearInst = new THREE.InstancedMesh(
    createSpearheadFinialGeo(true),
    mats.castGoldSculptureMat,
    bayCount,
  );

  // 3C. Top & Bottom Forged Scrollwork Frieze Rings + Vertical Iron Spindles + Cast-Bronze Rosette Bosses
  const friezeRingInst = new THREE.InstancedMesh(
    new THREE.TorusGeometry(0.084, 0.014, 6, 16),
    mats.wroughtIronMat,
    friezeRingPositions.length,
  );
  const friezePinInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.008, 0.008, 0.21, 6),
    mats.wroughtIronMat,
    friezeRingPositions.length,
  );
  const friezeBossInst = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.032, 0),
    mats.agedBronzeMat,
    friezeRingPositions.length,
  );
  for (let i = 0; i < friezeRingPositions.length; i++) {
    const fr = friezeRingPositions[i];
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, fr.rotY, 0);
    dummy.position.set(fr.x, fr.y, fr.z);
    dummy.updateMatrix();
    friezeRingInst.setMatrixAt(i, dummy.matrix);
    friezePinInst.setMatrixAt(i, dummy.matrix);
    friezeBossInst.setMatrixAt(i, dummy.matrix);
  }

  // 3D. Grand Central Cast-Bronze & Gold Dharma-Chakra / Trishul-Damaru Medallion in every Bay
  const medOuterIronInst = new THREE.InstancedMesh(
    new THREE.TorusGeometry(0.35, 0.026, 8, 24),
    mats.wroughtIronMat,
    bayCount,
  );
  const medGoldRingInst = new THREE.InstancedMesh(
    new THREE.TorusGeometry(0.285, 0.018, 8, 24),
    mats.gildedTrimMat,
    bayCount,
  );
  const medInnerBronzeInst = new THREE.InstancedMesh(
    new THREE.TorusGeometry(0.185, 0.015, 6, 18),
    mats.agedBronzeMat,
    bayCount,
  );
  const medTrishulShaftInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.014, 0.018, 0.70, 8),
    mats.castGoldSculptureMat,
    bayCount,
  );
  const medCrossBarInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.70, 0.018, 0.018),
    mats.agedBronzeMat,
    bayCount,
  );
  const medTrishulProngsInst = new THREE.InstancedMesh(
    createTrishulSideProngGeo(),
    mats.castGoldSculptureMat,
    bayCount,
  );
  const medTrishulTipInst = new THREE.InstancedMesh(
    createSpearheadFinialGeo(false),
    mats.castGoldSculptureMat,
    bayCount,
  );
  const medDamaruInst = new THREE.InstancedMesh(
    createDamaruGeo(),
    mats.agedBronzeMat,
    bayCount,
  );
  const medRubyBossInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.036, 10, 8),
    mats.crimsonTrimMat,
    bayCount,
  );
  // 4 radial diagonal wrought-iron anchor struts tying outer ring (r=0.35) cleanly into top/bottom rails
  const diagStrutInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.022, 0.42, 0.022),
    mats.wroughtIronMat,
    bayCount * 4,
  );
  // 8 radial lotus petals inside medallion ring (8 * bayCount)
  const petalGeo = new THREE.ConeGeometry(0.032, 0.095, 5);
  const medPetalInst = new THREE.InstancedMesh(petalGeo, mats.castGoldSculptureMat, bayCount * 8);

  let dsIdx = 0;
  let mpIdx = 0;

  for (let i = 0; i < bayCount; i++) {
    const b = bays[i];
    const medY = courtyardY + 1.61;

    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, b.rotY, 0);

    dummy.position.set(b.cx, courtyardY + 1.07, b.cz);
    dummy.updateMatrix();
    lowStanchionInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(b.cx, courtyardY + 2.15, b.cz);
    dummy.updateMatrix();
    highStanchionInst.setMatrixAt(i, dummy.matrix);

    dummy.scale.set(1.15, 1.15, 1.15);
    dummy.position.set(b.cx, courtyardY + 2.40, b.cz);
    dummy.updateMatrix();
    crownSpearInst.setMatrixAt(i, dummy.matrix);

    dummy.scale.set(1, 1, 1);
    dummy.position.set(b.cx, medY, b.cz);
    dummy.updateMatrix();
    medOuterIronInst.setMatrixAt(i, dummy.matrix);
    medGoldRingInst.setMatrixAt(i, dummy.matrix);
    medInnerBronzeInst.setMatrixAt(i, dummy.matrix);
    medTrishulShaftInst.setMatrixAt(i, dummy.matrix);
    medCrossBarInst.setMatrixAt(i, dummy.matrix);
    medRubyBossInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(b.cx, medY + 0.035, b.cz);
    dummy.updateMatrix();
    medTrishulProngsInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(b.cx, medY + 0.26, b.cz);
    dummy.updateMatrix();
    medTrishulTipInst.setMatrixAt(i, dummy.matrix);

    dummy.rotation.set(0, b.rotY, Math.PI * 0.28);
    dummy.position.set(b.cx, medY - 0.06, b.cz);
    dummy.updateMatrix();
    medDamaruInst.setMatrixAt(i, dummy.matrix);

    // 4 Radial diagonal anchor struts connecting outer ring (r=0.35) cleanly into top & bottom frieze rails (y=medY±0.52)
    const cosR = Math.cos(b.rotY);
    const sinR = Math.sin(b.rotY);
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        const localX = sx * 0.38;
        const localY = medY + sy * 0.38;
        dummy.scale.set(1, 1, 1);
        const q = new THREE.Quaternion()
          .setFromAxisAngle(new THREE.Vector3(0, 1, 0), b.rotY)
          .multiply(
            new THREE.Quaternion().setFromAxisAngle(
              new THREE.Vector3(0, 0, 1),
              -sx * sy * Math.PI * 0.25,
            ),
          );
        dummy.quaternion.copy(q);
        dummy.position.set(b.cx + localX * cosR, localY, b.cz - localX * sinR);
        dummy.updateMatrix();
        diagStrutInst.setMatrixAt(dsIdx++, dummy.matrix);
      }
    }

    // 8 Radial lotus petals between inner & outer rings
    for (let k = 0; k < 8; k++) {
      const ang = (k / 8) * Math.PI * 2 + Math.PI / 8;
      const rad = 0.232;
      const lx = Math.cos(ang) * rad;
      const ly = medY + Math.sin(ang) * rad;
      dummy.scale.set(1, 1, 0.55);
      const q = new THREE.Quaternion()
        .setFromAxisAngle(new THREE.Vector3(0, 1, 0), b.rotY)
        .multiply(
          new THREE.Quaternion().setFromAxisAngle(
            new THREE.Vector3(0, 0, 1),
            ang - Math.PI * 0.5,
          ),
        );
      dummy.quaternion.copy(q);
      dummy.position.set(b.cx + lx * cosR, ly, b.cz - lx * sinR);
      dummy.updateMatrix();
      medPetalInst.setMatrixAt(mpIdx++, dummy.matrix);
    }
  }

  for (const inst of [
    mainPicketInst,
    tallSpearInst,
    shortSpearInst,
    picketCollarInst,
    lowStanchionInst,
    highStanchionInst,
    crownSpearInst,
    friezeRingInst,
    friezePinInst,
    friezeBossInst,
    medOuterIronInst,
    medGoldRingInst,
    medInnerBronzeInst,
    medTrishulShaftInst,
    medCrossBarInst,
    medTrishulProngsInst,
    medTrishulTipInst,
    medDamaruInst,
    medRubyBossInst,
    diagStrutInst,
    medPetalInst,
  ]) {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  }

  return group;
}

export function buildDetailedPerimeterFence(
  halfX: number,
  halfZ: number,
  courtyardY: number,
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const runs: FenceRunSpec[] = [
    // West boundary (x = -54, z: -62..+62, gatehouse plinth spans z=[-5.86..+5.86] -> clear gap [-6.38..+6.38])
    { x1: -halfX, z1: -halfZ, x2: -halfX, z2: halfZ, spans: [[0, 55.62], [68.38, halfZ * 2]], isHorizontalZ: false },
    // North boundary (z = -62, x: -54..+54, gatehouse plinth spans x=[-4.48..+4.48] -> clear gap [-4.96..+4.96])
    { x1: -halfX, z1: -halfZ, x2: halfX, z2: -halfZ, spans: [[0, 49.04], [58.96, halfX * 2]], isHorizontalZ: true },
    // South boundary (z = +62, x: -54..+54, gatehouse plinth spans x=[-4.48..+4.48] -> clear gap [-4.96..+4.96])
    { x1: -halfX, z1: halfZ, x2: halfX, z2: halfZ, spans: [[0, 49.04], [58.96, halfX * 2]], isHorizontalZ: true },
  ];

  const gateLinks: FenceGateLinkSpec[] = [
    ...[-1, 1].map((sz) => ({
      cx: -halfX,
      cz: sz * 6.125,
      len: 0.48,
      rotY: -Math.PI * 0.5,
      picketX: -halfX,
      picketZ: sz * 6.038,
    })),
    ...[-halfZ, halfZ].flatMap((gz) =>
      [-1, 1].map((sx) => ({
        cx: sx * 4.725,
        cz: gz,
        len: 0.43,
        rotY: 0,
        picketX: sx * 4.634,
        picketZ: gz,
      })),
    ),
  ];

  return buildHeritagePerimeterFence(
    runs,
    gateLinks,
    courtyardY,
    mats,
    'PashupatinathDetailedPerimeterFence',
  );
}

/**
 * Builds matching Nepali heritage brick-and-iron perimeter fencing around the East Bank
 * Pandra Shivalaya precinct (North, South, East Sleshmantak border with central forest gate,
 * and Bagmati riverfront overlook with bridge & ghat stair openings).
 */
export function buildEastBankPerimeterFence(
  mats: PashupatinathPbrMaterials,
): THREE.Group {
  const c = PASHUPATI_COMPLEX;
  const fMinX = c.eastBankMinX - c.centerX + 0.65; // 70.15
  const fMaxX = c.eastBankMaxX - c.centerX - 0.30; // 92.20
  const fMinZ = c.eastBankMinZ - c.centerZ + 0.30; // -35.70
  const fMaxZ = c.eastBankMaxZ - c.centerZ - 0.30; // +35.70
  const spanX = fMaxX - fMinX; // 22.05
  const spanZ = fMaxZ - fMinZ; // 71.40
  const midZ = spanZ * 0.5; // 35.70

  const runs: FenceRunSpec[] = [
    // North boundary
    { x1: fMinX, z1: fMinZ, x2: fMaxX, z2: fMinZ, spans: [[0, spanX]], isHorizontalZ: true },
    // South boundary
    { x1: fMinX, z1: fMaxZ, x2: fMaxX, z2: fMaxZ, spans: [[0, spanX]], isHorizontalZ: true },
    // East Sleshmantak Forest boundary (central forest portal at z in [-2.35..+2.35])
    {
      x1: fMaxX,
      z1: fMinZ,
      x2: fMaxX,
      z2: fMaxZ,
      spans: [
        [0, midZ - 2.35],
        [midZ + 2.35, spanZ],
      ],
      isHorizontalZ: false,
    },
    // West Bagmati Riverfront overlook (open at bridge landing [-3.80..+3.80] and ghat stairs [-21..-15] & [+15..+21])
    {
      x1: fMinX,
      z1: fMinZ,
      x2: fMinX,
      z2: fMaxZ,
      spans: [
        [0, midZ - 21.0],
        [midZ - 15.0, midZ - 3.80],
        [midZ + 3.80, midZ + 15.0],
        [midZ + 21.0, spanZ],
      ],
      isHorizontalZ: false,
    },
  ];

  return buildHeritagePerimeterFence(
    runs,
    [],
    c.eastBankY,
    mats,
    'PashupatinathEastBankPerimeterFence',
  );
}
