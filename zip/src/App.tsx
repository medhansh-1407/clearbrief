import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { CheckCircle2 } from 'lucide-react';
import {
  INITIAL_WORKSPACE_ID,
  SEED_INVITES,
  SEED_MEMBERS,
  SEED_PROJECTS,
} from './data/seed';
import { auth, googleProvider } from './firebase';
import {
  addInviteDoc,
  addRoundDoc,
  bootstrapUserWorkspace,
  createProjectDoc,
  deleteUserAccountDoc,
  lockProjectAgreementDoc,
  removeMemberDoc,
  saveUserProfile,
  updateProjectFields,
} from './services/firestoreService';
import type {
  AppRoute,
  ClarificationRound,
  MemberRole,
  ProjectBrief,
  TeamInvite,
  TeamMember,
  UserProfile,
} from './types';
import { formatShortDate, formatTimeStamp, safeSlug } from './utils/crypto';
import { ErrorBoundary } from './components/ErrorBoundary';
import { NewBriefModal } from './components/NewBriefModal';
import { Sidebar } from './components/Sidebar';
import { TeamMembersModal } from './components/TeamMembersModal';
import { DashboardScreen } from './screens/DashboardScreen';
import { LandingScreen } from './screens/LandingScreen';
import { LoginScreen } from './screens/LoginScreen';
import { ProjectViewScreen } from './screens/ProjectViewScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { SignupScreen } from './screens/SignupScreen';

const DEFAULT_PROFILE: UserProfile = {
  uid: 'seed-jordan',
  displayName: 'Jordan Alvarez',
  email: 'jordan@northstarstudio.co',
  company: 'Northstar Digital Studio',
  theme: 'light',
  defaultPreset: 'Agency Standard (ASAP, modern, simple, fast)',
  autoLockTimer: '48 hours after client approval',
  workspaceId: INITIAL_WORKSPACE_ID,
};

