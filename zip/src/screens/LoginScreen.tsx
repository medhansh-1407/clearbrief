import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Lock, Mail, Moon, Sun } from 'lucide-react';
import { ASSETS } from '../data/seed';
import { BrandMark } from '../components/BrandMark';

interface LoginScreenProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onGoToLanding: () => void;
  onGoToSignup: () => void;
  onEmailSignIn: (email: string) => void;
  onGoogleSignIn: () => Promise<void>;
  authBusy: boolean;
  authError: string;
}

export function LoginScreen({
  theme,
  onToggleTheme,
  onGoToLanding,
  onGoToSignup,
  onEmailSignIn,
  onGoogleSignIn,
  authBusy,
  authError,
}: LoginScreenProps) {
  const [email, setEmail] = useState('jordan@northstarstudio.co');
  const [password, setPassword] = useState('ClearBrief2026!');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [emailInvalid, setEmailInvalid] = useState(false);
  const [forgotNotice, setForgotNotice] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const validateEmail = (val: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!validateEmail(email)) {
      setEmailInvalid(true);
      return;
    }
    setEmailInvalid(false);
    onEmailSignIn(email.trim());
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12">
      {/* Left Split: Cobalt Illustration Panel */}
      <aside className="lg:col-span-6 bg-light-primary dark:bg-dark-surface-container text-light-on-primary p-6 md:p-10 flex flex-col justify-between gap-8 border-b lg:border-b-0 lg:border-r border-light-on-primary/15 dark:border-dark-outline-variant">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onGoToLanding}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 rounded-lg"
          >
            <BrandMark inverted={theme !== 'dark'} size="md" />
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-white/25 dark:border-dark-outline-variant text-white dark:text-dark-on-surface hover:bg-white/10 transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        <div className="max-w-md mx-auto w-full flex flex-col gap-5">
          <div className="rounded-xl overflow-hidden border border-white/20 shadow-lg bg-white/5">
            {!imgFailed ? (
              <img
                src={ASSETS.loginIllustration}
                alt="Teammates aligning on a structured project brief"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-72 md:h-80 object-cover"
              />
            ) : (
              <div className="w-full h-72 flex items-center justify-center text-white/80 text-sm">
                Scope alignment studio
              </div>
            )}
          </div>
          <h2 className="text-[22px] leading-snug font-semibold text-white text-balance">
            Every ambiguous term resolved before kickoff.
          </h2>
          <p className="text-sm leading-relaxed text-white/90">
            Turn "ASAP" and "modern" into agreed deadlines, client-ready email drafts, and locked SHA-256 scope receipts.
          </p>
        </div>

        <p className="text-sm text-white/80">Trusted by product studios and freelance leads.</p>
      </aside>

      {/* Right Split: Sign In Form */}
      <main className="lg:col-span-6 bg-light-surface dark:bg-dark-surface flex items-center justify-center p-6 md:p-10">
        <div className="w-full max-w-md flex flex-col gap-7">
          <header className="flex flex-col gap-1.5">
            <h1 className="text-[28px] leading-tight font-semibold tracking-tight text-light-on-surface dark:text-dark-on-surface">
              Welcome back
            </h1>
            <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Sign in to review client briefs and locked agreements.
            </p>
          </header>

          {authError && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container text-sm"
            >
              {authError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            {/* Email */}
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                Email
              </span>
              <div className="relative flex items-center">
                <Mail
                  className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (emailInvalid && validateEmail(e.target.value)) setEmailInvalid(false);
                  }}
                  onBlur={() => setEmailInvalid(!validateEmail(email))}
                  placeholder="you@company.com"
                  inputMode="email"
                  aria-invalid={emailInvalid}
                  className="w-full pl-10 pr-3 py-2.5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none transition-colors"
                />
              </div>
              {emailInvalid && (
                <span className="text-xs text-light-error dark:text-dark-error" role="alert">
                  Enter a valid work email address.
                </span>
              )}
            </label>

            {/* Password */}
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                Password
              </span>
              <div className="relative flex items-center">
                <Lock
                  className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="w-full pl-10 pr-10 py-2.5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 inline-flex items-center justify-center w-8 h-8 rounded-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </label>

            {/* Remember me & Forgot password */}
            <div className="flex items-center justify-between gap-4 pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-light-outline-variant dark:border-dark-outline-variant text-light-primary focus:ring-light-primary"
                />
                <span className="text-sm text-light-on-surface dark:text-dark-on-surface">
                  Remember me
                </span>
              </label>

              <button
                type="button"
                onClick={() => setForgotNotice(true)}
                className="text-xs font-semibold text-light-primary dark:text-dark-primary hover:underline underline-offset-4"
              >
                Forgot password?
              </button>
            </div>

            {forgotNotice && (
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-lg p-2.5">
                Use Continue with Google to access your cloud-synced account without a password.
              </p>
            )}

            {/* Primary CTA */}
            <button
              type="submit"
              disabled={authBusy}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors disabled:opacity-60"
            >
              <span>Sign In</span>
            </button>

            {/* Divider */}
            <div className="relative flex items-center justify-center my-1">
              <div className="w-full border-t border-light-outline-variant dark:border-dark-outline-variant" />
              <span className="px-3 bg-light-surface dark:bg-dark-surface text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                or
              </span>
              <div className="w-full border-t border-light-outline-variant dark:border-dark-outline-variant" />
            </div>

            {/* Continue with Google (Real Firebase Auth) */}
            <button
              type="button"
              onClick={onGoogleSignIn}
              disabled={authBusy}
              className="w-full inline-flex items-center justify-center gap-3 px-5 py-3 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant text-sm font-semibold hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors disabled:opacity-60"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>{authBusy ? 'Signing in...' : 'Continue with Google'}</span>
            </button>
          </form>

          <p className="text-center text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <button
              type="button"
              onClick={onGoToSignup}
              className="text-xs font-semibold text-light-primary dark:text-dark-primary hover:underline underline-offset-4"
            >
              Don&apos;t have an account?
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}
