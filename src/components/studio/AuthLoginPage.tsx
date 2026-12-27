import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  Globe,
  Loader2,
  Lock,
  Mail,
  Search,
  User as UserIcon,
} from 'lucide-react';
import { COUNTRY_OPTIONS, CountryOption } from '../../studio/countries';
import { useStudioAuth } from './AuthContext';
import { BrandEmblem } from './BrandEmblem';

interface AuthLoginPageProps {
  onAuthenticated: () => void;
  startAtOnboarding?: boolean;
}

function formatLoginError(err: unknown): string {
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
      return `Add "${host}" to Authorized Domains in Firebase Console (Authentication → Settings → Authorized domains).`;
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
      return 'This sign-in method is not enabled yet in Firebase Console.';
    default:
      return err instanceof Error ? err.message : 'Unable to sign in right now. Please try again.';
  }
}

export const AuthLoginPage: React.FC<AuthLoginPageProps> = ({
  onAuthenticated,
  startAtOnboarding = false,
}) => {
  const {
    user,
    profile,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    completeOnboarding,
    continueAsGuest,
  } = useStudioAuth();
  const [step, setStep] = useState<'auth' | 'onboarding'>(
    startAtOnboarding ? 'onboarding' : 'auth'
  );
  const [tab, setTab] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Onboarding fields (Step 2)
  const [fullName, setFullName] = useState('');
  const [selectedCountry, setSelectedCountry] = useState<CountryOption>(COUNTRY_OPTIONS[0]);
  const [countryDropdownOpen, setCountryDropdownOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const [busy, setBusy] = useState<'google' | 'email' | 'guest' | 'onboarding' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (startAtOnboarding) {
      setStep('onboarding');
    }
  }, [startAtOnboarding]);

  useEffect(() => {
    if (step !== 'onboarding') return;
    setFullName((cur) => cur || user?.displayName || profile?.displayName || name || '');
    if (profile?.country) {
      const matched = COUNTRY_OPTIONS.find(
        (c) => c.name.toLowerCase() === profile.country?.toLowerCase()
      );
      if (matched) setSelectedCountry(matched);
    }
  }, [step, user?.displayName, profile?.displayName, profile?.country, name]);

  useEffect(() => {
    if (!countryDropdownOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setCountryDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [countryDropdownOpen]);

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return COUNTRY_OPTIONS;
    return COUNTRY_OPTIONS.filter(
      (c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)
    );
  }, [countrySearch]);

  const finishTransition = () => {
    setExiting(true);
    window.setTimeout(() => {
      onAuthenticated();
    }, 380);
  };

  const handleGoogle = async () => {
    setError(null);
    setBusy('google');
    try {
      await signInWithGoogle();
      setBusy(null);
      setStep('onboarding');
    } catch (err) {
      setError(formatLoginError(err));
      setBusy(null);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Please enter your email address and password.');
      return;
    }
    if (tab === 'signup' && password.length < 6) {
      setError('Password should be at least 6 characters.');
      return;
    }
    setBusy('email');
    try {
      if (tab === 'signup') {
        await signUpWithEmail(name, trimmedEmail, password);
      } else {
        await signInWithEmail(trimmedEmail, password);
      }
      setPassword('');
      setBusy(null);
      setStep('onboarding');
    } catch (err) {
      setError(formatLoginError(err));
      setBusy(null);
    }
  };

  const handleOnboardingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = fullName.trim();
    if (!trimmed) {
      setError('Please enter your full name to continue.');
      return;
    }
    setBusy('onboarding');
    try {
      await completeOnboarding(trimmed, selectedCountry.name, selectedCountry.flag);
      finishTransition();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your profile. Please try again.');
      setBusy(null);
    }
  };

  const handleGuest = async () => {
    setError(null);
    setBusy('guest');
    try {
      await continueAsGuest();
      finishTransition();
    } catch {
      setError('Unable to continue as guest right now. Please try again.');
      setBusy(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sign in to MULTI STUDIO"
      className={`fixed inset-0 z-[10000] flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-[#05080f] text-slate-100 transition-all duration-400 ease-out ${
        exiting ? 'opacity-0 scale-[0.985] pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Subtle Architectural Grid & Ambient Emerald-Gold Aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 studio-grid-bg opacity-65"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_22%_18%,rgba(16,185,129,0.16),transparent_42%),radial-gradient(circle_at_78%_82%,rgba(234,179,8,0.13),transparent_44%),radial-gradient(circle_at_50%_48%,rgba(15,23,42,0.2),#05080f_78%)]"
      />

      <div className="relative z-10 w-full max-w-[440px] my-auto">
        {/* Brand Wordmark Header */}
        <div className="flex flex-col items-center text-center mb-7">
          <div className="flex items-center gap-2.5 mb-3">
            <BrandEmblem
              size={38}
              className="drop-shadow-[0_0_16px_rgba(16,185,129,0.45)]"
            />
            <span className="font-display text-[22px] font-bold tracking-[0.06em] text-white whitespace-nowrap">
              MULTI STUDIO
            </span>
            <span
              aria-hidden="true"
              className="animate-ms-dance-m font-display text-[22px] font-black leading-none bg-gradient-to-tr from-emerald-300 via-teal-200 to-amber-300 bg-clip-text text-transparent select-none"
            >
              M
            </span>
          </div>
          <p className="text-[13px] font-medium tracking-[0.04em] text-slate-400">
            AI Website Studio · Create &amp; Explore
          </p>
        </div>

        {/* Luxury Glass Auth Card */}
        <div className="ms-liquid-glass ms-laser-border rounded-3xl p-6 sm:p-8">
          {step === 'onboarding' ? (
            <form onSubmit={(e) => void handleOnboardingSubmit(e)} className="space-y-4" noValidate>
              <div className="mb-2">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/12 border border-emerald-400/25 text-[11px] font-semibold uppercase tracking-wider text-emerald-300 mb-3">
                  <Globe size={12} />
                  <span>One Quick Step</span>
                </div>
                <h1 className="font-display text-[23px] sm:text-[25px] font-bold tracking-[-0.025em] text-white leading-tight">
                  Complete your profile
                </h1>
                <p className="text-[13.5px] text-slate-400 mt-1 leading-relaxed">
                  Confirm your name and country before entering the studio.
                </p>
              </div>

              <div>
                <label
                  htmlFor="ms-onboard-name"
                  className="block text-[12.5px] font-semibold text-slate-300 mb-1.5"
                >
                  Full Name
                </label>
                <div className="relative">
                  <UserIcon
                    size={16}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="ms-onboard-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="Enter your full name"
                    maxLength={64}
                    autoComplete="name"
                    className="w-full min-h-[48px] rounded-xl bg-[#060a14]/90 border border-white/12 focus:border-emerald-400/70 pl-10 pr-3.5 py-2.5 text-[14.5px] text-white placeholder:text-slate-500 outline-none transition-colors"
                  />
                </div>
              </div>

              <div ref={dropdownRef} className="relative">
                <label className="block text-[12.5px] font-semibold text-slate-300 mb-1.5">
                  Country
                </label>
                <button
                  type="button"
                  onClick={() => setCountryDropdownOpen((open) => !open)}
                  aria-haspopup="listbox"
                  aria-expanded={countryDropdownOpen}
                  className="w-full min-h-[48px] rounded-xl bg-[#060a14]/90 border border-white/12 hover:border-white/25 focus:border-emerald-400/70 px-3.5 py-2.5 text-[14.5px] text-white flex items-center justify-between gap-2 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 min-w-0 truncate">
                    <span className="text-[19px] leading-none shrink-0" aria-hidden="true">
                      {selectedCountry.flag}
                    </span>
                    <span className="truncate font-medium">{selectedCountry.name}</span>
                  </span>
                  <ChevronDown
                    size={17}
                    className={`text-slate-400 shrink-0 transition-transform ${
                      countryDropdownOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {countryDropdownOpen && (
                  <div className="mt-2 rounded-2xl bg-[#080e1c] border border-white/15 shadow-2xl overflow-hidden z-30">
                    <div className="p-2 border-b border-white/10">
                      <div className="relative">
                        <Search
                          size={15}
                          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                          type="text"
                          value={countrySearch}
                          onChange={(e) => setCountrySearch(e.target.value)}
                          placeholder="Search country..."
                          autoFocus
                          className="w-full rounded-lg bg-[#05080f] border border-white/12 focus:border-emerald-400/60 pl-9 pr-3 py-2 text-[13px] text-white placeholder:text-slate-500 outline-none"
                        />
                      </div>
                    </div>
                    <ul
                      role="listbox"
                      aria-label="Select country"
                      className="max-h-52 overflow-y-auto studio-scroll py-1"
                    >
                      {filteredCountries.length === 0 ? (
                        <li className="px-3.5 py-3 text-[13px] text-slate-400 text-center">
                          No country matches &ldquo;{countrySearch}&rdquo;
                        </li>
                      ) : (
                        filteredCountries.map((country) => {
                          const isSelected = country.code === selectedCountry.code;
                          return (
                            <li key={country.code}>
                              <button
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                onClick={() => {
                                  setSelectedCountry(country);
                                  setCountryDropdownOpen(false);
                                  setCountrySearch('');
                                }}
                                className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left text-[13.5px] transition-colors cursor-pointer ${
                                  isSelected
                                    ? 'bg-emerald-500/18 text-emerald-200 font-semibold'
                                    : 'text-slate-200 hover:bg-white/[0.06]'
                                }`}
                              >
                                <span className="flex items-center gap-2.5 truncate">
                                  <span className="text-[18px] leading-none shrink-0" aria-hidden="true">
                                    {country.flag}
                                  </span>
                                  <span className="truncate">{country.name}</span>
                                </span>
                                {isSelected && (
                                  <Check size={15} className="text-emerald-300 shrink-0" />
                                )}
                              </button>
                            </li>
                          );
                        })
                      )}
                    </ul>
                  </div>
                )}
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-rose-400/35 bg-rose-500/12 px-3.5 py-2.5 text-[12.5px] text-rose-200 leading-snug"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={busy !== null}
                className="ms-diamond-shimmer w-full min-h-[48px] mt-1 py-3 px-5 rounded-xl bg-[linear-gradient(135deg,#10b981,#eab308)] hover:brightness-110 text-[#04110b] font-display font-bold text-[15px] flex items-center justify-center gap-2 shadow-[0_12px_32px_rgba(16,185,129,0.28)] transition-all duration-150 cursor-pointer disabled:opacity-60"
              >
                {busy === 'onboarding' ? <Loader2 size={17} className="animate-spin" /> : null}
                <span>Continue to Studio</span>
                {busy !== 'onboarding' && <ArrowRight size={16} strokeWidth={2.5} />}
              </button>
            </form>
          ) : (
            <>
              <div className="mb-6">
                <h1 className="font-display text-[24px] sm:text-[26px] font-bold tracking-[-0.025em] text-white leading-tight">
                  {tab === 'signin' ? 'Welcome back' : 'Create your account'}
                </h1>
                <p className="text-[13.5px] text-slate-400 mt-1 leading-relaxed">
                  {tab === 'signin'
                    ? 'Sign in to access your workspace, saved profile, and live preview.'
                    : 'Start crafting responsive websites in seconds.'}
                </p>
              </div>

          {/* Primary Google Sign-In */}
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void handleGoogle()}
            className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-white hover:bg-slate-100 text-[#090d16] text-[14.5px] font-semibold flex items-center justify-center gap-3 shadow-[0_10px_28px_rgba(255,255,255,0.1)] transition-all duration-150 hover:-translate-y-0.5 cursor-pointer disabled:opacity-60 disabled:translate-y-0"
          >
            {busy === 'google' ? (
              <Loader2 size={18} className="animate-spin text-emerald-700" />
            ) : (
              <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] shrink-0" aria-hidden="true">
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

          {/* Hairline Divider */}
          <div className="relative my-5 flex items-center">
            <div className="flex-1 border-t border-white/10" />
            <span className="px-3 text-[12px] text-slate-400">or with email</span>
            <div className="flex-1 border-t border-white/10" />
          </div>

          {/* Segmented Mode Control */}
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/[0.07] mb-4 text-[13px] font-semibold"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'signin'}
              onClick={() => {
                setTab('signin');
                setError(null);
              }}
              className={`min-h-[38px] rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'signin'
                  ? 'bg-white/12 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'signup'}
              onClick={() => {
                setTab('signup');
                setError(null);
              }}
              className={`min-h-[38px] rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'signup'
                  ? 'bg-white/12 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Sign Up
            </button>
          </div>

          {/* Email & Password Form */}
          <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-3" noValidate>
            {tab === 'signup' && (
              <div className="relative">
                <UserIcon
                  size={16}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
                  maxLength={64}
                  autoComplete="name"
                  className="w-full min-h-[46px] rounded-xl bg-[#060a14]/90 border border-white/12 focus:border-emerald-400/70 pl-10 pr-3.5 py-2.5 text-[14px] text-white placeholder:text-slate-500 outline-none transition-colors"
                />
              </div>
            )}

            <div className="relative">
              <Mail
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Email address"
                maxLength={128}
                autoComplete="email"
                className="w-full min-h-[46px] rounded-xl bg-[#060a14]/90 border border-white/12 focus:border-emerald-400/70 pl-10 pr-3.5 py-2.5 text-[14px] text-white placeholder:text-slate-500 outline-none transition-colors"
              />
            </div>

            <div className="relative">
              <Lock
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                placeholder={tab === 'signup' ? 'Password (min 6 characters)' : 'Password'}
                minLength={6}
                autoComplete={tab === 'signup' ? 'new-password' : 'current-password'}
                className="w-full min-h-[46px] rounded-xl bg-[#060a14]/90 border border-white/12 focus:border-emerald-400/70 pl-10 pr-11 py-2.5 text-[14px] text-white placeholder:text-slate-500 outline-none transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-rose-400/35 bg-rose-500/12 px-3.5 py-2.5 text-[12.5px] text-rose-200 leading-snug"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy !== null}
              className="ms-diamond-shimmer w-full min-h-[48px] mt-1 py-3 px-5 rounded-xl bg-[linear-gradient(135deg,#10b981,#eab308)] hover:brightness-110 text-[#04110b] font-display font-bold text-[15px] flex items-center justify-center gap-2 shadow-[0_12px_32px_rgba(16,185,129,0.28)] transition-all duration-150 cursor-pointer disabled:opacity-60"
            >
              {busy === 'email' ? (
                <Loader2 size={17} className="animate-spin" />
              ) : null}
              <span>{tab === 'signup' ? 'Create Account' : 'Sign In'}</span>
              {busy !== 'email' && <ArrowRight size={16} strokeWidth={2.5} />}
            </button>
          </form>

          {/* Subtle Guest Option */}
          <div className="mt-5 pt-4 border-t border-white/[0.08] flex flex-col items-center">
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void handleGuest()}
              className="w-full min-h-[42px] px-4 py-2 rounded-xl text-[13.5px] font-medium text-slate-300 hover:text-white hover:bg-white/[0.06] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {busy === 'guest' && <Loader2 size={15} className="animate-spin text-amber-300" />}
              <span>Continue as Guest</span>
            </button>
          </div>
            </>
          )}
        </div>

        <p className="mt-5 text-center text-[12px] text-slate-500">
          MULTI STUDIO · Developed by Prateek
        </p>
      </div>
    </div>
  );
};
