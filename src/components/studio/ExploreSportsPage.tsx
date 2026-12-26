import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Crosshair,
  Flame,
  Layers,
  Menu,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {
  BAT_BRANDS,
  BAT_ZONES,
  GEAR_XRAY_MATRIX,
  SCOREBOARD_TICKER_ITEMS,
  SPORTS_ENCYCLOPEDIA,
  recommendBatBrand,
} from '../../studio/sportsData';
import {
  BatZoneId,
  playBatZoneSound,
  playCricketCrack,
} from '../../studio/explorerAudio';

type SportsTab = 'bat-finder' | 'simulator' | 'matrix' | 'encyclopedia';

interface ExploreSportsPageProps {
  onBack?: () => void;
}

interface ShotResult {
  distanceM: number;
  outcome: 'SIX! 6' | 'FOUR! 4' | 'DOUBLE (2)' | 'DOT / CAUGHT';
  directionX: number; // -1 to 1 across stadium radar
  peakHeight: number;
  color: string;
  key: number;
}

const STYLE_OPTIONS = [
  { id: 'power-hitter', label: 'Power Hitter' },
  { id: 'classic-timer', label: 'Classic Timer' },
  { id: 'all-rounder', label: 'All-Rounder' },
  { id: 't20', label: 'Fast-Hand T20' },
];

const PITCH_OPTIONS = [
  { id: 'flat-deck', label: 'Flat Deck' },
  { id: 'green-seamer', label: 'Green Seamer' },
  { id: 'dry-spinner', label: 'Dry Spinner' },
  { id: 'bounce-turf', label: 'Bounce Turf' },
];

