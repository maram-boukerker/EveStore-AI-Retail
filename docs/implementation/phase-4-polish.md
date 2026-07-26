# EveStore - Phase 4: Polish

**Duration:** 1 week  
**Status:** ⬜ Pending

---

## 4.1 Loading States

### Skeleton Components
- ProductCard skeleton
- ProductDetail skeleton
- CartItem skeleton
- OrderHistory skeleton

### Implementation
```javascript
const ProductCardSkeleton = () => (
  <div className="product-card product-card--skeleton">
    <div className="skeleton skeleton--image" />
    <div className="skeleton skeleton--text" />
    <div className="skeleton skeleton--price" />
  </div>
);
```

---

## 4.2 Error Handling

### Error Boundaries
```javascript
class ErrorBoundary extends React.Component {
  componentDidCatch(error, info) {
    logError(error, info);
  }
  
  render() {
    return this.props.children;
  }
}
```

### Retry Logic
```javascript
const ProductList = () => {
  const [retry, setRetry] = useState(0);
  
  const { data, error } = useSWR(
    ['/products', retry],
    () => fetchProducts()
  );
  
  if (error) {
    return <ErrorFallback onRetry={() => setRetry(r => r + 1)} />;
  }
};
```

---

## 4.3 Animations

### Scroll Animations
```javascript
const useScrollAnimation = (ref) => {
  const [isVisible, setIsVisible] = useState(false);
  
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0.1 }
    );
    
    if (ref.current) {
      observer.observe(ref.current);
    }
    
    return () => observer.disconnect();
  }, [ref]);
  
  return isVisible;
};
```

### CSS Transitions
```css
.fade-in {
  opacity: 0;
  transform: translateY(20px);
  transition: all 0.4s ease;
}

.fade-in--visible {
  opacity: 1;
  transform: translateY(0);
}
```

---

## 4.4 Performance

### Image Optimization
```html
<img
  src={product.image}
  srcset="
    ${product.image} 400w,
    ${product.image} 800w,
    ${product.image} 1200w
  "
  sizes="(max-width: 768px) 100vw, 25vw"
  loading="lazy"
  decoding="async"
/>
```

### Bundle Optimization
- Code splitting by route
- Lazy load components
- Remove unused dependencies

---

## 4.5 Mobile Polish

### Touch Feedback
```css
@media (hover: none) {
  .button:active {
    transform: scale(0.98);
    opacity: 0.9;
  }
}
```

### Safe Areas
```css
.safe-area-inset-bottom {
  padding-bottom: env(safe-area-inset-bottom);
}
```

---

## Checklist

- [ ] Skeleton loaders for all pages
- [ ] Error boundaries
- [ ] Retry logic
- [ ] Scroll animations
- [ ] Image lazy loading
- [ ] Bundle size < 500KB
- [ ] Mobile touch feedback
- [ ] Responsive fixes

---

## Next Steps

After Phase 4, proceed to [Phase 5: i18n](./phase-5-i18n.md)
