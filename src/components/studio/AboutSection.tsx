import React from 'react';
import { BrandEmblem } from './BrandEmblem';
import { AboutCreatorCard } from './AboutCreatorCard';

export const AboutSection: React.FC = () => {
  return (
    <section
      id="about"
      className="relative py-16 sm:py-20 px-4 sm:px-6 lg:px-8 border-t border-slate-200 dark:border-slate-400/12 scroll-mt-16"
    >
      <div className="max-w-5xl mx-auto space-y-14">
        <AboutCreatorCard compact />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-5">
            <p className="text-[13px] font-medium text-amber-600 dark:text-amber-300 mb-2">
              About Us
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-slate-900 dark:text-white leading-[1.15]">
              Building digital worlds should never wait on boilerplate code.
            </h2>

            <div className="mt-7 pt-6 border-t border-slate-200 dark:border-slate-400/14 flex items-center gap-3.5">
              <BrandEmblem size={40} className="shrink-0 drop-shadow-[0_0_12px_rgba(251,191,36,0.3)]" />
              <div>
                <p className="font-display text-[17px] font-bold text-slate-900 dark:text-white">
                  Developed by Prateek
                </p>
                <p className="text-[13px] text-slate-600 dark:text-slate-400">
                  Creator &amp; Engineer · MULTI STUDIO
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5 text-[15.5px] leading-[1.72] text-slate-700 dark:text-slate-300">
            <p>
              <strong className="text-slate-900 dark:text-white font-semibold">MULTI STUDIO</strong> was built around one simple mission: empower anyone — students, indie designers, educators, and founders — to turn ideas into real, interactive digital worlds without writing code from scratch.
            </p>
            <p>
              Instead of juggling separate design suites and static templates, the studio brings prompt-to-website generation, live interactive preview, clean source code inspection, and one-click HTML export into a single fast workspace. Describe what you imagine and launch a responsive website you completely own.
            </p>

            <div className="pt-5 grid grid-cols-1 sm:grid-cols-3 gap-6 border-t border-slate-200 dark:border-slate-400/12">
              <div>
                <div className="font-display text-2xl font-bold text-cyan-700 dark:text-cyan-300 tabular-nums">
                  01
                </div>
                <div className="text-[13px] text-slate-600 dark:text-slate-400 mt-1">
                  Focused AI website builder studio
                </div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold text-violet-700 dark:text-violet-300 tabular-nums">
                  12
                </div>
                <div className="text-[13px] text-slate-600 dark:text-slate-400 mt-1">
                  Built-in integration connectors ready to wire
                </div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold text-amber-600 dark:text-amber-300 tabular-nums">
                  100%
                </div>
                <div className="text-[13px] text-slate-600 dark:text-slate-400 mt-1">
                  Responsive standalone HTML export ready anywhere
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
