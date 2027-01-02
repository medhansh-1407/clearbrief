// ClearBrief Frontend Application
// Vanilla JS implementation with Stitch design

const API_BASE = '/api';

// Global state
let state = {
  projects: [],
  activeProject: null,
  currentRoute: 'landing',
  theme: 'light',
  historyOpen: true,
  currentTermIndex: 0,
  activeTermIndex: 0,
  selectedOptions: {},
  userKeywords: {},
  currentDiscussionRound: 1,
  userId: 'current-user',
  editingOriginal: false,
  originalDraft: ''
};

// Vague terms and options - loaded from /api/seed, fallback to defaults
let VAGUE_TERMS = [
  { term: 'ASAP', severity: 'high' },
  { term: 'modern', severity: 'medium' },
  { term: 'simple', severity: 'medium' },
  { term: 'fast', severity: 'medium' },
  { term: 'mobile', severity: 'medium' }
];

let DEFAULT_OPTIONS = {
  ASAP: [
    { label: '1 day', clarified: '1 business day rush turnaround', priority: 'high' },
    { label: '3 days', clarified: '3 business days', priority: 'medium' },
    { label: '1 week', clarified: '5 business days (1 week)', priority: 'low' }
  ],
  MODERN: [
    { label: 'Minimalist SaaS', clarified: 'clean minimalist layout with high contrast', priority: 'low' },
    { label: 'Bold editorial', clarified: 'editorial typography with feature imagery', priority: 'medium' },
    { label: 'Match brand kit', clarified: 'strict alignment to existing design tokens', priority: 'low' }
  ],
  SIMPLE: [
    { label: '1 page only', clarified: 'single-page flow (hero, 3 features, signup)', priority: 'low' },
    { label: '3 core views', clarified: '3 linked pages without custom CMS', priority: 'medium' },
    { label: 'MVP wireframe', clarified: 'low-friction launch without animations', priority: 'low' }
  ],
  FAST: [
    { label: 'Sub-1s LCP', clarified: 'sub-1s load with static edge caching', priority: 'high' },
    { label: 'Sub-2s load', clarified: 'sub-2s mobile load targets & WCAG AA', priority: 'low' },
    { label: 'Quick build', clarified: 'shipped using prebuilt components', priority: 'medium' }
  ],
  MOBILE: [
    { label: '390px responsive', clarified: 'mobile-first responsive from 390px+', priority: 'low' },
    { label: 'iOS + Android', clarified: 'native-feeling PWA installable experience', priority: 'medium' },
    { label: 'Desktop + tablet', clarified: 'tablet & desktop with basic mobile wrap', priority: 'low' }
  ]
};

async function loadSeedData() {
  try {
    const res = await fetch(`${API_BASE}/seed`);
    const data = await res.json();
    if (data.VAGUE_TERMS) VAGUE_TERMS = data.VAGUE_TERMS;
    if (data.DEFAULT_OPTIONS) DEFAULT_OPTIONS = data.DEFAULT_OPTIONS;
  } catch (e) {
    console.warn('Using fallback seed data');
  }
}

// Utility functions
function $(selector) { return document.querySelector(selector); }
function $$(selector) { return document.querySelectorAll(selector); }
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
function formatDate(date) {
  if (!date) return '';
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function formatTime(date) {
  if (!date) return '';
  return new Date(date).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

async function computeSha256(input) {
  try {
    const res = await fetch(`${API_BASE}/hash`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ payload: input })
    });
    const data = await res.json();
    return data.hash;
  } catch (err) {
    console.error('Hash generation failed:', err);
    // Fallback: simple hash for offline display
    let h = 0;
    if (input.length === 0) return '0'.repeat(64);
    const simpleHash = input.split('').reduce((a, c) => {
      return ((a << 5) - a + c.charCodeAt(0)) & 0xffffffff;
    }, 0);
    return 'sha256_' + simpleHash.toString(16).padStart(64, '0');
  }
}

function levenshteinDistance(a, b) {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;
  const matrix = Array(a.length + 1).fill(null).map(() => Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) matrix[i][0] = i;
  for (let j = 0; j <= b.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(matrix[i - 1][j] + 1, matrix[i][j - 1] + 1, matrix[i - 1][j - 1] + cost);
    }
  }
  return matrix[a.length][b.length];
}

function findDetectedTerms(text) {
  if (!text || typeof text !== 'string') return [VAGUE_TERMS[0]];
  const lower = text.toLowerCase();
  const detected = [];

  for (const termDef of VAGUE_TERMS) {
    if (lower.includes(termDef.term.toLowerCase())) {
      detected.push(termDef);
    }
  }

  // Fuzzy matching with Levenshtein distance < 2
  if (detected.length === 0) {
    for (const termDef of VAGUE_TERMS) {
      // Simple Levenshtein for short strings
      const a = lower;
      const b = termDef.term.toLowerCase();
      if (a === b) {
        detected.push(termDef);
        continue;
      }
      if (Math.abs(a.length - b.length) >= 2) continue;
      // Quick check: only run full Levenshtein if strings are similar length
      let dist = levenshteinDistance(a, b);
      if (dist < 2) {
        detected.push({ ...termDef, fuzzy: true });
      }
    }
  }

  return detected.length > 0 ? detected : [VAGUE_TERMS[0]];
}

function getTermOptions(term) {
  if (!term || typeof term !== 'string') return [];
  const key = term.toUpperCase();
  return DEFAULT_OPTIONS[key] || [];
}

function generateQuestion(term) {
  if (!term || typeof term !== 'string') return 'When you clarify this term, do you mean:';
  const key = term.toUpperCase();
  const questions = {
    ASAP: "When you say 'ASAP', do you mean:",
    MODERN: "When you say 'modern', do you mean:",
    SIMPLE: "When you say 'simple', do you mean:",
    FAST: "When you say 'fast', do you mean:",
    MOBILE: "When you say 'mobile', do you mean:"
  };
  return questions[key] || `When you say '${term}', do you mean:`;
}

// Check if user has stored meaning for this term
function hasUserMeaning(term) {
  return state.userKeywords && state.userKeywords[term] ? state.userKeywords[term] : null;
}

// Load project data from backend
async function loadProjectData() {
  if (!state.activeProject || !state.activeProject.id) return;

  try {
    const discussions = await apiRequest(`/discussions/${state.activeProject.id}`);
    const agreement = await apiRequest(`/agreements/${state.activeProject.id}/diff`);

    state.activeProject.rounds = discussions.map(d => ({
      roundNumber: d.round,
      authorName: d.userSelections ? 'User' : 'Client',
      timeLabel: d.createdAt,
      summary: d.aiInterpretation
    }));

    if (agreement.discrepancies) {
      state.activeProject.discrepancies = agreement.discrepancies;
    }

    if (agreement.finalHash) {
      state.activeProject.sha256Hash = agreement.finalHash;
      state.activeProject.locked = true;
    }
  } catch (e) {
    console.log('Could not load discussion data');
  }
}

// Create new project from request text
async function createProjectFromText(text, sender = 'anonymous') {
  const response = await apiRequest('/requests', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, sender: state.userId || sender })
  });

  const detectedTerms = response.detected_terms || [];

  state.activeProject = {
    id: response.id,
    title: 'New Project',
    originalRequest: text,
    initialTimeline: detectedTerms.find(t => t.term === 'ASAP') ? 'Pending' : 'Not specified',
    agreedTimeline: detectedTerms.find(t => t.term === 'ASAP') ? 'Pending' : 'Not specified',
    resolvedTerms: {},
    clientHearSummary: 'Awaiting clarification...',
    emailDraft: `Project Scope Agreement

Original Request:
${text}

Clarification Quiz:
[Pending]` ,
    rounds: [],
    status: 'new',
    skipWarningCount: 0,
    attachmentNames: [],
    composite_key: response.composite_key
  };

  // Update state for current term index
  state.currentTermIndex = 0;
  state.selectedOptions = {};
  state.currentDiscussionRound = 1;
}

