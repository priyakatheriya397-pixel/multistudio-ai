import React, { useEffect, useState } from 'react';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { CreationMode } from './studio/types';
import { ActivePage, StudioNavbar } from './components/studio/StudioNavbar';
import { HeroSection } from './components/studio/HeroSection';
import { CreationHubPage } from './components/studio/CreationHubPage';
import { CompanyAppBuilderPage } from './components/studio/CompanyAppBuilderPage';
import { PresentationStudioPage } from './components/studio/PresentationStudioPage';
import { StudioWorkspace } from './components/studio/StudioWorkspace';
import { WebsiteBuilderPage } from './components/studio/WebsiteBuilderPage';
import { PublishedViewerPage } from './components/studio/PublishedViewerPage';
import { InstalledAppViewer } from './components/studio/InstalledAppViewer';
import { PlayGameHubPage } from './components/studio/PlayGameHubPage';
import { SketchToGamePage } from './components/studio/SketchToGamePage';
import { ExploreFarmingPage } from './components/studio/ExploreFarmingPage';
import { ExploreSportsPage } from './components/studio/ExploreSportsPage';
import { SolveQuizPage } from './components/studio/SolveQuizPage';
import { TimeMachinePage } from './components/studio/TimeMachinePage';
import { UpgradeModal } from './components/studio/UpgradeModal';
import { AboutCreatorCard } from './components/studio/AboutCreatorCard';
import { AboutSection } from './components/studio/AboutSection';
import { ContactSection } from './components/studio/ContactSection';
import { AuthProvider, useStudioAuth } from './components/studio/AuthContext';
import { AuthLoginPage } from './components/studio/AuthLoginPage';
import { AuthModal } from './components/studio/AuthModal';
import { BrandEmblem } from './components/studio/BrandEmblem';
import { SpaceBot } from './components/studio/SpaceBot';
import { PageAmbientBackground } from './components/studio/PageAmbientBackground';
import { IntroSplashScreen } from './components/studio/IntroSplashScreen';
import { ExitCelebrationModal } from './components/studio/ExitCelebrationModal';
import { playClickSound, playWhooshSound, primeUiAudio, setAmbientAllowed } from './studio/uiSounds';
import { decodePlayableHtml } from './studio/publishedStore';

const THEME_KEY = 'multi_studio_theme_v1';

const PAGE_LABELS: Record<Exclude<ActivePage, 'home'>, string> = {
  'create-hub': 'Creation Hub',
  website: 'Create Website',
  app: 'Create App',
  presentation: 'Create Presentation',
  'draw-to-game': 'Draw to Game',
  game: 'Create Game',
  'play-game': 'Play Game',
  farming: 'Explore Farming',
  sports: 'Explore Sports',
  quiz: 'Solve Quiz',
  'time-machine': 'AI Time Machine',
  creator: 'About Creator',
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

function parseInstalledAppId(): string | null {
  try {
    const id = new URLSearchParams(window.location.search).get('app_id');
    return id ? id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) : null;
  } catch {
    return null;
  }
}

