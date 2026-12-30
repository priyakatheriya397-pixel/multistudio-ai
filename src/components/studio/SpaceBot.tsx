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
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  buildPhotorealisticPrompt,
  extractImageSubject,
  isImageGenerationPrompt,
} from '../../studio/imageIntent';
import { sanitizeText } from '../../studio/sanitize';
import { SpaceBotMarkdown } from './SpaceBotMarkdown';
import { HoloEarthGlobe, SpaceBotAvatar } from './SpaceBotMascot';

interface SpaceBotProps {
  onOpenAbout?: () => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  imageDataUrl?: string;
  generatedImageUrl?: string;
  imageSubject?: string;
  imageSeed?: number;
  expandedPrompt?: string;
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
    label: 'Real Photos',
    prompt: 'Generate a lion in forest',
    icon: ImageIcon,
    accent: 'text-emerald-300',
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

function sanitizeHistory(
  messages: Array<{ role: 'user' | 'assistant'; text: string }>
): Array<{ role: 'user' | 'assistant'; text: string }> {
  const cleaned: Array<{ role: 'user' | 'assistant'; text: string }> = [];
  for (const item of messages) {
    const text = (item.text || '').trim();
    if (!text) continue;
    if (
      item.role === 'assistant' &&
      /^(I had trouble connecting just now|## Unable to Reach|## Image Generation Notice)/i.test(text)
    ) {
      continue;
    }
    if (cleaned.length === 0) {
      if (item.role !== 'user') continue;
      cleaned.push({ role: item.role, text: text.slice(0, 1800) });
    } else if (cleaned[cleaned.length - 1].role === item.role) {
      cleaned[cleaned.length - 1].text = `${cleaned[cleaned.length - 1].text}\n${text}`.slice(
        0,
        1800
      );
    } else {
      cleaned.push({ role: item.role, text: text.slice(0, 1800) });
    }
  }
  const sliced = cleaned.slice(-8);
  while (sliced.length > 0 && sliced[0].role !== 'user') {
    sliced.shift();
  }
  return sliced;
}

function isCleanAiReply(raw: string): boolean {
  const trimmed = (raw || '').trim();
  if (!trimmed) return false;
  if (/^\s*<!doctype|^\s*<html/i.test(trimmed)) return false;
  if (/^\s*\{\s*"(error|success|status)"/i.test(trimmed)) return false;
  if (
    trimmed.length < 220 &&
    /free limit reached|json body validation failed|rate limit exceeded|quota exceeded|too many requests|service unavailable|bad gateway/i.test(
      trimmed
    )
  ) {
    return false;
  }
  return true;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, cache: 'no-store', signal: controller.signal });
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

async function fetchWikipediaSummaryClient(query: string): Promise<string> {
  const clean = query
    .replace(/[?!.,]+$/g, '')
    .replace(/\b(what is|who is|tell me about|explain|describe|where is|define|show me|about)\b/gi, '')
    .trim()
    .slice(0, 100);
  if (!clean) return '';

  const searchRes = await fetchWithTimeout(
    `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(clean)}&srlimit=1&format=json&origin=*`,
    { method: 'GET' },
    6500
  );
  if (!searchRes?.ok) return '';
  const searchJson = (await searchRes.json().catch(() => ({}))) as {
    query?: { search?: Array<{ title?: string }> };
  };
  const title = searchJson.query?.search?.[0]?.title?.trim();
  if (!title) return '';

  const sumRes = await fetchWithTimeout(
    `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`,
    { method: 'GET' },
    6500
  );
  if (!sumRes?.ok) return '';
  const data = (await sumRes.json().catch(() => ({}))) as {
    title?: string;
    extract?: string;
    description?: string;
  };
  if (!data.extract || data.extract.trim().length < 20) return '';
  const heading = data.title || title;
  const descLine = data.description ? `\n*${data.description}*\n` : '\n';
  return `## ${heading}${descLine}\n${data.extract.trim()}`;
}

async function fetchWikimediaPhotoClient(query: string): Promise<string> {
  const clean = query.trim().slice(0, 120);
  if (!clean) return '';
  const res = await fetchWithTimeout(
    `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(clean)}&gsrlimit=6&prop=pageimages&piprop=thumbnail|original&pithumbsize=1000&format=json&origin=*`,
    { method: 'GET' },
    7000
  );
  if (!res?.ok) return '';
  const json = (await res.json().catch(() => ({}))) as {
    query?: {
      pages?: Record<
        string,
        {
          index?: number;
          thumbnail?: { source?: string };
          original?: { source?: string };
        }
      >;
    };
  };
  const pages = Object.values(json.query?.pages ?? {}).sort(
    (a, b) => (a.index ?? 99) - (b.index ?? 99)
  );
  for (const p of pages) {
    const candidate = p.thumbnail?.source || p.original?.source || '';
    if (
      candidate &&
      /^https:\/\//i.test(candidate) &&
      !/\.(svg|pdf|tif|tiff|djvu)(\?|$)/i.test(candidate)
    ) {
      return candidate;
    }
  }
  return '';
}

async function fetchSpaceBotImage(
  expandedPrompt: string,
  subject: string
): Promise<{ imageUrl: string; caption: string } | null> {
  const res = await fetchWithTimeout(
    '/api/spacebot/image',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: expandedPrompt, subject }),
    },
    30000
  );
  if (res?.ok) {
    const data = (await res.json().catch(() => ({}))) as {
      imageDataUrl?: string;
      caption?: string;
    };
    if (data.imageDataUrl) {
      return {
        imageUrl: data.imageDataUrl,
        caption: data.caption || '',
      };
    }
  }

  // Client-side Wikimedia Commons real-photo fallback if backend route is unreachable
  const wikiUrl = await fetchWikimediaPhotoClient(subject);
  if (wikiUrl) {
    return {
      imageUrl: wikiUrl,
      caption: `## Real Photograph\n\nShowing a verified Wikimedia photograph of **${subject}**.`,
    };
  }
  return null;
}

