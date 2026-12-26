import { CreationMode } from './types';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function titleCase(text: string): string {
  return text
    .trim()
    .split(/\s+/)
    .slice(0, 7)
    .map((w) => (w.length > 0 ? w[0].toUpperCase() + w.slice(1) : ''))
    .join(' ');
}

function cleanTopicTitle(rawPrompt: string, fallback: string): string {
  const cleaned = rawPrompt
    .replace(/\[.*?\]/g, ' ')
    .replace(/^(create|build|make|design|generate|write|launch|craft)\s+(a|an|the|me|my|new|modern|premium|responsive)?\s*/i, '')
    .replace(/\b(presentation|deck|slides|game|app|application|animation|scene|interactive|website|webpage|web page|site|landing page|homepage|with|and|that|for me)\b/gi, ' ')
    .replace(/^[\s:,-]+|[\s.,-]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length < 3) return fallback;
  return titleCase(cleaned).slice(0, 56);
}

function extractKeywords(rawPrompt: string, fallback: string[]): string[] {
  const stop = new Set([
    'a', 'an', 'the', 'and', 'or', 'for', 'with', 'about', 'that', 'this', 'from', 'into',
    'create', 'build', 'make', 'design', 'generate', 'write', 'interactive', 'modern',
    'presentation', 'deck', 'slides', 'slide', 'game', 'app', 'animation', 'scene', 'web',
    'html', 'html5', 'canvas', 'smooth', 'cool', 'sleek', 'real', 'using', 'based', 'topic',
  ]);
  const words = rawPrompt
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !stop.has(w));
  const unique = Array.from(new Set(words)).map((w) => w[0].toUpperCase() + w.slice(1));
  return unique.length >= 3 ? unique.slice(0, 6) : fallback;
}

