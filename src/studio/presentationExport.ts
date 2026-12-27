export type SlideTextSize = 'sm' | 'md' | 'lg' | 'xl';
export type SlideTextAlign = 'left' | 'center' | 'right';
export type SlideDecorativeType =
  | 'none'
  | 'orbs'
  | 'grid'
  | 'stripes'
  | 'corner-accent'
  | 'frame'
  | 'wave';

export interface SlideTextElement {
  id: string;
  text: string;
  xPct: number; // 0-100
  yPct: number; // 0-100
  size: SlideTextSize;
  color: string;
  bold: boolean;
  align: SlideTextAlign;
  bgPill: boolean;
}

export interface PresentationSlide {
  id: string;
  imageUrl: string;
  imageAlt: string;
  bgStyle?: string;
  accentColor?: string;
  decorative?: SlideDecorativeType;
  texts: SlideTextElement[];
}

export interface TopicPhoto {
  id: string;
  url: string;
  thumbUrl: string;
  title: string;
  source: 'openverse' | 'wikipedia' | 'wikimedia' | 'fallback';
}

function escapeHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cleanFileTitle(raw: string): string {
  return raw
    .replace(/^File:/i, '')
    .replace(/\.[a-zA-Z0-9]+$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 54);
}

/**
 * Generates an inline SVG gradient poster fallback so even offline or blocked
 * external photo hosts never leave a broken image tile inside the deck.
 */
export function buildTopicPosterDataUrl(topic: string, index: number): string {
  const palettes = [
    ['#0f172a', '#0ea5e9', '#10b981'],
    ['#1e1b4b', '#8b5cf6', '#ec4899'],
    ['#064e3b', '#14b8a6', '#eab308'],
    ['#1f2937', '#f59e0b', '#ef4444'],
    ['#0c4a6e', '#38bdf8', '#a78bfa'],
    ['#312e81', '#6366f1', '#22d3ee'],
  ];
  const [c1, c2, c3] = palettes[index % palettes.length];
  const safe = escapeHtml((topic || 'Slide').trim().slice(0, 32));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="55%" stop-color="${c2}"/>
        <stop offset="100%" stop-color="${c3}"/>
      </linearGradient>
    </defs>
    <rect width="1280" height="720" fill="url(#g)"/>
    <circle cx="${240 + (index * 180) % 820}" cy="${160 + (index * 95) % 420}" r="220" fill="rgba(255,255,255,0.09)"/>
    <circle cx="${980 - (index * 140) % 700}" cy="${560 - (index * 70) % 300}" r="180" fill="rgba(0,0,0,0.16)"/>
    <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="rgba(255,255,255,0.88)" font-family="system-ui,-apple-system,sans-serif" font-size="64" font-weight="800" letter-spacing="-1">${safe}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function buildPosterFallbackPhotos(query: string, count = 6): TopicPhoto[] {
  const clean = query.trim() || 'Slide';
  return Array.from({ length: count }, (_, idx) => {
    const dataUrl = buildTopicPosterDataUrl(`${clean}`, idx);
    return {
      id: `poster-${idx}-${clean.slice(0, 8)}`,
      url: dataUrl,
      thumbUrl: dataUrl,
      title: `${clean} · Theme ${idx + 1}`,
      source: 'fallback' as const,
    };
  });
}

/**
 * Reliable multi-source photo search via server-side `/api/photos/search`
 * (Openverse + Wikipedia PageImages + Wikimedia fallback), with direct Openverse
 * CORS fallback and crisp SVG gradient poster cards so search never fails or stays blank.
 */
export async function searchTopicPhotos(query: string): Promise<TopicPhoto[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const results: TopicPhoto[] = [];
  const seen = new Set<string>();
  const addPhoto = (p: TopicPhoto) => {
    if (results.length >= 16) return;
    if (!p.url || !p.thumbUrl) return;
    const key = p.url.split('?')[0].toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    results.push(p);
  };

  // 1) Primary: server-side aggregated Openverse + Wikipedia + Wikimedia endpoint
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 9000);
    const res = await fetch(`/api/photos/search?q=${encodeURIComponent(trimmed)}`, {
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as { photos?: TopicPhoto[] };
      if (Array.isArray(data.photos)) {
        data.photos.forEach(addPhoto);
      }
    }
  } catch {
    // Fall through to direct browser Openverse call
  }

  // 2) Direct CORS-safe Openverse fallback if server route returned fewer than 4 photos
  if (results.length < 4) {
    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 6500);
      const ovUrl =
        'https://api.openverse.org/v1/images/?' +
        new URLSearchParams({ q: trimmed, page_size: '12' }).toString();
      const res = await fetch(ovUrl, { signal: controller.signal });
      window.clearTimeout(timer);
      if (res.ok) {
        const json = (await res.json()) as {
          results?: Array<{ id?: string; title?: string; url?: string; thumbnail?: string }>;
        };
        for (const item of json.results || []) {
          if (!item.url || !/^https:\/\//i.test(item.url)) continue;
          const lower = item.url.toLowerCase();
          if (/\.(svg|gif|pdf)(\?|$)/.test(lower)) continue;
          addPhoto({
            id: `ov-dir-${item.id || results.length}`,
            url: item.url,
            thumbUrl: item.thumbnail || item.url,
            title: cleanFileTitle(item.title || trimmed) || trimmed,
            source: 'openverse',
          });
        }
      }
    } catch {
      // Fall through to styled poster cards
    }
  }

  // 3) Guarantee never-empty results with crisp inline themed cards
  if (results.length === 0) {
    return buildPosterFallbackPhotos(trimmed, 6);
  }

  return results;
}

