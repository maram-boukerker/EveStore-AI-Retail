const Groq = require('groq-sdk');
const { PrismaClient } = require('@prisma/client');
const { buildEvaRagContext } = require('../services/evaRag');

const prisma = new PrismaClient();
const groqApiKey = process.env.GROQ_API_KEY || '';
const groq = groqApiKey ? new Groq({ apiKey: groqApiKey }) : null;

async function chatWithBot(req, res) {
  try {
    const { message } = req.body;

    if (!message || !String(message).trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const userMessage = String(message).trim();
    console.log('[Chatbot][RAG] Received:', userMessage);

    if (!groq) {
      return res.status(503).json({
        error: 'Eva assistant is not configured (missing GROQ_API_KEY).',
      });
    }

    const ragContext = await buildEvaRagContext(prisma, userMessage);

    const completion = await groq.chat.completions.create({
      messages: [
        { role: 'system', content: ragContext.systemPrompt },
        { role: 'user', content: userMessage },
      ],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.35,
      max_tokens: 500,
    });

    const reply = completion.choices[0]?.message?.content?.trim();

    if (!reply) {
      return res.status(502).json({ error: 'Empty response from assistant provider.' });
    }

    console.log('[Chatbot][RAG] Reply sent', {
      knowledgeCount: ragContext.knowledgeEntries.length,
      productCount: ragContext.products.length,
    });

    return res.json({
      reply,
      sources: ragContext.sources,
    });
  } catch (error) {
    console.error('[Chatbot][RAG] Error:', error.message);
    return res.status(500).json({ error: 'Failed to get response' });
  }
}

module.exports = { chatWithBot };