const StudioAppContent: React.FC = () => {
  const { authReady, isAuthenticatedOrGuest, needsOnboarding } = useStudioAuth();
  const [activePage, setActivePage] = useState<ActivePage>('home');
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [ironBellPlaying, setIronBellPlaying] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState('');
  const [pendingPhoto, setPendingPhoto] = useState<string | null>(null);
  const [installedAppId, setInstalledAppId] = useState<string | null>(() =>
    parseInstalledAppId()
  );
  const [publishedProjectId, setPublishedProjectId] = useState<string | null>(() =>
    parsePublishedProjectId()
  );
  const [inlinePlayHtml, setInlinePlayHtml] = useState<string | null>(() =>
    parseInlinePlayHtml()
  );
  const [showIntro, setShowIntro] = useState<boolean>(
    () => !parseInstalledAppId() && !parsePublishedProjectId() && !parseInlinePlayHtml()
  );
  const [spaceBotOpen, setSpaceBotOpen] = useState(false);
  const [visitorsSectionInView, setVisitorsSectionInView] = useState(false);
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
        playClickSound();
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
    if (activePage !== 'home') {
      setVisitorsSectionInView(false);
      return;
    }

    const onVisitorsActive = () => setVisitorsSectionInView(true);
    window.addEventListener('multi-studio:visitors-active', onVisitorsActive);

    const el = document.getElementById('visitors-views-section');
    let observer: IntersectionObserver | null = null;
    if (el && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry) setVisitorsSectionInView(entry.isIntersecting && entry.intersectionRatio > 0.25);
        },
        { threshold: [0, 0.25, 0.5] }
      );
      observer.observe(el);
    }

    return () => {
      window.removeEventListener('multi-studio:visitors-active', onVisitorsActive);
      observer?.disconnect();
    };
  }, [activePage]);

  useEffect(() => {
    // STRICT RULE: Play ambient music ONLY on 3D Rotating Remote Intro & Home hero.
    // Silence immediately inside ANY inner page, Space Bot, or Visitors & Views section.
    setAmbientAllowed(
      isAuthenticatedOrGuest &&
        (showIntro || (activePage === 'home' && !spaceBotOpen && !visitorsSectionInView))
    );
  }, [isAuthenticatedOrGuest, showIntro, activePage, spaceBotOpen, visitorsSectionInView]);

  if (installedAppId) {
    return (
      <InstalledAppViewer
        appId={installedAppId}
        onExit={() => {
          window.history.replaceState({}, '', window.location.pathname);
          setInstalledAppId(null);
        }}
      />
    );
  }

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

  // Step 1: Always present the luxury full-screen Login Page (and post-sign-in Name/Country step)
  if (!isAuthenticatedOrGuest || needsOnboarding) {
    return (
      <AuthLoginPage
        startAtOnboarding={Boolean(isAuthenticatedOrGuest && needsOnboarding)}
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

  const handleSelectMode = (mode: CreationMode) => {
    if (mode === 'website') {
      navigateToPage('website');
    } else if (mode === 'app') {
      navigateToPage('app');
    } else if (mode === 'presentation' || mode === 'animation') {
      navigateToPage('presentation');
    } else {
      navigateToPage('game');
    }
  };

  const isStudioMode = activePage === 'game';

  const isFullScreenEditor =
    activePage === 'website' ||
    activePage === 'app' ||
    activePage === 'game' ||
    activePage === 'presentation' ||
    activePage === 'draw-to-game' ||
    activePage === 'farming' ||
    activePage === 'sports' ||
    (activePage === 'play-game' && ironBellPlaying);

  return (
    <div className="relative min-h-screen bg-[#f4f7fb] dark:bg-[#090a0f] text-slate-900 dark:text-[#f4f7fb] flex flex-col transition-colors duration-200">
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
              onOpenDrawToGame={() => navigateToPage('draw-to-game')}
              onOpenSpaceBot={() => window.dispatchEvent(new CustomEvent('multi-studio:open-spacebot'))}
              onOpenFarming={() => navigateToPage('farming')}
              onOpenSports={() => navigateToPage('sports')}
            />
          )}

          {activePage === 'create-hub' && (
            <CreationHubPage
              onSelectMode={handleSelectMode}
              onOpenPresentation={() => navigateToPage('presentation')}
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

          {activePage === 'app' && (
            <CompanyAppBuilderPage onGoHome={() => navigateToPage('home')} />
          )}

          {isStudioMode && (
            <StudioWorkspace
              mode={activePage as CreationMode}
              initialPrompt={pendingPrompt}
              initialImageDataUrl={pendingPhoto}
              onModeChange={handleSelectMode}
              onOpenUpgrade={() => setUpgradeOpen(true)}
              onGoHome={() => navigateToPage('home')}
              onGoAbout={() => navigateToPage('about')}
            />
          )}

          {activePage === 'presentation' && (
            <PresentationStudioPage
              initialPrompt={pendingPrompt}
              onGoHome={() => navigateToPage('home')}
            />
          )}

          {activePage === 'draw-to-game' && (
            <SketchToGamePage onGoHome={() => navigateToPage('home')} />
          )}

          {activePage === 'play-game' && (
            <PlayGameHubPage
              onPlayingChange={setIronBellPlaying}
              onExitToHome={() => {
                setIronBellPlaying(false);
                navigateToPage('home');
              }}
            />
          )}

          {activePage === 'farming' && (
            <ExploreFarmingPage onGoHome={() => navigateToPage('home')} />
          )}

          {activePage === 'sports' && (
            <ExploreSportsPage onGoHome={() => navigateToPage('home')} />
          )}

          {activePage === 'quiz' && (
            <SolveQuizPage onGoHome={() => navigateToPage('home')} />
          )}

          {activePage === 'time-machine' && (
            <TimeMachinePage onGoHome={() => navigateToPage('home')} />
          )}

          {activePage === 'creator' && (
            <section className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8">
              <div className="max-w-5xl mx-auto">
                <AboutCreatorCard />
              </div>
            </section>
          )}

          {activePage === 'about' && <AboutSection />}

          {activePage === 'contact' && <ContactSection />}
        </main>

        {!isFullScreenEditor && (
          <footer className="border-t border-slate-200/80 dark:border-white/[0.12] bg-white/75 dark:bg-[#06080f]/75 backdrop-blur-xl py-7 px-4 sm:px-6 lg:px-8">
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
                <button type="button" onClick={() => navigateToPage('app')} className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer">
                  Create App
                </button>
                <button type="button" onClick={() => navigateToPage('presentation')} className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer">
                  Create Presentation
                </button>
                <button type="button" onClick={() => navigateToPage('play-game')} className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer">
                  🎮 Play Game
                </button>
                <button
                  type="button"
                  onClick={() => navigateToPage('creator')}
                  className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-amber-400/40 bg-amber-400/10 hover:border-cyan-300/70 hover:bg-cyan-400/12 text-slate-900 dark:text-amber-100 font-semibold transition-all cursor-pointer"
                >
                  <img
                    src="/creator.jpg"
                    alt="Creator & Developer of MULTI STUDIO"
                    className="w-5 h-5 rounded-full object-cover object-[50%_20%] ring-1 ring-amber-300/70"
                  />
                  <span>About Creator</span>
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

      {/* Step 2: 3D Remote Splash Screen shown smoothly after Sign-In or Guest access */}
      {showIntro && (
        <IntroSplashScreen
          onEnter={() => {
            playWhooshSound();
            setShowIntro(false);
          }}
        />
      )}

      {/* Invisible Exit / Mobile-Back Celebration Confetti & Frosted Card (no Exit button in UI) */}
      <ExitCelebrationModal
        isAtRootHome={activePage === 'home'}
        enabled={isAuthenticatedOrGuest && !needsOnboarding && !showIntro}
      />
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
