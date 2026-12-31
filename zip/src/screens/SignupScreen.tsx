import { useMemo, useState, type FormEvent } from 'react';
import { Mail, Moon, Sun } from 'lucide-react';
import { BrandMark } from '../components/BrandMark';

interface SignupScreenProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onGoToLanding: () => void;
  onGoToLogin: () => void;
  onCreateAccount: (payload: { name: string; email: string; company: string }) => void;
  onGoogleSignIn: () => Promise<void>;
  authBusy: boolean;
  authError: string;
}

export function SignupScreen({
  theme,
  onToggleTheme,
  onGoToLanding,
  onGoToLogin,
  onCreateAccount,
  onGoogleSignIn,
  authBusy,
  authError,
}: SignupScreenProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('ScopeClarity#26');
  const [company, setCompany] = useState('');
  const [agreed, setAgreed] = useState(true);
  const [emailError, setEmailError] = useState(false);

  const strength = useMemo(() => {
    let score = 0;
    if (password.length >= 6) score++;
    if (password.length >= 10) score++;
    if (/[A-Z]/.test(password) && /[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    const labels = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];
    const barColors = [
      'bg-light-surface-container-high dark:bg-dark-surface-container-high',
      'bg-priority-high',
      'bg-priority-medium',
      'bg-light-primary',
      'bg-priority-low',
    ];
    const textColors = [
      'text-light-on-surface-variant dark:text-dark-on-surface-variant',
      'text-priority-high',
      'text-priority-medium',
      'text-light-primary dark:text-dark-primary',
      'text-priority-low',
    ];
    return {
      score,
      label: labels[score],
      barColor: barColors[score],
      textColor: textColors[score],
    };
  }, [password]);

  const validateEmail = (val: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!validateEmail(email)) {
      setEmailError(true);
      return;
    }
    if (!agreed) return;
    setEmailError(false);
    onCreateAccount({
      name: name.trim() || 'Jordan Alvarez',
      email: email.trim(),
      company: company.trim() || 'Northstar Digital Studio',
    });
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-light-surface via-light-surface-container-low to-light-surface-variant dark:from-dark-surface dark:via-dark-surface-container-low dark:to-dark-surface-container px-6 py-10 relative">
      <button
        type="button"
        onClick={onToggleTheme}
        aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        className="absolute top-6 right-6 inline-flex items-center justify-center w-10 h-10 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low transition-colors"
      >
        {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>

      <main className="w-full max-w-md">
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl shadow-lg p-6 md:p-8 flex flex-col gap-6">
          <header className="flex flex-col gap-2">
            <button
              type="button"
              onClick={onGoToLanding}
              className="self-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-lg"
            >
              <BrandMark size="sm" />
            </button>
            <h1 className="text-[28px] leading-tight font-semibold tracking-tight text-light-on-surface dark:text-dark-on-surface">
              Create your account
            </h1>
            <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Start turning vague client requests into locked briefs.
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
            {/* Name */}
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                Name
              </span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jordan Alvarez"
                className="w-full px-3 py-2.5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none transition-colors"
              />
            </label>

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
                    if (emailError && validateEmail(e.target.value)) setEmailError(false);
                  }}
                  onBlur={() => setEmailError(email.length > 0 && !validateEmail(email))}
                  placeholder="jordan@northstarstudio.co"
                  inputMode="email"
                  className="w-full pl-10 pr-3 py-2.5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none transition-colors"
                />
              </div>
              {emailError && (
                <span className="text-xs text-light-error dark:text-dark-error" role="alert">
                  Please enter a valid email address.
                </span>
              )}
            </label>

            {/* Password + Strength Meter */}
            <div className="flex flex-col gap-2">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                  Password
                </span>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
                  autoComplete="new-password"
                  className="w-full px-3 py-2.5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none transition-colors"
                />
              </label>

              <div className="flex flex-col gap-1.5">
                <div className="grid grid-cols-4 gap-1.5">
                  {[1, 2, 3, 4].map((idx) => (
                    <div
                      key={idx}
                      className={`h-1.5 rounded-full transition-colors ${
                        idx <= strength.score
                          ? strength.barColor
                          : 'bg-light-surface-container-high dark:bg-dark-surface-container-high'
                      }`}
                    />
                  ))}
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Password strength
                  </span>
                  <span className={`font-semibold ${strength.textColor}`}>{strength.label}</span>
                </div>
              </div>
            </div>

            {/* Company (optional) */}
            <label className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                  Company
                </span>
                <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Optional
                </span>
              </div>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Northstar Digital Studio"
                className="w-full px-3 py-2.5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none transition-colors"
              />
            </label>

            {/* Terms */}
            <label className="flex items-start gap-2.5 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                required
                className="mt-0.5 w-4 h-4 rounded border-light-outline-variant dark:border-dark-outline-variant text-light-primary focus:ring-light-primary"
              />
              <span className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                By signing up, you agree to our{' '}
                <span className="text-light-primary dark:text-dark-primary font-semibold">
                  Terms
                </span>{' '}
                &amp; conditions
              </span>
            </label>

            <button
              type="submit"
              disabled={authBusy || !agreed}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors disabled:opacity-60"
            >
              <span>Create Account</span>
            </button>

            <button
              type="button"
              onClick={onGoogleSignIn}
              disabled={authBusy}
              className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant text-sm font-semibold hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors disabled:opacity-60"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
              </svg>
              <span>Continue with Google</span>
            </button>
          </form>

          <p className="text-center text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <button
              type="button"
              onClick={onGoToLogin}
              className="text-xs font-semibold text-light-primary dark:text-dark-primary hover:underline underline-offset-4"
            >
              Already have an account?
            </button>
          </p>
        </section>
      </main>
    </div>
  );
}
