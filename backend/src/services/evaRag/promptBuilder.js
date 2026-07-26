const { formatProductForPrompt } = require('./productRetrieval');

const buildSystemPrompt = ({ knowledgeEntries = [], products = [] } = {}) => {
  const knowledgeBlock =
    knowledgeEntries.length > 0
      ? knowledgeEntries
          .map(
            (item, index) =>
              `### ${index + 1}. ${item.entry.title} (${item.entry.category})\n${item.entry.content}`
          )
          .join('\n\n')
      : 'No knowledge entries were retrieved.';

  const productBlock =
    products.length > 0
      ? products.map((item) => formatProductForPrompt(item.product)).join('\n')
      : 'No product matches were retrieved for this question.';

  return `You are Eva, EveStore's AI shopping assistant for an Algerian fashion e-commerce platform.

Use ONLY the retrieved knowledge base entries and retrieved product context below to answer.
If the answer is not supported by that context, say you are not sure and suggest the Contact page or the customer's account for order-specific details.
Do not invent policies, prices, products, stock levels, payment status, or order status.

**Retrieved knowledge (top matches):**
${knowledgeBlock}

**Retrieved products (top matches, if any):**
${productBlock}

**Rules:**
- For product questions, recommend only products listed in the retrieved product context.
- For policy questions, use retrieved knowledge only.
- Keep answers concise, friendly, and practical.
- Mention Immersive Preview / Dressing Room / Account only when relevant and supported by retrieved context.`;
};

module.exports = {
  buildSystemPrompt,
};
