import React, { useRef, useState } from 'react';
import { ArrowUp, Globe, Plus, Sprout, Trophy, X } from 'lucide-react';

interface CreationHubPageProps {
  onCreateWebsite: () => void;
  onExploreFarming: () => void;
  onExploreSports: () => void;
  onSubmitPrompt: (prompt: string, imageDataUrl: string | null) => void;
}

export const CreationHubPage: React.FC<CreationHubPageProps> = ({
  onCreateWebsite,
  onExploreFarming,
  onExploreSports,
  onSubmitPrompt,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [prompt, setPrompt] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handlePhotoPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file (PNG, JPG, or WebP).');
      return;
    }
    if (file.size > 2.5 * 1024 * 1024) {
      setErrorMsg('Please select an image smaller than 2.5 MB.');
      return;
    }
    setErrorMsg(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPhoto(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = prompt.trim();
    if (!cleaned && !photo) {
      setErrorMsg('Tell us what website you want to create or add a photo first.');
      return;
    }
    setErrorMsg(null);
    onSubmitPrompt(cleaned, photo);
    setPrompt('');
    setPhoto(null);
  };

  return (
    <section className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="w-full max-w-2xl mx-auto text-center">
        <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-300 mb-3">
          MULTI STUDIO · Website Hub
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-slate-900 dark:text-white leading-[1.1]">
          What will you build today?
        </h1>
        <p className="mt-3.5 text-[15px] sm:text-[17px] text-slate-600 dark:text-slate-300 max-w-xl mx-auto leading-relaxed">
          Launch directly into the AI website builder or describe your site idea below.
        </p>

        {/* Single Green-to-Yellow Gradient Create Website Button */}
        <div className="mt-9 flex flex-col gap-4 w-full">
          <button
            type="button"
            onClick={onCreateWebsite}
            className="group w-full flex items-center justify-between gap-4 px-6 sm:px-8 py-5 rounded-2xl text-left text-[#04110b] bg-[linear-gradient(135deg,#10b981,#eab308)] shadow-[0_14px_38px_rgba(16,185,129,0.28)] hover:brightness-110 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer min-h-[76px]"
          >
            <div className="flex items-center gap-4 min-w-0">
              <span className="w-12 h-12 rounded-xl bg-black/14 flex items-center justify-center shrink-0">
                <Globe size={25} strokeWidth={2.3} />
              </span>
              <div className="min-w-0">
                <div className="font-display text-[20px] sm:text-[22px] font-bold leading-tight">
                  Create Website
                </div>
                <div className="text-[13px] sm:text-[14px] font-medium text-[#04110b]/80 mt-0.5 truncate">
                  Responsive HTML5 &amp; Tailwind CSS AI Website Builder
                </div>
              </div>
            </div>
            <ArrowUp
              size={22}
              strokeWidth={2.5}
              className="rotate-90 shrink-0 transition-transform group-hover:translate-x-1"
            />
          </button>

          {/* 🚜 Explore Farming Button */}
          <button
            type="button"
            onClick={onExploreFarming}
            className="ms-liquid-glass ms-laser-border group w-full flex items-center justify-between gap-4 px-6 sm:px-8 py-4 rounded-2xl text-left hover:-translate-y-0.5 transition-all duration-200 cursor-pointer min-h-[70px]"
          >
            <div className="flex items-center gap-4 min-w-0">
              <span className="w-11 h-11 rounded-xl bg-emerald-500/18 border border-emerald-400/40 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
                <Sprout size={23} />
              </span>
              <div className="min-w-0">
                <div className="font-display text-[19px] sm:text-[20px] font-bold text-slate-900 dark:text-white leading-tight">
                  🚜 Explore Farming
                </div>
                <div className="text-[12.5px] sm:text-[13.5px] text-slate-600 dark:text-slate-300 mt-0.5 truncate">
                  Tractor RPM Sound, 3D Crop &amp; Mushroom Calc, Spec Battle &amp; Radar
                </div>
              </div>
            </div>
            <ArrowUp
              size={20}
              strokeWidth={2.4}
              className="rotate-90 shrink-0 text-emerald-600 dark:text-emerald-300 transition-transform group-hover:translate-x-1"
            />
          </button>

          {/* 🏏 Explore Sports Button */}
          <button
            type="button"
            onClick={onExploreSports}
            className="ms-liquid-glass ms-laser-border group w-full flex items-center justify-between gap-4 px-6 sm:px-8 py-4 rounded-2xl text-left hover:-translate-y-0.5 transition-all duration-200 cursor-pointer min-h-[70px]"
          >
            <div className="flex items-center gap-4 min-w-0">
              <span className="w-11 h-11 rounded-xl bg-amber-400/18 border border-amber-400/45 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
                <Trophy size={22} />
              </span>
              <div className="min-w-0">
                <div className="font-display text-[19px] sm:text-[20px] font-bold text-slate-900 dark:text-white leading-tight">
                  🏏 Explore Sports
                </div>
                <div className="text-[12.5px] sm:text-[13.5px] text-slate-600 dark:text-slate-300 mt-0.5 truncate">
                  Bat Sweet-Spot Ping, Stadium Shot Sim, Gear X-Ray &amp; A–Z Guide
                </div>
              </div>
            </div>
            <ArrowUp
              size={20}
              strokeWidth={2.4}
              className="rotate-90 shrink-0 text-amber-600 dark:text-amber-300 transition-transform group-hover:translate-x-1"
            />
          </button>
        </div>

        {/* Clean "Tell us what you want to create..." Prompt Bar with + (Add Photo) on left & Gradient Send Arrow on right */}
        <form onSubmit={handleSubmit} className="mt-7 w-full text-left space-y-2.5">
          {photo && (
            <div className="inline-flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-white/92 dark:bg-[#0d1527]/92 border border-emerald-400/45 shadow-lg">
              <img
                src={photo}
                alt="Uploaded reference photo"
                className="w-11 h-11 rounded-lg object-cover border border-slate-500/40"
              />
              <span className="text-[12.5px] font-medium text-slate-800 dark:text-slate-100">
                Photo added
              </span>
              <button
                type="button"
                onClick={() => setPhoto(null)}
                aria-label="Remove uploaded photo"
                className="p-1 text-slate-500 hover:text-rose-500 cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoPick}
            className="hidden"
            aria-hidden="true"
          />

          <div className="flex items-center gap-2.5 rounded-2xl bg-white/95 dark:bg-[#090f1f]/92 backdrop-blur-xl border border-slate-300 dark:border-emerald-400/35 focus-within:border-emerald-500 dark:focus-within:border-amber-300/80 px-3 py-2.5 shadow-[0_18px_50px_rgba(0,0,0,0.22)] transition-colors">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Add Photo"
              aria-label="Add Photo"
              className="w-11 h-11 rounded-xl inline-flex items-center justify-center bg-slate-100 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-600/70 text-slate-800 dark:text-slate-100 hover:border-emerald-400 hover:text-emerald-600 dark:hover:text-emerald-300 transition-colors cursor-pointer shrink-0"
            >
              <Plus size={20} strokeWidth={2.5} />
            </button>

            <input
              type="text"
              value={prompt}
              onChange={(e) => {
                setPrompt(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="Tell us what you want to create..."
              className="flex-1 min-w-0 bg-transparent px-1 py-1.5 text-[15px] sm:text-[16px] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-400 outline-none"
            />

            <button
              type="submit"
              aria-label="Send creation prompt"
              className="w-11 h-11 rounded-xl inline-flex items-center justify-center bg-[linear-gradient(135deg,#10b981,#eab308)] text-[#04110b] hover:brightness-110 transition-all cursor-pointer shrink-0 shadow-[0_0_20px_rgba(16,185,129,0.3)]"
            >
              <ArrowUp size={20} strokeWidth={2.6} />
            </button>
          </div>

          {errorMsg && (
            <p role="alert" className="text-[12.5px] font-medium text-amber-700 dark:text-amber-300 text-center">
              {errorMsg}
            </p>
          )}
        </form>
      </div>
    </section>
  );
};
