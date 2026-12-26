import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Code2,
  Copy,
  Crown,
  Download,
  Eye,
  History,
  MessageCircle,
  Mic,
  MicOff,
  Monitor,
  QrCode,
  Rocket,
  Search,
  Send,
  Settings,
  Smartphone,
  Sparkles,
  Star,
  Tablet,
  X,
} from 'lucide-react';
import {
  PublishedProject,
  encodePlayableUrl,
} from '../../studio/publishedStore';
import { generateSmartFallback } from '../../studio/smartFallback';
import {
  PreviewStyleTheme,
  downloadStandaloneHtml,
  isHostAppHtml,
  sanitizeAndGuardWebsiteHtml,
} from '../../studio/websitePreviewGuard';
import { PublishModal } from './PublishModal';

type ViewportSize = 'desktop' | 'tablet' | 'mobile';

interface WebsiteVersion {
  id: string;
  label: string;
  title: string;
  prompt: string;
  html: string;
  createdAt: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

interface WebsiteBuilderPageProps {
  initialPrompt?: string;
  initialImageDataUrl?: string | null;
  onGoHome: () => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

const STORAGE_VERSIONS_KEY = 'website_builder_v2';

const STARTER_QUICK_PROMPTS = [
  'Modern AI startup SaaS landing page with pricing & features',
  'Luxury coffee shop e-commerce store with menu & cart',
  'Gaming esports arena hub with tournaments & leaderboards',
  'Personal creative developer portfolio with case studies',
];

const THEME_PILLS: Array<{ id: Exclude<PreviewStyleTheme, 'default'>; label: string; dot: string }> = [
  { id: 'cyber-neon', label: 'Cyber Neon', dot: 'bg-cyan-400' },
  { id: 'luxury-gold', label: 'Luxury Gold', dot: 'bg-amber-400' },
  { id: 'clean-minimal', label: 'Clean Minimal', dot: 'bg-slate-400' },
  { id: 'glass-dark', label: 'Glass Dark', dot: 'bg-emerald-400' },
];

const NEURAL_STEPS = [
  'Structuring UI',
  'Styling Glassmorphism',
  'Rendering Live Preview',
];

function isLegacyVersion(v: WebsiteVersion): boolean {
  const titleLower = String(v?.title || '').toLowerCase();
  const htmlLower = String(v?.html || '').toLowerCase();
  return (
    titleLower.includes('starter website') ||
    titleLower.includes('multi studio') ||
    htmlLower.includes('<title>starter website</title>') ||
    isHostAppHtml(v?.html || '')
  );
}

function shouldRemixExisting(prompt: string, hasActiveHtml: boolean): boolean {
  if (!hasActiveHtml) return false;
  const trimmed = prompt.trim();
  if (/^(change|update|edit|add|remove|delete|fix|tweak|modify|make it|make the|turn it|switch|replace|remix|adjust|rename|improve|recolor|restyle|move|resize|hide|show)\b/i.test(trimmed)) {
    return true;
  }
  return /\b(this website|current website|current page|above website|same site|existing site)\b/i.test(trimmed);
}

function renderBoldText(text: string): React.ReactNode {
  const parts = text.split(/(\*\*.+?\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="text-slate-900 font-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function loadSavedVersions(): WebsiteVersion[] {
  try {
    const raw = localStorage.getItem(STORAGE_VERSIONS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const clean = (parsed as WebsiteVersion[]).filter(
          (v) => v && typeof v.html === 'string' && v.html.trim().length > 80 && !isLegacyVersion(v)
        );
        if (clean.length !== parsed.length) {
          saveVersions(clean);
        }
        return clean;
      }
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

function saveVersions(list: WebsiteVersion[]) {
  try {
    localStorage.setItem(STORAGE_VERSIONS_KEY, JSON.stringify(list.slice(0, 18)));
  } catch {
    // ignore storage errors
  }
}

const HolographicGlobe: React.FC = () => (
  <div className="relative flex flex-col items-center justify-end pt-2 pb-1 select-none pointer-events-none">
    <div className="relative w-32 h-32 flex items-center justify-center">
      <div
        aria-hidden="true"
        className="absolute inset-1 rounded-full bg-[radial-gradient(circle_at_45%_40%,rgba(56,189,248,0.55),rgba(37,99,235,0.28)_55%,transparent_76%)] blur-md"
      />
      <svg
        viewBox="0 0 160 160"
        className="relative z-10 w-32 h-32 drop-shadow-[0_10px_22px_rgba(37,99,235,0.42)]"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="globeSphere" cx="38%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#bae6fd" />
            <stop offset="32%" stopColor="#38bdf8" />
            <stop offset="68%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#1e3a8a" />
          </radialGradient>
          <radialGradient id="globeHighlight" cx="30%" cy="25%" r="40%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="orbitRing" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.2" />
            <stop offset="50%" stopColor="#e0f2fe" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.25" />
          </linearGradient>
          <clipPath id="globeClip">
            <circle cx="80" cy="76" r="46" />
          </clipPath>
        </defs>
        <ellipse
          cx="80"
          cy="76"
          rx="62"
          ry="18"
          transform="rotate(-24 80 76)"
          fill="none"
          stroke="url(#orbitRing)"
          strokeWidth="2.6"
          strokeOpacity="0.55"
        />
        <circle cx="80" cy="76" r="46" fill="url(#globeSphere)" />
        <g clipPath="url(#globeClip)" fill="#4ade80" fillOpacity="0.72">
          <path d="M52 50c9-6 21-4 24 4 2 6-5 11-7 16-2 6 3 12-1 18-4 5-12 2-15-4-4-8-9-26-1-34z" />
          <path d="M84 56c10-8 26-4 32 7 5 9 1 19-6 22-6 3-11-3-16 0-5 2-4 12-10 15-5 2-9-6-8-14 1-10-1-23 8-30z" />
          <path d="M68 95c6-3 14-1 17 5 3 5 0 13-6 15-7 2-14-3-15-10-1-4 1-8 4-10z" fill="#86efac" fillOpacity="0.6" />
        </g>
        <g clipPath="url(#globeClip)" stroke="#e0f2fe" strokeOpacity="0.28" strokeWidth="0.9" fill="none">
          <ellipse cx="80" cy="76" rx="46" ry="14" />
          <ellipse cx="80" cy="76" rx="46" ry="30" />
          <ellipse cx="80" cy="76" rx="22" ry="46" />
          <line x1="80" y1="30" x2="80" y2="122" />
        </g>
        <circle cx="80" cy="76" r="46" fill="url(#globeHighlight)" />
        <circle cx="80" cy="76" r="46" fill="none" stroke="#bae6fd" strokeWidth="1.5" strokeOpacity="0.8" />
        <path
          d="M24 98 A62 18 -24 0 0 136 54"
          fill="none"
          stroke="url(#orbitRing)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="118" cy="63" r="3" fill="#ffffff" />
      </svg>
    </div>
    <div className="relative -mt-4 w-28 h-6 flex items-center justify-center">
      <div className="absolute inset-x-0 bottom-0 h-5 rounded-full bg-gradient-to-b from-sky-300 via-blue-500 to-blue-800 shadow-[0_6px_22px_rgba(37,99,235,0.5)] border border-sky-200/80" />
      <div className="absolute inset-x-3 top-0.5 h-2 rounded-full bg-sky-200/90 blur-[1px]" />
    </div>
  </div>
);

export const WebsiteBuilderPage: React.FC<WebsiteBuilderPageProps> = ({
  initialPrompt = '',
  initialImageDataUrl = null,
  onGoHome,
}) => {
  const [versions, setVersions] = useState<WebsiteVersion[]>(() => loadSavedVersions());
  const [activeVersionId, setActiveVersionId] = useState<string | null>(() => {
    const saved = loadSavedVersions();
    return saved[0]?.id ?? null;
  });
  const [viewport, setViewport] = useState<ViewportSize>('desktop');
  const [styleTheme, setStyleTheme] = useState<PreviewStyleTheme>('default');
  const [xrayOpen, setXrayOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(false);
  const [versionMenuOpen, setVersionMenuOpen] = useState(false);
  const [versionsModalOpen, setVersionsModalOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [previewFullscreen, setPreviewFullscreen] = useState(false);
  const [chatCollapsed, setChatCollapsed] = useState(false);
  const [publishedInfo, setPublishedInfo] = useState<PublishedProject | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [chatInput, setChatInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [neuralStepIdx, setNeuralStepIdx] = useState(0);
  const [isListening, setIsListening] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'u_hello',
      role: 'user',
      text: 'Hello Website!',
    },
    {
      id: 'a_hello',
      role: 'assistant',
      text: 'Hello! 👋\nHow can I help you today? Describe any website or tap the mic and I will build it live.',
    },
  ]);

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const settingsWrapRef = useRef<HTMLDivElement | null>(null);
  const versionWrapRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const autoRunRef = useRef(false);

  const activeVersion = useMemo(
    () => (activeVersionId ? versions.find((v) => v.id === activeVersionId) ?? null : null),
    [versions, activeVersionId]
  );

  const activeRawHtml = activeVersion?.html ?? '';
  const activeTitle = activeVersion?.title ?? 'Untitled Website';
  const activeVersionLabel = activeVersion?.label ?? 'v1.0.0';

  // Always sanitize & guard the HTML before placing it inside srcDoc so MULTI STUDIO never renders inside the preview.
  const guardedPreviewHtml = useMemo(() => {
    if (!activeRawHtml) return '';
    return sanitizeAndGuardWebsiteHtml(activeRawHtml, activeTitle, styleTheme);
  }, [activeRawHtml, activeTitle, styleTheme]);

  const codeLines = useMemo(() => {
    if (!guardedPreviewHtml) return [];
    return guardedPreviewHtml.split('\n');
  }, [guardedPreviewHtml]);

  const filteredVersions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return versions;
    return versions.filter(
      (v) =>
        v.title.toLowerCase().includes(q) ||
        v.label.toLowerCase().includes(q) ||
        v.prompt.toLowerCase().includes(q)
    );
  }, [versions, searchQuery]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((prev) => (prev === msg ? null : prev)), 2800);
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ block: 'end' });
  }, [messages, isGenerating]);

