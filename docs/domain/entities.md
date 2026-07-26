# EveStore - Database Entities

## Entity Relationship Overview

```
User 1--* Address (has)
User 1--* Order (places)
User 1--* Wishlist (saves)
User 1--* RefreshToken (has)
User 1--* AIGeneratedImage (generates)
User 1--* ChatMessage (sends)

Order 1--* OrderItem (contains)
Order *--1 Address (ships_to)
OrderItem *--1 Product (references)

Product *--1 Category (belongs_to)
Product 1--* WishlistItem (in)
Product 1--* AIGeneratedImage (has)
Product 1--* OrderItem (in)

Category 1--* Category (parent)
Category 1--* Product (contains)
```

---

## User

```typescript
User {
  id: UUID           // Primary key
  email: String      // Unique, required
  passwordHash: String
  firstName: String
  lastName: String
  phone: String?
  role: Role         // customer | admin | catalogue_manager | delivery_manager | finance_manager | marketing_manager | ar_developer
  avatar: String?     // Cloudinary URL
  isEmailVerified: Boolean
  isActive: Boolean   // For account enable/disable
  createdAt: DateTime
  updatedAt: DateTime
}
```

### Relations
- `addresses`: One-to-Many → Address
- `orders`: One-to-Many → Order
- `wishlists`: One-to-Many → Wishlist
- `refreshTokens`: One-to-Many → RefreshToken
- `aiImages`: One-to-Many → AIGeneratedImage
- `chatMessages`: One-to-Many → ChatMessage
- `measurement`: One-to-One → UserMeasurement
- `preferences`: One-to-One → UserPreferences

---

## Address

```typescript
Address {
  id: UUID
  userId: UUID        // Foreign Key → User
  label: String      // "Home", "Work", "Other"
  fullName: String
  phone: String
  wilaya: String      // Algerian province
  commune: String
  addressLine: String
  postalCode: String?
  isDefault: Boolean
  createdAt: DateTime
}
```

### Relations
- `user`: Many-to-One → User
- `orders`: One-to-Many → Order

---

## Category

```typescript
Category {
  id: UUID
  slug: String        // Unique URL slug
  name: JSON         // { en: "...", ar: "...", fr: "..." }
  description: JSON? // { en: "...", ar: "...", fr: "..." }
  image: String?      // Cloudinary URL
  parentId: UUID?     // Self-reference
  order: Int          // Display order
  createdAt: DateTime
}
```

### Relations
- `parent`: Many-to-One → Category (self)
- `children`: One-to-Many → Category (self)
- `products`: One-to-Many → Product

---

## Product

```typescript
Product {
  id: UUID
  slug: String        // Unique URL slug
  name: JSON          // { en: "...", ar: "...", fr: "..." }
  description: JSON    // { en: "...", ar: "...", fr: "..." }
  price: Decimal      // DZD
  compareAtPrice: Decimal?
  categoryId: UUID?   // Foreign Key → Category
  images: String[]    // Cloudinary URLs
  arLevel: ArLevel   // none | basic | advanced
  has3DModel: Boolean
  model3dUrl: String?    // Cloudinary .glb URL
  myWebARLink: String?  // External MyWebAR URL
  features: JSON         // { aiTryOn, seeInSpace, virtualTryOn }
  variants: JSON[]       // [{ size, color, pattern, stock }]
  tags: String[]
  inventory: Int
  isActive: Boolean
  createdAt: DateTime
  updatedAt: DateTime
}
```

### Relations
- `category`: Many-to-One → Category
- `orderItems`: One-to-Many → OrderItem
- `wishlists`: One-to-Many → Wishlist
- `aiImages`: One-to-Many → AIGeneratedImage

---

## Order

```typescript
Order {
  id: UUID
  orderNumber: String    // Human-readable (e.g., "EVE-2026-0001")
  userId: UUID           // Foreign Key → User
  status: OrderStatus
  subtotal: Decimal
  shipping: Decimal
  total: Decimal
  paymentMethod: PaymentMethod
  paymentStatus: PaymentStatus
  paymentId: String?      // Chargily checkout ID
  trackingNumber: String?
  notes: String?
  addressId: UUID        // Foreign Key → Address
  createdAt: DateTime
  updatedAt: DateTime
}
```

### Relations
- `user`: Many-to-One → User
- `items`: One-to-Many → OrderItem
- `shippingAddress`: Many-to-One → Address

---

## OrderItem

```typescript
OrderItem {
  id: UUID
  orderId: UUID          // Foreign Key → Order
  productId: UUID         // Foreign Key → Product
  productSnapshot: JSON   // Denormalized: { name, price, image }
  variantSnapshot: JSON    // { size, color, pattern }
  quantity: Int
  priceAtPurchase: Decimal
}
```

### Relations
- `order`: Many-to-One → Order
- `product`: Many-to-One → Product

---

## Wishlist

```typescript
Wishlist {
  id: UUID
  userId: UUID           // Foreign Key → User
  productId: UUID        // Foreign Key → Product
  shareToken: String?   // Unique token for sharing
  isPublic: Boolean
  createdAt: DateTime
}
```

### Relations
- `user`: Many-to-One → User
- `product`: Many-to-One → Product

