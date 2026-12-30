import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { playPartyPopSound } from '../../studio/uiSounds';
import { BrandEmblem } from './BrandEmblem';

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: string;
  rotation: number;
  rotationSpeed: number;
  tilt: number;
  tiltSpeed: number;
  swayPhase: number;
  swayAmp: number;
  gravity: number;
  drag: number;
  alpha: number;
  shape: 'ribbon' | 'rect' | 'circle';
}

const FOIL_PALETTE = [
  '#facc15', // metallic gold
  '#fde047', // bright champagne gold
  '#22d3ee', // electric cyan
  '#67e8f9', // ice cyan
  '#a78bfa', // royal violet
  '#c084fc', // prism purple
  '#10b981', // emerald
  '#34d399', // bright emerald
  '#ffffff', // specular foil white
];

interface ExitCelebrationModalProps {
  /** True when user is on the root Home screen (so Back button inside inner pages navigates cleanly to Home instead). */
  isAtRootHome: boolean;
  /** True when the app is unlocked & ready (not showing login/onboarding/intro). */
  enabled: boolean;
}

/**
 * Invisible exit-intent & mobile Back-button celebration interceptor.
 * ZERO visible "Exit" buttons in UI — fires twin bottom-corner HTML5 Canvas
 * metallic confetti cannons + celebratory Web Audio pop + frosted-glass
 * "Thanks for visiting MULTI STUDIO!" card on every visit/exit attempt.
 */
