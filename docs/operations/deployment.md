# EveStore - Deployment Guide

## Overview

Deploy EveStore to production.

---

## Backend Deployment

### Option 1: Railway

1. Connect GitHub repo
2. Add environment variables
3. Deploy

```bash
# railway.toml
[build]
command = "npm install && npx prisma migrate deploy"

[deploy]
restart = "always"
port = 5000
healthCheck = "/api/health"
```

### Option 2: Render

1. Connect GitHub repo
2. Create Web Service
3. Configure:

```yaml
# render.yaml
services:
  - type: web
    name: api
    env: node
    buildCommand: npm install && npx prisma migrate deploy
    startCommand: node src/index.js
    envVars:
      - key: DATABASE_URL
      - key: JWT_SECRET
      - key: NODE_ENV
        value: production
```

---

## Frontend Deployment

### Option 1: Vercel

1. Connect GitHub repo
2. Configure:

```json
// vercel.json
{
  "buildCommand": "npm run build",
  "outputDirectory": "build",
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ],
  "env": {
    "REACT_APP_API_URL": "@api-url"
  }
}
```

3. Add environment variable `api-url`

### Option 2: Netlify

```toml
# netlify.toml
[build]
  command = "npm run build"
  publish = "build"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

---

## Database

### Neon Production

1. Create production branch
2. Update connection string
3. Run migrations

```bash
npx prisma migrate deploy
```

---

## Domain Configuration

### DNS Setup
```
# A records
api.evestore.com    → API server IP
www.evestore.com     → Vercel/Netlify CDN

# CNAME
evestore.com         → www (redirect)
```

### SSL
- Automatic via Vercel/Netlify/Railway
- Let's Encrypt for custom servers

---

## Post-Deployment

### Checklist
- [ ] API health check working
- [ ] Frontend loads correctly
- [ ] API URL configured
- [ ] Payments in live mode
- [ ] Email notifications working
- [ ] Monitoring active

---

## Related Documentation

- [Environment Variables](./environment.md)
- [Services Setup](./services.md)
