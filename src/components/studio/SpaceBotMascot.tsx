import React, { useEffect, useRef } from 'react';
import aiCoreImg from '../../assets/images/spacebot_ai_core_1798556969201.jpg';

export const SpaceBotAvatar: React.FC<{ size?: number; className?: string }> = ({
  size = 40,
  className = '',
}) => (
  <span
    style={{ width: size, height: size }}
    className={`relative inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 border border-white/25 bg-[#050810] shadow-[0_0_20px_rgba(34,211,238,0.28),inset_0_1px_0_rgba(255,255,255,0.25)] ${className}`}
    aria-hidden="true"
  >
    <img
      src={aiCoreImg}
      alt=""
      className="w-full h-full object-cover scale-110"
      draggable={false}
    />
  </span>
);

export const SpaceBotRobot: React.FC<{ className?: string; width?: number }> = ({
  className = '',
  width = 250,
}) => (
  <svg
    width={width}
    height={Math.round(width * 1.18)}
    viewBox="0 0 260 308"
    fill="none"
    aria-hidden="true"
    className={`select-none ${className}`}
  >
    <defs>
      <radialGradient id="sbPadBeam" cx="50%" cy="100%" r="72%">
        <stop offset="0%" stopColor="#00f5ff" stopOpacity="0.72" />
        <stop offset="48%" stopColor="#0ea5e9" stopOpacity="0.24" />
        <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="sbWhite3D" x1="65" y1="32" x2="195" y2="215" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="52%" stopColor="#e0f2fe" />
        <stop offset="85%" stopColor="#93c5fd" />
        <stop offset="100%" stopColor="#3b82f6" />
      </linearGradient>
      <linearGradient id="sbNavy3D" x1="70" y1="60" x2="190" y2="210" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#1e3a8a" />
        <stop offset="100%" stopColor="#08132d" />
      </linearGradient>
      <linearGradient id="sbVisor3D" x1="75" y1="74" x2="185" y2="148" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#020617" />
        <stop offset="55%" stopColor="#0b1b44" />
        <stop offset="100%" stopColor="#1e1b4b" />
      </linearGradient>
      <linearGradient id="sbCoreGlow" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#22d3ee" />
        <stop offset="100%" stopColor="#a855f7" />
      </linearGradient>
      <filter id="sbCyanBlur" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="4.5" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>

    {/* Glowing Concentric Holographic Pad & Vertical Light Beam */}
    <ellipse cx="130" cy="264" rx="108" ry="28" fill="#0ea5e9" fillOpacity="0.16" />
    <path d="M62 256L92 178H168L198 256Z" fill="url(#sbPadBeam)" />
    <ellipse cx="130" cy="264" rx="94" ry="22" fill="#0b1f4d" stroke="#38bdf8" strokeWidth="2.4" />
    <ellipse cx="130" cy="261" rx="76" ry="17" fill="#081736" stroke="#22d3ee" strokeWidth="2" />
    <ellipse cx="130" cy="258" rx="56" ry="12" fill="#0c4a6e" stroke="#67e8f9" strokeWidth="1.6" />
    <ellipse cx="130" cy="256" rx="34" ry="7" fill="#22d3ee" fillOpacity="0.55" filter="url(#sbCyanBlur)" />
    <ellipse cx="130" cy="272" rx="100" ry="23" stroke="#00f5ff" strokeOpacity="0.55" strokeWidth="2" />

    {/* Floating holographic particles */}
    <circle cx="84" cy="236" r="2.2" fill="#67e8f9" />
    <circle cx="176" cy="228" r="2.6" fill="#22d3ee" />
    <circle cx="110" cy="214" r="1.8" fill="#a78bfa" />
    <circle cx="152" cy="238" r="2" fill="#38bdf8" />

    {/* Hovering Robot Group */}
    <g className="motion-safe:animate-bounce" style={{ animationDuration: '4.2s' }}>
      {/* Soft Hover Underglow */}
      <ellipse cx="130" cy="226" rx="36" ry="10" fill="#22d3ee" fillOpacity="0.35" filter="url(#sbCyanBlur)" />

      {/* Left Arm (relaxed) */}
      <g>
        <ellipse cx="76" cy="176" rx="14" ry="14" fill="url(#sbNavy3D)" stroke="#38bdf8" strokeWidth="1.6" />
        <path
          d="M66 178C56 196 58 214 70 222"
          stroke="url(#sbWhite3D)"
          strokeWidth="22"
          strokeLinecap="round"
        />
        <ellipse cx="74" cy="220" rx="11" ry="9" fill="url(#sbNavy3D)" stroke="#67e8f9" strokeWidth="1.6" />
      </g>

      {/* Right Arm (friendly pointing wave) */}
      <g>
        <ellipse cx="184" cy="176" rx="14" ry="14" fill="url(#sbNavy3D)" stroke="#38bdf8" strokeWidth="1.6" />
        <path
          d="M194 176C210 174 222 162 228 144"
          stroke="url(#sbWhite3D)"
          strokeWidth="20"
          strokeLinecap="round"
        />
        <ellipse cx="228" cy="142" rx="12" ry="11" fill="url(#sbWhite3D)" stroke="#67e8f9" strokeWidth="1.6" />
        <path d="M234 134L244 124" stroke="#ffffff" strokeWidth="6.5" strokeLinecap="round" />
      </g>

      {/* Lower Torso / Hover Thruster Base */}
      <path d="M98 202C98 220 112 226 130 226C148 226 162 220 162 202Z" fill="url(#sbNavy3D)" stroke="#38bdf8" strokeWidth="1.6" />
      <ellipse cx="130" cy="220" rx="20" ry="5" fill="#22d3ee" filter="url(#sbCyanBlur)" />

      {/* Main White 3D Chest Torso */}
      <path
        d="M84 158C84 148 98 144 130 144C162 144 176 148 176 158L170 202C168 212 152 216 130 216C108 216 92 212 90 202L84 158Z"
        fill="url(#sbWhite3D)"
        stroke="#bae6fd"
        strokeWidth="1.5"
      />
      {/* Chest Core Display */}
      <rect x="108" y="162" width="44" height="30" rx="8" fill="url(#sbVisor3D)" stroke="#22d3ee" strokeWidth="1.8" />
      <path d="M116 177H124L128 170L133 184L137 177H144" stroke="#22d3ee" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" filter="url(#sbCyanBlur)" />

      {/* Neck Ring */}
      <rect x="114" y="138" width="32" height="10" rx="5" fill="url(#sbNavy3D)" stroke="#38bdf8" strokeWidth="1.4" />

      {/* Top Headband & Antennae */}
      <path d="M74 86C74 42 186 42 186 86" stroke="#bae6fd" strokeWidth="6" strokeLinecap="round" />
      <path d="M110 42C116 32 144 32 150 42" stroke="#22d3ee" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M64 76L56 36" stroke="#38bdf8" strokeWidth="5" strokeLinecap="round" />
      <circle cx="55" cy="33" r="5" fill="#22d3ee" filter="url(#sbCyanBlur)" />
      <path d="M196 76L204 36" stroke="#a78bfa" strokeWidth="5" strokeLinecap="round" />
      <circle cx="205" cy="33" r="5" fill="#a78bfa" filter="url(#sbCyanBlur)" />

      {/* Glowing Headphones */}
      <rect x="44" y="72" width="24" height="44" rx="12" fill="url(#sbNavy3D)" stroke="#22d3ee" strokeWidth="2.2" />
      <rect x="50" y="81" width="10" height="26" rx="5" fill="#22d3ee" filter="url(#sbCyanBlur)" />
      <rect x="192" y="72" width="24" height="44" rx="12" fill="url(#sbNavy3D)" stroke="#38bdf8" strokeWidth="2.2" />
      <rect x="200" y="81" width="10" height="26" rx="5" fill="url(#sbCoreGlow)" filter="url(#sbCyanBlur)" />

      {/* White 3D Helmet */}
      <rect x="64" y="48" width="132" height="96" rx="46" fill="url(#sbWhite3D)" stroke="#e0f2fe" strokeWidth="2" />
      <ellipse cx="114" cy="60" rx="34" ry="7" fill="#ffffff" fillOpacity="0.88" />

      {/* Dark Glass Visor */}
      <rect x="78" y="64" width="104" height="68" rx="31" fill="url(#sbVisor3D)" stroke="url(#sbCoreGlow)" strokeWidth="2.4" />
      {/* Visor Glass Reflection */}
      <path d="M94 74C108 69 138 69 156 75" stroke="#ffffff" strokeOpacity="0.22" strokeWidth="4" strokeLinecap="round" />

      {/* Glowing Happy Cyan/Violet Visor Eyes & Smile */}
      <g filter="url(#sbCyanBlur)">
        <path d="M96 96C101 83 117 83 122 96" stroke="#22d3ee" strokeWidth="7" strokeLinecap="round" />
        <path d="M138 96C143 83 159 83 164 96" stroke="#67e8f9" strokeWidth="7" strokeLinecap="round" />
        <path d="M116 110C123 120 137 120 144 110" stroke="#38bdf8" strokeWidth="5.8" strokeLinecap="round" />
      </g>
      <circle cx="91" cy="108" r="3.8" fill="#a855f7" fillOpacity="0.65" />
      <circle cx="169" cy="108" r="3.8" fill="#22d3ee" fillOpacity="0.65" />
    </g>
  </svg>
);

export const HoloEarthGlobe: React.FC<{ size?: number; className?: string }> = ({
  size = 240,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const cx = size / 2;
    const cy = size / 2;
    const radius = size * 0.34;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Seed glowing landmass-style dot clusters on sphere coordinates
    const points: { lat: number; lon: number; s: number }[] = [];
    for (let i = 0; i < 420; i++) {
      const u = Math.sin(i * 12.9898) * 43758.5453;
      const v = Math.sin(i * 78.233) * 43758.5453;
      const f1 = u - Math.floor(u);
      const f2 = v - Math.floor(v);
      const lat = (f1 - 0.5) * Math.PI * 0.88;
      const lon = f2 * Math.PI * 2;
      // Sculpt continent-like density waves
      const wave =
        Math.sin(lon * 2.2 + 0.6) * Math.cos(lat * 2.4) +
        Math.cos(lon * 3.1 - lat * 1.8) * 0.45;
      if (wave > -0.15) {
        points.push({ lat, lon, s: 1.0 + (i % 3) * 0.45 });
      }
    }

    let rafId = 0;
    let angle = 0;

    const draw = () => {
      ctx.clearRect(0, 0, size, size);

      // Outer atmospheric halo
      const halo = ctx.createRadialGradient(cx, cy, radius * 0.4, cx, cy, radius * 1.5);
      halo.addColorStop(0, 'rgba(34,211,238,0.28)');
      halo.addColorStop(0.65, 'rgba(37,99,235,0.2)');
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.5, 0, Math.PI * 2);
      ctx.fill();

      // Core sphere fill
      const bodyGrad = ctx.createRadialGradient(
        cx - radius * 0.3,
        cy - radius * 0.3,
        radius * 0.12,
        cx,
        cy,
        radius
      );
      bodyGrad.addColorStop(0, 'rgba(56,189,248,0.48)');
      bodyGrad.addColorStop(0.65, 'rgba(15,35,98,0.82)');
      bodyGrad.addColorStop(1, 'rgba(4,12,42,0.95)');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();

      // Latitude wireframe arcs
      ctx.strokeStyle = 'rgba(56,189,248,0.28)';
      ctx.lineWidth = 0.9;
      for (let latDeg = -60; latDeg <= 60; latDeg += 30) {
        const lat = (latDeg * Math.PI) / 180;
        const ry = Math.sin(lat) * radius;
        const rx = Math.cos(lat) * radius;
        ctx.beginPath();
        ctx.ellipse(cx, cy + ry, rx, rx * 0.16, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Longitude wireframe meridians rotating
      for (let m = 0; m < 6; m++) {
        const lon = angle + (m * Math.PI) / 6;
        const w = Math.cos(lon) * radius;
        ctx.beginPath();
        ctx.ellipse(cx, cy, Math.abs(w), radius, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Glowing continent particles
      for (const pt of points) {
        const lon = pt.lon + angle;
        const z = Math.cos(pt.lat) * Math.cos(lon);
        if (z <= -0.15) continue;
        const x = cx + Math.cos(pt.lat) * Math.sin(lon) * radius;
        const y = cy + Math.sin(pt.lat) * radius;
        const alpha = Math.max(0.18, Math.min(1, (z + 0.2) * 0.9));
        ctx.fillStyle = z > 0.55 ? `rgba(186,230,253,${alpha})` : `rgba(34,211,238,${alpha * 0.85})`;
        ctx.beginPath();
        ctx.arc(x, y, pt.s, 0, Math.PI * 2);
        ctx.fill();
      }

      // Sphere rim outline
      ctx.strokeStyle = 'rgba(103,232,249,0.78)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();

      // Tilted glowing orbital energy rings
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.34);
      ctx.strokeStyle = 'rgba(34,211,238,0.68)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.38, radius * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Orbiting satellite spark
      const satA = angle * 1.8;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(
        Math.cos(satA) * radius * 1.38,
        Math.sin(satA) * radius * 0.34,
        2.6,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(0.46);
      ctx.strokeStyle = 'rgba(167,139,250,0.48)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.26, radius * 0.28, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      if (!prefersReduced) {
        angle += 0.008;
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => cancelAnimationFrame(rafId);
  }, [size]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className={`block select-none pointer-events-none ${className}`}
      aria-hidden="true"
    />
  );
};
