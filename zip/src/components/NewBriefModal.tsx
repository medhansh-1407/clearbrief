import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';

interface NewBriefModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (payload: {
    title: string;
    originalRequest: string;
    initialTimeline: string;
  }) => Promise<void>;
}

export function NewBriefModal({ open, onClose, onCreate }: NewBriefModalProps) {
  const [title, setTitle] = useState('');
  const [requestText, setRequestText] = useState('');
  const [initialTimeline, setInitialTimeline] = useState('ASAP (unspecified)');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !requestText.trim()) return;
    setBusy(true);
    try {
      await onCreate({
        title: title.trim(),
        originalRequest: requestText.trim(),
        initialTimeline: initialTimeline.trim() || 'ASAP',
      });
      setTitle('');
      setRequestText('');
      setInitialTimeline('ASAP (unspecified)');
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-brief-title"
        onSubmit={handleSubmit}
        className="w-full max-w-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl shadow-xl p-6 flex flex-col gap-5"
      >
        <header className="flex items-start justify-between gap-4">
          <div>
            <h2 id="new-brief-title" className="text-lg font-semibold">
              New Client Brief
            </h2>
            <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
              Paste a raw client message and ClearBrief will highlight vague terms automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold">Project Title</span>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Q2 Pricing Page Redesign"
              className="w-full px-3 py-2.5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold">Raw Client Request</span>
            <textarea
              rows={4}
              required
              value={requestText}
              onChange={(e) => setRequestText(e.target.value)}
              placeholder="We need a modern, simple, fast mobile pricing page ready ASAP..."
              className="w-full p-3 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold">Initial Timeline Mentioned</span>
            <input
              type="text"
              value={initialTimeline}
              onChange={(e) => setInitialTimeline(e.target.value)}
              placeholder="e.g., 2-3 weeks or ASAP"
              className="w-full px-3 py-2.5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
            />
          </label>
        </div>

        <footer className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-sm font-semibold"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="px-5 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold hover:bg-light-primary-container disabled:opacity-60"
          >
            {busy ? 'Creating...' : 'Create Brief'}
          </button>
        </footer>
      </form>
    </div>
  );
}
