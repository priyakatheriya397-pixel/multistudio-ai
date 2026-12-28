import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Lightbulb,
  Menu,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  SPORTS_CATEGORIES,
  SPORTS_ITEMS,
  SportsCategory,
  SportsItem,
} from '../../studio/sportsData';
import { playCricketBatCrack } from '../../studio/exploreAudio';
import { RealPhotoImg } from './RealPhotoImg';

interface ExploreSportsPageProps {
  onGoHome: () => void;
}

export const ExploreSportsPage: React.FC<ExploreSportsPageProps> = ({ onGoHome }) => {
  const [showIntro, setShowIntro] = useState(true);
  const [impactHit, setImpactHit] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<SportsCategory>('cricket');
  const [selectedItem, setSelectedItem] = useState<SportsItem | null>(null);

  // Play bat-hitting-ball crisp wooden "CRACK!" intro synced with bat swing animation
  useEffect(() => {
    playCricketBatCrack();
    const hitTimer = window.setTimeout(() => {
      setImpactHit(true);
    }, 560);
    const doneTimer = window.setTimeout(() => {
      setShowIntro(false);
    }, 2050);
    return () => {
      window.clearTimeout(hitTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  const currentCat = useMemo(
    () => SPORTS_CATEGORIES.find((c) => c.id === activeCategory) || SPORTS_CATEGORIES[0],
    [activeCategory]
  );

  const visibleItems = useMemo(
    () => SPORTS_ITEMS.filter((it) => it.category === activeCategory),
    [activeCategory]
  );

  const handleSelectCategory = (cat: SportsCategory) => {
    setActiveCategory(cat);
    setSelectedItem(null);
    setMenuOpen(false);
    window.scrollTo(0, 0);
  };

  // Full-screen 2-second Bat-Hitting-Ball Intro Splash
  if (showIntro) {
    return (
      <div
        onClick={() => setShowIntro(false)}
        className="fixed inset-0 z-[100] bg-white flex flex-col items-center justify-center px-6 cursor-pointer select-none overflow-hidden"
      >
        <div className="relative w-72 h-56 flex items-center justify-center mb-3">
          {/* Animated Cricket Bat & Ball SVG */}
          <svg viewBox="0 0 280 200" className="w-full h-full">
            {/* Pitch strip accent */}
            <ellipse cx="140" cy="172" rx="95" ry="12" fill="#e2e8f0" />

            {/* Impact starburst flash right at contact */}
            {impactHit && (
              <g transform="translate(152, 108)">
                <circle r="38" fill="#fef08a" opacity="0.65">
                  <animate attributeName="r" values="8;52;42" dur="0.45s" fill="freeze" />
                  <animate attributeName="opacity" values="1;0.45;0" dur="0.65s" fill="freeze" />
                </circle>
                {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                  <line
                    key={deg}
                    x1="14"
                    y1="0"
                    x2="42"
                    y2="0"
                    stroke="#f59e0b"
                    strokeWidth="4"
                    strokeLinecap="round"
                    transform={`rotate(${deg})`}
                  />
                ))}
              </g>
            )}

            {/* Swinging wooden cricket bat */}
            <g transform="translate(105, 58)">
              <g>
                {/* Handle */}
                <rect x="-5" y="-28" width="10" height="44" rx="4" fill="#0f172a" />
                <rect x="-5" y="-28" width="10" height="12" rx="4" fill="#10b981" />
                {/* Blade */}
                <path
                  d="M-14 14 L14 14 L12 96 Q0 104 -12 96 Z"
                  fill="#e5b887"
                  stroke="#9a6735"
                  strokeWidth="2.5"
                />
                <line x1="0" y1="16" x2="0" y2="94" stroke="#c08d58" strokeWidth="2.5" />
                <animateTransform
                  attributeName="transform"
                  type="rotate"
                  values="50 0 0; -22 0 0; -68 0 0"
                  keyTimes="0; 0.3; 1"
                  dur="1.15s"
                  fill="freeze"
                />
              </g>
            </g>

            {/* Incoming -> launched red leather cricket ball */}
            <g>
              <circle cx="0" cy="0" r="14" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2" />
              <path d="M-12 -4 Q0 4 12 -4" fill="none" stroke="#fecaca" strokeWidth="2" strokeDasharray="3 2" />
              <animateMotion
                dur="1.45s"
                fill="freeze"
                keyTimes="0; 0.4; 1"
                path="M262 128 L152 108 L268 18"
              />
            </g>
          </svg>

          {impactHit && (
            <span className="absolute -top-2 right-6 px-3.5 py-1 rounded-full bg-amber-400 text-slate-950 text-[16px] font-black tracking-wider shadow-lg animate-bounce">
              CRACK!
            </span>
          )}
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-black tracking-tight text-slate-900">
          Explore Sports
        </h1>
        <p className="text-[14px] font-semibold text-emerald-700 mt-1.5">
          Bats, rules & game guides
        </p>
        <span className="text-[11.5px] font-medium text-slate-400 mt-5">
          Tap anywhere to skip
        </span>
      </div>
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
            aria-label="Open Sports Menu"
            className="inline-flex items-center justify-center w-10 h-10 rounded-xl border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
          >
            <Menu size={20} />
          </button>
        </div>
      </header>

      {/* Slide-Over Pure-White Sports Menu Drawer */}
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
                  🏏
                </span>
                <span className="text-[16px] font-extrabold text-slate-900">
                  Explore Sports
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close Sports Menu"
                className="w-9 h-9 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <nav aria-label="Sports categories" className="mt-4 flex flex-col gap-1.5">
              {SPORTS_CATEGORIES.map((cat) => {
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
          /* Clean Meesho-Style 2-Column Mobile / 4-Column Desktop Card Grid */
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
                  </div>

                  <div className="p-3 flex-1 flex flex-col gap-1">
                    <h2 className="text-[14px] font-extrabold text-slate-900 leading-snug line-clamp-1">
                      {item.name}
                    </h2>
                    <p className="text-[12px] text-slate-500 leading-snug line-clamp-2">
                      {item.brandOrType}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </>
        ) : (
          /* Clean Pure-White Sports & Brand Detail Page */
          <article className="max-w-3xl mx-auto pb-10 space-y-5">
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

            <div className="space-y-1">
              <h2 className="text-[24px] sm:text-[28px] font-black text-slate-900 flex items-center gap-2">
                <span>{selectedItem.emoji}</span>
                <span>{selectedItem.name}</span>
              </h2>
              <p className="text-[14.5px] font-medium text-slate-600">
                {selectedItem.brandOrType}
              </p>
            </div>

            {/* Quick Info Strip */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <Users size={13} className="text-emerald-600" />
                  <span>Players / Format</span>
                </div>
                <p className="text-[13.5px] font-bold text-slate-900 mt-1">
                  {selectedItem.players}
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <ShieldCheck size={13} className="text-sky-600" />
                  <span>Equipment Spec</span>
                </div>
                <p className="text-[13.5px] font-bold text-slate-900 mt-1">
                  {selectedItem.equipment}
                </p>
              </div>
            </div>

            {/* Overview */}
            <div className="p-4 rounded-2xl bg-white border border-slate-200">
              <h3 className="text-[14.5px] font-extrabold text-slate-900">Overview</h3>
              <p className="text-[14px] text-slate-600 leading-relaxed mt-1.5">
                {selectedItem.overview}
              </p>
            </div>

            {/* Rules */}
            <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2.5">
              <h3 className="text-[14.5px] font-extrabold text-slate-900">
                Key Rules & Standards
              </h3>
              <ul className="space-y-2">
                {selectedItem.rules.map((rule, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-[13.5px] text-slate-700 leading-relaxed">
                    <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Playing Guide */}
            <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2.5">
              <h3 className="text-[14.5px] font-extrabold text-slate-900">
                Playing & Care Guide
              </h3>
              <ul className="space-y-2">
                {selectedItem.playingGuide.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-[13.5px] text-slate-700 leading-relaxed">
                    <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Brand Details */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3">
              <Award size={18} className="text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <div className="text-[12px] font-extrabold uppercase tracking-wider text-slate-600">
                  Brand & Heritage
                </div>
                <p className="text-[13.5px] text-slate-800 leading-relaxed mt-0.5">
                  {selectedItem.brandDetails}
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
