import { generateSmartFallback } from './smartFallback';

export type PreviewStyleTheme =
  | 'default'
  | 'cyber-neon'
  | 'luxury-gold'
  | 'clean-minimal'
  | 'glass-dark';

const HOST_APP_FINGERPRINTS = [
  'ai website studio · create & explore',
  'authloginpage',
  '/src/main.tsx',
  'multi_studio_theme_v1',
  'multi studio',
];

/**
 * Returns true if the supplied HTML looks like the host MULTI STUDIO SPA
 * (for example, a Vercel rewrite fallback or login screen) rather than a
 * standalone generated website.
 */
export function isHostAppHtml(html: string): boolean {
  if (!html || typeof html !== 'string') return false;
  const lower = html.toLowerCase();

  if (lower.includes('<div id="root">') || lower.includes("<div id='root'>")) {
    return true;
  }
  if (lower.includes('welcome back') && lower.includes('continue with google')) {
    return true;
  }
  if (HOST_APP_FINGERPRINTS.some((fp) => lower.includes(fp))) {
    return true;
  }
  return false;
}

function buildThemeStyleOverride(theme: PreviewStyleTheme): string {
  switch (theme) {
    case 'cyber-neon':
      return `
<style data-ms-theme="cyber-neon">
  :root { color-scheme: dark; }
  html, body {
    background: radial-gradient(circle at 20% 0%, #10193a 0%, #050814 55%, #04050c 100%) !important;
    color: #e2f5ff !important;
  }
  header, nav, footer, section, article, aside, main {
    border-color: rgba(34, 211, 238, 0.28) !important;
  }
  header, nav {
    background: rgba(5, 10, 24, 0.86) !important;
    backdrop-filter: blur(16px) !important;
  }
  section, main, footer {
    background-color: transparent !important;
    background-image: none !important;
  }
  h1, h2, h3, h4 {
    color: #ecfeff !important;
    text-shadow: 0 0 22px rgba(34, 211, 238, 0.32);
  }
  p, li, span, label, summary {
    color: #c7e2f2;
  }
  [class*="bg-white"], [class*="bg-slate-50"], [class*="bg-slate-100"], [class*="bg-gray-50"] {
    background: rgba(11, 18, 40, 0.82) !important;
    color: #e2f5ff !important;
    border-color: rgba(34, 211, 238, 0.26) !important;
    box-shadow: 0 0 24px rgba(34, 211, 238, 0.08) !important;
  }
  button, a[class*="rounded"], [role="button"] {
    border-color: rgba(56, 189, 248, 0.45) !important;
  }
  button[type="submit"], a[class*="bg-blue"], a[class*="bg-indigo"], a[class*="bg-slate-900"], a[class*="bg-emerald"] {
    background: linear-gradient(135deg, #06b6d4, #a855f7) !important;
    color: #030712 !important;
    box-shadow: 0 0 26px rgba(34, 211, 238, 0.4) !important;
  }
  input, textarea, select {
    background: rgba(6, 11, 28, 0.9) !important;
    color: #ecfeff !important;
    border-color: rgba(34, 211, 238, 0.35) !important;
  }
</style>`;

    case 'luxury-gold':
      return `
<style data-ms-theme="luxury-gold">
  :root { color-scheme: dark; }
  html, body {
    background: radial-gradient(circle at 80% 0%, #241c0e 0%, #0b0a08 55%, #060605 100%) !important;
    color: #f8f1e1 !important;
  }
  header, nav {
    background: rgba(12, 10, 7, 0.9) !important;
    border-color: rgba(212, 175, 55, 0.32) !important;
    backdrop-filter: blur(16px) !important;
  }
  section, main, footer {
    background-color: transparent !important;
    background-image: none !important;
    border-color: rgba(212, 175, 55, 0.2) !important;
  }
  h1, h2, h3, h4 {
    color: #fdf2c6 !important;
    letter-spacing: -0.02em;
  }
  p, li, label, summary {
    color: #ded2b6;
  }
  [class*="bg-white"], [class*="bg-slate-50"], [class*="bg-slate-100"], [class*="bg-gray-50"] {
    background: rgba(20, 17, 12, 0.88) !important;
    color: #f8f1e1 !important;
    border-color: rgba(212, 175, 55, 0.28) !important;
  }
  button[type="submit"], a[class*="bg-blue"], a[class*="bg-indigo"], a[class*="bg-slate-900"], a[class*="bg-emerald"] {
    background: linear-gradient(135deg, #d4af37, #f5e29f) !important;
    color: #141008 !important;
    box-shadow: 0 10px 26px rgba(212, 175, 55, 0.28) !important;
  }
  input, textarea, select {
    background: rgba(14, 12, 8, 0.92) !important;
    color: #fdf6e3 !important;
    border-color: rgba(212, 175, 55, 0.35) !important;
  }
</style>`;

    case 'clean-minimal':
      return `
<style data-ms-theme="clean-minimal">
  :root { color-scheme: light; }
  html, body {
    background: #fafafa !important;
    color: #111827 !important;
  }
  header, nav {
    background: rgba(255, 255, 255, 0.96) !important;
    border-color: #e5e7eb !important;
  }
  section, main, footer {
    background-image: none !important;
  }
  h1, h2, h3, h4 {
    color: #09090b !important;
    text-shadow: none !important;
  }
  [class*="bg-slate-900"], [class*="bg-indigo-600"], [class*="bg-blue-600"], [class*="bg-emerald-600"] {
    background: #111827 !important;
    color: #ffffff !important;
  }
  [class*="shadow-"] {
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04) !important;
  }
</style>`;

    case 'glass-dark':
      return `
<style data-ms-theme="glass-dark">
  :root { color-scheme: dark; }
  html, body {
    background: radial-gradient(circle at 18% 12%, #0f2933 0%, #070c16 48%, #04070e 100%) !important;
    color: #edf4ff !important;
  }
  header, nav {
    background: rgba(9, 14, 26, 0.72) !important;
    backdrop-filter: blur(22px) !important;
    border-color: rgba(255, 255, 255, 0.12) !important;
  }
  section, main, footer {
    background-color: transparent !important;
    background-image: none !important;
    border-color: rgba(255, 255, 255, 0.1) !important;
  }
  h1, h2, h3, h4 {
    color: #ffffff !important;
  }
  p, li, label, summary {
    color: #cbd5e1;
  }
  [class*="bg-white"], [class*="bg-slate-50"], [class*="bg-slate-100"], [class*="bg-gray-50"] {
    background: rgba(255, 255, 255, 0.06) !important;
    backdrop-filter: blur(18px) !important;
    color: #f8fafc !important;
    border-color: rgba(255, 255, 255, 0.14) !important;
  }
  input, textarea, select {
    background: rgba(15, 23, 42, 0.72) !important;
    color: #f8fafc !important;
    border-color: rgba(255, 255, 255, 0.18) !important;
  }
</style>`;

    case 'default':
    default:
      return '';
  }
}

