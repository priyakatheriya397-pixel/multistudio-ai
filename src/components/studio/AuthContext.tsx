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
import { StudioUserProfile, upsertStudioUserProfile } from '../../firebase/studioSync';

const GUEST_SESSION_KEY = 'multi_studio_guest_session_v1';

interface AuthContextValue {
  user: User | null;
  profile: StudioUserProfile | null;
  authReady: boolean;
  isGuest: boolean;
  isAuthenticatedOrGuest: boolean;
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>;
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

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<StudioUserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [localGuest, setLocalGuest] = useState<boolean>(() => readGuestSession());
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const syncUser = useCallback(async (u: User, options?: { displayName?: string; incrementVisit?: boolean }) => {
    try {
      const saved = await upsertStudioUserProfile(u, {
        ...options,
        displayName: options?.displayName || (u.isAnonymous ? 'Guest' : undefined),
      });
      if (saved) setProfile(saved);
    } catch (err) {
      console.warn('Could not sync user profile to Firestore:', err);
    }
  }, []);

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
      }
    });
    return unsubscribe;
  }, [syncUser]);

  const signInWithGoogle = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    setLocalGuest(false);
    writeGuestSession(false);
    await syncUser(cred.user, { incrementVisit: true });
    setAuthModalOpen(false);
  }, [syncUser]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      setLocalGuest(false);
      writeGuestSession(false);
      await syncUser(cred.user, { incrementVisit: true });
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
      await syncUser(cred.user, { displayName: trimmedName || undefined, incrementVisit: true });
      setAuthModalOpen(false);
    },
    [syncUser]
  );

  const continueAsGuest = useCallback(async () => {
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
        authModalOpen,
        openAuthModal: () => setAuthModalOpen(true),
        closeAuthModal: () => setAuthModalOpen(false),
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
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
