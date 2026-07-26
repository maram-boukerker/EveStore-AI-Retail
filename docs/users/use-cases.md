# EveStore - Use Cases

## Use Case Overview

| UC | Name | Actor | Priority |
|----|------|-------|----------|
| UC-1 | Browse Products | Guest, Customer | P0 |
| UC-2 | Search Products | Guest, Customer | P0 |
| UC-3 | View Product Detail | Guest, Customer | P0 |
| UC-4 | Add to Cart | Guest, Customer | P0 |
| UC-5 | View Cart | Guest, Customer | P0 |
| UC-6 | Place Order | Customer | P0 |
| UC-7 | Login | Guest | P0 |
| UC-8 | Register | Guest | P0 |
| UC-9 | Manage Account | Customer | P1 |
| UC-10 | Manage Addresses | Customer | P1 |
| UC-11 | View Orders | Customer | P1 |
| UC-12 | Cancel Order | Customer | P1 |
| UC-13 | Manage Wishlist | Customer | P1 |
| UC-14 | View AR Features | Guest, Customer | P2 |
| UC-15 | AI Try-On | Customer | P2 |
| UC-16 | Chat with Eva | Guest, Customer | P2 |
| UC-17 | Write Review | Customer | P2 |
| UC-18 | Manage Products | Admin | P0 |
| UC-19 | Manage Orders | Admin | P0 |

---

## UC-1: Browse Products

| Field | Value |
|-------|-------|
| ID | UC-1 |
| Name | Browse Products |
| Actor | Guest, Customer |
| Priority | P0 |
| Description | User browses product catalog with filtering and sorting |

### Basic Flow
1. User navigates to /shop
2. System loads first page of products (20 items)
3. User can scroll for infinite scroll or pagination
4. User can filter by category, color, price, collection
5. User can sort by newest, price low-high, price high-low
6. User clicks product to view details

### Filters
- Category (checkbox, multi-select)
- Collection (radio, single)
- Color (checkbox, multi-select)
- Price (radio: all, up to 3000, 3001-6000, over 6000)

### Sort Options
- Newest (default)
- Price: Low to High
- Price: High to Low

### Edge Cases
- No products match filters → "No products found" message
- Filter yields empty → Suggest reset filters
- Slow connection → Show skeleton loaders
- API error → Show error message with retry

---

## UC-2: Search Products

| Field | Value |
|-------|-------|
| ID | UC-2 |
| Name | Search Products |
| Actor | Guest, Customer |
| Priority | P0 |
| Description | User searches for products using keywords |

### Basic Flow
1. User clicks search bar or presses "/"
2. User types search query
3. System shows autocomplete suggestions
4. User selects suggestion or presses Enter
5. System shows search results
6. User can further filter/sort results

### Search Scope
- Product titles
- Product descriptions
- Category names
- Collection names
- Colors
- Occasions/tags

### Autocomplete Types
- Keywords (product titles)
- Categories
- Colors
- Occasions
- Recent searches (stored locally)

### Edge Cases
- No results → "No products match your search"
- Special characters → Strip and search
- Very long query → Truncate to 100 chars

---

## UC-3: View Product Detail

| Field | Value |
|-------|-------|
| ID | UC-3 |
| Name | View Product Detail |
| Actor | Guest, Customer |
| Priority | P0 |
| Description | User views full product information |

### Basic Flow
1. User clicks product card
2. System loads product detail page
3. User views images, description, price
4. User selects required size
5. User selects optional color/variant
6. User adds to cart or wishlist

### Product Information
- Image gallery
- Product name
- Price (with compare-at if on sale)
- Size selector
- Color selector
- Add to Cart button
- Add to Wishlist button
- AR button (if available)
- Reviews section
- Care instructions
- Shipping info
- Return policy

### AR Features (if available)
- 3D Model Viewer
- AI Try-On
- See in Space (MyWebAR)
- Virtual Try-On (MyWebAR)

### Edge Cases
- Size out of stock → Show disabled, suggest alternatives
- Product discontinued → "No longer available"
- 3D model loading → Show loading indicator
- MyWebAR unavailable → Hide AR tab
- No reviews → Show "Be the first to review"

---

## UC-4: Add to Cart

| Field | Value |
|-------|-------|
| ID | UC-4 |
| Name | Add to Cart |
| Actor | Guest, Customer |
| Priority | P0 |
| Description | User adds product to shopping cart |

### Basic Flow
1. User selects size (required)
2. User selects color (optional)
3. User clicks "Add to Cart"
4. System validates selection
5. System adds item to cart
6. System shows success feedback
7. Cart drawer opens automatically

### Data Stored
```javascript
{
  productId: number,
  selectedSize: string,
  selectedColor: string,
  quantity: number,
  price: number,
  image: string,
  title: string
}
```

### Edge Cases
- Size not selected → Show error, highlight size selector
- Product out of stock → Show error, disable button
- Cart full (99 items) → Show warning
- Same item already in cart → Update quantity

---

## UC-5: View Cart

