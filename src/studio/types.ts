export type CreationMode = 'game' | 'website' | 'app' | 'animation' | 'presentation';
export type GameDimension = '2d' | '3d';

export interface ModeMeta {
  id: CreationMode;
  label: string;
  navLabel: string;
  shortDesc: string;
  placeholder: string;
  accentHex: string;
  accentTextClass: string;
  activeTabClass: string;
  samplePrompts: string[];
  starterTitle: string;
}

export interface StudioProject {
  id: string;
  mode: CreationMode;
  gameDimension?: GameDimension;
  title: string;
  prompt: string;
  html: string;
  updatedAt: string;
  isStarter?: boolean;
}

export interface RemixChip {
  id: string;
  label: string;
  instruction: string;
}

export const MODE_METADATA: Record<CreationMode, ModeMeta> = {
  game: {
    id: 'game',
    label: 'Create Game',
    navLabel: 'Create Game',
    shortDesc: 'Unique AI-generated 2D Canvas and 3D Three.js games with sound and mobile touch controls.',
    placeholder:
      'Describe any game... e.g., "Highway Car Racing with nitro boost", "Samurai Sword Fighting duel", "Cricket batting stadium", "Boxing ring championship", or "3D neon maze escape".',
    accentHex: '#22d3ee',
    accentTextClass: 'text-cyan-300',
    activeTabClass: 'bg-cyan-400/15 text-cyan-200 border-cyan-400/40',
    starterTitle: 'Ready to Generate Your Game',
    samplePrompts: [
      'High-speed highway Car Racing game with traffic, turbo boost, road curves, and engine sound',
      'Cricket batting challenge with stadium crowd, bowler pace variations, timing meter, and sixes',
      'Samurai Sword Fighting arena duel with attack, block, parry combos, health bars, and sparks',
      'Retro-modern Space Shooter with enemy waves, lasers, shields, boss battles, and power-ups',
      'Neon Maze escape game with chasing drones, glowing walls, collectible keys, and exit portal',
      'Championship Boxing match with jab, hook, dodge, stamina bar, and smart opponent AI',
    ],
  },
  website: {
    id: 'website',
    label: 'Create Website',
    navLabel: 'Create Website',
    shortDesc: 'Modern responsive HTML5 & Tailwind CSS websites generated live in seconds.',
    placeholder:
      'Describe any website... e.g., "A modern coffee shop landing page with menu, story, and reservation form", "Personal developer portfolio", or "SaaS startup homepage".',
    accentHex: '#2563eb',
    accentTextClass: 'text-blue-600',
    activeTabClass: 'bg-blue-500/15 text-blue-700 border-blue-400/40',
    starterTitle: 'Untitled Website',
    samplePrompts: [
      'A sleek modern architecture studio portfolio website with project grid and contact form',
      'A vibrant specialty coffee shop website with menu cards, story, and table booking',
      'A futuristic AI SaaS landing page with pricing table, FAQ accordion, and hero metrics',
    ],
  },
  app: {
    id: 'app',
    label: 'Create App',
    navLabel: 'Create App',
    shortDesc: 'Functional web apps, calculators, planners, and interactive dashboards.',
    placeholder:
      'Describe your app... e.g., "A personal budget and savings goal planner with monthly breakdown chart, categories, and instant totals."',
    accentHex: '#a78bfa',
    accentTextClass: 'text-violet-300',
    activeTabClass: 'bg-violet-400/15 text-violet-200 border-violet-400/40',
    starterTitle: 'FocusLedger — Studio Sprint & Budget Planner',
    samplePrompts: [
      'A compound interest and SIP investment calculator with interactive SVG growth chart',
      'A daily habit tracker with streak calendar, progress rings, and local storage',
      'A responsive Pomodoro focus timer with task queue and soft Web Audio chimes',
    ],
  },
  animation: {
    id: 'animation',
    label: 'Create Animation',
    navLabel: 'Create Animation',
    shortDesc: 'Interactive Canvas and SVG motion graphics, particle art, and visual scenes.',
    placeholder:
      'Describe your scene... e.g., "An interactive bioluminescent aurora wave with floating particles that react to mouse ripples and color palettes."',
    accentHex: '#fbbf24',
    accentTextClass: 'text-amber-300',
    activeTabClass: 'bg-amber-400/15 text-amber-200 border-amber-400/40',
    starterTitle: 'Harmonic Orbital Matrix',
    samplePrompts: [
      'An interactive galaxy vortex with gravitational cursor attraction and speed controls',
      'Geometric sacred lotus mandala with pulsing harmonic rings and palette presets',
      'Reactive audio-style spectrum waves flowing across a nocturnal glass horizon',
    ],
  },
  presentation: {
    id: 'presentation',
    label: 'Create Presentation',
    navLabel: 'Create Presentation',
    shortDesc: 'Multi-slide interactive pitch decks with keyboard and touch navigation.',
    placeholder:
      'Describe your deck... e.g., "A 7-slide investor pitch deck for a clean-energy smart grid startup with market metrics, roadmap, and ask."',
    accentHex: '#38bdf8',
    accentTextClass: 'text-sky-300',
    activeTabClass: 'bg-sky-400/15 text-sky-200 border-sky-400/40',
    starterTitle: 'Solstice AI — Series A Launch Deck',
    samplePrompts: [
      'A 6-slide launch deck for a next-gen creator mobile video editor',
      'A 7-slide educational presentation explaining quantum computing simply',
      'A modern product roadmap deck for a distributed developer cloud platform',
    ],
  },
};

export const REMIX_CHIPS: RemixChip[] = [
  {
    id: 'upgrade-visuals',
    label: 'Upgrade Visuals',
    instruction:
      'Significantly elevate visual craft: add richer lighting, layered depth, sharper typography, polished spacing, subtle glass surfaces, smoother transitions, and refined motion.',
  },
  {
    id: 'neon-theme',
    label: 'Add Neon Theme',
    instruction:
      'Restyle the entire creation with an ultra-crisp futuristic obsidian & electric neon theme featuring cyan (#22d3ee), violet (#a78bfa), and gold (#fbbf24) luminous accents while preserving legibility.',
  },
  {
    id: 'mobile-friendly',
    label: 'Make Mobile Friendly',
    instruction:
      'Optimize layout, typography, hit targets (>=44px), viewport sizing, and controls so it looks and works effortlessly on 360px mobile screens as well as desktop.',
  },
  {
    id: 'sound-effects',
    label: 'Add Sound Effects',
    instruction:
      'Integrate tasteful procedural Web Audio API sound effects triggered on user interactions (clicks, actions, score events, slide changes) with an accessible Mute/Unmute toggle button.',
  },
];

export const FREE_DAILY_LIMIT = 10;
