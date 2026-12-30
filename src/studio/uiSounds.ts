// Procedural Web Audio API engine for MULTI STUDIO:
// 1) Restored smooth, warm, futuristic ambient melody (Amaj9 -> F#m9 -> Dmaj9 -> E6/9)
//    at a balanced, pleasant, moderate volume clearly audible during a presentation.
// 2) STRICT PAGE RULE: Ambient music plays ONLY on the 3D Rotating Remote Intro & Home page.
//    It pauses immediately inside ANY inner page, tool, or Space Bot, and resumes on return.
// 3) Crisp tactile click sound + celebratory party popper sound for exit confetti.
// Zero external audio files and zero speaker/mute UI elements.

let sharedAudioCtx: AudioContext | null = null;
let masterFilterNode: BiquadFilterNode | null = null;
let masterCompressorNode: DynamicsCompressorNode | null = null;
let masterInputGain: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let lastClickAt = 0;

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
const TARGET_MUSIC_GAIN = 0.17; // Balanced, pleasant, moderate volume for live presentation
const MASTER_LOWPASS_HZ = 1450; // Warm, crystal-clear sine presence without harshness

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
  lowpass.Q.setValueAtTime(0.6, now);

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-20, now);
  compressor.knee.setValueAtTime(24, now);
  compressor.ratio.setValueAtTime(6, now);
  compressor.attack.setValueAtTime(0.008, now);
  compressor.release.setValueAtTime(0.24, now);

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
    sharedAudioCtx.resume().catch(() => {});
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

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1250, now);
  filter.frequency.exponentialRampToValueAtTime(480, now + duration);

  gain.gain.setValueAtTime(MIN_GAIN, now);
  gain.gain.exponentialRampToValueAtTime(Math.max(MIN_GAIN, volume), now + 0.042);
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
  osc2.frequency.setValueAtTime(freq * 1.25, now);

  g2.gain.setValueAtTime(0.28, now);

  gain.gain.setValueAtTime(MIN_GAIN, now);
  gain.gain.exponentialRampToValueAtTime(0.09, now + 0.085);
  gain.gain.exponentialRampToValueAtTime(MIN_GAIN, now + 2.15);

  osc.connect(gain);
  osc2.connect(g2);
  g2.connect(gain);
  gain.connect(dest);

  osc.start(now);
  osc2.start(now);
  osc.stop(now + 2.25);
  osc2.stop(now + 2.25);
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
    const accent = noteIdx === 0 || noteIdx === 4 ? 0.12 : 0.085;
    playSynthPluck(sharedAudioCtx, ambientDelayInput, freq, accent, 0.82);

    stepIndex = (stepIndex + 1) % (CHORD_PROGRESSION.length * 8);
  };

  tick();
  melodyTimerId = window.setInterval(tick, 440);
}

