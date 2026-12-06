import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { LANDMARKS } from '../data/portfolioData';
import {
  PASHUPATI_CHAUTARA_TREES,
  PASHUPATI_COMPLEX,
  PASHUPATI_INTERACTIVE_SPOTS,
  PASHUPATI_SHIKHARA_POSITIONS,
  getPashupatiBagmatiBridgeDeckY,
  getPashupatiSeparationMetrics,
  getPashupatinathSurfaceY,
  getPashupatinathWaterAt,
  isPashupatinathWalkable,
} from './pashupatinathData';
import {
  OUTER_TEMPLE_ARTIFACT_SPOTS,
  clampToWalkable,
  computeContextualWorldAction,
  getFootstepSurfaceKind,
  getRiverCenterX,
  getSurfaceHeightAt,
  isWalkablePosition,
} from './worldLogic';
import { StaticPhysicsWorld, sanitizeSceneGeometry } from './physicsBvh';
import { ProceduralTextureSet } from './proceduralTextures';
import { createAnimatedRiver } from './mountainAndTerrain';
import { createPashupatinathComplex } from './pashupatinathComplex';
import { buildPashupatinathMainPagoda } from './pashupatinathTemple';
import { getPashupatinathMaterials } from './pashupatinathTextures';
import {
  buildDetailedBrassDeepstambha,
  buildDetailedStoneDeepstambha,
} from './pashupatinathDeepstambha';
import { buildDetailedDhungeDhara } from './pashupatinathDhungeDhara';
import { buildDetailedShikharaShrine } from './pashupatinathShikhara';
import { buildDetailedTrishulMonument } from './pashupatinathTrishul';
import { buildDetailedGoldenNandiMonument } from './pashupatinathNandiCraft';
import { buildPashupatinathWestGate } from './pashupatinathWestGate';
import { buildPashupatinathBagmati } from './pashupatinathBagmati';
import {
  buildDetailedAryaghatStepsAndPlatforms,
  buildDetailedBagmatiOverlookParapet,
  buildDetailedBagmatiPatiSattal,
} from './pashupatinathBagmatiCraft';
import {
  buildBagmatiAaratiCandelabra,
  buildBagmatiAaratiTerrace,
  buildDetailedBagmatiBridge,
  buildDetailedSleshmantakForest,
  getBagmatiPrecinctMaterials,
} from './pashupatinathBagmatiBridgeCraft';
import {
  buildDetailedEastBankGhatAndTerrace,
  buildPandraShivalayaRow,
} from './pashupatinathPandraShivalaya';
import { buildPashupatinathGatesAndFence } from './pashupatinathGatesAndFence';
import {
  buildDetailedPerimeterFence,
  buildEastBankPerimeterFence,
} from './pashupatinathFenceCraft';
import { buildDetailedNorthSouthGate } from './pashupatinathNsGateCraft';
import {
  buildDetailedCourtyardPigeons,
  buildDetailedGheeLampRack,
  buildDetailedGhantaPavilion,
  updateCourtyardPigeons,
} from './pashupatinathCourtyardCraft';
import { buildPashupatinathCourtyard } from './pashupatinathCourtyard';
import { buildDetailedVasukiNathPagoda } from './pashupatinathVasukiCraft';
import { triggerPigeonNesting } from './pigeonBehavior';
import {
  buildCarvedAnkhiJhyaWindow,
  buildCarvedTundalStrut,
  buildDetailedTempleStairway,
  buildGuardianPlinthElephant,
  buildGwakhapDiyoNiche,
  buildSculptedDvarapala,
  createTempleStairSharedCache,
} from './pashupatinathTempleCraft';
import {
  buildDetailedStairwayPujaThali,
  buildPurnaKalashPanchaRatna,
  buildSculptedNewelMakaraCorbel,
} from './pashupatinathTempleDetails';
import {
  buildCofferedSanctumCeiling,
  buildDetailedChaturmukhaShivaLingamAssembly,
  buildDetailedGarbhagrihaRailing,
  buildInteriorPortalSconce,
  buildSanctuaryCornerGhantaBell,
  buildSanctumFloorMandalaAndOfferings,
  buildSanctumOctagonalPillar,
  getGarbhagrihaMaterials,
} from './pashupatinathGarbhagrihaCraft';
import {
  BirdNestSoundEvent,
  MonkeySoundEvent,
  TreeSoundEvent,
  buildDetailedChautaraTree,
  buildDetailedCourtyardMonkeys,
  buildHyperDetailedBirdNest,
  updateCourtyardTreesSpatialAudio,
} from './pashupatinathNatureCraft';
import { soundEngine } from './soundEngine';

test('Pashupatinath Temple Complex is relocated >= 160m from both Janaki Mandir and Lumbini', () => {
  const { toJanakiMeters, toLumbiniMeters } = getPashupatiSeparationMetrics(LANDMARKS);
  assert.ok(
    toJanakiMeters >= 160,
    `Expected Pashupatinath -> Janaki separation >= 160m, got ${toJanakiMeters.toFixed(1)}m`,
  );
  assert.ok(
    toLumbiniMeters >= 160,
    `Expected Pashupatinath -> Lumbini separation >= 160m, got ${toLumbiniMeters.toFixed(1)}m`,
  );

  const janaki = LANDMARKS.find((l) => l.id === 'janaki-mandir');
  assert.ok(janaki);
  const janakiSouthWallZ = janaki.position.z + 57.5; // 149.5
  const wallGapMeters = PASHUPATI_COMPLEX.minZ - janakiSouthWallZ;
  assert.ok(
    wallGapMeters >= 80,
    `Expected Pashupatinath -> Janaki wall-to-wall gap >= 80m (like Janaki-Lumbini), got ${wallGapMeters.toFixed(1)}m`,
  );

  const pashupati = LANDMARKS.find((l) => l.id === 'kathmandu-stupa');
  assert.ok(pashupati, 'Pashupatinath landmark entry must exist');
  assert.equal(pashupati.position.x, PASHUPATI_COMPLEX.centerX);
  assert.equal(pashupati.position.z, PASHUPATI_COMPLEX.centerZ);
  assert.ok(pashupati.approachOffset, 'Pashupatinath approachOffset must be defined');
  assert.equal(pashupati.position.x + pashupati.approachOffset.x, -92);
  assert.equal(pashupati.position.z + pashupati.approachOffset.z, 300);
  assert.equal(pashupati.zoneName, 'Pashupatinath Sacred Precinct');
  assert.equal(getRiverCenterX(PASHUPATI_COMPLEX.centerZ), PASHUPATI_COMPLEX.riverCenterX);
});

test('West Plaza spawn, Paschim Dwar, Courtyard, 4 Cardinal Stairways, Pradakshina Gallery, Bagmati Bridge & East Bank are cleanly walkable', () => {
  const c = PASHUPATI_COMPLEX;

  // 1. Teleport spawn on Western Approach Plaza -> open Paschim Dwar -> Pashupati Chowk
  for (let x = -92; x <= -52; x += 1) {
    assert.equal(isWalkablePosition(x, 300), true, `Expected western approach at x=${x}, z=300 to be walkable`);
    const y = getSurfaceHeightAt(x, 300);
    assert.ok(Math.abs(y - c.courtyardY) < 0.05, `Expected courtyard stone slab Y=${c.courtyardY} at x=${x}, got ${y}`);
    assert.equal(getFootstepSurfaceKind(x, 300), 'stone');
  }

  // 2. Walk around Golden Nandi pedestal & flanking Deepstambhas (off-axis at z=294), while Deepstambha pillar at z=296.4 blocks
  assert.equal(isWalkablePosition(PASHUPATI_INTERACTIVE_SPOTS.nandiPedestalCenter.x, 294), true);
  assert.equal(isWalkablePosition(PASHUPATI_INTERACTIVE_SPOTS.nandiPedestalCenter.x, 296.4), false);

  // 3. Climb all 4 cardinal Peti stairways smoothly from courtyard (0.35m) to upper deck (2.15m)
  // West stairway
  const westStairLow = getPashupatinathSurfaceY(c.centerX - 12.8, c.centerZ) ?? -1;
  const westStairMid = getPashupatinathSurfaceY(c.centerX - 11.6, c.centerZ) ?? -1;
  const westStairTop = getPashupatinathSurfaceY(c.centerX - 10.2, c.centerZ) ?? -1;
  assert.ok(westStairLow < westStairMid && westStairMid < westStairTop);
  assert.ok(Math.abs(westStairTop - c.plinthDeckY) < 0.05);

  // Walk through all 4 open cardinal silver doors into Pradakshina gallery (±4.2m)
  assert.equal(isPashupatinathWalkable(c.centerX - 7.4, c.centerZ), true, 'West sanctum portal open');
  assert.equal(isPashupatinathWalkable(c.centerX + 7.4, c.centerZ), true, 'East sanctum portal open');
  assert.equal(isPashupatinathWalkable(c.centerX, c.centerZ - 7.4), true, 'North sanctum portal open');
  assert.equal(isPashupatinathWalkable(c.centerX, c.centerZ + 7.4), true, 'South sanctum portal open');

  // Pradakshina circumambulation gallery corridor on all 4 sides around Garbhagriha railing
  for (const [gx, gz] of [
    [c.centerX - 4.0, c.centerZ],
    [c.centerX + 4.0, c.centerZ],
    [c.centerX, c.centerZ - 4.0],
    [c.centerX, c.centerZ + 4.0],
  ]) {
    assert.equal(isWalkablePosition(gx, gz), true, `Expected Pradakshina corridor (${gx}, ${gz}) to be walkable`);
    assert.equal(getSurfaceHeightAt(gx, gz), c.plinthDeckY);
  }

  // 4. Eastern Bagmati Aarati Terrace & Arched Bridge & East Bank Pandra Shivalaya
  assert.equal(isWalkablePosition(PASHUPATI_INTERACTIVE_SPOTS.aaratiTerraceCenter.x, c.centerZ), true);
  const bridgeEndY = getPashupatiBagmatiBridgeDeckY(c.bridgeMinX);
  const bridgeMidY = getPashupatiBagmatiBridgeDeckY((c.bridgeMinX + c.bridgeMaxX) * 0.5);
  assert.ok(bridgeMidY > bridgeEndY + 1.0, 'Arched bridge center must rise above river banks');
  for (let bx = Math.ceil(c.bridgeMinX); bx <= Math.floor(c.bridgeMaxX); bx += 2) {
    assert.equal(isWalkablePosition(bx, c.bridgeCenterZ), true, `Bridge deck x=${bx} walkable`);
    assert.equal(getPashupatinathWaterAt(bx, c.bridgeCenterZ), null, 'Bridge deck must not register as wading in water');
  }
  for (const ez of [268, c.centerZ, 332]) {
    assert.equal(isWalkablePosition(46, ez), true, `East bank promenade z=${ez} walkable`);
    assert.equal(getSurfaceHeightAt(46, ez), c.eastBankY, `East bank z=${ez} at eastBankY`);
  }
  for (const grassZ of [246, 354]) {
    const sy = getSurfaceHeightAt(46, grassZ);
    assert.ok(Math.abs(sy - 0.25) < 0.02, `Reclaimed East Bank flank z=${grassZ} should return to forest grass 0.25m, got ${sy}`);
  }
  assert.equal(isWalkablePosition(74, c.centerZ), true, 'Sleshmantak Forest walkable');

  // 5. Ground-level alignment matching Janaki Mandir & Lumbini (0.25m surrounding parkland) + smooth North/West avenues + submerged ghat toes
  assert.ok(Math.abs(c.courtyardY - 0.28) < 0.02, 'Courtyard sits flush at ground level (0.28m)');
  for (const [ax, az, label] of [
    [-28, 224, 'North Gate approach'],
    [-28, 234, 'North Gate apron'],
    [-92, 300, 'West Plaza approach'],
    [-28, 374, 'South Gate approach'],
  ] as Array<[number, number, string]>) {
    const sy = getSurfaceHeightAt(ax, az);
    assert.ok(Math.abs(sy - 0.25) <= 0.06, `${label} (${ax},${az}) sits near ground level 0.25m, got ${sy}`);
  }
  // Verify North Gate avenue never hits a sudden cliff (>0.12m per 2m step)
  let prevNorthY = getSurfaceHeightAt(-28, 170);
  for (let z = 172; z <= 238; z += 2) {
    const curY = getSurfaceHeightAt(-28, z);
    assert.ok(Math.abs(curY - prevNorthY) < 0.12, `Sudden ground jump on North avenue at z=${z}: ${prevNorthY} -> ${curY}`);
    prevNorthY = curY;
  }
  // Verify West & East ghats descend smoothly below -0.34m water while leaving >= 9m clear river width
  const westGhatToe = getPashupatinathSurfaceY(29.55, 265);
  const eastGhatToe = getPashupatinathSurfaceY(38.75, 265);
  assert.ok(westGhatToe !== null && westGhatToe < c.riverWaterY, `West ghat bottom step must submerge under river water, got ${westGhatToe}`);
  assert.ok(eastGhatToe !== null && eastGhatToe < c.riverWaterY, `East ghat bottom step must submerge under river water, got ${eastGhatToe}`);
});

test('Solid walls, perimeter fence, Garbhagriha railing, monuments, Pandra Shivalaya & deep Bagmati River block walk-through', () => {
  const c = PASHUPATI_COMPLEX;

  // Perimeter fence blocks off-gate crossing
  assert.equal(isWalkablePosition(c.minX, c.centerZ + 18), false, 'West fence panel blocks crossing');
  assert.equal(isWalkablePosition(c.centerX + 18, c.minZ), false, 'North fence panel blocks crossing');
  assert.equal(isWalkablePosition(c.centerX - 18, c.maxZ), false, 'South fence panel blocks crossing');
  // North & South gate openings stay open
  assert.equal(isWalkablePosition(c.northGateCenterX, c.minZ), true, 'North gate open');
  assert.equal(isWalkablePosition(c.southGateCenterX, c.maxZ), true, 'South gate open');

  // Plinth sheer corner drop & solid sanctum walls off-doorway
  assert.equal(isPashupatinathWalkable(c.centerX - 11.4, c.centerZ - 7.5), false, 'Sheer Peti drop blocked off-stair');
  assert.equal(isPashupatinathWalkable(c.centerX - 7.3, c.centerZ - 4.5), false, 'Sanctum brick wall blocked off-door');

  // Central Garbhagriha railing + Chaturmukha Lingam pedestal solid
  assert.equal(isPashupatinathWalkable(c.centerX, c.centerZ), false, 'Shiva Lingam core solid');

  // Golden Nandi, Trishul, Shikhara, Pandra Shivalaya solid
  assert.equal(isPashupatinathWalkable(PASHUPATI_INTERACTIVE_SPOTS.nandiPedestalCenter.x, c.centerZ), false);
  assert.equal(isPashupatinathWalkable(PASHUPATI_INTERACTIVE_SPOTS.trishulMonumentCenter.x, PASHUPATI_INTERACTIVE_SPOTS.trishulMonumentCenter.z), false);
  assert.equal(isPashupatinathWalkable(48.0, 274), false, 'Pandra Shivalaya dome solid');

  // Bagmati deep water blocks non-bridge wading & streams downstream (+Z)
  assert.equal(isWalkablePosition(c.riverCenterX, c.centerZ + 22), false, 'Deep Bagmati channel blocks non-bridge crossing');
  const riverSample = getPashupatinathWaterAt(c.riverCenterX, c.centerZ + 22);
  assert.ok(riverSample && riverSample.inWater && riverSample.flowZ > 1.0);
});

test('Contextual [E] interactions trigger cleanly for Shiva Lingam, Golden Nandi, Ghee-Lamp Racks & Bagmati Aarati', () => {
  const lm = LANDMARKS.find((l) => l.id === 'kathmandu-stupa') ?? null;

  // Inside Garbhagriha Pradakshina corridor -> Offer Bel Leaf & Inspect Lingam
  const lingamAct = computeContextualWorldAction(
    PASHUPATI_COMPLEX.centerX - 4.0,
    PASHUPATI_COMPLEX.centerZ,
    lm,
    [],
    [],
    [],
    [],
  );
  assert.equal(lingamAct?.kind, 'inspect-shiva-lingam');

  // Near Golden Nandi -> Inspect Golden Nandi
  const nandiAct = computeContextualWorldAction(
    PASHUPATI_INTERACTIVE_SPOTS.nandiPedestalCenter.x - 3.6,
    PASHUPATI_COMPLEX.centerZ,
    lm,
    [],
    [],
    [],
    [],
  );
  assert.equal(nandiAct?.kind, 'inspect-golden-nandi');

  // Near North Ghee-Lamp Rack -> Light then Extinguish/Trim toggle
  const rack0 = PASHUPATI_INTERACTIVE_SPOTS.gheeLampRacks[0];
  const lampUnlit = computeContextualWorldAction(
    rack0.x - 1.8,
    rack0.z,
    lm,
    [],
    [],
    [],
    [],
    [],
    { gheeLampRacks: [{ x: rack0.x, z: rack0.z, lit: false }] },
  );
  assert.equal(lampUnlit?.kind, 'light-pashupati-lamps');
  assert.match(lampUnlit?.label ?? '', /Light/i);

  const lampLit = computeContextualWorldAction(
    rack0.x - 1.8,
    rack0.z,
    lm,
    [],
    [],
    [],
    [],
    [],
    { gheeLampRacks: [{ x: rack0.x, z: rack0.z, lit: true }] },
  );
  assert.equal(lampLit?.kind, 'light-pashupati-lamps');
  assert.match(lampLit?.label ?? '', /Trim/i);

  // Near Eastern Bagmati Aarati Terrace -> Perform Bagmati Sandhya Aarati
  const aarati = PASHUPATI_INTERACTIVE_SPOTS.aaratiTerraceCenter;
  const aaratiAct = computeContextualWorldAction(aarati.x, aarati.z, lm, [], [], [], []);
  assert.equal(aaratiAct?.kind, 'perform-bagmati-aarati');
});

test('createPashupatinathComplex builds full 108m x 124m+ geometry, 26m pagoda, 88+ swinging bells & interactive hooks', () => {
  const textures = {} as unknown as ProceduralTextureSet;
  const built = createPashupatinathComplex(textures);

  built.group.updateMatrixWorld(true);
  const bbox = new THREE.Box3().setFromObject(built.group);
  const size = new THREE.Vector3();
  bbox.getSize(size);

  assert.ok(size.x >= 108, `Expected complex X span >= 108m (includes Bagmati & Sleshmantak), got ${size.x.toFixed(1)}`);
  assert.ok(size.z >= 124, `Expected complex Z span >= 124m, got ${size.z.toFixed(1)}`);
  assert.ok(bbox.max.y >= 25.5, `Expected Main Pagoda Gajur apex >= 25.5m, got ${bbox.max.y.toFixed(2)}m`);

  const bells = built.group.userData.templeBells as THREE.Group[] | undefined;
  assert.ok(Array.isArray(bells) && bells.length >= 4, `Expected >= 4 interactive swinging bells, got ${bells?.length}`);
  const kinkiniObj = built.group.getObjectByName('PashupatiKinkiniBells') as THREE.InstancedMesh | undefined;
  assert.ok(kinkiniObj instanceof THREE.InstancedMesh && kinkiniObj.count === 88, 'Expected 88 InstancedMesh Kinkini roof bells');
  assert.ok(built.animatedNodes.length >= 3, 'Expected animated river, sanctum & wildlife controllers');
  assert.ok(built.cameraOccluders && built.cameraOccluders.length > 0, 'Expected pagoda camera occluders');

  assert.ok(built.group.userData.lingamHitTarget instanceof THREE.Mesh);
  assert.ok(built.group.userData.nandiHitTarget instanceof THREE.Mesh);
  assert.ok(Array.isArray(built.group.userData.gheeLampHitTargets) && built.group.userData.gheeLampHitTargets.length === 2);
  assert.ok(built.group.userData.aaratiHitTarget instanceof THREE.Mesh);

  // Confirm no duplicate synthetic river plane is generated inside Pashupatinath (Garbhagriha volumetric light beam uses ShaderMaterial)
  let fakeRiverPlaneCount = 0;
  built.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      const mat = obj.material as THREE.ShaderMaterial | undefined;
      if (mat && mat.uniforms && 'uFlowSpeed' in mat.uniforms) {
        fakeRiverPlaneCount++;
      } else if (obj.geometry instanceof THREE.PlaneGeometry) {
        obj.geometry.computeBoundingBox();
        const b = obj.geometry.boundingBox;
        if (b && b.max.z - b.min.z >= 40) {
          fakeRiverPlaneCount++;
        }
      }
    }
  });
  assert.equal(fakeRiverPlaneCount, 0, 'Must rely on existing valley Bagmati River instead of creating a duplicate water plane');

  // Exercise interactive callbacks safely in Node (ghee lamp racks start lit by default)
  const toggleFn = built.group.userData.toggleGheeLampRack as (i: number) => boolean;
  assert.equal(toggleFn(0), false);
  assert.equal(toggleFn(0), true);
  (built.group.userData.triggerLingamOffering as () => void)();
  (built.group.userData.triggerBagmatiAarati as () => void)();

  // Advance animated controllers without NaN or exceptions
  for (const node of built.animatedNodes) {
    if (typeof node.userData.onEnvironmentUpdate === 'function') {
      node.userData.onEnvironmentUpdate({ elapsed: 4.2, windSpeed: 1.4 });
    }
  }
});

test('Paschim Dwar western entrance gatehouse builds full 14m+ multi-tier silhouette and enforces doorway & lion collisions', () => {
  const textures = {} as unknown as ProceduralTextureSet;
  const built = createPashupatinathComplex(textures);
  built.group.updateMatrixWorld(true);

  const westGate = built.group.getObjectByName('PaschimDwarGatehouse');
  assert.ok(westGate, 'PaschimDwarGatehouse group must exist inside complex');

  const gateBox = new THREE.Box3().setFromObject(westGate);
  const gateSize = new THREE.Vector3();
  gateBox.getSize(gateSize);

  assert.ok(gateSize.z >= 12.0, `Expected Paschim Dwar roof/facade width >= 12m, got ${gateSize.z.toFixed(2)}m`);
  assert.ok(gateSize.y >= 13.8, `Expected Paschim Dwar height (to central Gajur spire) >= 13.8m, got ${gateSize.y.toFixed(2)}m`);

  const c = PASHUPATI_COMPLEX;
  // Walkable central portal opening
  for (const zOff of [-1.5, 0, 1.5]) {
    assert.equal(isPashupatinathWalkable(c.minX, c.westGateCenterZ + zOff), true, `Portal zOff=${zOff} walkable`);
  }
  // Solid side wings and Guardian Simha Lion pedestals
  assert.equal(isPashupatinathWalkable(c.minX, c.westGateCenterZ - 3.8), false, 'Left gate wing solid');
  assert.equal(isPashupatinathWalkable(c.minX, c.westGateCenterZ + 3.8), false, 'Right gate wing solid');
  // Guardian Simha Lion pedestals
  assert.equal(isPashupatinathWalkable(c.minX - 2.42, c.westGateCenterZ - 3.16), false, 'Left Simha Lion pedestal solid');
  assert.equal(isPashupatinathWalkable(c.minX - 2.42, c.westGateCenterZ + 3.16), false, 'Right Simha Lion pedestal solid');

  // Flanking Stone Deepstambha Oil-Lamp Pillars + Relocated UNESCO Signboard
  const stambhas: THREE.Object3D[] = [];
  westGate.traverse((obj) => {
    if (obj.name === 'StoneDeepstambha') stambhas.push(obj);
  });
  assert.equal(stambhas.length, 2, 'Expected 2 flanking West Plaza StoneDeepstambha pillars');
  for (const st of stambhas) {
    const sb = new THREE.Box3().setFromObject(st);
    const sz = new THREE.Vector3();
    sb.getSize(sz);
    assert.ok(sz.y >= 4.4, `Expected StoneDeepstambha height >= 4.4m, got ${sz.y.toFixed(2)}m`);
    assert.ok(sz.x >= 1.1 && sz.x <= 1.5, `Expected StoneDeepstambha width 1.1..1.5m, got ${sz.x.toFixed(2)}m`);
  }

  // Verify North Deepstambha contains multi-tongue cauldron fire + rising spark embers
  const northStambha = stambhas.find((st) => st.position.z < 0);
  assert.ok(northStambha, 'Expected North StoneDeepstambha');
  const cauldronRig = northStambha.getObjectByName('SacredCauldronFireRig');
  assert.ok(cauldronRig, 'Expected SacredCauldronFireRig on StoneDeepstambha');
  assert.ok(cauldronRig.getObjectByName('CauldronEmberSparks'), 'Expected rising ember sparks on cauldron fire');
  assert.ok(cauldronRig.getObjectByName('CauldronHeatSmoke'), 'Expected subtle heat smoke wisps on cauldron fire');

  // Verify relocated UNESCO Signboard sits cleanly clear of North Deepstambha & within West Plaza stone paving
  const signboard = westGate.getObjectByName('PashupatinathUnescoSignboard');
  assert.ok(signboard, 'Expected PashupatinathUnescoSignboard inside westGate');
  const signWorldPos = new THREE.Vector3();
  const northStambhaWorldPos = new THREE.Vector3();
  signboard.getWorldPosition(signWorldPos);
  northStambha.getWorldPosition(northStambhaWorldPos);
  const centerSeparation = Math.hypot(
    signWorldPos.x - northStambhaWorldPos.x,
    signWorldPos.z - northStambhaWorldPos.z,
  );
  assert.ok(
    centerSeparation >= 5.5,
    `Expected UNESCO Signboard >= 5.5m clear of North Deepstambha, got ${centerSeparation.toFixed(2)}m`,
  );
  assert.equal(
    isPashupatinathWalkable(c.centerX + signWorldPos.x, c.centerZ + signWorldPos.z),
    false,
    'Signboard plinth solid',
  );
  // Open paved gap between Deepstambha and Signboard must be freely walkable
  assert.equal(
    isPashupatinathWalkable(c.minX - 5.6, c.westGateCenterZ - 9.8),
    true,
    'Open West Plaza stone gap between North Deepstambha and relocated Signboard must be walkable',
  );

  // Verify upgraded detailed openwork carved timber scrollwork panels (8 veranda balustrades + 4 sub-eave panels)
  const preMergeGate = buildPashupatinathWestGate(getPashupatinathMaterials(textures));
  preMergeGate.group.updateMatrixWorld(true);
  const scrollPanels: THREE.Object3D[] = [];
  preMergeGate.group.traverse((obj) => {
    if (obj.name === 'OpenworkScrollworkPanel') scrollPanels.push(obj);
  });
  assert.ok(
    scrollPanels.length >= 12,
    `Expected >= 12 OpenworkScrollworkPanel assemblies on Paschim Dwar, got ${scrollPanels.length}`,
  );
  for (const panel of scrollPanels) {
    let tubeCount = 0;
    let latheCount = 0;
    let extrudeCount = 0;
    panel.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        if (child.geometry instanceof THREE.TubeGeometry) tubeCount++;
        if (child.geometry instanceof THREE.LatheGeometry) latheCount++;
        if (child.geometry instanceof THREE.ExtrudeGeometry) extrudeCount++;
      }
    });
    assert.ok(tubeCount >= 4, `Expected >= 4 continuous CatmullRom vine tubes per scrollwork panel, got ${tubeCount}`);
    assert.ok(latheCount >= 1, `Expected >= 1 turned LatheGeometry baluster per scrollwork panel, got ${latheCount}`);
    assert.ok(extrudeCount >= 12, `Expected >= 12 carved ExtrudeGeometry acanthus/petal elements per scrollwork panel, got ${extrudeCount}`);
  }
});

test('Detailed Dhunge Dhara builds multi-tiered basin, shrine pavilion, Makara spout & animated water/ripples within collider footprint', () => {
  const textures = {} as unknown as ProceduralTextureSet;
  const mats = getPashupatinathMaterials(textures);
  const dharaBuilt = buildDetailedDhungeDhara(mats);
  dharaBuilt.group.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(dharaBuilt.group);
  const size = new THREE.Vector3();
  box.getSize(size);

  assert.ok(size.x >= 5.5 && size.x <= 5.85, `Expected Dhunge Dhara X width 5.5..5.85m, got ${size.x.toFixed(2)}m`);
  assert.ok(size.z >= 5.5 && size.z <= 5.85, `Expected Dhunge Dhara Z depth 5.5..5.85m, got ${size.z.toFixed(2)}m`);
  assert.ok(box.max.y >= 3.4, `Expected Dhunge Dhara shrine roof Gajur apex >= 3.4m, got ${box.max.y.toFixed(2)}m`);
  assert.ok(dharaBuilt.beaconLights.length >= 1, 'Expected warm shrine PointLight in Dhunge Dhara');

  // Exercise animated ripple & droplet update across multiple timestamps
  const childCountBefore = dharaBuilt.group.children.length;
  assert.ok(childCountBefore >= 40, `Expected rich multi-mesh Dhunge Dhara composition (>=40 nodes), got ${childCountBefore}`);
  dharaBuilt.update(0.25);
  dharaBuilt.update(1.75);
  dharaBuilt.update(4.5);

  // Verify mounted Dhunge Dhara inside full complex + solid basin vs walkable surrounding courtyard
  const built = createPashupatinathComplex(textures);
  const mounted = built.group.getObjectByName('PashupatiDhungeDhara');
  assert.ok(mounted, 'Expected PashupatiDhungeDhara inside Pashupatinath courtyard');
  const c = PASHUPATI_COMPLEX;
  assert.equal(mounted.position.x, -36.0);
  assert.equal(mounted.position.y, c.courtyardY);
  assert.equal(mounted.position.z, -16.0);

  // Complex-local (-36, -16) -> world (-64, 284) must block walk-through, while surrounding perimeter is walkable
  assert.equal(isPashupatinathWalkable(c.centerX - 36.0, c.centerZ - 16.0), false, 'Dhunge Dhara center solid');
  assert.equal(isPashupatinathWalkable(c.centerX - 36.0, c.centerZ - 16.0 + 3.4), true, 'Walkway in front of Dhunge Dhara open');
  assert.equal(isPashupatinathWalkable(c.centerX - 36.0 + 3.4, c.centerZ - 16.0), true, 'Walkway east of Dhunge Dhara open');
});

