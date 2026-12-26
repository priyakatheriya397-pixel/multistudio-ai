import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ArrowRight, Globe, Sparkles, Users, Zap } from 'lucide-react';
import { CommunityStatsBar } from './CommunityStatsBar';
import { getGlobalStatsFromFirestore } from '../../firebase/studioSync';

interface HeroSectionProps {
  theme: 'dark' | 'light';
  onGetStarted: () => void;
  onQuickStartPrompt?: (prompt: string) => void;
}

const QUICK_START_CHIPS = [
  {
    label: '☕ Cafe Site',
    prompt: 'Artisan specialty coffee shop website with menu, roastery story, and online table booking',
  },
  {
    label: '🎮 Gaming Hub',
    prompt: 'Competitive gaming hub website with tournaments, live brackets, team roster, and leaderboard',
  },
  {
    label: '🚀 Tech Startup',
    prompt: 'Modern AI tech startup SaaS landing page with product showcase, pricing tiers, and FAQ',
  },
  {
    label: '📸 Portfolio',
    prompt: 'Minimal luxury photography and creative portfolio website with filterable gallery and booking form',
  },
];

const TEMPLATE_DOCK_CARDS = [
  {
    emoji: '🚀',
    title: 'Space Agency',
    subtitle: 'Orbital missions & launch countdown',
    accent: 'from-cyan-500/25 via-blue-500/15 to-transparent',
    prompt: 'Futuristic aerospace and space agency website featuring orbital missions, launch schedule, spacecraft gallery, and astronaut crew',
  },
  {
    emoji: '☕',
    title: 'Artisan Cafe',
    subtitle: 'Specialty brews & reservation flow',
    accent: 'from-amber-500/25 via-orange-500/15 to-transparent',
    prompt: 'Luxury artisan coffee roastery and cafe website with espresso menu, tasting notes, brewing guide, and cafe reservations',
  },
  {
    emoji: '🎮',
    title: 'Esports Arena',
    subtitle: 'Tournaments, teams & live rankings',
    accent: 'from-emerald-500/25 via-teal-500/15 to-transparent',
    prompt: 'Pro esports arena and gaming tournament platform with live match schedule, prize pools, pro rosters, and ticket passes',
  },
  {
    emoji: '💎',
    title: 'Luxury Watch Store',
    subtitle: 'Horology boutique & timepiece specs',
    accent: 'from-violet-500/25 via-amber-400/15 to-transparent',
    prompt: 'High-end Swiss luxury watch boutique e-commerce website with flagship collections, craftsmanship timeline, and private concierge booking',
  },
];

