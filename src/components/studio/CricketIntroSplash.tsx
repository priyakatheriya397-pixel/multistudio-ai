import React, { useEffect } from 'react';
import { playCricketCrack } from '../../studio/explorerAudio';

interface CricketIntroSplashProps {
  onComplete: () => void;
}

const SPARKS = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * Math.PI * 2;
  const dist = 70 + (i % 4) * 32;
  return {
    dx: `${Math.round(Math.cos(angle) * dist)}px`,
    dy: `${Math.round(Math.sin(angle) * dist)}px`,
    color: i % 2 === 0 ? '#fde047' : i % 3 === 0 ? '#34d399' : '#f8fafc',
    size: i % 3 === 0 ? 7 : 5,
  };
});

export const CricketIntroSplash: React.FC<CricketIntroSplashProps> = ({ onComplete }) => {
  useEffect(() => {
    const impactTimer = window.setTimeout(() => {
      playCricketCrack();
    }, 710);

    const endTimer = window.setTimeout(() => {
      onComplete();
    }, 2050);

    return () => {
      window.clearTimeout(impactTimer);
      window.clearTimeout(endTimer);
    };
  }, [onComplete]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Entering Explore Sports"
      className="fixed inset-0 z-[10050] bg-[#040c09] flex flex-col items-center justify-center overflow-hidden text-white select-none"
    >
      {/* Stadium Floodlight Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_12%,rgba(250,204,21,0.22),transparent_40%),radial-gradient(circle_at_85%_12%,rgba(16,185,129,0.24),transparent_42%),radial-gradient(circle_at_50%_92%,rgba(16,185,129,0.2),transparent_50%)]"
      />

      {/* Main Animated Stage */}
      <div className="animate-ms-crack-shake relative w-[340px] sm:w-[440px] h-[280px] flex items-center justify-center">
        {/* Impact Shockwave Ring */}
        <div
          aria-hidden="true"
          className="animate-ms-impact-ring absolute left-1/2 top-[56%] w-28 h-28 rounded-full border-4 border-amber-300 shadow-[0_0_38px_rgba(250,204,21,0.85)]"
        />

        {/* Golden Spark Particles on Impact */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[56%] -translate-x-1/2 -translate-y-1/2"
        >
          {SPARKS.map((s, idx) => (
            <span
              key={idx}
              style={{
                width: `${s.size}px`,
                height: `${s.size}px`,
                backgroundColor: s.color,
                boxShadow: `0 0 12px ${s.color}`,
                transform: `translate(${s.dx}, ${s.dy})`,
                animation: 'ms-impact-ring 1.75s ease-out forwards',
                animationDelay: `${idx * 0.01}s`,
              }}
              className="absolute rounded-full"
            />
          ))}
        </div>

        {/* Swinging Willow Cricket Bat */}
        <div className="animate-ms-bat-swing relative z-20 -ml-10">
          <svg viewBox="0 0 110 210" className="w-24 h-44 drop-shadow-[0_14px_28px_rgba(0,0,0,0.65)]" aria-hidden="true">
            {/* Rubber Handle Grip */}
            <rect x="46" y="6" width="18" height="58" rx="7" fill="#0f172a" stroke="#10b981" strokeWidth="2" />
            <line x1="46" y1="20" x2="64" y2="20" stroke="#facc15" strokeWidth="3" />
            <line x1="46" y1="34" x2="64" y2="34" stroke="#facc15" strokeWidth="3" />
            <line x1="46" y1="48" x2="64" y2="48" stroke="#facc15" strokeWidth="3" />
            {/* Shoulder & Willow Blade */}
            <path
              d="M46 62 L24 88 L22 188 Q22 200 55 202 Q88 200 88 188 L86 88 L64 62 Z"
              fill="#f3d299"
              stroke="#92622a"
              strokeWidth="2.5"
            />
            {/* Wood Grain Highlight */}
            <path d="M55 66 L55 198" stroke="#b98343" strokeWidth="3" opacity="0.55" />
            <rect x="33" y="102" width="44" height="24" rx="4" fill="#10b981" opacity="0.9" />
            <text
              x="55"
              y="119"
              textAnchor="middle"
              fill="#04110b"
              fontWeight="900"
              fontSize="12"
              fontFamily="system-ui, sans-serif"
            >
              PRO
            </text>
          </svg>
        </div>

        {/* Red Leather Cricket Ball */}
        <div className="animate-ms-ball-launch absolute z-30 left-1/2 top-[54%] -ml-5 -mt-5">
          <svg viewBox="0 0 48 48" className="w-10 h-10 drop-shadow-[0_0_20px_rgba(239,68,68,0.85)]" aria-hidden="true">
            <defs>
              <radialGradient id="cricketBall" cx="35%" cy="32%" r="65%">
                <stop offset="0%" stopColor="#ff6b6b" />
                <stop offset="55%" stopColor="#b91c1c" />
                <stop offset="100%" stopColor="#580808" />
              </radialGradient>
            </defs>
            <circle cx="24" cy="24" r="20" fill="url(#cricketBall)" />
            <path
              d="M8 14 Q24 24 40 34"
              stroke="#fef3c7"
              strokeWidth="2.2"
              strokeDasharray="3 2.5"
              fill="none"
            />
            <path
              d="M11 10 Q27 20 43 30"
              stroke="#fef3c7"
              strokeWidth="1.2"
              strokeDasharray="2.5 3"
              opacity="0.7"
              fill="none"
            />
          </svg>
        </div>
      </div>

      {/* Flash Typography */}
      <div className="text-center space-y-1 mt-2">
        <div className="font-display text-4xl sm:text-5xl font-black tracking-[0.06em] bg-gradient-to-r from-emerald-300 via-amber-200 to-yellow-400 bg-clip-text text-transparent drop-shadow-[0_0_26px_rgba(250,204,21,0.45)]">
          CRACK!
        </div>
        <p className="text-[13px] font-semibold uppercase tracking-[0.22em] text-emerald-200/80">
          Entering Explore Sports Stadium...
        </p>
      </div>

      <button
        type="button"
        onClick={onComplete}
        className="mt-7 px-4 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-[12px] font-semibold text-slate-200 cursor-pointer transition-colors"
      >
        Skip Intro →
      </button>
    </div>
  );
};
