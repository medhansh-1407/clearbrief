// Default vague terms from CLAUDE.md
const DEFAULT_TERMS = [
  { term: 'ASAP', severity: 'high' },
  { term: 'modern', severity: 'medium' },
  { term: 'simple', severity: 'medium' },
  { term: 'fast', severity: 'medium' },
  { term: 'mobile', severity: 'medium' }
];

// Options for each default term
const DEFAULT_OPTIONS = {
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

function levenshteinDistance(a, b) {
  const matrix = Array(a.length + 1).fill(null).map(() => Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) matrix[i][0] = i;
  for (let j = 0; j <= b.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }
  return matrix[a.length][b.length];
}

function findDetectedTerms(text) {
  const lower = text.toLowerCase();
  const detected = [];

  for (const termDef of DEFAULT_TERMS) {
    if (lower.includes(termDef.term.toLowerCase())) {
      detected.push(termDef);
    }
  }

  // Fuzzy matching with Levenshtein distance < 2
  if (detected.length === 0) {
    for (const termDef of DEFAULT_TERMS) {
      if (levenshteinDistance(lower, termDef.term.toLowerCase()) < 2) {
        detected.push({ ...termDef, fuzzy: true });
      }
    }
  }

  return detected.length > 0 ? detected : [DEFAULT_TERMS[0]];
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

module.exports = {
  DEFAULT_TERMS,
  getTermOptions,
  generateQuestion,
  findDetectedTerms,
  levenshteinDistance
};