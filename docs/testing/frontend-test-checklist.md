# EveStore - Frontend Test Checklist

## Test Environment
- **Frontend URL**: http://localhost:3000
- **Backend URL**: http://localhost:5000/api
- **Browser**: Chrome/Firefox/Safari

---

## Test Users

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@evestore.com | Admin123! |
| Customer | customer@evestore.com | User123! |
| Catalogue Manager | catalogue@evestore.com | Manager123! |
| Finance Manager | finance@evestore.com | Manager123! |
| Marketing Manager | marketing@evestore.com | Manager123! |
| Delivery Manager | delivery@evestore.com | Manager123! |

---

## Part 1: Visitor Tests (Unauthenticated)

### Navigation & Browsing
| # | Test | Steps | Expected | Pass/Fail |
|---|------|-------|----------|------------|
| V1 | Home page loads | Visit http://localhost:3000 | Page displays without errors | ☐ |
| V2 | Navigation menu | Click Shop in nav | Shop page loads | ☐ |
| V3 | Product grid | View product listing | Products display correctly | ☐ |
| V4 | Product images | View any product | Images load properly | ☐ |
| V5 | Product details | Click on product | Details page with info | ☐ |
| V6 | Category filter | Select category | Products filter correctly | ☐ |
| V7 | Search | Enter search term | Results display | ☐ |

### Cart & Wishlist
| # | Test | Steps | Expected | Pass/Fail |
|---|------|-------|----------|------------|
| V8 | Add to cart | Click Add to Cart | Item added, cart opens | ☐ |
| V9 | View cart | Click Cart icon | Cart drawer shows items | ☐ |

---

## Part 2: Customer Tests (Authenticated)

### Authentication
| # | Test | Steps | Expected | Pass/Fail |
|---|------|-------|----------|------------|
| C1 | Login | Enter credentials | Redirect to account | ☐ |
| C2 | Logout | Click logout | Redirect to home | ☐ |
| C3 | Session persists | Refresh page | Stay logged in | ☐ |

### Shopping
| # | Test | Steps | Expected | Pass/Fail |
|---|------|-------|----------|------------|
| C4 | Browse as logged in | Shop page | Products display | ☐ |
| C5 | Add to cart | Select size/color, add | Cart updates | ☐ |
| C6 | Update quantity | Cart page, change qty | Totals update | ☐ |
| C7 | Remove item | Cart, click remove | Item removed | ☐ |
| C8 | Proceed to checkout | Cart, click checkout | Checkout form loads | ☐ |
| C9 | Fill address | Enter delivery info | Address saved | ☐ |
| C10 | Select delivery | Choose delivery method | Selection saved | ☐ |
| C11 | Select payment | Choose COD | Payment selected | ☐ |
| C12 | Place order | Click confirm | Order created | ☐ |
| C13 | Order confirmation | View confirmation | Order details shown | ☐ |

### Account Management
| # | Test | Steps | Expected | Pass/Fail |
|---|------|-------|----------|------------|
| C14 | View orders | Account → Orders | Order list shows | ☐ |
| C15 | Order details | Click order | Details displayed | ☐ |
| C16 | View addresses | Account → Addresses | Address list | ☐ |
| C17 | Add address | Add new address | Address saved | ☐ |
| C18 | Edit address | Modify address | Changes saved | ☐ |
| C19 | Wishlist | View wishlist | Items display | ☐ |
| C20 | Add to wishlist | Product → Wishlist | Item added | ☐ |

---

## Part 3: Admin Tests

### Dashboard
| # | Test | Steps | Expected | Pass/Fail |
|---|------|-------|----------|------------|
| A1 | Login as admin | Enter admin credentials | Admin dashboard | ☐ |
| A2 | View stats | Dashboard | KPIs display | ☐ |
| A3 | View analytics | Analytics tab | Charts/data show | ☐ |

### User Management
| # | Test | Steps | Expected | Pass/Fail |
|---|------|-------|----------|------------|
| A4 | View users | Users menu | User list loads | ☐ |
| A5 | Edit user | Click edit | Edit form opens | ☐ |
| A6 | Disable user | Disable account | Status changes | ☐ |

### Order Management
| # | Test | Steps | Expected | Pass/Fail |
|---|------|-------|----------|------------|
| A7 | View orders | Orders menu | Order list | ☐ |
| A8 | Update status | Change to shipped | Status updates | ☐ |
| A9 | Cancel order | Cancel pending | Order cancelled | ☐ |

### Product Management
| # | Test | Steps | Expected | Pass/Fail |
|---|------|-------|----------|------------|
| A10 | View products | Products menu | Product list | ☐ |
| A11 | Add product | Create new product | Product created | ☐ |
| A12 | Edit product | Modify product | Changes saved | ☐ |
| A13 | Delete product | Remove product | Product deleted | ☐ |

---

## Part 4: Role Manager Tests

### Catalogue Manager
| # | Test | Steps | Expected | Pass/Fail |
|---|------|-------|----------|------------|
| CM1 | Login | Enter credentials | Dashboard loads | ☐ |
| CM2 | Products CRUD | Add/Edit/Delete | Operations work | ☐ |
| CM3 | Categories | Manage categories | CRUD works | ☐ |
| CM4 | Collections | Manage collections | CRUD works | ☐ |

### Marketing Manager
| # | Test | Steps | Expected | Pass/Fail |
|---|------|-------|----------|------------|
| MM1 | Login | Enter credentials | Dashboard loads | ☐ |
| MM2 | Promotions | Create promo code | Works | ☐ |
| MM3 | Banners | Manage banners | Works | ☐ |
| MM4 | Subscribers | View list | Works | ☐ |

### Finance Manager
| # | Test | Steps | Expected | Pass/Fail |
|---|------|-------|----------|------------|
| FM1 | Login | Enter credentials | Dashboard loads | ☐ |
| FM2 | View orders | View all orders | Data shows | ☐ |
| FM3 | Refunds | Process refund | Works | ☐ |

### Delivery Manager
| # | Test | Steps | Expected | Pass/Fail |
|---|------|-------|----------|------------|
| DM1 | Login | Enter credentials | Dashboard loads | ☐ |
| DM2 | Update status | Change to shipped | Works | ☐ |
| DM3 | Add tracking | Enter tracking # | Shows in order | ☐ |

---

## Part 5: Edge Cases

| # | Test | Steps | Expected | Pass/Fail |
|---|------|-------|----------|------------|
| E1 | Empty cart checkout | Try to checkout with empty cart | Error/shown message | ☐ |
| E2 | Invalid search | Search gibberish | No results message | ☐ |
| E3 | Session timeout | Wait for timeout | Redirect to login | ☐ |
| E4 | Network error | Disconnect network | Error message shows | ☐ |
| E5 | Image load fail | Simulate broken image | Placeholder shows | ☐ |

---

## Test Summary

### Completed By: _________________ Date: _____________

| Category | Total | Passed | Failed |
|----------|-------|--------|--------|
| Visitor | 9 | ___ | ___ |
| Customer | 20 | ___ | ___ |
| Admin | 13 | ___ | ___ |
| Role Managers | 10 | ___ | ___ |
| Edge Cases | 5 | ___ | ___ |
| **TOTAL** | **57** | **___** | **___** |

### Overall Success Rate: ___%

---

## Issues Found

| # | Issue Description | Severity | Status |
|---|------------------|----------|--------|
| 1 | | | |
| 2 | | | |
| 3 | | | |

---

## Notes

_______________________________________________
