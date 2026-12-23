import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ProceduralTextureSet } from './proceduralTextures';
import { BRIDGE_BOUNDS, getSurfaceHeightAt, groundHeightAt } from './worldLogic';
import { createWavingPrayerFlagGarland, getLungtaDrapeMaterials } from './prayerFlags';
import { getCachedMaterial, getCachedTexture, mergeStaticMeshesByMaterial } from './meshOptimization';
import { makeHeadlessSafeCanvas } from './canvasCraft';
import {
  buildDetailedHexLanternCage,
  createCarvedSilverLimestoneMaterial,
  createForgedWroughtIronMaterial,
  createLanternGlassMaterial,
  HeritageLanternMaterialSet,
} from './heritageLanternCraft';

export interface ExplorerCharacterRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  headGroup: THREE.Group;
  companionLantern: THREE.Group;
  shadowDisc: THREE.Mesh;
}

export interface LandmarkBuildResult {
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  beaconLights: THREE.PointLight[];
  animatedNodes: THREE.Object3D[];
  cameraOccluders?: THREE.Object3D[];
}

export type PropKind = 'crate' | 'pot' | 'case' | 'cairn' | 'block' | 'barrel' | 'ball';
export type PropShape = 'box' | 'cylinder' | 'sphere';

export interface InteractiveProp {
  mesh: THREE.Group;
  visualGroup: THREE.Group;
  hitMeshes: THREE.Object3D[];
  kind: PropKind;
  shape: PropShape;
  mass: number;
  restitution: number;
  friction: number;
  buoyancy: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  quat: THREE.Quaternion;
  angVel: THREE.Vector3;
  rotX: number;
  rotZ: number;
  rotVelX: number;
  rotVelZ: number;
  radius: number;
  halfExtentX: number;
  halfHeight: number;
  halfExtentZ: number;
  halfWidth: number;
  stackLayer: number;
  baseOffsetY: number;
  inWater: boolean;
  splashCooldown: number;
}

function makeShadowDisc(radius: number, shadowTex: THREE.Texture): THREE.Mesh {
  const geo = new THREE.CircleGeometry(radius, 24);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.025;
  mesh.userData.nonCollidable = true;
  return mesh;
}

function createSignpost(
  title: string,
  subtitle: string,
  accent: string,
  textures: ProceduralTextureSet,
): THREE.Group {
  const sign = new THREE.Group();
  const postMat = getCachedMaterial(textures, 'signpost-wood', () =>
    new THREE.MeshStandardMaterial({
      map: textures.woodMap,
      normalMap: textures.woodNormal,
      color: 0xffffff,
      roughness: 0.82,
    }),
  );
  const metalMat = getCachedMaterial(textures, 'signpost-metal', () =>
    new THREE.MeshStandardMaterial({
      color: 0x262b33,
      roughness: 0.42,
      metalness: 0.78,
    }),
  );

  const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 1.74, 10), postMat);
  pL.position.set(-0.92, 0.63, 0);
  pL.castShadow = true;
  const pR = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 1.74, 10), postMat);
  pR.position.set(0.92, 0.63, 0);
  pR.castShadow = true;

  const board = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.9, 0.12), metalMat);
  board.position.set(0, 1.25, 0);
  board.castShadow = true;

  const faceTex = textures.createSignTexture(title, subtitle, accent);
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(2.18, 0.78),
    new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.48, metalness: 0.2 }),
  );
  face.position.set(0, 1.25, 0.065);

  sign.add(pL, pR, board, face);
  return sign;
}

/**
 * Realistic Carved Newari Brick, Basalt & Cast-Bronze Heritage Monument Wall at the Spawn Courtyard
 * reading "AASHISH KUMAR MAHATO · SYSTEMS ENGINEER · KATHMANDU VALLEY TO VELLORE".
 */
export function create3DNameSign(textures: ProceduralTextureSet): THREE.Group {
  const group = new THREE.Group();
  const beaconLights: THREE.PointLight[] = [];

  const graniteMat = new THREE.MeshStandardMaterial({
    map: textures.cobbleMap,
    normalMap: textures.cobbleNormal,
    normalScale: new THREE.Vector2(0.88, 0.88),
    roughnessMap: textures.cobbleRough,
    aoMap: textures.cobbleAo,
    aoMapIntensity: 0.85,
    color: 0xa4a096,
    roughness: 0.88,
  });
  const brickMat = new THREE.MeshStandardMaterial({
    map: textures.brickMap ?? textures.cobbleMap,
    normalMap: textures.brickNormal ?? textures.cobbleNormal,
    normalScale: new THREE.Vector2(0.82, 0.82),
    roughnessMap: textures.brickRough ?? textures.cobbleRough,
    aoMap: textures.brickAo ?? textures.cobbleAo,
    aoMapIntensity: 0.82,
    color: 0xc26e58,
    roughness: 0.86,
  });
  const basaltMat = new THREE.MeshStandardMaterial({
    map: textures.basaltCarvedMap ?? textures.cobbleMap,
    normalMap: textures.basaltCarvedNormal ?? textures.cobbleNormal,
    normalScale: new THREE.Vector2(0.92, 0.92),
    roughnessMap: textures.basaltCarvedRough ?? textures.cobbleRough,
    color: 0x56595f,
    roughness: 0.80,
    metalness: 0.08,
  });
  const sandstoneMat = new THREE.MeshStandardMaterial({
    map: textures.sandstoneMap,
    normalMap: textures.sandstoneNormal,
    normalScale: new THREE.Vector2(0.76, 0.76),
    roughnessMap: textures.sandstoneRough,
    color: 0xc8bfaf,
    roughness: 0.82,
  });
  const timberMat = new THREE.MeshStandardMaterial({
    map: textures.woodMap,
    normalMap: textures.woodNormal,
    color: 0x6b4b32,
    roughness: 0.82,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    map: textures.roofTileMap,
    normalMap: textures.roofTileNormal,
    normalScale: new THREE.Vector2(0.90, 0.90),
    color: 0xc97054,
    roughness: 0.74,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    map: textures.agedBronzeMap,
    normalMap: textures.agedBronzeNormal,
    roughnessMap: textures.agedBronzeRough,
    color: 0xa67c3b,
    roughness: 0.36,
    metalness: 0.86,
  });
  const plaqueMat = new THREE.MeshStandardMaterial({
    map: textures.monumentPlaqueTex,
    normalMap: textures.monumentPlaqueNormal ?? textures.sandstoneNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.30,
    metalness: 0.78,
  });
  const sconceGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff0c8,
    emissive: 0xffae42,
    emissiveIntensity: 1.85,
    roughness: 0.22,
  });

  // Stepped granite foundation apron & chamfered sandstone drip course
  const base = new THREE.Mesh(new THREE.BoxGeometry(5.76, 0.48, 1.24), graniteMat);
  base.position.y = -0.04;
  base.receiveShadow = true;
  base.castShadow = true;
  group.add(base);

  const plinthStep = new THREE.Mesh(new THREE.BoxGeometry(5.48, 0.14, 1.04), sandstoneMat);
  plinthStep.position.y = 0.25;
  plinthStep.receiveShadow = true;
  plinthStep.castShadow = true;
  group.add(plinthStep);

  // Main Dachi Appa Newari fired-brick wall core with sandstone lower wainscot band
  const wainscot = new THREE.Mesh(new THREE.BoxGeometry(4.84, 0.30, 0.72), basaltMat);
  wainscot.position.y = 0.44;
  wainscot.castShadow = true;
  wainscot.receiveShadow = true;
  group.add(wainscot);

  const wall = new THREE.Mesh(new THREE.BoxGeometry(4.74, 1.32, 0.64), brickMat);
  wall.position.y = 1.16;
  wall.castShadow = true;
  wall.receiveShadow = true;
  group.add(wall);

  // Molded sandstone architrave & timber eaves fascia
  const architrave = new THREE.Mesh(new THREE.BoxGeometry(5.50, 0.14, 0.94), sandstoneMat);
  architrave.position.y = 1.88;
  architrave.castShadow = true;
  architrave.receiveShadow = true;
  group.add(architrave);

  // Carved Sal-wood tundal roof corbel brackets supporting the overhanging gable eaves
  for (const bx of [-1.62, 0, 1.62]) {
    for (const bz of [-1, 1]) {
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.26, 0.24), timberMat);
      bracket.position.set(bx, 1.78, bz * 0.41);
      bracket.rotation.x = bz * 0.36;
      bracket.castShadow = true;
      group.add(bracket);
    }
  }

  // Overhanging pitched jhingati terracotta tile gable roof & turned ridge pole
  for (const side of [-1, 1]) {
    const roofSlope = new THREE.Mesh(new THREE.BoxGeometry(5.58, 0.085, 0.66), roofMat);
    roofSlope.position.set(0, 2.09, side * 0.27);
    roofSlope.rotation.x = side * 0.34;
    roofSlope.castShadow = true;
    roofSlope.receiveShadow = true;
    group.add(roofSlope);
  }
  const ridgePole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 5.66, 10), timberMat);
  ridgePole.rotation.z = Math.PI / 2;
  ridgePole.position.y = 2.21;
  ridgePole.castShadow = true;
  group.add(ridgePole);

  // Ornate turned Kalash brass finial geometry shared across ridge crown & pier capitals
  const kalashPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.105, 0.0),
    new THREE.Vector2(0.095, 0.03),
    new THREE.Vector2(0.065, 0.055),
    new THREE.Vector2(0.125, 0.115),
    new THREE.Vector2(0.112, 0.165),
    new THREE.Vector2(0.048, 0.215),
    new THREE.Vector2(0.068, 0.238),
    new THREE.Vector2(0.022, 0.295),
    new THREE.Vector2(0.0, 0.34),
  ];
  const kalashGeo = new THREE.LatheGeometry(kalashPts, 16);
  const centerKalash = new THREE.Mesh(kalashGeo, bronzeMat);
  centerKalash.position.set(0, 2.24, 0);
  centerKalash.castShadow = true;
  group.add(centerKalash);

  // Flanking carved basalt corner pilasters with stepped sandstone collars, capitals & brass Kalash finials
  for (const px of [-2.44, 2.44]) {
    const pierFoot = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.22, 0.98), sandstoneMat);
    pierFoot.position.set(px, 0.38, 0);
    pierFoot.castShadow = true;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.56, 0.86), basaltMat);
    pier.position.set(px, 1.18, 0);
    pier.castShadow = true;
    pier.receiveShadow = true;
    const pierCapLower = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.11, 0.94), sandstoneMat);
    pierCapLower.position.set(px, 1.98, 0);
    const pierCapTop = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.10, 1.02), sandstoneMat);
    pierCapTop.position.set(px, 2.08, 0);
    pierCapTop.castShadow = true;
    const finial = new THREE.Mesh(kalashGeo, bronzeMat);
    finial.scale.setScalar(0.84);
    finial.position.set(px, 2.13, 0);
    finial.castShadow = true;
    group.add(pierFoot, pier, pierCapLower, pierCapTop, finial);
  }

  // Front & back cast-bronze plaques recessed inside molded frames with corner studs
  for (const zDir of [-1, 1]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(3.88, 1.14, 0.08), bronzeMat);
    frame.position.set(0, 1.16, zDir * 0.335);
    frame.castShadow = true;
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(3.68, 1.00), plaqueMat);
    plaque.position.set(0, 1.16, zDir * 0.380);
    if (zDir < 0) plaque.rotation.y = Math.PI;
    group.add(frame, plaque);

    for (const sx of [-1.86, 1.86]) {
      for (const sy of [0.66, 1.66]) {
        const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.035, 10), bronzeMat);
        stud.rotation.x = Math.PI / 2;
        stud.position.set(sx, sy, zDir * 0.382);
        group.add(stud);
      }
    }
  }

  // Twin arched gooseneck brass gallery sconces illuminating the front cast-bronze inscription
  for (const lx of [-1.05, 1.05]) {
    const backplate = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.03, 12), bronzeMat);
    backplate.rotation.x = Math.PI / 2;
    backplate.position.set(lx, 1.76, 0.34);
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 1.76, 0.35),
      new THREE.Vector3(lx, 1.90, 0.50),
      new THREE.Vector3(lx, 1.83, 0.64),
    ]);
    const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 10, 0.016, 8, false), bronzeMat);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.09, 14, 1, true), bronzeMat);
    shade.position.set(lx, 1.80, 0.64);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 8), sconceGlowMat);
    bulb.position.set(lx, 1.77, 0.64);
    group.add(backplate, arm, shade, bulb);
  }

  const monumentWashLight = new THREE.PointLight(0xffb454, 0.9, 6.5, 2.0);
  monumentWashLight.position.set(0, 1.65, 0.95);
  group.add(monumentWashLight);
  beaconLights.push(monumentWashLight);

  // Flanking carved stone diya oil lamps on low pedestals at monument front corners
  const diyaProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.16, 0.0),
    new THREE.Vector2(0.14, 0.04),
    new THREE.Vector2(0.08, 0.07),
    new THREE.Vector2(0.15, 0.13),
    new THREE.Vector2(0.16, 0.15),
    new THREE.Vector2(0.12, 0.15),
    new THREE.Vector2(0.0, 0.09),
  ];
  const diyaGeo = new THREE.LatheGeometry(diyaProfile, 14);
  for (const dx of [-2.84, 2.84]) {
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.36), sandstoneMat);
    ped.position.set(dx, 0.24, 0.56);
    ped.castShadow = true;
    ped.receiveShadow = true;
    const bowl = new THREE.Mesh(diyaGeo, basaltMat);
    bowl.position.set(dx, 0.36, 0.56);
    bowl.castShadow = true;
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.075, 8), sconceGlowMat);
    flame.position.set(dx, 0.49, 0.56);
    group.add(ped, bowl, flame);
  }

  group.userData.beaconLights = beaconLights;
  group.add(makeShadowDisc(3.2, textures.contactShadowMap));
  return group;
}

/**
 * Traditional Sal-Wood & Terracotta-Shingle Valley Trailhead Information Pavilion.
 */
export function createNoticeBoardKiosk(textures: ProceduralTextureSet): THREE.Group {
  const kiosk = new THREE.Group();
  const beaconLights: THREE.PointLight[] = [];

  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.cobbleMap,
    normalMap: textures.cobbleNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: textures.cobbleRough,
    color: 0xa6a298,
    roughness: 0.88,
  });
  const sandstoneMat = new THREE.MeshStandardMaterial({
    map: textures.sandstoneMap,
    normalMap: textures.sandstoneNormal,
    color: 0xc5bcac,
    roughness: 0.82,
  });
  const basaltMat = new THREE.MeshStandardMaterial({
    map: textures.basaltCarvedMap ?? textures.cobbleMap,
    normalMap: textures.basaltCarvedNormal ?? textures.cobbleNormal,
    color: 0x52565e,
    roughness: 0.80,
    metalness: 0.08,
  });
  const timberMat = new THREE.MeshStandardMaterial({
    map: textures.woodMap,
    normalMap: textures.woodNormal,
    normalScale: new THREE.Vector2(0.78, 0.78),
    color: 0x7d5738,
    roughness: 0.80,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    map: textures.roofTileMap,
    normalMap: textures.roofTileNormal,
    normalScale: new THREE.Vector2(0.92, 0.92),
    color: 0xc86f54,
    roughness: 0.72,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x22262d,
    roughness: 0.40,
    metalness: 0.84,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    map: textures.agedBronzeMap,
    color: 0xc89942,
    roughness: 0.30,
    metalness: 0.88,
  });
  const frostedGlassMat = new THREE.MeshStandardMaterial({
    color: 0xffe4ad,
    emissive: 0xe6942a,
    emissiveIntensity: 1.05,
    roughness: 0.32,
    transparent: true,
    opacity: 0.86,
  });
  const filamentGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff7dc,
    emissive: 0xffc65c,
    emissiveIntensity: 2.2,
    roughness: 0.15,
  });

  // Stepped cobble plinth & chamfered sandstone threshold apron
  const pad = new THREE.Mesh(new THREE.BoxGeometry(3.06, 0.44, 1.12), stoneMat);
  pad.position.y = -0.04;
  pad.receiveShadow = true;
  pad.castShadow = true;
  const threshold = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.10, 0.94), sandstoneMat);
  threshold.position.y = 0.22;
  threshold.receiveShadow = true;
  kiosk.add(pad, threshold);

  // Carved basalt ilaka post shoes + timber posts + curved metha knee brackets
  for (const px of [-1.18, 1.18]) {
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.22, 0.25), basaltMat);
    shoe.position.set(px, 0.35, 0);
    shoe.castShadow = true;
    shoe.receiveShadow = true;

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.32, 0.15), timberMat);
    post.position.set(px, 1.38, 0);
    post.castShadow = true;
    post.receiveShadow = true;
    kiosk.add(shoe, post);

    // Angled knee braces supporting header beam & eaves overhang
    const innerDir = px < 0 ? 1 : -1;
    const innerBrace = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.38, 0.085), timberMat);
    innerBrace.position.set(px + innerDir * 0.16, 2.18, 0);
    innerBrace.rotation.z = innerDir * 0.72;
    innerBrace.castShadow = true;
    kiosk.add(innerBrace);

    // Wrought-iron bracket + hexagonal caged glass hanging lantern
    const bracketX = px * 1.14;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.025), ironMat);
    arm.position.set(px + (px < 0 ? -0.10 : 0.10), 2.24, 0.14);
    arm.rotation.y = px < 0 ? 0.55 : -0.55;
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 6), ironMat);
    chain.position.set(bracketX, 2.15, 0.23);
    const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.105, 6), ironMat);
    lCap.position.set(bracketX, 2.04, 0.23);
    const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.055, 0.045, 6), ironMat);
    lBase.position.set(bracketX, 1.80, 0.23);
    const glassChimney = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.072, 0.19, 6), frostedGlassMat);
    glassChimney.position.set(bracketX, 1.91, 0.23);
    const flameCore = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), filamentGlowMat);
    flameCore.position.set(bracketX, 1.91, 0.23);
    kiosk.add(arm, chain, lCap, lBase, glassChimney, flameCore);

    for (let mi = 0; mi < 6; mi++) {
      const a = (mi / 6) * Math.PI * 2;
      const mullion = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.20, 4), ironMat);
      mullion.position.set(bracketX + Math.cos(a) * 0.092, 1.91, 0.23 + Math.sin(a) * 0.092);
      kiosk.add(mullion);
    }

    const lanternPt = new THREE.PointLight(0xffb44d, 0.85, 5.5, 2.0);
    lanternPt.position.set(bracketX, 1.88, 0.28);
    kiosk.add(lanternPt);
    beaconLights.push(lanternPt);
  }

  // Sill beam, header lintel, recessed timber frame & glazed parchment topographic map
  const sillBeam = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.12, 0.19), timberMat);
  sillBeam.position.set(0, 0.84, 0);
  sillBeam.castShadow = true;
  const headerBeam = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.14, 0.20), timberMat);
  headerBeam.position.set(0, 2.28, 0);
  headerBeam.castShadow = true;

  const backing = new THREE.Mesh(new THREE.BoxGeometry(2.18, 1.38, 0.13), timberMat);
  backing.position.set(0, 1.56, 0);
  backing.castShadow = true;
  backing.receiveShadow = true;
  const brassTrim = new THREE.Mesh(new THREE.BoxGeometry(2.04, 1.26, 0.03), brassMat);
  brassTrim.position.set(0, 1.56, 0.062);
  const mapFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.96, 1.18),
    new THREE.MeshStandardMaterial({ map: textures.valleyMapBoardTex, roughness: 0.72 }),
  );
  mapFace.position.set(0, 1.56, 0.080);

  const glassPane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.98, 1.20),
    new THREE.MeshPhysicalMaterial({
      color: 0xeef6ff,
      transparent: true,
      opacity: 0.14,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      depthWrite: false,
    }),
  );
  glassPane.position.set(0, 1.56, 0.086);
  kiosk.add(sillBeam, headerBeam, backing, brassTrim, mapFace, glassPane);

  // Trail Register / Field Pamphlet Box mounted neatly on right timber post
  const logBox = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.16), timberMat);
  logBox.position.set(1.30, 1.16, 0.05);
  logBox.castShadow = true;
  const logLid = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.04, 0.20), roofMat);
  logLid.position.set(1.30, 1.31, 0.06);
  logLid.rotation.x = 0.22;
  kiosk.add(logBox, logLid);

  // Exposed underside rafters supporting twin overhanging pitched terracotta-shingle roof slopes
  for (let ri = -3; ri <= 3; ri++) {
    const rx = ri * 0.44;
    const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.075, 1.48), timberMat);
    rafter.position.set(rx, 2.40, 0);
    rafter.castShadow = true;
    kiosk.add(rafter);
  }
  for (const side of [-1, 1]) {
    const slope = new THREE.Mesh(new THREE.BoxGeometry(3.22, 0.085, 0.94), roofMat);
    slope.position.set(0, 2.52, side * 0.35);
    slope.rotation.x = side * 0.46;
    slope.castShadow = true;
    slope.receiveShadow = true;
    kiosk.add(slope);
  }
  const ridgeBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 3.28, 10), timberMat);
  ridgeBeam.rotation.z = Math.PI / 2;
  ridgeBeam.position.set(0, 2.71, 0);
  ridgeBeam.castShadow = true;
  kiosk.add(ridgeBeam);

  // Twin turned brass Gajur finials crowning the kiosk ridge ends
  const finialPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.065, 0.0),
    new THREE.Vector2(0.075, 0.045),
    new THREE.Vector2(0.032, 0.085),
    new THREE.Vector2(0.048, 0.115),
    new THREE.Vector2(0.012, 0.175),
    new THREE.Vector2(0.0, 0.195),
  ];
  const finialGeo = new THREE.LatheGeometry(finialPts, 12);
  for (const fx of [-1.46, 1.46]) {
    const finial = new THREE.Mesh(finialGeo, brassMat);
    finial.position.set(fx, 2.74, 0);
    finial.castShadow = true;
    kiosk.add(finial);
  }

  kiosk.userData.beaconLights = beaconLights;
  kiosk.add(makeShadowDisc(2.2, textures.contactShadowMap));
  return kiosk;
}

/**
 * Naturalistic Proportioned Trekker / Engineer Explorer Character
 * (olive/slate alpine jacket, khaki trousers, leather boots, woven daypack, Dhaka Topi, brass astrolabe).
 */
export function createExplorerCharacter(
  textures: ProceduralTextureSet,
): ExplorerCharacterRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const shadowDisc = makeShadowDisc(0.95, textures.contactShadowMap);
  root.add(shadowDisc);

  const jacketMat = new THREE.MeshStandardMaterial({
    color: 0x314740,
    roughness: 0.74,
    metalness: 0.04,
  });
  const jacketTrimMat = new THREE.MeshStandardMaterial({
    color: 0x243530,
    roughness: 0.78,
    metalness: 0.04,
  });
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0x8f4a28,
    roughness: 0.70,
    metalness: 0.04,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x564e41,
    roughness: 0.84,
    metalness: 0.02,
  });
  const beltMat = new THREE.MeshStandardMaterial({
    color: 0x2a1b12,
    roughness: 0.56,
    metalness: 0.08,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x3b2618,
    roughness: 0.58,
    metalness: 0.08,
  });
  const bootSoleMat = new THREE.MeshStandardMaterial({
    color: 0x18191c,
    roughness: 0.90,
    metalness: 0.04,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xc58c64,
    roughness: 0.66,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x16171a,
    roughness: 0.82,
  });
  const packMat = new THREE.MeshStandardMaterial({
    color: 0x4b3f31,
    roughness: 0.82,
    metalness: 0.04,
  });
  const topiMat = new THREE.MeshStandardMaterial({
    map: textures.dhakaMap,
    color: 0xffffff,
    roughness: 0.72,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc29542,
    roughness: 0.26,
    metalness: 0.88,
  });
  const lensMat = new THREE.MeshStandardMaterial({
    color: 0x12161f,
    roughness: 0.14,
    metalness: 0.88,
  });

  // 1. Articulated Legs + Sculpted Multi-Part Hiking Boots (sole bottom sits flush at y = 0)
  const makeLeg = (xOffset: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(xOffset, 0.76, 0);

    // Rounded hip ball bridging seamlessly into pelvis (zero daylight gap during walk stride)
    const hipBall = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 8), pantsMat);
    hipBall.position.set(0, 0.0, 0);

    const upperThigh = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.105, 0.34, 12), pantsMat);
    upperThigh.position.y = -0.15;
    upperThigh.castShadow = true;

    const kneePad = new THREE.Mesh(new THREE.SphereGeometry(0.104, 10, 8), pantsMat);
    kneePad.scale.set(0.95, 0.9, 1.02);
    kneePad.position.set(0, -0.32, 0.01);

    const lowerCalf = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.092, 0.30, 12), pantsMat);
    lowerCalf.position.y = -0.45;
    lowerCalf.castShadow = true;

    const trouserCuff = new THREE.Mesh(new THREE.TorusGeometry(0.096, 0.018, 6, 12), pantsMat);
    trouserCuff.rotation.x = Math.PI * 0.5;
    trouserCuff.position.y = -0.57;

    // Multi-part sculpted trekking boot
    const bootAnkle = new THREE.Mesh(new THREE.CylinderGeometry(0.094, 0.098, 0.12, 12), collarMat);
    bootAnkle.position.set(0, -0.60, 0.01);
    const bootMid = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.10, 0.21), bootMat);
    bootMid.position.set(0, -0.68, 0.03);
    bootMid.castShadow = true;
    const bootToe = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 8), bootMat);
    bootToe.scale.set(0.96, 0.62, 1.24);
    bootToe.position.set(0, -0.695, 0.115);
    bootToe.castShadow = true;
    const bootHeel = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.06, 0.11), bootSoleMat);
    bootHeel.position.set(0, -0.73, -0.025);
    const bootSole = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.096, 0.042, 12), bootSoleMat);
    bootSole.scale.set(0.96, 1.0, 1.62);
    bootSole.position.set(0, -0.739, 0.065);

    leg.add(
      hipBall,
      upperThigh,
      kneePad,
      lowerCalf,
      trouserCuff,
      bootAnkle,
      bootMid,
      bootToe,
      bootHeel,
      bootSole,
    );
    return leg;
  };
  const leftLeg = makeLeg(-0.155);
  const rightLeg = makeLeg(0.155);
  bodyGroup.add(leftLeg, rightLeg);

  // 2. Connected Pelvis & Sculpted Alpine Jacket Torso (overlaps hips cleanly with zero gap)
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.23, 0.20, 14), pantsMat);
  pelvis.scale.set(1.18, 1, 0.80);
  pelvis.position.set(0, 0.78, 0);
  pelvis.castShadow = true;

  const jacketLowerHem = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.305, 0.22, 16), jacketMat);
  jacketLowerHem.scale.set(1.18, 1, 0.84);
  jacketLowerHem.position.set(0, 0.84, 0);
  jacketLowerHem.castShadow = true;

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.285, 0.68, 16), jacketMat);
  torso.position.y = 1.21;
  torso.scale.set(1.18, 1, 0.82);
  torso.castShadow = true;

  const waistBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.292, 0.292, 0.065, 16), beltMat);
  waistBelt.scale.set(1.18, 1, 0.84);
  waistBelt.position.y = 0.94;

  const beltBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.065, 0.04), brassMat);
  beltBuckle.position.set(0, 0.94, 0.245);

  // Center storm-flap zipper placket + collar lapels + chest pockets
  const placket = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.76, 0.045), jacketTrimMat);
  placket.position.set(0, 1.17, 0.225);
  for (let b = 0; b < 4; b++) {
    const snap = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 8), brassMat);
    snap.rotation.x = Math.PI * 0.5;
    snap.position.set(0, 0.92 + b * 0.17, 0.246);
    bodyGroup.add(snap);
  }
  for (const sx of [-1, 1]) {
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.15, 0.04), jacketTrimMat);
    pocket.position.set(sx * 0.155, 1.04, 0.225);
    const shoulderYoke = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), jacketTrimMat);
    shoulderYoke.scale.set(1.05, 0.82, 0.95);
    shoulderYoke.position.set(sx * 0.285, 1.47, 0);
    bodyGroup.add(pocket, shoulderYoke);
  }

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.065, 10, 18), collarMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.54;
  bodyGroup.add(pelvis, jacketLowerHem, torso, waistBelt, beltBuckle, placket, collar);

  // 3. Detailed Trekking Backpack with Flap, Pockets, Shoulder Straps & Bedroll
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.58, 0.24), packMat);
  pack.position.set(0, 1.20, -0.27);
  pack.castShadow = true;
  const packLid = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.14, 0.26), beltMat);
  packLid.position.set(0, 1.46, -0.27);
  const packPocket = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.08), collarMat);
  packPocket.position.set(0, 1.12, -0.40);
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.50, 12), collarMat);
  roll.rotation.z = Math.PI / 2;
  roll.position.set(0, 1.56, -0.29);
  for (const sx of [-1, 1]) {
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.055, 0.04), brassMat);
    buckle.position.set(sx * 0.13, 1.38, -0.39);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.44, 0.04), beltMat);
    strap.position.set(sx * 0.14, 1.32, 0.22);
    bodyGroup.add(buckle, strap);
  }
  bodyGroup.add(pack, packLid, packPocket, roll);

  // 4. Articulated Arms with Jacket Cuffs & Sculpted Hands
  const makeArm = (xOffset: number): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(xOffset, 1.46, 0);
    const upperSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.082, 0.25, 10), jacketMat);
    upperSleeve.position.y = -0.13;
    upperSleeve.castShadow = true;
    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 8), jacketTrimMat);
    elbow.position.y = -0.25;
    const forearmSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.080, 0.070, 0.22, 10), jacketMat);
    forearmSleeve.position.y = -0.36;
    forearmSleeve.castShadow = true;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.016, 6, 12), jacketTrimMat);
    cuff.rotation.x = Math.PI * 0.5;
    cuff.position.y = -0.46;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), skinMat);
    hand.scale.set(0.85, 1.15, 0.92);
    hand.position.y = -0.53;
    arm.add(upperSleeve, elbow, forearmSleeve, cuff, hand);
    return arm;
  };
  const leftArm = makeArm(-0.37);
  const rightArm = makeArm(0.37);
  bodyGroup.add(leftArm, rightArm);

  // 5. Sculpted Head, Nose, Ears, Hair, Dual-Lens Sunglasses & Contoured Nepali Dhaka Topi
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.66, 0);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.102, 0.15, 12), skinMat);
  neck.position.y = 0.02;
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.215, 18, 14), skinMat);
  cranium.position.y = 0.22;
  cranium.scale.set(0.91, 1.05, 0.96);
  cranium.castShadow = true;
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.075, 6), skinMat);
  nose.rotation.x = Math.PI * 0.45;
  nose.position.set(0, 0.21, 0.21);
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), skinMat);
    ear.scale.set(0.55, 1.1, 0.75);
    ear.position.set(sx * 0.195, 0.22, -0.01);
    headGroup.add(ear);
  }
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.226, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    hairMat,
  );
  hair.position.set(0, 0.25, -0.01);
  hair.scale.set(0.93, 1.03, 0.98);

  // Contoured Dhaka Topi with crown crease & headband rim
  const topiBand = new THREE.Mesh(new THREE.CylinderGeometry(0.226, 0.232, 0.055, 16), topiMat);
  topiBand.position.set(0, 0.355, -0.015);
  topiBand.rotation.x = -0.14;
  const topiCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.188, 0.226, 0.175, 16), topiMat);
  topiCrown.position.set(0, 0.455, -0.03);
  topiCrown.rotation.x = -0.14;
  topiCrown.castShadow = true;

  // Dual-lens trekking sunglasses with nose bridge & side temples
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.018, 0.02), brassMat);
  bridge.position.set(0, 0.245, 0.205);
  for (const sx of [-1, 1]) {
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.068, 0.025), lensMat);
    lens.position.set(sx * 0.078, 0.24, 0.202);
    const frameRim = new THREE.Mesh(new THREE.BoxGeometry(0.128, 0.080, 0.018), beltMat);
    frameRim.position.set(sx * 0.078, 0.24, 0.196);
    const temple = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.018, 0.19), beltMat);
    temple.position.set(sx * 0.14, 0.245, 0.10);
    headGroup.add(lens, frameRim, temple);
  }
  headGroup.add(neck, cranium, nose, hair, topiBand, topiCrown, bridge);
  bodyGroup.add(headGroup);

  // 6. Compact Brass Surveyor Astrolabe Companion
  const companionLantern = new THREE.Group();
  companionLantern.position.set(0.88, 2.05, -0.2);
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.018, 8, 24), brassMat);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.014, 8, 20), brassMat);
  ring2.rotation.x = Math.PI / 2;
  const axisPin = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.34, 8), brassMat);
  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.072, 0),
    new THREE.MeshStandardMaterial({
      color: 0xffedc2,
      emissive: 0xe69832,
      emissiveIntensity: 2.3,
      roughness: 0.2,
    }),
  );
  companionLantern.add(ring1, ring2, axisPin, core);
  root.add(companionLantern);

  return {
    root,
    bodyGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    headGroup,
    companionLantern,
    shadowDisc,
  };
}

