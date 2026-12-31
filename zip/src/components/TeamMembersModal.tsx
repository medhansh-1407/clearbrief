import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CheckCircle2, UserPlus, Users, X } from 'lucide-react';
import type { MemberRole, TeamInvite, TeamMember } from '../types';
import { Avatar } from './Avatar';

interface TeamMembersModalProps {
  open: boolean;
  onClose: () => void;
  members: TeamMember[];
  invites: TeamInvite[];
  onInvite: (email: string, role: MemberRole) => Promise<void>;
  onRemoveMember: (memberId: string) => Promise<void>;
}

export function TeamMembersModal({
  open,
  onClose,
  members,
  invites,
  onInvite,
  onRemoveMember,
}: TeamMembersModalProps) {
  const [inviteEmail, setInviteEmail] = useState('alex@northstarstudio.co');
  const [inviteRole, setInviteRole] = useState<MemberRole>('Member');
  const [lastInvited, setLastInvited] = useState<string>(
    invites[0]?.email || 'alex@northstarstudio.co'
  );
  const [submitting, setSubmitting] = useState(false);
  const emailInputRef = useRef<HTMLInputElement>(null);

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
    const trimmed = inviteEmail.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return;
    setSubmitting(true);
    try {
      await onInvite(trimmed, inviteRole);
      setLastInvited(trimmed);
      setInviteEmail('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-6 bg-black/45 backdrop-blur-[2px]"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="team-modal-title"
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl shadow-xl p-6 flex flex-col gap-6"
      >
        {/* Header */}
        <header className="flex items-center justify-between gap-4 pb-4 border-b border-light-outline-variant dark:border-dark-outline-variant">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-light-primary dark:text-dark-primary" aria-hidden="true" />
            <h2
              id="team-modal-title"
              className="text-[22px] font-semibold tracking-tight text-light-on-surface dark:text-dark-on-surface"
            >
              Team Members
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => emailInputRef.current?.focus()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold hover:bg-light-primary-container transition-colors whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4" />
              <span>Invite</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Team Members modal"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Member List */}
        <div className="flex flex-col gap-3" aria-label="Workspace members">
          {members.map((member) => (
            <div
              key={member.id}
              className={`flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-lg border ${
                member.isCurrentUser
                  ? 'bg-light-surface-container-low dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant'
                  : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Avatar avatarKey={member.avatarKey} name={member.displayName} size="lg" />
                <div className="flex flex-col min-w-0">
                  <span className="text-[15px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                    {member.displayName}
                  </span>
                  <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {member.email}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="px-2.5 py-0.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container text-xs font-semibold">
                  {member.role}
                </span>
                {member.isCurrentUser ? (
                  <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant px-2">
                    You
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onRemoveMember(member.id)}
                    className="px-2.5 py-1 rounded-md text-xs font-semibold text-light-error dark:text-dark-error hover:bg-light-error-container dark:hover:bg-dark-error-container transition-colors"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Invite Form */}
        <form
          onSubmit={handleSubmit}
          className="pt-5 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-4"
        >
          <h3 className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
            Invite a teammate
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <label className="sm:col-span-6 flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                Email
              </span>
              <input
                ref={emailInputRef}
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="teammate@company.com"
                className="w-full px-3 py-2.5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
              />
            </label>

            <label className="sm:col-span-3 flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                Role
              </span>
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as MemberRole)}
                className="w-full px-3 py-2.5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
              >
                <option value="Member">Member</option>
                <option value="Admin">Admin</option>
              </select>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="sm:col-span-3 inline-flex items-center justify-center px-4 py-2.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-sm font-semibold hover:bg-light-primary-container transition-colors whitespace-nowrap disabled:opacity-60"
            >
              <span>{submitting ? 'Sending...' : 'Send Invite'}</span>
            </button>
          </div>

          {/* Invite Sent Feedback */}
          {lastInvited && (
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-lg bg-priority-low/10 border border-priority-low/30 text-light-on-surface dark:text-dark-on-surface">
              <div className="flex items-center gap-2 min-w-0">
                <CheckCircle2 className="w-4 h-4 text-priority-low shrink-0" aria-hidden="true" />
                <span className="text-xs font-semibold truncate">
                  Invite sent to {lastInvited}
                </span>
              </div>
              <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                Invite expires in 7 days
              </span>
            </div>
          )}

          {invites.length > 1 && (
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {invites.length} pending invitations active in this workspace.
            </p>
          )}
        </form>
      </section>
    </div>
  );
}