test('Dhunge Dhara has zero coplanar Z-fighting boxes, multi-part corner Lotus Kalash bollards, and smooth cast-gold Makara', () => {
  const textures = {} as unknown as ProceduralTextureSet;
  const mats = getPashupatinathMaterials(textures);
  const dharaBuilt = buildDetailedDhungeDhara(mats);
  dharaBuilt.group.updateMatrixWorld(true);

  const boxBounds: Array<{ min: THREE.Vector3; max: THREE.Vector3 }> = [];
  let multiPartGroups = 0;
  let usesDrawerGridOnMakara = false;

  dharaBuilt.group.traverse((obj) => {
    if (obj instanceof THREE.Group && obj !== dharaBuilt.group && obj.children.length >= 15) {
      multiPartGroups++;
    }
    if (obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BoxGeometry) {
      const b = new THREE.Box3().setFromObject(obj);
      boxBounds.push({ min: b.min, max: b.max });
    }
    if (
      obj instanceof THREE.Mesh &&
      (obj.material === mats.toranaGildedMat || obj.material === mats.gildedTrimMat)
    ) {
      usesDrawerGridOnMakara = true;
    }
    if (obj instanceof THREE.Mesh) {
      const pos = obj.geometry.getAttribute('position');
      assert.ok(pos && pos.count > 0, 'Every Dhunge Dhara mesh must have valid positions');
      for (let i = 0; i < pos.count; i++) {
        assert.ok(Number.isFinite(pos.getX(i)) && Number.isFinite(pos.getY(i)) && Number.isFinite(pos.getZ(i)), 'Non-finite Dhunge Dhara vertex position');
      }
      const norm = obj.geometry.getAttribute('normal');
      assert.ok(norm && norm.count === pos.count, 'Every Dhunge Dhara mesh must have vertex normals');
    }
  });

  // 4 sculpted multi-part corner bollards + Makara group + Gajur + 4 corner finials must exist with >= 15 parts each
  assert.ok(multiPartGroups >= 6, `Expected >= 6 multi-part sculpted sub-groups (4 bollards + Makara + Gajur), got ${multiPartGroups}`);
  assert.equal(usesDrawerGridOnMakara, false, 'Dhunge Dhara must not apply panel-grid toranaGildedMat or gildedTrimMat to sculptures/Gajur');

  // Verify no two BoxGeometry meshes share a coplanar horizontal top face with positive X/Z overlap
  const eps = 1e-4;
  for (let i = 0; i < boxBounds.length; i++) {
    for (let j = i + 1; j < boxBounds.length; j++) {
      const a = boxBounds[i];
      const b = boxBounds[j];
      const overlapX = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x);
      const overlapZ = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z);
      const overlapY = Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y);
      if (overlapX > 0.01 && overlapZ > 0.01 && overlapY > 0.01) {
        assert.ok(
          Math.abs(a.max.y - b.max.y) > eps,
          `Detected coplanar top Z-fighting boxes at y=${a.max.y.toFixed(3)}`,
        );
        assert.ok(
          Math.abs(a.min.x - b.min.x) > eps && Math.abs(a.max.x - b.max.x) > eps,
          `Detected coplanar side-X Z-fighting boxes at x=[${a.min.x.toFixed(3)}, ${a.max.x.toFixed(3)}]`,
        );
        assert.ok(
          Math.abs(a.min.z - b.min.z) > eps && Math.abs(a.max.z - b.max.z) > eps,
          `Detected coplanar front/back-Z Z-fighting boxes at z=[${a.min.z.toFixed(3)}, ${a.max.z.toFixed(3)}]`,
        );
      }
    }
  }
});

test('8 Pashupatinath Stone Shikhara shrines align in mirror-symmetric colonnades with zero Z-fighting and rich detail', () => {
  assert.equal(PASHUPATI_SHIKHARA_POSITIONS.length, 8, 'Expected 8 courtyard Shikhara shrines');
  const north = PASHUPATI_SHIKHARA_POSITIONS.filter(([, z]) => z < 0);
  const south = PASHUPATI_SHIKHARA_POSITIONS.filter(([, z]) => z > 0);
  assert.equal(north.length, 4, 'Expected 4 shrines in North colonnade');
  assert.equal(south.length, 4, 'Expected 4 shrines in South colonnade');

  const northZ = north[0][1];
  const southZ = south[0][1];
  assert.equal(northZ, -southZ, 'North and South colonnade Z coordinates must be mirror-symmetric');

  for (let i = 0; i < 4; i++) {
    assert.equal(north[i][1], northZ, `North shrine #${i} Z must be collinear`);
    assert.equal(south[i][1], southZ, `South shrine #${i} Z must be collinear`);
    assert.equal(north[i][0], south[i][0], `North/South shrine pair #${i} must share exact X coordinate`);
    assert.equal(north[i][2], 1.0, `North shrine #${i} must use uniform scale 1.0`);
    assert.equal(south[i][2], 1.0, `South shrine #${i} must use uniform scale 1.0`);
  }

  // Verify solid collision at every shrine center and walkable open aisles between them
  const c = PASHUPATI_COMPLEX;
  for (const [sx, sz] of PASHUPATI_SHIKHARA_POSITIONS) {
    assert.equal(isPashupatinathWalkable(c.centerX + sx, c.centerZ + sz), false, `Shrine (${sx},${sz}) solid`);
  }
  for (const openX of [-17, 0, 17]) {
    assert.equal(isPashupatinathWalkable(c.centerX + openX, c.centerZ + northZ), true, `North aisle x=${openX} open`);
    assert.equal(isPashupatinathWalkable(c.centerX + openX, c.centerZ + southZ), true, `South aisle x=${openX} open`);
  }

  // Build detailed Shikhara shrine and validate footprint, height, mesh richness, and zero coplanar BoxGeometry overlaps
  const textures = {} as unknown as ProceduralTextureSet;
  const mats = getPashupatinathMaterials(textures);
  const shrine = buildDetailedShikharaShrine(mats);
  shrine.updateMatrixWorld(true);

  const bbox = new THREE.Box3().setFromObject(shrine);
  const size = new THREE.Vector3();
  bbox.getSize(size);
  assert.ok(size.x >= 4.0 && size.x <= 4.5, `Expected shrine X span 4.0..4.5m, got ${size.x.toFixed(2)}m`);
  assert.ok(size.z >= 4.1 && size.z <= 4.6, `Expected shrine Z span 4.1..4.6m, got ${size.z.toFixed(2)}m`);
  assert.ok(bbox.max.y >= 7.8, `Expected shrine Kalash finial apex >= 7.8m, got ${bbox.max.y.toFixed(2)}m`);

  let meshCount = 0;
  let simhaCount = 0;
  let bollardCount = 0;
  let dvarapalaCount = 0;
  let makaraSpoutCount = 0;
  let diyoLampCount = 0;
  let diyoLampMeshCount = 0;
  let makaraMinMeshes = Infinity;
  const boxBounds: Array<{ min: THREE.Vector3; max: THREE.Vector3 }> = [];
  shrine.traverse((obj) => {
    if (obj.name === 'SimhaGuardianLion') simhaCount++;
    if (obj.name === 'CornerLotusBollard') bollardCount++;
    if (obj.name === 'DvarapalaGuardian') dvarapalaCount++;
    if (obj.name === 'CornerMakaraSpout') {
      makaraSpoutCount++;
      let mCount = 0;
      obj.traverse((c) => {
        if (c instanceof THREE.Mesh) mCount++;
      });
      makaraMinMeshes = Math.min(makaraMinMeshes, mCount);
    }
    if (obj.name === 'ThresholdPadmaDiyoLamp') {
      diyoLampCount++;
      obj.traverse((child) => {
        if (child instanceof THREE.Mesh) diyoLampMeshCount++;
      });
    }
    if (obj instanceof THREE.Mesh) {
      meshCount++;
      if (obj.geometry instanceof THREE.BoxGeometry) {
        const b = new THREE.Box3().setFromObject(obj);
        boxBounds.push({ min: b.min, max: b.max });
      }
    }
  });
  assert.equal(simhaCount, 2, 'Expected 2 sculpted Simha guardian lions on entrance stairs');
  assert.equal(bollardCount, 4, 'Expected 4 non-clipping CornerLotusBollard plinth finials');
  assert.equal(dvarapalaCount, 8, 'Expected 8 sculpted Dvarapala doorway guardians (2 per cardinal portal)');
  assert.equal(makaraSpoutCount, 4, 'Expected 4 diagonal CornerMakaraSpout gargoyles');
  assert.ok(makaraMinMeshes >= 28, `Expected richly sculpted CornerMakaraSpout (>=28 meshes each), got ${makaraMinMeshes}`);
  assert.equal(diyoLampCount, 1, 'Expected 1 ThresholdPadmaDiyoLamp chalice on front doorway threshold');
  assert.ok(diyoLampMeshCount >= 15, `Expected sculpted chalice + petals + fire rig meshes (>=15), got ${diyoLampMeshCount}`);
  assert.ok(shrine.userData.thresholdDiyoLocalPos instanceof THREE.Vector3, 'Expected thresholdDiyoLocalPos Vector3');
  assert.ok(meshCount >= 280, `Expected ultra-high architectural & sculptural complexity (>=280 meshes), got ${meshCount}`);

  const eps = 1e-4;
  for (let i = 0; i < boxBounds.length; i++) {
    for (let j = i + 1; j < boxBounds.length; j++) {
      const a = boxBounds[i];
      const b = boxBounds[j];
      const overlapX = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x);
      const overlapZ = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z);
      const overlapY = Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y);
      if (overlapX > 0.01 && overlapZ > 0.01 && overlapY > 0.01) {
        assert.ok(
          Math.abs(a.max.y - b.max.y) > eps,
          `Detected coplanar top Z-fighting boxes in Shikhara at y=${a.max.y.toFixed(3)}`,
        );
        assert.ok(
          Math.abs(a.min.x - b.min.x) > eps && Math.abs(a.max.x - b.max.x) > eps,
          `Detected coplanar side-X Z-fighting boxes in Shikhara at x=[${a.min.x.toFixed(3)}, ${a.max.x.toFixed(3)}]`,
        );
        assert.ok(
          Math.abs(a.min.z - b.min.z) > eps && Math.abs(a.max.z - b.max.z) > eps,
          `Detected coplanar front/back-Z Z-fighting boxes in Shikhara at z=[${a.min.z.toFixed(3)}, ${a.max.z.toFixed(3)}]`,
        );
      }
    }
  }
});

test('Colossal Golden Trishul & Damaru builds sculpted temple monument inside courtyard collision footprint', () => {
  const textures = {} as unknown as ProceduralTextureSet;
  const mats = getPashupatinathMaterials(textures);
  const trishulBuilt = buildDetailedTrishulMonument(mats);
  trishulBuilt.group.updateMatrixWorld(true);

  assert.equal(trishulBuilt.group.name, 'PashupatiColossalTrishul');
  const damaru = trishulBuilt.group.getObjectByName('TrishulDamaruDrum');
  assert.ok(damaru, 'Expected TrishulDamaruDrum sub-group');

  const bbox = new THREE.Box3().setFromObject(trishulBuilt.group);
  const size = new THREE.Vector3();
  bbox.getSize(size);
  assert.ok(bbox.max.y >= 8.2, `Expected central spear apex >= 8.2m, got ${bbox.max.y.toFixed(2)}m`);
  assert.ok(size.x <= 4.2, `Expected Trishul X span <= 4.2m (inside 2.05m collider), got ${size.x.toFixed(2)}m`);
  assert.ok(size.z <= 4.2, `Expected Trishul Z span <= 4.2m (inside 2.05m collider), got ${size.z.toFixed(2)}m`);

  let meshCount = 0;
  let damaruMeshCount = 0;
  const boxBounds: Array<{ min: THREE.Vector3; max: THREE.Vector3 }> = [];
  trishulBuilt.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      meshCount++;
      if (obj.geometry instanceof THREE.BoxGeometry) {
        const b = new THREE.Box3().setFromObject(obj);
        boxBounds.push({ min: b.min, max: b.max });
      }
    }
  });
  damaru.traverse((obj) => {
    if (obj instanceof THREE.Mesh) damaruMeshCount++;
  });

  assert.ok(meshCount >= 140, `Expected richly sculpted Trishul monument (>=140 meshes), got ${meshCount}`);
  assert.ok(damaruMeshCount >= 25, `Expected laced Damaru with rim hoops, eyelets & strikers (>=25 meshes), got ${damaruMeshCount}`);
  assert.ok(trishulBuilt.beaconLights.length >= 1, 'Expected altar Diyo beacon light');

  // Exercise animated banners safely in Node
  trishulBuilt.update(1.5, 1.2);

  // Confirm zero coplanar BoxGeometry overlaps
  const eps = 1e-4;
  for (let i = 0; i < boxBounds.length; i++) {
    for (let j = i + 1; j < boxBounds.length; j++) {
      const a = boxBounds[i];
      const b = boxBounds[j];
      const overlapX = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x);
      const overlapZ = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z);
      const overlapY = Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y);
      if (overlapX > 0.01 && overlapZ > 0.01 && overlapY > 0.01) {
        assert.ok(
          Math.abs(a.max.y - b.max.y) > eps,
          `Detected coplanar top Z-fighting boxes in Trishul at y=${a.max.y.toFixed(3)}`,
        );
      }
    }
  }

  // Confirm mounted inside full complex
  const complex = createPashupatinathComplex(textures);
  const mounted = complex.group.getObjectByName('PashupatiColossalTrishul');
  assert.ok(mounted, 'PashupatiColossalTrishul must be mounted in Pashupatinath complex');
});

test('Ghanta Bell Pavilion, Pancha-Diyo Ghee-Lamp Racks & Courtyard Pigeons have rich detail, zero Z-fighting & zero ground sinking', () => {
  const textures = {} as unknown as ProceduralTextureSet;
  const mats = getPashupatinathMaterials(textures);
  const c = PASHUPATI_COMPLEX;

  // 1. Ghanta Bell Pavilion
  const ghantaBuilt = buildDetailedGhantaPavilion(mats);
  ghantaBuilt.group.updateMatrixWorld(true);
  assert.equal(ghantaBuilt.group.name, 'PashupatiGhantaPavilion');
  assert.ok(ghantaBuilt.bell.userData.bellSwingPivot, 'Expected bellSwingPivot on Maha-Ghanta');
  assert.ok(ghantaBuilt.bell.userData.bellClapperPivot, 'Expected bellClapperPivot on Maha-Ghanta');

  const gBox = new THREE.Box3().setFromObject(ghantaBuilt.group);
  assert.ok(gBox.max.y >= 7.2, `Expected Ghanta Gajur apex >= 7.2m, got ${gBox.max.y.toFixed(2)}m`);

  let ghantaMeshes = 0;
  let ghantaKinkiniCount = 0;
  const ghantaBoxes: Array<{ min: THREE.Vector3; max: THREE.Vector3 }> = [];
  ghantaBuilt.group.traverse((obj) => {
    if (obj instanceof THREE.InstancedMesh) {
      ghantaKinkiniCount += obj.count;
    } else if (obj instanceof THREE.Mesh) {
      ghantaMeshes++;
      if (obj.geometry instanceof THREE.BoxGeometry) {
        ghantaBoxes.push({ min: new THREE.Box3().setFromObject(obj).min, max: new THREE.Box3().setFromObject(obj).max });
      }
    }
  });
  assert.ok(ghantaMeshes >= 120, `Expected richly carved Ghanta Pavilion (>=120 meshes), got ${ghantaMeshes}`);
  assert.equal(ghantaKinkiniCount, 24, 'Expected 24 hanging Kinkini roof bells on Ghanta Pavilion');

  // 2. Pancha-Diyo Ghee-Lamp Rack (flames lit by default + detailed Lathe bells & marigold plates)
  const rackBuilt = buildDetailedGheeLampRack(mats, 0);
  rackBuilt.group.updateMatrixWorld(true);
  assert.equal(rackBuilt.flames.length, 10, 'Expected 10 sculpted Diyo fire rigs on Ghee-Lamp Rack');
  for (const fl of rackBuilt.flames) {
    assert.equal(fl.visible, true, 'Main rack flames start lit by default');
    const unlitPair = fl.userData.unlitPair as THREE.Object3D | undefined;
    assert.ok(unlitPair, 'Each lit flame rig must link an unlitPair for clean Z-fighting-free toggling');
    assert.equal(unlitPair.visible, false, 'Unlit wick stays hidden while flame burns');
  }
  let latheCount = 0;
  let marigoldFloretCount = 0;
  rackBuilt.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (obj.geometry instanceof THREE.LatheGeometry) latheCount++;
      if (!(obj.geometry instanceof THREE.ConeGeometry) && obj.material instanceof THREE.MeshStandardMaterial) {
        const hex = obj.material.color.getHex();
        if (hex === 0xea640d || hex === 0xf6aa1c) marigoldFloretCount++;
      }
    }
  });
  // 10 chalices + 3 hollow bells + 2 finial tiers + 2 thalis + pilot lamp Lathes
  assert.ok(latheCount >= 17, `Expected LatheGeometry chalices, hollow Kinkini bells, and thalis (>=17), got ${latheCount}`);
  assert.ok(marigoldFloretCount >= 18, `Expected sculpted individual marigold blossoms on both puja thalis (>=18), got ${marigoldFloretCount}`);
  const rBox = new THREE.Box3().setFromObject(rackBuilt.group);
  const rSize = new THREE.Vector3();
  rBox.getSize(rSize);
  assert.ok(rSize.x <= 2.35, `Expected Ghee-Lamp Rack X width <= 2.35m, got ${rSize.x.toFixed(2)}m`);
  assert.ok(rSize.z <= 1.35, `Expected Ghee-Lamp Rack Z depth <= 1.35m, got ${rSize.z.toFixed(2)}m`);
  assert.ok(rBox.max.y >= 2.2, `Expected Torana crest height >= 2.2m, got ${rBox.max.y.toFixed(2)}m`);

  let rackMeshes = 0;
  const rackBoxes: Array<{ min: THREE.Vector3; max: THREE.Vector3 }> = [];
  rackBuilt.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      rackMeshes++;
      if (obj.geometry instanceof THREE.BoxGeometry) {
        rackBoxes.push({ min: new THREE.Box3().setFromObject(obj).min, max: new THREE.Box3().setFromObject(obj).max });
      }
    }
  });
  assert.ok(rackMeshes >= 110, `Expected richly detailed Ghee-Lamp Rack (>=110 meshes), got ${rackMeshes}`);

  // Confirm zero coplanar horizontal BoxGeometry overlaps in both structures
  const eps = 1e-4;
  for (const boxList of [ghantaBoxes, rackBoxes]) {
    for (let i = 0; i < boxList.length; i++) {
      for (let j = i + 1; j < boxList.length; j++) {
        const a = boxList[i];
        const b = boxList[j];
        const overlapX = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x);
        const overlapZ = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z);
        const overlapY = Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y);
        if (overlapX > 0.01 && overlapZ > 0.01 && overlapY > 0.01) {
          assert.ok(
            Math.abs(a.max.y - b.max.y) > eps,
            `Detected coplanar top Z-fighting boxes at y=${a.max.y.toFixed(3)}`,
          );
        }
      }
    }
  }

  // 3. Courtyard Pigeons & Doves: sculpted multi-part birds & zero ground sinking during pecking
  const flockBuilt = buildDetailedCourtyardPigeons(c.courtyardY);
  const groundedPigeons = flockBuilt.pigeons.filter((p) => p.mode === 'peck');
  const flyingPigeons = flockBuilt.pigeons.filter((p) => p.mode === 'circle');
  assert.equal(groundedPigeons.length, 10, 'Expected 10 grounded courtyard pigeons & doves');
  assert.equal(flyingPigeons.length, 6, 'Expected 6 circling flying pigeons & doves');

  for (const pg of flockBuilt.pigeons) {
    let partCount = 0;
    pg.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) partCount++;
    });
    assert.ok(partCount >= 12, `Expected multi-part sculpted pigeon/dove (>=12 meshes), got ${partCount}`);
  }

  for (const t of [0, 0.35, 0.95, 1.75, 2.8, 4.4]) {
    updateCourtyardPigeons(flockBuilt.pigeons, c.courtyardY, t);
    flockBuilt.group.updateMatrixWorld(true);
    for (let i = 0; i < groundedPigeons.length; i++) {
      const pBox = new THREE.Box3().setFromObject(groundedPigeons[i].root);
      assert.ok(
        pBox.min.y >= c.courtyardY - 0.002,
        `Ground pigeon #${i} sank below courtyardY=${c.courtyardY} at t=${t}: minY=${pBox.min.y.toFixed(4)}`,
      );
    }
  }

  // 4. Each pigeon model has an attached spatialSoundEmitter; coos loop at ~4.3m without flushing, then flush within 3m firing 'wing-flap'
  for (const pg of flockBuilt.pigeons) {
    assert.ok(pg.spatialEmitter, 'Expected spatialEmitter property on courtyard pigeon controller');
    assert.equal(
      pg.root.userData.spatialSoundEmitter,
      pg.spatialEmitter,
      'Expected spatialSoundEmitter attached directly to pigeon model userData',
    );
  }

  const p0 = groundedPigeons[0];
  assert.equal(p0.behavior.pigeonState, 'pecking/idle');
  assert.equal(p0.root.userData.pigeonState, 'pecking/idle');
  let spatialCooCount = 0;
  let spatialWingFlapCount = 0;
  const wingFlapEffects: string[] = [];
  for (let step = 0; step < 90; step++) {
    updateCourtyardPigeons(flockBuilt.pigeons, c.courtyardY, 5.0 + step * 0.05, {
      dt: 0.05,
      worldOriginX: c.centerX,
      worldOriginZ: c.centerZ,
      playerLocalX: p0.root.position.x + 4.3,
      playerY: c.courtyardY,
      playerLocalZ: p0.root.position.z,
      playerForwardX: 0,
      playerForwardZ: -1,
      onSpatialCoo: () => {
        spatialCooCount++;
      },
      onSpatialWingFlap: (evt) => {
        spatialWingFlapCount++;
        wingFlapEffects.push(evt.effect);
      },
    });
  }
  assert.ok(spatialCooCount >= 1, 'Expected pigeon spatial emitter coo loop when player enters nearby range (~4.3m)');
  assert.equal(spatialWingFlapCount, 0, 'Pigeon must NOT flush before player comes within 3m');
  assert.equal(p0.behavior.pigeonState, 'pecking/idle');
  assert.ok(p0.root.position.y <= c.courtyardY + 0.05, 'Pigeon stays grounded at medium range');

  // Step within 3m (2.5m) -> transitions 'pecking/idle' -> 'frightened/flying', triggers 'wing-flap', and climbs via lerp takeoff
  for (let step = 0; step < 30; step++) {
    updateCourtyardPigeons(flockBuilt.pigeons, c.courtyardY, 9.6 + step * 0.05, {
      dt: 0.05,
      worldOriginX: c.centerX,
      worldOriginZ: c.centerZ,
      playerLocalX: p0.root.position.x + 2.5,
      playerY: c.courtyardY,
      playerLocalZ: p0.root.position.z,
      playerForwardX: 0,
      playerForwardZ: -1,
      onSpatialCoo: () => {
        spatialCooCount++;
      },
      onSpatialWingFlap: (evt) => {
        spatialWingFlapCount++;
        wingFlapEffects.push(evt.effect);
      },
    });
  }
  assert.equal(p0.behavior.pigeonState, 'frightened/flying');
  assert.equal(p0.root.userData.pigeonState, 'frightened/flying');
  assert.ok(spatialWingFlapCount >= 1, 'Expected pigeon spatial emitter wing-flap SFX when player walks within 3m');
  assert.ok(wingFlapEffects.includes('wing-flap'));
  assert.ok(p0.root.position.y > c.courtyardY + 1.0, `Expected startled pigeon to climb airborne, got y=${p0.root.position.y.toFixed(2)}`);

  // 5. Simultaneous flock startle: Cluster 0 & 1 birds within flockStartleRadius take flight together on the exact flush tick
  const cluster1Birds = groundedPigeons.slice(1, 4);
  for (const mate of cluster1Birds) {
    assert.equal(
      mate.behavior.pigeonState,
      'frightened/flying',
      'Expected nearby courtyard flockmates to burst into flight simultaneously with startled pigeon',
    );
  }

  // 6. Marked 3D Nesting Sites & Nesting Behavior: 6 marked nest sites exist and at least one pigeon settles on a nest
  assert.ok(flockBuilt.nestSites.length >= 4, `Expected >=4 marked nesting sites, got ${flockBuilt.nestSites.length}`);
  const nestGroup = flockBuilt.group.getObjectByName('PashupatiMarkedPigeonNestSites');
  assert.ok(nestGroup, 'Expected PashupatiMarkedPigeonNestSites 3D group inside courtyard pigeons');
  assert.equal(nestGroup.children.length, flockBuilt.nestSites.length);
  const nestingBird = groundedPigeons.find((pg) => pg.behavior.state === 'nesting');
  assert.ok(nestingBird, 'Expected at least one courtyard pigeon exhibiting nesting behavior on a marked site');
  assert.ok(
    nestingBird.root.position.y > c.courtyardY + 0.8,
    'Expected nesting pigeon to rest elevated on an architectural ledge nest site',
  );

  // 7. No glowing ground flight-path line/ribbon indicators are created when pigeons take off to nest
  const pathPoolGroup = flockBuilt.group.getObjectByName('PashupatiNestFlightPathPool');
  assert.equal(pathPoolGroup, undefined, 'Expected no PashupatiNestFlightPathPool ground line group');

  const launcherBird = groundedPigeons[5];
  triggerPigeonNesting(launcherBird.behavior, flockBuilt.nestSites[0], false);
  updateCourtyardPigeons(flockBuilt.pigeons, c.courtyardY, 12.0, {
    dt: 0.05,
    worldOriginX: c.centerX,
    worldOriginZ: c.centerZ,
    playerLocalX: 25.0,
    playerY: c.courtyardY,
    playerLocalZ: 25.0,
  });
  assert.equal(launcherBird.behavior.state, 'nesting');
  assert.equal(launcherBird.behavior.nestingPhase, 'inbound');
  assert.equal(flockBuilt.group.getObjectByName('PashupatiNestFlightPathIndicator_0'), undefined);
});

