export type GamePhase =
  | 'title'
  | 'round_intro'
  | 'playing'
  | 'round_end'
  | 'paused'
  | 'match_victory'
  | 'match_defeat'
  | 'tournament_victory';

export type GameModeId = 'boxing' | 'sword' | 'mma' | 'kickboxing' | 'underground';

export type FighterId =
  | 'kaze'
  | 'akira'
  | 'gorin'
  | 'raiden'
  | 'viktor'
  | 'sora'
  | 'dante'
  | 'kenji'
  | 'marcus'
  | 'ryuji';

export type ActionState =
  | 'idle'
  | 'walk_fwd'
  | 'walk_back'
  | 'sidestep_l'
  | 'sidestep_r'
  | 'jump'
  | 'dash'
  | 'block'
  | 'parry_success'
  | 'light_1'
  | 'light_2'
  | 'light_3'
  | 'heavy'
  | 'special'
  | 'hitstun'
  | 'blockstun'
  | 'stagger'
  | 'knockdown'
  | 'getup'
  | 'ko'
  | 'victory';

export type MoveId = 'light_1' | 'light_2' | 'light_3' | 'heavy' | 'special';

export interface FightModeSpec {
  id: GameModeId;
  name: string;
  subtitle: string;
  description: string;
  badge: string;
  useWeapon: boolean;
  rangeMult: number;
  speedMult: number;
  damageMult: number;
  arcColor: number;
  accentHex: string;
}

export const FIGHT_MODE_ORDER: GameModeId[] = [
  'boxing',
  'sword',
  'mma',
  'kickboxing',
  'underground',
];

export const FIGHT_MODES: Record<GameModeId, FightModeSpec> = {
  boxing: {
    id: 'boxing',
    name: 'Street Boxing',
    subtitle: 'Pure Fists · Jabs, Hooks & Uppercuts',
    description: 'High-speed hand-to-hand exchanges focused on crisp head movement and counter punching.',
    badge: 'FISTS',
    useWeapon: false,
    rangeMult: 0.94,
    speedMult: 1.12,
    damageMult: 0.96,
    arcColor: 0xffe4ad,
    accentHex: '#e6b85a',
  },
  sword: {
    id: 'sword',
    name: 'Sword Fighting',
    subtitle: 'Katana & Blade Duel',
    description: 'Metallic steel blades with extended reach, razor slash trails, and bright clash sparks.',
    badge: 'BLADES',
    useWeapon: true,
    rangeMult: 1.24,
    speedMult: 1.02,
    damageMult: 1.18,
    arcColor: 0xcbe8ff,
    accentHex: '#8bc8f5',
  },
  mma: {
    id: 'mma',
    name: 'MMA / Cage Brawl',
    subtitle: 'Punches, Kicks & Takedown Slams',
    description: 'Balanced close-quarters punishment blending heavy strikes, knees, and slamming knockdowns.',
    badge: 'MIXED',
    useWeapon: false,
    rangeMult: 1.0,
    speedMult: 1.0,
    damageMult: 1.08,
    arcColor: 0xffa65c,
    accentHex: '#e87c4a',
  },
  kickboxing: {
    id: 'kickboxing',
    name: 'Kickboxing & Muay Thai',
    subtitle: 'High Kicks, Elbows & Fast Combos',
    description: 'Relentless tempo with sweeping leg kicks, sharp elbow counters, and rapid spirit gain.',
    badge: 'STRIKER',
    useWeapon: false,
    rangeMult: 1.08,
    speedMult: 1.16,
    damageMult: 1.02,
    arcColor: 0xffcf6a,
    accentHex: '#f0b848',
  },
  underground: {
    id: 'underground',
    name: 'Underground No-Rules Club',
    subtitle: 'Weapons & Martial Arts Unrestricted',
    description: 'Anything goes inside the pit. Armed blades, brutal strikes, and lethal special finishers.',
    badge: 'NO RULES',
    useWeapon: true,
    rangeMult: 1.2,
    speedMult: 1.08,
    damageMult: 1.22,
    arcColor: 0xff6e54,
    accentHex: '#e25343',
  },
};

