const { retrieveKnowledgeEntries } = require('./knowledgeRetrieval');
const { isProductQuestion, retrieveRelevantProducts, getLocalizedText } = require('./productRetrieval');
const { buildSystemPrompt } = require('./promptBuilder');

const buildSources = (knowledgeEntries, products) => {
  const sources = [];

  for (const item of knowledgeEntries) {
    sources.push({
      type: 'knowledge',
      title: item.entry.title,
      category: item.entry.category,
    });
  }

  for (const item of products) {
    sources.push({
      type: 'product',
      name: getLocalizedText(item.product.name, 'Product'),
      productId: item.product.id,
    });
  }

  return sources;
};

const buildEvaRagContext = async (prisma, query) => {
  const knowledgeEntries = retrieveKnowledgeEntries(query, 5);
  let products = [];

  try {
    products = await retrieveRelevantProducts(prisma, query, {
      topK: 6,
      force: isProductQuestion(query),
    });
  } catch (error) {
    console.error('[Chatbot][RAG] Product retrieval failed:', error.message);
    products = [];
  }

  return {
    knowledgeEntries,
    products,
    systemPrompt: buildSystemPrompt({ knowledgeEntries, products }),
    sources: buildSources(knowledgeEntries, products),
  };
};

module.exports = {
  buildEvaRagContext,
  buildSystemPrompt,
  isProductQuestion,
  retrieveKnowledgeEntries,
  retrieveRelevantProducts,
};