test('Detailed Golden Nandi Bull builds anatomically sculpted statue, Padmapitha pedestal, ornaments & valid vertex buffers', () => {
  const textures = {} as unknown as ProceduralTextureSet;
  const mats = getPashupatinathMaterials(textures);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd275 });
  const nandi = buildDetailedGoldenNandiMonument(mats, flameMat);
  nandi.updateMatrixWorld(true);

  assert.equal(nandi.name, 'PashupatiGoldenNandiMonument');
  const bull = nandi.getObjectByName('PashupatiNandiStatue');
  assert.ok(bull, 'Expected PashupatiNandiStatue group inside Nandi monument');

  const nBox = new THREE.Box3().setFromObject(nandi);
  const nSize = new THREE.Vector3();
  nBox.getSize(nSize);
  assert.ok(nSize.x >= 5.4 && nSize.x <= 5.75, `Expected pedestal X span ~5.5m, got ${nSize.x.toFixed(2)}m`);
  assert.ok(nSize.z >= 3.7 && nSize.z <= 4.05, `Expected pedestal Z span ~3.8m, got ${nSize.z.toFixed(2)}m`);
  assert.ok(nBox.max.y >= 3.9, `Expected Nandi horn/finial apex >= 3.9m above pedestal base, got ${nBox.max.y.toFixed(2)}m`);

  let bullMeshes = 0;
  let totalMeshes = 0;
  let usesGildedRoofGrid = false;
  nandi.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      totalMeshes++;
      if (obj.material === mats.gildedCopperRoofMat) {
        usesGildedRoofGrid = true;
      }
      const pos = obj.geometry.getAttribute('position');
      assert.ok(pos && pos.count > 0, 'Every Nandi mesh must have valid positions');
      for (let i = 0; i < pos.count; i++) {
        assert.ok(Number.isFinite(pos.getX(i)) && Number.isFinite(pos.getY(i)) && Number.isFinite(pos.getZ(i)), 'Non-finite vertex position in Nandi');
      }
      const norm = obj.geometry.getAttribute('normal');
      assert.ok(norm && norm.count === pos.count, 'Every Nandi mesh must have computed vertex normals');
      for (let i = 0; i < norm.count; i++) {
        assert.ok(Number.isFinite(norm.getX(i)) && Number.isFinite(norm.getY(i)) && Number.isFinite(norm.getZ(i)), 'Non-finite vertex normal in Nandi');
      }
    }
  });
  bull.traverse((obj) => {
    if (obj instanceof THREE.Mesh) bullMeshes++;
  });

  assert.equal(usesGildedRoofGrid, false, 'Nandi sculpture must use dedicated cast-bronze PBR materials instead of repeating roof circle grid');
  assert.ok(bullMeshes >= 80, `Expected ultra-detailed sculpted Nandi statue (>=80 meshes), got ${bullMeshes}`);
  assert.ok(totalMeshes >= 150, `Expected full monument + Padmapitha pedestal + ornaments (>=150 meshes), got ${totalMeshes}`);

  const saddleCloth = bull.getObjectByName('NandiSaddleCloth') as THREE.Mesh | undefined;
  assert.ok(saddleCloth instanceof THREE.Mesh, 'Expected NandiSaddleCloth mesh on Nandi bull');
  const saddleMat = saddleCloth.material as THREE.MeshStandardMaterial;
  assert.equal(saddleMat.side, THREE.DoubleSide, 'NandiSaddleCloth material must be DoubleSide so underside is never see-through');
  assert.equal(saddleMat.transparent, false, 'NandiSaddleCloth must be opaque');
  assert.ok(
    saddleCloth.geometry.getAttribute('position').count > 2000,
    'NandiSaddleCloth must be a closed multi-wall solid shell (outer, inner, and sealed rim walls)',
  );
  const rcCloth = new THREE.Raycaster();
  rcCloth.set(new THREE.Vector3(-0.3, 1.66 + 0.58, 0), new THREE.Vector3(0, 1, 0));
  assert.ok(
    rcCloth.intersectObject(saddleCloth, false).length >= 2,
    'Rays from inside/underneath Nandi must intersect both inner and outer walls of NandiSaddleCloth',
  );

  // Confirm all 8 brass guardrail posts sit flush on Tier 1 cornice and clear Tier 2 cornice (no wall collision / floating)
  const tier2Cornice = nandi.getObjectByName('NandiTier2Cornice');
  assert.ok(tier2Cornice, 'Expected NandiTier2Cornice');
  const t2Box = new THREE.Box3().setFromObject(tier2Cornice);
  for (let i = 0; i < 8; i++) {
    const post = nandi.getObjectByName(`NandiGuardrailPost_${i}`);
    assert.ok(post, `Expected NandiGuardrailPost_${i}`);
    const pBox = new THREE.Box3().setFromObject(post);
    assert.ok(Math.abs(pBox.min.y - 0.55) < 0.01, `Post ${i} base must sit flush at y=0.55, got ${pBox.min.y.toFixed(3)}`);
    const overlapsX = pBox.max.x > t2Box.min.x + 0.001 && pBox.min.x < t2Box.max.x - 0.001;
    const overlapsZ = pBox.max.z > t2Box.min.z + 0.001 && pBox.min.z < t2Box.max.z - 0.001;
    assert.equal(overlapsX && overlapsZ, false, `Post ${i} must not collide with Tier 2 wall/cornice`);
  }

  // Confirm front ritual offerings sit completely inside Tier 3 deck bounds and diyo uses realistic shader fire
  const tier3Deck = nandi.getObjectByName('NandiTier3Deck');
  assert.ok(tier3Deck, 'Expected NandiTier3Deck');
  const t3Box = new THREE.Box3().setFromObject(tier3Deck);
  for (const offeringName of ['NandiDiyoBowl', 'NandiKalash', 'NandiPujaThali']) {
    const offering = nandi.getObjectByName(offeringName);
    assert.ok(offering, `Expected ${offeringName}`);
    const oBox = new THREE.Box3().setFromObject(offering);
    assert.ok(Math.abs(oBox.min.y - 1.50) < 0.01, `${offeringName} must rest on Tier 3 deck y=1.50, got ${oBox.min.y.toFixed(3)}`);
    assert.ok(oBox.max.x <= t3Box.max.x - 0.005, `${offeringName} max.x (${oBox.max.x.toFixed(3)}) must not overhang Tier 3 deck (${t3Box.max.x.toFixed(3)})`);
  }

  const diyoRig = nandi.getObjectByName('NandiDiyoFireRig');
  assert.ok(diyoRig, 'Expected NandiDiyoFireRig');
  let shaderFlameCount = 0;
  diyoRig.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.material instanceof THREE.ShaderMaterial) {
      shaderFlameCount++;
    }
  });
  assert.ok(shaderFlameCount >= 3, `Expected realistic multi-layer ShaderMaterial flame rig on Nandi diyo, got ${shaderFlameCount}`);

  // Confirm mounted inside full Pashupatinath complex
  const complex = createPashupatinathComplex(textures);
  complex.group.updateMatrixWorld(true);
  const mountedNandi = complex.group.getObjectByName('PashupatiGoldenNandiMonument');
  assert.ok(mountedNandi, 'Expected PashupatiGoldenNandiMonument mounted in Pashupatinath complex');
  const mBox = new THREE.Box3().setFromObject(mountedNandi);
  assert.ok(mBox.max.y >= PASHUPATI_COMPLEX.courtyardY + 3.9, 'Mounted Nandi horn apex must reach >= courtyardY + 3.9m');

  let twinBrassCount = 0;
  complex.group.traverse((obj) => {
    if (obj.name === 'TwinBrassDeepstambha') twinBrassCount++;
  });
  assert.equal(twinBrassCount, 2, 'Expected 2 TwinBrassDeepstambha pillars flanking Nandi in complex');
});

test('Twin 6.75m Brass Deepstambha pillars build multi-tiered Pitha plinth, fluted brass shaft, 24 Padma-Diyo chalices & Golden Gajur without grid artifacts', () => {
  const textures = {} as unknown as ProceduralTextureSet;
  const mats = getPashupatinathMaterials(textures);
  const dp = buildDetailedBrassDeepstambha(mats, 6.75);
  dp.group.updateMatrixWorld(true);

  assert.equal(dp.group.name, 'TwinBrassDeepstambha');
  assert.ok(dp.beaconLights.length >= 1, 'Expected warm flickering PointLight on TwinBrassDeepstambha');

  const dBox = new THREE.Box3().setFromObject(dp.group);
  const dSize = new THREE.Vector3();
  dBox.getSize(dSize);
  assert.ok(dSize.x <= 1.44, `Expected Brass Deepstambha X span <= 1.44m, got ${dSize.x.toFixed(2)}m`);
  assert.ok(dSize.z <= 1.44, `Expected Brass Deepstambha Z span <= 1.44m, got ${dSize.z.toFixed(2)}m`);
  assert.ok(dBox.max.y >= 6.7, `Expected Brass Deepstambha Gajur apex >= 6.7m, got ${dBox.max.y.toFixed(2)}m`);

  let shaderMeshes = 0;
  let usesRoofGrid = false;
  dp.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (obj.material === mats.gildedTrimMat || obj.material === mats.gildedCopperRoofMat) {
        usesRoofGrid = true;
      }
      if (obj.material instanceof THREE.ShaderMaterial) {
        shaderMeshes++;
      }
      const pos = obj.geometry.getAttribute('position');
      assert.ok(pos && pos.count > 0);
      for (let i = 0; i < pos.count; i++) {
        assert.ok(Number.isFinite(pos.getX(i)) && Number.isFinite(pos.getY(i)) && Number.isFinite(pos.getZ(i)), 'Non-finite Deepstambha vertex');
      }
    }
  });
  assert.equal(usesRoofGrid, false, 'Brass Deepstambha must use smooth cast-brass/repoussé PBR materials instead of repeating roof grid');
  assert.ok(shaderMeshes >= 72, `Expected >= 72 volumetric shader flame meshes across 24 oil chalices, got ${shaderMeshes}`);
});

test('BVH + clampToWalkable allows seamless walking through Paschim Dwar, N/S gates, all 4 temple stairways, all 4 silver portals & full Pradakshina loop', () => {
  const c = PASHUPATI_COMPLEX;
  const textures = {} as unknown as ProceduralTextureSet;
  const complex = createPashupatinathComplex(textures);
  const scene = new THREE.Scene();
  complex.group.position.set(c.centerX, 0, c.centerZ);
  scene.add(complex.group);
  scene.updateMatrixWorld(true);

  const sanitation = sanitizeSceneGeometry(scene);
  const physics = new StaticPhysicsWorld();
  physics.setSanitizedBarriers(sanitation.sanitizedBarrierBoxes);
  physics.buildFromScene(scene);

  const walkSegment = (
    startX: number,
    startZ: number,
    endX: number,
    endZ: number,
    label: string,
  ): { x: number; y: number; z: number } => {
    let x = startX;
    let z = startZ;
    let y = getSurfaceHeightAt(x, z);
    const total = Math.hypot(endX - startX, endZ - startZ);
    const steps = Math.max(10, Math.ceil(total / 0.14));
    for (let i = 0; i < steps; i++) {
      const rem = Math.hypot(endX - x, endZ - z);
      if (rem < 0.05) break;
      const stepLen = Math.min(0.16, rem);
      const nx = x + ((endX - x) / rem) * stepLen;
      const nz = z + ((endZ - z) / rem) * stepLen;
      const clamped = clampToWalkable(x, z, nx, nz, y);
      const resolved = physics.resolveHorizontalCollision(x, z, clamped.x, clamped.z, y, 1.75, 0.40, 0.26);
      const bvhFloor = physics.sampleFloorHeight(resolved.x, resolved.z, y + 0.55);
      const analyticY = getSurfaceHeightAt(resolved.x, resolved.z);
      y = bvhFloor !== null ? Math.max(bvhFloor, analyticY) : analyticY;
      const moved = Math.hypot(resolved.x - x, resolved.z - z);
      assert.ok(moved > 0.01, `Blocked on "${label}" at (${x.toFixed(2)}, ${z.toFixed(2)}, y=${y.toFixed(2)}) -> target (${nx.toFixed(2)}, ${nz.toFixed(2)})`);
      x = resolved.x;
      z = resolved.z;
    }
    const finalDist = Math.hypot(endX - x, endZ - z);
    assert.ok(finalDist < 0.25, `Did not reach destination for "${label}": ended at (${x.toFixed(2)}, ${z.toFixed(2)}), dist=${finalDist.toFixed(2)}`);
    return { x, y, z };
  };

  // 1. Paschim Dwar gate entrance (center + off-axis)
  walkSegment(-91.0, 300.0, -76.0, 300.0, 'Paschim Dwar center');
  walkSegment(-88.0, 298.8, -76.0, 298.8, 'Paschim Dwar off-axis north');
  walkSegment(-88.0, 301.2, -76.0, 301.2, 'Paschim Dwar off-axis south');

  // 2. North & South perimeter gates
  walkSegment(c.northGateCenterX, c.minZ - 5.0, c.northGateCenterX, c.minZ + 5.0, 'North Gate entry');
  walkSegment(c.southGateCenterX, c.maxZ + 5.0, c.southGateCenterX, c.maxZ - 5.0, 'South Gate entry');

  // 3. Climb all 4 cardinal stairways AND enter all 4 open silver doors into Pradakshina gallery
  const westIn = walkSegment(c.centerX - 14.5, c.centerZ, c.centerX - 4.2, c.centerZ, 'West stairs -> West portal -> inside');
  assert.ok(Math.abs(westIn.y - c.plinthDeckY) < 0.08, `Expected deck Y inside West portal, got ${westIn.y.toFixed(2)}`);

  const eastIn = walkSegment(c.centerX + 14.5, c.centerZ, c.centerX + 4.2, c.centerZ, 'East stairs -> East portal -> inside');
  assert.ok(Math.abs(eastIn.y - c.plinthDeckY) < 0.08, `Expected deck Y inside East portal, got ${eastIn.y.toFixed(2)}`);

  const northIn = walkSegment(c.centerX, c.centerZ - 14.5, c.centerX, c.centerZ - 4.2, 'North stairs -> North portal -> inside');
  assert.ok(Math.abs(northIn.y - c.plinthDeckY) < 0.08, `Expected deck Y inside North portal, got ${northIn.y.toFixed(2)}`);

  const southIn = walkSegment(c.centerX, c.centerZ + 14.5, c.centerX, c.centerZ + 4.2, 'South stairs -> South portal -> inside');
  assert.ok(Math.abs(southIn.y - c.plinthDeckY) < 0.08, `Expected deck Y inside South portal, got ${southIn.y.toFixed(2)}`);

  // 4. Full Pradakshina circumambulation inside the temple around Garbhagriha
  const waypoints: Array<[number, number]> = [
    [-4.0, 0.0],
    [-4.0, -4.0],
    [0.0, -4.0],
    [4.0, -4.0],
    [4.0, 0.0],
    [4.0, 4.0],
    [0.0, 4.0],
    [-4.0, 4.0],
    [-4.0, 0.0],
  ];
  for (let i = 0; i < waypoints.length - 1; i++) {
    const [ax, az] = waypoints[i];
    const [bx, bz] = waypoints[i + 1];
    walkSegment(c.centerX + ax, c.centerZ + az, c.centerX + bx, c.centerZ + bz, `Pradakshina leg ${i}`);
  }
});

test('Main Pashupatinath Pagoda provides real THREE.Mesh cameraOccluders, smooth stair ramps, and authentic architectural detail without Z-fighting', () => {
  const textures = {} as unknown as ProceduralTextureSet;
  const mats = getPashupatinathMaterials(textures);
  assert.ok(mats.castGoldSculptureMat instanceof THREE.MeshStandardMaterial);
  assert.ok(mats.castSilverSculptureMat instanceof THREE.MeshStandardMaterial);

  const temple = buildPashupatinathMainPagoda(mats);
  temple.group.updateMatrixWorld(true);

  // Every cameraOccluder must be an actual Mesh (non-recursive raycaster.intersectObjects ignores Groups!)
  assert.ok(temple.cameraOccluders.length >= 2, `Expected >= 2 merged Mesh occluders, got ${temple.cameraOccluders.length}`);
  for (const occ of temple.cameraOccluders) {
    assert.ok(occ instanceof THREE.Mesh, `Expected cameraOccluder "${occ.name}" to be a THREE.Mesh for non-recursive raycasting`);
  }

  // Verify 4 invisible stair ramp colliders exist with upward-facing normals
  for (let side = 0; side < 4; side++) {
    const ramp = temple.group.getObjectByName(`PashupatiStairRamp_${side}`);
    assert.ok(ramp instanceof THREE.Mesh, `Expected PashupatiStairRamp_${side}`);
    assert.equal(ramp.userData.forceCollidable, true);
    const norm = ramp.geometry.getAttribute('normal');
    assert.ok(norm && norm.count === 4);
    for (let i = 0; i < norm.count; i++) {
      assert.ok(norm.getY(i) >= 0.72, `Stair ramp ${side} normal Y must be >= 0.72 walkable slope, got ${norm.getY(i)}`);
    }
  }

  // Verify valid finite vertex buffers across all meshes in Main Pagoda
  temple.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      const pos = obj.geometry.getAttribute('position');
      assert.ok(pos && pos.count > 0, 'Every temple mesh must have valid vertices');
      for (let i = 0; i < pos.count; i++) {
        assert.ok(Number.isFinite(pos.getX(i)) && Number.isFinite(pos.getY(i)) && Number.isFinite(pos.getZ(i)), 'Non-finite temple vertex');
      }
    }
  });
});

test('All 8 upgraded Pashupatinath Main Pagoda architectural & sculptural details have rich geometry, organic metal normals, shader flames & zero Z-fighting', () => {
  const textures = {} as unknown as ProceduralTextureSet;
  const mats = getPashupatinathMaterials(textures);

  // Materials: castGoldSculptureMat & castSilverSculptureMat must use micro-hammered castMetalNormal (not masonry grid)
  assert.ok(mats.castGoldSculptureMat.normalMap, 'castGoldSculptureMat must have a normalMap');
  assert.ok(mats.castSilverSculptureMat.normalMap, 'castSilverSculptureMat must have a normalMap');
  assert.equal(
    mats.castGoldSculptureMat.normalMap,
    mats.castSilverSculptureMat.normalMap,
    'Cast gold & silver sculptures should share organic hammered castMetalNormal',
  );
  assert.notEqual(
    mats.castGoldSculptureMat.normalMap,
    mats.sandstoneCopingMat.normalMap,
    'Cast gold sculpture must not use sandstone masonry normal map',
  );

  const assertCleanGroup = (grp: THREE.Object3D, label: string, minMeshes: number, checkCoplanarBoxes = true) => {
    grp.updateMatrixWorld(true);
    let meshCount = 0;
    const boxBounds: THREE.Box3[] = [];
    grp.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        meshCount++;
        const pos = obj.geometry.getAttribute('position');
        const norm = obj.geometry.getAttribute('normal');
        assert.ok(pos && pos.count > 0, `${label}: mesh missing positions`);
        assert.ok(norm && norm.count === pos.count, `${label}: mesh missing vertex normals`);
        for (let i = 0; i < pos.count; i++) {
          assert.ok(
            Number.isFinite(pos.getX(i)) && Number.isFinite(pos.getY(i)) && Number.isFinite(pos.getZ(i)),
            `${label}: non-finite vertex position`,
          );
          assert.ok(
            Number.isFinite(norm.getX(i)) && Number.isFinite(norm.getY(i)) && Number.isFinite(norm.getZ(i)),
            `${label}: non-finite vertex normal`,
          );
        }
        // Negative scale matrices flip FrontSide winding inside-out; mirrorGeometryX must be used instead
        assert.ok(obj.scale.x > 0 && obj.scale.y > 0 && obj.scale.z > 0, `${label}: unexpected negative scale`);
        if (
          checkCoplanarBoxes &&
          obj.geometry instanceof THREE.BoxGeometry &&
          Math.abs(obj.rotation.x) < 1e-4 &&
          Math.abs(obj.rotation.y) < 1e-4 &&
          Math.abs(obj.rotation.z) < 1e-4
        ) {
          boxBounds.push(new THREE.Box3().setFromObject(obj));
        }
      }
    });
    assert.ok(meshCount >= minMeshes, `${label}: expected >= ${minMeshes} meshes, got ${meshCount}`);

    if (checkCoplanarBoxes) {
      const eps = 1e-4;
      for (let i = 0; i < boxBounds.length; i++) {
        for (let j = i + 1; j < boxBounds.length; j++) {
          const a = boxBounds[i];
          const b = boxBounds[j];
          const overlapX = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x);
          const overlapZ = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z);
          const overlapY = Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y);
          if (overlapX > 0.01 && overlapZ > 0.01 && overlapY > 0.01) {
            assert.ok(Math.abs(a.max.y - b.max.y) > eps, `${label}: coplanar top BoxGeometry overlap at y=${a.max.y.toFixed(3)}`);
            assert.ok(
              Math.abs(a.min.x - b.min.x) > eps && Math.abs(a.max.x - b.max.x) > eps,
              `${label}: coplanar side-X BoxGeometry overlap at x=[${a.min.x.toFixed(3)}, ${a.max.x.toFixed(3)}]`,
            );
            assert.ok(
              Math.abs(a.min.z - b.min.z) > eps && Math.abs(a.max.z - b.max.z) > eps,
              `${label}: coplanar side-Z BoxGeometry overlap at z=[${a.min.z.toFixed(3)}, ${a.max.z.toFixed(3)}]`,
            );
          }
        }
      }
    }
    return meshCount;
  };

  // 1. Stairway Puja Thali (marigolds, leaves, katoris, RealisticDiyoFire shader)
  const thali = buildDetailedStairwayPujaThali(mats);
  assertCleanGroup(thali, 'StairwayPujaThali', 25);
  let thaliShaders = 0;
  thali.traverse((o) => {
    if (o instanceof THREE.Mesh && o.material instanceof THREE.ShaderMaterial) thaliShaders++;
  });
  assert.ok(thaliShaders >= 3, `Expected realistic shader flame on Puja Thali diyo, got ${thaliShaders}`);

  // 2 & 3. Stairway (Side 0 w/ Purna-Kalash Pancha-Ratna & Side 3 West w/ Simha, Makara corbels, outer non-clipping dadoes)
  const diyoFlameStub = new THREE.MeshBasicMaterial({ color: 0xffd275 });
  const stairCache = createTempleStairSharedCache();
  const stairSide0 = buildDetailedTempleStairway(0, PASHUPATI_COMPLEX.courtyardY, PASHUPATI_COMPLEX.plinthDeckY, 9.65, mats, diyoFlameStub, stairCache);
  const stairSide3 = buildDetailedTempleStairway(3, PASHUPATI_COMPLEX.courtyardY, PASHUPATI_COMPLEX.plinthDeckY, 9.65, mats, diyoFlameStub, stairCache);
  assertCleanGroup(stairSide0, 'StairSide0', 180, false);
  assertCleanGroup(stairSide3, 'StairSide3', 200, false);
  assert.ok(stairSide0.getObjectByName('PashupatiNewelMakaraCorbel'), 'Expected Makara corbel on stair newel');
  assert.ok(stairSide0.getObjectByName('PashupatiPurnaKalashPanchaRatna'), 'Expected Purna-Kalash Pancha-Ratna on N/E/S stair newel');
  assert.ok(stairSide0.getObjectByName('PashupatiPadmaDiyo'), 'Expected Padma-Diyo oil lamp on stair');
  const makaraSolo = buildSculptedNewelMakaraCorbel(mats);
  assertCleanGroup(makaraSolo, 'MakaraCorbel', 18);
  const purnaSolo = buildPurnaKalashPanchaRatna(mats);
  assertCleanGroup(purnaSolo, 'PurnaKalashPanchaRatna', 45);
  purnaSolo.updateMatrixWorld(true);
  const coconutMesh = purnaSolo.getObjectByName('PurnaKalashCoconut');
  assert.ok(coconutMesh instanceof THREE.Mesh, 'Expected PurnaKalashCoconut mesh on Purna-Kalash');
  const coconutMat = coconutMesh.material as THREE.MeshStandardMaterial;
  assert.equal(coconutMat.metalness, 0, 'Sacred coconut must be non-metallic fibrous husk, not gold metal');
  assert.ok(coconutMat.map instanceof THREE.Texture, 'Sacred coconut must bind procedural brown husk albedo texture');
  assert.ok(coconutMat.bumpMap instanceof THREE.Texture, 'Sacred coconut must bind procedural coir fiber bump texture');
  const coconutBox = new THREE.Box3().setFromObject(coconutMesh);
  assert.ok(coconutBox.max.y > 0.85, `Expected coconut apex seated atop Kalash neck (max.y=${coconutBox.max.y.toFixed(3)})`);

  let purnaMangoLeaves = 0;
  let mangoLeafMatSample: THREE.MeshStandardMaterial | null = null;
  purnaSolo.traverse((o) => {
    if (o instanceof THREE.Mesh && o.name === 'PurnaKalashMangoLeaf') {
      purnaMangoLeaves++;
      mangoLeafMatSample = o.material as THREE.MeshStandardMaterial;
    }
  });
  assert.equal(purnaMangoLeaves, 8, 'Expected 8 sculpted mango leaves ringing the Purna-Kalash mouth');
  assert.ok(mangoLeafMatSample, 'Expected mango leaf material sample');
  assert.ok((mangoLeafMatSample as THREE.MeshStandardMaterial).map instanceof THREE.Texture, 'Mango leaf must bind veined botanical albedo map');
  assert.ok((mangoLeafMatSample as THREE.MeshStandardMaterial).bumpMap instanceof THREE.Texture, 'Mango leaf must bind veined botanical bump map');
  assert.equal((mangoLeafMatSample as THREE.MeshStandardMaterial).side, THREE.DoubleSide, 'Mango leaf must render DoubleSide');

  // 4. Gwakhap Diyo Wall Niche
  const niche = buildGwakhapDiyoNiche(mats, diyoFlameStub);
  assertCleanGroup(niche, 'GwakhapDiyoNiche', 30);
  let nicheShaders = 0;
  niche.traverse((o) => {
    if (o instanceof THREE.Mesh && o.material instanceof THREE.ShaderMaterial) nicheShaders++;
  });
  assert.ok(nicheShaders >= 3, 'Expected realistic shader flame inside Gwakhap niche diyo');

  // 5. Ankhi Jhya Lattice Window + Torana Crest
  const win = buildCarvedAnkhiJhyaWindow(mats);
  assertCleanGroup(win, 'AnkhiJhyaWindow', 45);

  // 6. Tundal Carved Sal-Wood Roof Strut (tall & compact gate lengths: wood brackets never swallow deity)
  const strut = buildCarvedTundalStrut(2.85, true, mats);
  assertCleanGroup(strut, 'TundalStrut', 40);
  const compactStrut = buildCarvedTundalStrut(1.12, false, mats);
  assertCleanGroup(compactStrut, 'TundalStrutCompact', 40);
  compactStrut.updateMatrixWorld(true);
  const topB = compactStrut.getObjectByName('TundalTopBracket');
  const botB = compactStrut.getObjectByName('TundalBotBracket');
  const headM = compactStrut.getObjectByName('TundalDeityHead');
  const crownM = compactStrut.getObjectByName('TundalDeityCrown');
  const lotusM = compactStrut.getObjectByName('TundalLotusBase');
  assert.ok(topB && botB && headM && crownM && lotusM, 'Expected named Tundal brackets, head, crown & lotus base');
  const topBBox = new THREE.Box3().setFromObject(topB);
  const botBBox = new THREE.Box3().setFromObject(botB);
  const headBox = new THREE.Box3().setFromObject(headM);
  const crownBox = new THREE.Box3().setFromObject(crownM);
  const lotusBox = new THREE.Box3().setFromObject(lotusM);
  assert.ok(headBox.max.z > 0.14 && lotusBox.max.z > 0.14, 'Expected sculpted Tundal deity face & lotus proud on +Z front face');
  assert.ok(
    topBBox.min.y > crownBox.max.y + 0.08,
    `Expected TundalTopBracket (minY=${topBBox.min.y.toFixed(3)}) cleanly above deity crown (maxY=${crownBox.max.y.toFixed(3)})`,
  );
  assert.ok(
    botBBox.max.y < lotusBox.min.y - 0.10,
    `Expected TundalBotBracket (maxY=${botBBox.max.y.toFixed(3)}) cleanly below Padmapitha lotus base (minY=${lotusBox.min.y.toFixed(3)})`,
  );

  // 7. Guardian Plinth Elephant
  const elephant = buildGuardianPlinthElephant(mats);
  assertCleanGroup(elephant, 'GuardianElephant', 55);

  // 8. Repousse Silver & Gold Dvarapala Guardian (both sides)
  const dvarapalaL = buildSculptedDvarapala(-1, mats);
  const dvarapalaR = buildSculptedDvarapala(1, mats);
  assertCleanGroup(dvarapalaL, 'Dvarapala(-1)', 120);
  assertCleanGroup(dvarapalaR, 'Dvarapala(1)', 120);

  // Carved Dvarapala facial features: NO cream-white eyeballs, high-resolution carved cast-gold head (>= 3000 verts)
  for (const [label, dv] of [
    ['Dvarapala(-1)', dvarapalaL],
    ['Dvarapala(1)', dvarapalaR],
  ] as const) {
    let creamMeshes = 0;
    let maxGoldHeadVerts = 0;
    let hasBeveledPalm = false;
    dv.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        if (o.material === mats.creamPolychromeMat) creamMeshes++;
        if (o.material === mats.castGoldSculptureMat) {
          maxGoldHeadVerts = Math.max(maxGoldHeadVerts, o.geometry.getAttribute('position').count);
        }
        if (o.geometry instanceof THREE.ExtrudeGeometry && o.material === mats.castSilverSculptureMat) {
          hasBeveledPalm = true;
        }
      }
    });
    assert.equal(creamMeshes, 0, `${label}: Dvarapala must use carved cast-gold facial features (zero creamPolychromeMat eyeball spheres)`);
    assert.ok(maxGoldHeadVerts >= 3000, `${label}: Expected high-detail carved Dvarapala head >= 3000 verts, got ${maxGoldHeadVerts}`);
    assert.ok(hasBeveledPalm, `${label}: Expected beveled ExtrudeGeometry Abhaya palm instead of raw BoxGeometry cube`);
  }

  // Verify zero coplanar BoxGeometry Z-fighting across all 4 sanctum walls, jambs, headers, corners, and silver doors
  const unmergedTemple = buildPashupatinathMainPagoda(mats, { skipMerge: true });
  const sanctumWalls = unmergedTemple.group.getObjectByName('PashupatiSanctumWalls');
  assert.ok(sanctumWalls, 'Expected PashupatiSanctumWalls group');
  assertCleanGroup(sanctumWalls, 'PashupatiSanctumWalls', 200, true);

  // Verify lower horizontal Sal-wood cornice beams never collide with Ankhi Jhya golden torana crests
  const corniceBoxes: THREE.Box3[] = [];
  const windowToranaBoxes: THREE.Box3[] = [];
  sanctumWalls.updateMatrixWorld(true);
  sanctumWalls.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BoxGeometry && obj.material === mats.carvedSalWoodMat) {
      const box = new THREE.Box3().setFromObject(obj);
      const midY = (box.min.y + box.max.y) * 0.5;
      if (Math.abs(midY - (PASHUPATI_COMPLEX.plinthDeckY + 4.32)) < 0.08 && box.max.y - box.min.y < 0.30) {
        corniceBoxes.push(box);
      }
    }
    if (obj.name === 'PashupatiAnkhiJhyaWindow') {
      obj.traverse((wObj) => {
        if (wObj instanceof THREE.Mesh && (wObj.material === mats.castGoldSculptureMat || wObj.material === mats.agedBronzeMat)) {
          const wBox = new THREE.Box3().setFromObject(wObj);
          if (wBox.max.y > PASHUPATI_COMPLEX.plinthDeckY + 4.12) {
            windowToranaBoxes.push(wBox);
          }
        }
      });
    }
  });
  assert.ok(corniceBoxes.length >= 12, `Expected segmented lower wood cornices across 4 faces, got ${corniceBoxes.length}`);
  assert.ok(windowToranaBoxes.length >= 16, `Expected Ankhi Jhya golden torana crest meshes across 8 windows, got ${windowToranaBoxes.length}`);
  for (const cBox of corniceBoxes) {
    for (const tBox of windowToranaBoxes) {
      assert.equal(
        cBox.intersectsBox(tBox),
        false,
        'Upper horizontal wood cornice must not intersect Ankhi Jhya golden torana crest',
      );
    }
  }

  // Full Pagoda check: preserves 4 templeBells, 88 Kinkini rim bells, and >= 25.5m apex
  const temple = buildPashupatinathMainPagoda(mats);
  temple.group.updateMatrixWorld(true);
  assert.equal(temple.templeBells.length, 4, 'Expected 4 interactive corner courtyard bells');
  const kinkini = temple.group.getObjectByName('PashupatiKinkiniBells');
  assert.ok(kinkini, 'Expected PashupatiKinkiniBells group on pagoda eaves');
  const tBox = new THREE.Box3().setFromObject(temple.group);
  assert.ok(tBox.max.y - PASHUPATI_COMPLEX.courtyardY >= 25.5, 'Expected Main Pagoda Trishul apex >= 25.5m');

  // Visual polish checks: bloom-safe silver roughness & subtle sheen, mortar-free Elephant stone & front eyes, smooth marigolds
  assert.ok(mats.repousseSilverMat.roughness >= 0.44 && mats.repousseSilverMat.roughness <= 0.48, 'Repousse silver roughness gives subtle sheen without night bloom blowout');
  assert.ok(mats.repousseSilverMat.metalness >= 0.78, 'Repousse silver door metalness gives authentic metallic sheen');
  assert.ok(mats.castSilverSculptureMat.roughness >= 0.38 && mats.castSilverSculptureMat.roughness <= 0.42, 'Cast silver roughness gives subtle sheen without night bloom blowout');
  assert.notEqual(
    mats.sculptedElephantStoneMat.normalMap,
    mats.graniteFlagstoneMat.normalMap,
    'Guardian Elephant sculpted stone must not use mortar-grid flagstone normal map',
  );

  // Check Elephant uses sculptedElephantStoneMat, front-visible orbital eyes (z > 0.74), & forward Kalash cradle (z >= 1.08)
  const elephantObj = elephant.getObjectByName('PashupatiGuardianElephant') ?? elephant;
  let hasMortarGridOnAnimal = false;
  let eyeGroups = 0;
  let maxMeshZ = -Infinity;
  elephantObj.traverse((o) => {
    if (o instanceof THREE.Group && Math.abs(o.position.x) > 0.14 && Math.abs(o.position.x) < 0.20 && o.position.z > 0.72) {
      eyeGroups++;
    }
    if (o instanceof THREE.Mesh) {
      const m = o.material as THREE.MeshStandardMaterial;
      if (o.position.y > 0.44 && m.normalMap === mats.graniteFlagstoneMat.normalMap) {
        hasMortarGridOnAnimal = true;
      }
      maxMeshZ = Math.max(maxMeshZ, o.position.z);
    }
  });
  assert.equal(hasMortarGridOnAnimal, false, 'Elephant sculpture body/head/legs must be mortar-free');
  assert.equal(eyeGroups, 2, 'Expected bilateral front-visible orbital eye groups on Guardian Elephant');
  assert.ok(maxMeshZ >= 1.08, `Expected Elephant held Kalash cradled forward at z >= 1.08, got ${maxMeshZ.toFixed(3)}`);

  // Marigold geometry smoothness check (28x16 sphere > 400 vertices, not low-poly faceted dome)
  const thaliMeshVerts: number[] = [];
  thali.traverse((o) => {
    if (o instanceof THREE.Mesh && o.geometry.getAttribute('position').count > 400) {
      thaliMeshVerts.push(o.geometry.getAttribute('position').count);
    }
  });
  assert.ok(thaliMeshVerts.length >= 11, 'Expected high-detail multi-tiered marigold blossoms on Puja Thali');
});

