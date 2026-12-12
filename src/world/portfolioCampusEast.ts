import * as THREE from 'three';
import { ProceduralTextureSet } from './proceduralTextures';
import { LandmarkBuildResult } from './proceduralModels';
import {
  getCachedMaterial,
  getCachedTexture,
  mergeStaticMeshesByMaterial,
} from './meshOptimization';
import { makeHeadlessSafeCanvas as makeCanvas } from './canvasCraft';
import {
  EAST_PORTFOLIO_PRECINCTS,
  EastPortfolioPrecinctSpec,
  OPEN_SOURCE_ORG_STELES,
  PROJECTS_FOUNDRY_PAVILIONS,
  ProjectPavilionSpec,
} from './portfolioCampusData';
import {
  PortfolioCampusMaterials,
  createPortfolioCampusMaterials,
} from './portfolioCampusTextures';
import { buildVitMainGateMonument } from './vitGateMonumentCraft';
import { buildVitClockTower } from './vitClockTowerCraft';
import {
  buildDetailedHeritageStreetLamp,
  buildEducationPerimeterFence,
} from './educationFenceCraft';
import { buildKmcStoneStatue } from './kmcStoneStatueCraft';
import {
  buildBsafeBreathPatentStoneStatue,
  buildOriginLayerForensicPatentStoneStatue,
} from './patentStoneStatuesCraft';
import {
  addDetailedQuadCornerTree,
  addDetailedTerracottaPlanter,
  updateBotanicalCraftTime,
} from './botanicalCraft';

function makeContactShadowDisc(radius: number, shadowTex: THREE.Texture): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(radius, 32), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.115;
  mesh.userData.nonCollidable = true;
  mesh.userData.noMerge = true;
  return mesh;
}

function addFramedBoard(
  parent: THREE.Group,
  width: number,
  height: number,
  boardMat: THREE.MeshStandardMaterial,
  frameMat: THREE.Material,
  x: number,
  y: number,
  z: number,
  rotY = 0,
  doubleSided = false,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  const backing = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.24, height + 0.24, 0.14),
    frameMat,
  );
  backing.castShadow = true;
  backing.receiveShadow = true;
  g.add(backing);

  const front = new THREE.Mesh(new THREE.PlaneGeometry(width, height), boardMat);
  front.position.z = 0.075;
  g.add(front);

  if (doubleSided) {
    const back = new THREE.Mesh(new THREE.PlaneGeometry(width, height), boardMat);
    back.rotation.y = Math.PI;
    back.position.z = -0.075;
    g.add(back);
  }

  parent.add(g);
  return g;
}

function addEntranceStele(
  parent: THREE.Group,
  x: number,
  z: number,
  title: string,
  subtitle: string,
  accentHex: string,
  textures: ProceduralTextureSet,
  mats: PortfolioCampusMaterials,
): void {
  const stele = new THREE.Group();
  stele.position.set(x, 0.1, z);
  stele.rotation.y = 0.28;

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.34, 1.1), mats.sandstoneMat);
  plinth.position.y = 0.17;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  stele.add(plinth);

  for (const sx of [-1.05, 1.05]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.95, 0.34), mats.sandstoneMat);
    post.position.set(sx, 1.15, 0);
    post.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.44), mats.brassMat);
    cap.position.set(sx, 2.18, 0);
    stele.add(post, cap);
  }

  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.18, 0.72), mats.obsidianSteelMat);
  roof.position.y = 2.34;
  roof.castShadow = true;
  stele.add(roof);

  const plaqueTex = textures.createSignTexture(title, subtitle, accentHex);
  const plaqueMat = new THREE.MeshStandardMaterial({
    map: plaqueTex,
    roughness: 0.45,
    metalness: 0.08,
  });
  addFramedBoard(stele, 1.85, 0.92, plaqueMat, mats.obsidianSteelMat, 0, 1.48, 0, 0, true);
  parent.add(stele);
}

function addLampBollard(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  mats: PortfolioCampusMaterials,
  accentMat?: THREE.Material,
): void {
  buildDetailedHeritageStreetLamp(parent, x, y, z, undefined, mats, accentMat);
}

function addCourtyardPlanter(
  parent: THREE.Group,
  x: number,
  z: number,
  mats: PortfolioCampusMaterials,
  seed = 3107,
): void {
  addDetailedTerracottaPlanter(parent, x, 0.1, z, mats.terracottaMat, mats.botanical, seed);
}

/**
 * Shared monumental perimeter compound shell:
 * - Level paved courtyard slab with recessed border & cardinal axial crossways
 * - Outer masonry-and-wrought-iron perimeter wall with open cardinal gateways
 * - Gatehouse portal arches + stepped outer stone aprons meeting connecting roads
 * - Courtyard lamp bollards & potted marigold planters
 */
function buildPrecinctShell(
  group: THREE.Group,
  spec: EastPortfolioPrecinctSpec,
  mats: PortfolioCampusMaterials,
  options: {
    plazaMat: THREE.Material;
    trimMat: THREE.Material;
    archAccentMat: THREE.Material;
    gateTitle: string;
    openGardenPerimeter?: boolean;
  },
): void {
  const plazaH = 0.24;
  const plazaTopY = 0.1;
  const isOpenGarden = Boolean(options.openGardenPerimeter);

  // Main courtyard slab (top sits flush at local y = 0.10m -> world y = 0.30m)
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(spec.halfX * 2, plazaH, spec.halfZ * 2),
    options.plazaMat,
  );
  slab.position.y = plazaTopY - plazaH / 2;
  slab.receiveShadow = true;
  group.add(slab);

  // Cardinal sandstone axial cross-avenues leading cleanly to each open gate
  const nsWalk = new THREE.Mesh(
    new THREE.BoxGeometry(spec.gateHalfW * 2, 0.025, spec.halfZ * 2 - 0.6),
    mats.sandstoneMat,
  );
  nsWalk.position.y = plazaTopY + 0.008;
  nsWalk.receiveShadow = true;

  const ewWalk = new THREE.Mesh(
    new THREE.BoxGeometry(spec.halfX * 2 - 0.6, 0.025, spec.gateHalfW * 2),
    mats.sandstoneMat,
  );
  ewWalk.position.y = plazaTopY + 0.01;
  ewWalk.receiveShadow = true;
  group.add(nsWalk, ewWalk);

  // Outer perimeter low masonry wall + piers (low sandstone balustrade for openGardenPerimeter, tall wrought-iron fence otherwise)
  const buildFenceWall = (
    fixedAxis: 'x' | 'z',
    fixedVal: number,
    spanHalf: number,
  ) => {
    const segLen = spanHalf - spec.gateHalfW;
    for (const sign of [-1, 1]) {
      const centerAlong = sign * (spec.gateHalfW + segLen / 2);
      const wallH = isOpenGarden ? 0.44 : 0.56;
      const lowWallGeo =
        fixedAxis === 'z'
          ? new THREE.BoxGeometry(segLen, wallH, 0.44)
          : new THREE.BoxGeometry(0.44, wallH, segLen);
      const lowWall = new THREE.Mesh(lowWallGeo, mats.sandstoneMat);
      lowWall.position.set(
        fixedAxis === 'x' ? fixedVal : centerAlong,
        plazaTopY + wallH * 0.46,
        fixedAxis === 'z' ? fixedVal : centerAlong,
      );
      lowWall.castShadow = true;
      lowWall.receiveShadow = true;
      group.add(lowWall);

      if (isOpenGarden) {
        const copingGeo =
          fixedAxis === 'z'
            ? new THREE.BoxGeometry(segLen + 0.08, 0.1, 0.54)
            : new THREE.BoxGeometry(0.54, 0.1, segLen + 0.08);
        const coping = new THREE.Mesh(copingGeo, mats.sandstoneMat);
        coping.position.set(
          fixedAxis === 'x' ? fixedVal : centerAlong,
          plazaTopY + wallH + 0.04,
          fixedAxis === 'z' ? fixedVal : centerAlong,
        );
        coping.castShadow = true;
        group.add(coping);
      } else {
        const topRailGeo =
          fixedAxis === 'z'
            ? new THREE.BoxGeometry(segLen, 0.08, 0.12)
            : new THREE.BoxGeometry(0.12, 0.08, segLen);
        const topRail = new THREE.Mesh(topRailGeo, mats.wroughtIronMat);
        topRail.position.set(
          fixedAxis === 'x' ? fixedVal : centerAlong,
          plazaTopY + 1.32,
          fixedAxis === 'z' ? fixedVal : centerAlong,
        );
        topRail.castShadow = true;

        const midRail = new THREE.Mesh(topRailGeo, mats.wroughtIronMat);
        midRail.position.set(
          fixedAxis === 'x' ? fixedVal : centerAlong,
          plazaTopY + 0.88,
          fixedAxis === 'z' ? fixedVal : centerAlong,
        );
        group.add(topRail, midRail);
      }

      // Regular masonry piers along perimeter
      const pierCount = Math.max(3, Math.round(segLen / (isOpenGarden ? 6.0 : 5.2)));
      const pierH = isOpenGarden ? 0.82 : 1.56;
      for (let i = 0; i <= pierCount; i++) {
        const along =
          sign * (spec.gateHalfW + (i / pierCount) * segLen);
        const px = fixedAxis === 'x' ? fixedVal : along;
        const pz = fixedAxis === 'z' ? fixedVal : along;
        const pier = new THREE.Mesh(
          new THREE.BoxGeometry(isOpenGarden ? 0.58 : 0.68, pierH, isOpenGarden ? 0.58 : 0.68),
          isOpenGarden ? mats.sandstoneMat : options.trimMat,
        );
        pier.position.set(px, plazaTopY + pierH * 0.49, pz);
        pier.castShadow = true;
        pier.receiveShadow = true;
        const pierCap = new THREE.Mesh(
          new THREE.BoxGeometry(isOpenGarden ? 0.72 : 0.8, 0.14, isOpenGarden ? 0.72 : 0.8),
          mats.sandstoneMat,
        );
        pierCap.position.set(px, plazaTopY + pierH + 0.03, pz);
        pierCap.castShadow = true;
        group.add(pier, pierCap);

        if (i > 0 && i < pierCount && i % 2 === 1) {
          const finial = new THREE.Mesh(
            new THREE.SphereGeometry(isOpenGarden ? 0.16 : 0.14, 10, 8),
            isOpenGarden ? mats.warmLampMat : options.archAccentMat,
          );
          finial.position.set(px, plazaTopY + pierH + 0.22, pz);
          group.add(finial);
        }
      }

      if (!isOpenGarden) {
        // Wrought-iron vertical fence pickets
        const picketStep = 0.85;
        const numPickets = Math.floor(segLen / picketStep);
        const picketGeo = new THREE.BoxGeometry(0.055, 0.82, 0.055);
        for (let pi = 1; pi < numPickets; pi++) {
          const along = sign * (spec.gateHalfW + pi * picketStep);
          const picket = new THREE.Mesh(picketGeo, mats.wroughtIronMat);
          picket.position.set(
            fixedAxis === 'x' ? fixedVal : along,
            plazaTopY + 0.94,
            fixedAxis === 'z' ? fixedVal : along,
          );
          group.add(picket);
        }
      }
    }
  };

  if (!isOpenGarden) {
    buildFenceWall('z', -spec.halfZ, spec.halfX);
    buildFenceWall('z', spec.halfZ, spec.halfX);
    buildFenceWall('x', -spec.halfX, spec.halfZ);
    buildFenceWall('x', spec.halfX, spec.halfZ);
  }

  // Cardinal Gatehouse Portal Arches & Connected Stepped Gate Aprons
  const sides: Array<{ side: 'west' | 'east' | 'north' | 'south'; axis: 'x' | 'z'; sign: -1 | 1; wallPos: number }> = [
    { side: 'west', axis: 'x', sign: -1, wallPos: -spec.halfX },
    { side: 'east', axis: 'x', sign: 1, wallPos: spec.halfX },
    { side: 'north', axis: 'z', sign: -1, wallPos: -spec.halfZ },
    { side: 'south', axis: 'z', sign: 1, wallPos: spec.halfZ },
  ];

  for (const s of sides) {
    const isConnected = spec.connectedSides.includes(s.side);
    const rotY = s.axis === 'x' ? Math.PI / 2 : 0;

    // Monumental twin gatehouse piers + lintel beam at every cardinal gate (omitted on open-garden perimeters)
    const gateGroup = new THREE.Group();
    gateGroup.position.set(
      s.axis === 'x' ? s.wallPos : 0,
      plazaTopY,
      s.axis === 'z' ? s.wallPos : 0,
    );
    gateGroup.rotation.y = rotY;

    const gateSpan = spec.gateHalfW * 2 + 0.8;
    if (!isOpenGarden) {
      const pylonH = 4.4;
      for (const gx of [-spec.gateHalfW - 0.35, spec.gateHalfW + 0.35]) {
        const col = new THREE.Mesh(
          new THREE.BoxGeometry(0.88, pylonH, 0.88),
          options.trimMat,
        );
        col.position.set(gx, pylonH * 0.5, 0);
        col.castShadow = true;
        col.receiveShadow = true;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.26, 1.14), mats.sandstoneMat);
        cap.position.set(gx, pylonH + 0.1, 0);
        cap.castShadow = true;
        const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), mats.warmLampMat);
        lantern.position.set(gx, pylonH + 0.44, 0);
        gateGroup.add(col, cap, lantern);
      }
    }

    if (isConnected) {
      if (!isOpenGarden) {
        const lintel = new THREE.Mesh(
          new THREE.BoxGeometry(gateSpan + 0.6, 0.64, 1.05),
          mats.obsidianSteelMat,
        );
        lintel.position.set(0, 4.35, 0);
        lintel.castShadow = true;
        const crestBand = new THREE.Mesh(
          new THREE.BoxGeometry(gateSpan + 0.2, 0.14, 1.12),
          options.archAccentMat,
        );
        crestBand.position.set(0, 4.72, 0);
        gateGroup.add(lintel, crestBand);
      }

      // Stepped stone entrance apron extending +6.4m out to meet road surface cleanly.
      // gateGroup.rotation.y = PI/2 maps local +Z to world +X, so localOutSign === s.sign on both axes.
      const localOutSign = s.sign;
      const apronDeck = new THREE.Mesh(
        new THREE.BoxGeometry(spec.gateHalfW * 2 + 0.6, 0.24, 4.8),
        options.plazaMat,
      );
      apronDeck.position.set(0, -0.12, localOutSign * 2.4);
      apronDeck.receiveShadow = true;
      gateGroup.add(apronDeck);

      for (let st = 0; st < 3; st++) {
        const stepZ = localOutSign * (5.05 + st * 0.52);
        const stepY = -0.025 - st * 0.032;
        const stepMesh = new THREE.Mesh(
          new THREE.BoxGeometry(spec.gateHalfW * 2 + 0.6, 0.12, 0.56),
          mats.sandstoneMat,
        );
        stepMesh.position.set(0, stepY - 0.05, stepZ);
        stepMesh.receiveShadow = true;
        gateGroup.add(stepMesh);
      }

      // Flanking multi-tiered stone & brass edge bollards on apron curbs
      for (const bx of [-spec.gateHalfW - 0.35, spec.gateHalfW + 0.35]) {
        for (const dist of [1.8, 4.2]) {
          if (isOpenGarden) {
            const bBase = new THREE.Mesh(
              new THREE.CylinderGeometry(0.24, 0.27, 0.14, 8),
              mats.obsidianSteelMat,
            );
            bBase.position.set(bx, 0.07, localOutSign * dist);
            const bollard = new THREE.Mesh(
              new THREE.CylinderGeometry(0.15, 0.19, 0.56, 12),
              mats.whitePlasterMat,
            );
            bollard.position.set(bx, 0.41, localOutSign * dist);
            bollard.castShadow = true;
            const neckRing = new THREE.Mesh(
              new THREE.TorusGeometry(0.155, 0.02, 5, 12),
              mats.brassMat,
            );
            neckRing.rotation.x = Math.PI / 2;
            neckRing.position.set(bx, 0.68, localOutSign * dist);
            const capDome = new THREE.Mesh(
              new THREE.SphereGeometry(0.15, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
              mats.obsidianSteelMat,
            );
            capDome.position.set(bx, 0.69, localOutSign * dist);
            const finial = new THREE.Mesh(
              new THREE.ConeGeometry(0.055, 0.14, 6),
              mats.brassMat,
            );
            finial.position.set(bx, 0.89, localOutSign * dist);
            gateGroup.add(bBase, bollard, neckRing, capDome, finial);
          } else {
            const bollard = new THREE.Mesh(
              new THREE.CylinderGeometry(0.18, 0.22, 0.72, 10),
              mats.sandstoneMat,
            );
            bollard.position.set(bx, 0.36, localOutSign * dist);
            bollard.castShadow = true;
            const bTip = new THREE.Mesh(
              new THREE.SphereGeometry(0.15, 8, 6),
              options.archAccentMat,
            );
            bTip.position.set(bx, 0.78, localOutSign * dist);
            gateGroup.add(bollard, bTip);
          }
        }
      }
    } else if (!isOpenGarden) {
      const minorBeam = new THREE.Mesh(
        new THREE.BoxGeometry(gateSpan, 0.36, 0.75),
        mats.sandstoneMat,
      );
      minorBeam.position.set(0, 4.2, 0);
      minorBeam.castShadow = true;
      gateGroup.add(minorBeam);
    }

    group.add(gateGroup);
  }

  // Interior axial avenue lamp bollards & entrance potted planters
  const bx = Math.min(spec.halfX - 4.5, 19);
  const bz = Math.min(spec.halfZ - 4.5, 19);
  for (const [lx, lz] of [
    [-bx, -(spec.gateHalfW + 1.1)],
    [-bx, spec.gateHalfW + 1.1],
    [bx, -(spec.gateHalfW + 1.1)],
    [bx, spec.gateHalfW + 1.1],
    [-(spec.gateHalfW + 1.1), -bz],
    [spec.gateHalfW + 1.1, -bz],
    [-(spec.gateHalfW + 1.1), bz],
    [spec.gateHalfW + 1.1, bz],
  ] as Array<[number, number]>) {
    addLampBollard(group, lx, plazaTopY, lz, mats);
  }

  addCourtyardPlanter(group, -spec.halfX + 2.4, -spec.gateHalfW - 3.4, mats, 3107);
  addCourtyardPlanter(group, -spec.halfX + 2.4, spec.gateHalfW + 3.4, mats, 3191);
}

