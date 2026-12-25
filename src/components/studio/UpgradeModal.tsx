import React, { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';

interface UpgradeModalProps {
  open: boolean;
  onClose: () => void;
}

export const UpgradeModal: React.FC<UpgradeModalProps> = ({ open, onClose }) => {
  const [billing, setBilling] = useState<'monthly' | 'annual'>('monthly');
  const [currency, setCurrency] = useState<'USD' | 'INR'>('INR');
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    if (!open) {
      setConfirmed(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const priceDisplay =
    currency === 'USD'
      ? billing === 'monthly'
        ? '$9'
        : '$7'
      : billing === 'monthly'
      ? '₹499'
      : '₹399';

  const billingNote =
    billing === 'monthly'
      ? 'Billed monthly · Cancel anytime'
      : currency === 'USD'
      ? 'Billed annually ($84/yr · Save 22%)'
      : 'Billed annually (₹4,788/yr · Save 20%)';

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/65 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upgrade-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#0c1324] border border-violet-400/40 p-6 sm:p-8 shadow-2xl animate-ms-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <p className="text-[12px] font-semibold text-amber-600 dark:text-amber-300 uppercase tracking-[0.08em] mb-1">
              Creator Pro Preview
            </p>
            <h3 id="upgrade-modal-title" className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Upgrade to MULTI STUDIO Pro
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upgrade modal"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {confirmed ? (
          <div className="py-6 text-center">
            <div className="w-12 h-12 rounded-full bg-cyan-500/15 border border-cyan-500/35 flex items-center justify-center mx-auto mb-4">
              <Check size={22} className="text-cyan-600 dark:text-cyan-300" />
            </div>
            <h4 className="font-display text-xl font-bold text-slate-900 dark:text-white mb-2">
              Preview Reserved
            </h4>
            <p className="text-[14px] text-slate-600 dark:text-slate-300 leading-relaxed max-w-sm mx-auto mb-6">
              This is an interactive checkout preview — no payment was charged. Continue building in the studio anytime.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 rounded-xl font-semibold text-[14px] text-[#050811] bg-gradient-to-r from-cyan-300 to-violet-300 hover:brightness-105 transition-all cursor-pointer"
            >
              Return to Studio
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-[#070b15] border border-slate-200 dark:border-slate-400/16">
                <button
                  type="button"
                  onClick={() => setBilling('monthly')}
                  className={`px-3 py-1.5 rounded-md text-[12.5px] font-medium transition-colors cursor-pointer ${
                    billing === 'monthly'
                      ? 'bg-white dark:bg-slate-700/80 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setBilling('annual')}
                  className={`px-3 py-1.5 rounded-md text-[12.5px] font-medium transition-colors cursor-pointer ${
                    billing === 'annual'
                      ? 'bg-white dark:bg-slate-700/80 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Annual
                </button>
              </div>

              <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-[#070b15] border border-slate-200 dark:border-slate-400/16">
                <button
                  type="button"
                  onClick={() => setCurrency('USD')}
                  className={`px-3 py-1.5 rounded-md text-[12.5px] font-medium transition-colors cursor-pointer ${
                    currency === 'USD'
                      ? 'bg-white dark:bg-slate-700/80 text-cyan-700 dark:text-cyan-300 shadow-sm'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  USD ($)
                </button>
                <button
                  type="button"
                  onClick={() => setCurrency('INR')}
                  className={`px-3 py-1.5 rounded-md text-[12.5px] font-medium transition-colors cursor-pointer ${
                    currency === 'INR'
                      ? 'bg-white dark:bg-slate-700/80 text-amber-600 dark:text-amber-300 shadow-sm'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  INR (₹)
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-[#070b15] border border-slate-200 dark:border-slate-400/14 p-5 mb-6">
              <div className="flex items-baseline gap-2">
                <span className="font-display text-4xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {priceDisplay}
                </span>
                <span className="text-[14px] text-slate-500 dark:text-slate-400">/ month</span>
              </div>
              <p className="text-[12.5px] text-slate-500 dark:text-slate-400 mt-1">{billingNote}</p>

              <ul className="mt-5 space-y-2.5 text-[13.5px] text-slate-700 dark:text-slate-200">
                <li className="flex items-center gap-2.5">
                  <Check size={15} className="text-cyan-600 dark:text-cyan-300 shrink-0" />
                  Unlimited AI Generations &amp; Priority Speed
                </li>
                <li className="flex items-center gap-2.5">
                  <Check size={15} className="text-cyan-600 dark:text-cyan-300 shrink-0" />
                  Advanced 3D &amp; Full-Stack App Engine
                </li>
                <li className="flex items-center gap-2.5">
                  <Check size={15} className="text-cyan-600 dark:text-cyan-300 shrink-0" />
                  Custom Domain &amp; APK/App Packaging Export
                </li>
                <li className="flex items-center gap-2.5">
                  <Check size={15} className="text-cyan-600 dark:text-cyan-300 shrink-0" />
                  Commercial Rights &amp; Zero Watermark
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() => setConfirmed(true)}
              className="w-full py-3.5 rounded-xl font-display font-bold text-[15px] text-[#050811] bg-gradient-to-r from-cyan-300 via-violet-300 to-amber-300 hover:brightness-105 transition-all cursor-pointer min-h-[46px]"
            >
              Confirm Pro Preview ({priceDisplay}/mo)
            </button>
            <p className="text-center text-[12px] text-slate-500 mt-3">
              Interactive preview only — no card details required.
            </p>
          </>
        )}
      </div>
    </div>
  );
};