export interface MoveSpec {
  id: MoveId;
  duration: number;
  windupEnd: number;
  activeEnd: number;
  damage: number;
  chipDamage: number;
  range: number;
  arcCos: number;
  hitstun: number;
  blockstun: number;
  knockback: number;
  launches?: boolean;
  hitstop: number;
  shake: number;
  lungeSpeed: number;
  energyGain: number;
  energyCost: number;
  height: 'mid' | 'high' | 'low';
  arcColor: number;
  arcTilt: number;
  isRightSide: boolean;
}

export interface FighterProfile {
  id: FighterId;
  name: string;
  title: string;
  archetype: string;
  unlockCost: number;
  portraitUrl: string;
  maxHp: number;
  walkSpeed: number;
  backSpeed: number;
  sidestepSpeed: number;
  dashSpeed: number;
  jumpVel: number;
  bodyScale: number;
  bulk: number;
  primaryColor: number;
  secondaryColor: number;
  trimColor: number;
  skinColor: number;
  hairColor: number;
  accentHex: string;
  energyColor: number;
  damageMult: number;
  defenseMult: number;
  speedMult: number;
  headStyle:
    | 'headband'
    | 'kabuto'
    | 'monk'
    | 'oni'
    | 'buzz'
    | 'ponytail'
    | 'slick'
    | 'ronin'
    | 'fade'
    | 'champion';
  shoulderStyle: 'angular' | 'domed' | 'sleek';
  specialName: string;
  statPower: number;
  statSpeed: number;
  statHealth: number;
  statGuard: number;
}