/**
 * Generates an authentic concave flared Nepalese pagoda roof with curved hip ridges
 * and embossed radial standing seams matching Pashupatinath & Bhaktapur temples.
 */
function createCurvedPagodaRoofGeometry(
  baseWidth: number,
  topWidth: number,
  height: number,
  curveDepth = 0.28,
): THREE.BufferGeometry {
  const segR = 8;
  const sideSegs = 6;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const ringPoint = (s: number, tRing: number): [number, number] => {
    const half = THREE.MathUtils.lerp(baseWidth * 0.5, topWidth * 0.5, Math.pow(tRing, 0.85));
    // Slight concave flare outward at the 4 diagonal hip corners
    const cornerFlare = 1 + (1 - tRing) * 0.06;
    const perim = s * 4;
    let x = 0;
    let z = 0;
    if (perim < 1) {
      x = THREE.MathUtils.lerp(-half, half, perim);
      z = half;
    } else if (perim < 2) {
      x = half;
      z = THREE.MathUtils.lerp(half, -half, perim - 1);
    } else if (perim < 3) {
      x = THREE.MathUtils.lerp(half, -half, perim - 2);
      z = -half;
    } else {
      x = -half;
      z = THREE.MathUtils.lerp(-half, half, perim - 3);
    }
    const edgeFactor = Math.max(Math.abs(x), Math.abs(z)) / Math.max(0.001, half);
    const cornerDist = Math.hypot(x, z) / Math.max(0.001, half * Math.SQRT2);
    const flare = 1 + (cornerDist - 0.72) * (1 - tRing) * 0.14 * cornerFlare;
    // Standing seam ridges across each slope
    const seamU = ((perim * 4) % 1);
    const ribBump = Math.exp(-Math.pow((seamU - 0.5) * 8, 2)) * 0.03 * edgeFactor;
    return [x * flare, z * flare + ribBump * 0.0];
  };

  const totalPerimPts = sideSegs * 4;
  for (let r = 0; r <= segR; r++) {
    const t = r / segR;
    // Concave downward sweep toward eaves + subtle tip kick at very edge
    const y = Math.pow(t, 1.38) * height + Math.pow(1 - t, 3) * curveDepth * 0.28;
    for (let p = 0; p <= totalPerimPts; p++) {
      const s = p / totalPerimPts;
      const [rx, rz] = ringPoint(s, t);
      const seamWave = Math.pow(Math.abs(Math.sin(s * Math.PI * 24)), 8) * 0.028 * (1 - t * 0.7);
      positions.push(rx, y + seamWave, rz);
      uvs.push(s * 4, t);
    }
  }

  const stride = totalPerimPts + 1;
  for (let r = 0; r < segR; r++) {
    for (let p = 0; p < totalPerimPts; p++) {
      const a = r * stride + p;
      const b = a + 1;
      const c = (r + 1) * stride + p;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 1. Pashupatinath & Kathmandu Durbar Pagoda Courtyard:
 *    - 2-tier concave flared golden-copper pagoda sanctuary + carved Tundal struts + Ankhi Jhyal clerestory
 *    - Crenellated white-and-terracotta Bagmati compound wall + stepped ghat stairs
 *    - Polychrome Pashupatinath entrance gatehouse with Shiva mural, Om gable & golden Nandi bull
 *    - Side Jhingati-roofed Patan Mandap pavilion + spinning Mani prayer wheels + Diyo sanctuary lamps
 */
export function createKathmanduPagoda(textures: ProceduralTextureSet): LandmarkBuildResult {
  const group = new THREE.Group();
  const beaconLights: THREE.PointLight[] = [];
  const animatedNodes: THREE.Object3D[] = [];

  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.cobbleMap,
    normalMap: textures.cobbleNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: textures.cobbleRough,
    aoMap: textures.cobbleAo,
    aoMapIntensity: 0.88,
    color: 0xc2bdb2,
    roughness: 1.0,
  });
  const brickMat = new THREE.MeshStandardMaterial({
    map: textures.brickMap,
    normalMap: textures.brickNormal,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: textures.brickRough,
    aoMap: textures.brickAo,
    aoMapIntensity: 0.84,
    color: 0xd8cec6,
    roughness: 1.0,
  });
  const timberMat = new THREE.MeshStandardMaterial({
    map: textures.woodMap,
    normalMap: textures.woodNormal,
    color: 0xd8c8b6,
    roughness: 0.76,
  });
  const clayRoofMat = new THREE.MeshStandardMaterial({
    map: textures.roofTileMap,
    normalMap: textures.roofTileNormal,
    normalScale: new THREE.Vector2(0.9, 0.9),
    color: 0xc2b2a4,
    roughness: 0.72,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });
  const copperGoldRoofMat = new THREE.MeshStandardMaterial({
    color: 0xb98524,
    roughness: 0.36,
    metalness: 0.78,
    side: THREE.DoubleSide,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xc79228,
    roughness: 0.28,
    metalness: 0.86,
  });
  const stuccoMat = new THREE.MeshStandardMaterial({
    normalMap: textures.sandstoneNormal,
    normalScale: new THREE.Vector2(0.4, 0.4),
    roughnessMap: textures.sandstoneRough,
    aoMap: textures.sandstoneAo,
    aoMapIntensity: 0.72,
    color: 0xd8d1c5,
    roughness: 1.0,
    metalness: 0.0,
  });
  const terracottaCapMat = new THREE.MeshStandardMaterial({
    color: 0x8c3526,
    roughness: 0.84,
  });

  // Main Bagmati courtyard terrace apron
  const baseApron = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.42, 8.8), stoneMat);
  baseApron.position.y = 0.21;
  baseApron.receiveShadow = true;
  baseApron.castShadow = true;
  group.add(baseApron);

  // Crenellated Bagmati perimeter compound wall + terracotta merlons (left/right & back)
  for (const wallSide of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.96, 8.2), stuccoMat);
    wall.position.set(wallSide * 4.55, 0.9, 0);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);
    for (let mz = -3.8; mz <= 3.8; mz += 0.95) {
      const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.46), terracottaCapMat);
      merlon.position.set(wallSide * 4.55, 1.5, mz);
      group.add(merlon);
    }
  }
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(9.4, 1.15, 0.36), stuccoMat);
  backWall.position.set(0, 0.98, -4.15);
  backWall.castShadow = true;
  group.add(backWall);

  // Front stepped Bagmati Ghat staircase leading up to Pashupatinath Gatehouse
  for (let s = 0; s < 6; s++) {
    const stair = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.12, 0.34), stoneMat);
    stair.position.set(0.45, 0.06 + s * 0.075, 4.45 - s * 0.25);
    stair.receiveShadow = true;
    stair.castShadow = true;
    group.add(stair);
  }

  // Main Pashupatinath Gatehouse on front-right courtyard edge (inspired by image_7a41578f)
  const gate = new THREE.Group();
  gate.position.set(0.45, 0.42, 2.95);
  for (const px of [-1.05, 1.05]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.3, 0.72), stuccoMat);
    pier.position.set(px, 1.15, 0);
    pier.castShadow = true;
    const pilaster = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.25, 10), stoneMat);
    pilaster.position.set(px * 0.86, 1.15, 0.36);
    gate.add(pier, pilaster);
  }
  const gateLintel = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.42, 0.76), stuccoMat);
  gateLintel.position.set(0, 2.18, 0);
  gateLintel.castShadow = true;
  const gateUpperWall = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.15, 0.68), stuccoMat);
  gateUpperWall.position.set(0, 2.94, 0);
  gateUpperWall.castShadow = true;
  const gateFrame = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.24, 0.08), timberMat);
  gateFrame.position.set(0, 2.86, 0.35);
  const gateBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(1.42, 1.1),
    new THREE.MeshStandardMaterial({ map: textures.pashupatiGateMap, roughness: 0.76 }),
  );
  gateBanner.position.set(0, 2.86, 0.4);
  const gateGable = new THREE.Mesh(new THREE.ConeGeometry(1.75, 0.78, 4), copperGoldRoofMat);
  gateGable.rotation.y = Math.PI / 4;
  gateGable.position.set(0, 3.82, 0);
  const gateFinial = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.14, 0.52, 10), goldMat);
  gateFinial.position.set(0, 4.34, 0);
  // Dark sanctuary opening + golden Nandi bull clearly visible at threshold
  const portalVoid = new THREE.Mesh(
    new THREE.BoxGeometry(1.22, 1.98, 0.42),
    new THREE.MeshStandardMaterial({ color: 0x15110d, roughness: 0.95 }),
  );
  portalVoid.position.set(0, 0.99, -0.2);
  const nandiBase = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.24, 0.84), stoneMat);
  nandiBase.position.set(0, 0.12, 0.08);
  const nandiBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.44, 6, 12), goldMat);
  nandiBody.rotation.x = Math.PI / 2;
  nandiBody.position.set(0, 0.42, 0.08);
  const nandiHead = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), goldMat);
  nandiHead.position.set(0, 0.58, -0.2);
  const nandiHornL = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.16, 6), goldMat);
  nandiHornL.position.set(-0.1, 0.72, -0.2);
  nandiHornL.rotation.z = 0.45;
  const nandiHornR = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.16, 6), goldMat);
  nandiHornR.position.set(0.1, 0.72, -0.2);
  nandiHornR.rotation.z = -0.45;
  gate.add(
    gateLintel,
    gateUpperWall,
    gateFrame,
    gateBanner,
    gateGable,
    gateFinial,
    portalVoid,
    nandiBase,
    nandiBody,
    nandiHead,
    nandiHornL,
    nandiHornR,
  );
  group.add(gate);

  // Main Two-Tier Concave Golden-Copper Pashupatinath Sanctuary
  const temple = new THREE.Group();
  temple.position.set(0.45, 0.42, -0.85);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.68, 4.6), stoneMat);
  plinth.position.y = 0.34;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  temple.add(plinth);

  const sanctumY = 0.68;
  const sanctum = new THREE.Mesh(new THREE.BoxGeometry(3.25, 2.25, 3.25), brickMat);
  sanctum.position.y = sanctumY + 1.12;
  sanctum.castShadow = true;
  temple.add(sanctum);

  // Carved Sal wood perimeter pillars + horizontal tie beams + lattice windows
  for (const cx of [-1.72, -0.68, 0.68, 1.72]) {
    for (const cz of [-1.72, 1.72]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.28, 0.16), timberMat);
      col.position.set(cx, sanctumY + 1.14, cz);
      col.castShadow = true;
      temple.add(col);
    }
  }
  const darkRecessMat = new THREE.MeshStandardMaterial({ color: 0x16120e, roughness: 0.92 });
  for (const rotY of [0, Math.PI / 2, -Math.PI / 2, Math.PI]) {
    const face = new THREE.Group();
    face.rotation.y = rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.05, 0.18), timberMat);
    frame.position.set(0, sanctumY + 1.24, 1.64);
    const backing = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.76), darkRecessMat);
    backing.position.set(0, sanctumY + 1.24, 1.74);
    face.add(frame, backing);
    for (let bar = -2; bar <= 2; bar++) {
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.78, 0.05), timberMat);
      vBar.position.set(bar * 0.16, sanctumY + 1.24, 1.74);
      face.add(vBar);
    }
    temple.add(face);
  }

  // Tier 1 Lower Concave Flared Golden-Copper Roof + Carved Tundal Struts
  const tier1Y = sanctumY + 2.26;
  const roof1 = new THREE.Mesh(
    createCurvedPagodaRoofGeometry(5.6, 2.75, 1.42, 0.34),
    copperGoldRoofMat,
  );
  roof1.position.y = tier1Y;
  roof1.castShadow = true;
  temple.add(roof1);

  const eave1 = new THREE.Mesh(new THREE.BoxGeometry(5.35, 0.09, 5.35), timberMat);
  eave1.position.y = tier1Y - 0.02;
  temple.add(eave1);

  for (const sx of [-1.35, 0, 1.35]) {
    for (const szSide of [-1, 1]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.92, 0.11), timberMat);
      strut.position.set(sx, tier1Y - 0.38, szSide * 1.92);
      strut.rotation.x = szSide * 0.52;
      temple.add(strut);
    }
  }
  for (const cx of [-2.65, 2.65]) {
    for (const cz of [-2.65, 2.65]) {
      const bell = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 8), goldMat);
      bell.position.set(cx, tier1Y - 0.15, cz);
      temple.add(bell);
    }
  }

  // Carved Sal-wood lattice Clerestory (second story)
  const tier2WallY = tier1Y + 1.38;
  const upperCore = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.92, 2.5), brickMat);
  upperCore.position.y = tier2WallY + 0.38;
  upperCore.castShadow = true;
  temple.add(upperCore);
  const latticeBand = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.52, 2.62), timberMat);
  latticeBand.position.y = tier2WallY + 0.52;
  temple.add(latticeBand);

  // Tier 2 Upper Concave Flared Golden-Copper Roof
  const tier2RoofY = tier2WallY + 0.82;
  const roof2 = new THREE.Mesh(
    createCurvedPagodaRoofGeometry(3.95, 1.12, 1.12, 0.28),
    copperGoldRoofMat,
  );
  roof2.position.y = tier2RoofY;
  roof2.castShadow = true;
  temple.add(roof2);

  // Triple-finial Pashupatinath Crest (Central Tall Gajur + Flanking Finials + Tall Golden Trishul)
  const topCap = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.22, 1.18), goldMat);
  topCap.position.y = tier2RoofY + 1.12;
  temple.add(topCap);

  const spirePts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.32, 0.16),
    new THREE.Vector2(0.16, 0.54),
    new THREE.Vector2(0.22, 0.8),
    new THREE.Vector2(0.03, 1.54),
    new THREE.Vector2(0, 1.66),
  ];
  const mainGajur = new THREE.Mesh(new THREE.LatheGeometry(spirePts, 16), goldMat);
  mainGajur.position.y = tier2RoofY + 1.22;
  temple.add(mainGajur);
  for (const fx of [-0.42, 0.42]) {
    const sideGajur = new THREE.Mesh(new THREE.LatheGeometry(spirePts, 12), goldMat);
    sideGajur.scale.setScalar(0.58);
    sideGajur.position.set(fx, tier2RoofY + 1.22, 0);
    temple.add(sideGajur);
  }
  // Golden Trishul rising behind central Gajur (just like photo image_b82e286f)
  const trishulStaff = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.45, 8), goldMat);
  trishulStaff.position.set(0.32, tier2RoofY + 2.0, -0.25);
  const trishulArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.025, 6, 14, Math.PI),
    goldMat,
  );
  trishulArc.rotation.z = Math.PI;
  trishulArc.position.set(0.32, tier2RoofY + 2.55, -0.25);
  temple.add(trishulStaff, trishulArc);

  // Warm sanctuary Diyo oil lamps (HDR emissive > bloomThreshold at dusk/night)
  const diyoFlameMat = new THREE.MeshStandardMaterial({
    color: 0xffdf99,
    emissive: 0xe88c1e,
    emissiveIntensity: 2.6,
    roughness: 0.2,
  });
  for (const lx of [-1.25, 1.25]) {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.14, 10), goldMat);
    bowl.position.set(lx, sanctumY + 0.16, 2.02);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), diyoFlameMat);
    flame.position.set(lx, sanctumY + 0.28, 2.02);
    temple.add(bowl, flame);
  }
  group.add(temple);

  // Left Courtyard Side Mandap Pavilion (dark Jhingati clay tile curved roof, image_9068cb85)
  const mandap = new THREE.Group();
  mandap.position.set(-2.95, 0.42, 0.75);
  const mBase = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.46, 2.3), brickMat);
  mBase.position.y = 0.23;
  mBase.castShadow = true;
  mandap.add(mBase);
  for (const mx of [-0.88, 0.88]) {
    for (const mz of [-0.88, 0.88]) {
      const mCol = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.38, 0.14), timberMat);
      mCol.position.set(mx, 1.15, mz);
      mCol.castShadow = true;
      mandap.add(mCol);
    }
  }
  const mRoof = new THREE.Mesh(
    createCurvedPagodaRoofGeometry(2.85, 0.55, 0.88, 0.18),
    clayRoofMat,
  );
  mRoof.position.y = 1.82;
  mRoof.castShadow = true;
  const mFinial = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 10), goldMat);
  mFinial.position.y = 2.86;
  mandap.add(mRoof, mFinial);
  group.add(mandap);

  // Brass Prayer Wheel Gallery (Mani Khor) along front-left terrace edge
  const railBase = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.12, 0.26), stoneMat);
  railBase.position.set(-2.65, 0.48, 3.25);
  const railTopBeam = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.1, 0.22), timberMat);
  railTopBeam.position.set(-2.65, 1.22, 3.25);
  group.add(railBase, railTopBeam);
  for (const px of [-4.05, -1.25]) {
    const rPost = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.8, 0.16), timberMat);
    rPost.position.set(px, 0.88, 3.25);
    group.add(rPost);
  }
  for (let i = -2; i <= 2; i++) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 14), goldMat);
    wheel.position.set(-2.65 + i * 0.54, 0.92, 3.25);
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.56, 6), goldMat);
    axle.position.set(-2.65 + i * 0.54, 0.92, 3.25);
    group.add(wheel, axle);
    animatedNodes.push(wheel);
  }

  const sign = createSignpost('PASHUPATINATH', 'Kathmandu Courtyard & Ghats', '#d97706', textures);
  sign.position.set(3.45, 0, 4.15);
  sign.rotation.y = -0.32;
  group.add(sign);

  const warmLight = new THREE.PointLight(0xffb347, 2.2, 18, 1.7);
  warmLight.position.set(0.45, 3.4, 2.9);
  group.add(warmLight);
  beaconLights.push(warmLight);

  group.add(makeShadowDisc(5.9, textures.contactShadowMap));

  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 8.8, 9.0),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 4.2;
  hitMesh.layers.set(1);
  group.add(hitMesh);

  for (const node of animatedNodes) {
    node.userData.noMerge = true;
  }
  mergeStaticMeshesByMaterial(group, { preserveCustomShaderMaterials: true });

  return { group, hitMesh, beaconLights, animatedNodes };
}

/**
 * 1b. Boudhanath & Swayambhunath Great Stupa (image_d7864ebe, image_a47c338e, image_455ff28b)
 *     - 3-tier whitewashed Mandala plinth with butter-lamp & chorten recesses
 *     - Broad matte limewashed hemisphere with painted saffron lotus garlands (stupaDomeMap)
 *     - 4 gilded cardinal shrines + Harmika Wisdom Eyes + 13-step golden spire + Chhatra parasol
 *     - Radial 5-color prayer flag ropes draping to perimeter shrines
 */
export function createBoudhanathStupa(textures: ProceduralTextureSet): LandmarkBuildResult {
  const group = new THREE.Group();
  const beaconLights: THREE.PointLight[] = [];
  const animatedNodes: THREE.Object3D[] = [];

  const plasterMat = new THREE.MeshStandardMaterial({
    normalMap: textures.sandstoneNormal,
    normalScale: new THREE.Vector2(0.38, 0.38),
    roughnessMap: textures.sandstoneRough,
    aoMap: textures.sandstoneAo,
    aoMapIntensity: 0.72,
    color: 0xdcd6c9,
    roughness: 1.0,
    metalness: 0.0,
  });
  const domeMat = new THREE.MeshStandardMaterial({
    map: textures.stupaDomeMap,
    normalMap: textures.sandstoneNormal,
    normalScale: new THREE.Vector2(0.34, 0.34),
    roughnessMap: textures.sandstoneRough,
    aoMap: textures.sandstoneAo,
    aoMapIntensity: 0.74,
    color: 0xffffff,
    roughness: 1.0,
    metalness: 0.0,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xc9942a,
    roughness: 0.28,
    metalness: 0.86,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.cobbleMap,
    normalMap: textures.cobbleNormal,
    normalScale: new THREE.Vector2(0.82, 0.82),
    roughnessMap: textures.cobbleRough,
    aoMap: textures.cobbleAo,
    aoMapIntensity: 0.86,
    color: 0xb6b2a8,
    roughness: 1.0,
  });
  const saffronMat = new THREE.MeshStandardMaterial({
    color: 0xb3641e,
    roughness: 0.82,
  });

  // Ground circumambulation kora apron
  const apron = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.9, 0.26, 32), stoneMat);
  apron.position.y = 0.13;
  apron.receiveShadow = true;
  group.add(apron);

  // 3 Stepped Mandala Plinth Terraces
  const mandalaSizes = [
    { w: 7.4, h: 0.56, y: 0.26 },
    { w: 6.2, h: 0.48, y: 0.82 },
    { w: 5.1, h: 0.44, y: 1.3 },
  ];
  for (const tier of mandalaSizes) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(tier.w, tier.h, tier.w), plasterMat);
    slab.position.y = tier.y + tier.h * 0.5;
    slab.castShadow = true;
    slab.receiveShadow = true;
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(tier.w + 0.1, 0.08, tier.w + 0.1),
      saffronMat,
    );
    trim.position.y = tier.y + tier.h;
    group.add(slab, trim);

    // Corner wing projections characteristic of Boudhanath Mandala corners
    const cw = tier.w * 0.24;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(cw, tier.h * 0.9, cw), plasterMat);
        wing.position.set(sx * (tier.w * 0.48), tier.y + tier.h * 0.45, sz * (tier.w * 0.48));
        wing.castShadow = true;
        group.add(wing);
      }
    }
  }

  // Front auspicious staircase climbing Mandala terraces
  for (let s = 0; s < 6; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.22, 0.34), plasterMat);
    step.position.set(0, 0.36 + s * 0.23, 3.85 - s * 0.28);
    step.castShadow = true;
    group.add(step);
  }

  // Broad Whitewashed Dome (Anda) with painted saffron lotus garlands
  const domeBaseY = 1.72;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(2.45, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.53),
    domeMat,
  );
  dome.position.y = domeBaseY;
  dome.castShadow = true;
  dome.receiveShadow = true;
  group.add(dome);

  // 4 Gilded Cardinal Dhyani Buddha Niche Shrines at base of dome
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2;
    const shrine = new THREE.Group();
    shrine.position.set(Math.sin(a) * 2.38, domeBaseY + 0.46, Math.cos(a) * 2.38);
    shrine.rotation.y = a;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.88, 0.36), goldMat);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.42, 4), goldMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 0.64;
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.32, 8), goldMat);
    finial.position.y = 0.96;
    shrine.add(frame, roof, finial);
    group.add(shrine);
  }

  // Swayambhu/Boudha Harmika with Wisdom Eyes
  const harmikaY = domeBaseY + 2.52;
  const harmikaMat = new THREE.MeshStandardMaterial({
    map: textures.stupaEyesMap,
    roughness: 0.38,
    metalness: 0.45,
  });
  const harmika = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.74, 1.18), [
    harmikaMat,
    harmikaMat,
    goldMat,
    goldMat,
    harmikaMat,
    harmikaMat,
  ]);
  harmika.position.y = harmikaY;
  harmika.castShadow = true;
  group.add(harmika);

  // Golden triangular Torana pediment plaques above Harmika eyes
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2;
    const torana = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.48, 3), goldMat);
    torana.position.set(Math.sin(a) * 0.61, harmikaY + 0.56, Math.cos(a) * 0.61);
    torana.rotation.y = a;
    group.add(torana);
  }

  // 13-Step Conical Golden Spire (Bhumis) + Chhatra Parasol
  const spireStart = harmikaY + 0.46;
  for (let r = 0; r < 13; r++) {
    const t = r / 12;
    const rad = THREE.MathUtils.lerp(0.62, 0.16, t);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.9, rad, 0.13, 20), goldMat);
    ring.position.y = spireStart + r * 0.145;
    ring.castShadow = true;
    group.add(ring);
  }
  const chhatraY = spireStart + 13 * 0.145 + 0.1;
  const chhatra = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.52, 0.12, 20), goldMat);
  chhatra.position.y = chhatraY;
  const gajur = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.55, 12), goldMat);
  gajur.position.y = chhatraY + 0.34;
  group.add(chhatra, gajur);

  // 8 Sweeping Radial Prayer Flag Ropes from spire canopy down to Mandala plinth corners
  const prayerColors = [0x2c5c8f, 0xd8d3c8, 0x992c27, 0x2d6b3c, 0xb88c28];
  const prayerRopeMat = getCachedMaterial(textures, 'boudha-rope', () =>
    new THREE.MeshStandardMaterial({ color: 0xbcb5a8, roughness: 0.9 }),
  );
  const prayerFlagMats = prayerColors.map((hex, cIdx) =>
    getCachedMaterial(textures, `boudha-flag-${cIdx}`, () =>
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.88,
        side: THREE.DoubleSide,
      }),
    ),
  );
  for (let l = 0; l < 8; l++) {
    const ang = (l / 8) * Math.PI * 2 + Math.PI / 8;
    const topP = new THREE.Vector3(0, chhatraY - 0.12, 0);
    const endP = new THREE.Vector3(Math.cos(ang) * 4.5, 0.92, Math.sin(ang) * 4.5);
    const midP = topP.clone().lerp(endP, 0.52);
    midP.y -= 0.72;
    const rCurve = new THREE.CatmullRomCurve3([topP, midP, endP]);
    group.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(rCurve, 12, 0.015, 4, false),
        prayerRopeMat,
      ),
    );
    for (let f = 1; f <= 8; f++) {
      const fp = rCurve.getPoint(f / 9);
      const fl = new THREE.Mesh(
        new THREE.PlaneGeometry(0.24, 0.28),
        prayerFlagMats[(l + f) % prayerFlagMats.length],
      );
      fl.position.set(fp.x, fp.y - 0.12, fp.z);
      fl.rotation.y = ang + Math.PI / 2;
      group.add(fl);
    }
  }

  // Spinning brass prayer wheels along front kora wall + warm butter-lamp glow
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a0,
    emissive: 0xe68c1e,
    emissiveIntensity: 2.5,
  });
  for (let w = -2; w <= 2; w++) {
    if (w === 0) continue;
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 14), goldMat);
    wheel.position.set(w * 0.92, 0.62, 3.85);
    group.add(wheel);
    animatedNodes.push(wheel);
    const butterLamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), lampGlowMat);
    butterLamp.position.set(w * 0.92, 1.05, 3.76);
    group.add(butterLamp);
  }

  const sign = createSignpost('BOUDHANATH STUPA', 'Wisdom Eyes & Prayer Flags', '#eab308', textures);
  sign.position.set(3.85, 0, 4.4);
  sign.rotation.y = -0.35;
  group.add(sign);

  const warmLight = new THREE.PointLight(0xffb84d, 2.1, 20, 1.6);
  warmLight.position.set(0, 3.2, 4.1);
  group.add(warmLight);
  beaconLights.push(warmLight);

  group.add(makeShadowDisc(5.9, textures.contactShadowMap));

  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(8.8, 8.6, 8.8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 4.0;
  hitMesh.layers.set(1);
  group.add(hitMesh);

  for (const node of animatedNodes) {
    node.userData.noMerge = true;
  }
  mergeStaticMeshesByMaterial(group, { preserveCustomShaderMaterials: true });

  return { group, hitMesh, beaconLights, animatedNodes };
}

/**
 * 1c. Pumdikot Mahadev & Lake Overlook (image_5c07c568, image_592a4b0f, image_857117a3)
 *     - Circular stone overlook terrace ringed by warm-lit amber perimeter balustrade lamps
 *     - Ribbed white stupa-dome pedestal with recessed portals & skylight alcoves
 *     - Tiger-skin throne crowning monumental seated blue Lord Shiva with crescent moon & golden Trishul
 */
