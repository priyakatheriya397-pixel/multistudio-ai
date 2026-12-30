import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  Check,
  Crosshair,
  Eye,
  EyeOff,
  Flame,
  MessageSquareText,
  Pause,
  Play,
  RotateCcw,
  ScanLine,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  AnalyzedSketchLevel,
  WORLD_H,
  WORLD_W,
  analyzeSketchImage,
  generateSampleSketchDataUrl,
} from '../../studio/sketchProcessor';
import {
  SKETCH_GAME_STYLE_CHIPS,
  SketchDrawPadSection,
} from './SketchDrawPadSection';

interface SketchToGamePageProps {
  onGoHome: () => void;
}

type StudioStage = 'input' | 'camera' | 'scanning' | 'prompt' | 'playing' | 'paused' | 'won';
type GameArchetype =
  | 'platformer'
  | 'runner'
  | 'racing'
  | 'shooter'
  | 'coin'
  | 'maze'
  | 'ninja'
  | 'bounce'
  | 'lava';

interface GameThemeConfig {
  archetype: GameArchetype;
  label: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  gridColor: string;
  glowA: string;
  glowB: string;
  platTop: string;
  platBottom: string;
  platBorder: string;
  platCap: string;
  hazardColor: string;
  hazardStroke: string;
  playerTop: string;
  playerBottom: string;
  playerGlow: string;
  eyeColor: string;
  goalOuter: string;
  goalInner: string;
  goalLabel: string;
  moveSpeed: number;
  gravity: number;
  jumpVel: number;
  doubleJumpVel: number;
  maxJumps: number;
  friction: number;
  hasShooter: boolean;
  hasEnemies: boolean;
  hasFlyingEnemies: boolean;
  hasZombies: boolean;
  hasCollectibles: boolean;
  hasSpotlight: boolean;
  hasLavaEmbers: boolean;
  hasLavaFloor: boolean;
  hasAutoRun: boolean;
  hasBallBounce: boolean;
  isWaterBuoyant: boolean;
  modifiers: string[];
  promptSummary: string;
}

interface PromptChip {
  label: string;
  prompt: string;
  icon: string;
}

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

interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

interface EnemyEntity {
  x: number;
  y: number;
  baseY: number;
  w: number;
  h: number;
  minX: number;
  maxX: number;
  vx: number;
  alive: boolean;
  isFlying?: boolean;
  isZombie?: boolean;
  bobOffset?: number;
}

interface Collectible {
  x: number;
  y: number;
  r: number;
  collected: boolean;
  bobOffset: number;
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
  fireCooldown: number;
}

const PLAYER_W = 26;
const PLAYER_H = 34;

const PROMPT_CHIPS: PromptChip[] = SKETCH_GAME_STYLE_CHIPS;

