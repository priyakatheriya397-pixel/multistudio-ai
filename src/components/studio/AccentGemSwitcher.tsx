import React, { useEffect, useRef, useState } from 'react';
import { Check, Gem } from 'lucide-react';

export type AccentThemeId = 'emerald-gold' | 'cyber-cyan' | 'royal-violet';

const ACCENT_STORAGE_KEY = 'multi_studio_accent_v1';

interface AccentOption {
  id: AccentThemeId;
  label: string;
  swatch: string;
}

const ACCENT_OPTIONS: AccentOption[] = [
  {
    id: 'emerald-gold',
    label: 'Emerald Gold',
    swatch: 'linear-gradient(135deg, #10b981, #eab308)',
  },
  {
    id: 'cyber-cyan',
    label: 'Cyber Cyan',
    swatch: 'linear-gradient(135deg, #06b6d4, #3b82f6)',
  },
  {
    id: 'royal-violet',
    label: 'Royal Violet',
    swatch: 'linear-gradient(135deg, #8b5cf6, #f59e0b)',
  },
];

function loadSavedAccent(): AccentThemeId {
  try {
    const raw = localStorage.getItem(ACCENT_STORAGE_KEY);
    if (raw === 'emerald-gold' || raw === 'cyber-cyan' || raw === 'royal-violet') {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'emerald-gold';
}

export const AccentGemSwitcher: React.FC = () => {
  const [accent, setAccent] = useState<AccentThemeId>(() => loadSavedAccent());
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-accent', accent);
    try {
      localStorage.setItem(ACCENT_STORAGE_KEY, accent);
    } catch {
      // ignore storage errors
    }
  }, [accent]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Change ambient glow accent"
        title="Ambient Accent Gem"
        className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-300 dark:border-slate-400/22 bg-white/80 dark:bg-slate-900/70 hover:border-emerald-400/60 transition-colors cursor-pointer"
      >
        <Gem
          size={16}
          style={{ color: 'var(--ms-accent-1)' }}
          className="transition-colors"
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Ambient Accent Themes"
          className="absolute right-0 mt-2 w-44 rounded-2xl bg-white/95 dark:bg-[#0c1222]/96 backdrop-blur-xl border border-slate-200 dark:border-white/12 shadow-2xl p-1.5 z-50 animate-ms-modal-in"
        >
          {ACCENT_OPTIONS.map((opt) => {
            const active = accent === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  setAccent(opt.id);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-[12.5px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-100 dark:bg-white/10 text-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0 ring-1 ring-black/10 dark:ring-white/20"
                    style={{ background: opt.swatch }}
                  />
                  <span>{opt.label}</span>
                </span>
                {active && <Check size={13} style={{ color: 'var(--ms-accent-1)' }} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