/**
 * Injected right before </body> inside srcDoc so clicking any relative "/",
 * empty, hash "#section", or external link or submitting a plain form can
 * NEVER navigate the iframe back to the parent MULTI STUDIO SPA route.
 */
const IFRAME_NAVIGATION_GUARD = `
<script data-ms-preview-guard="1">
(function () {
  if (window.__msPreviewGuardInstalled) return;
  window.__msPreviewGuardInstalled = true;

  document.addEventListener('click', function (e) {
    var link = e.target && e.target.closest ? e.target.closest('a') : null;
    if (!link) return;
    var href = (link.getAttribute('href') || '').trim();
    if (!href || href === '#' || href === '#top') {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (href.charAt(0) === '#') {
      e.preventDefault();
      var targetId = href.slice(1);
      var target = document.getElementById(targetId) || document.querySelector('[name="' + targetId + '"]');
      if (target && target.scrollIntoView) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }
    if (href.charAt(0) === '/' || href.indexOf('mailto:') === 0 || href.indexOf('tel:') === 0) {
      e.preventDefault();
      return;
    }
    if (/^https?:\\/\\//i.test(href)) {
      e.preventDefault();
      link.setAttribute('rel', 'noopener noreferrer');
    } else if (!/^javascript:/i.test(href)) {
      e.preventDefault();
    }
  }, true);

  document.addEventListener('submit', function (e) {
    var form = e.target;
    if (!form || form.tagName !== 'FORM') return;
    var action = (form.getAttribute('action') || '').trim();
    if (!action || action === '#' || action.charAt(0) === '/' || /^https?:\\/\\//i.test(action)) {
      e.preventDefault();
    }
  }, false);
})();
</script>`;

function injectBeforeTag(html: string, tag: '</head>' | '</body>', snippet: string): string {
  if (!snippet) return html;
  const regex = new RegExp(tag, 'i');
  if (regex.test(html)) {
    return html.replace(regex, `${snippet}\n${tag}`);
  }
  return tag === '</head>' ? `${snippet}\n${html}` : `${html}\n${snippet}`;
}

function ensureCompleteHtmlDocument(rawHtml: string, title: string): string {
  const trimmed = rawHtml.trim();
  if (/<!doctype\s+html/i.test(trimmed) || /<html[\s>]/i.test(trimmed)) {
    return trimmed;
  }
  const safeTitle = title.replace(/[<>]/g, '').trim() || 'Custom Website';
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-slate-50 text-slate-900 antialiased">
${trimmed}
</body>
</html>`;
}

/**
 * Ensures the HTML rendered inside the live preview iframe is ALWAYS a complete,
 * standalone website matching the user's request — never the host MULTI STUDIO app —
 * with optional theme overrides and an inline link/form navigation guard.
 */
export function sanitizeAndGuardWebsiteHtml(
  rawHtml: string,
  fallbackTitle: string,
  theme: PreviewStyleTheme = 'default'
): string {
  let html = (rawHtml || '').trim();
  if (!html || isHostAppHtml(html)) {
    const regenerated = generateSmartFallback(
      'website',
      fallbackTitle || 'Modern custom website'
    );
    html = regenerated.html;
  }

  let doc = ensureCompleteHtmlDocument(html, fallbackTitle || 'Custom Website');
  // Strip any previously injected theme/guard tags so switching themes stays crisp
  doc = doc.replace(/<style data-ms-theme="[^"]*">[\s\S]*?<\/style>/gi, '');
  doc = doc.replace(/<script data-ms-preview-guard="1">[\s\S]*?<\/script>/gi, '');

  const themeStyle = buildThemeStyleOverride(theme);
  if (themeStyle) {
    doc = injectBeforeTag(doc, '</head>', themeStyle);
  }
  doc = injectBeforeTag(doc, '</body>', IFRAME_NAVIGATION_GUARD);
  return doc;
}

export function downloadStandaloneHtml(title: string, html: string): void {
  const safeSlug =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 42) || 'website';
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeSlug}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
