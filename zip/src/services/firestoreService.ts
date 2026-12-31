import type { User } from 'firebase/auth';
import { SEED_MEMBERS, SEED_PROJECTS } from '../data/seed';
import { api } from './apiClient';
import type {
  ClarificationRound,
  MemberRole,
  ProjectBrief,
  TeamInvite,
  TeamMember,
  UserProfile,
} from '../types';

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  return cleaned || `id-${Date.now()}`;
}

function clamp(str: string, max: number): string {
  return (str || '').slice(0, max);
}

export interface BootstrappedWorkspace {
  profile: UserProfile;
  members: TeamMember[];
  invites: TeamInvite[];
  projects: ProjectBrief[];
}

// Local session user for demo/offline mode
let sessionUser: UserProfile = {
  uid: 'demo-user-' + Date.now().toString(36).slice(0, 8),
  displayName: 'Demo User',
  email: 'demo@example.com',
  company: 'Demo Company',
  theme: 'light',
  defaultPreset: 'Agency Standard (ASAP, modern, simple, fast)',
  autoLockTimer: '48 hours after client approval',
  workspaceId: 'demo-workspace',
};

export async function bootstrapUserWorkspace(user?: User): Promise<BootstrappedWorkspace> {
  // In dev mode, use seed data for demo
  // In production, call: const profile = await api.get<UserProfile>(`/users/${user?.uid}`);

  const profile: UserProfile = sessionUser;
  const members: TeamMember[] = [...SEED_MEMBERS];
  const invites: TeamInvite[] = [...SEED_INVITES];
  const projects: ProjectBrief[] = [...SEED_PROJECTS];

  return { profile, members, invites, projects };
}

export async function fetchWorkspaceData(profile: UserProfile): Promise<BootstrappedWorkspace> {
  // Try to fetch from Express API, fallback to seed data
  try {
    const [membersRes, invitesRes, projectsRes] = await Promise.allSettled([
      api.get<TeamMember[]>(`/team-members?workspaceId=${profile.workspaceId}`),
      api.get<TeamInvite[]>(`/invites?workspaceId=${profile.workspaceId}`),
      api.get<ProjectBrief[]>(`/requests?workspaceId=${profile.workspaceId}`),
    ]);

    return {
      profile,
      members: membersRes.status === 'fulfilled' ? membersRes.value : SEED_MEMBERS,
      invites: invitesRes.status === 'fulfilled' ? invitesRes.value : SEED_INVITES,
      projects: projectsRes.status === 'fulfilled' ? projectsRes.value : SEED_PROJECTS,
    };
  } catch (error) {
    console.warn('API fetch failed, using seed data:', error);
    return {
      profile,
      members: [...SEED_MEMBERS],
      invites: [...SEED_INVITES],
      projects: [...SEED_PROJECTS],
    };
  }
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  sessionUser = { ...profile };
  // In production: await api.patch(`/users/${profile.uid}`, profile);
}

export async function createProjectDoc(project: ProjectBrief): Promise<void> {
  sessionUser = project;
  // In production: await api.post('/requests', project);
}

export async function updateProjectFields(
  workspaceId: string,
  projectId: string,
  fields: Partial<
    Pick<
      ProjectBrief,
      | 'title'
      | 'status'
      | 'originalRequest'
      | 'clientHearSummary'
      | 'initialTimeline'
      | 'agreedTimeline'
      | 'emailDraft'
      | 'skipWarningCount'
      | 'assignedMemberKeys'
      | 'resolvedTerms'
      | 'attachmentNames'
    >
  >
): Promise<void> {
  // In production: await api.patch(`/requests/${projectId}`, fields);
  console.log('Update project fields:', fields);
}

export async function lockProjectAgreementDoc(
  workspaceId: string,
  projectId: string,
  data: { sha256Hash: string; lockedAtLabel: string; agreedTimeline: string; emailDraft: string }
): Promise<void> {
  // In production: await api.post('/agreements', { requestId: projectId, ...data });
  console.log('Lock agreement:', data);
}

export async function addRoundDoc(round: ClarificationRound): Promise<void> {
  // In production: await api.post(`/discussions/${round.projectId}`, {
  //   userSelections: round.summary,
  //   aiInterpretation: round.summary
  // });
  console.log('Add round:', round);
}

export async function addInviteDoc(
  workspaceId: string,
  invitedBy: string,
  email: string,
  role: MemberRole
): Promise<TeamInvite> {
  const invite: TeamInvite = {
    id: sanitizeId(`inv-${email.split('@')[0]}-${Date.now()}`),
    workspaceId,
    email,
    role,
    invitedBy,
    status: 'pending',
    expiresAtLabel: 'Invite expires in 7 days',
  };

  // In production: await api.post('/auth/invite', { email, projectId: workspaceId, role });
  console.log('Invite:', invite);
  return invite;
}

export async function removeMemberDoc(workspaceId: string, memberId: string): Promise<void> {
  // In production: await api.del(`/team-members/${memberId}`);
  console.log('Remove member:', memberId);
}