export const FIGHTER_PROFILES: Record<FighterId, FighterProfile> = {
  kaze: {
    id: 'kaze',
    name: 'Kaze',
    title: 'Crimson Wind',
    archetype: 'Balanced Striker',
    unlockCost: 0,
    portraitUrl: '/src/assets/images/fighter_kaze_1797863174335.jpg',
    maxHp: 1000,
    walkSpeed: 4.7,
    backSpeed: 3.6,
    sidestepSpeed: 4.8,
    dashSpeed: 12.0,
    jumpVel: 8.6,
    bodyScale: 1.0,
    bulk: 1.0,
    primaryColor: 0x942428,
    secondaryColor: 0x1e1b22,
    trimColor: 0xe6b85a,
    skinColor: 0xd2a984,
    hairColor: 0x1b1615,
    accentHex: '#d45147',
    energyColor: 0xff8f40,
    damageMult: 1.0,
    defenseMult: 1.0,
    speedMult: 1.0,
    headStyle: 'headband',
    shoulderStyle: 'angular',
    specialName: 'Rising Dragon',
    statPower: 3,
    statSpeed: 4,
    statHealth: 3,
    statGuard: 3,
  },
  akira: {
    id: 'akira',
    name: 'Akira',
    title: 'Sunlit Shogun',
    archetype: 'Counter Master',
    unlockCost: 300,
    portraitUrl: '/src/assets/images/fighter_akira_1797863174221.jpg',
    maxHp: 1060,
    walkSpeed: 4.5,
    backSpeed: 3.5,
    sidestepSpeed: 4.5,
    dashSpeed: 11.6,
    jumpVel: 8.3,
    bodyScale: 1.03,
    bulk: 1.08,
    primaryColor: 0x6e4e20,
    secondaryColor: 0x18161d,
    trimColor: 0xf6cb63,
    skinColor: 0xd4ae8c,
    hairColor: 0x181414,
    accentHex: '#e6b850',
    energyColor: 0xffd564,
    damageMult: 1.08,
    defenseMult: 0.95,
    speedMult: 1.02,
    headStyle: 'kabuto',
    shoulderStyle: 'angular',
    specialName: 'Golden Fang',
    statPower: 4,
    statSpeed: 3,
    statHealth: 3,
    statGuard: 4,
  },
  gorin: {
    id: 'gorin',
    name: 'Gorin',
    title: 'Iron Bell Monk',
    archetype: 'Heavy Bruiser',
    unlockCost: 500,
    portraitUrl: '/src/assets/images/fighter_gorin_1797863173634.jpg',
    maxHp: 1180,
    walkSpeed: 4.0,
    backSpeed: 3.1,
    sidestepSpeed: 4.0,
    dashSpeed: 10.6,
    jumpVel: 7.9,
    bodyScale: 1.09,
    bulk: 1.24,
    primaryColor: 0x263a57,
    secondaryColor: 0x191820,
    trimColor: 0xdcb056,
    skinColor: 0xcba17f,
    hairColor: 0x2a211b,
    accentHex: '#5d93d4',
    energyColor: 0x70b8ff,
    damageMult: 1.15,
    defenseMult: 0.9,
    speedMult: 0.94,
    headStyle: 'monk',
    shoulderStyle: 'domed',
    specialName: 'Thunder Bell',
    statPower: 4,
    statSpeed: 2,
    statHealth: 4,
    statGuard: 5,
  },
  raiden: {
    id: 'raiden',
    name: 'Raiden',
    title: 'Storm Striker',
    archetype: 'Tempest Fighter',
    unlockCost: 750,
    portraitUrl: '/src/assets/images/fighter_raiden_1797863174372.jpg',
    maxHp: 1100,
    walkSpeed: 5.0,
    backSpeed: 3.8,
    sidestepSpeed: 5.1,
    dashSpeed: 12.6,
    jumpVel: 8.8,
    bodyScale: 1.05,
    bulk: 1.12,
    primaryColor: 0x3b2a52,
    secondaryColor: 0x15121b,
    trimColor: 0xf4c45c,
    skinColor: 0xc49c82,
    hairColor: 0x161419,
    accentHex: '#a77ce8',
    energyColor: 0xb985ff,
    damageMult: 1.16,
    defenseMult: 0.92,
    speedMult: 1.08,
    headStyle: 'oni',
    shoulderStyle: 'domed',
    specialName: 'Stormbreaker',
    statPower: 4,
    statSpeed: 4,
    statHealth: 3,
    statGuard: 4,
  },
  viktor: {
    id: 'viktor',
    name: 'Viktor',
    title: 'Iron Hammer',
    archetype: 'Street Heavyweight',
    unlockCost: 1000,
    portraitUrl: '/src/assets/images/fighter_viktor_1797863174980.jpg',
    maxHp: 1220,
    walkSpeed: 4.3,
    backSpeed: 3.3,
    sidestepSpeed: 4.3,
    dashSpeed: 11.2,
    jumpVel: 8.1,
    bodyScale: 1.08,
    bulk: 1.22,
    primaryColor: 0x3e4247,
    secondaryColor: 0x1b1d20,
    trimColor: 0xc9a058,
    skinColor: 0xd9b394,
    hairColor: 0x4b3b2e,
    accentHex: '#9ba3ad',
    energyColor: 0xffb366,
    damageMult: 1.2,
    defenseMult: 0.89,
    speedMult: 0.96,
    headStyle: 'buzz',
    shoulderStyle: 'domed',
    specialName: 'Sledgehammer Hook',
    statPower: 5,
    statSpeed: 3,
    statHealth: 4,
    statGuard: 4,
  },
  sora: {
    id: 'sora',
    name: 'Sora',
    title: 'Jade Viper',
    archetype: 'Muay Thai Prodigy',
    unlockCost: 1250,
    portraitUrl: '/src/assets/images/fighter_sora_1797863193050.jpg',
    maxHp: 1020,
    walkSpeed: 5.3,
    backSpeed: 4.1,
    sidestepSpeed: 5.4,
    dashSpeed: 13.4,
    jumpVel: 9.2,
    bodyScale: 0.96,
    bulk: 0.9,
    primaryColor: 0x1c5459,
    secondaryColor: 0x141d20,
    trimColor: 0xebbf5b,
    skinColor: 0xd9b390,
    hairColor: 0x171414,
    accentHex: '#43b3ad',
    energyColor: 0x62f0e2,
    damageMult: 1.12,
    defenseMult: 0.96,
    speedMult: 1.18,
    headStyle: 'ponytail',
    shoulderStyle: 'sleek',
    specialName: 'Viper Cyclone',
    statPower: 4,
    statSpeed: 5,
    statHealth: 3,
    statGuard: 3,
  },
  dante: {
    id: 'dante',
    name: 'Dante',
    title: 'Velvet Knuckle',
    archetype: 'Bare-Knuckle Ace',
    unlockCost: 1500,
    portraitUrl: '/src/assets/images/fighter_dante_1797863195549.jpg',
    maxHp: 1120,
    walkSpeed: 4.9,
    backSpeed: 3.7,
    sidestepSpeed: 5.0,
    dashSpeed: 12.6,
    jumpVel: 8.7,
    bodyScale: 1.03,
    bulk: 1.06,
    primaryColor: 0x631e2c,
    secondaryColor: 0x181418,
    trimColor: 0xe8bc64,
    skinColor: 0xc99c7b,
    hairColor: 0x1d1614,
    accentHex: '#c94c62',
    energyColor: 0xff6e7f,
    damageMult: 1.22,
    defenseMult: 0.9,
    speedMult: 1.09,
    headStyle: 'slick',
    shoulderStyle: 'sleek',
    specialName: 'Crimson Blitz',
    statPower: 4,
    statSpeed: 4,
    statHealth: 4,
    statGuard: 4,
  },
  kenji: {
    id: 'kenji',
    name: 'Kenji',
    title: 'Steel Ronin',
    archetype: 'Katana Duelist',
    unlockCost: 2000,
    portraitUrl: '/src/assets/images/fighter_kenji_1797863195166.jpg',
    maxHp: 1160,
    walkSpeed: 5.1,
    backSpeed: 3.9,
    sidestepSpeed: 5.2,
    dashSpeed: 12.9,
    jumpVel: 8.8,
    bodyScale: 1.04,
    bulk: 1.05,
    primaryColor: 0x2e3942,
    secondaryColor: 0x14171c,
    trimColor: 0xd0d8e0,
    skinColor: 0xd4aa87,
    hairColor: 0x141316,
    accentHex: '#8ab1cf',
    energyColor: 0xaee0ff,
    damageMult: 1.28,
    defenseMult: 0.88,
    speedMult: 1.14,
    headStyle: 'ronin',
    shoulderStyle: 'angular',
    specialName: 'Silent Draw',
    statPower: 5,
    statSpeed: 5,
    statHealth: 4,
    statGuard: 4,
  },
  marcus: {
    id: 'marcus',
    name: 'Marcus',
    title: 'Gold Titan',
    archetype: 'Knockout Champion',
    unlockCost: 2500,
    portraitUrl: '/src/assets/images/fighter_marcus_1797863195125.jpg',
    maxHp: 1300,
    walkSpeed: 4.7,
    backSpeed: 3.6,
    sidestepSpeed: 4.7,
    dashSpeed: 12.2,
    jumpVel: 8.5,
    bodyScale: 1.1,
    bulk: 1.26,
    primaryColor: 0x3b3d28,
    secondaryColor: 0x161614,
    trimColor: 0xf2c65a,
    skinColor: 0x6f4a33,
    hairColor: 0x13100e,
    accentHex: '#d9b54e',
    energyColor: 0xffd15c,
    damageMult: 1.32,
    defenseMult: 0.84,
    speedMult: 1.05,
    headStyle: 'fade',
    shoulderStyle: 'domed',
    specialName: 'Titan Cross',
    statPower: 5,
    statSpeed: 4,
    statHealth: 5,
    statGuard: 5,
  },
  ryuji: {
    id: 'ryuji',
    name: 'Ryuji',
    title: 'Grand Champion',
    archetype: 'Undefeated Legend',
    unlockCost: 3000,
    portraitUrl: '/src/assets/images/fighter_ryuji_1797863197396.jpg',
    maxHp: 1380,
    walkSpeed: 5.3,
    backSpeed: 4.1,
    sidestepSpeed: 5.3,
    dashSpeed: 13.4,
    jumpVel: 9.0,
    bodyScale: 1.07,
    bulk: 1.15,
    primaryColor: 0x171419,
    secondaryColor: 0x0e0c10,
    trimColor: 0xffcf5a,
    skinColor: 0xd1a782,
    hairColor: 0x262426,
    accentHex: '#f7c852',
    energyColor: 0xffd86b,
    damageMult: 1.38,
    defenseMult: 0.82,
    speedMult: 1.16,
    headStyle: 'champion',
    shoulderStyle: 'angular',
    specialName: 'Imperial Dragon',
    statPower: 5,
    statSpeed: 5,
    statHealth: 5,
    statGuard: 5,
  },
};

