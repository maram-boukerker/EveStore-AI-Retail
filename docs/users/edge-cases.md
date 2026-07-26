# EveStore - Edge Cases

## Overview

This document contains edge cases organized by actor, describing scenarios that require special handling.

---

## Visitor / Customer Edge Cases

### Registration

| ID | Edge Case | Expected Behavior |
|----|-----------|-------------------|
| EC-001 | Email already exists | Show error: "Email already registered" with login option |
| EC-002 | Invalid email format | Validate format in real-time, show error message |
| EC-003 | Weak password | Enforce password strength rules, show strength indicator |
| EC-004 | Password mismatch | Show error on confirm password field |

### Login

| ID | Edge Case | Expected Behavior |
|----|-----------|-------------------|
| EC-005 | Too many failed attempts | Temporary account lockout (30 min), show CAPTCHA |
| EC-006 | Invalid credentials | Show "Invalid email or password" |
| EC-007 | Account not verified | Prompt verification, resend option |
| EC-008 | Account disabled | Show "Account disabled, contact support" |

### Password Reset

| ID | Edge Case | Expected Behavior |
|----|-----------|-------------------|
| EC-009 | Email not found | Show "If email exists, reset link sent" (security best practice) |
| EC-010 | Expired reset token | Show "Reset link expired, request new one" |
| EC-011 | Invalid reset token | Show "Invalid reset link" |

### Profile

| ID | Edge Case | Expected Behavior |
|----|-----------|-------------------|
| EC-012 | Measurements invalid | Validate numeric values with reasonable ranges |
| EC-013 | Phone format invalid | Validate Algerian phone format (+213) |

### Cart

| ID | Edge Case | Expected Behavior |
|----|-----------|-------------------|
| EC-014 | Item out of stock during checkout | Show notification, remove from cart or disable checkout |
| EC-015 | Item price changed since added | Show "Price updated" notice, re-confirm price |
| EC-016 | Promo code expired | Show error with "Code expired" message |
| EC-017 | Promo code invalid | Show error with "Invalid code" message |
| EC-018 | Promo code not applicable to cart items | Show error explaining which items qualify |
| EC-019 | Cart full (99 items) | Show warning, prevent adding more |
| EC-020 | Same item already in cart | Update quantity instead of adding new line |

### Checkout

| ID | Edge Case | Expected Behavior |
|----|-----------|-------------------|
| EC-021 | No delivery address saved | Force address selection/entry before proceeding |
| EC-022 | Delivery zone not covered | Show error, suggest alternative delivery method |
| EC-023 | Session expires during checkout | Save cart, prompt re-login, restore cart after login |
| EC-024 | Double submission | Prevent with loading state, disable button |
| EC-025 | Minimum order not met | Show message with minimum amount required |

### Payment

| ID | Edge Case | Expected Behavior |
|----|-----------|-------------------|
| EC-026 | EDAHABIA payment fails | Show error, allow retry or switch to COD |
| EC-027 | EDAHABIA payment cancelled | Return to checkout, preserve cart |
| EC-028 | COD with high-value order | May restrict COD above configured threshold |
| EC-029 | Payment timeout | Show error, allow retry |
| EC-030 | Duplicate payment attempt | Detect and prevent, show "Payment already processed" |

### Order Tracking

| ID | Edge Case | Expected Behavior |
|----|-----------|-------------------|
| EC-031 | Order not found | Show "Order not found" message |
| EC-032 | Tracking number not available | Show "Tracking will be available once shipped" |

### Search & Filter

| ID | Edge Case | Expected Behavior |
|----|-----------|-------------------|
| EC-033 | No results found | Show "No products found" with suggestions |
| EC-034 | No products match filters | Show message, offer to clear filters |
| EC-035 | Special characters in search | Strip and search safely |
| EC-036 | Very long search query | Truncate to 100 characters |

### AR Features

| ID | Edge Case | Expected Behavior |
|----|-----------|-------------------|
| EC-037 | Camera permission denied | Show instructions to enable camera |
| EC-038 | Device not AR-compatible | Graceful degradation to 360° photos |
| EC-039 | AR model not loaded | Show "AR temporarily unavailable, try later" |
| EC-040 | Low memory device | Offer lower-resolution model or fallback |
| EC-041 | AR session timeout | Gracefully end session, allow retry |

