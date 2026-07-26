# EveStore - Product Types

## Product Classification

EveStore products are classified based on their AR capabilities and features.

---

## AR Levels

```
Product
    |
    v
AR Level
    |
    +-- none
    |     |
    |     +-- Images Only --> Standard Checkout
    |
    +-- basic
    |     |
    |     +-- 3D Model
    |     +-- AI Try-On
    |     +-- Standard Checkout
    |
    +-- advanced
          |
          +-- 3D Model
          +-- AI Try-On
          +-- See in Space
          +-- Virtual Try-On
          +-- MyWebAR
```

---

## Level 0: No AR (`arLevel: "none"`)

Products without any AR features.

### Features
- Product images (2D gallery)
- Basic product info
- Size/color selection
- Standard checkout

### Example Products
- Basic t-shirts
- Simple accessories
- Non-AR items

### Database Fields
```javascript
{
  arLevel: "none",
  has3DModel: false,
  model3dUrl: null,
  myWebARLink: null,
  features: {}
}
```

---

## Level 1: Basic AR (`arLevel: "basic"`)

Products with 3D visualization and AI try-on.

### Features
| Feature | Description | Tech |
|---------|-------------|------|
| 3D Model Viewer | Rotate, zoom product | Three.js |
| AI Try-On | Upload photo for AI-generated preview | Gemini |

### User Flow - Basic AR

```
1. User views product on Product Page
2. User clicks "Try with AR"
3. Immersive Modal opens

4. User selects "3D View":
   - Immersive Modal loads model3dUrl into 3D Viewer
   - User rotates/zooms the model

5. User selects "AI Try-On":
   - Immersive Modal opens upload interface
   - User uploads photo
   - AI Try-On sends POST /ai/try-on to Backend
   - Backend calls Gemini to generate image
   - Gemini returns generated image
   - Backend returns { generatedUrl }
   - AI Try-On shows result to user
```

### Example Products
- Dresses
- Tops
- Jackets

### Database Fields
```javascript
{
  arLevel: "basic",
  has3DModel: true,
  model3dUrl: "https://cloudinary.com/model.glb",
  myWebARLink: null,
  features: {
    aiTryOn: true,
    seeInSpace: false,
    virtualTryOn: false
  }
}
```

---

## Level 2: Advanced AR (`arLevel: "advanced"`)

Products with full AR capabilities including real-time experiences.

### Features
| Feature | Description | Tech |
|---------|-------------|------|
| 3D Model Viewer | Rotate, zoom product | Three.js |
| AI Try-On | Upload photo for AI preview | Gemini |
| See in Space | Place product in room | MyWebAR |
| Virtual Try-On | Try accessories on face/body | MyWebAR |

### Use Cases

| Product Type | Primary Feature |
|--------------|----------------|
| Bags | See in Space |
| Shoes | See in Space |
| Glasses | Virtual Try-On |
| Jewelry | Virtual Try-On |
| Dresses | AI Try-On |

### User Flow - See in Space

```
1. User views bag product on Product Page
2. User clicks "Try with AR"
3. Immersive Modal opens

4. User selects "See in Space":
   - Immersive Modal loads MyWebAR iframe
   - MyWebAR opens camera
   - User points camera at a surface
   - MyWebAR places 3D bag in the room
   - User can move/scale the bag
```

### Example Products
- Designer bags
- Fashion shoes
- Eyewear
- Jewelry

### Database Fields
```javascript
{
  arLevel: "advanced",
  has3DModel: true,
  model3dUrl: "https://cloudinary.com/model.glb",
  myWebARLink: "https://mywebar.com/exp/abc123",
  features: {
    aiTryOn: true,
    seeInSpace: true,
    virtualTryOn: true
  }
}
```

---

## Product Variants

### Structure

```javascript
variants: [
  {
    size: "S",
    color: "Red",
    pattern: "Solid",
    stock: 10,
    sku: "DRS-RED-S"
  },
  {
    size: "M",
    color: "Red", 
    pattern: "Solid",
    stock: 15,
    sku: "DRS-RED-M"
  },
  {
    size: "S",
    color: "Blue",
    pattern: "Floral",
    stock: 5,
    sku: "DRS-BLU-S"
  }
]
```

### Variant Selection Flow

```
Product Page
    |
    v
Select Size
    |
    v
Available Sizes
    |
    v
Size Selected?
    |
    +-- Yes --> Show Colors for Size
    |                  |
    |                  v
    |             Color Available?
    |                  |
    |                  +-- Yes --> Add to Cart
    |                  +-- No --> Show Alternative
    |
    +-- No --> Show "Out of Stock"
```

### Size Options by Category

| Category | Sizes |
|----------|-------|
| Dresses | XS, S, M, L, XL, XXL |
| Tops | XS, S, M, L, XL |
| Shoes | 36-45 (EU) |
| Rings | 6-12 |
| Bracelets | S, M, L |
| Necklaces | 35-60 cm |

---

## Product Images

### Requirements

| Type | Format | Min Size | Max Size |
|------|--------|----------|----------|
| Primary | JPG, WebP | 800x800 | 2048x2048 |
| Gallery | JPG, WebP | 600x600 | 1920x1920 |
| 3D Model | .glb | - | 10MB |
| Thumbnails | JPG, WebP | 200x200 | 400x400 |

### Image Fields

```javascript
{
  image: "/images/product-main.jpg",        // Primary image
  images: [                                 // Gallery
    "/images/product-1.jpg",
    "/images/product-2.jpg",
    "/images/product-3.jpg"
  ]
}
```

---

## Product Attributes

### Standard Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| name | JSON | Yes | Localized name {en, ar, fr} |
| description | JSON | Yes | Localized description |
| price | Decimal | Yes | Price in DZD |
| compareAtPrice | Decimal | No | Original price for sale |
| categoryId | UUID | Yes | Category reference |
| images | String[] | Yes | Image URLs |
| arLevel | Enum | Yes | none/basic/advanced |
| inventory | Int | Yes | Stock count |

### Optional Fields

| Field | Type | Description |
|-------|------|-------------|
| tags | String[] | Search keywords |
| careInstructions | String | How to care for item |
| shippingInfo | String | Shipping details |
| returnInfo | String | Return policy |

---

## AR Feature Detection

### Frontend Logic

```javascript
function getARFeatures(product) {
  const arLevel = product?.arLevel || "none";
  
  return {
    hasGallery: true,
    has3DModel: arLevel !== "none",
    hasAITryOn: arLevel === "basic" || arLevel === "advanced",
    hasSeeInSpace: product?.features?.seeInSpace || false,
    hasVirtualTryOn: product?.features?.virtualTryOn || false,
    hasMyWebAR: arLevel === "advanced",
    
    // Computed
    showARTab: arLevel !== "none",
    show3DTab: arLevel !== "none",
    showTryOnTab: arLevel === "basic" || arLevel === "advanced",
    showARViewTab: arLevel === "advanced"
  };
}
```

---

## Related Documentation

- [Entities](./entities.md) - Database models
- [Algeria Data](./algeria-data.md) - Size guides
- [User Flows](../users/user-flows.md) - User journeys
