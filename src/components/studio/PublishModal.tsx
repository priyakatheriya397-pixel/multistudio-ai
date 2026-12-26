import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, ExternalLink, Lock, QrCode, Rocket, Trash2, X } from 'lucide-react';
import {
  PublishedProject,
  buildPublishedUrl,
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
  const [copiedShort, setCopiedShort] = useState(false);
  const [copiedFull, setCopiedFull] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isLive = Boolean(existingPublished?.isLive);

  // Short #project=<id> link (~65 bytes) so QR codes scan instantaneously on any phone camera.
  const shortPublishUrl = useMemo(() => {
    if (!isLive || !existingPublished?.id) return '';
    try {
      return buildPublishedUrl(existingPublished.id);
    } catch {
      return '';
    }
  }, [isLive, existingPublished?.id]);

  // Self-contained #play= URL as an optional portable copy link.
  const shareablePlayUrl = useMemo(() => {
    const targetHtml = existingPublished?.html || html;
    if (!isLive || !targetHtml.trim()) return '';
    try {
      return encodePlayableUrl(targetHtml);
    } catch {
      return '';
    }
  }, [isLive, existingPublished?.html, html]);

  useEffect(() => {
    let active = true;
    if (!open || !isLive || !shortPublishUrl) {
      setQrDataUrl('');
      return;
    }
    QRCode.toDataURL(shortPublishUrl, {
      width: 220,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#05080f', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [open, isLive, shortPublishUrl]);

  if (!open) return null;

  const handlePublishNow = async () => {
    if (!html.trim()) {
      setErrorMsg('Build your project first before publishing.');
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      const { project, url } = await publishProject({
        existingId: existingPublished?.id,
        title,
        mode,
        gameDimension,
        html,
        integrations,
      });
      onPublishedChange(project, url);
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
      setCopiedShort(false);
      setCopiedFull(false);
      setQrDataUrl('');
      onPublishedChange(null);
    } finally {
      setBusy(false);
    }
  };

  const copyText = async (value: string, kind: 'short' | 'full') => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      if (kind === 'short') {
        setCopiedShort(true);
        window.setTimeout(() => setCopiedShort(false), 2200);
      } else {
        setCopiedFull(true);
        window.setTimeout(() => setCopiedFull(false), 2200);
      }
    } catch {
      setErrorMsg('Select the link above and copy it manually.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Publish project dialog"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto studio-scroll rounded-3xl bg-white/95 dark:bg-[#0b101d]/95 border border-slate-200 dark:border-white/12 shadow-[0_28px_90px_rgba(15,23,42,0.28)] p-6 text-slate-900 dark:text-slate-100 space-y-5 animate-ms-modal-in"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-[11.5px] font-bold uppercase tracking-[0.08em] mb-2">
              {isLive ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-400/35 text-emerald-700 dark:text-emerald-300">
                  <Check size={12} strokeWidth={3} />
                  Published Live
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-white/10 border border-slate-200 dark:border-white/12 text-slate-600 dark:text-slate-300">
                  <Lock size={11} />
                  Draft · Private
                </span>
              )}
            </div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Publish &amp; Scan QR
            </h2>
            <p className="text-[13.5px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              {isLive
                ? 'Scan the QR code on any phone or share the live link to open your creation full-screen.'
                : 'Publish your build into a short live link and scannable QR code.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close publish dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 p-4 space-y-1">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Project
          </div>
          <div className="font-display text-[15.5px] font-bold text-slate-900 dark:text-white truncate">
            {title}
          </div>
          {isLive && existingPublished?.publishedAt && (
            <div className="text-[12px] text-emerald-600 dark:text-emerald-300 font-medium pt-0.5 flex items-center gap-1.5">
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

        {isLive && shortPublishUrl && (
          <div className="space-y-4">
            {/* Scannable Local QR Code Card */}
            <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-2xl bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-amber-500/10 border border-emerald-400/30">
              <div className="w-[148px] h-[148px] rounded-2xl bg-white p-2.5 shadow-md flex items-center justify-center shrink-0">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`QR code for ${title}`}
                    className="w-full h-full object-contain rounded-lg"
                  />
                ) : (
                  <QrCode size={48} className="text-slate-300 animate-pulse" />
                )}
              </div>
              <div className="text-center sm:text-left space-y-1.5 min-w-0">
                <div className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  <QrCode size={14} />
                  <span>Scan with phone to open live</span>
                </div>
                <p className="text-[12.5px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  Point any smartphone camera at this QR code to launch your standalone website directly.
                </p>
                <a
                  href={shortPublishUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 pt-1 text-[12.5px] font-semibold text-blue-600 dark:text-cyan-300 hover:underline"
                >
                  <ExternalLink size={13} />
                  <span>Open Fullscreen</span>
                </a>
              </div>
            </div>

            {/* Short Shareable Link */}
            <div className="space-y-2">
              <label className="block text-[12px] font-semibold text-slate-700 dark:text-slate-300">
                Short Live Link
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={shortPublishUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className="flex-1 min-w-0 rounded-xl bg-slate-50 dark:bg-black/40 border border-emerald-300 dark:border-emerald-400/40 px-3 py-2.5 font-mono text-[11.5px] text-emerald-800 dark:text-emerald-200 outline-none"
                />
                <button
                  type="button"
                  onClick={() => void copyText(shortPublishUrl, 'short')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-[12.5px] font-bold text-[#04110b] bg-[linear-gradient(135deg,#10b981,#eab308)] hover:brightness-105 transition-all cursor-pointer shrink-0"
                >
                  {copiedShort ? <Check size={14} strokeWidth={2.5} /> : <Copy size={14} />}
                  <span>{copiedShort ? 'Copied!' : 'Copy Link'}</span>
                </button>
              </div>
            </div>

            {/* Optional Portable #play= URL */}
            {shareablePlayUrl && (
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10">
                <span className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate">
                  Need a fully offline portable URL?
                </span>
                <button
                  type="button"
                  onClick={() => void copyText(shareablePlayUrl, 'full')}
                  className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-blue-600 dark:text-cyan-300 hover:underline shrink-0 cursor-pointer"
                >
                  {copiedFull ? <Check size={13} strokeWidth={2.5} /> : <Copy size={13} />}
                  <span>{copiedFull ? 'Copied Portable!' : 'Copy Portable Link'}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/35 text-[12.5px] text-rose-700 dark:text-rose-200"
          >
            {errorMsg}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-100 dark:border-white/10">
          {isLive ? (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={handleUnpublish}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-[13px] font-semibold border border-rose-200 dark:border-rose-400/30 bg-rose-50 dark:bg-rose-500/12 text-rose-600 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-500/20 disabled:opacity-50 cursor-pointer"
              >
                <Trash2 size={14} />
                <span>Unpublish</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handlePublishNow}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-[13px] font-bold text-white bg-slate-900 dark:bg-white dark:text-slate-900 hover:opacity-90 disabled:opacity-50 cursor-pointer"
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
                className="px-4 py-2.5 rounded-xl text-[13px] font-semibold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/12 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy || !html.trim()}
                onClick={handlePublishNow}
                className="ms-diamond-shimmer inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-[13.5px] font-bold text-[#04110b] bg-[linear-gradient(135deg,#10b981,#eab308)] hover:brightness-105 disabled:opacity-50 cursor-pointer shadow-[0_10px_28px_rgba(16,185,129,0.28)]"
              >
                <Rocket size={15} />
                <span>{busy ? 'Publishing...' : 'Publish Live & QR'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
