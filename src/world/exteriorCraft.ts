import * as THREE from 'three';
import { ProceduralTextureSet } from './proceduralTextures';
import { sampleTerrainMeshHeight } from './mountainAndTerrain';
import { getCachedMaterial } from './meshOptimization';
import { groundHeightAt } from './worldLogic';

export interface ExteriorDetailsBuildResult {
  group: THREE.Group;
}

function createWayfinderPlaqueTexture(label: string, arrowDir: 'left' | 'right'): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#5a3d24';
  ctx.fillRect(0, 0, 256, 64);
  // Woodgrain horizontal streaks
  ctx.fillStyle = 'rgba(28, 16, 8, 0.28)';
  for (let y = 4; y < 64; y += 7) {
    ctx.fillRect(0, y, 256, 2);
  }
  ctx.strokeStyle = '#d4a652';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, 248, 56);

  ctx.fillStyle = '#f8ead0';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const text = arrowDir === 'left' ? `<- ${label}` : `${label} ->`;
  ctx.fillText(text, 128, 33);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Handcrafted roadside & valley exterior details:
 * - Sculpted Newari dry-stone & timber Chautara rest benches along scenic bends
 * - Cedar & copper-capped directional trail wayfinder fingerposts at road forks
 * - Mossy dry-stone curve curblets & stacked Himalayan trail cairns
 *
 * Strictly non-lantern (zero snapCategory === 'lantern', zero lights) and anchored
 * cleanly into terrain slopes with buried footings so nothing ever floats.
 */
