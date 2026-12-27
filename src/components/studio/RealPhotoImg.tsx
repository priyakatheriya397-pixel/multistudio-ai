import React, { useEffect, useState } from 'react';
import { buildTopicPosterDataUrl } from '../../studio/presentationExport';

const photoMemoryCache = new Map<string, string>();
const inflightRequests = new Map<string, Promise<string>>();

async function resolveRealPhotoUrl(query: string, fallbackIndex: number): Promise<string> {
  const key = query.trim().toLowerCase();
  if (!key) return buildTopicPosterDataUrl('Photo', fallbackIndex);
  if (photoMemoryCache.has(key)) return photoMemoryCache.get(key)!;

  const existing = inflightRequests.get(key);
  if (existing) return existing;

  const task = (async () => {
    try {
      const res = await fetch(`/api/photos/search?q=${encodeURIComponent(query)}`);
      if (res.ok) {
        const data = (await res.json()) as {
          photos?: Array<{ thumbUrl?: string; url?: string }>;
        };
        const first = data.photos?.[0];
        const url = first?.thumbUrl || first?.url || '';
        if (url && /^https:\/\//i.test(url)) {
          photoMemoryCache.set(key, url);
          return url;
        }
      }
    } catch {
      // fall through to clean SVG fallback
    }
    const fallback = buildTopicPosterDataUrl(query.split(' ').slice(0, 2).join(' '), fallbackIndex);
    return fallback;
  })();

  inflightRequests.set(key, task);
  try {
    return await task;
  } finally {
    inflightRequests.delete(key);
  }
}

interface RealPhotoImgProps {
  query: string;
  alt: string;
  emoji?: string;
  fallbackIndex?: number;
  className?: string;
  accentColor?: string;
}

export const RealPhotoImg: React.FC<RealPhotoImgProps> = ({
  query,
  alt,
  emoji,
  fallbackIndex = 0,
  className = 'w-full h-full object-cover',
  accentColor = '#10b981',
}) => {
  const cached = photoMemoryCache.get(query.trim().toLowerCase());
  const [src, setSrc] = useState<string>(cached || '');
  const [failed, setFailed] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    const key = query.trim().toLowerCase();
    const hit = photoMemoryCache.get(key);
    if (hit) {
      setSrc(hit);
      setFailed(false);
      return;
    }
    setFailed(false);
    void resolveRealPhotoUrl(query, fallbackIndex).then((resolved) => {
      if (active) setSrc(resolved);
    });
    return () => {
      active = false;
    };
  }, [query, fallbackIndex]);

  if (!src || failed) {
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center gap-1 select-none"
        style={{
          background: `linear-gradient(135deg, ${accentColor}18, ${accentColor}30)`,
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
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
