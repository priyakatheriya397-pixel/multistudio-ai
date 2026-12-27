import React, { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, RotateCcw, Sparkles } from 'lucide-react';
import { FarmingItem } from '../../studio/farmingData';
import { playGrowStepChime, playHarvestFanfare } from '../../studio/exploreAudio';

interface FarmingGrowGameProps {
  item: FarmingItem;
  onBack: () => void;
}

interface GameStepDef {
  step: number;
  title: string;
  prompt: string;
  buttonLabel: string;
  emoji: string;
  doneNote: string;
}

export const FarmingGrowGame: React.FC<FarmingGrowGameProps> = ({ item, onBack }) => {
  const isMushroom = item.gameMode === 'mushroom';
  const fruitColor = item.fruitColor || item.accentColor || '#ef4444';

  const steps: GameStepDef[] = useMemo(() => {
    if (isMushroom) {
      return [
        {
          step: 1,
          title: 'Fill Grow Bag',
          prompt: `First put clean moist straw & compost into the grow bag for ${item.name}.`,
          buttonLabel: 'Add Compost / Straw',
          emoji: '🌾',
          doneNote: 'Substrate bed is ready inside the bag!',
        },
        {
          step: 2,
          title: 'Mix Spawn',
          prompt: `Now sprinkle fresh white ${item.name} spawn evenly into the substrate.`,
          buttonLabel: 'Add Mushroom Spawn',
          emoji: '⚪',
          doneNote: 'White mycelium threads are spreading fast!',
        },
        {
          step: 3,
          title: 'Mist Humidity',
          prompt: 'Spray fine cool water droplets to maintain 80–85% indoor humidity.',
          buttonLabel: 'Spray Water Mist',
          emoji: '💧',
          doneNote: 'Perfect moisture! The bag is fully colonized!',
        },
        {
          step: 4,
          title: 'Fresh Air & Light',
          prompt: 'Give gentle fresh airflow and soft dim light so tiny pins start popping out.',
          buttonLabel: 'Fresh Air & Care',
          emoji: '🌬️',
          doneNote: 'Healthy baby mushroom pins are budding everywhere!',
        },
        {
          step: 5,
          title: 'Harvest Time',
          prompt: `Your ${item.name} clusters are plump and ready! Harvest them fresh now.`,
          buttonLabel: `Harvest ${item.name}!`,
          emoji: '🧺',
          doneNote: `Fresh organic ${item.name} harvested!`,
        },
      ];
    }

    return [
      {
        step: 1,
        title: 'Add Soil',
        prompt: `First put rich, well-drained soil in the pot for your ${item.name}.`,
        buttonLabel: 'Put Soil in Pot',
        emoji: '🪴',
        doneNote: 'Soft fertile soil is ready in the pot!',
      },
      {
        step: 2,
        title: 'Plant Seeds',
        prompt: `Now plant the ${item.name} seeds gently into the warm soil.`,
        buttonLabel: 'Plant the Seeds',
        emoji: '🌱',
        doneNote: 'Seeds are planted and a tiny sprout popped up!',
      },
      {
        step: 3,
        title: 'Water & Fertilizer',
        prompt: 'Pour fresh water and add organic fertilizer to feed the growing roots.',
        buttonLabel: 'Water & Fertilize',
        emoji: '💧',
        doneNote: 'Leaves grew tall, lush, and strong!',
      },
      {
        step: 4,
        title: 'Sunlight & Care',
        prompt: 'Give bright warm sunlight and gentle care so flowers and buds bloom.',
        buttonLabel: 'Give Sunlight & Care',
        emoji: '☀️',
        doneNote: `Flowers opened—ripe ${item.name} is forming!`,
      },
      {
        step: 5,
        title: 'Harvest!',
        prompt: `Harvest ripe, fresh ${item.name} straight into your basket!`,
        buttonLabel: `Harvest Ripe ${item.name}!`,
        emoji: '🧺',
        doneNote: `Amazing harvest! Fresh ${item.name} picked!`,
      },
    ];
  }, [isMushroom, item.name]);

  // completedSteps: 0 = nothing done yet, 1..5 = how many steps completed
  const [completedSteps, setCompletedSteps] = useState(0);
  const [burstKey, setBurstKey] = useState(0);

  const isFinished = completedSteps >= steps.length;
  const activeStep = steps[Math.min(completedSteps, steps.length - 1)];

  const handleAction = () => {
    if (isFinished) return;
    const next = completedSteps + 1;
    setCompletedSteps(next);
    setBurstKey((k) => k + 1);
    if (next >= steps.length) {
      playHarvestFanfare();
    } else {
      playGrowStepChime(next);
    }
  };

  const handleRestart = () => {
    setCompletedSteps(0);
    setBurstKey((k) => k + 1);
    playGrowStepChime(1);
  };

  const progressPct = Math.round((completedSteps / steps.length) * 100);

  // Use light/dark stroke adaptively for white mushrooms/cauliflower/jasmine
  const isLightFruit =
    fruitColor.toLowerCase() === '#f8fafc' ||
    fruitColor.toLowerCase() === '#f1f5f9' ||
    fruitColor.toLowerCase() === '#e2e8f0';
  const fruitStroke = isLightFruit ? '#94a3b8' : 'rgba(0,0,0,0.16)';

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Top Minimal White Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[13.5px] font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <ArrowLeft size={16} />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <span className="text-lg leading-none" aria-hidden="true">
              {item.emoji}
            </span>
            <h1 className="text-[15px] font-bold text-slate-900 truncate">
              Grow {item.name}
            </h1>
          </div>

          <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[12px] font-bold whitespace-nowrap">
            {isFinished ? 'Done!' : `Step ${completedSteps + 1}/5`}
          </span>
        </div>

        {/* Thin progress bar */}
        <div className="h-1 w-full bg-slate-100 overflow-hidden">
          <div
            className="h-full bg-[linear-gradient(90deg,#10b981,#eab308)] transition-all duration-500 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      {/* Main Game Stage */}
      <main className="flex-1 flex flex-col justify-between max-w-3xl w-full mx-auto px-4 py-5 gap-5">
        {/* Step chips strip */}
        <div className="flex items-center justify-between gap-1.5">
          {steps.map((s) => {
            const done = completedSteps >= s.step;
            const current = !isFinished && completedSteps + 1 === s.step;
            return (
              <div
                key={s.step}
                className={`flex-1 flex flex-col items-center gap-1 py-2 px-1 rounded-xl border text-center transition-all duration-300 ${
                  done
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                    : current
                    ? 'bg-amber-50 border-amber-300 text-amber-900 shadow-sm'
                    : 'bg-slate-50 border-slate-200 text-slate-400'
                }`}
              >
                <span className="text-base leading-none">{done ? '✅' : s.emoji}</span>
                <span className="text-[10.5px] font-bold leading-tight truncate max-w-full">
                  {s.step}
                </span>
              </div>
            );
          })}
        </div>

        {/* Interactive Visual SVG Stage */}
        <div
          key={burstKey}
          className={`relative w-full aspect-[4/3] sm:aspect-[16/10] rounded-3xl border overflow-hidden flex items-center justify-center transition-colors duration-700 ${
            isMushroom
              ? completedSteps >= 4
                ? 'bg-gradient-to-b from-slate-100 via-sky-50 to-emerald-50 border-sky-200'
                : 'bg-gradient-to-b from-slate-100 via-slate-50 to-amber-50/40 border-slate-200'
              : completedSteps >= 4
              ? 'bg-gradient-to-b from-amber-100 via-sky-50 to-emerald-50 border-amber-200'
              : completedSteps >= 3
              ? 'bg-gradient-to-b from-sky-100 via-sky-50 to-emerald-50/70 border-sky-200'
              : 'bg-gradient-to-b from-sky-50 via-white to-emerald-50/50 border-slate-200'
          }`}
        >
          {/* Status badge floating inside scene */}
          <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
            <span className="px-3 py-1 rounded-full bg-white/90 backdrop-blur border border-slate-200 text-[12px] font-bold text-slate-700 shadow-sm">
              {completedSteps === 0
                ? isMushroom
                  ? 'Empty Grow Bag'
                  : 'Empty Terracotta Pot'
                : steps[completedSteps - 1].doneNote}
            </span>
          </div>

          {/* Celebration confetti sparkles on completion */}
          {isFinished && (
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              {[
                { left: '14%', top: '24%', char: '✨' },
                { left: '26%', top: '18%', char: '🎉' },
                { left: '72%', top: '22%', char: '✨' },
                { left: '84%', top: '32%', char: '🌟' },
                { left: '48%', top: '14%', char: '🎉' },
              ].map((p, idx) => (
                <span
                  key={idx}
                  className="absolute text-2xl animate-bounce"
                  style={{ left: p.left, top: p.top }}
                >
                  {p.char}
                </span>
              ))}
            </div>
          )}

          {/* SVG Illustration */}
          {isMushroom ? (
            <svg viewBox="0 0 360 250" className="w-full h-full max-w-[440px] select-none">
              {/* Soft indoor humidity dome / air rays at Step 4+ */}
              {completedSteps >= 4 && (
                <g opacity="0.65">
                  <path
                    d="M42 52 Q95 36 148 52 T254 52 T324 46"
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="3"
                    strokeLinecap="round"
                  >
                    <animate
                      attributeName="stroke-dasharray"
                      values="0,240;140,120;240,0"
                      dur="2.4s"
                      repeatCount="indefinite"
                    />
                  </path>
                  <path
                    d="M52 72 Q105 56 158 72 T264 72 T318 68"
                    fill="none"
                    stroke="#0ea5e9"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    opacity="0.7"
                  />
                  <circle cx="180" cy="40" r="24" fill="#e0f2fe" opacity="0.55" />
                </g>
              )}

              {/* Water mist droplets at Step 3 */}
              {completedSteps === 3 && (
                <g fill="#38bdf8">
                  {[95, 130, 165, 200, 235, 265].map((x, i) => (
                    <circle key={x} cx={x} cy="60" r="3.5" opacity="0.85">
                      <animate
                        attributeName="cy"
                        values={`${46 + (i % 2) * 14};142;${46 + (i % 2) * 14}`}
                        dur={`${0.9 + i * 0.12}s`}
                        repeatCount="indefinite"
                      />
                      <animate
                        attributeName="opacity"
                        values="0.9;0.2;0.9"
                        dur={`${0.9 + i * 0.12}s`}
                        repeatCount="indefinite"
                      />
                    </circle>
                  ))}
                </g>
              )}

              {/* Wooden shelf surface */}
              <rect x="45" y="210" width="270" height="14" rx="7" fill="#d6b48a" />
              <rect x="55" y="224" width="250" height="6" rx="3" fill="#b48a5c" opacity="0.45" />

              {/* Grow bag outline */}
              <path
                d="M110 112 L250 112 L262 210 L98 210 Z"
                fill="#f1f5f9"
                stroke="#94a3b8"
                strokeWidth="3"
                strokeLinejoin="round"
              />

              {/* Step 1: Straw compost fills the bag */}
              {completedSteps >= 1 && (
                <g>
                  <path
                    d="M112 128 L248 128 L259 208 L101 208 Z"
                    fill="#92623a"
                  />
                  {/* straw texture flecks */}
                  <g stroke="#d6b48a" strokeWidth="2.5" strokeLinecap="round" opacity="0.7">
                    <line x1="126" y1="146" x2="146" y2="142" />
                    <line x1="170" y1="158" x2="194" y2="152" />
                    <line x1="210" y1="144" x2="232" y2="150" />
                    <line x1="138" y1="178" x2="164" y2="174" />
                    <line x1="196" y1="184" x2="224" y2="178" />
                    <line x1="156" y1="196" x2="180" y2="194" />
                  </g>
                </g>
              )}

              {/* Step 2: Spawn grains & spreading white mycelium */}
              {completedSteps >= 2 && (
                <g>
                  {[
                    [134, 138], [158, 150], [182, 136], [206, 152], [228, 140],
                    [144, 168], [176, 166], [216, 170], [160, 188], [200, 190],
                  ].map(([cx, cy], idx) => (
                    <circle
                      key={idx}
                      cx={cx}
                      cy={cy}
                      r={completedSteps >= 3 ? 11 : 4.5}
                      fill="#f8fafc"
                      opacity={completedSteps >= 3 ? 0.72 : 0.95}
                    />
                  ))}
                </g>
              )}

              {/* Step 3+: Heavy mycelium frosting across bag */}
              {completedSteps >= 3 && (
                <path
                  d="M113 130 Q145 124 180 128 T247 130 L256 206 L104 206 Z"
                  fill="#f8fafc"
                  opacity="0.58"
                />
              )}

              {/* Step 4: Tiny mushroom pins */}
              {completedSteps === 4 && (
                <g>
                  {[
                    { x: 138, s: 0.7 },
                    { x: 165, s: 0.85 },
                    { x: 192, s: 0.9 },
                    { x: 222, s: 0.75 },
                  ].map((m, i) => (
                    <g key={i} transform={`translate(${m.x}, 126) scale(${m.s})`}>
                      <rect x="-4" y="-12" width="8" height="16" rx="3" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
                      <path
                        d="M-14 -10 Q0 -26 14 -10 Z"
                        fill={fruitColor}
                        stroke={fruitStroke}
                        strokeWidth="1.5"
                      />
                    </g>
                  ))}
                </g>
              )}

              {/* Step 5: Lush full-grown mushroom cluster + harvest basket */}
              {completedSteps >= 5 && (
                <g>
                  {[
                    { x: 122, y: 128, s: 1.05 },
                    { x: 152, y: 122, s: 1.3 },
                    { x: 184, y: 120, s: 1.45 },
                    { x: 218, y: 124, s: 1.25 },
                    { x: 244, y: 130, s: 0.95 },
                  ].map((m, i) => (
                    <g key={i} transform={`translate(${m.x}, ${m.y})`}>
                      <g transform={`scale(${m.s})`}>
                        <rect x="-5" y="-18" width="10" height="24" rx="4" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
                        <path
                          d="M-18 -14 Q0 -36 18 -14 Q0 -8 -18 -14 Z"
                          fill={fruitColor}
                          stroke={fruitStroke}
                          strokeWidth="1.6"
                        />
                        <circle cx="-5" cy="-22" r="2.2" fill="#ffffff" opacity="0.55" />
                        <animateTransform
                          attributeName="transform"
                          type="translate"
                          values="0,0;0,-4;0,0"
                          dur="1.8s"
                          begin={`${i * 0.12}s`}
                          repeatCount="indefinite"
                          additive="sum"
                        />
                      </g>
                    </g>
                  ))}

                  {/* Mini Harvest Basket */}
                  <g transform="translate(278, 178)">
                    <path d="M-24 6 L24 6 L18 32 L-18 32 Z" fill="#d97706" stroke="#92400e" strokeWidth="2" />
                    <path d="M-18 6 Q0 -14 18 6" fill="none" stroke="#92400e" strokeWidth="3" />
                    <circle cx="-8" cy="4" r="7" fill={fruitColor} stroke={fruitStroke} strokeWidth="1.4" />
                    <circle cx="6" cy="2" r="8" fill={fruitColor} stroke={fruitStroke} strokeWidth="1.4" />
                    <circle cx="0" cy="-2" r="6.5" fill={fruitColor} stroke={fruitStroke} strokeWidth="1.4" />
                  </g>
                </g>
              )}

              {/* Bag cuff rim */}
              <rect x="104" y="106" width="152" height="10" rx="5" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2" />
            </svg>
          ) : (
            <svg viewBox="0 0 360 250" className="w-full h-full max-w-[440px] select-none">
              {/* Step 4+: Glowing rotating sun */}
              {completedSteps >= 4 && (
                <g transform="translate(285, 58)">
                  <circle cx="0" cy="0" r="34" fill="#fde047" opacity="0.32">
                    <animate attributeName="r" values="30;38;30" dur="2.2s" repeatCount="indefinite" />
                  </circle>
                  <circle cx="0" cy="0" r="21" fill="#facc15" />
                  <g>
                    {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                      <line
                        key={deg}
                        x1="0"
                        y1="-27"
                        x2="0"
                        y2="-36"
                        stroke="#eab308"
                        strokeWidth="3"
                        strokeLinecap="round"
                        transform={`rotate(${deg})`}
                      />
                    ))}
                    <animateTransform
                      attributeName="transform"
                      type="rotate"
                      from="0 0 0"
                      to="360 0 0"
                      dur="18s"
                      repeatCount="indefinite"
                    />
                  </g>
                </g>
              )}

              {/* Step 3: Water rain droplets + golden fertilizer sparkle */}
              {completedSteps === 3 && (
                <g>
                  {[128, 152, 178, 204, 228].map((x, idx) => (
                    <path
                      key={x}
                      d={`M${x} 42 Q${x - 4} 50 ${x} 54 Q${x + 4} 50 ${x} 42 Z`}
                      fill="#0ea5e9"
                    >
                      <animate
                        attributeName="transform"
                        type="translate"
                        values={`0,0;0,108;0,0`}
                        dur={`${0.85 + idx * 0.14}s`}
                        repeatCount="indefinite"
                      />
                      <animate
                        attributeName="opacity"
                        values="0.95;0.15;0.95"
                        dur={`${0.85 + idx * 0.14}s`}
                        repeatCount="indefinite"
                      />
                    </path>
                  ))}
                  {[144, 188, 212].map((x, idx) => (
                    <circle key={`f-${x}`} cx={x} cy="148" r="3.5" fill="#eab308">
                      <animate
                        attributeName="opacity"
                        values="0.3;1;0.3"
                        dur={`${1 + idx * 0.2}s`}
                        repeatCount="indefinite"
                      />
                    </circle>
                  ))}
                </g>
              )}

              {/* Ground shadow */}
              <ellipse cx="180" cy="222" rx="92" ry="10" fill="#cbd5e1" opacity="0.5" />

              {/* Step 2: Seeds dropping + tiny sprout */}
              {completedSteps === 2 && (
                <g>
                  {[152, 180, 208].map((x, i) => (
                    <ellipse key={x} cx={x} cy={156 + (i % 2) * 3} rx="5" ry="3.5" fill="#fde68a" stroke="#92400e" strokeWidth="1.2" />
                  ))}
                  <path
                    d="M180 156 Q179 138 180 132"
                    stroke="#16a34a"
                    strokeWidth="4"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <ellipse cx="171" cy="130" rx="10" ry="5" fill="#22c55e" transform="rotate(-24 171 130)" />
                  <ellipse cx="189" cy="130" rx="10" ry="5" fill="#4ade80" transform="rotate(24 189 130)" />
                </g>
              )}

              {/* Step 3: Taller lush plant */}
              {completedSteps === 3 && (
                <g>
                  <path
                    d="M180 156 Q178 122 180 92"
                    stroke="#15803d"
                    strokeWidth="6"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <ellipse cx="158" cy="126" rx="20" ry="9" fill="#22c55e" transform="rotate(-22 158 126)" />
                  <ellipse cx="202" cy="122" rx="20" ry="9" fill="#16a34a" transform="rotate(20 202 122)" />
                  <ellipse cx="160" cy="98" rx="17" ry="8" fill="#4ade80" transform="rotate(-28 160 98)" />
                  <ellipse cx="200" cy="96" rx="17" ry="8" fill="#22c55e" transform="rotate(28 200 96)" />
                  <ellipse cx="180" cy="82" rx="9" ry="15" fill="#4ade80" />
                </g>
              )}

              {/* Step 4 & 5: Full blooming / fruiting plant */}
              {completedSteps >= 4 && (
                <g>
                  {/* Main stems */}
                  <path d="M180 156 Q176 108 180 68" stroke="#15803d" strokeWidth="7" strokeLinecap="round" fill="none" />
                  <path d="M180 128 Q148 112 130 92" stroke="#16a34a" strokeWidth="4.5" strokeLinecap="round" fill="none" />
                  <path d="M180 122 Q212 108 232 88" stroke="#16a34a" strokeWidth="4.5" strokeLinecap="round" fill="none" />

                  {/* Foliage leaves */}
                  <ellipse cx="145" cy="128" rx="24" ry="10" fill="#16a34a" transform="rotate(-24 145 128)" />
                  <ellipse cx="216" cy="124" rx="24" ry="10" fill="#15803d" transform="rotate(20 216 124)" />
                  <ellipse cx="134" cy="94" rx="22" ry="10" fill="#22c55e" transform="rotate(-18 134 94)" />
                  <ellipse cx="228" cy="90" rx="22" ry="10" fill="#22c55e" transform="rotate(18 228 90)" />
                  <ellipse cx="158" cy="74" rx="20" ry="9" fill="#4ade80" transform="rotate(-32 158 74)" />
                  <ellipse cx="204" cy="72" rx="20" ry="9" fill="#4ade80" transform="rotate(32 204 72)" />
                  <ellipse cx="180" cy="56" rx="11" ry="18" fill="#22c55e" />

                  {/* Step 4 flowers */}
                  {completedSteps === 4 && (
                    <g>
                      {[
                        [138, 102],
                        [222, 98],
                        [162, 82],
                        [200, 78],
                      ].map(([cx, cy], idx) => (
                        <g key={idx}>
                          <circle cx={cx} cy={cy} r="7" fill="#fef08a" stroke="#eab308" strokeWidth="1.5" />
                          <circle cx={cx} cy={cy} r="2.8" fill="#f59e0b" />
                        </g>
                      ))}
                    </g>
                  )}

                  {/* Step 5 ripe fruits/crops */}
                  {completedSteps >= 5 && (
                    <g>
                      {[
                        { x: 136, y: 108, r: 13 },
                        { x: 222, y: 104, r: 13 },
                        { x: 162, y: 84, r: 11.5 },
                        { x: 198, y: 82, r: 12 },
                        { x: 180, y: 116, r: 14 },
                      ].map((f, i) => (
                        <g key={i}>
                          <circle
                            cx={f.x}
                            cy={f.y}
                            r={f.r}
                            fill={fruitColor}
                            stroke={fruitStroke}
                            strokeWidth="1.8"
                          >
                            <animate
                              attributeName="r"
                              values={`${f.r};${f.r + 1.5};${f.r}`}
                              dur="1.6s"
                              begin={`${i * 0.14}s`}
                              repeatCount="indefinite"
                            />
                          </circle>
                          <circle cx={f.x - f.r * 0.3} cy={f.y - f.r * 0.3} r={f.r * 0.24} fill="#ffffff" opacity="0.55" />
                        </g>
                      ))}

                      {/* Harvest basket beside pot */}
                      <g transform="translate(278, 184)">
                        <path d="M-26 6 L26 6 L19 34 L-19 34 Z" fill="#d97706" stroke="#92400e" strokeWidth="2" />
                        <path d="M-19 6 Q0 -16 19 6" fill="none" stroke="#92400e" strokeWidth="3" />
                        <circle cx="-10" cy="4" r="8" fill={fruitColor} stroke={fruitStroke} strokeWidth="1.4" />
                        <circle cx="8" cy="3" r="8.5" fill={fruitColor} stroke={fruitStroke} strokeWidth="1.4" />
                        <circle cx="0" cy="-2" r="7.5" fill={fruitColor} stroke={fruitStroke} strokeWidth="1.4" />
                      </g>
                    </g>
                  )}
                </g>
              )}

              {/* Step 1+: Rich dark soil mound inside pot */}
              {completedSteps >= 1 && (
                <ellipse cx="180" cy="158" rx="60" ry="11" fill="#5c3a21" />
              )}

              {/* Terracotta Pot */}
              <path
                d="M118 162 L242 162 L226 220 L134 220 Z"
                fill="#c2633a"
                stroke="#9a4220"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              {/* Pot rim */}
              <rect
                x="110"
                y="150"
                width="140"
                height="16"
                rx="6"
                fill="#d97648"
                stroke="#9a4220"
                strokeWidth="2.5"
              />
              {/* Highlight on pot */}
              <path d="M132 172 L143 214" stroke="#e9a17f" strokeWidth="4" strokeLinecap="round" opacity="0.45" />
            </svg>
          )}
        </div>

        {/* Bottom Prompt & Big Action Button */}
        <div className="rounded-3xl bg-white border border-slate-200 shadow-[0_8px_30px_rgba(15,23,42,0.06)] p-5 space-y-4">
          {!isFinished ? (
            <>
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-2xl shrink-0">
                  {activeStep.emoji}
                </div>
                <div className="min-w-0">
                  <div className="text-[11.5px] font-extrabold uppercase tracking-wider text-emerald-700">
                    Step {activeStep.step} of {steps.length} · {activeStep.title}
                  </div>
                  <p className="text-[15.5px] font-semibold text-slate-900 leading-snug mt-0.5">
                    {activeStep.prompt}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAction}
                className="w-full py-4 px-5 rounded-2xl text-[16px] font-extrabold text-[#04110b] bg-[linear-gradient(135deg,#10b981,#eab308)] hover:brightness-105 active:scale-[0.99] shadow-[0_8px_24px_rgba(16,185,129,0.28)] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{activeStep.emoji}</span>
                <span>{activeStep.buttonLabel}</span>
              </button>
            </>
          ) : (
            <div className="text-center space-y-4">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[13px] font-bold">
                <CheckCircle2 size={16} />
                <span>Harvest Complete!</span>
              </div>
              <div>
                <h2 className="text-[20px] font-extrabold text-slate-900 flex items-center justify-center gap-2">
                  <span>{item.emoji}</span>
                  <span>You grew fresh {item.name}!</span>
                  <Sparkles size={18} className="text-amber-500" />
                </h2>
                <p className="text-[13.5px] text-slate-600 mt-1">
                  {item.harvest}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleRestart}
                  className="py-3.5 px-4 rounded-2xl text-[14px] font-bold border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RotateCcw size={16} />
                  <span>Play Again</span>
                </button>
                <button
                  type="button"
                  onClick={onBack}
                  className="py-3.5 px-4 rounded-2xl text-[14px] font-extrabold text-[#04110b] bg-[linear-gradient(135deg,#10b981,#eab308)] hover:brightness-105 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Back to Guide</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