function ClearBriefApp() {
  const [route, setRoute] = useState<AppRoute>('landing');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem('clearbrief-theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  // Firebase auth state
  const [authReady, setAuthReady] = useState(false);
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [workspaceLoading, setWorkspaceLoading] = useState(false);

  // Domain state (synced to Firestore when signed in via Google, otherwise local session)
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [members, setMembers] = useState<TeamMember[]>(SEED_MEMBERS);
  const [invites, setInvites] = useState<TeamInvite[]>(SEED_INVITES);
  const [projects, setProjects] = useState<ProjectBrief[]>(SEED_PROJECTS);
  const [activeProjectId, setActiveProjectId] = useState<string>(SEED_PROJECTS[0].id);

  // Modals & toast
  const [teamModalOpen, setTeamModalOpen] = useState(false);
  const [newBriefModalOpen, setNewBriefModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const isCloudSynced = Boolean(authReady && fbUser && fbUser.emailVerified);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Apply class-based dark mode on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('clearbrief-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFbUser(user);
      setAuthReady(true);

      if (user && user.emailVerified) {
        setWorkspaceLoading(true);
        try {
          const data = await bootstrapUserWorkspace(user);
          setProfile(data.profile);
          setTheme(data.profile.theme);
          setMembers(data.members.length > 0 ? data.members : SEED_MEMBERS);
          setInvites(data.invites);
          if (data.projects.length > 0) {
            setProjects(data.projects);
            setActiveProjectId(data.projects[0].id);
          }
          setRoute((prev) =>
            prev === 'landing' || prev === 'login' || prev === 'signup' ? 'dashboard' : prev
          );
        } catch (err) {
          console.error('Failed to load Firestore workspace:', err);
          showToast('Signed in locally — cloud sync hit a permission issue.');
        } finally {
          setWorkspaceLoading(false);
        }
      }
    });

    return () => unsubscribe();
  }, [showToast]);

  const activeProject = useMemo(() => {
    return projects.find((p) => p.id === activeProjectId) || projects[0];
  }, [projects, activeProjectId]);

  const handleToggleTheme = async () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    setProfile((prev) => ({ ...prev, theme: nextTheme }));
    if (isCloudSynced) {
      await saveUserProfile({ ...profile, theme: nextTheme });
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in with Google.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in could not complete.';
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Sign-in popup was closed before finishing.');
      } else if (msg.includes('popup-blocked')) {
        setAuthError('Popup was blocked by the browser. Allow popups or use the Sign In button for a local preview.');
      } else {
        setAuthError(msg.slice(0, 180));
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleEmailSignIn = (email: string) => {
    setAuthError('');
    setProfile((prev) => ({
      ...prev,
      email,
      displayName: email.startsWith('jordan') ? 'Jordan Alvarez' : email.split('@')[0],
    }));
    setRoute('dashboard');
    showToast('Entered workspace session.');
  };

  const handleCreateAccount = (payload: { name: string; email: string; company: string }) => {
    setAuthError('');
    setProfile((prev) => ({
      ...prev,
      displayName: payload.name,
      email: payload.email,
      company: payload.company,
    }));
    setMembers((prev) =>
      prev.map((m) =>
        m.isCurrentUser ? { ...m, displayName: payload.name, email: payload.email } : m
      )
    );
    setRoute('dashboard');
    showToast('Workspace ready. Connect Google anytime to sync across devices.');
  };

  const handleUpdateProject = async (
    updates: Partial<ProjectBrief>,
    roundSummary?: string
  ) => {
    if (!activeProject) return;
    const projectId = activeProject.id;

    let newRound: ClarificationRound | null = null;
    if (roundSummary) {
      const nextNum =
        activeProject.rounds.reduce((max, r) => Math.max(max, r.roundNumber), 0) + 1;
      newRound = {
        id: `round-${Date.now()}`,
        projectId,
        workspaceId: profile.workspaceId,
        authorId: isCloudSynced && fbUser ? fbUser.uid : profile.uid,
        roundNumber: nextNum,
        authorName: profile.displayName,
        timeLabel: formatTimeStamp(),
        summary: roundSummary,
      };
    }

    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? {
              ...p,
              ...updates,
              rounds: newRound ? [newRound, ...p.rounds] : p.rounds,
            }
          : p
      )
    );

    if (isCloudSynced) {
      const firestoreUpdates: Parameters<typeof updateProjectFields>[2] = {};
      if (updates.title !== undefined) firestoreUpdates.title = updates.title;
      if (updates.status !== undefined) firestoreUpdates.status = updates.status;
      if (updates.originalRequest !== undefined)
        firestoreUpdates.originalRequest = updates.originalRequest;
      if (updates.clientHearSummary !== undefined)
        firestoreUpdates.clientHearSummary = updates.clientHearSummary;
      if (updates.initialTimeline !== undefined)
        firestoreUpdates.initialTimeline = updates.initialTimeline;
      if (updates.agreedTimeline !== undefined)
        firestoreUpdates.agreedTimeline = updates.agreedTimeline;
      if (updates.emailDraft !== undefined) firestoreUpdates.emailDraft = updates.emailDraft;
      if (updates.skipWarningCount !== undefined)
        firestoreUpdates.skipWarningCount = updates.skipWarningCount;
      if (updates.assignedMemberKeys !== undefined)
        firestoreUpdates.assignedMemberKeys = updates.assignedMemberKeys;
      if (updates.resolvedTerms !== undefined)
        firestoreUpdates.resolvedTerms = updates.resolvedTerms;
      if (updates.attachmentNames !== undefined)
        firestoreUpdates.attachmentNames = updates.attachmentNames;

      await updateProjectFields(profile.workspaceId, projectId, firestoreUpdates);
      if (newRound) {
        await addRoundDoc(newRound);
      }
    }
  };

  const handleLockAgreement = async (sha256Hash: string, lockedAtLabel: string) => {
    if (!activeProject) return;
    const projectId = activeProject.id;
    const lockRound: ClarificationRound = {
      id: `round-lock-${Date.now()}`,
      projectId,
      workspaceId: profile.workspaceId,
      authorId: isCloudSynced && fbUser ? fbUser.uid : profile.uid,
      roundNumber: activeProject.rounds.reduce((max, r) => Math.max(max, r.roundNumber), 0) + 1,
      authorName: profile.displayName,
      timeLabel: lockedAtLabel,
      summary: `Agreement locked with SHA-256 verification hash (${sha256Hash.slice(0, 12)}…).`,
    };

    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? {
              ...p,
              locked: true,
              status: 'Completed',
              sha256Hash,
              lockedAtLabel,
              rounds: [lockRound, ...p.rounds],
            }
          : p
      )
    );

    if (isCloudSynced) {
      await lockProjectAgreementDoc(profile.workspaceId, projectId, {
        sha256Hash,
        lockedAtLabel,
        agreedTimeline: activeProject.agreedTimeline,
        emailDraft: activeProject.emailDraft,
      });
      await addRoundDoc(lockRound);
    }
  };

  const handleCreateBrief = async (payload: {
    title: string;
    originalRequest: string;
    initialTimeline: string;
  }) => {
    const newId = `${safeSlug(payload.title)}-${Date.now().toString(36)}`;
    const newProject: ProjectBrief = {
      id: newId,
      workspaceId: profile.workspaceId,
      ownerId: isCloudSynced && fbUser ? fbUser.uid : profile.uid,
      title: payload.title,
      status: 'New',
      dateLabel: formatShortDate(),
      originalRequest: payload.originalRequest,
      clientHearSummary:
        'Pending forced-choice clarification. Select each highlighted vague term below to generate a concrete client-facing commitment.',
      initialTimeline: payload.initialTimeline,
      agreedTimeline: 'Pending clarification',
      emailDraft: `Hi there,\n\nThanks for sending over "${payload.title}". Before we kick off, could you confirm our clarified scope details?\n\n• Timeline: Initially said ${payload.initialTimeline} → awaiting final confirmation\n• Scope: Clear deliverables to be locked once terms are confirmed\n\nReply "Confirmed" so we can start right away.`,
      sha256Hash: '',
      locked: false,
      lockedAtLabel: '',
      skipWarningCount: 0,
      assignedMemberKeys: ['jordan'],
      resolvedTerms: {},
      attachmentNames: [],
      rounds: [
        {
          id: `round-init-${Date.now()}`,
          projectId: newId,
          workspaceId: profile.workspaceId,
          authorId: isCloudSynced && fbUser ? fbUser.uid : profile.uid,
          roundNumber: 1,
          authorName: profile.displayName,
          timeLabel: formatTimeStamp(),
          summary: `Created brief and flagged ambiguous terms for "${payload.title}".`,
        },
      ],
    };

    setProjects((prev) => [newProject, ...prev]);
    setActiveProjectId(newId);
    setRoute('dashboard');
    showToast(`Created "${payload.title}".`);

    if (isCloudSynced) {
      await createProjectDoc(newProject);
      await addRoundDoc(newProject.rounds[0]);
    }
  };

  const handleInviteMember = async (email: string, role: MemberRole) => {
    if (isCloudSynced && fbUser) {
      const created = await addInviteDoc(profile.workspaceId, fbUser.uid, email, role);
      setInvites((prev) => [created, ...prev]);
    } else {
      const localInvite: TeamInvite = {
        id: `inv-${Date.now()}`,
        workspaceId: profile.workspaceId,
        email,
        role,
        invitedBy: profile.uid,
        status: 'pending',
        expiresAtLabel: 'Invite expires in 7 days',
      };
      setInvites((prev) => [localInvite, ...prev]);
    }
    showToast(`Invite sent to ${email}.`);
  };

  const handleRemoveMember = async (memberId: string) => {
    const target = members.find((m) => m.id === memberId);
    setMembers((prev) => prev.filter((m) => m.id !== memberId));
    if (isCloudSynced) {
      await removeMemberDoc(profile.workspaceId, memberId);
    }
    showToast(target ? `Removed ${target.displayName}.` : 'Member removed.');
  };

  const handleSaveProfile = async (updated: UserProfile) => {
    setProfile(updated);
    setMembers((prev) =>
      prev.map((m) =>
        m.isCurrentUser ? { ...m, displayName: updated.displayName, email: updated.email } : m
      )
    );
    if (isCloudSynced) {
      await saveUserProfile(updated);
    }
  };

  const handleDeleteAccount = async () => {
    if (isCloudSynced && fbUser) {
      await deleteUserAccountDoc(fbUser.uid);
      await signOut(auth);
    }
    setProfile(DEFAULT_PROFILE);
    setProjects(SEED_PROJECTS);
    setActiveProjectId(SEED_PROJECTS[0].id);
    setRoute('landing');
    showToast('Account data removed.');
  };

  const handleLeaveTeam = () => {
    showToast('You are the workspace Admin. Transfer ownership before leaving.');
  };

  const renderContent = () => {
    if (route === 'landing') {
      return (
        <LandingScreen
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onGetStarted={() => setRoute('signup')}
          onSignIn={() => setRoute('login')}
          onEnterDemo={() => setRoute('dashboard')}
        />
      );
    }

    if (route === 'login') {
      return (
        <LoginScreen
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onGoToLanding={() => setRoute('landing')}
          onGoToSignup={() => setRoute('signup')}
          onEmailSignIn={handleEmailSignIn}
          onGoogleSignIn={handleGoogleSignIn}
          authBusy={authBusy}
          authError={authError}
        />
      );
    }

    if (route === 'signup') {
      return (
        <SignupScreen
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onGoToLanding={() => setRoute('landing')}
          onGoToLogin={() => setRoute('login')}
          onCreateAccount={handleCreateAccount}
          onGoogleSignIn={handleGoogleSignIn}
          authBusy={authBusy}
          authError={authError}
        />
      );
    }

    if (workspaceLoading) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-light-surface dark:bg-dark-surface p-6">
          <p className="text-sm font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Loading your ClearBrief workspace...
          </p>
        </div>
      );
    }

    return (
      <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
        <Sidebar
          route={route}
          projects={projects}
          activeProjectId={activeProject?.id || ''}
          onSelectProject={(id, targetRoute) => {
            setActiveProjectId(id);
            if (targetRoute) setRoute(targetRoute);
          }}
          onNavigate={setRoute}
          onOpenTeam={() => setTeamModalOpen(true)}
          onNewBrief={() => setNewBriefModalOpen(true)}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          isCloudSynced={isCloudSynced}
          userEmail={fbUser?.email || profile.email}
        />

        {route === 'dashboard' && activeProject && (
          <DashboardScreen
            project={activeProject}
            onUpdateProject={handleUpdateProject}
            onLockAgreement={handleLockAgreement}
            onOpenProjectView={() => setRoute('project')}
            onToast={showToast}
          />
        )}

        {route === 'project' && activeProject && (
          <ProjectViewScreen
            project={activeProject}
            onEditInStudio={() => setRoute('dashboard')}
            onToast={showToast}
          />
        )}

        {route === 'settings' && (
          <SettingsScreen
            profile={profile}
            projects={projects}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            onSaveProfile={handleSaveProfile}
            onOpenTeam={() => setTeamModalOpen(true)}
            onLeaveTeam={handleLeaveTeam}
            onDeleteAccount={handleDeleteAccount}
            onToast={showToast}
          />
        )}

        <TeamMembersModal
          open={teamModalOpen}
          onClose={() => setTeamModalOpen(false)}
          members={members}
          invites={invites}
          onInvite={handleInviteMember}
          onRemoveMember={handleRemoveMember}
        />

        <NewBriefModal
          open={newBriefModalOpen}
          onClose={() => setNewBriefModalOpen(false)}
          onCreate={handleCreateBrief}
        />
      </div>
    );
  };

  return (
    <>
      {renderContent()}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-[60] inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-light-inverse-surface dark:bg-dark-inverse-surface text-light-inverse-on-surface dark:text-dark-inverse-on-surface text-sm font-semibold shadow-lg max-w-sm"
        >
          <CheckCircle2 className="w-4 h-4 text-priority-low shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ClearBriefApp />
    </ErrorBoundary>
  );
}
