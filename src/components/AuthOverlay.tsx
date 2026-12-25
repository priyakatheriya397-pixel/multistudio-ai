import React, { useState } from 'react';
import { signInAnonymously, signInWithPopup, User } from 'firebase/auth';
import { Loader2, User as UserIcon } from 'lucide-react';
import { auth, googleProvider } from '../firebase/config';

interface AuthOverlayProps {
  onAuthenticated: (user: User | null, mode: 'google' | 'guest') => void;
}

function GoogleGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export function AuthOverlay({ onAuthenticated }: AuthOverlayProps) {
  const [busy, setBusy] = useState<'google' | 'guest' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleGoogle = async () => {
    setError(null);
    setBusy('google');
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      onAuthenticated(cred.user, 'google');
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError('Sign-in was canceled. Try again or continue as Guest.');
      } else if (code === 'auth/popup-blocked') {
        setError('Popup was blocked by the browser. Allow popups or play as Guest.');
      } else if (code === 'auth/unauthorized-domain') {
        setError('This domain is not yet authorized in Firebase Auth. Play as Guest to jump in.');
      } else {
        setError('Unable to sign in with Google right now. You can continue as Guest.');
      }
    } finally {
      setBusy(null);
    }
  };

  const handleGuest = async () => {
    setError(null);
    setBusy('guest');
    try {
      const cred = await signInAnonymously(auth);
      onAuthenticated(cred.user, 'guest');
    } catch {
      // Anonymous provider may not be enabled in Firebase Console yet; fall back cleanly to local guest session
      onAuthenticated(null, 'guest');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/58 p-4 pointer-events-auto">
      <div className="animate-modal-in w-full max-w-[340px] rounded-2xl bg-[#161015]/96 border border-[#e6b960]/70 p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
        <div className="text-[10px] tracking-[0.24em] text-[#e2b660] font-semibold">
          IRON BELL
        </div>
        <h2
          className="mt-1 text-2xl font-extrabold tracking-[0.1em] text-[#fff7e8]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          SIGN IN
        </h2>
        <p className="mt-1.5 text-xs text-[#cbbda4] leading-relaxed">
          Save your coins and fighters with Google, or jump straight into the ring as a guest.
        </p>

        {error && (
          <div className="mt-3 px-3 py-2 rounded-lg bg-[#2f1618] border border-[#e05a4f]/60 text-[11px] text-[#ffd4ce]">
            {error}
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            disabled={busy !== null}
            onClick={handleGoogle}
            className="w-full py-2.5 px-4 rounded-lg bg-[#fff8ee] hover:bg-white active:scale-[0.98] disabled:opacity-65 text-[#1f1916] font-bold text-xs tracking-wide shadow-md flex items-center justify-center gap-2.5 cursor-pointer transition-all"
          >
            {busy === 'google' ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#6d4c1c]" />
            ) : (
              <GoogleGlyph />
            )}
            <span>Continue with Google</span>
          </button>

          <button
            type="button"
            disabled={busy !== null}
            onClick={handleGuest}
            className="w-full py-2.5 px-4 rounded-lg bg-[#241b17] hover:bg-[#31241e] active:scale-[0.98] disabled:opacity-65 border border-[#e2b660]/55 text-[#f6ead3] font-bold text-xs tracking-[0.08em] flex items-center justify-center gap-2 cursor-pointer transition-all"
          >
            {busy === 'guest' ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#f4c663]" />
            ) : (
              <UserIcon className="w-4 h-4 text-[#f4c663]" />
            )}
            <span>Play as Guest</span>
          </button>
        </div>
      </div>
    </div>
  );
}
