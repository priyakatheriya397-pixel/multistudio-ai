import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Menu,
  MessageSquare,
  Monitor,
  Rocket,
  Send,
  Share,
  Smartphone,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  COMPANY_APP_FIELDS,
  COMPANY_APP_GROUPS,
  CompanyAppFormData,
  DEFAULT_COMPANY_APP_FORM,
  buildCompanyAppHtml,
} from '../../studio/companyAppBuilder';
import { sanitizeText } from '../../studio/sanitize';
import {
  downloadStandaloneHtml,
  isHostAppHtml,
  sanitizeAndGuardWebsiteHtml,
} from '../../studio/websitePreviewGuard';
import { VoiceMicButton } from './VoiceMicButton';
import {
  DynamicManifestResult,
  applyDynamicCompanyManifest,
  getPwaInstallState,
  subscribePwaState,
  triggerNativePwaInstall,
} from '../../studio/pwaHelper';
import { generateSmartFallback } from '../../studio/smartFallback';
import { PublishedProject } from '../../studio/publishedStore';
import { PublishModal } from './PublishModal';

interface CompanyAppBuilderPageProps {
  onGoHome: () => void;
}

type BuilderPage = 'details' | 'logo' | 'generating' | 'preview';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

const REQUIRED_FIELDS: Array<{
  key: keyof CompanyAppFormData;
  label: string;
  validate?: (val: string) => string | null;
}> = [
  { key: 'companyName', label: 'Company / App Name' },
  { key: 'industry', label: 'Industry / Category' },
  {
    key: 'email',
    label: 'Contact Email',
    validate: (val) =>
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val) ? null : 'Please enter a valid email address.',
  },
  {
    key: 'phone',
    label: 'Phone Number',
    validate: (val) =>
      val.replace(/\D/g, '').length >= 7 ? null : 'Please enter a valid phone number (at least 7 digits).',
  },
  {
    key: 'mission',
    label: 'Short About / Mission',
    validate: (val) =>
      val.length >= 10 ? null : 'Please write at least 10 characters describing your company.',
  },
  { key: 'service1', label: 'Service / Product 1' },
];

const REQUIRED_KEY_SET = new Set<keyof CompanyAppFormData>(REQUIRED_FIELDS.map((r) => r.key));

const GENERATING_STEPS = [
  'Validating company details & building app structure...',
  'Generating 192px & 512px PNG icons from your logo...',
  'Registering dynamic manifest.json & Service Worker...',
  'Launching mobile-ready preview & install prompt...',
];

const STEP_META: Array<{ id: BuilderPage; num: number; label: string }> = [
  { id: 'details', num: 1, label: 'Company Details' },
  { id: 'logo', num: 2, label: 'App Logo' },
  { id: 'generating', num: 3, label: 'Generating' },
  { id: 'preview', num: 4, label: 'Live Preview' },
];

