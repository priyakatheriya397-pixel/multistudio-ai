import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../../firebase/config';
import { safeJsonParse } from '../../studio/sanitize';
import { DRAGON_CHARACTER_ORDER, DragonCharacterId, DragonShadowSave } from './types';

export const DRAGON_SHADOW_SAVE_KEY = 'multistudio_dragon_shadow_save_v1';
const USER_ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;

function isValidChar(id: unknown): id is DragonCharacterId {
  return typeof id === 'string' && DRAGON_CHARACTER_ORDER.includes(id as DragonCharacterId);
}

function clampLevel(val: unknown): number {
  const n = Math.floor(Number(val));
  if (!Number.isFinite(n)) return 1;
  return Math.max(1, Math.min(100, n));
}

function clampCoins(val: unknown): number {
  const n = Math.floor(Number(val));
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(50_000_000, n));
}

function sanitizeCompletedLevels(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  const set = new Set<number>();
  for (const item of raw) {
    const n = Math.floor(Number(item));
    if (Number.isFinite(n) && n >= 1 && n <= 100) {
      set.add(n);
    }
  }
  return Array.from(set).sort((a, b) => a - b);
}

export function createDefaultSave(): DragonShadowSave {
  return {
    version: 1,
    unlockedLevel: 1,
    completedLevels: [],
    goldCoins: 0,
    cursedCoins: 0,
    highScore: 0,
    selectedCharacter: 'ronin',
    bestLevelCoins: {},
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Strictly monotonic merge: levels, completed stages, and coins can NEVER
 * decrease, expire, or reset back to Level 1.
 */
export function mergeDragonSaves(
  base: DragonShadowSave,
  incoming: Partial<DragonShadowSave>
): DragonShadowSave {
  const completedSet = new Set<number>([
    ...sanitizeCompletedLevels(base.completedLevels),
    ...sanitizeCompletedLevels(incoming.completedLevels),
  ]);
  const completedLevels = Array.from(completedSet).sort((a, b) => a - b);
  const highestCompleted = completedLevels.length > 0 ? completedLevels[completedLevels.length - 1] : 0;

  const unlockedLevel = Math.max(
    clampLevel(base.unlockedLevel),
    clampLevel(incoming.unlockedLevel),
    Math.min(100, highestCompleted + 1)
  );

  const goldCoins = Math.max(clampCoins(base.goldCoins), clampCoins(incoming.goldCoins));
  const cursedCoins = Math.max(clampCoins(base.cursedCoins), clampCoins(incoming.cursedCoins));
  const highScore = Math.max(clampCoins(base.highScore), clampCoins(incoming.highScore));

  const bestLevelCoins: Record<string, number> = { ...base.bestLevelCoins };
  if (incoming.bestLevelCoins && typeof incoming.bestLevelCoins === 'object') {
    for (const [k, v] of Object.entries(incoming.bestLevelCoins)) {
      const lv = Math.floor(Number(k));
      if (!Number.isFinite(lv) || lv < 1 || lv > 100) continue;
      const key = String(lv);
      bestLevelCoins[key] = Math.max(clampCoins(bestLevelCoins[key]), clampCoins(v));
    }
  }

  return {
    version: 1,
    unlockedLevel,
    completedLevels,
    goldCoins,
    cursedCoins,
    highScore,
    selectedCharacter: isValidChar(incoming.selectedCharacter)
      ? incoming.selectedCharacter
      : base.selectedCharacter,
    bestLevelCoins,
    updatedAt: new Date().toISOString(),
  };
}

export function loadLocalDragonSave(): DragonShadowSave {
  const fallback = createDefaultSave();
  try {
    const raw = localStorage.getItem(DRAGON_SHADOW_SAVE_KEY);
    if (!raw) return fallback;
    const parsed = safeJsonParse<Partial<DragonShadowSave> | null>(raw, null);
    if (!parsed || typeof parsed !== 'object') return fallback;
    return mergeDragonSaves(fallback, parsed);
  } catch {
    return fallback;
  }
}

export function persistLocalDragonSave(save: DragonShadowSave): DragonShadowSave {
  const current = loadLocalDragonSave();
  // Always merge against existing localStorage so no call can ever regress progress
  const safeNext = mergeDragonSaves(current, save);
  try {
    localStorage.setItem(DRAGON_SHADOW_SAVE_KEY, JSON.stringify(safeNext));
  } catch {
    // ignore storage quota errors
  }
  return safeNext;
}

/** Syncs local permanent save <-> Firestore user save with strict anti-reset merge. */
export async function syncDragonSaveWithCloud(localSave: DragonShadowSave): Promise<DragonShadowSave> {
  const user = auth.currentUser;
  if (!user || user.isAnonymous || !USER_ID_PATTERN.test(user.uid)) {
    return localSave;
  }

  const ref = doc(db, 'dragonShadowSaves', user.uid);
  try {
    const snap = await getDoc(ref);
    let merged = localSave;

    if (snap.exists()) {
      const data = snap.data();
      merged = mergeDragonSaves(localSave, {
        unlockedLevel: Number(data.unlockedLevel) || 1,
        completedLevels: Array.isArray(data.completedLevels) ? data.completedLevels : [],
        goldCoins: Number(data.goldCoins) || 0,
        cursedCoins: Number(data.cursedCoins) || 0,
        highScore: Number(data.highScore) || 0,
        selectedCharacter: isValidChar(data.selectedCharacter)
          ? data.selectedCharacter
          : localSave.selectedCharacter,
      });

      const needsCloudWrite =
        merged.unlockedLevel > (Number(data.unlockedLevel) || 1) ||
        merged.goldCoins > (Number(data.goldCoins) || 0) ||
        merged.cursedCoins > (Number(data.cursedCoins) || 0) ||
        merged.highScore > (Number(data.highScore) || 0) ||
        merged.completedLevels.length >
          (Array.isArray(data.completedLevels) ? data.completedLevels.length : 0) ||
        merged.selectedCharacter !== data.selectedCharacter;

      if (needsCloudWrite) {
        await updateDoc(ref, {
          unlockedLevel: merged.unlockedLevel,
          completedLevels: merged.completedLevels.slice(0, 100),
          goldCoins: merged.goldCoins,
          cursedCoins: merged.cursedCoins,
          highScore: merged.highScore,
          selectedCharacter: merged.selectedCharacter,
          updatedAt: serverTimestamp(),
        });
      }
    } else {
      await setDoc(ref, {
        userId: user.uid,
        unlockedLevel: merged.unlockedLevel,
        completedLevels: merged.completedLevels.slice(0, 100),
        goldCoins: merged.goldCoins,
        cursedCoins: merged.cursedCoins,
        highScore: merged.highScore,
        selectedCharacter: merged.selectedCharacter,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    return persistLocalDragonSave(merged);
  } catch (err) {
    // Cloud unavailable or rules pending deployment — local permanent save stays 100% intact
    console.warn('Dragon Shadow cloud sync skipped:', err);
    return localSave;
  }
}

export function recordLevelCompletion(
  current: DragonShadowSave,
  level: number,
  earnedGold: number,
  earnedCursed: number,
  runScore = 0
): DragonShadowSave {
  const safeLevel = clampLevel(level);
  const nextCompleted = Array.from(new Set([...current.completedLevels, safeLevel])).sort(
    (a, b) => a - b
  );
  const nextUnlocked = Math.min(100, Math.max(current.unlockedLevel, safeLevel + 1));
  const bestKey = String(safeLevel);
  const prevBest = clampCoins(current.bestLevelCoins[bestKey]);

  const updated = persistLocalDragonSave({
    ...current,
    unlockedLevel: nextUnlocked,
    completedLevels: nextCompleted,
    goldCoins: current.goldCoins + Math.max(0, Math.floor(earnedGold)),
    cursedCoins: current.cursedCoins + Math.max(0, Math.floor(earnedCursed)),
    highScore: Math.max(current.highScore, Math.max(0, Math.floor(runScore))),
    bestLevelCoins: {
      ...current.bestLevelCoins,
      [bestKey]: Math.max(prevBest, Math.max(0, Math.floor(earnedGold + earnedCursed * 5))),
    },
  });

  void syncDragonSaveWithCloud(updated);
  return updated;
}

export function recordAttemptCoins(
  current: DragonShadowSave,
  earnedGold: number,
  earnedCursed: number,
  runScore = 0
): DragonShadowSave {
  const safeScore = Math.max(0, Math.floor(runScore));
  if (earnedGold <= 0 && earnedCursed <= 0 && safeScore <= current.highScore) return current;
  const updated = persistLocalDragonSave({
    ...current,
    goldCoins: current.goldCoins + Math.max(0, Math.floor(earnedGold)),
    cursedCoins: current.cursedCoins + Math.max(0, Math.floor(earnedCursed)),
    highScore: Math.max(current.highScore, safeScore),
  });
  void syncDragonSaveWithCloud(updated);
  return updated;
}

export function selectDragonCharacter(
  current: DragonShadowSave,
  charId: DragonCharacterId
): DragonShadowSave {
  const updated = persistLocalDragonSave({
    ...current,
    selectedCharacter: charId,
  });
  void syncDragonSaveWithCloud(updated);
  return updated;
}
