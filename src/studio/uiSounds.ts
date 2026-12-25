// Procedural Web Audio API engine for MULTI STUDIO:
// 1) Distortion-free master bus: BiquadFilterNode (lowpass 900Hz) -> DynamicsCompressorNode -> destination.
// 2) Pure sine waves exclusively with smooth exponential fade-in/fade-out ramps on every note and click.
// 3) Clean, ultra-gentle background melody gain (0.06 — within 0.05-0.07 range) with zero clipping.
// 4) Plays ambient music strictly on Splash Screen & Home Page; auto-suspends on tab switch / blur / lock.
// Zero external audio files and zero speaker/mute UI elements.

let sharedAudioCtx: AudioContext | null = null;
let masterFilterNode: BiquadFilterNode | null = null;
let masterCompressorNode: DynamicsCompressorNode | null = null;
let masterInputGain: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let lastTapAt = 0;

let ambientStarted = false;
let ambientMasterGain: GainNode | null = null;
let ambientDelayInput: GainNode | null = null;
let padOscillators: { osc: OscillatorNode; gain: GainNode }[] = [];
let melodyTimerId: number | null = null;
let stepIndex = 0;
let lifecycleBound = false;
let suspendedByLifecycle = false;
let ambientAllowed = true;

const MIN_GAIN = 0.0001;
const TARGET_MUSIC_GAIN = 0.06; // Clean, distortion-free background gain (0.05 - 0.07 range)
const MASTER_LOWPASS_HZ = 900;

// Uplifting futuristic chord progression: Amaj9 -> F#m9 -> Dmaj9 -> E6/9
const CHORD_PROGRESSION: { pad: number[]; arp: number[]; chime: number }[] = [
  {
    pad: [220.0, 277.18, 329.63, 415.3], // A3, C#4, E4, G#4
    arp: [440.0, 554.37, 659.25, 830.61, 659.25, 554.37, 493.88, 659.25],
    chime: 659.25,
  },
  {
    pad: [185.0, 220.0, 277.18, 329.63], // F#3, A3, C#4, E4
    arp: [369.99, 440.0, 554.37, 659.25, 554.37, 493.88, 440.0, 554.37],
    chime: 554.37,
  },
  {
    pad: [146.83, 220.0, 277.18, 329.63], // D3, A3, C#4, E4
    arp: [293.66, 369.99, 440.0, 554.37, 659.25, 554.37, 440.0, 369.99],
    chime: 587.33,
  },
  {
    pad: [164.81, 207.65, 246.94, 329.63], // E3, G#3, B3, E4
    arp: [329.63, 415.3, 493.88, 659.25, 554.37, 493.88, 415.3, 493.88],
    chime: 659.25,
  },
];

function ensureMasterBus(ctx: AudioContext): AudioNode {
  if (masterInputGain && masterFilterNode && masterCompressorNode) {
    return masterInputGain;
  }
  const now = ctx.currentTime;

  const input = ctx.createGain();
  input.gain.setValueAtTime(1.0, now);

  const lowpass = ctx.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.setValueAtTime(MASTER_LOWPASS_HZ, now);
  lowpass.Q.setValueAtTime(0.65, now);

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-24, now);
  compressor.knee.setValueAtTime(28, now);
  compressor.ratio.setValueAtTime(8, now);
  compressor.attack.setValueAtTime(0.01, now);
  compressor.release.setValueAtTime(0.28, now);

  input.connect(lowpass);
  lowpass.connect(compressor);
  compressor.connect(ctx.destination);

  masterInputGain = input;
  masterFilterNode = lowpass;
  masterCompressorNode = compressor;
  return input;
}

function rampAmbientGain(ctx: AudioContext, target: number, durationSec: number): void {
  if (!ambientMasterGain) return;
  const now = ctx.currentTime;
  const safeCurrent = Math.max(MIN_GAIN, ambientMasterGain.gain.value || MIN_GAIN);
  const safeTarget = Math.max(MIN_GAIN, target);
  ambientMasterGain.gain.cancelScheduledValues(now);
  ambientMasterGain.gain.setValueAtTime(safeCurrent, now);
  ambientMasterGain.gain.exponentialRampToValueAtTime(safeTarget, now + Math.max(0.04, durationSec));
}