export const FIGHTER_ORDER: FighterId[] = [
  'kaze',
  'akira',
  'gorin',
  'raiden',
  'viktor',
  'sora',
  'dante',
  'kenji',
  'marcus',
  'ryuji',
];

export const MOVE_SPECS: Record<MoveId, MoveSpec> = {
  light_1: {
    id: 'light_1',
    duration: 0.28,
    windupEnd: 0.08,
    activeEnd: 0.16,
    damage: 58,
    chipDamage: 6,
    range: 2.38,
    arcCos: 0.35,
    hitstun: 0.28,
    blockstun: 0.16,
    knockback: 2.3,
    hitstop: 0.036,
    shake: 0.18,
    lungeSpeed: 3.1,
    energyGain: 12,
    energyCost: 0,
    height: 'high',
    arcColor: 0xffe8bf,
    arcTilt: 0.2,
    isRightSide: false,
  },
  light_2: {
    id: 'light_2',
    duration: 0.32,
    windupEnd: 0.09,
    activeEnd: 0.18,
    damage: 76,
    chipDamage: 8,
    range: 2.5,
    arcCos: 0.32,
    hitstun: 0.34,
    blockstun: 0.2,
    knockback: 3.2,
    hitstop: 0.044,
    shake: 0.26,
    lungeSpeed: 4.0,
    energyGain: 14,
    energyCost: 0,
    height: 'mid',
    arcColor: 0xffd28c,
    arcTilt: -0.25,
    isRightSide: true,
  },
  light_3: {
    id: 'light_3',
    duration: 0.42,
    windupEnd: 0.125,
    activeEnd: 0.23,
    damage: 102,
    chipDamage: 12,
    range: 2.78,
    arcCos: 0.22,
    hitstun: 0.46,
    blockstun: 0.24,
    knockback: 6.0,
    hitstop: 0.056,
    shake: 0.42,
    lungeSpeed: 4.7,
    energyGain: 18,
    energyCost: 0,
    height: 'mid',
    arcColor: 0xffa44f,
    arcTilt: 0.35,
    isRightSide: true,
  },
  heavy: {
    id: 'heavy',
    duration: 0.64,
    windupEnd: 0.25,
    activeEnd: 0.38,
    damage: 172,
    chipDamage: 24,
    range: 3.0,
    arcCos: 0.12,
    hitstun: 0.58,
    blockstun: 0.3,
    knockback: 7.6,
    launches: false,
    hitstop: 0.058,
    shake: 0.68,
    lungeSpeed: 5.5,
    energyGain: 24,
    energyCost: 0,
    height: 'high',
    arcColor: 0xff7748,
    arcTilt: -0.42,
    isRightSide: true,
  },
  special: {
    id: 'special',
    duration: 0.72,
    windupEnd: 0.2,
    activeEnd: 0.42,
    damage: 248,
    chipDamage: 42,
    range: 3.22,
    arcCos: 0.05,
    hitstun: 0.74,
    blockstun: 0.34,
    knockback: 10.2,
    launches: true,
    hitstop: 0.088,
    shake: 0.96,
    lungeSpeed: 9.0,
    energyGain: 0,
    energyCost: 50,
    height: 'mid',
    arcColor: 0xffcc5e,
    arcTilt: 1.05,
    isRightSide: true,
  },
};