function addAngledLectern(
  parent: THREE.Group,
  x: number,
  z: number,
  boardW: number,
  boardH: number,
  rotY: number,
  plaqueMat: THREE.MeshStandardMaterial,
  mats: PortfolioCampusMaterials,
): void {
  const g = new THREE.Group();
  g.position.set(x, 0.1, z);
  g.rotation.y = rotY;

  const base = new THREE.Mesh(new THREE.BoxGeometry(boardW + 0.45, 0.24, 1.05), mats.sandstoneMat);
  base.position.y = 0.12;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const legSpread = Math.max(0.45, boardW * 0.34);
  for (const lx of [-legSpread, legSpread]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 1.05, 10), mats.obsidianSteelMat);
    leg.position.set(lx, 0.72, -0.08);
    leg.castShadow = true;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.1, 10), mats.brassMat);
    collar.position.set(lx, 0.28, -0.08);
    g.add(leg, collar);
  }

  const head = new THREE.Group();
  head.position.set(0, 1.38, 0);
  head.rotation.x = -0.62;

  const tray = new THREE.Mesh(new THREE.BoxGeometry(boardW + 0.22, boardH + 0.22, 0.12), mats.obsidianSteelMat);
  tray.castShadow = true;
  tray.receiveShadow = true;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(boardW + 0.28, boardH + 0.28, 0.06), mats.brassMat);
  trim.position.z = -0.02;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(boardW, boardH), plaqueMat);
  face.position.z = 0.065;
  head.add(tray, trim, face);

  g.add(head);
  parent.add(g);
}

function createOiledHoneyTeakBenchMaterial(
  textures: ProceduralTextureSet,
): THREE.MeshPhysicalMaterial {
  const s = 512;
  const grainTex = getCachedTexture('east-oiled-honey-teak-wood-v2', () => {
    const [c, ctx] = makeCanvas(s, s);
    const bg = ctx.createLinearGradient(0, 0, s, 0);
    bg.addColorStop(0, '#a86734');
    bg.addColorStop(0.32, '#ba7941');
    bg.addColorStop(0.68, '#a1602f');
    bg.addColorStop(1, '#b3713b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, s, s);

    // Fine natural teak grain fibers & subtle annual ring variation
    for (let y = 0; y < s; y += 1) {
      const wave = Math.sin(y * 0.24) * 0.5 + Math.cos(y * 0.063) * 0.5;
      ctx.fillStyle =
        wave > 0.22
          ? 'rgba(86, 44, 16, 0.20)'
          : wave < -0.25
            ? 'rgba(235, 184, 130, 0.14)'
            : 'rgba(120, 65, 24, 0.08)';
      ctx.fillRect(0, y, s, 1);
    }

    ctx.strokeStyle = 'rgba(78, 38, 12, 0.22)';
    ctx.lineWidth = 1.6;
    for (let k = 0; k < 18; k++) {
      const yBase = ((k * 29) % (s - 16)) + 8;
      ctx.beginPath();
      ctx.moveTo(0, yBase);
      ctx.bezierCurveTo(
        s * 0.33,
        yBase + Math.sin(k * 1.9) * 10,
        s * 0.66,
        yBase - Math.cos(k * 1.4) * 10,
        s,
        yBase,
      );
      ctx.stroke();
    }

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, 'east-oiled-honey-teak-bench-mat-v2', () =>
    new THREE.MeshPhysicalMaterial({
      map: grainTex,
      normalMap: textures.woodNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      color: 0xffffff,
      roughness: 0.62,
      metalness: 0.02,
      clearcoat: 0.12,
      clearcoatRoughness: 0.45,
    }),
  );
}

function createArchitecturalGraniteLegMaterial(
  textures: ProceduralTextureSet,
): THREE.MeshStandardMaterial {
  const s = 512;
  const graniteTex = getCachedTexture('east-monolithic-granite-leg-v1', () => {
    const [c, ctx] = makeCanvas(s, s);
    ctx.fillStyle = '#a4aab3';
    ctx.fillRect(0, 0, s, s);

    // Deterministic seeded bush-hammered granite mineral speckles (quartz, feldspar, biotite)
    let seed = 4129;
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 11000; i++) {
      const rx = nextRand() * s;
      const ry = nextRand() * s;
      const rad = 0.8 + nextRand() * 2.1;
      const tone = nextRand();
      ctx.fillStyle =
        tone < 0.25
          ? 'rgba(58, 64, 74, 0.34)'
          : tone < 0.58
            ? 'rgba(226, 232, 240, 0.36)'
            : 'rgba(138, 144, 154, 0.28)';
      ctx.fillRect(rx, ry, rad, rad);
    }

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  return getCachedMaterial(textures, 'east-monolithic-granite-leg-mat-v1', () =>
    new THREE.MeshStandardMaterial({
      map: graniteTex,
      bumpMap: graniteTex,
      bumpScale: 0.008,
      color: 0xffffff,
      roughness: 0.84,
      metalness: 0.04,
    }),
  );
}

function makeChamferedPlankGeo(
  width: number,
  height: number,
  depth: number,
  bevel = 0.0045,
): THREE.BufferGeometry {
  const hw = depth * 0.5 - bevel;
  const hh = height * 0.5 - bevel;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh);
  shape.lineTo(-hw, hh);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 4,
  });
  // Extrusion starts along +Z (width); rotateY(PI/2) maps Z -> +X and X -> -Z
  geo.rotateY(Math.PI * 0.5);
  geo.translate(-(width - bevel * 2) * 0.5, 0, 0);
  return geo;
}

