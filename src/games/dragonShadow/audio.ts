// Procedural Web Audio API Dark Horror & Ancient Himalayan Temple Soundtrack + SFX
// Stops cleanly whenever the user exits Dragon Shadow back to MULTI STUDIO.

class DragonShadowAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private droneNodes: OscillatorNode[] = [];
  private windSource: AudioBufferSourceNode | null = null;
  private drumTimer: number | null = null;
  private growlTimer: number | null = null;
  private screechTimer: number | null = null;
  private isRunning = false;
  private muted = false;
  private lastFootstepAt = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtor();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime);

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-16, this.ctx.currentTime);
      comp.ratio.setValueAtTime(5, this.ctx.currentTime);

      this.masterGain.connect(comp);
      comp.connect(this.ctx.destination);

      // Build 3-second noise buffer for howling Himalayan wind, fire blasts, stone shatters
      const sampleRate = this.ctx.sampleRate;
      const length = sampleRate * 3;
      const buf = this.ctx.createBuffer(1, length, sampleRate);
      const data = buf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.04 * white) / 1.04;
        lastOut = data[i];
        data[i] *= 2.6;
      }
      this.noiseBuffer = buf;
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.06);
    }
  }

  public startAmbient(): void {
    if (this.isRunning) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.isRunning = true;
    const now = ctx.currentTime;

    const ambGain = ctx.createGain();
    ambGain.gain.setValueAtTime(0.0001, now);
    ambGain.gain.exponentialRampToValueAtTime(0.55, now + 1.4);
    ambGain.connect(this.masterGain);
    this.ambientGain = ambGain;

    // 1. Deep haunting sub-bass & dissonant temple drone
    const freqs = [38.89, 55.0, 58.27]; // D#1, A1, Bb1 eerie minor/tritone tension
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(idx === 0 ? 110 : 185, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(idx === 0 ? 0.28 : 0.045, now);

      // Slow ominous breath LFO
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.setValueAtTime(0.09 + idx * 0.03, now);
      lfoGain.gain.setValueAtTime(idx === 0 ? 0.08 : 0.015, now);
      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      lfo.start(now);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ambGain);
      osc.start(now);

      this.droneNodes.push(osc, lfo);
    });

    // 2. Continuous Rushing Waterfall Ambience (layered multi-band water roar)
    if (this.noiseBuffer) {
      const wf = ctx.createBufferSource();
      wf.buffer = this.noiseBuffer;
      wf.loop = true;

      const wfLp = ctx.createBiquadFilter();
      wfLp.type = 'lowpass';
      wfLp.frequency.setValueAtTime(920, now);

      const wfHp = ctx.createBiquadFilter();
      wfHp.type = 'highpass';
      wfHp.frequency.setValueAtTime(140, now);

      const wfGain = ctx.createGain();
      wfGain.gain.setValueAtTime(0.28, now);

      wf.connect(wfLp);
      wfLp.connect(wfHp);
      wfHp.connect(wfGain);
      wfGain.connect(ambGain);
      wf.start(now);

      // High howling mountain wind layer
      const wind = ctx.createBufferSource();
      wind.buffer = this.noiseBuffer;
      wind.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(480, now);
      bp.Q.setValueAtTime(3.6, now);

      const windLfo = ctx.createOscillator();
      const windLfoGain = ctx.createGain();
      windLfo.frequency.setValueAtTime(0.11, now);
      windLfoGain.gain.setValueAtTime(250, now);
      windLfo.connect(windLfoGain);
      windLfoGain.connect(bp.frequency);
      windLfo.start(now);

      const wg = ctx.createGain();
      wg.gain.setValueAtTime(0.19, now);

      wind.connect(bp);
      bp.connect(wg);
      wg.connect(ambGain);
      wind.start(now);

      this.windSource = wind;
      this.droneNodes.push(wf as unknown as OscillatorNode, windLfo);
    }

    // 3. Haunting Ghost Wails & Choir Whispers echoing in the dark forest
    const triggerGhostWail = () => {
      if (!this.isRunning || !this.ctx || !this.ambientGain || this.muted) return;
      const t = this.ctx.currentTime;
      const baseFreq = 260 + Math.random() * 190;
      const dur = 2.6 + Math.random() * 2.0;

      const voice1 = this.ctx.createOscillator();
      voice1.type = 'sine';
      voice1.frequency.setValueAtTime(baseFreq * 0.85, t);
      voice1.frequency.exponentialRampToValueAtTime(baseFreq * 1.18, t + dur * 0.35);
      voice1.frequency.exponentialRampToValueAtTime(baseFreq * 0.62, t + dur);

      const voice2 = this.ctx.createOscillator();
      voice2.type = 'triangle';
      voice2.frequency.setValueAtTime(baseFreq * 1.498, t); // eerie tritone/fifth whisper
      voice2.frequency.exponentialRampToValueAtTime(baseFreq * 1.15, t + dur);

      const vib = this.ctx.createOscillator();
      const vibGain = this.ctx.createGain();
      vib.frequency.setValueAtTime(5.2 + Math.random() * 1.8, t);
      vibGain.gain.setValueAtTime(11, t);
      vib.connect(vibGain);
      vibGain.connect(voice1.frequency);
      vibGain.connect(voice2.frequency);

      const formant = this.ctx.createBiquadFilter();
      formant.type = 'bandpass';
      formant.frequency.setValueAtTime(720, t);
      formant.frequency.exponentialRampToValueAtTime(420, t + dur);
      formant.Q.setValueAtTime(4.8, t);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.085, t + dur * 0.3);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      voice1.connect(formant);
      voice2.connect(formant);
      formant.connect(g);
      g.connect(this.ambientGain);

      voice1.start(t);
      voice2.start(t);
      vib.start(t);
      voice1.stop(t + dur + 0.05);
      voice2.stop(t + dur + 0.05);
      vib.stop(t + dur + 0.05);
    };
    window.setTimeout(triggerGhostWail, 900);
    this.screechTimer = window.setInterval(() => {
      if (this.isRunning) triggerGhostWail();
    }, 5800);

    // 4. Distant ominous temple war-drums pulse
    let beatCount = 0;
    const triggerDrum = () => {
      if (!this.isRunning || !this.ctx || !this.ambientGain) return;
      const t = this.ctx.currentTime;
      const heavy = beatCount % 4 === 0;
      beatCount += 1;

      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(heavy ? 88 : 68, t);
      osc.frequency.exponentialRampToValueAtTime(29, t + 0.42);
      g.gain.setValueAtTime(heavy ? 0.3 : 0.16, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);

      osc.connect(g);
      g.connect(this.ambientGain);
      osc.start(t);
      osc.stop(t + 0.58);
    };
    triggerDrum();
    this.drumTimer = window.setInterval(triggerDrum, 1950);

    // 5. Occasional distant dragon growl echoing in the canyon
    this.growlTimer = window.setInterval(() => {
      if (this.isRunning) this.playDistantDragonGrowl();
    }, 10500);
  }

  public stopAmbient(): void {
    this.isRunning = false;
    if (this.drumTimer !== null) {
      window.clearInterval(this.drumTimer);
      this.drumTimer = null;
    }
    if (this.growlTimer !== null) {
      window.clearInterval(this.growlTimer);
      this.growlTimer = null;
    }
    if (this.screechTimer !== null) {
      window.clearInterval(this.screechTimer);
      this.screechTimer = null;
    }

    const ctx = this.ctx;
    if (this.ambientGain && ctx) {
      try {
        this.ambientGain.gain.cancelScheduledValues(ctx.currentTime);
        this.ambientGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.15);
      } catch {
        // ignore
      }
    }

    const nodes = [...this.droneNodes];
    this.droneNodes = [];
    const wind = this.windSource;
    this.windSource = null;

    window.setTimeout(() => {
      nodes.forEach((n) => {
        try {
          n.stop();
          n.disconnect();
        } catch {
          // ignore
        }
      });
      if (wind) {
        try {
          wind.stop();
          wind.disconnect();
        } catch {
          // ignore
        }
      }
    }, 350);
  }

  private playDistantDragonGrowl(): void {
    const ctx = this.ctx;
    if (!ctx || !this.ambientGain || this.muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(72, t);
    osc.frequency.linearRampToValueAtTime(48, t + 1.4);
    osc.frequency.exponentialRampToValueAtTime(31, t + 2.2);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(190, t);
    filter.Q.setValueAtTime(5, t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.14, t + 0.55);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.25);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.ambientGain);
    osc.start(t);
    osc.stop(t + 2.3);
  }

  private playMetallicScreech(): void {
    const ctx = this.ctx;
    if (!ctx || !this.ambientGain || this.muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1920, t);
    osc.frequency.exponentialRampToValueAtTime(640, t + 0.9);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400, t);
    bp.Q.setValueAtTime(9, t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.045, t + 0.14);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);

    osc.connect(bp);
    bp.connect(g);
    g.connect(this.ambientGain);
    osc.start(t);
    osc.stop(t + 1.0);
  }

  public playFootstep(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastFootstepAt < 185) return;
    this.lastFootstepAt = nowMs;

    const ctx = this.ctx;
    if (!ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);

    src.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    src.start(t, Math.random() * 1.5, 0.06);
  }

  public playJump(isDouble: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isDouble ? 240 : 155, t);
    osc.frequency.exponentialRampToValueAtTime(isDouble ? 540 : 320, t + 0.16);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  public playSlide(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(880, t);
    bp.Q.setValueAtTime(1.6, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(t, 0.1, 0.25);
  }

  public playShadowShift(toShadow: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(toShadow ? 580 : 190, t);
    osc.frequency.exponentialRampToValueAtTime(toShadow ? 120 : 620, t + 0.26);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(toShadow ? 900 : 1200, t);
    filter.Q.setValueAtTime(3.0, t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.32);
  }

  public playCoinChime(isCursed: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const t = ctx.currentTime;
    const freqs = isCursed ? [987.77, 1396.91, 1975.53] : [1318.51, 1760.0];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = isCursed ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, t + idx * 0.045);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.14, t + idx * 0.045);
      g.gain.exponentialRampToValueAtTime(0.0001, t + idx * 0.045 + 0.28);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t + idx * 0.045);
      osc.stop(t + idx * 0.045 + 0.3);
    });
  }

  public playBladeWhoosh(): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2200, t);
    bp.frequency.exponentialRampToValueAtTime(520, t + 0.22);
    bp.Q.setValueAtTime(4, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(t, 0.2, 0.25);
  }

  public playFireBlast(): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(680, t);
    lp.frequency.exponentialRampToValueAtTime(160, t + 0.45);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    src.start(t, 0.05, 0.5);
  }

  public playStoneCollapse(): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(95, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + 0.35);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.26, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.42);
  }

  public playHeartbeat(): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || this.muted) return;
    const t = ctx.currentTime;
    [0, 0.16].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 64 : 52, t + offset);
      osc.frequency.exponentialRampToValueAtTime(28, t + offset + 0.12);
      const g = ctx.createGain();
      g.gain.setValueAtTime(idx === 0 ? 0.34 : 0.24, t + offset);
      g.gain.exponentialRampToValueAtTime(0.0001, t + offset + 0.14);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t + offset);
      osc.stop(t + offset + 0.16);
    });
  }

  public playDefeat(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.72);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(480, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.28, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.78);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.82);
  }

  public playVictoryGong(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const t = ctx.currentTime;
    [146.83, 220.0, 293.66, 440.0, 587.33].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.18 / (i * 0.45 + 1), t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 2.3);
    });
  }

  public playDragonRoar(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const t = ctx.currentTime;

    // Deep guttural chest growl
    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(108, t);
    osc1.frequency.exponentialRampToValueAtTime(64, t + 0.35);
    osc1.frequency.exponentialRampToValueAtTime(34, t + 1.15);

    const osc2 = ctx.createOscillator();
    osc2.type = 'square';
    osc2.frequency.setValueAtTime(162, t);
    osc2.frequency.linearRampToValueAtTime(92, t + 0.45);
    osc2.frequency.exponentialRampToValueAtTime(48, t + 1.1);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(520, t);
    lp.frequency.exponentialRampToValueAtTime(190, t + 1.1);
    lp.Q.setValueAtTime(3.2, t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.32, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.18, t + 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);

    osc1.connect(lp);
    osc2.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + 1.22);
    osc2.stop(t + 1.22);

    // Fiery rasp breath noise layer
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(760, t);
      bp.frequency.exponentialRampToValueAtTime(290, t + 1.0);
      bp.Q.setValueAtTime(1.4, t);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, t);
      ng.gain.exponentialRampToValueAtTime(0.28, t + 0.12);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 1.05);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(this.masterGain);
      src.start(t, 0.05, 1.1);
    }
  }

  public playThunderCrack(): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const t = ctx.currentTime;

    // 1. Sharp electric lightning crackle snap
    const snap = ctx.createBufferSource();
    snap.buffer = this.noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(1650, t);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.0001, t);
    sg.gain.exponentialRampToValueAtTime(0.42, t + 0.012);
    sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    snap.connect(hp);
    hp.connect(sg);
    sg.connect(this.masterGain);
    snap.start(t, Math.random() * 0.4, 0.26);

    // 2. Massive rolling thunderclap with secondary rumble surges
    const roll = ctx.createBufferSource();
    roll.buffer = this.noiseBuffer;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(480, t);
    lp.frequency.exponentialRampToValueAtTime(125, t + 2.4);
    const rg = ctx.createGain();
    rg.gain.setValueAtTime(0.0001, t);
    rg.gain.exponentialRampToValueAtTime(0.56, t + 0.07);
    rg.gain.exponentialRampToValueAtTime(0.24, t + 0.55);
    rg.gain.exponentialRampToValueAtTime(0.38, t + 0.85);
    rg.gain.exponentialRampToValueAtTime(0.14, t + 1.55);
    rg.gain.exponentialRampToValueAtTime(0.0001, t + 2.65);
    roll.connect(lp);
    lp.connect(rg);
    rg.connect(this.masterGain);
    roll.start(t, Math.random() * 0.3, 2.75);

    // 3. Deep sub-bass atmospheric shockwave rumble
    const sub = ctx.createOscillator();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(56, t);
    sub.frequency.exponentialRampToValueAtTime(24, t + 1.75);
    const subG = ctx.createGain();
    subG.gain.setValueAtTime(0.0001, t);
    subG.gain.exponentialRampToValueAtTime(0.32, t + 0.09);
    subG.gain.exponentialRampToValueAtTime(0.0001, t + 1.85);
    sub.connect(subG);
    subG.connect(this.masterGain);
    sub.start(t);
    sub.stop(t + 1.9);
  }

  public playTurnWhoosh(): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(340, t);
    bp.frequency.exponentialRampToValueAtTime(1150, t + 0.18);
    bp.Q.setValueAtTime(2.2, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.15, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(t, 0.3, 0.24);
  }

  public playStumbleImpact(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(125, t);
    osc.frequency.exponentialRampToValueAtTime(32, t + 0.28);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.36, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.32);
    this.playHeartbeat();
  }

  public playFallingScream(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const t = ctx.currentTime;

    // Vocal terror scream: multi-oscillator pitch drop through human formant bandpass filters
    const v1 = ctx.createOscillator();
    v1.type = 'sawtooth';
    v1.frequency.setValueAtTime(640, t);
    v1.frequency.exponentialRampToValueAtTime(790, t + 0.14);
    v1.frequency.exponentialRampToValueAtTime(220, t + 1.15);

    const v2 = ctx.createOscillator();
    v2.type = 'triangle';
    v2.frequency.setValueAtTime(654, t);
    v2.frequency.exponentialRampToValueAtTime(775, t + 0.14);
    v2.frequency.exponentialRampToValueAtTime(215, t + 1.15);

    const f1 = ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(1150, t);
    f1.frequency.exponentialRampToValueAtTime(620, t + 1.1);
    f1.Q.setValueAtTime(3.2, t);

    const vg = ctx.createGain();
    vg.gain.setValueAtTime(0.0001, t);
    vg.gain.exponentialRampToValueAtTime(0.32, t + 0.08);
    vg.gain.exponentialRampToValueAtTime(0.24, t + 0.55);
    vg.gain.exponentialRampToValueAtTime(0.0001, t + 1.22);

    v1.connect(f1);
    v2.connect(f1);
    f1.connect(vg);
    vg.connect(this.masterGain);
    v1.start(t);
    v2.start(t);
    v1.stop(t + 1.25);
    v2.stop(t + 1.25);

    // Breathy frantic air rush layer
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1500, t);
      bp.frequency.exponentialRampToValueAtTime(520, t + 1.0);
      bp.Q.setValueAtTime(1.8, t);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, t);
      ng.gain.exponentialRampToValueAtTime(0.16, t + 0.1);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(this.masterGain);
      src.start(t, 0.2, 1.15);
    }

    // Heavy abyssal impact thud at the end of the fall
    const thudTime = t + 1.05;
    const thud = ctx.createOscillator();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(98, thudTime);
    thud.frequency.exponentialRampToValueAtTime(24, thudTime + 0.42);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.0001, thudTime);
    tg.gain.exponentialRampToValueAtTime(0.45, thudTime + 0.02);
    tg.gain.exponentialRampToValueAtTime(0.0001, thudTime + 0.46);
    thud.connect(tg);
    tg.connect(this.masterGain);
    thud.start(thudTime);
    thud.stop(thudTime + 0.48);
  }
}

export const dragonAudio = new DragonShadowAudioEngine();
