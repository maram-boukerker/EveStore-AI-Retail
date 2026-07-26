# EveStore - User Stories

## Overview

This document contains 35 user stories organized by actor, each with ID, title, actor, priority, and description.

---

## Visitor (2 Stories)

### US-001: Browse Catalogue Without Account
| Field | Value |
|-------|-------|
| ID | US-001 |
| Title | Browse Catalogue Without Account |
| Actor | Visitor |
| Priority | P0 |
| Description | As a Visitor, I want to browse the product catalogue without creating an account, so that I can discover products before deciding to register. |

**Acceptance Criteria:**
- [ ] Can view product listing page
- [ ] Can view product details (images, description, price)
- [ ] Can filter products by category, color, price
- [ ] Can sort products (newest, price)
- [ ] No login required

---

### US-002: View Product Information
| Field | Value |
|-------|-------|
| ID | US-002 |
| Title | View Product Information |
| Actor | Visitor |
| Priority | P0 |
| Description | As a Visitor, I want to view full product information including images, description, and price, so that I can make informed decisions about purchases. |

**Acceptance Criteria:**
- [ ] Product images display correctly
- [ ] Product name and description visible
- [ ] Price displayed in DZD
- [ ] Size options shown with availability
- [ ] Color options displayed
- [ ] Can view size guide

---

## Customer (13 Stories)

### US-003: Create Account and Login
| Field | Value |
|-------|-------|
| ID | US-003 |
| Title | Create Account and Login |
| Actor | Customer |
| Priority | P0 |
| Description | As a Customer, I want to create an account and log in, so that I can access my purchase history and manage my profile. |

**Acceptance Criteria:**
- [ ] Can register with email and password
- [ ] Can login with email and password
- [ ] Can login with Google OAuth
- [ ] Can login with Facebook OAuth
- [ ] Can logout
- [ ] Password reset functionality works
- [ ] Email verification required

---

### US-004: Search and Filter Products
| Field | Value |
|-------|-------|
| ID | US-004 |
| Title | Search and Filter Products |
| Actor | Customer |
| Priority | P0 |
| Description | As a Customer, I want to search and filter products to find items that suit my preferences and needs. |

**Acceptance Criteria:**
- [ ] Search bar functional
- [ ] Autocomplete suggestions appear
- [ ] Can filter by category
- [ ] Can filter by color
- [ ] Can filter by price range
- [ ] Can filter by size
- [ ] Can filter by material
- [ ] Can filter by occasion
- [ ] Can filter by AR availability
- [ ] Sort options work (newest, price low-high, price high-low)
- [ ] Filters can be cleared

---

### US-005: View 3D Product Model
| Field | Value |
|-------|-------|
| ID | US-005 |
| Title | View 3D Product Model |
| Actor | Customer |
| Priority | P0 |
| Description | As a Customer, I want to view a 3D product model so that I can see the product from all angles. |

**Acceptance Criteria:**
- [ ] 3D model loads on product page
- [ ] Can rotate model 360 degrees
- [ ] Can zoom in/out
- [ ] Can change color in 3D viewer
- [ ] Loading indicator shows while model loads
- [ ] Fallback to images if 3D unavailable

---

### US-006: Launch AR Preview
| Field | Value |
|-------|-------|
| ID | US-006 |
| Title | Launch AR Preview |
| Actor | Customer |
| Priority | P0 |
| Description | As a Customer, I want to launch an AR preview to see how the product looks on me. |

**Acceptance Criteria:**
- [ ] AR button visible on product page
- [ ] Can access See in Space (MyWebAR)
- [ ] Can access Virtual Try-On (MyWebAR)
- [ ] Camera permission requested
- [ ] Graceful fallback if AR unsupported
- [ ] Can capture photo/video in AR
- [ ] Can share AR results

---

### US-007: Add/Remove Cart Items
| Field | Value |
|-------|-------|
| ID | US-007 |
| Title | Add/Remove Cart Items |
| Actor | Customer |
| Priority | P0 |
| Description | As a Customer, I want to add and remove items from my cart so that I can manage my selection before checkout. |

