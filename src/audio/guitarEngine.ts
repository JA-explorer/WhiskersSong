// Realistic Web Audio API Karplus-Strong Acoustic Guitar & Cozy Foley Synthesizer
// Supports live playback AND parallel MediaStream capture for WebM video export.

export interface PluckOptions {
  frequency: number;
  velocity?: number; // 0.1 to 1.4
  duration?: number; // seconds
  brightness?: number; // 0.2 (warm nylon) to 0.95 (bright bronze)
  pan?: number; // -1 to 1
  heavy?: boolean; // adds low-end wooden body thump & slap for loud roll
}

export class GuitarAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryGain: GainNode | null = null;
  private wetGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private bodyFilterLow: BiquadFilterNode | null = null;
  private bodyFilterMid: BiquadFilterNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private streamDest: MediaStreamAudioDestinationNode | null = null;
  private muted = false;
  private volume = 0.85;
  private bufferCache = new Map<string, AudioBuffer>();

  public ensureInitialized(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      // Master bus with gentle acoustic glue compression
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 3.5;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.18;

      // Wooden guitar body warmth resonances
      this.bodyFilterLow = this.ctx.createBiquadFilter();
      this.bodyFilterLow.type = 'peaking';
      this.bodyFilterLow.frequency.value = 118;
      this.bodyFilterLow.Q.value = 1.4;
      this.bodyFilterLow.gain.value = 4.2;

      this.bodyFilterMid = this.ctx.createBiquadFilter();
      this.bodyFilterMid.type = 'peaking';
      this.bodyFilterMid.frequency.value = 265;
      this.bodyFilterMid.Q.value = 1.1;
      this.bodyFilterMid.gain.value = 2.4;

      this.dryGain = this.ctx.createGain();
      this.dryGain.gain.value = 0.82;

      this.wetGain = this.ctx.createGain();
      this.wetGain.gain.value = 0.34;

      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = this.createRoomImpulse(this.ctx, 1.85, 2.7);

      // Signal chain
      this.bodyFilterLow.connect(this.bodyFilterMid);
      this.bodyFilterMid.connect(this.dryGain);
      this.bodyFilterMid.connect(this.reverbNode);
      this.reverbNode.connect(this.wetGain);

      this.dryGain.connect(this.compressor);
      this.wetGain.connect(this.compressor);
      this.compressor.connect(this.masterGain);

      // Speakers
      this.masterGain.connect(this.ctx.destination);

      // Recording bus for WebM video export
      this.streamDest = this.ctx.createMediaStreamDestination();
      this.compressor.connect(this.streamDest);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    return this.ctx;
  }

  public getRecordingStream(): MediaStream {
    this.ensureInitialized();
    return this.streamDest!.stream;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
    }
  }

  private createRoomImpulse(ctx: AudioContext, duration: number, decay: number): AudioBuffer {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * duration);
    const impulse = ctx.createBuffer(2, length, rate);

    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let prev = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const env = Math.pow(1 - t, decay);
        // Smooth warm noise for cozy sunlit wooden room
        const white = Math.random() * 2 - 1;
        prev = prev * 0.62 + white * 0.38;
        data[i] = prev * env * 0.55;
      }
    }
    return impulse;
  }

  private synthesizeKarplusStrongBuffer(
    ctx: AudioContext,
    frequency: number,
    duration: number,
    brightness: number,
    heavy: boolean
  ): AudioBuffer {
    const cacheKey = `${frequency.toFixed(1)}_${duration.toFixed(1)}_${brightness.toFixed(2)}_${heavy ? 1 : 0}`;
    const cached = this.bufferCache.get(cacheKey);
    if (cached) return cached;

    const sampleRate = ctx.sampleRate;
    const totalSamples = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, totalSamples, sampleRate);
    const output = buffer.getChannelData(0);

    const exactPeriod = sampleRate / frequency;
    const periodInt = Math.max(2, Math.floor(exactPeriod));
    const frac = exactPeriod - periodInt;

    // Delay line initialization (warm pluck excitation with comb pick-position filtering)
    const ring = new Float32Array(periodInt + 2);
    let lpState = 0;
    const initAlpha = 0.25 + brightness * 0.55;
    for (let i = 0; i < periodInt; i++) {
      const noise = Math.random() * 2 - 1;
      lpState = lpState * (1 - initAlpha) + noise * initAlpha;
      // Gentle cosine window softens harsh click on attack
      const smooth = Math.sin((Math.PI * i) / periodInt);
      ring[i] = lpState * (0.45 + 0.55 * smooth);
    }

    // Pick-position comb filter (sweet acoustic hollow harmonic character at ~23% bridge distance)
    const pickOffset = Math.max(1, Math.floor(periodInt * 0.23));
    const excCopy = new Float32Array(ring);
    for (let i = 0; i < periodInt; i++) {
      ring[i] = excCopy[i] - 0.65 * excCopy[(i + pickOffset) % periodInt];
    }

    // Damping factor scales gently with frequency so bass notes sustain richly & treble sings sweetly
    const baseDecay = heavy ? 0.9978 : frequency < 180 ? 0.9968 : frequency < 400 ? 0.9958 : 0.9942;
    const blend = 0.42 + brightness * 0.16; // averaging filter weight
    let ptr = 0;
    let prevOut = 0;

    for (let i = 0; i < totalSamples; i++) {
      const nextPtr = (ptr + 1) % periodInt;
      const nextNextPtr = (ptr + 2) % periodInt;

      // Fractional delay interpolation for exact concert tuning
      const currSample = ring[ptr] * (1 - frac) + ring[nextPtr] * frac;
      const nextSample = ring[nextPtr] * (1 - frac) + ring[nextNextPtr] * frac;

      // Karplus-Strong low-pass loop filter
      const filtered = (currSample * blend + nextSample * (1 - blend)) * baseDecay;
      ring[ptr] = filtered;

      // Subtle DC blocker & warm soft saturation on loud hits
      let sample = currSample - prevOut * 0.02;
      prevOut = currSample;
      if (heavy) {
        sample = Math.tanh(sample * 1.65) * 0.95;
      }

      // Smooth fade-in (2ms) and fade-out tail (80ms)
      const attackSamples = Math.floor(sampleRate * 0.0025);
      const releaseSamples = Math.floor(sampleRate * 0.08);
      let env = 1;
      if (i < attackSamples) {
        env = i / attackSamples;
      } else if (i > totalSamples - releaseSamples) {
        env = Math.max(0, (totalSamples - i) / releaseSamples);
      }

      output[i] = sample * env;
      ptr = nextPtr;
    }

    // Keep cache bounded
    if (this.bufferCache.size > 64) {
      const firstKey = this.bufferCache.keys().next().value;
      if (firstKey) this.bufferCache.delete(firstKey);
    }
    this.bufferCache.set(cacheKey, buffer);
    return buffer;
  }

  public pluck(options: PluckOptions) {
    const ctx = this.ensureInitialized();
    const {
      frequency,
      velocity = 0.78,
      duration = 2.6,
      brightness = 0.62,
      pan = 0,
      heavy = false,
    } = options;

    const now = ctx.currentTime;
    const buf = this.synthesizeKarplusStrongBuffer(ctx, frequency, duration, brightness, heavy);

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(Math.min(1.5, velocity * (heavy ? 1.15 : 0.85)), now);

    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(Math.max(-0.85, Math.min(0.85, pan)), now);

    src.connect(gain);
    gain.connect(panner);
    panner.connect(this.bodyFilterLow!);
    src.start(now);

    // Optional warm wooden thump for landing or loud bass roll
    if (heavy) {
      const thumpOsc = ctx.createOscillator();
      const thumpGain = ctx.createGain();
      thumpOsc.type = 'sine';
      thumpOsc.frequency.setValueAtTime(115, now);
      thumpOsc.frequency.exponentialRampToValueAtTime(46, now + 0.16);

      thumpGain.gain.setValueAtTime(0.38 * velocity, now);
      thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      thumpOsc.connect(thumpGain);
      thumpGain.connect(this.bodyFilterLow!);
      thumpOsc.start(now);
      thumpOsc.stop(now + 0.25);
    }
  }

  // Strum a multi-note chord with realistic slight arpeggio offset
  public strumChord(frequencies: number[], velocity = 0.85, spreadMs = 28, heavy = false) {
    frequencies.forEach((freq, idx) => {
      window.setTimeout(() => {
        this.pluck({
          frequency: freq,
          velocity: velocity * (1 - idx * 0.05),
          duration: heavy ? 3.5 : 2.8,
          brightness: heavy ? 0.72 : 0.65,
          pan: -0.25 + (idx / Math.max(1, frequencies.length - 1)) * 0.5,
          heavy: heavy && idx === 0,
        });
      }, idx * spreadMs);
    });
  }

  // Soft cozy blanket tumble whoosh / puff sound
  public playBlanketPuff(intensity = 0.45) {
    const ctx = this.ensureInitialized();
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.28);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const env = Math.sin(Math.PI * t) * Math.pow(1 - t, 0.7);
      const w = Math.random() * 2 - 1;
      last = last * 0.85 + w * 0.15;
      data[i] = last * env;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(160, now + 0.26);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(intensity * 0.45, now);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.bodyFilterLow!);
    src.start(now);
  }

  // Tiny sweet kitten chirp / mew (subtle, heartwarming, never piercing)
  public playKittenChirp(style: 'curious' | 'surprised' | 'happy' | 'proud' = 'happy') {
    const ctx = this.ensureInitialized();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc2.type = 'sine';
    filter.type = 'bandpass';
    filter.Q.value = 2.6;

    if (style === 'surprised') {
      osc.frequency.setValueAtTime(740, now);
      osc.frequency.exponentialRampToValueAtTime(1180, now + 0.09);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.18);
      filter.frequency.setValueAtTime(1500, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    } else if (style === 'curious') {
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(940, now + 0.16);
      filter.frequency.setValueAtTime(1250, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    } else if (style === 'proud') {
      osc.frequency.setValueAtTime(680, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.1);
      osc.frequency.exponentialRampToValueAtTime(790, now + 0.24);
      filter.frequency.setValueAtTime(1400, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    } else {
      // happy soft chirp
      osc.frequency.setValueAtTime(710, now);
      osc.frequency.exponentialRampToValueAtTime(990, now + 0.12);
      osc.frequency.exponentialRampToValueAtTime(840, now + 0.2);
      filter.frequency.setValueAtTime(1350, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.085, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    }

    osc2.frequency.setValueAtTime(osc.frequency.value * 1.5, now);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.bodyFilterLow!);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.32);
    osc2.stop(now + 0.32);
  }
}

// Musical note frequencies (concert pitch A4 = 440Hz)
export const NOTES: Record<string, number> = {
  E2: 82.41,
  A2: 110.0,
  B2: 123.47,
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  G3: 196.0,
  GSharp3: 207.65,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  G5: 783.99,
};
