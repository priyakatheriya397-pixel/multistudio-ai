import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Droplets,
  Gamepad2,
  Lightbulb,
  Menu,
  Sprout,
  Sun,
  X,
} from 'lucide-react';
import {
  FARMING_CATEGORIES,
  FARMING_ITEMS,
  FarmingCategory,
  FarmingItem,
} from '../../studio/farmingData';
import { playTractorStartAndRev } from '../../studio/exploreAudio';
import { RealPhotoImg } from './RealPhotoImg';
import { FarmingGrowGame } from './FarmingGrowGame';

interface ExploreFarmingPageProps {
  onGoHome: () => void;
}

export const ExploreFarmingPage: React.FC<ExploreFarmingPageProps> = ({ onGoHome }) => {
  const [showIntro, setShowIntro] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<FarmingCategory>('vegetables');
  const [selectedItem, setSelectedItem] = useState<FarmingItem | null>(null);
  const [playingItem, setPlayingItem] = useState<FarmingItem | null>(null);

  // Play realistic diesel tractor start & rev sound for 2-second intro splash
  useEffect(() => {
    playTractorStartAndRev();
    const timer = window.setTimeout(() => {
      setShowIntro(false);
    }, 2050);
    return () => window.clearTimeout(timer);
  }, []);

  const currentCat = useMemo(
    () => FARMING_CATEGORIES.find((c) => c.id === activeCategory) || FARMING_CATEGORIES[0],
    [activeCategory]
  );

  const visibleItems = useMemo(
    () => FARMING_ITEMS.filter((it) => it.category === activeCategory),
    [activeCategory]
  );

  const handleSelectCategory = (cat: FarmingCategory) => {
    setActiveCategory(cat);
    setSelectedItem(null);
    setPlayingItem(null);
    setMenuOpen(false);
    window.scrollTo(0, 0);
  };

  // Full-screen 2-second Tractor Sound Intro Splash
  if (showIntro) {
    return (
      <div
        onClick={() => setShowIntro(false)}
        className="fixed inset-0 z-[100] bg-white flex flex-col items-center justify-center px-6 cursor-pointer select-none"
      >
        <div className="relative flex items-center justify-center mb-5">
          {/* Exhaust puff rings */}
          <span className="absolute -top-8 -left-4 w-7 h-7 rounded-full bg-slate-300/70 animate-ping" />
          <span className="absolute -top-12 left-4 w-5 h-5 rounded-full bg-slate-200/80 animate-bounce" />
          {/* Bold animated tractor emblem */}
          <div className="w-28 h-28 rounded-3xl bg-[linear-gradient(135deg,#10b981,#eab308)] shadow-[0_20px_50px_rgba(16,185,129,0.35)] flex items-center justify-center animate-bounce">
            <span className="text-6xl leading-none" aria-hidden="true">
              🚜
            </span>
          </div>
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-black tracking-tight text-slate-900">
          Explore Farming
        </h1>
        <p className="text-[14px] font-semibold text-emerald-700 mt-1.5">
          Diesel engine starting...
        </p>

        {/* Revving RPM bar */}
        <div className="w-56 h-2 rounded-full bg-slate-100 border border-slate-200 overflow-hidden mt-6">
          <div className="h-full w-full bg-[linear-gradient(90deg,#10b981,#eab308,#ef4444)] animate-pulse origin-left" />
        </div>

        <span className="text-[11.5px] font-medium text-slate-400 mt-5">
          Tap anywhere to skip
        </span>
      </div>
    );
  }

  // Interactive Step-by-Step Grow Game view
  if (playingItem) {
    return (
      <FarmingGrowGame
        item={playingItem}
        onBack={() => setPlayingItem(null)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Clean Pure-White Top Header with single ☰ Menu */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 h-15 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              if (selectedItem) {
                setSelectedItem(null);
                window.scrollTo(0, 0);
              } else {
                onGoHome();
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[13.5px] font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft size={16} />
            <span>{selectedItem ? 'Back' : 'Home'}</span>
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <span className="text-lg leading-none" aria-hidden="true">
              {selectedItem ? selectedItem.emoji : currentCat.emoji}
            </span>
            <h1 className="text-[15.5px] font-extrabold text-slate-900 truncate">
              {selectedItem ? selectedItem.name : currentCat.label}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open Farming Menu"
            className="inline-flex items-center justify-center w-10 h-10 rounded-xl border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
          >
            <Menu size={20} />
          </button>
        </div>
      </header>

      {/* Slide-Over Pure-White Farming Menu Drawer (All Categories Exclusively Here) */}
      <div
        className={`fixed inset-0 z-50 transition-opacity duration-200 ${
          menuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden={!menuOpen}
      >
        <div
          className="absolute inset-0 bg-slate-900/35 backdrop-blur-[2px]"
          onClick={() => setMenuOpen(false)}
        />
        <aside
          className={`absolute top-0 right-0 bottom-0 w-72 max-w-[84vw] bg-white border-l border-slate-200 shadow-2xl p-5 flex flex-col justify-between transition-transform duration-200 ${
            menuOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <span className="text-2xl leading-none" aria-hidden="true">
                  🚜
                </span>
                <span className="text-[16px] font-extrabold text-slate-900">
                  Explore Farming
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close Farming Menu"
                className="w-9 h-9 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <nav aria-label="Farming categories" className="mt-4 flex flex-col gap-1.5">
              {FARMING_CATEGORIES.map((cat) => {
                const isActive = cat.id === activeCategory;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleSelectCategory(cat.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl text-left text-[15px] font-bold transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'text-slate-800 hover:bg-slate-100 border border-transparent'
                    }`}
                  >
                    <span className="text-xl leading-none">{cat.emoji}</span>
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onGoHome();
            }}
            className="w-full py-3 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[14px] font-bold text-slate-700 flex items-center justify-center gap-2 cursor-pointer"
          >
            <ArrowLeft size={16} />
            <span>Exit to Home</span>
          </button>
        </aside>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-5 py-4 sm:py-6">
        {!selectedItem ? (
          /* Clean Meesho-Style 2-Column Mobile / 4-Column Desktop Visual Card Grid */
          <>
            <div className="mb-4 px-1">
              <p className="text-[13px] font-medium text-slate-500">
                {currentCat.description}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 pb-8">
              {visibleItems.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedItem(item);
                    window.scrollTo(0, 0);
                  }}
                  className="group text-left bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-[0_2px_10px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_28px_rgba(15,23,42,0.09)] hover:border-emerald-300 transition-all flex flex-col cursor-pointer"
                >
                  <div className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden">
                    <RealPhotoImg
                      directUrl={item.imageUrl}
                      query={item.imageQuery}
                      alt={item.name}
                      emoji={item.emoji}
                      accentColor={item.accentColor}
                      fallbackIndex={idx}
                      loading="eager"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-white/92 backdrop-blur text-slate-800 text-[10.5px] font-bold shadow-sm">
                      {item.badge}
                    </span>
                    {item.playableGame && (
                      <span
                        title="Play Grow Game"
                        className="absolute bottom-2 right-2 w-7 h-7 rounded-full bg-white/95 border border-emerald-200 flex items-center justify-center text-[13px] shadow-sm"
                      >
                        🎮
                      </span>
                    )}
                  </div>

                  <div className="p-3 flex-1 flex flex-col gap-1">
                    <h2 className="text-[14px] font-extrabold text-slate-900 leading-snug line-clamp-1">
                      {item.name}
                    </h2>
                    <p className="text-[12px] text-slate-500 leading-snug line-clamp-2">
                      {item.subtitle}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </>
        ) : (
          /* Clean Pure-White Item Detail Page */
          <article className="max-w-3xl mx-auto pb-10 space-y-5">
            {/* Hero Image */}
            <div className="relative aspect-[16/10] w-full rounded-3xl overflow-hidden border border-slate-200 bg-slate-100 shadow-sm">
              <RealPhotoImg
                directUrl={selectedItem.imageUrl}
                query={selectedItem.imageQuery}
                alt={selectedItem.name}
                emoji={selectedItem.emoji}
                accentColor={selectedItem.accentColor}
                loading="eager"
                className="w-full h-full object-cover"
              />
              <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-white/95 text-slate-900 text-[12px] font-bold shadow-sm">
                {selectedItem.badge}
              </span>
            </div>

            {/* Title & Subtitle */}
            <div className="space-y-1">
              <h2 className="text-[24px] sm:text-[28px] font-black text-slate-900 flex items-center gap-2">
                <span>{selectedItem.emoji}</span>
                <span>{selectedItem.name}</span>
              </h2>
              <p className="text-[14.5px] text-slate-600">{selectedItem.subtitle}</p>
            </div>

            {/* Prominent Top Play Game Button */}
            {selectedItem.playableGame && (
              <button
                type="button"
                onClick={() => setPlayingItem(selectedItem)}
                className="w-full py-4 px-5 rounded-2xl text-[15.5px] font-extrabold text-[#04110b] bg-[linear-gradient(135deg,#10b981,#eab308)] hover:brightness-105 active:scale-[0.99] shadow-[0_10px_26px_rgba(16,185,129,0.28)] transition-all flex items-center justify-center gap-2.5 cursor-pointer"
              >
                <Gamepad2 size={20} />
                <span>🎮 Play Game (Grow Step-by-Step)</span>
              </button>
            )}

            {/* Quick Info Cards */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <Calendar size={13} className="text-emerald-600" />
                  <span>{selectedItem.category === 'machines' ? 'Best For' : 'Season'}</span>
                </div>
                <p className="text-[13.5px] font-bold text-slate-900 mt-1">
                  {selectedItem.season}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <Clock size={13} className="text-amber-600" />
                  <span>{selectedItem.category === 'machines' ? 'Engine / Spec' : 'Duration'}</span>
                </div>
                <p className="text-[13.5px] font-bold text-slate-900 mt-1">
                  {selectedItem.duration}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <Droplets size={13} className="text-sky-600" />
                  <span>{selectedItem.category === 'machines' ? 'System' : 'Water'}</span>
                </div>
                <p className="text-[13.5px] font-bold text-slate-900 mt-1">
                  {selectedItem.water}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <Sun size={13} className="text-orange-500" />
                  <span>{selectedItem.category === 'machines' ? 'Feature' : 'Sunlight'}</span>
                </div>
                <p className="text-[13.5px] font-bold text-slate-900 mt-1">
                  {selectedItem.sunlight}
                </p>
              </div>
            </div>

            {/* Soil / Use Line */}
            <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200">
              <div className="flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-wider text-emerald-800">
                <Sprout size={15} />
                <span>{selectedItem.category === 'machines' ? 'Primary Field Use' : 'Best Soil / Substrate'}</span>
              </div>
              <p className="text-[14px] font-semibold text-slate-800 mt-1">
                {selectedItem.soil}
              </p>
            </div>

            {/* Guide Sections */}
            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-white border border-slate-200">
                <h3 className="text-[14.5px] font-extrabold text-slate-900">
                  {selectedItem.category === 'machines' ? '1. How It Works' : '1. Sowing & Planting'}
                </h3>
                <p className="text-[14px] text-slate-600 leading-relaxed mt-1.5">
                  {selectedItem.sowing}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-slate-200">
                <h3 className="text-[14.5px] font-extrabold text-slate-900">
                  {selectedItem.category === 'machines' ? '2. Care & Maintenance' : '2. Daily Care & Nutrition'}
                </h3>
                <p className="text-[14px] text-slate-600 leading-relaxed mt-1.5">
                  {selectedItem.care}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-slate-200">
                <h3 className="text-[14.5px] font-extrabold text-slate-900">
                  {selectedItem.category === 'machines' ? '3. Field Performance' : '3. Harvesting Guide'}
                </h3>
                <p className="text-[14px] text-slate-600 leading-relaxed mt-1.5">
                  {selectedItem.harvest}
                </p>
              </div>
            </div>

            {/* Pro Tip */}
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3">
              <Lightbulb size={18} className="text-amber-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-[12px] font-extrabold uppercase tracking-wider text-amber-800">
                  Pro Tip
                </div>
                <p className="text-[13.5px] text-amber-950 leading-relaxed mt-0.5">
                  {selectedItem.proTip}
                </p>
              </div>
            </div>
          </article>
        )}
      </main>
    </div>
  );
};
