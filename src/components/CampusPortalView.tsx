import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Building2,
  ChevronDown,
  ChevronUp,
  Eye,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { CAMPUS_ZONES } from '../school/types';

export interface NoticeItem {
  id: string;
  title: string;
  category: 'Tech Fest' | 'Academic' | 'Sports';
  date: string;
  author: string;
  body: string;
  custom?: boolean;
}

const NOTICES_KEY = 'jps_smart_universe_notices_v1';

const DEFAULT_NOTICES: NoticeItem[] = [
  {
    id: 'n1',
    title: 'Annual Tech Fest & Robotics Showcase Live in Innovation Wing',
    category: 'Tech Fest',
    date: 'Today · 10:00 AM',
    author: 'ATL Coordinator',
    body: 'Visit the Atal Tinkering Lab and Computer Lab to see the autonomous rover track and live Smart Universe 3D demo conceptualized by Prateek.',
  },
  {
    id: 'n2',
    title: 'Morning Assembly & Flag Hoisting at Central Courtyard',
    category: 'Academic',
    date: 'Daily · 7:50 AM',
    author: 'Senior Wing Office',
    body: 'All students of Classes VI–XII assemble house-wise in weekday sky-blue uniform. Saturday tracksuit applies every Saturday.',
  },
  {
    id: 'n3',
    title: 'Inter-House Football Friendly — West Sports Ground',
    category: 'Sports',
    date: 'Friday · 2:15 PM',
    author: 'Sports Department',
    body: 'Tagore House faces Raman House on the West Field. Supporters may gather along the west lawn boundary.',
  },
  {
    id: 'n4',
    title: 'AI Smart Lab Quiz Challenge: Earn Bonus House Points',
    category: 'Tech Fest',
    date: 'This Week',
    author: 'CS Faculty',
    body: 'Complete any AI-generated Science & Technology quiz inside the AI Smart Lab to earn bonus House Points synced with the 3D Campus Simulator.',
  },
];

const FEATURED_WINGS = [
  { id: 'gate', label: 'Main Gate', wing: 'Gangapur Road' },
  { id: 'courtyard', label: 'Assembly Courtyard', wing: 'Flag Mast' },
  { id: 'class_8a', label: 'Senior Wing', wing: 'Classes VIII–XII' },
  { id: 'atl_lab', label: 'ATL & Sci Lab', wing: 'Robotics Track' },
  { id: 'computer_lab', label: 'Computer Lab', wing: 'Python & IT' },
  { id: 'library', label: 'Central Library', wing: 'Reading Hall' },
  { id: 'auditorium', label: 'Auditorium', wing: 'West Pavilion' },
  { id: 'sports_ground', label: 'Sports Ground', wing: 'Football Field' },
];

interface CampusPortalViewProps {
  isNight: boolean;
  focusedZoneId: string | null;
  housePoints: number;
  completedCount: number;
  totalTasks: number;
  onFocusZone: (zoneId: string | null) => void;
  onEnterGame: (zoneId?: string) => void;
  onOpenAiLab: () => void;
}