function bindLifecycleListeners(): void {
  if (lifecycleBound || typeof window === 'undefined' || typeof document === 'undefined') return;
  lifecycleBound = true;

  const pauseAudio = () => {
    if (!sharedAudioCtx) return;
    suspendedByLifecycle = true;
    stopMelodyScheduler();
    if (sharedAudioCtx.state === 'running') {
      sharedAudioCtx.suspend().catch(() => {});
    }
  };

  const resumeAudio = () => {
    if (!sharedAudioCtx || !ambientStarted || !ambientAllowed) return;
    if (document.hidden) return;
    if (!suspendedByLifecycle && sharedAudioCtx.state === 'running') return;
    suspendedByLifecycle = false;
    sharedAudioCtx
      .resume()
      .then(() => {
        if (!sharedAudioCtx || document.hidden || !ambientAllowed) return;
        rampAmbientGain(sharedAudioCtx, TARGET_MUSIC_GAIN, 0.45);
        startMelodyScheduler();
      })
      .catch(() => {});
  };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseAudio();
    else resumeAudio();
  });
  window.addEventListener('blur', pauseAudio);
  window.addEventListener('pagehide', pauseAudio);
  window.addEventListener('focus', resumeAudio);
  window.addEventListener('pageshow', resumeAudio);
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  bindLifecycleListeners();
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new Ctx();
      ensureMasterBus(sharedAudioCtx);
    } catch {
      return null;
    }
  }
  if (sharedAudioCtx.state === 'suspended' && !document.hidden) {
    sharedAudioCtx.resume().catch(() => {
      // ignore autoplay restriction errors silently
    });
  }
  return sharedAudioCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 0.45);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

function playSynthPluck(
  ctx: AudioContext,
  dest: AudioNode,
  freq: number,
  volume: number,
  duration: number
): void {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  // Pure sine oscillator only — zero harsh harmonics or clipping
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(880, now);
  filter.frequency.exponentialRampToValueAtTime(420, now + duration);

  gain.gain.setValueAtTime(MIN_GAIN, now);
  gain.gain.exponentialRampToValueAtTime(Math.max(MIN_GAIN, volume), now + 0.045);
  gain.gain.exponentialRampToValueAtTime(MIN_GAIN, now + duration);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(dest);

  osc.start(now);
  osc.stop(now + duration + 0.06);
}

function playHarmonicChime(ctx: AudioContext, dest: AudioNode, freq: number): void {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const gain = ctx.createGain();
  const g2 = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);

  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(freq * 1.25, now); // gentle major third kept smooth below 900Hz

  g2.gain.setValueAtTime(0.25, now);

  gain.gain.setValueAtTime(MIN_GAIN, now);
  gain.gain.exponentialRampToValueAtTime(0.065, now + 0.09);
  gain.gain.exponentialRampToValueAtTime(MIN_GAIN, now + 2.1);

  osc.connect(gain);
  osc2.connect(g2);
  g2.connect(gain);
  gain.connect(dest);

  osc.start(now);
  osc2.start(now);
  osc.stop(now + 2.2);
  osc2.stop(now + 2.2);
}

function updateChordPad(ctx: AudioContext, chordIndex: number): void {
  const chord = CHORD_PROGRESSION[chordIndex % CHORD_PROGRESSION.length];
  const now = ctx.currentTime;
  padOscillators.forEach((entry, idx) => {
    const targetFreq = chord.pad[idx % chord.pad.length];
    entry.osc.frequency.cancelScheduledValues(now);
    entry.osc.frequency.setTargetAtTime(targetFreq, now, 0.55);
  });
}

function stopMelodyScheduler(): void {
  if (melodyTimerId !== null) {
    window.clearInterval(melodyTimerId);
    melodyTimerId = null;
  }
}

function startMelodyScheduler(): void {
  if (melodyTimerId !== null || typeof window === 'undefined' || !ambientAllowed) return;
  const tick = () => {
    if (
      !sharedAudioCtx ||
      sharedAudioCtx.state !== 'running' ||
      document.hidden ||
      !ambientDelayInput ||
      !ambientAllowed
    ) {
      return;
    }
    const chordIdx = Math.floor(stepIndex / 8) % CHORD_PROGRESSION.length;
    const noteIdx = stepIndex % 8;
    const chord = CHORD_PROGRESSION[chordIdx];

    if (noteIdx === 0) {
      updateChordPad(sharedAudioCtx, chordIdx);
      playHarmonicChime(sharedAudioCtx, ambientDelayInput, chord.chime);
    }

    const freq = chord.arp[noteIdx];
    const accent = noteIdx === 0 || noteIdx === 4 ? 0.095 : 0.065;
    playSynthPluck(sharedAudioCtx, ambientDelayInput, freq, accent, 0.78);

    stepIndex = (stepIndex + 1) % (CHORD_PROGRESSION.length * 8);
  };

  tick();
  melodyTimerId = window.setInterval(tick, 440);
}

