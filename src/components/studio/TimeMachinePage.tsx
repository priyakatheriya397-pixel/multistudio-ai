import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Clock,
  Download,
  Globe2,
  Hourglass,
  MapPin,
  RefreshCw,
  Share2,
  Sparkles,
} from 'lucide-react';
import { sanitizeText } from '../../studio/sanitize';

type EpochYear = 1850 | 2026 | 2099 | 3000;

interface EpochOption {
  year: EpochYear;
  label: string;
  subtitle: string;
  badge: string;
}

interface FieldReport {
  architecture: string;
  dailyLife: string;
  insight: string;
}

interface PortalSnapshot {
  place: string;
  year: EpochYear;
  imageUrl: string;
  imageSource: 'gemini' | 'wikimedia' | 'loading';
  seed: number;
  report: FieldReport | null;
}

const EPOCHS: EpochOption[] = [
  {
    year: 1850,
    label: '1850 AD',
    subtitle: 'Authentic Historical Past',
    badge: 'Archive',
  },
  {
    year: 2026,
    label: '2026 AD',
    subtitle: 'Real Present-Day View',
    badge: 'Present',
  },
  {
    year: 2099,
    label: '2099 AD',
    subtitle: 'Realistic Future Evolution',
    badge: 'Near Future',
  },
  {
    year: 3000,
    label: '3000 AD',
    subtitle: 'Advanced Future Civilization',
    badge: 'Far Future',
  },
];

const QUICK_LANDMARKS = [
  'Taj Mahal, Agra',
  'Kedarnath, Uttarakhand',
  'New Delhi, India',
  'Red Fort, Delhi',
  'Mumbai Skyline',
  'Eiffel Tower, Paris',
];

function buildStrictRealPrompt(place: string, year: EpochYear): string {
  const clean = place.trim();
  if (year === 1850) {
    return `Authentic 1850 historical archival photograph of ${clean}, 19th-century period architecture, traditional attire, natural daylight, vintage documentary 35mm photography, realistic dust and textures, ultra-detailed, 8k resolution, strictly NO cartoon, NO anime, NO digital illustration, NO CGI`;
  }
  if (year === 2026) {
    return `Authentic 2026 real-world documentary photograph of ${clean}, modern present-day architecture, real vehicles and pedestrians, natural sunlight, shot on 35mm DSLR camera, sharp focus, 8k resolution, strictly NO cartoon, NO anime, NO digital art`;
  }
  if (year === 2099) {
    return `Photorealistic real-world architectural photograph of ${clean} in the year 2099, realistic sustainable future skyscrapers, solar-integrated glass structures, clean autonomous electric transit, lush vertical gardens, natural daylight, shot on 35mm DSLR lens, hyper-detailed, 8k resolution, strictly NO cartoon, NO anime, NO fake CGI`;
  }
  return `Photorealistic real-world documentary photograph of ${clean} in the year 3000, realistic advanced eco-futuristic civilization, monumental orbital-era architecture blending with natural terrain, crisp atmospheric lighting, 8k DSLR photography, strictly NO cartoon, NO anime, NO painting`;
}

