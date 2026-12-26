import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calculator,
  CloudRain,
  Droplets,
  Gauge,
  Pause,
  Play,
  Radar,
  Scale,
  Sprout,
  Thermometer,
  Trophy,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import {
  BIGHA_PER_ACRE,
  CROPS_AND_MUSHROOMS,
  FIELD_RADAR_TELEMETRY,
  FarmSeason,
  TRACTORS,
  TractorSpec,
} from '../../studio/farmingData';
import {
  EngineHandle,
  playTractorHorn,
  startTractorEngine,
} from '../../studio/explorerAudio';

type FarmingTab = 'tractors' | 'profit' | 'battle' | 'radar';

interface ExploreFarmingPageProps {
  onBack?: () => void;
}

const SEASONS: FarmSeason[] = ['Rabi', 'Kharif', 'Zaid', 'Year-Round'];

function formatInr(amount: number): string {
  const abs = Math.abs(Math.round(amount));
  const formatted = abs.toLocaleString('en-IN');
  return amount < 0 ? `-₹${formatted}` : `₹${formatted}`;
}

const TractorExhaustVisual: React.FC<{ running: boolean; rpm: number }> = ({
  running,
  rpm,
}) => {
  const norm = Math.max(0, Math.min(1, (rpm - 600) / 1800));
  const puffCount = running ? Math.max(2, Math.round(2 + norm * 4)) : 0;
  const smokeOpacity = 0.28 + norm * 0.48;
  const smokeSpeed = `${Math.max(0.45, 1.35 - norm * 0.78)}s`;

  return (
    <div className="relative h-24 rounded-xl bg-gradient-to-b from-slate-900/90 via-[#071510]/90 to-[#040d09] border border-emerald-500/25 overflow-hidden flex items-end justify-between px-4 pb-2.5">
      {/* Subtle radar grid lines */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20 bg-[linear-gradient(rgba(16,185,129,0.22)_1px,transparent_1px),linear-gradient(90deg,rgba(16,185,129,0.22)_1px,transparent_1px)] bg-[size:18px_18px]"
      />

      {/* Stylized Tractor Silhouette + Animated Exhaust Stack */}
      <div className="relative z-10 flex items-end gap-2">
        <div className="relative">
          {/* Animated Exhaust Smoke Puffs */}
          {running &&
            Array.from({ length: puffCount }).map((_, idx) => (
              <span
                key={`${rpm > 1500 ? 'hi' : 'lo'}-${idx}`}
                style={{
                  animationDuration: smokeSpeed,
                  animationDelay: `${idx * 0.16}s`,
                  animationIterationCount: 'infinite',
                  opacity: smokeOpacity,
                }}
                className="ms-smoke-puff pointer-events-none absolute left-[22px] -top-2 w-4 h-4 rounded-full bg-slate-300/80 blur-[2px]"
              />
            ))}
          <svg
            viewBox="0 0 110 64"
            className={`w-24 h-14 transition-transform ${
              running ? 'animate-[ms-typing-dot_0.28s_ease-in-out_infinite]' : ''
            }`}
            style={
              running
                ? { animationDuration: `${Math.max(0.09, 0.28 - norm * 0.18)}s` }
                : undefined
            }
            aria-hidden="true"
          >
            {/* Exhaust pipe */}
            <rect x="26" y="8" width="5" height="22" rx="2" fill="#94a3b8" />
            <rect x="24" y="6" width="9" height="4" rx="1.5" fill="#cbd5e1" />
            {/* Hood */}
            <rect x="16" y="24" width="44" height="19" rx="4" fill="#10b981" />
            <rect x="16" y="30" width="22" height="8" rx="2" fill="#064e3b" opacity="0.7" />
            {/* Cab */}
            <rect x="56" y="12" width="28" height="31" rx="4" fill="#0f766e" stroke="#facc15" strokeWidth="1.5" />
            <rect x="61" y="16" width="18" height="14" rx="2" fill="#a7f3d0" opacity="0.6" />
            {/* Front headlight */}
            <circle cx="16" cy="30" r="3" fill={running ? '#fef08a' : '#64748b'} />
            {/* Rear big wheel */}
            <circle cx="72" cy="48" r="14" fill="#0f172a" stroke="#eab308" strokeWidth="2.5" />
            <circle cx="72" cy="48" r="6" fill="#eab308" />
            {/* Front wheel */}
            <circle cx="28" cy="51" r="9.5" fill="#0f172a" stroke="#34d399" strokeWidth="2" />
            <circle cx="28" cy="51" r="4" fill="#34d399" />
          </svg>
        </div>
      </div>

      {/* Live RPM Arc Readout */}
      <div className="relative z-10 text-right">
        <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-300/80">
          {running ? 'Engine Live' : 'Standby'}
        </div>
        <div
          className={`font-mono text-2xl font-extrabold tabular-nums leading-none mt-0.5 ${
            running
              ? rpm >= 2000
                ? 'text-amber-300 drop-shadow-[0_0_12px_rgba(250,204,21,0.55)]'
                : 'text-emerald-300'
              : 'text-slate-400'
          }`}
        >
          {running ? rpm : 0}
        </div>
        <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">
          RPM
        </div>
      </div>
    </div>
  );
};

export const ExploreFarmingPage: React.FC<ExploreFarmingPageProps> = ({ onBack }) => {
  const [activeTab, setActiveTab] = useState<FarmingTab>('tractors');

  // Tractor engine simulator state
  const [runningId, setRunningId] = useState<string | null>(null);
  const [rpmMap, setRpmMap] = useState<Record<string, number>>(() =>
    Object.fromEntries(TRACTORS.map((t) => [t.id, 950]))
  );
  const engineHandleRef = useRef<EngineHandle | null>(null);

  // Crop & mushroom 3D profit simulator state
  const [cropId, setCropId] = useState<string>(CROPS_AND_MUSHROOMS[4].id); // Button Mushroom showcase default
  const [landUnit, setLandUnit] = useState<'acre' | 'bigha'>('bigha');
  const [landSize, setLandSize] = useState<number>(2);
  const [season, setSeason] = useState<FarmSeason>('Rabi');
  const [growthStage, setGrowthStage] = useState<number>(2);
  const [autoGrow, setAutoGrow] = useState<boolean>(true);

  // Tractor Spec Battle state
  const [battleLeftId, setBattleLeftId] = useState<string>('swaraj-855');
  const [battleRightId, setBattleRightId] = useState<string>('john-deere-5310');

  useEffect(() => {
    return () => {
      engineHandleRef.current?.stop();
      engineHandleRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (activeTab !== 'profit' || !autoGrow) return;
    const timer = window.setInterval(() => {
      setGrowthStage((prev) => (prev + 1) % 4);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [activeTab, autoGrow]);

  const stopEngine = () => {
    engineHandleRef.current?.stop();
    engineHandleRef.current = null;
    setRunningId(null);
  };

  const handleToggleEngine = (tractor: TractorSpec) => {
    if (runningId === tractor.id) {
      stopEngine();
      return;
    }
    engineHandleRef.current?.stop();
    const currentRpm = rpmMap[tractor.id] ?? 950;
    const handle = startTractorEngine(currentRpm, tractor.engineProfile);
    engineHandleRef.current = handle;
    setRunningId(tractor.id);
  };

  const handleRpmChange = (tractor: TractorSpec, nextRpm: number) => {
    setRpmMap((prev) => ({ ...prev, [tractor.id]: nextRpm }));
    if (runningId === tractor.id) {
      engineHandleRef.current?.setRpm(nextRpm);
    }
  };

  const selectedCrop = useMemo(
    () => CROPS_AND_MUSHROOMS.find((c) => c.id === cropId) ?? CROPS_AND_MUSHROOMS[0],
    [cropId]
  );

  const profitCalc = useMemo(() => {
    const acres = landUnit === 'acre' ? landSize : landSize / BIGHA_PER_ACRE;
    const seasonMultiplier =
      season === selectedCrop.bestSeason || selectedCrop.bestSeason === 'Year-Round'
        ? 1.0
        : 0.78;
    const totalYieldKg = selectedCrop.yieldPerAcreKg * acres * seasonMultiplier;
    const totalCost = selectedCrop.costPerAcreInr * acres;
    const grossRevenue = totalYieldKg * selectedCrop.pricePerKgInr;
    const netProfit = grossRevenue - totalCost;
    const roiPercent = totalCost > 0 ? Math.round((netProfit / totalCost) * 100) : 0;
    return {
      acres,
      seasonMultiplier,
      totalYieldKg,
      totalCost,
      grossRevenue,
      netProfit,
      roiPercent,
      optimalSeason:
        season === selectedCrop.bestSeason || selectedCrop.bestSeason === 'Year-Round',
    };
  }, [selectedCrop, landSize, landUnit, season]);

  const leftTractor = useMemo(
    () => TRACTORS.find((t) => t.id === battleLeftId) ?? TRACTORS[0],
    [battleLeftId]
  );
  const rightTractor = useMemo(
    () => TRACTORS.find((t) => t.id === battleRightId) ?? TRACTORS[2],
    [battleRightId]
  );

  const battleMetrics = useMemo(() => {
    const rows = [
      {
        label: 'Horsepower',
        unit: 'HP',
        a: leftTractor.hp,
        b: rightTractor.hp,
        higherWins: true,
      },
      {
        label: 'Torque',
        unit: 'Nm',
        a: leftTractor.torqueNm,
        b: rightTractor.torqueNm,
        higherWins: true,
      },
      {
        label: 'Lifting Capacity',
        unit: 'kg',
        a: leftTractor.liftingKg,
        b: rightTractor.liftingKg,
        higherWins: true,
      },
      {
        label: 'Fuel Mileage Score',
        unit: '/100',
        a: leftTractor.mileageScore,
        b: rightTractor.mileageScore,
        higherWins: true,
      },
    ];
    let aWins = 0;
    let bWins = 0;
    rows.forEach((r) => {
      if (r.a > r.b) aWins++;
      else if (r.b > r.a) bWins++;
    });
    return { rows, aWins, bWins };
  }, [leftTractor, rightTractor]);

  const TABS: Array<{ id: FarmingTab; label: string; icon: React.ReactNode }> = [
    { id: 'tractors', label: 'RPM Sound Garage', icon: <Gauge size={15} /> },
    { id: 'profit', label: '3D Crop & Mushroom Calc', icon: <Calculator size={15} /> },
    { id: 'battle', label: 'Tractor Spec Battle', icon: <Scale size={15} /> },
    { id: 'radar', label: 'Holographic Field Radar', icon: <Radar size={15} /> },
  ];

  return (
    <div className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Top Holographic Header */}
      <div className="ms-liquid-glass ms-laser-border rounded-3xl p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-emerald-400/30 text-[12px] font-semibold text-emerald-700 dark:text-emerald-200 hover:bg-emerald-500/15 cursor-pointer"
              >
                <ArrowLeft size={13} />
                <span>Hub</span>
              </button>
            )}
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-[11.5px] font-bold uppercase tracking-[0.12em] text-emerald-700 dark:text-emerald-300">
              <Radar size={12} />
              Agri-Tech Holographic HUD
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] bg-gradient-to-r from-emerald-600 via-teal-600 to-amber-500 dark:from-emerald-300 dark:via-teal-100 dark:to-amber-300 bg-clip-text text-transparent">
            🚜 Explore Farming
          </h1>
          <p className="text-[14px] sm:text-[15px] text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
            Rev real diesel tractor RPM engines, simulate 3D soil-to-harvest crop &amp; mushroom profits, battle any two tractors head-to-head, and monitor live field radar telemetry.
          </p>
        </div>

        {/* Live Field Weather Chip */}
        <div className="flex flex-wrap items-center gap-3 px-4 py-3 rounded-2xl bg-emerald-950/10 dark:bg-[#04120c]/80 border border-emerald-500/25 shrink-0">
          <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-800 dark:text-emerald-100">
            <Thermometer size={15} className="text-amber-500 dark:text-amber-300" />
            <span className="tabular-nums">24°C</span>
          </div>
          <span className="w-px h-4 bg-emerald-500/25" />
          <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-800 dark:text-emerald-100">
            <Droplets size={15} className="text-cyan-500 dark:text-cyan-300" />
            <span className="tabular-nums">Moisture 68%</span>
          </div>
          <span className="w-px h-4 bg-emerald-500/25" />
          <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-800 dark:text-emerald-100">
            <Wind size={15} className="text-emerald-600 dark:text-emerald-300" />
            <span className="tabular-nums">11 km/h</span>
          </div>
        </div>
      </div>

      {/* Animated Tractor-Tread Divider */}
      <div className="ms-tread-divider opacity-80" aria-hidden="true" />

      {/* Section Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-bold transition-all cursor-pointer border whitespace-nowrap ${
                active
                  ? 'bg-[linear-gradient(135deg,#10b981,#eab308)] text-[#04110b] border-transparent shadow-[0_8px_24px_rgba(16,185,129,0.28)]'
                  : 'ms-liquid-glass text-slate-700 dark:text-slate-200 hover:border-emerald-400/50'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: TRACTOR SOUND & RPM THROTTLE SIMULATOR */}
      {activeTab === 'tractors' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {TRACTORS.map((tractor) => {
            const isRunning = runningId === tractor.id;
            const rpm = rpmMap[tractor.id] ?? 950;
            return (
              <div
                key={tractor.id}
                className={`ms-liquid-glass ms-tilt-card rounded-2xl p-5 flex flex-col gap-4 relative overflow-hidden ${
                  isRunning ? 'ring-2 ring-emerald-400/70' : ''
                }`}
              >
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${tractor.accentGradient} opacity-65`}
                />

                <div className="relative z-10 flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-emerald-700 dark:text-emerald-300">
                      {tractor.flag} {tractor.country} · {tractor.cylinders} Cyl
                    </div>
                    <h2 className="font-display text-[19px] font-bold text-slate-900 dark:text-white leading-tight mt-0.5">
                      {tractor.name}
                    </h2>
                    <p className="text-[12px] text-slate-600 dark:text-slate-300 mt-1">
                      {tractor.highlight}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-amber-500/18 border border-amber-400/40 font-mono text-[12px] font-bold text-amber-700 dark:text-amber-300 shrink-0 tabular-nums">
                    {tractor.hp} HP
                  </span>
                </div>

                {/* Live Animated Diesel Exhaust & RPM Readout */}
                <div className="relative z-10">
                  <TractorExhaustVisual running={isRunning} rpm={rpm} />
                </div>

                {/* RPM Throttle Slider */}
                <div className="relative z-10 space-y-1.5">
                  <div className="flex items-center justify-between text-[11.5px] font-semibold">
                    <span className="text-slate-600 dark:text-slate-300">
                      Throttle Slider (Idle → Redline)
                    </span>
                    <span className="font-mono text-emerald-700 dark:text-emerald-300 tabular-nums">
                      {rpm} RPM
                    </span>
                  </div>
                  <input
                    type="range"
                    min={600}
                    max={2400}
                    step={50}
                    value={rpm}
                    aria-label={`${tractor.name} engine RPM throttle`}
                    onChange={(e) => handleRpmChange(tractor, Number(e.target.value))}
                    className="w-full accent-emerald-500 cursor-pointer h-2 rounded-lg"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-slate-400">
                    <span>600 Idle</span>
                    <span>1500 PTO</span>
                    <span>2400 Max</span>
                  </div>
                </div>

                {/* Live Sound Buttons */}
                <div className="relative z-10 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleToggleEngine(tractor)}
                    className={`min-h-[42px] px-3 py-2 rounded-xl text-[12.5px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                      isRunning
                        ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-md'
                        : 'bg-[linear-gradient(135deg,#10b981,#eab308)] text-[#04110b] hover:brightness-105'
                    }`}
                  >
                    {isRunning ? <VolumeX size={15} /> : <Volume2 size={15} />}
                    <span>{isRunning ? 'Stop Engine' : '🔊 Rev Engine'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => playTractorHorn(tractor.hornPitch)}
                    className="min-h-[42px] px-3 py-2 rounded-xl text-[12.5px] font-bold bg-white/80 dark:bg-white/10 border border-amber-400/45 text-amber-700 dark:text-amber-300 hover:bg-amber-500/18 cursor-pointer transition-colors"
                  >
                    📯 Test Horn
                  </button>
                </div>

                {/* Key Quick Specs */}
                <div className="relative z-10 grid grid-cols-3 gap-2 pt-2 border-t border-emerald-500/15 text-center text-[11px]">
                  <div>
                    <div className="text-slate-400 uppercase tracking-wider">Torque</div>
                    <div className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                      {tractor.torqueNm} Nm
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400 uppercase tracking-wider">Lift</div>
                    <div className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                      {tractor.liftingKg} kg
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400 uppercase tracking-wider">Fuel</div>
                    <div className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                      {tractor.fuelLph} L/h
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: 3D SOIL-TO-HARVEST CROP & MUSHROOM PROFIT CALCULATOR */}
      {activeTab === 'profit' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Controls Column */}
          <div className="lg:col-span-5 ms-liquid-glass ms-laser-border rounded-3xl p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-display font-bold text-lg">
              <Sprout size={20} />
              <span>Configure Plot &amp; Crop</span>
            </div>

            <div className="space-y-2">
              <label className="text-[12px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Select Crop or Mushroom
              </label>
              <div className="grid grid-cols-2 gap-2">
                {CROPS_AND_MUSHROOMS.map((item) => {
                  const active = item.id === cropId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setCropId(item.id);
                        setSeason(item.bestSeason);
                      }}
                      className={`px-3 py-2.5 rounded-xl text-left text-[12.5px] font-semibold border transition-all cursor-pointer ${
                        active
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-900 dark:text-emerald-100 shadow-sm'
                          : 'bg-white/60 dark:bg-white/[0.04] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-emerald-400/50'
                      }`}
                    >
                      <span className="mr-1.5">{item.emoji}</span>
                      <span>{item.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[12px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Land Size
                </label>
                <div className="inline-flex rounded-lg bg-slate-200/80 dark:bg-white/10 p-0.5 text-[11.5px] font-bold">
                  <button
                    type="button"
                    onClick={() => setLandUnit('bigha')}
                    className={`px-2.5 py-1 rounded-md cursor-pointer ${
                      landUnit === 'bigha'
                        ? 'bg-emerald-500 text-[#04110b]'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Bigha
                  </button>
                  <button
                    type="button"
                    onClick={() => setLandUnit('acre')}
                    className={`px-2.5 py-1 rounded-md cursor-pointer ${
                      landUnit === 'acre'
                        ? 'bg-emerald-500 text-[#04110b]'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Acre
                  </button>
                </div>
              </div>
              <input
                type="range"
                min={0.5}
                max={12}
                step={0.5}
                value={landSize}
                onChange={(e) => setLandSize(Number(e.target.value))}
                className="w-full accent-amber-400 cursor-pointer"
              />
              <div className="flex justify-between text-[12px] font-mono text-slate-600 dark:text-slate-300">
                <span>
                  {landSize} {landUnit === 'acre' ? 'Acres' : 'Bigha'}
                </span>
                <span className="text-emerald-600 dark:text-emerald-300">
                  ≈ {profitCalc.acres.toFixed(2)} Acres
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[12px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Growing Season
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {SEASONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSeason(s)}
                    className={`py-2 rounded-xl text-[11.5px] font-bold border cursor-pointer transition-all ${
                      season === s
                        ? 'bg-amber-400 text-[#121006] border-amber-300'
                        : 'bg-white/60 dark:bg-white/[0.04] border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                {profitCalc.optimalSeason
                  ? `✅ Ideal season match for ${selectedCrop.name} (${selectedCrop.soilTemp}).`
                  : `⚠️ Off-season penalty (-22% yield). Best season: ${selectedCrop.bestSeason}.`}
              </p>
            </div>
          </div>

          {/* 3D Animated Soil-to-Harvest Stage + Profit HUD */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className="ms-liquid-glass rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-amber-600 dark:text-amber-300">
                    3D Soil-to-Harvest Stage · Day{' '}
                    {Math.round(((growthStage + 1) / 4) * selectedCrop.durationDays)} of{' '}
                    {selectedCrop.durationDays}
                  </div>
                  <h3 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    {selectedCrop.emoji} {selectedCrop.name} — {selectedCrop.stages[growthStage]}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setAutoGrow((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/18 border border-emerald-400/40 text-[12px] font-bold text-emerald-700 dark:text-emerald-200 cursor-pointer"
                >
                  {autoGrow ? <Pause size={13} /> : <Play size={13} />}
                  <span>{autoGrow ? 'Pause Cycle' : 'Play Cycle'}</span>
                </button>
              </div>

              {/* 3D Perspective Soil Plot Visual */}
              <div
                className="relative h-52 rounded-2xl overflow-hidden border border-emerald-500/30 bg-gradient-to-b from-[#071822] via-[#0b261c] to-[#040c08] flex items-center justify-center"
                style={{ perspective: '900px' }}
              >
                {/* Ambient Sunlight */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-12 right-12 w-40 h-40 rounded-full bg-amber-300/25 blur-3xl"
                />

                {/* Tilted 3D Soil Bed */}
                <div
                  className="relative w-[84%] h-32 rounded-2xl border-2 border-amber-500/40 shadow-[0_24px_45px_rgba(0,0,0,0.6)] transition-transform duration-700"
                  style={{
                    background: `linear-gradient(145deg, ${selectedCrop.bedColor}, #1e150e)`,
                    transform: 'rotateX(46deg) translateY(14px)',
                    transformStyle: 'preserve-3d',
                  }}
                >
                  {/* Furrow Rows */}
                  <div className="absolute inset-0 grid grid-cols-5 gap-3 p-3.5 items-center justify-items-center">
                    {Array.from({ length: 15 }).map((_, i) => {
                      const heightPx = 10 + growthStage * 16 + (i % 3) * 3;
                      return (
                        <div
                          key={i}
                          className="relative flex flex-col items-center justify-end w-full h-full"
                          style={{ transform: 'rotateX(-46deg)', transformOrigin: 'bottom center' }}
                        >
                          {selectedCrop.category === 'mushroom' ? (
                            <div
                              className="transition-all duration-700 flex flex-col items-center"
                              style={{ transform: `scale(${0.42 + growthStage * 0.25})` }}
                            >
                              <div
                                className="w-7 h-4 rounded-t-full shadow-md"
                                style={{ backgroundColor: selectedCrop.plantColor }}
                              />
                              <div className="w-2.5 h-3.5 bg-amber-100/85 rounded-b-sm" />
                            </div>
                          ) : (
                            <div
                              className="w-2 rounded-t-full transition-all duration-700 shadow-[0_0_12px_rgba(16,185,129,0.35)]"
                              style={{
                                height: `${heightPx}px`,
                                background: `linear-gradient(to top, #15803d, ${selectedCrop.plantColor})`,
                              }}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Stage Scrubber */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {selectedCrop.stages.map((st, idx) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => {
                      setAutoGrow(false);
                      setGrowthStage(idx);
                    }}
                    className={`px-2.5 py-2 rounded-xl text-[11.5px] font-bold border transition-all cursor-pointer ${
                      idx === growthStage
                        ? 'bg-emerald-500 text-[#04110b] border-emerald-400'
                        : idx < growthStage
                        ? 'bg-emerald-500/18 border-emerald-400/30 text-emerald-700 dark:text-emerald-200'
                        : 'bg-white/40 dark:bg-white/[0.04] border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {idx + 1}. {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Profit Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="ms-liquid-glass rounded-2xl p-4">
                <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold">
                  Est. Yield
                </div>
                <div className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-0.5">
                  {Math.round(profitCalc.totalYieldKg).toLocaleString('en-IN')} kg
                </div>
                <div className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-1">
                  ₹{selectedCrop.pricePerKgInr}/kg market avg
                </div>
              </div>
              <div className="ms-liquid-glass rounded-2xl p-4">
                <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold">
                  Input Cost
                </div>
                <div className="font-display text-2xl font-bold text-amber-600 dark:text-amber-300 tabular-nums mt-0.5">
                  {formatInr(profitCalc.totalCost)}
                </div>
                <div className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-1">
                  Gross: {formatInr(profitCalc.grossRevenue)}
                </div>
              </div>
              <div className="ms-liquid-glass ms-laser-border rounded-2xl p-4">
                <div className="text-[11px] uppercase tracking-wider text-emerald-700 dark:text-emerald-300 font-bold">
                  Est. Net Profit
                </div>
                <div className="font-display text-2xl font-extrabold text-emerald-600 dark:text-emerald-300 tabular-nums mt-0.5">
                  {formatInr(profitCalc.netProfit)}
                </div>
                <div className="text-[11.5px] font-semibold text-emerald-700 dark:text-emerald-200 mt-1">
                  ROI: +{profitCalc.roiPercent}%
                </div>
              </div>
            </div>

            {/* Water & Fertilizer Notes */}
            <div className="ms-liquid-glass rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12.5px]">
              <div className="flex items-start gap-2.5">
                <CloudRain size={17} className="text-cyan-500 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">Water &amp; Climate</div>
                  <div className="text-slate-600 dark:text-slate-300">{selectedCrop.waterNeed}</div>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Sprout size={17} className="text-emerald-500 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">
                    Fertilizer / Substrate
                  </div>
                  <div className="text-slate-600 dark:text-slate-300">
                    {selectedCrop.fertilizerNote}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: INTERACTIVE TRACTOR SPEC BATTLE */}
      {activeTab === 'battle' && (
        <div className="ms-liquid-glass ms-laser-border rounded-3xl p-5 sm:p-7 space-y-6">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            <select
              value={battleLeftId}
              onChange={(e) => setBattleLeftId(e.target.value)}
              aria-label="Select first tractor to compare"
              className="flex-1 rounded-xl bg-white dark:bg-[#08120e] border border-emerald-400/50 px-4 py-3 text-[14px] font-bold text-slate-900 dark:text-white outline-none cursor-pointer"
            >
              {TRACTORS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.flag} {t.name} ({t.hp} HP)
                </option>
              ))}
            </select>

            <div className="px-4 py-1.5 rounded-full bg-amber-400/20 border border-amber-400/50 font-display font-extrabold text-[13px] text-amber-700 dark:text-amber-300 text-center shrink-0">
              VS
            </div>

            <select
              value={battleRightId}
              onChange={(e) => setBattleRightId(e.target.value)}
              aria-label="Select second tractor to compare"
              className="flex-1 rounded-xl bg-white dark:bg-[#08120e] border border-amber-400/50 px-4 py-3 text-[14px] font-bold text-slate-900 dark:text-white outline-none cursor-pointer"
            >
              {TRACTORS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.flag} {t.name} ({t.hp} HP)
                </option>
              ))}
            </select>
          </div>

          <div className="ms-tread-divider opacity-65" aria-hidden="true" />

          {/* Animated Dual Comparison Power Bars */}
          <div className="space-y-5">
            {battleMetrics.rows.map((row) => {
              const maxVal = Math.max(row.a, row.b, 1);
              const pctA = Math.round((row.a / maxVal) * 100);
              const pctB = Math.round((row.b / maxVal) * 100);
              const aLead = row.a > row.b;
              const bLead = row.b > row.a;
              return (
                <div key={row.label} className="space-y-2">
                  <div className="flex items-center justify-between text-[13px] font-bold">
                    <span
                      className={`font-mono tabular-nums ${
                        aLead ? 'text-emerald-600 dark:text-emerald-300' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {row.a.toLocaleString()} {row.unit} {aLead ? '🏆' : ''}
                    </span>
                    <span className="uppercase tracking-[0.08em] text-[11.5px] text-slate-500 dark:text-slate-400">
                      {row.label}
                    </span>
                    <span
                      className={`font-mono tabular-nums ${
                        bLead ? 'text-amber-600 dark:text-amber-300' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {bLead ? '🏆 ' : ''}
                      {row.b.toLocaleString()} {row.unit}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 h-3.5">
                    <div className="bg-slate-200/80 dark:bg-white/10 rounded-full overflow-hidden flex justify-end">
                      <div
                        className="h-full rounded-full bg-gradient-to-l from-emerald-400 to-teal-500 transition-all duration-700"
                        style={{ width: `${pctA}%` }}
                      />
                    </div>
                    <div className="bg-slate-200/80 dark:bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 transition-all duration-700"
                        style={{ width: `${pctB}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Battle Verdict Banner */}
          <div className="rounded-2xl p-4 sm:p-5 bg-gradient-to-r from-emerald-500/15 via-transparent to-amber-500/15 border border-emerald-400/35 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Trophy size={24} className="text-amber-500 dark:text-amber-300 shrink-0" />
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  Battle Winner
                </div>
                <div className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  {battleMetrics.aWins > battleMetrics.bWins
                    ? `${leftTractor.name} (${battleMetrics.aWins}–${battleMetrics.bWins})`
                    : battleMetrics.bWins > battleMetrics.aWins
                    ? `${rightTractor.name} (${battleMetrics.bWins}–${battleMetrics.aWins})`
                    : `Dead Heat Draw (${battleMetrics.aWins}–${battleMetrics.bWins})`}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 text-[12px] font-mono text-slate-600 dark:text-slate-300">
              <span>{leftTractor.priceRange}</span>
              <span>vs</span>
              <span>{rightTractor.priceRange}</span>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: HOLOGRAPHIC FIELD RADAR HUD */}
      {activeTab === 'radar' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 ms-liquid-glass ms-laser-border rounded-3xl p-6 flex flex-col items-center justify-center gap-4">
            <div className="relative w-64 h-64 rounded-full bg-[#04140d] border-2 border-emerald-400/45 overflow-hidden shadow-[0_0_50px_rgba(16,185,129,0.22)]">
              {/* Concentric rings */}
              <div className="absolute inset-6 rounded-full border border-emerald-400/25" />
              <div className="absolute inset-14 rounded-full border border-emerald-400/25" />
              <div className="absolute inset-24 rounded-full border border-emerald-400/35" />
              <div className="absolute left-0 right-0 top-1/2 h-px bg-emerald-400/25" />
              <div className="absolute top-0 bottom-0 left-1/2 w-px bg-emerald-400/25" />

              {/* Rotating radar sweep */}
              <div
                aria-hidden="true"
                className="absolute inset-0 animate-[spin_4s_linear_infinite]"
                style={{
                  background:
                    'conic-gradient(from 0deg, transparent 0deg, rgba(16,185,129,0.42) 55deg, transparent 62deg)',
                }}
              />

              {/* Moisture/Crop pings */}
              <span className="absolute top-[28%] left-[60%] w-3 h-3 rounded-full bg-amber-300 shadow-[0_0_12px_#fde047] animate-pulse" />
              <span className="absolute top-[62%] left-[30%] w-2.5 h-2.5 rounded-full bg-emerald-300 shadow-[0_0_12px_#6ee7b7] animate-pulse" />
              <span className="absolute top-[42%] left-[38%] w-2 h-2 rounded-full bg-cyan-300 shadow-[0_0_10px_#67e8f9] animate-pulse" />
              <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-white" />
            </div>
            <div className="text-center">
              <div className="font-display font-bold text-slate-900 dark:text-white text-lg">
                Active Sector Scan · 12.4 Acres
              </div>
              <p className="text-[12.5px] text-slate-500 dark:text-slate-300">
                Soil hydration balanced · Next light irrigation window in 48 hours.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {FIELD_RADAR_TELEMETRY.map((metric) => (
              <div key={metric.label} className="ms-liquid-glass rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] font-semibold text-slate-600 dark:text-slate-300">
                    {metric.label}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                      metric.status === 'Monitor'
                        ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                        : 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    {metric.status}
                  </span>
                </div>
                <div className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {metric.value}
                </div>
                <div className="h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${
                      metric.status === 'Monitor'
                        ? 'bg-gradient-to-r from-amber-400 to-yellow-300'
                        : 'bg-gradient-to-r from-emerald-500 to-teal-300'
                    }`}
                    style={{ width: `${metric.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