function loadNotices(): NoticeItem[] {
  try {
    const raw = localStorage.getItem(NOTICES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as NoticeItem[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return DEFAULT_NOTICES;
}

export function CampusPortalView({
  isNight,
  focusedZoneId,
  housePoints,
  completedCount,
  totalTasks,
  onFocusZone,
  onEnterGame,
  onOpenAiLab,
}: CampusPortalViewProps) {
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [notices, setNotices] = useState<NoticeItem[]>(() => loadNotices());
  const [filter, setFilter] = useState<'All' | 'Tech Fest' | 'Academic' | 'Sports'>('All');
  const [showPostForm, setShowPostForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<'Tech Fest' | 'Academic' | 'Sports'>('Tech Fest');
  const [newBody, setNewBody] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(NOTICES_KEY, JSON.stringify(notices));
    } catch {
      // ignore
    }
  }, [notices]);

  const filteredNotices =
    filter === 'All' ? notices : notices.filter((n) => n.category === filter);

  const handleAddNotice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newBody.trim()) return;
    const item: NoticeItem = {
      id: `custom-${Date.now()}`,
      title: newTitle.trim(),
      category: newCategory,
      date: 'Just Posted',
      author: 'Campus Desk',
      body: newBody.trim(),
      custom: true,
    };
    setNotices((prev) => [item, ...prev]);
    setNewTitle('');
    setNewBody('');
    setShowPostForm(false);
  };

  const handleDeleteNotice = (id: string) => {
    setNotices((prev) => prev.filter((n) => n.id !== id));
  };

  const activeZone = focusedZoneId
    ? CAMPUS_ZONES.find((z) => z.id === focusedZoneId)
    : null;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between pt-28 lg:pt-24 pb-4 px-3 sm:px-6">
      {/* Subtle top & bottom gradient scrims for crisp legibility without obstructing 3D campus */}
      <div
        className={`pointer-events-none fixed inset-x-0 top-0 h-44 transition-opacity duration-500 ${
          isNight
            ? 'bg-gradient-to-b from-[#040c1d]/82 to-transparent'
            : 'bg-gradient-to-b from-[#07162e]/62 to-transparent'
        }`}
      />
      <div className="pointer-events-none fixed inset-x-0 bottom-0 h-56 bg-gradient-to-t from-[#040c1d]/86 via-[#061228]/40 to-transparent" />

      {/* Upper Hero Strip — Left aligned title + stats */}
      <div className="relative w-full max-w-[1360px] mx-auto flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="max-w-xl">
          <p className="text-xs font-medium tracking-[0.08em] text-[#fde68a] drop-shadow-[0_1px_6px_rgba(0,0,0,0.6)]">
            Gangapur Road, Rudrapur · Uttarakhand
          </p>
          <h1
            className="mt-1 text-3xl sm:text-5xl font-bold tracking-tight text-white drop-shadow-[0_3px_16px_rgba(0,0,0,0.55)] leading-[1.08]"
            style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
          >
            Jaycees Public School
          </h1>
          <p className="mt-2 text-sm sm:text-[15px] text-[#dbeafe] drop-shadow-[0_1px_8px_rgba(0,0,0,0.55)] max-w-lg">
            One unified smart campus portal combining a live 3D architectural tour, walkable school simulator, AI study lab, and Tech Fest showcase.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2.5 pointer-events-auto">
            <button
              type="button"
              onClick={() => onEnterGame(focusedZoneId ?? undefined)}
              className="px-5 py-2.5 rounded-xl bg-[#f4c663] hover:bg-[#f8d483] text-[#08152a] text-sm font-semibold flex items-center gap-2 shadow-xl cursor-pointer transition-colors whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{activeZone ? `Walk in ${activeZone.shortName}` : 'Enter Virtual School Game'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenAiLab}
              className="px-4 py-2.5 rounded-xl jps-glass hover:bg-[#132d59]/90 text-white text-sm font-medium flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
            >
              <span>Open AI Smart Lab</span>
              <ArrowRight className="w-4 h-4 text-[#38bdf8]" />
            </button>
          </div>
        </div>

        {/* Quiet inline campus progress summary + Notice toggle */}
        <div className="pointer-events-auto flex items-center gap-3 self-start md:self-auto jps-glass rounded-xl px-4 py-2.5 text-xs text-[#dbeafe] tabular-nums">
          <span>
            Missions <strong className="text-[#f4c663]">{completedCount}/{totalTasks}</strong>
          </span>
          <span aria-hidden="true" className="text-[#4c6f9e]">·</span>
          <span>
            House Pts <strong className="text-[#38bdf8]">{housePoints}</strong>
          </span>
          <span aria-hidden="true" className="text-[#4c6f9e]">·</span>
          <span>
            Mode <strong className="text-white">{isNight ? 'Tech Fest Night' : 'Daylight'}</strong>
          </span>
        </div>
      </div>

      {/* Bottom Unified Glass Portal Dock (Wing Explorer + Collapsible Live Notice Board) */}
      <div className="relative w-full max-w-[1360px] mx-auto flex flex-col gap-2.5">
        {/* Camera Focus Wing Strip */}
        <div className="pointer-events-auto flex items-center gap-2 overflow-x-auto pb-1 jps-scroll">
          <button
            type="button"
            onClick={() => onFocusZone(null)}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              !focusedZoneId
                ? 'bg-[#1d4ed8] border-[#60a5fa] text-white'
                : 'jps-glass text-[#c9ddf5] hover:text-white'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Full Campus</span>
          </button>
          {FEATURED_WINGS.map((w) => {
            const active = focusedZoneId === w.id;
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => onFocusZone(w.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#f4c663] border-[#fde68a] text-[#08152a]'
                    : 'jps-glass text-[#c9ddf5] hover:text-white hover:bg-[#142d57]/90'
                }`}
              >
                <Building2 className={`w-3.5 h-3.5 ${active ? 'text-[#08152a]' : 'text-[#38bdf8]'}`} />
                <span>{w.label}</span>
              </button>
            );
          })}
        </div>

        {/* Collapsible Live Notice Board Strip */}
        <div className="pointer-events-auto jps-glass rounded-2xl overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-[#2c4f82]/50">
            <div className="flex items-center gap-2.5">
              <Bell className="w-4 h-4 text-[#f4c663]" />
              <h2 className="text-sm font-semibold text-white" style={{ fontFamily: 'var(--font-display)' }}>
                Live Campus Notice Board
              </h2>
              <span className="text-xs text-[#9cbce0] hidden sm:inline tabular-nums">
                {filteredNotices.length} notices
              </span>
            </div>

            <div className="flex items-center gap-2">
              {drawerOpen && (
                <>
                  <div className="hidden md:flex items-center gap-1 bg-[#050e1f]/75 p-0.5 rounded-lg border border-[#2a4a78]/60">
                    {(['All', 'Tech Fest', 'Academic', 'Sports'] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setFilter(cat)}
                        className={`px-2.5 py-1 text-[11px] font-medium rounded-md cursor-pointer transition-colors whitespace-nowrap ${
                          filter === cat
                            ? 'bg-[#1d4ed8] text-white'
                            : 'text-[#a8c5e8] hover:text-white'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowPostForm((v) => !v)}
                    className="px-2.5 py-1 rounded-lg bg-[#163461] hover:bg-[#1e4682] border border-[#3b6bb0]/60 text-[11px] font-semibold text-white flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    {showPostForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5 text-[#f4c663]" />}
                    <span>{showPostForm ? 'Cancel' : 'Post Notice'}</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => setDrawerOpen((v) => !v)}
                className="px-2.5 py-1 rounded-lg bg-[#0d2142] hover:bg-[#163363] text-[11px] font-medium text-[#cbd5e1] flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                {drawerOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
                <span>{drawerOpen ? 'Minimize' : 'Show Notices'}</span>
              </button>
            </div>
          </div>

          {drawerOpen && (
            <div className="p-3 sm:p-4 max-h-[210px] overflow-y-auto jps-scroll">
              {showPostForm && (
                <form
                  onSubmit={handleAddNotice}
                  className="mb-3 p-3 rounded-xl bg-[#07152c]/90 border border-[#335d99]/70 grid grid-cols-1 sm:grid-cols-4 gap-2"
                >
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Announcement title..."
                    maxLength={90}
                    className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#0e2447] border border-[#2f558c] text-xs text-white placeholder-[#7fa3cc] focus:outline-none focus:border-[#38bdf8]"
                    required
                  />
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as 'Tech Fest' | 'Academic' | 'Sports')}
                    className="px-3 py-2 rounded-lg bg-[#0e2447] border border-[#2f558c] text-xs text-white focus:outline-none focus:border-[#38bdf8]"
                  >
                    <option value="Tech Fest">Tech Fest</option>
                    <option value="Academic">Academic</option>
                    <option value="Sports">Sports</option>
                  </select>
                  <button
                    type="submit"
                    className="px-3 py-2 rounded-lg bg-[#f4c663] hover:bg-[#f8d483] text-[#091830] text-xs font-semibold cursor-pointer"
                  >
                    Publish Notice
                  </button>
                  <input
                    type="text"
                    value={newBody}
                    onChange={(e) => setNewBody(e.target.value)}
                    placeholder="Short announcement details..."
                    maxLength={200}
                    className="sm:col-span-4 px-3 py-2 rounded-lg bg-[#0e2447] border border-[#2f558c] text-xs text-white placeholder-[#7fa3cc] focus:outline-none focus:border-[#38bdf8]"
                    required
                  />
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {filteredNotices.map((n) => (
                  <article
                    key={n.id}
                    className="jps-glass-card rounded-xl p-3 flex flex-col justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#9ec4ee]">
                        <span className="truncate">
                          {n.category} · {n.date}
                        </span>
                        {n.custom && (
                          <button
                            type="button"
                            onClick={() => handleDeleteNotice(n.id)}
                            aria-label="Remove notice"
                            className="text-[#9cbce0] hover:text-[#fca5a5] cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <h3 className="mt-1 text-[13px] font-semibold text-white leading-snug line-clamp-2">
                        {n.title}
                      </h3>
                      <p className="mt-1 text-xs text-[#bdd3ef] leading-relaxed line-clamp-2">
                        {n.body}
                      </p>
                    </div>
                    <div className="text-[11px] text-[#f4c663]/90">{n.author}</div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Quiet Developer Attribution Line */}
        <div className="flex items-center justify-between text-[11px] text-[#b8d2f2] px-1 drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
          <span>Conceptualized, Designed &amp; Engineered by Prateek</span>
          <span className="hidden sm:inline">Jaycees Public School · Smart Universe</span>
        </div>
      </div>
    </div>
  );
}
