# EveStore - Phase 5: i18n + RTL

**Duration:** 1 week  
**Status:** ⬜ Pending

---

## Overview

Implement multi-language support with English, Arabic (RTL), and French.

---

## 5.1 Translation Files

### Structure
```
src/i18n/
├── index.js
├── en.json
├── ar.json
└── fr.json
```

### Example (en.json)
```json
{
  "common": {
    "home": "Home",
    "shop": "Shop",
    "cart": "Cart",
    "wishlist": "Wishlist"
  },
  "product": {
    "addToCart": "Add to Cart",
    "selectSize": "Select Size"
  },
  "auth": {
    "login": "Sign In",
    "register": "Create Account"
  }
}
```

---

## 5.2 i18n Setup

### Language Context
```javascript
const LanguageContext = createContext();

const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState('en');
  const [dir, setDir] = useState('ltr');
  
  const switchLanguage = (lang) => {
    setLanguage(lang);
    setDir(lang === 'ar' ? 'rtl' : 'ltr');
    document.documentElement.dir = dir;
    document.documentElement.lang = lang;
  };
  
  return (
    <LanguageContext.Provider value={{ language, dir, switchLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
};
```

### useTranslation Hook
```javascript
const useTranslation = () => {
  const { language } = useContext(LanguageContext);
  
  const t = (key) => {
    const keys = key.split('.');
    let value = translations[language];
    
    for (const k of keys) {
      value = value?.[k];
    }
    
    return value || key;
  };
  
  return { t, language };
};
```

---

## 5.3 RTL Implementation

### CSS Logical Properties
```css
/* Instead of margin-left */
.product-card {
  margin-inline-start: 16px;
}

/* Instead of padding-right */
.product-info {
  padding-inline-end: 24px;
}

/* Flex auto-flips */
.actions {
  flex-direction: row; /* Auto RTL */
}
```

### Icon Direction
```css
[dir="rtl"] .icon-arrow {
  transform: scaleX(-1);
}
```

### Arabic Font
```css
@font-face {
  font-family: 'Noto Sans Arabic';
  src: url('/fonts/NotoSansArabic-Regular.woff2');
  font-weight: 400;
}

[lang="ar"] {
  font-family: 'Noto Sans Arabic', sans-serif;
}
```

---

## 5.4 Number/Date Formatting

```javascript
const formatPrice = (price, locale) => {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'DZD',
    minimumFractionDigits: 0,
  }).format(price);
};

const formatDate = (date, locale) => {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
  }).format(new Date(date));
};
```

---

## Checklist

- [ ] Translation files created
- [ ] Language switcher
- [ ] RTL CSS
- [ ] Arabic font
- [ ] Number formatting
- [ ] Date formatting
- [ ] Content direction switch

---

## Next Steps

After Phase 5, proceed to [Phase 6: AR](./phase-6-ar.md)
