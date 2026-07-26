# EveStore Documentation

Welcome to the EveStore project documentation.

## Quick Links

### Project
- [Overview](./project/overview.md)
- [Current State](./project/current-state.md)
- [Requirements](./project/requirements.md)
- [Glossary](./project/glossary.md)

### Domain
- [Entities](./domain/entities.md)
- [Algeria Data](./domain/algeria-data.md)
- [Product Types](./domain/product-types.md)

### Users
- [Actors](./users/actors.md)
- [Use Cases](./users/use-cases.md)
- [User Stories](./users/user-stories.md)
- [Edge Cases](./users/edge-cases.md)
- [User Flows](./users/user-flows.md)

### Design
- [UX Guidelines](./design/ux.md)
- [Components](./design/components.md)
- [Responsive](./design/responsive.md)

### API
- [Overview](./api/index.md)
- [Auth](./api/auth.md)
- [Products](./api/products.md)
- [Orders](./api/orders.md)
- [Payments](./api/payments.md)
- [AI Services](./api/ai.md)

### Implementation
- [Phases Overview](./implementation/phases.md)
- [Phase 1: Backend Setup](./implementation/phase-1-backend.md)
- [Phase 2: Integration](./implementation/phase-2-integration.md)
- [Phase 3: Payments](./implementation/phase-3-payments.md)
- [Phase 4: Polish](./implementation/phase-4-polish.md)
- [Phase 5: i18n](./implementation/phase-5-i18n.md)
- [Phase 6: AR](./implementation/phase-6-ar.md)
- [Phase 7: Chatbot](./implementation/phase-7-chatbot.md)
- [Phase 8: Launch](./implementation/phase-8-launch.md)

### Operations
- [Deployment](./operations/deployment.md)
- [Environment Variables](./operations/environment.md)
- [Services Setup](./operations/services.md)

---

## Project Status

| Phase | Status | Description |
|-------|--------|-------------|
| Frontend | ✅ 90% Complete | UI/UX implemented, needs backend integration |
| Phase 1 | ✅ Done | Backend setup (foundation built) |
| Phase 2 | ⬜ Next | Frontend + Backend integration |
| Phase 3 | 🔶 Deferred | Chargily payments (for later) |
| Phase 4 | ⬜ Pending | Polish |
| Phase 5 | ⬜ Pending | i18n + RTL |
| Phase 6 | 🔶 Deferred | AR integration (for later) |
| Phase 7 | 🔶 Deferred | Eva chatbot (for later) |
| Phase 8 | ⬜ Pending | MVP Launch |

### Deferred Features (Not in MVP)
- Chargily Pay (EDAHABIA/CIB)
- AI Try-On (Gemini)
- AR Features (MyWebAR)
- Eva Chatbot (OpenAI)

These will be added after MVP launch.

---

## Tech Stack

| Component | Technology | Status |
|-----------|------------|--------|
| Frontend | React (CRA) + JavaScript + CSS (BEM) | ✅ Built |
| Backend | Node.js + Express | ✅ Built |
| Database | PostgreSQL (Neon) + Prisma | ✅ Built |
| Media | Cloudinary | ✅ Built |
| Payments | COD | ✅ Built |
| Payments | Chargily Pay (EDAHABIA/CIB) | 🔶 Deferred |
| AI Chatbot | OpenAI (Eva) | 🔶 Deferred |
| AI Images | Gemini | 🔶 Deferred |
| AR | MyWebAR + Three.js | 🔶 Deferred |
| i18n | EN / AR (RTL) / FR | ⬜ Pending |

## User Actors (8)

| Actor | Description |
|-------|-------------|
| Visitor | Unauthenticated user browsing the site |
| Customer | Registered user with full shopping capabilities |
| Administrator | Platform super-user with full access |
| Catalogue Manager | Product, category, and inventory management |
| Delivery Manager | Order status and shipping management |
| Finance Manager | Payment validation and reporting |
| Marketing Manager | Promotions and featured products |
| AR/3D Developer | 3D model management and AR testing |

---

## Getting Started

1. Read the [Project Overview](./project/overview.md)
2. Review the [Current State](./project/current-state.md)
3. Understand the [User Flows](./users/user-flows.md)
4. Follow the [Implementation Phases](./implementation/phases.md)

---

## Contributing

When making changes:
1. Update relevant documentation
2. Follow the [Code Style](../AGENTS.md)
3. Test all user flows
4. Update diagrams if UI changes