function parseGamePromptConfig(rawPrompt: string): GameThemeConfig {
  const p = rawPrompt.trim().toLowerCase();

  let archetype: GameArchetype = 'platformer';
  if (/(ninja|samurai|shinobi|shuriken|dojo|katana)/.test(p)) {
    archetype = 'ninja';
  } else if (/(bounce|ball|soccer|basketball|physics ball|elastic|rubber)/.test(p)) {
    archetype = 'bounce';
  } else if (/(endless|runner|auto.?run|dash run|temple run|subway)/.test(p)) {
    archetype = 'runner';
  } else if (/(lava floor|floor is lava|lava.*survival|magma.*survival)/.test(p)) {
    archetype = 'lava';
  } else if (/(space|shoot|shooter|laser|alien|galaxy|starship|rocket|sci-fi|blaster)/.test(p)) {
    archetype = 'shooter';
  } else if (/(race|racing|car|track|drift|rally|highway|road|turbo)/.test(p)) {
    archetype = 'racing';
  } else if (/(maze|escape|labyrinth|dungeon|stealth|shadow|puzzle|key|corridor)/.test(p)) {
    archetype = 'maze';
  } else if (/(coin collector|collect.*coin|gold rush|treasure hunt)/.test(p)) {
    archetype = 'coin';
  }

  const wantsLava = /(lava|fire|volcano|magma|flame|inferno)/.test(p);
  const wantsIce = /(ice|snow|frost|winter|glacier|frozen|slippery)/.test(p);
  const wantsWater = /(water|swim|ocean|sea|pool|river|aqua|underwater)/.test(p);
  const wantsFast = /(fast|speed|turbo|rapid|quick|hyper|rush|hardcore)/.test(p);
  const wantsLowGrav = /(moon|float|low gravity|slow|easy|chill)/.test(p);
  const wantsSuperJump = /(jetpack|triple|wings|super jump|high jump)/.test(p);
  const wantsJungle = /(jungle|forest|nature|green|vines|earth|garden)/.test(p);
  const wantsNeon = /(neon|cyber|cyberpunk|synthwave|vaporwave|purple|pink)/.test(p);
  const wantsEnemies = /(enemy|enemies|monster|alien|robot|bot|drone|guard|boss|zombie|survival)/.test(p);
  const wantsFlying = /(flying|fly|bird|bat|drone|air enemy|aerial)/.test(p);
  const wantsZombies = /(zombie|zombies|undead)/.test(p);
  const wantsCoins = /(coin|coins|star|stars|gem|gems|treasure|gold|key|keys|score|collect)/.test(p);

  const defaultBase: GameThemeConfig = {
    archetype: 'platformer',
    label: 'Platformer Adventure',
    skyTop: '#090a0f',
    skyMid: '#0e1428',
    skyBottom: '#131026',
    gridColor: 'rgba(129, 140, 248, 0.08)',
    glowA: 'rgba(99, 102, 241, 0.17)',
    glowB: 'rgba(34, 211, 238, 0.14)',
    platTop: '#1e293b',
    platBottom: '#0f172a',
    platBorder: 'rgba(129, 140, 248, 0.55)',
    platCap: '#38bdf8',
    hazardColor: 'rgba(244, 63, 94, 0.92)',
    hazardStroke: 'rgba(251, 113, 133, 0.95)',
    playerTop: '#818cf8',
    playerBottom: '#22d3ee',
    playerGlow: '#22d3ee',
    eyeColor: '#67e8f9',
    goalOuter: '#34d399',
    goalInner: '#22d3ee',
    goalLabel: 'GOAL',
    moveSpeed: 300,
    gravity: 1520,
    jumpVel: -570,
    doubleJumpVel: -510,
    maxJumps: 2,
    friction: 0.001,
    hasShooter: false,
    hasEnemies: false,
    hasFlyingEnemies: false,
    hasZombies: false,
    hasCollectibles: true,
    hasSpotlight: false,
    hasLavaEmbers: false,
    hasLavaFloor: false,
    hasAutoRun: false,
    hasBallBounce: false,
    isWaterBuoyant: true,
    modifiers: [],
    promptSummary: rawPrompt.trim() || 'Classic jumping adventure',
  };

  const base: Record<GameArchetype, GameThemeConfig> = {
    platformer: defaultBase,
    runner: {
      ...defaultBase,
      archetype: 'runner',
      label: 'Endless Runner',
      skyTop: '#07111f',
      skyMid: '#0b2238',
      skyBottom: '#14172b',
      glowA: 'rgba(56, 189, 248, 0.2)',
      glowB: 'rgba(52, 211, 153, 0.16)',
      platCap: '#22d3ee',
      platBorder: 'rgba(34, 211, 238, 0.6)',
      playerTop: '#38bdf8',
      playerBottom: '#10b981',
      playerGlow: '#34d399',
      goalLabel: 'FINISH',
      moveSpeed: 340,
      jumpVel: -600,
      doubleJumpVel: -535,
      hasAutoRun: true,
      modifiers: ['AUTO RUN', 'QUICK JUMP'],
      promptSummary: rawPrompt.trim(),
    },
    racing: {
      ...defaultBase,
      archetype: 'racing',
      label: 'Car Racing Track',
      skyTop: '#09090d',
      skyMid: '#18111f',
      skyBottom: '#1e1312',
      gridColor: 'rgba(251, 191, 36, 0.08)',
      glowA: 'rgba(245, 158, 11, 0.18)',
      glowB: 'rgba(239, 68, 68, 0.14)',
      platTop: '#27272a',
      platBottom: '#18181b',
      platBorder: 'rgba(251, 191, 36, 0.55)',
      platCap: '#fbbf24',
      hazardColor: 'rgba(239, 68, 68, 0.92)',
      hazardStroke: '#fca5a5',
      playerTop: '#f59e0b',
      playerBottom: '#ef4444',
      playerGlow: '#fbbf24',
      eyeColor: '#fef08a',
      goalOuter: '#f8fafc',
      goalInner: '#fbbf24',
      goalLabel: 'FINISH',
      moveSpeed: 435,
      gravity: 1680,
      jumpVel: -590,
      doubleJumpVel: -520,
      friction: 0.025,
      isWaterBuoyant: false,
      modifiers: ['TURBO SPEED', 'DRIFT PHYSICS'],
      promptSummary: rawPrompt.trim(),
    },
    shooter: {
      ...defaultBase,
      archetype: 'shooter',
      label: 'Space Shooter',
      skyTop: '#05060f',
      skyMid: '#0b0d24',
      skyBottom: '#140826',
      gridColor: 'rgba(167, 139, 250, 0.09)',
      glowA: 'rgba(168, 85, 247, 0.22)',
      glowB: 'rgba(34, 211, 238, 0.2)',
      platTop: '#1e1b4b',
      platBottom: '#0f1024',
      platBorder: 'rgba(192, 132, 252, 0.6)',
      platCap: '#22d3ee',
      hazardColor: 'rgba(236, 72, 153, 0.92)',
      hazardStroke: '#f9a8d4',
      playerTop: '#a855f7',
      playerBottom: '#06b6d4',
      playerGlow: '#c084fc',
      eyeColor: '#a5f3fc',
      goalOuter: '#22d3ee',
      goalInner: '#a855f7',
      goalLabel: 'WARP GATE',
      moveSpeed: 335,
      gravity: 1220,
      jumpVel: -545,
      doubleJumpVel: -510,
      maxJumps: 3,
      friction: 0.004,
      hasShooter: true,
      hasEnemies: true,
      hasFlyingEnemies: true,
      modifiers: ['LASER BLASTER', 'FLYING DRONES'],
      promptSummary: rawPrompt.trim(),
    },
    coin: {
      ...defaultBase,
      archetype: 'coin',
      label: 'Coin Collector',
      skyTop: '#0b0f1c',
      skyMid: '#181c2e',
      skyBottom: '#1f160c',
      glowA: 'rgba(250, 204, 21, 0.22)',
      glowB: 'rgba(16, 185, 129, 0.16)',
      platCap: '#facc15',
      platBorder: 'rgba(250, 204, 21, 0.55)',
      playerTop: '#fbbf24',
      playerBottom: '#f59e0b',
      playerGlow: '#fde047',
      eyeColor: '#ffffff',
      goalOuter: '#fbbf24',
      goalInner: '#34d399',
      goalLabel: 'TREASURE',
      moveSpeed: 320,
      jumpVel: -590,
      modifiers: ['GOLD RUSH', 'BONUS COINS'],
      promptSummary: rawPrompt.trim(),
    },
    maze: {
      ...defaultBase,
      archetype: 'maze',
      label: 'Maze Escape',
      skyTop: '#060c0e',
      skyMid: '#09181d',
      skyBottom: '#0a1314',
      gridColor: 'rgba(52, 211, 153, 0.09)',
      glowA: 'rgba(16, 185, 129, 0.16)',
      glowB: 'rgba(250, 204, 21, 0.12)',
      platTop: '#132a2e',
      platBottom: '#0a191c',
      platBorder: 'rgba(52, 211, 153, 0.5)',
      platCap: '#34d399',
      hazardColor: 'rgba(244, 63, 94, 0.9)',
      hazardStroke: '#fda4af',
      playerTop: '#fbbf24',
      playerBottom: '#10b981',
      playerGlow: '#34d399',
      eyeColor: '#fef3c7',
      goalOuter: '#fbbf24',
      goalInner: '#34d399',
      goalLabel: 'EXIT',
      moveSpeed: 280,
      gravity: 1460,
      jumpVel: -555,
      doubleJumpVel: -500,
      friction: 0.0005,
      hasEnemies: true,
      hasSpotlight: true,
      modifiers: ['SPOTLIGHT', 'ESCAPE KEYS'],
      promptSummary: rawPrompt.trim(),
    },
    ninja: {
      ...defaultBase,
      archetype: 'ninja',
      label: 'Ninja Course',
      skyTop: '#09070f',
      skyMid: '#181024',
      skyBottom: '#240c16',
      gridColor: 'rgba(244, 63, 94, 0.08)',
      glowA: 'rgba(244, 63, 94, 0.2)',
      glowB: 'rgba(99, 102, 241, 0.18)',
      platTop: '#1f192b',
      platBottom: '#110d19',
      platBorder: 'rgba(244, 63, 94, 0.55)',
      platCap: '#fb7185',
      playerTop: '#1e293b',
      playerBottom: '#090a0f',
      playerGlow: '#f43f5e',
      eyeColor: '#fda4af',
      goalOuter: '#fb7185',
      goalInner: '#fde047',
      goalLabel: 'DOJO GATE',
      moveSpeed: 375,
      gravity: 1580,
      jumpVel: -610,
      doubleJumpVel: -560,
      maxJumps: 3,
      hasShooter: true,
      hasEnemies: true,
      modifiers: ['TRIPLE JUMP', 'SHURIKEN'],
      promptSummary: rawPrompt.trim(),
    },
    bounce: {
      ...defaultBase,
      archetype: 'bounce',
      label: 'Physics Ball Bounce',
      skyTop: '#071319',
      skyMid: '#0d2630',
      skyBottom: '#13162b',
      glowA: 'rgba(16, 185, 129, 0.22)',
      glowB: 'rgba(56, 189, 248, 0.2)',
      platCap: '#34d399',
      platBorder: 'rgba(52, 211, 153, 0.6)',
      playerTop: '#f8fafc',
      playerBottom: '#22d3ee',
      playerGlow: '#38bdf8',
      goalOuter: '#34d399',
      goalInner: '#facc15',
      goalLabel: 'HOOP',
      moveSpeed: 325,
      gravity: 1320,
      jumpVel: -630,
      doubleJumpVel: -560,
      friction: 0.08,
      hasBallBounce: true,
      modifiers: ['ELASTIC BALL', 'BOUNCE PHYSICS'],
      promptSummary: rawPrompt.trim(),
    },
    lava: {
      ...defaultBase,
      archetype: 'lava',
      label: 'Lava Floor Survival',
      skyTop: '#120608',
      skyMid: '#240b0a',
      skyBottom: '#331008',
      gridColor: 'rgba(251, 146, 60, 0.09)',
      glowA: 'rgba(239, 68, 68, 0.24)',
      glowB: 'rgba(249, 115, 22, 0.26)',
      platTop: '#2b1b19',
      platBottom: '#190f0d',
      platBorder: 'rgba(251, 146, 60, 0.6)',
      platCap: '#fb923c',
      hazardColor: 'rgba(249, 115, 22, 0.96)',
      hazardStroke: '#fde047',
      playerTop: '#fde047',
      playerBottom: '#f97316',
      playerGlow: '#fb923c',
      eyeColor: '#ffffff',
      goalOuter: '#fde047',
      goalInner: '#34d399',
      goalLabel: 'SAFE ZONE',
      moveSpeed: 325,
      jumpVel: -600,
      hasEnemies: true,
      hasFlyingEnemies: true,
      hasLavaEmbers: true,
      hasLavaFloor: true,
      modifiers: ['LAVA FLOOR', 'SURVIVAL'],
      promptSummary: rawPrompt.trim(),
    },
  };

  const cfg: GameThemeConfig = { ...base[archetype], modifiers: [...base[archetype].modifiers] };

  if (wantsLava) {
    cfg.skyBottom = '#240b08';
    cfg.glowB = 'rgba(249, 115, 22, 0.25)';
    cfg.hazardColor = 'rgba(249, 115, 22, 0.95)';
    cfg.hazardStroke = '#fde047';
    cfg.hasLavaEmbers = true;
    cfg.hasLavaFloor = true;
    cfg.modifiers.push('LAVA FLOOR');
  }
  if (wantsIce) {
    cfg.skyMid = '#0d2236';
    cfg.platCap = '#bae6fd';
    cfg.platBorder = 'rgba(125, 211, 252, 0.72)';
    cfg.friction = 0.22;
    cfg.isWaterBuoyant = false;
    cfg.modifiers.push('ICY DRIFT');
  }
  if (wantsWater) {
    cfg.isWaterBuoyant = true;
    cfg.modifiers.push('WATER POOLS');
  }
  if (wantsJungle) {
    cfg.skyMid = '#0b1e16';
    cfg.platCap = '#4ade80';
    cfg.platBorder = 'rgba(74, 222, 128, 0.55)';
    cfg.glowA = 'rgba(34, 197, 94, 0.18)';
    cfg.modifiers.push('JUNGLE THEME');
  }
  if (wantsNeon) {
    cfg.platCap = '#f472b6';
    cfg.platBorder = 'rgba(232, 121, 249, 0.65)';
    cfg.glowA = 'rgba(217, 70, 239, 0.2)';
    cfg.glowB = 'rgba(34, 211, 238, 0.22)';
    cfg.modifiers.push('NEON GLOW');
  }
  if (wantsFast) {
    cfg.moveSpeed = Math.round(cfg.moveSpeed * 1.24);
    cfg.modifiers.push('FAST PACE');
  }
  if (wantsLowGrav) {
    cfg.gravity = Math.round(cfg.gravity * 0.72);
    cfg.jumpVel = Math.round(cfg.jumpVel * 0.94);
    cfg.modifiers.push('LOW GRAVITY');
  }
  if (wantsSuperJump) {
    cfg.maxJumps = 3;
    cfg.jumpVel = Math.min(cfg.jumpVel, -610);
    cfg.modifiers.push('TRIPLE JUMP');
  }
  if (wantsEnemies && !cfg.hasEnemies) {
    cfg.hasEnemies = true;
    cfg.modifiers.push('ENEMIES');
  }
  if (wantsFlying) {
    cfg.hasEnemies = true;
    cfg.hasFlyingEnemies = true;
    cfg.modifiers.push('FLYING ENEMIES');
  }
  if (wantsZombies) {
    cfg.hasEnemies = true;
    cfg.hasZombies = true;
    cfg.modifiers.push('ZOMBIES');
  }
  if (wantsCoins && !cfg.hasCollectibles) {
    cfg.hasCollectibles = true;
    cfg.modifiers.push('BONUS COINS');
  }

  cfg.modifiers = Array.from(new Set(cfg.modifiers)).slice(0, 4);
  return cfg;
}

function buildEntitiesForLevel(lvl: AnalyzedSketchLevel, cfg: GameThemeConfig) {
  const enemies: EnemyEntity[] = [];
  if (cfg.hasEnemies) {
    const candidatePlats = lvl.platforms
      .filter((p) => p.w >= 110 && Math.hypot(p.x - lvl.spawn.x, p.y - lvl.spawn.y) > 95)
      .slice(0, 4);
    for (const plat of candidatePlats) {
      enemies.push({
        x: plat.x + plat.w * 0.5 - 14,
        y: plat.y - 26,
        baseY: plat.y - 26,
        w: 28,
        h: 24,
        minX: plat.x + 6,
        maxX: plat.x + plat.w - 34,
        vx: cfg.archetype === 'shooter' ? 92 : cfg.hasZombies ? 54 : 72,
        alive: true,
        isZombie: cfg.hasZombies,
        isFlying: false,
      });
    }
    if (cfg.hasFlyingEnemies) {
      for (let i = 0; i < 2; i++) {
        const fx = 280 + i * 310;
        const fy = 140 + (i % 2) * 58;
        enemies.push({
          x: fx,
          y: fy,
          baseY: fy,
          w: 32,
          h: 22,
          minX: Math.max(80, fx - 120),
          maxX: Math.min(WORLD_W - 80, fx + 120),
          vx: i % 2 === 0 ? 110 : -110,
          alive: true,
          isFlying: true,
          bobOffset: i * 1.9,
        });
      }
    }
  }

  const collectibles: Collectible[] = [];
  if (cfg.hasCollectibles) {
    const extraCoins = cfg.archetype === 'coin';
    lvl.platforms.forEach((plat, idx) => {
      if (plat.w < 60) return;
      const count = extraCoins ? Math.min(5, Math.max(2, Math.floor(plat.w / 62))) : plat.w >= 180 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const fx = count === 1 ? 0.5 : (i + 0.6) / (count + 0.2);
        const cx = plat.x + plat.w * fx;
        const cy = plat.y - 32 - ((idx + i) % 2) * 10;
        if (Math.hypot(cx - lvl.goal.x, cy - lvl.goal.y) > 48) {
          collectibles.push({
            x: cx,
            y: cy,
            r: extraCoins ? 10 : 9,
            collected: false,
            bobOffset: idx * 0.8 + i * 1.1,
          });
        }
      }
    });
  }

  return { enemies, collectibles };
}

