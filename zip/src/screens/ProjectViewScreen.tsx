import { Download, Lock, Share2 } from 'lucide-react';
import type { ProjectBrief } from '../types';
import { buildReceiptPayload, computeSha256, downloadTextFile } from '../utils/crypto';
import { Avatar } from '../components/Avatar';

interface ProjectViewScreenProps {
  project: ProjectBrief;
  onEditInStudio: () => void;
  onToast: (msg: string) => void;
}

export function ProjectViewScreen({
  project,
  onEditInStudio,
  onToast,
}: ProjectViewScreenProps) {
  const statusClasses =
    project.status === 'New'
      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
      : project.status === 'In Progress'
      ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container'
      : 'bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface';

  const handleShare = async () => {
    const shareText = `${project.title} (${project.status})\nAgreed: ${project.agreedTimeline}\nSHA-256: ${
      project.sha256Hash || 'Pending lock'
    }`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `ClearBrief — ${project.title}`, text: shareText });
      } else {
        await navigator.clipboard.writeText(shareText);
        onToast('Project summary copied to clipboard.');
      }
    } catch {
      onToast('Project summary ready to share.');
    }
  };

  const handleDownload = async () => {
    const hash =
      project.sha256Hash || (await computeSha256(buildReceiptPayload(project)));
    const receipt = buildReceiptPayload({ ...project, sha256Hash: hash });
    downloadTextFile(`${project.id}-scope-receipt.txt`, receipt);
    onToast('Downloaded receipt (.txt).');
  };

  return (
    <main className="flex-1 p-5 md:p-8 max-w-5xl mx-auto w-full flex flex-col gap-7">
      {/* Project-Specific Header */}
      <header className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[26px] md:text-[28px] leading-tight font-semibold tracking-tight text-light-on-surface dark:text-dark-on-surface">
              {project.title}
            </h1>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusClasses}`}>
              {project.status}
            </span>
          </div>
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            Created {project.dateLabel} · {project.assignedMemberKeys.length} team{' '}
            {project.assignedMemberKeys.length === 1 ? 'member' : 'members'} ·{' '}
            {project.rounds.length} clarification {project.rounds.length === 1 ? 'round' : 'rounds'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex -space-x-2">
            {project.assignedMemberKeys.slice(0, 3).map((key) => (
              <Avatar key={key} avatarKey={key} size="md" ring />
            ))}
          </div>

          <button
            type="button"
            onClick={onEditInStudio}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-sm font-semibold text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors whitespace-nowrap"
          >
            <span>Open Brief</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold hover:bg-light-primary-container transition-colors whitespace-nowrap"
          >
            <Share2 className="w-4 h-4" />
            <span>Share</span>
          </button>
        </div>
      </header>

      {/* Evolution Across Rounds */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-4">
        <h2 className="text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
          Clarification Discussions &amp; Evolution
        </h2>

        <div className="flex flex-col gap-3">
          {project.rounds.map((round, idx) => (
            <article
              key={round.id}
              className="p-4 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`text-xs font-semibold ${
                    idx === 0
                      ? 'text-light-primary dark:text-dark-primary'
                      : 'text-light-on-surface dark:text-dark-on-surface'
                  }`}
                >
                  Round {round.roundNumber} · {round.authorName}
                </span>
                <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {round.timeLabel}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-light-on-surface dark:text-dark-on-surface">
                {round.summary}
              </p>
            </article>
          ))}
          {project.rounds.length === 0 && (
            <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              No clarification rounds logged yet. Open Brief Studio to resolve vague terms.
            </p>
          )}
        </div>
      </section>

      {/* Download Project Receipt */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex flex-col gap-1.5 min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
              Project Receipt
            </h2>
            {project.locked && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-priority-low">
                <Lock className="w-3.5 h-3.5" />
                <span>Verified</span>
              </span>
            )}
          </div>
          <code className="font-mono text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant break-all">
            SHA-256: {project.sha256Hash || 'Pending agreement lock'}
          </code>
        </div>

        <button
          type="button"
          onClick={handleDownload}
          className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold hover:bg-light-primary-container transition-colors whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          <span>Download Receipt (.txt)</span>
        </button>
      </section>
    </main>
  );
}
