import React, { useEffect, useState } from 'react';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { CreationMode } from './studio/types';
import { ActivePage, StudioNavbar } from './components/studio/StudioNavbar';
import { HeroSection } from './components/studio/HeroSection';
import { CreationHubPage } from './components/studio/CreationHubPage';
import { StudioWorkspace } from './components/studio/StudioWorkspace';
import { WebsiteBuilderPage } from './components/studio/WebsiteBuilderPage';
import { PublishedViewerPage } from './components/studio/PublishedViewerPage';
import { IronBellGamePage } from './components/studio/IronBellGamePage';
import { UpgradeModal } from './components/studio/UpgradeModal';
import { AboutSection } from './components/studio/AboutSection';
import { ContactSection } from './components/studio/ContactSection';
import { AuthProvider, useStudioAuth } from './components/studio/AuthContext';
import { AuthLoginPage } from './components/studio/AuthLoginPage';
import { AuthModal } from './components/studio/AuthModal';
import { BrandEmblem } from './components/studio/BrandEmblem';
import { SpaceBot } from './components/studio/SpaceBot';
import { PageAmbientBackground } from './components/studio/PageAmbientBackground';
import { IntroSplashScreen } from './components/studio/IntroSplashScreen';
import { ExploreFarmingPage } from './components/studio/ExploreFarmingPage';
import { ExploreSportsPage } from './components/studio/ExploreSportsPage';
import { CricketIntroSplash } from './components/studio/CricketIntroSplash';
import { playTapSound, playWhooshSound, primeUiAudio, setAmbientAllowed } from './studio/uiSounds';
import { decodePlayableHtml } from './studio/publishedStore';

const THEME_KEY = 'multi_studio_theme_v1';

const PAGE_LABELS: Record<Exclude<ActivePage, 'home'>, string> = {
  'create-hub': 'Website Hub',
  website: 'Create Website',
  farming: 'Explore Farming',
  sports: 'Explore Sports',
  game: 'Create Game',
  'play-game': 'IRON BELL',
  about: 'About Us',
  contact: 'Contact Us',
};