/**
 * Starts a soft, warm, distortion-free sci-fi ambient melody routed through
 * a 900Hz low-pass filter and DynamicsCompressorNode at low master gain (0.06).
 */
export function startAmbientLoop(): void {
  if (!ambientAllowed) return;
  const ctx = getAudioContext();
  if (!ctx || document.hidden) return;
  if (ambientStarted) {
    suspendedByLifecycle = false;
    if (ctx.state === 'running') {
      rampAmbientGain(ctx, TARGET_MUSIC_GAIN, 0.45);
      startMelodyScheduler();
    } else if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          if (!ambientAllowed || !sharedAudioCtx) return;
          rampAmbientGain(sharedAudioCtx, TARGET_MUSIC_GAIN, 0.45);
          startMelodyScheduler();
        })
        .catch(() => {});
    }
    return;
  }

  const initNodes = () => {
    if (ambientStarted || !ambientAllowed) return;
    ambientStarted = true;
    try {
      const now = ctx.currentTime;
      const masterBus = ensureMasterBus(ctx);

      const ambientGain = ctx.createGain();
      ambientGain.gain.setValueAtTime(MIN_GAIN, now);
      ambientGain.gain.exponentialRampToValueAtTime(TARGET_MUSIC_GAIN, now + 1.25);
      ambientMasterGain = ambientGain;

      // Soft warm breathing low-pass filter for the pure-sine pad layer
      const padFilter = ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.setValueAtTime(580, now);
      padFilter.Q.setValueAtTime(0.6, now);

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.08, now);
      lfoGain.gain.setValueAtTime(160, now);
      lfo.connect(lfoGain);
      lfoGain.connect(padFilter.frequency);
      lfo.start(now);

      const padBus = ctx.createGain();
      padBus.gain.setValueAtTime(0.28, now);

      padOscillators = CHORD_PROGRESSION[0].pad.map((freq, idx) => {
        const osc = ctx.createOscillator();
        const vGain = ctx.createGain();
        // Pure sine waves only for smooth speaker playback
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime(idx % 2 === 0 ? -3 : 3, now);
        vGain.gain.setValueAtTime(idx === 0 ? 0.34 : 0.2, now);
        osc.connect(vGain);
        vGain.connect(padFilter);
        osc.start(now);
        return { osc, gain: vGain };
      });
      padFilter.connect(padBus);
      padBus.connect(ambientGain);

      // Gentle filtered echo bus for dreamy depth without clipping
      const delaySend = ctx.createGain();
      delaySend.gain.setValueAtTime(0.85, now);
      ambientDelayInput = delaySend;

      const delayNode = ctx.createDelay(1.0);
      delayNode.delayTime.setValueAtTime(0.32, now);

      const delayFilter = ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.setValueAtTime(860, now);

      const delayFeedback = ctx.createGain();
      delayFeedback.gain.setValueAtTime(0.32, now);

      const delayWet = ctx.createGain();
      delayWet.gain.setValueAtTime(0.38, now);

      delaySend.connect(ambientGain);
      delaySend.connect(delayNode);
      delayNode.connect(delayFilter);
      delayFilter.connect(delayWet);
      delayWet.connect(ambientGain);
      delayFilter.connect(delayFeedback);
      delayFeedback.connect(delayNode);

      // Route ambient bus through the master 900Hz low-pass + DynamicsCompressorNode
      ambientGain.connect(masterBus);

      startMelodyScheduler();
    } catch {
      ambientStarted = false;
    }
  };

  if (ctx.state === 'running') {
    initNodes();
  } else {
    ctx.resume().then(initNodes).catch(() => {});
  }
}

/**
 * Clean, silky UI button click sound using pure sine oscillators with smooth
 * exponential fade-in/fade-out ramps routed through the 900Hz low-pass + compressor.
 */
