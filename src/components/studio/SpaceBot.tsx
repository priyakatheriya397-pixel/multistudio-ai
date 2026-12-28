import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Download,
  GraduationCap,
  Image as ImageIcon,
  Info,
  Lightbulb,
  Maximize2,
  MessageCircle,
  MessageSquare,
  Minimize2,
  PanelLeft,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Star,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { isImageGenerationPrompt } from '../../studio/imageIntent';
import {
  ASPECT_RATIOS,
  AspectRatioOption,
  REALISM_PRESETS,
  RealismPresetId,
  buildPollinationsImageUrl,
  resolveRealismPreset,
} from '../../studio/imagePresets';
import { buildSpaceBotFallbackReply } from '../../studio/spaceBotFallback';
import { SpaceBotMarkdown } from './SpaceBotMarkdown';
import { HoloEarthGlobe, SpaceBotAvatar, SpaceBotRobot } from './SpaceBotMascot';

function stripAccidentalSvg(text: string): string {
  return text.replace(/<svg[\s\S]*?<\/svg>/gi, '').trim();
}

interface GeneratedImageCardProps {
  src: string;
  prompt: string;
  stylePreset?: RealismPresetId;
  aspectRatio?: AspectRatioOption;
  onZoom: (activeSrc: string) => void;
  onDownload: (activeSrc: string) => void;
}

const GeneratedImageCard: React.FC<GeneratedImageCardProps> = ({
  src,
  prompt,
  stylePreset,
  aspectRatio,
  onZoom,
  onDownload,
}) => {
  const [activeSrc, setActiveSrc] = useState(src);
  const [loaded, setLoaded] = useState(src.startsWith('data:'));
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    setActiveSrc(src);
    setLoaded(src.startsWith('data:'));
    setRetryCount(0);
  }, [src]);

  const handleError = () => {
    if (retryCount < 2) {
      const nextRetry = retryCount + 1;
      setRetryCount(nextRetry);
      const fallbackUrl = buildPollinationsImageUrl(
        prompt,
        stylePreset,
        aspectRatio,
        Date.now() + nextRetry * 7919
      );
      setActiveSrc(nextRetry === 2 ? `${fallbackUrl}&model=turbo` : fallbackUrl);
      setLoaded(false);
    } else {
      setLoaded(true);
    }
  };

  return (
    <div className="group/frame w-full rounded-2xl overflow-hidden border border-cyan-300/45 bg-[#040814]/92 backdrop-blur-xl shadow-[0_18px_56px_rgba(0,0,0,0.65),0_0_38px_rgba(34,211,238,0.2)]">
      <div
        className={`relative bg-[#030712] flex items-center justify-center overflow-hidden ${
          !loaded
            ? aspectRatio === '9:16'
              ? 'aspect-[9/16] max-h-[560px] mx-auto w-full max-w-sm'
              : aspectRatio === '1:1'
              ? 'aspect-square max-h-[520px] mx-auto w-full max-w-lg'
              : 'aspect-video max-h-[520px] w-full'
            : ''
        }`}
      >
        {!loaded && (
          <div
            aria-live="polite"
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 z-10 px-4 text-center"
          >
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[linear-gradient(110deg,rgba(15,23,42,0.92)_18%,rgba(56,189,248,0.24)_44%,rgba(129,140,248,0.3)_52%,rgba(15,23,42,0.92)_78%)] bg-[length:220%_100%] animate-ms-shimmer"
            />
            <Camera size={30} className="relative z-10 text-cyan-300 animate-pulse" />
            <span className="relative z-10 text-[14px] font-semibold text-sky-100">
              Creating your image...
            </span>
          </div>
        )}

        <img
          src={activeSrc}
          alt={prompt || 'Generated photorealistic image'}
          loading="eager"
          onLoad={() => setLoaded(true)}
          onError={handleError}
          onClick={() => onZoom(activeSrc)}
          className={`w-full h-auto max-h-[620px] object-contain block cursor-zoom-in transition-opacity duration-500 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {loaded && (
          <button
            type="button"
            onClick={() => onZoom(activeSrc)}
            aria-label="Inspect full-resolution image"
            title="Fullscreen Preview"
            className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#050a18]/80 backdrop-blur-md border border-cyan-300/40 text-[12px] font-semibold text-cyan-100 hover:bg-cyan-500/25 cursor-pointer shadow-lg"
          >
            <ZoomIn size={14} />
            <span className="hidden sm:inline">Fullscreen</span>
          </button>
        )}
      </div>

      <div className="flex items-center justify-end px-4 py-3 border-t border-cyan-400/20 bg-[#061130]/92 backdrop-blur-md">
        <button
          type="button"
          onClick={() => onDownload(activeSrc)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[13px] font-bold text-[#04110b] bg-[linear-gradient(135deg,#10b981,#eab308)] hover:brightness-110 shadow-[0_6px_22px_rgba(16,185,129,0.28)] cursor-pointer"
        >
          <Download size={14} />
          <span>Download Image</span>
        </button>
      </div>
    </div>
  );
};

interface SpaceBotProps {
  onOpenAbout?: () => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  imageDataUrl?: string;
  generatedImageUrl?: string;
  imagePrompt?: string;
  imageStyleLabel?: string;
  imageStylePreset?: RealismPresetId;
  imageAspectRatio?: AspectRatioOption;
  animateOnMount?: boolean;
}

interface ChatThread {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatMessage[];
}

const STORAGE_THREADS_KEY = 'multi_studio_spacebot_threads_v1';

const CAPABILITY_CARDS = [
  {
    id: 'answer',
    label: 'Answer Questions',
    prompt: 'Explain how black holes work in simple, fascinating terms with key takeaways.',
    icon: MessageCircle,
    accent: 'text-cyan-300',
  },
  {
    id: 'ideas',
    label: 'Give Ideas',
    prompt: 'Give me 5 unique 3D game ideas I can build inside MULTI STUDIO right now.',
    icon: Lightbulb,
    accent: 'text-amber-300',
  },
  {
    id: 'studies',
    label: 'Help with Studies',
    prompt: 'Create a smart study plan to master JavaScript, HTML5 Canvas, and Three.js in 7 days.',
    icon: GraduationCap,
    accent: 'text-sky-300',
  },
  {
    id: 'image',
    label: 'Generate Photos',
    prompt:
      'Generate a photorealistic photo of a majestic Bengal tiger walking through sunlit misty jungle ferns.',
    icon: ImageIcon,
    accent: 'text-violet-300',
  },
];

function formatRelativeTime(iso: string): string {
  try {
    const d = new Date(iso);
    const now = new Date();
    const sameDay = d.toDateString() === now.toDateString();
    const timeStr = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    if (sameDay) return `Today, ${timeStr}`;
    const yest = new Date(now);
    yest.setDate(now.getDate() - 1);
    if (d.toDateString() === yest.toDateString()) return `Yesterday, ${timeStr}`;
    return `${d.toLocaleDateString([], { day: 'numeric', month: 'short' })}, ${timeStr}`;
  } catch {
    return 'Recent';
  }
}

function createThread(): ChatThread {
  return {
    id: `chat_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    title: 'New Chat',
    updatedAt: new Date().toISOString(),
    messages: [],
  };
}