function addGardenBench(
  parent: THREE.Group,
  x: number,
  z: number,
  rotY: number,
  mats: PortfolioCampusMaterials,
  textures: ProceduralTextureSet,
): void {
  const g = new THREE.Group();
  // Ground bench pad cleanly at quad lawn level y = 0.20 so shoes & bolts sit flush above grass
  g.position.set(x, 0.2, z);
  g.rotation.y = rotY;

  const honeyTeakMat = createOiledHoneyTeakBenchMaterial(textures);
  const graniteLegMat = createArchitecturalGraniteLegMaterial(textures);
  const darkSlateShoeMat = getCachedMaterial(textures, 'east-monolithic-dark-slate-bench-v1', () =>
    new THREE.MeshStandardMaterial({
      map: graniteLegMat.map,
      bumpMap: graniteLegMat.map,
      bumpScale: 0.006,
      color: 0x3b4452,
      roughness: 0.76,
      metalness: 0.08,
    }),
  );

  // 0. Dressed Granite Paving Terrace Pad underneath bench (sits slightly proud of lawn at 0.20)
  const padStone = new THREE.Mesh(
    new THREE.BoxGeometry(2.86, 0.042, 1.04),
    graniteLegMat,
  );
  padStone.position.set(0, 0.014, -0.04);
  padStone.receiveShadow = true;
  padStone.castShadow = true;
  const padCurbTrim = new THREE.Mesh(
    new THREE.BoxGeometry(2.94, 0.026, 1.12),
    darkSlateShoeMat,
  );
  padCurbTrim.position.set(0, 0.006, -0.04);
  padCurbTrim.receiveShadow = true;
  g.add(padCurbTrim, padStone);

  const baseY = 0.035;

  // Sculpted Monolithic Granite Pedestal Leg profile (side XY -> local ZY)
  const legShape = new THREE.Shape();
  legShape.moveTo(-0.27, 0.045);
  legShape.lineTo(0.27, 0.045);
  legShape.lineTo(0.25, 0.105);
  legShape.quadraticCurveTo(0.165, 0.15, 0.155, 0.235);
  legShape.quadraticCurveTo(0.165, 0.32, 0.248, 0.365);
  legShape.lineTo(0.258, 0.405);
  legShape.lineTo(-0.25, 0.405);
  legShape.lineTo(-0.238, 0.36);
  legShape.quadraticCurveTo(-0.158, 0.315, -0.152, 0.235);
  legShape.quadraticCurveTo(-0.158, 0.15, -0.24, 0.105);
  legShape.closePath();
  const legGeo = new THREE.ExtrudeGeometry(legShape, {
    depth: 0.135,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 3,
    curveSegments: 16,
  });
  legGeo.rotateY(-Math.PI * 0.5);
  legGeo.translate(0.0675, baseY, 0);

  // Rear wrought-iron backrest stanchions positioned strictly BEHIND backrest slats (zero slat clipping!)
  const spineShape = new THREE.Shape();
  spineShape.moveTo(-0.268, 0.415);
  spineShape.lineTo(-0.236, 0.415);
  spineShape.quadraticCurveTo(-0.276, 0.65, -0.352, 0.895);
  spineShape.lineTo(-0.386, 0.902);
  spineShape.quadraticCurveTo(-0.308, 0.65, -0.268, 0.415);
  spineShape.closePath();
  const spineGeo = new THREE.ExtrudeGeometry(spineShape, {
    depth: 0.034,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 12,
  });
  spineGeo.rotateY(-Math.PI * 0.5);
  spineGeo.translate(0.017, baseY, 0);

  // Forged cast-iron curved armrest (mounts cleanly at rear to seat rail z=-0.18 & front z=+0.22, clear of backrest)
  const armShape = new THREE.Shape();
  armShape.moveTo(-0.20, 0.435);
  armShape.lineTo(-0.162, 0.435);
  armShape.lineTo(-0.165, 0.635);
  armShape.lineTo(0.185, 0.635);
  armShape.quadraticCurveTo(0.248, 0.635, 0.252, 0.575);
  armShape.quadraticCurveTo(0.252, 0.515, 0.195, 0.505);
  armShape.quadraticCurveTo(0.165, 0.495, 0.162, 0.435);
  armShape.lineTo(0.198, 0.435);
  armShape.quadraticCurveTo(0.205, 0.485, 0.224, 0.512);
  armShape.quadraticCurveTo(0.288, 0.538, 0.285, 0.595);
  armShape.quadraticCurveTo(0.28, 0.668, 0.19, 0.668);
  armShape.lineTo(-0.175, 0.668);
  armShape.quadraticCurveTo(-0.202, 0.668, -0.202, 0.635);
  armShape.closePath();
  const armGeo = new THREE.ExtrudeGeometry(armShape, {
    depth: 0.034,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 12,
  });
  armGeo.rotateY(-Math.PI * 0.5);
  armGeo.translate(0.017, baseY, 0);

  const legXs = [-0.96, 0.96];
  const seatW = 2.44;
  const rivetGeo = new THREE.SphereGeometry(0.0082, 8, 6);
  const anchorHexGeo = new THREE.CylinderGeometry(0.0105, 0.0105, 0.022, 6);

  // 1. Monolithic Carved Granite Pedestal Legs, Slate Plinth Shoes, Anchors & Armrests
  for (const lx of legXs) {
    const outerSign = Math.sign(lx);

    const slateShoe = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.045, 0.62),
      darkSlateShoeMat,
    );
    slateShoe.position.set(lx, baseY + 0.0225, 0);
    slateShoe.castShadow = true;
    slateShoe.receiveShadow = true;

    const stoneLeg = new THREE.Mesh(legGeo, graniteLegMat);
    stoneLeg.position.set(lx, 0, 0);
    stoneLeg.castShadow = true;
    stoneLeg.receiveShadow = true;

    const bolsterPad = new THREE.Mesh(
      new THREE.BoxGeometry(0.185, 0.028, 0.54),
      darkSlateShoeMat,
    );
    bolsterPad.position.set(lx, baseY + 0.418, 0);
    bolsterPad.castShadow = true;
    g.add(slateShoe, stoneLeg, bolsterPad);

    // Wrought-iron floor anchor flanges + hex brass anchor bolts resting cleanly on paving pad
    for (const sz of [-0.275, 0.275]) {
      const flange = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.016, 0.052),
        mats.wroughtIronMat,
      );
      flange.position.set(lx, baseY + 0.008, sz);
      g.add(flange);
      for (const bx of [-0.088, 0.088]) {
        const aBolt = new THREE.Mesh(anchorHexGeo, mats.brassMat);
        aBolt.position.set(lx + bx, baseY + 0.014, sz);
        g.add(aBolt);
      }
    }

    // Outer architectural bronze medallion inlaid on each sculpted granite leg
    const legRosette = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.046, 0.014, 18),
      mats.brassMat,
    );
    legRosette.rotation.z = Math.PI * 0.5;
    legRosette.position.set(lx + outerSign * 0.078, baseY + 0.235, 0);
    const legRosetteBoss = new THREE.Mesh(
      new THREE.SphereGeometry(0.015, 10, 8),
      mats.wroughtIronMat,
    );
    legRosetteBoss.position.set(lx + outerSign * 0.084, baseY + 0.235, 0);
    g.add(legRosette, legRosetteBoss);

    // Sculpted wrought-iron armrest positioned at outer edge x = ±1.06 (clear of backrest slats!)
    const armX = outerSign * 1.06;
    const arm = new THREE.Mesh(armGeo, mats.wroughtIronMat);
    arm.position.set(armX, 0, 0);
    arm.castShadow = true;

    const armShoeFront = new THREE.Mesh(
      new THREE.BoxGeometry(0.056, 0.018, 0.068),
      mats.wroughtIronMat,
    );
    armShoeFront.position.set(armX, baseY + 0.458, 0.18);
    const armShoeRear = new THREE.Mesh(
      new THREE.BoxGeometry(0.056, 0.018, 0.068),
      mats.wroughtIronMat,
    );
    armShoeRear.position.set(armX, baseY + 0.458, -0.18);

    const voluteRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.032, 0.0065, 8, 18),
      mats.wroughtIronMat,
    );
    voluteRing.rotation.y = Math.PI * 0.5;
    voluteRing.position.set(armX + outerSign * 0.016, baseY + 0.576, 0.205);
    const voluteCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.011, 8, 6),
      mats.brassMat,
    );
    voluteCap.position.set(armX + outerSign * 0.02, baseY + 0.576, 0.205);

    const armPadGeo = makeChamferedPlankGeo(0.084, 0.028, 0.39, 0.004);
    const armPad = new THREE.Mesh(armPadGeo, honeyTeakMat);
    armPad.position.set(armX, baseY + 0.682, 0.015);
    armPad.castShadow = true;
    armPad.receiveShadow = true;
    g.add(arm, armShoeFront, armShoeRear, voluteRing, voluteCap, armPad);

    for (const az of [-0.11, 0.015, 0.14]) {
      const aRiv = new THREE.Mesh(rivetGeo, mats.brassMat);
      aRiv.position.set(armX, baseY + 0.696, az);
      g.add(aRiv);
    }
  }

  // 2. Dual Forged Wrought-Iron Cross-Stretcher Tie-Rods + Under-Seat Gusset Brackets
  for (const sz of [-0.105, 0.105]) {
    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 1.92, 12),
      mats.wroughtIronMat,
    );
    rod.rotation.z = Math.PI * 0.5;
    rod.position.set(0, baseY + 0.165, sz);
    rod.castShadow = true;
    g.add(rod);

    for (const cx of [-0.84, 0.0, 0.84]) {
      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.021, 0.0065, 8, 16),
        mats.brassMat,
      );
      collar.rotation.y = Math.PI * 0.5;
      collar.position.set(cx, baseY + 0.165, sz);
      g.add(collar);
    }
  }

  // Realistic under-seat cast-iron knee braces linking inner face of stone legs to seat underside
  for (const sxSign of [-1, 1] as const) {
    const kneeBrace = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.34, 8),
      mats.wroughtIronMat,
    );
    kneeBrace.position.set(sxSign * 0.78, baseY + 0.335, 0);
    kneeBrace.rotation.z = sxSign * 0.78;
    g.add(kneeBrace);
  }

  // 3. Forged Cast-Iron Rear Stanchions (strictly behind slats) + Under-Seat Spine Ribs
  for (const sx of [-0.96, 0.0, 0.96]) {
    const spine = new THREE.Mesh(spineGeo, mats.wroughtIronMat);
    spine.position.set(sx, 0, 0);
    spine.castShadow = true;

    const underBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, 0.032, 0.51),
      mats.wroughtIronMat,
    );
    underBar.position.set(sx, baseY + 0.422, 0.005);
    g.add(spine, underBar);
  }

  // Outer wrought-iron end stiles framing the left/right edges of the backrest + finial caps
  for (const sideSign of [-1, 1] as const) {
    const endPost = new THREE.Mesh(spineGeo, mats.wroughtIronMat);
    endPost.position.set(sideSign * (seatW * 0.5 + 0.018), 0, 0);
    endPost.castShadow = true;
    const fNeck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.013, 0.018, 0.022, 12),
      mats.wroughtIronMat,
    );
    fNeck.position.set(sideSign * (seatW * 0.5 + 0.018), baseY + 0.912, -0.366);
    const fBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.024, 12, 10),
      mats.brassMat,
    );
    fBall.position.set(sideSign * (seatW * 0.5 + 0.018), baseY + 0.934, -0.366);
    g.add(endPost, fNeck, fBall);
  }

  // 4. 7 Chamfered Individually Spaced Oiled Honey-Teak Seat Slats + Waterfall Front Bullnose
  const seatSlats: Array<[number, number, number]> = [
    [0.244, 0.436, 0.24],
    [0.168, 0.451, 0.05],
    [0.090, 0.452, 0.01],
    [0.012, 0.448, -0.02],
    [-0.066, 0.443, -0.04],
    [-0.144, 0.442, -0.03],
    [-0.220, 0.446, 0.04],
  ];
  const seatSlatGeo = makeChamferedPlankGeo(seatW, 0.028, 0.066, 0.0045);
  for (let i = 0; i < seatSlats.length; i++) {
    const [sz, sy, rx] = seatSlats[i];
    const slat = new THREE.Mesh(seatSlatGeo, honeyTeakMat);
    slat.position.set(0, baseY + sy, sz);
    slat.rotation.x = rx;
    slat.castShadow = true;
    slat.receiveShadow = true;
    g.add(slat);

    if (i === 0) {
      const bullnose = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.014, seatW - 0.008, 12),
        honeyTeakMat,
      );
      bullnose.rotation.z = Math.PI * 0.5;
      bullnose.position.set(0, baseY + sy - 0.008, sz + 0.03);
      bullnose.castShadow = true;
      g.add(bullnose);
    }

    for (const bx of [-0.96, 0.0, 0.96]) {
      const bRiv = new THREE.Mesh(rivetGeo, mats.brassMat);
      bRiv.position.set(bx, baseY + sy + 0.014, sz);
      g.add(bRiv);
    }
  }

  // 5. 4 Reclined Beveled Oiled Honey-Teak Backrest Slats (zero metal piercing!)
  const backTilt = -0.21;
  const backSlatsY = [0.535, 0.622, 0.709, 0.796];
  const backSlatGeo = makeChamferedPlankGeo(seatW, 0.066, 0.028, 0.0045);
  for (const by of backSlatsY) {
    const bz = -0.236 - (by - 0.415) * 0.212;
    const bSlat = new THREE.Mesh(backSlatGeo, honeyTeakMat);
    bSlat.position.set(0, baseY + by, bz);
    bSlat.rotation.x = backTilt;
    bSlat.castShadow = true;
    bSlat.receiveShadow = true;
    g.add(bSlat);

    for (const bx of [-0.96, 0.0, 0.96]) {
      const bRiv = new THREE.Mesh(rivetGeo, mats.brassMat);
      bRiv.position.set(bx, baseY + by, bz + 0.015);
      g.add(bRiv);
    }
  }

  // 6. Sculpted Camelback Arched Crest Rail with Inlaid Cast-Bronze Heritage Compass Medallion
  const crestHalfW = seatW * 0.5;
  const crestShape = new THREE.Shape();
  crestShape.moveTo(-crestHalfW, -0.036);
  crestShape.lineTo(crestHalfW, -0.036);
  crestShape.lineTo(crestHalfW, 0.036);
  crestShape.lineTo(0.38, 0.036);
  crestShape.bezierCurveTo(0.24, 0.036, 0.18, 0.092, 0.0, 0.092);
  crestShape.bezierCurveTo(-0.18, 0.092, -0.24, 0.036, -0.38, 0.036);
  crestShape.lineTo(-crestHalfW, 0.036);
  crestShape.closePath();

  const crestGeo = new THREE.ExtrudeGeometry(crestShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 16,
  });
  crestGeo.translate(0, 0, -0.016);

  const crestY = baseY + 0.888;
  const crestZ = -0.236 - (0.888 - 0.415) * 0.212;
  const crestMesh = new THREE.Mesh(crestGeo, honeyTeakMat);
  crestMesh.position.set(0, crestY, crestZ);
  crestMesh.rotation.x = backTilt;
  crestMesh.castShadow = true;
  crestMesh.receiveShadow = true;

  const medY = crestY + 0.026;
  const medZ = crestZ + 0.018;
  const medallionBackPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.056, 0.056, 0.01, 24),
    mats.wroughtIronMat,
  );
  medallionBackPlate.rotation.x = Math.PI * 0.5 + backTilt;
  medallionBackPlate.position.set(0, medY, medZ);

  const medallionRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.05, 0.0075, 10, 24),
    mats.brassMat,
  );
  medallionRing.position.set(0, medY, medZ + 0.005);
  medallionRing.rotation.x = backTilt;

  const medallionBoss = new THREE.Mesh(
    new THREE.SphereGeometry(0.015, 10, 8),
    mats.brassMat,
  );
  medallionBoss.position.set(0, medY, medZ + 0.008);

  g.add(crestMesh, medallionBackPlate, medallionRing, medallionBoss);

  for (let sp = 0; sp < 4; sp++) {
    const spoke = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0034, 0.0034, 0.09, 6),
      mats.brassMat,
    );
    spoke.position.set(0, medY, medZ + 0.006);
    spoke.rotation.order = 'YXZ';
    spoke.rotation.x = backTilt;
    spoke.rotation.z = (sp / 4) * Math.PI;
    g.add(spoke);
  }

  parent.add(g);
}

