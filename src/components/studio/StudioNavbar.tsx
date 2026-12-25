import React, { useEffect, useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { BrandEmblem } from './BrandEmblem';

export type ActivePage =
  | 'home'
  | 'create-hub'
  | 'website'
  | 'game'
  | 'app'
  | 'animation'
  | 'presentation'
  | 'studio-hub'
  | 'canva-animation'
  | 'canva-presentation'
  | 'play-game'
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
  { page: 'website', label: 'Create Website' },
  { page: 'app', label: 'Create App' },
  {
    page: 'studio-hub',
    label: 'Create Animation & Presentation',
    shortLabel: 'Animation & Decks',
    matchPages: ['studio-hub', 'canva-animation', 'canva-presentation', 'animation', 'presentation'],
  },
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
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handlePick = (page: ActivePage) => {
    setDrawerOpen(false);
    onSelectPage(page);
  };

  return (
    <>
      <header className="sticky top-0 left-0 right-0 z-50 bg-white/92 dark:bg-[#060911]/92 backdrop-blur-xl border-b border-slate-200 dark:border-slate-400/14">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => handlePick('home')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 group cursor-pointer"
          >
            <BrandEmblem
              size={32}
              className="drop-shadow-[0_0_12px_rgba(16,185,129,0.45)] transition-transform duration-200 group-hover:scale-105"
            />
            <span className="font-display text-[17px] font-bold tracking-[0.04em] text-slate-900 dark:text-slate-50 whitespace-nowrap">
              MULTI STUDIO
            </span>
          </button>

          <nav
            aria-label="Primary navigation"
            className="hidden xl:flex items-center gap-5 text-[13px] font-medium text-slate-600 dark:text-slate-300"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = item.matchPages
                ? item.matchPages.includes(activePage)
                : activePage === item.page;
              return (
                <button
                  key={item.page}
                  type="button"
                  onClick={() => handlePick(item.page)}
                  className={`relative py-1.5 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
                    isActive
                      ? 'text-emerald-700 dark:text-emerald-300 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.shortLabel || item.label}
                  {isActive && (
                    <span className="absolute left-0 right-0 -bottom-0.5 h-[2px] bg-[linear-gradient(135deg,#10b981,#eab308)] rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-300 dark:border-slate-400/22 bg-white/80 dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 hover:text-cyan-600 dark:hover:text-cyan-300 hover:border-cyan-500/40 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            <button
              type="button"
              onClick={() => handlePick('create-hub')}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-[13px] font-semibold text-[#060911] rounded-lg bg-gradient-to-r from-cyan-300 via-cyan-400 to-violet-400 hover:brightness-105 transition-all duration-150 shadow-[0_0_20px_rgba(34,211,238,0.24)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Create
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              className="xl:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-300 dark:border-slate-400/20 bg-white/80 dark:bg-slate-900/70 text-slate-800 dark:text-slate-200 hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors cursor-pointer"
              aria-label={drawerOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={drawerOpen}
            >
              {drawerOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

      <div
        className={`fixed inset-0 z-40 xl:hidden transition-opacity duration-200 ${
          drawerOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden={!drawerOpen}
      >
        <div
          className="absolute inset-0 bg-black/55 backdrop-blur-sm"
          onClick={() => setDrawerOpen(false)}
        />
        <aside
          className={`absolute top-16 right-0 bottom-0 w-full max-w-xs bg-white dark:bg-[#090d19]/98 border-l border-slate-200 dark:border-slate-400/15 p-5 flex flex-col justify-between transition-transform duration-200 ease-out overflow-y-auto ${
            drawerOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => {
              const isActive = activePage === item.page;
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
          </nav>

          <div className="pt-6 border-t border-slate-200 dark:border-slate-400/15">
            <button
              type="button"
              onClick={() => handlePick('create-hub')}
              className="w-full py-3 rounded-lg text-[14px] font-semibold text-[#060911] bg-gradient-to-r from-cyan-300 via-cyan-400 to-violet-400 hover:brightness-105 transition-all min-h-[44px] cursor-pointer"
            >
              Get Started
            </button>
          </div>
        </aside>
      </div>
    </>
  );
};