/**
 * Custom 3-Stage Sequential Thinking Animation:
 * Stage 0: Orbiting 3 Dots -> Stage 1: Spinning Ring/Wheel -> Stage 2: Bouncing 3D Cube/Box
 */
const SpaceBotThinkingLoader: React.FC<{ label: string }> = ({ label }) => {
  const [stage, setStage] = useState<0 | 1 | 2>(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setStage((s) => ((s + 1) % 3) as 0 | 1 | 2);
    }, 1650);
    return () => window.clearInterval(id);
  }, []);

  const stageLabel =
    stage === 0 ? label : stage === 1 ? 'Synthesizing answer...' : 'Refining response...';

  return (
    <div
      className="w-full px-5 sm:px-6 py-4 rounded-2xl bg-[#0a0f1d]/90 backdrop-blur-2xl border border-white/[0.14] shadow-[0_16px_42px_rgba(0,0,0,0.52)] flex items-center gap-4"
      aria-live="polite"
    >
      <SpaceBotAvatar size={36} />

      <div className="relative w-10 h-10 flex items-center justify-center shrink-0">
        {stage === 0 && (
          <div className="ms-sb-orbit-spinner relative w-8 h-8" aria-hidden="true">
            <span className="absolute top-0 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-cyan-300 shadow-[0_0_10px_rgba(34,211,238,0.9)]" />
            <span className="absolute bottom-0.5 left-0.5 w-2.5 h-2.5 rounded-full bg-violet-400 shadow-[0_0_10px_rgba(167,139,250,0.9)]" />
            <span className="absolute bottom-0.5 right-0.5 w-2.5 h-2.5 rounded-full bg-sky-300 shadow-[0_0_10px_rgba(125,211,252,0.9)]" />
          </div>
        )}

        {stage === 1 && (
          <div
            aria-hidden="true"
            className="ms-sb-ring-wheel w-8 h-8 rounded-full border-[3px] border-cyan-400/20 border-t-cyan-300 border-r-violet-400 shadow-[0_0_16px_rgba(34,211,238,0.45)]"
          />
        )}

        {stage === 2 && (
          <div
            aria-hidden="true"
            className="ms-sb-bounce-cube w-6 h-6 rounded-[6px] bg-gradient-to-br from-cyan-300 via-sky-400 to-violet-500 border border-white/60 shadow-[0_6px_18px_rgba(34,211,238,0.55),inset_0_1px_2px_rgba(255,255,255,0.65)]"
          />
        )}
      </div>

      <span className="text-[14.5px] sm:text-[15.5px] text-slate-100 font-medium tracking-[0.01em]">
        {stageLabel}
      </span>
    </div>
  );
};

