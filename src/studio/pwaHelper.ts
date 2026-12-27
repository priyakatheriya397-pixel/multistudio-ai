export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform?: string }>;
}

type InstallListener = () => void;

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let isInstalledFlag = false;
let listenersInitialized = false;
let currentManifestBlobUrl: string | null = null;
const listeners = new Set<InstallListener>();

function notify() {
  listeners.forEach((fn) => fn());
}

export function subscribePwaState(fn: InstallListener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function getPwaInstallState() {
  const isIOS =
    typeof navigator !== 'undefined' &&
    /iphone|ipad|ipod/i.test(navigator.userAgent || '');
  const isAndroid =
    typeof navigator !== 'undefined' &&
    /android/i.test(navigator.userAgent || '');
  const isStandalone =
    typeof window !== 'undefined' &&
    (window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true);

  return {
    canPromptNative: Boolean(deferredPrompt),
    isInstalled: isInstalledFlag || isStandalone,
    isIOS,
    isAndroid,
  };
}

export function initPwaListeners(): void {
  if (listenersInitialized || typeof window === 'undefined') return;
  listenersInitialized = true;

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    notify();
  });

  window.addEventListener('appinstalled', () => {
    isInstalledFlag = true;
    deferredPrompt = null;
    notify();
  });
}

export function registerStudioServiceWorker(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((reg) => {
        void reg.update().catch(() => {});
      })
      .catch(() => {
        // Ignore registration errors in restricted iframe sandboxes
      });
  });
}

export async function triggerNativePwaInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  if (!deferredPrompt) return 'unavailable';
  try {
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      isInstalledFlag = true;
      deferredPrompt = null;
      notify();
      return 'accepted';
    }
    return 'dismissed';
  } catch {
    return 'unavailable';
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });
}

