# EveStore - Phase 8: Launch

**Duration:** 1 week  
**Status:** ⬜ Pending

---

## Overview

Prepare and deploy EveStore to production.

---

## 8.1 Pre-Launch Checklist

### Backend
- [ ] Environment variables set
- [ ] Database migrations run
- [ ] Seed data in production
- [ ] API rate limiting
- [ ] CORS configured
- [ ] Error logging
- [ ] Health check endpoint

### Frontend
- [ ] API URL updated
- [ ] Meta tags
- [ ] Sitemap.xml
- [ ] Robots.txt
- [ ] Favicon
- [ ] 404 page
- [ ] Error boundary

### Security
- [ ] HTTPS enabled
- [ ] Security headers
- [ ] Input validation
- [ ] SQL injection prevention
- [ ] XSS prevention

---

## 8.2 Deployment

### Backend (Railway/Render)

```bash
# railway.toml
[build]
command = "npm install && npx prisma migrate deploy"

[deploy]
restart = "always"
port = 5000
```

### Frontend (Vercel)

```bash
# vercel.json
{
  "buildCommand": "npm run build",
  "outputDirectory": "build",
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

### Environment Variables

**Backend (.env)**
```
DATABASE_URL=postgresql://...
JWT_SECRET=...
JWT_REFRESH_SECRET=...
CHARGILY_API_KEY=...
OPENAI_API_KEY=...
GEMINI_API_KEY=...
CLOUDINARY_URL=...
```

**Frontend (.env.production)**
```
REACT_APP_API_URL=https://api.evestore.com
```

---

## 8.3 Monitoring

### Error Tracking
- Sentry or similar
- Error boundaries
- API error logging

### Analytics
- Page views
- User behavior
- Conversion funnels

### Uptime
- Health check endpoint
- Uptime monitoring

---

## 8.4 Testing

### Smoke Tests
- Homepage loads
- Product listing works
- Cart works
- Checkout works

### Payment Test
- Test Chargily in sandbox
- Verify webhook

---

## 8.5 Launch Checklist

- [ ] All phases complete
- [ ] No critical bugs
- [ ] Performance acceptable
- [ ] Mobile working
- [ ] Payments working
- [ ] SSL certificates
- [ ] Domain configured
- [ ] Email notifications
- [ ] Social links
- [ ] Legal pages (Privacy, Terms)

---

## Congratulations! 🎉

EveStore is now live!

---

## Related Documentation

- [Deployment](../operations/deployment.md)
- [Environment Variables](../operations/environment.md)
- [Services Setup](../operations/services.md)
