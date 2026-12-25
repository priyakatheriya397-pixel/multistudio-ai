export interface PublishedProject {
  id: string;
  title: string;
  mode: 'game' | 'website' | 'app' | 'animation' | 'presentation';
  gameDimension?: '2d' | '3d';
  html: string;
  publishedAt: string;
  isLive: boolean;
  integrations?: string[];
}

const PUBLISHED_STORAGE_KEY = 'multi_studio_published_v1';

export function buildPublishedUrl(projectId: string): string {
  return `${window.location.origin}${window.location.pathname}#project=${encodeURIComponent(projectId)}`;
}

export function encodePlayableUrl(html: string): string {
  const encoded = encodeURIComponent(btoa(unescape(encodeURIComponent(html))));
  return `${window.location.origin}${window.location.pathname}#play=${encoded}`;
}

export function decodePlayableHtml(encoded: string): string | null {
  try {
    const decoded = decodeURIComponent(escape(atob(decodeURIComponent(encoded))));
    if (decoded && /<([a-z][a-z0-9]*)\b[^>]*>/i.test(decoded)) {
      return decoded;
    }
    return null;
  } catch {
    return null;
  }
}

export function loadAllPublishedLocal(): Record<string, PublishedProject> {
  try {
    const raw = localStorage.getItem(PUBLISHED_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed as Record<string, PublishedProject>;
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

function saveAllPublishedLocal(map: Record<string, PublishedProject>) {
  try {
    localStorage.setItem(PUBLISHED_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

export function getPublishedLocal(id: string): PublishedProject | null {
  const map = loadAllPublishedLocal();
  const entry = map[id];
  return entry && entry.isLive ? entry : null;
}

export async function publishProject(
  payload: Omit<PublishedProject, 'id' | 'publishedAt' | 'isLive'> & { existingId?: string }
): Promise<{ project: PublishedProject; url: string }> {
  const slug =
    payload.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 24) || payload.mode;
  const id = payload.existingId || `${slug}-${Date.now().toString(36)}`;
  const project: PublishedProject = {
    id,
    title: payload.title,
    mode: payload.mode,
    gameDimension: payload.gameDimension,
    html: payload.html,
    publishedAt: new Date().toISOString(),
    isLive: true,
    integrations: payload.integrations,
  };

  // Persist locally so it works instantaneously in any tab on same browser
  const map = loadAllPublishedLocal();
  map[id] = project;
  saveAllPublishedLocal(map);

  // Also persist on server so shareable #project=<id> resolves cleanly across sessions/tabs
  try {
    await fetch('/api/publish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(project),
    });
  } catch {
    // Local copy still guarantees instant same-browser publishing
  }

  return { project, url: buildPublishedUrl(id) };
}

export async function unpublishProject(id: string): Promise<void> {
  const map = loadAllPublishedLocal();
  if (map[id]) {
    delete map[id];
    saveAllPublishedLocal(map);
  }
  try {
    await fetch(`/api/publish/${encodeURIComponent(id)}`, { method: 'DELETE' });
  } catch {
    // ignore network failure
  }
}

export async function fetchPublishedProject(id: string): Promise<PublishedProject | null> {
  const local = getPublishedLocal(id);
  try {
    const res = await fetch(`/api/publish/${encodeURIComponent(id)}`);
    if (res.ok) {
      const data = await res.json();
      if (data && typeof data.html === 'string' && data.isLive !== false) {
        return data as PublishedProject;
      }
    }
  } catch {
    // fall back to local store
  }
  return local;
}
