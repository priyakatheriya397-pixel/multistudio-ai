import { PresentationSlide, SlideDecorativeType, SlideTextElement } from './presentationExport';

export interface SlideDesignPreset {
  id: string;
  name: string;
  category: 'Dark' | 'Light' | 'Gradient' | 'Nature' | 'Business' | 'Creative';
  keywords: string[];
  bgStyle: string;
  accentColor: string;
  textColor: string;
  pillBg: boolean;
  decorative: SlideDecorativeType;
  sampleLabel: string;
}

export const SLIDE_DESIGN_PRESETS: SlideDesignPreset[] = [
  {
    id: 'midnight-emerald',
    name: 'Midnight Emerald',
    category: 'Dark',
    keywords: ['dark', 'emerald', 'green', 'tech', 'modern', 'neon', 'ai'],
    bgStyle: 'radial-gradient(circle at 18% 20%, rgba(16,185,129,0.42), transparent 45%), radial-gradient(circle at 85% 80%, rgba(234,179,8,0.28), transparent 48%), linear-gradient(135deg, #040914 0%, #071923 55%, #040914 100%)',
    accentColor: '#10b981',
    textColor: '#ffffff',
    pillBg: false,
    decorative: 'orbs',
    sampleLabel: 'Dark · Emerald',
  },
  {
    id: 'deep-cosmos',
    name: 'Deep Space',
    category: 'Dark',
    keywords: ['space', 'galaxy', 'stars', 'cosmos', 'universe', 'night', 'science'],
    bgStyle: 'radial-gradient(circle at 75% 22%, rgba(99,102,241,0.42), transparent 42%), radial-gradient(circle at 20% 82%, rgba(14,165,233,0.34), transparent 48%), linear-gradient(160deg, #030612 0%, #0b1026 52%, #040711 100%)',
    accentColor: '#38bdf8',
    textColor: '#ffffff',
    pillBg: false,
    decorative: 'orbs',
    sampleLabel: 'Space · Stars',
  },
  {
    id: 'clean-executive',
    name: 'Clean Executive',
    category: 'Light',
    keywords: ['white', 'clean', 'minimal', 'business', 'corporate', 'pitch', 'office'],
    bgStyle: 'linear-gradient(135deg, #ffffff 0%, #f1f5f9 65%, #e2e8f0 100%)',
    accentColor: '#0f172a',
    textColor: '#0f172a',
    pillBg: false,
    decorative: 'corner-accent',
    sampleLabel: 'Light · Minimal',
  },
  {
    id: 'sunset-coral',
    name: 'Sunset Coral',
    category: 'Gradient',
    keywords: ['sunset', 'orange', 'pink', 'coral', 'warm', 'creative', 'vibrant'],
    bgStyle: 'linear-gradient(135deg, #f97316 0%, #ec4899 55%, #6366f1 100%)',
    accentColor: '#fde047',
    textColor: '#ffffff',
    pillBg: false,
    decorative: 'wave',
    sampleLabel: 'Warm · Vibrant',
  },
  {
    id: 'royal-indigo',
    name: 'Royal Indigo',
    category: 'Business',
    keywords: ['purple', 'indigo', 'blue', 'startup', 'pitch', 'saas', 'deck'],
    bgStyle: 'radial-gradient(circle at 80% 15%, rgba(167,139,250,0.45), transparent 42%), linear-gradient(135deg, #1e1b4b 0%, #312e81 55%, #0f172a 100%)',
    accentColor: '#a78bfa',
    textColor: '#ffffff',
    pillBg: false,
    decorative: 'grid',
    sampleLabel: 'Pitch · Indigo',
  },
  {
    id: 'forest-sage',
    name: 'Forest Sage',
    category: 'Nature',
    keywords: ['nature', 'green', 'forest', 'wildlife', 'eco', 'earth', 'climate', 'plant'],
    bgStyle: 'radial-gradient(circle at 22% 80%, rgba(163,230,53,0.28), transparent 45%), linear-gradient(135deg, #064e3b 0%, #047857 52%, #0f2922 100%)',
    accentColor: '#86efac',
    textColor: '#ffffff',
    pillBg: false,
    decorative: 'wave',
    sampleLabel: 'Nature · Eco',
  },
  {
    id: 'arctic-frost',
    name: 'Arctic Frost',
    category: 'Light',
    keywords: ['ice', 'blue', 'light', 'frost', 'medical', 'science', 'clean', 'sky'],
    bgStyle: 'radial-gradient(circle at 88% 12%, rgba(56,189,248,0.28), transparent 46%), linear-gradient(135deg, #f8fafc 0%, #e0f2fe 58%, #f1f5f9 100%)',
    accentColor: '#0284c7',
    textColor: '#0f172a',
    pillBg: false,
    decorative: 'frame',
    sampleLabel: 'Light · Sky',
  },
  {
    id: 'solar-gold',
    name: 'Solar Gold',
    category: 'Creative',
    keywords: ['gold', 'yellow', 'amber', 'luxury', 'award', 'sport', 'energy'],
    bgStyle: 'radial-gradient(circle at 75% 30%, rgba(251,191,36,0.42), transparent 44%), linear-gradient(135deg, #1c1917 0%, #292524 52%, #0c0a09 100%)',
    accentColor: '#fbbf24',
    textColor: '#ffffff',
    pillBg: false,
    decorative: 'stripes',
    sampleLabel: 'Luxury · Gold',
  },
  {
    id: 'ocean-depth',
    name: 'Ocean Depth',
    category: 'Nature',
    keywords: ['ocean', 'water', 'sea', 'blue', 'teal', 'aqua', 'marine', 'fish'],
    bgStyle: 'radial-gradient(circle at 30% 15%, rgba(34,211,238,0.38), transparent 45%), linear-gradient(155deg, #083344 0%, #0e7490 50%, #042f2e 100%)',
    accentColor: '#22d3ee',
    textColor: '#ffffff',
    pillBg: false,
    decorative: 'wave',
    sampleLabel: 'Ocean · Teal',
  },
  {
    id: 'warm-paper',
    name: 'Warm Paper',
    category: 'Light',
    keywords: ['paper', 'beige', 'school', 'history', 'literature', 'editorial', 'cream'],
    bgStyle: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 55%, #fde68a 100%)',
    accentColor: '#b45309',
    textColor: '#1c1917',
    pillBg: false,
    decorative: 'frame',
    sampleLabel: 'Classic · Cream',
  },
  {
    id: 'cyber-grid',
    name: 'Tech Blueprint',
    category: 'Business',
    keywords: ['blueprint', 'grid', 'engineering', 'coding', 'robot', 'tech', 'science'],
    bgStyle: 'radial-gradient(circle at 50% 0%, rgba(14,165,233,0.32), transparent 52%), linear-gradient(180deg, #082f49 0%, #0c4a6e 50%, #051929 100%)',
    accentColor: '#38bdf8',
    textColor: '#f8fafc',
    pillBg: false,
    decorative: 'grid',
    sampleLabel: 'Tech · Grid',
  },
  {
    id: 'rose-quartz',
    name: 'Rose Quartz',
    category: 'Creative',
    keywords: ['pink', 'rose', 'soft', 'fashion', 'art', 'design', 'pastel', 'beauty'],
    bgStyle: 'radial-gradient(circle at 80% 80%, rgba(244,63,94,0.22), transparent 46%), linear-gradient(135deg, #fff1f2 0%, #ffe4e6 52%, #fce7f3 100%)',
    accentColor: '#e11d48',
    textColor: '#4c0519',
    pillBg: false,
    decorative: 'corner-accent',
    sampleLabel: 'Soft · Rose',
  },
  {
    id: 'amber-ember',
    name: 'Amber Ember',
    category: 'Gradient',
    keywords: ['fire', 'red', 'energy', 'sports', 'action', 'bold', 'orange'],
    bgStyle: 'radial-gradient(circle at 20% 25%, rgba(245,158,11,0.45), transparent 42%), linear-gradient(135deg, #450a0a 0%, #991b1b 52%, #18181b 100%)',
    accentColor: '#f59e0b',
    textColor: '#ffffff',
    pillBg: false,
    decorative: 'stripes',
    sampleLabel: 'Bold · Ember',
  },
  {
    id: 'aurora-mint',
    name: 'Aurora Mint',
    category: 'Gradient',
    keywords: ['aurora', 'mint', 'cyan', 'emerald', 'pastel', 'startup', 'fresh'],
    bgStyle: 'linear-gradient(135deg, #059669 0%, #0ea5e9 55%, #8b5cf6 100%)',
    accentColor: '#a7f3d0',
    textColor: '#ffffff',
    pillBg: false,
    decorative: 'orbs',
    sampleLabel: 'Gradient · Fresh',
  },
  {
    id: 'minimal-charcoal',
    name: 'Minimal Charcoal',
    category: 'Dark',
    keywords: ['charcoal', 'grey', 'gray', 'minimal', 'studio', 'portfolio', 'photo'],
    bgStyle: 'linear-gradient(145deg, #18181b 0%, #27272a 55%, #09090b 100%)',
    accentColor: '#e4e4e7',
    textColor: '#fafafa',
    pillBg: false,
    decorative: 'frame',
    sampleLabel: 'Minimal · Slate',
  },
  {
    id: 'campus-chalk',
    name: 'Campus Chalkboard',
    category: 'Nature',
    keywords: ['school', 'education', 'class', 'teacher', 'project', 'math', 'chalk'],
    bgStyle: 'radial-gradient(circle at 50% 45%, rgba(34,197,94,0.16), transparent 60%), linear-gradient(135deg, #14281d 0%, #1c3829 55%, #0f1f17 100%)',
    accentColor: '#fde68a',
    textColor: '#f8fafc',
    pillBg: false,
    decorative: 'frame',
    sampleLabel: 'School · Study',
  },
];

