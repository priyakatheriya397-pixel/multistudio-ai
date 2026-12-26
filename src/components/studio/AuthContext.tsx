import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { auth, googleProvider } from '../../firebase/config';
import { StudioUserProfile, upsertStudioUserProfile } from '../../firebase/studioSync';

interface AuthContextValue {
  user: User | null;
  profile: StudioUserProfile | null;
  authReady: boolean;
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>;
  signOutUser: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<StudioUserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const syncUser = useCallback(async (u: User, options?: { displayName?: string; incrementVisit?: boolean }) => {
    try {
      const saved = await upsertStudioUserProfile(u, options);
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
        void syncUser(nextUser);
      } else {
        setProfile(null);
      }
    });
    return unsubscribe;
  }, [syncUser]);

  const signInWithGoogle = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    await syncUser(cred.user, { incrementVisit: true });
    setAuthModalOpen(false);
  }, [syncUser]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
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
      await syncUser(cred.user, { displayName: trimmedName || undefined, incrementVisit: true });
      setAuthModalOpen(false);
    },
    [syncUser]
  );

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (auth.currentUser) {
      await syncUser(auth.currentUser);
    }
  }, [syncUser]);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        authModalOpen,
        openAuthModal: () => setAuthModalOpen(true),
        closeAuthModal: () => setAuthModalOpen(false),
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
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
