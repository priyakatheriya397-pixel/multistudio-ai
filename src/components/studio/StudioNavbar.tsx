import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Brain,
  Check,
  Eye,
  Gamepad2,
  Globe,
  Home,
  Hourglass,
  Info,
  LayoutGrid,
  LogIn,
  LogOut,
  Mail,
  Moon,
  Presentation,
  ScanLine,
  Share2,
  Sprout,
  Sun,
  Trophy,
  UserCheck,
  X,
} from 'lucide-react';
import { BrandEmblem } from './BrandEmblem';
import { formatFirebaseAuthError, useStudioAuth } from './AuthContext';
import { AccentGemSwitcher } from './AccentGemSwitcher';

export type ActivePage =
  | 'home'
  | 'create-hub'
  | 'website'
  | 'app'
  | 'presentation'
  | 'draw-to-game'
  | 'game'
  | 'play-game'
  | 'farming'
  | 'sports'
  | 'quiz'
  | 'time-machine'
  | 'creator'
  | 'about'
  | 'contact';

interface StudioNavbarProps {
  activePage: ActivePage;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onSelectPage: (page: ActivePage) => void;
}

/** Sleek compact icon-only geometric 3-line menu emblem (no text label). */
const CompactMenuIcon: React.FC<{ open: boolean }> = ({ open }) => (
  <svg
    viewBox="0 0 24 24"
    className={`w-5 h-5 transition-transform duration-300 ${open ? 'rotate-90' : 'rotate-0'}`}
    fill="none"
    aria-hidden="true"
  >
    {open ? (
      <>
        <line x1="6" y1="6" x2="18" y2="18" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round" />
        <line x1="18" y1="6" x2="6" y2="18" stroke="#67e8f9" strokeWidth="2.1" strokeLinecap="round" />
      </>
    ) : (
      <>
        <line x1="4" y1="6.5" x2="20" y2="6.5" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
        <line x1="4" y1="12" x2="20" y2="12" stroke="#67e8f9" strokeWidth="2" strokeLinecap="round" />
        <line x1="7" y1="17.5" x2="17" y2="17.5" stroke="#fde047" strokeWidth="2" strokeLinecap="round" />
      </>
    )}
  </svg>
);

