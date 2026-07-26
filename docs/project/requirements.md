# EveStore - Requirements

## Requirements Status: LOCKED

All requirements below are final and should not be changed without approval.

---

## Tech Stack

| Component | Technology | Version |
|-----------|------------|---------|
| Frontend | React (CRA) | 19.x |
| Backend | Node.js + Express | 20.x |
| Database | PostgreSQL (Neon) | - |
| Cache | Redis | - |
| Payments | Chargily Pay | v2 |
| Media | Cloudinary | - |
| Chatbot | OpenAI | - |
| AI Images | Gemini | Direct API |
| AR | MyWebAR + Three.js | - |
| Routing | React Router | v7 |

---

## Core Features

### Priority 0 (MVP)
- [x] Product Catalog
- [x] Shopping Cart
- [x] User Authentication
- [x] Checkout Flow
- [ ] Backend API
- [ ] Real Database

### Priority 1 (Essential)
- [x] Wishlist
- [x] Order Management
- [x] Address Management
- [ ] Payment Integration
- [ ] Email Notifications

### Priority 2 (Important)
- [x] Size Guide (UI ready)
- [ ] Multi-language (EN/AR/FR)
- [ ] RTL Support
- [ ] AI Try-On (Gemini)

### Priority 3 (Enhancement)
- [ ] Eva Chatbot (OpenAI)
- [ ] AR Features
- [ ] Social Sharing

---

## User Roles

| Role | Description | Access |
|------|-------------|--------|
| Guest | Unauthenticated user | Browse, search, cart |
| Customer | Registered user | Full shopping + account |
| Administrator | Platform super-user | Dashboard, user management, system config |
| Catalogue Manager | Product management | CRUD products, categories, stock, 3D models |
| Delivery Manager | Logistics | Order status, shipping zones, delivery tracking |
| Finance Manager | Financial oversight | Payment validation, reports |
| Marketing Manager | Promotions | Discounts, featured products |
| AR/3D Developer | AR content | 3D model upload, testing |

---

## Functional Requirements

### Module 1: User Account Management (RF-01, RF-02)

| ID | Requirement | Details |
|----|-------------|---------|
| RF-01 | Registration & Authentication | Email/password registration, Google/Facebook OAuth 2.0, password recovery, email verification, logout |
| RF-02 | Profile Management | Edit personal info, manage addresses, enter measurements (height, bust, waist, hips), style preferences, order history, wishlist, order tracking |

### Module 2: Product Catalogue (RF-03, RF-04)

| ID | Requirement | Details |
|----|-------------|---------|
| RF-03 | Navigation & Search | Browse without account, keyword search, categories (Dresses, Coats, Tops, Trousers, Accessories, Shoes), collections (Best Sellers, New Arrivals, Limited Editions), filters (size, color, price, material, occasion, AR availability), sort options, search auto-completion, recent history |
| RF-04 | Product Page | Image gallery, 3D model view, AR preview button, size guide, size/color selector with stock indicator, customer reviews, related products, wishlist button |

### Module 3: Cart & Order (RF-05 to RF-09)

| ID | Requirement | Details |
|----|-------------|---------|
| RF-05 | Cart Management | Add/remove items, update quantity, auto-save between sessions, summary with subtotal/delivery/total, promo codes |
| RF-06 | Checkout | Select delivery address, choose delivery method (standard/express/collection point), order summary, confirmation |
| RF-07 | Payment | EDAHABIA card payment, CIB card payment, cash on delivery, PDF invoice generation |
| RF-08 | Order Tracking | Real-time status: pending → shipped → delivered |
| RF-09 | Support | Contact Us form, chatbot Eva |

### Module 4: Augmented Reality (RF-10, RF-11)

| ID | Requirement | Details |
|----|-------------|---------|
| RF-10 | Virtual Try-On | Real-time garment overlay, change color in AR, capture photo/video, share functionality |
| RF-11 | 3D Visualization | 360° rotation, zoom, color change, virtual placement in environment, try-on for jewelry/glasses/hats |

### Module 5: Chatbot Eva (RF-12)

| ID | Requirement | Details |
|----|-------------|---------|
| RF-12 | Capabilities | Answer product questions (size, availability, material), suggest products, navigation help |

### Module 6: Administration (RF-13 to RF-17)

| ID | Requirement | Details |
|----|-------------|---------|
| RF-13 | Admin Dashboard | Dashboard KPIs, user management, system settings, audit logs, enable/disable chatbot, reports |
| RF-14 | Catalogue Management | Product CRUD, category/collection management, images, price, stock, variants (size/color), link 3D models (.glb/.gltf), bulk import/export |
| RF-15 | Delivery Management | View orders, update status, customer info, confirm deliveries, manage shipping fees/zones, bulk import/export |
| RF-16 | Finance Management | View payment records, validate payments, generate reports |
| RF-17 | Marketing Management | Manage promotions, featured products, bulk import/export |

---

## Product Types

### Type 1: No AR
- Images only
- Basic product info
- Standard checkout

### Type 2: Basic AR
- 3D model viewer
- AI Try-On (photo upload)

### Type 3: Advanced AR
- All Basic features
- See in Space (MyWebAR)
- Virtual Try-On (MyWebAR)

---

## Payment Methods

| Method | Code | Status |
|--------|------|--------|
| Cash on Delivery | cod | ✅ Ready |
| EDAHABIA | edahabia | Via Chargily |
| CIB | cib | Via Chargily |

---

## Shipping Configuration

| Setting | Value |
|---------|-------|
| Default Cost | 600 DZD |
| Free Threshold | 5000 DZD |
| Free Above Threshold | Yes |
| Express Delivery | 1500 DZD |
| Collection Point | 400 DZD |