async function fetchWikimediaPhotoClient(place: string): Promise<string> {
  const candidates = [place.trim(), place.split(',')[0]?.trim() || place.trim()].filter(Boolean);
  for (const query of candidates) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 7500);
    try {
      const url = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrlimit=6&prop=pageimages&piprop=thumbnail|original&pithumbsize=1000&format=json&origin=*`;
      const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
      if (!res.ok) continue;
      const json = (await res.json()) as {
        query?: {
          pages?: Record<
            string,
            {
              index?: number;
              thumbnail?: { source?: string };
              original?: { source?: string };
            }
          >;
        };
      };
      const pages = Object.values(json.query?.pages ?? {}).sort(
        (a, b) => (a.index ?? 99) - (b.index ?? 99)
      );
      for (const p of pages) {
        const candidate = p.thumbnail?.source || p.original?.source || '';
        if (
          candidate &&
          /^https:\/\//i.test(candidate) &&
          !/\.(svg|pdf|tif|tiff|djvu)(\?|$)/i.test(candidate)
        ) {
          return candidate;
        }
      }
    } catch {
      // try next candidate
    } finally {
      window.clearTimeout(timer);
    }
  }
  return '';
}

async function fetchTimeMachineImage(
  place: string,
  year: EpochYear
): Promise<{ imageUrl: string; source: 'gemini' | 'wikimedia' }> {
  const prompt = buildStrictRealPrompt(place, year);
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 30000);
  try {
    const res = await fetch('/api/timemachine/image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      signal: controller.signal,
      body: JSON.stringify({ place, year, prompt }),
    });
    if (res.ok) {
      const data = (await res.json()) as { imageUrl?: string; source?: string };
      if (data.imageUrl) {
        return {
          imageUrl: data.imageUrl,
          source: data.source === 'gemini' ? 'gemini' : 'wikimedia',
        };
      }
    }
  } catch {
    // fall through to browser Wikimedia lookup
  } finally {
    window.clearTimeout(timer);
  }

  const wikiUrl = await fetchWikimediaPhotoClient(place);
  return { imageUrl: wikiUrl, source: 'wikimedia' };
}

function buildFallbackReport(place: string, year: EpochYear): FieldReport {
  if (year === 1850) {
    return {
      architecture: `In 1850, ${place} was shaped by handcrafted stone, timber, and lime-mortar masonry adapted to the local climate and heritage skyline, free from modern concrete towers or neon signage.`,
      dailyLife: `Residents and travelers relied on walking, animal-drawn carriages, carts, or river craft along unpaved or cobblestone paths, dressed in authentic 19th-century regional attire.`,
      insight: `This era sits at a turning point before industrial rail networks, telegraph lines, and electric lighting transformed civic life and urban scale across the world.`,
    };
  }
  if (year === 2026) {
    return {
      architecture: `In 2026, ${place} blends preserved heritage structures with contemporary steel, glass, and reinforced concrete infrastructure, LED street illumination, and digital transit signage.`,
      dailyLife: `Everyday movement combines modern automobiles, metro or rail networks, electric two-wheelers, smartphones, and bustling pedestrian corridors under contemporary civic planning.`,
      insight: `Urban design in this decade emphasizes climate resilience, renewable power integration, smart mobility corridors, and heritage conservation alongside rapid growth.`,
    };
  }
  if (year === 2099) {
    return {
      architecture: `By 2099, projections suggest ${place} will integrate transparent solar-glass facades, passive cooling geometries, rainwater harvesting terraces, and multi-level vertical gardens interwoven with preserved historic landmarks.`,
      dailyLife: `Zero-emission autonomous electric shuttles, quiet elevated mag-rail pods, and expansive pedestrian eco-plazas replace congested combustion traffic to dramatically reduce heat and particulate pollution.`,
      insight: `Late-21st-century urban science prioritizes net-negative carbon construction, bio-adaptive shading materials, and decentralized clean microgrids powering resilient neighborhoods.`,
    };
  }
  return {
    architecture: `By 3000 AD, ${place} is envisioned as a harmonious eco-futuristic civic hub where monumental carbon-neutral arcologies, atmospheric sky-bridges, and restored natural ecosystems coexist seamlessly around timeless heritage sites.`,
    dailyLife: `Frictionless subterranean and aerial transit links connect global research quarters and living gardens, with clean fusion and orbital solar power eliminating industrial noise and waste.`,
    insight: `Long-horizon scientific thought views civilization at this stage as balancing deep ecological stewardship with planetary-scale clean energy and durable architectural longevity.`,
  };
}

function parseFieldReport(raw: string, place: string, year: EpochYear): FieldReport {
  const cleaned = raw.replace(/\*\*/g, '').replace(/\r/g, '').trim();
  if (!cleaned || cleaned.length < 40 || /^\s*<!doctype|^\s*<html/i.test(cleaned)) {
    return buildFallbackReport(place, year);
  }

  const archMatch = cleaned.match(
    /Architecture\s*(?:&|and)\s*Environment\s*[:\-–]*\s*([\s\S]*?)(?=Daily\s*Life|Key\s*Historical|$)/i
  );
  const dailyMatch = cleaned.match(
    /Daily\s*Life\s*(?:&|and)\s*Transport\s*[:\-–]*\s*([\s\S]*?)(?=Key\s*Historical|Scientific\s*Insight|$)/i
  );
  const insightMatch = cleaned.match(
    /Key\s*Historical\s*(?:\/\s*Scientific\s*)?Insight\s*[:\-–]*\s*([\s\S]*?)$/i
  );

  const fallback = buildFallbackReport(place, year);
  const cleanSection = (s: string | undefined, fb: string) => {
    const out = (s || '').replace(/^[\s\-•:*]+/, '').trim();
    return out.length >= 20 ? out.slice(0, 620) : fb;
  };

  if (archMatch || dailyMatch || insightMatch) {
    return {
      architecture: cleanSection(archMatch?.[1], fallback.architecture),
      dailyLife: cleanSection(dailyMatch?.[1], fallback.dailyLife),
      insight: cleanSection(insightMatch?.[1], fallback.insight),
    };
  }

  // Paragraph split fallback if model skipped exact headers
  const paragraphs = cleaned
    .split(/\n{2,}/)
    .map((p) => p.replace(/^#+\s*/, '').trim())
    .filter((p) => p.length > 24);
  if (paragraphs.length >= 3) {
    return {
      architecture: paragraphs[0].slice(0, 620),
      dailyLife: paragraphs[1].slice(0, 620),
      insight: paragraphs[2].slice(0, 620),
    };
  }
  return {
    architecture: cleaned.slice(0, 420),
    dailyLife: fallback.dailyLife,
    insight: fallback.insight,
  };
}

async function fetchFieldReport(place: string, year: EpochYear): Promise<FieldReport> {
  const fallback = buildFallbackReport(place, year);
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 14000);
  try {
    const res = await fetch('/api/timemachine/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      signal: controller.signal,
      body: JSON.stringify({ place, year }),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        architecture?: string;
        dailyLife?: string;
        insight?: string;
      };
      if (data.architecture) {
        return {
          architecture: data.architecture || fallback.architecture,
          dailyLife: data.dailyLife || fallback.dailyLife,
          insight: data.insight || fallback.insight,
        };
      }
    }
  } catch {
    // fall through to Wikipedia REST API summary
  } finally {
    window.clearTimeout(timer);
  }

  try {
    const sRes = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(place)}&srlimit=1&format=json&origin=*`
    );
    if (sRes.ok) {
      const sJson = (await sRes.json()) as {
        query?: { search?: Array<{ title?: string }> };
      };
      const title = sJson.query?.search?.[0]?.title?.trim();
      if (title) {
        const sumRes = await fetch(
          `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`
        );
        if (sumRes.ok) {
          const sum = (await sumRes.json()) as { extract?: string };
          if (sum.extract && sum.extract.trim().length >= 30) {
            return parseFieldReport(sum.extract.trim(), place, year);
          }
        }
      }
    }
  } catch {
    // fallback built-in chronicle engine
  }

  return fallback;
}

