// Clean Web Audio API sound synthesis for Explore Farming & Explore Sports intros and Grow Game

function createAudioCtx(): AudioContext | null {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    return ctx;
  } catch {
    return null;
  }
}

/**
 * Plays a realistic 2-second synthesized diesel tractor start, idle chug & revving sound.
 */
export function playTractorStartAndRev(): void {
  const ctx = createAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.001, now);
  master.gain.linearRampToValueAtTime(0.26, now + 0.12);
  master.gain.setValueAtTime(0.24, now + 1.5);
  master.gain.exponentialRampToValueAtTime(0.001, now + 2.05);
  master.connect(ctx.destination);

  // Lowpass filter for warm heavy diesel exhaust rumble
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(190, now);
  filter.frequency.linearRampToValueAtTime(420, now + 1.05);
  filter.frequency.linearRampToValueAtTime(260, now + 1.95);
  filter.Q.setValueAtTime(3.2, now);
  filter.connect(master);

  // Piston sawtooth oscillator
  const engineOsc = ctx.createOscillator();
  engineOsc.type = 'sawtooth';
  engineOsc.frequency.setValueAtTime(26, now);
  // Ignition crank wobble
  engineOsc.frequency.linearRampToValueAtTime(42, now + 0.25);
  engineOsc.frequency.linearRampToValueAtTime(32, now + 0.42);
  // Idle -> strong diesel rev
  engineOsc.frequency.linearRampToValueAtTime(68, now + 1.15);
  engineOsc.frequency.linearRampToValueAtTime(52, now + 1.55);
  engineOsc.frequency.linearRampToValueAtTime(76, now + 1.85);
  engineOsc.frequency.linearRampToValueAtTime(36, now + 2.05);

  // Sub-bass body thump
  const subOsc = ctx.createOscillator();
  subOsc.type = 'triangle';
  subOsc.frequency.setValueAtTime(52, now);
  subOsc.frequency.linearRampToValueAtTime(132, now + 1.15);
  subOsc.frequency.linearRampToValueAtTime(72, now + 2.0);

  // Chug pulse modulator (simulates rhythmic 3-cylinder diesel firing)
  const chugOsc = ctx.createOscillator();
  chugOsc.type = 'sine';
  chugOsc.frequency.setValueAtTime(8, now);
  chugOsc.frequency.linearRampToValueAtTime(22, now + 1.15);
  chugOsc.frequency.linearRampToValueAtTime(12, now + 2.0);

  const chugGain = ctx.createGain();
  chugGain.gain.setValueAtTime(0.45, now);

  const modNode = ctx.createGain();
  modNode.gain.setValueAtTime(0.6, now);
  chugOsc.connect(chugGain);
  chugGain.connect(modNode.gain);

  engineOsc.connect(modNode);
  subOsc.connect(modNode);
  modNode.connect(filter);

  engineOsc.start(now);
  subOsc.start(now);
  chugOsc.start(now);

  engineOsc.stop(now + 2.1);
  subOsc.stop(now + 2.1);
  chugOsc.stop(now + 2.1);

  window.setTimeout(() => {
    void ctx.close().catch(() => {});
  }, 2300);
}

/**
 * Plays a crisp ball-whoosh followed by a wooden cricket bat "CRACK!" impact.
 */
