import React from 'react';
import { Code2, Gamepad2, GraduationCap, Sparkles } from 'lucide-react';

interface AboutCreatorCardProps {
  compact?: boolean;
}

export const AboutCreatorCard: React.FC<AboutCreatorCardProps> = ({ compact = false }) => {
  return (
    <article className="relative overflow-hidden rounded-3xl border border-amber-300/35 bg-white/85 dark:bg-[#070c18]/88 backdrop-blur-2xl shadow-[0_28px_80px_rgba(15,23,42,0.14)] dark:shadow-[0_32px_90px_rgba(0,0,0,0.72),0_0_50px_rgba(34,211,238,0.12)]">
      {/* Subtle Ambient Gold-and-Cyan Glassmorphism Halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-amber-400/18 blur-[90px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-cyan-400/18 blur-[96px]"
      />

      <div
        className={`relative z-10 grid grid-cols-1 ${
          compact ? 'md:grid-cols-12 p-6 sm:p-8 gap-7' : 'lg:grid-cols-12 p-7 sm:p-10 lg:p-12 gap-9 lg:gap-12'
        } items-center`}
      >
        {/* Glowing Gold-and-Cyan Framed Creator Portrait */}
        <div className={`${compact ? 'md:col-span-4' : 'lg:col-span-4'} flex justify-center`}>
          <div className="relative p-[4px] rounded-full bg-gradient-to-tr from-amber-300 via-yellow-200 to-cyan-300 shadow-[0_0_42px_rgba(251,191,36,0.38),0_0_64px_rgba(34,211,238,0.28)]">
            <div className="p-[4px] rounded-full bg-[#060a14]">
              <img
                src="/creator.jpg"
                alt="Creator & Developer of MULTI STUDIO"
                loading="eager"
                decoding="async"
                className={`${
                  compact ? 'w-44 h-44 sm:w-48 sm:h-48' : 'w-52 h-52 sm:w-64 sm:h-64'
                } rounded-full object-cover object-[50%_20%] bg-[#0c1220]`}
              />
            </div>
          </div>
        </div>

        {/* Creator Identity, Title Badge & Vision Bio */}
        <div className={`${compact ? 'md:col-span-8' : 'lg:col-span-8'} space-y-4 text-center md:text-left`}>
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-amber-300/55 bg-gradient-to-r from-amber-400/18 via-yellow-300/12 to-cyan-400/18 text-[11.5px] sm:text-[12px] font-display font-bold tracking-[0.03em] text-amber-700 dark:text-amber-200 shadow-[0_0_20px_rgba(251,191,36,0.16)]">
              <Sparkles size={13} className="text-amber-500 dark:text-cyan-300 shrink-0" />
              <span>Founder &amp; Lead Web Developer • MULTI STUDIO</span>
            </span>
          </div>

          <div className="space-y-1.5">
            <h2
              className="font-display font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.08]"
              style={{ fontSize: compact ? 'clamp(1.75rem, 3vw, 2.3rem)' : 'clamp(2.1rem, 4vw, 3.1rem)' }}
            >
              Prateek
            </h2>
            <p className="text-[13.5px] font-semibold tracking-wide bg-gradient-to-r from-cyan-600 to-amber-600 dark:from-cyan-300 dark:to-amber-200 bg-clip-text text-transparent">
              About the Creator · Young Innovator &amp; Builder
            </p>
          </div>

          <p className="text-[15px] sm:text-[16px] leading-[1.72] text-slate-700 dark:text-slate-200/90 max-w-2xl mx-auto md:mx-0">
            I created <strong className="text-slate-900 dark:text-white font-semibold">MULTI STUDIO</strong> with a bold vision: to make cutting-edge technology creative, joyful, and accessible to everyone—no complex setup or heavy coding required. From no-code AI website, app, and presentation builders to real-time 3D games and an interactive learning arena, every studio inside this platform is crafted to help students and creators turn imagination into reality.
          </p>

          <div className="pt-4 border-t border-slate-200/80 dark:border-white/[0.12] grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-left">
            <div className="flex items-start gap-3 rounded-2xl p-3 bg-slate-100/80 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/[0.08]">
              <span className="mt-0.5 w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-400/35 text-cyan-600 dark:text-cyan-300 flex items-center justify-center shrink-0">
                <Code2 size={16} />
              </span>
              <div>
                <div className="font-display text-[13px] font-bold text-slate-900 dark:text-white">
                  No-Code AI Tools
                </div>
                <div className="text-[11.5px] text-slate-600 dark:text-slate-400 leading-snug">
                  Websites, apps, slides &amp; Space Bot
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl p-3 bg-slate-100/80 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/[0.08]">
              <span className="mt-0.5 w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
                <Gamepad2 size={16} />
              </span>
              <div>
                <div className="font-display text-[13px] font-bold text-slate-900 dark:text-white">
                  3D Games Arena
                </div>
                <div className="text-[11.5px] text-slate-600 dark:text-slate-400 leading-snug">
                  Dragon Shadow &amp; Iron Bell
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl p-3 bg-slate-100/80 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/[0.08]">
              <span className="mt-0.5 w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
                <GraduationCap size={16} />
              </span>
              <div>
                <div className="font-display text-[13px] font-bold text-slate-900 dark:text-white">
                  Learning Arena
                </div>
                <div className="text-[11.5px] text-slate-600 dark:text-slate-400 leading-snug">
                  Time Machine, Quiz &amp; Explorers
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};