export function createPumdikotShiva(textures: ProceduralTextureSet): LandmarkBuildResult {
  const group = new THREE.Group();
  const beaconLights: THREE.PointLight[] = [];
  const animatedNodes: THREE.Object3D[] = [];

  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.cobbleMap,
    normalMap: textures.cobbleNormal,
    normalScale: new THREE.Vector2(0.82, 0.82),
    roughnessMap: textures.cobbleRough,
    aoMap: textures.cobbleAo,
    aoMapIntensity: 0.86,
    color: 0xb5b1a7,
    roughness: 1.0,
  });
  const domePlasterMat = new THREE.MeshStandardMaterial({
    normalMap: textures.sandstoneNormal,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughnessMap: textures.sandstoneRough,
    aoMap: textures.sandstoneAo,
    aoMapIntensity: 0.72,
    color: 0xdad4c8,
    roughness: 1.0,
  });
  const tigerMat = new THREE.MeshStandardMaterial({
    map: textures.tigerPeltMap,
    normalMap: textures.basaltCarvedNormal,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 0.84,
  });
  // Photogrammetry-grade sculpted blue-slate stone/patinated bronze deity finish
  const shivaSkinMat = new THREE.MeshStandardMaterial({
    map: textures.basaltCarvedMap,
    normalMap: textures.basaltCarvedNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: textures.basaltCarvedRough,
    aoMap: textures.basaltCarvedAo,
    aoMapIntensity: 0.8,
    color: 0x5c89b4,
    roughness: 0.48,
    metalness: 0.16,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    map: textures.basaltCarvedMap,
    normalMap: textures.basaltCarvedNormal,
    normalScale: new THREE.Vector2(1.0, 1.0),
    color: 0x262932,
    roughness: 0.72,
    metalness: 0.08,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    map: textures.agedBronzeMap,
    normalMap: textures.agedBronzeNormal,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughnessMap: textures.agedBronzeRough,
    color: 0xe2b14a,
    roughness: 0.28,
    metalness: 0.88,
  });
  const balustradeLampMat = new THREE.MeshStandardMaterial({
    color: 0xffdf99,
    emissive: 0xe68c1e,
    emissiveIntensity: 2.6,
    roughness: 0.25,
  });

  // Circular hillside promenade deck + perimeter parapet + warm twilight lamps
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(4.9, 5.3, 0.42, 32), stoneMat);
  deck.position.y = 0.21;
  deck.receiveShadow = true;
  deck.castShadow = true;
  group.add(deck);

  const parapet = new THREE.Mesh(new THREE.TorusGeometry(4.78, 0.18, 8, 36), stoneMat);
  parapet.rotation.x = Math.PI / 2;
  parapet.position.y = 0.72;
  group.add(parapet);

  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    if (Math.abs(Math.sin(a)) < 0.28 && Math.cos(a) > 0) continue; // front walkway entry gap
    const px = Math.sin(a) * 4.78;
    const pz = Math.cos(a) * 4.78;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.72, 0.22), stoneMat);
    post.position.set(px, 0.78, pz);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), balustradeLampMat);
    bulb.position.set(px, 1.22, pz);
    group.add(post, bulb);
  }

  // Ribbed white dome sanctuary base
  const shrineDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.75, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.48),
    domePlasterMat,
  );
  shrineDome.position.y = 0.42;
  shrineDome.scale.set(1, 0.76, 1);
  shrineDome.castShadow = true;
  shrineDome.receiveShadow = true;
  group.add(shrineDome);

  // Base cylindrical plinth band + clean meridian ribs + cardinal lamp niches
  const domeSkirt = new THREE.Mesh(new THREE.CylinderGeometry(2.74, 2.82, 0.24, 32), stoneMat);
  domeSkirt.position.y = 0.52;
  domeSkirt.receiveShadow = true;
  group.add(domeSkirt);

  const domeCrownRing = new THREE.Mesh(new THREE.TorusGeometry(1.74, 0.07, 10, 32), goldMat);
  domeCrownRing.rotation.x = Math.PI / 2;
  domeCrownRing.position.y = 2.12;
  group.add(domeCrownRing);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ribArc = new THREE.Mesh(
      new THREE.TorusGeometry(2.77, 0.032, 6, 18, Math.PI * 0.42),
      domePlasterMat,
    );
    ribArc.position.y = 0.42;
    ribArc.scale.set(1, 0.76, 1);
    ribArc.rotation.y = a - Math.PI / 2;
    group.add(ribArc);

    if (i % 2 === 0) {
      const shrine = new THREE.Group();
      shrine.position.set(Math.sin(a) * 2.74, 0.42, Math.cos(a) * 2.74);
      shrine.rotation.y = a;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.78, 0.28), stoneMat);
      frame.position.y = 0.39;
      frame.castShadow = true;
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.1, 0.34), goldMat);
      lintel.position.y = 0.81;
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.54), balustradeLampMat);
      glass.position.set(0, 0.38, 0.145);
      shrine.add(frame, lintel, glass);
      group.add(shrine);
    }
  }

  // Carved bronze & tiger-skin cushion pedestal crowning the dome
  const lotusBand = new THREE.Mesh(new THREE.CylinderGeometry(1.72, 1.84, 0.14, 24), goldMat);
  lotusBand.position.y = 2.26;
  lotusBand.castShadow = true;
  const peltPlinth = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.68, 0.34, 24), tigerMat);
  peltPlinth.position.y = 2.48;
  peltPlinth.castShadow = true;
  group.add(lotusBand, peltPlinth);

  // High-Fidelity Photogrammetry-Grade Seated Lord Shiva Monument
  const shiva = new THREE.Group();
  shiva.position.set(0, 2.65, 0);

  // Sculpted Padmasana crossed legs & tiger-skin dhoti folds
  for (const side of [-1, 1]) {
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.32, 0.24, -0.05),
      new THREE.Vector3(side * 0.88, 0.16, 0.14),
      new THREE.Vector3(side * 0.56, 0.13, 0.46),
      new THREE.Vector3(-side * 0.18, 0.20, 0.42),
    ]);
    const legMesh = new THREE.Mesh(new THREE.TubeGeometry(legCurve, 22, 0.175, 16, false), shivaSkinMat);
    legMesh.castShadow = true;
    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), shivaSkinMat);
    kneeCap.scale.set(1.05, 0.85, 1.05);
    kneeCap.position.set(side * 0.84, 0.17, 0.18);
    const footSole = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.16, 8, 12), shivaSkinMat);
    footSole.rotation.z = side * 1.15;
    footSole.rotation.x = Math.PI / 2;
    footSole.position.set(-side * 0.24, 0.22, 0.40);
    // Bronze ankle kada rings
    const anklet = new THREE.Mesh(new THREE.TorusGeometry(0.10, 0.02, 8, 16), goldMat);
    anklet.position.set(-side * 0.12, 0.21, 0.41);
    anklet.rotation.y = Math.PI / 2;
    shiva.add(legMesh, kneeCap, footSole, anklet);
  }
  const dhotiPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.08),
    new THREE.Vector2(0.76, 0.12),
    new THREE.Vector2(0.68, 0.30),
    new THREE.Vector2(0.48, 0.48),
    new THREE.Vector2(0.36, 0.56),
  ];
  const dhoti = new THREE.Mesh(new THREE.LatheGeometry(dhotiPts, 28), tigerMat);
  dhoti.scale.set(1.12, 1.0, 0.88);
  dhoti.castShadow = true;
  const waistband = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.032, 8, 24), goldMat);
  waistband.rotation.x = Math.PI / 2;
  waistband.scale.set(1.12, 0.88, 1.0);
  waistband.position.y = 0.54;
  shiva.add(dhoti, waistband);

  // Contoured broad athletic Shiva torso + Trivali neck rings + pectoral relief
  const torsoPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.46),
    new THREE.Vector2(0.35, 0.52),
    new THREE.Vector2(0.33, 0.72),
    new THREE.Vector2(0.42, 0.98),
    new THREE.Vector2(0.53, 1.28),
    new THREE.Vector2(0.50, 1.48),
    new THREE.Vector2(0.24, 1.58),
    new THREE.Vector2(0.16, 1.74),
  ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 30), shivaSkinMat);
  torso.scale.set(1.16, 1.0, 0.72);
  torso.castShadow = true;
  shiva.add(torso);

  // Sacred thread (Yajnopavita) draping left shoulder across chest
  const threadCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, 1.52, 0.14),
    new THREE.Vector3(-0.08, 1.18, 0.34),
    new THREE.Vector3(0.28, 0.82, 0.25),
    new THREE.Vector3(0.36, 0.62, -0.05),
    new THREE.Vector3(-0.02, 1.06, -0.29),
    new THREE.Vector3(-0.34, 1.52, 0.14),
  ]);
  const sacredThread = new THREE.Mesh(
    new THREE.TubeGeometry(threadCurve, 28, 0.016, 8, true),
    goldMat,
  );
  shiva.add(sacredThread);

  // Sculpted Vasuki serpent coiled gracefully around neck with hood & individual Rudraksha mala beads
  const snakePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 28; i++) {
    const t = i / 28;
    const a = t * Math.PI * 2.2 - 0.5;
    snakePts.push(
      new THREE.Vector3(
        Math.sin(a) * (0.28 + (1 - t) * 0.08),
        1.52 + t * 0.24 + Math.sin(t * Math.PI * 2) * 0.03,
        Math.cos(a) * (0.24 + (1 - t) * 0.06),
      ),
    );
  }
  const vasukiBody = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(snakePts), 32, 0.044, 12, false),
    goldMat,
  );
  const vasukiHood = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), goldMat);
  vasukiHood.scale.set(1.18, 1.38, 0.52);
  const tailEnd = snakePts[snakePts.length - 1];
  vasukiHood.position.set(tailEnd.x, tailEnd.y + 0.07, tailEnd.z + 0.02);
  shiva.add(vasukiBody, vasukiHood);

  const rudrakshaGeo = new THREE.SphereGeometry(0.026, 8, 8);
  for (let b = 0; b < 22; b++) {
    const ba = (b / 22) * Math.PI * 2;
    const bead = new THREE.Mesh(rudrakshaGeo, goldMat);
    bead.position.set(
      Math.sin(ba) * 0.29,
      1.36 + Math.cos(ba) * -0.14,
      0.12 + Math.cos(ba) * 0.24,
    );
    shiva.add(bead);
  }

  // Sculpted anatomical head: cheekbones, brow arches, serene half-closed eyelids, nose bridge, lips & tiered Jata
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 26, 24), shivaSkinMat);
  head.scale.set(0.91, 1.07, 0.96);
  head.position.set(0, 1.93, 0.02);
  head.castShadow = true;
  const jawChin = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), shivaSkinMat);
  jawChin.scale.set(0.95, 0.85, 0.95);
  jawChin.position.set(0, 1.74, 0.16);
  const noseBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.085, 6, 10), shivaSkinMat);
  noseBridge.rotation.x = -0.22;
  noseBridge.position.set(0, 1.92, 0.30);
  const lips = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.056, 4, 8), shivaSkinMat);
  lips.rotation.z = Math.PI / 2;
  lips.position.set(0, 1.81, 0.285);
  const tilak = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.06, 4, 8), goldMat);
  tilak.position.set(0, 2.02, 0.305);

  for (const side of [-1, 1]) {
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.075, 4, 8), shivaSkinMat);
    brow.rotation.z = Math.PI / 2 - side * 0.12;
    brow.position.set(side * 0.088, 1.99, 0.285);
    const eyelid = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.048, 4, 8), shivaSkinMat);
    eyelid.rotation.z = Math.PI / 2;
    eyelid.position.set(side * 0.085, 1.955, 0.288);
    const earCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.28, 1.97, 0.0),
      new THREE.Vector3(side * 0.31, 1.84, 0.01),
      new THREE.Vector3(side * 0.29, 1.72, 0.02),
    ]);
    const ear = new THREE.Mesh(new THREE.TubeGeometry(earCurve, 12, 0.034, 10, false), shivaSkinMat);
    const kundala = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.012, 6, 14), goldMat);
    kundala.position.set(side * 0.295, 1.70, 0.025);
    kundala.rotation.y = Math.PI / 2;
    shiva.add(brow, eyelid, ear, kundala);
  }
  const jataPts: THREE.Vector2[] = [
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.26, 0.14),
    new THREE.Vector2(0.19, 0.28),
    new THREE.Vector2(0.23, 0.36),
    new THREE.Vector2(0.14, 0.48),
    new THREE.Vector2(0.04, 0.56),
  ];
  const hairBun = new THREE.Mesh(new THREE.LatheGeometry(jataPts, 24), hairMat);
  hairBun.position.set(0, 2.12, -0.02);
  const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.024, 8, 18, Math.PI * 1.25), goldMat);
  crescent.position.set(-0.14, 2.34, 0.16);
  crescent.rotation.z = 0.5;
  shiva.add(head, jawChin, noseBridge, lips, tilak, hairBun, crescent);

  // Sculpted Right Blessing Arm (Abhaya Mudra with bronze armlet + wrist bracelet + articulated palm & 5 fingers)
  const rightArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.54, 1.46, 0.04),
    new THREE.Vector3(-0.74, 1.16, 0.16),
    new THREE.Vector3(-0.72, 1.46, 0.42),
  ]);
  const rightArm = new THREE.Mesh(new THREE.TubeGeometry(rightArmCurve, 20, 0.108, 14, false), shivaSkinMat);
  rightArm.castShadow = true;
  const handGroup = new THREE.Group();
  handGroup.position.set(-0.72, 1.56, 0.45);
  handGroup.rotation.x = -0.15;
  const palmBase = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12), shivaSkinMat);
  palmBase.scale.set(0.95, 1.15, 0.48);
  handGroup.add(palmBase);
  for (let f = 0; f < 4; f++) {
    const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.095 - Math.abs(f - 1.5) * 0.012, 4, 8), shivaSkinMat);
    finger.position.set(-0.045 + f * 0.03, 0.115, 0.01);
    handGroup.add(finger);
  }
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.065, 4, 8), shivaSkinMat);
  thumb.position.set(0.075, 0.025, 0.02);
  thumb.rotation.z = -0.58;
  handGroup.add(thumb);
  shiva.add(rightArm, handGroup);

  // Sculpted Left Arm curving cleanly to grip Aged-Bronze Trishul + Damaru
  const leftArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.54, 1.46, 0.04),
    new THREE.Vector3(0.76, 1.18, 0.12),
    new THREE.Vector3(0.76, 1.48, 0.19),
  ]);
  const leftArm = new THREE.Mesh(new THREE.TubeGeometry(leftArmCurve, 20, 0.108, 14, false), shivaSkinMat);
  leftArm.castShadow = true;
  const leftGrip = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 12), shivaSkinMat);
  leftGrip.name = 'ShivaLeftHand';
  leftGrip.userData.noMerge = true;
  leftGrip.userData.forceBarrierBox = true;
  leftGrip.userData.preserveExactBounds = true;
  leftGrip.userData.collisionRole = 'shiva-hand';
  leftGrip.position.set(0.76, 1.50, 0.19);

  const trishulShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 3.65, 16), goldMat);
  trishulShaft.name = 'ShivaTrishulStaff';
  trishulShaft.userData.noMerge = true;
  trishulShaft.userData.forceBarrierBox = true;
  trishulShaft.userData.preserveExactBounds = true;
  trishulShaft.userData.collisionRole = 'shiva-trishul';
  trishulShaft.position.set(0.76, 1.88, 0.32);
  trishulShaft.castShadow = true;
  const trishulCollar = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.026, 8, 18), goldMat);
  trishulCollar.rotation.x = Math.PI / 2;
  trishulCollar.position.set(0.76, 3.16, 0.32);
  const trishulProng = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.036, 10, 24, Math.PI), goldMat);
  trishulProng.rotation.z = Math.PI;
  trishulProng.position.set(0.76, 3.45, 0.32);
  const centerSpear = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.56, 14), goldMat);
  centerSpear.position.set(0.76, 3.84, 0.32);
  const damaru1 = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.16, 16), goldMat);
  damaru1.position.set(0.92, 2.95, 0.32);
  damaru1.rotation.z = Math.PI / 2;
  const damaru2 = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.16, 16), goldMat);
  damaru2.position.set(0.6, 2.95, 0.32);
  damaru2.rotation.z = -Math.PI / 2;
  shiva.add(leftArm, leftGrip, trishulShaft, trishulCollar, trishulProng, centerSpear, damaru1, damaru2);
  group.add(shiva);

  const sign = createSignpost('PUMDIKOT SHIVA', 'Pokhara Lake Overlook', '#38bdf8', textures);
  sign.position.set(-3.4, 0, 4.9);
  sign.rotation.y = 0.28;
  group.add(sign);

  const warmLight = new THREE.PointLight(0xffb85c, 2.1, 20, 1.6);
  warmLight.position.set(0, 3.6, 3.6);
  group.add(warmLight);
  beaconLights.push(warmLight);

  group.add(makeShadowDisc(5.8, textures.contactShadowMap));

  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 7.6, 9.6),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 3.6;
  hitMesh.layers.set(1);
  group.add(hitMesh);

  mergeStaticMeshesByMaterial(group, { preserveCustomShaderMaterials: true });

  return { group, hitMesh, beaconLights, animatedNodes };
}

export { createJanakiMandir } from './janakiMandir';
export { createLumbiniBuddha } from './lumbiniTemple';

/**
 * 2. VIT Vellore Clock Tower: Authentic Indo-Saracenic Red-Brick & Chunar Sandstone
 *    with Glazed Arched Colonnade Windows, Sandstone Quoins, Louvered Belfry,
 *    Roman Numeral Clock Dials, Corner Chhatris & Oxidized Copper Dome.
 */
export function createVitClockTower(textures: ProceduralTextureSet): LandmarkBuildResult {
  const group = new THREE.Group();
  const beaconLights: THREE.PointLight[] = [];
  const animatedNodes: THREE.Object3D[] = [];

  const sandstoneMat = new THREE.MeshStandardMaterial({
    map: textures.sandstoneMap,
    normalMap: textures.sandstoneNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: textures.sandstoneRough,
    aoMap: textures.sandstoneAo,
    aoMapIntensity: 0.85,
    color: 0xffffff,
    roughness: 1.0,
  });
  const brickMat = new THREE.MeshStandardMaterial({
    map: textures.brickMap,
    normalMap: textures.brickNormal,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: textures.brickRough,
    aoMap: textures.brickAo,
    aoMapIntensity: 0.82,
    color: 0xffffff,
    roughness: 1.0,
  });
  // Oxidized patinated copper-verdigris dome + warm terracotta copper trim
  const domeMat = new THREE.MeshStandardMaterial({
    color: 0x4c7366,
    roughness: 0.48,
    metalness: 0.36,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xb88b32,
    roughness: 0.24,
    metalness: 0.88,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1e2228,
    roughness: 0.38,
    metalness: 0.82,
  });
  const glassBayMat = new THREE.MeshStandardMaterial({
    map: textures.windowGlassMap,
    roughness: 0.14,
    metalness: 0.65,
  });

  // Stepped sandstone base plinth
  const base = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.55, 7.0), sandstoneMat);
  base.position.y = 0.275;
  base.receiveShadow = true;
  base.castShadow = true;
  group.add(base);

  // Recessed glazed academic portico core behind the colonnade so arches aren't floating around empty air
  const innerCore = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.15, 4.0), brickMat);
  innerCore.position.y = 2.12;
  innerCore.castShadow = true;
  group.add(innerCore);

  // Glazed arched window panels recessed inside portico walls
  for (const [wx, wz, ry] of [
    [-1.1, 2.02, 0],
    [1.1, 2.02, 0],
    [-1.1, -2.02, Math.PI],
    [1.1, -2.02, Math.PI],
    [-2.22, 0.9, -Math.PI / 2],
    [-2.22, -0.9, -Math.PI / 2],
    [2.22, 0.9, Math.PI / 2],
    [2.22, -0.9, Math.PI / 2],
  ] as Array<[number, number, number]>) {
    const winPane = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 2.05), glassBayMat);
    winPane.position.set(wx, 2.0, wz);
    winPane.rotation.y = ry;
    group.add(winPane);
  }

  // Portico Perimeter Sandstone Columns + Semicircular Arches
  const colPositions: Array<[number, number]> = [
    [-2.5, 2.3], [0, 2.3], [2.5, 2.3],
    [-2.5, -2.3], [0, -2.3], [2.5, -2.3],
    [-2.5, 0], [2.5, 0],
  ];
  for (const [cx, cz] of colPositions) {
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.62), sandstoneMat);
    ped.position.set(cx, 0.76, cz);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.27, 2.75, 14), sandstoneMat);
    col.position.set(cx, 2.3, cz);
    col.castShadow = true;
    group.add(ped, col);
  }

  const makeArchBay = (x: number, z: number, ry: number) => {
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.16, 8, 18, Math.PI),
      sandstoneMat,
    );
    arch.position.set(x, 2.85, z);
    arch.rotation.y = ry;
    arch.castShadow = true;
    group.add(arch);
  };
  makeArchBay(-1.25, 2.3, 0);
  makeArchBay(1.25, 2.3, 0);
  makeArchBay(-1.25, -2.3, 0);
  makeArchBay(1.25, -2.3, 0);
  makeArchBay(-2.5, 1.15, Math.PI / 2);
  makeArchBay(-2.5, -1.15, Math.PI / 2);
  makeArchBay(2.5, 1.15, Math.PI / 2);
  makeArchBay(2.5, -1.15, Math.PI / 2);

  // Portico cornice terrace + 4 Corner Sandstone Chhatri Cupolas
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(5.85, 0.46, 5.45), sandstoneMat);
  cornice.position.y = 3.85;
  cornice.castShadow = true;
  group.add(cornice);

  for (const cx of [-2.35, 2.35]) {
    for (const cz of [-2.15, 2.15]) {
      const miniBase = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.22, 0.88), sandstoneMat);
      miniBase.position.set(cx, 4.18, cz);
      const miniDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
        domeMat,
      );
      miniDome.position.set(cx, 4.78, cz);
      const miniFinial = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.34, 8), brassMat);
      miniFinial.position.set(cx, 5.34, cz);
      for (const px of [-0.28, 0.28]) {
        for (const pz of [-0.28, 0.28]) {
          const pCol = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.56, 8), sandstoneMat);
          pCol.position.set(cx + px, 4.5, cz + pz);
          group.add(pCol);
        }
      }
      group.add(miniBase, miniDome, miniFinial);
    }
  }

  const rail = new THREE.Mesh(new THREE.TorusGeometry(2.58, 0.045, 6, 4), ironMat);
  rail.rotation.x = Math.PI / 2;
  rail.rotation.z = Math.PI / 4;
  rail.position.y = 4.24;
  group.add(rail);

  // Central red-brick tower shaft with vertical sandstone pilasters & recessed louvered lancet windows
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(2.85, 4.35, 2.85), brickMat);
  shaft.position.y = 5.95;
  shaft.castShadow = true;
  group.add(shaft);

  for (const qx of [-1.42, 1.42]) {
    for (const qz of [-1.42, 1.42]) {
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.38, 0.24), sandstoneMat);
      pilaster.position.set(qx, 5.95, qz);
      group.add(pilaster);
    }
  }

  // Tall louvered shaft windows on all 4 sides of brick tower
  for (const [wx, wz, ry] of [
    [0, 1.44, 0],
    [0, -1.44, Math.PI],
    [-1.44, 0, -Math.PI / 2],
    [1.44, 0, Math.PI / 2],
  ] as Array<[number, number, number]>) {
    const lancetFrame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.1, 0.08), sandstoneMat);
    lancetFrame.position.set(wx, 6.05, wz);
    lancetFrame.rotation.y = ry;
    const lancetGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 1.8), glassBayMat);
    lancetGlass.position.set(
      wx + Math.sin(ry) * 0.046,
      6.05,
      wz + Math.cos(ry) * 0.046,
    );
    lancetGlass.rotation.y = ry;
    group.add(lancetFrame, lancetGlass);
  }

  // Sandstone clock housing + 4 Antique Ivory/Brass Roman Numeral Clock Dials
  const crown = new THREE.Mesh(new THREE.BoxGeometry(3.32, 1.92, 3.32), sandstoneMat);
  crown.position.y = 8.6;
  crown.castShadow = true;
  group.add(crown);

  const dialMat = new THREE.MeshStandardMaterial({
    map: textures.clockFaceMap,
    emissive: 0xffe4b3,
    emissiveIntensity: 0.24,
    roughness: 0.28,
  });
  const dialOffsets: Array<{ x: number; z: number; ry: number }> = [
    { x: 0, z: 1.68, ry: 0 },
    { x: 0, z: -1.68, ry: Math.PI },
    { x: -1.68, z: 0, ry: -Math.PI / 2 },
    { x: 1.68, z: 0, ry: Math.PI / 2 },
  ];
  for (const d of dialOffsets) {
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.73, 0.06, 8, 24), brassMat);
    bezel.position.set(d.x, 8.62, d.z);
    bezel.rotation.y = d.ry;
    const dial = new THREE.Mesh(new THREE.CircleGeometry(0.7, 24), dialMat);
    dial.position.set(d.x, 8.62, d.z);
    dial.rotation.y = d.ry;
    group.add(bezel, dial);
  }

  // Octagonal sandstone drum + Oxidized Copper Central Cupola + Brass Finial
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.48, 0.65, 16), sandstoneMat);
  drum.position.y = 9.88;
  const cupola = new THREE.Mesh(
    new THREE.SphereGeometry(1.42, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
    domeMat,
  );
  cupola.position.y = 10.12;
  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.15, 12), brassMat);
  finial.position.y = 11.95;
  group.add(drum, cupola, finial);

  // Subtle brass weathervane / astronomical armillary sphere mounted inside portico court
  const emblem = new THREE.Mesh(
    new THREE.TorusKnotGeometry(0.38, 0.075, 48, 8),
    brassMat,
  );
  emblem.position.set(0, 2.15, 2.55);
  group.add(emblem);
  animatedNodes.push(emblem);

  const sign = createSignpost('VIT VELLORE · INDIA', 'B.Tech CSE · Campus Tower', '#b84b39', textures);
  sign.position.set(-3.3, 0, 3.85);
  sign.rotation.y = 0.35;
  group.add(sign);

  const light = new THREE.PointLight(0xffb36b, 1.9, 18, 1.7);
  light.position.set(0, 2.8, 2.6);
  group.add(light);
  beaconLights.push(light);

  group.add(makeShadowDisc(5.4, textures.contactShadowMap));

  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(7.6, 12.2, 7.2),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 6.0;
  hitMesh.layers.set(1);
  group.add(hitMesh);

  for (const node of animatedNodes) {
    node.userData.noMerge = true;
  }
  mergeStaticMeshesByMaterial(group, { preserveCustomShaderMaterials: true });

  return { group, hitMesh, beaconLights, animatedNodes };
}

/**
 * 3. AniFlow AI Studio Pavilion — Brushed Anodized Steel & Glass Engineering Bay
 */
export function createAniFlowStudio(textures: ProceduralTextureSet): LandmarkBuildResult {
  const group = new THREE.Group();
  const beaconLights: THREE.PointLight[] = [];
  const animatedNodes: THREE.Object3D[] = [];

  const concreteMat = new THREE.MeshStandardMaterial({
    map: textures.cobbleMap,
    normalMap: textures.cobbleNormal,
    color: 0x62676f,
    roughness: 0.85,
    metalness: 0.08,
  });
  const slateMat = new THREE.MeshStandardMaterial({
    color: 0x1d232b,
    roughness: 0.44,
    metalness: 0.56,
  });
  const aluminumMat = new THREE.MeshStandardMaterial({
    color: 0xaab4c0,
    roughness: 0.28,
    metalness: 0.85,
  });
  const cyanEmissive = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.15,
    roughness: 0.25,
  });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.45, 0.44, 16), concreteMat);
  plinth.position.y = 0.22;
  plinth.receiveShadow = true;
  group.add(plinth);

  const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 4.15, 0.48), aluminumMat);
  leftPillar.position.set(-2.38, 2.3, -0.45);
  leftPillar.castShadow = true;
  const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 4.15, 0.48), aluminumMat);
  rightPillar.position.set(2.38, 2.3, -0.45);
  rightPillar.castShadow = true;
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.32, 0.62), aluminumMat);
  topBeam.position.set(0, 4.42, -0.45);
  group.add(leftPillar, rightPillar, topBeam);

  const bezel = new THREE.Mesh(new THREE.BoxGeometry(4.75, 3.05, 0.24), slateMat);
  bezel.position.set(0, 2.75, -0.35);
  bezel.castShadow = true;
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(4.38, 2.7),
    new THREE.MeshBasicMaterial({ map: textures.aniflowScreenMap }),
  );
  screen.position.set(0, 2.75, -0.22);
  group.add(bezel, screen);

  for (let i = 0; i < 3; i++) {
    const panelCard = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.05, 0.07), aluminumMat);
    panelCard.position.set(-2.45, 1.45 + i * 0.22, 1.15 - i * 0.35);
    panelCard.rotation.y = 0.42;
    panelCard.castShadow = true;
    const border = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.06, 0.09), cyanEmissive);
    border.position.set(-2.45, 1.98 + i * 0.22, 1.15 - i * 0.35);
    border.rotation.y = 0.42;
    group.add(panelCard, border);
  }

  // Architectural cantilevered louvered roof canopy + rooftop telemetry radar dish (replaces cartoon torus eyes)
  const canopyDeck = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.14, 2.2), slateMat);
  canopyDeck.position.set(0, 4.72, 0.15);
  canopyDeck.castShadow = true;
  group.add(canopyDeck);
  for (let f = -4; f <= 4; f++) {
    const louver = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 2.24), aluminumMat);
    louver.position.set(f * 0.58, 4.82, 0.15);
    group.add(louver);
  }
  const mastGroup = new THREE.Group();
  mastGroup.position.set(1.75, 5.15, -0.35);
  const mastPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.75, 8), aluminumMat);
  mastPole.position.y = -0.15;
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.12, 0.18, 16), aluminumMat);
  dish.position.y = 0.28;
  dish.rotation.x = Math.PI / 3;
  mastGroup.add(mastPole, dish);
  group.add(mastGroup);
  animatedNodes.push(mastGroup);

  // Local workstation compute rack with cooling louvers
  const tower = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.1, 1.18), slateMat);
  tower.position.set(2.5, 1.32, 1.25);
  tower.castShadow = true;
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.65, 0.08), cyanEmissive);
  strip.position.set(2.5, 1.32, 1.85);
  group.add(tower, strip);

  const sign = createSignpost('ANIFLOW STUDIO', 'YOLOv8 · OCR · Ollama · TTS', '#38bdf8', textures);
  sign.position.set(-2.9, 0, 3.3);
  sign.rotation.y = 0.28;
  group.add(sign);

  const light = new THREE.PointLight(0x38bdf8, 1.4, 15, 1.7);
  light.position.set(0, 3.1, 2.0);
  group.add(light);
  beaconLights.push(light);

  group.add(makeShadowDisc(4.6, textures.contactShadowMap));

  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 6.2, 5.8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 3.1;
  hitMesh.layers.set(1);
  group.add(hitMesh);

  for (const node of animatedNodes) {
    node.userData.noMerge = true;
  }
  mergeStaticMeshesByMaterial(group, { preserveCustomShaderMaterials: true });

  return { group, hitMesh, beaconLights, animatedNodes };
}

/**
 * 4. Local-First Agent Citadel & Open-Source Server Monolith
 */
export function createAgentCitadel(textures: ProceduralTextureSet): LandmarkBuildResult {
  const group = new THREE.Group();
  const beaconLights: THREE.PointLight[] = [];
  const animatedNodes: THREE.Object3D[] = [];

  const basaltMat = new THREE.MeshStandardMaterial({
    map: textures.cobbleMap,
    normalMap: textures.cobbleNormal,
    color: 0x3b4048,
    roughness: 0.72,
    metalness: 0.16,
  });
  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x1a2028,
    roughness: 0.42,
    metalness: 0.56,
  });
  const emeraldMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 1.25,
    roughness: 0.24,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xb6c0cc,
    roughness: 0.24,
    metalness: 0.88,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(4.25, 4.65, 0.5, 8), basaltMat);
  base.position.y = 0.25;
  base.receiveShadow = true;
  group.add(base);

  const pillars = [
    { x: -1.85, z: -0.95, h: 5.2 },
    { x: 0, z: -1.75, h: 6.85 },
    { x: 1.85, z: -0.95, h: 4.8 },
  ];
  pillars.forEach((p) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(1.22, p.h, 1.22), obsidianMat);
    col.position.set(p.x, p.h / 2 + 0.45, p.z);
    col.castShadow = true;
    const collar1 = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.14, 1.28), emeraldMat);
    collar1.position.set(p.x, p.h * 0.78, p.z);
    const collar2 = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.12, 1.28), steelMat);
    collar2.position.set(p.x, p.h * 0.42, p.z);
    group.add(col, collar1, collar2);
  });

  const shield = new THREE.Mesh(new THREE.OctahedronGeometry(0.88, 0), steelMat);
  shield.position.set(0, 4.7, 0.45);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.055, 8, 28), emeraldMat);
  halo.position.set(0, 4.7, 0.45);
  halo.rotation.x = Math.PI / 3;
  group.add(shield, halo);
  animatedNodes.push(shield, halo);

  const lectern = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.78, 0.24), obsidianMat);
  lectern.position.set(0, 1.55, 1.85);
  lectern.rotation.x = -0.25;
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(2.58, 1.54),
    new THREE.MeshBasicMaterial({ map: textures.agentScreenMap }),
  );
  screen.position.set(0, 1.58, 1.98);
  screen.rotation.x = -0.25;
  group.add(lectern, screen);

  const sign = createSignpost('SYSTEMS CITADEL', 'Burn · Laya · Open-Source OSS', '#10b981', textures);
  sign.position.set(3.2, 0, 3.2);
  sign.rotation.y = -0.25;
  group.add(sign);

  const light = new THREE.PointLight(0x10b981, 1.45, 16, 1.7);
  light.position.set(0, 3.8, 2.3);
  group.add(light);
  beaconLights.push(light);

  group.add(makeShadowDisc(5.0, textures.contactShadowMap));

  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 7.3, 6.4),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 3.6;
  hitMesh.layers.set(1);
  group.add(hitMesh);

  for (const node of animatedNodes) {
    node.userData.noMerge = true;
  }
  mergeStaticMeshesByMaterial(group, { preserveCustomShaderMaterials: true });

  return { group, hitMesh, beaconLights, animatedNodes };
}