### Wishlist

| ID | Edge Case | Expected Behavior |
|----|-----------|-------------------|
| EC-042 | Product discontinued | Show "No longer available" badge |
| EC-043 | Wishlist maximum reached | Show limit warning at 99 items |

---

## Administrator Edge Cases

### User Management

| ID | Edge Case | Expected Behavior |
|----|-----------|-------------------|
| EC-044 | Disabling own account | Prevent self-disabling, show error |
| EC-045 | Deleting user with orders | Block deletion until orders completed or archive instead |
| EC-046 | Re-enabling disabled user | Restore access, notify user |

### Dashboard

| ID | Edge Case | Expected Behavior |
|----|-----------|-------------------|
| EC-047 | No data available | Show placeholders, "No data" messages |
| EC-048 | Dashboard load failure | Show error with retry button |

### Audit Logs

| ID | Edge Case | Expected Behavior |
|----|-----------|-------------------|
| EC-049 | Massive log volume | Implement pagination, date range filters |
| EC-050 | Log query timeout | Show partial results with warning |

### Chatbot

| ID | Edge Case | Expected Behavior |
|----|-----------|-------------------|
| EC-051 | Disable chatbot during active conversation | Gracefully inform user, redirect to contact form |

### System Settings

| ID | Edge Case | Expected Behavior |
|----|-----------|-------------------|
| EC-052 | Invalid configuration | Validate before saving, revert on error |
| EC-053 | Required settings missing | Prevent save, highlight missing fields |

---

## Catalogue Manager Edge Cases

### Product Management

| ID | Edge Case | Expected Behavior |
|----|-----------|-------------------|
| EC-054 | Missing required fields | Validate, show which fields are required |
| EC-055 | Product in active orders | Archive instead of delete, or show warning |
| EC-056 | Product in customer carts | Show warning, allow force delete |
| EC-057 | SKU already exists | Show error, require unique SKU |
| EC-058 | Negative stock entry | Prevent, validate against current stock |

### 3D Models

| ID | Edge Case | Expected Behavior |
|----|-----------|-------------------|
| EC-059 | Invalid file format | Accept only .glb/.gltf, validate |
| EC-060 | Missing model | Show placeholder, mark AR as unavailable |
| EC-061 | Model file too large | Enforce size limit (max 50MB), show error |
| EC-062 | Missing texture files | Validate completeness, show error |
| EC-063 | Model link update during active AR session | Update gracefully, existing sessions may use old model |

### Bulk Operations

| ID | Edge Case | Expected Behavior |
|----|-----------|-------------------|
| EC-064 | Malformed CSV | Validate format, show specific errors |
| EC-065 | Partial bulk import success | Show summary: X succeeded, Y failed |
| EC-066 | Bulk delete with dependencies | Show warning, require confirmation |

### Categories/Collections

| ID | Edge Case | Expected Behavior |
|----|-----------|-------------------|
| EC-067 | Delete category with products | Move products to uncategorized or prevent |
| EC-068 | Duplicate category name | Show error, require unique name |

---

## Delivery Manager Edge Cases

### Order Status

| ID | Edge Case | Expected Behavior |
|----|-----------|-------------------|
| EC-069 | Invalid status transition | Enforce valid workflow (pending→confirmed→shipped→delivered) |
| EC-070 | Order already delivered | Prevent further status updates |
| EC-071 | Cancel shipped order | Require reason, initiate return process |

### Shipping

| ID | Edge Case | Expected Behavior |
|----|-----------|-------------------|
| EC-072 | Overlapping shipping zones | Prioritize specific zones over general |
| EC-073 | Zero or negative shipping fee | Validate minimum fee (cannot be less than 0) |
| EC-074 | No shipping options for zone | Show "Delivery not available" message |

### Bulk Operations

| ID | Edge Case | Expected Behavior |
|----|-----------|-------------------|
| EC-075 | Bulk status update with invalid transitions | Skip invalid, report failures |
| EC-076 | Bulk export with no orders | Return empty export with headers |

