import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowLeft,
  Bold,
  ChevronLeft,
  ChevronRight,
  Download,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Loader2,
  Menu,
  Palette,
  Pause,
  Play,
  Plus,
  QrCode,
  Search,
  Sparkles,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import {
  PresentationSlide,
  SlideDecorativeType,
  SlideTextAlign,
  SlideTextElement,
  SlideTextSize,
  TopicPhoto,
  buildStandalonePresentationHtml,
  buildTopicPosterDataUrl,
  searchTopicPhotos,
} from '../../studio/presentationExport';
import {
  PRESENTATION_TEMPLATES,
  PresentationTemplate,
  SLIDE_DESIGN_PRESETS,
  SlideDesignPreset,
} from '../../studio/presentationCatalog';
import { PublishedProject } from '../../studio/publishedStore';
import { downloadStandaloneHtml } from '../../studio/websitePreviewGuard';
import { PublishModal } from './PublishModal';
import { VoiceMicButton } from './VoiceMicButton';
import { generateAiSlideDeck } from '../../studio/aiSlideDeckGenerator';

interface PresentationStudioPageProps {
  initialPrompt?: string;
  onGoHome: () => void;
}

type StudioTab = 'ai' | 'photos' | 'designs' | 'templates';

const STORAGE_KEY = 'multi_studio_presentation_v1';
const TEXT_COLORS = ['#ffffff', '#fde047', '#6ee7b7', '#7dd3fc', '#fda4af', '#0f172a'];
const QUICK_PHOTO_TOPICS = ['Space', 'Nature', 'Technology', 'Business', 'Science', 'City'];
const AI_DECK_SAMPLES = ['Future of AI', 'Clean Energy', 'Smart Farming', 'Space Exploration'];
const SIZE_CLASSES: Record<SlideTextSize, string> = {
  sm: 'text-[12px] sm:text-[15px] md:text-[17px]',
  md: 'text-[15px] sm:text-[20px] md:text-[24px]',
  lg: 'text-[20px] sm:text-[26px] md:text-[34px]',
  xl: 'text-[24px] sm:text-[34px] md:text-[44px]',
};