/**
 * 5. Breath Sensor Bio-Observatory (Patent IN202641010439 A1)
 */
export function createBreathSensorLab(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): LandmarkBuildResult {
  const group = new THREE.Group();
  const beaconLights: THREE.PointLight[] = [];
  const animatedNodes: THREE.Object3D[] = [];

  const ceramicMat = new THREE.MeshStandardMaterial({
    map: textures.sandstoneMap,
    normalMap: textures.sandstoneNormal,
    color: 0xc8ccd4,
    roughness: 0.65,
    metalness: 0.08,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x7a8594,
    roughness: 0.26,
    metalness: 0.88,
  });
  const violetMat = new THREE.MeshStandardMaterial({
    color: 0x8b5cf6,
    emissive: 0x6d28d9,
    emissiveIntensity: 1.2,
    roughness: 0.25,
  });

  const pad = new THREE.Mesh(new THREE.CylinderGeometry(3.65, 4.05, 0.48, 24), ceramicMat);
  pad.position.y = 0.24;
  pad.receiveShadow = true;
  group.add(pad);

  const ringBase = new THREE.Mesh(new THREE.TorusGeometry(2.58, 0.2, 10, 32), metalMat);
  ringBase.rotation.x = Math.PI / 2;
  ringBase.position.y = 0.56;
  group.add(ringBase);

  const glassDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.25, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new THREE.MeshPhysicalMaterial({
      color: 0xdce4ee,
      roughness: 0.06,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.8,
      ior: 1.5,
      reflectivity: 0.95,
      transparent: true,
      opacity: 0.30,
      depthWrite: false,
    }),
  );
  glassDome.position.y = 0.56;
  glassDome.renderOrder = 2;

  const domeWire = new THREE.Mesh(
    new THREE.IcosahedronGeometry(2.28, 1),
    new THREE.MeshStandardMaterial({
      color: 0x525d6b,
      wireframe: true,
      roughness: 0.35,
      metalness: 0.82,
    }),
  );
  domeWire.position.y = 1.65;
  group.add(glassDome, domeWire);

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.72, 1), violetMat);
  core.position.y = 2.0;
  group.add(core);
  animatedNodes.push(core);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const probe = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 1.45, 10), metalMat);
    probe.position.set(Math.cos(a) * 1.45, 1.25, Math.sin(a) * 1.45);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), violetMat);
    tip.position.set(Math.cos(a) * 1.45, 2.02, Math.sin(a) * 1.45);
    group.add(probe, tip);
  }

  const sign = createSignpost('BREATH SENSOR LAB', 'Patent IN202641010439 A1', '#8b5cf6', textures);
  sign.position.set(-2.8, 0, 3.4);
  sign.rotation.y = 0.3;
  group.add(sign);

  const light = new THREE.PointLight(0x8b5cf6, 1.4, 15, 1.7);
  light.position.set(0, 2.6, 2.3);
  group.add(light);
  beaconLights.push(light);

  group.add(makeShadowDisc(4.4, textures.contactShadowMap));

  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(6.0, 4.8, 6.0),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 2.4;
  hitMesh.layers.set(1);
  group.add(hitMesh);

  for (const node of animatedNodes) {
    node.userData.noMerge = true;
  }
  mergeStaticMeshesByMaterial(group, { preserveCustomShaderMaterials: true });

  return { group, hitMesh, beaconLights, animatedNodes };
}

/**
 * 6. Himalayan Signal Stone Tower & Royal Brass/Crimson Recruiter Postbox
 */
export function createRecruiterBeacon(textures: ProceduralTextureSet): LandmarkBuildResult {
  const group = new THREE.Group();
  const beaconLights: THREE.PointLight[] = [];
  const animatedNodes: THREE.Object3D[] = [];

  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.cobbleMap,
    normalMap: textures.cobbleNormal,
    normalScale: new THREE.Vector2(0.82, 0.82),
    roughnessMap: textures.cobbleRough,
    aoMap: textures.cobbleAo,
    aoMapIntensity: 0.86,
    color: 0xffffff,
    roughness: 1.0,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xb3872e,
    roughness: 0.26,
    metalness: 0.88,
  });
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xffe4ad,
    emissive: 0xe08d26,
    emissiveIntensity: 1.65,
    roughness: 0.2,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.95, 3.45, 0.65, 12), stoneMat);
  base.position.y = 0.325;
  base.receiveShadow = true;
  group.add(base);

  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 1.18, 3.8, 12), stoneMat);
  column.position.y = 2.45;
  column.castShadow = true;
  group.add(column);

  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 0.98, 0.45, 12), brassMat);
  gallery.position.y = 4.45;
  group.add(gallery);

  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.76, 0), emberMat);
  crystal.position.y = 5.65;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.055, 8, 24), brassMat);
  ring.position.y = 5.65;
  ring.rotation.x = Math.PI / 3;
  group.add(crystal, ring);
  animatedNodes.push(crystal, ring);

  // Heritage cast-iron / crimson royal mail postbox
  const postStand = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.25, 10), brassMat);
  postStand.position.set(0, 0.98, 2.05);
  const postBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.62, 0.66),
    new THREE.MeshStandardMaterial({ color: 0x8f1d1d, roughness: 0.42, metalness: 0.24 }),
  );
  postBox.position.set(0, 1.72, 2.05);
  postBox.castShadow = true;
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.09, 0.08), brassMat);
  slot.position.set(0, 1.85, 2.39);
  group.add(postStand, postBox, slot);

  const sign = createSignpost('SIGNAL BEACON', 'Hire & Contact Aashish', '#d97706', textures);
  sign.position.set(2.75, 0, -2.1);
  sign.rotation.y = 0.65;
  group.add(sign);

  const light = new THREE.PointLight(0xf59e0b, 1.9, 18, 1.6);
  light.position.set(0, 5.6, 0.8);
  group.add(light);
  beaconLights.push(light);

  group.add(makeShadowDisc(4.2, textures.contactShadowMap));

  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 7.0, 5.6),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 3.5;
  hitMesh.layers.set(1);
  group.add(hitMesh);

  for (const node of animatedNodes) {
    node.userData.noMerge = true;
  }
  mergeStaticMeshesByMaterial(group, { preserveCustomShaderMaterials: true });

  return { group, hitMesh, beaconLights, animatedNodes };
}

/**
 * Authentic Nepali Jhulunge Pul Suspension Bridge:
 * world-UV-scaled coursed river-stone masonry abutments, stepped retaining wing walls,
 * riverbank rip-rap scour boulders & drainage weep holes, chiseled Himalayan granite coping/quoins,
 * sculpted octagonal granite entrance bollards crowned with 6-pane glass heritage lanterns,
 * deep stepped deadman & lateral wind-guy anchor blocks with forged eye-bolts, thimbles & U-clips,
 * riveted flanged lattice steel portal towers with grooved roller saddles, brass Kalash finials,
 * engraved double-sided heritage crest plaque & hanging Ghanti bells, under-deck structural steel
 * I-beam stringers, outrigger clevis forks & sway rods, 44 beveled Sal-timber planks with 176 washer
 * carriage bolts, steel wheel-guard strips, helical 6x19 wire-rope cables with open-frame turnbuckles,
 * stanchion gussets, diamond chain-link safety fencing, and braided-cord Lungta prayer flags.
 */