test('Garbhagriha inner sanctum features sculpted Chaturmukha faces, scale-textured Vasuki Naga, articulated Kalash chains, non-piercing corner Ghanta bells & stripe-free coffered ceiling', () => {
  const textures = {} as unknown as ProceduralTextureSet;
  const mats = getPashupatinathMaterials(textures);
  const gm = getGarbhagrihaMaterials(mats);

  const assertNoZFightingOrNan = (grp: THREE.Object3D, label: string, minMeshes: number, checkBoxes = true) => {
    grp.updateMatrixWorld(true);
    let meshes = 0;
    const boxes: THREE.Box3[] = [];
    grp.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        meshes++;
        const pos = obj.geometry.getAttribute('position');
        assert.ok(pos && pos.count > 0, `${label}: mesh missing positions`);
        for (let i = 0; i < pos.count; i++) {
          assert.ok(
            Number.isFinite(pos.getX(i)) && Number.isFinite(pos.getY(i)) && Number.isFinite(pos.getZ(i)),
            `${label}: non-finite vertex`,
          );
        }
        assert.ok(obj.scale.x > 0 && obj.scale.y > 0 && obj.scale.z > 0, `${label}: negative scale`);
        if (
          checkBoxes &&
          obj.geometry instanceof THREE.BoxGeometry &&
          Math.abs(obj.rotation.x) < 1e-4 &&
          Math.abs(obj.rotation.y) < 1e-4 &&
          Math.abs(obj.rotation.z) < 1e-4
        ) {
          boxes.push(new THREE.Box3().setFromObject(obj));
        }
      }
    });
    assert.ok(meshes >= minMeshes, `${label}: expected >= ${minMeshes} meshes, got ${meshes}`);
    if (checkBoxes) {
      const eps = 1e-4;
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const a = boxes[i];
          const b = boxes[j];
          const ox = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x);
          const oz = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z);
          const oy = Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y);
          if (ox > 0.01 && oz > 0.01 && oy > 0.01) {
            assert.ok(Math.abs(a.max.y - b.max.y) > eps, `${label}: coplanar top BoxGeometry at y=${a.max.y.toFixed(3)}`);
            assert.ok(
              Math.abs(a.min.x - b.min.x) > eps && Math.abs(a.max.x - b.max.x) > eps,
              `${label}: coplanar X BoxGeometry`,
            );
            assert.ok(
              Math.abs(a.min.z - b.min.z) > eps && Math.abs(a.max.z - b.max.z) > eps,
              `${label}: coplanar Z BoxGeometry`,
            );
          }
        }
      }
    }
  };

  // 1. Chaturmukha Shiva Lingam + Yoni-Peeth + Vasuki Naga + Abhisheka Kalash
  const lingamAsm = buildDetailedChaturmukhaShivaLingamAssembly(mats);
  assertNoZFightingOrNan(lingamAsm.sanctumGroup, 'DetailedChaturmukhaLingam', 250, true);
  assert.ok(lingamAsm.sanctumGroup.getObjectByName('PashupatiYoniPeeth'), 'Expected Yoni-Peeth group');
  assert.ok(lingamAsm.sanctumGroup.getObjectByName('PashupatiVasukiNaga'), 'Expected Vasuki Naga group');
  assert.ok(lingamAsm.sanctumGroup.getObjectByName('PashupatiAbhishekaKalash'), 'Expected Abhisheka Kalash');
  assert.ok(lingamAsm.sanctumGroup.getObjectByName('PashupatiCopperKund'), 'Expected PashupatiCopperKund vessel');
  assert.equal(lingamAsm.droplet.userData.noMerge, true);
  assert.equal(lingamAsm.splashRing.userData.noMerge, true);
  assert.equal(lingamAsm.kundDroplet.userData.noMerge, true);
  assert.equal(lingamAsm.kundSplashRing.userData.noMerge, true);

  // Verify smooth glossy black Shaligram Lingam (no carved facial reliefs) + bold Tripundra/Kumkum tilak + Vasuki scale normalMap
  for (let s = 0; s < 4; s++) {
    assert.equal(
      lingamAsm.sanctumGroup.getObjectByName(`PashupatiChaturmukhaFace_${s}`),
      undefined,
      'Shiva Lingam black stone must not contain facial reliefs',
    );
  }
  const shaligramLingam = lingamAsm.sanctumGroup.getObjectByName('PashupatiShaligramLingam') as THREE.Mesh | undefined;
  assert.ok(shaligramLingam instanceof THREE.Mesh, 'Expected smooth PashupatiShaligramLingam core');
  assert.ok(
    shaligramLingam.geometry.getAttribute('position').count >= 900,
    `Expected smooth 48-seg Shaligram Lingam >= 900 verts, got ${shaligramLingam.geometry.getAttribute('position').count}`,
  );
  const lingamTripundra = lingamAsm.sanctumGroup.getObjectByName('PashupatiLingamTripundra');
  assert.ok(lingamTripundra && lingamTripundra.children.length === 5, 'Expected 3 Tripundra bars + rim + crimson bindi');
  assert.ok(gm.nagaScaleSilverMat.normalMap, 'Vasuki Naga silver must carry scale normalMap');

  // Verify high-res composite Kinkini bells (24-seg hollow bell + hanger + Pipal clapper)
  const templeKinkiniCheck = buildPashupatinathMainPagoda(mats);
  const kinkiniMesh = templeKinkiniCheck.group.getObjectByName('PashupatiKinkiniBells') as THREE.InstancedMesh | undefined;
  assert.ok(kinkiniMesh instanceof THREE.InstancedMesh && kinkiniMesh.count === 88);
  assert.ok(
    kinkiniMesh.geometry.getAttribute('position').count >= 800,
    `Expected high-res composite Kinkini bell >= 800 verts, got ${kinkiniMesh.geometry.getAttribute('position').count}`,
  );

  // 2. Sanctuary Corner Ghanta Bell: chain stops cleanly above swingPivot, clapper centered inside hollow cavity
  const bell = buildSanctuaryCornerGhantaBell(-4.35, -4.35, PASHUPATI_COMPLEX.plinthDeckY, mats);
  assertNoZFightingOrNan(bell, 'SanctuaryCornerBell', 35, true);
  const swingPivot = bell.userData.bellSwingPivot as THREE.Group;
  const clapperPivot = bell.userData.bellClapperPivot as THREE.Group;
  assert.ok(swingPivot && clapperPivot, 'Corner bell must expose bellSwingPivot & bellClapperPivot');
  bell.updateMatrixWorld(true);
  let bellBodyVerts = 0;
  let piercedChainLinks = 0;
  bell.traverse((o) => {
    if (o instanceof THREE.Mesh && o.parent === bell && o.geometry instanceof THREE.TorusGeometry) {
      const box = new THREE.Box3().setFromObject(o);
      if (box.min.y < swingPivot.getWorldPosition(new THREE.Vector3()).y - 0.02) {
        piercedChainLinks++;
      }
    }
    if (o instanceof THREE.Mesh && o.material === mats.agedBronzeMat) {
      bellBodyVerts = Math.max(bellBodyVerts, o.geometry.getAttribute('position').count);
    }
  });
  assert.equal(piercedChainLinks, 0, 'Bell suspension chain links must terminate cleanly above swingPivot');
  assert.ok(bellBodyVerts >= 500, `Expected 36-seg Lathe bell body >= 500 verts, got ${bellBodyVerts}`);

  // 3. Railing, Pillar, Coffered Ceiling, Portal Sconce & Floor Mandala
  const railing = buildDetailedGarbhagrihaRailing(PASHUPATI_COMPLEX.railingHalf, PASHUPATI_COMPLEX.plinthDeckY, mats);
  assertNoZFightingOrNan(railing, 'GarbhagrihaRailing', 80, true);

  const pillar = buildSanctumOctagonalPillar(-5.25, -5.25, PASHUPATI_COMPLEX.plinthDeckY, mats);
  assertNoZFightingOrNan(pillar, 'SanctumPillar', 10, true);

  const ceiling = buildCofferedSanctumCeiling(PASHUPATI_COMPLEX.plinthDeckY, mats);
  assertNoZFightingOrNan(ceiling, 'CofferedCeiling', 30, true);
  // Ensure ceiling does not use striped carvedSalWoodMat
  let stripedCeilingMeshes = 0;
  ceiling.traverse((o) => {
    if (o instanceof THREE.Mesh && o.material === mats.carvedSalWoodMat) stripedCeilingMeshes++;
  });
  assert.equal(stripedCeilingMeshes, 0, 'Coffered ceiling must use seamless cofferTimberMat without border stripes');

  const sconce = buildInteriorPortalSconce(mats);
  assertNoZFightingOrNan(sconce, 'InteriorPortalSconce', 15, true);
  let sconceShaders = 0;
  sconce.traverse((o) => {
    if (o instanceof THREE.Mesh && o.material instanceof THREE.ShaderMaterial) sconceShaders++;
  });
  assert.ok(sconceShaders >= 3, `Expected realistic shader flame on interior sconce, got ${sconceShaders}`);

  const floorMandala = buildSanctumFloorMandalaAndOfferings(PASHUPATI_COMPLEX.plinthDeckY, mats);
  assertNoZFightingOrNan(floorMandala, 'SanctumFloorMandala', 80, false);
});

test('Shikhara threshold Diyo lamps & ghee pools tone down lava glare, and Chautara trees & bird nests render hyper-detailed anatomy with zero Z-fighting', () => {
  const textures = {} as unknown as ProceduralTextureSet;
  const mats = getPashupatinathMaterials(textures);
  const c = PASHUPATI_COMPLEX;

  // 1. Shikhara threshold Diyo lamp sits safely forward/clear of wood doors & toned-down PointLight intensity
  const shikhara = buildDetailedShikharaShrine(mats);
  const localDiyo = shikhara.userData.thresholdDiyoLocalPos as THREE.Vector3;
  assert.ok(localDiyo.z >= 1.70, `Threshold Diyo must sit forward clear of carved wooden door, got z=${localDiyo.z}`);

  const complex = createPashupatinathComplex(textures);
  const shikharaBeaconLights = complex.beaconLights.filter(
    (l) => l.userData.intensityScale === 0.34 && l.distance <= 5.6,
  );
  assert.equal(shikharaBeaconLights.length, 8, 'Expected 8 toned-down Shikhara threshold Diyo beacon lights');

  // 2. Hyper-detailed Chautara Trees (Rudraksha & Bel): bark fissures, multi-branch trunk, InstancedMesh foliage, zero Z-fighting
  for (const spec of PASHUPATI_CHAUTARA_TREES) {
    const built = buildDetailedChautaraTree(spec, mats);
    built.group.updateMatrixWorld(true);
    assert.ok(built.branchHangAnchors.length >= 2, `Expected branch hang anchors on ${spec.species} Chautara tree`);

    let usesCarvedSalWood = false;
    let leafCardCount = 0;
    let fruitCount = 0;
    let barkMeshVerts = 0;
    const boxes: THREE.Box3[] = [];

    built.group.traverse((obj) => {
      if (obj instanceof THREE.InstancedMesh) {
        if (obj.name.startsWith('PashupatiTreeLeaves_')) leafCardCount += obj.count;
        else fruitCount += obj.count;
      } else if (obj instanceof THREE.Mesh) {
        if (obj.material === mats.carvedSalWoodMat) usesCarvedSalWood = true;
        const pos = obj.geometry.getAttribute('position');
        assert.ok(pos && pos.count > 0);
        for (let i = 0; i < pos.count; i++) {
          assert.ok(
            Number.isFinite(pos.getX(i)) && Number.isFinite(pos.getY(i)) && Number.isFinite(pos.getZ(i)),
            'Tree mesh vertex must be finite',
          );
        }
        assert.ok(obj.scale.x > 0 && obj.scale.y > 0 && obj.scale.z > 0, 'Tree mesh scale must be positive');
        if (pos.count > 1000) barkMeshVerts = Math.max(barkMeshVerts, pos.count);
        if (obj.geometry instanceof THREE.BoxGeometry) {
          boxes.push(new THREE.Box3().setFromObject(obj));
        }
      }
    });

    assert.equal(usesCarvedSalWood, false, 'Chautara tree must not reuse smooth door carvedSalWoodMat');
    assert.ok(barkMeshVerts >= 1500, `Expected gnarled trunk + roots + multi-tier limbs >= 1500 verts, got ${barkMeshVerts}`);
    assert.ok(leafCardCount >= 200, `Expected dense InstancedMesh botanical leaf cards (>=200), got ${leafCardCount}`);
    assert.ok(fruitCount >= 12, `Expected Rudraksha/Bel fruits (>=12), got ${fruitCount}`);

    // Verify soilBed sits cleanly above brickBase top with zero coplanar overlap
    const eps = 1e-4;
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const b = boxes[j];
        const ox = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x);
        const oz = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z);
        const oy = Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y);
        if (ox > 0.01 && oz > 0.01 && oy > 0.01) {
          assert.ok(Math.abs(a.max.y - b.max.y) > eps, `Chautara BoxGeometry coplanar top overlap at y=${a.max.y.toFixed(3)}`);
        }
      }
    }
    built.group.updateMatrixWorld(true);
    const treeBox = new THREE.Box3().setFromObject(built.group);
    assert.ok(
      Number.isFinite(treeBox.min.x) && Number.isFinite(treeBox.max.y) && treeBox.max.y > 4.5,
      `Expected finite tree bounding box > 4.5m tall, got maxY=${treeBox.max.y}`,
    );
    built.update(2.4, 1.3);
  }

  // 3. Hyper-detailed Bird Nest (replaces flat cardboard tray): woven twigs, straw, moss, feather down, ovoid eggs, perch & shrine plaque
  const nest = buildHyperDetailedBirdNest('test-nest', 'Sanctuary Nest', 0, c.courtyardY, 0, 0.4, 0);
  nest.updateMatrixWorld(true);
  const nestBox = new THREE.Box3().setFromObject(nest);
  assert.ok(Number.isFinite(nestBox.min.x) && Number.isFinite(nestBox.max.y));
  let nestMeshes = 0;
  let totalNestVerts = 0;
  let latheCount = 0;
  nest.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      nestMeshes++;
      const pos = obj.geometry.getAttribute('position');
      assert.ok(pos && pos.count > 0);
      totalNestVerts += pos.count;
      if (obj.geometry instanceof THREE.LatheGeometry) latheCount++;
      assert.ok(obj.scale.x > 0 && obj.scale.y > 0 && obj.scale.z > 0);
      for (let i = 0; i < pos.count; i++) {
        assert.ok(Number.isFinite(pos.getX(i)) && Number.isFinite(pos.getY(i)) && Number.isFinite(pos.getZ(i)));
      }
    }
  });
  assert.ok(nestMeshes >= 12, `Expected multi-material woven nest components (>=12 meshes), got ${nestMeshes}`);
  assert.ok(totalNestVerts >= 5000, `Expected high-detail interwoven twig/straw/moss/egg geometry (>=5000 verts), got ${totalNestVerts}`);
  assert.ok(latheCount >= 5, `Expected sculpted Lathe cradle, ovoid eggs, turned post & finial (>=5), got ${latheCount}`);
});

test('Articulated courtyard macaques eat bananas, randomly throw banana->branch hang OR peel->shoulder climb, return to eat, and trigger situational SFX', () => {
  const textures = {} as unknown as ProceduralTextureSet;
  const mats = getPashupatinathMaterials(textures);
  const c = PASHUPATI_COMPLEX;

  const chautaraBuilds = PASHUPATI_CHAUTARA_TREES.map((spec) => buildDetailedChautaraTree(spec, mats));
  const monkeysBuilt = buildDetailedCourtyardMonkeys(c.courtyardY, chautaraBuilds);
  assert.equal(monkeysBuilt.monkeys.length, 4, 'Expected 4 articulated courtyard macaques');

  for (const mk of monkeysBuilt.monkeys) {
    let partCount = 0;
    mk.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        partCount++;
        const pos = obj.geometry.getAttribute('position');
        assert.ok(pos && pos.count > 0);
        assert.ok(obj.scale.x > 0 && obj.scale.y > 0 && obj.scale.z > 0);
      }
    });
    assert.ok(partCount >= 28, `Expected articulated macaque anatomy (>=28 meshes), got ${partCount}`);
    assert.equal(mk.phase, 'eating');
    assert.equal(mk.handBanana.visible, true);
  }

  const m0 = monkeysBuilt.monkeys[0];
  const sfxLog: MonkeySoundEvent[] = [];
  const makeEnv = (
    overrides: Parameters<typeof monkeysBuilt.update>[0] extends infer E
      ? Partial<E> & { elapsed: number; playerLocalX: number }
      : never,
  ) => ({
    dt: 0.05,
    windSpeed: 0.7,
    windX: 0.5,
    windZ: 0.2,
    sunColorHex: '#ffffff',
    skyColorHex: '#87ceeb',
    lanternIntensity: 0.2,
    weather: 'clear',
    playerY: c.courtyardY,
    playerLocalZ: m0.spec.z,
    playerForwardX: 0,
    playerForwardZ: -1,
    isPlaying: true,
    ...overrides,
  });

  // A. When player is in the near Chautara area (~6m), monkey eats banana & emits eat_chatter
  let t = 0;
  for (let i = 0; i < 90; i++) {
    t += 0.05;
    monkeysBuilt.update(
      makeEnv({
        elapsed: t,
        playerLocalX: m0.spec.x + 6.0,
        randomFn: () => 0.9,
        onMonkeySfx: (e) => sfxLog.push(e),
      }),
      c.courtyardY,
    );
  }
  assert.equal(m0.phase, 'eating');
  assert.equal(m0.handBanana.visible, true);
  assert.ok(sfxLog.some((e) => e.monkeyId === m0.id && e.kind === 'eat_chatter'), 'Expected eat_chatter SFX while eating');

  // B. Branch-hang random outcome (randomFn = 0.9 -> throws banana & leaps to tree branch!)
  sfxLog.length = 0;
  for (let i = 0; i < 55; i++) {
    t += 0.05;
    monkeysBuilt.update(
      makeEnv({
        elapsed: t,
        playerLocalX: m0.spec.x + 1.8,
        randomFn: () => 0.9,
        onMonkeySfx: (e) => sfxLog.push(e),
      }),
      c.courtyardY,
    );
  }
  assert.equal(m0.phase, 'hanging_branch', 'Expected monkey to hang on Chautara tree branch after throwing banana');
  assert.equal(m0.handBanana.visible, false);
  assert.ok(sfxLog.some((e) => e.monkeyId === m0.id && e.kind === 'screech_throw'), 'Expected screech_throw SFX');
  assert.ok(sfxLog.some((e) => e.monkeyId === m0.id && e.kind === 'banana_splat'), 'Expected banana_splat SFX');
  assert.ok(sfxLog.some((e) => e.monkeyId === m0.id && e.kind === 'branch_grab'), 'Expected branch_grab SFX');

  // Move player away (> 6.2m) -> monkey climbs down from branch and goes back to eating banana
  for (let i = 0; i < 65; i++) {
    t += 0.05;
    monkeysBuilt.update(
      makeEnv({
        elapsed: t,
        playerLocalX: m0.spec.x + 10.5,
        randomFn: () => 0.9,
        onMonkeySfx: (e) => sfxLog.push(e),
      }),
      c.courtyardY,
    );
  }
  assert.equal(m0.phase, 'eating');
  assert.equal(m0.handBanana.visible, true);

  // Advance cooldown cleanly
  for (let i = 0; i < 80; i++) {
    t += 0.05;
    monkeysBuilt.update(
      makeEnv({
        elapsed: t,
        playerLocalX: m0.spec.x + 10.5,
      }),
      c.courtyardY,
    );
  }

  // C. Shoulder-climb random outcome (randomFn = 0.1 -> throws banana peel & leaps onto player shoulder!)
  sfxLog.length = 0;
  let px = m0.spec.x + 1.5;
  for (let i = 0; i < 75; i++) {
    t += 0.05;
    monkeysBuilt.update(
      makeEnv({
        elapsed: t,
        playerLocalX: px,
        playerForwardX: 1,
        playerForwardZ: 0,
        playerBodyYaw: Math.PI * 0.5,
        isFirstPerson: false,
        randomFn: () => 0.1,
        onMonkeySfx: (e) => sfxLog.push(e),
      }),
      c.courtyardY,
    );
  }
  assert.equal(m0.phase, 'on_shoulder', 'Expected monkey to climb onto player shoulder after throwing peel');
  assert.ok(sfxLog.some((e) => e.monkeyId === m0.id && e.kind === 'peel_splat'), 'Expected peel_splat SFX');
  assert.ok(sfxLog.some((e) => e.monkeyId === m0.id && e.kind === 'shoulder_hop'), 'Expected shoulder_hop SFX');
  assert.ok(sfxLog.some((e) => e.monkeyId === m0.id && e.kind === 'shoulder_chatter'), 'Expected shoulder_chatter SFX');

  // Walk slightly while still inside near area -> monkey stays clinging smoothly to player shoulder!
  px = m0.spec.x + 4.5;
  monkeysBuilt.update(
    makeEnv({
      elapsed: t + 0.05,
      playerLocalX: px,
      playerForwardX: 1,
      playerForwardZ: 0,
      playerBodyYaw: Math.PI * 0.5,
      isFirstPerson: false,
      randomFn: () => 0.1,
    }),
    c.courtyardY,
  );
  assert.equal(m0.phase, 'on_shoulder');
  assert.ok(
    Math.hypot(m0.root.position.x - px, m0.root.position.z - m0.spec.z) < 0.8,
    'Monkey perched on shoulder must track moving player shoulder anchor',
  );

  // Walk past near area (> 8.5m) -> monkey drops back from shoulder and returns to Chautara to eat banana again!
  px = m0.spec.x + 11.0;
  let sawFalling = false;
  for (let i = 0; i < 40; i++) {
    t += 0.05;
    monkeysBuilt.update(
      makeEnv({
        elapsed: t,
        playerLocalX: px,
        playerForwardX: 1,
        playerForwardZ: 0,
        playerBodyYaw: Math.PI * 0.5,
        isFirstPerson: false,
        randomFn: () => 0.1,
        onMonkeySfx: (e) => sfxLog.push(e),
      }),
      c.courtyardY,
    );
    if (m0.phase === 'falling_from_shoulder') sawFalling = true;
  }
  assert.ok(sawFalling, 'Expected monkey to transition through falling_from_shoulder when player leaves near area');
  assert.equal(m0.phase, 'eating', 'Expected monkey to return cleanly to eating banana on Chautara');
  assert.equal(m0.handBanana.visible, true);
  assert.ok(sfxLog.some((e) => e.monkeyId === m0.id && e.kind === 'shoulder_drop'), 'Expected shoulder_drop SFX');

  // D. Exercise SoundEngine situational monkey synthesizer with MockAudioContext
  class FakeParam {
    value = 0;
    constructor(v = 0) {
      this.value = v;
    }
    setValueAtTime(v: number) {
      this.value = v;
    }
    linearRampToValueAtTime(v: number) {
      this.value = v;
    }
    exponentialRampToValueAtTime(v: number) {
      this.value = v;
    }
    setTargetAtTime(v: number) {
      this.value = v;
    }
    cancelScheduledValues() {}
  }
  class FakeAudioNode {
    connect(t: unknown) {
      return t;
    }
    disconnect() {}
  }
  class FakeOsc extends FakeAudioNode {
    type = 'sine';
    frequency = new FakeParam(440);
    onended: (() => void) | null = null;
    start() {}
    stop() {
      this.onended?.();
    }
  }
  class FakeBufSrc extends FakeAudioNode {
    buffer: unknown = null;
    loop = false;
    onended: (() => void) | null = null;
    start() {}
    stop() {
      this.onended?.();
    }
  }
  class FakeFilt extends FakeAudioNode {
    type = 'bandpass';
    frequency = new FakeParam(800);
    Q = new FakeParam(1);
  }
  class FakeGainNode extends FakeAudioNode {
    gain = new FakeParam(1);
  }
  class FakePan extends FakeAudioNode {
    pan = new FakeParam(0);
    positionX = new FakeParam(0);
    positionY = new FakeParam(0);
    positionZ = new FakeParam(0);
  }
  class FakeAudioCtx {
    currentTime = 1.0;
    sampleRate = 48000;
    state = 'running';
    destination = new FakeAudioNode();
    listener = {};
    resume() {
      return Promise.resolve();
    }
    close() {
      return Promise.resolve();
    }
    createBuffer(_c: number, len: number) {
      const d = new Float32Array(len);
      return { length: len, getChannelData: () => d };
    }
    createBufferSource() {
      return new FakeBufSrc();
    }
    createBiquadFilter() {
      return new FakeFilt();
    }
    createGain() {
      return new FakeGainNode();
    }
    createOscillator() {
      return new FakeOsc();
    }
    createStereoPanner() {
      return new FakePan();
    }
    createPanner() {
      return new FakePan();
    }
  }

  const prevWin = (globalThis as Record<string, unknown>).window;
  (globalThis as Record<string, unknown>).window = { AudioContext: FakeAudioCtx };
  try {
    soundEngine.dispose();
    soundEngine.setEnabled(true);
    const beforeCount = soundEngine.getMonkeySfxStatus().count;
    for (const kind of [
      'eat_chatter',
      'screech_throw',
      'banana_splat',
      'peel_splat',
      'branch_grab',
      'shoulder_hop',
      'shoulder_chatter',
      'shoulder_drop',
    ] as const) {
      soundEngine.playMonkeySound({
        monkeyId: `test-${kind}`,
        kind,
        x: m0.spec.x,
        y: m0.spec.y,
        z: m0.spec.z,
        pan: 0.2,
        distanceGain: 0.9,
      });
    }
    const status = soundEngine.getMonkeySfxStatus();
    assert.equal(status.count, beforeCount + 8, 'Expected all 8 situational monkey SFX kinds to synthesize cleanly');
    assert.equal(status.lastKind, 'shoulder_drop');
  } finally {
    soundEngine.dispose();
    if (prevWin === undefined) delete (globalThis as Record<string, unknown>).window;
    else (globalThis as Record<string, unknown>).window = prevWin;
  }
});