function loadThreads(): ChatThread[] {
  try {
    const raw = localStorage.getItem(STORAGE_THREADS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ChatThread[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((t) => ({
          ...t,
          messages: Array.isArray(t.messages)
            ? t.messages.map((m) => ({ ...m, animateOnMount: false }))
            : [],
        }));
      }
    }
  } catch {
    // ignore storage errors
  }
  return [createThread()];
}

const CopyReplyButton: React.FC<{ text: string }> = ({ text }) => {
  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <button
      type="button"
      onClick={onCopy}
      title="Copy response"
      aria-label="Copy response"
      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[12px] font-medium text-sky-200/80 hover:text-cyan-200 hover:bg-sky-500/15 border border-sky-400/25 transition-colors cursor-pointer"
    >
      {copied ? (
        <>
          <Check size={13} className="text-emerald-400" />
          <span className="text-emerald-300">Copied</span>
        </>
      ) : (
        <>
          <Copy size={13} />
          <span>Copy</span>
        </>
      )}
    </button>
  );
};

export const SpaceBot: React.FC<SpaceBotProps> = ({ onOpenAbout }) => {
  const [open, setOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [historyExpanded, setHistoryExpanded] = useState(true);

  const [initialThreads] = useState<ChatThread[]>(() => loadThreads());
  const [threads, setThreads] = useState<ChatThread[]>(initialThreads);
  const [activeThreadId, setActiveThreadId] = useState<string>(initialThreads[0].id);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState('Crafting full-width answer...');
  const [stylePreset, setStylePreset] = useState<RealismPresetId>('ultra-photo');
  const [aspectRatio, setAspectRatio] = useState<AspectRatioOption>('16:9');
  const [lightboxImage, setLightboxImage] = useState<{
    url: string;
    prompt: string;
    styleLabel?: string;
    aspectRatio?: string;
  } | null>(null);
  const [lightboxZoomed, setLightboxZoomed] = useState(false);
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [sweepToken, setSweepToken] = useState(0);
  const [showSweep, setShowSweep] = useState(false);

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const sweepTimerRef = useRef<number | null>(null);
  const revealTimerRef = useRef<number | null>(null);

  const activeThread = useMemo(
    () => threads.find((t) => t.id === activeThreadId) ?? threads[0],
    [threads, activeThreadId]
  );

  const hasConversation = (activeThread?.messages.length ?? 0) > 0;

  useEffect(() => {
    try {
      const serializable = threads.slice(0, 20).map((t) => ({
        ...t,
        messages: t.messages.map((m) => ({
          id: m.id,
          role: m.role,
          text: m.text,
        })),
      }));
      localStorage.setItem(STORAGE_THREADS_KEY, JSON.stringify(serializable));
    } catch {
      // ignore storage errors
    }
  }, [threads]);

  useEffect(() => {
    if (open && hasConversation) {
      listEndRef.current?.scrollIntoView({ block: 'end' });
    } else if (!open) {
      setMobileSidebarOpen(false);
    }
  }, [activeThread?.messages.length, loading, open, hasConversation]);

  useEffect(() => {
    return () => {
      if (sweepTimerRef.current) window.clearTimeout(sweepTimerRef.current);
      if (revealTimerRef.current) window.clearTimeout(revealTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const onOpenBot = () => setOpen(true);
    window.addEventListener('multi-studio:open-spacebot', onOpenBot);
    return () => window.removeEventListener('multi-studio:open-spacebot', onOpenBot);
  }, []);

  useEffect(() => {
    if (!open && !lightboxImage) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxImage) {
          setLightboxImage(null);
          setLightboxZoomed(false);
        } else {
          setOpen(false);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, lightboxImage]);

  const triggerAuroraSweep = () => {
    if (sweepTimerRef.current) window.clearTimeout(sweepTimerRef.current);
    setSweepToken((t) => t + 1);
    setShowSweep(true);
    sweepTimerRef.current = window.setTimeout(() => {
      setShowSweep(false);
    }, 960);
  };

  const handleNewChat = () => {
    const fresh = createThread();
    setThreads((prev) => [fresh, ...prev].slice(0, 20));
    setActiveThreadId(fresh.id);
    setInput('');
    setAttachedImage(null);
    setCameraError(null);
    setMobileSidebarOpen(false);
  };

  const handleDeleteThread = (id: string) => {
    setThreads((prev) => {
      const remaining = prev.filter((t) => t.id !== id);
      if (remaining.length === 0) {
        const fresh = createThread();
        setActiveThreadId(fresh.id);
        return [fresh];
      }
      if (activeThreadId === id) setActiveThreadId(remaining[0].id);
      return remaining;
    });
  };

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setCameraError('Please select a valid image file (PNG, JPG, or WebP).');
      return;
    }
    if (file.size > 2.5 * 1024 * 1024) {
      setCameraError('Please choose an image smaller than 2.5 MB.');
      return;
    }
    setCameraError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setAttachedImage(reader.result);
    };
    reader.onerror = () => {
      setCameraError('Could not read the selected image. Please try again.');
    };
    reader.readAsDataURL(file);
  };

  const downloadGeneratedImage = async (imageUrl: string, promptLabel: string) => {
    const slug =
      promptLabel
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 42) || 'space-bot-photo';

    const triggerDownload = (href: string, ext: string) => {
      const a = document.createElement('a');
      a.href = href;
      a.download = `${slug}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    };

    if (imageUrl.startsWith('data:')) {
      const ext = /^data:image\/jpe?g/i.test(imageUrl)
        ? 'jpg'
        : /^data:image\/webp/i.test(imageUrl)
        ? 'webp'
        : 'png';
      triggerDownload(imageUrl, ext);
      return;
    }

    try {
      const res = await fetch(imageUrl, { mode: 'cors' });
      if (res.ok) {
        const blob = await res.blob();
        const blobUrl = URL.createObjectURL(blob);
        const ext = blob.type.includes('jpeg')
          ? 'jpg'
          : blob.type.includes('webp')
          ? 'webp'
          : 'png';
        triggerDownload(blobUrl, ext);
        window.setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
        return;
      }
    } catch {
      // fallback below
    }
    triggerDownload(imageUrl, 'jpg');
  };

  const revealWithSweep = (threadId: string, assistantMsg: ChatMessage) => {
    triggerAuroraSweep();

    if (revealTimerRef.current) window.clearTimeout(revealTimerRef.current);
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const delayMs = prefersReduced ? 0 : 280;

    revealTimerRef.current = window.setTimeout(() => {
      setThreads((prev) =>
        prev.map((t) =>
          t.id === threadId
            ? {
                ...t,
                updatedAt: new Date().toISOString(),
                messages: [...t.messages, assistantMsg],
              }
            : t
        )
      );
      setLoading(false);
      window.setTimeout(() => listEndRef.current?.scrollIntoView({ block: 'end' }), 60);
    }, delayMs);
  };

  const generateImageReply = async (
    imagePrompt: string,
    threadId: string,
    presetOverride?: RealismPresetId,
    ratioOverride?: AspectRatioOption
  ) => {
    const activePresetId = presetOverride ?? stylePreset;
    const activeRatio = ratioOverride ?? aspectRatio;
    const activePreset = resolveRealismPreset(activePresetId);
    const seed = Math.floor(Math.random() * 1_000_000);

    setIsGeneratingImage(true);
    setLoadingLabel('Creating your image...');
    setLoading(true);

    let resolvedImageUrl = '';
    let resolvedStyleLabel = activePreset.label;

    try {
      const res = await fetch('/api/spacebot/image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: imagePrompt,
          stylePreset: activePresetId,
          aspectRatio: activeRatio,
          seed,
        }),
      });
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      if (contentType.includes('application/json')) {
        const data = await res.json().catch(() => ({}));
        if (res.ok && typeof data.imageDataUrl === 'string' && data.imageDataUrl.trim()) {
          resolvedImageUrl = data.imageDataUrl.trim();
          if (typeof data.styleLabel === 'string' && data.styleLabel.trim()) {
            resolvedStyleLabel = data.styleLabel.trim();
          }
        }
      }
    } catch {
      // Static deploy or network hiccup — seamlessly fall through to direct Pollinations AI URL
    }

    if (!resolvedImageUrl) {
      resolvedImageUrl = buildPollinationsImageUrl(imagePrompt, activePresetId, activeRatio, seed);
    }

    setIsGeneratingImage(false);
    revealWithSweep(threadId, {
      id: `img_${Date.now()}`,
      role: 'assistant',
      text: '',
      generatedImageUrl: resolvedImageUrl,
      imagePrompt,
      imageStyleLabel: resolvedStyleLabel,
      imageStylePreset: activePresetId,
      imageAspectRatio: activeRatio,
      animateOnMount: true,
    });
  };

  const sendMessage = async (raw?: string) => {
    const text = (raw ?? input).trim();
    const pendingImage = attachedImage;
    if ((!text && !pendingImage) || loading || !activeThread) return;

    setCameraError(null);
    const userText =
      text || 'Analyze this attached photo and suggest a creative MULTI STUDIO idea.';
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: userText,
      imageDataUrl: pendingImage ?? undefined,
    };

    const threadId = activeThread.id;
    const isFirstUserMessage = !activeThread.messages.some((m) => m.role === 'user');
    const updatedMessages = [...activeThread.messages, userMsg];

    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              title: isFirstUserMessage ? userText.slice(0, 34) : t.title,
              updatedAt: new Date().toISOString(),
              messages: updatedMessages,
            }
          : t
      )
    );

    setInput('');
    setAttachedImage(null);

    if (!pendingImage && isImageGenerationPrompt(userText)) {
      await generateImageReply(userText, threadId);
      return;
    }

    setLoadingLabel('Crafting full-width answer...');
    setLoading(true);

    let finalReply = '';
    const payload = JSON.stringify({
      messages: updatedMessages.map((m) => ({ role: m.role, text: m.text })),
      imageDataUrl: pendingImage ?? undefined,
    });

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetch('/api/spacebot/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && typeof data.reply === 'string' && data.reply.trim()) {
          finalReply = data.reply.trim();
          break;
        }
      } catch {
        // Retry once cleanly before switching to smart local fallback
      }
      if (attempt === 0) {
        await new Promise((r) => window.setTimeout(r, 450));
      }
    }

    const cleanedReply = stripAccidentalSvg(finalReply || buildSpaceBotFallbackReply(userText));
    revealWithSweep(threadId, {
      id: `a_${Date.now()}`,
      role: 'assistant',
      text: cleanedReply,
      animateOnMount: true,
    });
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-[#040a1e]/92 backdrop-blur-xl border-r border-sky-400/40 shadow-[inset_-1px_0_24px_rgba(14,165,233,0.18)] p-3.5 gap-3.5">
      {/* Brand Header */}
      <div className="flex flex-col items-center text-center pt-1 pb-2 relative">
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(false)}
          aria-label="Close sidebar"
          className="md:hidden absolute top-0 right-0 p-1.5 rounded-lg text-sky-300 hover:bg-sky-500/15 cursor-pointer"
        >
          <X size={16} />
        </button>
        <div className="p-1.5 rounded-full bg-sky-500/10 border border-sky-400/35 shadow-[0_0_22px_rgba(56,189,248,0.35)]">
          <SpaceBotAvatar size={46} />
        </div>
        <div className="mt-2 font-display text-[20px] font-bold tracking-tight text-white">
          SPACE BOT
        </div>
        <div className="text-[11.5px] text-sky-200/80">Your Personal AI Assistant</div>
      </div>

      {/* Glowing + New Chat Button */}
      <button
        type="button"
        onClick={handleNewChat}
        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-[14px] font-bold text-white bg-gradient-to-r from-blue-600 via-sky-500 to-cyan-500 border border-sky-300/60 shadow-[0_0_24px_rgba(14,165,233,0.55)] hover:brightness-110 transition-all cursor-pointer"
      >
        <Plus size={17} strokeWidth={2.5} />
        <span>New Chat</span>
      </button>

      {/* Collapsible History List */}
      <div className="flex-1 flex flex-col min-h-0 rounded-2xl border border-sky-400/30 bg-[#071333]/65 overflow-hidden">
        <button
          type="button"
          onClick={() => setHistoryExpanded((v) => !v)}
          className="w-full flex items-center justify-between px-3.5 py-2.5 text-[13px] font-semibold text-white hover:bg-sky-500/10 transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <Clock size={14} className="text-cyan-300" />
            <span>History</span>
          </span>
          {historyExpanded ? <ChevronUp size={15} className="text-sky-300" /> : <ChevronDown size={15} className="text-sky-300" />}
        </button>

        {historyExpanded && (
          <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-1.5 studio-scroll">
            {threads.map((thread) => {
              const active = thread.id === activeThread?.id;
              return (
                <div
                  key={thread.id}
                  className={`group flex items-center gap-2 px-2.5 py-2 rounded-xl border transition-all ${
                    active
                      ? 'bg-sky-500/20 border-cyan-400/55 shadow-[0_0_16px_rgba(34,211,238,0.2)]'
                      : 'bg-[#09173c]/50 border-sky-400/15 hover:border-sky-400/40 hover:bg-sky-500/12'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveThreadId(thread.id);
                      setMobileSidebarOpen(false);
                    }}
                    className="flex-1 flex items-start gap-2 text-left min-w-0 cursor-pointer"
                  >
                    <MessageSquare
                      size={14}
                      className={active ? 'text-cyan-300 mt-0.5 shrink-0' : 'text-sky-400/75 mt-0.5 shrink-0'}
                    />
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-semibold text-white truncate">
                        {thread.title}
                      </div>
                      <div className="text-[10.5px] text-sky-200/65 truncate">
                        {formatRelativeTime(thread.updatedAt)}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteThread(thread.id)}
                    aria-label={`Delete chat ${thread.title}`}
                    className="p-1 rounded-md text-sky-300/60 hover:text-rose-400 opacity-75 group-hover:opacity-100 cursor-pointer shrink-0"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom About Us Button */}
      <button
        type="button"
        onClick={() => {
          setOpen(false);
          onOpenAbout?.();
        }}
        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-[13.5px] font-semibold text-white bg-[#0a1b47]/90 border border-sky-400/50 shadow-[0_0_20px_rgba(56,189,248,0.28)] hover:bg-sky-500/20 hover:border-cyan-300 transition-all cursor-pointer"
      >
        <Info size={15} className="text-cyan-300" />
        <span>About Us</span>
      </button>
    </div>
  );

  return (
    <>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="SPACE BOT AI Assistant"
          className={`fixed z-[75] flex overflow-hidden text-white bg-[#020617] animate-ms-modal-in ${
            isFullscreen
              ? 'inset-0 rounded-none border-0'
              : 'bottom-24 right-4 sm:right-5 w-[min(1120px,calc(100vw-2rem))] h-[min(760px,calc(100vh-7rem))] rounded-3xl border border-sky-400/45 shadow-[0_0_60px_rgba(14,165,233,0.32),0_32px_100px_rgba(0,0,0,0.8)]'
          }`}
        >
          {/* Left Collapsible Sidebar (Desktop) */}
          {sidebarOpen && (
            <aside className="hidden md:flex md:w-[248px] lg:w-[264px] shrink-0 flex-col">
              {renderSidebarContent()}
            </aside>
          )}

          {/* Mobile Slide-Over Sidebar */}
          {mobileSidebarOpen && (
            <div className="fixed inset-0 z-[80] md:hidden flex">
              <div className="w-[268px] max-w-[82vw] h-full shadow-2xl">
                {renderSidebarContent()}
              </div>
              <button
                type="button"
                aria-label="Close sidebar overlay"
                onClick={() => setMobileSidebarOpen(false)}
                className="flex-1 bg-black/65 backdrop-blur-xs cursor-pointer"
              />
            </div>
          )}

          {/* Main Cosmic Electric-Blue Canvas */}
          <div className="relative flex-1 flex flex-col min-w-0 overflow-hidden bg-[radial-gradient(ellipse_at_72%_20%,rgba(29,78,216,0.42),transparent_52%),radial-gradient(ellipse_at_24%_70%,rgba(14,165,233,0.28),transparent_48%),linear-gradient(180deg,#020617_0%,#030a24_52%,#061844_100%)]">
            {/* Stardust Particles & Cosmic Glowing Horizon Arc */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_12%_16%,rgba(255,255,255,0.55)_1px,transparent_1.5px),radial-gradient(circle_at_68%_12%,rgba(125,211,252,0.65)_1px,transparent_1.8px),radial-gradient(circle_at_88%_34%,rgba(196,181,253,0.5)_1px,transparent_1.5px),radial-gradient(circle_at_40%_28%,rgba(255,255,255,0.4)_1px,transparent_1.5px)] [background-size:210px_210px] opacity-60"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-[260px] left-1/2 -translate-x-1/2 w-[140%] h-[340px] rounded-[50%] bg-[radial-gradient(ellipse_at_center,rgba(56,189,248,0.45)_0%,rgba(14,165,233,0.18)_45%,transparent_72%)] border-t border-cyan-300/45 shadow-[0_-12px_60px_rgba(34,211,238,0.38)]"
            />

            {/* Diagonal Colorful Translucent Aurora Light-Sweep Animation */}
            {showSweep && (
              <div
                key={sweepToken}
                aria-hidden="true"
                className="pointer-events-none absolute -inset-[25%] z-30 animate-ms-aurora-sweep"
              />
            )}

            {/* Slim Top Action Bar */}
            <div className="relative z-10 flex items-center justify-between gap-2 px-4 sm:px-6 py-3 border-b border-sky-400/20 bg-[#03091f]/70 backdrop-blur-md">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    if (window.innerWidth < 768) setMobileSidebarOpen((v) => !v);
                    else setSidebarOpen((v) => !v);
                  }}
                  aria-label="Toggle chat sidebar"
                  title="Toggle sidebar"
                  className="p-2 rounded-lg text-sky-200 hover:text-white hover:bg-sky-500/15 transition-colors cursor-pointer"
                >
                  <PanelLeft size={18} />
                </button>
                <span className="font-display text-[14.5px] font-bold tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-sky-200 to-fuchsia-300 truncate">
                  SPACE BOT · {activeThread?.title || 'New Chat'}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsFullscreen((v) => !v)}
                  aria-label={isFullscreen ? 'Compact mode' : 'Expand full screen'}
                  title={isFullscreen ? 'Compact view' : 'Full screen'}
                  className="p-2 rounded-lg text-sky-200 hover:text-white hover:bg-sky-500/15 transition-colors cursor-pointer"
                >
                  {isFullscreen ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close SPACE BOT"
                  className="p-2 rounded-lg text-sky-200 hover:text-white hover:bg-sky-500/15 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Center Content Area */}
            <div className="relative z-10 flex-1 overflow-y-auto px-4 sm:px-8 lg:px-10 py-6 studio-scroll">
              {!hasConversation && !loading ? (
                /* Sci-Fi Hero Welcome Screen modeled after attached Neon Blue Dashboard */
                <div className="min-h-full flex flex-col justify-center max-w-6xl mx-auto">
                  <div className="text-center mb-6 sm:mb-8">
                    <h2
                      className="font-display font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-violet-300 to-fuchsia-300 drop-shadow-[0_0_28px_rgba(56,189,248,0.45)]"
                      style={{ fontSize: 'clamp(2.4rem, 5vw, 4.1rem)', lineHeight: 1.05 }}
                    >
                      SPACE BOT
                    </h2>
                    <div className="mt-2 flex items-center justify-center gap-3 text-[15px] sm:text-[18px] font-semibold text-cyan-200">
                      <span className="h-[2px] w-10 sm:w-16 bg-gradient-to-r from-transparent to-cyan-400" />
                      <span>Your Personal AI Assistant</span>
                      <span className="h-[2px] w-10 sm:w-16 bg-gradient-to-l from-transparent to-cyan-400" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)_220px] items-center gap-6">
                    {/* Left: 3D-Styled Holographic SPACE BOT Mascot on Glowing Pad */}
                    <div className="flex justify-center">
                      <SpaceBotRobot width={225} className="drop-shadow-[0_0_28px_rgba(34,211,238,0.32)]" />
                    </div>

                    {/* Center: Welcome Glass Card + "What can I do?" 4 Action Cards */}
                    <div className="space-y-5 min-w-0">
                      <div className="flex items-start gap-3.5 rounded-2xl bg-[#07163b]/80 backdrop-blur-xl border border-sky-400/45 px-5 py-4 shadow-[0_0_32px_rgba(14,165,233,0.22)]">
                        <SpaceBotAvatar size={46} className="shrink-0" />
                        <div className="text-[16px] sm:text-[18px] leading-relaxed text-sky-50">
                          <p className="font-bold text-white">Hello!</p>
                          <p className="mt-0.5">
                            I&apos;m your AI Assistant. Ask me anything... I&apos;m here to help you craft websites, ideas &amp; visual concepts.
                          </p>
                        </div>
                      </div>

                      <div className="rounded-2xl bg-[#061334]/78 backdrop-blur-xl border border-sky-400/45 p-4 sm:p-5 shadow-[0_0_32px_rgba(56,189,248,0.18)]">
                        <div className="flex items-center gap-2 font-display text-[17px] font-bold text-white mb-4">
                          <Star size={18} className="text-cyan-300 fill-cyan-400/40" />
                          <span>What can I do?</span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          {CAPABILITY_CARDS.map((card) => {
                            const Icon = card.icon;
                            return (
                              <button
                                key={card.id}
                                type="button"
                                onClick={() => void sendMessage(card.prompt)}
                                className="group flex flex-col items-center justify-center gap-2.5 p-3.5 rounded-xl bg-[#081b49]/80 border border-sky-400/35 hover:border-cyan-300 hover:bg-sky-500/20 hover:-translate-y-0.5 transition-all cursor-pointer text-center min-h-[112px] shadow-[inset_0_1px_0_rgba(186,230,253,0.2)]"
                              >
                                <span className={`p-2 rounded-xl bg-sky-500/12 border border-sky-400/25 ${card.accent} group-hover:scale-105 transition-transform`}>
                                  <Icon size={22} />
                                </span>
                                <span className="text-[12.5px] font-semibold text-white leading-tight">
                                  {card.label}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Right: Rotating Glowing Blue Wireframe Earth Globe */}
                    <div className="hidden lg:flex justify-center">
                      <HoloEarthGlobe size={225} />
                    </div>
                  </div>
                </div>
              ) : (
                /* Full-Width Large Answers Feed (18px+ Body Text) */
                <div className="w-full space-y-7">
                  {activeThread?.messages.map((m) =>
                    m.role === 'user' ? (
                      <div key={m.id} className="w-full flex justify-end">
                        <div className="max-w-[92%] sm:max-w-[76%] rounded-2xl rounded-br-sm bg-gradient-to-br from-blue-600/45 to-cyan-600/30 border border-cyan-400/45 px-5 py-3.5 text-[17px] sm:text-[18px] leading-relaxed text-white shadow-[0_12px_28px_rgba(0,0,0,0.4)] space-y-3">
                          {m.imageDataUrl && (
                            <img
                              src={m.imageDataUrl}
                              alt="Uploaded snapshot"
                              className="max-h-64 w-auto rounded-xl border border-sky-300/40 object-cover"
                            />
                          )}
                          <p className="whitespace-pre-wrap">{m.text}</p>
                        </div>
                      </div>
                    ) : (
                      <article
                        key={m.id}
                        className={`w-full rounded-2xl overflow-hidden bg-[#061334]/80 backdrop-blur-xl border border-sky-400/35 shadow-[0_18px_50px_rgba(0,0,0,0.48)] ${
                          m.animateOnMount ? 'animate-ms-card-materialize' : ''
                        }`}
                      >
                        <div
                          aria-hidden="true"
                          className="h-[2px] w-full bg-gradient-to-r from-cyan-400 via-violet-400 to-amber-300"
                        />
                        <div className="px-5 sm:px-8 py-3 flex items-center justify-between gap-3 border-b border-sky-400/20">
                          <div className="flex items-center gap-3 min-w-0">
                            <SpaceBotAvatar size={32} />
                            <span className="font-display text-[12px] font-bold uppercase tracking-[0.1em] text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-sky-200 to-fuchsia-300 truncate">
                              {m.generatedImageUrl
                                ? `SPACE BOT · ${m.imageStyleLabel || 'Photorealistic Photo'}`
                                : 'SPACE BOT · Full-Width Answer'}
                            </span>
                            {m.generatedImageUrl && m.imageAspectRatio && (
                              <span className="hidden sm:inline px-2 py-0.5 rounded-md font-mono text-[10.5px] font-bold bg-white/10 border border-cyan-300/30 text-cyan-200 shrink-0">
                                {m.imageAspectRatio}
                              </span>
                            )}
                          </div>
                          {!m.generatedImageUrl && <CopyReplyButton text={m.text} />}
                        </div>

                        <div className="px-4 sm:px-6 py-5 w-full space-y-4 text-[18px]">
                          {m.generatedImageUrl ? (
                            <GeneratedImageCard
                              src={m.generatedImageUrl}
                              prompt={m.imagePrompt || 'space-bot-photo'}
                              stylePreset={m.imageStylePreset}
                              aspectRatio={m.imageAspectRatio}
                              onZoom={(activeSrc) => {
                                setLightboxZoomed(false);
                                setLightboxImage({
                                  url: activeSrc,
                                  prompt: m.imagePrompt || 'space-bot-photo',
                                  styleLabel: m.imageStyleLabel,
                                  aspectRatio: m.imageAspectRatio,
                                });
                              }}
                              onDownload={(activeSrc) =>
                                void downloadGeneratedImage(
                                  activeSrc,
                                  m.imagePrompt || 'space-bot-photo'
                                )
                              }
                            />
                          ) : (
                            <SpaceBotMarkdown
                              content={stripAccidentalSvg(m.text)}
                              animateReveal={Boolean(m.animateOnMount)}
                              onRevealTick={() =>
                                listEndRef.current?.scrollIntoView({ block: 'end' })
                              }
                            />
                          )}
                        </div>
                      </article>
                    )
                  )}

                  {loading && (
                    isGeneratingImage ? (
                      <div
                        className="w-full rounded-2xl overflow-hidden bg-[#061334]/82 backdrop-blur-xl border border-cyan-400/45 shadow-[0_18px_50px_rgba(0,0,0,0.48),0_0_32px_rgba(34,211,238,0.16)]"
                        aria-live="polite"
                      >
                        <div className="px-5 py-3 border-b border-cyan-400/20 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <SpaceBotAvatar size={32} />
                            <span className="text-[14.5px] font-bold text-cyan-200">
                              Creating your image...
                            </span>
                          </div>
                          <span className="font-mono text-[11px] font-bold text-sky-200/90 px-2 py-0.5 rounded-md bg-white/8 border border-cyan-300/25">
                            {resolveRealismPreset(stylePreset).label} · {aspectRatio}
                          </span>
                        </div>
                        <div
                          className={`relative w-full overflow-hidden bg-slate-950/90 flex items-center justify-center ${
                            aspectRatio === '9:16'
                              ? 'max-w-xs mx-auto aspect-[9/16]'
                              : aspectRatio === '1:1'
                              ? 'max-w-md mx-auto aspect-square'
                              : 'aspect-video max-h-[420px]'
                          }`}
                        >
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-[linear-gradient(110deg,rgba(15,23,42,0.9)_18%,rgba(56,189,248,0.22)_44%,rgba(129,140,248,0.28)_52%,rgba(15,23,42,0.9)_78%)] bg-[length:220%_100%] animate-ms-shimmer"
                          />
                          <div className="relative z-10 flex flex-col items-center gap-2.5 text-center px-4">
                            <Camera size={28} className="text-cyan-300 animate-pulse" />
                            <span className="text-[13.5px] font-medium text-sky-100/90">
                              Creating your image...
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div
                        className="w-full px-6 py-5 rounded-2xl bg-[#061334]/82 backdrop-blur-xl border border-cyan-400/35 shadow-[0_12px_32px_rgba(0,0,0,0.4)] flex items-center gap-4"
                        aria-live="polite"
                      >
                        <SpaceBotAvatar size={36} />
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-cyan-300 animate-ms-typing-dot" style={{ animationDelay: '0ms' }} />
                          <span className="w-2.5 h-2.5 rounded-full bg-violet-300 animate-ms-typing-dot" style={{ animationDelay: '160ms' }} />
                          <span className="w-2.5 h-2.5 rounded-full bg-sky-300 animate-ms-typing-dot" style={{ animationDelay: '320ms' }} />
                        </div>
                        <span className="text-[16px] text-sky-100 font-medium">{loadingLabel}</span>
                      </div>
                    )
                  )}

                  <div ref={listEndRef} />
                </div>
              )}
            </div>

            {/* Bottom Neon-Blue Input Bar — Photo Upload (📷) & Send ONLY (NO Microphone!) */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage();
              }}
              className="relative z-10 px-4 sm:px-8 lg:px-10 py-4 bg-[#03091f]/82 backdrop-blur-md border-t border-sky-400/25"
            >
              <div className="w-full space-y-2.5">
                {cameraError && (
                  <div
                    role="alert"
                    className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-amber-500/15 border border-amber-400/45 text-[13px] text-amber-100"
                  >
                    <span>{cameraError}</span>
                    <button
                      type="button"
                      onClick={() => setCameraError(null)}
                      className="p-0.5 text-amber-200 hover:text-white cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  </div>
                )}

                {attachedImage && (
                  <div className="flex items-center gap-3 p-2 rounded-xl bg-[#07163b] border border-cyan-400/45 w-fit">
                    <img
                      src={attachedImage}
                      alt="Selected preview"
                      className="w-11 h-11 rounded-lg object-cover border border-sky-400/40"
                    />
                    <span className="text-[13px] text-sky-100 pr-1">Photo attached</span>
                    <button
                      type="button"
                      onClick={() => setAttachedImage(null)}
                      aria-label="Remove attached photo"
                      className="p-1 text-sky-300 hover:text-rose-400 cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImagePick}
                  className="hidden"
                  aria-hidden="true"
                />

                <div className="flex items-center gap-2.5 rounded-full bg-[#040c24]/92 border border-sky-400/55 focus-within:border-cyan-300 px-3.5 sm:px-4 py-2 shadow-[0_0_28px_rgba(14,165,233,0.28)] transition-colors">
                  <Sparkles size={19} className="text-cyan-300 shrink-0 ml-1" aria-hidden="true" />
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Type your message..."
                    className="flex-1 min-w-0 bg-transparent px-1.5 py-1.5 text-[16px] sm:text-[17px] text-white placeholder:text-sky-200/55 outline-none"
                  />

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={loading}
                    aria-label="Upload photo"
                    title="Upload Photo"
                    className="w-10 h-10 rounded-full inline-flex items-center justify-center text-sky-200 hover:text-cyan-200 hover:bg-sky-500/20 transition-colors cursor-pointer shrink-0 disabled:opacity-40"
                  >
                    <Camera size={19} />
                  </button>

                  <button
                    type="submit"
                    disabled={loading || (!input.trim() && !attachedImage)}
                    aria-label="Send message"
                    className="w-11 h-11 rounded-full inline-flex items-center justify-center bg-gradient-to-br from-cyan-400 via-sky-500 to-blue-600 text-white border border-cyan-200/60 shadow-[0_0_22px_rgba(34,211,238,0.65)] hover:brightness-110 disabled:opacity-40 transition-all cursor-pointer shrink-0"
                  >
                    <Send size={18} />
                  </button>
                </div>

                {/* Photorealistic Style Preset Chips & Aspect Ratio Controls BELOW Prompt Box */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Image realism presets">
                    {REALISM_PRESETS.map((preset) => {
                      const active = stylePreset === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setStylePreset(preset.id)}
                          title={preset.shortDesc}
                          className={`px-3 py-1.5 rounded-full text-[11.5px] sm:text-[12px] font-semibold border transition-all cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-gradient-to-r from-cyan-500/30 to-indigo-500/30 border-cyan-300/80 text-white shadow-[0_0_16px_rgba(34,211,238,0.28)]'
                              : 'bg-[#071535]/75 border-sky-400/25 text-sky-200/85 hover:text-white hover:border-cyan-300/50 hover:bg-sky-500/15'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1" role="group" aria-label="Image aspect ratio">
                    {ASPECT_RATIOS.map((ratio) => {
                      const active = aspectRatio === ratio.value;
                      return (
                        <button
                          key={ratio.value}
                          type="button"
                          onClick={() => setAspectRatio(ratio.value)}
                          className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-bold border transition-colors cursor-pointer ${
                            active
                              ? 'bg-cyan-400/25 border-cyan-300/80 text-cyan-100'
                              : 'bg-[#071535]/70 border-sky-400/20 text-sky-300/75 hover:text-white hover:border-sky-300/45'
                          }`}
                        >
                          {ratio.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Fullscreen Zoom Lightbox Preview for Generated Photorealistic Images */}
      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Full-resolution image preview"
          onClick={() => {
            setLightboxImage(null);
            setLightboxZoomed(false);
          }}
          className="fixed inset-0 z-[120] bg-[#02040b]/92 backdrop-blur-lg flex flex-col animate-ms-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-cyan-400/20 bg-[#050b1c]/90"
          >
            <div className="min-w-0">
              <div className="font-display text-[14px] font-bold text-white truncate">
                {lightboxImage.styleLabel || 'Photorealistic HD Preview'}
                {lightboxImage.aspectRatio ? ` · ${lightboxImage.aspectRatio}` : ''}
              </div>
              <div className="text-[12px] text-sky-200/75 truncate max-w-xl">
                {lightboxImage.prompt}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setLightboxZoomed((z) => !z)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[12.5px] font-semibold border border-cyan-400/40 bg-cyan-500/15 text-cyan-100 hover:bg-cyan-500/25 cursor-pointer"
              >
                {lightboxZoomed ? <ZoomOut size={15} /> : <ZoomIn size={15} />}
                <span>{lightboxZoomed ? 'Fit' : 'Zoom 2x'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadGeneratedImage(lightboxImage.url, lightboxImage.prompt)
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[12.5px] font-bold text-[#04110b] bg-[linear-gradient(135deg,#10b981,#eab308)] hover:brightness-110 cursor-pointer"
              >
                <Download size={14} />
                <span>Download HD Image</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setLightboxImage(null);
                  setLightboxZoomed(false);
                }}
                aria-label="Close fullscreen preview"
                className="p-2 rounded-xl text-sky-200 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="flex-1 overflow-auto flex items-center justify-center p-4 sm:p-8"
          >
            <img
              src={lightboxImage.url}
              alt={lightboxImage.prompt}
              onClick={() => setLightboxZoomed((z) => !z)}
              className={`rounded-2xl border border-cyan-300/35 shadow-[0_24px_80px_rgba(0,0,0,0.8)] transition-transform duration-300 ${
                lightboxZoomed
                  ? 'max-w-none w-[160%] sm:w-[175%] h-auto cursor-zoom-out'
                  : 'max-w-full max-h-[82vh] w-auto h-auto object-contain cursor-zoom-in'
              }`}
            />
          </div>
        </div>
      )}

      {/* Floating Bottom-Right 3D-Styled Holographic SPACE BOT Orb Button */}
      {!open && (
        <div className="fixed bottom-5 right-5 z-[60]">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open SPACE BOT AI Assistant"
            className="group relative flex items-center gap-2.5 pl-2 pr-4 py-1.5 rounded-full bg-[#040e29]/95 border border-cyan-400/75 shadow-[0_0_32px_rgba(34,211,238,0.5),0_10px_28px_rgba(0,0,0,0.55)] hover:border-violet-300 hover:scale-105 transition-all cursor-pointer motion-safe:animate-bounce"
            style={{ animationDuration: '3.1s' }}
          >
            <div className="relative flex items-center justify-center w-11 h-11 rounded-full bg-[radial-gradient(circle,rgba(34,211,238,0.35),rgba(15,23,42,0.9))] border border-cyan-300/60 overflow-hidden shrink-0">
              <SpaceBotAvatar size={40} />
            </div>
            <div className="text-left leading-tight">
              <div className="font-display text-[13px] font-bold tracking-[0.04em] text-transparent bg-clip-text bg-gradient-to-r from-cyan-200 to-violet-200 whitespace-nowrap">
                SPACE BOT
              </div>
              <div className="text-[10px] font-medium text-sky-300/85 whitespace-nowrap">
                AI Assistant
              </div>
            </div>
          </button>
        </div>
      )}
    </>
  );
};