export function createSuspensionBridge(textures: ProceduralTextureSet): THREE.Group {
  const bridge = new THREE.Group();
  bridge.name = 'JhulungePulSuspensionBridge';

  // Helper: remap BoxGeometry face UVs in real-world meters so stonework never squishes or stretches
  const makeWorldBoxGeo = (w: number, h: number, d: number, tileMeters = 1.15): THREE.BoxGeometry => {
    const geo = new THREE.BoxGeometry(w, h, d);
    const uv = geo.attributes.uv;
    const faceDims: Array<[number, number]> = [
      [d / tileMeters, h / tileMeters], // +X
      [d / tileMeters, h / tileMeters], // -X
      [w / tileMeters, d / tileMeters], // +Y
      [w / tileMeters, d / tileMeters], // -Y
      [w / tileMeters, h / tileMeters], // +Z
      [w / tileMeters, h / tileMeters], // -Z
    ];
    for (let f = 0; f < 6; f++) {
      const [su, sv] = faceDims[f];
      const base = f * 4;
      for (let k = 0; k < 4; k++) {
        uv.setXY(base + k, uv.getX(base + k) * su, uv.getY(base + k) * sv);
      }
    }
    uv.needsUpdate = true;
    return geo;
  };

  // Bespoke bush-hammered dressed grey Himalayan granite PBR set (periodic seamless tiling)
  const graniteMap = getCachedTexture('jhulunge-granite-map-v4', () => {
    const [c, ctx] = makeHeadlessSafeCanvas(512, 512);
    const img = ctx.createImageData(512, 512);
    const d = img.data;
    const TWO_PI = Math.PI * 2;
    for (let y = 0; y < 512; y++) {
      const v = (y / 512) * TWO_PI;
      for (let x = 0; x < 512; x++) {
        const u = (x / 512) * TWO_PI;
        const cloud =
          Math.sin(u * 2 + Math.cos(v * 3) * 0.7) * 6.5 +
          Math.cos(v * 2 - Math.sin(u * 3) * 0.6) * 5.5 +
          Math.sin(u * 5 + v * 4) * 3.0 +
          Math.cos(u * 9 - v * 7) * 2.1;
        // Faint diagonal hand-dressed chisel/bush-hammer marks
        const chisel = Math.sin((u * 18 + v * 12) + Math.sin(v * 6) * 0.4) * 2.2;
        // Subtle natural mineral vein bands
        const vein = Math.pow(Math.max(0, Math.sin(u * 1.0 - v * 2.0 + Math.sin(u * 3.0) * 0.85)), 6) * -14;
        let h = Math.imul(x * 374761393 + y * 668265263, 1274126177) >>> 0;
        h = (h ^ (h >>> 15)) >>> 0;
        const rn = (h & 255) / 255;
        let grain = 0;
        if (rn < 0.13) grain = 26;
        else if (rn < 0.29) grain = -28;
        else grain = (rn - 0.5) * 16;
        const base = 150 + cloud + chisel + vein + grain;
        const idx = (y * 512 + x) * 4;
        d[idx] = Math.max(0, Math.min(255, (base + 1) | 0));
        d[idx + 1] = Math.max(0, Math.min(255, (base + 2) | 0));
        d[idx + 2] = Math.max(0, Math.min(255, (base + 4) | 0));
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const graniteBump = getCachedTexture('jhulunge-granite-bump-v4', () => {
    const [c, ctx] = makeHeadlessSafeCanvas(512, 512);
    const img = ctx.createImageData(512, 512);
    const d = img.data;
    const TWO_PI = Math.PI * 2;
    for (let y = 0; y < 512; y++) {
      const v = (y / 512) * TWO_PI;
      for (let x = 0; x < 512; x++) {
        const u = (x / 512) * TWO_PI;
        const macro = Math.sin(u * 4 + v * 3) * 11 + Math.cos(u * 7 - v * 5) * 7;
        const chisel = Math.sin(u * 18 + v * 12) * 8;
        let h = Math.imul(x * 1664525 + y * 1013904223, 2246822519) >>> 0;
        h = (h ^ (h >>> 14)) >>> 0;
        const val = Math.max(0, Math.min(255, (128 + macro + chisel + ((h & 255) / 255 - 0.5) * 48) | 0));
        const idx = (y * 512 + x) * 4;
        d[idx] = val;
        d[idx + 1] = val;
        d[idx + 2] = val;
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.NoColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  });

  const graniteRough = getCachedTexture('jhulunge-granite-rough-v1', () => {
    const [c, ctx] = makeHeadlessSafeCanvas(256, 256);
    const img = ctx.createImageData(256, 256);
    const d = img.data;
    const TWO_PI = Math.PI * 2;
    for (let y = 0; y < 256; y++) {
      const v = (y / 256) * TWO_PI;
      for (let x = 0; x < 256; x++) {
        const u = (x / 256) * TWO_PI;
        const patch = Math.sin(u * 3 + Math.cos(v * 2)) * 18 + Math.cos(v * 4 - u * 2) * 14;
        let h = Math.imul(x * 2246822519 + y * 3266489917, 668265263) >>> 0;
        h = (h ^ (h >>> 13)) >>> 0;
        const val = Math.max(150, Math.min(248, (206 + patch + ((h & 255) / 255 - 0.5) * 30) | 0));
        const idx = (y * 256 + x) * 4;
        d[idx] = val;
        d[idx + 1] = val;
        d[idx + 2] = val;
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.NoColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.needsUpdate = true;
    return t;
  });

  // Bespoke 512x512 seamless Himalayan basalt & warm sandstone cobblestone setts PBR set for bridge landing
  const buildPlazaCobbleSet = () => {
    const size = 512;
    const [colC, colCtx] = makeHeadlessSafeCanvas(size, size);
    const [bmpC, bmpCtx] = makeHeadlessSafeCanvas(size, size);
    const [rghC, rghCtx] = makeHeadlessSafeCanvas(size, size);

    // Dark recessed damp sand-lime mortar bed
    colCtx.fillStyle = '#3d3933';
    colCtx.fillRect(0, 0, size, size);
    bmpCtx.fillStyle = '#181818';
    bmpCtx.fillRect(0, 0, size, size);
    rghCtx.fillStyle = '#ececec';
    rghCtx.fillRect(0, 0, size, size);

    const rows = 10;
    const rowH = size / rows;
    const hash = (a: number, b: number) => {
      let h = Math.imul(a * 374761393 + b * 668265263, 1274126177) >>> 0;
      h = (h ^ (h >>> 15)) >>> 0;
      return (h & 65535) / 65535;
    };

    for (let r = 0; r < rows; r++) {
      const cols = 6;
      const colW = size / cols;
      const rowOff = (r % 2) * (colW * 0.5);
      for (let k = -1; k <= cols; k++) {
        const wSeed = hash((k + cols * 2) % cols, r);
        const wSeed2 = hash((k + cols * 2 + 11) % cols, r + 31);
        const bx = k * colW + rowOff + 3.2;
        const by = r * rowH + 3.0;
        const bw = colW - 6.4;
        const bh = rowH - 6.0;
        const cr = Math.min(8, bh * 0.22);

        const drawStonePath = (ctx: CanvasRenderingContext2D, inset = 0) => {
          const x = bx + inset;
          const y = by + inset;
          const w = bw - inset * 2;
          const h = bh - inset * 2;
          const rad = Math.max(1, cr - inset * 0.5);
          ctx.beginPath();
          ctx.moveTo(x + rad, y);
          ctx.lineTo(x + w - rad, y);
          ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
          ctx.lineTo(x + w, y + h - rad);
          ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
          ctx.lineTo(x + rad, y + h);
          ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
          ctx.lineTo(x, y + rad);
          ctx.quadraticCurveTo(x, y, x + rad, y);
          ctx.closePath();
        };

        // Authentic mix of blue-grey Himalayan granite, charcoal basalt & warm buff river stone
        const palette = wSeed;
        let rr = 128;
        let gg = 124;
        let bb = 118;
        if (palette < 0.34) {
          rr = 118 + wSeed2 * 24;
          gg = 119 + wSeed2 * 24;
          bb = 121 + wSeed2 * 22;
        } else if (palette < 0.68) {
          rr = 148 + wSeed2 * 26;
          gg = 136 + wSeed2 * 22;
          bb = 116 + wSeed2 * 18;
        } else if (palette < 0.88) {
          rr = 104 + wSeed2 * 20;
          gg = 102 + wSeed2 * 18;
          bb = 100 + wSeed2 * 18;
        } else {
          rr = 158 + wSeed2 * 20;
          gg = 148 + wSeed2 * 18;
          bb = 132 + wSeed2 * 16;
        }

        // Color dome gradient per sett for crisp chiseled pillow relief
        const g = colCtx.createRadialGradient(
          bx + bw * 0.45,
          by + bh * 0.42,
          bw * 0.08,
          bx + bw * 0.5,
          by + bh * 0.5,
          bw * 0.72,
        );
        g.addColorStop(0, `rgb(${Math.min(255, rr + 14) | 0},${Math.min(255, gg + 13) | 0},${Math.min(255, bb + 11) | 0})`);
        g.addColorStop(0.75, `rgb(${rr | 0},${gg | 0},${bb | 0})`);
        g.addColorStop(1, `rgb(${Math.max(0, rr - 24) | 0},${Math.max(0, gg - 24) | 0},${Math.max(0, bb - 22) | 0})`);
        drawStonePath(colCtx, 0);
        colCtx.fillStyle = g;
        colCtx.fill();

        // Subtle stone speckle & occasional corner moss hint
        for (let sp = 0; sp < 14; sp++) {
          const sx = bx + hash(k * 17 + sp, r * 13 + 1) * bw;
          const sy = by + hash(k * 23 + sp, r * 19 + 7) * bh;
          const bright = hash(sp * 7 + r, k * 31) > 0.5 ? 'rgba(255,250,240,0.12)' : 'rgba(28,26,24,0.14)';
          colCtx.fillStyle = bright;
          colCtx.fillRect(sx, sy, 2.2, 2.2);
        }
        if (wSeed > 0.82 && wSeed2 > 0.55) {
          colCtx.fillStyle = 'rgba(72, 96, 56, 0.28)';
          colCtx.fillRect(bx - 1, by + bh - 4, 8, 5);
        }

        // Bump height (beveled raised sett pillow)
        const bg = bmpCtx.createRadialGradient(
          bx + bw * 0.5,
          by + bh * 0.5,
          bw * 0.12,
          bx + bw * 0.5,
          by + bh * 0.5,
          bw * 0.65,
        );
        const topVal = (190 + wSeed2 * 48) | 0;
        bg.addColorStop(0, `rgb(${topVal},${topVal},${topVal})`);
        bg.addColorStop(0.82, `rgb(${(topVal * 0.84) | 0},${(topVal * 0.84) | 0},${(topVal * 0.84) | 0})`);
        bg.addColorStop(1, 'rgb(70,70,70)');
        drawStonePath(bmpCtx, 0.8);
        bmpCtx.fillStyle = bg;
        bmpCtx.fill();

        // Foot-worn slightly smoother stone centers vs matte mortar
        const rv = (158 + wSeed2 * 46) | 0;
        drawStonePath(rghCtx, 1.5);
        rghCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rghCtx.fill();
      }
    }

    const mk = (canvas: HTMLCanvasElement, isColor: boolean) => {
      const t = new THREE.CanvasTexture(canvas);
      t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 8;
      t.needsUpdate = true;
      return t;
    };
    return {
      map: mk(colC, true),
      bump: mk(bmpC, false),
      rough: mk(rghC, false),
    };
  };
  let _cachedPlazaCobbles: ReturnType<typeof buildPlazaCobbleSet> | null = null;
  const getPlazaCobbles = () => {
    if (!_cachedPlazaCobbles) _cachedPlazaCobbles = buildPlazaCobbleSet();
    return _cachedPlazaCobbles;
  };
  const plazaCobbleMap = getCachedTexture('jhulunge-plaza-cobble-map-v4', () => getPlazaCobbles().map);
  const plazaCobbleBump = getCachedTexture('jhulunge-plaza-cobble-bump-v4', () => getPlazaCobbles().bump);
  const plazaCobbleRough = getCachedTexture('jhulunge-plaza-cobble-rough-v4', () => getPlazaCobbles().rough);

  // Authentic weathered ochre sandstone tactile warning paver strip (truncated domes)
  const tactileOchreMap = getCachedTexture('jhulunge-tactile-ochre-map-v1', () => {
    const [c, ctx] = makeHeadlessSafeCanvas(256, 256);
    ctx.fillStyle = '#c49d56';
    ctx.fillRect(0, 0, 256, 256);
    // Tile joint line
    ctx.strokeStyle = 'rgba(72, 54, 28, 0.45)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 252, 252);
    // 6x6 truncated dome grid
    for (let ry = 0; ry < 6; ry++) {
      for (let rx = 0; rx < 6; rx++) {
        const cx = 24 + rx * 41.6;
        const cy = 24 + ry * 41.6;
        const g = ctx.createRadialGradient(cx - 3, cy - 3, 2, cx, cy, 13);
        g.addColorStop(0, '#dfc07c');
        g.addColorStop(0.7, '#bd944b');
        g.addColorStop(1, '#7f5f2b');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, 11.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  const tactileOchreBump = getCachedTexture('jhulunge-tactile-ochre-bump-v1', () => {
    const [c, ctx] = makeHeadlessSafeCanvas(256, 256);
    ctx.fillStyle = '#606060';
    ctx.fillRect(0, 0, 256, 256);
    for (let ry = 0; ry < 6; ry++) {
      for (let rx = 0; rx < 6; rx++) {
        const cx = 24 + rx * 41.6;
        const cy = 24 + ry * 41.6;
        const g = ctx.createRadialGradient(cx, cy, 3, cx, cy, 13);
        g.addColorStop(0, '#f8f8f8');
        g.addColorStop(0.72, '#d8d8d8');
        g.addColorStop(1, '#585858');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, 12, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.NoColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.needsUpdate = true;
    return t;
  });

  // Galvanized steel diamond checker-plate texture for armored bridge expansion-joint threshold
  const checkerSteelBump = getCachedTexture('jhulunge-checker-steel-bump-v1', () => {
    const [c, ctx] = makeHeadlessSafeCanvas(256, 256);
    ctx.fillStyle = '#686868';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#ececec';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    const step = 32;
    for (let y = 0; y < 256; y += step) {
      for (let x = 0; x < 256; x += step) {
        const cx = x + step * 0.5;
        const cy = y + step * 0.5;
        const ang = ((x / step + y / step) % 2 === 0 ? 1 : -1) * (Math.PI / 4);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(-7, 0);
        ctx.lineTo(7, 0);
        ctx.stroke();
        ctx.restore();
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.NoColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });

  // Engraved bronze cable-anchor load plaque texture
  const anchorPlaqueMat = getCachedMaterial(textures, 'jhulunge-anchor-plaque-mat-v1', () => {
    const tex = getCachedTexture('jhulunge-anchor-plaque-tex-v1', () => {
      const [c, ctx] = makeHeadlessSafeCanvas(256, 128);
      const bg = ctx.createLinearGradient(0, 0, 0, 128);
      bg.addColorStop(0, '#4d3a20');
      bg.addColorStop(0.5, '#6b502b');
      bg.addColorStop(1, '#3b2c17');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 256, 128);
      ctx.strokeStyle = '#d4a64a';
      ctx.lineWidth = 5;
      ctx.strokeRect(8, 8, 240, 112);
      ctx.fillStyle = '#e8c46f';
      for (const [rx, ry] of [
        [20, 20],
        [236, 20],
        [20, 108],
        [236, 108],
      ]) {
        ctx.beginPath();
        ctx.arc(rx, ry, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f2d994';
      ctx.font = 'bold 24px Georgia, serif';
      ctx.fillText('ANCHOR • 45T', 128, 56);
      ctx.fillStyle = '#d9bf7f';
      ctx.font = '600 15px monospace';
      ctx.fillText('6x19 IWRC • NEPAL', 128, 86);
      ctx.textAlign = 'left';
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
      return t;
    });
    return new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.36,
      metalness: 0.72,
    });
  });

  // Helical 6x19 IWRC galvanized wire-rope texture & bump (eliminates chrome plastic glare)
  const wireRopeMap = getCachedTexture('jhulunge-wire-rope-map-v2', () => {
    const [c, ctx] = makeHeadlessSafeCanvas(256, 256);
    ctx.fillStyle = '#7e8893';
    ctx.fillRect(0, 0, 256, 256);
    const strandCount = 6;
    for (let k = -strandCount; k <= strandCount * 2; k++) {
      const x0 = (k / strandCount) * 256;
      const grad = ctx.createLinearGradient(x0, 0, x0 + 36, 0);
      grad.addColorStop(0.0, '#3e464f');
      grad.addColorStop(0.28, '#95a0ac');
      grad.addColorStop(0.54, '#bac4cf');
      grad.addColorStop(0.82, '#69737e');
      grad.addColorStop(1.0, '#3a424a');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 30;
      ctx.beginPath();
      ctx.moveTo(x0, 0);
      ctx.lineTo(x0 + 256, 256);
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

  const wireRopeBump = getCachedTexture('jhulunge-wire-rope-bump-v2', () => {
    const [c, ctx] = makeHeadlessSafeCanvas(256, 256);
    ctx.fillStyle = '#404040';
    ctx.fillRect(0, 0, 256, 256);
    const strandCount = 6;
    for (let k = -strandCount; k <= strandCount * 2; k++) {
      const x0 = (k / strandCount) * 256;
      const grad = ctx.createLinearGradient(x0, 0, x0 + 34, 0);
      grad.addColorStop(0.0, '#181818');
      grad.addColorStop(0.5, '#f0f0f0');
      grad.addColorStop(1.0, '#181818');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 28;
      ctx.beginPath();
      ctx.moveTo(x0, 0);
      ctx.lineTo(x0 + 256, 256);
      ctx.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.NoColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  });

  // Engraved Nepali Jhulunge Pul Heritage Crest Plaque texture
  const bridgeCrestMat = getCachedMaterial(textures, 'jhulunge-crest-plaque-mat-v2', () => {
    const tex = getCachedTexture('jhulunge-crest-plaque-tex-v2', () => {
      const [c, ctx] = makeHeadlessSafeCanvas(512, 192);
      const bg = ctx.createLinearGradient(0, 0, 0, 192);
      bg.addColorStop(0, '#18212b');
      bg.addColorStop(0.5, '#222d3a');
      bg.addColorStop(1, '#121922');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 192);

      ctx.strokeStyle = '#d4a64a';
      ctx.lineWidth = 8;
      ctx.strokeRect(10, 10, 492, 172);
      ctx.strokeStyle = 'rgba(212, 166, 74, 0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(22, 22, 468, 148);

      for (const [rx, ry] of [
        [34, 34],
        [478, 34],
        [34, 158],
        [478, 158],
      ]) {
        ctx.fillStyle = '#e5be6b';
        ctx.beginPath();
        ctx.arc(rx, ry, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = '#edd086';
      ctx.font = 'bold 34px Georgia, serif';
      ctx.fillText('JHULUNGE PUL', 256, 78);

      ctx.strokeStyle = 'rgba(212, 166, 74, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(94, 100);
      ctx.lineTo(418, 100);
      ctx.stroke();

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 19px Georgia, serif';
      ctx.fillText('HIMALAYAN SUSPENSION BRIDGE', 256, 136);
      ctx.textAlign = 'left';

      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
      return t;
    });
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffe4b3,
      emissiveIntensity: 0.22,
      roughness: 0.34,
      metalness: 0.38,
    });
  });

  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.cobbleMap,
    normalMap: textures.cobbleNormal,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: textures.cobbleRough,
    aoMap: textures.cobbleAo,
    aoMapIntensity: 0.90,
    color: 0xc2bcb2,
    roughness: 0.94,
    metalness: 0.04,
  });
  const graniteMat = new THREE.MeshStandardMaterial({
    map: graniteMap,
    bumpMap: graniteBump,
    bumpScale: 0.026,
    roughnessMap: graniteRough,
    color: 0xbfc5cb,
    roughness: 0.88,
    metalness: 0.05,
  });
  const graniteWarmMat = new THREE.MeshStandardMaterial({
    map: graniteMap,
    bumpMap: graniteBump,
    bumpScale: 0.026,
    roughnessMap: graniteRough,
    color: 0xc2beb6,
    roughness: 0.89,
    metalness: 0.05,
  });
  const graniteDarkMat = new THREE.MeshStandardMaterial({
    map: graniteMap,
    bumpMap: graniteBump,
    bumpScale: 0.030,
    roughnessMap: graniteRough,
    color: 0x8d939a,
    roughness: 0.92,
    metalness: 0.04,
  });
  const plazaCobbleMat = new THREE.MeshStandardMaterial({
    map: plazaCobbleMap,
    bumpMap: plazaCobbleBump,
    bumpScale: 0.042,
    roughnessMap: plazaCobbleRough,
    color: 0xd0cac2,
    roughness: 0.86,
    metalness: 0.04,
  });
  const tactileMat = new THREE.MeshStandardMaterial({
    map: tactileOchreMap,
    bumpMap: tactileOchreBump,
    bumpScale: 0.032,
    color: 0xd8c394,
    roughness: 0.86,
    metalness: 0.02,
  });
  const checkerSteelMat = new THREE.MeshStandardMaterial({
    color: 0x45505c,
    bumpMap: checkerSteelBump,
    bumpScale: 0.024,
    roughness: 0.38,
    metalness: 0.84,
  });
  const antiSlipMat = new THREE.MeshStandardMaterial({
    color: 0x3b362e,
    roughness: 0.92,
    metalness: 0.12,
  });
  const gunmetalBoltMat = new THREE.MeshStandardMaterial({
    color: 0x393f47,
    roughness: 0.42,
    metalness: 0.86,
  });
  const drainCavityMat = new THREE.MeshStandardMaterial({
    color: 0x0b0e12,
    roughness: 0.98,
    metalness: 0.05,
  });
  const ripRapStoneMat = new THREE.MeshStandardMaterial({
    map: textures.rockMap ?? graniteMap,
    normalMap: textures.rockNormal ?? textures.cobbleNormal,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: textures.rockRough ?? graniteRough,
    color: 0xc5c9ce,
    roughness: 0.90,
    metalness: 0.04,
  });
  const ripRapMossMat = new THREE.MeshStandardMaterial({
    map: textures.rockMap ?? graniteMap,
    normalMap: textures.rockNormal ?? textures.cobbleNormal,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: textures.rockRough ?? graniteRough,
    color: 0xaab49e,
    roughness: 0.93,
    metalness: 0.03,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.woodMap,
    normalMap: textures.woodNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    color: 0xcda172,
    roughness: 0.82,
    metalness: 0.03,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    map: textures.woodMap,
    normalMap: textures.woodNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    color: 0x744d30,
    roughness: 0.86,
    metalness: 0.04,
  });
  const trussSteelMat = new THREE.MeshStandardMaterial({
    color: 0x2f3944,
    roughness: 0.48,
    metalness: 0.74,
  });
  const cableMat = new THREE.MeshStandardMaterial({
    map: wireRopeMap,
    bumpMap: wireRopeBump,
    bumpScale: 0.035,
    color: 0xa2acb6,
    roughness: 0.44,
    metalness: 0.78,
  });
  const wireMeshMat = new THREE.MeshStandardMaterial({
    color: 0x7f8995,
    roughness: 0.40,
    metalness: 0.80,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1d2229,
    roughness: 0.50,
    metalness: 0.80,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    map: textures.agedBronzeMap ?? graniteMap,
    normalMap: textures.agedBronzeNormal ?? textures.cobbleNormal,
    color: 0xd1a03c,
    roughness: 0.28,
    metalness: 0.88,
  });
  const lanternMats: HeritageLanternMaterialSet = {
    wroughtIron: createForgedWroughtIronMaterial(textures),
    brass: brassMat,
    verdigris: new THREE.MeshStandardMaterial({ color: 0x457364, roughness: 0.46, metalness: 0.42 }),
    warmLamp: new THREE.MeshStandardMaterial({
      color: 0xfff3cc,
      emissive: 0xffb949,
      emissiveIntensity: 1.85,
      roughness: 0.16,
    }),
    lanternGlass: createLanternGlassMaterial(textures),
    carvedLimestone: createCarvedSilverLimestoneMaterial(textures),
    slate: ironMat,
    textures,
  };
  const hempCordMat = new THREE.MeshStandardMaterial({
    color: 0x8a7454,
    roughness: 0.94,
    metalness: 0.01,
  });

  const { minX, maxX, centerZ, halfWidth, deckY } = BRIDGE_BOUNDS;
  const span = maxX - minX;
  const archLift = 0.65; // Matches worldLogic.ts groundHeightAt(x, z)
  const deckSurfaceY = (t: number): number =>
    deckY + Math.sin(THREE.MathUtils.clamp(t, 0, 1) * Math.PI) * archLift;
  const deckSlopeAngle = (t: number): number =>
    Math.atan((Math.PI / span) * Math.cos(THREE.MathUtils.clamp(t, 0, 1) * Math.PI) * archLift);

  const markNonCollidable = <T extends THREE.Object3D>(obj: T): T => {
    obj.userData.nonCollidable = true;
    return obj;
  };

  const addStrutBetween = (
    a: THREE.Vector3,
    b: THREE.Vector3,
    radius: number,
    mat: THREE.Material,
    radialSegs = 6,
    castShadow = false,
    nonCollidable = true,
  ): THREE.Mesh => {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const geo = new THREE.CylinderGeometry(radius, radius, Math.max(0.01, len), radialSegs);
    if (mat === cableMat) {
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, uv.getX(i) * 2.0, uv.getY(i) * Math.max(1, len * 6.5));
      }
      uv.needsUpdate = true;
    }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.addVectors(a, b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    mesh.castShadow = castShadow;
    mesh.receiveShadow = castShadow;
    if (nonCollidable) mesh.userData.nonCollidable = true;
    bridge.add(mesh);
    return mesh;
  };

  const makeCableTubeGeo = (curve: THREE.CatmullRomCurve3, segs: number, radius: number, radSegs = 8): THREE.TubeGeometry => {
    const geo = new THREE.TubeGeometry(curve, segs, radius, radSegs, false);
    const len = curve.getLength();
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * Math.max(2, len * 7.2), uv.getY(i) * 2.5);
    }
    uv.needsUpdate = true;
    return geo;
  };

  // Shared Lathe geometry for Nepali Kalash tower finials, hanging Ghanti temple bells, & bollard caps
  const kalashGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.16, 0.0),
      new THREE.Vector2(0.135, 0.045),
      new THREE.Vector2(0.185, 0.115),
      new THREE.Vector2(0.165, 0.205),
      new THREE.Vector2(0.078, 0.275),
      new THREE.Vector2(0.112, 0.315),
      new THREE.Vector2(0.048, 0.405),
      new THREE.Vector2(0.014, 0.50),
      new THREE.Vector2(0.0, 0.54),
    ],
    18,
  );
  const bellGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, 0.25),
      new THREE.Vector2(0.032, 0.25),
      new THREE.Vector2(0.058, 0.21),
      new THREE.Vector2(0.072, 0.12),
      new THREE.Vector2(0.088, 0.06),
      new THREE.Vector2(0.126, 0.015),
      new THREE.Vector2(0.132, 0.0),
      new THREE.Vector2(0.106, 0.0),
      new THREE.Vector2(0.068, 0.065),
      new THREE.Vector2(0.0, 0.16),
    ],
    18,
  );
  const bollardCapGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.27, 0.0),
      new THREE.Vector2(0.28, 0.045),
      new THREE.Vector2(0.23, 0.095),
      new THREE.Vector2(0.19, 0.135),
      new THREE.Vector2(0.11, 0.185),
      new THREE.Vector2(0.0, 0.205),
    ],
    8,
  );

  // Sculpted beveled Sal-timber plank geometry (44 planks across bridge span)
  const plankCount = 44;
  const plankWidth = span / plankCount - 0.026;
  const halfPw = plankWidth * 0.5;
  const plankShape = new THREE.Shape();
  plankShape.moveTo(-halfPw, -0.038);
  plankShape.lineTo(halfPw, -0.038);
  plankShape.lineTo(halfPw, 0.024);
  plankShape.lineTo(halfPw - 0.014, 0.038);
  plankShape.lineTo(-halfPw + 0.014, 0.038);
  plankShape.lineTo(-halfPw, 0.024);
  plankShape.closePath();
  const plankGeo = new THREE.ExtrudeGeometry(plankShape, {
    depth: 5.78,
    bevelEnabled: false,
    steps: 1,
  });
  plankGeo.translate(0, 0, -5.78 * 0.5);

  const pylonOffsetZ = 3.05; // Leaves |z - centerZ| < 2.8m clear for pedestrians
  const towerHeightAboveDeck = 3.95;
  const saddleY = deckY + towerHeightAboveDeck;
  const anchorPullOutDist = 3.35;

  // 1. World-UV Stone Masonry Abutments, Stepped Wing Walls, Rip-Rap Armor,
  //    Engineered Cable Anchor Blocks, Octagonal Granite Bollards + Heritage Glass Lanterns,
  //    and Flanged Riveted Lattice Steel Portal Towers
  for (const isWest of [true, false]) {
    const bankSign = isWest ? -1 : 1;
    const towerX = isWest ? minX : maxX;
    const abutmentX = towerX + bankSign * 0.72;
    const anchorX = towerX + bankSign * anchorPullOutDist;

    // 1a. Coursed river-stone masonry abutment pier (deep concrete/stone footing below riverbed)
    const pier = new THREE.Mesh(
      makeWorldBoxGeo(1.48, 2.65, halfWidth * 2 + 1.56, 1.15),
      stoneMat,
    );
    pier.position.set(abutmentX, deckY - 1.37, centerZ);
    pier.castShadow = true;
    pier.receiveShadow = true;
    bridge.add(pier);

    // Sub-waterline stepped concrete/granite scour apron plinth
    const pierFooting = new THREE.Mesh(
      makeWorldBoxGeo(1.80, 0.48, halfWidth * 2 + 1.94, 1.25),
      graniteDarkMat,
    );
    pierFooting.position.set(abutmentX, deckY - 2.42, centerZ);
    pierFooting.receiveShadow = true;
    markNonCollidable(pierFooting);
    bridge.add(pierFooting);

    // Dressed granite beveled coping ledge crowning abutment pier
    const pierCap = new THREE.Mesh(
      makeWorldBoxGeo(1.62, 0.16, halfWidth * 2 + 1.72, 1.3),
      graniteMat,
    );
    pierCap.position.set(abutmentX, deckY - 0.06, centerZ);
    pierCap.castShadow = true;
    pierCap.receiveShadow = true;
    bridge.add(pierCap);

    // 3 Cast-iron abutment drainage weep-hole pipes protruding cleanly above waterline
    for (const wzOff of [-1.85, 0, 1.85]) {
      const weep = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.24, 10), ironMat);
      weep.rotation.z = Math.PI / 2;
      weep.position.set(towerX - bankSign * 0.03, deckY - 0.92, centerZ + wzOff);
      const weepCollar = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.012, 6, 12), graniteDarkMat);
      weepCollar.rotation.y = Math.PI / 2;
      weepCollar.position.set(towerX - bankSign * 0.01, deckY - 0.92, centerZ + wzOff);
      markNonCollidable(weep);
      markNonCollidable(weepCollar);
      bridge.add(weep, weepCollar);
    }

    // Flush interlocking dressed granite corner quoins & mathematically watertight splayed retaining wing walls
    for (const side of [-1, 1]) {
      for (let q = 0; q < 5; q++) {
        const longQuoin = q % 2 === 0;
        const quoin = new THREE.Mesh(
          makeWorldBoxGeo(longQuoin ? 0.34 : 0.22, 0.25, longQuoin ? 0.28 : 0.38, 1.1),
          graniteMat,
        );
        quoin.position.set(
          towerX + bankSign * (longQuoin ? 0.12 : 0.06),
          deckY - 0.27 - q * 0.30,
          centerZ + side * (halfWidth + 0.64),
        );
        quoin.castShadow = true;
        quoin.receiveShadow = true;
        markNonCollidable(quoin);
        bridge.add(quoin);
      }

      // Massive abutment shoulder pilaster bridging pier into splayed wing wall (zero gap)
      const shoulderZ = centerZ + side * (halfWidth + 0.68);
      const shoulderX = towerX + bankSign * 0.90;
      const wingShoulder = new THREE.Mesh(
        makeWorldBoxGeo(1.06, 2.35, 0.78, 1.15),
        stoneMat,
      );
      wingShoulder.position.set(shoulderX, deckY - 1.06, shoulderZ);
      wingShoulder.castShadow = true;
      wingShoulder.receiveShadow = true;
      bridge.add(wingShoulder);

      const wingShoulderPlinth = new THREE.Mesh(
        makeWorldBoxGeo(1.16, 0.44, 0.88, 1.2),
        graniteDarkMat,
      );
      wingShoulderPlinth.position.set(shoulderX, deckY - 2.04, shoulderZ);
      const wingShoulderCornice = new THREE.Mesh(
        makeWorldBoxGeo(1.12, 0.06, 0.84, 1.2),
        graniteDarkMat,
      );
      wingShoulderCornice.position.set(shoulderX, deckY + 0.055, shoulderZ);
      const wingShoulderCap = new THREE.Mesh(
        makeWorldBoxGeo(1.20, 0.13, 0.92, 1.25),
        graniteMat,
      );
      wingShoulderCap.position.set(shoulderX, deckY + 0.145, shoulderZ);
      wingShoulderCap.castShadow = true;
      wingShoulderCap.receiveShadow = true;
      markNonCollidable(wingShoulderPlinth);
      markNonCollidable(wingShoulderCornice);
      markNonCollidable(wingShoulderCap);
      bridge.add(wingShoulderPlinth, wingShoulderCornice, wingShoulderCap);

      // True polyline splayed retaining wing wall: EXACT Three.js rotation.y = -atan2(dz, dx)
      // so every segment overlaps cleanly into its corner pilaster with ZERO gaps or twisted blocks!
      const p0 = new THREE.Vector2(shoulderX, shoulderZ);
      const p1 = new THREE.Vector2(towerX + bankSign * 2.55, centerZ + side * 4.30);
      const p2 = new THREE.Vector2(towerX + bankSign * 4.35, centerZ + side * 5.06);
      const wingPts = [p0, p1, p2];

      for (let tier = 0; tier < 2; tier++) {
        const a = wingPts[tier];
        const b = wingPts[tier + 1];
        const dx = b.x - a.x;
        const dz = b.y - a.y;
        const rawLen = Math.hypot(dx, dz);
        const segLen = rawLen + 0.26; // real mortared overlap into junction pilasters
        const wingAngle = -Math.atan2(dz, dx); // exact Three.js right-handed alignment!
        const wx = (a.x + b.x) * 0.5;
        const wz = (a.y + b.y) * 0.5;
        const topOffset = tier === 0 ? 0.08 : -0.14;
        const groundMid = groundHeightAt(wx, wz, { includeBridges: false });
        const botY = Math.min(groundMid - 0.72, deckY - 2.15);
        const wallTopY = deckY + topOffset;
        const segH = Math.max(1.2, wallTopY - botY);

        // Stepped battered foundation toe skirt seated solidly below bank terrain
        const toeSkirt = new THREE.Mesh(
          makeWorldBoxGeo(segLen + 0.08, 0.42, 0.74, 1.2),
          graniteDarkMat,
        );
        toeSkirt.position.set(wx, botY + 0.45, wz);
        toeSkirt.rotation.y = wingAngle;
        toeSkirt.receiveShadow = true;
        markNonCollidable(toeSkirt);
        bridge.add(toeSkirt);

        // Coursed river-stone masonry wall body
        const wingWall = new THREE.Mesh(
          makeWorldBoxGeo(segLen, segH, 0.58, 1.1),
          stoneMat,
        );
        wingWall.position.set(wx, botY + segH * 0.5, wz);
        wingWall.rotation.y = wingAngle;
        wingWall.castShadow = true;
        wingWall.receiveShadow = true;
        bridge.add(wingWall);

        // Recessed shadow-reveal under-cornice + dressed granite stringcourse belt
        const belt = new THREE.Mesh(
          makeWorldBoxGeo(segLen + 0.04, 0.10, 0.64, 1.15),
          graniteDarkMat,
        );
        belt.position.set(wx, wallTopY - 0.42, wz);
        belt.rotation.y = wingAngle;
        belt.castShadow = true;
        belt.receiveShadow = true;
        const underCornice = new THREE.Mesh(
          makeWorldBoxGeo(segLen + 0.06, 0.055, 0.65, 1.2),
          graniteDarkMat,
        );
        underCornice.position.set(wx, wallTopY - 0.03, wz);
        underCornice.rotation.y = wingAngle;
        markNonCollidable(belt);
        markNonCollidable(underCornice);
        bridge.add(belt, underCornice);

        // Segmented dressed granite coping stones with crisp mortar shadow reveals
        const capCount = 3;
        const capSubLen = (segLen - 0.06) / capCount - 0.024;
        const ux = Math.cos(-wingAngle);
        const uz = Math.sin(-wingAngle);
        for (let sc = 0; sc < capCount; sc++) {
          const localOff = ((sc + 0.5) / capCount - 0.5) * (segLen - 0.06);
          const capSlab = new THREE.Mesh(
            makeWorldBoxGeo(capSubLen, 0.115, 0.72, 1.25),
            graniteMat,
          );
          capSlab.position.set(
            wx + ux * localOff,
            wallTopY + 0.052,
            wz + uz * localOff,
          );
          capSlab.rotation.y = wingAngle;
          capSlab.castShadow = true;
          capSlab.receiveShadow = true;
          bridge.add(capSlab);
        }

        // Cast-iron wall weep pipe & forged iron star tie-rod plate on outer bank face
        const perpX = -uz * side * bankSign;
        const perpZ = ux * side * bankSign;
        const tiePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.028, 6), ironMat);
        tiePlate.rotation.x = Math.PI / 2;
        tiePlate.rotation.z = -wingAngle;
        tiePlate.position.set(wx + perpX * 0.30, wallTopY - 0.24, wz + perpZ * 0.30);
        const tieNut = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.055, 6), gunmetalBoltMat);
        tieNut.rotation.x = Math.PI / 2;
        tieNut.rotation.z = -wingAngle;
        tieNut.position.set(wx + perpX * 0.315, wallTopY - 0.24, wz + perpZ * 0.315);
        markNonCollidable(tiePlate);
        markNonCollidable(tieNut);
        bridge.add(tiePlate, tieNut);

        // Stepped stone corner junction pilaster at p1 linking tier 0 -> tier 1 cleanly
        if (tier === 0) {
          const jGround = groundHeightAt(b.x, b.y, { includeBridges: false });
          const jBot = Math.min(jGround - 0.65, deckY - 2.1);
          const jTop = wallTopY + 0.14;
          const jPilaster = new THREE.Mesh(
            makeWorldBoxGeo(0.76, jTop - jBot, 0.76, 1.15),
            stoneMat,
          );
          jPilaster.position.set(b.x, jBot + (jTop - jBot) * 0.5, b.y);
          jPilaster.rotation.y = wingAngle * 0.5;
          jPilaster.castShadow = true;
          jPilaster.receiveShadow = true;
          const jCap = new THREE.Mesh(makeWorldBoxGeo(0.86, 0.13, 0.86, 1.25), graniteMat);
          jCap.position.set(b.x, jTop + 0.06, b.y);
          jCap.rotation.y = wingAngle * 0.5;
          jCap.castShadow = true;
          jCap.receiveShadow = true;
          bridge.add(jPilaster, jCap);
        }

        // Terminal chamfered newel pier with hipped granite cap & bronze finial pin at p2
        if (tier === 1) {
          const eGround = groundHeightAt(b.x, b.y, { includeBridges: false });
          const eBot = Math.min(eGround - 0.65, deckY - 1.9);
          const eTop = wallTopY + 0.18;
          const endShaft = new THREE.Mesh(
            makeWorldBoxGeo(0.68, eTop - eBot, 0.74, 1.15),
            stoneMat,
          );
          endShaft.position.set(b.x, eBot + (eTop - eBot) * 0.5, b.y);
          endShaft.rotation.y = wingAngle;
          endShaft.castShadow = true;
          endShaft.receiveShadow = true;
          const endCapPlinth = new THREE.Mesh(makeWorldBoxGeo(0.78, 0.11, 0.84, 1.2), graniteMat);
          endCapPlinth.position.set(b.x, eTop + 0.05, b.y);
          endCapPlinth.rotation.y = wingAngle;
          endCapPlinth.castShadow = true;
          const endHip = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.16, 4), graniteMat);
          endHip.position.set(b.x, eTop + 0.185, b.y);
          endHip.rotation.y = wingAngle + Math.PI / 4;
          endHip.castShadow = true;
          const endPin = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), brassMat);
          endPin.position.set(b.x, eTop + 0.285, b.y);
          markNonCollidable(endCapPlinth);
          markNonCollidable(endHip);
          markNonCollidable(endPin);
          bridge.add(endShaft, endCapPlinth, endHip, endPin);
        }
      }

      // Sculpted angular fractured Himalayan river-granite & mossy rip-rap boulders placed
      // strictly OUTSIDE the splayed wing-wall polyline footprint (zero clipping into masonry!)
      const p0Wing = new THREE.Vector2(shoulderX, shoulderZ);
      const p1Wing = new THREE.Vector2(towerX + bankSign * 2.55, centerZ + side * 4.30);
      const p2Wing = new THREE.Vector2(towerX + bankSign * 4.35, centerZ + side * 5.06);
      const wingOuterZAt = (wx: number): number => {
        const span0 = p1Wing.x - p0Wing.x;
        const span1 = p2Wing.x - p1Wing.x;
        if (bankSign > 0 ? wx <= p1Wing.x : wx >= p1Wing.x) {
          const t = THREE.MathUtils.clamp((wx - p0Wing.x) / (span0 || 1), 0, 1);
          return THREE.MathUtils.lerp(p0Wing.y, p1Wing.y, t);
        }
        const t = THREE.MathUtils.clamp((wx - p1Wing.x) / (span1 || 1), 0, 1);
        return THREE.MathUtils.lerp(p1Wing.y, p2Wing.y, t);
      };

      const sedgeMat = new THREE.MeshStandardMaterial({
        color: 0x526a36,
        roughness: 0.88,
        metalness: 0.0,
        side: THREE.DoubleSide,
      });

      for (let bi = 0; bi < 8; bi++) {
        const bRadius = 0.20 + ((bi * 7 + (isWest ? 1 : 3)) % 4) * 0.055;
        const boulderGeo = new THREE.IcosahedronGeometry(bRadius, 2);
        const bp = boulderGeo.attributes.position;
        for (let vi = 0; vi < bp.count; vi++) {
          const vx = bp.getX(vi);
          const vy = bp.getY(vi);
          const vz = bp.getZ(vi);
          // Stratified river-granite fracture planes (crisp mineral facets instead of soft blobs)
          const strata = Math.sin(vy * 14.5 + bi * 1.9) * 0.06;
          const ang =
            0.84 +
            0.16 * Math.sin(vx * 9.4 + bi * 2.1) * Math.cos(vz * 8.6 - bi * 1.4) +
            0.09 * Math.cos(vy * 10.2 + vx * 7.1) +
            strata;
          bp.setXYZ(vi, vx * ang, vy * ang * (vy < 0 ? 0.58 : 0.90), vz * ang);
        }
        boulderGeo.computeVertexNormals();
        const boulder = new THREE.Mesh(
          boulderGeo,
          bi % 2 === 0 ? ripRapStoneMat : ripRapMossMat,
        );
        const bx = towerX + bankSign * (-0.15 + bi * 0.52);
        const wallZ = wingOuterZAt(bx);
        // Wall half-thickness (0.37m) + boulder scaled Z half-width + bank toe margin
        const safeOutOffset = 0.44 + bRadius * 1.12 + (bi % 3) * 0.24;
        const bz = wallZ + side * safeOutOffset;
        const bgY = groundHeightAt(bx, bz, { includeBridges: false });
        boulder.position.set(bx, Math.max(bgY, -0.34) + bRadius * 0.14, bz);
        boulder.scale.set(1.22, 0.66, 1.04);
        boulder.rotation.set(bi * 0.18, (isWest ? 0.45 : 1.85) + bi * 1.18, bi * 0.12);
        boulder.castShadow = true;
        boulder.receiveShadow = true;
        markNonCollidable(boulder);
        bridge.add(boulder);

        // Smaller river-shingle companion cobbles nestled beside each rip-rap boulder
        const cobR = bRadius * 0.42;
        const cobGeo = new THREE.IcosahedronGeometry(cobR, 1);
        const cp = cobGeo.attributes.position;
        for (let vi = 0; vi < cp.count; vi++) {
          const vx = cp.getX(vi);
          const vy = cp.getY(vi);
          const vz = cp.getZ(vi);
          const f = 0.85 + 0.18 * Math.sin(vx * 22 + bi) * Math.cos(vz * 20 - vi);
          cp.setXYZ(vi, vx * f, vy * (vy < 0 ? 0.52 : 0.88) * f, vz * f);
        }
        cobGeo.computeVertexNormals();
        const cob = new THREE.Mesh(cobGeo, bi % 2 === 0 ? ripRapMossMat : ripRapStoneMat);
        const cx = bx + bankSign * (bRadius * 0.72);
        const cz = bz + side * (bRadius * 0.68);
        const cgY = groundHeightAt(cx, cz, { includeBridges: false });
        cob.position.set(cx, Math.max(cgY, -0.34) + cobR * 0.18, cz);
        cob.rotation.set(0.15, bi * 1.9, -0.1);
        cob.castShadow = true;
        cob.receiveShadow = true;
        markNonCollidable(cob);
        bridge.add(cob);

        // Riparian sedge tuft rooted at the outer edge of alternating boulders
        if (bi % 2 === 1) {
          const sx = bx - bankSign * (bRadius * 0.55);
          const sz = bz + side * (bRadius * 0.78);
          const sgY = groundHeightAt(sx, sz, { includeBridges: false });
          if (sgY > -0.15) {
            const clump = new THREE.Group();
            clump.position.set(sx, sgY - 0.02, sz);
            for (let bl = 0; bl < 5; bl++) {
              const ba = (bl / 5) * Math.PI * 2 + bi * 0.6;
              const blade = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.24 + (bl % 2) * 0.08, 3), sedgeMat);
              blade.position.set(Math.cos(ba) * 0.04, 0.10, Math.sin(ba) * 0.04);
              blade.rotation.set(Math.sin(ba) * 0.28, ba, -Math.cos(ba) * 0.28);
              markNonCollidable(blade);
              clump.add(blade);
            }
            bridge.add(clump);
          }
        }
      }
    }

    // 1b. Dressed Granite Approach Threshold Apron + Fan Cobblestone Plaza + Brass Medallion + Expansion Finger Plate
    const thresholdSlab = new THREE.Mesh(
      makeWorldBoxGeo(2.08, 1.35, 5.96, 1.4),
      graniteDarkMat,
    );
    thresholdSlab.position.set(towerX + bankSign * 0.92, deckY - 0.665, centerZ);
    thresholdSlab.receiveShadow = true;
    thresholdSlab.castShadow = true;
    bridge.add(thresholdSlab);

    // Dressed granite border curb framing the cobblestone plaza landing on all sides
    const topApronCap = new THREE.Mesh(
      makeWorldBoxGeo(1.94, 0.08, 5.66, 1.25),
      graniteMat,
    );
    topApronCap.position.set(towerX + bankSign * 0.92, deckY - 0.025, centerZ);
    topApronCap.receiveShadow = true;
    markNonCollidable(topApronCap);
    bridge.add(topApronCap);

    // Seamless basalt & sandstone cobblestone inlay (true 1:1 world-meter UVs on top face f=2,3!)
    const cobbleGeo = new THREE.BoxGeometry(1.66, 0.026, 4.86);
    const cobbleUv = cobbleGeo.attributes.uv;
    const cobbleDims: Array<[number, number]> = [
      [4.86, 0.04], // +X
      [4.86, 0.04], // -X
      [1.66, 4.86], // +Y (top!)
      [1.66, 4.86], // -Y
      [1.66, 0.04], // +Z
      [1.66, 0.04], // -Z
    ];
    for (let f = 0; f < 6; f++) {
      const base = f * 4;
      const [su, sv] = cobbleDims[f];
      for (let k = 0; k < 4; k++) {
        cobbleUv.setXY(base + k, cobbleUv.getX(base + k) * (su * 0.72), cobbleUv.getY(base + k) * (sv * 0.72));
      }
    }
    cobbleUv.needsUpdate = true;
    const thresholdInlay = new THREE.Mesh(cobbleGeo, plazaCobbleMat);
    thresholdInlay.position.set(towerX + bankSign * 0.94, deckY + 0.008, centerZ);
    thresholdInlay.receiveShadow = true;
    markNonCollidable(thresholdInlay);
    bridge.add(thresholdInlay);

    // Flush carved basalt & aged-brass circular compass/lotus entrance medallion centered between lantern bollards
    const medX = towerX + bankSign * 0.98;
    const medOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.016, 24), graniteDarkMat);
    medOuter.position.set(medX, deckY + 0.016, centerZ);
    medOuter.receiveShadow = true;
    const medBrassRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.016, 8, 32), brassMat);
    medBrassRing.rotation.x = Math.PI / 2;
    medBrassRing.position.set(medX, deckY + 0.025, centerZ);
    const medInner = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.018, 24), graniteMat);
    medInner.position.set(medX, deckY + 0.017, centerZ);
    medInner.receiveShadow = true;
    const medCore = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.022, 16), brassMat);
    medCore.position.set(medX, deckY + 0.018, centerZ);
    markNonCollidable(medOuter);
    markNonCollidable(medBrassRing);
    markNonCollidable(medInner);
    markNonCollidable(medCore);
    bridge.add(medOuter, medBrassRing, medInner, medCore);
    for (let ray = 0; ray < 8; ray++) {
      const ang = (ray / 8) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.012, 0.032), brassMat);
      spoke.position.set(medX + Math.cos(ang) * 0.31, deckY + 0.024, centerZ + Math.sin(ang) * 0.31);
      spoke.rotation.y = -ang;
      markNonCollidable(spoke);
      bridge.add(spoke);
    }

    // Twin recessed cast-iron rectangular side drainage grates flanking landing border
    for (const dSide of [-1, 1]) {
      const dgZ = centerZ + dSide * 2.12;
      const dgFrame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.022, 0.62), ironMat);
      dgFrame.position.set(medX, deckY + 0.015, dgZ);
      const dgCavity = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.024, 0.54), drainCavityMat);
      dgCavity.position.set(medX, deckY + 0.016, dgZ);
      markNonCollidable(dgFrame);
      markNonCollidable(dgCavity);
      bridge.add(dgFrame, dgCavity);
      for (let gi = -3; gi <= 3; gi++) {
        const gBar = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.026, 0.022), gunmetalBoltMat);
        gBar.position.set(medX, deckY + 0.017, dgZ + gi * 0.072);
        markNonCollidable(gBar);
        bridge.add(gBar);
      }
    }

    // Armored galvanized steel checker-plate expansion-joint finger plate sealing stone-to-wood deck seam
    const expBase = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.026, 5.74), checkerSteelMat);
    expBase.position.set(towerX - bankSign * 0.02, deckY + 0.012, centerZ);
    expBase.receiveShadow = true;
    expBase.castShadow = true;
    const expSeam = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.030, 5.72), ironMat);
    expSeam.position.set(towerX, deckY + 0.013, centerZ);
    markNonCollidable(expBase);
    markNonCollidable(expSeam);
    bridge.add(expBase, expSeam);

    for (let bz = -2.55; bz <= 2.56; bz += 0.51) {
      for (const bxOff of [-0.11, 0.11]) {
        const expBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.016, 6), gunmetalBoltMat);
        expBolt.position.set(towerX + bxOff, deckY + 0.028, centerZ + bz);
        markNonCollidable(expBolt);
        bridge.add(expBolt);
      }
    }
    // Tapered steel wheel-guard transition boots connecting stone borders cleanly to timber toe-boards
    for (const side of [-1, 1]) {
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.16), trussSteelMat);
      boot.position.set(towerX + bankSign * 0.12, deckY + 0.052, centerZ + side * 2.74);
      boot.castShadow = true;
      markNonCollidable(boot);
      bridge.add(boot);
    }

    const reflectorAmberMat = new THREE.MeshStandardMaterial({
      color: 0xf4b338,
      emissive: 0x8a5600,
      emissiveIntensity: 0.45,
      roughness: 0.22,
      metalness: 0.25,
    });
    const neopreneSealMat = new THREE.MeshStandardMaterial({
      color: 0x16181b,
      roughness: 0.94,
      metalness: 0.05,
    });

    if (isWest) {
      // Exact flush layout from x = 18.90 (road termination plane) to x = 20.68 (cobblestone plaza edge):
      // [18.90..19.06] cast-iron trench drain | [19.06..19.28] ochre tactile pavers | [19.28..20.68] 4 steps
      const headerY = deckY - 0.28; // 0.77 — exact match with BRIDGE_WEST_LANDING_Y
      const headerCore = new THREE.Mesh(
        makeWorldBoxGeo(0.42, 1.15, 5.14, 1.25),
        graniteDarkMat,
      );
      headerCore.position.set(minX - 3.41, headerY - 0.575, centerZ);
      headerCore.receiveShadow = true;
      bridge.add(headerCore);

      // Flush granite kerb transition edge right at x = 18.90 sealing the asphalt joint cleanly
      const hBlocks = 8;
      const hBlockW = 5.04 / hBlocks;
      for (let hb = 0; hb < hBlocks; hb++) {
        const hz = centerZ - 2.52 + (hb + 0.5) * hBlockW;
        const hSlab = new THREE.Mesh(
          makeWorldBoxGeo(0.06, 0.04, hBlockW - 0.014, 1.15),
          hb % 2 === 0 ? graniteMat : graniteWarmMat,
        );
        hSlab.position.set(minX - 3.59, headerY - 0.018, hz);
        hSlab.receiveShadow = true;
        markNonCollidable(hSlab);
        bridge.add(hSlab);
      }

      // Full-width slotted cast-iron stormwater trench drain (x = 18.92 .. 19.08)
      const drainX = minX - 3.50;
      const drainFrame = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.028, 4.92), ironMat);
      drainFrame.position.set(drainX, headerY - 0.010, centerZ);
      const drainCavity = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.030, 4.82), drainCavityMat);
      drainCavity.position.set(drainX, headerY - 0.008, centerZ);
      markNonCollidable(drainFrame);
      markNonCollidable(drainCavity);
      bridge.add(drainFrame, drainCavity);
      for (let ti = 0; ti < 36; ti++) {
        const tz = centerZ - 2.34 + (ti / 35) * 4.68;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.032), gunmetalBoltMat);
        bar.position.set(drainX, headerY - 0.006, tz);
        markNonCollidable(bar);
        bridge.add(bar);
      }

      // Weathered ochre sandstone tactile warning paver strip (x = 19.06 .. 19.28)
      const tactileGeo = new THREE.BoxGeometry(0.22, 0.026, 4.92);
      const tuv = tactileGeo.attributes.uv;
      for (let f = 0; f < 6; f++) {
        const base = f * 4;
        for (let k = 0; k < 4; k++) {
          tuv.setXY(
            base + k,
            tuv.getX(base + k) * (f >= 2 && f < 4 ? 0.9 : 1),
            tuv.getY(base + k) * (f >= 2 && f < 4 ? 20 : 1),
          );
        }
      }
      tuv.needsUpdate = true;
      const tactileStrip = new THREE.Mesh(tactileGeo, tactileMat);
      tactileStrip.position.set(minX - 3.33, headerY - 0.005, centerZ);
      tactileStrip.receiveShadow = true;
      markNonCollidable(tactileStrip);
      bridge.add(tactileStrip);

      // Deep solid concrete/granite sub-stair core so zero gaps appear from side/rear angles
      const stairCore = new THREE.Mesh(
        makeWorldBoxGeo(1.44, 1.35, 5.14, 1.3),
        graniteDarkMat,
      );
      stairCore.position.set(minX - 2.52, deckY - 0.72, centerZ);
      stairCore.receiveShadow = true;
      stairCore.castShadow = true;
      bridge.add(stairCore);

      // Grand 4-Riser Chiseled Himalayan Granite Staircase (x = 19.28 .. 20.68, clear width 5.04m)
      const stepCount = 4;
      const stepRun = 0.35;
      const stepRise = 0.070;
      const stairWidth = 5.04;
      const blockCount = 8;
      const blockLen = stairWidth / blockCount;

      for (let st = 0; st < stepCount; st++) {
        const sx = minX - 1.995 - st * stepRun; // st=0: 20.33..20.68 ... st=3: 19.28..19.63
        const topY = deckY - st * stepRise;
        // Split-face recessed stone riser block
        const riser = new THREE.Mesh(
          makeWorldBoxGeo(stepRun - 0.025, stepRise + 0.06, stairWidth - 0.02, 1.1),
          graniteDarkMat,
        );
        riser.position.set(sx + 0.012, topY - (stepRise + 0.06) * 0.5 - 0.022, centerZ);
        riser.receiveShadow = true;
        riser.castShadow = true;
        bridge.add(riser);

        // 8 individual bullnose dressed granite tread slabs with mortar reveals & subtle warm/cool variance
        for (let bi = 0; bi < blockCount; bi++) {
          const bz = centerZ - stairWidth * 0.5 + (bi + 0.5) * blockLen;
          const tread = new THREE.Mesh(
            makeWorldBoxGeo(stepRun + 0.032, 0.048, blockLen - 0.014, 1.25),
            (st * 3 + bi) % 2 === 0 ? graniteMat : graniteWarmMat,
          );
          tread.position.set(sx - 0.010, topY - 0.020, bz);
          tread.castShadow = true;
          tread.receiveShadow = true;
          markNonCollidable(tread);
          bridge.add(tread);
        }

        // Twin continuous recessed dark anti-slip carborundum grip strips along nosing edge
        for (const stripOff of [0.050, 0.088]) {
          const strip = new THREE.Mesh(
            new THREE.BoxGeometry(0.016, 0.008, stairWidth - 0.14),
            antiSlipMat,
          );
          strip.position.set(sx - stepRun * 0.5 + stripOff, topY + 0.005, centerZ);
          markNonCollidable(strip);
          bridge.add(strip);
        }
      }

      // Flanking dressed-granite stair cheek-stringers seamlessly tucking inside anchor piers (±2.54)

      // Armored bolted galvanized-steel expansion angle-iron + neoprene seal flush at road seam (x = 18.90)
      const sealStrip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.036, 5.02), neopreneSealMat);
      sealStrip.position.set(minX - 3.605, headerY - 0.008, centerZ);
      markNonCollidable(sealStrip);
      bridge.add(sealStrip);

      const angleIron = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.034, 5.06), checkerSteelMat);
      angleIron.position.set(minX - 3.555, headerY - 0.004, centerZ);
      angleIron.receiveShadow = true;
      markNonCollidable(angleIron);
      bridge.add(angleIron);

      const boltGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.016, 6);
      for (let bi = 0; bi < 16; bi++) {
        const bz = centerZ - 2.38 + (bi / 15) * 4.76;
        const bolt = new THREE.Mesh(boltGeo, gunmetalBoltMat);
        bolt.position.set(minX - 3.555, headerY + 0.016, bz);
        markNonCollidable(bolt);
        bridge.add(bolt);
      }

      for (const side of [-1, 1]) {
        const cheek = new THREE.Mesh(
          makeWorldBoxGeo(1.76, 0.62, 0.22, 1.15),
          stoneMat,
        );
        cheek.position.set(minX - 2.66, deckY - 0.22, centerZ + side * 2.58);
        cheek.castShadow = true;
        cheek.receiveShadow = true;
        const cheekCap = new THREE.Mesh(
          makeWorldBoxGeo(1.82, 0.08, 0.28, 1.25),
          graniteMat,
        );
        cheekCap.position.set(minX - 2.66, deckY + 0.10, centerZ + side * 2.58);
        cheekCap.castShadow = true;
        cheekCap.receiveShadow = true;
        markNonCollidable(cheek);
        markNonCollidable(cheekCap);
        bridge.add(cheek, cheekCap);

        // Dressed-granite flared curb-return wing pier sealing the road-curb to abutment header gap (0.000m crack!)
        const returnBase = new THREE.Mesh(
          makeWorldBoxGeo(0.76, 0.68, 0.56, 1.15),
          stoneMat,
        );
        returnBase.position.set(minX - 3.74, headerY - 0.20, centerZ + side * 2.86);
        returnBase.castShadow = true;
        returnBase.receiveShadow = true;

        const returnCap = new THREE.Mesh(
          makeWorldBoxGeo(0.84, 0.095, 0.64, 1.25),
          graniteMat,
        );
        returnCap.position.set(minX - 3.74, headerY + 0.16, centerZ + side * 2.86);
        returnCap.castShadow = true;
        returnCap.receiveShadow = true;

        // Chamfered granite bullnose curb-return wheel-guard haunch guiding traffic cleanly off the header
        const haunch = new THREE.Mesh(
          new THREE.CylinderGeometry(0.15, 0.21, 0.34, 8),
          graniteWarmMat,
        );
        haunch.position.set(minX - 3.98, headerY + 0.06, centerZ + side * 2.74);
        haunch.rotation.y = Math.PI / 8;
        haunch.castShadow = true;
        haunch.receiveShadow = true;

        const haunchCollar = new THREE.Mesh(
          new THREE.TorusGeometry(0.155, 0.013, 8, 12),
          ironMat,
        );
        haunchCollar.rotation.x = Math.PI / 2;
        haunchCollar.position.set(minX - 3.98, headerY + 0.18, centerZ + side * 2.74);

        const reflButton = new THREE.Mesh(
          new THREE.BoxGeometry(0.036, 0.055, 0.072),
          reflectorAmberMat,
        );
        reflButton.position.set(minX - 4.13, headerY + 0.10, centerZ + side * 2.82);

        // Mortared cobble splash apron filling the shoulder pocket between curb return & deadman anchor masonry
        const apronX = minX - 3.88;
        const apronZ = centerZ + side * 3.50;
        const apronGroundY = groundHeightAt(apronX, apronZ, { includeBridges: false });
        const apronTopY = Math.max(apronGroundY + 0.06, headerY - 0.05);
        const splashApron = new THREE.Mesh(
          makeWorldBoxGeo(1.48, Math.max(0.32, apronTopY - (apronGroundY - 0.24)), 0.86, 1.35),
          plazaCobbleMat,
        );
        splashApron.position.set(apronX, apronTopY - Math.max(0.32, apronTopY - (apronGroundY - 0.24)) * 0.5, apronZ);
        splashApron.receiveShadow = true;

        // Granite edging kerb framing the outer cobble splash apron
        const apronEdge = new THREE.Mesh(
          makeWorldBoxGeo(1.54, 0.22, 0.16, 1.2),
          graniteDarkMat,
        );
        apronEdge.position.set(apronX, apronTopY - 0.05, centerZ + side * 3.97);
        apronEdge.castShadow = true;
        apronEdge.receiveShadow = true;

        markNonCollidable(returnBase);
        markNonCollidable(returnCap);
        markNonCollidable(haunch);
        markNonCollidable(haunchCollar);
        markNonCollidable(reflButton);
        markNonCollidable(splashApron);
        markNonCollidable(apronEdge);
        bridge.add(returnBase, returnCap, haunch, haunchCollar, reflButton, splashApron, apronEdge);
      }
    } else {
      // Exact flush east-end road transition masonry matching west header detail at x = maxX + 1.88 (top deckY + 0.010)
      const headerY = deckY + 0.010;
      const headX = maxX + 1.88;

      // Flush dressed granite threshold header apron edge band sealing the asphalt-to-plaza seam cleanly
      const hBlocks = 8;
      const hBlockW = 5.04 / hBlocks;
      for (let hb = 0; hb < hBlocks; hb++) {
        const hz = centerZ - 2.52 + (hb + 0.5) * hBlockW;
        const hSlab = new THREE.Mesh(
          makeWorldBoxGeo(0.10, 0.042, hBlockW - 0.014, 1.15),
          hb % 2 === 0 ? graniteMat : graniteWarmMat,
        );
        hSlab.position.set(headX + 0.05, headerY - 0.018, hz);
        hSlab.receiveShadow = true;
        markNonCollidable(hSlab);
        bridge.add(hSlab);
      }

      // Neoprene expansion seal strip + bolted galvanized-steel checker-plate angle-iron along east seam
      const sealStrip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.036, 5.04), neopreneSealMat);
      sealStrip.position.set(headX + 0.025, headerY - 0.002, centerZ);
      markNonCollidable(sealStrip);
      bridge.add(sealStrip);

      const angleIron = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.034, 5.06), checkerSteelMat);
      angleIron.position.set(headX - 0.025, headerY + 0.004, centerZ);
      angleIron.receiveShadow = true;
      markNonCollidable(angleIron);
      bridge.add(angleIron);

      const boltGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.016, 6);
      for (let bi = 0; bi < 16; bi++) {
        const bz = centerZ - 2.38 + (bi / 15) * 4.76;
        const bolt = new THREE.Mesh(boltGeo, gunmetalBoltMat);
        bolt.position.set(headX - 0.025, headerY + 0.024, bz);
        markNonCollidable(bolt);
        bridge.add(bolt);
      }

      for (const side of [-1, 1]) {
        // Dressed-granite flared curb-return wing pier sealing east road-curb to abutment threshold gap
        const returnBase = new THREE.Mesh(
          makeWorldBoxGeo(0.76, 0.68, 0.56, 1.15),
          stoneMat,
        );
        returnBase.position.set(headX + 0.16, headerY - 0.20, centerZ + side * 2.86);
        returnBase.castShadow = true;
        returnBase.receiveShadow = true;

        const returnCap = new THREE.Mesh(
          makeWorldBoxGeo(0.84, 0.095, 0.64, 1.25),
          graniteMat,
        );
        returnCap.position.set(headX + 0.16, headerY + 0.16, centerZ + side * 2.86);
        returnCap.castShadow = true;
        returnCap.receiveShadow = true;

        // Chamfered granite bullnose curb-return wheel-guard haunch guiding eastbound traffic cleanly
        const haunch = new THREE.Mesh(
          new THREE.CylinderGeometry(0.15, 0.21, 0.34, 8),
          graniteWarmMat,
        );
        haunch.position.set(headX + 0.40, headerY + 0.06, centerZ + side * 2.74);
        haunch.rotation.y = Math.PI / 8;
        haunch.castShadow = true;
        haunch.receiveShadow = true;

        const haunchCollar = new THREE.Mesh(
          new THREE.TorusGeometry(0.155, 0.013, 8, 12),
          ironMat,
        );
        haunchCollar.rotation.x = Math.PI / 2;
        haunchCollar.position.set(headX + 0.40, headerY + 0.18, centerZ + side * 2.74);

        const reflButton = new THREE.Mesh(
          new THREE.BoxGeometry(0.036, 0.055, 0.072),
          reflectorAmberMat,
        );
        reflButton.position.set(headX + 0.55, headerY + 0.10, centerZ + side * 2.82);

        // Mortared cobble splash apron filling shoulder pocket between curb return & splayed wing wall
        const apronX = headX + 0.30;
        const apronZ = centerZ + side * 3.44;
        const apronGroundY = groundHeightAt(apronX, apronZ, { includeBridges: false });
        const apronTopY = Math.max(apronGroundY + 0.06, headerY - 0.05);
        const apronH = Math.max(0.32, apronTopY - (apronGroundY - 0.24));
        const splashApron = new THREE.Mesh(
          makeWorldBoxGeo(1.36, apronH, 0.78, 1.35),
          plazaCobbleMat,
        );
        splashApron.position.set(apronX, apronTopY - apronH * 0.5, apronZ);
        splashApron.receiveShadow = true;

        // Granite edging kerb framing the outer cobble splash apron cleanly inside the splayed wing wall
        const apronEdge = new THREE.Mesh(
          makeWorldBoxGeo(1.42, 0.22, 0.16, 1.2),
          graniteDarkMat,
        );
        apronEdge.position.set(apronX, apronTopY - 0.05, centerZ + side * 3.86);
        apronEdge.castShadow = true;
        apronEdge.receiveShadow = true;

        markNonCollidable(returnBase);
        markNonCollidable(returnCap);
        markNonCollidable(haunch);
        markNonCollidable(haunchCollar);
        markNonCollidable(reflButton);
        markNonCollidable(splashApron);
        markNonCollidable(apronEdge);
        bridge.add(returnBase, returnCap, haunch, haunchCollar, reflButton, splashApron, apronEdge);
      }
    }

    // 1c. Chiseled Octagonal Granite Entrance Bollards + Stepped Plinths + 6-Pane Glass Heritage Lanterns
    for (const side of [-1, 1]) {
      const bz = centerZ + side * 2.66;
      const bolX = towerX + bankSign * 1.02;

      const bolSqPlinth = new THREE.Mesh(
        makeWorldBoxGeo(0.72, 0.12, 0.72, 1.2),
        graniteDarkMat,
      );
      bolSqPlinth.position.set(bolX, deckY + 0.04, bz);
      bolSqPlinth.castShadow = true;
      bolSqPlinth.receiveShadow = true;
      markNonCollidable(bolSqPlinth);
      bridge.add(bolSqPlinth);

      const bolBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.33, 0.16, 8),
        graniteMat,
      );
      bolBase.position.set(bolX, deckY + 0.16, bz);
      bolBase.rotation.y = Math.PI / 8;
      bolBase.castShadow = true;
      bolBase.receiveShadow = true;
      markNonCollidable(bolBase);
      bridge.add(bolBase);

      const bolBronzeRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.235, 0.014, 8, 16),
        brassMat,
      );
      bolBronzeRing.rotation.x = Math.PI / 2;
      bolBronzeRing.position.set(bolX, deckY + 0.25, bz);
      markNonCollidable(bolBronzeRing);
      bridge.add(bolBronzeRing);

      const bollard = new THREE.Mesh(
        new THREE.CylinderGeometry(0.20, 0.23, 0.98, 8),
        graniteMat,
      );
      bollard.position.set(bolX, deckY + 0.73, bz);
      bollard.rotation.y = Math.PI / 8;
      bollard.castShadow = true;
      bollard.receiveShadow = true;
      markNonCollidable(bollard);
      bridge.add(bollard);

      const bolCollar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.21, 0.09, 8),
        graniteMat,
      );
      bolCollar.position.set(bolX, deckY + 1.22, bz);
      bolCollar.rotation.y = Math.PI / 8;
      markNonCollidable(bolCollar);
      bridge.add(bolCollar);

      const bolCap = new THREE.Mesh(bollardCapGeo, graniteMat);
      bolCap.position.set(bolX, deckY + 1.26, bz);
      bolCap.rotation.y = Math.PI / 8;
      bolCap.castShadow = true;
      markNonCollidable(bolCap);
      bridge.add(bolCap);

      // Forged wrought-iron scrolled lantern post & 6-pane glass heritage lantern cage
      const lanternStand = new THREE.Group();
      lanternStand.position.set(bolX, deckY + 1.44, bz);

      const stemBase = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.095, 0.14, 8), ironMat);
      stemBase.position.y = 0.07;
      const lPost = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.042, 1.06, 10), ironMat);
      lPost.position.y = 0.60;
      lPost.castShadow = true;
      const midCollar = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.012, 8, 12), brassMat);
      midCollar.rotation.x = Math.PI / 2;
      midCollar.position.y = 0.56;
      markNonCollidable(stemBase);
      markNonCollidable(lPost);
      markNonCollidable(midCollar);
      lanternStand.add(stemBase, lPost, midCollar);

      // Curved swan-neck iron arm carrying lantern neatly over the entrance step
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 1.12, 0),
        new THREE.Vector3(0, 1.27, -side * 0.12),
        new THREE.Vector3(0, 1.22, -side * 0.28),
      ]);
      const armTube = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 12, 0.022, 8, false), ironMat);
      armTube.castShadow = true;
      const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 6), ironMat);
      brace.position.set(0, 1.04, -side * 0.12);
      brace.rotation.x = side * 0.68;
      markNonCollidable(armTube);
      markNonCollidable(brace);
      lanternStand.add(armTube, brace);

      const lanternHead = new THREE.Group();
      lanternHead.position.set(0, 1.20, -side * 0.28);
      buildDetailedHexLanternCage(lanternHead, -0.34, 0.135, 0.28, 6, lanternMats, {
        hangingDrop: true,
        lightIntensityScale: 1.9,
        lightDistance: 15,
      });
      lanternStand.add(lanternHead);
      bridge.add(lanternStand);
    }

    // 1d. Tapered Riveted Steel Lattice Portal Towers + Grooved Roller Saddles + Monumental Deadman Anchor Piers
    for (const side of [-1, 1]) {
      const pz = centerZ + side * pylonOffsetZ;
      const anchorZ = centerZ + side * 3.16; // inner face sits at ±2.56m — ZERO stair clipping!

      const ped = new THREE.Mesh(makeWorldBoxGeo(0.92, 0.44, 0.80, 1.2), graniteMat);
      ped.position.set(towerX, deckY + 0.14, pz);
      ped.castShadow = true;
      ped.receiveShadow = true;
      bridge.add(ped);

      const pedCap = new THREE.Mesh(makeWorldBoxGeo(1.00, 0.09, 0.88, 1.2), graniteMat);
      pedCap.position.set(towerX, deckY + 0.37, pz);
      pedCap.castShadow = true;
      bridge.add(pedCap);

      const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.055, 0.60), ironMat);
      basePlate.position.set(towerX, deckY + 0.43, pz);
      markNonCollidable(basePlate);
      bridge.add(basePlate);

      for (const bxOff of [-0.28, 0.28]) {
        for (const bzOff of [-0.21, 0.21]) {
          const washer = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.018, 6), gunmetalBoltMat);
          washer.position.set(towerX + bxOff, deckY + 0.46, pz + bzOff);
          const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.07, 6), ironMat);
          bolt.position.set(towerX + bxOff, deckY + 0.48, pz + bzOff);
          markNonCollidable(washer);
          markNonCollidable(bolt);
          bridge.add(washer, bolt);
        }
      }

      const botY = deckY + 0.45;
      const topY = saddleY - 0.08;
      const botDX = 0.24;
      const topDX = 0.135;
      const botDZ = 0.17;
      const topDZ = 0.135;

      // Triangular corner gusset ribs welding corner chords cleanly to baseplate
      for (const [cxS, czS] of [
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ] as Array<[number, number]>) {
        addStrutBetween(
          new THREE.Vector3(towerX + cxS * botDX, botY, pz + czS * botDZ),
          new THREE.Vector3(towerX + cxS * topDX, topY, pz + czS * topDZ),
          0.044,
          trussSteelMat,
          8,
          true,
          true,
        );
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.20, 0.024), ironMat);
        rib.position.set(towerX + cxS * 0.26, botY + 0.09, pz + czS * botDZ);
        rib.rotation.z = -cxS * 0.35;
        markNonCollidable(rib);
        bridge.add(rib);
      }

      // 6 Tiers of riveted horizontal diaphragm struts, X-bracing & bolted gusset plates
      const tiers = 6;
      for (let tier = 0; tier < tiers; tier++) {
        const f0 = tier / tiers;
        const f1 = (tier + 1) / tiers;
        const y0 = THREE.MathUtils.lerp(botY, topY, f0);
        const y1 = THREE.MathUtils.lerp(botY, topY, f1);
        const dx0 = THREE.MathUtils.lerp(botDX, topDX, f0);
        const dx1 = THREE.MathUtils.lerp(botDX, topDX, f1);
        const dz0 = THREE.MathUtils.lerp(botDZ, topDZ, f0);
        const dz1 = THREE.MathUtils.lerp(botDZ, topDZ, f1);

        for (const czS of [-1, 1]) {
          addStrutBetween(
            new THREE.Vector3(towerX - dx1, y1, pz + czS * dz1),
            new THREE.Vector3(towerX + dx1, y1, pz + czS * dz1),
            0.025,
            trussSteelMat,
            6,
            true,
          );
          addStrutBetween(
            new THREE.Vector3(towerX - dx0, y0, pz + czS * dz0),
            new THREE.Vector3(towerX + dx1, y1, pz + czS * dz1),
            0.019,
            trussSteelMat,
            5,
          );
          addStrutBetween(
            new THREE.Vector3(towerX + dx0, y0, pz + czS * dz0),
            new THREE.Vector3(towerX - dx1, y1, pz + czS * dz1),
            0.019,
            trussSteelMat,
            5,
          );
          for (const cxS of [-1, 1]) {
            const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 5), ironMat);
            rivet.position.set(towerX + cxS * (dx1 + 0.02), y1, pz + czS * (dz1 + 0.022));
            markNonCollidable(rivet);
            bridge.add(rivet);
          }
        }
        for (const cxS of [-1, 1]) {
          addStrutBetween(
            new THREE.Vector3(towerX + cxS * dx1, y1, pz - dz1),
            new THREE.Vector3(towerX + cxS * dx1, y1, pz + dz1),
            0.023,
            trussSteelMat,
            6,
          );
          const zig = tier % 2 === 0 ? -1 : 1;
          addStrutBetween(
            new THREE.Vector3(towerX + cxS * dx0, y0, pz + zig * dz0),
            new THREE.Vector3(towerX + cxS * dx1, y1, pz - zig * dz1),
            0.018,
            trussSteelMat,
            5,
          );
        }
        const gusset = new THREE.Mesh(
          new THREE.BoxGeometry(dx1 * 2.15, 0.11, dz1 * 2.2),
          ironMat,
        );
        gusset.position.set(towerX, y1, pz);
        markNonCollidable(gusset);
        bridge.add(gusset);
      }

      // Cast-steel twin-groove cable roller saddle + bronze roller pin + keeper clamp plates
      const saddleBase = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.46), ironMat);
      saddleBase.position.set(towerX, saddleY - 0.04, pz);
      saddleBase.castShadow = true;
      markNonCollidable(saddleBase);
      bridge.add(saddleBase);

      const rollerAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.50, 12), brassMat);
      rollerAxle.rotation.x = Math.PI / 2;
      rollerAxle.position.set(towerX, saddleY + 0.06, pz);
      markNonCollidable(rollerAxle);
      bridge.add(rollerAxle);

      for (const cheekOff of [-0.16, 0, 0.16]) {
        const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.21, 0.046), trussSteelMat);
        cheek.position.set(towerX, saddleY + 0.08, pz + cheekOff);
        markNonCollidable(cheek);
        bridge.add(cheek);
      }
      const saddleKeeper = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.42), ironMat);
      saddleKeeper.position.set(towerX, saddleY + 0.165, pz);
      markNonCollidable(saddleKeeper);
      bridge.add(saddleKeeper);

      // Stepped pedestal & turned Nepali brass Kalash finial crowning every tower top
      const finialBase = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.34), ironMat);
      finialBase.position.set(towerX, saddleY + 0.21, pz);
      const lotusCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.05, 16), brassMat);
      lotusCollar.position.set(towerX, saddleY + 0.255, pz);
      markNonCollidable(finialBase);
      markNonCollidable(lotusCollar);
      bridge.add(finialBase, lotusCollar);

      const kalash = new THREE.Mesh(kalashGeo, brassMat);
      kalash.position.set(towerX, saddleY + 0.28, pz);
      kalash.castShadow = true;
      markNonCollidable(kalash);
      bridge.add(kalash);

      // Monumental Integrated Deadman Stone Masonry Cable Anchor Pier (flush quoins, inclined anchor haunch, zero floating!)
      const groundAtAnchor = groundHeightAt(anchorX, anchorZ, { includeBridges: false });
      const deadmanTopY = Math.max(groundAtAnchor + 0.46, deckY - 0.02);
      const deadmanBotY = Math.min(groundAtAnchor - 1.15, deckY - 1.85);
      const deadmanH = deadmanTopY - deadmanBotY;

      // Grounded battered foundation collar footing
      const deadmanFooting = new THREE.Mesh(
        makeWorldBoxGeo(1.56, 0.56, 1.38, 1.25),
        graniteDarkMat,
      );
      deadmanFooting.position.set(anchorX, deadmanBotY + 0.28, anchorZ);
      deadmanFooting.receiveShadow = true;
      markNonCollidable(deadmanFooting);
      bridge.add(deadmanFooting);

      // Coursed river-stone anchor shaft (width 1.36 x depth 1.20 -> inner face flush at ±2.56m!)
      const deadman = new THREE.Mesh(
        makeWorldBoxGeo(1.36, deadmanH, 1.20, 1.10),
        stoneMat,
      );
      deadman.position.set(anchorX, deadmanBotY + deadmanH * 0.5, anchorZ);
      deadman.castShadow = true;
      deadman.receiveShadow = true;
      markNonCollidable(deadman);
      bridge.add(deadman);

      // Flush-fitted alternating ashlar corner quoins (sit proud by only 0.018m — NEVER floating shelves!)
      for (const qxS of [-1, 1]) {
        for (const qzS of [-1, 1]) {
          for (let qy = 0; qy < 4; qy++) {
            const longX = qy % 2 === 0;
            const qw = longX ? 0.34 : 0.22;
            const qd = longX ? 0.22 : 0.34;
            const quoin = new THREE.Mesh(makeWorldBoxGeo(qw, 0.22, qd, 1.05), graniteMat);
            quoin.position.set(
              anchorX + qxS * (0.68 - qw * 0.5 + 0.018),
              deadmanTopY - 0.16 - qy * 0.25,
              anchorZ + qzS * (0.60 - qd * 0.5 + 0.018),
            );
            quoin.castShadow = true;
            quoin.receiveShadow = true;
            markNonCollidable(quoin);
            bridge.add(quoin);
          }
        }
      }

      // Recessed masonry drip cornice & beveled overhanging granite coping cap
      const deadmanCornice = new THREE.Mesh(
        makeWorldBoxGeo(1.44, 0.06, 1.28, 1.2),
        graniteDarkMat,
      );
      deadmanCornice.position.set(anchorX, deadmanTopY - 0.03, anchorZ);
      const deadmanCap = new THREE.Mesh(
        makeWorldBoxGeo(1.52, 0.13, 1.36, 1.25),
        graniteMat,
      );
      deadmanCap.position.set(anchorX, deadmanTopY + 0.065, anchorZ);
      deadmanCap.castShadow = true;
      deadmanCap.receiveShadow = true;
      markNonCollidable(deadmanCornice);
      markNonCollidable(deadmanCap);
      bridge.add(deadmanCornice, deadmanCap);

      // Masonry curtain tie-wall closing outer deadman face cleanly back into splayed wing wall (zero gap!)
      const linkWall = new THREE.Mesh(
        makeWorldBoxGeo(0.76, deadmanH * 0.72, 0.58, 1.15),
        stoneMat,
      );
      linkWall.position.set(
        anchorX - bankSign * 0.32,
        deadmanTopY - deadmanH * 0.36 - 0.16,
        anchorZ + side * 0.72,
      );
      linkWall.castShadow = true;
      linkWall.receiveShadow = true;
      const linkCap = new THREE.Mesh(
        makeWorldBoxGeo(0.84, 0.10, 0.66, 1.2),
        graniteMat,
      );
      linkCap.position.set(anchorX - bankSign * 0.32, deadmanTopY - 0.14, anchorZ + side * 0.72);
      linkCap.castShadow = true;
      markNonCollidable(linkWall);
      markNonCollidable(linkCap);
      bridge.add(linkWall, linkCap);

      // Engraved aged-bronze engineering load plaque framed on the shoreward face
      const plaqueBezel = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.28, 0.54), graniteDarkMat);
      plaqueBezel.position.set(anchorX + bankSign * 0.69, deadmanTopY - 0.32, anchorZ);
      const loadPlaque = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.22), anchorPlaqueMat);
      loadPlaque.position.set(anchorX + bankSign * 0.715, deadmanTopY - 0.32, anchorZ);
      loadPlaque.rotation.y = bankSign > 0 ? Math.PI / 2 : -Math.PI / 2;
      markNonCollidable(plaqueBezel);
      markNonCollidable(loadPlaque);
      bridge.add(plaqueBezel, loadPlaque);

      // Compute exact backstay cable vector for perpendicular inclined steel anchor haunch!
      const topMidPt = new THREE.Vector3(towerX, saddleY + 0.07, pz);
      const anchorEyePt = new THREE.Vector3(anchorX - bankSign * 0.18, deadmanTopY + 0.30, anchorZ);
      const backstayDir = new THREE.Vector3().subVectors(topMidPt, anchorEyePt).normalize();
      const haunchTiltZ = Math.atan2(backstayDir.y, backstayDir.x) - Math.PI * 0.5;

      // Cast-concrete inclined bearing pedestal & thick chamfered dark steel baseplate
      const bearingHaunch = new THREE.Mesh(
        makeWorldBoxGeo(0.76, 0.24, 0.72, 1.0),
        graniteDarkMat,
      );
      bearingHaunch.position.set(anchorX - bankSign * 0.04, deadmanTopY + 0.16, anchorZ);
      bearingHaunch.rotation.z = haunchTiltZ * 0.28;
      bearingHaunch.castShadow = true;
      bearingHaunch.receiveShadow = true;
      markNonCollidable(bearingHaunch);
      bridge.add(bearingHaunch);

      const anchorShoe = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.065, 0.58), ironMat);
      anchorShoe.position.set(anchorX - bankSign * 0.08, deadmanTopY + 0.26, anchorZ);
      anchorShoe.rotation.z = haunchTiltZ * 0.28;
      anchorShoe.castShadow = true;
      markNonCollidable(anchorShoe);
      bridge.add(anchorShoe);

      // 8 Gunmetal hex anchor bolts & washers (replaces flat bright-orange dots!)
      for (const bxOff of [-0.23, -0.08, 0.08, 0.23]) {
        for (const bzOff of [-0.22, 0.22]) {
          const boltGrp = new THREE.Group();
          boltGrp.position.set(anchorX - bankSign * 0.08 + bxOff, deadmanTopY + 0.30, anchorZ + bzOff);
          boltGrp.rotation.z = haunchTiltZ * 0.28;
          const aWasher = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.012, 8), gunmetalBoltMat);
          const aBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.036, 6), ironMat);
          aBolt.position.y = 0.018;
          markNonCollidable(aWasher);
          markNonCollidable(aBolt);
          boltGrp.add(aWasher, aBolt);
          bridge.add(boltGrp);
        }
      }

      for (const cOff of [-0.075, 0.075]) {
        const topAnchorPt = new THREE.Vector3(towerX, saddleY + 0.07, pz + cOff);
        const botAnchorPt = new THREE.Vector3(
          anchorX - bankSign * 0.14,
          deadmanTopY + 0.32,
          anchorZ + cOff * 0.85,
        );
        const cableDir = new THREE.Vector3().subVectors(topAnchorPt, botAnchorPt).normalize();

        // Twin welded steel cheek gusset lugs + heavy forged clevis + bronze trunnion pin
        const clevis = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.15, 0.115), ironMat);
        clevis.position.copy(botAnchorPt);
        clevis.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), cableDir);
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.155, 10), brassMat);
        pin.rotation.x = Math.PI / 2;
        pin.position.copy(botAnchorPt);
        const spelterSocket = new THREE.Mesh(
          new THREE.CylinderGeometry(0.044, 0.068, 0.24, 10),
          gunmetalBoltMat,
        );
        spelterSocket.position.copy(botAnchorPt).addScaledVector(cableDir, 0.16);
        spelterSocket.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), cableDir);
        markNonCollidable(clevis);
        markNonCollidable(pin);
        markNonCollidable(spelterSocket);
        bridge.add(clevis, pin, spelterSocket);

        // Twin braided helical steel backstay cables
        addStrutBetween(topAnchorPt, botAnchorPt, 0.036, cableMat, 10, true, true);

        // Detailed open-frame forged turnbuckle barrel + twin bronze locknuts + 3 Crosby U-bolt clips
        const tbPt = new THREE.Vector3().lerpVectors(topAnchorPt, botAnchorPt, 0.72);
        const tbGrp = new THREE.Group();
        tbGrp.position.copy(tbPt);
        tbGrp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), cableDir);
        for (const sideBar of [-0.034, 0.034]) {
          const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.34, 6), ironMat);
          rod.position.x = sideBar;
          markNonCollidable(rod);
          tbGrp.add(rod);
        }
        for (const nutY of [-0.17, 0.17]) {
          const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.045, 6), brassMat);
          nut.position.y = nutY;
          markNonCollidable(nut);
          tbGrp.add(nut);
        }
        bridge.add(tbGrp);

        for (const frac of [0.80, 0.855, 0.905]) {
          const clipPt = new THREE.Vector3().lerpVectors(topAnchorPt, botAnchorPt, frac);
          const clip = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.056, 0.095), gunmetalBoltMat);
          clip.position.copy(clipPt);
          clip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), cableDir);
          markNonCollidable(clip);
          bridge.add(clip);
        }
      }
    }

    // 1e. Flanged Steel Portal C-Channel Truss Crossbeam, Perforated Knee Gussets,
    //     Engraved Double-Sided Heritage Crest Plaque & Detailed Hanging Ghanti Bells
    const portalLowY = deckY + 3.34;
    const portalHighY = deckY + 3.84;
    const beamLen = pylonOffsetZ * 2;

    // Flanged top & bottom chords (upper flange + recessed web + lower flange = genuine steel I/C profile)
    for (const chordY of [portalHighY, portalLowY]) {
      const web = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, beamLen + 0.24), trussSteelMat);
      web.position.set(towerX, chordY, centerZ);
      const topFlange = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.032, beamLen + 0.26), trussSteelMat);
      topFlange.position.set(towerX, chordY + 0.048, centerZ);
      const botFlange = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.032, beamLen + 0.26), trussSteelMat);
      botFlange.position.set(towerX, chordY - 0.048, centerZ);
      web.castShadow = true;
      topFlange.castShadow = true;
      markNonCollidable(web);
      markNonCollidable(topFlange);
      markNonCollidable(botFlange);
      bridge.add(web, topFlange, botFlange);
    }

    const portalPanels = 8;
    for (let p = 0; p < portalPanels; p++) {
      const z0 = centerZ - pylonOffsetZ + (p / portalPanels) * beamLen;
      const z1 = centerZ - pylonOffsetZ + ((p + 1) / portalPanels) * beamLen;
      addStrutBetween(
        new THREE.Vector3(towerX, portalLowY, z0),
        new THREE.Vector3(towerX, portalHighY, z0),
        0.025,
        trussSteelMat,
        6,
      );
      const zigA = p % 2 === 0 ? portalLowY : portalHighY;
      const zigB = p % 2 === 0 ? portalHighY : portalLowY;
      addStrutBetween(
        new THREE.Vector3(towerX, zigA, z0),
        new THREE.Vector3(towerX, zigB, z1),
        0.022,
        trussSteelMat,
        6,
      );
      // Riveted portal node gusset diamond at every panel point
      const nodeGusset = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.14), ironMat);
      nodeGusset.position.set(towerX, zigA, z0);
      markNonCollidable(nodeGusset);
      bridge.add(nodeGusset);
    }

    for (const side of [-1, 1]) {
      addStrutBetween(
        new THREE.Vector3(towerX, deckY + 2.52, centerZ + side * pylonOffsetZ),
        new THREE.Vector3(towerX, portalLowY, centerZ + side * (pylonOffsetZ - 0.94)),
        0.036,
        trussSteelMat,
        6,
        true,
      );
      // Decorative corner arch bracket gusset plate
      const kneePlate = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.22, 0.22), ironMat);
      kneePlate.position.set(towerX, portalLowY - 0.08, centerZ + side * (pylonOffsetZ - 0.88));
      markNonCollidable(kneePlate);
      bridge.add(kneePlate);
    }

    // Framed double-sided engraved Jhulunge Pul crest plaque suspended cleanly in center bay
    const crestFrame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 1.54), ironMat);
    crestFrame.position.set(towerX, (portalLowY + portalHighY) * 0.5, centerZ);
    crestFrame.castShadow = true;
    const crestTrim = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.60, 1.58), brassMat);
    crestTrim.position.set(towerX, (portalLowY + portalHighY) * 0.5, centerZ);
    markNonCollidable(crestFrame);
    markNonCollidable(crestTrim);
    bridge.add(crestFrame, crestTrim);

    for (const faceSign of [-1, 1] as const) {
      const facePlane = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.46), bridgeCrestMat);
      facePlane.position.set(towerX + faceSign * 0.066, (portalLowY + portalHighY) * 0.5, centerZ);
      facePlane.rotation.y = faceSign > 0 ? Math.PI / 2 : -Math.PI / 2;
      markNonCollidable(facePlane);
      bridge.add(facePlane);
    }

    // Twin detailed hanging Nepali Ghanti temple bells with forged clevis yoke & clapper ball
    for (const bellOffZ of [-0.56, 0.56]) {
      const yoke = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.008, 6, 12), brassMat);
      yoke.position.set(towerX, portalLowY - 0.07, centerZ + bellOffZ);
      const bellChain = new THREE.Mesh(
        new THREE.CylinderGeometry(0.013, 0.013, 0.22, 6),
        brassMat,
      );
      bellChain.position.set(towerX, portalLowY - 0.16, centerZ + bellOffZ);
      const bell = new THREE.Mesh(bellGeo, brassMat);
      bell.position.set(towerX, portalLowY - 0.48, centerZ + bellOffZ);
      bell.castShadow = true;
      const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), ironMat);
      clapper.position.set(towerX, portalLowY - 0.49, centerZ + bellOffZ);
      markNonCollidable(yoke);
      markNonCollidable(bellChain);
      markNonCollidable(bell);
      markNonCollidable(clapper);
      bridge.add(yoke, bellChain, bell, clapper);
    }
  }

  // 2. Smooth Arch Collision Deck + 44 Beveled Sal-Timber Planks + Washer Bolts +
  //    Steel Wheel-Guard Angles + Flanged I-Beam Stringers + Outrigger Clevis Forks
  const deckSegs = 28;
  const colPos: number[] = [];
  const colIdx: number[] = [];
  const colHalfZ = 2.86;
  for (let s = 0; s <= deckSegs; s++) {
    const t = s / deckSegs;
    const px = minX + t * span;
    const topY = deckSurfaceY(t) - 0.008;
    const botY = topY - 0.10;
    colPos.push(px, topY, centerZ - colHalfZ);
    colPos.push(px, topY, centerZ + colHalfZ);
    colPos.push(px, botY, centerZ - colHalfZ);
    colPos.push(px, botY, centerZ + colHalfZ);
  }
  for (let s = 0; s < deckSegs; s++) {
    const a = s * 4;
    const b = (s + 1) * 4;
    colIdx.push(a, a + 1, b, a + 1, b + 1, b);
    colIdx.push(a + 2, b + 2, a + 3, a + 3, b + 2, b + 3);
    colIdx.push(a, b, a + 2, a + 2, b, b + 2);
    colIdx.push(a + 1, a + 3, b + 1, a + 3, b + 3, b + 1);
  }
  const colGeo = new THREE.BufferGeometry();
  colGeo.setAttribute('position', new THREE.Float32BufferAttribute(colPos, 3));
  colGeo.setIndex(colIdx);
  colGeo.computeVertexNormals();
  const collisionDeck = new THREE.Mesh(colGeo, darkWoodMat);
  collisionDeck.receiveShadow = true;
  bridge.add(collisionDeck);

  // 44 Beveled Sal-Timber Planks (exact count 44 preserved) + 176 Washer-Plate Carriage Bolts
  const plankInst = new THREE.InstancedMesh(plankGeo, woodMat, plankCount);
  plankInst.castShadow = true;
  plankInst.receiveShadow = true;
  plankInst.userData.nonCollidable = true;

  const boltGeo = new THREE.CylinderGeometry(0.024, 0.032, 0.032, 6);
  const boltInst = new THREE.InstancedMesh(boltGeo, ironMat, plankCount * 4);
  boltInst.userData.nonCollidable = true;

  const _m = new THREE.Matrix4();
  const _p = new THREE.Vector3();
  const _q = new THREE.Quaternion();
  const _e = new THREE.Euler();
  const _s = new THREE.Vector3(1, 1, 1);
  const _c = new THREE.Color();
  const boltZOffsets = [-2.68, -2.42, 2.42, 2.68];

  for (let i = 0; i < plankCount; i++) {
    const t = (i + 0.5) / plankCount;
    const px = minX + t * span;
    const py = deckSurfaceY(t);
    const tilt = deckSlopeAngle(t) + ((i % 3) - 1) * 0.003;
    _p.set(px, py - 0.037, centerZ);
    _q.setFromEuler(_e.set(0, 0, tilt));
    _m.compose(_p, _q, _s);
    plankInst.setMatrixAt(i, _m);
    const tone = 0.78 + ((i * 13) % 9) * 0.035;
    _c.setRGB(tone, tone * 0.94, tone * 0.87);
    plankInst.setColorAt(i, _c);

    for (let bi = 0; bi < 4; bi++) {
      _p.set(px, py + 0.007, centerZ + boltZOffsets[bi]);
      _m.compose(_p, _q, _s);
      boltInst.setMatrixAt(i * 4 + bi, _m);
    }
  }
  plankInst.instanceMatrix.needsUpdate = true;
  if (plankInst.instanceColor) plankInst.instanceColor.needsUpdate = true;
  plankInst.computeBoundingSphere();
  boltInst.instanceMatrix.needsUpdate = true;
  boltInst.computeBoundingSphere();
  bridge.add(plankInst, boltInst);

  // Twin Timber Toe-Board Curbs + Galvanized Steel Wheel-Guard Edge Strips
  for (const side of [-1, 1]) {
    const curbPts: THREE.Vector3[] = [];
    const stripPts: THREE.Vector3[] = [];
    for (let s = 0; s <= 18; s++) {
      const t = s / 18;
      const sx = minX + t * span;
      const sy = deckSurfaceY(t);
      curbPts.push(new THREE.Vector3(sx, sy + 0.048, centerZ + side * 2.74));
      stripPts.push(new THREE.Vector3(sx, sy + 0.016, centerZ + side * 2.55));
    }
    const curbMesh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curbPts), 28, 0.068, 4, false),
      darkWoodMat,
    );
    curbMesh.castShadow = true;
    curbMesh.receiveShadow = true;
    markNonCollidable(curbMesh);

    const stripMesh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stripPts), 28, 0.022, 4, false),
      trussSteelMat,
    );
    markNonCollidable(stripMesh);
    bridge.add(curbMesh, stripMesh);
  }

  // Under-Deck Structural Steel I-Beam Stringers (top flange + bottom flange + continuous solid web)
  const stringerZOffsets = [-2.42, 0, 2.42];
  for (const szOff of stringerZOffsets) {
    const topPts: THREE.Vector3[] = [];
    const midPts: THREE.Vector3[] = [];
    const botPts: THREE.Vector3[] = [];
    for (let s = 0; s <= 20; s++) {
      const t = s / 20;
      const px = minX + t * span;
      const py = deckSurfaceY(t);
      topPts.push(new THREE.Vector3(px, py - 0.085, centerZ + szOff));
      midPts.push(new THREE.Vector3(px, py - 0.165, centerZ + szOff));
      botPts.push(new THREE.Vector3(px, py - 0.245, centerZ + szOff));
    }
    const topFlange = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(topPts), 26, 0.044, 4, false),
      trussSteelMat,
    );
    const webSpine = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(midPts), 26, 0.026, 4, false),
      trussSteelMat,
    );
    const botFlange = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(botPts), 26, 0.044, 4, false),
      trussSteelMat,
    );
    topFlange.castShadow = true;
    botFlange.castShadow = true;
    markNonCollidable(topFlange);
    markNonCollidable(webSpine);
    markNonCollidable(botFlange);
    bridge.add(topFlange, webSpine, botFlange);

    // Web stiffener gussets along I-beam length
    for (let w = 0; w <= 14; w++) {
      const wt = w / 14;
      const wx = minX + wt * span;
      const wy = deckSurfaceY(wt);
      const stiffener = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.16, 0.085), ironMat);
      stiffener.position.set(wx, wy - 0.165, centerZ + szOff);
      markNonCollidable(stiffener);
      bridge.add(stiffener);
    }
  }

  // 15 Transverse Steel Cross-Beams (Transoms) + Forged Outrigger Clevis Forks + Sway X-Bracing
  const transomCount = 14;
  for (let i = 0; i <= transomCount; i++) {
    const t = i / transomCount;
    const px = minX + t * span;
    const py = deckSurfaceY(t);
    const transom = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.13, 6.48),
      trussSteelMat,
    );
    transom.position.set(px, py - 0.29, centerZ);
    transom.castShadow = true;
    markNonCollidable(transom);
    bridge.add(transom);

    for (const side of [-1, 1]) {
      // Angled steel outrigger stay supporting deck edge + handrail stanchion gusset
      addStrutBetween(
        new THREE.Vector3(px, py - 0.30, centerZ + side * 2.52),
        new THREE.Vector3(px, py - 0.06, centerZ + side * 3.12),
        0.025,
        trussSteelMat,
        6,
        true,
      );
      // U-shaped forged clevis fork & brass clevis pin receiving hanger rod
      const clevisBase = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.22), ironMat);
      clevisBase.position.set(px, py - 0.26, centerZ + side * 3.05);
      const clevisPin = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.16, 8), brassMat);
      clevisPin.rotation.z = Math.PI / 2;
      clevisPin.position.set(px, py - 0.21, centerZ + side * 3.05);
      markNonCollidable(clevisBase);
      markNonCollidable(clevisPin);
      bridge.add(clevisBase, clevisPin);
    }

    // Diagonal under-deck sway X-bracing cables + central turnbuckle sleeve
    if (i < transomCount) {
      const tNext = (i + 1) / transomCount;
      const nx = minX + tNext * span;
      const ny = deckSurfaceY(tNext);
      const a0 = new THREE.Vector3(px, py - 0.29, centerZ - 2.38);
      const b0 = new THREE.Vector3(nx, ny - 0.29, centerZ + 2.38);
      const a1 = new THREE.Vector3(px, py - 0.29, centerZ + 2.38);
      const b1 = new THREE.Vector3(nx, ny - 0.29, centerZ - 2.38);
      addStrutBetween(a0, b0, 0.015, cableMat, 5);
      addStrutBetween(a1, b1, 0.015, cableMat, 5);
      const xCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.06, 8), ironMat);
      xCenter.position.set((px + nx) * 0.5, (py + ny) * 0.5 - 0.29, centerZ);
      markNonCollidable(xCenter);
      bridge.add(xCenter);
    }
  }

  // 3. Twin Parallel Helical-Cable Main Catenaries, Hanger Rods with Saddle Clamps & Turnbuckles,
  //    Tubular Safety Handrails with Stay Braces, and Diamond Chain-Link Mesh
  const mainCableSag = 1.58;
  const centerCableCurves: THREE.CatmullRomCurve3[] = [];

  for (const side of [-1, 1]) {
    const cableBaseZ = centerZ + side * pylonOffsetZ;
    const fenceZ = centerZ + side * 2.86;

    const centerPts: THREE.Vector3[] = [];
    for (let s = 0; s <= 24; s++) {
      const t = s / 24;
      const cx = minX + t * span;
      const cy = saddleY + 0.07 - Math.sin(t * Math.PI) * mainCableSag;
      centerPts.push(new THREE.Vector3(cx, cy, cableBaseZ));
    }
    const centerCurve = new THREE.CatmullRomCurve3(centerPts);
    centerCableCurves.push(centerCurve);

    // Twin parallel helical wire-rope main cables per side
    for (const cOffZ of [-0.075, 0.075]) {
      const twinPts = centerPts.map((pt) => new THREE.Vector3(pt.x, pt.y, pt.z + cOffZ));
      const twinCurve = new THREE.CatmullRomCurve3(twinPts);
      const cableMesh = new THREE.Mesh(makeCableTubeGeo(twinCurve, 34, 0.042, 8), cableMat);
      cableMesh.castShadow = true;
      markNonCollidable(cableMesh);
      bridge.add(cableMesh);
    }

    // Braided hemp prayer-flag cord slung cleanly just beneath twin steel cables
    const cordPts = centerPts.map((pt) => new THREE.Vector3(pt.x, pt.y - 0.09, pt.z));
    const cordCurve = new THREE.CatmullRomCurve3(cordPts);
    const cordMesh = new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 26, 0.012, 5, false), hempCordMat);
    markNonCollidable(cordMesh);
    bridge.add(cordMesh);

    // 13 Vertical Suspender Hanger Rods with Twin-Bolt Cable Clamps & Open Turnbuckles
    for (let h = 1; h < transomCount; h++) {
      const ht = h / transomCount;
      const topPt = centerCurve.getPointAt(ht);
      const slopeTan = centerCurve.getTangentAt(ht);
      const deckH = deckSurfaceY(ht);
      const botY = deckH - 0.21;

      const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.28), ironMat);
      clamp.position.copy(topPt);
      clamp.rotation.z = Math.atan2(slopeTan.y, slopeTan.x);
      clamp.castShadow = true;
      const clampBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.32, 6), brassMat);
      clampBolt.rotation.x = Math.PI / 2;
      clampBolt.position.copy(topPt).add(new THREE.Vector3(0, -0.06, 0));
      markNonCollidable(clamp);
      markNonCollidable(clampBolt);
      bridge.add(clamp, clampBolt);

      addStrutBetween(
        new THREE.Vector3(topPt.x, topPt.y - 0.05, cableBaseZ),
        new THREE.Vector3(topPt.x, botY, cableBaseZ),
        0.018,
        cableMat,
        6,
        true,
      );

      // Open-frame forged turnbuckle near deck level (two side bars + top/bottom hex collars)
      for (const tbOffX of [-0.022, 0.022]) {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.26, 5), ironMat);
        bar.position.set(topPt.x + tbOffX, deckH + 0.34, cableBaseZ);
        markNonCollidable(bar);
        bridge.add(bar);
      }
      for (const tbNutY of [deckH + 0.21, deckH + 0.47]) {
        const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.036, 6), brassMat);
        nut.position.set(topPt.x, tbNutY, cableBaseZ);
        markNonCollidable(nut);
        bridge.add(nut);
      }
    }

    // Safety Handrails, Intermediate Stanchions, Outrigger Stay Braces & Galvanized Diamond Mesh
    const topRailPts: THREE.Vector3[] = [];
    const midWirePts: THREE.Vector3[] = [];
    const botWirePts: THREE.Vector3[] = [];
    for (let s = 0; s <= 18; s++) {
      const t = s / 18;
      const rx = minX + t * span;
      const ry = deckSurfaceY(t);
      topRailPts.push(new THREE.Vector3(rx, ry + 1.02, fenceZ));
      midWirePts.push(new THREE.Vector3(rx, ry + 0.56, fenceZ));
      botWirePts.push(new THREE.Vector3(rx, ry + 0.16, fenceZ));
    }

    const topRailMesh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(topRailPts), 28, 0.034, 8, false),
      trussSteelMat,
    );
    topRailMesh.castShadow = true;
    markNonCollidable(topRailMesh);
    bridge.add(topRailMesh);

    const midWireMesh = new THREE.Mesh(
      makeCableTubeGeo(new THREE.CatmullRomCurve3(midWirePts), 24, 0.018, 6),
      cableMat,
    );
    const botWireMesh = new THREE.Mesh(
      makeCableTubeGeo(new THREE.CatmullRomCurve3(botWirePts), 24, 0.018, 6),
      cableMat,
    );
    markNonCollidable(midWireMesh);
    markNonCollidable(botWireMesh);
    bridge.add(midWireMesh, botWireMesh);

    for (let p = 0; p <= transomCount; p++) {
      const pt = p / transomCount;
      const px = minX + pt * span;
      const py = deckSurfaceY(pt);
      addStrutBetween(
        new THREE.Vector3(px, py - 0.06, fenceZ),
        new THREE.Vector3(px, py + 1.04, fenceZ),
        0.025,
        trussSteelMat,
        8,
        true,
      );
      // Welded stanchion cap & top-rail clamp saddle collar
      const postCap = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.030, 0.04, 8), ironMat);
      postCap.position.set(px, py + 1.05, fenceZ);
      const clampRing = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.065, 0.068), ironMat);
      clampRing.position.set(px, py + 0.56, fenceZ);
      markNonCollidable(postCap);
      markNonCollidable(clampRing);
      bridge.add(postCap, clampRing);

      // Angled stanchion gusset stay tying every 2nd stanchion cleanly to outrigger tip
      if (p % 2 === 0 && p > 0 && p < transomCount) {
        addStrutBetween(
          new THREE.Vector3(px, py - 0.06, centerZ + side * 3.10),
          new THREE.Vector3(px, py + 0.62, fenceZ),
          0.016,
          trussSteelMat,
          5,
        );
      }
    }

    // Crisp Diamond Wire-Mesh Fencing (2-tier galvanized diamond pitch)
    const meshCells = 46;
    const cellDx = span / meshCells;
    for (let m = 0; m < meshCells; m++) {
      const t0 = m / meshCells;
      const t1 = (m + 1) / meshCells;
      const x0 = minX + t0 * span;
      const x1 = minX + t1 * span;
      const yBot0 = deckSurfaceY(t0) + 0.16;
      const yBot1 = deckSurfaceY(t1) + 0.16;
      const yTop0 = deckSurfaceY(t0) + 0.98;
      const yTop1 = deckSurfaceY(t1) + 0.98;
      const yMid0 = (yBot0 + yTop0) * 0.5;
      const yMid1 = (yBot1 + yTop1) * 0.5;
      if (cellDx > 0.05) {
        addStrutBetween(
          new THREE.Vector3(x0, yBot0, fenceZ),
          new THREE.Vector3(x1, yMid1, fenceZ),
          0.0085,
          wireMeshMat,
          4,
        );
        addStrutBetween(
          new THREE.Vector3(x0, yMid0, fenceZ),
          new THREE.Vector3(x1, yBot1, fenceZ),
          0.0085,
          wireMeshMat,
          4,
        );
        addStrutBetween(
          new THREE.Vector3(x0, yMid0, fenceZ),
          new THREE.Vector3(x1, yTop1, fenceZ),
          0.0085,
          wireMeshMat,
          4,
        );
        addStrutBetween(
          new THREE.Vector3(x0, yTop0, fenceZ),
          new THREE.Vector3(x1, yMid1, fenceZ),
          0.0085,
          wireMeshMat,
          4,
        );
      }
    }
  }

  // 4. Lateral Parabolic Wind-Guy Stabilizer Cables & Deep Bank Stone Anchor Blocks
  //    (with forged clevis shoes, wire-rope thimbles, U-bolt clips & turnbuckles)
  for (const side of [-1, 1]) {
    const windAnchorZ = centerZ + side * 6.5;
    const windPts: THREE.Vector3[] = [];
    for (const wx of [minX - 0.65, maxX + 0.65]) {
      const wg = groundHeightAt(wx, windAnchorZ, { includeBridges: false });
      const blockY = Math.max(wg + 0.30, 0.42);
      const wBotY = Math.min(wg - 0.95, blockY - 1.25);
      const wH = blockY - wBotY;
      const wPlinth = new THREE.Mesh(makeWorldBoxGeo(1.26, 0.38, 1.16, 1.15), graniteDarkMat);
      wPlinth.position.set(wx, wBotY + 0.19, windAnchorZ);
      wPlinth.receiveShadow = true;
      markNonCollidable(wPlinth);
      bridge.add(wPlinth);

      const wAnchor = new THREE.Mesh(makeWorldBoxGeo(1.06, wH, 0.96, 1.1), stoneMat);
      wAnchor.position.set(wx, wBotY + wH * 0.5, windAnchorZ);
      wAnchor.castShadow = true;
      wAnchor.receiveShadow = true;
      markNonCollidable(wAnchor);
      bridge.add(wAnchor);

      // Flush-fitted alternating dressed granite corner quoins (never floating shelves!)
      for (const qxS of [-1, 1]) {
        for (const qzS of [-1, 1]) {
          for (let qy = 0; qy < 3; qy++) {
            const longX = qy % 2 === 0;
            const qw = longX ? 0.24 : 0.16;
            const qd = longX ? 0.16 : 0.24;
            const wQuoin = new THREE.Mesh(makeWorldBoxGeo(qw, 0.18, qd, 1.0), graniteMat);
            wQuoin.position.set(
              wx + qxS * (0.53 - qw * 0.5 + 0.015),
              blockY - 0.10 - qy * 0.22,
              windAnchorZ + qzS * (0.48 - qd * 0.5 + 0.015),
            );
            wQuoin.castShadow = true;
            markNonCollidable(wQuoin);
            bridge.add(wQuoin);
          }
        }
      }
      const wCornice = new THREE.Mesh(makeWorldBoxGeo(1.12, 0.055, 1.02, 1.15), graniteDarkMat);
      wCornice.position.set(wx, blockY + 0.04, windAnchorZ);
      const wCap = new THREE.Mesh(makeWorldBoxGeo(1.18, 0.12, 1.08, 1.2), graniteMat);
      wCap.position.set(wx, blockY + 0.125, windAnchorZ);
      wCap.castShadow = true;
      wCap.receiveShadow = true;
      markNonCollidable(wCornice);
      markNonCollidable(wCap);
      bridge.add(wCornice, wCap);

      // Forged anchor baseplate, 4 gunmetal corner bolts, gusset lugs, eye-bolt clevis & bronze pin
      const eyePt = new THREE.Vector3(wx, blockY + 0.24, windAnchorZ - side * 0.36);
      const wPlate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.075, 0.42), ironMat);
      wPlate.position.set(wx, blockY + 0.21, windAnchorZ - side * 0.22);
      wPlate.castShadow = true;
      for (const bx of [-0.15, 0.15]) {
        for (const bz of [-0.15, 0.15]) {
          const wBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.045, 6), gunmetalBoltMat);
          wBolt.position.set(wx + bx, blockY + 0.26, windAnchorZ - side * 0.22 + bz);
          markNonCollidable(wBolt);
          bridge.add(wBolt);
        }
      }
      for (const gSide of [-0.075, 0.075]) {
        const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.22), trussSteelMat);
        gusset.position.set(wx + gSide, blockY + 0.26, windAnchorZ - side * 0.28);
        markNonCollidable(gusset);
        bridge.add(gusset);
      }
      const wClevis = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.022, 8, 14), ironMat);
      wClevis.position.copy(eyePt);
      wClevis.rotation.y = Math.PI / 2;
      const wPin = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 6), brassMat);
      wPin.rotation.z = Math.PI / 2;
      wPin.position.copy(eyePt);
      const wSpecPlate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.03), graniteDarkMat);
      wSpecPlate.position.set(wx, blockY - 0.14, windAnchorZ + side * 0.49);
      markNonCollidable(wPlate);
      markNonCollidable(wClevis);
      markNonCollidable(wPin);
      markNonCollidable(wSpecPlate);
      bridge.add(wPlate, wClevis, wPin, wSpecPlate);
    }

    const westWingY = Math.max(groundHeightAt(minX - 0.65, windAnchorZ, { includeBridges: false }) + 0.54, 0.66);
    const eastWingY = Math.max(groundHeightAt(maxX + 0.65, windAnchorZ, { includeBridges: false }) + 0.54, 0.66);

    for (let s = 0; s <= 16; s++) {
      const t = s / 16;
      const wx = THREE.MathUtils.lerp(minX - 0.65, maxX + 0.65, t);
      const bow = Math.sin(t * Math.PI);
      const wz = THREE.MathUtils.lerp(windAnchorZ - side * 0.34, centerZ + side * 3.35, bow);
      const wy = THREE.MathUtils.lerp(westWingY, eastWingY, t) + bow * 0.44;
      windPts.push(new THREE.Vector3(wx, wy, wz));
    }
    const windCurve = new THREE.CatmullRomCurve3(windPts);
    const windCable = new THREE.Mesh(makeCableTubeGeo(windCurve, 30, 0.026, 6), cableMat);
    markNonCollidable(windCable);
    bridge.add(windCable);

    // Turnbuckle sleeves near both wind-anchor ends
    for (const endT of [0.07, 0.93]) {
      const p0 = windCurve.getPointAt(endT - 0.02);
      const p1 = windCurve.getPointAt(endT + 0.02);
      addStrutBetween(p0, p1, 0.040, ironMat, 6);
    }

    // 7 Horizontal wind-tie cables linking lateral parabolic guy cable cleanly to transom tips
    for (let k = 2; k <= 12; k += 2) {
      const kt = k / transomCount;
      const deckPt = new THREE.Vector3(minX + kt * span, deckSurfaceY(kt) - 0.25, centerZ + side * 3.12);
      const guyPt = windCurve.getPointAt(kt);
      addStrutBetween(deckPt, guyPt, 0.014, cableMat, 5);
    }
  }

  // 5. Multi-Layered GPU-Animated Tibetan Lungta Prayer Flags
  //    a) Draped cleanly along dedicated hemp cords beneath both main catenary cables
  const bridgeDrapeMats = getLungtaDrapeMaterials();
  const bridgeFlagGeo = new THREE.PlaneGeometry(0.28, 0.36, 5, 6);
  bridgeFlagGeo.translate(0, -0.18, 0);
  for (const curve of centerCableCurves) {
    for (let f = 1; f < 16; f++) {
      const ft = f / 16;
      const pt = curve.getPointAt(ft);
      const tan = curve.getTangentAt(ft);
      const flag = new THREE.Mesh(
        bridgeFlagGeo,
        bridgeDrapeMats[f % bridgeDrapeMats.length],
      );
      flag.position.set(pt.x, pt.y - 0.10, pt.z);
      flag.rotation.z = Math.atan2(tan.y, tan.x) * 0.25;
      flag.userData.nonCollidable = true;
      flag.userData.noSpin = true;
      flag.userData.prayerFlagMode = 'drape';
      bridge.add(flag);
    }
  }

  //    b) Overhead festive crisscrossing Lungta garlands between the tower crowns
  const garlandSpecs: Array<[THREE.Vector3, THREE.Vector3]> = [
    [
      new THREE.Vector3(minX, saddleY + 0.16, centerZ - pylonOffsetZ),
      new THREE.Vector3(maxX, saddleY + 0.16, centerZ + pylonOffsetZ),
    ],
    [
      new THREE.Vector3(minX, saddleY + 0.16, centerZ + pylonOffsetZ),
      new THREE.Vector3(maxX, saddleY + 0.16, centerZ - pylonOffsetZ),
    ],
  ];
  for (const [startPt, endPt] of garlandSpecs) {
    const garland = createWavingPrayerFlagGarland(startPt, endPt, {
      flagCount: 14,
      flagWidth: 0.32,
      flagHeight: 0.40,
      sag: 0.72,
      includePoles: false,
    });
    bridge.add(garland.group);
  }

  mergeStaticMeshesByMaterial(bridge, { preserveCustomShaderMaterials: true });

  return bridge;
}

