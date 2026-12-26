import { User } from 'firebase/auth';
import {
  doc,
  getDoc,
  increment,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './config';

const USER_ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;

export interface StudioUserProfile {
  userId: string;
  displayName: string;
  email?: string;
  photoURL?: string;
  provider: 'google' | 'email';
  likedStudio: boolean;
  visitsCount: number;
}

export interface GlobalStatsDoc {
  views: number;
  visitors: number;
  likes: number;
}

function resolveDisplayName(user: User, fallbackName?: string): string {
  const candidates = [
    fallbackName?.trim(),
    user.displayName?.trim(),
    user.email?.split('@')[0]?.trim(),
    'Studio Creator',
  ];
  for (const c of candidates) {
    if (c && c.length >= 1) return c.slice(0, 64);
  }
  return 'Studio Creator';
}

function resolvePhotoUrl(url: string | null | undefined): string {
  if (!url) return '';
  const trimmed = url.trim().slice(0, 512);
  return trimmed.startsWith('https://') ? trimmed : '';
}

function resolveProvider(user: User): 'google' | 'email' {
  const hasGoogle = user.providerData?.some((p) => p.providerId === 'google.com');
  return hasGoogle ? 'google' : 'email';
}

export async function upsertStudioUserProfile(
  user: User,
  options?: { displayName?: string; incrementVisit?: boolean }
): Promise<StudioUserProfile | null> {
  const uid = user.uid;
  if (!auth.currentUser || auth.currentUser.uid !== uid || !USER_ID_PATTERN.test(uid)) {
    return null;
  }

  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const displayName = resolveDisplayName(user, options?.displayName);
  const email = user.email?.trim().slice(0, 128) || '';
  const photoURL = resolvePhotoUrl(user.photoURL);
  const provider = resolveProvider(user);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const existing = snap.data();
      const nextVisits =
        options?.incrementVisit
          ? Math.min(1000000, Math.max(0, Number(existing.visitsCount) || 0) + 1)
          : Math.min(1000000, Math.max(0, Number(existing.visitsCount) || 0));

      const updatePayload: Record<string, unknown> = {
        displayName,
        likedStudio: Boolean(existing.likedStudio),
        visitsCount: nextVisits,
        updatedAt: serverTimestamp(),
      };
      if (email) updatePayload.email = email;
      if (photoURL) updatePayload.photoURL = photoURL;

      await updateDoc(ref, updatePayload);
      return {
        userId: uid,
        displayName,
        email: email || (typeof existing.email === 'string' ? existing.email : undefined),
        photoURL: photoURL || (typeof existing.photoURL === 'string' ? existing.photoURL : undefined),
        provider: existing.provider === 'google' || existing.provider === 'email' ? existing.provider : provider,
        likedStudio: Boolean(existing.likedStudio),
        visitsCount: nextVisits,
      };
    }

    const initialVisits = options?.incrementVisit ? 1 : 0;
    const createPayload: Record<string, unknown> = {
      userId: uid,
      displayName,
      provider,
      likedStudio: false,
      visitsCount: initialVisits,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (email) createPayload.email = email;
    if (photoURL) createPayload.photoURL = photoURL;

    await setDoc(ref, createPayload);
    return {
      userId: uid,
      displayName,
      email: email || undefined,
      photoURL: photoURL || undefined,
      provider,
      likedStudio: false,
      visitsCount: initialVisits,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function getGlobalStatsFromFirestore(): Promise<GlobalStatsDoc | null> {
  const path = 'stats/global';
  try {
    const snap = await getDoc(doc(db, 'stats', 'global'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      views: Math.max(0, Number(data.views) || 0),
      visitors: Math.max(0, Number(data.visitors) || 0),
      likes: Math.max(0, Number(data.likes) || 0),
    };
  } catch (error) {
    console.warn('Firestore global stats read unavailable:', error);
    return null;
  }
}

export async function recordGlobalVisitOrViewInFirestore(
  isNewVisitor: boolean
): Promise<GlobalStatsDoc | null> {
  const ref = doc(db, 'stats', 'global');
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        views: 1,
        visitors: isNewVisitor ? 1 : 0,
        likes: 0,
        updatedAt: serverTimestamp(),
      });
      return { views: 1, visitors: isNewVisitor ? 1 : 0, likes: 0 };
    }

    const payload: Record<string, unknown> = {
      views: increment(1),
      updatedAt: serverTimestamp(),
    };
    if (isNewVisitor) {
      payload.visitors = increment(1);
    }
    await updateDoc(ref, payload);
    const data = snap.data();
    return {
      views: Math.max(0, Number(data.views) || 0) + 1,
      visitors: Math.max(0, Number(data.visitors) || 0) + (isNewVisitor ? 1 : 0),
      likes: Math.max(0, Number(data.likes) || 0),
    };
  } catch (error) {
    console.warn('Firestore view/visit sync unavailable:', error);
    return null;
  }
}

export async function hasUserLikedInFirestore(uid: string): Promise<boolean> {
  if (!auth.currentUser || auth.currentUser.uid !== uid || !USER_ID_PATTERN.test(uid)) {
    return false;
  }
  try {
    const snap = await getDoc(doc(db, 'studioLikes', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function recordStudioLikeInFirestore(
  displayName?: string
): Promise<number | null> {
  const safeName = (displayName?.trim() || auth.currentUser?.displayName?.trim() || 'Anonymous').slice(0, 64);
  const statsRef = doc(db, 'stats', 'global');

  try {
    const statsSnap = await getDoc(statsRef);
    const user = auth.currentUser;

    if (user && USER_ID_PATTERN.test(user.uid)) {
      const likeRef = doc(db, 'studioLikes', user.uid);
      const userRef = doc(db, 'users', user.uid);
      const [likeSnap, userSnap] = await Promise.all([getDoc(likeRef), getDoc(userRef)]);

      if (likeSnap.exists()) {
        return statsSnap.exists() ? Math.max(0, Number(statsSnap.data().likes) || 0) : null;
      }

      const batch = writeBatch(db);
      batch.set(likeRef, {
        userId: user.uid,
        displayName: safeName,
        likedAt: serverTimestamp(),
      });

      if (userSnap.exists()) {
        batch.update(userRef, {
          likedStudio: true,
          updatedAt: serverTimestamp(),
        });
      }

      let nextLikes = 1;
      if (statsSnap.exists()) {
        nextLikes = Math.max(0, Number(statsSnap.data().likes) || 0) + 1;
        batch.update(statsRef, {
          likes: increment(1),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(statsRef, {
          views: 1,
          visitors: 1,
          likes: 1,
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
      return nextLikes;
    }

    // Anonymous public like increment on stats/global
    if (statsSnap.exists()) {
      const nextLikes = Math.max(0, Number(statsSnap.data().likes) || 0) + 1;
      await updateDoc(statsRef, {
        likes: increment(1),
        updatedAt: serverTimestamp(),
      });
      return nextLikes;
    }

    await setDoc(statsRef, {
      views: 1,
      visitors: 1,
      likes: 1,
      updatedAt: serverTimestamp(),
    });
    return 1;
  } catch (error) {
    console.warn('Firestore like sync unavailable:', error);
    return null;
  }
}
