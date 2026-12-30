// Silent input sanitization & safe storage helpers for MULTI STUDIO

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/** Strips HTML tags, script payloads, inline event handlers, and unsafe URI schemes. */
export function sanitizeText(input: unknown, maxLength = 500): string {
  if (typeof input !== 'string') return '';
  let out = input
    // Remove script/style blocks completely
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    // Strip remaining HTML tags and angle brackets
    .replace(/<[^>]*>/g, '')
    .replace(/[<>]/g, '')
    // Strip dangerous URI schemes and inline handlers
    .replace(/\b(?:javascript|vbscript|data)\s*:/gi, '')
    .replace(/\bon[a-z]+\s*=/gi, '')
    // Remove ASCII control characters except standard space/newline/tab
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim();

  if (out.length > maxLength) {
    out = out.slice(0, maxLength);
  }
  return out;
}

/** Sanitizes a single-line human display name for certificates & leaderboards. */
export function sanitizeDisplayName(input: unknown, maxLength = 60): string {
  return sanitizeText(input, maxLength).replace(/\s+/g, ' ').trim();
}

/** Recursively removes prototype-pollution keys from parsed JSON values. */
export function stripDangerousKeys<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripDangerousKeys(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (DANGEROUS_KEYS.has(k)) continue;
      clean[k] = stripDangerousKeys(v);
    }
    return clean as T;
  }
  return value;
}

/** Safe JSON parser that guards against malformed strings and prototype pollution. */
export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw || typeof raw !== 'string') return fallback;
  try {
    const parsed = JSON.parse(raw) as T;
    return stripDangerousKeys(parsed);
  } catch {
    return fallback;
  }
}

/** Ensures a dynamic URL uses only safe http/https protocols. */
export function sanitizeHttpUrl(url: string): string {
  try {
    const parsed = new URL(url, typeof window !== 'undefined' ? window.location.origin : 'https://localhost');
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // ignore invalid URL
  }
  return '';
}
