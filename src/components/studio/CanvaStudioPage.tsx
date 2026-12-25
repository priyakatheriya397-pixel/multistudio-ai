import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Crown,
  Download,
  Eye,
  EyeOff,
  Film,
  HardDrive,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Lock,
  Minus,
  MousePointer2,
  Music,
  Pause,
  Pencil,
  PenTool,
  Play,
  Plus,
  Redo2,
  Save,
  Scan,
  Search,
  Shapes,
  Share2,
  Sparkles,
  Star,
  StickyNote,
  Trash2,
  Type,
  Undo2,
  Unlock,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { MODE_METADATA, StudioProject } from '../../studio/types';
import { STARTER_TEMPLATES } from '../../studio/starterTemplates';
import { generateSmartFallback } from '../../studio/smartFallback';
import { PublishedProject } from '../../studio/publishedStore';
import { PublishModal } from './PublishModal';

interface CanvaStudioPageProps {
  kind: 'animation' | 'presentation';
  initialPrompt?: string;
  initialImageDataUrl?: string | null;
  onDone: () => void;
  onBackToHub: () => void;
  onOpenUpgrade?: () => void;
}

type DockTool = 'templates' | 'elements' | 'text' | 'uploads' | 'photos' | 'audio' | 'videos' | 'shapes';
type TemplateCategory = 'All' | 'Gaming' | 'Animation' | 'Presentation';

interface VisualTemplate {
  id: string;
  title: string;
  category: Exclude<TemplateCategory, 'All'>;
  gradient: string;
  accent: string;
  prompt: string;
  mode: 'animation' | 'presentation';
}

interface TimelineScene {
  id: string;
  label: string;
  durationSec: number;
  html: string;
  accent: string;
}

const VISUAL_TEMPLATES: VisualTemplate[] = [
  {
    id: 'game-on',
    title: 'GAME ON!',
    category: 'Gaming',
    gradient: 'from-blue-600 via-indigo-700 to-fuchsia-600',
    accent: '#22d3ee',
    prompt: 'Neon esports racing showcase deck with bold glowing GAME ON slides, track stats, and animated transitions',
    mode: 'presentation',
  },
  {
    id: 'level-up',
    title: 'LEVEL UP',
    category: 'Gaming',
    gradient: 'from-cyan-600 via-blue-700 to-slate-900',
    accent: '#fbbf24',
    prompt: 'Energetic Level Up gaming achievement animation with glowing neon badges, particle sparks, and speed slider',
    mode: 'animation',
  },
  {
    id: 'anim-title',
    title: 'ANIMATION TITLE',
    category: 'Animation',
    gradient: 'from-sky-400 via-cyan-500 to-blue-700',
    accent: '#e0f2fe',
    prompt: 'Smooth futuristic robot title reveal animation with orbiting cyan rings, holographic grid, and interactive cursor glow',
    mode: 'animation',
  },
  {
    id: 'pres-design',
    title: 'PRESENTATION DESIGN',
    category: 'Presentation',
    gradient: 'from-violet-600 via-purple-600 to-indigo-800',
    accent: '#c4b5fd',
    prompt: 'Modern startup pitch deck presentation with executive summary, traction metrics, roadmap, and glass cards',
    mode: 'presentation',
  },
  {
    id: 'dream-big',
    title: 'DREAM BIG',
    category: 'Presentation',
    gradient: 'from-amber-500 via-orange-600 to-indigo-900',
    accent: '#fde047',
    prompt: 'Inspirational keynote presentation about Dream Big mindset, milestone goals, and creative breakthroughs',
    mode: 'presentation',
  },
  {
    id: 'school-proj',
    title: 'SCHOOL PROJECT',
    category: 'Presentation',
    gradient: 'from-sky-500 via-blue-600 to-indigo-700',
    accent: '#93c5fd',
    prompt: 'Clean educational school project presentation about Solar System and Space Exploration with diagrams and quiz slide',
    mode: 'presentation',
  },
  {
    id: 'tech-world',
    title: 'TECH WORLD',
    category: 'Animation',
    gradient: 'from-blue-600 via-cyan-600 to-teal-700',
    accent: '#67e8f9',
    prompt: 'Rotating holographic wireframe Earth and global cyber data network particles 60fps animation',
    mode: 'animation',
  },
  {
    id: '3d-world',
    title: '3D WORLD',
    category: 'Animation',
    gradient: 'from-emerald-500 via-teal-600 to-sky-700',
    accent: '#6ee7b7',
    prompt: 'Floating glowing island crystal orbit and aurora sky particle landscape animation with preset palettes',
    mode: 'animation',
  },
];

const ANIMATE_PRESETS = ['None', 'Glow Pulse', 'Zoom In', 'Float Wave'];
const STORAGE_PROJECTS_KEY = 'multi_studio_projects_v3';