---

## Finance Manager Edge Cases

### Payment Validation

| ID | Edge Case | Expected Behavior |
|----|-----------|-------------------|
| EC-077 | Already validated payment | Prevent double validation, show warning |
| EC-078 | Duplicate transaction | Detect and flag for review |
| EC-079 | Payment amount mismatch | Flag for investigation |

### Reports

| ID | Edge Case | Expected Behavior |
|----|-----------|-------------------|
| EC-080 | Date range with no data | Show "No transactions in period" |
| EC-081 | Large date range | Implement pagination or export limit |
| EC-082 | Report generation failure | Show error with retry option |

---

## Marketing Manager Edge Cases

### Promotions

| ID | Edge Case | Expected Behavior |
|----|-----------|-------------------|
| EC-083 | Date range invalid (end before start) | Validate, prevent creation |
| EC-084 | Promo code already exists | Require unique code |
| EC-085 | Overlapping promotions on same product | Define priority rules, show warning |
| EC-086 | Delete active promotion in carts | Allow deletion but invalidate active carts |
| EC-087 | Promo usage limit reached | Disable code, notify customers |

### Featured Products

| ID | Edge Case | Expected Behavior |
|----|-----------|-------------------|
| EC-088 | More featured than allowed | Limit to configured maximum |
| EC-089 | Featured product discontinued | Auto-remove from featured, notify manager |

---

## AR/3D Developer Edge Cases

### Model Upload

| ID | Edge Case | Expected Behavior |
|----|-----------|-------------------|
| EC-090 | File too large | Enforce size limit, show error |
| EC-091 | Missing texture files | Validate completeness |
| EC-092 | Corrupted model file | Validate, show error message |
| EC-093 | Unsupported format | Accept only .glb/.gltf |

### Model Testing

| ID | Edge Case | Expected Behavior |
|----|-----------|-------------------|
| EC-094 | Device-specific AR failures | Log failures, flag for review |
| EC-095 | Model performance below threshold | Show warning, suggest optimization |
| EC-096 | Model not rendering on certain browsers | Log browser, flag for review |

---

## Chatbot Eva Edge Cases

### Conversation

| ID | Edge Case | Expected Behavior |
|----|-----------|-------------------|
| EC-097 | Product not found in catalogue | Respond: "I couldn't find that product, try rephrasing" |
| EC-098 | Out of scope question (returns, complaints) | Redirect to Contact Us form |
| EC-099 | LLM API timeout | Fallback: "I'm having trouble, please contact support" |
| EC-100 | No conversation history | Start with greeting, ask how to help |

### Suggestions

| ID | Edge Case | Expected Behavior |
|----|-----------|-------------------|
| EC-101 | No matching products for suggestion | Offer alternative categories or popular items |
| EC-102 | All suggested products out of stock | Show "Currently unavailable" badges |

### Navigation

| ID | Edge Case | Expected Behavior |
|----|-----------|-------------------|
| EC-103 | Link to non-existent page | Show friendly error, offer navigation help |
| EC-104 | Broken internal link | Log error, show "Page not found" with home link |

---

## Cross-Actor Edge Cases

| ID | Edge Case | Actors Involved | Expected Behavior |
|----|-----------|-----------------|-------------------|
| EC-105 | Product price changed mid-session | Customer, Catalogue | Re-validate price at checkout, notify customer |
| EC-106 | Two customers purchase last item | Customer, Catalogue | Implement inventory locking during checkout |
| EC-107 | Customer deletes account during order | Customer, Admin | Block deletion until orders completed |
| EC-108 | Promo code deleted after cart add | Customer, Marketing | Invalidate code in cart, notify customer |
| EC-109 | Product discontinued after adding to wishlist | Customer, Catalogue | Show "No longer available" badge |

---

## Related Documentation

- [Actors](./actors.md) - User roles and permissions
- [Use Cases](./use-cases.md) - Detailed use cases
- [User Stories](./user-stories.md) - 35 user stories
- [User Flows](./user-flows.md) - Visual user journeys