async function downloadImageAsPng(url: string, filename: string): Promise<void> {
  const safeName = filename.replace(/[^a-z0-9-_]+/gi, '-').toLowerCase().slice(0, 60) || 'time-portal';
  try {
    const res = await fetch(url, { mode: 'cors', cache: 'no-store' });
    if (res.ok) {
      const blob = await res.blob();
      const bitmap = await createImageBitmap(blob);
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(bitmap, 0, 0);
        const pngUrl = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = pngUrl;
        a.download = `${safeName}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        bitmap.close();
        return;
      }
      bitmap.close();
    }
  } catch {
    // fallback direct anchor download
  }

  const fallbackLink = document.createElement('a');
  fallbackLink.href = url;
  fallbackLink.download = `${safeName}.png`;
  fallbackLink.rel = 'noopener noreferrer';
  document.body.appendChild(fallbackLink);
  fallbackLink.click();
  fallbackLink.remove();
}

function getEraFilterStyle(year: EpochYear, isWikimedia: boolean): React.CSSProperties | undefined {
  if (!isWikimedia) return undefined;
  if (year === 1850) {
    return { filter: 'sepia(0.76) contrast(1.1) brightness(0.92) saturate(0.68)' };
  }
  if (year === 2026) {
    return { filter: 'contrast(1.06) saturate(1.08)' };
  }
  if (year === 2099) {
    return { filter: 'contrast(1.1) saturate(1.18) brightness(0.94)' };
  }
  return { filter: 'contrast(1.14) saturate(1.24) brightness(0.91)' };
}

const TemporalImageFrame: React.FC<{
  place: string;
  year: EpochYear;
  imageUrl: string;
  imageSource: 'gemini' | 'wikimedia' | 'loading';
  label?: string;
  onRetry?: () => void;
}> = ({ place, year, imageUrl, imageSource, label, onRetry }) => {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setLoaded(false);
    setFailed(false);
  }, [imageUrl]);

  const isLoading = imageSource === 'loading' || (!loaded && !failed && Boolean(imageUrl));
  const isNoPhoto = imageSource !== 'loading' && (!imageUrl || failed);

  return (
    <div className="relative w-full aspect-[16/9.4] rounded-2xl overflow-hidden bg-[#060914] border border-cyan-400/30 shadow-[0_24px_64px_rgba(0,0,0,0.65)]">
      {/* Shimmer calibration overlay while photograph loads */}
      {isLoading && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center p-6 text-center bg-[#060a16]">
          <div className="absolute inset-0 animate-ms-shimmer opacity-60" />
          <div className="relative z-10 flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-full border-2 border-cyan-400/30 border-t-cyan-300 animate-spin" />
            <div className="font-display text-[15px] sm:text-[17px] font-bold text-white">
              Calibrating Temporal Coordinates for {place}
            </div>
            <div className="text-[12.5px] font-mono tabular-nums text-cyan-200/85">
              Year {year} AD · Loading verified high-resolution photograph...
            </div>
          </div>
        </div>
      )}

      {isNoPhoto ? (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center p-6 text-center bg-[radial-gradient(circle_at_50%_40%,rgba(14,116,144,0.22),#060914_70%)] gap-3">
          <Globe2 size={32} className="text-cyan-300/80" />
          <div className="font-display text-[15px] font-semibold text-white">
            No photograph found for this coordinate
          </div>
          <p className="text-[12.5px] text-slate-300 max-w-sm">
            Try retrying or choosing a nearby landmark to display a real photograph of {place}.
          </p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-1 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[12.5px] font-bold text-[#04110b] bg-gradient-to-r from-cyan-300 to-emerald-300 hover:brightness-110 transition-all cursor-pointer"
            >
              <RefreshCw size={14} />
              <span>Retry Era Photo</span>
            </button>
          )}
        </div>
      ) : (
        imageUrl && (
          <img
            src={imageUrl}
            alt={`Photorealistic view of ${place} in ${year} AD`}
            referrerPolicy="no-referrer"
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            style={getEraFilterStyle(year, imageSource === 'wikimedia')}
            className={`w-full h-full object-cover transition-opacity duration-500 ${
              loaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )
      )}

      {/* Subtle atmospheric CSS era lighting overlays on verified Wikimedia real photographs */}
      {imageSource === 'wikimedia' && loaded && year === 1850 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,transparent_48%,rgba(28,18,8,0.52)_100%)]"
        />
      )}
      {imageSource === 'wikimedia' && loaded && (year === 2099 || year === 3000) && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 mix-blend-screen ${
            year === 2099
              ? 'bg-[radial-gradient(ellipse_at_22%_18%,rgba(34,211,238,0.28),transparent_58%),radial-gradient(ellipse_at_82%_26%,rgba(251,191,36,0.22),transparent_55%)]'
              : 'bg-[radial-gradient(ellipse_at_20%_15%,rgba(56,189,248,0.34),transparent_60%),radial-gradient(ellipse_at_85%_20%,rgba(245,158,11,0.28),transparent_56%)]'
          }`}
        />
      )}

      {/* Subtle corner contrast scrim & telemetry caption */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/82 via-black/38 to-transparent"
      />
      <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums tracking-[0.04em] text-cyan-100/95">
        <span className="px-2.5 py-1 rounded-md bg-black/55 backdrop-blur-md border border-white/15 uppercase">
          LOCATION: {place} • EPOCH: {year} AD •{' '}
          {imageSource === 'gemini' ? 'GEMINI REALITY' : 'WIKIMEDIA ARCHIVE'}
        </span>
        {label && (
          <span className="px-2.5 py-1 rounded-md bg-amber-500/25 backdrop-blur-md border border-amber-300/45 text-amber-100 font-semibold">
            {label}
          </span>
        )}
      </div>
    </div>
  );
};

interface TimeMachinePageProps {
  onGoHome: () => void;
}

export const TimeMachinePage: React.FC<TimeMachinePageProps> = ({ onGoHome }) => {
  const [placeInput, setPlaceInput] = useState('Taj Mahal, Agra');
  const [selectedYear, setSelectedYear] = useState<EpochYear>(2099);
  const [compareMode, setCompareMode] = useState(false);

  const [activeSnapshot, setActiveSnapshot] = useState<PortalSnapshot | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [compareSnapshots, setCompareSnapshots] = useState<{
    past: PortalSnapshot;
    future: PortalSnapshot;
  } | null>(null);
  const [compareReportLoading, setCompareReportLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const requestIdRef = useRef(0);

  const currentUrl = useMemo(() => {
    try {
      return window.location.href;
    } catch {
      return 'https://multi-studio.app';
    }
  }, []);

  const activateSinglePortal = async (rawPlace?: string, rawYear?: EpochYear) => {
    const cleanPlace = sanitizeText(rawPlace ?? placeInput, 120) || 'Taj Mahal, Agra';
    const year = rawYear ?? selectedYear;
    setPlaceInput(cleanPlace);
    setSelectedYear(year);
    setCompareMode(false);

    const seed = Date.now() + Math.floor(Math.random() * 10000);
    const reqId = ++requestIdRef.current;

    setActiveSnapshot({
      place: cleanPlace,
      year,
      seed,
      imageUrl: '',
      imageSource: 'loading',
      report: null,
    });
    setReportLoading(true);

    const [imgResult, report] = await Promise.all([
      fetchTimeMachineImage(cleanPlace, year),
      fetchFieldReport(cleanPlace, year),
    ]);
    if (requestIdRef.current !== reqId) return;
    setActiveSnapshot((prev) =>
      prev && prev.seed === seed
        ? {
            ...prev,
            imageUrl: imgResult.imageUrl,
            imageSource: imgResult.source,
            report,
          }
        : prev
    );
    setReportLoading(false);
  };

  const activateCompareMode = async (rawPlace?: string) => {
    const cleanPlace = sanitizeText(rawPlace ?? placeInput, 120) || 'Taj Mahal, Agra';
    setPlaceInput(cleanPlace);
    setCompareMode(true);

    const baseSeed = Date.now();
    const pastSeed = baseSeed + 11;
    const futureSeed = baseSeed + 99;
    const reqId = ++requestIdRef.current;

    setCompareSnapshots({
      past: {
        place: cleanPlace,
        year: 1850,
        seed: pastSeed,
        imageUrl: '',
        imageSource: 'loading',
        report: null,
      },
      future: {
        place: cleanPlace,
        year: 2099,
        seed: futureSeed,
        imageUrl: '',
        imageSource: 'loading',
        report: null,
      },
    });
    setCompareReportLoading(true);

    const [pastImg, futureImg, pastReport, futureReport] = await Promise.all([
      fetchTimeMachineImage(cleanPlace, 1850),
      fetchTimeMachineImage(cleanPlace, 2099),
      fetchFieldReport(cleanPlace, 1850),
      fetchFieldReport(cleanPlace, 2099),
    ]);
    if (requestIdRef.current !== reqId) return;
    setCompareSnapshots((prev) =>
      prev && prev.past.seed === pastSeed
        ? {
            past: {
              ...prev.past,
              imageUrl: pastImg.imageUrl,
              imageSource: pastImg.source,
              report: pastReport,
            },
            future: {
              ...prev.future,
              imageUrl: futureImg.imageUrl,
              imageSource: futureImg.source,
              report: futureReport,
            },
          }
        : prev
    );
    setCompareReportLoading(false);
  };

  // Trigger an instant stage-ready demonstration on mount
  useEffect(() => {
    void activateSinglePortal('Taj Mahal, Agra', 2099);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRetrySingle = async () => {
    if (!activeSnapshot) return;
    const nextSeed = Date.now() + Math.floor(Math.random() * 10000);
    const place = activeSnapshot.place;
    const year = activeSnapshot.year;
    setActiveSnapshot({
      ...activeSnapshot,
      seed: nextSeed,
      imageUrl: '',
      imageSource: 'loading',
    });
    const imgResult = await fetchTimeMachineImage(place, year);
    setActiveSnapshot((prev) =>
      prev && prev.seed === nextSeed
        ? { ...prev, imageUrl: imgResult.imageUrl, imageSource: imgResult.source }
        : prev
    );
  };

  const handleRetryCompareSide = async (side: 'past' | 'future') => {
    const snap = compareSnapshots?.[side];
    if (!snap) return;
    const nextSeed = Date.now() + Math.floor(Math.random() * 10000);
    setCompareSnapshots((prev) =>
      prev
        ? {
            ...prev,
            [side]: { ...prev[side], seed: nextSeed, imageUrl: '', imageSource: 'loading' },
          }
        : prev
    );
    const imgResult = await fetchTimeMachineImage(snap.place, snap.year);
    setCompareSnapshots((prev) =>
      prev && prev[side].seed === nextSeed
        ? {
            ...prev,
            [side]: {
              ...prev[side],
              imageUrl: imgResult.imageUrl,
              imageSource: imgResult.source,
            },
          }
        : prev
    );
  };

  const handleDownload = async (snap: PortalSnapshot) => {
    setDownloading(true);
    try {
      await downloadImageAsPng(snap.imageUrl, `${snap.place}-${snap.year}-ad`);
    } finally {
      setDownloading(false);
    }
  };

  const buildWhatsAppShareUrl = (place: string, year: EpochYear) => {
    const msg = `⏳ I just traveled to ${place} in the year ${year} AD using MULTI STUDIO's AI Time Machine! Explore past & future reality here: ${currentUrl}`;
    return `https://wa.me/?text=${encodeURIComponent(msg)}`;
  };

  const currentEpochMeta = EPOCHS.find((e) => e.year === selectedYear) ?? EPOCHS[2];

  return (
    <div className="min-h-[calc(100vh-112px)] w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="max-w-[1320px] mx-auto space-y-8">
        {/* Executive Header */}
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-white/[0.12]">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 text-[12px] font-medium tracking-wide text-amber-300/95">
              <Hourglass size={14} />
              <span>Temporal Reality Engine</span>
              <span aria-hidden="true">·</span>
              <span className="text-cyan-200/90">1850 AD to 3000 AD</span>
            </div>
            <h1
              className="font-display font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.08]"
              style={{ fontSize: 'clamp(1.85rem, 3.6vw, 3rem)' }}
            >
              MULTI STUDIO • AI Time-Travel Reality Portal
            </h1>
            <p className="text-[15px] sm:text-[16px] text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              Enter any real city, monument, landmark, or school to explore photorealistic archival
              history, present reality, and grounded scientific projections across four eras.
            </p>
          </div>

          <button
            type="button"
            onClick={onGoHome}
            className="self-start md:self-auto px-4 py-2 rounded-xl border border-slate-300/80 dark:border-white/[0.16] bg-white/80 dark:bg-white/[0.05] text-[13px] font-semibold text-slate-800 dark:text-slate-100 hover:border-cyan-400/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Back to Studio
          </button>
        </section>

        {/* Executive Glassmorphic Temporal Control Console */}
        <section className="rounded-3xl bg-white/86 dark:bg-[#070b16]/84 backdrop-blur-2xl border border-slate-200/80 dark:border-cyan-400/25 shadow-[0_24px_64px_rgba(0,0,0,0.45)] p-5 sm:p-7 space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (compareMode) {
                void activateCompareMode();
              } else {
                void activateSinglePortal();
              }
            }}
            className="space-y-5"
          >
            {/* Location Input */}
            <div className="space-y-2.5">
              <label
                htmlFor="tm-place-input"
                className="flex items-center gap-2 text-[13px] font-semibold text-slate-800 dark:text-cyan-100"
              >
                <MapPin size={15} className="text-cyan-400" />
                <span>Location or Landmark</span>
              </label>
              <input
                id="tm-place-input"
                type="text"
                value={placeInput}
                onChange={(e) => setPlaceInput(e.target.value)}
                placeholder="Enter any real city, monument, landmark, or school (e.g., Taj Mahal, New Delhi, Kedarnath, Himalayas, Tokyo)..."
                className="w-full h-12 sm:h-13 px-4 sm:px-5 rounded-2xl bg-slate-100/90 dark:bg-[#040711]/92 border border-slate-300/80 dark:border-white/[0.16] focus:border-cyan-400 text-[15px] text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 outline-none transition-colors"
              />

              {/* Quick-Select Landmark Buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {QUICK_LANDMARKS.map((landmark) => {
                  const active = placeInput.trim().toLowerCase() === landmark.toLowerCase();
                  return (
                    <button
                      key={landmark}
                      type="button"
                      onClick={() => {
                        setPlaceInput(landmark);
                        if (compareMode) void activateCompareMode(landmark);
                        else void activateSinglePortal(landmark, selectedYear);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-[12px] font-semibold transition-all cursor-pointer whitespace-nowrap border ${
                        active
                          ? 'bg-cyan-500/20 border-cyan-400/75 text-cyan-900 dark:text-cyan-100'
                          : 'bg-white/70 dark:bg-white/[0.04] border-slate-300/70 dark:border-white/[0.12] text-slate-700 dark:text-slate-300 hover:border-cyan-400/50 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {landmark}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Interactive Time Era Selector */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-[13px] font-semibold text-slate-800 dark:text-amber-100">
                <Clock size={15} className="text-amber-400" />
                <span>Select Time Era</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {EPOCHS.map((epoch) => {
                  const isActive = !compareMode && selectedYear === epoch.year;
                  return (
                    <button
                      key={epoch.year}
                      type="button"
                      onClick={() => {
                        setSelectedYear(epoch.year);
                        setCompareMode(false);
                      }}
                      className={`rounded-2xl p-4 text-left border transition-all cursor-pointer ${
                        isActive
                          ? 'bg-gradient-to-br from-cyan-500/20 via-[#0d182b] to-amber-500/18 border-cyan-300/80 shadow-[0_0_26px_rgba(34,211,238,0.2)]'
                          : 'bg-slate-100/80 dark:bg-white/[0.03] border-slate-300/70 dark:border-white/[0.12] hover:border-cyan-400/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`font-display font-extrabold text-[18px] tabular-nums ${
                            isActive ? 'text-white' : 'text-slate-900 dark:text-white'
                          }`}
                        >
                          {epoch.label}
                        </span>
                        <span
                          className={`text-[11px] font-semibold ${
                            isActive ? 'text-amber-300' : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {epoch.badge}
                        </span>
                      </div>
                      <div
                        className={`text-[12.5px] mt-1 ${
                          isActive ? 'text-cyan-100/90' : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {epoch.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Action Buttons Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  className="ms-btn-nebula inline-flex items-center justify-center gap-2.5 px-6 sm:px-7 py-3 rounded-2xl text-[14.5px] sm:text-[15px] cursor-pointer whitespace-nowrap shadow-[0_12px_34px_rgba(34,211,238,0.3)]"
                >
                  <Sparkles size={17} className="text-amber-300" />
                  <span>Activate Time Portal</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (compareMode) {
                      setCompareMode(false);
                      if (!activeSnapshot) void activateSinglePortal();
                    } else {
                      void activateCompareMode();
                    }
                  }}
                  className={`inline-flex items-center gap-2 px-5 py-3 rounded-2xl text-[14px] font-bold border transition-all cursor-pointer whitespace-nowrap ${
                    compareMode
                      ? 'ms-btn-titanium border-amber-300/80'
                      : 'bg-white/80 dark:bg-white/[0.06] border-amber-400/50 text-amber-800 dark:text-amber-200 hover:bg-amber-500/15 hover:border-amber-300/80'
                  }`}
                >
                  <ArrowLeftRight size={16} />
                  <span>{compareMode ? 'Showing 1850 vs 2099' : 'Compare 1850 vs 2099'}</span>
                </button>
              </div>

              {!compareMode && (
                <div className="text-[12.5px] text-slate-600 dark:text-slate-300 font-medium">
                  Selected: <span className="font-bold text-slate-900 dark:text-white">{currentEpochMeta.label}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{currentEpochMeta.subtitle}</span>
                </div>
              )}
            </div>
          </form>
        </section>

        {/* Single Epoch Temporal Viewport + Field Report */}
        {!compareMode && activeSnapshot && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-4">
              <TemporalImageFrame
                place={activeSnapshot.place}
                year={activeSnapshot.year}
                imageUrl={activeSnapshot.imageUrl}
                imageSource={activeSnapshot.imageSource}
                onRetry={() => void handleRetrySingle()}
              />

              {/* Action Strip under Viewport */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={downloading}
                    onClick={() => void handleDownload(activeSnapshot)}
                    className="ms-btn-crystal inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] cursor-pointer whitespace-nowrap disabled:opacity-60"
                  >
                    <Download size={15} />
                    <span>{downloading ? 'Preparing PNG...' : 'Download Era Photo'}</span>
                  </button>

                  <a
                    href={buildWhatsAppShareUrl(activeSnapshot.place, activeSnapshot.year)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-bold bg-[#16a34a] hover:bg-[#15803d] text-white transition-colors whitespace-nowrap"
                  >
                    <Share2 size={15} />
                    <span>Share on WhatsApp</span>
                  </a>
                </div>

                <button
                  type="button"
                  onClick={handleRetrySingle}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12.5px] font-semibold border border-slate-300/80 dark:border-white/[0.15] text-slate-700 dark:text-slate-200 hover:border-cyan-400/60 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw size={13} />
                  <span>Refresh View</span>
                </button>
              </div>
            </div>

            {/* Frosted-Glass Time-Traveler's Field Report */}
            <aside className="lg:col-span-4 rounded-3xl bg-white/88 dark:bg-[#080d1a]/82 backdrop-blur-2xl border border-slate-200/80 dark:border-white/[0.14] shadow-[0_20px_54px_rgba(0,0,0,0.45)] p-6 space-y-5">
              <div className="pb-3.5 border-b border-slate-200/80 dark:border-white/[0.1]">
                <div className="text-[11.5px] font-mono tabular-nums text-amber-600 dark:text-amber-300 tracking-wide">
                  {activeSnapshot.year} AD · Field Chronicle
                </div>
                <h2 className="font-display text-[21px] font-bold text-slate-900 dark:text-white mt-0.5 leading-snug">
                  Time-Traveler&apos;s Field Report
                </h2>
                <div className="text-[13px] text-slate-600 dark:text-slate-300 mt-0.5">
                  {activeSnapshot.place}
                </div>
              </div>

              {reportLoading || !activeSnapshot.report ? (
                <div className="space-y-4 py-2">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="space-y-2">
                      <div className="h-3.5 w-2/3 rounded bg-slate-200 dark:bg-white/10 animate-pulse" />
                      <div className="h-3 w-full rounded bg-slate-200/80 dark:bg-white/[0.06] animate-pulse" />
                      <div className="h-3 w-5/6 rounded bg-slate-200/80 dark:bg-white/[0.06] animate-pulse" />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-5 text-[14px] leading-relaxed">
                  <div>
                    <h3 className="font-display text-[14px] font-bold text-cyan-700 dark:text-cyan-300 mb-1">
                      Architecture &amp; Environment
                    </h3>
                    <p className="text-slate-700 dark:text-slate-200">
                      {activeSnapshot.report.architecture}
                    </p>
                  </div>
                  <div className="pt-3.5 border-t border-slate-200/70 dark:border-white/[0.08]">
                    <h3 className="font-display text-[14px] font-bold text-amber-700 dark:text-amber-300 mb-1">
                      Daily Life &amp; Transport
                    </h3>
                    <p className="text-slate-700 dark:text-slate-200">
                      {activeSnapshot.report.dailyLife}
                    </p>
                  </div>
                  <div className="pt-3.5 border-t border-slate-200/70 dark:border-white/[0.08]">
                    <h3 className="font-display text-[14px] font-bold text-emerald-700 dark:text-emerald-300 mb-1">
                      Key Historical / Scientific Insight
                    </h3>
                    <p className="text-slate-700 dark:text-slate-200">
                      {activeSnapshot.report.insight}
                    </p>
                  </div>
                </div>
              )}
            </aside>
          </section>
        )}

        {/* Side-by-Side 1850 vs 2099 Comparison Mode */}
        {compareMode && compareSnapshots && (
          <section className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {(['past', 'future'] as const).map((side) => {
                const snap = compareSnapshots[side];
                const isPast = side === 'past';
                return (
                  <article
                    key={side}
                    className="rounded-3xl bg-white/88 dark:bg-[#080d1a]/82 backdrop-blur-2xl border border-slate-200/80 dark:border-white/[0.14] shadow-[0_22px_58px_rgba(0,0,0,0.45)] p-5 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="text-[11.5px] font-mono tabular-nums text-amber-600 dark:text-amber-300">
                          {isPast ? 'Historical Past' : 'Realistic Future Evolution'}
                        </div>
                        <h2 className="font-display text-[20px] font-bold text-slate-900 dark:text-white">
                          {snap.place} · {snap.year} AD
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRetryCompareSide(side)}
                        title="Refresh image"
                        className="p-2 rounded-xl border border-slate-300/70 dark:border-white/[0.14] text-slate-700 dark:text-slate-200 hover:border-cyan-400/60 cursor-pointer"
                      >
                        <RefreshCw size={15} />
                      </button>
                    </div>

                    <TemporalImageFrame
                      place={snap.place}
                      year={snap.year}
                      imageUrl={snap.imageUrl}
                      imageSource={snap.imageSource}
                      label={isPast ? '1850 Archive' : '2099 Projection'}
                      onRetry={() => void handleRetryCompareSide(side)}
                    />

                    {compareReportLoading || !snap.report ? (
                      <div className="space-y-2 py-2">
                        <div className="h-3 w-full rounded bg-slate-200 dark:bg-white/10 animate-pulse" />
                        <div className="h-3 w-5/6 rounded bg-slate-200/80 dark:bg-white/[0.06] animate-pulse" />
                      </div>
                    ) : (
                      <div className="space-y-3 text-[13.5px] leading-relaxed text-slate-700 dark:text-slate-200 pt-1">
                        <p>
                          <strong className="text-cyan-700 dark:text-cyan-300">
                            Architecture &amp; Environment:
                          </strong>{' '}
                          {snap.report.architecture}
                        </p>
                        <p>
                          <strong className="text-amber-700 dark:text-amber-300">
                            Daily Life &amp; Transport:
                          </strong>{' '}
                          {snap.report.dailyLife}
                        </p>
                        <p>
                          <strong className="text-emerald-700 dark:text-emerald-300">
                            Key Insight:
                          </strong>{' '}
                          {snap.report.insight}
                        </p>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/70 dark:border-white/[0.08]">
                      <button
                        type="button"
                        onClick={() => void handleDownload(snap)}
                        className="ms-btn-crystal inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-[12.5px] cursor-pointer whitespace-nowrap"
                      >
                        <Download size={14} />
                        <span>Download {snap.year} Photo</span>
                      </button>
                      <a
                        href={buildWhatsAppShareUrl(snap.place, snap.year)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12.5px] font-bold bg-[#16a34a] hover:bg-[#15803d] text-white transition-colors whitespace-nowrap"
                      >
                        <Share2 size={14} />
                        <span>Share on WhatsApp</span>
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