const FONT_SIZE_CSS: Record<SlideTextSize, string> = {
  sm: 'clamp(14px, 1.9vw, 22px)',
  md: 'clamp(19px, 2.8vw, 32px)',
  lg: 'clamp(25px, 3.8vw, 46px)',
  xl: 'clamp(32px, 5vw, 62px)',
};

/**
 * Generates a self-contained, offline-playable HTML5 auto-playing slideshow file
 * containing every slide image, positioned/styled text overlay, smooth transitions,
 * Play/Pause, Prev/Next, keyboard arrows, Spacebar toggle, and progress bar.
 */
export function buildStandalonePresentationHtml(
  deckTitle: string,
  slides: PresentationSlide[]
): string {
  const safeTitle = escapeHtml(deckTitle.trim() || 'Presentation');
  const activeSlides = slides.length > 0 ? slides : [];

function buildDecorativeHtml(type: SlideDecorativeType | undefined, accent = '#10b981'): string {
  const safeAccent = /^#[0-9a-f]{3,8}$/i.test(accent) ? accent : '#10b981';
  switch (type) {
    case 'orbs':
      return `<div style="position:absolute;top:-12%;right:-8%;width:38%;height:60%;border-radius:999px;background:${safeAccent};opacity:0.18;filter:blur(56px);pointer-events:none"></div><div style="position:absolute;bottom:-16%;left:-8%;width:34%;height:54%;border-radius:999px;background:#eab308;opacity:0.12;filter:blur(56px);pointer-events:none"></div>`;
    case 'grid':
      return `<div style="position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,0.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.06) 1px,transparent 1px);background-size:48px 48px;pointer-events:none"></div>`;
    case 'stripes':
      return `<div style="position:absolute;inset:0;background:repeating-linear-gradient(-45deg,transparent,transparent 28px,rgba(255,255,255,0.04) 28px,rgba(255,255,255,0.04) 30px);pointer-events:none"></div>`;
    case 'corner-accent':
      return `<div style="position:absolute;top:0;left:0;width:100%;height:6px;background:${safeAccent};opacity:0.85;pointer-events:none"></div><div style="position:absolute;bottom:-12%;right:-6%;width:28%;height:48%;border-radius:36px;border:2px solid ${safeAccent};opacity:0.18;transform:rotate(12deg);pointer-events:none"></div>`;
    case 'frame':
      return `<div style="position:absolute;inset:4%;border:2px solid ${safeAccent};opacity:0.35;border-radius:18px;pointer-events:none"></div>`;
    case 'wave':
      return `<svg viewBox="0 0 1200 180" preserveAspectRatio="none" style="position:absolute;bottom:0;left:0;width:100%;height:26%;opacity:0.22;pointer-events:none"><path d="M0,90 C280,170 420,10 720,95 C960,160 1100,40 1200,80 L1200,180 L0,180 Z" fill="${safeAccent}"/></svg>`;
    default:
      return '';
  }
}

  const slidesMarkup = activeSlides
    .map((slide, idx) => {
      const hasImg = Boolean(slide.imageUrl);
      const bgStyle = slide.bgStyle
        ? `background:${escapeHtml(slide.bgStyle)};`
        : 'background:radial-gradient(circle at 30% 25%, #0f172a, #04070f 70%);';
      const imgMarkup = hasImg
        ? `<img class="slide-bg" src="${escapeHtml(slide.imageUrl)}" alt="${escapeHtml(slide.imageAlt || `Slide ${idx + 1}`)}" referrerpolicy="no-referrer" />`
        : `<div class="slide-blank" style="${bgStyle}"></div>`;
      const decorMarkup = buildDecorativeHtml(slide.decorative, slide.accentColor);

      const textMarkup = slide.texts
        .map((t) => {
          const pillStyle = t.bgPill
            ? 'background:rgba(4,7,15,0.68);backdrop-filter:blur(10px);padding:0.28em 0.62em;border-radius:14px;border:1px solid rgba(255,255,255,0.18);'
            : hasImg
            ? 'text-shadow:0 4px 24px rgba(0,0,0,0.72),0 2px 6px rgba(0,0,0,0.55);'
            : '';
          return `<div class="slide-text" style="left:${Math.max(4, Math.min(96, t.xPct))}%;top:${Math.max(4, Math.min(96, t.yPct))}%;font-size:${FONT_SIZE_CSS[t.size]};color:${escapeHtml(t.color)};font-weight:${t.bold ? '800' : '500'};text-align:${t.align};${pillStyle}">${escapeHtml(t.text).replace(/\n/g, '<br/>')}</div>`;
        })
        .join('\n');

      return `<section class="slide${idx === 0 ? ' active' : ''}" data-idx="${idx}" style="${bgStyle}">
        ${imgMarkup}
        ${hasImg ? '<div class="slide-vignette"></div>' : ''}
        ${decorMarkup}
        <div class="slide-overlay">${textMarkup}</div>
      </section>`;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 100%; height: 100%; overflow: hidden;
      background: #04070f; color: #f8fafc;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }
    .stage { position: fixed; inset: 0; background: #04070f; }
    .slide {
      position: absolute; inset: 0;
      opacity: 0; transform: scale(1.04);
      pointer-events: none;
      transition: opacity 0.85s ease, transform 5s ease-out;
    }
    .slide.active { opacity: 1; transform: scale(1); pointer-events: auto; z-index: 2; }
    .slide-bg { width: 100%; height: 100%; object-fit: cover; display: block; }
    .slide-blank { width: 100%; height: 100%; background: radial-gradient(circle at 30% 25%, #0f172a, #04070f 70%); }
    .slide-vignette {
      position: absolute; inset: 0; pointer-events: none;
      background: linear-gradient(180deg, rgba(4,7,15,0.22) 0%, rgba(4,7,15,0.08) 40%, rgba(4,7,15,0.52) 100%);
    }
    .slide-overlay { position: absolute; inset: 0; pointer-events: none; }
    .slide-text {
      position: absolute; transform: translate(-50%, -50%);
      max-width: 84vw; line-height: 1.18; letter-spacing: -0.02em;
      white-space: pre-wrap; word-break: break-word;
    }
    .progress-track {
      position: fixed; top: 0; left: 0; right: 0; height: 4px;
      background: rgba(255,255,255,0.14); z-index: 30;
    }
    .progress-fill {
      height: 100%; width: 0%;
      background: linear-gradient(90deg, #10b981, #eab308);
      transition: width 0.35s ease;
    }
    .topbar {
      position: fixed; top: 14px; left: 18px; right: 18px; z-index: 25;
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
      pointer-events: none;
    }
    .badge {
      pointer-events: auto;
      padding: 7px 14px; border-radius: 999px;
      background: rgba(6,10,20,0.68); border: 1px solid rgba(255,255,255,0.18);
      backdrop-filter: blur(12px); font-size: 13px; font-weight: 600;
      color: #f8fafc;
    }
    .dock {
      position: fixed; bottom: 22px; left: 50%; transform: translateX(-50%); z-index: 25;
      display: flex; align-items: center; gap: 10px;
      padding: 8px 14px; border-radius: 999px;
      background: rgba(6,10,20,0.74); border: 1px solid rgba(255,255,255,0.2);
      backdrop-filter: blur(16px); box-shadow: 0 18px 48px rgba(0,0,0,0.45);
    }
    button.ctrl {
      border: 1px solid rgba(255,255,255,0.2); background: rgba(255,255,255,0.08);
      color: #f8fafc; border-radius: 999px; padding: 8px 16px;
      font-size: 13px; font-weight: 700; cursor: pointer;
      transition: background 0.15s ease, transform 0.15s ease;
    }
    button.ctrl:hover { background: rgba(255,255,255,0.2); }
    button.ctrl.primary {
      background: linear-gradient(135deg, #10b981, #eab308);
      color: #04110b; border: none;
    }
    .counter {
      font-size: 13px; font-weight: 700; font-variant-numeric: tabular-nums;
      color: #e2e8f0; padding: 0 6px; white-space: nowrap;
    }
  </style>
</head>
<body>
  <div class="progress-track"><div class="progress-fill" id="progress"></div></div>
  <div class="topbar">
    <div class="badge">${safeTitle}</div>
    <div class="badge" id="status">Auto-Playing</div>
  </div>
  <main class="stage" id="stage">
    ${slidesMarkup}
  </main>
  <div class="dock">
    <button class="ctrl" id="prevBtn" type="button">← Prev</button>
    <button class="ctrl primary" id="playBtn" type="button">Pause</button>
    <button class="ctrl" id="nextBtn" type="button">Next →</button>
    <span class="counter" id="counter">1 / ${Math.max(1, activeSlides.length)}</span>
  </div>
  <script>
    (() => {
      const slides = Array.from(document.querySelectorAll('.slide'));
      const counter = document.getElementById('counter');
      const progress = document.getElementById('progress');
      const playBtn = document.getElementById('playBtn');
      const status = document.getElementById('status');
      let idx = 0;
      let playing = true;
      let timer = null;
      const INTERVAL = 4200;

      function render() {
        if (!slides.length) return;
        slides.forEach((s, i) => s.classList.toggle('active', i === idx));
        counter.textContent = (idx + 1) + ' / ' + slides.length;
        progress.style.width = (((idx + 1) / slides.length) * 100) + '%';
      }

      function next() {
        if (!slides.length) return;
        idx = (idx + 1) % slides.length;
        render();
      }

      function prev() {
        if (!slides.length) return;
        idx = (idx - 1 + slides.length) % slides.length;
        render();
      }

      function restartTimer() {
        if (timer) clearInterval(timer);
        if (playing && slides.length > 1) {
          timer = setInterval(next, INTERVAL);
        }
      }

      function togglePlay() {
        playing = !playing;
        playBtn.textContent = playing ? 'Pause' : 'Play';
        status.textContent = playing ? 'Auto-Playing' : 'Paused';
        restartTimer();
      }

      document.getElementById('nextBtn').addEventListener('click', () => { next(); restartTimer(); });
      document.getElementById('prevBtn').addEventListener('click', () => { prev(); restartTimer(); });
      playBtn.addEventListener('click', togglePlay);

      window.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') { next(); restartTimer(); }
        else if (e.key === 'ArrowLeft') { prev(); restartTimer(); }
        else if (e.key === ' ') { e.preventDefault(); togglePlay(); }
      });

      render();
      restartTimer();
    })();
  </script>
</body>
</html>`;
}