export const StudioNavbar: React.FC<StudioNavbarProps> = ({
  activePage,
  theme,
  onToggleTheme,
  onSelectPage,
}) => {
  const { user, profile, authReady, isGuest, openAuthModal, signInWithGoogle, signOutUser } =
    useStudioAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const accountRef = useRef<HTMLDivElement | null>(null);
  const menuWrapRef = useRef<HTMLDivElement | null>(null);
  const shareTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (shareTimerRef.current) window.clearTimeout(shareTimerRef.current);
    };
  }, []);

  const handleQuickShare = async () => {
    const shareUrl = window.location.href;
    const shareData = {
      title: 'MULTI STUDIO',
      text: 'Explore MULTI STUDIO — AI Websites, Apps, Games, Space Bot & Solve Quiz Challenge!',
      url: shareUrl,
    };
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        if ((err as DOMException)?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareCopied(true);
      if (shareTimerRef.current) window.clearTimeout(shareTimerRef.current);
      shareTimerRef.current = window.setTimeout(() => setShareCopied(false), 2000);
    } catch {
      // Fallback copy via temporary textarea
      try {
        const ta = document.createElement('textarea');
        ta.value = shareUrl;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        setShareCopied(true);
        if (shareTimerRef.current) window.clearTimeout(shareTimerRef.current);
        shareTimerRef.current = window.setTimeout(() => setShareCopied(false), 2000);
      } catch {
        // ignore clipboard failure
      }
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setAccountOpen(false);
      }
    };
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        if (!target?.closest('[data-account-trigger="true"]')) {
          setAccountOpen(false);
        }
      }
      if (menuWrapRef.current && !menuWrapRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDocClick);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDocClick);
    };
  }, []);

  const displayName = isGuest
    ? 'Guest'
    : profile?.displayName || user?.displayName || user?.email?.split('@')[0] || 'Account';
  const avatarInitial = displayName.charAt(0).toUpperCase();
  const showProfileBadge = authReady && (Boolean(user) || isGuest);

  const handlePick = (page: ActivePage) => {
    setMenuOpen(false);
    onSelectPage(page);
  };

  const handleGoogleFromMenu = () => {
    setMenuOpen(false);
    void signInWithGoogle().catch((err) => {
      openAuthModal(formatFirebaseAuthError(err));
    });
  };

  const handleJumpToVisitorsViews = () => {
    setMenuOpen(false);
    window.dispatchEvent(new CustomEvent('multi-studio:visitors-active'));
    if (activePage !== 'home') {
      onSelectPage('home');
      window.setTimeout(() => {
        document
          .getElementById('visitors-views-section')
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 150);
    } else {
      document
        .getElementById('visitors-views-section')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleOpenSpaceBot = () => {
    setMenuOpen(false);
    window.dispatchEvent(new CustomEvent('multi-studio:open-spacebot'));
  };

  const primaryItems: Array<{
    key: string;
    label: string;
    subtitle: string;
    icon: React.ElementType;
    texture: string;
    accent: string;
    badge?: string;
    active?: boolean;
    onClick: () => void;
  }> = [
    {
      key: 'home',
      label: 'Home',
      subtitle: 'Studio Command Center',
      icon: Home,
      texture: 'ms-btn-crystal',
      accent: 'text-emerald-300',
      active: activePage === 'home',
      onClick: () => handlePick('home'),
    },
    {
      key: 'website',
      label: 'Create Website',
      subtitle: 'AI HTML5 & Responsive Preview',
      icon: Globe,
      texture: 'ms-btn-nebula',
      accent: 'text-cyan-300',
      active: activePage === 'website',
      onClick: () => handlePick('website'),
    },
    {
      key: 'app',
      label: 'Create App',
      subtitle: 'Interactive Mobile-Ready PWA',
      icon: LayoutGrid,
      texture: 'ms-btn-circuit',
      accent: 'text-violet-300',
      active: activePage === 'app',
      onClick: () => handlePick('app'),
    },
    {
      key: 'presentation',
      label: 'Create Presentation',
      subtitle: 'AI 5-Slide Deck & Fullscreen Mode',
      icon: Presentation,
      texture: 'ms-btn-titanium',
      accent: 'text-amber-300',
      active: activePage === 'presentation',
      onClick: () => handlePick('presentation'),
    },
    {
      key: 'draw-to-game',
      label: 'Draw to Game',
      subtitle: 'Camera Sketch Scanner to Play',
      icon: ScanLine,
      texture: 'ms-btn-nebula',
      accent: 'text-cyan-300',
      badge: 'NEW',
      active: activePage === 'draw-to-game',
      onClick: () => handlePick('draw-to-game'),
    },
    {
      key: 'spacebot',
      label: 'Space Bot',
      subtitle: 'Unlimited Multi-Turn AI Assistant',
      icon: Bot,
      texture: 'ms-btn-circuit',
      accent: 'text-sky-300',
      onClick: handleOpenSpaceBot,
    },
    {
      key: 'farming',
      label: 'Explore Farming',
      subtitle: 'Real Crop Photography & Guides',
      icon: Sprout,
      texture: 'ms-btn-crystal',
      accent: 'text-emerald-300',
      active: activePage === 'farming',
      onClick: () => handlePick('farming'),
    },
    {
      key: 'sports',
      label: 'Sports',
      subtitle: 'Live Sports Visual Encyclopedia',
      icon: Trophy,
      texture: 'ms-btn-titanium',
      accent: 'text-amber-300',
      active: activePage === 'sports',
      onClick: () => handlePick('sports'),
    },
    {
      key: 'visitors',
      label: 'Visitors & Views',
      subtitle: 'Analytics & Admin PIN Unlock',
      icon: Eye,
      texture: 'ms-btn-nebula',
      accent: 'text-cyan-300',
      onClick: handleJumpToVisitorsViews,
    },
  ];

  const utilityItems: Array<{
    key: string;
    label: string;
    icon: React.ElementType;
    texture: string;
    active?: boolean;
    onClick: () => void;
  }> = [
    {
      key: 'play-game',
      label: 'Play Game',
      icon: Gamepad2,
      texture: 'ms-btn-circuit',
      active: activePage === 'play-game',
      onClick: () => handlePick('play-game'),
    },
    {
      key: 'creator',
      label: 'About Creator',
      icon: UserCheck,
      texture: 'ms-btn-titanium',
      active: activePage === 'creator',
      onClick: () => handlePick('creator'),
    },
    {
      key: 'about',
      label: 'About',
      icon: Info,
      texture: 'ms-btn-crystal',
      active: activePage === 'about',
      onClick: () => handlePick('about'),
    },
    {
      key: 'contact',
      label: 'Contact',
      icon: Mail,
      texture: 'ms-btn-titanium',
      active: activePage === 'contact',
      onClick: () => handlePick('contact'),
    },
  ];

  return (
    <header className="sticky top-0 left-0 right-0 z-50 bg-white/82 dark:bg-[#060912]/78 backdrop-blur-2xl border-b border-slate-200/80 dark:border-white/[0.12] shadow-[0_10px_36px_rgba(15,23,42,0.06)] dark:shadow-[0_18px_50px_rgba(0,0,0,0.58)]">
      {/* Subtle Animated Executive Aurora Glow behind Header */}
      <div
        aria-hidden="true"
        className="ms-aurora-mesh pointer-events-none absolute -inset-x-10 -top-6 -bottom-2 opacity-65 dark:opacity-80 overflow-hidden"
      />

      {/* Single Clean Top Header Row — Brand on left, Compact Controls + Icon-Only Menu in top corner */}
      <div className="relative z-10 max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-5">
        <button
          type="button"
          onClick={() => handlePick('home')}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 group cursor-pointer"
        >
          <BrandEmblem
            size={32}
            className="drop-shadow-[0_0_16px_rgba(16,185,129,0.55)] transition-transform duration-300 group-hover:scale-105"
          />
          <span className="font-display text-[16px] sm:text-[19.5px] font-extrabold tracking-[0.06em] text-slate-900 dark:text-white whitespace-nowrap">
            MULTI STUDIO
          </span>
          <span
            aria-hidden="true"
            className="animate-ms-dance-m font-display text-[16.5px] sm:text-[19px] font-black leading-none bg-gradient-to-tr from-emerald-400 via-cyan-300 to-amber-300 bg-clip-text text-transparent"
          >
            M
          </span>
        </button>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <AccentGemSwitcher />

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-slate-300/80 dark:border-white/[0.14] bg-white/80 dark:bg-white/[0.06] text-slate-700 dark:text-slate-100 hover:text-emerald-600 dark:hover:text-emerald-300 hover:border-emerald-500/45 transition-all duration-300 hover:-translate-y-0.5 cursor-pointer"
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          {authReady && !showProfileBadge && (
            <button
              type="button"
              onClick={() => openAuthModal()}
              title="Continue with Google or Email"
              className="ms-btn-titanium inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 h-9 rounded-xl text-[12px] sm:text-[12.5px] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn size={14} className="text-amber-300" />
              <span className="hidden sm:inline">Sign In</span>
            </button>
          )}

          {showProfileBadge && (
            <div ref={accountRef} className="relative">
              <button
                type="button"
                data-account-trigger="true"
                onClick={() => setAccountOpen((v) => !v)}
                aria-label="Account menu"
                className="inline-flex items-center gap-1.5 sm:gap-2 pl-1 pr-1.5 sm:pl-1.5 sm:pr-2.5 py-1 rounded-full border border-slate-300/80 dark:border-white/[0.16] bg-white/85 dark:bg-white/[0.06] hover:border-emerald-400/70 transition-all duration-300 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {user?.photoURL && !isGuest ? (
                  <img
                    src={user.photoURL}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-full object-cover"
                  />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-[linear-gradient(135deg,#10b981,#eab308)] text-[#04110b] text-[11px] font-extrabold flex items-center justify-center">
                    {avatarInitial}
                  </span>
                )}
                <span className="hidden sm:inline max-w-[96px] truncate text-[12.5px] font-semibold text-slate-800 dark:text-slate-100">
                  {displayName}
                </span>
              </button>

              {accountOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white/95 dark:bg-[#0b1020]/95 backdrop-blur-2xl border border-slate-200 dark:border-white/[0.14] shadow-[0_20px_50px_rgba(0,0,0,0.45)] p-2 z-50">
                  <div className="px-3 py-2 border-b border-slate-100 dark:border-white/[0.08]">
                    <div className="text-[13px] font-bold text-slate-900 dark:text-white truncate">
                      {displayName}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {isGuest ? 'Guest session' : user?.email || 'Signed in'}
                    </div>
                  </div>
                  {isGuest && (
                    <button
                      type="button"
                      onClick={() => {
                        setAccountOpen(false);
                        openAuthModal();
                      }}
                      className="mt-1 w-full flex items-center gap-2 px-3 py-2 rounded-xl text-[12.5px] font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-500/12 transition-colors cursor-pointer"
                    >
                      <LogIn size={14} />
                      <span>Sign In with Account</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      void signOutUser();
                    }}
                    className="mt-1 w-full flex items-center gap-2 px-3 py-2 rounded-xl text-[12.5px] font-semibold text-rose-600 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/12 transition-colors cursor-pointer"
                  >
                    <LogOut size={14} />
                    <span>{isGuest ? 'Switch Account' : 'Sign Out'}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Quick Share Icon Button beside the Corner Menu */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => void handleQuickShare()}
              aria-label={shareCopied ? 'Link copied' : 'Share MULTI STUDIO'}
              title={shareCopied ? 'Link copied' : 'Share'}
              className={`inline-flex items-center justify-center w-9 h-9 rounded-xl border transition-all duration-300 hover:-translate-y-0.5 cursor-pointer ${
                shareCopied
                  ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-300'
                  : 'border-slate-300/80 dark:border-white/[0.14] bg-white/80 dark:bg-white/[0.06] text-slate-700 dark:text-slate-100 hover:text-cyan-600 dark:hover:text-cyan-300 hover:border-cyan-400/55'
              }`}
            >
              {shareCopied ? <Check size={16} /> : <Share2 size={16} />}
            </button>
            {shareCopied && (
              <span
                role="status"
                className="pointer-events-none absolute right-0 top-[calc(100%+6px)] px-2 py-0.5 rounded-md bg-emerald-500 text-[#04110b] text-[10px] font-bold whitespace-nowrap shadow-lg"
              >
                Link copied
              </span>
            )}
          </div>

          {/* Compact Icon-Only Corner Menu Button (NO text label) */}
          <div ref={menuWrapRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-haspopup="true"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              title="Navigation"
              className="ms-btn-nebula inline-flex items-center justify-center w-10 h-10 rounded-xl cursor-pointer shrink-0 shadow-[0_6px_22px_rgba(34,211,238,0.28)]"
            >
              <CompactMenuIcon open={menuOpen} />
            </button>

            {/* Futuristic Glassmorphism Corner Dropdown Drawer */}
            {menuOpen && (
              <div
                role="menu"
                aria-label="MULTI STUDIO Navigation Menu"
                className="animate-ms-modal-in fixed sm:absolute right-3 sm:right-0 top-[64px] sm:top-[calc(100%+12px)] w-[calc(100vw-24px)] sm:w-[660px] max-w-[calc(100vw-24px)] max-h-[calc(100vh-84px)] overflow-y-auto studio-scroll rounded-3xl bg-[#070b16]/94 backdrop-blur-2xl border border-cyan-400/35 shadow-[0_32px_90px_rgba(0,0,0,0.72),0_0_40px_rgba(34,211,238,0.16)] p-4 sm:p-5 z-[80]"
              >
                <div className="flex items-center justify-between gap-3 pb-3 mb-4 border-b border-white/[0.1]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <BrandEmblem size={26} />
                    <div className="min-w-0">
                      <div className="font-display text-[14px] font-bold tracking-[0.06em] text-white truncate">
                        MULTI STUDIO
                      </div>
                      <div className="text-[11px] text-cyan-200/80">
                        Launch any AI studio, game, or explorer
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMenuOpen(false)}
                    aria-label="Close"
                    className="w-8 h-8 rounded-xl border border-white/15 bg-white/[0.06] text-slate-200 hover:text-white hover:border-cyan-400/60 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* Flagship Luminous Actions: AI Time Machine & Solve Quiz */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handlePick('time-machine')}
                    className={`group w-full rounded-2xl p-3.5 text-left flex items-center gap-3 cursor-pointer border border-cyan-300/60 bg-gradient-to-r from-[#061826]/95 via-[#0a1428]/95 to-[#181226]/95 shadow-[0_0_24px_rgba(34,211,238,0.24)] hover:border-cyan-200/95 hover:shadow-[0_0_34px_rgba(34,211,238,0.4)] transition-all duration-300 ${
                      activePage === 'time-machine' ? 'ring-2 ring-cyan-300 ring-offset-1 ring-offset-[#070b16]' : ''
                    }`}
                  >
                    <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-300 via-sky-400 to-amber-300 text-[#050811] flex items-center justify-center shrink-0 shadow-[0_0_18px_rgba(34,211,238,0.45)] group-hover:scale-105 transition-transform">
                      <Hourglass size={20} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="font-display text-[14.5px] font-extrabold tracking-[0.02em] bg-gradient-to-r from-cyan-200 via-white to-amber-200 bg-clip-text text-transparent truncate">
                        AI Time Machine
                      </div>
                      <div className="text-[11px] text-cyan-100/80 leading-snug mt-0.5 truncate">
                        1850 to 3000 AD Real Portal
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handlePick('quiz')}
                    className={`group w-full rounded-2xl p-3.5 text-left flex items-center gap-3 cursor-pointer border border-amber-300/55 bg-gradient-to-r from-[#1a1508]/95 via-[#0e1928]/95 to-[#07202b]/95 shadow-[0_0_24px_rgba(251,191,36,0.22)] hover:border-amber-200/95 hover:shadow-[0_0_34px_rgba(251,191,36,0.38)] transition-all duration-300 ${
                      activePage === 'quiz' ? 'ring-2 ring-amber-300 ring-offset-1 ring-offset-[#070b16]' : ''
                    }`}
                  >
                    <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-300 via-yellow-400 to-cyan-300 text-[#050811] flex items-center justify-center shrink-0 shadow-[0_0_18px_rgba(251,191,36,0.45)] group-hover:scale-105 transition-transform">
                      <Brain size={20} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="font-display text-[14.5px] font-extrabold tracking-[0.02em] bg-gradient-to-r from-amber-200 via-yellow-100 to-cyan-200 bg-clip-text text-transparent truncate">
                        Solve Quiz
                      </div>
                      <div className="text-[11px] text-amber-100/80 leading-snug mt-0.5 truncate">
                        40Q Daily Challenge &amp; Certificate
                      </div>
                    </div>
                    <Trophy size={16} className="text-amber-300 shrink-0 group-hover:rotate-12 transition-transform" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {primaryItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        role="menuitem"
                        onClick={item.onClick}
                        className={`${item.texture} group rounded-2xl p-3.5 text-left flex items-start gap-3 cursor-pointer ${
                          item.active ? 'ring-2 ring-cyan-300/90 ring-offset-1 ring-offset-[#070b16]' : ''
                        }`}
                      >
                        <span className={`mt-0.5 w-8 h-8 rounded-xl bg-black/45 border border-white/20 flex items-center justify-center shrink-0 ${item.accent}`}>
                          <Icon size={16} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-display text-[13.5px] font-bold text-white truncate">
                              {item.label}
                            </span>
                            {item.badge && (
                              <span className="px-1.5 py-[1px] rounded text-[9px] font-black tracking-wider uppercase bg-gradient-to-r from-cyan-400 to-emerald-400 text-[#050811] shrink-0">
                                {item.badge}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-200/80 leading-snug mt-0.5 truncate">
                            {item.subtitle}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 pt-3.5 border-t border-white/[0.1] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {utilityItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          role="menuitem"
                          onClick={item.onClick}
                          className={`${item.texture} inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12px] cursor-pointer ${
                            item.active ? 'ring-2 ring-amber-300/80' : ''
                          }`}
                        >
                          <Icon size={13} />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {authReady && (!user || isGuest) ? (
                    <button
                      type="button"
                      onClick={handleGoogleFromMenu}
                      className="ms-btn-titanium inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-[12px] cursor-pointer"
                    >
                      <LogIn size={13} />
                      <span>Continue with Google</span>
                    </button>
                  ) : (
                    showProfileBadge && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          void signOutUser();
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12px] font-bold bg-rose-500/20 border border-rose-400/45 text-rose-100 hover:bg-rose-500/35 transition-colors cursor-pointer"
                      >
                        <LogOut size={13} />
                        <span>Sign Out</span>
                      </button>
                    )
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