function saveProjectLocal(entry: StudioProject) {
  try {
    const raw = localStorage.getItem(STORAGE_PROJECTS_KEY);
    const list: StudioProject[] = raw ? JSON.parse(raw) : [];
    const next = [entry, ...list.filter((p) => p.id !== entry.id)].slice(0, 25);
    localStorage.setItem(STORAGE_PROJECTS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export const CanvaStudioPage: React.FC<CanvaStudioPageProps> = ({
  kind,
  initialPrompt = '',
  initialImageDataUrl = null,
  onDone,
  onBackToHub,
  onOpenUpgrade,
}) => {
  const [activeTool, setActiveTool] = useState<DockTool>('templates');
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState<TemplateCategory>('All');
  const [aiPrompt, setAiPrompt] = useState(initialPrompt);
  const [attachedImage, setAttachedImage] = useState<string | null>(initialImageDataUrl);

  const [title, setTitle] = useState(
    kind === 'presentation'
      ? MODE_METADATA.presentation.starterTitle
      : MODE_METADATA.animation.starterTitle
  );
  const [scenes, setScenes] = useState<TimelineScene[]>(() => [
    {
      id: 'scene_1',
      label: kind === 'presentation' ? 'Slide Deck 1' : 'Scene 1',
      durationSec: 5,
      html: STARTER_TEMPLATES[kind],
      accent: '#22d3ee',
    },
    {
      id: 'scene_2',
      label: 'Scene 2',
      durationSec: 5,
      html: generateSmartFallback(kind, kind === 'presentation' ? 'Future Tech Highlights' : 'Aurora Galaxy Particles').html,
      accent: '#a855f7',
    },
  ]);
  const [activeSceneId, setActiveSceneId] = useState<string>('scene_1');
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);

  // Visual editor state
  const [zoomPct, setZoomPct] = useState(100);
  const [bgRemoverOn, setBgRemoverOn] = useState(false);
  const [animateIdx, setAnimateIdx] = useState(0);
  const [overlayText, setOverlayText] = useState('');
  const [showOverlayText, setShowOverlayText] = useState(true);
  const [lockText, setLockText] = useState(false);
  const [positionMode, setPositionMode] = useState<'center' | 'top' | 'bottom'>('center');
  const [quickTool, setQuickTool] = useState<'select' | 'frame' | 'draw' | 'shape' | 'line' | 'note' | 'text'>('select');
  const [stickyNotes, setStickyNotes] = useState<{ id: string; text: string; color: string }[]>([]);

  // Timeline state
  const [isPlaying, setIsPlaying] = useState(false);
  const [playheadSec, setPlayheadSec] = useState(0);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [musicLocked, setMusicLocked] = useState(false);
  const [glowEnabled, setGlowEnabled] = useState(true);
  const [glowLocked, setGlowLocked] = useState(false);

  const [isGenerating, setIsGenerating] = useState(false);
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [saveAsOpen, setSaveAsOpen] = useState(false);
  const [saveAsName, setSaveAsName] = useState('');
  const [publishOpen, setPublishOpen] = useState(false);
  const [publishedInfo, setPublishedInfo] = useState<PublishedProject | null>(null);
  const [iframeKey, setIframeKey] = useState(1);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const activeScene = scenes.find((s) => s.id === activeSceneId) ?? scenes[0];
  const currentHtml = activeScene?.html || STARTER_TEMPLATES[kind];
  const totalDurationSec = Math.max(10, scenes.reduce((acc, s) => acc + s.durationSec, 0));

  const filteredTemplates = useMemo(() => {
    return VISUAL_TEMPLATES.filter((t) => {
      const catOk = category === 'All' || t.category === category;
      const qOk =
        !searchQuery.trim() ||
        t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.prompt.toLowerCase().includes(searchQuery.toLowerCase());
      return catOk && qOk;
    });
  }, [category, searchQuery]);

  const flashToast = (msg: string) => {
    setStatusToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setStatusToast(null), 3000);
  };

  // Timeline playback + gentle Web Audio ambient chime when Background Music track is enabled
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setPlayheadSec((prev) => {
        const next = prev + 0.1;
        if (next >= totalDurationSec) return 0;
        // Switch active scene cleanly as playhead moves across scenes
        let acc = 0;
        for (const s of scenes) {
          acc += s.durationSec;
          if (next <= acc) {
            if (s.id !== activeSceneId) setActiveSceneId(s.id);
            break;
          }
        }
        return next;
      });
    }, 100);

    // Subtle synth pulse for Audio track
    if (musicEnabled) {
      try {
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (Ctx) {
          const ctx = audioCtxRef.current ?? new Ctx();
          audioCtxRef.current = ctx;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = 329.63;
          gain.gain.setValueAtTime(0.025, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.65);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.68);
        }
      } catch {
        // ignore audio autoplay restrictions
      }
    }

    return () => window.clearInterval(id);
  }, [isPlaying, totalDurationSec, scenes, activeSceneId, musicEnabled]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const updateActiveSceneHtml = (newHtml: string, nextTitle?: string) => {
    setUndoStack((prev) => [...prev.slice(-15), currentHtml]);
    setRedoStack([]);
    setScenes((prev) =>
      prev.map((s) =>
        s.id === activeSceneId ? { ...s, html: newHtml, label: nextTitle ? nextTitle.slice(0, 18) : s.label } : s
      )
    );
    if (nextTitle) setTitle(nextTitle);
    setIframeKey((k) => k + 1);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prevHtml = undoStack[undoStack.length - 1];
    setUndoStack((u) => u.slice(0, -1));
    setRedoStack((r) => [...r, currentHtml]);
    setScenes((prev) => prev.map((s) => (s.id === activeSceneId ? { ...s, html: prevHtml } : s)));
    setIframeKey((k) => k + 1);
    flashToast('Undid last change');
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const nextHtml = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((u) => [...u, currentHtml]);
    setScenes((prev) => prev.map((s) => (s.id === activeSceneId ? { ...s, html: nextHtml } : s)));
    setIframeKey((k) => k + 1);
    flashToast('Redid change');
  };

  const safeSlug = (raw: string) =>
    raw.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) ||
    `multi-studio-${kind}`;

  const downloadHtml = (filename: string) => {
    const cleanName = filename.endsWith('.html') ? filename : `${filename}.html`;
    const blob = new Blob([currentHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = cleanName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return cleanName;
  };

  const handleSave = (customTitle?: string) => {
    const finalTitle = (customTitle || title).trim() || `Untitled ${kind}`;
    saveProjectLocal({
      id: `canva_${Date.now()}`,
      mode: kind,
      title: finalTitle,
      prompt: aiPrompt || finalTitle,
      html: currentHtml,
      updatedAt: new Date().toISOString(),
    });
    setTitle(finalTitle);
    flashToast(`Saved "${finalTitle}"`);
  };

  const handleSaveToDrive = async () => {
    const suggestedName = `${safeSlug(title)}.html`;
    const win = window as unknown as {
      showSaveFilePicker?: (opts: {
        suggestedName: string;
        types: { description: string; accept: Record<string, string[]> }[];
      }) => Promise<{
        createWritable: () => Promise<{ write: (data: string) => Promise<void>; close: () => Promise<void> }>;
      }>;
    };
    if (typeof win.showSaveFilePicker === 'function') {
      try {
        const handle = await win.showSaveFilePicker({
          suggestedName,
          types: [{ description: 'HTML Project File', accept: { 'text/html': ['.html'] } }],
        });
        const w = await handle.createWritable();
        await w.write(currentHtml);
        await w.close();
        flashToast(`Saved to Drive / Pen Drive (${suggestedName})`);
        return;
      } catch (e) {
        if ((e as { name?: string })?.name === 'AbortError') return;
      }
    }
    const name = downloadHtml(suggestedName);
    flashToast(`Exported ${name} for Drive / Pen Drive`);
  };

  const runAiBuild = async (topicOverride?: string, targetMode?: 'animation' | 'presentation') => {
    const effectiveTopic = (topicOverride ?? aiPrompt).trim();
    if (!effectiveTopic) {
      flashToast('Enter a topic or pick a template first');
      return;
    }
    const effectiveMode = targetMode ?? kind;
    setIsGenerating(true);
    try {
      const res = await fetch('/api/studio/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: effectiveMode,
          prompt: effectiveTopic,
          referenceImageDataUrl: attachedImage ?? undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && !data.useFallback && typeof data.html === 'string' && data.html.length > 180) {
        const nextTitle = String(data.title || effectiveTopic.slice(0, 48));
        updateActiveSceneHtml(data.html, nextTitle);
        saveProjectLocal({
          id: `canva_${Date.now()}`,
          mode: effectiveMode,
          title: nextTitle,
          prompt: effectiveTopic,
          html: data.html,
          updatedAt: new Date().toISOString(),
        });
        flashToast(`Built "${nextTitle}" live`);
      } else {
        const fb = generateSmartFallback(effectiveMode, effectiveTopic);
        updateActiveSceneHtml(fb.html, fb.title);
        flashToast(`Built "${fb.title}"`);
      }
    } catch {
      const fb = generateSmartFallback(effectiveMode, effectiveTopic);
      updateActiveSceneHtml(fb.html, fb.title);
      flashToast(`Built "${fb.title}"`);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAddScene = () => {
    const idx = scenes.length + 1;
    const newScene: TimelineScene = {
      id: `scene_${Date.now()}`,
      label: `Scene ${idx}`,
      durationSec: 5,
      html: generateSmartFallback(kind, `${title} Part ${idx}`).html,
      accent: idx % 2 === 0 ? '#a855f7' : '#10b981',
    };
    setScenes((prev) => [...prev, newScene]);
    setActiveSceneId(newScene.id);
    flashToast(`Added Scene ${idx} to timeline`);
  };

  const handleDuplicateScene = () => {
    const clone: TimelineScene = {
      ...activeScene,
      id: `scene_${Date.now()}`,
      label: `${activeScene.label} Copy`,
    };
    setScenes((prev) => [...prev, clone]);
    setActiveSceneId(clone.id);
    flashToast('Scene duplicated');
  };

  const handleDeleteScene = () => {
    if (scenes.length <= 1) {
      flashToast('At least one scene is required');
      return;
    }
    const remaining = scenes.filter((s) => s.id !== activeSceneId);
    setScenes(remaining);
    setActiveSceneId(remaining[0].id);
    flashToast('Scene removed');
  };

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/') || file.size > 2.5 * 1024 * 1024) {
      flashToast('Please upload an image under 2.5 MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAttachedImage(reader.result);
        flashToast('Image uploaded to canvas');
      }
    };
    reader.readAsDataURL(file);
  };

  const dockItems: { id: DockTool; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
    { id: 'templates', label: 'Templates', icon: LayoutTemplate },
    { id: 'elements', label: 'Elements', icon: Layers },
    { id: 'text', label: 'Text', icon: Type },
    { id: 'uploads', label: 'Uploads', icon: Upload },
    { id: 'photos', label: 'Photos', icon: ImageIcon },
    { id: 'audio', label: 'Audio', icon: Music },
    { id: 'videos', label: 'Videos', icon: Film },
    { id: 'shapes', label: 'Shapes', icon: Shapes },
  ];

  const animateClass =
    animateIdx === 1
      ? 'animate-pulse'
      : animateIdx === 2
      ? 'scale-[1.03]'
      : animateIdx === 3
      ? 'motion-safe:animate-bounce'
      : '';

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-[#0c1124] text-slate-100 overflow-hidden">
      {/* TOP BAR — Signature Canva Teal-to-Cyan-to-Purple Gradient Header */}
      <header className="h-14 shrink-0 px-3 sm:px-4 flex items-center justify-between gap-2 bg-[linear-gradient(90deg,#00c4cc_0%,#3b82f6_52%,#8b5cf6_100%)] border-b border-white/25 shadow-md">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center text-white shrink-0">
            <Sparkles size={17} />
          </div>
          <div className="hidden sm:block leading-tight">
            <div className="font-display text-[14.5px] font-bold text-white flex items-center gap-1">
              <span>MULTI STUDIO</span>
              <Crown size={12} className="text-amber-300" />
            </div>
            <div className="text-[10px] text-sky-200/75">Create · Play · Innovate</div>
          </div>
          <button
            type="button"
            onClick={onBackToHub}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12.5px] font-semibold text-slate-200 hover:bg-white/10 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft size={14} />
            <span>Home</span>
          </button>
        </div>

        {/* Center Search Bar */}
        <div className="hidden md:flex flex-1 max-w-md items-center gap-2 px-3 py-1.5 rounded-full bg-white/20 border border-white/30">
          <Search size={14} className="text-white shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search templates, elements..."
            className="flex-1 min-w-0 bg-transparent text-[13px] text-white placeholder:text-white/80 outline-none"
          />
        </div>

        {/* Right Controls: Undo/Redo, Zoom, Play, Export, Share */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button type="button" onClick={handleUndo} title="Undo" className="hidden sm:inline-flex p-2 rounded-lg text-slate-300 hover:bg-white/10 cursor-pointer">
            <Undo2 size={15} />
          </button>
          <button type="button" onClick={handleRedo} title="Redo" className="hidden sm:inline-flex p-2 rounded-lg text-slate-300 hover:bg-white/10 cursor-pointer">
            <Redo2 size={15} />
          </button>
          <select
            value={zoomPct}
            onChange={(e) => setZoomPct(Number(e.target.value))}
            aria-label="Zoom level"
            className="hidden sm:block rounded-lg bg-[#1a2448] border border-indigo-300/25 px-2 py-1.5 text-[12px] text-white outline-none cursor-pointer"
          >
            <option value={75}>75%</option>
            <option value={100}>100%</option>
            <option value={115}>115%</option>
          </select>

          <button
            type="button"
            onClick={() => setIsPlaying((v) => !v)}
            title={isPlaying ? 'Pause Timeline' : 'Play Timeline'}
            className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 text-white inline-flex items-center justify-center hover:brightness-110 cursor-pointer shadow-md"
          >
            {isPlaying ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
          </button>

          <button
            type="button"
            onClick={() => {
              const name = downloadHtml(safeSlug(title));
              flashToast(`Exported ${name}`);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-bold text-white bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:brightness-110 cursor-pointer"
          >
            <Download size={14} />
            <span className="hidden sm:inline">Export</span>
          </button>

          <button
            type="button"
            onClick={() => setPublishOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-semibold border border-indigo-300/35 bg-[#1a2448] text-white hover:border-cyan-300 cursor-pointer"
          >
            <Share2 size={13} />
            <span className="hidden sm:inline">Share</span>
          </button>

          <button
            type="button"
            onClick={onDone}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[12.5px] font-bold text-[#04110b] bg-[linear-gradient(135deg,#10b981,#eab308)] hover:brightness-110 cursor-pointer"
          >
            <Check size={14} strokeWidth={2.8} />
            <span className="hidden sm:inline">Done</span>
          </button>
        </div>
      </header>

      {/* Main 3-Part Editor Body */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* LEFT VERTICAL TOOL DOCK */}
        <nav
          aria-label="Design tools"
          className="w-[68px] sm:w-[76px] shrink-0 bg-[#090e22] border-r border-indigo-400/20 flex flex-col items-center py-2.5 gap-1 overflow-y-auto"
        >
          {dockItems.map((item) => {
            const Icon = item.icon;
            const active = activeTool === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTool(item.id)}
                className={`w-[58px] py-2 rounded-xl flex flex-col items-center gap-1 text-[10px] font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-blue-600 text-white shadow-[0_0_16px_rgba(37,99,235,0.5)]'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon size={18} />
                <span className="leading-none">{item.label}</span>
              </button>
            );
          })}

          <div className="mt-auto pt-3 w-full px-1.5">
            <button
              type="button"
              onClick={onOpenUpgrade}
              className="w-full py-2.5 rounded-xl bg-gradient-to-b from-violet-700 to-indigo-800 border border-violet-400/40 text-[10px] font-bold text-white flex flex-col items-center gap-1 cursor-pointer hover:brightness-110"
            >
              <Crown size={15} className="text-amber-300" />
              <span>Pro</span>
            </button>
          </div>
        </nav>

        {/* TEMPLATE & AI SEARCH SIDEBAR */}
        <aside className="hidden md:flex w-[276px] shrink-0 flex-col bg-[#0e1530] border-r border-indigo-400/20 p-3.5 gap-3 overflow-y-auto studio-scroll">
          <div className="flex items-center gap-2 font-display text-[15px] font-bold text-white">
            <Sparkles size={15} className="text-cyan-300" />
            <span className="capitalize">{activeTool}</span>
          </div>

          {/* AI Auto-Build Prompt Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runAiBuild();
            }}
            className="space-y-2 rounded-xl bg-[#070d20] border border-cyan-400/30 p-2.5"
          >
            <div className="text-[11px] font-semibold text-cyan-300">
              AI Auto-Build ({kind === 'presentation' ? 'Multi-Slide Deck' : '60fps Animation'})
            </div>
            <textarea
              rows={2}
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder={
                kind === 'presentation'
                  ? 'Describe slides topic...'
                  : 'Describe animation motion...'
              }
              className="w-full rounded-lg bg-[#0d1633] border border-slate-700 px-2.5 py-2 text-[12px] text-white placeholder:text-slate-400 outline-none focus:border-emerald-400 resize-none"
            />
            <button
              type="submit"
              disabled={isGenerating}
              className="w-full py-2 rounded-lg text-[12px] font-bold text-[#04110b] bg-[linear-gradient(135deg,#10b981,#eab308)] hover:brightness-110 disabled:opacity-50 cursor-pointer"
            >
              {isGenerating ? 'Building with AI...' : 'Generate with AI'}
            </button>
          </form>

          {/* Tool-specific Panel Content */}
          {activeTool === 'templates' && (
            <>
              <div className="flex items-center gap-1.5 flex-wrap">
                {(['All', 'Gaming', 'Animation', 'Presentation'] as TemplateCategory[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCategory(c)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                      category === c ? 'bg-blue-600 text-white' : 'bg-[#1a2448] text-slate-300 hover:text-white'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {filteredTemplates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      setAiPrompt(tpl.prompt);
                      void runAiBuild(tpl.prompt, tpl.mode);
                    }}
                    className={`group relative h-[84px] rounded-xl overflow-hidden bg-gradient-to-br ${tpl.gradient} p-2.5 text-left border border-white/15 hover:border-cyan-300 hover:scale-[1.03] transition-all cursor-pointer flex flex-col justify-between shadow-md`}
                  >
                    <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-black/35 text-white w-fit">
                      {tpl.category}
                    </span>
                    <span className="font-display text-[12.5px] font-extrabold leading-tight text-white drop-shadow">
                      {tpl.title}
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}

          {activeTool === 'text' && (
            <div className="space-y-2.5">
              <label className="text-[12px] text-slate-300">Overlay Caption Text</label>
              <input
                type="text"
                value={overlayText}
                onChange={(e) => setOverlayText(e.target.value)}
                placeholder="Type headline text..."
                className="w-full rounded-lg bg-[#070d20] border border-slate-700 px-3 py-2 text-[13px] text-white outline-none focus:border-cyan-400"
              />
              <button
                type="button"
                onClick={() => {
                  setOverlayText(title);
                  setShowOverlayText(true);
                }}
                className="w-full py-2 rounded-lg text-[12px] font-semibold bg-blue-600 text-white cursor-pointer"
              >
                Use Project Title
              </button>
            </div>
          )}

          {(activeTool === 'uploads' || activeTool === 'photos') && (
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-3 rounded-xl border-2 border-dashed border-cyan-400/50 bg-cyan-500/10 text-cyan-200 text-[12.5px] font-semibold flex items-center justify-center gap-2 cursor-pointer hover:bg-cyan-500/20"
              >
                <Upload size={15} />
                <span>Upload Image to Canvas</span>
              </button>
              {attachedImage && (
                <div className="rounded-xl overflow-hidden border border-slate-700 space-y-2 p-2 bg-[#070d20]">
                  <img src={attachedImage} alt="Uploaded layer" className="w-full h-28 object-cover rounded-lg" />
                  <button
                    type="button"
                    onClick={() => setAttachedImage(null)}
                    className="w-full py-1.5 rounded-lg text-[11.5px] text-rose-300 bg-rose-500/15 cursor-pointer"
                  >
                    Remove Layer
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTool === 'audio' && (
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setMusicEnabled((v) => !v)}
                className={`w-full py-2.5 rounded-xl text-[12.5px] font-semibold border cursor-pointer ${
                  musicEnabled
                    ? 'bg-sky-500/20 border-sky-400 text-sky-100'
                    : 'bg-[#070d20] border-slate-700 text-slate-300'
                }`}
              >
                {musicEnabled ? 'Synth Music: ON' : 'Synth Music: OFF'}
              </button>
              <p className="text-[11.5px] text-slate-400 leading-relaxed">
                Press the Play button in the top bar or timeline to preview your soundtrack live.
              </p>
            </div>
          )}

          {(activeTool === 'elements' || activeTool === 'shapes' || activeTool === 'videos') && (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setGlowEnabled((v) => !v)}
                className="w-full py-2 rounded-lg text-[12px] font-semibold bg-[#1a2448] border border-slate-700 text-cyan-200 cursor-pointer"
              >
                Toggle Neon Glow Effect
              </button>
              <button
                type="button"
                onClick={() => setAnimateIdx((i) => (i + 1) % ANIMATE_PRESETS.length)}
                className="w-full py-2 rounded-lg text-[12px] font-semibold bg-[#1a2448] border border-slate-700 text-violet-200 cursor-pointer"
              >
                Motion: {ANIMATE_PRESETS[animateIdx]}
              </button>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleUploadImage}
            className="hidden"
            aria-hidden="true"
          />
        </aside>

        {/* CENTER CANVAS + TOP ACTION BAR + BOTTOM TIMELINE */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-[#eef2ff]">
          {/* Canvas Top Action Bar — Matching Reference Image 5 */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2 bg-white border-b border-slate-200 text-slate-800 shrink-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActiveTool('text')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-slate-100 hover:bg-slate-200 cursor-pointer"
              >
                <Pencil size={13} />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setBgRemoverOn((v) => !v);
                  flashToast(!bgRemoverOn ? 'BG Remover contrast active' : 'BG Remover off');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold cursor-pointer ${
                  bgRemoverOn ? 'bg-violet-600 text-white' : 'bg-slate-100 hover:bg-slate-200'
                }`}
              >
                <Wand2 size={13} />
                <span>BG Remover</span>
              </button>
              <button
                type="button"
                onClick={() => setAnimateIdx((i) => (i + 1) % ANIMATE_PRESETS.length)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-slate-100 hover:bg-slate-200 cursor-pointer"
              >
                <Sparkles size={13} />
                <span>Animate: {ANIMATE_PRESETS[animateIdx]}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setPositionMode((p) => (p === 'center' ? 'top' : p === 'top' ? 'bottom' : 'center'))
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-slate-100 hover:bg-slate-200 cursor-pointer capitalize"
              >
                Position: {positionMode}
              </button>
              <button type="button" onClick={handleDuplicateScene} title="Duplicate Scene" className="p-1.5 rounded-lg hover:bg-slate-200 cursor-pointer">
                <Copy size={14} />
              </button>
              <button type="button" onClick={handleDeleteScene} title="Delete Scene" className="p-1.5 rounded-lg hover:bg-rose-100 text-rose-600 cursor-pointer">
                <Trash2 size={14} />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => handleSave()} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold bg-slate-100 hover:bg-slate-200 cursor-pointer">
                <Save size={12} /> Save
              </button>
              <button
                type="button"
                onClick={() => {
                  setSaveAsName(title);
                  setSaveAsOpen(true);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold bg-slate-100 hover:bg-slate-200 cursor-pointer"
              >
                Save As
              </button>
              <button
                type="button"
                onClick={() => void handleSaveToDrive()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold bg-amber-100 text-amber-800 hover:bg-amber-200 cursor-pointer"
              >
                <HardDrive size={12} /> Drive
              </button>
            </div>
          </div>

          {/* Interactive Stage with Canva Dotted-Grid Backdrop & Selection Handles */}
          <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 gap-3 overflow-hidden relative bg-white bg-[radial-gradient(#cbd5e1_1.5px,transparent_1.5px)] [background-size:20px_20px]">
            <div
              className={`relative w-full h-full max-w-[1020px] max-h-[500px] rounded-xl bg-[#050811] border-2 border-violet-500 transition-all duration-300 ${
                glowEnabled ? 'shadow-[0_0_40px_rgba(139,92,246,0.38),0_18px_42px_rgba(15,23,42,0.22)]' : 'shadow-xl'
              } ${animateClass}`}
              style={{ transform: `scale(${zoomPct / 100})`, transformOrigin: 'center' }}
            >
              {/* Canva Selection Corner Handles */}
              <span aria-hidden="true" className="w-3 h-3 rounded-full bg-white border-2 border-violet-500 absolute -top-1.5 -left-1.5 z-10" />
              <span aria-hidden="true" className="w-3 h-3 rounded-full bg-white border-2 border-violet-500 absolute -top-1.5 -right-1.5 z-10" />
              <span aria-hidden="true" className="w-3 h-3 rounded-full bg-white border-2 border-violet-500 absolute -bottom-1.5 -left-1.5 z-10" />
              <span aria-hidden="true" className="w-3 h-3 rounded-full bg-white border-2 border-violet-500 absolute -bottom-1.5 -right-1.5 z-10" />

              {isGenerating && (
                <div className="absolute inset-0 z-20 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center rounded-lg">
                  <div className="text-center space-y-2 px-6 py-4 rounded-xl bg-[#0b1328] border border-cyan-400/40">
                    <div className="h-1.5 w-44 rounded-full overflow-hidden bg-slate-800 mx-auto">
                      <div className="h-full w-full animate-ms-shimmer" />
                    </div>
                    <div className="font-display text-white font-bold text-[15px]">Creating {kind}...</div>
                  </div>
                </div>
              )}

              <iframe
                key={`${activeSceneId}-${iframeKey}`}
                title={`${title} canvas`}
                srcDoc={currentHtml}
                sandbox="allow-scripts allow-forms allow-modals allow-same-origin"
                className={`w-full h-full border-0 block rounded-[10px] ${
                  bgRemoverOn ? 'contrast-125 saturate-125 brightness-105' : ''
                }`}
              />

              {/* Live Overlay Text Layer */}
              {showOverlayText && overlayText && (
                <div
                  className={`pointer-events-none absolute inset-x-4 flex justify-center z-10 ${
                    positionMode === 'top' ? 'top-5' : positionMode === 'bottom' ? 'bottom-5' : 'top-1/2 -translate-y-1/2'
                  }`}
                >
                  <span className="px-5 py-2 rounded-xl bg-black/60 backdrop-blur-md border border-cyan-400/50 font-display text-2xl sm:text-3xl font-extrabold text-white shadow-2xl">
                    {overlayText}
                  </span>
                </div>
              )}

              {/* Quick-Tool Sticky Notes Overlay */}
              {stickyNotes.length > 0 && (
                <div className="absolute top-3 left-3 z-10 flex flex-wrap gap-2 max-w-[260px]">
                  {stickyNotes.map((note) => (
                    <div
                      key={note.id}
                      style={{ backgroundColor: note.color }}
                      className="rounded-lg p-2.5 shadow-lg border border-black/10 text-slate-900 min-w-[120px] max-w-[160px] flex flex-col gap-1"
                    >
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => setStickyNotes((prev) => prev.filter((n) => n.id !== note.id))}
                          aria-label="Remove note"
                          className="text-slate-700 hover:text-black cursor-pointer"
                        >
                          <X size={11} />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={note.text}
                        onChange={(e) =>
                          setStickyNotes((prev) =>
                            prev.map((n) => (n.id === note.id ? { ...n, text: e.target.value } : n))
                          )
                        }
                        className="bg-transparent text-[11.5px] font-semibold outline-none w-full"
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* Uploaded Layer Preview */}
              {attachedImage && (
                <img
                  src={attachedImage}
                  alt="Canvas layer"
                  className="pointer-events-none absolute bottom-4 right-4 w-24 h-24 rounded-xl object-cover border-2 border-cyan-300 shadow-2xl z-10"
                />
              )}
            </div>

            {/* Floating Canva-Style Quick-Tool Pill Dock (Matching Uploaded Reference Image) */}
            <div className="shrink-0 flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 rounded-2xl bg-white border border-slate-200 shadow-[0_8px_28px_rgba(15,23,42,0.12)] text-slate-700">
              <button
                type="button"
                title="Select Tool"
                onClick={() => setQuickTool('select')}
                className={`p-2 rounded-xl transition-colors cursor-pointer ${
                  quickTool === 'select' ? 'bg-violet-100 text-violet-700' : 'hover:bg-slate-100'
                }`}
              >
                <MousePointer2 size={17} />
              </button>
              <button
                type="button"
                title="Smart Frame"
                onClick={() => {
                  setQuickTool('frame');
                  setGlowEnabled((v) => !v);
                  flashToast('Toggled selection frame glow');
                }}
                className={`p-2 rounded-xl transition-colors cursor-pointer ${
                  quickTool === 'frame' ? 'bg-violet-100 text-violet-700' : 'hover:bg-slate-100'
                }`}
              >
                <Scan size={17} />
              </button>
              <button
                type="button"
                title="Draw / Accent"
                onClick={() => {
                  setQuickTool('draw');
                  setBgRemoverOn((v) => !v);
                  flashToast('Toggled vivid draw contrast');
                }}
                className={`p-2 rounded-xl transition-colors cursor-pointer ${
                  quickTool === 'draw' ? 'bg-rose-100 text-rose-600' : 'text-rose-500 hover:bg-slate-100'
                }`}
              >
                <PenTool size={17} />
              </button>
              <button
                type="button"
                title="Shapes"
                onClick={() => {
                  setQuickTool('shape');
                  setActiveTool('shapes');
                }}
                className={`p-2 rounded-xl transition-colors cursor-pointer ${
                  quickTool === 'shape' ? 'bg-violet-100 text-violet-700' : 'hover:bg-slate-100'
                }`}
              >
                <Shapes size={17} />
              </button>
              <button
                type="button"
                title="Connector Line"
                onClick={() => {
                  setQuickTool('line');
                  setAnimateIdx((i) => (i + 1) % ANIMATE_PRESETS.length);
                  flashToast('Switched motion style');
                }}
                className={`p-2 rounded-xl transition-colors cursor-pointer ${
                  quickTool === 'line' ? 'bg-sky-100 text-sky-600' : 'text-sky-500 hover:bg-slate-100'
                }`}
              >
                <Minus size={18} className="-rotate-45" strokeWidth={2.6} />
              </button>
              <button
                type="button"
                title="Add Sticky Note"
                onClick={() => {
                  setQuickTool('note');
                  const colors = ['#facc15', '#a5f3fc', '#fbcfe8', '#bbf7d0'];
                  setStickyNotes((prev) => [
                    ...prev,
                    {
                      id: `note_${Date.now()}`,
                      text: `Idea #${prev.length + 1}`,
                      color: colors[prev.length % colors.length],
                    },
                  ]);
                  flashToast('Added sticky note to canvas');
                }}
                className={`p-2 rounded-xl transition-colors cursor-pointer ${
                  quickTool === 'note' ? 'bg-amber-100 text-amber-600' : 'text-amber-500 hover:bg-slate-100'
                }`}
              >
                <StickyNote size={17} fill="currentColor" fillOpacity={0.25} />
              </button>
              <button
                type="button"
                title="Add Text Heading"
                onClick={() => {
                  setQuickTool('text');
                  setActiveTool('text');
                  if (!overlayText) setOverlayText(title);
                  setShowOverlayText(true);
                }}
                className={`p-2 rounded-xl transition-colors cursor-pointer ${
                  quickTool === 'text' ? 'bg-violet-100 text-violet-700' : 'text-violet-600 hover:bg-slate-100'
                }`}
              >
                <Type size={18} strokeWidth={2.6} />
              </button>
            </div>
          </div>

          {/* BOTTOM MULTI-TRACK TIMELINE — Matching Reference Image 5 */}
          <div className="shrink-0 bg-white border-t border-slate-200 px-3 sm:px-4 py-2.5 text-slate-800 space-y-2">
            {/* Ruler Row */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsPlaying((v) => !v)}
                className="w-8 h-8 rounded-full bg-[#1e293b] text-white inline-flex items-center justify-center shrink-0 cursor-pointer hover:bg-blue-600"
              >
                {isPlaying ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" />}
              </button>

              <div className="flex-1 flex flex-col gap-1 min-w-0">
                <div className="flex justify-between text-[10.5px] font-semibold text-slate-500 tabular-nums">
                  <span>0s</span>
                  <span>{Math.round(totalDurationSec / 2)}s</span>
                  <span>{totalDurationSec}s</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={totalDurationSec}
                  step={0.1}
                  value={playheadSec}
                  onChange={(e) => setPlayheadSec(Number(e.target.value))}
                  aria-label="Timeline playhead"
                  className="w-full accent-violet-600 cursor-pointer h-1.5"
                />
              </div>

              <button
                type="button"
                onClick={handleAddScene}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[12px] font-bold bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 shrink-0 cursor-pointer"
              >
                <Plus size={13} />
                <span>Add Scene</span>
              </button>
            </div>

            {/* Scene Strip */}
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5 studio-scroll">
              {scenes.map((scene) => {
                const active = scene.id === activeSceneId;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => {
                      setActiveSceneId(scene.id);
                      setIframeKey((k) => k + 1);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-[11.5px] font-bold shrink-0 border transition-all cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white border-blue-500 shadow-sm'
                        : 'bg-slate-100 text-slate-700 border-slate-300 hover:border-blue-400'
                    }`}
                  >
                    {scene.label} ({scene.durationSec}s)
                  </button>
                );
              })}
            </div>

            {/* Color-Coded Multi-Track Bars: Text, Background Music, Glow Effect */}
            <div className="grid gap-1 text-[11px] font-semibold">
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setShowOverlayText((v) => !v)} className="text-slate-500 hover:text-slate-900 cursor-pointer">
                  {showOverlayText ? <Eye size={13} /> : <EyeOff size={13} />}
                </button>
                <button type="button" onClick={() => setLockText((v) => !v)} className="text-slate-500 hover:text-slate-900 cursor-pointer">
                  {lockText ? <Lock size={12} /> : <Unlock size={12} />}
                </button>
                <div className="flex-1 h-5 rounded-md bg-violet-100 overflow-hidden">
                  <div className={`h-full w-[42%] rounded-md bg-violet-600 text-white px-2 flex items-center gap-1 ${!showOverlayText ? 'opacity-35' : ''}`}>
                    <Type size={10} />
                    <span className="truncate">{overlayText || title}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setMusicEnabled((v) => !v)} className="text-slate-500 hover:text-slate-900 cursor-pointer">
                  {musicEnabled ? <Eye size={13} /> : <EyeOff size={13} />}
                </button>
                <button type="button" onClick={() => setMusicLocked((v) => !v)} className="text-slate-500 hover:text-slate-900 cursor-pointer">
                  {musicLocked ? <Lock size={12} /> : <Unlock size={12} />}
                </button>
                <div className="flex-1 h-5 rounded-md bg-sky-100 overflow-hidden">
                  <div className={`h-full w-[66%] rounded-md bg-sky-500 text-white px-2 flex items-center gap-1 ${!musicEnabled ? 'opacity-35' : ''}`}>
                    <Music size={10} />
                    <span>Background Music</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setGlowEnabled((v) => !v)} className="text-slate-500 hover:text-slate-900 cursor-pointer">
                  {glowEnabled ? <Eye size={13} /> : <EyeOff size={13} />}
                </button>
                <button type="button" onClick={() => setGlowLocked((v) => !v)} className="text-slate-500 hover:text-slate-900 cursor-pointer">
                  {glowLocked ? <Lock size={12} /> : <Unlock size={12} />}
                </button>
                <div className="flex-1 h-5 rounded-md bg-emerald-100 overflow-hidden">
                  <div className={`h-full w-[90%] rounded-md bg-emerald-500 text-white px-2 flex items-center gap-1 ${!glowEnabled ? 'opacity-35' : ''}`}>
                    <Star size={10} />
                    <span>Glow Effect</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Save As Modal */}
      {saveAsOpen && (
        <div
          className="fixed inset-0 z-[95] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!saveAsName.trim()) return;
              handleSave(saveAsName.trim());
              downloadHtml(safeSlug(saveAsName.trim()));
              setSaveAsOpen(false);
            }}
            className="w-full max-w-md rounded-2xl bg-[#0c1324] border border-slate-700 p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-white">Save As</h3>
              <button type="button" onClick={() => setSaveAsOpen(false)} className="p-1 text-slate-400 hover:text-white cursor-pointer">
                <X size={17} />
              </button>
            </div>
            <input
              type="text"
              autoFocus
              value={saveAsName}
              onChange={(e) => setSaveAsName(e.target.value)}
              placeholder={`My ${kind} name`}
              className="w-full rounded-xl bg-[#060911] border border-slate-600 focus:border-emerald-400 px-4 py-2.5 text-[14px] text-white outline-none"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setSaveAsOpen(false)} className="px-4 py-2 rounded-lg text-[13px] text-slate-300 border border-slate-700 cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 rounded-lg text-[13px] font-bold text-[#04110b] bg-[linear-gradient(135deg,#10b981,#eab308)] cursor-pointer">
                Save Copy
              </button>
            </div>
          </form>
        </div>
      )}

      <PublishModal
        open={publishOpen}
        onClose={() => setPublishOpen(false)}
        title={title}
        mode={kind}
        html={currentHtml}
        existingPublished={publishedInfo}
        onPublishedChange={(proj) => {
          setPublishedInfo(proj);
          flashToast(proj ? 'Published LIVE • PUBLIC' : 'Unpublished');
        }}
      />

      {statusToast && (
        <div
          role="status"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[100] px-4 py-2 rounded-xl bg-[#0b1326]/95 border border-emerald-400/50 text-[12.5px] font-semibold text-emerald-200 shadow-2xl whitespace-nowrap"
        >
          {statusToast}
        </div>
      )}
    </div>
  );
};