export function playTapSound(): void {
  const nowMs = performance.now();
  if (nowMs - lastTapAt < 45) return;
  lastTapAt = nowMs;

  const ctx = getAudioContext();
  if (!ctx || ctx.state !== 'running' || document.hidden) return;

  try {
    const t = ctx.currentTime;
    const masterBus = ensureMasterBus(ctx);

    // 1) Smooth tactile sine pop (no DC click or clipping)
    const popOsc = ctx.createOscillator();
    const popGain = ctx.createGain();
    popOsc.type = 'sine';
    popOsc.frequency.setValueAtTime(520, t);
    popOsc.frequency.exponentialRampToValueAtTime(290, t + 0.048);

    popGain.gain.setValueAtTime(MIN_GAIN, t);
    popGain.gain.exponentialRampToValueAtTime(0.068, t + 0.01);
    popGain.gain.exponentialRampToValueAtTime(MIN_GAIN, t + 0.072);

    popOsc.connect(popGain);
    popGain.connect(masterBus);
    popOsc.start(t);
    popOsc.stop(t + 0.09);

    // 2) Subtle warm harmonic sine glint (kept below 900Hz so speakers stay velvety smooth)
    const chimeOsc = ctx.createOscillator();
    const chimeGain = ctx.createGain();
    chimeOsc.type = 'sine';
    chimeOsc.frequency.setValueAtTime(660, t);
    chimeOsc.frequency.exponentialRampToValueAtTime(840, t + 0.04);

    chimeGain.gain.setValueAtTime(MIN_GAIN, t);
    chimeGain.gain.exponentialRampToValueAtTime(0.026, t + 0.012);
    chimeGain.gain.exponentialRampToValueAtTime(MIN_GAIN, t + 0.11);

    chimeOsc.connect(chimeGain);
    chimeGain.connect(masterBus);
    chimeOsc.start(t);
    chimeOsc.stop(t + 0.125);
  } catch {
    // ignore Web Audio synthesis issues
  }
}

/** Soft airy whoosh on page navigation transitions, routed through master low-pass + compressor. */
export function playWhooshSound(): void {
  const ctx = getAudioContext();
  if (!ctx || ctx.state !== 'running' || document.hidden) return;

  try {
    const t = ctx.currentTime;
    const masterBus = ensureMasterBus(ctx);

    const source = ctx.createBufferSource();
    source.buffer = getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(1.4, t);
    filter.frequency.setValueAtTime(320, t);
    filter.frequency.exponentialRampToValueAtTime(760, t + 0.14);
    filter.frequency.exponentialRampToValueAtTime(360, t + 0.3);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(MIN_GAIN, t);
    gain.gain.exponentialRampToValueAtTime(0.018, t + 0.08);
    gain.gain.exponentialRampToValueAtTime(MIN_GAIN, t + 0.32);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(masterBus);

    source.start(t);
    source.stop(t + 0.34);

    const tone = ctx.createOscillator();
    const tGain = ctx.createGain();
    tone.type = 'sine';
    tone.frequency.setValueAtTime(260, t);
    tone.frequency.exponentialRampToValueAtTime(392, t + 0.24);

    tGain.gain.setValueAtTime(MIN_GAIN, t);
    tGain.gain.exponentialRampToValueAtTime(0.012, t + 0.07);
    tGain.gain.exponentialRampToValueAtTime(MIN_GAIN, t + 0.28);

    tone.connect(tGain);
    tGain.connect(masterBus);
    tone.start(t);
    tone.stop(t + 0.3);
  } catch {
    // ignore Web Audio synthesis issues
  }
}

/** Enables ambient music only on allowed screens (Splash & Home); keeps click sounds alive everywhere. */
export function setAmbientAllowed(allowed: boolean): void {
  ambientAllowed = allowed;
  if (!allowed) {
    stopMelodyScheduler();
    if (ambientMasterGain && sharedAudioCtx) {
      try {
        rampAmbientGain(sharedAudioCtx, MIN_GAIN, 0.14);
      } catch {
        // ignore audio scheduling errors
      }
    }
    return;
  }

  if (ambientStarted && sharedAudioCtx && !suspendedByLifecycle && !document.hidden) {
    const resumeAndFade = () => {
      if (!sharedAudioCtx || !ambientAllowed || document.hidden) return;
      rampAmbientGain(sharedAudioCtx, TARGET_MUSIC_GAIN, 0.5);
      startMelodyScheduler();
    };
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().then(resumeAndFade).catch(() => {});
    } else {
      resumeAndFade();
    }
  }
}

/** Silently unlocks Web Audio on the very first user gesture so clicks and (where allowed) ambient music start smoothly. */
export function primeUiAudio(): void {
  const ctx = getAudioContext();
  if (document.hidden) return;
  if (!ambientAllowed) {
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return;
  }
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().then(() => startAmbientLoop()).catch(() => {});
  } else {
    startAmbientLoop();
  }
  if (ambientMasterGain && ctx && ctx.state === 'running' && ambientMasterGain.gain.value < 0.01) {
    rampAmbientGain(ctx, TARGET_MUSIC_GAIN, 0.5);
  }
}
