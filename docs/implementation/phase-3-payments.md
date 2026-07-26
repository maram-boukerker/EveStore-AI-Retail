# EveStore - Phase 3: Payments (Chargily)

**Duration:** 1 week  
**Status:** ⬜ Pending

---

## Overview

Integrate Chargily Pay for EDAHABIA and CIB card payments.

---

## Chargily Setup

### 1. Create Account
- Visit [chargily.com](https://www.chargily.com)
- Create merchant account
- Get API Key

### 2. Configure Webhook
```
Webhook URL: https://api.evestore.com/api/payments/webhook
```

---

## Backend Integration

### Install SDK
```bash
npm install chargily-pay-javascript
```

### Create Checkout
```javascript
const { Chargily } = require('chargily-pay-javascript');

const chargily = new Chargily({
  api_key: process.env.CHARGILY_API_KEY,
});

async function createCheckout(order, returnUrl) {
  return await chargily.createCheckout({
    amount: order.total * 100, // centimes
    currency: 'dzd',
    payment_method: order.paymentMethod, // 'edahabia' | 'cib'
    success_url: `${returnUrl}?status=success`,
    failure_url: `${returnUrl}?status=failed`,
    metadata: {
      orderId: order.id,
    },
  });
}
```

### Webhook Handler
```javascript
app.post('/api/payments/webhook', (req, res) => {
  const signature = req.headers['x-chargily-signature'];
  
  if (!verifySignature(req.body, signature)) {
    return res.status(401).json({ error: 'Invalid signature' });
  }
  
  const { event, data } = req.body;
  
  if (event === 'checkout.completed') {
    updateOrderPaymentStatus(data.metadata.orderId, 'paid');
  }
  
  res.json({ received: true });
});
```

---

## Frontend Integration

### Payment Selection
```javascript
const paymentMethods = [
  { id: 'cod', name: 'Cash on Delivery' },
  { id: 'edahabia', name: 'EDAHABIA Card' },
  { id: 'cib', name: 'CIB Card' },
];

const handleCheckout = async (paymentMethod) => {
  if (paymentMethod === 'cod') {
    // Direct order
    const order = await api.post('/orders', { ... });
    navigate('/checkout/success');
  } else {
    // Chargily redirect
    const { checkoutUrl } = await api.post('/payments/checkout', {
      orderId: pendingOrder.id,
      paymentMethod,
    });
    window.location.href = checkoutUrl;
  }
};
```

---

## Payment Flow

```
1. User selects Card Payment on Frontend
2. Frontend sends Create Checkout request to Backend
3. Backend calls Chargily to create Checkout
4. Chargily returns Checkout URL to Backend
5. Backend returns Redirect URL to Frontend
6. Frontend redirects user to Chargily Payment Page
7. User completes payment on Chargily
8. Chargily sends Webhook to Backend
9. Backend updates Order Status to "paid"
10. Frontend shows Success message to User
```

---

## Checklist

- [ ] Chargily account created
- [ ] API keys configured
- [ ] Backend checkout endpoint
- [ ] Webhook handler
- [ ] Frontend payment selection
- [ ] Return URL handling
- [ ] COD flow working
- [ ] Card payment working

---

## Next Steps

After Phase 3, proceed to [Phase 4: Polish](./phase-4-polish.md)