function buildFallbackPresentation(prompt: string): { title: string; html: string } {
  const topic = cleanTopicTitle(prompt, 'Future Innovation Strategy');
  const safeTopic = escapeHtml(topic);
  const safePrompt = escapeHtml(prompt.trim() || topic);
  const kw = extractKeywords(prompt, ['Vision', 'Design', 'Execution', 'Impact', 'Growth', 'Scale']);
  const k1 = escapeHtml(kw[0] || 'Strategy');
  const k2 = escapeHtml(kw[1] || 'Experience');
  const k3 = escapeHtml(kw[2] || 'Systems');
  const k4 = escapeHtml(kw[3] || 'Momentum');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${safeTopic} — Presentation</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: 100%; height: 100%; overflow: hidden; background: #060914; color: #f8fafc; font-family: system-ui, -apple-system, BlinkMacSystemFont, sans-serif; }
  .bg-orb { position: fixed; border-radius: 999px; filter: blur(90px); pointer-events: none; z-index: 0; opacity: 0.35; }
  .orb-1 { width: 420px; height: 420px; background: #0ea5e9; top: -120px; left: -100px; }
  .orb-2 { width: 380px; height: 380px; background: #8b5cf6; bottom: -100px; right: -80px; }
  .progress { position: fixed; top: 0; left: 0; height: 3px; background: linear-gradient(90deg, #22d3ee, #a78bfa, #fbbf24); z-index: 40; transition: width 0.3s ease; }
  .deck { position: relative; width: 100%; height: calc(100% - 62px); z-index: 2; }
  .slide { position: absolute; inset: 0; padding: clamp(24px, 6vw, 68px); display: flex; flex-direction: column; justify-content: center; opacity: 0; transform: translateX(40px) scale(0.985); pointer-events: none; transition: opacity 0.35s ease, transform 0.35s cubic-bezier(0.16, 1, 0.3, 1); overflow-y: auto; }
  .slide.active { opacity: 1; transform: translateX(0) scale(1); pointer-events: auto; }
  .kicker { font-size: 12px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: #22d3ee; margin-bottom: 14px; }
  h1 { font-size: clamp(30px, 5.2vw, 58px); line-height: 1.07; letter-spacing: -0.03em; max-width: 820px; margin-bottom: 18px; }
  h2 { font-size: clamp(24px, 3.8vw, 42px); line-height: 1.14; letter-spacing: -0.025em; max-width: 780px; margin-bottom: 16px; }
  p.lead { font-size: clamp(14px, 1.8vw, 18px); line-height: 1.65; color: #cbd5e1; max-width: 680px; }
  .grad { background: linear-gradient(90deg, #22d3ee, #a78bfa, #fbbf24); -webkit-background-clip: text; background-clip: text; color: transparent; }
  .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(185px, 1fr)); gap: 14px; margin-top: 26px; max-width: 900px; }
  .card { background: rgba(15, 23, 42, 0.68); border: 1px solid rgba(148, 163, 184, 0.2); backdrop-filter: blur(16px); border-radius: 14px; padding: 20px; }
  .card h3 { font-size: 16px; color: #f8fafc; margin-bottom: 6px; }
  .card p { font-size: 13px; line-height: 1.55; color: #94a3b8; }
  .stat { font-size: clamp(26px, 3.8vw, 40px); font-weight: 800; font-variant-numeric: tabular-nums; margin-bottom: 4px; }
  .timeline { display: grid; gap: 12px; margin-top: 22px; max-width: 760px; }
  .step { display: flex; gap: 14px; align-items: flex-start; padding: 14px 18px; border-radius: 12px; background: rgba(15, 23, 42, 0.65); border: 1px solid rgba(148, 163, 184, 0.16); }
  .num { font-weight: 800; color: #fbbf24; font-variant-numeric: tabular-nums; min-width: 28px; }
  .bar { position: fixed; bottom: 0; left: 0; right: 0; height: 62px; padding: 0 20px; display: flex; align-items: center; justify-content: space-between; gap: 12px; background: rgba(6, 9, 20, 0.9); border-top: 1px solid rgba(148, 163, 184, 0.15); z-index: 30; backdrop-filter: blur(12px); }
  .count { font-size: 13px; font-weight: 600; color: #cbd5e1; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .dots { display: flex; gap: 6px; align-items: center; }
  .dot { width: 8px; height: 8px; border-radius: 99px; border: none; background: rgba(148, 163, 184, 0.3); cursor: pointer; transition: all 0.2s ease; }
  .dot.active { width: 22px; background: #22d3ee; }
  .nav-btns { display: flex; gap: 8px; }
  button.ctrl { background: rgba(15, 23, 42, 0.9); color: #f8fafc; border: 1px solid rgba(148, 163, 184, 0.25); border-radius: 8px; padding: 8px 14px; font-size: 12.5px; font-weight: 600; cursor: pointer; transition: border-color 0.15s ease, color 0.15s ease; }
  button.ctrl:hover { border-color: #22d3ee; color: #22d3ee; }
  .overview { position: fixed; inset: 0; z-index: 50; background: rgba(4, 7, 15, 0.94); padding: 28px; display: none; flex-direction: column; gap: 18px; overflow-y: auto; }
  .overview.open { display: flex; }
  .ov-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 14px; }
  .ov-tile { text-align: left; background: rgba(15, 23, 42, 0.8); border: 1px solid rgba(148, 163, 184, 0.22); border-radius: 12px; padding: 16px; color: #f8fafc; cursor: pointer; }
  .ov-tile:hover, .ov-tile.active { border-color: #22d3ee; }
  @media (max-width: 600px) { .dots { display: none; } }
</style>
</head>
<body>
<div class="bg-orb orb-1"></div>
<div class="bg-orb orb-2"></div>
<div class="progress" id="progress"></div>

<main class="deck" id="deck">
  <section class="slide active" data-label="Title">
    <div class="kicker">01 · Executive Overview</div>
    <h1><span class="grad">${safeTopic}</span></h1>
    <p class="lead">An interactive multi-slide presentation exploring core opportunities, strategic pillars, measurable outcomes, and execution roadmap tailored to: ${safePrompt}.</p>
    <div class="cards" style="max-width:600px;">
      <div class="card"><h3>Focus</h3><p>${k1} &amp; ${k2}</p></div>
      <div class="card"><h3>Format</h3><p>7 Interactive Slides · Keyboard &amp; Touch</p></div>
    </div>
  </section>

  <section class="slide" data-label="Context">
    <div class="kicker">02 · The Challenge</div>
    <h2>Why <span class="grad">${safeTopic}</span> matters right now.</h2>
    <p class="lead">Rapid shifts across technology and audience expectations demand faster clarity, smarter workflows, and sharper decision-making.</p>
    <div class="cards">
      <div class="card"><div class="stat" style="color:#22d3ee;">3.4x</div><p>Faster iteration when teams unify ${k1.toLowerCase()} with clear visual storytelling.</p></div>
      <div class="card"><div class="stat" style="color:#a78bfa;">68%</div><p>Decision-makers prefer concise interactive narratives over static documents.</p></div>
      <div class="card"><div class="stat" style="color:#fbbf24;">24/7</div><p>Always-ready digital accessibility across desktop and mobile devices.</p></div>
    </div>
  </section>

  <section class="slide" data-label="Core Pillars">
    <div class="kicker">03 · Strategic Pillars</div>
    <h2>Three foundations driving ${safeTopic}.</h2>
    <div class="cards">
      <div class="card"><h3 style="color:#22d3ee;">01. ${k1}</h3><p>Establish strong fundamentals, clean structure, and measurable goals before scaling complexity.</p></div>
      <div class="card"><h3 style="color:#a78bfa;">02. ${k2}</h3><p>Prioritize intuitive design, responsiveness, and seamless user engagement on every screen.</p></div>
      <div class="card"><h3 style="color:#fbbf24;">03. ${k3}</h3><p>Build reliable workflows that adapt cleanly as requirements evolve and adoption grows.</p></div>
    </div>
  </section>

  <section class="slide" data-label="Workflow">
    <div class="kicker">04 · System Blueprint</div>
    <h2>How the architecture flows end to end.</h2>
    <svg viewBox="0 0 760 150" style="width:100%;max-width:780px;margin-top:20px;background:rgba(15,23,42,0.55);border:1px solid rgba(148,163,184,0.18);border-radius:14px;padding:12px;">
      <rect x="20" y="42" width="150" height="66" rx="12" fill="rgba(34,211,238,0.14)" stroke="#22d3ee" stroke-width="1.6"/>
      <text x="95" y="72" text-anchor="middle" fill="#e2e8f0" font-size="14" font-weight="700">Discover</text>
      <text x="95" y="92" text-anchor="middle" fill="#94a3b8" font-size="11">${k1}</text>
      <line x1="170" y1="75" x2="215" y2="75" stroke="#64748b" stroke-width="2"/>
      <polygon points="215,75 206,69 206,81" fill="#22d3ee"/>
      <rect x="215" y="42" width="150" height="66" rx="12" fill="rgba(167,139,250,0.14)" stroke="#a78bfa" stroke-width="1.6"/>
      <text x="290" y="72" text-anchor="middle" fill="#e2e8f0" font-size="14" font-weight="700">Design</text>
      <text x="290" y="92" text-anchor="middle" fill="#94a3b8" font-size="11">${k2}</text>
      <line x1="365" y1="75" x2="410" y2="75" stroke="#64748b" stroke-width="2"/>
      <polygon points="410,75 401,69 401,81" fill="#a78bfa"/>
      <rect x="410" y="42" width="150" height="66" rx="12" fill="rgba(251,191,36,0.14)" stroke="#fbbf24" stroke-width="1.6"/>
      <text x="485" y="72" text-anchor="middle" fill="#e2e8f0" font-size="14" font-weight="700">Build</text>
      <text x="485" y="92" text-anchor="middle" fill="#94a3b8" font-size="11">${k3}</text>
      <line x1="560" y1="75" x2="605" y2="75" stroke="#64748b" stroke-width="2"/>
      <polygon points="605,75 596,69 596,81" fill="#fbbf24"/>
      <rect x="605" y="42" width="135" height="66" rx="12" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="1.6"/>
      <text x="672" y="72" text-anchor="middle" fill="#e2e8f0" font-size="14" font-weight="700">Scale</text>
      <text x="672" y="92" text-anchor="middle" fill="#94a3b8" font-size="11">${k4}</text>
    </svg>
    <p class="lead" style="margin-top:18px;">Each stage produces a validated milestone so stakeholders see tangible progress immediately.</p>
  </section>

  <section class="slide" data-label="Impact Metrics">
    <div class="kicker">05 · Projected Outcomes</div>
    <h2>Key benchmarks and momentum targets.</h2>
    <div class="cards">
      <div class="card"><div class="stat" style="color:#22d3ee;">+140%</div><p>Engagement lift from interactive experiences and focused clarity.</p></div>
      <div class="card"><div class="stat" style="color:#a78bfa;">-52%</div><p>Reduction in repetitive setup time across core phases.</p></div>
      <div class="card"><div class="stat" style="color:#fbbf24;">99.9%</div><p>Target reliability across modern browsers and mobile viewports.</p></div>
      <div class="card"><div class="stat" style="color:#38bdf8;">4 wk</div><p>Initial launch sprint from alignment to live prototype.</p></div>
    </div>
  </section>

  <section class="slide" data-label="Roadmap">
    <div class="kicker">06 · Action Plan</div>
    <h2>Execution roadmap for the next 90 days.</h2>
    <div class="timeline">
      <div class="step"><span class="num">01</span><div><strong>Days 1–30 · Foundation</strong><div style="font-size:13px;color:#94a3b8;margin-top:3px;">Finalize core requirements around ${k1.toLowerCase()} and validate early concepts with users.</div></div></div>
      <div class="step"><span class="num">02</span><div><strong>Days 31–60 · Interactive Launch</strong><div style="font-size:13px;color:#94a3b8;margin-top:3px;">Ship responsive builds integrating ${k2.toLowerCase()} and ${k3.toLowerCase()} feedback loops.</div></div></div>
      <div class="step"><span class="num">03</span><div><strong>Days 61–90 · Scale &amp; Optimize</strong><div style="font-size:13px;color:#94a3b8;margin-top:3px;">Double down on highest-performing metrics and expand adoption across new channels.</div></div></div>
    </div>
  </section>

  <section class="slide" data-label="Closing">
    <div class="kicker">07 · Next Steps</div>
    <h1>Ready to move forward with <span class="grad">${safeTopic}</span>?</h1>
    <p class="lead">Use Left / Right arrow keys, swipe on mobile, or open the Overview grid to revisit any slide and share this deck as standalone HTML.</p>
    <div class="cards" style="max-width:520px;">
      <div class="card"><h3 style="color:#22d3ee;">Action</h3><p>Confirm priority milestones and kick off Phase 1.</p></div>
      <div class="card"><h3 style="color:#fbbf24;">Review</h3><p>Press O or click Overview to jump between slides.</p></div>
    </div>
  </section>
</main>

<div class="overview" id="overview">
  <div style="display:flex;justify-content:space-between;align-items:center;">
    <strong style="font-size:18px;">Slide Overview · ${safeTopic}</strong>
    <button class="ctrl" id="closeOv">Close</button>
  </div>
  <div class="ov-grid" id="ovGrid"></div>
</div>

<footer class="bar">
  <div class="count" id="count">1 / 7</div>
  <div class="dots" id="dots"></div>
  <div class="nav-btns">
    <button class="ctrl" id="ovBtn">Overview</button>
    <button class="ctrl" id="prev">Previous</button>
    <button class="ctrl" id="next">Next</button>
  </div>
</footer>

<script>
(() => {
  const slides = Array.from(document.querySelectorAll('.slide'));
  const count = document.getElementById('count');
  const progress = document.getElementById('progress');
  const dotsWrap = document.getElementById('dots');
  const overview = document.getElementById('overview');
  const ovGrid = document.getElementById('ovGrid');
  let idx = 0;

  slides.forEach((s, i) => {
    const dot = document.createElement('button');
    dot.className = 'dot';
    dot.setAttribute('aria-label', 'Slide ' + (i + 1));
    dot.addEventListener('click', () => go(i));
    dotsWrap.appendChild(dot);

    const tile = document.createElement('button');
    tile.className = 'ov-tile';
    tile.innerHTML = '<div style="font-size:11px;color:#22d3ee;margin-bottom:4px;">Slide ' + (i + 1) + '</div><div style="font-weight:600;font-size:14px;">' + (s.dataset.label || 'Slide') + '</div>';
    tile.addEventListener('click', () => { go(i); overview.classList.remove('open'); });
    ovGrid.appendChild(tile);
  });

  const dots = Array.from(dotsWrap.querySelectorAll('.dot'));
  const tiles = Array.from(ovGrid.querySelectorAll('.ov-tile'));

  function go(n) {
    idx = (n + slides.length) % slides.length;
    slides.forEach((s, i) => s.classList.toggle('active', i === idx));
    dots.forEach((d, i) => d.classList.toggle('active', i === idx));
    tiles.forEach((t, i) => t.classList.toggle('active', i === idx));
    count.textContent = (idx + 1) + ' / ' + slides.length;
    progress.style.width = ((idx + 1) / slides.length) * 100 + '%';
  }

  document.getElementById('prev').addEventListener('click', () => go(idx - 1));
  document.getElementById('next').addEventListener('click', () => go(idx + 1));
  document.getElementById('ovBtn').addEventListener('click', () => overview.classList.toggle('open'));
  document.getElementById('closeOv').addEventListener('click', () => overview.classList.remove('open'));

  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); go(idx + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(idx - 1); }
    if (e.key === 'Escape') overview.classList.remove('open');
    if (e.key.toLowerCase() === 'o') overview.classList.toggle('open');
  });

  let sx = 0;
  window.addEventListener('touchstart', (e) => sx = e.touches[0].clientX, { passive: true });
  window.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - sx;
    if (Math.abs(dx) > 50) go(dx < 0 ? idx + 1 : idx - 1);
  }, { passive: true });

  go(0);
})();
</script>
</body>
</html>`;
  return { title: `${topic} — Presentation`, html };
}

function buildFallbackAnimation(prompt: string): { title: string; html: string } {
  const topic = cleanTopicTitle(prompt, 'Kinetic Particle Field');
  const safeTopic = escapeHtml(topic);
  const lower = prompt.toLowerCase();
  const modeHint = lower.includes('wave') || lower.includes('aurora')
    ? 'waves'
    : lower.includes('galaxy') || lower.includes('vortex') || lower.includes('space')
    ? 'vortex'
    : 'constellation';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${safeTopic}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: 100%; height: 100%; overflow: hidden; background: #050811; color: #f8fafc; font-family: system-ui, -apple-system, sans-serif; }
  canvas { display: block; width: 100%; height: 100%; touch-action: none; }
  .badge { position: fixed; top: 16px; left: 16px; font-size: 13px; color: #cbd5e1; background: rgba(9, 14, 28, 0.72); border: 1px solid rgba(148, 163, 184, 0.2); border-radius: 10px; padding: 8px 14px; backdrop-filter: blur(12px); pointer-events: none; }
  .dock { position: fixed; bottom: 16px; left: 50%; transform: translateX(-50%); display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 10px; padding: 10px 14px; border-radius: 14px; background: rgba(9, 14, 28, 0.84); border: 1px solid rgba(148, 163, 184, 0.22); backdrop-filter: blur(14px); max-width: calc(100vw - 24px); }
  button { background: rgba(30, 41, 59, 0.85); color: #e2e8f0; border: 1px solid rgba(148, 163, 184, 0.24); border-radius: 8px; padding: 7px 12px; font-size: 12px; font-weight: 600; cursor: pointer; }
  button:hover, button.active { border-color: #22d3ee; color: #22d3ee; background: rgba(34, 211, 238, 0.12); }
  label { display: flex; align-items: center; gap: 6px; font-size: 12px; color: #94a3b8; }
  input[type=range] { accent-color: #22d3ee; width: 92px; }
</style>
</head>
<body>
<div class="badge"><strong style="color:#fff;">${safeTopic}</strong> · Move mouse or touch to interact</div>
<canvas id="c"></canvas>
<div class="dock">
  <button id="playBtn">Pause</button>
  <button data-mode="constellation" class="${modeHint === 'constellation' ? 'active' : ''}">Particles</button>
  <button data-mode="waves" class="${modeHint === 'waves' ? 'active' : ''}">Aurora Waves</button>
  <button data-mode="vortex" class="${modeHint === 'vortex' ? 'active' : ''}">Galaxy Vortex</button>
  <button id="palBtn">Switch Palette</button>
  <label>Speed <input id="spd" type="range" min="0.2" max="2.8" step="0.1" value="1" /></label>
</div>
<script>
(() => {
  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, dpr = 1, playing = true, speed = 1, mode = '${modeHint}', pal = 0, t = 0;
  const palettes = [
    ['#22d3ee', '#a78bfa', '#fbbf24'],
    ['#34d399', '#38bdf8', '#f472b6'],
    ['#fb923c', '#f43f5e', '#facc15']
  ];
  const ptr = { x: 0.5, y: 0.5 };

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  window.addEventListener('pointermove', (e) => { ptr.x = e.clientX / w; ptr.y = e.clientY / h; });
  document.getElementById('playBtn').addEventListener('click', (e) => {
    playing = !playing;
    e.target.textContent = playing ? 'Pause' : 'Play';
  });
  document.getElementById('spd').addEventListener('input', (e) => speed = Number(e.target.value));
  document.getElementById('palBtn').addEventListener('click', () => pal = (pal + 1) % palettes.length);
  document.querySelectorAll('[data-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      mode = btn.dataset.mode;
      document.querySelectorAll('[data-mode]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  const particles = Array.from({ length: 130 }, (_, i) => ({
    x: Math.random() * w, y: Math.random() * h,
    vx: (Math.random() - 0.5) * 1.4, vy: (Math.random() - 0.5) * 1.4,
    r: 1.8 + Math.random() * 2.8,
    ang: Math.random() * Math.PI * 2,
    dist: 24 + Math.random() * Math.min(w, h) * 0.42,
    ci: i % 3
  }));

  function frame() {
    if (playing) t += 0.016 * speed;
    const cols = palettes[pal];
    ctx.fillStyle = mode === 'vortex' ? 'rgba(5,8,17,0.18)' : 'rgba(5,8,17,0.28)';
    ctx.fillRect(0, 0, w, h);

    const mx = ptr.x * w, my = ptr.y * h;

    if (mode === 'waves') {
      for (let layer = 0; layer < 5; layer++) {
        ctx.beginPath();
        const baseY = h * (0.28 + layer * 0.11);
        for (let x = 0; x <= w + 16; x += 16) {
          const pull = Math.exp(-Math.pow((x - mx) / 220, 2)) * (my - baseY) * 0.32;
          const y = baseY + Math.sin(x * 0.008 + t * (1.2 + layer * 0.3) + layer) * 34 + Math.cos(x * 0.018 - t) * 16 + pull;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = cols[layer % 3];
        ctx.lineWidth = 2.6;
        ctx.shadowBlur = 18;
        ctx.shadowColor = cols[layer % 3];
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
    } else if (mode === 'vortex') {
      const cx = w * 0.5 + (mx - w * 0.5) * 0.25;
      const cy = h * 0.48 + (my - h * 0.48) * 0.25;
      for (const p of particles) {
        if (playing) p.ang += (0.006 + 18 / (p.dist + 20) * 0.018) * speed;
        const x = cx + Math.cos(p.ang) * p.dist;
        const y = cy + Math.sin(p.ang) * p.dist * 0.62;
        ctx.fillStyle = cols[p.ci];
        ctx.shadowBlur = 12;
        ctx.shadowColor = cols[p.ci];
        ctx.beginPath(); ctx.arc(x, y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.shadowBlur = 0;
    } else {
      for (const p of particles) {
        if (playing) {
          p.x += p.vx * speed; p.y += p.vy * speed;
          const dx = mx - p.x, dy = my - p.y, d = Math.hypot(dx, dy);
          if (d < 160 && d > 1) { p.x -= dx / d * 0.8; p.y -= dy / d * 0.8; }
          if (p.x < 0 || p.x > w) p.vx *= -1;
          if (p.y < 0 || p.y > h) p.vy *= -1;
        }
        ctx.fillStyle = cols[p.ci];
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.lineWidth = 0.7;
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j += 2) {
          const a = particles[i], b = particles[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 105) {
            ctx.strokeStyle = cols[a.ci];
            ctx.globalAlpha = (1 - d / 105) * 0.32;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
</script>
</body>
</html>`;
  return { title: topic, html };
}

function buildCalculatorApp(title: string): string {
  const safe = escapeHtml(title);
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/><title>${safe}</title>
<style>
*{box-sizing:border-box;margin:0;padding:0;}
body{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px;background:radial-gradient(circle at top,#131d36,#060912);color:#f8fafc;font-family:system-ui,-apple-system,sans-serif;}
.calc{width:100%;max-width:360px;background:rgba(13,19,34,0.88);border:1px solid rgba(148,163,184,0.22);border-radius:20px;padding:20px;box-shadow:0 24px 60px rgba(0,0,0,0.5);}
.top{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;font-size:13px;color:#94a3b8;}
.screen{background:#070b14;border:1px solid rgba(148,163,184,0.16);border-radius:14px;padding:16px;text-align:right;margin-bottom:14px;}
.expr{font-size:13px;color:#94a3b8;min-height:18px;word-break:break-all;}
.res{font-size:32px;font-weight:700;font-variant-numeric:tabular-nums;color:#22d3ee;margin-top:4px;word-break:break-all;}
.keys{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;}
button{height:52px;border-radius:12px;border:1px solid rgba(148,163,184,0.18);background:rgba(30,41,59,0.75);color:#f1f5f9;font-size:17px;font-weight:600;cursor:pointer;}
button:hover{border-color:#22d3ee;}
button.op{color:#a78bfa;background:rgba(139,92,246,0.15);}
button.eq{background:linear-gradient(90deg,#22d3ee,#8b5cf6);color:#050811;border:none;font-weight:800;}
button.clr{color:#fda4af;background:rgba(244,63,94,0.12);}
.hist{margin-top:14px;max-height:90px;overflow-y:auto;font-size:12px;color:#94a3b8;border-top:1px solid rgba(148,163,184,0.12);padding-top:10px;}
</style></head><body>
<div class="calc">
  <div class="top"><span>${safe}</span><span>Keyboard Ready</span></div>
  <div class="screen"><div class="expr" id="expr"></div><div class="res" id="res">0</div></div>
  <div class="keys" id="keys">
    <button class="clr" data-v="C">C</button><button class="op" data-v="(">(</button><button class="op" data-v=")">)</button><button class="op" data-v="/">÷</button>
    <button data-v="7">7</button><button data-v="8">8</button><button data-v="9">9</button><button class="op" data-v="*">×</button>
    <button data-v="4">4</button><button data-v="5">5</button><button data-v="6">6</button><button class="op" data-v="-">−</button>
    <button data-v="1">1</button><button data-v="2">2</button><button data-v="3">3</button><button class="op" data-v="+">+</button>
    <button data-v="0">0</button><button data-v=".">.</button><button class="clr" data-v="BS">⌫</button><button class="eq" data-v="=">=</button>
  </div>
  <div class="hist" id="hist">Recent calculations appear here.</div>
</div>
<script>
(() => {
  let expr = '';
  const hist = [];
  const exprEl = document.getElementById('expr');
  const resEl = document.getElementById('res');
  const histEl = document.getElementById('hist');
  function safeEval(s){
    if(!/^[0-9+\\-*/().\\s]+$/.test(s)) throw new Error('Invalid');
    return Function('"use strict"; return (' + s + ')')();
  }
  function update(){ exprEl.textContent = expr; }
  function press(v){
    if(v==='C'){ expr=''; resEl.textContent='0'; update(); return; }
    if(v==='BS'){ expr=expr.slice(0,-1); update(); return; }
    if(v==='='){
      if(!expr) return;
      try {
        const out = Number(safeEval(expr));
        if(!Number.isFinite(out)) throw new Error('Err');
        const fmt = Math.round(out * 1e8) / 1e8;
        hist.unshift(expr + ' = ' + fmt);
        histEl.innerHTML = hist.slice(0,5).map(h=>'<div>'+h+'</div>').join('');
        resEl.textContent = fmt;
        expr = String(fmt);
      } catch { resEl.textContent = 'Error'; }
      update(); return;
    }
    expr += v; update();
  }
  document.getElementById('keys').addEventListener('click',(e)=>{
    const b = e.target.closest('button'); if(b) press(b.dataset.v);
  });
  window.addEventListener('keydown',(e)=>{
    if(/^[0-9+\\-*/().]$/.test(e.key)) press(e.key);
    else if(e.key==='Enter') press('=');
    else if(e.key==='Backspace') press('BS');
    else if(e.key==='Escape') press('C');
  });
})();
</script></body></html>`;
}

function buildTimerApp(title: string): string {
  const safe = escapeHtml(title);
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/><title>${safe}</title>
<style>
*{box-sizing:border-box;margin:0;padding:0;}
body{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px;background:#060912;color:#f8fafc;font-family:system-ui,-apple-system,sans-serif;}
.box{width:100%;max-width:400px;background:rgba(13,19,34,0.88);border:1px solid rgba(148,163,184,0.22);border-radius:22px;padding:28px;text-align:center;}
h1{font-size:20px;margin-bottom:18px;}
.presets{display:flex;gap:8px;justify-content:center;margin-bottom:22px;}
button{background:rgba(30,41,59,0.8);border:1px solid rgba(148,163,184,0.22);color:#e2e8f0;border-radius:10px;padding:9px 14px;font-size:13px;font-weight:600;cursor:pointer;}
button.active,button:hover{border-color:#22d3ee;color:#22d3ee;}
button.primary{background:linear-gradient(90deg,#22d3ee,#8b5cf6);color:#050811;border:none;padding:12px 26px;font-weight:800;}
.ring{position:relative;width:210px;height:210px;margin:0 auto 22px;}
.time{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:44px;font-weight:800;font-variant-numeric:tabular-nums;}
.actions{display:flex;gap:10px;justify-content:center;}
</style></head><body>
<div class="box">
  <h1>${safe}</h1>
  <div class="presets">
    <button class="active" data-min="25">Focus 25m</button>
    <button data-min="5">Break 5m</button>
    <button data-min="1">Sprint 1m</button>
  </div>
  <div class="ring">
    <svg width="210" height="210" viewBox="0 0 210 210">
      <circle cx="105" cy="105" r="92" fill="none" stroke="rgba(148,163,184,0.16)" stroke-width="10"/>
      <circle id="arc" cx="105" cy="105" r="92" fill="none" stroke="#22d3ee" stroke-width="10" stroke-linecap="round" stroke-dasharray="578" stroke-dashoffset="0" transform="rotate(-90 105 105)"/>
    </svg>
    <div class="time" id="time">25:00</div>
  </div>
  <div class="actions">
    <button class="primary" id="startBtn">Start</button>
    <button id="resetBtn">Reset</button>
  </div>
</div>
<script>
(() => {
  let total = 25*60, left = total, timer = null;
  const arc = document.getElementById('arc'), timeEl = document.getElementById('time'), startBtn = document.getElementById('startBtn');
  function chime(){
    try { const ctx = new (window.AudioContext||window.webkitAudioContext)(); const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value=660; g.gain.setValueAtTime(0.12,ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+0.6);
      o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime+0.6); } catch {}
  }
  function render(){
    const m = Math.floor(left/60), s = left%60;
    timeEl.textContent = String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');
    arc.style.strokeDashoffset = String(578 * (1 - left / total));
  }
  document.querySelectorAll('[data-min]').forEach(b=>{
    b.addEventListener('click',()=>{
      clearInterval(timer); timer=null; startBtn.textContent='Start';
      document.querySelectorAll('[data-min]').forEach(x=>x.classList.remove('active')); b.classList.add('active');
      total = Number(b.dataset.min)*60; left = total; render();
    });
  });
  startBtn.addEventListener('click',()=>{
    if(timer){ clearInterval(timer); timer=null; startBtn.textContent='Resume'; return; }
    startBtn.textContent='Pause';
    timer = setInterval(()=>{
      if(left>0){ left--; render(); }
      else { clearInterval(timer); timer=null; startBtn.textContent='Done!'; chime(); }
    },1000);
  });
  document.getElementById('resetBtn').addEventListener('click',()=>{
    clearInterval(timer); timer=null; left=total; startBtn.textContent='Start'; render();
  });
  render();
})();
</script></body></html>`;
}

function buildNotesApp(title: string): string {
  const safe = escapeHtml(title);
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/><title>${safe}</title>
<style>
*{box-sizing:border-box;margin:0;padding:0;}
body{min-height:100vh;padding:20px;background:#070b14;color:#f1f5f9;font-family:system-ui,-apple-system,sans-serif;}
.wrap{max-width:760px;margin:0 auto;}
header{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-bottom:18px;}
h1{font-size:22px;}
input,textarea,select{width:100%;background:#0d1425;border:1px solid rgba(148,163,184,0.22);color:#f8fafc;border-radius:10px;padding:10px 12px;font-size:14px;outline:none;}
input:focus,textarea:focus{border-color:#22d3ee;}
.card{background:rgba(15,23,42,0.78);border:1px solid rgba(148,163,184,0.16);border-radius:14px;padding:16px;margin-bottom:16px;}
.row{display:flex;gap:10px;margin-top:10px;}
button{background:linear-gradient(90deg,#22d3ee,#8b5cf6);color:#050811;border:none;border-radius:10px;padding:10px 18px;font-weight:700;cursor:pointer;}
button.ghost{background:transparent;color:#94a3b8;border:1px solid rgba(148,163,184,0.25);padding:6px 10px;font-size:12px;}
button.ghost:hover{color:#fda4af;border-color:#f43f5e;}
.note{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding:14px;border-radius:12px;background:#0c1322;border:1px solid rgba(148,163,184,0.14);margin-bottom:10px;}
.done{opacity:0.55;text-decoration:line-through;}
</style></head><body>
<div class="wrap">
  <header><h1>${safe}</h1><input id="search" placeholder="Search items..." style="max-width:220px;" /></header>
  <form class="card" id="form">
    <input id="ntitle" placeholder="Task or note title..." required />
    <textarea id="nbody" rows="2" placeholder="Details or study notes (optional)..." style="margin-top:8px;"></textarea>
    <div class="row"><button type="submit">Add Item</button></div>
  </form>
  <div id="list"></div>
</div>
<script>
(() => {
  let items = JSON.parse(localStorage.getItem('ms_notes')||'null') || [
    { id:'1', title:'Review core project milestones', body:'Confirm scope and timeline before launch.', done:false },
    { id:'2', title:'Draft presentation slides', body:'Highlight outcomes with clear visuals.', done:true }
  ];
  const save = () => localStorage.setItem('ms_notes', JSON.stringify(items));
  const esc = (s) => s.replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  function render(){
    const q = document.getElementById('search').value.trim().toLowerCase();
    const filtered = items.filter(x => (x.title+' '+x.body).toLowerCase().includes(q));
    document.getElementById('list').innerHTML = filtered.length ? filtered.map(x =>
      '<div class="note"><div style="display:flex;gap:10px;align-items:flex-start;">' +
      '<input type="checkbox" style="width:18px;height:18px;margin-top:2px;" data-t="'+x.id+'" '+(x.done?'checked':'')+' />' +
      '<div class="'+(x.done?'done':'')+'"><div style="font-weight:600;font-size:14px;">'+esc(x.title)+'</div>' +
      (x.body?'<div style="font-size:12.5px;color:#94a3b8;margin-top:3px;">'+esc(x.body)+'</div>':'') +
      '</div></div><button class="ghost" data-d="'+x.id+'">Delete</button></div>'
    ).join('') : '<div style="color:#64748b;text-align:center;padding:20px;">No matching items yet.</div>';
    document.querySelectorAll('[data-t]').forEach(c=>c.addEventListener('change',()=>{
      items = items.map(x=>x.id===c.dataset.t?{...x,done:!x.done}:x); save(); render();
    }));
    document.querySelectorAll('[data-d]').forEach(b=>b.addEventListener('click',()=>{
      items = items.filter(x=>x.id!==b.dataset.d); save(); render();
    }));
  }
  document.getElementById('search').addEventListener('input',render);
  document.getElementById('form').addEventListener('submit',(e)=>{
    e.preventDefault();
    const t = document.getElementById('ntitle').value.trim();
    const b = document.getElementById('nbody').value.trim();
    if(!t) return;
    items.unshift({ id:String(Date.now()), title:t, body:b, done:false });
    document.getElementById('ntitle').value=''; document.getElementById('nbody').value='';
    save(); render();
  });
  render();
})();
</script></body></html>`;
}

function buildExpenseTrackerApp(title: string): string {
  const safe = escapeHtml(title);
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/><title>${safe}</title>
<style>
*{box-sizing:border-box;margin:0;padding:0;}
body{min-height:100vh;padding:20px;background:#070b14;color:#f1f5f9;font-family:system-ui,-apple-system,sans-serif;}
.wrap{max-width:860px;margin:0 auto;}
h1{font-size:22px;margin-bottom:4px;} .sub{font-size:13px;color:#94a3b8;margin-bottom:18px;}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-bottom:16px;}
.card{background:rgba(15,23,42,0.78);border:1px solid rgba(148,163,184,0.16);border-radius:14px;padding:16px;}
.val{font-size:24px;font-weight:700;font-variant-numeric:tabular-nums;margin-top:4px;}
.row{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;}
input,select{background:#0c1222;border:1px solid rgba(148,163,184,0.22);color:#f1f5f9;border-radius:8px;padding:9px 12px;font-size:13px;}
button{background:linear-gradient(90deg,#22d3ee,#8b5cf6);color:#050811;border:none;border-radius:8px;padding:9px 16px;font-weight:700;cursor:pointer;}
.item{display:flex;justify-content:space-between;align-items:center;padding:10px 12px;background:#0b1120;border:1px solid rgba(148,163,184,0.12);border-radius:10px;margin-bottom:8px;font-size:13px;}
.del{background:transparent;border:1px solid rgba(244,63,94,0.3);color:#fda4af;padding:4px 8px;border-radius:6px;font-size:11px;cursor:pointer;}
</style></head><body>
<div class="wrap">
  <h1>${safe}</h1><div class="sub">Interactive live tracker with automatic browser persistence</div>
  <div class="kpis">
    <div class="card"><div style="font-size:11px;color:#94a3b8;">TOTAL BUDGET</div><div class="val" style="color:#22d3ee;" id="tot">$2,000</div></div>
    <div class="card"><div style="font-size:11px;color:#94a3b8;">TOTAL SPENT</div><div class="val" style="color:#a78bfa;" id="sp">$0</div></div>
    <div class="card"><div style="font-size:11px;color:#94a3b8;">REMAINING</div><div class="val" style="color:#fbbf24;" id="rm">$2,000</div></div>
  </div>
  <div class="card">
    <form class="row" id="f">
      <input id="nm" placeholder="Description" required style="flex:1;min-width:140px;" />
      <select id="ct"><option>Product</option><option>Ops</option><option>Marketing</option><option>Personal</option></select>
      <input id="am" type="number" min="1" placeholder="Amount" required style="width:110px;" />
      <button type="submit">Add Entry</button>
    </form>
    <div id="ls"></div>
  </div>
</div>
<script>
(() => {
  const budget = 2000;
  let rows = JSON.parse(localStorage.getItem('ms_exp')||'null') || [
    {id:'1',name:'Cloud Hosting',cat:'Ops',amt:120},
    {id:'2',name:'Design Assets',cat:'Product',amt:240}
  ];
  const fmt = n => '$' + Math.round(n).toLocaleString();
  const esc = s => s.replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  function render(){
    const spent = rows.reduce((s,r)=>s+Number(r.amt),0);
    document.getElementById('sp').textContent = fmt(spent);
    document.getElementById('rm').textContent = fmt(budget - spent);
    document.getElementById('ls').innerHTML = rows.map(r =>
      '<div class="item"><div><strong>'+esc(r.name)+'</strong> <span style="color:#94a3b8;">· '+r.cat+'</span></div>' +
      '<div style="display:flex;align-items:center;gap:10px;"><span>'+fmt(r.amt)+'</span><button class="del" data-id="'+r.id+'">Remove</button></div></div>'
    ).join('');
    document.querySelectorAll('.del').forEach(b=>b.addEventListener('click',()=>{
      rows = rows.filter(x=>x.id!==b.dataset.id); localStorage.setItem('ms_exp',JSON.stringify(rows)); render();
    }));
  }
  document.getElementById('f').addEventListener('submit',e=>{
    e.preventDefault();
    rows.unshift({id:String(Date.now()),name:document.getElementById('nm').value.trim(),cat:document.getElementById('ct').value,amt:Number(document.getElementById('am').value)});
    document.getElementById('nm').value=''; document.getElementById('am').value='';
    localStorage.setItem('ms_exp',JSON.stringify(rows)); render();
  });
  render();
})();
</script></body></html>`;
}

function buildFallbackApp(prompt: string): { title: string; html: string } {
  const lower = prompt.toLowerCase();
  const title = cleanTopicTitle(prompt, 'Interactive Studio App');
  if (/calc|math|scientific|equation/.test(lower)) {
    return { title, html: buildCalculatorApp(title) };
  }
  if (/timer|pomodoro|clock|stopwatch|countdown|focus/.test(lower)) {
    return { title, html: buildTimerApp(title) };
  }
  if (/note|todo|task|study|habit|planner|journal|checklist/.test(lower)) {
    return { title, html: buildNotesApp(title) };
  }
  return { title, html: buildExpenseTrackerApp(title) };
}

export function generateSmartFallback(
  mode: CreationMode,
  prompt: string,
  currentCode?: string,
  remixLabel?: string
): { title: string; html: string } {
  // Handle instant remix transformations gracefully on existing code for non-game modes
  if (remixLabel && currentCode && /<\/body>/i.test(currentCode)) {
    const lower = remixLabel.toLowerCase();
    let injection = '';
    if (lower.includes('neon')) {
      injection = `<style>body{filter:saturate(1.22) contrast(1.06)!important;box-shadow:inset 0 0 90px rgba(34,211,238,0.16)!important;}button,.card,.box,.slide{border-color:rgba(34,211,238,0.45)!important;box-shadow:0 0 18px rgba(34,211,238,0.18)!important;}</style>`;
    } else if (lower.includes('visual')) {
      injection = `<style>body{background-image:radial-gradient(circle at 18% 12%,rgba(34,211,238,0.16),transparent 42%),radial-gradient(circle at 82% 88%,rgba(167,139,250,0.18),transparent 45%)!important;}button{transition:transform .16s ease,filter .16s ease!important;}button:hover{transform:translateY(-1px);filter:brightness(1.1);}</style>`;
    } else if (lower.includes('mobile')) {
      injection = `<style>button{min-height:42px!important;}input,select,textarea{font-size:16px!important;}</style>`;
    } else if (lower.includes('sound')) {
      injection = `<script>(()=>{let ac=null;document.addEventListener('click',()=>{try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=520;g.gain.setValueAtTime(0.06,ac.currentTime);g.gain.exponentialRampToValueAtTime(0.001,ac.currentTime+0.09);o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+0.09);}catch{}},true);})();</script>`;
    }
    if (injection) {
      return {
        title: `${cleanTopicTitle(prompt, mode.toUpperCase())} (${remixLabel})`,
        html: currentCode.replace(/<\/body>/i, `${injection}\n</body>`),
      };
    }
  }

  switch (mode) {
    case 'presentation':
      return buildFallbackPresentation(prompt);
    case 'animation':
      return buildFallbackAnimation(prompt);
    case 'app':
      return buildFallbackApp(prompt);
    case 'website': {
      const lower = prompt.toLowerCase();
      const rawTitle = cleanTopicTitle(prompt, 'Apex Horizon');
      const title = escapeHtml(rawTitle);

      const isGaming = /game|gaming|esport|arena|tournament|arcade|rpg|shooter|gamer|clan|leaderboard|steam|console/.test(lower);
      const isSaas = /saas|ai|startup|software|dashboard|analytics|cloud|crm|platform|automation|builder|fintech|crypto|api|b2b/.test(lower);
      const isBlog = /blog|magazine|journal|news|editorial|article|newsletter|podcast|guide|wiki|story|stories/.test(lower);
      const isBooking = /travel|hotel|resort|tour|flight|clinic|doctor|hospital|dental|salon|spa|gym|fitness|yoga|booking|reservation|real estate|property/.test(lower);
      const isEcommerce = /store|shop|ecom|commerce|product|cafe|coffee|bakery|restaurant|food|fashion|sneaker|buy|cart|watch|jewelry|perfume/.test(lower);
      const isEvent = /event|fest|summit|conference|hackathon|school|college|workshop|ticket|register|concert|competition|wedding/.test(lower);
      const isPortfolio = /portfolio|designer|developer|architect|photo|freelance|resume|cv|artist|creator|agency/.test(lower);

      const theme = isGaming
        ? {
            brandLabel: 'ESPORTS ARENA',
            primaryHex: '#7c3aed',
            accentFrom: '#7c3aed',
            accentTo: '#ec4899',
            pillBg: 'bg-purple-50 text-purple-700 border-purple-200',
            btnBg: 'bg-purple-600 hover:bg-purple-700 text-white',
            textAccent: 'text-purple-600',
            heroTitle: `${title} — Compete, Rank & Conquer`,
            heroSub: 'High-stakes community tournaments, live squad brackets, real-time leaderboards, and instant match lobbies built for competitive players.',
            ctaPrimary: 'Enter Arena',
            ctaSecondary: 'Register Squad',
            nav2: 'Tournaments',
            nav3: 'Players',
            stats: [
              ['84K+', 'Active Players'],
              ['₹12 Lakh', 'Monthly Prizes'],
              ['18ms', 'Avg Lobby Ping'],
            ],
            categories: ['All', 'Tournaments', 'Squads', 'Drops'],
            items: [
              { cat: 'Tournaments', name: 'Midnight Valor Championship', meta: '₹2,50,000 Prize', desc: '5v5 tactical elimination bracket featuring live casting, replay VODs, and verified anti-cheat lobbies.', badge: 'Live Now' },
              { cat: 'Squads', name: 'Ranked Duo Blitz Cup', meta: 'Sat · 08:00 PM', desc: 'Fast-paced 2v2 knockout rounds designed for rising duos aiming to break into the seasonal leaderboard.', badge: 'Open' },
              { cat: 'Drops', name: 'Founder Neon Loadout Pack', meta: 'Limited Season', desc: 'Exclusive cosmetic banner set, custom animated avatar frame, and priority scrim access.', badge: 'Rare' },
              { cat: 'Tournaments', name: 'Solo Arena Showdown', meta: 'Sun · 05:00 PM', desc: 'Pure mechanical skill gauntlet pitting 64 contenders head-to-head across rotating arena maps.', badge: 'Featured' },
              { cat: 'Squads', name: 'Pro Scrim Verification Hub', meta: 'Daily Lobbies', desc: 'Schedule balanced practice sets against top-ranked regional squads with automated score reporting.', badge: 'Verified' },
              { cat: 'Drops', name: 'Champion Trophy Emblem', meta: 'Season 04', desc: 'Earnable metallic profile crest awarded automatically to top 100 leaderboard finishers.', badge: 'Reward' },
            ],
            features: [
              ['Low-Latency Lobbies', 'Regional matchmaking nodes keep ping razor sharp so every clutch play lands cleanly.'],
              ['Instant Brackets', 'Automated seedings, live match updates, and dispute-free result verification inside seconds.'],
              ['Verified Leaderboards', 'Track seasonal ELO, win streaks, and MVP highlights across every tournament format.'],
            ],
            testimonials: [
              ['Vikram Joshi', 'Team Captain', 'Smoothest weekend tournament platform we have used — brackets updated live with zero delays.'],
              ['Tara Sen', 'Shoutcaster', 'Crisp layout on both desktop and phone so viewers never miss a match time or scoreline.'],
            ],
            faqs: [
              ['How do I register a squad?', 'Submit your team name and captain email in the form below to lock in a slot for the next bracket.'],
              ['Are solo players allowed?', 'Yes — join Solo Arena events directly or match with free agents in our daily scrim queue.'],
              ['How are prizes distributed?', 'Verified winners receive instant digital payouts and champion badges within 48 hours of finals.'],
            ],
          }
        : isSaas
        ? {
            brandLabel: 'CLOUD SAAS SUITE',
            primaryHex: '#2563eb',
            accentFrom: '#2563eb',
            accentTo: '#06b6d4',
            pillBg: 'bg-blue-50 text-blue-700 border-blue-200',
            btnBg: 'bg-blue-600 hover:bg-blue-700 text-white',
            textAccent: 'text-blue-600',
            heroTitle: `${title} — Automate Workflows at Scale`,
            heroSub: 'Ship faster with real-time operational telemetry, smart automation pipelines, collaborative workspaces, and enterprise-grade security built in.',
            ctaPrimary: 'Explore Platform',
            ctaSecondary: 'Book Live Demo',
            nav2: 'Modules',
            nav3: 'Customers',
            stats: [
              ['99.98%', 'Cloud Uptime'],
              ['3.8x', 'Faster Delivery'],
              ['4,200+', 'Teams Running'],
            ],
            categories: ['All', 'Automation', 'Analytics', 'Enterprise'],
            items: [
              { cat: 'Automation', name: 'Visual Flow Orchestrator', meta: 'No-Code Engine', desc: 'Connect triggers, approvals, and webhooks across your stack in minutes without brittle scripts.', badge: 'Popular' },
              { cat: 'Analytics', name: 'Live Revenue & Ops Pulse', meta: 'Real-Time Sync', desc: 'Track activation cohorts, cycle speed, and conversion bottlenecks inside one crisp command view.', badge: 'Insight' },
              { cat: 'Enterprise', name: 'Role-Based Access Control', meta: 'SOC 2 Ready', desc: 'Granular workspace permissions, SSO login, and immutable audit trails for growing organizations.', badge: 'Secure' },
              { cat: 'Automation', name: 'Smart Alert Routing', meta: 'Sub-Second', desc: 'Escalate high-priority incidents straight to the right owner with full diagnostic context attached.', badge: 'Core' },
              { cat: 'Analytics', name: 'Custom Executive Reports', meta: 'Scheduled PDF', desc: 'Deliver clean weekly KPI briefings straight to stakeholders without manual spreadsheet exports.', badge: 'New' },
              { cat: 'Enterprise', name: 'Dedicated API Sandbox', meta: 'REST + Webhooks', desc: 'Test integrations safely against versioned endpoints with automatic retry and rate dashboards.', badge: 'Dev Ready' },
            ],
            features: [
              ['Launch in Minutes', 'Guided templates and instant connectors eliminate weeks of manual onboarding setup.'],
              ['Unified Source of Truth', 'Keep engineering, product, and operations aligned on the same live numbers.'],
              ['Built for Growth', 'Scales seamlessly from a two-person founding sprint to global multi-region teams.'],
            ],
            testimonials: [
              ['Siddharth Rao', 'COO, Northstar Ops', 'Replaced four fragmented tools in one week and cut manual reporting hours by 70%.'],
              ['Neha Chatterjee', 'Head of Product', 'Every dashboard feels effortless on mobile and laptop — our leadership team checks it daily.'],
            ],
            faqs: [
              ['Is there a free starter plan?', 'Yes — teams can launch with full core automation workflows free before upgrading seats.'],
              ['Can we integrate our existing tools?', 'Connect CRM, messaging, database, and billing systems through native connectors or webhooks.'],
              ['How is customer data protected?', 'All traffic is encrypted in transit and at rest with strict workspace isolation and audit logs.'],
            ],
          }
        : isBlog
        ? {
            brandLabel: 'EDITORIAL JOURNAL',
            primaryHex: '#0f766e',
            accentFrom: '#0f766e',
            accentTo: '#0284c7',
            pillBg: 'bg-teal-50 text-teal-700 border-teal-200',
            btnBg: 'bg-teal-700 hover:bg-teal-800 text-white',
            textAccent: 'text-teal-700',
            heroTitle: `${title} — Sharp Ideas & Deep Dives`,
            heroSub: 'Independent essays, practical field guides, interviews with builders, and curated weekly briefings designed for curious readers.',
            ctaPrimary: 'Read Latest',
            ctaSecondary: 'Subscribe Free',
            nav2: 'Articles',
            nav3: 'Readers',
            stats: [
              ['38K+', 'Subscribers'],
              ['240+', 'Deep Guides'],
              ['Weekly', 'New Issues'],
            ],
            categories: ['All', 'Guides', 'Interviews', 'Opinion'],
            items: [
              { cat: 'Guides', name: 'Designing Interfaces That Feel Instant', meta: '8 min read', desc: 'Practical principles for perceived speed, micro-feedback, typography rhythm, and clean spacing.', badge: 'Editor Pick' },
              { cat: 'Interviews', name: 'Inside Small Teams Shipping Big Products', meta: '12 min read', desc: 'Founders share how ruthless focus and rapid prototyping beat bloated roadmaps every time.', badge: 'Featured' },
              { cat: 'Opinion', name: 'Why Calm Software Wins Long Term', meta: '6 min read', desc: 'Noise and clutter erode trust — here is how modern digital products win by doing less better.', badge: 'Trending' },
              { cat: 'Guides', name: 'The Practical Accessibility Checklist', meta: '10 min read', desc: 'Contrast ratios, keyboard flows, and mobile touch targets every launch should pass effortlessly.', badge: 'Playbook' },
              { cat: 'Interviews', name: 'Building Community Around Craft', meta: '9 min read', desc: 'Lessons from creators who turned niche weekly dispatches into thriving independent publications.', badge: 'Story' },
              { cat: 'Opinion', name: 'The Future of Browser-Native Creation', meta: '7 min read', desc: 'From design canvases to live interactive apps, the web tab is becoming the universal studio.', badge: 'Issue #42' },
            ],
            features: [
              ['Zero Filler Copy', 'Every piece is edited for clarity, real-world examples, and takeaways you can apply today.'],
              ['Built for Reading', 'Generous line height, calm palette, and instant filtering keep focus squarely on the writing.'],
              ['Weekly Digest', 'Get the top three essays and curated tools delivered cleanly every Sunday morning.'],
            ],
            testimonials: [
              ['Ishita Bose', 'Product Designer', 'The one publication I actually open the moment it hits my inbox each week.'],
              ['Arjun Patel', 'Software Engineer', 'Consistently practical writing without clickbait or recycled buzzwords.'],
            ],
            faqs: [
              ['How often do you publish?', 'New feature essays drop every week alongside curated short guides and builder interviews.'],
              ['Can I pitch a guest article?', 'Yes — send your topic outline and a short sample through the contact form below.'],
              ['Is the newsletter free?', 'Our weekly edition is completely free with one-click unsubscribe anytime.'],
            ],
          }
        : isBooking
        ? {
            brandLabel: 'RESERVATIONS & CARE',
            primaryHex: '#059669',
            accentFrom: '#059669',
            accentTo: '#0d9488',
            pillBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
            btnBg: 'bg-emerald-600 hover:bg-emerald-700 text-white',
            textAccent: 'text-emerald-600',
            heroTitle: `${title} — Effortless Booking & Experience`,
            heroSub: 'Browse curated packages, check live highlights, and lock in your personalized reservation with instant confirmation and dedicated host support.',
            ctaPrimary: 'Browse Packages',
            ctaSecondary: 'Book Now',
            nav2: 'Packages',
            nav3: 'Guest Reviews',
            stats: [
              ['9,400+', 'Happy Guests'],
              ['4.95 / 5', 'Service Rating'],
              ['24/7', 'Concierge'],
            ],
            categories: ['All', 'Signature', 'Weekend', 'Private'],
            items: [
              { cat: 'Signature', name: 'All-Inclusive Executive Escape', meta: 'From ₹6,999', desc: 'Curated full-day experience featuring priority check-in, guided sessions, and flexible rescheduling.', badge: 'Bestseller' },
              { cat: 'Weekend', name: 'Two-Day Recharge Retreat', meta: 'From ₹11,499', desc: 'Unwind with calm spaces, bespoke itinerary planning, complimentary meals, and late checkout.', badge: 'Popular' },
              { cat: 'Private', name: 'Tailored Group Reservation', meta: 'Custom Quote', desc: 'Dedicated coordinator, private venue access, and customized scheduling for families or teams.', badge: 'VIP' },
              { cat: 'Signature', name: 'Express First-Visit Session', meta: 'From ₹2,499', desc: 'Streamlined onboarding consultation with clear recommendations and take-home action plan.', badge: 'New' },
              { cat: 'Weekend', name: 'Sunrise Discovery Pass', meta: 'From ₹3,999', desc: 'Early-access experience designed to beat the crowds with refreshments and guided highlights.', badge: 'Limited' },
              { cat: 'Private', name: 'Annual Priority Membership', meta: 'Save 25%', desc: 'Unlimited priority booking slots, exclusive member rates, and complimentary guest passes.', badge: 'Value' },
            ],
            features: [
              ['Transparent Pricing', 'Clear package inclusions upfront with zero hidden booking surcharges at confirmation.'],
              ['Flexible Rescheduling', 'Plans change — adjust dates cleanly up to 24 hours before your scheduled slot.'],
              ['Dedicated Support', 'Real coordinators respond quickly to customize every detail before you arrive.'],
            ],
            testimonials: [
              ['Kavita Menon', 'Verified Guest', 'Booking took under two minutes and every single detail matched our request perfectly.'],
              ['Nikhil Gupta', 'Returning Client', 'Warm hospitality, spotless organization, and effortless communication from start to finish.'],
            ],
            faqs: [
              ['How quickly is my booking confirmed?', 'Instant confirmation is sent right after your inquiry with available dates and final details.'],
              ['Can I reschedule or cancel?', 'Yes — dates can be shifted free of charge up to 24 hours ahead of your appointment.'],
              ['Do you accommodate custom requests?', 'Share preferences, accessibility needs, or group size in the form and our team handles the rest.'],
            ],
          }
        : isEcommerce
        ? {
            brandLabel: 'CRAFTED GOODS',
            primaryHex: '#ea580c',
            accentFrom: '#ea580c',
            accentTo: '#f59e0b',
            pillBg: 'bg-orange-50 text-orange-700 border-orange-200',
            btnBg: 'bg-orange-600 hover:bg-orange-700 text-white',
            textAccent: 'text-orange-600',
            heroTitle: `${title} — Crafted for Everyday Moments`,
            heroSub: 'Small-batch quality, transparent sourcing, and express delivery built for modern customers who appreciate thoughtful design.',
            ctaPrimary: 'Shop Collection',
            ctaSecondary: 'Our Story',
            nav2: 'Collection',
            nav3: 'Reviews',
            stats: [
              ['14,800+', 'Orders Delivered'],
              ['4.9 / 5', 'Verified Rating'],
              ['48 hrs', 'Express Dispatch'],
            ],
            categories: ['All', 'Bestsellers', 'New Arrivals', 'Bundles'],
            items: [
              { cat: 'Bestsellers', name: 'Signature Ceramic Pour-Over', meta: '₹1,499', desc: 'Wheel-thrown matte stoneware engineered for balanced thermal retention and a crisp morning brew.', badge: 'Top Rated' },
              { cat: 'New Arrivals', name: 'Minimalist Travel Tumbler', meta: '₹1,199', desc: 'Double-wall insulated stainless vessel with a leak-proof ceramic interior lining.', badge: 'New' },
              { cat: 'Bundles', name: 'Weekend Starter Trio', meta: '₹2,799', desc: 'Three curated essentials packaged inside a reusable kraft gift box ready for gifting.', badge: 'Save 18%' },
              { cat: 'Bestsellers', name: 'Woven Linen Apron', meta: '₹1,850', desc: 'Stonewashed breathable linen with reinforced brass rivets and deep utility pockets.', badge: 'Popular' },
              { cat: 'New Arrivals', name: 'Precision Digital Scale', meta: '₹2,299', desc: '0.1g accuracy with built-in timer, hidden LED readout, and USB-C rechargeable cell.', badge: 'Limited' },
              { cat: 'Bundles', name: 'Host Table Gift Set', meta: '₹3,499', desc: 'Complete entertaining kit combining matte serveware, coasters, and tasting guide.', badge: 'Bundle' },
            ],
            features: [
              ['Direct Sourcing', 'Every item is crafted in partner studios with fair-wage guarantees and zero middleman markups.'],
              ['Plastic-Free Packing', 'Orders ship in recyclable kraft mailers protected by molded pulp inserts.'],
              ['30-Day Guarantee', 'Love what arrives or request a hassle-free exchange or refund within 30 days.'],
            ],
            testimonials: [
              ['Aarav Mehta', 'Mumbai', 'Packaging felt like unboxing a gallery piece and shipping reached us in under two days.'],
              ['Ananya Verma', 'Bengaluru', 'The craftsmanship is noticeably better than mass-market alternatives at twice the price.'],
            ],
            faqs: [
              ['How fast do orders ship?', 'In-stock orders dispatch within 24–48 hours with live tracking sent immediately to your inbox.'],
              ['Do you accept returns or exchanges?', 'Yes — unused items in original packaging can be exchanged or returned within 30 days of delivery.'],
              ['Are gift notes included?', 'Add a personalized message in the contact form or checkout note and we print it on recycled cotton card.'],
            ],
          }
        : isEvent
        ? {
            brandLabel: 'LIVE SUMMIT 2025',
            primaryHex: '#4f46e5',
            accentFrom: '#4f46e5',
            accentTo: '#0ea5e9',
            pillBg: 'bg-indigo-50 text-indigo-700 border-indigo-200',
            btnBg: 'bg-indigo-600 hover:bg-indigo-700 text-white',
            textAccent: 'text-indigo-600',
            heroTitle: `${title} — Where Builders & Minds Meet`,
            heroSub: 'A high-energy gathering uniting students, designers, founders, and engineers for live keynotes, hands-on sprints, and real showcases.',
            ctaPrimary: 'Reserve Seat',
            ctaSecondary: 'View Schedule',
            nav2: 'Schedule',
            nav3: 'Speakers',
            stats: [
              ['1,200+', 'Attendees'],
              ['28', 'Live Sessions'],
              ['₹5 Lakh', 'Prize Pool'],
            ],
            categories: ['All', 'Keynotes', 'Workshops', 'Finals'],
            items: [
              { cat: 'Keynotes', name: 'Opening Stage: Designing the Next Decade', meta: '09:30 AM · Main Hall', desc: 'How small creative teams blend AI tooling, craft, and bold storytelling to outpace legacy orgs.', badge: 'Main Stage' },
              { cat: 'Workshops', name: 'Zero-to-Live Web Sprint', meta: '11:15 AM · Lab A', desc: 'Hands-on session turning an idea into a responsive, deployed product inside 90 minutes.', badge: 'Interactive' },
              { cat: 'Finals', name: 'Rapid Prototype Pitch Arena', meta: '02:00 PM · Amphitheater', desc: 'Top finalists demo live working builds in front of judges for trophies and mentorship grants.', badge: 'Flagship' },
              { cat: 'Workshops', name: 'Interactive 3D & Motion Lab', meta: '03:45 PM · Studio B', desc: 'Learn camera lighting, micro-interactions, and responsive performance tricks for the web.', badge: 'Hands-on' },
              { cat: 'Keynotes', name: 'Building Products People Love', meta: '05:00 PM · Main Hall', desc: 'Real lessons on shipping under tight deadlines, gathering feedback, and polishing every edge.', badge: 'Featured' },
              { cat: 'Finals', name: 'Awards Night & Closing Showcase', meta: '06:30 PM · Courtyard', desc: 'Winner announcements, live music, community mixer, and photo wall with all finalists.', badge: 'Closing' },
            ],
            features: [
              ['Real Demos Only', 'Every speaker and finalist shows live running work instead of static slide decks.'],
              ['Mentor Office Hours', 'Book 1-on-1 feedback sessions with product designers, engineers, and industry judges.'],
              ['Verified Certificates', 'Registered attendees receive digital participation badges immediately after check-in.'],
            ],
            testimonials: [
              ['Riya Nair', 'Hackathon Winner', 'The workshops alone saved us weeks of guesswork and helped our team win first place.'],
              ['Kabir Sharma', 'Design Lead', 'Best-organized student and creator event we attended all year — crisp pacing from start to finish.'],
            ],
            faqs: [
              ['Who can participate?', 'Students, solo builders, designers, and teams of up to 4 are welcome across every track.'],
              ['What should I bring?', 'A laptop, charger, water bottle, and curiosity — high-speed Wi-Fi and power strips are provided.'],
              ['Are meals and kits included?', 'All pass holders receive lunch, coffee breaks, event badges, and welcome kits.'],
            ],
          }
        : isPortfolio
        ? {
            brandLabel: 'CREATIVE PORTFOLIO',
            primaryHex: '#0284c7',
            accentFrom: '#0284c7',
            accentTo: '#6366f1',
            pillBg: 'bg-sky-50 text-sky-700 border-sky-200',
            btnBg: 'bg-sky-600 hover:bg-sky-700 text-white',
            textAccent: 'text-sky-600',
            heroTitle: `${title} — Digital Craft & Interfaces`,
            heroSub: 'Designing fast, accessible, high-impact websites, apps, and interactive experiences that turn first-time visitors into loyal advocates.',
            ctaPrimary: 'View Selected Work',
            ctaSecondary: 'Start a Project',
            nav2: 'Projects',
            nav3: 'Testimonials',
            stats: [
              ['42+', 'Shipped Builds'],
              ['99/100', 'Speed Score'],
              ['6+ Yrs', 'Experience'],
            ],
            categories: ['All', 'Web Apps', 'Branding', 'UI/UX'],
            items: [
              { cat: 'Web Apps', name: 'PulseFlow Analytics Dashboard', meta: '2025 · Web App', desc: 'Real-time KPI command center built for distributed product teams with crisp dark/light theming.', badge: 'Case Study' },
              { cat: 'Branding', name: 'Solstice Roasters Identity', meta: '2024 · Brand', desc: 'Complete visual identity, packaging grid, typography system, and flagship storefront launch.', badge: 'Featured' },
              { cat: 'UI/UX', name: 'LearnPath Interactive Portal', meta: '2025 · UI/UX', desc: 'Student-first learning platform boosting course completion by 34% through clean progression.', badge: 'Impact' },
              { cat: 'Web Apps', name: 'Verve Booking Platform', meta: '2024 · Web App', desc: 'Instant scheduling flow with mobile-first availability pickers and automated confirmations.', badge: 'Live' },
              { cat: 'UI/UX', name: 'Atlas Design System', meta: '2025 · Design System', desc: 'Accessible component library with 60+ responsive tokens, docs, and Figma-to-code parity.', badge: 'System' },
              { cat: 'Branding', name: 'Kinetic Sports Campaign', meta: '2024 · Campaign', desc: 'High-energy launch microsite featuring animated product storytelling and live event drops.', badge: 'Launch' },
            ],
            features: [
              ['Strategy First', 'Clear information hierarchy and measurable goals guide every layout before a single pixel moves.'],
              ['Production Code', 'Clean, semantic HTML, modern Tailwind styling, and silky micro-interactions built for speed.'],
              ['Responsive Craft', 'Pixel-tuned across phones, tablets, and wide displays with accessible contrast ratios.'],
            ],
            testimonials: [
              ['Meera Kapoor', 'Founder, Solstice', 'Turned our rough brief into an unforgettable launch website in record time.'],
              ['Rohan Das', 'VP Product, PulseFlow', 'Rare combination of sharp visual taste and rock-solid engineering discipline.'],
            ],
            faqs: [
              ['Are you available for new commissions?', 'Yes — currently booking select design and web engineering engagements for the upcoming quarter.'],
              ['What is a typical project timeline?', 'Landing pages ship in 1–2 weeks; full interactive web apps typically launch in 3–6 weeks.'],
              ['Do you handle mobile responsiveness?', 'Every screen is designed and tested for mobile, tablet, and desktop from day one.'],
            ],
          }
        : {
            brandLabel: 'NEXT-GEN PLATFORM',
            primaryHex: '#2563eb',
            accentFrom: '#2563eb',
            accentTo: '#0ea5e9',
            pillBg: 'bg-blue-50 text-blue-700 border-blue-200',
            btnBg: 'bg-blue-600 hover:bg-blue-700 text-white',
            textAccent: 'text-blue-600',
            heroTitle: `${title} — Built for Speed & Clarity`,
            heroSub: 'A crisp, responsive digital experience crafted with intuitive workflows, modern typography, live interactive controls, and reliable performance.',
            ctaPrimary: 'Explore Showcase',
            ctaSecondary: 'Get in Touch',
            nav2: 'Showcase',
            nav3: 'Stories',
            stats: [
              ['50K+', 'Active Users'],
              ['99.9%', 'Uptime SLA'],
              ['4.9 / 5', 'Customer Score'],
            ],
            categories: ['All', 'Design', 'Performance', 'Launch'],
            items: [
              { cat: 'Design', name: 'Adaptive Layout Architecture', meta: 'Responsive Grid', desc: 'Fluid section geometry that feels effortless on phones, tablets, and widescreen desktops.', badge: 'Core' },
              { cat: 'Performance', name: 'Instant Interactive State', meta: 'Sub-100ms UI', desc: 'Crisp transitions, smart filter tabs, and smooth scroll flows powered by zero-bloat scripts.', badge: 'Fast' },
              { cat: 'Launch', name: 'One-Click Live Sharing', meta: 'Shareable Link', desc: 'Publish directly to a working link from Settings and showcase to judges or clients instantly.', badge: 'Live' },
              { cat: 'Design', name: 'Accessible Typography', meta: 'WCAG Ready', desc: 'Balanced line lengths, high-contrast palettes, and structured headings keep every reader engaged.', badge: 'Clean' },
              { cat: 'Performance', name: 'Smart Form Validation', meta: 'Real Feedback', desc: 'Instant inline confirmation messages and helpful guidance eliminate friction on every inquiry.', badge: 'Working' },
              { cat: 'Launch', name: 'Modular Section System', meta: 'Easy Remix', desc: 'Extend with extra cards, pricing tiers, or galleries anytime right from the Website chat panel.', badge: 'Flexible' },
            ],
            features: [
              ['Responsive by Default', 'Every navbar, grid, card, and modal adapts seamlessly from 360px mobile to 4K desktop displays.'],
              ['Interactive Controls', 'Working mobile menu, category filter tabs, quick-view modal, FAQ accordion, and feedback form.'],
              ['Authentic Copywriting', 'Written with purposeful, domain-relevant messaging — zero dummy filler or broken placeholders.'],
            ],
            testimonials: [
              ['Priya Malhotra', 'Product Director', 'We went from blank canvas to a competition-ready flagship site in a single session.'],
              ['Devansh Kulkarni', 'Tech Lead', 'Clean layout, snappy interactions, and zero clutter — it looked great on every judge laptop.'],
            ],
            faqs: [
              ['Can I customize colors and text?', 'Yes — simply type any edit request inside the right Chat panel to build an updated version live.'],
              ['Does the mobile menu work?', 'Every generated site includes a functional hamburger menu toggle and responsive touch spacing.'],
              ['How do I share this website?', 'Open Settings in the top bar and choose Publish to generate a live shareable link.'],
            ],
          };

      const itemCardsJson = JSON.stringify(theme.items).replace(/</g, '\\u003c');
      const categoriesHtml = theme.categories
        .map(
          (cat, i) =>
            `<button type="button" data-filter="${escapeHtml(cat)}" class="filter-btn px-4 py-2 rounded-full text-sm font-semibold border transition cursor-pointer ${
              i === 0
                ? 'active bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
            }">${escapeHtml(cat)}</button>`
        )
        .join('\n          ');

      const statsHtml = theme.stats
        .map(
          ([val, lbl]) => `
          <div class="rounded-2xl bg-white/80 backdrop-blur border border-slate-200/80 p-5 shadow-sm">
            <div class="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">${escapeHtml(val)}</div>
            <div class="text-xs font-semibold uppercase tracking-wider text-slate-500 mt-1">${escapeHtml(lbl)}</div>
          </div>`
        )
        .join('');

      const featuresHtml = theme.features
        .map(
          ([ft, fd], idx) => `
          <div class="group rounded-2xl bg-white border border-slate-200 p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
            <div class="w-11 h-11 rounded-xl flex items-center justify-center text-white font-bold text-sm mb-4" style="background:linear-gradient(135deg,${theme.accentFrom},${theme.accentTo})">0${idx + 1}</div>
            <h3 class="text-lg font-bold text-slate-900">${escapeHtml(ft)}</h3>
            <p class="mt-2 text-sm leading-relaxed text-slate-600">${escapeHtml(fd)}</p>
          </div>`
        )
        .join('');

      const testimonialsHtml = theme.testimonials
        .map(
          ([author, role, quote]) => `
          <figure class="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
            <blockquote class="text-slate-700 text-sm sm:text-base leading-relaxed">&ldquo;${escapeHtml(quote)}&rdquo;</blockquote>
            <figcaption class="mt-5 flex items-center gap-3">
              <div class="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm" style="background:linear-gradient(135deg,${theme.accentFrom},${theme.accentTo})">${escapeHtml(author[0])}</div>
              <div>
                <div class="text-sm font-bold text-slate-900">${escapeHtml(author)}</div>
                <div class="text-xs text-slate-500">${escapeHtml(role)}</div>
              </div>
            </figcaption>
          </figure>`
        )
        .join('');

      const faqsHtml = theme.faqs
        .map(
          ([q, a]) => `
          <div class="faq-item rounded-2xl bg-white border border-slate-200 overflow-hidden">
            <button type="button" class="faq-toggle w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-semibold text-slate-900 hover:bg-slate-50 cursor-pointer">
              <span>${escapeHtml(q)}</span>
              <span class="faq-icon text-xl leading-none text-slate-400 transition-transform">+</span>
            </button>
            <div class="faq-body hidden px-5 pb-4 text-sm leading-relaxed text-slate-600 border-t border-slate-100 pt-3">${escapeHtml(a)}</div>
          </div>`
        )
        .join('');

      return {
        title: rawTitle,
        html: `<!DOCTYPE html>
<html lang="en" class="scroll-smooth">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <style>
    body { font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif; }
    .grad-text { background: linear-gradient(135deg, ${theme.accentFrom}, ${theme.accentTo}); -webkit-background-clip: text; background-clip: text; color: transparent; }
    .hero-mesh {
      background-image:
        radial-gradient(circle at 15% 20%, ${theme.primaryHex}1f 0%, transparent 42%),
        radial-gradient(circle at 85% 30%, ${theme.accentTo}24 0%, transparent 45%),
        radial-gradient(circle at 50% 90%, #0ea5e914 0%, transparent 50%);
    }
    @keyframes floatSlow { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
    .float-slow { animation: floatSlow 5s ease-in-out infinite; }
  </style>
</head>
<body class="bg-slate-50 text-slate-900 antialiased selection:bg-sky-200 selection:text-slate-900">
  <!-- Sticky Responsive Navbar -->
  <header class="sticky top-0 z-40 bg-white/88 backdrop-blur-lg border-b border-slate-200/80">
    <div class="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
      <a href="#top" class="flex items-center gap-2.5 font-extrabold text-lg tracking-tight text-slate-900">
        <span class="w-8 h-8 rounded-xl flex items-center justify-center text-white text-sm font-black shadow-sm" style="background:linear-gradient(135deg,${theme.accentFrom},${theme.accentTo})">${escapeHtml(rawTitle[0] || 'M')}</span>
        <span class="truncate max-w-[200px]">${title}</span>
      </a>
      <nav class="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600">
        <a href="#features" class="hover:text-slate-950 transition">About</a>
        <a href="#showcase" class="hover:text-slate-950 transition">${escapeHtml(theme.nav2)}</a>
        <a href="#stories" class="hover:text-slate-950 transition">${escapeHtml(theme.nav3)}</a>
        <a href="#faq" class="hover:text-slate-950 transition">FAQ</a>
        <a href="#contact" class="px-4 py-2 rounded-xl shadow-sm transition ${theme.btnBg}">Get Started</a>
      </nav>
      <button id="menuBtn" type="button" aria-label="Toggle Menu" aria-expanded="false" class="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16"/></svg>
      </button>
    </div>
    <div id="mobileMenu" class="hidden md:hidden border-t border-slate-200 bg-white px-5 py-4 space-y-2 shadow-lg">
      <a href="#features" class="mobile-link block px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-100">About</a>
      <a href="#showcase" class="mobile-link block px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-100">${escapeHtml(theme.nav2)}</a>
      <a href="#stories" class="mobile-link block px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-100">${escapeHtml(theme.nav3)}</a>
      <a href="#faq" class="mobile-link block px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-100">FAQ</a>
      <a href="#contact" class="mobile-link block text-center mt-2 px-4 py-2.5 rounded-xl text-sm font-bold ${theme.btnBg}">Get Started</a>
    </div>
  </header>

  <main id="top">
    <!-- Hero Section -->
    <section class="hero-mesh relative overflow-hidden border-b border-slate-200/70">
      <div class="max-w-6xl mx-auto px-5 py-16 sm:py-24 grid lg:grid-cols-12 gap-10 items-center">
        <div class="lg:col-span-7 text-center lg:text-left">
          <div class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-[11px] font-bold uppercase tracking-widest mb-5 ${theme.pillBg}">
            <span class="w-2 h-2 rounded-full" style="background:${theme.primaryHex}"></span>
            <span>${escapeHtml(theme.brandLabel)}</span>
          </div>
          <h1 class="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] text-slate-900">
            <span class="grad-text">${title}</span>
          </h1>
          <p class="mt-4 text-lg sm:text-xl font-semibold text-slate-800">${escapeHtml(theme.heroTitle)}</p>
          <p class="mt-4 max-w-2xl mx-auto lg:mx-0 text-base leading-relaxed text-slate-600">${escapeHtml(theme.heroSub)}</p>
          <div class="mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-3">
            <a href="#showcase" class="px-6 py-3.5 rounded-xl text-sm font-bold shadow-md hover:-translate-y-0.5 transition ${theme.btnBg}">${escapeHtml(theme.ctaPrimary)} →</a>
            <a href="#contact" class="px-6 py-3.5 rounded-xl bg-white border border-slate-300 text-slate-800 text-sm font-bold hover:border-slate-500 transition">${escapeHtml(theme.ctaSecondary)}</a>
          </div>
        </div>
        <div class="lg:col-span-5">
          <div class="float-slow rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 space-y-5">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-1.5">
                <span class="w-2.5 h-2.5 rounded-full bg-rose-400"></span>
                <span class="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                <span class="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
              </div>
              <span class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Live Preview</span>
            </div>
            <div class="rounded-2xl p-5 text-white shadow-inner" style="background:linear-gradient(135deg,${theme.accentFrom},${theme.accentTo})">
              <div class="text-xs font-semibold uppercase tracking-widest text-white/80">Featured Highlight</div>
              <div class="mt-1.5 text-xl font-extrabold leading-snug">${escapeHtml(theme.items[0].name)}</div>
              <p class="mt-1.5 text-xs text-white/90 leading-relaxed">${escapeHtml(theme.items[0].desc)}</p>
              <button type="button" onclick="openModal(0)" class="mt-4 px-4 py-2 rounded-lg bg-white/95 text-slate-900 text-xs font-bold hover:bg-white cursor-pointer">Inspect Details</button>
            </div>
            <div class="grid grid-cols-3 gap-2.5 text-center">
              ${statsHtml}
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Features / About Section -->
    <section id="features" class="max-w-6xl mx-auto px-5 py-20">
      <div class="max-w-2xl">
        <p class="text-xs font-bold uppercase tracking-widest ${theme.textAccent}">Why ${title}</p>
        <h2 class="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">Designed for impact, built for real users.</h2>
        <p class="mt-3 text-slate-600 text-base">Every section pairs clear storytelling with responsive controls that adapt cleanly on desktop, tablet, and mobile.</p>
      </div>
      <div class="mt-10 grid gap-6 md:grid-cols-3">
        ${featuresHtml}
      </div>
    </section>

    <!-- Interactive Showcase / Gallery / Catalog -->
    <section id="showcase" class="bg-white border-y border-slate-200/80 py-20">
      <div class="max-w-6xl mx-auto px-5">
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p class="text-xs font-bold uppercase tracking-widest ${theme.textAccent}">Interactive ${escapeHtml(theme.nav2)}</p>
            <h2 class="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">Explore our highlights</h2>
          </div>
          <div id="filterBar" class="flex flex-wrap gap-2">
            ${categoriesHtml}
          </div>
        </div>
        <div id="cardsGrid" class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"></div>
      </div>
    </section>

    <!-- Testimonials -->
    <section id="stories" class="max-w-6xl mx-auto px-5 py-20">
      <div class="text-center max-w-xl mx-auto mb-10">
        <p class="text-xs font-bold uppercase tracking-widest ${theme.textAccent}">${escapeHtml(theme.nav3)}</p>
        <h2 class="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">Trusted by real teams &amp; visitors</h2>
      </div>
      <div class="grid gap-6 md:grid-cols-2">
        ${testimonialsHtml}
      </div>
    </section>

    <!-- Working FAQ Accordion -->
    <section id="faq" class="max-w-3xl mx-auto px-5 pb-20">
      <div class="text-center mb-8">
        <p class="text-xs font-bold uppercase tracking-widest ${theme.textAccent}">Answers</p>
        <h2 class="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">Frequently Asked Questions</h2>
      </div>
      <div class="space-y-3">
        ${faqsHtml}
      </div>
    </section>

    <!-- Working Contact / Feedback Form -->
    <section id="contact" class="bg-slate-900 text-white py-20">
      <div class="max-w-5xl mx-auto px-5 grid lg:grid-cols-12 gap-10 items-start">
        <div class="lg:col-span-5">
          <span class="inline-block px-3 py-1 rounded-full bg-white/10 text-sky-300 text-xs font-bold uppercase tracking-widest">Get in Touch</span>
          <h2 class="mt-4 text-3xl sm:text-4xl font-extrabold tracking-tight">Ready to connect with ${title}?</h2>
          <p class="mt-3 text-slate-300 text-sm sm:text-base leading-relaxed">Send a message, feedback, or booking inquiry below. Every submission is validated immediately with clear confirmation.</p>
          <div class="mt-8 space-y-3 text-sm text-slate-300">
            <div><span class="text-white font-semibold">Response time:</span> Usually within 24 hours</div>
            <div><span class="text-white font-semibold">Availability:</span> Open for collaborations &amp; demos</div>
          </div>
        </div>
        <form id="contactForm" class="lg:col-span-7 rounded-3xl bg-white text-slate-900 p-6 sm:p-8 shadow-2xl space-y-4">
          <div class="grid sm:grid-cols-2 gap-4">
            <div>
              <label for="cName" class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Full Name</label>
              <input id="cName" type="text" required placeholder="Your name" class="w-full rounded-xl bg-slate-50 border border-slate-200 focus:border-slate-900 px-3.5 py-2.5 text-sm outline-none" />
            </div>
            <div>
              <label for="cEmail" class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Email Address</label>
              <input id="cEmail" type="email" required placeholder="you@example.com" class="w-full rounded-xl bg-slate-50 border border-slate-200 focus:border-slate-900 px-3.5 py-2.5 text-sm outline-none" />
            </div>
          </div>
          <div>
            <label for="cMessage" class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Message</label>
            <textarea id="cMessage" rows="4" required placeholder="Tell us how we can help..." class="w-full rounded-xl bg-slate-50 border border-slate-200 focus:border-slate-900 px-3.5 py-2.5 text-sm outline-none resize-y"></textarea>
          </div>
          <div id="formFeedback" class="hidden rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800"></div>
          <button type="submit" class="w-full py-3.5 rounded-xl text-sm font-bold shadow-md transition cursor-pointer ${theme.btnBg}">Send Message</button>
        </form>
      </div>
    </section>
  </main>

  <!-- Footer -->
  <footer class="bg-slate-950 text-slate-400 border-t border-slate-800 py-12 px-5">
    <div class="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
      <div class="text-center md:text-left">
        <div class="text-white font-extrabold text-lg">${title}</div>
        <div class="text-xs mt-1">© ${new Date().getFullYear()} ${title}. Built live with responsive modern web technology.</div>
      </div>
      <form id="newsletterForm" class="flex items-center gap-2 w-full md:w-auto max-w-sm">
        <input id="newsEmail" type="email" required placeholder="Enter email for updates" class="flex-1 min-w-0 rounded-xl bg-slate-900 border border-slate-700 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 outline-none focus:border-sky-400" />
        <button type="submit" class="px-4 py-2 rounded-xl bg-white text-slate-900 text-sm font-bold hover:bg-slate-200 cursor-pointer shrink-0">Join</button>
      </form>
    </div>
    <div id="newsToast" class="hidden max-w-6xl mx-auto mt-3 text-center md:text-right text-xs font-semibold text-emerald-400"></div>
  </footer>

  <!-- Interactive Quick-View Modal -->
  <div id="detailModal" class="hidden fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
    <div class="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
      <div class="flex items-start justify-between gap-3">
        <div>
          <span id="modalBadge" class="inline-block px-2.5 py-1 rounded-full text-[11px] font-bold border ${theme.pillBg}"></span>
          <h3 id="modalTitle" class="mt-2 text-xl font-extrabold text-slate-900"></h3>
          <div id="modalMeta" class="text-sm font-semibold ${theme.textAccent} mt-0.5"></div>
        </div>
        <button type="button" onclick="closeModal()" aria-label="Close modal" class="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold cursor-pointer">×</button>
      </div>
      <p id="modalDesc" class="text-sm leading-relaxed text-slate-600"></p>
      <div class="flex gap-2.5 pt-2">
        <a href="#contact" onclick="closeModal()" class="flex-1 text-center py-2.5 rounded-xl text-sm font-bold ${theme.btnBg}">Inquire Now</a>
        <button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold cursor-pointer">Close</button>
      </div>
    </div>
  </div>

  <script>
    const ITEMS = ${itemCardsJson};

    // Mobile Menu Toggle
    const menuBtn = document.getElementById('menuBtn');
    const mobileMenu = document.getElementById('mobileMenu');
    menuBtn.addEventListener('click', () => {
      const open = mobileMenu.classList.toggle('hidden') === false;
      menuBtn.setAttribute('aria-expanded', String(open));
    });
    document.querySelectorAll('.mobile-link').forEach(link => {
      link.addEventListener('click', () => {
        mobileMenu.classList.add('hidden');
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });

    // Render & Filter Interactive Cards Safely
    const grid = document.getElementById('cardsGrid');
    function escTxt(s) {
      return String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
    }
    function renderCards(filter) {
      const visible = filter === 'All' ? ITEMS : ITEMS.filter(x => x.cat === filter);
      grid.innerHTML = visible.map(item => {
        const idx = ITEMS.indexOf(item);
        return '<article class="group rounded-2xl bg-slate-50 border border-slate-200 p-6 flex flex-col justify-between hover:bg-white hover:shadow-xl hover:-translate-y-1 transition-all duration-200">' +
          '<div>' +
            '<div class="flex items-center justify-between gap-2 mb-3">' +
              '<span class="px-2.5 py-1 rounded-full text-[11px] font-bold border ${theme.pillBg}">' + escTxt(item.badge) + '</span>' +
              '<span class="text-xs font-bold text-slate-500">' + escTxt(item.meta) + '</span>' +
            '</div>' +
            '<h3 class="text-lg font-bold text-slate-900 group-hover:text-slate-950">' + escTxt(item.name) + '</h3>' +
            '<p class="mt-2 text-sm text-slate-600 leading-relaxed">' + escTxt(item.desc) + '</p>' +
          '</div>' +
          '<button type="button" onclick="openModal(' + idx + ')" class="mt-5 inline-flex items-center gap-1.5 text-sm font-bold ${theme.textAccent} hover:underline cursor-pointer">View Details →</button>' +
        '</article>';
      }).join('');
    }
    renderCards('All');

    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => {
          b.className = 'filter-btn px-4 py-2 rounded-full text-sm font-semibold border transition cursor-pointer bg-white text-slate-700 border-slate-200 hover:border-slate-400';
        });
        btn.className = 'filter-btn active px-4 py-2 rounded-full text-sm font-semibold border transition cursor-pointer bg-slate-900 text-white border-slate-900';
        renderCards(btn.dataset.filter);
      });
    });

    // Quick-View Modal
    const modal = document.getElementById('detailModal');
    function openModal(idx) {
      const item = ITEMS[idx];
      if (!item) return;
      document.getElementById('modalBadge').textContent = item.badge;
      document.getElementById('modalTitle').textContent = item.name;
      document.getElementById('modalMeta').textContent = item.meta;
      document.getElementById('modalDesc').textContent = item.desc;
      modal.classList.remove('hidden');
    }
    function closeModal() {
      modal.classList.add('hidden');
    }
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

    // FAQ Accordion
    document.querySelectorAll('.faq-toggle').forEach(btn => {
      btn.addEventListener('click', () => {
        const body = btn.nextElementSibling;
        const icon = btn.querySelector('.faq-icon');
        const isHidden = body.classList.toggle('hidden');
        icon.textContent = isHidden ? '+' : '−';
      });
    });

    // Contact Form Submission
    document.getElementById('contactForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('cName').value.trim();
      const fb = document.getElementById('formFeedback');
      fb.textContent = 'Thank you, ' + (name || 'friend') + '! Your message has been received successfully.';
      fb.classList.remove('hidden');
      e.target.reset();
    });

    // Newsletter Submission
    document.getElementById('newsletterForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('newsEmail').value.trim();
      const toast = document.getElementById('newsToast');
      toast.textContent = 'Subscribed ' + email + ' ✓';
      toast.classList.remove('hidden');
      e.target.reset();
    });
  </script>
</body>
</html>`,
      };
    }
    case 'game':
      throw new Error('AI Studio API Key needed or busy — please retry in 5 seconds');
  }
}
