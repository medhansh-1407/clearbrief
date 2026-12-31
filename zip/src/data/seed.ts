import type { AvatarKey, ProjectBrief, TeamInvite, TeamMember, VagueTermDefinition } from '../types';

export const ASSETS = {
  heroIllustration: '/src/assets/images/hero_chatbot_illustration_1798693745726.jpg',
  loginIllustration: '/src/assets/images/login_scope_illustration_1798693746585.jpg',
  avatarJordan: '/src/assets/images/avatar_jordan_1798693745505.jpg',
  avatarPriya: '/src/assets/images/avatar_priya_1798693746834.jpg',
  avatarMarcus: '/src/assets/images/avatar_marcus_1798693747022.jpg',
} as const;

export function getAvatarSrc(key: AvatarKey): string | null {
  switch (key) {
    case 'jordan':
      return ASSETS.avatarJordan;
    case 'priya':
      return ASSETS.avatarPriya;
    case 'marcus':
      return ASSETS.avatarMarcus;
    default:
      return null;
  }
}

export function getAvatarName(key: AvatarKey): string {
  switch (key) {
    case 'jordan':
      return 'Jordan Alvarez';
    case 'priya':
      return 'Priya Nair';
    case 'marcus':
      return 'Marcus Chen';
    default:
      return 'Team Member';
  }
}

export const VAGUE_TERMS: VagueTermDefinition[] = [
  {
    term: 'ASAP',
    severity: 'high',
    question: "When you say 'ASAP', do you mean:",
    options: [
      { label: '1 day', clarified: '1 business day rush turnaround', priority: 'high' },
      { label: '3 days', clarified: '3 business days', priority: 'medium' },
      { label: '1 week', clarified: '5 business days (1 week)', priority: 'low' },
    ],
  },
  {
    term: 'modern',
    severity: 'medium',
    question: "When you say 'modern', do you mean:",
    options: [
      { label: 'Minimalist SaaS', clarified: 'clean minimalist layout with high contrast', priority: 'low' },
      { label: 'Bold editorial', clarified: 'editorial typography with feature imagery', priority: 'medium' },
      { label: 'Match brand kit', clarified: 'strict alignment to existing design tokens', priority: 'low' },
    ],
  },
  {
    term: 'simple',
    severity: 'medium',
    question: "When you say 'simple', do you mean:",
    options: [
      { label: '1 page only', clarified: 'single-page flow (hero, 3 features, signup)', priority: 'low' },
      { label: '3 core views', clarified: '3 linked pages without custom CMS', priority: 'medium' },
      { label: 'MVP wireframe', clarified: 'low-friction launch without animations', priority: 'low' },
    ],
  },
  {
    term: 'fast',
    severity: 'medium',
    question: "When you say 'fast', do you mean:",
    options: [
      { label: 'Sub-1s LCP', clarified: 'sub-1s load with static edge caching', priority: 'high' },
      { label: 'Sub-2s load', clarified: 'sub-2s mobile load targets & WCAG AA', priority: 'low' },
      { label: 'Quick build', clarified: 'shipped using prebuilt components', priority: 'medium' },
    ],
  },
  {
    term: 'mobile',
    severity: 'medium',
    question: "When you say 'mobile', do you mean:",
    options: [
      { label: '390px responsive', clarified: 'mobile-first responsive from 390px+', priority: 'low' },
      { label: 'iOS + Android', clarified: 'native-feeling PWA installable experience', priority: 'medium' },
      { label: 'Desktop + tablet', clarified: 'tablet & desktop with basic mobile wrap', priority: 'low' },
    ],
  },
];

export const INITIAL_WORKSPACE_ID = 'northstar-studio';

