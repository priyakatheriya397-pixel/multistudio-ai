import React, { useEffect, useState } from 'react';
import { ArrowLeft, Globe, Loader2, Sparkles } from 'lucide-react';
import { PublishedProject, fetchPublishedProject } from '../../studio/publishedStore';

interface PublishedViewerPageProps {
  projectId?: string;
  inlineHtml?: string;
  onExit: () => void;
}

function extractInlineTitle(html: string): string {
  const match = html.match(/<title[^>]*>([^<]{1,90})<\/title>/i);
  if (match && match[1].trim()) {
    return match[1]
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .trim();
  }
  return 'Live Published Creation';
}

export const PublishedViewerPage: React.FC<PublishedViewerPageProps> = ({
  projectId,
  inlineHtml,
  onExit,
}) => {
  const [project, setProject] = useState<PublishedProject | null>(() =>
    inlineHtml
      ? {
          id: 'inline-play',
          title: extractInlineTitle(inlineHtml),
          mode: 'game',
          html: inlineHtml,
          publishedAt: new Date().toISOString(),
          isLive: true,
        }
      : null
  );
  const [loading, setLoading] = useState(!inlineHtml);

  useEffect(() => {
    if (inlineHtml) {
      setProject({
        id: 'inline-play',
        title: extractInlineTitle(inlineHtml),
        mode: 'game',
        html: inlineHtml,
        publishedAt: new Date().toISOString(),
        isLive: true,
      });
      setLoading(false);
      return;
    }
    if (!projectId) {
      setProject(null);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    fetchPublishedProject(projectId).then((found) => {
      if (active) {
        setProject(found);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [projectId, inlineHtml]);

  if (loading) {
    return (
      <div className="fixed inset-0 z-[100] bg-[#050811] text-white flex flex-col items-center justify-center gap-3">
        <Loader2 size={32} className="animate-spin text-cyan-400" />
        <p className="font-display text-base text-slate-300">Loading published project...</p>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="fixed inset-0 z-[100] bg-[#050811] text-white flex flex-col items-center justify-center p-6 text-center gap-4">
        <Sparkles size={40} className="text-amber-300" />
        <h1 className="font-display text-2xl font-bold">Project Not Found or Unpublished</h1>
        <p className="text-[14px] text-slate-400 max-w-md">
          This public link may have been unpublished by its creator or is incomplete.
        </p>
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-[#04110b] bg-[linear-gradient(135deg,#10b981,#eab308)] cursor-pointer"
        >
          <ArrowLeft size={16} />
          <span>Back to MULTI STUDIO</span>
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[100] bg-[#050811] flex flex-col">
      <header className="h-12 px-4 flex items-center justify-between gap-3 bg-[#091122] border-b border-slate-700/80 text-white shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/18 border border-emerald-400/50 text-[10.5px] font-bold text-emerald-300 shrink-0">
            <Globe size={11} />
            LIVE • PUBLIC
          </span>
          <span className="font-display font-bold text-[14px] truncate">{project.title}</span>
        </div>
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[12px] font-semibold border border-slate-600 text-slate-200 hover:text-white hover:border-cyan-400 cursor-pointer shrink-0"
        >
          <ArrowLeft size={13} />
          <span>Open MULTI STUDIO</span>
        </button>
      </header>
      <iframe
        title={`${project.title} live published app`}
        srcDoc={project.html}
        sandbox="allow-scripts allow-forms allow-modals allow-same-origin"
        className="flex-1 w-full h-full border-0 block bg-[#050811]"
      />
    </div>
  );
};
