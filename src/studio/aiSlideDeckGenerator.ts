import { PresentationSlide, SlideDecorativeType } from './presentationExport';

export interface GeneratedDeckSlide {
  title: string;
  subtitle?: string;
  bullets: string[];
}

const SLIDE_PALETTES: Array<{
  bgStyle: string;
  accentColor: string;
  decorative: SlideDecorativeType;
  titleColor: string;
  bodyColor: string;
}> = [
  {
    bgStyle: 'radial-gradient(circle at 20% 25%, #312e81 0%, #0b0718 58%, #04040a 100%)',
    accentColor: '#facc15',
    decorative: 'orbs',
    titleColor: '#ffffff',
    bodyColor: '#fde68a',
  },
  {
    bgStyle: 'linear-gradient(135deg, #061426 0%, #0f172a 52%, #1e1b4b 100%)',
    accentColor: '#22d3ee',
    decorative: 'grid',
    titleColor: '#67e8f9',
    bodyColor: '#f1f5f9',
  },
  {
    bgStyle: 'radial-gradient(circle at 80% 22%, #064e3b 0%, #041615 55%, #03070b 100%)',
    accentColor: '#34d399',
    decorative: 'corner-accent',
    titleColor: '#6ee7b7',
    bodyColor: '#f8fafc',
  },
  {
    bgStyle: 'linear-gradient(145deg, #1b0d2f 0%, #0f0a1d 55%, #24130a 100%)',
    accentColor: '#a78bfa',
    decorative: 'wave',
    titleColor: '#ddd6fe',
    bodyColor: '#f8fafc',
  },
  {
    bgStyle: 'radial-gradient(circle at 50% 15%, #422006 0%, #14091d 58%, #040408 100%)',
    accentColor: '#eab308',
    decorative: 'frame',
    titleColor: '#fde047',
    bodyColor: '#ffffff',
  },
];

function buildFallbackDeck(topic: string): GeneratedDeckSlide[] {
  const clean = topic.trim() || 'Future Innovation';
  const low = clean.toLowerCase();

  if (low.includes('clean energy') || low.includes('solar') || low.includes('renewable')) {
    return [
      {
        title: 'Clean Energy Revolution',
        subtitle: 'Powering a Sustainable Tomorrow',
        bullets: ['Solar, wind & green hydrogen momentum', 'Rapid global decarbonization roadmap'],
      },
      {
        title: 'Why Renewable Transition Matters',
        bullets: [
          'Cuts carbon emissions and urban air pollution',
          'Reduces dependence on volatile fossil fuel imports',
          'Solar & battery costs dropped over 80% in a decade',
        ],
      },
      {
        title: 'Breakthrough Technologies',
        bullets: [
          'Perovskite solar cells with higher conversion rates',
          'Grid-scale solid-state & lithium-iron storage',
          'AI smart grids balancing supply and demand live',
        ],
      },
      {
        title: 'Global Impact & Growth',
        bullets: [
          'Over 30 million clean energy jobs projected worldwide',
          'Micro-grids empowering rural schools and clinics',
          'Cleaner cities with electric public transport fleets',
        ],
      },
      {
        title: 'The Road Ahead',
        bullets: [
          'Accelerate storage & transmission investments',
          'Combine policy incentives with open innovation',
          'Build resilient net-zero communities by 2050',
        ],
      },
    ];
  }

  if (low.includes('ai') || low.includes('artificial intelligence')) {
    return [
      {
        title: clean,
        subtitle: 'Intelligence Reimagined for Every Creator',
        bullets: ['Multimodal reasoning at human speed', 'From raw ideas to live apps in seconds'],
      },
      {
        title: 'Core Shift Happening Today',
        bullets: [
          'Generative AI accelerates software, design & science',
          'Real-time voice, vision & code collaborate seamlessly',
          'Personal AI copilots scale creativity for everyone',
        ],
      },
      {
        title: 'High-Impact Real World Uses',
        bullets: [
          'Healthcare diagnostics and drug discovery breakthroughs',
          'Smart precision farming and climate forecasting',
          'Instant no-code web, app & presentation creation',
        ],
      },
      {
        title: 'Responsible & Human-Centered AI',
        bullets: [
          'Prioritize transparency, safety & privacy guardrails',
          'Keep humans firmly in charge of key decisions',
          'Design inclusive tools accessible across languages',
        ],
      },
      {
        title: 'What Comes Next',
        bullets: [
          'Faster edge-AI running privately on every device',
          'Agentic workflows uniting research and execution',
          'Build bold, solve real problems, lead the future',
        ],
      },
    ];
  }

  return [
    {
      title: clean,
      subtitle: 'Keynote Overview & Vision',
      bullets: ['Exploring the core opportunity & impact', 'Interactive presentation crafted with MULTI STUDIO'],
    },
    {
      title: `Why ${clean} Matters Now`,
      bullets: [
        `Rising global focus driving rapid adoption in ${clean}`,
        'Transforms traditional workflows with speed and clarity',
        'Creates measurable value for communities and creators',
      ],
    },
    {
      title: 'Core Pillars & Architecture',
      bullets: [
        'Modern technology stack designed for high reliability',
        'Simple, intuitive user experience accessible to all',
        'Data-driven feedback loops for continuous improvement',
      ],
    },
    {
      title: 'Real-World Applications & Impact',
      bullets: [
        `Streamlines everyday decision-making around ${clean}`,
        'Scales smoothly from small prototypes to global reach',
        'Empowers teams to innovate faster with fewer barriers',
      ],
    },
    {
      title: 'Action Plan & Next Steps',
      bullets: [
        'Validate the core concept with rapid interactive demos',
        'Gather real user insights and refine key workflows',
        'Launch, measure outcomes, and scale sustainably',
      ],
    },
  ];
}