async function renderIconCanvas(
  size: number,
  options: {
    name: string;
    primaryColor: string;
    accentColor: string;
    logoDataUrl: string | null;
    maskable: boolean;
  }
): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const primary = /^#[0-9a-f]{3,8}$/i.test(options.primaryColor) ? options.primaryColor : '#10b981';
  const accent = /^#[0-9a-f]{3,8}$/i.test(options.accentColor) ? options.accentColor : '#eab308';

  // Full-bleed solid/gradient background for maskable compliance
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, primary);
  grad.addColorStop(1, accent);
  ctx.fillStyle = options.maskable ? primary : '#ffffff';
  ctx.fillRect(0, 0, size, size);

  const safePad = options.maskable ? Math.round(size * 0.14) : 0;
  const drawSize = size - safePad * 2;

  if (options.logoDataUrl) {
    try {
      const img = await loadImage(options.logoDataUrl);
      ctx.save();
      if (!options.maskable) {
        const radius = size * 0.18;
        ctx.beginPath();
        ctx.roundRect(safePad, safePad, drawSize, drawSize, radius);
        ctx.clip();
      } else {
        ctx.beginPath();
        ctx.roundRect(safePad, safePad, drawSize, drawSize, drawSize * 0.18);
        ctx.clip();
      }
      // Cover-fit logo
      const scale = Math.max(drawSize / img.width, drawSize / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      const x = safePad + (drawSize - w) / 2;
      const y = safePad + (drawSize - h) / 2;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(safePad, safePad, drawSize, drawSize);
      ctx.drawImage(img, x, y, w, h);
      ctx.restore();
      return canvas.toDataURL('image/png');
    } catch {
      // Fall through to crisp monogram PNG
    }
  }

  // Fallback high-contrast monogram icon
  ctx.fillStyle = grad;
  if (options.maskable) {
    ctx.fillRect(0, 0, size, size);
  } else {
    ctx.beginPath();
    ctx.roundRect(0, 0, size, size, size * 0.22);
    ctx.fill();
  }
  const letter = (options.name.trim().charAt(0) || 'A').toUpperCase();
  ctx.fillStyle = '#04110b';
  ctx.font = `900 ${Math.round(drawSize * 0.56)}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, size / 2, size / 2 + size * 0.02);
  return canvas.toDataURL('image/png');
}

export function applyManifestToDocument(opts: {
  manifestUrl: string;
  appleIconUrl?: string;
  shortName: string;
  themeColor: string;
  title: string;
}): void {
  const manifestLink =
    (document.getElementById('ms-dynamic-manifest') as HTMLLinkElement | null) ||
    document.querySelector('link[rel="manifest"]');
  if (manifestLink && opts.manifestUrl) {
    manifestLink.setAttribute('href', opts.manifestUrl);
  }

  const appleIcon =
    (document.getElementById('ms-apple-touch-icon') as HTMLLinkElement | null) ||
    document.querySelector('link[rel="apple-touch-icon"]');
  if (appleIcon && opts.appleIconUrl) {
    appleIcon.setAttribute('href', opts.appleIconUrl);
  }

  const appleTitle = document.getElementById('ms-apple-title') as HTMLMetaElement | null;
  if (appleTitle) appleTitle.setAttribute('content', opts.shortName);

  const themeMeta = document.getElementById('ms-theme-color') as HTMLMetaElement | null;
  if (themeMeta) themeMeta.setAttribute('content', opts.themeColor);

  document.title = opts.title;
}

export interface DynamicManifestResult {
  appId: string;
  appUrl: string;
  manifestUrl: string;
  manifestObject: Record<string, unknown>;
  icon192Png: string;
  icon512Png: string;
  iconMaskablePng: string;
  shortName: string;
}

/**
 * Generates compliant 192px, 512px (any), and 512px (maskable padded) PNG icons
 * from the user's exact Company Name & Uploaded Logo, registers them with the server
 * under a shareable /?app_id=... route for real HTTPS WebAPK fetching, and updates
 * index.html's active manifest & icons.
 */
export async function applyDynamicCompanyManifest(params: {
  appId?: string;
  companyName: string;
  description: string;
  primaryColor: string;
  accentColor: string;
  themeMode: 'dark' | 'light' | 'glass';
  logoDataUrl: string | null;
  html?: string;
}): Promise<DynamicManifestResult> {
  const name = params.companyName.trim() || 'My Company App';
  const shortName = name.slice(0, 12);
  const bg = params.themeMode === 'light' ? '#ffffff' : '#060a14';
  const themeColor = /^#[0-9a-f]{3,8}$/i.test(params.primaryColor)
    ? params.primaryColor
    : '#10b981';

  const [icon192Png, icon512Png, iconMaskablePng] = await Promise.all([
    renderIconCanvas(192, {
      name,
      primaryColor: themeColor,
      accentColor: params.accentColor,
      logoDataUrl: params.logoDataUrl,
      maskable: false,
    }),
    renderIconCanvas(512, {
      name,
      primaryColor: themeColor,
      accentColor: params.accentColor,
      logoDataUrl: params.logoDataUrl,
      maskable: false,
    }),
    renderIconCanvas(512, {
      name,
      primaryColor: themeColor,
      accentColor: params.accentColor,
      logoDataUrl: params.logoDataUrl,
      maskable: true,
    }),
  ]);

  let appId = params.appId?.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || `app_${Date.now().toString(36)}`;
  let appUrl = `/?app_id=${appId}`;
  let manifestUrl = '';
  let resolvedIcon192 = icon192Png || '/pwa-192x192.png';
  let resolvedIcon512 = icon512Png || '/pwa-512x512.png';
  let resolvedMaskable = iconMaskablePng || '/pwa-maskable-512x512.png';

  try {
    const res = await fetch('/api/pwa/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        appId,
        name,
        shortName,
        description: params.description.trim() || `${name} mobile app`,
        themeColor,
        backgroundColor: bg,
        html: params.html || '',
        icon192: icon192Png,
        icon512: icon512Png,
        iconMaskable512: iconMaskablePng,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        appId?: string;
        appUrl?: string;
        manifestUrl?: string;
        icon192Url?: string;
        icon512Url?: string;
        iconMaskableUrl?: string;
      };
      if (data.appId) appId = data.appId;
      if (data.appUrl) appUrl = data.appUrl;
      if (data.manifestUrl) {
        manifestUrl = data.manifestUrl;
        if (data.icon192Url) resolvedIcon192 = data.icon192Url;
        if (data.icon512Url) resolvedIcon512 = data.icon512Url;
        if (data.iconMaskableUrl) resolvedMaskable = data.iconMaskableUrl;
      }
    }
  } catch {
    // Fallback to Blob manifest below
  }

  const manifestObject = {
    id: appUrl,
    name,
    short_name: shortName,
    description: params.description.trim() || `${name} mobile app`,
    start_url: appUrl,
    scope: '/',
    display: 'standalone',
    background_color: bg,
    theme_color: themeColor,
    icons: [
      { src: resolvedIcon192, sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: resolvedIcon512, sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: resolvedMaskable, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };

  if (!manifestUrl) {
    if (currentManifestBlobUrl) URL.revokeObjectURL(currentManifestBlobUrl);
    const blob = new Blob([JSON.stringify(manifestObject, null, 2)], {
      type: 'application/manifest+json',
    });
    currentManifestBlobUrl = URL.createObjectURL(blob);
    manifestUrl = currentManifestBlobUrl;
  }

  applyManifestToDocument({
    manifestUrl,
    appleIconUrl: icon192Png || resolvedIcon192,
    shortName,
    themeColor,
    title: `${name} — App Preview`,
  });

  return {
    appId,
    appUrl,
    manifestUrl,
    manifestObject,
    icon192Png,
    icon512Png,
    iconMaskablePng,
    shortName,
  };
}
