import {
  type FootstepSurfaceKind,
  type ForestBirdSpatialAudioState,
  type LumbiniAmbiencePreset,
  type LumbiniCricketSpatialState,
  type LumbiniSpatialAudioState,
  type SpatialAmbienceMix,
  type SpatialEmitterPanGain,
  type WeatherKind,
  LANDMARK_APPROACH_CUE_SPECS,
  computeDawnMorningBirdFactor,
  computeForestBirdSpatialAudioState,
  computeLandmarkApproachCuePanAndGain,
  computeLumbiniAudioProfile,
  computeLumbiniCricketSpatialState,
  computeLumbiniSpatialAudioState,
} from './worldLogic';
import type {
  PigeonSpatialCooTrigger,
  PigeonSpatialWingFlapTrigger,
} from './pigeonBehavior';
import type {
  BirdNestSoundEvent,
  MonkeySoundEvent,
  TreeSoundEvent,
} from './pashupatinathNatureCraft';

export interface SpatialListenerPose {
  x: number;
  y: number;
  z: number;
  forwardX: number;
  forwardY: number;
  forwardZ: number;
}

export interface LumbiniSpatialStatus {
  inZone: boolean;
  activeEmitterCount: number;
  nearestBirdEmitterId: string | null;
  nearestRustleEmitterId: string | null;
  lastBirdEmitterId: string | null;
  lastRustleEmitterId: string | null;
  birdEventCount: number;
  rustleEventCount: number;
}

export interface LandmarkApproachCueStatus {
  lastLandmarkId: string | null;
  lastMotifName: string | null;
  lastPan: number;
  cueCount: number;
}

export interface ForestBirdSpatialStatus {
  inForest: boolean;
  activeEmitterCount: number;
  nearestEmitterId: string | null;
  lastEmitterId: string | null;
  eventCount: number;
}

export interface LumbiniCricketSpatialStatus {
  inZone: boolean;
  cricketActivity: number;
  activeEmitterCount: number;
  nearestEmitterId: string | null;
  lastEmitterId: string | null;
  eventCount: number;
}

export interface AmbientBirdChirpStatus {
  isDawnOrMorning: boolean;
  dawnMorningFactor: number;
  chirpCount: number;
  lastChirpHour: number | null;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private lastStepTime = 0;

  // Continuous Himalayan wind, foliage rustle, prayer-flag flutter, stream murmur, bird bus & ambient nature pad graph
  private windStarted = false;
  private windNoiseSrc: AudioBufferSourceNode | null = null;
  private windGain: GainNode | null = null;
  private windHowlGain: GainNode | null = null;
  private windFilterLow: BiquadFilterNode | null = null;
  private windFilterHowl: BiquadFilterNode | null = null;
  private windLfo: OscillatorNode | null = null;
  private rustleFilter1: BiquadFilterNode | null = null;
  private rustleFilter2: BiquadFilterNode | null = null;
  private rustleGain: GainNode | null = null;
  private rustleLfo: OscillatorNode | null = null;
  private flagFlutterFilter: BiquadFilterNode | null = null;
  private flagFlutterGain: GainNode | null = null;
  private flagFlutterLfo: OscillatorNode | null = null;
  private streamGain: GainNode | null = null;
  private birdBusGain: GainNode | null = null;
  private lumbiniBirdBus: GainNode | null = null;
  private lumbiniRustleBus: GainNode | null = null;
  private forestBirdBus: GainNode | null = null;
  private lumbiniCricketBus: GainNode | null = null;
  private leafRustleBuffer: AudioBuffer | null = null;