test('Monkey eats banana at mouth, thrown banana/peel visibly land on courtyard ground, tree leaves & fruits attach to stems, Chautara nests sit in branches, and nest/tree spatial audio triggers', () => {
  const textures = {} as unknown as ProceduralTextureSet;
  const mats = getPashupatinathMaterials(textures);
  const c = PASHUPATI_COMPLEX;

  // 1. Tree leaf & fruit attachment integrity: 0 floating sky leaves or stemless fruits
  const chautaraBuilds = PASHUPATI_CHAUTARA_TREES.map((spec) => buildDetailedChautaraTree(spec, mats));
  for (const ct of chautaraBuilds) {
    assert.ok(ct.twigCurvePoints.length >= 200, `Expected dense woody twig nodes on ${ct.treeId}`);
    assert.ok(ct.leafAttachmentPoints.length >= 400, `Expected dense leaf attachments on ${ct.treeId}`);
    assert.ok(ct.fruitAttachmentData.length >= 12, `Expected stemmed fruits on ${ct.treeId}`);
    assert.ok(ct.branchNestAnchors.length >= 1, `Expected tree branch nest anchors on ${ct.treeId}`);

    for (const lp of ct.leafAttachmentPoints) {
      let minDist = Infinity;
      for (const tp of ct.twigCurvePoints) {
        const d = lp.distanceTo(tp);
        if (d < minDist) minDist = d;
      }
      assert.ok(
        minDist <= 0.055,
        `Detected floating leaf attachment (${lp.x.toFixed(2)}, ${lp.y.toFixed(2)}, ${lp.z.toFixed(2)}) ${minDist.toFixed(3)}m from nearest twig`,
      );
    }

    for (const fr of ct.fruitAttachmentData) {
      const pedicelLen = fr.twigAnchor.distanceTo(fr.stemEnd);
      const fruitGap = fr.stemEnd.distanceTo(fr.fruitPos);
      assert.ok(pedicelLen >= 0.05 && pedicelLen <= 0.35, `Invalid pedicel length ${pedicelLen.toFixed(3)}`);
      assert.ok(fruitGap <= 0.12, `Fruit center detached from calyx stem end by ${fruitGap.toFixed(3)}m`);
    }
  }

  // 2. Chautara Bird Nests mount inside tree branches (no flat square platter on masonry)
  const flockBuilt = buildDetailedCourtyardPigeons(c.courtyardY, chautaraBuilds);
  const chautaraNests = flockBuilt.nestSites.filter((n) => n.id.startsWith('nest-chautara-'));
  assert.equal(chautaraNests.length, 4, 'Expected 4 Chautara tree-branch nests');
  for (const site of chautaraNests) {
    assert.equal(site.branchMounted, true, `Expected ${site.id} to be branchMounted`);
    assert.ok(
      site.y >= c.courtyardY + 2.8,
      `Expected Chautara nest ${site.id} mounted up in branches (>= ${c.courtyardY + 2.8}), got y=${site.y.toFixed(2)}`,
    );
  }
  const branchNestMesh = buildHyperDetailedBirdNest('test-branch-nest', 'Branch Nest', 0, c.courtyardY + 3.6, 0, 0.5, 0, {
    branchMounted: true,
  });
  assert.equal(branchNestMesh.userData.branchMounted, true);

  // 3. Monkey brings banana pulp close to mouth (not held out to the side like a biceps curl)
  const monkeysBuilt = buildDetailedCourtyardMonkeys(c.courtyardY, chautaraBuilds);
  const m0 = monkeysBuilt.monkeys[0];
  let minMouthDist = Infinity;
  const mouthWorld = new THREE.Vector3();
  const pulpWorld = new THREE.Vector3();
  const pulpMarker = m0.handBanana.getObjectByName(`MonkeyBananaPulpTip_${m0.id}`);
  assert.ok(pulpMarker, 'Expected MonkeyBananaPulpTip marker inside handBanana');

  const monkeySfxLog: MonkeySoundEvent[] = [];
  const treeSfxLog: TreeSoundEvent[] = [];
  let t = 0;
  for (let i = 0; i < 60; i++) {
    t += 0.05;
    monkeysBuilt.update(
      {
        elapsed: t,
        dt: 0.05,
        windSpeed: 0.8,
        windX: 0.5,
        windZ: 0.2,
        sunColorHex: '#ffffff',
        skyColorHex: '#87ceeb',
        lanternIntensity: 0.2,
        weather: 'clear',
        worldOriginX: c.centerX,
        worldOriginZ: c.centerZ,
        playerLocalX: m0.spec.x + 6.0,
        playerY: c.courtyardY,
        playerLocalZ: m0.spec.z,
        playerForwardX: -1,
        playerForwardZ: 0,
        isPlaying: true,
        randomFn: () => 0.9,
        onMonkeySfx: (evt) => monkeySfxLog.push(evt),
      },
      c.courtyardY,
    );
    monkeysBuilt.group.updateMatrixWorld(true);
    m0.jawPivot.getWorldPosition(mouthWorld);
    pulpMarker.getWorldPosition(pulpWorld);
    const d = mouthWorld.distanceTo(pulpWorld);
    if (d < minMouthDist) minMouthDist = d;
  }
  assert.ok(
    minMouthDist < 0.14,
    `Expected peeled banana pulp tip to reach monkey mouth (< 0.14m), got ${minMouthDist.toFixed(3)}m`,
  );

  // Also verify MonkeySoundEvent uses real world coordinates (fixed coordinate bug)
  assert.ok(monkeySfxLog.length >= 1, 'Expected monkey SFX emitted when player stands nearby');
  assert.ok(
    Math.abs(monkeySfxLog[0].x - (c.centerX + m0.spec.x)) < 3.0,
    `Expected world-space MonkeySoundEvent.x near ${c.centerX + m0.spec.x}, got ${monkeySfxLog[0].x}`,
  );

  // 4. Thrown banana lands cleanly on open courtyard flagstones outside Chautara masonry & persists > 12s
  for (let i = 0; i < 55; i++) {
    t += 0.05;
    monkeysBuilt.update(
      {
        elapsed: t,
        dt: 0.05,
        windSpeed: 0.8,
        windX: 0.5,
        windZ: 0.2,
        sunColorHex: '#ffffff',
        skyColorHex: '#87ceeb',
        lanternIntensity: 0.2,
        weather: 'clear',
        worldOriginX: c.centerX,
        worldOriginZ: c.centerZ,
        playerLocalX: m0.spec.x + 2.0,
        playerY: c.courtyardY,
        playerLocalZ: m0.spec.z,
        playerForwardX: -1,
        playerForwardZ: 0,
        isPlaying: true,
        randomFn: () => 0.9,
        onTreeSfx: (evt) => treeSfxLog.push(evt),
      },
      c.courtyardY,
    );
  }
  assert.equal(m0.projActive, 'banana');
  assert.equal(m0.bananaProjectile.visible, true, 'Thrown banana must be visibly resting on courtyard ground');
  assert.equal(m0.projShadow.visible, true, 'Thrown banana ground contact shadow must be visible');
  assert.ok(
    m0.bananaProjectile.position.y >= c.courtyardY + 0.04,
    `Thrown banana must rest cleanly atop courtyard stones, got y=${m0.bananaProjectile.position.y.toFixed(3)}`,
  );
  const treeCenterDist = Math.hypot(
    m0.bananaProjectile.position.x - (m0.spec.homeTreeX ?? -38),
    m0.bananaProjectile.position.z - (m0.spec.homeTreeZ ?? 24),
  );
  assert.ok(
    treeCenterDist >= (m0.spec.homeTreePlatformHalf ?? 2.65) + 0.5,
    `Thrown banana must land outside Chautara masonry (dist=${treeCenterDist.toFixed(2)}m)`,
  );

  // Advance 14 seconds -> banana still remains visible on courtyard ground!
  for (let i = 0; i < 280; i++) {
    t += 0.05;
    monkeysBuilt.update(
      {
        elapsed: t,
        dt: 0.05,
        windSpeed: 0.8,
        windX: 0.5,
        windZ: 0.2,
        sunColorHex: '#ffffff',
        skyColorHex: '#87ceeb',
        lanternIntensity: 0.2,
        weather: 'clear',
        worldOriginX: c.centerX,
        worldOriginZ: c.centerZ,
        playerLocalX: m0.spec.x + 11.0,
        playerY: c.courtyardY,
        playerLocalZ: m0.spec.z,
        isPlaying: true,
        randomFn: () => 0.9,
      },
      c.courtyardY,
    );
  }
  assert.equal(m0.projActive, 'banana', 'Thrown banana should still be visible on courtyard ground after 14s');
  assert.equal(m0.bananaProjectile.visible, true);

  // 5. Spatial Audio System: Bird Nest & Tree localized interactions trigger & synthesize cleanly
  const nestSfxLog: BirdNestSoundEvent[] = [];
  const nearNest = chautaraNests[0];
  for (let i = 0; i < 120; i++) {
    updateCourtyardPigeons(flockBuilt.pigeons, c.courtyardY, 20 + i * 0.05, {
      dt: 0.05,
      worldOriginX: c.centerX,
      worldOriginZ: c.centerZ,
      playerLocalX: nearNest.x + 2.0,
      playerY: c.courtyardY,
      playerLocalZ: nearNest.z,
      playerForwardX: -1,
      playerForwardZ: 0,
      isPlaying: true,
      onBirdNestSfx: (evt) => nestSfxLog.push(evt),
    });
  }
  assert.ok(nestSfxLog.length >= 1, 'Expected localized BirdNestSoundEvent near Chautara tree nest');
  assert.ok(
    Math.abs(nestSfxLog[0].x - (c.centerX + nearNest.x)) < 1.0,
    'Expected BirdNestSoundEvent world X to include complex origin',
  );

  const treeAmbientLog: TreeSoundEvent[] = [];
  const tree0 = chautaraBuilds[0];
  for (let i = 0; i < 150; i++) {
    updateCourtyardTreesSpatialAudio(
      chautaraBuilds,
      {
        elapsed: i * 0.05,
        dt: 0.05,
        windSpeed: 1.1,
        windX: 0.7,
        windZ: 0.3,
        sunColorHex: '#ffffff',
        skyColorHex: '#87ceeb',
        lanternIntensity: 0.2,
        weather: 'clear',
        worldOriginX: c.centerX,
        worldOriginZ: c.centerZ,
        playerLocalX: tree0.localX + 3.0,
        playerY: c.courtyardY,
        playerLocalZ: tree0.localZ,
        playerForwardX: -1,
        playerForwardZ: 0,
        isPlaying: true,
        onTreeSfx: (evt) => treeAmbientLog.push(evt),
      },
      c.courtyardY,
    );
  }
  assert.ok(
    treeSfxLog.length >= 1 && treeAmbientLog.length >= 1,
    'Expected both branch-interaction TreeSoundEvent and ambient canopy TreeSoundEvent',
  );

  // Verify soundEngine synthesizes BirdNestSoundEvent & TreeSoundEvent cleanly
  class FakeParam2 {
    value = 0;
    constructor(v = 0) {
      this.value = v;
    }
    setValueAtTime(v: number) {
      this.value = v;
    }
    linearRampToValueAtTime(v: number) {
      this.value = v;
    }
    exponentialRampToValueAtTime(v: number) {
      this.value = v;
    }
    setTargetAtTime(v: number) {
      this.value = v;
    }
    cancelScheduledValues() {}
  }
  class FakeNode2 {
    connect(x: unknown) {
      return x;
    }
    disconnect() {}
  }
  class FakeOsc2 extends FakeNode2 {
    type = 'sine';
    frequency = new FakeParam2(440);
    onended: (() => void) | null = null;
    start() {}
    stop() {
      this.onended?.();
    }
  }
  class FakeBuf2 extends FakeNode2 {
    buffer: unknown = null;
    loop = false;
    onended: (() => void) | null = null;
    start() {}
    stop() {
      this.onended?.();
    }
  }
  class FakeFilt2 extends FakeNode2 {
    type = 'bandpass';
    frequency = new FakeParam2(800);
    Q = new FakeParam2(1);
  }
  class FakeGain2 extends FakeNode2 {
    gain = new FakeParam2(1);
  }
  class FakePan2 extends FakeNode2 {
    pan = new FakeParam2(0);
    positionX = new FakeParam2(0);
    positionY = new FakeParam2(0);
    positionZ = new FakeParam2(0);
  }
  class FakeCtx2 {
    currentTime = 1.0;
    sampleRate = 48000;
    state = 'running';
    destination = new FakeNode2();
    listener = {};
    resume() {
      return Promise.resolve();
    }
    close() {
      return Promise.resolve();
    }
    createBuffer(_c: number, len: number) {
      const d = new Float32Array(len);
      return { length: len, getChannelData: () => d };
    }
    createBufferSource() {
      return new FakeBuf2();
    }
    createBiquadFilter() {
      return new FakeFilt2();
    }
    createGain() {
      return new FakeGain2();
    }
    createOscillator() {
      return new FakeOsc2();
    }
    createStereoPanner() {
      return new FakePan2();
    }
    createPanner() {
      return new FakePan2();
    }
  }
  const prevWin = (globalThis as Record<string, unknown>).window;
  (globalThis as Record<string, unknown>).window = { AudioContext: FakeCtx2 };
  try {
    soundEngine.dispose();
    soundEngine.setEnabled(true);
    for (const nk of ['nestling_chirp', 'brooding_coo', 'twig_settle', 'nest_flutter'] as const) {
      soundEngine.playBirdNestSound({
        nestId: `nest-${nk}`,
        kind: nk,
        x: c.centerX + nearNest.x,
        y: nearNest.y,
        z: c.centerZ + nearNest.z,
        pan: 0.1,
        distanceGain: 0.85,
      });
    }
    for (const tk of ['canopy_breeze', 'branch_creak', 'fruit_rustle'] as const) {
      soundEngine.playTreeInteractionSound({
        treeId: tree0.treeId,
        species: tree0.species,
        kind: tk,
        x: c.centerX + tree0.localX,
        y: c.courtyardY + 4.4,
        z: c.centerZ + tree0.localZ,
        pan: -0.2,
        distanceGain: 0.9,
        windStrength: 1.0,
      });
    }
    assert.equal(soundEngine.getBirdNestSfxStatus().count, 4);
    assert.equal(soundEngine.getTreeSfxStatus().count, 3);
  } finally {
    soundEngine.dispose();
    if (prevWin === undefined) delete (globalThis as Record<string, unknown>).window;
    else (globalThis as Record<string, unknown>).window = prevWin;
  }
});

test('Hanging monkeys cleanly grip horizontal tree branches & Ghanta beam with both palms and curled fingers without passing through wood', () => {
  const textures = {} as unknown as ProceduralTextureSet;
  const mats = getPashupatinathMaterials(textures);
  const c = PASHUPATI_COMPLEX;

  const chautaraBuilds = PASHUPATI_CHAUTARA_TREES.map((spec) => buildDetailedChautaraTree(spec, mats));
  for (const ct of chautaraBuilds) {
    assert.ok(ct.branchHangSpecs.length >= 2, `Expected dedicated horizontal branchHangSpecs on ${ct.treeId}`);
  }

  const monkeysBuilt = buildDetailedCourtyardMonkeys(c.courtyardY, chautaraBuilds);

  // Force all 4 monkeys into hanging_branch phase to inspect exact arm/palm/finger/head kinematics across a full swing
  for (const mk of monkeysBuilt.monkeys) {
    mk.phase = 'hanging_branch';
    mk.phaseTimer = 0.5;
  }

  const leftGripPos = new THREE.Vector3();
  const rightGripPos = new THREE.Vector3();
  const leftTipPos = new THREE.Vector3();
  const rightTipPos = new THREE.Vector3();
  const headPos = new THREE.Vector3();
  const bodyUp = new THREE.Vector3();

  for (const swingTime of [0.0, 0.35, 0.72, 1.15, 1.65, 2.25]) {
    monkeysBuilt.update(
      {
        elapsed: swingTime,
        dt: 0.016,
        windSpeed: 0.6,
        windX: 0.4,
        windZ: 0.1,
        sunColorHex: '#ffffff',
        skyColorHex: '#87ceeb',
        lanternIntensity: 0.2,
        weather: 'clear',
        worldOriginX: c.centerX,
        worldOriginZ: c.centerZ,
        playerLocalX: monkeysBuilt.monkeys[0].spec.x + 1.5,
        playerY: c.courtyardY,
        playerLocalZ: monkeysBuilt.monkeys[0].spec.z,
        playerForwardX: -1,
        playerForwardZ: 0,
        isPlaying: true,
        randomFn: () => 0.9,
      },
      c.courtyardY,
    );
    monkeysBuilt.group.updateMatrixWorld(true);

    for (const mk of monkeysBuilt.monkeys) {
      assert.equal(mk.phase, 'hanging_branch');
      const branchR = mk.spec.branchRadius ?? 0.05;
      const axisOrigin = new THREE.Vector3(mk.spec.branchHangX, mk.spec.branchHangY, mk.spec.branchHangZ);
      // Monkey local +X corresponds to branch centerline direction in world XZ
      const branchAxis = new THREE.Vector3(Math.cos(mk.spec.branchYaw), 0, -Math.sin(mk.spec.branchYaw)).normalize();

      const radialDistToBranchLine = (pt: THREE.Vector3) => {
        const diff = pt.clone().sub(axisOrigin);
        const axial = diff.dot(branchAxis);
        const radialVec = diff.addScaledVector(branchAxis, -axial);
        return { radial: radialVec.length(), axial };
      };

      const lGrip = mk.root.getObjectByName(`MonkeyLeftHandGrip_${mk.id}`);
      const rGrip = mk.root.getObjectByName(`MonkeyRightHandGrip_${mk.id}`);
      const lTip = mk.root.getObjectByName(`MonkeyLeftFingerTip_${mk.id}`);
      const rTip = mk.root.getObjectByName(`MonkeyRightFingerTip_${mk.id}`);
      assert.ok(lGrip && rGrip && lTip && rTip, `Expected palm & fingertip markers on ${mk.id}`);

      lGrip.getWorldPosition(leftGripPos);
      rGrip.getWorldPosition(rightGripPos);
      lTip.getWorldPosition(leftTipPos);
      rTip.getWorldPosition(rightTipPos);
      mk.headPivot.getWorldPosition(headPos);

      const lg = radialDistToBranchLine(leftGripPos);
      const rg = radialDistToBranchLine(rightGripPos);
      const lt = radialDistToBranchLine(leftTipPos);
      const rt = radialDistToBranchLine(rightTipPos);

      // Palms must sit flush against branch bark surface (neither floating in sky nor inside/through bark!)
      assert.ok(
        lg.radial >= branchR * 0.90 && lg.radial <= branchR + 0.025,
        `${mk.id} left palm distance ${lg.radial.toFixed(4)}m out of bark wrap range [${(branchR * 0.9).toFixed(4)}, ${(branchR + 0.025).toFixed(4)}] at t=${swingTime}`,
      );
      assert.ok(
        rg.radial >= branchR * 0.90 && rg.radial <= branchR + 0.025,
        `${mk.id} right palm distance ${rg.radial.toFixed(4)}m out of bark wrap range [${(branchR * 0.9).toFixed(4)}, ${(branchR + 0.025).toFixed(4)}] at t=${swingTime}`,
      );
      // Curled fingertips must hook snugly over the bark crest without passing through underside
      assert.ok(
        lt.radial >= branchR * 0.85 && lt.radial <= branchR + 0.032,
        `${mk.id} left fingertip distance ${lt.radial.toFixed(4)}m outside wrap envelope at t=${swingTime}`,
      );
      assert.ok(
        rt.radial >= branchR * 0.85 && rt.radial <= branchR + 0.032,
        `${mk.id} right fingertip distance ${rt.radial.toFixed(4)}m outside wrap envelope at t=${swingTime}`,
      );

      // Left & right hands must straddle symmetrically along the branch axis (~0.23m apart)
      assert.ok(lg.axial < -0.09 && rg.axial > 0.09, `${mk.id} hands not straddling branch symmetrically: L=${lg.axial.toFixed(3)}, R=${rg.axial.toFixed(3)}`);

      // Cranium apex must remain cleanly below the branch underside at all swing angles
      bodyUp.set(0, 1, 0).applyQuaternion(mk.headPivot.getWorldQuaternion(new THREE.Quaternion()));
      const craniumTopApprox = headPos.clone().addScaledVector(bodyUp, 0.128);
      const craniumRadial = radialDistToBranchLine(craniumTopApprox).radial;
      assert.ok(
        craniumRadial >= branchR + 0.015,
        `${mk.id} head/cranium clipped too close to branch (${craniumRadial.toFixed(4)}m < ${(branchR + 0.015).toFixed(4)}m) at t=${swingTime}`,
      );
    }
  }
});

test('Chautara tree trunks flare smoothly into fluted buttress roots with continuous radii and outward-facing winding', () => {
  const textures = {} as unknown as ProceduralTextureSet;
  const mats = getPashupatinathMaterials(textures);

  for (const spec of PASHUPATI_CHAUTARA_TREES) {
    const built = buildDetailedChautaraTree(spec, mats);
    let woodyMesh: THREE.Mesh | undefined;
    built.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh && !(obj instanceof THREE.InstancedMesh)) {
        const pos = obj.geometry.getAttribute('position');
        if (pos && pos.count > 2000 && obj.material !== mats.dachiAppaBrickMat) {
          woodyMesh = obj;
        }
      }
    });
    assert.ok(woodyMesh !== undefined, `Expected merged woody mesh on ${built.treeId}`);
    const woodGeo = (woodyMesh as THREE.Mesh).geometry;
    const pos = woodGeo.getAttribute('position');
    const norm = woodGeo.getAttribute('normal');
    assert.ok(pos && norm);

    // 1. Verify trunk radial envelope transitions smoothly from buttress flare (y=1.20) to mid-trunk (y=2.50) with zero sudden ledge step
    const sliceHeights = [1.20, 1.35, 1.50, 1.65, 1.80, 1.95, 2.15, 2.35, 2.50];
    const sliceMaxR: number[] = [];
    for (const sy of sliceHeights) {
      let maxR = 0;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        if (Math.abs(y - sy) <= 0.06) {
          const r = Math.hypot(pos.getX(i), pos.getZ(i));
          if (r > maxR) maxR = r;
        }
      }
      sliceMaxR.push(maxR);
    }
    for (let k = 1; k < sliceMaxR.length; k++) {
      const drop = sliceMaxR[k - 1] - sliceMaxR[k];
      assert.ok(
        drop >= -0.025 && drop <= 0.095,
        `${built.treeId} non-continuous trunk profile between y=${sliceHeights[k - 1]} (${sliceMaxR[k - 1].toFixed(3)}m) and y=${sliceHeights[k]} (${sliceMaxR[k].toFixed(3)}m)`,
      );
    }

    // 2. Verify geometric triangle winding on lower trunk barrel (1.25 <= y <= 2.45) points OUTWARD
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const c = new THREE.Vector3();
    const ab = new THREE.Vector3();
    const ac = new THREE.Vector3();
    const faceN = new THREE.Vector3();
    let lowerTrunkTris = 0;
    let inwardTris = 0;
    for (let i = 0; i + 2 < pos.count; i += 3) {
      a.fromBufferAttribute(pos, i);
      b.fromBufferAttribute(pos, i + 1);
      c.fromBufferAttribute(pos, i + 2);
      const midY = (a.y + b.y + c.y) / 3;
      const midR = Math.hypot((a.x + b.x + c.x) / 3, (a.z + b.z + c.z) / 3);
      if (midY >= 1.25 && midY <= 2.45 && midR <= 0.72) {
        lowerTrunkTris++;
        ab.subVectors(b, a);
        ac.subVectors(c, a);
        faceN.crossVectors(ab, ac);
        const radialDot = faceN.x * a.x + faceN.z * a.z;
        if (radialDot <= 0) inwardTris++;
      }
    }
    assert.ok(lowerTrunkTris >= 200, `Expected dense trunk triangles on ${built.treeId}, got ${lowerTrunkTris}`);
    assert.equal(inwardTris, 0, `${built.treeId} had ${inwardTris} inward-facing trunk triangles`);
  }
});

test('Vasuki Nath Pagoda Shrine builds a museum-grade double-tier Newari pagoda with 5-headed Naga, carved colonnade, portals, and animated Kinkini bells', () => {
  const textures = {} as unknown as ProceduralTextureSet;
  const mats = getPashupatinathMaterials(textures);
  const vasuki = buildDetailedVasukiNathPagoda(mats);

  assert.equal(vasuki.group.name, 'VasukiNathPagoda');
  assert.ok(vasuki.beaconLights.length >= 2, 'Expected warm threshold and upper roof beacon lights');

  vasuki.group.updateMatrixWorld(true);
  const bbox = new THREE.Box3().setFromObject(vasuki.group);
  const size = bbox.getSize(new THREE.Vector3());
  assert.ok(size.x >= 10.6 && size.z >= 10.6, `Expected full ~10.88m roof overhang, got ${size.x.toFixed(2)}x${size.z.toFixed(2)}`);
  assert.ok(size.y >= 10.5 && size.y <= 12.2, `Expected authentic double-tier Gajur summit height ~11.1m, got ${size.y.toFixed(2)}`);

  const naga = vasuki.group.getObjectByName('VasukiFiveHeadedNagaSculpture');
  assert.ok(naga, 'Expected sculpted 5-headed Vasuki Naga sculpture above West portal');
  const nagaBbox = new THREE.Box3().setFromObject(naga);
  const nagaSize = nagaBbox.getSize(new THREE.Vector3());
  assert.ok(nagaSize.z >= 1.15 && nagaSize.y >= 0.72, `Expected broad 5-hood span, got ${nagaSize.x.toFixed(2)}x${nagaSize.y.toFixed(2)}x${nagaSize.z.toFixed(2)}`);

  const westPortal = vasuki.group.getObjectByName('VasukiWestPortal');
  assert.ok(westPortal, 'Expected 3D recessed repousse silver West portal');

  let verandaCols = 0;
  let dvarapalas = 0;
  let ankhiWindows = 0;
  let gwakhapNiches = 0;
  let meshCount = 0;
  let kinkiniInst: THREE.InstancedMesh | null = null;

  vasuki.group.traverse((obj) => {
    if (obj.name === 'VasukiVerandaColumn') verandaCols++;
    if (obj.name === 'PashupatiDvarapala') dvarapalas++;
    if (obj.name === 'PashupatiAnkhiJhyaWindow') ankhiWindows++;
    if (obj.name === 'PashupatiGwakhapDiyoNiche') gwakhapNiches++;
    if (obj.name === 'VasukiKinkiniBells' && obj instanceof THREE.InstancedMesh) {
      kinkiniInst = obj;
    }
    if (obj instanceof THREE.Mesh) {
      meshCount++;
      const pos = obj.geometry.getAttribute('position');
      assert.ok(pos && pos.count > 0, `Mesh ${obj.name || '(unnamed)'} has empty position buffer`);
      for (let i = 0; i < pos.count; i++) {
        assert.ok(
          Number.isFinite(pos.getX(i)) && Number.isFinite(pos.getY(i)) && Number.isFinite(pos.getZ(i)),
          'Vasuki mesh vertex coordinate must be finite',
        );
      }
      const norm = obj.geometry.getAttribute('normal');
      if (norm) {
        for (let i = 0; i < norm.count; i++) {
          assert.ok(
            Number.isFinite(norm.getX(i)) && Number.isFinite(norm.getY(i)) && Number.isFinite(norm.getZ(i)),
            'Vasuki mesh normal coordinate must be finite',
          );
        }
      }
    }
  });

  assert.equal(verandaCols, 12, 'Expected 12-column carved Sal-wood veranda colonnade');
  assert.equal(dvarapalas, 2, 'Expected twin Dvarapala guardians flanking West portal');
  assert.equal(ankhiWindows, 3, 'Expected AnkhiJhya carved lattice windows on N/E/S sanctum facades');
  assert.equal(gwakhapNiches, 6, 'Expected twin Gwakhap oil-lamp niches on N/E/S sanctum facades');
  assert.ok(meshCount >= 250, `Expected high-detail multi-component construction, got ${meshCount} meshes`);
  assert.ok(kinkiniInst !== null, 'Expected instanced Kinkini wind-bells');
  assert.equal((kinkiniInst as THREE.InstancedMesh).count, 64);
  assert.equal((kinkiniInst as THREE.InstancedMesh).userData.noMerge, true);

  // Verify wind-bell animation updates instance matrices cleanly without throwing
  const beforeMat = new THREE.Matrix4();
  const afterMat = new THREE.Matrix4();
  (kinkiniInst as THREE.InstancedMesh).getMatrixAt(0, beforeMat);
  vasuki.update(1.37, 1.1);
  (kinkiniInst as THREE.InstancedMesh).getMatrixAt(0, afterMat);
  assert.ok(!beforeMat.equals(afterMat), 'Expected Kinkini bell matrix to sway when update() runs');

  const sanitizeReport = sanitizeSceneGeometry(vasuki.group);
  assert.ok(sanitizeReport.scannedMeshes >= 250);

  // Verify courtyard integration preserves animated Vasuki Kinkini bells & builds BVH cleanly
  const courtyard = buildPashupatinathCourtyard(mats);
  const courtyardKinkini = courtyard.group.getObjectByName('VasukiKinkiniBells');
  assert.ok(courtyardKinkini instanceof THREE.InstancedMesh, 'Expected merged courtyard to retain VasukiKinkiniBells');
  const bvhWorld = new StaticPhysicsWorld();
  bvhWorld.buildFromScene(courtyard.group);
  const bvhStats = bvhWorld.getStats();
  assert.ok(bvhStats.wallTriangles > 0 && bvhStats.floorTriangles > 0, 'Expected courtyard BVH physics world to index Vasuki floor and wall triangles');
});

