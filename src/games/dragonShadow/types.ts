import roninPortrait from '../../assets/images/ds_char_ronin_1798557841082.jpg';
import monkPortrait from '../../assets/images/ds_char_monk_1798557840064.jpg';
import cyberPortrait from '../../assets/images/ds_char_cyber_1798557840751.jpg';
import hunterPortrait from '../../assets/images/ds_char_hunter_1798557842092.jpg';

export type DragonCharacterId = 'ronin' | 'monk' | 'cyber' | 'hunter';

export type DifficultyTier = 'Hard' | 'Nightmare' | 'Impossible' | 'God-Mode';

export type WeatherMode = 'mist' | 'rain' | 'blizzard';

export type RealmMode = 'golden' | 'shadow';

export interface DragonCharacterProfile {
  id: DragonCharacterId;
  name: string;
  role: string;
  abilityTitle: string;
  abilityDesc: string;
  portrait: string;
  primaryColor: string;
  secondaryColor: string;
  capeColor: string;
  glowColor: string;
  accentText: string;
  jumpBoost: number;
  speedMult: number;
  hasShieldPulse: boolean;
  hasFastDash: boolean;
}

export const DRAGON_CHARACTER_ORDER: DragonCharacterId[] = ['ronin', 'monk', 'cyber', 'hunter'];

export const DRAGON_CHARACTERS: Record<DragonCharacterId, DragonCharacterProfile> = {
  ronin: {
    id: 'ronin',
    name: 'Shadow Ronin',
    role: 'Obsidian Blade Warrior',
    abilityTitle: 'Agile Double-Jump',
    abilityDesc: 'Crisp twin-leap recovery with flowing crimson silk scarf physics.',
    portrait: roninPortrait,
    primaryColor: '#171923',
    secondaryColor: '#374151',
    capeColor: '#dc2626',
    glowColor: '#ef4444',
    accentText: 'text-rose-300',
    jumpBoost: 1.02,
    speedMult: 1.0,
    hasShieldPulse: false,
    hasFastDash: false,
  },
  monk: {
    id: 'monk',
    name: 'Golden Shaolin Monk',
    role: 'Temple Martial Master',
    abilityTitle: 'High Leap & Golden Aura',
    abilityDesc: 'Elevated soaring jump arc wrapped in a protective golden aura.',
    portrait: monkPortrait,
    primaryColor: '#b45309',
    secondaryColor: '#f59e0b',
    capeColor: '#facc15',
    glowColor: '#fbbf24',
    accentText: 'text-amber-300',
    jumpBoost: 1.15,
    speedMult: 0.98,
    hasShieldPulse: false,
    hasFastDash: false,
  },
  cyber: {
    id: 'cyber',
    name: 'Cyber-Dragon Warrior',
    role: 'Dark-Titanium Vanguard',
    abilityTitle: 'Energy Shield Pulse',
    abilityDesc: 'Absorbs one lethal trap hit per level with a glowing cyan shield.',
    portrait: cyberPortrait,
    primaryColor: '#1e293b',
    secondaryColor: '#475569',
    capeColor: '#06b6d4',
    glowColor: '#22d3ee',
    accentText: 'text-cyan-300',
    jumpBoost: 1.0,
    speedMult: 1.02,
    hasShieldPulse: true,
    hasFastDash: false,
  },
  hunter: {
    id: 'hunter',
    name: 'Himalayan Spirit Hunter',
    role: 'Alpine Shadow Tracker',
    abilityTitle: 'Fast Shadow Dash',
    abilityDesc: 'Longer Shadow Shift stride and nimble horizontal speed across chasms.',
    portrait: hunterPortrait,
    primaryColor: '#292524',
    secondaryColor: '#57534e',
    capeColor: '#a8a29e',
    glowColor: '#38bdf8',
    accentText: 'text-sky-300',
    jumpBoost: 1.04,
    speedMult: 1.09,
    hasShieldPulse: false,
    hasFastDash: true,
  },
};

export interface DragonShadowSave {
  version: 1;
  unlockedLevel: number; // 1..100 (NEVER decreases)
  completedLevels: number[]; // sorted unique 1..100 (union-only, NEVER shrinks)
  goldCoins: number; // Gold Yuan Coins (NEVER decreases)
  cursedCoins: number; // Cursed Fire Dragon Coins (NEVER decreases)
  highScore: number; // All-time high score (NEVER decreases)
  selectedCharacter: DragonCharacterId;
  bestLevelCoins: Record<string, number>;
  updatedAt: string;
}

export interface DragonHudSnapshot {
  phase: 'lobby' | 'playing' | 'paused' | 'victory' | 'gameover';
  level: number;
  tier: DifficultyTier;
  weather: WeatherMode;
  realm: RealmMode;
  progress: number; // 0..1
  runGoldCoins: number;
  runCursedCoins: number;
  runScore: number;
  targetGoldCoins: number;
  shieldReady: boolean;
  shiftCooldownRatio: number; // 0 ready .. 1 cooling
  slowMoActive: boolean;
  characterId: DragonCharacterId;
  deathReason: string;
  nearMissCount: number;
}

export function getLevelTier(level: number): DifficultyTier {
  if (level <= 25) return 'Hard';
  if (level <= 50) return 'Nightmare';
  if (level <= 75) return 'Impossible';
  return 'God-Mode';
}

export function getLevelWeather(level: number): WeatherMode {
  if (level <= 33) return 'mist';
  if (level <= 66) return 'rain';
  return 'blizzard';
}

export function getTierColorClasses(tier: DifficultyTier): string {
  switch (tier) {
    case 'Hard':
      return 'text-amber-300 border-amber-400/40 bg-amber-500/12';
    case 'Nightmare':
      return 'text-orange-300 border-orange-400/45 bg-orange-500/14';
    case 'Impossible':
      return 'text-rose-300 border-rose-400/50 bg-rose-500/16';
    case 'God-Mode':
      return 'text-violet-200 border-violet-400/55 bg-violet-500/20';
  }
}