export interface PresentationTemplate {
  id: string;
  title: string;
  category: string;
  emoji: string;
  description: string;
  keywords: string[];
  previewBg: string;
  accentColor: string;
  slidesCount: number;
  buildSlides: () => PresentationSlide[];
}

function makeText(
  id: string,
  text: string,
  xPct: number,
  yPct: number,
  opts: Partial<SlideTextElement>
): SlideTextElement {
  return {
    id: `${id}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    text,
    xPct,
    yPct,
    size: opts.size || 'lg',
    color: opts.color || '#ffffff',
    bold: opts.bold ?? true,
    align: opts.align || 'center',
    bgPill: opts.bgPill ?? false,
  };
}

function makeSlide(
  seed: string,
  preset: SlideDesignPreset,
  texts: SlideTextElement[]
): PresentationSlide {
  return {
    id: `tpl-${seed}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    imageUrl: '',
    imageAlt: '',
    bgStyle: preset.bgStyle,
    accentColor: preset.accentColor,
    decorative: preset.decorative,
    texts,
  };
}

function getPreset(id: string): SlideDesignPreset {
  return SLIDE_DESIGN_PRESETS.find((p) => p.id === id) || SLIDE_DESIGN_PRESETS[0];
}

export const PRESENTATION_TEMPLATES: PresentationTemplate[] = [
  {
    id: 'school-science-project',
    title: 'School Science Project',
    category: 'Education',
    emoji: '🔬',
    description: 'Complete 5-slide science fair deck: Title, Hypothesis, Method, Results & Conclusion.',
    keywords: ['school', 'science', 'project', 'fair', 'experiment', 'biology', 'chemistry', 'physics', 'student'],
    previewBg: getPreset('cyber-grid').bgStyle,
    accentColor: '#38bdf8',
    slidesCount: 5,
    buildSlides: () => {
      const p = getPreset('cyber-grid');
      const light = getPreset('arctic-frost');
      return [
        makeSlide('sci1', p, [
          makeText('t1', 'SCIENCE PROJECT', 50, 32, { size: 'sm', color: '#7dd3fc', bold: true }),
          makeText('t2', 'How Sunlight Powers Plant Growth', 50, 50, { size: 'xl', color: '#ffffff' }),
          makeText('t3', 'Presented by Student Name · Grade 10', 50, 72, { size: 'md', color: '#bae6fd', bold: false }),
        ]),
        makeSlide('sci2', light, [
          makeText('t1', '01 · QUESTION & HYPOTHESIS', 50, 26, { size: 'sm', color: '#0284c7' }),
          makeText('t2', 'Plants receiving 6+ hours of sunlight grow 2× faster than shaded plants.', 50, 52, { size: 'lg', color: '#0f172a' }),
          makeText('t3', 'Variables: Light duration vs. Stem height & leaf count', 50, 76, { size: 'sm', color: '#475569', bold: false }),
        ]),
        makeSlide('sci3', p, [
          makeText('t1', '02 · EXPERIMENT SETUP', 50, 24, { size: 'sm', color: '#7dd3fc' }),
          makeText('t2', '3 identical pots · Equal soil & water\nMeasured daily for 14 days', 50, 52, { size: 'lg', color: '#ffffff' }),
          makeText('t3', 'Group A: Full Sun  ·  Group B: Partial  ·  Group C: Shade', 50, 78, { size: 'sm', color: '#bae6fd', bold: false }),
        ]),
        makeSlide('sci4', light, [
          makeText('t1', '03 · OBSERVED RESULTS', 50, 24, { size: 'sm', color: '#0284c7' }),
          makeText('t2', 'Full Sun: 18 cm  |  Partial: 11 cm  |  Shade: 6 cm', 50, 50, { size: 'lg', color: '#0f172a' }),
          makeText('t3', 'Chlorophyll activity peaked under direct morning sunlight.', 50, 73, { size: 'md', color: '#334155', bold: false }),
        ]),
        makeSlide('sci5', getPreset('forest-sage'), [
          makeText('t1', '04 · CONCLUSION', 50, 28, { size: 'sm', color: '#86efac' }),
          makeText('t2', 'Hypothesis Confirmed!', 50, 48, { size: 'xl', color: '#ffffff' }),
          makeText('t3', 'Consistent sunlight drives stronger stems, greener leaves, and healthy photosynthesis.', 50, 70, { size: 'md', color: '#dcfce7', bold: false }),
        ]),
      ];
    },
  },
  {
    id: 'business-pitch-deck',
    title: 'Business Pitch Deck',
    category: 'Business',
    emoji: '💼',
    description: 'Investor-ready 5-slide pitch covering Vision, Problem, Solution, Traction & Ask.',
    keywords: ['business', 'pitch', 'investor', 'startup', 'company', 'growth', 'revenue', 'sales', 'corporate'],
    previewBg: getPreset('royal-indigo').bgStyle,
    accentColor: '#a78bfa',
    slidesCount: 5,
    buildSlides: () => {
      const dark = getPreset('royal-indigo');
      const light = getPreset('clean-executive');
      return [
        makeSlide('biz1', dark, [
          makeText('t1', 'INVESTOR DECK 2026', 50, 30, { size: 'sm', color: '#c4b5fd' }),
          makeText('t2', 'NextGen Solutions', 50, 50, { size: 'xl', color: '#ffffff' }),
          makeText('t3', 'Building smarter tools for modern teams worldwide.', 50, 70, { size: 'md', color: '#e0e7ff', bold: false }),
        ]),
        makeSlide('biz2', light, [
          makeText('t1', 'THE PROBLEM', 50, 26, { size: 'sm', color: '#4f46e5' }),
          makeText('t2', 'Teams lose 12+ hours every week switching between disconnected tools.', 50, 52, { size: 'lg', color: '#0f172a' }),
          makeText('t3', 'Manual handoffs slow delivery and frustrate customers.', 50, 76, { size: 'sm', color: '#475569', bold: false }),
        ]),
        makeSlide('biz3', dark, [
          makeText('t1', 'OUR SOLUTION', 50, 26, { size: 'sm', color: '#a78bfa' }),
          makeText('t2', 'One Unified Platform for Speed, Quality & Scale', 50, 50, { size: 'xl', color: '#ffffff' }),
          makeText('t3', 'Instant setup · Real-time collaboration · Built-in analytics', 50, 74, { size: 'sm', color: '#ddd6fe', bold: false }),
        ]),
        makeSlide('biz4', light, [
          makeText('t1', 'TRACTION & MARKET', 50, 25, { size: 'sm', color: '#059669' }),
          makeText('t2', '10K+ Active Users  ·  3.4× YoY Growth  ·  98% Retention', 50, 52, { size: 'lg', color: '#0f172a' }),
          makeText('t3', 'Rapid organic adoption across 18 countries.', 50, 74, { size: 'md', color: '#475569', bold: false }),
        ]),
        makeSlide('biz5', getPreset('midnight-emerald'), [
          makeText('t1', 'LET’S BUILD TOGETHER', 50, 30, { size: 'sm', color: '#6ee7b7' }),
          makeText('t2', 'Thank You & Q&A', 50, 50, { size: 'xl', color: '#ffffff' }),
          makeText('t3', 'hello@yourcompany.com  ·  www.yourcompany.com', 50, 72, { size: 'md', color: '#fef08a', bold: false }),
        ]),
      ];
    },
  },
  {
    id: 'space-exploration',
    title: 'Space Exploration',
    category: 'Science',
    emoji: '🚀',
    description: 'Journey through the cosmos across 5 cinematic dark-space slides.',
    keywords: ['space', 'mars', 'nasa', 'isro', 'astronomy', 'planets', 'stars', 'galaxy', 'rocket'],
    previewBg: getPreset('deep-cosmos').bgStyle,
    accentColor: '#38bdf8',
    slidesCount: 5,
    buildSlides: () => {
      const p = getPreset('deep-cosmos');
      return [
        makeSlide('sp1', p, [
          makeText('t1', 'COSMOS & DISCOVERY', 50, 28, { size: 'sm', color: '#7dd3fc' }),
          makeText('t2', 'Space Exploration', 50, 50, { size: 'xl', color: '#ffffff' }),
          makeText('t3', 'Humanity’s boldest voyage beyond the stars', 50, 70, { size: 'md', color: '#cbd5e1', bold: false }),
        ]),
        makeSlide('sp2', p, [
          makeText('t1', 'THE SOLAR SYSTEM', 50, 25, { size: 'sm', color: '#38bdf8' }),
          makeText('t2', '8 Planets Orbiting One Extraordinary Star', 50, 50, { size: 'lg', color: '#ffffff' }),
          makeText('t3', 'From scorching Mercury to icy Neptune and beyond.', 50, 74, { size: 'md', color: '#bae6fd', bold: false }),
        ]),
        makeSlide('sp3', getPreset('amber-ember'), [
          makeText('t1', 'DESTINATION: MARS', 50, 26, { size: 'sm', color: '#fde047' }),
          makeText('t2', 'Rovers, Helicopters & Future Habitats', 50, 50, { size: 'lg', color: '#ffffff' }),
          makeText('t3', 'Preparing for the first crewed footsteps on the Red Planet.', 50, 74, { size: 'sm', color: '#fecaca', bold: false }),
        ]),
        makeSlide('sp4', p, [
          makeText('t1', 'DEEP SPACE TELESCOPES', 50, 26, { size: 'sm', color: '#a5b4fc' }),
          makeText('t2', 'Seeing 13.5 Billion Years Back in Time', 50, 50, { size: 'lg', color: '#ffffff' }),
          makeText('t3', 'Capturing nebulae, exoplanets, and the birth of galaxies.', 50, 74, { size: 'sm', color: '#e0e7ff', bold: false }),
        ]),
        makeSlide('sp5', getPreset('midnight-emerald'), [
          makeText('t1', 'NEXT HORIZON', 50, 30, { size: 'sm', color: '#6ee7b7' }),
          makeText('t2', 'The Universe Awaits', 50, 50, { size: 'xl', color: '#ffffff' }),
          makeText('t3', 'Search "galaxy" or "Mars" in Photos to add real space imagery.', 50, 72, { size: 'sm', color: '#fef08a', bold: false }),
        ]),
      ];
    },
  },
  {
    id: 'wildlife-conservation',
    title: 'Wildlife & Nature',
    category: 'Nature',
    emoji: '🌿',
    description: 'Vibrant 5-slide nature deck for biology, wildlife & eco-awareness projects.',
    keywords: ['wildlife', 'nature', 'animals', 'forest', 'earth', 'conservation', 'ocean', 'eco', 'environment'],
    previewBg: getPreset('forest-sage').bgStyle,
    accentColor: '#86efac',
    slidesCount: 5,
    buildSlides: () => {
      const forest = getPreset('forest-sage');
      const ocean = getPreset('ocean-depth');
      return [
        makeSlide('wl1', forest, [
          makeText('t1', 'EARTH & BIODIVERSITY', 50, 28, { size: 'sm', color: '#bbf7d0' }),
          makeText('t2', 'Wonders of Wildlife', 50, 50, { size: 'xl', color: '#ffffff' }),
          makeText('t3', 'Protecting habitats for future generations', 50, 70, { size: 'md', color: '#dcfce7', bold: false }),
        ]),
        makeSlide('wl2', forest, [
          makeText('t1', 'RAINFORESTS', 50, 26, { size: 'sm', color: '#86efac' }),
          makeText('t2', 'Home to Over 50% of Terrestrial Species', 50, 50, { size: 'lg', color: '#ffffff' }),
          makeText('t3', 'Essential for global oxygen, rainfall, and carbon balance.', 50, 74, { size: 'sm', color: '#ecfdf5', bold: false }),
        ]),
        makeSlide('wl3', ocean, [
          makeText('t1', 'OCEAN ECOSYSTEMS', 50, 26, { size: 'sm', color: '#67e8f9' }),
          makeText('t2', 'Coral Reefs & Marine Guardians', 50, 50, { size: 'lg', color: '#ffffff' }),
          makeText('t3', 'Covering 71% of our planet with life and discovery.', 50, 74, { size: 'sm', color: '#cffafe', bold: false }),
        ]),
        makeSlide('wl4', getPreset('warm-paper'), [
          makeText('t1', 'WHY IT MATTERS', 50, 26, { size: 'sm', color: '#b45309' }),
          makeText('t2', 'Every Species Keeps Nature in Balance', 50, 50, { size: 'lg', color: '#1c1917' }),
          makeText('t3', 'Pollinators, predators, and forests sustain our food and climate.', 50, 74, { size: 'sm', color: '#44403c', bold: false }),
        ]),
        makeSlide('wl5', forest, [
          makeText('t1', 'TAKE ACTION', 50, 28, { size: 'sm', color: '#fde047' }),
          makeText('t2', 'Protect Wild Places Today', 50, 50, { size: 'xl', color: '#ffffff' }),
          makeText('t3', 'Reduce plastic · Plant native trees · Support wildlife reserves', 50, 72, { size: 'sm', color: '#dcfce7', bold: false }),
        ]),
      ];
    },
  },
  {
    id: 'startup-demo-day',
    title: 'Startup Demo Day',
    category: 'Startup',
    emoji: '⚡',
    description: 'High-impact 5-slide product demo deck built for hackathons & judge panels.',
    keywords: ['startup', 'demo', 'hackathon', 'app', 'product', 'launch', 'judges', 'tech'],
    previewBg: getPreset('midnight-emerald').bgStyle,
    accentColor: '#10b981',
    slidesCount: 5,
    buildSlides: () => {
      const m = getPreset('midnight-emerald');
      const g = getPreset('aurora-mint');
      return [
        makeSlide('st1', m, [
          makeText('t1', 'LIVE DEMO DAY', 50, 28, { size: 'sm', color: '#fde047' }),
          makeText('t2', 'Your Big Product Name', 50, 50, { size: 'xl', color: '#ffffff' }),
          makeText('t3', 'One line describing what makes it unforgettable.', 50, 70, { size: 'md', color: '#a7f3d0', bold: false }),
        ]),
        makeSlide('st2', getPreset('minimal-charcoal'), [
          makeText('t1', '01 · THE SPARK', 50, 26, { size: 'sm', color: '#38bdf8' }),
          makeText('t2', 'Why Existing Solutions Fall Short', 50, 50, { size: 'lg', color: '#ffffff' }),
          makeText('t3', 'Slow, complicated, and inaccessible for everyday creators.', 50, 74, { size: 'sm', color: '#d4d4d8', bold: false }),
        ]),
        makeSlide('st3', g, [
          makeText('t1', '02 · LIVE PRODUCT', 50, 26, { size: 'sm', color: '#fef08a' }),
          makeText('t2', 'Built Fast. Ready for Real Users.', 50, 50, { size: 'xl', color: '#ffffff' }),
          makeText('t3', 'Show your live demo or scan the QR code to try it!', 50, 74, { size: 'sm', color: '#f0fdf4', bold: false }),
        ]),
        makeSlide('st4', getPreset('clean-executive'), [
          makeText('t1', '03 · IMPACT & ROADMAP', 50, 26, { size: 'sm', color: '#059669' }),
          makeText('t2', 'Mobile-First · Cloud Synced · Scalable', 50, 50, { size: 'lg', color: '#0f172a' }),
          makeText('t3', 'Next milestone: 100K creators & global community launch.', 50, 74, { size: 'sm', color: '#475569', bold: false }),
        ]),
        makeSlide('st5', m, [
          makeText('t1', 'SCAN TO TRY IT LIVE', 50, 30, { size: 'sm', color: '#6ee7b7' }),
          makeText('t2', 'Thank You, Judges!', 50, 50, { size: 'xl', color: '#ffffff' }),
          makeText('t3', 'Built with passion & precision.', 50, 72, { size: 'md', color: '#fde047', bold: false }),
        ]),
      ];
    },
  },
  {
    id: 'ai-future-tech',
    title: 'AI & Future Tech',
    category: 'Technology',
    emoji: '🤖',
    description: 'Sleek 4-slide technology showcase covering AI innovation & ethics.',
    keywords: ['ai', 'technology', 'future', 'robotics', 'computer', 'coding', 'digital', 'innovation'],
    previewBg: getPreset('aurora-mint').bgStyle,
    accentColor: '#22d3ee',
    slidesCount: 4,
    buildSlides: () => {
      const m = getPreset('midnight-emerald');
      const g = getPreset('cyber-grid');
      return [
        makeSlide('ai1', m, [
          makeText('t1', 'FUTURE FRONTIERS', 50, 28, { size: 'sm', color: '#6ee7b7' }),
          makeText('t2', 'AI & Future Technology', 50, 50, { size: 'xl', color: '#ffffff' }),
          makeText('t3', 'How intelligent systems are reshaping the world', 50, 72, { size: 'md', color: '#cbd5e1', bold: false }),
        ]),
        makeSlide('ai2', g, [
          makeText('t1', 'EVERYDAY IMPACT', 50, 26, { size: 'sm', color: '#7dd3fc' }),
          makeText('t2', 'Healthcare · Education · Clean Energy · Design', 50, 52, { size: 'lg', color: '#ffffff' }),
          makeText('t3', 'Smart assistants amplify human creativity and speed.', 50, 75, { size: 'sm', color: '#bae6fd', bold: false }),
        ]),
        makeSlide('ai3', getPreset('clean-executive'), [
          makeText('t1', 'RESPONSIBLE INNOVATION', 50, 26, { size: 'sm', color: '#0284c7' }),
          makeText('t2', 'Privacy, Fairness & Human Oversight First', 50, 52, { size: 'lg', color: '#0f172a' }),
          makeText('t3', 'Great technology empowers people safely and transparently.', 50, 75, { size: 'sm', color: '#475569', bold: false }),
        ]),
        makeSlide('ai4', getPreset('solar-gold'), [
          makeText('t1', 'LOOKING AHEAD', 50, 30, { size: 'sm', color: '#fde047' }),
          makeText('t2', 'The Best Is Yet to Be Built', 50, 50, { size: 'xl', color: '#ffffff' }),
          makeText('t3', 'Questions & Discussion', 50, 72, { size: 'md', color: '#fef3c7', bold: false }),
        ]),
      ];
    },
  },
  {
    id: 'clean-energy-climate',
    title: 'Clean Energy & Solar',
    category: 'Environment',
    emoji: '☀️',
    description: 'Bright 4-slide renewable energy presentation for sustainability topics.',
    keywords: ['energy', 'solar', 'wind', 'climate', 'green', 'renewable', 'sustainability', 'electric'],
    previewBg: getPreset('solar-gold').bgStyle,
    accentColor: '#fbbf24',
    slidesCount: 4,
    buildSlides: () => {
      const f = getPreset('forest-sage');
      const s = getPreset('solar-gold');
      return [
        makeSlide('en1', s, [
          makeText('t1', 'SUSTAINABILITY DECK', 50, 28, { size: 'sm', color: '#fde047' }),
          makeText('t2', 'Powering Tomorrow with Clean Energy', 50, 50, { size: 'xl', color: '#ffffff' }),
          makeText('t3', 'Solar, Wind & Battery Innovation', 50, 72, { size: 'md', color: '#fef3c7', bold: false }),
        ]),
        makeSlide('en2', f, [
          makeText('t1', 'WHY RENEWABLES', 50, 26, { size: 'sm', color: '#86efac' }),
          makeText('t2', 'Zero Emissions. Infinite Potential.', 50, 50, { size: 'lg', color: '#ffffff' }),
          makeText('t3', 'Clean electricity cuts costs and protects clean air.', 50, 74, { size: 'sm', color: '#dcfce7', bold: false }),
        ]),
        makeSlide('en3', getPreset('arctic-frost'), [
          makeText('t1', 'SMART CITIES', 50, 26, { size: 'sm', color: '#0284c7' }),
          makeText('t2', 'Rooftop Solar + EV Mobility + Smart Grids', 50, 52, { size: 'lg', color: '#0f172a' }),
          makeText('t3', 'Communities generating and storing their own green power.', 50, 75, { size: 'sm', color: '#334155', bold: false }),
        ]),
        makeSlide('en4', f, [
          makeText('t1', 'OUR FUTURE', 50, 30, { size: 'sm', color: '#fde047' }),
          makeText('t2', 'Clean Energy Starts Today', 50, 50, { size: 'xl', color: '#ffffff' }),
          makeText('t3', 'Thank you for caring about our planet.', 50, 72, { size: 'md', color: '#dcfce7', bold: false }),
        ]),
      ];
    },
  },
  {
    id: 'sports-championship',
    title: 'Sports & Championship',
    category: 'Sports',
    emoji: '🏆',
    description: 'High-energy 4-slide presentation for sports clubs, events & awards.',
    keywords: ['sports', 'cricket', 'football', 'championship', 'team', 'fitness', 'winner', 'trophy'],
    previewBg: getPreset('amber-ember').bgStyle,
    accentColor: '#f59e0b',
    slidesCount: 4,
    buildSlides: () => {
      const em = getPreset('amber-ember');
      const gd = getPreset('solar-gold');
      return [
        makeSlide('spt1', em, [
          makeText('t1', 'CHAMPIONSHIP SEASON', 50, 28, { size: 'sm', color: '#fde047' }),
          makeText('t2', 'Play With Heart. Win Together.', 50, 50, { size: 'xl', color: '#ffffff' }),
          makeText('t3', 'Team Highlights & Season Overview', 50, 72, { size: 'md', color: '#fed7aa', bold: false }),
        ]),
        makeSlide('spt2', gd, [
          makeText('t1', 'CORE VALUES', 50, 26, { size: 'sm', color: '#fbbf24' }),
          makeText('t2', 'Discipline  ·  Teamwork  ·  Fearless Focus', 50, 52, { size: 'lg', color: '#ffffff' }),
          makeText('t3', 'Every practice session builds championship momentum.', 50, 74, { size: 'sm', color: '#fef3c7', bold: false }),
        ]),
        makeSlide('spt3', em, [
          makeText('t1', 'SEASON MILESTONES', 50, 26, { size: 'sm', color: '#fcd34d' }),
          makeText('t2', '12 Wins  ·  Top Defense  ·  Finals Ready', 50, 52, { size: 'lg', color: '#ffffff' }),
          makeText('t3', 'Dedicated athletes pushing past every limit.', 50, 74, { size: 'sm', color: '#fee2e2', bold: false }),
        ]),
        makeSlide('spt4', gd, [
          makeText('t1', 'ROAD TO VICTORY', 50, 30, { size: 'sm', color: '#fde047' }),
          makeText('t2', 'Bring Home the Trophy!', 50, 50, { size: 'xl', color: '#ffffff' }),
          makeText('t3', 'Thank you to our coaches, fans & supporters.', 50, 72, { size: 'md', color: '#fef3c7', bold: false }),
        ]),
      ];
    },
  },
];
