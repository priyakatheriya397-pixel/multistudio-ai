import React, { useEffect, useState } from 'react';
import { ActivePage } from './StudioNavbar';
import bgGameArena from '../../assets/images/bg_game_arena_1798031349611.jpg';
import bgAppSapphire from '../../assets/images/bg_app_sapphire_1798031350470.jpg';
import bgStudioAurora from '../../assets/images/bg_studio_aurora_1798031351981.jpg';
import bgLuxuryObsidian from '../../assets/images/bg_luxury_obsidian_1798031353284.jpg';

type BackgroundKey = 'home' | 'website' | 'app' | 'presentation' | 'game' | 'luxury';

function resolveBackgroundKey(page: ActivePage): BackgroundKey {
  switch (page) {
    case 'home':
    case 'create-hub':
    case 'draw-to-game':
    case 'farming':
    case 'sports':
    case 'quiz':
    case 'time-machine':
      return 'home';
    case 'website':
      return 'website';
    case 'app':
      return 'app';
    case 'presentation':
      return 'presentation';
    case 'game':
    case 'play-game':
      return 'game';
    case 'creator':
    case 'about':
    case 'contact':
      return 'luxury';
  }
}

interface PageAmbientBackgroundProps {
  activePage: ActivePage;
}

/**
 * Ultra-realistic, page-specific interactive volumetric background engine
 * with smooth cursor/touch-tracking spotlight glow and frosted obsidian depth.
 */
