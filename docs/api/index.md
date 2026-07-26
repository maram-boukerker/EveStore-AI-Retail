# EveStore - API Documentation

## Overview

RESTful API built with Node.js + Express + Prisma.

**Base URL:** `http://localhost:5000/api`

---

## API Overview

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | Create account |
| POST | `/auth/login` | Login |
| POST | `/auth/logout` | Logout |
| POST | `/auth/refresh` | Refresh token |
| POST | `/auth/forgot-password` | Reset password |
| GET | `/auth/me` | Get current user |
| PATCH | `/auth/me` | Update profile |

### Products
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/products` | List products |
| GET | `/products/:slug` | Get by slug |
| GET | `/products/featured` | Featured products |
| GET | `/categories` | All categories |

### Orders
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/orders` | User's orders |
| GET | `/orders/:id` | Order details |
| POST | `/orders` | Create order |
| PATCH | `/orders/:id/cancel` | Cancel order |

### Wishlist
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/wishlist` | User's wishlist |
| POST | `/wishlist` | Add product |
| DELETE | `/wishlist/:productId` | Remove |

### Addresses
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/addresses` | User's addresses |
| POST | `/addresses` | Add address |
| PATCH | `/addresses/:id` | Update |
| DELETE | `/addresses/:id` | Delete |

### Payments
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/payments/checkout` | Create checkout |
| GET | `/payments/:id` | Check status |
| POST | `/payments/webhook` | Chargily callback |

### AI Services
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/ai/try-on` | AI image generation |
| POST | `/ai/chat` | Eva chatbot |

### Admin
| Method | Endpoint | Description |
|--------|----------|-------------|
| CRUD | `/admin/products` | Manage products |
| CRUD | `/admin/orders` | Manage orders |

---

## Request/Response Format

### Success Response
```json
{
  "data": { ... },
  "message": "Success message"
}
```

### Error Response
```json
{
  "error": "Error message",
  "details": { ... }
}
```

### Pagination
```json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "totalPages": 5
  }
}
```

---

## Authentication

### Bearer Token
```
Authorization: Bearer <jwt_token>
```

### Cookies
- `accessToken`: JWT (15 min)
- `refreshToken`: httpOnly cookie (7 days)

---

## Rate Limiting

- 100 requests per minute (authenticated)
- 20 requests per minute (guest)
- 5 requests per minute (auth endpoints)

---

## Related Documentation

- [Auth Endpoints](./auth.md)
- [Products Endpoints](./products.md)
- [Orders Endpoints](./orders.md)
- [Payments Endpoints](./payments.md)
- [AI Endpoints](./ai.md)
