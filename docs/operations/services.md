# EveStore - Services Setup

## Overview

Third-party services required for EveStore.

---

## 1. Neon PostgreSQL

### Sign Up
1. Visit [neon.tech](https://neon.tech)
2. Create account
3. Create new project
4. Copy connection string

### Free Tier
- 0.5 GB storage
- 3 branches
- Unlimited projects

### Connection String
```
postgresql://user:password@ep-cool-name-123456.us-east-2.aws.neon.tech/neondb?sslmode=require
```

---

## 2. Cloudinary

### Sign Up
1. Visit [cloudinary.com](https://cloudinary.com)
2. Create free account
3. Copy credentials

### SDK Installation
```bash
npm install cloudinary
```

### Usage
```javascript
const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const upload = await cloudinary.uploader.upload('image.jpg');
```

---

## 3. Chargily Pay

### Sign Up
1. Visit [chargily.com](https://www.chargily.com)
2. Create merchant account
3. Get API key from dashboard

### Test Mode
- Use test API key for development
- Switch to live key for production

### Webhook Setup
```
URL: https://api.evestore.com/api/payments/webhook
Events: checkout.completed
```

---

## 4. OpenAI (Phase 7)

### Sign Up
1. Visit [platform.openai.com](https://platform.openai.com)
2. Create account
3. Generate API key

### Usage Limits
- Set usage limits to avoid surprises
- Monitor usage in dashboard

### Pricing
- Pay per token
- GPT-4 is more expensive than GPT-3.5

---

## 5. Gemini (Phase 6)

### Sign Up
1. Visit [ai.google.dev](https://ai.google.dev)
2. Create project
3. Get API key

### Pricing
- Free tier available
- Pay as you go after limit

---

## 6. MyWebAR

### Current Status
- Already in use via URLs in products
- No deep API integration

### Future
- Create new AR experiences
- Manage via MyWebAR dashboard

---

## Services Summary

| Service | Purpose | Status |
|---------|---------|--------|
| Neon | Database | Needed |
| Cloudinary | Media storage | Needed (Phase 6) |
| Chargily | Payments | Needed (Phase 3) |
| OpenAI | Chatbot | Needed (Phase 7) |
| Gemini | AI Images | Needed (Phase 6) |
| MyWebAR | AR Experiences | Already in use |

---

## Related Documentation

- [Environment Variables](./environment.md)
- [Deployment](./deployment.md)