export const PageAmbientBackground: React.FC<PageAmbientBackgroundProps> = ({ activePage }) => {
  const activeKey = resolveBackgroundKey(activePage);
  const [pointer, setPointer] = useState({ x: 50, y: 38 });

  useEffect(() => {
    const updateFromClient = (clientX: number, clientY: number) => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      setPointer({
        x: Math.max(0, Math.min(100, (clientX / w) * 100)),
        y: Math.max(0, Math.min(100, (clientY / h) * 100)),
      });
    };

    const onPointerMove = (e: PointerEvent) => {
      updateFromClient(e.clientX, e.clientY);
    };
    const onTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) updateFromClient(t.clientX, t.clientY);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, []);

  const spotlightColor =
    activeKey === 'website'
      ? 'rgba(34, 211, 238, 0.2)'
      : activeKey === 'app'
      ? 'rgba(139, 92, 246, 0.22)'
      : activeKey === 'presentation'
      ? 'rgba(250, 204, 21, 0.18)'
      : activeKey === 'game'
      ? 'rgba(16, 185, 129, 0.18)'
      : 'rgba(34, 211, 238, 0.16)';

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
    >
      {/* 1. MAIN / GET STARTED VIEW: Deep obsidian 3D perspective grid + floating volumetric orbs */}
      <div
        className={`absolute inset-0 transition-opacity duration-700 ease-out ${
          activeKey === 'home' ? 'opacity-100' : 'opacity-0'
        } bg-[#f4f7fb] dark:bg-[#05070e]`}
      >
        <div className="hidden dark:block absolute inset-0 bg-[radial-gradient(circle_at_50%_18%,rgba(30,41,82,0.52),#05070e_72%)]" />
        {/* 3D Perspective Grid Floor */}
        <div className="hidden dark:block absolute inset-x-[-20%] bottom-[-12%] h-[68vh] ms-perspective-grid opacity-55" />
        {/* Floating Volumetric Orbs */}
        <div className="hidden dark:block absolute top-[14%] left-[12%] w-[340px] h-[340px] rounded-full bg-cyan-500/18 blur-[110px] ms-orb-float" />
        <div
          className="hidden dark:block absolute bottom-[18%] right-[10%] w-[380px] h-[380px] rounded-full bg-violet-600/20 blur-[120px] ms-orb-float"
          style={{ animationDelay: '-4s' }}
        />
        <div
          className="hidden dark:block absolute top-[45%] left-[52%] w-[260px] h-[260px] rounded-full bg-emerald-500/14 blur-[95px] ms-orb-float"
          style={{ animationDelay: '-7s' }}
        />
      </div>

      {/* 2. CREATE WEBSITE VIEW: Dark glass studio + 3D wireframe blueprints + cyan-indigo light rays */}
      <div
        className={`absolute inset-0 transition-opacity duration-700 ease-out ${
          activeKey === 'website' ? 'opacity-100' : 'opacity-0'
        } bg-[#040812]`}
      >
        <img
          src={bgAppSapphire}
          alt=""
          loading="eager"
          decoding="async"
          className="w-full h-full object-cover object-center opacity-42 scale-[1.04]"
        />
        {/* 3D Blueprint Wireframe Grid */}
        <div
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              'linear-gradient(rgba(34,211,238,0.16) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.14) 1px, transparent 1px), linear-gradient(rgba(34,211,238,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,0.06) 1px, transparent 1px)',
            backgroundSize: '96px 96px, 96px 96px, 24px 24px, 24px 24px',
          }}
        />
        {/* Diagonal Cyan-Indigo Volumetric Light Rays */}
        <div className="absolute -top-[20%] left-[8%] w-[36vw] h-[140vh] bg-gradient-to-b from-cyan-400/22 via-indigo-500/10 to-transparent blur-[70px] ms-light-ray" />
        <div
          className="absolute -top-[24%] right-[6%] w-[28vw] h-[130vh] bg-gradient-to-b from-indigo-400/20 via-cyan-500/8 to-transparent blur-[80px] ms-light-ray"
          style={{ animationDelay: '-4.5s' }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#040814]/55 via-[#050a18]/50 to-[#040711]/78" />
      </div>

      {/* 3. CREATE APP VIEW: Neural-mesh with glowing violet/blue energy nodes + floating glass mobile frames */}
      <div
        className={`absolute inset-0 transition-opacity duration-700 ease-out ${
          activeKey === 'app' ? 'opacity-100' : 'opacity-0'
        } bg-[#060612]`}
      >
        <img
          src={bgAppSapphire}
          alt=""
          loading="eager"
          decoding="async"
          className="w-full h-full object-cover object-center opacity-35 hue-rotate-15 scale-[1.05]"
        />
        {/* Neural Mesh SVG Lines & Glowing Energy Nodes */}
        <svg className="absolute inset-0 w-full h-full opacity-55" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
          <g stroke="rgba(139,92,246,0.28)" strokeWidth="1.2" fill="none">
            <line x1="160" y1="180" x2="460" y2="290" />
            <line x1="460" y1="290" x2="780" y2="160" />
            <line x1="780" y1="160" x2="1120" y2="300" />
            <line x1="1120" y1="300" x2="1320" y2="180" />
            <line x1="220" y1="560" x2="520" y2="660" />
            <line x1="520" y1="660" x2="900" y2="540" />
            <line x1="900" y1="540" x2="1240" y2="680" />
            <line x1="460" y1="290" x2="520" y2="660" />
            <line x1="780" y1="160" x2="900" y2="540" />
            <line x1="1120" y1="300" x2="1240" y2="680" />
          </g>
          {[
            [160, 180, '#22d3ee'],
            [460, 290, '#a78bfa'],
            [780, 160, '#38bdf8'],
            [1120, 300, '#c084fc'],
            [1320, 180, '#22d3ee'],
            [220, 560, '#818cf8'],
            [520, 660, '#22d3ee'],
            [900, 540, '#a78bfa'],
            [1240, 680, '#38bdf8'],
          ].map(([cx, cy, color], idx) => (
            <circle
              key={idx}
              cx={cx as number}
              cy={cy as number}
              r="6"
              fill={color as string}
              className="ms-node-pulse"
              style={{ animationDelay: `${idx * -0.5}s` }}
            />
          ))}
        </svg>
        {/* Floating Glass Mobile-Frame Depth Silhouettes */}
        <div className="absolute top-[18%] left-[5%] w-36 h-72 rounded-[28px] border border-violet-400/28 bg-white/[0.03] backdrop-blur-md shadow-[0_24px_60px_rgba(99,102,241,0.2)] ms-phone-drift" />
        <div
          className="absolute bottom-[14%] right-[6%] w-40 h-80 rounded-[30px] border border-cyan-400/25 bg-white/[0.025] backdrop-blur-md shadow-[0_24px_60px_rgba(34,211,238,0.18)] ms-phone-drift"
          style={{ animationDelay: '-4s' }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_22%_28%,rgba(139,92,246,0.22),transparent_48%),radial-gradient(circle_at_80%_72%,rgba(56,189,248,0.18),transparent_50%)]" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#050611]/52 via-[#07071a]/46 to-[#04050e]/74" />
      </div>

      {/* 4. CREATE PRESENTATION VIEW: Cinematic auditorium spotlight + golden-violet silk aurora waves */}
      <div
        className={`absolute inset-0 transition-opacity duration-700 ease-out ${
          activeKey === 'presentation' ? 'opacity-100' : 'opacity-0'
        } bg-[#090612]`}
      >
        <img
          src={bgStudioAurora}
          alt=""
          loading="eager"
          decoding="async"
          className="w-full h-full object-cover object-center opacity-50 scale-[1.04]"
        />
        {/* Stage Overhead Auditorium Spotlight Cone */}
        <div className="absolute -top-[18%] left-1/2 -translate-x-1/2 w-[78vw] h-[75vh] bg-[radial-gradient(ellipse_at_top,rgba(250,204,21,0.28),rgba(168,85,247,0.14)_45%,transparent_72%)] blur-[32px]" />
        {/* Smooth Golden-Violet Silk Aurora Ribbons */}
        <div className="absolute top-[22%] -left-[12%] w-[124vw] h-[42vh] bg-[radial-gradient(ellipse_at_30%_50%,rgba(234,179,8,0.22),transparent_60%),radial-gradient(ellipse_at_72%_48%,rgba(168,85,247,0.28),transparent_58%)] blur-[68px] ms-silk-aurora" />
        <div
          className="absolute bottom-[8%] -left-[8%] w-[116vw] h-[36vh] bg-[radial-gradient(ellipse_at_45%_50%,rgba(236,72,153,0.18),transparent_58%),radial-gradient(ellipse_at_78%_50%,rgba(250,204,21,0.16),transparent_60%)] blur-[74px] ms-silk-aurora"
          style={{ animationDelay: '-6s' }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#090612]/48 via-[#0a0714]/56 to-[#05040b]/82" />
      </div>

      {/* 5. GAME ARENA */}
      <div
        className={`absolute inset-0 transition-opacity duration-700 ease-out ${
          activeKey === 'game' ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <img
          src={bgGameArena}
          alt=""
          loading="eager"
          decoding="async"
          className="w-full h-full object-cover object-center scale-[1.03]"
        />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_75%,rgba(16,185,129,0.18),transparent_50%),radial-gradient(circle_at_84%_25%,rgba(245,158,11,0.16),transparent_48%)]" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#04070e]/56 via-[#060911]/62 to-[#04070e]/82" />
      </div>

      {/* 6. LUXURY OBSIDIAN (About / Contact) */}
      <div
        className={`absolute inset-0 transition-opacity duration-700 ease-out ${
          activeKey === 'luxury' ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <img
          src={bgLuxuryObsidian}
          alt=""
          loading="eager"
          decoding="async"
          className="w-full h-full object-cover object-center scale-[1.03]"
        />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_25%,rgba(250,204,21,0.15),transparent_52%),radial-gradient(circle_at_20%_80%,rgba(148,163,184,0.1),transparent_45%)]" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#f4f7fb]/82 via-[#f4f7fb]/74 to-[#f4f7fb]/86 dark:from-[#04070e]/58 dark:via-[#060911]/64 dark:to-[#04070e]/82" />
      </div>

      {/* Interactive Cursor / Touch Volumetric Spotlight Glow */}
      <div
        className="hidden dark:block absolute inset-0 transition-opacity duration-500"
        style={{
          background: `radial-gradient(540px circle at ${pointer.x}% ${pointer.y}%, ${spotlightColor}, transparent 68%)`,
        }}
      />
    </div>
  );
};
