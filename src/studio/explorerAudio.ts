// Procedural Web Audio engine for Tractor diesel RPM, Air Horn, and Cricket bat/ball acoustics.

let sharedAudioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctor();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export interface EngineHandle {
  setRpm: (rpm: number) => void;
  stop: () => void;
}

export interface EngineToneProfile {
  baseHz: number;
  chugRate: number;
  filterHz: number;
}

/**
 * Starts a continuous procedural diesel engine sound whose pitch, firing cadence,
 * and exhaust filter respond smoothly in real time to RPM (600–2400).
 */
export function startTractorEngine(
  initialRpm: number,
  profile: EngineToneProfile
): EngineHandle | null {
  const ctx = getCtx();
  if (!ctx) return null;

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.001, ctx.currentTime);
  master.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + 0.14);

  const lowPass = ctx.createBiquadFilter();
  lowPass.type = 'lowpass';
  lowPass.frequency.setValueAtTime(profile.filterHz, ctx.currentTime);
  lowPass.Q.setValueAtTime(3.2, ctx.currentTime);

  const oscMain = ctx.createOscillator();
  oscMain.type = 'sawtooth';
  const oscSub = ctx.createOscillator();
  oscSub.type = 'triangle';

  const chugLfo = ctx.createOscillator();
  chugLfo.type = 'sine';
  const chugDepth = ctx.createGain();
  chugDepth.gain.setValueAtTime(0.08, ctx.currentTime);

  const ampNode = ctx.createGain();
  ampNode.gain.setValueAtTime(0.16, ctx.currentTime);

  oscMain.connect(lowPass);
  oscSub.connect(lowPass);
  lowPass.connect(ampNode);
  chugLfo.connect(chugDepth);
  chugDepth.connect(ampNode.gain);
  ampNode.connect(master);
  master.connect(ctx.destination);

  const applyRpm = (rpm: number) => {
    const clamped = Math.max(600, Math.min(2400, rpm));
    const norm = (clamped - 600) / 1800;
    const now = ctx.currentTime;
    const mainFreq = profile.baseHz * (0.85 + norm * 1.45);
    oscMain.frequency.setTargetAtTime(mainFreq, now, 0.045);
    oscSub.frequency.setTargetAtTime(mainFreq * 0.5, now, 0.045);
    chugLfo.frequency.setTargetAtTime(profile.chugRate * (0.7 + norm * 2.1), now, 0.05);
    lowPass.frequency.setTargetAtTime(profile.filterHz * (0.8 + norm * 1.9), now, 0.05);
    master.gain.setTargetAtTime(0.14 + norm * 0.16, now, 0.06);
  };

  applyRpm(initialRpm);
  oscMain.start();
  oscSub.start();
  chugLfo.start();

  let stopped = false;
  return {
    setRpm: (rpm: number) => {
      if (!stopped) applyRpm(rpm);
    },
    stop: () => {
      if (stopped) return;
      stopped = true;
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(Math.max(0.001, master.gain.value), now);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      window.setTimeout(() => {
        try {
          oscMain.stop();
          oscSub.stop();
          chugLfo.stop();
          master.disconnect();
        } catch {
          // ignore already stopped
        }
      }, 220);
    },
  };
}

/**
 * Plays a realistic dual-tone tractor air horn blast.
 */
export function playTractorHorn(pitchOffset = 1): void {
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.001, now);
  master.gain.linearRampToValueAtTime(0.22, now + 0.03);
  master.gain.setValueAtTime(0.2, now + 0.34);
  master.gain.exponentialRampToValueAtTime(0.001, now + 0.56);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(920 * pitchOffset, now);
  filter.Q.setValueAtTime(1.4, now);

  const o1 = ctx.createOscillator();
  o1.type = 'sawtooth';
  o1.frequency.setValueAtTime(310 * pitchOffset, now);

  const o2 = ctx.createOscillator();
  o2.type = 'sawtooth';
  o2.frequency.setValueAtTime(392 * pitchOffset, now);

  o1.connect(filter);
  o2.connect(filter);
  filter.connect(master);
  master.connect(ctx.destination);

  o1.start(now);
  o2.start(now);
  o1.stop(now + 0.6);
  o2.stop(now + 0.6);
}

export type BatZoneId = 'sweet-spot' | 'toe' | 'edge' | 'handle';