export const CompanyAppBuilderPage: React.FC<CompanyAppBuilderPageProps> = ({ onGoHome }) => {
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const [page, setPage] = useState<BuilderPage>('details');
  const [form, setForm] = useState<CompanyAppFormData>(DEFAULT_COMPANY_APP_FORM);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof CompanyAppFormData, string>>>({});
  const [validationBanner, setValidationBanner] = useState<string | null>(null);
  const [showAllFields, setShowAllFields] = useState<boolean>(true);
  const [activeGroup, setActiveGroup] = useState<string>(COMPANY_APP_GROUPS[0]);

  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);

  const [genStepIdx, setGenStepIdx] = useState<number>(0);
  const [appId] = useState<string>(
    () => `app_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
  );
  const [rawAppHtml, setRawAppHtml] = useState<string>('');
  const [manifestResult, setManifestResult] = useState<DynamicManifestResult | null>(null);
  const [viewport, setViewport] = useState<'mobile' | 'desktop'>('mobile');
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  // "Build Anything You Write" Custom App Prompt state
  const [customPrompt, setCustomPrompt] = useState<string>('');
  const [customPromptError, setCustomPromptError] = useState<string | null>(null);
  const [isCustomAppMode, setIsCustomAppMode] = useState<boolean>(false);
  const [customAppTitle, setCustomAppTitle] = useState<string>('');

  // Single ☰ Menu holds ALL top actions
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [chatOpen, setChatOpen] = useState<boolean>(false);
  const [chatInput, setChatInput] = useState<string>('');
  const [chatBusy, setChatBusy] = useState<boolean>(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hi! Ask me to tweak colors, add features, or refine your generated company app.',
    },
  ]);

  const [publishOpen, setPublishOpen] = useState<boolean>(false);
  const [publishedProject, setPublishedProject] = useState<PublishedProject | null>(null);

  // Real PWA install state (native beforeinstallprompt + iOS/Chrome fallback)
  const [pwaState, setPwaState] = useState(() => getPwaInstallState());
  const [installSheetOpen, setInstallSheetOpen] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => setPwaState(getPwaInstallState());
    sync();
    return subscribePwaState(sync);
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((cur) => (cur === msg ? null : cur)), 2800);
  };

  const filledCount = useMemo(() => {
    return COMPANY_APP_FIELDS.filter((f) => String(form[f.key] ?? '').trim().length > 0).length;
  }, [form]);

  const appDisplayName = isCustomAppMode
    ? customAppTitle.trim() || 'Custom App'
    : form.companyName.trim() || 'My Company App';
  const shortAppName = appDisplayName.slice(0, 12);

  const guardedPreviewHtml = useMemo(() => {
    if (!rawAppHtml) return '';
    return sanitizeAndGuardWebsiteHtml(rawAppHtml, appDisplayName, 'default');
  }, [rawAppHtml, appDisplayName]);

  const validateRequiredDetails = (): boolean => {
    const nextErrors: Partial<Record<keyof CompanyAppFormData, string>> = {};
    let firstInvalidKey: keyof CompanyAppFormData | null = null;

    for (const req of REQUIRED_FIELDS) {
      const value = String(form[req.key] ?? '').trim();
      if (!value) {
        nextErrors[req.key] = `${req.label} is required.`;
        if (!firstInvalidKey) firstInvalidKey = req.key;
      } else if (req.validate) {
        const customErr = req.validate(value);
        if (customErr) {
          nextErrors[req.key] = customErr;
          if (!firstInvalidKey) firstInvalidKey = req.key;
        }
      }
    }

    setFieldErrors(nextErrors);

    if (firstInvalidKey) {
      const missingCount = Object.keys(nextErrors).length;
      setValidationBanner(
        `Please fill out all required company details (${missingCount} field${missingCount > 1 ? 's' : ''} need attention) before proceeding.`
      );
      setShowAllFields(true);
      window.setTimeout(() => {
        const el = document.getElementById(`app-field-${firstInvalidKey}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          (el as HTMLElement).focus?.();
        }
      }, 60);
      return false;
    }

    setValidationBanner(null);
    return true;
  };

  const handleFieldChange = (key: keyof CompanyAppFormData, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (validationBanner) {
      setValidationBanner(null);
    }
  };

  const handleNextToLogo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateRequiredDetails()) return;
    setPage('logo');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setLogoError('Please upload a valid image file (PNG, JPG, or WebP).');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setLogoError('Please keep your logo image under 3 MB.');
      return;
    }
    setLogoError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoDataUrl(reader.result);
        showToast('Custom logo uploaded!');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateCustomApp = async (promptOverride?: string) => {
    const promptText = (promptOverride ?? customPrompt).trim();
    if (promptText.length < 4) {
      setCustomPromptError('Please describe the app you want to build (at least 4 characters).');
      return;
    }
    setCustomPromptError(null);
    setCustomPrompt(promptText);
    const derivedTitle = promptText
      .replace(/^(build|create|make|design)\s+(me\s+)?(a|an|the)?\s*/i, '')
      .split(/[,.!?]/)[0]
      .trim()
      .slice(0, 36);
    const finalTitle = derivedTitle
      ? derivedTitle.charAt(0).toUpperCase() + derivedTitle.slice(1)
      : 'Custom App';

    setIsCustomAppMode(true);
    setCustomAppTitle(finalTitle);
    setPublishedProject(null);
    setPage('generating');
    setGenStepIdx(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const t1 = window.setTimeout(() => setGenStepIdx(1), 600);
    let generatedHtml = '';
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 24000);
    try {
      const res = await fetch('/api/studio/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          mode: 'app',
          prompt: promptText,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (
        res.ok &&
        typeof data.html === 'string' &&
        data.html.length > 100 &&
        !isHostAppHtml(data.html)
      ) {
        generatedHtml = data.html;
      }
    } catch {
      // fall through to smart interactive app fallback
    } finally {
      window.clearTimeout(timer);
    }

    if (!generatedHtml) {
      const fallback = generateSmartFallback('app', promptText);
      generatedHtml = fallback.html;
    }

    setRawAppHtml(generatedHtml);
    setGenStepIdx(2);
    try {
      const registered = await applyDynamicCompanyManifest({
        appId,
        companyName: finalTitle,
        description: promptText.slice(0, 140),
        primaryColor: form.primaryColor || '#10b981',
        accentColor: form.accentColor || '#eab308',
        themeMode: form.appTheme,
        logoDataUrl,
        html: generatedHtml,
      });
      setManifestResult(registered);
    } catch {
      // non-fatal
    }

    window.clearTimeout(t1);
    setGenStepIdx(3);
    window.setTimeout(() => {
      setPage('preview');
      showToast(`${finalTitle} is live!`);
    }, 450);
  };

  const handleStartGenerate = async () => {
    if (!validateRequiredDetails()) {
      setPage('details');
      return;
    }
    setIsCustomAppMode(false);
    setPage('generating');
    setGenStepIdx(0);
    setPublishedProject(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const builtHtml = buildCompanyAppHtml(form, logoDataUrl);
    setRawAppHtml(builtHtml);

    const t1 = window.setTimeout(() => setGenStepIdx(1), 500);
    let registered: DynamicManifestResult | null = null;
    try {
      registered = await applyDynamicCompanyManifest({
        appId,
        companyName: form.companyName.trim(),
        description: form.tagline.trim() || form.mission.trim(),
        primaryColor: form.primaryColor,
        accentColor: form.accentColor,
        themeMode: form.appTheme,
        logoDataUrl,
        html: builtHtml,
      });
      setManifestResult(registered);
    } catch {
      // non-fatal, fallback sheet still works
    }

    const t2 = window.setTimeout(() => setGenStepIdx(2), 1050);
    const t3 = window.setTimeout(() => setGenStepIdx(3), 1600);
    const t4 = window.setTimeout(() => {
      setPage('preview');
      showToast(`${appDisplayName} is ready to preview & install!`);
    }, 2150);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  };

  const handleInstallAppClick = async () => {
    const htmlToRegister = rawAppHtml || buildCompanyAppHtml(form, logoDataUrl);
    if (!rawAppHtml && form.companyName.trim()) {
      setRawAppHtml(htmlToRegister);
    }

    // Ensure dynamic manifest, /?app_id=... route & PNG logo icons are registered before install
    let activeManifest = manifestResult;
    if (!activeManifest && form.companyName.trim()) {
      try {
        activeManifest = await applyDynamicCompanyManifest({
          appId,
          companyName: form.companyName.trim(),
          description: form.tagline.trim() || form.mission.trim(),
          primaryColor: form.primaryColor,
          accentColor: form.accentColor,
          themeMode: form.appTheme,
          logoDataUrl,
          html: htmlToRegister,
        });
        setManifestResult(activeManifest);
      } catch {
        // continue to prompt / fallback
      }
    }

    const outcome = await triggerNativePwaInstall();
    if (outcome === 'accepted') {
      showToast(`${appDisplayName} is installing to your Home Screen!`);
      return;
    }
    if (outcome === 'dismissed') {
      showToast('Install canceled. You can install anytime from ☰ Menu.');
      return;
    }
    // Native beforeinstallprompt unavailable in this frame/browser — show visual 1-tap Chrome arrow overlay
    setInstallSheetOpen(true);
  };

  const handleCopyAppUrl = async () => {
    const route = manifestResult?.appUrl || `/?app_id=${appId}`;
    const fullUrl =
      typeof window !== 'undefined' ? `${window.location.origin}${route}` : route;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedLink(true);
      showToast('Install link copied!');
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      showToast('Copy failed — use Open App button instead.');
    }
  };

  const handleDownloadManifest = () => {
    const route = manifestResult?.appUrl || `/?app_id=${appId}`;
    const manifestObj = manifestResult?.manifestObject || {
      id: route,
      name: appDisplayName,
      short_name: shortAppName,
      description: form.tagline.trim() || form.mission.trim() || `${appDisplayName} mobile app`,
      start_url: route,
      scope: '/',
      display: 'standalone',
      background_color: form.appTheme === 'light' ? '#ffffff' : '#060a14',
      theme_color: form.primaryColor || '#10b981',
      icons: [
        { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: '/pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    };
    const blob = new Blob([JSON.stringify(manifestObj, null, 2)], {
      type: 'application/manifest+json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'manifest.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('manifest.json downloaded!');
  };

  const handleDownloadAppCode = () => {
    if (!rawAppHtml) {
      if (!validateRequiredDetails()) {
        setPage('details');
        return;
      }
      const generated = buildCompanyAppHtml(form, logoDataUrl);
      setRawAppHtml(generated);
      downloadStandaloneHtml(appDisplayName, generated);
      showToast('App HTML code downloaded!');
      return;
    }
    downloadStandaloneHtml(appDisplayName, rawAppHtml);
    showToast('App HTML code downloaded!');
  };

  const handleOpenPublish = () => {
    if (!rawAppHtml) {
      if (!validateRequiredDetails()) {
        setPage('details');
        return;
      }
      setRawAppHtml(buildCompanyAppHtml(form, logoDataUrl));
    }
    setPublishOpen(true);
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const prompt = sanitizeText(chatInput, 1200);
    if (!prompt || chatBusy) return;
    setChatInput('');
    setChatMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: prompt },
    ]);
    setChatBusy(true);

    const baseHtml = rawAppHtml || buildCompanyAppHtml(form, logoDataUrl);
    let nextHtml = '';
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 20000);
    try {
      const res = await fetch('/api/studio/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          mode: 'app',
          prompt: `${appDisplayName} (${form.industry || 'Business'}): ${prompt}`,
          currentCode: baseHtml,
          remixInstruction: prompt,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && typeof data.html === 'string' && data.html.length > 100 && !isHostAppHtml(data.html)) {
        nextHtml = data.html;
      }
    } catch {
      // fall back below
    } finally {
      window.clearTimeout(timer);
    }

    if (!nextHtml) {
      const fallback = generateSmartFallback('app', prompt, baseHtml, prompt);
      nextHtml = isHostAppHtml(fallback.html) ? baseHtml : fallback.html;
    }

    setRawAppHtml(nextHtml);
    void applyDynamicCompanyManifest({
      appId,
      companyName: form.companyName.trim() || appDisplayName,
      description: form.tagline.trim() || form.mission.trim(),
      primaryColor: form.primaryColor,
      accentColor: form.accentColor,
      themeMode: form.appTheme,
      logoDataUrl,
      html: nextHtml,
    })
      .then((res) => setManifestResult(res))
      .catch(() => {});
    setChatBusy(false);
    setChatMessages((prev) => [
      ...prev,
      {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: `Updated "${appDisplayName}" with: "${prompt}". Check your live preview!`,
      },
    ]);
    if (page !== 'preview' && validateRequiredDetails()) {
      setPage('preview');
    }
  };

  const handleBackClick = () => {
    if (page === 'preview') setPage('logo');
    else if (page === 'logo') setPage('details');
    else onGoHome();
  };

  const visibleFields = showAllFields
    ? COMPANY_APP_FIELDS
    : COMPANY_APP_FIELDS.filter((f) => f.group === activeGroup);

  const previewLogoIcon = manifestResult?.icon192Png || logoDataUrl;
  const activeStepNum = STEP_META.find((s) => s.id === page)?.num ?? 1;

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-slate-900 dark:text-slate-100">
      {/* Crisp Glass Top Header — ALL action buttons inside single ☰ Menu */}
      <header className="sticky top-0 z-40 h-16 px-4 sm:px-6 flex items-center justify-between gap-3 bg-white/86 dark:bg-[#070618]/76 backdrop-blur-2xl border-b border-slate-200 dark:border-violet-400/20">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={handleBackClick}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-[13px] font-semibold transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft size={16} />
            <span className="hidden sm:inline">{page === 'details' ? 'Home' : 'Back'}</span>
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-[15.5px] sm:text-[17px] font-bold text-slate-900 truncate leading-tight">
              {page === 'preview' ? appDisplayName : 'Create App'}
            </h1>
            <p className="text-[11.5px] text-slate-500 font-medium truncate">
              Step {activeStepNum} of 4 · {STEP_META[activeStepNum - 1].label}
            </p>
          </div>
        </div>

        {/* ONLY ONE clean ☰ Menu button in the header */}
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label="Open App Menu"
          aria-expanded={menuOpen}
          className="inline-flex items-center gap-2 px-3.5 h-10 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-900 text-[13px] font-semibold transition-colors cursor-pointer shrink-0 shadow-xs"
        >
          {menuOpen ? <X size={19} /> : <Menu size={19} />}
          <span>Menu</span>
        </button>
      </header>

      {/* Single Clean White ☰ Menu Drawer containing Install, Publish, Download & Support Chat */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/25 backdrop-blur-[2px]"
          onClick={() => setMenuOpen(false)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="absolute top-16 right-0 w-80 max-w-[88vw] bg-[#FFFFFF] border-l border-b border-slate-200 rounded-bl-2xl shadow-2xl p-5 space-y-2.5"
          >
            <div className="pb-3 mb-1 border-b border-slate-100">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                App Menu
              </div>
              <div className="text-[14.5px] font-display font-bold text-slate-900 truncate mt-0.5">
                {appDisplayName}
              </div>
              <div className="text-[12px] text-slate-500">
                {filledCount} / 30 fields completed
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                void handleInstallAppClick();
              }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[13.5px] font-bold text-[#04110b] bg-[linear-gradient(135deg,#10b981,#eab308)] hover:brightness-105 transition-all cursor-pointer shadow-sm"
            >
              <Smartphone size={17} />
              <span>📲 Install App</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                handleOpenPublish();
              }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[13.5px] font-semibold text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
            >
              <Rocket size={17} className="text-emerald-600" />
              <span>🚀 Publish</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                handleDownloadAppCode();
              }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[13.5px] font-semibold text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
            >
              <Download size={17} className="text-slate-700" />
              <span>⬇️ Download App Code</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setChatOpen(true);
              }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[13.5px] font-semibold text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
            >
              <MessageSquare size={17} className="text-sky-600" />
              <span>💬 Support Chat</span>
            </button>

            <div className="pt-2 mt-2 border-t border-slate-100 space-y-2">
              {page !== 'details' && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setPage('details');
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-[13px] font-semibold text-slate-700 hover:bg-slate-50 border border-slate-200 cursor-pointer"
                >
                  <ArrowLeft size={15} />
                  <span>Edit Company Details</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onGoHome();
                }}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-[13px] font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-50 cursor-pointer"
              >
                <span>Exit to Home</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Subtle 4-Step Progress Bar */}
      <div className="bg-white/82 dark:bg-[#09081d]/68 backdrop-blur-xl border-b border-slate-100 dark:border-white/10 px-4 sm:px-6 py-3">
        <div className="max-w-4xl mx-auto grid grid-cols-4 gap-2">
          {STEP_META.map((st) => {
            const isActive = page === st.id;
            const isDone = activeStepNum > st.num;
            return (
              <div key={st.id} className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-6 h-6 rounded-full text-[11.5px] font-bold flex items-center justify-center shrink-0 transition-colors ${
                    isDone
                      ? 'bg-emerald-600 text-white'
                      : isActive
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-400 border border-slate-200'
                  }`}
                >
                  {isDone ? <Check size={13} strokeWidth={3} /> : st.num}
                </span>
                <span
                  className={`text-[12px] font-semibold truncate hidden sm:inline ${
                    isActive ? 'text-slate-900' : isDone ? 'text-emerald-700' : 'text-slate-400'
                  }`}
                >
                  {st.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* ────────────────── PAGE 1: Custom App Prompt + Company Details Form ────────────────── */}
      {page === 'details' && (
        <main className="flex-1 bg-transparent px-4 sm:px-6 py-7 sm:py-10">
          <div className="max-w-4xl mx-auto space-y-6">
            {/* ✍️ Custom App Prompt — Build Anything You Write */}
            <section
              aria-label="Custom App Prompt"
              className="rounded-2xl bg-white/92 dark:bg-[#0c0a22]/78 backdrop-blur-2xl border-2 border-violet-400/45 p-5 sm:p-6 shadow-[0_18px_50px_rgba(99,102,241,0.18)] space-y-3.5"
            >
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-cyan-300 mb-1">
                  <Sparkles size={13} />
                  <span>Instant AI App Builder</span>
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 tracking-[-0.02em]">
                  ✍️ Custom App Prompt (Describe Any App You Want)
                </h2>
                <p className="mt-1 text-[13.5px] text-slate-600">
                  Skip the form and describe any interactive app—we&apos;ll build it live in seconds and make it installable on your phone.
                </p>
              </div>

              <div className="relative">
                <textarea
                  rows={2}
                  value={customPrompt}
                  onChange={(e) => {
                    setCustomPrompt(e.target.value);
                    if (customPromptError) setCustomPromptError(null);
                  }}
                  placeholder="e.g., A scientific calculator with history, a daily habit tracker, or a Pomodoro focus timer..."
                  className="w-full rounded-xl border border-slate-300 dark:border-violet-400/35 bg-slate-50/70 dark:bg-black/40 focus:bg-white dark:focus:bg-black/55 focus:border-violet-500 focus:ring-2 focus:ring-violet-200/40 pl-3.5 pr-14 py-2.5 text-[14.5px] text-slate-900 dark:text-white placeholder:text-slate-400 outline-none transition-all resize-none"
                />
                <div className="absolute right-2.5 top-2.5">
                  <VoiceMicButton
                    size="sm"
                    onTranscript={(text) => setCustomPrompt((prev) => (prev ? `${prev} ${text}` : text))}
                    title="Speak your app idea"
                  />
                </div>
              </div>

              {customPromptError && (
                <p role="alert" className="text-[12.5px] font-semibold text-red-600 flex items-center gap-1.5">
                  <AlertCircle size={14} />
                  <span>{customPromptError}</span>
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    'A scientific calculator with history',
                    'A daily habit tracker',
                    'A Pomodoro focus timer',
                    'An expense tracker',
                  ].map((idea) => (
                    <button
                      key={idea}
                      type="button"
                      onClick={() => setCustomPrompt(idea)}
                      className="px-2.5 py-1 rounded-full text-[11.5px] font-semibold border border-slate-200 bg-slate-50 hover:border-emerald-400 text-slate-700 cursor-pointer transition-colors"
                    >
                      {idea}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => void handleGenerateCustomApp()}
                  className="ms-btn-circuit ms-diamond-shimmer inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-[13.5px] font-display cursor-pointer shrink-0"
                >
                  <Sparkles size={15} className="text-violet-200" />
                  <span>Generate Custom App →</span>
                </button>
              </div>
            </section>

            {/* Clean Divider */}
            <div className="relative flex items-center py-1">
              <div className="flex-1 border-t border-slate-200" />
              <span className="px-3 text-[11.5px] font-bold uppercase tracking-wider text-slate-400">
                Or Build a 30-Field Company App
              </span>
              <div className="flex-1 border-t border-slate-200" />
            </div>
          </div>

          <form onSubmit={handleNextToLogo} noValidate className="max-w-4xl mx-auto space-y-6 mt-5">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-[-0.02em]">
                Company Details
              </h2>
              <p className="mt-1.5 text-[14px] text-slate-600">
                Fields marked with <span className="text-red-600 font-bold">*</span> are required before uploading your logo and generating your app. You can also customize any of the 30 fields below.
              </p>
            </div>

            {validationBanner && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-2xl bg-red-50 border border-red-300 px-4 py-3.5 text-red-800"
              >
                <AlertCircle size={19} className="text-red-600 shrink-0 mt-0.5" />
                <div className="text-[13.5px] font-semibold leading-snug">{validationBanner}</div>
              </div>
            )}

            {/* Clean View Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
              <div className="flex flex-wrap gap-1.5">
                {COMPANY_APP_GROUPS.map((group) => (
                  <button
                    key={group}
                    type="button"
                    onClick={() => {
                      setActiveGroup(group);
                      setShowAllFields(false);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold border transition-colors cursor-pointer ${
                      !showAllFields && activeGroup === group
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    {group}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setShowAllFields((v) => !v)}
                className="px-3 py-1.5 rounded-lg text-[12px] font-semibold border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                {showAllFields ? 'Filter by Section' : 'Show All 30 Fields'}
              </button>
            </div>

            {/* White Fields Card */}
            <div className="rounded-2xl bg-[#FFFFFF] border border-slate-200 p-5 sm:p-7 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {visibleFields.map((field) => {
                  const isReq = REQUIRED_KEY_SET.has(field.key);
                  const err = fieldErrors[field.key];
                  const val = String(form[field.key] ?? '');
                  const inputBorder = err
                    ? 'border-red-500 bg-red-50/40 focus:border-red-600 focus:ring-2 focus:ring-red-100'
                    : 'border-slate-300 bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-100';

                  return (
                    <div
                      key={field.key}
                      className={field.type === 'textarea' ? 'sm:col-span-2' : ''}
                    >
                      <label
                        htmlFor={`app-field-${field.key}`}
                        className="flex items-center gap-1.5 text-[13px] font-semibold text-slate-800 mb-1.5"
                      >
                        <span className="text-[11px] font-bold text-slate-400 tabular-nums">
                          {field.num}.
                        </span>
                        <span>{field.label}</span>
                        {isReq && (
                          <span className="text-red-600 font-bold" aria-hidden="true">
                            *
                          </span>
                        )}
                      </label>

                      {field.type === 'textarea' ? (
                        <textarea
                          id={`app-field-${field.key}`}
                          rows={3}
                          value={val}
                          required={isReq}
                          aria-invalid={Boolean(err)}
                          onChange={(e) => handleFieldChange(field.key, e.target.value)}
                          placeholder={field.placeholder}
                          className={`w-full rounded-xl border px-3.5 py-2.5 text-[14px] text-slate-900 placeholder:text-slate-400 outline-none transition-all ${inputBorder}`}
                        />
                      ) : field.type === 'select' ? (
                        <select
                          id={`app-field-${field.key}`}
                          value={val}
                          onChange={(e) => handleFieldChange(field.key, e.target.value)}
                          className={`w-full rounded-xl border px-3.5 py-2.5 text-[14px] text-slate-900 outline-none transition-all ${inputBorder}`}
                        >
                          {field.options?.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      ) : field.type === 'color' ? (
                        <div className="flex items-center gap-2.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5">
                          <input
                            id={`app-field-${field.key}`}
                            type="color"
                            value={val || '#10b981'}
                            onChange={(e) => handleFieldChange(field.key, e.target.value)}
                            className="w-9 h-8 rounded cursor-pointer border-0 bg-transparent p-0"
                          />
                          <input
                            type="text"
                            value={val}
                            onChange={(e) => handleFieldChange(field.key, e.target.value)}
                            aria-label={`${field.label} hex`}
                            className="flex-1 min-w-0 bg-transparent font-mono text-[13px] text-slate-900 outline-none"
                          />
                        </div>
                      ) : (
                        <input
                          id={`app-field-${field.key}`}
                          type={field.type || 'text'}
                          value={val}
                          required={isReq}
                          aria-invalid={Boolean(err)}
                          onChange={(e) => handleFieldChange(field.key, e.target.value)}
                          placeholder={field.placeholder}
                          className={`w-full rounded-xl border px-3.5 py-2.5 text-[14px] text-slate-900 placeholder:text-slate-400 outline-none transition-all ${inputBorder}`}
                        />
                      )}

                      {err && (
                        <p className="mt-1.5 text-[12px] font-semibold text-red-600 flex items-center gap-1">
                          <AlertCircle size={13} className="shrink-0" />
                          <span>{err}</span>
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom Next Bar */}
            <div className="sticky bottom-0 bg-[#FFFFFF]/96 backdrop-blur-md border-t border-slate-200 -mx-4 sm:-mx-6 px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
              <div className="text-[13px] text-slate-600 font-medium">
                <strong className="text-slate-900">{filledCount}/30</strong> fields filled
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-7 py-3 rounded-xl text-[14.5px] font-display font-bold text-[#04110b] bg-[linear-gradient(135deg,#10b981,#eab308)] hover:brightness-105 transition-all cursor-pointer shadow-[0_8px_22px_rgba(16,185,129,0.25)]"
              >
                <span>Next: Upload Logo</span>
                <ArrowRight size={17} strokeWidth={2.5} />
              </button>
            </div>
          </form>
        </main>
      )}

      {/* ────────────────── PAGE 2: Upload Custom App Logo ────────────────── */}
      {page === 'logo' && (
        <main className="flex-1 bg-[#FFFFFF] flex items-center justify-center px-4 sm:px-6 py-10">
          <div className="w-full max-w-lg rounded-3xl bg-[#FFFFFF] border border-slate-200 p-7 sm:p-9 shadow-[0_12px_40px_rgba(15,23,42,0.06)] text-center space-y-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                Upload Custom App Logo
              </h2>
              <p className="mt-2 text-[14px] text-slate-600">
                This logo becomes the real mobile Home Screen icon for <strong>{appDisplayName}</strong>.
              </p>
            </div>

            <input
              ref={logoInputRef}
              type="file"
              accept="image/*"
              onChange={handleLogoUpload}
              className="hidden"
              aria-hidden="true"
            />

            {/* Live Home Screen Icon Preview */}
            <div className="py-5 px-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col items-center gap-3">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="w-28 h-28 rounded-[26px] border-2 border-dashed border-slate-300 hover:border-emerald-500 bg-white flex flex-col items-center justify-center overflow-hidden shadow-md transition-all cursor-pointer"
                >
                  {logoDataUrl ? (
                    <img
                      src={logoDataUrl}
                      alt="Uploaded app logo preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-1.5 text-slate-500">
                      <Upload size={26} className="text-emerald-600" />
                      <span className="text-[11.5px] font-bold">Choose Logo</span>
                    </div>
                  )}
                </button>
                {logoDataUrl && (
                  <button
                    type="button"
                    onClick={() => setLogoDataUrl(null)}
                    aria-label="Remove uploaded logo"
                    className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-red-600 text-white flex items-center justify-center shadow hover:bg-red-700 cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
              <span className="text-[13px] font-bold text-slate-800">{shortAppName}</span>
              <span className="text-[11.5px] text-slate-500">
                Preview of your mobile Home Screen icon
              </span>
            </div>

            {logoError && (
              <p className="text-[12.5px] font-semibold text-red-600 flex items-center justify-center gap-1.5">
                <AlertCircle size={14} />
                <span>{logoError}</span>
              </p>
            )}

            <button
              type="button"
              onClick={() => logoInputRef.current?.click()}
              className="w-full py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-[14px] font-semibold transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <Upload size={16} />
              <span>{logoDataUrl ? 'Change Logo Image' : 'Upload PNG / JPG / WebP Logo'}</span>
            </button>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setPage('details')}
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl border border-slate-200 text-slate-700 text-[13.5px] font-semibold hover:bg-slate-50 cursor-pointer"
              >
                <ArrowLeft size={16} />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={() => void handleStartGenerate()}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-[14px] font-display font-bold text-[#04110b] bg-[linear-gradient(135deg,#10b981,#eab308)] hover:brightness-105 transition-all cursor-pointer shadow-[0_8px_22px_rgba(16,185,129,0.25)]"
              >
                <Sparkles size={16} />
                <span>Generate App →</span>
              </button>
            </div>
          </div>
        </main>
      )}

      {/* ────────────────── PAGE 3: Generating App... ────────────────── */}
      {page === 'generating' && (
        <main className="flex-1 bg-[#FFFFFF] flex items-center justify-center px-6 py-12">
          <div className="w-full max-w-md rounded-3xl bg-[#FFFFFF] border border-slate-200 p-9 text-center shadow-[0_16px_50px_rgba(15,23,42,0.06)] space-y-6">
            <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
              <div className="absolute inset-0 rounded-[26px] bg-emerald-400/20 animate-ping" />
              <div className="relative w-20 h-20 rounded-[22px] bg-[linear-gradient(135deg,#10b981,#eab308)] flex items-center justify-center overflow-hidden shadow-md">
                {logoDataUrl ? (
                  <img src={logoDataUrl} alt="" className="w-full h-full object-cover" />
                ) : (
                  <Loader2 size={34} className="text-[#04110b] animate-spin" />
                )}
              </div>
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900">
                Generating {appDisplayName}...
              </h2>
              <p className="mt-2 text-[13.5px] font-semibold text-emerald-700 min-h-[22px]">
                {GENERATING_STEPS[genStepIdx]}
              </p>
            </div>
            <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden border border-slate-200">
              <div
                className="h-full bg-[linear-gradient(90deg,#10b981,#eab308)] transition-all duration-500 rounded-full"
                style={{ width: `${((genStepIdx + 1) / GENERATING_STEPS.length) * 100}%` }}
              />
            </div>
          </div>
        </main>
      )}

      {/* ────────────────── PAGE 4: Live App Preview ────────────────── */}
      {page === 'preview' && (
        <main className="flex-1 bg-transparent px-4 sm:px-6 py-5 flex flex-col items-center gap-4">
          {/* Preview Switcher + Direct Download + Install */}
          <div className="w-full max-w-5xl flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl border border-slate-200 dark:border-white/15 p-0.5 bg-slate-50 dark:bg-black/45 backdrop-blur-md">
              <button
                type="button"
                onClick={() => setViewport('mobile')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[12.5px] font-semibold cursor-pointer transition-colors ${
                  viewport === 'mobile'
                    ? 'ms-btn-circuit'
                    : 'text-slate-500 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Smartphone size={14} />
                <span>Phone</span>
              </button>
              <button
                type="button"
                onClick={() => setViewport('desktop')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[12.5px] font-semibold cursor-pointer transition-colors ${
                  viewport === 'desktop'
                    ? 'ms-btn-nebula'
                    : 'text-slate-500 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Monitor size={14} />
                <span>Desktop</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadAppCode}
                className="ms-btn-nebula inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-[13px] cursor-pointer"
              >
                <Download size={15} />
                <span>Download App</span>
              </button>

              <button
                type="button"
                onClick={() => void handleInstallAppClick()}
                className="ms-btn-crystal ms-diamond-shimmer inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-[13.5px] cursor-pointer"
              >
                <Smartphone size={16} />
                <span>Install App</span>
              </button>
            </div>
          </div>

          {/* Guarded Live Preview Frame */}
          <div
            className={`transition-all duration-300 overflow-hidden bg-white border border-slate-200 shadow-[0_20px_60px_rgba(15,23,42,0.12)] ${
              viewport === 'mobile'
                ? 'w-full max-w-[400px] h-[700px] rounded-[34px] ring-4 ring-slate-100'
                : 'w-full max-w-5xl h-[74vh] min-h-[560px] rounded-2xl'
            }`}
          >
            <iframe
              title={`${appDisplayName} Live Preview`}
              srcDoc={guardedPreviewHtml}
              sandbox="allow-scripts allow-forms allow-same-origin allow-popups"
              className="w-full h-full border-0 bg-white"
            />
          </div>

          {/* Native Home-Screen Install Status Footer Card */}
          <div className="w-full max-w-5xl rounded-2xl bg-slate-50 border border-slate-200 px-5 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 text-center sm:text-left">
              <div className="w-12 h-12 rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-xs shrink-0 flex items-center justify-center">
                {previewLogoIcon ? (
                  <img src={previewLogoIcon} alt={appDisplayName} className="w-full h-full object-cover" />
                ) : (
                  <Smartphone size={22} className="text-emerald-600" />
                )}
              </div>
              <div>
                <div className="text-[14px] font-bold text-slate-900">
                  {pwaState.isInstalled
                    ? `${appDisplayName} is installed!`
                    : `Install ${appDisplayName} on Your Phone`}
                </div>
                <div className="text-[12.5px] text-slate-600">
                  {manifestResult
                    ? 'Dynamic manifest.json & Service Worker active with your custom logo.'
                    : 'Open ☰ Menu anytime for Publish, Download Code, and Support Chat.'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleInstallAppClick()}
              className="px-5 py-2.5 rounded-xl text-[13px] font-bold text-white bg-slate-900 hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            >
              {pwaState.canPromptNative ? 'Install Now' : 'Add to Home Screen'}
            </button>
          </div>
        </main>
      )}

      {/* Clean White Support Chat Drawer */}
      {chatOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/30 backdrop-blur-[2px] flex justify-end"
          onClick={() => setChatOpen(false)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-[#FFFFFF] border-l border-slate-200 flex flex-col h-full shadow-2xl"
          >
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <div className="flex items-center gap-2 font-display font-bold text-[15.5px] text-slate-900">
                <MessageSquare size={18} className="text-emerald-600" />
                <span>Support Chat</span>
              </div>
              <button
                type="button"
                onClick={() => setChatOpen(false)}
                aria-label="Close support chat"
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/60">
              {chatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-2xl px-4 py-2.5 text-[13.5px] leading-relaxed ${
                    msg.role === 'user'
                      ? 'ml-8 bg-slate-900 text-white font-medium'
                      : 'mr-6 bg-white border border-slate-200 text-slate-800'
                  }`}
                >
                  {msg.text}
                </div>
              ))}
              {chatBusy && (
                <div className="mr-6 inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 bg-white border border-slate-200 text-[13px] text-slate-500">
                  <Loader2 size={14} className="animate-spin text-emerald-600" />
                  <span>Updating app...</span>
                </div>
              )}
            </div>

            <form
              onSubmit={handleSendChat}
              className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask to update colors, sections..."
                className="flex-1 min-w-0 rounded-xl bg-slate-50 border border-slate-300 px-3.5 py-2.5 text-[13.5px] text-slate-900 outline-none focus:border-slate-900"
              />
              <button
                type="submit"
                disabled={chatBusy || !chatInput.trim()}
                aria-label="Send message"
                className="w-10 h-10 rounded-xl bg-[linear-gradient(135deg,#10b981,#eab308)] text-[#04110b] flex items-center justify-center disabled:opacity-50 cursor-pointer shrink-0"
              >
                <Send size={16} />
              </button>
            </form>
          </aside>
        </div>
      )}

      {/* Real Native PWA Install Overlay with animated arrow pointing to Chrome top-right ⋮ */}
      {installSheetOpen && (() => {
        const appRoute = manifestResult?.appUrl || `/?app_id=${appId}`;
        const fullAppUrl =
          typeof window !== 'undefined' ? `${window.location.origin}${appRoute}` : appRoute;
        const isEmbeddedFrame =
          typeof window !== 'undefined' && window.self !== window.top;

        return (
          <div
            className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-label="Install App on Home Screen"
            onClick={() => setInstallSheetOpen(false)}
          >
            {/* Animated visual pointer aimed at Chrome's top-right ⋮ menu */}
            {!pwaState.isInstalled && !pwaState.isIOS && (
              <div
                aria-hidden="true"
                className="fixed top-4 right-4 z-[95] flex flex-col items-end pointer-events-none"
              >
                <div className="w-12 h-12 rounded-2xl bg-[linear-gradient(135deg,#10b981,#eab308)] text-[#04110b] flex items-center justify-center shadow-[0_10px_30px_rgba(16,185,129,0.5)] animate-bounce">
                  <ArrowUpRight size={28} strokeWidth={2.75} />
                </div>
                <span className="mt-1.5 px-3 py-1 rounded-full bg-slate-900 text-white text-[11.5px] font-bold shadow-lg whitespace-nowrap">
                  Tap ⋮ → Install app
                </span>
              </div>
            )}

            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl bg-[#FFFFFF] border border-slate-200 p-6 shadow-2xl space-y-5 text-slate-900"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div className="w-14 h-14 rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 flex items-center justify-center shrink-0 shadow-sm">
                    {previewLogoIcon ? (
                      <img src={previewLogoIcon} alt={appDisplayName} className="w-full h-full object-cover" />
                    ) : (
                      <Smartphone size={24} className="text-emerald-600" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold leading-tight">
                      Install {appDisplayName}
                    </h3>
                    <p className="text-[12.5px] text-emerald-700 font-semibold flex items-center gap-1 mt-0.5">
                      <CheckCircle2 size={14} />
                      <span>HTTPS PWA &amp; Custom Icon Ready</span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setInstallSheetOpen(false)}
                  aria-label="Close install dialog"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {pwaState.isInstalled ? (
                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-[13.5px] text-emerald-900 font-medium">
                  This app is already installed in standalone mode on your device.
                </div>
              ) : (
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3 text-[13px] text-slate-700 leading-relaxed">
                  <div className="font-bold text-slate-900">
                    {pwaState.isIOS
                      ? 'Install on iPhone / iPad (Safari):'
                      : 'Install Directly to Your Home Screen:'}
                  </div>
                  {isEmbeddedFrame && (
                    <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[12px] text-amber-900 font-medium">
                      You&apos;re viewing inside a preview frame. Open the app route below in Chrome so Android shows the direct <strong>Install App</strong> popup.
                    </div>
                  )}
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-slate-900 text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <span>
                      {pwaState.isIOS ? (
                        <>
                          Tap the <strong className="inline-flex items-center gap-0.5">Share <Share size={12} /></strong> button in the bottom Safari bar.
                        </>
                      ) : (
                        <>
                          Tap Chrome&apos;s top-right menu <strong>⋮</strong> (where the arrow points).
                        </>
                      )}
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-slate-900 text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <span>
                      Select <strong>{pwaState.isIOS ? 'Add to Home Screen' : 'Install app / Add to Home screen'}</strong> to install <strong>{shortAppName}</strong> with your custom logo.
                    </span>
                  </div>
                </div>
              )}

              {/* Shareable App Install Route (/?app_id=...) */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                    App Install Route
                  </div>
                  <div className="text-[12px] font-mono text-slate-800 truncate">
                    {appRoute}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopyAppUrl()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[12px] font-semibold text-slate-800 cursor-pointer shrink-0"
                >
                  {copiedLink ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                  <span>{copiedLink ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {pwaState.canPromptNative ? (
                  <button
                    type="button"
                    onClick={() => {
                      setInstallSheetOpen(false);
                      void handleInstallAppClick();
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-[13.5px] font-bold text-[#04110b] bg-[linear-gradient(135deg,#10b981,#eab308)] cursor-pointer"
                  >
                    <Smartphone size={16} />
                    <span>Install Now</span>
                  </button>
                ) : (
                  <a
                    href={fullAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-[13.5px] font-bold text-[#04110b] bg-[linear-gradient(135deg,#10b981,#eab308)] hover:brightness-105 cursor-pointer"
                  >
                    <ExternalLink size={15} />
                    <span>Open App to Install</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={handleDownloadManifest}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-[12.5px] font-semibold border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 cursor-pointer"
                >
                  <Download size={14} />
                  <span>manifest.json</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInstallSheetOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-[13px] font-semibold bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Publish Modal (accessible cleanly from ☰ Menu) */}
      <PublishModal
        open={publishOpen}
        onClose={() => setPublishOpen(false)}
        title={appDisplayName}
        mode="app"
        html={guardedPreviewHtml}
        existingPublished={publishedProject}
        onPublishedChange={(proj) => setPublishedProject(proj)}
      />

      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[110] px-4 py-2.5 rounded-full bg-slate-900 text-white text-[12.5px] font-semibold shadow-xl pointer-events-none"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
};