### Constraints
- Unique: [userId, productId]

---

## RefreshToken

```typescript
RefreshToken {
  id: UUID
  userId: UUID           // Foreign Key → User
  token: String           // Hashed
  expiresAt: DateTime
  revokedAt: DateTime?
  createdAt: DateTime
}
```

### Relations
- `user`: Many-to-One → User

---

## AIGeneratedImage

```typescript
AIGeneratedImage {
  id: UUID
  userId: UUID           // Foreign Key → User
  productId: UUID        // Foreign Key → Product
  userImageUrl: String   // Original uploaded image
  generatedUrl: String   // Gemini result (Cloudinary)
  prompt: String
  createdAt: DateTime
}
```

### Relations
- `user`: Many-to-One → User
- `product`: Many-to-One → Product

### Constraints
- Unique: [userId, productId, userImageUrl]

---

## ChatMessage

```typescript
ChatMessage {
  id: UUID
  userId: UUID?          // Nullable for guests
  sessionId: String      // Chat session identifier
  role: String           // "user" | "assistant" | "system"
  content: String
  metadata: JSON?        // { intent, productId, etc. }
  createdAt: DateTime
}
```

### Relations
- `user`: Many-to-One → User (nullable)

### Indexes
- `sessionId` - for fetching chat history

---

## UserMeasurement

```typescript
UserMeasurement {
  id: UUID
  userId: UUID           // Foreign Key → User
  height: Int?           // in cm
  bust: Int?             // in cm
  waist: Int?            // in cm
  hips: Int?             // in cm
  createdAt: DateTime
  updatedAt: DateTime
}
```

### Relations
- `user`: One-to-One → User

---

## UserPreferences

```typescript
UserPreferences {
  id: UUID
  userId: UUID           // Foreign Key → User
  preferredColors: String[]  // hex codes or color names
  preferredStyles: String[] // casual, formal, bohemian, etc.
  preferredOccasions: String[] // wedding, party, work, etc.
  createdAt: DateTime
  updatedAt: DateTime
}
```

### Relations
- `user`: One-to-One → User

---

## AuditLog

```typescript
AuditLog {
  id: UUID
  userId: UUID?          // Foreign Key → User (nullable for system)
  action: String         // e.g., "user.login", "product.create", "order.update"
  entityType: String     // e.g., "User", "Product", "Order"
  entityId: UUID?
  oldValue: JSON?
  newValue: JSON?
  ipAddress: String?
  userAgent: String?
  createdAt: DateTime
}
```

### Indexes
- `userId` - for filtering by user
- `action` - for filtering by action type
- `createdAt` - for date range queries

---

## ShippingZone

```typescript
ShippingZone {
  id: UUID
  name: String           // e.g., "Algiers", "Oran", "Constantine"
  wilayas: String[]      // List of wilaya codes covered
  standardFee: Decimal   // Standard delivery cost
  expressFee: Decimal   // Express delivery cost
  collectionPointFee: Decimal
  freeShippingThreshold: Decimal?  // Orders above this get free shipping
  isActive: Boolean
  createdAt: DateTime
  updatedAt: DateTime
}
```

---

## Promotion

```typescript
Promotion {
  id: UUID
  code: String           // Unique promo code
  description: String?
  discountType: DiscountType  // percentage | fixed
  discountValue: Decimal
  minOrderValue: Decimal?
  maxUses: Int?
  usedCount: Int         // Default 0
  startsAt: DateTime
  expiresAt: DateTime
  isActive: Boolean
  createdAt: DateTime
  updatedAt: DateTime
}

enum DiscountType {
  percentage
  fixed
}
```

### Constraints
- Unique: [code]

---

## FeaturedProduct

```typescript
FeaturedProduct {
  id: UUID
  productId: UUID        // Foreign Key → Product
  position: Int          // Display order
  featuredAt: DateTime
  expiresAt: DateTime?
  createdAt: DateTime
}
```

### Relations
- `product`: Many-to-One → Product

### Constraints
- Unique: [productId]

---

## Enums

### Role
```typescript
enum Role {
  customer           // Default role
  admin              // Store administrator
  catalogue_manager  // Product management
  delivery_manager   // Logistics management
  finance_manager    // Financial oversight
  marketing_manager  // Marketing management
  ar_developer       // AR/3D content management
}
```

### OrderStatus
```typescript
enum OrderStatus {
  pending      // Order placed, awaiting confirmation
  confirmed    // Payment confirmed / order accepted
  shipped      // Order dispatched
  delivered    // Order received
  cancelled    // Order cancelled
}
```

### PaymentMethod
```typescript
enum PaymentMethod {
  cod       // Cash on Delivery
  edahabia  // EDAHABIA card
  cib       // CIB card
}
```

### PaymentStatus
```typescript
enum PaymentStatus {
  pending  // Awaiting payment
  paid    // Payment received
  failed  // Payment failed
  refunded // Payment refunded
}
```

### ArLevel
```typescript
enum ArLevel {
  none    // No AR features
  basic   // 3D model + AI Try-On
  advanced // All features + MyWebAR
}
```

---

## Related Documentation

- [Algeria Data](./algeria-data.md) - Wilayas and shipping
- [Product Types](./product-types.md) - AR levels and features
