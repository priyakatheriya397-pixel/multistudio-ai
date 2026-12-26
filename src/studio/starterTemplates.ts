import { CreationMode } from './types';

export const STARTER_GAME_HTML = '';

export const STARTER_APP_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>FocusLedger — Sprint &amp; Budget Planner</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #070b14; color: #f1f5f9; font-family: system-ui, -apple-system, sans-serif; min-height: 100vh; padding: 20px; }
  .wrap { max-width: 960px; margin: 0 auto; }
  header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; padding-bottom: 18px; border-bottom: 1px solid rgba(148,163,184,0.16); margin-bottom: 20px; }
  h1 { font-size: 22px; font-weight: 700; letter-spacing: -0.02em; }
  .sub { font-size: 13px; color: #94a3b8; margin-top: 2px; }
  .kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 12px; margin-bottom: 20px; }
  .card { background: rgba(15,23,42,0.75); border: 1px solid rgba(148,163,184,0.16); border-radius: 12px; padding: 16px; }
  .klabel { font-size: 11px; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.06em; }
  .kval { font-size: 24px; font-weight: 700; font-variant-numeric: tabular-nums; margin-top: 6px; }
  .cyan { color: #22d3ee; } .violet { color: #a78bfa; } .gold { color: #fbbf24; }
  .grid { display: grid; grid-template-columns: 1.15fr 0.85fr; gap: 16px; }
  @media (max-width: 720px) { .grid { grid-template-columns: 1fr; } }
  .form-row { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
  input, select { background: #0c1222; border: 1px solid rgba(148,163,184,0.22); color: #f1f5f9; border-radius: 8px; padding: 9px 12px; font-size: 13px; outline: none; }
  input:focus, select:focus { border-color: #22d3ee; }
  .grow { flex: 1; min-width: 140px; }
  .num { width: 100px; }
  button.primary { background: linear-gradient(90deg, #22d3ee, #8b5cf6); color: #050811; border: none; border-radius: 8px; padding: 9px 16px; font-size: 13px; font-weight: 700; cursor: pointer; }
  button.primary:hover { filter: brightness(1.1); }
  .list { display: flex; flex-direction: column; gap: 8px; max-height: 280px; overflow-y: auto; }
  .item { display: flex; justify-content: space-between; align-items: center; gap: 10px; background: rgba(10,15,28,0.85); border: 1px solid rgba(148,163,184,0.12); border-radius: 9px; padding: 10px 12px; font-size: 13px; }
  .item-meta { font-size: 11px; color: #94a3b8; margin-top: 2px; }
  .del { background: transparent; border: 1px solid rgba(244,63,94,0.3); color: #fda4af; border-radius: 6px; padding: 4px 8px; font-size: 11px; cursor: pointer; }
  .del:hover { background: rgba(244,63,94,0.16); }
  .bar-row { margin-bottom: 12px; }
  .bar-top { display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 5px; color: #cbd5e1; }
  .bar-track { height: 8px; background: #1e293b; border-radius: 99px; overflow: hidden; }
  .bar-fill { height: 100%; border-radius: 99px; transition: width 0.3s ease; }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div>
      <h1>FocusLedger</h1>
      <div class="sub">Interactive Creator Project Budget &amp; Allocation Planner</div>
    </div>
    <div>
      <label style="font-size:12px;color:#94a3b8;margin-right:8px;">Budget ($)</label>
      <input id="budgetInput" class="num" type="number" min="100" step="100" value="2500" />
    </div>
  </header>

  <section class="kpis">
    <div class="card"><div class="klabel">Total Budget</div><div class="kval cyan" id="totalBudget">$2,500</div></div>
    <div class="card"><div class="klabel">Allocated</div><div class="kval violet" id="allocated">$0</div></div>
    <div class="card"><div class="klabel">Remaining</div><div class="kval gold" id="remaining">$2,500</div></div>
  </section>

  <div class="grid">
    <section class="card">
      <h2 style="font-size:15px;margin-bottom:12px;">Add Expense Item</h2>
      <form class="form-row" id="itemForm">
        <input class="grow" id="nameInput" placeholder="e.g. Cloud GPU credits" required />
        <select id="catInput">
          <option value="Design">Design</option>
          <option value="Compute">Compute</option>
          <option value="Launch">Launch</option>
          <option value="Audio">Audio</option>
        </select>
        <input class="num" id="costInput" type="number" min="1" placeholder="Cost" required />
        <button class="primary" type="submit">Add</button>
      </form>
      <div class="list" id="itemList"></div>
    </section>

    <section class="card">
      <h2 style="font-size:15px;margin-bottom:14px;">Category Breakdown</h2>
      <div id="breakdown"></div>
      <div style="margin-top:16px;font-size:12px;color:#94a3b8;line-height:1.5;">
        Changes save automatically inside your browser. Adjust total budget or add items to recalculate shares live.
      </div>
    </section>
  </div>
</div>

<script>
(() => {
  const defaults = [
    { id: '1', name: '3D Asset & Shader Pack', cat: 'Design', cost: 420 },
    { id: '2', name: 'Inference & Hosting Reserve', cat: 'Compute', cost: 680 },
    { id: '3', name: 'Trailer & Sound Design', cat: 'Audio', cost: 310 },
    { id: '4', name: 'Launch Campaign Sprint', cat: 'Launch', cost: 500 }
  ];
  const colors = { Design: '#22d3ee', Compute: '#a78bfa', Launch: '#fbbf24', Audio: '#38bdf8' };
  let items = JSON.parse(localStorage.getItem('fl_items') || 'null') || defaults;
  let budget = Number(localStorage.getItem('fl_budget') || 2500);

  const budgetInput = document.getElementById('budgetInput');
  budgetInput.value = budget;

  const fmt = (n) => '$' + Math.round(n).toLocaleString();

  function save() {
    localStorage.setItem('fl_items', JSON.stringify(items));
    localStorage.setItem('fl_budget', String(budget));
  }

  function render() {
    const spent = items.reduce((s, it) => s + Number(it.cost), 0);
    const rem = budget - spent;
    document.getElementById('totalBudget').textContent = fmt(budget);
    document.getElementById('allocated').textContent = fmt(spent);
    const remEl = document.getElementById('remaining');
    remEl.textContent = fmt(rem);
    remEl.style.color = rem < 0 ? '#f43f5e' : '#fbbf24';

    const list = document.getElementById('itemList');
    if (items.length === 0) {
      list.innerHTML = '<div style="color:#64748b;font-size:13px;padding:16px 0;text-align:center;">No line items yet. Add your first expense above.</div>';
    } else {
      list.innerHTML = items.map(it =>
        '<div class="item"><div><div>' + escapeHtml(it.name) + '</div><div class="item-meta">' + it.cat + '</div></div>' +
        '<div style="display:flex;align-items:center;gap:10px;"><strong style="font-variant-numeric:tabular-nums;">' + fmt(it.cost) + '</strong>' +
        '<button class="del" data-id="' + it.id + '">Remove</button></div></div>'
      ).join('');
      list.querySelectorAll('.del').forEach(btn => {
        btn.addEventListener('click', () => {
          items = items.filter(x => x.id !== btn.dataset.id);
          save(); render();
        });
      });
    }

    const cats = ['Design', 'Compute', 'Launch', 'Audio'];
    document.getElementById('breakdown').innerHTML = cats.map(c => {
      const sum = items.filter(x => x.cat === c).reduce((s, x) => s + Number(x.cost), 0);
      const pct = budget > 0 ? Math.min(100, (sum / budget) * 100) : 0;
      return '<div class="bar-row"><div class="bar-top"><span>' + c + '</span><span style="font-variant-numeric:tabular-nums;">' + fmt(sum) + ' (' + Math.round(pct) + '%)</span></div>' +
        '<div class="bar-track"><div class="bar-fill" style="width:' + pct + '%;background:' + colors[c] + ';"></div></div></div>';
    }).join('');
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
  }

  budgetInput.addEventListener('input', () => {
    budget = Math.max(0, Number(budgetInput.value) || 0);
    save(); render();
  });

  document.getElementById('itemForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('nameInput').value.trim();
    const cat = document.getElementById('catInput').value;
    const cost = Number(document.getElementById('costInput').value);
    if (!name || !cost || cost <= 0) return;
    items.unshift({ id: String(Date.now()), name, cat, cost });
    document.getElementById('nameInput').value = '';
    document.getElementById('costInput').value = '';
    save(); render();
  });

  render();
})();
</script>
</body>
</html>`;

export const STARTER_ANIMATION_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Harmonic Orbital Matrix</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: 100%; height: 100%; overflow: hidden; background: #050811; color: #f8fafc; font-family: system-ui, -apple-system, sans-serif; }
  canvas { display: block; width: 100%; height: 100%; touch-action: none; }
  .controls { position: fixed; bottom: 16px; left: 50%; transform: translateX(-50%); display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 10px; background: rgba(9,14,28,0.8); border: 1px solid rgba(148,163,184,0.2); border-radius: 14px; padding: 10px 14px; backdrop-filter: blur(14px); max-width: calc(100vw - 24px); }
  button { background: rgba(30,41,59,0.85); color: #e2e8f0; border: 1px solid rgba(148,163,184,0.22); border-radius: 8px; padding: 6px 12px; font-size: 12px; font-weight: 600; cursor: pointer; }
  button:hover, button.active { border-color: #22d3ee; color: #22d3ee; background: rgba(34,211,238,0.12); }
  label { display: flex; align-items: center; gap: 6px; font-size: 11px; color: #94a3b8; }
  input[type=range] { accent-color: #22d3ee; width: 84px; }
  .title { position: fixed; top: 16px; left: 18px; font-size: 13px; color: #94a3b8; pointer-events: none; }
  .title strong { color: #f1f5f9; }
</style>
</head>
<body>
<div class="title"><strong>Harmonic Orbital Matrix</strong> · Move pointer to bend the field</div>
<canvas id="c"></canvas>
<div class="controls">
  <button id="toggleBtn">Pause</button>
  <button class="active" data-pal="0">Cyan &amp; Gold</button>
  <button data-pal="1">Violet Pulse</button>
  <label>Speed <input id="speed" type="range" min="0.2" max="2.5" step="0.1" value="1" /></label>
</div>
<script>
(() => {
  const c = document.getElementById('c');
  const ctx = c.getContext('2d');
  let w = 0, h = 0, dpr = 1, playing = true, speed = 1, palIdx = 0;
  const palettes = [
    ['#22d3ee', '#a78bfa', '#fbbf24'],
    ['#c084fc', '#f472b6', '#38bdf8']
  ];
  const ptr = { x: 0.5, y: 0.5 };
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    c.width = w * dpr; c.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();
  window.addEventListener('pointermove', (e) => { ptr.x = e.clientX / w; ptr.y = e.clientY / h; });
  document.getElementById('toggleBtn').addEventListener('click', (e) => {
    playing = !playing;
    e.target.textContent = playing ? 'Pause' : 'Play';
  });
  document.getElementById('speed').addEventListener('input', (e) => speed = Number(e.target.value));
  document.querySelectorAll('[data-pal]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-pal]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      palIdx = Number(btn.dataset.pal);
    });
  });

  const nodes = Array.from({ length: 120 }, (_, i) => ({
    angle: (i / 120) * Math.PI * 2,
    ring: (i % 5) + 1,
    phase: Math.random() * Math.PI * 2
  }));

  let t = 0;
  function draw() {
    if (playing) t += 0.014 * speed;
    ctx.fillStyle = 'rgba(5, 8, 17, 0.22)';
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5 + (ptr.x - 0.5) * 90;
    const cy = h * 0.48 + (ptr.y - 0.5) * 70;
    const baseR = Math.min(w, h) * 0.075;
    const pal = palettes[palIdx];

    // Orbital wireframe rings
    for (let r = 1; r <= 5; r++) {
      ctx.beginPath();
      const rad = baseR * r;
      for (let a = 0; a <= Math.PI * 2 + 0.05; a += 0.08) {
        const wobble = Math.sin(a * 4 + t * (1 + r * 0.25)) * 10;
        const x = cx + Math.cos(a + t * 0.15 * r) * (rad + wobble);
        const y = cy + Math.sin(a + t * 0.15 * r) * ((rad + wobble) * 0.62);
        if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = pal[r % 3];
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Glowing constellation nodes
    ctx.globalAlpha = 1;
    const pts = [];
    for (const n of nodes) {
      const a = n.angle + t * (0.28 / Math.sqrt(n.ring));
      const rad = baseR * n.ring + Math.sin(t * 2 + n.phase) * 14;
      const x = cx + Math.cos(a) * rad;
      const y = cy + Math.sin(a) * rad * 0.62 + Math.cos(t + n.phase) * 18;
      const col = pal[n.ring % 3];
      pts.push({ x, y, col });
      ctx.shadowBlur = 14; ctx.shadowColor = col;
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(x, y, 2.3 + (n.ring === 1 ? 1 : 0), 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;

    // Harmonic links
    ctx.lineWidth = 0.6;
    for (let i = 0; i < pts.length; i += 2) {
      const a = pts[i];
      const b = pts[(i + 5) % pts.length];
      ctx.strokeStyle = a.col;
      ctx.globalAlpha = 0.22;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    ctx.globalAlpha = 1;

    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
})();
</script>
</body>
</html>`;

export const STARTER_PRESENTATION_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Solstice AI — Launch Deck</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: 100%; height: 100%; overflow: hidden; background: #060911; color: #f8fafc; font-family: system-ui, -apple-system, sans-serif; }
  .deck { position: relative; width: 100%; height: 100%; }
  .slide { position: absolute; inset: 0; padding: clamp(28px, 6vw, 72px); display: flex; flex-direction: column; justify-content: center; opacity: 0; transform: translateX(36px); pointer-events: none; transition: opacity 0.35s ease, transform 0.35s cubic-bezier(0.16,1,0.3,1); }
  .slide.active { opacity: 1; transform: translateX(0); pointer-events: auto; }
  .kicker { font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; color: #22d3ee; margin-bottom: 14px; font-weight: 600; }
  h1 { font-size: clamp(32px, 5.5vw, 60px); line-height: 1.08; letter-spacing: -0.03em; max-width: 780px; margin-bottom: 18px; }
  h2 { font-size: clamp(26px, 4vw, 44px); line-height: 1.14; letter-spacing: -0.02em; margin-bottom: 16px; max-width: 720px; }
  p { font-size: clamp(14px, 1.8vw, 18px); line-height: 1.65; color: #cbd5e1; max-width: 640px; }
  .grad { background: linear-gradient(90deg, #22d3ee, #a78bfa, #fbbf24); -webkit-background-clip: text; background-clip: text; color: transparent; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px; margin-top: 28px; max-width: 820px; }
  .box { background: rgba(15,23,42,0.72); border: 1px solid rgba(148,163,184,0.18); border-radius: 14px; padding: 20px; }
  .big { font-size: clamp(26px, 3.6vw, 38px); font-weight: 800; font-variant-numeric: tabular-nums; margin-bottom: 6px; }
  .bar { position: fixed; bottom: 0; left: 0; right: 0; padding: 14px 24px; display: flex; justify-content: space-between; align-items: center; background: rgba(6,9,17,0.85); border-top: 1px solid rgba(148,163,184,0.14); z-index: 20; }
  .nav { display: flex; gap: 8px; align-items: center; }
  button { background: rgba(15,23,42,0.9); border: 1px solid rgba(148,163,184,0.24); color: #f8fafc; border-radius: 8px; padding: 7px 14px; font-size: 12px; font-weight: 600; cursor: pointer; }
  button:hover { border-color: #22d3ee; color: #22d3ee; }
  .dots { display: flex; gap: 6px; }
  .dot { width: 8px; height: 8px; border-radius: 99px; background: rgba(148,163,184,0.3); border: none; padding: 0; cursor: pointer; }
  .dot.active { width: 22px; background: #22d3ee; }
  .progress { position: fixed; top: 0; left: 0; height: 3px; background: linear-gradient(90deg, #22d3ee, #a78bfa, #fbbf24); transition: width 0.3s ease; z-index: 30; }
  .count { font-size: 12px; color: #94a3b8; font-variant-numeric: tabular-nums; }
</style>
</head>
<body>
<div class="progress" id="progress"></div>
<div class="deck">
  <section class="slide active">
    <div class="kicker">01 · Product Vision</div>
    <h1>Solstice <span class="grad">Creative Cloud</span></h1>
    <p>One unified canvas where solo founders, students, and studios turn natural-language briefs into playable games, apps, motion graphics, and decks in seconds.</p>
  </section>

  <section class="slide">
    <div class="kicker">02 · The Problem</div>
    <h2>Modern creation is fragmented across five incompatible tools.</h2>
    <p>Teams lose weeks jumping between design systems, game engines, code editors, and slide builders before validating a single interactive concept.</p>
    <div class="grid">
      <div class="box"><div class="big" style="color:#f43f5e;">4.6x</div><div style="font-size:13px;color:#94a3b8;">Longer prototype cycle across disconnected tools</div></div>
      <div class="box"><div class="big" style="color:#fbbf24;">72%</div><div style="font-size:13px;color:#94a3b8;">Ideas stalled before an interactive demo is shared</div></div>
    </div>
  </section>

  <section class="slide">
    <div class="kicker">03 · Architecture</div>
    <h2>Four creation modes. One live preview runtime.</h2>
    <div class="grid">
      <div class="box"><div class="big" style="color:#22d3ee;font-size:20px;">Games</div><div style="font-size:13px;color:#94a3b8;">Canvas physics, audio, touch controls, and instant playtesting.</div></div>
      <div class="box"><div class="big" style="color:#a78bfa;font-size:20px;">Apps</div><div style="font-size:13px;color:#94a3b8;">Interactive utilities, state management, and local persistence.</div></div>
      <div class="box"><div class="big" style="color:#fbbf24;font-size:20px;">Motion</div><div style="font-size:13px;color:#94a3b8;">Generative particle scenes and live visual controls.</div></div>
      <div class="box"><div class="big" style="color:#38bdf8;font-size:20px;">Decks</div><div style="font-size:13px;color:#94a3b8;">Responsive pitch slides with keyboard and swipe controls.</div></div>
    </div>
  </section>

  <section class="slide">
    <div class="kicker">04 · Growth Plan</div>
    <h2>Built for indie creators first, ready for teams.</h2>
    <div class="grid">
      <div class="box"><div class="big" style="color:#22d3ee;">Free</div><div style="font-size:13px;color:#94a3b8;">10 daily builds · All 4 creation modes · HTML export</div></div>
      <div class="box"><div class="big" style="color:#a78bfa;">Pro</div><div style="font-size:13px;color:#94a3b8;">Unlimited generations · Priority speed · Commercial rights</div></div>
      <div class="box"><div class="big" style="color:#fbbf24;">1-Click</div><div style="font-size:13px;color:#94a3b8;">Remix chips refine visuals, themes, mobile layout, and audio</div></div>
    </div>
  </section>

  <section class="slide">
    <div class="kicker">05 · Closing</div>
    <h1>Ship your next idea <span class="grad">today.</span></h1>
    <p>Press Arrow Left / Right, swipe on mobile, or click the navigation dots below to revisit any slide in this deck.</p>
  </section>
</div>

<div class="bar">
  <span class="count" id="count">Slide 1 / 5</span>
  <div class="dots" id="dots"></div>
  <div class="nav">
    <button id="prev">Prev</button>
    <button id="next">Next</button>
  </div>
</div>

<script>
(() => {
  const slides = Array.from(document.querySelectorAll('.slide'));
  const dotsWrap = document.getElementById('dots');
  const count = document.getElementById('count');
  const progress = document.getElementById('progress');
  let idx = 0;

  slides.forEach((_, i) => {
    const d = document.createElement('button');
    d.className = 'dot' + (i === 0 ? ' active' : '');
    d.setAttribute('aria-label', 'Go to slide ' + (i + 1));
    d.addEventListener('click', () => go(i));
    dotsWrap.appendChild(d);
  });

  const dots = Array.from(dotsWrap.querySelectorAll('.dot'));

  function go(n) {
    idx = (n + slides.length) % slides.length;
    slides.forEach((s, i) => s.classList.toggle('active', i === idx));
    dots.forEach((d, i) => d.classList.toggle('active', i === idx));
    count.textContent = 'Slide ' + (idx + 1) + ' / ' + slides.length;
    progress.style.width = ((idx + 1) / slides.length) * 100 + '%';
  }

  document.getElementById('prev').addEventListener('click', () => go(idx - 1));
  document.getElementById('next').addEventListener('click', () => go(idx + 1));
  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === ' ') go(idx + 1);
    if (e.key === 'ArrowLeft') go(idx - 1);
  });

  let startX = 0;
  window.addEventListener('touchstart', (e) => startX = e.touches[0].clientX);
  window.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 48) go(dx < 0 ? idx + 1 : idx - 1);
  });

  go(0);
})();
</script>
</body>
</html>`;

const STARTER_WEBSITE_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Apex Horizon — Modern Web Showcase</title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-slate-50 text-slate-900 font-sans antialiased">
  <header class="border-b border-slate-200 bg-white/90 backdrop-blur sticky top-0 z-10">
    <div class="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
      <span class="font-extrabold text-sky-600 tracking-tight text-lg">Apex Horizon</span>
      <nav class="flex items-center gap-5 text-sm font-medium text-slate-600">
        <a href="#features" class="hover:text-sky-600">Capabilities</a>
        <a href="#cta" class="px-4 py-2 rounded-xl bg-sky-600 text-white font-semibold hover:bg-sky-700 transition">Launch Now</a>
      </nav>
    </div>
  </header>
  <main class="max-w-5xl mx-auto px-6 py-20 text-center">
    <span class="inline-block px-3.5 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-700 text-xs font-bold uppercase tracking-wider mb-5">Fresh Canvas Ready</span>
    <h1 class="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900">Build any custom website instantly</h1>
    <p class="mt-4 max-w-xl mx-auto text-slate-600 leading-relaxed">Enter any topic—portfolio, e-commerce store, SaaS dashboard, gaming hub, or event page—in Chat to render a complete responsive site live.</p>
    <div id="features" class="mt-14 grid gap-5 sm:grid-cols-3 text-left">
      <div class="p-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
        <h3 class="font-bold text-slate-900">Responsive Layouts</h3>
        <p class="mt-2 text-sm text-slate-600">Preview seamlessly across desktop, tablet, and mobile viewports from the top toolbar.</p>
      </div>
      <div class="p-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
        <h3 class="font-bold text-slate-900">Interactive Components</h3>
        <p class="mt-2 text-sm text-slate-600">Every site ships with working menus, filters, modals, FAQs, and validated forms.</p>
      </div>
      <div class="p-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
        <h3 class="font-bold text-slate-900">Instant Publishing</h3>
        <p class="mt-2 text-sm text-slate-600">Generate a live shareable link or restore earlier versions right from Settings.</p>
      </div>
    </div>
    <div id="cta" class="mt-14"></div>
  </main>
</body>
</html>`;

export const STARTER_TEMPLATES: Record<CreationMode, string> = {
  website: STARTER_WEBSITE_HTML,
  game: STARTER_GAME_HTML,
  app: STARTER_APP_HTML,
  animation: STARTER_ANIMATION_HTML,
  presentation: STARTER_PRESENTATION_HTML,
};
