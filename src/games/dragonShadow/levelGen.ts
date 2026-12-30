import { DifficultyTier, getLevelTier, getLevelWeather, WeatherMode } from './types';

export interface PlatformDef {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'stone' | 'collapse' | 'shadow';
  // runtime state on clone
  collapseTimer: number; // -1 intact, >= 0 crumbling
  fallen: boolean;
}

export interface HazardDef {
  id: number;
  kind: 'firewall' | 'guillotine' | 'saw' | 'dragon' | 'boulder' | 'magma';
  x: number;
  y: number;
  w: number;
  h: number;
  phase: number;
  period: number;
  active: boolean;
  // dynamic boulder state
  vy: number;
  startY: number;
  triggered: boolean;
  // audio cue throttle
  soundedCycle: number;
}

export interface CoinDef {
  id: number;
  x: number;
  y: number;
  kind: 'gold' | 'cursed';
  collected: boolean;
  bobOffset: number;
}

export interface LevelBlueprint {
  level: number;
  tier: DifficultyTier;
  weather: WeatherMode;
  length: number;
  baseSpeed: number;
  platforms: PlatformDef[];
  hazards: HazardDef[];
  coins: CoinDef[];
  goalX: number;
  goalY: number;
  groundY: number;
  targetGoldCoins: number;
}

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildDragonLevel(levelNumber: number): LevelBlueprint {
  const level = Math.max(1, Math.min(100, Math.floor(levelNumber)));
  const tier = getLevelTier(level);
  const weather = getLevelWeather(level);
  const rng = createRng(90127 + level * 7919);

  const groundY = 470;
  // Escalate speed & level length smoothly from Hard (1) to God-Mode (100)
  const baseSpeed = 285 + Math.min(190, level * 1.88);
  const segmentCount = 10 + Math.min(14, Math.floor(level / 7));

  const platforms: PlatformDef[] = [];
  const hazards: HazardDef[] = [];
  const coins: CoinDef[] = [];

  let pId = 1;
  let hId = 1;
  let cId = 1;

  // Starting sanctuary stone terrace
  platforms.push({
    id: pId++,
    x: -200,
    y: groundY,
    w: 760,
    h: 220,
    kind: 'stone',
    collapseTimer: -1,
    fallen: false,
  });

  // Opening Gold Yuan coin arc guiding the player
  for (let i = 0; i < 4; i++) {
    coins.push({
      id: cId++,
      x: 240 + i * 54,
      y: groundY - 62 - Math.sin((i / 3) * Math.PI) * 32,
      kind: 'gold',
      collected: false,
      bobOffset: rng() * Math.PI * 2,
    });
  }

  let cursorX = 560;

  for (let seg = 0; seg < segmentCount; seg++) {
    const difficulty = level / 100; // 0.01 .. 1.0
    const gapChance = Math.min(0.68, 0.25 + difficulty * 0.45);
    const makeAbyss = seg > 0 && rng() < gapChance;

    if (makeAbyss) {
      const gapW = 135 + Math.floor(rng() * (75 + difficulty * 75));
      // Magma pit at the bottom of the abyss
      hazards.push({
        id: hId++,
        kind: 'magma',
        x: cursorX - 10,
        y: groundY + 46,
        w: gapW + 20,
        h: 180,
        phase: rng() * Math.PI * 2,
        period: 2.0,
        active: true,
        vy: 0,
        startY: groundY + 46,
        triggered: false,
        soundedCycle: -1,
      });

      // Reveal spectral Shadow-Realm bridge + Cursed Fire Dragon Coins over abysses
      if (rng() < 0.72 || gapW > 185) {
        platforms.push({
          id: pId++,
          x: cursorX + 18,
          y: groundY + 6,
          w: gapW - 36,
          h: 22,
          kind: 'shadow',
          collapseTimer: -1,
          fallen: false,
        });
      }

      coins.push({
        id: cId++,
        x: cursorX + gapW * 0.5,
        y: groundY - 96,
        kind: 'cursed',
        collected: false,
        bobOffset: rng() * Math.PI * 2,
      });

      cursorX += gapW;
    }

    const platW = 290 + Math.floor(rng() * 210);
    const isCollapse = seg >= 1 && rng() < Math.min(0.42, 0.1 + difficulty * 0.34);
    const elevOffset = seg % 3 === 1 && rng() < 0.45 ? -44 : 0;
    const platY = groundY + elevOffset;

    platforms.push({
      id: pId++,
      x: cursorX,
      y: platY,
      w: platW,
      h: isCollapse ? 34 : 220,
      kind: isCollapse ? 'collapse' : 'stone',
      collapseTimer: -1,
      fallen: false,
    });

    // Place Gold Yuan coin line on platform
    const coinCount = 2 + (rng() > 0.45 ? 1 : 0);
    for (let k = 0; k < coinCount; k++) {
      coins.push({
        id: cId++,
        x: cursorX + 68 + k * 58,
        y: platY - (k === 1 ? 82 : 48),
        kind: 'gold',
        collected: false,
        bobOffset: rng() * Math.PI * 2,
      });
    }

    // Place extreme trap in the center/back of platform
    const trapRoll = rng();
    const trapX = cursorX + Math.floor(platW * (0.48 + rng() * 0.18));

    if (seg === 0 || trapRoll < 0.24) {
      // Fire wall — phase straight through using SHADOW SHIFT!
      hazards.push({
        id: hId++,
        kind: 'firewall',
        x: trapX - 18,
        y: platY - 128,
        w: 36,
        h: 128,
        phase: rng() * Math.PI * 2,
        period: 2.0,
        active: true,
        vy: 0,
        startY: platY - 128,
        triggered: false,
        soundedCycle: -1,
      });
      // Bonus Cursed Coin inside the firewall (Shadow Realm reward)
      coins.push({
        id: cId++,
        x: trapX,
        y: platY - 62,
        kind: 'cursed',
        collected: false,
        bobOffset: rng() * Math.PI * 2,
      });
    } else if (trapRoll < 0.46) {
      // Swinging guillotine blade (jump or slide underneath!)
      hazards.push({
        id: hId++,
        kind: 'guillotine',
        x: trapX,
        y: platY - 210,
        w: 58,
        h: 155,
        phase: rng() * Math.PI * 2,
        period: Math.max(1.25, 2.25 - difficulty * 0.85),
        active: true,
        vy: 0,
        startY: platY - 210,
        triggered: false,
        soundedCycle: -1,
      });
    } else if (trapRoll < 0.66) {
      // Spinning steel saw blade along the stone deck
      hazards.push({
        id: hId++,
        kind: 'saw',
        x: trapX,
        y: platY - 28,
        w: 54,
        h: 54,
        phase: rng() * Math.PI * 2,
        period: Math.max(0.85, 1.55 - difficulty * 0.5),
        active: true,
        vy: 0,
        startY: platY - 28,
        triggered: false,
        soundedCycle: -1,
      });
    } else if (trapRoll < 0.83) {
      // Fire-breathing stone dragon statue
      hazards.push({
        id: hId++,
        kind: 'dragon',
        x: trapX,
        y: platY - 110,
        w: 140,
        h: 46,
        phase: rng() * Math.PI * 2,
        period: Math.max(1.9, 3.0 - difficulty * 0.8),
        active: true,
        vy: 0,
        startY: platY - 110,
        triggered: false,
        soundedCycle: -1,
      });
    } else {
      // Falling Himalayan boulder triggered as player approaches
      hazards.push({
        id: hId++,
        kind: 'boulder',
        x: trapX,
        y: platY - 340,
        w: 62,
        h: 62,
        phase: 0,
        period: 2.0,
        active: true,
        vy: 0,
        startY: platY - 340,
        triggered: false,
        soundedCycle: -1,
      });
    }

    // Elevated risk-reward Shadow coin ledge on harder levels
    if (level >= 10 && rng() < 0.34) {
      platforms.push({
        id: pId++,
        x: cursorX + 40,
        y: platY - 120,
        w: 130,
        h: 18,
        kind: 'shadow',
        collapseTimer: -1,
        fallen: false,
      });
      coins.push({
        id: cId++,
        x: cursorX + 105,
        y: platY - 166,
        kind: 'cursed',
        collected: false,
        bobOffset: rng() * Math.PI * 2,
      });
    }

    cursorX += platW;
  }

  // Final Dragon Shrine Sanctuary
  const goalX = cursorX + 240;
  platforms.push({
    id: pId++,
    x: cursorX,
    y: groundY,
    w: 580,
    h: 220,
    kind: 'stone',
    collapseTimer: -1,
    fallen: false,
  });

  const targetGoldCoins = coins.filter((c) => c.kind === 'gold').length;

  return {
    level,
    tier,
    weather,
    length: goalX,
    baseSpeed,
    platforms,
    hazards,
    coins,
    goalX,
    goalY: groundY,
    groundY,
    targetGoldCoins,
  };
}
