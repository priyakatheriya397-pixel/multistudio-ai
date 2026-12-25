import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { FIGHTER_PROFILES, FighterId, SaveData } from '../game/types';
import { auth, db, handleFirestoreError, OperationType } from './config';

const USER_ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;
const VALID_FIGHTERS = new Set<FighterId>(Object.keys(FIGHTER_PROFILES) as FighterId[]);

function sanitizeDisplayName(name: string | null | undefined): string | undefined {
  if (!name) return undefined;
  const trimmed = name.trim().slice(0, 64);
  return trimmed.length >= 1 ? trimmed : undefined;
}

function sanitizeSave(raw: SaveData): SaveData {
  const rawList: string[] = Array.isArray(raw.unlockedFighters) ? raw.unlockedFighters : ['kaze'];
  const validUnlocked = Array.from(
    new Set<FighterId>(
      rawList.filter((id): id is FighterId => VALID_FIGHTERS.has(id as FighterId))
    )
  ).slice(0, 10);
  if (!validUnlocked.includes('kaze')) {
    validUnlocked.unshift('kaze');
  }
  const cappedUnlocked = validUnlocked.slice(0, 10);
  const equipped: FighterId =
    VALID_FIGHTERS.has(raw.equippedFighter) && cappedUnlocked.includes(raw.equippedFighter)
      ? raw.equippedFighter
      : 'kaze';

  return {
    coins: Math.min(10000000, Math.max(0, Math.round(Number(raw.coins) || 0))),
    unlockedFighters: cappedUnlocked,
    equippedFighter: equipped,
    bestStreak: Math.min(100000, Math.max(0, Math.round(Number(raw.bestStreak) || 0))),
    bestCombo: Math.min(1000, Math.max(0, Math.round(Number(raw.bestCombo) || 0))),
    totalWins: Math.min(1000000, Math.max(0, Math.round(Number(raw.totalWins) || 0))),
    muted: Boolean(raw.muted),
  };
}

export async function loadPlayerSave(uid: string): Promise<SaveData | null> {
  if (!auth.currentUser || auth.currentUser.uid !== uid || !USER_ID_PATTERN.test(uid)) {
    return null;
  }
  const path = `players/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'players', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return sanitizeSave({
      coins: Number(data.coins) || 0,
      unlockedFighters: Array.isArray(data.unlockedFighters)
        ? (data.unlockedFighters as FighterId[])
        : ['kaze'],
      equippedFighter: (data.equippedFighter as FighterId) || 'kaze',
      bestStreak: Number(data.bestStreak) || 0,
      bestCombo: Number(data.bestCombo) || 0,
      totalWins: Number(data.totalWins) || 0,
      muted: Boolean(data.muted),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function savePlayerProgress(
  uid: string,
  save: SaveData,
  displayName?: string | null
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid || !USER_ID_PATTERN.test(uid)) {
    return;
  }
  const path = `players/${uid}`;
  const clean = sanitizeSave(save);
  const safeName = sanitizeDisplayName(displayName);
  const ref = doc(db, 'players', uid);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      const payload: Record<string, unknown> = {
        coins: clean.coins,
        unlockedFighters: clean.unlockedFighters,
        equippedFighter: clean.equippedFighter,
        bestStreak: clean.bestStreak,
        bestCombo: clean.bestCombo,
        totalWins: clean.totalWins,
        muted: clean.muted,
        updatedAt: serverTimestamp(),
      };
      if (safeName) payload.displayName = safeName;
      await updateDoc(ref, payload);
    } else {
      const payload: Record<string, unknown> = {
        userId: uid,
        coins: clean.coins,
        unlockedFighters: clean.unlockedFighters,
        equippedFighter: clean.equippedFighter,
        bestStreak: clean.bestStreak,
        bestCombo: clean.bestCombo,
        totalWins: clean.totalWins,
        muted: clean.muted,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (safeName) payload.displayName = safeName;
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