// Build receipt payload
function buildReceiptPayload(project) {
  const roundsBlock = (project.rounds || [])
    .slice()
    .sort((a, b) => a.roundNumber - b.roundNumber)
    .map(r => `  Round ${r.roundNumber} (${r.authorName} · ${r.timeLabel}): ${r.summary}`)
    .join('\n');

  const termsBlock = Object.entries(project.resolvedTerms || {})
    .map(([term, def]) => `  - "${term}" -> ${def}`)
    .join('\n');

  return [
    'CLEARBRIEF — SCOPE AGREEMENT RECEIPT',
    '====================================',
    `Project: ${project.title || 'Untitled'}`,
    `Status: ${project.status || 'New'}`,
    `Created: ${project.dateLabel || new Date().toLocaleDateString()}`,
    `Locked At: ${project.lockedAtLabel || 'Pending Lock'}`,
    `SHA-256: ${project.sha256Hash || 'Computed on lock'}`,
    '',
    'ORIGINAL REQUEST',
    '----------------',
    project.originalRequest || '(No request recorded)',
    '',
    'CLARIFIED CLIENT STATEMENT',
    '--------------------------',
    project.clientHearSummary || 'Awaiting clarification...',
    '',
    'TIMELINE EVOLUTION',
    '------------------',
    `Initially said: ${project.initialTimeline || 'Not specified'} -> Agreed: ${project.agreedTimeline || 'Not specified'}`,
    '',
    'RESOLVED TERMS',
    '--------------',
    termsBlock || '  (None recorded yet)',
    '',
    'CONVERSATION ROUNDS',
    '-------------------',
    roundsBlock || '  (No rounds recorded yet)',
    '',
    'CLIENT EMAIL DRAFT',
    '------------------',
    project.emailDraft || '',
    '',
    'ATTACHMENTS',
    '-----------',
    (project.attachmentNames || []).length > 0
      ? project.attachmentNames.map(n => `  - ${n}`).join('\n')
      : '  (None)'
  ].join('\n');
}

