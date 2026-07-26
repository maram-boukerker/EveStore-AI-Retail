const { EVA_KNOWLEDGE_BASE } = require('../../data/evaKnowledgeBase');
const { includesPhrase, normalizeText, uniqueTokens } = require('./textUtils');

const DEFAULT_TOP_K = 5;

const scoreKnowledgeEntry = (entry, query, tokens) => {
  let score = 0;
  const normalizedQuery = normalizeText(query);

  if (includesPhrase(entry.title, normalizedQuery)) {
    score += 8;
  }
  if (includesPhrase(entry.category, normalizedQuery)) {
    score += 4;
  }

  const keywordList = Array.isArray(entry.keywords) ? entry.keywords : [];
  for (const keyword of keywordList) {
    if (includesPhrase(normalizedQuery, keyword)) {
      score += 6;
    }
    for (const token of tokens) {
      if (includesPhrase(keyword, token)) {
        score += 3;
      }
    }
  }

  const titleTokens = uniqueTokens(entry.title);
  const contentTokens = uniqueTokens(entry.content);
  for (const token of tokens) {
    if (titleTokens.includes(token)) {
      score += 3;
    }
    if (contentTokens.includes(token)) {
      score += 1;
    }
  }

  return score;
};

const retrieveKnowledgeEntries = (query, topK = DEFAULT_TOP_K) => {
  const tokens = uniqueTokens(query);
  const scored = EVA_KNOWLEDGE_BASE.map((entry) => ({
    entry,
    score: scoreKnowledgeEntry(entry, query, tokens),
  }))
    .filter((item) => item.score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, topK);

  if (scored.length > 0) {
    return scored;
  }

  // Broad questions: return a small default set so Eva still has policy context.
  return EVA_KNOWLEDGE_BASE.slice(0, Math.min(3, EVA_KNOWLEDGE_BASE.length)).map((entry) => ({
    entry,
    score: 0,
  }));
};

module.exports = {
  retrieveKnowledgeEntries,
};
