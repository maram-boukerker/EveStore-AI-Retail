# EveStore - Phase 1: Backend Setup

**Duration:** 2 weeks  
**Status:** ⬜ Pending

---

## 1.1 Project Setup

### Create Backend Folder
```bash
mkdir backend
cd backend
npm init -y
```

### Install Dependencies
```bash
# Core
npm install express cors helmet morgan dotenv

# Database
npm install @prisma/client prisma

# Auth
npm install jsonwebtoken bcryptjs

# Validation
npm install express-validator zod

# File uploads
npm install multer cloudinary

# Utilities
npm install uuid dayjs

# Dev
npm install -D nodemon ts-node typescript
```

### Folder Structure
```
backend/
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── src/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   ├── data/
│   └── index.js
├── tests/
├── package.json
└── .env.example
```

---

## 1.2 Database Setup

### 1.2.1 Neon Database

1. Create account at [neon.tech](https://neon.tech)
2. Create new project
3. Copy connection string

### 1.2.2 Prisma Schema

Create `prisma/schema.prisma` with all models from [entities.md](../domain/entities.md):

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id               String   @id @default(uuid())
  email            String   @unique
  passwordHash     String
  firstName        String
  lastName         String
  phone            String?
  role             Role     @default(customer)
  avatar           String?
  isEmailVerified  Boolean  @default(false)
  // ... relations
}

enum Role {
  customer
  admin
}

enum OrderStatus {
  pending
  confirmed
  shipped
  delivered
  cancelled
}

// ... all models from entities.md
```

### 1.2.3 Run Migration
```bash
npx prisma migrate dev --name init
```

---

## 1.3 Authentication

### 1.3.1 JWT Setup

```javascript
// src/utils/jwtHelper.js
const jwt = require('jsonwebtoken');

const accessToken = jwt.sign(
  { userId, role },
  process.env.JWT_SECRET,
  { expiresIn: '15m' }
);

const refreshToken = jwt.sign(
  { userId },
  process.env.JWT_REFRESH_SECRET,
  { expiresIn: '7d' }
);
```

### 1.3.2 Auth Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth/register` | POST | Create account |
| `/api/auth/login` | POST | Login |
| `/api/auth/logout` | POST | Logout |
| `/api/auth/refresh` | POST | Refresh token |
| `/api/auth/forgot-password` | POST | Request reset |
| `/api/auth/reset-password` | POST | Reset with token |
| `/api/auth/me` | GET | Get user |
| `/api/auth/me` | PATCH | Update user |

### 1.3.3 Password Reset Flow

1. User requests reset
2. Generate reset token
3. Send email with link
4. User clicks link
5. Submit new password
6. Validate token
7. Update password

---

## 1.4 API Endpoints

### Products

```javascript
// GET /api/products
// Query: ?page=1&limit=20&category=1&minPrice=1000&maxPrice=5000&sort=newest

// Response
{
  data: [...products],
  pagination: { page, limit, total, totalPages }
}
```

### Categories

```javascript
// GET /api/categories
// Response: Tree structure with children
```

### Orders

```javascript
// POST /api/orders
{
  items: [...],
  shippingAddress: {...},
  paymentMethod: 'cod' | 'edahabia' | 'cib',
  deliveryMethod: 'standard' | 'express' | 'collection'
}
```

### Wishlist

```javascript
// GET /api/wishlist
// POST /api/wishlist { productId }
// DELETE /api/wishlist/:productId
```

### Addresses

```javascript
// GET /api/addresses
// POST /api/addresses { ... }
// PATCH /api/addresses/:id { ... }
// DELETE /api/addresses/:id
```

---

## 1.5 Middleware

### Error Handler
```javascript
// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error'
  });
});
```

### Rate Limiter
```javascript
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100
});
```

### Validation
```javascript
const { body, param, query } = require('express-validator');

router.post('/register',
  body('email').isEmail(),
  body('password').isLength({ min: 6 }),
  // ...
);
```

---

## 1.6 Seed Data

Create `prisma/seed.js` with:
- Admin user
- Sample categories
- Sample products
- Sample collections

---

## 1.7 Testing

### Unit Tests (Jest)
```bash
npm install -D jest supertest
```

### Test Coverage
- Auth endpoints
- Product CRUD
- Order creation
- Validation

---

## Checklist

- [ ] Express server running on port 5000
- [ ] PostgreSQL connected via Prisma
- [ ] All models created
- [ ] Migrations run
- [ ] Seed data created
- [ ] Auth working (register, login, JWT)
- [ ] Products API working
- [ ] Categories API working
- [ ] Orders API working
- [ ] Wishlist API working
- [ ] Addresses API working
- [ ] Error handling in place
- [ ] Rate limiting configured
- [ ] Tests passing

---

## Next Steps

After Phase 1, proceed to [Phase 2: Integration](./phase-2-integration.md)