/** Starts the smooth, warm original ambient melody at balanced presentation volume. */
export function startAmbientLoop(): void {
  if (!ambientAllowed) return;
  const ctx = getAudioContext();
  if (!ctx || document.hidden) return;
  if (ambientStarted) {
    suspendedByLifecycle = false;
    if (ctx.state === 'running') {
      rampAmbientGain(ctx, TARGET_MUSIC_GAIN, 0.4);
      startMelodyScheduler();
    } else if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          if (!ambientAllowed || !sharedAudioCtx) return;
          rampAmbientGain(sharedAudioCtx, TARGET_MUSIC_GAIN, 0.4);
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
      ambientGain.gain.exponentialRampToValueAtTime(TARGET_MUSIC_GAIN, now + 0.9);
      ambientMasterGain = ambientGain;

      // Smooth breathing low-pass filter for the warm sine pad
      const padFilter = ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.setValueAtTime(720, now);
      padFilter.Q.setValueAtTime(0.6, now);

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.08, now);
      lfoGain.gain.setValueAtTime(180, now);
      lfo.connect(lfoGain);
      lfoGain.connect(padFilter.frequency);
      lfo.start(now);

      const padBus = ctx.createGain();
      padBus.gain.setValueAtTime(0.32, now);

      padOscillators = CHORD_PROGRESSION[0].pad.map((freq, idx) => {
        const osc = ctx.createOscillator();
        const vGain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime(idx % 2 === 0 ? -3 : 3, now);
        vGain.gain.setValueAtTime(idx === 0 ? 0.36 : 0.22, now);
        osc.connect(vGain);
        vGain.connect(padFilter);
        osc.start(now);
        return { osc, gain: vGain };
      });
      padFilter.connect(padBus);
      padBus.connect(ambientGain);

      // Gentle filtered echo bus for dreamy spatial depth
      const delaySend = ctx.createGain();
      delaySend.gain.setValueAtTime(0.9, now);
      ambientDelayInput = delaySend;

      const delayNode = ctx.createDelay(1.0);
      delayNode.delayTime.setValueAtTime(0.32, now);

      const delayFilter = ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.setValueAtTime(1100, now);

      const delayFeedback = ctx.createGain();
      delayFeedback.gain.setValueAtTime(0.34, now);

      const delayWet = ctx.createGain();
      delayWet.gain.setValueAtTime(0.4, now);

      delaySend.connect(ambientGain);
      delaySend.connect(delayNode);
      delayNode.connect(delayFilter);
      delayFilter.connect(delayWet);
      delayWet.connect(ambientGain);
      delayFilter.connect(delayFeedback);
      delayFeedback.connect(delayNode);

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

/** Crisp, modern, tactile UI button click sound. */
export function playClickSound(): void {
  const nowMs = performance.now();
  if (nowMs - lastClickAt < 40) return;
  lastClickAt = nowMs;

  const ctx = getAudioContext();
  if (!ctx || ctx.state !== 'running' || document.hidden) return;

  try {
    const t = ctx.currentTime;
    const masterBus = ensureMasterBus(ctx);

    const punch = ctx.createOscillator();
    const pGain = ctx.createGain();
    punch.type = 'triangle';
    punch.frequency.setValueAtTime(640, t);
    punch.frequency.exponentialRampToValueAtTime(210, t + 0.042);
    pGain.gain.setValueAtTime(MIN_GAIN, t);
    pGain.gain.linearRampToValueAtTime(0.14, t + 0.005);
    pGain.gain.exponentialRampToValueAtTime(MIN_GAIN, t + 0.056);
    punch.connect(pGain);
    pGain.connect(masterBus);
    punch.start(t);
    punch.stop(t + 0.07);

    const chimeOsc = ctx.createOscillator();
    const chimeGain = ctx.createGain();
    chimeOsc.type = 'sine';
    chimeOsc.frequency.setValueAtTime(880, t + 0.004);
    chimeOsc.frequency.exponentialRampToValueAtTime(1180, t + 0.045);
    chimeGain.gain.setValueAtTime(MIN_GAIN, t + 0.004);
    chimeGain.gain.linearRampToValueAtTime(0.05, t + 0.01);
    chimeGain.gain.exponentialRampToValueAtTime(MIN_GAIN, t + 0.082);
    chimeOsc.connect(chimeGain);
    chimeGain.connect(masterBus);
    chimeOsc.start(t + 0.004);
    chimeOsc.stop(t + 0.095);
  } catch {
    // ignore Web Audio synthesis issues
  }
}

export const playTapSound = playClickSound;

/** Soft airy whoosh on page navigation transitions. */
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
    filter.frequency.setValueAtTime(340, t);
    filter.frequency.exponentialRampToValueAtTime(920, t + 0.14);
    filter.frequency.exponentialRampToValueAtTime(380, t + 0.3);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(MIN_GAIN, t);
    gain.gain.exponentialRampToValueAtTime(0.045, t + 0.07);
    gain.gain.exponentialRampToValueAtTime(MIN_GAIN, t + 0.31);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(masterBus);
    source.start(t);
    source.stop(t + 0.33);
  } catch {
    // ignore Web Audio synthesis issues
  }
}