**Acceptance Criteria:**
- [ ] Can add product to cart with size
- [ ] Can add product with color selection
- [ ] Can remove item from cart
- [ ] Cart persists between sessions
- [ ] Cart drawer shows added items
- [ ] Success feedback on add
- [ ] Can view cart from any page

---

### US-008: Update Cart Quantity
| Field | Value |
|-------|-------|
| ID | US-008 |
| Title | Update Cart Quantity |
| Actor | Customer |
| Priority | P0 |
| Description | As a Customer, I want to update the quantity of items in my cart so that I can adjust purchase amounts. |

**Acceptance Criteria:**
- [ ] Can increase quantity
- [ ] Can decrease quantity
- [ ] Can input specific quantity
- [ ] Quantity capped at available stock
- [ ] Line total updates automatically
- [ ] Cart total updates automatically
- [ ] Can remove item when quantity set to 0

---

### US-009: Choose Delivery Information
| Field | Value |
|-------|-------|
| ID | US-009 |
| Title | Choose Delivery Information |
| Actor | Customer |
| Priority | P0 |
| Description | As a Customer, I want to choose my delivery information so that I can receive my order at the correct address. |

**Acceptance Criteria:**
- [ ] Can select saved address
- [ ] Can add new address
- [ ] Can edit saved address
- [ ] Can delete saved address
- [ ] Can set default address
- [ ] All address fields validated
- [ ] Wilaya and commune selection works

---

### US-010: Pay with Dahabia or Cash on Delivery
| Field | Value |
|-------|-------|
| ID | US-010 |
| Title | Pay with Dahabia or Cash on Delivery |
| Actor | Customer |
| Priority | P0 |
| Description | As a Customer, I want to pay with EDAHABIA card or cash on delivery so that I can complete my purchase. |

**Acceptance Criteria:**
- [ ] Can select EDAHABIA payment
- [ ] Can select CIB payment
- [ ] Can select Cash on Delivery
- [ ] Redirects to Chargily for card payment
- [ ] Payment failure handled gracefully
- [ ] COD available for eligible orders

---

### US-011: Track Order Status
| Field | Value |
|-------|-------|
| ID | US-011 |
| Title | Track Order Status |
| Actor | Customer |
| Priority | P0 |
| Description | As a Customer, I want to track my order status so that I know where my parcel is. |

**Acceptance Criteria:**
- [ ] Can view order in order history
- [ ] Status displayed with badge
- [ ] Timeline shows all status changes
- [ ] Tracking number displayed when available
- [ ] Real-time status updates
- [ ] Push/email notifications on status change

---

### US-012: Add to Wishlist
| Field | Value |
|-------|-------|
| ID | US-012 |
| Title | Add to Wishlist |
| Actor | Customer |
| Priority | P1 |
| Description | As a Customer, I want to add products to my wishlist so that I can save favorites for later. |

**Acceptance Criteria:**
- [ ] Can add product to wishlist
- [ ] Can remove product from wishlist
- [ ] Can view wishlist page
- [ ] Can move wishlist item to cart
- [ ] Wishlist persists to account
- [ ] Can share wishlist via link
- [ ] Can make wishlist public/private

---

### US-013: Contact Support
| Field | Value |
|-------|-------|
| ID | US-013 |
| Title | Contact Support |
| Actor | Customer |
| Priority | P1 |
| Description | As a Customer, I want to contact support when I need help so that I can resolve issues with my order or product. |

**Acceptance Criteria:**
- [ ] Contact form accessible
- [ ] Can submit inquiry
- [ ] Form fields: name, email, subject, message
- [ ] Confirmation on submission
- [ ] Support response via email

---

### US-014: Chat with Eva
| Field | Value |
|-------|-------|
| ID | US-014 |
| Title | Chat with Eva |
| Actor | Customer |
| Priority | P1 |
| Description | As a Customer, I want to chat with Eva for quick answers and suggestions so that I can get help with shopping. |

