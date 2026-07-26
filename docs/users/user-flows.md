# EveStore - User Flows

## Table of Contents

1. [Navigation & Discovery](#1-navigation--discovery)
2. [Authentication](#2-authentication)
3. [Shopping](#3-shopping)
4. [Cart & Checkout](#4-cart--checkout)
5. [Account Management](#5-account-management)
6. [Wishlist](#6-wishlist)
7. [AR/Immersive](#7-arsimmersive-experience)
8. [Eva Chatbot](#8-eva-chatbot)
9. [Reviews](#9-product-reviews)

---

## 1. Navigation & Discovery

### 1.1 Homepage Navigation Flow

```
Homepage
    |
    +-- Hero Section --> Shop Now Button --> /shop
    +-- Featured Products --> Product Card Click --> /product/:id
    +-- Collections --> Collection Click --> /shop
    +-- Categories --> Category Click --> /shop
    +-- About Section
```

### 1.2 Shop Page Flow

```
/shop
    |
    v
Load Products --> Display Grid
    |
    +-- Filter Applied? --> Yes --> Apply Filters --> Update Results
    |                         No
    +-- Sort Applied? --> Yes --> Apply Sort --> Update Results
    |                        No
    +-- Scroll? --> Infinite Scroll --> Load More --> Display Grid
    |                  No
    +-- Product Click --> /product/:id
```

### 1.3 Search Flow

```
Search Bar
    |
    v
Input Focus --> Show Recent Searches
    |
    v
Type Query --> Autocomplete --> Show Suggestions
    |
    +-- Arrow Keys? --> Up/Down --> Navigate Suggestions
    +-- Enter Key? --> Yes --> Search Results --> /shop?search=query
    |                    No --> Click Suggestion --> /shop?search=query
    +-- Escape --> Close Suggestions
```

---

## 2. Authentication

### 2.1 Login Flow

```
Navbar Sign In
    |
    v
SignIn Modal
    |
    +-- Email/Password --> Validate --> Success --> JWT + Refresh Token
    |                                            |
    |                          +-- Close Modal --> Redirect
    |                          |
    |                          +-- Invalid --> Show Error --> SignIn Modal
    |
    +-- Social Login --> OAuth Redirect --> JWT + Refresh Token
    |
    +-- Forgot Password --> Forgot Password Form
                               |
                               +-- Send Email --> Success --> Show Success
                               |                    Error --> Show Error
```

### 2.2 Registration Flow

```
Create Account Page
    |
    v
Fill Form (Name, Email, Phone, Password, Confirm Password)
    |
    v
Submit --> Validate
    |
    +-- Valid --> Create Account --> Generate Token --> Send Verification
    |                                        |
    +-- Invalid --> Show Errors --> Fill Form
    |
    v
Show Success --> Verify Email (Link Click) --> Verify Account --> Redirect to Login
                          |
                          +-- Skip --> Continue Unverified
```

### 2.3 Auth State Machine

```
Guest --(Login/Register)--> Customer --(Logout)--> Guest
                                   |
                                   +--(Admin change)--> Admin
```

---

## 3. Shopping

### 3.1 Product Discovery Flow

```
Home --> Shop --> Filters --> Sort --> Search
                              |
                              v
                         Product Grid --> Product Card --> Click
                                                         |
                                                         v
                                                    Product Page
                                                         |
                                                         +-- Select Size --> Select Color --> Add to Cart
                                                         |                                        |
                                                         +-- Add to Wishlist
```

### 3.2 Product Detail Flow

```
/product/:id
    |
    v
Load Product --> Display Images --> Display Info --> Display Price
    |
    v
Select Size
    |
    +-- Available? --> Yes --> Enable Color Selection
    |                   No --> Show Out of Stock --> Try AR
    |
    v
Select Color --> Enable Add to Cart
    |
    v
Click Add to Cart --> Validate Selection
    |
    +-- Valid --> Add Item --> Open Cart Drawer --> Continue Shopping
    |
    +-- Invalid --> Show Error
```

---

## 4. Cart & Checkout

### 4.1 Cart Management Flow

```
Cart
    |
    +-- Empty? --> Yes --> Empty State --> Shop Now Link
    |
    v
Display Items
    |
    +-- Update Quantity --> Recalculate Total
    |
    +-- Change Variant --> Update Selection --> Recalculate Total
    |
    +-- Remove Item --> Confirm Remove --> Remove + Recalculate
    |
    +-- Apply Promo --> Validate Code
    |                      |
    |                      +-- Valid --> Apply Discount
    |                      +-- Invalid --> Show Error
    |
    v
Proceed to Checkout
```

### 4.2 Checkout Flow

```
/checkout
    |
    v
Authenticated?
    |
    +-- No --> Show Sign In Prompt --> Sign In --> Login Modal
    |                                            |
    +-- Yes --> Display Checkout                 +-- Continue as Guest
    |
    v
Address Section
    |
    +-- Select Existing --> Use Address
    +-- Add New Address --> Save Address
    |
    v
Delivery Method
    |
    +-- Standard
    +-- Express
    +-- Collection Point
    |
    v
Payment Section
    |
    +-- COD --> Place Order
    +-- EDAHABIA --> Redirect to Chargily
    +-- CIB --> Redirect to Chargily
                        |
                        v
                   Payment Page
                        |
                        +-- Success --> Confirm Payment --> Place Order
                        |                         |
                        +-- Cancel --> Place Order
                        |
                        v
                   Create Order --> Clear Cart --> Redirect to Success
```

### 4.3 Order Creation Flow

```
User                  Frontend              Backend              Payment
 |                      |                     |                    |
 |--- Place Order ----->|                     |                    |
 |                      |--- POST /orders --->|                    |
 |                      |                     |                    |
 |                      |                     |-- Create Order    |
 |                      |                     |-- Reserve Inventory|
 |                      |                     |                    |
 |                      |<-- Order Created ---|                    |
 |                      |                     |                    |
 +--COD                 |                     |                    |
 |                      |--- Create Checkout->|                    |
 |                      |<-- Checkout URL -----|                    |
 |                      |                     |                    |
 |--- Redirect to Payment -------------------->|                    |
 |                      |                     |                    |
 |<-- Complete Payment --|                     |                    |
 |                      |                     |<-- Webhook---------|
 |                      |                     |-- Update Status    |
 |                      |                     |                    |
 |<-- Clear Cart -------|                     |                    |
 |                      |                     |                    |
 |--- View Confirmation|                     |                    |
```

---

## 5. Account Management

### 5.1 Account Dashboard Flow

```
/account
    |
    v
Logged In?
    |
    +-- No --> Guest Prompt --> Sign In --> Login Modal --> /account
    |
    v
Display Dashboard
    |
    +-- Profile Section --> Edit Profile --> Save Changes
    |
    +-- Addresses Section --> Manage Addresses --> Add/Edit/Delete
    |
    +-- Orders Section --> View Orders --> Order Details
    |
    +-- Wishlist Section --> Wishlist Page
    |
    +-- Preferences Section --> Toggle Preferences
    |
    +-- Measurements Section --> Update Measurements --> Save for AR
```

### 5.2 Address Management Flow

```
Addresses Section
    |
    v
View List
    |
    +-- Add New? --> Yes --> Address Form
    |                         |
    |                         v
    |                    Fill Details
    |                         |
    |                         +-- Wilaya Select
    |                         +-- Commune Input
    |                         +-- Save --> Validate
    |                                            |
    |                                            +-- Valid --> Save Address --> Update List
    |                                            +-- Invalid --> Show Errors
    |
    +-- Edit Existing? --> Yes --> Address Form
    |
    +-- Delete? --> Yes --> Confirm Delete --> Remove Address --> Update List
```

---

## 6. Wishlist

### 6.1 Wishlist Flow

```
Product Page
    |
    +-- Click Heart --> Add Item
    |                      |
    |                      +-- Logged In? --> Yes --> Save to Account
    |                                         No --> Save to Local
    |
    +-- Wishlist Page --> View Items
                           |
                           +-- Empty? --> Yes --> Empty State
                           |
                           v
                      Display Items
                           |
                           +-- Move to Cart --> Select Variant --> Add to Cart --> Remove from Wishlist
                           |
                           +-- Share --> Generate Link --> Copy to Clipboard
```

---

## 7. AR/Immersive Experience

### 7.1 AR Modal Flow

```
Product Page
    |
    v
Try with AR Button
    |
    v
Has AR Features?
    |
    +-- No --> Button Disabled
    |
    v
Open Modal
    |
    +-- 3D View Tab --> Load 3D Model --> Three.js Viewer --> Orbit Controls
    |
    +-- AI Try-On Tab --> Upload Photo --> Send to Backend --> Gemini API
    |                                                              |
    +-- See in Space Tab --> Load MyWebAR --> Open Camera --> Place in Room
    |
    +-- Virtual Try-On Tab --> Load MyWebAR --> Face Tracking
```

### 7.2 3D Viewer Flow

```
3D Tab Selected
    |
    v
Model URL Exists?
    |
    +-- No --> Show Unavailable
    |
    v
Show Loader --> Load GLTF/GLB
    |
    v
Load Success?
    |
    +-- Yes --> Display Model
    |              |
    |              +-- Enable Controls? --> Yes --> OrbitControls --> User Interaction
    |                                       No --> Auto-rotate --> Auto Animation
    |
    +-- No --> Show Error
```

### 7.3 AI Try-On Flow

```
User                  Frontend              Backend              Gemini
 |                        |                     |                    |
 |--- Select AI Try-On -->|                     |                    |
 |                        |                     |                    |
 |--- Upload Photo ----->|                     |                    |
 |                        |-- Compress Image -->|                    |
 |                        |                     |                    |
 |                        |-- POST /ai/try-on ->|                    |
 |                        |                     |-- Check Cache     |
 |                        |                     |-- Get Product Info|
 |                        |                     |                    |
 |                        |<-- Generated URL ---|<-- Send Image + Product
 |                        |                     |-- Upload to Cloudinary|
 |                        |                     |-- Save to Database  |
 |                        |                     |                    |
 |<-- Display Result -----|                     |                    |
 |                        |                     |                    |
 |--- Regenerate? ------>|                     |-- Request Regeneration
 |                        |<-- New Result ------|
```

---

## 8. Eva Chatbot

### 8.1 Chat Widget Flow

```
Chat Widget
    |
    +-- Fab Button --> Open Chat
                         |
                         v
                    Display Messages
                         |
                         v
                    Show Quick Actions
                         |
                         +-- User Input --> Quick Action --> Execute Action --> Display Message
                         |
                         +-- User Input --> Type Message --> Send Message
                                                    |
                                                    v
                                               Save to History --> Send to Backend
                                                    |
                                                    v
                                               Process with AI --> Return Response --> Display Message
```

### 8.2 Eva Intent Detection

```
User Message
    |
    v
Parse Intent
    |
    +-- Search Intent? --> Yes --> Search Products --> Return Results --> Display
    |
    +-- Order Intent? --> Yes --> Check Order Status --> Return Status --> Display
    |
    +-- AR Intent? --> Yes --> Open AI Try-On --> Trigger Flow --> Display
    |
    +-- Fallback --> General Response --> Display
```

---

## 9. Product Reviews

### 9.1 Review Submission Flow

```
Product Page
    |
    v
Reviews Section
    |
    v
Logged In?
    |
    +-- No --> Show Sign In Prompt --> Sign In Button --> Show Review Form
    |
    v
Show Review Form
    |
    v
Select Rating (1-5 Stars) --> Write Comment
    |
    +-- Attach Image? --> Yes --> Upload Image --> Preview
    |
    v
Submit --> Validate
    |
    +-- Valid --> Submit to API --> Update UI --> Show Success
    |
    +-- Invalid --> Show Errors --> Write Comment
```

### 9.2 Review Display Flow

```
Reviews Section
    |
    v
Load Reviews
    |
    v
Display Summary
    |
    +-- Average Rating
    +-- Total Count
    |
    v
Display List
    |
    v
For Each Review:
    |
    +-- Avatar
    +-- Username
    +-- Rating Stars
    +-- Date
    +-- Comment
    +-- Has Image? --> Yes --> Display Image
```

---

## Edge Cases Summary

### Authentication Edge Cases
- Invalid credentials → Show error message
- Account not verified → Prompt verification
- Session expired → Silent refresh or re-login
- Too many failed attempts → Lockout message

### Cart Edge Cases
- Item out of stock → Alert + remove option
- Price changed → Show updated price
- Promo expired → Show expiration notice
- Same item added twice → Merge quantities

### Checkout Edge Cases
- Address incomplete → Highlight fields
- Payment failed → Show retry option
- Session timeout → Save cart state
- Double click prevention → Disable button during processing

### AR Edge Cases
- 3D model load fails → Show error + retry
- Camera permission denied → Show instructions
- AR not supported → Fallback to images
- MyWebAR timeout → Show reload option

---

## Related Documentation

- [Actors](./actors.md) - User roles
- [Use Cases](./use-cases.md) - Detailed use cases
- [UX Guidelines](../design/ux.md) - Design patterns