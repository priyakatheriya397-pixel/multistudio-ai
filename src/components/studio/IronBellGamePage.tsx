import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Flame,
  Gamepad2,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import { IronBellEngine } from '../../game/engine';
import {
  FIGHT_MODE_ORDER,
  FIGHT_MODES,
  FIGHTER_ORDER,
  FIGHTER_PROFILES,
  FighterId,
  GameModeId,
  HudSnapshot,
  MAX_ROUNDS_TO_WIN,
} from '../../game/types';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: (resp: Record<string, unknown>) => void) => void;
    };
  }
}

interface IronBellGamePageProps {
  onPlayingChange?: (isPlaying: boolean) => void;
  onExitToHome: () => void;
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function createInitialHud(): HudSnapshot {
  return {
    phase: 'title',
    modeId: 'boxing',
    modeName: FIGHT_MODES.boxing.name,
    useWeapon: false,
    roundNumber: 1,
    boutNumber: 1,
    totalBouts: 3,
    timer: 99,
    playerId: 'kaze',
    enemyId: 'akira',
    enemyDisplayName: FIGHTER_PROFILES.akira.name,
    enemyDisplayTitle: FIGHTER_PROFILES.akira.title,
    playerHp: FIGHTER_PROFILES.kaze.maxHp,
    playerMaxHp: FIGHTER_PROFILES.kaze.maxHp,
    playerTrailHp: FIGHTER_PROFILES.kaze.maxHp,
    playerEnergy: 25,
    playerRounds: 0,
    playerCombo: 0,
    enemyHp: FIGHTER_PROFILES.akira.maxHp,
    enemyMaxHp: FIGHTER_PROFILES.akira.maxHp,
    enemyTrailHp: FIGHTER_PROFILES.akira.maxHp,
    enemyEnergy: 25,
    enemyRounds: 0,
    enemyCombo: 0,
    muted: false,
    lastWinner: null,
    perfectRound: false,
    callout: null,
    popups: [],
    stats: {
      damageDealt: 0,
      maxCombo: 0,
      parries: 0,
      hitsLanded: 0,
      roundsWon: 0,
      roundsLost: 0,
      coinsEarned: 0,
    },
    coins: 0,
    unlockedFighters: ['kaze'],
    bestStreak: 0,
    currentStreak: 0,
    bestCombo: 0,
  };
}

export const IronBellGamePage: React.FC<IronBellGamePageProps> = ({
  onPlayingChange,
  onExitToHome,
}) => {
  const [unlockedMode, setUnlockedMode] = useState<'locked' | 'pass' | 'demo'>('locked');
  const [passToken, setPassToken] = useState<string | null>(null);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    tone: 'error' | 'info' | 'success';
    text: string;
  } | null>(null);

  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<IronBellEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(createInitialHud);
  const [portraits, setPortraits] = useState<Partial<Record<FighterId, string>>>({});
  const [selectedMode, setSelectedMode] = useState<GameModeId>('boxing');

  const isGameActive = unlockedMode !== 'locked';

  useEffect(() => {
    onPlayingChange?.(isGameActive);
    return () => onPlayingChange?.(false);
  }, [isGameActive, onPlayingChange]);

  useEffect(() => {
    if (!isGameActive || !canvasHostRef.current) return;

    const host = canvasHostRef.current;
    const engine = new IronBellEngine(
      host,
      (snap) => setHud(snap),
      (map) => setPortraits(map)
    );
    engineRef.current = engine;

    const handleResize = () => {
      window.dispatchEvent(new Event('resize'));
    };
    requestAnimationFrame(handleResize);

    return () => {
      engineRef.current = null;
      engine.dispose();
    };
  }, [isGameActive]);