const GeneratedPhotoCard: React.FC<{
  imageUrl: string;
  subject: string;
  onDownload: (url: string, label: string) => void;
  onRetry: () => void;
}> = ({ imageUrl, subject, onDownload, onRetry }) => {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setLoaded(false);
    setFailed(false);
  }, [imageUrl]);

  return (
    <div className="w-full max-w-[680px] rounded-2xl overflow-hidden border border-white/[0.16] bg-[#050811]/95 shadow-[0_20px_54px_rgba(0,0,0,0.62)]">
      <div className="relative w-full aspect-square max-h-[540px] bg-[#060913]">
        {!loaded && !failed && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center gap-3">
            <div className="absolute inset-0 animate-ms-shimmer opacity-50" />
            <div className="relative z-10 w-10 h-10 rounded-full border-2 border-cyan-400/25 border-t-cyan-300 animate-spin" />
            <div className="relative z-10 text-[13.5px] font-medium text-cyan-100/90">
              Developing high-resolution photograph...
            </div>
          </div>
        )}

        {failed ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center gap-3">
            <ImageIcon size={28} className="text-cyan-300/80" />
            <div className="text-[14px] font-medium text-slate-200">
              Photo render timed out. Tap retry for a fresh capture.
            </div>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[12.5px] font-bold bg-gradient-to-r from-cyan-300 to-emerald-300 text-[#04110b] cursor-pointer"
            >
              <RefreshCw size={14} />
              <span>Retry Photo</span>
            </button>
          </div>
        ) : (
          <img
            src={imageUrl}
            alt={`Photorealistic image of ${subject}`}
            referrerPolicy="no-referrer"
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            className={`w-full h-full object-cover transition-opacity duration-500 ${
              loaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-white/[0.1] bg-[#0a0f1d]/92">
        <span className="text-[12.5px] text-slate-300 font-medium capitalize truncate">
          {subject}
        </span>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onRetry}
            aria-label="Regenerate photo"
            title="New capture"
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-white/[0.14] bg-white/[0.04] text-slate-200 hover:text-white hover:border-cyan-400/55 transition-colors cursor-pointer"
          >
            <RefreshCw size={14} />
          </button>
          <button
            type="button"
            onClick={() => onDownload(imageUrl, subject)}
            className="ms-btn-crystal inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[12.5px] cursor-pointer whitespace-nowrap"
          >
            <Download size={14} />
            <span>Download Photo</span>
          </button>
        </div>
      </div>
    </div>
  );
};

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
      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[12px] font-medium text-slate-300 hover:text-cyan-200 hover:bg-white/[0.06] border border-white/[0.12] transition-colors cursor-pointer"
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
  const [loadingLabel, setLoadingLabel] = useState('Space Bot is thinking...');
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const revealTimerRef = useRef<number | null>(null);
  const sendingRef = useRef<boolean>(false);
  const threadsRef = useRef<ChatThread[]>(initialThreads);

  useEffect(() => {
    threadsRef.current = threads;
  }, [threads]);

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
          ...(m.generatedImageUrl && m.generatedImageUrl.startsWith('https://')
            ? {
                generatedImageUrl: m.generatedImageUrl,
                imageSubject: m.imageSubject,
                expandedPrompt: m.expandedPrompt,
              }
            : {}),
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
      if (revealTimerRef.current) window.clearTimeout(revealTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const onOpenBot = () => setOpen(true);
    window.addEventListener('multi-studio:open-spacebot', onOpenBot);
    return () => window.removeEventListener('multi-studio:open-spacebot', onOpenBot);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const handleNewChat = () => {
    const fresh = createThread();
    sendingRef.current = false;
    setLoading(false);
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

  const downloadPhotoAsPng = async (imageUrl: string, label: string) => {
    const slug =
      label
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 42) || 'space-bot-photo';

    try {
      const res = await fetch(imageUrl, { mode: 'cors', cache: 'no-store' });
      if (res.ok) {
        const blob = await res.blob();
        const bitmap = await createImageBitmap(blob);
        const canvas = document.createElement('canvas');
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(bitmap, 0, 0);
          const pngUrl = canvas.toDataURL('image/png');
          const a = document.createElement('a');
          a.href = pngUrl;
          a.download = `${slug}.png`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          bitmap.close();
          return;
        }
        bitmap.close();
      }
    } catch {
      // fall through to direct anchor download
    }

    const a = document.createElement('a');
    a.href = imageUrl;
    a.download = `${slug}.png`;
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const appendAssistantMessage = (threadId: string, assistantMsg: ChatMessage) => {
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

    if (revealTimerRef.current) window.clearTimeout(revealTimerRef.current);
    revealTimerRef.current = window.setTimeout(() => {
      listEndRef.current?.scrollIntoView({ block: 'end' });
    }, 50);
  };

  const regeneratePhotoMessage = async (threadId: string, msgId: string) => {
    const thread = threadsRef.current.find((t) => t.id === threadId);
    const target = thread?.messages.find((m) => m.id === msgId);
    if (!target?.expandedPrompt || sendingRef.current) return;

    sendingRef.current = true;
    setLoadingLabel('Rendering fresh photograph...');
    setLoading(true);
    try {
      const nextSeed = Date.now() + Math.floor(Math.random() * 10000);
      const result = await fetchSpaceBotImage(
        target.expandedPrompt,
        target.imageSubject || target.expandedPrompt
      );
      if (result) {
        setThreads((prev) =>
          prev.map((t) =>
            t.id !== threadId
              ? t
              : {
                  ...t,
                  messages: t.messages.map((m) =>
                    m.id !== msgId
                      ? m
                      : {
                          ...m,
                          imageSeed: nextSeed,
                          generatedImageUrl: result.imageUrl,
                        }
                  ),
                }
          )
        );
      }
    } finally {
      sendingRef.current = false;
      setLoading(false);
    }
  };

  const generateRealPhotoReply = async (rawUserPrompt: string, threadId: string) => {
    const subject = extractImageSubject(rawUserPrompt);
    const expandedPrompt = buildPhotorealisticPrompt(rawUserPrompt);
    const seed = Date.now() + Math.floor(Math.random() * 10000);

    sendingRef.current = true;
    setLoadingLabel('Creating photorealistic image...');
    setLoading(true);
    try {
      const result = await fetchSpaceBotImage(expandedPrompt, subject);
      if (result) {
        appendAssistantMessage(threadId, {
          id: `img_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          role: 'assistant',
          text: '',
          generatedImageUrl: result.imageUrl,
          imageSubject: subject,
          imageSeed: seed,
          expandedPrompt,
          animateOnMount: true,
        });
      } else {
        appendAssistantMessage(threadId, {
          id: `a_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          role: 'assistant',
          text: `## Image Unavailable\nCould not load a photograph for **${subject}** right now. Please try a different landmark or phrase.`,
          animateOnMount: false,
        });
      }
    } finally {
      sendingRef.current = false;
      setLoading(false);
    }
  };

  const sendMessage = async (raw?: string) => {
    const text = sanitizeText(raw ?? input, 1600);
    const pendingImage = attachedImage;
    if ((!text && !pendingImage) || sendingRef.current) return;

    const currentThread =
      threadsRef.current.find((t) => t.id === activeThreadId) ?? threadsRef.current[0];
    if (!currentThread) return;

    const threadId = currentThread.id;
    setCameraError(null);
    const userText =
      text || 'Analyze this attached photo and suggest a creative MULTI STUDIO idea.';
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      role: 'user',
      text: userText,
      imageDataUrl: pendingImage ?? undefined,
    };

    const isFirstUserMessage = !currentThread.messages.some((m) => m.role === 'user');
    const historyForApi = sanitizeHistory([
      ...currentThread.messages.map((m) => ({ role: m.role, text: m.text })),
      { role: 'user', text: userText },
    ]);

    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              title: isFirstUserMessage ? userText.slice(0, 34) : t.title,
              updatedAt: new Date().toISOString(),
              messages: [...t.messages, userMsg],
            }
          : t
      )
    );

    setInput('');
    setAttachedImage(null);
    window.setTimeout(() => listEndRef.current?.scrollIntoView({ block: 'end' }), 30);

    // Direct native Gemini / Wikimedia photorealistic image pipeline
    if (!pendingImage && isImageGenerationPrompt(userText)) {
      await generateRealPhotoReply(userText, threadId);
      return;
    }

    sendingRef.current = true;
    setLoadingLabel('Space Bot is thinking...');
    setLoading(true);

    try {
      let finalReply = '';
      const payload = JSON.stringify({
        messages: historyForApi,
        imageDataUrl: pendingImage ?? undefined,
      });

      // 1. Primary working AI engine (/api/spacebot/chat -> fast Gemini 3.5 Flash Lite)
      // Generous 20s timeout so cold-starts NEVER abort prematurely!
      const res = await fetchWithTimeout(
        '/api/spacebot/chat',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
        },
        20000
      );
      if (res?.ok) {
        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        if (contentType.includes('application/json')) {
          const data = await res.json().catch(() => ({}));
          if (typeof data.reply === 'string' && isCleanAiReply(data.reply)) {
            finalReply = data.reply.trim();
          }
        }
      }

      // 2. Clean Wikipedia REST summary fallback if backend is temporarily unreachable
      if (!finalReply) {
        finalReply = await fetchWikipediaSummaryClient(userText);
      }

      appendAssistantMessage(threadId, {
        id: `a_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        role: 'assistant',
        text:
          finalReply ||
          '## Connection Interrupted\nI could not reach the AI engine just now. Please tap Send again in a moment.',
        animateOnMount: Boolean(finalReply),
      });
    } catch {
      appendAssistantMessage(threadId, {
        id: `a_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        role: 'assistant',
        text: '## Connection Interrupted\nPlease try asking your question again in a moment.',
        animateOnMount: false,
      });
    } finally {
      sendingRef.current = false;
      setLoading(false);
    }
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-[#060910]/96 backdrop-blur-2xl border-r border-white/[0.1] p-3.5 gap-3.5">
      <div className="flex flex-col items-center text-center pt-1 pb-2 relative">
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(false)}
          aria-label="Close sidebar"
          className="md:hidden absolute top-0 right-0 p-1.5 rounded-lg text-slate-300 hover:bg-white/[0.08] cursor-pointer"
        >
          <X size={16} />
        </button>
        <SpaceBotAvatar size={52} />
        <div className="mt-2.5 font-display text-[19px] font-bold tracking-[0.04em] text-white">
          SPACE BOT
        </div>
        <div className="text-[11.5px] text-slate-400">Personal AI Cockpit</div>
      </div>

      <button
        type="button"
        onClick={handleNewChat}
        className="ms-btn-nebula w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-[13.5px] cursor-pointer"
      >
        <Plus size={16} strokeWidth={2.4} />
        <span>New Chat</span>
      </button>

      <div className="flex-1 flex flex-col min-h-0 rounded-2xl border border-white/[0.08] bg-[#0b101b]/75 overflow-hidden">
        <button
          type="button"
          onClick={() => setHistoryExpanded((v) => !v)}
          className="w-full flex items-center justify-between px-3.5 py-2.5 text-[12.5px] font-semibold text-slate-100 hover:bg-white/[0.04] transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <Clock size={14} className="text-cyan-300" />
            <span>History</span>
          </span>
          {historyExpanded ? (
            <ChevronUp size={15} className="text-slate-400" />
          ) : (
            <ChevronDown size={15} className="text-slate-400" />
          )}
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
                      ? 'bg-white/[0.08] border-cyan-400/45'
                      : 'bg-transparent border-transparent hover:border-white/[0.1] hover:bg-white/[0.04]'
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
                      className={
                        active ? 'text-cyan-300 mt-0.5 shrink-0' : 'text-slate-500 mt-0.5 shrink-0'
                      }
                    />
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-semibold text-slate-100 truncate">
                        {thread.title}
                      </div>
                      <div className="text-[10.5px] text-slate-400 truncate">
                        {formatRelativeTime(thread.updatedAt)}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteThread(thread.id)}
                    aria-label={`Delete chat ${thread.title}`}
                    className="p-1 rounded-md text-slate-500 hover:text-rose-400 opacity-75 group-hover:opacity-100 cursor-pointer shrink-0"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => {
          setOpen(false);
          onOpenAbout?.();
        }}
        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-semibold text-slate-200 bg-white/[0.04] border border-white/[0.12] hover:border-cyan-400/45 hover:text-white transition-all cursor-pointer"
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
          className={`fixed z-[75] flex overflow-hidden text-white bg-[#05080f] ${
            isFullscreen
              ? 'inset-0 rounded-none border-0'
              : 'bottom-24 right-4 sm:right-5 w-[min(1120px,calc(100vw-2rem))] h-[min(760px,calc(100vh-7rem))] rounded-3xl border border-white/[0.16] shadow-[0_32px_100px_rgba(0,0,0,0.85)]'
          }`}
        >
          {/* Left Collapsible Sidebar (Desktop) */}
          {sidebarOpen && (
            <aside className="hidden md:flex md:w-[252px] lg:w-[268px] shrink-0 flex-col">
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
                className="flex-1 bg-black/70 backdrop-blur-xs cursor-pointer"
              />
            </div>
          )}

          {/* Main Obsidian-and-Glass AI Cockpit Canvas (Zero Overlay Flash) */}
          <div className="relative flex-1 flex flex-col min-w-0 overflow-hidden bg-[radial-gradient(ellipse_at_70%_12%,rgba(34,211,238,0.12),transparent_48%),radial-gradient(ellipse_at_20%_82%,rgba(234,179,8,0.06),transparent_46%),linear-gradient(180deg,#05080f_0%,#070c16_58%,#050912_100%)]">
            {/* Slim Brushed Metallic Header Bar */}
            <div className="relative z-10 flex items-center justify-between gap-2 px-4 sm:px-6 py-3 border-b border-white/[0.1] bg-[#070b14]/88 backdrop-blur-2xl">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    if (window.innerWidth < 768) setMobileSidebarOpen((v) => !v);
                    else setSidebarOpen((v) => !v);
                  }}
                  aria-label="Toggle chat sidebar"
                  title="Toggle sidebar"
                  className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
                >
                  <PanelLeft size={18} />
                </button>
                <SpaceBotAvatar size={28} />
                <span className="font-display text-[14.5px] font-bold tracking-[0.03em] text-white truncate">
                  SPACE BOT · {activeThread?.title || 'New Chat'}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsFullscreen((v) => !v)}
                  aria-label={isFullscreen ? 'Compact mode' : 'Expand full screen'}
                  title={isFullscreen ? 'Compact view' : 'Full screen'}
                  className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
                >
                  {isFullscreen ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close SPACE BOT"
                  className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Crystal-Clear Unobstructed Chat Stream */}
            <div className="relative z-10 flex-1 overflow-y-auto px-4 sm:px-8 lg:px-10 py-6 studio-scroll">
              {!hasConversation && !loading ? (
                <div className="min-h-full flex flex-col justify-center max-w-5xl mx-auto">
                  <div className="text-center mb-7">
                    <div className="flex justify-center mb-4">
                      <SpaceBotAvatar size={92} />
                    </div>
                    <h2
                      className="font-display font-extrabold tracking-tight text-white"
                      style={{ fontSize: 'clamp(2rem, 4.4vw, 3.4rem)', lineHeight: 1.08 }}
                    >
                      SPACE BOT
                    </h2>
                    <p className="mt-2 text-[14.5px] sm:text-[16px] text-slate-300 max-w-xl mx-auto">
                      Ask any question for clear multi-turn answers, or ask to create any real-world
                      photograph directly in the stream.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_220px] items-center gap-6">
                    <div className="rounded-3xl bg-[#0a0f1c]/82 backdrop-blur-2xl border border-white/[0.12] p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.52)]">
                      <div className="flex items-center gap-2 font-display text-[16px] font-bold text-white mb-4">
                        <Star size={16} className="text-amber-300" />
                        <span>Quick Actions</span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {CAPABILITY_CARDS.map((card) => {
                          const Icon = card.icon;
                          return (
                            <button
                              key={card.id}
                              type="button"
                              onClick={() => void sendMessage(card.prompt)}
                              className="group flex flex-col items-center justify-center gap-2.5 p-4 rounded-2xl bg-white/[0.03] border border-white/[0.1] hover:border-cyan-300/60 hover:bg-white/[0.06] hover:-translate-y-0.5 transition-all cursor-pointer text-center min-h-[110px]"
                            >
                              <span
                                className={`p-2 rounded-xl bg-white/[0.05] border border-white/[0.08] ${card.accent} group-hover:scale-105 transition-transform`}
                              >
                                <Icon size={20} />
                              </span>
                              <span className="text-[12.5px] font-semibold text-slate-100 leading-tight">
                                {card.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="hidden lg:flex justify-center">
                      <HoloEarthGlobe size={210} />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="w-full max-w-5xl mx-auto space-y-6">
                  {activeThread?.messages.map((m) =>
                    m.role === 'user' ? (
                      <div key={m.id} className="w-full flex justify-end">
                        <div className="max-w-[90%] sm:max-w-[74%] rounded-2xl rounded-br-sm bg-gradient-to-br from-[#13213c] to-[#0f172a] border border-cyan-300/30 px-5 py-3.5 text-[15.5px] sm:text-[16.5px] leading-relaxed text-white shadow-[0_14px_32px_rgba(0,0,0,0.45)] space-y-3">
                          {m.imageDataUrl && (
                            <img
                              src={m.imageDataUrl}
                              alt="Uploaded snapshot"
                              className="max-h-64 w-auto rounded-xl border border-white/20 object-cover"
                            />
                          )}
                          <p className="whitespace-pre-wrap">{m.text}</p>
                        </div>
                      </div>
                    ) : m.generatedImageUrl ? (
                      <article
                        key={m.id}
                        className={`w-full flex items-start gap-3.5 ${
                          m.animateOnMount ? 'animate-ms-card-materialize' : ''
                        }`}
                      >
                        <SpaceBotAvatar size={36} className="mt-1" />
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="text-[11.5px] font-semibold tracking-[0.04em] text-cyan-200/85">
                            SPACE BOT · Photorealistic Capture
                          </div>
                          <GeneratedPhotoCard
                            imageUrl={m.generatedImageUrl}
                            subject={m.imageSubject || 'Generated Photo'}
                            onDownload={(url, label) => void downloadPhotoAsPng(url, label)}
                            onRetry={() => regeneratePhotoMessage(activeThread.id, m.id)}
                          />
                        </div>
                      </article>
                    ) : (
                      <article
                        key={m.id}
                        className={`w-full rounded-2xl overflow-hidden bg-[#0a0f1c]/88 backdrop-blur-2xl border border-white/[0.12] shadow-[0_18px_46px_rgba(0,0,0,0.5)] ${
                          m.animateOnMount ? 'animate-ms-card-materialize' : ''
                        }`}
                      >
                        <div className="px-5 sm:px-7 py-3 flex items-center justify-between gap-3 border-b border-white/[0.08] bg-white/[0.02]">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <SpaceBotAvatar size={28} />
                            <span className="font-display text-[12px] font-bold tracking-[0.05em] text-slate-200 truncate">
                              SPACE BOT
                            </span>
                          </div>
                          <CopyReplyButton text={m.text} />
                        </div>

                        <div className="px-5 sm:px-7 py-5 w-full text-[16px] sm:text-[17px] leading-relaxed">
                          <SpaceBotMarkdown
                            content={m.text}
                            animateReveal={Boolean(m.animateOnMount)}
                            onRevealTick={() =>
                              listEndRef.current?.scrollIntoView({ block: 'end' })
                            }
                          />
                        </div>
                      </article>
                    )
                  )}

                  {loading && <SpaceBotThinkingLoader label={loadingLabel} />}

                  <div ref={listEndRef} />
                </div>
              )}
            </div>

            {/* Sleek Brushed Obsidian Input Dock */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage();
              }}
              className="relative z-10 px-4 sm:px-8 lg:px-10 py-4 bg-[#070b14]/92 backdrop-blur-2xl border-t border-white/[0.1]"
            >
              <div className="w-full max-w-5xl mx-auto space-y-2.5">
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
                  <div className="flex items-center gap-3 p-2 rounded-xl bg-[#0e1526] border border-white/[0.18] w-fit">
                    <img
                      src={attachedImage}
                      alt="Selected preview"
                      className="w-11 h-11 rounded-lg object-cover border border-white/20"
                    />
                    <span className="text-[13px] text-slate-200 pr-1">Photo attached</span>
                    <button
                      type="button"
                      onClick={() => setAttachedImage(null)}
                      aria-label="Remove attached photo"
                      className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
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

                <div className="flex items-center gap-2 rounded-2xl bg-[#0c1220]/96 border border-white/[0.16] focus-within:border-cyan-300/75 px-3 sm:px-4 py-1.5 shadow-[0_12px_34px_rgba(0,0,0,0.48)] transition-colors">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        void sendMessage();
                      }
                    }}
                    placeholder="Ask anything or say 'create a lion in forest'..."
                    enterKeyHint="send"
                    className="flex-1 min-w-0 bg-transparent px-1.5 py-2 text-[15.5px] sm:text-[16px] text-white placeholder:text-slate-400 outline-none"
                  />

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={loading}
                    aria-label="Upload photo"
                    title="Upload Photo"
                    className="w-10 h-10 rounded-xl inline-flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer shrink-0 disabled:opacity-40"
                  >
                    <Camera size={18} />
                  </button>

                  <button
                    type="submit"
                    disabled={loading || (!input.trim() && !attachedImage)}
                    aria-label="Send message"
                    className="ms-btn-nebula w-10 h-10 rounded-xl inline-flex items-center justify-center disabled:opacity-40 cursor-pointer shrink-0"
                  >
                    <Send size={17} />
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Sleek Obsidian-and-Glass Floating Launcher */}
      {!open && (
        <div className="fixed bottom-5 right-5 z-[60]">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open SPACE BOT AI Assistant"
            className="group relative flex items-center gap-2.5 pl-1.5 pr-4 py-1.5 rounded-full bg-[#070b14]/94 backdrop-blur-2xl border border-white/22 shadow-[0_18px_48px_rgba(0,0,0,0.68),0_0_24px_rgba(34,211,238,0.22)] hover:border-cyan-300/75 hover:-translate-y-0.5 transition-all cursor-pointer"
          >
            <SpaceBotAvatar size={42} />
            <div className="text-left leading-tight">
              <div className="font-display text-[13px] font-bold tracking-[0.04em] text-white whitespace-nowrap">
                SPACE BOT
              </div>
              <div className="text-[10.5px] font-medium text-cyan-200/80 whitespace-nowrap">
                AI Assistant
              </div>
            </div>
          </button>
        </div>
      )}
    </>
  );
};
