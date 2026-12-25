import React from 'react';
import { Check, ArrowRight } from 'lucide-react';

interface PricingSectionProps {
  onStartFree: () => void;
  onOpenUpgrade: () => void;
}

const STARTER_FEATURES = [
  '10 AI Generations per day',
  'Access to Create Game, App, Animation & Presentation',
  'Live Preview & HTML Export',
  'Community Templates',
];

const PRO_FEATURES = [
  'Unlimited AI Generations & Priority Speed',
  'Advanced 3D & Full-Stack App Engine',
  'Custom Domain & APK/App Packaging Export',
  'Commercial Rights & Zero Watermark',
];

export const PricingSection: React.FC<PricingSectionProps> = ({
  onStartFree,
  onOpenUpgrade,
}) => {
  return (
    <section id="pricing" className="relative py-20 sm:py-24 px-4 sm:px-6 lg:px-8 scroll-mt-16">
      <div className="max-w-5xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-14">
          <p className="text-[13px] font-medium text-violet-700 dark:text-violet-300 mb-2">
            Pricing · Free &amp; Pro
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-slate-900 dark:text-white">
            Start free. Scale when you ship.
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-slate-600 dark:text-slate-400">
            Transparent plans designed for students, independent builders, and creative teams.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          <article className="studio-glass rounded-2xl p-7 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-baseline justify-between gap-4 mb-2">
                <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  Starter Plan
                </h3>
                <span className="text-[12px] font-semibold tracking-[0.06em] uppercase text-cyan-700 dark:text-cyan-300">
                  Free
                </span>
              </div>
              <p className="text-[13.5px] text-slate-600 dark:text-slate-400 mb-6">
                For solo creators exploring interactive builds every day.
              </p>

              <div className="flex items-baseline gap-2 mb-7 pb-6 border-b border-slate-200 dark:border-slate-400/14">
                <span className="font-display text-4xl font-bold text-slate-900 dark:text-white tabular-nums">
                  $0
                </span>
                <span className="text-slate-400 dark:text-slate-500 text-xl font-light">/</span>
                <span className="font-display text-3xl font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                  ₹0
                </span>
                <span className="text-[13px] text-slate-500 dark:text-slate-400 ml-1">forever</span>
              </div>

              <ul className="space-y-3.5 text-[14px] text-slate-700 dark:text-slate-200">
                {STARTER_FEATURES.map((feat) => (
                  <li key={feat} className="flex items-start gap-3">
                    <Check size={17} className="text-cyan-600 dark:text-cyan-300 shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={onStartFree}
              className="mt-8 w-full py-3.5 px-5 rounded-xl text-[14px] font-semibold text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-400/22 hover:border-cyan-500 dark:hover:border-cyan-400/45 transition-colors cursor-pointer min-h-[46px]"
            >
              Start Creating Free
            </button>
          </article>

          <article className="relative rounded-2xl p-7 sm:p-8 flex flex-col justify-between bg-white dark:bg-[#0e1528]/88 backdrop-blur-xl border border-violet-400/50 dark:border-violet-400/40 shadow-[0_20px_60px_rgba(139,92,246,0.12)] dark:shadow-[0_20px_70px_rgba(139,92,246,0.16)] overflow-hidden">
            <div className="pointer-events-none absolute -top-24 -right-24 w-64 h-64 rounded-full bg-violet-500/10 dark:bg-violet-500/14 blur-3xl" aria-hidden="true" />
            <div className="pointer-events-none absolute -bottom-24 -left-24 w-64 h-64 rounded-full bg-amber-400/10 blur-3xl" aria-hidden="true" />

            <div className="relative">
              <div className="flex items-baseline justify-between gap-4 mb-2">
                <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  Creator Pro Plan
                </h3>
                <span className="text-[12px] font-semibold tracking-[0.06em] uppercase text-amber-600 dark:text-amber-300">
                  Paid
                </span>
              </div>
              <p className="text-[13.5px] text-slate-600 dark:text-slate-300 mb-6">
                For studios, founders, and professionals shipping commercially.
              </p>

              <div className="flex items-baseline gap-2 mb-7 pb-6 border-b border-slate-200 dark:border-slate-400/18">
                <span className="font-display text-4xl font-bold text-slate-900 dark:text-white tabular-nums">
                  $9
                </span>
                <span className="text-slate-400 dark:text-slate-500 text-xl font-light">/</span>
                <span className="font-display text-3xl font-bold text-amber-600 dark:text-amber-200 tabular-nums">
                  ₹499
                </span>
                <span className="text-[13px] text-slate-500 dark:text-slate-400 ml-1">per month</span>
              </div>

              <ul className="space-y-3.5 text-[14px] text-slate-800 dark:text-slate-100">
                {PRO_FEATURES.map((feat) => (
                  <li key={feat} className="flex items-start gap-3">
                    <Check size={17} className="text-amber-600 dark:text-amber-300 shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={onOpenUpgrade}
              className="relative mt-8 w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl font-display text-[14.5px] font-bold text-[#050811] bg-gradient-to-r from-cyan-300 via-violet-300 to-amber-300 hover:brightness-105 shadow-[0_0_24px_rgba(167,139,250,0.28)] transition-all cursor-pointer min-h-[46px]"
            >
              <span>Upgrade to Pro</span>
              <ArrowRight size={16} />
            </button>
          </article>
        </div>
      </div>
    </section>
  );
};
