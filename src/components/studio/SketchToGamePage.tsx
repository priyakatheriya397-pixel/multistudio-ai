import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Brush,
  Camera,
  Check,
  Eraser,
  Eye,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
  ScanLine,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AnalyzedSketchLevel,
  WORLD_H,
  WORLD_W,
  analyzeSketchImage,
  generateSampleSketchDataUrl,
} from '../../studio/sketchProcessor';

interface SketchToGamePageProps {
  onGoHome: () => void;
}

type StudioStage = 'input' | 'scanning' | 'playing' | 'paused' | 'won';
type BrushKind = 'platform' | 'hazard' | 'goal' | 'erase';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  color: string;
}

interface PlayerState {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  grounded: boolean;
  facing: 1 | -1;
  coyoteTimer: number;
  jumpBufferTimer: number;
  jumpsLeft: number;
  squashX: number;
  squashY: number;
  invulnTimer: number;
}

const GRAVITY = 1520;
const MOVE_SPEED = 295;
const JUMP_VELOCITY = -565;
const DOUBLE_JUMP_VELOCITY = -505;
const PLAYER_W = 26;
const PLAYER_H = 34;

function playSynthTone(
  audioCtxRef: React.MutableRefObject<AudioContext | null>,
  muted: boolean,
  kind: 'jump' | 'double' | 'land' | 'hurt' | 'win'
) {
  if (muted || typeof window === 'undefined') return;
  try {
    const AudioCtor =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtor();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime;

    if (kind === 'win') {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.09);
        gain.gain.setValueAtTime(0.001, now + i * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.11, now + i * 0.09 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.36);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.09);
        osc.stop(now + i * 0.09 + 0.38);
      });
      return;
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (kind === 'jump') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.13);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (kind === 'double') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(380, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.14);
      gain.gain.setValueAtTime(0.085, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.16);
    } else if (kind === 'land') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(65, now + 0.08);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.start(now);
      osc.stop(now + 0.1);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.22);
      gain.gain.setValueAtTime(0.085, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.start(now);
      osc.stop(now + 0.25);
    }
  } catch {
    // ignore Web Audio blocks gracefully
  }
}

