# EveStore - Responsive Design

## Breakpoints

```
Breakpoint Ranges:
│
├─ Mobile (< 768px)
│
├─ Tablet (768px - 1024px)
│   |
│   +-- Small Tablet (768px)
│   +-- Large Tablet (1024px)
│
└─ Desktop (> 1024px)
    |
    +-- Small Desktop (1024px)
    +-- Standard Desktop (1280px)
    +-- Large Desktop (1536px)
```

### Named Breakpoints

| Name | Min | Max | Devices |
|------|-----|-----|---------|
| xs | 0px | 479px | Small phones |
| sm | 480px | 767px | Phones |
| md | 768px | 991px | Tablets (portrait) |
| lg | 992px | 1199px | Tablets (landscape) / Small laptops |
| xl | 1200px | 1535px | Desktops |
| xxl | 1536px+ | - | Large screens |

---

## CSS Variables

```css
:root {
  /* Breakpoints */
  --breakpoint-sm: 480px;
  --breakpoint-md: 768px;
  --breakpoint-lg: 992px;
  --breakpoint-xl: 1200px;
  --breakpoint-xxl: 1536px;
  
  /* Container widths */
  --container-sm: 100%;
  --container-md: 720px;
  --container-lg: 960px;
  --container-xl: 1140px;
  --container-xxl: 1320px;
  
  /* Grid */
  --grid-gap: 16px;
  --grid-columns: 4;
  
  /* Touch targets */
  --touch-target-min: 44px;
}
```

---

## Container Behavior

```css
.container {
  width: 100%;
  margin-inline: auto;
  padding-inline: 16px;
}

@media (min-width: 768px) {
  .container {
    max-width: var(--container-md);
    padding-inline: 32px;
  }
}

@media (min-width: 992px) {
  .container {
    max-width: var(--container-lg);
  }
}

@media (min-width: 1200px) {
  .container {
    max-width: var(--container-xl);
  }
}
```

---

## Grid System

### Mobile Grid (1-2 columns)

```css
.grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--grid-gap);
}

@media (min-width: 480px) {
  .grid--2col {
    grid-template-columns: repeat(2, 1fr);
  }
}
```

### Desktop Grid (4 columns)

```css
@media (min-width: 992px) {
  .grid--products {
    grid-template-columns: repeat(4, 1fr);
  }
}
```

---

## Typography Scale

| Element | Mobile | Tablet | Desktop |
|---------|--------|--------|---------|
| h1 | 32px | 40px | 48px |
| h2 | 28px | 32px | 36px |
| h3 | 24px | 28px | 32px |
| body | 16px | 16px | 16px |
| small | 14px | 14px | 14px |

```css
h1 {
  font-size: clamp(32px, 5vw, 48px);
}
```

---

## Component Responsive Behavior

### Navbar

```
┌─────────────────────────────────────────────────────┐
│ MOBILE (< 768px)                                     │
├─────────────────────────────────────────────────────┤
│ ┌───┐                          ┌─────┐ ┌─────┐     │
│ │ ☰ │     [Logo]              │  ♡ │ │  🛒 │     │
│ └───┘                          └─────┘ └─────┘     │
│                                                      │
│ Full-screen menu on hamburger click                   │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│ TABLET (768px - 1024px)                              │
├─────────────────────────────────────────────────────┤
│ [Logo]        [Nav Links]         [♡] [👤] [🛒]    │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│ DESKTOP (> 1024px)                                  │
├─────────────────────────────────────────────────────┤
│ [Logo]    [SHOP] [ABOUT] [CONTACT]  [Search] [👤] [♡] [🛒] │
└─────────────────────────────────────────────────────┘
```

### Product Grid