export function createExteriorRoadsideCraft(
  textures: ProceduralTextureSet,
  terrainMesh?: THREE.Mesh,
): ExteriorDetailsBuildResult {
  const group = new THREE.Group();
  group.userData.snapCategory = 'exterior-craft-root';

  const getGroundY = (x: number, z: number): number =>
    terrainMesh ? sampleTerrainMeshHeight(terrainMesh, x, z) : groundHeightAt(x, z);

  const graniteMat = getCachedMaterial(textures, 'ext-granite-stone', () =>
    new THREE.MeshStandardMaterial({
      map: textures.cobbleMap,
      normalMap: textures.cobbleNormal,
      normalScale: new THREE.Vector2(0.72, 0.72),
      roughnessMap: textures.cobbleRough,
      aoMap: textures.cobbleAo,
      aoMapIntensity: 0.85,
      color: 0xc2bcb0,
      roughness: 0.92,
    }),
  );

  const sandstoneMat = getCachedMaterial(textures, 'ext-sandstone-cap', () =>
    new THREE.MeshStandardMaterial({
      map: textures.sandstoneMap,
      normalMap: textures.sandstoneNormal,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughnessMap: textures.sandstoneRough,
      aoMap: textures.sandstoneAo,
      aoMapIntensity: 0.85,
      color: 0xcfc7b6,
      roughness: 0.86,
    }),
  );

  const cedarMat = getCachedMaterial(textures, 'ext-cedar-timber', () =>
    new THREE.MeshStandardMaterial({
      map: textures.woodMap,
      normalMap: textures.woodNormal,
      normalScale: new THREE.Vector2(0.68, 0.68),
      color: 0x8b623f,
      roughness: 0.78,
    }),
  );

  const brassMat = getCachedMaterial(textures, 'ext-aged-brass', () =>
    new THREE.MeshStandardMaterial({
      color: 0xc99646,
      roughness: 0.34,
      metalness: 0.86,
    }),
  );

  const mossRockMat = getCachedMaterial(textures, 'ext-moss-cairn-rock', () =>
    new THREE.MeshStandardMaterial({
      map: textures.rockMap,
      normalMap: textures.rockNormal,
      normalScale: new THREE.Vector2(1.05, 1.05),
      roughnessMap: textures.rockRough,
      aoMap: textures.rockAo,
      aoMapIntensity: 0.85,
      color: 0xa6ab9c,
      roughness: 0.92,
    }),
  );

  const terracottaMat = getCachedMaterial(textures, 'ext-terracotta-pot', () =>
    new THREE.MeshStandardMaterial({
      map: textures.brickMap,
      normalMap: textures.brickNormal,
      color: 0xb46244,
      roughness: 0.82,
    }),
  );

  const shrubLeafMat = getCachedMaterial(textures, 'ext-planter-leaf', () =>
    new THREE.MeshStandardMaterial({
      color: 0x5c853a,
      roughness: 0.76,
    }),
  );

  const marigoldMat = getCachedMaterial(textures, 'ext-planter-marigold', () =>
    new THREE.MeshStandardMaterial({
      color: 0xf4a62a,
      roughness: 0.62,
    }),
  );

  // -------------------------------------------------------------------------
  // 1. Scenic Roadside Chautara Timber & Dry-Stone Rest Benches (8 overlooks)
  // -------------------------------------------------------------------------
  const benchSpecs: Array<{ x: number; z: number; rotY: number }> = [
    { x: -11.5, z: 12.2, rotY: 0.72 }, // Spawn Meadow overlook facing south-east
    { x: 14.5, z: -26.5, rotY: -0.42 }, // River bridge western scenic pullout
    { x: -39.5, z: 62.5, rotY: 1.48 }, // Janaki East Boulevard meadow overlook
    { x: -72.0, z: -13.5, rotY: 0.28 }, // Northern Heritage Boulevard rest
    { x: -199.5, z: 122.0, rotY: -1.55 }, // East Scenic Park Corridor facing Lumbini
    { x: -97.8, z: 214.0, rotY: 1.56 }, // Pashupatinath Western Avenue shade stop
    { x: -158.0, z: 303.5, rotY: 0.05 }, // Boudhanath East Avenue rest overlooking meadow
    { x: 64.5, z: -32.2, rotY: -0.22 }, // VIT Vellore orchard grove overlook
  ];

  const benchFootingGeo = new THREE.BoxGeometry(2.46, 0.36, 1.08);
  const benchCurbGeo = new THREE.BoxGeometry(2.36, 0.14, 0.98);
  const benchLegGeo = new THREE.BoxGeometry(0.14, 0.36, 0.56);
  const benchPlankGeo = new THREE.BoxGeometry(2.04, 0.075, 0.17);
  const benchBackPostGeo = new THREE.BoxGeometry(0.10, 0.62, 0.10);
  const benchBackRailGeo = new THREE.BoxGeometry(1.96, 0.12, 0.065);
  const benchArmGeo = new THREE.BoxGeometry(0.11, 0.065, 0.60);
  const benchArmPostGeo = new THREE.BoxGeometry(0.085, 0.24, 0.085);
  const planterPotGeo = new THREE.CylinderGeometry(0.22, 0.16, 0.28, 12);
  const planterSoilGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.04, 10);
  const planterBushGeo = new THREE.DodecahedronGeometry(0.16, 1);
  const planterBloomGeo = new THREE.DodecahedronGeometry(0.06, 0);

  for (const spec of benchSpecs) {
    const by = getGroundY(spec.x, spec.z);
    const bench = new THREE.Group();
    bench.position.set(spec.x, by, spec.z);
    bench.rotation.y = spec.rotY;
    bench.userData.snapCategory = 'sitting';
    bench.userData.lockXZ = true;
    bench.userData.groundEmbed = 0.16;

    // Deep buried stone plinth so uneven slopes never expose an air gap
    const footing = new THREE.Mesh(benchFootingGeo, graniteMat);
    footing.position.y = -0.10;
    footing.receiveShadow = true;
    footing.castShadow = true;

    const topPad = new THREE.Mesh(benchCurbGeo, sandstoneMat);
    topPad.position.y = 0.12;
    topPad.receiveShadow = true;
    topPad.castShadow = true;
    bench.add(footing, topPad);

    // Carved stone/timber end trestle supports
    for (const lx of [-0.82, 0.82]) {
      const leg = new THREE.Mesh(benchLegGeo, graniteMat);
      leg.position.set(lx, 0.34, 0.02);
      leg.castShadow = true;
      leg.receiveShadow = true;

      const backPost = new THREE.Mesh(benchBackPostGeo, cedarMat);
      backPost.position.set(lx, 0.72, -0.22);
      backPost.rotation.x = -0.14;
      backPost.castShadow = true;

      const armPost = new THREE.Mesh(benchArmPostGeo, cedarMat);
      armPost.position.set(lx * 1.06, 0.62, 0.16);
      armPost.castShadow = true;

      const armRest = new THREE.Mesh(benchArmGeo, cedarMat);
      armRest.position.set(lx * 1.06, 0.73, -0.02);
      armRest.castShadow = true;

      const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), brassMat);
      rivet.position.set(lx * 1.06, 0.765, 0.22);
      bench.add(leg, backPost, armPost, armRest, rivet);
    }

    // 3 chamfered cedar seat planks with air spacing
    for (const pz of [-0.14, 0.05, 0.24]) {
      const plank = new THREE.Mesh(benchPlankGeo, cedarMat);
      plank.position.set(0, 0.535, pz);
      plank.castShadow = true;
      plank.receiveShadow = true;
      bench.add(plank);
    }

    // Double backrest timber slats
    for (const bIdx of [0, 1]) {
      const rail = new THREE.Mesh(benchBackRailGeo, cedarMat);
      rail.position.set(0, 0.75 + bIdx * 0.19, -0.23 - bIdx * 0.028);
      rail.rotation.x = -0.14;
      rail.castShadow = true;
      bench.add(rail);
    }

    // Flanking terracotta marigold planter nestled on the stone pad corner
    const pot = new THREE.Mesh(planterPotGeo, terracottaMat);
    pot.position.set(1.06, 0.32, 0.22);
    pot.castShadow = true;
    const soil = new THREE.Mesh(planterSoilGeo, graniteMat);
    soil.position.set(1.06, 0.45, 0.22);
    const bush = new THREE.Mesh(planterBushGeo, shrubLeafMat);
    bush.position.set(1.06, 0.54, 0.22);
    bush.castShadow = true;
    bench.add(pot, soil, bush);
    for (let m = 0; m < 4; m++) {
      const ma = (m / 4) * Math.PI * 2 + 0.3;
      const bloom = new THREE.Mesh(planterBloomGeo, marigoldMat);
      bloom.position.set(1.06 + Math.cos(ma) * 0.11, 0.60 + (m % 2) * 0.04, 0.22 + Math.sin(ma) * 0.11);
      bench.add(bloom);
    }

    group.add(bench);
  }

  // -------------------------------------------------------------------------
  // 2. Carved Cedar & Brass Trail Wayfinder Fingerposts (7 road forks)
  // -------------------------------------------------------------------------
  const wayfinderSpecs: Array<{
    x: number;
    z: number;
    rotY: number;
    arms: Array<{ text: string; dir: 'left' | 'right'; yaw: number }>;
  }> = [
    {
      x: 10.6,
      z: 0.4,
      rotY: -0.5,
      arms: [
        { text: 'JHULUNGE PUL', dir: 'right', yaw: 0.15 },
        { text: 'JANAKI MANDIR', dir: 'left', yaw: -0.55 },
      ],
    },
    {
      x: -46.0,
      z: -13.2,
      rotY: 0.2,
      arms: [
        { text: 'PUMDIKOT SHIVA', dir: 'right', yaw: 0.08 },
        { text: 'NW CROSSROADS', dir: 'left', yaw: -0.32 },
      ],
    },
    {
      x: -103.5,
      z: 9.0,
      rotY: 0.45,
      arms: [
        { text: 'LUMBINI PARK', dir: 'left', yaw: -0.35 },
        { text: 'SPAWN COURTYARD', dir: 'right', yaw: 0.22 },
      ],
    },
    {
      x: -39.0,
      z: 134.0,
      rotY: -0.3,
      arms: [
        { text: 'JANAKI CHOWK', dir: 'left', yaw: -0.18 },
        { text: 'PASHUPATI NORTH', dir: 'right', yaw: 0.38 },
      ],
    },
    {
      x: -201.5,
      z: 171.0,
      rotY: 0.15,
      arms: [
        { text: 'LUMBINI GATE', dir: 'left', yaw: -0.22 },
        { text: 'SCENIC CORRIDOR', dir: 'right', yaw: 0.35 },
      ],
    },
    {
      x: -222.5,
      z: 310.0,
      rotY: 0.25,
      arms: [
        { text: 'BOUDHA KORA', dir: 'left', yaw: -0.25 },
        { text: 'SOUTH STUPA GATE', dir: 'right', yaw: 0.48 },
      ],
    },
    {
      x: 64.0,
      z: -32.2,
      rotY: -0.32,
      arms: [
        { text: 'EDUCATION PRECINCT', dir: 'right', yaw: 0.22 },
        { text: 'JHULUNGE BRIDGE', dir: 'left', yaw: -0.35 },
      ],
    },
    {
      x: 152.5,
      z: -35.5,
      rotY: 0.28,
      arms: [
        { text: 'PROJECTS FOUNDRY', dir: 'right', yaw: 0.25 },
        { text: 'RESEARCH LABS', dir: 'left', yaw: -0.52 },
      ],
    },
    {
      x: 171.0,
      z: 141.5,
      rotY: -0.35,
      arms: [
        { text: 'OPEN SOURCE HALL', dir: 'right', yaw: 0.32 },
        { text: 'CONTACT HUB', dir: 'left', yaw: -0.4 },
      ],
    },
  ];

  const postCollarGeo = new THREE.CylinderGeometry(0.24, 0.32, 0.38, 8);
  const postShaftGeo = new THREE.CylinderGeometry(0.075, 0.095, 2.35, 10);
  const postCapGeo = new THREE.ConeGeometry(0.14, 0.16, 8);
  const postFinialGeo = new THREE.SphereGeometry(0.048, 8, 6);
  const armBoardGeo = new THREE.BoxGeometry(1.06, 0.22, 0.055);
  const armTipGeo = new THREE.ConeGeometry(0.11, 0.16, 4);
  armTipGeo.rotateZ(-Math.PI / 2);

  for (const wf of wayfinderSpecs) {
    const wy = getGroundY(wf.x, wf.z);
    const post = new THREE.Group();
    post.position.set(wf.x, wy, wf.z);
    post.rotation.y = wf.rotY;
    post.userData.snapCategory = 'milepost';
    post.userData.lockXZ = true;

    const collar = new THREE.Mesh(postCollarGeo, graniteMat);
    collar.position.y = 0.08;
    collar.castShadow = true;
    collar.receiveShadow = true;

    const shaft = new THREE.Mesh(postShaftGeo, cedarMat);
    shaft.position.y = 1.24;
    shaft.castShadow = true;

    const cap = new THREE.Mesh(postCapGeo, brassMat);
    cap.position.y = 2.48;
    const finial = new THREE.Mesh(postFinialGeo, brassMat);
    finial.position.y = 2.58;

    post.add(collar, shaft, cap, finial);

    wf.arms.forEach((arm, aIdx) => {
      const armGroup = new THREE.Group();
      armGroup.position.y = 2.12 - aIdx * 0.30;
      armGroup.rotation.y = arm.yaw;

      const board = new THREE.Mesh(armBoardGeo, cedarMat);
      board.position.x = arm.dir === 'right' ? 0.38 : -0.38;
      board.castShadow = true;

      const tip = new THREE.Mesh(armTipGeo, cedarMat);
      tip.position.x = arm.dir === 'right' ? 0.98 : -0.98;
      if (arm.dir === 'left') tip.rotation.y = Math.PI;

      const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.086, 0.06, 10), brassMat);
      armGroup.add(board, tip, strap);

      const pTex = createWayfinderPlaqueTexture(arm.text, arm.dir);
      if (pTex) {
        const pMat = new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.65 });
        const faceFront = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.19), pMat);
        faceFront.position.set(board.position.x, 0, 0.031);
        const faceBack = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.19), pMat);
        faceBack.rotation.y = Math.PI;
        faceBack.position.set(board.position.x, 0, -0.031);
        armGroup.add(faceFront, faceBack);
      }
      post.add(armGroup);
    });

    group.add(post);
  }

  // -------------------------------------------------------------------------
  // 3. Stacked Himalayan Trail Cairns & Low Dry-Stone Verge Curblets (12 bends)
  // -------------------------------------------------------------------------
  const cairnSpecs: Array<{ x: number; z: number; rotY: number; hasCurblet: boolean }> = [
    { x: -29.0, z: -15.5, rotY: 0.45, hasCurblet: true },
    { x: -84.0, z: -1.5, rotY: -0.38, hasCurblet: true },
    { x: 18.8, z: -16.2, rotY: -0.82, hasCurblet: true },
    { x: 46.5, z: -28.5, rotY: 0.12, hasCurblet: true },
    { x: -373.0, z: 166.0, rotY: 0.92, hasCurblet: true },
    { x: -373.5, z: 32.0, rotY: -0.78, hasCurblet: true },
    { x: -214.0, z: 17.5, rotY: 0.08, hasCurblet: false },
    { x: -130.0, z: 179.0, rotY: 0.22, hasCurblet: true },
    { x: -27.5, z: 184.0, rotY: 1.18, hasCurblet: false },
    { x: -228.0, z: 344.0, rotY: 0.55, hasCurblet: true },
    { x: 184.0, z: -53.0, rotY: -0.75, hasCurblet: true },
    { x: 154.0, z: -183.0, rotY: 0.35, hasCurblet: true },
  ];

  const cairnTiers = [
    { r: 0.34, h: 0.16, y: 0.04 },
    { r: 0.26, h: 0.14, y: 0.18 },
    { r: 0.20, h: 0.12, y: 0.30 },
    { r: 0.14, h: 0.10, y: 0.40 },
    { r: 0.09, h: 0.09, y: 0.49 },
  ];
  const tierGeos = cairnTiers.map((t) => {
    const g = new THREE.DodecahedronGeometry(t.r, 1);
    g.scale(1.12, t.h / t.r, 0.96);
    return g;
  });
  const curbletBaseGeo = new THREE.BoxGeometry(1.86, 0.34, 0.38);
  const curbletCapGeo = new THREE.BoxGeometry(1.94, 0.10, 0.44);

  for (let i = 0; i < cairnSpecs.length; i++) {
    const cs = cairnSpecs[i];
    const cy = getGroundY(cs.x, cs.z);
    const cairn = new THREE.Group();
    cairn.position.set(cs.x, cy, cs.z);
    cairn.rotation.y = cs.rotY;
    cairn.userData.lockXZ = true;

    // Stacked flat river & mountain stone pile anchored slightly into soil
    cairnTiers.forEach((tier, tIdx) => {
      const stone = new THREE.Mesh(tierGeos[tIdx], tIdx % 2 === 0 ? mossRockMat : sandstoneMat);
      stone.position.set(
        Math.sin(i * 1.3 + tIdx) * 0.025,
        tier.y - 0.03,
        Math.cos(i * 1.7 + tIdx) * 0.025,
      );
      stone.rotation.y = i * 0.8 + tIdx * 0.65;
      stone.castShadow = true;
      stone.receiveShadow = true;
      cairn.add(stone);
    });

    if (cs.hasCurblet) {
      const wallBase = new THREE.Mesh(curbletBaseGeo, graniteMat);
      wallBase.position.set(1.28, 0.02, 0);
      wallBase.castShadow = true;
      wallBase.receiveShadow = true;
      const wallCap = new THREE.Mesh(curbletCapGeo, sandstoneMat);
      wallCap.position.set(1.28, 0.22, 0);
      wallCap.castShadow = true;
      wallCap.receiveShadow = true;
      cairn.add(wallBase, wallCap);
    }

    group.add(cairn);
  }

  return { group };
}