/**
 * Realistic wooden willow acoustics for each zone on the interactive cricket bat.
 */
export function playBatZoneSound(zone: BatZoneId): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const out = ctx.createGain();
  out.connect(ctx.destination);

  if (zone === 'sweet-spot') {
    // Crisp resonant willow PING + solid punch
    const ping = ctx.createOscillator();
    ping.type = 'triangle';
    ping.frequency.setValueAtTime(840, now);
    ping.frequency.exponentialRampToValueAtTime(520, now + 0.09);

    const body = ctx.createOscillator();
    body.type = 'sine';
    body.frequency.setValueAtTime(215, now);
    body.frequency.exponentialRampToValueAtTime(85, now + 0.14);

    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.32, now);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.28, now);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    ping.connect(g1).connect(out);
    body.connect(g2).connect(out);
    ping.start(now);
    body.start(now);
    ping.stop(now + 0.2);
    body.stop(now + 0.22);
    return;
  }

  if (zone === 'toe') {
    // Lower dense wooden thud
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(290, now);
    osc.frequency.exponentialRampToValueAtTime(98, now + 0.11);
    out.gain.setValueAtTime(0.28, now);
    out.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(out);
    osc.start(now);
    osc.stop(now + 0.15);
    return;
  }

  if (zone === 'edge') {
    // Thin sharp snick / click
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1680, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.045);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1850, now);
    bp.Q.setValueAtTime(2.6, now);

    out.gain.setValueAtTime(0.22, now);
    out.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(bp).connect(out);
    osc.start(now);
    osc.stop(now + 0.09);
    return;
  }

  // Handle: stinging hollow buzz
  const buzz = ctx.createOscillator();
  buzz.type = 'sawtooth';
  buzz.frequency.setValueAtTime(165, now);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(420, now);
  out.gain.setValueAtTime(0.2, now);
  out.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
  buzz.connect(lp).connect(out);
  buzz.start(now);
  buzz.stop(now + 0.26);
}

/**
 * Dramatic wooden "CRACK!" bat-on-ball impact sound with subtle stadium cheer swell.
 */
export function playCricketCrack(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  // White noise snap for crisp leather-on-willow transient
  const bufferSize = Math.floor(ctx.sampleRate * 0.08);
  const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.2));
  }
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer;

  const snapFilter = ctx.createBiquadFilter();
  snapFilter.type = 'bandpass';
  snapFilter.frequency.setValueAtTime(1950, now);
  snapFilter.Q.setValueAtTime(1.6, now);

  const snapGain = ctx.createGain();
  snapGain.gain.setValueAtTime(0.55, now);
  snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

  noise.connect(snapFilter).connect(snapGain).connect(ctx.destination);
  noise.start(now);

  // Resonant English willow knock
  const willow = ctx.createOscillator();
  willow.type = 'triangle';
  willow.frequency.setValueAtTime(920, now);
  willow.frequency.exponentialRampToValueAtTime(240, now + 0.11);

  const willowGain = ctx.createGain();
  willowGain.gain.setValueAtTime(0.42, now);
  willowGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

  willow.connect(willowGain).connect(ctx.destination);
  willow.start(now);
  willow.stop(now + 0.16);

  // Subtle stadium crowd swell after impact
  const crowdLen = Math.floor(ctx.sampleRate * 0.9);
  const crowdBuf = ctx.createBuffer(1, crowdLen, ctx.sampleRate);
  const cData = crowdBuf.getChannelData(0);
  for (let i = 0; i < crowdLen; i++) {
    cData[i] = Math.random() * 2 - 1;
  }
  const crowd = ctx.createBufferSource();
  crowd.buffer = crowdBuf;

  const crowdFilter = ctx.createBiquadFilter();
  crowdFilter.type = 'bandpass';
  crowdFilter.frequency.setValueAtTime(640, now + 0.04);
  crowdFilter.Q.setValueAtTime(0.85, now + 0.04);

  const crowdGain = ctx.createGain();
  crowdGain.gain.setValueAtTime(0.001, now + 0.02);
  crowdGain.gain.linearRampToValueAtTime(0.11, now + 0.25);
  crowdGain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);

  crowd.connect(crowdFilter).connect(crowdGain).connect(ctx.destination);
  crowd.start(now + 0.02);
  crowd.stop(now + 0.92);
}