export const ExploreSportsPage: React.FC<ExploreSportsPageProps> = ({ onBack }) => {
  const [activeTab, setActiveTab] = useState<SportsTab>('bat-finder');
  const [menuOpen, setMenuOpen] = useState(false);

  // Interactive Bat Sweet-Spot & Brand Finder
  const [activeZone, setActiveZone] = useState<BatZoneId>('sweet-spot');
  const [pingPulse, setPingPulse] = useState(0);
  const [playingStyle, setPlayingStyle] = useState('power-hitter');
  const [pitchType, setPitchType] = useState('flat-deck');

  // Stadium Shot & Trajectory Simulator
  const [ballSpeed, setBallSpeed] = useState(138); // km/h
  const [swing, setSwing] = useState(2); // -10 to +10
  const [batAngle, setBatAngle] = useState(40); // deg
  const [shotResult, setShotResult] = useState<ShotResult | null>(null);

  // Gear Matrix
  const [matrixId, setMatrixId] = useState(GEAR_XRAY_MATRIX[0].id);

  // Encyclopedia
  const [sportFilter, setSportFilter] = useState<string>('all');
  const [sportSearch, setSportSearch] = useState('');
  const [selectedSportId, setSelectedSportId] = useState<string>('cricket');

  const recommendedBrand = useMemo(
    () => recommendBatBrand(playingStyle, pitchType),
    [playingStyle, pitchType]
  );

  const selectedMatrix = useMemo(
    () => GEAR_XRAY_MATRIX.find((m) => m.id === matrixId) ?? GEAR_XRAY_MATRIX[0],
    [matrixId]
  );

  const filteredSports = useMemo(() => {
    const q = sportSearch.trim().toLowerCase();
    return SPORTS_ENCYCLOPEDIA.filter((entry) => {
      if (sportFilter !== 'all' && entry.category !== sportFilter) return false;
      if (!q) return true;
      return (
        entry.name.toLowerCase().includes(q) ||
        entry.tagline.toLowerCase().includes(q) ||
        entry.topBrands.some((b) => b.toLowerCase().includes(q)) ||
        entry.microDetails.some(
          (m) => m.label.toLowerCase().includes(q) || m.detail.toLowerCase().includes(q)
        )
      );
    });
  }, [sportFilter, sportSearch]);

  const activeSport = useMemo(
    () =>
      filteredSports.find((s) => s.id === selectedSportId) ??
      filteredSports[0] ??
      SPORTS_ENCYCLOPEDIA[0],
    [filteredSports, selectedSportId]
  );

  const handleTapZone = (zone: BatZoneId) => {
    setActiveZone(zone);
    setPingPulse((p) => p + 1);
    playBatZoneSound(zone);
  };

  const handlePlayShot = () => {
    playCricketCrack();
    // Physics-inspired approximation for interactive stadium arc
    const speedBonus = (ballSpeed - 90) / 65; // 0..1
    const angleEfficiency = Math.sin((batAngle * Math.PI) / 90); // peak around 45°
    const swingPenalty = Math.abs(swing) * 2.1;
    const rawDist = 42 + speedBonus * 52 + angleEfficiency * 38 - swingPenalty;
    const distanceM = Math.max(18, Math.min(126, Math.round(rawDist)));

    let outcome: ShotResult['outcome'];
    let color: string;
    if (distanceM >= 78 && batAngle >= 24 && batAngle <= 64) {
      outcome = 'SIX! 6';
      color = '#facc15';
    } else if (distanceM >= 60) {
      outcome = 'FOUR! 4';
      color = '#34d399';
    } else if (distanceM >= 38) {
      outcome = 'DOUBLE (2)';
      color = '#38bdf8';
    } else {
      outcome = 'DOT / CAUGHT';
      color = '#fb7185';
    }

    setShotResult({
      distanceM,
      outcome,
      directionX: Math.max(-0.88, Math.min(0.88, swing / 10)),
      peakHeight: Math.round(14 + (batAngle / 75) * 44),
      color,
      key: Date.now(),
    });
  };

  const zoneInfo = BAT_ZONES[activeZone];

  const TABS: Array<{ id: SportsTab; label: string; icon: React.ReactNode }> = [
    { id: 'bat-finder', label: 'Bat Sweet-Spot & Brand Finder', icon: <Flame size={15} /> },
    { id: 'simulator', label: 'Stadium Shot Simulator', icon: <Crosshair size={15} /> },
    { id: 'matrix', label: 'Pro Gear X-Ray Matrix', icon: <Layers size={15} /> },
    { id: 'encyclopedia', label: 'A-to-Z Sports Guide', icon: <BookOpen size={15} /> },
  ];

  return (
    <div className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-5">
      {/* Live Animated Stadium Scoreboard Ticker */}
      <div className="overflow-hidden rounded-full bg-[#04140e]/90 border border-amber-400/30 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.28)]">
        <div className="ms-ticker-track gap-8 text-[11.5px] font-mono font-bold tracking-wider text-amber-300 px-4">
          {[...SCOREBOARD_TICKER_ITEMS, ...SCOREBOARD_TICKER_ITEMS].map((item, idx) => (
            <span key={idx} className="inline-flex items-center gap-2 whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* Floodlight Glassmorphism Header */}
      <div className="ms-liquid-glass ms-laser-border rounded-3xl p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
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
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/18 border border-amber-400/40 text-[11.5px] font-bold uppercase tracking-[0.12em] text-amber-700 dark:text-amber-300">
              Stadium Floodlight HUD
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] bg-gradient-to-r from-emerald-600 via-teal-600 to-amber-500 dark:from-emerald-300 dark:via-amber-200 dark:to-yellow-400 bg-clip-text text-transparent">
            🏏 Explore Sports
          </h1>
          <p className="text-[14px] sm:text-[15px] text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
            Tap real cricket bat sweet-spot zones, test stadium shot trajectories, compare pro equipment X-Ray specs, and browse the complete A-to-Z sports encyclopedia.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          className="ms-diamond-shimmer inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[linear-gradient(135deg,#10b981,#eab308)] text-[#04110b] font-display font-bold text-[14px] shadow-[0_10px_28px_rgba(16,185,129,0.28)] hover:brightness-105 cursor-pointer shrink-0"
        >
          <Menu size={17} />
          <span>☰ Sports Menu</span>
        </button>
      </div>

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
                  : 'ms-liquid-glass text-slate-700 dark:text-slate-200 hover:border-amber-400/50'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: INTERACTIVE BAT SWEET-SPOT & BRAND FINDER */}
      {activeTab === 'bat-finder' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Interactive Wooden Bat SVG Diagram */}
          <div className="lg:col-span-5 ms-liquid-glass ms-laser-border rounded-3xl p-6 flex flex-col items-center gap-4">
            <div className="w-full flex items-center justify-between">
              <div className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                <Volume2 size={14} />
                <span>Tap Bat Zones for Real Sound</span>
              </div>
              <span className="text-[11px] font-mono text-amber-600 dark:text-amber-300">
                Willow Acoustic Sim
              </span>
            </div>

            <div className="relative flex items-center justify-center py-2">
              <svg
                viewBox="0 0 180 390"
                className="w-[180px] h-[360px] select-none drop-shadow-[0_18px_36px_rgba(0,0,0,0.45)]"
                role="group"
                aria-label="Interactive cricket bat diagram"
              >
                {/* Handle Zone */}
                <g
                  role="button"
                  tabIndex={0}
                  onClick={() => handleTapZone('handle')}
                  onKeyDown={(e) => e.key === 'Enter' && handleTapZone('handle')}
                  className="cursor-pointer outline-none"
                >
                  <rect
                    x="74"
                    y="10"
                    width="32"
                    height="98"
                    rx="12"
                    fill={activeZone === 'handle' ? '#10b981' : '#0f172a'}
                    stroke={activeZone === 'handle' ? '#fde047' : '#334155'}
                    strokeWidth="3"
                  />
                  {[28, 48, 68, 88].map((y) => (
                    <line key={y} x1="75" y1={y} x2="105" y2={y} stroke="#facc15" strokeWidth="2.5" opacity="0.7" />
                  ))}
                  <text x="90" y="60" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="800" transform="rotate(-90 90 60)">
                    HANDLE
                  </text>
                </g>

                {/* Blade Base */}
                <path
                  d="M72 108 L36 145 L34 352 Q34 374 90 376 Q146 374 146 352 L144 145 L108 108 Z"
                  fill="#eac788"
                  stroke="#8b5a2b"
                  strokeWidth="3"
                />

                {/* Edge Zones (Left & Right) */}
                <g
                  role="button"
                  tabIndex={0}
                  onClick={() => handleTapZone('edge')}
                  onKeyDown={(e) => e.key === 'Enter' && handleTapZone('edge')}
                  className="cursor-pointer outline-none"
                >
                  <rect
                    x="35"
                    y="150"
                    width="19"
                    height="175"
                    rx="6"
                    fill={activeZone === 'edge' ? 'rgba(244,63,94,0.65)' : 'rgba(120,72,30,0.22)'}
                  />
                  <rect
                    x="126"
                    y="150"
                    width="19"
                    height="175"
                    rx="6"
                    fill={activeZone === 'edge' ? 'rgba(244,63,94,0.65)' : 'rgba(120,72,30,0.22)'}
                  />
                  <text x="136" y="242" textAnchor="middle" fill="#1e293b" fontSize="9.5" fontWeight="800" transform="rotate(90 136 242)">
                    EDGE
                  </text>
                </g>

                {/* Sweet Spot Zone */}
                <g
                  role="button"
                  tabIndex={0}
                  onClick={() => handleTapZone('sweet-spot')}
                  onKeyDown={(e) => e.key === 'Enter' && handleTapZone('sweet-spot')}
                  className="cursor-pointer outline-none"
                >
                  <rect
                    x="54"
                    y="205"
                    width="72"
                    height="92"
                    rx="14"
                    fill={
                      activeZone === 'sweet-spot'
                        ? 'rgba(16,185,129,0.72)'
                        : 'rgba(16,185,129,0.34)'
                    }
                    stroke={activeZone === 'sweet-spot' ? '#fde047' : '#047857'}
                    strokeWidth="2.5"
                  />
                  <text x="90" y="247" textAnchor="middle" fill="#04110b" fontSize="11" fontWeight="900">
                    SWEET
                  </text>
                  <text x="90" y="262" textAnchor="middle" fill="#04110b" fontSize="11" fontWeight="900">
                    SPOT
                  </text>
                  {activeZone === 'sweet-spot' && (
                    <circle
                      key={pingPulse}
                      cx="90"
                      cy="251"
                      r="34"
                      fill="none"
                      stroke="#fde047"
                      strokeWidth="3"
                      className="animate-ping opacity-60"
                    />
                  )}
                </g>

                {/* Toe Zone */}
                <g
                  role="button"
                  tabIndex={0}
                  onClick={() => handleTapZone('toe')}
                  onKeyDown={(e) => e.key === 'Enter' && handleTapZone('toe')}
                  className="cursor-pointer outline-none"
                >
                  <path
                    d="M36 326 L144 326 L144 352 Q144 373 90 375 Q36 373 36 352 Z"
                    fill={activeZone === 'toe' ? 'rgba(250,204,21,0.78)' : 'rgba(15,23,42,0.78)'}
                  />
                  <text
                    x="90"
                    y="356"
                    textAnchor="middle"
                    fill={activeZone === 'toe' ? '#04110b' : '#f8fafc'}
                    fontSize="11"
                    fontWeight="800"
                  >
                    TOE
                  </text>
                </g>
              </svg>
            </div>

            {/* Active Zone Telemetry Box */}
            <div className="w-full rounded-2xl bg-[#04130e]/90 border border-emerald-400/35 p-4 text-white space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display font-bold text-[15px] text-amber-300">
                  {zoneInfo.label}
                </span>
                <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">
                  {zoneInfo.pingLabel}
                </span>
              </div>
              <p className="text-[12.5px] text-slate-300 leading-relaxed">
                {zoneInfo.description}
              </p>
              <div className="space-y-1 pt-1">
                <div className="flex justify-between text-[11px] font-semibold">
                  <span className="text-slate-400">Energy Transfer</span>
                  <span className="text-emerald-300 font-mono">{zoneInfo.energyTransfer}%</span>
                </div>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-amber-300 transition-all duration-500"
                    style={{ width: `${zoneInfo.energyTransfer}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Smart Bat Brand Finder */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className="ms-liquid-glass rounded-3xl p-5 sm:p-6 space-y-5">
              <div className="flex items-center gap-2 font-display font-bold text-xl text-slate-900 dark:text-white">
                <Sparkles size={20} className="text-amber-500 dark:text-amber-300" />
                <span>Smart Bat Brand Finder</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="text-[11.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Your Playing Style
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {STYLE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPlayingStyle(opt.id)}
                        className={`px-3 py-2 rounded-xl text-[12px] font-bold border cursor-pointer transition-all ${
                          playingStyle === opt.id
                            ? 'bg-emerald-500 text-[#04110b] border-emerald-400'
                            : 'bg-white/60 dark:bg-white/[0.04] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-[11.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Primary Pitch Type
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {PITCH_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPitchType(opt.id)}
                        className={`px-3 py-2 rounded-xl text-[12px] font-bold border cursor-pointer transition-all ${
                          pitchType === opt.id
                            ? 'bg-amber-400 text-[#121006] border-amber-300'
                            : 'bg-white/60 dark:bg-white/[0.04] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Matched Recommendation Card */}
              <div className="rounded-2xl p-5 bg-gradient-to-br from-emerald-500/18 via-teal-500/10 to-amber-400/18 border border-emerald-400/45 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-emerald-700 dark:text-emerald-300">
                      Recommended Match
                    </div>
                    <h3 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
                      {recommendedBrand.flag} {recommendedBrand.name}
                    </h3>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-amber-400 text-[#121006] font-mono text-[12px] font-extrabold">
                    {recommendedBrand.priceRange}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-[12px]">
                  <div className="rounded-xl bg-white/60 dark:bg-black/30 p-2.5">
                    <div className="text-[10px] uppercase text-slate-500 dark:text-slate-400">Willow</div>
                    <div className="font-bold text-slate-900 dark:text-white mt-0.5 leading-snug">
                      {recommendedBrand.willow}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/60 dark:bg-black/30 p-2.5">
                    <div className="text-[10px] uppercase text-slate-500 dark:text-slate-400">Sweet Spot</div>
                    <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                      {recommendedBrand.sweetSpot}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/60 dark:bg-black/30 p-2.5">
                    <div className="text-[10px] uppercase text-slate-500 dark:text-slate-400">Weight</div>
                    <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                      {recommendedBrand.weightRange}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/60 dark:bg-black/30 p-2.5">
                    <div className="text-[10px] uppercase text-slate-500 dark:text-slate-400">Power</div>
                    <div className="font-mono font-bold text-emerald-600 dark:text-emerald-300 mt-0.5">
                      {recommendedBrand.powerScore}/100
                    </div>
                  </div>
                </div>
                <p className="text-[12.5px] text-slate-700 dark:text-slate-200">
                  <strong>Used by:</strong> {recommendedBrand.signaturePlayers} ·{' '}
                  <strong>Profile:</strong> {recommendedBrand.edgeProfile}
                </p>
              </div>
            </div>

            {/* All 6 Pro Brands Quick Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {BAT_BRANDS.map((brand) => (
                <div key={brand.id} className="ms-liquid-glass rounded-2xl p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-display font-bold text-[14.5px] text-slate-900 dark:text-white">
                      {brand.flag} {brand.name.split(' ')[0]} {brand.name.split(' ')[1] || ''}
                    </span>
                    <span className="text-[11px] font-mono font-bold text-emerald-600 dark:text-emerald-300">
                      {brand.pingScore} ping
                    </span>
                  </div>
                  <div className="text-[11.5px] text-slate-500 dark:text-slate-400">
                    Sweet Spot: {brand.sweetSpot} · {brand.weightRange}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: LIVE STADIUM SHOT & TRAJECTORY SIMULATOR */}
      {activeTab === 'simulator' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 ms-liquid-glass ms-laser-border rounded-3xl p-5 sm:p-6 space-y-5">
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Tune Delivery &amp; Swing
            </h2>

            <div className="space-y-1.5">
              <div className="flex justify-between text-[12.5px] font-semibold">
                <span className="text-slate-600 dark:text-slate-300">Ball Speed</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-300">{ballSpeed} km/h</span>
              </div>
              <input
                type="range"
                min={90}
                max={155}
                value={ballSpeed}
                onChange={(e) => setBallSpeed(Number(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-[12.5px] font-semibold">
                <span className="text-slate-600 dark:text-slate-300">Swing / Spin Direction</span>
                <span className="font-mono text-amber-600 dark:text-amber-300">
                  {swing === 0 ? 'Straight' : swing > 0 ? `+${swing} Off-Side` : `${swing} Leg-Side`}
                </span>
              </div>
              <input
                type="range"
                min={-10}
                max={10}
                value={swing}
                onChange={(e) => setSwing(Number(e.target.value))}
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-[12.5px] font-semibold">
                <span className="text-slate-600 dark:text-slate-300">Bat Loft Angle</span>
                <span className="font-mono text-cyan-600 dark:text-cyan-300">{batAngle}°</span>
              </div>
              <input
                type="range"
                min={15}
                max={75}
                value={batAngle}
                onChange={(e) => setBatAngle(Number(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={handlePlayShot}
                className="ms-diamond-shimmer flex-1 min-h-[46px] rounded-xl bg-[linear-gradient(135deg,#10b981,#eab308)] text-[#04110b] font-display font-bold text-[14.5px] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play size={16} />
                <span>Play Shot</span>
              </button>
              <button
                type="button"
                onClick={() => setShotResult(null)}
                aria-label="Reset shot simulator"
                className="px-3.5 rounded-xl bg-white/70 dark:bg-white/10 border border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <RotateCcw size={16} />
              </button>
            </div>
          </div>

          {/* 3D Glowing Stadium Radar Visualizer */}
          <div className="lg:col-span-8 ms-liquid-glass rounded-3xl p-5 sm:p-6 flex flex-col gap-4">
            <div className="relative h-80 sm:h-96 rounded-2xl bg-[radial-gradient(circle_at_50%_60%,#0a3322_0%,#051b13_56%,#020906_100%)] border border-emerald-400/35 overflow-hidden flex items-center justify-center">
              <svg viewBox="0 0 500 320" className="w-full h-full" aria-label="Stadium shot radar visualizer">
                {/* Outer Stadium Boundary Oval */}
                <ellipse
                  cx="250"
                  cy="178"
                  rx="210"
                  ry="118"
                  fill="rgba(16,185,129,0.08)"
                  stroke="#facc15"
                  strokeWidth="2.5"
                  strokeDasharray="8 6"
                />
                {/* 30-Yard Circle */}
                <ellipse
                  cx="250"
                  cy="178"
                  rx="105"
                  ry="58"
                  fill="rgba(16,185,129,0.12)"
                  stroke="rgba(255,255,255,0.45)"
                  strokeWidth="1.5"
                />
                {/* 22-Yard Pitch Strip */}
                <rect x="239" y="148" width="22" height="60" rx="3" fill="#d4b180" opacity="0.88" />
                <circle cx="250" cy="196" r="5" fill="#fde047" />

                {/* Animated Shot Trajectory Arc */}
                {shotResult && (() => {
                  const endX = 250 + shotResult.directionX * Math.min(205, shotResult.distanceM * 1.9);
                  const endY = 196 - Math.min(158, shotResult.distanceM * 1.25);
                  const ctrlX = (250 + endX) / 2;
                  const ctrlY = Math.min(endY, 120) - shotResult.peakHeight;
                  return (
                    <g key={shotResult.key}>
                      <path
                        d={`M 250 196 Q ${ctrlX} ${ctrlY} ${endX} ${endY}`}
                        fill="none"
                        stroke={shotResult.color}
                        strokeWidth="4"
                        strokeLinecap="round"
                        style={{ filter: `drop-shadow(0 0 10px ${shotResult.color})` }}
                      />
                      <circle cx={endX} cy={endY} r="8" fill={shotResult.color} className="animate-ping opacity-70" />
                      <circle cx={endX} cy={endY} r="6" fill="#fff" stroke={shotResult.color} strokeWidth="2.5" />
                    </g>
                  );
                })()}
              </svg>

              {/* Result HUD Overlay */}
              <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2 pointer-events-none">
                <span className="px-3 py-1 rounded-full bg-black/55 border border-emerald-400/35 font-mono text-[12px] font-bold text-emerald-300">
                  Boundary: 78m
                </span>
                {shotResult && (
                  <div
                    className="px-4 py-1.5 rounded-full bg-black/75 border-2 font-display font-black text-[15px] tracking-wide shadow-xl"
                    style={{ borderColor: shotResult.color, color: shotResult.color }}
                  >
                    {shotResult.outcome} · {shotResult.distanceM}m
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PRO GEAR X-RAY COMPARISON MATRIX */}
      {activeTab === 'matrix' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {GEAR_XRAY_MATRIX.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setMatrixId(cat.id)}
                className={`px-4 py-2 rounded-xl text-[12.5px] font-bold border cursor-pointer transition-all ${
                  matrixId === cat.id
                    ? 'bg-emerald-500 text-[#04110b] border-emerald-400'
                    : 'ms-liquid-glass text-slate-700 dark:text-slate-200'
                }`}
              >
                {cat.sportLabel} · {cat.title.split(' vs ')[0]}
              </button>
            ))}
          </div>

          <div className="ms-liquid-glass ms-laser-border rounded-3xl p-5 sm:p-7 space-y-5">
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white text-center">
              {selectedMatrix.title}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {[selectedMatrix.optionA, selectedMatrix.optionB].map((opt, idx) => (
                <div
                  key={opt.name}
                  className="rounded-2xl p-5 bg-white/60 dark:bg-[#050e0b]/75 border border-emerald-400/25 space-y-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                        {opt.name}
                      </h3>
                      <p className="text-[12.5px] text-slate-500 dark:text-slate-300">{opt.subtitle}</p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold whitespace-nowrap ${
                        idx === 0
                          ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                          : 'bg-amber-400/20 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {opt.badge}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {opt.stats.map((st) => (
                      <div key={st.label} className="space-y-1">
                        <div className="flex justify-between text-[12px] font-semibold">
                          <span className="text-slate-600 dark:text-slate-300">{st.label}</span>
                          <span className="font-mono text-slate-900 dark:text-white">{st.value}/100</span>
                        </div>
                        <div className="h-2.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-700 ${
                              idx === 0
                                ? 'bg-gradient-to-r from-emerald-500 to-teal-300'
                                : 'bg-gradient-to-r from-amber-500 to-yellow-300'
                            }`}
                            style={{ width: `${st.value}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <p className="text-[12px] text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-200/80 dark:border-white/10">
                    {opt.notes}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: A-TO-Z SPORTS ENCYCLOPEDIA */}
      {activeTab === 'encyclopedia' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 space-y-3">
            <div className="relative">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={sportSearch}
                onChange={(e) => setSportSearch(e.target.value)}
                placeholder="Search sports, brands, grip tape..."
                className="w-full rounded-xl bg-white dark:bg-[#08130e] border border-emerald-400/30 pl-10 pr-4 py-2.5 text-[13.5px] text-slate-900 dark:text-white outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'all', label: 'All' },
                { id: 'cricket', label: 'Cricket' },
                { id: 'major', label: 'Team & Racket' },
                { id: 'combat', label: 'Kabaddi / Wrestling' },
                { id: 'indoor-athletics', label: 'Indoor & Athletics' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSportFilter(f.id)}
                  className={`px-3 py-1.5 rounded-full text-[11.5px] font-bold cursor-pointer transition-all ${
                    sportFilter === f.id
                      ? 'bg-emerald-500 text-[#04110b]'
                      : 'bg-white/70 dark:bg-white/10 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              {filteredSports.map((sport) => (
                <button
                  key={sport.id}
                  type="button"
                  onClick={() => setSelectedSportId(sport.id)}
                  className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                    activeSport.id === sport.id
                      ? 'bg-emerald-500/20 border-emerald-400 text-slate-900 dark:text-white shadow-sm'
                      : 'ms-liquid-glass text-slate-700 dark:text-slate-200 hover:border-emerald-400/40'
                  }`}
                >
                  <div className="font-display font-bold text-[15px]">
                    {sport.emoji} {sport.name}
                  </div>
                  <div className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                    {sport.tagline}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8 ms-liquid-glass ms-laser-border rounded-3xl p-5 sm:p-7 space-y-5">
            <div>
              <div className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-amber-600 dark:text-amber-300">
                {activeSport.dimensions}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
                {activeSport.emoji} {activeSport.name}
              </h2>
              <p className="text-[13.5px] text-slate-600 dark:text-slate-300 mt-1">
                {activeSport.tagline}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {activeSport.topBrands.map((b) => (
                <span
                  key={b}
                  className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-[12px] font-bold text-emerald-700 dark:text-emerald-200"
                >
                  {b}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl p-4 bg-white/60 dark:bg-black/25 border border-slate-200 dark:border-white/10 space-y-2">
                <h3 className="font-display font-bold text-[15px] text-slate-900 dark:text-white">
                  Key Rules
                </h3>
                <ul className="space-y-1.5 text-[12.5px] text-slate-700 dark:text-slate-300 list-disc pl-4">
                  {activeSport.keyRules.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl p-4 bg-white/60 dark:bg-black/25 border border-slate-200 dark:border-white/10 space-y-2">
                <h3 className="font-display font-bold text-[15px] text-slate-900 dark:text-white">
                  Pro Techniques
                </h3>
                <ul className="space-y-1.5 text-[12.5px] text-slate-700 dark:text-slate-300 list-disc pl-4">
                  {activeSport.proTechniques.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="font-display font-bold text-[15px] text-amber-600 dark:text-amber-300">
                Micro-Sport &amp; Equipment Details
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {activeSport.microDetails.map((d) => (
                  <div
                    key={d.label}
                    className="rounded-xl p-3.5 bg-emerald-500/8 border border-emerald-400/25"
                  >
                    <div className="font-bold text-[13px] text-slate-900 dark:text-white">
                      {d.label}
                    </div>
                    <div className="text-[12px] text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                      {d.detail}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Slide-Over ☰ Sports Menu Drawer */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-[100] flex justify-end bg-black/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="A-to-Z Sports Menu"
          onClick={() => setMenuOpen(false)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm h-full bg-[#06110d] border-l border-emerald-400/25 p-5 overflow-y-auto studio-scroll text-white flex flex-col gap-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-amber-300">☰ Sports Menu</h2>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close sports menu"
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-emerald-300">
                Interactive Tools
              </div>
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(t.id);
                    setMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-emerald-500/20 text-[13.5px] font-semibold text-left cursor-pointer transition-colors"
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              ))}
            </div>

            <div className="space-y-2 pt-3 border-t border-white/10">
              <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-amber-300">
                A-to-Z Sports Guides
              </div>
              {SPORTS_ENCYCLOPEDIA.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => {
                    setSelectedSportId(entry.id);
                    setSportFilter('all');
                    setActiveTab('encyclopedia');
                    setMenuOpen(false);
                  }}
                  className="w-full text-left px-3.5 py-2.5 rounded-xl bg-white/[0.04] hover:bg-amber-400/15 transition-colors cursor-pointer"
                >
                  <div className="font-bold text-[13.5px]">
                    {entry.emoji} {entry.name}
                  </div>
                  <div className="text-[11.5px] text-slate-400 line-clamp-1">{entry.tagline}</div>
                </button>
              ))}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