test('Twin incense cauldrons and lotus Urli offering bowl sit inside Pashupatinath Courtyard in open ritual spaces with full clearance', () => {
  const c = PASHUPATI_COMPLEX;
  const inPashupatiBowlsAndCensers = OUTER_TEMPLE_ARTIFACT_SPOTS.filter(
    (s) =>
      (s.kind === 'incense-stand' || s.kind === 'offering-bowl') &&
      s.z >= c.minZ &&
      s.z <= c.maxZ &&
      s.x >= c.minX &&
      s.x <= c.maxX,
  );
  assert.equal(inPashupatiBowlsAndCensers.length, 3, 'Expected both incense cauldrons and the Urli offering bowl inside Pashupatinath');
  assert.equal(
    inPashupatiBowlsAndCensers.filter((s) => s.kind === 'incense-stand').length,
    2,
    'Expected 2 bronze incense cauldrons inside Pashupatinath courtyard',
  );
  assert.equal(
    inPashupatiBowlsAndCensers.filter((s) => s.kind === 'offering-bowl').length,
    1,
    'Expected 1 lotus-flame Urli offering bowl inside Pashupatinath courtyard',
  );

  // Confirm none are orphaned outside Paschim Dwar on the West approach apron
  const outsideWestPashupati = OUTER_TEMPLE_ARTIFACT_SPOTS.filter(
    (s) =>
      (s.kind === 'incense-stand' || s.kind === 'offering-bowl') &&
      s.x < c.minX &&
      s.x > -120 &&
      s.z >= c.minZ &&
      s.z <= c.maxZ,
  );
  assert.equal(outsideWestPashupati.length, 0, 'Expected incense stands and Urli bowl moved inside Paschim Dwar');

  for (const spot of inPashupatiBowlsAndCensers) {
    // Cleanly inside perimeter walls on open flat flagstones
    assert.ok(spot.x >= c.minX + 6 && spot.x <= c.maxX - 4, `Artifact ${spot.kind} too close to east/west fence: x=${spot.x}`);
    assert.ok(Math.abs(getSurfaceHeightAt(spot.x, spot.z) - c.courtyardY) < 0.01, `Expected flush courtyard Y at (${spot.x}, ${spot.z})`);
    assert.equal(isWalkablePosition(spot.x, spot.z), false, `Artifact footprint at (${spot.x}, ${spot.z}) blocks walking`);
    // Verify generous 2m open walkable space in all 4 cardinal directions around each prop
    for (const [dx, dz] of [
      [2.0, 0],
      [-2.0, 0],
      [0, 2.0],
      [0, -2.0],
    ]) {
      assert.equal(
        isWalkablePosition(spot.x + dx, spot.z + dz),
        true,
        `Expected open walkable courtyard clearance around ${spot.kind} at (${spot.x + dx}, ${spot.z + dz})`,
      );
    }
  }
});

test('Pagoda roofs, soffits, clerestory attics, sloped Dhalin rafters, and corner Kinkini bells are fully sealed with zero floating gaps', () => {
  const textures = {} as unknown as ProceduralTextureSet;
  const mats = getPashupatinathMaterials(textures);

  const avgNormalY = (geo: THREE.BufferGeometry): number => {
    const norm = geo.getAttribute('normal');
    if (!norm || norm.count === 0) return 0;
    let sumY = 0;
    for (let i = 0; i < norm.count; i++) sumY += norm.getY(i);
    return sumY / norm.count;
  };

  // 1. Vasuki Nath Pagoda: sealed downward soffits, continuous sloped rafters, zero-gap attic, and corner-lifting Kinkini bells
  const vasuki = buildDetailedVasukiNathPagoda(mats);
  vasuki.group.updateMatrixWorld(true);
  const vasukiKinkini = vasuki.group.getObjectByName('VasukiKinkiniBells') as THREE.InstancedMesh;
  assert.ok(vasukiKinkini instanceof THREE.InstancedMesh && vasukiKinkini.count === 64);

  const vBellDummy = new THREE.Matrix4();
  const vBellPos = new THREE.Vector3();
  const vLowerY: number[] = [];
  const vUpperY: number[] = [];
  for (let i = 0; i < vasukiKinkini.count; i++) {
    vasukiKinkini.getMatrixAt(i, vBellDummy);
    vBellPos.setFromMatrixPosition(vBellDummy);
    if (i < 40) vLowerY.push(vBellPos.y);
    else vUpperY.push(vBellPos.y);
  }
  const vLowerLift = Math.max(...vLowerY) - Math.min(...vLowerY);
  const vUpperLift = Math.max(...vUpperY) - Math.min(...vUpperY);
  assert.ok(vLowerLift >= 0.25, `Expected Vasuki lower Kinkini bells to track corner uplift (>=0.25m), got ${vLowerLift.toFixed(3)}m`);
  assert.ok(vUpperLift >= 0.16, `Expected Vasuki upper Kinkini bells to track corner uplift (>=0.16m), got ${vUpperLift.toFixed(3)}m`);

  let vasukiDownwardWoodSoffits = 0;
  let vasukiAtticSpanCovered = false;
  vasuki.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (obj.material === mats.carvedSalWoodMat && obj.geometry.getAttribute('position')?.count >= 400 && avgNormalY(obj.geometry) < -0.25) {
        vasukiDownwardWoodSoffits++;
      }
      if (obj.geometry instanceof THREE.BoxGeometry) {
        const box = new THREE.Box3().setFromObject(obj);
        if (box.min.y <= 7.15 && box.max.y >= 7.85 && box.getSize(new THREE.Vector3()).x >= 3.2) {
          vasukiAtticSpanCovered = true;
        }
      }
    }
  });
  assert.ok(vasukiDownwardWoodSoffits >= 2, `Expected both Vasuki tiers to carry downward-facing timber soffits, got ${vasukiDownwardWoodSoffits}`);
  assert.ok(vasukiAtticSpanCovered, 'Expected Vasuki upper clerestory attic masonry collar sealing uCore up to upper roof peak');

  // 2. Ghanta Pavilion: enclosed upper Harmika attic, upper Tundal struts, continuous rafters, downward soffits, and curved corner bells
  const ghanta = buildDetailedGhantaPavilion(mats);
  ghanta.group.updateMatrixWorld(true);
  const ghantaInst = ghanta.group.children.find((c) => c instanceof THREE.InstancedMesh) as THREE.InstancedMesh | undefined;
  assert.ok(ghantaInst && ghantaInst.count === 24);
  const gBellY: number[] = [];
  for (let i = 0; i < ghantaInst.count; i++) {
    ghantaInst.getMatrixAt(i, vBellDummy);
    gBellY.push(vBellPos.setFromMatrixPosition(vBellDummy).y);
  }
  const gBellLift = Math.max(...gBellY) - Math.min(...gBellY);
  assert.ok(gBellLift >= 0.07, `Expected Ghanta Kinkini bells to follow corner flare (>=0.07m), got ${gBellLift.toFixed(3)}m`);

  let ghantaUpperAtticSealed = false;
  let ghantaDownwardSoffits = 0;
  ghanta.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (obj.material === mats.carvedSalWoodMat && obj.geometry.getAttribute('position')?.count >= 300 && avgNormalY(obj.geometry) < -0.25) {
        ghantaDownwardSoffits++;
      }
      if (obj.geometry instanceof THREE.BoxGeometry) {
        const box = new THREE.Box3().setFromObject(obj);
        if (box.min.y <= 5.75 && box.max.y >= 6.12 && box.getSize(new THREE.Vector3()).x >= 1.5) {
          ghantaUpperAtticSealed = true;
        }
      }
    }
  });
  assert.ok(ghantaDownwardSoffits >= 2, `Expected Ghanta lower and upper roofs to have downward-facing timber soffits, got ${ghantaDownwardSoffits}`);
  assert.ok(ghantaUpperAtticSealed, 'Expected enclosed Harmika upper clerestory brick attic on Ghanta Pavilion');

  // 3. Pashupatinath Main Pagoda: curved corner Kinkini bells + downward soffits + sealed upper & lower attics
  const templeUnmerged = buildPashupatinathMainPagoda(mats, { skipMerge: true });
  templeUnmerged.group.updateMatrixWorld(true);
  const mainKinkini = templeUnmerged.group.getObjectByName('PashupatiKinkiniBells') as THREE.InstancedMesh;
  assert.ok(mainKinkini instanceof THREE.InstancedMesh && mainKinkini.count === 88);
  const mLowerY: number[] = [];
  const mUpperY: number[] = [];
  for (let i = 0; i < mainKinkini.count; i++) {
    mainKinkini.getMatrixAt(i, vBellDummy);
    vBellPos.setFromMatrixPosition(vBellDummy);
    if (i < 56) mLowerY.push(vBellPos.y);
    else mUpperY.push(vBellPos.y);
  }
  const mLowerLift = Math.max(...mLowerY) - Math.min(...mLowerY);
  const mUpperLift = Math.max(...mUpperY) - Math.min(...mUpperY);
  assert.ok(mLowerLift >= 0.35, `Expected Main Pagoda lower bells to follow corner uplift (>=0.35m), got ${mLowerLift.toFixed(3)}m`);
  assert.ok(mUpperLift >= 0.22, `Expected Main Pagoda upper bells to follow corner uplift (>=0.22m), got ${mUpperLift.toFixed(3)}m`);

  let mainDownwardSoffits = 0;
  let mainLowerAtticSealed = false;
  let mainUpperAtticSealed = false;
  templeUnmerged.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (obj.material === mats.carvedSalWoodMat && obj.geometry.getAttribute('position')?.count >= 400 && avgNormalY(obj.geometry) < -0.25) {
        mainDownwardSoffits++;
      }
      if (obj.geometry instanceof THREE.BoxGeometry) {
        const box = new THREE.Box3().setFromObject(obj);
        if (box.min.y <= 9.5 && box.max.y >= 11.3 && box.getSize(new THREE.Vector3()).x >= 14.5) {
          mainLowerAtticSealed = true;
        }
        if (box.min.y <= 16.8 && box.max.y >= 18.0 && box.getSize(new THREE.Vector3()).x >= 9.5) {
          mainUpperAtticSealed = true;
        }
      }
    }
  });
  assert.ok(mainDownwardSoffits >= 2, `Expected Main Pagoda lower & upper downward soffits, got ${mainDownwardSoffits}`);
  assert.ok(mainLowerAtticSealed, 'Expected enclosed lower sanctum attic masonry collar on Main Pagoda');
  assert.ok(mainUpperAtticSealed, 'Expected enclosed upper clerestory attic masonry collar on Main Pagoda');

  // 4. Paschim Dwar West Gate: main and cupola timber soffits face downward (-Y) for single-sided gateDarkWoodMat
  const westGate = buildPashupatinathWestGate(mats);
  let westGateDownwardSoffits = 0;
  westGate.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.material === mats.gateDarkWoodMat) {
      const pos = obj.geometry.getAttribute('position');
      if (pos && pos.count >= 30 && obj.geometry.getIndex() && avgNormalY(obj.geometry) < -0.5) {
        westGateDownwardSoffits++;
      }
    }
  });
  assert.ok(westGateDownwardSoffits >= 2, `Expected Paschim Dwar main & cupola soffits to face downward (-Y), got ${westGateDownwardSoffits}`);

  // 5. Dhunge Dhara: eave bells along curved roof corners rise smoothly above center eave bells
  const dhara = buildDetailedDhungeDhara(mats);
  const dharaBellY: number[] = [];
  dhara.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.geometry instanceof THREE.LatheGeometry && obj.position.y > 1.8) {
      dharaBellY.push(obj.position.y);
    }
  });
  if (dharaBellY.length >= 4) {
    assert.ok(
      Math.max(...dharaBellY) - Math.min(...dharaBellY) >= 0.08,
      'Expected Dhunge Dhara corner eave bells to rise cleanly with upturned corner flare',
    );
  }
});

test('Paschim Dwar passageway walls have zero coplanar Z-fighting, watertight column bases, and Bagmati Pati/mini-shrines are fully sealed and detailed', () => {
  const textures = {} as unknown as ProceduralTextureSet;
  const mats = getPashupatinathMaterials(textures);

  // 1. Stucco, white plaster, and sandstone coping materials carry seamless canvas textures + normal maps
  assert.ok(mats.gateStuccoMat.map instanceof THREE.CanvasTexture, 'Expected gateStuccoMat albedo map');
  assert.ok(mats.gateStuccoMat.normalMap instanceof THREE.CanvasTexture, 'Expected gateStuccoMat normal map');
  assert.ok(mats.whitePlasterMat.map instanceof THREE.CanvasTexture, 'Expected whitePlasterMat albedo map');
  assert.ok(mats.whitePlasterMat.normalMap instanceof THREE.CanvasTexture, 'Expected whitePlasterMat normal map');
  assert.ok(mats.sandstoneCopingMat.map instanceof THREE.CanvasTexture, 'Expected sandstoneCopingMat albedo map');

  // 2. Paschim Dwar: verify column bases use continuous LatheGeometry (y=0.375..0.628 overlapping plinth2 & shaft) and zero coplanar BoxGeometry overlaps on passageway wall planes
  const westGate = buildPashupatinathWestGate(mats);
  westGate.group.updateMatrixWorld(true);

  let latheColumnBases = 0;
  let brickDadoPanels = 0;
  let brassSconceCups = 0;
  const groundBoxes: THREE.Box3[] = [];
  westGate.group.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (obj.geometry instanceof THREE.LatheGeometry && obj.material === mats.gateCapitalStoneMat) {
      const bb = new THREE.Box3().setFromObject(obj);
      if (bb.min.y >= 0.36 && bb.min.y <= 0.39 && bb.max.y >= 0.61 && bb.max.y <= 0.65) {
        latheColumnBases++;
      }
    }
    if (obj.material === mats.dachiAppaBrickMat && obj.position.y < 1.2 && Math.abs(obj.position.z) < 2.05) {
      brickDadoPanels++;
    }
    if (
      obj.parent === westGate.group &&
      obj.geometry instanceof THREE.CylinderGeometry &&
      obj.material === mats.gildedTrimMat &&
      Math.abs(obj.position.y - 2.08) < 0.05 &&
      Math.abs(Math.abs(obj.position.z) - 1.89) < 0.05
    ) {
      brassSconceCups++;
    }
    if (obj.geometry instanceof THREE.BoxGeometry) {
      const box = new THREE.Box3().setFromObject(obj);
      if (box.min.y < 5.3) groundBoxes.push(box);
    }
  });
  assert.equal(latheColumnBases, 8, 'Expected all 8 Paschim Dwar basalt columns to have watertight LatheGeometry stone bases');
  assert.equal(brickDadoPanels, 6, 'Expected 3 recessed Dachi Appa dado panels per inner passageway wall');
  assert.equal(brassSconceCups, 4, 'Expected 2 Deepa brass oil-lamp sconces per inner passageway wall');

  // Assert no two distinct ground-tier BoxGeometries share a coplanar Z=±2.02 or X=±1.825 face with intersecting 2D overlap
  const eps = 1e-4;
  for (let i = 0; i < groundBoxes.length; i++) {
    for (let j = i + 1; j < groundBoxes.length; j++) {
      const a = groundBoxes[i];
      const b = groundBoxes[j];
      const ox = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x);
      const oy = Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y);
      const oz = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z);
      if (ox > 0.01 && oy > 0.01) {
        assert.ok(
          Math.abs(a.min.z - b.min.z) > eps &&
            Math.abs(a.max.z - b.max.z) > eps &&
            Math.abs(a.min.z - b.max.z) > eps &&
            Math.abs(a.max.z - b.min.z) > eps,
          `Detected coplanar Z-face overlap between boxes [${a.min.toArray()}] and [${b.min.toArray()}]`,
        );
      }
      if (oz > 0.01 && oy > 0.01) {
        assert.ok(
          Math.abs(a.min.x - b.min.x) > eps &&
            Math.abs(a.max.x - b.max.x) > eps &&
            Math.abs(a.min.x - b.max.x) > eps &&
            Math.abs(a.max.x - b.min.x) > eps,
          `Detected coplanar X-face overlap between boxes [${a.min.toArray()}] and [${b.min.toArray()}]`,
        );
      }
    }
  }

  // 3. Bagmati Precinct: Pati sealed walls/gables reach roof, wooden soffit & rafters present, and riverside mini-shrines are removed
  const bagmati = buildPashupatinathBagmati(mats);
  bagmati.group.updateMatrixWorld(true);

  let whitePlasterPeakY = 0;
  let jhingatiMinY = Infinity;
  let carvedWoodCount = 0;
  let sandstoneMaxY = 0;
  bagmati.group.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const bb = new THREE.Box3().setFromObject(obj);
    if (obj.material === mats.whitePlasterMat) {
      whitePlasterPeakY = Math.max(whitePlasterPeakY, bb.max.y);
    }
    if (obj.material === mats.jhingatiTileMat) {
      jhingatiMinY = Math.min(jhingatiMinY, bb.min.y);
    }
    if (obj.material === mats.carvedSalWoodMat) {
      carvedWoodCount++;
    }
    if (obj.material === mats.sandstoneCopingMat) {
      sandstoneMaxY = Math.max(sandstoneMaxY, bb.max.y);
    }
  });
  assert.ok(
    whitePlasterPeakY >= PASHUPATI_COMPLEX.courtyardY + 4.7,
    `Expected sealed Bagmati Pati back & gable walls to reach roof soffit (~4.8m above courtyard), got ${(whitePlasterPeakY - PASHUPATI_COMPLEX.courtyardY).toFixed(2)}m`,
  );
  assert.ok(carvedWoodCount >= 1, 'Expected carved Sal-wood colonnade pillars, rafters, soffits, and Ankhi-Jhya windows on Bagmati Pati');
  assert.ok(
    sandstoneMaxY < PASHUPATI_COMPLEX.courtyardY + 1.6,
    `Expected riverside mini-shrines removed (sandstone parapet caps stay below +1.6m), got ${(sandstoneMaxY - PASHUPATI_COMPLEX.courtyardY).toFixed(2)}m`,
  );
  assert.ok(jhingatiMinY > PASHUPATI_COMPLEX.courtyardY + 3.0, 'Expected Jhingati tile roofs elevated cleanly over Pati colonnades');

  // Verify former riverside mini-shrine locations (world X = 24.75, Z = centerZ ± 21 / ± 46) are open & walkable
  for (const gz of [-46.0, -21.0, 21.0, 46.0]) {
    assert.equal(
      isWalkablePosition(PASHUPATI_COMPLEX.ghatTopX - 1.25, PASHUPATI_COMPLEX.centerZ + gz),
      true,
      `Expected former riverside mini-shrine location at gz=${gz} to be open and walkable`,
    );
  }

  // 4. Perimeter Corners: verify the 4 overhanging corner pavilions at (±54, ±62) are completely removed
  const gatesAndFence = buildPashupatinathGatesAndFence(mats);
  gatesAndFence.group.updateMatrixWorld(true);
  let cornerPavilionWoodVertices = 0;
  gatesAndFence.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.material === mats.carvedSalWoodMat) {
      const pos = obj.geometry.getAttribute('position');
      if (!pos) return;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
        if (Math.abs(Math.abs(v.x) - 54.0) < 3.0 && Math.abs(Math.abs(v.z) - 62.0) < 3.0) {
          cornerPavilionWoodVertices++;
        }
      }
    }
  });
  assert.equal(cornerPavilionWoodVertices, 0, 'Expected all 4 perimeter corner pavilions removed cleanly');
});

test('Bagmati Pati/Sattal roof pitches cleanly over front colonnade without floating beams and seals back wall & gables', () => {
  const textures = {} as unknown as ProceduralTextureSet;
  const mats = getPashupatinathMaterials(textures);
  const lights: THREE.PointLight[] = [];
  const pati = buildDetailedBagmatiPatiSattal(28.0, 17.6, PASHUPATI_COMPLEX.courtyardY, mats, lights);
  pati.updateMatrixWorld(true);

  const roofPivotY = PASHUPATI_COMPLEX.courtyardY + 4.32;
  const roofSlope = -0.22;
  const localPatiX0 = 46.20;

  let meshCount = 0;
  let maxFrontWoodY = -Infinity;
  let minFrontRoofY = Infinity;
  let maxBackWallPlasterY = -Infinity;
  let gajurCount = 0;
  let bellCount = 0;

  pati.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    meshCount++;
    const bb = new THREE.Box3().setFromObject(obj);
    const lxMin = bb.min.x - localPatiX0;
    const lxMax = bb.max.x - localPatiX0;

    // Front colonnade timber (around x = +2.15, below Gajur finials) must stay strictly beneath the front roof slope!
    if (obj.material === mats.carvedSalWoodMat && lxMin >= 1.9 && lxMax <= 2.45) {
      maxFrontWoodY = Math.max(maxFrontWoodY, bb.max.y);
    }
    if (obj.material === mats.jhingatiTileMat && lxMax >= 2.1) {
      minFrontRoofY = Math.min(minFrontRoofY, bb.min.y);
    }
    if (obj.material === mats.whitePlasterMat && lxMin <= -1.9) {
      maxBackWallPlasterY = Math.max(maxBackWallPlasterY, bb.max.y);
    }
    if (obj.material === mats.gildedTrimMat && bb.min.y > roofPivotY) {
      gajurCount++;
    }
    if (obj.material === mats.agedBronzeMat && bb.min.y > PASHUPATI_COMPLEX.courtyardY + 3.0 && bb.max.x - localPatiX0 > 2.8) {
      bellCount++;
    }
  });

  assert.ok(meshCount >= 180, `Expected ultra-detailed Pati/Sattal composition (>=180 meshes), got ${meshCount}`);
  assert.ok(lights.length >= 2, 'Expected warm veranda PointLights for nighttime Pati illumination');
  assert.equal(gajurCount, 3, 'Expected 3 turned brass Gajur finials along the Pati ridge');
  assert.ok(bellCount >= 20, `Expected hanging brass Kinkini eave bells along Pati front eave, got ${bellCount}`);

  const expectedBackSoffit = roofPivotY + (-2.18) * Math.tan(roofSlope);
  assert.ok(
    maxBackWallPlasterY >= expectedBackSoffit - 0.02,
    `Expected back wall plaster (${maxBackWallPlasterY.toFixed(3)}) to seal cleanly up to roof soffit (${expectedBackSoffit.toFixed(3)})`,
  );

  const expectedFrontSoffit = roofPivotY + 2.15 * Math.tan(roofSlope);
  assert.ok(
    maxFrontWoodY <= expectedFrontSoffit + 0.08,
    `Expected front colonnade timber top (${maxFrontWoodY.toFixed(3)}) to sit cleanly below front roof soffit (${expectedFrontSoffit.toFixed(3)}) without protruding above roof`,
  );
  assert.ok(
    minFrontRoofY >= PASHUPATI_COMPLEX.courtyardY + 3.4,
    `Expected front Jhingati roof eave >= courtyard + 3.4m, got ${(minFrontRoofY - PASHUPATI_COMPLEX.courtyardY).toFixed(3)}m`,
  );
});

test('Bagmati Pati clears overlook parapet, Phalcha benches avoid column clipping, and stairs are walkable without jumping', () => {
  const textures = {} as unknown as ProceduralTextureSet;
  const mats = getPashupatinathMaterials(textures);
  const c = PASHUPATI_COMPLEX;
  const pati = buildDetailedBagmatiPatiSattal(28.0, 17.6, c.courtyardY, mats, []);
  pati.updateMatrixWorld(true);

  // 1. Overlook Parapet clearance: parapet west curb sits at ghatTopX - centerX - 0.2 - 0.31 = 53.49
  const parapetWestCurbX = (c.ghatTopX - c.centerX) - 0.2 - 0.31;
  let patiMaxStairX = -Infinity;
  pati.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (obj.position.y > c.courtyardY + 2.5) return; // ignore roof eave
    const bb = new THREE.Box3().setFromObject(obj);
    patiMaxStairX = Math.max(patiMaxStairX, bb.max.x);
  });
  const promenadeGap = parapetWestCurbX - patiMaxStairX;
  assert.ok(
    promenadeGap >= 3.2,
    `Expected >= 3.2m open walkway between Pati front stairs and overlook parapet, got ${promenadeGap.toFixed(2)}m`,
  );

  // 2. Phalcha benches & balustrades: zero overlap with Thamba column Z coordinates and bounded diagonal lattice
  const pLen = 17.6;
  const colZList = Array.from({ length: 7 }, (_, ci) => 28.0 - pLen * 0.44 + (ci / 6) * (pLen * 0.88));
  let latticeBarCount = 0;
  let benchSeatCount = 0;
  pati.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const bb = new THREE.Box3().setFromObject(obj);
    const localYMin = bb.min.y - c.courtyardY;
    const localYMax = bb.max.y - c.courtyardY;
    const lx = (bb.min.x + bb.max.x) * 0.5 - 46.20;

    // Bench seats & backrest balustrade meshes sit around x = 1.55..2.25, y = 0.72..1.75
    if (lx >= 1.55 && lx <= 2.25 && localYMin >= 0.72 && localYMax <= 1.76) {
      if (obj.material === mats.salLatticeMat) {
        latticeBarCount++;
        assert.ok(
          localYMin >= 1.24 && localYMax <= 1.65,
          `Expected Phalcha diagonal lattice bar strictly inside rails [1.24..1.65], got [${localYMin.toFixed(3)}..${localYMax.toFixed(3)}]`,
        );
      }
      // Bench seats (width ~0.6m at y ~1.10..1.18) and balustrade rails (z span <= 2.3m) must never cross any column center Z
      if (bb.max.z - bb.min.z > 1.8 && localYMax <= 1.75) {
        if (localYMin >= 1.05 && localYMax <= 1.22) benchSeatCount++;
        for (const cz of colZList) {
          const overlapsColumnZ = bb.min.z <= cz + 0.14 && bb.max.z >= cz - 0.14;
          assert.equal(
            overlapsColumnZ,
            false,
            `Bench/balustrade Z=[${bb.min.z.toFixed(3)}, ${bb.max.z.toFixed(3)}] must not intersect Thamba column at z=${cz.toFixed(3)}`,
          );
        }
      }
    }
  });
  assert.equal(benchSeatCount, 4, 'Expected 4 separate bay Phalcha bench seats cleanly framed between side columns');
  assert.equal(latticeBarCount, 32, 'Expected 4 bays * 4 cells * 2 diagonal lattice bars = 32 cleanly bounded struts');

  // 3. StaticPhysicsWorld walk-up test (no jumping): walk from courtyard up front stairs onto Pati deck
  const sceneRoot = new THREE.Group();
  const courtyardFloor = new THREE.Mesh(
    new THREE.BoxGeometry(24, 0.2, 30),
    mats.graniteFlagstoneMat,
  );
  courtyardFloor.position.set(46.20, c.courtyardY - 0.1, 28.0);
  sceneRoot.add(courtyardFloor, pati);
  sceneRoot.updateMatrixWorld(true);

  sanitizeSceneGeometry(sceneRoot);
  const physics = new StaticPhysicsWorld();
  physics.buildFromScene(sceneRoot);

  for (const zOffset of [-1.05, 1.05]) {
    let px = 46.20 + 4.30; // well east of bottom step in front of stairs
    const pz = 28.0 + zOffset;
    let py: number = c.courtyardY;
    for (let step = 0; step < 36; step++) {
      const targetX = px - 0.14;
      const res = physics.resolveHorizontalCollision(px, pz, targetX, pz, py, 1.75, 0.4, 0.26);
      px = res.x;
      const floorSample = physics.sampleFloorHeight(px, pz, py + 0.34);
      if (floorSample !== null) {
        py = Math.max(c.courtyardY, floorSample);
      }
      if (px <= 46.20 + 0.4) break;
    }
    assert.ok(
      px <= 46.20 + 0.6,
      `Expected player to walk smoothly up Pati stairs without jumping at zOffset=${zOffset}, stopped at x=${(px - 46.20).toFixed(3)}`,
    );
    assert.ok(
      Math.abs(py - (c.courtyardY + 0.72)) <= 0.03,
      `Expected player standing on Pati flagstone deck at y=${(c.courtyardY + 0.72).toFixed(2)}, got ${py.toFixed(3)}`,
    );
  }
});