export interface CalloutEvent {
  id: number;
  text: string;
  subtext?: string;
  tone: 'gold' | 'crimson' | 'jade' | 'white';
  size: 'hero' | 'quick';
}

export interface DamagePopup {
  id: number;
  amount: number;
  label?: string;
  xPct: number;
  yPct: number;
  tone: 'light' | 'heavy' | 'special' | 'parry' | 'block';
  isEnemyHit: boolean;
}

export interface MatchStats {
  damageDealt: number;
  maxCombo: number;
  parries: number;
  hitsLanded: number;
  roundsWon: number;
  roundsLost: number;
  coinsEarned: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  modeId: GameModeId;
  modeName: string;
  useWeapon: boolean;
  roundNumber: number;
  boutNumber: number;
  totalBouts: number;
  timer: number;
  playerId: FighterId;
  enemyId: FighterId;
  enemyDisplayName: string;
  enemyDisplayTitle: string;
  playerHp: number;
  playerMaxHp: number;
  playerTrailHp: number;
  playerEnergy: number;
  playerRounds: number;
  playerCombo: number;
  enemyHp: number;
  enemyMaxHp: number;
  enemyTrailHp: number;
  enemyEnergy: number;
  enemyRounds: number;
  enemyCombo: number;
  muted: boolean;
  lastWinner: 'player' | 'enemy' | 'draw' | null;
  perfectRound: boolean;
  callout: CalloutEvent | null;
  popups: DamagePopup[];
  stats: MatchStats;
  coins: number;
  unlockedFighters: FighterId[];
  bestStreak: number;
  currentStreak: number;
  bestCombo: number;
}