export function createPrayerFlagLine(
  start: THREE.Vector3,
  end: THREE.Vector3,
  flagCount = 10,
): { group: THREE.Group; flags: THREE.Mesh[] } {
  return createWavingPrayerFlagGarland(start, end, {
    flagCount,
    flagWidth: 0.36,
    flagHeight: 0.46,
    sag: 0.75,
    includePoles: true,
    poleBaseGroundY: groundHeightAt,
  });
}

export function createCustomWaypointFlag(colorHex: string): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.45, 0.16, 12),
    new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.78 }),
  );
  base.position.y = 0.08;
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.055, 2.2, 8),
    new THREE.MeshStandardMaterial({ color: 0xb6c0cc, roughness: 0.34, metalness: 0.82 }),
  );
  pole.position.y = 1.15;
  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 0.46, 0.05),
    new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.32,
      roughness: 0.55,
    }),
  );
  banner.position.set(0.45, 1.95, 0);
  const finial = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xb3872e, roughness: 0.28, metalness: 0.88 }),
  );
  finial.position.y = 2.3;
  g.add(base, pole, banner, finial);
  return g;
}

/**
 * Interactive real-world expedition & playground props:
 * Weathered stenciled 3D-framed shipping crates, wheel-thrown terracotta Gagri water vessels,
 * anodized aluminum lab cases, hand-balanced 5-stone trail cairns, beveled architectural heritage blocks,
 * buoyant banded river barrels, and hand-stitched expedition leather balls.
 */