| Field | Value |
|-------|-------|
| ID | UC-5 |
| Name | View Cart |
| Actor | Guest, Customer |
| Priority | P0 |
| Description | User views and manages shopping cart |

### Basic Flow
1. User clicks cart icon or navigates to /cart
2. System displays cart items
3. User can update quantities
4. User can change variants
5. User can remove items
6. User can apply promo codes
7. User proceeds to checkout

### Cart Display
- Item image, title, price
- Selected size and color
- Quantity with +/- buttons
- Line total
- Subtotal
- Shipping estimate
- Total
- Promo code input
- Checkout button

### Promo Codes
- EVE10 → 10% discount
- LUXE15 → 15% discount
- FREESHIP → Free shipping

### Edge Cases
- Empty cart → Show empty state with shop link
- Item removed by admin → Show notification, remove from cart
- Price changed since added → Show "Price updated" notice
- Quantity exceeds stock → Cap at max available

---

## UC-6: Place Order

| Field | Value |
|-------|-------|
| ID | UC-6 |
| Name | Place Order |
| Actor | Customer |
| Priority | P0 |
| Description | Customer completes purchase |

### Basic Flow
1. User proceeds from cart to checkout
2. User selects or enters shipping address
3. User selects delivery method
4. User selects payment method
5. User reviews order summary
6. User confirms order
7. System creates order
8. System processes payment
9. System sends confirmation email
10. User redirected to confirmation/success page

### Payment Methods
- Cash on Delivery (COD)
- EDAHABIA (via Chargily)
- CIB (via Chargily)

### Delivery Methods
- Standard (600 DA, 3-5 days)
- Express (1500 DA, 1-2 days)
- Collection Point (400 DA, 24h)

### Edge Cases
- Address incomplete → Highlight missing fields
- Chargily payment fails → Show error, allow retry
- Item out of stock during checkout → Alert, remove/update
- Session expires → Save cart, prompt re-login
- Double submission → Prevent with loading state

---

## UC-7: Login

| Field | Value |
|-------|-------|
| ID | UC-7 |
| Name | Login |
| Actor | Guest |
| Priority | P0 |
| Description | User logs into their account |

### Basic Flow
1. User clicks "Sign In"
2. Modal opens with login form
3. User enters email and password
4. User clicks "Sign In"
5. System validates credentials
6. System creates session
7. System closes modal
8. User redirected to previous page or account

### Login Methods
- Email + Password
- Facebook (OAuth)
- Google (OAuth)

### Edge Cases
- Invalid email/password → Show error
- Account not verified → Prompt verification
- Too many failed attempts → 30 min lockout
- Session expired → Silent refresh

---

## UC-8: Register

| Field | Value |
|-------|-------|
| ID | UC-8 |
| Name | Register |
| Actor | Guest |
| Priority | P0 |
| Description | Guest creates a new account |

### Basic Flow
1. User clicks "Create Account"
2. User enters name, email, password
3. User clicks "Create Account"
4. System creates account
5. System sends verification email
6. User verifies email
7. User redirected to account page

### Registration Fields
- Name (required)
- Email (required, unique)
- Phone (optional)
- Password (required, min 6 chars)
- Confirm Password

### Edge Cases
- Email already exists → Show error, suggest login
- Weak password → Show strength indicator
- Invalid email format → Real-time validation
- Verification email failed → Resend option

---

## UC-9: Manage Account

| Field | Value |
|-------|-------|
| ID | UC-9 |
| Name | Manage Account |
| Actor | Customer |
| Priority | P1 |
| Description | Customer updates their profile |

### Basic Flow
1. User navigates to /account
2. User views current profile
3. User updates name, phone, avatar
4. User saves changes
5. System validates and saves
6. System shows success feedback

### Profile Fields
- Avatar (upload image)
- Name
- Email (read-only)
- Phone

### Style Preferences
- Preferred colors
- Preferred styles
- Occasions

### Measurements (for AR)
- Height
- Bust
- Waist
- Hips

---

## UC-10: Manage Addresses

| Field | Value |
|-------|-------|
| ID | UC-10 |
| Name | Manage Addresses |
| Actor | Customer |
| Priority | P1 |
| Description | Customer manages shipping addresses |

### Basic Flow
1. User navigates to Addresses section
2. User views saved addresses
3. User can add, edit, delete addresses
4. User can set default address
5. System saves changes

### Address Fields
- Label (Home, Work, Other)
- Full Name
- Phone
- Wilaya
- Commune
- Address Line
- Postal Code
- Country (default: Algeria)

---

## UC-11: View Orders

| Field | Value |
|-------|-------|
| ID | UC-11 |
| Name | View Orders |
| Actor | Customer |
| Priority | P1 |
| Description | Customer views order history |

### Basic Flow
1. User navigates to Orders section
2. User sees list of past orders
3. User clicks order for details
4. System shows order timeline and items

### Order Display
- Order number
- Order date
- Order status badge
- Items with images
- Total amount
- Tracking timeline