```
┌─────────────────────────────────────────────────────┐
│ MOBILE                                               │
├─────────────────────────────────────────────────────┤
│ ┌───────────┐                                        │
│ │ Product 1 │                                        │
│ └───────────┘                                        │
│ ┌───────────┐                                        │
│ │ Product 2 │                                        │
│ └───────────┘                                        │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│ TABLET                                               │
├─────────────────────────────────────────────────────┤
│ ┌───────────┐  ┌───────────┐                        │
│ │ Product 1 │  │ Product 2 │                        │
│ └───────────┘  └───────────┘                        │
│ ┌───────────┐  ┌───────────┐                        │
│ │ Product 3 │  │ Product 4 │                        │
│ └───────────┘  └───────────┘                        │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│ DESKTOP                                              │
├─────────────────────────────────────────────────────┤
│ ┌────┐ ┌────┐ ┌────┐ ┌────┐                         │
│ │ P1 │ │ P2 │ │ P3 │ │ P4 │                         │
│ └────┘ └────┘ └────┘ └────┘                         │
│ ┌────┐ ┌────┐ ┌────┐ ┌────┐                         │
│ │ P5 │ │ P6 │ │ P7 │ │ P8 │                         │
│ └────┘ └────┘ └────┘ └────┘                         │
└─────────────────────────────────────────────────────┘
```

### Cart Page

```
┌─────────────────────────────────────────────────────┐
│ MOBILE (< 768px)                                     │
├─────────────────────────────────────────────────────┤
│ ┌───────────────────────────────────────────────┐    │
│ │ [Image] │ Product Name                       │    │
│ │         │ Qty [-] 2 [+]                      │    │
│ │         │ Price                              │    │
│ └───────────────────────────────────────────────┘    │
│                                                      │
│ ┌───────────────────────────────────────────────┐    │
│ │ Order Summary                                 │    │
│ │ Subtotal: X DA                               │    │
│ │ Shipping: X DA                               │    │
│ │ Total: X DA                                  │    │
│ │ [CHECKOUT]                                   │    │
│ └───────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│ DESKTOP (> 768px)                                    │
├──────────────────────────────┬──────────────────────┤
│                              │                      │
│ ┌──────────────────────────┐ │ ┌────────────────┐   │
│ │ [Image] │ Product Details │ │ │ Order Summary  │   │
│ │        │ Qty: [-] 2 [+]  │ │ │                │   │
│ └──────────────────────────┘ │ │ Subtotal       │   │
│                              │ │ Shipping       │   │
│ ┌──────────────────────────┐ │ │ Total         │   │
│ │ [Image] │ Product Details │ │ │                │   │
│ │        │ ...             │ │ │ [CHECKOUT]     │   │
│ └──────────────────────────┘ │ └────────────────┘   │
│                              │                      │
│ (Cart Items - 60%)          │ (Summary - 40%)     │
└──────────────────────────────┴──────────────────────┘
```

---

## Touch vs Mouse

```css
/* Mouse hover states */
@media (hover: hover) and (pointer: fine) {
  .product-card:hover {
    transform: translateY(-4px);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
  }
}

/* Touch devices - no hover */
@media (hover: none) and (pointer: coarse) {
  .product-card:active {
    opacity: 0.9;
  }
}
```

---

## Image Responsiveness

```html
<!-- Product images -->
<img
  src="product-400.jpg"
  srcset="
    product-400.jpg 400w,
    product-800.jpg 800w,
    product-1200.jpg 1200w
  "
  sizes="(max-width: 480px) 100vw,
         (max-width: 768px) 50vw,
         25vw"
  loading="lazy"
  alt="Product name"
/>
```

---

## Spacing Scale

| Token | Value | Usage |
|-------|-------|-------|
| xs | 4px | Tight spacing |
| sm | 8px | Small gaps |
| md | 16px | Default spacing |
| lg | 24px | Section gaps |
| xl | 32px | Large sections |
| 2xl | 48px | Page sections |
| 3xl | 64px | Major sections |

---

## RTL Layout

### Logical Properties

```css
/* Instead of margin-left */
margin-inline-start: 16px;

/* Instead of padding-right */
padding-inline-end: 16px;

/* Instead of margin: 0 auto */
margin-inline: auto;

/* Flex auto-flip */
flex-direction: row; /* Flips in RTL */
```

### Icon Direction

```css
/* Directional icons */
.icon-arrow {
  transform: scaleX(var(--icon-direction, 1));
}

/* In RTL */
[dir="rtl"] .icon-arrow {
  transform: scaleX(-1);
}
```

---

## Related Documentation

- [UX Guidelines](./ux.md) - Design patterns
- [Components](./components.md) - Component specs
