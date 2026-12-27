import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Box,
  Check,
  Code2,
  Crown,
  Download,
  FolderOpen,
  Gamepad2,
  History,
  Home,
  Info,
  KeyRound,
  LayoutDashboard,
  Maximize2,
  PanelLeft,
  Paperclip,
  Play,
  Plug,
  Plus,
  Rocket,
  Send,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Square,
  SquareStack,
  X,
} from 'lucide-react';
import {
  CreationMode,
  FREE_DAILY_LIMIT,
  GameDimension,
  MODE_METADATA,
  REMIX_CHIPS,
  StudioProject,
} from '../../studio/types';
import { STARTER_TEMPLATES } from '../../studio/starterTemplates';
import { generateSmartFallback } from '../../studio/smartFallback';
import { BUILD_STEPS } from '../../studio/integrations';
import {
  injectIntegrationsIntoHtml,
  loadIntegrationConfigs,
} from '../../studio/integrationInjector';
import { PublishedProject } from '../../studio/publishedStore';
import { CodeInspector } from './CodeInspector';
import { IntegrationsModal } from './IntegrationsModal';
import { PublishModal } from './PublishModal';
import { TouchControlsOverlay } from './TouchControlsOverlay';
import { sanitizeAndGuardWebsiteHtml } from '../../studio/websitePreviewGuard';

interface StudioWorkspaceProps {
  mode: CreationMode;
  initialPrompt?: string;
  initialImageDataUrl?: string | null;
  onModeChange: (mode: CreationMode) => void;
  onOpenUpgrade: () => void;
  onGoHome: () => void;
  onGoAbout: () => void;
}

type RailTab = 'home' | 'my' | 'library';

interface BuildMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  imageDataUrl?: string;
  isBuildCard?: boolean;
  buildStatus?: 'running' | 'complete' | 'error';
  buildStepsDone?: number;
  versionLabel?: string;
}

const GAME_GENRE_CHIPS = [
  { label: 'Bus Simulator 3D', dim: '3d' as GameDimension, prompt: 'Realistic 3D Bus Simulator driving on a mountain highway with steering wheel, speedometer, hills, trees, headlights, traffic, horn sound, and gas/brake touch controls' },
  { label: 'Car Racing 3D', dim: '3d' as GameDimension, prompt: 'High-speed 3D highway Car Racing game with neon track, traffic cars, nitro boost, speedometer, engine sound effects, and mobile touch controls' },
  { label: 'Sword Arena', dim: '2d' as GameDimension, prompt: 'Samurai Sword Fighting arena duel with combo slashes, parry/block, sparks, animated fighters, health bars, and clash audio' },
  { label: 'Space Shooter', dim: '2d' as GameDimension, prompt: 'Neon Space Shooter with enemy waves, boss fights, rapid lasers, shield power-ups, and explosive particle bursts' },
  { label: 'Maze Escape 3D', dim: '3d' as GameDimension, prompt: 'First-person 3D Maze Escape with glowing walls, collectible energy keys, patrolling bots, mini-map, and exit portal' },
  { label: 'Cricket Stadium', dim: '2d' as GameDimension, prompt: 'Stadium Cricket batting challenge with bowler deliveries, timing swing bar, fours/sixes, wickets counter, and crowd cheer sound' },
  { label: 'Boxing Ring', dim: '2d' as GameDimension, prompt: 'Championship Boxing ring match with jab, heavy hook, guard/dodge, stamina meter, knockdowns, and smart AI opponent' },
];

const APP_LIBRARY_CHIPS = [
  { label: 'Expense Tracker', prompt: 'Modern Expense Tracker & Budget Dashboard with live charts, categories, localStorage saving, and CSV export' },
  { label: 'Scientific Calculator', prompt: 'Sleek Scientific Calculator with history tape, memory buttons, keyboard support, and dark neon theme' },
  { label: 'Study Planner', prompt: 'Smart Study Planner with Pomodoro focus timer, daily task checklist, progress ring, and localStorage sync' },
  { label: 'Notes & Markdown', prompt: 'Minimal Notes App with folders, search bar, live formatting, pinning, and auto-save' },
];

const STORAGE_PROJECTS_KEY = 'multi_studio_projects_v3';
const STORAGE_QUOTA_KEY = 'multi_studio_quota_v1';
const STORAGE_INTEGRATIONS_KEY = 'multi_studio_integrations_v1';

function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

function loadQuota(): { dateKey: string; used: number } {
  const today = getTodayKey();
  try {
    const raw = localStorage.getItem(STORAGE_QUOTA_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (p.dateKey === today && typeof p.used === 'number') return p;
    }
  } catch {
    // ignore
  }
  return { dateKey: today, used: 0 };
}

function loadSavedProjects(): StudioProject[] {
  try {
    const raw = localStorage.getItem(STORAGE_PROJECTS_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (Array.isArray(p)) return p;
    }
  } catch {
    // ignore
  }
  return [];
}

function loadIntegrations(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_INTEGRATIONS_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (Array.isArray(p)) return p;
    }
  } catch {
    // ignore
  }
  return ['firebase', 'google-sheets'];
}

