import React, { useRef, useState } from 'react';
import { ArrowRight, ArrowUp, Globe, LayoutGrid, Plus, Presentation, X } from 'lucide-react';
import { CreationMode } from '../../studio/types';
import { VoiceMicButton } from './VoiceMicButton';

interface CreationHubPageProps {
  onSelectMode: (mode: CreationMode) => void;
  onOpenPresentation: () => void;
  onSubmitPrompt: (prompt: string, imageDataUrl: string | null) => void;
}

export const CreationHubPage: React.FC<CreationHubPageProps> = ({
  onSelectMode,
  onOpenPresentation,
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
      setErrorMsg('Tell us what you want to create or add a photo first.');
      return;
    }
    setErrorMsg(null);
    onSubmitPrompt(cleaned, photo);
    setPrompt('');
    setPhoto(null);
  };

  const STUDIO_CARDS = [
    {
      key: 'website',
      num: '1.',
      title: 'Create Website',
      description: 'Responsive HTML5 & Tailwind builder with live preview & QR',
      icon: Globe,
      onClick: () => onSelectMode('website'),
    },
    {
      key: 'app',
      num: '2.',
      title: 'Create App',
      description: '30-Field Company App Builder with logo, PWA install & chat',
      icon: LayoutGrid,
      onClick: () => onSelectMode('app'),
    },
    {
      key: 'presentation',
      num: '3.',
      title: 'Create Presentation',
      description: 'Blank slides, photo search, text overlays & auto-play export',
      icon: Presentation,
      onClick: onOpenPresentation,
    },
  ];

  return (
    <section className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="w-full max-w-2xl mx-auto text-center">
        <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-300 mb-3">
          MULTI STUDIO · Creation Hub
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-slate-900 dark:text-white leading-[1.1]">
          What will you build today?
        </h1>
        <p className="mt-3.5 text-[15px] sm:text-[17px] text-slate-600 dark:text-slate-300 max-w-xl mx-auto leading-relaxed">
          Choose one of our three creation studios or describe your idea below to launch right in.
        </p>

        {/* All 3 Original Green-Yellow Gradient Creation Studio Cards */}
        <div className="mt-9 flex flex-col gap-4 w-full">
          {STUDIO_CARDS.map((card) => {
            const Icon = card.icon;
            const textureClass =
              card.key === 'website'
                ? 'ms-btn-nebula'
                : card.key === 'app'
                ? 'ms-btn-circuit'
                : 'ms-btn-titanium';
            const iconAccent =
              card.key === 'website'
                ? 'text-cyan-300 border-cyan-400/45'
                : card.key === 'app'
                ? 'text-violet-300 border-violet-400/45'
                : 'text-amber-300 border-amber-400/45';
            return (
              <button
                key={card.key}
                type="button"
                onClick={card.onClick}
                className={`${textureClass} ms-diamond-shimmer group w-full flex items-center justify-between gap-4 px-6 sm:px-8 py-5 rounded-2xl text-left cursor-pointer min-h-[82px]`}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span className={`w-12 h-12 rounded-xl bg-black/45 border flex items-center justify-center shrink-0 ${iconAccent}`}>
                    <Icon size={25} strokeWidth={2.2} />
                  </span>
                  <div className="min-w-0">
                    <div className="font-display text-[19px] sm:text-[22px] font-bold leading-tight text-white">
                      {card.num} {card.title}
                    </div>
                    <div className="text-[13px] sm:text-[14px] font-medium text-slate-100/85 mt-0.5 truncate">
                      {card.description}
                    </div>
                  </div>
                </div>
                <ArrowRight
                  size={22}
                  strokeWidth={2.5}
                  className="shrink-0 text-white/90 transition-transform group-hover:translate-x-1"
                />
              </button>
            );
          })}
        </div>

        {/* Clean "Tell us what you want to create..." Prompt Bar */}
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

            <VoiceMicButton
              onTranscript={(text) => setPrompt((prev) => (prev ? `${prev} ${text}` : text))}
              title="Speak your idea"
            />

            <button
              type="submit"
              aria-label="Send creation prompt"
              className="ms-btn-crystal w-11 h-11 rounded-xl inline-flex items-center justify-center cursor-pointer shrink-0"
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
