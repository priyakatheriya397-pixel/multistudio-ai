import React, { useEffect, useRef, useState } from 'react';

const wikiFallbackCache = new Map<string, string>();
const wikiInflight = new Map<string, Promise<string>>();

function toggleWikimediaHost(url: string): string | null {
  if (/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/thumb\//i.test(url)) {
    return url.replace('https://upload.wikimedia.org/', 'https://thumb.wikimedia.org/');
  }
  if (/^https:\/\/thumb\.wikimedia\.org\/wikipedia\/commons\/thumb\//i.test(url)) {
    return url.replace('https://thumb.wikimedia.org/', 'https://upload.wikimedia.org/');
  }
  return null;
}

async function resolveWikipediaDirectPhoto(query: string): Promise<string> {
  const key = query.trim().toLowerCase();
  if (!key) return '';
  if (wikiFallbackCache.has(key)) return wikiFallbackCache.get(key)!;

  const existing = wikiInflight.get(key);
  if (existing) return existing;

  const task = (async () => {
    try {
      const params = new URLSearchParams({
        action: 'query',
        generator: 'search',
        gsrsearch: query,
        gsrlimit: '6',
        prop: 'pageimages',
        piprop: 'thumbnail',
        pithumbsize: '800',
        format: 'json',
        formatversion: '2',
        origin: '*',
      });
      const res = await fetch(`https://en.wikipedia.org/w/api.php?${params.toString()}`);
      if (res.ok) {
        const data = (await res.json()) as {
          query?: {
            pages?: Array<{
              thumbnail?: { source?: string };
            }>;
          };
        };
        const candidate = (data.query?.pages || [])
          .map((p) => p.thumbnail?.source?.split('?')[0] || '')
          .find((u) => /^https:\/\//i.test(u) && !/\.svg|\.gif/i.test(u));
        if (candidate) {
          const normalized = candidate.replace(
            'https://thumb.wikimedia.org/',
            'https://upload.wikimedia.org/'
          );
          wikiFallbackCache.set(key, normalized);
          return normalized;
        }
      }
    } catch {
      // ignore network errors
    }

    try {
      const res = await fetch(`/api/photos/search?q=${encodeURIComponent(query)}`);
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const data = (await res.json()) as {
          photos?: Array<{ thumbUrl?: string; url?: string }>;
        };
        const first = data.photos?.[0];
        const url = first?.thumbUrl || first?.url || '';
        if (url && /^https:\/\//i.test(url)) {
          wikiFallbackCache.set(key, url);
          return url;
        }
      }
    } catch {
      // ignore
    }

    return '';
  })();

  wikiInflight.set(key, task);
  try {
    return await task;
  } finally {
    wikiInflight.delete(key);
  }
}

interface RealPhotoImgProps {
  directUrl?: string;
  query: string;
  alt: string;
  emoji?: string;
  fallbackIndex?: number;
  className?: string;
  accentColor?: string;
  loading?: 'eager' | 'lazy';
}

export const RealPhotoImg: React.FC<RealPhotoImgProps> = ({
  directUrl,
  query,
  alt,
  emoji,
  fallbackIndex = 0,
  className = 'w-full h-full object-cover',
  accentColor = '#10b981',
  loading = 'eager',
}) => {
  const initial = directUrl || wikiFallbackCache.get(query.trim().toLowerCase()) || '';
  const [src, setSrc] = useState<string>(initial);
  const [failed, setFailed] = useState<boolean>(false);
  const retryCountRef = useRef<number>(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    retryCountRef.current = 0;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (directUrl) {
      setSrc(directUrl);
      setFailed(false);
      return () => {
        active = false;
        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      };
    }

    const hit = wikiFallbackCache.get(query.trim().toLowerCase());
    if (hit) {
      setSrc(hit);
      setFailed(false);
      return () => {
        active = false;
      };
    }

    setFailed(false);
    void resolveWikipediaDirectPhoto(query).then((resolved) => {
      if (!active) return;
      if (resolved) setSrc(resolved);
      else setFailed(true);
    });

    return () => {
      active = false;
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [directUrl, query, fallbackIndex]);

  const handleError = () => {
    const attempt = retryCountRef.current;
    retryCountRef.current += 1;

    if (attempt === 0 && src) {
      const altUrl = toggleWikimediaHost(src) || src;
      const delay = 350 + (fallbackIndex % 6) * 220 + Math.floor(Math.random() * 250);
      timerRef.current = window.setTimeout(() => {
        setSrc(altUrl);
      }, delay);
      return;
    }

    if (attempt === 1) {
      const delay = 900 + Math.floor(Math.random() * 600);
      timerRef.current = window.setTimeout(() => {
        void resolveWikipediaDirectPhoto(query).then((resolved) => {
          if (resolved && resolved !== src) {
            setSrc(resolved);
          } else {
            setFailed(true);
          }
        });
      }, delay);
      return;
    }

    setFailed(true);
  };

  if (!src || failed) {
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center gap-1 select-none"
        style={{
          background: `linear-gradient(135deg, ${accentColor}14, ${accentColor}28)`,
        }}
      >
        <span className="text-4xl leading-none" aria-hidden="true">
          {emoji || '🌿'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={handleError}
      className={className}
    />
  );
};