**Acceptance Criteria:**
- [ ] Eva chat widget visible
- [ ] Can open chat panel
- [ ] Can send messages
- [ ] Eva responds to product queries
- [ ] Eva can show product suggestions
- [ ] Eva provides navigation help
- [ ] Chat history maintained

---

### US-015: Manage Profile
| Field | Value |
|-------|-------|
| ID | US-015 |
| Title | Manage Profile |
| Actor | Customer |
| Priority | P1 |
| Description | As a Customer, I want to manage my profile to keep my information updated. |

**Acceptance Criteria:**
- [ ] Can view profile information
- [ ] Can edit name
- [ ] Can edit phone number
- [ ] Can upload avatar
- [ ] Can add/edit measurements
- [ ] Can set style preferences
- [ ] Changes saved successfully

---

## Administrator (4 Stories)

### US-016: View Dashboard KPIs
| Field | Value |
|-------|-------|
| ID | US-016 |
| Title | View Dashboard KPIs |
| Actor | Administrator |
| Priority | P0 |
| Description | As an Administrator, I want to view dashboard KPIs so that I can monitor the platform's performance. |

**Acceptance Criteria:**
- [ ] Dashboard loads with KPIs
- [ ] Total users displayed
- [ ] Total orders displayed
- [ ] Revenue displayed
- [ ] Top products shown
- [ ] Recent orders visible

---

### US-017: Manage User Accounts
| Field | Value |
|-------|-------|
| ID | US-017 |
| Title | Manage User Accounts |
| Actor | Administrator |
| Priority | P0 |
| Description | As an Administrator, I want to manage user accounts so that I can activate or deactivate access. |

**Acceptance Criteria:**
- [ ] Can view all users
- [ ] Can search users
- [ ] Can disable user account
- [ ] Can enable user account
- [ ] Cannot disable own account
- [ ] User notified of status change

---

### US-018: Access Audit Logs
| Field | Value |
|-------|-------|
| ID | US-018 |
| Title | Access Audit Logs |
| Actor | Administrator |
| Priority | P0 |
| Description | As an Administrator, I want to access audit logs so that I can track actions performed on the platform. |

**Acceptance Criteria:**
- [ ] Can view audit logs
- [ ] Logs show user, action, timestamp
- [ ] Can filter by date range
- [ ] Can filter by user
- [ ] Can filter by action type
- [ ] Pagination works

---

### US-019: Enable/Disable Chatbot
| Field | Value |
|-------|-------|
| ID | US-019 |
| Title | Enable/Disable Chatbot |
| Actor | Administrator |
| Priority | P0 |
| Description | As an Administrator, I want to enable or disable the chatbot so that I can control AI availability. |

**Acceptance Criteria:**
- [ ] Can toggle Eva chatbot on
- [ ] Can toggle Eva chatbot off
- [ ] Changes take effect immediately
- [ ] Customers notified if chatbot disabled during conversation

---

## Catalogue Manager (4 Stories)

### US-020: Add/Edit Products
| Field | Value |
|-------|-------|
| ID | US-020 |
| Title | Add/Edit Products |
| Actor | Catalogue Manager |
| Priority | P0 |
| Description | As a Catalogue Manager, I want to add and edit products so that I can keep the catalogue accurate. |

**Acceptance Criteria:**
- [ ] Can create new product
- [ ] Can edit existing product
- [ ] Can upload product images
- [ ] Can set product price
- [ ] Can set compare-at price
- [ ] Can add product description
- [ ] Can set product category
- [ ] Can manage inventory
- [ ] Can set product as active/inactive

---

### US-021: Manage Categories/Collections
| Field | Value |
|-------|-------|
| ID | US-021 |
| Title | Manage Categories/Collections |
| Actor | Catalogue Manager |
| Priority | P0 |
| Description | As a Catalogue Manager, I want to manage categories and collections so that I can organize product browsing. |

