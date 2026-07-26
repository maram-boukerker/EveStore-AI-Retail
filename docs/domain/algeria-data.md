# EveStore - Algeria Data

## Overview

EveStore serves customers across Algeria with support for all 58 current wilayas and 11 newly announced wilayas.

## Current Wilayas (58)

| Code | Name (EN) | Name (AR) | Name (FR) |
|------|-----------|-----------|-----------|
| 01 | Adrar | أدرار | Adrar |
| 02 | Chlef | الشلف | Chlef |
| 03 | Laghouat | الأغواط | Laghouat |
| 04 | Oum El Bouaghi | أم البواقي | Oum El Bouaghi |
| 05 | Batna | باتنة | Batna |
| 06 | Béjaïa | بجاية | Béjaïa |
| 07 | Biskra | بسكرة | Biskra |
| 08 | Béchar | بشار | Béchar |
| 09 | Blida | البليدة | Blida |
| 10 | Bouira | البويرة | Bouira |
| 11 | Tamanrasset | تمنراست | Tamanrasset |
| 12 | Tébessa | تبسة | Tébessa |
| 13 | Tlemcen | تلمسان | Tlemcen |
| 14 | Tiaret | تيارت | Tiaret |
| 15 | Tizi Ouzou | تيزي وزو | Tizi Ouzou |
| 16 | Algiers | الجزائر | Alger |
| 17 | Djelfa | الجلفة | Djelfa |
| 18 | Jijel | جيجل | Jijel |
| 19 | Sétif | سطيف | Sétif |
| 20 | Saïda | سعيدة | Saïda |
| 21 | Skikda | سكيكدة | Skikda |
| 22 | Sidi Bel Abbès | سيدي بلعباس | Sidi Bel Abbès |
| 23 | Annaba | عنابة | Annaba |
| 24 | Guelma | قالمة | Guelma |
| 25 | Constantine | قسنطينة | Constantine |
| 26 | Médéa | الدالية | Médéa |
| 27 | Mostaganem | مستغانم | Mostaganem |
| 28 | M'Sila | المسيلة | M'Sila |
| 29 | Mascara | معسكر | Mascara |
| 30 | Ouargla | ورقلة | Ouargla |
| 31 | Oran | وهران | Oran |
| 32 | El Bayadh | البيض | El Bayadh |
| 33 | Illizi | إليزي | Illizi |
| 34 | Bordj Bou Arréridj | برج بوعريريج | Bordj Bou Arréridj |
| 35 | Boumerdès | بومرداس | Boumerdès |
| 36 | El Tarf | الطارف | El Tarf |
| 37 | Tindouf | تندوف | Tindouf |
| 38 | Tissemsilt | تيسمسيلت | Tissemsilt |
| 39 | El Oued | الوادي | El Oued |
| 40 | Khenchela | خنشلة | Khenchela |
| 41 | Souk Ahras | سوق أهراس | Souk Ahras |
| 42 | Tipaza | تيبازة | Tipaza |
| 43 | Mila | ميلة | Mila |
| 44 | Aïn Defla | عين الدفلى | Aïn Defla |
| 45 | Naâma | النعامة | Naâma |
| 46 | Aïn Témouchent | عين تموشنت | Aïn Témouchent |
| 47 | Ghardaïa | غرداية | Ghardaïa |
| 48 | Relizane | غليزان | Relizane |
| 49 | Timimoun | تيميمون | Timimoun |
| 50 | Bordj Badji Mokhtar | برج باجي مختار | Bordj Badji Mokhtar |
| 51 | Ouled Djellal | أولاد جلال | Ouled Djellal |
| 52 | Béni Abbès | بني عباس | Béni Abbès |
| 53 | In Salah | إن صالح | In Salah |
| 54 | In Guezzam | إن قزام | In Guezzam |
| 55 | Touggourt | تقرت | Touggourt |
| 56 | Djanet | جانت | Djanet |
| 57 | El M'Ghair | المغير | El M'Ghair |
| 58 | El Menia | المنيعة | El Menia |

---

## Announced New Wilayas (11 - Pending Implementation)

Announced in November 2025, these wilayas may be implemented as they become official:

