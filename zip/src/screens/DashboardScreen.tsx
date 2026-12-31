import { useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Clock,
  Copy,
  Download,
  FileText,
  History,
  Lock,
  Pencil,
  Share2,
  SlidersHorizontal,
  Upload,
  X,
} from 'lucide-react';
import { VAGUE_TERMS } from '../data/seed';
import type { ProjectBrief } from '../types';
import { buildReceiptPayload, computeSha256, downloadTextFile } from '../utils/crypto';

interface DashboardScreenProps {
  project: ProjectBrief;
  onUpdateProject: (updates: Partial<ProjectBrief>, roundSummary?: string) => Promise<void>;
  onLockAgreement: (sha256Hash: string, lockedAtLabel: string) => Promise<void>;
  onOpenProjectView: () => void;
  onToast: (msg: string) => void;
}

export function DashboardScreen({
  project,
  onUpdateProject,
  onLockAgreement,
  onOpenProjectView,
  onToast,
}: DashboardScreenProps) {
  const [editingOriginal, setEditingOriginal] = useState(false);
  const [originalDraft, setOriginalDraft] = useState(project.originalRequest);
  const [emailDraft, setEmailDraft] = useState(project.emailDraft);
  const [historyOpen, setHistoryOpen] = useState(true);
  const [activeTermIndex, setActiveTermIndex] = useState(0);

  // Other - Specify Modal
  const [otherModalOpen, setOtherModalOpen] = useState(false);
  const [customDefinition, setCustomDefinition] = useState('');
  const [stagedAttachments, setStagedAttachments] = useState<string[]>(project.attachmentNames);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Lock Agreement Modal
  const [lockModalOpen, setLockModalOpen] = useState(false);
  const [computedHash, setComputedHash] = useState(project.sha256Hash || '');
  const [generateTxt, setGenerateTxt] = useState(true);
  const [hashCopied, setHashCopied] = useState(false);
  const [emailCopied, setEmailCopied] = useState(false);
  const [lockingBusy, setLockingBusy] = useState(false);

  // Sync local controlled drafts when switching projects
  useEffect(() => {
    setOriginalDraft(project.originalRequest);
    setEmailDraft(project.emailDraft);
    setStagedAttachments(project.attachmentNames);
    setComputedHash(project.sha256Hash || '');
    setEditingOriginal(false);
    setActiveTermIndex(0);
  }, [project.id, project.originalRequest, project.emailDraft, project.attachmentNames, project.sha256Hash]);

  // Escape handler for modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOtherModalOpen(false);
        setLockModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Determine which vague terms appear in this project's original request
  const detectedTerms = useMemo(() => {
    const lower = project.originalRequest.toLowerCase();
    const matches = VAGUE_TERMS.filter((def) => lower.includes(def.term.toLowerCase()));
    return matches.length > 0 ? matches : [VAGUE_TERMS[0]];
  }, [project.originalRequest]);

  const activeTerm = detectedTerms[activeTermIndex % detectedTerms.length] || VAGUE_TERMS[0];

  const handleSaveOriginal = async () => {
    const trimmed = originalDraft.trim();
    if (!trimmed) return;
    await onUpdateProject(
      { originalRequest: trimmed },
      'Updated raw client request wording for fresh ambiguity check.'
    );
    setEditingOriginal(false);
    onToast('Original request updated.');
  };

  const applyClarification = async (label: string, clarified: string) => {
    if (project.locked) {
      onToast('This agreement is locked and cannot be edited.');
      return;
    }

    const updatedTerms = { ...project.resolvedTerms, [activeTerm.term]: clarified };
    const isTimeline = activeTerm.term.toLowerCase() === 'asap';
    const nextAgreed = isTimeline ? label : project.agreedTimeline;

    const resolvedList = Object.entries(updatedTerms)
      .map(([k, v]) => `${k}: ${v}`)
      .join('; ');

    const nextClientHear = isTimeline
      ? `We will deliver a clear scoped build (${Object.values(updatedTerms)
          .slice(0, 3)
          .join(', ')}) with final handoff in ${clarified} from kickoff.`
      : `We will deliver a scoped solution honoring ${resolvedList}, targeting final delivery in ${project.agreedTimeline}.`;

    const nextEmail = emailDraft.includes('Timeline:')
      ? emailDraft.replace(
          /• Timeline:.*/,
          `• Timeline: Initially said ${project.initialTimeline} → now agreed: ${nextAgreed}`
        )
      : emailDraft;

    setEmailDraft(nextEmail);
    await onUpdateProject(
      {
        status: 'In Progress',
        resolvedTerms: updatedTerms,
        agreedTimeline: nextAgreed,
        clientHearSummary: nextClientHear,
        emailDraft: nextEmail,
      },
      `Resolved "${activeTerm.term}" → ${clarified}.`
    );

    setActiveTermIndex((idx) => (idx + 1) % detectedTerms.length);
    onToast(`Clarified "${activeTerm.term}" as ${label}.`);
  };

  const handleSkipWithWarning = async () => {
    if (project.locked) return;
    const nextCount = project.skipWarningCount + 1;
    await onUpdateProject(
      { skipWarningCount: nextCount },
      `Skipped "${activeTerm.term}" with warning — scope ambiguity remains open.`
    );
    setActiveTermIndex((idx) => (idx + 1) % detectedTerms.length);
    onToast(`Skipped "${activeTerm.term}" with warning.`);
  };

  const handleFilesSelected = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const added: string[] = [];
    for (let i = 0; i < fileList.length; i++) {
      const f = fileList[i];
      const kb = Math.max(1, Math.round(f.size / 1024));
      added.push(`${f.name} (${kb} KB)`);
    }
    setStagedAttachments((prev) => Array.from(new Set([...prev, ...added])).slice(0, 10));
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFilesSelected(e.dataTransfer.files);
  };

  const handleFileInput = (e: ChangeEvent<HTMLInputElement>) => {
    handleFilesSelected(e.target.files);
    e.target.value = '';
  };

  const handleSaveOtherModal = async () => {
    const trimmed = customDefinition.trim();
    if (!trimmed) {
      setOtherModalOpen(false);
      return;
    }
    await onUpdateProject({ attachmentNames: stagedAttachments });
    await applyClarification(trimmed, trimmed);
    setCustomDefinition('');
    setOtherModalOpen(false);
  };

  const handlePolishForClient = async () => {
    const cleaned = emailDraft.trim();
    const lines = cleaned.includes('Reply "Confirmed"')
      ? cleaned
      : `${cleaned}\n\nPlease reply "Confirmed" so we can lock the scope receipt and begin kickoff.`;
    setEmailDraft(lines);
    try {
      await navigator.clipboard.writeText(lines);
      setEmailCopied(true);
      setTimeout(() => setEmailCopied(false), 1800);
    } catch {
      // Clipboard may be restricted in sandbox
    }
    if (!project.locked) {
      await onUpdateProject({ emailDraft: lines });
    }
    onToast('Client email draft saved and copied.');
  };

  const openLockDialog = async () => {
    setLockModalOpen(true);
    const payload = buildReceiptPayload({ ...project, emailDraft });
    const hash = await computeSha256(payload);
    setComputedHash(hash);
  };

  const handleConfirmLock = async () => {
    setLockingBusy(true);
    try {
      const hashToUse =
        computedHash && computedHash.length === 64
          ? computedHash
          : await computeSha256(buildReceiptPayload({ ...project, emailDraft }));
      const lockedAtLabel = new Date().toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });

      if (!project.locked) {
        await onUpdateProject({ emailDraft });
        await onLockAgreement(hashToUse, lockedAtLabel);
      }

      if (generateTxt) {
        const receipt = buildReceiptPayload({
          ...project,
          emailDraft,
          sha256Hash: hashToUse,
          locked: true,
          lockedAtLabel,
          status: 'Completed',
        });
        downloadTextFile(`${project.id}-scope-receipt.txt`, receipt);
      }

      setLockModalOpen(false);
      onToast('Scope agreement locked with SHA-256 receipt.');
    } finally {
      setLockingBusy(false);
    }
  };

  const handleCopyHash = async () => {
    try {
      await navigator.clipboard.writeText(computedHash);
      setHashCopied(true);
      setTimeout(() => setHashCopied(false), 1800);
      onToast('SHA-256 hash copied.');
    } catch {
      onToast('Hash ready to copy manually.');
    }
  };

  const handleDownloadTxtOnly = () => {
    const receipt = buildReceiptPayload({
      ...project,
      emailDraft,
      sha256Hash: computedHash || project.sha256Hash,
    });
    downloadTextFile(`${project.id}-scope-receipt.txt`, receipt);
    onToast('Downloaded receipt (.txt).');
  };

  const handleShareReceipt = async () => {
    const shareText = `${project.title}\nAgreed: ${project.agreedTimeline}\nSHA-256: ${
      computedHash || project.sha256Hash
    }`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `ClearBrief — ${project.title}`, text: shareText });
      } else {
        await navigator.clipboard.writeText(shareText);
        onToast('Agreement summary copied to share.');
      }
    } catch {
      onToast('Agreement summary ready to share.');
    }
  };

  // Highlight vague terms inline inside "What You Wrote" mirror card
  const renderHighlightedRequest = () => {
    const text = project.originalRequest;
    const regex = new RegExp(`\\b(${VAGUE_TERMS.map((t) => t.term).join('|')})\\b`, 'gi');
    const parts = text.split(regex);

    return parts.map((part, idx) => {
      const defIndex = detectedTerms.findIndex(
        (d) => d.term.toLowerCase() === part.toLowerCase()
      );
      if (defIndex === -1) return <span key={idx}>{part}</span>;

      const def = detectedTerms[defIndex];
      const isHigh = def.severity === 'high';
      const isResolved = Boolean(project.resolvedTerms[def.term]);
      const isSelected = activeTerm.term.toLowerCase() === def.term.toLowerCase();

      return (
        <button
          key={idx}
          type="button"
          onClick={() => setActiveTermIndex(defIndex)}
          className={`inline-flex items-center gap-1 mx-0.5 px-2 py-0.5 rounded-md border text-[13px] font-semibold align-baseline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${
            isHigh && !isResolved
              ? 'border-priority-high bg-priority-high/10 text-light-error dark:text-dark-error'
              : isResolved
              ? 'border-priority-low bg-priority-low/10 text-light-on-surface dark:text-dark-on-surface'
              : isSelected
              ? 'border-light-primary bg-light-primary/10 text-light-primary dark:text-dark-primary'
              : 'border-light-primary-container bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low'
          }`}
        >
          {isHigh && !isResolved && <AlertTriangle className="w-3.5 h-3.5 shrink-0" />}
          <span>{part}</span>
        </button>
      );
    });
  };

  return (
    <main className="flex-1 p-5 md:p-8 max-w-5xl mx-auto w-full flex flex-col gap-7">
      {/* Section 1: Original Request */}
      <section aria-labelledby="section-1-title" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <h1
              id="section-1-title"
              className="text-[22px] font-semibold tracking-tight text-light-on-surface dark:text-dark-on-surface"
            >
              What you wrote:
            </h1>
            {project.locked && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-priority-low">
                <Lock className="w-3.5 h-3.5" />
                <span>Locked</span>
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenProjectView}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-light-primary dark:text-dark-primary hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors whitespace-nowrap"
            >
              <span>Timeline</span>
            </button>
            <button
              type="button"
              disabled={project.locked}
              onClick={() => setEditingOriginal((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-xs font-semibold hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>{editingOriginal ? 'Cancel' : 'Edit'}</span>
            </button>
          </div>
        </div>

        <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl rounded-tl-sm p-5 shadow-sm max-w-3xl">
          {editingOriginal ? (
            <div className="flex flex-col gap-3">
              <textarea
                rows={3}
                value={originalDraft}
                onChange={(e) => setOriginalDraft(e.target.value)}
                aria-label="Edit original client request"
                className="w-full p-3 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setOriginalDraft(project.originalRequest);
                    setEditingOriginal(false);
                  }}
                  className="px-3.5 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-on-surface dark:text-dark-on-surface"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveOriginal}
                  className="px-4 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold hover:bg-light-primary-container"
                >
                  Save Request
                </button>
              </div>
            </div>
          ) : (
            <p className="text-[16px] leading-relaxed text-light-on-surface dark:text-dark-on-surface">
              &ldquo;{project.originalRequest}&rdquo;
            </p>
          )}
        </div>
      </section>

      {/* Section 2: Client Mirror View */}
      <section aria-labelledby="section-2-title" className="flex flex-col gap-3">
        <h2
          id="section-2-title"
          className="text-[22px] font-semibold tracking-tight text-light-on-surface dark:text-dark-on-surface"
        >
          Client Mirror View
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
          {/* Left: What You Wrote */}
          <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-3">
            <header className="flex items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
                What You Wrote
              </h3>
              <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Original
              </span>
            </header>
            <p className="text-sm leading-7 text-light-on-surface dark:text-dark-on-surface">
              {renderHighlightedRequest()}
            </p>
          </article>

          {/* Right: What the Client Will Hear */}
          <article className="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-primary dark:border-dark-primary rounded-xl p-6 shadow-sm flex flex-col gap-3">
            <header className="flex items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
                What the Client Will Hear
              </h3>
              <span className="text-xs font-semibold text-light-primary dark:text-dark-primary">
                Clarified
              </span>
            </header>
            <p className="text-sm leading-relaxed text-light-on-surface dark:text-dark-on-surface">
              {project.clientHearSummary}
            </p>
          </article>
        </div>
      </section>

      {/* Section 3: Forced-Choice Quiz */}
      <section
        aria-labelledby="section-3-title"
        className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-light-primary dark:text-dark-primary tabular-nums">
              Clarification {(activeTermIndex % detectedTerms.length) + 1} of {detectedTerms.length}
            </span>
            <h2
              id="section-3-title"
              className="text-lg font-semibold text-light-on-surface dark:text-dark-on-surface"
            >
              {activeTerm.question}
            </h2>
          </div>

          {project.skipWarningCount > 0 && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-priority-medium tabular-nums">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{project.skipWarningCount} skipped with warning</span>
            </span>
          )}
        </div>

        {/* 4-button Forced-Choice Priority Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {activeTerm.options.map((option) => {
            const isHigh = option.priority === 'high';
            const isMed = option.priority === 'medium';
            const borderClass = isHigh
              ? 'border-priority-high hover:bg-priority-high/10 focus-visible:ring-priority-high'
              : isMed
              ? 'border-priority-medium hover:bg-priority-medium/10 focus-visible:ring-priority-medium'
              : 'border-priority-low hover:bg-priority-low/10 focus-visible:ring-priority-low';

            return (
              <button
                key={option.label}
                type="button"
                disabled={project.locked}
                onClick={() => applyClarification(option.label, option.clarified)}
                className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border-2 text-light-on-surface dark:text-dark-on-surface text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 transition-colors disabled:opacity-50 ${borderClass}`}
              >
                {isMed && <Clock className="w-4 h-4 text-priority-medium shrink-0" />}
                <span className={isHigh ? 'line-through decoration-priority-high decoration-2' : ''}>
                  {option.label}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            disabled={project.locked}
            onClick={() => setOtherModalOpen(true)}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border-2 border-light-primary-container dark:border-dark-primary text-light-primary dark:text-dark-primary text-sm font-semibold hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors disabled:opacity-50"
          >
            <span>Other - specify</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={project.locked}
            onClick={handleSkipWithWarning}
            className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface underline underline-offset-4 disabled:opacity-50"
          >
            Skip with warning
          </button>

          {detectedTerms.length > 1 && (
            <div className="flex items-center gap-1.5">
              {detectedTerms.map((t, i) => (
                <button
                  key={t.term}
                  type="button"
                  onClick={() => setActiveTermIndex(i)}
                  className={`px-2 py-1 rounded text-xs font-semibold transition-colors ${
                    i === activeTermIndex % detectedTerms.length
                      ? 'bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  {t.term}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Section 5: Email Draft Generator */}
      <section
        aria-labelledby="section-5-title"
        className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="section-5-title"
            className="text-[22px] font-semibold tracking-tight text-light-on-surface dark:text-dark-on-surface"
          >
            Email Draft
          </h2>
          <button
            type="button"
            onClick={() => setHistoryOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface text-xs font-semibold hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors whitespace-nowrap tabular-nums"
          >
            <History className="w-4 h-4" />
            <span>Conversation History ({project.rounds.length} rounds)</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Collapsible Conversation History Sidebar */}
          {historyOpen && (
            <div className="lg:col-span-4 bg-light-surface-container-low dark:bg-dark-surface-container rounded-lg p-4 border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3">
              <h3 className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                Clarification Rounds
              </h3>
              <div className="flex flex-col gap-2.5 max-h-64 overflow-y-auto pr-0.5">
                {project.rounds.map((round) => (
                  <div
                    key={round.id}
                    className="p-3 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-semibold text-light-primary dark:text-dark-primary truncate">
                        Round {round.roundNumber} · {round.authorName.split(' ')[0]}
                      </span>
                      <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums shrink-0">
                        {round.timeLabel.includes('·')
                          ? round.timeLabel.split('·')[1].trim()
                          : round.timeLabel}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-light-on-surface dark:text-dark-on-surface">
                      {round.summary}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Editable Email Textarea */}
          <div className={`${historyOpen ? 'lg:col-span-8' : 'lg:col-span-12'} flex flex-col gap-3`}>
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant self-start max-w-full">
              <ArrowRight className="w-4 h-4 text-light-primary dark:text-dark-primary shrink-0" />
              <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                Initially said {project.initialTimeline} → now agreed: {project.agreedTimeline}
              </span>
            </div>

            <textarea
              rows={7}
              value={emailDraft}
              onChange={(e) => setEmailDraft(e.target.value)}
              onBlur={() => {
                if (!project.locked && emailDraft !== project.emailDraft) {
                  void onUpdateProject({ emailDraft });
                }
              }}
              readOnly={project.locked}
              aria-label="Editable client email draft"
              className="w-full p-4 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm leading-relaxed text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none read-only:opacity-80"
            />

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handlePolishForClient}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-sm font-semibold hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors"
              >
                {emailCopied ? (
                  <>
                    <Check className="w-4 h-4 text-priority-low" />
                    <span>Copied for client</span>
                  </>
                ) : (
                  <>
                    <SlidersHorizontal className="w-4 h-4" />
                    <span>Edit for client</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Section 6: Finalize & Lock Agreement */}
      <section
        aria-labelledby="section-6-title"
        className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
      >
        <div className="flex flex-col gap-1">
          <h2
            id="section-6-title"
            className="text-lg font-semibold text-light-on-surface dark:text-dark-on-surface"
          >
            {project.locked ? 'Agreement Locked & Verified' : 'Finalize & Lock Agreement'}
          </h2>
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {project.locked
              ? `Locked on ${project.lockedAtLabel || project.dateLabel}. View or download your SHA-256 receipt.`
              : 'Create a timestamped SHA-256 receipt and downloadable .txt record for both parties.'}
          </p>
        </div>

        <button
          type="button"
          onClick={openLockDialog}
          className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors whitespace-nowrap"
        >
          <Lock className="w-4 h-4" />
          <span>{project.locked ? 'View Receipt' : 'Lock Agreement'}</span>
        </button>
      </section>

      {/* Modal: Specify Custom Timeline ("Other - specify") */}
      {otherModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOtherModalOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="other-modal-title"
            className="w-full max-w-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant shadow-xl p-6 flex flex-col gap-5"
          >
            <header className="flex items-start justify-between gap-4">
              <div>
                <h2 id="other-modal-title" className="text-lg font-semibold">
                  Specify Custom Timeline
                </h2>
                <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                  Define your exact &ldquo;{activeTerm.term}&rdquo; meaning and attach supporting context.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOtherModalOpen(false)}
                aria-label="Close dialog"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
              >
                <X className="w-4 h-4" />
              </button>
            </header>

            <div className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold">Custom definition</span>
                <textarea
                  rows={3}
                  value={customDefinition}
                  onChange={(e) => setCustomDefinition(e.target.value)}
                  placeholder="e.g., 10 business days after brand assets are delivered"
                  className="w-full p-3 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                />
              </label>

              {/* Drag & Drop Upload */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
                }}
                className={`border-2 border-dashed rounded-xl p-5 text-center flex flex-col items-center gap-1.5 cursor-pointer transition-colors ${
                  isDragging
                    ? 'border-light-primary bg-light-primary/5'
                    : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container hover:border-light-primary'
                }`}
              >
                <Upload className="w-6 h-6 text-light-primary dark:text-dark-primary" />
                <p className="text-xs font-semibold">Drag &amp; drop or click to browse</p>
                <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Supports .txt, .md, .png, .jpg, .pdf
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".txt,.md,.png,.jpg,.jpeg,.pdf"
                  onChange={handleFileInput}
                  className="hidden"
                />
              </div>

              {/* Uploaded file previews */}
              {stagedAttachments.length > 0 && (
                <div className="flex flex-col gap-2 max-h-32 overflow-y-auto">
                  {stagedAttachments.map((fileLabel) => (
                    <div
                      key={fileLabel}
                      className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="w-4 h-4 text-light-primary dark:text-dark-primary shrink-0" />
                        <span className="text-xs font-semibold truncate">{fileLabel}</span>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${fileLabel}`}
                        onClick={() =>
                          setStagedAttachments((prev) => prev.filter((item) => item !== fileLabel))
                        }
                        className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <footer className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={() => setOtherModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveOtherModal}
                className="px-4 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold hover:bg-light-primary-container"
              >
                Save Selection
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Modal: Lock Scope Agreement */}
      {lockModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLockModalOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="lock-modal-title"
            className="w-full max-w-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant shadow-xl p-6 flex flex-col gap-5"
          >
            <header className="flex items-start justify-between gap-4">
              <div>
                <h2 id="lock-modal-title" className="text-lg font-semibold">
                  Lock Scope Agreement
                </h2>
                <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                  Summary &amp; SHA-256 verification receipt.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLockModalOpen(false)}
                aria-label="Close dialog"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
              >
                <X className="w-4 h-4" />
              </button>
            </header>

            <div className="flex flex-col gap-4">
              <div className="p-4 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                <p className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1.5">
                  SHA-256 Hash
                </p>
                <code className="font-mono text-[13px] leading-relaxed text-light-on-surface dark:text-dark-on-surface break-all">
                  {computedHash || 'Computing SHA-256 digest...'}
                </code>
              </div>

              <label className="inline-flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={generateTxt}
                  onChange={(e) => setGenerateTxt(e.target.checked)}
                  className="w-4 h-4 rounded border-light-outline-variant dark:border-dark-outline-variant text-light-primary focus:ring-light-primary"
                />
                <span className="text-sm">Generate TXT Receipt</span>
              </label>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleDownloadTxtOnly}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold hover:bg-light-primary-container transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Download .txt</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyHash}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors"
                >
                  {hashCopied ? (
                    <Check className="w-4 h-4 text-priority-low" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                  <span>{hashCopied ? 'Copied' : 'Copy hash'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleShareReceipt}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Share</span>
                </button>
              </div>
            </div>

            <footer className="flex items-center justify-between gap-4 pt-1">
              <button
                type="button"
                onClick={() => setLockModalOpen(false)}
                className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:underline"
              >
                Skip with warning
              </button>
              <button
                type="button"
                disabled={lockingBusy}
                onClick={handleConfirmLock}
                className="px-5 py-2.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold hover:bg-light-primary-container disabled:opacity-60"
              >
                {lockingBusy ? 'Locking...' : project.locked ? 'Done' : 'Lock & Done'}
              </button>
            </footer>
          </div>
        </div>
      )}
    </main>
  );
}