function addQuadCornerTree(
  parent: THREE.Group,
  x: number,
  z: number,
  species: 'crimson' | 'green',
  mats: PortfolioCampusMaterials,
  seed: number,
): void {
  addDetailedQuadCornerTree(
    parent,
    x,
    0.1,
    z,
    species,
    mats.sandstoneMat,
    mats.botanical,
    seed,
  );
}

/**
 * 1. EDUCATION PRECINCT (56m x 56m) — Open Landscaped Academic Heritage Quad:
 *    Central Indo-Saracenic VIT Clock Tower, Monumental VIT University Main Gate Granite Monolith,
 *    Sculpted KMC Bagbazar Stone Statue Monument, Patent I B-SAFE.AI Stone Statue Section,
 *    Patent II OriginLayer Forensic Stone Statue Section, and Museum Bronze Lecterns.
 */
export function createEducationCampus(textures: ProceduralTextureSet): LandmarkBuildResult {
  const spec = EAST_PORTFOLIO_PRECINCTS['vit-vellore-tower'];
  const mats = createPortfolioCampusMaterials(textures);
  const group = new THREE.Group();
  const beaconLights: THREE.PointLight[] = [];
  const animatedNodes: THREE.Object3D[] = [];

  buildPrecinctShell(group, spec, mats, {
    plazaMat: mats.granitePlazaMat,
    trimMat: mats.sandstoneMat,
    archAccentMat: mats.brassMat,
    gateTitle: 'VIT VELLORE · KMSS EDUCATION',
    openGardenPerimeter: true,
  });

  // Hyper-detailed Heritage University Limestone, Claret-Brick & Wrought-Iron Perimeter Fence
  group.add(buildEducationPerimeterFence(textures, mats, spec));

  // ---------------------------------------------------------------------------
  // 4 Manicured Green Campus Quad Lawns (open & unfenced, flush with courtyard)
  // ---------------------------------------------------------------------------
  for (const [qx, qz] of [
    [-15.2, -15.2],
    [15.2, -15.2],
    [-15.2, 15.2],
    [15.2, 15.2],
  ] as Array<[number, number]>) {
    const turf = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.024, 19.6), mats.quadLawnMat);
    turf.position.set(qx, 0.11, qz);
    turf.receiveShadow = true;
    group.add(turf);
  }

  // ---------------------------------------------------------------------------
  // Central Hyper-Detailed Indo-Saracenic VIT Vellore Clock Tower + Hovering Open Book
  // ---------------------------------------------------------------------------
  const clockTowerBuild = buildVitClockTower(textures, mats);
  group.add(clockTowerBuild.root);
  animatedNodes.push(...clockTowerBuild.animatedNodes);
  group.userData.researchHandStoneHitTarget = clockTowerBuild.researchHandStoneHitTarget;

  // ---------------------------------------------------------------------------
  // NW QUAD (-14.0, -16.2): Monumental VIT University Main Gate Granite Monolith
  // ---------------------------------------------------------------------------
  group.add(buildVitMainGateMonument(textures, mats));

  addAngledLectern(group, -9.5, -11.4, 3.2, 1.6, 0.35, mats.vitBannerMat, mats);

  // ---------------------------------------------------------------------------
  // NE QUAD (+14.8, -16.0): Sculpted KMC Bagbazar Stone Statue Monument (No Building)
  // ---------------------------------------------------------------------------
  group.add(buildKmcStoneStatue(textures, mats));

  addAngledLectern(group, 18.4, -11.2, 3.2, 1.6, -0.42, mats.kmssBannerMat, mats);

  // ---------------------------------------------------------------------------
  // SW QUAD (-14.5, +15.5): Patent I Stone Statue — B-SAFE.AI Breath Sensor Array
  // ---------------------------------------------------------------------------
  const bsafePatentMonument = buildBsafeBreathPatentStoneStatue(textures, mats);
  group.add(bsafePatentMonument.root);
  animatedNodes.push(...bsafePatentMonument.animatedNodes);

  addAngledLectern(group, -11.2, 11.0, 2.8, 1.4, 2.55, mats.eduBsafePatentMat, mats);
  addGardenBench(group, -14.5, 20.2, 0, mats, textures);

  // ---------------------------------------------------------------------------
  // SE QUAD (+14.5, +15.5): Patent II Stone Statue — OriginLayer Image Forensics
  // ---------------------------------------------------------------------------
  const originPatentMonument = buildOriginLayerForensicPatentStoneStatue(textures, mats);
  group.add(originPatentMonument.root);
  animatedNodes.push(...originPatentMonument.animatedNodes);

  // Sundial monument at NE quad entrance (7.2, -7.2)
  const sundialPed = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 1.1, 16), mats.sandstoneMat);
  sundialPed.position.set(7.2, 0.65, -7.2);
  sundialPed.castShadow = true;
  const sundialPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.12, 20), mats.brassMat);
  sundialPlate.position.set(7.2, 1.25, -7.2);
  const gnomon = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.85, 4), mats.brassMat);
  gnomon.position.set(7.2, 1.65, -7.2);
  gnomon.rotation.x = 0.35;
  group.add(sundialPed, sundialPlate, gnomon);

  addAngledLectern(group, 14.5, 9.8, 3.1, 1.55, -2.65, mats.eduOriginPatentMat, mats);
  addGardenBench(group, 20.2, 15.5, -Math.PI / 2, mats, textures);

  // 4 Ornamental Maple & Peepal Specimen Trees in Corner Tree-Wells
  addQuadCornerTree(group, -22.8, -22.8, 'crimson', mats, 1011);
  addQuadCornerTree(group, 22.8, -22.8, 'green', mats, 2023);
  addQuadCornerTree(group, -22.8, 22.8, 'crimson', mats, 3037);
  addQuadCornerTree(group, 22.8, 22.8, 'green', mats, 4049);

  // Drifting 5-lobed crimson/scarlet maple leaves spiraling gently down from the NW & SW canopies
  const mapleLeafCount = 72;
  const leafPositions = new Float32Array(mapleLeafCount * 3);
  const leafSeeds = new Float32Array(mapleLeafCount);
  const mapleTreeOrigins: Array<[number, number]> = [
    [-22.8, -22.8],
    [-22.8, 22.8],
  ];
  for (let i = 0; i < mapleLeafCount; i++) {
    const [tx, tz] = mapleTreeOrigins[i % 2];
    const ang = i * 2.39996323;
    const rad = 0.8 + ((i * 37) % 100) / 100 * 3.1;
    leafPositions[i * 3] = tx + Math.cos(ang) * rad;
    leafPositions[i * 3 + 1] = 0.35 + ((i * 53) % 100) / 100 * 4.55;
    leafPositions[i * 3 + 2] = tz + Math.sin(ang) * rad;
    leafSeeds[i] = ((i * 19) % 100) / 100 * 6.2831;
  }
  const mapleLeafGeo = new THREE.BufferGeometry();
  mapleLeafGeo.setAttribute('position', new THREE.BufferAttribute(leafPositions, 3));
  mapleLeafGeo.setAttribute('aSeed', new THREE.BufferAttribute(leafSeeds, 1));
  const mapleLeafUniforms = {
    uTime: { value: 0 },
    uWind: { value: 0.45 },
    uWindDir: { value: new THREE.Vector2(0.7, 0.35) },
  };
  const mapleLeafMat = new THREE.ShaderMaterial({
    uniforms: mapleLeafUniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute float aSeed;
      uniform float uTime;
      uniform float uWind;
      uniform vec2 uWindDir;
      varying float vAlpha;
      varying float vSpin;
      varying float vHue;
      void main() {
        vec3 p = position;
        float fallSpan = 4.65;
        float cycle = mod(p.y - uTime * (0.24 + uWind * 0.14) + aSeed, fallSpan);
        float fallProg = 1.0 - cycle / fallSpan;
        p.y = 0.24 + cycle;
        float flutter = 0.55 + uWind * 0.85;
        p.x += sin(uTime * 1.3 + aSeed * 2.1 + cycle * 1.45) * flutter + uWindDir.x * fallProg * 1.15;
        p.z += cos(uTime * 1.05 + aSeed * 1.7 + cycle * 1.25) * flutter + uWindDir.y * fallProg * 1.15;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(36.0 / max(1.5, -mv.z), 3.5, 13.0);
        vAlpha = smoothstep(0.24, 0.85, p.y) * (1.0 - smoothstep(4.2, 4.88, p.y));
        vSpin = uTime * 2.35 + aSeed * 2.0;
        vHue = fract(aSeed * 1.618);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying float vAlpha;
      varying float vSpin;
      varying float vHue;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float c = cos(vSpin);
        float s = sin(vSpin);
        vec2 ruv = vec2(uv.x * c - uv.y * s, uv.x * s + uv.y * c);
        float ang = atan(ruv.y, ruv.x);
        float r = length(ruv);
        // 5-lobed serrated Japanese maple silhouette
        float lobe = 0.24 + 0.135 * cos(ang * 5.0 - 1.57) + 0.045 * cos(ang * 10.0);
        if (r > lobe) discard;
        vec3 crimson = vec3(0.56, 0.07, 0.05);
        vec3 scarlet = vec3(0.84, 0.18, 0.07);
        vec3 copper = vec3(0.88, 0.34, 0.10);
        vec3 col = mix(crimson, mix(scarlet, copper, vHue), 0.45 + 0.45 * sin(vSpin * 0.7));
        gl_FragColor = vec4(col, vAlpha * 0.9);
      }
    `,
  });
  const fallingMapleLeaves = new THREE.Points(mapleLeafGeo, mapleLeafMat);
  fallingMapleLeaves.name = 'EducationFallingMapleLeaves';
  fallingMapleLeaves.frustumCulled = false;
  fallingMapleLeaves.userData.noMerge = true;
  fallingMapleLeaves.userData.nonCollidable = true;
  group.add(fallingMapleLeaves);

  // 4 Animated Garden Butterflies orbiting the VIT Gate hibiscus hedge & both Patent Statue beds
  interface GardenButterflyRig {
    root: THREE.Group;
    wingL: THREE.Mesh;
    wingR: THREE.Mesh;
    anchorX: number;
    anchorY: number;
    anchorZ: number;
    rx: number;
    rz: number;
    speed: number;
    phase: number;
  }
  const gardenButterflies: GardenButterflyRig[] = [];
  const butterflyBodyGeo = new THREE.BoxGeometry(0.012, 0.012, 0.048);
  const butterflyBodyMat = new THREE.MeshStandardMaterial({
    color: 0x1e1815,
    roughness: 0.7,
    metalness: 0.05,
  });
  const wingGeoL = new THREE.PlaneGeometry(0.052, 0.046);
  wingGeoL.rotateX(-Math.PI / 2);
  wingGeoL.translate(-0.026, 0, 0);
  const wingGeoR = new THREE.PlaneGeometry(0.052, 0.046);
  wingGeoR.rotateX(-Math.PI / 2);
  wingGeoR.translate(0.026, 0, 0);

  const butterflySpecs: Array<{
    ax: number;
    ay: number;
    az: number;
    rx: number;
    rz: number;
    speed: number;
    phase: number;
    hex: number;
  }> = [
    { ax: -14.2, ay: 1.38, az: -14.6, rx: 1.65, rz: 0.95, speed: 0.72, phase: 0.4, hex: 0xf59e0b },
    { ax: -13.6, ay: 1.48, az: -15.1, rx: 1.35, rz: 0.85, speed: 0.88, phase: 2.1, hex: 0xfb7185 },
    { ax: -14.5, ay: 1.36, az: 15.5, rx: 2.05, rz: 1.65, speed: 0.68, phase: 3.7, hex: 0x2dd4bf },
    { ax: 14.5, ay: 1.38, az: 15.5, rx: 2.05, rz: 1.65, speed: 0.76, phase: 5.2, hex: 0xfbbf24 },
  ];

  for (const bSpec of butterflySpecs) {
    const bRoot = new THREE.Group();
    bRoot.position.set(bSpec.ax, bSpec.ay, bSpec.az);
    bRoot.userData.noMerge = true;
    bRoot.userData.nonCollidable = true;

    const wingMat = new THREE.MeshStandardMaterial({
      color: bSpec.hex,
      emissive: bSpec.hex,
      emissiveIntensity: 0.14,
      roughness: 0.45,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    const body = new THREE.Mesh(butterflyBodyGeo, butterflyBodyMat);
    const wingL = new THREE.Mesh(wingGeoL, wingMat);
    const wingR = new THREE.Mesh(wingGeoR, wingMat);
    bRoot.add(body, wingL, wingR);
    group.add(bRoot);

    gardenButterflies.push({
      root: bRoot,
      wingL,
      wingR,
      anchorX: bSpec.ax,
      anchorY: bSpec.ay,
      anchorZ: bSpec.az,
      rx: bSpec.rx,
      rz: bSpec.rz,
      speed: bSpec.speed,
      phase: bSpec.phase,
    });
  }

  // Wind & Ambience Animation Driver for Education Precinct flora & butterflies
  const botanyWindDriver = new THREE.Object3D();
  botanyWindDriver.name = 'EducationBotanyWindDriver';
  botanyWindDriver.position.set(0, 1.0, 0);
  botanyWindDriver.userData.noMerge = true;
  botanyWindDriver.userData.nonCollidable = true;
  botanyWindDriver.userData.onEnvironmentUpdate = (env: {
    elapsed: number;
    windSpeed?: number;
    windX?: number;
    windZ?: number;
  }) => {
    const t = env.elapsed;
    const windSpeed = env.windSpeed ?? 1.0;
    updateBotanicalCraftTime(t, windSpeed);
    mapleLeafUniforms.uTime.value = t;
    mapleLeafUniforms.uWind.value = THREE.MathUtils.clamp(windSpeed * 0.32, 0.2, 1.15);
    mapleLeafUniforms.uWindDir.value.set(env.windX ?? 0.65, env.windZ ?? 0.35);

    for (const bf of gardenButterflies) {
      const a = t * bf.speed + bf.phase;
      const nx = bf.anchorX + Math.sin(a) * bf.rx + Math.sin(a * 2.1) * 0.28;
      const nz = bf.anchorZ + Math.cos(a * 0.85) * bf.rz + Math.cos(a * 1.7) * 0.24;
      const ny = bf.anchorY + Math.sin(t * 2.6 + bf.phase) * 0.16;
      const dx = nx - bf.root.position.x;
      const dz = nz - bf.root.position.z;
      bf.root.position.set(nx, ny, nz);
      if (dx * dx + dz * dz > 1e-7) {
        bf.root.rotation.y = Math.atan2(dx, dz);
      }
      const flap = Math.sin(t * 16.5 + bf.phase * 3.0) * 0.86;
      bf.wingL.rotation.z = flap;
      bf.wingR.rotation.z = -flap;
    }
  };
  group.add(botanyWindDriver);
  animatedNodes.push(botanyWindDriver);

  addEntranceStele(
    group,
    -24.2,
    -5.4,
    'EDUCATION QUAD',
    'VIT B.Tech CSE · KMSS Kathmandu',
    '#e05d44',
    textures,
    mats,
  );

  const light = new THREE.PointLight(0xffb464, 1.8, 30, 1.5);
  light.position.set(0, 6.2, 0);
  group.add(light);
  beaconLights.push(light);

  group.add(makeContactShadowDisc(7.4, textures.contactShadowMap));

  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(56, 22, 56),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 10.0;
  hitMesh.layers.set(1);
  hitMesh.userData.noMerge = true;
  group.add(hitMesh);

  for (const node of animatedNodes) node.userData.noMerge = true;
  mergeStaticMeshesByMaterial(group, { preserveCustomShaderMaterials: true });

  return { group, hitMesh, beaconLights, animatedNodes };
}

/**
 * 2. PROJECTS FOUNDRY CAMPUS (68m x 64m) — Central Atrium + 8 Dedicated Project Pavilions
 */
export function createProjectsFoundryCampus(textures: ProceduralTextureSet): LandmarkBuildResult {
  const spec = EAST_PORTFOLIO_PRECINCTS['aniflow-studio'];
  const mats = createPortfolioCampusMaterials(textures);
  const group = new THREE.Group();
  const beaconLights: THREE.PointLight[] = [];
  const animatedNodes: THREE.Object3D[] = [];

  buildPrecinctShell(group, spec, mats, {
    plazaMat: mats.slatePlazaMat,
    trimMat: mats.obsidianSteelMat,
    archAccentMat: mats.cyanAccentMat,
    gateTitle: 'SYSTEMS & PROJECTS FOUNDRY',
  });

  // Central Local-First Systems Atrium Core (0, 0)
  const core = new THREE.Group();
  core.position.y = 0.1;
  const dais = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.72, 8.8), mats.obsidianSteelMat);
  dais.position.y = 0.36;
  dais.castShadow = true;
  dais.receiveShadow = true;
  core.add(dais);

  for (const [px, pz] of [
    [-3.6, -3.6], [3.6, -3.6], [-3.6, 3.6], [3.6, 3.6],
  ] as Array<[number, number]>) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.68, 9.2, 0.68), mats.brushedAluminumMat);
    col.position.set(px, 5.2, pz);
    col.castShadow = true;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 7.6, 0.74), mats.cyanAccentMat);
    strip.position.set(px, 5.2, pz);
    core.add(col, strip);
  }

  const hubDeck = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.44, 9.4), mats.obsidianSteelMat);
  hubDeck.position.y = 9.95;
  hubDeck.castShadow = true;
  core.add(hubDeck);

  // Louvered Steel Atrium Canopy & Mast
  for (let i = -4; i <= 4; i++) {
    const louver = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.22, 0.14), mats.brushedAluminumMat);
    louver.position.set(0, 10.35, i * 0.96);
    core.add(louver);
  }
  const gyroOuter = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.09, 10, 32), mats.cyanAccentMat);
  gyroOuter.position.y = 12.6;
  gyroOuter.rotation.x = Math.PI / 4;
  const gyroCore = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), mats.brushedAluminumMat);
  gyroCore.position.y = 12.6;
  core.add(gyroOuter, gyroCore);
  animatedNodes.push(gyroOuter, gyroCore);

  // 4-sided Central Foundry Billboard
  addFramedBoard(core, 6.2, 3.1, mats.foundryHubMat, mats.obsidianSteelMat, 0, 5.4, 4.05, 0, false);
  addFramedBoard(core, 6.2, 3.1, mats.foundryHubMat, mats.obsidianSteelMat, 0, 5.4, -4.05, Math.PI, false);
  addFramedBoard(core, 6.2, 3.1, mats.foundryHubMat, mats.obsidianSteelMat, -4.05, 5.4, 0, -Math.PI / 2, false);
  addFramedBoard(core, 6.2, 3.1, mats.foundryHubMat, mats.obsidianSteelMat, 4.05, 5.4, 0, Math.PI / 2, false);
  group.add(core);

  // 8 Distinct Walk-Up Project Pavilions
  const buildPavilion = (p: ProjectPavilionSpec) => {
    const pav = new THREE.Group();
    pav.position.set(p.lx, 0.1, p.lz);
    const faceDir = p.lz < 0 ? 1 : -1;
    const rotY = faceDir > 0 ? 0 : Math.PI;

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(p.halfX * 2, 0.62, p.halfZ * 2),
      mats.sandstoneMat,
    );
    base.position.y = 0.31;
    base.castShadow = true;
    base.receiveShadow = true;

    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(p.halfX * 1.82, 4.3, p.halfZ * 1.72),
      mats.obsidianSteelMat,
    );
    chassis.position.y = 2.75;
    chassis.castShadow = true;

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(p.halfX * 2.04, 0.34, p.halfZ * 1.94),
      mats.brushedAluminumMat,
    );
    roof.position.y = 5.05;
    roof.castShadow = true;

    const accentMat = new THREE.MeshStandardMaterial({
      color: p.accent,
      emissive: p.accent,
      emissiveIntensity: 0.9,
      roughness: 0.25,
    });
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(p.halfX * 2.08, 0.12, p.halfZ * 1.98),
      accentMat,
    );
    trim.position.y = 5.28;

    // Distinct architectural signature sculpture atop each pavilion
    const turret = new THREE.Mesh(
      p.id === 'agentvault'
        ? new THREE.CylinderGeometry(1.1, 1.35, 1.6, 6)
        : p.id === 'burn'
          ? new THREE.CylinderGeometry(1.2, 1.2, 1.5, 16)
          : p.id === 'originlayer' || p.id === 'myna'
            ? new THREE.OctahedronGeometry(1.1, 0)
            : new THREE.BoxGeometry(2.1, 1.4, 2.1),
      mats.brushedAluminumMat,
    );
    turret.position.y = 6.15;
    turret.castShadow = true;

    const screenMat = mats.getProjectScreenMat(p);
    addFramedBoard(
      pav,
      p.halfX * 1.55,
      3.15,
      screenMat,
      mats.brushedAluminumMat,
      0,
      2.9,
      faceDir * (p.halfZ * 0.88),
      rotY,
      false,
    );

    pav.add(base, chassis, roof, trim, turret);
    group.add(pav);
  };

  PROJECTS_FOUNDRY_PAVILIONS.forEach(buildPavilion);

  // 4 Liquid-Cooled Compute Racks flanking the Atrium (±6.8, ±6.8)
  for (const [rx, rz] of [
    [-6.8, -6.8], [6.8, -6.8], [-6.8, 6.8], [6.8, 6.8],
  ] as Array<[number, number]>) {
    const rack = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 3.4, 8), mats.obsidianSteelMat);
    rack.position.set(rx, 1.8, rz);
    rack.castShadow = true;
    const led = new THREE.Mesh(new THREE.CylinderGeometry(0.94, 0.94, 0.22, 8), mats.cyanAccentMat);
    led.position.set(rx, 3.1, rz);
    group.add(rack, led);
  }

  addEntranceStele(
    group,
    -30.2,
    -5.6,
    'PROJECTS FOUNDRY',
    '8 Local-First AI & Security Builds',
    '#38bdf8',
    textures,
    mats,
  );

  const light = new THREE.PointLight(0x38bdf8, 1.9, 34, 1.5);
  light.position.set(0, 7.5, 0);
  group.add(light);
  beaconLights.push(light);

  group.add(makeContactShadowDisc(8.0, textures.contactShadowMap));

  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(68, 16, 64),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 7.5;
  hitMesh.layers.set(1);
  hitMesh.userData.noMerge = true;
  group.add(hitMesh);

  for (const node of animatedNodes) node.userData.noMerge = true;
  mergeStaticMeshesByMaterial(group, { preserveCustomShaderMaterials: true });

  return { group, hitMesh, beaconLights, animatedNodes };
}

/**
 * 3. RESEARCH & PATENTS COMPLEX (60m x 58m) — B-SAFE.AI Bio-Sensor Dome
 *    + OriginLayer Forensic Hall + Overhead Skybridge + Twin Patent Rotunda
 */
export function createResearchPatentComplex(textures: ProceduralTextureSet): LandmarkBuildResult {
  const spec = EAST_PORTFOLIO_PRECINCTS['breath-sensor-lab'];
  const mats = createPortfolioCampusMaterials(textures);
  const group = new THREE.Group();
  const beaconLights: THREE.PointLight[] = [];
  const animatedNodes: THREE.Object3D[] = [];

  buildPrecinctShell(group, spec, mats, {
    plazaMat: mats.granitePlazaMat,
    trimMat: mats.obsidianSteelMat,
    archAccentMat: mats.violetAccentMat,
    gateTitle: 'RESEARCH & PATENTS SANCTUARY',
  });

  // Central Twin-Patent Seal Rotunda (0, 0, r = 4.2m)
  const rotunda = new THREE.Group();
  rotunda.position.y = 0.1;
  const rPlinth = new THREE.Mesh(new THREE.CylinderGeometry(4.0, 4.3, 0.65, 24), mats.sandstoneMat);
  rPlinth.position.y = 0.325;
  rPlinth.castShadow = true;
  rPlinth.receiveShadow = true;
  rotunda.add(rPlinth);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4.6, 12), mats.brushedAluminumMat);
    col.position.set(Math.cos(a) * 3.4, 2.95, Math.sin(a) * 3.4);
    col.castShadow = true;
    rotunda.add(col);
  }
  const rRingTop = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.24, 10, 32), mats.obsidianSteelMat);
  rRingTop.rotation.x = Math.PI / 2;
  rRingTop.position.y = 5.35;
  rotunda.add(rRingTop);

  const orbitalSeal = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 1), mats.violetAccentMat);
  orbitalSeal.position.y = 3.2;
  const orbitalRing = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.075, 8, 32), mats.cyanAccentMat);
  orbitalRing.position.y = 3.2;
  orbitalRing.rotation.x = Math.PI / 3;
  rotunda.add(orbitalSeal, orbitalRing);
  animatedNodes.push(orbitalSeal, orbitalRing);
  group.add(rotunda);

  // West Wing (-17.5, -1.5): B-SAFE.AI Geodesic Bio-Sensor Dome (r = 7.6m)
  const bsafeWing = new THREE.Group();
  bsafeWing.position.set(-17.5, 0.1, -1.5);
  const bBase = new THREE.Mesh(new THREE.CylinderGeometry(7.3, 7.6, 0.72, 24), mats.whitePlasterMat);
  bBase.position.y = 0.36;
  bBase.castShadow = true;
  bBase.receiveShadow = true;
  const bGlass = new THREE.Mesh(
    new THREE.SphereGeometry(6.2, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.54),
    mats.cleanGlassMat,
  );
  bGlass.position.y = 0.72;
  bGlass.renderOrder = 2;
  const bWire = new THREE.Mesh(
    new THREE.IcosahedronGeometry(6.28, 1),
    new THREE.MeshStandardMaterial({
      color: 0x4b5563,
      wireframe: true,
      roughness: 0.35,
      metalness: 0.85,
    }),
  );
  bWire.position.y = 2.8;

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 3.6, 12), mats.brushedAluminumMat);
    col.position.set(Math.cos(a) * 3.8, 2.5, Math.sin(a) * 3.8);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), mats.violetAccentMat);
    tip.position.set(Math.cos(a) * 3.8, 4.45, Math.sin(a) * 3.8);
    bsafeWing.add(col, tip);
  }
  const genCore = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4, 0), mats.violetAccentMat);
  genCore.position.y = 3.8;
  bsafeWing.add(bBase, bGlass, bWire, genCore);
  animatedNodes.push(genCore);
  addFramedBoard(bsafeWing, 6.2, 3.8, mats.bsafePatentMat, mats.obsidianSteelMat, 5.2, 2.8, 5.5, 0.45, true);
  group.add(bsafeWing);

  // East Wing (17.5, -1.5): OriginLayer Optical Forensics & Paper Hall
  const origWing = new THREE.Group();
  origWing.position.set(17.5, 0.1, -1.5);
  const oBase = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.72, 17.0), mats.sandstoneMat);
  oBase.position.y = 0.36;
  oBase.castShadow = true;
  oBase.receiveShadow = true;
  const oHall = new THREE.Mesh(new THREE.BoxGeometry(12.6, 5.8, 15.2), mats.obsidianSteelMat);
  oHall.position.y = 3.6;
  oHall.castShadow = true;
  const oCrown = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.55, 16.4), mats.brushedAluminumMat);
  oCrown.position.y = 6.75;
  oCrown.castShadow = true;
  const oRoofPrism = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2.4, 4), mats.cleanGlassMat);
  oRoofPrism.rotation.y = Math.PI / 4;
  oRoofPrism.position.y = 8.15;
  origWing.add(oBase, oHall, oCrown, oRoofPrism);
  addFramedBoard(origWing, 6.6, 4.1, mats.originPatentMat, mats.brushedAluminumMat, -6.42, 3.4, 0, -Math.PI / 2, false);
  group.add(origWing);

  // Elevated Glass Skybridge (spans at y = 6.2m safely clear of players walking below)
  const skybridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(22.5, 0.36, 3.2), mats.brushedAluminumMat);
  skybridgeDeck.position.set(0, 6.3, -1.5);
  skybridgeDeck.castShadow = true;
  const skybridgeGlass = new THREE.Mesh(new THREE.BoxGeometry(22.2, 2.2, 2.8), mats.cleanGlassMat);
  skybridgeGlass.position.set(0, 7.6, -1.5);
  const skybridgeRoof = new THREE.Mesh(new THREE.BoxGeometry(22.6, 0.24, 3.3), mats.obsidianSteelMat);
  skybridgeRoof.position.set(0, 8.85, -1.5);
  group.add(skybridgeDeck, skybridgeGlass, skybridgeRoof);

  // North Reading Cloister Stele Pavilions (±10.5, -18.5)
  const paperStele = new THREE.Group();
  paperStele.position.set(-10.5, 0.1, -18.5);
  const psBase = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.52, 4.8), mats.sandstoneMat);
  psBase.position.y = 0.26;
  const psMon = new THREE.Mesh(new THREE.BoxGeometry(6.2, 4.1, 0.65), mats.obsidianSteelMat);
  psMon.position.y = 2.55;
  psMon.castShadow = true;
  paperStele.add(psBase, psMon);
  addFramedBoard(paperStele, 5.8, 3.6, mats.researchPaperMat, mats.amberAccentMat, 0, 2.55, 0.36, 0, true);
  group.add(paperStele);

  const patStele = new THREE.Group();
  patStele.position.set(10.5, 0.1, -18.5);
  const ptBase = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.52, 4.8), mats.sandstoneMat);
  ptBase.position.y = 0.26;
  const ptMon = new THREE.Mesh(new THREE.BoxGeometry(6.2, 4.1, 0.65), mats.obsidianSteelMat);
  ptMon.position.y = 2.55;
  ptMon.castShadow = true;
  patStele.add(ptBase, ptMon);
  addFramedBoard(patStele, 5.8, 3.6, mats.bsafePatentMat, mats.violetAccentMat, 0, 2.55, 0.36, 0, true);
  group.add(patStele);

  addEntranceStele(
    group,
    -6.0,
    25.0,
    'RESEARCH & PATENTS',
    'IN202641010439 · IN202641117426',
    '#a78bfa',
    textures,
    mats,
  );

  const light = new THREE.PointLight(0xa78bfa, 1.9, 32, 1.5);
  light.position.set(0, 6.4, -1.5);
  group.add(light);
  beaconLights.push(light);

  group.add(makeContactShadowDisc(7.5, textures.contactShadowMap));

  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(60, 14, 58),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 6.5;
  hitMesh.layers.set(1);
  hitMesh.userData.noMerge = true;
  group.add(hitMesh);

  for (const node of animatedNodes) node.userData.noMerge = true;
  mergeStaticMeshesByMaterial(group, { preserveCustomShaderMaterials: true });

  return { group, hitMesh, beaconLights, animatedNodes };
}

/**
 * 4. OPEN SOURCE COMMONS (66m x 62m) — Commit-DAG Citadel Spire
 *    + NandhaKishorM/laya 320-PR Pavilion + code-charity Guild Hall + 16 Org Steles
 */
export function createOpenSourceCommons(textures: ProceduralTextureSet): LandmarkBuildResult {
  const spec = EAST_PORTFOLIO_PRECINCTS['agent-infra-monolith'];
  const mats = createPortfolioCampusMaterials(textures);
  const group = new THREE.Group();
  const beaconLights: THREE.PointLight[] = [];
  const animatedNodes: THREE.Object3D[] = [];

  buildPrecinctShell(group, spec, mats, {
    plazaMat: mats.slatePlazaMat,
    trimMat: mats.obsidianSteelMat,
    archAccentMat: mats.emeraldAccentMat,
    gateTitle: 'OPEN SOURCE COMMONS · 380+ PRs',
  });

  // Central Commit-DAG Citadel Spire (0, 0) — 15m tall stepped basalt/emerald spire
  const spire = new THREE.Group();
  spire.position.y = 0.1;
  const sPlinth = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.72, 8.6), mats.obsidianSteelMat);
  sPlinth.position.y = 0.36;
  sPlinth.castShadow = true;
  sPlinth.receiveShadow = true;
  spire.add(sPlinth);

  for (const [px, pz, h] of [
    [-2.4, -2.4, 9.5],
    [2.4, -2.4, 9.5],
    [-2.4, 2.4, 8.2],
    [2.4, 2.4, 8.2],
    [0, 0, 13.8],
  ] as Array<[number, number, number]>) {
    const w = px === 0 ? 2.4 : 1.35;
    const col = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), mats.obsidianSteelMat);
    col.position.set(px, 0.72 + h / 2, pz);
    col.castShadow = true;
    const eBand = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.24, w + 0.14), mats.emeraldAccentMat);
    eBand.position.set(px, 0.72 + h * 0.76, pz);
    const sBand = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.18, w + 0.12), mats.brushedAluminumMat);
    sBand.position.set(px, 0.72 + h * 0.44, pz);
    spire.add(col, eBand, sBand);
  }

  const shieldCore = new THREE.Mesh(new THREE.OctahedronGeometry(1.45, 0), mats.brushedAluminumMat);
  shieldCore.position.y = 15.8;
  const shieldRing = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.085, 8, 32), mats.emeraldAccentMat);
  shieldRing.position.y = 15.8;
  shieldRing.rotation.x = Math.PI / 3;
  spire.add(shieldCore, shieldRing);
  animatedNodes.push(shieldCore, shieldRing);

  addFramedBoard(spire, 6.8, 3.4, mats.ossMasterBannerMat, mats.emeraldAccentMat, 0, 3.2, 4.1, 0, false);
  addFramedBoard(spire, 6.8, 3.4, mats.ossMasterBannerMat, mats.emeraldAccentMat, -4.1, 3.2, 0, -Math.PI / 2, false);
  group.add(spire);

  // 4 Corner Contribution Guild Halls (±19, ±17.5)
  const corners: Array<{
    lx: number;
    lz: number;
    boardMat: THREE.MeshStandardMaterial;
    accentMat: THREE.Material;
    rotY: number;
  }> = [
    { lx: -19, lz: -17.5, boardMat: mats.layaPavilionMat, accentMat: mats.emeraldAccentMat, rotY: 0 },
    { lx: 19, lz: -17.5, boardMat: mats.codeCharityMat, accentMat: mats.cyanAccentMat, rotY: 0 },
    { lx: -19, lz: 17.5, boardMat: mats.ossMasterBannerMat, accentMat: mats.amberAccentMat, rotY: Math.PI },
    { lx: 19, lz: 17.5, boardMat: mats.codeCharityMat, accentMat: mats.violetAccentMat, rotY: Math.PI },
  ];

  for (const c of corners) {
    const hall = new THREE.Group();
    hall.position.set(c.lx, 0.1, c.lz);
    const hBase = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.65, 10.2), mats.sandstoneMat);
    hBase.position.y = 0.325;
    hBase.castShadow = true;
    hBase.receiveShadow = true;
    const hBody = new THREE.Mesh(new THREE.BoxGeometry(11.4, 4.6, 8.8), mats.obsidianSteelMat);
    hBody.position.y = 2.95;
    hBody.castShadow = true;
    const hRoof = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.42, 9.8), mats.brushedAluminumMat);
    hRoof.position.y = 5.45;
    hRoof.castShadow = true;
    const hStrip = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.12, 9.9), c.accentMat);
    hStrip.position.y = 5.72;
    hall.add(hBase, hBody, hRoof, hStrip);

    const zFace = c.rotY === 0 ? 4.46 : -4.46;
    addFramedBoard(hall, 7.6, 3.8, c.boardMat, mats.brushedAluminumMat, 0, 3.0, zFace, c.rotY, false);
    group.add(hall);
  }

  // 16 Sculpted Upstream Org Steles at exact OPEN_SOURCE_ORG_STELES coordinates
  for (const st of OPEN_SOURCE_ORG_STELES) {
    const sg = new THREE.Group();
    sg.position.set(st.lx, 0.1, st.lz);
    sg.rotation.y = Math.atan2(-st.lx, -st.lz);

    const sBase = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 1.02, 0.42, 8), mats.sandstoneMat);
    sBase.position.y = 0.21;
    sBase.castShadow = true;
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(1.32, 3.2, 0.56), mats.obsidianSteelMat);
    shaft.position.y = 2.02;
    shaft.castShadow = true;
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshStandardMaterial({
        color: st.accent,
        emissive: st.accent,
        emissiveIntensity: 0.95,
        roughness: 0.2,
      }),
    );
    crystal.position.y = 3.98;

    const pMat = mats.getOrgSteleMat(st);
    addFramedBoard(sg, 1.24, 1.24, pMat, mats.brushedAluminumMat, 0, 2.35, 0.31, 0, false);
    sg.add(sBase, shaft, crystal);
    group.add(sg);
  }

  addEntranceStele(
    group,
    -29.2,
    -5.6,
    'OPEN SOURCE COMMONS',
    '380 PRs · 28 Repos · 21 Owners',
    '#10b981',
    textures,
    mats,
  );

  const light = new THREE.PointLight(0x10b981, 1.9, 34, 1.5);
  light.position.set(0, 8.0, 0);
  group.add(light);
  beaconLights.push(light);

  group.add(makeContactShadowDisc(7.8, textures.contactShadowMap));

  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(66, 18, 62),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 8.5;
  hitMesh.layers.set(1);
  hitMesh.userData.noMerge = true;
  group.add(hitMesh);

  for (const node of animatedNodes) node.userData.noMerge = true;
  mergeStaticMeshesByMaterial(group, { preserveCustomShaderMaterials: true });

  return { group, hitMesh, beaconLights, animatedNodes };
}

/**
 * 5. EXPERIENCE & CREDENTIALS HALL (54m x 52m) — Nova Software Company
 *    + Nepal Telecom FTTH/ODN Microwave Relay + 6 Verified Certifications
 */
export function createExperienceCertsComplex(textures: ProceduralTextureSet): LandmarkBuildResult {
  const spec = EAST_PORTFOLIO_PRECINCTS['nova-experience-campus'];
  const mats = createPortfolioCampusMaterials(textures);
  const group = new THREE.Group();
  const beaconLights: THREE.PointLight[] = [];
  const animatedNodes: THREE.Object3D[] = [];

  buildPrecinctShell(group, spec, mats, {
    plazaMat: mats.granitePlazaMat,
    trimMat: mats.obsidianSteelMat,
    archAccentMat: mats.cyanAccentMat,
    gateTitle: 'CAREER & CERTIFICATIONS HALL',
  });

  // Central Career Timeline Compass Obelisk (0, 0, r = 3.3m)
  const obelisk = new THREE.Group();
  obelisk.position.y = 0.1;
  const oBase = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.3, 0.56, 16), mats.sandstoneMat);
  oBase.position.y = 0.28;
  oBase.castShadow = true;
  oBase.receiveShadow = true;
  const oShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 1.05, 7.6, 8), mats.obsidianSteelMat);
  oShaft.position.y = 4.35;
  oShaft.castShadow = true;
  const oTip = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.4, 8), mats.brassMat);
  oTip.position.y = 8.85;
  const oHalo = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.06, 8, 28), mats.cyanAccentMat);
  oHalo.position.y = 8.2;
  oHalo.rotation.x = Math.PI / 3;
  obelisk.add(oBase, oShaft, oTip, oHalo);
  animatedNodes.push(oHalo);
  group.add(obelisk);

  // NW (-14.5, -12.5): Nova Software Company Pvt. Ltd. Studio
  const nova = new THREE.Group();
  nova.position.set(-14.5, 0.1, -12.5);
  const nBase = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.65, 9.8), mats.sandstoneMat);
  nBase.position.y = 0.325;
  nBase.castShadow = true;
  nBase.receiveShadow = true;
  const nBody = new THREE.Mesh(new THREE.BoxGeometry(11.0, 5.2, 8.4), mats.obsidianSteelMat);
  nBody.position.y = 3.25;
  nBody.castShadow = true;
  const nGlass = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 3.8), mats.windowBayMat);
  nGlass.position.set(0, 3.4, -4.22);
  nGlass.rotation.y = Math.PI;
  const nRoof = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.36, 9.6), mats.brushedAluminumMat);
  nRoof.position.y = 6.0;
  nRoof.castShadow = true;
  nova.add(nBase, nBody, nGlass, nRoof);
  addFramedBoard(nova, 7.6, 3.8, mats.novaStudioMat, mats.brushedAluminumMat, 0, 3.2, 4.28, 0, false);
  group.add(nova);

  // NE (14.5, -12.5): Nepal Telecom Wire Line Directorate & 14m Microwave Relay Tower
  const telecom = new THREE.Group();
  telecom.position.set(14.5, 0.1, -12.5);
  const tBase = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.65, 9.8), mats.sandstoneMat);
  tBase.position.y = 0.325;
  tBase.castShadow = true;
  tBase.receiveShadow = true;
  const tShelter = new THREE.Mesh(new THREE.BoxGeometry(10.6, 4.2, 7.8), mats.whitePlasterMat);
  tShelter.position.y = 2.75;
  tShelter.castShadow = true;
  const tTrim = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.28, 8.2), mats.cyanAccentMat);
  tTrim.position.y = 4.95;

  // 4-legged Tapered Steel Microwave Lattice Mast atop Telecom Hall (rising to 14.2m)
  for (const lx of [-1.25, 1.25]) {
    for (const lz of [-1.25, 1.25]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.15, 8.4, 8), mats.brushedAluminumMat);
      leg.position.set(lx * 0.72, 9.2, lz * 0.72);
      leg.rotation.z = lx * 0.06;
      leg.rotation.x = -lz * 0.06;
      leg.castShadow = true;
      telecom.add(leg);
    }
  }
  for (const cy of [6.8, 9.2, 11.6]) {
    const ring = new THREE.Mesh(new THREE.BoxGeometry(2.2 - (cy - 6.8) * 0.15, 0.12, 2.2 - (cy - 6.8) * 0.15), mats.obsidianSteelMat);
    ring.position.y = cy;
    telecom.add(ring);
  }
  const dishGroup = new THREE.Group();
  dishGroup.position.set(0, 12.6, 0);
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.35, 0.45, 20), mats.whitePlasterMat);
  dish.rotation.x = Math.PI / 2.4;
  dish.position.z = 0.45;
  const beaconCap = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), mats.amberAccentMat);
  beaconCap.position.y = 1.25;
  dishGroup.add(dish, beaconCap);
  telecom.add(dishGroup);
  animatedNodes.push(dishGroup);

  // Colored FTTH Fiber Optic Cable Spools beside Telecom Yard
  for (let si = 0; si < 3; si++) {
    const spool = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.7, 14), mats.brassMat);
    spool.rotation.z = Math.PI / 2;
    spool.position.set(-4.2 + si * 1.4, 1.05, -4.4);
    telecom.add(spool);
  }
  telecom.add(tBase, tShelter, tTrim);
  addFramedBoard(telecom, 7.6, 3.8, mats.nepalTelecomMat, mats.obsidianSteelMat, 0, 2.9, 3.96, 0, false);
  group.add(telecom);

  // SW & SE (±14.5, 12.5): Twin Hall of Credentials (3 Illuminated Certs per Wing = 6 Total)
  const certsLeft: Array<[string, string, string, string, string]> = [
    ['ibm', 'GEN AI Using IBM Watsonx', 'AdroitProLearn', 'Jun 2025', '#38bdf8'],
    ['ms', 'System Administration', 'Microsoft & LinkedIn', 'Sep 2024', '#60a5fa'],
    ['tata', 'GenAI Data Analytics', 'Tata Forage', 'Oct 2025', '#34d399'],
  ];
  const certsRight: Array<[string, string, string, string, string]> = [
    ['deloitte-da', 'Data Analytics', 'Deloitte Australia', 'Oct 2025', '#10b981'],
    ['deloitte-tech', 'Technology Consulting', 'Deloitte Australia', 'Oct 2025', '#22d3ee'],
    ['deloitte-cyber', 'Cyber Security', 'Deloitte Australia', 'Oct 2025', '#a78bfa'],
  ];

  const buildCertPavilion = (
    lx: number,
    lz: number,
    certs: Array<[string, string, string, string, string]>,
  ) => {
    const cg = new THREE.Group();
    cg.position.set(lx, 0.1, lz);
    const cBase = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.62, 9.4), mats.sandstoneMat);
    cBase.position.y = 0.31;
    cBase.castShadow = true;
    cBase.receiveShadow = true;
    const cWall = new THREE.Mesh(new THREE.BoxGeometry(11.4, 4.4, 1.2), mats.obsidianSteelMat);
    cWall.position.set(0, 2.8, 3.2);
    cWall.castShadow = true;
    const cRoof = new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.38, 9.2), mats.sandstoneMat);
    cRoof.position.y = 5.2;
    cRoof.castShadow = true;
    for (const cx of [-5.2, -1.75, 1.75, 5.2]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 4.4, 12), mats.sandstoneMat);
      col.position.set(cx, 2.8, -3.8);
      col.castShadow = true;
      cg.add(col);
    }
    cg.add(cBase, cWall, cRoof);

    certs.forEach(([id, title, issuer, date, accent], idx) => {
      const bx = (idx - 1) * 3.55;
      const certMat = mats.getCertPlaqueMat(id, title, issuer, date, accent);
      addFramedBoard(cg, 3.15, 1.9, certMat, mats.brassMat, bx, 2.75, 2.52, Math.PI, false);
    });
    group.add(cg);
  };

  buildCertPavilion(-14.5, 12.5, certsLeft);
  buildCertPavilion(14.5, 12.5, certsRight);

  addEntranceStele(
    group,
    -23.2,
    -5.2,
    'EXPERIENCE & CERTS',
    'Nova Software · Nepal Telecom · 6 Certs',
    '#06b6d4',
    textures,
    mats,
  );

  const light = new THREE.PointLight(0x22d3ee, 1.8, 30, 1.5);
  light.position.set(0, 7.0, 0);
  group.add(light);
  beaconLights.push(light);

  group.add(makeContactShadowDisc(6.8, textures.contactShadowMap));

  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(54, 16, 52),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 7.5;
  hitMesh.layers.set(1);
  hitMesh.userData.noMerge = true;
  group.add(hitMesh);

  for (const node of animatedNodes) node.userData.noMerge = true;
  mergeStaticMeshesByMaterial(group, { preserveCustomShaderMaterials: true });

  return { group, hitMesh, beaconLights, animatedNodes };
}

/**
 * 6. KATHMANDU SIGNAL HUB (50m x 50m at (142, 296)) — Contact Plaza
 *    + UTC+05:45 Observatory + Diplomatic Postbox Portico + 6 Channel Pylons
 */
export function createRecruiterEmbassy(textures: ProceduralTextureSet): LandmarkBuildResult {
  const spec = EAST_PORTFOLIO_PRECINCTS['recruiter-beacon'];
  const mats = createPortfolioCampusMaterials(textures);
  const group = new THREE.Group();
  const beaconLights: THREE.PointLight[] = [];
  const animatedNodes: THREE.Object3D[] = [];

  buildPrecinctShell(group, spec, mats, {
    plazaMat: mats.granitePlazaMat,
    trimMat: mats.crimsonGateMat,
    archAccentMat: mats.amberAccentMat,
    gateTitle: 'KATHMANDU SIGNAL HUB · CONTACT',
  });

  // Central Signal Observatory Tower (0, 0, r = 4.1m)
  const obs = new THREE.Group();
  obs.position.y = 0.1;
  const oPlinth = new THREE.Mesh(new THREE.CylinderGeometry(3.85, 4.1, 0.75, 16), mats.sandstoneMat);
  oPlinth.position.y = 0.375;
  oPlinth.castShadow = true;
  oPlinth.receiveShadow = true;
  const oBaseTower = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.55, 5.2, 16), mats.brickMat);
  oBaseTower.position.y = 3.35;
  oBaseTower.castShadow = true;
  const oGallery = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 2.25, 0.72, 16), mats.brassMat);
  oGallery.position.y = 6.25;
  const oLanternDrum = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.75, 2.4, 16), mats.obsidianSteelMat);
  oLanternDrum.position.y = 7.8;
  oLanternDrum.castShadow = true;

  const beaconCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), mats.amberAccentMat);
  beaconCrystal.position.y = 10.6;
  const orbitalRing = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.08, 8, 32), mats.brassMat);
  orbitalRing.position.y = 10.6;
  orbitalRing.rotation.x = Math.PI / 3;
  const uplinkDish = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 0.35, 0.42, 20), mats.brushedAluminumMat);
  uplinkDish.position.set(0, 12.2, 0.4);
  uplinkDish.rotation.x = Math.PI / 3;
  obs.add(oPlinth, oBaseTower, oGallery, oLanternDrum, beaconCrystal, orbitalRing, uplinkDish);
  animatedNodes.push(beaconCrystal, orbitalRing, uplinkDish);
  group.add(obs);

  // SW Portico (-8.8, 7.2): Crimson & Royal Brass Diplomatic Postbox Portico
  const postPortico = new THREE.Group();
  postPortico.position.set(-8.8, 0.1, 7.2);
  const pPad = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.48, 3.6), mats.sandstoneMat);
  pPad.position.y = 0.24;
  pPad.castShadow = true;
  for (const [cx, cz] of [
    [-1.7, -1.3], [1.7, -1.3], [-1.7, 1.3], [1.7, 1.3],
  ] as Array<[number, number]>) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.1, 10), mats.brassMat);
    col.position.set(cx, 1.95, cz);
    col.castShadow = true;
    postPortico.add(col);
  }
  const pRoof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.25, 4), mats.crimsonGateMat);
  pRoof.rotation.y = Math.PI / 4;
  pRoof.position.y = 4.1;
  pRoof.castShadow = true;

  const boxPed = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 1.2, 12), mats.brassMat);
  boxPed.position.y = 1.05;
  const mailBox = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.05, 1.02), mats.crimsonGateMat);
  mailBox.position.y = 2.08;
  mailBox.castShadow = true;
  const mailSlot = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.12, 0.12), mats.brassMat);
  mailSlot.position.set(0, 2.24, 0.54);
  postPortico.add(pPad, pRoof, boxPed, mailBox, mailSlot);
  group.add(postPortico);

  // SE Alcove (8.8, 7.2): Direct Contact Dispatch Ledger Kiosk
  const kiosk = new THREE.Group();
  kiosk.position.set(8.8, 0.1, 7.2);
  const kBase = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.48, 3.6), mats.sandstoneMat);
  kBase.position.y = 0.24;
  const kFrame = new THREE.Mesh(new THREE.BoxGeometry(4.1, 2.8, 0.52), mats.obsidianSteelMat);
  kFrame.position.y = 1.85;
  kFrame.castShadow = true;
  kiosk.add(kBase, kFrame);
  addFramedBoard(kiosk, 3.7, 2.2, mats.contactDispatchMat, mats.amberAccentMat, 0, 1.85, 0.29, 0, true);
  group.add(kiosk);

  // 6 Interactive Channel Pylons matching exact circles in portfolioCampusData
  const channels: Array<[string, string, string, string, number, number]> = [
    ['github', 'GitHub OSS', '@aashish254 · 380 PRs', '#10b981', -11.5, -10.5],
    ['linkedin', 'LinkedIn', 'Aashish Mahato', '#38bdf8', -5.8, -14.5],
    ['leetcode', 'LeetCode', '@aashish124', '#f59e0b', 5.8, -14.5],
    ['youtube', 'YouTube Channel', '@Altosity', '#ef4444', 11.5, -10.5],
    ['email', 'Direct Dispatch', 'aashishmahato254@gmail.com', '#fbbf24', -14.5, 12.5],
    ['website', 'Portfolio Web', 'aashishkumarmahato.com.np', '#a78bfa', 14.5, 12.5],
  ];

  for (const [id, title, handle, accent, lx, lz] of channels) {
    const pg = new THREE.Group();
    pg.position.set(lx, 0.1, lz);
    pg.rotation.y = Math.atan2(-lx, -lz);

    const pBase = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.15, 0.48, 12), mats.sandstoneMat);
    pBase.position.y = 0.24;
    pBase.castShadow = true;
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.65, 3.4, 0.56), mats.obsidianSteelMat);
    pillar.position.y = 2.15;
    pillar.castShadow = true;
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.72, 4), mats.brassMat);
    crown.rotation.y = Math.PI / 4;
    crown.position.y = 4.22;

    const pMat = mats.getChannelPylonMat(id, title, handle, accent);
    addFramedBoard(pg, 1.5, 1.12, pMat, mats.amberAccentMat, 0, 2.45, 0.31, 0, false);
    pg.add(pBase, pillar, crown);
    group.add(pg);
  }

  addEntranceStele(
    group,
    -21.2,
    -5.2,
    'KATHMANDU SIGNAL HUB',
    'UTC+05:45 · Direct Contact',
    '#f59e0b',
    textures,
    mats,
  );

  const light = new THREE.PointLight(0xf59e0b, 2.0, 32, 1.5);
  light.position.set(0, 9.2, 0);
  group.add(light);
  beaconLights.push(light);

  group.add(makeContactShadowDisc(6.8, textures.contactShadowMap));

  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(50, 15, 50),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 7.0;
  hitMesh.layers.set(1);
  hitMesh.userData.noMerge = true;
  group.add(hitMesh);

  for (const node of animatedNodes) node.userData.noMerge = true;
  mergeStaticMeshesByMaterial(group, { preserveCustomShaderMaterials: true });

  return { group, hitMesh, beaconLights, animatedNodes };
}
