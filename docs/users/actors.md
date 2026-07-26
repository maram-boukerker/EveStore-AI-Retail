# EveStore - User Actors

## Actor Overview

```
Internet User
    |
    +---> Guest User ---> Registered Customer
    |
    +---> Admin
           |
           +---> Catalogue Manager
           +---> Delivery Manager  
           +---> Finance Manager
           +---> Marketing Manager
           +---> AR/3D Developer

Chatbot
    |
    +---> Eva (AI Assistant)
```

---

## 1. Guest User

### Description
An unauthenticated visitor browsing the website.

### Capabilities
- Browse products (listing + detail)
- Search products
- Filter products
- View product AR (3D model, MyWebAR if available)
- View AI-generated images
- Add items to cart (stored locally)
- Chat with Eva chatbot
- View Eva chatbot UI
- Create account
- Login

### Limitations
- Cannot place orders
- Cannot save wishlist to account
- Cart not persisted across devices
- Cannot view order history
- AI Try-On requires account
- Cannot access account page

### User Data
- Cart stored in localStorage
- Search history stored in localStorage
- Session ID for chatbot

---

## 2. Registered Customer

### Description
An authenticated user who has registered and logged in.

### Capabilities (includes Guest capabilities)
- Place orders
- View order history
- Track order status
- Manage addresses (CRUD)
- Wishlist management (persisted to account)
- AI Try-On generation
- Eva chatbot with order context
- Profile management
- Share wishlist via link
- Save style preferences
- Save measurements for AR

### Limitations
- Cannot manage products
- Cannot view other users' orders
- Cannot access admin panel
- Cannot process refunds

### User Data
- Profile (name, email, phone, avatar)
- Addresses (multiple)
- Orders (history)
- Wishlist (persisted)
- Style preferences
- Measurements
- Chat history

---

## 3. Admin

### Description
Store administrator with elevated permissions.

### Capabilities (includes Registered Customer capabilities)
- CRUD products
- CRUD categories
- Manage orders (update status, track)
- View analytics dashboard
- Manage users (view, disable)
- Configure settings
- View all orders
- Process returns

### Access
- Separate admin panel (/admin)
- Requires role=admin in database
- Protected API routes

### Limitations
- Cannot access frontend as regular customer
- Cannot modify own admin account

---

## 4. Catalogue Manager

### Description
User responsible for managing the product catalogue, categories, collections, and inventory.

### Capabilities (includes Registered Customer capabilities)
- CRUD products
- CRUD categories
- CRUD collections
- Manage product variants (size, color, stock)
- Upload and link 3D models (.glb/.gltf)
- Manage product images
- Set product pricing
- Manage inventory
- Bulk import/export products
- Manage product tags

### Access
- Requires role=catalogue_manager in database
- Protected API routes
- Admin panel access (/admin/catalogue)

### Limitations
- Cannot access financial data
- Cannot manage users
- Cannot access system settings

---

## 5. Delivery Manager

### Description
User responsible for managing orders, shipping, and delivery operations.

### Capabilities (includes Registered Customer capabilities)
- View all orders
- Update order status
- Add tracking numbers
- Cancel orders
- Manage shipping zones
- Set shipping fees
- Manage delivery methods
- View delivery reports
- Bulk export orders

### Access
- Requires role=delivery_manager in database
- Protected API routes
- Admin panel access (/admin/delivery)

### Limitations
- Cannot access financial data
- Cannot manage products
- Cannot access system settings

---

## 6. Finance Manager

### Description
User responsible for financial oversight, payment validation, and reporting.

### Capabilities (includes Registered Customer capabilities)
- View all payment records
- Validate payments
- Flag suspicious transactions
- Generate financial reports
- Export payment data
- View revenue analytics
- Manage refunds

### Access
- Requires role=finance_manager in database
- Protected API routes
- Admin panel access (/admin/finance)

### Limitations
- Cannot modify orders
- Cannot manage products
- Cannot access user management

---

## 7. Marketing Manager

### Description
User responsible for promotions, featured products, and marketing campaigns.

### Capabilities (includes Registered Customer capabilities)
- Create promo codes
- Manage promotions
- Set featured products
- View marketing analytics
- Manage collections
- Bulk export products

### Access
- Requires role=marketing_manager in database
- Protected API routes
- Admin panel access (/admin/marketing)

### Limitations
- Cannot access financial data
- Cannot manage orders
- Cannot access system settings

---

## 8. AR/3D Developer

### Description
User responsible for 3D model management and AR experience testing.