function downloadTextFile(filename, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Toast notification
function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<span>${message}</span>`;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3000);
}

// Theme toggle
function toggleTheme() {
  state.theme = state.theme === 'light' ? 'dark' : 'light';
  document.documentElement.classList.toggle('dark', state.theme === 'dark');
}

// API calls
async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ message: 'Request failed' }));
    const error = new Error(errorData.error || errorData.message || 'Request failed');
    error.status = response.status;
    throw error;
  }
  return response.json();
}

async function loadSeedData() {
  try {
    const data = await apiRequest('/seed');
    showToast('Loaded seed data');
    return data;
  } catch (e) {
    console.log('Using local defaults');
    return {
      VAGUE_TERMS,
      DEFAULT_OPTIONS,
      SEED_MEMBERS: [
        { id: 'member-jordan', displayName: 'Jordan Alvarez', email: 'jordan@northstarstudio.co', role: 'Admin' },
        { id: 'member-priya', displayName: 'Priya Nair', email: 'priya@northstarstudio.co', role: 'Member' },
        { id: 'member-marcus', displayName: 'Marcus Chen', email: 'marcus@northstarstudio.co', role: 'Member' }
      ],
      SEED_PROJECTS: []
    };
  }
}

// Load user keywords from database
async function loadUserKeywords(userId) {
  try {
    const keywords = await apiRequest(`/users/${userId}/keywords`);
    state.userKeywords = {};
    keywords.keywords.forEach(k => {
      state.userKeywords[k.term] = k.meaning;
    });
    showToast('Loaded user keyword history');
  } catch (e) {
    console.log('No user keywords found');
  }
}

// Navigation
const ROUTES = {
  landing: '/',
  login: '/login',
  signup: '/signup',
  dashboard: '/dashboard',
  project: '/project',
  settings: '/settings'
};

function navigateToUrl(route, pushState = true) {
  const url = ROUTES[route] || '/';
  if (pushState && history.pushState) {
    history.pushState({ route }, '', url);
  }
}

async function loadProjects() {
  try {
    const endpoint = state.userId ? `/requests?userId=${state.userId}` : '/requests';
    const projects = await apiRequest(endpoint);
    state.projects = projects;
  } catch (e) {
    console.error('Failed to load projects:', e);
    state.projects = [];
  }
}

function navigate(route) {
  state.currentRoute = route;
  navigateToUrl(route, true);

  // Reset editing state when leaving dashboard
  if (route !== 'dashboard') {
    state.editingOriginal = false;
  }

  const app = $('main');
  app.innerHTML = '';

  switch (route) {
    case 'landing':
      app.appendChild(renderLanding());
      break;
    case 'login':
      app.appendChild(renderLogin());
      break;
    case 'signup':
      app.appendChild(renderSignup());
      break;
    case 'dashboard':
      if (state.activeProject) {
        app.appendChild(renderDashboard());
      } else {
        loadProjects().then(() => {
          app.innerHTML = '';
          app.appendChild(renderProjectList());
        });
      }
      break;
    case 'project':
      app.appendChild(renderProjectView());
      break;
    case 'settings':
      app.appendChild(renderSettings());
      break;
  }
}

// Handle browser back/forward button
window.addEventListener('popstate', (event) => {
  const route = event.state?.route || 'landing';
  state.currentRoute = route;

  // Reset editing state when leaving dashboard
  if (route !== 'dashboard') {
    state.editingOriginal = false;
  }

  const app = $('main');
  app.innerHTML = '';
  switch (route) {
    case 'landing':
      app.appendChild(renderLanding());
      break;
    case 'login':
      app.appendChild(renderLogin());
      break;
    case 'signup':
      app.appendChild(renderSignup());
      break;
    case 'dashboard':
      if (state.activeProject) {
        app.appendChild(renderDashboard());
      } else {
        loadProjects().then(() => {
          app.innerHTML = '';
          app.appendChild(renderProjectList());
        });
      }
      break;
    case 'project':
      app.appendChild(renderProjectView());
      break;
    case 'settings':
      app.appendChild(renderSettings());
      break;
    default:
      navigate('landing');
  }
});

// Initialize routing on page load
window.addEventListener('DOMContentLoaded', async () => {
  // Load seed data from backend
  await loadSeedData();

  // Check URL for initial route
  const path = window.location.pathname;
  const routeMap = {
    '/': 'landing',
    '/login': 'login',
    '/signup': 'signup',
    '/dashboard': 'dashboard',
    '/project': 'project',
    '/settings': 'settings'
  };
  const initialRoute = routeMap[path] || 'landing';
  state.currentRoute = initialRoute;

  const main = document.createElement('main');
  main.id = 'main';
  document.body.appendChild(main);
  navigate(initialRoute);
});

// UI state helpers
window.setActiveTermIndex = function(idx) {
  state.activeTermIndex = idx;
  renderDashboard();
};

window.scrollToHowItWorks = function() {
  const section = document.getElementById('how-it-works');
  if (section) {
    section.scrollIntoView({ behavior: 'smooth' });
  }
};

window.openProject = async function(projectId) {
  try {
    const response = await apiRequest(`/requests/${projectId}`);
    const discussions = await apiRequest(`/discussions/${projectId}`);
    const diff = await apiRequest(`/agreements/${projectId}/diff`);

    state.activeProject = {
      id: response.id,
      title: response.text.substring(0, 50) + '...',
      originalRequest: response.text,
      initialTimeline: 'ASAP (unspecified)',
      agreedTimeline: diff?.finalHash ? 'Agreed' : 'Pending clarification',
      resolvedTerms: {},
      clientHearSummary: 'Awaiting clarification...',
      emailDraft: `Thanks for sending over this request. Before we kick off, could you confirm our clarified scope details?`,
      rounds: discussions.map(d => ({
        roundNumber: d.round,
        authorName: 'You',
        timeLabel: d.createdAt,
        summary: JSON.stringify(d.userSelections || {})
      })),
      status: diff?.finalHash ? 'Completed' : 'In Progress',
      skipWarningCount: 0,
      attachmentNames: [],
      composite_key: response.composite_key,
      sha256Hash: diff?.finalHash
    };

    state.currentTermIndex = 0;
    state.selectedOptions = {};
    state.currentDiscussionRound = (discussions?.length || 0) + 1;

    navigate('dashboard');
  } catch (e) {
    showToast('Error loading project: ' + e.message);
  }
};

window.setHistoryOpen = function(open) {
  state.historyOpen = open;
  renderDashboard();
};

window.setOtherModalOpen = function(open) {
  if (open) {
    // Create modal dynamically
    const modal = document.createElement('div');
    modal.id = 'other-modal';
    modal.className = 'fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-black/45 backdrop-blur-[2px]';
    modal.innerHTML = `
      <div role="dialog" aria-modal="true" aria-labelledby="other-modal-title" class="w-full max-w-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant shadow-xl p-gutter-xl flex flex-col gap-gutter-lg">
        <header class="flex items-start justify-between gap-gutter-md">
          <div>
            <h2 id="other-modal-title" class="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">Specify Custom Timeline</h2>
            <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">Define your exact &ldquo;${state.activeProject ? findDetectedTerms(state.activeProject.originalRequest)[state.activeTermIndex % findDetectedTerms(state.activeProject.originalRequest).length].term : 'term'}&rdquo; meaning and attach supporting context.</p>
          </div>
          <button type="button" onclick="setOtherModalOpen(false)" aria-label="Close dialog" class="inline-flex items-center justify-center w-8 h-8 rounded-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container">
            <span class="material-symbols-outlined text-title-md" aria-hidden="true">close</span>
          </button>
        </header>
        <div class="flex flex-col gap-gutter-lg">
          <label class="flex flex-col gap-gutter-xs">
            <span class="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">Custom definition</span>
            <textarea id="custom-definition-input" rows="3" placeholder="e.g., 10 business days after brand assets are delivered" class="w-full p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"></textarea>
          </label>
          <div class="border-2 border-dashed rounded-xl p-gutter-lg text-center flex flex-col items-center gap-gutter-xs cursor-pointer bg-light-surface-container-low dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary transition-colors" onclick="document.getElementById('file-input-other').click()">
            <span class="material-symbols-outlined text-headline-md text-light-primary dark:text-dark-primary" aria-hidden="true">upload_file</span>
            <p class="font-label text-label-md">Drag &amp; drop or click to browse</p>
            <p class="font-body text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">Supports .txt, .md, .png, .jpg, .pdf</p>
            <input id="file-input-other" type="file" multiple accept=".txt,.md,.png,.jpg,.jpeg,.pdf" class="hidden" onchange="handleOtherFileUpload(event)">
          </div>
        </div>
        <footer class="flex items-center justify-end gap-gutter-md pt-gutter-xs">
          <button type="button" onclick="setOtherModalOpen(false)" class="px-gutter-lg py-gutter-sm rounded-lg border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg">Cancel</button>
          <button type="button" onclick="saveOtherModal()" class="px-gutter-lg py-gutter-sm rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:bg-light-primary-container">Save Selection</button>
        </footer>
      </div>
    `;
    document.body.appendChild(modal);
  } else {
    const modal = document.getElementById('other-modal');
    if (modal) modal.remove();
  }
};

window.openLockDialog = async function() {
  const modal = document.createElement('div');
  modal.id = 'lock-modal';
  modal.className = 'fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-black/45 backdrop-blur-[2px]';
  const payload = buildReceiptPayload(state.activeProject);
  const hash = await computeSha256(payload);
  modal.innerHTML = `
    <div role="dialog" aria-modal="true" aria-labelledby="lock-modal-title" class="w-full max-w-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant shadow-xl p-gutter-xl flex flex-col gap-gutter-lg">
      <header class="flex items-start justify-between gap-gutter-md">
        <div>
          <h2 id="lock-modal-title" class="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">Lock Scope Agreement</h2>
          <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">Summary &amp; SHA-256 verification receipt.</p>
        </div>
        <button type="button" onclick="openLockDialog()" aria-label="Close dialog" class="inline-flex items-center justify-center w-8 h-8 rounded-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container">
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">close</span>
        </button>
      </header>
      <div class="flex flex-col gap-gutter-md">
        <div class="p-gutter-md rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
          <p class="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-gutter-xs">SHA-256 Hash</p>
          <code class="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface break-all">${hash}</code>
        </div>
        <label class="inline-flex items-center gap-gutter-sm cursor-pointer">
          <input type="checkbox" checked id="generate-txt-checkbox" class="w-4 h-4 rounded border-light-outline-variant dark:border-dark-outline-variant text-light-primary focus:ring-light-primary">
          <span class="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">Generate TXT Receipt</span>
        </label>
        <div class="flex flex-wrap items-center gap-gutter-sm pt-gutter-xs">
          <button type="button" onclick="downloadReceipt()" class="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors">
            <span class="material-symbols-outlined text-title-md" aria-hidden="true">download</span>
            <span>Download .txt</span>
          </button>
          <button type="button" onclick="copyHashToClipboard()" class="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-lg border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors">
            <span class="material-symbols-outlined text-title-md" aria-hidden="true">content_copy</span>
            <span>Copy hash</span>
          </button>
        </div>
      </div>
      <footer class="flex items-center justify-between gap-gutter-md pt-gutter-xs">
        <button type="button" onclick="document.getElementById('lock-modal').remove()" class="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:underline">Skip with warning</button>
        <button type="button" onclick="lockAgreement()" class="px-gutter-xl py-gutter-md rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:bg-light-primary-container">Lock & Done</button>
      </footer>
    </div>
  `;
  document.body.appendChild(modal);
};

// Close modal on backdrop click
document.addEventListener('click', (e) => {
  if (e.target.id === 'other-modal') setOtherModalOpen(false);
  if (e.target.id === 'lock-modal') e.target.remove();
});

function handleOtherFileUpload(event) {
  const files = event.target.files;
  if (!files || files.length === 0) return;
  // Simple file upload handling - just show file names
  const input = event.target;
  console.log('Files selected:', Array.from(files).map(f => f.name));
}

// New Brief Modal
function openNewBriefModal() {
  const modal = document.createElement('div');
  modal.id = 'new-brief-modal';
  modal.className = 'fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-black/45 backdrop-blur-[2px]';
  modal.innerHTML = `
    <form role="dialog" aria-modal="true" aria-labelledby="new-brief-title" class="w-full max-w-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl shadow-xl p-gutter-xl flex flex-col gap-gutter-lg" onsubmit="createNewBrief(event)">
      <header class="flex items-start justify-between gap-gutter-md">
        <div>
          <h2 id="new-brief-title" class="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">New Client Brief</h2>
          <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">Paste a raw client message and ClearBrief will highlight vague terms automatically.</p>
        </div>
        <button type="button" onclick="closeNewBriefModal()" aria-label="Close dialog" class="inline-flex items-center justify-center w-8 h-8 rounded-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container">
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">close</span>
        </button>
      </header>
      <div class="flex flex-col gap-gutter-md">
        <label class="flex flex-col gap-gutter-xs">
          <span class="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">Project Title</span>
          <input type="text" id="new-brief-title-input" required placeholder="e.g., Q2 Pricing Page Redesign" class="w-full p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
        </label>
        <label class="flex flex-col gap-gutter-xs">
          <span class="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">Raw Client Request</span>
          <textarea id="new-brief-request-input" rows="4" required placeholder="We need a modern, simple, fast mobile pricing page ready ASAP..." class="w-full p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"></textarea>
        </label>
        <label class="flex flex-col gap-gutter-xs">
          <span class="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">Initial Timeline Mentioned</span>
          <input type="text" id="new-brief-timeline-input" placeholder="e.g., 2-3 weeks or ASAP" class="w-full p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
        </label>
      </div>
      <footer class="flex items-center justify-end gap-gutter-md pt-gutter-xs">
        <button type="button" onclick="closeNewBriefModal()" class="px-gutter-lg py-gutter-sm rounded-lg border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg">Cancel</button>
        <button type="submit" class="px-gutter-xl py-gutter-md rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:bg-light-primary-container">Create Brief</button>
      </footer>
    </form>
  `;
  document.body.appendChild(modal);
}

window.closeNewBriefModal = function() {
  const modal = document.getElementById('new-brief-modal');
  if (modal) modal.remove();
};

async function createNewBrief(event) {
  event.preventDefault();
  const title = document.getElementById('new-brief-title-input').value.trim();
  const requestText = document.getElementById('new-brief-request-input').value.trim();
  const initialTimeline = document.getElementById('new-brief-timeline-input').value.trim() || 'ASAP (unspecified)';

  if (!title || !requestText) return;

  const submitBtn = event.target.querySelector('button[type="submit"]');
  const originalText = submitBtn.textContent;
  submitBtn.textContent = 'Creating...';
  submitBtn.disabled = true;

  try {
    const response = await apiRequest('/requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: requestText, sender: state.userId || 'anonymous' })
    });

    state.activeProject = {
      id: response.id,
      title: title,
      originalRequest: requestText,
      initialTimeline: initialTimeline,
      agreedTimeline: 'Pending clarification',
      resolvedTerms: {},
      clientHearSummary: 'Awaiting clarification...',
      emailDraft: `Hi there,\n\nThanks for sending over "${title}". Before we kick off, could you confirm our clarified scope details?\n\n• Timeline: Initially said ${initialTimeline} → awaiting final confirmation\n• Scope: Clear deliverables to be locked once terms are confirmed\n\nReply "Confirmed" so we can start right away.`,
      rounds: [],
      status: 'New',
      skipWarningCount: 0,
      attachmentNames: [],
      composite_key: response.composite_key
    };

    state.currentTermIndex = 0;
    state.selectedOptions = {};
    state.currentDiscussionRound = 1;

    closeNewBriefModal();
    // Add to projects list
    state.projects.unshift({
      id: response.id,
      title: title,
      originalRequest: requestText,
      initialTimeline: initialTimeline,
      agreedTimeline: 'Pending clarification',
      status: 'New',
      dateLabel: new Date().toISOString()
    });
    navigate('dashboard');
    showToast(`Created "${title}"`);
  } catch (e) {
    showToast('Error creating brief: ' + e.message);
  } finally {
    submitBtn.textContent = originalText;
    submitBtn.disabled = false;
  }
}

async function copyHashToClipboard() {
  const hash = await computeSha256(buildReceiptPayload(state.activeProject));
  navigator.clipboard.writeText(hash).then(() => {
    showToast('SHA-256 hash copied to clipboard');
  }).catch(() => {
    showToast('Hash ready to copy manually');
  });
}

function saveOtherModal() {
  const input = document.getElementById('custom-definition-input');
  if (input && input.value.trim()) {
    const term = findDetectedTerms(state.activeProject.originalRequest)[state.activeTermIndex % findDetectedTerms(state.activeProject.originalRequest).length].term;
    applyClarification(input.value.trim(), input.value.trim());
    setOtherModalOpen(false);
  }
}

// ===== GLOBAL FUNCTIONS FOR EVENT HANDLERS =====

// Apply clarification - global scope
async function applyClarification(label, clarified) {
  const project = state.activeProject;
  if (!project || !project.originalRequest) return;

  const detectedTerms = findDetectedTerms(project.originalRequest);
  const currentTermIndex = typeof state.currentTermIndex === 'number' && !isNaN(state.currentTermIndex)
    ? state.currentTermIndex
    : 0;
  const currentTerm = detectedTerms[currentTermIndex % detectedTerms.length] || detectedTerms[0];
  const termStr = currentTerm?.term || 'ASAP';

  // Save user meaning if new
  if (!state.userKeywords[termStr]) {
    await apiRequest('/keywords', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: state.userId,
        term: termStr,
        meaning: clarified,
        source: 'quiz'
      })
    });
    state.userKeywords[termStr] = clarified;
  }

  state.selectedOptions = state.selectedOptions || {};
  state.selectedOptions[termStr] = label;

  const isTimeline = termStr.toLowerCase() === 'asap';
  const nextAgreed = isTimeline ? label : project.agreedTimeline;

  const resolvedTerms = { ...project.resolvedTerms, [termStr]: clarified };

  const nextClientHear = isTimeline
    ? `We will deliver a clear scoped build with final handoff in ${clarified} from kickoff.`
    : `We will deliver a scoped solution honoring ${Object.entries(resolvedTerms)
        .slice(0, 3)
        .map(([k, v]) => `${k}: ${v}`)
        .join(', ')}, targeting final delivery in ${project.agreedTimeline}.`;

  const updatedEmail = project.emailDraft.includes('Timeline:')
    ? project.emailDraft.replace(
        /• Timeline:.*/,
        `• Timeline: Initially said ${project.initialTimeline} → now agreed: ${nextAgreed}`
      )
    : project.emailDraft;

  await apiRequest('/agreements', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      requestId: project.id,
      hash: await computeSha256(buildReceiptPayload({ ...project, resolvedTerms, emailDraft: updatedEmail })),
      lockSummary: `Clarified "${termStr}" → ${label}`
    })
  });

  await createRound(state.currentDiscussionRound++, `Resolved "${termStr}" → ${label}`);

  // Update project state - ensure selectedOptions is on project
  state.activeProject.selectedOptions = state.activeProject.selectedOptions || {};
  state.activeProject.selectedOptions[termStr] = label;
  state.activeProject.rounds = [{ roundNumber: state.currentDiscussionRound, authorName: 'Current User', timeLabel: new Date().toLocaleString(), summary: `Resolved "${termStr}" → ${label}` }, ...state.activeProject.rounds];
  state.activeProject.resolvedTerms = resolvedTerms;
  state.activeProject.clientHearSummary = nextClientHear;
  state.activeProject.emailDraft = updatedEmail;
  state.activeProject.agreedTimeline = nextAgreed;
  state.activeProject.status = 'In Progress';

  showToast(`Clarified "${termStr}" as ${label}.`);
  renderDashboard(); // Re-render
}

// Skip with warning - global scope
async function skipWithWarning() {
  const project = state.activeProject;
  if (!project || !project.originalRequest) return;

  const detectedTerms = findDetectedTerms(project.originalRequest);
  const currentTermIndex = typeof state.currentTermIndex === 'number' && !isNaN(state.currentTermIndex)
    ? state.currentTermIndex
    : 0;
  const currentTerm = detectedTerms[currentTermIndex % detectedTerms.length] || detectedTerms[0];
  const termStr = currentTerm?.term || 'ASAP';

  state.selectedOptions = state.selectedOptions || {};
  state.selectedOptions[termStr] = 'skipped';

  await apiRequest('/discussions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      requestId: project.id,
      round: state.currentDiscussionRound++,
      userSelections: { [termStr]: 'skipped' },
      aiInterpretation: `Skipped "${termStr}" with warning — scope ambiguity remains open.`
    })
  });

  await createRound(state.currentDiscussionRound++, `Skipped "${termStr}" with warning`);

  showToast(`Skipped "${termStr}" with warning.`);
  renderDashboard();
}

// Helper: create discussion round
async function createRound(roundNum, summary) {
  const project = state.activeProject;
  await apiRequest('/discussions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      requestId: project.id,
      round: roundNum,
      userSelections: state.selectedOptions || {},
      aiInterpretation: summary
    })
  });
  await loadProjectData();
}

// Polish email
function polishEmail() {
  if (!state.activeProject) return;
  const textarea = document.querySelector('textarea[aria-label="Editable client email draft"]');
  if (textarea && textarea.readOnly) {
    // Make editable
    textarea.readOnly = false;
    textarea.focus();
    textarea.classList.remove('read-only:opacity-80');
    showToast('Editing email draft — click "Edit for client" again to save');
    // Change button to save mode
    const btn = document.querySelector('button[onclick="polishEmail()"]');
    if (btn) {
      btn.innerHTML = '<span class="material-symbols-outlined text-title-md" aria-hidden="true">save</span><span>Save email</span>';
      btn.onclick = () => saveEmailDraft(textarea);
    }
  } else {
    // Just do the timeline update
    let email = state.activeProject.emailDraft || '';
    if (email.includes('Timeline:')) {
      email = email.replace(/• Timeline:.*/, `• Timeline: Initially said ${state.activeProject.initialTimeline} → now agreed: ${state.activeProject.agreedTimeline}`);
      state.activeProject.emailDraft = email;
      if (textarea) textarea.value = email;
    }
    showToast('Email draft updated');
  }
}

function saveEmailDraft(textarea) {
  if (!state.activeProject) return;
  state.activeProject.emailDraft = textarea.value;
  textarea.readOnly = true;
  showToast('Email draft saved');
  // Restore button
  const btn = document.getElementById('polish-email-btn');
  if (btn) {
    btn.innerHTML = '<span class="material-symbols-outlined text-title-md" aria-hidden="true">tune</span><span>Edit for client</span>';
    btn.onclick = () => polishEmail();
  }
}

// Download receipt
function downloadReceipt() {
  if (!state.activeProject) return;
  const payload = buildReceiptPayload(state.activeProject);
  const content = `CLEARBRIEF — SCOPE AGREEMENT RECEIPT

${payload}

Generated: ${new Date().toISOString()}`;
  downloadTextFile(`${state.activeProject?.id || 'scope'}-receipt.txt`, content);
}

// View receipt
function viewReceipt() {
  if (!state.activeProject || !state.activeProject.locked) return;
  downloadReceipt();
}

// ===== RENDER FUNCTIONS =====

function renderLanding() {
  const div = document.createElement('div');
  div.className = 'min-h-screen flex flex-col justify-between bg-gradient-to-br from-light-surface via-light-surface-container-low to-light-surface-variant dark:from-dark-surface dark:via-dark-surface-container-low dark:to-dark-surface-container px-page-margin py-gutter-xl';
  div.innerHTML = `
    <!-- Top Bar -->
    <header class="w-full max-w-6xl mx-auto flex items-center justify-between gap-gutter-lg">
      <a href="#top" class="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-lg">
        <span class="inline-flex items-center justify-center w-9 h-9 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary">
          <span class="material-symbols-outlined text-title-lg" style="font-variation-settings: 'FILL' 1;" aria-hidden="true">bolt</span>
        </span>
        <span class="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">ClearBrief</span>
      </a>
      <div class="flex items-center gap-gutter-md">
        <button type="button" onclick="navigate('login')" class="text-sm font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors whitespace-nowrap">Sign In</button>
        <button type="button" onclick="toggleTheme()" aria-label="Toggle dark mode" class="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors">
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">${state.theme === 'dark' ? 'light_mode' : 'dark_mode'}</span>
        </button>
      </div>
    </header>

    <!-- Main Centered Hero Card -->
    <main id="top" class="w-full max-w-5xl mx-auto my-section flex flex-col gap-section">
      <section class="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl shadow-lg p-gutter-xl md:p-section grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-stretch">
        <div class="lg:col-span-6 flex flex-col justify-center gap-gutter-lg">
          <div class="inline-flex items-center gap-gutter-sm">
            <span class="inline-flex items-center justify-center w-8 h-8 rounded bg-light-primary-container text-light-on-primary-container">
              <span class="material-symbols-outlined text-title-md" style="font-variation-settings: 'FILL' 1;" aria-hidden="true">bolt</span>
            </span>
            <span class="font-title text-title-md text-light-primary dark:text-dark-primary">ClearBrief</span>
          </div>
          <h1 class="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
            Transform vague requests into clear briefs
          </h1>
          <p class="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty max-w-prose">
            Prevent scope creep before it starts
          </p>
          <div class="flex flex-wrap items-center gap-gutter-lg pt-gutter-sm">
            <button type="button" onclick="navigate('signup')" class="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors whitespace-nowrap">
              <span>Get Started Free</span>
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">arrow_forward</span>
            </button>
            <button type="button" onclick="scrollToHowItWorks()" class="font-label text-label-lg text-light-primary dark:text-dark-primary hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded px-gutter-xs py-gutter-xs whitespace-nowrap">
              How it works
            </button>
          </div>
        </div>
        <div class="lg:col-span-6 flex">
          <div class="w-full rounded-xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container min-h-[260px] flex items-center justify-center">
            <div class="p-8 text-center flex flex-col items-center gap-gutter-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span class="material-symbols-outlined text-headline-lg text-light-primary dark:text-dark-primary" aria-hidden="true">chat</span>
              <p class="font-label text-label-md">Vague note → Clear scope receipt</p>
            </div>
          </div>
        </div>
      </section>

      <!-- How it works section -->
      <section id="how-it-works" class="scroll-mt-8 grid grid-cols-1 md:grid-cols-3 gap-gutter-lg" aria-labelledby="how-it-works-title">
        <div class="md:col-span-3 flex flex-wrap items-end justify-between gap-gutter-md">
          <div>
            <h2 id="how-it-works-title" class="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              From ambiguous message to locked receipt
            </h2>
            <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">
              Three steps every client team runs before writing a line of code or design.
            </p>
          </div>
          <button type="button" onclick="openNewBriefModal()" class="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline underline-offset-4 whitespace-nowrap">
            Open live workspace
          </button>
        </div>
        <article class="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-gutter-xl flex flex-col gap-gutter-sm">
          <span class="material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary" aria-hidden="true">chat</span>
          <h3 class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            01. Spot vague terms
          </h3>
          <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Paste a raw client note. ClearBrief highlights subjective phrases like "modern", "fast", and "ASAP" side-by-side with what the client actually hears.
          </p>
        </article>
        <article class="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-gutter-xl flex flex-col gap-gutter-sm">
          <span class="material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary" aria-hidden="true">check_circle</span>
          <h3 class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            02. Resolve with forced choices
          </h3>
          <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Pick concrete timelines, performance targets, and deliverables in one click—or specify custom definitions with attached reference files.
          </p>
        </article>
        <article class="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-gutter-xl flex flex-col gap-gutter-sm">
          <span class="material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary" aria-hidden="true">lock</span>
          <h3 class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            03. Lock a SHA-256 receipt
          </h3>
          <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Generate a ready-to-send client confirmation email and download a timestamped .txt agreement receipt with a verifiable cryptographic hash.
          </p>
        </article>
      </section>
    </main>

    <!-- Footer -->
    <footer class="w-full max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-gutter-md pt-gutter-lg border-t border-light-outline-variant dark:border-dark-outline-variant">
      <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
        ClearBrief · Scope clarity for client teams
      </p>
      <nav aria-label="Footer navigation" class="flex flex-wrap items-center gap-gutter-xl">
        <button type="button" onclick="navigate('dashboard')" class="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors">Product</button>
        <button type="button" onclick="scrollToHowItWorks()" class="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors">Live Demo</button>
        <button type="button" onclick="navigate('login')" class="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors">Sign In</button>
        <button type="button" onclick="navigate('signup')" class="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors">Get Started</button>
      </nav>
    </footer>
  `;
  return div;
}

function renderLogin() {
  const form = document.createElement('form');
  form.className = 'min-h-screen flex items-center justify-center bg-light-surface dark:bg-dark-surface p-page-margin';
  form.innerHTML = `
    <div class="w-full max-w-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
      <header class="flex items-center justify-between gap-gutter-md">
        <a href="#" onclick="navigate('landing')" class="inline-flex items-center gap-gutter-sm text-light-on-surface dark:text-dark-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-lg">
          <span class="inline-flex items-center justify-center w-9 h-9 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary">
            <span class="material-symbols-outlined text-title-lg" style="font-variation-settings: 'FILL' 1;" aria-hidden="true">bolt</span>
          </span>
          <span class="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">ClearBrief</span>
        </a>
        <button type="button" onclick="toggleTheme()" aria-label="Toggle dark mode" class="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors">
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">${state.theme === 'dark' ? 'light_mode' : 'dark_mode'}</span>
        </button>
      </header>
      <h2 class="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">Sign In</h2>
      <div class="flex flex-col gap-gutter-md">
        <label class="flex flex-col gap-gutter-xs">
          <span class="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">Email</span>
          <input type="email" required class="w-full p-gutter-md rounded bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none" placeholder="you@company.com">
        </label>
        <label class="flex flex-col gap-gutter-xs">
          <span class="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">Password</span>
          <input type="password" required class="w-full p-gutter-md rounded bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none" placeholder="Password">
        </label>
      </div>
      <button type="submit" class="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors whitespace-nowrap w-full">
        Sign In
      </button>
      <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-center">
        Don't have an account? <button type="button" onclick="navigate('signup')" class="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline underline-offset-4">Sign up</button>
      </p>
    </div>
  `;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = form.querySelector('input[type="email"]').value;
    const password = form.querySelector('input[type="password"]').value;
    try {
      const response = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      state.userId = response.id;
      showToast('Signed in successfully!');
      await loadProjects();
      navigate('dashboard');
    } catch (e) {
      showToast('Error signing in: ' + e.message);
    }
  });

  return form;
}

function renderSignup() {
  const form = document.createElement('form');
  form.className = 'min-h-screen flex items-center justify-center bg-light-surface dark:bg-dark-surface p-page-margin';
  form.innerHTML = `
    <div class="w-full max-w-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
      <header class="flex items-center justify-between gap-gutter-md">
        <a href="#" onclick="navigate('landing')" class="inline-flex items-center gap-gutter-sm text-light-on-surface dark:text-dark-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-lg">
          <span class="inline-flex items-center justify-center w-9 h-9 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary">
            <span class="material-symbols-outlined text-title-lg" style="font-variation-settings: 'FILL' 1;" aria-hidden="true">bolt</span>
          </span>
          <span class="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">ClearBrief</span>
        </a>
        <button type="button" onclick="toggleTheme()" aria-label="Toggle dark mode" class="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors">
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">${state.theme === 'dark' ? 'light_mode' : 'dark_mode'}</span>
        </button>
      </header>
      <h2 class="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">Create Account</h2>
      <div class="flex flex-col gap-gutter-md">
        <label class="flex flex-col gap-gutter-xs">
          <span class="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">Name</span>
          <input type="text" required class="w-full p-gutter-md rounded bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none" placeholder="Your Name">
        </label>
        <label class="flex flex-col gap-gutter-xs">
          <span class="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">Email</span>
          <input type="email" required class="w-full p-gutter-md rounded bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none" placeholder="you@company.com">
        </label>
        <label class="flex flex-col gap-gutter-xs">
          <span class="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">Password</span>
          <input type="password" required minlength="6" class="w-full p-gutter-md rounded bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none" placeholder="Min 6 characters">
        </label>
        <label class="flex flex-col gap-gutter-xs">
          <span class="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">Company</span>
          <input type="text" class="w-full p-gutter-md rounded bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none" placeholder="Your Company">
        </label>
      </div>
      <button type="submit" class="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors whitespace-nowrap w-full">
        Create Account
      </button>
      <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-center">
        Already have an account? <button type="button" onclick="navigate('login')" class="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline underline-offset-4">Sign in</button>
      </p>
    </div>
  `;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = form.querySelector('input[type="text"]').value;
    const email = form.querySelector('input[type="email"]').value;
    const password = form.querySelector('input[type="password"]').value;
    const company = form.querySelectorAll('input[type="text"]')[1]?.value || '';
    try {
      const response = await apiRequest('/accounts', {
        method: 'POST',
        body: JSON.stringify({ name, email, company, password })
      });
      state.userId = response.id;
      showToast('Account created successfully!');
      await loadProjects();
      // Open new brief modal after signup so user can start immediately
      setTimeout(() => openNewBriefModal(), 300);
    } catch (e) {
      if (e.status === 409) {
        showToast('Account already exists. Please sign in instead.');
        navigate('login');
      } else {
        showToast('Error creating account: ' + e.message);
      }
    }
  });

  return form;
}

function renderProjectList() {
  const div = document.createElement('div');
  div.className = 'min-h-screen bg-light-surface dark:bg-dark-surface p-page-margin';
  div.innerHTML = `
    <div class="w-full max-w-5xl mx-auto">
      <header class="flex items-center justify-between gap-gutter-md mb-gutter-xl">
        <div class="flex items-center gap-gutter-sm">
          <span class="inline-flex items-center justify-center w-8 h-8 rounded bg-light-primary text-light-on-primary">
            <span class="material-symbols-outlined text-title-md" style="font-variation-settings: 'FILL' 1;" aria-hidden="true">bolt</span>
          </span>
          <span class="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">ClearBrief</span>
        </div>
        <div class="flex items-center gap-gutter-md">
          <button type="button" onclick="openNewBriefModal()" class="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors whitespace-nowrap">
            <span class="material-symbols-outlined text-title-md" aria-hidden="true">add</span>
            <span>New Brief</span>
          </button>
          <button type="button" onclick="toggleTheme()" aria-label="Toggle dark mode" class="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors">
            <span class="material-symbols-outlined text-title-md" aria-hidden="true">${state.theme === 'dark' ? 'light_mode' : 'dark_mode'}</span>
          </button>
        </div>
      </header>
      <h2 class="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface mb-gutter-lg">Your Projects</h2>
      ${state.projects.length > 0 ? `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          ${state.projects.map(project => `
            <button type="button" onclick="openProject('${project.id}')" class="block bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-gutter-lg shadow-sm hover:border-light-primary transition-colors text-left w-full">
              <h3 class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">${escapeHtml(project.title)}</h3>
              <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">${project.initialTimeline} → ${project.agreedTimeline}</p>
              <span class="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-sm mt-gutter-md w-full text-center">View Project</span>
            </button>
          `).join('')}
        </div>
      ` : `
        <div class="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-gutter-xl text-center">
          <span class="material-symbols-outlined text-headline-lg text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">folder_open</span>
          <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-sm">No projects yet. Create your first brief!</p>
          <button type="button" onclick="openNewBriefModal()" class="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors whitespace-nowrap mt-gutter-lg">Create Brief</button>
        </div>
      `}
    </div>
  `;
  return div;
}

function renderDashboard() {
  const project = state.activeProject;
  if (!project || !project.originalRequest) {
    // Fallback: redirect to project list
    return renderProjectList();
  }

  // Initialize selectedOptions if not present
  project.selectedOptions = project.selectedOptions || {};

  // Detect terms in this project's request
  const detectedTerms = findDetectedTerms(project.originalRequest);
  const currentTermIndex = typeof state.currentTermIndex === 'number' && !isNaN(state.currentTermIndex)
    ? state.currentTermIndex
    : 0;
  const currentTerm = detectedTerms[currentTermIndex % detectedTerms.length] || detectedTerms[0];
  const termStr = currentTerm?.term || 'ASAP';
  const userMeaning = hasUserMeaning(termStr);
  const options = userMeaning
    ? [{ label: userMeaning, clarified: userMeaning, priority: 'custom' }]
    : getTermOptions(termStr);

  // Check if current term has a selected option
  const selectedForCurrentTerm = project.selectedOptions[termStr];

  // Initialize editing state if not present
  if (state.editingOriginal === undefined) state.editingOriginal = false;
  if (state.originalDraft === undefined) state.originalDraft = project.originalRequest;

  // Render rounds
  const roundsHtml = (project.rounds || []).map((round, idx) => `
    <div class="p-gutter-sm rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
      <div class="flex items-center justify-between gap-gutter-xs mb-gutter-xs">
        <span class="font-label text-label-sm text-light-primary dark:text-dark-primary truncate">
          Round ${round.roundNumber} · ${round.authorName.split(' ')[0]}
        </span>
        <span class="font-body text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums shrink-0">
          ${formatTime(round.timeLabel)}
        </span>
      </div>
      <p class="font-body text-body-md text-light-on-surface dark:text-dark-on-surface leading-relaxed">
        ${escapeHtml(round.summary)}
      </p>
    </div>
  `).join('') || '<p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">No rounds yet</p>';

  // Main section
  const mainSection = document.createElement('main');
  mainSection.className = 'flex-1 p-gutter-xl md:p-section max-w-5xl mx-auto w-full flex flex-col gap-gutter-xl';

  // Section 1: Original Request
  const section1 = document.createElement('section');
  section1.className = 'flex flex-col gap-gutter-md';

  if (state.editingOriginal) {
    section1.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-gutter-md">
        <div class="flex items-center gap-gutter-sm min-w-0">
          <h1 class="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            What you wrote:
          </h1>
        </div>
        <div class="flex items-center gap-gutter-sm">
          <button type="button" onclick="navigate('project')" class="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-lg text-xs font-semibold text-light-primary dark:text-dark-primary hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors whitespace-nowrap">
            <span>Timeline</span>
          </button>
          <button type="button" onclick="toggleEditOriginal()" class="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-xs font-semibold hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors whitespace-nowrap">
            <span class="material-symbols-outlined text-title-sm" aria-hidden="true">edit</span>
            <span>Edit</span>
          </button>
        </div>
      </div>
      <div class="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl rounded-tl-sm p-gutter-lg shadow-sm max-w-3xl">
        <div class="flex flex-col gap-gutter-md">
          <textarea
            rows="3"
            id="original-draft-input"
            value="${escapeHtml(state.originalDraft || project.originalRequest)}"
            oninput="state.originalDraft = this.value"
            aria-label="Edit original client request"
            class="w-full p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
          />
          <div class="flex justify-end gap-gutter-sm">
            <button
              type="button"
              onclick="cancelEditOriginal()"
              class="px-gutter-lg py-gutter-sm rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-on-surface dark:text-dark-on-surface"
            >
              Cancel
            </button>
            <button
              type="button"
              onclick="saveOriginalDraft()"
              class="px-gutter-lg py-gutter-sm rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold hover:bg-light-primary-container"
            >
              Save Request
            </button>
          </div>
        </div>
      </div>
    `;
  } else {
    section1.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-gutter-md">
        <div class="flex items-center gap-gutter-sm min-w-0">
          <h1 class="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            What you wrote:
          </h1>
          ${project.locked ? `
            <span class="inline-flex items-center gap-gutter-xs text-xs font-semibold text-priority-low">
              <span class="material-symbols-outlined text-title-sm" aria-hidden="true">lock</span>
              <span>Locked</span>
            </span>
          ` : ''}
        </div>
        <div class="flex items-center gap-gutter-sm">
          <button type="button" onclick="navigate('project')" class="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-lg text-xs font-semibold text-light-primary dark:text-dark-primary hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors whitespace-nowrap">
            <span>Timeline</span>
          </button>
          <button type="button" onclick="toggleEditOriginal()" class="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-xs font-semibold hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors whitespace-nowrap">
            <span class="material-symbols-outlined text-title-sm" aria-hidden="true">edit</span>
            <span>Edit</span>
          </button>
        </div>
      </div>
      <div class="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl rounded-tl-sm p-gutter-lg shadow-sm max-w-3xl">
        <p class="font-body text-body-lg text-light-on-surface dark:text-dark-on-surface leading-relaxed">
          &ldquo;${escapeHtml(project.originalRequest)}&rdquo;
        </p>
      </div>
    `;
  }
  mainSection.appendChild(section1);

  // Section 2: Client Mirror View
  const section2 = document.createElement('section');
  section2.className = 'flex flex-col gap-gutter-md';
  section2.innerHTML = `
    <h2 class="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">Client Mirror View</h2>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
      <article class="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-gutter-xl shadow-sm flex flex-col gap-gutter-md">
        <header class="flex items-center justify-between gap-gutter-sm">
          <h3 class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">What You Wrote</h3>
          <span class="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Original</span>
        </header>
        <p class="font-body text-body-md text-light-on-surface dark:text-dark-on-surface leading-relaxed">
          ${highlightVagueTerms(project.originalRequest, detectedTerms)}
        </p>
      </article>
      <article class="h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-primary dark:border-dark-primary rounded-xl p-gutter-xl shadow-sm flex flex-col gap-gutter-md">
        <header class="flex items-center justify-between gap-gutter-sm">
          <h3 class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">What the Client Will Hear</h3>
          <span class="font-label text-label-sm text-light-primary dark:text-dark-primary">Clarified</span>
        </header>
        <p class="font-body text-body-md text-light-on-surface dark:text-dark-on-surface leading-relaxed">
          ${escapeHtml(project.clientHearSummary)}
        </p>
      </article>
    </div>
  `;
  mainSection.appendChild(section2);

  // Section 3: Forced-Choice Quiz
  const section3 = document.createElement('section');
  section3.className = 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-gutter-xl shadow-sm flex flex-col gap-gutter-lg';

  const optionButtons = options.map((option) => {
    const isHigh = option.priority === 'high';
    const isMed = option.priority === 'medium';
    const isSelected = selectedForCurrentTerm === option.label;
    const borderClass = isSelected
      ? 'border-priority-low bg-priority-low/10 ring-2 ring-priority-low'
      : isHigh
      ? 'border-priority-high hover:bg-priority-high/10 focus-visible:ring-priority-high'
      : isMed
      ? 'border-priority-medium hover:bg-priority-medium/10 focus-visible:ring-priority-medium'
      : 'border-priority-low hover:bg-priority-low/10 focus-visible:ring-priority-low';
    return `
      <button type="button" disabled="${project.locked}" onclick="applyClarification('${escapeHtml(option.label)}', '${escapeHtml(option.clarified)}')" class="flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border-2 text-light-on-surface dark:text-dark-on-surface text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 transition-colors disabled:opacity-50 ${borderClass}">
        ${isMed ? '<span class="material-symbols-outlined text-title-md text-priority-medium shrink-0" aria-hidden="true">schedule</span>' : ''}
        ${isSelected ? '<span class="material-symbols-outlined text-title-md text-priority-low shrink-0" aria-hidden="true">check_circle</span>' : ''}
        <span class="${isHigh ? 'line-through decoration-priority-high decoration-2' : ''}">${escapeHtml(option.label)}</span>
      </button>
    `;
  }).join('');

  section3.innerHTML = `
    <div class="flex flex-wrap items-start justify-between gap-gutter-md">
      <div class="flex flex-col gap-gutter-xs">
        <span class="font-label text-label-sm text-light-primary dark:text-dark-primary tabular-nums">
          Clarification ${(state.currentTermIndex % detectedTerms.length) + 1} of ${detectedTerms.length}
        </span>
        <h2 class="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">${generateQuestion(currentTerm.term)}</h2>
      </div>
      ${project.skipWarningCount > 0 ? `
        <span class="inline-flex items-center gap-gutter-xs text-xs font-semibold text-priority-medium tabular-nums">
          <span class="material-symbols-outlined text-title-sm" aria-hidden="true">warning</span>
          <span>${project.skipWarningCount} skipped with warning</span>
        </span>
      ` : ''}
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
      ${optionButtons}
      <button type="button" disabled="${project.locked}" onclick="setOtherModalOpen(true)" class="flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border-2 border-light-primary-container dark:border-dark-primary text-light-primary dark:text-dark-primary text-sm font-semibold hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors disabled:opacity-50">
        <span>Other - specify</span>
      </button>
    </div>
    <div class="flex flex-wrap items-center justify-between gap-gutter-md">
      <button type="button" disabled="${project.locked}" onclick="skipWithWarning()" class="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface underline underline-offset-4 disabled:opacity-50">Skip with warning</button>
      ${detectedTerms.length > 1 ? `
        <div class="flex items-center gap-gutter-xs">
          ${detectedTerms.map((t, i) => `
            <button type="button" onclick="setActiveTermIndex(${i})" class="px-gutter-sm py-gutter-xs rounded text-xs font-semibold transition-colors ${
              i === state.currentTermIndex % detectedTerms.length
                ? 'bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }">${escapeHtml(t.term)}</button>
          `).join('')}
        </div>
      ` : ''}
    </div>
  `;
  mainSection.appendChild(section3);

  // Section 5: Email Draft Generator
  const section5 = document.createElement('section');
  section5.className = 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-gutter-xl shadow-sm flex flex-col gap-gutter-lg';

  const historyBtnText = `Conversation History (${project.rounds.length} rounds)`;

  section5.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-gutter-md">
      <h2 class="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">Email Draft</h2>
      <button type="button" onclick="setHistoryOpen(!state.historyOpen)" class="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-label-md hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors whitespace-nowrap tabular-nums">
        <span class="material-symbols-outlined text-title-md" aria-hidden="true">history</span>
        <span>${historyBtnText}</span>
      </button>
    </div>
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
      ${state.historyOpen ? `
        <div class="lg:col-span-4 bg-light-surface-container-low dark:bg-dark-surface-container rounded-lg p-gutter-md border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md">
          <h3 class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Clarification Rounds</h3>
          <div class="flex flex-col gap-gutter-sm max-h-64 overflow-y-auto pr-gutter-xs">
            ${roundsHtml}
          </div>
        </div>
      ` : ''}
      <div class="${state.historyOpen ? 'lg:col-span-8' : 'lg:col-span-12'} flex flex-col gap-gutter-md">
        <div class="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant self-start max-w-full">
          <span class="material-symbols-outlined text-title-md text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true">trending_flat</span>
          <span class="font-label text-label-md text-light-on-surface dark:text-dark-on-surface truncate">Initially said ${escapeHtml(project.initialTimeline)} → now agreed: ${escapeHtml(project.agreedTimeline)}</span>
        </div>
        <textarea rows="7" readonly aria-label="Editable client email draft" class="w-full p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-sm leading-relaxed text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none read-only:opacity-80">${escapeHtml(project.emailDraft || 'Draft will appear here')}</textarea>
        <div class="flex justify-end">
          <button type="button" id="polish-email-btn" onclick="polishEmail()" class="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-lg hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors">
            <span class="material-symbols-outlined text-title-md" aria-hidden="true">tune</span>
            <span>Edit for client</span>
          </button>
        </div>
      </div>
    </div>
  `;
  mainSection.appendChild(section5);

  // Section 6: Finalize & Lock Agreement
  const section6 = document.createElement('section');
  section6.className = 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-gutter-xl shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-lg';

  // Check if all terms have been resolved
  const allResolved = detectedTerms.every(t => project.resolvedTerms && project.resolvedTerms[t.term]);
  const unresolvedCount = detectedTerms.filter(t => !project.resolvedTerms || !project.resolvedTerms[t.term]).length;

  if (project.locked) {
    section6.innerHTML = `
      <div class="flex flex-col gap-gutter-xs">
        <h2 class="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">Agreement Locked & Verified</h2>
        <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Locked on ${escapeHtml(project.lockedAtLabel || project.dateLabel)}. View or download your SHA-256 receipt.</p>
      </div>
      <button type="button" onclick="viewReceipt()" class="shrink-0 inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors whitespace-nowrap">
        <span class="material-symbols-outlined text-title-md" aria-hidden="true">lock</span>
        <span>View Receipt</span>
      </button>
    `;
  } else if (allResolved) {
    section6.innerHTML = `
      <div class="flex flex-col gap-gutter-xs">
        <h2 class="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">Finalize & Lock Agreement</h2>
        <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">All clarifications resolved. Create a timestamped SHA-256 receipt and downloadable .txt record for both parties.</p>
      </div>
      <button type="button" onclick="openLockDialog()" class="shrink-0 inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors whitespace-nowrap">
        <span class="material-symbols-outlined text-title-md" aria-hidden="true">lock</span>
        <span>Lock Agreement</span>
      </button>
    `;
  } else {
    section6.innerHTML = `
      <div class="flex flex-col gap-gutter-xs">
        <h2 class="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">Finalize & Lock Agreement</h2>
        <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">${unresolvedCount} clarification${unresolvedCount !== 1 ? 's' : ''} pending. Complete all forced-choice questions above to enable locking.</p>
      </div>
      <button type="button" disabled class="shrink-0 inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-lg whitespace-nowrap cursor-not-allowed opacity-50">
        <span class="material-symbols-outlined text-title-md" aria-hidden="true">lock</span>
        <span>Lock Agreement</span>
      </button>
    `;
  }
  mainSection.appendChild(section6);

  return mainSection;
}

