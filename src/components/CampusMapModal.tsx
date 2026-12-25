import React from 'react';
import { MapPin, X } from 'lucide-react';
import { CAMPUS_ZONES, CampusZone, HudSnapshot, SCHOOL_TASKS } from '../school/types';

interface CampusMapModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onTeleport: (zoneId: string) => void;
}

// Map world coordinates (x: -69..69, z: -22..56) to SVG box (0..700, 0..420)
const toSvgX = (x: number) => ((x + 70) / 140) * 700;
const toSvgY = (z: number) => ((z + 22) / 80) * 420;
const toSvgW = (w: number) => (w / 140) * 700;
const toSvgH = (d: number) => (d / 80) * 420;

const QUICK_DESTINATIONS = [
  'gate',
  'courtyard',
  'class_8a',
  'class_8b',
  'class_9a',
  'class_9b',
  'class_10a',
  'class_11_12',
  'library',
  'junior_1_3',
  'junior_4_5',
  'atl_lab',
  'computer_lab',
  'auditorium',
  'canteen',
  'sports_ground',
];

export function CampusMapModal({ hud, onClose, onTeleport }: CampusMapModalProps) {
  const px = toSvgX(hud.playerX);
  const py = toSvgY(hud.playerZ);

  const handleZoneClick = (zone: CampusZone) => {
    onTeleport(zone.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#07111e]/86 p-4">
      <div className="animate-modal-in w-full max-w-[920px] rounded-xl bg-[#0e1f36] border border-[#325178] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#243d5e]">
          <div>
            <h2 className="text-lg font-semibold text-[#f8fafc]" style={{ fontFamily: 'var(--font-display)' }}>
              Campus Map & Fast Travel
            </h2>
            <p className="text-xs text-[#9cb4d1]">
              Jaycees Public School, Gangapur Road, Rudrapur · Click any building or room to visit
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close campus map"
            className="w-9 h-9 rounded-lg border border-[#325178] text-[#cbd5e1] hover:bg-[#1a3354] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 flex flex-col lg:flex-row gap-4 overflow-y-auto">
          {/* Interactive SVG Blueprint */}
          <div className="flex-1 bg-[#183424] rounded-lg border border-[#2a4a6b] p-2 overflow-hidden">
            <svg viewBox="0 0 700 420" className="w-full h-auto block">
              {/* Gangapur Road */}
              <rect x={0} y={toSvgY(54)} width={700} height={toSvgH(8)} fill="#334155" />
              <text x={350} y={toSvgY(59)} textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="600">
                GANGAPUR ROAD · RUDRAPUR
              </text>

              {/* Main Academic Corridor */}
              <rect
                x={toSvgX(-48)}
                y={toSvgY(-4)}
                width={toSvgW(96)}
                height={toSvgH(6)}
                fill="#cbd5e1"
                opacity="0.85"
              />

              {/* Central Courtyard */}
              <rect
                x={toSvgX(-27)}
                y={toSvgY(2)}
                width={toSvgW(54)}
                height={toSvgH(40)}
                fill="#b89f82"
                stroke="#8a745c"
                strokeWidth="1"
              />

              {/* Clickable campus zones */}
              {CAMPUS_ZONES.filter((z) => z.id !== 'corridor' && z.id !== 'courtyard').map((z) => {
                const isCurrent = hud.zoneId === z.id;
                const fill = z.id === 'sports_ground'
                  ? '#3f7d3a'
                  : z.id === 'auditorium'
                    ? '#7f2d36'
                    : z.id === 'canteen'
                      ? '#9a4f36'
                      : z.id.startsWith('junior')
                        ? '#2b7064'
                        : z.id === 'atl_lab' || z.id === 'computer_lab'
                          ? '#1e4a7a'
                          : z.id === 'library'
                            ? '#6b4c30'
                            : z.id === 'gate'
                              ? '#1e3a5f'
                              : '#173861';

                return (
                  <g
                    key={z.id}
                    onClick={() => handleZoneClick(z)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={toSvgX(z.minX)}
                      y={toSvgY(z.minZ)}
                      width={toSvgW(z.maxX - z.minX)}
                      height={toSvgH(z.maxZ - z.minZ)}
                      rx="3"
                      fill={fill}
                      stroke={isCurrent ? '#fbbf24' : '#e2e8f0'}
                      strokeWidth={isCurrent ? '2.5' : '1'}
                    />
                    <text
                      x={toSvgX((z.minX + z.maxX) / 2)}
                      y={toSvgY((z.minZ + z.maxZ) / 2) + 4}
                      textAnchor="middle"
                      fill="#f8fafc"
                      fontSize={z.id.startsWith('class_') ? '9.5' : '10.5'}
                      fontWeight="600"
                    >
                      {z.shortName}
                    </text>
                  </g>
                );
              })}

              {/* Golden dots for incomplete daily tasks */}
              {SCHOOL_TASKS.filter((t) => !hud.completedTasks.includes(t.id)).map((t) => (
                <circle
                  key={t.id}
                  cx={toSvgX(t.x)}
                  cy={toSvgY(t.z)}
                  r="5.5"
                  fill="#fbbf24"
                  stroke="#0f172a"
                  strokeWidth="1.5"
                />
              ))}

              {/* Player live position */}
              <circle cx={px} cy={py} r="7" fill="#38bdf8" stroke="#ffffff" strokeWidth="2.5" />
            </svg>
            <div className="mt-2 flex items-center justify-between text-[11px] text-[#cbd5e1] px-1">
              <span>Blue dot: You · Gold dot: Daily Task</span>
              <span>Click any room on the map to go there</span>
            </div>
          </div>

          {/* Quick Jump List */}
          <div className="w-full lg:w-[230px] shrink-0 flex flex-col gap-1.5 max-h-[380px] overflow-y-auto pr-1">
            {QUICK_DESTINATIONS.map((id) => {
              const z = CAMPUS_ZONES.find((c) => c.id === id);
              if (!z) return null;
              const active = hud.zoneId === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleZoneClick(z)}
                  className={`flex items-center justify-between px-3 py-2 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1d4ed8] text-white'
                      : 'bg-[#132945] text-[#dce7f5] hover:bg-[#1e3d66]'
                  }`}
                >
                  <span className="truncate font-medium">{z.shortName}</span>
                  <MapPin className="w-3.5 h-3.5 shrink-0 opacity-75" />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