**Acceptance Criteria:**
- [ ] Can create categories
- [ ] Can edit categories
- [ ] Can delete categories
- [ ] Can create collections
- [ ] Can edit collections
- [ ] Can delete collections
- [ ] Can reorder categories

---

### US-022: Link 3D Models
| Field | Value |
|-------|-------|
| ID | US-022 |
| Title | Link 3D Models |
| Actor | Catalogue Manager |
| Priority | P0 |
| Description | As a Catalogue Manager, I want to link 3D models to products so that customers can use AR try-on. |

**Acceptance Criteria:**
- [ ] Can upload .glb/.gltf files
- [ ] Can link model to product
- [ ] Can update model
- [ ] Can remove model
- [ ] File format validated
- [ ] File size limit enforced

---

### US-023: Manage Stock and Variants
| Field | Value |
|-------|-------|
| ID | US-023 |
| Title | Manage Stock and Variants |
| Actor | Catalogue Manager |
| Priority | P0 |
| Description | As a Catalogue Manager, I want to manage stock and variants so that I can avoid out-of-stock situations. |

**Acceptance Criteria:**
- [ ] Can add product variants (size, color)
- [ ] Can edit variant stock
- [ ] Can set SKU per variant
- [ ] Stock cannot go negative
- [ ] Out of stock variants marked
- [ ] Bulk stock update available

---

## Delivery Manager (2 Stories)

### US-024: View/Update Order Status
| Field | Value |
|-------|-------|
| ID | US-024 |
| Title | View/Update Order Status |
| Actor | Delivery Manager |
| Priority | P0 |
| Description | As a Delivery Manager, I want to view and update order statuses so that I can keep customers informed. |

**Acceptance Criteria:**
- [ ] Can view all orders
- [ ] Can filter by status
- [ ] Can update to confirmed
- [ ] Can update to shipped
- [ ] Can update to delivered
- [ ] Invalid transitions prevented
- [ ] Customer notified of status change

---

### US-025: Manage Shipping Fees/Zones
| Field | Value |
|-------|-------|
| ID | US-025 |
| Title | Manage Shipping Fees/Zones |
| Actor | Delivery Manager |
| Priority | P0 |
| Description | As a Delivery Manager, I want to manage shipping fees and zones so that I can ensure correct delivery charges. |

**Acceptance Criteria:**
- [ ] Can create shipping zones
- [ ] Can edit shipping zones
- [ ] Can set shipping fees per zone
- [ ] Can set free shipping threshold
- [ ] Can manage express shipping
- [ ] Can manage collection points

---

## Finance Manager (3 Stories)

### US-026: View Payment Records
| Field | Value |
|-------|-------|
| ID | US-026 |
| Title | View Payment Records |
| Actor | Finance Manager |
| Priority | P0 |
| Description | As a Finance Manager, I want to view payment records so that I can monitor transactions. |

**Acceptance Criteria:**
- [ ] Can view all payments
- [ ] Can filter by date
- [ ] Can filter by status
- [ ] Can filter by payment method
- [ ] Payment details visible
- [ ] Pagination works

---

### US-027: Validate Payments
| Field | Value |
|-------|-------|
| ID | US-027 |
| Title | Validate Payments |
| Actor | Finance Manager |
| Priority | P0 |
| Description | As a Finance Manager, I want to validate payments so that I can confirm their legitimacy. |

**Acceptance Criteria:**
- [ ] Can view pending payments
- [ ] Can mark as valid
- [ ] Can flag for review
- [ ] Cannot double-validate
- [ ] Validation logged

---

### US-028: Generate Reports
| Field | Value |
|-------|-------|
| ID | US-028 |
| Title | Generate Reports |
| Actor | Finance Manager |
| Priority | P0 |
| Description | As a Finance Manager, I want to generate reports so that I can analyze financial performance. |

**Acceptance Criteria:**
- [ ] Can generate sales reports
- [ ] Can generate revenue reports
- [ ] Can set date range
- [ ] Can export to PDF/CSV
- [ ] Empty data handled gracefully