function playSynthTone(
  audioCtxRef: React.MutableRefObject<AudioContext | null>,
  muted: boolean,
  kind: 'jump' | 'double' | 'land' | 'hurt' | 'win' | 'laser' | 'coin' | 'hit' | 'spring'
) {
  if (muted || typeof window === 'undefined') return;
  try {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtor();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') void ctx.resume();
    const now = ctx.currentTime;

    if (kind === 'win') {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.085);
        gain.gain.setValueAtTime(0.001, now + i * 0.085);
        gain.gain.exponentialRampToValueAtTime(0.11, now + i * 0.085 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.085 + 0.36);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.085);
        osc.stop(now + i * 0.085 + 0.38);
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
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.12);
      gain.gain.setValueAtTime(0.085, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.start(now);
      osc.stop(now + 0.14);
    } else if (kind === 'double') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(380, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.13);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (kind === 'laser') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(860, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.11);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.13);
    } else if (kind === 'coin') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(720, now);
      osc.frequency.exponentialRampToValueAtTime(1180, now + 0.11);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.start(now);
      osc.stop(now + 0.14);
    } else if (kind === 'spring') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.16);
      gain.gain.setValueAtTime(0.095, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.19);
    } else if (kind === 'hit') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(90, now + 0.14);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.16);
    } else if (kind === 'land') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(65, now + 0.08);
      gain.gain.setValueAtTime(0.055, now);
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
    // ignore audio blocks gracefully
  }
}