export const HeroSection: React.FC<HeroSectionProps> = ({
  theme,
  onGetStarted,
  onQuickStartPrompt,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [liveStats, setLiveStats] = useState<{ views: number; visitors: number }>(() => {
    try {
      const cached = localStorage.getItem('multistudio_stats_cache_v1');
      if (cached) {
        const parsed = JSON.parse(cached);
        return {
          views: typeof parsed.views === 'number' && parsed.views >= 0 ? parsed.views : 0,
          visitors: typeof parsed.visitors === 'number' && parsed.visitors >= 0 ? parsed.visitors : 0,
        };
      }
    } catch {
      // ignore storage errors
    }
    return { views: 0, visitors: 0 };
  });

  useEffect(() => {
    let active = true;
    void getGlobalStatsFromFirestore().then((data) => {
      if (active && data) {
        setLiveStats({
          views: Math.max(data.views, 0),
          visitors: Math.max(data.visitors, 0),
        });
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const triggerPrompt = (prompt: string) => {
    if (onQuickStartPrompt) onQuickStartPrompt(prompt);
    else onGetStarted();
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isDark = theme === 'dark';
    const bgHex = isDark ? 0x060911 : 0xf4f7fb;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let fallbackCanvas: HTMLCanvasElement | null = null;

    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.targetX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.targetY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    try {
      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(bgHex, 0.042);

      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;

      const camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 100);
      camera.position.set(0, 0.6, 13.5);

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.setClearColor(bgHex, 1);
      container.appendChild(renderer.domElement);

      const studioGroup = new THREE.Group();
      scene.add(studioGroup);

      const outerGeo = new THREE.IcosahedronGeometry(3.35, 1);
      const outerEdges = new THREE.EdgesGeometry(outerGeo);
      const outerMat = new THREE.LineBasicMaterial({
        color: isDark ? 0x22d3ee : 0x0284c7,
        transparent: true,
        opacity: isDark ? 0.24 : 0.22,
      });
      studioGroup.add(new THREE.LineSegments(outerEdges, outerMat));

      const innerGeo = new THREE.OctahedronGeometry(1.85, 0);
      const innerEdges = new THREE.EdgesGeometry(innerGeo);
      const innerMat = new THREE.LineBasicMaterial({
        color: isDark ? 0xa78bfa : 0x7c3aed,
        transparent: true,
        opacity: isDark ? 0.36 : 0.28,
      });
      const innerMesh = new THREE.LineSegments(innerEdges, innerMat);
      studioGroup.add(innerMesh);

      const ringGeo1 = new THREE.TorusGeometry(4.75, 0.02, 8, 96);
      const ringMat1 = new THREE.MeshBasicMaterial({
        color: isDark ? 0x22d3ee : 0x0891b2,
        transparent: true,
        opacity: isDark ? 0.22 : 0.16,
      });
      const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
      ring1.rotation.x = Math.PI * 0.36;
      ring1.rotation.y = Math.PI * 0.12;
      studioGroup.add(ring1);

      const ringGeo2 = new THREE.TorusGeometry(5.6, 0.018, 8, 110);
      const ringMat2 = new THREE.MeshBasicMaterial({
        color: isDark ? 0xfbbf24 : 0xd97706,
        transparent: true,
        opacity: isDark ? 0.18 : 0.16,
      });
      const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
      ring2.rotation.x = -Math.PI * 0.28;
      ring2.rotation.z = Math.PI * 0.18;
      studioGroup.add(ring2);

      const particleCount = 1000;
      const positions = new Float32Array(particleCount * 3);
      const colors = new Float32Array(particleCount * 3);
      const cCyan = new THREE.Color(isDark ? 0x22d3ee : 0x0284c7);
      const cViolet = new THREE.Color(isDark ? 0xa78bfa : 0x7c3aed);
      const cGold = new THREE.Color(isDark ? 0xfbbf24 : 0xd97706);

      for (let i = 0; i < particleCount; i++) {
        const i3 = i * 3;
        const radius = 3.2 + Math.random() * 14;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
        positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.72;
        positions[i3 + 2] = radius * Math.cos(phi) - 1.5;

        const pick = i % 10;
        const col = pick < 5 ? cCyan : pick < 8 ? cViolet : cGold;
        colors[i3] = col.r;
        colors[i3 + 1] = col.g;
        colors[i3 + 2] = col.b;
      }

      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      const pMat = new THREE.PointsMaterial({
        size: isDark ? 0.085 : 0.095,
        vertexColors: true,
        transparent: true,
        opacity: isDark ? 0.8 : 0.55,
        blending: isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
        depthWrite: false,
      });

      const particles = new THREE.Points(pGeo, pMat);
      scene.add(particles);

      const handleResize = () => {
        if (!container || !renderer) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', handleResize);

      const clock = new THREE.Clock();
      const renderLoop = () => {
        const elapsed = clock.getElapsedTime();
        pointer.x += (pointer.targetX - pointer.x) * 0.05;
        pointer.y += (pointer.targetY - pointer.y) * 0.05;

        const s = prefersReducedMotion ? 0.12 : 1;
        studioGroup.rotation.y = elapsed * 0.11 * s + pointer.x * 0.35;
        studioGroup.rotation.x = Math.sin(elapsed * 0.16 * s) * 0.12 - pointer.y * 0.22;
        innerMesh.rotation.y = -elapsed * 0.28 * s;
        ring1.rotation.z = elapsed * 0.09 * s;
        ring2.rotation.y = -elapsed * 0.07 * s;
        particles.rotation.y = elapsed * 0.032 * s + pointer.x * 0.12;
        camera.position.x = pointer.x * 0.8;
        camera.position.y = 0.6 + pointer.y * 0.5;
        camera.lookAt(0, 0, 0);

        renderer?.render(scene, camera);
        rafId = requestAnimationFrame(renderLoop);
      };
      renderLoop();

      return () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('resize', handleResize);
        outerGeo.dispose();
        outerEdges.dispose();
        outerMat.dispose();
        innerGeo.dispose();
        innerEdges.dispose();
        innerMat.dispose();
        ringGeo1.dispose();
        ringMat1.dispose();
        ringGeo2.dispose();
        ringMat2.dispose();
        pGeo.dispose();
        pMat.dispose();
        renderer?.dispose();
        if (renderer?.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    } catch {
      fallbackCanvas = document.createElement('canvas');
      fallbackCanvas.className = 'w-full h-full block';
      container.appendChild(fallbackCanvas);
      const ctx = fallbackCanvas.getContext('2d');
      if (!ctx) return;
      const pts = Array.from({ length: 80 }, (_, i) => ({
        x: Math.random(),
        y: Math.random(),
        r: 1.2 + Math.random() * 2,
        vx: (Math.random() - 0.5) * 0.0003,
        vy: (Math.random() - 0.5) * 0.0003,
        col: i % 3 === 0 ? '#0ea5e9' : i % 3 === 1 ? '#8b5cf6' : '#f59e0b',
      }));
      const draw2D = () => {
        if (!fallbackCanvas) return;
        const w = (fallbackCanvas.width = container.clientWidth || window.innerWidth);
        const h = (fallbackCanvas.height = container.clientHeight || window.innerHeight);
        ctx.fillStyle = isDark ? '#060911' : '#f4f7fb';
        ctx.fillRect(0, 0, w, h);
        for (const p of pts) {
          p.x = (p.x + p.vx + 1) % 1;
          p.y = (p.y + p.vy + 1) % 1;
          ctx.fillStyle = p.col;
          ctx.globalAlpha = isDark ? 0.65 : 0.45;
          ctx.beginPath();
          ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        rafId = requestAnimationFrame(draw2D);
      };
      draw2D();
      return () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener('pointermove', handlePointerMove);
        if (fallbackCanvas?.parentNode === container) container.removeChild(fallbackCanvas);
      };
    }
  }, [theme]);

  return (
    <section
      id="overview"
      className="relative flex-1 min-h-[calc(100vh-4rem)] flex flex-col items-center justify-between overflow-hidden pt-16"
    >
      <div ref={containerRef} className="absolute inset-0 z-0 pointer-events-none" aria-hidden="true" />

      <div
        className="absolute inset-0 z-[1] pointer-events-none bg-gradient-to-b from-transparent via-transparent to-[#f4f7fb]/45 dark:to-[#060911]/55"
        aria-hidden="true"
      />

      <div aria-hidden="true" className="h-4 shrink-0" />

      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center my-auto w-full">
        <p className="inline-flex items-center justify-center gap-2 text-[14px] sm:text-[15px] font-medium tracking-[0.1em] text-slate-600 dark:text-slate-300/95 mb-5">
          <span className="text-cyan-700 dark:text-cyan-300 font-extrabold font-display tracking-[0.06em]">
            MULTI STUDIO
          </span>
          <span
            aria-hidden="true"
            className="animate-ms-dance-m font-display text-[19px] font-black leading-none bg-gradient-to-tr from-cyan-400 via-violet-400 to-amber-300 bg-clip-text text-transparent select-none"
          >
            M
          </span>
          <span className="text-slate-400 dark:text-slate-500" aria-hidden="true">·</span>
          <span>Powered by AI</span>
        </p>

        <h1
          className="ms-luxury-heading font-display font-bold tracking-[-0.03em] leading-[1.04] mx-auto max-w-[900px] bg-gradient-to-r from-emerald-600 via-teal-600 to-amber-500 dark:from-emerald-300 dark:via-teal-100 dark:to-amber-300 bg-clip-text text-transparent"
          style={{ fontSize: 'clamp(2.8rem, 6.2vw, 5.1rem)' }}
        >
          <span>Create</span>{' '}
          <span
            className="ms-luxury-ampersand bg-gradient-to-tr from-emerald-500 via-amber-400 to-yellow-200 dark:from-emerald-300 dark:via-amber-300 dark:to-yellow-100 bg-clip-text text-transparent drop-shadow-[0_0_24px_rgba(234,179,8,0.35)]"
          >
            &amp;
          </span>{' '}
          <span>Explore</span>
        </h1>

        <p className="mt-5 text-[15px] sm:text-[17px] leading-[1.6] text-slate-600 dark:text-slate-300 max-w-xl mx-auto">
          Describe your vision and craft responsive, launch-ready websites with live preview and instant code export.
        </p>

        <div className="mt-9 flex items-center justify-center">
          <button
            type="button"
            onClick={onGetStarted}
            className="ms-diamond-shimmer group inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-2xl text-[15.5px] font-display font-bold text-[#04110b] bg-[linear-gradient(135deg,#10b981,#eab308)] shadow-[0_14px_40px_rgba(16,185,129,0.32)] hover:brightness-110 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer min-h-[54px]"
          >
            <span>Get Started</span>
            <ArrowRight size={18} strokeWidth={2.5} className="transition-transform group-hover:translate-x-1" />
          </button>
        </div>
      </div>

      <CommunityStatsBar />

      {/* Apple-Style Bento-Grid Dashboard & Quick-Start Inspiration */}
      <div className="relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-10 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
          <div className="ms-liquid-glass ms-laser-border ms-tilt-card rounded-2xl p-4 sm:p-5 flex items-center gap-4">
            <span
              className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border border-emerald-400/30 bg-emerald-500/12"
              style={{ color: 'var(--ms-accent-1)' }}
            >
              <Globe size={20} />
            </span>
            <div className="min-w-0 text-left">
              <div className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-slate-500 dark:text-slate-400">
                Websites Built
              </div>
              <div className="font-display text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white leading-tight">
                {liveStats.views.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="ms-liquid-glass ms-laser-border ms-tilt-card rounded-2xl p-4 sm:p-5 flex items-center gap-4">
            <span
              className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border border-teal-400/30 bg-teal-500/12"
              style={{ color: 'var(--ms-accent-3)' }}
            >
              <Users size={20} />
            </span>
            <div className="min-w-0 text-left">
              <div className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-slate-500 dark:text-slate-400">
                Active Creators
              </div>
              <div className="font-display text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white leading-tight">
                {liveStats.visitors.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="ms-liquid-glass ms-laser-border ms-tilt-card rounded-2xl p-4 sm:p-5 flex items-center gap-4">
            <span
              className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border border-amber-400/30 bg-amber-500/12"
              style={{ color: 'var(--ms-accent-2)' }}
            >
              <Zap size={20} />
            </span>
            <div className="min-w-0 text-left">
              <div className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-slate-500 dark:text-slate-400">
                AI Speed
              </div>
              <div className="font-display text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white leading-tight">
                0.8s
              </div>
            </div>
          </div>
        </div>

        {/* Quick-Start Inspiration Chips */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400 mr-1">
            <Sparkles size={13} style={{ color: 'var(--ms-accent-2)' }} />
            Quick Start
          </span>
          {QUICK_START_CHIPS.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() => triggerPrompt(chip.prompt)}
              className="ms-liquid-glass px-3.5 py-2 rounded-full text-[12.5px] font-semibold text-slate-700 dark:text-slate-100 hover:border-emerald-400/60 hover:-translate-y-0.5 transition-all cursor-pointer whitespace-nowrap"
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Interactive Mini-Template Glass Dock */}
        <div className="pt-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {TEMPLATE_DOCK_CARDS.map((card) => (
              <button
                key={card.title}
                type="button"
                onClick={() => triggerPrompt(card.prompt)}
                className="ms-liquid-glass ms-laser-border ms-tilt-card group relative rounded-2xl p-4 text-left cursor-pointer overflow-hidden flex flex-col justify-between min-h-[118px]"
              >
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${card.accent} opacity-75 group-hover:opacity-100 transition-opacity`}
                />
                <div className="relative z-10 flex items-start justify-between gap-2">
                  <span className="text-2xl leading-none" aria-hidden="true">
                    {card.emoji}
                  </span>
                  <ArrowRight
                    size={15}
                    className="text-slate-400 group-hover:text-emerald-400 transition-all group-hover:translate-x-0.5"
                  />
                </div>
                <div className="relative z-10 mt-3">
                  <div className="font-display text-[15px] font-bold text-slate-900 dark:text-white leading-snug">
                    {card.title}
                  </div>
                  <div className="text-[12px] text-slate-500 dark:text-slate-300/85 mt-0.5 leading-snug">
                    {card.subtitle}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
