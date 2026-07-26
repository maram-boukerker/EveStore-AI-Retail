# EveStore - Phase 7: Eva Chatbot

**Duration:** 1 week  
**Status:** ⬜ Pending

---

## Overview

Implement Eva AI chatbot using OpenAI for customer support.

---

## 7.1 OpenAI Setup

1. Create OpenAI account
2. Get API key
3. Setup usage limits

---

## 7.2 Backend Implementation

### System Prompt
```javascript
const SYSTEM_PROMPT = `You are Eva, the AI assistant for EveStore, an Algerian fashion e-commerce platform.

Your capabilities:
1. Help customers find products
2. Answer questions about orders
3. Provide sizing and style advice
4. Explain return policies
5. Trigger AI Try-On when asked

When a customer asks about products:
- Search the product catalog
- Return relevant product names and prices

When a customer asks about orders:
- Ask for their email to look up orders
- Provide order status and tracking info

When a customer wants to try on clothes:
- Ask which product they're interested in
- Trigger the AI Try-On flow

Always be helpful, friendly, and concise.
Respond in the customer's language (English, Arabic, or French).`;
```

### Chat Endpoint
```javascript
// POST /api/ai/chat
const OpenAI = require('openai');

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function chat(req, res) {
  const { message, sessionId } = req.body;
  const userId = req.user?.id;
  
  // Get chat history
  const history = await getChatHistory(sessionId);
  
  // Build messages
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...history,
    { role: 'user', content: message }
  ];
  
  // Detect intent
  const intent = detectIntent(message);
  
  // Call OpenAI
  const completion = await openai.chat.completions.create({
    model: 'gpt-4',
    messages,
    max_tokens: 500,
  });
  
  const reply = completion.choices[0].message.content;
  
  // Save to history
  await saveMessage(sessionId, userId, 'user', message);
  await saveMessage(sessionId, userId, 'assistant', reply, { intent });
  
  res.json({
    reply,
    sessionId,
    intent,
    suggestions: getSuggestions(intent),
  });
}
```

---

## 7.3 Intent Detection

```javascript
const detectIntent = (message) => {
  const lower = message.toLowerCase();
  
  if (lower.includes('try on') || lower.includes('ai') || lower.includes('look on me')) {
    return 'ai_try_on';
  }
  if (lower.includes('order') && (lower.includes('where') || lower.includes('status'))) {
    return 'order_status';
  }
  if (lower.includes('return') || lower.includes('refund')) {
    return 'returns';
  }
  if (lower.includes('shipping') || lower.includes('delivery')) {
    return 'shipping';
  }
  if (lower.includes('size')) {
    return 'sizing';
  }
  
  return 'general';
};

const getSuggestions = (intent) => {
  const suggestions = {
    ai_try_on: ['Upload Photo'],
    order_status: ['Enter Email', 'Track Order'],
    returns: ['Start Return', 'Return Policy'],
    shipping: ['Delivery Info', 'Tracking'],
    sizing: ['Size Guide', 'Measurements'],
    general: ['New Arrivals', 'Help'],
  };
  return suggestions[intent] || suggestions.general;
};
```

---

## 7.4 Frontend Integration

### Chat Widget Updates
```javascript
const EvaWidget = () => {
  const [sessionId, setSessionId] = useState(generateSessionId());
  
  const sendMessage = async (message) => {
    const response = await api.post('/ai/chat', {
      message,
      sessionId,
    });
    
    if (response.data.intent === 'ai_try_on') {
      // Trigger AI Try-On flow
      openAITryOnModal();
    }
    
    return response.data;
  };
  
  return (/* Existing UI */);
};
```

---

## Checklist

- [ ] OpenAI configured
- [ ] Chat endpoint
- [ ] Intent detection
- [ ] Chat history storage
- [ ] Frontend widget
- [ ] Product search via chat
- [ ] Order status via chat
- [ ] AI Try-On trigger

---

## Next Steps

After Phase 7, proceed to [Phase 8: Launch](./phase-8-launch.md)