---

## Marketing Manager (2 Stories)

### US-029: Add/Manage Promotions
| Field | Value |
|-------|-------|
| ID | US-029 |
| Title | Add/Manage Promotions |
| Actor | Marketing Manager |
| Priority | P0 |
| Description | As a Marketing Manager, I want to add and manage promotions so that I can boost sales. |

**Acceptance Criteria:**
- [ ] Can create promo codes
- [ ] Can set discount type (percentage/fixed)
- [ ] Can set discount value
- [ ] Can set expiry date
- [ ] Can set usage limit
- [ ] Can activate/deactivate promo
- [ ] Cannot create duplicate codes

---

### US-030: Select Featured Products
| Field | Value |
|-------|-------|
| ID | US-030 |
| Title | Select Featured Products |
| Actor | Marketing Manager |
| Priority | P0 |
| Description | As a Marketing Manager, I want to select featured products so that I can highlight key items. |

**Acceptance Criteria:**
- [ ] Can mark products as featured
- [ ] Can set featured order
- [ ] Can remove from featured
- [ ] Limited to configured maximum
- [ ] Featured products show on homepage

---

## AR/3D Developer (2 Stories)

### US-031: Upload 3D Models
| Field | Value |
|-------|-------|
| ID | US-031 |
| Title | Upload 3D Models |
| Actor | AR/3D Developer |
| Priority | P0 |
| Description | As an AR/3D Developer, I want to upload 3D models so that AR experiences are available. |

**Acceptance Criteria:**
- [ ] Can upload .glb files
- [ ] Can upload .gltf files
- [ ] File size limit enforced
- [ ] Textures validated
- [ ] Model preview available
- [ ] Bulk upload supported

---

### US-032: Test Models on Devices
| Field | Value |
|-------|-------|
| ID | US-032 |
| Title | Test Models on Devices |
| Actor | AR/3D Developer |
| Priority | P0 |
| Description | As an AR/3D Developer, I want to test models on multiple devices so that I can ensure compatibility. |

**Acceptance Criteria:**
- [ ] Can test on iOS devices
- [ ] Can test on Android devices
- [ ] Can test on desktop browsers
- [ ] Performance metrics shown
- [ ] Device-specific failures logged

---

## Chatbot Eva (3 Stories)

### US-033: Answer Product Questions
| Field | Value |
|-------|-------|
| ID | US-033 |
| Title | Answer Product Questions |
| Actor | Chatbot Eva |
| Priority | P0 |
| Description | As Eva, I want to answer basic product questions so that I can help customers with their queries. |

**Acceptance Criteria:**
- [ ] Can answer size questions
- [ ] Can answer availability questions
- [ ] Can answer material questions
- [ ] Can provide pricing information
- [ ] Graceful response if product not found

---

### US-034: Suggest Products
| Field | Value |
|-------|-------|
| ID | US-034 |
| Title | Suggest Products |
| Actor | Chatbot Eva |
| Priority | P0 |
| Description | As Eva, I want to suggest products so that I can guide customers in their shopping. |

**Acceptance Criteria:**
- [ ] Can recommend based on preferences
- [ ] Can show new arrivals
- [ ] Can show related products
- [ ] Suggestions include images and prices
- [ ] Can link to product page

---

### US-035: Help Navigation
| Field | Value |
|-------|-------|
| ID | US-035 |
| Title | Help Navigation |
| Actor | Chatbot Eva |
| Priority | P0 |
| Description | As Eva, I want to help with navigation so that customers can browse smoothly. |

**Acceptance Criteria:**
- [ ] Can navigate to categories
- [ ] Can navigate to collections
- [ ] Can open specific pages
- [ ] Quick actions available
- [ ] Friendly error for broken links

---

## Related Documentation

- [Actors](./actors.md) - User roles and permissions
- [Use Cases](./use-cases.md) - Detailed use cases
- [Edge Cases](./edge-cases.md) - Edge cases per actor
- [User Flows](./user-flows.md) - Visual user journeys
