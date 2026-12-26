import React, { useEffect, useState } from 'react';
import { Loader2, Mail, X } from 'lucide-react';
import { useStudioAuth } from './AuthContext';

function formatAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err && 'code' in err ? String((err as { code?: unknown }).code) : '';
  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Sign-in popup was closed before completing. Please try again.';
    case 'auth/popup-blocked':
      return 'Popup was blocked by your browser. Please allow popups and try again.';
    case 'auth/unauthorized-domain':
      return `Please add "${host}" to Authorized Domains in Firebase Console (Authentication → Settings → Authorized domains).`;
    case 'auth/network-request-failed':
      return 'Network error during sign-in. Check your connection and try again.';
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
    default:
      return err instanceof Error ? err.message : 'Unable to sign in right now. Please try again.';
  }
}

export const AuthModal: React.FC = () => {
  const { authModalOpen, closeAuthModal, signInWithGoogle, signInWithEmail, signUpWithEmail } =
    useStudioAuth();
  const [tab, setTab] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState<'google' | 'email' | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authModalOpen) {
      setError(null);
      setBusy(null);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAuthModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [authModalOpen, closeAuthModal]);

  if (!authModalOpen) return null;

  const handleGoogle = async () => {
    setError(null);
    setBusy('google');
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(null);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setBusy('email');
    try {
      if (tab === 'signup') {
        await signUpWithEmail(name, email, password);
      } else {
        await signInWithEmail(email, password);
      }
      setPassword('');
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Sign in to MULTI STUDIO"
      onClick={closeAuthModal}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#0d1322] border border-slate-200 dark:border-cyan-400/20 shadow-[0_24px_70px_rgba(0,0,0,0.45)] p-6 text-slate-900 dark:text-slate-100"
      >
        <div className="flex items-start justify-between gap-3 mb-5">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight">Sign In</h2>
            <p className="text-[12.5px] text-slate-500 dark:text-slate-400 mt-0.5">
              Save your MULTI STUDIO profile, views &amp; likes
            </p>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Close sign in dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Continue with Google */}
        <button
          type="button"
          disabled={busy !== null}
          onClick={() => void handleGoogle()}
          className="w-full py-2.5 px-4 rounded-xl border border-slate-300 dark:border-slate-600/80 bg-white dark:bg-slate-900/80 hover:bg-slate-50 dark:hover:bg-slate-800/90 text-[13.5px] font-semibold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60"
        >
          {busy === 'google' ? (
            <Loader2 size={16} className="animate-spin text-cyan-600" />
          ) : (
            <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14A11.995 11.995 0 0 0 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24A7.18 7.18 0 0 1 4.9 12c0-.78.14-1.54.38-2.24V6.62H1.29A11.995 11.995 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.69 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
          )}
          <span>Continue with Google</span>
        </button>

        <div className="relative my-4 flex items-center">
          <div className="flex-1 border-t border-slate-200 dark:border-slate-700/80" />
          <span className="px-3 text-[11px] font-medium uppercase tracking-wider text-slate-400">
            or email
          </span>
          <div className="flex-1 border-t border-slate-200 dark:border-slate-700/80" />
        </div>

        {/* Sign In / Create Account Tabs */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/70 mb-3.5 text-[12.5px] font-semibold">
          <button
            type="button"
            onClick={() => {
              setTab('signin');
              setError(null);
            }}
            className={`py-1.5 rounded-lg transition-colors cursor-pointer ${
              tab === 'signin'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('signup');
              setError(null);
            }}
            className={`py-1.5 rounded-lg transition-colors cursor-pointer ${
              tab === 'signup'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-3">
          {tab === 'signup' && (
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Display name"
              maxLength={64}
              autoComplete="name"
              className="w-full rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 focus:border-cyan-500 px-3.5 py-2.5 text-[13.5px] outline-none"
            />
          )}
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address"
            maxLength={128}
            autoComplete="email"
            className="w-full rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 focus:border-cyan-500 px-3.5 py-2.5 text-[13.5px] outline-none"
          />
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (min 6 characters)"
            minLength={6}
            autoComplete={tab === 'signup' ? 'new-password' : 'current-password'}
            className="w-full rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 focus:border-cyan-500 px-3.5 py-2.5 text-[13.5px] outline-none"
          />

          {error && (
            <p className="rounded-xl border border-rose-300/60 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/12 px-3 py-2 text-[12px] text-rose-700 dark:text-rose-200 leading-snug">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy !== null}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 hover:brightness-105 text-[#060911] font-bold text-[13.5px] flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
          >
            {busy === 'email' ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Mail size={15} />
            )}
            <span>{tab === 'signup' ? 'Create Account' : 'Sign In with Email'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
