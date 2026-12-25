import React from 'react';
import {
  ArrowUpRight,
  Award,
  BrainCircuit,
  Code2,
  Cpu,
  Gamepad2,
  Layers,
  Moon,
  Sun,
} from 'lucide-react';
import { JpsEmblem } from './JpsEmblem';

interface TechFestHubViewProps {
  isNight: boolean;
  onToggleDayNight: () => void;
  onLaunchGame: () => void;
  onOpenAiLab: () => void;
}

const PILLARS = [
  {
    index: '01',
    title: '3D Digital Twin Portal',
    description:
      'Interactive aerial overview of Jaycees Public School, Gangapur Road with smooth building camera presets and an editable live Notice Board.',
    icon: Layers,
  },
  {
    index: '02',
    title: 'Walkable School Simulator',
    description:
      'Explore classrooms, ATL robotics rover track, computer lab, library, auditorium, canteen, and sports field in authentic JPS uniforms and house tracksuits.',
    icon: Gamepad2,
  },
  {
    index: '03',
    title: 'Live AI Smart Lab',
    description:
      'Full-stack Gemini integration delivering an AI CBSE Mentor, structured STEM Quiz Generator synced to House Points, flashcards, and exam practice tools.',
    icon: BrainCircuit,
  },
  {
    index: '04',
    title: 'Day & Tech Fest Lighting',
    description:
      'Unified global atmosphere engine smoothly interpolating sky domes, shadows, glowing windows, lamp posts, festoon strings, and cyan-gold LED trims.',
    icon: Sun,
  },
];

const TECH_STACK = [
  { label: 'Frontend', value: 'React 19 · TypeScript · Tailwind CSS v4' },
  { label: '3D Engine', value: 'Three.js r188 · PBR Materials · Procedural Textures' },
  { label: 'AI Layer', value: 'Express Server · @google/genai · Interactions API' },
  { label: 'Audio', value: 'Zero-Asset Procedural Web Audio Synthesizer' },
  { label: 'Storage', value: 'Client localStorage Sync for Progress & Notices' },
  { label: 'Performance', value: 'Instanced Foliage · Software-WebGL Pacing · Zero GC Loop' },
];

