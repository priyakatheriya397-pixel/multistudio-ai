import React, { useEffect, useState } from 'react';
import { Check, Plug, ShieldCheck, X } from 'lucide-react';
import { STUDIO_INTEGRATIONS } from '../../studio/integrations';
import {
  IntegrationConfigs,
  loadIntegrationConfigs,
  saveIntegrationConfigs,
} from '../../studio/integrationInjector';

interface IntegrationsModalProps {
  open: boolean;
  connectedIds: string[];
  onToggleConnect: (id: string) => void;
  onConfigSaved?: (configs: IntegrationConfigs) => void;
  onClose: () => void;
}

export const IntegrationsModal: React.FC<IntegrationsModalProps> = ({
  open,
  connectedIds,
  onToggleConnect,
  onConfigSaved,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<string>(STUDIO_INTEGRATIONS[0].id);
  const [configs, setConfigs] = useState<IntegrationConfigs>(() => loadIntegrationConfigs());
  const [savedFlag, setSavedFlag] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const selected =
    STUDIO_INTEGRATIONS.find((i) => i.id === selectedId) || STUDIO_INTEGRATIONS[0];
  const isConnected = connectedIds.includes(selected.id);

  const updateField = (key: keyof IntegrationConfigs, value: string) => {
    setConfigs((prev) => {
      const next = { ...prev, [key]: value };
      saveIntegrationConfigs(next);
      onConfigSaved?.(next);
      return next;
    });
    setSavedFlag(true);
    window.setTimeout(() => setSavedFlag(false), 1200);
  };

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/72 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="integrations-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl bg-[#091225] border border-cyan-400/35 shadow-2xl overflow-hidden text-slate-100 animate-ms-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-700/70">
          <div className="flex items-center gap-2.5 flex-wrap">
            <Plug size={18} className="text-cyan-300" />
            <h3 id="integrations-title" className="font-display text-lg font-bold text-white">
              Live Build Integrations
            </h3>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/45 text-[11px] font-bold text-emerald-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              {connectedIds.length} Connected &amp; Active in Build
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close integrations"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 studio-scroll">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 content-start">
            {STUDIO_INTEGRATIONS.map((item) => {
              const active = connectedIds.includes(item.id);
              const focused = selectedId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                    focused
                      ? 'border-cyan-400 bg-cyan-500/15'
                      : 'border-slate-700/70 bg-[#0d1730]/80 hover:border-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-semibold text-[13.5px] text-white truncate">
                      {item.name}
                    </span>
                    {active && <Check size={14} className="text-emerald-400 shrink-0" />}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {active ? 'Active in Build' : item.category}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-5 rounded-xl border border-slate-700/70 bg-[#050b18] p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-cyan-300">{selected.category}</span>
                {isConnected && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/18 border border-emerald-400/45 text-[10.5px] font-bold text-emerald-300">
                    <ShieldCheck size={11} />
                    Connected &amp; Active in Build
                  </span>
                )}
              </div>

              <h4 className="font-display text-xl font-bold text-white">{selected.name}</h4>
              <p className="text-[13px] leading-relaxed text-slate-300">
                {selected.description} Enabling this injects real <code className="text-cyan-200 font-mono text-[11.5px]">window.MultiStudioDB</code> data-saving code directly into your exported &amp; live HTML bundle.
              </p>

              {/* Optional user-provided webhook / project config (for their exported game/app) */}
              {selected.id === 'firebase' && (
                <div className="space-y-1.5">
                  <label className="text-[11.5px] font-semibold text-slate-300">
                    Firestore Project JSON (optional — defaults to local sync)
                  </label>
                  <textarea
                    rows={3}
                    value={configs.firebaseConfig || ''}
                    onChange={(e) => updateField('firebaseConfig', e.target.value)}
                    placeholder='{"projectId":"your-firebase-project"}'
                    className="w-full rounded-lg bg-[#091225] border border-slate-700 px-3 py-2 font-mono text-[11.5px] text-cyan-200 outline-none focus:border-emerald-400"
                  />
                </div>
              )}

              {selected.id === 'google-sheets' && (
                <div className="space-y-1.5">
                  <label className="text-[11.5px] font-semibold text-slate-300">
                    Apps Script Web App URL (optional)
                  </label>
                  <input
                    type="url"
                    value={configs.sheetsWebhookUrl || ''}
                    onChange={(e) => updateField('sheetsWebhookUrl', e.target.value)}
                    placeholder="https://script.google.com/macros/s/.../exec"
                    className="w-full rounded-lg bg-[#091225] border border-slate-700 px-3 py-2 font-mono text-[11.5px] text-cyan-200 outline-none focus:border-emerald-400"
                  />
                </div>
              )}

              {selected.id === 'supabase' && (
                <div className="space-y-2">
                  <input
                    type="url"
                    value={configs.supabaseUrl || ''}
                    onChange={(e) => updateField('supabaseUrl', e.target.value)}
                    placeholder="https://your-project.supabase.co"
                    className="w-full rounded-lg bg-[#091225] border border-slate-700 px-3 py-2 font-mono text-[11.5px] text-cyan-200 outline-none focus:border-emerald-400"
                  />
                  <input
                    type="text"
                    value={configs.supabaseAnonKey || ''}
                    onChange={(e) => updateField('supabaseAnonKey', e.target.value)}
                    placeholder="Public anon key (optional)"
                    className="w-full rounded-lg bg-[#091225] border border-slate-700 px-3 py-2 font-mono text-[11.5px] text-cyan-200 outline-none focus:border-emerald-400"
                  />
                </div>
              )}

              {selected.id === 'discord' && (
                <input
                  type="url"
                  value={configs.discordWebhookUrl || ''}
                  onChange={(e) => updateField('discordWebhookUrl', e.target.value)}
                  placeholder="https://discord.com/api/webhooks/..."
                  className="w-full rounded-lg bg-[#091225] border border-slate-700 px-3 py-2 font-mono text-[11.5px] text-cyan-200 outline-none focus:border-emerald-400"
                />
              )}

              {selected.id === 'slack' && (
                <input
                  type="url"
                  value={configs.slackWebhookUrl || ''}
                  onChange={(e) => updateField('slackWebhookUrl', e.target.value)}
                  placeholder="https://hooks.slack.com/services/..."
                  className="w-full rounded-lg bg-[#091225] border border-slate-700 px-3 py-2 font-mono text-[11.5px] text-cyan-200 outline-none focus:border-emerald-400"
                />
              )}

              {selected.id === 'analytics' && (
                <input
                  type="text"
                  value={configs.gaMeasurementId || ''}
                  onChange={(e) => updateField('gaMeasurementId', e.target.value)}
                  placeholder="G-XXXXXXXXXX"
                  className="w-full rounded-lg bg-[#091225] border border-slate-700 px-3 py-2 font-mono text-[11.5px] text-cyan-200 outline-none focus:border-emerald-400"
                />
              )}

              <div className="rounded-lg bg-slate-950 text-cyan-200 p-3 font-mono text-[11px] leading-relaxed overflow-x-auto border border-slate-800">
                {selected.snippet}
                <div className="mt-1.5 text-emerald-300">
                  window.MultiStudioDB.saveScore(&apos;Player&apos;, 1200);
                </div>
              </div>
              {savedFlag && (
                <div className="text-[11px] text-emerald-300">Saved live config for next build</div>
              )}
            </div>

            <button
              type="button"
              onClick={() => onToggleConnect(selected.id)}
              className={`w-full py-2.5 px-4 rounded-xl text-[13px] font-bold transition-all cursor-pointer min-h-[42px] ${
                isConnected
                  ? 'bg-emerald-500/18 text-emerald-200 border border-emerald-400/50 hover:bg-emerald-500/25'
                  : 'bg-[linear-gradient(135deg,#10b981,#eab308)] text-[#04110b] hover:brightness-110'
              }`}
            >
              {isConnected
                ? 'Active in Build (Click to Disable)'
                : `Enable & Inject ${selected.name}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