  const handleRazorpayCheckout = async () => {
    setStatusMessage(null);
    setCheckoutLoading(true);
    try {
      const orderRes = await fetch('/api/payments/razorpay/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const orderData = (await orderRes.json().catch(() => null)) as {
        ok?: boolean;
        configured?: boolean;
        keyId?: string;
        orderId?: string;
        amount?: number;
        currency?: string;
        error?: string;
      } | null;

      if (!orderRes.ok || !orderData?.ok || !orderData.orderId || !orderData.keyId) {
        setStatusMessage({
          tone: 'info',
          text:
            orderData?.error ||
            'Razorpay checkout is not configured yet. Use Judge / Free Demo below to play immediately.',
        });
        setCheckoutLoading(false);
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        setStatusMessage({
          tone: 'error',
          text: 'Could not load Razorpay Checkout. Check your connection or use Judge / Free Demo.',
        });
        setCheckoutLoading(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.amount || 2000,
        currency: orderData.currency || 'INR',
        name: 'MULTI STUDIO',
        description: 'IRON BELL — Official Studio Game (₹20 Pass)',
        order_id: orderData.orderId,
        theme: { color: '#f59e0b' },
        modal: {
          ondismiss: () => {
            setCheckoutLoading(false);
          },
        },
        handler: async (resp: Record<string, unknown>) => {
          try {
            const verifyRes = await fetch('/api/payments/razorpay/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_order_id: resp.razorpay_order_id,
                razorpay_payment_id: resp.razorpay_payment_id,
                razorpay_signature: resp.razorpay_signature,
              }),
            });
            const verifyData = (await verifyRes.json().catch(() => null)) as {
              ok?: boolean;
              passToken?: string;
              error?: string;
            } | null;

            if (verifyRes.ok && verifyData?.ok && verifyData.passToken) {
              setPassToken(verifyData.passToken);
              setStatusMessage({
                tone: 'success',
                text: 'Payment verified! Launching IRON BELL...',
              });
              setUnlockedMode('pass');
            } else {
              setStatusMessage({
                tone: 'error',
                text: verifyData?.error || 'Payment verification failed. Please contact support.',
              });
            }
          } catch {
            setStatusMessage({
              tone: 'error',
              text: 'Unable to verify payment right now. Please retry.',
            });
          } finally {
            setCheckoutLoading(false);
          }
        },
      });

      rzp.on('payment.failed', () => {
        setStatusMessage({
          tone: 'error',
          text: 'Payment was not completed. You can try again or test the Judge / Free Demo.',
        });
        setCheckoutLoading(false);
      });

      rzp.open();
    } catch {
      setStatusMessage({
        tone: 'error',
        text: 'Unable to start checkout right now. Use Judge / Free Demo below to play immediately.',
      });
      setCheckoutLoading(false);
    }
  };

  const handleEnterDemo = () => {
    setStatusMessage(null);
    setUnlockedMode('demo');
  };

  const handleBackToCard = () => {
    setUnlockedMode('locked');
    setHud(createInitialHud());
  };

  const handleTouch = (code: string, down: boolean) => {
    engineRef.current?.setTouchInput(code, down);
  };

  const handleSelectMode = (mode: GameModeId) => {
    setSelectedMode(mode);
    engineRef.current?.setGameMode(mode);
  };

  const handleStartFight = () => {
    engineRef.current?.startNewTournament(selectedMode);
  };

  if (!isGameActive) {
    return (
      <section className="relative flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="w-full max-w-xl mx-auto">
          <div className="relative overflow-hidden rounded-3xl border border-amber-400/35 bg-gradient-to-b from-[#16100a]/95 via-[#0f0b09]/95 to-[#09070a]/98 shadow-[0_28px_80px_rgba(0,0,0,0.65),0_0_50px_rgba(245,158,11,0.12)] backdrop-blur-xl p-6 sm:p-9 text-center">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full bg-amber-500/18 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 right-0 w-64 h-64 rounded-full bg-orange-600/12 blur-3xl"
            />

            <div className="relative z-10">
              <div className="mx-auto w-20 h-20 rounded-2xl border border-amber-300/40 bg-gradient-to-br from-amber-500/25 via-orange-500/15 to-black/60 flex items-center justify-center shadow-[0_0_32px_rgba(245,158,11,0.3)] mb-5">
                <Swords size={36} className="text-amber-300" />
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-amber-400/30 bg-amber-500/10 text-[11px] font-bold uppercase tracking-[0.18em] text-amber-300 mb-3">
                <Gamepad2 size={13} />
                <span>Official Studio Game</span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-[0.06em] text-white leading-tight">
                IRON BELL
              </h1>
              <p className="mt-1 text-sm sm:text-base font-medium text-amber-200/85">
                IRON BELL — Official Studio Game
              </p>

              <p className="mt-4 text-sm sm:text-[15px] leading-relaxed text-slate-300 max-w-md mx-auto">
                Step inside the 3D underground arena. Master parries, heavy counters, and special finishers across five fighting styles.
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[11.5px] font-semibold text-amber-100/90">
                {FIGHT_MODE_ORDER.map((modeId) => (
                  <span
                    key={modeId}
                    className="px-2.5 py-1 rounded-lg bg-white/6 border border-white/10"
                  >
                    {FIGHT_MODES[modeId].name.split(' ')[0]}
                  </span>
                ))}
              </div>

              <div className="mt-7 grid grid-cols-3 gap-2.5 text-center border-y border-white/10 py-4">
                <div>
                  <div className="text-lg font-extrabold text-amber-300 font-display">3D</div>
                  <div className="text-[11px] text-slate-400">WebGL Arena</div>
                </div>
                <div>
                  <div className="text-lg font-extrabold text-amber-300 font-display">5</div>
                  <div className="text-[11px] text-slate-400">Fight Modes</div>
                </div>
                <div>
                  <div className="text-lg font-extrabold text-amber-300 font-display">10</div>
                  <div className="text-[11px] text-slate-400">Fighters</div>
                </div>
              </div>

              {statusMessage && (
                <div
                  className={`mt-5 rounded-xl border px-3.5 py-2.5 text-[12.5px] leading-snug text-left ${
                    statusMessage.tone === 'success'
                      ? 'border-emerald-400/40 bg-emerald-500/12 text-emerald-200'
                      : statusMessage.tone === 'error'
                      ? 'border-rose-400/40 bg-rose-500/12 text-rose-200'
                      : 'border-amber-400/35 bg-amber-500/10 text-amber-100'
                  }`}
                >
                  {statusMessage.text}
                </div>
              )}

              <div className="mt-6 flex flex-col items-center gap-3">
                <button
                  type="button"
                  disabled={checkoutLoading}
                  onClick={handleRazorpayCheckout}
                  className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 hover:brightness-110 active:scale-[0.99] text-[#120b02] font-display font-extrabold text-[15px] tracking-[0.03em] shadow-[0_10px_30px_rgba(245,158,11,0.35)] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed"
                >
                  {checkoutLoading ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      <span>Opening Checkout…</span>
                    </>
                  ) : (
                    <>
                      <Flame size={18} />
                      <span>Play Now — ₹20 Pass</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleEnterDemo}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-[12.5px] font-semibold text-slate-300 hover:text-amber-200 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-amber-400/30 transition-colors cursor-pointer"
                >
                  <Sparkles size={13} className="text-amber-300" />
                  <span>Judge / Free Demo</span>
                </button>

                <div className="flex items-center gap-1.5 text-[11px] text-slate-400 pt-1">
                  <Shield size={12} className="text-emerald-400" />
                  <span>Secured by Razorpay · Instant arena unlock</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={onExitToHome}
              className="text-[12.5px] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              Return to MULTI STUDIO Home
            </button>
          </div>
        </div>
      </section>
    );
  }

  const playerProfile = FIGHTER_PROFILES[hud.playerId];
  const playerHpPct = Math.max(0, Math.min(100, (hud.playerHp / Math.max(1, hud.playerMaxHp)) * 100));
  const playerTrailPct = Math.max(0, Math.min(100, (hud.playerTrailHp / Math.max(1, hud.playerMaxHp)) * 100));
  const enemyHpPct = Math.max(0, Math.min(100, (hud.enemyHp / Math.max(1, hud.enemyMaxHp)) * 100));
  const enemyTrailPct = Math.max(0, Math.min(100, (hud.enemyTrailHp / Math.max(1, hud.enemyMaxHp)) * 100));
  const inFight = hud.phase === 'playing' || hud.phase === 'round_intro' || hud.phase === 'round_end';

  return (
    <div className="fixed inset-0 z-50 bg-[#0b0809] text-white select-none overflow-hidden">
      {/* Live 3D WebGL Arena Canvas */}
      <div ref={canvasHostRef} className="w-full h-full" />

      {/* Top Exit & Status Strip (compact, non-blocking) */}
      <div className="pointer-events-none fixed top-0 left-0 right-0 z-20 p-2.5 sm:p-3 flex items-start justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={handleBackToCard}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-black/55 hover:bg-black/80 border border-white/15 text-[12px] font-semibold text-white backdrop-blur-md transition-colors cursor-pointer"
          >
            <ArrowLeft size={14} />
            <span className="hidden sm:inline">Exit</span>
          </button>
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-black/45 border border-amber-400/25 text-[10.5px] font-bold uppercase tracking-wider text-amber-300 backdrop-blur-md">
            {unlockedMode === 'pass' && passToken ? (
              <>
                <CheckCircle2 size={11} className="text-emerald-400" />
                <span>Pass Active</span>
              </>
            ) : (
              <span>Judge Demo</span>
            )}
          </span>
        </div>

        {(inFight || hud.phase === 'paused') && (
          <button
            type="button"
            onClick={() => engineRef.current?.togglePause()}
            aria-label={hud.phase === 'paused' ? 'Resume game' : 'Pause game'}
            className="pointer-events-auto inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-black/55 hover:bg-black/80 border border-white/15 text-[12px] font-semibold text-white backdrop-blur-md transition-colors cursor-pointer"
          >
            {hud.phase === 'paused' ? <Play size={14} /> : <Pause size={14} />}
            <span className="hidden sm:inline">{hud.phase === 'paused' ? 'Resume' : 'Pause'}</span>
          </button>
        )}
      </div>

      {/* Compact Combat HUD */}
      {(inFight || hud.phase === 'paused') && (
        <div className="pointer-events-none fixed top-11 sm:top-12 left-0 right-0 z-10 px-3 sm:px-6 max-w-4xl mx-auto">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
            {/* Player Bar */}
            <div>
              <div className="flex items-baseline justify-between mb-0.5 px-0.5">
                <span className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-amber-200 truncate">
                  {playerProfile.name}
                </span>
                <div className="flex items-center gap-1">
                  {Array.from({ length: MAX_ROUNDS_TO_WIN }).map((_, i) => (
                    <span
                      key={i}
                      className={`w-2 h-2 rounded-full border ${
                        i < hud.playerRounds
                          ? 'bg-amber-400 border-amber-200 shadow-[0_0_8px_rgba(251,191,36,0.9)]'
                          : 'bg-black/50 border-white/30'
                      }`}
                    />
                  ))}
                </div>
              </div>
              <div className="relative h-3 sm:h-3.5 rounded-sm bg-black/65 border border-amber-300/35 overflow-hidden">
                <div
                  className="absolute inset-y-0 left-0 bg-rose-500/75 transition-all duration-300"
                  style={{ width: `${playerTrailPct}%` }}
                />
                <div
                  className="absolute inset-y-0 left-0 bg-gradient-to-r from-emerald-500 via-amber-400 to-amber-300 transition-all duration-100"
                  style={{ width: `${playerHpPct}%` }}
                />
              </div>
              <div className="mt-1 h-1.5 w-3/4 rounded-full bg-black/60 border border-white/15 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-sky-300 transition-all duration-100"
                  style={{ width: `${Math.min(100, hud.playerEnergy)}%` }}
                />
              </div>
            </div>

            {/* Timer */}
            <div className="flex flex-col items-center px-2.5 py-1 rounded-xl bg-black/65 border border-amber-400/35 backdrop-blur-sm min-w-[52px]">
              <span className="font-display text-lg sm:text-xl font-black tabular-nums leading-none text-white">
                {hud.timer}
              </span>
              <span className="text-[9px] font-bold uppercase tracking-widest text-amber-300/90 mt-0.5">
                B{hud.boutNumber}/{hud.totalBouts}
              </span>
            </div>

            {/* Enemy Bar */}
            <div>
              <div className="flex items-baseline justify-between mb-0.5 px-0.5">
                <div className="flex items-center gap-1">
                  {Array.from({ length: MAX_ROUNDS_TO_WIN }).map((_, i) => (
                    <span
                      key={i}
                      className={`w-2 h-2 rounded-full border ${
                        i < hud.enemyRounds
                          ? 'bg-rose-500 border-rose-200 shadow-[0_0_8px_rgba(244,63,94,0.9)]'
                          : 'bg-black/50 border-white/30'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-rose-200 truncate">
                  {hud.enemyDisplayName}
                </span>
              </div>
              <div className="relative h-3 sm:h-3.5 rounded-sm bg-black/65 border border-rose-300/35 overflow-hidden">
                <div
                  className="absolute inset-y-0 right-0 bg-amber-300/70 transition-all duration-300"
                  style={{ width: `${enemyTrailPct}%` }}
                />
                <div
                  className="absolute inset-y-0 right-0 bg-gradient-to-l from-rose-600 via-orange-500 to-amber-400 transition-all duration-100"
                  style={{ width: `${enemyHpPct}%` }}
                />
              </div>
              <div className="mt-1 h-1.5 w-3/4 ml-auto rounded-full bg-black/60 border border-white/15 overflow-hidden">
                <div
                  className="h-full ml-auto bg-gradient-to-l from-rose-400 to-amber-300 transition-all duration-100"
                  style={{ width: `${Math.min(100, hud.enemyEnergy)}%` }}
                />
              </div>
            </div>
          </div>

          {hud.playerCombo >= 2 && (
            <div className="mt-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-amber-500/20 border border-amber-300/50 text-amber-200 font-display text-xs font-black tracking-wider">
              <Zap size={12} />
              <span>{hud.playerCombo} HIT COMBO</span>
            </div>
          )}
        </div>
      )}

      {/* Center Callouts */}
      {hud.callout && (
        <div
          key={hud.callout.id}
          className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center"
        >
          <div className="text-center px-4 drop-shadow-[0_6px_28px_rgba(0,0,0,0.85)]">
            <div className="font-display text-4xl sm:text-6xl font-black tracking-[0.08em] text-amber-300 uppercase">
              {hud.callout.text}
            </div>
            {hud.callout.subtext && (
              <div className="text-sm sm:text-lg font-bold tracking-[0.22em] text-white/90 uppercase mt-1">
                {hud.callout.subtext}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Damage Popups */}
      {hud.popups.map((p) => {
        const color =
          p.tone === 'special'
            ? '#fbbf24'
            : p.tone === 'heavy'
            ? '#fb923c'
            : p.tone === 'parry'
            ? '#22d3ee'
            : p.tone === 'block'
            ? '#cbd5e1'
            : '#fef08a';
        return (
          <div
            key={p.id}
            className="pointer-events-none fixed z-10 font-display font-black text-sm sm:text-base drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]"
            style={{
              left: `${p.xPct}%`,
              top: `${p.yPct}%`,
              transform: 'translate(-50%, -50%)',
              color,
            }}
          >
            {p.label ? p.label : `-${p.amount}`}
          </div>
        );
      })}

      {/* Pre-Fight Mode & Fighter Overlay */}
      {hud.phase === 'title' && (
        <div className="fixed inset-x-0 bottom-0 z-20 p-4 sm:p-6 bg-gradient-to-t from-black/90 via-black/65 to-transparent">
          <div className="max-w-4xl mx-auto flex flex-col gap-3.5">
            <div className="text-center sm:text-left">
              <div className="font-display text-2xl sm:text-3xl font-black tracking-[0.08em] text-amber-300">
                IRON BELL
              </div>
              <div className="text-xs text-slate-300 mt-0.5">
                WASD / Arrows Move · J Light · K Heavy · L Block/Parry · I Special · Space Jump · Shift Dash
              </div>
            </div>

            {/* Fighting Style Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {FIGHT_MODE_ORDER.map((modeId) => {
                const mode = FIGHT_MODES[modeId];
                const active = selectedMode === modeId;
                return (
                  <button
                    key={modeId}
                    type="button"
                    onClick={() => handleSelectMode(modeId)}
                    className={`px-3 py-1.5 rounded-lg text-[12px] font-bold border transition-all cursor-pointer ${
                      active
                        ? 'bg-amber-400 text-[#120b02] border-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.4)]'
                        : 'bg-black/55 text-slate-200 border-white/15 hover:border-amber-300/40'
                    }`}
                  >
                    {mode.name}
                  </button>
                );
              })}
            </div>

            {/* Unlocked Fighters + Fight CTA */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {FIGHTER_ORDER.filter((id) => hud.unlockedFighters.includes(id)).map((fid) => {
                  const prof = FIGHTER_PROFILES[fid];
                  const active = hud.playerId === fid;
                  return (
                    <button
                      key={fid}
                      type="button"
                      onClick={() => engineRef.current?.selectFighter(fid)}
                      className={`shrink-0 flex items-center gap-2 px-2.5 py-1.5 rounded-xl border transition-all cursor-pointer ${
                        active
                          ? 'bg-amber-500/20 border-amber-300 text-white'
                          : 'bg-black/50 border-white/15 text-slate-300 hover:border-white/35'
                      }`}
                    >
                      {portraits[fid] ? (
                        <img
                          src={portraits[fid]}
                          alt={prof.name}
                          className="w-7 h-7 rounded-lg object-cover border border-white/20"
                        />
                      ) : (
                        <span className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-300/30 flex items-center justify-center text-xs font-bold text-amber-200">
                          {prof.name[0]}
                        </span>
                      )}
                      <span className="text-[12px] font-bold">{prof.name}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleStartFight}
                className="shrink-0 inline-flex items-center justify-center gap-2 px-8 py-3 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 hover:brightness-110 text-[#120b02] font-display text-base font-black tracking-[0.06em] shadow-[0_8px_28px_rgba(245,158,11,0.45)] cursor-pointer"
              >
                <Swords size={18} />
                <span>FIGHT</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Compact Semi-Transparent Touch Controls in Bottom Corners */}
      {hud.phase === 'playing' && (
        <div className="pointer-events-none fixed bottom-3 left-3 right-3 z-20 flex items-end justify-between">
          {/* Left Movement Pad */}
          <div className="pointer-events-auto flex items-center gap-1.5 opacity-70">
            <button
              type="button"
              onPointerDown={() => handleTouch('ArrowLeft', true)}
              onPointerUp={() => handleTouch('ArrowLeft', false)}
              onPointerCancel={() => handleTouch('ArrowLeft', false)}
              onPointerLeave={() => handleTouch('ArrowLeft', false)}
              className="w-11 h-11 rounded-full bg-black/60 border border-white/25 text-white font-bold text-base flex items-center justify-center active:bg-amber-400/50 touch-none"
              aria-label="Move Left"
            >
              ‹
            </button>
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onPointerDown={() => handleTouch('Space', true)}
                onPointerUp={() => handleTouch('Space', false)}
                onPointerCancel={() => handleTouch('Space', false)}
                onPointerLeave={() => handleTouch('Space', false)}
                className="w-11 h-9 rounded-lg bg-black/60 border border-white/25 text-[10px] font-bold text-white flex items-center justify-center active:bg-amber-400/50 touch-none"
                aria-label="Jump"
              >
                JMP
              </button>
              <button
                type="button"
                onPointerDown={() => handleTouch('ShiftLeft', true)}
                onPointerUp={() => handleTouch('ShiftLeft', false)}
                onPointerCancel={() => handleTouch('ShiftLeft', false)}
                onPointerLeave={() => handleTouch('ShiftLeft', false)}
                className="w-11 h-9 rounded-lg bg-black/60 border border-white/25 text-[10px] font-bold text-white flex items-center justify-center active:bg-amber-400/50 touch-none"
                aria-label="Dash"
              >
                DSH
              </button>
            </div>
            <button
              type="button"
              onPointerDown={() => handleTouch('ArrowRight', true)}
              onPointerUp={() => handleTouch('ArrowRight', false)}
              onPointerCancel={() => handleTouch('ArrowRight', false)}
              onPointerLeave={() => handleTouch('ArrowRight', false)}
              className="w-11 h-11 rounded-full bg-black/60 border border-white/25 text-white font-bold text-base flex items-center justify-center active:bg-amber-400/50 touch-none"
              aria-label="Move Right"
            >
              ›
            </button>
          </div>

          {/* Right Action Buttons */}
          <div className="pointer-events-auto grid grid-cols-2 gap-1.5 opacity-70">
            <button
              type="button"
              onPointerDown={() => handleTouch('KeyJ', true)}
              onPointerUp={() => handleTouch('KeyJ', false)}
              onPointerCancel={() => handleTouch('KeyJ', false)}
              onPointerLeave={() => handleTouch('KeyJ', false)}
              className="w-11 h-11 rounded-full bg-amber-500/45 border border-amber-300/60 text-[10px] font-black text-white flex items-center justify-center active:bg-amber-400/80 touch-none"
              aria-label="Light Attack"
            >
              LGT
            </button>
            <button
              type="button"
              onPointerDown={() => handleTouch('KeyK', true)}
              onPointerUp={() => handleTouch('KeyK', false)}
              onPointerCancel={() => handleTouch('KeyK', false)}
              onPointerLeave={() => handleTouch('KeyK', false)}
              className="w-11 h-11 rounded-full bg-orange-500/45 border border-orange-300/60 text-[10px] font-black text-white flex items-center justify-center active:bg-orange-400/80 touch-none"
              aria-label="Heavy Attack"
            >
              HVY
            </button>
            <button
              type="button"
              onPointerDown={() => handleTouch('KeyL', true)}
              onPointerUp={() => handleTouch('KeyL', false)}
              onPointerCancel={() => handleTouch('KeyL', false)}
              onPointerLeave={() => handleTouch('KeyL', false)}
              className="w-11 h-11 rounded-full bg-slate-500/45 border border-white/40 text-[10px] font-black text-white flex items-center justify-center active:bg-slate-400/80 touch-none"
              aria-label="Block or Parry"
            >
              BLK
            </button>
            <button
              type="button"
              onPointerDown={() => handleTouch('KeyI', true)}
              onPointerUp={() => handleTouch('KeyI', false)}
              onPointerCancel={() => handleTouch('KeyI', false)}
              onPointerLeave={() => handleTouch('KeyI', false)}
              className="w-11 h-11 rounded-full bg-cyan-500/45 border border-cyan-300/60 text-[10px] font-black text-white flex items-center justify-center active:bg-cyan-400/80 touch-none"
              aria-label="Special Move"
            >
              SPL
            </button>
          </div>
        </div>
      )}

      {/* Pause Overlay */}
      {hud.phase === 'paused' && (
        <div className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xs rounded-2xl border border-amber-400/30 bg-[#120d0b]/95 p-6 text-center space-y-3 shadow-2xl">
            <h2 className="font-display text-2xl font-black tracking-[0.08em] text-amber-300">PAUSED</h2>
            <button
              type="button"
              onClick={() => engineRef.current?.togglePause()}
              className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#120b02] font-bold text-sm cursor-pointer"
            >
              Resume Fight
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.rematchBout()}
              className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-sm cursor-pointer"
            >
              Restart Bout
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.returnToTitle()}
              className="w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 font-semibold text-sm cursor-pointer"
            >
              Mode Select
            </button>
          </div>
        </div>
      )}

      {/* Match / Tournament Result Overlay */}
      {(hud.phase === 'match_victory' ||
        hud.phase === 'match_defeat' ||
        hud.phase === 'tournament_victory') && (
        <div className="fixed inset-0 z-30 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl border border-amber-400/35 bg-[#120d0b]/95 p-6 text-center shadow-2xl space-y-4">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-300/40 flex items-center justify-center">
              {hud.phase === 'match_defeat' ? (
                <RotateCcw size={26} className="text-rose-300" />
              ) : hud.phase === 'tournament_victory' ? (
                <Trophy size={28} className="text-amber-300" />
              ) : (
                <Award size={28} className="text-amber-300" />
              )}
            </div>

            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-black tracking-[0.06em] text-white">
                {hud.phase === 'tournament_victory'
                  ? 'CHAMPION!'
                  : hud.phase === 'match_victory'
                  ? 'VICTORY'
                  : 'DEFEATED'}
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                Damage: {hud.stats.damageDealt} · Max Combo: {hud.stats.maxCombo} · Parries: {hud.stats.parries}
              </p>
            </div>

            <div className="flex flex-col gap-2">
              {hud.phase === 'match_victory' && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.nextBout()}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-[#120b02] font-display font-black text-sm tracking-wide cursor-pointer"
                >
                  Next Bout
                </button>
              )}
              <button
                type="button"
                onClick={() => engineRef.current?.rematchBout()}
                className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-sm cursor-pointer"
              >
                Rematch
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.returnToTitle()}
                className="w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 font-semibold text-sm cursor-pointer"
              >
                Mode Select
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