// Helper: highlight vague terms in original request
function highlightVagueTerms(text, detectedTerms) {
  const regex = new RegExp(`\\b(${VAGUE_TERMS.map((t) => t.term).join('|')})\\b`, 'gi');
  const parts = text.split(regex);
  return parts.map((part, idx) => {
    const defIndex = detectedTerms.findIndex((d) => d.term.toLowerCase() === part.toLowerCase());
    if (defIndex === -1) return `<span>${escapeHtml(part)}</span>`;
    const def = detectedTerms[defIndex];
    const isHigh = def.severity === 'high';
    const isResolved = Boolean(state.activeProject.resolvedTerms[def.term]);
    const isSelected = state.activeTermIndex && state.activeTermIndex % detectedTerms.length === defIndex;
    return `
      <button type="button" onclick="setActiveTermIndex(${defIndex})" class="inline-flex items-center gap-gutter-xs mx-px px-gutter-sm py-0.5 rounded-md border text-[13px] font-semibold align-baseline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary ${isHigh && !isResolved ? 'border-priority-high bg-priority-high/10 text-light-error dark:text-dark-error' : isResolved ? 'border-priority-low bg-priority-low/10 text-light-on-surface dark:text-dark-on-surface' : isSelected ? 'border-light-primary bg-light-primary/10 text-light-primary dark:text-dark-primary' : 'border-light-primary-container bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low'}">
        ${isHigh && !isResolved ? '<span class="material-symbols-outlined text-title-sm shrink-0" aria-hidden="true">warning</span>' : ''}
        <span>${escapeHtml(part)}</span>
      </button>
    `;
  }).join('');
}

