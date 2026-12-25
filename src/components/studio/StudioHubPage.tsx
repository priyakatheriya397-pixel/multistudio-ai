import React from 'react';
import { ArrowRight, Presentation, Sparkles } from 'lucide-react';

interface StudioHubPageProps {
  onSelectAnimation: () => void;
  onSelectPresentation: () => void;
}

export const StudioHubPage: React.FC<StudioHubPageProps> = ({
  onSelectAnimation,
  onSelectPresentation,
}) => {
  return (
    <section className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
      <div className="max-w-4xl w-full mx-auto text-center">
        <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-emerald-600 dark:text-emerald-300 mb-3">
          Canva-Style Studio
        </p>
        <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-bold tracking-[-0.03em] text-slate-900 dark:text-white leading-[1.1]">
          What would you like to create?
        </h1>
        <p className="mt-4 text-[15px] sm:text-[18px] text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed">
          Choose a dedicated full-screen workspace to design smooth 60fps animations or multi-slide interactive presentations — complete with Save, Save As, Export, Share, and Save to Drive / Pen Drive.
        </p>

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-6">
          <button
            type="button"
            onClick={onSelectAnimation}
            className="group relative rounded-3xl p-8 sm:p-10 text-left overflow-hidden border border-emerald-400/40 bg-white/88 dark:bg-[#0c1426]/82 backdrop-blur-xl shadow-[0_24px_70px_rgba(16,185,129,0.14)] hover:border-amber-300/70 hover:-translate-y-1 transition-all duration-200 cursor-pointer flex flex-col justify-between min-h-[260px]"
          >
            <div
              aria-hidden="true"
              className="w-16 h-16 rounded-2xl bg-[linear-gradient(135deg,#10b981,#eab308)] flex items-center justify-center text-[#04110b] shadow-[0_0_28px_rgba(16,185,129,0.38)]"
            >
              <Sparkles size={30} strokeWidth={2.2} />
            </div>

            <div className="mt-8">
              <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white mb-2">
                Animation
              </h2>
              <p className="text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed">
                Open the full-screen Motion Studio for interactive Canvas &amp; SVG animations with speed controls and live preview.
              </p>
            </div>

            <div className="mt-6 inline-flex items-center gap-2 text-[14px] font-bold text-emerald-700 dark:text-emerald-300">
              <span>Launch Motion Studio</span>
              <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
            </div>
          </button>

          <button
            type="button"
            onClick={onSelectPresentation}
            className="group relative rounded-3xl p-8 sm:p-10 text-left overflow-hidden border border-amber-400/40 bg-white/88 dark:bg-[#0c1426]/82 backdrop-blur-xl shadow-[0_24px_70px_rgba(234,179,8,0.14)] hover:border-emerald-300/70 hover:-translate-y-1 transition-all duration-200 cursor-pointer flex flex-col justify-between min-h-[260px]"
          >
            <div
              aria-hidden="true"
              className="w-16 h-16 rounded-2xl bg-[linear-gradient(135deg,#10b981,#eab308)] flex items-center justify-center text-[#04110b] shadow-[0_0_28px_rgba(234,179,8,0.35)]"
            >
              <Presentation size={30} strokeWidth={2.2} />
            </div>

            <div className="mt-8">
              <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white mb-2">
                Presentation
              </h2>
              <p className="text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed">
                Open the full-screen Presentation Studio to build sleek 6–8 slide pitch decks with transitions and keyboard navigation.
              </p>
            </div>

            <div className="mt-6 inline-flex items-center gap-2 text-[14px] font-bold text-amber-700 dark:text-amber-300">
              <span>Launch Presentation Studio</span>
              <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
            </div>
          </button>
        </div>
      </div>
    </section>
  );
};