function createBlankSlide(): PresentationSlide {
  return {
    id: `slide-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    imageUrl: '',
    imageAlt: '',
    texts: [],
  };
}

function loadSavedDeck(): { title: string; slides: PresentationSlide[] } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { title?: string; slides?: PresentationSlide[] };
      if (Array.isArray(parsed.slides) && parsed.slides.length > 0) {
        return {
          title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title : 'My Presentation',
          slides: parsed.slides,
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return { title: 'My Presentation', slides: [createBlankSlide()] };
}

const SlideDecorativeLayer: React.FC<{
  type?: SlideDecorativeType;
  accent?: string;
}> = ({ type, accent = '#10b981' }) => {
  if (!type || type === 'none') return null;
  if (type === 'orbs') {
    return (
      <>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-[14%] -right-[10%] w-[38%] h-[62%] rounded-full blur-2xl opacity-22"
          style={{ backgroundColor: accent }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-[16%] -left-[10%] w-[34%] h-[54%] rounded-full blur-2xl opacity-15"
          style={{ backgroundColor: '#eab308' }}
        />
      </>
    );
  }
  if (type === 'grid') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.07) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />
    );
  }
  if (type === 'stripes') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'repeating-linear-gradient(-45deg, transparent, transparent 22px, rgba(255,255,255,0.05) 22px, rgba(255,255,255,0.05) 24px)',
        }}
      />
    );
  }
  if (type === 'corner-accent') {
    return (
      <>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 right-0 h-1.5 opacity-85"
          style={{ backgroundColor: accent }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-[14%] -right-[7%] w-[28%] h-[48%] rounded-3xl border-2 rotate-12 opacity-20"
          style={{ borderColor: accent }}
        />
      </>
    );
  }
  if (type === 'frame') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[4%] rounded-xl border-2 opacity-35"
        style={{ borderColor: accent }}
      />
    );
  }
  if (type === 'wave') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 180"
        preserveAspectRatio="none"
        className="pointer-events-none absolute bottom-0 left-0 w-full h-[26%] opacity-22"
      >
        <path
          d="M0,90 C280,170 420,10 720,95 C960,160 1100,40 1200,80 L1200,180 L0,180 Z"
          fill={accent}
        />
      </svg>
    );
  }
  return null;
};

export const PresentationStudioPage: React.FC<PresentationStudioPageProps> = ({
  initialPrompt = '',
  onGoHome,
}) => {
  const saved = useRef(loadSavedDeck()).current;
  const [deckTitle, setDeckTitle] = useState<string>(saved.title);
  const [slides, setSlides] = useState<PresentationSlide[]>(saved.slides);
  const [activeSlideIdx, setActiveSlideIdx] = useState<number>(0);

  // Creative studio tabs: AI Deck | Photos | Designs | Templates
  const [activeTab, setActiveTab] = useState<StudioTab>('ai');
  const [aiTopic, setAiTopic] = useState<string>(initialPrompt.trim());
  const [aiGenerating, setAiGenerating] = useState<boolean>(false);

  // Top topic photo search state
  const [searchQuery, setSearchQuery] = useState<string>(initialPrompt.trim());
  const [searching, setSearching] = useState<boolean>(false);
  const [photoResults, setPhotoResults] = useState<TopicPhoto[]>([]);
  const [hasSearched, setHasSearched] = useState<boolean>(false);

  // Designs & Templates live search queries
  const [designSearch, setDesignSearch] = useState<string>('');
  const [templateSearch, setTemplateSearch] = useState<string>('');

  // Text overlay editing & drag state
  const [selectedTextId, setSelectedTextId] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origXPct: number;
    origYPct: number;
  } | null>(null);

  // Menu, QR Publish Modal & full-screen auto-play state
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [publishOpen, setPublishOpen] = useState<boolean>(false);
  const [publishedProject, setPublishedProject] = useState<PublishedProject | null>(null);
  const [isPresenting, setIsPresenting] = useState<boolean>(false);
  const [playIdx, setPlayIdx] = useState<number>(0);
  const [autoPlayActive, setAutoPlayActive] = useState<boolean>(true);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const activeSlide = slides[activeSlideIdx] || slides[0];
  const selectedText = activeSlide?.texts.find((t) => t.id === selectedTextId) || null;

  const filteredDesigns = useMemo(() => {
    const q = designSearch.trim().toLowerCase();
    if (!q) return SLIDE_DESIGN_PRESETS;
    return SLIDE_DESIGN_PRESETS.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        d.keywords.some((k) => k.includes(q))
    );
  }, [designSearch]);

  const filteredTemplates = useMemo(() => {
    const q = templateSearch.trim().toLowerCase();
    if (!q) return PRESENTATION_TEMPLATES;
    return PRESENTATION_TEMPLATES.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.keywords.some((k) => k.includes(q))
    );
  }, [templateSearch]);

  const exportedDeckHtml = useMemo(
    () => buildStandalonePresentationHtml(deckTitle, slides),
    [deckTitle, slides]
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ title: deckTitle, slides }));
    } catch {
      // ignore quota errors
    }
  }, [deckTitle, slides]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((cur) => (cur === msg ? null : cur));
    }, 2400);
  };

  const handleGenerateAiDeck = async (topicOverride?: string) => {
    const topic = (topicOverride ?? aiTopic).trim();
    if (!topic || aiGenerating) return;
    setAiTopic(topic);
    setAiGenerating(true);
    try {
      const result = await generateAiSlideDeck(topic);
      setDeckTitle(result.title);
      setSlides(result.slides);
      setActiveSlideIdx(0);
      setSelectedTextId(null);
      setPublishedProject(null);
      showToast(
        result.usedAi
          ? `AI built 5 slides for "${result.title}"!`
          : `5-slide deck ready for "${result.title}"!`
      );
    } finally {
      setAiGenerating(false);
    }
  };

  const runSearch = async (queryText?: string) => {
    const q = (queryText ?? searchQuery).trim();
    if (!q) return;
    setSearchQuery(q);
    setSearching(true);
    setHasSearched(true);
    try {
      const photos = await searchTopicPhotos(q);
      setPhotoResults(photos);
    } finally {
      setSearching(false);
    }
  };

  useEffect(() => {
    if (initialPrompt.trim()) {
      void runSearch(initialPrompt.trim());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-playing full-screen presentation timer
  useEffect(() => {
    if (!isPresenting || !autoPlayActive || slides.length <= 1) return;
    const id = window.setInterval(() => {
      setPlayIdx((cur) => (cur + 1) % slides.length);
    }, 4000);
    return () => window.clearInterval(id);
  }, [isPresenting, autoPlayActive, slides.length]);

  // Keyboard shortcuts during full-screen presentation
  useEffect(() => {
    if (!isPresenting) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsPresenting(false);
      else if (e.key === 'ArrowRight') setPlayIdx((cur) => (cur + 1) % slides.length);
      else if (e.key === 'ArrowLeft') setPlayIdx((cur) => (cur - 1 + slides.length) % slides.length);
      else if (e.key === ' ') {
        e.preventDefault();
        setAutoPlayActive((a) => !a);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isPresenting, slides.length]);

  // Pointer dragging for slide text overlays
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      const stage = stageRef.current;
      if (!drag || !stage) return;
      const rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dxPct = ((e.clientX - drag.startX) / rect.width) * 100;
      const dyPct = ((e.clientY - drag.startY) / rect.height) * 100;
      const nextX = Math.max(8, Math.min(92, drag.origXPct + dxPct));
      const nextY = Math.max(10, Math.min(90, drag.origYPct + dyPct));
      setSlides((prev) =>
        prev.map((sl, i) =>
          i === activeSlideIdx
            ? {
                ...sl,
                texts: sl.texts.map((t) =>
                  t.id === drag.id ? { ...t, xPct: nextX, yPct: nextY } : t
                ),
              }
            : sl
        )
      );
    };
    const onUp = () => {
      dragRef.current = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [activeSlideIdx]);

  const handlePlacePhoto = (photo: TopicPhoto, fallbackIdx: number) => {
    setSlides((prev) =>
      prev.map((sl, i) =>
        i === activeSlideIdx
          ? {
              ...sl,
              imageUrl: photo.url || buildTopicPosterDataUrl(photo.title, fallbackIdx),
              imageAlt: photo.title,
            }
          : sl
      )
    );
    showToast(`Photo added to Slide ${activeSlideIdx + 1}`);
  };

  const handleApplyDesign = (preset: SlideDesignPreset, applyAll = false) => {
    setSlides((prev) =>
      prev.map((sl, idx) => {
        if (!applyAll && idx !== activeSlideIdx) return sl;
        const recoloredTexts = sl.texts.map((t) =>
          !t.bgPill && !sl.imageUrl ? { ...t, color: preset.textColor } : t
        );
        return {
          ...sl,
          bgStyle: preset.bgStyle,
          accentColor: preset.accentColor,
          decorative: preset.decorative,
          texts: recoloredTexts,
        };
      })
    );
    showToast(
      applyAll
        ? `"${preset.name}" applied to all slides`
        : `"${preset.name}" applied to Slide ${activeSlideIdx + 1}`
    );
  };

  const handleLoadTemplate = (tpl: PresentationTemplate) => {
    const newSlides = tpl.buildSlides();
    setDeckTitle(tpl.title);
    setSlides(newSlides);
    setActiveSlideIdx(0);
    setSelectedTextId(null);
    setPublishedProject(null);
    showToast(`Loaded "${tpl.title}" (${newSlides.length} slides)`);
  };

  const handleAddSlide = () => {
    const nextSlide: PresentationSlide = {
      ...createBlankSlide(),
      bgStyle: activeSlide?.bgStyle,
      accentColor: activeSlide?.accentColor,
      decorative: activeSlide?.decorative,
    };
    setSlides((prev) => [...prev, nextSlide]);
    setActiveSlideIdx(slides.length);
    setSelectedTextId(null);
    showToast(`Slide ${slides.length + 1} added`);
  };

  const handleDeleteSlide = (idx: number) => {
    if (slides.length <= 1) {
      setSlides([createBlankSlide()]);
      setActiveSlideIdx(0);
      setSelectedTextId(null);
      return;
    }
    const nextSlides = slides.filter((_, i) => i !== idx);
    setSlides(nextSlides);
    setActiveSlideIdx((cur) => Math.max(0, Math.min(cur, nextSlides.length - 1)));
    setSelectedTextId(null);
  };

  const handleAddText = () => {
    const isLightBg =
      !activeSlide?.imageUrl &&
      Boolean(activeSlide?.bgStyle && /#f8fafc|#ffffff|#fffbeb|#fff1f2/i.test(activeSlide.bgStyle));
    const newText: SlideTextElement = {
      id: `txt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      text: 'Tap to edit text',
      xPct: 50,
      yPct: 50,
      size: 'lg',
      color: isLightBg ? '#0f172a' : '#ffffff',
      bold: true,
      align: 'center',
      bgPill: Boolean(activeSlide?.imageUrl),
    };
    setSlides((prev) =>
      prev.map((sl, i) =>
        i === activeSlideIdx ? { ...sl, texts: [...sl.texts, newText] } : sl
      )
    );
    setSelectedTextId(newText.id);
  };

  const updateSelectedText = (patch: Partial<SlideTextElement>) => {
    if (!selectedTextId) return;
    setSlides((prev) =>
      prev.map((sl, i) =>
        i === activeSlideIdx
          ? {
              ...sl,
              texts: sl.texts.map((t) =>
                t.id === selectedTextId ? { ...t, ...patch } : t
              ),
            }
          : sl
      )
    );
  };

  const handleDeleteText = (id: string) => {
    setSlides((prev) =>
      prev.map((sl, i) =>
        i === activeSlideIdx
          ? { ...sl, texts: sl.texts.filter((t) => t.id !== id) }
          : sl
      )
    );
    if (selectedTextId === id) setSelectedTextId(null);
  };

  const handleClearActiveSlide = () => {
    setSlides((prev) =>
      prev.map((sl, i) => (i === activeSlideIdx ? createBlankSlide() : sl))
    );
    setSelectedTextId(null);
    setMenuOpen(false);
    showToast('Slide cleared');
  };

  const handleNewDeck = () => {
    setDeckTitle('My Presentation');
    setSlides([createBlankSlide()]);
    setActiveSlideIdx(0);
    setSelectedTextId(null);
    setPublishedProject(null);
    setMenuOpen(false);
    showToast('New blank presentation ready');
  };

  const handleDownloadPresentation = () => {
    downloadStandaloneHtml(deckTitle || 'presentation', exportedDeckHtml);
    setMenuOpen(false);
    showToast('Presentation downloaded!');
  };

  const handleStartPresentation = () => {
    setPlayIdx(0);
    setAutoPlayActive(true);
    setIsPresenting(true);
  };

  const hasContentOnActive = Boolean(activeSlide?.imageUrl || activeSlide?.bgStyle);

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-slate-900 dark:text-slate-100">
      {/* Compact Studio Header */}
      <header className="sticky top-0 z-40 h-14 px-3 sm:px-5 flex items-center justify-between gap-2 bg-white/86 dark:bg-[#090614]/76 backdrop-blur-2xl border-b border-slate-200 dark:border-white/12">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onGoHome}
            aria-label="Back to Home"
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-slate-200 dark:border-white/12 text-[13px] font-semibold hover:border-emerald-400 transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft size={16} />
            <span className="hidden sm:inline">Home</span>
          </button>
          <input
            type="text"
            value={deckTitle}
            onChange={(e) => setDeckTitle(e.target.value)}
            aria-label="Presentation title"
            className="min-w-0 w-28 sm:w-48 bg-transparent font-display text-[14.5px] sm:text-[15px] font-bold truncate outline-none border-b border-transparent focus:border-emerald-400 px-1 py-0.5"
          />
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={handleAddText}
            title="Add Text to Slide"
            className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-2 rounded-xl border border-slate-300 dark:border-white/18 bg-white dark:bg-slate-900 hover:border-emerald-400 text-[13px] font-bold transition-colors cursor-pointer min-h-[38px]"
          >
            <Type size={16} className="text-emerald-600 dark:text-emerald-300" />
            <span>T</span>
            <span className="hidden md:inline">Add Text</span>
          </button>

          <button
            type="button"
            onClick={() => setPublishOpen(true)}
            title="Share & Scan QR Code"
            className="ms-btn-nebula inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl text-[12.5px] sm:text-[13px] cursor-pointer min-h-[38px]"
          >
            <QrCode size={15} />
            <span className="hidden sm:inline">Share &amp; Scan QR</span>
            <span className="sm:hidden">QR</span>
          </button>

          <button
            type="button"
            onClick={handleStartPresentation}
            className="ms-btn-titanium ms-diamond-shimmer inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl text-[13px] cursor-pointer min-h-[38px]"
          >
            <Play size={15} fill="currentColor" className="text-amber-300" />
            <span>Present</span>
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Presentation menu"
            className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl border border-slate-300 dark:border-white/18 bg-white dark:bg-slate-900 hover:border-emerald-400 transition-colors cursor-pointer"
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </header>

      {/* Slide-out Menu Drawer with Download Presentation & Share QR */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs"
          onClick={() => setMenuOpen(false)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="absolute top-14 right-0 w-72 max-w-[85vw] bg-white dark:bg-[#0b1120] border-l border-b border-slate-200 dark:border-white/12 rounded-bl-2xl shadow-2xl p-4 space-y-2.5"
          >
            <div className="px-2 pb-2 border-b border-slate-100 dark:border-white/10">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
                Presentation Menu
              </div>
              <div className="text-[13px] font-semibold truncate mt-0.5">{deckTitle}</div>
            </div>

            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setPublishOpen(true);
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-3 rounded-xl text-[13.5px] font-bold text-[#04110b] bg-[linear-gradient(135deg,#10b981,#eab308)] hover:brightness-105 cursor-pointer"
            >
              <QrCode size={16} />
              <span>🚀 Share &amp; Scan QR</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPresentation}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold border border-slate-200 dark:border-white/12 hover:border-emerald-400 cursor-pointer"
            >
              <Download size={16} />
              <span>⬇️ Download Presentation</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                handleAddSlide();
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold border border-slate-200 dark:border-white/12 hover:border-emerald-400 cursor-pointer"
            >
              <Plus size={16} />
              <span>Add New Slide</span>
            </button>

            <button
              type="button"
              onClick={handleClearActiveSlide}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold border border-slate-200 dark:border-white/12 hover:border-amber-400 cursor-pointer"
            >
              <Trash2 size={15} />
              <span>Clear Current Slide</span>
            </button>

            <button
              type="button"
              onClick={handleNewDeck}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
            >
              <X size={15} />
              <span>Start New Blank Deck</span>
            </button>
          </aside>
        </div>
      )}

      {/* Creative Tabs Strip: Photos | 🎨 Designs | 📑 Templates */}
      <div className="px-3 sm:px-6 pt-3.5 pb-2 max-w-5xl w-full mx-auto space-y-2.5">
        <div
          role="tablist"
          aria-label="Presentation assets"
          className="inline-flex w-full sm:w-auto gap-1 p-1 rounded-2xl bg-white/88 dark:bg-[#0b0818]/78 backdrop-blur-xl border border-slate-200 dark:border-white/14 shadow-lg overflow-x-auto"
        >
          {([
            { id: 'ai', label: 'AI Deck', icon: Sparkles },
            { id: 'photos', label: 'Photos', icon: ImageIcon },
            { id: 'designs', label: 'Designs', icon: Palette },
            { id: 'templates', label: 'Templates', icon: LayoutTemplate },
          ] as Array<{ id: StudioTab; label: string; icon: typeof ImageIcon }>).map((tab) => {
            const active = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl text-[12.5px] sm:text-[13px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'ms-btn-titanium'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.08]'
                }`}
              >
                <Icon size={15} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* ───────── TAB 0: AI 5-SLIDE DECK GENERATOR ───────── */}
        {activeTab === 'ai' && (
          <div className="rounded-2xl bg-white/90 dark:bg-[#0c0918]/78 backdrop-blur-2xl border border-amber-400/35 p-3.5 sm:p-4 shadow-[0_18px_50px_rgba(0,0,0,0.28)] space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleGenerateAiDeck();
              }}
              className="flex items-center gap-2 rounded-2xl bg-slate-50 dark:bg-black/45 border border-slate-300 dark:border-amber-400/35 focus-within:border-amber-400 px-3 py-2"
            >
              <Sparkles size={18} className="text-amber-500 dark:text-amber-300 shrink-0" />
              <input
                type="text"
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                placeholder="Enter any topic to generate a 5-slide presentation..."
                aria-label="Presentation topic for AI slide deck"
                className="flex-1 min-w-0 bg-transparent text-[14.5px] text-slate-900 dark:text-white placeholder:text-slate-400 outline-none py-1"
              />
              <VoiceMicButton
                size="sm"
                onTranscript={(text) => setAiTopic((prev) => (prev ? `${prev} ${text}` : text))}
                title="Speak your presentation topic"
              />
              <button
                type="submit"
                disabled={aiGenerating || !aiTopic.trim()}
                className="ms-btn-titanium ms-diamond-shimmer inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] disabled:opacity-50 cursor-pointer shrink-0"
              >
                {aiGenerating ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} className="text-amber-300" />}
                <span>{aiGenerating ? 'Building…' : 'Generate 5 Slides'}</span>
              </button>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 studio-scroll">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-amber-200/80 shrink-0 pr-1">
                  Quick topics:
                </span>
                {AI_DECK_SAMPLES.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    disabled={aiGenerating}
                    onClick={() => void handleGenerateAiDeck(sample)}
                    className="ms-btn-circuit shrink-0 px-3 py-1.5 rounded-full text-[11.5px] cursor-pointer disabled:opacity-50"
                  >
                    {sample}
                  </button>
                ))}
              </div>
              <span className="text-[11.5px] font-semibold text-slate-500 dark:text-slate-300 whitespace-nowrap">
                Slide {activeSlideIdx + 1} / {slides.length}
              </span>
            </div>
          </div>
        )}

        {/* ───────── TAB 1: WORKING PHOTO SEARCH ───────── */}
        {activeTab === 'photos' && (
          <div className="space-y-2.5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runSearch();
              }}
              className="flex items-center gap-2 rounded-2xl bg-white dark:bg-[#0b1120] border border-slate-300 dark:border-emerald-400/35 focus-within:border-emerald-500 px-3 py-2 shadow-[0_10px_30px_rgba(0,0,0,0.06)] dark:shadow-[0_14px_40px_rgba(0,0,0,0.35)]"
            >
              <Search size={19} className="text-emerald-600 dark:text-emerald-300 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search any topic for real photos (e.g. Mars, Tiger, Solar Power)..."
                aria-label="Search any topic for photos"
                className="flex-1 min-w-0 bg-transparent text-[14.5px] text-slate-900 dark:text-white placeholder:text-slate-400 outline-none py-1"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setPhotoResults([]);
                    setHasSearched(false);
                  }}
                  aria-label="Clear search"
                  className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                >
                  <X size={16} />
                </button>
              )}
              <button
                type="submit"
                disabled={searching || !searchQuery.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] font-bold text-[#04110b] bg-[linear-gradient(135deg,#10b981,#eab308)] disabled:opacity-50 cursor-pointer shrink-0"
              >
                {searching ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />}
                <span>Search</span>
              </button>
            </form>

            {!hasSearched && !searching && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 studio-scroll">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 shrink-0 pr-1">
                  Try:
                </span>
                {QUICK_PHOTO_TOPICS.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => void runSearch(topic)}
                    className="shrink-0 px-3 py-1 rounded-full text-[12px] font-semibold border border-slate-200 dark:border-white/15 bg-white dark:bg-white/[0.04] hover:border-emerald-400 text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
                  >
                    {topic}
                  </button>
                ))}
              </div>
            )}

            {(searching || hasSearched) && (
              <div className="rounded-2xl bg-white/95 dark:bg-[#090f1d]/95 border border-slate-200 dark:border-white/10 p-2.5">
                {searching ? (
                  <div className="flex items-center justify-center gap-2 py-4 text-[13px] text-slate-500 dark:text-slate-300">
                    <Loader2 size={16} className="animate-spin text-emerald-500" />
                    <span>Searching high-resolution photos for &ldquo;{searchQuery}&rdquo;...</span>
                  </div>
                ) : (
                  <div>
                    <div className="flex items-center justify-between px-1 mb-2 text-[11.5px] font-semibold text-slate-500 dark:text-slate-400">
                      <span>Tap any photo to place it on Slide {activeSlideIdx + 1}</span>
                      <span>{photoResults.length} results</span>
                    </div>
                    <div className="flex gap-2.5 overflow-x-auto pb-1 studio-scroll">
                      {photoResults.map((photo, idx) => (
                        <button
                          key={photo.id}
                          type="button"
                          onClick={() => handlePlacePhoto(photo, idx)}
                          className="group relative shrink-0 w-36 sm:w-44 aspect-video rounded-xl overflow-hidden border border-slate-200 dark:border-white/15 hover:border-emerald-400 transition-all cursor-pointer bg-slate-200 dark:bg-slate-800"
                        >
                          <img
                            src={photo.thumbUrl}
                            alt={photo.title}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              const img = e.currentTarget;
                              if (!img.dataset.fallback) {
                                img.dataset.fallback = '1';
                                img.src = buildTopicPosterDataUrl(photo.title, idx);
                              }
                            }}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                          />
                          <div className="absolute inset-x-0 bottom-0 px-2 py-1 bg-gradient-to-t from-black/80 to-transparent text-[10.5px] font-medium text-white truncate text-left">
                            {photo.title}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ───────── TAB 2: 🎨 DESIGNS WITH LIVE SEARCH ───────── */}
        {activeTab === 'designs' && (
          <div className="rounded-2xl bg-white/95 dark:bg-[#090f1d]/95 border border-slate-200 dark:border-white/12 p-3 space-y-2.5">
            <div className="flex items-center gap-2 rounded-xl bg-slate-50 dark:bg-[#050912] border border-slate-200 dark:border-white/12 focus-within:border-emerald-500 px-3 py-1.5">
              <Search size={16} className="text-emerald-600 dark:text-emerald-300 shrink-0" />
              <input
                type="text"
                value={designSearch}
                onChange={(e) => setDesignSearch(e.target.value)}
                placeholder="Search designs, colors, themes (e.g. Dark, Space, Light, Nature, Gold)..."
                aria-label="Search slide designs"
                className="flex-1 min-w-0 bg-transparent text-[13.5px] outline-none py-1 text-slate-900 dark:text-white placeholder:text-slate-400"
              />
              {designSearch && (
                <button
                  type="button"
                  onClick={() => setDesignSearch('')}
                  aria-label="Clear design search"
                  className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            {filteredDesigns.length === 0 ? (
              <div className="py-4 text-center text-[13px] text-slate-500">
                No designs matched &ldquo;{designSearch}&rdquo;. Try Dark, Light, Ocean, or Gold.
              </div>
            ) : (
              <div className="flex gap-2.5 overflow-x-auto pb-1 studio-scroll">
                {filteredDesigns.map((preset) => (
                  <div
                    key={preset.id}
                    className="shrink-0 w-40 sm:w-44 rounded-xl border border-slate-200 dark:border-white/15 overflow-hidden bg-white dark:bg-[#0b1120] hover:border-emerald-400 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => handleApplyDesign(preset, false)}
                      className="relative w-full aspect-video overflow-hidden flex items-center justify-center cursor-pointer"
                      style={{ background: preset.bgStyle }}
                    >
                      <SlideDecorativeLayer type={preset.decorative} accent={preset.accentColor} />
                      <span
                        className="relative z-10 text-[12px] font-display font-extrabold px-2 text-center leading-tight"
                        style={{ color: preset.textColor }}
                      >
                        {preset.name}
                      </span>
                    </button>
                    <div className="px-2 py-1.5 flex items-center justify-between gap-1 text-[10.5px]">
                      <span className="font-semibold text-slate-500 dark:text-slate-400 truncate">
                        {preset.sampleLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleApplyDesign(preset, true)}
                        className="font-bold text-emerald-700 dark:text-emerald-300 hover:underline cursor-pointer shrink-0"
                        title={`Apply ${preset.name} to all slides`}
                      >
                        All
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ───────── TAB 3: 📑 TEMPLATES WITH LIVE SEARCH ───────── */}
        {activeTab === 'templates' && (
          <div className="rounded-2xl bg-white/95 dark:bg-[#090f1d]/95 border border-slate-200 dark:border-white/12 p-3 space-y-2.5">
            <div className="flex items-center gap-2 rounded-xl bg-slate-50 dark:bg-[#050912] border border-slate-200 dark:border-white/12 focus-within:border-emerald-500 px-3 py-1.5">
              <Search size={16} className="text-emerald-600 dark:text-emerald-300 shrink-0" />
              <input
                type="text"
                value={templateSearch}
                onChange={(e) => setTemplateSearch(e.target.value)}
                placeholder="Search templates (e.g. Science Project, Pitch, Space, Wildlife, Startup)..."
                aria-label="Search presentation templates"
                className="flex-1 min-w-0 bg-transparent text-[13.5px] outline-none py-1 text-slate-900 dark:text-white placeholder:text-slate-400"
              />
              {templateSearch && (
                <button
                  type="button"
                  onClick={() => setTemplateSearch('')}
                  aria-label="Clear template search"
                  className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            {filteredTemplates.length === 0 ? (
              <div className="py-4 text-center text-[13px] text-slate-500">
                No templates matched &ldquo;{templateSearch}&rdquo;. Try Science, Pitch, Space, or Startup.
              </div>
            ) : (
              <div className="flex gap-2.5 overflow-x-auto pb-1 studio-scroll">
                {filteredTemplates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleLoadTemplate(tpl)}
                    className="group shrink-0 w-52 sm:w-56 text-left rounded-xl border border-slate-200 dark:border-white/15 hover:border-emerald-400 overflow-hidden bg-white dark:bg-[#0b1120] transition-all cursor-pointer"
                  >
                    <div
                      className="relative h-20 px-3 py-2 flex flex-col justify-between overflow-hidden"
                      style={{ background: tpl.previewBg }}
                    >
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-white/90">
                        <Layers size={11} />
                        {tpl.slidesCount} Slides · {tpl.category}
                      </span>
                      <div className="text-[14px] font-display font-extrabold text-white truncate">
                        {tpl.emoji} {tpl.title}
                      </div>
                    </div>
                    <div className="p-2.5">
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2 leading-snug">
                        {tpl.description}
                      </p>
                      <span className="mt-1.5 inline-block text-[11px] font-bold text-emerald-700 dark:text-emerald-300 group-hover:underline">
                        Load Deck →
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Main Slide Canvas (16:9 Stage) */}
      <main className="flex-1 flex flex-col items-center justify-center px-3 sm:px-6 py-3 max-w-5xl w-full mx-auto gap-3">
        <div
          ref={stageRef}
          onClick={() => setSelectedTextId(null)}
          style={activeSlide?.bgStyle ? { background: activeSlide.bgStyle } : undefined}
          className="relative w-full aspect-video rounded-2xl overflow-hidden border border-slate-300 dark:border-white/16 bg-white dark:bg-[#0b101d] shadow-[0_24px_70px_rgba(0,0,0,0.16)] dark:shadow-[0_28px_80px_rgba(0,0,0,0.55)] select-none"
        >
          {activeSlide?.imageUrl && (
            <img
              src={activeSlide.imageUrl}
              alt={activeSlide.imageAlt || `Slide ${activeSlideIdx + 1}`}
              draggable={false}
              referrerPolicy="no-referrer"
              onError={(e) => {
                const img = e.currentTarget;
                if (!img.dataset.fallback) {
                  img.dataset.fallback = '1';
                  img.src = buildTopicPosterDataUrl(
                    activeSlide.imageAlt || `Slide ${activeSlideIdx + 1}`,
                    activeSlideIdx
                  );
                }
              }}
              className="absolute inset-0 w-full h-full object-cover pointer-events-none"
            />
          )}

          {/* Design Decorative Overlay */}
          <SlideDecorativeLayer type={activeSlide?.decorative} accent={activeSlide?.accentColor} />

          {/* Subtle legibility gradient when image is present */}
          {activeSlide?.imageUrl && (
            <div
              className="absolute inset-0 pointer-events-none bg-gradient-to-b from-black/15 via-transparent to-black/35"
              aria-hidden="true"
            />
          )}

          {/* Empty state guide when slide is blank */}
          {!activeSlide?.imageUrl && !activeSlide?.bgStyle && activeSlide?.texts.length === 0 && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 text-slate-400 dark:text-slate-500">
              <div className="w-14 h-14 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center mb-3">
                <ImageIcon size={26} />
              </div>
              <p className="font-display text-[17px] sm:text-[20px] font-bold text-slate-700 dark:text-slate-200">
                Blank Slide {activeSlideIdx + 1}
              </p>
              <p className="text-[13px] mt-1 max-w-md">
                Search real photos, pick a theme in <strong>🎨 Designs</strong>, load a full deck from <strong>📑 Templates</strong>, or tap <strong>T Add Text</strong>.
              </p>
            </div>
          )}

          {/* Draggable & Styleable Text Overlays */}
          {activeSlide?.texts.map((t) => {
            const isSel = t.id === selectedTextId;
            return (
              <div
                key={t.id}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedTextId(t.id);
                }}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setSelectedTextId(t.id);
                  dragRef.current = {
                    id: t.id,
                    startX: e.clientX,
                    startY: e.clientY,
                    origXPct: t.xPct,
                    origYPct: t.yPct,
                  };
                }}
                style={{
                  left: `${t.xPct}%`,
                  top: `${t.yPct}%`,
                  color: t.color,
                  textAlign: t.align,
                  transform: 'translate(-50%, -50%)',
                }}
                className={`absolute max-w-[86%] leading-tight cursor-move touch-none transition-shadow whitespace-pre-line ${
                  SIZE_CLASSES[t.size]
                } ${t.bold ? 'font-extrabold' : 'font-medium'} ${
                  t.bgPill
                    ? 'px-3.5 py-1.5 rounded-xl bg-black/62 backdrop-blur-md border border-white/18'
                    : activeSlide?.imageUrl
                    ? 'drop-shadow-[0_4px_16px_rgba(0,0,0,0.85)]'
                    : ''
                } ${isSel ? 'ring-2 ring-emerald-400 ring-offset-1 ring-offset-transparent' : ''}`}
              >
                {t.text || 'Text'}
              </div>
            );
          })}
        </div>

        {/* Inline Text Formatting Bar when a text box is selected */}
        {selectedText && (
          <div className="w-full rounded-2xl bg-white dark:bg-[#0b1120] border border-emerald-400/40 p-3 shadow-lg space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={selectedText.text}
                onChange={(e) => updateSelectedText({ text: e.target.value })}
                placeholder="Type your slide heading or caption..."
                className="flex-1 min-w-[180px] rounded-xl bg-slate-100 dark:bg-white/6 border border-slate-200 dark:border-white/12 px-3 py-2 text-[14px] outline-none focus:border-emerald-400"
              />
              <button
                type="button"
                onClick={() => handleDeleteText(selectedText.id)}
                title="Delete text"
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-500/12 text-rose-600 dark:text-rose-300 border border-rose-400/30 text-[12.5px] font-bold cursor-pointer"
              >
                <Trash2 size={14} />
                <span>Remove</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Size Pills */}
              <div className="inline-flex rounded-xl border border-slate-200 dark:border-white/12 p-0.5 bg-slate-50 dark:bg-white/5">
                {(['sm', 'md', 'lg', 'xl'] as SlideTextSize[]).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => updateSelectedText({ size: sz })}
                    className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold uppercase cursor-pointer ${
                      selectedText.size === sz
                        ? 'bg-emerald-500 text-[#04110b]'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>

              {/* Bold */}
              <button
                type="button"
                onClick={() => updateSelectedText({ bold: !selectedText.bold })}
                className={`p-2 rounded-xl border text-[12px] font-bold cursor-pointer ${
                  selectedText.bold
                    ? 'bg-emerald-500 text-[#04110b] border-emerald-400'
                    : 'border-slate-200 dark:border-white/12'
                }`}
                title="Toggle bold"
              >
                <Bold size={14} />
              </button>

              {/* Align */}
              <div className="inline-flex rounded-xl border border-slate-200 dark:border-white/12 p-0.5 bg-slate-50 dark:bg-white/5">
                {([
                  ['left', AlignLeft],
                  ['center', AlignCenter],
                  ['right', AlignRight],
                ] as Array<[SlideTextAlign, typeof AlignLeft]>).map(([al, Icon]) => (
                  <button
                    key={al}
                    type="button"
                    onClick={() => updateSelectedText({ align: al })}
                    className={`p-1.5 rounded-lg cursor-pointer ${
                      selectedText.align === al
                        ? 'bg-emerald-500 text-[#04110b]'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                    title={`Align ${al}`}
                  >
                    <Icon size={14} />
                  </button>
                ))}
              </div>

              {/* Pill Backdrop Toggle */}
              <button
                type="button"
                onClick={() => updateSelectedText({ bgPill: !selectedText.bgPill })}
                className={`px-2.5 py-1.5 rounded-xl border text-[11.5px] font-bold cursor-pointer ${
                  selectedText.bgPill
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-700 dark:text-emerald-200'
                    : 'border-slate-200 dark:border-white/12 text-slate-600 dark:text-slate-300'
                }`}
              >
                Backdrop
              </button>

              {/* Color Swatches */}
              <div className="flex items-center gap-1.5 pl-1">
                {TEXT_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => updateSelectedText({ color: hex })}
                    aria-label={`Set text color ${hex}`}
                    style={{ backgroundColor: hex }}
                    className={`w-6 h-6 rounded-full border cursor-pointer ${
                      selectedText.color === hex
                        ? 'border-emerald-400 ring-2 ring-emerald-400/50 scale-110'
                        : 'border-slate-400/60'
                    }`}
                  />
                ))}
              </div>
              <span className="text-[11px] text-slate-400 ml-auto hidden sm:inline">
                Drag text anywhere on the slide
              </span>
            </div>
          </div>
        )}

        {/* Quick Next / Previous Slide Controls & Fullscreen Launch Bar */}
        <div className="w-full flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="inline-flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveSlideIdx((cur) => (cur - 1 + slides.length) % slides.length);
                setSelectedTextId(null);
              }}
              disabled={slides.length <= 1}
              className="ms-btn-circuit inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-[12.5px] disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft size={15} />
              <span>Previous</span>
            </button>
            <span className="px-3 py-1.5 rounded-xl bg-black/45 border border-white/15 text-[12px] font-bold tabular-nums text-white">
              {activeSlideIdx + 1} / {slides.length}
            </span>
            <button
              type="button"
              onClick={() => {
                setActiveSlideIdx((cur) => (cur + 1) % slides.length);
                setSelectedTextId(null);
              }}
              disabled={slides.length <= 1}
              className="ms-btn-nebula inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-[12.5px] disabled:opacity-40 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight size={15} />
            </button>
          </div>
          <button
            type="button"
            onClick={handleStartPresentation}
            className="ms-btn-crystal inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[12.5px] cursor-pointer"
          >
            <Play size={14} fill="currentColor" />
            <span>Fullscreen Mode</span>
          </button>
        </div>
      </main>

      {/* Bottom Unlimited Slide Strip with Prominent `+` (Add Slide) Button */}
      <footer className="sticky bottom-0 z-30 border-t border-slate-200 dark:border-white/12 bg-white/88 dark:bg-[#090614]/78 backdrop-blur-2xl px-3 sm:px-5 py-3">
        <div className="max-w-5xl mx-auto flex items-center gap-2.5 overflow-x-auto pb-0.5 studio-scroll">
          {slides.map((sl, idx) => {
            const active = idx === activeSlideIdx;
            return (
              <div key={sl.id} className="relative shrink-0 group">
                <button
                  type="button"
                  onClick={() => {
                    setActiveSlideIdx(idx);
                    setSelectedTextId(null);
                  }}
                  style={sl.bgStyle && !sl.imageUrl ? { background: sl.bgStyle } : undefined}
                  className={`relative w-28 sm:w-32 aspect-video rounded-xl overflow-hidden border-2 transition-all cursor-pointer bg-slate-100 dark:bg-slate-900 ${
                    active
                      ? 'border-emerald-500 shadow-[0_0_18px_rgba(16,185,129,0.35)]'
                      : 'border-slate-300 dark:border-white/15 hover:border-emerald-400/60'
                  }`}
                >
                  {sl.imageUrl ? (
                    <img
                      src={sl.imageUrl}
                      alt={sl.imageAlt || `Slide ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : sl.bgStyle ? (
                    <SlideDecorativeLayer type={sl.decorative} accent={sl.accentColor} />
                  ) : (
                    <span className="text-[11px] font-semibold text-slate-400">Blank</span>
                  )}
                  <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/70 text-white text-[10px] font-bold">
                    {idx + 1}
                  </span>
                  {sl.texts.length > 0 && (
                    <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-emerald-500/90 text-[#04110b] text-[9px] font-black">
                      T×{sl.texts.length}
                    </span>
                  )}
                </button>
                {slides.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteSlide(idx);
                    }}
                    aria-label={`Delete slide ${idx + 1}`}
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center shadow hover:bg-rose-600 cursor-pointer"
                  >
                    <X size={11} />
                  </button>
                )}
              </div>
            );
          })}

          {/* Unlimited `+` (Add Slide) button */}
          <button
            type="button"
            onClick={handleAddSlide}
            aria-label="Add Slide"
            title="Add New Slide"
            className={`shrink-0 w-28 sm:w-32 aspect-video rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-1 font-display text-[12px] font-bold transition-all cursor-pointer ${
              hasContentOnActive
                ? 'border-emerald-400 bg-emerald-500/15 text-emerald-700 dark:text-emerald-200 hover:bg-emerald-500/25 shadow-[0_0_20px_rgba(16,185,129,0.2)]'
                : 'border-slate-300 dark:border-white/20 text-slate-500 dark:text-slate-300 hover:border-emerald-400 hover:text-emerald-600'
            }`}
          >
            <Plus size={22} strokeWidth={2.5} />
            <span>Add Slide</span>
          </button>
        </div>
      </footer>

      {/* Dedicated Full-Screen Auto-Playing Presentation Viewer */}
      {isPresenting && (
        <div
          className="fixed inset-0 z-[100] bg-[#04070f] text-white flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-label="Presentation Player"
        >
          {/* Progress Bar */}
          <div className="h-1 bg-white/15 w-full shrink-0">
            <div
              className="h-full bg-[linear-gradient(90deg,#10b981,#eab308)] transition-all duration-500"
              style={{ width: `${((playIdx + 1) / Math.max(1, slides.length)) * 100}%` }}
            />
          </div>

          {/* Top Bar */}
          <div className="absolute top-4 inset-x-4 z-20 flex items-center justify-between gap-3 pointer-events-none">
            <span className="pointer-events-auto px-3.5 py-1.5 rounded-full bg-black/60 backdrop-blur-md border border-white/18 text-[12.5px] font-bold">
              {deckTitle} · {autoPlayActive ? 'Auto-Playing' : 'Paused'}
            </span>
            <button
              type="button"
              onClick={() => setIsPresenting(false)}
              className="pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-black/65 hover:bg-rose-600/85 backdrop-blur-md border border-white/20 text-[12.5px] font-bold cursor-pointer"
            >
              <X size={15} />
              <span>Exit</span>
            </button>
          </div>

          {/* Slides Stage */}
          <div className="relative flex-1 overflow-hidden">
            {slides.map((sl, idx) => {
              const active = idx === playIdx;
              return (
                <div
                  key={sl.id}
                  style={{
                    background:
                      sl.bgStyle ||
                      'radial-gradient(circle at 30% 25%, #0f172a, #04070f 70%)',
                  }}
                  className={`absolute inset-0 transition-all duration-700 ease-out ${
                    active
                      ? 'opacity-100 scale-100 z-10'
                      : 'opacity-0 scale-105 pointer-events-none z-0'
                  }`}
                >
                  {sl.imageUrl && (
                    <img
                      src={sl.imageUrl}
                      alt={sl.imageAlt || `Slide ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  )}
                  <SlideDecorativeLayer type={sl.decorative} accent={sl.accentColor} />
                  {sl.imageUrl && (
                    <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/45 pointer-events-none" />
                  )}
                  {sl.texts.map((t) => (
                    <div
                      key={t.id}
                      style={{
                        left: `${t.xPct}%`,
                        top: `${t.yPct}%`,
                        color: t.color,
                        textAlign: t.align,
                        transform: 'translate(-50%, -50%)',
                      }}
                      className={`absolute max-w-[85vw] leading-tight whitespace-pre-line ${SIZE_CLASSES[t.size]} ${
                        t.bold ? 'font-extrabold' : 'font-medium'
                      } ${
                        t.bgPill
                          ? 'px-4 py-2 rounded-2xl bg-black/68 backdrop-blur-md border border-white/20'
                          : sl.imageUrl
                          ? 'drop-shadow-[0_6px_24px_rgba(0,0,0,0.85)]'
                          : ''
                      }`}
                    >
                      {t.text}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>

          {/* Playback Dock */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-black/70 backdrop-blur-xl border border-white/20 shadow-2xl">
            <button
              type="button"
              onClick={() => setPlayIdx((cur) => (cur - 1 + slides.length) % slides.length)}
              aria-label="Previous slide"
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/22 flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              type="button"
              onClick={() => setAutoPlayActive((a) => !a)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-bold text-[#04110b] bg-[linear-gradient(135deg,#10b981,#eab308)] cursor-pointer"
            >
              {autoPlayActive ? <Pause size={15} /> : <Play size={15} fill="currentColor" />}
              <span>{autoPlayActive ? 'Pause' : 'Play'}</span>
            </button>

            <button
              type="button"
              onClick={() => setPlayIdx((cur) => (cur + 1) % slides.length)}
              aria-label="Next slide"
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/22 flex items-center justify-center cursor-pointer"
            >
              <ChevronRight size={18} />
            </button>

            <span className="text-[12.5px] font-bold tabular-nums px-1.5 text-slate-200 whitespace-nowrap">
              {playIdx + 1} / {slides.length}
            </span>
          </div>
        </div>
      )}

      {/* Share & Scan QR Modal (reuses existing short-URL PublishModal) */}
      <PublishModal
        open={publishOpen}
        onClose={() => setPublishOpen(false)}
        title={deckTitle || 'Presentation'}
        mode="presentation"
        html={exportedDeckHtml}
        existingPublished={publishedProject}
        onPublishedChange={(proj) => setPublishedProject(proj)}
      />

      {/* Subtle Toast Notification */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-28 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 rounded-full bg-slate-900/95 text-white border border-emerald-400/40 text-[12.5px] font-semibold shadow-xl pointer-events-none"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
};