function parsePublishedProjectId(): string | null {
  const hash = window.location.hash || '';
  const match = hash.match(/project=([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
}

function parseInlinePlayHtml(): string | null {
  const hash = window.location.hash || '';
  const idx = hash.indexOf('play=');
  if (idx === -1) return null;
  const raw = hash.slice(idx + 'play='.length);
  if (!raw) return null;
  return decodePlayableHtml(raw);
}

const StudioAppContent: React.FC = () => {
  const { authReady, isAuthenticatedOrGuest } = useStudioAuth();
  const [activePage, setActivePage] = useState<ActivePage>('home');
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [ironBellPlaying, setIronBellPlaying] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState('');
  const [pendingPhoto, setPendingPhoto] = useState<string | null>(null);
  const [publishedProjectId, setPublishedProjectId] = useState<string | null>(() =>
    parsePublishedProjectId()
  );
  const [inlinePlayHtml, setInlinePlayHtml] = useState<string | null>(() =>
    parseInlinePlayHtml()
  );
  const [showIntro, setShowIntro] = useState<boolean>(
    () => !parsePublishedProjectId() && !parseInlinePlayHtml()
  );
  const [sportsIntroOpen, setSportsIntroOpen] = useState(false);
  const [spaceBotOpen, setSpaceBotOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // ignore storage errors
    }
    return 'dark';
  });

  useEffect(() => {
    const onHash = () => {
      setPublishedProjectId(parsePublishedProjectId());
      setInlinePlayHtml(parseInlinePlayHtml());
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    const handlePointerDown = () => primeUiAudio();
    const handleGlobalClick = (e: MouseEvent) => {
      primeUiAudio();
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('button, a, [role="button"], select')) {
        playTapSound();
      }
    };
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    document.addEventListener('click', handleGlobalClick, true);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('click', handleGlobalClick, true);
    };
  }, []);

  useEffect(() => {
    const checkSpaceBot = () => {
      const open = Boolean(
        document.querySelector('[role="dialog"][aria-label="SPACE BOT AI Assistant"]')
      );
      setSpaceBotOpen(open);
    };
    checkSpaceBot();
    const observer = new MutationObserver(checkSpaceBot);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setAmbientAllowed(
      isAuthenticatedOrGuest && (showIntro || (activePage === 'home' && !spaceBotOpen))
    );
  }, [isAuthenticatedOrGuest, showIntro, activePage, spaceBotOpen]);

  if (inlinePlayHtml || publishedProjectId) {
    return (
      <PublishedViewerPage
        projectId={publishedProjectId ?? undefined}
        inlineHtml={inlinePlayHtml ?? undefined}
        onExit={() => {
          window.location.hash = '';
          setPublishedProjectId(null);
          setInlinePlayHtml(null);
        }}
      />
    );
  }

  // Wait silently for Firebase auth state to resolve before deciding login vs splash
  if (!authReady) {
    return <div className="fixed inset-0 bg-[#05080f]" aria-hidden="true" />;
  }

  // Step 1: Always present the luxury full-screen Login Page before the 3D Remote Splash Screen
  if (!isAuthenticatedOrGuest) {
    return (
      <AuthLoginPage
        onAuthenticated={() => {
          setShowIntro(true);
        }}
      />
    );
  }

  const navigateToPage = (page: ActivePage, preservePending = false) => {
    if (!preservePending) {
      setPendingPrompt('');
      setPendingPhoto(null);
    }
    if (page === 'sports' && activePage !== 'sports') {
      setSportsIntroOpen(true);
      setActivePage('sports');
      window.scrollTo(0, 0);
      return;
    }
    if (page !== activePage) {
      playWhooshSound();
    }
    setActivePage(page);
    window.scrollTo(0, 0);
  };

  const handleHeroPromptSubmit = (prompt: string, imageDataUrl: string | null) => {
    setPendingPrompt(prompt);
    setPendingPhoto(imageDataUrl);
    navigateToPage('website', true);
  };

  const isStudioMode = activePage === 'game';

  const isFullScreenEditor =
    activePage === 'website' ||
    activePage === 'game' ||
    (activePage === 'play-game' && ironBellPlaying);

  return (
    <div className="relative min-h-screen bg-[#f4f7fb] dark:bg-[#060911] text-slate-900 dark:text-[#f4f7fb] flex flex-col transition-colors duration-200">
      <PageAmbientBackground activePage={activePage} />

      <div className="relative z-10 flex flex-col min-h-screen">
        {!isFullScreenEditor && (
          <StudioNavbar
            activePage={activePage}
            theme={theme}
            onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            onSelectPage={(page) => navigateToPage(page)}
          />
        )}

        <main className="flex-1 flex flex-col">
          {activePage === 'home' && (
            <HeroSection
              theme={theme}
              onGetStarted={() => navigateToPage('create-hub')}
              onQuickStartPrompt={(prompt) => handleHeroPromptSubmit(prompt, null)}
            />
          )}

          {activePage === 'create-hub' && (
            <CreationHubPage
              onCreateWebsite={() => navigateToPage('website')}
              onExploreFarming={() => navigateToPage('farming')}
              onExploreSports={() => navigateToPage('sports')}
              onSubmitPrompt={handleHeroPromptSubmit}
            />
          )}

          {activePage !== 'home' && !isFullScreenEditor && (
            <div className="border-b border-slate-200/80 dark:border-slate-400/14 bg-white/68 dark:bg-[#080d1a]/62 backdrop-blur-md">
              <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 h-12 flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => navigateToPage('home')}
                  className="inline-flex items-center gap-2 text-[13px] font-semibold text-slate-800 dark:text-slate-100 hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ArrowLeft size={15} />
                  <span>Back to Home</span>
                </button>
                <span className="text-[12.5px] font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
                  MULTI STUDIO · {PAGE_LABELS[activePage]}
                </span>
              </div>
            </div>
          )}

          {activePage === 'website' && (
            <WebsiteBuilderPage
              initialPrompt={pendingPrompt}
              initialImageDataUrl={pendingPhoto}
              onGoHome={() => navigateToPage('home')}
            />
          )}

          {isStudioMode && (
            <StudioWorkspace
              mode={activePage as CreationMode}
              initialPrompt={pendingPrompt}
              initialImageDataUrl={pendingPhoto}
              onModeChange={() => navigateToPage('website')}
              onOpenUpgrade={() => setUpgradeOpen(true)}
              onGoHome={() => navigateToPage('home')}
              onGoAbout={() => navigateToPage('about')}
            />
          )}

          {activePage === 'farming' && (
            <ExploreFarmingPage onBack={() => navigateToPage('create-hub')} />
          )}

          {activePage === 'sports' && (
            <ExploreSportsPage onBack={() => navigateToPage('create-hub')} />
          )}

          {activePage === 'play-game' && (
            <IronBellGamePage
              onPlayingChange={setIronBellPlaying}
              onExitToHome={() => {
                setIronBellPlaying(false);
                navigateToPage('home');
              }}
            />
          )}

          {activePage === 'about' && <AboutSection />}

          {activePage === 'contact' && <ContactSection />}
        </main>

        {!isFullScreenEditor && (
          <footer className="border-t border-slate-200/80 dark:border-slate-400/14 bg-white/72 dark:bg-[#05070e]/68 backdrop-blur-md py-7 px-4 sm:px-6 lg:px-8">
            <div className="max-w-[1380px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-slate-700 dark:text-slate-300">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                <BrandEmblem size={24} />
                <span className="ms-founder-seal inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-emerald-400/35 text-[12px] font-display font-bold tracking-[0.03em] text-slate-900 dark:text-amber-100 select-none">
                  <Sparkles size={13} className="text-amber-500 dark:text-amber-300 shrink-0" />
                  <span>Engineered by Prateek • MULTI STUDIO</span>
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-5">
                <button type="button" onClick={() => navigateToPage('home')} className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer">
                  Overview
                </button>
                <button type="button" onClick={() => navigateToPage('website')} className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer">
                  Create Website
                </button>
                <button type="button" onClick={() => navigateToPage('play-game')} className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer">
                  🎮 Play Game
                </button>
                <button type="button" onClick={() => navigateToPage('about')} className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer">
                  About Us
                </button>
                <button type="button" onClick={() => navigateToPage('contact')} className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer">
                  Contact Us
                </button>
              </div>
            </div>
          </footer>
        )}
      </div>

      <UpgradeModal open={upgradeOpen} onClose={() => setUpgradeOpen(false)} />
      <AuthModal />
      {!isFullScreenEditor && <SpaceBot onOpenAbout={() => navigateToPage('about')} />}

      {/* 2-second Animated Cricket Bat Hitting Ball Intro before Explore Sports */}
      {sportsIntroOpen && (
        <CricketIntroSplash onComplete={() => setSportsIntroOpen(false)} />
      )}

      {/* Step 2: 3D Remote Splash Screen shown smoothly after Sign-In or Guest access */}
      {showIntro && (
        <IntroSplashScreen
          onEnter={() => {
            playWhooshSound();
            setShowIntro(false);
          }}
        />
      )}
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <StudioAppContent />
    </AuthProvider>
  );
}