function parseJsonDeck(raw: string): GeneratedDeckSlide[] | null {
  try {
    const start = raw.indexOf('[');
    const end = raw.lastIndexOf(']');
    if (start === -1 || end <= start) return null;
    const parsed = JSON.parse(raw.slice(start, end + 1)) as unknown;
    if (!Array.isArray(parsed) || parsed.length < 3) return null;
    const cleaned: GeneratedDeckSlide[] = [];
    for (const item of parsed.slice(0, 5)) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as { title?: unknown; subtitle?: unknown; bullets?: unknown };
      const title = typeof obj.title === 'string' ? obj.title.trim() : '';
      const bullets = Array.isArray(obj.bullets)
        ? obj.bullets.filter((b): b is string => typeof b === 'string' && b.trim().length > 0).slice(0, 4)
        : [];
      if (title && bullets.length > 0) {
        cleaned.push({
          title,
          subtitle: typeof obj.subtitle === 'string' ? obj.subtitle.trim() : undefined,
          bullets,
        });
      }
    }
    return cleaned.length >= 3 ? cleaned : null;
  } catch {
    return null;
  }
}

export function convertDeckToSlides(deck: GeneratedDeckSlide[]): PresentationSlide[] {
  const stamp = Date.now();
  return deck.slice(0, 5).map((item, idx) => {
    const pal = SLIDE_PALETTES[idx % SLIDE_PALETTES.length];
    const isCover = idx === 0;
    const texts: PresentationSlide['texts'] = [
      {
        id: `ai-title-${stamp}-${idx}`,
        text: item.title,
        xPct: 50,
        yPct: isCover ? 34 : 20,
        size: isCover ? 'xl' : 'lg',
        color: pal.titleColor,
        bold: true,
        align: 'center',
        bgPill: false,
      },
    ];

    if (isCover && item.subtitle) {
      texts.push({
        id: `ai-sub-${stamp}-${idx}`,
        text: item.subtitle,
        xPct: 50,
        yPct: 52,
        size: 'md',
        color: pal.bodyColor,
        bold: false,
        align: 'center',
        bgPill: false,
      });
    }

    if (item.bullets.length > 0) {
      texts.push({
        id: `ai-bullets-${stamp}-${idx}`,
        text: item.bullets.map((b) => `• ${b}`).join('\n'),
        xPct: 50,
        yPct: isCover ? 74 : 58,
        size: isCover ? 'sm' : 'md',
        color: pal.bodyColor,
        bold: false,
        align: isCover ? 'center' : 'left',
        bgPill: true,
      });
    }

    return {
      id: `ai-slide-${stamp}-${idx}`,
      imageUrl: '',
      imageAlt: item.title,
      bgStyle: pal.bgStyle,
      accentColor: pal.accentColor,
      decorative: pal.decorative,
      texts,
    };
  });
}

export async function generateAiSlideDeck(topic: string): Promise<{
  title: string;
  slides: PresentationSlide[];
  usedAi: boolean;
}> {
  const cleanTopic = topic.trim() || 'Future of AI';
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 11000);
    const res = await fetch('/api/spacebot/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        message: `Create a crisp 5-slide keynote presentation about "${cleanTopic}". Reply ONLY with a raw JSON array of exactly 5 objects matching [{"title":"...","subtitle":"...","bullets":["point 1","point 2","point 3"]}]. Keep each title under 6 words and each bullet under 11 words. Slide 1 must include a short subtitle. No markdown fences or extra text.`,
        history: [],
      }),
    });
    window.clearTimeout(timer);

    if (res.ok) {
      const data = (await res.json()) as { reply?: string };
      const parsed = data.reply ? parseJsonDeck(data.reply) : null;
      if (parsed && parsed.length > 0) {
        return {
          title: cleanTopic,
          slides: convertDeckToSlides(parsed),
          usedAi: true,
        };
      }
    }
  } catch {
    // Seamless instant fallback when API is busy or on static hosts
  }

  return {
    title: cleanTopic,
    slides: convertDeckToSlides(buildFallbackDeck(cleanTopic)),
    usedAi: false,
  };
}