export const SEED_MEMBERS: TeamMember[] = [
  {
    id: 'member-jordan',
    uid: 'seed-jordan',
    displayName: 'Jordan Alvarez',
    email: 'jordan@northstarstudio.co',
    role: 'Admin',
    avatarKey: 'jordan',
    isCurrentUser: true,
  },
  {
    id: 'member-priya',
    uid: 'seed-priya',
    displayName: 'Priya Nair',
    email: 'priya@northstarstudio.co',
    role: 'Member',
    avatarKey: 'priya',
  },
  {
    id: 'member-marcus',
    uid: 'seed-marcus',
    displayName: 'Marcus Chen',
    email: 'marcus@northstarstudio.co',
    role: 'Member',
    avatarKey: 'marcus',
  },
];

export const SEED_INVITES: TeamInvite[] = [
  {
    id: 'invite-alex',
    workspaceId: INITIAL_WORKSPACE_ID,
    email: 'alex@northstarstudio.co',
    role: 'Member',
    invitedBy: 'seed-jordan',
    status: 'pending',
    expiresAtLabel: 'Invite expires in 7 days',
  },
];

export const SEED_PROJECTS: ProjectBrief[] = [
  {
    id: 'fintech-saas-landing-page',
    workspaceId: INITIAL_WORKSPACE_ID,
    ownerId: 'seed-jordan',
    title: 'Fintech SaaS Landing Page',
    status: 'In Progress',
    dateLabel: 'Dec 30, 2026',
    originalRequest:
      'Hey team, we need a modern, simple, fast, mobile landing page for our Q1 launch. Ideally ready ASAP—maybe 2-3 weeks?',
    clientHearSummary:
      'We will deliver a responsive 1-page launch site (hero, 3 feature blocks, signup form) meeting WCAG AA & sub-2s load targets, with final handoff in 10 business days from kickoff.',
    initialTimeline: '2-3 weeks',
    agreedTimeline: '10 business days',
    emailDraft: `Hi Alex,

Thanks for sending over the Q1 launch request. To make sure we hit your launch window with zero surprises, here is our confirmed scope:

• Deliverable: Responsive 1-page launch site (Hero, 3 feature blocks, signup form)
• Timeline: Initially said 2-3 weeks → now agreed: 10 business days from kickoff
• Performance: Mobile-first (390px+) and WCAG AA compliant

Reply "Confirmed" or lock the receipt below so we can start right away.`,
    sha256Hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    locked: false,
    lockedAtLabel: '',
    skipWarningCount: 0,
    assignedMemberKeys: ['jordan', 'priya', 'marcus'],
    resolvedTerms: {
      modern: 'clean minimalist layout with high contrast',
      simple: 'single-page flow (hero, 3 features, signup)',
      fast: 'sub-2s mobile load targets & WCAG AA',
      mobile: 'mobile-first responsive from 390px+',
    },
    attachmentNames: ['q1-launch-milestones.pdf (248 KB)'],
    rounds: [
      {
        id: 'round-2',
        projectId: 'fintech-saas-landing-page',
        workspaceId: INITIAL_WORKSPACE_ID,
        authorId: 'seed-jordan',
        roundNumber: 2,
        authorName: 'Jordan Alvarez',
        timeLabel: 'Dec 30, 2026 · 2:14 PM',
        summary: 'Resolved "ASAP" → Initially said 2-3 weeks → now agreed: 10 business days from kickoff.',
      },
      {
        id: 'round-1',
        projectId: 'fintech-saas-landing-page',
        workspaceId: INITIAL_WORKSPACE_ID,
        authorId: 'seed-priya',
        roundNumber: 1,
        authorName: 'Priya Nair',
        timeLabel: 'Dec 30, 2026 · 1:40 PM',
        summary: 'Clarified "modern, simple, fast, mobile" → 1-page responsive layout (390px+), sub-2s load, WCAG AA.',
      },
    ],
  },
  {
    id: 'client-portal-onboarding',
    workspaceId: INITIAL_WORKSPACE_ID,
    ownerId: 'seed-jordan',
    title: 'Client Portal Onboarding',
    status: 'New',
    dateLabel: 'Dec 28, 2026',
    originalRequest:
      'Can we build a simple, fast onboarding checklist inside the client portal? Needs to work on mobile and go live ASAP.',
    clientHearSummary:
      'We will scope a 3-step onboarding checklist (account verification, brand asset upload, kickoff scheduler) optimized for 390px+ mobile viewports, with initial delivery timeline to be locked.',
    initialTimeline: 'ASAP (unspecified)',
    agreedTimeline: 'Pending clarification',
    emailDraft: `Hi Maya,

Before we kick off the Client Portal Onboarding build, could you confirm two quick details so we protect your launch date?

• Scope: 3-step onboarding checklist (verification, asset upload, kickoff calendar)
• Target timeline: Initially said ASAP — please confirm whether 1 week or 10 business days fits your rollout
• Device support: Mobile-first responsive web (390px+)

Reply with your preferred option or lock the receipt once approved.`,
    sha256Hash: '',
    locked: false,
    lockedAtLabel: '',
    skipWarningCount: 0,
    assignedMemberKeys: ['jordan', 'marcus'],
    resolvedTerms: {
      mobile: 'mobile-first responsive from 390px+',
    },
    attachmentNames: [],
    rounds: [
      {
        id: 'round-cp-1',
        projectId: 'client-portal-onboarding',
        workspaceId: INITIAL_WORKSPACE_ID,
        authorId: 'seed-marcus',
        roundNumber: 1,
        authorName: 'Marcus Chen',
        timeLabel: 'Dec 28, 2026 · 4:05 PM',
        summary: 'Flagged "ASAP" and "simple" for forced-choice client confirmation before kickoff.',
      },
    ],
  },
  {
    id: 'q1-mobile-checkout-audit',
    workspaceId: INITIAL_WORKSPACE_ID,
    ownerId: 'seed-jordan',
    title: 'Q1 Mobile Checkout Audit',
    status: 'Completed',
    dateLabel: 'Dec 21, 2026',
    originalRequest:
      'We want a modern review of our mobile checkout flow so it feels fast and simple for returning buyers. Need feedback ASAP before holiday freeze.',
    clientHearSummary:
      'Completed a 14-point usability and Core Web Vitals audit across iOS Safari and Android Chrome (390px viewport), delivered as a prioritized PDF roadmap within 5 business days.',
    initialTimeline: 'Before holiday freeze',
    agreedTimeline: '5 business days',
    emailDraft: `Hi David,

Here is the locked summary for the Q1 Mobile Checkout Audit:

• Deliverable: 14-point mobile UX & speed audit with annotated screenshots
• Timeline: Initially said before holiday freeze → delivered in 5 business days
• Status: Signed off and locked with SHA-256 verification receipt below.

Let us know when your engineering team is ready for phase two implementation.`,
    sha256Hash: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
    locked: true,
    lockedAtLabel: 'Dec 21, 2026 · 5:22 PM',
    skipWarningCount: 0,
    assignedMemberKeys: ['priya'],
    resolvedTerms: {
      modern: 'benchmark against top 3 fintech checkout flows',
      fast: 'sub-2s mobile load targets & WCAG AA',
      simple: 'single-page flow (hero, 3 features, signup)',
      mobile: 'mobile-first responsive from 390px+',
    },
    attachmentNames: ['checkout-audit-findings.pdf (1.4 MB)'],
    rounds: [
      {
        id: 'round-mc-2',
        projectId: 'q1-mobile-checkout-audit',
        workspaceId: INITIAL_WORKSPACE_ID,
        authorId: 'seed-priya',
        roundNumber: 2,
        authorName: 'Priya Nair',
        timeLabel: 'Dec 21, 2026 · 5:22 PM',
        summary: 'Agreement locked and SHA-256 receipt issued for 5 business day audit scope.',
      },
      {
        id: 'round-mc-1',
        projectId: 'q1-mobile-checkout-audit',
        workspaceId: INITIAL_WORKSPACE_ID,
        authorId: 'seed-priya',
        roundNumber: 1,
        authorName: 'Priya Nair',
        timeLabel: 'Dec 18, 2026 · 10:15 AM',
        summary: 'Scoped audit targets to iOS Safari & Android Chrome checkout conversion steps.',
      },
    ],
  },
];
