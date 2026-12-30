import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { ArrowRight } from 'lucide-react';
import { CommunityStatsBar } from './CommunityStatsBar';

interface HeroSectionProps {
  theme: 'dark' | 'light';
  onGetStarted: () => void;
  onQuickStartPrompt?: (prompt: string) => void;
  onOpenDrawToGame?: () => void;
  onOpenSpaceBot?: () => void;
  onOpenFarming?: () => void;
  onOpenSports?: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ theme, onGetStarted }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isDark = theme === 'dark';
    const bgHex = isDark ? 0x090a0f : 0xf4f7fb;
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
      renderer.setClearColor(0x000000, 0);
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

      const particleCount = 1200;
      const positions = new Float32Array(particleCount * 3);
      const colors = new Float32Array(particleCount * 3);
      const cWhite = new THREE.Color(isDark ? 0xe2e8f0 : 0x334155);
      const cCyan = new THREE.Color(isDark ? 0x22d3ee : 0x0284c7);
      const cViolet = new THREE.Color(isDark ? 0xa78bfa : 0x7c3aed);
      const cGold = new THREE.Color(isDark ? 0xfbbf24 : 0xd97706);

      for (let i = 0; i < particleCount; i++) {
        const i3 = i * 3;
        const radius = 3.2 + Math.random() * 15;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
        positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.72;
        positions[i3 + 2] = radius * Math.cos(phi) - 1.5;

        const pick = i % 12;
        const col = pick < 5 ? cWhite : pick < 8 ? cCyan : pick < 10 ? cViolet : cGold;
        colors[i3] = col.r;
        colors[i3 + 1] = col.g;
        colors[i3 + 2] = col.b;
      }

      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      const pMat = new THREE.PointsMaterial({
        size: isDark ? 0.072 : 0.085,
        vertexColors: true,
        transparent: true,
        opacity: isDark ? 0.85 : 0.55,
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
        ctx.clearRect(0, 0, w, h);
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
      className="relative flex-1 min-h-[calc(100vh-4rem)] flex flex-col items-center justify-between overflow-hidden"
    >
      <div ref={containerRef} className="absolute inset-0 z-0 pointer-events-none" aria-hidden="true" />

      {/* Subtle Executive Aurora Mesh Ambient Glow */}
      <div
        aria-hidden="true"
        className="ms-aurora-mesh pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[min(1200px,130vw)] h-[340px] z-[1] opacity-55 dark:opacity-65"
      />

      <div
        className="absolute inset-0 z-[1] pointer-events-none bg-gradient-to-b from-transparent via-transparent to-[#f4f7fb]/40 dark:to-[#05070e]/45"
        aria-hidden="true"
      />

      {/* Ultra-Clean Focused Hero Centerpiece — ONLY Hero & Primary "Get Started" Button */}
      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center flex-1 flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] py-16 w-full">
        <div className="flex flex-col items-center gap-3 mb-6">
          <p className="inline-flex items-center justify-center gap-2 text-[14px] sm:text-[15px] font-medium tracking-[0.12em] text-slate-600 dark:text-slate-300/95">
            <span className="text-emerald-700 dark:text-cyan-300 font-extrabold font-display tracking-[0.07em]">
              MULTI STUDIO
            </span>
            <span
              aria-hidden="true"
              className="animate-ms-dance-m font-display text-[19px] font-black leading-none bg-gradient-to-tr from-cyan-400 via-violet-400 to-amber-300 bg-clip-text text-transparent select-none"
            >
              M
            </span>
          </p>

          <div className="inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 px-4 py-1.5 rounded-full bg-white/80 dark:bg-white/[0.06] backdrop-blur-xl border border-slate-200/90 dark:border-white/[0.14] shadow-[0_8px_28px_rgba(15,23,42,0.06)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.38)] text-[12px] sm:text-[12.5px] font-medium text-slate-700 dark:text-slate-200">
            <span className="font-semibold tracking-[0.01em]">
              AI-Powered No-Code Creative Studio • Grand Finale Edition
            </span>
            <span
              aria-hidden="true"
              className="hidden sm:inline-block h-3.5 w-px bg-slate-300 dark:bg-white/20"
            />
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
              <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.9)]" />
              </span>
              All Systems Online
            </span>
          </div>
        </div>

        <h1
          className="ms-luxury-heading font-display font-bold tracking-[-0.032em] leading-[1.06] mx-auto max-w-[940px] bg-gradient-to-r from-emerald-600 via-teal-600 to-amber-500 dark:from-emerald-200 dark:via-white dark:to-amber-200 bg-clip-text text-transparent"
          style={{ fontSize: 'clamp(2.35rem, 5.6vw, 4.6rem)' }}
        >
          Create Websites, Apps &amp; Presentations in Seconds
        </h1>

        <p className="mt-5 text-[15px] sm:text-[18px] leading-[1.62] text-slate-600 dark:text-slate-300/95 max-w-2xl mx-auto">
          Describe your idea and launch into dedicated AI studios for responsive websites, interactive mobile-ready apps, and visual presentations.
        </p>

        <div className="mt-9 flex items-center justify-center">
          <button
            type="button"
            onClick={onGetStarted}
            className="ms-btn-crystal ms-diamond-shimmer group inline-flex items-center justify-center gap-2.5 px-9 py-4 rounded-2xl text-[16px] font-display cursor-pointer min-h-[56px]"
          >
            <span>Get Started</span>
            <ArrowRight
              size={18}
              strokeWidth={2.5}
              className="text-emerald-200 transition-transform duration-300 group-hover:translate-x-1"
            />
          </button>
        </div>
      </div>

      {/* Visitors & Views PIN section preserved cleanly below the fold for Menu jump */}
      <div className="relative z-10 w-full">
        <CommunityStatsBar />
      </div>
    </section>
  );
};