export const StudioWorkspace: React.FC<StudioWorkspaceProps> = ({
  mode,
  initialPrompt = '',
  initialImageDataUrl = null,
  onModeChange,
  onOpenUpgrade,
  onGoHome,
  onGoAbout,
}) => {
  const isGame = mode === 'game';
  const meta = MODE_METADATA[mode];

  const [railOpen, setRailOpen] = useState(true);
  const [railTab, setRailTab] = useState<RailTab>('home');
  const [gameDimension, setGameDimension] = useState<GameDimension>('3d');
  const [chatInput, setChatInput] = useState(initialPrompt);
  const [referencePhoto, setReferencePhoto] = useState<string | null>(initialImageDataUrl);

  const [projects, setProjects] = useState<StudioProject[]>(() => loadSavedProjects());
  const [quota, setQuota] = useState(() => loadQuota());
  const [connectedIntegrations, setConnectedIntegrations] = useState<string[]>(() =>
    loadIntegrations()
  );

  const [rawCode, setRawCode] = useState<string>(isGame ? '' : STARTER_TEMPLATES[mode]);
  const [currentTitle, setCurrentTitle] = useState<string>(
    isGame ? 'New 3D Game Project' : meta.starterTitle
  );
  const [currentDesc, setCurrentDesc] = useState<string>(
    isGame
      ? 'Describe your 2D or 3D game in the AI Studio panel on the right — or pick a starter from Library.'
      : 'An interactive web app generated live with real local & cloud integration hooks.'
  );
  const [isRunning, setIsRunning] = useState(true);
  const [iframeKey, setIframeKey] = useState(1);
  const [showCode, setShowCode] = useState(false);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [customizeControlsOpen, setCustomizeControlsOpen] = useState(false);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [serverKeyConfigured, setServerKeyConfigured] = useState<boolean | null>(null);
  const [keyConnectNote, setKeyConnectNote] = useState<string | null>(null);
  const [integrationsOpen, setIntegrationsOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [publishedInfo, setPublishedInfo] = useState<PublishedProject | null>(null);
  const [configVersion, setConfigVersion] = useState(0);

  const [messages, setMessages] = useState<BuildMessage[]>(() => [
    {
      id: `init_${mode}`,
      role: 'assistant',
      text: isGame
        ? 'Welcome to **AI Game Studio**! Describe any **3D** or **2D** game (e.g., *"Bus Simulator 3D with mountains"*, *"Car Racing"*, *"Cricket"*), or ask for upgrades like **"Add mountains"** or **"Make it faster"**.'
        : 'Welcome to **AI App Studio**! Tell me what web app you want to build, then ask for follow-up upgrades anytime.',
    },
  ]);

  const [isGenerating, setIsGenerating] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const stepTimerRef = useRef<number | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const previewIframeRef = useRef<HTMLIFrameElement | null>(null);
  const fullscreenIframeRef = useRef<HTMLIFrameElement | null>(null);
  const autoStartedRef = useRef(false);

  // Always inject real enabled integrations into the active HTML bundle
  const liveBundleHtml = React.useMemo(() => {
    if (!rawCode) return '';
    return injectIntegrationsIntoHtml(
      rawCode,
      connectedIntegrations,
      loadIntegrationConfigs()
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawCode, connectedIntegrations, configVersion]);

  const modeProjects = projects.filter((p) => p.mode === mode);
  const remainingToday = Math.max(0, FREE_DAILY_LIMIT - quota.used);

  useEffect(() => {
    const latest = projects.find((p) => p.mode === mode);
    if (latest && !initialPrompt) {
      setRawCode(latest.html);
      setCurrentTitle(latest.title);
      setCurrentDesc(latest.prompt.slice(0, 140));
      if (latest.gameDimension) setGameDimension(latest.gameDimension);
    } else if (!isGame) {
      setRawCode(STARTER_TEMPLATES[mode]);
      setCurrentTitle(MODE_METADATA[mode].starterTitle);
    } else {
      setRawCode('');
      setCurrentTitle('New 3D Game Project');
    }
    setPublishedInfo(null);
    setIframeKey((k) => k + 1);
    autoStartedRef.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  useEffect(() => {
    if (initialPrompt && !autoStartedRef.current) {
      autoStartedRef.current = true;
      const wants2D = /\b2d\b|canvas 2d/i.test(initialPrompt) && !/\b3d\b/i.test(initialPrompt);
      const dim: GameDimension = wants2D ? '2d' : '3d';
      if (isGame) setGameDimension(dim);
      void sendBuildMessage(initialPrompt, dim, initialImageDataUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt, initialImageDataUrl]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ block: 'end' });
  }, [messages]);

  useEffect(() => {
    return () => {
      if (stepTimerRef.current) window.clearInterval(stepTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!settingsOpen) return;
    setKeyConnectNote(null);
    fetch('/api/studio/key-status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d.configured === 'boolean') {
          setServerKeyConfigured(d.configured);
        }
      })
      .catch(() => {});
  }, [settingsOpen]);

  const flashNotice = (msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => setStatusNotice((prev) => (prev === msg ? null : prev)), 3200);
  };

  const toggleIntegration = (id: string) => {
    setConnectedIntegrations((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(STORAGE_INTEGRATIONS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      setIframeKey((k) => k + 1);
      flashNotice(`Updated active SDKs (${next.length} injected)`);
      return next;
    });
  };

  const saveSnapshot = (entry: StudioProject) => {
    setProjects((prev) => {
      const next = [entry, ...prev.filter((p) => p.id !== entry.id)].slice(0, 24);
      try {
        localStorage.setItem(STORAGE_PROJECTS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const updateBuildCard = (id: string, patch: Partial<BuildMessage>) => {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  };

  const sendBuildMessage = async (
    rawPrompt?: string,
    overrideDim?: GameDimension,
    overridePhoto?: string | null,
    explicitRemix?: { label: string; instruction: string }
  ) => {
    const text = (rawPrompt ?? chatInput).trim();
    const photo = overridePhoto !== undefined ? overridePhoto : referencePhoto;
    if ((!text && !explicitRemix) || isGenerating) return;

    let effectiveDim: GameDimension = overrideDim ?? gameDimension;
    if (isGame && /\bmake it 3d\b|\b3d\b|three\.?js/i.test(text)) {
      effectiveDim = '3d';
      setGameDimension('3d');
    } else if (isGame && /\bmake it 2d\b|\b2d\b/i.test(text)) {
      effectiveDim = '2d';
      setGameDimension('2d');
    }

    const isRemix = Boolean(explicitRemix || (rawCode && modeProjects.length > 0));
    const userMsg: BuildMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: explicitRemix ? `Upgrade: ${explicitRemix.label}` : text,
      imageDataUrl: photo ?? undefined,
    };
    const buildId = `b_${Date.now() + 1}`;
    const buildMsg: BuildMessage = {
      id: buildId,
      role: 'assistant',
      text: isRemix
        ? `Applying your update to **${currentTitle}**...`
        : isGame
        ? `Building a real **${effectiveDim.toUpperCase()}** game (${effectiveDim === '3d' ? 'Three.js' : 'HTML5 Canvas'}) with ${connectedIntegrations.length} active SDKs...`
        : `Building your interactive **App** with ${connectedIntegrations.length} active SDKs...`,
      isBuildCard: true,
      buildStatus: 'running',
      buildStepsDone: 1,
    };

    setMessages((prev) => [...prev, userMsg, buildMsg]);
    setChatInput('');
    setReferencePhoto(null);
    setIsGenerating(true);

    if (stepTimerRef.current) window.clearInterval(stepTimerRef.current);
    let cursor = 1;
    stepTimerRef.current = window.setInterval(() => {
      cursor = Math.min(7, cursor + 1);
      updateBuildCard(buildId, { buildStepsDone: cursor });
    }, 450);

    try {
      const res = await fetch('/api/studio/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          gameDimension: isGame ? effectiveDim : undefined,
          prompt: text || currentTitle,
          currentCode: isRemix ? rawCode : undefined,
          remixInstruction: explicitRemix?.instruction ?? (isRemix ? text : undefined),
          referenceImageDataUrl: photo ?? undefined,
          enabledIntegrations: connectedIntegrations,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (stepTimerRef.current) {
        window.clearInterval(stepTimerRef.current);
        stepTimerRef.current = null;
      }

      if (isGame) {
        if (!res.ok || !data.html || typeof data.html !== 'string') {
          throw new Error(
            data.error || 'AI Studio API Key needed or busy — please retry in 5 seconds'
          );
        }
        const nextTitle = String(data.title || text.slice(0, 52));
        const vNum = modeProjects.length + 1;
        setRawCode(data.html);
        setCurrentTitle(nextTitle);
        setCurrentDesc(text.slice(0, 150) || nextTitle);
        setIsRunning(true);
        setIframeKey((k) => k + 1);
        setPublishedInfo(null);

        const today = getTodayKey();
        const nextQuota =
          quota.dateKey === today ? { dateKey: today, used: quota.used + 1 } : { dateKey: today, used: 1 };
        setQuota(nextQuota);
        try {
          localStorage.setItem(STORAGE_QUOTA_KEY, JSON.stringify(nextQuota));
        } catch {
          // ignore
        }

        saveSnapshot({
          id: `v_${Date.now()}`,
          mode: 'game',
          gameDimension: effectiveDim,
          title: nextTitle,
          prompt: text || nextTitle,
          html: data.html,
          updatedAt: new Date().toISOString(),
        });

        updateBuildCard(buildId, {
          text: isRemix
            ? `Done! Updated **${nextTitle}** (v${vNum}) live in the center stage.`
            : `Done! Built **${nextTitle}** (${effectiveDim.toUpperCase()}) with real interactive controls and active SDKs.`,
          buildStatus: 'complete',
          buildStepsDone: 8,
          versionLabel: `v${vNum}`,
        });
        flashNotice(`Live Preview updated (v${vNum})`);
        return;
      }

      // App mode
      let nextHtml = '';
      let nextTitle = '';
      if (res.ok && !data.useFallback && typeof data.html === 'string' && data.html.length > 180) {
        nextHtml = data.html;
        nextTitle = String(data.title || text.slice(0, 50));
      } else {
        const fb = generateSmartFallback(mode, text || currentTitle, isRemix ? rawCode : undefined, explicitRemix?.label);
        nextHtml = fb.html;
        nextTitle = fb.title;
      }
      const vNum = modeProjects.length + 1;
      setRawCode(nextHtml);
      setCurrentTitle(nextTitle);
      setCurrentDesc(text.slice(0, 150) || nextTitle);
      setIsRunning(true);
      setIframeKey((k) => k + 1);
      saveSnapshot({
        id: `v_${Date.now()}`,
        mode,
        title: nextTitle,
        prompt: text || nextTitle,
        html: nextHtml,
        updatedAt: new Date().toISOString(),
      });
      updateBuildCard(buildId, {
        text: `Done! **${nextTitle}** (v${vNum}) is live and connected with ${connectedIntegrations.length} active SDKs.`,
        buildStatus: 'complete',
        buildStepsDone: 8,
        versionLabel: `v${vNum}`,
      });
      flashNotice(`Live Preview updated (v${vNum})`);
    } catch (err) {
      if (stepTimerRef.current) {
        window.clearInterval(stepTimerRef.current);
        stepTimerRef.current = null;
      }
      const msg =
        err instanceof Error
          ? err.message
          : 'AI Studio API Key needed or busy — please retry in 5 seconds';
      updateBuildCard(buildId, {
        text: msg,
        buildStatus: 'error',
        buildStepsDone: 0,
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadHtml = () => {
    if (!liveBundleHtml) {
      flashNotice('Build a project in AI Studio first');
      return;
    }
    const slug =
      currentTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) ||
      `multi-studio-${mode}`;
    const blob = new Blob([liveBundleHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    flashNotice(`Downloaded ${slug}.html (with active SDKs)`);
  };

  const handleStartNew = () => {
    setRawCode(isGame ? '' : STARTER_TEMPLATES[mode]);
    setCurrentTitle(isGame ? `New ${gameDimension.toUpperCase()} Game` : 'New App Project');
    setCurrentDesc('Describe your idea in the AI Studio panel on the right.');
    setPublishedInfo(null);
    setMessages([
      {
        id: `fresh_${Date.now()}`,
        role: 'assistant',
        text: isGame
          ? 'Ready for a fresh build! Choose **3D Game** or **2D Game**, then describe your idea.'
          : 'Ready for a fresh app! Describe the tool or dashboard you want to create.',
      },
    ]);
    setRailTab('home');
    setIframeKey((k) => k + 1);
  };

  return (
    <div className="fixed inset-0 z-[65] flex flex-col bg-[#f8fafc] text-slate-900 overflow-hidden">
      {/* Ultra-Clean Minimal White Header with Single Consolidated Settings (⚙️) Icon */}
      <header className="h-14 shrink-0 px-3 sm:px-5 flex items-center justify-between gap-3 bg-white/95 backdrop-blur-md border-b border-slate-200/90">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setRailOpen((v) => !v)}
            aria-label="Toggle navigation rail"
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <PanelLeft size={18} />
          </button>
          <button
            type="button"
            onClick={onGoHome}
            className="flex items-center gap-2.5 text-left cursor-pointer group"
          >
            <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 to-sky-500 flex items-center justify-center text-white shadow-sm shrink-0">
              {isGame ? <Gamepad2 size={17} /> : <LayoutDashboard size={17} />}
            </span>
            <span className="font-display text-[17px] font-bold tracking-tight text-slate-900 whitespace-nowrap">
              {isGame ? 'Game ' : 'App '}
              <span className="text-blue-600">Studio</span>
            </span>
          </button>
        </div>

        {/* Right Side: Optional Published Live ✓ Badge + Single Settings (⚙️) Icon */}
        <div className="flex items-center gap-2.5 shrink-0">
          {publishedInfo?.isLive && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[12px] font-semibold text-emerald-700 whitespace-nowrap">
              <Check size={13} strokeWidth={2.5} />
              <span>Published Live</span>
            </span>
          )}

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            title="Studio Settings"
            aria-label="Open Studio Settings"
            className="w-9 h-9 rounded-xl bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 hover:text-slate-900 flex items-center justify-center cursor-pointer shadow-xs transition-all"
          >
            <Settings size={18} />
          </button>
        </div>
      </header>

      {/* Main 3-Column Split-Screen Body */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* LEFT COLLAPSIBLE WHITE RAIL */}
        {railOpen && (
          <aside className="hidden lg:flex w-[218px] shrink-0 flex-col justify-between bg-white border-r border-slate-200/90 p-3 gap-3">
            <div className="space-y-1">
              <button
                type="button"
                onClick={onGoHome}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <Home size={16} />
                <span>Home</span>
              </button>
              <button
                type="button"
                onClick={() => setRailTab(railTab === 'my' ? 'home' : 'my')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-semibold transition-colors cursor-pointer ${
                  railTab === 'my'
                    ? 'bg-blue-50 text-blue-700 border border-blue-200/80'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Gamepad2 size={16} />
                <span>{isGame ? 'My Games' : 'My Apps'}</span>
              </button>
              <button
                type="button"
                onClick={handleStartNew}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <Plus size={16} />
                <span>Create New</span>
              </button>
              <button
                type="button"
                onClick={() => setRailTab(railTab === 'library' ? 'home' : 'library')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-semibold transition-colors cursor-pointer ${
                  railTab === 'library'
                    ? 'bg-blue-50 text-blue-700 border border-blue-200/80'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <FolderOpen size={16} />
                <span>Library</span>
              </button>
              <button
                type="button"
                onClick={onGoAbout}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <Info size={16} />
                <span>About Us</span>
              </button>
            </div>

            {/* Dynamic Saved / Library Drawer inside Rail */}
            {railTab === 'my' && (
              <div className="flex-1 overflow-y-auto rounded-xl bg-slate-50 border border-slate-200 p-2 space-y-1.5 studio-scroll">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-1.5 pt-0.5">
                  Saved ({modeProjects.length})
                </div>
                {modeProjects.length === 0 ? (
                  <p className="text-[11.5px] text-slate-500 px-1.5 py-2">
                    Your generated builds save here automatically.
                  </p>
                ) : (
                  modeProjects.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setRawCode(p.html);
                        setCurrentTitle(p.title);
                        setCurrentDesc(p.prompt.slice(0, 140));
                        if (p.gameDimension) setGameDimension(p.gameDimension);
                        setIframeKey((k) => k + 1);
                      }}
                      className="w-full text-left px-2.5 py-2 rounded-lg bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-300 text-[12px] font-medium text-slate-800 truncate cursor-pointer transition-colors"
                    >
                      {p.title}
                    </button>
                  ))
                )}
              </div>
            )}

            {railTab === 'library' && (
              <div className="flex-1 overflow-y-auto rounded-xl bg-slate-50 border border-slate-200 p-2 space-y-1.5 studio-scroll">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-1.5 pt-0.5">
                  Starter Ideas
                </div>
                {(isGame ? GAME_GENRE_CHIPS : APP_LIBRARY_CHIPS).map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() =>
                      void sendBuildMessage(
                        item.prompt,
                        isGame && 'dim' in item ? (item.dim as GameDimension) : gameDimension
                      )
                    }
                    className="w-full text-left px-2.5 py-2 rounded-lg bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-300 text-[12px] font-medium text-slate-700 hover:text-blue-700 cursor-pointer transition-colors"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-2.5">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-center space-y-2">
                <Crown size={18} className="text-amber-500 mx-auto" />
                <div className="font-display text-[13px] font-bold text-slate-900">Go Pro</div>
                <p className="text-[11px] text-slate-500 leading-snug tabular-nums">
                  {remainingToday}/{FREE_DAILY_LIMIT} free builds left today
                </p>
                <button
                  type="button"
                  onClick={onOpenUpgrade}
                  className="w-full py-1.5 rounded-lg text-[12px] font-bold bg-slate-900 text-white hover:bg-slate-800 cursor-pointer transition-colors"
                >
                  Upgrade
                </button>
              </div>
              <div className="text-center text-[11px] text-slate-500">
                Made by <strong className="text-slate-900">Prateek</strong>
              </div>
            </div>
          </aside>
        )}

        {/* CENTER LIVE STAGE + RIGHT AI STUDIO CHAT PANEL */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-[minmax(0,1.42fr)_minmax(340px,0.92fr)] min-w-0 min-h-0 overflow-y-auto lg:overflow-hidden">
          {/* CENTER LIVE STAGE */}
          <main className="flex flex-col min-w-0 min-h-0 p-3 sm:p-5 gap-3.5 bg-[#f8fafc]">
            <div className="flex-1 flex flex-col min-h-[420px] rounded-2xl bg-white border border-slate-200/90 overflow-hidden shadow-[0_12px_40px_rgba(15,23,42,0.06)]">
              {/* Minimal Stage Header */}
              <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-slate-100 bg-white">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
                    {isGame ? (
                      <Gamepad2 size={18} className="text-blue-600" />
                    ) : (
                      <LayoutDashboard size={18} className="text-blue-600" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-display text-[15px] font-bold text-slate-900 truncate">
                      {currentTitle}
                    </h2>
                    <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-slate-500">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isRunning && liveBundleHtml ? 'bg-emerald-500' : 'bg-slate-300'
                        }`}
                      />
                      <span className={isRunning && liveBundleHtml ? 'text-emerald-700' : ''}>
                        {isRunning && liveBundleHtml
                          ? 'Live Preview'
                          : liveBundleHtml
                          ? 'Paused'
                          : 'Ready to Build'}
                      </span>
                      {statusNotice && (
                        <span className="text-blue-600 ml-2 truncate">· {statusNotice}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (!liveBundleHtml) return;
                      setIsRunning((v) => !v);
                    }}
                    disabled={!liveBundleHtml}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-[12px] font-semibold bg-slate-100 border border-slate-200 text-slate-700 hover:bg-slate-200/70 disabled:opacity-40 cursor-pointer transition-colors"
                  >
                    {isRunning ? <Square size={12} /> : <Play size={12} />}
                    <span>{isRunning ? 'Stop' : 'Run'}</span>
                  </button>
                </div>
              </div>

              {/* Real 3D / 2D Interactive Stage */}
              <div className="relative flex-1 bg-slate-50 min-h-[300px]">
                {isGenerating && (
                  <div className="absolute inset-0 z-20 bg-white/80 backdrop-blur-xs flex items-center justify-center p-4">
                    <div className="rounded-2xl border border-slate-200 bg-white px-6 py-4 text-center shadow-xl">
                      <div className="h-1.5 w-48 rounded-full overflow-hidden bg-slate-100 mb-3 mx-auto">
                        <div className="h-full w-full animate-ms-shimmer" />
                      </div>
                      <p className="font-display text-[15px] font-bold text-slate-900">
                        Generating {isGame ? `${gameDimension.toUpperCase()} Game` : 'App'}...
                      </p>
                    </div>
                  </div>
                )}

                {showCode ? (
                  <CodeInspector
                    code={
                      liveBundleHtml ||
                      '// Build a project in AI Studio to view injected source code & SDKs.'
                    }
                    onChangeCode={setRawCode}
                    onApplyCode={() => {
                      setIsRunning(true);
                      setIframeKey((k) => k + 1);
                      flashNotice('Applied manual edits');
                    }}
                    onCopy={async () => {
                      try {
                        await navigator.clipboard.writeText(liveBundleHtml);
                        setCopiedCode(true);
                        window.setTimeout(() => setCopiedCode(false), 1800);
                      } catch {
                        // ignore
                      }
                    }}
                    copied={copiedCode}
                  />
                ) : liveBundleHtml && isRunning ? (
                  <>
                    <iframe
                      ref={previewIframeRef}
                      key={iframeKey}
                      title={`${currentTitle} live stage`}
                      srcDoc={sanitizeAndGuardWebsiteHtml(liveBundleHtml, currentTitle, 'default')}
                      sandbox="allow-scripts allow-forms allow-modals"
                      className="w-full h-full border-0 block bg-[#040812]"
                    />
                    <TouchControlsOverlay
                      visible={isGame && customizeControlsOpen}
                      iframeRef={previewIframeRef}
                      onClose={() => setCustomizeControlsOpen(false)}
                    />
                  </>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[radial-gradient(circle_at_center,rgba(37,99,235,0.06),transparent_65%)]">
                    <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-center mb-4">
                      {isGame ? (
                        <Gamepad2 size={32} className="text-blue-600" />
                      ) : (
                        <LayoutDashboard size={32} className="text-blue-600" />
                      )}
                    </div>
                    <h3 className="font-display text-xl font-bold text-slate-900 mb-1.5">
                      {liveBundleHtml
                        ? 'Preview Paused'
                        : `Build a Real ${isGame ? `${gameDimension.toUpperCase()} Game` : 'Web App'}`}
                    </h3>
                    <p className="text-[13.5px] text-slate-500 max-w-md mb-5 leading-relaxed">
                      {liveBundleHtml
                        ? 'Tap Play Game below to resume the interactive stage.'
                        : 'Pick a quick launch below or describe your idea in the AI Studio chat panel.'}
                    </p>
                    <div className="flex flex-wrap justify-center gap-2">
                      {(isGame ? GAME_GENRE_CHIPS.slice(0, 4) : APP_LIBRARY_CHIPS).map((g) => (
                        <button
                          key={g.label}
                          type="button"
                          onClick={() =>
                            void sendBuildMessage(
                              g.prompt,
                              isGame && 'dim' in g ? (g.dim as GameDimension) : gameDimension
                            )
                          }
                          className="px-4 py-2 rounded-xl text-[12.5px] font-semibold bg-white border border-slate-200 text-slate-700 hover:border-blue-300 hover:text-blue-700 hover:bg-blue-50/50 cursor-pointer shadow-xs transition-all"
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Clean Single Primary Action Row Below Viewport */}
              <div className="p-3.5 bg-white border-t border-slate-100 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    if (!liveBundleHtml) {
                      void sendBuildMessage(
                        isGame ? GAME_GENRE_CHIPS[0].prompt : APP_LIBRARY_CHIPS[0].prompt,
                        isGame ? '3d' : gameDimension
                      );
                      return;
                    }
                    setShowCode(false);
                    setIsRunning(true);
                    setIframeKey((k) => k + 1);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-[14px] font-bold text-white bg-blue-600 hover:bg-blue-500 cursor-pointer shadow-sm transition-colors"
                >
                  <Play size={16} fill="currentColor" />
                  <span>{isGame ? 'Play Game' : 'Run App'}</span>
                </button>
              </div>
            </div>

            {/* Clean White Game / App Info Card */}
            <div className="rounded-2xl bg-white border border-slate-200/90 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-[0_6px_24px_rgba(15,23,42,0.03)]">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 font-display text-[13.5px] font-bold text-slate-900">
                  <Sparkles size={13} className="text-blue-600" />
                  <span>{isGame ? 'Game Info' : 'App Info'}</span>
                </div>
                <p className="text-[12.5px] text-slate-500 mt-0.5 truncate">{currentDesc}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0 text-[11.5px] font-semibold text-slate-500">
                {isGame && <span>{gameDimension.toUpperCase()}</span>}
                <span>·</span>
                <span>{isGame ? 'Interactive' : 'Web App'}</span>
              </div>
            </div>
          </main>

          {/* RIGHT AI STUDIO CHAT PANEL — Clean Pure White */}
          <aside className="flex flex-col min-h-[420px] lg:min-h-0 bg-white border-t lg:border-t-0 lg:border-l border-slate-200/90">
            <div className="flex items-center justify-between gap-2 px-4 py-3.5 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Sparkles size={16} className="text-blue-600" />
                <span className="font-display text-[15px] font-bold text-slate-900">AI Studio</span>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-600">
                gemini-helium
              </span>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 studio-scroll">
              {messages.map((m) =>
                m.role === 'user' ? (
                  <div key={m.id} className="flex justify-end items-start gap-2">
                    <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-blue-600 px-3.5 py-2.5 text-[13.5px] leading-relaxed text-white shadow-sm space-y-2">
                      {m.imageDataUrl && (
                        <img
                          src={m.imageDataUrl}
                          alt="Attached"
                          className="max-h-36 rounded-lg object-cover border border-white/30"
                        />
                      )}
                      <p className="whitespace-pre-wrap">{m.text}</p>
                    </div>
                  </div>
                ) : (
                  <div key={m.id} className="flex items-start gap-2.5">
                    <span className="w-7 h-7 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0 mt-0.5">
                      <Sparkles size={13} className="text-blue-600" />
                    </span>
                    <div className="flex-1 min-w-0 space-y-2.5">
                      <div className="rounded-2xl rounded-tl-sm bg-slate-50 border border-slate-200/90 px-3.5 py-3 text-[13px] leading-relaxed text-slate-700">
                        <p
                          dangerouslySetInnerHTML={{
                            __html: m.text
                              .replace(/&/g, '&amp;')
                              .replace(/</g, '&lt;')
                              .replace(/>/g, '&gt;')
                              .replace(
                                /\*\*(.+?)\*\*/g,
                                '<strong class="text-slate-900 font-bold">$1</strong>'
                              ),
                          }}
                        />
                      </div>

                      {m.isBuildCard && m.buildStatus !== 'error' && (
                        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2">
                          <div className="flex items-center justify-between text-[11.5px] font-semibold">
                            <span className="text-slate-700">
                              {m.buildStatus === 'complete'
                                ? 'Build Pipeline Complete'
                                : 'Building...'}
                            </span>
                            <span className="text-emerald-600 tabular-nums">
                              {m.buildStepsDone ?? 0}/8
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            {BUILD_STEPS.map((s) => {
                              const done = (m.buildStepsDone ?? 0) >= s.id;
                              return (
                                <div
                                  key={s.id}
                                  className={`flex items-center gap-1.5 text-[11px] px-2 py-1 rounded-lg border ${
                                    done
                                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700 font-medium'
                                      : 'bg-white border-slate-200 text-slate-400'
                                  }`}
                                >
                                  <span
                                    className={`w-3.5 h-3.5 rounded-full inline-flex items-center justify-center shrink-0 ${
                                      done ? 'bg-emerald-500 text-white' : 'border border-slate-300'
                                    }`}
                                  >
                                    {done && <Check size={9} strokeWidth={3} />}
                                  </span>
                                  <span className="truncate">{s.label}</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )
              )}

              {/* Quick Remix Chips */}
              {liveBundleHtml && !isGenerating && (
                <div className="flex flex-wrap gap-1.5 pt-1 pl-9">
                  {REMIX_CHIPS.slice(0, 3).map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() =>
                        void sendBuildMessage(undefined, undefined, null, {
                          label: chip.label,
                          instruction: chip.instruction,
                        })
                      }
                      className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-white border border-slate-200 text-slate-600 hover:border-blue-300 hover:text-blue-700 cursor-pointer transition-colors"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Clean White Chat Input Bar (Paperclip Photo Upload, Zero Microphone) */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendBuildMessage();
              }}
              className="p-3 border-t border-slate-100 bg-white space-y-2"
            >
              {referencePhoto && (
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-50 border border-emerald-200 text-[11.5px] text-slate-700">
                  <img
                    src={referencePhoto}
                    alt="Attached"
                    className="w-7 h-7 rounded object-cover"
                  />
                  <span>Photo attached</span>
                  <button
                    type="button"
                    onClick={() => setReferencePhoto(null)}
                    className="text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                </div>
              )}

              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (!f || !f.type.startsWith('image/') || f.size > 2.5 * 1024 * 1024) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result === 'string') setReferencePhoto(reader.result);
                  };
                  reader.readAsDataURL(f);
                }}
                className="hidden"
                aria-hidden="true"
              />

              <div className="flex items-center gap-2 rounded-full bg-slate-50 border border-slate-200 focus-within:border-blue-400 focus-within:bg-white px-3 py-1.5 transition-colors">
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  title="Attach photo"
                  aria-label="Attach photo"
                  className="p-2 rounded-full text-slate-500 hover:text-blue-600 hover:bg-slate-200/60 cursor-pointer shrink-0 transition-colors"
                >
                  <Paperclip size={16} />
                </button>
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={
                    isGame ? 'Ask anything about your game...' : 'Ask anything about your app...'
                  }
                  className="flex-1 min-w-0 bg-transparent text-[13.5px] text-slate-900 placeholder:text-slate-400 outline-none"
                />
                <button
                  type="submit"
                  disabled={isGenerating || !chatInput.trim()}
                  aria-label="Send build prompt"
                  className="w-9 h-9 rounded-full bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center disabled:opacity-40 cursor-pointer shrink-0 shadow-sm transition-colors"
                >
                  <Send size={15} />
                </button>
              </div>
            </form>
          </aside>
        </div>
      </div>

      {/* Consolidated White Settings Modal (All Workspace Tools Inside One ⚙️ Icon) */}
      {settingsOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Studio Settings"
          onClick={() => setSettingsOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[88vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 p-5 shadow-[0_24px_80px_rgba(15,23,42,0.18)] space-y-3 animate-ms-modal-in studio-scroll"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Settings size={18} className="text-slate-700" />
                <span className="font-display text-lg font-bold text-slate-900">
                  Studio Settings
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label="Close Settings"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Publish (Opens Simplified Status-Only Publish Modal — Zero URL Box) */}
            <button
              type="button"
              onClick={() => {
                setSettingsOpen(false);
                setPublishOpen(true);
              }}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-[13.5px] font-semibold bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200 text-emerald-800 cursor-pointer transition-colors"
            >
              <span className="inline-flex items-center gap-2.5">
                <Rocket size={16} />
                <span>{publishedInfo?.isLive ? 'Published Live ✓' : 'Publish Project'}</span>
              </span>
              <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-full bg-white/80 text-emerald-700 border border-emerald-200">
                {publishedInfo?.isLive ? 'Live' : 'Draft'}
              </span>
            </button>

            {/* 2D / 3D Mode Switcher (Game Studio Only) */}
            {isGame && (
              <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[13px] font-semibold text-slate-700">Game Engine Mode</span>
                <div className="inline-flex items-center p-0.5 rounded-lg bg-white border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setGameDimension('2d')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11.5px] font-bold cursor-pointer transition-all ${
                      gameDimension === '2d'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    <SquareStack size={11} />
                    2D
                  </button>
                  <button
                    type="button"
                    onClick={() => setGameDimension('3d')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11.5px] font-bold cursor-pointer transition-all ${
                      gameDimension === '3d'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    <Box size={11} />
                    3D
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  setRailOpen(true);
                  setRailTab('my');
                }}
                className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-[13.5px] font-medium bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 cursor-pointer transition-colors"
              >
                <span className="inline-flex items-center gap-2.5">
                  <History size={16} className="text-slate-500" />
                  <span>Versions &amp; History</span>
                </span>
                <span className="text-[11.5px] font-semibold text-slate-500 tabular-nums">
                  {modeProjects.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  setIntegrationsOpen(true);
                }}
                className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-[13.5px] font-medium bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 cursor-pointer transition-colors"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Plug size={16} className="text-slate-500" />
                  <span>Integrations (Active SDKs)</span>
                </span>
                <span className="text-[11.5px] font-semibold text-emerald-700 tabular-nums">
                  {connectedIntegrations.length} Active
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowCode((v) => !v);
                  setSettingsOpen(false);
                }}
                className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-[13.5px] font-medium bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 cursor-pointer transition-colors"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Code2 size={16} className="text-slate-500" />
                  <span>{showCode ? 'Hide Source Code' : 'View Source Code'}</span>
                </span>
                <span className="text-[11.5px] font-semibold text-slate-500">
                  {showCode ? 'Open' : 'Closed'}
                </span>
              </button>

              {isGame && (
                <button
                  type="button"
                  disabled={!liveBundleHtml}
                  onClick={() => {
                    setCustomizeControlsOpen((v) => !v);
                    setSettingsOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-[13.5px] font-medium bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 disabled:opacity-40 cursor-pointer transition-colors"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <SlidersHorizontal size={16} className="text-slate-500" />
                    <span>Customize Touch Controls</span>
                  </span>
                  <span className="text-[11.5px] font-semibold text-slate-500">
                    {customizeControlsOpen ? 'On' : 'Off'}
                  </span>
                </button>
              )}

              <button
                type="button"
                disabled={!liveBundleHtml}
                onClick={() => {
                  setSettingsOpen(false);
                  setFullscreenOpen(true);
                }}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-[13.5px] font-medium bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 disabled:opacity-40 cursor-pointer transition-colors"
              >
                <Maximize2 size={16} className="text-slate-500" />
                <span>Fullscreen Preview</span>
              </button>

              <button
                type="button"
                disabled={!liveBundleHtml}
                onClick={() => {
                  handleDownloadHtml();
                  setSettingsOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-[13.5px] font-medium bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 disabled:opacity-40 cursor-pointer transition-colors"
              >
                <Download size={16} className="text-slate-500" />
                <span>Download .html Bundle</span>
              </button>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-[12px] text-slate-600 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                  <KeyRound size={13} className="text-emerald-600" />
                  <span>Gemini API Key</span>
                </div>
                {serverKeyConfigured !== null && (
                  <span
                    className={`text-[10.5px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                      serverKeyConfigured
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        : 'bg-amber-50 border-amber-200 text-amber-700'
                    }`}
                  >
                    {serverKeyConfigured ? 'Connected' : 'Setup Needed'}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={async () => {
                  const aiStudio = (
                    window as unknown as {
                      aistudio?: { openSelectKey?: () => Promise<void> };
                    }
                  ).aistudio;
                  if (typeof aiStudio?.openSelectKey === 'function') {
                    try {
                      await aiStudio.openSelectKey();
                      setServerKeyConfigured(true);
                      setKeyConnectNote('Gemini API key connected.');
                    } catch {
                      setKeyConnectNote('Key selection was canceled.');
                    }
                  } else {
                    setKeyConnectNote(
                      'Configure GEMINI_API_KEY inside AI Studio Settings > Secrets to connect securely.'
                    );
                  }
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-[12.5px] font-bold text-white bg-slate-900 hover:bg-slate-800 cursor-pointer transition-colors"
              >
                <KeyRound size={14} />
                <span>Connect Gemini API Key</span>
              </button>
              {keyConnectNote && (
                <p className="text-[11.5px] text-emerald-700 font-medium">{keyConnectNote}</p>
              )}
              <p className="leading-relaxed text-[11.5px] text-slate-500">
                Your API key is managed securely on the server via{' '}
                <strong className="text-slate-800">Settings &gt; Secrets</strong> (
                <code className="text-blue-700 font-mono text-[10.5px]">GEMINI_API_KEY</code>).
              </p>
            </div>
          </div>
        </div>
      )}

      <IntegrationsModal
        open={integrationsOpen}
        connectedIds={connectedIntegrations}
        onToggleConnect={toggleIntegration}
        onConfigSaved={() => {
          setConfigVersion((v) => v + 1);
          setIframeKey((k) => k + 1);
        }}
        onClose={() => setIntegrationsOpen(false)}
      />

      <PublishModal
        open={publishOpen}
        onClose={() => setPublishOpen(false)}
        title={currentTitle}
        mode={mode}
        gameDimension={isGame ? gameDimension : undefined}
        html={liveBundleHtml}
        integrations={connectedIntegrations}
        existingPublished={publishedInfo}
        onPublishedChange={(proj) => {
          setPublishedInfo(proj);
          flashNotice(proj ? 'Published Live ✓' : 'Unpublished (Private draft)');
        }}
      />

      {fullscreenOpen && liveBundleHtml && (
        <div className="fixed inset-0 z-[95] bg-white flex flex-col">
          <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-white border-b border-slate-200">
            <span className="font-display font-bold text-slate-900 truncate">{currentTitle}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadHtml}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-semibold text-white bg-blue-600 hover:bg-blue-500 cursor-pointer"
              >
                <Download size={13} />
                Download .html
              </button>
              <button
                type="button"
                onClick={() => setFullscreenOpen(false)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-[12px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 cursor-pointer"
              >
                <ArrowLeft size={13} />
                Exit
              </button>
            </div>
          </div>
          <div className="relative flex-1 bg-[#040812]">
            <iframe
              ref={fullscreenIframeRef}
              key={`fs-${iframeKey}`}
              title={`${currentTitle} fullscreen`}
              srcDoc={sanitizeAndGuardWebsiteHtml(liveBundleHtml, currentTitle, 'default')}
              sandbox="allow-scripts allow-forms allow-modals"
              className="w-full h-full border-0 block"
            />
            <TouchControlsOverlay
              visible={isGame && customizeControlsOpen}
              iframeRef={fullscreenIframeRef}
              onClose={() => setCustomizeControlsOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
};