export const SketchToGamePage: React.FC<SketchToGamePageProps> = ({ onGoHome }) => {
  const [stage, setStage] = useState<StudioStage>('input');
  const [sourceDataUrl, setSourceDataUrl] = useState<string>('');
  const [level, setLevel] = useState<AnalyzedSketchLevel | null>(null);
  const [sensitivity, setSensitivity] = useState<number>(54);
  const [showSketchOverlay, setShowSketchOverlay] = useState<boolean>(true);
  const [muted, setMuted] = useState<boolean>(false);
  const [scanError, setScanError] = useState<string>('');
  const [isDraggingFile, setIsDraggingFile] = useState<boolean>(false);

  // Camera live capture state
  const [cameraOpen, setCameraOpen] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string>('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  // Optional live Draw Pad for desktop/judge quick testing
  const [drawPadOpen, setDrawPadOpen] = useState<boolean>(false);
  const [brush, setBrush] = useState<BrushKind>('platform');
  const drawPadRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef<boolean>(false);
  const lastDrawPtRef = useRef<{ x: number; y: number } | null>(null);

  // Game runtime HUD & stats
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [deaths, setDeaths] = useState<number>(0);
  const [touchState, setTouchState] = useState({ left: false, right: false });

  // Canvas & simulation refs
  const gameCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sketchImgRef = useRef<HTMLImageElement | null>(null);
  const stageRef = useRef<StudioStage>(stage);
  const levelRef = useRef<AnalyzedSketchLevel | null>(level);
  const showOverlayRef = useRef<boolean>(showSketchOverlay);
  const mutedRef = useRef<boolean>(muted);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const keysRef = useRef({ left: false, right: false, jumpHeld: false });
  const playerRef = useRef<PlayerState>({
    x: 80,
    y: 360,
    w: PLAYER_W,
    h: PLAYER_H,
    vx: 0,
    vy: 0,
    grounded: false,
    facing: 1,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    jumpsLeft: 2,
    squashX: 1,
    squashY: 1,
    invulnTimer: 0,
  });
  const particlesRef = useRef<Particle[]>([]);
  const confettiRef = useRef<ConfettiPiece[]>([]);
  const timerStartRef = useRef<number>(0);
  const timerAccumRef = useRef<number>(0);
  const shakeRef = useRef<number>(0);
  const scanTimerRef = useRef<number | null>(null);

  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);

  useEffect(() => {
    levelRef.current = level;
  }, [level]);

  useEffect(() => {
    showOverlayRef.current = showSketchOverlay;
  }, [showSketchOverlay]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  const stopCamera = useCallback(() => {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((track) => track.stop());
      cameraStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOpen(false);
  }, []);

  // Cleanup camera stream and scan timers on unmount
  useEffect(() => {
    return () => {
      if (scanTimerRef.current !== null) window.clearTimeout(scanTimerRef.current);
      if (cameraStreamRef.current) {
        cameraStreamRef.current.getTracks().forEach((t) => t.stop());
        cameraStreamRef.current = null;
      }
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => undefined);
      }
    };
  }, []);

  const resetPlayerToSpawn = useCallback((lvl: AnalyzedSketchLevel | null) => {
    const sx = lvl ? lvl.spawn.x : 80;
    const sy = lvl ? lvl.spawn.y : 360;
    playerRef.current = {
      x: sx,
      y: sy,
      w: PLAYER_W,
      h: PLAYER_H,
      vx: 0,
      vy: 0,
      grounded: false,
      facing: 1,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      jumpsLeft: 2,
      squashX: 1,
      squashY: 1,
      invulnTimer: 0.25,
    };
    particlesRef.current = [];
  }, []);

  const spawnBurst = useCallback((x: number, y: number, color: string, count: number, speed = 170) => {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = speed * (0.4 + Math.random() * 0.8);
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        life: 0.35 + Math.random() * 0.3,
        maxLife: 0.65,
        size: 2.5 + Math.random() * 3.5,
        color,
      });
    }
  }, []);

  const spawnConfetti = useCallback(() => {
    const colors = ['#6366f1', '#22d3ee', '#a855f7', '#10b981', '#fbbf24', '#f43f5e'];
    confettiRef.current = Array.from({ length: 110 }, () => ({
      x: Math.random() * WORLD_W,
      y: -20 - Math.random() * 240,
      vx: (Math.random() - 0.5) * 140,
      vy: 120 + Math.random() * 190,
      size: 6 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 7,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));
  }, []);

  const beginScanAndPlay = useCallback(
    async (dataUrl: string, customSensitivity?: number) => {
      if (!dataUrl) return;
      stopCamera();
      setScanError('');
      setSourceDataUrl(dataUrl);
      setDrawPadOpen(false);
      setStage('scanning');

      const sens = customSensitivity ?? sensitivity;
      const img = new Image();
      img.onload = () => {
        sketchImgRef.current = img;
      };
      img.src = dataUrl;

      try {
        const [analyzed] = await Promise.all([
          analyzeSketchImage(dataUrl, sens),
          new Promise<void>((resolve) => {
            scanTimerRef.current = window.setTimeout(() => resolve(), 1300);
          }),
        ]);
        setLevel(analyzed);
        levelRef.current = analyzed;
        resetPlayerToSpawn(analyzed);
        confettiRef.current = [];
        setDeaths(0);
        setElapsedSec(0);
        timerAccumRef.current = 0;
        timerStartRef.current = performance.now();
        setStage('playing');
      } catch (err) {
        setScanError(
          err instanceof Error ? err.message : 'Could not analyze that drawing. Try another photo.'
        );
        setStage('input');
      }
    },
    [resetPlayerToSpawn, sensitivity, stopCamera]
  );

  // Live sensitivity re-scan when playing/paused
  const rescanTimerRef = useRef<number | null>(null);
  const handleSensitivityChange = (nextVal: number) => {
    setSensitivity(nextVal);
    if (!sourceDataUrl || (stage !== 'playing' && stage !== 'paused')) return;
    if (rescanTimerRef.current !== null) window.clearTimeout(rescanTimerRef.current);
    rescanTimerRef.current = window.setTimeout(async () => {
      try {
        const analyzed = await analyzeSketchImage(sourceDataUrl, nextVal);
        setLevel(analyzed);
        levelRef.current = analyzed;
      } catch {
        // ignore transient slider error
      }
    }, 110);
  };

  const handleRestartLevel = useCallback(() => {
    if (!levelRef.current) return;
    resetPlayerToSpawn(levelRef.current);
    confettiRef.current = [];
    setElapsedSec(0);
    timerAccumRef.current = 0;
    timerStartRef.current = performance.now();
    setStage('playing');
  }, [resetPlayerToSpawn]);

  const handleTogglePause = useCallback(() => {
    if (stageRef.current === 'playing') {
      timerAccumRef.current += (performance.now() - timerStartRef.current) / 1000;
      setStage('paused');
    } else if (stageRef.current === 'paused') {
      timerStartRef.current = performance.now();
      setStage('playing');
    }
  }, []);

  const handleJumpTrigger = useCallback(() => {
    if (stageRef.current !== 'playing') return;
    playerRef.current.jumpBufferTimer = 0.13;
  }, []);

  const readImageFile = useCallback(
    (file: File | undefined | null) => {
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        setScanError('Please choose a valid PNG, JPG, or WEBP image.');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          void beginScanAndPlay(reader.result);
        }
      };
      reader.onerror = () => setScanError('Could not read the selected image file.');
      reader.readAsDataURL(file);
    },
    [beginScanAndPlay]
  );

  const openLiveCamera = async () => {
    setCameraError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      cameraInputRef.current?.click();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      cameraStreamRef.current = stream;
      setCameraOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => undefined);
        }
      });
    } catch {
      setCameraError('Camera access was blocked. Opening photo picker or upload your drawing instead.');
      cameraInputRef.current?.click();
    }
  };

  const captureFromLiveCamera = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;
    const cap = document.createElement('canvas');
    cap.width = WORLD_W;
    cap.height = WORLD_H;
    const ctx = cap.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    const scale = Math.min(WORLD_W / video.videoWidth, WORLD_H / video.videoHeight);
    const dw = video.videoWidth * scale;
    const dh = video.videoHeight * scale;
    ctx.drawImage(video, (WORLD_W - dw) / 2, (WORLD_H - dh) / 2, dw, dh);
    void beginScanAndPlay(cap.toDataURL('image/png'));
  };

  // Initialize blank paper on the inline Draw Pad when opened
  useEffect(() => {
    if (!drawPadOpen) return;
    const pad = drawPadRef.current;
    if (!pad) return;
    const ctx = pad.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, pad.width, pad.height);
    // Faint starter shelf hint so new drawings immediately feel approachable
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.lineWidth = 1;
    for (let y = 36; y < pad.height; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(pad.width, y);
      ctx.stroke();
    }
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(60, 430);
    ctx.lineTo(260, 430);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(320, 360);
    ctx.lineTo(520, 360);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(590, 290);
    ctx.lineTo(840, 290);
    ctx.stroke();
    // Green goal circle
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(780, 232, 22, 0, Math.PI * 2);
    ctx.fill();
  }, [drawPadOpen]);

  const getPadCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pad = drawPadRef.current;
    if (!pad) return { x: 0, y: 0 };
    const rect = pad.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * pad.width,
      y: ((e.clientY - rect.top) / rect.height) * pad.height,
    };
  };

  const handlePadDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getPadCoords(e);
    lastDrawPtRef.current = pt;
    const ctx = drawPadRef.current?.getContext('2d');
    if (!ctx) return;
    if (brush === 'goal') {
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 20, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle =
        brush === 'platform' ? '#111827' : brush === 'hazard' ? '#ef4444' : '#f8fafc';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, brush === 'erase' ? 22 : 9, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const handlePadMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || brush === 'goal') return;
    const ctx = drawPadRef.current?.getContext('2d');
    const prev = lastDrawPtRef.current;
    if (!ctx || !prev) return;
    const pt = getPadCoords(e);
    ctx.strokeStyle =
      brush === 'platform' ? '#111827' : brush === 'hazard' ? '#ef4444' : '#f8fafc';
    ctx.lineWidth = brush === 'erase' ? 44 : 18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    lastDrawPtRef.current = pt;
  };

  const handlePadUp = () => {
    drawingRef.current = false;
    lastDrawPtRef.current = null;
  };

  const clearDrawPad = () => {
    const pad = drawPadRef.current;
    if (!pad) return;
    const ctx = pad.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, pad.width, pad.height);
  };

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (stageRef.current === 'input' || stageRef.current === 'scanning') return;
      if (
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight' ||
        e.key === 'ArrowUp' ||
        e.key === ' '
      ) {
        e.preventDefault();
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = true;
      if (
        e.key === 'ArrowUp' ||
        e.key === 'w' ||
        e.key === 'W' ||
        e.key === ' '
      ) {
        if (!keysRef.current.jumpHeld) {
          handleJumpTrigger();
        }
        keysRef.current.jumpHeld = true;
      }
      if (e.key === 'r' || e.key === 'R') handleRestartLevel();
      if (e.key === 'p' || e.key === 'P') handleTogglePause();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = false;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') {
        keysRef.current.jumpHeld = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [handleJumpTrigger, handleRestartLevel, handleTogglePause]);

  // Main 2D HTML5 Canvas Game Engine Loop
  useEffect(() => {
    if (stage !== 'playing' && stage !== 'paused' && stage !== 'won') return;
    const canvas = gameCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = WORLD_W * dpr;
    canvas.height = WORLD_H * dpr;

    let rafId = 0;
    let lastTs = performance.now();
    let elapsedUiTick = 0;

    const loop = (ts: number) => {
      const dt = Math.min((ts - lastTs) / 1000, 0.033);
      lastTs = ts;
      const nowSec = ts / 1000;
      const curStage = stageRef.current;
      const lvl = levelRef.current;
      const p = playerRef.current;

      // Update simulation only while actively playing
      if (curStage === 'playing' && lvl) {
        elapsedUiTick += dt;
        if (elapsedUiTick > 0.1) {
          elapsedUiTick = 0;
          setElapsedSec(timerAccumRef.current + (ts - timerStartRef.current) / 1000);
        }

        // Horizontal velocity
        const moveDir = (keysRef.current.right ? 1 : 0) - (keysRef.current.left ? 1 : 0);
        if (moveDir !== 0) {
          p.vx += (moveDir * MOVE_SPEED - p.vx) * Math.min(1, dt * 16);
          p.facing = moveDir > 0 ? 1 : -1;
        } else {
          p.vx *= Math.pow(0.001, dt);
          if (Math.abs(p.vx) < 4) p.vx = 0;
        }

        // Coyote time & jump buffer
        if (p.grounded) {
          p.coyoteTimer = 0.11;
          p.jumpsLeft = 2;
        } else {
          p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
        }
        if (p.jumpBufferTimer > 0) p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
        if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);

        if (p.jumpBufferTimer > 0) {
          if (p.coyoteTimer > 0) {
            p.vy = JUMP_VELOCITY;
            p.grounded = false;
            p.coyoteTimer = 0;
            p.jumpBufferTimer = 0;
            p.jumpsLeft = 1;
            p.squashX = 0.78;
            p.squashY = 1.24;
            spawnBurst(p.x + p.w / 2, p.y + p.h, '#22d3ee', 8, 120);
            playSynthTone(audioCtxRef, mutedRef.current, 'jump');
          } else if (p.jumpsLeft > 0) {
            p.vy = DOUBLE_JUMP_VELOCITY;
            p.jumpBufferTimer = 0;
            p.jumpsLeft -= 1;
            p.squashX = 0.8;
            p.squashY = 1.22;
            spawnBurst(p.x + p.w / 2, p.y + p.h, '#a855f7', 11, 160);
            playSynthTone(audioCtxRef, mutedRef.current, 'double');
          }
        }

        // Apply gravity
        p.vy = Math.min(820, p.vy + GRAVITY * dt);

        // Axis-separated X collision
        p.x += p.vx * dt;
        if (p.x < 6) {
          p.x = 6;
          p.vx = 0;
        } else if (p.x + p.w > WORLD_W - 6) {
          p.x = WORLD_W - 6 - p.w;
          p.vx = 0;
        }
        for (const plat of lvl.platforms) {
          if (
            p.x < plat.x + plat.w &&
            p.x + p.w > plat.x &&
            p.y + 4 < plat.y + plat.h &&
            p.y + p.h - 4 > plat.y
          ) {
            if (p.vx > 0) p.x = plat.x - p.w;
            else if (p.vx < 0) p.x = plat.x + plat.w;
            p.vx = 0;
          }
        }

        // Axis-separated Y collision
        const wasGrounded = p.grounded;
        p.grounded = false;
        p.y += p.vy * dt;
        for (const plat of lvl.platforms) {
          if (
            p.x + 2 < plat.x + plat.w &&
            p.x + p.w - 2 > plat.x &&
            p.y < plat.y + plat.h &&
            p.y + p.h > plat.y
          ) {
            if (p.vy >= 0 && p.y + p.h - p.vy * dt <= plat.y + 18) {
              p.y = plat.y - p.h;
              if (!wasGrounded && p.vy > 210) {
                p.squashX = 1.24;
                p.squashY = 0.78;
                spawnBurst(p.x + p.w / 2, p.y + p.h, '#94a3b8', 6, 90);
                playSynthTone(audioCtxRef, mutedRef.current, 'land');
              }
              p.vy = 0;
              p.grounded = true;
            } else if (p.vy < 0 && p.y - p.vy * dt >= plat.y + plat.h - 14) {
              p.y = plat.y + plat.h;
              p.vy = 0;
            }
          }
        }

        // Spring squash/stretch back toward (1,1)
        p.squashX += (1 - p.squashX) * Math.min(1, dt * 14);
        p.squashY += (1 - p.squashY) * Math.min(1, dt * 14);

        // Motion trail particle when moving fast
        if ((Math.abs(p.vx) > 150 || Math.abs(p.vy) > 220) && Math.random() < 0.35) {
          particlesRef.current.push({
            x: p.x + p.w / 2 + (Math.random() - 0.5) * 10,
            y: p.y + p.h * 0.6,
            vx: -p.vx * 0.08,
            vy: -20 + Math.random() * 20,
            life: 0.25,
            maxLife: 0.25,
            size: 2.5,
            color: p.jumpsLeft === 0 ? '#a855f7' : '#22d3ee',
          });
        }

        // Hazard / Void collision check
        const fellOff = p.y > WORLD_H + 40;
        let hitHazard = false;
        if (!fellOff && p.invulnTimer <= 0) {
          for (const h of lvl.hazards) {
            if (
              p.x + 4 < h.x + h.w &&
              p.x + p.w - 4 > h.x &&
              p.y + 4 < h.y + h.h &&
              p.y + p.h - 2 > h.y
            ) {
              hitHazard = true;
              break;
            }
          }
        }
        if (fellOff || hitHazard) {
          setDeaths((d) => d + 1);
          shakeRef.current = 0.24;
          spawnBurst(p.x + p.w / 2, Math.min(p.y + p.h / 2, WORLD_H - 12), '#f43f5e', 18, 220);
          playSynthTone(audioCtxRef, mutedRef.current, 'hurt');
          resetPlayerToSpawn(lvl);
        }

        // Goal portal reached!
        const cx = p.x + p.w / 2;
        const cy = p.y + p.h / 2;
        const dist = Math.hypot(cx - lvl.goal.x, cy - lvl.goal.y);
        if (dist < lvl.goal.r + 18) {
          const finalElapsed = timerAccumRef.current + (ts - timerStartRef.current) / 1000;
          setElapsedSec(finalElapsed);
          spawnBurst(lvl.goal.x, lvl.goal.y, '#10b981', 28, 260);
          spawnConfetti();
          playSynthTone(audioCtxRef, mutedRef.current, 'win');
          setStage('won');
        }
      }

      // Update particles & confetti
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const pt = particlesRef.current[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 280 * dt;
        pt.life -= dt;
        if (pt.life <= 0) particlesRef.current.splice(i, 1);
      }
      if (curStage === 'won') {
        for (const c of confettiRef.current) {
          c.x += c.vx * dt;
          c.y += c.vy * dt;
          c.rot += c.vrot * dt;
          if (c.y > WORLD_H + 30) {
            c.y = -18;
            c.x = Math.random() * WORLD_W;
          }
        }
      }
      if (shakeRef.current > 0) shakeRef.current = Math.max(0, shakeRef.current - dt);

      // ------- Render crisp DPR frame -------
      ctx.save();
      ctx.scale(dpr, dpr);

      if (shakeRef.current > 0) {
        const mag = shakeRef.current * 24;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      // Deep obsidian blueprint sky
      const sky = ctx.createLinearGradient(0, 0, 0, WORLD_H);
      sky.addColorStop(0, '#090a0f');
      sky.addColorStop(0.55, '#0d1020');
      sky.addColorStop(1, '#120f24');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      // Ambient corner glow orbs
      const glowLeft = ctx.createRadialGradient(140, 90, 10, 140, 90, 340);
      glowLeft.addColorStop(0, 'rgba(99, 102, 241, 0.16)');
      glowLeft.addColorStop(1, 'rgba(99, 102, 241, 0)');
      ctx.fillStyle = glowLeft;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      const glowRight = ctx.createRadialGradient(WORLD_W - 140, 160, 10, WORLD_W - 140, 160, 360);
      glowRight.addColorStop(0, 'rgba(34, 211, 238, 0.14)');
      glowRight.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.fillStyle = glowRight;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      // Blueprint grid
      ctx.strokeStyle = 'rgba(129, 140, 248, 0.08)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < WORLD_W; gx += 40) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, WORLD_H);
        ctx.stroke();
      }
      for (let gy = 0; gy < WORLD_H; gy += 40) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(WORLD_W, gy);
        ctx.stroke();
      }

      // Optional faint overlay of original drawing
      if (showOverlayRef.current && sketchImgRef.current) {
        const img = sketchImgRef.current;
        const sc = Math.min(WORLD_W / img.width, WORLD_H / img.height);
        const dw = img.width * sc;
        const dh = img.height * sc;
        ctx.save();
        ctx.globalAlpha = 0.2;
        ctx.drawImage(img, (WORLD_W - dw) / 2, (WORLD_H - dh) / 2, dw, dh);
        ctx.restore();
      }

      if (lvl) {
        // Render solid platforms with neon indigo/cyan bevel caps
        for (const plat of lvl.platforms) {
          const pGrad = ctx.createLinearGradient(0, plat.y, 0, plat.y + plat.h);
          pGrad.addColorStop(0, '#1e293b');
          pGrad.addColorStop(1, '#0f172a');
          ctx.fillStyle = pGrad;
          ctx.beginPath();
          ctx.roundRect(plat.x, plat.y, plat.w, plat.h, 5);
          ctx.fill();

          ctx.strokeStyle = 'rgba(129, 140, 248, 0.55)';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Glowing cyan top walkable edge
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(plat.x + 2, plat.y, Math.max(0, plat.w - 4), Math.min(3, plat.h));
        }

        // Render lava/spike hazards
        for (const h of lvl.hazards) {
          const pulse = 0.72 + Math.sin(nowSec * 6 + h.x * 0.05) * 0.25;
          ctx.fillStyle = `rgba(244, 63, 94, ${pulse})`;
          const spikeCount = Math.max(1, Math.floor(h.w / 14));
          const sw = h.w / spikeCount;
          for (let i = 0; i < spikeCount; i++) {
            const sx = h.x + i * sw;
            ctx.beginPath();
            ctx.moveTo(sx, h.y + h.h);
            ctx.lineTo(sx + sw / 2, h.y);
            ctx.lineTo(sx + sw, h.y + h.h);
            ctx.closePath();
            ctx.fill();
          }
          ctx.strokeStyle = 'rgba(251, 113, 133, 0.9)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(h.x, h.y + h.h);
          ctx.lineTo(h.x + h.w, h.y + h.h);
          ctx.stroke();
        }

        // Render rotating Finish Portal
        const gx = lvl.goal.x;
        const gy = lvl.goal.y;
        const gr = lvl.goal.r;
        const portalHalo = ctx.createRadialGradient(gx, gy, 4, gx, gy, gr * 2.1);
        portalHalo.addColorStop(0, 'rgba(16, 185, 129, 0.55)');
        portalHalo.addColorStop(0.5, 'rgba(34, 211, 238, 0.2)');
        portalHalo.addColorStop(1, 'rgba(34, 211, 238, 0)');
        ctx.fillStyle = portalHalo;
        ctx.beginPath();
        ctx.arc(gx, gy, gr * 2.1, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(nowSec * 1.9);
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 3.5;
        ctx.setLineDash([12, 7]);
        ctx.beginPath();
        ctx.arc(0, 0, gr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.rotate(-nowSec * 3.8);
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, gr * 0.62, 0, Math.PI * 2);
        ctx.stroke();

        // Inner star diamond
        ctx.fillStyle = '#ecfdf5';
        ctx.beginPath();
        ctx.moveTo(0, -11);
        ctx.lineTo(8, 0);
        ctx.lineTo(0, 11);
        ctx.lineTo(-8, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Subtle floating label above goal
        ctx.fillStyle = 'rgba(167, 243, 208, 0.9)';
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('GOAL', gx, gy - gr - 10);
      }

      // Render particles
      for (const pt of particlesRef.current) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Render animated player character with squash & stretch
      ctx.save();
      const pivotX = p.x + p.w / 2;
      const pivotY = p.y + p.h;
      ctx.translate(pivotX, pivotY);
      ctx.scale(p.squashX, p.squashY);

      // Soft ground aura
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 14;
      const bodyGrad = ctx.createLinearGradient(-p.w / 2, -p.h, p.w / 2, 0);
      bodyGrad.addColorStop(0, '#818cf8');
      bodyGrad.addColorStop(1, '#22d3ee');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.roundRect(-p.w / 2, -p.h, p.w, p.h, 8);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Visor window
      ctx.fillStyle = '#090a0f';
      const visorX = p.facing > 0 ? -4 : -p.w / 2 + 3;
      ctx.beginPath();
      ctx.roundRect(visorX, -p.h + 7, 15, 11, 4);
      ctx.fill();

      // Glowing eyes
      ctx.fillStyle = '#67e8f9';
      const eyeBase = p.facing > 0 ? -1 : -p.w / 2 + 6;
      ctx.beginPath();
      ctx.arc(eyeBase + 3, -p.h + 12.5, 2.2, 0, Math.PI * 2);
      ctx.arc(eyeBase + 9.5, -p.h + 12.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Render confetti on win screen
      if (curStage === 'won') {
        for (const c of confettiRef.current) {
          ctx.save();
          ctx.translate(c.x, c.y);
          ctx.rotate(c.rot);
          ctx.fillStyle = c.color;
          ctx.fillRect(-c.size / 2, -c.size / 3, c.size, c.size * 0.66);
          ctx.restore();
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [resetPlayerToSpawn, spawnBurst, spawnConfetti, stage]);

  const setMoveLeft = (down: boolean) => {
    keysRef.current.left = down;
    setTouchState((prev) => ({ ...prev, left: down }));
  };
  const setMoveRight = (down: boolean) => {
    keysRef.current.right = down;
    setTouchState((prev) => ({ ...prev, right: down }));
  };

  return (
    <div className="min-h-screen bg-[#090A0F] text-slate-100 flex flex-col relative overflow-x-hidden">
      {/* Subtle obsidian aurora background lighting */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-32 left-1/4 w-[520px] h-[520px] rounded-full bg-indigo-600/14 blur-[120px]" />
        <div className="absolute top-1/3 right-0 w-[440px] h-[440px] rounded-full bg-cyan-500/12 blur-[120px]" />
        <div className="absolute bottom-0 left-0 w-[460px] h-[460px] rounded-full bg-violet-600/12 blur-[120px]" />
      </div>

      {/* Top Glass Header */}
      <header className="sticky top-0 z-40 h-16 px-3 sm:px-6 flex items-center justify-between gap-2 bg-[#090A0F]/82 backdrop-blur-xl border-b border-indigo-400/18">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onGoHome();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-400/25 bg-white/5 hover:bg-indigo-500/15 text-[13px] font-semibold text-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft size={15} />
            <span className="hidden sm:inline">Home</span>
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-400 flex items-center justify-center shadow-[0_0_20px_rgba(99,102,241,0.5)] shrink-0">
              <ScanLine size={16} className="text-white" />
            </span>
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-2">
                <h1 className="font-display text-[15px] sm:text-[17px] font-bold tracking-tight text-white truncate">
                  Draw to Game
                </h1>
                <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-indigo-500/25 border border-indigo-400/40 text-cyan-200 shrink-0">
                  NEW
                </span>
              </div>
              <p className="hidden md:block text-[11.5px] text-slate-400 truncate">
                Sketch-to-Game Studio · Turn any paper drawing into a playable platformer
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {(stage === 'playing' || stage === 'paused' || stage === 'won') && (
            <>
              <button
                type="button"
                onClick={handleTogglePause}
                aria-label={stage === 'paused' ? 'Resume game' : 'Pause game'}
                className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-indigo-400/25 bg-white/5 hover:bg-indigo-500/20 text-slate-100 cursor-pointer"
              >
                {stage === 'paused' ? <Play size={16} /> : <Pause size={16} />}
              </button>
              <button
                type="button"
                onClick={handleRestartLevel}
                title="Restart Level (R)"
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 h-9 rounded-xl border border-indigo-400/25 bg-white/5 hover:bg-indigo-500/20 text-[12.5px] font-semibold text-slate-100 cursor-pointer"
              >
                <RotateCcw size={14} />
                <span className="hidden sm:inline">Restart</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setStage('input');
                  setScanError('');
                }}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 h-9 rounded-xl border border-cyan-400/35 bg-cyan-500/12 hover:bg-cyan-500/22 text-[12.5px] font-semibold text-cyan-200 cursor-pointer"
              >
                <ScanLine size={14} />
                <span className="hidden sm:inline">Re-scan</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-indigo-400/25 bg-white/5 hover:bg-indigo-500/20 text-slate-200 cursor-pointer"
          >
            {muted ? <VolumeX size={16} className="text-rose-300" /> : <Volume2 size={16} className="text-cyan-300" />}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 py-6 sm:py-8 flex flex-col justify-center">
        {/* ---------------- INPUT HUB ---------------- */}
        {stage === 'input' && (
          <div className="space-y-6 animate-ms-fade-in">
            <div className="text-center max-w-2xl mx-auto space-y-2.5">
              <h2 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight leading-[1.1] bg-gradient-to-r from-indigo-300 via-white to-cyan-300 bg-clip-text text-transparent">
                Snap a Sketch. Play It Instantly.
              </h2>
              <p className="text-[14.5px] sm:text-[15.5px] text-slate-400 leading-relaxed">
                Draw platforms on paper with a dark pen, mark red hazards and a green finish star — our vision engine turns your photo into a live playable arcade level in one second.
              </p>
            </div>

            {scanError && (
              <div className="max-w-xl mx-auto rounded-2xl border border-rose-500/40 bg-rose-500/12 px-4 py-3 text-[13px] text-rose-200 text-center">
                {scanError}
              </div>
            )}
            {cameraError && (
              <div className="max-w-xl mx-auto rounded-2xl border border-amber-500/40 bg-amber-500/12 px-4 py-3 text-[13px] text-amber-200 text-center">
                {cameraError}
              </div>
            )}

            {/* Hidden Native Inputs */}
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => readImageFile(e.target.files?.[0])}
            />
            <input
              ref={uploadInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => readImageFile(e.target.files?.[0])}
            />

            {/* Primary 3-Card Capture Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* 1) Capture via Camera */}
              <button
                type="button"
                onClick={() => void openLiveCamera()}
                className="group relative rounded-2xl p-6 text-left bg-white/[0.04] backdrop-blur-xl border border-indigo-400/25 hover:border-cyan-400/65 hover:bg-indigo-500/[0.09] transition-all duration-200 hover:-translate-y-1 shadow-[0_12px_40px_rgba(0,0,0,0.45)] cursor-pointer flex flex-col justify-between min-h-[190px]"
              >
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500/30 to-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300 shadow-[0_0_24px_rgba(34,211,238,0.2)]">
                  <Camera size={24} />
                </div>
                <div className="mt-5">
                  <div className="font-display text-lg font-bold text-white group-hover:text-cyan-200 transition-colors">
                    Take Photo of Drawing
                  </div>
                  <p className="text-[13px] text-slate-400 mt-1 leading-relaxed">
                    Open your live camera viewfinder or phone camera to snap paper sketches.
                  </p>
                </div>
              </button>

              {/* 2) Upload Drawing (Drag & Drop) */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingFile(true);
                }}
                onDragLeave={() => setIsDraggingFile(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingFile(false);
                  readImageFile(e.dataTransfer.files?.[0]);
                }}
                onClick={() => uploadInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') uploadInputRef.current?.click();
                }}
                className={`group relative rounded-2xl p-6 text-left backdrop-blur-xl border transition-all duration-200 hover:-translate-y-1 shadow-[0_12px_40px_rgba(0,0,0,0.45)] cursor-pointer flex flex-col justify-between min-h-[190px] ${
                  isDraggingFile
                    ? 'bg-violet-500/18 border-violet-400 shadow-[0_0_32px_rgba(168,85,247,0.35)]'
                    : 'bg-white/[0.04] border-indigo-400/25 hover:border-violet-400/65 hover:bg-violet-500/[0.09]'
                }`}
              >
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500/30 to-indigo-500/20 border border-violet-400/40 flex items-center justify-center text-violet-300 shadow-[0_0_24px_rgba(168,85,247,0.2)]">
                  <Upload size={24} />
                </div>
                <div className="mt-5">
                  <div className="font-display text-lg font-bold text-white group-hover:text-violet-200 transition-colors">
                    Upload Drawing
                  </div>
                  <p className="text-[13px] text-slate-400 mt-1 leading-relaxed">
                    Browse or drag &amp; drop a PNG, JPG, or WEBP sketch from your device.
                  </p>
                </div>
              </div>

              {/* 3) Try Sample Drawing */}
              <button
                type="button"
                onClick={() => {
                  const sample = generateSampleSketchDataUrl();
                  if (sample) void beginScanAndPlay(sample, 54);
                }}
                className="group relative rounded-2xl p-6 text-left bg-gradient-to-br from-indigo-600/20 via-violet-600/14 to-cyan-500/16 backdrop-blur-xl border border-indigo-400/45 hover:border-emerald-400/70 transition-all duration-200 hover:-translate-y-1 shadow-[0_12px_40px_rgba(79,70,229,0.22)] cursor-pointer flex flex-col justify-between min-h-[190px]"
              >
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500/30 to-cyan-500/25 border border-emerald-400/45 flex items-center justify-center text-emerald-300 shadow-[0_0_24px_rgba(16,185,129,0.24)]">
                  <Sparkles size={24} />
                </div>
                <div className="mt-5">
                  <div className="font-display text-lg font-bold text-white group-hover:text-emerald-200 transition-colors">
                    Try Sample Drawing
                  </div>
                  <p className="text-[13px] text-slate-300/85 mt-1 leading-relaxed">
                    Launch an instant notebook-paper demo level with platforms, spikes, and a portal.
                  </p>
                </div>
              </button>
            </div>

            {/* Legend & Optional Live Draw Pad Toggle */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl bg-white/[0.03] border border-indigo-400/18 backdrop-blur-xl px-5 py-3.5">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-[12.5px] text-slate-300">
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 rounded-sm bg-slate-200 border border-slate-500" />
                  Black/Dark → Platform
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 rounded-sm bg-rose-500" />
                  Red → Lava / Spikes
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-emerald-400" />
                  Green/Blue → Finish Portal
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDrawPadOpen((v) => !v)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[12.5px] font-semibold border border-indigo-400/35 bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-200 cursor-pointer shrink-0"
              >
                <Brush size={14} />
                <span>{drawPadOpen ? 'Hide Draw Pad' : 'Quick Draw Pad'}</span>
              </button>
            </div>

            {/* Optional Freehand Canvas Pad for Laptop Judges */}
            {drawPadOpen && (
              <div className="rounded-2xl bg-white/[0.04] border border-indigo-400/28 backdrop-blur-xl p-4 space-y-3 animate-ms-fade-in">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'platform', label: 'Platform', dot: 'bg-slate-900 border border-slate-400' },
                        { id: 'hazard', label: 'Hazard', dot: 'bg-rose-500' },
                        { id: 'goal', label: 'Goal', dot: 'bg-emerald-500' },
                        { id: 'erase', label: 'Erase', icon: <Eraser size={13} /> },
                      ] as const
                    ).map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setBrush(b.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-semibold border cursor-pointer transition-colors ${
                          brush === b.id
                            ? 'bg-indigo-500/30 border-cyan-400/60 text-white'
                            : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {'dot' in b ? (
                          <span className={`w-2.5 h-2.5 rounded-full ${b.dot}`} />
                        ) : (
                          b.icon
                        )}
                        {b.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={clearDrawPad}
                      className="px-3 py-1.5 rounded-xl text-[12px] font-semibold text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const pad = drawPadRef.current;
                      if (pad) void beginScanAndPlay(pad.toDataURL('image/png'));
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[13px] font-bold text-[#04110b] bg-gradient-to-r from-cyan-400 via-indigo-400 to-violet-400 hover:brightness-110 cursor-pointer"
                  >
                    <ScanLine size={15} />
                    <span>Scan &amp; Play</span>
                  </button>
                </div>
                <canvas
                  ref={drawPadRef}
                  width={WORLD_W}
                  height={WORLD_H}
                  onPointerDown={handlePadDown}
                  onPointerMove={handlePadMove}
                  onPointerUp={handlePadUp}
                  onPointerCancel={handlePadUp}
                  className="w-full aspect-video rounded-xl border border-indigo-400/25 bg-slate-50 touch-none cursor-crosshair"
                />
              </div>
            )}
          </div>
        )}

        {/* ---------------- SCANNING LASER ANIMATION ---------------- */}
        {stage === 'scanning' && (
          <div className="max-w-3xl w-full mx-auto space-y-5 text-center animate-ms-fade-in">
            <div className="relative rounded-2xl overflow-hidden border border-cyan-400/45 bg-slate-950 shadow-[0_0_50px_rgba(34,211,238,0.22)] aspect-video">
              {sourceDataUrl && (
                <img
                  src={sourceDataUrl}
                  alt="Scanning sketch"
                  className="w-full h-full object-contain opacity-80"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-b from-indigo-950/35 via-transparent to-cyan-950/45" />
              {/* Sweeping laser line */}
              <div
                aria-hidden="true"
                className="animate-ms-scanline absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-cyan-300 to-transparent shadow-[0_0_24px_rgba(34,211,238,0.95),0_0_6px_rgba(255,255,255,0.9)]"
              />
              {/* Corner HUD brackets */}
              <span className="absolute top-3 left-3 w-7 h-7 border-t-2 border-l-2 border-cyan-300 rounded-tl-md" />
              <span className="absolute top-3 right-3 w-7 h-7 border-t-2 border-r-2 border-cyan-300 rounded-tr-md" />
              <span className="absolute bottom-3 left-3 w-7 h-7 border-b-2 border-l-2 border-cyan-300 rounded-bl-md" />
              <span className="absolute bottom-3 right-3 w-7 h-7 border-b-2 border-r-2 border-cyan-300 rounded-br-md" />
            </div>
            <div className="space-y-1.5">
              <div className="font-display text-xl sm:text-2xl font-bold text-white inline-flex items-center gap-2.5">
                <ScanLine size={22} className="text-cyan-300 animate-pulse" />
                <span>Analyzing Sketch &amp; Building World...</span>
              </div>
              <p className="text-[13px] text-slate-400">
                Detecting solid platforms, hazard spikes, and finish portal coordinates.
              </p>
            </div>
          </div>
        )}

        {/* ---------------- LIVE PLAYABLE CANVAS ENGINE ---------------- */}
        {(stage === 'playing' || stage === 'paused' || stage === 'won') && (
          <div className="space-y-4 animate-ms-fade-in">
            {/* Compact Telemetry Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] sm:text-[13px]">
              <div className="flex items-center gap-2 sm:gap-3 font-mono tabular-nums">
                <span className="px-3 py-1 rounded-xl bg-white/[0.04] border border-indigo-400/20 text-cyan-200">
                  TIME <strong className="text-white">{elapsedSec.toFixed(1)}s</strong>
                </span>
                <span className="px-3 py-1 rounded-xl bg-white/[0.04] border border-indigo-400/20 text-slate-300">
                  PLATFORMS <strong className="text-white">{level?.stats.platformCount ?? 0}</strong>
                </span>
                <span className="px-3 py-1 rounded-xl bg-white/[0.04] border border-rose-400/25 text-rose-200">
                  HAZARDS <strong className="text-white">{level?.stats.hazardCount ?? 0}</strong>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowSketchOverlay((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border border-indigo-400/25 bg-white/[0.04] hover:bg-indigo-500/15 text-slate-200 cursor-pointer"
              >
                {showSketchOverlay ? <Eye size={14} className="text-cyan-300" /> : <EyeOff size={14} className="text-slate-400" />}
                <span>{showSketchOverlay ? 'Sketch Ghost On' : 'Sketch Ghost Off'}</span>
              </button>
            </div>

            {/* Canvas Viewport */}
            <div className="relative rounded-2xl overflow-hidden border border-indigo-400/35 bg-[#090A0F] shadow-[0_20px_70px_rgba(0,0,0,0.65),0_0_40px_rgba(99,102,241,0.12)]">
              <canvas
                ref={gameCanvasRef}
                className="block w-full aspect-video select-none"
                aria-label="Playable Draw to Game canvas"
              />

              {/* Pause Overlay */}
              {stage === 'paused' && (
                <div className="absolute inset-0 bg-[#090A0F]/68 backdrop-blur-sm flex items-center justify-center p-4 animate-ms-fade-in">
                  <div className="rounded-2xl border border-indigo-400/35 bg-[#0d111c]/95 p-6 text-center space-y-4 max-w-xs w-full shadow-2xl">
                    <div className="font-display text-2xl font-extrabold text-white">Paused</div>
                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={handleTogglePause}
                        className="inline-flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-[#04110b] bg-gradient-to-r from-cyan-400 to-indigo-400 cursor-pointer"
                      >
                        <Play size={16} />
                        Resume
                      </button>
                      <button
                        type="button"
                        onClick={handleRestartLevel}
                        className="inline-flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold border border-white/15 bg-white/5 text-white hover:bg-white/10 cursor-pointer"
                      >
                        <RotateCcw size={15} />
                        Restart Level
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Victory Celebration Overlay */}
              {stage === 'won' && (
                <div className="absolute inset-0 bg-[#090A0F]/60 backdrop-blur-[2px] flex items-center justify-center p-4 animate-ms-fade-in">
                  <div className="rounded-3xl border border-emerald-400/45 bg-[#0b101d]/92 p-6 sm:p-8 text-center space-y-4 max-w-sm w-full shadow-[0_0_50px_rgba(16,185,129,0.28)]">
                    <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-emerald-400 to-cyan-400 flex items-center justify-center text-[#04110b] shadow-[0_0_24px_rgba(52,211,153,0.5)]">
                      <Trophy size={28} />
                    </div>
                    <div>
                      <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                        Level Cleared!
                      </h3>
                      <p className="text-[13px] text-slate-300 mt-1">
                        You conquered your own hand-drawn world.
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5 font-mono tabular-nums">
                      <div className="rounded-xl bg-white/5 border border-white/10 py-2.5">
                        <div className="text-[10.5px] uppercase text-slate-400">Time</div>
                        <div className="text-lg font-bold text-cyan-300">{elapsedSec.toFixed(1)}s</div>
                      </div>
                      <div className="rounded-xl bg-white/5 border border-white/10 py-2.5">
                        <div className="text-[10.5px] uppercase text-slate-400">Retries</div>
                        <div className="text-lg font-bold text-indigo-300">{deaths}</div>
                      </div>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleRestartLevel}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl font-bold text-[#04110b] bg-gradient-to-r from-emerald-400 to-cyan-400 hover:brightness-105 cursor-pointer"
                      >
                        <RotateCcw size={15} />
                        Play Again
                      </button>
                      <button
                        type="button"
                        onClick={() => setStage('input')}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl font-semibold border border-indigo-400/40 bg-indigo-500/15 text-indigo-100 hover:bg-indigo-500/25 cursor-pointer"
                      >
                        <ScanLine size={15} />
                        New Sketch
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Responsive On-Screen Arcade Touch Buttons (always crisp & clickable on mobile & tablet) */}
              {(stage === 'playing' || stage === 'paused') && (
                <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-end justify-between md:opacity-90">
                  <div className="pointer-events-auto flex items-center gap-2.5">
                    <button
                      type="button"
                      aria-label="Move Left"
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        setMoveLeft(true);
                      }}
                      onPointerUp={() => setMoveLeft(false)}
                      onPointerCancel={() => setMoveLeft(false)}
                      onPointerLeave={() => setMoveLeft(false)}
                      className={`w-14 h-14 rounded-2xl border backdrop-blur-md flex items-center justify-center touch-none select-none cursor-pointer transition-transform ${
                        touchState.left
                          ? 'bg-cyan-400/35 border-cyan-300 text-white scale-95'
                          : 'bg-[#090A0F]/60 border-indigo-300/35 text-slate-100'
                      }`}
                    >
                      <ArrowLeft size={24} />
                    </button>
                    <button
                      type="button"
                      aria-label="Move Right"
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        setMoveRight(true);
                      }}
                      onPointerUp={() => setMoveRight(false)}
                      onPointerCancel={() => setMoveRight(false)}
                      onPointerLeave={() => setMoveRight(false)}
                      className={`w-14 h-14 rounded-2xl border backdrop-blur-md flex items-center justify-center touch-none select-none cursor-pointer transition-transform ${
                        touchState.right
                          ? 'bg-cyan-400/35 border-cyan-300 text-white scale-95'
                          : 'bg-[#090A0F]/60 border-indigo-300/35 text-slate-100'
                      }`}
                    >
                      <ArrowRight size={24} />
                    </button>
                  </div>
                  <button
                    type="button"
                    aria-label="Jump"
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      handleJumpTrigger();
                    }}
                    className="pointer-events-auto w-16 h-16 rounded-2xl border border-cyan-300/60 bg-gradient-to-br from-indigo-500/45 to-cyan-500/45 active:scale-95 backdrop-blur-md flex items-center justify-center text-white shadow-[0_0_24px_rgba(34,211,238,0.28)] touch-none select-none cursor-pointer"
                  >
                    <ArrowUp size={28} strokeWidth={2.6} />
                  </button>
                </div>
              )}
            </div>

            {/* Live Sensitivity / Contrast Slider Bar */}
            <div className="rounded-2xl bg-white/[0.035] border border-indigo-400/20 backdrop-blur-xl px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
              <div className="flex items-center gap-2 shrink-0 text-[13px] font-semibold text-slate-200">
                <SlidersHorizontal size={15} className="text-cyan-300" />
                <span>Line Sensitivity / Contrast Threshold</span>
              </div>
              <input
                type="range"
                min={10}
                max={95}
                value={sensitivity}
                onChange={(e) => handleSensitivityChange(Number(e.target.value))}
                className="flex-1 accent-cyan-400 cursor-pointer"
                aria-label="Line sensitivity and contrast threshold"
              />
              <div className="flex items-center justify-between sm:justify-end gap-3 text-[12px] font-mono tabular-nums shrink-0">
                <span className="px-2.5 py-1 rounded-lg bg-indigo-500/20 border border-indigo-400/30 text-cyan-200">
                  {sensitivity}%
                </span>
                <span className="hidden lg:inline text-slate-400">
                  Keys: ← → / A D · Space Jump · Double-Jump Enabled
                </span>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Live Camera Viewfinder Modal */}
      {cameraOpen && (
        <div
          className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-ms-fade-in"
          role="dialog"
          aria-modal="true"
          aria-label="Capture Sketch Camera"
        >
          <div className="w-full max-w-2xl rounded-3xl overflow-hidden border border-indigo-400/35 bg-[#090A0F] shadow-2xl">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
              <span className="inline-flex items-center gap-2 font-display font-bold text-white">
                <Camera size={17} className="text-cyan-300" />
                Frame Your Sketch
              </span>
              <button
                type="button"
                onClick={stopCamera}
                aria-label="Close camera"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="relative aspect-video bg-black">
              <video
                ref={videoRef}
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              <span className="pointer-events-none absolute top-5 left-5 w-10 h-10 border-t-2 border-l-2 border-cyan-300 rounded-tl-xl" />
              <span className="pointer-events-none absolute top-5 right-5 w-10 h-10 border-t-2 border-r-2 border-cyan-300 rounded-tr-xl" />
              <span className="pointer-events-none absolute bottom-5 left-5 w-10 h-10 border-b-2 border-l-2 border-cyan-300 rounded-bl-xl" />
              <span className="pointer-events-none absolute bottom-5 right-5 w-10 h-10 border-b-2 border-r-2 border-cyan-300 rounded-br-xl" />
            </div>
            <div className="p-4 flex items-center justify-between gap-3 bg-[#0c101b]">
              <button
                type="button"
                onClick={stopCamera}
                className="px-4 py-2.5 rounded-xl text-[13px] font-semibold text-slate-300 hover:bg-white/10 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={captureFromLiveCamera}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-[13.5px] font-bold text-[#04110b] bg-gradient-to-r from-cyan-400 to-indigo-400 hover:brightness-110 cursor-pointer"
              >
                <Check size={17} />
                Capture &amp; Scan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
