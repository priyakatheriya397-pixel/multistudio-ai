import React, { useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, Lock, Rocket, Trash2, X } from 'lucide-react';
import {
  PublishedProject,
  encodePlayableUrl,
  publishProject,
  unpublishProject,
} from '../../studio/publishedStore';

interface PublishModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  mode: 'game' | 'website' | 'app' | 'animation' | 'presentation';
  gameDimension?: '2d' | '3d';
  html: string;
  integrations?: string[];
  existingPublished: PublishedProject | null;
  onPublishedChange: (project: PublishedProject | null, url?: string) => void;
}

export const PublishModal: React.FC<PublishModalProps> = ({
  open,
  onClose,
  title,
  mode,
  gameDimension,
  html,
  integrations,
  existingPublished,
  onPublishedChange,
}) => {
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isLive = Boolean(existingPublished?.isLive);

  // Encodes the exact generated HTML directly into a real self-contained #play= URL
  // that launches instantaneously full-screen on any phone or computer.
  const shareablePlayUrl = useMemo(() => {
    const targetHtml = existingPublished?.html || html;
    if (!isLive || !targetHtml.trim()) return '';
    try {
      return encodePlayableUrl(targetHtml);
    } catch {
      return '';
    }
  }, [isLive, existingPublished?.html, html]);

  if (!open) return null;

  const handlePublishNow = async () => {
    if (!html.trim()) {
      setErrorMsg('Build your project first before publishing.');
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      const { project } = await publishProject({
        existingId: existingPublished?.id,
        title,
        mode,
        gameDimension,
        html,
        integrations,
      });
      const liveUrl = encodePlayableUrl(html);
      onPublishedChange(project, liveUrl);
    } catch {
      setErrorMsg('Could not publish right now. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleUnpublish = async () => {
    if (!existingPublished) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await unpublishProject(existingPublished.id);
      setCopied(false);
      onPublishedChange(null);
    } finally {
      setBusy(false);
    }
  };

  const handleCopyLiveLink = async () => {
    if (!shareablePlayUrl) return;
    try {
      await navigator.clipboard.writeText(shareablePlayUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setErrorMsg('Select the link above and copy it manually.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Publish project dialog"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-[0_24px_80px_rgba(15,23,42,0.18)] p-6 text-slate-900 space-y-5 animate-ms-modal-in"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-[11.5px] font-bold uppercase tracking-[0.08em] mb-2">
              {isLive ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700">
                  <Check size={12} strokeWidth={3} />
                  Published Live
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-600">
                  <Lock size={11} />
                  Draft · Private
                </span>
              )}
            </div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Publish {mode === 'website' ? 'Website' : mode === 'game' ? 'Game' : mode === 'app' ? 'App' : mode === 'presentation' ? 'Presentation' : 'Animation'}
            </h2>
            <p className="text-[13.5px] text-slate-500 mt-1 leading-relaxed">
              {isLive
                ? 'Anyone who opens this live link on any phone or computer can play your exact creation full-screen.'
                : 'Publish your current build into a real shareable link that launches your playable creation anywhere.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close publish dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Project
          </div>
          <div className="font-display text-[15.5px] font-bold text-slate-900 truncate">
            {title}
          </div>
          {isLive && existingPublished?.publishedAt && (
            <div className="text-[12px] text-emerald-600 font-medium pt-0.5 flex items-center gap-1.5">
              <Check size={13} strokeWidth={2.5} />
              <span>
                Published Live · Updated{' '}
                {new Date(existingPublished.publishedAt).toLocaleTimeString([], {
                  hour: 'numeric',
                  minute: '2-digit',
                })}
              </span>
            </div>
          )}
        </div>

        {isLive && shareablePlayUrl && (
          <div className="space-y-2.5">
            <label className="block text-[12px] font-semibold text-slate-700">
              Live Shareable Playable URL
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareablePlayUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="flex-1 min-w-0 rounded-xl bg-slate-50 border border-emerald-300 px-3 py-2.5 font-mono text-[11.5px] text-emerald-800 outline-none"
              />
              <button
                type="button"
                onClick={handleCopyLiveLink}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-[12.5px] font-bold text-white bg-emerald-600 hover:bg-emerald-500 transition-colors cursor-pointer shrink-0"
              >
                {copied ? <Check size={14} strokeWidth={2.5} /> : <Copy size={14} />}
                <span>{copied ? 'Copied!' : 'Copy Live Link'}</span>
              </button>
            </div>
            <div className="flex items-center justify-between pt-0.5">
              <a
                href={shareablePlayUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-blue-600 hover:text-blue-700 hover:underline"
              >
                <ExternalLink size={13} />
                <span>Open Fullscreen</span>
              </a>
              <span className="text-[11px] text-slate-400">
                Encodes your full playable HTML
              </span>
            </div>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-[12.5px] text-rose-700"
          >
            {errorMsg}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-100">
          {isLive ? (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={handleUnpublish}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-[13px] font-semibold border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
              >
                <Trash2 size={14} />
                <span>Unpublish</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handlePublishNow}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-[13px] font-bold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                <Rocket size={14} />
                <span>{busy ? 'Updating...' : 'Update Build'}</span>
              </button>
            </>
          ) : (
            <div className="w-full flex justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl text-[13px] font-semibold text-slate-600 border border-slate-200 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy || !html.trim()}
                onClick={handlePublishNow}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-[13.5px] font-bold text-white bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 cursor-pointer shadow-sm"
              >
                <Rocket size={15} />
                <span>{busy ? 'Publishing...' : 'Publish Live'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
