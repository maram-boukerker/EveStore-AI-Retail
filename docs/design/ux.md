# EveStore - UX Guidelines

## Design Principles

### 1. Feminine & Premium
- Soft colors, elegant typography
- Generous whitespace
- Subtle animations
- Refined interactions

### 2. Minimalist Luxury
- Clean layouts
- Focus on products
- No clutter
- Clear hierarchy

### 3. Accessible
- Keyboard navigation
- Screen reader support
- Color contrast
- Focus indicators

---

## Page Structure

### Standard Layout

```
┌─────────────────────────────────────────────────┐
│  HEADER/NAVBAR                                 │
│  [Logo] --> [Navigation] --> [Search] [User]   │
├─────────────────────────────────────────────────┤
│  HERO/CONTENT                                   │
│  [Page Content] [Sidebar/Filters]             │
├─────────────────────────────────────────────────┤
│  MAIN CONTENT                                   │
├─────────────────────────────────────────────────┤
│  FEATURES/SECTIONS                              │
├─────────────────────────────────────────────────┤
│  FOOTER                                         │
└─────────────────────────────────────────────────┘
```

### Mobile Layout

```
┌─────────────────────────────────────────────────┐
│  MOBILE HEADER                                  │
│  [Menu Toggle] [Logo] [Cart Icon]              │
├─────────────────────────────────────────────────┤
│                                                 │
│              MAIN CONTENT                       │
│                                                 │
├─────────────────────────────────────────────────┤
│  SLIDE-OUT MENU                                 │
│  - Navigation Links                             │
│  - User Account                                 │
│  - Wishlist                                      │
└─────────────────────────────────────────────────┘
```

---

## Component Patterns

### Cards

#### Product Card
```
┌─────────────────────────┐
│                         │
│     [Product Image]     │
│                         │
├─────────────────────────┤
│  Product Name           │
│  2 500 DA               │
│  [Colors] [♡]          │
└─────────────────────────┘
```

#### Cart Item Card
```
┌──────────────────────────────────────┐
│ [Img] │ Product Name                │
│       │ Size: M | Color: Red       │
│       │ Qty: [-] 2 [+]   2999 DA   │
│       │                    [Remove]   │
└──────────────────────────────────────┘
```

### Forms

#### Input Field
```
┌─────────────────────────────┐
│ Label                       │
│ ┌─────────────────────────┐  │
│ │ Input Value             │  │
│ └─────────────────────────┘  │
│ Helper text                 │
└─────────────────────────────┘
```

#### Validation States
- Default: Gray border
- Focus: Primary border, shadow
- Error: Red border, error message
- Success: Green border, check icon

### Buttons

#### Primary Button
```
[  Primary Action  ]  ← Filled background
```

#### Secondary Button
```
[  Secondary Action  ]  ← Outline/border only
```

#### States
- Default
- Hover: Slight darken
- Active: Pressed effect
- Disabled: Grayed out, no pointer
- Loading: Spinner icon

---

## Navigation Patterns

### Navbar
- Logo (left)
- Navigation links (center)
- Actions (right): Search, User, Wishlist, Cart

### Mobile Menu
- Hamburger icon
- Full-screen overlay
- Staggered link animation
- Close on link click

### Breadcrumbs
```
Home / Shop / Dresses / Product Name
```

### Tab Navigation
```
[Tab 1] | [Tab 2] | [Tab 3]
────────────────────────────
Content for active tab
```

---

## Feedback Patterns

### Toast Notifications
```
┌────────────────────────────────┐
│ ✓ Item added to cart      [X] │
└────────────────────────────────┘
```
- Position: Bottom right (desktop), bottom center (mobile)
- Duration: 4 seconds
- Types: Success (green), Error (red), Info (blue)

### Loading States
- Skeleton loaders for content
- Spinner for buttons
- Progress bar for uploads

### Empty States
```
┌────────────────────────────────┐
│                                │
│         [Icon/Illustration]    │
│                                │
│    Your cart is empty          │
│                                │
│     [Continue Shopping]        │
│                                │
└────────────────────────────────┘
```

### Error States
```
┌────────────────────────────────┐
│                                │
│         [Error Icon]           │
│                                │
│    Something went wrong        │
│                                │
│       [Try Again]              │
│                                │
└────────────────────────────────┘
```

---

## Animation Guidelines

### Principles
1. **Purposeful** - Guide attention, provide feedback
2. **Subtle** - Enhance, don't distract
3. **Fast** - 200-400ms for micro-interactions
4. **Smooth** - Ease-in-out curves

### Timing
| Type | Duration |
|------|----------|
| Micro (hover) | 150ms |
| Transition | 200-300ms |
| Modal open | 300ms |
| Page transition | 400ms |

### Easing
```css
/* Standard ease */
transition: all 0.3s ease;

/* Smooth slide */
transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
```

---

## Interaction Patterns

### Add to Cart
1. User clicks "Add to Cart"
2. Button shows loading spinner
3. Item added to cart
4. Cart drawer slides in
5. Toast confirmation
6. Button returns to normal

### Quick View
1. User hovers product card
2. "Quick View" overlay appears
3. Click opens modal
4. Modal shows essential info
5. Add to cart from modal

### Infinite Scroll
1. User scrolls near bottom
2. Loading indicator appears
3. Fetch next page
4. Append new items
5. Remove loading indicator

---

## Responsive Behavior

### Breakpoints
| Name | Width | Target |
|------|-------|--------|
| Mobile | < 768px | Phones |
| Tablet | 768px - 1024px | Tablets |
| Desktop | > 1024px | Desktop |

### Grid System
- Mobile: 1 column
- Tablet: 2-3 columns
- Desktop: 4 columns

### Touch Targets
- Minimum: 44x44px
- Recommended: 48x48px

---

## Accessibility Guidelines

### Keyboard Navigation
- Tab through interactive elements
- Enter/Space to activate
- Escape to close modals
- Arrow keys for menus

### Focus Management
```css
/* Visible focus indicator */
:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}
```

### Screen Reader
- Semantic HTML
- ARIA labels
- Live regions for updates
- Alt text for images

### Color Contrast
- Text: 4.5:1 minimum
- Large text: 3:1 minimum
- UI components: 3:1 minimum

---

## RTL Considerations

### Layout Flip
- Margin/padding swap
- Flex direction reverses
- Text alignment changes

### Icons
- Directional icons flip (arrows)
- Non-directional icons stay same

### CSS Logical Properties
```css
/* Instead of margin-left */
margin-inline-start: 16px;

/* Instead of padding-right */
padding-inline-end: 16px;
```

---

## Related Documentation

- [Components](./components.md) - Component specs
- [Responsive](./responsive.md) - Breakpoints
- [User Flows](../users/user-flows.md) - User journeys
