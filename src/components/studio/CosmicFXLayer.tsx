import React, { useEffect, useRef } from 'react';

interface StarParticle {
  x: number;
  y: number;
  size: number;
  alpha: number;
  speed: number;
  depth: number;
  huePick: number;
}

/**
 * Interactive non-blocking ambient layer:
 * - Slow holographic aurora wave
 * - Lightweight parallax micro-stars canvas
 * - Soft cursor/touch spotlight tied to Ambient Accent Gem CSS variables
 * - Luminous ripple ring on button/card clicks & taps
 */
export const CosmicFXLayer: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const spotlightRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d') ?? null;
    const spotlight = spotlightRef.current;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let pointerX = width * 0.5;
    let pointerY = height * 0.35;
    let smoothX = pointerX;
    let smoothY = pointerY;

    const starCount = Math.min(58, Math.max(24, Math.floor((width * height) / 28000)));
    const stars: StarParticle[] = Array.from({ length: starCount }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      size: 0.9 + Math.random() * 1.5,
      alpha: 0.2 + Math.random() * 0.55,
      speed: 0.00018 + Math.random() * 0.00032,
      depth: 0.3 + Math.random() * 0.9,
      huePick: i % 3,
    }));

    const resize = () => {
      if (!canvas || !ctx) return;
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    const handlePointerMove = (e: PointerEvent) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const handlePointerDown = (e: PointerEvent) => {
      if (prefersReduced) return;
      const target = e.target as HTMLElement | null;
      if (!target || !target.closest('button, a, [role="button"]')) return;
      const ring = document.createElement('span');
      ring.className = 'ms-touch-ripple';
      ring.style.left = `${e.clientX}px`;
      ring.style.top = `${e.clientY}px`;
      document.body.appendChild(ring);
      window.setTimeout(() => {
        if (ring.parentNode) ring.parentNode.removeChild(ring);
      }, 650);
    };
    document.addEventListener('pointerdown', handlePointerDown, { passive: true });

    const tick = () => {
      smoothX += (pointerX - smoothX) * 0.08;
      smoothY += (pointerY - smoothY) * 0.08;

      if (spotlight) {
        spotlight.style.background = `radial-gradient(380px circle at ${smoothX}px ${smoothY}px, rgba(var(--ms-accent-1-rgb), 0.13), rgba(var(--ms-accent-2-rgb), 0.05) 38%, transparent 72%)`;
      }

      if (canvas && ctx) {
        ctx.clearRect(0, 0, width, height);
        const styles = getComputedStyle(document.documentElement);
        const c1 = styles.getPropertyValue('--ms-accent-1-rgb').trim() || '16, 185, 129';
        const c2 = styles.getPropertyValue('--ms-accent-2-rgb').trim() || '234, 179, 8';
        const c3 = styles.getPropertyValue('--ms-accent-3-rgb').trim() || '45, 212, 191';
        const normX = (smoothX / Math.max(1, width) - 0.5) * 26;
        const normY = (smoothY / Math.max(1, height) - 0.5) * 18;

        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          if (!prefersReduced) {
            s.y -= s.speed;
            if (s.y < -0.02) {
              s.y = 1.02;
              s.x = Math.random();
            }
          }
          const px = s.x * width + normX * s.depth;
          const py = s.y * height + normY * s.depth;
          const rgb = s.huePick === 0 ? c1 : s.huePick === 1 ? c2 : c3;
          ctx.fillStyle = `rgba(${rgb}, ${s.alpha})`;
          ctx.beginPath();
          ctx.arc(px, py, s.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[1] overflow-hidden"
    >
      <div className="ms-aurora-wave absolute -inset-[12%] opacity-65 dark:opacity-100" />
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full opacity-70 dark:opacity-90" />
      <div
        ref={spotlightRef}
        className="absolute inset-0 transition-opacity duration-300 opacity-75 dark:opacity-100"
      />
    </div>
  );
};