  // Ambient birdsong, temple wind-chimes & singing bowl scheduling
  private nextBirdAtSec = 0;
  private nextChimeAtSec = 0;
  private nextBowlAtSec = 0;
  private nextLumbiniBirdAtSec = 0;
  private nextLumbiniRustleAtSec = 0;
  private nextForestBirdAtSec = 0;
  private ambientBirdChirpCount = 0;
  private lastAmbientChirpHour: number | null = null;
  private lastDawnMorningFactor = 0;
  private nextLumbiniCricketAtSec = 0;
  private currentZone: SpatialAmbienceMix['activeZone'] = 'open-valley';
  private lumbiniSpatialState: LumbiniSpatialAudioState | null = null;
  private forestBirdState: ForestBirdSpatialAudioState | null = null;
  private lumbiniCricketState: LumbiniCricketSpatialState | null = null;
  private lastLumbiniBirdEmitterId: string | null = null;
  private lastLumbiniRustleEmitterId: string | null = null;
  private lastForestBirdEmitterId: string | null = null;
  private lastLumbiniCricketEmitterId: string | null = null;
  private lumbiniBirdEventCount = 0;
  private lumbiniRustleEventCount = 0;
  private forestBirdEventCount = 0;
  private lumbiniCricketEventCount = 0;
  private pendingLeafBurstEmitter: { id: string; x: number; y: number; z: number } | null = null;
  private lastApproachCueLandmarkId: string | null = null;
  private lastApproachCueMotifName: string | null = null;
  private lastApproachCuePan = 0;
  private approachCueCount = 0;
  private lastPigeonCooAtMs = 0;
  private lastPigeonFlyAwayAtMs = 0;
  private lastPigeonSpatialFlapAtMs = 0;
  private spatialFlapBurstVoices = 0;
  private pigeonSpatialCooAtMs = new Map<string, number>();
  private pigeonSpatialWingFlapAtMs = new Map<string, number>();
  private pigeonSpatialCooCount = 0;
  private pigeonSpatialWingFlapCount = 0;
  private lastPigeonCooEmitterId: string | null = null;
  private lastPigeonWingFlapEmitterId: string | null = null;
  private monkeySfxAtMs = new Map<string, number>();
  private monkeySfxCount = 0;
  private lastMonkeySfxKind: MonkeySoundEvent['kind'] | null = null;
  private birdNestSfxAtMs = new Map<string, number>();
  private birdNestSfxCount = 0;
  private lastBirdNestSfxKind: BirdNestSoundEvent['kind'] | null = null;
  private lastBirdNestId: string | null = null;
  private treeSfxAtMs = new Map<string, number>();
  private treeSfxCount = 0;
  private lastTreeSfxKind: TreeSoundEvent['kind'] | null = null;
  private lastTreeId: string | null = null;

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (next) {
      const ctx = this.ensureContext();
      if (ctx) {
        this.ensureWindGraph(ctx);
        this.nextBirdAtSec = ctx.currentTime + 0.35;
        this.nextChimeAtSec = ctx.currentTime + 0.55;
        this.nextBowlAtSec = ctx.currentTime + 1.4;
        this.nextLumbiniBirdAtSec = ctx.currentTime + 0.25;
        this.nextLumbiniRustleAtSec = ctx.currentTime + 0.45;
        this.nextForestBirdAtSec = ctx.currentTime + 0.3;
        this.nextLumbiniCricketAtSec = ctx.currentTime + 0.4;
      }
      this.playTone(528, 0.14, 'sine', 0.07);
    } else if (this.ctx) {
      this.pendingLeafBurstEmitter = null;
      const t = this.ctx.currentTime;
      for (const gNode of [
        this.windGain,
        this.windHowlGain,
        this.rustleGain,
        this.flagFlutterGain,
        this.streamGain,
        this.birdBusGain,
        this.lumbiniBirdBus,
        this.lumbiniRustleBus,
        this.forestBirdBus,
        this.lumbiniCricketBus,
      ]) {
        if (gNode) {
          gNode.gain.cancelScheduledValues(t);
          gNode.gain.setTargetAtTime(0.0, t, 0.15);
        }
      }
    }
  }

  public toggle(): boolean {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private createPinkNoiseBuffer(ctx: AudioContext, seconds = 3): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const len = Math.floor(sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.153852;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
      b6 = white * 0.115926;
    }
    const fadeSamples = Math.min(2048, Math.floor(len * 0.05));
    for (let i = 0; i < fadeSamples; i++) {
      const w = i / fadeSamples;
      data[i] = data[i] * w + data[len - fadeSamples + i] * (1 - w);
    }
    return buf;
  }

  private createWhiteNoiseBuffer(ctx: AudioContext, seconds = 0.3): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const len = Math.max(128, Math.floor(sampleRate * seconds));
    const buf = ctx.createBuffer(1, len, sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  private ensureWindGraph(ctx: AudioContext): void {
    if (this.windStarted) return;
    this.windStarted = true;

    const src = ctx.createBufferSource();
    src.buffer = this.createPinkNoiseBuffer(ctx, 3.2);
    src.loop = true;

    const lowFilter = ctx.createBiquadFilter();
    lowFilter.type = 'lowpass';
    lowFilter.frequency.value = 420;
    lowFilter.Q.value = 0.7;

    const howlFilter = ctx.createBiquadFilter();
    howlFilter.type = 'bandpass';
    howlFilter.frequency.value = 310;
    howlFilter.Q.value = 1.35;

    const windGain = ctx.createGain();
    windGain.gain.value = 0;

    const howlGain = ctx.createGain();
    howlGain.gain.value = 0;

    const streamFilter = ctx.createBiquadFilter();
    streamFilter.type = 'bandpass';
    streamFilter.frequency.value = 920;
    streamFilter.Q.value = 1.15;

    const streamGain = ctx.createGain();
    streamGain.gain.value = 0;

    // Dual-band wind-rustling leaves modulated by breeze gust LFO
    const rustleFilter1 = ctx.createBiquadFilter();
    rustleFilter1.type = 'bandpass';
    rustleFilter1.frequency.value = 1650;
    rustleFilter1.Q.value = 1.65;

    const rustleFilter2 = ctx.createBiquadFilter();
    rustleFilter2.type = 'bandpass';
    rustleFilter2.frequency.value = 3050;
    rustleFilter2.Q.value = 2.05;

    const rustleSwellGain = ctx.createGain();
    rustleSwellGain.gain.value = 0.72;

    const rustleGain = ctx.createGain();
    rustleGain.gain.value = 0;

    const rustleLfo = ctx.createOscillator();
    rustleLfo.type = 'sine';
    rustleLfo.frequency.value = 0.29;

    const rustleFreqDepth = ctx.createGain();
    rustleFreqDepth.gain.value = 380;
    rustleLfo.connect(rustleFreqDepth);
    rustleFreqDepth.connect(rustleFilter1.frequency);
    rustleFreqDepth.connect(rustleFilter2.frequency);

    const rustleAmpDepth = ctx.createGain();
    rustleAmpDepth.gain.value = 0.26;
    rustleLfo.connect(rustleAmpDepth);
    rustleAmpDepth.connect(rustleSwellGain.gain);

    // Gentle fabric flutter chain for waving prayer flags in breeze
    const flagFlutterFilter = ctx.createBiquadFilter();
    flagFlutterFilter.type = 'bandpass';
    flagFlutterFilter.frequency.value = 780;
    flagFlutterFilter.Q.value = 0.95;

    const flagFlutterSwellGain = ctx.createGain();
    flagFlutterSwellGain.gain.value = 0.68;

    const flagFlutterGain = ctx.createGain();
    flagFlutterGain.gain.value = 0;

    const flagFlutterLfo = ctx.createOscillator();
    flagFlutterLfo.type = 'sine';
    flagFlutterLfo.frequency.value = 0.64;

    const flagFlutterFreqDepth = ctx.createGain();
    flagFlutterFreqDepth.gain.value = 180;
    flagFlutterLfo.connect(flagFlutterFreqDepth);
    flagFlutterFreqDepth.connect(flagFlutterFilter.frequency);

    const flagFlutterAmpDepth = ctx.createGain();
    flagFlutterAmpDepth.gain.value = 0.28;
    flagFlutterLfo.connect(flagFlutterAmpDepth);
    flagFlutterAmpDepth.connect(flagFlutterSwellGain.gain);

    // Master birdsong bus so volume adapts smoothly in real time with forest proximity
    const birdBusGain = ctx.createGain();
    birdBusGain.gain.value = 0.5;
    birdBusGain.connect(ctx.destination);

    // Dedicated Lumbini 3D spatialized buses (birds & localized wind-rustled leaves)
    const lumbiniBirdBus = ctx.createGain();
    lumbiniBirdBus.gain.value = 0.85;
    lumbiniBirdBus.connect(ctx.destination);

    const lumbiniRustleBus = ctx.createGain();
    lumbiniRustleBus.gain.value = 0.78;
    lumbiniRustleBus.connect(ctx.destination);

    const forestBirdBus = ctx.createGain();
    forestBirdBus.gain.value = 0.85;
    forestBirdBus.connect(ctx.destination);

    const lumbiniCricketBus = ctx.createGain();
    lumbiniCricketBus.gain.value = 0.82;
    lumbiniCricketBus.connect(ctx.destination);

    this.leafRustleBuffer = this.createPinkNoiseBuffer(ctx, 2.4);

    // Gentle breeze swell LFO modulating filter cutoff
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.14;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 140;
    lfo.connect(lfoDepth);
    lfoDepth.connect(lowFilter.frequency);
    lfoDepth.connect(howlFilter.frequency);

    src.connect(lowFilter);
    lowFilter.connect(windGain);
    windGain.connect(ctx.destination);

    src.connect(howlFilter);
    howlFilter.connect(howlGain);
    howlGain.connect(ctx.destination);

    src.connect(streamFilter);
    streamFilter.connect(streamGain);
    streamGain.connect(ctx.destination);

    src.connect(rustleFilter1);
    src.connect(rustleFilter2);
    rustleFilter1.connect(rustleSwellGain);
    rustleFilter2.connect(rustleSwellGain);
    rustleSwellGain.connect(rustleGain);
    rustleGain.connect(ctx.destination);

    src.connect(flagFlutterFilter);
    flagFlutterFilter.connect(flagFlutterSwellGain);
    flagFlutterSwellGain.connect(flagFlutterGain);
    flagFlutterGain.connect(ctx.destination);

    src.start();
    lfo.start();
    rustleLfo.start();
    flagFlutterLfo.start();

    this.windNoiseSrc = src;
    this.windFilterLow = lowFilter;
    this.windFilterHowl = howlFilter;
    this.windGain = windGain;
    this.windHowlGain = howlGain;
    this.windLfo = lfo;
    this.rustleFilter1 = rustleFilter1;
    this.rustleFilter2 = rustleFilter2;
    this.rustleGain = rustleGain;
    this.rustleLfo = rustleLfo;
    this.flagFlutterFilter = flagFlutterFilter;
    this.flagFlutterGain = flagFlutterGain;
    this.flagFlutterLfo = flagFlutterLfo;
    this.streamGain = streamGain;
    this.birdBusGain = birdBusGain;
    this.lumbiniBirdBus = lumbiniBirdBus;
    this.lumbiniRustleBus = lumbiniRustleBus;
    this.forestBirdBus = forestBirdBus;
    this.lumbiniCricketBus = lumbiniCricketBus;
  }

  private syncListenerPose(ctx: AudioContext, listener: SpatialListenerPose): void {
    const lst = ctx.listener as AudioListener & {
      setPosition?: (x: number, y: number, z: number) => void;
      setOrientation?: (
        fx: number,
        fy: number,
        fz: number,
        ux: number,
        uy: number,
        uz: number,
      ) => void;
    };
    if (!lst) return;
    const t = ctx.currentTime;
    const fLen = Math.hypot(listener.forwardX, listener.forwardY, listener.forwardZ) || 1;
    const fx = listener.forwardX / fLen;
    const fy = listener.forwardY / fLen;
    const fz = listener.forwardZ / fLen;

    if (
      'positionX' in lst &&
      lst.positionX &&
      typeof lst.positionX.setTargetAtTime === 'function'
    ) {
      lst.positionX.setTargetAtTime(listener.x, t, 0.05);
      lst.positionY.setTargetAtTime(listener.y, t, 0.05);
      lst.positionZ.setTargetAtTime(listener.z, t, 0.05);
      lst.forwardX.setTargetAtTime(fx, t, 0.05);
      lst.forwardY.setTargetAtTime(fy, t, 0.05);
      lst.forwardZ.setTargetAtTime(fz, t, 0.05);
      lst.upX.setTargetAtTime(0, t, 0.05);
      lst.upY.setTargetAtTime(1, t, 0.05);
      lst.upZ.setTargetAtTime(0, t, 0.05);
    } else if (typeof lst.setPosition === 'function' && typeof lst.setOrientation === 'function') {
      lst.setPosition(listener.x, listener.y, listener.z);
      lst.setOrientation(fx, fy, fz, 0, 1, 0);
    }
  }

  private createLocalizedOut(
    ctx: AudioContext,
    bus: AudioNode,
    target: SpatialEmitterPanGain,
  ): { out: AudioNode; cleanup: () => void } {
    if (typeof ctx.createPanner === 'function') {
      const panner = ctx.createPanner() as PannerNode & {
        setPosition?: (x: number, y: number, z: number) => void;
      };
      panner.panningModel = 'HRTF';
      panner.distanceModel = 'inverse';
      panner.refDistance = target.emitter.refDistance;
      panner.maxDistance = target.emitter.maxDistance;
      panner.rolloffFactor = 1.25;
      panner.coneInnerAngle = 360;
      panner.coneOuterAngle = 360;
      panner.coneOuterGain = 1;
      const t = ctx.currentTime;
      if (
        'positionX' in panner &&
        panner.positionX &&
        typeof panner.positionX.setValueAtTime === 'function'
      ) {
        panner.positionX.setValueAtTime(target.emitter.x, t);
        panner.positionY.setValueAtTime(target.emitter.y, t);
        panner.positionZ.setValueAtTime(target.emitter.z, t);
      } else if (typeof panner.setPosition === 'function') {
        panner.setPosition(target.emitter.x, target.emitter.y, target.emitter.z);
      }
      panner.connect(bus);
      return {
        out: panner,
        cleanup: () => {
          try {
            panner.disconnect();
          } catch {
            // ignore disconnect errors on disposed context
          }
        },
      };
    }

    if (typeof ctx.createStereoPanner === 'function') {
      const stereo = ctx.createStereoPanner();
      const distGain = ctx.createGain();
      stereo.pan.value = target.pan;
      distGain.gain.value = target.distanceGain;
      stereo.connect(distGain);
      distGain.connect(bus);
      return {
        out: stereo,
        cleanup: () => {
          try {
            stereo.disconnect();
            distGain.disconnect();
          } catch {
            // ignore disconnect errors
          }
        },
      };
    }

    return { out: bus, cleanup: () => undefined };
  }

  private pickWeightedEmitter(list: SpatialEmitterPanGain[]): SpatialEmitterPanGain | null {
    if (list.length === 0) return null;
    const pool = list.slice(0, Math.min(5, list.length));
    let total = 0;
    for (let i = 0; i < pool.length; i++) {
      total += Math.max(0.01, pool[i].weight);
    }
    let roll = Math.random() * total;
    for (let i = 0; i < pool.length; i++) {
      roll -= Math.max(0.01, pool[i].weight);
      if (roll <= 0) return pool[i];
    }
    return pool[0];
  }

  private triggerLocalizedLumbiniBird(
    ctx: AudioContext,
    choice: SpatialEmitterPanGain,
    spatial: LumbiniSpatialAudioState,
  ): void {
    const t = ctx.currentTime;
    const bus: AudioNode = this.lumbiniBirdBus ?? this.birdBusGain ?? ctx.destination;
    const { out, cleanup } = this.createLocalizedOut(ctx, bus, choice);

    this.lastLumbiniBirdEmitterId = choice.emitter.id;
    this.lumbiniBirdEventCount++;

    const intensity = 0.65 + spatial.birdActivity * 0.55;
    let lastStopSec = t + 0.3;
    let lastOsc: OscillatorNode | null = null;

    if (choice.emitter.speciesHint === 'dove') {
      const syllables = [
        { offset: 0, dur: 0.21, fStart: 368 + Math.random() * 24, fEnd: 325 },
        { offset: 0.26, dur: 0.16, fStart: 388 + Math.random() * 18, fEnd: 424 },
        { offset: 0.46, dur: 0.34, fStart: 402, fEnd: 312 },
      ];
      const vol = 0.022 * intensity;
      for (const s of syllables) {
        const start = t + s.offset;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(s.fStart, start);
        osc.frequency.exponentialRampToValueAtTime(s.fEnd, start + s.dur);
        gain.gain.setValueAtTime(0.0005, start);
        gain.gain.linearRampToValueAtTime(vol, start + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0005, start + s.dur);
        osc.connect(gain);
        gain.connect(out);
        osc.start(start);
        osc.stop(start + s.dur + 0.02);
        lastOsc = osc;
        lastStopSec = Math.max(lastStopSec, start + s.dur + 0.02);
      }
    } else {
      // High-quality Himalayan parakeet & bulbul syrinx phrases during dawn & morning
      const style = choice.emitter.speciesHint === 'parakeet' ? 1 : 0;
      const phraseResult = this.scheduleDawnMorningSongbirdPhrase(
        ctx,
        out,
        0.011 * intensity,
        style,
      );
      lastOsc = phraseResult.lastOsc;
      lastStopSec = Math.max(lastStopSec, phraseResult.endTime);
    }

    if (lastOsc) {
      lastOsc.onended = cleanup;
    } else if (lastStopSec > t) {
      cleanup();
    }
  }

  private triggerLocalizedLeafRustle(
    ctx: AudioContext,
    choice: SpatialEmitterPanGain,
    windLevel: number,
    spatial: LumbiniSpatialAudioState,
  ): void {
    const t = ctx.currentTime;
    const bus: AudioNode = this.lumbiniRustleBus ?? ctx.destination;
    const { out, cleanup } = this.createLocalizedOut(ctx, bus, choice);

    this.lastLumbiniRustleEmitterId = choice.emitter.id;
    this.lumbiniRustleEventCount++;

    if (choice.emitter.speciesHint === 'pipal-tree') {
      this.pendingLeafBurstEmitter = {
        id: choice.emitter.id,
        x: choice.emitter.x,
        y: choice.emitter.y,
        z: choice.emitter.z,
      };
    }

    if (!this.leafRustleBuffer) {
      this.leafRustleBuffer = this.createPinkNoiseBuffer(ctx, 2.4);
    }

    const isPipalTree = choice.emitter.speciesHint === 'pipal-tree';
    const dur = isPipalTree ? 1.35 + Math.random() * 0.75 : 0.75 + Math.random() * 0.55;
    const src = ctx.createBufferSource();
    src.buffer = this.leafRustleBuffer;
    src.loop = true;

    const bpLow = ctx.createBiquadFilter();
    bpLow.type = 'bandpass';
    bpLow.frequency.setValueAtTime(
      (isPipalTree ? 1280 : 1850) + Math.random() * 340,
      t,
    );
    bpLow.Q.value = isPipalTree ? 1.35 : 1.75;

    const bpHigh = ctx.createBiquadFilter();
    bpHigh.type = 'bandpass';
    bpHigh.frequency.setValueAtTime(
      (isPipalTree ? 2750 : 3550) + Math.random() * 480,
      t,
    );
    bpHigh.Q.value = 1.9;

    const flutterLfo = ctx.createOscillator();
    flutterLfo.type = 'sine';
    flutterLfo.frequency.value = isPipalTree ? 5.2 + Math.random() * 2.1 : 6.8 + Math.random() * 2.4;
    const flutterDepth = ctx.createGain();
    const peakGain =
      (isPipalTree ? 0.048 : 0.036) *
      (0.55 + windLevel * 0.45) *
      (0.6 + spatial.leafRustleActivity * 0.5);
    flutterDepth.gain.value = peakGain * 0.24;

    const envGain = ctx.createGain();
    envGain.gain.setValueAtTime(0.0005, t);
    envGain.gain.linearRampToValueAtTime(peakGain, t + dur * 0.34);
    envGain.gain.setTargetAtTime(0.0005, t + dur * 0.58, dur * 0.24);

    flutterLfo.connect(flutterDepth);
    flutterDepth.connect(envGain.gain);

    src.connect(bpLow);
    src.connect(bpHigh);
    bpLow.connect(envGain);
    bpHigh.connect(envGain);
    envGain.connect(out);

    const startOffset = Math.random() * Math.max(0.1, this.leafRustleBuffer.duration - 0.5);
    src.start(t, startOffset);
    flutterLfo.start(t);
    src.stop(t + dur + 0.12);
    flutterLfo.stop(t + dur + 0.12);
    src.onended = () => {
      try {
        src.disconnect();
        bpLow.disconnect();
        bpHigh.disconnect();
        envGain.disconnect();
        flutterLfo.disconnect();
        flutterDepth.disconnect();
      } catch {
        // ignore
      }
      cleanup();
    };
  }

  public consumeTriggeredLeafBurst(): { id: string; x: number; y: number; z: number } | null {
    const out = this.pendingLeafBurstEmitter;
    this.pendingLeafBurstEmitter = null;
    return out;
  }

  private triggerLocalizedForestBird(
    ctx: AudioContext,
    choice: SpatialEmitterPanGain,
    forestState: ForestBirdSpatialAudioState,
  ): void {
    const t = ctx.currentTime;
    const bus: AudioNode = this.forestBirdBus ?? this.birdBusGain ?? ctx.destination;
    const { out, cleanup } = this.createLocalizedOut(ctx, bus, choice);

    this.lastForestBirdEmitterId = choice.emitter.id;
    this.forestBirdEventCount++;

    const intensity = 0.58 + forestState.birdActivity * 0.58;
    let lastOsc: OscillatorNode | null = null;

    if (choice.emitter.speciesHint === 'dove') {
      const syllables = [
        { offset: 0, dur: 0.2, fStart: 375, fEnd: 328 },
        { offset: 0.24, dur: 0.28, fStart: 396, fEnd: 318 },
      ];
      for (const s of syllables) {
        const start = t + s.offset;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(s.fStart, start);
        osc.frequency.exponentialRampToValueAtTime(s.fEnd, start + s.dur);
        gain.gain.setValueAtTime(0.0005, start);
        gain.gain.linearRampToValueAtTime(0.02 * intensity, start + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0004, start + s.dur);
        osc.connect(gain);
        gain.connect(out);
        osc.start(start);
        osc.stop(start + s.dur + 0.02);
        lastOsc = osc;
      }
    } else {
      const style = choice.emitter.speciesHint === 'parakeet' ? 1 : Math.floor(Math.random() * 3);
      const phraseResult = this.scheduleDawnMorningSongbirdPhrase(
        ctx,
        out,
        0.0115 * intensity,
        style,
      );
      lastOsc = phraseResult.lastOsc;
    }

    if (lastOsc) {
      lastOsc.onended = cleanup;
    } else {
      cleanup();
    }
  }

  private triggerLocalizedPondCricket(
    ctx: AudioContext,
    choice: SpatialEmitterPanGain,
    cricketState: LumbiniCricketSpatialState,
  ): void {
    const t = ctx.currentTime;
    const bus: AudioNode = this.lumbiniCricketBus ?? ctx.destination;
    const { out, cleanup } = this.createLocalizedOut(ctx, bus, choice);

    this.lastLumbiniCricketEmitterId = choice.emitter.id;
    this.lumbiniCricketEventCount++;

    const pulses = 4 + Math.floor(Math.random() * 3);
    const carrierHz = 4150 + Math.random() * 480;
    const peakGain = 0.014 * (0.42 + cricketState.cricketActivity * 0.75);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(carrierHz, t);
    bp.Q.value = 3.2;
    bp.connect(out);

    let lastOsc: OscillatorNode | null = null;
    for (let i = 0; i < pulses; i++) {
      const start = t + i * 0.044;
      const dur = 0.026;
      const osc = ctx.createOscillator();
      const harm = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      harm.type = 'triangle';
      osc.frequency.setValueAtTime(carrierHz + (i % 2) * 35, start);
      harm.frequency.setValueAtTime(carrierHz * 2.0, start);
      gain.gain.setValueAtTime(0.0004, start);
      gain.gain.linearRampToValueAtTime(peakGain, start + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0003, start + dur);
      osc.connect(gain);
      harm.connect(gain);
      gain.connect(bp);
      osc.start(start);
      harm.start(start);
      osc.stop(start + dur + 0.01);
      harm.stop(start + dur + 0.01);
      lastOsc = osc;
    }

    if (lastOsc) {
      lastOsc.onended = () => {
        try {
          bp.disconnect();
        } catch {
          // ignore
        }
        cleanup();
      };
    } else {
      cleanup();
    }
  }

  public getLumbiniSpatialStatus(): LumbiniSpatialStatus {
    const st = this.lumbiniSpatialState;
    return {
      inZone: Boolean(st?.inZone),
      activeEmitterCount: st
        ? st.activeBirdEmitters.length + st.activeRustleEmitters.length
        : 0,
      nearestBirdEmitterId: st?.nearestBirdEmitter?.emitter.id ?? null,
      nearestRustleEmitterId: st?.nearestRustleEmitter?.emitter.id ?? null,
      lastBirdEmitterId: this.lastLumbiniBirdEmitterId,
      lastRustleEmitterId: this.lastLumbiniRustleEmitterId,
      birdEventCount: this.lumbiniBirdEventCount,
      rustleEventCount: this.lumbiniRustleEventCount,
    };
  }

  public getForestBirdStatus(): ForestBirdSpatialStatus {
    const st = this.forestBirdState;
    return {
      inForest: Boolean(st?.inForest),
      activeEmitterCount: st ? st.activeEmitters.length : 0,
      nearestEmitterId: st?.nearestEmitter?.emitter.id ?? null,
      lastEmitterId: this.lastForestBirdEmitterId,
      eventCount: this.forestBirdEventCount,
    };
  }

  public getLumbiniCricketStatus(): LumbiniCricketSpatialStatus {
    const st = this.lumbiniCricketState;
    return {
      inZone: Boolean(st?.inZone),
      cricketActivity: st?.cricketActivity ?? 0,
      activeEmitterCount: st ? st.activeEmitters.length : 0,
      nearestEmitterId: st?.nearestEmitter?.emitter.id ?? null,
      lastEmitterId: this.lastLumbiniCricketEmitterId,
      eventCount: this.lumbiniCricketEventCount,
    };
  }

  public getAmbientBirdChirpStatus(): AmbientBirdChirpStatus {
    return {
      isDawnOrMorning: this.lastDawnMorningFactor > 0,
      dawnMorningFactor: this.lastDawnMorningFactor,
      chirpCount: this.ambientBirdChirpCount,
      lastChirpHour: this.lastAmbientChirpHour,
    };
  }

  /**
   * Continuously updates spatial Himalayan wind, wind-rustling foliage, prayer-flag flutter,
   * canal/stream murmur, nature harmonic pad, localized forest birdsong, Lumbini spatial birds & pond crickets, and chimes/bowls.
   */
  public updateAmbience(
    mix: SpatialAmbienceMix,
    _dt: number,
    lumbiniPreset: LumbiniAmbiencePreset = 'sanctuary-auto',
    weather: WeatherKind = 'clear',
    listener?: SpatialListenerPose,
    timeHour = 10,
  ): void {
    this.currentZone = mix.activeZone;
    this.lumbiniSpatialState = listener
      ? computeLumbiniSpatialAudioState(
          listener.x,
          listener.y,
          listener.z,
          listener.forwardX,
          listener.forwardZ,
          mix.windLevel,
          lumbiniPreset,
          weather,
        )
      : null;

    this.forestBirdState =
      listener && mix.activeZone !== 'peace-garden'
        ? computeForestBirdSpatialAudioState(
            listener.x,
            listener.y,
            listener.z,
            listener.forwardX,
            listener.forwardZ,
            mix.windLevel,
            weather,
            timeHour,
          )
        : null;

    this.lumbiniCricketState = listener
      ? computeLumbiniCricketSpatialState(
          listener.x,
          listener.y,
          listener.z,
          listener.forwardX,
          listener.forwardZ,
          timeHour,
          lumbiniPreset,
          weather,
        )
      : null;

    const dawnMorningFactor = computeDawnMorningBirdFactor(timeHour);
    this.lastDawnMorningFactor = dawnMorningFactor;
    const isDawnOrMorning = dawnMorningFactor > 0;

    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.ensureWindGraph(ctx);
    if (listener) {
      this.syncListenerPose(ctx, listener);
    }

    const t = ctx.currentTime;
    const forestLevel = Math.max(0, Math.min(1, mix.forestLevel ?? 0));
    const rustleLevel = Math.max(0, Math.min(1, mix.rustleLevel ?? forestLevel * mix.windLevel));
    const lumbiniProfile = computeLumbiniAudioProfile(mix, lumbiniPreset, weather);
    const lumbiniSpatial = this.lumbiniSpatialState;
    const forestSpatial = this.forestBirdState;
    const cricketSpatial = this.lumbiniCricketState;

    if (this.windGain && this.windHowlGain && this.windFilterLow && this.windFilterHowl) {
      const baseVol = Math.pow(mix.windLevel, 1.25) * 0.068;
      const howlVol = Math.max(0, mix.windLevel - 0.35) * 0.032;
      this.windGain.gain.setTargetAtTime(baseVol, t, 0.45);
      this.windHowlGain.gain.setTargetAtTime(howlVol, t, 0.55);
      this.windFilterLow.frequency.setTargetAtTime(280 + mix.windLevel * 440, t, 0.5);
      this.windFilterHowl.frequency.setTargetAtTime(220 + mix.windLevel * 290, t, 0.6);
    }

    if (this.rustleGain && this.rustleFilter1 && this.rustleFilter2) {
      const spatialDuck = lumbiniSpatial?.inZone ? 0.34 : 1.0;
      const rustleVol = Math.pow(rustleLevel, 1.15) * 0.056 * spatialDuck;
      this.rustleGain.gain.setTargetAtTime(rustleVol, t, 0.35);
      this.rustleFilter1.frequency.setTargetAtTime(1400 + rustleLevel * 620, t, 0.45);
      this.rustleFilter2.frequency.setTargetAtTime(2650 + rustleLevel * 850, t, 0.45);
    }

    if (this.lumbiniBirdBus) {
      const targetBirdBus =
        isDawnOrMorning && lumbiniSpatial?.inZone
          ? Math.max(0.18, Math.min(1.15, (0.42 + lumbiniSpatial.birdActivity * 0.65) * dawnMorningFactor))
          : 0.0;
      this.lumbiniBirdBus.gain.setTargetAtTime(targetBirdBus, t, 0.3);
    }

    if (this.lumbiniRustleBus) {
      const targetRustleBus = lumbiniSpatial?.inZone
        ? Math.max(0.18, Math.min(1.2, 0.45 + lumbiniSpatial.leafRustleActivity * 0.75))
        : 0.0;
      this.lumbiniRustleBus.gain.setTargetAtTime(targetRustleBus, t, 0.3);
    }

    if (this.forestBirdBus) {
      const targetForestBus =
        isDawnOrMorning && forestSpatial?.inForest
          ? Math.max(0.18, Math.min(1.15, (0.4 + forestSpatial.birdActivity * 0.65) * dawnMorningFactor))
          : 0.0;
      this.forestBirdBus.gain.setTargetAtTime(targetForestBus, t, 0.3);
    }

    if (this.lumbiniCricketBus) {
      const targetCricketBus = cricketSpatial?.inZone
        ? Math.max(0.08, Math.min(1.15, 0.25 + cricketSpatial.cricketActivity * 0.9))
        : 0.0;
      this.lumbiniCricketBus.gain.setTargetAtTime(targetCricketBus, t, 0.35);
    }

    if (this.flagFlutterGain && this.flagFlutterFilter) {
      const flutterVol = Math.pow(lumbiniProfile.flagFlutterLevel, 1.15) * 0.038;
      this.flagFlutterGain.gain.setTargetAtTime(flutterVol, t, 0.38);
      this.flagFlutterFilter.frequency.setTargetAtTime(
        680 + lumbiniProfile.flagFlutterLevel * 320,
        t,
        0.45,
      );
    }

    if (this.streamGain) {
      const streamVol = Math.pow(Math.max(0, mix.streamLevel ?? 0), 1.15) * 0.048;
      this.streamGain.gain.setTargetAtTime(streamVol, t, 0.45);
    }

    if (this.birdBusGain) {
      const birdBusVol = isDawnOrMorning
        ? Math.max(
            0.16,
            Math.min(1.15, (0.22 + mix.birdLevel * 0.58 + forestLevel * 0.32) * dawnMorningFactor),
          )
        : 0.32; // preserve headroom for interactive courtyard pigeon coos/flaps outside dawn/morning
      this.birdBusGain.gain.setTargetAtTime(birdBusVol, t, 0.32);
    }

    const useLumbiniLocalizedBirds = Boolean(
      isDawnOrMorning && lumbiniSpatial?.inZone && mix.activeZone === 'peace-garden',
    );
    const useForestLocalizedBirds = Boolean(
      isDawnOrMorning &&
        !useLumbiniLocalizedBirds &&
        forestSpatial?.inForest &&
        forestSpatial.birdActivity > 0.14 &&
        forestSpatial.activeEmitters.length > 0,
    );

    if (
      isDawnOrMorning &&
      lumbiniSpatial?.inZone &&
      lumbiniSpatial.birdActivity > 0.14 &&
      lumbiniSpatial.activeBirdEmitters.length > 0 &&
      t >= this.nextLumbiniBirdAtSec
    ) {
      const picked = this.pickWeightedEmitter(lumbiniSpatial.activeBirdEmitters);
      if (picked) {
        this.triggerLocalizedLumbiniBird(ctx, picked, lumbiniSpatial);
        this.ambientBirdChirpCount++;
        this.lastAmbientChirpHour = timeHour;
      }
      const span = Math.max(
        0.4,
        lumbiniSpatial.birdIntervalMaxSec - lumbiniSpatial.birdIntervalMinSec,
      );
      this.nextLumbiniBirdAtSec = t + lumbiniSpatial.birdIntervalMinSec + Math.random() * span;
    }

    if (useForestLocalizedBirds && forestSpatial && t >= this.nextForestBirdAtSec) {
      const picked = this.pickWeightedEmitter(forestSpatial.activeEmitters);
      if (picked) {
        this.triggerLocalizedForestBird(ctx, picked, forestSpatial);
        this.ambientBirdChirpCount++;
        this.lastAmbientChirpHour = timeHour;
      }
      const span = Math.max(0.4, forestSpatial.intervalMaxSec - forestSpatial.intervalMinSec);
      this.nextForestBirdAtSec = t + forestSpatial.intervalMinSec + Math.random() * span;
    }

    if (
      cricketSpatial?.inZone &&
      cricketSpatial.cricketActivity > 0.12 &&
      cricketSpatial.activeEmitters.length > 0 &&
      t >= this.nextLumbiniCricketAtSec
    ) {
      const picked = this.pickWeightedEmitter(cricketSpatial.activeEmitters);
      if (picked) {
        this.triggerLocalizedPondCricket(ctx, picked, cricketSpatial);
      }
      const span = Math.max(0.35, cricketSpatial.intervalMaxSec - cricketSpatial.intervalMinSec);
      this.nextLumbiniCricketAtSec = t + cricketSpatial.intervalMinSec + Math.random() * span;
    }

    if (
      lumbiniSpatial?.inZone &&
      lumbiniSpatial.leafRustleActivity > 0.14 &&
      lumbiniSpatial.activeRustleEmitters.length > 0 &&
      t >= this.nextLumbiniRustleAtSec
    ) {
      const picked = this.pickWeightedEmitter(lumbiniSpatial.activeRustleEmitters);
      if (picked) {
        this.triggerLocalizedLeafRustle(ctx, picked, mix.windLevel, lumbiniSpatial);
      }
      const span = Math.max(
        0.5,
        lumbiniSpatial.rustleIntervalMaxSec - lumbiniSpatial.rustleIntervalMinSec,
      );
      this.nextLumbiniRustleAtSec = t + lumbiniSpatial.rustleIntervalMinSec + Math.random() * span;
    }

    // Ambient dawn & morning songbird chirping only triggers during dawn (5:00-7:29) and morning (7:30-11:59)
    const effectiveBirdActivity = Math.max(mix.birdLevel, forestLevel * 0.85) * dawnMorningFactor;
    if (
      isDawnOrMorning &&
      !useLumbiniLocalizedBirds &&
      !useForestLocalizedBirds &&
      effectiveBirdActivity > 0.12 &&
      t >= this.nextBirdAtSec
    ) {
      if (mix.activeZone === 'temple-courtyard' && Math.random() < 0.35) {
        this.triggerDoveCoo(ctx, mix.birdLevel * dawnMorningFactor);
      } else {
        this.triggerSongbirdChirp(ctx, mix.birdLevel * dawnMorningFactor, forestLevel);
      }
      this.ambientBirdChirpCount++;
      this.lastAmbientChirpHour = timeHour;
      const interval = Math.max(1.3, 4.2 - effectiveBirdActivity * 2.1 + Math.random() * 2.2);
      this.nextBirdAtSec = t + interval;
    }

    if (lumbiniProfile.chimeActivity > 0.12 && t >= this.nextChimeAtSec) {
      this.triggerSoftTempleChimes(ctx, lumbiniProfile.chimeActivity, lumbiniPreset);
      const span = Math.max(0.5, lumbiniProfile.chimeIntervalMaxSec - lumbiniProfile.chimeIntervalMinSec);
      this.nextChimeAtSec = t + lumbiniProfile.chimeIntervalMinSec + Math.random() * span;
    }

    if (lumbiniProfile.bowlActivity > 0.2 && t >= this.nextBowlAtSec) {
      this.triggerTibetanSingingBowl(ctx, lumbiniProfile.bowlActivity * 0.72);
      this.nextBowlAtSec = t + lumbiniProfile.bowlIntervalSec * (0.85 + Math.random() * 0.35);
    }
  }

  private triggerSoftTempleChimes(
    ctx: AudioContext,
    level: number,
    preset: LumbiniAmbiencePreset = 'sanctuary-auto',
  ): void {
    const t = ctx.currentTime;
    const pentatonic =
      preset === 'moonlight-vigil' || preset === 'butter-lamp-dusk'
        ? [523.25, 587.33, 659.25, 783.99, 880.0]
        : [523.25, 659.25, 783.99, 880.0, 1046.5, 1174.66];
    const chimeCount = 2 + (Math.random() < 0.5 ? 1 : 0) + (level > 0.78 && Math.random() < 0.4 ? 1 : 0);

    for (let i = 0; i < chimeCount; i++) {
      const start = t + i * (0.16 + Math.random() * 0.24);
      const freq = pentatonic[Math.floor(Math.random() * pentatonic.length)];
      const panner = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
      if (panner) {
        panner.pan.value = (Math.random() - 0.5) * 1.25;
        panner.connect(ctx.destination);
      }
      const out: AudioNode = panner ?? ctx.destination;

      const vol = (0.012 + level * 0.015) * (0.8 + Math.random() * 0.35);
      const decay = 1.65 + Math.random() * 0.65;

      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, start);
      gain1.gain.setValueAtTime(0.0004, start);
      gain1.gain.linearRampToValueAtTime(vol, start + 0.014);
      gain1.gain.exponentialRampToValueAtTime(0.0003, start + decay);
      osc1.connect(gain1);
      gain1.connect(out);
      osc1.start(start);
      osc1.stop(start + decay + 0.05);

      // Delicate tubular chime shimmer partial
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2.756, start);
      gain2.gain.setValueAtTime(0.0003, start);
      gain2.gain.linearRampToValueAtTime(vol * 0.28, start + 0.01);
      gain2.gain.exponentialRampToValueAtTime(0.0002, start + decay * 0.48);
      osc2.connect(gain2);
      gain2.connect(out);
      osc2.start(start);
      osc2.stop(start + decay * 0.52);
    }
  }

  private triggerTibetanSingingBowl(ctx: AudioContext, level: number): void {
    const t = ctx.currentTime;
    const fundamentals = [196.0, 220.0, 261.63];
    const f0 = fundamentals[Math.floor(Math.random() * fundamentals.length)];
    const vol = 0.018 + Math.min(1, level) * 0.016;

    const partials = [
      { ratio: 1.0, detune: 0, amp: vol, decay: 3.6 },
      { ratio: 1.0, detune: 1.15, amp: vol * 0.55, decay: 3.5 },
      { ratio: 2.76, detune: -0.6, amp: vol * 0.24, decay: 2.2 },
      { ratio: 5.4, detune: 0.9, amp: vol * 0.08, decay: 1.3 },
    ];

    for (const p of partials) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f0 * p.ratio + p.detune, t);
      gain.gain.setValueAtTime(0.0004, t);
      gain.gain.linearRampToValueAtTime(p.amp, t + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0003, t + p.decay);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + p.decay + 0.08);
    }
  }

  /**
   * Synthesizes subtle, organic Himalayan dawn & morning songbird phrases with dual-syrinx FM vibrato,
   * soft 2nd-harmonic shimmer, warm bandpass shaping, and 3 natural species call archetypes.
   */
  private scheduleDawnMorningSongbirdPhrase(
    ctx: AudioContext,
    out: AudioNode,
    baseVol: number,
    style: number,
  ): { lastOsc: OscillatorNode | null; endTime: number } {
    const t = ctx.currentTime;
    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(style === 1 ? 2750 : style === 2 ? 1850 : 2250, t);
    bandpass.Q.value = 0.72;
    bandpass.connect(out);

    let lastOsc: OscillatorNode | null = null;
    let endTime = t + 0.35;

    const noteSpecs: Array<{
      offset: number;
      dur: number;
      f0: number;
      f1: number;
      f2: number;
      vibratoHz: number;
      vibratoDepth: number;
      gainScale: number;
    }> = [];

    if (style % 3 === 0) {
      // Archetype 0: Himalayan Bulbul — 3 liquid curved whistles ("cheer-up, chee-wit")
      const base = 1820 + Math.random() * 440;
      noteSpecs.push(
        { offset: 0.0, dur: 0.095, f0: base * 0.92, f1: base * 1.24, f2: base * 1.05, vibratoHz: 29, vibratoDepth: 34, gainScale: 0.85 },
        { offset: 0.13, dur: 0.075, f0: base * 1.18, f1: base * 0.88, f2: base * 0.82, vibratoHz: 26, vibratoDepth: 22, gainScale: 0.78 },
        { offset: 0.26, dur: 0.125, f0: base * 0.96, f1: base * 1.32, f2: base * 1.16, vibratoHz: 34, vibratoDepth: 46, gainScale: 1.0 },
      );
    } else if (style % 3 === 1) {
      // Archetype 1: Dawn Warbler — paired crisp grace chirps + trilled cadence
      const base = 2480 + Math.random() * 520;
      noteSpecs.push(
        { offset: 0.0, dur: 0.055, f0: base, f1: base * 1.28, f2: base * 1.12, vibratoHz: 38, vibratoDepth: 32, gainScale: 0.82 },
        { offset: 0.085, dur: 0.055, f0: base * 1.04, f1: base * 1.32, f2: base * 1.14, vibratoHz: 40, vibratoDepth: 36, gainScale: 0.88 },
        { offset: 0.19, dur: 0.135, f0: base * 1.14, f1: base * 0.94, f2: base * 0.79, vibratoHz: 44, vibratoDepth: 58, gainScale: 0.95 },
      );
    } else {
      // Archetype 2: Morning Bush-Chat — soft, airy distant two-note morning call
      const base = 1520 + Math.random() * 340;
      noteSpecs.push(
        { offset: 0.0, dur: 0.11, f0: base, f1: base * 1.18, f2: base * 1.24, vibratoHz: 24, vibratoDepth: 24, gainScale: 0.76 },
        { offset: 0.17, dur: 0.14, f0: base * 1.22, f1: base * 1.06, f2: base * 0.92, vibratoHz: 28, vibratoDepth: 38, gainScale: 0.9 },
      );
    }

    for (const n of noteSpecs) {
      const start = t + n.offset;
      const dur = n.dur;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const vibLfo = ctx.createOscillator();
      const vibDepth = ctx.createGain();
      const gain = ctx.createGain();
      const overtoneGain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.f0, start);
      osc.frequency.exponentialRampToValueAtTime(n.f1, start + dur * 0.48);
      osc.frequency.exponentialRampToValueAtTime(n.f2, start + dur);

      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(n.f0 * 2.0, start);
      overtone.frequency.exponentialRampToValueAtTime(n.f1 * 2.0, start + dur * 0.48);
      overtone.frequency.exponentialRampToValueAtTime(n.f2 * 2.0, start + dur);

      vibLfo.type = 'sine';
      vibLfo.frequency.setValueAtTime(n.vibratoHz, start);
      vibDepth.gain.setValueAtTime(n.vibratoDepth, start);
      vibLfo.connect(vibDepth);
      vibDepth.connect(osc.frequency);

      const peak = Math.max(0.0025, Math.min(0.019, baseVol * n.gainScale));
      gain.gain.setValueAtTime(0.0003, start);
      gain.gain.linearRampToValueAtTime(peak, start + Math.min(0.018, dur * 0.26));
      gain.gain.exponentialRampToValueAtTime(0.0003, start + dur);

      overtoneGain.gain.setValueAtTime(0.0002, start);
      overtoneGain.gain.linearRampToValueAtTime(peak * 0.14, start + Math.min(0.016, dur * 0.24));
      overtoneGain.gain.exponentialRampToValueAtTime(0.0002, start + dur * 0.9);

      osc.connect(gain);
      overtone.connect(overtoneGain);
      gain.connect(bandpass);
      overtoneGain.connect(bandpass);

      osc.start(start);
      overtone.start(start);
      vibLfo.start(start);
      osc.stop(start + dur + 0.02);
      overtone.stop(start + dur + 0.02);
      vibLfo.stop(start + dur + 0.02);

      lastOsc = osc;
      endTime = Math.max(endTime, start + dur + 0.025);
    }

    return { lastOsc, endTime };
  }

  private triggerSongbirdChirp(ctx: AudioContext, level: number, forestLevel = 0): void {
    const bus: AudioNode = this.birdBusGain ?? ctx.destination;
    const pan = (Math.random() - 0.5) * 1.45;
    const panner = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.value = pan;
      panner.connect(bus);
    }
    const out: AudioNode = panner ?? bus;
    const vol = (0.0075 + level * 0.0085 + forestLevel * 0.0045) * (0.78 + Math.random() * 0.34);
    const style = Math.floor(Math.random() * 3);
    const { lastOsc } = this.scheduleDawnMorningSongbirdPhrase(ctx, out, vol, style);
    if (lastOsc && panner) {
      lastOsc.onended = () => {
        try {
          panner.disconnect();
        } catch {
          // ignore
        }
      };
    }
  }

  private triggerDoveCoo(ctx: AudioContext, level: number): void {
    const t = ctx.currentTime;
    const bus: AudioNode = this.birdBusGain ?? ctx.destination;
    const panner = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.value = (Math.random() - 0.5) * 1.1;
      panner.connect(bus);
    }
    const out: AudioNode = panner ?? bus;

    const syllables = [
      { offset: 0, dur: 0.22, fStart: 375, fEnd: 330 },
      { offset: 0.28, dur: 0.16, fStart: 390, fEnd: 425 },
      { offset: 0.48, dur: 0.34, fStart: 405, fEnd: 315 },
    ];
    const vol = 0.018 + level * 0.018;
    for (const s of syllables) {
      const start = t + s.offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(s.fStart, start);
      osc.frequency.exponentialRampToValueAtTime(s.fEnd, start + s.dur);
      gain.gain.setValueAtTime(0.0005, start);
      gain.gain.linearRampToValueAtTime(vol, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0005, start + s.dur);
      osc.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + s.dur + 0.02);
    }
  }

  /**
   * Realistic rolling rock-pigeon / courtyard dove coo when the traveler approaches nearby.
   */
  public playPigeonProximityCoo(pan = 0, distanceGain = 0.85): void {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - this.lastPigeonCooAtMs < 1550) return;
    this.lastPigeonCooAtMs = now;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const bus: AudioNode = this.birdBusGain ?? ctx.destination;
    const panner = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      panner.connect(bus);
    }
    const out: AudioNode = panner ?? bus;
    const gainScale = Math.max(0.25, Math.min(1.15, distanceGain));

    // Authentic 3-note pigeon throat coo ("coo-r-r-roo, coo, coo") with subtle trill modulation
    const pitchBase = 325 + Math.random() * 48;
    const syllables = [
      { offset: 0.0, dur: 0.24, fStart: pitchBase * 0.94, fEnd: pitchBase * 1.06, trill: false },
      { offset: 0.26, dur: 0.34, fStart: pitchBase * 1.08, fEnd: pitchBase * 0.84, trill: true },
      { offset: 0.66, dur: 0.20, fStart: pitchBase * 0.98, fEnd: pitchBase * 0.88, trill: false },
    ];

    let lastOsc: OscillatorNode | null = null;
    for (const s of syllables) {
      const start = t + s.offset;
      const osc = ctx.createOscillator();
      const harm = ctx.createOscillator();
      const gain = ctx.createGain();
      const harmGain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(s.fStart, start);
      osc.frequency.exponentialRampToValueAtTime(s.fEnd, start + s.dur);

      harm.type = 'triangle';
      harm.frequency.setValueAtTime(s.fStart * 2.0, start);
      harm.frequency.exponentialRampToValueAtTime(s.fEnd * 2.0, start + s.dur);

      if (s.trill) {
        const trillLfo = ctx.createOscillator();
        const trillDepth = ctx.createGain();
        trillLfo.type = 'sine';
        trillLfo.frequency.value = 26;
        trillDepth.gain.value = 18;
        trillLfo.connect(trillDepth);
        trillDepth.connect(osc.frequency);
        trillLfo.start(start);
        trillLfo.stop(start + s.dur + 0.02);
      }

      const peak = 0.026 * gainScale;
      gain.gain.setValueAtTime(0.0004, start);
      gain.gain.linearRampToValueAtTime(peak, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0004, start + s.dur);

      harmGain.gain.setValueAtTime(0.0002, start);
      harmGain.gain.linearRampToValueAtTime(peak * 0.16, start + 0.035);
      harmGain.gain.exponentialRampToValueAtTime(0.0002, start + s.dur * 0.85);

      osc.connect(gain);
      harm.connect(harmGain);
      gain.connect(out);
      harmGain.connect(out);
      osc.start(start);
      harm.start(start);
      osc.stop(start + s.dur + 0.03);
      harm.stop(start + s.dur + 0.03);
      lastOsc = osc;
    }

    if (lastOsc && panner) {
      lastOsc.onended = () => {
        try {
          panner.disconnect();
        } catch {
          // ignore cleanup errors
        }
      };
    }
  }

  /**
   * Synthesizes authentic real-world pigeon takeoff wing-claps and feathered aerodynamic air-whooshes:
   * crisp percussive wingtip snaps on the initial upward power strokes paired with warm downstroke
   * air pushes, then tapering into softer climbing wing-whooshes as the bird gains altitude.
   */
  private schedulePigeonWingBurst(
    ctx: AudioContext,
    out: AudioNode,
    startTime: number,
    beatCount: number,
    amplitudeScale: number,
    onFinish?: () => void,
  ): void {
    const whiteBuf = this.createWhiteNoiseBuffer(ctx, 0.22);
    const pinkBuf = this.createPinkNoiseBuffer(ctx, 0.26);
    let beatTime = startTime;
    let lastSrc: AudioBufferSourceNode | null = null;

    for (let i = 0; i < beatCount; i++) {
      const u = i / Math.max(1, beatCount - 1);
      const decayAmp = Math.pow(1 - u * 0.72, 1.25) * amplitudeScale;

      // A. Crisp wingtip clap transient (strongest on the first 4 ground-clearance strokes)
      if (i < 4) {
        const snapSrc = ctx.createBufferSource();
        snapSrc.buffer = whiteBuf;

        const snapHp = ctx.createBiquadFilter();
        snapHp.type = 'highpass';
        snapHp.frequency.setValueAtTime(1250, beatTime);

        const snapBp = ctx.createBiquadFilter();
        snapBp.type = 'bandpass';
        snapBp.frequency.setValueAtTime(2450 - i * 190 + (Math.random() - 0.5) * 260, beatTime);
        snapBp.Q.value = 1.05;

        const snapGain = ctx.createGain();
        const snapAmp = (0.11 - i * 0.018) * amplitudeScale;
        snapGain.gain.setValueAtTime(0.0004, beatTime);
        snapGain.gain.linearRampToValueAtTime(snapAmp, beatTime + 0.0022);
        snapGain.gain.exponentialRampToValueAtTime(0.0003, beatTime + 0.032);

        snapSrc.connect(snapHp);
        snapHp.connect(snapBp);
        snapBp.connect(snapGain);
        snapGain.connect(out);
        snapSrc.start(beatTime, (i * 0.041) % 0.14, 0.042);
      }

      // B. Feathered air-whoosh & chest-air displacement downstroke (~14ms after upstroke clap)
      const whooshStart = beatTime + 0.013;
      const whooshDur = 0.058 + u * 0.036;
      const airSrc = ctx.createBufferSource();
      airSrc.buffer = pinkBuf;

      const airBodyBp = ctx.createBiquadFilter();
      airBodyBp.type = 'bandpass';
      airBodyBp.frequency.setValueAtTime(340 - u * 90, whooshStart);
      airBodyBp.Q.value = 0.85;

      const featherBp = ctx.createBiquadFilter();
      featherBp.type = 'bandpass';
      featherBp.frequency.setValueAtTime(1280 - u * 480 + (Math.random() - 0.5) * 140, whooshStart);
      featherBp.Q.value = 1.15;

      const airGain = ctx.createGain();
      airGain.gain.setValueAtTime(0.0004, whooshStart);
      airGain.gain.linearRampToValueAtTime(0.088 * decayAmp, whooshStart + 0.009);
      airGain.gain.exponentialRampToValueAtTime(0.0003, whooshStart + whooshDur);

      const featherGain = ctx.createGain();
      featherGain.gain.setValueAtTime(0.0004, whooshStart);
      featherGain.gain.linearRampToValueAtTime(0.068 * decayAmp, whooshStart + 0.006);
      featherGain.gain.exponentialRampToValueAtTime(0.0003, whooshStart + whooshDur * 0.9);

      airSrc.connect(airBodyBp);
      airSrc.connect(featherBp);
      airBodyBp.connect(airGain);
      featherBp.connect(featherGain);
      airGain.connect(out);
      featherGain.connect(out);

      airSrc.start(whooshStart, (i * 0.037) % 0.15, whooshDur + 0.025);
      lastSrc = airSrc;

      // Rapid real-world rock-pigeon cadence (~52ms opening to ~88ms as the bird climbs away)
      beatTime += 0.052 + u * 0.034 + (Math.random() - 0.5) * 0.008;
    }

    if (lastSrc && onFinish) {
      lastSrc.onended = onFinish;
    } else if (onFinish) {
      onFinish();
    }
  }

  /**
   * Realistic startled pigeon takeoff sound: crisp percussive wingtip claps
   * tapering into aerodynamic feathered wing-beat air whooshes (no synthetic synth chirp).
   */
  public playPigeonFlyAway(pan = 0, flockSize = 1): void {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    // Skip duplicate global flock burst if spatial wing-flap emitters already fired for this flush
    if (now - this.lastPigeonSpatialFlapAtMs < 260) return;
    if (now - this.lastPigeonFlyAwayAtMs < 420) return;
    this.lastPigeonFlyAwayAtMs = now;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const bus: AudioNode = this.birdBusGain ?? ctx.destination;
    const panner = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      panner.connect(bus);
    }
    const out: AudioNode = panner ?? bus;
    const flockBoost = Math.min(1.45, 0.92 + Math.max(0, flockSize - 1) * 0.14);
    const beatCount = Math.min(9, 7 + (flockSize > 1 ? 2 : 0));

    this.schedulePigeonWingBurst(ctx, out, t + 0.008, beatCount, flockBoost, () => {
      if (panner) {
        try {
          panner.disconnect();
        } catch {
          // ignore cleanup errors
        }
      }
    });
  }

  public getPigeonSpatialStatus(): {
    cooCount: number;
    wingFlapCount: number;
    lastCooEmitterId: string | null;
    lastWingFlapEmitterId: string | null;
  } {
    return {
      cooCount: this.pigeonSpatialCooCount,
      wingFlapCount: this.pigeonSpatialWingFlapCount,
      lastCooEmitterId: this.lastPigeonCooEmitterId,
      lastWingFlapEmitterId: this.lastPigeonWingFlapEmitterId,
    };
  }

  /**
   * Plays a 3D HRTF-localized random coo variation from an individual pigeon's spatial sound emitter.
   */
  public playPigeonSpatialCoo(evt: PigeonSpatialCooTrigger): boolean {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const lastEmitterMs = this.pigeonSpatialCooAtMs.get(evt.emitterId) ?? -Infinity;
    if (now - lastEmitterMs < 1100 || now - this.lastPigeonCooAtMs < 240) return false;
    this.pigeonSpatialCooAtMs.set(evt.emitterId, now);
    this.lastPigeonCooAtMs = now;
    this.pigeonSpatialCooCount++;
    this.lastPigeonCooEmitterId = evt.emitterId;

    const ctx = this.ensureContext();
    if (!ctx) return false;

    const bus: AudioNode = this.birdBusGain ?? ctx.destination;
    const spatialTarget: SpatialEmitterPanGain = {
      emitter: {
        id: evt.emitterId,
        kind: 'bird-canopy',
        label: 'Pigeon Coo Emitter',
        x: evt.x,
        y: evt.y,
        z: evt.z,
        refDistance: 2.0,
        maxDistance: 16.0,
        baseWeight: 1,
        speciesHint: 'dove',
      },
      distance: 2.5,
      distanceGain: evt.distanceGain,
      pan: evt.pan,
      weight: 1,
    };
    const { out, cleanup } = this.createLocalizedOut(ctx, bus, spatialTarget);

    const t = ctx.currentTime;
    const gainScale = Math.max(0.28, Math.min(1.15, evt.distanceGain));
    const pitchBase = (325 + Math.random() * 28) * evt.pitchScale;

    const variantSyllables = [
      [
        { offset: 0.0, dur: 0.22, fStart: pitchBase * 0.94, fEnd: pitchBase * 1.06, trill: false },
        { offset: 0.25, dur: 0.34, fStart: pitchBase * 1.08, fEnd: pitchBase * 0.84, trill: true },
        { offset: 0.64, dur: 0.19, fStart: pitchBase * 0.98, fEnd: pitchBase * 0.88, trill: false },
      ],
      [
        { offset: 0.0, dur: 0.28, fStart: pitchBase * 1.04, fEnd: pitchBase * 0.90, trill: true },
        { offset: 0.34, dur: 0.18, fStart: pitchBase * 0.96, fEnd: pitchBase * 1.02, trill: false },
      ],
      [
        { offset: 0.0, dur: 0.16, fStart: pitchBase * 0.90, fEnd: pitchBase * 1.05, trill: false },
        { offset: 0.20, dur: 0.26, fStart: pitchBase * 1.06, fEnd: pitchBase * 0.86, trill: true },
        { offset: 0.50, dur: 0.24, fStart: pitchBase * 0.95, fEnd: pitchBase * 0.82, trill: false },
      ],
    ];
    const syllables = variantSyllables[Math.abs(evt.variant) % variantSyllables.length];

    let lastOsc: OscillatorNode | null = null;
    for (const s of syllables) {
      const start = t + s.offset;
      const osc = ctx.createOscillator();
      const harm = ctx.createOscillator();
      const gain = ctx.createGain();
      const harmGain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(s.fStart, start);
      osc.frequency.exponentialRampToValueAtTime(s.fEnd, start + s.dur);

      harm.type = 'triangle';
      harm.frequency.setValueAtTime(s.fStart * 2.0, start);
      harm.frequency.exponentialRampToValueAtTime(s.fEnd * 2.0, start + s.dur);

      if (s.trill) {
        const trillLfo = ctx.createOscillator();
        const trillDepth = ctx.createGain();
        trillLfo.type = 'sine';
        trillLfo.frequency.value = 25;
        trillDepth.gain.value = 17;
        trillLfo.connect(trillDepth);
        trillDepth.connect(osc.frequency);
        trillLfo.start(start);
        trillLfo.stop(start + s.dur + 0.02);
      }

      const peak = 0.028 * gainScale;
      gain.gain.setValueAtTime(0.0004, start);
      gain.gain.linearRampToValueAtTime(peak, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0004, start + s.dur);

      harmGain.gain.setValueAtTime(0.0002, start);
      harmGain.gain.linearRampToValueAtTime(peak * 0.16, start + 0.035);
      harmGain.gain.exponentialRampToValueAtTime(0.0002, start + s.dur * 0.85);

      osc.connect(gain);
      harm.connect(harmGain);
      gain.connect(out);
      harmGain.connect(out);
      osc.start(start);
      harm.start(start);
      osc.stop(start + s.dur + 0.03);
      harm.stop(start + s.dur + 0.03);
      lastOsc = osc;
    }

    if (lastOsc) {
      lastOsc.onended = cleanup;
    }
    return true;
  }

  /**
   * Plays a 3D HRTF-localized real-world pigeon takeoff wing-clap & aerodynamic air-whoosh burst
   * when an individual pigeon transitions from 'pecking/idle' to 'frightened/flying'.
   */
  public playPigeonSpatialWingFlap(evt: PigeonSpatialWingFlapTrigger): boolean {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const lastEmitterMs = this.pigeonSpatialWingFlapAtMs.get(evt.emitterId) ?? -Infinity;
    if (now - lastEmitterMs < 350) return false;
    this.pigeonSpatialWingFlapAtMs.set(evt.emitterId, now);
    this.lastPigeonFlyAwayAtMs = now;
    if (now - this.lastPigeonSpatialFlapAtMs > 180) {
      this.spatialFlapBurstVoices = 0;
    }
    this.lastPigeonSpatialFlapAtMs = now;
    this.pigeonSpatialWingFlapCount++;
    this.lastPigeonWingFlapEmitterId = evt.emitterId;

    // Limit simultaneous layered spatial wing bursts so large flock flushes sound natural without clipping
    if (this.spatialFlapBurstVoices >= 4) return true;
    const voiceOrder = this.spatialFlapBurstVoices++;

    const ctx = this.ensureContext();
    if (!ctx) return false;

    const bus: AudioNode = this.birdBusGain ?? ctx.destination;
    const spatialTarget: SpatialEmitterPanGain = {
      emitter: {
        id: evt.emitterId,
        kind: 'bird-canopy',
        label: 'Pigeon Wing-Flap Emitter',
        x: evt.x,
        y: evt.y,
        z: evt.z,
        refDistance: 2.2,
        maxDistance: 22.0,
        baseWeight: 1,
        speciesHint: 'dove',
      },
      distance: 2.0,
      distanceGain: evt.distanceGain,
      pan: evt.pan,
      weight: 1,
    };
    const { out, cleanup } = this.createLocalizedOut(ctx, bus, spatialTarget);
    const staggerDelay = voiceOrder * 0.016 + Math.random() * 0.014;
    const voiceScale = Math.max(0.55, 1.0 - voiceOrder * 0.14);

    this.schedulePigeonWingBurst(ctx, out, ctx.currentTime + 0.005 + staggerDelay, 7, voiceScale, cleanup);
    return true;
  }

  public getMonkeySfxStatus(): { count: number; lastKind: MonkeySoundEvent['kind'] | null } {
    return { count: this.monkeySfxCount, lastKind: this.lastMonkeySfxKind };
  }

  /**
   * Situational spatial Rhesus macaque vocalizations & Foley SFX:
   * - eat_chatter: soft curious "oo-oo" nibbling chirps while chewing banana
   * - screech_throw: mischievous warning bark + aerodynamic fling whoosh
   * - banana_splat / peel_splat: wet organic thud/slap on stone pavement
   * - branch_grab: foliage rustle + woody bough snap/creak
   * - shoulder_hop / shoulder_chatter / shoulder_drop: playful excited trills & soft coat/step thump
   */
  public playMonkeySound(evt: MonkeySoundEvent): boolean {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const rateKey = `${evt.monkeyId}:${evt.kind}`;
    const minCooldown =
      evt.kind === 'eat_chatter' || evt.kind === 'shoulder_chatter' ? 1400 : 220;
    const prevMs = this.monkeySfxAtMs.get(rateKey) ?? -Infinity;
    if (now - prevMs < minCooldown) return false;
    this.monkeySfxAtMs.set(rateKey, now);
    this.monkeySfxCount++;
    this.lastMonkeySfxKind = evt.kind;

    const ctx = this.ensureContext();
    if (!ctx) return false;

    const bus: AudioNode = this.birdBusGain ?? ctx.destination;
    const spatialTarget: SpatialEmitterPanGain = {
      emitter: {
        id: evt.monkeyId,
        kind: 'bird-canopy',
        label: 'Temple Macaque Emitter',
        x: evt.x,
        y: evt.y,
        z: evt.z,
        refDistance: 1.8,
        maxDistance: 16.0,
        baseWeight: 1,
        speciesHint: 'bulbul',
      },
      distance: 2.2,
      distanceGain: evt.distanceGain,
      pan: evt.pan,
      weight: 1,
    };
    const { out, cleanup } = this.createLocalizedOut(ctx, bus, spatialTarget);
    const t = ctx.currentTime;
    const gScale = Math.max(0.25, Math.min(1.15, evt.distanceGain));

    const playVocalFormant = (
      offset: number,
      dur: number,
      fStart: number,
      fEnd: number,
      formantHz: number,
      peak: number,
      vibHz = 0,
    ) => {
      const start = t + offset;
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(fStart, start);
      osc.frequency.exponentialRampToValueAtTime(Math.max(80, fEnd), start + dur);

      sub.type = 'triangle';
      sub.frequency.setValueAtTime(fStart * 0.5, start);
      sub.frequency.exponentialRampToValueAtTime(Math.max(45, fEnd * 0.5), start + dur);

      if (vibHz > 0) {
        const lfo = ctx.createOscillator();
        const depth = ctx.createGain();
        lfo.type = 'sine';
        lfo.frequency.value = vibHz;
        depth.gain.value = fStart * 0.08;
        lfo.connect(depth);
        depth.connect(osc.frequency);
        lfo.start(start);
        lfo.stop(start + dur + 0.02);
      }

      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(formantHz, start);
      filt.Q.value = 2.6;

      gain.gain.setValueAtTime(0.0005, start);
      gain.gain.linearRampToValueAtTime(peak * gScale, start + 0.022);
      gain.gain.exponentialRampToValueAtTime(0.0004, start + dur);

      osc.connect(filt);
      sub.connect(filt);
      filt.connect(gain);
      gain.connect(out);
      osc.start(start);
      sub.start(start);
      osc.stop(start + dur + 0.03);
      sub.stop(start + dur + 0.03);
      return osc;
    };

    const playNoiseBurst = (
      offset: number,
      dur: number,
      filterType: BiquadFilterType,
      fStart: number,
      fEnd: number,
      q: number,
      peak: number,
    ) => {
      const start = t + offset;
      const src = ctx.createBufferSource();
      src.buffer = this.createPinkNoiseBuffer(ctx, dur + 0.04);
      const filt = ctx.createBiquadFilter();
      filt.type = filterType;
      filt.frequency.setValueAtTime(fStart, start);
      filt.frequency.exponentialRampToValueAtTime(Math.max(80, fEnd), start + dur);
      filt.Q.value = q;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0006, start);
      gain.gain.linearRampToValueAtTime(peak * gScale, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0004, start + dur);
      src.connect(filt);
      filt.connect(gain);
      gain.connect(out);
      src.start(start);
      src.stop(start + dur + 0.03);
      return src;
    };

    let lastNode: OscillatorNode | AudioBufferSourceNode | null = null;

    if (evt.kind === 'eat_chatter') {
      // Soft two-note curious oo-oo nibbling vocalization + subtle crunch
      playVocalFormant(0.0, 0.11, 410, 520, 920, 0.026);
      lastNode = playVocalFormant(0.14, 0.12, 460, 390, 880, 0.024);
      playNoiseBurst(0.02, 0.06, 'bandpass', 2100, 1400, 1.5, 0.016);
    } else if (evt.kind === 'screech_throw') {
      // Energetic mischievous bark + airy throw whoosh
      playVocalFormant(0.0, 0.13, 620, 1180, 1650, 0.042, 22);
      playVocalFormant(0.14, 0.14, 980, 680, 1420, 0.034);
      lastNode = playNoiseBurst(0.08, 0.18, 'bandpass', 950, 340, 1.1, 0.044);
    } else if (evt.kind === 'banana_splat' || evt.kind === 'peel_splat') {
      // Organic squishy slap + low stone contact thud
      const slapFreq = evt.kind === 'peel_splat' ? 1650 : 1150;
      playNoiseBurst(0.0, 0.11, 'bandpass', slapFreq, 380, 1.4, 0.052);
      lastNode = playVocalFormant(0.0, 0.08, 175, 78, 320, 0.030);
    } else if (evt.kind === 'branch_grab') {
      // Leafy canopy rustle + wood bough flex creak
      playNoiseBurst(0.0, 0.28, 'highpass', 1550, 850, 0.9, 0.055);
      lastNode = playVocalFormant(0.06, 0.16, 290, 210, 620, 0.024);
    } else if (evt.kind === 'shoulder_hop') {
      // Excited joyful double trill as monkey hops onto shoulder
      playVocalFormant(0.0, 0.09, 640, 920, 1480, 0.036, 18);
      playVocalFormant(0.11, 0.12, 780, 1080, 1600, 0.038, 24);
      lastNode = playNoiseBurst(0.01, 0.10, 'lowpass', 720, 260, 0.9, 0.026);
    } else if (evt.kind === 'shoulder_chatter') {
      // Gentle friendly chatter beside your ear
      playVocalFormant(0.0, 0.08, 490, 620, 1050, 0.024);
      lastNode = playVocalFormant(0.11, 0.09, 550, 460, 960, 0.022);
    } else if (evt.kind === 'shoulder_drop') {
      // Playful descending chirp + soft flagstone landing thump
      playVocalFormant(0.0, 0.14, 790, 420, 1180, 0.034);
      lastNode = playNoiseBurst(0.16, 0.12, 'lowpass', 620, 180, 1.0, 0.042);
    }

    if (lastNode) {
      lastNode.onended = cleanup;
    } else {
      cleanup();
    }
    return true;
  }

  public getBirdNestSfxStatus(): {
    count: number;
    lastKind: BirdNestSoundEvent['kind'] | null;
    lastNestId: string | null;
  } {
    return {
      count: this.birdNestSfxCount,
      lastKind: this.lastBirdNestSfxKind,
      lastNestId: this.lastBirdNestId,
    };
  }

  /**
   * Localized 3D HRTF avian nest audio:
   * - nestling_chirp: delicate high-pitched double/triple peep inside moss-and-twig bowl
   * - brooding_coo: soft muted mother dove rumble inside branch fork
   * - twig_settle: crisp layered dry twig rustle as bird lands & settles into cup
   * - nest_flutter: soft airy feather & leaf flutter on departure from nest branch
   */
  public playBirdNestSound(evt: BirdNestSoundEvent): boolean {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const key = `${evt.nestId}:${evt.kind}`;
    const minCooldown =
      evt.kind === 'nestling_chirp' || evt.kind === 'brooding_coo' ? 2200 : 320;
    const prevMs = this.birdNestSfxAtMs.get(key) ?? -Infinity;
    if (now - prevMs < minCooldown) return false;
    this.birdNestSfxAtMs.set(key, now);
    this.birdNestSfxCount++;
    this.lastBirdNestSfxKind = evt.kind;
    this.lastBirdNestId = evt.nestId;

    const ctx = this.ensureContext();
    if (!ctx) return false;

    const bus: AudioNode = this.birdBusGain ?? ctx.destination;
    const spatialTarget: SpatialEmitterPanGain = {
      emitter: {
        id: evt.nestId,
        kind: 'bird-canopy',
        label: 'Courtyard Bird Nest Emitter',
        x: evt.x,
        y: evt.y,
        z: evt.z,
        refDistance: 1.6,
        maxDistance: 15.0,
        baseWeight: 1,
        speciesHint: 'dove',
      },
      distance: 2.0,
      distanceGain: evt.distanceGain,
      pan: evt.pan,
      weight: 1,
    };
    const { out, cleanup } = this.createLocalizedOut(ctx, bus, spatialTarget);
    const t = ctx.currentTime;
    const gScale = Math.max(0.22, Math.min(1.15, evt.distanceGain));

    let lastNode: OscillatorNode | AudioBufferSourceNode | null = null;

    if (evt.kind === 'nestling_chirp') {
      const notes = [0.0, 0.11, 0.24];
      notes.forEach((off, idx) => {
        const start = t + off;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const baseF = 2450 + idx * 180;
        osc.frequency.setValueAtTime(baseF, start);
        osc.frequency.exponentialRampToValueAtTime(baseF * 1.32, start + 0.032);
        osc.frequency.exponentialRampToValueAtTime(baseF * 0.92, start + 0.075);
        gain.gain.setValueAtTime(0.0004, start);
        gain.gain.linearRampToValueAtTime(0.024 * gScale, start + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0004, start + 0.082);
        osc.connect(gain);
        gain.connect(out);
        osc.start(start);
        osc.stop(start + 0.095);
        lastNode = osc;
      });
    } else if (evt.kind === 'brooding_coo') {
      const syllables = [
        { off: 0.0, dur: 0.24, f0: 430, f1: 375 },
        { off: 0.29, dur: 0.34, f0: 460, f1: 350 },
      ];
      syllables.forEach((s) => {
        const start = t + s.off;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(s.f0, start);
        osc.frequency.exponentialRampToValueAtTime(s.f1, start + s.dur);
        gain.gain.setValueAtTime(0.0004, start);
        gain.gain.linearRampToValueAtTime(0.025 * gScale, start + 0.045);
        gain.gain.exponentialRampToValueAtTime(0.0004, start + s.dur);
        osc.connect(gain);
        gain.connect(out);
        osc.start(start);
        osc.stop(start + s.dur + 0.03);
        lastNode = osc;
      });
    } else if (evt.kind === 'twig_settle') {
      [0.0, 0.07, 0.15].forEach((off, idx) => {
        const start = t + off;
        const src = ctx.createBufferSource();
        src.buffer = this.createPinkNoiseBuffer(ctx, 0.14);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1750 + idx * 420, start);
        bp.Q.value = 2.2;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0005, start);
        gain.gain.linearRampToValueAtTime(0.036 * gScale, start + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0004, start + 0.09);
        src.connect(bp);
        bp.connect(gain);
        gain.connect(out);
        src.start(start);
        src.stop(start + 0.11);
        lastNode = src;
      });
    } else {
      // nest_flutter
      const src = ctx.createBufferSource();
      src.buffer = this.createPinkNoiseBuffer(ctx, 0.28);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1280, t);
      bp.frequency.exponentialRampToValueAtTime(2150, t + 0.18);
      bp.Q.value = 1.25;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0006, t);
      gain.gain.linearRampToValueAtTime(0.042 * gScale, t + 0.028);
      gain.gain.exponentialRampToValueAtTime(0.0004, t + 0.24);
      src.connect(bp);
      bp.connect(gain);
      gain.connect(out);
      src.start(t);
      src.stop(t + 0.26);
      lastNode = src;
    }

    if (lastNode) {
      lastNode.onended = cleanup;
    } else {
      cleanup();
    }
    return true;
  }

  public getTreeSfxStatus(): {
    count: number;
    lastKind: TreeSoundEvent['kind'] | null;
    lastTreeId: string | null;
  } {
    return {
      count: this.treeSfxCount,
      lastKind: this.lastTreeSfxKind,
      lastTreeId: this.lastTreeId,
    };
  }

  /**
   * Localized 3D HRTF Chautara Sacred Tree acoustics:
   * - canopy_breeze: shimmering wind sweep through layered compound leaflets
   * - branch_creak: warm resonant hardwood bough flex under breeze or macaque weight
   * - fruit_rustle: dense clustered leaf & pendulous Rudraksha/Bel fruit rattle
   */
  public playTreeInteractionSound(evt: TreeSoundEvent): boolean {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const key = `${evt.treeId}:${evt.kind}`;
    const minCooldown = evt.kind === 'canopy_breeze' ? 2400 : 350;
    const prevMs = this.treeSfxAtMs.get(key) ?? -Infinity;
    if (now - prevMs < minCooldown) return false;
    this.treeSfxAtMs.set(key, now);
    this.treeSfxCount++;
    this.lastTreeSfxKind = evt.kind;
    this.lastTreeId = evt.treeId;

    const ctx = this.ensureContext();
    if (!ctx) return false;

    const bus: AudioNode = this.birdBusGain ?? ctx.destination;
    const spatialTarget: SpatialEmitterPanGain = {
      emitter: {
        id: evt.treeId,
        kind: 'leaf-rustle',
        label: `Chautara ${evt.species} Canopy`,
        x: evt.x,
        y: evt.y,
        z: evt.z,
        refDistance: 2.5,
        maxDistance: 18.0,
        baseWeight: 1,
        speciesHint: 'pipal-tree',
      },
      distance: 2.5,
      distanceGain: evt.distanceGain,
      pan: evt.pan,
      weight: 1,
    };
    const { out, cleanup } = this.createLocalizedOut(ctx, bus, spatialTarget);
    const t = ctx.currentTime;
    const gScale = Math.max(0.2, Math.min(1.15, evt.distanceGain * (0.72 + evt.windStrength * 0.28)));

    let lastNode: OscillatorNode | AudioBufferSourceNode | null = null;

    if (evt.kind === 'canopy_breeze') {
      const src = ctx.createBufferSource();
      src.buffer = this.createPinkNoiseBuffer(ctx, 0.55);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1150, t);
      bp.frequency.exponentialRampToValueAtTime(2200, t + 0.22);
      bp.frequency.exponentialRampToValueAtTime(1320, t + 0.48);
      bp.Q.value = 1.1;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0006, t);
      gain.gain.linearRampToValueAtTime(0.036 * gScale, t + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.0004, t + 0.50);
      src.connect(bp);
      bp.connect(gain);
      gain.connect(out);
      src.start(t);
      src.stop(t + 0.53);
      lastNode = src;
    } else if (evt.kind === 'branch_creak') {
      const osc = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(145, t);
      osc.frequency.exponentialRampToValueAtTime(102, t + 0.24);
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(340, t);
      filt.Q.value = 3.2;
      gain.gain.setValueAtTime(0.0005, t);
      gain.gain.linearRampToValueAtTime(0.026 * gScale, t + 0.045);
      gain.gain.exponentialRampToValueAtTime(0.0004, t + 0.28);
      osc.connect(filt);
      filt.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.31);
      // Leafy follow-through
      const src = ctx.createBufferSource();
      src.buffer = this.createPinkNoiseBuffer(ctx, 0.26);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(1500, t);
      const rGain = ctx.createGain();
      rGain.gain.setValueAtTime(0.0005, t);
      rGain.gain.linearRampToValueAtTime(0.034 * gScale, t + 0.035);
      rGain.gain.exponentialRampToValueAtTime(0.0004, t + 0.24);
      src.connect(hp);
      hp.connect(rGain);
      rGain.connect(out);
      src.start(t);
      src.stop(t + 0.26);
      lastNode = src;
    } else {
      // fruit_rustle
      const src = ctx.createBufferSource();
      src.buffer = this.createPinkNoiseBuffer(ctx, 0.34);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(1650, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0006, t);
      gain.gain.linearRampToValueAtTime(0.046 * gScale, t + 0.032);
      gain.gain.exponentialRampToValueAtTime(0.0004, t + 0.30);
      src.connect(hp);
      hp.connect(gain);
      gain.connect(out);
      src.start(t);
      src.stop(t + 0.32);

      // Soft woody drupe/bel tap
      const tapFreq = evt.species === 'bel' ? 320 : 620;
      const tap = ctx.createOscillator();
      const tapG = ctx.createGain();
      tap.type = 'triangle';
      tap.frequency.setValueAtTime(tapFreq, t + 0.04);
      tap.frequency.exponentialRampToValueAtTime(tapFreq * 0.72, t + 0.10);
      tapG.gain.setValueAtTime(0.0005, t + 0.04);
      tapG.gain.linearRampToValueAtTime(0.018 * gScale, t + 0.05);
      tapG.gain.exponentialRampToValueAtTime(0.0004, t + 0.11);
      tap.connect(tapG);
      tapG.connect(out);
      tap.start(t + 0.04);
      tap.stop(t + 0.12);
      lastNode = src;
    }

    if (lastNode) {
      lastNode.onended = cleanup;
    } else {
      cleanup();
    }
    return true;
  }

  public playFootstep(surface: FootstepSurfaceKind = 'stone'): void {
    const now = performance.now();
    if (now - this.lastStepTime < 250) return;
    this.lastStepTime = now;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    if (surface === 'grass') {
      const buf = this.createPinkNoiseBuffer(ctx, 0.09);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1150 + Math.random() * 350, t);
      bp.Q.value = 1.4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.028, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
      src.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      src.start(t);
      src.stop(t + 0.085);
      this.playTone(88 + Math.random() * 14, 0.045, 'sine', 0.024);
    } else if (surface === 'wood') {
      const pitch = 108 + (Math.random() - 0.5) * 16;
      this.playTone(pitch, 0.07, 'triangle', 0.046);
      this.playTone(pitch * 1.92, 0.04, 'sine', 0.018);
    } else if (surface === 'snow' || surface === 'ice') {
      const buf = this.createPinkNoiseBuffer(ctx, 0.11);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime((surface === 'ice' ? 2800 : 1850) + Math.random() * 480, t);
      bp.Q.value = surface === 'ice' ? 2.4 : 1.1;
      const g = ctx.createGain();
      g.gain.setValueAtTime(surface === 'ice' ? 0.036 : 0.042, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
      src.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      src.start(t);
      src.stop(t + 0.105);
      if (surface === 'ice') {
        this.playTone(1650 + Math.random() * 220, 0.035, 'triangle', 0.016);
      }
    } else if (surface === 'water') {
      const buf = this.createPinkNoiseBuffer(ctx, 0.16);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(950 + Math.random() * 450, t);
      bp.frequency.exponentialRampToValueAtTime(380, t + 0.14);
      bp.Q.value = 1.05;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.055, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      src.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      src.start(t);
      src.stop(t + 0.155);
      this.playTone(320 + Math.random() * 140, 0.045, 'sine', 0.018);
      this.playTone(540 + Math.random() * 180, 0.032, 'sine', 0.012);
    } else {
      const pitch = 148 + (Math.random() - 0.5) * 24;
      this.playTone(pitch, 0.048, 'triangle', 0.036);
      this.playTone(860 + Math.random() * 180, 0.02, 'sine', 0.01);
    }
  }

  public playJump(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const t = ctx.currentTime;
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.16);
    gain.gain.setValueAtTime(0.06, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.19);
  }

  /**
   * Realistic cast-bronze Nepali Ghanta temple bell synthesis:
   * metallic clapper strike transient + inharmonic bell overtones + warm long resonance.
   */
  public playTempleBell(gainScale = 1, pitchScale = 1): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const volScale = Math.max(0.15, Math.min(1.2, gainScale));
    const f0 = 330 * pitchScale;

    const masterFilter = ctx.createBiquadFilter();
    masterFilter.type = 'lowpass';
    masterFilter.frequency.setValueAtTime(4200, t);
    masterFilter.frequency.exponentialRampToValueAtTime(1400, t + 2.4);
    masterFilter.connect(ctx.destination);

    const strikeOsc = ctx.createOscillator();
    const strikeGain = ctx.createGain();
    strikeOsc.type = 'triangle';
    strikeOsc.frequency.setValueAtTime(f0 * 6.85, t);
    strikeOsc.frequency.exponentialRampToValueAtTime(f0 * 4.9, t + 0.045);
    strikeGain.gain.setValueAtTime(0.075 * volScale, t);
    strikeGain.gain.exponentialRampToValueAtTime(0.0005, t + 0.06);
    strikeOsc.connect(strikeGain);
    strikeGain.connect(masterFilter);
    strikeOsc.start(t);
    strikeOsc.stop(t + 0.07);

    const partials: Array<{ ratio: number; amp: number; decay: number; detune: number }> = [
      { ratio: 0.5, amp: 0.052, decay: 3.9, detune: 0.0 },
      { ratio: 1.0, amp: 0.088, decay: 3.2, detune: -0.9 },
      { ratio: 1.003, amp: 0.048, decay: 3.1, detune: 1.1 },
      { ratio: 1.196, amp: 0.042, decay: 2.4, detune: 0.5 },
      { ratio: 1.505, amp: 0.032, decay: 1.9, detune: -0.6 },
      { ratio: 2.0, amp: 0.056, decay: 2.0, detune: 0.8 },
      { ratio: 2.756, amp: 0.028, decay: 1.25, detune: -1.2 },
      { ratio: 4.07, amp: 0.018, decay: 0.72, detune: 1.4 },
    ];

    for (const p of partials) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f0 * p.ratio + p.detune, t);
      gain.gain.setValueAtTime(0.0005, t);
      gain.gain.linearRampToValueAtTime(p.amp * volScale, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0004, t + p.decay);
      osc.connect(gain);
      gain.connect(masterFilter);
      osc.start(t);
      osc.stop(t + p.decay + 0.05);
    }
  }

  public playBellChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.currentZone === 'temple-courtyard') {
      this.playTempleBell(0.75, 1.15);
      return;
    }
    if (this.currentZone === 'peace-garden') {
      this.triggerTibetanSingingBowl(ctx, 0.95);
      this.triggerSoftTempleChimes(ctx, 0.85, 'bodhi-zen');
      return;
    }
    this.playTone(528, 0.75, 'sine', 0.065);
    this.playTone(792, 0.58, 'sine', 0.035);
    this.playTone(1056, 0.42, 'sine', 0.018);
  }

  /**
   * Plays a subtle, unique 3D-spatialized harmonic approach cue when the traveler enters
   * the outer approach radius of an unexplored landmark for the first time.
   */
  public playLandmarkApproachCue(
    landmarkId: string,
    targetPos: { x: number; y: number; z: number },
    cueRadius: number,
    listener?: SpatialListenerPose,
  ): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return false;

    if (listener) {
      this.syncListenerPose(ctx, listener);
    }

    const spec =
      LANDMARK_APPROACH_CUE_SPECS[landmarkId] ?? LANDMARK_APPROACH_CUE_SPECS['recruiter-beacon'];
    const panGain = listener
      ? computeLandmarkApproachCuePanAndGain(
          listener.x,
          listener.z,
          listener.forwardX,
          listener.forwardZ,
          targetPos.x,
          targetPos.z,
          cueRadius,
        )
      : { pan: 0, distanceGain: 0.75, distance: cueRadius * 0.5 };

    const spatialTarget: SpatialEmitterPanGain = {
      emitter: {
        id: `approach-${landmarkId}`,
        kind: 'bird-canopy',
        label: spec.motifName,
        x: targetPos.x,
        y: targetPos.y,
        z: targetPos.z,
        refDistance: 8,
        maxDistance: Math.max(48, cueRadius * 1.5),
        baseWeight: 1,
        speciesHint: 'bulbul',
      },
      distance: panGain.distance,
      distanceGain: panGain.distanceGain,
      pan: panGain.pan,
      weight: 1,
    };

    const { out, cleanup } = this.createLocalizedOut(ctx, ctx.destination, spatialTarget);
    const t = ctx.currentTime;
    const peakGain = spec.baseGain * (0.65 + panGain.distanceGain * 0.45);
    let lastOsc: OscillatorNode | null = null;

    for (let i = 0; i < spec.notesHz.length; i++) {
      const start = t + i * spec.stepSec;
      const freq = spec.notesHz[i];
      const dur = spec.noteDurSec;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = spec.waveType;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0004, start);
      gain.gain.linearRampToValueAtTime(peakGain * (1 - i * 0.08), start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0003, start + dur);
      osc.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + dur + 0.04);

      const shimmer = ctx.createOscillator();
      const shimmerGain = ctx.createGain();
      shimmer.type = 'sine';
      shimmer.frequency.setValueAtTime(freq * spec.shimmerRatio, start);
      shimmerGain.gain.setValueAtTime(0.0003, start);
      shimmerGain.gain.linearRampToValueAtTime(peakGain * 0.24, start + 0.018);
      shimmerGain.gain.exponentialRampToValueAtTime(0.0002, start + dur * 0.58);
      shimmer.connect(shimmerGain);
      shimmerGain.connect(out);
      shimmer.start(start);
      shimmer.stop(start + dur * 0.62);

      lastOsc = osc;
    }

    if (lastOsc) {
      lastOsc.onended = cleanup;
    } else {
      cleanup();
    }

    this.lastApproachCueLandmarkId = landmarkId;
    this.lastApproachCueMotifName = spec.motifName;
    this.lastApproachCuePan = panGain.pan;
    this.approachCueCount++;
    return true;
  }

  public getApproachCueStatus(): LandmarkApproachCueStatus {
    return {
      lastLandmarkId: this.lastApproachCueLandmarkId,
      lastMotifName: this.lastApproachCueMotifName,
      lastPan: this.lastApproachCuePan,
      cueCount: this.approachCueCount,
    };
  }

  public playPrayerWheelSpin(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // 1. Tactile brass spindle ratchet catches (3 fast ascending ticks as the Mani drum accelerates)
    for (let i = 0; i < 3; i++) {
      const clickT = t + i * 0.048;
      const clickOsc = ctx.createOscillator();
      const clickGain = ctx.createGain();
      clickOsc.type = 'triangle';
      clickOsc.frequency.setValueAtTime(1180 + i * 240, clickT);
      clickOsc.frequency.exponentialRampToValueAtTime(520, clickT + 0.028);
      clickGain.gain.setValueAtTime(0.001, clickT);
      clickGain.gain.linearRampToValueAtTime(0.022 * (1 - i * 0.18), clickT + 0.005);
      clickGain.gain.exponentialRampToValueAtTime(0.0004, clickT + 0.036);
      clickOsc.connect(clickGain);
      clickGain.connect(ctx.destination);
      clickOsc.start(clickT);
      clickOsc.stop(clickT + 0.042);
    }

    // 2. Resonant Tibetan bronze singing-bowl harmonic overtones with warm amplitude shimmer
    const harmonics: Array<{ freq: number; gain: number; decay: number; detune?: number }> = [
      { freq: 293.66, gain: 0.034, decay: 1.45 }, // D4 warm bronze fundamental
      { freq: 295.4, gain: 0.022, decay: 1.38 }, // Gentle acoustic bowl shimmer beat (~1.7 Hz)
      { freq: 440.0, gain: 0.018, decay: 1.25 }, // A4 sacred fifth
      { freq: 587.33, gain: 0.014, decay: 1.05 }, // D5 octave chime
      { freq: 880.0, gain: 0.008, decay: 0.72 }, // High brass overtone
    ];
    for (const h of harmonics) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(h.freq, t);
      gain.gain.setValueAtTime(0.0006, t);
      gain.gain.linearRampToValueAtTime(h.gain, t + 0.055);
      gain.gain.exponentialRampToValueAtTime(0.0003, t + h.decay);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + h.decay + 0.04);
    }
  }

  private ritualOfferingSoundCount = 0;

  public getRitualOfferingSoundCount(): number {
    return this.ritualOfferingSoundCount;
  }

  public playRitualButterLampOffering(litCount = 1): void {
    this.ritualOfferingSoundCount += 1;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // 1. Soft warm ghee-wick ignition breath (filtered pink noise sweep)
    const puffBuf = this.createPinkNoiseBuffer(ctx, 0.28);
    const puffSrc = ctx.createBufferSource();
    puffSrc.buffer = puffBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(580, t);
    bp.frequency.exponentialRampToValueAtTime(1480, t + 0.16);
    bp.Q.value = 1.4;
    const puffGain = ctx.createGain();
    puffGain.gain.setValueAtTime(0.001, t);
    puffGain.gain.linearRampToValueAtTime(0.036, t + 0.04);
    puffGain.gain.exponentialRampToValueAtTime(0.0005, t + 0.26);
    puffSrc.connect(bp);
    bp.connect(puffGain);
    puffGain.connect(ctx.destination);
    puffSrc.start(t);
    puffSrc.stop(t + 0.28);

    // 2. Deep healing singing-bowl & harmonic bell meditation chord (174 Hz Solfeggio + C4/G4/C5/G5)
    // Gentle ascending pentatonic shimmer as additional lamps are lit (0..7)
    const stepRatio = Math.pow(2, ((Math.max(0, litCount - 1) % 8) * 1.0) / 24);
    const partials: Array<{ freq: number; gain: number; decay: number; delay: number }> = [
      { freq: 174.0, gain: 0.042, decay: 3.6, delay: 0.02 },
      { freq: 175.35, gain: 0.030, decay: 3.5, delay: 0.02 }, // 1.35 Hz warm acoustic beating
      { freq: 261.63 * stepRatio, gain: 0.026, decay: 3.1, delay: 0.05 },
      { freq: 392.0 * stepRatio, gain: 0.019, decay: 2.7, delay: 0.08 },
      { freq: 523.25 * stepRatio, gain: 0.014, decay: 2.2, delay: 0.11 },
      { freq: 783.99 * stepRatio, gain: 0.008, decay: 1.55, delay: 0.14 },
    ];

    for (const p of partials) {
      const startAt = t + p.delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.freq, startAt);
      gain.gain.setValueAtTime(0.0004, startAt);
      gain.gain.linearRampToValueAtTime(p.gain, startAt + 0.09);
      gain.gain.exponentialRampToValueAtTime(0.0003, startAt + p.decay);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startAt);
      osc.stop(startAt + p.decay + 0.05);
    }
  }

  public playPashupatiShankhaBlessing(): void {
    this.ritualOfferingSoundCount += 1;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    // Resonant Shankha (conch) harmonic drone + gentle bronze handbell shimmer
    const conchFreqs = [
      { f: 146.83, g: 0.048, dur: 1.9 },
      { f: 293.66, g: 0.028, dur: 1.75 },
      { f: 440.0, g: 0.015, dur: 1.45 },
      { f: 587.33, g: 0.009, dur: 1.2 },
    ];
    for (const c of conchFreqs) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(c.f * 0.96, t);
      osc.frequency.linearRampToValueAtTime(c.f, t + 0.18);
      gain.gain.setValueAtTime(0.0005, t);
      gain.gain.linearRampToValueAtTime(c.g, t + 0.16);
      gain.gain.exponentialRampToValueAtTime(0.0004, t + c.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + c.dur + 0.05);
    }
    this.playTone(880, 0.35, 'sine', 0.025);
  }

  public playBagmatiAaratiRitual(): void {
    this.ritualOfferingSoundCount += 1;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    // Ceremonial twin Aarati handbells + deep temple gong + warm flame breath
    const bellChords = [
      { f: 130.81, g: 0.052, dur: 2.8, delay: 0.0 },
      { f: 261.63, g: 0.032, dur: 2.4, delay: 0.04 },
      { f: 523.25, g: 0.022, dur: 1.8, delay: 0.08 },
      { f: 659.25, g: 0.018, dur: 1.5, delay: 0.16 },
      { f: 783.99, g: 0.016, dur: 1.3, delay: 0.24 },
      { f: 1046.5, g: 0.012, dur: 1.0, delay: 0.32 },
    ];
    for (const b of bellChords) {
      const st = t + b.delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(b.f, st);
      gain.gain.setValueAtTime(0.0005, st);
      gain.gain.linearRampToValueAtTime(b.g, st + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.0003, st + b.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(st);
      osc.stop(st + b.dur + 0.05);
    }
  }

  public playBoudhaKoraWaveChimes(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const notes = [528.0, 660.0, 792.0, 1056.0, 1320.0];
    notes.forEach((f, idx) => {
      const st = t + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, st);
      gain.gain.setValueAtTime(0.0004, st);
      gain.gain.linearRampToValueAtTime(0.024, st + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0003, st + 0.85);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(st);
      osc.stop(st + 0.9);
    });
  }

  public playTibetanSingingBowl(): void {
    this.ritualOfferingSoundCount += 1;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const partials = [
      { f: 174.0, g: 0.048, dur: 4.1, delay: 0.0 },
      { f: 175.4, g: 0.034, dur: 4.0, delay: 0.0 },
      { f: 348.0, g: 0.026, dur: 3.4, delay: 0.02 },
      { f: 522.0, g: 0.017, dur: 2.6, delay: 0.04 },
      { f: 870.0, g: 0.009, dur: 1.9, delay: 0.06 },
    ];
    for (const p of partials) {
      const st = t + p.delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.f, st);
      gain.gain.setValueAtTime(0.0004, st);
      gain.gain.linearRampToValueAtTime(p.g, st + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0003, st + p.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(st);
      osc.stop(st + p.dur + 0.05);
    }
  }

  public playSuspensionBridgeCreak(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(92, t);
    osc.frequency.exponentialRampToValueAtTime(74, t + 0.34);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 320;
    g.gain.setValueAtTime(0.0008, t);
    g.gain.linearRampToValueAtTime(0.022, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0004, t + 0.38);
    osc.connect(lp);
    lp.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.4);
  }

  public playButterTeaWarmup(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.triggerSoftTempleChimes(ctx, 0.7, 'bodhi-zen');
    this.playTone(392, 0.48, 'sine', 0.035);
    this.playTone(587.33, 0.55, 'sine', 0.026);
  }

  public playTelescopeClick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(760, 0.055, 'triangle', 0.042);
    this.playTone(1140, 0.045, 'sine', 0.024);
  }

  public playSummitVictoryChord(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.triggerTibetanSingingBowl(ctx, 1.0);
    const t = ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((f, idx) => {
      const st = t + idx * 0.075;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, st);
      g.gain.setValueAtTime(0.0005, st);
      g.gain.linearRampToValueAtTime(0.028, st + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0004, st + 2.2);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(st);
      osc.stop(st + 2.3);
    });
  }

  public playClick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(640, 0.06, 'sine', 0.045);
  }

  public playPropBump(): void {
    this.playPropImpact('crate', 0.8);
  }

  public playPropImpact(kind: string, intensity = 1.0): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const vol = Math.max(0.015, Math.min(0.09, 0.052 * intensity));
    if (kind === 'pot') {
      const f = 320 + Math.random() * 80;
      this.playTone(f, 0.11, 'sine', vol);
      this.playTone(f * 1.52, 0.07, 'triangle', vol * 0.55);
    } else if (kind === 'case') {
      const f = 410 + Math.random() * 90;
      this.playTone(f, 0.08, 'triangle', vol * 0.9);
      this.playTone(f * 2.2, 0.05, 'sine', vol * 0.4);
    } else if (kind === 'block' || kind === 'cairn') {
      const f = 135 + Math.random() * 35;
      this.playTone(f, 0.085, 'triangle', vol * 1.1);
      this.playTone(f * 1.85, 0.04, 'sine', vol * 0.45);
    } else if (kind === 'ball') {
      const f = 185 + Math.random() * 40;
      this.playTone(f, 0.12, 'sine', vol);
    } else {
      const f = 195 + (Math.random() - 0.5) * 45;
      this.playTone(f, 0.075, 'triangle', vol);
      this.playTone(f * 2.1, 0.035, 'sine', vol * 0.35);
    }
  }

  public playWaterSplash(intensity = 1.0): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const vol = Math.max(0.02, Math.min(0.11, 0.065 * intensity));
    const buf = this.createPinkNoiseBuffer(ctx, 0.24);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1250, t);
    bp.frequency.exponentialRampToValueAtTime(480, t + 0.22);
    bp.Q.value = 0.95;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.23);
    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start(t);
    src.stop(t + 0.24);
    this.playTone(540 + Math.random() * 180, 0.09, 'sine', vol * 0.35);
  }

  public playFoliageRustle(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const buf = this.createPinkNoiseBuffer(ctx, 0.22);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(1400, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.004, t);
    g.gain.linearRampToValueAtTime(0.042, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.21);
    src.connect(hp);
    hp.connect(g);
    g.connect(ctx.destination);
    src.start(t);
    src.stop(t + 0.22);
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = ctx.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  public dispose(): void {
    for (const node of [
      this.windNoiseSrc,
      this.windLfo,
      this.rustleLfo,
      this.flagFlutterLfo,
    ]) {
      if (node) {
        try {
          node.stop();
        } catch {
          // ignore if already stopped
        }
      }
    }
    if (this.ctx) {
      this.ctx.close().catch(() => undefined);
      this.ctx = null;
    }
    this.lumbiniBirdBus = null;
    this.lumbiniRustleBus = null;
    this.forestBirdBus = null;
    this.lumbiniCricketBus = null;
    this.leafRustleBuffer = null;
    this.lumbiniSpatialState = null;
    this.forestBirdState = null;
    this.lumbiniCricketState = null;
    this.pendingLeafBurstEmitter = null;
    this.lastApproachCueLandmarkId = null;
    this.lastApproachCueMotifName = null;
    this.lastApproachCuePan = 0;
    this.approachCueCount = 0;
    this.ambientBirdChirpCount = 0;
    this.lastAmbientChirpHour = null;
    this.lastDawnMorningFactor = 0;
    this.monkeySfxAtMs.clear();
    this.monkeySfxCount = 0;
    this.lastMonkeySfxKind = null;
    this.birdNestSfxAtMs.clear();
    this.birdNestSfxCount = 0;
    this.lastBirdNestSfxKind = null;
    this.lastBirdNestId = null;
    this.treeSfxAtMs.clear();
    this.treeSfxCount = 0;
    this.lastTreeSfxKind = null;
    this.lastTreeId = null;
    this.windStarted = false;
  }
}

export const soundEngine = new SoundEngine();
