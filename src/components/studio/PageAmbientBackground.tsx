import React from 'react';
import { ActivePage } from './StudioNavbar';
import bgHomeNebula from '../../assets/images/bg_home_nebula_1798031349794.jpg';
import bgGameArena from '../../assets/images/bg_game_arena_1798031349611.jpg';
import bgAppSapphire from '../../assets/images/bg_app_sapphire_1798031350470.jpg';
import bgStudioAurora from '../../assets/images/bg_studio_aurora_1798031351981.jpg';
import bgLuxuryObsidian from '../../assets/images/bg_luxury_obsidian_1798031353284.jpg';

type BackgroundKey = 'home' | 'game' | 'app' | 'studio' | 'luxury';

const BACKGROUND_LAYERS: { key: BackgroundKey; src: string; accent: string }[] = [
  {
    key: 'home',
    src: bgHomeNebula,
    accent:
      'bg-[radial-gradient(circle_at_25%_20%,rgba(0,245,255,0.12),transparent_48%),radial-gradient(circle_at_78%_72%,rgba(250,204,21,0.1),transparent_52%)]',
  },
  {
    key: 'game',
    src: bgGameArena,
    accent:
      'bg-[radial-gradient(circle_at_18%_75%,rgba(16,185,129,0.16),transparent_50%),radial-gradient(circle_at_84%_25%,rgba(245,158,11,0.14),transparent_48%)]',
  },
  {
    key: 'app',
    src: bgAppSapphire,
    accent:
      'bg-[radial-gradient(circle_at_20%_25%,rgba(56,189,248,0.14),transparent_48%),radial-gradient(circle_at_80%_75%,rgba(99,102,241,0.16),transparent_50%)]',
  },
  {
    key: 'studio',
    src: bgStudioAurora,
    accent:
      'bg-[radial-gradient(circle_at_22%_30%,rgba(168,85,247,0.16),transparent_50%),radial-gradient(circle_at_78%_68%,rgba(236,72,153,0.13),transparent_52%),radial-gradient(circle_at_50%_10%,rgba(250,204,21,0.12),transparent_45%)]',
  },
  {
    key: 'luxury',
    src: bgLuxuryObsidian,
    accent:
      'bg-[radial-gradient(circle_at_75%_25%,rgba(250,204,21,0.13),transparent_52%),radial-gradient(circle_at_20%_80%,rgba(148,163,184,0.08),transparent_45%)]',
  },
];

function resolveBackgroundKey(page: ActivePage): BackgroundKey {
  switch (page) {
    case 'home':
    case 'create-hub':
    case 'draw-to-game':
    case 'farming':
    case 'sports':
      return 'home';
    case 'game':
    case 'play-game':
      return 'game';
    case 'website':
    case 'app':
      return 'app';
    case 'presentation':
      return 'studio';
    case 'about':
    case 'contact':
      return 'luxury';
  }
}

interface PageAmbientBackgroundProps {
  activePage: ActivePage;
}

export const PageAmbientBackground: React.FC<PageAmbientBackgroundProps> = ({ activePage }) => {
  const activeKey = resolveBackgroundKey(activePage);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
    >
      {BACKGROUND_LAYERS.map((layer) => {
        const isActive = layer.key === activeKey;
        if (layer.key === 'home') {
          return (
            <div
              key={layer.key}
              className={`absolute inset-0 transition-opacity duration-700 ease-out motion-reduce:transition-none ${
                isActive ? 'opacity-100' : 'opacity-0'
              } bg-[#f4f7fb] dark:bg-[#090a0f]`}
            >
              <div className="hidden dark:block absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(30,27,75,0.34),#090a0f_72%)]" />
            </div>
          );
        }
        return (
          <div
            key={layer.key}
            className={`absolute inset-0 transition-opacity duration-700 ease-out motion-reduce:transition-none ${
              isActive ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <img
              src={layer.src}
              alt=""
              loading="eager"
              decoding="async"
              className="w-full h-full object-cover object-center scale-[1.03]"
            />
            <div className={`absolute inset-0 ${layer.accent}`} />
          </div>
        );
      })}

      {/* Dual-mode readability overlays: clean deep-space in Dark Mode, crisp luminous veil in Light Mode */}
      {activeKey !== 'home' && (
        <div className="absolute inset-0 bg-gradient-to-b from-[#f4f7fb]/82 via-[#f4f7fb]/74 to-[#f4f7fb]/86 dark:from-[#04070e]/58 dark:via-[#060911]/64 dark:to-[#04070e]/80 backdrop-blur-[2px] transition-colors duration-300" />
      )}
    </div>
  );
};