export const ExitCelebrationModal: React.FC<ExitCelebrationModalProps> = ({
  isAtRootHome,
  enabled,
}) => {
  const [visible, setVisible] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const piecesRef = useRef<ConfettiPiece[]>([]);
  const armedRef = useRef(true);
  const guardPushedRef = useRef(false);
  const pendingOnReturnRef = useRef(false);
  const isAtRootHomeRef = useRef(isAtRootHome);
  const enabledRef = useRef(enabled);

  useEffect(() => {
    isAtRootHomeRef.current = isAtRootHome;
  }, [isAtRootHome]);

  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  const stopConfetti = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    piecesRef.current = [];
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, []);

  const launchConfetti = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const pieces: ConfettiPiece[] = [];
    const countPerSide = width < 640 ? 95 : 135;

    // Fire twin party-popper cannons from BOTH bottom corners upward
    [0, 1].forEach((side) => {
      const originX = side === 0 ? 18 : width - 18;
      const originY = height - 18;
      const baseAngle = side === 0 ? -Math.PI * 0.34 : -Math.PI * 0.66;

      for (let i = 0; i < countPerSide; i++) {
        const spread = (Math.random() - 0.5) * 0.72;
        const angle = baseAngle + spread;
        const speed = 11 + Math.random() * 14 + (height > 800 ? 3 : 0);
        const roll = Math.random();
        const shape: ConfettiPiece['shape'] =
          roll < 0.55 ? 'ribbon' : roll < 0.88 ? 'rect' : 'circle';

        pieces.push({
          x: originX + (Math.random() - 0.5) * 20,
          y: originY + (Math.random() - 0.5) * 16,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          w: shape === 'ribbon' ? 12 + Math.random() * 10 : 7 + Math.random() * 6,
          h: shape === 'ribbon' ? 4 + Math.random() * 3.5 : 6 + Math.random() * 6,
          color: FOIL_PALETTE[Math.floor(Math.random() * FOIL_PALETTE.length)],
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.24,
          tilt: Math.random() * Math.PI * 2,
          tiltSpeed: 0.08 + Math.random() * 0.14,
          swayPhase: Math.random() * Math.PI * 2,
          swayAmp: 0.4 + Math.random() * 1.1,
          gravity: 0.22 + Math.random() * 0.14,
          drag: 0.986 + Math.random() * 0.006,
          alpha: 1,
          shape,
        });
      }
    });

    piecesRef.current = pieces;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);

    let frame = 0;
    const render = () => {
      frame++;
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      let alive = 0;
      for (const p of piecesRef.current) {
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.swayPhase += 0.06;
        p.x += p.vx + Math.sin(p.swayPhase) * p.swayAmp;
        p.y += p.vy;
        p.rotation += p.rotationSpeed;
        p.tilt += p.tiltSpeed;

        if (frame > 180) {
          p.alpha = Math.max(0, p.alpha - 0.012);
        }

        if (p.alpha <= 0.01 || p.y > h + 60) continue;
        alive++;

        const scaleY = Math.cos(p.tilt);
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.scale(1, Math.abs(scaleY) < 0.15 ? 0.15 : scaleY);
        ctx.fillStyle = p.color;

        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.w * 0.34, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          // Subtle specular foil highlight on positive face
          if (scaleY > 0.35) {
            ctx.fillStyle = 'rgba(255,255,255,0.45)';
            ctx.fillRect(-p.w / 2, -p.h / 2, p.w * 0.35, p.h);
          }
        }
        ctx.restore();
      }

      if (alive > 0 && frame < 340) {
        rafRef.current = requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, w, h);
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(render);
  }, []);

  const triggerCelebration = useCallback(() => {
    if (!enabledRef.current || !armedRef.current) return;
    armedRef.current = false;
    setVisible(true);
    playPartyPopSound();
    // Wait one tick so canvas is sized cleanly inside viewport
    window.requestAnimationFrame(() => launchConfetti());
  }, [launchConfetti]);

  const armHistoryGuard = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      if (!window.history.state?.msExitGuard) {
        window.history.pushState({ msExitGuard: true }, '', window.location.href);
      }
      guardPushedRef.current = true;
    } catch {
      // ignore history restrictions
    }
  }, []);

  const handleClose = useCallback(() => {
    setVisible(false);
    stopConfetti();
    // Re-arm cleanly so it triggers again on the next exit/back attempt
    window.setTimeout(() => {
      armedRef.current = true;
      guardPushedRef.current = false;
      if (enabledRef.current && isAtRootHomeRef.current) {
        armHistoryGuard();
      }
    }, 350);
  }, [stopConfetti, armHistoryGuard]);

  // Arm root history guard when on Home
  useEffect(() => {
    if (enabled && isAtRootHome && !guardPushedRef.current) {
      armHistoryGuard();
    }
  }, [enabled, isAtRootHome, armHistoryGuard]);

  useEffect(() => {
    if (!enabled) return;

    const onPopState = () => {
      if (!isAtRootHomeRef.current) return;
      // Re-push sentinel immediately so mobile stays on page to show the celebration popup
      try {
        window.history.pushState({ msExitGuard: true }, '', window.location.href);
      } catch {
        // ignore
      }
      triggerCelebration();
    };

    const onMouseLeave = (e: MouseEvent) => {
      // Desktop exit intent toward browser top bar / close tab
      if (e.clientY <= 12 && !e.relatedTarget) {
        triggerCelebration();
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        // Remember user switched away / pressed mobile Home/exit
        if (armedRef.current) pendingOnReturnRef.current = true;
      } else if (pendingOnReturnRef.current) {
        pendingOnReturnRef.current = false;
        triggerCelebration();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && visible) handleClose();
    };

    window.addEventListener('popstate', onPopState);
    document.addEventListener('mouseleave', onMouseLeave);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('popstate', onPopState);
      document.removeEventListener('mouseleave', onMouseLeave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [enabled, visible, triggerCelebration, handleClose]);

  useEffect(() => {
    return () => stopConfetti();
  }, [stopConfetti]);

  return (
    <>
      {/* Fullscreen transparent HTML5 Canvas Confetti Cannons */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`fixed inset-0 z-[130] pointer-events-none ${visible ? 'block' : 'hidden'}`}
      />

      {/* Sleek Frosted-Glass Celebration Popup */}
      {visible && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Thanks for visiting MULTI STUDIO"
          className="fixed inset-0 z-[125] flex items-center justify-center p-4 bg-black/48 backdrop-blur-md"
          onClick={handleClose}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-ms-modal-in relative w-full max-w-md rounded-3xl bg-[#0a0f1e]/90 border border-cyan-400/40 backdrop-blur-2xl p-7 sm:p-8 text-center shadow-[0_32px_90px_rgba(0,0,0,0.7),0_0_50px_rgba(34,211,238,0.22)] space-y-5"
          >
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close popup"
              className="absolute top-3.5 right-3.5 w-8 h-8 rounded-xl border border-white/15 bg-white/[0.06] text-slate-300 hover:text-white hover:border-cyan-400/60 flex items-center justify-center cursor-pointer transition-colors"
            >
              <X size={16} />
            </button>

            <div className="flex flex-col items-center gap-3">
              <div className="relative">
                <BrandEmblem
                  size={56}
                  className="drop-shadow-[0_0_24px_rgba(250,204,21,0.55)]"
                />
                <Sparkles
                  size={20}
                  className="absolute -top-1 -right-2 text-amber-300 animate-pulse"
                />
              </div>

              <h2 className="font-display text-2xl sm:text-[27px] font-extrabold tracking-[-0.02em] bg-gradient-to-r from-amber-200 via-white to-cyan-200 bg-clip-text text-transparent leading-tight">
                Thanks for visiting MULTI STUDIO!
              </h2>

              <p className="text-[14px] text-slate-300 leading-relaxed max-w-xs">
                We hope you enjoyed creating websites, apps, presentations, and games with us.
              </p>
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="ms-btn-crystal ms-diamond-shimmer w-full py-3 rounded-2xl text-[14.5px] font-display cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
};
