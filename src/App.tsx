import React, { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { CreationMode } from './studio/types';
import { ActivePage, StudioNavbar } from './components/studio/StudioNavbar';
import { HeroSection } from './components/studio/HeroSection';
import { CreationHubPage } from './components/studio/CreationHubPage';
import { StudioWorkspace } from './components/studio/StudioWorkspace';
import { WebsiteBuilderPage } from './components/studio/WebsiteBuilderPage';
import { StudioHubPage } from './components/studio/StudioHubPage';
import { CanvaStudioPage } from './components/studio/CanvaStudioPage';
import { PublishedViewerPage } from './components/studio/PublishedViewerPage';
import { IronBellGamePage } from './components/studio/IronBellGamePage';
import { UpgradeModal } from './components/studio/UpgradeModal';
import { AboutSection } from './components/studio/AboutSection';
import { ContactSection } from './components/studio/ContactSection';
import { AuthProvider } from './components/studio/AuthContext';
import { AuthModal } from './components/studio/AuthModal';
import { BrandEmblem } from './components/studio/BrandEmblem';
import { SpaceBot } from './components/studio/SpaceBot';
import { PageAmbientBackground } from './components/studio/PageAmbientBackground';
import { IntroSplashScreen } from './components/studio/IntroSplashScreen';
import { playTapSound, playWhooshSound, primeUiAudio, setAmbientAllowed } from './studio/uiSounds';
import { decodePlayableHtml } from './studio/publishedStore';

const THEME_KEY = 'multi_studio_theme_v1';

const PAGE_LABELS: Record<Exclude<ActivePage, 'home'>, string> = {
  'create-hub': 'Creation Hub',
  website: 'Create Website',
  game: 'Create Game',
  app: 'Create App',
  animation: 'Create Animation',
  presentation: 'Create Presentation',
  'studio-hub': 'Animation & Presentation',
  'canva-animation': 'Motion Studio',
  'canva-presentation': 'Presentation Studio',
  'play-game': 'IRON BELL',
  about: 'About Us',
  contact: 'Contact Us',
};

function detectTargetPage(prompt: string): ActivePage {
  const text = prompt.toLowerCase();
  if (/(presentation|slide|slides|deck|pitch|keynote|powerpoint|ppt)/.test(text)) {
    return 'canva-presentation';
  }
  if (/(animation|animate|motion|particle|particles|canvas art|svg art|loop)/.test(text)) {
    return 'canva-animation';
  }
  if (/(calculator|tracker|dashboard|notes|timer|stopwatch|weather|converter|planner|app|todo|to-do|quiz|calendar|form|budget|expense)/.test(text)) {
    return 'app';
  }
  if (/(game|racing|shooter|cricket|boxing|sword|maze|platformer|3d)/.test(text)) {
    return 'game';
  }
  return 'website';
}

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

export default function App() {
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
    setAmbientAllowed(showIntro || (activePage === 'home' && !spaceBotOpen));
  }, [showIntro, activePage, spaceBotOpen]);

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
    const target = detectTargetPage(prompt);
    setPendingPrompt(prompt);
    setPendingPhoto(imageDataUrl);
    navigateToPage(target, true);
  };

  const isStudioMode =
    activePage === 'game' ||
    activePage === 'app' ||
    activePage === 'animation' ||
    activePage === 'presentation';

  const isFullScreenEditor =
    activePage === 'canva-animation' ||
    activePage === 'canva-presentation' ||
    activePage === 'website' ||
    activePage === 'game' ||
    activePage === 'app' ||
    (activePage === 'play-game' && ironBellPlaying);

  return (
    <AuthProvider>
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
            />
          )}

          {activePage === 'create-hub' && (
            <CreationHubPage
              onCreateWebsite={() => navigateToPage('website')}
              onCreateApp={() => navigateToPage('app')}
              onOpenAnimationPresentation={() => navigateToPage('studio-hub')}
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

          {activePage === 'studio-hub' && (
            <StudioHubPage
              onSelectAnimation={() => navigateToPage('canva-animation')}
              onSelectPresentation={() => navigateToPage('canva-presentation')}
            />
          )}

          {activePage === 'canva-animation' && (
            <CanvaStudioPage
              kind="animation"
              initialPrompt={pendingPrompt}
              initialImageDataUrl={pendingPhoto}
              onDone={() => navigateToPage('home')}
              onBackToHub={() => navigateToPage('studio-hub')}
              onOpenUpgrade={() => setUpgradeOpen(true)}
            />
          )}

          {activePage === 'canva-presentation' && (
            <CanvaStudioPage
              kind="presentation"
              initialPrompt={pendingPrompt}
              initialImageDataUrl={pendingPhoto}
              onDone={() => navigateToPage('home')}
              onBackToHub={() => navigateToPage('studio-hub')}
              onOpenUpgrade={() => setUpgradeOpen(true)}
            />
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
              onModeChange={(nextMode) => {
                if (nextMode === 'animation') navigateToPage('canva-animation');
                else if (nextMode === 'presentation') navigateToPage('canva-presentation');
                else navigateToPage(nextMode);
              }}
              onOpenUpgrade={() => setUpgradeOpen(true)}
              onGoHome={() => navigateToPage('home')}
              onGoAbout={() => navigateToPage('about')}
            />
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
              <div className="flex items-center gap-2.5">
                <BrandEmblem size={24} />
                <span className="font-display font-bold tracking-[0.04em] text-slate-900 dark:text-slate-100">
                  MULTI STUDIO
                </span>
                <span aria-hidden="true" className="text-slate-400 dark:text-slate-500">·</span>
                <span>Developed by Prateek</span>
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

      {showIntro && (
        <IntroSplashScreen
          onEnter={() => {
            playWhooshSound();
            setShowIntro(false);
          }}
        />
      )}
      </div>
    </AuthProvider>
  );
}
