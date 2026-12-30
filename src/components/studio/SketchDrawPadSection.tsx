import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Eraser,
  MessageSquareText,
  PenTool,
  Trash2,
  Undo2,
  Zap,
} from 'lucide-react';
import { WORLD_H, WORLD_W } from '../../studio/sketchProcessor';

export interface GameStyleChip {
  icon: string;
  label: string;
  prompt: string;
}

export const SKETCH_GAME_STYLE_CHIPS: GameStyleChip[] = [
  {
    icon: '🏃',
    label: 'Endless Runner',
    prompt: 'Endless runner with fast auto-run speed, crisp jumping, obstacles, and golden coins',
  },
  {
    icon: '🏎️',
    label: 'Car Racing Track',
    prompt: 'Turn this into a fast car racing game with turbo boost, slippery turns, and finish line',
  },
  {
    icon: '🚀',
    label: 'Space Shooter',
    prompt: 'Space shooter game with laser blaster, low gravity, and flying alien drones',
  },
  {
    icon: '🪙',
    label: 'Coin Collector Adventure',
    prompt: 'Coin collector adventure packed with glowing golden coins, double jump, and treasure stars',
  },
  {
    icon: '🧩',
    label: 'Maze Escape',
    prompt: 'Mysterious maze escape with spotlight glow, crystal keys, and guardian traps',
  },
  {
    icon: '🥷',
    label: 'Ninja Obstacle Course',
    prompt: 'Ninja obstacle course with triple jump, shuriken blaster, fast dash, and dojo traps',
  },
  {
    icon: '⚽',
    label: 'Physics Ball Bounce',
    prompt: 'Physics ball bounce game with high elasticity, bouncy spring pads, and floating coins',
  },
  {
    icon: '🔥',
    label: 'Lava Floor Survival',
    prompt: 'Lava floor survival game with rising fiery magma, falling embers, and flying enemies',
  },
];

type DrawTool = 'black' | 'red' | 'green' | 'blue' | 'eraser';

interface ToolOption {
  id: DrawTool;
  label: string;
  hint: string;
  color: string;
  swatchClass: string;
  activeClass: string;
}

const TOOL_OPTIONS: ToolOption[] = [
  {
    id: 'black',
    label: 'Black',
    hint: 'Ground / Platforms',
    color: '#111827',
    swatchClass: 'bg-slate-900 border-slate-500',
    activeClass: 'border-slate-200 bg-white/16 text-white shadow-[0_0_16px_rgba(226,232,240,0.28)]',
  },
  {
    id: 'red',
    label: 'Red',
    hint: 'Fire / Lava Traps',
    color: '#ef4444',
    swatchClass: 'bg-red-500 border-red-300',
    activeClass: 'border-red-400 bg-red-500/22 text-red-100 shadow-[0_0_16px_rgba(239,68,68,0.35)]',
  },
  {
    id: 'green',
    label: 'Green',
    hint: 'Jump Springs / Goal',
    color: '#10b981',
    swatchClass: 'bg-emerald-500 border-emerald-200',
    activeClass: 'border-emerald-400 bg-emerald-500/22 text-emerald-100 shadow-[0_0_16px_rgba(16,185,129,0.35)]',
  },
  {
    id: 'blue',
    label: 'Blue',
    hint: 'Water / Ice',
    color: '#2563eb',
    swatchClass: 'bg-blue-600 border-blue-300',
    activeClass: 'border-blue-400 bg-blue-500/22 text-blue-100 shadow-[0_0_16px_rgba(59,130,246,0.35)]',
  },
  {
    id: 'eraser',
    label: 'Eraser',
    hint: 'Erase strokes',
    color: '#f8fafc',
    swatchClass: 'bg-slate-100 border-slate-400',
    activeClass: 'border-cyan-300 bg-cyan-500/20 text-cyan-100 shadow-[0_0_14px_rgba(34,211,238,0.28)]',
  },
];

interface SketchDrawPadSectionProps {
  initialPrompt?: string;
  onBuildGame: (dataUrl: string, promptText: string) => void;
}