export function createInteractiveProps(textures: ProceduralTextureSet): InteractiveProp[] {
  const props: InteractiveProp[] = [];
  const crateMat = new THREE.MeshStandardMaterial({
    map: textures.crateFaceMap,
    normalMap: textures.crateNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    color: 0xffffff,
    roughness: 0.84,
  });
  const crateFrameMat = new THREE.MeshStandardMaterial({
    map: textures.woodMap ?? textures.crateFaceMap,
    normalMap: textures.woodNormal ?? textures.crateNormal,
    color: 0xc29869,
    roughness: 0.82,
  });
  const potMat = new THREE.MeshStandardMaterial({
    map: textures.terracottaMap ?? textures.brickMap ?? textures.crateFaceMap,
    normalMap: textures.terracottaNormal ?? textures.brickNormal ?? textures.crateNormal,
    normalScale: new THREE.Vector2(0.68, 0.68),
    roughnessMap: textures.terracottaRough ?? textures.brickRough,
    color: 0xd98765,
    roughness: 0.88,
    metalness: 0.02,
  });
  const hempMat = new THREE.MeshStandardMaterial({
    color: 0x8b7556,
    roughness: 0.94,
    metalness: 0.01,
  });
  const copperAccentMat = new THREE.MeshStandardMaterial({
    color: 0xb86f42,
    roughness: 0.34,
    metalness: 0.82,
  });
  const caseMat = new THREE.MeshStandardMaterial({
    color: 0x2b3440,
    roughness: 0.36,
    metalness: 0.68,
  });
  const cairnSlateMat = new THREE.MeshStandardMaterial({
    map: textures.rockMap ?? textures.sandstoneMap,
    normalMap: textures.rockNormal ?? textures.sandstoneNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: textures.rockRough ?? textures.sandstoneRough,
    color: 0x6b7078,
    roughness: 0.90,
  });
  const cairnGraniteMat = new THREE.MeshStandardMaterial({
    map: textures.cobbleMap ?? textures.sandstoneMap,
    normalMap: textures.cobbleNormal ?? textures.sandstoneNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    color: 0x99958c,
    roughness: 0.86,
  });
  const cairnQuartzMat = new THREE.MeshStandardMaterial({
    map: textures.sandstoneMap,
    normalMap: textures.sandstoneNormal,
    color: 0xe6e1d7,
    roughness: 0.72,
  });
  const khadaRibbonMat = new THREE.MeshStandardMaterial({
    color: 0xa62626,
    roughness: 0.84,
  });
  const blockLightMat = new THREE.MeshStandardMaterial({
    map: textures.sandstoneMap,
    color: 0xe7dfd0,
    normalMap: textures.sandstoneNormal,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughnessMap: textures.sandstoneRough,
    aoMap: textures.sandstoneAo,
    aoMapIntensity: 0.75,
    roughness: 0.76,
    metalness: 0.03,
  });
  const blockWarmMat = new THREE.MeshStandardMaterial({
    map: textures.terracottaMap ?? textures.brickMap ?? textures.sandstoneMap,
    color: 0xcc6e50,
    normalMap: textures.terracottaNormal ?? textures.brickNormal ?? textures.sandstoneNormal,
    normalScale: new THREE.Vector2(0.68, 0.68),
    roughnessMap: textures.terracottaRough ?? textures.brickRough,
    roughness: 0.80,
    metalness: 0.03,
  });
  const barrelWoodMat = new THREE.MeshStandardMaterial({
    map: textures.woodMap,
    normalMap: textures.woodNormal,
    color: 0xa67346,
    roughness: 0.8,
  });
  const barrelBandMat = new THREE.MeshStandardMaterial({
    color: 0x282d35,
    roughness: 0.40,
    metalness: 0.82,
  });
  const ballMainMat = new THREE.MeshStandardMaterial({
    map: textures.leatherBallMap ?? textures.crateFaceMap,
    normalMap: textures.leatherBallNormal ?? textures.crateNormal,
    normalScale: new THREE.Vector2(0.82, 0.82),
    roughnessMap: textures.leatherBallRough,
    color: 0xffffff,
    roughness: 0.68,
    metalness: 0.04,
  });

  interface PropPlacement {
    x: number;
    z: number;
    kind: PropKind;
    stackLayer?: number;
    baseOffsetY?: number;
    yaw?: number;
    variant?: number;
  }

  const blockH = 0.56;
  const crateH = 0.7;

  const placements: PropPlacement[] = [
    // Spawn meadow crate stack & expedition toys (strictly outside circular plaza r=7.64m & clear of all roads and kiosk)
    { x: 3.2, z: 15.8, kind: 'crate', stackLayer: 0 },
    { x: 3.95, z: 14.9, kind: 'crate', stackLayer: 0 },
    { x: 2.55, z: 14.95, kind: 'crate', stackLayer: 0 },
    { x: 3.25, z: 15.35, kind: 'crate', stackLayer: 1, baseOffsetY: crateH },
    { x: -10.2, z: 5.8, kind: 'block', stackLayer: 0, yaw: 0.22, variant: 0 },
    { x: -11.15, z: 6.0, kind: 'block', stackLayer: 0, yaw: 0.22, variant: 1 },
    { x: -10.68, z: 5.9, kind: 'block', stackLayer: 1, baseOffsetY: blockH, yaw: 0.22, variant: 0 },
    { x: 5.2, z: 14.8, kind: 'ball' },
    { x: 1.4, z: 15.6, kind: 'ball' },
    { x: 5.9, z: 13.6, kind: 'pot' },
    { x: 6.6, z: 12.7, kind: 'pot' },
    { x: -9.6, z: 7.6, kind: 'cairn' },

    // Riverbank Bruno-Simon-style stacked architectural blocks & buoyant river barrels
    { x: 20.6, z: -13.6, kind: 'block', stackLayer: 0, yaw: -0.35, variant: 0 },
    { x: 21.55, z: -13.95, kind: 'block', stackLayer: 0, yaw: -0.35, variant: 1 },
    { x: 21.08, z: -14.62, kind: 'block', stackLayer: 0, yaw: -0.35, variant: 0 },
    { x: 21.05, z: -13.78, kind: 'block', stackLayer: 1, baseOffsetY: blockH, yaw: -0.2, variant: 1 },
    { x: 21.3, z: -14.32, kind: 'block', stackLayer: 1, baseOffsetY: blockH, yaw: -0.45, variant: 0 },
    { x: 21.18, z: -14.05, kind: 'block', stackLayer: 2, baseOffsetY: blockH * 2, yaw: -0.1, variant: 0 },
    { x: 19.55, z: -17.95, kind: 'barrel' },
    { x: 20.38, z: -18.28, kind: 'barrel' },
    { x: 21.35, z: -15.65, kind: 'ball' },
    { x: 40.4, z: -20.8, kind: 'barrel' },
    { x: 41.2, z: -20.1, kind: 'crate' },

    // Temple & valley outposts
    { x: -55.6, z: -22.2, kind: 'pot' },
    { x: -56.5, z: -21.6, kind: 'pot' },
    { x: -50.5, z: 132.5, kind: 'pot' },
    { x: -51.4, z: 133.2, kind: 'pot' },
    { x: -86.8, z: 154.6, kind: 'pot' },
    { x: -97.2, z: 154.6, kind: 'pot' },
    { x: 71.5, z: -22.5, kind: 'crate' },
    { x: 72.3, z: -23.3, kind: 'crate' },
    { x: 88.5, z: -90.5, kind: 'case' },
    { x: -112.5, z: 10.5, kind: 'cairn' },
  ];

  // Center ALL geometries around (0, 0, 0) for accurate 3D rigid-body tumbling
  // 1. 28-segment wheel-thrown Gagri vessel (outer wall + rolled rim + closed inner cavity bottom)
  const potPts = [
    new THREE.Vector2(0.0, -0.31),
    new THREE.Vector2(0.20, -0.295),
    new THREE.Vector2(0.245, -0.25),
    new THREE.Vector2(0.32, -0.04),
    new THREE.Vector2(0.26, 0.12),
    new THREE.Vector2(0.175, 0.215),
    new THREE.Vector2(0.235, 0.295),
    new THREE.Vector2(0.225, 0.315),
    new THREE.Vector2(0.185, 0.312),
    new THREE.Vector2(0.145, 0.205),
    new THREE.Vector2(0.265, -0.03),
    new THREE.Vector2(0.19, -0.23),
    new THREE.Vector2(0.0, -0.255),
  ];
  const potGeo = new THREE.LatheGeometry(potPts, 28);
  potGeo.computeVertexNormals();
  const potRopeGeo = new THREE.TorusGeometry(0.182, 0.012, 8, 24);
  potRopeGeo.rotateX(Math.PI / 2);
  const potCopperRimGeo = new THREE.TorusGeometry(0.232, 0.008, 6, 24);
  potCopperRimGeo.rotateX(Math.PI / 2);

  // 2. Multi-part 3D framed shipping crate (recessed pine plank core + merged timber rails + forged iron corners)
  const crateCoreGeo = new THREE.BoxGeometry(0.652, 0.652, 0.652);
  const battenParts: THREE.BufferGeometry[] = [];
  const addBatten = (w: number, h: number, d: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
    const gPart = new THREE.BoxGeometry(w, h, d).toNonIndexed();
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
      new THREE.Vector3(1, 1, 1),
    );
    gPart.applyMatrix4(m);
    battenParts.push(gPart);
  };
  for (const s of [-1, 1]) {
    // 12 outer frame edge rails (strictly bounded within [-0.35, +0.35])
    addBatten(0.698, 0.056, 0.024, 0, 0.322, s * 0.338);
    addBatten(0.698, 0.056, 0.024, 0, -0.322, s * 0.338);
    addBatten(0.056, 0.588, 0.024, -0.322, 0, s * 0.338);
    addBatten(0.056, 0.588, 0.024, 0.322, 0, s * 0.338);
    addBatten(0.024, 0.056, 0.652, s * 0.338, 0.322, 0);
    addBatten(0.024, 0.056, 0.652, s * 0.338, -0.322, 0);
    addBatten(0.024, 0.588, 0.056, s * 0.338, 0, -0.322);
    addBatten(0.024, 0.588, 0.056, s * 0.338, 0, 0.322);
    addBatten(0.588, 0.024, 0.056, 0, s * 0.338, -0.322);
    addBatten(0.588, 0.024, 0.056, 0, s * 0.338, 0.322);
    // Diagonal timber cross-braces on all 4 side walls
    addBatten(0.72, 0.044, 0.018, 0, 0, s * 0.334, 0, 0, Math.PI / 4);
    addBatten(0.018, 0.044, 0.72, s * 0.334, 0, 0, Math.PI / 4, 0, 0);
  }
  const crateBattensGeo = mergeGeometries(battenParts, false);
  battenParts.forEach((p) => p.dispose());

  const cornerParts: THREE.BufferGeometry[] = [];
  for (const cx of [-1, 1]) {
    for (const cy of [-1, 1]) {
      for (const cz of [-1, 1]) {
        const bracket = new THREE.BoxGeometry(0.11, 0.11, 0.11).toNonIndexed();
        bracket.translate(cx * 0.296, cy * 0.296, cz * 0.296);
        cornerParts.push(bracket);
      }
    }
  }
  const crateCornersGeo = mergeGeometries(cornerParts, false);
  cornerParts.forEach((p) => p.dispose());

  // 3. Carved Heritage Newari Ashlar Masonry Block (0.88 x 0.56 x 0.62)
  //    Double-stepped recessed coffer frames + 8-petal lotus rosettes + corner pilasters + forged Lewis shackle
  const blkShape = new THREE.Shape();
  blkShape.moveTo(-0.415, -0.255);
  blkShape.lineTo(0.415, -0.255);
  blkShape.lineTo(0.415, 0.255);
  blkShape.lineTo(-0.415, 0.255);
  blkShape.closePath();
  const blockGeo = new THREE.ExtrudeGeometry(blkShape, {
    depth: 0.57,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  blockGeo.center();

  const blockReliefParts: THREE.BufferGeometry[] = [];
  const pushBoxPart = (w: number, h: number, d: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
    const p = new THREE.BoxGeometry(w, h, d).toNonIndexed();
    p.applyMatrix4(
      new THREE.Matrix4().compose(
        new THREE.Vector3(x, y, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
        new THREE.Vector3(1, 1, 1),
      ),
    );
    blockReliefParts.push(p);
  };
  for (const rz of [-1, 1]) {
    // Outer & inner stepped coffer molding frames on front/back faces
    pushBoxPart(0.70, 0.048, 0.026, 0, 0.165, rz * 0.306);
    pushBoxPart(0.70, 0.048, 0.026, 0, -0.165, rz * 0.306);
    pushBoxPart(0.048, 0.28, 0.026, -0.326, 0, rz * 0.306);
    pushBoxPart(0.048, 0.28, 0.026, 0.326, 0, rz * 0.306);
    pushBoxPart(0.56, 0.032, 0.020, 0, 0.115, rz * 0.312);
    pushBoxPart(0.56, 0.032, 0.020, 0, -0.115, rz * 0.312);
    pushBoxPart(0.032, 0.20, 0.020, -0.264, 0, rz * 0.312);
    pushBoxPart(0.032, 0.20, 0.020, 0.264, 0, rz * 0.312);
    // Central carved 8-petal lotus medallion boss
    for (let pt = 0; pt < 4; pt++) {
      pushBoxPart(0.16, 0.036, 0.022, 0, 0, rz * 0.314, 0, 0, (pt * Math.PI) / 4);
    }
    const bossRing = new THREE.CylinderGeometry(0.062, 0.068, 0.024, 12).toNonIndexed();
    bossRing.rotateX(Math.PI / 2);
    bossRing.translate(0, 0, rz * 0.316);
    blockReliefParts.push(bossRing);
  }
  for (const rx of [-1, 1]) {
    // Stepped side-cheek coffer molding + diamond boss
    pushBoxPart(0.024, 0.046, 0.48, rx * 0.436, 0.16, 0);
    pushBoxPart(0.024, 0.046, 0.48, rx * 0.436, -0.16, 0);
    pushBoxPart(0.024, 0.28, 0.046, rx * 0.436, 0, -0.217);
    pushBoxPart(0.024, 0.28, 0.046, rx * 0.436, 0, 0.217);
    pushBoxPart(0.022, 0.11, 0.11, rx * 0.440, 0, 0, Math.PI / 4, 0, 0);
  }
  // Corner chamfered rustication bands
  for (const cx of [-0.415, 0.415]) {
    for (const cz of [-0.285, 0.285]) {
      pushBoxPart(0.045, 0.46, 0.045, cx, 0, cz);
    }
  }
  const blockReliefGeo = mergeGeometries(blockReliefParts, false);
  blockReliefParts.forEach((p) => p.dispose());

  // Top forged-iron Lewis lifting collar + bolts + raised shackle loop
  const lewisIronParts: THREE.BufferGeometry[] = [];
  const lPlate = new THREE.BoxGeometry(0.20, 0.022, 0.11).toNonIndexed();
  lPlate.translate(0, 0.282, 0);
  const lCollar = new THREE.BoxGeometry(0.11, 0.026, 0.06).toNonIndexed();
  lCollar.translate(0, 0.294, 0);
  const lEye = new THREE.TorusGeometry(0.036, 0.011, 6, 12).toNonIndexed();
  lEye.translate(0, 0.322, 0);
  lewisIronParts.push(lPlate, lCollar, lEye);
  for (const bx of [-0.072, 0.072]) {
    const lBolt = new THREE.CylinderGeometry(0.013, 0.013, 0.028, 6).toNonIndexed();
    lBolt.translate(bx, 0.298, 0);
    lewisIronParts.push(lBolt);
  }
  const blockLewisAssemblyGeo = mergeGeometries(lewisIronParts, false);
  lewisIronParts.forEach((p) => p.dispose());

  // 4. Sculpted river-cobble geometry + Coopered Oak Barrel (bowed stave body, stave ribs, 4 riveted hoops, bung & drop handles)
  const cobbleBaseGeo = new THREE.IcosahedronGeometry(1, 1);

  const barrelLathePts = [
    new THREE.Vector2(0.0, -0.348),
    new THREE.Vector2(0.246, -0.348),
    new THREE.Vector2(0.254, -0.388),
    new THREE.Vector2(0.278, -0.388),
    new THREE.Vector2(0.292, -0.28),
    new THREE.Vector2(0.314, -0.14),
    new THREE.Vector2(0.324, 0.0),
    new THREE.Vector2(0.314, 0.14),
    new THREE.Vector2(0.292, 0.28),
    new THREE.Vector2(0.278, 0.388),
    new THREE.Vector2(0.254, 0.388),
    new THREE.Vector2(0.246, 0.348),
    new THREE.Vector2(0.0, 0.348),
  ];
  const barrelBodyGeo = new THREE.LatheGeometry(barrelLathePts, 28);
  barrelBodyGeo.computeVertexNormals();

  // Recessed head cross-battens + 16 raised coopered stave seams + bung plug
  const barrelWoodTrimParts: THREE.BufferGeometry[] = [];
  for (const hy of [-0.354, 0.354]) {
    const batten = new THREE.BoxGeometry(0.45, 0.022, 0.075).toNonIndexed();
    batten.translate(0, hy, 0);
    barrelWoodTrimParts.push(batten);
    for (const ps of [-0.11, 0.11]) {
      const seam = new THREE.BoxGeometry(0.44, 0.010, 0.012).toNonIndexed();
      seam.translate(0, hy, ps);
      barrelWoodTrimParts.push(seam);
    }
  }
  const staveCount = 16;
  for (let sv = 0; sv < staveCount; sv++) {
    const sa = (sv / staveCount) * Math.PI * 2;
    const staveRib = new THREE.CylinderGeometry(0.011, 0.011, 0.72, 4).toNonIndexed();
    staveRib.scale(1.2, 1.0, 0.55);
    staveRib.rotateY(-sa);
    staveRib.translate(Math.cos(sa) * 0.305, 0, Math.sin(sa) * 0.305);
    barrelWoodTrimParts.push(staveRib);
  }
  const bungPlug = new THREE.CylinderGeometry(0.028, 0.024, 0.036, 10).toNonIndexed();
  bungPlug.rotateZ(Math.PI / 2);
  bungPlug.translate(0.326, 0.0, 0.0);
  barrelWoodTrimParts.push(bungPlug);
  const barrelTrimGeo = mergeGeometries(barrelWoodTrimParts, false);
  barrelWoodTrimParts.forEach((p) => p.dispose());

  // 4 forged iron barrel hoops (2 chime hoops + 2 bilge hoops) with dome rivets & side drop handles
  const barrelIronParts: THREE.BufferGeometry[] = [];
  const hoopSpecs = [
    { y: 0.305, r: 0.289, h: 0.044 },
    { y: 0.125, r: 0.318, h: 0.040 },
    { y: -0.125, r: 0.318, h: 0.040 },
    { y: -0.305, r: 0.289, h: 0.044 },
  ];
  for (const hs of hoopSpecs) {
    const band = new THREE.CylinderGeometry(hs.r, hs.r, hs.h, 28, 1, true).toNonIndexed();
    band.translate(0, hs.y, 0);
    const bandOuter = new THREE.TorusGeometry(hs.r, 0.010, 6, 28).toNonIndexed();
    bandOuter.rotateX(Math.PI / 2);
    bandOuter.translate(0, hs.y, 0);
    barrelIronParts.push(band, bandOuter);
    for (let rv = 0; rv < 10; rv++) {
      const ra = (rv / 10) * Math.PI * 2;
      const rivet = new THREE.SphereGeometry(0.011, 5, 4).toNonIndexed();
      rivet.translate(Math.cos(ra) * (hs.r + 0.006), hs.y, Math.sin(ra) * (hs.r + 0.006));
      barrelIronParts.push(rivet);
    }
  }
  const bungCollar = new THREE.TorusGeometry(0.030, 0.007, 6, 12).toNonIndexed();
  bungCollar.rotateY(Math.PI / 2);
  bungCollar.translate(0.323, 0, 0);
  barrelIronParts.push(bungCollar);
  for (const hSide of [-1, 1]) {
    const hPlate = new THREE.BoxGeometry(0.022, 0.075, 0.085).toNonIndexed();
    hPlate.translate(0, 0.03, hSide * 0.324);
    const hRing = new THREE.TorusGeometry(0.038, 0.009, 6, 12).toNonIndexed();
    hRing.translate(0, 0.0, hSide * 0.335);
    barrelIronParts.push(hPlate, hRing);
  }
  const barrelIronGeo = mergeGeometries(barrelIronParts, false);
  barrelIronParts.forEach((p) => p.dispose());

  const ballGeo = new THREE.SphereGeometry(0.34, 28, 22);
  const ballSeamParts: THREE.BufferGeometry[] = [];
  for (const [rx, ry, rz] of [
    [0, 0, 0],
    [Math.PI / 2, 0, 0],
    [0, Math.PI / 2, 0],
  ] as Array<[number, number, number]>) {
    const seam = new THREE.TorusGeometry(0.340, 0.0085, 6, 28).toNonIndexed();
    seam.rotateX(rx);
    seam.rotateY(ry);
    seam.rotateZ(rz);
    ballSeamParts.push(seam);
  }
  const ballSeamGeo = mergeGeometries(ballSeamParts, false);
  ballSeamParts.forEach((p) => p.dispose());

  placements.forEach((pl, idx) => {
    const g = new THREE.Group();
    const visualGroup = new THREE.Group();
    const hitMeshes: THREE.Object3D[] = [];

    let shape: PropShape = 'box';
    let halfExtentX = 0.35;
    let halfHeight = 0.35;
    let halfExtentZ = 0.35;
    let halfWidth = 0.35;
    let radius = 0.5;
    let mass = 1.0;
    let restitution = 0.35;
    let friction = 0.75;
    let buoyancy = 0;

    if (pl.kind === 'crate') {
      const coreMesh = new THREE.Mesh(crateCoreGeo, crateMat);
      coreMesh.castShadow = true;
      coreMesh.receiveShadow = true;
      const battensMesh = new THREE.Mesh(crateBattensGeo, crateFrameMat);
      battensMesh.castShadow = true;
      battensMesh.receiveShadow = true;
      const cornersMesh = new THREE.Mesh(crateCornersGeo, barrelBandMat);
      cornersMesh.castShadow = true;
      visualGroup.add(coreMesh, battensMesh, cornersMesh);
      shape = 'box';
      halfExtentX = 0.35;
      halfHeight = 0.35;
      halfExtentZ = 0.35;
      halfWidth = 0.35;
      radius = 0.49;
      mass = 1.0;
      restitution = 0.32;
      friction = 0.76;
      buoyancy = 1.18;
    } else if (pl.kind === 'block') {
      const blkMat = pl.variant === 1 ? blockWarmMat : blockLightMat;
      const mesh = new THREE.Mesh(blockGeo, blkMat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const relief = new THREE.Mesh(blockReliefGeo, blkMat);
      relief.castShadow = true;
      relief.receiveShadow = true;
      const lewis = new THREE.Mesh(blockLewisAssemblyGeo, barrelBandMat);
      lewis.castShadow = true;
      visualGroup.add(mesh, relief, lewis);
      shape = 'box';
      halfExtentX = 0.44;
      halfHeight = 0.28;
      halfExtentZ = 0.31;
      halfWidth = 0.44;
      radius = 0.52;
      mass = 1.35;
      restitution = 0.28;
      friction = 0.82;
      buoyancy = 0;
    } else if (pl.kind === 'pot') {
      const mesh = new THREE.Mesh(potGeo, potMat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const neckCord = new THREE.Mesh(potRopeGeo, hempMat);
      neckCord.position.y = 0.205;
      const rimBand = new THREE.Mesh(potCopperRimGeo, copperAccentMat);
      rimBand.position.y = 0.305;
      visualGroup.add(mesh, neckCord, rimBand);
      shape = 'cylinder';
      halfExtentX = 0.32;
      halfHeight = 0.31;
      halfExtentZ = 0.32;
      halfWidth = 0.32;
      radius = 0.38;
      mass = 0.85;
      restitution = 0.26;
      friction = 0.78;
      buoyancy = 0;
    } else if (pl.kind === 'cairn') {
      const stones: Array<{
        x: number;
        y: number;
        z: number;
        sx: number;
        sy: number;
        sz: number;
        ry: number;
        mat: THREE.Material;
      }> = [
        { x: 0.0, y: -0.235, z: 0.0, sx: 0.31, sy: 0.09, sz: 0.28, ry: 0.2, mat: cairnSlateMat },
        { x: -0.02, y: -0.105, z: 0.015, sx: 0.25, sy: 0.075, sz: 0.23, ry: 1.1, mat: cairnGraniteMat },
        { x: 0.022, y: 0.02, z: -0.01, sx: 0.20, sy: 0.068, sz: 0.19, ry: 2.3, mat: cairnQuartzMat },
        { x: -0.012, y: 0.135, z: 0.01, sx: 0.145, sy: 0.056, sz: 0.14, ry: 0.7, mat: cairnSlateMat },
        { x: 0.004, y: 0.245, z: 0.0, sx: 0.095, sy: 0.075, sz: 0.088, ry: 1.8, mat: cairnQuartzMat },
      ];
      for (const st of stones) {
        const sm = new THREE.Mesh(cobbleBaseGeo, st.mat);
        sm.position.set(st.x, st.y, st.z);
        sm.scale.set(st.sx, st.sy, st.sz);
        sm.rotation.y = st.ry;
        sm.castShadow = true;
        sm.receiveShadow = true;
        visualGroup.add(sm);
      }
      const khada = new THREE.Mesh(new THREE.TorusGeometry(0.188, 0.014, 6, 20), khadaRibbonMat);
      khada.rotation.x = Math.PI / 2;
      khada.position.set(0.022, 0.02, -0.01);
      visualGroup.add(khada);
      shape = 'cylinder';
      halfExtentX = 0.32;
      halfHeight = 0.325;
      halfExtentZ = 0.32;
      halfWidth = 0.32;
      radius = 0.38;
      mass = 1.6;
      restitution = 0.22;
      friction = 0.88;
      buoyancy = 0;
    } else if (pl.kind === 'barrel') {
      const body = new THREE.Mesh(barrelBodyGeo, barrelWoodMat);
      body.castShadow = true;
      body.receiveShadow = true;
      const woodTrim = new THREE.Mesh(barrelTrimGeo, crateFrameMat);
      woodTrim.castShadow = true;
      woodTrim.receiveShadow = true;
      const ironHardware = new THREE.Mesh(barrelIronGeo, barrelBandMat);
      ironHardware.castShadow = true;
      visualGroup.add(body, woodTrim, ironHardware);
      shape = 'cylinder';
      halfExtentX = 0.325;
      halfHeight = 0.39;
      halfExtentZ = 0.325;
      halfWidth = 0.325;
      radius = 0.4;
      mass = 1.1;
      restitution = 0.42;
      friction = 0.62;
      buoyancy = 1.35;
    } else if (pl.kind === 'ball') {
      const sphere = new THREE.Mesh(ballGeo, ballMainMat);
      sphere.castShadow = true;
      sphere.receiveShadow = true;
      const seams = new THREE.Mesh(ballSeamGeo, hempMat);
      const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.014, 8), copperAccentMat);
      valve.position.y = 0.338;
      visualGroup.add(sphere, seams, valve);
      shape = 'sphere';
      halfExtentX = 0.34;
      halfHeight = 0.34;
      halfExtentZ = 0.34;
      halfWidth = 0.34;
      radius = 0.36;
      mass = 0.55;
      restitution = 0.78;
      friction = 0.45;
      buoyancy = 1.6;
    } else {
      // Multi-part rugged field equipment case (ribbed lower shell, beveled lid, rubber corner bumpers, metallic latches, carry handle)
      const lowerShell = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.28, 0.44), caseMat);
      lowerShell.position.y = -0.07;
      lowerShell.castShadow = true;
      lowerShell.receiveShadow = true;
      const upperLid = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.13, 0.46), caseMat);
      upperLid.position.y = 0.14;
      upperLid.castShadow = true;
      upperLid.receiveShadow = true;
      const latchMat = barrelBandMat;
      const latchL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.03), latchMat);
      latchL.position.set(-0.18, 0.06, 0.235);
      const latchR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.03), latchMat);
      latchR.position.set(0.18, 0.06, 0.235);
      const handleGrip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.035, 0.05), latchMat);
      handleGrip.position.set(0, 0.04, 0.255);
      const ribGeo = new THREE.BoxGeometry(0.56, 0.02, 0.04);
      for (const rz of [-0.13, 0, 0.13]) {
        const rib = new THREE.Mesh(ribGeo, barrelBandMat);
        rib.position.set(0, 0.21, rz);
        visualGroup.add(rib);
      }
      visualGroup.add(lowerShell, upperLid, latchL, latchR, handleGrip);
      shape = 'box';
      halfExtentX = 0.31;
      halfHeight = 0.21;
      halfExtentZ = 0.23;
      halfWidth = 0.31;
      radius = 0.4;
      mass = 0.95;
      restitution = 0.38;
      friction = 0.72;
      buoyancy = 0.9;
    }

    const quat = new THREE.Quaternion();
    if (typeof pl.yaw === 'number') {
      quat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), pl.yaw);
      visualGroup.quaternion.copy(quat);
    }

    visualGroup.position.y = halfHeight;
    visualGroup.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.layers.enable(3);
        child.userData.propIndex = idx;
        hitMeshes.push(child);
      }
    });

    const contact = makeShadowDisc(Math.max(0.54, radius * 1.15), textures.contactShadowMap);
    g.add(visualGroup, contact);
    g.userData.isInteractiveProp = true;
    const stackLayer = pl.stackLayer ?? 0;
    const baseOffsetY = pl.baseOffsetY ?? 0;
    if (stackLayer === 0) {
      g.userData.snapCategory = 'pot';
    }

    const y = getSurfaceHeightAt(pl.x, pl.z) + baseOffsetY;
    g.position.set(pl.x, y, pl.z);

    props.push({
      mesh: g,
      visualGroup,
      hitMeshes,
      kind: pl.kind,
      shape,
      mass,
      restitution,
      friction,
      buoyancy,
      x: pl.x,
      y,
      z: pl.z,
      vx: 0,
      vy: 0,
      vz: 0,
      quat,
      angVel: new THREE.Vector3(),
      rotX: 0,
      rotZ: 0,
      rotVelX: 0,
      rotVelZ: 0,
      radius,
      halfExtentX,
      halfHeight,
      halfExtentZ,
      halfWidth,
      stackLayer,
      baseOffsetY,
      inWater: false,
      splashCooldown: 0,
    });
  });

  return props;
}