| Code | Name (EN) | Name (AR) | Name (FR) |
|------|-----------|-----------|-----------|
| 59 | Aflou | أفلو | Aflou |
| 60 | Barika | بريكة | Barika |
| 61 | Ksar Chellala | قصر الشلالة | Ksar Chellala |
| 62 | Messaad | مسعد | Messaad |
| 63 | Aïn Oussera | عين وسارة | Aïn Oussera |
| 64 | Boussaâda | بوشقوف | Boussaâda |
| 65 | El Abiodh Sidi Cheikh | العيون الكبرى | El Abiodh Sidi Cheikh |
| 66 | (TBD) | (TBD) | (TBD) |
| 67 | (TBD) | (TBD) | (TBD) |
| 68 | (TBD) | (TBD) | (TBD) |
| 69 | (TBD) | (TBD) | (TBD) |

---

## Shipping Configuration

### Default Shipping Rates

```javascript
const SHIPPING_CONFIG = {
  // Standard delivery
  default: 600,        // DZD
  
  // Free shipping threshold
  freeThreshold: 5000,  // DZD
  
  // Free shipping for orders above threshold
  freeWhenAuthenticated: false,  // Always apply threshold rules
  
  // Express delivery
  express: 1500,       // DZD
  expressETA: "1-2 business days",
  
  // Collection point
  collection: 400,      // DZD
  collectionETA: "Pick up in 24h",
  
  // Standard delivery
  standard: 600,       // DZD
  standardETA: "3-5 business days"
};
```

### Shipping Decision Logic

```javascript
function calculateShipping(subtotal, deliveryMethod = 'standard') {
  // Free shipping above threshold
  if (subtotal >= SHIPPING_CONFIG.freeThreshold) {
    return 0;
  }
  
  // Based on delivery method
  switch (deliveryMethod) {
    case 'express':
      return SHIPPING_CONFIG.express;
    case 'collection':
      return SHIPPING_CONFIG.collection;
    default:
      return SHIPPING_CONFIG.default;
  }
}
```

---

## Size Guides

### General Clothing (Women)

| Size | Chest (cm) | Waist (cm) | Hips (cm) |
|------|------------|------------|-----------|
| XS | 82-86 | 62-66 | 86-90 |
| S | 86-90 | 66-70 | 90-94 |
| M | 90-94 | 70-74 | 94-98 |
| L | 94-98 | 74-78 | 98-102 |
| XL | 98-102 | 78-82 | 102-106 |
| XXL | 102-106 | 82-86 | 106-110 |

### Shoes (EU)

| EU | US | UK | Foot Length (cm) |
|----|----|----|-----------------|
| 36 | 6 | 3.5 | 22.5 |
| 37 | 6.5 | 4 | 23 |
| 38 | 7.5 | 5 | 23.5 |
| 39 | 8.5 | 6 | 24 |
| 40 | 9 | 6.5 | 25 |
| 41 | 10 | 7.5 | 25.5 |
| 42 | 10.5 | 8 | 26 |
| 43 | 11.5 | 9 | 27 |
| 44 | 12.5 | 10 | 27.5 |
| 45 | 13 | 10.5 | 28 |

### Rings

| Size | Diameter (mm) | Circumference (mm) |
|------|--------------|-------------------|
| 6 | 16.5 | 52 |
| 7 | 17.3 | 54 |
| 8 | 18.2 | 57 |
| 9 | 19.1 | 60 |
| 10 | 19.8 | 62 |
| 11 | 20.6 | 65 |
| 12 | 21.4 | 67 |

### Bracelets

| Size | Diameter (cm) |
|------|-------------|
| S | 6 |
| M | 7 |
| L | 8 |

### Necklaces

| Size | Length (cm) |
|------|-------------|
| 35 | 35 |
| 40 | 40 |
| 45 | 45 |
| 50 | 50 |
| 55 | 55 |
| 60 | 60 |

---

## Currency

### Algerian Dinar (DZD)

- **Symbol**: DA
- **Code**: DZD
- **Format**: X XXX DA (with space separator)

### Display Examples

| Value | Display |
|-------|---------|
| 2500 | 2 500 DA |
| 60000 | 60 000 DA |
| 750 | 750 DA |

---

## Phone Number Format

### Algerian Format

```
+213 XXX XXX XXX

Examples:
+213 551 234 567
+213 661 987 654
```

### Validation Rules

- Starts with +213
- Followed by 9 digits
- First digit after country code: 5, 6, or 7

---

## Return Policy

### Standard Returns
- **Window**: 14 days from delivery
- **Condition**: Unworn, original tags attached
- **Refund**: Full refund to original payment method

### Exceptions
- Swimwear: Must have hygiene liner intact
- Sale items: Final sale, no returns
- Personalized items: Cannot be returned

---

## Related Documentation

- [Entities](./entities.md) - Database models
- [Product Types](./product-types.md) - AR levels
