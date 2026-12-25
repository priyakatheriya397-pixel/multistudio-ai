export class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;

  public setMuted(m: boolean) {
    this.muted = m;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    // Pre-generate 1.5s white noise buffer for whooshes and impact crunches
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * 1.5);
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  private ready(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) return null;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public playWhoosh(intensity = 0.5) {
    const ctx = this.ready();
    if (!ctx || !this.noiseBuffer) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(intensity > 0.7 ? 950 : 1200, t);
    filter.frequency.exponentialRampToValueAtTime(intensity > 0.7 ? 240 : 420, t + 0.16);

    const gain = ctx.createGain();
    const peak = 0.08 + intensity * 0.12;
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(peak, t + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(t);
    src.stop(t + 0.2);
  }

  public playHit(weight: 'light' | 'heavy' | 'special') {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Sub-bass punch drop
    const osc = ctx.createOscillator();
    osc.type = weight === 'special' ? 'sawtooth' : 'triangle';
    const startFreq = weight === 'light' ? 210 : weight === 'heavy' ? 165 : 260;
    const endFreq = weight === 'light' ? 62 : weight === 'heavy' ? 38 : 34;
    const dur = weight === 'light' ? 0.11 : weight === 'heavy' ? 0.22 : 0.34;
    osc.frequency.setValueAtTime(startFreq, t);
    osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);

    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(weight === 'light' ? 0.26 : weight === 'heavy' ? 0.42 : 0.48, t);
    oscGain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(weight === 'light' ? 1100 : 1600, t);

    osc.connect(lp);
    lp.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);

    // Impact transient noise crack
    if (this.noiseBuffer) {
      const nSrc = ctx.createBufferSource();
      nSrc.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(weight === 'light' ? 1800 : weight === 'heavy' ? 1200 : 2100, t);
      bp.Q.value = 1.1;

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(weight === 'light' ? 0.16 : 0.28, t);
      nGain.gain.exponentialRampToValueAtTime(0.001, t + (weight === 'light' ? 0.07 : 0.14));

      nSrc.connect(bp);
      bp.connect(nGain);
      nGain.connect(ctx.destination);
      nSrc.start(t);
      nSrc.stop(t + 0.16);
    }
  }

  public playBlock() {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(340, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.08);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  /** Resonant bronze temple bell for Perfect Parry & Round Start */
  public playBell(pitchScale = 1.0, volume = 0.34, duration = 1.9) {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    const partials = [
      { ratio: 1.0, amp: 1.0, decay: 1.0 },
      { ratio: 2.02, amp: 0.45, decay: 0.72 },
      { ratio: 2.76, amp: 0.32, decay: 0.55 },
      { ratio: 4.18, amp: 0.18, decay: 0.35 },
    ];
    const base = 294 * pitchScale; // D4 bronze bell resonance
    for (const p of partials) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * p.ratio, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(volume * p.amp * 0.45, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + duration * p.decay);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + duration * p.decay + 0.05);
    }
  }

  public playTaiko(volume = 0.42) {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.38);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.5);

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 380;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(volume * 0.25, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      src.connect(lp);
      lp.connect(ng);
      ng.connect(ctx.destination);
      src.start(t);
      src.stop(t + 0.1);
    }
  }

  public playDash() {
    const ctx = this.ready();
    if (!ctx || !this.noiseBuffer) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(600, t);
    bp.frequency.exponentialRampToValueAtTime(1400, t + 0.12);
    bp.Q.value = 2.0;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start(t);
    src.stop(t + 0.16);
  }

  public playKo() {
    this.playTaiko(0.55);
    this.playBell(0.72, 0.42, 2.5);
  }

  public playVictory() {
    const ctx = this.ready();
    if (!ctx) return;
    const notes = [293.66, 369.99, 440, 587.33]; // D major ceremonial chord
    notes.forEach((freq, i) => {
      const t = ctx.currentTime + i * 0.085;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 1.4);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 1.45);
    });
  }

  public playSwordSlash(heavy = false) {
    const ctx = this.ready();
    if (!ctx || !this.noiseBuffer) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 3.2;
    bp.frequency.setValueAtTime(heavy ? 2900 : 3600, t);
    bp.frequency.exponentialRampToValueAtTime(heavy ? 620 : 940, t + (heavy ? 0.2 : 0.14));
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(heavy ? 0.2 : 0.14, t + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, t + (heavy ? 0.22 : 0.15));
    src.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    src.start(t);
    src.stop(t + 0.24);
  }

  public playSwordClash(isParry = false) {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    const freqs = isParry ? [1840, 2760, 4120] : [1420, 2380];
    for (let i = 0; i < freqs.length; i++) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freqs[i], t);
      osc.frequency.exponentialRampToValueAtTime(freqs[i] * 0.94, t + (isParry ? 0.42 : 0.22));
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime((isParry ? 0.15 : 0.1) / (i + 1), t + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + (isParry ? 0.45 : 0.24));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + (isParry ? 0.48 : 0.26));
    }
  }

  public dispose() {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