export function TechFestHubView({
  isNight,
  onToggleDayNight,
  onLaunchGame,
  onOpenAiLab,
}: TechFestHubViewProps) {
  return (
    <div className="fixed inset-0 z-20 flex items-start justify-center bg-[#040b18]/68 backdrop-blur-md pt-28 lg:pt-24 pb-6 px-3 sm:px-6 overflow-y-auto jps-scroll">
      <div className="animate-panel-in w-full max-w-[1180px] flex flex-col gap-5">
        {/* Hero Project Pitch Card */}
        <section className="jps-glass-panel rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3 mb-3">
              <JpsEmblem className="w-11 h-11 shrink-0" />
              <div className="text-xs text-[#9ec4ee]">
                Tech Fest Showcase · Jaycees Public School, Gangapur Road, Rudrapur
              </div>
            </div>
            <h1
              className="text-2xl sm:text-4xl font-bold text-white tracking-tight leading-[1.12]"
              style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
            >
              One Smart School Universe Under a Single Roof
            </h1>
            <p className="mt-3 text-sm sm:text-[15px] text-[#cfe1f7] leading-relaxed">
              Instead of scattering school portals, campus tours, educational games, and AI study helpers across disconnected websites, JPS Smart Universe unifies all four inside a single zero-reload web platform with persistent 3D state and live Day/Night campus lighting.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onLaunchGame}
                className="px-4 py-2.5 rounded-xl bg-[#f4c663] hover:bg-[#f8d483] text-[#08152a] text-sm font-semibold flex items-center gap-2 cursor-pointer"
              >
                <span>Launch 3D Walkthrough</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenAiLab}
                className="px-4 py-2.5 rounded-xl bg-[#1d4ed8] hover:bg-[#2563eb] text-white text-sm font-semibold cursor-pointer"
              >
                Try AI Smart Lab
              </button>
              <button
                type="button"
                onClick={onToggleDayNight}
                className="px-4 py-2.5 rounded-xl bg-[#0d2447] hover:bg-[#173566] border border-[#32578a] text-xs font-semibold text-[#e0f2fe] flex items-center gap-2 cursor-pointer"
              >
                {isNight ? <Sun className="w-4 h-4 text-[#f4c663]" /> : <Moon className="w-4 h-4 text-[#38bdf8]" />}
                <span>{isNight ? 'Preview Morning Daylight' : 'Preview Tech Fest Night'}</span>
              </button>
            </div>
          </div>

          {/* Creator Attribution Feature Card */}
          <div className="lg:w-[300px] shrink-0 rounded-2xl bg-gradient-to-br from-[#0e2a5c] to-[#081733] border border-[#f4c663]/45 p-5 flex flex-col gap-2.5">
            <Award className="w-7 h-7 text-[#f4c663]" />
            <div className="text-xs text-[#fde68a]">Creator &amp; Lead Engineer</div>
            <div className="text-2xl font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
              Prateek
            </div>
            <p className="text-xs text-[#c7dcf5] leading-relaxed">
              Conceptualized, Designed &amp; Engineered by Prateek specifically for Jaycees Public School (JPS), Gangapur Road, Rudrapur.
            </p>
            <div className="pt-2 mt-1 border-t border-[#3b6199]/50 text-[11px] text-[#9ec4ee]">
              Built for live desktop &amp; mobile demonstration
            </div>
          </div>
        </section>

        {/* Four Core Pillars */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {PILLARS.map((p) => {
            const Icon = p.icon;
            return (
              <div key={p.index} className="jps-glass-panel rounded-2xl p-5 flex flex-col gap-2.5">
                <div className="flex items-center justify-between text-xs text-[#9ec4ee]">
                  <span style={{ fontFamily: 'var(--font-mono)' }}>{p.index}</span>
                  <Icon className="w-4 h-4 text-[#38bdf8]" />
                </div>
                <h2 className="text-base font-semibold text-white" style={{ fontFamily: 'var(--font-display)' }}>
                  {p.title}
                </h2>
                <p className="text-xs text-[#c5dbf5] leading-relaxed">{p.description}</p>
              </div>
            );
          })}
        </section>

        {/* System Architecture Diagram + Tech Stack */}
        <section className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          <div className="lg:col-span-3 jps-glass-panel rounded-2xl p-5 sm:p-6">
            <div className="flex items-center gap-2 mb-4">
              <Cpu className="w-4 h-4 text-[#38bdf8]" />
              <h2 className="text-base font-semibold text-white" style={{ fontFamily: 'var(--font-display)' }}>
                System Architecture
              </h2>
            </div>

            {/* Clean inline SVG Architecture Flow */}
            <svg viewBox="0 0 640 215" className="w-full h-auto block" role="img" aria-label="Smart Universe system architecture diagram">
              <defs>
                <linearGradient id="archNodeBlue" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#17386b" />
                  <stop offset="100%" stopColor="#0a1c3d" />
                </linearGradient>
                <linearGradient id="archNodeGold" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#3b2f10" />
                  <stop offset="100%" stopColor="#1d180a" />
                </linearGradient>
              </defs>

              {/* Connecting lines */}
              <path d="M180 62 H235" stroke="#38bdf8" strokeWidth="2" />
              <path d="M405 62 H460" stroke="#f4c663" strokeWidth="2" />
              <path d="M320 100 V135" stroke="#60a5fa" strokeWidth="2" />
              <path d="M100 100 V168 H220" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="4 4" />
              <path d="M540 100 V168 H420" stroke="#f4c663" strokeWidth="1.5" strokeDasharray="4 4" />

              {/* Node 1: React HUD */}
              <rect x="20" y="24" width="160" height="76" rx="14" fill="url(#archNodeBlue)" stroke="#38bdf8" strokeWidth="1.5" />
              <text x="100" y="54" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="600" fontFamily="Outfit, sans-serif">
                React Glass Shell
              </text>
              <text x="100" y="75" textAnchor="middle" fill="#9ec4ee" fontSize="10.5" fontFamily="Plus Jakarta Sans, sans-serif">
                4-Mode Switcher &amp; Notices
              </text>

              {/* Node 2: Three.js Engine */}
              <rect x="235" y="24" width="170" height="76" rx="14" fill="url(#archNodeBlue)" stroke="#60a5fa" strokeWidth="1.5" />
              <text x="320" y="54" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="600" fontFamily="Outfit, sans-serif">
                3D Campus Engine
              </text>
              <text x="320" y="75" textAnchor="middle" fill="#9ec4ee" fontSize="10.5" fontFamily="Plus Jakarta Sans, sans-serif">
                Three.js PBR + Day/Night Rig
              </text>

              {/* Node 3: Gemini AI Server */}
              <rect x="460" y="24" width="160" height="76" rx="14" fill="url(#archNodeGold)" stroke="#f4c663" strokeWidth="1.5" />
              <text x="540" y="54" textAnchor="middle" fill="#fde68a" fontSize="13" fontWeight="600" fontFamily="Outfit, sans-serif">
                Express AI Proxy
              </text>
              <text x="540" y="75" textAnchor="middle" fill="#e5d5a7" fontSize="10.5" fontFamily="Plus Jakarta Sans, sans-serif">
                /api/ai/* · Gemini API
              </text>

              {/* Bottom Shared State Bus */}
              <rect x="220" y="135" width="200" height="60" rx="14" fill="#081a38" stroke="#4f83cc" strokeWidth="1.5" />
              <text x="320" y="162" textAnchor="middle" fill="#ffffff" fontSize="12.5" fontWeight="600" fontFamily="Outfit, sans-serif">
                Unified Campus State
              </text>
              <text x="320" y="180" textAnchor="middle" fill="#9ec4ee" fontSize="10" fontFamily="Plus Jakarta Sans, sans-serif">
                House Points · Uniforms · Missions
              </text>
            </svg>
          </div>

          <div className="lg:col-span-2 jps-glass-panel rounded-2xl p-5 sm:p-6">
            <div className="flex items-center gap-2 mb-4">
              <Code2 className="w-4 h-4 text-[#f4c663]" />
              <h2 className="text-base font-semibold text-white" style={{ fontFamily: 'var(--font-display)' }}>
                Engineering Stack
              </h2>
            </div>
            <div className="divide-y divide-[#254575]/60">
              {TECH_STACK.map((row) => (
                <div key={row.label} className="py-2.5 flex flex-col gap-0.5">
                  <span className="text-[11px] font-semibold text-[#38bdf8]">{row.label}</span>
                  <span className="text-xs text-[#e2edfb]">{row.value}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
