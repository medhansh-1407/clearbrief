export type AppRoute =
  | 'landing'
  | 'login'
  | 'signup'
  | 'dashboard'
  | 'project'
  | 'settings';

export type ProjectStatus = 'New' | 'In Progress' | 'Completed';
export type MemberRole = 'Admin' | 'Member';
export type AvatarKey = 'jordan' | 'priya' | 'marcus' | 'initials';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  company: string;
  theme: 'light' | 'dark';
  defaultPreset: string;
  autoLockTimer: string;
  workspaceId: string;
}

export interface TeamMember {
  id: string;
  uid: string;
  displayName: string;
  email: string;
  role: MemberRole;
  avatarKey: AvatarKey;
  isCurrentUser?: boolean;
}

export interface TeamInvite {
  id: string;
  workspaceId: string;
  email: string;
  role: MemberRole;
  invitedBy: string;
  status: 'pending' | 'accepted' | 'revoked';
  expiresAtLabel: string;
}

export interface ClarificationRound {
  id: string;
  projectId: string;
  workspaceId: string;
  authorId: string;
  roundNumber: number;
  authorName: string;
  timeLabel: string;
  summary: string;
}

export interface VagueTermOption {
  label: string;
  clarified: string;
  priority: 'high' | 'medium' | 'low' | 'custom';
}

export interface VagueTermDefinition {
  term: string;
  question: string;
  severity: 'high' | 'medium';
  options: VagueTermOption[];
}

export interface ProjectBrief {
  id: string;
  workspaceId: string;
  ownerId: string;
  title: string;
  status: ProjectStatus;
  dateLabel: string;
  originalRequest: string;
  clientHearSummary: string;
  initialTimeline: string;
  agreedTimeline: string;
  emailDraft: string;
  sha256Hash: string;
  locked: boolean;
  lockedAtLabel: string;
  skipWarningCount: number;
  assignedMemberKeys: AvatarKey[];
  resolvedTerms: Record<string, string>;
  attachmentNames: string[];
  rounds: ClarificationRound[];
}