export interface SaveData {
  coins: number;
  unlockedFighters: FighterId[];
  equippedFighter: FighterId;
  bestStreak: number;
  bestCombo: number;
  totalWins: number;
  muted: boolean;
}

export type ControlId = 'move' | 'jump' | 'dash' | 'light' | 'heavy' | 'parry' | 'special';

export interface ControlPosition {
  x: number; // percentage of viewport width (center)
  y: number; // percentage of viewport height (center)
}

export interface ControlLayout {
  positions: Record<ControlId, ControlPosition>;
  scale: number; // 0.7 - 1.45
  opacity: number; // 0.3 - 1.0
}

export const DEFAULT_CONTROL_LAYOUT: ControlLayout = {
  positions: {
    move: { x: 11, y: 74 },
    jump: { x: 26, y: 69 },
    dash: { x: 26, y: 86 },
    light: { x: 76, y: 69 },
    heavy: { x: 90, y: 69 },
    parry: { x: 76, y: 86 },
    special: { x: 90, y: 86 },
  },
  scale: 1.0,
  opacity: 0.84,
};

export const ARENA_RADIUS = 7.9;
export const FIGHTER_MIN_SEP = 1.08;
export const MAX_ROUNDS_TO_WIN = 2;
export const ROUND_TIME = 99;
export const PARRY_WINDOW = 0.22;
export const GRAVITY = 24;
export const TOTAL_BOUTS = 3;
export const MATCH_WIN_COINS = 250;
