import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { auth, googleProvider } from '../../firebase/config';
import {
  recordVisitorLogInFirestore,
  StudioUserProfile,
  upsertStudioUserProfile,
} from '../../firebase/studioSync';

const GUEST_SESSION_KEY = 'multi_studio_guest_session_v1';
const ACTIVITY_CACHE_KEY = 'multistudio_activity_log_v1';

export function detectDeviceSummary(): string {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const os = /Android/i.test(ua)
    ? 'Android'
    : /iPhone|iPad|iPod/i.test(ua)
    ? 'iPhone / iPad'
    : /Windows/i.test(ua)
    ? 'Windows'
    : /Mac OS X/i.test(ua)
    ? 'macOS'
    : /Linux/i.test(ua)
    ? 'Linux'
    : 'Device';
  const browser = /Edg\//i.test(ua)
    ? 'Edge'
    : /Chrome\//i.test(ua)
    ? 'Chrome'
    : /Firefox\//i.test(ua)
    ? 'Firefox'
    : /Safari\//i.test(ua)
    ? 'Safari'
    : 'Browser';
  return `${os} · ${browser}`;
}

interface AuthContextValue {
  user: User | null;
  profile: StudioUserProfile | null;
  authReady: boolean;
  isGuest: boolean;
  isAuthenticatedOrGuest: boolean;
  needsOnboarding: boolean;
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>;
  completeOnboarding: (fullName: string, country: string, countryFlag: string) => Promise<void>;
  continueAsGuest: () => Promise<void>;
  signOutUser: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readGuestSession(): boolean {
  try {
    return sessionStorage.getItem(GUEST_SESSION_KEY) === 'true';
  } catch {
    return false;
  }
}

function writeGuestSession(active: boolean): void {
  try {
    if (active) sessionStorage.setItem(GUEST_SESSION_KEY, 'true');
    else sessionStorage.removeItem(GUEST_SESSION_KEY);
  } catch {
    // ignore storage errors
  }
}

function appendLocalVisitorLog(entry: {
  id: string;
  action: 'visit' | 'view' | 'like';
  name: string;
  country: string;
  countryFlag: string;
  device: string;
  createdAt: string;
}): void {
  try {
    const raw = localStorage.getItem(ACTIVITY_CACHE_KEY);
    const current = raw ? (JSON.parse(raw) as unknown[]) : [];
    const safeList = Array.isArray(current) ? current : [];
    localStorage.setItem(ACTIVITY_CACHE_KEY, JSON.stringify([entry, ...safeList].slice(0, 150)));
  } catch {
    // ignore storage errors
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<StudioUserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [localGuest, setLocalGuest] = useState<boolean>(() => readGuestSession());
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const syncUser = useCallback(
    async (
      u: User,
      options?: {
        displayName?: string;
        country?: string;
        countryFlag?: string;
        incrementVisit?: boolean;
      }
    ) => {
      try {
        const saved = await upsertStudioUserProfile(u, {
          ...options,
          displayName: options?.displayName || (u.isAnonymous ? 'Guest' : undefined),
        });
        if (saved) setProfile(saved);
        return saved;
      } catch (err) {
        console.warn('Could not sync user profile to Firestore:', err);
        return null;
      }
    },
    []
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        if (!nextUser.isAnonymous) {
          setLocalGuest(false);
          writeGuestSession(false);
        }
        void syncUser(nextUser);
      } else {
        setProfile(null);
        setNeedsOnboarding(false);
      }
    });
    return unsubscribe;
  }, [syncUser]);

  const signInWithGoogle = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    setLocalGuest(false);
    writeGuestSession(false);
    await syncUser(cred.user);
    setNeedsOnboarding(true);
    setAuthModalOpen(false);
  }, [syncUser]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      setLocalGuest(false);
      writeGuestSession(false);
      await syncUser(cred.user);
      setNeedsOnboarding(true);
      setAuthModalOpen(false);
    },
    [syncUser]
  );

  const signUpWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const trimmedName = name.trim().slice(0, 64);
      if (trimmedName) {
        await updateProfile(cred.user, { displayName: trimmedName });
      }
      setLocalGuest(false);
      writeGuestSession(false);
      await syncUser(cred.user, { displayName: trimmedName || undefined });
      setNeedsOnboarding(true);
      setAuthModalOpen(false);
    },
    [syncUser]
  );

  const completeOnboarding = useCallback(
    async (fullName: string, country: string, countryFlag: string) => {
      const cleanedName = fullName.trim().slice(0, 64) || 'Studio Creator';
      const cleanedCountry = country.trim().slice(0, 64) || 'India';
      const cleanedFlag = countryFlag.trim().slice(0, 16) || '🇮🇳';
      const device = detectDeviceSummary();
      const createdAt = new Date().toISOString();

      let logId = `vl_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

      const currentUser = auth.currentUser;
      if (currentUser && !currentUser.isAnonymous) {
        try {
          await updateProfile(currentUser, { displayName: cleanedName });
        } catch {
          // ignore if provider blocks displayName edit
        }
        await syncUser(currentUser, {
          displayName: cleanedName,
          country: cleanedCountry,
          countryFlag: cleanedFlag,
          incrementVisit: true,
        });
        const fsLogId = await recordVisitorLogInFirestore({
          name: cleanedName,
          country: cleanedCountry,
          countryFlag: cleanedFlag,
          device,
          action: 'visit',
        });
        if (fsLogId) logId = fsLogId;
      }

      const logEntry = {
        id: logId,
        action: 'visit' as const,
        name: cleanedName,
        country: cleanedCountry,
        countryFlag: cleanedFlag,
        device,
        createdAt,
      };
      appendLocalVisitorLog(logEntry);

      try {
        await fetch('/api/stats/activity', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(logEntry),
        });
      } catch {
        // local & Firestore logs already stored
      }

      setProfile((prev) =>
        prev
          ? {
              ...prev,
              displayName: cleanedName,
              country: cleanedCountry,
              countryFlag: cleanedFlag,
            }
          : prev
      );
      setNeedsOnboarding(false);
    },
    [syncUser]
  );

  const continueAsGuest = useCallback(async () => {
    setNeedsOnboarding(false);
    try {
      const cred = await signInAnonymously(auth);
      setLocalGuest(false);
      writeGuestSession(false);
      await syncUser(cred.user, { displayName: 'Guest', incrementVisit: true });
      setAuthModalOpen(false);
    } catch {
      // Fallback cleanly if Anonymous Auth is disabled or blocked in Firebase Console
      setLocalGuest(true);
      writeGuestSession(true);
      setAuthModalOpen(false);
    }
  }, [syncUser]);

  const signOutUser = useCallback(async () => {
    setLocalGuest(false);
    writeGuestSession(false);
    setNeedsOnboarding(false);
    if (auth.currentUser) {
      await signOut(auth);
    }
    setProfile(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (auth.currentUser) {
      await syncUser(auth.currentUser);
    }
  }, [syncUser]);

  const isGuest = Boolean(user?.isAnonymous || (!user && localGuest));
  const isAuthenticatedOrGuest = Boolean(user || localGuest);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        isGuest,
        isAuthenticatedOrGuest,
        needsOnboarding,
        authModalOpen,
        openAuthModal: () => setAuthModalOpen(true),
        closeAuthModal: () => setAuthModalOpen(false),
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        completeOnboarding,
        continueAsGuest,
        signOutUser,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useStudioAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useStudioAuth must be used inside AuthProvider');
  }
  return ctx;
}