export function playCricketBatCrack(): void {
  const ctx = createAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  // 1) Ball whoosh approaching bat (0s - 0.55s)
  const whooshLen = Math.floor(ctx.sampleRate * 0.55);
  const whooshBuf = ctx.createBuffer(1, whooshLen, ctx.sampleRate);
  const wData = whooshBuf.getChannelData(0);
  for (let i = 0; i < whooshLen; i++) {
    wData[i] = (Math.random() * 2 - 1) * Math.sin((i / whooshLen) * Math.PI);
  }
  const whoosh = ctx.createBufferSource();
  whoosh.buffer = whooshBuf;
  const wFilter = ctx.createBiquadFilter();
  wFilter.type = 'bandpass';
  wFilter.frequency.setValueAtTime(360, now);
  wFilter.frequency.exponentialRampToValueAtTime(1100, now + 0.5);
  wFilter.Q.value = 1.6;
  const wGain = ctx.createGain();
  wGain.gain.setValueAtTime(0.14, now);
  whoosh.connect(wFilter);
  wFilter.connect(wGain);
  wGain.connect(ctx.destination);
  whoosh.start(now);

  // 2) Crisp willow bat "CRACK!" impact at t = 0.58s
  const hitTime = now + 0.58;
  const crackLen = Math.floor(ctx.sampleRate * 0.22);
  const crackBuf = ctx.createBuffer(1, crackLen, ctx.sampleRate);
  const cData = crackBuf.getChannelData(0);
  for (let i = 0; i < crackLen; i++) {
    const env = Math.exp(-i / (ctx.sampleRate * 0.022));
    cData[i] = (Math.random() * 2 - 1) * env;
  }
  const crackNoise = ctx.createBufferSource();
  crackNoise.buffer = crackBuf;

  const woodFilter = ctx.createBiquadFilter();
  woodFilter.type = 'bandpass';
  woodFilter.frequency.setValueAtTime(1850, hitTime);
  woodFilter.Q.value = 2.4;

  const crackGain = ctx.createGain();
  crackGain.gain.setValueAtTime(0.85, hitTime);
  crackGain.gain.exponentialRampToValueAtTime(0.001, hitTime + 0.2);

  crackNoise.connect(woodFilter);
  woodFilter.connect(crackGain);
  crackGain.connect(ctx.destination);
  crackNoise.start(hitTime);

  // Woody body knock tone
  const knock = ctx.createOscillator();
  knock.type = 'triangle';
  knock.frequency.setValueAtTime(520, hitTime);
  knock.frequency.exponentialRampToValueAtTime(150, hitTime + 0.09);
  const kGain = ctx.createGain();
  kGain.gain.setValueAtTime(0.55, hitTime);
  kGain.gain.exponentialRampToValueAtTime(0.001, hitTime + 0.11);
  knock.connect(kGain);
  kGain.connect(ctx.destination);
  knock.start(hitTime);
  knock.stop(hitTime + 0.12);

  // Bright stadium cheer shimmer right after the sixer crack
  const shimmer = ctx.createOscillator();
  shimmer.type = 'sine';
  shimmer.frequency.setValueAtTime(660, hitTime + 0.06);
  shimmer.frequency.exponentialRampToValueAtTime(990, hitTime + 0.28);
  const sGain = ctx.createGain();
  sGain.gain.setValueAtTime(0.001, hitTime + 0.06);
  sGain.gain.linearRampToValueAtTime(0.09, hitTime + 0.14);
  sGain.gain.exponentialRampToValueAtTime(0.001, hitTime + 0.55);
  shimmer.connect(sGain);
  sGain.connect(ctx.destination);
  shimmer.start(hitTime + 0.06);
  shimmer.stop(hitTime + 0.58);

  window.setTimeout(() => {
    void ctx.close().catch(() => {});
  }, 2100);
}

export function playGrowStepChime(stepNumber: number): void {
  const ctx = createAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [392, 440, 523.25, 659.25, 783.99];
  const freq = notes[Math.min(notes.length - 1, Math.max(0, stepNumber - 1))];
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(freq * 1.12, now + 0.16);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.16, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.36);
  window.setTimeout(() => void ctx.close().catch(() => {}), 500);
}

export function playHarvestFanfare(): void {
  const ctx = createAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const chord = [523.25, 659.25, 783.99, 1046.5];
  chord.forEach((freq, idx) => {
    const t = now + idx * 0.09;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.15, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.5);
  });
  window.setTimeout(() => void ctx.close().catch(() => {}), 1000);
}
