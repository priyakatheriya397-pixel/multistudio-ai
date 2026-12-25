import React, { useEffect, useRef, useState } from 'react';
import { Move, RotateCcw, SlidersHorizontal, X } from 'lucide-react';

interface ControlPos {
  xPct: number;
  yPct: number;
}

interface TouchConfig {
  scale: number;
  leftBtn: ControlPos;
  rightBtn: ControlPos;
  action: ControlPos;
}

const STORAGE_KEY = 'multi_studio_touch_controls_v2';

// Anchored neatly to the very bottom corners so the center 3D view stays 100% clear
const DEFAULT_CONFIG: TouchConfig = {
  scale: 1,
  leftBtn: { xPct: 9, yPct: 91 },
  rightBtn: { xPct: 21, yPct: 91 },
  action: { xPct: 91, yPct: 91 },
};

function loadConfig(): TouchConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<TouchConfig>;
      if (parsed.leftBtn && parsed.rightBtn && parsed.action && typeof parsed.scale === 'number') {
        return {
          scale: Math.min(1.4, Math.max(0.75, parsed.scale)),
          leftBtn: parsed.leftBtn,
          rightBtn: parsed.rightBtn,
          action: parsed.action,
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_CONFIG;
}

interface TouchControlsOverlayProps {
  visible: boolean;
  iframeRef: React.RefObject<HTMLIFrameElement | null>;
  onClose: () => void;
}

export const TouchControlsOverlay: React.FC<TouchControlsOverlayProps> = ({
  visible,
  iframeRef,
  onClose,
}) => {
  const [config, setConfig] = useState<TouchConfig>(() => loadConfig());
  const [editing, setEditing] = useState(false);
  const [draggingKey, setDraggingKey] = useState<keyof Omit<TouchConfig, 'scale'> | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // ignore storage errors
    }
  }, [config]);

  const dispatchKey = (key: string, code: string, type: 'keydown' | 'keyup') => {
    try {
      const win = iframeRef.current?.contentWindow;
      if (!win) return;
      const KeyboardEvtCtor =
        (win as unknown as { KeyboardEvent?: typeof KeyboardEvent }).KeyboardEvent ??
        KeyboardEvent;
      const evt = new KeyboardEvtCtor(type, {
        key,
        code,
        bubbles: true,
        cancelable: true,
      });
      win.dispatchEvent(evt);
      win.document.dispatchEvent(evt);
    } catch {
      // ignore cross-origin restrictions if any
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!draggingKey || !editing || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const xPct = Math.min(95, Math.max(5, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.min(94, Math.max(12, ((e.clientY - rect.top) / rect.height) * 100));
    setConfig((prev) => ({
      ...prev,
      [draggingKey]: { xPct, yPct },
    }));
  };

  const stopDrag = () => setDraggingKey(null);

  if (!visible) return null;

  const baseSize = config.scale;

  const startDrag = (target: keyof Omit<TouchConfig, 'scale'>) => (e: React.PointerEvent) => {
    if (!editing) return;
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDraggingKey(target);
  };

  const bindBtn = (
    target: keyof Omit<TouchConfig, 'scale'>,
    key: string,
    code: string
  ) => ({
    onPointerDown: (e: React.PointerEvent) => {
      if (editing) {
        startDrag(target)(e);
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      dispatchKey(key, code, 'keydown');
    },
    onPointerUp: (e: React.PointerEvent) => {
      if (editing) return;
      e.preventDefault();
      dispatchKey(key, code, 'keyup');
    },
    onPointerLeave: () => {
      if (editing) return;
      dispatchKey(key, code, 'keyup');
    },
    onPointerCancel: () => {
      if (editing) return;
      dispatchKey(key, code, 'keyup');
    },
  });

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerUp={stopDrag}
      onPointerCancel={stopDrag}
      className="absolute inset-0 z-10 pointer-events-none select-none overflow-hidden"
    >
      {/* Ultra-Compact Top-Edge Toolbar (padding: 4px 8px) */}
      <div
        className="pointer-events-auto absolute top-1.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 rounded-lg bg-slate-950/70 border border-slate-500/40 backdrop-blur-sm shadow-md max-w-[calc(100%-16px)]"
        style={{ padding: '4px 8px' }}
      >
        <SlidersHorizontal size={11} className="text-cyan-300 shrink-0" />
        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10.5px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
            editing
              ? 'bg-cyan-400 text-[#050811]'
              : 'bg-slate-800/80 text-slate-200 border border-slate-600/60'
          }`}
        >
          <Move size={10} />
          {editing ? 'Dragging' : 'Move'}
        </button>

        <input
          type="range"
          min="0.75"
          max="1.4"
          step="0.05"
          value={config.scale}
          aria-label="Button size"
          onChange={(e) => setConfig((prev) => ({ ...prev, scale: Number(e.target.value) }))}
          className="w-14 accent-cyan-400"
        />

        <button
          type="button"
          onClick={() => setConfig(DEFAULT_CONFIG)}
          title="Reset positions"
          className="p-0.5 rounded text-slate-300 hover:text-white cursor-pointer"
          aria-label="Reset control positions"
        >
          <RotateCcw size={11} />
        </button>

        <button
          type="button"
          onClick={onClose}
          title="Hide touch controls"
          className="p-0.5 rounded text-slate-300 hover:text-rose-300 cursor-pointer"
          aria-label="Close customize controls"
        >
          <X size={11} />
        </button>
      </div>

      {/* Bottom-Left Compact 44px Left Button (opacity: 0.65) */}
      <button
        type="button"
        {...bindBtn('leftBtn', 'ArrowLeft', 'ArrowLeft')}
        aria-label="Left"
        style={{
          left: `${config.leftBtn.xPct}%`,
          top: `${config.leftBtn.yPct}%`,
          width: 44,
          height: 44,
          opacity: editing ? 0.9 : 0.65,
          transform: `translate(-50%, -50%) scale(${baseSize})`,
        }}
        className={`pointer-events-auto absolute touch-none rounded-full flex items-center justify-center text-[15px] font-bold backdrop-blur-sm transition-transform active:scale-95 ${
          editing
            ? 'bg-cyan-500/35 border-2 border-dashed border-cyan-300 text-white cursor-grab active:cursor-grabbing'
            : 'bg-slate-950/75 border border-cyan-300/60 text-cyan-100 shadow-md'
        }`}
      >
        ◀
      </button>

      {/* Bottom-Left Compact 44px Right Button (opacity: 0.65) */}
      <button
        type="button"
        {...bindBtn('rightBtn', 'ArrowRight', 'ArrowRight')}
        aria-label="Right"
        style={{
          left: `${config.rightBtn.xPct}%`,
          top: `${config.rightBtn.yPct}%`,
          width: 44,
          height: 44,
          opacity: editing ? 0.9 : 0.65,
          transform: `translate(-50%, -50%) scale(${baseSize})`,
        }}
        className={`pointer-events-auto absolute touch-none rounded-full flex items-center justify-center text-[15px] font-bold backdrop-blur-sm transition-transform active:scale-95 ${
          editing
            ? 'bg-cyan-500/35 border-2 border-dashed border-cyan-300 text-white cursor-grab active:cursor-grabbing'
            : 'bg-slate-950/75 border border-cyan-300/60 text-cyan-100 shadow-md'
        }`}
      >
        ▶
      </button>

      {/* Bottom-Right Compact 44px Action Button (opacity: 0.65) */}
      <button
        type="button"
        {...bindBtn('action', ' ', 'Space')}
        aria-label="Action"
        style={{
          left: `${config.action.xPct}%`,
          top: `${config.action.yPct}%`,
          width: 44,
          height: 44,
          opacity: editing ? 0.9 : 0.65,
          transform: `translate(-50%, -50%) scale(${baseSize})`,
        }}
        className={`pointer-events-auto absolute touch-none rounded-full flex items-center justify-center text-[10px] font-display font-bold uppercase tracking-tight backdrop-blur-sm transition-transform active:scale-95 ${
          editing
            ? 'bg-amber-400/35 border-2 border-dashed border-amber-300 text-white cursor-grab active:cursor-grabbing'
            : 'bg-blue-600/80 border border-sky-200/70 text-white shadow-md'
        }`}
      >
        Act
      </button>
    </div>
  );
};