### Order Statuses
- Pending → Confirmed → Shipped → Delivered
- Pending → Confirmed → Cancelled

---

## UC-12: Cancel Order

| Field | Value |
|-------|-------|
| ID | UC-12 |
| Name | Cancel Order |
| Actor | Customer |
| Priority | P1 |
| Description | Customer cancels an order |

### Basic Flow
1. User views order details
2. User clicks "Cancel Order"
3. System confirms cancellation
4. System updates order status
5. System processes refund if applicable

### Cancellation Rules
- Can cancel if status is "pending" or "confirmed"
- Cannot cancel if status is "shipped" or "delivered"
- Cannot cancel if payment was non-refundable

---

## UC-13: Manage Wishlist

| Field | Value |
|-------|-------|
| ID | UC-13 |
| Name | Manage Wishlist |
| Actor | Customer |
| Priority | P1 |
| Description | Customer manages saved products |

### Basic Flow
1. User adds product to wishlist (heart icon)
2. User views wishlist (/wishlist)
3. User can move item to cart
4. User can remove item
5. User can share wishlist via link

### Wishlist Features
- Add/remove products
- Move to cart
- Share via unique link
- Public/private toggle

### Edge Cases
- Product discontinued → Show "No longer available"
- Wishlist item back in stock → Optional notification
- Maximum 99 items → Show limit warning

---

## UC-14: View AR Features

| Field | Value |
|-------|-------|
| ID | UC-14 |
| Name | View AR Features |
| Actor | Guest, Customer |
| Priority | P2 |
| Description | User experiences product AR |

### Basic Flow
1. User on product page
2. User clicks "Try with AR"
3. Modal opens with AR options
4. User selects experience type
5. Experience loads or redirects

### AR Options
- 3D Model Viewer (Three.js)
- AI Try-On (Gemini)
- See in Space (MyWebAR)
- Virtual Try-On (MyWebAR)

### Edge Cases
- 3D model not available → Show "Not available"
- Camera permission denied → Show instructions
- AR not supported → Fallback to 3D viewer
- Low memory device → Offer lower-res model

---

## UC-15: AI Try-On

| Field | Value |
|-------|-------|
| ID | UC-15 |
| Name | AI Try-On |
| Actor | Customer |
| Priority | P2 |
| Description | User generates AI image wearing product |

### Basic Flow
1. User selects "AI Try-On" in AR modal
2. User uploads photo
3. Backend sends to Gemini API
4. Backend returns generated image
5. User views result
6. User can regenerate or save

### Privacy
- Requires authenticated account
- Images stored securely
- Can delete generated images

---

## UC-16: Chat with Eva

| Field | Value |
|-------|-------|
| ID | UC-16 |
| Name | Chat with Eva |
| Actor | Guest, Customer |
| Priority | P2 |
| Description | User interacts with AI chatbot |

### Basic Flow
1. User clicks chat widget
2. Chat panel opens
3. User types message or uses quick actions
4. Eva responds with AI-generated answer
5. Eva can trigger actions (navigate, show products)

### Eva Capabilities
- Product search queries
- Order status queries
- Return policy answers
- Size guide information
- AI Try-On trigger
- Connect to human support

### Quick Actions
- "Show me new arrivals"
- "Size guide"
- "Shipping information"
- "AR try-on"

---

## UC-17: Write Review

| Field | Value |
|-------|-------|
| ID | UC-17 |
| Name | Write Review |
| Actor | Customer |
| Priority | P2 |
| Description | Customer leaves product review |

### Basic Flow
1. User on product detail page
2. User scrolls to reviews
3. User clicks "Write Review"
4. User selects rating (1-5 stars)
5. User writes comment
6. User optionally attaches image
7. User submits review
8. System adds review to product

### Edge Cases
- Not logged in → Prompt sign in
- Already reviewed → Edit existing review
- Empty comment → Require comment

---

## UC-18: Manage Products (Admin)

| Field | Value |
|-------|-------|
| ID | UC-18 |
| Name | Manage Products |
| Actor | Admin |
| Priority | P0 |
| Description | Admin creates and edits products |

### Basic Flow
1. Admin navigates to /admin/products
2. Admin views product list
3. Admin can create, edit, delete products
4. Admin sets AR features and images

### Admin Fields
- All customer-facing fields
- AR configuration
- Inventory management
- Active/inactive toggle

---

## UC-19: Manage Orders (Admin)

| Field | Value |
|-------|-------|
| ID | UC-19 |
| Name | Manage Orders |
| Actor | Admin |
| Priority | P0 |
| Description | Admin manages customer orders |

### Basic Flow
1. Admin navigates to /admin/orders
2. Admin views all orders
3. Admin can update order status
4. Admin can add tracking number
5. Admin can process refunds

### Admin Actions
- Update status (pending → confirmed → shipped → delivered)
- Add tracking number
- Cancel order
- Issue refund

---

## Related Documentation

- [Actors](./actors.md) - User roles
- [User Flows](./user-flows.md) - Visual journeys
