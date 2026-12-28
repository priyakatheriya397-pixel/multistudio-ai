import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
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
import { auth, ensureAuthPersistence, googleProvider } from '../../firebase/config';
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

export function formatFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err && 'code' in err ? String((err as { code?: unknown }).code) : '';
  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before finishing. Please try again.';
    case 'auth/cancelled-popup-request':
      return 'Another sign-in popup is already open. Please finish or close it, then try again.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Please allow popups for this site and tap Continue with Google again.';
    case 'auth/unauthorized-domain':
      return `Domain "${host}" is not authorized yet in Firebase Console. Go to Authentication → Settings → Authorized domains and add "${host}".`;
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using a different sign-in method. Please sign in with Email/Password instead.';
    case 'auth/configuration-not-found':
      return 'Google Sign-In provider is not configured in Firebase Console yet. Enable Google under Authentication → Sign-in method.';
    case 'auth/invalid-api-key':
      return 'Firebase API key is invalid or restricted. Check your Firebase project settings.';
    case 'auth/network-request-failed':
      return 'Network error during Google sign-in. Check your internet connection and try again.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled yet in Firebase Console. Enable it under Authentication → Sign-in method.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a minute and try again.';
    default:
      return err instanceof Error && err.message
        ? err.message
        : 'Unable to sign in right now. Please try again.';
  }
}

interface AuthContextValue {
  user: User | null;
  profile: StudioUserProfile | null;
  authReady: boolean;
  isGuest: boolean;
  isAuthenticatedOrGuest: boolean;
  needsOnboarding: boolean;
  authModalOpen: boolean;
  authModalError: string | null;
  openAuthModal: (initialError?: string) => void;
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
  const [authModalError, setAuthModalError] = useState<string | null>(null);

  // Deduplicate concurrent Firestore profile writes per UID (prevents onAuthStateChanged vs signInWithPopup race)
  const inflightSyncRef = useRef<Map<string, Promise<StudioUserProfile | null>>>(new Map());
  const interactiveSignInRef = useRef(false);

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
      const hasCustomOptions = Boolean(
        options?.displayName || options?.country || options?.countryFlag || options?.incrementVisit
      );
      const existingInflight = inflightSyncRef.current.get(u.uid);
      if (existingInflight && !hasCustomOptions) {
        return existingInflight;
      }

      const task = (async () => {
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
        } finally {
          inflightSyncRef.current.delete(u.uid);
        }
      })();

      if (!hasCustomOptions) {
        inflightSyncRef.current.set(u.uid, task);
      }
      return task;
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
          // If this state change came from an interactive sign-in button, keep onboarding active immediately
          if (interactiveSignInRef.current) {
            setNeedsOnboarding(true);
          }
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
    interactiveSignInRef.current = true;
    try {
      await ensureAuthPersistence();
      const cred = await signInWithPopup(auth, googleProvider);
      setLocalGuest(false);
      writeGuestSession(false);
      setUser(cred.user);
      // Set onboarding BEFORE awaiting Firestore sync so AuthLoginPage never unmounts prematurely
      setNeedsOnboarding(true);
      setAuthModalOpen(false);
      setAuthModalError(null);
      void syncUser(cred.user);
    } catch (err) {
      interactiveSignInRef.current = false;
      throw err;
    } finally {
      window.setTimeout(() => {
        interactiveSignInRef.current = false;
      }, 600);
    }
  }, [syncUser]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      interactiveSignInRef.current = true;
      try {
        await ensureAuthPersistence();
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        setLocalGuest(false);
        writeGuestSession(false);
        setUser(cred.user);
        setNeedsOnboarding(true);
        setAuthModalOpen(false);
        setAuthModalError(null);
        void syncUser(cred.user);
      } catch (err) {
        interactiveSignInRef.current = false;
        throw err;
      } finally {
        window.setTimeout(() => {
          interactiveSignInRef.current = false;
        }, 600);
      }
    },
    [syncUser]
  );

  const signUpWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      interactiveSignInRef.current = true;
      try {
        await ensureAuthPersistence();
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        const trimmedName = name.trim().slice(0, 64);
        if (trimmedName) {
          await updateProfile(cred.user, { displayName: trimmedName }).catch(() => {});
        }
        setLocalGuest(false);
        writeGuestSession(false);
        setUser(cred.user);
        setNeedsOnboarding(true);
        setAuthModalOpen(false);
        setAuthModalError(null);
        void syncUser(cred.user, { displayName: trimmedName || undefined });
      } catch (err) {
        interactiveSignInRef.current = false;
        throw err;
      } finally {
        window.setTimeout(() => {
          interactiveSignInRef.current = false;
        }, 600);
      }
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
          : {
              userId: currentUser?.uid || 'local',
              displayName: cleanedName,
              email: currentUser?.email || undefined,
              photoURL: currentUser?.photoURL || undefined,
              country: cleanedCountry,
              countryFlag: cleanedFlag,
              provider: currentUser?.providerData?.some((p) => p.providerId === 'google.com')
                ? 'google'
                : 'email',
              likedStudio: false,
              visitsCount: 1,
            }
      );
      setNeedsOnboarding(false);
    },
    [syncUser]
  );

  const continueAsGuest = useCallback(async () => {
    setNeedsOnboarding(false);
    try {
      await ensureAuthPersistence();
      const cred = await signInAnonymously(auth);
      setLocalGuest(false);
      writeGuestSession(false);
      setUser(cred.user);
      void syncUser(cred.user, { displayName: 'Guest', incrementVisit: true });
      setAuthModalOpen(false);
      setAuthModalError(null);
    } catch {
      // Fallback cleanly if Anonymous Auth is disabled or blocked in Firebase Console
      setLocalGuest(true);
      writeGuestSession(true);
      setAuthModalOpen(false);
      setAuthModalError(null);
    }
  }, [syncUser]);

  const signOutUser = useCallback(async () => {
    interactiveSignInRef.current = false;
    setLocalGuest(false);
    writeGuestSession(false);
    setNeedsOnboarding(false);
    setAuthModalError(null);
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

  const openAuthModal = useCallback((initialError?: string) => {
    setAuthModalError(initialError || null);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    setAuthModalError(null);
  }, []);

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
        authModalError,
        openAuthModal,
        closeAuthModal,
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