### Capabilities
- Upload 3D models (.glb/.gltf)
- Link models to products
- Test AR on multiple devices
- View AR performance metrics
- Manage AR configurations
- Bulk model upload

### Access
- Requires role=ar_developer in database
- Protected API routes
- Admin panel access (/admin/ar)

### Limitations
- Cannot access customer data
- Cannot access financial data
- Cannot manage products directly (only AR assets)

---

## 9. Eva (AI Chatbot)

### Description
AI-powered chatbot assistant that helps users with product queries and navigation.

### Capabilities
- Answer product questions (size, availability, material)
- Suggest products based on preferences
- Provide navigation help
- Show product recommendations
- Guide through checkout
- Connect to human support

### Behavior
- Available to Guest and Customer users
- Session-based for guests
- Context-aware for logged-in customers
- Can access product catalogue
- Can view order status (for logged-in users)

### Limitations
- Cannot process refunds
- Cannot modify user accounts
- Cannot access sensitive data
- Cannot complete administrative tasks

---

## Actor Permissions Matrix

| Feature | Guest | Customer | Admin | Catalogue Mgr | Delivery Mgr | Finance Mgr | Marketing Mgr | AR Dev |
|---------|:-----:|:--------:|:-----:|:------------:|:------------:|:-----------:|:------------:|:------:|
| Browse products | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Search products | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Filter products | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| View product detail | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| View 3D model | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Use AI Try-On | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Add to cart | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| View cart | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Place order | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Pay with COD | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Pay with Chargily | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| View own orders | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| View all orders | ❌ | ❌ | ✅ | ❌ | ✅ | ✅ | ❌ | ❌ |
| Cancel own order | ❌ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Manage addresses | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Manage wishlist | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Share wishlist | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Chat with Eva | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Update profile | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| View dashboard | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Manage users | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| View audit logs | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Create products | ❌ | ❌ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| Edit products | ❌ | ❌ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| Delete products | ❌ | ❌ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| Upload 3D models | ❌ | ❌ | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ |
| Manage categories | ❌ | ❌ | ✅ | ✅ | ❌ | ❌ | ✅ | ❌ |
| Manage collections | ❌ | ❌ | ✅ | ✅ | ❌ | ❌ | ✅ | ❌ |
| Update order status | ❌ | ❌ | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ |
| Manage shipping | ❌ | ❌ | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ |
| View payments | ❌ | ❌ | ✅ | ❌ | ✅ | ✅ | ❌ | ❌ |
| Validate payments | ❌ | ❌ | ✅ | ❌ | ❌ | ✅ | ❌ | ❌ |
| Generate reports | ❌ | ❌ | ✅ | ❌ | ✅ | ✅ | ✅ | ❌ |
| Manage promotions | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ | ✅ | ❌ |
| Featured products | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ | ✅ | ❌ |
| Enable/disable Eva | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |

---

## Authentication States

### State Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    AUTHENTICATION STATES                      │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  Guest                                                       │
│    |                                                         │
│    +-- Visit website --> Guest                               │
│    +-- Register + Verify --> Customer                        │
│    +-- Login ---------> Customer                             │
│                                                              │
│  Customer                                                    │
│    |                                                         │
│    +-- Browse, Shop --> Customer                              │
│    +-- Logout --------> Guest                               │
│    +-- Change role (manual) --> Admin                        │
│                                                              │
│  Admin                                                       │
│    |                                                         │
│    +-- Manage ------> Admin                                  │
│    +-- Remove admin --> Customer                             │
│    +-- Delete account --> [*]                                │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## User Sessions

### Session Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                        SESSION MANAGEMENT                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                      │
│  1. GUEST SESSION                                                  │
│     ├── Session ID stored in localStorage                          │
│     ├── Cart stored in localStorage                                │
│     ├── Expires: 30 days                                          │
│     └── Merge on login                                             │
│                                                                      │
│  2. CUSTOMER SESSION                                               │
│     ├── JWT access token (15 min)                                  │
│     ├── Refresh token (7 days)                                     │
│     ├── Stored in httpOnly cookie                                  │
│     └── Revoke on logout                                           │
│                                                                      │
│  3. ADMIN SESSION                                                  │
│     ├── Same as customer + admin role                              │
│     └── Separate admin-only routes                                  │
│                                                                      │
└─────────────────────────────────────────────────────────────────┘
```

---

## Related Documentation

- [Use Cases](./use-cases.md) - Detailed use cases
- [User Flows](./user-flows.md) - User journeys