---

## Supported Languages

| Language | Code | Direction |
|----------|------|-----------|
| English | en | LTR |
| Arabic | ar | RTL |
| French | fr | LTR |

---

## Database Requirements

### Required Models
- User (with addresses, orders, wishlists)
- Product (with variants, categories)
- Category (hierarchical)
- Order (with items, shipping)
- Address
- Wishlist
- RefreshToken
- AIGeneratedImage
- ChatMessage

### Required Enums
- Role (customer, admin, catalogue_manager, delivery_manager, finance_manager, marketing_manager, ar_developer)
- OrderStatus (pending, confirmed, shipped, delivered, cancelled)
- PaymentMethod (cod, edahabia, cib)
- PaymentStatus (pending, paid, failed, refunded)
- ArLevel (none, basic, advanced)

---

## API Requirements

### Authentication
- JWT access token (15 min expiry)
- Refresh token (7 days expiry)
- Password reset via email
- Email verification

### REST Conventions
- Prefix: `/api`
- Format: `application/json`
- Errors: `{ error: string, details?: object }`
- Auth: `Authorization: Bearer <token>`

---

## Security Requirements

- Password hashing (bcrypt/argon2)
- Input validation (Zod/Joi)
- Rate limiting
- CORS configuration
- Helmet security headers
- SQL injection prevention (Prisma)
- XSS prevention
- HTTPS/TLS 1.3 encryption
- GDPR compliance (consent, erasure, portability)
- CSRF protection
- 2FA for internal admin accounts
- PCI-DSS compliance for payments

---

## Performance Requirements

- Web page loading: <3 seconds
- AR model loading: <5 seconds
- AR try-on: ≥30 fps on recent devices
- Capacity: ≥500 simultaneous active users
- First Contentful Paint: < 1.5s
- Time to Interactive: < 3s
- Lighthouse Score: > 90
- Image optimization (WebP, lazy loading)

---

## Accessibility Requirements

- WCAG 2.1 Level AA compliance
- Sufficient color contrast
- Full keyboard navigation
- Screen reader compatibility with ARIA
- Focus management
- ARIA labels on interactive elements

## Compatibility Requirements

- Responsive: mobile, tablet, desktop
- Browsers: Chrome, Firefox, Safari, Edge
- Mobile: iOS 14+, Android 9+
- AR: WebAR (MyWebAR), ARKit, ARCore
- Graceful degradation: 360° photos when AR unsupported

---

## Algeria-Specific

### Wilayas
- 58 current + 11 announced = 69 total
- Must support all Algerian provinces

### Currency
- Algerian Dinar (DZD)
- Display: "X DA"

### Phone
- Format: +213XXXXXXXXX

---

## Third-Party Services

### Required
- [ ] Neon PostgreSQL (database)
- [ ] Cloudinary (media storage)
- [ ] Chargily Pay (payments)
- [ ] Redis (caching, sessions)

### Optional
- [ ] OpenAI (Eva chatbot)
- [ ] Gemini (AI try-on)
- [ ] MyWebAR (AR experiences)

---

## Acceptance Criteria

### High Priority (Core Delivery - P0)

| ID | Criterion | Description |
|----|-----------|-------------|
| AC-01 | Visitor can browse catalogue | Visitor accesses website without login and views product listings |
| AC-02 | Visitor can view product details | Visitor clicks product and views images, description, price |
| AC-03 | Customer can register and login | Customer creates account and logs in successfully |
| AC-04 | Customer can search and filter | Customer searches products, applies filters, sorts results |
| AC-05 | Customer can view 3D model | Customer views 3D product model with rotation/zoom |
| AC-06 | Customer can launch AR preview | Customer accesses AR features on supported devices |
| AC-07 | Customer can manage cart | Customer adds, removes, updates cart items |
| AC-08 | Customer can place order | Customer completes checkout with delivery and payment |
| AC-09 | Customer can pay with COD/EDAHABIA | Customer selects payment method and completes transaction |
| AC-10 | Customer can track order | Customer views order status from account |
| AC-11 | Admin can view dashboard | Admin sees KPIs, users, orders, revenue |
| AC-12 | Admin can manage users | Admin activates/deactivates user accounts |
| AC-13 | Admin can access audit logs | Admin views logs of system actions |
| AC-14 | Catalogue Manager can CRUD products | Catalogue Manager creates, edits, deletes products |
| AC-15 | Catalogue Manager can link 3D models | Catalogue Manager uploads and links .glb/.gltf files |
| AC-16 | Delivery Manager can update orders | Delivery Manager changes order status (confirmed/shipped/delivered) |
| AC-17 | Delivery Manager can manage shipping | Delivery Manager sets shipping zones and fees |
| AC-18 | Application performance | Pages load in <3 seconds, no critical errors |

### Medium Priority (Important - P1)

| ID | Criterion | Description |
|----|-----------|-------------|
| AC-19 | Customer can interact with Eva | Customer chats with chatbot for product queries |
| AC-20 | Finance Manager can view payments | Finance Manager sees all payment records |
| AC-21 | Finance Manager can generate reports | Finance Manager exports financial reports |
| AC-22 | Marketing Manager can manage promotions | Marketing Manager creates promo codes |
| AC-23 | Marketing Manager can feature products | Marketing Manager selects featured items |
| AC-24 | AR/3D Developer can test models | AR/3D Developer tests AR on multiple devices |

---

## Related Documentation

- [Overview](./overview.md) - Project overview
- [Current State](./current-state.md) - What's implemented
- [User Flows](../users/user-flows.md) - User journeys
- [Implementation Phases](../implementation/phases.md) - Development plan
