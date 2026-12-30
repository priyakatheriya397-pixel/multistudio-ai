import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Coins,
  Crown,
  Flame,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  UserCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import bannerImg from '../../assets/images/ds_card_banner_1798557838876.jpg';
import { dragonAudio } from '../../games/dragonShadow/audio';
import {
  loadLocalDragonSave,
  recordAttemptCoins,
  recordLevelCompletion,
  selectDragonCharacter,
  syncDragonSaveWithCloud,
} from '../../games/dragonShadow/saveStore';
import {
  DifficultyTier,
  DRAGON_CHARACTER_ORDER,
  DRAGON_CHARACTERS,
  DragonCharacterId,
  DragonHudSnapshot,
  DragonShadowSave,
  getLevelTier,
  getTierColorClasses,
} from '../../games/dragonShadow/types';
import { DragonShadow3DEngine } from '../../games/dragonShadow3d/engine';

interface DragonShadowPageProps {
  onBackToHub: () => void;
  onPlayingChange?: (isPlaying: boolean) => void;
}

const TIER_FILTERS: Array<'All' | DifficultyTier> = [
  'All',
  'Hard',
  'Nightmare',
  'Impossible',
  'God-Mode',
];

export const DragonShadowPage: React.FC<DragonShadowPageProps> = ({
  onBackToHub,
  onPlayingChange,
}) => {
  const [save, setSave] = useState<DragonShadowSave>(() => loadLocalDragonSave());
  const [mode, setMode] = useState<'lobby' | 'game'>('lobby');
  const [charModalOpen, setCharModalOpen] = useState(false);
  const [tierFilter, setTierFilter] = useState<'All' | DifficultyTier>('All');
  const [audioMuted, setAudioMuted] = useState(false);
  const [stumbleFlash, setStumbleFlash] = useState(false);
  const [hud, setHud] = useState<DragonHudSnapshot>({
    phase: 'lobby',
    level: save.unlockedLevel,
    tier: getLevelTier(save.unlockedLevel),
    weather: 'mist',
    realm: 'golden',
    progress: 0,
    runGoldCoins: 0,
    runCursedCoins: 0,
    targetGoldCoins: 10,
    shieldReady: false,
    shiftCooldownRatio: 0,
    slowMoActive: false,
    characterId: save.selectedCharacter,
    deathReason: '',
    nearMissCount: 0,
  });

  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<DragonShadow3DEngine | null>(null);
  const saveRef = useRef<DragonShadowSave>(save);
  const stumbleTimerRef = useRef<number | null>(null);

  useEffect(() => {
    saveRef.current = save;
  }, [save]);

  // Sync permanent save with Firebase profile when signed in (never resets local progress)
  useEffect(() => {
    let active = true;
    void syncDragonSaveWithCloud(saveRef.current).then((merged) => {
      if (active) setSave(merged);
    });
    return () => {
      active = false;
    };
  }, []);

  // Start dark horror ambient soundtrack exclusively while inside Dragon Shadow
  useEffect(() => {
    dragonAudio.unlock();
    dragonAudio.startAmbient();
    const unlockOnGesture = () => {
      dragonAudio.unlock();
      dragonAudio.startAmbient();
    };
    window.addEventListener('pointerdown', unlockOnGesture, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockOnGesture);
      if (stumbleTimerRef.current) window.clearTimeout(stumbleTimerRef.current);
      dragonAudio.stopAmbient();
      onPlayingChange?.(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    onPlayingChange?.(mode === 'game');
  }, [mode, onPlayingChange]);

  // Mount & manage the true 3D Three.js Temple Run 2-style chase engine in gameplay mode
  useEffect(() => {
    if (mode !== 'game' || !mountRef.current) return;

    const engine = new DragonShadow3DEngine(mountRef.current, {
      onHudUpdate: (nextHud) => setHud(nextHud),
      onLevelWin: (level, gold, cursed) => {
        setSave((prev) => recordLevelCompletion(prev, level, gold, cursed));
      },
      onLevelFail: (_level, gold, cursed) => {
        setSave((prev) => recordAttemptCoins(prev, gold, cursed));
      },
      onDragonStumble: () => {
        setStumbleFlash(true);
        if (stumbleTimerRef.current) window.clearTimeout(stumbleTimerRef.current);
        stumbleTimerRef.current = window.setTimeout(() => setStumbleFlash(false), 620);
      },
    });
    engineRef.current = engine;
    engine.startLoop();
    engine.startLevel(hud.level, saveRef.current.selectedCharacter);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        engine.triggerLaneShift(-1);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        engine.triggerLaneShift(1);
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
        e.preventDefault();
        engine.triggerJump();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        engine.triggerSlide();
      } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE') {
        e.preventDefault();
        engine.triggerShadowShift();
      } else if (e.code === 'Escape' || e.code === 'KeyP') {
        engine.togglePause();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const handleToggleMute = () => {
    const next = !audioMuted;
    setAudioMuted(next);
    dragonAudio.setMuted(next);
  };

  const handlePickCharacter = (charId: DragonCharacterId) => {
    const next = selectDragonCharacter(save, charId);
    setSave(next);
    engineRef.current?.setCharacter(charId);
    setCharModalOpen(false);
  };

  const handleStartLevel = (levelNumber: number) => {
    if (levelNumber > save.unlockedLevel) return;
    dragonAudio.unlock();
    dragonAudio.startAmbient();
    setStumbleFlash(false);
    setHud((prev) => ({
      ...prev,
      level: levelNumber,
      tier: getLevelTier(levelNumber),
      progress: 0,
      runGoldCoins: 0,
      runCursedCoins: 0,
      deathReason: '',
    }));
    if (mode === 'game' && engineRef.current) {
      engineRef.current.startLevel(levelNumber, save.selectedCharacter);
    } else {
      setMode('game');
    }
  };

  const activeChar = DRAGON_CHARACTERS[save.selectedCharacter];
  const filteredLevels = useMemo(() => {
    const all = Array.from({ length: 100 }, (_, i) => i + 1);
    if (tierFilter === 'All') return all;
    return all.filter((lv) => getLevelTier(lv) === tierFilter);
  }, [tierFilter]);

  if (mode === 'game') {
    return (
      <div className="fixed inset-0 z-[90] bg-[#05070D] select-none overflow-hidden touch-none">
        {/* Isolated 3D WebGL Canvas Mount Container (zero backdrop-blur over WebGL!) */}
        <div ref={mountRef} className="w-full h-full" />

        {/* Fiery Crimson Dragon-Lunge Vignette Flash on Stumble */}
        {stumbleFlash && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-10 border-[10px] border-red-600/75 bg-red-900/22"
          />
        )}

        {/* Dragon Close Danger Edge Glow */}
        {hud.slowMoActive && hud.phase === 'playing' && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 bottom-0 h-28 z-10 bg-gradient-to-t from-red-950/60 to-transparent"
          />
        )}

        {/* Minimal Solid-RGBA Top Gameplay HUD (zero backdrop-filter over WebGL) */}
        <div className="pointer-events-none fixed top-0 inset-x-0 z-20 px-3 sm:px-5 pt-3 flex items-start justify-between gap-2">
          <div className="pointer-events-auto flex items-center gap-2 rounded-2xl bg-[rgba(7,9,16,0.86)] border border-amber-400/40 px-3 py-2 text-white">
            <button
              type="button"
              onClick={() => setMode('lobby')}
              aria-label="Back to level select"
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <ArrowLeft size={15} />
            </button>
            <div className="leading-tight">
              <div className="flex items-center gap-2">
                <span className="font-display font-bold text-[14px] tabular-nums">
                  LV {hud.level}
                </span>
                <span className={`text-[10.5px] font-bold px-1.5 py-[1px] rounded border ${getTierColorClasses(hud.tier)}`}>
                  {hud.tier}
                </span>
              </div>
              <div className="text-[10.5px] text-amber-200/90 font-medium">
                {hud.realm === 'shadow' ? 'Dark Shadow Realm' : '3D Temple Chase'}
              </div>
            </div>
          </div>

          {/* Progress Track */}
          <div className="hidden sm:flex flex-col items-center flex-1 max-w-xs mt-1.5">
            <div className="w-full h-2.5 rounded-full bg-[rgba(5,7,13,0.86)] border border-white/25 overflow-hidden">
              <div
                className="h-full transition-all duration-100 bg-gradient-to-r from-amber-400 via-orange-400 to-purple-400"
                style={{ width: `${Math.round(hud.progress * 100)}%` }}
              />
            </div>
            <div className="text-[10.5px] font-mono tabular-nums text-amber-100/90 mt-1">
              {Math.round(hud.progress * 100)}% to Dragon Shrine
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl bg-[rgba(7,9,16,0.86)] border border-white/20 px-3 py-2 text-white">
            <div className="flex items-center gap-1 text-[13px] font-bold tabular-nums text-amber-300">
              <Coins size={14} />
              <span>{hud.runGoldCoins}</span>
            </div>
            <div className="h-4 w-[1px] bg-white/20 mx-0.5" />
            <div className="flex items-center gap-1 text-[13px] font-bold tabular-nums text-orange-400">
              <Flame size={14} />
              <span>{hud.runCursedCoins}</span>
            </div>
            {hud.shieldReady && (
              <Shield size={15} className="text-cyan-300 ml-1" aria-label="Energy Shield Active" />
            )}
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={audioMuted ? 'Unmute game audio' : 'Mute game audio'}
              className="ml-1 p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
            >
              {audioMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.togglePause()}
              aria-label="Pause game"
              className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
            >
              <Pause size={15} />
            </button>
          </div>
        </div>

        {/* Bottom Swipe / Keyboard Hint + Compact Touch Action Dock */}
        <div className="fixed bottom-4 inset-x-4 z-20 flex items-end justify-between gap-3 pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                engineRef.current?.triggerLaneShift(-1);
              }}
              aria-label="Move left"
              className="w-12 h-12 sm:w-13 sm:h-13 rounded-2xl bg-[rgba(7,9,16,0.8)] border border-white/25 active:scale-95 text-white flex items-center justify-center cursor-pointer"
            >
              <ArrowLeft size={20} />
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                engineRef.current?.triggerLaneShift(1);
              }}
              aria-label="Move right"
              className="w-12 h-12 sm:w-13 sm:h-13 rounded-2xl bg-[rgba(7,9,16,0.8)] border border-white/25 active:scale-95 text-white flex items-center justify-center cursor-pointer"
            >
              <ArrowRight size={20} />
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                engineRef.current?.triggerSlide();
              }}
              aria-label="Slide"
              className="w-12 h-12 sm:w-13 sm:h-13 rounded-2xl bg-[rgba(7,9,16,0.8)] border border-white/25 active:scale-95 text-white flex items-center justify-center cursor-pointer"
            >
              <ArrowDown size={20} />
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                engineRef.current?.triggerJump();
              }}
              aria-label="Jump"
              className="w-12 h-12 sm:w-13 sm:h-13 rounded-2xl bg-[rgba(180,83,9,0.5)] border border-amber-300/70 active:scale-95 text-amber-100 flex items-center justify-center cursor-pointer"
            >
              <ArrowUp size={22} />
            </button>
          </div>

          <div className="hidden lg:block text-[11px] font-mono text-white/75 bg-[rgba(5,7,13,0.78)] px-3 py-1.5 rounded-xl border border-white/12">
            Swipe or Arrows / WASD · Shift / E: Shadow Shift
          </div>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              engineRef.current?.triggerShadowShift();
            }}
            className={`pointer-events-auto px-4 sm:px-5 h-12 sm:h-13 rounded-2xl border active:scale-95 flex items-center gap-2 font-display font-extrabold text-[12px] sm:text-[13px] tracking-wide uppercase cursor-pointer transition-colors ${
              hud.realm === 'shadow'
                ? 'bg-[rgba(126,34,206,0.88)] border-purple-300 text-white'
                : 'bg-[rgba(146,64,14,0.78)] border-amber-300/80 text-amber-100'
            }`}
          >
            <Sparkles size={16} />
            <span>Shadow Shift</span>
          </button>
        </div>

        {/* Paused Overlay */}
        {hud.phase === 'paused' && (
          <div className="fixed inset-0 z-30 bg-black/75 flex items-center justify-center p-4">
            <div className="w-full max-w-sm rounded-3xl bg-[#0d0a16] border border-amber-400/40 p-6 text-center space-y-5 shadow-2xl">
              <h2 className="font-display text-[26px] font-extrabold text-white">Paused</h2>
              <p className="text-[13.5px] text-slate-300">
                Level {hud.level} · {hud.tier}
              </p>
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => engineRef.current?.togglePause()}
                  className="ms-btn-titanium w-full py-3 rounded-xl font-bold text-[14px] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play size={16} />
                  <span>Resume</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleStartLevel(hud.level)}
                  className="w-full py-3 rounded-xl font-semibold text-[14px] bg-white/10 hover:bg-white/18 border border-white/15 text-white flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RotateCcw size={15} />
                  <span>Restart Level</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('lobby')}
                  className="w-full py-2.5 rounded-xl font-medium text-[13.5px] text-slate-300 hover:text-white cursor-pointer"
                >
                  Back to Level Grid
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Defeat Overlay */}
        {hud.phase === 'gameover' && (
          <div className="fixed inset-0 z-30 bg-black/78 flex items-center justify-center p-4">
            <div className="w-full max-w-md rounded-3xl bg-[#14070d] border border-rose-500/60 p-7 text-center space-y-5 shadow-2xl">
              <div className="text-[12px] font-bold tracking-widest uppercase text-rose-300">
                Level {hud.level} Failed
              </div>
              <h2 className="font-display text-[30px] font-extrabold text-white">Caught by the Dragon</h2>
              <p className="text-[14px] text-rose-100/90">
                {hud.deathReason || 'The dragon engulfed you in flame.'}
              </p>
              <div className="flex items-center justify-center gap-6 py-2 border-y border-white/10 text-[14px] font-bold tabular-nums">
                <span className="inline-flex items-center gap-1.5 text-amber-300">
                  <Coins size={16} /> +{hud.runGoldCoins} Gold Yuan
                </span>
                <span className="inline-flex items-center gap-1.5 text-orange-400">
                  <Flame size={16} /> +{hud.runCursedCoins} Cursed
                </span>
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={() => handleStartLevel(hud.level)}
                  className="ms-btn-titanium flex-1 py-3 rounded-xl font-bold text-[14px] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RotateCcw size={16} />
                  <span>Retry Level {hud.level}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('lobby')}
                  className="px-5 py-3 rounded-xl font-semibold text-[14px] bg-white/10 hover:bg-white/18 border border-white/15 text-white cursor-pointer"
                >
                  Level Grid
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Victory Overlay */}
        {hud.phase === 'victory' && (
          <div className="fixed inset-0 z-30 bg-black/76 flex items-center justify-center p-4">
            <div className="w-full max-w-md rounded-3xl bg-[#130f05] border border-amber-300/70 p-7 text-center space-y-5 shadow-2xl">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-amber-400/20 border border-amber-300 text-amber-300 mx-auto">
                <Crown size={28} />
              </div>
              <div>
                <div className="text-[12px] font-bold tracking-widest uppercase text-amber-300">
                  Level {hud.level} Conquered
                </div>
                <h2 className="font-display text-[30px] font-extrabold text-white mt-1">
                  Shrine Claimed!
                </h2>
              </div>
              <div className="flex items-center justify-center gap-6 py-2.5 border-y border-white/10 text-[15px] font-bold tabular-nums">
                <span className="inline-flex items-center gap-1.5 text-amber-300">
                  <Coins size={17} /> +{hud.runGoldCoins} Gold Yuan
                </span>
                <span className="inline-flex items-center gap-1.5 text-orange-400">
                  <Flame size={17} /> +{hud.runCursedCoins} Cursed
                </span>
              </div>
              <p className="text-[13px] text-amber-100/85">
                Progress permanently saved · Unlocked up to Level {save.unlockedLevel} / 100
              </p>
              <div className="flex flex-col sm:flex-row gap-2.5">
                {hud.level < 100 ? (
                  <button
                    type="button"
                    onClick={() => handleStartLevel(hud.level + 1)}
                    className="ms-btn-titanium flex-1 py-3 rounded-xl font-bold text-[14.5px] flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Play size={16} />
                    <span>Next Level ({hud.level + 1})</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setMode('lobby')}
                    className="ms-btn-titanium flex-1 py-3 rounded-xl font-bold text-[14.5px] cursor-pointer"
                  >
                    Grand Master Achieved
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setMode('lobby')}
                  className="px-5 py-3 rounded-xl font-semibold text-[14px] bg-white/10 hover:bg-white/18 border border-white/15 text-white cursor-pointer"
                >
                  Level Grid
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-112px)] w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <div className="max-w-[1320px] mx-auto space-y-7">
        {/* Top Navigation Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToHub}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-white/15 bg-black/45 text-[13px] font-semibold text-white hover:border-amber-300/60 transition-colors cursor-pointer"
          >
            <ArrowLeft size={15} />
            <span>Back to Home</span>
          </button>

          <button
            type="button"
            onClick={handleToggleMute}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-white/15 bg-black/45 text-[12.5px] font-semibold text-amber-200 hover:border-amber-300/50 cursor-pointer"
          >
            {audioMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            <span>{audioMuted ? 'Sound Off' : 'Horror Audio On'}</span>
          </button>
        </div>

        {/* Cinematic Lobby Hero */}
        <section className="relative rounded-3xl overflow-hidden border border-amber-400/35 shadow-[0_28px_80px_rgba(0,0,0,0.68)] bg-[#07050a]">
          <img
            src={bannerImg}
            alt="Dragon Shadow Himalayan Temple"
            className="absolute inset-0 w-full h-full object-cover opacity-52"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#05070D]/95 via-[#05070D]/75 to-transparent" />

          <div className="relative z-10 p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <div className="text-[12px] font-bold tracking-[0.14em] uppercase text-amber-300">
                3D Temple Chase · 100 Extreme Levels
              </div>
              <h1
                className="font-display font-extrabold tracking-tight text-white leading-[1.06]"
                style={{ fontSize: 'clamp(2rem, 4vw, 3.3rem)' }}
              >
                Dragon Shadow: Himalayan Treasure
              </h1>
              <p className="text-[14.5px] sm:text-[16px] text-amber-50/85 max-w-2xl leading-relaxed">
                Sprint across lush, ghost-haunted Himalayan temple bridges surrounded by mossy cliffs
                and roaring waterfalls. One stumble awakens a massive carved-stone dragon breathing
                molten fire behind you—dodge rolling fireballs, dragon statues, 90° T-junctions, and
                burning bridges that collapse in 0.8 seconds.
              </p>

              {/* Permanent Save Telemetry Strip */}
              <div className="flex flex-wrap items-center gap-5 pt-2 text-[14px] font-bold tabular-nums">
                <div className="flex items-center gap-2 text-white">
                  <Crown size={18} className="text-amber-300" />
                  <span>Level {save.unlockedLevel} / 100</span>
                </div>
                <div className="flex items-center gap-2 text-amber-300">
                  <Coins size={18} />
                  <span>{save.goldCoins.toLocaleString()} Gold Yuan</span>
                </div>
                <div className="flex items-center gap-2 text-orange-400">
                  <Flame size={18} />
                  <span>{save.cursedCoins.toLocaleString()} Cursed Coins</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => handleStartLevel(save.unlockedLevel)}
                  className="ms-btn-titanium inline-flex items-center gap-2.5 px-7 py-3.5 rounded-2xl text-[15px] cursor-pointer"
                >
                  <Play size={18} />
                  <span>Play Level {save.unlockedLevel}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCharModalOpen(true)}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl text-[14px] font-bold bg-black/55 hover:bg-white/10 border border-white/25 text-white cursor-pointer"
                >
                  <UserCheck size={17} className="text-amber-300" />
                  <span>Change Character</span>
                </button>
              </div>
            </div>

            {/* Equipped Realistic Warrior Spotlight */}
            <div className="lg:col-span-4 flex justify-center lg:justify-end">
              <div className="w-full max-w-[270px] rounded-2xl overflow-hidden bg-black/65 border border-amber-300/40 shadow-2xl">
                <div className="relative h-56 overflow-hidden">
                  <img
                    src={activeChar.portrait}
                    alt={activeChar.name}
                    className="w-full h-full object-cover object-top"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/95 to-transparent" />
                  <div className="absolute left-3.5 bottom-2.5">
                    <div className={`text-[10.5px] font-bold uppercase tracking-wider ${activeChar.accentText}`}>
                      {activeChar.abilityTitle}
                    </div>
                    <div className="font-display text-[17px] font-extrabold text-white leading-tight">
                      {activeChar.name}
                    </div>
                  </div>
                </div>
                <div className="p-3.5 flex items-center justify-between gap-2 text-[12px] text-slate-300">
                  <span>{activeChar.role}</span>
                  <button
                    type="button"
                    onClick={() => setCharModalOpen(true)}
                    className="text-amber-300 font-bold hover:underline cursor-pointer whitespace-nowrap"
                  >
                    Switch
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 100-Level Progression Grid */}
        <section className="rounded-3xl bg-[#070a13] border border-white/12 p-5 sm:p-7 space-y-5 shadow-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
            <div>
              <h2 className="font-display text-[22px] font-bold text-white">
                100-Level Gauntlet
              </h2>
              <p className="text-[13px] text-slate-400">
                Completed {save.completedLevels.length} of 100 stages · Progress stays permanently saved
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {TIER_FILTERS.map((tf) => {
                const active = tierFilter === tf;
                return (
                  <button
                    key={tf}
                    type="button"
                    onClick={() => setTierFilter(tf)}
                    className={`px-3 py-1.5 rounded-xl text-[12px] font-bold transition-all cursor-pointer border ${
                      active
                        ? 'bg-amber-400/20 border-amber-300/70 text-amber-200'
                        : 'bg-white/[0.04] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    {tf}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-2.5">
            {filteredLevels.map((lv) => {
              const unlocked = lv <= save.unlockedLevel;
              const completed = save.completedLevels.includes(lv);
              const isCurrent = lv === save.unlockedLevel;
              const tier = getLevelTier(lv);

              return (
                <button
                  key={lv}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => handleStartLevel(lv)}
                  className={`relative rounded-xl py-3 px-2 border text-center transition-all tabular-nums ${
                    isCurrent
                      ? 'bg-gradient-to-br from-amber-500/35 to-orange-600/30 border-amber-300 text-white shadow-[0_0_20px_rgba(251,191,36,0.3)] hover:scale-105 cursor-pointer'
                      : completed
                      ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-100 hover:border-emerald-300 cursor-pointer'
                      : unlocked
                      ? 'bg-white/[0.06] border-white/20 text-white hover:border-amber-300/60 cursor-pointer'
                      : 'bg-black/45 border-white/[0.06] text-slate-600 cursor-not-allowed'
                  }`}
                >
                  <div className="font-display font-extrabold text-[15px] leading-none">{lv}</div>
                  <div className="text-[9.5px] mt-1 font-semibold opacity-80 truncate">{tier}</div>
                  {!unlocked && (
                    <Lock size={11} className="absolute top-1.5 right-1.5 text-slate-600" />
                  )}
                  {completed && (
                    <Check size={12} className="absolute top-1.5 right-1.5 text-emerald-300" />
                  )}
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Lifelike Human Character Customizer Modal */}
      {charModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Choose Dragon Shadow Warrior"
          className="fixed inset-0 z-[100] bg-black/82 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto studio-scroll rounded-3xl bg-[#0b0a13] border border-amber-300/40 p-5 sm:p-7 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
              <div>
                <h2 className="font-display text-[22px] font-extrabold text-white">
                  Choose Your Warrior
                </h2>
                <p className="text-[13px] text-slate-400">
                  Switch between 4 lifelike 3D warriors before entering any stage
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCharModalOpen(false)}
                aria-label="Close character selector"
                className="p-2 rounded-xl bg-white/8 hover:bg-white/16 text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {DRAGON_CHARACTER_ORDER.map((cid) => {
                const c = DRAGON_CHARACTERS[cid];
                const selected = save.selectedCharacter === cid;
                return (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => handlePickCharacter(cid)}
                    className={`rounded-2xl overflow-hidden border text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-amber-300 ring-2 ring-amber-300/60 bg-amber-500/10'
                        : 'border-white/15 bg-white/[0.03] hover:border-amber-300/50'
                    }`}
                  >
                    <div className="relative h-56 overflow-hidden">
                      <img
                        src={c.portrait}
                        alt={c.name}
                        className="w-full h-full object-cover object-top"
                      />
                      <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/95 to-transparent" />
                      {selected && (
                        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-lg bg-amber-400 text-[#0b0702] text-[10px] font-extrabold uppercase">
                          Equipped
                        </span>
                      )}
                    </div>
                    <div className="p-3.5 space-y-1.5">
                      <div className="font-display text-[15px] font-extrabold text-white">
                        {c.name}
                      </div>
                      <div className={`text-[11.5px] font-bold ${c.accentText}`}>
                        {c.abilityTitle}
                      </div>
                      <p className="text-[11.5px] text-slate-300 leading-snug">{c.abilityDesc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
