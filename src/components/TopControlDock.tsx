import React from 'react';
import {
  BrainCircuit,
  Compass,
  Gamepad2,
  Moon,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { JpsEmblem } from './JpsEmblem';

export type UniverseMode = 'portal' | 'game' | 'ai' | 'techfest';

interface TopControlDockProps {
  mode: UniverseMode;
  onModeChange: (mode: UniverseMode) => void;
  isNight: boolean;
  onToggleDayNight: () => void;
  muted: boolean;
  onToggleMute: () => void;
}

const MODE_TABS: { id: UniverseMode; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'portal', label: '3D Campus Portal', shortLabel: 'Portal', icon: Compass },
  { id: 'game', label: 'Virtual School Game', shortLabel: '3D Game', icon: Gamepad2 },
  { id: 'ai', label: 'AI Smart Lab', shortLabel: 'AI Lab', icon: BrainCircuit },
  { id: 'techfest', label: 'Tech Fest Hub', shortLabel: 'Tech Fest', icon: Sparkles },
];

export function TopControlDock({
  mode,
  onModeChange,
  isNight,
  onToggleDayNight,
  muted,
  onToggleMute,
}: TopControlDockProps) {
  return (
    <header className="fixed top-2.5 sm:top-3.5 inset-x-0 z-30 flex justify-center px-2.5 sm:px-5 pointer-events-none">
      <div className="pointer-events-auto jps-glass w-full max-w-[1360px] rounded-2xl px-3 sm:px-4 py-2 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2.5 sm:gap-4">
        {/* School Emblem & Title */}
        <button
          type="button"
          onClick={() => onModeChange('portal')}
          className="flex items-center gap-2.5 text-left cursor-pointer shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8] rounded-xl"
        >
          <JpsEmblem className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 transition-transform duration-200 group-hover:scale-105" />
          <div className="min-w-0 leading-tight">
            <div
              className="text-xs sm:text-sm font-bold tracking-[0.06em] text-white whitespace-nowrap"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              JPS RUDRAPUR — SMART UNIVERSE
            </div>
            <div className="hidden sm:block text-[11px] text-[#9cc6f4] whitespace-nowrap">
              Jaycees Public School · Gangapur Road
            </div>
          </div>
        </button>

        {/* 4 Instant Mode-Switcher Tabs */}
        <nav
          aria-label="Smart Universe modes"
          className="order-3 lg:order-2 w-full lg:w-auto flex items-center gap-1 p-1 rounded-xl bg-[#050e1e]/85 border border-[#2a4a78]/60 overflow-x-auto"
        >
          {MODE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onModeChange(tab.id)}
                className={`flex-1 lg:flex-none flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-xs font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f4c663] ${
                  active
                    ? 'bg-gradient-to-r from-[#1d4ed8] to-[#0284c7] text-white shadow-[0_0_20px_rgba(56,189,248,0.28)] border border-[#60a5fa]/50'
                    : 'text-[#bdd3ef] hover:text-white hover:bg-[#13294d]/75 border border-transparent'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#fde68a]' : 'text-[#60a5fa]'}`} />
                <span className="hidden xl:inline">{tab.label}</span>
                <span className="xl:hidden">{tab.shortLabel}</span>
              </button>
            );
          })}
        </nav>

        {/* Global Day / Night Campus Lighting Toggle + Mute */}
        <div className="order-2 lg:order-3 flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleDayNight}
            title={isNight ? 'Switch to Morning Assembly Daylight' : 'Switch to Evening Tech Fest Lights'}
            aria-label={isNight ? 'Switch to Morning Assembly Daylight' : 'Switch to Evening Tech Fest Lights'}
            className={`flex items-center gap-2 px-3 py-1.5 sm:py-2 rounded-xl text-xs font-semibold border transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f4c663] ${
              isNight
                ? 'bg-[#10254a] border-[#38bdf8]/60 text-[#e0f2fe] shadow-[0_0_18px_rgba(56,189,248,0.25)] hover:bg-[#163160]'
                : 'bg-[#f4c663] border-[#fde68a] text-[#091830] hover:bg-[#f8d483]'
            }`}
          >
            {isNight ? (
              <>
                <Moon className="w-3.5 h-3.5 text-[#38bdf8]" />
                <span className="hidden sm:inline">Tech Fest Night</span>
                <span className="sm:hidden">Night</span>
              </>
            ) : (
              <>
                <Sun className="w-3.5 h-3.5 text-[#0f172a]" />
                <span className="hidden sm:inline">Morning Daylight</span>
                <span className="sm:hidden">Day</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#0e2242]/90 border border-[#32578a]/70 text-[#dbeafe] hover:bg-[#173566] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