function renderProjectView() {
  const project = state.activeProject;
  const section = document.createElement('section');
  section.className = 'min-h-screen bg-light-surface dark:bg-dark-surface p-page-margin';
  section.innerHTML = `
    <div class="w-full max-w-5xl mx-auto">
      <header class="flex items-center justify-between gap-gutter-md mb-gutter-xl">
        <div class="flex items-center gap-gutter-sm">
          <button type="button" onclick="navigate('dashboard')" class="inline-flex items-center justify-center w-8 h-8 rounded-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors" aria-label="Back to Dashboard">
            <span class="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
          </button>
          <span class="inline-flex items-center justify-center w-8 h-8 rounded bg-light-primary text-light-on-primary">
            <span class="material-symbols-outlined text-title-md" style="font-variation-settings: 'FILL' 1;" aria-hidden="true">bolt</span>
          </span>
          <span class="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">ClearBrief</span>
        </div>
        <button type="button" onclick="toggleTheme()" aria-label="Toggle dark mode" class="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors">
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">${state.theme === 'dark' ? 'light_mode' : 'dark_mode'}</span>
        </button>
      </header>
      <div class="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-gutter-xl shadow-sm max-w-3xl">
        <h1 class="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface mb-gutter-md">${escapeHtml(project.title)}</h1>
        <div class="flex flex-col gap-gutter-sm">
          <div class="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-label-md">
            <span class="material-symbols-outlined text-title-sm" aria-hidden="true">flag</span>
            <span>Status: ${escapeHtml(project.status)}</span>
          </div>
          <div class="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-label-md">
            <span class="material-symbols-outlined text-title-sm" aria-hidden="true">schedule</span>
            <span>Timeline: ${escapeHtml(project.agreedTimeline)}</span>
          </div>
          <div class="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-label-md">
            <span class="material-symbols-outlined text-title-sm" aria-hidden="true">fingerprint</span>
            <span>SHA-256: ${project.sha256Hash ? project.sha256Hash.substring(0, 16) + '...' : 'Not locked'}</span>
          </div>
        </div>
        <button type="button" onclick="downloadReceipt()" class="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-lg hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors whitespace-nowrap mt-gutter-lg">
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">download</span>
          <span>Download Receipt</span>
        </button>
      </div>
    </div>
  `;
  return section;
}

