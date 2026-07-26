# EveStore - Components

## Component Hierarchy

```
App
    |
    +-- Layout
    |       |
    |       +-- Navbar
    |       +-- Footer
    |       +-- MobileMenu
    |       +-- CartDrawer
    |       +-- SignInModal
    |       +-- AssistantWidget
    |
    +-- Pages
            |
            +-- Home
            +-- Shop
            +-- ProductDetail
            |       |
            |       +-- ProductImageGallery
            |       +-- ProductInfo
            |       +-- VariantSelector
            |       +-- ReviewSection
            +-- Cart
            +-- Checkout
            +-- Wishlist
            +-- Account
            +-- CreateAccount
            +-- Contact
```
    L --> W[ImmersiveExperienceModal]
    
    W --> X[Product3DViewer]
    W --> Y[ImmersiveEmbedExperience]
    W --> Z[ProductImmersiveTabs]
    
    K --> AA[ProductGrid]
    K --> AB[ProductCard]
    K --> AC[Filters]
    K --> AD[SearchBar]
    
    M --> AE[CartItem]
    M --> AF[CartSummary]
    
    P --> AG[ProfileForm]
    P --> AH[AddressList]
    P --> AI[OrderHistory]
    P --> AJ[WishlistSection]
```

---

## Layout Components

### Navbar

**States:**
- Default (transparent on home)
- Scrolled (solid background)
- Menu open (mobile)

**Elements:**
- Logo
- Navigation links
- Search icon
- User avatar/sign in
- Wishlist icon
- Cart icon with badge

**Responsive:**
- Desktop: Full navigation
- Tablet: Condensed
- Mobile: Hamburger menu

---

### Footer

**Sections:**
- Brand info
- Quick links
- Customer service
- Contact info
- Social media
- Newsletter signup

---

## Product Components

### ProductCard

**Variants:**
- Default (grid view)
- List view
- Compact (sidebar)

**Elements:**
- Product image
- Title
- Price
- Color swatches
- Wishlist button

**States:**
- Default
- Hover (quick view)
- Out of stock
- On sale

---

### ProductDetail

**Sections:**
1. Image gallery
2. Product info
3. Variant selector
4. Add to cart
5. AR button
6. Trust badges
7. Product meta
8. Reviews

---

### Product3DViewer

**Technology:**
- Three.js
- OrbitControls
- GLTFLoader

**Features:**
- Rotate
- Zoom (scroll/pinch)
- Auto-rotate toggle
- Reset view

**States:**
- Loading (progress bar)
- Loaded
- Error
- Empty (no model)

---

## Cart Components

### CartDrawer

**Trigger:**
- Auto-open on add to cart
- Click cart icon

**Sections:**
- Header with count
- Item list (scrollable)
- Summary
- Checkout button

**Animation:**
- Slide in from right
- Backdrop fade

---

### CartItem

**Elements:**
- Product image
- Title
- Selected variants
- Quantity controls
- Line total
- Remove button

---

## Auth Components

### SignInModal

**Modes:**
- Sign In
- Forgot Password
- Reset Password

**Fields:**
- Email
- Password
- Remember me

**Actions:**
- Submit
- Social login
- Switch to register

---

## AR Components

### ImmersiveExperienceModal

**Tabs:**
- 3D View
- AI Try-On
- See in Space
- Virtual Try-On

**Behavior:**
- Keyboard dismiss
- Focus trap
- Body scroll lock

---

### ProductImmersiveTabs

**Elements:**
- Tab buttons
- Active indicator
- Content panel

**Accessibility:**
- role="tablist"
- Arrow key navigation

---

## Chat Components

### AssistantWidget

**Elements:**
- Floating action button
- Chat panel
- Message bubbles
- Quick action chips
- Message input

**States:**
- Closed (FAB only)
- Open (full panel)

---

## Form Components

### Input

**Variants:**
- Text
- Email
- Password
- Number
- Textarea

**States:**
- Default
- Focus
- Error
- Disabled
- With icon

---

### Select

**Features:**
- Custom dropdown
- Search/filter
- Multi-select option

---

### Button

**Variants:**
- Primary (filled)
- Secondary (outline)
- Ghost (text only)
- Icon button

**Sizes:**
- Small
- Medium
- Large

**States:**
- Default
- Hover
- Active
- Loading
- Disabled

---

## Feedback Components

### Toast

**Types:**
- Success (green)
- Error (red)
- Warning (yellow)
- Info (blue)

**Features:**
- Auto-dismiss
- Manual dismiss
- Action button

---

### Skeleton

**Usage:**
- Product cards
- Text lines
- Images
- Cards

---

### Spinner

**Sizes:**
- Small (16px)
- Medium (24px)
- Large (40px)

---

## Responsive Behavior

| Component | Mobile | Tablet | Desktop |
|-----------|--------|--------|---------|
| Navbar | Hamburger | Condensed | Full |
| ProductGrid | 1-2 col | 2-3 col | 4 col |
| CartDrawer | Full screen | Side panel | Side panel |
| Filters | Bottom sheet | Sidebar | Sidebar |

---

## Related Documentation

- [UX Guidelines](./ux.md) - Design patterns
- [Responsive](./responsive.md) - Breakpoints
- [User Flows](../users/user-flows.md) - Usage flows