const CANVAS_BG = '#f8fafc';
const MAX_HISTORY = 16;

export const SketchDrawPadSection: React.FC<SketchDrawPadSectionProps> = ({
  initialPrompt,
  onBuildGame,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const historyRef = useRef<ImageData[]>([]);

  const [tool, setTool] = useState<DrawTool>('black');
  const [brushSize, setBrushSize] = useState<number>(14);
  const [hasDrawn, setHasDrawn] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [promptText, setPromptText] = useState<string>(
    initialPrompt || SKETCH_GAME_STYLE_CHIPS[0].prompt
  );
  const [isBuilding, setIsBuilding] = useState(false);

  const fillBlankCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = CANVAS_BG;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = WORLD_W;
    canvas.height = WORLD_H;
    fillBlankCanvas();
  }, [fillBlankCanvas]);

  const pushSnapshot = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    try {
      const snap = ctx.getImageData(0, 0, WORLD_W, WORLD_H);
      historyRef.current.push(snap);
      if (historyRef.current.length > MAX_HISTORY) {
        historyRef.current.shift();
      }
      setCanUndo(historyRef.current.length > 0);
    } catch {
      // ignore memory errors gracefully
    }
  }, []);

  const getCanvasPoint = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / Math.max(1, rect.width)) * WORLD_W,
      y: ((clientY - rect.top) / Math.max(1, rect.height)) * WORLD_H,
    };
  }, []);

  const activeColor =
    TOOL_OPTIONS.find((t) => t.id === tool)?.color ?? '#111827';

  const drawStrokeSegment = useCallback(
    (from: { x: number; y: number }, to: { x: number; y: number }) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.save();
      ctx.strokeStyle = activeColor;
      ctx.fillStyle = activeColor;
      ctx.lineWidth = tool === 'eraser' ? Math.max(18, brushSize * 1.9) : brushSize;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();

      // Ensure single taps draw a crisp round dot
      if (Math.hypot(to.x - from.x, to.y - from.y) < 0.8) {
        ctx.beginPath();
        ctx.arc(to.x, to.y, ctx.lineWidth / 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
    [activeColor, brushSize, tool]
  );

  // Prevent mobile page scroll when drawing directly on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const preventScroll = (e: TouchEvent) => {
      if (drawingRef.current || e.target === canvas) {
        e.preventDefault();
      }
    };
    canvas.addEventListener('touchstart', preventScroll, { passive: false });
    canvas.addEventListener('touchmove', preventScroll, { passive: false });
    return () => {
      canvas.removeEventListener('touchstart', preventScroll);
      canvas.removeEventListener('touchmove', preventScroll);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    pushSnapshot();
    const pt = getCanvasPoint(e.clientX, e.clientY);
    drawingRef.current = true;
    lastPointRef.current = pt;
    setHasDrawn(true);
    drawStrokeSegment(pt, pt);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastPointRef.current) return;
    e.preventDefault();
    const pt = getCanvasPoint(e.clientX, e.clientY);
    drawStrokeSegment(lastPointRef.current, pt);
    lastPointRef.current = pt;
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPointRef.current = null;
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    if (!canvas || historyRef.current.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const prev = historyRef.current.pop();
    if (prev) {
      ctx.putImageData(prev, 0, 0);
    }
    setCanUndo(historyRef.current.length > 0);
    if (historyRef.current.length === 0) {
      setHasDrawn(false);
    }
  };

  const handleClear = () => {
    pushSnapshot();
    fillBlankCanvas();
    setHasDrawn(false);
  };

  const handleBuildClick = () => {
    const canvas = canvasRef.current;
    if (!canvas || isBuilding) return;
    setIsBuilding(true);
    try {
      const dataUrl = canvas.toDataURL('image/png');
      onBuildGame(dataUrl, promptText.trim() || SKETCH_GAME_STYLE_CHIPS[0].prompt);
    } finally {
      window.setTimeout(() => setIsBuilding(false), 350);
    }
  };

  return (
    <section
      aria-label="Live Interactive Drawing Pad and Game Builder"
      className="max-w-4xl mx-auto w-full pt-4 space-y-5"
    >
      {/* Section Heading Divider */}
      <div className="flex items-center gap-3 px-1">
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-indigo-400/35 to-cyan-400/45" />
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-500/15 border border-cyan-400/35 text-[12px] font-bold uppercase tracking-wider text-cyan-200 whitespace-nowrap">
          <PenTool size={13} />
          <span>Or Draw Directly on Screen</span>
        </div>
        <div className="h-px flex-1 bg-gradient-to-l from-transparent via-indigo-400/35 to-cyan-400/45" />
      </div>

      {/* Main Glass Drawing Pad Card */}
      <div className="rounded-3xl border border-cyan-400/35 bg-[#0b0f1b]/88 backdrop-blur-xl shadow-[0_20px_60px_rgba(0,0,0,0.52),0_0_32px_rgba(34,211,238,0.1)] overflow-hidden">
        {/* Tools Bar */}
        <div className="px-3.5 sm:px-5 py-3.5 border-b border-white/10 bg-white/[0.03] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              {TOOL_OPTIONS.map((opt) => {
                const isActive = tool === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTool(opt.id)}
                    title={opt.hint}
                    className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-[12.5px] font-semibold transition-all cursor-pointer ${
                      isActive
                        ? opt.activeClass
                        : 'border-white/12 bg-white/[0.04] text-slate-300 hover:bg-white/[0.09] hover:text-white'
                    }`}
                  >
                    {opt.id === 'eraser' ? (
                      <Eraser size={14} className="shrink-0" />
                    ) : (
                      <span
                        className={`w-3.5 h-3.5 rounded-full border ${opt.swatchClass} shrink-0`}
                      />
                    )}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleUndo}
                disabled={!canUndo}
                aria-label="Undo last stroke"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-400/25 bg-white/[0.04] hover:bg-indigo-500/18 disabled:opacity-35 text-[12.5px] font-semibold text-slate-200 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <Undo2 size={14} />
                <span className="hidden sm:inline">Undo</span>
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-400/35 bg-rose-500/12 hover:bg-rose-500/22 text-[12.5px] font-semibold text-rose-200 transition-colors cursor-pointer"
              >
                <Trash2 size={14} />
                <span>Clear Page</span>
              </button>
            </div>
          </div>

          {/* Brush Size Row + Active Color Guide */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-3 flex-1 min-w-[200px] max-w-sm">
              <span className="text-[11.5px] font-semibold text-slate-400 whitespace-nowrap">
                Brush Size
              </span>
              <input
                type="range"
                min={4}
                max={28}
                step={1}
                value={brushSize}
                onChange={(e) => setBrushSize(Number(e.target.value))}
                aria-label="Brush size"
                className="flex-1 accent-cyan-400 cursor-pointer"
              />
              <span className="w-7 h-7 rounded-lg bg-slate-100/95 border border-slate-400/60 flex items-center justify-center shrink-0">
                <span
                  className="rounded-full"
                  style={{
                    width: Math.min(22, Math.max(4, Math.round(brushSize * 0.78))),
                    height: Math.min(22, Math.max(4, Math.round(brushSize * 0.78))),
                    backgroundColor: tool === 'eraser' ? '#94a3b8' : activeColor,
                  }}
                />
              </span>
              <span className="font-mono text-[11.5px] text-cyan-200 tabular-nums w-8">
                {brushSize}px
              </span>
            </div>

            <div className="text-[11.5px] text-slate-300/90 flex items-center gap-2">
              <span className="text-slate-500">Active:</span>
              <span className="font-semibold text-cyan-200">
                {TOOL_OPTIONS.find((t) => t.id === tool)?.hint}
              </span>
            </div>
          </div>
        </div>

        {/* Crisp Full-Width Interactive HTML5 Canvas */}
        <div className="relative bg-[#f8fafc] aspect-video w-full select-none overflow-hidden">
          {/* Pure visual CSS dot-grid guide overlay (NOT baked into exported PNG!) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                'radial-gradient(rgba(100,116,139,0.28) 1px, transparent 1px)',
              backgroundSize: '28px 28px',
            }}
          />

          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={handlePointerUp}
            aria-label="Interactive drawing canvas"
            className="relative z-10 block w-full h-full touch-none cursor-crosshair"
            style={{ touchAction: 'none' }}
          />

          {/* Friendly empty-canvas prompt that clears on first stroke */}
          {!hasDrawn && (
            <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-center">
              <div className="rounded-2xl bg-white/80 backdrop-blur-sm border border-slate-300/80 shadow-sm px-5 py-3.5 max-w-md space-y-1">
                <p className="font-display text-[15px] sm:text-[16px] font-bold text-slate-800">
                  Sketch your level right here with finger or mouse
                </p>
                <p className="text-[12px] text-slate-600 leading-relaxed">
                  <strong>Black</strong> = Platforms · <strong>Red</strong> = Fire/Lava ·{' '}
                  <strong>Green</strong> = Springs &amp; Goal · <strong>Blue</strong> = Water/Ice
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Smart Game Builder Chat Box + 8 Game Style Option Chips */}
      <div className="rounded-3xl border border-indigo-400/32 bg-white/[0.045] backdrop-blur-xl p-5 sm:p-6 space-y-4 shadow-[0_18px_52px_rgba(99,102,241,0.14)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 font-display text-[15.5px] font-bold text-white">
            <MessageSquareText size={18} className="text-cyan-300" />
            <span>Smart Game Chat Builder</span>
          </div>
          <span className="text-[11.5px] text-slate-400">
            Pick a style chip or type your own game rules
          </span>
        </div>

        {/* 8 Clickable Game Style Option Chips */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {SKETCH_GAME_STYLE_CHIPS.map((chip) => {
            const isSelected = promptText.trim() === chip.prompt;
            return (
              <button
                key={chip.label}
                type="button"
                onClick={() => setPromptText(chip.prompt)}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-2xl text-left text-[12px] sm:text-[12.5px] font-semibold border transition-all cursor-pointer leading-tight ${
                  isSelected
                    ? 'bg-gradient-to-r from-indigo-500/35 to-cyan-500/28 border-cyan-300/75 text-white shadow-[0_0_18px_rgba(34,211,238,0.28)]'
                    : 'bg-white/[0.04] border-indigo-400/22 text-slate-200 hover:text-white hover:border-cyan-400/50 hover:bg-indigo-500/15'
                }`}
              >
                <span aria-hidden="true" className="text-[16px] shrink-0">
                  {chip.icon}
                </span>
                <span className="min-w-0 truncate">{chip.label}</span>
              </button>
            );
          })}
        </div>

        {/* Interactive Chat Prompt Textarea */}
        <textarea
          rows={3}
          value={promptText}
          onChange={(e) => setPromptText(e.target.value)}
          placeholder='Type custom game rules... e.g., "Turn this into a fast car racing game", "Make it a zombie survival jump game", or "Add coin collection and flying enemies"'
          aria-label="Describe your custom game rules"
          className="w-full rounded-2xl bg-[#090A0F]/86 border border-indigo-400/30 focus:border-cyan-400 px-4 py-3 text-[14px] text-white placeholder:text-slate-400/90 outline-none resize-none leading-relaxed transition-colors"
        />

        {/* Prominent Glowing Build Game Button */}
        <button
          type="button"
          onClick={handleBuildClick}
          disabled={isBuilding}
          className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-2xl font-display text-[16px] sm:text-[17px] font-extrabold tracking-wide text-[#04110b] bg-gradient-to-r from-cyan-300 via-emerald-300 to-indigo-300 hover:brightness-110 active:scale-[0.99] disabled:opacity-60 transition-all shadow-[0_14px_40px_rgba(34,211,238,0.34),0_0_24px_rgba(52,211,153,0.22)] cursor-pointer"
        >
          <Zap size={20} strokeWidth={2.6} />
          <span>{isBuilding ? 'Building Your Game...' : 'Build Game'}</span>
        </button>
      </div>
    </section>
  );
};