function renderSettings() {
  const section = document.createElement('section');
  section.className = 'min-h-screen bg-light-surface dark:bg-dark-surface p-page-margin';
  section.innerHTML = `
    <div class="w-full max-w-2xl mx-auto">
      <header class="flex items-center justify-between gap-gutter-md mb-gutter-xl">
        <div class="flex items-center gap-gutter-sm">
          <span class="inline-flex items-center justify-center w-8 h-8 rounded bg-light-primary text-light-on-primary">
            <span class="material-symbols-outlined text-title-md" style="font-variation-settings: 'FILL' 1;" aria-hidden="true">bolt</span>
          </span>
          <span class="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">ClearBrief</span>
        </div>
        <button type="button" onclick="toggleTheme()" aria-label="Toggle dark mode" class="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors">
          <span class="material-symbols-outlined text-title-md" aria-hidden="true">${state.theme === 'dark' ? 'light_mode' : 'dark_mode'}</span>
        </button>
      </header>
      <div class="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-gutter-xl shadow-sm flex flex-col gap-gutter-xl">
        <div>
          <h2 class="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface mb-gutter-lg">Settings</div>
          <div class="mb-gutter-lg">
            <label class="font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-gutter-sm block">Theme</label>
            <div class="flex gap-gutter-sm">
              <button class="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-lg ${state.theme === 'light' ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container' : 'bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors whitespace-nowrap" onclick="toggleTheme(); renderSettings()">Light</button>
              <button class="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-lg ${state.theme === 'dark' ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container' : 'bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors whitespace-nowrap" onclick="toggleTheme(); renderSettings()">Dark</button>
            </div>
          </div>
          <div class="mb-gutter-lg">
            <label class="font-label text-label-md text-light-on-surface dark:text-dark-on-surface mb-gutter-sm block">User Keywords</label>
            <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mb-gutter-md">Your stored term meanings:</p>
            <div id="keywords-list" class="flex flex-col gap-gutter-sm">
              ${Object.entries(state.userKeywords || {}).map(([term, meaning]) => `
                <div class="p-gutter-md rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                  <p class="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">${escapeHtml(term)}</p>
                  <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">${escapeHtml(meaning)}</p>
                </div>
              `).join('') || '<p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">No keywords stored yet</p>'
              }
            </div>
          </div>
          <button type="button" onclick="addNewKeyword()" class="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors whitespace-nowrap w-full">Add New Term Meaning</button>
        </div>
      </div>
    </div>
  `;

  // Handle theme toggle on init
  setTimeout(() => {
    document.documentElement.classList.toggle('dark', state.theme === 'dark');
  }, 100);
  return section;
}

