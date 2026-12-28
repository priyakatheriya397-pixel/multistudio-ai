import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { AlertCircle, Check, CheckCircle2, Copy, Info, X } from 'lucide-react';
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
      return 'Google sign-in popup was closed before completing. Please tap Continue with Google again.';
    case 'auth/cancelled-popup-request':
      return 'A sign-in popup is already open. Please finish or close it, then try again.';
    case 'auth/popup-blocked':
      return 'Popup blocked by your browser — switching to Google Sign-In redirect...';
    case 'auth/unauthorized-domain':
      return `Domain "${host}" is not authorized in Firebase Console yet. Add "${host}" under Authentication → Settings → Authorized domains.`;
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using a different sign-in method. Please sign in with Email/Password.';
    case 'auth/configuration-not-found':
      return 'Google Sign-In is not enabled yet in Firebase Console. Enable Google under Authentication → Sign-in method.';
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

type ToastTone = 'success' | 'error' | 'info';

interface AuthToast {
  id: number;
  message: string;
  tone: ToastTone;
  copyDomain?: string;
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
  showAuthToast: (message: string, tone?: ToastTone, copyDomain?: string) => void;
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

  const [toast, setToast] = useState<AuthToast | null>(null);
  const [copiedToastHost, setCopiedToastHost] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  // Deduplicate concurrent Firestore profile writes per UID
  const inflightSyncRef = useRef<Map<string, Promise<StudioUserProfile | null>>>(new Map());
  const interactiveSignInRef = useRef(false);

  const showAuthToast = useCallback(
    (message: string, tone: ToastTone = 'info', copyDomain?: string) => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      setCopiedToastHost(false);
      setToast({ id: Date.now(), message, tone, copyDomain });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, tone === 'error' ? 7500 : 3800);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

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

  // Handle redirect sign-in results cleanly on page load
  useEffect(() => {
    let active = true;
    void ensureAuthPersistence().then(() =>
      getRedirectResult(auth)
        .then((result) => {
          if (!active || !result?.user) return;
          setLocalGuest(false);
          writeGuestSession(false);
          setUser(result.user);
          setNeedsOnboarding(true);
          setAuthModalOpen(false);
          setAuthModalError(null);
          void syncUser(result.user);
          showAuthToast(
            `Signed in as ${result.user.displayName || result.user.email || 'Google user'}`,
            'success'
          );
        })
        .catch((err) => {
          if (!active) return;
          const code =
            typeof err === 'object' && err && 'code' in err
              ? String((err as { code?: unknown }).code)
              : '';
          if (code === 'auth/unauthorized-domain') {
            showAuthToast(formatFirebaseAuthError(err), 'error', window.location.hostname);
          } else if (code) {
            showAuthToast(formatFirebaseAuthError(err), 'error');
          }
        })
    );
    return () => {
      active = false;
    };
  }, [syncUser, showAuthToast]);

  // Persistent auth state subscription (no flicker on refresh)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        if (!nextUser.isAnonymous) {
          setLocalGuest(false);
          writeGuestSession(false);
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
      setNeedsOnboarding(true);
      setAuthModalOpen(false);
      setAuthModalError(null);
      void syncUser(cred.user);
      showAuthToast(
        `Welcome, ${cred.user.displayName || cred.user.email || 'Creator'}!`,
        'success'
      );
    } catch (err) {
      const code =
        typeof err === 'object' && err && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      const host = typeof window !== 'undefined' ? window.location.hostname : '';

      // Automatic seamless redirect fallback when mobile/browser popup blockers block signInWithPopup
      if (code === 'auth/popup-blocked') {
        showAuthToast('Popup blocked — redirecting to Google Sign-In...', 'info');
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          interactiveSignInRef.current = false;
          const msg = formatFirebaseAuthError(redirectErr);
          showAuthToast(msg, 'error');
          throw redirectErr;
        }
      }

      interactiveSignInRef.current = false;
      const friendly = formatFirebaseAuthError(err);
      showAuthToast(
        friendly,
        'error',
        code === 'auth/unauthorized-domain' ? host : undefined
      );
      throw err;
    } finally {
      window.setTimeout(() => {
        interactiveSignInRef.current = false;
      }, 600);
    }
  }, [syncUser, showAuthToast]);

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
        showAuthToast('Signed in successfully!', 'success');
      } catch (err) {
        interactiveSignInRef.current = false;
        showAuthToast(formatFirebaseAuthError(err), 'error');
        throw err;
      } finally {
        window.setTimeout(() => {
          interactiveSignInRef.current = false;
        }, 600);
      }
    },
    [syncUser, showAuthToast]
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
        showAuthToast('Account created! Welcome to MULTI STUDIO.', 'success');
      } catch (err) {
        interactiveSignInRef.current = false;
        showAuthToast(formatFirebaseAuthError(err), 'error');
        throw err;
      } finally {
        window.setTimeout(() => {
          interactiveSignInRef.current = false;
        }, 600);
      }
    },
    [syncUser, showAuthToast]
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
      showAuthToast('Entered as Guest session.', 'info');
    } catch {
      setLocalGuest(true);
      writeGuestSession(true);
      setAuthModalOpen(false);
      setAuthModalError(null);
      showAuthToast('Entered as Guest session.', 'info');
    }
  }, [syncUser, showAuthToast]);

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
    showAuthToast('Signed out cleanly.', 'info');
  }, [showAuthToast]);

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
        showAuthToast,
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

      {/* Global Toast Notification for Firebase Auth & Studio Events */}
      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[11000] w-[calc(100vw-24px)] max-w-md animate-ms-modal-in"
        >
          <div
            className={`rounded-2xl backdrop-blur-xl border px-4 py-3 shadow-2xl flex items-start gap-3 ${
              toast.tone === 'success'
                ? 'bg-[#091512]/95 border-emerald-400/45 text-emerald-50'
                : toast.tone === 'error'
                ? 'bg-[#1a0b11]/95 border-rose-400/50 text-rose-50'
                : 'bg-[#0c1020]/95 border-indigo-400/45 text-indigo-50'
            }`}
          >
            {toast.tone === 'success' ? (
              <CheckCircle2 size={18} className="text-emerald-400 shrink-0 mt-0.5" />
            ) : toast.tone === 'error' ? (
              <AlertCircle size={18} className="text-rose-400 shrink-0 mt-0.5" />
            ) : (
              <Info size={18} className="text-cyan-400 shrink-0 mt-0.5" />
            )}
            <div className="flex-1 min-w-0 space-y-2">
              <p className="text-[13px] font-medium leading-snug">{toast.message}</p>
              {toast.copyDomain && (
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard
                      .writeText(toast.copyDomain!)
                      .then(() => {
                        setCopiedToastHost(true);
                        window.setTimeout(() => setCopiedToastHost(false), 1800);
                      })
                      .catch(() => {});
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/12 hover:bg-white/22 text-white text-[11.5px] font-semibold cursor-pointer"
                >
                  {copiedToastHost ? <Check size={12} className="text-emerald-300" /> : <Copy size={12} />}
                  <span>{copiedToastHost ? 'Copied!' : `Copy ${toast.copyDomain}`}</span>
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="p-1 rounded-lg text-white/60 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}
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
