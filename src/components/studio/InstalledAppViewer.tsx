import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, Smartphone } from 'lucide-react';
import { applyManifestToDocument, getPwaInstallState, subscribePwaState, triggerNativePwaInstall } from '../../studio/pwaHelper';
import { sanitizeAndGuardWebsiteHtml } from '../../studio/websitePreviewGuard';

interface InstalledAppViewerProps {
  appId: string;
  onExit: () => void;
}

interface InstalledAppPayload {
  ok: boolean;
  appId: string;
  name: string;
  shortName: string;
  description: string;
  themeColor: string;
  backgroundColor: string;
  manifestUrl: string;
  icon192Url: string;
  html: string;
}

export const InstalledAppViewer: React.FC<InstalledAppViewerProps> = ({ appId, onExit }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [appData, setAppData] = useState<InstalledAppPayload | null>(null);
  const [pwaState, setPwaState] = useState(() => getPwaInstallState());

  useEffect(() => {
    const sync = () => setPwaState(getPwaInstallState());
    sync();
    return subscribePwaState(sync);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetch(`/api/pwa/app/${encodeURIComponent(appId)}`, { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) throw new Error('This app link is no longer active or was not found.');
        return (await res.json()) as InstalledAppPayload;
      })
      .then((data) => {
        if (!active) return;
        setAppData(data);
        applyManifestToDocument({
          manifestUrl: data.manifestUrl,
          appleIconUrl: data.icon192Url,
          shortName: data.shortName || data.name.slice(0, 12),
          themeColor: data.themeColor || '#10b981',
          title: data.name || 'My Company App',
        });
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load this app.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [appId]);

  const guardedHtml = useMemo(() => {
    if (!appData?.html) return '';
    return sanitizeAndGuardWebsiteHtml(appData.html, appData.name || 'Company App', 'default');
  }, [appData]);

  if (loading) {
    return (
      <div className="fixed inset-0 bg-white flex flex-col items-center justify-center gap-3 text-slate-800">
        <Loader2 size={30} className="animate-spin text-emerald-600" />
        <p className="text-[14px] font-semibold">Opening app...</p>
      </div>
    );
  }

  if (error || !appData || !guardedHtml) {
    return (
      <div className="fixed inset-0 bg-white flex flex-col items-center justify-center p-6 text-center text-slate-900">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center mb-4">
          <Smartphone size={26} className="text-slate-500" />
        </div>
        <h1 className="font-display text-xl font-bold mb-2">App Not Found</h1>
        <p className="text-[14px] text-slate-600 max-w-sm mb-6">
          {error || 'This app preview has expired. Open Create App to rebuild and install it.'}
        </p>
        <button
          type="button"
          onClick={onExit}
          className="px-6 py-2.5 rounded-xl bg-slate-900 text-white text-[13.5px] font-semibold hover:bg-slate-800 cursor-pointer"
        >
          Open MULTI STUDIO
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 w-screen h-screen bg-white overflow-hidden">
      <iframe
        title={appData.name}
        srcDoc={guardedHtml}
        sandbox="allow-scripts allow-forms allow-same-origin allow-popups"
        className="w-full h-full border-0 bg-white"
      />
      {!pwaState.isInstalled && pwaState.canPromptNative && (
        <button
          type="button"
          onClick={() => void triggerNativePwaInstall()}
          className="fixed bottom-4 right-4 z-50 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-slate-900/92 hover:bg-slate-900 text-white text-[12.5px] font-bold shadow-xl backdrop-blur-md cursor-pointer"
        >
          <Smartphone size={15} className="text-emerald-400" />
          <span>Install {appData.shortName}</span>
        </button>
      )}
    </div>
  );
};