  useEffect(() => {
    if (!isGenerating) {
      setNeuralStepIdx(0);
      return;
    }
    const timer = window.setInterval(() => {
      setNeuralStepIdx((idx) => (idx < NEURAL_STEPS.length - 1 ? idx + 1 : idx));
    }, 1100);
    return () => window.clearInterval(timer);
  }, [isGenerating]);

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (settingsWrapRef.current && !settingsWrapRef.current.contains(target)) {
        setSettingsMenuOpen(false);
      }
      if (versionWrapRef.current && !versionWrapRef.current.contains(target)) {
        setVersionMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    return () => {
      document.removeEventListener('mousedown', onOutsideClick);
      recognitionRef.current?.stop();
    };
  }, []);

  const handleToggleVoice = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) {
      showToast('Voice input not supported in this browser');
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = 'en-US';
      recognition.continuous = false;
      recognition.interimResults = true;

      recognition.onresult = (event) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0]?.transcript || '';
        }
        if (transcript.trim()) {
          setChatInput(transcript.trim());
        }
      };
      recognition.onerror = () => {
        setIsListening(false);
        showToast('Could not capture voice — please type your prompt');
      };
      recognition.onend = () => {
        setIsListening(false);
        inputRef.current?.focus();
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      showToast('Microphone unavailable right now');
    }
  };

  const handleGenerateWebsite = async (rawPrompt?: string, photoDataUrl?: string | null) => {
    const text = (rawPrompt ?? chatInput).trim();
    if (!text || isGenerating) return;

    const isRemix = shouldRemixExisting(text, Boolean(activeRawHtml));
    const baseHtmlForRemix = isRemix ? activeRawHtml : undefined;
    setMessages((prev) => [
      ...prev,
      { id: `u_${Date.now()}`, role: 'user', text },
    ]);
    setChatInput('');
    setIsGenerating(true);
    setNeuralStepIdx(0);

    let finalHtml = '';
    let finalTitle = '';
    let usedLocalFallback = false;

    const controller = new AbortController();
    // Fast 20s timeout so smart standalone fallback triggers promptly instead of hanging.
    const timeoutId = window.setTimeout(() => controller.abort(), 20000);

    try {
      const res = await fetch('/api/studio/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          mode: 'website',
          prompt: text,
          currentCode: baseHtmlForRemix,
          remixInstruction: isRemix ? text : undefined,
          referenceImageDataUrl: photoDataUrl ?? undefined,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && typeof data.html === 'string' && data.html.trim().length > 80) {
        const lowerHtml = data.html.toLowerCase();
        if (
          !lowerHtml.includes('<title>starter website</title>') &&
          !isHostAppHtml(data.html)
        ) {
          finalHtml = data.html;
          finalTitle = String(data.title || text.slice(0, 48));
        } else {
          usedLocalFallback = true;
        }
      } else {
        usedLocalFallback = true;
      }
    } catch {
      usedLocalFallback = true;
    } finally {
      window.clearTimeout(timeoutId);
    }

    if (usedLocalFallback || !finalHtml || isHostAppHtml(finalHtml)) {
      const built = generateSmartFallback(
        'website',
        text,
        baseHtmlForRemix,
        isRemix ? text : undefined
      );
      finalHtml = built.html;
      finalTitle = built.title;
    }

    const sanitizedForStorage = sanitizeAndGuardWebsiteHtml(
      finalHtml,
      finalTitle || text.slice(0, 48),
      'default'
    );

    const nextPatchNum = versions.length;
    const nextLabel = `v1.0.${nextPatchNum}`;
    const newVersion: WebsiteVersion = {
      id: `wv_${Date.now()}`,
      label: nextLabel,
      title: finalTitle || text.slice(0, 48),
      prompt: text,
      html: sanitizedForStorage,
      createdAt: new Date().toISOString(),
    };

    const updated = [newVersion, ...versions].slice(0, 18);
    setVersions(updated);
    saveVersions(updated);
    setActiveVersionId(newVersion.id);
    setPublishedInfo(null);
    setXrayOpen(false);

    setMessages((prev) => [
      ...prev,
      {
        id: `a_${Date.now()}`,
        role: 'assistant',
        text: isRemix
          ? `Updated **${newVersion.title}** to **${nextLabel}**! View and test the live interactive website on the left.`
          : `Built **${newVersion.title}** (${nextLabel}) with responsive Tailwind CSS, mobile menu, interactive filters, modal, FAQ, and working contact form. It is live on the left! 🚀`,
      },
    ]);
    showToast(`Built ${nextLabel} live`);
    setIsGenerating(false);
  };

  useEffect(() => {
    if (initialPrompt && !autoRunRef.current) {
      autoRunRef.current = true;
      void handleGenerateWebsite(initialPrompt, initialImageDataUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt, initialImageDataUrl]);

  const handleRestoreVersion = (ver: WebsiteVersion) => {
    setActiveVersionId(ver.id);
    setVersionMenuOpen(false);
    setVersionsModalOpen(false);
    setPublishedInfo(null);
    showToast(`Restored ${ver.label}`);
  };

  const handleCopySourceCode = async () => {
    if (!guardedPreviewHtml) return;
    try {
      await navigator.clipboard.writeText(guardedPreviewHtml);
      setCopiedCode(true);
      showToast('Code copied');
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      showToast('Unable to copy automatically');
    }
  };

  const handleDownloadCode = () => {
    if (!guardedPreviewHtml) {
      showToast('Generate a website first');
      return;
    }
    downloadStandaloneHtml(activeTitle, guardedPreviewHtml);
    showToast('Downloaded standalone HTML');
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    const match = filteredVersions[0];
    if (match && match.id !== activeVersionId) {
      handleRestoreVersion(match);
    } else if (!match) {
      void handleGenerateWebsite(q);
      setSearchQuery('');
    }
  };

  const viewportWidthClass =
    viewport === 'mobile'
      ? 'w-[390px] max-w-full rounded-[26px] border-[6px] border-slate-800 shadow-2xl my-3'
      : viewport === 'tablet'
      ? 'w-[768px] max-w-full rounded-xl border border-slate-300 shadow-xl my-2'
      : 'w-full h-full';

  return (
    <div className="fixed inset-0 z-[65] flex flex-col bg-gradient-to-br from-[#f2f8ff] via-[#f8fbff] to-[#e7f3ff] text-slate-900 overflow-hidden select-none">
      {/* Subtle decorative sky-blue bottom wave sweep */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 h-56 bg-[radial-gradient(ellipse_at_8%_95%,rgba(56,189,248,0.22),transparent_55%),radial-gradient(ellipse_at_90%_90%,rgba(96,165,250,0.16),transparent_50%)]"
      />

      {/* TOP BAR */}
      <header className="relative z-30 h-14 shrink-0 px-3 sm:px-5 flex items-center justify-between gap-3 bg-white/88 backdrop-blur-md border-b border-sky-100/90 shadow-[0_2px_16px_rgba(37,99,235,0.05)]">
        <button
          type="button"
          onClick={onGoHome}
          title="Return to MULTI STUDIO Home"
          className="font-display text-[22px] sm:text-[24px] font-extrabold tracking-[-0.03em] text-[#0f2454] hover:text-blue-600 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          Website
        </button>

        <form
          onSubmit={handleSearchSubmit}
          className="hidden sm:flex flex-1 max-w-md items-center gap-2 px-4 py-1.5 rounded-full bg-[#eef4fb] border border-sky-200/80 focus-within:bg-white focus-within:border-blue-400 transition-colors"
        >
          <Search size={15} className="text-slate-400 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search anything..."
            className="flex-1 min-w-0 bg-transparent text-[13.5px] text-slate-800 placeholder:text-slate-400 outline-none"
          />
        </form>

        <div className="flex items-center gap-2 shrink-0">
          {toastMsg && (
            <span className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11.5px] font-semibold text-emerald-700 whitespace-nowrap">
              <Check size={12} strokeWidth={2.5} />
              {toastMsg}
            </span>
          )}

          {/* Settings (⚙️) Dropdown */}
          <div ref={settingsWrapRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setSettingsMenuOpen((v) => !v);
                setVersionMenuOpen(false);
              }}
              aria-label="Website Settings"
              title="Settings"
              className={`w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer transition-all ${
                settingsMenuOpen
                  ? 'bg-blue-600 border-blue-600 text-white shadow-md'
                  : 'bg-[#f0f6ff] border-sky-200 text-slate-700 hover:bg-blue-50 hover:text-blue-700'
              }`}
            >
              <Settings size={17} />
            </button>

            {settingsMenuOpen && (
              <div
                role="menu"
                aria-label="Website Settings Menu"
                className="absolute right-0 mt-2 w-48 rounded-2xl bg-white border border-sky-200/90 shadow-[0_16px_44px_rgba(15,23,42,0.14)] p-1.5 space-y-1 z-50 animate-ms-modal-in"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setSettingsMenuOpen(false);
                    setPublishOpen(true);
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold text-slate-800 hover:bg-emerald-50 hover:text-emerald-700 cursor-pointer transition-colors"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Rocket size={15} className="text-emerald-600" />
                    <span>Publish</span>
                  </span>
                  {publishedInfo?.isLive && (
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  )}
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setSettingsMenuOpen(false);
                    setVersionsModalOpen(true);
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold text-slate-800 hover:bg-blue-50 hover:text-blue-700 cursor-pointer transition-colors"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <History size={15} className="text-blue-600" />
                    <span>Versions</span>
                  </span>
                  <span className="text-[11px] font-bold text-slate-400 tabular-nums">
                    {versions.length || 1}
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Version Dropdown Selector */}
          <div ref={versionWrapRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setVersionMenuOpen((v) => !v);
                setSettingsMenuOpen(false);
              }}
              aria-label="Select website version"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-sky-200 hover:border-blue-300 shadow-xs text-[12.5px] font-bold text-slate-800 cursor-pointer transition-colors"
            >
              <Crown size={14} className="text-amber-500 fill-amber-400" />
              <span className="tabular-nums">{activeVersionLabel}</span>
              <ChevronDown size={13} className="text-slate-500" />
            </button>

            {versionMenuOpen && (
              <div className="absolute right-0 mt-2 w-60 max-h-72 overflow-y-auto rounded-2xl bg-white border border-sky-200 shadow-[0_16px_44px_rgba(15,23,42,0.14)] p-1.5 space-y-1 z-50 studio-scroll">
                {versions.length === 0 ? (
                  <div className="px-3 py-3 text-[12px] text-slate-500 text-center">
                    v1.0.0 (Current draft)
                  </div>
                ) : (
                  versions.map((ver) => (
                    <button
                      key={ver.id}
                      type="button"
                      onClick={() => handleRestoreVersion(ver)}
                      className={`w-full text-left px-3 py-2 rounded-xl text-[12.5px] transition-colors cursor-pointer ${
                        ver.id === activeVersion?.id
                          ? 'bg-blue-50 text-blue-700 font-bold border border-blue-200'
                          : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="tabular-nums font-bold">{ver.label}</span>
                        <span className="text-[10.5px] text-slate-400">
                          {new Date(ver.createdAt).toLocaleTimeString([], {
                            hour: 'numeric',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <div className="truncate text-[11.5px] opacity-80 mt-0.5">{ver.title}</div>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* MAIN 3-COLUMN WORKSPACE */}
      <div className="relative z-10 flex-1 flex flex-col lg:flex-row min-h-0 p-2.5 sm:p-3 gap-2.5 sm:gap-3 overflow-y-auto lg:overflow-hidden">
        {/* LEFT RAIL */}
        <aside className="hidden lg:flex w-[166px] shrink-0 flex-col justify-between gap-3 py-1">
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => {
                setActiveVersionId(null);
                setXrayOpen(false);
                inputRef.current?.focus();
                showToast('Ready for a new website');
              }}
              className="ms-diamond-shimmer w-full flex items-center justify-between gap-1.5 px-3 py-2.5 rounded-xl bg-gradient-to-r from-[#2563eb] to-[#1d4ed8] hover:from-[#1d4ed8] hover:to-[#1e40af] text-white font-display text-[12.5px] font-bold shadow-[0_10px_24px_rgba(37,99,235,0.34)] transition-all cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <Star size={14} className="fill-white text-white" />
                <span>Create Button</span>
              </span>
              <ChevronRight size={14} />
            </button>

            <button
              type="button"
              onClick={() => {
                if (guardedPreviewHtml) setPreviewFullscreen(true);
                else inputRef.current?.focus();
              }}
              className="w-full rounded-2xl bg-white border border-sky-200/90 shadow-[0_10px_28px_rgba(37,99,235,0.1)] overflow-hidden hover:border-blue-400 transition-all cursor-pointer group"
            >
              <div className="relative h-24 w-full bg-gradient-to-b from-sky-400 via-sky-200 to-emerald-100 overflow-hidden">
                {guardedPreviewHtml ? (
                  <iframe
                    key={`mini-${activeVersionId ?? 'empty'}-${styleTheme}`}
                    title="Mini website preview"
                    srcDoc={guardedPreviewHtml}
                    sandbox="allow-scripts"
                    className="w-[400%] h-[400%] origin-top-left scale-[0.25] border-0 pointer-events-none bg-white"
                  />
                ) : (
                  <svg viewBox="0 0 180 110" className="w-full h-full block" aria-hidden="true">
                    <defs>
                      <linearGradient id="skyBg" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#38bdf8" />
                        <stop offset="65%" stopColor="#bae6fd" />
                        <stop offset="100%" stopColor="#e0f2fe" />
                      </linearGradient>
                      <linearGradient id="lakeBg" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#0ea5e9" />
                        <stop offset="100%" stopColor="#0369a1" />
                      </linearGradient>
                    </defs>
                    <rect width="180" height="110" fill="url(#skyBg)" />
                    <polygon points="0,72 36,36 74,72" fill="#475569" />
                    <polygon points="36,36 47,47 36,44 26,48" fill="#f8fafc" />
                    <polygon points="48,72 95,24 142,72" fill="#334155" />
                    <polygon points="95,24 111,40 97,36 82,42" fill="#ffffff" />
                    <polygon points="118,72 156,34 180,58 180,72" fill="#1e3a5f" />
                    <polygon points="0,72 28,62 62,72" fill="#15803d" />
                    <polygon points="122,72 158,60 180,72" fill="#166534" />
                    <rect x="0" y="72" width="180" height="38" fill="url(#lakeBg)" />
                    <path d="M58 84 Q90 80 122 86" stroke="#bae6fd" strokeWidth="1.5" strokeOpacity="0.6" fill="none" />
                    <path d="M38 96 Q90 92 140 98" stroke="#e0f2fe" strokeWidth="1.2" strokeOpacity="0.45" fill="none" />
                  </svg>
                )}
              </div>
              <div className="px-3 py-2 bg-white flex items-center justify-between text-[12px] font-semibold text-slate-700 group-hover:text-blue-700 border-t border-sky-100">
                <span className="inline-flex items-center gap-1.5">
                  <Eye size={13} className="text-blue-600" />
                  <span>Preview</span>
                </span>
                <ChevronRight size={13} className="text-slate-400 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>
          </div>

          <HolographicGlobe />
        </aside>

        {/* CENTER FLOATING 3D STUDIO FRAME */}
        <main className="ms-laser-border flex-1 min-w-0 min-h-[440px] flex flex-col rounded-2xl bg-white border border-sky-200/90 shadow-[0_24px_60px_rgba(37,99,235,0.14),0_6px_18px_rgba(16,185,129,0.1)] overflow-hidden">
          {/* Pro Studio Toolbar */}
          <div className="shrink-0 px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-[#f8fbff]/95 via-white/95 to-[#f1f7ff]/95 border-b border-sky-100 backdrop-blur-md">
            {/* Left: Mac Window Dots + Title */}
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f57] border border-black/10 shrink-0" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#febc2e] border border-black/10 shrink-0" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#28c840] border border-black/10 shrink-0" />
              {guardedPreviewHtml && (
                <span className="hidden xl:inline-block ml-2 text-[11.5px] font-semibold text-slate-500 truncate max-w-[140px]">
                  {activeTitle}
                </span>
              )}
            </div>

            {/* Center: One-Click Style Theme Pills */}
            <div className="flex items-center gap-1 overflow-x-auto max-w-full py-0.5">
              {THEME_PILLS.map((pill) => {
                const active = styleTheme === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() =>
                      setStyleTheme((prev) => (prev === pill.id ? 'default' : pill.id))
                    }
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap transition-all cursor-pointer border ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                        : 'bg-white/90 text-slate-600 border-sky-200/80 hover:border-blue-300 hover:text-slate-900'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${pill.dot}`} />
                    <span>{pill.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Right: Viewport Switcher + X-Ray + Download + Publish & QR */}
            <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
              <div className="inline-flex items-center gap-0.5 bg-white border border-sky-100 rounded-xl p-0.5 shadow-xs">
                <button
                  type="button"
                  onClick={() => setViewport('desktop')}
                  title="Desktop View"
                  aria-label="Desktop View"
                  className={`inline-flex items-center justify-center p-1.5 rounded-lg cursor-pointer transition-all ${
                    viewport === 'desktop'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Monitor size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setViewport('tablet')}
                  title="Tablet View"
                  aria-label="Tablet View"
                  className={`inline-flex items-center justify-center p-1.5 rounded-lg cursor-pointer transition-all ${
                    viewport === 'tablet'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Tablet size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setViewport('mobile')}
                  title="Mobile View"
                  aria-label="Mobile View"
                  className={`inline-flex items-center justify-center p-1.5 rounded-lg cursor-pointer transition-all ${
                    viewport === 'mobile'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Smartphone size={14} />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setXrayOpen((v) => !v)}
                disabled={!guardedPreviewHtml}
                title="Toggle X-Ray live code overlay"
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold border transition-all cursor-pointer disabled:opacity-40 whitespace-nowrap ${
                  xrayOpen
                    ? 'bg-slate-900 border-slate-900 text-emerald-300 shadow-sm'
                    : 'bg-white border-sky-200 text-slate-700 hover:border-blue-300 hover:text-blue-700'
                }`}
              >
                <Code2 size={13} />
                <span className="hidden sm:inline">X-Ray</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadCode}
                disabled={!guardedPreviewHtml}
                title="Download standalone HTML file"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold bg-white border border-sky-200 text-slate-700 hover:border-blue-300 hover:text-blue-700 transition-all cursor-pointer disabled:opacity-40 whitespace-nowrap"
              >
                <Download size={13} />
                <span className="hidden md:inline">Download</span>
              </button>

              <button
                type="button"
                onClick={() => setPublishOpen(true)}
                disabled={!guardedPreviewHtml}
                title="Publish live link & scan QR code"
                className="ms-diamond-shimmer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11.5px] font-bold text-[#04110b] bg-[linear-gradient(135deg,#10b981,#eab308)] hover:brightness-105 shadow-[0_4px_14px_rgba(16,185,129,0.28)] transition-all cursor-pointer disabled:opacity-40 whitespace-nowrap"
              >
                <QrCode size={13} />
                <span>Publish &amp; QR</span>
              </button>
            </div>
          </div>

          {/* Live Responsive Website Preview Canvas */}
          <div className="relative flex-1 bg-slate-100/70 overflow-auto flex items-center justify-center">
            {/* Live AI Neural Pulse Loader */}
            {isGenerating && (
              <div className="absolute inset-0 z-30 bg-[#060b16]/86 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center gap-5 text-white">
                <div className="flex items-end justify-center gap-1.5 h-12" aria-hidden="true">
                  {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                    <span
                      key={i}
                      style={{ animationDelay: `${i * 0.11}s` }}
                      className="ms-neural-bar w-2 h-full rounded-full bg-gradient-to-t from-emerald-400 via-cyan-300 to-amber-300 shadow-[0_0_16px_rgba(16,185,129,0.65)]"
                    />
                  ))}
                </div>
                <div className="space-y-1">
                  <p className="font-display text-[17px] font-bold tracking-[-0.01em] bg-gradient-to-r from-emerald-300 via-teal-100 to-amber-300 bg-clip-text text-transparent">
                    Neural Engine Building Website...
                  </p>
                  <p className="text-[12.5px] text-slate-300">
                    Crafting standalone responsive HTML5, Tailwind CSS &amp; JS
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {NEURAL_STEPS.map((label, idx) => {
                    const done = idx < neuralStepIdx;
                    const active = idx === neuralStepIdx;
                    return (
                      <span
                        key={label}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11.5px] font-semibold border transition-all ${
                          active
                            ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200 shadow-[0_0_18px_rgba(16,185,129,0.3)]'
                            : done
                            ? 'bg-white/10 border-white/20 text-white'
                            : 'bg-white/[0.03] border-white/10 text-slate-400'
                        }`}
                      >
                        {done ? (
                          <Check size={12} className="text-emerald-300" />
                        ) : (
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              active ? 'bg-amber-300 animate-pulse' : 'bg-slate-500'
                            }`}
                          />
                        )}
                        <span>{label}</span>
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Translucent X-Ray Live Source Code Overlay */}
            {xrayOpen && guardedPreviewHtml && !isGenerating && (
              <div className="absolute inset-0 z-20 flex flex-col bg-[#050914]/84 backdrop-blur-lg text-slate-100 animate-ms-modal-in">
                <div className="h-11 shrink-0 px-4 flex items-center justify-between gap-2 border-b border-white/12 bg-black/30">
                  <div className="flex items-center gap-2 text-[12px] font-mono text-emerald-300">
                    <Code2 size={14} />
                    <span>X-Ray Live Code · {codeLines.length} lines</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopySourceCode()}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/10 hover:bg-white/18 text-[11.5px] font-semibold text-white cursor-pointer transition-colors"
                    >
                      {copiedCode ? <Check size={13} className="text-emerald-300" /> : <Copy size={13} />}
                      <span>{copiedCode ? 'Copied' : 'Copy Code'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setXrayOpen(false)}
                      aria-label="Close X-Ray code overlay"
                      className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>
                <div className="flex-1 overflow-auto p-4 font-mono text-[11.5px] leading-[1.6] select-text studio-scroll">
                  {codeLines.map((line, i) => (
                    <div key={i} className="flex gap-4 hover:bg-white/[0.04] rounded px-1">
                      <span className="w-9 text-right text-slate-500 select-none shrink-0 tabular-nums">
                        {i + 1}
                      </span>
                      <pre className="whitespace-pre-wrap break-all text-cyan-100/95 flex-1">{line}</pre>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {guardedPreviewHtml ? (
              <div
                className={`transition-all duration-300 overflow-hidden bg-white ${
                  viewport === 'desktop' ? 'w-full h-full' : `${viewportWidthClass} h-[calc(100%-24px)]`
                }`}
              >
                <iframe
                  key={`${activeVersionId ?? 'empty'}-${styleTheme}`}
                  title={`${activeTitle} live website`}
                  srcDoc={guardedPreviewHtml}
                  sandbox="allow-scripts allow-forms allow-modals"
                  className="w-full h-full border-0 block bg-white"
                />
              </div>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[radial-gradient(circle_at_50%_40%,rgba(56,189,248,0.08),transparent_60%)]">
                <div className="w-14 h-14 rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-center text-blue-600 mb-3 shadow-xs">
                  <Sparkles size={26} />
                </div>
                <h2 className="font-display text-xl font-bold text-[#0f2454]">
                  Describe your website in Chat
                </h2>
                <p className="mt-1.5 text-[13.5px] text-slate-500 max-w-md leading-relaxed">
                  Type or speak any idea in the Chat panel on the right and watch a complete, responsive Tailwind CSS website appear live here.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2 max-w-lg">
                  {STARTER_QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void handleGenerateWebsite(q)}
                      className="px-3.5 py-2 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 hover:border-blue-300 text-[12px] font-semibold text-slate-700 hover:text-blue-700 shadow-xs cursor-pointer transition-all"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </main>

        {/* RIGHT DOCKED CHAT PANEL */}
        <aside
          className={`flex flex-col shrink-0 rounded-2xl bg-white border border-sky-200/90 shadow-[0_14px_44px_rgba(37,99,235,0.08)] overflow-hidden transition-all ${
            chatCollapsed ? 'lg:w-16' : 'w-full lg:w-[300px] xl:w-[330px]'
          } ${chatCollapsed ? 'h-12 lg:h-auto' : 'min-h-[340px] lg:min-h-0'}`}
        >
          <div className="h-12 shrink-0 px-3.5 flex items-center justify-between gap-2 bg-gradient-to-r from-[#f8fbff] to-[#eef6ff] border-b border-sky-100">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
                <MessageCircle size={15} />
              </span>
              {!chatCollapsed && (
                <>
                  <span className="font-display font-bold text-[15px] text-[#0f2454]">Chat</span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10.5px] font-bold text-emerald-700 ml-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Online
                  </span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => setChatCollapsed((v) => !v)}
              aria-label={chatCollapsed ? 'Expand chat' : 'Collapse chat'}
              className="p-1 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-white cursor-pointer"
            >
              {chatCollapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
            </button>
          </div>

          {!chatCollapsed && (
            <>
              <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-3.5 studio-scroll select-text">
                {messages.map((m) =>
                  m.role === 'user' ? (
                    <div key={m.id} className="flex justify-end items-start gap-2">
                      <div className="max-w-[82%] rounded-2xl rounded-tr-sm bg-[#2563eb] text-white px-3.5 py-2 text-[13px] leading-relaxed shadow-sm">
                        <p className="whitespace-pre-wrap">{m.text}</p>
                      </div>
                      <span className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center text-[11px] font-bold shrink-0">
                        P
                      </span>
                    </div>
                  ) : (
                    <div key={m.id} className="flex items-start gap-2">
                      <span className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-600 to-sky-400 text-white flex items-center justify-center shrink-0">
                        <Sparkles size={13} />
                      </span>
                      <div className="max-w-[84%] rounded-2xl rounded-tl-sm bg-[#f1f6fd] border border-sky-100 text-slate-700 px-3.5 py-2.5 text-[13px] leading-relaxed">
                        <p className="whitespace-pre-wrap">{renderBoldText(m.text)}</p>
                      </div>
                    </div>
                  )
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Prompt Input Bar with Animated Voice Prompt Mic */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleGenerateWebsite();
                }}
                className="p-3 bg-white border-t border-sky-100"
              >
                <div className="flex items-center gap-1.5 rounded-full bg-[#f3f8ff] border border-sky-200/90 focus-within:bg-white focus-within:border-blue-400 px-2.5 py-1.5 transition-colors">
                  <Sparkles size={15} className="text-blue-500 shrink-0 ml-1" />
                  <input
                    ref={inputRef}
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={isListening ? 'Listening...' : 'Describe your website...'}
                    className="flex-1 min-w-0 bg-transparent text-[13px] text-slate-900 placeholder:text-slate-400 outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleToggleVoice}
                    aria-label={isListening ? 'Stop voice prompt' : 'Speak website prompt'}
                    title={isListening ? 'Stop listening' : 'Voice prompt'}
                    className={`relative w-8 h-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-all ${
                      isListening
                        ? 'bg-rose-500 text-white ring-4 ring-rose-400/35 animate-pulse'
                        : 'bg-white border border-sky-200 text-slate-600 hover:text-blue-600 hover:border-blue-300'
                    }`}
                  >
                    {isListening ? <MicOff size={14} /> : <Mic size={14} />}
                  </button>
                  <button
                    type="submit"
                    disabled={isGenerating || !chatInput.trim()}
                    aria-label="Send website prompt"
                    className="w-8 h-8 rounded-full bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center disabled:opacity-40 cursor-pointer shrink-0 shadow-sm transition-colors"
                  >
                    <Send size={14} />
                  </button>
                </div>
              </form>
            </>
          )}
        </aside>
      </div>

      {/* Versions History Modal */}
      {versionsModalOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Website Versions"
          onClick={() => setVersionsModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[80vh] flex flex-col rounded-2xl bg-white border border-sky-200 shadow-[0_24px_80px_rgba(15,23,42,0.18)] overflow-hidden animate-ms-modal-in"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <History size={18} className="text-blue-600" />
                <h2 className="font-display text-lg font-bold text-slate-900">Versions</h2>
              </div>
              <button
                type="button"
                onClick={() => setVersionsModalOpen(false)}
                aria-label="Close versions"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2 studio-scroll">
              {versions.length === 0 ? (
                <div className="py-10 text-center text-[13.5px] text-slate-500">
                  Generate your first website to start saving versions like v1.0.0 and v1.0.1.
                </div>
              ) : (
                versions.map((ver) => (
                  <button
                    key={ver.id}
                    type="button"
                    onClick={() => handleRestoreVersion(ver)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                      ver.id === activeVersion?.id
                        ? 'bg-blue-50 border-blue-300 text-blue-900'
                        : 'bg-slate-50 border-slate-200 hover:border-blue-300 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-[13px]">{ver.label}</span>
                      <span className="text-[11px] text-slate-400">
                        {new Date(ver.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <div className="font-display font-semibold text-[14px] mt-0.5 truncate">
                      {ver.title}
                    </div>
                    <p className="text-[12px] text-slate-500 truncate mt-0.5">{ver.prompt}</p>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Preview Overlay */}
      {previewFullscreen && guardedPreviewHtml && (
        <div className="fixed inset-0 z-[95] bg-white flex flex-col">
          <div className="h-12 px-4 flex items-center justify-between gap-3 bg-white border-b border-sky-100">
            <span className="font-display font-bold text-slate-900 truncate">{activeTitle}</span>
            <button
              type="button"
              onClick={() => setPreviewFullscreen(false)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-[12.5px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
            >
              <X size={14} />
              <span>Close Preview</span>
            </button>
          </div>
          <iframe
            key={`full-${activeVersionId ?? 'empty'}-${styleTheme}`}
            title={`${activeTitle} fullscreen preview`}
            srcDoc={guardedPreviewHtml}
            sandbox="allow-scripts allow-forms allow-modals"
            className="flex-1 w-full border-0 block bg-white"
          />
        </div>
      )}

      {/* Publish & QR Modal */}
      <PublishModal
        open={publishOpen}
        onClose={() => setPublishOpen(false)}
        title={activeTitle}
        mode="website"
        html={guardedPreviewHtml}
        existingPublished={publishedInfo}
        onPublishedChange={(proj) => {
          setPublishedInfo(proj);
          if (proj) {
            try {
              encodePlayableUrl(guardedPreviewHtml);
            } catch {
              // handled inside modal
            }
          }
          showToast(proj ? 'Published Live & QR ready' : 'Unpublished');
        }}
      />
    </div>
  );
};
