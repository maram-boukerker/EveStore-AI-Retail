# EveStore - Phase 6: AR Integration

**Duration:** 2 weeks  
**Status:** ⬜ Pending

---

## Overview

Implement full AR features: 3D viewer, AI Try-On, and MyWebAR integration.

---

## 6.1 3D Model Viewer

### Current Implementation (Already Done)
The existing `Product3DViewer.js` with Three.js is complete.

### Enhancements Needed
- Connect to backend for model URLs
- Performance optimization
- Loading states

---

## 6.2 AI Try-On (Gemini)

### Setup
1. Get Gemini API key
2. Setup Cloudinary for image storage

### Backend Endpoint
```javascript
// POST /api/ai/try-on
const { Gemini } = require('@google/generative-ai');

const genAI = new Gemini(process.env.GEMINI_API_KEY);

async function generateTryOn(req, res) {
  const { productId } = req.body;
  const userImage = req.file; // Uploaded photo
  
  // Check cache
  const cached = await checkCache(req.user.id, productId);
  if (cached) {
    return res.json({ generatedUrl: cached.url, cached: true });
  }
  
  // Get product reference
  const product = await getProduct(productId);
  
  // Generate with Gemini
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-pro' });
  
  const result = await model.generateContent({
    contents: [{
      role: 'user',
      parts: [
        { inlineData: userImage },
        { text: `Generate an image of this person wearing: ${product.name}` }
      ]
    }]
  });
  
  const image = result.response.image();
  
  // Upload to Cloudinary
  const cloudinaryUrl = await uploadToCloudinary(image);
  
  // Save to cache
  await saveToCache(req.user.id, productId, cloudinaryUrl);
  
  res.json({ generatedUrl: cloudinaryUrl, cached: false });
}
```

---

## 6.3 MyWebAR Integration

### Current Implementation
Products already have `myWebARLink` field.

### Enhancements
- Embed handling
- Error states
- Loading indicators

```javascript
// Frontend
const SeeInSpace = ({ myWebARLink, productTitle }) => {
  if (!myWebARLink) return null;
  
  return (
    <iframe
      src={myWebARLink}
      title={`AR View: ${productTitle}`}
      allow="camera; xr-spatial-tracking"
      loading="lazy"
    />
  );
};
```

---

## 6.4 AR Component Updates

### AR Feature Detection
```javascript
const useARFeatures = (product) => {
  return {
    has3DModel: product.has3DModel,
    hasAITryOn: product.arLevel === 'basic' || product.arLevel === 'advanced',
    hasSeeInSpace: product.features?.seeInSpace,
    hasVirtualTryOn: product.features?.virtualTryOn,
  };
};
```

---

## Checklist

- [ ] 3D viewer connected to backend
- [ ] Gemini API configured
- [ ] AI Try-On endpoint
- [ ] Image caching system
- [ ] MyWebAR embeds working
- [ ] AR feature flags per product

---

## Next Steps

After Phase 6, proceed to [Phase 7: Chatbot](./phase-7-chatbot.md)