function addNewKeyword() {
  const term = prompt('Enter the term:');
  if (!term) return;
  const meaning = prompt(`Enter the meaning for "${term}":`);
  if (!meaning) return;

  apiRequest('/keywords', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userId: state.userId,
      term,
      meaning,
      source: 'manual'
    })
  }).then(() => {
    state.userKeywords[term] = meaning;
    renderSettings();
    showToast(`Stored meaning for "${term}"`);
  }).catch(() => showToast('Error storing meaning'));
}

// Lock agreement - generates SHA256 hash server-side
async function lockAgreement() {
  if (!state.activeProject) return;

  try {
    const payload = buildReceiptPayload(state.activeProject);
    const response = await apiRequest('/hash', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ payload })
    });

    state.activeProject.sha256Hash = response.hash;
    state.activeProject.locked = true;
    state.activeProject.lockedAtLabel = new Date().toLocaleString();
    state.activeProject.status = 'locked';

    showToast('Agreement locked successfully!');

    // Auto-download receipt
    downloadReceipt();
  } catch (e) {
    showToast('Error locking agreement: ' + e.message);
  }
}

// Global functions for event handlers
window.applyClarification = applyClarification;
window.skipWithWarning = skipWithWarning;
window.polishEmail = polishEmail;
window.downloadReceipt = downloadReceipt;
window.viewReceipt = viewReceipt;
window.lockAgreement = lockAgreement;
window.openLockDialog = window.openLockDialog;
window.toggleTheme = toggleTheme;
window.navigate = navigate;
window.toggleEditOriginal = function() {
  state.editingOriginal = !state.editingOriginal;
  if (state.editingOriginal) {
    state.originalDraft = state.activeProject?.originalRequest || '';
  }
  renderDashboard();
};
window.cancelEditOriginal = function() {
  state.editingOriginal = false;
  state.originalDraft = state.activeProject?.originalRequest || '';
  renderDashboard();
};
window.saveOriginalDraft = async function() {
  const project = state.activeProject;
  if (!project) return;
  const input = document.getElementById('original-draft-input');
  const trimmed = input?.value?.trim() || state.originalDraft?.trim();
  if (!trimmed) return;
  try {
    await apiRequest(`/requests/${project.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: trimmed })
    });
    project.originalRequest = trimmed;
    state.editingOriginal = false;
    renderDashboard();
    showToast('Original request updated.');
  } catch (e) {
    showToast('Error saving request: ' + e.message);
  }
};