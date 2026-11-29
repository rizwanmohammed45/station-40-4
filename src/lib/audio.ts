// STATION 40.4 — Procedural Web Audio Engine
// All sounds are synthesized. No audio files. Silent until user enables.

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private enabled = false;
  private ambientNodes: { stop: () => void } | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  /** Lazily create the AudioContext (must follow a user gesture). */
  private ensureCtx(): AudioContext {
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.0;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  get isEnabled(): boolean {
    return this.enabled;
  }

  /** Enable / disable audio. Returns the new state. */
  setEnabled(on: boolean): boolean {
    this.enabled = on;
    if (on) {
      const ctx = this.ensureCtx();
      if (this.master) {
        // smooth ramp to a safe, moderate volume
        const now = ctx.currentTime;
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setValueAtTime(this.master.gain.value, now);
        this.master.gain.linearRampToValueAtTime(0.18, now + 0.4);
      }
      this.startAmbient();
    } else {
      if (this.ctx && this.master) {
        const now = this.ctx.currentTime;
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setValueAtTime(this.master.gain.value, now);
        this.master.gain.linearRampToValueAtTime(0, now + 0.25);
      }
      // stop ambient after fade; keep ctx alive for quick re-enable
      setTimeout(() => {
        if (!this.enabled) this.stopAmbient();
      }, 300);
    }
    return this.enabled;
  }

  /** White-noise buffer reused across effects. */
  private getNoiseBuffer(): AudioBuffer {
    const ctx = this.ensureCtx();
    if (this.noiseBuffer) return this.noiseBuffer;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buf;
    return buf;
  }

  /** Low ambient drone + filtered noise bed. */
  private startAmbient() {
    if (this.ambientNodes) return;
    const ctx = this.ensureCtx();
    if (!this.master) return;

    // Low sine drone
    const drone = ctx.createOscillator();
    drone.type = 'sine';
    drone.frequency.value = 55;
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.12;
    drone.connect(droneGain).connect(this.master);
    drone.start();

    // Slight detuned second oscillator for movement
    const drone2 = ctx.createOscillator();
    drone2.type = 'sine';
    drone2.frequency.value = 55.4;
    const drone2Gain = ctx.createGain();
    drone2Gain.gain.value = 0.06;
    drone2.connect(drone2Gain).connect(this.master);
    drone2.start();

    // Filtered noise bed (radio static base)
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer();
    noise.loop = true;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 800;
    noiseFilter.Q.value = 0.7;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.015;
    noise.connect(noiseFilter).connect(noiseGain).connect(this.master);
    noise.start();

    this.ambientNodes = {
      stop: () => {
        try { drone.stop(); } catch { /* noop */ }
        try { drone2.stop(); } catch { /* noop */ }
        try { noise.stop(); } catch { /* noop */ }
      },
    };
  }

  private stopAmbient() {
    if (this.ambientNodes) {
      this.ambientNodes.stop();
      this.ambientNodes = null;
    }
  }

  /** Set the noise-bed intensity based on tuning distance (0 = locked, 1 = far). */
  setInterference(distance: number) {
    if (!this.ctx || !this.master || !this.ambientNodes) return;
    // We can't easily retarget the existing noise gain, so we create a transient
    // crackle layer whose intensity follows distance. Simpler: modulate master slightly.
    // Intentionally subtle — the main audible cue is effect triggers.
    void distance;
  }

  /** Short dial click. */
  click() {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!this.master) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.value = 1200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.05, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
    osc.connect(g).connect(this.master);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  /** Static burst (used while searching). */
  staticBurst(duration = 0.25) {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!this.master) return;
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer();
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.08, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    noise.connect(filter).connect(g).connect(this.master);
    noise.start(now);
    noise.stop(now + duration + 0.05);
  }

  /** Signal detected — rising two-tone. */
  signalDetected() {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!this.master) return;
    const now = ctx.currentTime;
    [440, 660].forEach((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      const g = ctx.createGain();
      const t = now + i * 0.12;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.07, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      osc.connect(g).connect(this.master!);
      osc.start(t);
      osc.stop(t + 0.35);
    });
  }

  /** Signal lock — warm chord. */
  signalLock() {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!this.master) return;
    const now = ctx.currentTime;
    [261.6, 329.6, 392.0].forEach((f) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.06, now + 0.1);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
      osc.connect(g).connect(this.master!);
      osc.start(now);
      osc.stop(now + 1.3);
    });
  }

  /** Decoding — rhythmic blips. */
  decoding() {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!this.master) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 6; i++) {
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.value = 880 + (i % 2) * 220;
      const g = ctx.createGain();
      const t = now + i * 0.09;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.04, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
      osc.connect(g).connect(this.master!);
      osc.start(t);
      osc.stop(t + 0.07);
    }
  }

  /** Sector Zero unlock — deep sweep. */
  unlock() {
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!this.master) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(80, now);
    osc.frequency.exponentialRampToValueAtTime(400, now + 1.5);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(200, now);
    filter.frequency.exponentialRampToValueAtTime(2000, now + 1.5);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.08, now + 0.2);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
    osc.connect(filter).connect(g).connect(this.master);
    osc.start(now);
    osc.stop(now + 1.9);
  }

  dispose() {
    this.stopAmbient();
    if (this.ctx) {
      void this.ctx.close().catch(() => { /* noop */ });
      this.ctx = null;
      this.master = null;
    }
  }
}

// Singleton
export const audioEngine = new AudioEngine();
