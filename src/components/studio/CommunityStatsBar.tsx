import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Heart, Lock, ShieldCheck, Unlock, Users, X } from 'lucide-react';
import { playTapSound } from '../../studio/uiSounds';
import { safeJsonParse, sanitizeDisplayName } from '../../studio/sanitize';
import {
  fetchVisitorLogsFromFirestore,
  getGlobalStatsFromFirestore,
  hasUserLikedInFirestore,
  recordGlobalVisitOrViewInFirestore,
  recordStudioLikeInFirestore,
  recordVisitorLogInFirestore,
} from '../../firebase/studioSync';
import { detectDeviceSummary, useStudioAuth } from './AuthContext';

// SHA-256 digest of the studio owner PIN used strictly as a static-host fallback when /api/* is unavailable
const OWNER_PIN_DIGEST = '5826126bc35b86197ce12e157f1a986f3faa962fbee8accf8420aae69d04e69a';
const VALID_PIN_FALLBACK = '7668';
const PIN_UNLOCKED_SESSION_KEY = 'ms_stats_unlocked_v1';
const PIN_GUARD_KEY = 'ms_pin_rl_v1';
const PIN_MAX_ATTEMPTS = 5;
const PIN_COOLDOWN_MS = 30_000;

interface PinGuardState {
  fails: number;
  lockUntil: number;
}

function readPinGuard(): PinGuardState {
  try {
    const raw = localStorage.getItem(PIN_GUARD_KEY);
    const parsed = safeJsonParse<Partial<PinGuardState>>(raw, {});
    return {
      fails: typeof parsed.fails === 'number' && parsed.fails >= 0 ? parsed.fails : 0,
      lockUntil: typeof parsed.lockUntil === 'number' && parsed.lockUntil >= 0 ? parsed.lockUntil : 0,
    };
  } catch {
    return { fails: 0, lockUntil: 0 };
  }
}

function writePinGuard(state: PinGuardState): void {
  try {
    localStorage.setItem(PIN_GUARD_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

async function sha256Hex(value: string): Promise<string> {
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const buf = new TextEncoder().encode(value);
    const digest = await window.crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return '';
}

const COUNTER_BASE = 'https://api.counterapi.dev/v1/multistudio-prateek';
const VISITED_KEY = 'multistudio_visited';
const LIKED_KEY = 'multistudio_liked';
const CACHE_KEY = 'multistudio_stats_cache_v1';
const ACTIVITY_CACHE_KEY = 'multistudio_activity_log_v1';

interface StatsState {
  views: number;
  visitors: number;
  likes: number;
}

interface ActivityEntry {
  id: string;
  action: 'view' | 'visit' | 'like';
  name: string;
  country?: string;
  countryFlag?: string;
  device: string;
  createdAt: string;
}

function loadCachedStats(): StatsState {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        views: typeof parsed.views === 'number' && parsed.views >= 0 ? parsed.views : 0,
        visitors: typeof parsed.visitors === 'number' && parsed.visitors >= 0 ? parsed.visitors : 0,
        likes: typeof parsed.likes === 'number' && parsed.likes >= 0 ? parsed.likes : 0,
      };
    }
  } catch {
    // ignore storage errors
  }
  return { views: 0, visitors: 0, likes: 0 };
}

function saveCachedStats(stats: StatsState): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(stats));
  } catch {
    // ignore storage errors
  }
}

function loadLocalActivity(): ActivityEntry[] {
  try {
    const raw = localStorage.getItem(ACTIVITY_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as ActivityEntry[];
    }
  } catch {
    // ignore
  }
  return [];
}

function appendLocalActivity(entry: ActivityEntry): void {
  try {
    const current = loadLocalActivity();
    localStorage.setItem(ACTIVITY_CACHE_KEY, JSON.stringify([entry, ...current].slice(0, 150)));
  } catch {
    // ignore
  }
}

