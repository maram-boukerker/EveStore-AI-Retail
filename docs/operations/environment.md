# EveStore - Environment Variables

## Backend

### Required Variables

```bash
# .env (backend)

# Database
DATABASE_URL=postgresql://user:password@host:5432/dbname?sslmode=require

# JWT
JWT_SECRET=your-super-secret-jwt-key-minimum-32-characters
JWT_REFRESH_SECRET=another-super-secret-refresh-key-minimum-32-chars
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Server
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000

# Chargily (Phase 3)
CHARGILY_API_KEY=chapi_...
CHARGILY_WEBHOOK_SECRET=...

# OpenAI (Phase 7)
OPENAI_API_KEY=sk-...

# Gemini (Phase 6)
GEMINI_API_KEY=...

# Cloudinary (Phase 6)
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...

# Email (optional)
SENDGRID_API_KEY=...
EMAIL_FROM=noreply@evestore.com
```

---

## Frontend

```bash
# .env (frontend)

# API
REACT_APP_API_URL=http://localhost:5000/api

# For production
# REACT_APP_API_URL=https://api.evestore.com
```

---

## Example .env Files

### backend/.env.example
```bash
# Copy this file to .env and fill in values

DATABASE_URL=postgresql://user:password@host:5432/dbname
JWT_SECRET=change-this-to-a-secure-random-string
JWT_REFRESH_SECRET=change-this-too
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
```

### frontend/.env.example
```bash
REACT_APP_API_URL=http://localhost:5000/api
```

---

## Related Documentation

- [Deployment](./deployment.md)
- [Services Setup](./services.md)
