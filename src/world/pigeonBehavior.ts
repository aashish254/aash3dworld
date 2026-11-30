export const PIGEON_PROXIMITY_COO_RADIUS = 6.0;
export const PIGEON_FLUSH_RADIUS = 3.0;
export const PIGEON_CASCADE_RADIUS = 1.45;
export const PIGEON_CASCADE_MAX_PLAYER_DIST = 3.85;
export const PIGEON_SAFE_RETURN_DIST = 6.2;

export type PigeonState = 'pecking/idle' | 'frightened/flying';

export type PigeonLifecycleState =
  | 'feeding'
  | 'alert'
  | 'taking_off'
  | 'flying_away'
  | 'returning';

export type PigeonForageSubState = 'walk' | 'peck' | 'pause';

export type PigeonSpatialSoundEffect = 'coo' | 'wing-flap';

export interface PigeonSpatialCooTrigger {
  emitterId: string;
  effect: 'coo';
  x: number;
  y: number;
  z: number;
  pan: number;
  distanceGain: number;
  pitchScale: number;
  variant: number;
}

export interface PigeonSpatialWingFlapTrigger {
  emitterId: string;
  effect: 'wing-flap';
  x: number;
  y: number;
  z: number;
  pan: number;
  distanceGain: number;
}

export interface PigeonSpatialSoundCallbacks {
  onCoo?: (evt: PigeonSpatialCooTrigger) => void;
  onWingFlap?: (evt: PigeonSpatialWingFlapTrigger) => void;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function seededUnit(seed: number, salt: number): number {
  const s = Math.sin(seed * 12.9898 + salt * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * Spatial sound emitter attached to an individual pigeon model.
 * Loops randomized coo vocalizations when the player is nearby while in 'pecking/idle',
 * and triggers a 'wing-flap' sound effect the exact moment the pigeon enters 'frightened/flying'.
 */
export class PigeonSpatialSoundEmitter {
  public readonly id: string;
  public readonly worldPosition = { x: 0, y: 0, z: 0 };
  public cooLoopActive = false;
  public nextCooInSec: number;
  public cooPlayCount = 0;
  public wingFlapPlayCount = 0;
  public lastTriggeredEffect: PigeonSpatialSoundEffect | 'none' = 'none';
  public lastPigeonState: PigeonState = 'pecking/idle';
  private seed: number;

  constructor(id: string, seed = 0, x = 0, y = 0, z = 0) {
    this.id = id;
    this.seed = seed;
    this.worldPosition.x = x;
    this.worldPosition.y = y;
    this.worldPosition.z = z;
    this.nextCooInSec = 0.25 + seededUnit(seed, 91.7) * 1.45;
  }

  public update(params: {
    dt: number;
    elapsed: number;
    pigeonState: PigeonState;
    worldX: number;
    worldY: number;
    worldZ: number;
    distToPlayer: number;
    isNearby: boolean;
    isPlaying: boolean;
    pan: number;
    distanceGain: number;
    callbacks?: PigeonSpatialSoundCallbacks;
  }): { triggeredCoo: boolean; triggeredWingFlap: boolean } {
    this.worldPosition.x = params.worldX;
    this.worldPosition.y = params.worldY;
    this.worldPosition.z = params.worldZ;

    const prevState = this.lastPigeonState;
    const initiatedFlyAway =
      prevState === 'pecking/idle' && params.pigeonState === 'frightened/flying';
    this.lastPigeonState = params.pigeonState;

    if (initiatedFlyAway) {
      this.cooLoopActive = false;
      this.wingFlapPlayCount++;
      this.lastTriggeredEffect = 'wing-flap';
      if (params.isPlaying) {
        params.callbacks?.onWingFlap?.({
          emitterId: this.id,
          effect: 'wing-flap',
          x: params.worldX,
          y: params.worldY,
          z: params.worldZ,
          pan: params.pan,
          distanceGain: params.distanceGain,
        });
      }
      return { triggeredCoo: false, triggeredWingFlap: params.isPlaying };
    }

    if (params.pigeonState === 'pecking/idle' && params.isPlaying && params.isNearby) {
      if (!this.cooLoopActive) {
        // Player just came nearby: prompt responsive random first coo within ~0.15-1.1s
        const cap = 0.15 + seededUnit(params.elapsed + this.seed, 93.1) * 0.95;
        this.nextCooInSec = Math.min(this.nextCooInSec, cap);
      }
      this.cooLoopActive = true;
      this.nextCooInSec -= params.dt;

      if (this.nextCooInSec <= 0) {
        this.cooPlayCount++;
        this.lastTriggeredEffect = 'coo';
        const r1 = seededUnit(params.elapsed * 3.17 + this.cooPlayCount * 17.3, this.seed + 5.7);
        const r2 = seededUnit(params.elapsed * 5.41 + this.cooPlayCount * 29.1, this.seed + 11.3);
        const r3 = seededUnit(params.elapsed * 7.13 + this.cooPlayCount * 43.7, this.seed + 19.9);
        this.nextCooInSec = 1.65 + r1 * 2.55;
        const pitchScale = 0.88 + r2 * 0.24;
        const variant = Math.floor(r3 * 3) % 3;

        params.callbacks?.onCoo?.({
          emitterId: this.id,
          effect: 'coo',
          x: params.worldX,
          y: params.worldY,
          z: params.worldZ,
          pan: params.pan,
          distanceGain: params.distanceGain,
          pitchScale,
          variant,
        });
        return { triggeredCoo: true, triggeredWingFlap: false };
      }
    } else {
      this.cooLoopActive = false;
    }

    return { triggeredCoo: false, triggeredWingFlap: false };
  }
}

export interface PigeonBehaviorState {
  homeX: number;
  homeY: number;
  homeZ: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  phase: number;

  pigeonState: PigeonState;
  state: PigeonLifecycleState;
  subState: PigeonForageSubState;
  subTimer: number;
  subDuration: number;

  seedTargetX: number;
  seedTargetZ: number;
  walkSpeed: number;
  stridePhase: number;
  peckCount: number;
  peckRate: number;

  stateTimer: number;
  flightDuration: number;
  takeoffStartX: number;
  takeoffStartY: number;
  takeoffStartZ: number;
  takeoffTargetX: number;
  takeoffTargetY: number;
  takeoffTargetZ: number;
  takeoffDuration: number;
  takeoffProgress: number;

  escapeDirX: number;
  escapeDirZ: number;
  escapeOrbitRadius: number;
  escapeOrbitAngle: number;
  escapeHeight: number;
  escapeAngularSpeed: number;
  returnStartX: number;
  returnStartY: number;
  returnStartZ: number;
  returnDuration: number;

  wingSpread: number; // 0 = folded against flanks, 1 = full flight wingspan
  wingFlapAngle: number;
  bodyPitch: number;
  bodyRoll: number;
  headPitch: number;
  headYaw: number;
  headBobZ: number;
  tailPitch: number;
  leftLegSwing: number;
  rightLegSwing: number;
  legsTucked: number; // 0 = planted on ground, 1 = tucked in flight

  cooCooldown: number;
  cascadeDelay: number;
}

export interface PigeonStepInput {
  dt: number;
  elapsed: number;
  playerX?: number;
  playerY?: number;
  playerZ?: number;
  playerForwardX?: number;
  playerForwardZ?: number;
  isPlaying?: boolean;
  maxVerticalFlushDiff?: number;
}

export interface PigeonStepResult {
  pigeonState: PigeonState;
  isNearby: boolean;
  triggeredCoo: boolean;
  triggeredFlyAway: boolean;
  pan: number;
  distanceGain: number;
  distToPlayer: number;
}

export function normalizeAngleDiff(target: number, current: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export function computeStereoPanAndGain(
  playerX: number,
  playerZ: number,
  forwardX: number,
  forwardZ: number,
  targetX: number,
  targetZ: number,
  maxRange = 12,
): { pan: number; distanceGain: number } {
  const dx = targetX - playerX;
  const dz = targetZ - playerZ;
  const dist = Math.hypot(dx, dz);
  if (dist < 1e-4) {
    return { pan: 0, distanceGain: 1 };
  }
  const fLen = Math.hypot(forwardX, forwardZ) || 1;
  const fx = forwardX / fLen;
  const fz = forwardZ / fLen;
  // Right-hand perpendicular vector in XZ (+X right when facing -Z: (-fz, fx))
  const rx = -fz;
  const rz = fx;
  const pan = Math.max(-1, Math.min(1, (dx * rx + dz * rz) / dist));
  const distanceGain = Math.max(0.15, Math.min(1, 1 - dist / maxRange));
  return { pan, distanceGain };
}

function pickNextSeedTarget(
  homeX: number,
  homeZ: number,
  seedCounter: number,
): { x: number; z: number } {
  const angle = seededUnit(seedCounter, 1.37) * Math.PI * 2;
  const radius = 0.08 + seededUnit(seedCounter, 4.91) * 0.26;
  return {
    x: homeX + Math.cos(angle) * radius,
    z: homeZ + Math.sin(angle) * radius,
  };
}

export function createPigeonBehaviorState(
  homeX: number,
  homeY: number,
  homeZ: number,
  phase: number,
  initialYaw?: number,
): PigeonBehaviorState {
  const firstSeed = pickNextSeedTarget(homeX, homeZ, phase * 17 + 1);
  const dx = firstSeed.x - homeX;
  const dz = firstSeed.z - homeZ;
  const yaw = initialYaw ?? (Math.hypot(dx, dz) > 0.01 ? Math.atan2(dx, dz) : phase);

  // Stagger initial sub-states so flock looks natural on Frame 0 (mix of pecking & walking)
  const initialModeRoll = seededUnit(phase, 9.1);
  const subState: PigeonForageSubState =
    initialModeRoll < 0.55 ? 'peck' : initialModeRoll < 0.85 ? 'walk' : 'pause';

  const startX = homeX + (seededUnit(phase, 2.1) - 0.5) * 0.14;
  const startZ = homeZ + (seededUnit(phase, 3.3) - 0.5) * 0.14;

  return {
    homeX,
    homeY,
    homeZ,
    x: startX,
    y: homeY,
    z: startZ,
    yaw,
    phase,

    pigeonState: 'pecking/idle',
    state: 'feeding',
    subState,
    subTimer: seededUnit(phase, 6.2) * 0.6,
    subDuration:
      subState === 'walk'
        ? 0.9 + seededUnit(phase, 7.1) * 0.9
        : 1.0 + seededUnit(phase, 8.2) * 1.0,

    seedTargetX: firstSeed.x,
    seedTargetZ: firstSeed.z,
    walkSpeed: 0.36 + seededUnit(phase, 10.4) * 0.14,
    stridePhase: phase * 3.1,
    peckCount: 2 + Math.floor(seededUnit(phase, 11.3) * 3),
    peckRate: 6.4 + seededUnit(phase, 12.6) * 2.2,

    stateTimer: 0,
    flightDuration: 6.0 + seededUnit(phase, 13.7) * 3.2,
    takeoffStartX: startX,
    takeoffStartY: homeY,
    takeoffStartZ: startZ,
    takeoffTargetX: startX,
    takeoffTargetY: homeY + 3.4,
    takeoffTargetZ: startZ,
    takeoffDuration: 0.62,
    takeoffProgress: 0,

    escapeDirX: Math.cos(phase),
    escapeDirZ: Math.sin(phase),
    escapeOrbitRadius: 8.5 + seededUnit(phase, 14.2) * 5.0,
    escapeOrbitAngle: phase,
    escapeHeight: 6.2 + seededUnit(phase, 15.8) * 3.8,
    escapeAngularSpeed:
      (seededUnit(phase, 16.4) > 0.5 ? 1 : -1) * (0.48 + seededUnit(phase, 17.1) * 0.16),
    returnStartX: homeX,
    returnStartY: homeY,
    returnStartZ: homeZ,
    returnDuration: 2.2,

    wingSpread: 0,
    wingFlapAngle: 0,
    bodyPitch: 0,
    bodyRoll: 0,
    headPitch: 0,
    headYaw: 0,
    headBobZ: 0,
    tailPitch: -0.1,
    leftLegSwing: 0,
    rightLegSwing: 0,
    legsTucked: 0,

    cooCooldown: 0.6 + seededUnit(phase, 18.2) * 2.5,
    cascadeDelay: -1,
  };
}

export function triggerPigeonTakeoff(
  st: PigeonBehaviorState,
  playerX?: number,
  playerZ?: number,
): void {
  if (st.state === 'taking_off' || st.state === 'flying_away') return;

  let awayX = st.x - (playerX ?? st.homeX);
  let awayZ = st.z - (playerZ ?? st.homeZ);
  const len = Math.hypot(awayX, awayZ);
  if (len < 0.05) {
    awayX = Math.cos(st.phase * 1.9);
    awayZ = Math.sin(st.phase * 1.9);
  } else {
    awayX /= len;
    awayZ /= len;
  }
  // Slight individualized scatter angle per pigeon so flock fans out cleanly
  const scatter = (seededUnit(st.phase + st.stateTimer, 21.7) - 0.5) * 0.95;
  const cosS = Math.cos(scatter);
  const sinS = Math.sin(scatter);
  st.escapeDirX = awayX * cosS - awayZ * sinS;
  st.escapeDirZ = awayX * sinS + awayZ * cosS;
  st.yaw = Math.atan2(st.escapeDirX, st.escapeDirZ);
  st.escapeOrbitAngle = Math.atan2(st.escapeDirZ, st.escapeDirX);

  // Set explicit lerp start & target points for the take-off flight path
  st.takeoffStartX = st.x;
  st.takeoffStartY = st.y;
  st.takeoffStartZ = st.z;
  const takeoffHorizSpan = 3.2 + seededUnit(st.phase, 25.1) * 1.1;
  const takeoffClimbSpan = 3.1 + seededUnit(st.phase, 27.7) * 0.85;
  st.takeoffTargetX = st.x + st.escapeDirX * takeoffHorizSpan;
  st.takeoffTargetZ = st.z + st.escapeDirZ * takeoffHorizSpan;
  st.takeoffTargetY = st.y + takeoffClimbSpan;
  st.takeoffDuration = 0.62;
  st.takeoffProgress = 0;

  st.pigeonState = 'frightened/flying';
  st.state = 'taking_off';
  st.stateTimer = 0;
  st.cascadeDelay = -1;
}

export function stepPigeonBehavior(
  st: PigeonBehaviorState,
  input: PigeonStepInput,
): PigeonStepResult {
  const dt = Math.max(0.001, Math.min(0.06, input.dt));
  const elapsed = input.elapsed;
  const hasPlayer =
    input.isPlaying !== false &&
    typeof input.playerX === 'number' &&
    typeof input.playerZ === 'number';
  const px = input.playerX ?? 0;
  const py = input.playerY ?? st.homeY;
  const pz = input.playerZ ?? 0;
  const maxVertDiff = input.maxVerticalFlushDiff ?? 2.6;

  const horizDist = hasPlayer ? Math.hypot(st.x - px, st.z - pz) : Infinity;
  const homeHorizDist = hasPlayer ? Math.hypot(st.homeX - px, st.homeZ - pz) : Infinity;
  const vertDist = hasPlayer && typeof input.playerY === 'number' ? Math.abs(st.y - py) : 0;
  const distToPlayer =
    hasPlayer && typeof input.playerY === 'number'
      ? Math.hypot(st.x - px, st.y - py, st.z - pz)
      : horizDist;

  st.cooCooldown = Math.max(0, st.cooCooldown - dt);

  let triggeredCoo = false;
  let triggeredFlyAway = false;

  const panGain = hasPlayer
    ? computeStereoPanAndGain(
        px,
        pz,
        input.playerForwardX ?? 0,
        input.playerForwardZ ?? -1,
        st.x,
        st.z,
      )
    : { pan: 0, distanceGain: 0.7 };

  const isNearby =
    hasPlayer && distToPlayer <= PIGEON_PROXIMITY_COO_RADIUS && vertDist <= maxVertDiff + 1.5;

  if (st.pigeonState === 'pecking/idle') {
    // Check cascade delay if an adjacent flockmate startled
    if (st.cascadeDelay >= 0) {
      st.cascadeDelay -= dt;
      if (st.cascadeDelay <= 0) {
        triggerPigeonTakeoff(st, px, pz);
        triggeredFlyAway = true;
      }
    }

    // Transition from 'pecking/idle' to 'frightened/flying' when player proximity <= 3.0 meters
    if (
      st.pigeonState === 'pecking/idle' &&
      hasPlayer &&
      distToPlayer <= PIGEON_FLUSH_RADIUS &&
      vertDist <= maxVertDiff
    ) {
      triggerPigeonTakeoff(st, px, pz);
      triggeredFlyAway = true;
    }
  }

  if (st.pigeonState === 'pecking/idle') {
    if (isNearby) {
      st.state = 'alert';
      if (st.cooCooldown <= 0) {
        triggeredCoo = true;
        st.cooCooldown = 2.4 + seededUnit(elapsed + st.phase, 33.1) * 2.4;
      }
    } else {
      st.state = 'feeding';
    }

    // Smoothly keep wings/legs grounded & folded while pecking/idle
    st.wingSpread = Math.max(0, st.wingSpread - dt * 4.5);
    st.wingFlapAngle *= Math.exp(-10 * dt);
    st.legsTucked = Math.max(0, st.legsTucked - dt * 5.0);
    st.bodyRoll *= Math.exp(-8 * dt);
    st.y = st.homeY;

    st.subTimer += dt;
    if (st.subState === 'walk') {
      const dx = st.seedTargetX - st.x;
      const dz = st.seedTargetZ - st.z;
      const distToSeed = Math.hypot(dx, dz);

      if (distToSeed < 0.035 || st.subTimer >= st.subDuration) {
        st.subState = 'peck';
        st.subTimer = 0;
        st.subDuration = 0.85 + seededUnit(elapsed + st.phase, 41.2) * 0.9;
        st.peckCount = 2 + Math.floor(seededUnit(elapsed + st.phase, 42.7) * 3);
      } else {
        const targetYaw = Math.atan2(dx, dz);
        const yawDiff = normalizeAngleDiff(targetYaw, st.yaw);
        st.yaw += yawDiff * Math.min(1, dt * 8.5);

        const alignFactor = Math.max(0.25, Math.cos(Math.min(Math.PI * 0.5, Math.abs(yawDiff))));
        const stepDist = Math.min(distToSeed, st.walkSpeed * alignFactor * dt);
        st.x += Math.sin(st.yaw) * stepDist;
        st.z += Math.cos(st.yaw) * stepDist;

        st.stridePhase += dt * 11.5 * alignFactor;
        const stepWave = Math.sin(st.stridePhase);
        st.leftLegSwing = stepWave * 0.42;
        st.rightLegSwing = -stepWave * 0.42;
        const bobWave = Math.sin(st.stridePhase);
        st.headBobZ = bobWave * 0.016;
        st.headPitch = 0.08 + Math.max(0, -bobWave) * 0.16;
        st.headYaw = Math.sin(elapsed * 2.2 + st.phase) * 0.12;
        st.bodyPitch = -0.02 + Math.abs(stepWave) * 0.03;
        st.tailPitch = -0.1 + Math.sin(st.stridePhase * 2) * 0.04;
      }
    } else if (st.subState === 'peck') {
      st.leftLegSwing *= Math.exp(-12 * dt);
      st.rightLegSwing *= Math.exp(-12 * dt);
      st.headBobZ *= Math.exp(-10 * dt);

      if (st.state === 'alert' && hasPlayer && Math.sin(elapsed * 1.4 + st.phase) > 0.35) {
        const lookYaw = normalizeAngleDiff(Math.atan2(px - st.x, pz - st.z), st.yaw);
        st.headPitch = -0.14;
        st.headYaw = Math.max(-0.85, Math.min(0.85, lookYaw));
        st.bodyPitch = -0.08;
        st.tailPitch = -0.06;
      } else {
        const rawWave = Math.sin(st.subTimer * st.peckRate + st.phase);
        const peckAmt = rawWave > 0.15 ? Math.pow((rawWave - 0.15) / 0.85, 1.35) : 0;
        st.bodyPitch = peckAmt * 0.28;
        st.headPitch = peckAmt * 0.96;
        st.headYaw = Math.sin(elapsed * 2.4 + st.phase) * 0.18 * (1 - peckAmt);
        st.tailPitch = -0.10 - peckAmt * 0.18;
      }

      if (st.subTimer >= st.subDuration) {
        const nextPause = seededUnit(elapsed * 10 + st.phase, 51.3) < 0.38;
        st.subState = nextPause ? 'pause' : 'walk';
        st.subTimer = 0;
        if (st.subState === 'walk') {
          const next = pickNextSeedTarget(st.homeX, st.homeZ, elapsed * 13 + st.phase * 19);
          st.seedTargetX = next.x;
          st.seedTargetZ = next.z;
          st.subDuration = 0.85 + seededUnit(elapsed + st.phase, 53.9) * 1.1;
        } else {
          st.subDuration = 0.55 + seededUnit(elapsed + st.phase, 55.4) * 0.85;
        }
      }
    } else {
      st.leftLegSwing *= Math.exp(-12 * dt);
      st.rightLegSwing *= Math.exp(-12 * dt);
      st.headBobZ *= Math.exp(-10 * dt);
      st.bodyPitch = -0.06;

      if (st.state === 'alert' && hasPlayer) {
        const lookYaw = normalizeAngleDiff(Math.atan2(px - st.x, pz - st.z), st.yaw);
        st.headYaw = Math.max(-0.95, Math.min(0.95, lookYaw));
        st.headPitch = -0.12 + Math.sin(elapsed * 3.1 + st.phase) * 0.08;
      } else {
        st.headYaw =
          Math.sin(elapsed * 2.6 + st.phase) * 0.45 + Math.sin(elapsed * 5.7 + st.phase) * 0.14;
        st.headPitch = -0.05 + Math.max(0, Math.sin(elapsed * 3.2 + st.phase)) * 0.12;
      }
      st.tailPitch = -0.08;

      if (st.subTimer >= st.subDuration) {
        const next = pickNextSeedTarget(st.homeX, st.homeZ, elapsed * 17 + st.phase * 23);
        st.seedTargetX = next.x;
        st.seedTargetZ = next.z;
        st.subState = 'walk';
        st.subTimer = 0;
        st.subDuration = 0.9 + seededUnit(elapsed + st.phase, 61.1) * 1.1;
      }
    }
  } else if (st.state === 'taking_off') {
    st.pigeonState = 'frightened/flying';
    st.stateTimer += dt;
    const u = Math.min(1, st.stateTimer / st.takeoffDuration);
    st.takeoffProgress = u;

    // Lerp flight path from takeoffStart -> takeoffTarget with natural pigeon climb-out easing
    const horizEase = lerp(u * u, u, 0.4);
    const vertEase = 1 - Math.pow(1 - u, 1.45);
    st.x = lerp(st.takeoffStartX, st.takeoffTargetX, horizEase);
    st.z = lerp(st.takeoffStartZ, st.takeoffTargetZ, horizEase);
    st.y = lerp(st.takeoffStartY, st.takeoffTargetY, vertEase);

    // Lerp wings open & legs tucked back for flight
    st.wingSpread = lerp(0, 1, Math.min(1, u * 3.0));
    st.legsTucked = lerp(0, 1, Math.min(1, u * 2.2));
    st.leftLegSwing = -st.legsTucked * 1.05;
    st.rightLegSwing = -st.legsTucked * 1.05;
    st.headBobZ = 0;

    st.yaw = Math.atan2(st.escapeDirX, st.escapeDirZ);
    st.bodyPitch = lerp(-0.48, -0.34, u);
    st.bodyRoll = 0;
    st.headPitch = 0.24;
    st.headYaw = 0;
    st.tailPitch = 0.28;
    st.wingFlapAngle = Math.sin(st.stateTimer * 26.0 + st.phase) * 0.88;

    if (u >= 1) {
      st.state = 'flying_away';
      st.stateTimer = 0;
      const offsetFromHomeX = st.x - st.homeX;
      const offsetFromHomeZ = st.z - st.homeZ;
      st.escapeOrbitAngle = Math.atan2(offsetFromHomeZ, offsetFromHomeX);
    }
  } else if (st.state === 'flying_away') {
    st.pigeonState = 'frightened/flying';
    st.stateTimer += dt;
    st.wingSpread = 1;
    st.legsTucked = 1;
    st.leftLegSwing = -1.05;
    st.rightLegSwing = -1.05;
    st.headBobZ = 0;

    // Fly along safe circular orbit aloft away from the player
    st.escapeOrbitAngle += st.escapeAngularSpeed * dt;
    const targetX = st.homeX + Math.cos(st.escapeOrbitAngle) * st.escapeOrbitRadius;
    const targetZ = st.homeZ + Math.sin(st.escapeOrbitAngle) * st.escapeOrbitRadius;
    const targetY = st.homeY + st.escapeHeight + Math.sin(elapsed * 1.4 + st.phase) * 0.65;

    const blend = 1 - Math.exp(-3.2 * dt);
    const prevX = st.x;
    const prevZ = st.z;
    const prevY = st.y;
    st.x = lerp(st.x, targetX, blend);
    st.z = lerp(st.z, targetZ, blend);
    st.y = lerp(st.y, targetY, blend);

    const vx = (st.x - prevX) / dt;
    const vz = (st.z - prevZ) / dt;
    const vy = (st.y - prevY) / dt;
    const spd = Math.hypot(vx, vz);
    if (spd > 0.1) {
      const targetYaw = Math.atan2(vx, vz);
      st.yaw += normalizeAngleDiff(targetYaw, st.yaw) * Math.min(1, dt * 8);
    }

    const glideCycle = Math.sin(elapsed * 1.35 + st.phase);
    const flapStrength = glideCycle > 0.55 ? 0.15 : 0.72;
    st.wingFlapAngle =
      Math.sin(elapsed * 16.5 + st.phase) * flapStrength + (glideCycle > 0.55 ? 0.12 : 0);
    st.bodyPitch = Math.max(-0.35, Math.min(0.25, -vy * 0.08));
    st.bodyRoll = -Math.sign(st.escapeAngularSpeed) * 0.24;
    st.headPitch = -st.bodyPitch * 0.5;
    st.headYaw = 0;
    st.tailPitch = 0.08 + st.wingFlapAngle * 0.12;

    const playerClear = !hasPlayer || homeHorizDist >= PIGEON_SAFE_RETURN_DIST;
    if (st.stateTimer >= st.flightDuration && playerClear) {
      st.state = 'returning';
      st.stateTimer = 0;
      st.returnStartX = st.x;
      st.returnStartY = st.y;
      st.returnStartZ = st.z;
      const landSpot = pickNextSeedTarget(st.homeX, st.homeZ, elapsed * 5 + st.phase);
      st.seedTargetX = landSpot.x;
      st.seedTargetZ = landSpot.z;
      st.returnDuration = 2.1 + seededUnit(st.phase, 71.2) * 0.7;
    }
  } else {
    // 'returning': descending glide arc back to feeding spot
    st.pigeonState = 'frightened/flying';
    st.stateTimer += dt;
    const u = Math.min(1, st.stateTimer / st.returnDuration);
    const ease = u * u * (3 - 2 * u);

    const prevX = st.x;
    const prevZ = st.z;
    st.x = lerp(st.returnStartX, st.seedTargetX, ease);
    st.z = lerp(st.returnStartZ, st.seedTargetZ, ease);
    const arcLift = Math.sin(u * Math.PI) * 0.85 * (1 - u);
    st.y = lerp(st.returnStartY, st.homeY, Math.pow(u, 0.78)) + arcLift;

    const dx = st.x - prevX;
    const dz = st.z - prevZ;
    if (Math.hypot(dx, dz) > 0.002) {
      st.yaw += normalizeAngleDiff(Math.atan2(dx, dz), st.yaw) * Math.min(1, dt * 8);
    }

    if (u > 0.72) {
      const foldU = (u - 0.72) / 0.28;
      st.wingSpread = Math.max(0, 1 - foldU);
      st.wingFlapAngle = Math.sin(elapsed * 18 + st.phase) * 0.45 * (1 - foldU);
      st.legsTucked = Math.max(0, 1 - foldU * 1.4);
      st.bodyPitch = -0.32 * (1 - foldU);
      st.tailPitch = 0.34 * (1 - foldU) - 0.1 * foldU;
    } else {
      st.wingSpread = 1;
      st.wingFlapAngle = Math.sin(elapsed * 14.5 + st.phase) * (u > 0.45 ? 0.55 : 0.22);
      st.legsTucked = u > 0.55 ? 1 - (u - 0.55) / 0.45 : 1;
      st.bodyPitch = u > 0.45 ? -0.25 : 0.12;
      st.tailPitch = 0.22;
    }
    st.leftLegSwing = -st.legsTucked * 0.85;
    st.rightLegSwing = -st.legsTucked * 0.85;
    st.bodyRoll *= Math.exp(-5 * dt);

    if (hasPlayer && distToPlayer <= PIGEON_FLUSH_RADIUS && vertDist <= maxVertDiff) {
      triggerPigeonTakeoff(st, px, pz);
      triggeredFlyAway = true;
    } else if (u >= 1) {
      st.x = st.seedTargetX;
      st.y = st.homeY;
      st.z = st.seedTargetZ;
      st.pigeonState = 'pecking/idle';
      st.state = 'feeding';
      st.subState = 'peck';
      st.subTimer = 0;
      st.subDuration = 1.0 + seededUnit(elapsed + st.phase, 77.3) * 0.8;
      st.wingSpread = 0;
      st.wingFlapAngle = 0;
      st.legsTucked = 0;
      st.leftLegSwing = 0;
      st.rightLegSwing = 0;
      st.bodyPitch = 0;
      st.bodyRoll = 0;
      st.tailPitch = -0.1;
    }
  }

  return {
    pigeonState: st.pigeonState,
    isNearby,
    triggeredCoo,
    triggeredFlyAway,
    pan: panGain.pan,
    distanceGain: panGain.distanceGain,
    distToPlayer,
  };
}