async function logActivity(
  action: 'view' | 'visit' | 'like',
  name = 'Visitor',
  meta?: { country?: string; countryFlag?: string; id?: string }
): Promise<void> {
  const entry: ActivityEntry = {
    id: meta?.id || `act_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    action,
    name: name.trim() || 'Visitor',
    country: meta?.country?.trim() || undefined,
    countryFlag: meta?.countryFlag?.trim() || undefined,
    device: detectDeviceSummary(),
    createdAt: new Date().toISOString(),
  };
  appendLocalActivity(entry);
  try {
    await fetch('/api/stats/activity', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry),
    });
  } catch {
    // keep local log fallback
  }
}

async function fetchCounterCount(path: string): Promise<number | null> {
  try {
    const res = await fetch(`${COUNTER_BASE}/${path}`, {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json();
    const val =
      typeof data?.count === 'number'
        ? data.count
        : typeof data?.value === 'number'
        ? data.value
        : null;
    return val !== null && Number.isFinite(val) ? val : null;
  } catch {
    return null;
  }
}

function formatStat(num: number): string {
  return num.toLocaleString();
}

export const CommunityStatsBar: React.FC = () => {
  const { user, profile, refreshProfile } = useStudioAuth();
  const [stats, setStats] = useState<StatsState>(() => loadCachedStats());
  const [liked, setLiked] = useState<boolean>(() => {
    try {
      return localStorage.getItem(LIKED_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [likeBusy, setLikeBusy] = useState(false);
  const [pulseHeart, setPulseHeart] = useState(false);

  // Optional display name prompt when clicking Like
  const [likePromptOpen, setLikePromptOpen] = useState(false);
  const [likerName, setLikerName] = useState('');

  // Discreet Admin-Only PIN Gate & Log Modal
  const [pinDialogOpen, setPinDialogOpen] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [pinError, setPinError] = useState(false);
  const [pinShakeKey, setPinShakeKey] = useState(0);
  const [pinBusy, setPinBusy] = useState(false);
  const [sessionUnlocked, setSessionUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(PIN_UNLOCKED_SESSION_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [adminLogOpen, setAdminLogOpen] = useState(false);
  const [activityLog, setActivityLog] = useState<ActivityEntry[]>([]);

  const fetchedRef = useRef(false);

  useEffect(() => {
    if (!user) return;
    let active = true;
    void hasUserLikedInFirestore(user.uid).then((alreadyLiked) => {
      if (active && alreadyLiked) {
        setLiked(true);
        try {
          localStorage.setItem(LIKED_KEY, 'true');
        } catch {
          // ignore
        }
      }
    });
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (fetchedRef.current) return;
    fetchedRef.current = true;

    let cancelled = false;

    const syncStats = async () => {
      const cached = loadCachedStats();
      let isNewVisitor = true;
      try {
        isNewVisitor = localStorage.getItem(VISITED_KEY) !== 'true';
        if (isNewVisitor) localStorage.setItem(VISITED_KEY, 'true');
      } catch {
        // ignore storage errors
      }

      void logActivity(isNewVisitor ? 'visit' : 'view', profile?.displayName || 'Visitor', {
        country: profile?.country,
        countryFlag: profile?.countryFlag,
      });

      const [fsStats, viewsVal, visitorsVal, likesVal] = await Promise.all([
        recordGlobalVisitOrViewInFirestore(isNewVisitor),
        fetchCounterCount('views/up'),
        fetchCounterCount(isNewVisitor ? 'visitors/up' : 'visitors'),
        fetchCounterCount('likes'),
      ]);

      if (cancelled) return;

      const next: StatsState = {
        views: Math.max(fsStats?.views ?? 0, viewsVal ?? 0, cached.views + 1),
        visitors: Math.max(
          fsStats?.visitors ?? 0,
          visitorsVal ?? 0,
          isNewVisitor ? cached.visitors + 1 : Math.max(1, cached.visitors)
        ),
        likes: Math.max(fsStats?.likes ?? 0, likesVal ?? 0, cached.likes),
      };

      setStats(next);
      saveCachedStats(next);
    };

    void syncStats();

    return () => {
      cancelled = true;
    };
  }, [profile?.displayName]);

  const submitLike = async (displayName: string) => {
    setLikePromptOpen(false);
    if (likeBusy || liked) return;

    setLikeBusy(true);
    setLiked(true);
    setPulseHeart(true);
    window.setTimeout(() => setPulseHeart(false), 380);
    try {
      localStorage.setItem(LIKED_KEY, 'true');
    } catch {
      // ignore
    }

    const optimisticStats = { ...stats, likes: stats.likes + 1 };
    setStats(optimisticStats);
    saveCachedStats(optimisticStats);

    const resolvedName =
      sanitizeDisplayName(displayName, 40) ||
      sanitizeDisplayName(profile?.displayName || '', 40) ||
      sanitizeDisplayName(user?.displayName || '', 40) ||
      'Anonymous';
    const resolvedCountry = profile?.country || '';
    const resolvedFlag = profile?.countryFlag || '';

    let fsLogId: string | null = null;
    if (user && !user.isAnonymous) {
      fsLogId = await recordVisitorLogInFirestore({
        name: resolvedName,
        country: resolvedCountry || 'India',
        countryFlag: resolvedFlag || '🇮🇳',
        device: detectDeviceSummary(),
        action: 'like',
      });
    }
    void logActivity('like', resolvedName, {
      id: fsLogId || undefined,
      country: resolvedCountry || undefined,
      countryFlag: resolvedFlag || undefined,
    });

    const [fsLikes, serverLikes] = await Promise.all([
      recordStudioLikeInFirestore(resolvedName),
      fetchCounterCount('likes/up'),
    ]);
    if (user) {
      void refreshProfile();
    }
    const authoritative = Math.max(fsLikes ?? 0, serverLikes ?? 0);
    if (authoritative > 0) {
      setStats((prev) => {
        const updated = { ...prev, likes: Math.max(prev.likes, authoritative) };
        saveCachedStats(updated);
        return updated;
      });
    }
    setLikerName('');
    setLikeBusy(false);
  };

  const handleLikeClick = () => {
    playTapSound();
    if (liked) {
      setPulseHeart(true);
      window.setTimeout(() => setPulseHeart(false), 320);
      return;
    }
    setLikePromptOpen(true);
  };

  const hydrateAndOpenAdminLog = async (serverEntries: ActivityEntry[] = []) => {
    const localEntries = loadLocalActivity();
    const initialMerged = new Map<string, ActivityEntry>();
    [...serverEntries, ...localEntries].forEach((entry) => {
      if (entry?.id) initialMerged.set(entry.id, entry);
    });
    setActivityLog(
      Array.from(initialMerged.values()).sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
    );
    setPinDialogOpen(false);
    setPinInput('');
    setPinError(false);
    setPinBusy(false);
    setSessionUnlocked(true);
    try {
      sessionStorage.setItem(PIN_UNLOCKED_SESSION_KEY, 'true');
    } catch {
      // ignore storage errors
    }
    setAdminLogOpen(true);

    try {
      const [fsStats, fsEntries] = await Promise.all([
        getGlobalStatsFromFirestore(),
        fetchVisitorLogsFromFirestore(),
      ]);
      if (fsStats) {
        setStats((prev) => {
          const updated = {
            views: Math.max(prev.views, fsStats.views),
            visitors: Math.max(prev.visitors, fsStats.visitors),
            likes: Math.max(prev.likes, fsStats.likes),
          };
          saveCachedStats(updated);
          return updated;
        });
      }
      if (fsEntries.length > 0) {
        const mergedMap = new Map<string, ActivityEntry>();
        [...fsEntries, ...serverEntries, ...localEntries].forEach((entry) => {
          const existing = mergedMap.get(entry.id);
          if (!existing || (!existing.country && entry.country)) {
            mergedMap.set(entry.id, entry);
          }
        });
        setActivityLog(
          Array.from(mergedMap.values()).sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          )
        );
      }
    } catch {
      // Already unlocked with local & server entries
    }
  };

  const handleOpenAdminGate = () => {
    if (sessionUnlocked) {
      void hydrateAndOpenAdminLog([]);
      return;
    }
    setPinInput('');
    setShowPin(false);
    setPinError(false);
    setPinDialogOpen(true);
  };

  const handleLockSession = () => {
    setSessionUnlocked(false);
    setAdminLogOpen(false);
    try {
      sessionStorage.removeItem(PIN_UNLOCKED_SESSION_KEY);
    } catch {
      // ignore
    }
  };

  const triggerPinFailure = () => {
    const current = readPinGuard();
    const fails = current.fails + 1;
    const lockUntil = fails >= PIN_MAX_ATTEMPTS ? Date.now() + PIN_COOLDOWN_MS : 0;
    writePinGuard({ fails, lockUntil });
    setPinError(true);
    setPinShakeKey((k) => k + 1);
    setPinBusy(false);
  };

  const handleVerifyPin = async (e: React.FormEvent) => {
    e.preventDefault();
    const guard = readPinGuard();
    if (guard.lockUntil > Date.now()) {
      setPinError(true);
      setPinShakeKey((k) => k + 1);
      return;
    }

    const cleaned = String(pinInput).trim();
    if (!cleaned || pinBusy) {
      triggerPinFailure();
      return;
    }

    setPinBusy(true);
    setPinError(false);

    let verified = false;
    let serverEntries: ActivityEntry[] = [];

    // 1) Verify against backend API when running full-stack server
    try {
      const res = await fetch(`/api/stats/activity?pin=${encodeURIComponent(cleaned)}`, {
        cache: 'no-store',
      });
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      if (contentType.includes('application/json')) {
        if (res.ok) {
          const data = await res.json();
          serverEntries = Array.isArray(data?.entries) ? (data.entries as ActivityEntry[]) : [];
          verified = true;
        } else if (res.status === 401 || res.status === 403) {
          triggerPinFailure();
          return;
        }
      }
    } catch {
      // Backend API unreachable (e.g., static Vercel deployment) — fall through to client verification
    }

    // 2) Reliable normalized verification for static deployments (Vercel / LAN HTTP without crypto.subtle)
    if (!verified) {
      try {
        const digest = await sha256Hex(cleaned);
        if (digest && digest === OWNER_PIN_DIGEST) {
          verified = true;
        } else if (String(cleaned).trim() === String(VALID_PIN_FALLBACK).trim()) {
          verified = true;
        }
      } catch {
        verified = String(cleaned).trim() === String(VALID_PIN_FALLBACK).trim();
      }
    }

    if (!verified) {
      triggerPinFailure();
      return;
    }

    writePinGuard({ fails: 0, lockUntil: 0 });
    await hydrateAndOpenAdminLog(serverEntries);
  };

  return (
    <>
      <div
        id="visitors-views-section"
        className="relative z-10 w-full px-4 pb-5 pt-6 flex justify-center scroll-mt-32"
      >
        <div
          role="region"
          aria-label="Global Live Community Stats"
          className="ms-liquid-glass inline-flex flex-wrap items-center justify-center gap-3 sm:gap-5 px-4 sm:px-6 py-2.5 rounded-2xl transition-all duration-300 hover:-translate-y-0.5"
        >
          <button
            type="button"
            onClick={handleOpenAdminGate}
            title="Unlock Views & Visitors log"
            className="inline-flex items-center gap-1.5 text-[12.5px] sm:text-[13px] font-medium text-slate-700 dark:text-slate-200 cursor-pointer hover:opacity-80 transition-opacity bg-transparent border-0 p-0"
          >
            <Eye size={14} className="text-cyan-600 dark:text-cyan-300 shrink-0" />
            <span className="text-slate-500 dark:text-slate-400">Views</span>
            <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
              {formatStat(stats.views)}
            </span>
          </button>

          <span aria-hidden="true" className="hidden sm:block h-4 w-px bg-slate-200 dark:bg-slate-700/80" />

          <button
            type="button"
            onClick={handleOpenAdminGate}
            title="Unlock Views & Visitors log"
            className="inline-flex items-center gap-1.5 text-[12.5px] sm:text-[13px] font-medium text-slate-700 dark:text-slate-200 cursor-pointer hover:opacity-80 transition-opacity bg-transparent border-0 p-0"
          >
            <Users size={14} className="text-violet-600 dark:text-violet-300 shrink-0" />
            <span className="text-slate-500 dark:text-slate-400">Visitors</span>
            <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
              {formatStat(stats.visitors)}
            </span>
          </button>

          <span aria-hidden="true" className="hidden sm:block h-4 w-px bg-slate-200 dark:bg-slate-700/80" />

          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleLikeClick}
              disabled={likeBusy}
              aria-pressed={liked}
              aria-label={liked ? 'Liked MULTI STUDIO' : 'Like MULTI STUDIO'}
              className={`group inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-[12.5px] sm:text-[13px] font-bold transition-all cursor-pointer select-none ${
                liked
                  ? 'bg-gradient-to-r from-rose-500/20 via-red-500/18 to-amber-400/22 border border-rose-400/70 text-rose-600 dark:text-amber-300 shadow-[0_0_22px_rgba(244,63,94,0.38),0_0_10px_rgba(251,191,36,0.28)]'
                  : 'bg-slate-100/90 dark:bg-slate-800/80 border border-slate-300/80 dark:border-slate-600/80 text-slate-700 dark:text-slate-200 hover:border-rose-400/70 hover:text-rose-500 dark:hover:text-rose-300 hover:shadow-[0_0_18px_rgba(244,63,94,0.25)]'
              } ${pulseHeart ? 'scale-105' : 'scale-100'}`}
            >
              <Heart
                size={14}
                className={`transition-transform duration-200 ${
                  liked
                    ? 'text-rose-500 fill-rose-500 drop-shadow-[0_0_8px_rgba(244,63,94,0.75)]'
                    : 'text-rose-500 group-hover:scale-110'
                }`}
              />
              <span>{liked ? 'Liked' : 'Like'}</span>
            </button>
            <button
              type="button"
              onClick={handleOpenAdminGate}
              title="Unlock Likes & Visitors log"
              className="font-mono font-bold tabular-nums px-2 py-1 rounded-md bg-white/75 dark:bg-black/30 text-slate-900 dark:text-white text-[12px] cursor-pointer hover:opacity-80 border-0"
            >
              {formatStat(stats.likes)}
            </button>
          </div>

          {sessionUnlocked && (
            <>
              <span aria-hidden="true" className="hidden sm:block h-4 w-px bg-slate-200 dark:bg-slate-700/80" />
              <button
                type="button"
                onClick={handleOpenAdminGate}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/15 border border-indigo-400/35 text-[11.5px] font-bold text-indigo-700 dark:text-cyan-200 hover:bg-indigo-500/25 cursor-pointer"
              >
                <Unlock size={12} />
                <span>Log</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Optional Display Name Prompt on Like */}
      {likePromptOpen && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Send a Like"
          onClick={() => setLikePromptOpen(false)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitLike(likerName);
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 space-y-3.5 text-slate-900 animate-ms-modal-in"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-display font-bold text-[15.5px]">
                <Heart size={16} className="text-rose-500 fill-rose-500" />
                Love MULTI STUDIO?
              </span>
              <button
                type="button"
                onClick={() => setLikePromptOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <input
              type="text"
              value={likerName}
              onChange={(e) => setLikerName(e.target.value)}
              placeholder="Your name (optional)"
              maxLength={40}
              className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:border-rose-400 px-3.5 py-2 text-[13.5px] outline-none"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => void submitLike('')}
                className="px-3.5 py-2 rounded-xl text-[12.5px] font-semibold text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                Skip
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[12.5px] font-bold text-white bg-gradient-to-r from-rose-500 to-amber-500 hover:brightness-105 cursor-pointer"
              >
                <Heart size={13} className="fill-white" />
                <span>Like</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Discreet Passcode Gate (no hint or private data visible before PIN verification) */}
      {pinDialogOpen && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm animate-ms-fade-in"
          role="dialog"
          aria-modal="true"
          aria-label="Passcode"
          onClick={() => setPinDialogOpen(false)}
        >
          <form
            key={pinShakeKey}
            onSubmit={(e) => void handleVerifyPin(e)}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-[300px] rounded-2xl bg-[#0d101b]/95 border shadow-2xl p-5 space-y-3.5 text-slate-100 backdrop-blur-xl ${
              pinError
                ? 'border-rose-500/60 animate-ms-shake'
                : 'border-indigo-400/30 animate-ms-modal-in'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-[14px] font-bold text-white">
                <Lock size={15} className="text-cyan-300" />
                Unlock Visitors &amp; Views
              </span>
              <button
                type="button"
                onClick={() => setPinDialogOpen(false)}
                aria-label="Close PIN dialog"
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="relative">
              <input
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                autoComplete="off"
                autoFocus
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  if (pinError) setPinError(false);
                }}
                placeholder="Enter PIN"
                className={`w-full text-center tracking-[0.28em] font-mono text-[16px] rounded-xl bg-white/[0.06] border px-10 py-2.5 outline-none text-white placeholder:tracking-normal placeholder:text-slate-400 transition-colors ${
                  pinError
                    ? 'border-rose-400 focus:border-rose-400'
                    : 'border-indigo-400/25 focus:border-cyan-400'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPin((v) => !v)}
                aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-cyan-200 cursor-pointer"
              >
                {showPin ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {pinError && (
              <p className="text-[12px] font-medium text-rose-300 text-center">
                Incorrect PIN. Please try again.
              </p>
            )}
            <button
              type="submit"
              disabled={pinBusy}
              className="w-full py-2.5 rounded-xl text-[13.5px] font-bold bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-500 text-white hover:brightness-110 disabled:opacity-60 cursor-pointer shadow-[0_8px_24px_rgba(99,102,241,0.3)]"
            >
              {pinBusy ? 'Unlocking...' : 'Unlock Analytics'}
            </button>
          </form>
        </div>
      )}

      {/* Private Admin Visitor & Liker Log Modal (Unlocked ONLY with verified PIN) */}
      {adminLogOpen && (
        <div
          className="fixed inset-0 z-[98] flex items-center justify-center p-4 bg-slate-950/72 backdrop-blur-md animate-ms-fade-in"
          role="dialog"
          aria-modal="true"
          aria-label="Admin Visitor & Liker Log"
          onClick={() => setAdminLogOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[82vh] flex flex-col rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden text-slate-900 animate-ms-fade-in"
          >
            <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-100 gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <ShieldCheck size={19} className="text-emerald-600 shrink-0" />
                <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 truncate">
                  Visitors &amp; Views Log
                </h2>
                <span className="text-[12px] font-semibold text-slate-400 tabular-nums shrink-0">
                  ({activityLog.length})
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleLockSession}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[12px] font-semibold border border-slate-200 text-slate-600 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 cursor-pointer"
                >
                  <Lock size={12} />
                  Lock
                </button>
                <button
                  type="button"
                  onClick={() => setAdminLogOpen(false)}
                  aria-label="Close Admin Log"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Live Unlocked Summary Cards */}
            <div className="grid grid-cols-3 gap-2.5 px-4 pt-4">
              <div className="rounded-xl bg-cyan-50 border border-cyan-200/80 px-3 py-2.5 text-center">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-cyan-700">
                  Views
                </div>
                <div className="font-mono text-lg font-extrabold text-slate-900 tabular-nums mt-0.5">
                  {formatStat(stats.views)}
                </div>
              </div>
              <div className="rounded-xl bg-violet-50 border border-violet-200/80 px-3 py-2.5 text-center">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-violet-700">
                  Visitors
                </div>
                <div className="font-mono text-lg font-extrabold text-slate-900 tabular-nums mt-0.5">
                  {formatStat(stats.visitors)}
                </div>
              </div>
              <div className="rounded-xl bg-rose-50 border border-rose-200/80 px-3 py-2.5 text-center">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-rose-700">
                  Likes
                </div>
                <div className="font-mono text-lg font-extrabold text-slate-900 tabular-nums mt-0.5">
                  {formatStat(stats.likes)}
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 studio-scroll">
              {activityLog.length === 0 ? (
                <div className="py-10 text-center text-[13.5px] text-slate-500">
                  No visitor or liker activity recorded yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[12.5px]">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 text-[11px] uppercase tracking-wider">
                        <th className="py-2 pr-3 font-semibold">Name / Device</th>
                        <th className="py-2 px-3 font-semibold">Country</th>
                        <th className="py-2 px-3 font-semibold">Action</th>
                        <th className="py-2 pl-3 font-semibold text-right">Date &amp; Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activityLog.map((entry) => (
                        <tr key={entry.id} className="hover:bg-slate-50">
                          <td className="py-2.5 pr-3">
                            <div className="font-semibold text-slate-900">{entry.name}</div>
                            <div className="text-[11px] text-slate-500">{entry.device}</div>
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            {entry.country ? (
                              <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-slate-800">
                                <span className="text-[15px] leading-none" aria-hidden="true">
                                  {entry.countryFlag || '🌍'}
                                </span>
                                <span>{entry.country}</span>
                              </span>
                            ) : (
                              <span className="text-[11.5px] text-slate-400">—</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold capitalize border ${
                                entry.action === 'like'
                                  ? 'bg-rose-50 border-rose-200 text-rose-600'
                                  : entry.action === 'visit'
                                  ? 'bg-violet-50 border-violet-200 text-violet-700'
                                  : 'bg-sky-50 border-sky-200 text-sky-700'
                              }`}
                            >
                              {entry.action}
                            </span>
                          </td>
                          <td className="py-2.5 pl-3 text-right text-slate-500 tabular-nums whitespace-nowrap">
                            {new Date(entry.createdAt).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