test('North & South Gatehouses feature two-tier concave Newari pagoda roofs, Simha lions, dual Toranas, and unobstructed 4.6m walkable portals', () => {
  const textures = {} as unknown as ProceduralTextureSet;
  const mats = getPashupatinathMaterials(textures);
  const c = PASHUPATI_COMPLEX;
  const lights: THREE.PointLight[] = [];
  const northGate = buildDetailedNorthSouthGate(-62.0, -1, c.courtyardY, mats, lights);
  northGate.updateMatrixWorld(true);

  let meshCount = 0;
  let maxGajurY = 0;
  let jhingatiRoofMeshes = 0;
  let gildedCount = 0;
  let skewedConeRoofs = 0;

  northGate.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    meshCount++;
    const bb = new THREE.Box3().setFromObject(obj);
    if (obj.material === mats.gildedTrimMat || obj.material === mats.castGoldSculptureMat || obj.material === mats.toranaGildedMat) {
      gildedCount++;
      maxGajurY = Math.max(maxGajurY, bb.max.y);
    }
    if (obj.material === mats.jhingatiTileMat) {
      jhingatiRoofMeshes++;
    }
    if (
      obj.geometry instanceof THREE.ConeGeometry &&
      obj.geometry.parameters.radialSegments === 4 &&
      Math.abs(obj.scale.x - obj.scale.z) > 0.05
    ) {
      skewedConeRoofs++;
    }
  });

  assert.ok(meshCount >= 320, `Expected museum-grade hyper-detailed North/South gatehouse (>=320 meshes), got ${meshCount}`);
  assert.ok(gildedCount >= 40, `Expected rich gilded Torana, rosette, lamp & Gajur ornaments, got ${gildedCount}`);
  assert.ok(jhingatiRoofMeshes >= 2, 'Expected two-tier concave Jhingati pagoda roof system');
  assert.equal(skewedConeRoofs, 0, 'Expected zero skewed 4-sided ConeGeometry roofs');
  assert.ok(maxGajurY >= c.courtyardY + 9.2, `Expected crowning Triple Gajur + Trishul >= 9.2m above courtyard, got ${(maxGajurY - c.courtyardY).toFixed(2)}m`);
  assert.ok(lights.length >= 1, 'Expected warm gateway tunnel PointLight illumination');

  // Verify 3 middle lower struts blocking Torana and 1 middle white-wall strut are removed
  let lowerMiddleStruts = 0;
  let upperCenterWhiteWallStruts = 0;
  let totalGateStruts = 0;
  northGate.traverse((obj) => {
    if (obj.name !== 'PashupatiCarvedTundalStrut') return;
    totalGateStruts++;
    const absX = Math.abs(obj.position.x);
    if (obj.position.y < 6.0) {
      if (absX < 2.25) lowerMiddleStruts++;
    } else {
      if (absX < 0.55) upperCenterWhiteWallStruts++;
    }
  });
  assert.equal(lowerMiddleStruts, 0, 'Expected zero lower Tundal struts obstructing central Torana (|x| < 2.25)');
  assert.equal(upperCenterWhiteWallStruts, 0, 'Expected zero upper Tundal struts blocking white-wall Gaa-Jhya window (|x| < 0.55)');
  assert.equal(totalGateStruts, 16, 'Expected 8 lower pier struts + 8 upper flanking struts cleanly placed');

  // Verify no ceiling beam cuts through x=0 and museum-grade hanging lantern + shader flames exist
  let centerCeilingBeamClips = 0;
  northGate.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || obj.material !== mats.carvedSalWoodMat) return;
    const bb = new THREE.Box3().setFromObject(obj);
    const localMidY = (bb.min.y + bb.max.y) * 0.5 - c.courtyardY;
    if (localMidY >= 3.24 && localMidY <= 3.38 && bb.max.x - bb.min.x < 0.30) {
      if (bb.min.x < 0.55 && bb.max.x > -0.55) centerCeilingBeamClips++;
    }
  });
  assert.equal(centerCeilingBeamClips, 0, 'Expected coffered ceiling beams to frame center mandala without slicing across x=0');

  // Verify all 8 corner Thamba pilasters sit cleanly inside plinthCap and are never sliced by brick corners, belts, or lintel
  const pilasters: THREE.Object3D[] = [];
  const pierWallAndBeltBoxes: Array<{ min: THREE.Vector3; max: THREE.Vector3 }> = [];
  northGate.traverse((obj) => {
    if (obj.name === 'NsGateThambaPilaster') pilasters.push(obj);
    if (
      obj instanceof THREE.Mesh &&
      obj.geometry instanceof THREE.BoxGeometry &&
      (obj.material === mats.dachiAppaBrickMat ||
        obj.material === mats.dachiAppaSootMat ||
        obj.material === mats.carvedSalWoodMat)
    ) {
      const bb = new THREE.Box3().setFromObject(obj);
      const localMinY = bb.min.y - c.courtyardY;
      const localMaxY = bb.max.y - c.courtyardY;
      // Pier walls (0.34..5.04), mid belts (1.66..1.90), and portal lintel (3.44..3.70)
      if ((localMinY >= 0.30 && localMaxY <= 5.05 && localMaxY - localMinY > 4.0) ||
          (localMinY >= 1.60 && localMaxY <= 1.95) ||
          (localMinY >= 3.40 && localMaxY <= 3.75)) {
        pierWallAndBeltBoxes.push({ min: bb.min, max: bb.max });
      }
    }
  });
  assert.equal(pilasters.length, 8, 'Expected 8 corner Thamba pilasters on N/S gatehouse');
  for (const pil of pilasters) {
    const pilPos = new THREE.Vector3();
    pil.getWorldPosition(pilPos);
    const localZ = pilPos.z - (-62.0);
    // Foot (0.34m square -> half 0.17) must stay strictly inside plinthCap (|x| in [2.26..4.44], |z| <= 1.06)
    assert.ok(
      Math.abs(pilPos.x) - 0.17 >= 2.259 && Math.abs(pilPos.x) + 0.17 <= 4.441 && Math.abs(localZ) + 0.17 <= 1.061,
      `Corner Thamba pilaster foot overhangs plinthCap at (${pilPos.x.toFixed(3)}, ${localZ.toFixed(3)})`,
    );
    // Shaft LatheGeometry (radius 0.098..0.145) must never be pierced asymmetrically by a sharp 90deg brick corner
    for (const wb of pierWallAndBeltBoxes) {
      if (wb.max.y - c.courtyardY < 0.6) continue;
      for (const cx of [wb.min.x, wb.max.x]) {
        for (const cz of [wb.min.z, wb.max.z]) {
          const dist = Math.hypot(cx - pilPos.x, cz - pilPos.z);
          assert.ok(
            dist < 0.096 || dist > 0.146,
            `Brick/belt corner (${cx.toFixed(3)}, ${(cz + 62).toFixed(3)}) slices pilaster shaft at dist=${dist.toFixed(4)}m`,
          );
        }
      }
    }
  }

  const hangingLantern = northGate.getObjectByName('PashupatiDetailedHangingLantern');
  assert.ok(hangingLantern, 'Expected PashupatiDetailedHangingLantern inside gate archway');
  let lanternMeshes = 0;
  let lanternShaderFlames = 0;
  hangingLantern.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      lanternMeshes++;
      if (obj.material instanceof THREE.ShaderMaterial) lanternShaderFlames++;
    }
  });
  assert.ok(lanternMeshes >= 45, `Expected hyper-detailed hanging brass chandelier (>=45 meshes), got ${lanternMeshes}`);
  assert.ok(lanternShaderFlames >= 3, `Expected animated ShaderMaterial flames inside hanging lantern, got ${lanternShaderFlames}`);

  // Verify full perimeter gatesAndFence also has zero skewed roof cones
  const fullGates = buildPashupatinathGatesAndFence(mats);
  let fullSkewed = 0;
  fullGates.group.traverse((obj) => {
    if (
      obj instanceof THREE.Mesh &&
      obj.geometry instanceof THREE.ConeGeometry &&
      obj.geometry.parameters.radialSegments === 4 &&
      Math.abs(obj.scale.x - obj.scale.z) > 0.05
    ) {
      fullSkewed++;
    }
  });
  assert.equal(fullSkewed, 0, 'Expected zero skewed 4-sided ConeGeometry roofs across all gates and Jutta Ghar');

  // StaticPhysicsWorld walkability test straight through North Gate (center x=0 & off-axis x=±1.35)
  const sceneRoot = new THREE.Group();
  const ground = new THREE.Mesh(new THREE.BoxGeometry(20, 0.2, 20), mats.graniteFlagstoneMat);
  ground.position.set(0, c.courtyardY - 0.1, -62.0);
  sceneRoot.add(ground, northGate);
  sceneRoot.updateMatrixWorld(true);
  sanitizeSceneGeometry(sceneRoot);
  const physics = new StaticPhysicsWorld();
  physics.buildFromScene(sceneRoot);

  for (const walkX of [-1.35, 0, 1.35]) {
    let pz = -66.0;
    const targetZ = -58.0;
    for (let step = 0; step < 65; step++) {
      const nextZ = Math.min(targetZ, pz + 0.14);
      const res = physics.resolveHorizontalCollision(walkX, pz, walkX, nextZ, c.courtyardY, 1.75, 0.4, 0.26);
      pz = res.z;
      if (Math.abs(pz - targetZ) < 0.05) break;
    }
    assert.ok(
      pz >= targetZ - 0.2,
      `Expected smooth unobstructed walkability through North Gate portal at x=${walkX}, stopped at z=${pz.toFixed(2)}`,
    );
  }
});

test('Ultra-detailed heritage perimeter fence clears all gatehouses without duplicate corners, Paschim Dwar hosts chandelier, and temple precinct is free of coplanar Z-fighting', () => {
  const textures = {} as unknown as ProceduralTextureSet;
  const mats = getPashupatinathMaterials(textures);
  const c = PASHUPATI_COMPLEX;

  // 1. Ultra-Detailed Heritage Perimeter Fence geometry, instancing, deduped corners & gate clearance
  const fence = buildDetailedPerimeterFence(54.0, 62.0, c.courtyardY, mats);
  fence.updateMatrixWorld(true);

  let flatFourSidedCones = 0;
  let totalInstancedMeshes = 0;
  let pillarBaseInst: THREE.InstancedMesh | null = null;
  let gajurInst: THREE.InstancedMesh | null = null;
  let pagodaCapInst: THREE.InstancedMesh | null = null;
  let diagStrutInst: THREE.InstancedMesh | null = null;
  let outerRingInst: THREE.InstancedMesh | null = null;
  let kinkiniInst: THREE.InstancedMesh | null = null;
  let friezePinCount = 0;
  let kinkiniInstCount = 0;
  const fenceBoxes: THREE.Box3[] = [];

  fence.traverse((obj) => {
    if (obj instanceof THREE.InstancedMesh) {
      totalInstancedMeshes++;
      if (obj.geometry instanceof THREE.ConeGeometry && obj.geometry.parameters.radialSegments === 4) {
        flatFourSidedCones++;
      }
      if (obj.material === mats.blackBasaltMat && obj.count >= 70 && obj.count <= 85) {
        pillarBaseInst = obj;
      }
      if (obj.material === mats.castGoldSculptureMat && obj.geometry instanceof THREE.LatheGeometry) {
        gajurInst = obj;
      }
      if (obj.material === mats.jhingatiTileMat && !(obj.geometry instanceof THREE.ConeGeometry)) {
        pagodaCapInst = obj;
      }
      if (obj.material === mats.wroughtIronMat && obj.geometry instanceof THREE.BoxGeometry) {
        diagStrutInst = obj;
      }
      if (
        obj.material === mats.wroughtIronMat &&
        obj.geometry instanceof THREE.TorusGeometry &&
        Math.abs(((obj.geometry.parameters as { radius?: number }).radius ?? 0) - 0.35) < 0.02
      ) {
        outerRingInst = obj;
      }
      if (
        obj.material === mats.wroughtIronMat &&
        obj.geometry instanceof THREE.CylinderGeometry &&
        obj.count >= 1200
      ) {
        friezePinCount = obj.count;
      }
      if (
        obj.material === mats.agedBronzeMat &&
        obj.geometry instanceof THREE.LatheGeometry &&
        obj.count >= 280 &&
        obj.count <= 360
      ) {
        kinkiniInst = obj;
        kinkiniInstCount = obj.count;
      }
    } else if (obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BoxGeometry) {
      fenceBoxes.push(new THREE.Box3().setFromObject(obj));
    }
  });

  assert.equal(flatFourSidedCones, 0, 'Perimeter pillars must use concave Newari pagoda caps instead of 4-sided ConeGeometry');
  assert.ok(totalInstancedMeshes >= 30, `Expected rich instanced ironwork/stone/bronze fence layers (>=30), got ${totalInstancedMeshes}`);
  assert.ok(pillarBaseInst, 'Expected instanced pillar basalt bases');
  assert.ok(gajurInst, 'Expected instanced LatheGeometry golden Kalash Gajurs on fence pillars');
  assert.ok(pagodaCapInst, 'Expected custom concave Jhingati pagoda caps on fence pillars');
  assert.ok(kinkiniInst && kinkiniInstCount >= 280, `Expected 4 hanging Kinkini bells per pillar (>=280), got ${kinkiniInstCount}`);
  assert.ok(friezePinCount >= 1200, `Expected vertical iron spindles holding all frieze diamonds (>=1200), got ${friezePinCount}`);
  assert.ok(diagStrutInst && outerRingInst, 'Expected diagonal wrought-iron struts and outer medallion rings');

  // Verify every corner Kinkini bell hangs cleanly beneath the pagoda roof soffit (courtyardY + 2.660) without roof clipping
  const kInst = kinkiniInst as THREE.InstancedMesh;
  kInst.geometry.computeBoundingBox();
  const km = new THREE.Matrix4();
  for (let i = 0; i < kInst.count; i++) {
    kInst.getMatrixAt(i, km);
    const kbb = kInst.geometry.boundingBox!.clone().applyMatrix4(km);
    assert.ok(
      kbb.max.y <= c.courtyardY + 2.665,
      `Corner Kinkini bell #${i} top (${kbb.max.y.toFixed(3)}) must clear pagoda soffit (${(c.courtyardY + 2.66).toFixed(3)})`,
    );
  }

  // Verify every diagonal wrought-iron strut connects its outer ring (r=0.35) directly into top/bottom frieze rails (zero floating bars)
  const dInst = diagStrutInst as THREE.InstancedMesh;
  const rInst = outerRingInst as THREE.InstancedMesh;
  const strutH = (dInst.geometry as THREE.BoxGeometry).parameters.height;
  const sm = new THREE.Matrix4();
  const rm = new THREE.Matrix4();
  const sPos = new THREE.Vector3();
  const sQuat = new THREE.Quaternion();
  const sScale = new THREE.Vector3();
  const rPos = new THREE.Vector3();
  for (let i = 0; i < dInst.count; i++) {
    dInst.getMatrixAt(i, sm);
    sm.decompose(sPos, sQuat, sScale);
    const bayIdx = Math.floor(i / 4);
    rInst.getMatrixAt(bayIdx, rm);
    rPos.setFromMatrixPosition(rm);
    const dir = new THREE.Vector3(0, 1, 0).applyQuaternion(sQuat);
    const endA = sPos.clone().addScaledVector(dir, -strutH * 0.5);
    const endB = sPos.clone().addScaledVector(dir, strutH * 0.5);
    const minRingDist = Math.min(endA.distanceTo(rPos), endB.distanceTo(rPos));
    const railEndY = Math.abs(endA.y - (c.courtyardY + 1.61)) > Math.abs(endB.y - (c.courtyardY + 1.61)) ? endA.y : endB.y;
    const minRailDist = Math.min(
      Math.abs(railEndY - (c.courtyardY + 1.09)),
      Math.abs(railEndY - (c.courtyardY + 2.13)),
    );
    assert.ok(minRingDist <= 0.36, `Diagonal strut #${i} inner end (${minRingDist.toFixed(3)}m) must seat inside outer iron ring`);
    assert.ok(minRailDist <= 0.025, `Diagonal strut #${i} outer end (${minRailDist.toFixed(3)}m from rail) must seat inside frieze rail`);
  }

  // Verify corner pillars are deduplicated (1 pillar per corner) and terminal pillars clear West, North, South gate plinths
  const m = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const seenKeys = new Set<string>();
  let minWestTerminalGap = Infinity;
  let minNsTerminalGap = Infinity;
  const pInst = pillarBaseInst as THREE.InstancedMesh;
  for (let i = 0; i < pInst.count; i++) {
    pInst.getMatrixAt(i, m);
    pos.setFromMatrixPosition(m);
    const key = `${Math.round(pos.x * 10)},${Math.round(pos.z * 10)}`;
    assert.equal(seenKeys.has(key), false, `Duplicate fence pillar detected at (${pos.x.toFixed(2)}, ${pos.z.toFixed(2)})`);
    seenKeys.add(key);

    if (Math.abs(pos.x + 54.0) < 0.1) {
      // West boundary: West gate plinth spans Z in [-5.86..+5.86]; terminal pillar plinth half-width ~0.33
      minWestTerminalGap = Math.min(minWestTerminalGap, Math.abs(pos.z) - 0.33 - 5.86);
    }
    if (Math.abs(Math.abs(pos.z) - 62.0) < 0.1) {
      // North/South boundaries: N/S gate plinths span X in [-4.48..+4.48]
      minNsTerminalGap = Math.min(minNsTerminalGap, Math.abs(pos.x) - 0.33 - 4.48);
    }
  }
  assert.ok(minWestTerminalGap >= 0.12, `Expected West terminal fence pillars >=0.12m clear of West gate plinth, got ${minWestTerminalGap.toFixed(3)}m`);
  assert.ok(minNsTerminalGap >= 0.10, `Expected N/S terminal fence pillars >=0.10m clear of N/S gate plinths, got ${minNsTerminalGap.toFixed(3)}m`);

  // Verify no fence bay BoxGeometry intrudes into West, North, or South gatehouse plinth footprints
  for (const fb of fenceBoxes) {
    const inWestGateZ = fb.max.z > -5.88 && fb.min.z < 5.88 && fb.min.x < -52.0;
    assert.equal(inWestGateZ, false, `Fence masonry/rail overlapped West Gate Z footprint: [${fb.min.z.toFixed(2)}..${fb.max.z.toFixed(2)}]`);
    const inNsGateX = fb.max.x > -4.50 && fb.min.x < 4.50 && Math.abs((fb.min.z + fb.max.z) * 0.5) > 60.0;
    assert.equal(inNsGateX, false, `Fence masonry/rail overlapped N/S Gate X footprint: [${fb.min.x.toFixed(2)}..${fb.max.x.toFixed(2)}]`);
  }

  // 2. Paschim Dwar: unobstructed ceiling mandala, hanging chandelier, zero floating niche cones, zero coplanar overlaps
  const fullGates = buildPashupatinathGatesAndFence(mats);
  const westGateMounted = fullGates.group.getObjectByName('PaschimDwarGatehouse');
  assert.ok(westGateMounted, 'Expected mounted PaschimDwarGatehouse');
  const paschimLantern = westGateMounted.getObjectByName('PashupatiDetailedHangingLantern');
  assert.ok(paschimLantern, 'Expected PashupatiDetailedHangingLantern inside Paschim Dwar');

  const preWest = buildPashupatinathWestGate(mats).group;
  preWest.updateMatrixWorld(true);
  let floatingNicheCones = 0;
  let nicheLatticeBars = 0;
  let nicheGajurs = 0;
  preWest.traverse((obj) => {
    if (obj.name === 'PashupatiTrefoilBlindNiche') {
      obj.traverse((child) => {
        if (child.name === 'PashupatiGoldenGajur') nicheGajurs++;
        if (child instanceof THREE.Mesh) {
          if (child.geometry instanceof THREE.ConeGeometry) floatingNicheCones++;
          if (child.material === mats.salLatticeMat) nicheLatticeBars++;
        }
      });
    }
  });
  assert.equal(floatingNicheCones, 0, 'Expected zero floating ConeGeometry fragments inside trefoil blind niches');
  assert.ok(nicheLatticeBars >= 16, `Expected carved diagonal lattice ribs inside trefoil niches, got ${nicheLatticeBars}`);
  assert.ok(nicheGajurs >= 4, `Expected GoldenGajur finials on all trefoil niches, got ${nicheGajurs}`);

  // 3. Gwakhap Diyo Niche: dentil row clears cusped arch vertically
  const gwakhap = buildGwakhapDiyoNiche(mats, mats.castGoldSculptureMat);
  gwakhap.updateMatrixWorld(true);
  let archMaxY = -Infinity;
  let dentilMinY = Infinity;
  gwakhap.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const bb = new THREE.Box3().setFromObject(obj);
    if (obj.geometry instanceof THREE.ExtrudeGeometry && obj.material === mats.castGoldSculptureMat) {
      archMaxY = Math.max(archMaxY, bb.max.y);
    }
    if (obj.geometry instanceof THREE.BoxGeometry && obj.material === mats.carvedSalWoodMat) {
      const sz = new THREE.Vector3();
      bb.getSize(sz);
      if (sz.x < 0.08 && sz.y < 0.08 && bb.min.y > 0.40 && bb.min.y < 0.50) {
        dentilMinY = Math.min(dentilMinY, bb.min.y);
      }
    }
  });
  assert.ok(
    dentilMinY - archMaxY >= 0.02,
    `Expected Gwakhap dentils to clear cusped arch by >=0.02m, got ${(dentilMinY - archMaxY).toFixed(4)}m`,
  );

  // 4. Zero axis-aligned coplanar BoxGeometry Z-fighting in Vasuki, WestGate, NSGate, and OverlookParapet (both raw & merged)
  const rawOverlookParapet = buildDetailedBagmatiOverlookParapet(c.ghatTopX - c.centerX, c.courtyardY, mats);
  rawOverlookParapet.updateMatrixWorld(true);
  let parapetMeshCount = 0;
  let parapetArchCount = 0;
  let parapetStepCapCount = 0;
  let parapetJhingatiCount = 0;
  let parapetBalusterCount = 0;
  let parapetMinX = Infinity;
  let parapetMinZ = Infinity;
  let parapetMaxZ = -Infinity;
  let parapetSandstoneMaxY = -Infinity;
  rawOverlookParapet.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    parapetMeshCount++;
    const bb = new THREE.Box3().setFromObject(obj);
    parapetMinX = Math.min(parapetMinX, bb.min.x);
    parapetMinZ = Math.min(parapetMinZ, bb.min.z);
    parapetMaxZ = Math.max(parapetMaxZ, bb.max.z);
    if (obj.geometry instanceof THREE.ExtrudeGeometry) parapetArchCount++;
    if (obj.material === mats.jhingatiTileMat) parapetJhingatiCount++;
    if (
      obj.material === mats.sandstoneCopingMat &&
      obj.geometry instanceof THREE.CylinderGeometry
    ) {
      parapetStepCapCount++;
    }
    if (obj.material === mats.granitePlinthMat && obj.geometry instanceof THREE.LatheGeometry) parapetBalusterCount++;
    if (obj.material === mats.sandstoneCopingMat) parapetSandstoneMaxY = Math.max(parapetSandstoneMaxY, bb.max.y);
  });
  assert.ok(parapetMeshCount >= 1800, `Expected richly sculpted Bagmati overlook parapet (>=1800 meshes), got ${parapetMeshCount}`);
  assert.ok(parapetArchCount >= 140, `Expected extruded cusped Newari blind arches on both faces (>=140), got ${parapetArchCount}`);
  assert.equal(parapetJhingatiCount, 0, `Expected zero overhanging pagoda tile roofs on low Bagmati parapet, got ${parapetJhingatiCount}`);
  assert.ok(parapetStepCapCount >= 38, `Expected stepped sandstone pyramid caps on all merlons (>=38), got ${parapetStepCapCount}`);
  assert.ok(parapetBalusterCount >= 120, `Expected turned stone balusters across all balustrade bays (>=120), got ${parapetBalusterCount}`);
  assert.ok(parapetMinX >= (c.ghatTopX - c.centerX) - 0.2 - 0.325, `Parapet west footprint (${parapetMinX.toFixed(3)}) must clear Pati promenade`);
  assert.ok(parapetMinZ <= -61.75 && parapetMaxZ >= 61.75, `Expected Bagmati parapet to seal into NE/SE corner pillars (got z=[${parapetMinZ.toFixed(2)}..${parapetMaxZ.toFixed(2)}])`);
  assert.ok(parapetSandstoneMaxY < c.courtyardY + 1.6, `Parapet sandstone caps (${parapetSandstoneMaxY.toFixed(3)}) must stay below +1.6m`);
  assert.equal(isWalkablePosition(c.ghatTopX - 0.2, c.centerZ - 61.2), false, 'NE corner parapet gap must block walkability');
  assert.equal(isWalkablePosition(c.ghatTopX - 0.2, c.centerZ + 61.2), false, 'SE corner parapet gap must block walkability');

  const eps = 1e-4;
  for (const [label, root] of [
    ['Fence', fence],
    ['WestGate', preWest],
    ['NSGate', buildDetailedNorthSouthGate(-62, -1, c.courtyardY, mats, [])],
    ['Vasuki', buildDetailedVasukiNathPagoda(mats).group],
    ['OverlookParapetRaw', rawOverlookParapet],
    ['OverlookParapet', buildPashupatinathBagmati(mats).group],
  ] as Array<[string, THREE.Object3D]>) {
    root.updateMatrixWorld(true);
    const boxes: Array<{ min: THREE.Vector3; max: THREE.Vector3 }> = [];
    root.traverse((o) => {
      if (o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh) && o.geometry instanceof THREE.BoxGeometry) {
        const pName = o.parent?.name || '';
        if (pName === 'PashupatiAnkhiJhyaWindow' || pName === 'PashupatiTrefoilBlindNiche' || pName === 'OpenworkScrollworkPanel') return;
        const up = new THREE.Vector3(0, 1, 0).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion()));
        const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion()));
        if (Math.abs(up.y) <= 0.999 || (Math.abs(fwd.z) <= 0.999 && Math.abs(fwd.x) <= 0.999)) return;
        const bb = new THREE.Box3().setFromObject(o);
        boxes.push({ min: bb.min, max: bb.max });
      }
    });
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const b = boxes[j];
        const ox = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x);
        const oy = Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y);
        const oz = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z);
        if (ox > 0.01 && oz > 0.01 && oy > 0.01) {
          assert.ok(
            Math.abs(a.max.y - b.max.y) > eps &&
              Math.abs(a.min.x - b.min.x) > eps &&
              Math.abs(a.max.x - b.max.x) > eps &&
              Math.abs(a.min.z - b.min.z) > eps &&
              Math.abs(a.max.z - b.max.z) > eps,
            `Detected axis-aligned coplanar Z-fighting box pair in ${label} at y=[${a.min.y.toFixed(3)}..${a.max.y.toFixed(3)}]`,
          );
        }
      }
    }
  }
});

