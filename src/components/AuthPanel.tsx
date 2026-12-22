import { useState, type FormEvent } from 'react';
import {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { getFriendlyFirebaseError } from '../utils/errorMessages';
import type { AuthTab } from '../types';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';

interface AuthPanelProps {
  onSuccess?: () => void;
}

export function AuthPanel({ onSuccess }: AuthPanelProps) {
  const [tab, setTab] = useState<AuthTab>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const resetMessages = () => {
    setError(null);
    setNotice(null);
  };

  const switchTab = (next: AuthTab) => {
    setTab(next);
    resetMessages();
  };

  const handleGoogleSignIn = async () => {
    resetMessages();
    setGoogleBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onSuccess?.();
    } catch (err) {
      setError(getFriendlyFirebaseError(err));
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    resetMessages();

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('ইমেইল ঠিকানা লিখুন।');
      return;
    }

    setBusy(true);
    try {
      if (tab === 'login') {
        if (!password) {
          setError('পাসওয়ার্ড লিখুন।');
          return;
        }
        await signInWithEmailAndPassword(auth, cleanEmail, password);
        onSuccess?.();
      } else if (tab === 'signup') {
        if (password.length < 6) {
          setError('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
          return;
        }
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        const trimmedName = name.trim();
        if (trimmedName) {
          await updateProfile(cred.user, { displayName: trimmedName.slice(0, 60) });
        }
        onSuccess?.();
      } else {
        await sendPasswordResetEmail(auth, cleanEmail);
        setNotice('পাসওয়ার্ড রিসেট করার লিংক আপনার ইমেইলে পাঠানো হয়েছে।');
      }
    } catch (err) {
      setError(getFriendlyFirebaseError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      aria-label="লগইন ও রেজিস্ট্রেশন"
      className="bg-surface border border-line rounded-2xl p-6"
    >
      <div className="mb-5">
        <h2 className="font-serif text-2xl font-semibold tracking-tight text-ink">
          {tab === 'login'
            ? 'অ্যাকাউন্টে লগইন করুন'
            : tab === 'signup'
              ? 'নতুন অ্যাকাউন্ট খুলুন'
              : 'পাসওয়ার্ড রিসেট'}
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          {tab === 'reset'
            ? 'রেজিস্টার্ড ইমেইল লিখুন, রিসেট লিংক পাঠানো হবে।'
            : 'গুগল বা ইমেইল দিয়ে প্রবেশ করে নিজের লেখা শেয়ার করুন।'}
        </p>
      </div>

      {/* Google Sign-In */}
      {tab !== 'reset' && (
        <>
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={googleBusy || busy}
            className="w-full min-h-[44px] flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl border border-line bg-surface text-ink text-sm font-medium hover:bg-surface-muted transition-colors duration-150 disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {googleBusy ? (
              <Loader2 className="w-4 h-4 animate-spin text-ink-muted" />
            ) : (
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
            )}
            <span>গুগল দিয়ে চালিয়ে যান</span>
          </button>

          <div className="my-5 flex items-center gap-3 text-xs text-ink-subtle">
            <span className="flex-1 h-px bg-line" aria-hidden="true" />
            <span>অথবা ইমেইল</span>
            <span className="flex-1 h-px bg-line" aria-hidden="true" />
          </div>
        </>
      )}

      {/* Segmented Login / Signup Tabs */}
      {tab !== 'reset' && (
        <div
          role="tablist"
          aria-label="লগইন ধরন"
          className="grid grid-cols-2 gap-1 p-1 bg-surface-muted rounded-xl mb-4"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'login'}
            onClick={() => switchTab('login')}
            className={`py-2 px-3 rounded-lg text-sm font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap ${
              tab === 'login'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            লগইন
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'signup'}
            onClick={() => switchTab('signup')}
            className={`py-2 px-3 rounded-lg text-sm font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap ${
              tab === 'signup'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            নতুন অ্যাকাউন্ট
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
        {tab === 'signup' && (
          <div>
            <label htmlFor="auth-name" className="block text-sm font-medium text-ink mb-1">
              আপনার নাম
            </label>
            <input
              id="auth-name"
              type="text"
              autoComplete="name"
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="যেমন: আরাফাত রহমান"
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-line bg-canvas text-ink text-sm placeholder:text-ink-subtle focus:bg-surface focus:border-accent transition-colors"
            />
          </div>
        )}

        <div>
          <label htmlFor="auth-email" className="block text-sm font-medium text-ink mb-1">
            ইমেইল
          </label>
          <input
            id="auth-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@gmail.com"
            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-line bg-canvas text-ink text-sm placeholder:text-ink-subtle focus:bg-surface focus:border-accent transition-colors"
          />
        </div>

        {tab !== 'reset' && (
          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="auth-password" className="block text-sm font-medium text-ink">
                পাসওয়ার্ড
              </label>
              {tab === 'login' && (
                <button
                  type="button"
                  onClick={() => switchTab('reset')}
                  className="text-xs text-accent hover:underline cursor-pointer whitespace-nowrap"
                >
                  ভুলে গেছেন?
                </button>
              )}
            </div>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="কমপক্ষে ৬ অক্ষর"
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-line bg-canvas text-ink text-sm placeholder:text-ink-subtle focus:bg-surface focus:border-accent transition-colors"
            />
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 p-3 rounded-xl bg-danger-soft text-danger text-sm"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div
            role="status"
            className="flex items-start gap-2 p-3 rounded-xl bg-accent-soft text-accent text-sm"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{notice}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={busy || googleBusy}
          className="w-full min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors duration-150 disabled:opacity-60 cursor-pointer whitespace-nowrap"
        >
          {busy && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>
            {tab === 'login'
              ? 'ইমেইল দিয়ে লগইন করুন'
              : tab === 'signup'
                ? 'অ্যাকাউন্ট তৈরি করুন'
                : 'রিসেট লিংক পাঠান'}
          </span>
        </button>

        {tab === 'reset' && (
          <button
            type="button"
            onClick={() => switchTab('login')}
            className="w-full py-2 text-sm text-ink-muted hover:text-ink transition-colors cursor-pointer"
          >
            লগইন পেজে ফিরে যান
          </button>
        )}
      </form>
    </section>
  );
}
