import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Lock,
  MessageSquareText,
  Moon,
  Sun,
} from 'lucide-react';
import { ASSETS } from '../data/seed';
import { BrandMark } from '../components/BrandMark';

interface LandingScreenProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onGetStarted: () => void;
  onSignIn: () => void;
  onEnterDemo: () => void;
}

export function LandingScreen({
  theme,
  onToggleTheme,
  onGetStarted,
  onSignIn,
  onEnterDemo,
}: LandingScreenProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-gradient-to-br from-light-surface via-light-surface-container-low to-light-surface-variant dark:from-dark-surface dark:via-dark-surface-container-low dark:to-dark-surface-container px-6 py-6">
      {/* Top Bar */}
      <header className="w-full max-w-6xl mx-auto flex items-center justify-between gap-6">
        <a
          href="#top"
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-lg"
        >
          <BrandMark size="md" />
        </a>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onSignIn}
            className="text-sm font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors whitespace-nowrap"
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Centered Hero Card */}
      <main id="top" className="w-full max-w-5xl mx-auto my-10 flex flex-col gap-12">
        <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl shadow-lg p-6 md:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center gap-5">
            <div className="inline-flex items-center">
              <BrandMark size="sm" />
            </div>

            <h1 className="text-[32px] md:text-[42px] leading-[1.15] tracking-[-0.02em] font-semibold text-light-on-surface dark:text-dark-on-surface text-balance">
              Transform vague requests into clear briefs
            </h1>

            <p className="text-[17px] leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose">
              Prevent scope creep before it starts
            </p>

            <div className="flex flex-wrap items-center gap-5 pt-2">
              <button
                type="button"
                onClick={onGetStarted}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors whitespace-nowrap"
              >
                <span>Get Started Free</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => scrollToSection('how-it-works')}
                className="text-sm font-semibold text-light-primary dark:text-dark-primary hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded px-1 py-1 whitespace-nowrap"
              >
                How it works
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 flex">
            <div className="w-full rounded-xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container min-h-[260px] flex items-center justify-center">
              {!imgFailed ? (
                <img
                  src={ASSETS.heroIllustration}
                  alt="Conversation transforming vague client notes into a structured project brief"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-72 lg:h-full object-cover"
                />
              ) : (
                <div className="p-8 text-center flex flex-col items-center gap-3 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <MessageSquareText className="w-10 h-10 text-light-primary dark:text-dark-primary" />
                  <p className="text-sm font-semibold">Vague note → Clear scope receipt</p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* How it works section */}
        <section
          id="how-it-works"
          className="scroll-mt-8 grid grid-cols-1 md:grid-cols-3 gap-6"
          aria-labelledby="how-it-works-title"
        >
          <div className="md:col-span-3 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2
                id="how-it-works-title"
                className="text-[22px] font-semibold tracking-tight text-light-on-surface dark:text-dark-on-surface"
              >
                From ambiguous message to locked receipt
              </h2>
              <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                Three steps every client team runs before writing a line of code or design.
              </p>
            </div>
            <button
              type="button"
              onClick={onEnterDemo}
              className="text-sm font-semibold text-light-primary dark:text-dark-primary hover:underline underline-offset-4 whitespace-nowrap"
            >
              Open live workspace
            </button>
          </div>

          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-6 flex flex-col gap-3">
            <MessageSquareText className="w-5 h-5 text-light-primary dark:text-dark-primary" />
            <h3 className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
              01. Spot vague terms
            </h3>
            <p className="text-sm leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Paste a raw client note. ClearBrief highlights subjective phrases like "modern", "fast", and "ASAP" side-by-side with what the client actually hears.
            </p>
          </article>

          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-6 flex flex-col gap-3">
            <CheckCircle2 className="w-5 h-5 text-light-primary dark:text-dark-primary" />
            <h3 className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
              02. Resolve with forced choices
            </h3>
            <p className="text-sm leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Pick concrete timelines, performance targets, and deliverables in one click—or specify custom definitions with attached reference files.
            </p>
          </article>

          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-6 flex flex-col gap-3">
            <Lock className="w-5 h-5 text-light-primary dark:text-dark-primary" />
            <h3 className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
              03. Lock a SHA-256 receipt
            </h3>
            <p className="text-sm leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Generate a ready-to-send client confirmation email and download a timestamped .txt agreement receipt with a verifiable cryptographic hash.
            </p>
          </article>
        </section>
      </main>

      {/* Footer */}
      <footer className="w-full max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-light-outline-variant dark:border-dark-outline-variant">
        <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          ClearBrief · Scope clarity for client teams
        </p>
        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-6">
          <button
            type="button"
            onClick={() => scrollToSection('how-it-works')}
            className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors"
          >
            Product
          </button>
          <button
            type="button"
            onClick={onEnterDemo}
            className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors"
          >
            Live Demo
          </button>
          <button
            type="button"
            onClick={onSignIn}
            className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors"
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={onGetStarted}
            className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors"
          >
            Get Started
          </button>
        </nav>
      </footer>
    </div>
  );
}
