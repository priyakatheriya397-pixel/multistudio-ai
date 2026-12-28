import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Eye,
  Gamepad2,
  Home,
  Info,
  Layers,
  LogIn,
  LogOut,
  Mail,
  Menu,
  Moon,
  ScanLine,
  Sun,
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
  | 'about'
  | 'contact';

interface StudioNavbarProps {
  activePage: ActivePage;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onSelectPage: (page: ActivePage) => void;
}

interface NavItem {
  page: ActivePage;
  label: string;
  shortLabel?: string;
  matchPages?: ActivePage[];
}

const NAV_ITEMS: NavItem[] = [
  { page: 'home', label: 'Overview' },
  { page: 'website', label: 'Create Website', shortLabel: 'Create Website' },
  { page: 'app', label: 'Create App', shortLabel: 'Create App' },
  { page: 'presentation', label: 'Create Presentation', shortLabel: 'Create Presentation' },
  { page: 'draw-to-game', label: 'Draw to Game', shortLabel: 'Draw to Game' },
  { page: 'play-game', label: '🎮 Play Game', shortLabel: '🎮 Play Game' },
  { page: 'about', label: 'About Us' },
  { page: 'contact', label: 'Contact Us' },
];

export const StudioNavbar: React.FC<StudioNavbarProps> = ({
  activePage,
  theme,
  onToggleTheme,
  onSelectPage,
}) => {
  const { user, profile, authReady, isGuest, openAuthModal, signInWithGoogle, signOutUser } =
    useStudioAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        setAccountOpen(false);
      }
    };
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-account-trigger="true"]')) return;
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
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
    setDrawerOpen(false);
    onSelectPage(page);
  };

  const handleGoogleFromDrawer = () => {
    setDrawerOpen(false);
    void signInWithGoogle().catch((err) => {
      openAuthModal(formatFirebaseAuthError(err));
    });
  };

  const handleJumpToVisitorsViews = () => {
    setDrawerOpen(false);
    if (activePage !== 'home') {
      onSelectPage('home');
      window.setTimeout(() => {
        document
          .getElementById('visitors-views-section')
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 120);
    } else {
      document
        .getElementById('visitors-views-section')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleOpenSpaceBot = () => {
    setDrawerOpen(false);
    window.dispatchEvent(new CustomEvent('multi-studio:open-spacebot'));
  };

  const handleProfileOrLoginClick = () => {
    if (showProfileBadge) {
      setAccountOpen((v) => !v);
    } else {
      openAuthModal();
    }
  };

  const isStudioTabActive =
    activePage === 'create-hub' ||
    activePage === 'website' ||
    activePage === 'app' ||
    activePage === 'presentation' ||
    activePage === 'game';

  return (
    <>
      <header className="sticky top-0 left-0 right-0 z-50 bg-white/92 dark:bg-[#090A0F]/88 backdrop-blur-xl border-b border-slate-200 dark:border-indigo-400/20 shadow-[0_8px_30px_rgba(0,0,0,0.06)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.45)]">
        {/* Top Row: MULTI STUDIO Brand Title + Account / Theme Controls + Menu Drawer Toggle */}
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-5">
          <button
            type="button"
            onClick={() => handlePick('home')}
            className="flex items-center gap-2 whitespace-nowrap shrink-0 group cursor-pointer"
          >
            <BrandEmblem
              size={30}
              className="drop-shadow-[0_0_12px_rgba(16,185,129,0.45)] transition-transform duration-200 group-hover:scale-105"
            />
            <span className="font-display text-[15px] sm:text-[18px] font-bold tracking-[0.04em] text-slate-900 dark:text-slate-50 whitespace-nowrap">
              MULTI STUDIO
            </span>
            <span
              aria-hidden="true"
              className="animate-ms-dance-m font-display text-[16px] sm:text-[18px] font-black leading-none bg-gradient-to-tr from-emerald-400 via-teal-300 to-amber-300 bg-clip-text text-transparent"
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
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-300 dark:border-slate-400/22 bg-white/80 dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 hover:text-emerald-600 dark:hover:text-emerald-300 hover:border-emerald-500/40 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            {authReady && !showProfileBadge && (
              <button
                type="button"
                onClick={() => openAuthModal()}
                title="Continue with Google or Email"
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg border border-emerald-500/40 bg-white/90 dark:bg-slate-900/80 hover:bg-emerald-50 dark:hover:bg-slate-800 text-[12px] sm:text-[12.5px] font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14A11.995 11.995 0 0 0 12 24Z" />
                  <path fill="#FBBC05" d="M5.28 14.24A7.18 7.18 0 0 1 4.9 12c0-.78.14-1.54.38-2.24V6.62H1.29A11.995 11.995 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.99-3.14Z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.69 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                </svg>
                <span className="hidden sm:inline">Sign In</span>
              </button>
            )}

            {showProfileBadge && (
              <div ref={accountRef} className="relative">
                <button
                  type="button"
                  onClick={() => setAccountOpen((v) => !v)}
                  aria-label="Account menu"
                  className="inline-flex items-center gap-1.5 sm:gap-2 pl-1 pr-1.5 sm:pl-1.5 sm:pr-2.5 py-1 rounded-full border border-slate-300 dark:border-emerald-400/30 bg-white/85 dark:bg-slate-900/80 hover:border-emerald-400/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white dark:bg-[#0d1322] border border-slate-200 dark:border-slate-700/80 shadow-xl p-2 z-50">
                    <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800">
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
                      <span>{isGuest ? 'Exit Guest' : 'Sign Out'}</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => handlePick('create-hub')}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-[13px] font-semibold text-[#04110b] rounded-lg bg-[linear-gradient(135deg,#10b981,#eab308)] hover:brightness-105 transition-all duration-150 shadow-[0_0_20px_rgba(16,185,129,0.26)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Get Started
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 h-9 sm:h-10 rounded-lg border border-slate-300 dark:border-slate-400/25 bg-white/90 dark:bg-slate-900/80 text-slate-800 dark:text-slate-100 hover:text-cyan-600 dark:hover:text-cyan-300 hover:border-cyan-500/40 transition-colors cursor-pointer shrink-0"
              aria-label={drawerOpen ? 'Close menu' : 'Open menu'}
              title={drawerOpen ? 'Close menu' : 'Menu'}
              aria-expanded={drawerOpen}
            >
              {drawerOpen ? <X size={18} /> : <Menu size={18} />}
              <span className="hidden md:inline text-[12.5px] font-semibold">Menu</span>
            </button>
          </div>
        </div>

        {/* Prominent Horizontal Glassmorphism Navigation Bar DIRECTLY BELOW "MULTI STUDIO" */}
        <nav
          aria-label="Primary navigation"
          className="relative border-t border-slate-200/80 dark:border-indigo-400/18 bg-white/72 dark:bg-[#0c1224]/78 backdrop-blur-2xl"
        >
          <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-2">
            <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto flex-nowrap md:flex-wrap md:justify-center [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {/* Home */}
              <button
                type="button"
                onClick={() => handlePick('home')}
                aria-current={activePage === 'home' ? 'page' : undefined}
                className={`relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-semibold whitespace-nowrap shrink-0 border transition-all duration-150 cursor-pointer ${
                  activePage === 'home'
                    ? 'bg-gradient-to-r from-emerald-500/18 to-cyan-500/18 border-emerald-400/60 text-emerald-800 dark:text-white shadow-[0_0_20px_rgba(16,185,129,0.28)]'
                    : 'bg-white/40 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/[0.07] text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-white/[0.09] hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Home size={14} className={activePage === 'home' ? 'text-emerald-600 dark:text-emerald-300' : 'opacity-75'} />
                <span>Home</span>
                {activePage === 'home' && (
                  <span
                    aria-hidden="true"
                    className="absolute left-3 right-3 -bottom-[1px] h-[2px] rounded-full bg-gradient-to-r from-emerald-400 via-cyan-300 to-teal-300 shadow-[0_0_10px_rgba(52,211,153,0.85)]"
                  />
                )}
              </button>

              {/* Studio */}
              <button
                type="button"
                onClick={() => handlePick('create-hub')}
                aria-current={isStudioTabActive ? 'page' : undefined}
                className={`relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-semibold whitespace-nowrap shrink-0 border transition-all duration-150 cursor-pointer ${
                  isStudioTabActive
                    ? 'bg-gradient-to-r from-emerald-500/18 to-amber-500/18 border-emerald-400/60 text-emerald-800 dark:text-white shadow-[0_0_20px_rgba(16,185,129,0.25)]'
                    : 'bg-white/40 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/[0.07] text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-white/[0.09] hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Layers size={14} className={isStudioTabActive ? 'text-amber-500 dark:text-amber-300' : 'opacity-75'} />
                <span>Studio</span>
                {isStudioTabActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-3 right-3 -bottom-[1px] h-[2px] rounded-full bg-gradient-to-r from-emerald-400 to-amber-300 shadow-[0_0_10px_rgba(234,179,8,0.75)]"
                  />
                )}
              </button>

              {/* Draw to Game (Featured) */}
              <button
                type="button"
                onClick={() => handlePick('draw-to-game')}
                aria-current={activePage === 'draw-to-game' ? 'page' : undefined}
                className={`relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-semibold whitespace-nowrap shrink-0 border transition-all duration-150 cursor-pointer ${
                  activePage === 'draw-to-game'
                    ? 'bg-gradient-to-r from-indigo-500/30 to-cyan-500/25 border-cyan-400/75 text-indigo-900 dark:text-white shadow-[0_0_22px_rgba(34,211,238,0.38)]'
                    : 'bg-indigo-500/10 dark:bg-indigo-500/14 border-indigo-400/35 text-indigo-700 dark:text-cyan-100 hover:bg-indigo-500/20 hover:border-cyan-400/60 shadow-[0_0_14px_rgba(99,102,241,0.16)]'
                }`}
              >
                <ScanLine size={14} className="text-indigo-500 dark:text-cyan-300 shrink-0" />
                <span>Draw to Game</span>
                <span className="px-1.5 py-[1px] rounded text-[9px] font-extrabold tracking-wider uppercase bg-gradient-to-r from-indigo-500 to-cyan-400 text-[#050811]">
                  NEW
                </span>
                {activePage === 'draw-to-game' && (
                  <span
                    aria-hidden="true"
                    className="absolute left-3 right-3 -bottom-[1px] h-[2px] rounded-full bg-gradient-to-r from-indigo-400 to-cyan-300 shadow-[0_0_10px_rgba(34,211,238,0.85)]"
                  />
                )}
              </button>

              {/* Space Bot */}
              <button
                type="button"
                onClick={handleOpenSpaceBot}
                className="relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-semibold whitespace-nowrap shrink-0 border bg-white/40 dark:bg-sky-500/[0.08] border-sky-300/50 dark:border-sky-400/28 text-sky-700 dark:text-sky-200 hover:bg-sky-50 dark:hover:bg-sky-500/20 hover:border-cyan-400/60 transition-all duration-150 cursor-pointer"
              >
                <Bot size={14} className="text-sky-500 dark:text-cyan-300 shrink-0" />
                <span>Space Bot</span>
              </button>

              {/* Visitors & Views */}
              <button
                type="button"
                onClick={handleJumpToVisitorsViews}
                className="relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-semibold whitespace-nowrap shrink-0 border bg-white/40 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/[0.07] text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-white/[0.09] hover:text-slate-900 dark:hover:text-white transition-all duration-150 cursor-pointer"
              >
                <Eye size={14} className="text-cyan-600 dark:text-cyan-300 shrink-0" />
                <span>Visitors &amp; Views</span>
              </button>

              {/* Play Game */}
              <button
                type="button"
                onClick={() => handlePick('play-game')}
                aria-current={activePage === 'play-game' ? 'page' : undefined}
                className={`relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-semibold whitespace-nowrap shrink-0 border transition-all duration-150 cursor-pointer ${
                  activePage === 'play-game'
                    ? 'bg-gradient-to-r from-violet-500/25 to-cyan-500/20 border-violet-400/70 text-violet-900 dark:text-white shadow-[0_0_20px_rgba(139,92,246,0.3)]'
                    : 'bg-white/40 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/[0.07] text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-white/[0.09] hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Gamepad2 size={14} className={activePage === 'play-game' ? 'text-violet-500 dark:text-violet-300' : 'opacity-75'} />
                <span>Play Game</span>
                {activePage === 'play-game' && (
                  <span
                    aria-hidden="true"
                    className="absolute left-3 right-3 -bottom-[1px] h-[2px] rounded-full bg-gradient-to-r from-violet-400 to-cyan-300 shadow-[0_0_10px_rgba(139,92,246,0.8)]"
                  />
                )}
              </button>

              {/* About */}
              <button
                type="button"
                onClick={() => handlePick('about')}
                aria-current={activePage === 'about' ? 'page' : undefined}
                className={`relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-semibold whitespace-nowrap shrink-0 border transition-all duration-150 cursor-pointer ${
                  activePage === 'about'
                    ? 'bg-gradient-to-r from-emerald-500/18 to-cyan-500/18 border-cyan-400/60 text-cyan-900 dark:text-white shadow-[0_0_18px_rgba(34,211,238,0.24)]'
                    : 'bg-white/40 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/[0.07] text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-white/[0.09] hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Info size={14} className={activePage === 'about' ? 'text-cyan-500 dark:text-cyan-300' : 'opacity-75'} />
                <span>About</span>
                {activePage === 'about' && (
                  <span
                    aria-hidden="true"
                    className="absolute left-3 right-3 -bottom-[1px] h-[2px] rounded-full bg-gradient-to-r from-cyan-400 to-emerald-300 shadow-[0_0_10px_rgba(34,211,238,0.75)]"
                  />
                )}
              </button>

              {/* Contact */}
              <button
                type="button"
                onClick={() => handlePick('contact')}
                aria-current={activePage === 'contact' ? 'page' : undefined}
                className={`relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-semibold whitespace-nowrap shrink-0 border transition-all duration-150 cursor-pointer ${
                  activePage === 'contact'
                    ? 'bg-gradient-to-r from-emerald-500/18 to-cyan-500/18 border-cyan-400/60 text-cyan-900 dark:text-white shadow-[0_0_18px_rgba(34,211,238,0.24)]'
                    : 'bg-white/40 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/[0.07] text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-white/[0.09] hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Mail size={14} className={activePage === 'contact' ? 'text-cyan-500 dark:text-cyan-300' : 'opacity-75'} />
                <span>Contact</span>
                {activePage === 'contact' && (
                  <span
                    aria-hidden="true"
                    className="absolute left-3 right-3 -bottom-[1px] h-[2px] rounded-full bg-gradient-to-r from-cyan-400 to-emerald-300 shadow-[0_0_10px_rgba(34,211,238,0.75)]"
                  />
                )}
              </button>

              {/* Profile / Login */}
              <button
                type="button"
                data-account-trigger="true"
                onClick={handleProfileOrLoginClick}
                className={`relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-semibold whitespace-nowrap shrink-0 border transition-all duration-150 cursor-pointer ${
                  showProfileBadge
                    ? 'bg-emerald-500/12 border-emerald-400/45 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-500/20'
                    : 'bg-white/40 dark:bg-white/[0.03] border-emerald-400/40 text-emerald-700 dark:text-emerald-200 hover:bg-emerald-500/14'
                }`}
              >
                {showProfileBadge ? (
                  <UserCheck size={14} className="text-emerald-600 dark:text-emerald-300 shrink-0" />
                ) : (
                  <LogIn size={14} className="text-emerald-600 dark:text-emerald-300 shrink-0" />
                )}
                <span>{showProfileBadge ? displayName : 'Login'}</span>
              </button>
            </div>
          </div>
        </nav>
      </header>

      {/* Slide-Over Drawer: Continue with Google / Account Section AT TOP, Main Menu DIRECTLY BELOW */}
      <div
        className={`fixed inset-0 z-[70] transition-opacity duration-200 ${
          drawerOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden={!drawerOpen}
      >
        <div
          className="absolute inset-0 bg-black/55 backdrop-blur-sm"
          onClick={() => setDrawerOpen(false)}
        />
        <aside
          className={`absolute top-0 right-0 bottom-0 w-full max-w-xs bg-white dark:bg-[#090d19]/98 border-l border-slate-200 dark:border-slate-400/15 p-5 flex flex-col gap-5 transition-transform duration-200 ease-out overflow-y-auto ${
            drawerOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          {/* Drawer Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-400/15">
            <div className="flex items-center gap-2">
              <BrandEmblem size={26} />
              <span className="font-display text-[15px] font-bold tracking-[0.04em] text-slate-900 dark:text-white">
                MULTI STUDIO
              </span>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close menu"
              className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          {/* 1) Continue with Google / Account Section FIRST */}
          <div className="space-y-2.5 pb-4 border-b border-slate-200 dark:border-slate-400/15">
            {authReady && (!user || isGuest) ? (
              <>
                <button
                  type="button"
                  onClick={handleGoogleFromDrawer}
                  className="w-full py-2.5 rounded-lg text-[14px] font-semibold border border-slate-300 dark:border-slate-600/80 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 flex items-center justify-center gap-2 min-h-[44px] hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14A11.995 11.995 0 0 0 12 24Z" />
                    <path fill="#FBBC05" d="M5.28 14.24A7.18 7.18 0 0 1 4.9 12c0-.78.14-1.54.38-2.24V6.62H1.29A11.995 11.995 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.99-3.14Z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.69 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                  </svg>
                  <span>Continue with Google</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    openAuthModal();
                  }}
                  className="w-full py-2.5 rounded-lg text-[14px] font-semibold border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200 flex items-center justify-center gap-2 min-h-[44px] hover:bg-emerald-500/15 transition-colors cursor-pointer"
                >
                  <LogIn size={15} />
                  <span>Sign In with Email</span>
                </button>
              </>
            ) : (
              showProfileBadge && (
                <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700/80">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {user?.photoURL && !isGuest ? (
                      <img
                        src={user.photoURL}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded-full object-cover shrink-0"
                      />
                    ) : (
                      <span className="w-8 h-8 rounded-full bg-[linear-gradient(135deg,#10b981,#eab308)] text-[#04110b] text-[12px] font-extrabold flex items-center justify-center shrink-0">
                        {avatarInitial}
                      </span>
                    )}
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-bold text-slate-900 dark:text-white truncate">
                        {displayName}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {user?.email || 'Signed in'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      void signOutUser();
                    }}
                    title="Sign Out"
                    className="p-2 rounded-lg text-rose-600 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/15 cursor-pointer shrink-0"
                  >
                    <LogOut size={16} />
                  </button>
                </div>
              )
            )}
          </div>

          {/* 2) Main Navigation Menu CLEARLY BELOW Continue with Google */}
          <nav aria-label="Main navigation menu" className="flex flex-col gap-1.5 flex-1">
            {NAV_ITEMS.map((item) => {
              const isActive = item.matchPages
                ? item.matchPages.includes(activePage)
                : activePage === item.page;
              if (item.page === 'draw-to-game') {
                return (
                  <button
                    key={item.page}
                    type="button"
                    onClick={() => handlePick(item.page)}
                    className={`w-full flex items-center justify-between gap-2 px-4 py-3 rounded-xl text-[15px] font-bold transition-all whitespace-nowrap min-h-[46px] cursor-pointer border ${
                      isActive
                        ? 'bg-gradient-to-r from-indigo-500/30 via-violet-500/25 to-cyan-500/25 border-cyan-400/65 text-indigo-900 dark:text-white shadow-[0_0_24px_rgba(99,102,241,0.3)]'
                        : 'bg-gradient-to-r from-indigo-500/14 via-violet-500/10 to-cyan-500/14 border-indigo-400/40 text-indigo-800 dark:text-cyan-100 hover:border-cyan-400/60 shadow-[0_0_16px_rgba(99,102,241,0.16)]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <ScanLine size={16} className="text-indigo-500 dark:text-cyan-300 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    <span className="px-1.5 py-0.5 rounded-md text-[10px] font-extrabold tracking-wider uppercase bg-gradient-to-r from-indigo-500 to-cyan-400 text-[#050811]">
                      NEW
                    </span>
                  </button>
                );
              }
              return (
                <button
                  key={item.page}
                  type="button"
                  onClick={() => handlePick(item.page)}
                  className={`w-full text-left px-4 py-3 rounded-lg text-[15px] font-medium transition-colors whitespace-nowrap min-h-[44px] cursor-pointer ${
                    isActive
                      ? 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 font-semibold'
                      : 'text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handlePick('farming')}
              className={`w-full text-left px-4 py-3 rounded-lg text-[15px] font-medium transition-colors whitespace-nowrap min-h-[44px] cursor-pointer ${
                activePage === 'farming'
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold'
                  : 'text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70'
              }`}
            >
              🚜 Explore Farming
            </button>
            <button
              type="button"
              onClick={() => handlePick('sports')}
              className={`w-full text-left px-4 py-3 rounded-lg text-[15px] font-medium transition-colors whitespace-nowrap min-h-[44px] cursor-pointer ${
                activePage === 'sports'
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold'
                  : 'text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70'
              }`}
            >
              🏏 Explore Sports
            </button>
            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                window.dispatchEvent(new CustomEvent('multi-studio:open-spacebot'));
              }}
              className="w-full text-left px-4 py-3 rounded-lg text-[15px] font-medium text-sky-700 dark:text-sky-300 hover:bg-sky-500/10 transition-colors whitespace-nowrap min-h-[44px] cursor-pointer"
            >
              SPACE BOT
            </button>
          </nav>

          {/* Primary Studio Action */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-400/15">
            <button
              type="button"
              onClick={() => handlePick('create-hub')}
              className="w-full py-3 rounded-lg text-[14px] font-semibold text-[#04110b] bg-[linear-gradient(135deg,#10b981,#eab308)] hover:brightness-105 transition-all min-h-[44px] cursor-pointer"
            >
              Get Started
            </button>
          </div>
        </aside>
      </div>
    </>
  );
};
