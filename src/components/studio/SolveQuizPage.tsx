import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Brain,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  RefreshCw,
  Share2,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import {
  HallOfFameEntry,
  QuizQuestion,
  addHallOfFameWinner,
  buildFreshQuizSet,
  getFullDailyQuestionBank,
  getTodayQuizDateKey,
  loadHallOfFame,
} from '../../studio/quizBank';
import { sanitizeDisplayName } from '../../studio/sanitize';
import { playPartyPopSound } from '../../studio/uiSounds';
import { BrandEmblem } from './BrandEmblem';

type QuizPhase = 'hub' | 'active' | 'result';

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
  gravity: number;
  drag: number;
  alpha: number;
}

const PASS_SCORE = 30;
const QUIZ_LENGTH = 40;
const CONFETTI_COLORS = ['#facc15', '#fde047', '#22d3ee', '#a78bfa', '#10b981', '#ffffff'];

function renderCertificateToCanvas(
  canvas: HTMLCanvasElement,
  recipientName: string,
  score: number,
  total: number,
  dateStr: string
): void {
  const W = 1600;
  const H = 1130;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Deep obsidian luxury backdrop
  const bg = ctx.createRadialGradient(W / 2, H * 0.35, 80, W / 2, H / 2, W * 0.72);
  bg.addColorStop(0, '#13182b');
  bg.addColorStop(0.6, '#0a0d18');
  bg.addColorStop(1, '#04060c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle corner cyan/gold luminous washes
  const glowLeft = ctx.createRadialGradient(180, 180, 10, 180, 180, 520);
  glowLeft.addColorStop(0, 'rgba(34, 211, 238, 0.14)');
  glowLeft.addColorStop(1, 'transparent');
  ctx.fillStyle = glowLeft;
  ctx.fillRect(0, 0, W, H);

  const glowRight = ctx.createRadialGradient(W - 180, H - 180, 10, W - 180, H - 180, 540);
  glowRight.addColorStop(0, 'rgba(250, 204, 21, 0.15)');
  glowRight.addColorStop(1, 'transparent');
  ctx.fillStyle = glowRight;
  ctx.fillRect(0, 0, W, H);

  // Outer gold foil double frame
  const goldGrad = ctx.createLinearGradient(0, 0, W, H);
  goldGrad.addColorStop(0, '#fde047');
  goldGrad.addColorStop(0.35, '#eab308');
  goldGrad.addColorStop(0.68, '#fef08a');
  goldGrad.addColorStop(1, '#b45309');

  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 10;
  ctx.strokeRect(42, 42, W - 84, H - 84);

  ctx.strokeStyle = 'rgba(250, 204, 21, 0.42)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(66, 66, W - 132, H - 132);

  // Ornate corner diamond accents
  const corners = [
    [66, 66],
    [W - 66, 66],
    [66, H - 66],
    [W - 66, H - 66],
  ];
  ctx.fillStyle = '#fde047';
  for (const [cx, cy] of corners) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-10, -10, 20, 20);
    ctx.restore();
  }

  // Brand header
  ctx.textAlign = 'center';
  ctx.fillStyle = '#67e8f9';
  ctx.font = '700 28px "Outfit", system-ui, sans-serif';
  ctx.fillText('MULTI STUDIO  •  GRAND FINALE EDITION', W / 2, 168);

  // Title
  ctx.fillStyle = goldGrad;
  ctx.font = '800 72px Georgia, "Palatino Linotype", serif';
  ctx.fillText('Certificate of Excellence', W / 2, 268);

  // Horizontal decorative rule
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 260, 308);
  ctx.lineTo(W / 2 + 260, 308);
  ctx.stroke();

  // Presented to label
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('THIS CERTIFICATE IS PROUDLY PRESENTED TO', W / 2, 386);

  // Recipient Name (elegant serif calligraphy)
  ctx.fillStyle = '#ffffff';
  const safeName = recipientName.slice(0, 42);
  ctx.font = safeName.length > 26 ? 'italic 700 66px Georgia, serif' : 'italic 700 84px Georgia, serif';
  ctx.fillText(safeName, W / 2, 495);

  // Name underline
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 360, 526);
  ctx.lineTo(W / 2 + 360, 526);
  ctx.stroke();

  // Achievement description
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '400 29px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    'for outstanding achievement in the Solve Quiz & Logic Arena',
    W / 2,
    598
  );

  // Score pill highlight
  const pillW = 460;
  const pillH = 92;
  const pillX = W / 2 - pillW / 2;
  const pillY = 640;
  ctx.fillStyle = 'rgba(250, 204, 21, 0.12)';
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fde047';
  ctx.font = '800 44px "Outfit", system-ui, sans-serif';
  ctx.fillText(`SCORE: ${score} / ${total}`, W / 2, pillY + 61);

  // Bottom row: Date | Gold Seal | Signature
  const baseY = 890;

  // Date left
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(dateStr, 340, baseY);
  ctx.strokeStyle = 'rgba(148,163,184,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(210, baseY + 18);
  ctx.lineTo(470, baseY + 18);
  ctx.stroke();
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 20px "Outfit", system-ui, sans-serif';
  ctx.fillText('DATE AWARDED', 340, baseY + 52);

  // Center Official Gold Seal
  const sx = W / 2;
  const sy = baseY - 12;
  const sealGrad = ctx.createRadialGradient(sx - 18, sy - 18, 12, sx, sy, 86);
  sealGrad.addColorStop(0, '#fef08a');
  sealGrad.addColorStop(0.55, '#eab308');
  sealGrad.addColorStop(1, '#92400e');
  ctx.fillStyle = sealGrad;
  ctx.beginPath();
  ctx.arc(sx, sy, 78, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(sx, sy, 66, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#0b0e17';
  ctx.font = '800 18px "Outfit", system-ui, sans-serif';
  ctx.fillText('OFFICIAL', sx, sy - 18);
  ctx.font = '900 22px "Outfit", system-ui, sans-serif';
  ctx.fillText('MULTI', sx, sy + 6);
  ctx.fillText('STUDIO', sx, sy + 28);
  ctx.font = '700 13px "Outfit", system-ui, sans-serif';
  ctx.fillText('GOLD SEAL', sx, sy + 48);

  // Digital Signature right
  ctx.fillStyle = '#67e8f9';
  ctx.font = 'italic 700 38px Georgia, serif';
  ctx.fillText('MULTI STUDIO', W - 340, baseY);
  ctx.strokeStyle = 'rgba(148,163,184,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W - 470, baseY + 18);
  ctx.lineTo(W - 210, baseY + 18);
  ctx.stroke();
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 20px "Outfit", system-ui, sans-serif';
  ctx.fillText('GRAND FINALE EDITION', W - 340, baseY + 52);

  // Required Footer verification line
  ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
  ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Verified at MULTI STUDIO  •  Test your brain & win yours!', W / 2, H - 96);
}

interface SolveQuizPageProps {
  onGoHome: () => void;
}

export const SolveQuizPage: React.FC<SolveQuizPageProps> = ({ onGoHome }) => {
  const [phase, setPhase] = useState<QuizPhase>('hub');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [attemptNumber, setAttemptNumber] = useState(0);
  const usedIdsRef = useRef<Set<string>>(new Set());

  const [score, setScore] = useState(0);
  const [reviewOpen, setReviewOpen] = useState(false);

  // Certificate generator state
  const [fullName, setFullName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [certName, setCertName] = useState<string | null>(null);
  const [certDate, setCertDate] = useState<string>('');
  const certCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Hall of Fame
  const [hallOfFame, setHallOfFame] = useState<HallOfFameEntry[]>(() => loadHallOfFame());

  // Celebration confetti canvas on Pass
  const confettiRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const bankSize = useMemo(() => getFullDailyQuestionBank().length, []);
  const todayLabel = useMemo(() => getTodayQuizDateKey(), []);

  const launchPassConfetti = useCallback(() => {
    const canvas = confettiRef.current;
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
    const perSide = width < 640 ? 85 : 120;
    [0, 1].forEach((side) => {
      const ox = side === 0 ? 18 : width - 18;
      const oy = height - 18;
      const baseAngle = side === 0 ? -Math.PI * 0.34 : -Math.PI * 0.66;
      for (let i = 0; i < perSide; i++) {
        const angle = baseAngle + (Math.random() - 0.5) * 0.72;
        const speed = 11 + Math.random() * 14;
        pieces.push({
          x: ox,
          y: oy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          w: 11 + Math.random() * 9,
          h: 5 + Math.random() * 5,
          color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.24,
          tilt: Math.random() * Math.PI * 2,
          tiltSpeed: 0.08 + Math.random() * 0.12,
          gravity: 0.24 + Math.random() * 0.12,
          drag: 0.988,
          alpha: 1,
        });
      }
    });

    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    let frame = 0;
    const tick = () => {
      frame++;
      ctx.clearRect(0, 0, width, height);
      let alive = 0;
      for (const p of pieces) {
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.rotationSpeed;
        p.tilt += p.tiltSpeed;
        if (frame > 170) p.alpha = Math.max(0, p.alpha - 0.015);
        if (p.alpha <= 0.01 || p.y > height + 50) continue;
        alive++;
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.scale(1, Math.max(0.18, Math.abs(Math.cos(p.tilt))));
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (alive > 0 && frame < 320) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, width, height);
        rafRef.current = null;
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Re-render high-res canvas whenever certificate is created
  useEffect(() => {
    if (certName && certCanvasRef.current) {
      renderCertificateToCanvas(
        certCanvasRef.current,
        certName,
        score,
        QUIZ_LENGTH,
        certDate
      );
    }
  }, [certName, score, certDate]);

  const startFreshQuiz = () => {
    const nextAttempt = attemptNumber + 1;
    const { questions: freshSet, resetPool } = buildFreshQuizSet(
      usedIdsRef.current,
      nextAttempt
    );
    if (resetPool) {
      usedIdsRef.current = new Set();
    }
    freshSet.forEach((q) => usedIdsRef.current.add(q.id));

    setAttemptNumber(nextAttempt);
    setQuestions(freshSet);
    setAnswers({});
    setCurrentIdx(0);
    setScore(0);
    setReviewOpen(false);
    setCertName(null);
    setNameError(null);
    setPhase('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectOption = (questionId: string, optionIdx: number) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionIdx }));
  };

  const handleSubmitQuiz = () => {
    let earned = 0;
    for (const q of questions) {
      if (answers[q.id] === q.correctIndex) earned++;
    }
    setScore(earned);
    setPhase('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (earned >= PASS_SCORE) {
      playPartyPopSound();
      window.requestAnimationFrame(() => launchPassConfetti());
    }
  };

  const handleCreateCertificate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeDisplayName(fullName, 50);
    if (cleaned.length < 2) {
      setNameError('Please enter your full name.');
      return;
    }
    setNameError(null);
    const today = new Date().toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    setCertName(cleaned);
    setCertDate(today);
    const updated = addHallOfFameWinner(cleaned, score, QUIZ_LENGTH);
    setHallOfFame(updated);
  };

  const handleDownloadCertificate = () => {
    const canvas = certCanvasRef.current;
    if (!canvas || !certName) return;
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      const safeFile = certName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32) || 'winner';
      link.download = `multi-studio-certificate-${safeFile}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      // ignore export error
    }
  };

  const handleWhatsAppChallenge = () => {
    const url = typeof window !== 'undefined' ? window.location.origin : '';
    const msg = `🏆 I just scored ${score}/${QUIZ_LENGTH} on MULTI STUDIO Solve Quiz & won my official certificate! Can you beat my score? Try now: ${url}`;
    const waUrl = `https://wa.me/?text=${encodeURIComponent(msg)}`;
    const a = document.createElement('a');
    a.href = waUrl;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const activeQuestion = questions[currentIdx];
  const answeredCount = Object.keys(answers).length;
  const passed = score >= PASS_SCORE;

  return (
    <section className="relative flex-1 px-4 sm:px-6 lg:px-8 py-8 sm:py-12 max-w-4xl w-full mx-auto">
      <canvas
        ref={confettiRef}
        aria-hidden="true"
        className={`fixed inset-0 z-[120] pointer-events-none ${phase === 'result' && passed ? 'block' : 'hidden'}`}
      />

      {/* ───────── PHASE 1: LUXURY HUB & HALL OF FAME ───────── */}
      {phase === 'hub' && (
        <div className="space-y-8 animate-ms-fade-in">
          <div className="ms-liquid-glass rounded-3xl p-7 sm:p-10 text-center border border-amber-400/35 shadow-[0_24px_80px_rgba(0,0,0,0.45),0_0_40px_rgba(250,204,21,0.12)] space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/12 border border-amber-400/35 text-amber-200 text-[12px] font-bold tracking-[0.06em] uppercase">
              <Sparkles size={14} className="text-amber-300" />
              <span>Daily Fresh Challenge • {todayLabel}</span>
            </div>

            <div className="flex flex-col items-center gap-3">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500/25 via-cyan-500/20 to-violet-500/25 border border-amber-400/45 flex items-center justify-center shadow-[0_0_32px_rgba(250,204,21,0.28)]">
                <Trophy size={32} className="text-amber-300" />
              </div>
              <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] bg-gradient-to-r from-amber-200 via-white to-cyan-200 bg-clip-text text-transparent">
                MULTI STUDIO • Solve Quiz &amp; Logic Arena
              </h1>
              <p className="text-[15px] sm:text-[17px] text-slate-300 max-w-2xl leading-relaxed">
                Test your mastery across AI, Space, Science, Tech, Logic Puzzles, Pattern Recognition, and General Knowledge. Every attempt serves a fresh non-repeating set of 40 challenges from our {bankSize}+ daily bank.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl mx-auto">
              {[
                { label: 'Questions', value: '40 MCQs' },
                { label: 'Total Marks', value: '40 Marks' },
                { label: 'Pass Mark', value: '30 / 40' },
                { label: 'Daily Pool', value: `${bankSize}+` },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl bg-white/[0.05] border border-white/12 px-3 py-3"
                >
                  <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                    {stat.label}
                  </div>
                  <div className="font-display text-[18px] font-extrabold text-white mt-0.5">
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={startFreshQuiz}
                className="ms-btn-titanium ms-diamond-shimmer inline-flex items-center gap-2.5 px-8 py-4 rounded-2xl text-[15.5px] font-display cursor-pointer min-h-[54px]"
              >
                <Brain size={19} className="text-amber-300" />
                <span>Start 40-Question Challenge</span>
              </button>
              <button
                type="button"
                onClick={onGoHome}
                className="ms-btn-nebula px-5 py-4 rounded-2xl text-[14px] cursor-pointer min-h-[54px]"
              >
                Back to Home
              </button>
            </div>
          </div>

          {/* Live Top Achievers Hall of Fame */}
          <div className="ms-liquid-glass rounded-3xl p-6 sm:p-8 border border-cyan-400/25 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Award size={20} className="text-amber-300" />
                <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                  Top Achievers Hall of Fame
                </h2>
              </div>
              <span className="text-[12px] font-semibold text-cyan-200/80">
                Score 30+ / 40 to enter
              </span>
            </div>

            {hallOfFame.length === 0 ? (
              <div className="rounded-2xl bg-white/[0.04] border border-white/10 py-8 px-4 text-center text-[13.5px] text-slate-300">
                Be the first champion on today&apos;s leaderboard! Score <strong>30/40 or higher</strong> and create your certificate to appear here.
              </div>
            ) : (
              <div className="space-y-2">
                {hallOfFame.slice(0, 10).map((entry, idx) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-white/[0.05] border border-white/10 px-4 py-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-black shrink-0 ${
                          idx === 0
                            ? 'bg-amber-400 text-[#050811]'
                            : idx === 1
                            ? 'bg-slate-200 text-[#050811]'
                            : idx === 2
                            ? 'bg-amber-700 text-white'
                            : 'bg-white/10 text-slate-200'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[14px] font-bold text-white truncate">
                          {entry.name}
                        </div>
                        <div className="text-[11px] text-slate-400">{entry.date}</div>
                      </div>
                    </div>
                    <div className="font-mono text-[14px] font-extrabold text-amber-300 tabular-nums shrink-0">
                      {entry.score} / {entry.total}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ───────── PHASE 2: ONE-QUESTION-PER-PAGE NO-SPOILER QUIZ ───────── */}
      {phase === 'active' && activeQuestion && (
        <div className="space-y-5 animate-ms-fade-in">
          {/* Progress Header */}
          <div className="ms-liquid-glass rounded-2xl p-4 space-y-2.5 border border-cyan-400/25">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
              <span className="font-display font-bold text-white">
                Question {currentIdx + 1} of {QUIZ_LENGTH}
              </span>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-[11px] font-bold text-cyan-200">
                  {activeQuestion.category}
                </span>
                <span className="text-[12px] text-slate-300 tabular-nums">
                  {answeredCount}/{QUIZ_LENGTH} answered
                </span>
              </div>
            </div>
            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 via-violet-400 to-amber-300 transition-all duration-300"
                style={{ width: `${((currentIdx + 1) / QUIZ_LENGTH) * 100}%` }}
              />
            </div>
          </div>

          {/* Sleek Question Card — STRICT NO-SPOILER NEUTRAL SELECTION */}
          <div className="ms-liquid-glass rounded-3xl p-6 sm:p-8 border border-white/14 shadow-[0_22px_60px_rgba(0,0,0,0.45)] space-y-6">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug">
              {activeQuestion.question}
            </h2>

            <div className="space-y-3" role="radiogroup" aria-label={`Question ${currentIdx + 1} options`}>
              {activeQuestion.options.map((opt, oIdx) => {
                const isSelected = answers[activeQuestion.id] === oIdx;
                const letter = ['A', 'B', 'C', 'D'][oIdx];
                return (
                  <button
                    key={`${activeQuestion.id}-${oIdx}`}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => handleSelectOption(activeQuestion.id, oIdx)}
                    className={`w-full text-left rounded-2xl px-4 sm:px-5 py-4 border transition-all duration-200 flex items-center gap-3.5 cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-500/22 border-cyan-400 ring-2 ring-cyan-400/50 shadow-[0_0_24px_rgba(34,211,238,0.22)] text-white'
                        : 'bg-white/[0.04] border-white/14 hover:bg-white/[0.08] hover:border-violet-400/50 text-slate-200'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center text-[13px] font-extrabold shrink-0 transition-colors ${
                        isSelected
                          ? 'bg-gradient-to-br from-cyan-400 to-violet-500 text-[#050811]'
                          : 'bg-white/10 text-slate-300 border border-white/15'
                      }`}
                    >
                      {letter}
                    </span>
                    <span className="text-[15px] sm:text-[15.5px] font-medium flex-1">
                      {opt}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        isSelected ? 'border-cyan-300 bg-cyan-400/30' : 'border-slate-500'
                      }`}
                    >
                      {isSelected && <span className="w-2.5 h-2.5 rounded-full bg-cyan-300" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Previous / Next / Submit Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="ms-btn-circuit inline-flex items-center gap-1.5 px-5 py-3 rounded-2xl text-[14px] disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft size={17} />
              <span>Previous</span>
            </button>

            {currentIdx < QUIZ_LENGTH - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIdx((i) => Math.min(QUIZ_LENGTH - 1, i + 1))}
                className="ms-btn-nebula inline-flex items-center gap-1.5 px-6 py-3 rounded-2xl text-[14px] cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight size={17} />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmitQuiz}
                className="ms-btn-titanium ms-diamond-shimmer inline-flex items-center gap-2 px-7 py-3 rounded-2xl text-[14.5px] font-display cursor-pointer"
              >
                <Trophy size={17} className="text-amber-300" />
                <span>Submit Quiz</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* ───────── PHASE 3: STRICT PASS / FAIL RESULTS & CERTIFICATE ───────── */}
      {phase === 'result' && (
        <div className="space-y-6 animate-ms-fade-in">
          <div
            className={`ms-liquid-glass rounded-3xl p-7 sm:p-10 text-center border space-y-5 ${
              passed
                ? 'border-amber-400/50 shadow-[0_24px_80px_rgba(250,204,21,0.2)]'
                : 'border-rose-400/45 shadow-[0_24px_80px_rgba(244,63,94,0.16)]'
            }`}
          >
            <div className="flex flex-col items-center gap-3">
              {passed ? (
                <div className="w-16 h-16 rounded-2xl bg-amber-400/20 border border-amber-300/60 flex items-center justify-center">
                  <Trophy size={34} className="text-amber-300" />
                </div>
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-rose-500/20 border border-rose-400/55 flex items-center justify-center">
                  <XCircle size={34} className="text-rose-300" />
                </div>
              )}

              <h1
                className={`font-display text-2xl sm:text-4xl font-extrabold tracking-[-0.02em] ${
                  passed
                    ? 'bg-gradient-to-r from-amber-200 via-white to-emerald-200 bg-clip-text text-transparent'
                    : 'text-rose-200'
                }`}
              >
                {passed
                  ? 'CONGRATULATIONS! YOU PASSED'
                  : 'NOT PASSED (Minimum 30/40 Required)'}
              </h1>

              <div className="font-mono text-4xl sm:text-5xl font-black text-white tabular-nums">
                {score} <span className="text-slate-400 text-2xl sm:text-3xl">/ {QUIZ_LENGTH}</span>
              </div>

              <p className="text-[14.5px] text-slate-300 max-w-lg">
                {passed
                  ? 'Incredible performance! Claim your official gold-bordered MULTI STUDIO Certificate of Excellence below and challenge your friends.'
                  : 'Keep sharpening your mind! Click below to launch a brand-new set of 40 completely different questions.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={startFreshQuiz}
                className={`${passed ? 'ms-btn-nebula' : 'ms-btn-titanium ms-diamond-shimmer'} inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl text-[14.5px] cursor-pointer`}
              >
                <RefreshCw size={16} />
                <span>{passed ? 'Take New Challenge' : 'Retry with New Questions'}</span>
              </button>

              <button
                type="button"
                onClick={() => setReviewOpen((v) => !v)}
                className="ms-btn-circuit inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl text-[14px] cursor-pointer"
              >
                <CheckCircle2 size={16} />
                <span>{reviewOpen ? 'Hide Answer Review' : 'Review Answers'}</span>
              </button>
            </div>
          </div>

          {/* ─── INSTANT CERTIFICATE GENERATOR (UNLOCKED FOR >= 30) ─── */}
          {passed && (
            <div className="ms-liquid-glass rounded-3xl p-6 sm:p-8 border border-amber-400/40 space-y-5">
              <div className="flex items-center gap-2.5">
                <BrandEmblem size={28} />
                <div>
                  <h2 className="font-display text-xl font-bold text-white">
                    Claim Your Official Certificate
                  </h2>
                  <p className="text-[12.5px] text-slate-300">
                    Enter your name to render and download your personalized Certificate of Excellence.
                  </p>
                </div>
              </div>

              <form onSubmit={handleCreateCertificate} className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (nameError) setNameError(null);
                  }}
                  placeholder="Enter Your Full Name"
                  maxLength={50}
                  aria-label="Enter Your Full Name"
                  className="flex-1 rounded-2xl bg-black/45 border border-amber-400/35 focus:border-amber-300 px-4 py-3.5 text-[15px] text-white placeholder:text-slate-400 outline-none"
                />
                <button
                  type="submit"
                  className="ms-btn-titanium ms-diamond-shimmer px-6 py-3.5 rounded-2xl text-[14.5px] font-display cursor-pointer shrink-0"
                >
                  Create Certificate
                </button>
              </form>
              {nameError && (
                <p role="alert" className="text-[12.5px] text-rose-300 font-medium">
                  {nameError}
                </p>
              )}

              {certName && (
                <div className="space-y-4 pt-2">
                  {/* Live High-Res Gold-Bordered Certificate Preview */}
                  <div className="rounded-2xl overflow-hidden border-2 border-amber-400/60 shadow-[0_24px_70px_rgba(0,0,0,0.65)] bg-[#060912]">
                    <canvas
                      ref={certCanvasRef}
                      aria-label={`Certificate of Excellence for ${certName}`}
                      className="w-full h-auto block"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={handleDownloadCertificate}
                      className="ms-btn-crystal ms-diamond-shimmer inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl text-[14.5px] cursor-pointer"
                    >
                      <Download size={17} />
                      <span>Download Certificate</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleWhatsAppChallenge}
                      className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl text-[14.5px] font-bold text-white bg-gradient-to-r from-emerald-600 to-green-500 border border-emerald-300/60 hover:brightness-110 transition-all cursor-pointer shadow-[0_10px_28px_rgba(16,185,129,0.35)]"
                    >
                      <Share2 size={16} />
                      <span>Challenge Friends on WhatsApp</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ─── FULL ANSWER REVIEW (ONLY AFTER SUBMISSION) ─── */}
          {reviewOpen && (
            <div className="ms-liquid-glass rounded-3xl p-5 sm:p-7 border border-white/12 space-y-3">
              <h3 className="font-display text-lg font-bold text-white mb-2">
                Full Answer Review ({score} / {QUIZ_LENGTH})
              </h3>
              <div className="space-y-3 max-h-[60vh] overflow-y-auto studio-scroll pr-1">
                {questions.map((q, idx) => {
                  const chosen = answers[q.id];
                  const isCorrect = chosen === q.correctIndex;
                  return (
                    <div
                      key={q.id}
                      className={`rounded-2xl p-4 border space-y-1.5 ${
                        isCorrect
                          ? 'bg-emerald-500/10 border-emerald-400/35'
                          : 'bg-rose-500/10 border-rose-400/35'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[13.5px] font-bold text-white leading-snug">
                          {idx + 1}. {q.question}
                        </span>
                        {isCorrect ? (
                          <CheckCircle2 size={17} className="text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle size={17} className="text-rose-400 shrink-0 mt-0.5" />
                        )}
                      </div>
                      <div className="text-[12.5px] text-slate-200">
                        Your answer:{' '}
                        <span className={isCorrect ? 'text-emerald-300 font-semibold' : 'text-rose-300 font-semibold'}>
                          {typeof chosen === 'number' ? q.options[chosen] : 'Not answered'}
                        </span>
                      </div>
                      {!isCorrect && (
                        <div className="text-[12.5px] text-emerald-300">
                          Correct answer: <span className="font-semibold">{q.options[q.correctIndex]}</span>
                        </div>
                      )}
                      <div className="text-[11.5px] text-slate-400">{q.explanation}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