export const SketchToGamePage: React.FC<SketchToGamePageProps> = ({ onGoHome }) => {
  const [stage, setStage] = useState<StudioStage>('input');
  const [sourceDataUrl, setSourceDataUrl] = useState<string>('');
  const [level, setLevel] = useState<AnalyzedSketchLevel | null>(null);
  const [sensitivity, setSensitivity] = useState<number>(54);
  const [gamePrompt, setGamePrompt] = useState<string>(PROMPT_CHIPS[0].prompt);
  const [themeCfg, setThemeCfg] = useState<GameThemeConfig>(() =>
    parseGamePromptConfig(PROMPT_CHIPS[0].prompt)
  );
  const [showSketchOverlay, setShowSketchOverlay] = useState<boolean>(true);
  const [muted, setMuted] = useState<boolean>(false);
  const [scanError, setScanError] = useState<string>('');

  // Live inline camera state (strict rear/environment camera preferred)
  const [cameraError, setCameraError] = useState<string>('');
  const [cameraStarting, setCameraStarting] = useState<boolean>(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const nativeCameraFallbackRef = useRef<HTMLInputElement | null>(null);

  // Runtime HUD state
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [score, setScore] = useState<number>(0);
  const [deaths, setDeaths] = useState<number>(0);
  const [touchState, setTouchState] = useState({ left: false, right: false });

  // Canvas & simulation refs
  const gameCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sketchImgRef = useRef<HTMLImageElement | null>(null);
  const stageRef = useRef<StudioStage>(stage);
  const levelRef = useRef<AnalyzedSketchLevel | null>(level);
  const themeRef = useRef<GameThemeConfig>(themeCfg);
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
    fireCooldown: 0,
  });
  const particlesRef = useRef<Particle[]>([]);
  const projectilesRef = useRef<Projectile[]>([]);
  const enemiesRef = useRef<EnemyEntity[]>([]);
  const collectiblesRef = useRef<Collectible[]>([]);
  const confettiRef = useRef<ConfettiPiece[]>([]);
  const starsRef = useRef<{ x: number; y: number; r: number; a: number }[]>(
    Array.from({ length: 65 }, () => ({
      x: Math.random() * WORLD_W,
      y: Math.random() * WORLD_H,
      r: 0.7 + Math.random() * 1.8,
      a: 0.2 + Math.random() * 0.65,
    }))
  );
  const timerStartRef = useRef<number>(0);
  const timerAccumRef = useRef<number>(0);
  const shakeRef = useRef<number>(0);
  const scanTimerRef = useRef<number | null>(null);
  const rescanTimerRef = useRef<number | null>(null);

  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);

  useEffect(() => {
    levelRef.current = level;
  }, [level]);

  useEffect(() => {
    themeRef.current = themeCfg;
  }, [themeCfg]);

  useEffect(() => {
    showOverlayRef.current = showSketchOverlay;
  }, [showSketchOverlay]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  const stopCameraStream = useCallback(() => {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((track) => track.stop());
      cameraStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraStarting(false);
  }, []);

  useEffect(() => {
    return () => {
      if (scanTimerRef.current !== null) window.clearTimeout(scanTimerRef.current);
      if (rescanTimerRef.current !== null) window.clearTimeout(rescanTimerRef.current);
      stopCameraStream();
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => undefined);
      }
    };
  }, [stopCameraStream]);

  const resetPlayerToSpawn = useCallback((lvl: AnalyzedSketchLevel | null, cfg: GameThemeConfig) => {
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
      jumpsLeft: cfg.maxJumps,
      squashX: 1,
      squashY: 1,
      invulnTimer: 0.25,
      fireCooldown: 0,
    };
    particlesRef.current = [];
    projectilesRef.current = [];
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
        size: 2.4 + Math.random() * 3.4,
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

  // Scans drawing with laser animation, then lands on the Prompt + Preview step
  const beginSketchScan = useCallback(
    async (dataUrl: string, customSensitivity?: number) => {
      if (!dataUrl) return;
      stopCameraStream();
      setScanError('');
      setCameraError('');
      setSourceDataUrl(dataUrl);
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
            scanTimerRef.current = window.setTimeout(() => resolve(), 1150);
          }),
        ]);
        setLevel(analyzed);
        levelRef.current = analyzed;
        setStage('prompt');
      } catch (err) {
        setScanError(
          err instanceof Error ? err.message : 'Could not analyze that sketch. Please scan again.'
        );
        setStage('input');
      }
    },
    [sensitivity, stopCameraStream]
  );

  // Generates the custom playable game combining BOTH scanned drawing layout + prompt config
  const handleGeneratePlayableGame = useCallback(() => {
    const lvl = levelRef.current;
    if (!lvl) return;
    const cfg = parseGamePromptConfig(gamePrompt);
    setThemeCfg(cfg);
    themeRef.current = cfg;

    const { enemies, collectibles } = buildEntitiesForLevel(lvl, cfg);
    enemiesRef.current = enemies;
    collectiblesRef.current = collectibles;

    resetPlayerToSpawn(lvl, cfg);
    confettiRef.current = [];
    setScore(0);
    setDeaths(0);
    setElapsedSec(0);
    timerAccumRef.current = 0;
    timerStartRef.current = performance.now();
    setStage('playing');
  }, [gamePrompt, resetPlayerToSpawn]);

  // Direct launch from the live interactive on-screen Drawing Pad + Smart Game Chat Builder
  const handleBuildFromPad = useCallback(
    async (dataUrl: string, promptText: string) => {
      if (!dataUrl) return;
      stopCameraStream();
      setScanError('');
      setSourceDataUrl(dataUrl);
      setGamePrompt(promptText);

      const img = new Image();
      img.onload = () => {
        sketchImgRef.current = img;
      };
      img.src = dataUrl;

      try {
        const analyzed = await analyzeSketchImage(dataUrl, 60);
        setLevel(analyzed);
        levelRef.current = analyzed;

        const cfg = parseGamePromptConfig(promptText);
        setThemeCfg(cfg);
        themeRef.current = cfg;

        const { enemies, collectibles } = buildEntitiesForLevel(analyzed, cfg);
        enemiesRef.current = enemies;
        collectiblesRef.current = collectibles;

        resetPlayerToSpawn(analyzed, cfg);
        confettiRef.current = [];
        setScore(0);
        setDeaths(0);
        setElapsedSec(0);
        timerAccumRef.current = 0;
        timerStartRef.current = performance.now();
        setStage('playing');
      } catch (err) {
        setScanError(
          err instanceof Error ? err.message : 'Could not build game from your drawing.'
        );
      }
    },
    [resetPlayerToSpawn, stopCameraStream]
  );

  // Direct inline rear-camera viewfinder launch
  const openInlineCamera = useCallback(async () => {
    setCameraError('');
    setScanError('');
    stopCameraStream();

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        'Live video camera is unavailable on this browser. Tap "Use Phone Camera" below to capture your sketch.'
      );
      setStage('camera');
      return;
    }

    setStage('camera');
    setCameraStarting(true);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      cameraStreamRef.current = stream;
      setCameraStarting(false);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => undefined);
        }
      });
    } catch {
      setCameraStarting(false);
      setCameraError(
        'Camera permission was blocked or no live webcam was found. Use the native camera shutter below.'
      );
    }
  }, [stopCameraStream]);

  const captureFromLiveCamera = useCallback(() => {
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
    void beginSketchScan(cap.toDataURL('image/png'));
  }, [beginSketchScan]);

  // Fallback ONLY for native mobile camera capture (`capture="environment"`)
  const handleNativeCameraFile = useCallback(
    (file: File | undefined | null) => {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          void beginSketchScan(reader.result);
        }
      };
      reader.readAsDataURL(file);
    },
    [beginSketchScan]
  );

  // Live sensitivity adjustment (works on both Prompt preview & active gameplay)
  const handleSensitivityChange = (nextVal: number) => {
    setSensitivity(nextVal);
    if (!sourceDataUrl) return;
    if (rescanTimerRef.current !== null) window.clearTimeout(rescanTimerRef.current);
    rescanTimerRef.current = window.setTimeout(async () => {
      try {
        const analyzed = await analyzeSketchImage(sourceDataUrl, nextVal);
        setLevel(analyzed);
        levelRef.current = analyzed;
        if (stageRef.current === 'playing' || stageRef.current === 'paused') {
          const { enemies, collectibles } = buildEntitiesForLevel(analyzed, themeRef.current);
          enemiesRef.current = enemies;
          collectiblesRef.current = collectibles;
        }
      } catch {
        // ignore transient slider error
      }
    }, 120);
  };

  const handleRestartLevel = useCallback(() => {
    const lvl = levelRef.current;
    const cfg = themeRef.current;
    if (!lvl) return;
    const { enemies, collectibles } = buildEntitiesForLevel(lvl, cfg);
    enemiesRef.current = enemies;
    collectiblesRef.current = collectibles;
    resetPlayerToSpawn(lvl, cfg);
    confettiRef.current = [];
    setScore(0);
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

  const handleFireLaser = useCallback(() => {
    if (stageRef.current !== 'playing') return;
    const cfg = themeRef.current;
    const p = playerRef.current;
    if (!cfg.hasShooter || p.fireCooldown > 0) return;
    p.fireCooldown = 0.2;
    projectilesRef.current.push({
      x: p.x + p.w / 2 + p.facing * 12,
      y: p.y + p.h * 0.44,
      vx: p.facing * 640,
      vy: 0,
      life: 1.25,
    });
    spawnBurst(p.x + p.w / 2 + p.facing * 16, p.y + p.h * 0.44, '#22d3ee', 5, 110);
    playSynthTone(audioCtxRef, mutedRef.current, 'laser');
  }, [spawnBurst]);

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (stageRef.current !== 'playing' && stageRef.current !== 'paused' && stageRef.current !== 'won') {
        return;
      }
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
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') {
        if (!keysRef.current.jumpHeld) handleJumpTrigger();
        keysRef.current.jumpHeld = true;
      }
      if (e.key === 'f' || e.key === 'F' || e.key === 'x' || e.key === 'X' || e.key === 'Shift') {
        handleFireLaser();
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
  }, [handleFireLaser, handleJumpTrigger, handleRestartLevel, handleTogglePause]);

  // Main HTML5 Canvas Game Engine Loop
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
      const cfg = themeRef.current;
      const p = playerRef.current;

      if (curStage === 'playing' && lvl) {
        elapsedUiTick += dt;
        if (elapsedUiTick > 0.1) {
          elapsedUiTick = 0;
          setElapsedSec(timerAccumRef.current + (ts - timerStartRef.current) / 1000);
        }

        // Check if inside a drawn Blue Water/Ice zone
        let inWaterZone = false;
        for (const wz of lvl.waterZones) {
          if (
            p.x + p.w * 0.5 > wz.x &&
            p.x + p.w * 0.5 < wz.x + wz.w &&
            p.y + p.h > wz.y &&
            p.y < wz.y + wz.h
          ) {
            inWaterZone = true;
            break;
          }
        }

        const effectiveFriction = inWaterZone && !cfg.isWaterBuoyant ? 0.35 : cfg.friction;
        const effectiveSpeed = inWaterZone && cfg.isWaterBuoyant ? cfg.moveSpeed * 0.72 : cfg.moveSpeed;
        const effectiveGrav = inWaterZone && cfg.isWaterBuoyant ? cfg.gravity * 0.36 : cfg.gravity;

        const moveDir = (keysRef.current.right ? 1 : 0) - (keysRef.current.left ? 1 : 0);
        if (moveDir !== 0) {
          p.vx += (moveDir * effectiveSpeed - p.vx) * Math.min(1, dt * (effectiveFriction > 0.1 ? 5.5 : 16));
          p.facing = moveDir > 0 ? 1 : -1;
        } else if (cfg.hasAutoRun) {
          p.vx += (p.facing * effectiveSpeed * 0.72 - p.vx) * Math.min(1, dt * 8);
        } else {
          p.vx *= Math.pow(effectiveFriction, dt);
          if (Math.abs(p.vx) < 4) p.vx = 0;
        }

        if (p.grounded || (inWaterZone && cfg.isWaterBuoyant)) {
          p.coyoteTimer = 0.11;
          p.jumpsLeft = cfg.maxJumps;
        } else {
          p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
        }
        if (p.jumpBufferTimer > 0) p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
        if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
        if (p.fireCooldown > 0) p.fireCooldown = Math.max(0, p.fireCooldown - dt);

        if (p.jumpBufferTimer > 0) {
          if (p.coyoteTimer > 0) {
            p.vy = inWaterZone && cfg.isWaterBuoyant ? cfg.jumpVel * 0.62 : cfg.jumpVel;
            p.grounded = false;
            p.coyoteTimer = 0;
            p.jumpBufferTimer = 0;
            p.jumpsLeft = Math.max(0, cfg.maxJumps - 1);
            p.squashX = 0.78;
            p.squashY = 1.24;
            spawnBurst(p.x + p.w / 2, p.y + p.h, inWaterZone ? '#38bdf8' : cfg.playerGlow, 8, 125);
            playSynthTone(audioCtxRef, mutedRef.current, 'jump');
          } else if (p.jumpsLeft > 0) {
            p.vy = cfg.doubleJumpVel;
            p.jumpBufferTimer = 0;
            p.jumpsLeft -= 1;
            p.squashX = 0.8;
            p.squashY = 1.22;
            spawnBurst(p.x + p.w / 2, p.y + p.h, '#a855f7', 11, 165);
            playSynthTone(audioCtxRef, mutedRef.current, 'double');
          }
        }

        p.vy = Math.min(inWaterZone && cfg.isWaterBuoyant ? 260 : 820, p.vy + effectiveGrav * dt);

        p.x += p.vx * dt;
        if (p.x < 6) {
          p.x = 6;
          if (cfg.hasAutoRun) p.facing = 1;
          else p.vx = 0;
        } else if (p.x + p.w > WORLD_W - 6) {
          p.x = WORLD_W - 6 - p.w;
          if (cfg.hasAutoRun) p.facing = -1;
          else p.vx = 0;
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
              const impactVy = p.vy;
              p.y = plat.y - p.h;
              if (!wasGrounded && impactVy > 210) {
                p.squashX = 1.24;
                p.squashY = 0.78;
                spawnBurst(p.x + p.w / 2, p.y + p.h, cfg.platCap, 6, 90);
                playSynthTone(audioCtxRef, mutedRef.current, 'land');
              }
              if (cfg.hasBallBounce && impactVy > 190) {
                p.vy = -Math.min(540, impactVy * 0.74);
                p.grounded = false;
                p.jumpsLeft = cfg.maxJumps;
              } else {
                p.vy = 0;
                p.grounded = true;
              }
            } else if (p.vy < 0 && p.y - p.vy * dt >= plat.y + plat.h - 14) {
              p.y = plat.y + plat.h;
              p.vy = 0;
            }
          }
        }

        // Drawn Green Jump Springs bounce pads!
        for (const sp of lvl.springs) {
          if (
            p.x + p.w > sp.x &&
            p.x < sp.x + sp.w &&
            p.y + p.h >= sp.y - 4 &&
            p.y + p.h <= sp.y + sp.h + 16 &&
            p.vy >= -40
          ) {
            p.y = sp.y - p.h;
            p.vy = -790;
            p.grounded = false;
            p.jumpsLeft = cfg.maxJumps;
            p.squashX = 0.68;
            p.squashY = 1.38;
            spawnBurst(sp.x + sp.w / 2, sp.y, '#34d399', 14, 190);
            playSynthTone(audioCtxRef, mutedRef.current, 'spring');
          }
        }

        p.squashX += (1 - p.squashX) * Math.min(1, dt * 14);
        p.squashY += (1 - p.squashY) * Math.min(1, dt * 14);

        // Racing exhaust / movement trail
        if ((Math.abs(p.vx) > 150 || Math.abs(p.vy) > 220) && Math.random() < (cfg.archetype === 'racing' ? 0.65 : 0.35)) {
          particlesRef.current.push({
            x: cfg.archetype === 'racing' ? p.x + (p.facing > 0 ? 0 : p.w) : p.x + p.w / 2,
            y: p.y + p.h * (cfg.archetype === 'racing' ? 0.78 : 0.6),
            vx: -p.vx * 0.14,
            vy: (Math.random() - 0.5) * 30,
            life: 0.25,
            maxLife: 0.25,
            size: cfg.archetype === 'racing' ? 3.8 : 2.5,
            color: cfg.archetype === 'racing' ? '#fbbf24' : cfg.playerGlow,
          });
        }

        // Update projectiles & enemy hits
        for (let i = projectilesRef.current.length - 1; i >= 0; i--) {
          const b = projectilesRef.current[i];
          b.x += b.vx * dt;
          b.life -= dt;
          let remove = b.life <= 0 || b.x < -20 || b.x > WORLD_W + 20;
          if (!remove) {
            for (const en of enemiesRef.current) {
              if (
                en.alive &&
                b.x > en.x &&
                b.x < en.x + en.w &&
                b.y > en.y &&
                b.y < en.y + en.h
              ) {
                en.alive = false;
                remove = true;
                setScore((s) => s + 250);
                spawnBurst(en.x + en.w / 2, en.y + en.h / 2, '#f472b6', 18, 220);
                playSynthTone(audioCtxRef, mutedRef.current, 'hit');
                break;
              }
            }
          }
          if (remove) projectilesRef.current.splice(i, 1);
        }

        // Update patrolling & flying enemies
        for (const en of enemiesRef.current) {
          if (!en.alive) continue;
          en.x += en.vx * dt;
          if (en.x <= en.minX) {
            en.x = en.minX;
            en.vx = Math.abs(en.vx);
          } else if (en.x >= en.maxX) {
            en.x = en.maxX;
            en.vx = -Math.abs(en.vx);
          }
          if (en.isFlying) {
            en.y = en.baseY + Math.sin(nowSec * 3.8 + (en.bobOffset ?? 0)) * 34;
          }
          if (
            p.invulnTimer <= 0 &&
            p.x + 3 < en.x + en.w &&
            p.x + p.w - 3 > en.x &&
            p.y + 3 < en.y + en.h &&
            p.y + p.h - 2 > en.y
          ) {
            // Stomping an enemy from above defeats it!
            if (p.vy > 0 && p.y + p.h - p.vy * dt <= en.y + 12) {
              en.alive = false;
              p.vy = -420;
              setScore((s) => s + 200);
              spawnBurst(en.x + en.w / 2, en.y + en.h / 2, '#34d399', 16, 190);
              playSynthTone(audioCtxRef, mutedRef.current, 'hit');
            } else {
              setDeaths((d) => d + 1);
              shakeRef.current = 0.25;
              spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#f43f5e', 18, 220);
              playSynthTone(audioCtxRef, mutedRef.current, 'hurt');
              resetPlayerToSpawn(lvl, cfg);
            }
          }
        }

        // Collect stars / coins / crystal keys
        for (const c of collectiblesRef.current) {
          if (c.collected) continue;
          if (Math.hypot(p.x + p.w / 2 - c.x, p.y + p.h / 2 - c.y) < c.r + 18) {
            c.collected = true;
            setScore((s) => s + 100);
            spawnBurst(c.x, c.y, '#fde047', 10, 140);
            playSynthTone(audioCtxRef, mutedRef.current, 'coin');
          }
        }

        // Hazard / Void / Lava Floor check
        const fellInLavaFloor = cfg.hasLavaFloor && p.y + p.h >= WORLD_H - 18;
        const fellOff = p.y > WORLD_H + 40 || fellInLavaFloor;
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
          spawnBurst(p.x + p.w / 2, Math.min(p.y + p.h / 2, WORLD_H - 12), cfg.hazardColor, 18, 220);
          playSynthTone(audioCtxRef, mutedRef.current, 'hurt');
          resetPlayerToSpawn(lvl, cfg);
        }

        // Goal portal reached!
        if (Math.hypot(p.x + p.w / 2 - lvl.goal.x, p.y + p.h / 2 - lvl.goal.y) < lvl.goal.r + 18) {
          setElapsedSec(timerAccumRef.current + (ts - timerStartRef.current) / 1000);
          setScore((s) => s + 500);
          spawnBurst(lvl.goal.x, lvl.goal.y, cfg.goalOuter, 30, 260);
          spawnConfetti();
          playSynthTone(audioCtxRef, mutedRef.current, 'win');
          setStage('won');
        }

        // Ambient lava embers
        if (cfg.hasLavaEmbers && Math.random() < 0.36) {
          const srcX =
            lvl.hazards.length > 0 && !cfg.hasLavaFloor
              ? (() => {
                  const h = lvl.hazards[Math.floor(Math.random() * lvl.hazards.length)];
                  return h.x + Math.random() * h.w;
                })()
              : Math.random() * WORLD_W;
          const srcY = cfg.hasLavaFloor ? WORLD_H - 16 : (lvl.hazards[0]?.y ?? WORLD_H - 20);
          particlesRef.current.push({
            x: srcX,
            y: srcY,
            vx: (Math.random() - 0.5) * 40,
            vy: -70 - Math.random() * 110,
            life: 0.78,
            maxLife: 0.78,
            size: 2.2 + Math.random() * 2.2,
            color: '#fb923c',
          });
        }
      }

      // Update particles & confetti
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const pt = particlesRef.current[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 260 * dt;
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

      const sky = ctx.createLinearGradient(0, 0, 0, WORLD_H);
      sky.addColorStop(0, cfg.skyTop);
      sky.addColorStop(0.55, cfg.skyMid);
      sky.addColorStop(1, cfg.skyBottom);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      // Space shooter starfield
      if (cfg.archetype === 'shooter') {
        for (const s of starsRef.current) {
          const sx = (s.x + nowSec * 12 * s.r) % WORLD_W;
          ctx.fillStyle = `rgba(226, 232, 240, ${s.a * (0.65 + Math.sin(nowSec * 3 + s.y) * 0.35)})`;
          ctx.beginPath();
          ctx.arc(sx, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const gLeft = ctx.createRadialGradient(140, 90, 10, 140, 90, 360);
      gLeft.addColorStop(0, cfg.glowA);
      gLeft.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gLeft;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      const gRight = ctx.createRadialGradient(WORLD_W - 140, 160, 10, WORLD_W - 140, 160, 360);
      gRight.addColorStop(0, cfg.glowB);
      gRight.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gRight;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      ctx.strokeStyle = cfg.gridColor;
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
        for (const plat of lvl.platforms) {
          const pGrad = ctx.createLinearGradient(0, plat.y, 0, plat.y + plat.h);
          pGrad.addColorStop(0, cfg.platTop);
          pGrad.addColorStop(1, cfg.platBottom);
          ctx.fillStyle = pGrad;
          ctx.beginPath();
          ctx.roundRect(plat.x, plat.y, plat.w, plat.h, 5);
          ctx.fill();
          ctx.strokeStyle = cfg.platBorder;
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.fillStyle = cfg.platCap;
          ctx.fillRect(plat.x + 2, plat.y, Math.max(0, plat.w - 4), Math.min(3, plat.h));
        }

        for (const h of lvl.hazards) {
          const pulse = 0.72 + Math.sin(nowSec * 6 + h.x * 0.05) * 0.25;
          ctx.save();
          ctx.globalAlpha = pulse;
          ctx.fillStyle = cfg.hazardColor;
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
          ctx.strokeStyle = cfg.hazardStroke;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(h.x, h.y + h.h);
          ctx.lineTo(h.x + h.w, h.y + h.h);
          ctx.stroke();
          ctx.restore();
        }

        // Drawn Blue Water / Ice zones
        for (const wz of lvl.waterZones) {
          ctx.save();
          const wGrad = ctx.createLinearGradient(0, wz.y, 0, wz.y + wz.h);
          if (cfg.isWaterBuoyant) {
            wGrad.addColorStop(0, 'rgba(56, 189, 248, 0.52)');
            wGrad.addColorStop(1, 'rgba(37, 99, 235, 0.72)');
          } else {
            wGrad.addColorStop(0, 'rgba(186, 230, 253, 0.72)');
            wGrad.addColorStop(1, 'rgba(56, 189, 248, 0.58)');
          }
          ctx.fillStyle = wGrad;
          ctx.beginPath();
          ctx.roundRect(wz.x, wz.y, wz.w, wz.h, 6);
          ctx.fill();
          ctx.strokeStyle = cfg.isWaterBuoyant ? '#38bdf8' : '#e0f2fe';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          // Subtle ripple highlight along top surface
          ctx.beginPath();
          for (let wx = wz.x + 2; wx < wz.x + wz.w - 2; wx += 10) {
            const wy = wz.y + 3 + Math.sin(nowSec * 4 + wx * 0.14) * 2;
            if (wx === wz.x + 2) ctx.moveTo(wx, wy);
            else ctx.lineTo(wx, wy);
          }
          ctx.strokeStyle = 'rgba(255,255,255,0.55)';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.restore();
        }

        // Drawn Green Jump Springs!
        for (const sp of lvl.springs) {
          ctx.save();
          ctx.shadowColor = '#10b981';
          ctx.shadowBlur = 14;
          // Spring coil base
          ctx.strokeStyle = '#6ee7b7';
          ctx.lineWidth = 2.5;
          const midX = sp.x + sp.w / 2;
          ctx.beginPath();
          ctx.moveTo(midX - 9, sp.y + sp.h);
          ctx.lineTo(midX + 9, sp.y + sp.h * 0.65);
          ctx.lineTo(midX - 9, sp.y + sp.h * 0.35);
          ctx.lineTo(midX + 9, sp.y + 5);
          ctx.stroke();
          // Glowing bounce cap
          ctx.fillStyle = '#10b981';
          ctx.beginPath();
          ctx.roundRect(sp.x, sp.y, sp.w, Math.min(10, sp.h), 5);
          ctx.fill();
          ctx.fillStyle = '#a7f3d0';
          ctx.fillRect(sp.x + 4, sp.y + 1, Math.max(0, sp.w - 8), 3);
          ctx.restore();
        }

        // Collectibles
        for (const c of collectiblesRef.current) {
          if (c.collected) continue;
          const bob = Math.sin(nowSec * 4 + c.bobOffset) * 5;
          ctx.save();
          ctx.translate(c.x, c.y + bob);
          ctx.rotate(nowSec * 1.4 + c.bobOffset);
          ctx.fillStyle = cfg.archetype === 'maze' ? '#34d399' : '#fde047';
          ctx.shadowColor = cfg.archetype === 'maze' ? '#10b981' : '#f59e0b';
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.moveTo(0, -c.r);
          ctx.lineTo(c.r * 0.75, 0);
          ctx.lineTo(0, c.r);
          ctx.lineTo(-c.r * 0.75, 0);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // Enemies (supports Ground, Zombie, and Flying oscillating drones!)
        for (const en of enemiesRef.current) {
          if (!en.alive) continue;
          const hover = en.isFlying ? 0 : Math.sin(nowSec * 5 + en.x * 0.05) * 2.5;
          ctx.save();
          ctx.translate(en.x + en.w / 2, en.y + en.h / 2 + hover);
          if (en.isFlying) {
            // Animated flapping wings
            const wingY = Math.sin(nowSec * 14 + (en.bobOffset ?? 0)) * 7;
            ctx.strokeStyle = '#c084fc';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(-12, 0);
            ctx.lineTo(-24, wingY - 4);
            ctx.moveTo(12, 0);
            ctx.lineTo(24, wingY - 4);
            ctx.stroke();
          }
          ctx.shadowColor = en.isZombie ? '#4ade80' : '#f43f5e';
          ctx.shadowBlur = 12;
          ctx.fillStyle = en.isZombie ? '#15803d' : cfg.archetype === 'shooter' || en.isFlying ? '#ec4899' : '#f43f5e';
          ctx.beginPath();
          ctx.roundRect(-en.w / 2, -en.h / 2, en.w, en.h, 7);
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.fillStyle = '#090a0f';
          ctx.fillRect(-9, -4, 18, 6);
          ctx.fillStyle = en.isZombie ? '#fde047' : '#fef08a';
          ctx.fillRect(-6, -2, 4, 3);
          ctx.fillRect(2, -2, 4, 3);
          ctx.restore();
        }

        // Animated Lava Floor Survival bed
        if (cfg.hasLavaFloor) {
          const lavaGrad = ctx.createLinearGradient(0, WORLD_H - 28, 0, WORLD_H);
          lavaGrad.addColorStop(0, '#fde047');
          lavaGrad.addColorStop(0.28, '#f97316');
          lavaGrad.addColorStop(1, '#991b1b');
          ctx.fillStyle = lavaGrad;
          ctx.beginPath();
          ctx.moveTo(0, WORLD_H);
          for (let lx = 0; lx <= WORLD_W; lx += 24) {
            ctx.lineTo(lx, WORLD_H - 20 + Math.sin(nowSec * 5 + lx * 0.05) * 4);
          }
          ctx.lineTo(WORLD_W, WORLD_H);
          ctx.closePath();
          ctx.fill();
        }

        // Finish Portal
        const gx = lvl.goal.x;
        const gy = lvl.goal.y;
        const gr = lvl.goal.r;
        const halo = ctx.createRadialGradient(gx, gy, 4, gx, gy, gr * 2.1);
        halo.addColorStop(0, cfg.goalOuter + '88');
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(gx, gy, gr * 2.1, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(nowSec * 1.9);
        ctx.strokeStyle = cfg.goalOuter;
        ctx.lineWidth = 3.5;
        ctx.setLineDash([12, 7]);
        ctx.beginPath();
        ctx.arc(0, 0, gr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.rotate(-nowSec * 3.8);
        ctx.strokeStyle = cfg.goalInner;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, gr * 0.62, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(0, -11);
        ctx.lineTo(8, 0);
        ctx.lineTo(0, 11);
        ctx.lineTo(-8, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = cfg.goalOuter;
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(cfg.goalLabel, gx, gy - gr - 10);
      }

      // Projectiles
      for (const b of projectilesRef.current) {
        ctx.save();
        ctx.fillStyle = '#22d3ee';
        ctx.shadowColor = '#22d3ee';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.roundRect(b.x - 10, b.y - 3, 20, 6, 3);
        ctx.fill();
        ctx.restore();
      }

      // Particles
      for (const pt of particlesRef.current) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Player character (adapts silhouette to Racing Car / Explorer!)
      ctx.save();
      ctx.translate(p.x + p.w / 2, p.y + p.h);
      ctx.scale(p.squashX, p.squashY);
      ctx.shadowColor = cfg.playerGlow;
      ctx.shadowBlur = 15;
      const bodyGrad = ctx.createLinearGradient(-p.w / 2, -p.h, p.w / 2, 0);
      bodyGrad.addColorStop(0, cfg.playerTop);
      bodyGrad.addColorStop(1, cfg.playerBottom);
      ctx.fillStyle = bodyGrad;

      if (cfg.archetype === 'racing') {
        ctx.beginPath();
        ctx.roundRect(-p.w * 0.72, -p.h * 0.62, p.w * 1.44, p.h * 0.5, 8);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(-p.w * 0.35, -p.h * 0.92, p.w * 0.75, p.h * 0.38, 6);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#090a0f';
        ctx.beginPath();
        ctx.arc(-10, -5, 6, 0, Math.PI * 2);
        ctx.arc(10, -5, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.fillRect(p.facing > 0 ? 14 : -19, -18, 5, 4);
      } else if (cfg.hasBallBounce) {
        ctx.beginPath();
        ctx.arc(0, -p.h * 0.45, p.h * 0.48, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, -p.h * 0.45, p.h * 0.48, 0, Math.PI * 2);
        ctx.stroke();
        ctx.save();
        ctx.translate(0, -p.h * 0.45);
        ctx.rotate(p.x * 0.09);
        ctx.beginPath();
        ctx.moveTo(-p.h * 0.44, 0);
        ctx.lineTo(p.h * 0.44, 0);
        ctx.moveTo(0, -p.h * 0.44);
        ctx.lineTo(0, p.h * 0.44);
        ctx.stroke();
        ctx.restore();
      } else if (cfg.archetype === 'ninja') {
        ctx.beginPath();
        ctx.roundRect(-p.w / 2, -p.h, p.w, p.h, 8);
        ctx.fill();
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(-p.w / 2, -p.h + 7, p.w, 6);
        // Flowing ninja headband ribbon
        const wave = Math.sin(nowSec * 12) * 4;
        ctx.beginPath();
        ctx.moveTo(-p.facing * (p.w / 2), -p.h + 10);
        ctx.lineTo(-p.facing * (p.w / 2 + 16), -p.h + 8 + wave);
        ctx.lineTo(-p.facing * (p.w / 2 + 12), -p.h + 15 + wave);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#fef2f2';
        const eyeBase = p.facing > 0 ? 1 : -p.w / 2 + 4;
        ctx.fillRect(eyeBase, -p.h + 14, 4, 2.5);
        ctx.fillRect(eyeBase + 6, -p.h + 14, 4, 2.5);
      } else {
        ctx.beginPath();
        ctx.roundRect(-p.w / 2, -p.h, p.w, p.h, 8);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#090a0f';
        const visorX = p.facing > 0 ? -4 : -p.w / 2 + 3;
        ctx.beginPath();
        ctx.roundRect(visorX, -p.h + 7, 15, 11, 4);
        ctx.fill();
        ctx.fillStyle = cfg.eyeColor;
        const eyeBase = p.facing > 0 ? -1 : -p.w / 2 + 6;
        ctx.beginPath();
        ctx.arc(eyeBase + 3, -p.h + 12.5, 2.2, 0, Math.PI * 2);
        ctx.arc(eyeBase + 9.5, -p.h + 12.5, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Atmospheric flashlight spotlight for Maze Escape
      if (cfg.hasSpotlight) {
        const sx = p.x + p.w / 2;
        const sy = p.y + p.h / 2;
        const spot = ctx.createRadialGradient(sx, sy, 120, sx, sy, 430);
        spot.addColorStop(0, 'rgba(0,0,0,0)');
        spot.addColorStop(1, 'rgba(3,7,10,0.68)');
        ctx.fillStyle = spot;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);
      }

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
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-32 left-1/4 w-[520px] h-[520px] rounded-full bg-indigo-600/14 blur-[120px]" />
        <div className="absolute top-1/3 right-0 w-[440px] h-[440px] rounded-full bg-cyan-500/12 blur-[120px]" />
        <div className="absolute bottom-0 left-0 w-[460px] h-[460px] rounded-full bg-violet-600/12 blur-[120px]" />
      </div>

      {/* Hidden Fallback Native Camera Capture ONLY (not an upload button) */}
      <input
        ref={nativeCameraFallbackRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => handleNativeCameraFile(e.target.files?.[0])}
      />

      {/* Top Glass Header */}
      <header className="sticky top-0 z-40 h-16 px-3 sm:px-6 flex items-center justify-between gap-2 bg-[#090A0F]/84 backdrop-blur-xl border-b border-indigo-400/18">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              stopCameraStream();
              onGoHome();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-400/25 bg-white/5 hover:bg-indigo-500/15 text-[13px] font-semibold text-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft size={15} />
            <span className="hidden sm:inline">Home</span>
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-400 flex items-center justify-center shadow-[0_0_20px_rgba(99,102,241,0.5)] shrink-0">
              <Camera size={16} className="text-white" />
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
                Live Camera Sketch Scanner · Describe any game style and play it instantly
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
                onClick={() => setStage('prompt')}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 h-9 rounded-xl border border-violet-400/40 bg-violet-500/15 hover:bg-violet-500/25 text-[12.5px] font-semibold text-violet-200 cursor-pointer"
              >
                <MessageSquareText size={14} />
                <span className="hidden sm:inline">Edit Prompt</span>
              </button>
            </>
          )}
          {(stage === 'prompt' || stage === 'playing' || stage === 'paused' || stage === 'won') && (
            <button
              type="button"
              onClick={() => void openInlineCamera()}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 h-9 rounded-xl border border-cyan-400/35 bg-cyan-500/12 hover:bg-cyan-500/22 text-[12.5px] font-semibold text-cyan-200 cursor-pointer"
            >
              <Camera size={14} />
              <span className="hidden sm:inline">Scan Again</span>
            </button>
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
      <main
        className={`relative z-10 flex-1 w-full max-w-5xl mx-auto px-3 sm:px-6 py-6 sm:py-8 flex flex-col ${
          stage === 'input' ? 'justify-start' : 'justify-center'
        }`}
      >
        {/* ---------------- 1) INPUT HUB (LIVE CAMERA ONLY + DEMO PRESET) ---------------- */}
        {stage === 'input' && (
          <div className="space-y-6 animate-ms-fade-in">
            <div className="text-center max-w-2xl mx-auto space-y-2.5">
              <h2 className="font-display text-3xl sm:text-4xl lg:text-[44px] font-extrabold tracking-tight leading-[1.08] bg-gradient-to-r from-indigo-300 via-white to-cyan-300 bg-clip-text text-transparent">
                Scan Your Sketch. Build Any Game.
              </h2>
              <p className="text-[14.5px] sm:text-[15.5px] text-slate-400 leading-relaxed">
                Point your rear camera at a hand-drawn sketch on paper, describe the game you want in your own words, and play it right away.
              </p>
            </div>

            {scanError && (
              <div className="max-w-xl mx-auto rounded-2xl border border-rose-500/40 bg-rose-500/12 px-4 py-3 text-[13px] text-rose-200 text-center">
                {scanError}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-4xl mx-auto w-full">
              {/* Primary Hero: Live Camera Scanner */}
              <button
                type="button"
                onClick={() => void openInlineCamera()}
                className="md:col-span-2 group relative rounded-3xl p-7 sm:p-8 text-left bg-gradient-to-br from-indigo-600/22 via-violet-600/14 to-cyan-500/16 backdrop-blur-xl border border-cyan-400/45 hover:border-cyan-300/80 transition-all duration-200 hover:-translate-y-1 shadow-[0_18px_50px_rgba(34,211,238,0.16)] cursor-pointer flex flex-col justify-between min-h-[210px]"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-400/30 to-indigo-500/30 border border-cyan-300/55 flex items-center justify-center text-cyan-200 shadow-[0_0_28px_rgba(34,211,238,0.3)]">
                    <Camera size={28} />
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-cyan-500/18 border border-cyan-400/40 text-cyan-200">
                    <ScanLine size={12} />
                    Live Rear Camera
                  </span>
                </div>
                <div className="mt-6 space-y-1.5">
                  <div className="font-display text-2xl font-extrabold text-white group-hover:text-cyan-200 transition-colors">
                    Take Photo / Scan Drawing
                  </div>
                  <p className="text-[13.5px] text-slate-300/90 leading-relaxed max-w-md">
                    Opens your rear camera viewfinder right inside the studio with a scanning grid to frame and capture your paper sketch cleanly.
                  </p>
                </div>
              </button>

              {/* Secondary Demo Preset */}
              <button
                type="button"
                onClick={() => {
                  const sample = generateSampleSketchDataUrl();
                  if (sample) void beginSketchScan(sample, 54);
                }}
                className="group relative rounded-3xl p-6 text-left bg-white/[0.04] backdrop-blur-xl border border-indigo-400/28 hover:border-emerald-400/65 hover:bg-emerald-500/[0.08] transition-all duration-200 hover:-translate-y-1 shadow-[0_12px_40px_rgba(0,0,0,0.42)] cursor-pointer flex flex-col justify-between min-h-[210px]"
              >
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500/28 to-cyan-500/20 border border-emerald-400/45 flex items-center justify-center text-emerald-300 shadow-[0_0_24px_rgba(16,185,129,0.24)]">
                  <Sparkles size={24} />
                </div>
                <div className="mt-5">
                  <div className="font-display text-lg font-bold text-white group-hover:text-emerald-200 transition-colors">
                    Try Sample Drawing
                  </div>
                  <p className="text-[13px] text-slate-400 mt-1 leading-relaxed">
                    Test instantly with a ready-made paper sketch, then customize it with any game prompt.
                  </p>
                </div>
              </button>
            </div>

            {/* Clean Color Key */}
            <div className="max-w-4xl mx-auto w-full flex flex-wrap items-center justify-center gap-x-5 gap-y-2 rounded-2xl bg-white/[0.03] border border-indigo-400/18 backdrop-blur-xl px-5 py-3.5 text-[12.5px] text-slate-300">
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm bg-slate-200 border border-slate-500" />
                Black → Platforms
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm bg-rose-500" />
                Red → Fire / Lava Traps
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-emerald-400" />
                Green → Springs &amp; Goal
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm bg-blue-500" />
                Blue → Water / Ice
              </span>
            </div>

            {/* Live Interactive Drawing Pad + Smart Game Chat Builder (ADDED BELOW CAMERA SCANNER) */}
            <SketchDrawPadSection
              initialPrompt={gamePrompt}
              onBuildGame={(dataUrl, promptText) => void handleBuildFromPad(dataUrl, promptText)}
            />
          </div>
        )}

        {/* ---------------- 2) DIRECT INLINE LIVE CAMERA SCANNER ---------------- */}
        {stage === 'camera' && (
          <div className="max-w-3xl w-full mx-auto space-y-4 animate-ms-fade-in">
            <div className="relative rounded-3xl overflow-hidden border border-cyan-400/50 bg-[#05060b] shadow-[0_0_55px_rgba(34,211,238,0.2)] aspect-video">
              {!cameraError ? (
                <>
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    autoPlay
                    className="w-full h-full object-cover"
                  />

                  {/* Futuristic Scanning Grid Overlay */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      backgroundImage:
                        'linear-gradient(to right, rgba(34,211,238,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,211,238,0.16) 1px, transparent 1px)',
                      backgroundSize: '48px 48px',
                    }}
                  />

                  {/* Framing Guide Box */}
                  <div className="pointer-events-none absolute inset-5 sm:inset-8 rounded-2xl border border-cyan-300/35 shadow-[inset_0_0_40px_rgba(34,211,238,0.12)]">
                    <span className="absolute -top-0.5 -left-0.5 w-9 h-9 border-t-4 border-l-4 border-cyan-300 rounded-tl-xl" />
                    <span className="absolute -top-0.5 -right-0.5 w-9 h-9 border-t-4 border-r-4 border-cyan-300 rounded-tr-xl" />
                    <span className="absolute -bottom-0.5 -left-0.5 w-9 h-9 border-b-4 border-l-4 border-cyan-300 rounded-bl-xl" />
                    <span className="absolute -bottom-0.5 -right-0.5 w-9 h-9 border-b-4 border-r-4 border-cyan-300 rounded-br-xl" />
                  </div>

                  {/* Animated Laser Line */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none animate-ms-scanline absolute left-5 right-5 sm:left-8 sm:right-8 h-0.5 bg-gradient-to-r from-transparent via-cyan-300 to-transparent shadow-[0_0_20px_rgba(34,211,238,0.95)]"
                  />

                  {/* Alignment Badge */}
                  <div className="pointer-events-none absolute top-3.5 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-[#090A0F]/72 backdrop-blur-md border border-cyan-400/35 text-[11.5px] sm:text-[12px] font-semibold text-cyan-200 whitespace-nowrap">
                    {cameraStarting ? 'Starting rear camera…' : 'Align your paper sketch inside the frame'}
                  </div>
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300">
                    <Camera size={26} />
                  </div>
                  <p className="text-[14px] text-amber-100 max-w-md leading-relaxed">
                    {cameraError}
                  </p>
                  <button
                    type="button"
                    onClick={() => nativeCameraFallbackRef.current?.click()}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-[#04110b] bg-gradient-to-r from-cyan-400 to-indigo-400 hover:brightness-110 cursor-pointer"
                  >
                    <Camera size={16} />
                    <span>Open Phone Camera</span>
                  </button>
                </div>
              )}
            </div>

            {/* Shutter Controls Bar */}
            <div className="rounded-2xl bg-white/[0.04] border border-indigo-400/24 backdrop-blur-xl px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  stopCameraStream();
                  setStage('input');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-[13px] font-semibold text-slate-300 hover:bg-white/10 cursor-pointer"
              >
                <X size={16} />
                Cancel
              </button>

              <div className="flex items-center gap-2.5">
                {!cameraError && (
                  <button
                    type="button"
                    onClick={captureFromLiveCamera}
                    disabled={cameraStarting}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-[14px] font-extrabold text-[#04110b] bg-gradient-to-r from-cyan-300 via-indigo-300 to-violet-300 hover:brightness-110 disabled:opacity-50 shadow-[0_0_28px_rgba(34,211,238,0.35)] cursor-pointer"
                  >
                    <Check size={18} strokeWidth={2.6} />
                    <span>Capture &amp; Scan Sketch</span>
                  </button>
                )}
                {cameraError && (
                  <button
                    type="button"
                    onClick={() => nativeCameraFallbackRef.current?.click()}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-[13.5px] font-bold text-[#04110b] bg-gradient-to-r from-cyan-400 to-indigo-400 cursor-pointer"
                  >
                    <Camera size={16} />
                    <span>Native Camera Capture</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ---------------- 3) SCANNING LASER TRANSITION ---------------- */}
        {stage === 'scanning' && (
          <div className="max-w-3xl w-full mx-auto space-y-5 text-center animate-ms-fade-in">
            <div className="relative rounded-3xl overflow-hidden border border-cyan-400/45 bg-slate-950 shadow-[0_0_50px_rgba(34,211,238,0.24)] aspect-video">
              {sourceDataUrl && (
                <img
                  src={sourceDataUrl}
                  alt="Scanning sketch"
                  className="w-full h-full object-contain opacity-80"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-b from-indigo-950/35 via-transparent to-cyan-950/45" />
              <div
                aria-hidden="true"
                className="animate-ms-scanline absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-cyan-300 to-transparent shadow-[0_0_24px_rgba(34,211,238,0.95),0_0_6px_rgba(255,255,255,0.9)]"
              />
              <span className="absolute top-3 left-3 w-8 h-8 border-t-2 border-l-2 border-cyan-300 rounded-tl-md" />
              <span className="absolute top-3 right-3 w-8 h-8 border-t-2 border-r-2 border-cyan-300 rounded-tr-md" />
              <span className="absolute bottom-3 left-3 w-8 h-8 border-b-2 border-l-2 border-cyan-300 rounded-bl-md" />
              <span className="absolute bottom-3 right-3 w-8 h-8 border-b-2 border-r-2 border-cyan-300 rounded-br-md" />
            </div>
            <div className="space-y-1.5">
              <div className="font-display text-xl sm:text-2xl font-bold text-white inline-flex items-center gap-2.5">
                <ScanLine size={22} className="text-cyan-300 animate-pulse" />
                <span>Analyzing Sketch &amp; Detecting Layout...</span>
              </div>
              <p className="text-[13px] text-slate-400">
                Mapping platforms, hazards, and finish portal from your drawing.
              </p>
            </div>
          </div>
        )}

        {/* ---------------- 4) SCANNED DRAWING PREVIEW + CUSTOM GAME PROMPT BOX ---------------- */}
        {stage === 'prompt' && (
          <div className="max-w-4xl w-full mx-auto space-y-5 animate-ms-fade-in">
            {/* Scanned Drawing Preview Card */}
            <div className="rounded-3xl overflow-hidden border border-indigo-400/35 bg-[#0c0f1a]/90 backdrop-blur-xl shadow-[0_18px_50px_rgba(0,0,0,0.5)]">
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3 border-b border-white/10">
                <div className="inline-flex items-center gap-2 font-display text-[14.5px] font-bold text-white">
                  <ScanLine size={16} className="text-cyan-300" />
                  <span>Scanned Sketch Preview</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[11.5px] font-mono tabular-nums">
                  <span className="px-2.5 py-0.5 rounded-lg bg-indigo-500/18 border border-indigo-400/30 text-cyan-200">
                    {level?.stats.platformCount ?? 0} platforms
                  </span>
                  <span className="px-2.5 py-0.5 rounded-lg bg-rose-500/16 border border-rose-400/30 text-rose-200">
                    {level?.stats.hazardCount ?? 0} hazards
                  </span>
                  <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/16 border border-emerald-400/30 text-emerald-200">
                    {level?.stats.detectedColorGoal ? 'Goal Detected' : 'Auto Goal'}
                  </span>
                </div>
              </div>

              <div className="relative bg-[#07080d] aspect-[16/8.2] sm:aspect-[16/7.6] overflow-hidden flex items-center justify-center">
                {sourceDataUrl && (
                  <img
                    src={sourceDataUrl}
                    alt="Scanned hand-drawn sketch"
                    className="w-full h-full object-contain opacity-95"
                  />
                )}
                {/* Detected Overlay Preview */}
                {level && (
                  <svg
                    viewBox={`0 0 ${WORLD_W} ${WORLD_H}`}
                    className="pointer-events-none absolute inset-0 w-full h-full"
                    preserveAspectRatio="xMidYMid meet"
                  >
                    {level.platforms.map((plat, idx) => (
                      <rect
                        key={idx}
                        x={plat.x}
                        y={plat.y}
                        width={plat.w}
                        height={plat.h}
                        rx={3}
                        fill="rgba(34,211,238,0.22)"
                        stroke="rgba(34,211,238,0.85)"
                        strokeWidth={2}
                      />
                    ))}
                    {level.hazards.map((h, idx) => (
                      <rect
                        key={`hz-${idx}`}
                        x={h.x}
                        y={h.y}
                        width={h.w}
                        height={h.h}
                        fill="rgba(244,63,94,0.34)"
                        stroke="#fb7185"
                        strokeWidth={2}
                      />
                    ))}
                    {level.waterZones.map((wz, idx) => (
                      <rect
                        key={`wz-${idx}`}
                        x={wz.x}
                        y={wz.y}
                        width={wz.w}
                        height={wz.h}
                        rx={3}
                        fill="rgba(59,130,246,0.34)"
                        stroke="#60a5fa"
                        strokeWidth={2}
                      />
                    ))}
                    {level.springs.map((sp, idx) => (
                      <rect
                        key={`sp-${idx}`}
                        x={sp.x}
                        y={sp.y}
                        width={sp.w}
                        height={sp.h}
                        rx={3}
                        fill="rgba(16,185,129,0.44)"
                        stroke="#6ee7b7"
                        strokeWidth={2}
                      />
                    ))}
                    <circle
                      cx={level.goal.x}
                      cy={level.goal.y}
                      r={level.goal.r}
                      fill="rgba(16,185,129,0.28)"
                      stroke="#34d399"
                      strokeWidth={3}
                    />
                  </svg>
                )}
              </div>

              {/* Compact sensitivity tuner directly attached to preview */}
              <div className="px-4 sm:px-5 py-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4 bg-white/[0.02]">
                <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-slate-300 shrink-0">
                  <SlidersHorizontal size={14} className="text-cyan-300" />
                  Line Sensitivity
                </span>
                <input
                  type="range"
                  min={10}
                  max={95}
                  value={sensitivity}
                  onChange={(e) => handleSensitivityChange(Number(e.target.value))}
                  className="flex-1 accent-cyan-400 cursor-pointer"
                  aria-label="Line sensitivity and contrast threshold"
                />
                <span className="font-mono text-[12px] tabular-nums text-cyan-200 shrink-0">
                  {sensitivity}%
                </span>
              </div>
            </div>

            {/* Interactive Game Chat / Prompt Box RIGHT BELOW the scanned drawing */}
            <div className="rounded-3xl border border-cyan-400/35 bg-white/[0.045] backdrop-blur-xl p-5 sm:p-6 space-y-4 shadow-[0_18px_50px_rgba(99,102,241,0.14)]">
              <div className="flex items-center gap-2 text-[14.5px] font-display font-bold text-white">
                <MessageSquareText size={18} className="text-cyan-300" />
                <span>Game Chat / Prompt</span>
              </div>

              {/* Quick Clickable Suggestion Chips */}
              <div className="flex flex-wrap items-center gap-2">
                {PROMPT_CHIPS.map((chip) => {
                  const selected = gamePrompt.trim() === chip.prompt;
                  return (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => setGamePrompt(chip.prompt)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[12.5px] font-semibold border transition-all cursor-pointer ${
                        selected
                          ? 'bg-gradient-to-r from-indigo-500/35 to-cyan-500/30 border-cyan-300/70 text-white shadow-[0_0_16px_rgba(34,211,238,0.25)]'
                          : 'bg-white/[0.04] border-indigo-400/25 text-slate-300 hover:text-white hover:border-cyan-400/50 hover:bg-indigo-500/15'
                      }`}
                    >
                      <span aria-hidden="true">{chip.icon}</span>
                      <span>{chip.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Prompt Input + Generate Game CTA */}
              <div className="flex flex-col sm:flex-row gap-3">
                <textarea
                  rows={3}
                  value={gamePrompt}
                  onChange={(e) => setGamePrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleGeneratePlayableGame();
                    }
                  }}
                  placeholder={'Describe what kind of game to build from your drawing... e.g., "Turn this drawing into a car racing track", "Make this a space shooter game", or "Add fire traps and fast jumping"'}
                  className="flex-1 rounded-2xl bg-[#090A0F]/85 border border-indigo-400/30 focus:border-cyan-400 px-4 py-3 text-[14px] text-white placeholder:text-slate-400/90 outline-none resize-none leading-relaxed"
                />
                <button
                  type="button"
                  onClick={handleGeneratePlayableGame}
                  className="sm:self-stretch sm:w-48 inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl font-display text-[15px] font-extrabold text-[#04110b] bg-gradient-to-r from-cyan-300 via-indigo-300 to-violet-300 hover:brightness-110 transition-all shadow-[0_12px_36px_rgba(34,211,238,0.3)] cursor-pointer shrink-0"
                >
                  <Zap size={18} strokeWidth={2.5} />
                  <span>Generate Game</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ---------------- 5) LIVE PLAYABLE CANVAS ENGINE ---------------- */}
        {(stage === 'playing' || stage === 'paused' || stage === 'won') && (
          <div className="space-y-4 animate-ms-fade-in">
            {/* Active Mode & Telemetry Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] sm:text-[13px]">
              <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums">
                <span className="px-3 py-1 rounded-xl bg-gradient-to-r from-indigo-500/25 to-cyan-500/20 border border-cyan-400/40 text-cyan-200 font-bold uppercase tracking-wider">
                  {themeCfg.label}
                </span>
                <span className="px-3 py-1 rounded-xl bg-white/[0.04] border border-indigo-400/20 text-slate-200">
                  SCORE <strong className="text-amber-300">{score}</strong>
                </span>
                <span className="px-3 py-1 rounded-xl bg-white/[0.04] border border-indigo-400/20 text-slate-200">
                  TIME <strong className="text-white">{elapsedSec.toFixed(1)}s</strong>
                </span>
                {themeCfg.modifiers.slice(0, 2).map((m) => (
                  <span
                    key={m}
                    className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-violet-500/16 border border-violet-400/30 text-violet-200 text-[11px] font-bold"
                  >
                    {m.includes('LAVA') && <Flame size={11} className="text-orange-400" />}
                    {m}
                  </span>
                ))}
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
            <div className="relative rounded-2xl overflow-hidden border border-indigo-400/35 bg-[#090A0F] shadow-[0_20px_70px_rgba(0,0,0,0.65),0_0_40px_rgba(99,102,241,0.14)]">
              <canvas
                ref={gameCanvasRef}
                className="block w-full aspect-video select-none"
                aria-label="Playable Draw to Game canvas"
              />

              {stage === 'paused' && (
                <div className="absolute inset-0 bg-[#090A0F]/70 backdrop-blur-sm flex items-center justify-center p-4 animate-ms-fade-in">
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
                        {themeCfg.label} completed on your hand-drawn level.
                      </p>
                    </div>
                    <div className="grid grid-cols-3 gap-2 font-mono tabular-nums">
                      <div className="rounded-xl bg-white/5 border border-white/10 py-2">
                        <div className="text-[10px] uppercase text-slate-400">Score</div>
                        <div className="text-base font-bold text-amber-300">{score}</div>
                      </div>
                      <div className="rounded-xl bg-white/5 border border-white/10 py-2">
                        <div className="text-[10px] uppercase text-slate-400">Time</div>
                        <div className="text-base font-bold text-cyan-300">{elapsedSec.toFixed(1)}s</div>
                      </div>
                      <div className="rounded-xl bg-white/5 border border-white/10 py-2">
                        <div className="text-[10px] uppercase text-slate-400">Retries</div>
                        <div className="text-base font-bold text-indigo-300">{deaths}</div>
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
                        onClick={() => setStage('prompt')}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl font-semibold border border-violet-400/45 bg-violet-500/18 text-violet-100 hover:bg-violet-500/28 cursor-pointer"
                      >
                        <MessageSquareText size={15} />
                        New Prompt
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Responsive On-Screen Arcade Controls */}
              {(stage === 'playing' || stage === 'paused') && (
                <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-end justify-between md:opacity-92">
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

                  <div className="pointer-events-auto flex items-center gap-2.5">
                    {themeCfg.hasShooter && (
                      <button
                        type="button"
                        aria-label="Fire Laser"
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId);
                          handleFireLaser();
                        }}
                        className="w-14 h-14 rounded-2xl border border-fuchsia-300/65 bg-gradient-to-br from-fuchsia-500/45 to-violet-500/45 active:scale-95 backdrop-blur-md flex items-center justify-center text-white shadow-[0_0_22px_rgba(232,121,249,0.3)] touch-none select-none cursor-pointer"
                      >
                        <Crosshair size={24} />
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label="Jump"
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        handleJumpTrigger();
                      }}
                      className="w-16 h-16 rounded-2xl border border-cyan-300/60 bg-gradient-to-br from-indigo-500/45 to-cyan-500/45 active:scale-95 backdrop-blur-md flex items-center justify-center text-white shadow-[0_0_24px_rgba(34,211,238,0.28)] touch-none select-none cursor-pointer"
                    >
                      <ArrowUp size={28} strokeWidth={2.6} />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Prompt Summary + Sensitivity Bar */}
            <div className="rounded-2xl bg-white/[0.035] border border-indigo-400/20 backdrop-blur-xl px-4 sm:px-5 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="text-[12.5px] text-slate-300 truncate min-w-0">
                <span className="font-semibold text-cyan-300 mr-1.5">Prompt:</span>
                <span className="italic">{themeCfg.promptSummary}</span>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-[12px] font-semibold text-slate-400">Sensitivity</span>
                <input
                  type="range"
                  min={10}
                  max={95}
                  value={sensitivity}
                  onChange={(e) => handleSensitivityChange(Number(e.target.value))}
                  className="w-28 sm:w-36 accent-cyan-400 cursor-pointer"
                  aria-label="Line sensitivity and contrast threshold"
                />
                <span className="font-mono text-[12px] text-cyan-200 tabular-nums w-9 text-right">
                  {sensitivity}%
                </span>
                <span className="hidden xl:inline text-[11.5px] text-slate-500 ml-1">
                  ← → / Space Jump{themeCfg.hasShooter ? ' / F Fire' : ''}
                </span>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