/** Celebratory party popper cannon burst + sparkling chime shower on exit celebration. */
export function playPartyPopSound(): void {
  const ctx = getAudioContext();
  if (!ctx || document.hidden) return;

  const fire = () => {
    try {
      const t = ctx.currentTime;
      const dest = ctx.destination;

      // Twin cannon cork pop transients
      [0, 0.065].forEach((offset) => {
        const popTime = t + offset;
        const popOsc = ctx.createOscillator();
        const popGain = ctx.createGain();
        popOsc.type = 'sine';
        popOsc.frequency.setValueAtTime(240, popTime);
        popOsc.frequency.exponentialRampToValueAtTime(52, popTime + 0.11);
        popGain.gain.setValueAtTime(0.001, popTime);
        popGain.gain.linearRampToValueAtTime(0.32, popTime + 0.006);
        popGain.gain.exponentialRampToValueAtTime(MIN_GAIN, popTime + 0.14);
        popOsc.connect(popGain);
        popGain.connect(dest);
        popOsc.start(popTime);
        popOsc.stop(popTime + 0.16);

        // Crisp paper burst crackle
        const burst = ctx.createBufferSource();
        burst.buffer = getNoiseBuffer(ctx);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1950, popTime);
        bp.Q.setValueAtTime(1.1, popTime);
        const bGain = ctx.createGain();
        bGain.gain.setValueAtTime(0.001, popTime);
        bGain.gain.linearRampToValueAtTime(0.26, popTime + 0.008);
        bGain.gain.exponentialRampToValueAtTime(MIN_GAIN, popTime + 0.16);
        burst.connect(bp);
        bp.connect(bGain);
        bGain.connect(dest);
        burst.start(popTime);
        burst.stop(popTime + 0.18);
      });

      // Uplifting shimmering celebration arpeggio (C5 - E5 - G5 - B5 - C6)
      [523.25, 659.25, 783.99, 987.77, 1046.5].forEach((freq, idx) => {
        const noteTime = t + 0.07 + idx * 0.055;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, noteTime);
        gain.gain.setValueAtTime(MIN_GAIN, noteTime);
        gain.gain.linearRampToValueAtTime(0.11, noteTime + 0.015);
        gain.gain.exponentialRampToValueAtTime(MIN_GAIN, noteTime + 0.55);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(noteTime);
        osc.stop(noteTime + 0.6);
      });
    } catch {
      // ignore Web Audio errors
    }
  };

  if (ctx.state === 'suspended') {
    ctx.resume().then(fire).catch(() => {});
  } else {
    fire();
  }
}

/** STRICT PAGE RULE: Enables smooth ambient music ONLY on 3D Remote Intro & Home page. */
export function setAmbientAllowed(allowed: boolean): void {
  ambientAllowed = allowed;
  if (!allowed) {
    stopMelodyScheduler();
    if (ambientMasterGain && sharedAudioCtx) {
      try {
        rampAmbientGain(sharedAudioCtx, MIN_GAIN, 0.12);
      } catch {
        // ignore audio scheduling errors
      }
    }
    return;
  }

  if (ambientStarted && sharedAudioCtx && !suspendedByLifecycle && !document.hidden) {
    const resumeAndFade = () => {
      if (!sharedAudioCtx || !ambientAllowed || document.hidden) return;
      rampAmbientGain(sharedAudioCtx, TARGET_MUSIC_GAIN, 0.45);
      startMelodyScheduler();
    };
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().then(resumeAndFade).catch(() => {});
    } else {
      resumeAndFade();
    }
  } else if (!ambientStarted && sharedAudioCtx && !document.hidden) {
    startAmbientLoop();
  }
}

/** Silently unlocks Web Audio on the first user gesture. */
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
  if (ambientMasterGain && ctx && ctx.state === 'running' && ambientMasterGain.gain.value < 0.02) {
    rampAmbientGain(ctx, TARGET_MUSIC_GAIN, 0.45);
  }
}
