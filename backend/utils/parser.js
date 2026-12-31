const LEVENSHTEIN_THRESHOLD = 2;

const CORE_TERMS = ['asap', 'modern', 'simple', 'fast', 'mobile'];

function levenshteinDistance(a, b) {
  const matrix = [];

  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }

  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }

  return matrix[b.length][a.length];
}

function findAmbiguousTerms(requestText) {
  const text = requestText.toLowerCase();
  const foundTerms = [];
  const checkedTerms = new Set();

  for (const term of CORE_TERMS) {
    if (text.includes(term)) {
      foundTerms.push(term);
      checkedTerms.add(term);
      continue;
    }

    for (const word of text.match(/\b\w+\b/g) || []) {
      if (checkedTerms.has(word)) continue;

      const distance = levenshteinDistance(term, word);
      if (distance <= LEVENSHTEIN_THRESHOLD) {
        foundTerms.push(term);
        checkedTerms.add(word);
        break;
      }
    }
  }

  return foundTerms;
}

function detectPriority(term) {
  if (term === 'asap') return 'mid'; // Will be determined by user selection
  return 'default';
}

module.exports = {
  CORE_TERMS,
  findAmbiguousTerms,
  detectPriority
};