export type HapticPattern =
  | 'selection'
  | 'detent'
  | 'navigation'
  | 'success'
  | 'boundary';

const HAPTIC_STORAGE_KEY = 'aashish_3d_tactile_feedback_v1';

class TactileHaptics {
  private audioCtx: AudioContext | null = null;
  private enabled: boolean;

  constructor() {
    this.enabled = true;
    try {
      if (typeof window !== 'undefined') {
        const stored = window.localStorage.getItem(HAPTIC_STORAGE_KEY);
        if (stored === '0') this.enabled = false;
      }
    } catch {
      // Ignore storage failures
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(HAPTIC_STORAGE_KEY, next ? '1' : '0');
      }
    } catch {
      // Ignore storage failures
    }
    if (next) {
      this.trigger('selection');
    }
  }

  private prefersReducedMotion(): boolean {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioCtx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) {
        this.audioCtx = new Ctx();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => undefined);
    }
    return this.audioCtx;
  }

  /**
   * Fires physical device vibration (where supported) paired with a crisp
   * sub-5ms Taptic-style acoustic micro-click when tactile feedback is active.
   */
  public trigger(pattern: HapticPattern = 'selection'): void {
    if (!this.enabled) return;

    // 1. Hardware Vibration API (Android / supported mobile browsers)
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        const vibMap: Record<HapticPattern, number | number[]> = {
          selection: 8,
          detent: [10, 16, 6],
          navigation: 12,
          success: [10, 22, 14],
          boundary: [7, 14, 7],
        };
        navigator.vibrate(vibMap[pattern]);
      } catch {
        // Ignore blocked vibration calls
      }
    }

    // 2. Micro-acoustic tactile transient (desktop + iOS Safari fallback feel)
    if (this.prefersReducedMotion()) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const specMap: Record<
        HapticPattern,
        { freqStart: number; freqEnd: number; dur: number; gain: number; type: OscillatorType }
      > = {
        selection: { freqStart: 540, freqEnd: 170, dur: 0.012, gain: 0.028, type: 'sine' },
        detent: { freqStart: 620, freqEnd: 190, dur: 0.014, gain: 0.032, type: 'triangle' },
        navigation: { freqStart: 460, freqEnd: 150, dur: 0.015, gain: 0.03, type: 'sine' },
        success: { freqStart: 780, freqEnd: 1040, dur: 0.028, gain: 0.026, type: 'sine' },
        boundary: { freqStart: 280, freqEnd: 130, dur: 0.018, gain: 0.024, type: 'sine' },
      };
      const spec = specMap[pattern];

      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const amp = ctx.createGain();

      osc.type = spec.type;
      osc.frequency.setValueAtTime(spec.freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(spec.freqEnd, now + spec.dur);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1900, now);

      amp.gain.setValueAtTime(0.0001, now);
      amp.gain.linearRampToValueAtTime(spec.gain, now + 0.0018);
      amp.gain.exponentialRampToValueAtTime(0.0001, now + spec.dur);

      osc.connect(filter);
      filter.connect(amp);
      amp.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + spec.dur + 0.004);
      osc.onended = () => {
        try {
          osc.disconnect();
          filter.disconnect();
          amp.disconnect();
        } catch {
          // Ignore cleanup failure
        }
      };
    } catch {
      // Ignore Web Audio gesture constraints
    }
  }
}

export const tactileHaptics = new TactileHaptics();