test('Bagmati Bridge, 4 Aarati Candelabras, 15 Pandra Shivalaya Shikhara Shrines, and Sleshmantak Forest are museum-grade, walkable, and shader-lit', () => {
  const textures = {} as unknown as ProceduralTextureSet;
  const mats = getPashupatinathMaterials(textures);
  const pMats = getBagmatiPrecinctMaterials(mats);
  const c = PASHUPATI_COMPLEX;

  // 1. Arched 3-Span Bagmati Bridge + 6 Pagoda Pillar Lanterns
  const bridgeLights: THREE.PointLight[] = [];
  const bridge = buildDetailedBagmatiBridge(mats, pMats, bridgeLights);
  bridge.updateMatrixWorld(true);
  let bridgeLatheBalusters = 0;
  let bridgeLanterns = 0;
  let bridgeShaderFlames = 0;
  let bridgeExtrudedArches = 0;
  bridge.traverse((obj) => {
    if (obj.name === 'BagmatiBridgePillarLantern') bridgeLanterns++;
    if (obj instanceof THREE.Mesh) {
      if (obj.material === pMats.carvedStoneWarmMat && obj.geometry instanceof THREE.LatheGeometry) {
        bridgeLatheBalusters++;
      }
      if (obj.geometry instanceof THREE.ExtrudeGeometry) bridgeExtrudedArches++;
      if (obj.material instanceof THREE.ShaderMaterial) bridgeShaderFlames++;
    }
  });
  assert.equal(bridgeLanterns, 6, 'Expected 6 ornate Newari pagoda pillar lanterns along the Bagmati Bridge');
  assert.equal(bridgeLights.length, 6, `Expected warm flickering PointLights on ALL 6 Bagmati Bridge lanterns, got ${bridgeLights.length}`);
  assert.ok(bridgeShaderFlames >= 6, `Expected volumetric shader oil flames inside all 6 bridge lanterns, got ${bridgeShaderFlames}`);
  assert.ok(bridgeLatheBalusters >= 40, `Expected turned stone vase balusters along both bridge parapets (>=40), got ${bridgeLatheBalusters}`);
  assert.ok(bridgeExtrudedArches >= 14, `Expected cutwater piers and cusped blind-arch dado bays (>=14), got ${bridgeExtrudedArches}`);

  // 2. Bagmati Sandhya Aarati Candelabra: fixed stone octagonal pedestal + animated brass pivot inside 0.72m collision radius
  const aaratiLights: THREE.PointLight[] = [];
  const standRig = buildBagmatiAaratiCandelabra(56.0, c.courtyardY, -5.6, mats, pMats, aaratiLights);
  standRig.group.updateMatrixWorld(true);
  let standShaderFlames = 0;
  let standMaxRadius = 0;
  standRig.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (obj.material instanceof THREE.ShaderMaterial) standShaderFlames++;
      if (obj.userData.nonCollidable) return;
      const bb = new THREE.Box3().setFromObject(obj);
      standMaxRadius = Math.max(
        standMaxRadius,
        Math.abs(bb.min.x - 56.0),
        Math.abs(bb.max.x - 56.0),
        Math.abs(bb.min.z + 5.6),
        Math.abs(bb.max.z + 5.6),
      );
    }
  });
  assert.ok(standShaderFlames >= 17, `Expected 16 cup flames + cauldron fire rig (>=17 shader meshes) on Aarati candelabra, got ${standShaderFlames}`);
  assert.ok(standMaxRadius <= 0.65, `Expected solid Aarati candelabra footprint cleanly inside 0.72m collision radius, got ${standMaxRadius.toFixed(3)}m`);
  assert.equal(aaratiLights.length, 1, 'Expected flickering PointLight per Aarati candelabra');

  // 3. East Bank Ghat & 15 Pandra Shivalaya Shikhara Shrines
  const eastGhat = buildDetailedEastBankGhatAndTerrace(mats, pMats);
  const shivalayaRow = buildPandraShivalayaRow(mats, pMats);
  shivalayaRow.updateMatrixWorld(true);
  let shrineCount = 0;
  let shikharaLatheCount = 0;
  let shivalayaGoldFinials = 0;
  let shivalayaShaderFlames = 0;
  let shivalayaMaxLocalHeight = 0;
  shivalayaRow.traverse((obj) => {
    if (obj.name === 'PandraShivalayaShrine') {
      shrineCount++;
      const bb = new THREE.Box3().setFromObject(obj);
      const w = bb.max.x - bb.min.x;
      const d = bb.max.z - bb.min.z;
      assert.ok(w <= 3.65 && d <= 3.65, `Expected Pandra Shivalaya #${shrineCount} plinth & moonstones strictly inside ±1.85m (3.70m) collision bounds, got ${w.toFixed(2)}m x ${d.toFixed(2)}m`);
      shivalayaMaxLocalHeight = Math.max(shivalayaMaxLocalHeight, bb.max.y - c.eastBankY);
    }
    if (obj instanceof THREE.Mesh) {
      if (obj.material === pMats.shivalayaStoneLightMat && obj.geometry instanceof THREE.LatheGeometry) {
        shikharaLatheCount++;
      }
      if (obj.material === pMats.polishedGoldBrassMat && obj.geometry instanceof THREE.LatheGeometry) {
        shivalayaGoldFinials++;
      }
      if (obj.material instanceof THREE.ShaderMaterial) shivalayaShaderFlames++;
    }
  });
  assert.equal(shrineCount, 15, 'Expected all 15 Pandra Shivalaya shrines on the East Bank');
  assert.ok(shikharaLatheCount >= 60, `Expected 3-tiered square concave roof & Harmika cap LatheGeometries across 15 shrines (>=60), got ${shikharaLatheCount}`);
  assert.equal(shivalayaGoldFinials, 15, 'Expected 15 golden Kalash Gajur spires atop the Pandra Shivalaya');
  assert.ok(shivalayaShaderFlames >= 9, `Expected live Diyo shader flames inside front & axial shrines, got ${shivalayaShaderFlames}`);
  assert.ok(shivalayaMaxLocalHeight >= 5.0 && shivalayaMaxLocalHeight <= 5.6, `Expected realistic ~5.28m Pandra Shivalaya height, got ${shivalayaMaxLocalHeight.toFixed(2)}m`);
  assert.ok(eastGhat.children.length >= 30, 'Expected detailed East Bank stepped ghat, buttresses, bollards & walkways');

  // 3b. Hyper-realistic East Bank Botanical Garden Planters (zero coarse DodecahedronGeometry blobs)
  const gardenBeds = eastGhat.getObjectByName('EastBankBotanicalGardenBeds');
  assert.ok(gardenBeds, 'Expected EastBankBotanicalGardenBeds group inside East Bank Ghat');
  let planterDodecahedra = 0;
  let planterInstancedLayers = 0;
  let planterLeafBoughInstances = 0;
  let planterBarkMeshes = 0;
  let planterRootMoundVerts = 0;
  gardenBeds.traverse((obj) => {
    if (obj instanceof THREE.InstancedMesh) {
      planterInstancedLayers++;
      assert.ok(obj.boundingSphere !== null, `Expected computeBoundingSphere() on ${obj.name}`);
      if (obj.name === 'PlanterShrubLeafBoughs') planterLeafBoughInstances = obj.count;
      return;
    }
    if (obj instanceof THREE.Mesh) {
      if (obj.geometry instanceof THREE.DodecahedronGeometry) planterDodecahedra++;
      if (obj.userData.nonCollidable && obj.geometry instanceof THREE.BufferGeometry) {
        const matName = (obj.material as THREE.MeshStandardMaterial).map?.name ?? '';
        // Woody skeleton casts shadows & humus root mounds do not
        if (obj.castShadow) planterBarkMeshes++;
        else planterRootMoundVerts += obj.geometry.getAttribute('position')?.count ?? 0;
        void matName;
      }
    }
  });
  assert.equal(planterDodecahedra, 0, 'Expected ZERO coarse DodecahedronGeometry foliage blobs in EastBankBotanicalGardenBeds');
  assert.ok(planterBarkMeshes >= 1, 'Expected merged multi-order woody branch skeleton in EastBankBotanicalGardenBeds');
  assert.ok(planterRootMoundVerts >= 600, `Expected sculpted humus root mounds in planters, got ${planterRootMoundVerts} verts`);
  assert.ok(planterInstancedLayers >= 8, `Expected >=8 instanced botanical layers (boughs, ferns, marigold foliage, flowers, pebbles), got ${planterInstancedLayers}`);
  assert.ok(planterLeafBoughInstances >= 600, `Expected >=600 multi-shoot 3D botanical leaf bough instances across planters, got ${planterLeafBoughInstances}`);

  // 4. Multi-branch Sleshmantak Forest InstancedMesh check
  const forest = buildDetailedSleshmantakForest(pMats);
  let forestInstanced = 0;
  forest.traverse((obj) => {
    if (obj instanceof THREE.InstancedMesh) {
      forestInstanced++;
      assert.ok(obj.boundingSphere !== null, 'Expected computeBoundingSphere() called on Sleshmantak InstancedMesh');
    }
  });
  assert.equal(forestInstanced, 3, 'Expected 3 InstancedMesh layers (multi-branch trunks, canopies, understory shrubs)');

  // 5. Full integrated buildPashupatinathBagmati check + triggerBagmatiAarati animation test
  const bagmati = buildPashupatinathBagmati(mats);
  assert.ok(bagmati.beaconLights.length >= 8, `Expected combined Pati, Bridge Lantern & Aarati PointLights, got ${bagmati.beaconLights.length}`);
  assert.doesNotThrow(() => {
    bagmati.triggerBagmatiAarati();
    const anim = bagmati.animatedNodes[0];
    const fn = anim?.userData.onEnvironmentUpdate as ((env: { elapsed: number }) => void) | undefined;
    assert.ok(fn, 'Expected onEnvironmentUpdate driver on Bagmati riverAnim');
    fn({ elapsed: 4.2 });
  });
});

test('Bagmati Bridge & Apron have zero coplanar Z-fighting, candelabras stay stationary, Lingams have open-channel Som-Sutra spouts, garlands are 3D blossoms, and 10-step ghats walk smoothly', () => {
  const textures = {} as unknown as ProceduralTextureSet;
  const mats = getPashupatinathMaterials(textures);
  const pMats = getBagmatiPrecinctMaterials(mats);
  const c = PASHUPATI_COMPLEX;
  const ghatStartLocalX = c.ghatTopX - c.centerX; // 54.0

  // 1. Unmerged Z-fighting & Courtyard Boundary Audit
  const bridge = buildDetailedBagmatiBridge(mats, pMats, []);
  const aaratiTerrace = buildBagmatiAaratiTerrace(c.courtyardY, mats, pMats);
  const aryaghat = buildDetailedAryaghatStepsAndPlatforms(ghatStartLocalX, c.courtyardY, mats, pMats);
  const eastGhat = buildDetailedEastBankGhatAndTerrace(mats, pMats);
  const shivalayaRow = buildPandraShivalayaRow(mats, pMats);

  // Verify Aarati Terrace & Aryaghat start strictly at/east of courtyardSlab.max.x = 54.0 (zero y=0.28 courtyard Z-fighting!)
  aaratiTerrace.updateMatrixWorld(true);
  const terraceBb = new THREE.Box3().setFromObject(aaratiTerrace);
  assert.ok(
    terraceBb.min.x >= 53.999,
    `BagmatiSandhyaAaratiTerrace must not overlap courtyardSlab (x<=54.0), got min.x=${terraceBb.min.x.toFixed(4)}`,
  );

  // Verify zero coplanar axis-aligned BoxGeometry overlap within any unmerged Bagmati craft assembly
  const eps = 1e-4;
  for (const [label, root] of [
    ['BagmatiBridgeUnmerged', bridge],
    ['BagmatiAaratiTerraceUnmerged', aaratiTerrace],
    ['BagmatiAryaghatUnmerged', aryaghat],
    ['BagmatiEastGhatUnmerged', eastGhat],
    ['PandraShivalayaUnmerged', shivalayaRow],
  ] as Array<[string, THREE.Object3D]>) {
    root.updateMatrixWorld(true);
    const boxes: Array<{ min: THREE.Vector3; max: THREE.Vector3 }> = [];
    root.traverse((o) => {
      if (o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh) && o.geometry instanceof THREE.BoxGeometry) {
        const up = new THREE.Vector3(0, 1, 0).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion()));
        const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion()));
        if (Math.abs(up.y) <= 0.999 || (Math.abs(fwd.z) <= 0.999 && Math.abs(fwd.x) <= 0.999)) return;
        const bb = new THREE.Box3().setFromObject(o);
        boxes.push({ min: bb.min, max: bb.max });
      }
    });
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const b = boxes[j];
        const ox = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x);
        const oy = Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y);
        const oz = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z);
        if (ox > 0.01 && oz > 0.01 && oy > 0.01) {
          assert.ok(
            Math.abs(a.max.y - b.max.y) > eps &&
              Math.abs(a.min.x - b.min.x) > eps &&
              Math.abs(a.max.x - b.max.x) > eps &&
              Math.abs(a.min.z - b.min.z) > eps &&
              Math.abs(a.max.z - b.max.z) > eps,
            `Detected axis-aligned coplanar Z-fighting box pair in ${label} at x=[${a.min.x.toFixed(3)}..${a.max.x.toFixed(3)}], y=[${a.min.y.toFixed(3)}..${a.max.y.toFixed(3)}], z=[${a.min.z.toFixed(3)}..${a.max.z.toFixed(3)}]`,
          );
        }
      }
    }
  }

  // 2. Candelabras remain 100% stationary during animation & Aarati trigger + carry dense 3D marigold/Makhamali blossoms
  const standRig = buildBagmatiAaratiCandelabra(55.7, c.courtyardY, -5.6, mats, pMats, []);
  let standFloralMeshes = 0;
  let standFloralVerts = 0;
  standRig.group.traverse((o) => {
    if (
      o instanceof THREE.Mesh &&
      (o.material === pMats.marigoldGoldMat ||
        o.material === pMats.marigoldSaffronMat ||
        o.material === pMats.makhamaliCrimsonMat ||
        o.material === pMats.belLeafGreenMat)
    ) {
      standFloralMeshes++;
      standFloralVerts += o.geometry.getAttribute('position')?.count ?? 0;
    }
  });
  assert.ok(standFloralMeshes >= 20, `Expected multi-species floral garment meshes on candelabra (>=20), got ${standFloralMeshes}`);
  assert.ok(standFloralVerts >= 15000, `Expected high-detail sculpted 3D marigold/Makhamali blossom vertices on candelabra (>=15000), got ${standFloralVerts}`);

  const bagmati = buildPashupatinathBagmati(mats);
  bagmati.triggerBagmatiAarati();
  const anim = bagmati.animatedNodes[0];
  const onUpdate = anim?.userData.onEnvironmentUpdate as ((env: { elapsed: number }) => void) | undefined;
  assert.ok(onUpdate);
  onUpdate({ elapsed: 1.7 });
  onUpdate({ elapsed: 4.9 });
  let rotatedPivots = 0;
  bagmati.group.traverse((o) => {
    if (o.name === 'AaratiCandelabraBrassPivot' && Math.abs(o.rotation.y) > 1e-6) {
      rotatedPivots++;
    }
  });
  assert.equal(rotatedPivots, 0, 'Expected all 4 Bagmati Sandhya Aarati candelabras to stay completely stationary (rotation.y === 0)');

  // 3. Detailed Shiva Lingams on Riverside Platforms & Pandra Shivalaya Shrines (Open-channel ExtrudeGeometry Som-Sutra + Vibhuti/Kumkum + 3D Wreaths)
  for (const [label, root, expectedCount] of [
    ['AryaghatLingams', aryaghat, 2],
    ['PandraShivalayaLingams', shivalayaRow, 15],
  ] as Array<[string, THREE.Object3D, number]>) {
    let lingamCount = 0;
    let extrudedSpouts = 0;
    let boxSpouts = 0;
    let vibhutiCount = 0;
    let kumkumCount = 0;
    let floralVerts = 0;
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      if (o.name === 'DetailedShivaLingamAssembly') {
        lingamCount++;
        const lingamWorldCenter = new THREE.Vector3();
        o.getWorldPosition(lingamWorldCenter);
        o.traverse((sub) => {
          if (sub instanceof THREE.Mesh) {
            if (sub.geometry instanceof THREE.BoxGeometry) boxSpouts++;
            if (sub.geometry instanceof THREE.ExtrudeGeometry && sub.material === pMats.polishedShaligramMat) {
              extrudedSpouts++;
            }
            if (sub.material === pMats.vibhutiAshMat) vibhutiCount++;
            if (sub.material === pMats.kumkumRedMat) {
              kumkumCount++;
              if (label === 'AryaghatLingams') {
                const kp = new THREE.Vector3();
                sub.getWorldPosition(kp);
                assert.ok(
                  kp.x > lingamWorldCenter.x + 0.12,
                  `Expected Aryaghat Shiva Lingam red Kumkum dot to face Bagmati River (+X > ${lingamWorldCenter.x.toFixed(3)}), got x=${kp.x.toFixed(3)}`,
                );
                // Verify all 3 Tripundra white bars span symmetrically across Z on both sides of the Kumkum dot
                const siblingTripBars = sub.parent?.children.filter(
                  (c): c is THREE.Mesh => c instanceof THREE.Mesh && c.material === pMats.vibhutiAshMat,
                ) ?? [];
                assert.equal(siblingTripBars.length, 3, 'Expected 3 sibling Tripundra bars on Kumkum parent');
                for (const tb of siblingTripBars) {
                  const tbBb = new THREE.Box3().setFromObject(tb, true);
                  const leftDist = kp.z - tbBb.min.z;
                  const rightDist = tbBb.max.z - kp.z;
                  assert.ok(
                    Math.abs(leftDist - rightDist) < 0.005,
                    `Expected Tripundra bar to center symmetrically behind Kumkum dot (left=${leftDist.toFixed(3)}m, right=${rightDist.toFixed(3)}m)`,
                  );
                }
              }
            }
            if (sub.material === pMats.marigoldGoldMat || sub.material === pMats.marigoldSaffronMat) {
              floralVerts += sub.geometry.getAttribute('position')?.count ?? 0;
            }
          }
        });
      }
    });
    assert.equal(lingamCount, expectedCount, `Expected ${expectedCount} detailed Shiva Lingam assemblies in ${label}`);
    assert.equal(boxSpouts, 0, `Expected ZERO blocky BoxGeometry spouts on Lingams in ${label}`);
    assert.equal(extrudedSpouts, expectedCount * 2, `Expected ExtrudeGeometry open-channel Jalahari/Som-Sutra floor + rim on all ${expectedCount} Lingams in ${label}`);
    assert.equal(vibhutiCount, expectedCount * 3, `Expected 3 Tripundra ash bars per Lingam in ${label}`);
    assert.equal(kumkumCount, expectedCount, `Expected crimson Kumkum bindi per Lingam in ${label}`);
    assert.ok(floralVerts >= expectedCount * 3000, `Expected high-detail sculpted 3D marigold wreath vertices around every Lingam in ${label}, got ${floralVerts}`);
  }

  // Verify Bagmati River water uses fine >=1000-row geometry & anti-glare PBR settings so ghat waterlines never clip or bloom white
  const riverCtrl = createAnimatedRiver(textures);
  let riverWaterMesh: THREE.Mesh | null = null;
  riverCtrl.group.traverse((o) => {
    if (o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh) && o.geometry instanceof THREE.PlaneGeometry) {
      riverWaterMesh = o;
    }
  });
  assert.ok(riverWaterMesh, 'Expected Bagmati river PlaneGeometry water mesh');
  const riverPlaneGeo = (riverWaterMesh as THREE.Mesh).geometry as THREE.PlaneGeometry;
  assert.ok(riverPlaneGeo.parameters.heightSegments >= 1000, `Expected fine >=1000 Z-segments on Bagmati river to prevent ghat clipping, got ${riverPlaneGeo.parameters.heightSegments}`);
  const riverMat = (riverWaterMesh as THREE.Mesh).material as THREE.MeshStandardMaterial;
  assert.ok(riverMat.envMapIntensity <= 0.25, `Expected restrained envMapIntensity <= 0.25 to prevent white studio bloom glare on water, got ${riverMat.envMapIntensity}`);
  assert.equal(riverMat.polygonOffset, true, 'Expected polygonOffset on river water material for crisp step depth separation');

  // 4. StaticPhysicsWorld Walk-Up Test (maxStepUp = 0.26m) on BOTH 10-Step West Aryaghat & 8-Step East Bank Ghat
  const stairScene = new THREE.Group();
  const westFloor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.2, 40), mats.graniteFlagstoneMat);
  westFloor.position.set(49.0, c.courtyardY - 0.1, 20.0);
  stairScene.add(westFloor, aryaghat, eastGhat);
  stairScene.updateMatrixWorld(true);
  sanitizeSceneGeometry(stairScene);
  const stairPhysics = new StaticPhysicsWorld();
  stairPhysics.buildFromScene(stairScene);

  // Climb West Aryaghat (10 steps x 0.090m rise) along open stair lane z = +15.0 (clear of cheek walls at ±8.2 and Lingam platform at z=21.0) from x=57.45 -> x=53.4
  let wx = 57.45;
  let wy = getPashupatinathSurfaceY(c.centerX + wx, c.centerZ + 15.0)!;
  for (let i = 0; i < 40; i++) {
    const res = stairPhysics.resolveHorizontalCollision(wx, 15.0, wx - 0.14, 15.0, wy, 1.75, 0.4, 0.26);
    wx = res.x;
    const f = stairPhysics.sampleFloorHeight(wx, 15.0, wy + 0.30);
    if (f !== null) wy = f;
    if (wx <= 53.5) break;
  }
  assert.ok(wx <= 53.7, `Expected smooth walk up 10-step West Aryaghat (maxStepUp=0.26), stopped at local x=${wx.toFixed(3)}`);
  assert.ok(Math.abs(wy - c.courtyardY) <= 0.03, `Expected arrival on West courtyard y=${c.courtyardY}, got ${wy.toFixed(3)}`);

  // Climb East Bank Ghat (10 steps x 0.110m rise) at z = +18.0 (clear of cheek walls at z=12, 24) from x=67.15 -> x=70.2
  let ex = 67.15;
  let ey = getPashupatinathSurfaceY(c.centerX + ex, c.centerZ + 18.0)!;
  for (let i = 0; i < 40; i++) {
    const res = stairPhysics.resolveHorizontalCollision(ex, 18.0, ex + 0.14, 18.0, ey, 1.75, 0.4, 0.26);
    ex = res.x;
    const f = stairPhysics.sampleFloorHeight(ex, 18.0, ey + 0.30);
    if (f !== null) ey = f;
    if (ex >= 70.1) break;
  }
  assert.ok(ex >= 69.8, `Expected smooth walk up 10-step East Bank Ghat (maxStepUp=0.26), stopped at local x=${ex.toFixed(3)}`);
  assert.ok(Math.abs(ey - c.eastBankY) <= 0.03, `Expected arrival on East Bank terrace y=${c.eastBankY}, got ${ey.toFixed(3)}`);
});

test('East Bank compaction + heritage perimeter fence, Deepstambha waist mandalas, and courtyard axial runner stay clean & non-coplanar', () => {
  const textures = {} as unknown as ProceduralTextureSet;
  const mats = getPashupatinathMaterials(textures);
  const c = PASHUPATI_COMPLEX;

  // 1. Compacted East Bank extent & heritage perimeter fence walkability + zero coplanar boxes
  assert.ok(c.eastBankMaxZ - c.eastBankMinZ <= 74, `Expected compacted East Bank <= 74m long, got ${c.eastBankMaxZ - c.eastBankMinZ}`);
  assert.equal(isWalkablePosition(52.0, c.eastBankMinZ + 0.3), false, 'East Bank North fence blocks crossing');
  assert.equal(isWalkablePosition(52.0, c.eastBankMaxZ - 0.3), false, 'East Bank South fence blocks crossing');
  assert.equal(isWalkablePosition(c.eastBankMaxX - 0.3, c.centerZ - 16.0), false, 'East Bank East forest fence wall blocks crossing');
  assert.equal(isWalkablePosition(c.eastBankMaxX - 0.3, c.centerZ), true, 'East Bank Sleshmantak Forest gate remains open');
  assert.equal(isWalkablePosition(c.eastBankMinX + 0.15, c.centerZ - 28.0), false, 'East Bank Riverfront parapet blocks crossing');
  assert.equal(isWalkablePosition(c.eastBankMinX + 0.15, c.centerZ), true, 'East Bank Bridge landing remains open');
  assert.equal(isWalkablePosition(c.eastBankMinX + 0.15, c.centerZ - 18.0), true, 'East Bank North Ghat stair opening remains open');
  assert.equal(isWalkablePosition(c.eastBankMinX + 0.15, c.centerZ + 18.0), true, 'East Bank South Ghat stair opening remains open');

  const eastFence = buildEastBankPerimeterFence(mats);
  eastFence.updateMatrixWorld(true);
  const eastFenceBoxes: Array<{ min: THREE.Vector3; max: THREE.Vector3 }> = [];
  let eastFenceRailInstances = 0;
  eastFence.traverse((o) => {
    if (o instanceof THREE.InstancedMesh) {
      eastFenceRailInstances += o.count;
      return;
    }
    if (o instanceof THREE.Mesh && o.geometry instanceof THREE.BoxGeometry) {
      eastFenceBoxes.push({ min: new THREE.Box3().setFromObject(o).min, max: new THREE.Box3().setFromObject(o).max });
    }
  });
  assert.ok(eastFenceRailInstances >= 120, `Expected instanced wrought-iron spears & crossbars on East Bank fence, got ${eastFenceRailInstances}`);
  const eps = 1e-4;
  for (let i = 0; i < eastFenceBoxes.length; i++) {
    for (let j = i + 1; j < eastFenceBoxes.length; j++) {
      const a = eastFenceBoxes[i];
      const b = eastFenceBoxes[j];
      const ox = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x);
      const oy = Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y);
      const oz = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z);
      if (ox > 0.01 && oz > 0.01 && oy > 0.01) {
        assert.ok(
          Math.abs(a.max.y - b.max.y) > eps &&
            Math.abs(a.min.x - b.min.x) > eps &&
            Math.abs(a.max.x - b.max.x) > eps &&
            Math.abs(a.min.z - b.min.z) > eps &&
            Math.abs(a.max.z - b.max.z) > eps,
          'Detected coplanar Z-fighting box pair in EastBankPerimeterFence',
        );
      }
    }
  }

  // 2. Both Brass & Stone Deepstambha waist mandala petals: non-black materials, strictly inside outer ring & in front of backing plate
  for (const [label, built, faceY, backPlateFrontZ, outerMaxRadius] of [
    ['BrassDeepstambha', buildDetailedBrassDeepstambha(mats, 5.2), 0.455, 0.411, 0.125],
    ['StoneDeepstambha', buildDetailedStoneDeepstambha(mats, 4.35), 0.48, 0.431, 0.133],
  ] as const) {
    built.group.updateMatrixWorld(true);
    let ringOrPetalVerts = 0;
    let blackMedallionVerts = 0;
    const v = new THREE.Vector3();
    built.group.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const pos = obj.geometry.getAttribute('position');
      if (!pos) return;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
        const dy = v.y - faceY;
        if (Math.abs(dy) > 0.14) continue;
        const absX = Math.abs(v.x);
        const absZ = Math.abs(v.z);
        const faceDist = Math.max(absX, absZ);
        const tangent = absX > absZ ? absZ : absX;
        if (tangent > 0.14 || faceDist < backPlateFrontZ - 0.006 || faceDist > backPlateFrontZ + 0.04) continue;
        const radialFromMedallionCenter = Math.hypot(dy, tangent);
        if (obj.material === mats.gateCapitalStoneMat && faceDist > backPlateFrontZ + 0.001) {
          blackMedallionVerts++;
        }
        if (
          obj.material !== mats.gateCapitalStoneMat &&
          obj.material !== mats.deepstambhaCarvedStoneMat &&
          faceDist > backPlateFrontZ + 0.001
        ) {
          ringOrPetalVerts++;
          assert.ok(
            radialFromMedallionCenter <= outerMaxRadius,
            `${label} medallion geometry poked past outer ring (${radialFromMedallionCenter.toFixed(4)}m > ${outerMaxRadius}m)`,
          );
        }
      }
    });
    assert.ok(ringOrPetalVerts >= 400, `Expected richly sculpted waist mandala petal & ring vertices on ${label}, got ${ringOrPetalVerts}`);
    assert.equal(blackMedallionVerts, 0, `Expected zero black stoneCarveMat mandala petals on ${label}, got ${blackMedallionVerts}`);
  }

  // 3. Courtyard axial runner border & brick carpet have strictly non-coplanar faces
  const courtyard = buildPashupatinathCourtyard(mats);
  courtyard.group.updateMatrixWorld(true);
  let borderMinX = Infinity;
  let borderMaxX = -Infinity;
  let borderMaxY = -Infinity;
  let borderMaxZ = -Infinity;
  let carpetMinX = Infinity;
  let carpetMaxX = -Infinity;
  let carpetMinY = Infinity;
  let carpetMaxY = -Infinity;
  let carpetMaxZ = -Infinity;
  const cv = new THREE.Vector3();
  courtyard.group.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const pos = o.geometry.getAttribute('position');
    if (!pos) return;
    for (let i = 0; i < pos.count; i++) {
      cv.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      if (cv.x < -55.9 || cv.x > -13.05 || cv.y < c.courtyardY - 0.005 || cv.y > c.courtyardY + 0.032) continue;
      if (o.material === mats.granitePlinthMat && Math.abs(Math.abs(cv.z) - 2.6) < 0.02) {
        borderMinX = Math.min(borderMinX, cv.x);
        borderMaxX = Math.max(borderMaxX, cv.x);
        borderMaxY = Math.max(borderMaxY, cv.y);
        borderMaxZ = Math.max(borderMaxZ, Math.abs(cv.z));
      }
      if (o.material === mats.dachiAppaBrickMat && Math.abs(Math.abs(cv.z) - 2.0) < 0.02) {
        carpetMinX = Math.min(carpetMinX, cv.x);
        carpetMaxX = Math.max(carpetMaxX, cv.x);
        carpetMinY = Math.min(carpetMinY, cv.y);
        carpetMaxY = Math.max(carpetMaxY, cv.y);
        carpetMaxZ = Math.max(carpetMaxZ, Math.abs(cv.z));
      }
    }
  });
  assert.ok(Number.isFinite(borderMaxY) && Number.isFinite(carpetMaxY), 'Expected axialBorder and axialCarpet vertices in courtyard');
  assert.ok(carpetMaxY > borderMaxY + 0.005 && carpetMinY > c.courtyardY + 0.005, 'Axial carpet top/bottom sit strictly above axial border without coplanar Z-fighting');
  assert.ok(carpetMinX > borderMinX + 0.1 && carpetMaxX < borderMaxX - 0.1, 'Axial carpet inset cleanly on X');
  assert.ok(carpetMaxZ < borderMaxZ - 0.2, 'Axial carpet inset cleanly on Z');
});
















