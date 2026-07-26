const STOP_WORDS = new Set([
  'a',
  'an',
  'the',
  'and',
  'or',
  'but',
  'in',
  'on',
  'at',
  'to',
  'for',
  'of',
  'with',
  'is',
  'are',
  'was',
  'were',
  'be',
  'been',
  'do',
  'does',
  'did',
  'can',
  'could',
  'would',
  'should',
  'i',
  'me',
  'my',
  'you',
  'your',
  'we',
  'our',
  'they',
  'their',
  'it',
  'this',
  'that',
  'what',
  'which',
  'who',
  'how',
  'when',
  'where',
  'why',
  'about',
  'have',
  'has',
  'had',
  'any',
  'some',
]);

const normalizeText = (value = '') =>
  String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const tokenize = (value = '') => {
  const normalized = normalizeText(value);
  if (!normalized) {
    return [];
  }

  return normalized
    .split(' ')
    .map((token) => token.trim())
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
};

const uniqueTokens = (value = '') => Array.from(new Set(tokenize(value)));

const includesPhrase = (haystack, phrase) => {
  const left = normalizeText(haystack);
  const right = normalizeText(phrase);
  if (!left || !right) {
    return false;
  }
  return left.includes(right);
};

module.exports = {
  STOP_WORDS,
  normalizeText,
  tokenize,
  uniqueTokens,
  includesPhrase,
};
