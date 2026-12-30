import React, { useEffect, useState } from 'react';
import { Coins, Crown, Flame, Gamepad2, Play, Swords, Trophy } from 'lucide-react';
import dragonBanner from '../../assets/images/ds_card_banner_1798557838876.jpg';
import ironBellBanner from '../../assets/images/ib_card_banner_1798557839947.jpg';
import { loadLocalDragonSave, syncDragonSaveWithCloud } from '../../games/dragonShadow/saveStore';
import { DragonShadowSave } from '../../games/dragonShadow/types';
import { DragonShadowPage } from './DragonShadowPage';
import { IronBellGamePage } from './IronBellGamePage';

interface PlayGameHubPageProps {
  onPlayingChange?: (isPlaying: boolean) => void;
  onExitToHome: () => void;
}

type SelectedGame = 'hub' | 'dragon-shadow' | 'iron-bell';

export const PlayGameHubPage: React.FC<PlayGameHubPageProps> = ({
  onPlayingChange,
  onExitToHome,
}) => {
  const [selected, setSelected] = useState<SelectedGame>('hub');
  const [dragonSave, setDragonSave] = useState<DragonShadowSave>(() => loadLocalDragonSave());

  useEffect(() => {
    if (selected !== 'hub') return;
    const local = loadLocalDragonSave();
    setDragonSave(local);
    let active = true;
    void syncDragonSaveWithCloud(local).then((merged) => {
      if (active) setDragonSave(merged);
    });
    return () => {
      active = false;
    };
  }, [selected]);

  if (selected === 'dragon-shadow') {
    return (
      <DragonShadowPage
        onBackToHub={() => {
          onPlayingChange?.(false);
          setSelected('hub');
        }}
        onPlayingChange={onPlayingChange}
      />
    );
  }

  if (selected === 'iron-bell') {
    return (
      <IronBellGamePage
        onPlayingChange={onPlayingChange}
        onExitToHome={() => {
          onPlayingChange?.(false);
          setSelected('hub');
        }}
      />
    );
  }

  return (
    <div className="min-h-[calc(100vh-112px)] w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="max-w-[1280px] mx-auto space-y-8">
        {/* Game Arena Header */}
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-white/[0.12]">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-[12px] font-semibold tracking-wider uppercase text-amber-300">
              <Gamepad2 size={15} />
              <span>MULTI STUDIO Arcade Arena</span>
            </div>
            <h1
              className="font-display font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.08]"
              style={{ fontSize: 'clamp(2rem, 3.8vw, 3.1rem)' }}
            >
              Choose Your Battle
            </h1>
            <p className="text-[15px] text-slate-600 dark:text-slate-300">
              Enter either arena below. All Dragon Shadow levels and coins remain permanently saved
              to your browser and account.
            </p>
          </div>

          <button
            type="button"
            onClick={onExitToHome}
            className="self-start md:self-auto px-4 py-2 rounded-xl border border-slate-300/80 dark:border-white/15 bg-white/80 dark:bg-white/[0.05] text-[13px] font-semibold text-slate-800 dark:text-white hover:border-cyan-400/55 cursor-pointer"
          >
            Back to Home
          </button>
        </section>

        {/* TWO LARGE PROMINENT SELECTION CARDS */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
          {/* Card 1: Dragon Shadow: Himalayan Treasure */}
          <article
            onClick={() => setSelected('dragon-shadow')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setSelected('dragon-shadow');
              }
            }}
            className="group relative rounded-3xl overflow-hidden border border-amber-400/45 bg-[#0c0805] shadow-[0_26px_72px_rgba(0,0,0,0.65)] hover:border-amber-300 hover:-translate-y-1 transition-all duration-300 cursor-pointer flex flex-col min-h-[430px]"
          >
            <div className="relative h-60 sm:h-64 overflow-hidden">
              <img
                src={dragonBanner}
                alt="Dragon Shadow: Himalayan Treasure"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0c0805] via-[#0c0805]/30 to-transparent" />
              <div className="absolute top-4 left-4">
                <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-black tracking-wider uppercase bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-400 text-[#0b0602] shadow-lg">
                  100 Extreme Levels • Haunted 3D Runner
                </span>
              </div>
            </div>

            <div className="flex-1 p-6 sm:p-7 flex flex-col justify-between gap-5">
              <div className="space-y-2.5">
                <h2 className="font-display text-[26px] sm:text-[28px] font-extrabold text-white leading-tight">
                  Dragon Shadow: Himalayan Treasure
                </h2>
                <p className="text-[14px] text-amber-50/80 leading-relaxed">
                  Pure swipe-controlled haunted temple runner across 100 extreme levels. Outrun the
                  stone dragon through pitch-black fog, glowing ghost wisps, flickering lanterns,
                  multi-directional fireballs, and collapsing bridges.
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-4 text-[13px] font-bold tabular-nums">
                  <span className="inline-flex items-center gap-1.5 text-white">
                    <Crown size={15} className="text-amber-300" />
                    Level {dragonSave.unlockedLevel}/100
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-cyan-200">
                    <Trophy size={15} />
                    Best {dragonSave.highScore.toLocaleString()}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-amber-300">
                    <Coins size={15} />
                    {dragonSave.goldCoins.toLocaleString()} Gold Yuan
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-orange-400">
                    <Flame size={15} />
                    {dragonSave.cursedCoins.toLocaleString()} Cursed
                  </span>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelected('dragon-shadow');
                  }}
                  className="ms-btn-titanium w-full py-3.5 rounded-2xl text-[15px] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play size={18} />
                  <span>Play Dragon Shadow</span>
                </button>
              </div>
            </div>
          </article>

          {/* Card 2: Iron Bell */}
          <article
            onClick={() => setSelected('iron-bell')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setSelected('iron-bell');
              }
            }}
            className="group relative rounded-3xl overflow-hidden border border-cyan-400/40 bg-[#060a14] shadow-[0_26px_72px_rgba(0,0,0,0.65)] hover:border-cyan-300 hover:-translate-y-1 transition-all duration-300 cursor-pointer flex flex-col min-h-[430px]"
          >
            <div className="relative h-60 sm:h-64 overflow-hidden">
              <img
                src={ironBellBanner}
                alt="Iron Bell Fighting Arena"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#060a14] via-[#060a14]/30 to-transparent" />
              <div className="absolute top-4 left-4">
                <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-black tracking-wider uppercase bg-gradient-to-r from-cyan-300 to-indigo-400 text-[#050914] shadow-lg">
                  Classic Studio Challenge
                </span>
              </div>
            </div>

            <div className="flex-1 p-6 sm:p-7 flex flex-col justify-between gap-5">
              <div className="space-y-2.5">
                <h2 className="font-display text-[26px] sm:text-[28px] font-extrabold text-white leading-tight">
                  Iron Bell
                </h2>
                <p className="text-[14px] text-cyan-50/80 leading-relaxed">
                  Step into the classic rain-slick combat tournament. Master combos across multiple
                  fighting modes, unlock legendary fighters, and ring the Iron Bell in victory.
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-4 text-[13px] font-bold text-cyan-200/90">
                  <span className="inline-flex items-center gap-1.5">
                    <Swords size={15} />
                    Tournament Combat Arena
                  </span>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelected('iron-bell');
                  }}
                  className="ms-btn-nebula w-full py-3.5 rounded-2xl text-[15px] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play size={18} />
                  <span>Play Iron Bell</span>
                </button>
              </div>
            </div>
          </article>
        </section>
      </div>
    </div>
  );
};
