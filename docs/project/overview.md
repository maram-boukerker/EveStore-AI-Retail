# EveStore - Project Overview

## What is EveStore?

EveStore is an Algerian fashion e-commerce platform built with a modern tech stack, featuring AI-powered experiences and augmented reality product visualization.

## Vision

An elevated shopping experience for the Algerian woman who values quality, heritage, and effortless style. EveStore combines traditional elegance with cutting-edge technology.

## Brand Identity

- **Name**: Eve (from "Evening", "Elegance", "Elevate")
- **Tagline**: "Elevate her"
- **Aesthetic**: Feminine, premium, minimalist luxury
- **Target Audience**: Women in Algeria seeking quality fashion

## Project Structure

```
evestore/
├── frontend/              # React CRA application
├── backend/              # Node.js + Express API
├── docs/                 # Documentation
└── mobile/               # React Native (future)
```

## Frontend Overview

### Current State
- ✅ Complete UI/UX implementation
- ✅ Product catalog with filters and search
- ✅ Shopping cart with variants
- ✅ Wishlist functionality
- ✅ Checkout flow
- ✅ Account management
- ✅ 3D product viewer (Three.js)
- ✅ AR modal (MyWebAR iframe)
- ✅ Responsive design
- ⬜ Backend integration needed
- ⬜ AI services integration

### Tech Stack
- **Framework**: React (Create React App)
- **Routing**: React Router v7
- **State**: React Context + localStorage
- **Styling**: CSS with BEM methodology
- **Icons**: react-icons
- **3D**: Three.js
- **API Client**: Axios

## Backend Overview

### Tech Stack
- **Runtime**: Node.js 20+
- **Framework**: Express.js
- **Database**: PostgreSQL (Neon)
- **ORM**: Prisma
- **Authentication**: JWT + Refresh Tokens
- **Validation**: express-validator / Zod

### API Structure
```
/api
├── /auth            # Authentication
├── /products        # Products & Categories
├── /orders          # Order management
├── /payments        # Chargily integration
├── /wishlist        # Wishlist
├── /addresses       # User addresses
├── /ai              # AI services (Eva, Gemini)
└── /admin           # Admin endpoints
```

## Key Features

### E-Commerce
- Product browsing with infinite scroll
- Advanced filtering (category, color, price, collection)
- Smart search with autocomplete
- Multi-variant products (size, color, pattern)
- Shopping cart with promo codes
- Multiple payment methods

### AR & AI
- 3D product visualization
- Virtual try-on experiences
- AI-powered chatbot (Eva)
- AI image generation for try-on

### User Experience
- Multi-language support (EN/AR/FR)
- RTL layout for Arabic
- Responsive design (mobile-first)
- Smooth animations
- Accessible interfaces

## Algeria-Specific Features

- ✅ Wilaya selection (58 current + 11 announced = 69)
- ✅ Payment via Chargily (EDAHABIA, CIB)
- ✅ Cash on Delivery
- ✅ Arabic language with RTL
- ✅ Localized shipping calculations

## Future Roadmap

1. **Phase 1**: Backend setup
2. **Phase 2**: Frontend + Backend integration
3. **Phase 3**: Chargily payments
4. **Phase 4**: Polish and optimization
5. **Phase 5**: i18n + RTL implementation
6. **Phase 6**: AR integration
7. **Phase 7**: Eva chatbot
8. **Phase 8**: Launch

## Related Documentation

- [Current State](./current-state.md) - What's implemented
- [Requirements](./requirements.md) - Locked requirements
- [User Flows](../users/user-flows.md) - User journeys
- [Implementation Phases](../implementation/phases.md) - Development plan
